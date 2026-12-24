export const MOBILE_APP_LINK = "openbot://widget";

export const MOBILE_APP_PATHS = { chat: "/chat", workflow: "/workflow", followUps: "/follow-ups" } as const;

function mobileAppUrl(path: string, values: Record<string, string>): string {
  return `${MOBILE_APP_LINK}${path}?${new URLSearchParams(values).toString()}`;
}

export function mobileChatUrl(serverId: string, agentId: string, threadId?: string | null): string {
  return mobileAppUrl(MOBILE_APP_PATHS.chat, {
    server: serverId,
    agent: agentId,
    ...(threadId ? { thread: threadId } : {}),
  });
}

export function mobileWorkflowUrl(serverId: string, workflowId: string): string {
  return mobileAppUrl(MOBILE_APP_PATHS.workflow, { server: serverId, workflow: workflowId });
}

export function mobileFollowUpsUrl(serverId: string): string {
  return mobileAppUrl(MOBILE_APP_PATHS.followUps, { server: serverId });
}
