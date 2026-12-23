// api/_utils/playerSpend/store.js
//
// THE PLAYER'S LEDGER IN FIRESTORE (beta task 2.3, session 1). Each function runs inside the CALLER'S transaction, so a
// reservation lands in the same commit as the step that admits it, and a settlement in the same commit as the step
// that records it. Every write it makes is whole: the ledger by one tx.set of the planned document, an operation by
// tx.create (once) or tx.update (its closing). Session 2 wired the research form: sharedResearch/store.js is the one
// caller (beginStep reserves; recordStep, recordRead and failStep settle or release), and api/forge/shared-research.js
// keeps the refusal counts beside it (refusals.js).
//
// THE CALLING RULE. Firestore's server SDK refuses a read after a write in one transaction (the in-memory doubles do
// not), and each function here reads first and writes after. So a caller makes at most ONE ledger call in a
// transaction, after its own last read and before its own first write. A caller that writes first, or calls the ledger
// twice in one transaction, fails on the server; store.test.js holds every row to that rule.
//
//   reservePlayerSpend   reads the master switch, the ledger, the operation and every stale open operation; then, unless
//                        refused, ONE tx.create of the operation, ONE tx.update per stale operation settled in full, and
//                        ONE tx.set of the ledger. A refusal writes nothing.
//   settlePlayerSpend    reads the ledger and the operation; then ONE tx.update of the operation and ONE tx.set of the
//                        ledger. Never gated by the switch: what a call cost is always recorded.
//   releasePlayerSpend   the same, at no charge, only for a step that made no model call and no search.
//   readPlayerSpendRoom  reads the master switch and the ledger and answers what the month has room for; it writes
//                        nothing (plans from a direction, session 1).
//   readPlayerSpendMonth one player's month, by line, for us (server only; never sent to a player). Three reads outside
//                        any transaction (the ledger, the month's operations, the refusal counts), so a figure may be
//                        one write behind another; it writes nothing.
//
// Every refusal is logged, with its code and no dollar figure: PLAYER_SPEND_STATE_INVALID (an error: the stored ledger
// is not as written) or PLAYER_SPEND_REFUSED (the switch, the month's limit, the open list, a conflict...).
//
// The player's id is the caller's to supply: the route hands in the signed-in request's id, and sharedResearch/store.js
// reserves and settles under it only after the session's owner check, never from a body field. Each
// player's money lives under their own document, so one player's calls never read or touch another's.

import { PLAYER_SPEND_LIMITS } from './limits.js';
import { readPaidCallsSwitch } from './switch.js';
import {
  PLAYER_SPEND_COLLECTION, PLAYER_SPEND_OPS_COLLECTION, CHARGE_ABOVE_RESERVATION, isUid, staleOpenIdsOf,
  planReserve, planSettle, planRelease, planRoom, monthViewOf,
} from './ledger.js';
import { OP_ID } from './money.js';
import { refusalCountRefOf, refusalCountsOf } from './refusals.js';

export const ledgerRefOf = (db, uid) => db.collection(PLAYER_SPEND_COLLECTION).doc(uid);
export const opRefOf = (db, uid, opId) => ledgerRefOf(db, uid).collection(PLAYER_SPEND_OPS_COLLECTION).doc(opId);
const dataOf = (snap) => (snap?.exists ? snap.data() : null);
/**
 * One read in the caller's transaction, always as a promise. The server SDK throws at once (not a rejection) on a read
 * after a write; made a rejection here, a read that fails beside others in one Promise.all never leaves another read's
 * failure unhandled (an unhandled rejection can end the process).
 */
const readOf = (tx, ref) => new Promise((resolve) => { resolve(tx.get(ref)); });

/** The ids a document path is built from are checked before any ref is made, so a malformed id is never read. */
function checkedPath(fn, uid, opId) {
  if (!isUid(uid)) throw new Error(`${fn}: uid must be a player's id (1 to 128 characters, no slash); the caller takes it from the signed-in request`);
  if (typeof opId !== 'string' || !OP_ID.test(opId)) throw new Error(`${fn}: opId must be a safe document id`);
}

/**
 * Every refusal, one line: the function, the code, the player, the operation and why (for the switch, its state, so a
 * stop and a malformed document are told apart). Never a dollar figure. Logged inside the caller's transaction: a
 * refusal that a retry then admits has still logged its line, so a count from the logs is an upper bound.
 */
function logRefusal(fn, uid, opId, result) {
  const why = result.why ? ` (${result.why})` : (result.switch ? ` (switch ${result.switch})` : '');
  if (result.code === 'spend_state_invalid') console.error(`[PlayerSpend] PLAYER_SPEND_STATE_INVALID ${fn} ${uid} ${opId}${why}; refused, nothing written`);
  else console.warn(`[PlayerSpend] PLAYER_SPEND_REFUSED ${fn} ${result.code} ${uid} ${opId}${why}; nothing written`);
}

/** Logged inside the caller's transaction, before it commits: a retry logs it again, and a failed commit records nothing. */
function logAbove(uid, opId, above) {
  if (above) console.error(`[PlayerSpend] PLAYER_SPEND_CHARGE_ABOVE_RESERVATION ${uid} ${opId} (${CHARGE_ABOVE_RESERVATION}): model over by ${above.modelOverUsd} USD, searches over by ${above.searchOverUsd} USD; to be recorded as charged when the caller's transaction commits`);
}

/**
 * Reserve a paid call's maximum before the call, in the caller's transaction.
 * @param {object} args { uid, opId, line, purpose, sessionId, model: { id, maxInputTokens, maxOutputTokens, attempts, cacheTtl, serverTools }, searches, nowIso }
 * @param {{ limits?: object }} [options] the limit set (default: the set in force)
 * @returns {Promise<object>} { ok: true, ... } or { ok: false, code, ... }; no dollar figure either way
 */
export async function reservePlayerSpend(tx, db, args, { limits = PLAYER_SPEND_LIMITS } = {}) {
  checkedPath('reservePlayerSpend', args?.uid, args?.opId);
  const { uid, opId } = args;
  const [switchState, ledgerSnap, opSnap] = await Promise.all([
    readPaidCallsSwitch(tx, db), readOf(tx, ledgerRefOf(db, uid)), readOf(tx, opRefOf(db, uid, opId)),
  ]);
  const ledger = dataOf(ledgerSnap);
  const op = dataOf(opSnap);
  const staleIds = staleOpenIdsOf(ledger, args.nowIso);
  const staleSnaps = await Promise.all(staleIds.map((staleId) => readOf(tx, opRefOf(db, uid, staleId))));
  const staleOps = Object.fromEntries(staleIds.map((staleId, i) => [staleId, dataOf(staleSnaps[i])]));
  const plan = planReserve({ ledger, op, staleOps, switchState }, args, limits);
  if (!plan.result.ok) { logRefusal('reservePlayerSpend', uid, opId, plan.result); return plan.result; }
  if (plan.ledger === null) return plan.result; // a replay: written before
  for (const [staleId, patch] of Object.entries(plan.stalePatches)) tx.update(opRefOf(db, uid, staleId), patch);
  tx.create(opRefOf(db, uid, opId), plan.opDoc);
  tx.set(ledgerRefOf(db, uid), plan.ledger);
  return plan.result;
}

/**
 * Settle a reservation after the call, in the caller's transaction: each attempt made (its usage, or null when
 * unreadable) and each search made (its reported USD, or null when none was reported).
 * @param {object} args { uid, opId, nowIso, attempts, searches }
 */
export async function settlePlayerSpend(tx, db, args) {
  checkedPath('settlePlayerSpend', args?.uid, args?.opId);
  const { uid, opId } = args;
  const [ledgerSnap, opSnap] = await Promise.all([readOf(tx, ledgerRefOf(db, uid)), readOf(tx, opRefOf(db, uid, opId))]);
  const plan = planSettle({ ledger: dataOf(ledgerSnap), op: dataOf(opSnap) }, args);
  if (!plan.result.ok) { logRefusal('settlePlayerSpend', uid, opId, plan.result); return plan.result; }
  // A replay, or closed earlier in full at no less than this charge: nothing more to write. (Closed earlier in full
  // below this charge, the plan writes what it cost above that maximum, flagged.)
  if (plan.ledger === null) return plan.result;
  tx.update(opRefOf(db, uid, opId), plan.opPatch);
  tx.set(ledgerRefOf(db, uid), plan.ledger);
  logAbove(uid, opId, plan.above);
  return plan.result;
}

/**
 * Release a reservation at no charge, in the caller's transaction. Only for a step that made no model call and no
 * search, and the caller must say so: { modelCalls: 0, searches: 0 }.
 * @param {object} args { uid, opId, nowIso, modelCalls: 0, searches: 0 }
 */
export async function releasePlayerSpend(tx, db, args) {
  checkedPath('releasePlayerSpend', args?.uid, args?.opId);
  const { uid, opId } = args;
  const [ledgerSnap, opSnap] = await Promise.all([readOf(tx, ledgerRefOf(db, uid)), readOf(tx, opRefOf(db, uid, opId))]);
  const plan = planRelease({ ledger: dataOf(ledgerSnap), op: dataOf(opSnap) }, args);
  if (!plan.result.ok) { logRefusal('releasePlayerSpend', uid, opId, plan.result); return plan.result; }
  if (plan.ledger === null) return plan.result;
  tx.update(opRefOf(db, uid, opId), plan.opPatch);
  tx.set(ledgerRefOf(db, uid), plan.ledger);
  return plan.result;
}

/**
 * What the month has room for, READ AND NEVER WRITTEN (plans from a direction, session 1): the master switch and the
 * ledger, then the ledger's own answer (ledger.js planRoom: the room and the admission rule a reservation uses). In a
 * caller's transaction it is that transaction's one ledger call (`reader` is the transaction); outside any, `reader` is
 * anything with `get(ref)`. It reads no operation: a stale open reservation already holds the maximum the sweep charges.
 * A refusal (the switch stopped, a ledger not as written) is logged as every refusal is, and answered, never thrown.
 * @param {{ get: Function }} reader  the caller's transaction, or `{ get: (ref) => ref.get() }`
 * @param {{ uid, line, nowIso, asks: Array<{ model, searches, times, plusUsd }> }} args
 * @returns {Promise<{ ok: true, month: string, covers: boolean[] } | { ok: false, code: string }>} no dollar figure
 */
export async function readPlayerSpendRoom(reader, db, args, { limits = PLAYER_SPEND_LIMITS } = {}) {
  if (!isUid(args?.uid)) throw new Error('readPlayerSpendRoom: uid must be a player\'s id (1 to 128 characters, no slash); the caller takes it from the signed-in request');
  const [switchState, ledgerSnap] = await Promise.all([readPaidCallsSwitch(reader, db), readOf(reader, ledgerRefOf(db, args.uid))]);
  const result = planRoom({ ledger: dataOf(ledgerSnap), switchState }, args, limits);
  if (!result.ok) logRefusal('readPlayerSpendRoom', args.uid, 'room', result);
  return result;
}

/**
 * One player's month (`YYYY-MM`, Eastern), by line, with its open reservations: for us, server only. Reads the
 * ledger and the month's operations (one query on the operation's month), outside any transaction: the two reads are
 * not one moment, so a reservation or settlement landing between them shows as the ledger disagreeing. Read again.
 * `refusals` (session 2, the founder's answer 1): how many reservations the month refused for lack of room
 * (month_limit) or a stopped switch (paid_calls_stopped), from the separate count the form's caller keeps
 * (refusals.js); a third read, best-effort as the count's write is, so it may run behind the logs.
 * @param {{ uid: string, month: string, limits?: object }} args  `limits`: the set in force (default), shown beside
 *   the month's own record of its limit
 */
export async function readPlayerSpendMonth(db, { uid, month, limits = PLAYER_SPEND_LIMITS }) {
  if (!isUid(uid)) throw new Error('readPlayerSpendMonth: uid must be a player\'s id');
  if (typeof month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new Error('readPlayerSpendMonth: month must be YYYY-MM');
  const ledger = dataOf(await ledgerRefOf(db, uid).get());
  const snap = await ledgerRefOf(db, uid).collection(PLAYER_SPEND_OPS_COLLECTION).where('month', '==', month).get();
  const refusals = refusalCountsOf(dataOf(await refusalCountRefOf(db, uid, month).get()));
  return {
    ...monthViewOf({ uid, month, ledger, ops: snap.docs.map((d) => d.data()), set: limits }),
    refusals,
    refusalsNote: 'counted, best-effort, outside the refused transaction: month_limit and paid_calls_stopped (refusals.js); each counted refusal is also logged as PLAYER_SPEND_REFUSED',
  };
}
