import CryptoKit
import Foundation
import Security

enum SigningKey {
  case enclave(SecureEnclave.P256.Signing.PrivateKey)
  case software(P256.Signing.PrivateKey)

  static func create() throws -> SigningKey {
    guard
      SecureEnclave.isAvailable,
      let access = SecAccessControlCreateWithFlags(
        nil, kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly, .privateKeyUsage, nil)
    else { return .software(P256.Signing.PrivateKey()) }
    return .enclave(try SecureEnclave.P256.Signing.PrivateKey(accessControl: access))
  }

  init?(stored: Data) {
    guard let kind = stored.first else { return nil }
    let data = Data(stored.dropFirst())
    if kind == 1, let key = try? SecureEnclave.P256.Signing.PrivateKey(dataRepresentation: data) {
      self = .enclave(key)
    } else if kind == 0, let key = try? P256.Signing.PrivateKey(rawRepresentation: data) {
      self = .software(key)
    } else {
      return nil
    }
  }

  var stored: Data {
    switch self {
    case .enclave(let key): return Data([1]) + key.dataRepresentation
    case .software(let key): return Data([0]) + key.rawRepresentation
    }
  }

  var publicKey: String {
    switch self {
    case .enclave(let key): return Base64URL.encode(key.publicKey.x963Representation)
    case .software(let key): return Base64URL.encode(key.publicKey.x963Representation)
    }
  }

  func proof(_ text: String) throws -> String {
    let data = Data(text.utf8)
    switch self {
    case .enclave(let key): return Base64URL.encode(try key.signature(for: data).rawRepresentation)
    case .software(let key): return Base64URL.encode(try key.signature(for: data).rawRepresentation)
    }
  }
}
