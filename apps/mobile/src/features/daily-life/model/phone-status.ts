import { useEffect } from "react";
import { create } from "zustand";
import { supportLog, supportLogValue } from "@/features/support/model/support-log";
import { type DailyLifeEnd, type DailyLifeStatus, dailyLife } from "../../../../modules/daily-life";
import { deletePairRecord } from "./pair-record";

export type { DailyLifeEnd, DailyLifeStatus };

const useStatus = create<{ status: DailyLifeStatus | null }>(() => ({ status: null }));

export const usePairing = create<{ serverId: string | null }>(() => ({ serverId: null }));

let endedPairings = 0;

export const endedPairingCount = () => endedPairings;

export const givePhoneTexts = dailyLife.useTexts;

let listening = false;

function listen(): void {
  if (listening || !dailyLife.supported) return;
  listening = true;
  dailyLife.onChange((status) => useStatus.setState({ status }));
  void readPhoneStatus();
}

export async function readPhoneStatus(): Promise<DailyLifeStatus> {
  const status = await dailyLife.status();
  useStatus.setState({ status });
  return status;
}

export function usePhoneStatus(): DailyLifeStatus | null {
  useEffect(listen, []);
  return useStatus((state) => state.status);
}

export async function contactServer(): Promise<void> {
  try {
    useStatus.setState({ status: await dailyLife.exchange() });
  } catch (error) {
    supportLog.add("warn", "app", `Daily life contact failed: ${supportLogValue(error)}`);
  }
}

function restingServerId({ serverId, ended }: DailyLifeStatus): string | null {
  return serverId === null && ended?.reason === "sessionExpired" ? ended.serverId : null;
}

export function knownServerId(status: DailyLifeStatus): string | null {
  return status.serverId ?? restingServerId(status);
}

export async function endDailyLife(
  reason: DailyLifeEnd,
  concerns: (serverId: string) => boolean = () => true,
): Promise<void> {
  if (!dailyLife.supported) return;
  const pending = usePairing.getState().serverId;
  if (pending !== null && concerns(pending)) endedPairings += 1;
  try {
    const known = knownServerId(await dailyLife.status());
    if (known === null || !concerns(known)) return;
    await dailyLife.end(reason);
    if (reason !== "sessionExpired") await deletePairRecord();
    await readPhoneStatus();
  } catch (error) {
    supportLog.add("warn", "app", `Daily life data not removed: ${supportLogValue(error)}`);
  }
}

export async function connectedServerId(): Promise<string | null> {
  return dailyLife.supported ? knownServerId(await dailyLife.status()) : null;
}

export function endDailyLifeOf(serverId: string): void {
  void endDailyLife("serverRemoved", (connected) => connected === serverId);
}

export function retainDailyLifeServers(serverIds: readonly string[]): void {
  void endDailyLife("serverRemoved", (connected) => !serverIds.includes(connected));
}
