import { DAILY_COMPUTER_VALUES, DAILY_LIMITS, type DailyComputerValue } from "./daily-life";
import { isDynamicRecord, isOneOf, isString } from "./runtime-values";

export const COMPUTER_ACTION_LEVELS = ["off", "folders", "everything"] as const;
export type ComputerActionLevel = (typeof COMPUTER_ACTION_LEVELS)[number];

export interface ComputerReporterSettings {
  serverId: string | null;
  values: DailyComputerValue[];
  actions: ComputerActionLevel;
  folders: string[];
}

export interface ComputerReporterServer {
  id: string;
  name: string;
}

export interface ComputerReporterState extends ComputerReporterSettings {
  servers: ComputerReporterServer[];
  readable: DailyComputerValue[];
}

export type ComputerReporterChange = Partial<Omit<ComputerReporterSettings, "folders">>;

export interface ComputerReporterFolder {
  path: string;
}

const SERVER_ID_LIMIT = 200;
const SERVER_LIMIT = 1_000;

function invalid(): never {
  throw new Error("Invalid computer reporter value.");
}

function text(value: unknown, most: number): string {
  return isString(value) && value.length > 0 && value.length <= most ? value : invalid();
}

function list<T>(value: unknown, most: number, decode: (item: unknown) => T): T[] {
  return Array.isArray(value) && value.length <= most ? value.map(decode) : invalid();
}

const serverId = (value: unknown) => (value === null ? null : text(value, SERVER_ID_LIMIT));
const folder = (value: unknown) => text(value, DAILY_LIMITS.path);
const level = (value: unknown) => (isOneOf(COMPUTER_ACTION_LEVELS, value) ? value : invalid());
const values = (value: unknown) => [
  ...new Set(
    list(value, DAILY_COMPUTER_VALUES.length, (item) => (isOneOf(DAILY_COMPUTER_VALUES, item) ? item : invalid())),
  ),
];

export function decodeComputerReporterSettings(value: unknown): ComputerReporterSettings {
  if (!isDynamicRecord(value)) return invalid();
  return {
    serverId: serverId(value.serverId),
    values: values(value.values),
    actions: level(value.actions),
    folders: list(value.folders, DAILY_LIMITS.folders, folder),
  };
}

export function decodeComputerReporterState(value: unknown): ComputerReporterState {
  if (!isDynamicRecord(value)) return invalid();
  return {
    ...decodeComputerReporterSettings(value),
    servers: list(value.servers, SERVER_LIMIT, (server) =>
      isDynamicRecord(server) && isString(server.name)
        ? { id: text(server.id, SERVER_ID_LIMIT), name: server.name }
        : invalid(),
    ),
    readable: values(value.readable),
  };
}

export function decodeComputerReporterChange(value: unknown): ComputerReporterChange {
  if (!isDynamicRecord(value)) return invalid();
  return {
    ...(value.serverId === undefined ? {} : { serverId: serverId(value.serverId) }),
    ...(value.values === undefined ? {} : { values: values(value.values) }),
    ...(value.actions === undefined ? {} : { actions: level(value.actions) }),
  };
}

export function decodeComputerReporterFolder(value: unknown): ComputerReporterFolder {
  return isDynamicRecord(value) ? { path: folder(value.path) } : invalid();
}
