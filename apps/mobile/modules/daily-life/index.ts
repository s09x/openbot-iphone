import type { DailyAlarm, DailyPaired, DailyPermission, DailySource } from "@openbot/contracts/daily-life";
import { type NativeModule, requireOptionalNativeModule } from "expo";

export type DailyLifeEnd = "signedOut" | "sessionExpired" | "serverRemoved" | "disconnected" | "removedByServer";

export interface DailyLifePairing extends DailyPaired {
  serverId: string;
}

export interface DailyLifeSourceStatus {
  source: DailySource;
  on: boolean;
  permission: DailyPermission;
  lastValueAt: string | null;
}

export interface DailyLifeSystemPermission {
  source: DailySource;
  permission: DailyPermission;
}

export type PhoneAlarmStatus = Omit<DailyAlarm, "onPhone">;

export interface DailyLifeEnded {
  at: string;
  reason: DailyLifeEnd;
  serverId: string | null;
  alarms: PhoneAlarmStatus[];
}

export interface DailyLifeStatus {
  supported: boolean;
  serverId: string | null;
  deviceId: string | null;
  address: string | null;
  lastContactAt: string | null;
  failure: "noAddress" | "offline" | "clock" | "refused" | "server" | null;
  waitingEvents: number;
  sources: DailyLifeSourceStatus[];
  systemPermissions: DailyLifeSystemPermission[];
  alwaysLocation: DailyPermission;
  approximateLocation: boolean;
  backgroundRefreshOff: boolean;
  alarms: PhoneAlarmStatus[];
  ended: DailyLifeEnded | null;
}

export interface DailyLifeHealthAccess {
  read: string[];
  write: string[];
}

export interface DailyLifeTexts {
  reply: string;
  replyPlaceholder: string;
  alarm: string;
  alarmsRemoved: string;
}

declare class DailyLifeModule extends NativeModule<{ onChange: (status: DailyLifeStatus) => void }> {
  readonly healthTypes: string[];
  status(): Promise<DailyLifeStatus>;
  deviceKey(): Promise<string>;
  pair(pairing: DailyLifePairing): Promise<void>;
  changeAddress(address: string | null): Promise<void>;
  exchange(): Promise<DailyLifeStatus>;
  requestPermission(source: DailySource, health: DailyLifeHealthAccess): Promise<DailyPermission>;
  removeAlarm(id: string): Promise<void>;
  end(reason: DailyLifeEnd): Promise<PhoneAlarmStatus[]>;
  forgetEnd(): Promise<void>;
  useTexts(texts: DailyLifeTexts): void;
}

const native = requireOptionalNativeModule<DailyLifeModule>("OpenBotDailyLife");

const NOTHING: DailyLifeStatus = {
  supported: false,
  serverId: null,
  deviceId: null,
  address: null,
  lastContactAt: null,
  failure: null,
  waitingEvents: 0,
  sources: [],
  systemPermissions: [],
  alwaysLocation: "unsupported",
  approximateLocation: false,
  backgroundRefreshOff: false,
  alarms: [],
  ended: null,
};

export const dailyLife = {
  supported: native !== null,
  healthTypes: native?.healthTypes ?? [],
  status: async (): Promise<DailyLifeStatus> => native?.status() ?? NOTHING,
  onChange(listener: (status: DailyLifeStatus) => void): () => void {
    const subscription = native?.addListener("onChange", listener);
    return () => subscription?.remove();
  },
  deviceKey: async (): Promise<string | null> => native?.deviceKey() ?? null,
  pair: async (pairing: DailyLifePairing): Promise<void> => native?.pair(pairing),
  changeAddress: async (address: string | null): Promise<void> => native?.changeAddress(address),
  exchange: async (): Promise<DailyLifeStatus> => native?.exchange() ?? NOTHING,
  requestPermission: async (
    source: DailySource,
    health: DailyLifeHealthAccess = { read: [], write: [] },
  ): Promise<DailyPermission> => native?.requestPermission(source, health) ?? "unsupported",
  removeAlarm: async (id: string): Promise<void> => native?.removeAlarm(id),
  end: async (reason: DailyLifeEnd): Promise<PhoneAlarmStatus[]> => native?.end(reason) ?? [],
  forgetEnd: async (): Promise<void> => native?.forgetEnd(),
  useTexts: (texts: DailyLifeTexts): void => native?.useTexts(texts),
};
