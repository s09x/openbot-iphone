import Network
import UIKit

@MainActor
final class PhoneStateSource: PhoneSource {
  private static let batteryStep = 5.0

  let source = DailySource.phone
  var onChange: (RoutineEvent.Change, Date) -> Void = { _, _ in }
  var onBattery: (BatteryData, BatteryData, Date) -> Void = { _, _, _ in }
  private let recorder: Recorder
  private var observers: [NSObjectProtocol] = []
  private var monitor: NWPathMonitor?

  init(recorder: Recorder) {
    self.recorder = recorder
  }

  func permission() async -> DailyPermission { .allowed }

  func start(_: PhoneSettings) {
    guard observers.isEmpty else { return }
    UIDevice.current.isBatteryMonitoringEnabled = true
    observe(UIApplication.protectedDataWillBecomeUnavailableNotification) { $0.lockChanged(true, live: true) }
    observe(UIApplication.protectedDataDidBecomeAvailableNotification) { $0.lockChanged(false, live: true) }
    observe(UIDevice.batteryLevelDidChangeNotification) { $0.batteryChanged() }
    observe(UIDevice.batteryStateDidChangeNotification) { $0.batteryChanged() }
    observe(.NSProcessInfoPowerStateDidChange) { $0.batteryChanged() }
    let monitor = NWPathMonitor()
    monitor.pathUpdateHandler = { [weak self] path in
      let network: NetworkData.Network =
        path.status != .satisfied ? .none : path.usesInterfaceType(.cellular) ? .cellular : .wifi
      Task { @MainActor in self?.recorder.recordChange(.network, .network, NetworkData(network: network)) }
    }
    monitor.start(queue: .main)
    self.monitor = monitor
    batteryChanged()
    lockChanged(!UIApplication.shared.isProtectedDataAvailable, live: false)
  }

  func stop() {
    for observer in observers { NotificationCenter.default.removeObserver(observer) }
    observers = []
    monitor?.cancel()
    monitor = nil
  }

  func forget() {
    for fact in [FactName.battery, .network, .lock] { try? recorder.store.forget(fact) }
  }

  private func observe(_ name: Notification.Name, _ changed: @escaping @MainActor (PhoneStateSource) -> Void) {
    observers.append(
      NotificationCenter.default.addObserver(forName: name, object: nil, queue: .main) { [weak self] _ in
        MainActor.assumeIsolated { self.map(changed) }
      })
  }

  private func lockChanged(_ locked: Bool, live: Bool) {
    guard recorder.store.fact(.lock, as: Bool.self) != locked else { return }
    try? recorder.store.set(.lock, locked)
    let at = recorder.record(locked ? .locked : .unlocked, NoData())
    if live { onChange(locked ? .locked : .unlocked, at) }
  }

  private func batteryChanged() {
    let device = UIDevice.current
    guard device.batteryLevel >= 0 else { return }
    let now = BatteryData(
      level: Double((device.batteryLevel * 100).rounded()),
      charging: device.batteryState == .charging || device.batteryState == .full,
      lowPower: ProcessInfo.processInfo.isLowPowerModeEnabled)
    let last = recorder.store.fact(.battery, as: BatteryData.self)
    if let last, last.charging == now.charging, last.lowPower == now.lowPower,
      abs(last.level - now.level) < Self.batteryStep
    {
      return
    }
    try? recorder.store.set(.battery, now)
    let at = recorder.record(.battery, now)
    if let last { onBattery(last, now, at) }
  }
}
