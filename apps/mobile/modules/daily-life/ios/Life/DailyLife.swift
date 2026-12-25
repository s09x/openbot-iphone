import Foundation
import UIKit
import UserNotifications

struct DailyLifeStatus {
  let pairing: Pairing?
  let lastContactAt: Date?
  let failure: ContactFailure?
  let waitingEvents: Int
  let settings: PhoneSettings?
  let permissions: [SourcePermission]
  let lastValues: [DailySource: Date]
  let systemPermissions: [SourcePermission]
  let alwaysLocation: DailyPermission
  let approximateLocation: Bool
  let backgroundRefreshOff: Bool
  let alarms: [AlarmData]
  let ended: EndedLife?
}

@MainActor
public final class DailyLife {
  public static let shared = DailyLife()
  nonisolated static let permissionsChanged = Notification.Name("run.openbot.mobile.daily-life.permissions")
  private static let textsKey = "run.openbot.mobile.dailyLifeTexts"

  var onChange: (() -> Void)?
  private let folder: URL
  private let vault: KeyVault
  private let endedNote: EndedNote
  private let pace: RefreshPace
  private let transport = PhoneTransport()
  private lazy var permissions = PhonePermissions()
  private var life: PairedLife?
  private var launchedByLocation = false
  private var waitingForUnlock: NSObjectProtocol?

  init(
    folder: URL = URL.applicationSupportDirectory.appendingPathComponent("daily-life", isDirectory: true),
    service: String = "run.openbot.mobile.daily-life", pace: RefreshPace = RefreshPace()
  ) {
    self.folder = folder
    self.pace = pace
    vault = KeyVault(service: service, sealFile: folder.appendingPathComponent("seal.key"))
    endedNote = EndedNote(file: folder.appendingPathComponent("ended.json"))
  }

  public func launch(byLocation: Bool) {
    launchedByLocation = byLocation
    guard endedNote.read() == nil, FileManager.default.fileExists(atPath: PhoneStore.file(in: folder).path) else { return }
    do {
      try open()
    } catch {
      DailyLifeLog.failed("open the data of daily life", error)
      waitForUnlock()
    }
  }

  public func contactSoon() {
    life?.contactNow()
  }

  public func contactInBackground() async {
    await life?.contactAndWait()
  }

  public var isPaired: Bool { life != nil }

  public func focusChanged(to name: String?) {
    life?.focus.changed(to: name)
  }

  public func alarmStopped(_ alarmId: String) async {
    await life?.alarms.stopped(alarmId)
  }

  func answered(_ response: UNNotificationResponse) {
    life?.messages.answered(response)
  }

  func deviceKey() throws -> String {
    if let key = vault.load() { return key.publicKey }
    try PrivateFolder.prepare(folder)
    return try vault.create().publicKey
  }

  func pair(_ pairing: Pairing) async throws {
    guard PhoneSeal.isPublicKey(pairing.hostKey) else { throw PhoneSealError.invalidKey }
    let before = life
    life = nil
    await before?.end()
    var store = try before?.store ?? PhoneStore(folder: folder)
    if store.pairing?.hostId != pairing.hostId || store.pairing?.deviceId != pairing.deviceId {
      store.database.close()
      PhoneStore.delete(in: folder)
      store = try PhoneStore(folder: folder)
    }
    try store.set(.pairing, pairing)
    try open(store)
    endedNote.delete()
    onChange?()
  }

  func changeAddress(_ address: String?) throws {
    guard let life, var pairing = life.store.pairing else { return }
    pairing.address = address
    try life.store.set(.pairing, pairing)
    life.contactNow()
  }

  func contact() async {
    await life?.contactAndWait()
  }

  func requestPermission(_ source: DailySource, _ health: HealthAccess) async -> DailyPermission {
    if let life { return await life.requestPermission(source, health) }
    let permission = await permissions.request(source, health)
    onChange?()
    return permission
  }

  func removeAlarm(_ id: String) async throws {
    try await life?.alarms.book.remove(id)
    onChange?()
  }

  func use(_ texts: PhoneTexts) {
    UserDefaults.standard.set(try? Wire.encoder.encode(texts), forKey: Self.textsKey)
    guard let life else { return }
    Task { await life.messages.offerReply() }
  }

  func forgetEnd() {
    endedNote.delete()
    onChange?()
  }

  func end(_ reason: LifeEnd, keepingData: Bool = false) async -> [AlarmData] {
    guard let ending = life else {
      guard reason != .sessionExpired else {
        keepOnlyAlarms(of: nil)
        return []
      }
      let alarms = (try? AlarmSystem.removeAll()) ?? []
      vault.delete()
      PhoneStore.delete(in: folder)
      endedNote.delete()
      onChange?()
      return alarms
    }
    life = nil
    await ending.end()
    let serverId = ending.store.pairing?.serverId
    let alarms = await endAlarms(of: ending, reason)
    await ending.messages.removeAll()
    if reason != .sessionExpired {
      ending.store.database.close()
      vault.delete()
      PhoneStore.delete(in: folder)
    } else {
      if !keepingData { keepOnlyAlarms(of: ending.store) }
      ending.store.database.close()
    }
    do {
      let times = alarms.map { AlarmData(id: $0.id, at: $0.at, label: "") }
      try endedNote.write(EndedLife(at: Date(), reason: reason, serverId: serverId, alarms: times))
    } catch {
      DailyLifeLog.failed("note the end", error)
    }
    onChange?()
    return alarms
  }

  func status() async -> DailyLifeStatus {
    let store = life?.store
    let sourcePermissions = await life?.permissions() ?? []
    let systemPermissions = await permissions.states()
    let values = DailySource.allCases.compactMap { source in
      store?.fact(.lastValue(source), as: Date.self).map { (source, $0) }
    }
    return DailyLifeStatus(
      pairing: store?.pairing, lastContactAt: store?.fact(.lastContactAt), failure: store?.fact(.failure),
      waitingEvents: store.flatMap { try? EventQueue(store: $0).count() } ?? 0, settings: store?.settings,
      permissions: sourcePermissions, lastValues: Dictionary(uniqueKeysWithValues: values),
      systemPermissions: systemPermissions, alwaysLocation: permissions.always,
      approximateLocation: permissions.isApproximate,
      backgroundRefreshOff: UIApplication.shared.backgroundRefreshStatus != .available,
      alarms: await (try? life?.alarms.book.alarms()) ?? [], ended: endedNote.read())
  }

  private var texts: PhoneTexts? {
    UserDefaults.standard.data(forKey: Self.textsKey).flatMap { try? Wire.decoder.decode(PhoneTexts.self, from: $0) }
  }

  private func open(_ opened: PhoneStore? = nil) throws {
    let store = try opened ?? PhoneStore(folder: folder)
    guard store.pairing != nil, let key = vault.load() else {
      store.database.close()
      throw PhoneSealError.invalidKey
    }
    let life = PairedLife(
      store: store, key: key, transport: transport, pace: pace, launchedByLocation: launchedByLocation,
      texts: { [weak self] in self?.texts }, onChange: { [weak self] in self?.onChange?() },
      onEnd: { [weak self] in self?.endedByServer($0) })
    launchedByLocation = false
    self.life = life
    life.start()
  }

  private func keepOnlyAlarms(of opened: PhoneStore?) {
    do {
      guard opened != nil || FileManager.default.fileExists(atPath: PhoneStore.file(in: folder).path) else { return }
      try (opened ?? PhoneStore(folder: folder)).keepOnlyAlarms()
    } catch {
      DailyLifeLog.failed("keep only the alarms", error)
      PhoneStore.delete(in: folder)
    }
  }

  private func waitForUnlock() {
    guard !UIApplication.shared.isProtectedDataAvailable, waitingForUnlock == nil else { return }
    waitingForUnlock = NotificationCenter.default.addObserver(
      forName: UIApplication.protectedDataDidBecomeAvailableNotification, object: nil, queue: .main
    ) { [weak self] _ in
      MainActor.assumeIsolated {
        guard let self, self.life == nil else { return }
        if let waiting = self.waitingForUnlock { NotificationCenter.default.removeObserver(waiting) }
        self.waitingForUnlock = nil
        self.launch(byLocation: false)
      }
    }
  }

  private func endedByServer(_ reason: LifeEnd) {
    let time = BackgroundTime("ended")
    Task {
      let alarms = await end(reason, keepingData: reason == .sessionExpired)
      if !alarms.isEmpty, let texts { await AlarmsRemovedMessage.show(alarms, text: texts.alarmsRemoved) }
      time.end()
    }
  }

  private func endAlarms(of ending: PairedLife, _ reason: LifeEnd) async -> [AlarmData] {
    do {
      if reason == .sessionExpired {
        try await ending.alarms.book.makeNeutral(texts?.alarm ?? PhoneNames.name)
        return []
      }
      return try await ending.alarms.book.removeAll()
    } catch {
      DailyLifeLog.failed("end the alarms", error)
      return []
    }
  }
}

enum AlarmsRemovedMessage {
  static func show(_ alarms: [AlarmData], text: String) async {
    let content = UNMutableNotificationContent()
    let times = alarms.map { $0.at.formatted(date: .abbreviated, time: .shortened) }.joined(separator: ", ")
    content.body = text.replacingOccurrences(of: "{times}", with: times)
    content.sound = .default
    let request = UNNotificationRequest(identifier: "daily-life-alarms-removed", content: content, trigger: nil)
    try? await UNUserNotificationCenter.current().add(request)
  }
}
