import Foundation

struct Fix: Codable, Equatable, Sendable {
  let position: Position
  let accuracy: Double
  let at: Date
  var speed: Double?

  var moving: Bool? { speed.map { $0 >= LocationRules.movingSpeed } }
}

struct RefreshPace: Sendable {
  var secondsBetweenRefreshes = 60.0
  var signOfLifeSeconds = 240.0
  var oldFixSeconds = 240.0
}

enum LocationRules {
  static let movingSpeed = 1.0
  static let leaveDistance = 200.0
  static let stayDistance = 100.0
  static let secondsToSettle = 300.0
  static let secondsToConfirm = 5.0
  static let smallestMove = 50.0
  static let secondsBetweenFixes = 15.0
  static let usableAccuracy = 200.0
}

struct FixFilter {
  static func isUseful(_ fix: Fix, after last: Fix?) -> Bool {
    guard let last else { return true }
    guard fix.at.timeIntervalSince(last.at) >= LocationRules.secondsBetweenFixes else { return false }
    let moved = fix.position.meters(to: last.position)
    if moved >= max(LocationRules.smallestMove, min(fix.accuracy, last.accuracy)) { return true }
    return fix.accuracy <= last.accuracy / 2 && last.accuracy > LocationRules.smallestMove
  }
}

struct Stay: Codable, Equatable {
  enum Change: Equatable {
    case none
    case arrived(Position)
    case left
    case leftByUpdates(LeftData.Origin)
  }

  private(set) var center: Position?
  private var settling: Fix?
  private var outside: Fix?
  private var regionExit = false
  private var started = false

  mutating func regionLeft() -> Bool {
    guard center != nil, !regionExit else { return false }
    regionExit = true
    return true
  }

  mutating func take(_ fix: Fix, relaunched: Bool = false) -> Change {
    guard fix.accuracy <= LocationRules.usableAccuracy else { return .none }
    guard let center else { return settle(fix) }
    guard fix.position.meters(to: center) > LocationRules.leaveDistance + fix.accuracy else {
      if fix.position.meters(to: center) <= LocationRules.stayDistance + fix.accuracy { regionExit = false }
      outside = nil
      return .none
    }
    let confirmed = outside.map { fix.at.timeIntervalSince($0.at) >= LocationRules.secondsToConfirm } ?? false
    guard regionExit || relaunched || confirmed || fix.moving == true else {
      if outside == nil { outside = fix }
      return .none
    }
    let change: Change = regionExit ? .left : .leftByUpdates(relaunched ? .significant : .updates)
    self = Stay()
    started = true
    settling = fix
    return change
  }

  private mutating func settle(_ fix: Fix) -> Change {
    guard started else {
      started = true
      center = fix.position
      return .arrived(fix.position)
    }
    guard let start = settling, fix.position.meters(to: start.position) <= LocationRules.stayDistance + fix.accuracy else {
      settling = fix
      return .none
    }
    guard fix.at.timeIntervalSince(start.at) >= LocationRules.secondsToSettle else { return .none }
    settling = nil
    center = fix.position
    return .arrived(fix.position)
  }
}
