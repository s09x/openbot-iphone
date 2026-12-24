import Foundation

@MainActor
final class ContactRhythm {
  enum Next {
    case after(Double)
    case failed
    case stop
  }

  private static let collectingSeconds = 2.0
  private static let shortestSeconds = 5.0
  private static let longestSeconds = 3_600.0
  private static let pauses = [5.0, 15, 30, 60, 120, 300]

  enum Held {
    case work
    case quiet
    case failed
    case stop
    case notNow
  }

  private static let quickSeconds = 5.0
  private static let failedHolds = 3
  private static let restFromHolding = 120.0

  private let contact: () async -> Next
  private let hold: () async -> Held
  private let timer = WallTimer()
  private var background: BackgroundTime?
  private var current: Task<Void, Never>?
  private var again = false
  private var stopped = false
  private var ending: [Task<Void, Never>] = []
  private var failures = 0
  private var holding: Task<Void, Never>?
  private var contacts = 0
  private var uselessHolds = 0
  private var holdsFrom = Date.distantPast

  init(contact: @escaping () async -> Next, hold: @escaping () async -> Held = { .notNow }) {
    self.contact = contact
    self.hold = hold
  }

  func soon() {
    guard failures == 0 else { return }
    let at = Date().addingTimeInterval(Self.collectingSeconds)
    if let planned = timer.firesAt, planned <= at { return }
    plan(at)
  }

  func now() {
    failures = 0
    plan(Date())
  }

  func nowAndWait() async {
    failures = 0
    await current?.value
    begin()
    await current?.value
  }

  func endHold() {
    holding?.cancel()
    holding = nil
  }

  func ended() async {
    for task in ending { await task.value }
  }

  func stop() {
    stopped = true
    ending += [current, holding].compactMap { $0 }
    current?.cancel()
    endHold()
    timer.cancel()
    background?.end()
  }

  private func plan(_ at: Date) {
    guard !stopped else { return }
    guard current == nil else {
      again = true
      return
    }
    if background == nil { background = BackgroundTime("contact") }
    timer.set(for: at) { [weak self] in self?.begin() }
  }

  private func begin() {
    guard current == nil, !stopped else { return }
    contacts += 1
    current = Task { [weak self] in await self?.run() }
  }

  private func run() async {
    again = false
    let next = await contact()
    current = nil
    guard !stopped else { return }
    switch next {
    case .after(let seconds):
      failures = 0
      timer.set(for: Date().addingTimeInterval(min(max(seconds, Self.shortestSeconds), Self.longestSeconds))) {
        [weak self] in self?.begin()
      }
      if again { soon() } else { beginHold() }
    case .failed: pause()
    case .stop: stop()
    }
    if !again || failures > 0 {
      background?.end()
      background = nil
    }
  }

  private func pause() {
    timer.set(for: Date().addingTimeInterval(Self.pauses[min(failures, Self.pauses.count - 1)])) {
      [weak self] in self?.begin()
    }
    failures += 1
  }

  private func beginHold() {
    guard holding == nil, current == nil, failures == 0, !stopped, Date() >= holdsFrom else { return }
    let (started, number) = (Date(), contacts)
    holding = Task { [weak self] in
      guard let held = await self?.hold(), !Task.isCancelled else { return }
      self?.ended(held, started: started, number: number)
    }
  }

  private func ended(_ held: Held, started: Date, number: Int) {
    holding = nil
    guard !stopped else { return }
    let wasReplaced = contacts != number
    switch held {
    case .notNow: return
    case .stop: return stop()
    case .work: uselessHolds = 0
    case .failed, .quiet:
      let isUseless = held == .failed || Date().timeIntervalSince(started) < Self.quickSeconds
      uselessHolds = isUseless && !wasReplaced ? uselessHolds + 1 : 0
    }
    if uselessHolds >= Self.failedHolds {
      uselessHolds = 0
      holdsFrom = Date().addingTimeInterval(Self.restFromHolding)
    }
    if held == .failed, !wasReplaced { pause() } else { beginHold() }
  }
}
