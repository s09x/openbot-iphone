import CryptoKit
import Foundation

enum PhoneSealError: Error {
  case invalidKey
  case invalidValue
}

enum Base64URL {
  static func encode(_ data: Data) -> String {
    data.base64EncodedString()
      .replacingOccurrences(of: "+", with: "-")
      .replacingOccurrences(of: "/", with: "_")
      .replacingOccurrences(of: "=", with: "")
  }

  static func decode(_ text: String) -> Data? {
    guard text.utf8.allSatisfy({ byte in
      switch byte {
      case UInt8(ascii: "A")...UInt8(ascii: "Z"), UInt8(ascii: "a")...UInt8(ascii: "z"),
        UInt8(ascii: "0")...UInt8(ascii: "9"), UInt8(ascii: "-"), UInt8(ascii: "_"):
        return true
      default: return false
      }
    }) else { return nil }
    let base64 = text.replacingOccurrences(of: "-", with: "+").replacingOccurrences(of: "_", with: "/")
    return Data(base64Encoded: base64 + String(repeating: "=", count: (4 - base64.count % 4) % 4))
  }

  static func random(_ byteCount: Int) -> String {
    encode(SymmetricKey(size: SymmetricKeySize(bitCount: byteCount * 8)).withUnsafeBytes { Data($0) })
  }
}

enum PhoneSeal {
  static let label = "openbot-phone-exchange-v1"
  static let version = 1
  static let responseKeyBytes = 32
  static let requestIdBytes = 16

  private struct Envelope: Encodable {
    let v: Int
    let epk: String
    let iv: String
    let ct: String
  }

  static func isPublicKey(_ text: String) -> Bool {
    agreementKey(text) != nil
  }

  static func sealRequest(_ plaintext: Data, hostKey: String, nonce: String) throws -> String {
    guard let recipient = agreementKey(hostKey) else { throw PhoneSealError.invalidKey }
    let ephemeral = P256.KeyAgreement.PrivateKey()
    let ephemeralPublic = ephemeral.publicKey.x963Representation
    let key = try ephemeral.sharedSecretFromKeyAgreement(with: recipient).hkdfDerivedSymmetricKey(
      using: SHA256.self, salt: ephemeralPublic, sharedInfo: Data(label.utf8), outputByteCount: 32)
    let box = try AES.GCM.seal(plaintext, using: key, authenticating: Data(nonce.utf8))
    let envelope = Envelope(
      v: version,
      epk: Base64URL.encode(ephemeralPublic),
      iv: Base64URL.encode(box.nonce.withUnsafeBytes { Data($0) }),
      ct: Base64URL.encode(box.ciphertext + box.tag))
    return Base64URL.encode(try Wire.encoder.encode(envelope))
  }

  static func openReply(_ sealed: String, responseKey: String, requestId: String) throws -> Data {
    guard let key = Base64URL.decode(responseKey), key.count == responseKeyBytes else {
      throw PhoneSealError.invalidKey
    }
    guard let bytes = Base64URL.decode(sealed) else { throw PhoneSealError.invalidValue }
    return try AES.GCM.open(
      AES.GCM.SealedBox(combined: bytes), using: SymmetricKey(data: key), authenticating: Data(requestId.utf8))
  }

  static func nonce(hostId: String, deviceId: String, requestId: String) -> String {
    "\(hostId)\n\(deviceId)\n\(requestId)"
  }

  static func proofText(
    hostId: String, deviceId: String, requestId: String, sentAt: Int64, counter: Int64, sealed: String
  ) throws -> String {
    let digest = Base64URL.encode(Data(SHA256.hash(data: Data(sealed.utf8))))
    let names = try [label, hostId, deviceId, requestId].map(Wire.text).joined(separator: ",")
    return "[\(names),\(sentAt),\(counter),\(try Wire.text(digest))]"
  }

  private static func agreementKey(_ text: String) -> P256.KeyAgreement.PublicKey? {
    guard let raw = Base64URL.decode(text), raw.count == 65 else { return nil }
    return try? P256.KeyAgreement.PublicKey(x963Representation: raw)
  }
}

enum Digest {
  static func text(_ parts: [String]) -> String {
    Base64URL.encode(bytes(parts))
  }

  static func identifier(_ parts: [String]) -> UUID {
    bytes(parts).withUnsafeBytes { UUID(uuid: $0.loadUnaligned(as: uuid_t.self)) }
  }

  private static func bytes(_ parts: [String]) -> Data {
    var hash = SHA256()
    for part in parts {
      hash.update(data: Data(part.utf8))
      hash.update(data: Data([0]))
    }
    return Data(hash.finalize()).prefix(16)
  }
}
