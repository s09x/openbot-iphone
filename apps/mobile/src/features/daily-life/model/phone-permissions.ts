import type { DailyPermission, DailySource } from "@openbot/contracts/daily-life";

interface Permissions {
  systemPermissions: readonly { source: DailySource; permission: DailyPermission }[];
  alwaysLocation: DailyPermission;
}

export function unaskedSources({ systemPermissions, alwaysLocation }: Permissions): DailySource[] {
  return systemPermissions
    .filter(
      ({ source, permission }) =>
        permission === "notAsked" ||
        (source === "location" && permission === "limited" && alwaysLocation === "notAsked"),
    )
    .map(({ source }) => source);
}

export async function askEach(
  sources: readonly DailySource[],
  ask: (source: DailySource) => Promise<unknown>,
  onFailure: (source: DailySource, error: unknown) => void,
): Promise<void> {
  for (const source of sources) {
    try {
      await ask(source);
    } catch (error) {
      onFailure(source, error);
    }
  }
}
