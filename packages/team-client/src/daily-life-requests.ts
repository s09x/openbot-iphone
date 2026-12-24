import type {
  DailyAccessGrant,
  DailyActivity,
  DailyBarkInput,
  DailyBarkKey,
  DailyComputerReport,
  DailyEventRoutine,
  DailyEventRoutineSave,
  DailyFiring,
  DailyLifeSettingsChange,
  DailyLifeState,
  DailyPaired,
  DailyPairing,
  DailyPlaceInput,
  DailyRoutineFilter,
  DailyTarget,
} from "@openbot/contracts/daily-life";
import {
  areDailyActivities,
  areDailyEventRoutines,
  areDailyFirings,
  type DailyCheck,
  dailyValue,
  isDailyBarkKey,
  isDailyLifeState,
  isDailyPaired,
  isDailyTarget,
} from "@openbot/contracts/daily-life-checks";
import { isDynamicRecord } from "@openbot/contracts/runtime-values";
import { DAILY_LIFE_ROUTES } from "@openbot/contracts/team-protocol/daily-life-v1";
import type { TeamProtocolV2Json } from "@openbot/contracts/team-protocol/v2";
import { decodeTeamProtocolV2Json } from "@openbot/contracts/team-protocol/webrtc-framing";
import { Effect } from "effect";

export type DailyLifeRequest<E> = <T>(
  path: string,
  decode: (value: unknown) => T,
  body: TeamProtocolV2Json,
) => Effect.Effect<T, E>;

type DailyLifeBody =
  | DailyAccessGrant
  | DailyBarkInput
  | DailyComputerReport
  | DailyEventRoutineSave
  | DailyLifeSettingsChange
  | DailyPairing
  | DailyPlaceInput
  | DailyRoutineFilter
  | DailyTarget
  | Record<string, never>;

export interface DailyLifeCalls<E> {
  readonly read: () => Effect.Effect<DailyLifeState, E>;
  readonly pair: (phone: DailyPairing) => Effect.Effect<DailyPaired, E>;
  readonly unpair: () => Effect.Effect<DailyLifeState, E>;
  readonly changeSettings: (change: DailyLifeSettingsChange) => Effect.Effect<DailyLifeState, E>;
  readonly setAccess: (grant: DailyAccessGrant) => Effect.Effect<DailyLifeState, E>;
  readonly savePlace: (place: DailyPlaceInput) => Effect.Effect<DailyLifeState, E>;
  readonly removePlace: (target: DailyTarget) => Effect.Effect<DailyLifeState, E>;
  readonly removeAlarm: (target: DailyTarget) => Effect.Effect<DailyLifeState, E>;
  readonly listActivity: () => Effect.Effect<DailyActivity[], E>;
  readonly listRoutines: (filter: DailyRoutineFilter) => Effect.Effect<DailyEventRoutine[], E>;
  readonly saveRoutine: (routine: DailyEventRoutineSave) => Effect.Effect<DailyTarget, E>;
  readonly removeRoutine: (target: DailyTarget) => Effect.Effect<void, E>;
  readonly listFirings: (target: DailyTarget) => Effect.Effect<DailyFiring[], E>;
  readonly saveBark: (target: DailyBarkInput) => Effect.Effect<DailyLifeState, E>;
  readonly removeBark: (target: DailyTarget) => Effect.Effect<DailyLifeState, E>;
  readonly testBark: (target: DailyTarget) => Effect.Effect<void, E>;
  readonly readBarkKey: (target: DailyTarget) => Effect.Effect<DailyBarkKey, E>;
  readonly report: (report: DailyComputerReport) => Effect.Effect<void, E>;
}

const decoded =
  <T>(check: DailyCheck<T>, what: string) =>
  (value: unknown): T =>
    dailyValue(check, value, what);
const listed =
  <T>(check: DailyCheck<T[]>, what: string) =>
  (value: unknown): T[] =>
    dailyValue(check, isDynamicRecord(value) ? value.list : null, what);
const done = (): void => undefined;
const state = decoded(isDailyLifeState, "daily life state");

export function dailyLifeCalls<E>(request: DailyLifeRequest<E>): DailyLifeCalls<E> {
  const post = <T>(path: string, decode: (value: unknown) => T, body: DailyLifeBody = {}) =>
    Effect.suspend(() => request(path, decode, decodeTeamProtocolV2Json(JSON.parse(JSON.stringify(body)))));
  return {
    read: () => post(DAILY_LIFE_ROUTES.state, state),
    pair: (phone) => post(DAILY_LIFE_ROUTES.pair, decoded(isDailyPaired, "paired phone"), phone),
    unpair: () => post(DAILY_LIFE_ROUTES.unpair, state),
    changeSettings: (change) => post(DAILY_LIFE_ROUTES.settings, state, change),
    setAccess: (grant) => post(DAILY_LIFE_ROUTES.access, state, grant),
    savePlace: (place) => post(DAILY_LIFE_ROUTES.savePlace, state, place),
    removePlace: (target) => post(DAILY_LIFE_ROUTES.removePlace, state, target),
    removeAlarm: (target) => post(DAILY_LIFE_ROUTES.removeAlarm, state, target),
    listActivity: () => post(DAILY_LIFE_ROUTES.activity, listed(areDailyActivities, "activity")),
    listRoutines: (filter) => post(DAILY_LIFE_ROUTES.routines, listed(areDailyEventRoutines, "event routines"), filter),
    saveRoutine: (routine) => post(DAILY_LIFE_ROUTES.saveRoutine, decoded(isDailyTarget, "event routine"), routine),
    removeRoutine: (target) => post(DAILY_LIFE_ROUTES.removeRoutine, done, target),
    listFirings: (target) => post(DAILY_LIFE_ROUTES.firings, listed(areDailyFirings, "firings"), target),
    saveBark: (target) => post(DAILY_LIFE_ROUTES.saveBark, state, target),
    removeBark: (target) => post(DAILY_LIFE_ROUTES.removeBark, state, target),
    testBark: (target) => post(DAILY_LIFE_ROUTES.testBark, done, target),
    readBarkKey: (target) => post(DAILY_LIFE_ROUTES.barkKey, decoded(isDailyBarkKey, "Bark key"), target),
    report: (report) => post(DAILY_LIFE_ROUTES.report, done, report),
  };
}
