import ExpoModulesCore
import Foundation

private let changeEvent = "onChange"

struct PairingRecord: Record {
  @Field var serverId: String = ""
  @Field var deviceId: String = ""
  @Field var hostId: String = ""
  @Field var hostKey: String = ""
  @Field var address: String?
}

struct HealthAccessRecord: Record {
  @Field var read: [String] = []
  @Field var write: [String] = []
}

struct TextsRecord: Record {
  @Field var reply: String = ""
  @Field var replyPlaceholder: String = ""
  @Field var alarm: String = ""
  @Field var alarmsRemoved: String = ""
}

final class DailyLifeValueException: GenericException<String>, @unchecked Sendable {
  override var reason: String { "Daily life does not know the value \(param)" }
}

public class DailyLifeModule: Module {
  public func definition() -> ModuleDefinition {
    Name("OpenBotDailyLife")

    Constant("healthTypes") { HealthSamples.names }

    Events(changeEvent)

    OnStartObserving {
      Task { @MainActor in
        DailyLife.shared.onChange = { [weak self] in self?.sendStatus() }
      }
    }

    OnStopObserving {
      Task { @MainActor in DailyLife.shared.onChange = nil }
    }

    AsyncFunction("status") { () async -> [String: Any?] in
      StatusRecord.make(await DailyLife.shared.status())
    }

    AsyncFunction("deviceKey") { () async throws -> String in
      try await DailyLife.shared.deviceKey()
    }

    AsyncFunction("pair") { (record: PairingRecord) async throws in
      try await DailyLife.shared.pair(
        Pairing(
          serverId: record.serverId, deviceId: record.deviceId, hostId: record.hostId, hostKey: record.hostKey,
          address: record.address))
    }

    AsyncFunction("changeAddress") { (address: String?) async throws in
      try await DailyLife.shared.changeAddress(address)
    }

    AsyncFunction("exchange") { () async -> [String: Any?] in
      await DailyLife.shared.contact()
      return StatusRecord.make(await DailyLife.shared.status())
    }

    AsyncFunction("requestPermission") { (name: String, health: HealthAccessRecord) async throws -> String in
      guard let source = DailySource(rawValue: name) else { throw DailyLifeValueException(name) }
      let access = HealthAccess(read: health.read, write: health.write)
      return await DailyLife.shared.requestPermission(source, access).rawValue
    }

    AsyncFunction("removeAlarm") { (id: String) async throws in
      try await DailyLife.shared.removeAlarm(id)
    }

    AsyncFunction("end") { (name: String) async throws -> [[String: Any]] in
      guard let reason = LifeEnd(rawValue: name) else { throw DailyLifeValueException(name) }
      return await DailyLife.shared.end(reason).map(StatusRecord.alarm)
    }

    AsyncFunction("forgetEnd") { () async in
      await DailyLife.shared.forgetEnd()
    }

    Function("useTexts") { (texts: TextsRecord) in
      let texts = PhoneTexts(
        reply: texts.reply, replyPlaceholder: texts.replyPlaceholder, alarm: texts.alarm,
        alarmsRemoved: texts.alarmsRemoved)
      Task { @MainActor in DailyLife.shared.use(texts) }
    }
  }

  private func sendStatus() {
    Task { sendEvent(changeEvent, StatusRecord.make(await DailyLife.shared.status())) }
  }
}

enum StatusRecord {
  static func make(_ status: DailyLifeStatus) -> [String: Any?] {
    let permissions = Dictionary(uniqueKeysWithValues: status.permissions.map { ($0.source, $0.permission) })
    return [
      "supported": true,
      "serverId": status.pairing?.serverId,
      "deviceId": status.pairing?.deviceId,
      "address": status.pairing?.address,
      "lastContactAt": status.lastContactAt.map(Instant.text),
      "failure": status.failure?.rawValue,
      "waitingEvents": status.waitingEvents,
      "sources": DailySource.allCases.map { source -> [String: Any?] in
        [
          "source": source.rawValue,
          "on": status.settings?.has(source) ?? false,
          "permission": (permissions[source] ?? .notAsked).rawValue,
          "lastValueAt": status.lastValues[source].map(Instant.text),
        ]
      },
      "systemPermissions": status.systemPermissions.map {
        ["source": $0.source.rawValue, "permission": $0.permission.rawValue]
      },
      "alwaysLocation": status.alwaysLocation.rawValue,
      "approximateLocation": status.approximateLocation,
      "backgroundRefreshOff": status.backgroundRefreshOff,
      "alarms": status.alarms.map(alarm),
      "ended": status.ended.map { ended -> [String: Any] in
        [
          "at": Instant.text(ended.at), "reason": ended.reason.rawValue, "serverId": ended.serverId ?? NSNull(),
          "alarms": ended.alarms.map(alarm),
        ]
      },
    ]
  }

  static func alarm(_ alarm: AlarmData) -> [String: Any] {
    ["id": alarm.id, "at": Instant.text(alarm.at), "label": alarm.label]
  }
}
