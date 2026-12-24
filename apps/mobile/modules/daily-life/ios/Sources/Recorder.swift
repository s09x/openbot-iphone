import Foundation

final class Recorder: @unchecked Sendable {
  let store: PhoneStore
  let clock: PhoneClock
  let queue: EventQueue
  private let recorded: @Sendable () -> Void

  init(store: PhoneStore, clock: PhoneClock, recorded: @escaping @Sendable () -> Void) {
    self.store = store
    self.clock = clock
    self.recorded = recorded
    queue = EventQueue(store: store)
  }

  @discardableResult
  func record(_ kind: EventKind, at measured: Date? = nil, _ data: some Encodable) -> Date {
    let at = measured.map(clock.corrected) ?? clock.now
    do {
      try add(kind, at: at, data)
    } catch {
      DailyLifeLog.failed("keep an event", error)
    }
    return at
  }

  func keep(_ kind: EventKind, at measured: Date? = nil, _ data: some Encodable) throws {
    try add(kind, at: measured.map(clock.corrected) ?? clock.now, data)
  }

  private func add(_ kind: EventKind, at: Date, _ data: some Encodable) throws {
    try store.database.transaction {
      try queue.add(kind, at: at, data)
      if let source = kind.source { try store.set(.lastValue(source), at) }
    }
    recorded()
  }

  func recordChange<Value: Codable & Equatable>(_ kind: EventKind, _ name: FactName, _ value: Value) {
    guard store.fact(name, as: Value.self) != value else { return }
    try? store.set(name, value)
    record(kind, value)
  }
}
