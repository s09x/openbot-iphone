import type { DailyEvent } from "@openbot/contracts/daily-life";
import { DAILY_EVENT_TEXT, dailyEventName, dailyHealthUnit } from "@openbot/i18n/mobile";
import { EVENT_GROUPS, eventGroupOf, eventNamed } from "@openbot/team-client/daily-event-choices";
import type { ReactNode } from "react";
import { RoutineTimePicker } from "@/features/agents/components/routine-schedule-time";
import { SettingsSection } from "@/features/settings/components/settings-content";
import { useText } from "@/shared/lib/text";
import { healthChoices } from "../model/daily-choices";
import { DailyPickerRow } from "./daily-rows";
import {
  AppointmentFields,
  type DailyChoicesState,
  DailyTextField,
  DurationRow,
  LimitField,
  PlaceRow,
} from "./event-fields";

const BATTERY_LEVELS = [5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90];
const TIMES = [1, 2, 3, 4, 5, 10];
const FOCUS_NAME_LIMIT = 100;

export function DailyEventSection({
  event,
  choices,
  header,
  disabled,
  onChange,
}: {
  event: DailyEvent;
  choices: DailyChoicesState;
  header: ReactNode;
  disabled: boolean;
  onChange: (event: DailyEvent) => void;
}) {
  const { t } = useText();
  const name = dailyEventName(event);
  const groupId = eventGroupOf(name);
  const group = EVENT_GROUPS.find(({ id }) => id === groupId);
  return (
    <SettingsSection title={t("mobile.agent.record.whenToRun")}>
      {header}
      <DailyPickerRow
        label={t("mobile.dailyLife.trigger.about")}
        value={groupId}
        options={EVENT_GROUPS.map(({ id, title }) => ({ value: id, label: t(title) }))}
        disabled={disabled}
        onChange={(id) => {
          const first = EVENT_GROUPS.find((candidate) => candidate.id === id)?.events[0];
          if (first && id !== groupId) onChange(eventNamed(first, event));
        }}
      />
      <DailyPickerRow
        label={t("mobile.dailyLife.trigger.event")}
        value={name}
        options={(group?.events ?? []).map((option) => ({ value: option, label: t(DAILY_EVENT_TEXT[option]) }))}
        disabled={disabled}
        onChange={(next) => onChange(eventNamed(next, event))}
      />
      <EventOptions event={event} choices={choices} disabled={disabled} onChange={onChange} />
    </SettingsSection>
  );
}

function EventOptions({
  event,
  choices,
  disabled,
  onChange,
}: {
  event: DailyEvent;
  choices: DailyChoicesState;
  disabled: boolean;
  onChange: (event: DailyEvent) => void;
}) {
  const text = useText();
  const { t, format } = text;
  switch (event.kind) {
    case "place":
      return (
        <PlaceRow
          anyPlace
          places={choices.places}
          placeId={event.placeId}
          disabled={disabled}
          onChange={(placeId) => onChange({ ...event, placeId })}
        />
      );
    case "trip":
      return (
        <DurationRow
          label={t("mobile.dailyLife.field.tripWithin")}
          minutes={event.minutesBefore}
          least={1}
          disabled={disabled}
          onChange={(minutesBefore) => onChange({ ...event, minutesBefore })}
        />
      );
    case "appointment":
      return (
        <>
          {event.what === "before" ? (
            <DurationRow
              label={t("mobile.dailyLife.field.before")}
              minutes={event.minutes}
              least={1}
              disabled={disabled}
              onChange={(minutes) => onChange({ ...event, minutes })}
            />
          ) : null}
          <AppointmentFields
            calendars={choices.calendars}
            chosen={event.calendars}
            words={event.words}
            disabled={disabled}
            onChange={(change) => onChange({ ...event, ...change })}
          />
        </>
      );
    case "phoneInUse":
    case "computerInUse":
      return (
        <RoutineTimePicker
          label={t("mobile.dailyLife.field.time")}
          time={event.at}
          disabled={disabled}
          onChange={(at) => onChange({ ...event, at })}
        />
      );
    case "battery":
      return (
        <DailyPickerRow
          label={t("mobile.dailyLife.field.batteryBelow")}
          value={event.below}
          options={[...new Set([...BATTERY_LEVELS, event.below])]
            .sort((left, right) => left - right)
            .map((level) => ({ value: level, label: format.percent(level / 100) }))}
          disabled={disabled}
          onChange={(below) => onChange({ ...event, below })}
        />
      );
    case "phoneContact":
      return (
        <DurationRow
          label={t("mobile.dailyLife.field.silentFor")}
          minutes={event.minutes}
          least={10}
          disabled={disabled}
          onChange={(minutes) => onChange({ ...event, minutes })}
        />
      );
    case "focus":
      return (
        <DailyTextField
          label={t("mobile.dailyLife.field.focus")}
          placeholder={t("mobile.dailyLife.field.anyFocus")}
          value={event.name ?? ""}
          editable={!disabled}
          maxLength={FOCUS_NAME_LIMIT}
          onChangeText={(name) => onChange({ ...event, name: name.trim() ? name : null })}
        />
      );
    case "health": {
      const unit = dailyHealthUnit(event.type);
      return (
        <>
          <DailyPickerRow
            label={t("mobile.dailyLife.field.healthType")}
            value={event.type}
            options={healthChoices(true, [...choices.healthTypes, event.type], text).map(({ type, name }) => ({
              value: type,
              label: name,
            }))}
            disabled={disabled}
            onChange={(type) => onChange({ ...event, type })}
          />
          {event.what === "new" ? null : (
            <LimitField
              label={unit ? t("mobile.dailyLife.field.limitUnit", { unit }) : t("mobile.dailyLife.field.limit")}
              value={event.value}
              disabled={disabled}
              onChange={(value) => onChange({ ...event, value })}
            />
          )}
        </>
      );
    }
    case "noAnswer":
      return (
        <>
          <DurationRow
            label={t("mobile.dailyLife.field.answerWithin")}
            minutes={event.minutes}
            least={1}
            disabled={disabled}
            onChange={(minutes) => onChange({ ...event, minutes })}
          />
          <DailyPickerRow
            label={t("mobile.dailyLife.field.answerTimes")}
            value={event.times}
            options={[...new Set([...TIMES, event.times])]
              .sort((left, right) => left - right)
              .map((times) => ({ value: times, label: format.number(times) }))}
            disabled={disabled}
            onChange={(times) => onChange({ ...event, times })}
          />
        </>
      );
    default:
      return null;
  }
}
