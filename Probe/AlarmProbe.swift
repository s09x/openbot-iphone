import AlarmKit
import AppIntents
import SwiftUI
import UIKit

@available(iOS 26.0, *)
struct ProbeAlarmMetadata: AlarmMetadata {}

@available(iOS 26.0, *)
struct StopProbeAlarmIntent: LiveActivityIntent {
  static let title: LocalizedStringResource = "Stop the test alarm"

  func perform() async throws -> some IntentResult {
    EventLog.shared.add("alarm-stopped")
    return .result()
  }
}

enum AlarmProbe {
  private static let waitingKey = "alarm-waits-for-lock"

  static var waitsForLock: Bool {
    get { UserDefaults.standard.bool(forKey: waitingKey) }
    set { UserDefaults.standard.set(newValue, forKey: waitingKey) }
  }

  static func requestAccess() async {
    guard #available(iOS 26.0, *) else {
      Results.shared.set(.alarmSet, .failed, "needs iOS 26")
      return
    }
    do {
      let state = try await AlarmManager.shared.requestAuthorization()
      EventLog.shared.add("alarm-access", String(describing: state))
    } catch {
      Results.shared.set(.alarmSet, .failed, describe(error))
    }
  }

  static func ringSoon() async {
    guard #available(iOS 26.0, *) else { return }
    await set(after: 120, check: .alarmSet)
  }

  static func phoneLocked() {
    guard waitsForLock else { return }
    waitsForLock = false
    guard #available(iOS 26.0, *) else { return }
    let task = UIApplication.shared.beginBackgroundTask(withName: "alarm")
    Task {
      await set(after: 60, check: .alarmFromBackground)
      await MainActor.run { UIApplication.shared.endBackgroundTask(task) }
    }
  }

  static func setAndRemoveInBackground() async {
    guard #available(iOS 26.0, *) else { return }
    let id = UUID()
    do {
      _ = try await AlarmManager.shared.schedule(id: id, configuration: configuration(at: Date().addingTimeInterval(864_000)))
      let found = try AlarmManager.shared.alarms.contains { $0.id == id }
      try AlarmManager.shared.cancel(id: id)
      let removed = try !AlarmManager.shared.alarms.contains { $0.id == id }
      Results.shared.set(
        .alarmFromBackground, found && removed ? .passed : .failed, "set \(found), removed \(removed)")
    } catch {
      Results.shared.set(.alarmFromBackground, .failed, describe(error))
    }
  }

  @available(iOS 26.0, *)
  private static func set(after seconds: TimeInterval, check: Check) async {
    let id = UUID()
    do {
      _ = try await AlarmManager.shared.schedule(id: id, configuration: configuration(at: Date().addingTimeInterval(seconds)))
      let found = try AlarmManager.shared.alarms.contains { $0.id == id }
      Results.shared.set(check, found ? .passed : .failed, "read back \(found)")
    } catch {
      Results.shared.set(check, .failed, describe(error))
    }
  }

  @available(iOS 26.0, *)
  private static func configuration(at date: Date) -> AlarmManager.AlarmConfiguration<ProbeAlarmMetadata> {
    let presentation = AlarmPresentation(alert: alert())
    let attributes = AlarmAttributes<ProbeAlarmMetadata>(
      presentation: presentation, metadata: ProbeAlarmMetadata(), tintColor: .blue)
    return .alarm(schedule: .fixed(date), attributes: attributes, stopIntent: StopProbeAlarmIntent())
  }

  @available(iOS 26.0, *)
  private static func alert() -> AlarmPresentation.Alert {
    if #available(iOS 26.1, *) { return AlarmPresentation.Alert(title: "Test alarm") }
    let stop = AlarmButton(text: "Stop", textColor: .white, systemImageName: "stop.circle")
    return AlarmPresentation.Alert(title: "Test alarm", stopButton: stop)
  }
}
