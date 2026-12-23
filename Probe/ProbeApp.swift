import SwiftUI
import UIKit

@main
struct ProbeApp: App {
  @UIApplicationDelegateAdaptor(AppDelegate.self) private var delegate

  var body: some Scene {
    WindowGroup { ProbeView() }
  }
}

final class AppDelegate: NSObject, UIApplicationDelegate {
  private let swipedKey = "ended-by-swipe"
  private let launchDecisionSeconds = 12.0
  private var opened = false

  func application(
    _ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?
  ) -> Bool {
    UIDevice.current.isBatteryMonitoringEnabled = true
    DeviceState.shared.start()
    watchLaunch(application, byLocation: options?[.location] != nil)
    LocationRecorder.shared.resume()
    HealthProbe.shared.resume()
    NotificationProbe.shared.start()
    BackgroundChecks.shared.registerRefresh()
    BackgroundChecks.shared.planRefresh()
    BackgroundChecks.shared.start()
    SigningProbe.readProfile()
    return true
  }

  func applicationWillTerminate(_: UIApplication) {
    UserDefaults.standard.set(Date(), forKey: swipedKey)
    EventLog.shared.add("ended")
  }

  private func watchLaunch(_ application: UIApplication, byLocation: Bool) {
    NotificationCenter.default.addObserver(
      forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main
    ) { [weak self] _ in
      guard let self, !self.opened else { return }
      self.opened = true
      EventLog.shared.add("active")
    }
    let lockedAtLaunch = DeviceState.shared.locked
    let task = application.beginBackgroundTask(withName: "launch")
    DispatchQueue.main.asyncAfter(deadline: .now() + launchDecisionSeconds) {
      self.recordLaunch(byLocation: byLocation, locked: lockedAtLaunch)
      application.endBackgroundTask(task)
    }
  }

  private func recordLaunch(byLocation: Bool, locked: Bool) {
    EventLog.shared.add("launch", "\(opened ? "opened" : "in background"), location \(byLocation)")
    guard !opened else {
      UserDefaults.standard.removeObject(forKey: swipedKey)
      saveBoot()
      return
    }
    if let ended = UserDefaults.standard.object(forKey: swipedKey) as? Date {
      let minutes = Int(Date().timeIntervalSince(ended) / 60)
      Results.shared.set(.relaunchAfterSwipe, .passed, "after \(minutes) min, location \(byLocation)")
      UserDefaults.standard.removeObject(forKey: swipedKey)
    }
    let saved = UserDefaults.standard.double(forKey: "boot")
    if saved > 0, abs(saved - bootTime) > 60 {
      Results.shared.set(.relaunchAfterRestart, .passed, "location \(byLocation), locked \(locked)")
    }
    saveBoot()
  }

  private var bootTime: Double {
    var value = timeval()
    var size = MemoryLayout<timeval>.stride
    return sysctlbyname("kern.boottime", &value, &size, nil, 0) == 0 ? Double(value.tv_sec) : 0
  }

  private func saveBoot() {
    UserDefaults.standard.set(bootTime, forKey: "boot")
  }
}
