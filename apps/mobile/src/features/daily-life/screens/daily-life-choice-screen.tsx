import type { DailyLifeState } from "@openbot/contracts/daily-life";
import { Stack, useLocalSearchParams } from "expo-router";
import { Typography } from "heroui-native";
import { useState } from "react";
import { useCSSVariable } from "uniwind";
import { SettingsContent, SettingsRow, SettingsSection } from "@/features/settings/components/settings-content";
import { SheetSaveAction } from "@/shared/components/sheet-save-action";
import { haptics } from "@/shared/lib/haptics";
import { useText } from "@/shared/lib/text";
import { useDiscardGuard } from "@/shared/lib/use-discard-guard";
import { Check } from "@/shared/ui/icons";
import { DailyNoteRow } from "../components/daily-rows";
import { DailyServerContent } from "../components/daily-server-content";
import { DAILY_CHOICE_TEXT, type DailyChoiceKind, dailyChoiceChange, dailyChoices } from "../model/daily-choices";
import { usePhoneStatus } from "../model/phone-status";
import { useDailyLifeChange } from "../model/use-daily-life";
import { askPermission, isThisPhone } from "../model/use-phone-connection";

export function DailyLifeChoiceScreen() {
  const { serverId, kind } = useLocalSearchParams<{ serverId: string; kind: DailyChoiceKind }>();
  const { t } = useText();
  return (
    <>
      <Stack.Screen options={{ title: t(DAILY_CHOICE_TEXT[kind]) }} />
      <DailyServerContent serverId={serverId}>
        {(state, online) => <ChoiceList serverId={serverId} kind={kind} state={state} online={online} />}
      </DailyServerContent>
    </>
  );
}

function ChoiceList({
  serverId,
  kind,
  state,
  online,
}: {
  serverId: string;
  kind: DailyChoiceKind;
  state: DailyLifeState;
  online: boolean;
}) {
  const text = useText();
  const { t } = text;
  const accent = String(useCSSVariable("--openbot-accent"));
  const status = usePhoneStatus();
  const { pending, failure, run, apply } = useDailyLifeChange(serverId);
  const choices = dailyChoices(kind, state, isThisPhone(state, status, serverId), text);
  const saved = choices.filter(({ on }) => on).map(({ id }) => id);
  const [draft, setDraft] = useState<readonly string[] | null>(null);
  const chosen = draft ?? saved;
  const dirty = chosen.length !== saved.length || chosen.some((id) => !saved.includes(id));
  useDiscardGuard(dirty || pending, { busy: () => pending });
  const save = () =>
    run(async () => {
      const changed = await apply((calls) => calls.changeSettings(dailyChoiceChange(kind, [...chosen])));
      setDraft(null);
      void haptics.notification("success");
      if (kind === "health" && isThisPhone(changed, status, serverId)) await askPermission("health", changed);
    });
  return (
    <SettingsContent>
      <SheetSaveAction dirty={dirty} canSave={online} pending={pending} onSave={() => void save()} />
      <SettingsSection failure={failure}>
        {choices.length === 0 ? <DailyNoteRow>{t("mobile.dailyLife.choice.none")}</DailyNoteRow> : null}
        {choices.map(({ id, name, detail }) => {
          const on = chosen.includes(id);
          return (
            <SettingsRow
              key={id}
              multiple
              checked={on}
              disclosure={false}
              disabled={!online || pending}
              supportingText={detail ?? undefined}
              trailing={on ? <Check size={18} color={accent} /> : null}
              onPress={() => setDraft(on ? chosen.filter((other) => other !== id) : [...chosen, id])}
            >
              <Typography.Paragraph>{name}</Typography.Paragraph>
            </SettingsRow>
          );
        })}
      </SettingsSection>
    </SettingsContent>
  );
}
