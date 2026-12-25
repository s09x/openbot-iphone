import EventKit
import Foundation

extension EKEventStore {
  func permission(for kind: EKEntityType) -> DailyPermission {
    guard #available(iOS 17.0, *) else { return .unsupported }
    switch Self.authorizationStatus(for: kind) {
    case .notDetermined: return calendars(for: kind).isEmpty ? .notAsked : .allowed
    case .denied, .restricted: return .denied
    case .writeOnly: return .limited
    default: return .allowed
    }
  }

  func requestAccess(for kind: EKEntityType) async {
    guard #available(iOS 17.0, *), permission(for: kind) != .allowed else { return }
    _ = kind == .event ? try? await requestFullAccessToEvents() : try? await requestFullAccessToReminders()
  }
}

actor CalendarStore {
  private static let daysBack = 365
  private static let daysAhead = 400
  private static let daysOfFinishedReminders = 90

  private let events = EKEventStore()
  private let recorder: Recorder
  private let ledger: CopyLedger

  init(recorder: Recorder) {
    self.recorder = recorder
    ledger = CopyLedger(store: recorder.store, queue: recorder.queue)
  }

  func permission(_ kind: EKEntityType) -> DailyPermission { events.permission(for: kind) }

  func requestAccess(_ kind: EKEntityType) async { await events.requestAccess(for: kind) }

  func copyCalendar(chosen: [String]?, complete: Bool) throws {
    let all = events.calendars(for: .event)
    let window = Self.window(now: Date())
    let entries = entries(from: window.from, to: window.to, chosen: chosen)
    let unique = Dictionary(entries.map { (CalendarEntries.item($0).key, $0) }, uniquingKeysWith: { first, _ in first })
      .values.sorted { ($0.startAt, $0.id) < ($1.startAt, $1.id) }
    let items = unique.map(CalendarEntries.item)
    let calendars = all.map(CalendarEntries.calendar).sorted { $0.id < $1.id }
    let revision = Digest.text([try Wire.text(calendars)] + items.flatMap { [$0.key, $0.version, Instant.text($0.starts)] })
    guard complete || revision != ledger.revision(.calendar) else { return }
    let range = complete ? window : try ledger.range(of: items, in: window, for: .calendar)
    let sent = unique.filter { CalendarEntries.item($0).overlaps(from: range.from, to: range.to) }
    let parts = try CopyLedger.parts(sent)
    try ledger.keep(.calendar, revision: revision, items: items) {
      for (index, part) in parts.enumerated() {
        try recorder.keep(
          .calendarSnapshot,
          CalendarSnapshotData(
            revision: revision, part: index, parts: parts.count, from: range.from, to: range.to,
            calendars: index == 0 ? calendars : [], entries: part))
      }
    }
  }

  func copyReminders(chosen: [String]?, complete: Bool) async throws {
    let all = events.calendars(for: .reminder)
    let reminders = await reminders(in: Self.chosen(all, chosen))
    let lists = all.map(CalendarEntries.calendar).sorted { $0.id < $1.id }
    let revision = Digest.text([try Wire.text(lists)] + reminders.flatMap { [$0.id, $0.version] })
    guard complete || revision != ledger.revision(.reminders) else { return }
    let parts = try CopyLedger.parts(reminders)
    try ledger.keep(.reminders, revision: revision, items: []) {
      for (index, part) in parts.enumerated() {
        try recorder.keep(
          .remindersSnapshot,
          RemindersSnapshotData(
            revision: revision, part: index, parts: parts.count, lists: index == 0 ? lists : [], reminders: part))
      }
    }
  }

  func entries(from: Date, to: Date, chosen: [String]?) -> [EntryData] {
    let read = Self.chosen(events.calendars(for: .event), chosen)
    guard !read.isEmpty else { return [] }
    return events.events(matching: events.predicateForEvents(withStart: from, end: to, calendars: read))
      .compactMap(CalendarEntries.entry)
  }

  func isUnsent(_ kind: CopyKind) -> Bool { (try? ledger.isUnsent(kind)) ?? false }

  func forget(_ kind: CopyKind) { try? ledger.forget(kind) }

  func write(_ work: (EKEventStore) throws -> OrderOutcome) rethrows -> OrderOutcome { try work(events) }

  func reminder(madeAfter start: Date, where fits: @escaping (EKReminder) -> Bool) async -> OrderItem? {
    await withCheckedContinuation { done in
      events.fetchReminders(matching: events.predicateForReminders(in: nil)) { found in
        let made = found?.first { ($0.creationDate ?? .distantPast) >= start.addingTimeInterval(-1) && fits($0) }
        done.resume(
          returning: made.map(CalendarEntries.reminder).map { OrderItem(id: $0.id, occurrenceAt: nil, version: $0.version) })
      }
    }
  }

  private func reminders(in lists: [EKCalendar]) async -> [ReminderData] {
    guard !lists.isEmpty else { return [] }
    let oldest = Date().addingTimeInterval(-Double(Self.daysOfFinishedReminders) * 86_400)
    let open = events.predicateForIncompleteReminders(withDueDateStarting: nil, ending: nil, calendars: lists)
    let finished = events.predicateForCompletedReminders(withCompletionDateStarting: oldest, ending: nil, calendars: lists)
    var found: [ReminderData] = []
    for predicate in [open, finished] {
      found += await withCheckedContinuation { done in
        events.fetchReminders(matching: predicate) { done.resume(returning: ($0 ?? []).map(CalendarEntries.reminder)) }
      }
    }
    return found.sorted { $0.id < $1.id }
  }

  private static func chosen(_ calendars: [EKCalendar], _ ids: [String]?) -> [EKCalendar] {
    guard let ids else { return calendars }
    return calendars.filter { ids.contains(CalendarEntries.id($0.calendarIdentifier)) }
  }

  static func window(now: Date) -> CopyRange {
    let calendar = Calendar.current
    let today = calendar.startOfDay(for: now)
    return CopyRange(
      from: calendar.date(byAdding: .day, value: -daysBack, to: today) ?? today,
      to: calendar.date(byAdding: .day, value: daysAhead, to: today) ?? today)
  }
}
