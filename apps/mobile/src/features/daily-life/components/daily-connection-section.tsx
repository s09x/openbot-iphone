import type { DailyLifeState, DailyPhone } from "@openbot/contracts/daily-life";
import type { MobileTextKey } from "@openbot/i18n/mobile";
import { Typography } from "heroui-native";
import { SettingsRow, SettingsSection } from "@/features/settings/components/settings-content";
import { showConfirmSheet } from "@/shared/lib/state-feedback";
import { type MobileText, useText } from "@/shared/lib/text";
import { dailyLife } from "../../../../modules/daily-life";
import { dailyTimeText } from "../model/daily-time";
import { type DailyLifeStatus, readPhoneStatus } from "../model/phone-status";
import type { DailyLifeServer } from "../model/use-daily-life";
import { isThisPhone, usePhoneConnection } from "../model/use-phone-connection";
import { DailyActionRow, DailyNoteRow } from "./daily-rows";

const FAILURE_TEXT = {
  noAddress: "mobile.dailyLife.phone.failure.noAddress",
  offline: "mobile.dailyLife.phone.failure.offline",
  clock: "mobile.dailyLife.phone.failure.clock",
  refused: "mobile.dailyLife.phone.failure.refused",
  server: "mobile.dailyLife.phone.failure.server",
} as const satisfies Record<NonNullable<DailyLifeStatus["failure"]>, MobileTextKey>;

type Ended = NonNullable<DailyLifeStatus["ended"]>;

const ENDED_TEXT: Partial<Record<Ended["reason"], MobileTextKey>> = {
  signedOut: "mobile.dailyLife.ended.signedOut",
  sessionExpired: "mobile.dailyLife.ended.sessionExpired",
  serverRemoved: "mobile.dailyLife.ended.serverRemoved",
  removedByServer: "mobile.dailyLife.ended.removedByServer",
};

function confirmDisconnect({ t }: Pick<MobileText, "t">, title: string, disconnect: () => Promise<boolean>): void {
  showConfirmSheet(title, t("mobile.dailyLife.phone.disconnectBody"), [
    { text: t("common.cancel"), style: "cancel" },
    { text: t("mobile.dailyLife.phone.disconnect"), style: "destructive", onPress: () => void disconnect() },
  ]);
}

export function DailyEndedSection({ ended }: { ended: Ended }) {
  const text = useText();
  const { t } = text;
  const connection = usePhoneConnection(ended.serverId ?? "");
  const reason = ENDED_TEXT[ended.reason];
  if (!reason) return null;
  const alarms = ended.alarms.map(({ at, label }) => `${dailyTimeText(at, text)} ${label}`.trim());
  return (
    <SettingsSection title={t("mobile.dailyLife.ended.title")} failure={connection.failure}>
      <SettingsRow supportingText={dailyTimeText(ended.at, text)}>
        <Typography.Paragraph>{t(reason)}</Typography.Paragraph>
      </SettingsRow>
      {alarms.length > 0 ? (
        <SettingsRow supportingText={alarms.join("\n")}>
          <Typography.Paragraph>{t("mobile.dailyLife.ended.alarms")}</Typography.Paragraph>
        </SettingsRow>
      ) : null}
      {ended.reason === "sessionExpired" ? (
        <DailyActionRow
          danger
          label={t("mobile.dailyLife.phone.disconnect")}
          disabled={connection.pending}
          onPress={() => confirmDisconnect(text, t("mobile.dailyLife.phone.disconnectTitle"), connection.disconnect)}
        />
      ) : (
        <DailyActionRow label={t("common.close")} onPress={() => void dailyLife.forgetEnd().then(readPhoneStatus)} />
      )}
    </SettingsSection>
  );
}

export function DailyConnectSection({
  server,
  otherPhone,
}: {
  server: DailyLifeServer;
  otherPhone: DailyPhone | null;
}) {
  const { t } = useText();
  const connection = usePhoneConnection(server.id);
  return (
    <SettingsSection
      title={t("mobile.dailyLife.phone.title")}
      failure={connection.failure}
      footer={
        otherPhone ? t("mobile.dailyLife.phone.other", { name: otherPhone.name }) : t("mobile.dailyLife.phone.about")
      }
    >
      <DailyActionRow
        label={connection.pending ? t("common.connecting") : t("mobile.dailyLife.phone.connect", { name: server.name })}
        disabled={!server.online || connection.pending}
        onPress={() =>
          showConfirmSheet(
            t("mobile.dailyLife.phone.connectTitle", { name: server.name }),
            t("mobile.dailyLife.phone.connectBody"),
            [
              { text: t("common.cancel"), style: "cancel" },
              { text: t("mobile.dailyLife.phone.connectAction"), onPress: () => void connection.connect() },
            ],
          )
        }
      />
    </SettingsSection>
  );
}

export function DailyConnectedSection({
  serverId,
  serverName,
  status,
}: {
  serverId: string;
  serverName: string | undefined;
  status: DailyLifeStatus;
}) {
  const text = useText();
  const { t } = text;
  const connection = usePhoneConnection(serverId);
  const name = serverName ?? t("mobile.dailyLife.phone.unknownServer");
  return (
    <SettingsSection
      title={t("mobile.dailyLife.phone.title")}
      failure={connection.failure}
      footer={
        status.waitingEvents > 0 ? t("mobile.dailyLife.phone.waiting", { count: status.waitingEvents }) : undefined
      }
    >
      <SettingsRow
        supportingText={
          status.lastContactAt === null
            ? t("mobile.dailyLife.phone.neverContact")
            : t("mobile.dailyLife.phone.contact", { when: dailyTimeText(status.lastContactAt, text) })
        }
      >
        <Typography.Paragraph>{t("mobile.dailyLife.phone.connected", { name })}</Typography.Paragraph>
      </SettingsRow>
      {status.failure ? <DailyNoteRow>{t(FAILURE_TEXT[status.failure])}</DailyNoteRow> : null}
      <DailyActionRow
        danger
        label={t("mobile.dailyLife.phone.disconnect")}
        disabled={connection.pending}
        onPress={() => confirmDisconnect(text, t("mobile.dailyLife.phone.disconnectTitle"), connection.disconnect)}
      />
    </SettingsSection>
  );
}

export function DailyOtherPhoneSection({
  serverId,
  state,
  status,
}: {
  serverId: string;
  state: DailyLifeState;
  status: DailyLifeStatus | null;
}) {
  const text = useText();
  const { t } = text;
  const connection = usePhoneConnection(serverId);
  const { phone } = state;
  if (!phone || isThisPhone(state, status, serverId)) return null;
  return (
    <SettingsSection failure={connection.failure}>
      <SettingsRow
        supportingText={
          !phone.connected
            ? t("mobile.dailyLife.phone.resting")
            : phone.lastContactAt === null
              ? t("mobile.dailyLife.phone.neverContact")
              : t("mobile.dailyLife.phone.contact", { when: dailyTimeText(phone.lastContactAt, text) })
        }
      >
        <Typography.Paragraph>{phone.name}</Typography.Paragraph>
      </SettingsRow>
      <DailyActionRow
        danger
        label={t("mobile.dailyLife.phone.disconnect")}
        disabled={connection.pending}
        onPress={() =>
          confirmDisconnect(text, t("mobile.dailyLife.phone.disconnectOtherTitle", { name: phone.name }), () =>
            connection.disconnectOther(phone.id),
          )
        }
      />
    </SettingsSection>
  );
}
