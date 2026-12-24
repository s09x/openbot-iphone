import Foundation

struct MotionReading: Codable, Equatable, Sendable {
  let activity: MotionData.Activity
  let at: Date
}

struct MotionFilter: Sendable {
  static let secondsToHold = 20.0

  private(set) var reported: MotionReading?
  private var candidate: MotionReading?

  init(reported: MotionReading?) {
    self.reported = reported
  }

  mutating func take(_ reading: MotionReading) -> [MotionReading] {
    let settled = settle(until: reading.at)
    guard reading.activity != (candidate ?? reported)?.activity else { return settled }
    candidate = reading.activity == reported?.activity ? nil : reading
    return settled
  }

  mutating func settle(until now: Date) -> [MotionReading] {
    guard let waiting = candidate, now.timeIntervalSince(waiting.at) >= Self.secondsToHold else { return [] }
    candidate = nil
    reported = waiting
    return [waiting]
  }
}
