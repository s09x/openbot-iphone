import type { DailyLifeState, DailySource, DailySourceState } from "@openbot/contracts/daily-life";
import { DAILY_PERMISSION_TEXT, DAILY_SOURCE_TEXT } from "@openbot/i18n/mobile";
import type { DailyLifeCalls } from "@openbot/team-client/daily-life-requests";
import { Effect } from "effect";
import { router } from "expo-router";
import { Typography } from "heroui-native";
import { Linking } from "react-native";
import { SettingsGroupRow, SettingsRow, SettingsSection } from "@/features/settings/components/settings-content";
import { useText } from "@/shared/lib/text";
import { DAILY_CHOOSE_TEXT, type DailyChoiceKind, dailyChoices, everyChoice } from "../model/daily-choices";
import { dailyTimeText } from "../model/daily-time";
import type { DailyLifeStatus } from "../model/phone-status";
import { useDailyLifeChange } from "../model/use-daily-life";
import { askPermission } from "../model/use-phone-connection";
import { DailyActionRow, DailyNoteRow, DailySwitchRow } from "./daily-rows";

const CHOICES: Partial<Record<DailySource, DailyChoiceKind>> = {
  calendar: "calendars",
  reminders: "reminders",
  health: "health",
};

function switchSource<E>(calls: DailyLifeCalls<E>, source: DailySource, on: boolean) {
  return Effect.flatMap(calls.read(), ({ phone }) => {
    const others = (phone?.sources ?? []).filter((item) => item.on && item.source !== source);
    return calls.changeSettings({ sources: [...others.map((item) => item.source), ...(on ? [source] : [])] });
  });
}

export function DailySourcesSection({
  serverId,
  state,
  status,
  online,
}: {
  serverId: string;
  state: DailyLifeState;
  status: DailyLifeStatus | null;
  online: boolean;
}) {
  const { t } = useText();
  const { pending, failure, run, apply } = useDailyLifeChange(serverId);
  if (!state.phone) return null;
  const { sources } = state.phone;
  const turn = (source: DailySource, on: boolean) =>
    void run(async () => {
      const changed = await apply((calls) => switchSource(calls, source, on));
      if (!on || source === "focus") return;
      if (source === "health" && changed.healthTypes.length === 0)
        router.push({ pathname: "/settings/daily-life-choice", params: { serverId, kind: "health" } });
      else if (status) await askPermission(source, changed);
    });
  return (
    <SettingsSection title={t("mobile.dailyLife.sources.title")} failure={failure}>
      {sources.map((item) => (
        <SourceRows
          key={item.source}
          item={status?.sources.find(({ source }) => source === item.source) ?? item}
          on={item.on}
          serverId={serverId}
          state={state}
          status={status}
          disabled={!online || pending}
          onChange={(on) => turn(item.source, on)}
          onAllow={() => void run(() => askPermission(item.source, state))}
        />
      ))}
    </SettingsSection>
  );
}

function SourceRows({
  item,
  on,
  serverId,
  state,
  status,
  disabled,
  onChange,
  onAllow,
}: {
  item: Pick<DailySourceState, "source" | "permission" | "lastValueAt">;
  on: boolean;
  serverId: string;
  state: DailyLifeState;
  status: DailyLifeStatus | null;
  disabled: boolean;
  onChange: (on: boolean) => void;
  onAllow: () => void;
}) {
  const text = useText();
  const { t } = text;
  const { source, permission, lastValueAt } = item;
  const name = t(DAILY_SOURCE_TEXT[source]);
  const kind = CHOICES[source];
  const waitsForFilter = on && source === "focus" && permission === "notAsked";
  const needsAnswer =
    on && permission === "notAsked" && source !== "focus" && (source !== "health" || state.healthTypes.length > 0);
  const missing = () => {
    if (permission === "unsupported") return t(DAILY_PERMISSION_TEXT.unsupported);
    if (!on || permission === "allowed" || waitsForFilter) return null;
    return permission === "notAsked" && !status
      ? t("mobile.dailyLife.sources.openApp")
      : t(DAILY_PERMISSION_TEXT[permission]);
  };
  const lastValue = lastValueAt
    ? t("mobile.dailyLife.sources.lastValue", { when: dailyTimeText(lastValueAt, text) })
    : on
      ? t("mobile.dailyLife.sources.noValue")
      : null;
  return (
    <>
      <DailySwitchRow
        label={name}
        supportingText={[missing(), lastValue].filter(Boolean).join(" · ") || undefined}
        value={on}
        disabled={disabled || permission === "unsupported"}
        onChange={onChange}
      />
      {on && kind ? (
        <SettingsGroupRow>
          <ChoiceRow kind={kind} serverId={serverId} state={state} isOwn={status !== null} />
        </SettingsGroupRow>
      ) : null}
      {on && source === "location" && status?.approximateLocation ? (
        <SettingsGroupRow>
          <DailyNoteRow>{t("mobile.dailyLife.sources.approximate")}</DailyNoteRow>
        </SettingsGroupRow>
      ) : null}
      {on && source === "location" && status?.backgroundRefreshOff ? (
        <SettingsGroupRow>
          <DailyNoteRow>{t("mobile.dailyLife.sources.backgroundOff")}</DailyNoteRow>
        </SettingsGroupRow>
      ) : null}
      {waitsForFilter ? (
        <SettingsGroupRow>
          <DailyNoteRow>{t("mobile.dailyLife.sources.focusFilter")}</DailyNoteRow>
        </SettingsGroupRow>
      ) : null}
      {status && needsAnswer ? (
        <SettingsGroupRow>
          <DailyActionRow
            label={t("mobile.dailyLife.sources.allow", { source: name })}
            disabled={disabled}
            onPress={onAllow}
          />
        </SettingsGroupRow>
      ) : null}
      {status && on && (permission === "denied" || permission === "limited" || waitsForFilter) ? (
        <SettingsGroupRow>
          <DailyActionRow
            label={t("mobile.dailyLife.sources.openSettings")}
            onPress={() => void Linking.openSettings()}
          />
        </SettingsGroupRow>
      ) : null}
    </>
  );
}

function ChoiceRow({
  kind,
  serverId,
  state,
  isOwn,
}: {
  kind: DailyChoiceKind;
  serverId: string;
  state: DailyLifeState;
  isOwn: boolean;
}) {
  const text = useText();
  const { t } = text;
  const choices = dailyChoices(kind, state, isOwn, text);
  const chosen = choices.filter(({ on }) => on).length;
  const summary = () => {
    if (everyChoice(kind, state)) return t("daily.choice.all");
    return chosen === 0
      ? t("mobile.dailyLife.sources.noneChosen")
      : t("mobile.dailyLife.sources.chosen", { chosen, total: choices.length });
  };
  return (
    <SettingsRow
      value={summary()}
      onPress={() => router.push({ pathname: "/settings/daily-life-choice", params: { serverId, kind } })}
    >
      <Typography.Paragraph>{t(DAILY_CHOOSE_TEXT[kind])}</Typography.Paragraph>
    </SettingsRow>
  );
}
