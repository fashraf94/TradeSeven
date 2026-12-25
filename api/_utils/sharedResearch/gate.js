// api/_utils/sharedResearch/gate.js
//
// Shared Research — THE SERVER GATE (spec §6.2, D-4, K-2). SHARED_RESEARCH_MODE
// resolves per OWNER, at call time:
//   'off'        nobody — every request answers 404 { error: 'disabled' } before
//                auth and before any read;
//   'allowlist'  only a uid the cockpit's SERVER-SIDE allowlist admits
//                (api/_utils/callRecords/mode.js isCockpitOwnerAllowlisted, read
//                at call time) AND idea-record admission (hypothesisRecordsOnFor:
//                adoption writes idea records);
//   'on'         every verified uid idea-record admission admits.
// Unknown values resolve to 'off'. Pure apart from the environment reads; never
// throws.
//
// THE GATE ORDER (hypothesisRecords/http.js, filmRoom/cardsGate.js): security
// middleware (headers, CORS, preflight, the per-IP rate limiter — 10 POST / 30
// GET a minute, the pre-auth guard) → Cache-Control: no-store → the MODE (off →
// 404 before auth) → auth (no verified token → 401) → the owner's admission (off
// for this caller → the same 404, whatever the method) → the method → the
// PER-UID, PER-METHOD limiter (spec §16 FQ-8: 10 POST and 30 GET a minute for
// one player, each method its own window → 429 `rate_limited`). Like the IP
// limiter it is in memory, per function instance.
//
// Beta task 2.4 (ruling R1 of 17 Dec 2026): THE INVITED PLAYERS. A caller the
// owner's admission does not admit is admitted as an INVITED player when the
// research form's switch is at 'allowlist' AND INVITED_PLAYER_UIDS names them
// (invitedPlayers/list.js, read at call time, fail-closed). The gate then
// resolves `{ user, invited: true }`, and the route admits them to the form,
// the plan and the notice only. A uid the owner's admission admits keeps the
// founder's path whatever the invited list says (`{ user }`, as before), and a
// uid on the cockpit list is never admitted this way (R1: a uid on both lists
// keeps the founder's path, so with idea records rolled back it gets the
// founder's 404, not the invited door: the review's IPA-2); with
// the switch off, or the list unset, empty or malformed, nobody is admitted
// this way: the same 404 as before, before any read.

import { SHARED_RESEARCH_MODE, SHARED_RESEARCH_MODES } from '../../../src/config/sharedResearchFlags.js';
import { SHARED_RESEARCH_BUILDER_MODE } from '../../../src/config/sharedResearchFlags.js';
import { SHARED_RESEARCH_QUESTIONS_MODE } from '../../../src/config/sharedResearchFlags.js';
import { SHARED_RESEARCH_FORM_MODE, SHARED_RESEARCH_FORM_MODES } from '../../../src/config/sharedResearchFlags.js';
import { isCockpitOwnerAllowlisted } from '../callRecords/mode.js';
import { hypothesisRecordsOnFor } from '../hypothesisRecords/gate.js';
import { isInvitedPlayer } from '../invitedPlayers/list.js';
import { applySecurityMiddleware } from '../security.js';
import { requireAuth } from '../authMiddleware.js';
import { ResearchRecordError } from '../researchRecords/model.js';
import { copyFor, formStepCopyFor } from './copy.js';
import { RUN_RATE_LIMITED } from '../directionPlans/lines.js';

const OFF = 'off';
export const RATE_LIMITS = Object.freeze({
  POST: Object.freeze({ limit: 10, windowMs: 60_000 }),
  GET: Object.freeze({ limit: 30, windowMs: 60_000 }),
});
/**
 * The address limiter's counts for this route (the founder's ruling of 23 Dec 2026, on the screens' point 4): an
 * internet address's reads and its writes each keep their own, so the screen's light reads of a run never use up the
 * writes that move it. The figures are RATE_LIMITS's, unchanged: ten writes and thirty reads a minute. Only this gate
 * names these two counts. A request here is still counted in the one count every other route reads, as it always was
 * ("Every other caller of the limiter behaves exactly as today"), so no other route's answers change, whatever this
 * route is asked (api/_utils/rateLimit.js).
 */
export const ADDRESS_COUNTS = Object.freeze({ POST: 'shared-research-writes', GET: 'shared-research-reads' });
export const DISABLED_BODY = Object.freeze({ error: 'disabled' });

// ── the per-uid, per-method limiter (spec §16 FQ-8) ──────────────────────────

/** One fixed window per (uid, method): `{ start, count }`. In memory, per instance — the IP limiter's model. */
const uidWindows = new Map();
/** Past this many windows, the expired ones are dropped on the next call (bounded memory). */
export const UID_WINDOWS_SWEEP_AT = 5_000;
const methodOf = (method) => (method === 'GET' ? 'GET' : 'POST');

/**
 * Count one request of `uid` with `method`; `{ limited: true, retryAfterS }` once
 * the method's limit for the minute is passed. GETs never spend the POST
 * allowance, and one player never spends another's.
 */
export function uidRateLimitHit(uid, method, nowMs = Date.now()) {
  const m = methodOf(method);
  const { limit, windowMs } = RATE_LIMITS[m];
  const key = `${uid}\u0000${m}`;
  let w = uidWindows.get(key);
  if (!w || nowMs - w.start >= windowMs) w = { start: nowMs, count: 0 };
  w.count += 1;
  uidWindows.set(key, w);
  if (uidWindows.size > UID_WINDOWS_SWEEP_AT) {
    for (const [k, v] of uidWindows) if (nowMs - v.start >= RATE_LIMITS[k.endsWith('GET') ? 'GET' : 'POST'].windowMs) uidWindows.delete(k);
  }
  return w.count > limit ? { limited: true, retryAfterS: Math.max(1, Math.ceil((w.start + windowMs - nowMs) / 1000)) } : { limited: false };
}
/** Tests only: forget every window. */
export const resetUidRateLimits = () => uidWindows.clear();

/** The mode as the server reads it NOW: one of the walked states, else 'off'. Never throws. */
export function sharedResearchMode() {
  try {
    const mode = SHARED_RESEARCH_MODE;
    return Array.isArray(SHARED_RESEARCH_MODES) && SHARED_RESEARCH_MODES.includes(mode) ? mode : OFF;
  } catch {
    return OFF;
  }
}

/**
 * The thesis builder's switch as the server reads it NOW (Amendment B §B2): 'on' only when the literal is 'on', else
 * 'off' — an unknown value, a missing export or a read that throws included. Read at `open` only, to stamp a new
 * session; every other builder branch keys on the session's own shape (K-2). Never throws.
 */
export function sharedResearchBuilderMode() {
  try {
    return SHARED_RESEARCH_BUILDER_MODE === 'on' ? 'on' : OFF;
  } catch {
    return OFF;
  }
}

/**
 * The five questions' switch as the server reads it NOW (Amendment C N-1): 'on' only when the literal is 'on', else
 * 'off' — an unknown value, a missing export or a read that throws included. The route reads it once per request and
 * hands it to every card context it builds (K-3); nothing reads it at module scope. Never throws.
 */
export function sharedResearchQuestionsMode() {
  try {
    return SHARED_RESEARCH_QUESTIONS_MODE === 'on' ? 'on' : OFF;
  } catch {
    return OFF;
  }
}

/**
 * The research form's switch as the server reads it NOW (beta task 1.2): 'allowlist' only when the literal is a walked
 * state other than 'off', else 'off' — an unknown value, a missing export or a read that throws included. Read once per
 * request by the route, never at module scope. Never throws.
 */
export function sharedResearchFormMode() {
  try {
    const mode = SHARED_RESEARCH_FORM_MODE;
    return Array.isArray(SHARED_RESEARCH_FORM_MODES) && SHARED_RESEARCH_FORM_MODES.includes(mode) ? mode : OFF;
  } catch {
    return OFF;
  }
}

/** May this caller run the research form NOW? The switch at 'allowlist' AND the cockpit's server-side allowlist. Never throws. */
export function sharedResearchFormOnFor(uid) {
  try {
    if (typeof uid !== 'string' || uid.length === 0) return false;
    return sharedResearchFormMode() === 'allowlist' && isCockpitOwnerAllowlisted(uid) === true;
  } catch {
    return false;
  }
}

/**
 * May this caller come in as an INVITED player NOW (beta task 2.4, ruling R1)? The form's switch at 'allowlist' AND the
 * invited list (INVITED_PLAYER_UIDS), AND not on the cockpit list (Phase 0 Q3's fourth condition: a uid on both lists
 * keeps the founder's path). It admits the form, the plan and the notice only (the route). Never throws.
 */
export function invitedPlayerOnFor(uid) {
  try {
    if (typeof uid !== 'string' || uid.length === 0) return false;
    if (isCockpitOwnerAllowlisted(uid) === true) return false;
    return sharedResearchFormMode() === 'allowlist' && isInvitedPlayer(uid) === true;
  } catch {
    return false;
  }
}

/** The gate for one caller (D-4): the mode's admission AND idea-record admission. Never throws. */
export function sharedResearchOnFor(uid) {
  try {
    if (typeof uid !== 'string' || uid.length === 0) return false;
    const mode = sharedResearchMode();
    const admitted = mode === 'on' ? true : mode === 'allowlist' ? isCockpitOwnerAllowlisted(uid) === true : false;
    return admitted && hypothesisRecordsOnFor(uid) === true;
  } catch {
    return false;
  }
}

/**
 * Is this player admitted to the research form NOW, and by which path (beta task 3.1, the founder's ruling R-11)? The
 * route's own answer for the `plan` action, put together from the same functions in the route's order, with no request
 * in hand: the mode off admits nobody (the gate's 404); the owner's admission first (sharedResearchOnFor), and an owner
 * reaches the plan only with the form's switch on for them (sharedResearchFormOnFor; otherwise the route answers as an
 * unknown action and never tries the invited path); a player the owner's admission does not admit, by the invited list
 * (invitedPlayerOnFor). The invited path's notice is a database read and is not checked here (R-11: the nightly wake does
 * not read it). Task 3.1's nightly job (api/cron/plan-wake.js) calls it once per owner; the route does not call it.
 * @returns {'owner'|'invited'|null}  never throws
 */
export function researchFormAdmissionOf(uid) {
  try {
    if (typeof uid !== 'string' || uid.length === 0) return null;
    if (sharedResearchMode() === OFF) return null;
    if (sharedResearchOnFor(uid)) return sharedResearchFormOnFor(uid) ? 'owner' : null;
    return invitedPlayerOnFor(uid) ? 'invited' : null;
  } catch {
    return null;
  }
}

/**
 * Is this the Plans tab's read, the run's own read, the plan page's picture or one of the run's operations (plans from a
 * direction)? Read from the request alone: `GET ?list=plans`, `GET ?runId=` with no list, `GET ?picture=` with no list,
 * run or session, or a POST whose action is `run`. Also the update panel (beta task 3.3): `GET ?panel=` with no list,
 * run, session or picture, and a POST whose action is `panel`. The panel is drawn in the portfolio Overview's rows, not
 * on the Plans tab; its failures are counted here so that they read the Plans tab's lines (the builder's reading, put to
 * the plan thread: the lines a player reads there are not approved yet). The route keeps the plan's own line for a
 * refused Stop (shared-research.js plansLineFor).
 */
export function isPlansRequest(req) {
  if (req?.method === 'GET') {
    const q = req.query;
    if (q?.list === 'plans') return true;
    if (q?.list !== undefined) return false;
    if (typeof q?.runId === 'string') return true;
    if (q?.runId !== undefined || q?.sessionId !== undefined) return false;
    return typeof q?.picture === 'string' || (q?.picture === undefined && typeof q?.panel === 'string');
  }
  return req?.method === 'POST' && req.body !== null && typeof req.body === 'object' && !Array.isArray(req.body) && (req.body.action === 'run' || req.body.action === 'panel');
}

/**
 * Run the gate. Resolves `{ user }` (the owner's admission), `{ user, invited:
 * true }` (an invited player, beta task 2.4), or null when the route has
 * already answered (middleware, disabled, auth or method).
 */
export async function gateSharedResearchRoute(req, res, { methods = ['GET', 'POST'] } = {}) {
  const m = methodOf(req?.method);
  const rateLimit = { ...RATE_LIMITS[m], bucket: ADDRESS_COUNTS[m] };
  if (applySecurityMiddleware(req, res, { rateLimit })) return null;
  res.setHeader('Cache-Control', 'no-store');
  if (sharedResearchMode() === OFF) {
    res.status(404).json({ ...DISABLED_BODY });
    return null;
  }
  const user = await requireAuth(req, res);
  if (!user) return null;
  // beta task 2.4: the owner's admission first; the invited list only for a caller it does not admit
  const owner = sharedResearchOnFor(user.uid);
  const invited = !owner && invitedPlayerOnFor(user.uid);
  if (!owner && !invited) {
    res.status(404).json({ ...DISABLED_BODY });
    return null;
  }
  if (!methods.includes(req.method)) {
    res.status(405).json({ error: 'Method not allowed' });
    return null;
  }
  const hit = uidRateLimitHit(user.uid, req.method);
  if (hit.limited) {
    res.setHeader('Retry-After', String(hit.retryAfterS));
    // plans from a direction, session 2 (the screens' addition of 23 Dec 2026, point 5): the screen puts its own "Try
    // again" beside every failure line of the tab's read and of the run's operations, so for those, and only for a
    // caller the form's switch admits, the line is the one that does not end with the same words
    const plans = (invited || sharedResearchFormOnFor(user.uid)) && isPlansRequest(req);
    res.status(429).json({ error: 'rate_limited', message: plans ? RUN_RATE_LIMITED : copyFor('rate_limited') });
    return null;
  }
  return invited ? { user, invited: true } : { user };
}

export { SharedResearchError, refuse } from './session.js';

/** The record model's own codes that are the caller's fault (passed through as 400s); the rest are 500s. */
const RECORD_CLIENT_CODES = new Set(['invalid_question', 'record_closed', 'question_missing', 'findings_full', 'summary_revisions_full']);

/**
 * Answer a thrown error (the sendHypothesisError shape): a SharedResearchError →
 * its status; a HypothesisInputError (the adoption builder's refusal) → 400
 * `invalid_adoption` with the builder's code as `reason`; a ResearchRecordError
 * → 400 with its code when it is the caller's, else 500; anything else → 500.
 */
export function sendSharedResearchError(res, err, label, lineOf = null) {
  // plans from a direction, session 2: the Plans tab's read and the run's operations hand their own line picker
  // (`lineOf(code, line, extra)`), so none of their failure lines ends with the "Try again" the screen puts beside it.
  // Every other caller hands none, and every line is as before.
  const say = (code, line, extra) => (typeof lineOf === 'function' ? lineOf(code, line, extra) : line);
  // beta task 2.4 (the go's item 6): a refusal of the research form's step (marked by the route) reads the form's line
  if (err?.sharedResearch) return res.status(err.status).json({ error: err.code, message: say(err.code, err.formStep === true ? formStepCopyFor(err.code) : copyFor(err.code), err.extra), ...err.extra });
  if (err?.hypothesisInput) return res.status(400).json({ error: 'invalid_adoption', reason: err.code, message: say('invalid_adoption', copyFor('invalid_adoption')) });
  if (err instanceof ResearchRecordError || err?.researchRecord) {
    if (RECORD_CLIENT_CODES.has(err.code)) return res.status(400).json({ error: err.code, message: say(err.code, copyFor(err.code)) });
    console.error(`[shared-research] ${label} record refusal:`, err.code);
    return res.status(500).json({ error: 'server_error', reason: err.code, message: say('server_error', copyFor('server_error')) });
  }
  console.error(`[shared-research] ${label} error:`, err?.message || err);
  return res.status(500).json({ error: 'server_error', message: say('server_error', copyFor('server_error')) });
}
