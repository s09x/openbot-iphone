import CoreLocation
import UIKit

@MainActor
final class LocationSource: NSObject, PhoneSource, @preconcurrency CLLocationManagerDelegate {
  private static let stayRegion = "stay"
  private static let placeRegion = "place:"
  private static let mostPlaceRegions = 18
  private static let secondsForFix = 12.0
  private static let goodAccuracy = 30.0
  private static let freshSeconds = 10.0
  private static let recentSeconds = 600.0

  private struct Waiting {
    let since: Date
    let done: (Fix?) -> Void
  }

  let source = DailySource.location
  private let recorder: Recorder
  private let pace: RefreshPace
  private let see: (Sighting) -> Void
  private let movesNow: () -> Bool?
  private let manager = CLLocationManager()
  private var running = false
  private var relaunched: Bool
  private var latest: Fix?
  private var waiting: [UUID: Waiting] = [:]
  private var authorizationChanged: (() -> Void)?

  init(
    recorder: Recorder, pace: RefreshPace, launchedByLocation: Bool, movesNow: @escaping () -> Bool?,
    see: @escaping (Sighting) -> Void
  ) {
    self.recorder = recorder
    self.pace = pace
    self.movesNow = movesNow
    self.see = see
    relaunched = launchedByLocation
    super.init()
    manager.delegate = self
  }

  var isApproximate: Bool { manager.accuracyAuthorization == .reducedAccuracy }
  var runsAllDay: Bool { running && manager.authorizationStatus == .authorizedAlways }

  func permission() async -> DailyPermission {
    switch manager.authorizationStatus {
    case .notDetermined: return .notAsked
    case .authorizedAlways:
      return isApproximate || UIApplication.shared.backgroundRefreshStatus != .available ? .limited : .allowed
    case .authorizedWhenInUse: return .limited
    default: return .denied
    }
  }

  func requestPermission(_: HealthAccess) async -> DailyPermission {
    if manager.authorizationStatus == .notDetermined {
      await withCheckedContinuation { done in
        authorizationChanged = { done.resume() }
        manager.requestWhenInUseAuthorization()
      }
    }
    if manager.authorizationStatus == .authorizedWhenInUse {
      manager.requestAlwaysAuthorization()
      await SystemPrompt.finished()
    }
    return await permission()
  }

  func start(_: PhoneSettings) {
    guard manager.authorizationStatus == .authorizedAlways || manager.authorizationStatus == .authorizedWhenInUse
    else { return }
    watchPlaces()
    guard !running else { return }
    running = true
    manager.desiredAccuracy = kCLLocationAccuracyHundredMeters
    manager.distanceFilter = kCLDistanceFilterNone
    manager.pausesLocationUpdatesAutomatically = false
    manager.allowsBackgroundLocationUpdates = true
    manager.showsBackgroundLocationIndicator = false
    manager.startMonitoringSignificantLocationChanges()
    manager.startMonitoringVisits()
    manager.startUpdatingLocation()
  }

  func stop() {
    running = false
    manager.stopUpdatingLocation()
    manager.stopMonitoringSignificantLocationChanges()
    manager.stopMonitoringVisits()
    for region in manager.monitoredRegions { manager.stopMonitoring(for: region) }
    for id in waiting.keys { answer(id, nil) }
    latest = nil
  }

  func forget() {
    try? recorder.store.forget(.stay)
    try? recorder.store.forget(.lastFix)
  }

  func beforeContact() async {
    guard running else { return }
    let last = recorder.store.fact(.lastFix, as: Fix.self)
    if let latest, latest.at.timeIntervalSince(last?.at ?? .distantPast) >= pace.signOfLifeSeconds {
      send(latest)
    } else if Date().timeIntervalSince(latest?.at ?? .distantPast) > pace.oldFixSeconds {
      _ = await locate()
    }
  }

  func locate() async -> Fix? {
    guard running else { return nil }
    let since = Date()
    if let latest, since.timeIntervalSince(latest.at) < Self.freshSeconds, latest.accuracy <= Self.goodAccuracy {
      send(latest)
      return latest
    }
    let id = UUID()
    let fix = await withCheckedContinuation { continuation in
      waiting[id] = Waiting(since: since) { continuation.resume(returning: $0) }
      manager.desiredAccuracy = kCLLocationAccuracyBest
      DispatchQueue.main.asyncAfter(deadline: .now() + Self.secondsForFix) { [weak self] in
        guard let self else { return }
        self.answer(id, self.latest.flatMap { since.timeIntervalSince($0.at) < Self.freshSeconds ? $0 : nil })
      }
    }
    if let fix { send(fix) }
    return fix
  }

  func recentFix() async -> Fix? {
    if let latest, Date().timeIntervalSince(latest.at) <= Self.recentSeconds { return latest }
    return await locate()
  }

  func watchPlaces() {
    let places = recorder.store.fact(.routines, as: PhoneRoutineList.self)?.list.flatMap(\.places) ?? []
    let wanted = Dictionary(places.map { (Self.placeRegion + $0.id, $0) }, uniquingKeysWith: { first, _ in first })
    for region in manager.monitoredRegions where region.identifier.hasPrefix(Self.placeRegion) {
      if wanted[region.identifier] == nil { manager.stopMonitoring(for: region) }
    }
    for (identifier, place) in wanted.sorted(by: { $0.key < $1.key }).prefix(Self.mostPlaceRegions) {
      watch(Position(latitude: place.latitude, longitude: place.longitude), radius: place.radius, as: identifier)
    }
  }

  func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
    guard manager.authorizationStatus != .notDetermined else { return }
    authorizationChanged?()
    authorizationChanged = nil
    NotificationCenter.default.post(name: DailyLife.permissionsChanged, object: nil)
  }

  func locationManager(_: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
    for location in locations where location.horizontalAccuracy >= 0 {
      take(
        Fix(
          position: Position(latitude: location.coordinate.latitude, longitude: location.coordinate.longitude),
          accuracy: location.horizontalAccuracy, at: location.timestamp,
          speed: location.speed >= 0 ? location.speed : nil))
    }
  }

  func locationManager(_: CLLocationManager, didExitRegion region: CLRegion) {
    guard running, let region = region as? CLCircularRegion else { return }
    if region.identifier == Self.stayRegion { leaveStay(region) }
    let center = Position(latitude: region.center.latitude, longitude: region.center.longitude)
    see(Sighting(position: center, accuracy: region.radius, at: Date(), moving: nil, kind: .region))
  }

  func locationManager(_: CLLocationManager, didVisit visit: CLVisit) {
    guard running, visit.horizontalAccuracy >= 0 else { return }
    let arrived = visit.arrivalDate == .distantPast ? nil : visit.arrivalDate
    let left = visit.departureDate == .distantFuture ? nil : visit.departureDate
    recorder.record(
      .visit, at: left ?? arrived,
      VisitData(
        latitude: visit.coordinate.latitude, longitude: visit.coordinate.longitude,
        accuracy: visit.horizontalAccuracy, arrivedAt: arrived, leftAt: left))
    see(
      Sighting(
        position: Position(latitude: visit.coordinate.latitude, longitude: visit.coordinate.longitude),
        accuracy: visit.horizontalAccuracy, at: left ?? Date(), moving: left == nil ? false : nil,
        kind: left == nil ? .visit : .region, arrivedAt: left == nil ? arrived : nil))
  }

  func locationManager(_: CLLocationManager, didFailWithError error: Error) {
    DailyLifeLog.failed("read the location", error)
  }

  private func take(_ fix: Fix) {
    if let latest, fix.at < latest.at { return }
    latest = fix
    for (id, request) in waiting where fix.accuracy <= Self.goodAccuracy && fix.at >= request.since { answer(id, fix) }
    follow(fix)
    if FixFilter.isUseful(fix, after: recorder.store.fact(.lastFix)) { send(fix) }
    see(
      Sighting(
        position: fix.position, accuracy: fix.accuracy, at: fix.at, moving: fix.moving ?? movesNow(), kind: .fix))
  }

  private func follow(_ fix: Fix) {
    var stay = recorder.store.fact(.stay, as: Stay.self) ?? Stay()
    let before = stay
    switch stay.take(fix, relaunched: relaunched) {
    case .none, .left: break
    case .arrived(let center): watch(center, radius: LocationRules.leaveDistance, as: Self.stayRegion)
    case .leftByUpdates(let origin):
      recorder.record(
        .left, at: fix.at,
        LeftData(
          latitude: fix.position.latitude, longitude: fix.position.longitude, accuracy: fix.accuracy, by: origin))
    }
    relaunched = false
    if stay != before { try? recorder.store.set(.stay, stay) }
  }

  private func leaveStay(_ region: CLCircularRegion) {
    var stay = recorder.store.fact(.stay, as: Stay.self) ?? Stay()
    guard stay.regionLeft() else { return }
    try? recorder.store.set(.stay, stay)
    let position =
      latest?.position ?? Position(latitude: region.center.latitude, longitude: region.center.longitude)
    recorder.record(
      .left,
      LeftData(
        latitude: position.latitude, longitude: position.longitude, accuracy: latest?.accuracy ?? region.radius,
        by: .region))
  }

  private func send(_ fix: Fix) {
    if let last = recorder.store.fact(.lastFix, as: Fix.self), last.at >= fix.at { return }
    try? recorder.store.set(.lastFix, fix)
    recorder.record(
      .fix, at: fix.at,
      FixData(
        latitude: fix.position.latitude, longitude: fix.position.longitude, accuracy: fix.accuracy, moving: fix.moving))
  }

  private func answer(_ id: UUID, _ fix: Fix?) {
    guard let request = waiting.removeValue(forKey: id) else { return }
    if waiting.isEmpty { manager.desiredAccuracy = kCLLocationAccuracyHundredMeters }
    request.done(fix)
  }

  private func watch(_ position: Position, radius: Double, as identifier: String) {
    let center = CLLocationCoordinate2D(latitude: position.latitude, longitude: position.longitude)
    let radius = min(max(radius, LocationRules.stayDistance), manager.maximumRegionMonitoringDistance)
    let known = manager.monitoredRegions.first { $0.identifier == identifier } as? CLCircularRegion
    if let known, known.radius == radius, known.center.latitude == center.latitude,
      known.center.longitude == center.longitude
    {
      return
    }
    let region = CLCircularRegion(center: center, radius: radius, identifier: identifier)
    region.notifyOnEntry = identifier != Self.stayRegion
    region.notifyOnExit = true
    manager.startMonitoring(for: region)
  }
}
