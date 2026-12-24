import Foundation

struct Happening: Sendable {
  let key: String
  let at: Date
  var knownAt: Date?
  var appointment: EntryData?
  var place: String?
  var value: Double?
}

struct RoutineFacts: Codable {
  let event: String
  let at: Date
  let zone: String
  var place: String?
  var subject: String?
  var room: String?
  var start: Date?
  var end: Date?
  var value: Double?
  var alarmId: String?
  var alarmAt: Date?
  var unknown: [String]?
  var reason: String?
}

struct RoutineView: Sendable {
  let now: Date
  let local: LocalTime
  let appointments: Appointments?
  let fix: Fix?
  let charging: Bool?
}

struct RoutineDecision {
  private static let secondsOfTolerance = 120.0

  let reason: String?
  let unknown: [String]
  let appointment: EntryData?

  init(
    _ rules: RoutineRules, _ happening: Happening, _ view: RoutineView, exceptions: [RoutineException],
    places: [PhoneRoutine.Place], lastFiredAt: Date?
  ) {
    let check = ConditionCheck(view: view, places: places) { entry in exceptions.contains { $0.covers(entry) } }
    let checked = rules.condition.map(check.result)
    unknown = checked?.unknown ?? []
    appointment = happening.appointment ?? checked?.appointment
    let age = view.now.timeIntervalSince(happening.knownAt ?? happening.at)
    if exceptions.contains(where: { $0.isQuiet(view.now) }) || happening.appointment.map(check.isExcepted) == true {
      reason = "exception"
    } else if age > rules.lateMinutes * 60 + Self.secondsOfTolerance {
      reason = "late"
    } else if checked?.holds == false {
      reason = "condition"
    } else if !unknown.isEmpty, rules.blind == .skip {
      reason = "unknown"
    } else if let lastFiredAt, view.now.timeIntervalSince(lastFiredAt) < rules.againMinutes * 60 {
      reason = "again"
    } else {
      reason = nil
    }
  }
}

struct ConditionCheck {
  struct Result {
    let holds: Bool?
    var unknown: [String] = []
    var appointment: EntryData?
  }

  let view: RoutineView
  let places: [PhoneRoutine.Place]
  let isExcepted: (EntryData) -> Bool

  func result(_ condition: RoutineCondition) -> Result {
    switch condition {
    case .all(let parts): return joined(parts.map(result), decisive: false)
    case .any(let parts): return joined(parts.map(result), decisive: true)
    case .not(let part):
      let checked = result(part)
      return Result(holds: checked.holds.map { !$0 }, unknown: checked.unknown)
    case .time(let from, let to):
      return Result(holds: LocalTime.isWithin(view.local.clock(view.now), from: from, to: to))
    case .days(let days): return Result(holds: days.contains(view.local.weekday(view.now)))
    case .at(let placeId): return known(isAt(placeId), "place")
    case .nextAppointment(let minutes, let before, let choice): return next(within: minutes * 60, before, choice)
    case .charging(let charging): return known(view.charging.map { $0 == charging }, "battery")
    }
  }

  private func known(_ holds: Bool?, _ source: String) -> Result {
    Result(holds: holds, unknown: holds == nil ? [source] : [])
  }

  private func joined(_ parts: [Result], decisive: Bool) -> Result {
    if let decided = parts.first(where: { $0.holds == decisive }) { return decided }
    var unknown: [String] = []
    for source in parts.flatMap(\.unknown) where !unknown.contains(source) { unknown.append(source) }
    return Result(
      holds: unknown.isEmpty ? !decisive : nil, unknown: unknown, appointment: parts.lazy.compactMap(\.appointment).first)
  }

  private func isAt(_ placeId: String) -> Bool? {
    guard let place = places.first(where: { $0.id == placeId }).map(PlaceArea.init), let fix = view.fix else { return nil }
    if place.isNear(fix.position, accuracy: fix.accuracy) { return true }
    return place.isOutside(fix.position, accuracy: fix.accuracy) ? false : nil
  }

  private func next(within seconds: Double, _ before: String?, _ choice: AppointmentChoice) -> Result {
    guard let appointments = view.appointments else { return known(nil, "calendar") }
    let found = appointments.next(after: view.now, within: seconds) { entry in
      choice.includes(entry) && !isExcepted(entry) && (before.map { view.local.clock(entry.startAt) < $0 } ?? true)
    }
    return Result(holds: found != nil, appointment: found)
  }
}

struct RoutineTemplate {
  private static let longest = 4_000
  let facts: RoutineFacts
  let appointment: EntryData?
  let view: RoutineView

  func filled(_ template: String) -> String {
    let start = appointment?.startAt
    let values: [String: String?] = [
      "subject": appointment?.title,
      "room": appointment?.place,
      "place": facts.place,
      "time": view.local.clock(start ?? facts.at),
      "minutes": start.map { String(max(0, Int(($0.timeIntervalSince(view.now) / 60).rounded()))) },
    ]
    var text = ""
    var rest = Substring(template)
    while let open = rest.firstIndex(of: "{") {
      text += rest[..<open]
      rest = rest[open...]
      guard let close = rest.firstIndex(of: "}"), let value = values[String(rest[rest.index(after: open)..<close])] else {
        text += "{"
        rest = rest.dropFirst()
        continue
      }
      text += value.flatMap(\.filled) ?? "?"
      rest = rest[rest.index(after: close)...]
    }
    return (text + rest).limited(Self.longest)
  }
}
