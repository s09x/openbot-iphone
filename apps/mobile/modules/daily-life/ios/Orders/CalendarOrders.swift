import EventKit
import Foundation

struct CalendarOrders {
  private static let overtaken = "The entry was changed in the meantime. Nothing was written."
  private static let gone = "The entry is no longer in the calendar."
  private static let readOnly = "Only the organizer can change this entry, or its calendar is read-only."
  private static let hour = 3_600.0

  private static let listNotChosen = "This list is not switched on in Daily life. Name a list that is."
  private static let notChosen = "This calendar is not switched on in Daily life. Name a calendar that is."

  let calendar: CalendarStore
  let calendars: [String]?
  let lists: [String]?

  func create(_ order: CreateEntry, _ attempt: OrderAttempt) async throws -> OrderOutcome {
    try await calendar.write { store in
      guard let title = order.entry.title, let start = order.entry.startAt else {
        return .failed("A new entry needs a title and a start.")
      }
      let end = order.entry.endAt ?? start.addingTimeInterval(Self.hour)
      if attempt.interrupted, let made = Self.madeBefore(title, start, attempt.startedAt, store) { return Self.done(made) }
      let target =
        order.calendarId.map { id in store.calendars(for: .event).first { CalendarEntries.id($0.calendarIdentifier) == id } }
        ?? store.defaultCalendarForNewEvents
      guard let target else { return .failed("The calendar does not exist on the iPhone.") }
      guard Self.isChosen(target, calendars) else { return .failed(Self.notChosen) }
      guard target.allowsContentModifications else { return .failed("The calendar is read-only.") }
      guard !attempt.isOver else { return .expired }
      let event = EKEvent(eventStore: store)
      event.calendar = target
      event.title = title
      event.location = order.entry.place.applied(to: nil)
      event.notes = order.entry.notes.applied(to: nil)
      event.isAllDay = order.entry.allDay ?? false
      event.startDate = start
      event.endDate = event.isAllDay ? Self.lastSecond(end) : end
      try store.save(event, span: .thisEvent, commit: true)
      return Self.done(event)
    }
  }

  func change(_ order: ChangeEntry, _ attempt: OrderAttempt) async throws -> OrderOutcome {
    try await calendar.write { store in
      let search = CalendarSearch(store: store)
      let found = search.find(order.entryId, order.occurrenceAt, version: order.version)
      guard case .found(let event) = found else {
        if attempt.interrupted, let changed = Self.madeBefore(order, attempt, found, search) { return Self.done(changed) }
        return found.isGone ? .failed(Self.gone) : .overtaken(Self.overtaken)
      }
      guard Self.isChosen(event.calendar, calendars) else { return .failed(Self.notChosen) }
      guard CalendarEntries.isEditable(event) else { return .failed(Self.readOnly) }
      guard !attempt.isOver else { return .expired }
      Self.apply(order.change, to: event)
      try store.save(event, span: order.following == true ? .futureEvents : .thisEvent, commit: true)
      return Self.done(event)
    }
  }

  func remove(_ order: RemoveEntry, _ attempt: OrderAttempt) async throws -> OrderOutcome {
    try await calendar.write { store in
      let found = CalendarSearch(store: store).find(order.entryId, order.occurrenceAt, version: order.version)
      guard case .found(let event) = found else {
        if attempt.interrupted, found.isGone { return .done(nil) }
        return found.isGone ? .failed(Self.gone) : .overtaken(Self.overtaken)
      }
      guard Self.isChosen(event.calendar, calendars) else { return .failed(Self.notChosen) }
      guard CalendarEntries.isEditable(event) else { return .failed(Self.readOnly) }
      guard !attempt.isOver else { return .expired }
      try store.remove(event, span: order.following == true ? .futureEvents : .thisEvent, commit: true)
      return .done(nil)
    }
  }

  func createReminder(_ order: CreateReminder, _ attempt: OrderAttempt) async throws -> OrderOutcome {
    guard let title = order.reminder.title else { return .failed("A new reminder needs a title.") }
    if attempt.interrupted,
      let made = await calendar.reminder(madeAfter: attempt.startedAt, where: { Self.isMade($0, order, title) })
    {
      return try .done(Wire.text(made))
    }
    return try await calendar.write { store in
      let list =
        order.listId.map { id in store.calendars(for: .reminder).first { CalendarEntries.id($0.calendarIdentifier) == id } }
        ?? store.defaultCalendarForNewReminders()
      guard let list else { return .failed("The list does not exist on the iPhone.") }
      guard Self.isChosen(list, lists) else { return .failed(Self.listNotChosen) }
      guard !attempt.isOver else { return .expired }
      let reminder = EKReminder(eventStore: store)
      reminder.calendar = list
      Self.apply(order.reminder, to: reminder)
      try store.save(reminder, commit: true)
      return Self.done(reminder)
    }
  }

  func changeReminder(_ order: ChangeReminder, _ attempt: OrderAttempt) async throws -> OrderOutcome {
    try await calendar.write { store in
      guard let reminder = store.calendarItem(withIdentifier: order.reminderId) as? EKReminder else {
        return .failed("The reminder no longer exists.")
      }
      guard CalendarEntries.reminder(reminder).version == order.version else {
        if attempt.interrupted, Self.matches(reminder, order.change) { return Self.done(reminder) }
        return .overtaken("The reminder was changed in the meantime. Nothing was written.")
      }
      guard Self.isChosen(reminder.calendar, lists) else { return .failed(Self.listNotChosen) }
      guard !attempt.isOver else { return .expired }
      Self.apply(order.change, to: reminder)
      try store.save(reminder, commit: true)
      return Self.done(reminder)
    }
  }

  func removeReminder(_ order: RemoveReminder, _ attempt: OrderAttempt) async throws -> OrderOutcome {
    try await calendar.write { store in
      guard let reminder = store.calendarItem(withIdentifier: order.reminderId) as? EKReminder else {
        return attempt.interrupted ? .done(nil) : .failed("The reminder no longer exists.")
      }
      guard CalendarEntries.reminder(reminder).version == order.version else {
        return .overtaken("The reminder was changed in the meantime. Nothing was removed.")
      }
      guard Self.isChosen(reminder.calendar, lists) else { return .failed(Self.listNotChosen) }
      guard !attempt.isOver else { return .expired }
      try store.remove(reminder, commit: true)
      return .done(nil)
    }
  }

  private static func isChosen(_ calendar: EKCalendar?, _ chosen: [String]?) -> Bool {
    guard let chosen else { return true }
    return calendar.map { chosen.contains(CalendarEntries.id($0.calendarIdentifier)) } ?? false
  }

  private static func isMade(_ reminder: EKReminder, _ order: CreateReminder, _ title: String) -> Bool {
    let isInList = order.listId.map { $0 == CalendarEntries.id(reminder.calendar?.calendarIdentifier ?? "") } ?? true
    return isInList && reminder.title == title && matches(reminder, order.reminder)
  }

  private static func madeBefore(
    _ order: ChangeEntry, _ attempt: OrderAttempt, _ found: CalendarSearch.Result, _ search: CalendarSearch
  ) -> EKEvent? {
    var candidates: [EKEvent] = []
    if case .changed(let events) = found { candidates = events }
    if order.following == true {
      candidates += search.near(order.change.startAt ?? order.occurrenceAt).filter {
        ($0.creationDate ?? .distantPast) >= attempt.startedAt.addingTimeInterval(-1)
      }
    }
    return candidates.first { matches($0, order.change) }
  }

  private static func done(_ event: EKEvent) -> OrderOutcome {
    guard event.refresh(), let entry = CalendarEntries.entry(event) else {
      return .failed("The iPhone did not keep the entry.")
    }
    return .done(try? Wire.text(OrderItem(id: entry.id, occurrenceAt: entry.occurrenceAt, version: entry.version)))
  }

  private static func done(_ reminder: EKReminder) -> OrderOutcome {
    guard reminder.refresh() else { return .failed("The iPhone did not keep the reminder.") }
    let data = CalendarEntries.reminder(reminder)
    return .done(try? Wire.text(OrderItem(id: data.id, occurrenceAt: nil, version: data.version)))
  }

  private static func madeBefore(_ title: String, _ start: Date, _ startedAt: Date, _ store: EKEventStore) -> EKEvent? {
    let day = store.predicateForEvents(withStart: start.addingTimeInterval(-1), end: start.addingTimeInterval(86_400), calendars: nil)
    return store.events(matching: day).first {
      $0.title == title && $0.startDate == start && ($0.creationDate ?? .distantPast) >= startedAt.addingTimeInterval(-1)
    }
  }

  private static func apply(_ change: EntryChange, to event: EKEvent) {
    let known = CalendarEntries.entry(event)
    if let title = change.title { event.title = title }
    if !change.place.isKept { event.location = change.place.applied(to: nil) }
    if !change.notes.isKept { event.notes = change.notes.applied(to: nil) }
    if let allDay = change.allDay { event.isAllDay = allDay }
    guard change.startAt != nil || change.endAt != nil, let known else { return }
    let start = change.startAt ?? known.startAt
    let end = change.endAt ?? start.addingTimeInterval(known.endAt.timeIntervalSince(known.startAt))
    let length = max(0, end.timeIntervalSince(start))
    event.startDate = start
    event.endDate =
      event.isAllDay ? lastSecond(dayEnd(start, length)) : start.addingTimeInterval(length)
  }

  private static func lastSecond(_ midnight: Date) -> Date { midnight.addingTimeInterval(-1) }

  private static func dayEnd(_ start: Date, _ length: Double) -> Date {
    let days = max(1, Int((length / 86_400).rounded()))
    return Calendar.current.date(byAdding: .day, value: days, to: start) ?? start.addingTimeInterval(length)
  }

  private static func matches(_ event: EKEvent, _ change: EntryChange) -> Bool {
    guard let now = CalendarEntries.entry(event) else { return false }
    return (change.title.map { $0 == now.title } ?? true)
      && (change.place.isKept || change.place.applied(to: nil) == now.place)
      && (change.notes.isKept || change.notes.applied(to: nil) == now.notes)
      && (change.startAt.map { $0 == now.startAt } ?? true)
      && (change.endAt.map { $0 == now.endAt } ?? true)
      && (change.allDay.map { $0 == now.allDay } ?? true)
  }

  private static func apply(_ change: ReminderChange, to reminder: EKReminder) {
    if let title = change.title { reminder.title = title }
    if !change.notes.isKept { reminder.notes = change.notes.applied(to: nil) }
    if case .set(let at) = change.dueAt {
      reminder.dueDateComponents = Calendar.current.dateComponents(
        [.calendar, .timeZone, .year, .month, .day, .hour, .minute], from: at)
      reminder.alarms = [EKAlarm(absoluteDate: at)]
    } else if case .set(let day) = change.dueDay {
      reminder.dueDateComponents = Self.components(day)
      reminder.alarms = nil
    } else if !change.dueAt.isKept || !change.dueDay.isKept {
      reminder.dueDateComponents = nil
      reminder.alarms = nil
    }
    if let done = change.done { reminder.isCompleted = done }
  }

  private static func matches(_ reminder: EKReminder, _ change: ReminderChange) -> Bool {
    let now = CalendarEntries.reminder(reminder)
    return (change.title.map { $0 == now.title } ?? true)
      && (change.notes.isKept || change.notes.applied(to: nil) == now.notes)
      && (change.dueAt.isKept || change.dueAt.applied(to: nil) == now.dueAt)
      && (change.dueDay.isKept || change.dueDay.applied(to: nil) == now.dueDay)
      && (change.done.map { $0 == now.done } ?? true)
  }

  private static func components(_ day: String) -> DateComponents? {
    let parts = day.split(separator: "-").compactMap { Int($0) }
    guard parts.count == 3 else { return nil }
    return DateComponents(calendar: .current, year: parts[0], month: parts[1], day: parts[2])
  }
}

struct CalendarSearch {
  enum Result {
    case found(EKEvent)
    case changed([EKEvent])
    case gone

    var isGone: Bool {
      if case .gone = self { return true }
      return false
    }
  }

  private static let halfDay = 43_200.0
  let store: EKEventStore

  func find(_ id: String, _ occurrenceAt: Date?, version: String) -> Result {
    let candidates = events(id, occurrenceAt)
    let read = candidates.compactMap { event in CalendarEntries.entry(event).map { (event, $0) } }
    if let exact = read.first(where: { $0.1.version == version }) { return .found(exact.0) }
    return read.isEmpty ? .gone : .changed(read.map(\.0))
  }

  func near(_ date: Date?) -> [EKEvent] {
    guard let date else { return [] }
    return store.events(
      matching: store.predicateForEvents(
        withStart: date.addingTimeInterval(-Self.halfDay), end: date.addingTimeInterval(Self.halfDay), calendars: nil))
  }

  private func events(_ id: String, _ occurrenceAt: Date?) -> [EKEvent] {
    if let occurrenceAt {
      let near = matching(id, from: occurrenceAt.addingTimeInterval(-Self.halfDay * 2), to: occurrenceAt.addingTimeInterval(Self.halfDay * 2))
        .filter { CalendarEntries.entry($0)?.occurrenceAt.map(Instant.text) == Instant.text(occurrenceAt) }
      if !near.isEmpty { return near }
    }
    if occurrenceAt == nil, let single = store.event(withIdentifier: id), !single.hasRecurrenceRules { return [single] }
    let window = CalendarStore.window(now: Date())
    let all = matching(id, from: window.from, to: window.to)
    guard let occurrenceAt else { return all }
    return all.filter { CalendarEntries.entry($0)?.occurrenceAt.map(Instant.text) == Instant.text(occurrenceAt) }
  }

  private func matching(_ id: String, from: Date, to: Date) -> [EKEvent] {
    store.events(matching: store.predicateForEvents(withStart: from, end: to, calendars: nil))
      .filter { CalendarEntries.entry($0)?.id == id }
  }
}
