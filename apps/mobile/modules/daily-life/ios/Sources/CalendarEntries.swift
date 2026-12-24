import CoreLocation
import EventKit
import Foundation

enum CalendarEntries {
  private static let longestId = 200
  private static let longestTitle = 2_000
  private static let longestNotes = 10_000
  private static let longestLink = 4_000
  private static let longestName = 500
  private static let longestZone = 100

  static func calendar(_ calendar: EKCalendar) -> CalendarData {
    CalendarData(
      id: id(calendar.calendarIdentifier), title: calendar.title.limited(longestName),
      account: calendar.source.map { $0.title.limited(longestName) } ?? "",
      writable: calendar.allowsContentModifications,
      kind: calendar.allowedEntityTypes.contains(.reminder) ? .reminders : .events)
  }

  static func entry(_ event: EKEvent) -> EntryData? {
    guard let start = event.startDate, let end = event.isAllDay ? endOfDays(event) : event.endDate, let identifier = event.eventIdentifier,
      let calendar = event.calendar
    else { return nil }
    let position = event.structuredLocation?.geoLocation?.coordinate
    let repeats = event.hasRecurrenceRules || event.isDetached
    let floating = event.isAllDay || event.timeZone == nil
    let organizer = event.organizer.map { ($0.name ?? "").limited(longestName) }
    let texts = [
      event.title ?? "", event.location ?? "", event.notes ?? "", event.url?.absoluteString ?? "",
      calendar.calendarIdentifier,
    ]
    let times = [start, end].map { Instant.text(floating ? wallClock($0) : $0) }
    let state = [event.isAllDay, event.status == .canceled, event.hasAttendees, repeats].map { "\($0)" }
    return EntryData(
      id: id(seriesIdentifier(identifier)),
      occurrenceAt: repeats ? event.occurrenceDate.map { floating ? wallClock($0) : $0 } : nil,
      calendarId: id(calendar.calendarIdentifier),
      version: Digest.text(texts + times + state),
      title: (event.title ?? "").limited(longestTitle),
      place: event.location?.limited(longestTitle).filled,
      latitude: position?.latitude,
      longitude: position?.longitude,
      notes: event.notes?.limited(longestNotes).filled,
      link: event.url?.absoluteString.limited(longestLink),
      startAt: start,
      endAt: end,
      allDay: event.isAllDay,
      zone: event.timeZone?.identifier.limited(longestZone),
      repeats: repeats,
      cancelled: event.status == .canceled,
      organizer: organizer?.filled,
      guests: event.hasAttendees,
      editable: isEditable(event))
  }

  static func endOfDays(_ event: EKEvent) -> Date? {
    guard let start = event.startDate, let end = event.endDate else { return nil }
    let calendar = Calendar.current
    let midnight = calendar.startOfDay(for: end.addingTimeInterval(1))
    return midnight > start ? midnight : calendar.date(byAdding: .day, value: 1, to: calendar.startOfDay(for: start))
  }

  static func isEditable(_ event: EKEvent) -> Bool {
    event.calendar?.allowsContentModifications == true && event.organizer?.isCurrentUser != false
  }

  static func item(_ entry: EntryData) -> CopyItem {
    CopyItem(
      key: "\(entry.id)\n\(entry.occurrenceAt.map(Instant.text) ?? "")", version: entry.version,
      starts: entry.startAt, ends: entry.endAt)
  }

  static func reminder(_ reminder: EKReminder) -> ReminderData {
    let due = reminder.dueDateComponents
    let dueAt = due?.hour == nil ? nil : due.flatMap { $0.date ?? Calendar.current.date(from: $0) }
    let dueDay = due?.hour == nil ? due.flatMap(day) : nil
    let title = reminder.title ?? ""
    let listId = id(reminder.calendar?.calendarIdentifier ?? "none")
    return ReminderData(
      id: id(reminder.calendarItemIdentifier), listId: listId,
      version: Digest.text([
        title, reminder.notes ?? "", dueAt.map(Instant.text) ?? "", dueDay ?? "", "\(reminder.isCompleted)",
        "\(reminder.priority)", listId,
      ]),
      title: title.limited(longestTitle), notes: reminder.notes?.limited(longestNotes).filled, dueAt: dueAt,
      dueDay: dueDay, done: reminder.isCompleted, priority: reminder.priority)
  }

  static func id(_ identifier: String) -> String {
    identifier.utf16.count <= longestId ? identifier : Digest.text([identifier])
  }

  private static func seriesIdentifier(_ identifier: String) -> String {
    identifier.range(of: "/RID=").map { String(identifier[..<$0.lowerBound]) } ?? identifier
  }

  private static func wallClock(_ date: Date) -> Date {
    date.addingTimeInterval(TimeInterval(TimeZone.current.secondsFromGMT(for: date)))
  }

  private static func day(_ parts: DateComponents) -> String? {
    guard let year = parts.year, let month = parts.month, let day = parts.day else { return nil }
    return String(format: "%04d-%02d-%02d", year, month, day)
  }
}
