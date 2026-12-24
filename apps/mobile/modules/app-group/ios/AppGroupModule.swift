import ExpoModulesCore

public class AppGroupModule: Module {
  public func definition() -> ModuleDefinition {
    Name("OpenBotAppGroup")

    Constant("container") { () -> String? in
      AppGroup.container?.absoluteString
    }

    Constant("reachesExtensions") { () -> Bool in
      AppGroup.identifier != nil
    }

    Constant("signatureExpires") { () -> Double? in
      SigningProfile.current?.expires.map { $0.timeIntervalSince1970 * 1_000 }
    }
  }
}
