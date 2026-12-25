import CoreLocation
import UIKit

@MainActor
final class LocationPermission: NSObject, @preconcurrency CLLocationManagerDelegate {
  private static let askedForAlwaysKey = "run.openbot.mobile.dailyLifeAskedForAlways"

  private let manager = CLLocationManager()
  private var answered: (() -> Void)?

  override init() {
    super.init()
    manager.delegate = self
  }

  var isApproximate: Bool { manager.accuracyAuthorization == .reducedAccuracy }

  var state: DailyPermission {
    switch manager.authorizationStatus {
    case .notDetermined: return .notAsked
    case .authorizedAlways:
      return isApproximate || UIApplication.shared.backgroundRefreshStatus != .available ? .limited : .allowed
    case .authorizedWhenInUse: return .limited
    default: return .denied
    }
  }

  var always: DailyPermission {
    switch manager.authorizationStatus {
    case .notDetermined: return .notAsked
    case .authorizedAlways: return .allowed
    case .authorizedWhenInUse: return UserDefaults.standard.bool(forKey: Self.askedForAlwaysKey) ? .denied : .notAsked
    default: return .denied
    }
  }

  func request() async -> DailyPermission {
    if manager.authorizationStatus == .notDetermined {
      await withCheckedContinuation { done in
        answered = { done.resume() }
        manager.requestWhenInUseAuthorization()
      }
    }
    if manager.authorizationStatus == .authorizedWhenInUse {
      UserDefaults.standard.set(true, forKey: Self.askedForAlwaysKey)
      manager.requestAlwaysAuthorization()
      await SystemPrompt.finished()
    }
    return state
  }

  func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
    guard manager.authorizationStatus != .notDetermined else { return }
    answered?()
    answered = nil
  }
}
