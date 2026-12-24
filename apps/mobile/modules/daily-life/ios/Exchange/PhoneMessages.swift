import Foundation

enum DailySource: String, Codable, CaseIterable, Sendable {
  case location, motion, phone, calls, focus, health, calendar, reminders, contacts, alarms, messages
}

enum DailyPermission: String, Codable, Sendable {
  case notAsked, allowed, limited, denied, unsupported

  var usable: Bool { self == .allowed || self == .limited }
}

enum CopyKind: String, Codable, CaseIterable, Sendable {
  case calendar, reminders, contacts

  var event: EventKind {
    switch self {
    case .calendar: return .calendarSnapshot
    case .reminders: return .remindersSnapshot
    case .contacts: return .contactsSnapshot
    }
  }
}

struct PhoneSettings: Codable, Equatable, Sendable {
  let revision: Int
  let sources: [Lossless<DailySource>]
  let calendars: [String]?
  let reminderLists: [String]?
  let healthTypes: [String]

  func has(_ source: DailySource) -> Bool {
    sources.contains { $0.value == source }
  }
}

struct Lossless<Value: RawRepresentable & Sendable>: Codable, Equatable, Sendable where Value.RawValue == String {
  let raw: String
  var value: Value? { Value(rawValue: raw) }

  init(from decoder: Decoder) throws {
    raw = try decoder.singleValueContainer().decode(String.self)
  }

  func encode(to encoder: Encoder) throws {
    var container = encoder.singleValueContainer()
    try container.encode(raw)
  }
}

struct SourcePermission: Encodable, Equatable, Sendable {
  let source: DailySource
  let permission: DailyPermission
}

struct PhoneDescription: Sendable {
  let app: String
  let system: String
  let zone: String
  let permissions: [SourcePermission]
  let runsRoutines: Bool
}

struct OrderResult: Codable, Equatable, Sendable {
  enum State: String, Codable, Sendable { case done, failed, overtaken, expired }

  let orderId: String
  let state: State
  let at: Date
  @Nullable var reason: String?
  @Nullable var value: String?
}

struct PhoneRequestHead: Encodable {
  struct Holds: Encodable {
    let settingsRevision: Int
    let routinesRevision: Int
    @Nullable var calendarRevision: String?
    @Nullable var remindersRevision: String?
    @Nullable var contactsRevision: String?
  }

  let responseKey: String
  let zone: String
  let app: String
  let system: String
  let waitSeconds: Int
  let runsRoutines: Bool
  let permissions: [SourcePermission]
  let results: [OrderResult]
  let holds: Holds

  func joined(with events: [Data]) throws -> Data {
    var body = try Wire.encoder.encode(self)
    body.removeLast()
    body.append(Data(",\"events\":[".utf8))
    body.append(contentsOf: events.joined(separator: Data(",".utf8)))
    body.append(Data("]}".utf8))
    return body
  }
}

struct PhoneReply {
  struct Refused: Decodable {
    let id: String
    let reason: String
  }

  struct Fields: Decodable {
    let serverTime: Date
    let received: [String]
    let refused: [Refused]
    let results: [String]
    let settings: PhoneSettings?
    let wants: [String]
    let nextContactSeconds: Double
    let address: String?
  }

  let fields: Fields
  let orders: [Data]
  let routines: PhoneRoutineList?

  init(_ data: Data) throws {
    fields = try Wire.decoder.decode(Fields.self, from: data)
    let object = try JSONSerialization.jsonObject(with: data) as? [String: Any]
    orders = (object?["orders"] as? [Any] ?? []).compactMap { try? JSONSerialization.data(withJSONObject: $0) }
    routines = try Wire.decoder.decode(Routines.self, from: data).routines
  }

  private struct Routines: Decodable {
    let routines: PhoneRoutineList?
  }
}

struct PhoneRoutineList: Codable, Equatable {
  let revision: Int
  let list: [PhoneRoutine]
}

struct PhoneRoutine: Codable, Equatable {
  struct Place: Codable, Equatable {
    let id: String
    let name: String
    let latitude: Double
    let longitude: Double
    let radius: Double
  }

  let id: String
  let trigger: String
  let exceptions: String
  let places: [Place]
}
