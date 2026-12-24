import * as Device from "expo-device";
import type { MobileWorkspaceActions } from "@/features/workspace/model/workspace-types";
import { dailyLife } from "../../../../modules/daily-life";
import { readPairRecord, writePairRecord } from "./pair-record";
import {
  contactServer,
  endDailyLife,
  endedPairingCount,
  knownServerId,
  readPhoneStatus,
  usePairing,
} from "./phone-status";

type Workspace = Pick<MobileWorkspaceActions, "dailyLife">;

function phoneName(): string {
  return Device.deviceName?.trim() || Device.modelName?.trim() || "iPhone";
}

export async function pairPhone(workspace: Workspace, serverId: string, account: string): Promise<void> {
  if (usePairing.getState().serverId !== null) return;
  usePairing.setState({ serverId });
  try {
    const ended = endedPairingCount();
    const deviceKey = await dailyLife.deviceKey();
    if (deviceKey === null) return;
    const paired = await workspace.dailyLife(serverId, (calls) =>
      calls.pair({ deviceKey, name: phoneName(), model: Device.modelId ?? "" }),
    );
    if (endedPairingCount() !== ended) return;
    await writePairRecord({ account, deviceId: paired.deviceId });
    await dailyLife.pair({ ...paired, serverId });
    await contactServer();
  } finally {
    usePairing.setState({ serverId: null });
  }
}

export async function leaveOtherAccount(account: string): Promise<boolean> {
  if (knownServerId(await readPhoneStatus()) === null) return true;
  const record = await readPairRecord();
  if (record?.account === account) return false;
  await endDailyLife("signedOut");
  return true;
}

export async function followServer(workspace: Workspace, account: string): Promise<void> {
  const status = await readPhoneStatus();
  const serverId = knownServerId(status);
  const record = await readPairRecord();
  if (serverId === null || record === null || usePairing.getState().serverId !== null) return;
  const { phone, address } = await workspace.dailyLife(serverId, (calls) => calls.read());
  if (phone?.id !== record.deviceId) return endDailyLife("removedByServer", (known) => known === serverId);
  if (status.serverId === null || !phone.connected) return pairPhone(workspace, serverId, account);
  if (address === status.address) return;
  await dailyLife.changeAddress(address);
  await contactServer();
}

export async function disconnectPhone(workspace: Workspace, serverId: string, online: boolean): Promise<void> {
  const record = await readPairRecord();
  await endDailyLife("disconnected", (known) => known === serverId);
  await dailyLife.forgetEnd();
  await readPhoneStatus();
  if (online && record) await disconnectDevice(workspace, serverId, record.deviceId);
}

export async function disconnectDevice(workspace: Workspace, serverId: string, deviceId: string): Promise<void> {
  const { phone } = await workspace.dailyLife(serverId, (calls) => calls.read());
  if (phone?.id === deviceId) await workspace.dailyLife(serverId, (calls) => calls.unpair());
}
