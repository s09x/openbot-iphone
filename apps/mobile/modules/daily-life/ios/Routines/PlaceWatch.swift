import Foundation

struct Sighting: Sendable {
  enum Kind: Sendable { case fix, region, visit }

  let position: Position
  let accuracy: Double
  let at: Date
  let moving: Bool?
  let kind: Kind
  var arrivedAt: Date?
}

struct PlaceArea: Codable, Equatable, Sendable {
  let position: Position
  let radius: Double
  let placeId: String?
  let name: String?

  init(_ place: PhoneRoutine.Place) {
    position = Position(latitude: place.latitude, longitude: place.longitude)
    radius = place.radius
    placeId = place.id
    name = place.name
  }

  init(around position: Position) {
    self.position = position
    radius = PlaceWatch.stayRadius
    placeId = nil
    name = nil
  }

  func isOutside(_ position: Position, accuracy: Double) -> Bool {
    self.position.meters(to: position) - accuracy > radius + PlaceWatch.widerBorder
  }

  func isNear(_ position: Position, accuracy: Double) -> Bool {
    accuracy <= PlaceWatch.usableAccuracy
      && self.position.meters(to: position) <= radius + min(accuracy, PlaceWatch.countedAccuracy)
  }
}

struct PlaceMove: Equatable, Sendable {
  let what: RoutineEvent.Move
  let at: Date
  let knownAt: Date
  let area: PlaceArea
}

struct PlaceWatch: Codable, Equatable, Sendable {
  static let widerBorder = 50.0
  static let usableAccuracy = 200.0
  static let countedAccuracy = 100.0
  static let stayRadius = 150.0
  private static let littleMovement = 100.0
  private static let fastest = 70.0
  private static let secondFixAfter = 30.0
  private static let arrivedAfter = 120.0
  private static let stayedAfter = 300.0
  private static let movesAroundFactor = 5.0

  private struct Spot: Codable, Equatable {
    let position: Position
    let at: Date
  }

  private struct Leaving: Codable, Equatable {
    let at: Date
    let byRegion: Bool
  }

  private var watched: PlaceArea?
  private var known = false
  private var inside: PlaceArea?
  private var seenAt: Date?
  private var lastNear: Spot?
  private var leaving: Leaving?
  private var nearing: Spot?

  init() {}

  func isSameSituation(as other: PlaceWatch) -> Bool {
    watched == other.watched && known == other.known && inside == other.inside && leaving == other.leaving
      && nearing == other.nearing
  }

  mutating func see(_ sighting: Sighting, target: PlaceArea?, named: [PlaceArea]) -> [PlaceMove] {
    if watched != target {
      self = PlaceWatch()
      watched = target
    }
    if let seenAt, sighting.at <= seenAt { return [] }
    seenAt = sighting.at
    if sighting.kind == .region {
      if inside != nil { leaving = Leaving(at: leaving?.at ?? sighting.at, byRegion: true) }
      return []
    }
    guard known else {
      seeFirst(sighting, target: target, named: named)
      return []
    }
    guard let area = inside else { return arrive(sighting, target: target, named: named) }
    if area.isNear(sighting.position, accuracy: sighting.accuracy) {
      leaving = nil
      lastNear = Spot(position: sighting.position, at: sighting.at)
      return []
    }
    guard area.isOutside(sighting.position, accuracy: sighting.accuracy) else { return [] }
    guard isPossible(sighting) else { return [] }
    guard hasLeft(sighting) else {
      leaving = leaving ?? Leaving(at: sighting.at, byRegion: false)
      return []
    }
    let left = PlaceMove(what: .left, at: leaving?.at ?? sighting.at, knownAt: sighting.at, area: area)
    inside = nil
    leaving = nil
    nearing = nil
    return [left] + arrive(sighting, target: target, named: named)
  }

  private mutating func seeFirst(_ sighting: Sighting, target: PlaceArea?, named: [PlaceArea]) {
    let area = Self.area(at: sighting, target: target, named: named)
    if area == nil, let target, !target.isOutside(sighting.position, accuracy: sighting.accuracy) { return }
    known = true
    if let area, area.placeId == nil, sighting.moving == true { return }
    inside = area
    lastNear = area.map { _ in Spot(position: sighting.position, at: sighting.at) }
  }

  private mutating func arrive(_ sighting: Sighting, target: PlaceArea?, named: [PlaceArea]) -> [PlaceMove] {
    guard let area = Self.area(at: sighting, target: target, named: named) else {
      nearing = nil
      return []
    }
    let staying = nearing.map { $0.position.meters(to: sighting.position) <= Self.littleMovement } ?? false
    guard sighting.kind == .visit || staying && hasStayed(sighting, area) else {
      if !staying { nearing = Spot(position: sighting.position, at: sighting.at) }
      return []
    }
    let at = sighting.arrivedAt ?? nearing?.at ?? sighting.at
    inside = area
    nearing = nil
    lastNear = Spot(position: sighting.position, at: sighting.at)
    return [PlaceMove(what: .arrived, at: at, knownAt: sighting.at, area: area)]
  }

  private func hasStayed(_ sighting: Sighting, _ area: PlaceArea) -> Bool {
    guard let nearing else { return false }
    let needed = area.placeId == nil ? Self.stayedAfter : Self.arrivedAfter
    return sighting.at.timeIntervalSince(nearing.at)
      >= (sighting.moving == true ? needed * Self.movesAroundFactor : needed)
  }

  private func isPossible(_ sighting: Sighting) -> Bool {
    guard let lastNear else { return true }
    let seconds = max(1, sighting.at.timeIntervalSince(lastNear.at))
    return lastNear.position.meters(to: sighting.position) / seconds <= Self.fastest
  }

  private func hasLeft(_ sighting: Sighting) -> Bool {
    if sighting.kind == .visit || sighting.moving == true || leaving?.byRegion == true { return true }
    return leaving.map { sighting.at.timeIntervalSince($0.at) >= Self.secondFixAfter } ?? false
  }

  private static func area(at sighting: Sighting, target: PlaceArea?, named: [PlaceArea]) -> PlaceArea? {
    if let target { return target.isNear(sighting.position, accuracy: sighting.accuracy) ? target : nil }
    if let place = named.first(where: { $0.isNear(sighting.position, accuracy: sighting.accuracy) }) { return place }
    return sighting.accuracy <= usableAccuracy ? PlaceArea(around: sighting.position) : nil
  }
}
