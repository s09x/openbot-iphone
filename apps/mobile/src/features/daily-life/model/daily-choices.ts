import {
  choosesEvery,
  type DailyLifeSettingsChange,
  type DailyLifeState,
  dailyHealthTypes,
} from "@openbot/contracts/daily-life";
import { dailyHealthTypeText, type MobileTextKey } from "@openbot/i18n/mobile";
import type { MobileText } from "@/shared/lib/text";
import { dailyLife } from "../../../../modules/daily-life";

export type DailyChoiceKind = "calendars" | "reminders" | "health";

export interface DailyChoice {
  id: string;
  name: string;
  detail: string | null;
  on: boolean;
}

export const DAILY_CHOICE_TEXT = {
  calendars: "mobile.dailyLife.choice.calendars",
  reminders: "mobile.dailyLife.choice.reminders",
  health: "mobile.dailyLife.choice.health",
} as const satisfies Record<DailyChoiceKind, MobileTextKey>;

export const DAILY_CHOOSE_TEXT = {
  calendars: "mobile.dailyLife.choose.calendars",
  reminders: "mobile.dailyLife.choose.reminders",
  health: "mobile.dailyLife.choose.health",
} as const satisfies Record<DailyChoiceKind, MobileTextKey>;

type Words = Pick<MobileText, "t" | "format">;

export function healthChoices(
  isThisPhone: boolean,
  chosen: readonly string[],
  { t, format }: Words,
): { type: string; name: string }[] {
  const types =
    isThisPhone && dailyLife.healthTypes.length > 0
      ? [...new Set([...dailyLife.healthTypes, ...chosen])]
      : dailyHealthTypes(chosen);
  return types
    .map((type) => ({ type, name: dailyHealthTypeText(t, type) }))
    .sort((left, right) => left.name.localeCompare(right.name, format.locale));
}

export function dailyChoices(
  kind: DailyChoiceKind,
  state: DailyLifeState,
  isThisPhone: boolean,
  words: Words,
): DailyChoice[] {
  if (kind === "health")
    return healthChoices(isThisPhone, state.healthTypes, words).map(({ type, name }) => ({
      id: type,
      name,
      detail: null,
      on: state.healthTypes.includes(type),
    }));
  return state.calendars
    .filter((calendar) => (calendar.kind === "events" ? "calendars" : "reminders") === kind)
    .map(({ id, title, account, writable, on }) => ({
      id,
      name: title,
      detail:
        [account, writable ? null : words.t("mobile.dailyLife.choice.readOnly")].filter(Boolean).join(" · ") || null,
      on,
    }));
}

export function everyChoice(kind: DailyChoiceKind, state: DailyLifeState): boolean | null {
  if (kind === "health") return null;
  return choosesEvery(state, kind === "calendars" ? "events" : "reminders");
}

export function dailyChoiceChange(kind: DailyChoiceKind, ids: string[], every: boolean): DailyLifeSettingsChange {
  if (kind === "health") return { healthTypes: ids };
  const chosen = every ? null : ids;
  return kind === "calendars" ? { calendars: chosen } : { reminderLists: chosen };
}
