import Foundation

struct RoutineRules: Decodable, Sendable {
  let event: RoutineEvent
  let condition: RoutineCondition?
  let action: RoutineAction
  let lateMinutes: Double
  let blind: Blind
  let againMinutes: Double
  let notBefore: Date
  let lastFiredAt: Date?
  let fired: [String]

  enum Blind: String, Decodable, Sendable { case skip, run }
}

struct AppointmentChoice: Decodable, Sendable {
  let calendars: [String]?
  let words: [String]

  static let any = AppointmentChoice(calendars: nil, words: [])

  func includes(_ entry: EntryData) -> Bool {
    (calendars?.contains(entry.calendarId) ?? true) && Self.hasWord(entry.title, words)
  }

  static func hasWord(_ title: String, _ words: [String]) -> Bool {
    let lower = title.lowercased()
    return words.isEmpty
      || words.contains { word in
        let wanted = word.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        return wanted.isEmpty || lower.contains(wanted)
      }
  }
}

enum RoutineEvent: Decodable, Sendable {
  enum Move: String, Decodable, Sendable { case left, arrived }
  enum Moment: String, Decodable, Sendable { case before, start, end }
  enum Change: String, Decodable, Sendable { case locked, unlocked, charging, notCharging }

  case place(Move, placeId: String?)
  case appointment(Moment, minutes: Double, AppointmentChoice)
  case phone(Change)
  case battery(below: Double)

  private enum Keys: CodingKey { case kind, what, placeId, minutes, below }

  init(from decoder: Decoder) throws {
    let container = try decoder.container(keyedBy: Keys.self)
    switch try container.decode(String.self, forKey: .kind) {
    case "place":
      self = .place(
        try container.decode(Move.self, forKey: .what),
        placeId: try container.decodeIfPresent(String.self, forKey: .placeId))
    case "appointment":
      self = .appointment(
        try container.decode(Moment.self, forKey: .what), minutes: try container.decode(Double.self, forKey: .minutes),
        try AppointmentChoice(from: decoder))
    case "phone": self = .phone(try container.decode(Change.self, forKey: .what))
    case "battery": self = .battery(below: try container.decode(Double.self, forKey: .below))
    default:
      throw DecodingError.dataCorruptedError(forKey: .kind, in: container, debugDescription: "The event is unknown.")
    }
  }

  var name: String {
    switch self {
    case .place(let what, _): return "place.\(what.rawValue)"
    case .appointment(let what, _, _): return "appointment.\(what.rawValue)"
    case .phone(let what): return "phone.\(what.rawValue)"
    case .battery: return "battery"
    }
  }
}

indirect enum RoutineCondition: Decodable, Sendable {
  case all([RoutineCondition])
  case any([RoutineCondition])
  case not(RoutineCondition)
  case time(from: String, to: String)
  case days([Int])
  case at(placeId: String)
  case nextAppointment(withinMinutes: Double, before: String?, AppointmentChoice)
  case charging(Bool)

  private enum Keys: CodingKey { case kind, of, from, to, days, placeId, withinMinutes, before, charging }

  init(from decoder: Decoder) throws {
    let container = try decoder.container(keyedBy: Keys.self)
    switch try container.decode(String.self, forKey: .kind) {
    case "all": self = .all(try container.decode([RoutineCondition].self, forKey: .of))
    case "any": self = .any(try container.decode([RoutineCondition].self, forKey: .of))
    case "not": self = .not(try container.decode(RoutineCondition.self, forKey: .of))
    case "time":
      self = .time(from: try container.decode(String.self, forKey: .from), to: try container.decode(String.self, forKey: .to))
    case "days": self = .days(try container.decode([Int].self, forKey: .days))
    case "at": self = .at(placeId: try container.decode(String.self, forKey: .placeId))
    case "nextAppointment":
      self = .nextAppointment(
        withinMinutes: try container.decode(Double.self, forKey: .withinMinutes),
        before: try container.decodeIfPresent(String.self, forKey: .before), try AppointmentChoice(from: decoder))
    case "charging": self = .charging(try container.decode(Bool.self, forKey: .charging))
    default:
      throw DecodingError.dataCorruptedError(forKey: .kind, in: container, debugDescription: "The condition is unknown.")
    }
  }

  var parts: [RoutineCondition] {
    switch self {
    case .all(let parts), .any(let parts): return parts.flatMap(\.parts)
    case .not(let part): return part.parts
    default: return [self]
    }
  }
}

enum RoutineAction: Decodable, Sendable {
  enum Loudness: String, Decodable, Sendable { case quiet, normal, urgent, critical }

  case message(title: String, text: String, loud: Loudness)
  case alarm(label: String, minutesBeforeAppointment: Double?, inMinutes: Double?)

  private enum Keys: CodingKey { case kind, title, text, loud, label, minutesBeforeAppointment, inMinutes }

  init(from decoder: Decoder) throws {
    let container = try decoder.container(keyedBy: Keys.self)
    switch try container.decode(String.self, forKey: .kind) {
    case "message":
      self = .message(
        title: try container.decode(String.self, forKey: .title), text: try container.decode(String.self, forKey: .text),
        loud: try container.decode(Loudness.self, forKey: .loud))
    case "alarm":
      self = .alarm(
        label: try container.decode(String.self, forKey: .label),
        minutesBeforeAppointment: try container.decodeIfPresent(Double.self, forKey: .minutesBeforeAppointment),
        inMinutes: try container.decodeIfPresent(Double.self, forKey: .inMinutes))
    default:
      throw DecodingError.dataCorruptedError(forKey: .kind, in: container, debugDescription: "The action is unknown.")
    }
  }

  var name: String {
    if case .message = self { return "message" }
    return "alarm"
  }
}

enum RoutineException: Decodable, Sendable {
  case occurrence(entryId: String, occurrenceAt: Date?)
  case series(entryId: String)
  case words([String])
  case until(Date)

  private enum Keys: CodingKey { case kind, entryId, occurrenceAt, words, until }

  init(from decoder: Decoder) throws {
    let container = try decoder.container(keyedBy: Keys.self)
    switch try container.decode(String.self, forKey: .kind) {
    case "occurrence":
      self = .occurrence(
        entryId: try container.decode(String.self, forKey: .entryId),
        occurrenceAt: try container.decodeIfPresent(Date.self, forKey: .occurrenceAt))
    case "series": self = .series(entryId: try container.decode(String.self, forKey: .entryId))
    case "words": self = .words(try container.decode([String].self, forKey: .words))
    case "until": self = .until(try container.decode(Date.self, forKey: .until))
    default:
      throw DecodingError.dataCorruptedError(forKey: .kind, in: container, debugDescription: "The exception is unknown.")
    }
  }

  func covers(_ entry: EntryData) -> Bool {
    switch self {
    case .occurrence(let id, let at): return entry.id == id && entry.occurrenceAt == at
    case .series(let id): return entry.id == id
    case .words(let words): return !words.isEmpty && AppointmentChoice.hasWord(entry.title, words)
    case .until: return false
    }
  }

  func isQuiet(_ now: Date) -> Bool {
    if case .until(let until) = self { return now < until }
    return false
  }
}
