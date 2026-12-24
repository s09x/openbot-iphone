import Foundation

struct LoggedOrder {
  let id: String
  let body: Data
  let expiresAt: Date
  let started: Bool
  let note: String?
}

struct OrderLog: Sendable {
  private static let keptAfterExpiry = 30 * 86_400.0

  private enum Stage: String {
    case waiting, running, finished, reported
  }

  private struct Head: Decodable {
    let id: String
    let kind: String
    let expiresAt: Date
  }

  let store: PhoneStore

  func take(_ orders: [Data], now: Date) throws -> Bool {
    try store.database.transaction {
      let before = try newest()
      for body in orders {
        guard let head = try? Wire.decoder.decode(Head.self, from: body), PhoneAction.kinds.contains(head.kind) else { continue }
        try store.database.run(
          """
          INSERT INTO orders(id, kind, body, expires_at, stage) VALUES (?, ?, ?, ?, 'waiting')
          ON CONFLICT(id) DO UPDATE SET stage = 'finished' WHERE stage = 'reported'
          """,
          .text(head.id), .text(head.kind), .blob(body), Column(head.expiresAt))
      }
      try store.database.run(
        "DELETE FROM orders WHERE stage = 'reported' AND expires_at < ?",
        Column(now.addingTimeInterval(-Self.keptAfterExpiry)))
      return try newest() > before
    }
  }

  private func newest() throws -> Int64 {
    try store.database.rows("SELECT MAX(number) FROM orders").first?[0].int ?? 0
  }

  func open() throws -> [LoggedOrder] {
    try store.database.rows(
      "SELECT id, body, expires_at, stage, note FROM orders WHERE stage IN ('waiting', 'running') ORDER BY number"
    ).compactMap { row in
      guard let id = row[0].string, let body = row[1].data, let expiry = row[2].double else { return nil }
      return LoggedOrder(
        id: id, body: body, expiresAt: Date(timeIntervalSince1970: expiry), started: row[3].string == "running",
        note: row[4].string)
    }
  }

  func start(_ id: String, note: String?) throws {
    try store.database.run(
      "UPDATE orders SET stage = 'running', note = ? WHERE id = ?", Column(note), .text(id))
  }

  func postpone(_ id: String) throws {
    try store.database.run("UPDATE orders SET stage = 'waiting', note = NULL WHERE id = ?", .text(id))
  }

  func finish(_ result: OrderResult, afterEvent: Int64) throws {
    try store.database.run(
      "UPDATE orders SET stage = 'finished', result = ?, after_event = ? WHERE id = ?",
      .blob(try Wire.encoder.encode(result)), .integer(afterEvent), .text(result.orderId))
  }

  func waitForNewest(sinceEvent first: Int64, newest: Int64) throws {
    try store.database.run(
      "UPDATE orders SET after_event = ? WHERE stage = 'finished' AND after_event >= ?", .integer(newest),
      .integer(first))
  }

  func results(upTo event: Int64, most: Int, bytes: Int, atLeastOne: Bool) throws -> [OrderResult] {
    var left = bytes
    var results: [OrderResult] = []
    for row in try store.database.rows(
      "SELECT result FROM orders WHERE stage = 'finished' AND after_event <= ? ORDER BY number LIMIT ?",
      .integer(event), .integer(Int64(most)))
    {
      guard let body = row[0].data, let result = try? Wire.decoder.decode(OrderResult.self, from: body) else { continue }
      left -= body.count
      if left < 0, !results.isEmpty || !atLeastOne { break }
      results.append(result)
    }
    return results
  }

  func reported(_ ids: [String]) throws {
    try store.database.transaction {
      for id in ids { try store.database.run("UPDATE orders SET stage = 'reported' WHERE id = ?", .text(id)) }
    }
  }
}
