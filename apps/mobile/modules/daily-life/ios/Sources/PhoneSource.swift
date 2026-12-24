import Foundation

struct HealthAccess: Sendable {
  let read: [String]
  let write: [String]
}

@MainActor
protocol PhoneSource: AnyObject {
  var source: DailySource { get }
  func permission() async -> DailyPermission
  func requestPermission(_ health: HealthAccess) async -> DailyPermission
  func start(_ settings: PhoneSettings)
  func stop()
  func forget()
  func beforeContact() async
  func wanted()
}

extension PhoneSource {
  func requestPermission(_: HealthAccess) async -> DailyPermission { await permission() }
  func forget() {}
  func beforeContact() async {}
  func wanted() {}
}
