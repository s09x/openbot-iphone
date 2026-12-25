import CoreMotion
import Foundation

@MainActor
enum MotionPermission {
  static var state: DailyPermission {
    guard CMMotionActivityManager.isActivityAvailable() else { return .unsupported }
    switch CMMotionActivityManager.authorizationStatus() {
    case .notDetermined: return .notAsked
    case .authorized: return .allowed
    default: return .denied
    }
  }

  static func request() async -> DailyPermission {
    guard state == .notAsked else { return state }
    let activities = CMMotionActivityManager()
    let now = Date()
    await withCheckedContinuation { done in
      activities.queryActivityStarting(from: now.addingTimeInterval(-60), to: now, to: .main) { _, _ in done.resume() }
    }
    return withExtendedLifetime(activities) { state }
  }
}

@MainActor
final class MotionSource: PhoneSource {
  private static let longestGap = 7 * 86_400.0
  private static let countsSeconds = 600.0

  let source = DailySource.motion
  private let recorder: Recorder
  private let activities = CMMotionActivityManager()
  private var filter = MotionFilter(reported: nil)
  private var running = false

  init(recorder: Recorder) {
    self.recorder = recorder
  }

  func permission() async -> DailyPermission { MotionPermission.state }

  func requestPermission(_: HealthAccess) async -> DailyPermission { await MotionPermission.request() }

  func start(_: PhoneSettings) {
    guard !running, CMMotionActivityManager.authorizationStatus() == .authorized else { return }
    running = true
    let last = recorder.store.fact(.motion, as: MotionReading.self)
    filter = MotionFilter(reported: last)
    Task {
      if let last {
        let from = max(last.at, Date().addingTimeInterval(-Self.longestGap))
        for reading in await history(from: from) { take(reading) }
      }
      guard running else { return }
      activities.startActivityUpdates(to: .main) { [weak self] activity in
        guard let reading = activity.flatMap(Self.reading) else { return }
        MainActor.assumeIsolated { self?.take(reading) }
      }
    }
  }

  func stop() {
    running = false
    activities.stopActivityUpdates()
  }

  func forget() {
    try? recorder.store.forget(.motion)
  }

  var movesNow: Bool? {
    guard running, let last = filter.reported, Date().timeIntervalSince(last.at) <= Self.countsSeconds else { return nil }
    switch last.activity {
    case .still: return false
    case .unknown: return nil
    default: return true
    }
  }

  func beforeContact() async {
    guard running else { return }
    report(filter.settle(until: Date()))
  }

  private func take(_ reading: MotionReading) {
    guard running else { return }
    report(filter.take(reading))
  }

  private func report(_ readings: [MotionReading]) {
    for reading in readings {
      try? recorder.store.set(.motion, reading)
      recorder.record(.motion, at: reading.at, MotionData(activity: reading.activity))
    }
  }

  private func history(from: Date) async -> [MotionReading] {
    await withCheckedContinuation { done in
      activities.queryActivityStarting(from: from, to: Date(), to: .main) { found, _ in
        done.resume(returning: (found ?? []).compactMap(Self.reading))
      }
    }
  }

  private nonisolated static func reading(_ activity: CMMotionActivity) -> MotionReading? {
    guard activity.confidence != .low else { return nil }
    let kind: MotionData.Activity =
      activity.automotive ? .driving
      : activity.cycling ? .cycling
      : activity.running ? .running
      : activity.walking ? .walking : activity.stationary ? .still : .unknown
    return MotionReading(activity: kind, at: activity.startDate)
  }
}
