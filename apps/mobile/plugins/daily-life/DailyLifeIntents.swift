import AppIntents
import Foundation
internal import OpenBotDailyLife

struct DailyLifeFocusFilter: SetFocusFilterIntent {
  static let title: LocalizedStringResource = "Tell your agents about this Focus"
  static let description = IntentDescription(
    "Sends the name of this Focus to your OpenBot server while it is on, for the agents that you give access.")

  @Parameter(title: "Name")
  var name: String?

  var displayRepresentation: DisplayRepresentation {
    DisplayRepresentation(title: "Tell your agents", subtitle: name.map { "\($0)" })
  }

  func perform() async throws -> some IntentResult {
    await DailyLife.shared.focusChanged(to: name)
    return .result()
  }
}

@available(iOS 17.0, *)
struct DailyLifeAlarmStopped: LiveActivityIntent {
  static let title: LocalizedStringResource = "Stop the alarm"
  static let isDiscoverable = false

  @Parameter(title: "Alarm")
  var alarmId: String

  init() {}

  init(alarmId: String) {
    self.alarmId = alarmId
  }

  func perform() async throws -> some IntentResult {
    await DailyLife.shared.alarmStopped(alarmId)
    return .result()
  }
}

@objc(OpenBotDailyLifeIntents)
final class DailyLifeIntents: NSObject, DailyAlarmIntents {
  @available(iOS 17.0, *)
  static func stopIntent(alarmId: String) -> any LiveActivityIntent {
    DailyLifeAlarmStopped(alarmId: alarmId)
  }
}
