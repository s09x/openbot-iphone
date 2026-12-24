import Foundation

struct PhoneNews: Equatable, Sendable {
  let nextContactSeconds: Double
  let wants: [String]
  let hasWork: Bool
}

enum ContactOutcome: Equatable, Sendable {
  case reached(PhoneNews)
  case failed(ContactFailure)
  case removed
  case sessionEnded
  case notPaired
}

actor PhoneExchange {
  private static let eventsPerRequest = 200
  private static let resultsPerRequest = 50
  private static let bytesPerRequest = 480 * 1024
  private static let correctionsPerContact = 3

  private struct Request: Encodable {
    let v: Int
    let deviceId: String
    let requestId: String
    let sentAt: Int64
    let counter: Int64
    let sealed: String
    let proof: String
  }

  private struct Answer: Decodable {
    let error: String?
    let sealed: String?
    let counter: Int64?
    let now: Double?
  }

  private struct Load {
    let events: [QueuedEvent]
    let results: [OrderResult]
    var isEmpty: Bool { events.isEmpty && results.isEmpty }
  }

  private enum Response {
    case reply(PhoneReply, counter: Int64)
    case clock(Date)
    case counter(Int64)
    case removed
    case sessionEnded
    case tooLarge
    case failed(ContactFailure)
  }

  private let store: PhoneStore
  private let key: SigningKey
  private let clock: PhoneClock
  private let transport: PhoneTransport
  private let queue: EventQueue
  private let orders: OrderLog
  private var newestReply: Int64 = 0

  init(store: PhoneStore, key: SigningKey, clock: PhoneClock, transport: PhoneTransport) {
    self.store = store
    self.key = key
    self.clock = clock
    self.transport = transport
    queue = EventQueue(store: store)
    orders = OrderLog(store: store)
  }

  func contact(_ phone: PhoneDescription, waitSeconds: Int = 0) async throws -> ContactOutcome {
    var bytes = Self.bytesPerRequest
    var corrections = 0
    var confirmations = 0
    var wait = waitSeconds
    var hasWork = false
    while let pairing = store.pairing {
      guard let url = PhoneAddress.exchange(pairing.address) else { return .failed(.noAddress) }
      let held = phone.runsRoutines ? store.fact(.routines, as: PhoneRoutineList.self)?.list.map(\.id) : nil
      let load = wait > 0 ? Load(events: [], results: []) : try nextLoad(bytes: bytes)
      switch try await send(load, of: phone, for: pairing, to: url, waitSeconds: wait) {
      case .reply(let reply, let counter):
        guard store.pairing?.deviceId == pairing.deviceId else { return .notPaired }
        let isNewest = counter > newestReply
        newestReply = max(newestReply, counter)
        let hasNewOrders = try take(reply, isNewest: isNewest, held: held)
        hasWork = hasWork || hasNewOrders || isNewest && (reply.fields.settings != nil || reply.routines != nil)
        let settled = Set(reply.fields.received + reply.fields.refused.map(\.id) + reply.fields.results)
        let moved = load.events.contains { settled.contains($0.id) } || load.results.contains { settled.contains($0.orderId) }
        if isNewest, reply.routines != nil, phone.runsRoutines, confirmations < Self.correctionsPerContact {
          confirmations += 1
          wait = 0
          continue
        }
        if moved, try !nextLoad(bytes: bytes).isEmpty { continue }
        return .reached(
          PhoneNews(
            nextContactSeconds: reply.fields.nextContactSeconds, wants: isNewest ? reply.fields.wants : [],
            hasWork: hasWork))
      case .clock(let now):
        corrections += 1
        guard corrections <= Self.correctionsPerContact else { return .failed(.clock) }
        try clock.follow(host: now)
      case .counter(let last):
        corrections += 1
        guard corrections <= Self.correctionsPerContact else { return .failed(.refused) }
        try store.set(.counter, last)
      case .tooLarge:
        guard try shrink(load, &bytes) else { return .failed(.refused) }
      case .removed: return .removed
      case .sessionEnded: return .sessionEnded
      case .failed(let failure): return .failed(failure)
      }
    }
    return .notPaired
  }

  private func nextLoad(bytes: Int) throws -> Load {
    let events = try queue.next(most: Self.eventsPerRequest, bytes: bytes)
    let used = events.reduce(0) { $0 + $1.body.count }
    let last = events.last?.number ?? 0
    let complete = try last == queue.newest() || events.isEmpty
    let results = try orders.results(
      upTo: complete ? .max : last, most: Self.resultsPerRequest, bytes: bytes - used, atLeastOne: events.isEmpty)
    return Load(events: events, results: results)
  }

  private func shrink(_ load: Load, _ bytes: inout Int) throws -> Bool {
    if load.events.count + load.results.count > 1 {
      bytes /= 2
      return true
    }
    guard let event = load.events.first else { return false }
    try queue.remove([event.id])
    return true
  }

  private func send(
    _ load: Load, of phone: PhoneDescription, for pairing: Pairing, to url: URL, waitSeconds: Int
  ) async throws -> Response {
    let requestId = Base64URL.random(PhoneSeal.requestIdBytes)
    let responseKey = Base64URL.random(PhoneSeal.responseKeyBytes)
    let head = PhoneRequestHead(
      responseKey: responseKey, zone: phone.zone, app: phone.app, system: phone.system, waitSeconds: waitSeconds,
      runsRoutines: phone.runsRoutines, permissions: phone.permissions,
      results: load.results,
      holds: PhoneRequestHead.Holds(
        settingsRevision: store.settings?.revision ?? 0,
        routinesRevision: store.fact(.routines, as: PhoneRoutineList.self)?.revision ?? 0,
        calendarRevision: store.fact(.revision(.calendar)), remindersRevision: store.fact(.revision(.reminders)),
        contactsRevision: store.fact(.revision(.contacts))))
    let counter = (store.fact(.counter, as: Int64.self) ?? 0) + 1
    try store.set(.counter, counter)
    let sentAt = Int64((clock.now.timeIntervalSince1970 * 1_000).rounded())
    let sealed = try PhoneSeal.sealRequest(
      head.joined(with: load.events.map(\.body)), hostKey: pairing.hostKey,
      nonce: PhoneSeal.nonce(hostId: pairing.hostId, deviceId: pairing.deviceId, requestId: requestId))
    let proof = try key.proof(
      PhoneSeal.proofText(
        hostId: pairing.hostId, deviceId: pairing.deviceId, requestId: requestId, sentAt: sentAt, counter: counter,
        sealed: sealed))
    let body = try Wire.encoder.encode(
      Request(
        v: PhoneSeal.version, deviceId: pairing.deviceId, requestId: requestId, sentAt: sentAt, counter: counter,
        sealed: sealed, proof: proof))
    guard let answer = try? await transport.send(body, to: url, waitSeconds: waitSeconds) else { return .failed(.offline) }
    return read(answer, responseKey: responseKey, requestId: requestId, counter: counter)
  }

  private func read(
    _ answer: TransportAnswer, responseKey: String, requestId: String, counter: Int64
  ) -> Response {
    let fields = try? Wire.decoder.decode(Answer.self, from: answer.body)
    switch answer.status {
    case 200:
      guard
        let sealed = fields?.sealed,
        let opened = try? PhoneSeal.openReply(sealed, responseKey: responseKey, requestId: requestId),
        let reply = try? PhoneReply(opened)
      else { return .failed(.server) }
      return .reply(reply, counter: counter)
    case 401:
      guard let now = fields?.now else { return .failed(.refused) }
      return .clock(Date(timeIntervalSince1970: now / 1_000))
    case 403:
      switch fields?.error {
      case "session": return .sessionEnded
      case "gone", "device": return .removed
      default: return .failed(.refused)
      }
    case 409:
      guard let counter = fields?.counter else { return .failed(.refused) }
      return .counter(counter)
    case 413: return .tooLarge
    case 400: return .failed(.refused)
    default: return .failed(.server)
    }
  }

  private func take(_ reply: PhoneReply, isNewest: Bool, held: [String]?) throws -> Bool {
    try store.database.transaction {
      try queue.remove(reply.fields.received + reply.fields.refused.map(\.id))
      try orders.reported(reply.fields.results)
      let hasNewOrders = try orders.take(reply.orders, now: clock.now)
      guard isNewest else { return hasNewOrders }
      try store.set(.inCharge, held)
      if let settings = reply.fields.settings { try store.set(.settings, settings) }
      if let routines = reply.routines { try store.set(.routines, routines) }
      if let address = reply.fields.address, var pairing = store.pairing, PhoneAddress.exchange(address) != nil {
        pairing.address = address
        try store.set(.pairing, pairing)
      }
      try store.set(.lastContactAt, clock.now)
      try store.forget(.failure)
      return hasNewOrders
    }
  }
}
