import HealthKit
import OpenBotHealth
import UIKit

@MainActor
final class HealthPermission {
  private static let openAfterAnAnswer: Set<String> = ["bloodPressureSystolic", "bloodPressureDiastolic"]
  private static let askedForMedicationsKey = "run.openbot.mobile.dailyLifeAskedForMedications"

  static var askedForMedications: Bool {
    get { UserDefaults.standard.bool(forKey: askedForMedicationsKey) }
    set { UserDefaults.standard.set(newValue, forKey: askedForMedicationsKey) }
  }

  private let store: HKHealthStore

  init(store: HKHealthStore = HKHealthStore()) {
    self.store = store
  }

  func state(of names: [String]) async -> DailyPermission {
    guard HKHealthStore.isHealthDataAvailable() else { return .unsupported }
    let chosen = names.isEmpty ? ["steps"] : names
    let asked = await asked(among: chosen)
    return asked.isEmpty ? .notAsked : asked.count == chosen.count ? .allowed : .limited
  }

  func stateOfEverything() async -> DailyPermission {
    guard HKHealthStore.isHealthDataAvailable() else { return .unsupported }
    let names = HealthSamples.names.filter { !Self.openAfterAnAnswer.contains($0) }
    let read = Set(names.compactMap(Self.askedTogether))
    return await hasAsked(share: HealthCatalog.shareTypes(HealthSamples.names), read: read) ? .allowed : .notAsked
  }

  func asked(among names: [String]) async -> [String] {
    var asked: [String] = []
    for name in names {
      if let type = Self.askedTogether(name) {
        if await hasAsked(share: [], read: [type]) { asked.append(name) }
      } else if Self.askedForMedications {
        asked.append(name)
      }
    }
    return asked
  }

  func request(_ access: HealthAccess) async {
    guard HKHealthStore.isHealthDataAvailable() else { return }
    var read: Set<HKObjectType> = Set(access.read.compactMap(Self.askedTogether))
    if access.read.contains(HealthSamples.workouts) { read.formUnion(HealthCatalog.readTypes([HealthSamples.workouts])) }
    do {
      try await store.requestAuthorization(toShare: HealthCatalog.shareTypes(access.write), read: read)
      if #available(iOS 26.0, *), access.read.contains(HealthSamples.medications), !Self.askedForMedications {
        await Self.untilNothingIsPresented()
        try await store.requestPerObjectReadAuthorization(for: .userAnnotatedMedicationType(), predicate: nil)
        Self.askedForMedications = true
      }
    } catch {
      DailyLifeLog.failed("ask for Health", error)
    }
  }

  private static func untilNothingIsPresented() async {
    for _ in 0..<50 {
      let windows = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.flatMap(\.windows)
      if windows.allSatisfy({ $0.rootViewController?.presentedViewController == nil }) { return }
      try? await Task.sleep(for: .milliseconds(100))
    }
  }

  private func hasAsked(share: Set<HKSampleType>, read: Set<HKObjectType>) async -> Bool {
    (try? await store.statusForAuthorizationRequest(toShare: share, read: read)) == .unnecessary
  }

  private static func askedTogether(_ name: String) -> HKSampleType? {
    name == HealthSamples.medications ? nil : HealthSamples.type(name)
  }
}
