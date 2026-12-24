import Foundation

@objc(OpenBotAppGroup)
public final class AppGroup: NSObject {
  private static let releaseGroup = "group.run.openbot.mobile"
  private static let privateStorageKey = "OpenBotPrivateStorage"

  @objc public static let identifier: String? = {
    if Bundle.main.object(forInfoDictionaryKey: privateStorageKey) as? Bool == true { return nil }
    if folder(of: releaseGroup) != nil { return releaseGroup }
    return SigningProfile.current?.groups.first { folder(of: $0) != nil }
  }()

  public static let container: URL? = identifier.flatMap(folder) ?? privateFolder()

  private static func folder(of group: String) -> URL? {
    FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group)
  }

  private static func privateFolder() -> URL? {
    guard !SigningProfile.isExtension else { return nil }
    let folder = URL.applicationSupportDirectory.appendingPathComponent("app-group", isDirectory: true)
    try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
    return folder
  }
}

struct SigningProfile {
  static let isExtension = Bundle.main.bundleURL.pathExtension == "appex"
  static let current: SigningProfile? = {
    let bundle = Bundle.main.bundleURL
    let app = bundle.deletingLastPathComponent().deletingLastPathComponent()
    let places = isExtension ? [app, bundle] : [bundle]
    return places.lazy.compactMap { SigningProfile(file: $0.appendingPathComponent("embedded.mobileprovision")) }.first
  }()

  let groups: [String]
  let expires: Date?

  private init?(file: URL) {
    guard let data = try? Data(contentsOf: file),
      let start = data.range(of: Data("<?xml".utf8))?.lowerBound,
      let end = data.range(of: Data("</plist>".utf8), in: start..<data.endIndex)?.upperBound,
      let values = try? PropertyListSerialization.propertyList(from: data[start..<end], format: nil) as? [String: Any]
    else { return nil }
    let entitlements = values["Entitlements"] as? [String: Any]
    groups = entitlements?["com.apple.security.application-groups"] as? [String] ?? []
    expires = values["ExpirationDate"] as? Date
  }
}
