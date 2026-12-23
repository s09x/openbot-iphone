import Foundation
import UIKit

enum Report {
  static func text() -> String {
    let device = UIDevice.current
    var lines = [
      "PROBE \(Bundle.main.infoDictionary?["CFBundleVersion"] as? String ?? "?")",
      "\(model()) iOS \(device.systemVersion)",
    ]
    for check in Check.allCases {
      guard let result = Results.shared[check] else {
        lines.append("- \(check.rawValue): open")
        continue
      }
      let mark = result.outcome == .passed ? "OK" : result.outcome == .failed ? "NO" : "??"
      lines.append("\(mark) \(check.rawValue): \(result.detail) [\(time(result.at))]")
    }
    lines.append("LOG")
    let log = EventLog.shared.all().filter { $0.kind != "result" }.suffix(60)
    for entry in log { lines.append("\(time(entry.at)) \(entry.locked ? "L" : "U") \(entry.kind) \(entry.detail)") }
    return lines.joined(separator: "\n")
  }

  private static func time(_ date: Date) -> String {
    let formatter = DateFormatter()
    formatter.locale = Locale(identifier: "en_US_POSIX")
    formatter.dateFormat = "dd HH:mm:ss"
    return formatter.string(from: date)
  }

  private static func model() -> String {
    var system = utsname()
    uname(&system)
    return withUnsafeBytes(of: &system.machine) { String(decoding: $0.prefix { $0 != 0 }, as: UTF8.self) }
  }
}
