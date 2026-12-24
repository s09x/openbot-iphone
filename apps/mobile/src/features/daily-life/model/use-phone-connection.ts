import type { DailyLifeState, DailySource } from "@openbot/contracts/daily-life";
import { useMobileWorkspaceActions } from "@/features/workspace/context/mobile-workspace-context";
import { haptics } from "@/shared/lib/haptics";
import { type DailyLifeHealthAccess, dailyLife } from "../../../../modules/daily-life";
import { disconnectDevice, disconnectPhone, pairPhone } from "./pair-phone";
import { readPhoneStatus, usePairing } from "./phone-status";
import { useDailyAccount, useDailyLifeChange, useDailyLifeServers } from "./use-daily-life";

export function usePhoneConnection(serverId: string) {
  const workspace = useMobileWorkspaceActions();
  const account = useDailyAccount();
  const online = useDailyLifeServers().some((server) => server.id === serverId && server.online);
  const isPairing = usePairing((state) => state.serverId !== null);
  const { pending, failure, run, apply } = useDailyLifeChange(serverId);
  const refresh = async () => {
    if (online) await apply((calls) => calls.read());
  };

  return {
    pending: pending || isPairing,
    failure,
    connect: () =>
      run(async () => {
        await pairPhone(workspace, serverId, account);
        await refresh();
        void haptics.notification("success");
      }),
    disconnect: () =>
      run(async () => {
        await disconnectPhone(workspace, serverId, online);
        await refresh();
      }),
    disconnectOther: (deviceId: string) =>
      run(async () => {
        await disconnectDevice(workspace, serverId, deviceId);
        await refresh();
      }),
  };
}

export function isThisPhone(
  state: DailyLifeState,
  status: { serverId: string | null; deviceId: string | null } | null,
  serverId: string,
): boolean {
  return state.phone !== null && status?.serverId === serverId && status.deviceId === state.phone.id;
}

function healthAccessOf(state: DailyLifeState): DailyLifeHealthAccess {
  const writes = state.access.some(({ ability, level }) => ability === "health.write" && level !== "off");
  return { read: state.healthTypes, write: writes ? state.healthTypes : [] };
}

export async function askPermission(source: DailySource, state: DailyLifeState): Promise<void> {
  if (source === "health" && state.healthTypes.length === 0) return;
  await dailyLife.requestPermission(source, healthAccessOf(state));
  await readPhoneStatus();
}
