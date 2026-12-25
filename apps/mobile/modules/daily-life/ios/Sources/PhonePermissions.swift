import EventKit

@MainActor
final class PhonePermissions {
  static let sources: [DailySource] = [
    .location, .motion, .health, .calendar, .reminders, .contacts, .alarms, .messages,
  ]

  private let location = LocationPermission()
  private let health = HealthPermission()
  private let events = EKEventStore()

  var always: DailyPermission { location.always }
  var isApproximate: Bool { location.isApproximate }

  func states() async -> [SourcePermission] {
    var states: [SourcePermission] = []
    for source in Self.sources { states.append(SourcePermission(source: source, permission: await state(of: source))) }
    return states
  }

  func request(_ source: DailySource, _ access: HealthAccess) async -> DailyPermission {
    switch source {
    case .location: return await location.request()
    case .motion: return await MotionPermission.request()
    case .health: await health.request(access)
    case .calendar: await events.requestAccess(for: .event)
    case .reminders: await events.requestAccess(for: .reminder)
    case .contacts: await ContactsPermission.request()
    case .alarms: return await AlarmSystem.requestPermission()
    case .messages: return await MessagesPermission.request()
    case .phone, .calls, .focus: break
    }
    return await state(of: source)
  }

  private func state(of source: DailySource) async -> DailyPermission {
    switch source {
    case .location: return location.state
    case .motion: return MotionPermission.state
    case .health: return await health.stateOfEverything()
    case .calendar: return events.permission(for: .event)
    case .reminders: return events.permission(for: .reminder)
    case .contacts: return ContactsPermission.state
    case .alarms: return AlarmSystem.permission
    case .messages: return await MessagesPermission.state()
    case .phone, .calls: return .allowed
    case .focus: return .notAsked
    }
  }
}
