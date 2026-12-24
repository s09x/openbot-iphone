import Foundation

struct RoutineLog: Sendable {
  private static let keptSeconds = 90 * 86_400.0

  let store: PhoneStore

  func knows(_ routineId: String, _ key: String) throws -> Bool {
    try !store.database.rows(
      "SELECT 1 FROM firings WHERE routine_id = ? AND event_key = ?", .text(routineId), .text(key)
    ).isEmpty
  }

  func lastFired(_ routineId: String) throws -> Date? {
    try store.database.rows(
      "SELECT MAX(fired_at) FROM firings WHERE routine_id = ? AND skipped = 0", .text(routineId)
    ).first?[0].double.map(Date.init(timeIntervalSince1970:))
  }

  func add(_ routineId: String, _ key: String, at: Date, skipped: Bool) throws {
    try store.database.run(
      "INSERT INTO firings(routine_id, event_key, fired_at, skipped) VALUES (?, ?, ?, ?)", .text(routineId), .text(key),
      Column(at), .integer(skipped ? 1 : 0))
    try store.database.run("DELETE FROM firings WHERE fired_at < ?", Column(at.addingTimeInterval(-Self.keptSeconds)))
  }
}
