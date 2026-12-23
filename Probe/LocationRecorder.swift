import CoreLocation
import UIKit

final class LocationRecorder: NSObject, CLLocationManagerDelegate {
  static let shared = LocationRecorder()

  private let manager = CLLocationManager()
  private let regionIdentifier = "anchor"
  private let leaveDistance = 200.0
  private let settleSeconds = 300.0
  private let falseExitSeconds = 900.0
  private var wantsAlways = false
  private var settling: CLLocation?
  private var leftAt: Date?
  private(set) var lastFix: Date?
  private(set) var lastAccuracy = 0.0

  private var anchor: CLLocation? {
    didSet {
      let value = anchor.map { [$0.coordinate.latitude, $0.coordinate.longitude] }
      UserDefaults.standard.set(value, forKey: "anchor")
    }
  }

  var running: Bool {
    get { UserDefaults.standard.bool(forKey: "tracking") }
    set { UserDefaults.standard.set(newValue, forKey: "tracking") }
  }

  override private init() {
    super.init()
    manager.delegate = self
    if let saved = UserDefaults.standard.array(forKey: "anchor") as? [Double], saved.count == 2 {
      anchor = CLLocation(latitude: saved[0], longitude: saved[1])
    }
  }

  func resume() {
    if running { begin() }
  }

  func requestAccess() {
    wantsAlways = true
    switch manager.authorizationStatus {
    case .notDetermined: manager.requestWhenInUseAuthorization()
    case .authorizedWhenInUse: manager.requestAlwaysAuthorization()
    default: report()
    }
  }

  func start() {
    running = true
    begin()
    EventLog.shared.add("tracking", "on")
  }

  func stop() {
    running = false
    manager.stopUpdatingLocation()
    manager.stopMonitoringSignificantLocationChanges()
    manager.stopMonitoringVisits()
    for region in manager.monitoredRegions { manager.stopMonitoring(for: region) }
    anchor = nil
    settling = nil
    leftAt = nil
    EventLog.shared.add("tracking", "off")
  }

  private func begin() {
    guard manager.authorizationStatus == .authorizedAlways || manager.authorizationStatus == .authorizedWhenInUse
    else { return }
    manager.desiredAccuracy = kCLLocationAccuracyHundredMeters
    manager.distanceFilter = kCLDistanceFilterNone
    manager.pausesLocationUpdatesAutomatically = false
    manager.allowsBackgroundLocationUpdates = true
    manager.showsBackgroundLocationIndicator = false
    manager.startMonitoringSignificantLocationChanges()
    manager.startMonitoringVisits()
    manager.startUpdatingLocation()
  }

  private func report() {
    let status: String
    switch manager.authorizationStatus {
    case .authorizedAlways: status = "always"
    case .authorizedWhenInUse: status = "while using"
    case .denied: status = "denied"
    case .restricted: status = "restricted"
    default: status = "not asked"
    }
    let precise = manager.accuracyAuthorization == .fullAccuracy ? "precise" : "approximate"
    let outcome: CheckResult.Outcome =
      manager.authorizationStatus == .authorizedAlways && manager.accuracyAuthorization == .fullAccuracy
      ? .passed : .failed
    Results.shared.set(.location, outcome, "\(status), \(precise)")
  }

  func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
    guard manager.authorizationStatus != .notDetermined else { return }
    if wantsAlways, manager.authorizationStatus == .authorizedWhenInUse {
      wantsAlways = false
      manager.requestAlwaysAuthorization()
    }
    report()
    resume()
  }

  func locationManager(_: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
    guard let fix = locations.last, fix.horizontalAccuracy >= 0 else { return }
    lastFix = fix.timestamp
    lastAccuracy = fix.horizontalAccuracy
    guard fix.horizontalAccuracy <= leaveDistance, abs(fix.timestamp.timeIntervalSinceNow) < 60 else { return }
    if let anchor {
      if fix.distance(from: anchor) > leaveDistance + fix.horizontalAccuracy {
        leave("updates")
        self.anchor = nil
        settling = fix
      } else if let leftAt, Date().timeIntervalSince(leftAt) > falseExitSeconds {
        self.leftAt = nil
      }
    } else if leftAt == nil {
      setAnchor(fix)
    } else {
      settle(fix)
    }
  }

  func locationManager(_: CLLocationManager, didExitRegion region: CLRegion) {
    guard region.identifier == regionIdentifier else { return }
    leave("region")
  }

  func locationManager(_: CLLocationManager, didVisit visit: CLVisit) {
    EventLog.shared.add("visit", visit.departureDate == .distantFuture ? "arrived" : "left")
  }

  func locationManager(_: CLLocationManager, didFailWithError error: Error) {
    EventLog.shared.add("location-error", describe(error))
  }

  private func leave(_ source: String) {
    EventLog.shared.add("left", source)
    let check: Check = source == "updates" ? .leaveByUpdates : .leaveByRestarters
    if let leftAt {
      Results.shared.set(check, .passed, "\(Int(Date().timeIntervalSince(leftAt))) s after the first signal")
    } else {
      leftAt = Date()
      Results.shared.set(check, .passed, "first signal")
    }
  }

  private func settle(_ fix: CLLocation) {
    guard let start = settling, fix.distance(from: start) <= 100 else {
      settling = fix
      return
    }
    if fix.timestamp.timeIntervalSince(start.timestamp) >= settleSeconds { setAnchor(fix) }
  }

  private func setAnchor(_ fix: CLLocation) {
    anchor = fix
    leftAt = nil
    settling = nil
    let region = CLCircularRegion(center: fix.coordinate, radius: leaveDistance, identifier: regionIdentifier)
    region.notifyOnEntry = false
    region.notifyOnExit = true
    manager.startMonitoring(for: region)
    EventLog.shared.add("place-set")
  }
}
