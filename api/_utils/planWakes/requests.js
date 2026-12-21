// api/_utils/planWakes/requests.js
//
// "CHECK NOW": THE REQUEST'S MODEL (beta task 3.1; the founder's ruling R-9 of 21 Dec 2026, Phase 0 Q8). Codes only, no
// lines: the button and its words are task 3.3's. Pure: session 2's store runs checkRequestOf inside one transaction
// that reads the plan and this record before any write, so two requests at once cannot both pass (the second retries
// and reads the first).
//
// THE RECORD, one per plan, at ideaCheckRequests/{planId} (R-10):
//   { schema, planId, userId (the owner, for the removal script), open: { requestId, at, session } | null,
//     recent: [{ requestId, at, session, outcome, wakeId, night, ruleVersion }] (newest first, at most
//     CHECK_REQUEST_RECENT_MAX),
//     updatedAt }
// THE LIMITS: at most one open request per plan; at most one per plan in any CHECK_REQUEST_GAP_SESSIONS sessions, counted
// from the last request's session (a request is allowed when sessionAfter(last, 5) is on or before its own session). A
// request's session is its US Eastern day when that is a session, else the next session. "Now" means tonight's run: the
// night of a session answers every request whose session is on or before it.
// THE CODES: check_plan_not_found (a missing plan and another player's alike), check_plan_ended, check_request_open,
// check_request_too_soon (with the first session allowed), check_request_invalid (a malformed id). The same request id
// sent again is answered as stored (a retried tap is one request).

import { isValidForgeId } from '../idValidation.js';
import { etDateOf } from '../sharedResearch/session.js';
import { sessionAfter } from '../sharedResearch/formSchedule.js';
import { dueSessionOf, PLAN_WAKE_RULE_VERSION } from './model.js';

export const CHECK_REQUEST_SCHEMA_ID = 'fantasytrades.checkRequest/1';
export const CHECK_REQUEST_GAP_SESSIONS = 5;
export const CHECK_REQUEST_RECENT_MAX = 10;
export const CHECK_REQUEST_CODES = Object.freeze(['check_plan_not_found', 'check_plan_ended', 'check_request_open', 'check_request_too_soon', 'check_request_invalid']);
/** How a request leaves `open`: woken by the night's run, or closed because its plan ended (R-9). */
export const CHECK_REQUEST_OUTCOMES = Object.freeze(['woken', 'plan_ended']);

const refusal = (code, extra = {}) => ({ ok: false, code, ...extra });
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** The session a request at `nowIso` belongs to: its US Eastern day if a session, else the next one; null off the calendar. */
export function requestSessionOf(nowIso) {
  const day = typeof nowIso === 'string' ? etDateOf(nowIso) : null;
  return day ? dueSessionOf(day) : null;
}

/** Every request the record holds, the open one first, then the recent ones newest first. */
const requestsOf = (record) => [
  ...(isObject(record?.open) ? [record.open] : []),
  ...(Array.isArray(record?.recent) ? record.recent.filter(isObject) : []),
];

/**
 * A player's "check now" on one plan. `plan`: the plan as read (null when there is none); `record`: the plan's request
 * record as read (null when there is none). The request's limits are checked here; the caller writes the record.
 * @returns {{ ok: true, replay: boolean, request: object, record: object } | { ok: false, code: string, allowedFrom?: string }}
 * It throws for a time that is not one or that the calendar does not hold (no route sends it).
 */
export function checkRequestOf({ uid, planId, requestId, nowIso, plan, record }) {
  if (!isValidForgeId(planId) || !isValidForgeId(requestId)) return refusal('check_request_invalid');
  if (!plan || plan.planId !== planId || typeof uid !== 'string' || plan.userId !== uid) return refusal('check_plan_not_found');
  if (record && (record.planId !== planId || record.userId !== uid)) return refusal('check_plan_not_found');
  const seen = requestsOf(record).find((r) => r.requestId === requestId);
  if (seen) return { ok: true, replay: true, request: seen, record };
  if (plan.status !== 'following') return refusal('check_plan_ended');
  if (isObject(record?.open)) return refusal('check_request_open');
  const session = requestSessionOf(nowIso);
  if (session === null) throw new TypeError('checkRequestOf needs a request time the market calendar holds (ISO)');
  const last = requestsOf(record).map((r) => r.session).filter((s) => typeof s === 'string').sort().at(-1) ?? null;
  if (last !== null) {
    const allowedFrom = sessionAfter(last, CHECK_REQUEST_GAP_SESSIONS);
    if (allowedFrom === null || allowedFrom > session) return refusal('check_request_too_soon', { allowedFrom });
  }
  const request = { requestId, at: nowIso, session };
  const next = {
    schema: CHECK_REQUEST_SCHEMA_ID,
    planId,
    userId: uid,
    open: request,
    recent: Array.isArray(record?.recent) ? record.recent : [],
    updatedAt: nowIso,
  };
  return { ok: true, replay: false, request, record: next };
}

/** Is this record's open request answered on `night`? Its session is on or before the night. */
export const openRequestDueOn = (record, night) => (isObject(record?.open) && typeof record.open.session === 'string' && record.open.session <= night ? record.open : null);

/**
 * The record once its open request leaves `open` on `night` (the job writes it): `woken`, with the wake that answers it,
 * or `plan_ended` (R-9: the plan ended with the request open, and no wake is opened), stamped with the rule version that
 * decided it. Newest first, at most CHECK_REQUEST_RECENT_MAX kept.
 */
export function requestClosedRecordOf(record, { night, outcome, wakeId = null, nowIso, ruleVersion = PLAN_WAKE_RULE_VERSION }) {
  if (!isObject(record?.open)) throw new TypeError('requestClosedRecordOf: the record has no open request');
  if (!CHECK_REQUEST_OUTCOMES.includes(outcome)) throw new TypeError(`requestClosedRecordOf: unknown outcome ${String(outcome)}`);
  const done = { ...record.open, outcome, wakeId, night, ruleVersion };
  const recent = [done, ...(Array.isArray(record.recent) ? record.recent : [])].slice(0, CHECK_REQUEST_RECENT_MAX);
  return { ...record, open: null, recent, updatedAt: nowIso };
}
