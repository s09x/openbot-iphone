import UIKit

@MainActor
final class BackgroundTime {
  private var task = UIBackgroundTaskIdentifier.invalid

  init(_ name: String) {
    task = UIApplication.shared.beginBackgroundTask(withName: "daily-life-\(name)") { [weak self] in
      MainActor.assumeIsolated { self?.end() }
    }
  }

  func end() {
    guard task != .invalid else { return }
    UIApplication.shared.endBackgroundTask(task)
    task = .invalid
  }
}
