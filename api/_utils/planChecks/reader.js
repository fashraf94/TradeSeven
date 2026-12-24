// api/_utils/planChecks/reader.js
//
// Beta task 3.2, session 2 (the go of 23 Dec 2026, section 2 point 6) — THE CHECK'S TWO READERS, and the night scripts'
// read. They read; they write nothing. Server only: each loads a store no client may read (firestore.rules), and no route
// calls any of them yet.
//
//   readPlayerUpdates   one player's updates, the newest first, for task 3.3 (whose route it is; none is built here).
//   readCheckOwed       is a check owed for this plan, since when, and why: for the archetype's read (stage 6), which
//                       shows "check pending" while a wake is open.
//   readNightChecks     one night's checks, every player's, whole: for the two night scripts only (the founder's own
//                       look at a night). Never for a route: a check's record is not a player's to read.
//   readUnfinishedChecks  every check still running, of any night, as its plan, its night and its claim's time: for the
//                       check's night script only, which counts the plans held behind an earlier night's unfinished
//                       check. Never for a route.
//
// WHO MAY CALL WHICH is held function by function (planChecks.guards.test.js): the two night readers are named by the
// night scripts and by nothing a route can load; the two player readers by no shipped file yet.
//
// ONLY THAT PLAYER. Each is asked with the signed-in player's id, which the caller takes from the request and never
// from a body field. An update is the player's only when its own `userId` says so, read from the document; a wake, the
// same. Another player's document is never returned, whatever id is asked.
//
// NO INDEX. The updates are found by one equality on `userId` (the automatic single-field index answers it) and put in
// order here, in memory: a player has at most five followed plans and one update a plan and a night. The day that stops
// being enough, an ordered query with its own index is a later task's (nothing is deployed by this one).

import { readOpenWakesOfPlan } from '../planWakes/reader.js';
import { CHECK_RUN_SCHEMA_ID, IDEA_CHECKS_COLLECTION, IDEA_UPDATES_COLLECTION, UPDATE_SCHEMA_ID, hasText, isIsoDay, isObject } from './model.js';

/** The most updates one read returns. */
export const UPDATES_READ_MAX = 50;

const isUpdateOf = (u, uid) => isObject(u) && u.schema === UPDATE_SCHEMA_ID && u.userId === uid && hasText(u.updateId) && hasText(u.planId) && isIsoDay(u.night);
// the newest night first; within a night the newest check; then by id, so the order never depends on the store's
const newestFirst = (a, b) => (a.night !== b.night ? (a.night < b.night ? 1 : -1) : String(a.at) !== String(b.at) ? (String(a.at) < String(b.at) ? 1 : -1) : (a.updateId < b.updateId ? -1 : 1));

/**
 * One player's updates, the newest first.
 * @param {object} db
 * @param {{ uid: string, planId?: string|null, limit?: number }} p  `planId`: only that plan's
 * @returns {Promise<{ updates: object[], more: boolean }>}  `more`: the player has more than were returned
 */
export async function readPlayerUpdates(db, { uid, planId = null, limit = UPDATES_READ_MAX }) {
  if (!hasText(uid)) throw new TypeError('readPlayerUpdates needs the signed-in player\'s id');
  const max = Number.isSafeInteger(limit) && limit > 0 ? Math.min(limit, UPDATES_READ_MAX) : UPDATES_READ_MAX;
  const snap = await db.collection(IDEA_UPDATES_COLLECTION).where('userId', '==', uid).get();
  const mine = snap.docs.map((d) => d.data()).filter((u) => isUpdateOf(u, uid) && (planId === null || u.planId === planId)).sort(newestFirst);
  return { updates: mine.slice(0, max), more: mine.length > max };
}

/**
 * Is a check owed for this plan, since when, and why.
 * @param {object} db
 * @param {{ uid: string, planId: string }} p
 * @returns {Promise<{ owed: boolean, since: string|null, reasons: string[], wakes: number, unreadable: number }>}
 *   owed        the plan has an open wake: a check has been asked for and has not answered it yet ("check pending")
 *   since       the earliest night one of them opened; null when none is owed
 *   reasons     why, by the wake's own codes (planWakes/model.js WAKE_REASONS), each once, sorted
 *   wakes       how many open wakes
 *   unreadable  open wakes stored under this plan's id that cannot be used: said, never counted as owed and never
 *               skipped silently. A count only, and of the plan id asked: a wake that cannot be read cannot say whose
 *               it is. The caller asks for a plan it has already read as the player's.
 */
export async function readCheckOwed(db, { uid, planId }) {
  if (!hasText(uid) || !hasText(planId)) throw new TypeError('readCheckOwed needs the signed-in player\'s id and the plan\'s');
  const { wakes, unreadable } = await readOpenWakesOfPlan(db, { planId });
  const mine = wakes.filter((w) => w.userId === uid);
  return {
    owed: mine.length > 0,
    since: mine.length > 0 ? mine.map((w) => w.opened.night).sort()[0] : null,
    reasons: [...new Set(mine.map((w) => w.reason).filter(hasText))].sort(),
    wakes: mine.length,
    unreadable: unreadable.length,
  };
}

/**
 * One night's checks, every player's, whole: one equality query on `night` (the automatic single-field index answers
 * it). For the night scripts only, which print counts and codes and nothing of a player.
 * @returns {Promise<object[]>}
 */
export async function readNightChecks(db, { night }) {
  if (!isIsoDay(night)) throw new TypeError('readNightChecks needs the night');
  const snap = await db.collection(IDEA_CHECKS_COLLECTION).where('night', '==', night).get();
  return snap.docs.map((d) => d.data());
}

/**
 * Every check still running, of any night: one equality query on `state`. For the check's night script only. Each is
 * `{ planId, night, claimAt }`: no player, and nothing of the check's record.
 * @returns {Promise<{ planId: string, night: string, claimAt: string|null }[]>}
 */
export async function readUnfinishedChecks(db) {
  const snap = await db.collection(IDEA_CHECKS_COLLECTION).where('state', '==', 'running').get();
  return snap.docs.map((d) => d.data()).filter((c) => isObject(c) && c.schema === CHECK_RUN_SCHEMA_ID && hasText(c.planId) && isIsoDay(c.night))
    .map((c) => ({ planId: c.planId, night: c.night, claimAt: hasText(c.claim?.at) ? c.claim.at : null }));
}
