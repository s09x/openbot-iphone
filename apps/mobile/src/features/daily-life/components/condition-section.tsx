import { DAILY_LIMITS, type DailyCondition, type DailyWeekday } from "@openbot/contracts/daily-life";
import { DAILY_CONDITION_TEXT } from "@openbot/i18n/mobile";
import { type ConditionGroup, conditionHeight, fitsBelow } from "@openbot/team-client/daily-trigger-draft";
import { View } from "react-native";
import { RoutineDayChips } from "@/features/agents/components/routine-schedule-fields";
import { RoutineTimePicker } from "@/features/agents/components/routine-schedule-time";
import { SettingsSection } from "@/features/settings/components/settings-content";
import { useText } from "@/shared/lib/text";
import { DailyActionRow, DailyGroupTitle, DailyPickerRow, DailySwitchRow } from "./daily-rows";
import { AppointmentFields, type DailyChoicesState, DurationRow, PlaceRow, withPositions } from "./event-fields";

type SimpleCondition = Exclude<DailyCondition, { kind: "all" | "any" | "not" }>;
type SimpleKind = SimpleCondition["kind"];

const KINDS = [
  "time",
  "days",
  "at",
  "stayed",
  "nextAppointment",
  "phoneUsed",
  "computerUsed",
  "charging",
] as const satisfies readonly SimpleKind[];

const FRESH_GROUP_HEIGHT = 2;
const SUNDAY = 7;

function freshCondition(kind: SimpleKind, { places }: DailyChoicesState): SimpleCondition {
  const placeId = places[0]?.id ?? "";
  switch (kind) {
    case "time":
      return { kind, from: "08:00", to: "20:00" };
    case "days":
      return { kind, days: [1, 2, 3, 4, 5] };
    case "at":
      return { kind, placeId };
    case "stayed":
      return { kind, placeId, minutes: 30 };
    case "nextAppointment":
      return { kind, withinMinutes: 120, before: null, words: [], calendars: null };
    case "phoneUsed":
    case "computerUsed":
      return { kind, withinMinutes: 15 };
    case "charging":
      return { kind, charging: true };
  }
}

function withoutNot(condition: DailyCondition): {
  negated: boolean;
  inner: Exclude<DailyCondition, { kind: "not" }>;
} {
  if (condition.kind === "not") {
    const { negated, inner } = withoutNot(condition.of);
    return { negated: !negated, inner };
  }
  if (condition.kind === "charging" && !condition.charging)
    return { negated: true, inner: { kind: "charging", charging: true } };
  return { negated: false, inner: condition };
}

const withNot = (negated: boolean, inner: DailyCondition): DailyCondition =>
  negated ? { kind: "not", of: inner } : inner;

interface ConditionProps {
  choices: DailyChoicesState;
  disabled: boolean;
}

export function DailyConditionSection({
  group,
  onChange,
  ...shared
}: ConditionProps & { group: ConditionGroup; onChange: (group: ConditionGroup) => void }) {
  return <GroupFields {...shared} group={group} level={1} onChange={onChange} />;
}

function GroupFields({
  group,
  level,
  onChange,
  ...shared
}: ConditionProps & { group: ConditionGroup; level: number; onChange: (group: ConditionGroup) => void }) {
  const { t } = useText();
  const { choices, disabled } = shared;
  const room = group.of.length < DAILY_LIMITS.conditionParts;
  const add = (part: DailyCondition) => onChange({ ...group, of: [...group.of, part] });
  return (
    <View className="gap-3">
      {level === 1 ? <DailyGroupTitle>{t("mobile.dailyLife.condition.title")}</DailyGroupTitle> : null}
      {group.of.length > 1 ? (
        <SettingsSection>
          <DailyPickerRow
            label={t("mobile.dailyLife.condition.join")}
            value={group.kind}
            options={(["all", "any"] as const).map((kind) => ({ value: kind, label: t(DAILY_CONDITION_TEXT[kind]) }))}
            disabled={disabled}
            onChange={(kind) => onChange({ ...group, kind })}
          />
        </SettingsSection>
      ) : null}
      {withPositions(group.of).map(({ position, item: part }) => (
        <PartFields
          key={`${position}:${withoutNot(part).inner.kind}`}
          {...shared}
          part={part}
          level={level}
          onChange={(next) => onChange({ ...group, of: group.of.map((other, at) => (at === position ? next : other)) })}
          onRemove={() => onChange({ ...group, of: group.of.filter((_, at) => at !== position) })}
        />
      ))}
      <SettingsSection>
        <DailyActionRow
          label={t("mobile.dailyLife.condition.add")}
          disabled={disabled || !room}
          onPress={() => add(freshCondition("time", choices))}
        />
        {fitsBelow(level, FRESH_GROUP_HEIGHT) ? (
          <DailyActionRow
            label={t("mobile.dailyLife.condition.addGroup")}
            disabled={disabled || !room}
            onPress={() => add({ kind: "any", of: [freshCondition("time", choices)] })}
          />
        ) : null}
      </SettingsSection>
    </View>
  );
}

function PartFields({
  part,
  level,
  onChange,
  onRemove,
  ...shared
}: ConditionProps & {
  part: DailyCondition;
  level: number;
  onChange: (part: DailyCondition) => void;
  onRemove: () => void;
}) {
  const { t } = useText();
  const { choices, disabled } = shared;
  const { negated, inner } = withoutNot(part);
  const isGroup = inner.kind === "all" || inner.kind === "any";
  const negate =
    negated || fitsBelow(level, conditionHeight(inner) + 1) ? (
      <DailySwitchRow
        label={t("mobile.dailyLife.condition.negate")}
        value={negated}
        disabled={disabled}
        onChange={(on) => onChange(withNot(on, inner))}
      />
    ) : null;
  const remove = (
    <DailyActionRow
      danger
      label={t(isGroup ? "mobile.dailyLife.condition.removeGroup" : "mobile.dailyLife.condition.remove")}
      disabled={disabled}
      onPress={onRemove}
    />
  );
  if (isGroup)
    return (
      <View className="gap-3 border-grouped-border border-l pl-3">
        <GroupFields
          {...shared}
          group={inner}
          level={level + (negated ? 2 : 1)}
          onChange={(next) => onChange(withNot(negated, next))}
        />
        <SettingsSection>
          {negate}
          {remove}
        </SettingsSection>
      </View>
    );
  return (
    <SettingsSection>
      <DailyPickerRow
        label={t("mobile.dailyLife.condition.kind")}
        value={inner.kind}
        options={KINDS.map((kind) => ({ value: kind, label: t(DAILY_CONDITION_TEXT[kind]) }))}
        disabled={disabled}
        onChange={(kind) => onChange(withNot(negated, freshCondition(kind, choices)))}
      />
      <SimpleFields {...shared} condition={inner} onChange={(next) => onChange(withNot(negated, next))} />
      {negate}
      {remove}
    </SettingsSection>
  );
}

function SimpleFields({
  condition,
  choices,
  disabled,
  onChange,
}: ConditionProps & { condition: SimpleCondition; onChange: (condition: SimpleCondition) => void }) {
  const { t } = useText();
  switch (condition.kind) {
    case "time":
      return (
        <>
          <RoutineTimePicker
            label={t("mobile.dailyLife.field.from")}
            time={condition.from}
            disabled={disabled}
            onChange={(from) => onChange({ ...condition, from })}
          />
          <RoutineTimePicker
            label={t("mobile.dailyLife.field.to")}
            time={condition.to}
            disabled={disabled}
            onChange={(to) => onChange({ ...condition, to })}
          />
        </>
      );
    case "days":
      return (
        <RoutineDayChips
          days={condition.days.map((day) => day % SUNDAY)}
          disabled={disabled}
          onChange={(days) => onChange({ ...condition, days: weekdays(days) })}
        />
      );
    case "at":
    case "stayed":
      return (
        <>
          <PlaceRow
            places={choices.places}
            placeId={condition.placeId}
            disabled={disabled}
            onChange={(placeId) => {
              if (placeId !== null) onChange({ ...condition, placeId });
            }}
          />
          {condition.kind === "stayed" ? (
            <DurationRow
              label={t("mobile.dailyLife.field.atLeast")}
              minutes={condition.minutes}
              disabled={disabled}
              onChange={(minutes) => onChange({ ...condition, minutes })}
            />
          ) : null}
        </>
      );
    case "nextAppointment":
      return (
        <>
          <DurationRow
            label={t("mobile.dailyLife.field.startsWithin")}
            minutes={condition.withinMinutes}
            least={1}
            disabled={disabled}
            onChange={(withinMinutes) => onChange({ ...condition, withinMinutes })}
          />
          <DailySwitchRow
            label={t("mobile.dailyLife.field.startsBefore")}
            value={condition.before !== null}
            disabled={disabled}
            onChange={(on) => onChange({ ...condition, before: on ? "12:00" : null })}
          />
          {condition.before === null ? null : (
            <RoutineTimePicker
              label={t("mobile.dailyLife.field.time")}
              time={condition.before}
              disabled={disabled}
              onChange={(before) => onChange({ ...condition, before })}
            />
          )}
          <AppointmentFields
            calendars={choices.calendars}
            chosen={condition.calendars}
            words={condition.words}
            disabled={disabled}
            onChange={(change) => onChange({ ...condition, ...change })}
          />
        </>
      );
    case "phoneUsed":
    case "computerUsed":
      return (
        <DurationRow
          label={t("mobile.dailyLife.field.within")}
          minutes={condition.withinMinutes}
          least={1}
          disabled={disabled}
          onChange={(withinMinutes) => onChange({ ...condition, withinMinutes })}
        />
      );
    case "charging":
      return null;
  }
}

const WEEK: readonly DailyWeekday[] = [1, 2, 3, 4, 5, 6, 7];

function weekdays(days: readonly number[]): DailyWeekday[] {
  return WEEK.filter((day) => days.includes(day % SUNDAY));
}
