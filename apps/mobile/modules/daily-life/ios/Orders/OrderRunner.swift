import Foundation

@MainActor
final class OrderRunner {
  private static let tooLate = "The time for this order was over before the iPhone could run it."

  private let store: PhoneStore
  private let log: OrderLog
  private let clock: PhoneClock
  private let perform: (PhoneOrder, OrderAttempt) async throws -> OrderOutcome
  private var current: Task<Bool, Error>?
  private var hasEnded = false

  init(
    store: PhoneStore, clock: PhoneClock,
    perform: @escaping (PhoneOrder, OrderAttempt) async throws -> OrderOutcome
  ) {
    self.store = store
    self.clock = clock
    self.perform = perform
    log = OrderLog(store: store)
  }

  func run() async throws -> Bool {
    guard current == nil, !hasEnded else { return false }
    let task = Task { try await runAll() }
    current = task
    defer { current = nil }
    return try await task.value
  }

  func end() async {
    hasEnded = true
    _ = try? await current?.value
  }

  private func runAll() async throws -> Bool {
    var finished = false
    var postponed: Set<String> = []
    while !hasEnded, let next = try log.open().first(where: { !postponed.contains($0.id) }) {
      if try await run(next) { finished = true } else { postponed.insert(next.id) }
    }
    return finished
  }

  private func run(_ logged: LoggedOrder) async throws -> Bool {
    guard let order = try? Wire.decoder.decode(PhoneOrder.self, from: logged.body) else {
      try finish(logged.id, .failed, "The app on the iPhone does not understand this order.")
      return true
    }
    let isOver = logged.expiresAt <= clock.now
    guard logged.started || !isOver else {
      try finish(logged.id, .expired, Self.tooLate)
      return true
    }
    let attempt = OrderAttempt(
      interrupted: logged.started, isOver: isOver, startedAt: logged.note.flatMap(Instant.date) ?? Date())
    try log.start(logged.id, note: Instant.text(attempt.startedAt))
    let outcome: OrderOutcome
    do {
      outcome = try await perform(order, attempt)
    } catch {
      DailyLifeLog.failed("run an order", error)
      outcome = .failed(OrderReason.of(error))
    }
    switch outcome {
    case .done(let value): try finish(logged.id, .done, nil, value)
    case .failed(let reason): try finish(logged.id, .failed, reason)
    case .overtaken(let reason): try finish(logged.id, .overtaken, reason)
    case .expired: try finish(logged.id, .expired, Self.tooLate)
    case .later:
      try log.postpone(logged.id)
      return false
    }
    return true
  }

  private func finish(_ id: String, _ state: OrderResult.State, _ reason: String?, _ value: String? = nil) throws {
    try log.finish(
      OrderResult(
        orderId: id, state: state, at: clock.now, reason: reason?.limited(1_000), value: value?.limited(200_000)),
      afterEvent: EventQueue(store: store).newest())
  }
}

struct OrderAttempt: Sendable {
  let interrupted: Bool
  let isOver: Bool
  let startedAt: Date
}

enum OrderReason {
  static func of(_ error: Error) -> String {
    switch error {
    case AlarmProblem.notReadBack: return "The iPhone did not keep the alarm."
    case AlarmProblem.ended: return "The iPhone was disconnected before the alarm was set."
    case let refusal as HealthRefusal: return refusal.reason
    default: return "The iPhone reported an error: \(error.localizedDescription)"
    }
  }
}
