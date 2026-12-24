import Foundation

@MainActor
protocol RoutineWorld: AnyObject {
  var runsAllDay: Bool { get }
  var now: Date { get }
  var charging: Bool? { get }
  func entries(from: Date, to: Date) async -> [EntryData]?
  func freshFix() async -> Fix?
  func canShowMessages() async -> Bool
  func canSetAlarms() async -> Bool
  func show(_ message: ShowMessage) async throws
  func setAlarm(_ id: String, at: Date, label: String) async throws
  func hasShown(_ messageId: String) async -> Bool
  func hasAlarm(_ id: String, at: Date) async -> Bool
}

@MainActor
final class RoutineEngine {
  private struct Loaded {
    let id: String
    let rules: RoutineRules
    let exceptions: [RoutineException]
    let places: [PhoneRoutine.Place]
  }

  private struct StartedAction: Codable {
    let routineId: String
    let eventKey: String
    let action: String
    let facts: RoutineFacts
    let messageId: String?
    let failure: String
  }

  private static let day = 86_400.0
  private static let longestCatchUp = 86_400.0
  private static let secondsBetweenChecks = 3_600.0

  private let recorder: Recorder
  private let log: RoutineLog
  private weak var world: RoutineWorld?
  private let timer = WallTimer()
  private var routines: [Loaded] = []
  private var loaded: [PhoneRoutine] = []
  private var hasEnded = false
  private var watches: [String: PlaceWatch] = [:]
  private var line: Task<Void, Never>?

  init(recorder: Recorder, world: RoutineWorld) {
    self.recorder = recorder
    self.world = world
    log = RoutineLog(store: recorder.store)
  }

  var canRunAll: Bool {
    guard world?.runsAllDay == true, let saved = recorder.store.fact(.routines, as: PhoneRoutineList.self) else { return false }
    return saved.list.allSatisfy { Self.load($0) != nil }
  }

  func reload() {
    guard !hasEnded, canRunAll, let saved = recorder.store.fact(.routines, as: PhoneRoutineList.self) else {
      return unload()
    }
    let confirmed = recorder.store.fact(.inCharge, as: [String].self) ?? []
    let list = saved.list.filter { confirmed.contains($0.id) }
    guard list != loaded else { return }
    loaded = list
    routines = list.compactMap(Self.load)
    watches = watches.filter { id, _ in list.contains { $0.id == id } }
    checkClock()
  }

  func end() async {
    hasEnded = true
    unload()
    await line?.value
  }

  private func unload() {
    timer.cancel()
    routines = []
    loaded = []
    watches = [:]
  }

  func see(_ sighting: Sighting) {
    for routine in routines {
      guard case .place(let what, let placeId) = routine.rules.event else { continue }
      let target = placeId.flatMap { id in routine.places.first { $0.id == id } }.map(PlaceArea.init)
      guard placeId == nil || target != nil else { continue }
      let before = watches[routine.id] ?? recorder.store.fact(.place(routine.id)) ?? PlaceWatch()
      var watch = before
      let moves = watch.see(sighting, target: target, named: routine.places.map(PlaceArea.init))
      watches[routine.id] = watch
      if !watch.isSameSituation(as: before) { try? recorder.store.set(.place(routine.id), watch) }
      for move in moves where move.what == what {
        let time = recorder.clock.corrected(move.at)
        happened(
          routine,
          Happening(
            key: "place:\(what.rawValue):\(placeId ?? "any"):\(Instant.text(time))", at: time,
            knownAt: recorder.clock.corrected(move.knownAt), place: move.area.name))
      }
    }
  }

  func phoneChanged(_ change: RoutineEvent.Change, at: Date) {
    for routine in routines {
      guard case .phone(let what) = routine.rules.event, what == change else { continue }
      happened(routine, Happening(key: "phone:\(what.rawValue):\(Instant.text(at))", at: at))
    }
  }

  func batteryChanged(from before: BatteryData, to now: BatteryData, at: Date) {
    if before.charging != now.charging { phoneChanged(now.charging ? .charging : .notCharging, at: at) }
    for routine in routines {
      guard case .battery(let below) = routine.rules.event, before.level >= below, now.level < below else { continue }
      let limit = below == below.rounded() ? String(Int(below)) : String(below)
      happened(routine, Happening(key: "battery:\(limit):\(Instant.text(at))", at: at, value: now.level))
    }
  }

  func checkClock() {
    guard !routines.isEmpty else { return timer.cancel() }
    inLine { await $0.checkAppointments(in: $1) }
  }

  func settled() async {
    await line?.value
  }

  private func checkAppointments(in world: RoutineWorld) async {
    let now = world.now
    var next = now.addingTimeInterval(Self.secondsBetweenChecks)
    for routine in routines {
      guard case .appointment(let what, let minutes, let choice) = routine.rules.event else { continue }
      let after = max(routine.rules.notBefore, now.addingTimeInterval(-Self.longestCatchUp))
      let until = now.addingTimeInterval(Self.day)
      guard let appointments = await appointments(from: after, to: until.addingTimeInterval(minutes * 60), in: world) else { continue }
      for (entry, at) in appointments.due(what, minutes: minutes, choice, after: after, until: until) {
        if at > now {
          next = min(next, at)
        } else {
          await decide(routine, Happening(key: appointments.key(entry, what), at: at, appointment: entry), in: world)
        }
      }
    }
    timer.set(for: Date().addingTimeInterval(next.timeIntervalSince(now))) { [weak self] in self?.checkClock() }
  }

  private func happened(_ routine: Loaded, _ happening: Happening) {
    inLine { await $0.decide(routine, happening, in: $1) }
  }

  func start() {
    inLine { await $0.finishStartedAction(in: $1) }
  }

  private func inLine(_ work: @escaping @MainActor (RoutineEngine, RoutineWorld) async -> Void) {
    let before = line
    line = Task { [weak self] in
      await before?.value
      guard let self, !self.hasEnded, let world = self.world else { return }
      let time = BackgroundTime("routine")
      await work(self, world)
      time.end()
    }
  }

  private func decide(_ routine: Loaded, _ happening: Happening, in world: RoutineWorld) async {
    let rules = routine.rules
    do {
      guard happening.at >= rules.notBefore, !rules.fired.contains(happening.key),
        try !log.knows(routine.id, happening.key)
      else { return }
      let view = await view(for: rules, in: world)
      let lastFiredAt = [rules.lastFiredAt, try log.lastFired(routine.id)].compactMap { $0 }.max()
      let decision = RoutineDecision(
        rules, happening, view, exceptions: routine.exceptions, places: routine.places, lastFiredAt: lastFiredAt)
      var facts = facts(rules, happening, view, unknown: decision.unknown)
      if let reason = decision.reason { return try report(routine, happening, facts, skipped: reason) }
      let isExcepted = { (entry: EntryData) in routine.exceptions.contains { $0.covers(entry) } }
      let appointment =
        decision.appointment
        ?? view.appointments?.next(after: view.now, within: Self.day) { !isExcepted($0) }
      switch rules.action {
      case .message(let title, let text, let loud):
        guard await world.canShowMessages() else { return try report(routine, happening, facts, skipped: "noMessage") }
        let template = RoutineTemplate(facts: facts, appointment: appointment, view: view)
        let message = ShowMessage(
          messageId: Digest.text([routine.id, happening.key]), title: template.filled(title).limited(200),
          text: template.filled(text), link: nil, urgent: loud == .urgent || loud == .critical, reply: false)
        try await act(routine, happening, facts, messageId: message.messageId, failure: "noMessage") {
          try await world.show(message)
        }
      case .alarm(let label, let minutesBefore, let inMinutes):
        if minutesBefore != nil, appointment == nil {
          return try report(routine, happening, facts, skipped: "noAppointment")
        }
        let at =
          minutesBefore.flatMap { minutes in appointment.map { $0.startAt.addingTimeInterval(-minutes * 60) } }
          ?? view.now.addingTimeInterval((inMinutes ?? 0) * 60)
        guard at > view.now else { return try report(routine, happening, facts, skipped: "alarmPast") }
        guard await world.canSetAlarms() else { return try report(routine, happening, facts, skipped: "noAlarm") }
        let template = RoutineTemplate(facts: facts, appointment: appointment, view: view)
        let about = minutesBefore == nil ? happening.key : appointment.map { "\($0.id):\($0.occurrenceAt.map(Instant.text) ?? "")" }
        let alarmId = Digest.text([routine.id, about ?? happening.key])
        facts.alarmId = alarmId
        facts.alarmAt = at
        try await act(routine, happening, facts, messageId: nil, failure: "noAlarm") {
          try await world.setAlarm(alarmId, at: at, label: template.filled(label).limited(200))
        }
      }
    } catch {
      DailyLifeLog.failed("run a routine", error)
    }
  }

  private func act(
    _ routine: Loaded, _ happening: Happening, _ facts: RoutineFacts, messageId: String?, failure: String,
    _ work: () async throws -> Void
  ) async throws {
    let action = StartedAction(
      routineId: routine.id, eventKey: happening.key, action: routine.rules.action.name, facts: facts,
      messageId: messageId, failure: failure)
    try recorder.store.set(.startedAction, action)
    do {
      try await work()
    } catch {
      DailyLifeLog.failed("carry out a routine", error)
      return try report(action, skipped: failure)
    }
    try report(action, skipped: nil)
  }

  private func finishStartedAction(in world: RoutineWorld) async {
    guard let action = recorder.store.fact(.startedAction, as: StartedAction.self) else { return }
    let isDone: Bool
    if let messageId = action.messageId {
      isDone = await world.hasShown(messageId)
    } else if let alarmId = action.facts.alarmId, let at = action.facts.alarmAt {
      isDone = await world.hasAlarm(alarmId, at: at)
    } else {
      isDone = false
    }
    do {
      try report(action, skipped: isDone ? nil : action.failure)
    } catch {
      DailyLifeLog.failed("finish a routine", error)
    }
  }

  private func report(_ routine: Loaded, _ happening: Happening, _ facts: RoutineFacts, skipped: String?) throws {
    try report(
      StartedAction(
        routineId: routine.id, eventKey: happening.key, action: routine.rules.action.name, facts: facts,
        messageId: nil, failure: ""), skipped: skipped)
  }

  private func report(_ action: StartedAction, skipped: String?) throws {
    var facts = action.facts
    facts.reason = skipped
    let text = try Wire.text(facts)
    try recorder.store.database.transaction {
      try recorder.store.forget(.startedAction)
      try log.add(action.routineId, action.eventKey, at: recorder.clock.now, skipped: skipped != nil)
      try recorder.keep(
        .routineFired,
        RoutineFiredData(
          routineId: action.routineId, eventKey: action.eventKey.limited(300),
          action: skipped == nil ? action.action : "skipped", facts: text.limited(4_000)))
    }
  }

  private func facts(
    _ rules: RoutineRules, _ happening: Happening, _ view: RoutineView, unknown: [String]
  ) -> RoutineFacts {
    RoutineFacts(
      event: rules.event.name, at: happening.at, zone: view.local.zone.identifier, place: happening.place?.limited(300),
      subject: happening.appointment?.title.limited(300), room: happening.appointment?.place?.limited(300),
      start: happening.appointment?.startAt, end: happening.appointment?.endAt, value: happening.value,
      unknown: unknown.isEmpty ? nil : unknown)
  }

  private func view(for rules: RoutineRules, in world: RoutineWorld) async -> RoutineView {
    let parts = rules.condition?.parts ?? []
    let needsFix = parts.contains { if case .at = $0 { return true } else { return false } }
    let ahead = parts.map { if case .nextAppointment(let minutes, _, _) = $0 { return minutes * 60 } else { return 0 } }
    let fix = needsFix ? await world.freshFix() : nil
    let now = world.now
    let appointments = await appointments(from: now, to: now.addingTimeInterval(max(Self.day, ahead.max() ?? 0)), in: world)
    return RoutineView(
      now: now, local: LocalTime(zone: .current), appointments: appointments, fix: fix, charging: world.charging)
  }

  private func appointments(from: Date, to: Date, in world: RoutineWorld) async -> Appointments? {
    await world.entries(from: from.addingTimeInterval(-Self.day), to: to.addingTimeInterval(Self.day))
      .map { Appointments($0, local: LocalTime(zone: .current)) }
  }

  private static func load(_ routine: PhoneRoutine) -> Loaded? {
    guard let rules = try? Wire.decoder.decode(RoutineRules.self, from: Data(routine.trigger.utf8)),
      let exceptions = try? Wire.decoder.decode([RoutineException].self, from: Data(routine.exceptions.utf8))
    else { return nil }
    return Loaded(id: routine.id, rules: rules, exceptions: exceptions, places: routine.places)
  }
}
