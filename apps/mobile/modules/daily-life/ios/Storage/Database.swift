import Foundation
import SQLite3

struct DatabaseError: Error {
  let code: Int32
  var damaged: Bool { code == SQLITE_CORRUPT || code == SQLITE_NOTADB }
}

enum Column: Equatable {
  case text(String)
  case integer(Int64)
  case real(Double)
  case blob(Data)
  case null

  var string: String? { if case .text(let value) = self { return value } else { return nil } }
  var int: Int64? { if case .integer(let value) = self { return value } else { return nil } }
  var double: Double? { if case .real(let value) = self { return value } else { return nil } }
  var data: Data? { if case .blob(let value) = self { return value } else { return nil } }

  init(_ value: String?) { self = value.map(Column.text) ?? .null }
  init(_ value: Date) { self = .real(value.timeIntervalSince1970) }
}

final class Database: @unchecked Sendable {
  private static let copied = unsafeBitCast(-1, to: sqlite3_destructor_type.self)
  private let lock = NSRecursiveLock()
  private var handle: OpaquePointer?
  private var depth = 0

  init(file: URL, schema: String) throws {
    let code = sqlite3_open_v2(file.path, &handle, SQLITE_OPEN_READWRITE | SQLITE_OPEN_CREATE | SQLITE_OPEN_FULLMUTEX, nil)
    guard code == SQLITE_OK else {
      sqlite3_close_v2(handle)
      throw DatabaseError(code: code)
    }
    sqlite3_busy_timeout(handle, 2_000)
    do {
      try check(sqlite3_exec(handle, "PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL; PRAGMA secure_delete = ON; \(schema)", nil, nil, nil))
    } catch {
      sqlite3_close_v2(handle)
      throw error
    }
  }

  deinit { close() }

  func close() {
    lock.withLock {
      sqlite3_close_v2(handle)
      handle = nil
    }
  }

  @discardableResult
  func run(_ sql: String, _ values: Column...) throws -> Int {
    try lock.withLock {
      _ = try read(sql, values)
      return Int(sqlite3_changes(handle))
    }
  }

  func rows(_ sql: String, _ values: Column...) throws -> [[Column]] {
    try lock.withLock { try read(sql, values) }
  }

  func transaction<Value>(_ work: () throws -> Value) throws -> Value {
    try lock.withLock {
      if depth > 0 { return try work() }
      _ = try read("BEGIN IMMEDIATE", [])
      depth += 1
      defer { depth -= 1 }
      do {
        let value = try work()
        _ = try read("COMMIT", [])
        return value
      } catch {
        _ = try? read("ROLLBACK", [])
        throw error
      }
    }
  }

  func empty() throws {
    try lock.withLock {
      _ = try read("VACUUM", [])
      _ = try read("PRAGMA wal_checkpoint(TRUNCATE)", [])
    }
  }

  private func check(_ code: Int32) throws {
    guard code == SQLITE_OK || code == SQLITE_ROW || code == SQLITE_DONE else { throw DatabaseError(code: code) }
  }

  private func read(_ sql: String, _ values: [Column]) throws -> [[Column]] {
    guard let handle else { throw DatabaseError(code: SQLITE_MISUSE) }
    var statement: OpaquePointer?
    try check(sqlite3_prepare_v2(handle, sql, -1, &statement, nil))
    defer { sqlite3_finalize(statement) }
    for (index, value) in values.enumerated() { try check(bind(value, at: Int32(index + 1), of: statement)) }
    var rows: [[Column]] = []
    while true {
      let code = sqlite3_step(statement)
      try check(code)
      guard code == SQLITE_ROW else { return rows }
      rows.append((0..<sqlite3_column_count(statement)).map { column($0, of: statement) })
    }
  }

  private func bind(_ value: Column, at index: Int32, of statement: OpaquePointer?) -> Int32 {
    switch value {
    case .text(let text): return sqlite3_bind_text(statement, index, text, -1, Self.copied)
    case .integer(let number): return sqlite3_bind_int64(statement, index, number)
    case .real(let number): return sqlite3_bind_double(statement, index, number)
    case .blob(let data):
      return data.withUnsafeBytes { sqlite3_bind_blob(statement, index, $0.baseAddress, Int32($0.count), Self.copied) }
    case .null: return sqlite3_bind_null(statement, index)
    }
  }

  private func column(_ index: Int32, of statement: OpaquePointer?) -> Column {
    switch sqlite3_column_type(statement, index) {
    case SQLITE_INTEGER: return .integer(sqlite3_column_int64(statement, index))
    case SQLITE_FLOAT: return .real(sqlite3_column_double(statement, index))
    case SQLITE_TEXT: return .text(String(cString: sqlite3_column_text(statement, index)))
    case SQLITE_BLOB:
      let count = Int(sqlite3_column_bytes(statement, index))
      guard let bytes = sqlite3_column_blob(statement, index), count > 0 else { return .blob(Data()) }
      return .blob(Data(bytes: bytes, count: count))
    default: return .null
    }
  }
}
