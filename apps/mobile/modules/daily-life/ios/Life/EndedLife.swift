import Foundation

enum LifeEnd: String, Codable {
  case signedOut
  case sessionExpired
  case serverRemoved
  case disconnected
  case removedByServer
}

struct EndedLife: Codable {
  let at: Date
  let reason: LifeEnd
  let serverId: String?
  let alarms: [AlarmData]
}

struct EndedNote {
  let file: URL

  func read() -> EndedLife? {
    (try? Data(contentsOf: file)).flatMap { try? Wire.decoder.decode(EndedLife.self, from: $0) }
  }

  func write(_ ended: EndedLife) throws {
    try Wire.encoder.encode(ended).write(to: file, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
  }

  func delete() {
    try? FileManager.default.removeItem(at: file)
  }
}
