import CryptoKit
import Foundation
import Security

enum SigningProbe {
  private static let service = "run.openbot.probe.enclave"

  static func readProfile() {
    guard let profile = Profile.current else {
      Results.shared.set(.profile, .failed, "embedded.mobileprovision is missing")
      Results.shared.set(.groups, .failed, "profile is missing")
      return
    }
    Results.shared.set(.profile, .passed, "\(profile.daysLeft) days left, same identifier \(profile.matchesBundle)")
    let usable = profile.groups.filter {
      FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: $0) != nil
    }
    Results.shared.set(
      .groups, usable.isEmpty ? .failed : .passed, "\(usable.count) of \(profile.groups.count) usable")
    EventLog.shared.add("profile-rights", profile.rights.sorted().joined(separator: ", "))
  }

  static func createKey() {
    do {
      guard SecureEnclave.isAvailable else {
        Results.shared.set(.enclave, .failed, "not available")
        return
      }
      if load() == nil {
        var failure: Unmanaged<CFError>?
        guard
          let access = SecAccessControlCreateWithFlags(
            nil, kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly, .privateKeyUsage, &failure)
        else {
          Results.shared.set(.enclave, .failed, "access control")
          return
        }
        let key = try SecureEnclave.P256.Signing.PrivateKey(accessControl: access)
        let status = save(key.dataRepresentation)
        Results.shared.set(.keychain, status == errSecSuccess ? .passed : .failed, "status \(status)")
      } else {
        Results.shared.set(.keychain, .passed, "kept from the last start")
      }
      sign(.enclave)
    } catch {
      Results.shared.set(.enclave, .failed, describe(error))
    }
  }

  static func sign(_ check: Check) {
    do {
      guard let data = load() else {
        Results.shared.set(check, .failed, "key not readable")
        return
      }
      let key = try SecureEnclave.P256.Signing.PrivateKey(dataRepresentation: data)
      let message = Data("probe".utf8)
      let valid = key.publicKey.isValidSignature(try key.signature(for: message), for: message)
      Results.shared.set(check, valid ? .passed : .failed)
    } catch {
      Results.shared.set(check, .failed, describe(error))
    }
  }

  private static func save(_ data: Data) -> OSStatus {
    let item: [CFString: Any] = [
      kSecClass: kSecClassGenericPassword,
      kSecAttrService: service,
      kSecAttrAccessible: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly,
      kSecValueData: data,
    ]
    return SecItemAdd(item as CFDictionary, nil)
  }

  private static func load() -> Data? {
    let query: [CFString: Any] = [
      kSecClass: kSecClassGenericPassword, kSecAttrService: service, kSecReturnData: true,
    ]
    var found: CFTypeRef?
    return SecItemCopyMatching(query as CFDictionary, &found) == errSecSuccess ? found as? Data : nil
  }
}

struct Profile {
  let groups: [String]
  let rights: [String]
  let daysLeft: Int
  let matchesBundle: Bool

  static var current: Profile? {
    guard
      let file = Bundle.main.url(forResource: "embedded", withExtension: "mobileprovision"),
      let data = try? Data(contentsOf: file),
      let start = data.range(of: Data("<?xml".utf8))?.lowerBound,
      let end = data.range(of: Data("</plist>".utf8))?.upperBound,
      let plist = try? PropertyListSerialization.propertyList(from: data[start..<end], format: nil) as? [String: Any],
      let entitlements = plist["Entitlements"] as? [String: Any]
    else { return nil }
    let identifier = (entitlements["application-identifier"] as? String ?? "").drop { $0 != "." }.dropFirst()
    let expiry = plist["ExpirationDate"] as? Date ?? Date()
    return Profile(
      groups: entitlements["com.apple.security.application-groups"] as? [String] ?? [],
      rights: Array(entitlements.keys),
      daysLeft: Int(expiry.timeIntervalSinceNow / 86_400),
      matchesBundle: identifier == Bundle.main.bundleIdentifier ?? "")
  }
}
