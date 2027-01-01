// api/_utils/ideaPlans/store.js
//
// THE PLAN FILE'S STORE (beta task 2.1, session 2; the founder's "go" of 16 Dec 2026, the Phase 0 answers Q5 to Q8 and
// rulings R3 to R7). The plan's record is model.js's: this module reads it and writes what planOf and stoppedPlanOf
// return, and builds no plan field of its own.
//
//   savePlan   ONE transaction, every read before every write: the session (the owner check), its research record (the
//              builder takes it, ruling R1), the plan and the player's counter. A plan for this form is answered first
//              and nothing is written (a repeat, also at the limit, also after a stop: `replay: true`). Then, in order:
//              the form's shape, the record, the choice and the finished state (planOf), the limit. Then ONE tx.create
//              of the plan and ONE tx.set of the counter.
//   stopPlan   ONE transaction: the plan and the counter, read first. A missing plan and a stranger's answer alike
//              (plan_not_found), before the rev is looked at; an ended plan is answered unchanged, whatever rev it
//              sends (ruling R7); a stale rev is plan_stale with the plan as it is now. Then ONE tx.update of the plan
//              (stoppedPlanOf) and ONE tx.set of the counter, its own id removed.
//   readPlan   the caller's plan, or plan_not_found (a missing and a stranger's answer alike).
//   listPlans  the caller's plans, by a query on their id alone, sorted here: followed first, newest first (ruling R5).
//
// The player's id is always the caller's, handed in by the route from the verified token; no body field reaches this
// module as an id. The counter, ideaPlanIndex/{uid} = { userId, following: [planId, …], updatedAt }, is read and written
// in the same transaction as the plan it counts, so two saves at once cannot both pass the limit (Q6): a query counting
// the plans could not stop that, because a plan another transaction creates is not among this one's reads.
//
// The event record (beta task 2.2, session 2): savePlan and stopPlan each take one optional argument, `events(plan)`, a
// builder the route hands in on the plan action or, for stopPlan, the update panel's Stop hands in on the `panel` action
// (planUpdates/store.js stopFromPanel, beta task 3.3), both behind the form's own switch. It is called inside the
// transaction with the plan this call writes, on the path that writes it only (a replay writes no entry), and its
// entries are read before
// the first write and created with the plan (ideaEvents/store.js appendEventsIn). A builder that throws leaves the plan
// as it is and adds one to the form session's gap count: savePlan writes it on the session it already read; stopPlan
// reads the session for it, only then and still before any write. Given none, a call makes no read and no write more.
//
// Scale note (ruling R5): the list reads every plan of the player, with no cap and no composite index. A plan needs a
// finished form, and a player opens at most PER_DAY investigations a day, so a pilot player's plans are few. A cap, a
// page or an ordered query (with its index) is for the day that stops being true.

import {
  IDEA_PLANS_COLLECTION, IDEA_PLAN_INDEX_COLLECTION, PLAN_FOLLOW_MAX, PLAN_SCHEMA_ID, PLAN_STATUSES, planOf, stoppedPlanOf,
} from './model.js';
import { sessionRefOf, shapeIn } from '../sharedResearch/store.js';
import { isOwnedSession, refuse } from '../sharedResearch/session.js';
import { researchWorkRefOf } from '../researchRecords/store.js';
import { isHostId, isOwnedRecord } from '../researchRecords/model.js';
import { FORM_SHAPE, FORM_SCHEMA_ID } from '../../../src/constants/sharedResearch.js';
import { appendEventsIn, eventGapPatchOf } from '../ideaEvents/store.js';

export const planRefOf = (db, planId) => db.collection(IDEA_PLANS_COLLECTION).doc(planId);
export const planIndexRefOf = (db, uid) => db.collection(IDEA_PLAN_INDEX_COLLECTION).doc(uid);
const dataOf = (snap) => (snap?.exists ? snap.data() : null);
const hasText = (v) => typeof v === 'string' && v.length > 0;

/** Is this stored plan the caller's? A missing document, another schema, a stranger's plan or an unknown status: no. */
export const isOwnedPlan = (plan, uid) => plan !== null && typeof plan === 'object' && !Array.isArray(plan)
  && hasText(uid) && plan.userId === uid && plan.schema === PLAN_SCHEMA_ID && PLAN_STATUSES.includes(plan.status);

/**
 * The plan ids the caller's counter holds, each once. A missing counter holds none. A counter that exists but is not the
 * caller's, or has no list, is refused as a server error (it fails closed): read as empty, it would let a sixth plan be
 * followed, and a stop would wipe the others' ids.
 */
export function followingOf(index, uid) {
  if (index === null || index === undefined) return [];
  if (index.userId !== uid || !Array.isArray(index.following)) throw new Error('ideaPlanIndex: a counter that is not the caller\'s');
  return [...new Set(index.following.filter(hasText))];
}

/** A plan as the list shows it: its stock, its state, its next check and its newest story line. */
export function planRowOf(plan) {
  const last = Array.isArray(plan.story) && plan.story.length > 0 ? plan.story.at(-1) : null;
  return {
    planId: plan.planId,
    symbol: plan.choice?.symbol ?? null,
    name: plan.choice?.name ?? null,
    status: plan.status,
    health: plan.health ?? null,
    nextCheckDate: plan.nextCheck?.date ?? null,
    lastLine: last ? { day: last.day ?? null, text: last.text ?? null } : null,
  };
}

/** Followed first; then the newest first (by when the player started following); then by id, so the order is total. */
const listOrder = (a, b) => {
  if (a.status !== b.status) return a.status === 'following' ? -1 : 1;
  if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? 1 : -1;
  return a.planId < b.planId ? -1 : a.planId > b.planId ? 1 : 0;
};

/**
 * Follow a finished form (`sessionId`: the form session's id, which is the plan's id). Resolves `{ plan, replay }`;
 * refuses with session_not_found (a missing or a stranger's session, or one whose research record is not its own),
 * invalid_intent (not a form), plan_no_choice, plan_not_finished or plan_limit. `nowIso` is minted once by the caller,
 * so a retried transaction builds the same plan. `atFollow`: the caller's rule for what the plan keeps from this moment
 * (model.js planOf), called with the plan and the form's session this transaction already read: it reads nothing, and a
 * rule that throws leaves the field null and the follow as it is.
 */
export async function savePlan(db, { uid, sessionId, nowIso, events = null, atFollow = null }) {
  if (!hasText(uid)) throw new TypeError('savePlan needs the signed-in player\'s id');
  if (!isHostId(sessionId)) throw refuse(400, 'invalid_request');
  const sessionRef = sessionRefOf(db, sessionId);
  const planRef = planRefOf(db, sessionId);
  const indexRef = planIndexRefOf(db, uid);
  return db.runTransaction(async (tx) => {
    const session = dataOf(await tx.get(sessionRef));
    // the caller's session, and the one stored at this id (planOf takes the plan's id from the session's own field)
    if (!isOwnedSession(session, uid) || session.sessionId !== sessionId) throw refuse(404, 'session_not_found');
    const recordId = session.researchWorkId;
    const record = hasText(recordId) ? dataOf(await tx.get(researchWorkRefOf(db, recordId))) : null;
    const stored = dataOf(await tx.get(planRef));
    const index = dataOf(await tx.get(indexRef));
    // a plan for this form is answered first, and nothing is written: a repeat, also at the limit, also after a stop (R7)
    if (stored !== null) {
      if (!isOwnedPlan(stored, uid)) throw refuse(404, 'session_not_found');
      return { plan: stored, replay: true };
    }
    if (shapeIn(session) !== FORM_SHAPE || session.form?.schema !== FORM_SCHEMA_ID) throw refuse(400, 'invalid_intent', { reason: 'shape' });
    if (!isOwnedRecord(record, uid) || record.researchWorkId !== recordId) throw refuse(404, 'session_not_found');
    const built = planOf({ session, record, userId: uid, nowIso, atFollow });
    if (!built.ok) throw refuse(400, built.code);
    // the other plans the counter holds (an id already there, with no plan written, is never counted twice)
    const others = followingOf(index, uid).filter((id) => id !== sessionId);
    if (others.length >= PLAN_FOLLOW_MAX) throw refuse(409, 'plan_limit');
    const appended = events ? await appendEventsIn(tx, db, () => events(built.plan), { uid, sessionId, kind: 'plan_followed' }) : null;
    tx.create(planRef, built.plan);
    tx.set(indexRef, { userId: uid, following: [...others, sessionId], updatedAt: nowIso });
    if (appended?.gap) tx.update(sessionRef, eventGapPatchOf(session));
    appended?.write();
    return { plan: built.plan, replay: false };
  });
}

/**
 * Stop following a plan. Resolves `{ plan, replay }` (`replay`: the plan had already ended, and is answered as it is);
 * refuses with plan_not_found (a missing or a stranger's plan, whatever rev is sent) or plan_stale, with the plan.
 */
export async function stopPlan(db, { uid, planId, rev, nowIso, events = null }) {
  if (!hasText(uid)) throw new TypeError('stopPlan needs the signed-in player\'s id');
  if (!isHostId(planId)) throw refuse(400, 'invalid_request');
  const planRef = planRefOf(db, planId);
  const indexRef = planIndexRefOf(db, uid);
  return db.runTransaction(async (tx) => {
    const stored = dataOf(await tx.get(planRef));
    const index = dataOf(await tx.get(indexRef));
    if (!isOwnedPlan(stored, uid)) throw refuse(404, 'plan_not_found');
    if (stored.status !== 'following') return { plan: stored, replay: true };
    if (rev !== stored.rev) throw refuse(409, 'plan_stale', { plan: stored });
    const stopped = stoppedPlanOf(stored, { nowIso });
    const appended = events ? await appendEventsIn(tx, db, () => events(stopped), { uid, sessionId: planId, kind: 'plan_stopped' }) : null;
    // a gap is counted on the form session, read only when there is one to count (still before any write)
    const sessionRef = appended?.gap ? sessionRefOf(db, planId) : null;
    const session = sessionRef ? dataOf(await tx.get(sessionRef)) : null;
    tx.update(planRef, stopped);
    tx.set(indexRef, { userId: uid, following: followingOf(index, uid).filter((id) => id !== planId), updatedAt: nowIso });
    if (sessionRef && isOwnedSession(session, uid)) tx.update(sessionRef, eventGapPatchOf(session));
    else if (sessionRef) console.error(`[idea-events] the gap could not be counted: no form session ${planId} of the player's`);
    appended?.write();
    return { plan: stopped, replay: false };
  });
}

/** The caller's plan, whole, or plan_not_found. */
export async function readPlan(db, { uid, planId }) {
  if (!isHostId(planId)) throw refuse(400, 'invalid_request');
  const plan = dataOf(await planRefOf(db, planId).get());
  if (!isOwnedPlan(plan, uid)) throw refuse(404, 'plan_not_found');
  return plan;
}

/** The caller's plans as rows, followed first and newest first; `following` is counted from the same rows. */
export async function listPlans(db, { uid }) {
  if (!hasText(uid)) throw new TypeError('listPlans needs the signed-in player\'s id');
  const snap = await db.collection(IDEA_PLANS_COLLECTION).where('userId', '==', uid).get();
  const rows = snap.docs.map((d) => d.data()).filter((p) => isOwnedPlan(p, uid)).sort(listOrder).map(planRowOf);
  return { plans: rows, following: rows.filter((r) => r.status === 'following').length, max: PLAN_FOLLOW_MAX };
}
