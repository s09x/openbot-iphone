import type { DailyEventRoutine } from "@openbot/contracts/daily-life";
import type { RoutineSchedule } from "@openbot/contracts/ipc";
import { routineOnceInstant } from "@openbot/team-client/routine-schedule";
import {
  ROUTINE_EVERY_DAY,
  routineScheduleToDraft,
  sameRoutineDays,
} from "@openbot/team-client/routine-schedule-draft";
import { type QueryKey, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { Typography } from "heroui-native";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { useCSSVariable } from "uniwind";
import { showFailureAlert } from "@/features/analytics/failure-reports";
import { changeEventRoutine } from "@/features/daily-life/model/save-event-routine";
import { useDailyLifeState } from "@/features/daily-life/model/use-daily-life";
import { eventRoutineSummary } from "@/features/daily-life/model/use-event-routines";
import { SettingsRow, SettingsSection } from "@/features/settings/components/settings-content";
import { type MobileAgent, useMobileWorkspaceActions } from "@/features/workspace/context/mobile-workspace-context";
import { haptics } from "@/shared/lib/haptics";
import { type MobileText, useText } from "@/shared/lib/text";
import { AlarmClock, CircleCheck, type OpenBotIcon, Webhook, Zap } from "@/shared/ui/icons";
import { isWebhookRoutine, type RoutineRecord, saveRoutineActive } from "./agent-record-editor";
import { RoutineActiveSwitch } from "./routine-active-switch";
import { routineEndText, routineEndTimePassed } from "./routine-end-time";
import { routineDaysText } from "./routine-schedule-fields";
import { TRIGGER_TEXT } from "./routine-trigger-picker";

export function AgentRoutines({
  agent,
  routines,
  eventRoutines,
  queryKey,
}: {
  agent: MobileAgent;
  routines: RoutineRecord[];
  eventRoutines: DailyEventRoutine[];
  queryKey: QueryKey;
}) {
  const text = useText();
  const { t, errorMessage } = text;
  const places = useDailyLifeState(agent.serverId, eventRoutines.length > 0).state?.places ?? [];
  const workspace = useMobileWorkspaceActions();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<ReadonlyMap<string, boolean>>(new Map());

  function setActive({ id }: { id: string }, active: boolean, save: () => Promise<unknown>) {
    if (pending.has(id)) return;
    void haptics.selection();
    setPending((current) => new Map(current).set(id, active));
    save()
      .then(() => {
        void haptics.notification("success");
        return queryClient.invalidateQueries({ queryKey });
      })
      .catch((cause: unknown) => {
        showFailureAlert(
          cause,
          "routine",
          t("mobile.agent.record.changeFailedTitle"),
          errorMessage(cause, t("mobile.agent.record.saveFailed")),
        );
      })
      .finally(() =>
        setPending((current) => {
          const next = new Map(current);
          next.delete(id);
          return next;
        }),
      );
  }

  const cardOf = (routine: { id: string; active: boolean }, save: (active: boolean) => Promise<unknown>) => ({
    active: pending.get(routine.id) ?? routine.active,
    busy: pending.has(routine.id),
    onActiveChange: (active: boolean) => setActive(routine, active, () => save(active)),
    onPress: () =>
      router.push({
        pathname: "/agent-info/[agentId]/routine",
        params: { agentId: agent.id, serverId: agent.serverId, recordId: routine.id },
      }),
  });

  return (
    <>
      {routines.map((routine) => (
        <RoutineRecordCard
          key={routine.id}
          routine={routine}
          {...cardOf(routine, (active) =>
            saveRoutineActive(workspace, { kind: "agent", id: agent.id }, agent.serverId, routine, active),
          )}
        />
      ))}
      {eventRoutines.map((routine) => (
        <RoutineCard
          key={routine.id}
          name={routine.name}
          summary={eventRoutineSummary(
            routine,
            (placeId) => places.find(({ id }) => id === placeId)?.name ?? null,
            text,
          )}
          icon={Zap}
          {...cardOf(routine, (active) => changeEventRoutine(workspace, agent, routine, { active }))}
        />
      ))}
      <SettingsSection>
        {!routines.length && !eventRoutines.length ? (
          <SettingsRow>
            <Typography.Paragraph className="text-grouped-secondary">
              {t("mobile.agent.info.noRoutines")}
            </Typography.Paragraph>
          </SettingsRow>
        ) : null}
        <SettingsRow
          onPress={() =>
            router.push({
              pathname: "/agent-info/[agentId]/routine",
              params: { agentId: agent.id, serverId: agent.serverId },
            })
          }
        >
          <Typography.Paragraph>{t("mobile.agent.info.addRoutine")}</Typography.Paragraph>
        </SettingsRow>
      </SettingsSection>
    </>
  );
}

function RoutineRecordCard({
  routine,
  ...card
}: Pick<RoutineCardProps, "active" | "busy" | "onActiveChange" | "onPress"> & { routine: RoutineRecord }) {
  const text = useText();
  const completed = routineCompleted(routine);
  const endPassed = routineEndTimePassed(routine);
  const summary = [routineSummary(routine, completed, text), routineEndText(routine, text)]
    .filter((part) => part !== null)
    .join(" · ");
  return (
    <RoutineCard
      {...card}
      name={routine.name}
      summary={summary}
      icon={completed ? CircleCheck : isWebhookRoutine(routine) ? Webhook : AlarmClock}
      hint={endPassed ? text.t("mobile.agent.record.endTime.resumeHint") : undefined}
      locked={completed || endPassed}
    />
  );
}

interface RoutineCardProps {
  name: string;
  summary: string;
  icon: OpenBotIcon;
  hint?: string;
  active: boolean;
  busy: boolean;
  locked?: boolean;
  onActiveChange: (active: boolean) => void;
  onPress: () => void;
}

function RoutineCard({
  name,
  summary,
  icon: Icon,
  hint,
  active,
  busy,
  locked = false,
  onActiveChange,
  onPress,
}: RoutineCardProps) {
  const [success, muted] = useCSSVariable(["--openbot-success-text", "--openbot-text-grouped-secondary"]);
  return (
    <SettingsSection>
      <View className="flex-row items-center gap-3 pr-4">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${name}, ${summary}`}
          className="min-h-12 min-w-0 flex-1 flex-row items-center gap-3 py-3 pl-4"
          style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
          onPress={() => {
            void haptics.impact("soft");
            onPress();
          }}
        >
          <Icon size={20} color={String(active ? success : muted)} />
          <View className="min-w-0 flex-1 gap-1">
            <Typography.Paragraph numberOfLines={1}>{name}</Typography.Paragraph>
            <Typography.Paragraph type="body-xs" numberOfLines={2} className="text-grouped-secondary">
              {summary}
            </Typography.Paragraph>
            {hint ? (
              <Typography.Paragraph type="body-xs" numberOfLines={2} className="text-grouped-secondary">
                {hint}
              </Typography.Paragraph>
            ) : null}
          </View>
        </Pressable>
        <RoutineActiveSwitch label={name} value={active} disabled={busy || locked} onValueChange={onActiveChange} />
      </View>
    </SettingsSection>
  );
}

function routineSchedule(routine: RoutineRecord): RoutineSchedule | null {
  return "schedule" in routine.trigger ? routine.trigger.schedule : null;
}

function routineCompleted(routine: RoutineRecord): boolean {
  const schedule = routineSchedule(routine);
  if (routine.active || schedule?.kind !== "once") return false;
  return Date.parse(routine.updatedAt) >= routineOnceInstant(schedule, routine.timezone).getTime();
}

function routineSummary(routine: RoutineRecord, completed: boolean, text: MobileText): string {
  const { t, format } = text;
  const schedule = routineSchedule(routine);
  if (!schedule) return t(TRIGGER_TEXT.webhook.title);
  const clock = (time: string) => {
    const [hour = 0, minute = 0] = time.split(":").map(Number);
    return format.date(Date.UTC(2000, 0, 1, hour, minute), { hour: "numeric", minute: "2-digit", timeZone: "UTC" });
  };
  const draft = routineScheduleToDraft(schedule);
  const someDays =
    "days" in draft && !sameRoutineDays(draft.days, ROUTINE_EVERY_DAY) ? routineDaysText(draft.days, text) : null;
  const parts = [draft.kind === "daily" && someDays ? someDays : t(TRIGGER_TEXT[draft.kind].title)];
  if (draft.kind === "hourly" && someDays) parts.push(someDays);
  if (schedule.kind === "once") {
    const [year = 0, month = 1, day = 1] = schedule.date.split("-").map(Number);
    parts.push(
      format.date(Date.UTC(year, month - 1, day, 12), { month: "short", day: "numeric", timeZone: "UTC" }),
      clock(schedule.time),
    );
  } else if (schedule.kind === "weekly") {
    parts.push(format.date(new Date(2024, 0, 7 + schedule.weekday), { weekday: "long" }), clock(schedule.time));
  } else if (draft.kind === "daily" || draft.kind === "monthly") {
    parts.push(clock(draft.time));
  }
  if (completed) parts.unshift(t("mobile.server.routines.status.completed"));
  return parts.join(" · ");
}
