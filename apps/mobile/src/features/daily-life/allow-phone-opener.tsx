import { File, Paths } from "expo-file-system";
import { router, usePathname } from "expo-router";
import { useEffect } from "react";
import { whenUnlocked } from "@/features/app-lock/model/app-lock";
import { supportLog, supportLogValue } from "@/features/support/model/support-log";
import { useAppLoadingOverlay } from "@/shared/components/app-loading-overlay";
import { ownBuild } from "@/shared/lib/own-build";
import { dailyLife } from "../../../modules/daily-life";
import { unaskedSources } from "./model/phone-permissions";
import { usePhoneStatus } from "./model/phone-status";

const SHOWN_FILE = "allow-iphone-shown";
const HOME_SETTLES_MS = 1500;

export function AllowPhoneOpener() {
  return ownBuild && dailyLife.supported ? <Opener /> : null;
}

function openOnce(): void {
  try {
    const shown = new File(Paths.document, SHOWN_FILE);
    if (shown.exists) return;
    shown.create();
    router.push("/allow-iphone");
  } catch (error) {
    supportLog.add("warn", "app", `Permissions of the iPhone not shown: ${supportLogValue(error)}`);
  }
}

function Opener() {
  const status = usePhoneStatus();
  const { isLoaderPresent } = useAppLoadingOverlay();
  const atHome = usePathname() === "/connected" && !isLoaderPresent;
  const ready = atHome && status !== null && unaskedSources(status).length > 0;
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => whenUnlocked(openOnce), HOME_SETTLES_MS);
    return () => clearTimeout(timer);
  }, [ready]);
  return null;
}
