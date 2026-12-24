import type { DailyEventRoutine } from "@openbot/contracts/daily-life";
import { dailyEventSummary } from "@openbot/i18n/mobile";
import { conditionCount } from "@openbot/team-client/daily-trigger-draft";
import { useQuery } from "@tanstack/react-query";
import { routineQueryOptions } from "@/features/agents/components/use-event-routines";
import { useQueryScope } from "@/features/auth/context/mobile-session-context";
import {
  type MobileAgent,
  useMobileWorkspaceActions,
  useMobileWorkspaceSelector,
} from "@/features/workspace/context/mobile-workspace-context";
import { queryKeys } from "@/features/workspace/model/query-keys";
import type { MobileText } from "@/shared/lib/text";

export function useDailyRoutines({ id, serverId }: Pick<MobileAgent, "id" | "serverId">, shown: boolean) {
  const scope = useQueryScope();
  const workspace = useMobileWorkspaceActions();
  const enabled = useMobileWorkspaceSelector((current) => shown && current.canUseDailyLife(serverId));
  const query = useQuery({
    enabled,
    ...routineQueryOptions,
    queryKey: queryKeys.agentDailyRoutines(scope, serverId, id),
    queryFn: () => workspace.dailyLife(serverId, (calls) => calls.listRoutines({ agentId: id })),
  });
  return { enabled, query, routines: query.data ?? [] };
}

export function eventRoutineSummary(
  { trigger }: DailyEventRoutine,
  placeName: (placeId: string) => string | null,
  text: MobileText,
): string {
  const event = dailyEventSummary(text, trigger.event, placeName);
  const conditions = conditionCount(trigger.condition);
  return conditions === 0
    ? event
    : `${event} · ${text.t("mobile.dailyLife.trigger.conditions", { count: conditions })}`;
}
