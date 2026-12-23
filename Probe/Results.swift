import Foundation

enum Check: String, CaseIterable, Codable {
  case profile
  case groups
  case keychain
  case enclave
  case enclaveLocked
  case location
  case leaveByUpdates
  case leaveByRestarters
  case aliveInBackground
  case relaunchAfterSwipe
  case relaunchAfterRestart
  case unlockSignal
  case alarmSet
  case alarmHeard
  case alarmFromBackground
  case alarmFromBackgroundHeard
  case healthRead
  case healthLocked
  case healthDelivery
  case healthWake
  case calendarRead
  case calendarWrite
  case calendarLocked
  case reminders
  case contacts
  case contactsLocked
  case motion
  case network
  case networkLocked
  case refresh
  case urgentAllowed
  case replyFromLockScreen
}

struct CheckResult: Codable {
  enum Outcome: String, Codable { case passed, failed, info }
  let outcome: Outcome
  let detail: String
  let at: Date
}

final class Results {
  static let shared = Results()
  private let key = "results"
  private let queue = DispatchQueue(label: "run.openbot.probe.results")
  private var values: [String: CheckResult]

  private init() {
    let data = UserDefaults.standard.data(forKey: key)
    values = data.flatMap { try? JSONDecoder().decode([String: CheckResult].self, from: $0) } ?? [:]
  }

  func set(_ check: Check, _ outcome: CheckResult.Outcome, _ detail: String = "") {
    queue.sync {
      values[check.rawValue] = CheckResult(outcome: outcome, detail: detail, at: Date())
      if let data = try? JSONEncoder().encode(values) { UserDefaults.standard.set(data, forKey: key) }
    }
    EventLog.shared.add("result", "\(check.rawValue) \(outcome.rawValue) \(detail)")
  }

  func setOnce(_ check: Check, _ outcome: CheckResult.Outcome, _ detail: String = "") {
    if self[check]?.outcome == .passed { return }
    set(check, outcome, detail)
  }

  subscript(_ check: Check) -> CheckResult? {
    queue.sync { values[check.rawValue] }
  }

  func clear() {
    queue.sync {
      values = [:]
      UserDefaults.standard.removeObject(forKey: key)
    }
  }
}

func describe(_ error: Error) -> String {
  let value = error as NSError
  return "\(value.domain) \(value.code)"
}
