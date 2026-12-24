import type { DailyActivity } from "@openbot/contracts/daily-life";
import { DAILY_ACTIVITY_STATE_TEXT, dailyActivityText } from "@openbot/i18n/mobile";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { Typography } from "heroui-native";
import { useQueryScope } from "@/features/auth/context/mobile-session-context";
import { SettingsContent, SettingsRow, SettingsSection } from "@/features/settings/components/settings-content";
import {
  useMobileWorkspaceActions,
  useMobileWorkspaceSelector,
} from "@/features/workspace/context/mobile-workspace-context";
import { queryKeys } from "@/features/workspace/model/query-keys";
import { LoadFailedView } from "@/shared/components/states/state-views";
import { useText } from "@/shared/lib/text";
import { DailyNoteRow } from "../components/daily-rows";
import { dailyTimeText } from "../model/daily-time";

export function DailyLifeActivityScreen() {
  const text = useText();
  const { t } = text;
  const { serverId } = useLocalSearchParams<{ serverId: string }>();
  const scope = useQueryScope();
  const workspace = useMobileWorkspaceActions();
  const agents = useMobileWorkspaceSelector((current) => current.agents);
  const activity = useQuery({
    queryKey: queryKeys.dailyActivity(scope, serverId),
    queryFn: () => workspace.dailyLife(serverId, (calls) => calls.listActivity()),
    retry: false,
  });
  const who = (agentId: string | null) =>
    agentId === null
      ? t("mobile.dailyLife.activity.you")
      : (agents.find((agent) => agent.serverId === serverId && agent.id === agentId)?.name ??
        t("mobile.dailyLife.activity.gone"));
  const what = ({ kind, subject }: DailyActivity) => {
    const action = dailyActivityText(t, kind);
    return subject ? t("mobile.dailyLife.activity.subject", { action, subject }) : action;
  };
  const result = ({ state, reason }: DailyActivity) => {
    const shown = t(DAILY_ACTIVITY_STATE_TEXT[state]);
    return reason ? t("mobile.dailyLife.activity.withReason", { state: shown, reason }) : shown;
  };
  return (
    <SettingsContent>
      {activity.isError ? (
        <LoadFailedView
          title={t("mobile.dailyLife.activity.failed")}
          error={activity.error}
          retrying={activity.isFetching}
          onRetry={() => void activity.refetch()}
        />
      ) : (
        <SettingsSection>
          {activity.data?.length ? null : (
            <DailyNoteRow>{t(activity.isPending ? "common.loading" : "mobile.dailyLife.activity.none")}</DailyNoteRow>
          )}
          {activity.data?.map((entry) => (
            <SettingsRow
              key={entry.id}
              supportingText={[who(entry.agentId), result(entry), dailyTimeText(entry.createdAt, text)].join(" · ")}
            >
              <Typography.Paragraph>{what(entry)}</Typography.Paragraph>
            </SettingsRow>
          ))}
        </SettingsSection>
      )}
    </SettingsContent>
  );
}
