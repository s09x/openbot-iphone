import Foundation
import HealthKit
import UIKit

@MainActor
final class HealthSource: PhoneSource {
  let source = DailySource.health
  private let store = HKHealthStore()
  private let access: HealthPermission
  private let recorder: Recorder
  private let copy: HealthCopy
  private var observers: [String: HKObserverQuery] = [:]
  private var waitingForUnlock: Set<String> = []
  private var unlocked: NSObjectProtocol?
  private var types: [String] = []

  init(recorder: Recorder) {
    self.recorder = recorder
    copy = HealthCopy(store: store, recorder: recorder)
    access = HealthPermission(store: store)
    if recorder.store.fact(.askedForMedications) == true { HealthPermission.askedForMedications = true }
  }

  func permission() async -> DailyPermission { await access.state(of: types) }

  func requestPermission(_ health: HealthAccess) async -> DailyPermission {
    await access.request(health)
    return await permission()
  }

  func hasAsked(for names: [String]) async -> Bool {
    await access.asked(among: names).count == names.count
  }

  func start(_ settings: PhoneSettings) {
    guard HKHealthStore.isHealthDataAvailable() else { return }
    let wanted = settings.healthTypes.filter { HealthSamples.type($0) != nil }
    for name in types where !wanted.contains(name) {
      stop(name)
      forget(name)
    }
    types = wanted
    if unlocked == nil {
      unlocked = NotificationCenter.default.addObserver(
        forName: UIApplication.protectedDataDidBecomeAvailableNotification, object: nil, queue: .main
      ) { [weak self] _ in MainActor.assumeIsolated { self?.collectWaiting() } }
    }
    Task {
      for name in await access.asked(among: types) where types.contains(name) && observers[name] == nil { watch(name) }
    }
  }

  func stop() {
    for name in types { stop(name) }
    types = []
    waitingForUnlock = []
    if let unlocked { NotificationCenter.default.removeObserver(unlocked) }
    unlocked = nil
  }

  func forget() {
    for name in HealthSamples.names { forget(name) }
  }

  private func forget(_ name: String) {
    try? recorder.store.forget(.healthAnchor(name))
    try? recorder.store.forget(.healthSince(name))
  }

  func beforeContact() async {
    if UIApplication.shared.isProtectedDataAvailable { collectWaiting() }
  }

  func read(_ order: ReadHealth) async throws -> Bool {
    do {
      try await copy.read(order)
      return true
    } catch let error as HKError where error.code == .errorDatabaseInaccessible {
      return false
    }
  }

  func write(_ order: WriteHealth, id: String) async throws {
    try await copy.write(order, id: id)
  }

  func hasWritten(_ order: WriteHealth, id: String) async throws -> Bool {
    try await copy.hasWritten(order, id: id)
  }

  private func watch(_ name: String) {
    guard let type = HealthSamples.type(name) else { return }
    let query = HKObserverQuery(sampleType: type, predicate: nil) { [weak self] query, done, error in
      if let error { DailyLifeLog.failed("watch Health", error) }
      let isWatching = error == nil
      Task { @MainActor in
        if isWatching { await self?.collect(name) } else { self?.ended(query, name) }
        done()
      }
    }
    observers[name] = query
    store.execute(query)
    store.enableBackgroundDelivery(for: type, frequency: .immediate) { _, error in
      if let error { DailyLifeLog.failed("let Health start the app", error) }
    }
  }

  private func ended(_ query: HKQuery, _ name: String) {
    if observers[name] === query { observers[name] = nil }
  }

  private func stop(_ name: String) {
    if let query = observers.removeValue(forKey: name) { store.stop(query) }
    if let type = HealthSamples.type(name) { store.disableBackgroundDelivery(for: type) { _, _ in } }
    waitingForUnlock.remove(name)
  }

  private func collect(_ name: String) async {
    guard observers[name] != nil else { return }
    let time = BackgroundTime("health")
    defer { time.end() }
    do {
      try await copy.collect(name)
    } catch let error as HKError where error.code == .errorDatabaseInaccessible {
      waitingForUnlock.insert(name)
    } catch {
      DailyLifeLog.failed("read Health", error)
    }
  }

  private func collectWaiting() {
    let names = waitingForUnlock
    waitingForUnlock = []
    for name in names { Task { await collect(name) } }
  }
}
