import AlarmKit
import AppIntents
import SwiftUI

public protocol DailyAlarmIntents: AnyObject {
  @available(iOS 17.0, *)
  static func stopIntent(alarmId: String) -> any LiveActivityIntent
}

@available(iOS 26.1, *)
struct AlarmClock: SystemAlarms {
  private struct NoMetadata: AlarmMetadata {}

  private static let intents = NSClassFromString("OpenBotDailyLifeIntents") as? DailyAlarmIntents.Type

  static var permission: DailyPermission {
    switch AlarmManager.shared.authorizationState {
    case .notDetermined: return .notAsked
    case .authorized: return .allowed
    default: return .denied
    }
  }

  func ringTimes() throws -> [UUID: Date?] {
    Dictionary(
      try AlarmManager.shared.alarms.map { ($0.id, Self.time($0)) }, uniquingKeysWith: { first, _ in first })
  }

  func set(_ id: UUID, at: Date, title: String, alarmId: String) async throws {
    let alert = AlarmPresentation.Alert(title: LocalizedStringResource(stringLiteral: title))
    let attributes = AlarmAttributes<NoMetadata>(
      presentation: AlarmPresentation(alert: alert), metadata: NoMetadata(), tintColor: .accentColor)
    _ = try await AlarmManager.shared.schedule(
      id: id,
      configuration: .alarm(
        schedule: .fixed(at), attributes: attributes, stopIntent: Self.intents?.stopIntent(alarmId: alarmId)))
  }

  func remove(_ id: UUID) throws {
    try AlarmManager.shared.cancel(id: id)
  }

  private static func time(_ alarm: Alarm) -> Date? {
    if case .fixed(let date) = alarm.schedule { return date }
    return nil
  }
}

struct NoAlarmClock: SystemAlarms {
  func ringTimes() throws -> [UUID: Date?] { [:] }
  func set(_: UUID, at _: Date, title _: String, alarmId _: String) async throws { throw AlarmProblem.notReadBack }
  func remove(_: UUID) throws {}
}

enum AlarmSystem {
  static let current: SystemAlarms = {
    if #available(iOS 26.1, *) { return AlarmClock() }
    return NoAlarmClock()
  }()

  static var permission: DailyPermission {
    if #available(iOS 26.1, *) { return AlarmClock.permission }
    return .unsupported
  }

  static func requestPermission() async -> DailyPermission {
    if #available(iOS 26.1, *) { _ = try? await AlarmManager.shared.requestAuthorization() }
    return permission
  }

  static func removeAll() throws -> [AlarmData] {
    try current.ringTimes().compactMap { id, at in
      try current.remove(id)
      return at.map { AlarmData(id: id.uuidString.lowercased(), at: $0, label: "") }
    }
  }
}

@MainActor
final class AlarmSource: PhoneSource {
  let source = DailySource.alarms
  let book: AlarmBook
  private var watching: Task<Void, Never>?
  private var zoneObserver: NSObjectProtocol?

  init(recorder: Recorder) {
    book = AlarmBook(recorder: recorder, system: AlarmSystem.current)
  }

  func permission() async -> DailyPermission { AlarmSystem.permission }

  func requestPermission(_: HealthAccess) async -> DailyPermission { await AlarmSystem.requestPermission() }

  func start(_: PhoneSettings) {
    guard watching == nil, #available(iOS 26.1, *), AlarmClock.permission == .allowed else { return }
    zoneObserver = NotificationCenter.default.addObserver(
      forName: .NSSystemTimeZoneDidChange, object: nil, queue: .main
    ) { [weak self] _ in MainActor.assumeIsolated { self?.follow { try await $0.zoneChanged() } } }
    watching = Task { [book] in
      await Self.attempt { try await book.compare() }
      await Self.attempt { try await book.nameAgain() }
      await Self.attempt { try await book.zoneChanged() }
      for await _ in AlarmManager.shared.alarmUpdates {
        await Self.attempt { try await book.compare() }
      }
    }
  }

  func stop() {
    watching?.cancel()
    watching = nil
    if let zoneObserver { NotificationCenter.default.removeObserver(zoneObserver) }
    zoneObserver = nil
  }

  func wanted() {
    follow { try await $0.snapshot(evenUnchanged: true) }
  }

  func stopped(_ alarmId: String) async {
    await Self.attempt { try await book.stopped(alarmId) }
  }

  private func follow(_ work: @escaping @Sendable (AlarmBook) async throws -> Void) {
    let time = BackgroundTime("alarms")
    Task { [book] in
      await Self.attempt { try await work(book) }
      time.end()
    }
  }

  private static func attempt(_ work: () async throws -> Void) async {
    do { try await work() } catch { DailyLifeLog.failed("follow the alarms", error) }
  }
}
