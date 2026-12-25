import UIKit
import UserNotifications

struct PhoneTexts: Codable {
  let reply: String
  let replyPlaceholder: String
  let alarm: String
  let alarmsRemoved: String
}

@MainActor
enum MessagesPermission {
  static func state() async -> DailyPermission {
    switch await UNUserNotificationCenter.current().notificationSettings().authorizationStatus {
    case .notDetermined: return .notAsked
    case .denied: return .denied
    case .provisional: return .limited
    default: return .allowed
    }
  }

  static func request() async -> DailyPermission {
    _ = try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge])
    return await state()
  }
}

@MainActor
final class MessagesSource: PhoneSource {
  private nonisolated static let prefix = "daily-life:"
  private static let question = "daily-life-question"
  private static let reply = "reply"
  private static let link = "dailyLifeLink"
  private static let longestAnswer = 10_000

  let source = DailySource.messages
  private let recorder: Recorder
  private let texts: () -> PhoneTexts?
  private let center = UNUserNotificationCenter.current()
  private var running = false

  init(recorder: Recorder, texts: @escaping () -> PhoneTexts?) {
    self.recorder = recorder
    self.texts = texts
  }

  func permission() async -> DailyPermission { await MessagesPermission.state() }

  func requestPermission(_: HealthAccess) async -> DailyPermission { await MessagesPermission.request() }

  func start(_: PhoneSettings) {
    guard !running else { return }
    running = true
    Task { await offerReply() }
  }

  func stop() {
    running = false
  }

  func forget() {
    Task { await removeAll() }
  }

  func hasShown(_ messageId: String) async -> Bool {
    await center.deliveredNotifications().contains { $0.request.identifier == Self.prefix + messageId }
  }

  func show(_ message: ShowMessage) async throws {
    let id = Self.prefix + message.messageId
    let content = UNMutableNotificationContent()
    content.title = message.title
    content.body = message.text
    content.sound = .default
    content.interruptionLevel = message.urgent ? .timeSensitive : .active
    if message.reply { content.categoryIdentifier = Self.question }
    if let link = message.link { content.userInfo = [Self.link: link] }
    try await center.add(UNNotificationRequest(identifier: id, content: content, trigger: nil))
  }

  func removeAll() async {
    let delivered = await center.deliveredNotifications().map(\.request.identifier)
    let pending = await center.pendingNotificationRequests().map(\.identifier)
    let own = (delivered + pending).filter { $0.hasPrefix(Self.prefix) }
    center.removeDeliveredNotifications(withIdentifiers: own)
    center.removePendingNotificationRequests(withIdentifiers: own)
  }

  nonisolated static func owns(_ notification: UNNotification) -> Bool {
    notification.request.identifier.hasPrefix(prefix)
  }

  func answered(_ response: UNNotificationResponse) {
    let request = response.notification.request
    if response.actionIdentifier == Self.reply, let text = (response as? UNTextInputNotificationResponse)?.userText {
      let messageId = String(request.identifier.dropFirst(Self.prefix.count))
      recorder.record(
        .messageAnswered, MessageAnsweredData(messageId: messageId, text: text.limited(Self.longestAnswer)))
    } else if response.actionIdentifier == UNNotificationDefaultActionIdentifier,
      let link = (request.content.userInfo[Self.link] as? String).flatMap(URL.init(string:))
    {
      UIApplication.shared.open(link)
    }
  }

  func offerReply() async {
    guard let texts = texts() else { return }
    let action = UNTextInputNotificationAction(
      identifier: Self.reply, title: texts.reply, options: [], textInputButtonTitle: texts.reply,
      textInputPlaceholder: texts.replyPlaceholder)
    let category = UNNotificationCategory(
      identifier: Self.question, actions: [action], intentIdentifiers: [], options: [])
    let others = await center.notificationCategories().filter { $0.identifier != Self.question }
    center.setNotificationCategories(others.union([category]))
  }
}
