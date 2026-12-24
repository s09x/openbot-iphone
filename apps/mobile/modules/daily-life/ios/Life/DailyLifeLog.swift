import Foundation
import os

enum DailyLifeLog {
  private static let logger = Logger(subsystem: "run.openbot.mobile", category: "DailyLife")

  static func note(_ text: String) {
    logger.notice("\(text, privacy: .public)")
  }

  static func failed(_ task: String, _ error: Error) {
    let cause = error as NSError
    logger.error("Could not \(task, privacy: .public): \(cause.domain, privacy: .public) \(cause.code, privacy: .public)")
  }
}
