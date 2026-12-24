import { DAILY_SKIP_REASONS, type DailyFiring, type DailySkipReason } from "@openbot/contracts/daily-life";
import { isDynamicRecord, isOneOf, isString } from "@openbot/contracts/runtime-values";
import type { MobileTextKey } from "@openbot/i18n/mobile";
import { useQuery } from "@tanstack/react-query";
import { Typography } from "heroui-native";
import { useQueryScope } from "@/features/auth/context/mobile-session-context";
import { SettingsRow, SettingsSection } from "@/features/settings/components/settings-content";
import { useMobileWorkspaceActions } from "@/features/workspace/context/mobile-workspace-context";
import { queryKeys } from "@/features/workspace/model/query-keys";
import { RetryLine } from "@/shared/components/states/state-views";
import { useText } from "@/shared/lib/text";
import { dailyTimeText } from "../model/daily-time";
import { DailyNoteRow } from "./daily-rows";

const SKIP_TEXT = {
  late: "mobile.dailyLife.skip.late",
  again: "mobile.dailyLife.skip.again",
  condition: "mobile.dailyLife.skip.condition",
  unknown: "mobile.dailyLife.skip.unknown",
  exception: "mobile.dailyLife.skip.exception",
  access: "mobile.dailyLife.skip.access",
  readers: "mobile.dailyLife.skip.readers",
  answered: "mobile.dailyLife.skip.answered",
  noPhone: "mobile.dailyLife.skip.noPhone",
  noMessage: "mobile.dailyLife.skip.noMessage",
  noAlarm: "mobile.dailyLife.skip.noAlarm",
  noAppointment: "mobile.dailyLife.skip.noAppointment",
  alarmPast: "mobile.dailyLife.skip.alarmPast",
  agentAway: "mobile.dailyLife.skip.agentAway",
} as const satisfies Record<DailySkipReason, MobileTextKey>;

function subjectOf(facts: string): string | null {
  try {
    const value = JSON.parse(facts);
    if (!isDynamicRecord(value)) return null;
    return [value.subject, value.place].filter(isString).join(" · ") || null;
  } catch {
    return null;
  }
}

export function FiringHistory({
  serverId,
  agentId,
  routineId,
}: {
  serverId: string;
  agentId: string;
  routineId: string;
}) {
  const text = useText();
  const { t } = text;
  const scope = useQueryScope();
  const workspace = useMobileWorkspaceActions();
  const history = useQuery({
    queryKey: queryKeys.dailyRoutineFirings(scope, serverId, agentId, routineId),
    queryFn: () => workspace.dailyLife(serverId, (calls) => calls.listFirings({ id: routineId })),
    retry: false,
  });
  const outcome = ({ outcome, reason }: DailyFiring) => {
    if (outcome === "run") return t("mobile.dailyLife.firing.run");
    if (outcome === "action") return t("mobile.dailyLife.firing.action");
    if (reason === null) return t("mobile.dailyLife.firing.skipped");
    const why = isOneOf(DAILY_SKIP_REASONS, reason) ? t(SKIP_TEXT[reason]) : reason;
    return t("mobile.dailyLife.firing.skippedBecause", { reason: why });
  };
  return (
    <SettingsSection title={t("mobile.dailyLife.firing.title")}>
      {history.isError ? (
        <SettingsRow>
          <RetryLine
            message={t("mobile.dailyLife.firing.loadFailed")}
            retrying={history.isFetching}
            onRetry={() => void history.refetch()}
          />
        </SettingsRow>
      ) : history.data?.length ? (
        history.data.map((firing) => (
          <SettingsRow
            key={`${firing.at}:${firing.outcome}:${firing.facts}`}
            supportingText={[dailyTimeText(firing.at, text), subjectOf(firing.facts)].filter(Boolean).join(" · ")}
          >
            <Typography.Paragraph>{outcome(firing)}</Typography.Paragraph>
          </SettingsRow>
        ))
      ) : (
        <DailyNoteRow>{t(history.isPending ? "common.loading" : "mobile.dailyLife.firing.empty")}</DailyNoteRow>
      )}
    </SettingsSection>
  );
}
