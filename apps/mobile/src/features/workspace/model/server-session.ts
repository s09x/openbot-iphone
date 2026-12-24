import { type RemoteTeamDirectoryClient, runTeamEffect } from "@openbot/team-client";
import type { SessionEndCause } from "@openbot/team-client/remote-peer";
import { connectedServerId } from "@/features/daily-life/model/phone-status";

export async function endServerSession(
  directory: RemoteTeamDirectoryClient,
  hostId: string,
  sessionId: string,
  cause: SessionEndCause,
): Promise<void> {
  if (cause === "closed" && (await connectedServerId()) === hostId) return;
  await runTeamEffect(directory.endSession(sessionId));
}
