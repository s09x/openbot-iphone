import type { DailyAbility, DailyAccessGrant, DailyAccessLevel, DailyLifeState } from "@openbot/contracts/daily-life";
import { DAILY_ABILITY_TEXT, DAILY_LEVEL_TEXT, DAILY_RISK_TEXT, dailyLevelsOf } from "@openbot/i18n/mobile";
import { router, useLocalSearchParams } from "expo-router";
import { Typography } from "heroui-native";
import { SettingsContent, SettingsRow, SettingsSection } from "@/features/settings/components/settings-content";
import { useMobileWorkspaceSelector } from "@/features/workspace/context/mobile-workspace-context";
import { useText } from "@/shared/lib/text";
import { DailyNoteRow, DailyPickerRow } from "../components/daily-rows";
import { DailyServerContent } from "../components/daily-server-content";
import { usePhoneStatus } from "../model/phone-status";
import { useDailyLifeChange } from "../model/use-daily-life";
import { askPermission, isThisPhone } from "../model/use-phone-connection";

const READ_ABILITIES = [
  "place",
  "phone",
  "calendar.read",
  "reminders.read",
  "contacts",
  "health.read",
  "computer.state",
  "context",
] as const satisfies readonly DailyAbility[];

const ACT_ABILITIES = [
  "calendar.write",
  "reminders.write",
  "health.write",
  "alarm",
  "message",
  "message.critical",
  "computer.files",
  "computer.full",
  "routines.self",
] as const satisfies readonly DailyAbility[];

export function DailyLifeAccessScreen() {
  const { serverId } = useLocalSearchParams<{ serverId: string }>();
  return (
    <DailyServerContent serverId={serverId}>
      {(state) => <AccessList serverId={serverId} access={state.access} />}
    </DailyServerContent>
  );
}

function AccessList({ serverId, access }: { serverId: string; access: readonly DailyAccessGrant[] }) {
  const { t } = useText();
  const agents = useMobileWorkspaceSelector((workspace) => workspace.agents);
  const listed = agents.filter((agent) => agent.serverId === serverId);
  const summary = (agentId: string) => {
    const count = (level: DailyAccessLevel) =>
      access.filter((grant) => grant.agentId === agentId && grant.level === level).length;
    const [on, ask] = [count("on"), count("ask")];
    return [
      on > 0 ? t("mobile.dailyLife.access.on", { count: on }) : null,
      ask > 0 ? t("mobile.dailyLife.access.ask", { count: ask }) : null,
    ]
      .filter((part) => part !== null)
      .join(" · ");
  };
  return (
    <SettingsContent>
      <SettingsSection footer={t("mobile.dailyLife.access.levels")}>
        {listed.length === 0 ? <DailyNoteRow>{t("mobile.dailyLife.access.noAgents")}</DailyNoteRow> : null}
        {listed.map((agent) => (
          <SettingsRow
            key={agent.id}
            supportingText={summary(agent.id) || t("mobile.dailyLife.access.none")}
            onPress={() =>
              router.push({ pathname: "/settings/daily-life-agent", params: { serverId, agentId: agent.id } })
            }
          >
            <Typography.Paragraph>{agent.name}</Typography.Paragraph>
          </SettingsRow>
        ))}
      </SettingsSection>
    </SettingsContent>
  );
}

export function DailyLifeAgentScreen() {
  const { serverId, agentId } = useLocalSearchParams<{ serverId: string; agentId: string }>();
  return (
    <DailyServerContent serverId={serverId}>
      {(state, online) => <AgentAccess serverId={serverId} agentId={agentId} state={state} online={online} />}
    </DailyServerContent>
  );
}

function AgentAccess({
  serverId,
  agentId,
  state,
  online,
}: {
  serverId: string;
  agentId: string;
  state: DailyLifeState;
  online: boolean;
}) {
  const { t } = useText();
  const status = usePhoneStatus();
  const { pending, failure, run, apply } = useDailyLifeChange(serverId);
  const healthOn = state.phone?.sources.some(({ source, on }) => source === "health" && on) ?? false;
  const levelOf = (ability: DailyAbility): DailyAccessLevel =>
    state.access.find((grant) => grant.agentId === agentId && grant.ability === ability)?.level ?? "off";
  const setLevel = (ability: DailyAbility, level: DailyAccessLevel) =>
    run(async () => {
      const changed = await apply((calls) => calls.setAccess({ agentId, ability, level }));
      if (ability === "health.write" && level !== "off" && healthOn && isThisPhone(changed, status, serverId))
        await askPermission("health", changed);
    });
  const row = (ability: DailyAbility) => {
    const risk = DAILY_RISK_TEXT[ability];
    return (
      <DailyPickerRow
        key={ability}
        label={t(DAILY_ABILITY_TEXT[ability])}
        description={risk ? t(risk) : undefined}
        value={levelOf(ability)}
        options={dailyLevelsOf(ability).map((level) => ({ value: level, label: t(DAILY_LEVEL_TEXT[level]) }))}
        disabled={!online || pending}
        onChange={(level) => void setLevel(ability, level)}
      />
    );
  };
  return (
    <SettingsContent>
      <SettingsSection title={t("mobile.dailyLife.access.read")} failure={failure}>
        {READ_ABILITIES.map(row)}
      </SettingsSection>
      <SettingsSection title={t("mobile.dailyLife.access.act")} footer={t("mobile.dailyLife.access.levels")}>
        {ACT_ABILITIES.map(row)}
      </SettingsSection>
    </SettingsContent>
  );
}
