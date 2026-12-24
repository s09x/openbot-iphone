import type {
  DailyAction,
  DailyCondition,
  DailyEvent,
  DailyException,
  DailyTrigger,
} from "@openbot/contracts/daily-life";
import { DAILY_LIMITS } from "@openbot/contracts/daily-life";
import { isDailyException, isDailyTrigger } from "@openbot/contracts/daily-life-checks";
import { dailyTriggerRunsOnPhone } from "@openbot/contracts/daily-triggers";

export type ConditionGroup = Extract<DailyCondition, { kind: "all" | "any" }>;

export interface DailyRoutineDetails {
  trigger: DailyTrigger;
  exceptions: DailyException[];
}

export interface DailyTriggerDraft extends Omit<DailyTrigger, "condition"> {
  conditions: ConditionGroup;
  exceptions: DailyException[];
}

export const NEW_DAILY_TRIGGER: DailyTriggerDraft = {
  event: { kind: "place", what: "left", placeId: null },
  conditions: { kind: "all", of: [] },
  exceptions: [],
  action: { kind: "agent" },
  onPhone: false,
  lateMinutes: 15,
  blind: "skip",
  againMinutes: 0,
};

function asGroup(condition: DailyCondition | null): ConditionGroup {
  if (condition === null) return { kind: "all", of: [] };
  return condition.kind === "all" || condition.kind === "any" ? condition : { kind: "all", of: [condition] };
}

function fromGroup(group: ConditionGroup): DailyCondition | null {
  const parts = group.of.flatMap((part) => cleaned(part) ?? []);
  return parts.length > 1 ? { kind: group.kind, of: parts } : (parts[0] ?? null);
}

const whole = (minutes: number | null) => (minutes === null ? null : Math.round(minutes));

function cleanedEvent(event: DailyEvent): DailyEvent {
  switch (event.kind) {
    case "trip":
      return { ...event, minutesBefore: Math.round(event.minutesBefore) };
    case "appointment":
    case "phoneContact":
    case "noAnswer":
      return { ...event, minutes: Math.round(event.minutes) };
    case "focus":
      return { ...event, name: event.name?.trim() || null };
    default:
      return event;
  }
}

function cleanedAction(action: DailyAction): DailyAction {
  if (action.kind !== "alarm") return action;
  const { minutesBeforeAppointment, inMinutes } = action;
  return { ...action, minutesBeforeAppointment: whole(minutesBeforeAppointment), inMinutes: whole(inMinutes) };
}

function cleaned(condition: DailyCondition): DailyCondition | null {
  if (condition.kind === "all" || condition.kind === "any") return fromGroup(condition);
  if (condition.kind === "stayed") return { ...condition, minutes: Math.round(condition.minutes) };
  if (condition.kind === "nextAppointment" || condition.kind === "phoneUsed" || condition.kind === "computerUsed")
    return { ...condition, withinMinutes: Math.round(condition.withinMinutes) };
  if (condition.kind !== "not") return condition;
  const inner = cleaned(condition.of);
  return inner?.kind === "not" ? inner.of : inner && { kind: "not", of: inner };
}

export function dailyTriggerDraft({ trigger, exceptions }: DailyRoutineDetails): DailyTriggerDraft {
  const { condition, ...rest } = trigger;
  return structuredClone({ ...rest, conditions: asGroup(condition && cleaned(condition)), exceptions });
}

export function dailyTriggerOf({ conditions, exceptions, ...rest }: DailyTriggerDraft): DailyRoutineDetails {
  const trigger = {
    ...rest,
    event: cleanedEvent(rest.event),
    action: cleanedAction(rest.action),
    lateMinutes: Math.round(rest.lateMinutes),
    againMinutes: Math.round(rest.againMinutes),
    condition: fromGroup(conditions),
  };
  return {
    trigger: { ...trigger, onPhone: trigger.onPhone && dailyTriggerRunsOnPhone(trigger) },
    exceptions: exceptions.filter((exception) => exception.kind !== "words" || exception.words.length > 0),
  };
}

function limitMissing({ event }: DailyTrigger): boolean {
  return event.kind === "health" && event.what !== "new" && !Number.isFinite(event.value);
}

function choosesNoCalendar(chosen: DailyEvent | DailyCondition | null): boolean {
  if (chosen === null) return false;
  if (chosen.kind === "all" || chosen.kind === "any") return chosen.of.some(choosesNoCalendar);
  if (chosen.kind === "not") return choosesNoCalendar(chosen.of);
  return (chosen.kind === "appointment" || chosen.kind === "nextAppointment") && chosen.calendars?.length === 0;
}

const LATER_ALARM_MINUTES = 10;
const EARLIER_ALARM_MINUTES = 30;
const OVER_AT_THE_EVENT: ReadonlySet<string> = new Set(["start", "end"]);

function minutesToAppointment(event: DailyEvent): number | null {
  if (event.kind === "trip") return event.minutesBefore;
  if (event.kind !== "appointment") return null;
  if (event.what === "before") return event.minutes;
  return OVER_AT_THE_EVENT.has(event.what) ? 0 : null;
}

export function alarmActionFor(event: DailyEvent): Extract<DailyAction, { kind: "alarm" }> {
  const left = minutesToAppointment(event);
  if (left === null || left < 2)
    return { kind: "alarm", label: "", minutesBeforeAppointment: null, inMinutes: LATER_ALARM_MINUTES };
  const minutesBeforeAppointment = Math.min(EARLIER_ALARM_MINUTES, Math.floor(left / 2));
  return { kind: "alarm", label: "", minutesBeforeAppointment, inMinutes: null };
}

export function dailyAlarmAlwaysPast({ event, action }: Pick<DailyTrigger, "event" | "action">): boolean {
  if (action.kind !== "alarm") return false;
  if (action.minutesBeforeAppointment === null) return action.inMinutes !== null && Math.round(action.inMinutes) < 1;
  const left = minutesToAppointment(event);
  return left !== null && action.minutesBeforeAppointment >= left;
}

export function dailyDraftValid(draft: DailyTriggerDraft): boolean {
  const { trigger, exceptions } = dailyTriggerOf(draft);
  if (dailyAlarmAlwaysPast(trigger)) return false;
  if (limitMissing(trigger) || choosesNoCalendar(trigger.event) || choosesNoCalendar(trigger.condition)) return false;
  return isDailyTrigger(trigger) && exceptions.every(isDailyException);
}

export function dailyDraftRunsOnPhone(draft: DailyTriggerDraft): boolean {
  return dailyTriggerRunsOnPhone(dailyTriggerOf(draft).trigger);
}

export function conditionHeight(condition: DailyCondition): number {
  if (condition.kind === "not") return 1 + conditionHeight(condition.of);
  if (condition.kind === "all" || condition.kind === "any")
    return 1 + Math.max(0, ...condition.of.map(conditionHeight));
  return 1;
}

export function conditionCount(condition: DailyCondition | null): number {
  if (condition === null) return 0;
  if (condition.kind === "not") return conditionCount(condition.of);
  if (condition.kind === "all" || condition.kind === "any")
    return condition.of.reduce((sum, part) => sum + conditionCount(part), 0);
  return 1;
}

export const fitsBelow = (level: number, height: number) => level + height <= DAILY_LIMITS.conditionDepth;

export interface DailyRoutineContent extends DailyRoutineDetails {
  name: string;
  instruction: string;
  active: boolean;
}

const sameValue = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);

function triggerChanged({ trigger }: DailyRoutineDetails, base: DailyRoutineDetails): boolean {
  return !sameValue(trigger, base.trigger) && !sameValue(trigger, dailyTriggerOf(dailyTriggerDraft(base)).trigger);
}

export function withExceptionEdits(
  edited: readonly DailyException[],
  base: readonly DailyException[],
  current: readonly DailyException[],
): DailyException[] {
  const without = (list: readonly DailyException[], others: readonly DailyException[]) =>
    list.filter((exception) => !others.some((other) => sameValue(other, exception)));
  return [...without(current, without(base, edited)), ...without(without(edited, base), current)];
}

export function withDailyEdits(
  edited: DailyRoutineContent,
  base: DailyRoutineContent,
  current: DailyRoutineContent,
): DailyRoutineContent {
  return {
    name: edited.name === base.name ? current.name : edited.name,
    instruction: edited.instruction === base.instruction ? current.instruction : edited.instruction,
    active: edited.active === base.active ? current.active : edited.active,
    trigger: triggerChanged(edited, base) ? edited.trigger : current.trigger,
    exceptions: withExceptionEdits(edited.exceptions, base.exceptions, current.exceptions),
  };
}
