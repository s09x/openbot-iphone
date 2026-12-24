import Foundation

enum Instant {
  private static let precise = Date.ISO8601FormatStyle(includingFractionalSeconds: true)
  private static let whole = Date.ISO8601FormatStyle()

  static func text(_ date: Date) -> String {
    date.formatted(precise)
  }

  static func date(_ text: String) -> Date? {
    (try? precise.parse(text)) ?? (try? whole.parse(text))
  }
}

enum Wire {
  static let encoder: JSONEncoder = {
    let encoder = JSONEncoder()
    encoder.outputFormatting = [.sortedKeys, .withoutEscapingSlashes]
    encoder.dateEncodingStrategy = .custom { date, encoder in
      var container = encoder.singleValueContainer()
      try container.encode(Instant.text(date))
    }
    return encoder
  }()

  static let decoder: JSONDecoder = {
    let decoder = JSONDecoder()
    decoder.dateDecodingStrategy = .custom { decoder in
      let container = try decoder.singleValueContainer()
      guard let date = Instant.date(try container.decode(String.self)) else {
        throw DecodingError.dataCorruptedError(in: container, debugDescription: "The value is not an instant.")
      }
      return date
    }
    return decoder
  }()

  static func text(_ value: some Encodable) throws -> String {
    String(decoding: try encoder.encode(value), as: UTF8.self)
  }
}

@propertyWrapper
struct Nullable<Value: Codable>: Codable {
  var wrappedValue: Value?

  init(wrappedValue: Value?) {
    self.wrappedValue = wrappedValue
  }

  init(from decoder: Decoder) throws {
    let container = try decoder.singleValueContainer()
    wrappedValue = container.decodeNil() ? nil : try container.decode(Value.self)
  }

  func encode(to encoder: Encoder) throws {
    var container = encoder.singleValueContainer()
    if let wrappedValue { try container.encode(wrappedValue) } else { try container.encodeNil() }
  }
}

extension Nullable: Equatable where Value: Equatable {}

struct Lossy<Element: Decodable>: Decodable {
  let value: Element?

  init(from decoder: Decoder) throws {
    value = try? Element(from: decoder)
  }
}

extension String {
  func limited(_ length: Int) -> String {
    guard utf16.count > length else { return self }
    var end = utf16.index(startIndex, offsetBy: length)
    while end > startIndex, end.samePosition(in: self) == nil { end = utf16.index(before: end) }
    return String(self[..<end])
  }

  var filled: String? {
    isEmpty ? nil : self
  }
}
