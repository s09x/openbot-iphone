import Foundation

protocol SystemAlarms: Sendable {
  func ringTimes() throws -> [UUID: Date?]
  func set(_ id: UUID, at: Date, title: String, alarmId: String) async throws
  func remove(_ id: UUID) throws
}

enum AlarmProblem: Error {
  case notReadBack
  case ended
}

struct KeptAlarm: Equatable, Sendable {
  let id: String
  let systemId: UUID
  let at: Date
  let zone: String
  let label: String
}

extension KeptAlarm {
  init(id: String, at: Date, zone: TimeZone, label: String) {
    self.init(
      id: id, systemId: Digest.identifier([id, Instant.text(at), label]), at: at, zone: zone.identifier, label: label)
  }
}

actor AlarmBook {
  private static let sameTime = 1.0

  private let recorder: Recorder
  private let system: SystemAlarms
  private var hasEnded = false

  init(recorder: Recorder, system: SystemAlarms) {
    self.recorder = recorder
    self.system = system
  }

  func set(_ id: String, at: Date, label: String) async throws {
    let old = try kept().first { $0.id == id }
    let alarm = KeptAlarm(id: id, at: at, zone: .current, label: label)
    try await ring(alarm)
    try keep(alarm)
    if let old, old.systemId != alarm.systemId { try? system.remove(old.systemId) }
    try snapshot()
  }

  func remove(_ id: String) throws {
    let system = try self.system.ringTimes()
    if let alarm = try kept().first(where: { $0.id == id }) {
      if system.keys.contains(alarm.systemId) { try self.system.remove(alarm.systemId) }
      try forget(id)
    } else if let stray = UUID(uuidString: id), system.keys.contains(stray) {
      try self.system.remove(stray)
    }
    try snapshot()
  }

  func stopped(_ id: String) throws {
    guard try kept().contains(where: { $0.id == id }) else { return }
    try forget(id)
    recorder.record(.alarmStopped, AlarmStoppedData(alarmId: id))
    try snapshot()
  }

  func has(_ id: String, at: Date?) throws -> Bool {
    guard let alarm = try kept().first(where: { $0.id == id }) else { return false }
    return try at.map { try rings(alarm.systemId, at: $0) } ?? system.ringTimes().keys.contains(alarm.systemId)
  }

  func compare() throws {
    let system = try self.system.ringTimes()
    for alarm in try kept() where !system.keys.contains(alarm.systemId) {
      if alarm.at <= Date() { try stopped(alarm.id) } else { try forget(alarm.id) }
    }
    try snapshot()
  }

  func zoneChanged(to zone: TimeZone = .current) async throws {
    for alarm in try kept() where alarm.zone != zone.identifier {
      guard let before = TimeZone(identifier: alarm.zone), let at = Self.sameWallTime(alarm.at, from: before, to: zone),
        at > Date()
      else { continue }
      let moved = KeptAlarm(id: alarm.id, at: at, zone: zone, label: alarm.label)
      try await ring(moved)
      try keep(moved)
      if moved.systemId != alarm.systemId { try? system.remove(alarm.systemId) }
    }
    try snapshot()
  }

  func alarms() throws -> [AlarmData] {
    let system = try self.system.ringTimes()
    let known = try kept()
    let strays = system.filter { id, _ in !known.contains { $0.systemId == id } }
    return
      (known.filter { system.keys.contains($0.systemId) }.map { AlarmData(id: $0.id, at: $0.at, label: $0.label) }
      + strays.compactMap { id, at in at.map { AlarmData(id: id.uuidString.lowercased(), at: $0, label: "") } })
      .sorted { ($0.at, $0.id) < ($1.at, $1.id) }
  }

  func removeAll() throws -> [AlarmData] {
    hasEnded = true
    let removed = try alarms()
    for id in try system.ringTimes().keys { try system.remove(id) }
    return removed
  }

  func makeNeutral(_ title: String) async throws {
    hasEnded = true
    for alarm in try kept() where alarm.at > Date() { try await rename(alarm, title) }
  }

  func nameAgain() async throws {
    for alarm in try kept() where alarm.at > Date() { try await rename(alarm, alarm.label) }
  }

  private func rename(_ alarm: KeptAlarm, _ title: String) async throws {
    guard let zone = TimeZone(identifier: alarm.zone) else { return }
    let shown = KeptAlarm(id: alarm.id, at: alarm.at, zone: zone, label: title)
    guard shown.systemId != alarm.systemId else { return }
    try await ring(shown, mayEnd: true)
    try keep(KeptAlarm(id: alarm.id, systemId: shown.systemId, at: alarm.at, zone: alarm.zone, label: alarm.label))
    try system.remove(alarm.systemId)
  }

  static func sameWallTime(_ date: Date, from before: TimeZone, to after: TimeZone) -> Date? {
    var calendar = Calendar(identifier: .gregorian)
    calendar.timeZone = before
    let parts = calendar.dateComponents([.year, .month, .day, .hour, .minute, .second], from: date)
    calendar.timeZone = after
    return calendar.date(from: parts)
  }

  private func ring(_ alarm: KeptAlarm, mayEnd: Bool = false) async throws {
    guard mayEnd || !hasEnded else { throw AlarmProblem.ended }
    if try rings(alarm.systemId, at: alarm.at) { return }
    try await system.set(alarm.systemId, at: alarm.at, title: alarm.label, alarmId: alarm.id)
    guard mayEnd || !hasEnded else {
      try system.remove(alarm.systemId)
      throw AlarmProblem.ended
    }
    guard try rings(alarm.systemId, at: alarm.at) else { throw AlarmProblem.notReadBack }
  }

  private func rings(_ id: UUID, at: Date) throws -> Bool {
    guard let found = try system.ringTimes()[id] else { return false }
    return found.map { abs($0.timeIntervalSince(at)) < Self.sameTime } ?? true
  }

  func snapshot(evenUnchanged: Bool = false) throws {
    let alarms = try alarms()
    guard evenUnchanged || recorder.store.fact(.alarms) != alarms else { return }
    try recorder.store.database.transaction {
      try recorder.queue.replaceAll(.alarmsSnapshot) {
        try recorder.keep(.alarmsSnapshot, AlarmsSnapshotData(alarms: alarms))
      }
      try recorder.store.set(.alarms, alarms)
    }
  }

  private func kept() throws -> [KeptAlarm] {
    try recorder.store.database.rows("SELECT id, system_id, rings_at, zone, label FROM alarms ORDER BY rings_at")
      .compactMap { row in
        guard let id = row[0].string, let systemId = row[1].string.flatMap(UUID.init(uuidString:)),
          let at = row[2].double, let zone = row[3].string, let label = row[4].string
        else { return nil }
        return KeptAlarm(id: id, systemId: systemId, at: Date(timeIntervalSince1970: at), zone: zone, label: label)
      }
  }

  private func keep(_ alarm: KeptAlarm) throws {
    try recorder.store.database.run(
      "INSERT OR REPLACE INTO alarms(id, system_id, rings_at, zone, label) VALUES (?, ?, ?, ?, ?)",
      .text(alarm.id), .text(alarm.systemId.uuidString), Column(alarm.at), .text(alarm.zone), .text(alarm.label))
  }

  private func forget(_ id: String) throws {
    try recorder.store.database.run("DELETE FROM alarms WHERE id = ?", .text(id))
  }
}
