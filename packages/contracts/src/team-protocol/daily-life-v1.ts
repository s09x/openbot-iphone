import type { DailyComputerReport, DailyLifeState } from "../daily-life";
import {
  areDailyActivities,
  areDailyEventRoutines,
  areDailyFirings,
  type DailyCheck,
  dailyValue,
  isDailyAccessGrant,
  isDailyBarkInput,
  isDailyBarkKey,
  isDailyComputerReport,
  isDailyEventRoutineSave,
  isDailyLifeSettingsChange,
  isDailyLifeState,
  isDailyPaired,
  isDailyPairing,
  isDailyPlaceInput,
  isDailyRoutineFilter,
  isDailyTarget,
} from "../daily-life-checks";
import { type AdminDecoder, adminRoute, empty, fields, type OptionalRouteCodec } from "./admin-wire";
import { decodeClientComputerAnswer } from "./client-computer-v1";
import { decodeTeamProtocolV2Json } from "./webrtc-framing";

export const DAILY_LIFE_CAPABILITY = "daily-life-v1";
export const DAILY_LIFE_ROUTES = {
  state: "/v1/daily-life/state",
  pair: "/v1/daily-life/pair",
  unpair: "/v1/daily-life/unpair",
  settings: "/v1/daily-life/settings",
  access: "/v1/daily-life/access",
  savePlace: "/v1/daily-life/places/save",
  removePlace: "/v1/daily-life/places/remove",
  removeAlarm: "/v1/daily-life/alarms/remove",
  activity: "/v1/daily-life/activity",
  routines: "/v1/daily-life/routines/list",
  saveRoutine: "/v1/daily-life/routines/save",
  removeRoutine: "/v1/daily-life/routines/remove",
  firings: "/v1/daily-life/routines/firings",
  saveBark: "/v1/daily-life/bark/save",
  removeBark: "/v1/daily-life/bark/remove",
  testBark: "/v1/daily-life/bark/test",
  barkKey: "/v1/daily-life/bark/key",
  report: "/v1/daily-life/computer/report",
  computerResult: "/v1/daily-life/computer/result",
} as const;

const checked =
  (check: DailyCheck<unknown>, what: string): AdminDecoder =>
  (value) =>
    decodeTeamProtocolV2Json(dailyValue(check, value, what));

const state = checked(isDailyLifeState satisfies DailyCheck<DailyLifeState>, "daily life state");
const target = checked(isDailyTarget, "daily life ID");
const change = (check: DailyCheck<unknown>, what: string) => adminRoute(checked(check, what), state);

export const DAILY_LIFE_CODECS: ReadonlyMap<string, OptionalRouteCodec> = new Map([
  [DAILY_LIFE_ROUTES.state, adminRoute(empty, state)],
  [DAILY_LIFE_ROUTES.pair, adminRoute(checked(isDailyPairing, "phone"), checked(isDailyPaired, "paired phone"))],
  [DAILY_LIFE_ROUTES.unpair, adminRoute(empty, state)],
  [DAILY_LIFE_ROUTES.settings, change(isDailyLifeSettingsChange, "daily life settings")],
  [DAILY_LIFE_ROUTES.access, change(isDailyAccessGrant, "daily life access")],
  [DAILY_LIFE_ROUTES.savePlace, change(isDailyPlaceInput, "place")],
  [DAILY_LIFE_ROUTES.removePlace, change(isDailyTarget, "place ID")],
  [DAILY_LIFE_ROUTES.removeAlarm, change(isDailyTarget, "alarm ID")],
  [DAILY_LIFE_ROUTES.activity, adminRoute(empty, fields({ list: checked(areDailyActivities, "activity") }))],
  [
    DAILY_LIFE_ROUTES.routines,
    adminRoute(
      checked(isDailyRoutineFilter, "agent"),
      fields({ list: checked(areDailyEventRoutines, "event routines") }),
    ),
  ],
  [DAILY_LIFE_ROUTES.saveRoutine, adminRoute(checked(isDailyEventRoutineSave, "event routine"), target)],
  [DAILY_LIFE_ROUTES.removeRoutine, adminRoute(target, empty)],
  [DAILY_LIFE_ROUTES.firings, adminRoute(target, fields({ list: checked(areDailyFirings, "firings") }))],
  [DAILY_LIFE_ROUTES.saveBark, change(isDailyBarkInput, "Bark target")],
  [DAILY_LIFE_ROUTES.removeBark, change(isDailyTarget, "Bark target ID")],
  [DAILY_LIFE_ROUTES.testBark, adminRoute(target, empty)],
  [DAILY_LIFE_ROUTES.barkKey, adminRoute(target, checked(isDailyBarkKey, "Bark key"))],
  [
    DAILY_LIFE_ROUTES.report,
    adminRoute(checked(isDailyComputerReport satisfies DailyCheck<DailyComputerReport>, "computer report"), empty),
  ],
  [DAILY_LIFE_ROUTES.computerResult, adminRoute(decodeClientComputerAnswer, empty)],
]);
