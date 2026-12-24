import {
  DAILY_LIMITS,
  DAILY_LOUDNESS,
  type DailyAction,
  type DailyEvent,
  type DailyException,
} from "@openbot/contracts/daily-life";
import { DAILY_LOUDNESS_HINT, DAILY_LOUDNESS_TEXT, type MobileTextKey } from "@openbot/i18n/mobile";
import {
  alarmActionFor,
  type DailyTriggerDraft,
  dailyAlarmAlwaysPast,
  dailyDraftRunsOnPhone,
} from "@openbot/team-client/daily-trigger-draft";
import { Typography } from "heroui-native";
import { View } from "react-native";
import { useCSSVariable } from "uniwind";
import { clockOf, localInstant, sameHourTomorrow } from "@/features/agents/components/routine-end-time";
import { RoutineDatePicker, RoutineTimePicker } from "@/features/agents/components/routine-schedule-time";
import { SettingsRow, SettingsSection } from "@/features/settings/components/settings-content";
import { localDay } from "@/shared/lib/local-day";
import { useText } from "@/shared/lib/text";
import { Check } from "@/shared/ui/icons";
import { dailyTimeText } from "../model/daily-time";
import { DailyActionRow, DailyGroupTitle, DailyNoteRow, DailyPickerRow, DailySwitchRow } from "./daily-rows";
import { DailyTextField, DurationRow, WordsField, withPositions } from "./event-fields";

const FIELDS = "{subject}, {room}, {time}, {minutes}, {place}";

const ACTION_TEXT = {
  agent: "mobile.dailyLife.action.agent",
  message: "mobile.dailyLife.action.message",
  alarm: "mobile.dailyLife.action.alarm",
} as const satisfies Record<DailyAction["kind"], MobileTextKey>;

function freshAction(kind: DailyAction["kind"], event: DailyEvent): DailyAction {
  if (kind === "alarm") return alarmActionFor(event);
  return kind === "agent" ? { kind } : { kind, title: "", text: "", loud: "normal" };
}

interface SectionProps {
  draft: DailyTriggerDraft;
  disabled: boolean;
  onChange: (change: Partial<DailyTriggerDraft>) => void;
}

export function DailyActionSection({ draft, disabled, onChange }: SectionProps) {
  const { t } = useText();
  const accent = String(useCSSVariable("--openbot-accent"));
  const { action } = draft;
  const problem = dailyAlarmAlwaysPast(draft) ? t("daily.action.alarmPast") : null;
  return (
    <SettingsSection
      title={t("mobile.dailyLife.action.title")}
      failure={problem === null ? null : { message: problem, cause: undefined }}
      footer={action.kind === "agent" ? undefined : t("mobile.dailyLife.action.fields", { fields: FIELDS })}
    >
      {(["agent", "message", "alarm"] as const).map((kind) => (
        <SettingsRow
          key={kind}
          checked={kind === action.kind}
          disclosure={false}
          disabled={disabled}
          trailing={kind === action.kind ? <Check size={18} color={accent} /> : null}
          onPress={() => {
            if (kind !== action.kind) onChange({ action: freshAction(kind, draft.event) });
          }}
        >
          <Typography.Paragraph>{t(ACTION_TEXT[kind])}</Typography.Paragraph>
        </SettingsRow>
      ))}
      {action.kind === "message" ? (
        <MessageFields action={action} disabled={disabled} onChange={(next) => onChange({ action: next })} />
      ) : null}
      {action.kind === "alarm" ? (
        <AlarmFields action={action} disabled={disabled} onChange={(next) => onChange({ action: next })} />
      ) : null}
      {dailyDraftRunsOnPhone(draft) ? (
        <DailySwitchRow
          label={t("mobile.dailyLife.action.onPhone")}
          value={draft.onPhone}
          disabled={disabled}
          onChange={(onPhone) => onChange({ onPhone })}
        />
      ) : null}
    </SettingsSection>
  );
}

function MessageFields({
  action,
  disabled,
  onChange,
}: {
  action: Extract<DailyAction, { kind: "message" }>;
  disabled: boolean;
  onChange: (action: DailyAction) => void;
}) {
  const { t } = useText();
  return (
    <>
      <DailyTextField
        label={t("mobile.dailyLife.action.messageTitle")}
        value={action.title}
        editable={!disabled}
        maxLength={DAILY_LIMITS.title}
        onChangeText={(title) => onChange({ ...action, title })}
      />
      <DailyTextField
        multiline
        label={t("mobile.dailyLife.action.messageText")}
        value={action.text}
        editable={!disabled}
        maxLength={DAILY_LIMITS.text}
        onChangeText={(text) => onChange({ ...action, text })}
      />
      <DailyPickerRow
        label={t("mobile.dailyLife.action.loudness")}
        description={t(DAILY_LOUDNESS_HINT[action.loud])}
        value={action.loud}
        options={DAILY_LOUDNESS.map((loud) => ({ value: loud, label: t(DAILY_LOUDNESS_TEXT[loud]) }))}
        disabled={disabled}
        onChange={(loud) => onChange({ ...action, loud })}
      />
    </>
  );
}

function AlarmFields({
  action,
  disabled,
  onChange,
}: {
  action: Extract<DailyAction, { kind: "alarm" }>;
  disabled: boolean;
  onChange: (action: DailyAction) => void;
}) {
  const { t } = useText();
  const before = action.inMinutes === null;
  const minutes = action.inMinutes ?? action.minutesBeforeAppointment ?? 0;
  const ring = (isBefore: boolean, value: number) =>
    onChange({
      ...action,
      minutesBeforeAppointment: isBefore ? value : null,
      inMinutes: isBefore ? null : value,
    });
  return (
    <>
      <DailyTextField
        label={t("mobile.dailyLife.action.alarmLabel")}
        value={action.label}
        editable={!disabled}
        maxLength={DAILY_LIMITS.title}
        onChangeText={(label) => onChange({ ...action, label })}
      />
      <DailyPickerRow
        label={t("mobile.dailyLife.action.rings")}
        value={before ? "before" : "after"}
        options={[
          { value: "before", label: t("mobile.dailyLife.action.ringsBefore") },
          { value: "after", label: t("mobile.dailyLife.action.ringsIn") },
        ]}
        disabled={disabled}
        onChange={(next) => ring(next === "before", minutes)}
      />
      <DurationRow
        label={t("mobile.dailyLife.action.ringsHow")}
        minutes={minutes}
        disabled={disabled}
        onChange={(next) => ring(before, next)}
      />
    </>
  );
}

export function DailyMoreSection({ draft, disabled, onChange }: SectionProps) {
  const { t } = useText();
  return (
    <SettingsSection title={t("mobile.dailyLife.more.title")}>
      <DurationRow
        label={t("mobile.dailyLife.more.late")}
        minutes={draft.lateMinutes}
        disabled={disabled}
        onChange={(lateMinutes) => onChange({ lateMinutes })}
      />
      <DailyPickerRow
        label={t("mobile.dailyLife.more.blind")}
        value={draft.blind}
        options={[
          { value: "skip", label: t("mobile.dailyLife.more.blindSkip") },
          { value: "run", label: t("mobile.dailyLife.more.blindRun") },
        ]}
        disabled={disabled}
        onChange={(blind) => onChange({ blind })}
      />
      <DurationRow
        label={t("mobile.dailyLife.more.again")}
        minutes={draft.againMinutes}
        disabled={disabled}
        onChange={(againMinutes) => onChange({ againMinutes })}
      />
    </SettingsSection>
  );
}

export function DailyExceptionSections({ draft, disabled, onChange }: SectionProps) {
  const { t } = useText();
  const { exceptions } = draft;
  const room = exceptions.length < DAILY_LIMITS.exceptions;
  const set = (next: DailyException[]) => onChange({ exceptions: next });
  return (
    <View className="gap-3">
      <DailyGroupTitle>{t("mobile.dailyLife.exception.title")}</DailyGroupTitle>
      {withPositions(exceptions).map(({ position, item: exception }) => (
        <SettingsSection key={`${position}:${exception.kind}`}>
          <ExceptionFields
            exception={exception}
            disabled={disabled}
            onChange={(next) => set(exceptions.map((other, at) => (at === position ? next : other)))}
          />
          <DailyActionRow
            danger
            label={t("mobile.dailyLife.exception.remove")}
            disabled={disabled}
            onPress={() => set(exceptions.filter((_, at) => at !== position))}
          />
        </SettingsSection>
      ))}
      <SettingsSection footer={t("mobile.dailyLife.exception.shared")}>
        <DailyActionRow
          label={t("mobile.dailyLife.exception.addWords")}
          disabled={disabled || !room}
          onPress={() => set([...exceptions, { kind: "words", words: [] }])}
        />
        <DailyActionRow
          label={t("mobile.dailyLife.exception.addPause")}
          disabled={disabled || !room}
          onPress={() => set([...exceptions, { kind: "until", until: sameHourTomorrow() }])}
        />
      </SettingsSection>
    </View>
  );
}

function ExceptionFields({
  exception,
  disabled,
  onChange,
}: {
  exception: DailyException;
  disabled: boolean;
  onChange: (exception: DailyException) => void;
}) {
  const text = useText();
  const { t } = text;
  switch (exception.kind) {
    case "words":
      return (
        <WordsField
          label={t("mobile.dailyLife.exception.words")}
          words={exception.words}
          disabled={disabled}
          onChange={(words) => onChange({ ...exception, words })}
        />
      );
    case "until": {
      const until = new Date(exception.until);
      const [day, clock] = [localDay(until), clockOf(until)];
      const set = (nextDay: string, nextClock: string) =>
        onChange({ kind: "until", until: localInstant(nextDay, nextClock) });
      return (
        <>
          <DailyNoteRow>{t("mobile.dailyLife.exception.until")}</DailyNoteRow>
          <RoutineDatePicker date={day} disabled={disabled} onChange={(next) => set(next, clock)} />
          <RoutineTimePicker time={clock} disabled={disabled} onChange={(next) => set(day, next)} />
        </>
      );
    }
    case "occurrence":
      return (
        <DailyNoteRow>
          {exception.occurrenceAt === null
            ? t("mobile.dailyLife.exception.occurrence")
            : t("mobile.dailyLife.exception.occurrenceOn", { date: dailyTimeText(exception.occurrenceAt, text) })}
        </DailyNoteRow>
      );
    case "series":
      return <DailyNoteRow>{t("mobile.dailyLife.exception.series")}</DailyNoteRow>;
  }
}
