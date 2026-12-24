import HealthKit

public struct HealthQuantity: @unchecked Sendable {
  public let identifier: HKQuantityTypeIdentifier
  public let unit: HKUnit
  public let total: Bool
  public let scale: Double
  public let decimals: Int

  public var type: HKQuantityType { HKQuantityType(identifier) }
}

public enum HealthCatalog {
  public static let beatsPerMinute = HKUnit.count().unitDivided(by: .minute())

  public static let quantities: [String: HealthQuantity] = [
    "steps": HealthQuantity(identifier: .stepCount, unit: .count(), total: true, scale: 1, decimals: 0),
    "distance": HealthQuantity(identifier: .distanceWalkingRunning, unit: .meter(), total: true, scale: 1, decimals: 0),
    "activeEnergy": HealthQuantity(identifier: .activeEnergyBurned, unit: .kilocalorie(), total: true, scale: 1, decimals: 0),
    "heartRate": HealthQuantity(identifier: .heartRate, unit: beatsPerMinute, total: false, scale: 1, decimals: 1),
    "restingHeartRate": HealthQuantity(identifier: .restingHeartRate, unit: beatsPerMinute, total: false, scale: 1, decimals: 1),
    "heartRateVariability": HealthQuantity(
      identifier: .heartRateVariabilitySDNN, unit: .secondUnit(with: .milli), total: false, scale: 1, decimals: 1),
    "weight": HealthQuantity(identifier: .bodyMass, unit: .gramUnit(with: .kilo), total: false, scale: 1, decimals: 1),
    "bodyFat": HealthQuantity(identifier: .bodyFatPercentage, unit: .percent(), total: false, scale: 100, decimals: 1),
    "water": HealthQuantity(identifier: .dietaryWater, unit: .literUnit(with: .milli), total: true, scale: 1, decimals: 0),
    "caffeine": HealthQuantity(identifier: .dietaryCaffeine, unit: .gramUnit(with: .milli), total: true, scale: 1, decimals: 0),
    "dietaryEnergy": HealthQuantity(identifier: .dietaryEnergyConsumed, unit: .kilocalorie(), total: true, scale: 1, decimals: 0),
    "protein": HealthQuantity(identifier: .dietaryProtein, unit: .gram(), total: true, scale: 1, decimals: 1),
    "carbohydrates": HealthQuantity(identifier: .dietaryCarbohydrates, unit: .gram(), total: true, scale: 1, decimals: 1),
    "fat": HealthQuantity(identifier: .dietaryFatTotal, unit: .gram(), total: true, scale: 1, decimals: 1),
    "basalEnergy": HealthQuantity(identifier: .basalEnergyBurned, unit: .kilocalorie(), total: true, scale: 1, decimals: 0),
    "flightsClimbed": HealthQuantity(identifier: .flightsClimbed, unit: .count(), total: true, scale: 1, decimals: 0),
    "cyclingDistance": HealthQuantity(identifier: .distanceCycling, unit: .meter(), total: true, scale: 1, decimals: 0),
    "swimmingDistance": HealthQuantity(identifier: .distanceSwimming, unit: .meter(), total: true, scale: 1, decimals: 0),
    "exerciseMinutes": HealthQuantity(identifier: .appleExerciseTime, unit: .minute(), total: true, scale: 1, decimals: 0),
    "standMinutes": HealthQuantity(identifier: .appleStandTime, unit: .minute(), total: true, scale: 1, decimals: 0),
    "walkingHeartRate": HealthQuantity(
      identifier: .walkingHeartRateAverage, unit: beatsPerMinute, total: false, scale: 1, decimals: 1),
    "respiratoryRate": HealthQuantity(identifier: .respiratoryRate, unit: beatsPerMinute, total: false, scale: 1, decimals: 1),
    "oxygenSaturation": HealthQuantity(identifier: .oxygenSaturation, unit: .percent(), total: false, scale: 100, decimals: 1),
    "bodyTemperature": HealthQuantity(identifier: .bodyTemperature, unit: .degreeCelsius(), total: false, scale: 1, decimals: 2),
    "wristTemperature": HealthQuantity(
      identifier: .appleSleepingWristTemperature, unit: .degreeCelsius(), total: false, scale: 1, decimals: 2),
    "vo2Max": HealthQuantity(identifier: .vo2Max, unit: HKUnit(from: "ml/kg*min"), total: false, scale: 1, decimals: 1),
    "bloodPressureSystolic": HealthQuantity(
      identifier: .bloodPressureSystolic, unit: .millimeterOfMercury(), total: false, scale: 1, decimals: 0),
    "bloodPressureDiastolic": HealthQuantity(
      identifier: .bloodPressureDiastolic, unit: .millimeterOfMercury(), total: false, scale: 1, decimals: 0),
    "bloodGlucose": HealthQuantity(identifier: .bloodGlucose, unit: HKUnit(from: "mg/dL"), total: false, scale: 1, decimals: 0),
    "insulin": HealthQuantity(identifier: .insulinDelivery, unit: .internationalUnit(), total: true, scale: 1, decimals: 2),
    "height": HealthQuantity(identifier: .height, unit: .meterUnit(with: .centi), total: false, scale: 1, decimals: 1),
    "bodyMassIndex": HealthQuantity(identifier: .bodyMassIndex, unit: .count(), total: false, scale: 1, decimals: 1),
    "leanBodyMass": HealthQuantity(identifier: .leanBodyMass, unit: .gramUnit(with: .kilo), total: false, scale: 1, decimals: 1),
    "waist": HealthQuantity(identifier: .waistCircumference, unit: .meterUnit(with: .centi), total: false, scale: 1, decimals: 1),
    "sugar": HealthQuantity(identifier: .dietarySugar, unit: .gram(), total: true, scale: 1, decimals: 1),
    "fiber": HealthQuantity(identifier: .dietaryFiber, unit: .gram(), total: true, scale: 1, decimals: 1),
    "sodium": HealthQuantity(identifier: .dietarySodium, unit: .gramUnit(with: .milli), total: true, scale: 1, decimals: 0),
    "alcohol": HealthQuantity(identifier: .numberOfAlcoholicBeverages, unit: .count(), total: true, scale: 1, decimals: 1),
    "environmentalSound": HealthQuantity(
      identifier: .environmentalAudioExposure, unit: .decibelAWeightedSoundPressureLevel(), total: false, scale: 1, decimals: 0),
    "headphoneSound": HealthQuantity(
      identifier: .headphoneAudioExposure, unit: .decibelAWeightedSoundPressureLevel(), total: false, scale: 1, decimals: 0),
  ]

  public static let writableQuantities: Set<String> = [
    "steps", "distance", "activeEnergy", "heartRate", "weight", "bodyFat", "water", "caffeine", "dietaryEnergy",
    "protein", "carbohydrates", "fat",
  ]

  public static let workoutDistances: [HKQuantityTypeIdentifier] = [
    .distanceWalkingRunning, .distanceCycling, .distanceSwimming,
  ]

  public static let activities: [String: HKWorkoutActivityType] = [
    "running": .running,
    "walking": .walking,
    "cycling": .cycling,
    "swimming": .swimming,
    "hiking": .hiking,
    "yoga": .yoga,
    "strengthTraining": .traditionalStrengthTraining,
    "hiit": .highIntensityIntervalTraining,
    "elliptical": .elliptical,
    "rowing": .rowing,
    "dance": .cardioDance,
    "pilates": .pilates,
    "tennis": .tennis,
    "soccer": .soccer,
    "basketball": .basketball,
    "climbing": .climbing,
    "crossTraining": .crossTraining,
    "stairs": .stairClimbing,
    "coreTraining": .coreTraining,
    "mindAndBody": .mindAndBody,
    "other": .other,
  ]

  public static let readActivityNames: [HKWorkoutActivityType: String] = {
    var names: [HKWorkoutActivityType: String] = [:]
    for (name, type) in activities { names[type] = name }
    names[.functionalStrengthTraining] = "strengthTraining"
    names[.socialDance] = "dance"
    names[.stairs] = "stairs"
    return names
  }()

  public static func readTypes(_ names: [String]) -> Set<HKObjectType> {
    var types = Set<HKObjectType>()
    for name in names {
      if let quantity = quantities[name] { types.insert(quantity.type) }
      switch name {
      case "sleep": types.insert(HKCategoryType(.sleepAnalysis))
      case "mindfulMinutes": types.insert(HKCategoryType(.mindfulSession))
      case "workouts":
        types.insert(HKWorkoutType.workoutType())
        types.insert(HKQuantityType(.activeEnergyBurned))
        for distance in workoutDistances { types.insert(HKQuantityType(distance)) }
      default: break
      }
    }
    return types
  }

  public static func shareTypes(_ names: [String]) -> Set<HKSampleType> {
    var types = Set<HKSampleType>()
    for name in names {
      if writableQuantities.contains(name), let quantity = quantities[name] { types.insert(quantity.type) }
      switch name {
      case "sleep": types.insert(HKCategoryType(.sleepAnalysis))
      case "mindfulMinutes": types.insert(HKCategoryType(.mindfulSession))
      case "workouts":
        types.insert(HKWorkoutType.workoutType())
        types.insert(HKQuantityType(.activeEnergyBurned))
        for distance in workoutDistances { types.insert(HKQuantityType(distance)) }
      default: break
      }
    }
    return types
  }

  public static func workoutDistance(for activity: HKWorkoutActivityType) -> HKQuantityTypeIdentifier {
    switch activity {
    case .cycling: return .distanceCycling
    case .swimming: return .distanceSwimming
    default: return .distanceWalkingRunning
    }
  }
}
