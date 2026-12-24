import BackgroundTasks
import ExpoModulesCore
import ExpoNotifications
import UIKit
import UserNotifications

private let processingIdentifier = "run.openbot.mobile.daily-life"
private let refreshStarted = Notification.Name("run.openbot.mobile.background-refresh")
private let secondsBetweenRuns: TimeInterval = 3_600

public class DailyLifeAppDelegateSubscriber: ExpoAppDelegateSubscriber {
  private let answers = MessageAnswers()

  public func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    NotificationCenterManager.shared.addDelegate(answers)
    NotificationCenter.default.addObserver(forName: refreshStarted, object: nil, queue: .main) { _ in
      MainActor.assumeIsolated { DailyLife.shared.contactSoon() }
    }
    NotificationCenter.default.addObserver(
      forName: UIApplication.didEnterBackgroundNotification, object: nil, queue: .main
    ) { _ in MainActor.assumeIsolated { Self.plan() } }
    _ = BGTaskScheduler.shared.register(forTaskWithIdentifier: processingIdentifier, using: .main) { task in
      MainActor.assumeIsolated { Self.run(task) }
    }
    DailyLife.shared.launch(byLocation: launchOptions?[.location] != nil)
    return true
  }

  @MainActor
  private static func run(_ task: BGTask) {
    plan()
    let work = Task {
      await DailyLife.shared.contactInBackground()
      task.setTaskCompleted(success: !Task.isCancelled)
    }
    task.expirationHandler = { work.cancel() }
  }

  @MainActor
  private static func plan() {
    guard DailyLife.shared.isPaired else { return }
    let request = BGProcessingTaskRequest(identifier: processingIdentifier)
    request.requiresNetworkConnectivity = true
    request.earliestBeginDate = Date(timeIntervalSinceNow: secondsBetweenRuns)
    do {
      try BGTaskScheduler.shared.submit(request)
    } catch {
      DailyLifeLog.failed("plan a background run", error)
    }
  }
}

final class MessageAnswers: NotificationDelegate {
  func didReceive(_ response: UNNotificationResponse, completionHandler _: @escaping () -> Void) -> Bool {
    guard MessagesSource.owns(response.notification) else { return false }
    MainActor.assumeIsolated { DailyLife.shared.answered(response) }
    return true
  }
}
