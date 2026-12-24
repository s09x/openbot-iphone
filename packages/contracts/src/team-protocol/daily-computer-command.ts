import { isDynamicRecord, isOneOf, isString } from "../runtime-values";
import {
  CLIENT_COMPUTER_LIMITS,
  type ClientComputerCommand,
  clientComputerAgentColor,
  clientComputerWaitMs,
  decodeClientComputerCommand,
} from "./client-computer-v1";

export const DAILY_COMPUTER_EVENT = "daily-computer-command";
export const DAILY_COMPUTER_SEARCH_LIMIT = 200;

export const DAILY_COMPUTER_LEVELS = ["files", "full"] as const;
export type DailyComputerLevel = (typeof DAILY_COMPUTER_LEVELS)[number];

export type DailyComputerSearch = { kind: "search"; path: string | null; text: string };
export type DailyComputerCommand = ClientComputerCommand | DailyComputerSearch;

export type DailyComputerCommandEvent = {
  type: typeof DAILY_COMPUTER_EVENT;
  id: string;
  agentId: string;
  agentName: string;
  agentColor: string | null;
  level: DailyComputerLevel;
  command: DailyComputerCommand;
};

export type DailyComputerCancelEvent = { type: typeof DAILY_COMPUTER_EVENT; id: string; cancel: true };
export type DailyComputerEvent = DailyComputerCommandEvent | DailyComputerCancelEvent;

const SEARCH_WAIT_MS = 60_000;

export function dailyComputerWaitMs(command: DailyComputerCommand): number {
  return command.kind === "search" ? SEARCH_WAIT_MS : clientComputerWaitMs(command);
}

function invalid(): never {
  throw new Error("Invalid daily computer value.");
}

function text(value: unknown, most: number): string {
  return isString(value) && value.length > 0 && value.length <= most && !/[\0\p{Cf}]/u.test(value) ? value : invalid();
}

export function decodeDailyComputerCommand(value: unknown): DailyComputerCommand {
  if (!isDynamicRecord(value) || value.kind !== "search") return decodeClientComputerCommand(value);
  return {
    kind: "search",
    path: value.path === null ? null : text(value.path, CLIENT_COMPUTER_LIMITS.path),
    text: text(value.text, DAILY_COMPUTER_SEARCH_LIMIT),
  };
}

export function dailyComputerEvent(value: unknown): DailyComputerEvent | null {
  if (!isDynamicRecord(value) || value.type !== DAILY_COMPUTER_EVENT) return null;
  const id = text(value.id, CLIENT_COMPUTER_LIMITS.commandId);
  if (value.cancel === true) return { type: DAILY_COMPUTER_EVENT, id, cancel: true };
  if (!isOneOf(DAILY_COMPUTER_LEVELS, value.level) || !isString(value.agentName)) return invalid();
  return {
    type: DAILY_COMPUTER_EVENT,
    id,
    agentId: text(value.agentId, 128),
    agentName: value.agentName.slice(0, CLIENT_COMPUTER_LIMITS.agentName),
    agentColor: clientComputerAgentColor(value.agentColor),
    level: value.level,
    command: decodeDailyComputerCommand(value.command),
  };
}
