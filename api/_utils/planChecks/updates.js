// api/_utils/planChecks/updates.js
//
// Beta task 3.3, the update panel (the plan thread's rulings of 24 Dec 2026, answers 1 and 2) — WHAT A PLAYER'S ROUTE MAY
// LOAD OF THE CHECK: the player's own updates, and nothing else. It reads; it writes nothing. Server only: it names a
// store no client may read (firestore.rules).
//
// A FILE OF ITS OWN, THAT LOADS NO WAKES. The readers in reader.js load the wakes' reader (readCheckOwed asks which wakes
// are open), and no player's route may reach a wake (planWakes.census.test.js: "task 3.3's route will read updates, never
// wakes"). So the updates' reader lives here and imports the check's model alone: a route that loads this file reaches
// no wake, no check's record and no writer. planChecks.guards.test.js holds what this file imports, and who names each
// of its functions, function by function.
//
//   readPlayerUpdates   one player's updates, the newest first (moved here from reader.js, unchanged).
//   playerUpdateRefOf   one update's document, by its id: for a caller that reads it inside its own transaction.
//   ownUpdateOf         a stored document as the asking player's own update, or null.
//   updateReadOf        the update's optional `read` block, as a player may be sent it, or null.
//   updateReadBlockOf   the same block, made: for the check's own build, which writes it (check.js).
//
// ONLY THAT PLAYER. Each is asked with the signed-in player's id, which the caller takes from the request and never from
// a body field. An update is the player's only when its own `userId` says so, read from the document. Another player's
// document is never returned, whatever id is asked.
//
// NO INDEX. The updates are found by one equality on `userId` (the automatic single-field index answers it) and put in
// order here, in memory: a player has at most five followed plans and one update a plan and a night. The day that stops
// being enough, an ordered query with its own index is a later task's (nothing is deployed by this one).
//
// WHAT THE CHECK READ (answer 1). An update MAY hold a block
//   read { headlines, headlinesCut, priceNights, reportCalendar }
// headlines: how many headlines the check was handed; headlinesCut: the vendor's answer was cut at its limit, so there
// were more; priceNights: how many nights of stored prices the check read; reportCalendar: the report calendar was read.
// THESE ARE COUNTS OF WHAT WAS READ, never of calls, searches or money. The check writes the block on every update it
// makes (since 25 Dec 2026), through updateReadBlockOf, so there is one definition of it. An update of an earlier check
// holds none: updateReadOf answers null, and the panel's part D is not drawn. A block that is not exactly these four,
// each of its kind, is read as no block: a player is never sent half of one.

import { IDEA_UPDATES_COLLECTION, UPDATE_SCHEMA_ID, hasText, isIsoDay, isObject } from './model.js';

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

/** One update's document, by its id (the update is stored at its own id: store.js). The caller reads it, in its own transaction or outside one. */
export function playerUpdateRefOf(db, updateId) {
  if (!hasText(updateId)) throw new TypeError('playerUpdateRefOf needs the update\'s id');
  return db.collection(IDEA_UPDATES_COLLECTION).doc(updateId);
}

/**
 * A stored document as the asking player's own update, or null: this schema, this player (by the document's own
 * `userId`), stored under the id asked for, and, when a plan is named, that plan's.
 * @param {*} data  what the document holds (undefined or null when there is none)
 * @param {{ uid: string, updateId: string, planId?: string|null }} p
 */
export function ownUpdateOf(data, { uid, updateId, planId = null }) {
  if (!hasText(uid) || !hasText(updateId)) throw new TypeError('ownUpdateOf needs the signed-in player\'s id and the update\'s');
  return isUpdateOf(data, uid) && data.updateId === updateId && (planId === null || data.planId === planId) ? data : null;
}

/** The `read` block's four fields, each with its kind: a count is a whole number, zero or more. */
export const UPDATE_READ_FIELDS = Object.freeze({ headlines: 'count', headlinesCut: 'boolean', priceNights: 'count', reportCalendar: 'boolean' });
const isCount = (n) => Number.isSafeInteger(n) && n >= 0;
const fits = (kind, v) => (kind === 'count' ? isCount(v) : typeof v === 'boolean');
const isReadBlock = (r) => isObject(r) && Object.keys(r).length === Object.keys(UPDATE_READ_FIELDS).length && Object.entries(UPDATE_READ_FIELDS).every(([k, kind]) => Object.hasOwn(r, k) && fits(kind, r[k]));

/** The update's `read` block as a player may be sent it: its four named fields, or null when the update holds none (or one that is not exactly the four). */
export function updateReadOf(update) {
  const r = update?.read;
  return isReadBlock(r) ? { headlines: r.headlines, headlinesCut: r.headlinesCut, priceNights: r.priceNights, reportCalendar: r.reportCalendar } : null;
}

/**
 * The `read` block, made (for the check's own build, which writes it on the update): counts of what the check read. It
 * throws on anything but the four fields, each of its kind, so a mistake is a test failure and never a stored block.
 */
export function updateReadBlockOf({ headlines, headlinesCut, priceNights, reportCalendar }) {
  const block = { headlines, headlinesCut, priceNights, reportCalendar };
  if (!isReadBlock(block)) throw new TypeError('updateReadBlockOf: headlines and priceNights are whole numbers, headlinesCut and reportCalendar true or false');
  return Object.freeze(block);
}
