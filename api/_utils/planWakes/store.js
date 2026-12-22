// api/_utils/planWakes/store.js
//
// WHAT WAKES RESEARCH: THE STORE (beta task 3.1, session 2; the founder's go of 21 Dec 2026, rulings R-5, R-10 and the
// read contract at the top of rules.js). Server-only: firestore.rules denies the three collections to every client.
//
//   ideaWakes/{wakeId}          one document per reason key, its id derived (model.js wakeIdOf)
//   ideaWakeNights/{night}      one document a night: COUNTS ONLY, no player, plan or wake named; while a partial
//                               night has a run to come, also the earnings answers already read (run.js, `pending`)
//   ideaCheckRequests/{planId}  one per plan (requestStore.js writes a new request; the job closes one here)
//
// THE WRITES, and who calls them:
//   applyPlanWrites  the job: one plan's writes from decideNight, in ONE transaction, all of them or none. They are
//                    applied only while the plan's `rev` is the one they were decided on, each new wake's document does
//                    not exist, and each changed document is in the state the decision read (`from`). Otherwise nothing
//                    is written for that plan, with the reason, and the next run decides it again. Tonight's dates
//                    (`datesRead`) are added to the list as it is stored, so none another run added is written over.
//   recordNight      the job: the night's document. A night is `partial` until every symbol was read and every plan's
//                    writes were applied, then `complete`. A complete night is never written again, and neither is a
//                    night older than the newest one on record (R-5: a past night is never rewritten).
//   closeWakesIn     task 3.2, inside its own transaction; nothing calls it yet.
// No function here writes a plan or an event entry (rule 5): a plan is only read.
//
// THE READS are the read contract's, each on one field (or an equality), so the automatic single-field indexes answer
// them and no composite index is deployed. `readUnknownStates` finds every stored wake in a state the rules do not know
// (review N-3): no other read by state would ever return one. It cannot see a wake with no state at all, or a null one:
// the database answers `not-in` only for documents that have the field. Nothing here writes such a wake.

import {
  IDEA_WAKES_COLLECTION, IDEA_WAKE_NIGHTS_COLLECTION, IDEA_CHECK_REQUESTS_COLLECTION, WAKE_STATES,
  isIsoDay, nightCloseIsoOf, nightRefusalOf, sessionBefore,
} from './model.js';
import { PLAN_FIELDS_READ, WAKE_FIELDS_READ, WAKE_HISTORY_SESSIONS, holdsDatesRead } from './rules.js';
import { IDEA_PLANS_COLLECTION } from '../ideaPlans/model.js';

export const WAKE_NIGHT_SCHEMA_ID = 'fantasytrades.planWakeNight/1';
export const NIGHT_STATES = Object.freeze(['partial', 'complete']);
/** Documents read by id in one request. */
export const READ_BY_ID_MAX = 300;
/** Missed nights named in the next night's document, at most (a longer gap is counted whole). */
export const MISSED_NIGHTS_MAX = 20;
/** Why a plan's writes were not applied: each leaves the night `partial`, for the next run to decide the plan again. */
export const NOT_APPLIED_CODES = Object.freeze(['plan_gone', 'rev_moved', 'wake_exists', 'wake_moved', 'request_moved', 'write_failed', 'not_reached']);
/** What is wrong with a stored wake as read, by code. */
export const WAKE_PROBLEM_CODES = Object.freeze(['unreadable', 'id_mismatch', 'plan_missing', 'state_unknown', 'opened_missing']);

const hasText = (s) => typeof s === 'string' && s.trim().length > 0;
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

export const wakeRefOf = (db, wakeId) => db.collection(IDEA_WAKES_COLLECTION).doc(wakeId);
export const wakeNightRefOf = (db, night) => db.collection(IDEA_WAKE_NIGHTS_COLLECTION).doc(night);
export const checkRequestRefOf = (db, planId) => db.collection(IDEA_CHECK_REQUESTS_COLLECTION).doc(planId);
const planRefOf = (db, planId) => db.collection(IDEA_PLANS_COLLECTION).doc(planId);

/** Can this be a document's id? One that cannot would throw where it is read, and stop the whole night over one record. */
const canBeDocId = (id) => hasText(id) && /^(?!\.\.?$)(?!__.*__$)[^/]+$/s.test(id);

/** What is wrong with a stored wake read at `id`, or null: a state the rules do not know is said, never skipped. */
export function wakeProblemOf(wake, id) {
  if (!isObject(wake)) return 'unreadable';
  if (wake.wakeId !== id) return 'id_mismatch';
  if (!canBeDocId(wake.planId)) return 'plan_missing';
  if (!WAKE_STATES.includes(wake.state)) return 'state_unknown';
  if (wake.state === 'open' && !isIsoDay(wake.opened?.night)) return 'opened_missing';
  return null;
}

// ── the job's reads ─────────────────────────────────────────────────────────────────────────────────────────────────

/** A plan as read: its id is the document's, or it has none (the rules count a plan with no id as unreadable). */
const planOf = (snap) => { const p = snap.data() ?? {}; return { ...p, planId: p.planId === snap.id ? snap.id : null }; };

/** Every followed plan of every player, through the rules' field mask. */
export async function readFollowedPlans(db) {
  const snap = await db.collection(IDEA_PLANS_COLLECTION).where('status', '==', 'following').select(...PLAN_FIELDS_READ).get();
  return snap.docs.map(planOf);
}

async function readByIds(db, refs, options) {
  const out = [];
  for (let i = 0; i < refs.length; i += READ_BY_ID_MAX) out.push(...await db.getAll(...refs.slice(i, i + READ_BY_ID_MAX), ...(options ? [options] : [])));
  return out.filter((s) => s.exists);
}

/** These plans, whatever their status, through the same mask; one that is not there, or cannot be, is left out. */
export async function readPlansByIds(db, planIds) {
  const snaps = await readByIds(db, planIds.filter(canBeDocId).map((id) => planRefOf(db, id)), { fieldMask: [...PLAN_FIELDS_READ] });
  return snaps.map(planOf);
}

/** These wakes, whole (the read contract's first part). */
export async function readWakesByIds(db, wakeIds) {
  return (await readByIds(db, wakeIds.map((id) => wakeRefOf(db, id)))).map((s) => ({ id: s.id, wake: s.data() }));
}

const wakesOf = (snap) => snap.docs.map((d) => ({ id: d.id, wake: d.data() }));

/** Every wake `scheduled` or `open` (the read contract's second part). */
export async function readActiveWakes(db) {
  const inState = (state) => db.collection(IDEA_WAKES_COLLECTION).where('state', '==', state).select(...WAKE_FIELDS_READ).get();
  const [scheduled, open] = await Promise.all([inState('scheduled'), inState('open')]);
  return [...wakesOf(scheduled), ...wakesOf(open)];
}

/**
 * The read contract's third part: every wake opened or withdrawn in the last WAKE_HISTORY_SESSIONS sessions, whatever its
 * reason.
 */
export async function readWakeHistory(db, night) {
  const from = sessionBefore(night, WAKE_HISTORY_SESSIONS) ?? '0000-00-00';
  const since = (field) => db.collection(IDEA_WAKES_COLLECTION).where(field, '>=', from).select(...WAKE_FIELDS_READ).get();
  const [opened, withdrawn] = await Promise.all([since('opened.night'), since('withdrawn.night')]);
  return [...wakesOf(opened), ...wakesOf(withdrawn)];
}

/** Every stored wake with a state that is none of the rules' five (review N-3); one with no state is not found (above). */
export async function readUnknownStates(db) {
  return wakesOf(await db.collection(IDEA_WAKES_COLLECTION).where('state', 'not-in', [...WAKE_STATES]).select(...WAKE_FIELDS_READ).get());
}

/**
 * Every request record with an open request, whole (the rules write the record back). By the open request's session: a
 * range on one text field reads every record that has one. checkRequestOf never writes an open request without it; one
 * written some other way would not be found here.
 */
export async function readOpenRequests(db) {
  const snap = await db.collection(IDEA_CHECK_REQUESTS_COLLECTION).where('open.session', '>', '').get();
  return snap.docs.map((d) => { const r = d.data(); return r?.planId === d.id ? r : { ...r, planId: null }; });
}

/** The night's document and the newest one on record: `{ stored, newest }`, each null when there is none. */
export async function readNight(db, night) {
  const [own, latest] = await Promise.all([wakeNightRefOf(db, night).get(), newestNightQuery(db).get()]);
  return { stored: own.exists ? own.data() : null, newest: latest.docs[0]?.data().night ?? null };
}
const newestNightQuery = (db) => db.collection(IDEA_WAKE_NIGHTS_COLLECTION).orderBy('night', 'desc').limit(1).select('night');

// ── the job's writes ────────────────────────────────────────────────────────────────────────────────────────────────

/** Everything the transaction checks before it writes, of a plan, a wake and a request record alike. */
const CHECKED_FIELDS = ['rev', 'state', 'open.requestId', 'planRev', 'createdNight', 'createdAt', 'opened.night', 'withdrawn.night', 'reinstated.night', 'datesRead', 'recent'];

/**
 * The dates read as this write leaves them on the wake as stored: its own list when tonight's entry is there, else with it
 * added. Null: the write carries none.
 */
const datesWith = (w, held) => {
  const entry = (w.op === 'create' ? w.doc : w.patch).datesRead?.at(-1);
  if (!entry) return null;
  return holdsDatesRead(held.datesRead, entry) ? held.datesRead : [...(held.datesRead ?? []), entry];
};

/** Is what this write would leave there already: the same wake, made or changed on the same night of the same `rev`? */
const isThere = (w, held) => (w.op === 'create'
  ? held !== null && (held.planRev ?? null) === w.planRev && held.createdNight === w.doc.createdNight && held.state === w.doc.state
  // a change that only adds the night's dates leaves the state as it was: it is there once they are
  : held?.state === (w.patch.state ?? w.from) && ['opened', 'withdrawn', 'reinstated'].every((k) => !w.patch[k] || held[k]?.night === w.patch[k].night)
    && (Boolean(w.patch.state) || datesWith(w, held) === held.datesRead));

/**
 * One plan's writes, as decideNight listed them, in one transaction: all of them or none. Resolves 'applied'; 'already'
 * when another run of the night left these there (the schedule can deliver a run twice), so nothing is missing: when that
 * run read other dates, this one's are added beside them (the fresh review, F-4); or the NOT_APPLIED_CODES code that
 * stopped them. The database can save a commit and lose its answer, and then runs this again: a wake made at this run's own
 * time is its own, and the answer is 'applied'. It throws for a list that is not one plan's, decided on one `rev`, each wake
 * written once: that is a bug in the caller, and nothing is written.
 */
export async function applyPlanWrites(db, writes) {
  const { planId, planRev } = writes[0] ?? {};
  const wakes = writes.filter((w) => w.op === 'create' || w.op === 'update');
  const requests = writes.filter((w) => w.op === 'request');
  if (!hasText(planId) || writes.some((w) => w.planId !== planId || w.planRev !== planRev) || wakes.length + requests.length !== writes.length
    || new Set(wakes.map((w) => w.wakeId)).size !== wakes.length || requests.length > 1) throw new TypeError('applyPlanWrites: not one plan\'s writes');
  const wakeRefs = wakes.map((w) => wakeRefOf(db, w.wakeId));
  const requestRef = checkRequestRefOf(db, planId);
  return db.runTransaction(async (tx) => {
    const [plan, request, ...stored] = await tx.getAll(planRefOf(db, planId), requestRef, ...wakeRefs, { fieldMask: CHECKED_FIELDS });
    if (!plan.exists) return 'plan_gone';
    if ((plan.data().rev ?? null) !== planRev) return 'rev_moved';
    const held = stored.map((s) => (s.exists ? s.data() : null));
    const there = wakes.every((w, i) => isThere(w, held[i])) && requests.every((r) => (request.data()?.recent ?? []).some((x) => x.requestId === r.from && x.night === r.record.recent[0].night));
    for (const [i, w] of there ? [] : wakes.entries()) {
      if (w.op === 'create' && held[i] !== null) return 'wake_exists';
      if (w.op === 'update' && held[i]?.state !== w.from) return 'wake_moved';
    }
    if (!there && requests.length > 0 && request.data()?.open?.requestId !== requests[0].from) return 'request_moved';
    for (const [i, w] of wakes.entries()) {
      if (w.op === 'create' && !there) { tx.create(wakeRefs[i], w.doc); continue; }
      // what another run left there stands; only dates it does not hold are added to it
      const patch = there ? {} : { ...w.patch };
      const datesRead = datesWith(w, held[i]);
      if (datesRead && (!there || datesRead !== held[i].datesRead)) patch.datesRead = datesRead;
      if (Object.keys(patch).length > 0) tx.update(wakeRefs[i], patch);
    }
    if (there) return wakes.some((w, i) => w.op === 'create' && w.doc.createdAt && held[i].createdAt === w.doc.createdAt) ? 'applied' : 'already';
    if (requests.length > 0) tx.set(requestRef, requests[0].record);
    return 'applied';
  });
}

/** Two sets of counts added, field by field, however deep. */
export function addCounts(a, b) {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = isObject(v) ? addCounts(isObject(out[k]) ? out[k] : {}, v) : (typeof out[k] === 'number' ? out[k] : 0) + v;
  return out;
}

/** The sessions between the newest night on record and this one: the nights no run decided (R-5: named, never written). */
export function missedNightsOf(newest, night) {
  if (!isIsoDay(newest) || newest >= night) return { count: 0, nights: [] };
  const nights = [];
  for (let d = sessionBefore(night, 1); d !== null && d > newest; d = sessionBefore(d, 1)) nights.push(d);
  return { count: nights.length, nights: nights.slice(0, MISSED_NIGHTS_MAX).sort() };
}

/**
 * The night's document, from one run. `summary` is decideNight's, whole; `changes` counts the writes this run really
 * applied. `partialWhy` is why the night is not finished ([] when it is); `pending` is what the next run needs to finish it
 * (run.js pendingOf), and is cleared when the night completes. A later run of a partial night replaces what the night
 * decided and adds its own changes and vendor requests.
 * Resolves `{ written: true, record }`, or `{ written: false, why: 'already_complete' | 'past_night' }`.
 */
export async function recordNight(db, { night, nowIso, summary, changes, vendorRequests, notApplied, wakesUnreadable, requestsUnused, partialWhy, pending }) {
  if (nightRefusalOf(night) !== null) throw new TypeError(`recordNight: ${night} is not a session`);
  const { night: _night, ruleVersion, changes: _decided, ...decided } = summary;
  const state = partialWhy.length === 0 ? 'complete' : 'partial';
  const ref = wakeNightRefOf(db, night);
  return db.runTransaction(async (tx) => {
    const own = await tx.get(ref);
    const newest = (await tx.get(newestNightQuery(db))).docs[0]?.data().night ?? null;
    const before = own.exists ? own.data() : null;
    // this run's own record, saved by an attempt whose answer was lost: never counted twice
    if (before?.updatedAt === nowIso && before.state === state) return { written: true, record: before };
    if (before?.state === 'complete') return { written: false, why: 'already_complete' };
    if (newest !== null && newest > night) return { written: false, why: 'past_night' };
    const record = {
      schema: WAKE_NIGHT_SCHEMA_ID, night, nightCloseIso: nightCloseIsoOf(night), state, partialWhy, ruleVersion,
      ...decided, notApplied, wakesUnreadable, requestsUnused,
      changes: before ? addCounts(before.changes, changes) : changes,
      vendorRequests: (before?.vendorRequests ?? 0) + vendorRequests,
      missed: before ? before.missed : missedNightsOf(newest, night),
      pending: state === 'complete' ? null : pending,
      runs: (before?.runs ?? 0) + 1, createdAt: before?.createdAt ?? nowIso, updatedAt: nowIso,
    };
    if (before) tx.set(ref, record);
    else tx.create(ref, record);
    return { written: true, record };
  });
}

// ── task 3.2's one write ────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Close the wakes one check answered, inside the caller's transaction (task 3.2's; nothing calls it yet). Two steps, as
 * ideaEvents/store.js appendEventsIn: this reads, so it comes before the transaction's first write; the answer's `write()`
 * is called among the writes, beside the plan's own update and its event entry.
 *   { ok: true, closing, already, write }   `closing`: the ids `write()` closes; `already`: ids this same check closed
 *                                           before (a retried check closes nothing twice)
 *   { ok: false, code, wakeIds }            nothing may be written: `wakes_invalid` (no ids, one id twice, no check id, a
 *                                           night that is not a session, a time that is not one), or `wake_not_open`, with
 *                                           the ids that are missing, another plan's, or not open
 */
export async function closeWakesIn(tx, db, { planId, wakeIds, checkId, night, nowIso }) {
  const ids = Array.isArray(wakeIds) ? wakeIds : [];
  if (!hasText(planId) || !hasText(checkId) || ids.length === 0 || !ids.every((id) => /^[0-9a-f]{64}$/.test(id)) || new Set(ids).size !== ids.length
    || nightRefusalOf(night) !== null || !Number.isFinite(Date.parse(nowIso))) return { ok: false, code: 'wakes_invalid', wakeIds: ids };
  const refs = ids.map((id) => wakeRefOf(db, id));
  const stored = (await tx.getAll(...refs, { fieldMask: ['wakeId', 'planId', 'state', 'opened.night', 'closed.checkId'] })).map((s) => (s.exists ? s.data() : null));
  const already = ids.filter((_, i) => stored[i]?.planId === planId && stored[i].state === 'closed' && stored[i].closed?.checkId === checkId);
  const closing = ids.filter((id, i) => wakeProblemOf(stored[i], id) === null && stored[i].planId === planId && stored[i].state === 'open' && stored[i].opened.night <= night);
  const refused = ids.filter((id) => !already.includes(id) && !closing.includes(id));
  if (refused.length > 0) return { ok: false, code: 'wake_not_open', wakeIds: refused };
  return {
    ok: true, closing, already,
    write: () => { for (const id of closing) tx.update(wakeRefOf(db, id), { state: 'closed', closed: { night, checkId, at: nowIso } }); },
  };
}
