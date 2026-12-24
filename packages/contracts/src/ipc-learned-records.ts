import { INPUT_LIMITS } from "./input-limits";
import { isDynamicRecord, isOneOf, isString } from "./runtime-values";

export const LEARNED_RECORD_KINDS = ["rule", "style", "lesson", "fact", "gap"] as const;
export type LearnedRecordKind = (typeof LEARNED_RECORD_KINDS)[number];

export const LEARNED_RECORD_AUDIENCES = ["everyone", "agent", "channel"] as const;
export type LearnedRecordAudience = (typeof LEARNED_RECORD_AUDIENCES)[number];

export const LEARNED_RECORD_SCOPES = ["always", "task", "case"] as const;
export type LearnedRecordScope = (typeof LEARNED_RECORD_SCOPES)[number];

export const LEARNED_RECORD_STATES = ["active", "doubtful", "resting"] as const;
export type LearnedRecordState = (typeof LEARNED_RECORD_STATES)[number];

export const LEARNED_PROOF_SOURCES = ["said", "reaction", "hand", "note"] as const;
export type LearnedProofSource = (typeof LEARNED_PROOF_SOURCES)[number];

export const LEARNED_CHANGE_KINDS = [
  "replaced",
  "ended",
  "corrected",
  "changed",
  "doubted",
  "rested",
  "returned",
] as const;
export type LearnedChangeKind = (typeof LEARNED_CHANGE_KINDS)[number];

export const LEARNED_RECORD_TEXT_LIMIT = 2_000;
export const LEARNED_RECORD_NOTE_LIMIT = 1_000;
export const LEARNED_PROOF_LIMIT = 20;
export const LEARNED_CHANGE_LIMIT = 20;

const LEARNED_MEMORY_PREFIX = "learned-";

export function learnedMemoryId(recordId: number): string {
  return `${LEARNED_MEMORY_PREFIX}${recordId}`;
}

export function learnedRecordId(memoryId: string): number | null {
  if (!memoryId.startsWith(LEARNED_MEMORY_PREFIX)) return null;
  const id = Number(memoryId.slice(LEARNED_MEMORY_PREFIX.length));
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

const LEARNED_PERMISSION_PREFIX = "permission-";

export function learnedPermissionId(permissionId: string): string {
  return `${LEARNED_PERMISSION_PREFIX}${permissionId}`;
}

export function permissionOfRecordId(recordId: string): string | null {
  return recordId.startsWith(LEARNED_PERMISSION_PREFIX) ? recordId.slice(LEARNED_PERMISSION_PREFIX.length) : null;
}

const LIST_NUMBER_DIGITS = String(Number.MAX_SAFE_INTEGER).length;

export function learnedListPosition(recordId: string): string | null {
  const number = learnedRecordId(recordId);
  if (number !== null) return `learned ${String(number).padStart(LIST_NUMBER_DIGITS, "0")}`;
  return permissionOfRecordId(recordId) ? `permission ${recordId}` : null;
}

export interface LearnedRecordEntry {
  id: string;
  kind: LearnedRecordKind;
  text: string;
  audience: LearnedRecordAudience;
  channelId: string | null;
  applies: LearnedRecordScope;
  subject: string | null;
  state: LearnedRecordState;
  quiet: boolean;
  learnedAt: string;
  until: string | null;
  version: number;
}

export type LearnedProofPlace =
  | { kind: "agent"; agentId: string; taskId: string | null; messageId: string }
  | { kind: "channel"; channelId: string; messageId: string };

export interface LearnedProof {
  source: LearnedProofSource;
  quote: string;
  saidAt: string;
  place: LearnedProofPlace | null;
}

export interface LearnedChange {
  kind: LearnedChangeKind;
  text: string | null;
  changedAt: string;
}

export interface LearnedRecordDetails {
  record: LearnedRecordEntry;
  reason: string | null;
  since: string | null;
  proofs: LearnedProof[];
  history: LearnedChange[];
}

export interface LearnedRecordTarget {
  agentId: string;
  recordId: string;
}

export interface CorrectLearnedRecordInput extends LearnedRecordTarget {
  text: string;
  version: number;
}

export interface SetLearnedRecordStateInput extends LearnedRecordTarget {
  state: "active" | "resting";
}

export interface SetLearnedRecordQuietInput extends LearnedRecordTarget {
  quiet: boolean;
}

export interface CorrectionDraft {
  readonly text: string;
  readonly base: Pick<LearnedRecordEntry, "text" | "version">;
}

export function correctionVersion({ base }: CorrectionDraft, current: LearnedRecordEntry): number {
  return base.text === current.text ? current.version : base.version;
}

const isIdentifier = (value: unknown): value is string =>
  isString(value) && value.length > 0 && value.length <= INPUT_LIMITS.identifier;
const isTextOrNull = (value: unknown): value is string | null => value === null || isString(value);

function invalid(): never {
  throw new Error("Invalid learned record.");
}

function knownOr<const Values extends readonly string[]>(
  values: Values,
  value: unknown,
  other: Values[number],
): Values[number] {
  if (!isString(value)) return invalid();
  return isOneOf(values, value) ? value : other;
}

export function decodeLearnedRecordEntry(value: unknown): LearnedRecordEntry {
  if (
    !isDynamicRecord(value) ||
    !isIdentifier(value.id) ||
    learnedListPosition(value.id) === null ||
    !isString(value.text) ||
    value.text.length > LEARNED_RECORD_TEXT_LIMIT ||
    !isOneOf(LEARNED_RECORD_AUDIENCES, value.audience) ||
    !(value.channelId === null || isIdentifier(value.channelId)) ||
    !isOneOf(LEARNED_RECORD_SCOPES, value.applies) ||
    !isTextOrNull(value.subject) ||
    !isOneOf(LEARNED_RECORD_STATES, value.state) ||
    typeof value.quiet !== "boolean" ||
    !isString(value.learnedAt) ||
    !isTextOrNull(value.until) ||
    typeof value.version !== "number" ||
    !Number.isSafeInteger(value.version)
  )
    return invalid();
  return {
    id: value.id,
    kind: knownOr(LEARNED_RECORD_KINDS, value.kind, "fact"),
    text: value.text,
    audience: value.audience,
    channelId: value.channelId,
    applies: value.applies,
    subject: value.subject,
    state: value.state,
    quiet: value.quiet,
    learnedAt: value.learnedAt,
    until: value.until,
    version: value.version,
  };
}

function decodeProofPlace(value: unknown): LearnedProofPlace | null {
  if (value === null) return null;
  if (!isDynamicRecord(value) || !isIdentifier(value.messageId)) return invalid();
  const { kind, messageId, agentId, taskId, channelId } = value;
  if (kind === "channel" && isIdentifier(channelId)) return { kind, channelId, messageId };
  if (kind === "agent" && isIdentifier(agentId) && (taskId === null || isIdentifier(taskId)))
    return { kind, agentId, taskId, messageId };
  return invalid();
}

function decodeProof(value: unknown): LearnedProof {
  if (!isDynamicRecord(value) || !isString(value.quote) || !isString(value.saidAt)) return invalid();
  return {
    source: knownOr(LEARNED_PROOF_SOURCES, value.source, "note"),
    quote: value.quote,
    saidAt: value.saidAt,
    place: decodeProofPlace(value.place),
  };
}

function decodeChange(value: unknown): LearnedChange {
  if (!isDynamicRecord(value) || !isTextOrNull(value.text) || !isString(value.changedAt)) return invalid();
  return {
    kind: knownOr(LEARNED_CHANGE_KINDS, value.kind, "changed"),
    text: value.text,
    changedAt: value.changedAt,
  };
}

export function decodeLearnedRecordDetails(value: unknown): LearnedRecordDetails {
  if (
    !isDynamicRecord(value) ||
    !isTextOrNull(value.reason) ||
    !isTextOrNull(value.since) ||
    !Array.isArray(value.proofs) ||
    !Array.isArray(value.history)
  )
    return invalid();
  return {
    record: decodeLearnedRecordEntry(value.record),
    reason: value.reason,
    since: value.since,
    proofs: value.proofs.map(decodeProof),
    history: value.history.map(decodeChange),
  };
}

export function decodeOptionalLearnedRecords(value: unknown): LearnedRecordEntry[] | null {
  if (value === null) return null;
  return Array.isArray(value) ? value.map(decodeLearnedRecordEntry) : invalid();
}
