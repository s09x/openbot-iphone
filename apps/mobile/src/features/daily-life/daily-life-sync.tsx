import { useEffect } from "react";
import { supportLog, supportLogValue } from "@/features/support/model/support-log";
import { useMobileWorkspaceActions } from "@/features/workspace/context/mobile-workspace-context";
import { useText } from "@/shared/lib/text";
import { useAppForeground } from "@/shared/lib/use-app-foreground";
import { dailyLife } from "../../../modules/daily-life";
import { followServer, leaveOtherAccount } from "./model/pair-phone";
import { givePhoneTexts, knownServerId, usePhoneStatus } from "./model/phone-status";
import { useCachedDailyLife, useDailyAccount, useDailyLifeServers } from "./model/use-daily-life";

export function DailyLifeSync() {
  return dailyLife.supported ? <PhoneSync /> : null;
}

function PhoneSync() {
  const { t } = useText();
  const workspace = useMobileWorkspaceActions();
  const foreground = useAppForeground();
  const status = usePhoneStatus();
  const account = useDailyAccount();
  const serverId = status && knownServerId(status);
  const online = useDailyLifeServers().some((server) => server.id === serverId && server.online);
  const seen = useCachedDailyLife(serverId ?? "");
  const settled =
    status?.serverId != null &&
    seen?.phone?.id === status.deviceId &&
    seen.phone?.connected === true &&
    seen.address === status.address;

  useEffect(() => {
    givePhoneTexts({
      reply: t("mobile.dailyLife.text.reply"),
      replyPlaceholder: t("mobile.dailyLife.text.replyPlaceholder"),
      alarm: t("mobile.dailyLife.text.alarm"),
      alarmsRemoved: t("mobile.dailyLife.text.alarmsRemoved", { times: "{times}" }),
    });
  }, [t]);

  useEffect(() => {
    if (!foreground || !serverId || settled) return;
    leaveOtherAccount(account)
      .then((left) => (left || !online ? undefined : followServer(workspace, account)))
      .catch((error: unknown) => supportLog.add("warn", "app", `Daily life not connected: ${supportLogValue(error)}`));
  }, [foreground, online, serverId, account, workspace, settled]);

  return null;
}
