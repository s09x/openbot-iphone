import UIKit

final class DeviceState {
  static let shared = DeviceState()
  private(set) var locked = false
  private var observers: [NSObjectProtocol] = []

  func start() {
    locked = !UIApplication.shared.isProtectedDataAvailable
    let center = NotificationCenter.default
    observers = [
      center.addObserver(
        forName: UIApplication.protectedDataWillBecomeUnavailableNotification, object: nil, queue: .main
      ) { [weak self] _ in
        self?.locked = true
        EventLog.shared.add("locked")
        AlarmProbe.phoneLocked()
        BackgroundChecks.shared.scheduleLockedRound()
      },
      center.addObserver(
        forName: UIApplication.protectedDataDidBecomeAvailableNotification, object: nil, queue: .main
      ) { [weak self] _ in
        self?.locked = false
        EventLog.shared.add("unlocked")
        Results.shared.setOnce(
          .unlockSignal, .passed, UIApplication.shared.applicationState == .active ? "app open" : "app in background")
      },
    ]
  }

  var inBackground: Bool { UIApplication.shared.applicationState == .background }
}
