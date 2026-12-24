import EventKit
import Foundation
import Network
import UIKit

@MainActor
final class PairedLife: RoutineWorld {
  private static let holdSeconds = 50

  let store: PhoneStore
  let alarms: AlarmSource
  let messages: MessagesSource
  let focus: FocusSource
  private let clock: PhoneClock
  private let recorder: Recorder
  private let location: LocationSource
  private let motion: MotionSource
  private let phone: PhoneStateSource
  private let health: HealthSource
  private let calendar: CalendarStore
  private let sources: [any PhoneSource]
  private let exchange: PhoneExchange
  private let onChange: () -> Void
  private let onEnd: (LifeEnd) -> Void
  private lazy var engine = RoutineEngine(recorder: recorder, world: self)
  private lazy var runner = OrderRunner(store: store, clock: clock) { [weak self] in
    try await self?.perform($0, $1) ?? .later
  }
  private lazy var rhythm = ContactRhythm(
    contact: { [weak self] in await self?.contact() ?? .stop }, hold: { [weak self] in await self?.hold() ?? .stop })
  private var active: Set<DailySource> = []
  private var observers: [NSObjectProtocol] = []
  private let paths = NWPathMonitor()
  private var isOnline = true
  private let pace: RefreshPace
  private var refreshedAt = Date.distantPast

  init(
    store: PhoneStore, key: SigningKey, transport: PhoneTransport, pace: RefreshPace, launchedByLocation: Bool,
    texts: @escaping () -> PhoneTexts?, onChange: @escaping () -> Void, onEnd: @escaping (LifeEnd) -> Void
  ) {
    self.store = store
    self.pace = pace
    self.onChange = onChange
    self.onEnd = onEnd
    clock = PhoneClock(store: store)
    let hurry = Hurry()
    recorder = Recorder(store: store, clock: clock) { Task { @MainActor in hurry.run() } }
    let motion = MotionSource(recorder: recorder)
    let sightings = Sightings()
    self.motion = motion
    location = LocationSource(
      recorder: recorder, pace: pace, launchedByLocation: launchedByLocation, movesNow: { motion.movesNow },
      see: { sightings.see($0) })
    phone = PhoneStateSource(recorder: recorder)
    focus = FocusSource(recorder: recorder)
    health = HealthSource(recorder: recorder)
    calendar = CalendarStore(recorder: recorder)
    alarms = AlarmSource(recorder: recorder)
    messages = MessagesSource(recorder: recorder, texts: texts)
    sources = [
      location, motion, phone, CallSource(recorder: recorder), focus, health,
      CalendarSource(kind: .calendar, calendar: calendar), CalendarSource(kind: .reminders, calendar: calendar),
      ContactsSource(recorder: recorder), alarms, messages,
    ]
    exchange = PhoneExchange(store: store, key: key, clock: clock, transport: transport)
    hurry.work = { [weak self] in self?.rhythm.soon() }
    sightings.work = { [weak self] in self?.engine.see($0) }
    phone.onChange = { [weak self] in self?.engine.phoneChanged($0, at: $1) }
    phone.onBattery = { [weak self] in self?.engine.batteryChanged(from: $0, to: $1, at: $2) }
  }

  func start() {
    follow()
    observe(UIApplication.didBecomeActiveNotification) { $0.opened() }
    observe(UIApplication.didEnterBackgroundNotification) { $0.leftScreen() }
    observe(UIApplication.protectedDataDidBecomeAvailableNotification) {
      $0.runOrders()
      $0.rhythm.now()
    }
    observe(DailyLife.permissionsChanged) { $0.opened() }
    observe(.NSSystemTimeZoneDidChange) { $0.engine.checkClock() }
    observe(.EKEventStoreChanged) { $0.engine.checkClock() }
    paths.pathUpdateHandler = { [weak self] path in
      let isOnline = path.status == .satisfied
      Task { @MainActor in self?.networkChanged(isOnline) }
    }
    paths.start(queue: .main)
    engine.start()
    runOrders()
    rhythm.now()
  }

  func end() async {
    stop()
    await rhythm.ended()
    await runner.end()
    await engine.end()
  }

  private func stop() {
    rhythm.stop()
    paths.cancel()
    for observer in observers { NotificationCenter.default.removeObserver(observer) }
    observers = []
    for source in sources { source.stop() }
    active = []
  }

  func contactNow() {
    rhythm.now()
  }

  func contactAndWait() async {
    await rhythm.nowAndWait()
  }

  func requestPermission(_ source: DailySource, _ health: HealthAccess) async -> DailyPermission {
    guard let found = sources.first(where: { $0.source == source }) else { return .unsupported }
    let permission = await found.requestPermission(health)
    opened()
    return permission
  }

  func permissions() async -> [SourcePermission] {
    var permissions: [SourcePermission] = []
    for source in sources { permissions.append(SourcePermission(source: source.source, permission: await source.permission())) }
    return permissions
  }

  var hasApproximateLocation: Bool { location.isApproximate }

  private func networkChanged(_ isOnline: Bool) {
    if isOnline, !self.isOnline { rhythm.now() }
    self.isOnline = isOnline
  }

  private func opened() {
    follow()
    rhythm.now()
    onChange()
  }

  private func leftScreen() {
    guard !runsAllDay else { return }
    rhythm.endHold()
    rhythm.now()
  }

  private func follow() {
    guard let settings = store.settings else { return }
    for source in sources {
      if settings.has(source.source) {
        source.start(settings)
        active.insert(source.source)
      } else if active.remove(source.source) != nil {
        source.stop()
        source.forget()
      }
    }
    engine.reload()
  }

  private func contact() async -> ContactRhythm.Next {
    if Date().timeIntervalSince(refreshedAt) >= pace.secondsBetweenRefreshes {
      refreshedAt = Date()
      for source in sources where active.contains(source.source) { await source.beforeContact() }
    }
    switch await exchange(waitSeconds: 0) {
    case .reached(let news): return .after(news.hasWork ? 0 : news.nextContactSeconds)
    case .failed: return .failed
    default: return .stop
    }
  }

  private func hold() async -> ContactRhythm.Held {
    guard runsAllDay || UIApplication.shared.applicationState != .background else { return .notNow }
    switch await exchange(waitSeconds: Self.holdSeconds) {
    case .reached(let news):
      guard news.hasWork else { return .quiet }
      rhythm.soon()
      return .work
    case .failed: return .failed
    default: return .stop
    }
  }

  private func exchange(waitSeconds: Int) async -> ContactOutcome {
    do {
      let phone = PhoneDescription(
        app: PhoneNames.app, system: PhoneNames.system, zone: TimeZone.current.identifier,
        permissions: await permissions(), runsRoutines: engine.canRunAll)
      let outcome = try await exchange.contact(phone, waitSeconds: waitSeconds)
      guard !Task.isCancelled else { return .notPaired }
      defer { onChange() }
      switch outcome {
      case .reached(let news):
        follow()
        for source in sources where news.wants.contains(source.source.rawValue) { source.wanted() }
        runOrders()
      case .failed(let failure): if waitSeconds == 0 { try store.set(.failure, failure) }
      case .removed: onEnd(.removedByServer)
      case .sessionEnded: onEnd(.sessionExpired)
      case .notPaired: break
      }
      return outcome
    } catch {
      DailyLifeLog.failed("reach the server", error)
      return .failed(.server)
    }
  }

  private func runOrders() {
    let time = BackgroundTime("orders")
    Task {
      do {
        if try await runner.run() { rhythm.soon() }
      } catch {
        DailyLifeLog.failed("run the orders", error)
      }
      time.end()
    }
  }

  private func observe(_ name: Notification.Name, _ changed: @escaping @MainActor (PairedLife) -> Void) {
    observers.append(
      NotificationCenter.default.addObserver(forName: name, object: nil, queue: .main) { [weak self] _ in
        MainActor.assumeIsolated { self.map(changed) }
      })
  }
}

extension PairedLife {
  var runsAllDay: Bool { active.contains(.location) && location.runsAllDay }
  var now: Date { clock.now }
  var charging: Bool? {
    active.contains(.phone) ? store.fact(.battery, as: BatteryData.self)?.charging : nil
  }

  func entries(from: Date, to: Date) async -> [EntryData]? {
    guard active.contains(.calendar), await calendar.permission(.event) == .allowed else { return nil }
    return await calendar.entries(from: from, to: to, chosen: store.settings?.calendars)
  }

  func freshFix() async -> Fix? {
    active.contains(.location) ? await location.recentFix() : nil
  }

  func canShowMessages() async -> Bool {
    guard active.contains(.messages) else { return false }
    return await messages.permission().usable
  }

  func canSetAlarms() async -> Bool {
    guard active.contains(.alarms) else { return false }
    return await alarms.permission().usable
  }

  func hasShown(_ messageId: String) async -> Bool {
    await messages.hasShown(messageId)
  }

  func hasAlarm(_ id: String, at: Date) async -> Bool {
    (try? await alarms.book.has(id, at: at)) ?? false
  }

  func show(_ message: ShowMessage) async throws {
    try await messages.show(message)
  }

  func setAlarm(_ id: String, at: Date, label: String) async throws {
    try await alarms.book.set(id, at: at, label: label)
  }
}

extension PairedLife {
  private func perform(_ order: PhoneOrder, _ attempt: OrderAttempt) async throws -> OrderOutcome {
    let settings = store.settings
    let orders = CalendarOrders(calendar: calendar, calendars: settings?.calendars, lists: settings?.reminderLists)
    let source = order.action.source
    guard active.contains(source) else { return .failed("The source \(source.rawValue) is switched off on the iPhone.") }
    guard let found = sources.first(where: { $0.source == source }), await found.permission().usable else {
      return .failed("The iPhone does not allow the app to use \(source.rawValue).")
    }
    switch order.action {
    case .setAlarm(let alarm):
      if attempt.isOver { return await hasAlarm(alarm.alarmId, at: alarm.at) ? .done(nil) : .expired }
      guard alarm.at > now else { return .failed("The time of the alarm is over.") }
      try await alarms.book.set(alarm.alarmId, at: alarm.at, label: alarm.label)
      return .done(nil)
    case .removeAlarm(let alarm):
      if attempt.isOver, try await alarms.book.has(alarm.alarmId, at: nil) { return .expired }
      try await alarms.book.remove(alarm.alarmId)
      return .done(nil)
    case .createEntry(let entry): return try await copied(.calendar, orders.create(entry, attempt))
    case .changeEntry(let entry): return try await copied(.calendar, orders.change(entry, attempt))
    case .removeEntry(let entry): return try await copied(.calendar, orders.remove(entry, attempt))
    case .createReminder(let reminder): return try await copied(.reminders, orders.createReminder(reminder, attempt))
    case .changeReminder(let reminder): return try await copied(.reminders, orders.changeReminder(reminder, attempt))
    case .removeReminder(let reminder): return try await copied(.reminders, orders.removeReminder(reminder, attempt))
    case .readHealth(let wanted):
      guard !attempt.isOver else { return .expired }
      if let problem = await healthProblem(wanted.types) { return .failed(problem) }
      return try await health.read(wanted) ? .done(nil) : .later
    case .writeHealth(let entry):
      if let problem = await healthProblem([entry.type]) { return .failed(problem) }
      if attempt.isOver { return try await health.hasWritten(entry, id: order.id) ? .done(nil) : .expired }
      try await health.write(entry, id: order.id)
      return .done(nil)
    case .locate:
      guard !attempt.isOver else { return .expired }
      return await location.locate() == nil ? .failed("The iPhone found no position.") : .done(nil)
    case .showMessage(let message):
      if attempt.interrupted, await messages.hasShown(message.messageId) { return .done(nil) }
      guard !attempt.isOver else { return .expired }
      try await messages.show(message)
      return .done(nil)
    }
  }

  private func healthProblem(_ types: [String]) async -> String? {
    let chosen = store.settings?.healthTypes ?? []
    if let other = types.first(where: { !chosen.contains($0) }) {
      return "The Health type \(other) is not switched on in Daily life."
    }
    return await health.hasAsked(for: types) ? nil : "The app has not asked iOS for these Health types yet."
  }

  private func copied(_ source: DailySource, _ outcome: OrderOutcome) async -> OrderOutcome {
    await sources.lazy.compactMap { $0 as? CalendarSource }.first { $0.source == source }?.copy()
    return outcome
  }
}

@MainActor
private final class Hurry {
  var work: () -> Void = {}
  func run() { work() }
}

@MainActor
private final class Sightings {
  var work: (Sighting) -> Void = { _ in }
  func see(_ sighting: Sighting) { work(sighting) }
}

enum PhoneNames {
  static var name: String {
    let info = Bundle.main.infoDictionary
    return info?["CFBundleDisplayName"] as? String ?? info?["CFBundleName"] as? String ?? ""
  }

  static var app: String {
    let info = Bundle.main.infoDictionary
    let version = info?["CFBundleShortVersionString"] as? String ?? "0"
    return "\(version) (\(info?["CFBundleVersion"] as? String ?? "0"))".limited(40)
  }

  @MainActor static var system: String { "iOS \(UIDevice.current.systemVersion)".limited(40) }
}
