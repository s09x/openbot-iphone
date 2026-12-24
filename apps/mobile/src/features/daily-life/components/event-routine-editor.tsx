import { DAILY_LIMITS, type DailyEventRoutine, type DailyException } from "@openbot/contracts/daily-life";
import { INPUT_LIMITS } from "@openbot/contracts/input-limits";
import {
  type DailyTriggerDraft,
  dailyDraftValid,
  dailyTriggerDraft,
  dailyTriggerOf,
  NEW_DAILY_TRIGGER,
} from "@openbot/team-client/daily-trigger-draft";
import { Typography } from "heroui-native";
import type { ReactNode } from "react";
import { useState } from "react";
import { View } from "react-native";
import { useRecordAction } from "@/features/agents/components/agent-record-editor";
import { SettingsSection } from "@/features/settings/components/settings-content";
import { type MobileAgent, useMobileWorkspaceActions } from "@/features/workspace/context/mobile-workspace-context";
import { SaveError } from "@/shared/components/save-error";
import { SheetFormField } from "@/shared/components/sheet-form-field";
import { SheetSaveAction } from "@/shared/components/sheet-save-action";
import { showConfirmSheet } from "@/shared/lib/state-feedback";
import { useText } from "@/shared/lib/text";
import { addEventRoutine, changeEventRoutine } from "../model/save-event-routine";
import { useDailyLifeState } from "../model/use-daily-life";
import { useFormExit } from "../model/use-form-exit";
import { DailyActionSection, DailyExceptionSections, DailyMoreSection } from "./action-sections";
import { DailyConditionSection } from "./condition-section";
import { DailyActionRow, DailySwitchRow } from "./daily-rows";
import { DailyEventSection } from "./event-section";
import { FiringHistory } from "./firing-history";

const NO_CHOICES = { places: [], calendars: [], healthTypes: [] };

interface TypedText {
  name: string;
  instruction: string;
}

interface EventRoutineDraft extends TypedText {
  trigger: DailyTriggerDraft;
}

const NOTHING_TYPED: TypedText = { name: "", instruction: "" };

export function EventRoutineEditor({
  agent,
  routine,
  available,
  start = NOTHING_TYPED,
  exceptions = [],
  header,
}: {
  agent: Pick<MobileAgent, "id" | "serverId">;
  routine?: DailyEventRoutine;
  available: boolean;
  start?: TypedText;
  exceptions?: DailyException[];
  header?: (typed: TypedText) => ReactNode;
}) {
  const { t } = useText();
  const workspace = useMobileWorkspaceActions();
  const action = useRecordAction();
  const testRun = useRecordAction(undefined, "mobile.agent.record.testFailed");
  const [testStarted, setTestStarted] = useState(false);
  const { online, state } = useDailyLifeState(agent.serverId);
  const choices = state ?? NO_CHOICES;
  const [base, setBase] = useState(routine);
  const [offered, setOffered] = useState(exceptions);
  const [edited, setEdited] = useState<EventRoutineDraft | null>(null);
  const known = edited ? base : routine;
  const saved: EventRoutineDraft = known
    ? { name: known.name, instruction: known.instruction, trigger: dailyTriggerDraft(known) }
    : { ...NOTHING_TYPED, trigger: { ...NEW_DAILY_TRIGGER, exceptions: edited ? offered : exceptions } };
  const draft = edited ?? (known ? saved : { ...saved, ...start });
  const { name, instruction, trigger } = draft;
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const { finished, finish } = useFormExit(dirty, action.pending);
  const disabled = !available || !online || action.pending || finished;
  const edit = (change: Partial<EventRoutineDraft>) => {
    if (!edited) {
      setBase(routine);
      setOffered(exceptions);
    }
    setEdited({ ...draft, ...change });
  };
  const editTrigger = (change: Partial<DailyTriggerDraft>) => edit({ trigger: { ...trigger, ...change } });
  const works = trigger.action.kind === "agent";
  const valid = Boolean(name.trim()) && (!works || Boolean(instruction.trim())) && dailyDraftValid(trigger);

  const save = () => {
    const typed = { name: name.trim(), instruction: instruction.trim(), ...dailyTriggerOf(trigger) };
    return action.run(
      () =>
        base
          ? changeEventRoutine(workspace, agent, base, typed)
          : addEventRoutine(workspace, agent, { ...typed, active: true }, offered),
      () => (base ? setEdited(null) : finish()),
    );
  };

  return (
    <View className="gap-5">
      <SheetFormField
        appearance="soft"
        label={t("mobile.agent.record.routineName")}
        placeholder={t("mobile.agent.record.routineNamePlaceholder")}
        value={name}
        editable={!disabled}
        maxLength={DAILY_LIMITS.name}
        onChangeText={(next) => edit({ name: next })}
      />
      {works ? (
        <SheetFormField
          appearance="soft"
          multiline
          label={t("mobile.agent.record.routineInstructions")}
          placeholder={t("mobile.agent.record.agentInstructionsPlaceholder")}
          value={instruction}
          editable={!disabled}
          maxLength={Math.min(DAILY_LIMITS.text, INPUT_LIMITS.routineInstruction)}
          onChangeText={(next) => edit({ instruction: next })}
        />
      ) : null}
      <DailyEventSection
        event={trigger.event}
        choices={choices}
        header={header?.({ name, instruction })}
        disabled={disabled}
        onChange={(event) => editTrigger({ event })}
      />
      <DailyConditionSection
        group={trigger.conditions}
        choices={choices}
        disabled={disabled}
        onChange={(conditions) => editTrigger({ conditions })}
      />
      <DailyActionSection draft={trigger} disabled={disabled} onChange={editTrigger} />
      <DailyExceptionSections draft={trigger} disabled={disabled} onChange={editTrigger} />
      <DailyMoreSection draft={trigger} disabled={disabled} onChange={editTrigger} />
      <SheetSaveAction dirty={dirty} canSave={!disabled && valid} pending={action.pending} onSave={() => void save()} />
      {routine ? (
        <SettingsSection>
          <DailySwitchRow
            label={t("mobile.agent.record.enabled")}
            value={routine.active}
            disabled={disabled || dirty}
            onChange={(active) => void action.run(() => changeEventRoutine(workspace, agent, routine, { active }))}
          />
          <DailyActionRow
            label={t(testRun.pending ? "mobile.agent.record.testStarting" : "mobile.agent.record.testRun")}
            disabled={disabled || dirty || testRun.pending}
            onPress={() => {
              setTestStarted(false);
              void testRun.run(
                () => workspace.testAgentRoutine(agent.id, routine.id, agent.serverId),
                () => setTestStarted(true),
              );
            }}
          />
          <DailyActionRow
            danger
            label={t("mobile.agent.record.deleteRoutine")}
            disabled={disabled}
            onPress={() =>
              showConfirmSheet(
                t("mobile.agent.record.deleteRoutineTitle"),
                t("mobile.agent.record.deleteRoutineBody"),
                [
                  { text: t("common.cancel"), style: "cancel" },
                  {
                    text: t("common.delete"),
                    style: "destructive",
                    onPress: () =>
                      void action.run(
                        () => workspace.dailyLife(agent.serverId, (calls) => calls.removeRoutine({ id: routine.id })),
                        finish,
                      ),
                  },
                ],
              )
            }
          />
        </SettingsSection>
      ) : null}
      {testStarted ? (
        <Typography.Paragraph accessibilityLiveRegion="polite">
          {t("mobile.agent.record.testStarted")}
        </Typography.Paragraph>
      ) : null}
      <SaveError error={testRun.error} cause={testRun.cause} />
      <SaveError error={action.error} cause={action.cause} />
      {routine ? <FiringHistory serverId={agent.serverId} agentId={agent.id} routineId={routine.id} /> : null}
    </View>
  );
}
