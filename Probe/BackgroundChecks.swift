import BackgroundTasks
import Foundation
import UIKit

final class BackgroundChecks {
  static let shared = BackgroundChecks()

  private let refreshIdentifier = "run.openbot.probe.refresh"
  private let lockedRoundDelay = 780.0
  private let page = URL(string: "https://www.apple.com/library/test/success.html")
  private var timer: DispatchSourceTimer?
  private var lockedRoundAt: Date?
  private var backgroundMinutes = 0

  private var lastTick: Date? {
    get { UserDefaults.standard.object(forKey: "last-tick") as? Date }
    set { UserDefaults.standard.set(newValue, forKey: "last-tick") }
  }

  func registerRefresh() {
    BGTaskScheduler.shared.register(forTaskWithIdentifier: refreshIdentifier, using: .main) { task in
      self.planRefresh()
      Results.shared.setOnce(.refresh, .passed, DeviceState.shared.locked ? "while locked" : "unlocked")
      task.setTaskCompleted(success: true)
    }
  }

  func planRefresh() {
    let request = BGAppRefreshTaskRequest(identifier: refreshIdentifier)
    request.earliestBeginDate = Date().addingTimeInterval(900)
    do {
      try BGTaskScheduler.shared.submit(request)
    } catch {
      EventLog.shared.add("refresh-not-planned", describe(error))
    }
  }

  func start() {
    if let lastTick, LocationRecorder.shared.running {
      let minutes = Int(Date().timeIntervalSince(lastTick) / 60)
      if minutes > 2 { EventLog.shared.add("gap", "\(minutes) min") }
    }
    let timer = DispatchSource.makeTimerSource(queue: .main)
    timer.schedule(deadline: .now() + 60, repeating: 60)
    timer.setEventHandler { [weak self] in self?.tick() }
    timer.resume()
    self.timer = timer
  }

  func scheduleLockedRound() {
    lockedRoundAt = Date().addingTimeInterval(lockedRoundDelay)
  }

  private func tick() {
    if let lastTick, Date().timeIntervalSince(lastTick) > 180, LocationRecorder.shared.running {
      EventLog.shared.add("gap", "\(Int(Date().timeIntervalSince(lastTick) / 60)) min")
    }
    lastTick = Date()
    guard DeviceState.shared.inBackground else {
      backgroundMinutes = 0
      return
    }
    backgroundMinutes += 1
    if backgroundMinutes == 5 || backgroundMinutes % 60 == 0 {
      Results.shared.set(.aliveInBackground, .passed, "\(backgroundMinutes) min without a break")
    }
    guard DeviceState.shared.locked, let lockedRoundAt, Date() >= lockedRoundAt else { return }
    self.lockedRoundAt = nil
    Task { await lockedRound() }
  }

  private func lockedRound() async {
    EventLog.shared.add("locked-round")
    await HealthProbe.shared.read(.healthLocked)
    PersonalData.shared.readCalendar(.calendarLocked)
    PersonalData.shared.readContacts(.contactsLocked)
    SigningProbe.sign(.enclaveLocked)
    await AlarmProbe.setAndRemoveInBackground()
    await measureNetwork(.networkLocked)
  }

  func measureNetwork(_ check: Check) async {
    guard let page else { return }
    let configuration = URLSessionConfiguration.ephemeral
    configuration.timeoutIntervalForRequest = 8
    configuration.requestCachePolicy = .reloadIgnoringLocalCacheData
    let session = URLSession(configuration: configuration)
    let start = Date()
    do {
      _ = try await session.data(from: page)
      Results.shared.set(check, .passed, "\(Int(Date().timeIntervalSince(start) * 1_000)) ms")
    } catch {
      Results.shared.set(check, .failed, describe(error))
    }
  }
}
