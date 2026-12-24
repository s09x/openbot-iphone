import Foundation

struct Appointments: Sendable {
  let entries: [EntryData]
  let local: LocalTime

  init(_ entries: [EntryData], local: LocalTime) {
    self.local = local
    var seen: Set<String> = []
    self.entries = entries.sorted { ($0.startAt, $0.id) < ($1.startAt, $1.id) }.filter {
      !$0.cancelled && seen.insert(Digest.text([$0.title, Instant.text($0.startAt), Instant.text($0.endAt)])).inserted
    }
  }

  func due(
    _ what: RoutineEvent.Moment, minutes: Double, _ choice: AppointmentChoice, after: Date, until: Date
  ) -> [(entry: EntryData, at: Date)] {
    entries.filter(choice.includes).map { ($0, Self.time(of: $0, what, minutes)) }
      .filter { $0.1 > after && $0.1 <= until }
  }

  func next(after now: Date, within seconds: Double, where fits: (EntryData) -> Bool) -> EntryData? {
    entries.first {
      !$0.allDay && $0.startAt > now && $0.startAt <= now.addingTimeInterval(seconds) && fits($0)
    }
  }

  func key(_ entry: EntryData, _ what: RoutineEvent.Moment) -> String {
    let start = "appointment:\(what.rawValue):\(entry.id):"
    if entry.allDay {
      let day = local.day(entry.startAt)
      return start + "\(day):\(day)"
    }
    return start + "\(entry.occurrenceAt.map(Instant.text) ?? ""):\(Instant.text(what == .end ? entry.endAt : entry.startAt))"
  }

  private static func time(of entry: EntryData, _ what: RoutineEvent.Moment, _ minutes: Double) -> Date {
    switch what {
    case .before: return entry.startAt.addingTimeInterval(-minutes * 60)
    case .start: return entry.startAt
    case .end: return entry.endAt
    }
  }
}
