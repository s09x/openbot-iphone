import type { DailyLifeState } from "@openbot/contracts/daily-life";
import { Typography } from "heroui-native";
import type { ReactNode } from "react";
import { SettingsContent, SettingsSection } from "@/features/settings/components/settings-content";
import { LoadFailedView } from "@/shared/components/states/state-views";
import { useText } from "@/shared/lib/text";
import { useDailyLifeServers, useDailyLifeState } from "../model/use-daily-life";
import { DailyNoteRow } from "./daily-rows";

export function DailyServerContent({
  serverId,
  children,
}: {
  serverId: string;
  children: (state: DailyLifeState, online: boolean) => ReactNode;
}) {
  const { t } = useText();
  const { online, query, state } = useDailyLifeState(serverId);
  const isKnown = useDailyLifeServers().some(({ id }) => id === serverId);
  if (!isKnown)
    return (
      <SettingsContent>
        <SettingsSection>
          <DailyNoteRow>{t("mobile.dailyLife.gone")}</DailyNoteRow>
        </SettingsSection>
      </SettingsContent>
    );
  if (state) return children(state, online);
  return (
    <SettingsContent>
      {query.isError ? (
        <LoadFailedView
          title={t("mobile.dailyLife.loadFailed")}
          error={query.error}
          retrying={query.isFetching}
          onRetry={() => void query.refetch()}
        />
      ) : (
        <Typography.Paragraph className="px-4 text-grouped-secondary">
          {t(online ? "common.loading" : "mobile.dailyLife.offline")}
        </Typography.Paragraph>
      )}
    </SettingsContent>
  );
}
