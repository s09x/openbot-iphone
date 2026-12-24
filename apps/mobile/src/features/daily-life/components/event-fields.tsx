import { DAILY_LIMITS, type DailyLifeState } from "@openbot/contracts/daily-life";
import { dailyDurationText } from "@openbot/i18n/mobile";
import { Typography } from "heroui-native";
import { useState } from "react";
import { View } from "react-native";
import { useCSSVariable } from "uniwind";
import { SettingsRow } from "@/features/settings/components/settings-content";
import { SheetFormField } from "@/shared/components/sheet-form-field";
import type { SheetFormFieldProps } from "@/shared/components/sheet-form-field.types";
import { useText } from "@/shared/lib/text";
import { Check } from "@/shared/ui/icons";
import { DailyNoteRow, DailyPickerRow } from "./daily-rows";

export type DailyChoicesState = Pick<DailyLifeState, "places" | "calendars" | "healthTypes">;

const DURATIONS = [0, 1, 2, 5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 240, 360, 480, 720, 1_440, 2_880, 10_080];

export function withPositions<T>(items: readonly T[]): { position: number; item: T }[] {
  return items.map((item, position) => ({ position, item }));
}

export function DailyTextField(props: Omit<SheetFormFieldProps, "appearance">) {
  return (
    <View className="p-4">
      <SheetFormField appearance="soft" {...props} />
    </View>
  );
}

export function DurationRow({
  label,
  minutes,
  least = 0,
  disabled,
  onChange,
}: {
  label: string;
  minutes: number;
  least?: number;
  disabled: boolean;
  onChange: (minutes: number) => void;
}) {
  const { t } = useText();
  const options = [...new Set([...DURATIONS, minutes])]
    .filter((option) => option >= least)
    .sort((left, right) => left - right);
  return (
    <DailyPickerRow
      label={label}
      value={minutes}
      options={options.map((option) => ({ value: option, label: dailyDurationText(t, option) }))}
      disabled={disabled}
      onChange={onChange}
    />
  );
}

const ANY = "any";
const NONE = "none";

export function PlaceRow({
  places,
  placeId,
  anyPlace = false,
  disabled,
  onChange,
}: {
  places: DailyLifeState["places"];
  placeId: string | null;
  anyPlace?: boolean;
  disabled: boolean;
  onChange: (placeId: string | null) => void;
}) {
  const { t } = useText();
  if (!anyPlace && places.length === 0) return <DailyNoteRow>{t("mobile.dailyLife.field.noPlaces")}</DailyNoteRow>;
  const known = placeId !== null && places.some(({ id }) => id === placeId);
  const value = known ? `place:${placeId}` : placeId === null && anyPlace ? ANY : NONE;
  return (
    <DailyPickerRow
      label={t("mobile.dailyLife.field.place")}
      value={value}
      options={[
        ...(anyPlace ? [{ value: ANY, label: t("mobile.dailyLife.field.anyPlace") }] : []),
        ...(value === NONE ? [{ value: NONE, label: t("mobile.dailyLife.field.choosePlace") }] : []),
        ...places.map(({ id, name }) => ({ value: `place:${id}`, label: name })),
      ]}
      disabled={disabled}
      onChange={(next) => {
        if (next === ANY) onChange(null);
        else if (next !== NONE) onChange(next.slice("place:".length));
      }}
    />
  );
}

function wordsOf(text: string): string[] {
  const words = text
    .split(",")
    .map((word) => word.trim().slice(0, DAILY_LIMITS.word))
    .filter(Boolean);
  return [...new Set(words)].slice(0, DAILY_LIMITS.words);
}

export function WordsField({
  label,
  placeholder,
  words,
  disabled,
  onChange,
}: {
  label: string;
  placeholder?: string;
  words: readonly string[];
  disabled: boolean;
  onChange: (words: string[]) => void;
}) {
  const { t } = useText();
  const [typed, setTyped] = useState("");
  const kept = words.join(", ");
  return (
    <DailyTextField
      label={label}
      placeholder={placeholder}
      hint={t("mobile.dailyLife.field.wordsHint")}
      value={wordsOf(typed).join(", ") === kept ? typed : kept}
      editable={!disabled}
      onChangeText={(text) => {
        setTyped(text);
        onChange(wordsOf(text));
      }}
    />
  );
}

function numberOf(text: string): number {
  const plain = text.trim().replace(",", ".");
  return /^-?\d+(\.\d+)?$/u.test(plain) ? Number(plain) : Number.NaN;
}

export function LimitField({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: number | null;
  disabled: boolean;
  onChange: (value: number) => void;
}) {
  const [typed, setTyped] = useState("");
  const kept = value ?? Number.NaN;
  return (
    <DailyTextField
      label={label}
      inputMode="decimal"
      value={Object.is(numberOf(typed), kept) ? typed : Number.isFinite(kept) ? String(kept) : ""}
      editable={!disabled}
      onChangeText={(text) => {
        setTyped(text);
        onChange(numberOf(text));
      }}
    />
  );
}

export function AppointmentFields({
  calendars,
  chosen,
  words,
  disabled,
  onChange,
}: {
  calendars: DailyLifeState["calendars"];
  chosen: string[] | null;
  words: string[];
  disabled: boolean;
  onChange: (change: { calendars: string[] | null; words: string[] }) => void;
}) {
  const { t } = useText();
  const accent = String(useCSSVariable("--openbot-accent"));
  const listed = calendars.filter(({ kind }) => kind === "events");
  const setCalendars = (next: string[] | null) => onChange({ calendars: next, words });
  return (
    <>
      <DailyPickerRow
        label={t("mobile.dailyLife.field.calendars")}
        value={chosen === null ? "all" : "chosen"}
        options={[
          { value: "all", label: t("mobile.dailyLife.field.allCalendars") },
          { value: "chosen", label: t("mobile.dailyLife.field.chosenCalendars") },
        ]}
        disabled={disabled}
        onChange={(next) => setCalendars(next === "all" ? null : [])}
      />
      {chosen
        ? listed.map(({ id, title, account }) => {
            const on = chosen.includes(id);
            return (
              <SettingsRow
                key={id}
                multiple
                checked={on}
                disclosure={false}
                disabled={disabled}
                supportingText={account}
                trailing={on ? <Check size={18} color={accent} /> : null}
                onPress={() => setCalendars(on ? chosen.filter((other) => other !== id) : [...chosen, id])}
              >
                <Typography.Paragraph>{title}</Typography.Paragraph>
              </SettingsRow>
            );
          })
        : null}
      <WordsField
        label={t("mobile.dailyLife.field.words")}
        placeholder={t("mobile.dailyLife.field.wordsPlaceholder")}
        words={words}
        disabled={disabled}
        onChange={(next) => onChange({ calendars: chosen, words: next })}
      />
    </>
  );
}
