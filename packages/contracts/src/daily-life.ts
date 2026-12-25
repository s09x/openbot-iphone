import { HEALTH_UNITS } from "./health";

export const DAILY_SOURCES = [
  "location",
  "motion",
  "phone",
  "calls",
  "focus",
  "health",
  "calendar",
  "reminders",
  "contacts",
  "alarms",
  "messages",
] as const;
export type DailySource = (typeof DAILY_SOURCES)[number];

export const DAILY_HEALTH_UNITS = {
  ...HEALTH_UNITS,
  basalEnergy: "kcal",
  flightsClimbed: "count",
  cyclingDistance: "m",
  swimmingDistance: "m",
  exerciseMinutes: "min",
  standMinutes: "min",
  walkingHeartRate: "bpm",
  respiratoryRate: "count/min",
  oxygenSaturation: "%",
  bodyTemperature: "°C",
  wristTemperature: "°C",
  vo2Max: "mL/(kg·min)",
  bloodPressureSystolic: "mmHg",
  bloodPressureDiastolic: "mmHg",
  bloodGlucose: "mg/dL",
  insulin: "IU",
  height: "cm",
  bodyMassIndex: "count",
  leanBodyMass: "kg",
  waist: "cm",
  sugar: "g",
  fiber: "g",
  sodium: "mg",
  alcohol: "count",
  environmentalSound: "dB",
  headphoneSound: "dB",
  medications: "count",
} as const;
export type DailyHealthType = keyof typeof DAILY_HEALTH_UNITS;

export function isDailyHealthType(type: string): type is DailyHealthType {
  return Object.hasOwn(DAILY_HEALTH_UNITS, type);
}

export function dailyHealthTypes(...others: readonly (readonly string[])[]): string[] {
  return [...new Set([...Object.keys(DAILY_HEALTH_UNITS), ...others.flat()])];
}

export const DAILY_COMPUTER_VALUES = ["presence", "battery", "app", "title", "tabs", "call"] as const;
export type DailyComputerValue = (typeof DAILY_COMPUTER_VALUES)[number];

export const DAILY_ABILITIES = [
  "place",
  "phone",
  "calendar.read",
  "calendar.write",
  "reminders.read",
  "reminders.write",
  "contacts",
  "health.read",
  "health.write",
  "alarm",
  "message",
  "message.critical",
  "computer.state",
  "computer.files",
  "computer.full",
  "routines.self",
  "context",
] as const;
export type DailyAbility = (typeof DAILY_ABILITIES)[number];

export const DAILY_ACCESS_LEVELS = ["off", "ask", "on"] as const;
export type DailyAccessLevel = (typeof DAILY_ACCESS_LEVELS)[number];

export const DAILY_PERMISSIONS = ["notAsked", "allowed", "limited", "denied", "unsupported"] as const;
export type DailyPermission = (typeof DAILY_PERMISSIONS)[number];

export interface DailySourceState {
  source: DailySource;
  on: boolean;
  permission: DailyPermission;
  lastValueAt: string | null;
}

export interface DailyPhone {
  id: string;
  name: string;
  model: string;
  system: string;
  app: string;
  connected: boolean;
  pairedAt: string;
  lastContactAt: string | null;
  sources: DailySourceState[];
}

export interface DailyCalendarChoice {
  id: string;
  title: string;
  account: string;
  kind: "events" | "reminders";
  writable: boolean;
  on: boolean;
}

export interface DailyPlace {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius: number;
}

export interface DailyAlarm {
  id: string;
  at: string;
  label: string;
  onPhone: boolean;
  removing: boolean;
}

export interface DailyAccessGrant {
  agentId: string;
  ability: DailyAbility;
  level: DailyAccessLevel;
}

export interface DailyComputer {
  id: string;
  name: string;
  state: "active" | "idle" | "locked" | "asleep" | "unknown";
  lastContactAt: string | null;
}

export interface DailyBarkTarget {
  id: string;
  name: string;
  server: string;
  on: boolean;
  replies: boolean;
}

export interface DailyPairing {
  deviceKey: string;
  name: string;
  model: string;
}

export interface DailyPaired {
  deviceId: string;
  hostId: string;
  hostKey: string;
  address: string | null;
}

export interface DailyTarget {
  id: string;
}

export interface DailyRoutineFilter {
  agentId: string | null;
}

export interface DailyPlaceInput extends Omit<DailyPlace, "id"> {
  id: string | null;
}

export interface DailyBarkInput {
  id: string | null;
  name: string;
  server: string;
  deviceKey: string | null;
  on: boolean;
  replies: boolean;
}

export interface DailyBarkKey {
  key: string;
}

export const DAILY_ACTIVITY_STATES = ["waiting", "done", "failed", "overtaken", "expired", "withdrawn"] as const;
export type DailyActivityState = (typeof DAILY_ACTIVITY_STATES)[number];

export interface DailyActivity {
  id: string;
  agentId: string | null;
  kind: string;
  subject: string | null;
  state: DailyActivityState;
  reason: string | null;
  createdAt: string;
  finishedAt: string | null;
}

export interface DailyLifeState {
  address: string | null;
  canChangeAddress: boolean;
  phone: DailyPhone | null;
  calendars: DailyCalendarChoice[];
  allCalendars?: boolean;
  allReminderLists?: boolean;
  healthTypes: string[];
  places: DailyPlace[];
  alarms: DailyAlarm[];
  access: DailyAccessGrant[];
  computers: DailyComputer[];
  bark: DailyBarkTarget[];
}

export function choosesEvery(state: DailyLifeState, kind: DailyCalendarChoice["kind"]): boolean {
  const told = kind === "events" ? state.allCalendars : state.allReminderLists;
  if (told !== undefined) return told;
  const known = state.calendars.filter((calendar) => calendar.kind === kind);
  return known.length > 0 && known.every(({ on }) => on);
}

export interface DailyLifeSettingsChange {
  address?: string | null;
  sources?: DailySource[];
  calendars?: string[] | null;
  reminderLists?: string[] | null;
  healthTypes?: string[];
}

export type DailyWeekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type DailyEvent =
  | { kind: "place"; what: "left" | "arrived"; placeId: string | null }
  | { kind: "trip"; minutesBefore: number }
  | {
      kind: "appointment";
      what: "before" | "start" | "end" | "new" | "changed" | "cancelled";
      minutes: number;
      calendars: string[] | null;
      words: string[];
    }
  | {
      kind: "phone";
      what: "locked" | "unlocked" | "firstUse" | "callStarted" | "callEnded" | "charging" | "notCharging";
    }
  | { kind: "phoneInUse"; at: string }
  | { kind: "battery"; below: number }
  | { kind: "phoneContact"; what: "lost" | "back"; minutes: number }
  | { kind: "focus"; what: "on" | "off"; name: string | null }
  | { kind: "health"; type: string; what: "new" | "above" | "below"; value: number | null }
  | { kind: "computer"; what: "active" | "idle" | "locked" | "asleep" | "callStarted" | "callEnded" }
  | { kind: "computerInUse"; at: string }
  | { kind: "noAnswer"; minutes: number; times: number }
  | { kind: "order"; what: "failed" };

export type DailyCondition =
  | { kind: "all"; of: DailyCondition[] }
  | { kind: "any"; of: DailyCondition[] }
  | { kind: "not"; of: DailyCondition }
  | { kind: "time"; from: string; to: string }
  | { kind: "days"; days: DailyWeekday[] }
  | { kind: "at"; placeId: string }
  | { kind: "stayed"; placeId: string; minutes: number }
  | {
      kind: "nextAppointment";
      withinMinutes: number;
      before: string | null;
      words: string[];
      calendars: string[] | null;
    }
  | { kind: "phoneUsed"; withinMinutes: number }
  | { kind: "computerUsed"; withinMinutes: number }
  | { kind: "charging"; charging: boolean };

export type DailyAction =
  | { kind: "agent" }
  | { kind: "message"; title: string; text: string; loud: DailyLoudness }
  | { kind: "alarm"; label: string; minutesBeforeAppointment: number | null; inMinutes: number | null };

export const DAILY_LOUDNESS = ["quiet", "normal", "urgent", "critical"] as const;
export type DailyLoudness = (typeof DAILY_LOUDNESS)[number];

export interface DailyTrigger {
  event: DailyEvent;
  condition: DailyCondition | null;
  action: DailyAction;
  onPhone: boolean;
  lateMinutes: number;
  blind: "skip" | "run";
  againMinutes: number;
}

export type DailyException =
  | { kind: "occurrence"; entryId: string; occurrenceAt: string | null }
  | { kind: "series"; entryId: string }
  | { kind: "words"; words: string[] }
  | { kind: "until"; until: string };

export interface DailyEventRoutine {
  id: string;
  agentId: string;
  name: string;
  instruction: string;
  active: boolean;
  trigger: DailyTrigger;
  exceptions: DailyException[];
  lastFiredAt: string | null;
  lastSkipped: { at: string; reason: string } | null;
}

export interface DailyEventRoutineInput {
  agentId: string;
  name: string;
  instruction: string;
  active: boolean;
  trigger: DailyTrigger;
  exceptions: DailyException[];
}

export interface DailyEventRoutineSave extends DailyEventRoutineInput {
  id: string | null;
}

export interface DailyFiring {
  at: string;
  outcome: "run" | "action" | "skipped";
  reason: string | null;
  facts: string;
}

export const DAILY_SKIP_REASONS = [
  "late",
  "again",
  "condition",
  "unknown",
  "exception",
  "access",
  "readers",
  "answered",
  "noPhone",
  "noMessage",
  "noAlarm",
  "noAppointment",
  "alarmPast",
  "agentAway",
] as const;
export type DailySkipReason = (typeof DAILY_SKIP_REASONS)[number];

export interface DailyFiringFacts {
  event: string;
  at: string;
  zone: string;
  place?: string;
  subject?: string;
  room?: string;
  start?: string;
  end?: string;
  subjectBefore?: string;
  roomBefore?: string;
  startBefore?: string;
  type?: string;
  value?: number;
  unit?: string;
  name?: string;
  order?: string;
  problem?: string;
  askedAt?: string;
  messageId?: string;
  alarmId?: string;
  alarmAt?: string;
  unknown?: string[];
  reason?: string;
}

export interface DailyComputerFiles {
  platform: "darwin" | "win32" | "linux";
  folders: string[];
  full: { home: string; shell: string; computerUse: boolean } | null;
}

export interface DailyComputerReport {
  computerId: string;
  name: string;
  at: string;
  state: "active" | "idle" | "locked" | "asleep" | null;
  idleSeconds: number | null;
  battery: { level: number; charging: boolean } | null;
  app: string | null;
  title: string | null;
  tabs: string[] | null;
  fullScreen: boolean | null;
  inCall: boolean | null;
  files: DailyComputerFiles | null;
}

export const DAILY_LIMITS = {
  routinesPerAgent: 64,
  conditionDepth: 4,
  conditionParts: 12,
  words: 20,
  word: 100,
  name: 200,
  text: 4_000,
  title: 200,
  folders: 20,
  path: 1_000,
  exceptions: 100,
  places: 200,
  calendars: 500,
  healthTypes: 200,
  activity: 100,
  firings: 50,
  routines: 1_000,
  facts: 4_000,
} as const;
