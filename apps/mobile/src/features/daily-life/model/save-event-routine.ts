import type { DailyEventRoutine, DailyException } from "@openbot/contracts/daily-life";
import { type DailyRoutineContent, withDailyEdits, withExceptionEdits } from "@openbot/team-client/daily-trigger-draft";
import type { MobileAgent, MobileWorkspaceActions } from "@/features/workspace/context/mobile-workspace-context";
import { currentText } from "@/shared/lib/text";

type Workspace = Pick<MobileWorkspaceActions, "dailyLife">;
type Agent = Pick<MobileAgent, "id" | "serverId">;

function store({ dailyLife }: Workspace, agent: Agent, id: string | null, content: DailyRoutineContent) {
  const { name, instruction, active, trigger, exceptions } = content;
  return dailyLife(agent.serverId, (calls) =>
    calls.saveRoutine({ id, agentId: agent.id, name, instruction, active, trigger, exceptions }),
  );
}

function currentRoutines({ dailyLife }: Workspace, { id, serverId }: Agent) {
  return dailyLife(serverId, (calls) => calls.listRoutines({ agentId: id }));
}

export async function addEventRoutine(
  workspace: Workspace,
  agent: Agent,
  content: DailyRoutineContent,
  offeredExceptions: readonly DailyException[],
): Promise<void> {
  const [other] = await currentRoutines(workspace, agent);
  const exceptions = withExceptionEdits(content.exceptions, offeredExceptions, other?.exceptions ?? []);
  await store(workspace, agent, null, { ...content, exceptions });
}

export async function changeEventRoutine(
  workspace: Workspace,
  agent: Agent,
  base: DailyEventRoutine,
  edits: Partial<DailyRoutineContent>,
): Promise<void> {
  const current = (await currentRoutines(workspace, agent)).find(({ id }) => id === base.id);
  if (!current) throw new Error(currentText().t("mobile.agent.info.routineGone"));
  await store(workspace, agent, base.id, withDailyEdits({ ...base, ...edits }, base, current));
}
