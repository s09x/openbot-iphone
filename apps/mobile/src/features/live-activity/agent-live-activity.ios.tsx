import { requireOptionalNativeModule } from "expo";
import { reachesExtensions } from "@/shared/lib/app-group";
import type { AgentLiveActivityLoader } from "./agent-live-activity.types";

export const agentLiveActivity: AgentLiveActivityLoader = () => {
  if (!reachesExtensions || !requireOptionalNativeModule("ExpoWidgets")) return null;
  const widgets: typeof import("./agent-live-activity-widgets.ios") = require("./agent-live-activity-widgets.ios");
  return widgets.agentLiveActivity();
};
