import UIKit

@MainActor
enum SystemPrompt {
  private static let secondsToAppear: UInt64 = 1

  static func finished() async {
    try? await Task.sleep(nanoseconds: secondsToAppear * NSEC_PER_SEC)
    while UIApplication.shared.applicationState == .inactive {
      for await _ in NotificationCenter.default.notifications(named: UIApplication.didBecomeActiveNotification) { break }
    }
  }
}
