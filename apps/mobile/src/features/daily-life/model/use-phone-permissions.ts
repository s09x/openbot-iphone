import type { DailySource } from "@openbot/contracts/daily-life";
import { useEffect } from "react";
import { create } from "zustand";
import { supportLog, supportLogValue } from "@/features/support/model/support-log";
import { useAppForeground } from "@/shared/lib/use-app-foreground";
import { dailyLife } from "../../../../modules/daily-life";
import { askEach, unaskedSources } from "./phone-permissions";
import { readPhoneStatus, usePhoneStatus } from "./phone-status";

const useAsking = create<{ asking: boolean; unanswered: readonly DailySource[] }>(() => ({
  asking: false,
  unanswered: [],
}));

function logFailure(what: string, error: unknown): void {
  supportLog.add("warn", "app", `${what}: ${supportLogValue(error)}`);
}

async function allowAll(): Promise<void> {
  if (useAsking.getState().asking) return;
  useAsking.setState({ asking: true, unanswered: [] });
  const health = { read: dailyLife.healthTypes, write: dailyLife.healthTypes };
  try {
    await askEach(
      unaskedSources(await readPhoneStatus()),
      (source) => dailyLife.requestPermission(source, health),
      (source, error) => logFailure(`Permission for ${source} not asked`, error),
    );
    useAsking.setState({ unanswered: unaskedSources(await readPhoneStatus()) });
  } catch (error) {
    logFailure("Permissions not read", error);
  } finally {
    useAsking.setState({ asking: false });
  }
}

export function usePhonePermissions() {
  const status = usePhoneStatus();
  const foreground = useAppForeground();
  const { asking, unanswered } = useAsking();
  useEffect(() => {
    if (foreground) readPhoneStatus().catch((error: unknown) => logFailure("Permissions not read", error));
  }, [foreground]);
  return { status, asking, unanswered, canAsk: status !== null && unaskedSources(status).length > 0, allowAll };
}
