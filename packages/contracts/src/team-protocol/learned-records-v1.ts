import {
  LEARNED_CHANGE_LIMIT,
  LEARNED_PROOF_LIMIT,
  LEARNED_RECORD_AUDIENCES,
  LEARNED_RECORD_NOTE_LIMIT,
  LEARNED_RECORD_SCOPES,
  LEARNED_RECORD_STATES,
  LEARNED_RECORD_TEXT_LIMIT,
} from "../ipc-learned-records";
import {
  adminRoute,
  boolean,
  count,
  empty,
  fields,
  identifier,
  list,
  nullable,
  type OptionalRouteCodec,
  oneOf,
  string,
  variant,
} from "./admin-wire";

export const LEARNED_RECORDS_CAPABILITY = "learned-records-v1";
export const LEARNED_RECORDS_PAGE_SIZE = 128;
export const LEARNED_RECORDS_ROUTES = {
  list: "/v1/learned-records/list",
  details: "/v1/learned-records/details",
  correct: "/v1/learned-records/correct",
  state: "/v1/learned-records/state",
  quiet: "/v1/learned-records/quiet",
  forget: "/v1/learned-records/forget",
} as const;

const target = { agentId: identifier, recordId: identifier };
const openKind = string(64);
const note = nullable(string(LEARNED_RECORD_NOTE_LIMIT));

const entry = fields({
  id: identifier,
  kind: openKind,
  text: string(LEARNED_RECORD_TEXT_LIMIT),
  audience: oneOf(...LEARNED_RECORD_AUDIENCES),
  channelId: nullable(identifier),
  applies: oneOf(...LEARNED_RECORD_SCOPES),
  subject: note,
  state: oneOf(...LEARNED_RECORD_STATES),
  quiet: boolean,
  learnedAt: string(64),
  until: nullable(string(64)),
  version: count,
});

const place = variant({
  agent: fields({ kind: oneOf("agent"), agentId: identifier, taskId: nullable(identifier), messageId: identifier }),
  channel: fields({ kind: oneOf("channel"), channelId: identifier, messageId: identifier }),
});

export const LEARNED_RECORDS_CODECS: ReadonlyMap<string, OptionalRouteCodec> = new Map([
  [
    LEARNED_RECORDS_ROUTES.list,
    adminRoute(
      fields({ agentId: identifier, after: nullable(identifier) }),
      fields({
        learning: boolean,
        records: list(entry, LEARNED_RECORDS_PAGE_SIZE),
        nextCursor: nullable(identifier),
      }),
    ),
  ],
  [
    LEARNED_RECORDS_ROUTES.details,
    adminRoute(
      fields(target),
      fields({
        record: entry,
        reason: note,
        since: nullable(string(64)),
        proofs: list(
          fields({
            source: openKind,
            quote: string(LEARNED_RECORD_TEXT_LIMIT),
            saidAt: string(64),
            place: nullable(place),
          }),
          LEARNED_PROOF_LIMIT,
        ),
        history: list(
          fields({
            kind: openKind,
            text: nullable(string(LEARNED_RECORD_TEXT_LIMIT)),
            changedAt: string(64),
          }),
          LEARNED_CHANGE_LIMIT,
        ),
      }),
    ),
  ],
  [
    LEARNED_RECORDS_ROUTES.correct,
    adminRoute(fields({ ...target, text: string(LEARNED_RECORD_TEXT_LIMIT), version: count }), empty),
  ],
  [LEARNED_RECORDS_ROUTES.state, adminRoute(fields({ ...target, state: oneOf("active", "resting") }), empty)],
  [LEARNED_RECORDS_ROUTES.quiet, adminRoute(fields({ ...target, quiet: boolean }), empty)],
  [LEARNED_RECORDS_ROUTES.forget, adminRoute(fields(target), empty)],
]);
