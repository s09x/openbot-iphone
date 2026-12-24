import CryptoKit
import Foundation
import Security

struct KeyVaultError: Error {
  let status: OSStatus
}

struct KeyVault {
  let service: String
  let sealFile: URL

  func load() -> SigningKey? {
    var found: CFTypeRef?
    let query = item.merging([kSecReturnData: true]) { $1 }
    guard
      SecItemCopyMatching(query as CFDictionary, &found) == errSecSuccess, let sealed = found as? Data,
      let secret = try? Data(contentsOf: sealFile), let box = try? AES.GCM.SealedBox(combined: sealed),
      let stored = try? AES.GCM.open(box, using: SymmetricKey(data: secret))
    else { return nil }
    return SigningKey(stored: stored)
  }

  func create() throws -> SigningKey {
    delete()
    let key = try SigningKey.create()
    let secret = SymmetricKey(size: .bits256)
    try secret.withUnsafeBytes { Data($0) }
      .write(to: sealFile, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
    let sealed = try AES.GCM.seal(key.stored, using: secret).combined ?? Data()
    let status = SecItemAdd(
      item.merging([
        kSecAttrAccessible: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly, kSecValueData: sealed,
      ]) { $1 } as CFDictionary, nil)
    guard status == errSecSuccess else { throw KeyVaultError(status: status) }
    return key
  }

  func delete() {
    SecItemDelete(item as CFDictionary)
    try? FileManager.default.removeItem(at: sealFile)
  }

  private var item: [CFString: Any] {
    [kSecClass: kSecClassGenericPassword, kSecAttrService: service, kSecAttrAccount: "signing"]
  }
}
