import type { DailyCondition, DailyEvent, DailyTrigger } from "./daily-life";

const APPOINTMENT_TIMES: ReadonlySet<string> = new Set(["before", "start", "end"]);
const PHONE_CHANGES: ReadonlySet<string> = new Set(["locked", "unlocked", "charging", "notCharging"]);
const PHONE_CONDITIONS: ReadonlySet<DailyCondition["kind"]> = new Set([
  "time",
  "days",
  "at",
  "nextAppointment",
  "charging",
]);

function phoneSeesEvent(event: DailyEvent): boolean {
  if (event.kind === "appointment") return APPOINTMENT_TIMES.has(event.what);
  if (event.kind === "phone") return PHONE_CHANGES.has(event.what);
  return event.kind === "place" || event.kind === "battery";
}

function phoneChecksCondition(condition: DailyCondition): boolean {
  if (condition.kind === "not") return phoneChecksCondition(condition.of);
  if (condition.kind === "all" || condition.kind === "any") return condition.of.every(phoneChecksCondition);
  return PHONE_CONDITIONS.has(condition.kind);
}

export function dailyTriggerRunsOnPhone({ event, condition, action }: DailyTrigger): boolean {
  return action.kind !== "agent" && phoneSeesEvent(event) && (condition === null || phoneChecksCondition(condition));
}
