import { isDynamicRecord, isString } from "@openbot/contracts/runtime-values";
import * as SecureStore from "expo-secure-store";

const KEY = "openbot.mobile.dailyLife.pairing.v1";

export interface PairRecord {
  account: string;
  deviceId: string;
}

export async function readPairRecord(): Promise<PairRecord | null> {
  const stored = await SecureStore.getItemAsync(KEY);
  if (stored === null) return null;
  const value = JSON.parse(stored);
  if (!isDynamicRecord(value) || !isString(value.account) || !isString(value.deviceId)) return null;
  return { account: value.account, deviceId: value.deviceId };
}

export async function writePairRecord({ account, deviceId }: PairRecord): Promise<void> {
  await SecureStore.setItemAsync(KEY, JSON.stringify({ account, deviceId }));
}

export async function deletePairRecord(): Promise<void> {
  await SecureStore.deleteItemAsync(KEY);
}
