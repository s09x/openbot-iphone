import { requireOptionalNativeModule } from "expo";
import { reachesExtensions } from "@/shared/lib/app-group";
import type { WidgetKit, WidgetKitLoader } from "./widget-kit.types";

let loaded: WidgetKit | null | undefined;

export const widgetKit: WidgetKitLoader = () => {
  if (loaded !== undefined) return loaded;
  if (!reachesExtensions || !requireOptionalNativeModule("ExpoWidgets")) {
    loaded = null;
    return loaded;
  }
  const layouts: typeof import("./widget-layouts.ios") = require("./widget-layouts.ios");
  loaded = layouts.nativeWidgets;
  return loaded;
};
