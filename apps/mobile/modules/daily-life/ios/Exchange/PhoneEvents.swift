import Foundation

enum EventKind: String, CaseIterable, Sendable {
  case fix = "location.fix"
  case left = "location.left"
  case visit = "location.visit"
  case locked = "phone.locked"
  case unlocked = "phone.unlocked"
  case battery = "phone.battery"
  case network = "phone.network"
  case call = "phone.call"
  case focus = "phone.focus"
  case motion = "motion"
  case health = "health.samples"
  case calendarSnapshot = "calendar.snapshot"
  case remindersSnapshot = "reminders.snapshot"
  case contactsSnapshot = "contacts.snapshot"
  case alarmsSnapshot = "alarms.snapshot"
  case alarmStopped = "alarm.stopped"
  case routineFired = "routine.fired"
  case messageAnswered = "message.answered"

  var source: DailySource? {
    switch self {
    case .fix, .left, .visit: return .location
    case .locked, .unlocked, .battery, .network: return .phone
    case .call: return .calls
    case .focus: return .focus
    case .motion: return .motion
    case .health: return .health
    case .calendarSnapshot: return .calendar
    case .remindersSnapshot: return .reminders
    case .contactsSnapshot: return .contacts
    case .alarmsSnapshot, .alarmStopped: return .alarms
    case .messageAnswered: return .messages
    case .routineFired: return nil
    }
  }
}

struct NoData: Codable, Sendable {}

struct Position: Codable, Equatable, Sendable {
  let latitude: Double
  let longitude: Double

  func meters(to other: Position) -> Double {
    let radians = Double.pi / 180
    let latitudes = (other.latitude - latitude) * radians
    let longitudes = (other.longitude - longitude) * radians
    let half =
      pow(sin(latitudes / 2), 2)
      + cos(latitude * radians) * cos(other.latitude * radians) * pow(sin(longitudes / 2), 2)
    return 2 * 6_371_000 * asin(min(1, sqrt(half)))
  }
}

struct FixData: Codable, Equatable, Sendable {
  let latitude: Double
  let longitude: Double
  let accuracy: Double
  @Nullable var moving: Bool?
}

struct LeftData: Codable, Sendable {
  enum Origin: String, Codable, Sendable { case updates, region, significant }

  let latitude: Double
  let longitude: Double
  let accuracy: Double
  let by: Origin
}

struct VisitData: Codable, Sendable {
  let latitude: Double
  let longitude: Double
  let accuracy: Double
  @Nullable var arrivedAt: Date?
  @Nullable var leftAt: Date?
}

struct BatteryData: Codable, Equatable, Sendable {
  let level: Double
  let charging: Bool
  let lowPower: Bool
}

struct NetworkData: Codable, Equatable, Sendable {
  enum Network: String, Codable, Sendable { case wifi, cellular, none }

  let network: Network
}

struct CallData: Codable, Equatable, Sendable {
  let active: Bool
}

struct FocusData: Codable, Equatable, Sendable {
  @Nullable var name: String?
}

struct MotionData: Codable, Equatable, Sendable {
  enum Activity: String, Codable, Sendable { case still, walking, running, cycling, driving, unknown }

  let activity: Activity
}

struct HealthSampleData: Codable, Equatable, Sendable {
  let id: String
  let from: Date
  let to: Date
  @Nullable var value: Double?
  @Nullable var unit: String?
  @Nullable var detail: String?
  @Nullable var source: String?
}

struct HealthData: Codable, Sendable {
  let type: String
  let samples: [HealthSampleData]
  let deleted: [String]
}

struct CalendarData: Codable, Equatable, Sendable {
  enum Kind: String, Codable, Sendable { case events, reminders }

  let id: String
  let title: String
  let account: String
  let writable: Bool
  let kind: Kind
}

struct EntryData: Codable, Equatable, Sendable {
  let id: String
  @Nullable var occurrenceAt: Date?
  let calendarId: String
  let version: String
  let title: String
  @Nullable var place: String?
  @Nullable var latitude: Double?
  @Nullable var longitude: Double?
  @Nullable var notes: String?
  @Nullable var link: String?
  let startAt: Date
  let endAt: Date
  let allDay: Bool
  @Nullable var zone: String?
  let repeats: Bool
  let cancelled: Bool
  @Nullable var organizer: String?
  let guests: Bool
  let editable: Bool
}

struct ReminderData: Codable, Equatable, Sendable {
  let id: String
  let listId: String
  let version: String
  let title: String
  @Nullable var notes: String?
  @Nullable var dueAt: Date?
  @Nullable var dueDay: String?
  let done: Bool
  let priority: Int
}

struct ContactData: Codable, Equatable, Sendable {
  struct Labeled: Codable, Equatable, Sendable {
    let label: String
    let value: String
  }

  struct Relation: Codable, Equatable, Sendable {
    let label: String
    let name: String
  }

  let id: String
  let name: String
  @Nullable var nickname: String?
  @Nullable var organization: String?
  let phones: [Labeled]
  let emails: [Labeled]
  let addresses: [Labeled]
  let relations: [Relation]
  @Nullable var birthday: String?
}

struct CalendarSnapshotData: Codable, Sendable {
  let revision: String
  let part: Int
  let parts: Int
  let from: Date
  let to: Date
  let calendars: [CalendarData]
  let entries: [EntryData]
}

struct RemindersSnapshotData: Codable, Sendable {
  let revision: String
  let part: Int
  let parts: Int
  let lists: [CalendarData]
  let reminders: [ReminderData]
}

struct ContactsSnapshotData: Codable, Sendable {
  let revision: String
  let part: Int
  let parts: Int
  let contacts: [ContactData]
}

struct AlarmData: Codable, Equatable, Sendable {
  let id: String
  let at: Date
  let label: String
}

struct AlarmsSnapshotData: Codable, Sendable {
  let alarms: [AlarmData]
}

struct AlarmStoppedData: Codable, Sendable {
  let alarmId: String
}

struct RoutineFiredData: Codable, Sendable {
  let routineId: String
  let eventKey: String
  let action: String
  let facts: String
}

struct MessageAnsweredData: Codable, Sendable {
  let messageId: String
  let text: String
}
