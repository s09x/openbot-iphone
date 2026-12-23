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

  func application(
    _ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?
  ) -> Bool {
    UIDevice.current.isBatteryMonitoringEnabled = true
    DeviceState.shared.start()
    recordLaunch(application, byLocation: options?[.location] != nil)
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

  private func recordLaunch(_ application: UIApplication, byLocation: Bool) {
    let background = application.applicationState == .background
    EventLog.shared.add("launch", "background \(background), location \(byLocation)")
    guard background else {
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
      Results.shared.set(.relaunchAfterRestart, .passed, "location \(byLocation), locked \(DeviceState.shared.locked)")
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
