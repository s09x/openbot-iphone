import {
  LEARNED_RECORD_KINDS,
  type LearnedChangeKind,
  type LearnedProofSource,
  type LearnedRecordEntry,
  type LearnedRecordKind,
  permissionOfRecordId,
} from "@openbot/contracts/ipc-learned-records";
import type { Translate } from "./message";
import type { messages } from "./messages/en/learned";

type LearnedMessages = typeof messages;
type LearnedKey = keyof LearnedMessages;

export const LEARNED_KIND_TEXT = {
  rule: "learned.kind.rule",
  style: "learned.kind.style",
  lesson: "learned.kind.lesson",
  fact: "learned.kind.fact",
  gap: "learned.kind.gap",
} as const satisfies Record<LearnedRecordKind, LearnedKey>;

export const LEARNED_PROOF_TEXT = {
  said: "learned.proof.said",
  reaction: "learned.proof.reaction",
  hand: "learned.proof.hand",
  note: "learned.proof.note",
} as const satisfies Record<LearnedProofSource, LearnedKey>;

export const LEARNED_CHANGE_TEXT = {
  replaced: "learned.history.replaced",
  ended: "learned.history.ended",
  corrected: "learned.history.corrected",
  changed: "learned.history.changed",
  doubted: "learned.history.doubted",
  rested: "learned.history.rested",
  returned: "learned.history.returned",
} as const satisfies Record<LearnedChangeKind, LearnedKey>;

export interface LearnedRecordNames {
  agentName: string;
  channelName: (channelId: string) => string | null;
}

export function isPermissionRecord({ id }: Pick<LearnedRecordEntry, "id">): boolean {
  return permissionOfRecordId(id) !== null;
}

function restingLast(left: LearnedRecordEntry, right: LearnedRecordEntry): number {
  const rests = Number(left.state === "resting") - Number(right.state === "resting");
  return rests || right.learnedAt.localeCompare(left.learnedAt);
}

export function learnedRecordGroups(
  records: readonly LearnedRecordEntry[],
): { kind: LearnedRecordKind; records: LearnedRecordEntry[] }[] {
  return LEARNED_RECORD_KINDS.map((kind) => ({
    kind,
    records: records.filter((record) => record.kind === kind).sort(restingLast),
  })).filter((group) => group.records.length > 0);
}

export function learnedRecordText(record: LearnedRecordEntry, localize: (text: string) => string): string {
  return isPermissionRecord(record) ? localize(record.text) : record.text;
}

export function learnedAudienceText(
  t: Translate<LearnedMessages>,
  { audience, channelId }: LearnedRecordEntry,
  { agentName, channelName }: LearnedRecordNames,
): string {
  if (audience === "everyone") return t("learned.for.everyone");
  if (audience === "agent") return t("learned.for.agent", { name: agentName });
  const name = channelId === null ? null : channelName(channelId);
  return name === null ? t("learned.for.oneChannel") : t("learned.for.channel", { name });
}

export function learnedAppliesText(
  t: Translate<LearnedMessages>,
  { applies, audience, subject }: LearnedRecordEntry,
): string | null {
  if (applies === "always") return audience === "channel" ? null : t("learned.applies.always");
  if (applies === "task") return subject ? t("learned.applies.task", { subject }) : t("learned.applies.oneTask");
  return subject ? t("learned.applies.case", { subject }) : t("learned.applies.oneCase");
}

export function learnedStateText({ state, quiet }: LearnedRecordEntry) {
  if (state === "resting") return "learned.state.resting";
  if (quiet) return "learned.state.quiet";
  return state === "doubtful" ? "learned.state.doubtful" : "learned.state.active";
}
