import {
  DAILY_ABILITIES,
  DAILY_ACCESS_LEVELS,
  DAILY_ACTIVITY_STATES,
  DAILY_LIMITS,
  DAILY_LOUDNESS,
  DAILY_PERMISSIONS,
  DAILY_SOURCES,
  type DailyAccessGrant,
  type DailyAction,
  type DailyActivity,
  type DailyBarkInput,
  type DailyBarkKey,
  type DailyBarkTarget,
  type DailyComputer,
  type DailyComputerFiles,
  type DailyComputerReport,
  type DailyCondition,
  type DailyEvent,
  type DailyEventRoutine,
  type DailyEventRoutineSave,
  type DailyException,
  type DailyFiring,
  type DailyFiringFacts,
  type DailyLifeSettingsChange,
  type DailyLifeState,
  type DailyPaired,
  type DailyPairing,
  type DailyPhone,
  type DailyPlace,
  type DailyPlaceInput,
  type DailyRoutineFilter,
  type DailyTarget,
  type DailyTrigger,
  type DailyWeekday,
} from "./daily-life";
import { isBoolean, isDynamicRecord, isNumber, isOneOf, isString } from "./runtime-values";

export type DailyCheck<T> = (value: unknown) => value is T;
type Checks<T> = { readonly [Key in keyof Required<T>]: DailyCheck<T[Key]> };

const IDENTIFIER_LIMIT = 200;
const INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?Z$/u;
const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/u;
const RAW_KEY = /^[A-Za-z0-9_-]{87}$/u;
const YEAR_OF_MINUTES = 527_040;

const matching =
  (test: (text: string) => boolean): DailyCheck<string> =>
  (value): value is string =>
    isString(value) && test(value);
const text = (limit: number) => matching(({ length }) => length <= limit);
const filled = (limit: number) => matching((value) => value.trim().length > 0 && value.length <= limit);
const identifier = filled(IDENTIFIER_LIMIT);
const instant = matching((value) => INSTANT.test(value));
const clock = matching((value) => CLOCK.test(value));
const rawKey = matching((value) => RAW_KEY.test(value));
const between =
  (least: number, most: number): DailyCheck<number> =>
  (value): value is number =>
    isNumber(value) && value >= least && value <= most;
const minutes = between(0, YEAR_OF_MINUTES);
const oneOf =
  <const T extends string>(values: readonly T[]): DailyCheck<T> =>
  (value): value is T =>
    isString(value) && isOneOf(values, value);
const nullable =
  <T>(check: DailyCheck<T>): DailyCheck<T | null> =>
  (value): value is T | null =>
    value === null || check(value);
const optional =
  <T>(check: DailyCheck<T>): DailyCheck<T | undefined> =>
  (value): value is T | undefined =>
    value === undefined || check(value);
const list =
  <T>(check: DailyCheck<T>, most: number): DailyCheck<T[]> =>
  (value): value is T[] =>
    Array.isArray(value) && value.length <= most && value.every(check);
const shape = <T extends object>(checks: Checks<T>): DailyCheck<T> => {
  const entries = Object.entries<DailyCheck<unknown>>(checks);
  return (value): value is T => isDynamicRecord(value) && entries.every(([key, check]) => check(value[key]));
};
const kinds = <T extends { kind: string }>(
  cases: {
    readonly [Kind in T["kind"]]: DailyCheck<Extract<T, { kind: Kind }>>;
  },
): DailyCheck<T> => {
  const known = new Map(Object.entries<DailyCheck<unknown>>(cases));
  return (value): value is T =>
    isDynamicRecord(value) && isString(value.kind) && known.get(value.kind)?.(value) === true;
};
const kind = <const T extends string>(name: T) => oneOf([name]);

const words = list(filled(DAILY_LIMITS.word), DAILY_LIMITS.words);
const calendars = nullable(list(identifier, DAILY_LIMITS.calendars));
const latitude = between(-90, 90);
const longitude = between(-180, 180);
const name = filled(DAILY_LIMITS.name);
const line = text(DAILY_LIMITS.path);
const weekday: DailyCheck<DailyWeekday> = (value): value is DailyWeekday => isOneOf([1, 2, 3, 4, 5, 6, 7], value);

const EVENT = {
  place: shape({
    kind: kind("place"),
    what: oneOf(["left", "arrived"]),
    placeId: nullable(identifier),
  }),
  trip: shape({ kind: kind("trip"), minutesBefore: minutes }),
  appointment: shape({
    kind: kind("appointment"),
    what: oneOf(["before", "start", "end", "new", "changed", "cancelled"]),
    minutes,
    calendars,
    words,
  }),
  phone: shape({
    kind: kind("phone"),
    what: oneOf(["locked", "unlocked", "firstUse", "callStarted", "callEnded", "charging", "notCharging"]),
  }),
  phoneInUse: shape({ kind: kind("phoneInUse"), at: clock }),
  battery: shape({ kind: kind("battery"), below: between(1, 100) }),
  phoneContact: shape({ kind: kind("phoneContact"), what: oneOf(["lost", "back"]), minutes }),
  focus: shape({ kind: kind("focus"), what: oneOf(["on", "off"]), name: nullable(filled(DAILY_LIMITS.word)) }),
  health: shape({
    kind: kind("health"),
    type: filled(DAILY_LIMITS.word),
    what: oneOf(["new", "above", "below"]),
    value: nullable(isNumber),
  }),
  computer: shape({
    kind: kind("computer"),
    what: oneOf(["active", "idle", "locked", "asleep", "callStarted", "callEnded"]),
  }),
  computerInUse: shape({ kind: kind("computerInUse"), at: clock }),
  noAnswer: shape({ kind: kind("noAnswer"), minutes: between(1, YEAR_OF_MINUTES), times: between(1, 100) }),
  order: shape({ kind: kind("order"), what: kind("failed") }),
} as const;
export const isDailyEvent: DailyCheck<DailyEvent> = kinds<DailyEvent>(EVENT);

const isSimpleCondition = kinds<Exclude<DailyCondition, { kind: "all" | "any" | "not" }>>({
  time: shape({ kind: kind("time"), from: clock, to: clock }),
  days: shape({ kind: kind("days"), days: list(weekday, 7) }),
  at: shape({ kind: kind("at"), placeId: identifier }),
  stayed: shape({ kind: kind("stayed"), placeId: identifier, minutes }),
  nextAppointment: shape({
    kind: kind("nextAppointment"),
    withinMinutes: minutes,
    before: nullable(clock),
    words,
    calendars,
  }),
  phoneUsed: shape({ kind: kind("phoneUsed"), withinMinutes: minutes }),
  computerUsed: shape({ kind: kind("computerUsed"), withinMinutes: minutes }),
  charging: shape({ kind: kind("charging"), charging: isBoolean }),
});

function isConditionWithin(value: unknown, depth: number): value is DailyCondition {
  if (depth > DAILY_LIMITS.conditionDepth || !isDynamicRecord(value)) return false;
  if (value.kind === "not") return isConditionWithin(value.of, depth + 1);
  if (value.kind === "all" || value.kind === "any")
    return (
      Array.isArray(value.of) &&
      value.of.length > 0 &&
      value.of.length <= DAILY_LIMITS.conditionParts &&
      value.of.every((part) => isConditionWithin(part, depth + 1))
    );
  return isSimpleCondition(value);
}
export const isDailyCondition: DailyCheck<DailyCondition> = (value): value is DailyCondition =>
  isConditionWithin(value, 1);

export const isDailyAction: DailyCheck<DailyAction> = kinds<DailyAction>({
  agent: shape({ kind: kind("agent") }),
  message: shape({
    kind: kind("message"),
    title: text(DAILY_LIMITS.title),
    text: filled(DAILY_LIMITS.text),
    loud: oneOf(DAILY_LOUDNESS),
  }),
  alarm: shape({
    kind: kind("alarm"),
    label: text(DAILY_LIMITS.title),
    minutesBeforeAppointment: nullable(minutes),
    inMinutes: nullable(minutes),
  }),
});

export const isDailyTrigger: DailyCheck<DailyTrigger> = shape<DailyTrigger>({
  event: isDailyEvent,
  condition: nullable(isDailyCondition),
  action: isDailyAction,
  onPhone: isBoolean,
  lateMinutes: minutes,
  blind: oneOf(["skip", "run"]),
  againMinutes: minutes,
});

export const isDailyException: DailyCheck<DailyException> = kinds<DailyException>({
  occurrence: shape({ kind: kind("occurrence"), entryId: identifier, occurrenceAt: nullable(instant) }),
  series: shape({ kind: kind("series"), entryId: identifier }),
  words: shape({ kind: kind("words"), words }),
  until: shape({ kind: kind("until"), until: instant }),
});

const routine = {
  agentId: identifier,
  name,
  instruction: text(DAILY_LIMITS.text),
  active: isBoolean,
  trigger: isDailyTrigger,
  exceptions: list(isDailyException, DAILY_LIMITS.exceptions),
};
export const isDailyEventRoutineSave: DailyCheck<DailyEventRoutineSave> = shape<DailyEventRoutineSave>({
  id: nullable(identifier),
  ...routine,
});
const isDailyEventRoutine: DailyCheck<DailyEventRoutine> = shape<DailyEventRoutine>({
  id: identifier,
  ...routine,
  lastFiredAt: nullable(instant),
  lastSkipped: nullable(shape<{ at: string; reason: string }>({ at: instant, reason: line })),
});
export const areDailyEventRoutines = list(isDailyEventRoutine, DAILY_LIMITS.routines);
export const areDailyFirings = list(
  shape<DailyFiring>({
    at: instant,
    outcome: oneOf(["run", "action", "skipped"]),
    reason: nullable(line),
    facts: text(DAILY_LIMITS.facts),
  }),
  DAILY_LIMITS.firings,
);

const fact = optional(line);
export const isDailyFiringFacts: DailyCheck<DailyFiringFacts> = shape<DailyFiringFacts>({
  event: filled(DAILY_LIMITS.word),
  at: instant,
  zone: filled(DAILY_LIMITS.word),
  place: fact,
  subject: fact,
  room: fact,
  start: fact,
  end: fact,
  subjectBefore: fact,
  roomBefore: fact,
  startBefore: fact,
  type: fact,
  value: optional(isNumber),
  unit: fact,
  name: fact,
  order: fact,
  problem: fact,
  askedAt: fact,
  messageId: fact,
  alarmId: fact,
  alarmAt: fact,
  unknown: optional(list(text(DAILY_LIMITS.word), DAILY_LIMITS.conditionParts)),
  reason: fact,
});

export const isDailyPairing: DailyCheck<DailyPairing> = shape<DailyPairing>({
  deviceKey: rawKey,
  name,
  model: text(DAILY_LIMITS.name),
});
export const isDailyPaired: DailyCheck<DailyPaired> = shape<DailyPaired>({
  deviceId: identifier,
  hostId: identifier,
  hostKey: rawKey,
  address: nullable(line),
});

export const isDailyAccessGrant: DailyCheck<DailyAccessGrant> = shape<DailyAccessGrant>({
  agentId: identifier,
  ability: oneOf(DAILY_ABILITIES),
  level: oneOf(DAILY_ACCESS_LEVELS),
});

const place = { name, latitude, longitude, radius: between(30, 50_000) };
export const isDailyPlaceInput: DailyCheck<DailyPlaceInput> = shape<DailyPlaceInput>({
  id: nullable(identifier),
  ...place,
});

export const isDailyBarkInput: DailyCheck<DailyBarkInput> = shape<DailyBarkInput>({
  id: nullable(identifier),
  name,
  server: filled(DAILY_LIMITS.path),
  deviceKey: nullable(filled(IDENTIFIER_LIMIT)),
  on: isBoolean,
  replies: isBoolean,
});

export const isDailyBarkKey: DailyCheck<DailyBarkKey> = shape<DailyBarkKey>({ key: filled(IDENTIFIER_LIMIT) });

export const isDailyLifeSettingsChange: DailyCheck<DailyLifeSettingsChange> = shape<DailyLifeSettingsChange>({
  address: optional(nullable(line)),
  sources: optional(list(oneOf(DAILY_SOURCES), DAILY_SOURCES.length)),
  calendars: optional(calendars),
  reminderLists: optional(calendars),
  healthTypes: optional(list(filled(DAILY_LIMITS.word), DAILY_LIMITS.healthTypes)),
});

const computerState = ["active", "idle", "locked", "asleep"] as const;
const strings = list(line, DAILY_LIMITS.calendars);
export const isDailyComputerReport: DailyCheck<DailyComputerReport> = shape<DailyComputerReport>({
  computerId: identifier,
  name,
  at: instant,
  state: nullable(oneOf(computerState)),
  idleSeconds: nullable(between(0, Number.MAX_SAFE_INTEGER)),
  battery: nullable(shape<{ level: number; charging: boolean }>({ level: between(0, 100), charging: isBoolean })),
  app: nullable(line),
  title: nullable(line),
  tabs: nullable(strings),
  fullScreen: nullable(isBoolean),
  inCall: nullable(isBoolean),
  files: nullable(
    shape<DailyComputerFiles>({
      platform: oneOf(["darwin", "win32", "linux"]),
      folders: list(line, DAILY_LIMITS.folders),
      full: nullable(
        shape<{ home: string; shell: string; computerUse: boolean }>({
          home: line,
          shell: line,
          computerUse: isBoolean,
        }),
      ),
    }),
  ),
});

export const areDailyActivities = list(
  shape<DailyActivity>({
    id: identifier,
    agentId: nullable(identifier),
    kind: text(DAILY_LIMITS.word),
    subject: nullable(text(DAILY_LIMITS.text)),
    state: oneOf(DAILY_ACTIVITY_STATES),
    reason: nullable(line),
    createdAt: instant,
    finishedAt: nullable(instant),
  }),
  DAILY_LIMITS.activity,
);

export const isDailyLifeState: DailyCheck<DailyLifeState> = shape<DailyLifeState>({
  address: nullable(line),
  canChangeAddress: isBoolean,
  phone: nullable(
    shape<DailyPhone>({
      id: identifier,
      name,
      model: text(DAILY_LIMITS.name),
      system: text(DAILY_LIMITS.name),
      app: text(DAILY_LIMITS.name),
      connected: isBoolean,
      pairedAt: instant,
      lastContactAt: nullable(instant),
      sources: list(
        shape({
          source: oneOf(DAILY_SOURCES),
          on: isBoolean,
          permission: oneOf(DAILY_PERMISSIONS),
          lastValueAt: nullable(instant),
        }),
        DAILY_SOURCES.length,
      ),
    }),
  ),
  calendars: list(
    shape({
      id: identifier,
      title: text(DAILY_LIMITS.path),
      account: text(DAILY_LIMITS.path),
      kind: oneOf(["events", "reminders"]),
      writable: isBoolean,
      on: isBoolean,
    }),
    DAILY_LIMITS.calendars,
  ),
  allCalendars: optional(isBoolean),
  allReminderLists: optional(isBoolean),
  healthTypes: list(text(DAILY_LIMITS.word), DAILY_LIMITS.healthTypes),
  places: list(shape<DailyPlace>({ id: identifier, ...place }), DAILY_LIMITS.places),
  alarms: list(
    shape({ id: identifier, at: instant, label: text(DAILY_LIMITS.title), onPhone: isBoolean, removing: isBoolean }),
    DAILY_LIMITS.calendars,
  ),
  access: list(isDailyAccessGrant, DAILY_LIMITS.routines * DAILY_ABILITIES.length),
  computers: list(
    shape<DailyComputer>({
      id: identifier,
      name,
      state: oneOf([...computerState, "unknown"]),
      lastContactAt: nullable(instant),
    }),
    DAILY_LIMITS.calendars,
  ),
  bark: list(
    shape<DailyBarkTarget>({ id: identifier, name, server: line, on: isBoolean, replies: isBoolean }),
    DAILY_LIMITS.calendars,
  ),
});

export const isDailyTarget: DailyCheck<DailyTarget> = shape<DailyTarget>({ id: identifier });
export const isDailyRoutineFilter: DailyCheck<DailyRoutineFilter> = shape<DailyRoutineFilter>({
  agentId: nullable(identifier),
});

export function dailyValue<T>(check: DailyCheck<T>, value: unknown, what: string): T {
  if (check(value)) return value;
  throw new Error(`Invalid ${what}.`);
}
