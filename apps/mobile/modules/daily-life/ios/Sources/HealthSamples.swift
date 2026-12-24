import Foundation
import HealthKit
import OpenBotHealth

enum HealthSamples {
  static let sleep = "sleep"
  static let mindful = "mindfulMinutes"
  static let workouts = "workouts"
  static let medications = "medications"

  private static let minutes = "min"
  private static let longestName = 200
  private static let longestDetail = 100

  static let names: [String] = {
    var names = HealthCatalog.quantities.keys + [sleep, mindful, workouts]
    if #available(iOS 26.0, *) { names.append(medications) }
    return names.sorted()
  }()

  static func type(_ name: String) -> HKSampleType? {
    switch name {
    case sleep: return HKCategoryType(.sleepAnalysis)
    case mindful: return HKCategoryType(.mindfulSession)
    case workouts: return HKWorkoutType.workoutType()
    case medications:
      if #available(iOS 26.0, *) { return HKObjectType.medicationDoseEventType() }
      return nil
    default: return HealthCatalog.quantities[name]?.type
    }
  }

  static func data(_ sample: HKSample, name: String, medications: [String: String]) -> HealthSampleData {
    let (value, unit, detail) = content(sample, name: name, medications: medications)
    return HealthSampleData(
      id: sample.uuid.uuidString.lowercased(), from: sample.startDate, to: sample.endDate, value: value, unit: unit,
      detail: detail?.limited(longestDetail), source: sample.sourceRevision.source.name.limited(longestName).filled)
  }

  private static func content(
    _ sample: HKSample, name: String, medications: [String: String]
  ) -> (Double?, String?, String?) {
    let duration = (sample.endDate.timeIntervalSince(sample.startDate) / 6).rounded() / 10
    if let sample = sample as? HKQuantitySample, let quantity = HealthCatalog.quantities[name] {
      let factor = pow(10, Double(quantity.decimals))
      let value = (sample.quantity.doubleValue(for: quantity.unit) * quantity.scale * factor).rounded() / factor
      let unit = quantity.unit == HealthCatalog.beatsPerMinute && name != "respiratoryRate" ? "bpm" : quantity.unit.unitString
      return (value, unit, nil)
    }
    if let workout = sample as? HKWorkout {
      let activity = HealthCatalog.readActivityNames[workout.workoutActivityType] ?? "other"
      return ((workout.duration / 6).rounded() / 10, minutes, activity)
    }
    if let sample = sample as? HKCategorySample {
      return (duration, minutes, name == sleep ? stage(sample.value) : nil)
    }
    if #available(iOS 26.0, *), let dose = sample as? HKMedicationDoseEvent {
      let medicine = medications[dose.medicationConceptIdentifier.description] ?? "unknown"
      return (dose.doseQuantity, dose.unit.unitString, "\(state(dose.logStatus)): \(medicine)")
    }
    return (nil, nil, nil)
  }

  private static func stage(_ value: Int) -> String {
    switch HKCategoryValueSleepAnalysis(rawValue: value) {
    case .inBed: return "inBed"
    case .awake: return "awake"
    case .asleepCore: return "core"
    case .asleepDeep: return "deep"
    case .asleepREM: return "rem"
    default: return "asleep"
    }
  }

  @available(iOS 26.0, *)
  private static func state(_ status: HKMedicationDoseEvent.LogStatus) -> String {
    switch status {
    case .taken: return "taken"
    case .skipped: return "skipped"
    case .snoozed: return "snoozed"
    default: return "open"
    }
  }
}
