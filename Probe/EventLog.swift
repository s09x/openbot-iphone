import Foundation

struct LogEntry: Codable, Identifiable {
  let id: UUID
  let at: Date
  let kind: String
  let detail: String
  let locked: Bool
}

final class EventLog {
  static let shared = EventLog()
  static let changed = Notification.Name("run.openbot.probe.log-changed")

  private let queue = DispatchQueue(label: "run.openbot.probe.log")
  private let file: URL
  private var entries: [LogEntry] = []

  private init() {
    let folder = URL.applicationSupportDirectory
    try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
    file = folder.appending(path: "events.jsonl")
    let decoder = JSONDecoder()
    let saved = (try? String(contentsOf: file, encoding: .utf8)) ?? ""
    entries = saved.split(separator: "\n").compactMap { try? decoder.decode(LogEntry.self, from: Data($0.utf8)) }
  }

  func add(_ kind: String, _ detail: String = "") {
    let entry = LogEntry(id: UUID(), at: Date(), kind: kind, detail: detail, locked: DeviceState.shared.locked)
    queue.async {
      self.entries.append(entry)
      self.append(entry)
      DispatchQueue.main.async { NotificationCenter.default.post(name: Self.changed, object: nil) }
    }
  }

  func all() -> [LogEntry] {
    queue.sync { entries }
  }

  func clear() {
    queue.async {
      self.entries = []
      try? FileManager.default.removeItem(at: self.file)
      DispatchQueue.main.async { NotificationCenter.default.post(name: Self.changed, object: nil) }
    }
  }

  private func append(_ entry: LogEntry) {
    guard var line = try? JSONEncoder().encode(entry) else { return }
    line.append(0x0A)
    guard let handle = try? FileHandle(forWritingTo: file) else {
      if !FileManager.default.fileExists(atPath: file.path) {
        try? line.write(to: file, options: .completeFileProtectionUntilFirstUserAuthentication)
      }
      return
    }
    defer { try? handle.close() }
    _ = try? handle.seekToEnd()
    try? handle.write(contentsOf: line)
  }
}
