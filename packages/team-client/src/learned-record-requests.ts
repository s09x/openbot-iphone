import {
  type CorrectLearnedRecordInput,
  decodeLearnedRecordDetails,
  decodeLearnedRecordEntry,
  type LearnedRecordDetails,
  type LearnedRecordEntry,
  type LearnedRecordTarget,
  learnedListPosition,
  type SetLearnedRecordQuietInput,
  type SetLearnedRecordStateInput,
} from "@openbot/contracts/ipc";
import { isDynamicRecord, isString } from "@openbot/contracts/runtime-values";
import { LEARNED_RECORDS_PAGE_SIZE, LEARNED_RECORDS_ROUTES } from "@openbot/contracts/team-protocol/learned-records-v1";
import type { TeamProtocolV2Json } from "@openbot/contracts/team-protocol/v2";
import { Effect } from "effect";

export type LearnedRecordsRequest<E> = <T>(
  path: string,
  decode: (value: unknown) => T,
  body: TeamProtocolV2Json,
) => Effect.Effect<T, E>;

interface LearnedRecordsPage {
  learning: boolean;
  records: LearnedRecordEntry[];
  nextCursor: string | null;
}

function decodePage(value: unknown, after: string | null): LearnedRecordsPage {
  if (!isDynamicRecord(value) || typeof value.learning !== "boolean" || !Array.isArray(value.records))
    throw new Error("The host returned invalid learned records.");
  const records = value.records.map(decodeLearnedRecordEntry);
  const positions = [after, ...records.map(({ id }) => id)].map((id) => (id === null ? "" : learnedListPosition(id)));
  const { nextCursor } = value;
  if (
    records.length > LEARNED_RECORDS_PAGE_SIZE ||
    positions.some((position, index) => index > 0 && (position ?? "") <= (positions[index - 1] ?? "")) ||
    !(nextCursor === null || (isString(nextCursor) && nextCursor === records.at(-1)?.id))
  )
    throw new Error("The host returned an invalid page of learned records.");
  return { learning: value.learning, records, nextCursor };
}

const done = (): void => undefined;

export const readLearnedRecords = Effect.fn("TeamClient.readLearnedRecords")(function* <E>(
  request: LearnedRecordsRequest<E>,
  agentId: string,
): Effect.fn.Return<LearnedRecordEntry[] | null, E> {
  const records: LearnedRecordEntry[] = [];
  let after: string | null = null;
  do {
    const page: LearnedRecordsPage = yield* request(LEARNED_RECORDS_ROUTES.list, (value) => decodePage(value, after), {
      agentId,
      after,
    });
    if (!page.learning) return null;
    records.push(...page.records);
    after = page.nextCursor;
  } while (after !== null);
  return records;
});

export const readLearnedRecord = Effect.fn("TeamClient.readLearnedRecord")(function* <E>(
  request: LearnedRecordsRequest<E>,
  { agentId, recordId }: LearnedRecordTarget,
): Effect.fn.Return<LearnedRecordDetails, E> {
  return yield* request(LEARNED_RECORDS_ROUTES.details, decodeLearnedRecordDetails, { agentId, recordId });
});

export const correctLearnedRecord = Effect.fn("TeamClient.correctLearnedRecord")(function* <E>(
  request: LearnedRecordsRequest<E>,
  { agentId, recordId, text, version }: CorrectLearnedRecordInput,
): Effect.fn.Return<void, E> {
  yield* request(LEARNED_RECORDS_ROUTES.correct, done, { agentId, recordId, text, version });
});

export const setLearnedRecordState = Effect.fn("TeamClient.setLearnedRecordState")(function* <E>(
  request: LearnedRecordsRequest<E>,
  { agentId, recordId, state }: SetLearnedRecordStateInput,
): Effect.fn.Return<void, E> {
  yield* request(LEARNED_RECORDS_ROUTES.state, done, { agentId, recordId, state });
});

export const setLearnedRecordQuiet = Effect.fn("TeamClient.setLearnedRecordQuiet")(function* <E>(
  request: LearnedRecordsRequest<E>,
  { agentId, recordId, quiet }: SetLearnedRecordQuietInput,
): Effect.fn.Return<void, E> {
  yield* request(LEARNED_RECORDS_ROUTES.quiet, done, { agentId, recordId, quiet });
});

export const forgetLearnedRecord = Effect.fn("TeamClient.forgetLearnedRecord")(function* <E>(
  request: LearnedRecordsRequest<E>,
  { agentId, recordId }: LearnedRecordTarget,
): Effect.fn.Return<void, E> {
  yield* request(LEARNED_RECORDS_ROUTES.forget, done, { agentId, recordId });
});
