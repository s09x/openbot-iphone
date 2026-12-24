import type { DailyAlarm, DailyLifeState } from "@openbot/contracts/daily-life";
import { Typography } from "heroui-native";
import { SettingsRow, SettingsSection } from "@/features/settings/components/settings-content";
import { showConfirmSheet } from "@/shared/lib/state-feedback";
import { useText } from "@/shared/lib/text";
import { dailyLife } from "../../../../modules/daily-life";
import { dailyTimeText } from "../model/daily-time";
import { contactServer, type DailyLifeStatus } from "../model/phone-status";
import { useDailyLifeChange, useDailyLifeServers } from "../model/use-daily-life";

function alarmsOf(state: DailyLifeState | null, status: DailyLifeStatus | null): DailyAlarm[] {
  const listed = state?.alarms ?? [];
  if (!status) return listed;
  const removing = new Set(listed.filter((alarm) => alarm.removing).map(({ id }) => id));
  const onPhone = status.alarms.map((alarm) => ({ ...alarm, onPhone: true, removing: removing.has(alarm.id) }));
  const waiting = listed.filter((alarm) => !alarm.onPhone && !onPhone.some(({ id }) => id === alarm.id));
  return [...onPhone, ...waiting];
}

export function DailyAlarmsSection({
  serverId,
  state,
  status,
}: {
  serverId: string;
  state: DailyLifeState | null;
  status: DailyLifeStatus | null;
}) {
  const text = useText();
  const { t } = text;
  const { pending, failure, run, apply } = useDailyLifeChange(serverId);
  const online = useDailyLifeServers().some((server) => server.id === serverId && server.online);
  const alarms = alarmsOf(state, status).sort((left, right) => left.at.localeCompare(right.at));
  if (alarms.length === 0) return null;
  const remove = ({ id, onPhone }: DailyAlarm) =>
    run(async () => {
      if (!status || !onPhone) {
        await apply((calls) => calls.removeAlarm({ id }));
        return;
      }
      await dailyLife.removeAlarm(id);
      await contactServer();
      if (online) await apply((calls) => calls.read());
    });
  const confirmRemoval = (alarm: DailyAlarm) =>
    showConfirmSheet(t("mobile.dailyLife.alarms.deleteTitle", { time: dailyTimeText(alarm.at, text) }), undefined, [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("common.delete"), style: "destructive", onPress: () => void remove(alarm) },
    ]);
  return (
    <SettingsSection
      title={t("mobile.dailyLife.alarms.title")}
      footer={t("mobile.dailyLife.alarms.note")}
      failure={failure}
    >
      {alarms.map((alarm) => (
        <SettingsRow
          key={alarm.id}
          disclosure={false}
          disabled={pending}
          supportingText={
            alarm.removing ? t("common.removing") : alarm.onPhone ? undefined : t("mobile.dailyLife.alarms.waiting")
          }
          value={dailyTimeText(alarm.at, text)}
          onPress={alarm.removing ? undefined : () => confirmRemoval(alarm)}
        >
          <Typography.Paragraph>{alarm.label || t("mobile.dailyLife.text.alarm")}</Typography.Paragraph>
        </SettingsRow>
      ))}
    </SettingsSection>
  );
}
