import type { DailyLifeState } from "@openbot/contracts/daily-life";
import type { MobileTextKey } from "@openbot/i18n/mobile";
import type { DailyLifeCalls } from "@openbot/team-client/daily-life-requests";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Effect } from "effect";
import { useIsFocused } from "expo-router/react-navigation";
import { useRef, useState } from "react";
import { useQueryScope } from "@/features/auth/context/mobile-session-context";
import {
  useMobileWorkspaceActions,
  useMobileWorkspaceSelector,
} from "@/features/workspace/context/mobile-workspace-context";
import { queryKeys } from "@/features/workspace/model/query-keys";
import { serverRowState } from "@/features/workspace/model/server-row-state";
import { showsOnline } from "@/features/workspace/model/server-status";
import { haptics } from "@/shared/lib/haptics";
import { useSaveFailure } from "@/shared/lib/save-failure";
import { useText } from "@/shared/lib/text";
import { contactServer, usePhoneStatus } from "./phone-status";

const READ_AGAIN_MS = 10_000;

type Failure = { readonly cause: unknown };
type Change = (calls: DailyLifeCalls<Failure>) => Effect.Effect<DailyLifeState, Failure>;

export interface DailyLifeServer {
  id: string;
  name: string;
  online: boolean;
}

export function useDailyLifeServers(): DailyLifeServer[] {
  return useMobileWorkspaceSelector(
    (workspace) =>
      workspace.servers.flatMap(({ id, name }) => {
        const state = serverRowState(workspace, id, (checks) => checks.canUseDailyLife(id));
        return state === "hidden" ? [] : [{ id, name, online: state === "enabled" }];
      }),
    (before, after) => JSON.stringify(before) === JSON.stringify(after),
  );
}

export function useMissingServerText(): MobileTextKey {
  return useMobileWorkspaceSelector(({ servers, knownServerChecks }) => {
    const isUnknown =
      servers.length > 0 && servers.every((server) => !showsOnline(server) && !knownServerChecks(server.id));
    if (!isUnknown) return "mobile.dailyLife.noServer";
    return servers.some(({ state }) => state === "connecting") ? "common.connecting" : "mobile.dailyLife.offline";
  });
}

export function useDailyAccount(): string {
  const [apiUrl, userId] = useQueryScope();
  return `${apiUrl}:${userId}`;
}

export function useCachedDailyLife(serverId: string): DailyLifeState | null {
  const scope = useQueryScope();
  const { data } = useQuery<DailyLifeState>({ queryKey: queryKeys.dailyLife(scope, serverId), enabled: false });
  return data ?? null;
}

export function useDailyLifeState(serverId: string, wanted = true) {
  const scope = useQueryScope();
  const workspace = useMobileWorkspaceActions();
  const focused = useIsFocused();
  const online = useDailyLifeServers().some((server) => server.id === serverId && server.online);
  const query = useQuery({
    queryKey: queryKeys.dailyLife(scope, serverId),
    queryFn: () => workspace.dailyLife(serverId, (calls) => calls.read()),
    enabled: wanted && online,
    refetchInterval: focused ? READ_AGAIN_MS : false,
    retry: false,
  });
  return { online, query, state: query.data ?? null };
}

export function useDailyLifeChange(serverId: string) {
  const { t, errorMessage } = useText();
  const scope = useQueryScope();
  const client = useQueryClient();
  const workspace = useMobileWorkspaceActions();
  const phone = usePhoneStatus();
  const { failure, fail, clear } = useSaveFailure();
  const [pending, setPending] = useState(false);
  const lock = useRef(false);

  async function run(action: () => Promise<void>): Promise<boolean> {
    if (lock.current) return false;
    lock.current = true;
    setPending(true);
    clear();
    try {
      await action();
      return true;
    } catch (cause) {
      fail(cause, errorMessage(cause, t("mobile.dailyLife.changeFailed")));
      return false;
    } finally {
      lock.current = false;
      setPending(false);
    }
  }

  async function apply(change: Change): Promise<DailyLifeState> {
    const queryKey = queryKeys.dailyLife(scope, serverId);
    await client.cancelQueries({ queryKey, exact: true });
    const state = await workspace.dailyLife(serverId, change);
    client.setQueryData(queryKey, state);
    if (phone?.serverId === serverId) void contactServer();
    return state;
  }

  async function save(change: Change): Promise<DailyLifeState | null> {
    let saved: DailyLifeState | null = null;
    await run(async () => {
      saved = await apply(change);
      void haptics.notification("success");
    });
    return saved;
  }

  return { pending, failure, run, apply, save };
}
