import Foundation
import UserNotifications

final class NotificationProbe: NSObject, UNUserNotificationCenterDelegate {
  static let shared = NotificationProbe()
  private let center = UNUserNotificationCenter.current()
  private let category = "question"
  private let reply = "reply"

  func start() {
    center.delegate = self
    let action = UNTextInputNotificationAction(identifier: reply, title: String(localized: "Reply"), options: [])
    center.setNotificationCategories([
      UNNotificationCategory(identifier: category, actions: [action], intentIdentifiers: [], options: [])
    ])
  }

  func requestAccess() async {
    do {
      _ = try await center.requestAuthorization(options: [.alert, .sound])
      let settings = await center.notificationSettings()
      let allowed = settings.timeSensitiveSetting == .enabled
      Results.shared.set(.urgentAllowed, allowed ? .passed : .failed, "setting \(settings.timeSensitiveSetting.rawValue)")
    } catch {
      Results.shared.set(.urgentAllowed, .failed, describe(error))
    }
  }

  func askSoon() async {
    let content = UNMutableNotificationContent()
    content.title = String(localized: "Test question")
    content.body = String(localized: "Hold this message and answer with one word.")
    content.sound = .default
    content.interruptionLevel = .timeSensitive
    content.categoryIdentifier = category
    let trigger = UNTimeIntervalNotificationTrigger(timeInterval: 30, repeats: false)
    do {
      try await center.add(UNNotificationRequest(identifier: UUID().uuidString, content: content, trigger: trigger))
      EventLog.shared.add("question-planned")
    } catch {
      EventLog.shared.add("question-failed", describe(error))
    }
  }

  func userNotificationCenter(_: UNUserNotificationCenter, didReceive response: UNNotificationResponse) async {
    guard response.actionIdentifier == reply else { return }
    Results.shared.set(.replyFromLockScreen, .passed, DeviceState.shared.locked ? "while locked" : "unlocked")
  }

  func userNotificationCenter(
    _: UNUserNotificationCenter, willPresent _: UNNotification
  ) async -> UNNotificationPresentationOptions {
    [.banner, .sound]
  }
}
