import Foundation

struct Pairing: Codable, Equatable {
  let serverId: String
  let deviceId: String
  let hostId: String
  let hostKey: String
  var address: String?
}

enum ContactFailure: String, Codable {
  case noAddress
  case offline
  case clock
  case refused
  case server
}

final class PhoneStore: @unchecked Sendable {
  private static let schema = """
    CREATE TABLE IF NOT EXISTS facts(name TEXT PRIMARY KEY, value TEXT NOT NULL) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS events(
      seq INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL UNIQUE, kind TEXT NOT NULL, body BLOB NOT NULL);
    CREATE INDEX IF NOT EXISTS events_by_kind ON events(kind, seq);
    CREATE TABLE IF NOT EXISTS orders(
      number INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL UNIQUE, kind TEXT NOT NULL, body BLOB NOT NULL,
      expires_at REAL NOT NULL, stage TEXT NOT NULL, note TEXT, result BLOB, after_event INTEGER);
    CREATE TABLE IF NOT EXISTS copies(
      kind TEXT NOT NULL, item TEXT NOT NULL, version TEXT NOT NULL, starts REAL NOT NULL, ends REAL NOT NULL,
      PRIMARY KEY(kind, item)) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS alarms(
      id TEXT PRIMARY KEY, system_id TEXT NOT NULL, rings_at REAL NOT NULL, zone TEXT NOT NULL, label TEXT NOT NULL)
      WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS firings(
      routine_id TEXT NOT NULL, event_key TEXT NOT NULL, fired_at REAL NOT NULL, skipped INTEGER NOT NULL,
      PRIMARY KEY(routine_id, event_key)) WITHOUT ROWID;
    """

  let database: Database

  static func file(in folder: URL) -> URL {
    folder.appendingPathComponent("daily-life.sqlite")
  }

  static func delete(in folder: URL) {
    for suffix in ["", "-wal", "-shm"] {
      try? FileManager.default.removeItem(atPath: file(in: folder).path + suffix)
    }
  }

  init(folder: URL) throws {
    try PrivateFolder.prepare(folder)
    let file = Self.file(in: folder)
    do {
      database = try Database(file: file, schema: Self.schema)
    } catch let error as DatabaseError where error.damaged {
      Self.delete(in: folder)
      database = try Database(file: file, schema: Self.schema)
    }
  }

  func fact<Value: Decodable>(_ name: FactName, as type: Value.Type = Value.self) -> Value? {
    guard let text = try? database.rows("SELECT value FROM facts WHERE name = ?", .text(name.key)).first?[0].string
    else { return nil }
    return try? Wire.decoder.decode([Value].self, from: Data(text.utf8)).first
  }

  func set(_ name: FactName, _ value: (some Encodable)?) throws {
    guard let value else {
      try database.run("DELETE FROM facts WHERE name = ?", .text(name.key))
      return
    }
    try database.run(
      "INSERT INTO facts(name, value) VALUES (?, ?) ON CONFLICT(name) DO UPDATE SET value = excluded.value",
      .text(name.key), .text(try Wire.text([value])))
  }

  func forget(_ name: FactName) throws {
    try database.run("DELETE FROM facts WHERE name = ?", .text(name.key))
  }

  func keepOnlyAlarms() throws {
    try database.transaction {
      for table in ["events", "orders", "copies", "firings"] { try database.run("DELETE FROM \(table)") }
      try database.run(
        "DELETE FROM facts WHERE name NOT IN (?, ?)", .text(FactName.pairing.key), .text(FactName.counter.key))
    }
    try database.empty()
  }

  var pairing: Pairing? { fact(.pairing) }
  var settings: PhoneSettings? { fact(.settings) }
}

enum FactName {
  case pairing
  case settings
  case routines
  case inCharge
  case counter
  case clockOffset
  case lastContactAt
  case failure
  case lastValue(DailySource)
  case revision(CopyKind)
  case lastFix
  case stay
  case motion
  case battery
  case network
  case focus
  case call
  case lock
  case alarms
  case healthAnchor(String)
  case healthSince(String)
  case askedForMedications
  case startedAction
  case place(String)

  var key: String {
    switch self {
    case .lastValue(let source): return "lastValue:\(source.rawValue)"
    case .revision(let kind): return "revision:\(kind.rawValue)"
    case .healthAnchor(let type): return "healthAnchor:\(type)"
    case .healthSince(let type): return "healthSince:\(type)"
    case .place(let routineId): return "place:\(routineId)"
    default: return String(describing: self)
    }
  }
}

enum PrivateFolder {
  static func prepare(_ folder: URL) throws {
    try FileManager.default.createDirectory(
      at: folder, withIntermediateDirectories: true,
      attributes: [.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication])
    var kept = folder
    var values = URLResourceValues()
    values.isExcludedFromBackup = true
    try kept.setResourceValues(values)
  }
}
