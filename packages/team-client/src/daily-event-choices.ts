import type { DailyEvent } from "@openbot/contracts/daily-life";
import type { DailyEventName } from "@openbot/i18n";

export type EventGroupId = "place" | "calendar" | "phone" | "health" | "computer" | "agent";

export interface EventGroup {
  id: EventGroupId;
  title: `daily.eventGroup.${EventGroupId}`;
  events: readonly DailyEventName[];
}

export const EVENT_GROUPS: readonly EventGroup[] = [
  { id: "place", title: "daily.eventGroup.place", events: ["place.left", "place.arrived"] },
  {
    id: "calendar",
    title: "daily.eventGroup.calendar",
    events: [
      "appointment.before",
      "appointment.start",
      "appointment.end",
      "appointment.new",
      "appointment.changed",
      "appointment.cancelled",
      "trip",
    ],
  },
  {
    id: "phone",
    title: "daily.eventGroup.phone",
    events: [
      "phone.unlocked",
      "phone.locked",
      "phone.firstUse",
      "phoneInUse",
      "phone.callStarted",
      "phone.callEnded",
      "phone.charging",
      "phone.notCharging",
      "battery",
      "focus.on",
      "focus.off",
      "phoneContact.lost",
      "phoneContact.back",
    ],
  },
  { id: "health", title: "daily.eventGroup.health", events: ["health.new", "health.above", "health.below"] },
  {
    id: "computer",
    title: "daily.eventGroup.computer",
    events: [
      "computer.active",
      "computer.idle",
      "computer.locked",
      "computer.asleep",
      "computerInUse",
      "computer.callStarted",
      "computer.callEnded",
    ],
  },
  { id: "agent", title: "daily.eventGroup.agent", events: ["noAnswer", "order.failed"] },
];

export function eventGroupOf(name: DailyEventName): EventGroupId {
  return EVENT_GROUPS.find((group) => group.events.includes(name))?.id ?? "place";
}

const place = (what: Extract<DailyEvent, { kind: "place" }>["what"]): DailyEvent => ({
  kind: "place",
  what,
  placeId: null,
});
const appointment = (what: Extract<DailyEvent, { kind: "appointment" }>["what"]): DailyEvent => ({
  kind: "appointment",
  what,
  minutes: 30,
  calendars: null,
  words: [],
});
const phone = (what: Extract<DailyEvent, { kind: "phone" }>["what"]): DailyEvent => ({ kind: "phone", what });
const computer = (what: Extract<DailyEvent, { kind: "computer" }>["what"]): DailyEvent => ({ kind: "computer", what });

const FRESH_EVENTS = {
  "place.left": place("left"),
  "place.arrived": place("arrived"),
  trip: { kind: "trip", minutesBefore: 60 },
  "appointment.before": appointment("before"),
  "appointment.start": appointment("start"),
  "appointment.end": appointment("end"),
  "appointment.new": appointment("new"),
  "appointment.changed": appointment("changed"),
  "appointment.cancelled": appointment("cancelled"),
  "phone.locked": phone("locked"),
  "phone.unlocked": phone("unlocked"),
  "phone.firstUse": phone("firstUse"),
  "phone.callStarted": phone("callStarted"),
  "phone.callEnded": phone("callEnded"),
  "phone.charging": phone("charging"),
  "phone.notCharging": phone("notCharging"),
  phoneInUse: { kind: "phoneInUse", at: "00:00" },
  battery: { kind: "battery", below: 20 },
  "phoneContact.lost": { kind: "phoneContact", what: "lost", minutes: 60 },
  "phoneContact.back": { kind: "phoneContact", what: "back", minutes: 60 },
  "focus.on": { kind: "focus", what: "on", name: null },
  "focus.off": { kind: "focus", what: "off", name: null },
  "health.new": { kind: "health", type: "sleep", what: "new", value: null },
  "health.above": { kind: "health", type: "heartRate", what: "above", value: Number.NaN },
  "health.below": { kind: "health", type: "heartRate", what: "below", value: Number.NaN },
  "computer.active": computer("active"),
  "computer.idle": computer("idle"),
  "computer.locked": computer("locked"),
  "computer.asleep": computer("asleep"),
  "computer.callStarted": computer("callStarted"),
  "computer.callEnded": computer("callEnded"),
  computerInUse: { kind: "computerInUse", at: "00:00" },
  noAnswer: { kind: "noAnswer", minutes: 60, times: 1 },
  "order.failed": { kind: "order", what: "failed" },
} as const satisfies Record<DailyEventName, DailyEvent>;

export function eventNamed(name: DailyEventName, before: DailyEvent): DailyEvent {
  const fresh: DailyEvent = FRESH_EVENTS[name];
  if (fresh.kind === "place" && before.kind === "place") return { ...fresh, placeId: before.placeId };
  if (fresh.kind === "appointment" && before.kind === "appointment")
    return { ...before, what: fresh.what, minutes: fresh.minutes };
  return fresh;
}
