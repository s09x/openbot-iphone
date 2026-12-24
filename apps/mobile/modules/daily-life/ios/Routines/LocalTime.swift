import Foundation

struct LocalTime: Sendable {
  let zone: TimeZone

  private var calendar: Calendar {
    var calendar = Calendar(identifier: .gregorian)
    calendar.timeZone = zone
    return calendar
  }

  func clock(_ date: Date) -> String {
    let parts = calendar.dateComponents([.hour, .minute], from: date)
    return String(format: "%02d:%02d", parts.hour ?? 0, parts.minute ?? 0)
  }

  func day(_ date: Date) -> String {
    let parts = calendar.dateComponents([.year, .month, .day], from: date)
    return String(format: "%04d-%02d-%02d", parts.year ?? 0, parts.month ?? 0, parts.day ?? 0)
  }

  func weekday(_ date: Date) -> Int {
    (calendar.component(.weekday, from: date) + 5) % 7 + 1
  }

  static func isWithin(_ time: String, from: String, to: String) -> Bool {
    if from == to { return true }
    return from < to ? time >= from && time < to : time >= from || time < to
  }
}
