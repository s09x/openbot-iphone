import Foundation

enum OrderOutcome: Sendable {
  case done(String?)
  case failed(String)
  case overtaken(String)
  case expired
  case later
}

struct OrderItem: Encodable {
  let id: String
  @Nullable var occurrenceAt: Date?
  let version: String
}
