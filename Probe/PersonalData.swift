import Contacts
import CoreMotion
import EventKit
import Foundation

final class PersonalData {
  static let shared = PersonalData()

  private let events = EKEventStore()
  private let contacts = CNContactStore()
  private let motion = CMMotionActivityManager()

  func requestCalendar() async {
    do {
      let allowed = try await events.requestFullAccessToEvents()
      if allowed { readCalendar(.calendarRead) } else { Results.shared.set(.calendarRead, .failed, "denied") }
    } catch {
      Results.shared.set(.calendarRead, .failed, describe(error))
    }
  }

  func requestReminders() async {
    do {
      let allowed = try await events.requestFullAccessToReminders()
      let lists = events.calendars(for: .reminder).count
      Results.shared.set(.reminders, allowed ? .passed : .failed, allowed ? "\(lists) lists" : "denied")
    } catch {
      Results.shared.set(.reminders, .failed, describe(error))
    }
  }

  func requestContacts() async {
    do {
      _ = try await contacts.requestAccess(for: .contacts)
      readContacts(.contacts)
    } catch {
      Results.shared.set(.contacts, .failed, describe(error))
    }
  }

  func requestMotion() async {
    guard CMMotionActivityManager.isActivityAvailable() else {
      Results.shared.set(.motion, .failed, "not available")
      return
    }
    await withCheckedContinuation { done in
      motion.queryActivityStarting(from: Date().addingTimeInterval(-86_400), to: Date(), to: .main) { list, error in
        if let error {
          Results.shared.set(.motion, .failed, describe(error))
        } else {
          Results.shared.set(.motion, .passed, "\(list?.count ?? 0) entries in 24 h")
        }
        done.resume()
      }
    }
  }

  func readCalendar(_ check: Check) {
    guard EKEventStore.authorizationStatus(for: .event) == .fullAccess else {
      Results.shared.set(check, .failed, "no access")
      return
    }
    let range = events.predicateForEvents(withStart: Date(), end: Date().addingTimeInterval(1_209_600), calendars: nil)
    let calendars = events.calendars(for: .event).count
    let found = events.events(matching: range).count
    Results.shared.set(check, calendars > 0 ? .passed : .failed, "\(calendars) calendars, \(found) entries in 14 days")
  }

  func writeCalendar() {
    do {
      let event = EKEvent(eventStore: events)
      event.title = "Test entry"
      event.startDate = Date().addingTimeInterval(86_400)
      event.endDate = event.startDate.addingTimeInterval(900)
      event.calendar = events.defaultCalendarForNewEvents
      try events.save(event, span: .thisEvent, commit: true)
      let saved = event.eventIdentifier.flatMap { events.event(withIdentifier: $0) } != nil
      try events.remove(event, span: .thisEvent, commit: true)
      Results.shared.set(.calendarWrite, saved ? .passed : .failed, "written and removed")
    } catch {
      Results.shared.set(.calendarWrite, .failed, describe(error))
    }
  }

  func readContacts(_ check: Check) {
    let status = CNContactStore.authorizationStatus(for: .contacts)
    var count = 0
    do {
      let request = CNContactFetchRequest(keysToFetch: [CNContactIdentifierKey as CNKeyDescriptor])
      try contacts.enumerateContacts(with: request) { _, _ in count += 1 }
      Results.shared.set(check, .passed, "\(count) contacts\(status == .limited ? ", limited" : "")")
    } catch {
      Results.shared.set(check, .failed, describe(error))
    }
  }
}
