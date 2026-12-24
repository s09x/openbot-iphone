import EventKit
import Foundation

@MainActor
final class CalendarSource: PhoneSource {
  let source: DailySource
  private let kind: CopyKind
  private let entity: EKEntityType
  private let calendar: CalendarStore
  private var chosen: [String]?
  private var hasCopied = false
  private var observers: [NSObjectProtocol] = []
  private let changes = Debounce(seconds: 2)

  init(kind: CopyKind, calendar: CalendarStore) {
    self.kind = kind
    self.calendar = calendar
    source = kind == .calendar ? .calendar : .reminders
    entity = kind == .calendar ? .event : .reminder
  }

  func permission() async -> DailyPermission { await calendar.permission(entity) }

  func requestPermission(_: HealthAccess) async -> DailyPermission {
    await calendar.requestAccess(entity)
    return await calendar.permission(entity)
  }

  func start(_ settings: PhoneSettings) {
    let wanted = kind == .calendar ? settings.calendars : settings.reminderLists
    guard !hasCopied || chosen != wanted else { return }
    chosen = wanted
    if observers.isEmpty {
      observers = [.EKEventStoreChanged, .NSSystemTimeZoneDidChange].map { name in
        NotificationCenter.default.addObserver(forName: name, object: nil, queue: .main) { [weak self] _ in
          MainActor.assumeIsolated { self?.changed() }
        }
      }
    }
    changed()
  }

  func stop() {
    for observer in observers { NotificationCenter.default.removeObserver(observer) }
    observers = []
    hasCopied = false
    changes.cancel()
  }

  func forget() {
    Task { await calendar.forget(kind) }
  }

  func wanted() {
    guard !observers.isEmpty else { return }
    Task { if await !calendar.isUnsent(kind) { await copy(complete: true) } }
  }

  func copy(complete: Bool = false) async {
    guard await calendar.permission(entity) == .allowed else { return }
    do {
      if kind == .calendar {
        try await calendar.copyCalendar(chosen: chosen, complete: complete)
      } else {
        try await calendar.copyReminders(chosen: chosen, complete: complete)
      }
      hasCopied = !observers.isEmpty
    } catch {
      DailyLifeLog.failed("copy the calendar", error)
    }
  }

  private func changed() {
    changes.run { [weak self] in await self?.copy() }
  }
}
