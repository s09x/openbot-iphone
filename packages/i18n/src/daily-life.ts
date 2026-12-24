import type {
  DailyAbility,
  DailyAccessLevel,
  DailyActivityState,
  DailyComputer,
  DailyCondition,
  DailyEvent,
  DailyHealthType,
  DailyLoudness,
  DailyPermission,
  DailySource,
} from "@openbot/contracts/daily-life";
import { DAILY_ACCESS_LEVELS, DAILY_HEALTH_UNITS, isDailyHealthType } from "@openbot/contracts/daily-life";
import type { AppFormat } from "./format";
import type { Translate } from "./message";
import type { messages } from "./messages/en/daily";

type DailyMessages = typeof messages;
type DailyKey = keyof DailyMessages;

export const DAILY_SOURCE_TEXT = {
  location: "daily.source.location",
  motion: "daily.source.motion",
  phone: "daily.source.phone",
  calls: "daily.source.calls",
  focus: "daily.source.focus",
  health: "daily.source.health",
  calendar: "daily.source.calendar",
  reminders: "daily.source.reminders",
  contacts: "daily.source.contacts",
  alarms: "daily.source.alarms",
  messages: "daily.source.messages",
} as const satisfies Record<DailySource, DailyKey>;

export const DAILY_PERMISSION_TEXT = {
  notAsked: "daily.permission.notAsked",
  allowed: "daily.permission.allowed",
  limited: "daily.permission.limited",
  denied: "daily.permission.denied",
  unsupported: "daily.permission.unsupported",
} as const satisfies Record<DailyPermission, DailyKey>;

export const DAILY_LEVEL_TEXT = {
  off: "daily.level.off",
  ask: "daily.level.ask",
  on: "daily.level.on",
} as const satisfies Record<DailyAccessLevel, DailyKey>;

export const DAILY_ABILITY_TEXT = {
  place: "daily.ability.place",
  phone: "daily.ability.phone",
  "calendar.read": "daily.ability.calendarRead",
  "calendar.write": "daily.ability.calendarWrite",
  "reminders.read": "daily.ability.remindersRead",
  "reminders.write": "daily.ability.remindersWrite",
  contacts: "daily.ability.contacts",
  "health.read": "daily.ability.healthRead",
  "health.write": "daily.ability.healthWrite",
  alarm: "daily.ability.alarm",
  message: "daily.ability.message",
  "message.critical": "daily.ability.messageCritical",
  "computer.state": "daily.ability.computerState",
  "computer.files": "daily.ability.computerFiles",
  "computer.full": "daily.ability.computerFull",
  "routines.self": "daily.ability.routinesSelf",
  context: "daily.ability.context",
} as const satisfies Record<DailyAbility, DailyKey>;

export const DAILY_RISK_TEXT: Partial<Record<DailyAbility, Extract<DailyKey, `daily.risk.${string}`>>> = {
  "message.critical": "daily.risk.messageCritical",
  "computer.full": "daily.risk.computerFull",
  "routines.self": "daily.risk.routinesSelf",
  "health.read": "daily.risk.healthRead",
  "health.write": "daily.risk.healthWrite",
};

const WITHOUT_ASKING = ["off", "on"] as const satisfies readonly DailyAccessLevel[];

export function dailyLevelsOf(ability: DailyAbility): readonly DailyAccessLevel[] {
  return ability === "context" ? WITHOUT_ASKING : DAILY_ACCESS_LEVELS;
}

export const DAILY_COMPUTER_TEXT = {
  active: "daily.computer.active",
  idle: "daily.computer.idle",
  locked: "daily.computer.locked",
  asleep: "daily.computer.asleep",
  unknown: "daily.computer.unknown",
} as const satisfies Record<DailyComputer["state"], DailyKey>;

export const DAILY_LOUDNESS_TEXT = {
  quiet: "daily.loudness.quiet",
  normal: "daily.loudness.normal",
  urgent: "daily.loudness.urgent",
  critical: "daily.loudness.critical",
} as const satisfies Record<DailyLoudness, DailyKey>;

export const DAILY_LOUDNESS_HINT = {
  quiet: "daily.loudnessHint.quiet",
  normal: "daily.loudnessHint.normal",
  urgent: "daily.loudnessHint.urgent",
  critical: "daily.loudnessHint.critical",
} as const satisfies Record<DailyLoudness, DailyKey>;

export const DAILY_ACTIVITY_STATE_TEXT = {
  waiting: "daily.activityState.waiting",
  done: "daily.activityState.done",
  failed: "daily.activityState.failed",
  overtaken: "daily.activityState.overtaken",
  expired: "daily.activityState.expired",
  withdrawn: "daily.activityState.withdrawn",
} as const satisfies Record<DailyActivityState, DailyKey>;

const ACTIVITY_TEXT = new Map<string, Extract<DailyKey, `daily.activity.${string}`>>([
  ["alarm.set", "daily.activity.alarmSet"],
  ["alarm.remove", "daily.activity.alarmRemove"],
  ["calendar.create", "daily.activity.calendarCreate"],
  ["calendar.change", "daily.activity.calendarChange"],
  ["calendar.remove", "daily.activity.calendarRemove"],
  ["reminder.create", "daily.activity.reminderCreate"],
  ["reminder.change", "daily.activity.reminderChange"],
  ["reminder.remove", "daily.activity.reminderRemove"],
  ["health.read", "daily.activity.healthRead"],
  ["health.write", "daily.activity.healthWrite"],
  ["location.now", "daily.activity.locationNow"],
  ["message.show", "daily.activity.messageShow"],
]);

export function dailyActivityText(t: Translate<DailyMessages>, kind: string): string {
  const key = ACTIVITY_TEXT.get(kind);
  return key ? t(key) : kind;
}

const HEALTH_TEXT = {
  steps: "daily.health.steps",
  distance: "daily.health.distance",
  activeEnergy: "daily.health.activeEnergy",
  heartRate: "daily.health.heartRate",
  restingHeartRate: "daily.health.restingHeartRate",
  heartRateVariability: "daily.health.heartRateVariability",
  sleep: "daily.health.sleep",
  workouts: "daily.health.workouts",
  weight: "daily.health.weight",
  bodyFat: "daily.health.bodyFat",
  water: "daily.health.water",
  caffeine: "daily.health.caffeine",
  dietaryEnergy: "daily.health.dietaryEnergy",
  protein: "daily.health.protein",
  carbohydrates: "daily.health.carbohydrates",
  fat: "daily.health.fat",
  mindfulMinutes: "daily.health.mindfulMinutes",
  basalEnergy: "daily.health.basalEnergy",
  flightsClimbed: "daily.health.flightsClimbed",
  cyclingDistance: "daily.health.cyclingDistance",
  swimmingDistance: "daily.health.swimmingDistance",
  exerciseMinutes: "daily.health.exerciseMinutes",
  standMinutes: "daily.health.standMinutes",
  walkingHeartRate: "daily.health.walkingHeartRate",
  respiratoryRate: "daily.health.respiratoryRate",
  oxygenSaturation: "daily.health.oxygenSaturation",
  bodyTemperature: "daily.health.bodyTemperature",
  wristTemperature: "daily.health.wristTemperature",
  vo2Max: "daily.health.vo2Max",
  bloodPressureSystolic: "daily.health.bloodPressureSystolic",
  bloodPressureDiastolic: "daily.health.bloodPressureDiastolic",
  bloodGlucose: "daily.health.bloodGlucose",
  insulin: "daily.health.insulin",
  height: "daily.health.height",
  bodyMassIndex: "daily.health.bodyMassIndex",
  leanBodyMass: "daily.health.leanBodyMass",
  waist: "daily.health.waist",
  sugar: "daily.health.sugar",
  fiber: "daily.health.fiber",
  sodium: "daily.health.sodium",
  alcohol: "daily.health.alcohol",
  environmentalSound: "daily.health.environmentalSound",
  headphoneSound: "daily.health.headphoneSound",
  medications: "daily.health.medications",
} as const satisfies Record<DailyHealthType, DailyKey>;

export function dailyHealthTypeText(t: Translate<DailyMessages>, type: string): string {
  return isDailyHealthType(type) ? t(HEALTH_TEXT[type]) : type;
}

export function dailyHealthUnit(type: string): string | null {
  return isDailyHealthType(type) && DAILY_HEALTH_UNITS[type] !== "count" ? DAILY_HEALTH_UNITS[type] : null;
}

const HOUR_MINUTES = 60;
const DAY_MINUTES = 24 * HOUR_MINUTES;

export function dailyDurationText(t: Translate<DailyMessages>, minutes: number): string {
  if (minutes > 0 && minutes % DAY_MINUTES === 0) return t("daily.duration.days", { count: minutes / DAY_MINUTES });
  if (minutes > 0 && minutes % HOUR_MINUTES === 0) return t("daily.duration.hours", { count: minutes / HOUR_MINUTES });
  return t("daily.duration.minutes", { count: minutes });
}

type NameOf<Event> = Event extends { kind: infer Kind extends string; what: infer What extends string }
  ? `${Kind}.${What}`
  : Event extends { kind: infer Kind extends string }
    ? Kind
    : never;
export type DailyEventName = NameOf<DailyEvent>;

export function dailyEventName(event: DailyEvent): DailyEventName {
  switch (event.kind) {
    case "place":
      return `place.${event.what}`;
    case "appointment":
      return `appointment.${event.what}`;
    case "phone":
      return `phone.${event.what}`;
    case "phoneContact":
      return `phoneContact.${event.what}`;
    case "focus":
      return `focus.${event.what}`;
    case "health":
      return `health.${event.what}`;
    case "computer":
      return `computer.${event.what}`;
    case "order":
      return `order.${event.what}`;
    default:
      return event.kind;
  }
}

export const DAILY_EVENT_TEXT = {
  "place.left": "daily.event.placeLeft",
  "place.arrived": "daily.event.placeArrived",
  trip: "daily.event.trip",
  "appointment.before": "daily.event.appointmentBefore",
  "appointment.start": "daily.event.appointmentStart",
  "appointment.end": "daily.event.appointmentEnd",
  "appointment.new": "daily.event.appointmentNew",
  "appointment.changed": "daily.event.appointmentChanged",
  "appointment.cancelled": "daily.event.appointmentCancelled",
  "phone.locked": "daily.event.phoneLocked",
  "phone.unlocked": "daily.event.phoneUnlocked",
  "phone.firstUse": "daily.event.phoneFirstUse",
  "phone.callStarted": "daily.event.phoneCallStarted",
  "phone.callEnded": "daily.event.phoneCallEnded",
  "phone.charging": "daily.event.phoneCharging",
  "phone.notCharging": "daily.event.phoneNotCharging",
  phoneInUse: "daily.event.phoneInUse",
  battery: "daily.event.battery",
  "phoneContact.lost": "daily.event.contactLost",
  "phoneContact.back": "daily.event.contactBack",
  "focus.on": "daily.event.focusOn",
  "focus.off": "daily.event.focusOff",
  "health.new": "daily.event.healthNew",
  "health.above": "daily.event.healthAbove",
  "health.below": "daily.event.healthBelow",
  "computer.active": "daily.event.computerActive",
  "computer.idle": "daily.event.computerIdle",
  "computer.locked": "daily.event.computerLocked",
  "computer.asleep": "daily.event.computerAsleep",
  "computer.callStarted": "daily.event.computerCallStarted",
  "computer.callEnded": "daily.event.computerCallEnded",
  computerInUse: "daily.event.computerInUse",
  noAnswer: "daily.event.noAnswer",
  "order.failed": "daily.event.orderFailed",
} as const satisfies Record<DailyEventName, DailyKey>;

export const DAILY_CONDITION_TEXT = {
  time: "daily.condition.time",
  days: "daily.condition.days",
  at: "daily.condition.at",
  stayed: "daily.condition.stayed",
  nextAppointment: "daily.condition.nextAppointment",
  phoneUsed: "daily.condition.phoneUsed",
  computerUsed: "daily.condition.computerUsed",
  charging: "daily.condition.charging",
  all: "daily.condition.all",
  any: "daily.condition.any",
  not: "daily.condition.not",
} as const satisfies Record<DailyCondition["kind"], DailyKey>;

const PLAIN_SUMMARY = {
  "appointment.start": "daily.when.appointmentStart",
  "appointment.end": "daily.when.appointmentEnd",
  "appointment.new": "daily.when.appointmentNew",
  "appointment.changed": "daily.when.appointmentChanged",
  "appointment.cancelled": "daily.when.appointmentCancelled",
  "phone.locked": "daily.when.phoneLocked",
  "phone.unlocked": "daily.when.phoneUnlocked",
  "phone.firstUse": "daily.when.phoneFirstUse",
  "phone.callStarted": "daily.when.phoneCallStarted",
  "phone.callEnded": "daily.when.phoneCallEnded",
  "phone.charging": "daily.when.phoneCharging",
  "phone.notCharging": "daily.when.phoneNotCharging",
  "computer.active": "daily.when.computerActive",
  "computer.idle": "daily.when.computerIdle",
  "computer.locked": "daily.when.computerLocked",
  "computer.asleep": "daily.when.computerAsleep",
  "computer.callStarted": "daily.when.computerCallStarted",
  "computer.callEnded": "daily.when.computerCallEnded",
} as const satisfies Partial<Record<DailyEventName, DailyKey>>;

export interface DailyWords {
  t: Translate<DailyMessages>;
  format: Pick<AppFormat, "date" | "number" | "percent">;
}

export function dailyClockText({ format }: Pick<DailyWords, "format">, clock: string): string {
  const [hours = 0, minutes = 0] = clock.split(":").map(Number);
  return format.date(new Date(2000, 0, 1, hours, minutes), { hour: "numeric", minute: "2-digit" });
}

export function dailyEventSummary(
  words: DailyWords,
  event: DailyEvent,
  placeName: (placeId: string) => string | null,
): string {
  const { t, format } = words;
  switch (event.kind) {
    case "place": {
      const place = event.placeId === null ? null : (placeName(event.placeId) ?? t("daily.when.placeGone"));
      if (event.what === "left")
        return place === null ? t("daily.when.placeLeftAny") : t("daily.when.placeLeft", { place });
      return place === null ? t("daily.when.placeArrivedAny") : t("daily.when.placeArrived", { place });
    }
    case "trip":
      return t("daily.when.trip", { duration: dailyDurationText(t, event.minutesBefore) });
    case "appointment":
      return event.what === "before"
        ? t("daily.when.appointmentBefore", { duration: dailyDurationText(t, event.minutes) })
        : t(PLAIN_SUMMARY[`appointment.${event.what}`]);
    case "phone":
      return t(PLAIN_SUMMARY[`phone.${event.what}`]);
    case "phoneInUse":
      return t("daily.when.phoneInUse", { time: dailyClockText(words, event.at) });
    case "battery":
      return t("daily.when.battery", { level: format.percent(event.below / 100) });
    case "phoneContact": {
      const duration = dailyDurationText(t, event.minutes);
      return event.what === "lost"
        ? t("daily.when.contactLost", { duration })
        : t("daily.when.contactBack", { duration });
    }
    case "focus": {
      const { name } = event;
      if (event.what === "on") return name === null ? t("daily.when.focusOn") : t("daily.when.focusOnNamed", { name });
      return name === null ? t("daily.when.focusOff") : t("daily.when.focusOffNamed", { name });
    }
    case "health": {
      const type = dailyHealthTypeText(t, event.type);
      if (event.what === "new" || event.value === null) return t("daily.when.healthNew", { type });
      const value = [format.number(event.value), dailyHealthUnit(event.type)].filter(Boolean).join("\u00a0");
      return event.what === "above"
        ? t("daily.when.healthAbove", { type, value })
        : t("daily.when.healthBelow", { type, value });
    }
    case "computer":
      return t(PLAIN_SUMMARY[`computer.${event.what}`]);
    case "computerInUse":
      return t("daily.when.computerInUse", { time: dailyClockText(words, event.at) });
    case "noAnswer":
      return t("daily.when.noAnswer", { duration: dailyDurationText(t, event.minutes) });
    case "order":
      return t("daily.when.orderFailed");
  }
}
