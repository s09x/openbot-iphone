import Foundation

struct QueuedEvent: Equatable {
  let number: Int64
  let id: String
  let body: Data
}

struct EventQueue: Sendable {
  static let roomForBytes = 24 * 1024 * 1024
  private static let droppedFirst: [EventKind] = [.fix, .motion, .network, .battery, .locked, .unlocked]
  private static let droppedLast: [EventKind] = [.routineFired, .messageAnswered]

  private struct Event<Payload: Encodable>: Encodable {
    let id: String
    let at: Date
    let kind: String
    let data: Payload
  }

  let store: PhoneStore
  var room = EventQueue.roomForBytes

  func add(_ kind: EventKind, at: Date, _ data: some Encodable) throws {
    let id = UUID().uuidString.lowercased()
    let body = try Wire.encoder.encode(Event(id: id, at: at, kind: kind.rawValue, data: data))
    try store.database.transaction {
      try store.database.run(
        "INSERT INTO events(id, kind, body) VALUES (?, ?, ?)", .text(id), .text(kind.rawValue), .blob(body))
      try makeRoom()
    }
  }

  func next(most: Int, bytes: Int) throws -> [QueuedEvent] {
    var left = bytes
    var events: [QueuedEvent] = []
    for row in try store.database.rows("SELECT seq, id, body FROM events ORDER BY seq LIMIT ?", .integer(Int64(most))) {
      guard let number = row[0].int, let id = row[1].string, let body = row[2].data else { continue }
      left -= body.count + 1
      if left < 0, !events.isEmpty { break }
      events.append(QueuedEvent(number: number, id: id, body: body))
    }
    return events
  }

  func remove(_ ids: [String]) throws {
    try store.database.transaction {
      for id in ids { try store.database.run("DELETE FROM events WHERE id = ?", .text(id)) }
    }
  }

  func removeAll(_ kind: EventKind) throws {
    try store.database.run("DELETE FROM events WHERE kind = ?", .text(kind.rawValue))
  }

  func replaceAll(_ kind: EventKind, with add: () throws -> Void) throws {
    try store.database.transaction {
      let first = try store.database.rows("SELECT MIN(seq) FROM events WHERE kind = ?", .text(kind.rawValue)).first?[0].int
      try removeAll(kind)
      try add()
      if let first { try OrderLog(store: store).waitForNewest(sinceEvent: first, newest: newest()) }
    }
  }

  func has(_ kind: EventKind) throws -> Bool {
    try !store.database.rows("SELECT 1 FROM events WHERE kind = ? LIMIT 1", .text(kind.rawValue)).isEmpty
  }

  func count() throws -> Int {
    Int(try store.database.rows("SELECT COUNT(*) FROM events").first?[0].int ?? 0)
  }

  func newest() throws -> Int64 {
    try store.database.rows("SELECT MAX(seq) FROM events").first?[0].int ?? 0
  }

  private func makeRoom() throws {
    var excess = Int(try store.database.rows("SELECT TOTAL(LENGTH(body)) FROM events").first?[0].double ?? 0) - room
    guard excess > 0 else { return }
    let others = EventKind.allCases.filter { !Self.droppedFirst.contains($0) && !Self.droppedLast.contains($0) }
    for kinds in Self.droppedFirst.map({ [$0] }) + [others] {
      excess = try drop(kinds, bytes: excess)
      if excess <= 0 { return }
    }
  }

  private func drop(_ kinds: [EventKind], bytes: Int) throws -> Int {
    var left = bytes
    let names = kinds.map { "'\($0.rawValue)'" }.joined(separator: ", ")
    for row in try store.database.rows(
      "SELECT seq, LENGTH(body), kind FROM events WHERE kind IN (\(names)) ORDER BY seq")
    {
      guard left > 0 else { break }
      guard let number = row[0].int, let length = row[1].int else { continue }
      try store.database.run("DELETE FROM events WHERE seq = ?", .integer(number))
      if let copy = CopyKind.allCases.first(where: { $0.event.rawValue == row[2].string }) {
        try store.forget(.revision(copy))
      }
      left -= Int(length)
    }
    return left
  }
}
