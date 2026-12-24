import Foundation
import HealthKit
import OpenBotHealth

struct HealthRefusal: Error {
  let reason: String
}

actor HealthCopy {
  private static let samplesPerEvent = 500
  private static let samplesPerOrder = 20_000
  private static let secondsBack = 30 * 86_400.0

  private let store: HKHealthStore
  private let recorder: Recorder

  init(store: HKHealthStore, recorder: Recorder) {
    self.store = store
    self.recorder = recorder
  }

  func collect(_ name: String) async throws {
    guard let type = HealthSamples.type(name) else { return }
    let since = try firstDay(of: name)
    var anchor = recorder.store.fact(.healthAnchor(name), as: Data.self).flatMap(Self.anchor)
    let medications = await medicationNames(name)
    while true {
      let result = try await HKAnchoredObjectQueryDescriptor(
        predicates: [.sample(type: type, predicate: HKQuery.predicateForSamples(withStart: since, end: nil))],
        anchor: anchor, limit: Self.samplesPerEvent
      ).result(for: store)
      let samples = result.addedSamples.map { HealthSamples.data($0, name: name, medications: medications) }
      let deleted = result.deletedObjects.map { $0.uuid.uuidString.lowercased() }
      let saved = try NSKeyedArchiver.archivedData(withRootObject: result.newAnchor, requiringSecureCoding: true)
      try recorder.store.database.transaction {
        try recorder.store.set(.healthAnchor(name), saved)
        guard !samples.isEmpty || !deleted.isEmpty else { return }
        try recorder.keep(
          .health, at: samples.map(\.to).max(), HealthData(type: name, samples: samples, deleted: deleted))
      }
      anchor = result.newAnchor
      guard samples.count + deleted.count >= Self.samplesPerEvent else { return }
    }
  }

  func read(_ order: ReadHealth) async throws {
    for name in order.types {
      guard let type = HealthSamples.type(name) else {
        throw HealthRefusal(reason: "This iPhone does not know the Health type \(name).")
      }
      let samples = try await HKSampleQueryDescriptor(
        predicates: [.sample(type: type, predicate: HKQuery.predicateForSamples(withStart: order.from, end: order.to))],
        sortDescriptors: [SortDescriptor(\.endDate, order: .reverse)], limit: Self.samplesPerOrder
      ).result(for: store)
      let medications = await medicationNames(name)
      let found = samples.map { HealthSamples.data($0, name: name, medications: medications) }
      for start in stride(from: 0, to: found.count, by: Self.samplesPerEvent) {
        let part = Array(found[start..<min(start + Self.samplesPerEvent, found.count)])
        try recorder.keep(.health, at: part.map(\.to).max(), HealthData(type: name, samples: part, deleted: []))
      }
    }
  }

  func write(_ order: WriteHealth, id: String) async throws {
    guard let type = HealthCatalog.shareTypes([order.type]).first, order.type != HealthSamples.workouts else {
      throw HealthRefusal(reason: "Health entries of the type \(order.type) cannot be written.")
    }
    guard store.authorizationStatus(for: type) == .sharingAuthorized else {
      throw HealthRefusal(reason: "The iPhone does not allow writing \(order.type) to Health.")
    }
    let metadata: [String: Any] = [HKMetadataKeySyncIdentifier: id, HKMetadataKeySyncVersion: 1]
    let end = max(order.from, order.to)
    let sample: HKSample
    if let quantity = HealthCatalog.quantities[order.type] {
      sample = HKQuantitySample(
        type: quantity.type, quantity: HKQuantity(unit: quantity.unit, doubleValue: order.value / quantity.scale),
        start: order.from, end: end, metadata: metadata)
    } else {
      let value =
        order.type == HealthSamples.sleep
        ? HKCategoryValueSleepAnalysis.asleepUnspecified.rawValue : HKCategoryValue.notApplicable.rawValue
      guard let type = type as? HKCategoryType else { return }
      sample = HKCategorySample(type: type, value: value, start: order.from, end: end, metadata: metadata)
    }
    try await store.save(sample)
  }

  func hasWritten(_ order: WriteHealth, id: String) async throws -> Bool {
    guard let type = HealthCatalog.shareTypes([order.type]).first else { return false }
    let predicate = HKQuery.predicateForObjects(withMetadataKey: HKMetadataKeySyncIdentifier, allowedValues: [id])
    let found = try await HKSampleQueryDescriptor(
      predicates: [.sample(type: type, predicate: predicate)], sortDescriptors: [], limit: 1
    ).result(for: store)
    return !found.isEmpty
  }

  private func firstDay(of name: String) throws -> Date {
    if let since = recorder.store.fact(.healthSince(name), as: Date.self) { return since }
    let since = Date().addingTimeInterval(-Self.secondsBack)
    try recorder.store.set(.healthSince(name), since)
    return since
  }

  private func medicationNames(_ name: String) async -> [String: String] {
    guard name == HealthSamples.medications, #available(iOS 26.0, *) else { return [:] }
    let known = (try? await HKUserAnnotatedMedicationQueryDescriptor().result(for: store)) ?? []
    return Dictionary(
      known.map { ($0.medication.identifier.description, $0.nickname ?? $0.medication.displayText) },
      uniquingKeysWith: { first, _ in first })
  }

  private static func anchor(_ data: Data) -> HKQueryAnchor? {
    try? NSKeyedUnarchiver.unarchivedObject(ofClass: HKQueryAnchor.self, from: data)
  }
}
