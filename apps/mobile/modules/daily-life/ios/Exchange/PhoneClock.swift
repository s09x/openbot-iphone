import Foundation

struct PhoneClock: Sendable {
  let store: PhoneStore
  var system: @Sendable () -> Date = { Date() }

  var now: Date { corrected(system()) }

  func corrected(_ date: Date) -> Date {
    date.addingTimeInterval(store.fact(.clockOffset, as: Double.self) ?? 0)
  }

  func follow(host: Date) throws {
    try store.set(.clockOffset, host.timeIntervalSince(system()))
  }
}
