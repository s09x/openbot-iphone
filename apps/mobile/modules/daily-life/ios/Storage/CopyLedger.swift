import Foundation

struct CopyItem: Equatable, Sendable {
  let key: String
  let version: String
  let starts: Date
  let ends: Date

  func overlaps(from: Date, to: Date) -> Bool { starts < to && ends >= from }
}

struct CopyRange: Equatable, Sendable {
  let from: Date
  let to: Date

  static let nothing = CopyRange(from: Date(timeIntervalSince1970: 0), to: Date(timeIntervalSince1970: 0))
}

struct CopyLedger: Sendable {
  static let bytesPerPart = 150 * 1024
  private static let secondsAfterLastChange = 3 * 86_400.0

  let store: PhoneStore
  let queue: EventQueue

  func revision(_ kind: CopyKind) -> String? { store.fact(.revision(kind)) }

  func isUnsent(_ kind: CopyKind) throws -> Bool { try queue.has(kind.event) }

  func range(of items: [CopyItem], in window: CopyRange, for kind: CopyKind) throws -> CopyRange {
    let known = try stored(kind)
    guard revision(kind) != nil, try !isUnsent(kind) else { return window }
    var old = Dictionary(uniqueKeysWithValues: known.filter { $0.ends >= window.from }.map { ($0.key, $0) })
    var touched: [CopyItem] = []
    for item in items {
      let before = old.removeValue(forKey: item.key)
      if before != item { touched += [item] + (before.map { [$0] } ?? []) }
    }
    touched += old.values
    guard let first = touched.map(\.starts).min(), let last = touched.map(\.starts).max() else { return .nothing }
    return CopyRange(from: first, to: min(window.to, last.addingTimeInterval(Self.secondsAfterLastChange)))
  }

  func keep(_ kind: CopyKind, revision: String, items: [CopyItem], add: () throws -> Void) throws {
    try store.database.transaction {
      try store.database.run("DELETE FROM copies WHERE kind = ?", .text(kind.rawValue))
      for item in items {
        try store.database.run(
          "INSERT OR REPLACE INTO copies(kind, item, version, starts, ends) VALUES (?, ?, ?, ?, ?)",
          .text(kind.rawValue), .text(item.key), .text(item.version), Column(item.starts), Column(item.ends))
      }
      try store.set(.revision(kind), revision)
      try queue.replaceAll(kind.event, with: add)
    }
  }

  func forget(_ kind: CopyKind) throws {
    try store.database.transaction {
      try queue.removeAll(kind.event)
      try store.database.run("DELETE FROM copies WHERE kind = ?", .text(kind.rawValue))
      try store.forget(.revision(kind))
    }
  }

  static func parts<Item: Encodable>(_ items: [Item]) throws -> [[Item]] {
    var parts: [[Item]] = [[]]
    var bytes = 0
    for item in items {
      let length = try Wire.encoder.encode(item).count + 1
      if bytes + length > bytesPerPart, bytes > 0 {
        parts.append([])
        bytes = 0
      }
      parts[parts.count - 1].append(item)
      bytes += length
    }
    return parts
  }

  private func stored(_ kind: CopyKind) throws -> [CopyItem] {
    try store.database.rows("SELECT item, version, starts, ends FROM copies WHERE kind = ?", .text(kind.rawValue))
      .compactMap { row in
        guard let key = row[0].string, let version = row[1].string, let starts = row[2].double,
          let ends = row[3].double
        else { return nil }
        return CopyItem(
          key: key, version: version, starts: Date(timeIntervalSince1970: starts),
          ends: Date(timeIntervalSince1970: ends))
      }
  }
}
