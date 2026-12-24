import { isDynamicRecord } from "@openbot/contracts/runtime-values";
import { type NativeModule, requireOptionalNativeModule } from "expo";
import { Directory, File } from "expo-file-system";

declare class AppGroupModule extends NativeModule {
  readonly container: string | null;
  readonly reachesExtensions: boolean;
  readonly signatureExpires: number | null;
}

const native = requireOptionalNativeModule<AppGroupModule>("OpenBotAppGroup");
const container = native?.container ?? null;

export const reachesExtensions = native?.reachesExtensions ?? false;
export const signatureExpires = native?.signatureExpires ?? null;

export function appGroupFile(name: string): File | null {
  return container ? new File(container, name) : null;
}

export function appGroupDirectory(name: string): Directory | null {
  return container ? new Directory(container, name) : null;
}

export function lockSharedFile(file: File | null): boolean {
  if (!file?.exists) return false;
  const value = JSON.parse(file.textSync());
  if (!isDynamicRecord(value) || value.locked === true) return false;
  file.writeSync(JSON.stringify({ ...value, locked: true }));
  return true;
}
