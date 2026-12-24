import { isIdentifier } from "../ipc-bounded-values";
import { isDynamicRecord } from "../runtime-values";

export interface MessagePostedEvent {
  type: "message-posted";
  agentId: string;
  threadId: string;
  messageId: string;
}

export function isMessagePostedEvent(value: unknown): value is MessagePostedEvent {
  return (
    isDynamicRecord(value) &&
    value.type === "message-posted" &&
    isIdentifier(value.agentId) &&
    isIdentifier(value.threadId) &&
    isIdentifier(value.messageId)
  );
}

export function messagePostedEvent(value: unknown): MessagePostedEvent | null {
  if (!isDynamicRecord(value) || value.type !== "message-posted") return null;
  if (!isMessagePostedEvent(value)) throw new Error("Invalid posted message.");
  const { type, agentId, threadId, messageId } = value;
  return { type, agentId, threadId, messageId };
}
