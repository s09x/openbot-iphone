import HealthKit
import UIKit

final class HealthProbe {
  static let shared = HealthProbe()

  private let store = HKHealthStore()
  private let types: [HKSampleType] = [
    HKQuantityType(.stepCount), HKQuantityType(.heartRate), HKCategoryType(.sleepAnalysis),
  ]
  private var observers: [HKObserverQuery] = []

  private var asked: Bool {
    get { UserDefaults.standard.bool(forKey: "health-asked") }
    set { UserDefaults.standard.set(newValue, forKey: "health-asked") }
  }

  func resume() {
    guard asked, observers.isEmpty else { return }
    for type in types {
      let query = HKObserverQuery(sampleType: type, predicate: nil) { _, done, error in
        if let error {
          EventLog.shared.add("health-observer", describe(error))
        } else {
          DispatchQueue.main.async {
            let background = DeviceState.shared.inBackground
            EventLog.shared.add("health-wake", "\(type.identifier) background \(background)")
            if background {
              Results.shared.setOnce(.healthWake, .passed, DeviceState.shared.locked ? "while locked" : "in background")
            }
          }
        }
        done()
      }
      store.execute(query)
      observers.append(query)
    }
  }

  func requestAccess() async {
    guard HKHealthStore.isHealthDataAvailable() else {
      Results.shared.set(.healthRead, .failed, "no Health on this device")
      return
    }
    do {
      try await store.requestAuthorization(toShare: [], read: Set(types))
      asked = true
      await read(.healthRead)
      await enableDelivery()
      await MainActor.run { self.resume() }
    } catch {
      Results.shared.set(.healthRead, .failed, describe(error))
    }
  }

  func read(_ check: Check) async {
    var found: [String] = []
    do {
      for type in types {
        let samples = try await HKSampleQueryDescriptor(
          predicates: [.sample(type: type)], sortDescriptors: [SortDescriptor(\.endDate, order: .reverse)], limit: 1
        ).result(for: store)
        if let newest = samples.first {
          let hours = Int(Date().timeIntervalSince(newest.endDate) / 3_600)
          found.append("\(type.identifier.replacingOccurrences(of: "HKQuantityTypeIdentifier", with: "").replacingOccurrences(of: "HKCategoryTypeIdentifier", with: "")) \(hours) h old")
        }
      }
      Results.shared.set(check, found.isEmpty ? .info : .passed, found.isEmpty ? "no data" : found.joined(separator: ", "))
    } catch {
      Results.shared.set(check, .failed, describe(error))
    }
  }

  private func enableDelivery() async {
    do {
      for type in types { try await store.enableBackgroundDelivery(for: type, frequency: .immediate) }
      Results.shared.set(.healthDelivery, .passed)
    } catch {
      Results.shared.set(.healthDelivery, .failed, describe(error))
    }
  }
}
