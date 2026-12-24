import Foundation

struct PhoneOrder: Decodable, Sendable {
  let id: String
  let expiresAt: Date
  let action: PhoneAction

  private enum Keys: CodingKey { case id, expiresAt, kind, data }

  init(from decoder: Decoder) throws {
    let container = try decoder.container(keyedBy: Keys.self)
    id = try container.decode(String.self, forKey: .id)
    expiresAt = try container.decode(Date.self, forKey: .expiresAt)
    let kind = try container.decode(String.self, forKey: .kind)
    guard let read = PhoneAction.readers[kind] else {
      throw DecodingError.dataCorruptedError(forKey: .kind, in: container, debugDescription: "The order is unknown.")
    }
    action = try read(try container.superDecoder(forKey: .data))
  }
}

enum PhoneAction: Sendable {
  case setAlarm(SetAlarm)
  case removeAlarm(RemoveAlarm)
  case createEntry(CreateEntry)
  case changeEntry(ChangeEntry)
  case removeEntry(RemoveEntry)
  case createReminder(CreateReminder)
  case changeReminder(ChangeReminder)
  case removeReminder(RemoveReminder)
  case readHealth(ReadHealth)
  case writeHealth(WriteHealth)
  case locate
  case showMessage(ShowMessage)

  static let readers: [String: @Sendable (Decoder) throws -> PhoneAction] = [
    "alarm.set": { .setAlarm(try SetAlarm(from: $0)) },
    "alarm.remove": { .removeAlarm(try RemoveAlarm(from: $0)) },
    "calendar.create": { .createEntry(try CreateEntry(from: $0)) },
    "calendar.change": { .changeEntry(try ChangeEntry(from: $0)) },
    "calendar.remove": { .removeEntry(try RemoveEntry(from: $0)) },
    "reminder.create": { .createReminder(try CreateReminder(from: $0)) },
    "reminder.change": { .changeReminder(try ChangeReminder(from: $0)) },
    "reminder.remove": { .removeReminder(try RemoveReminder(from: $0)) },
    "health.read": { .readHealth(try ReadHealth(from: $0)) },
    "health.write": { .writeHealth(try WriteHealth(from: $0)) },
    "location.now": { _ in .locate },
    "message.show": { .showMessage(try ShowMessage(from: $0)) },
  ]

  static let kinds = Set(readers.keys)

  var source: DailySource {
    switch self {
    case .setAlarm, .removeAlarm: return .alarms
    case .createEntry, .changeEntry, .removeEntry: return .calendar
    case .createReminder, .changeReminder, .removeReminder: return .reminders
    case .readHealth, .writeHealth: return .health
    case .locate: return .location
    case .showMessage: return .messages
    }
  }
}

struct SetAlarm: Decodable, Sendable {
  let alarmId: String
  let at: Date
  let label: String
}

struct RemoveAlarm: Decodable, Sendable {
  let alarmId: String
}

enum FieldChange<Value: Sendable>: Sendable {
  case keep
  case clear
  case set(Value)

  func applied(to current: Value?) -> Value? {
    switch self {
    case .keep: return current
    case .clear: return nil
    case .set(let value): return value
    }
  }

  var isKept: Bool {
    if case .keep = self { return true }
    return false
  }
}

extension KeyedDecodingContainer {
  func change<Value: Decodable>(_ key: Key) throws -> FieldChange<Value> {
    guard contains(key) else { return .keep }
    return try decodeNil(forKey: key) ? .clear : .set(decode(Value.self, forKey: key))
  }
}

struct EntryChange: Decodable, Sendable {
  let title: String?
  let place: FieldChange<String>
  let notes: FieldChange<String>
  let startAt: Date?
  let endAt: Date?
  let allDay: Bool?

  private enum Keys: CodingKey { case title, place, notes, startAt, endAt, allDay }

  init(from decoder: Decoder) throws {
    let container = try decoder.container(keyedBy: Keys.self)
    title = try container.decodeIfPresent(String.self, forKey: .title)
    place = try container.change(.place)
    notes = try container.change(.notes)
    startAt = try container.decodeIfPresent(Date.self, forKey: .startAt)
    endAt = try container.decodeIfPresent(Date.self, forKey: .endAt)
    allDay = try container.decodeIfPresent(Bool.self, forKey: .allDay)
  }
}

struct CreateEntry: Decodable, Sendable {
  let calendarId: String?
  let entry: EntryChange
}

struct ChangeEntry: Decodable, Sendable {
  let entryId: String
  let occurrenceAt: Date?
  let version: String
  let following: Bool?
  let change: EntryChange
}

struct RemoveEntry: Decodable, Sendable {
  let entryId: String
  let occurrenceAt: Date?
  let version: String
  let following: Bool?
}

struct ReminderChange: Decodable, Sendable {
  let title: String?
  let notes: FieldChange<String>
  let dueAt: FieldChange<Date>
  let dueDay: FieldChange<String>
  let done: Bool?

  private enum Keys: CodingKey { case title, notes, dueAt, dueDay, done }

  init(from decoder: Decoder) throws {
    let container = try decoder.container(keyedBy: Keys.self)
    title = try container.decodeIfPresent(String.self, forKey: .title)
    notes = try container.change(.notes)
    dueAt = try container.change(.dueAt)
    dueDay = try container.change(.dueDay)
    done = try container.decodeIfPresent(Bool.self, forKey: .done)
  }
}

struct CreateReminder: Decodable, Sendable {
  let listId: String?
  let reminder: ReminderChange
}

struct ChangeReminder: Decodable, Sendable {
  let reminderId: String
  let version: String
  let change: ReminderChange
}

struct RemoveReminder: Decodable, Sendable {
  let reminderId: String
  let version: String
}

struct ReadHealth: Decodable, Sendable {
  let types: [String]
  let from: Date
  let to: Date
}

struct WriteHealth: Decodable, Sendable {
  let type: String
  let value: Double
  let from: Date
  let to: Date
}

struct ShowMessage: Decodable, Sendable {
  let messageId: String
  let title: String
  let text: String
  let link: String?
  let urgent: Bool
  let reply: Bool
}
