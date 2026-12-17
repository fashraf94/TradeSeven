// api/_utils/playerSpend/store.js
//
// THE PLAYER'S LEDGER IN FIRESTORE (beta task 2.3, session 1). Each function runs inside the CALLER'S transaction, so a
// reservation lands in the same commit as the step that admits it, and a settlement in the same commit as the step
// that records it (session 2 wires the form). Each reads everything it needs first and writes only after, so the
// caller must call it after its own last read. Every write it makes is whole: the ledger by one tx.set of the planned
// document, an operation by tx.create (once) or tx.update (its closing).
//
//   reservePlayerSpend   reads the master switch, the ledger, the operation and every stale open operation; then, unless
//                        refused, ONE tx.create of the operation, ONE tx.update per stale operation settled in full, and
//                        ONE tx.set of the ledger. A refusal writes nothing.
//   settlePlayerSpend    reads the ledger and the operation; then ONE tx.update of the operation and ONE tx.set of the
//                        ledger. Never gated by the switch: what a call cost is always recorded.
//   releasePlayerSpend   the same, at no charge, only for a step that made no model call and no search.
//   readPlayerSpendMonth one player's month, by line, for us (server only; never sent to a player).
//
// The player's id is the caller's to supply: session 2's route must hand in the signed-in request's id (or the
// owner-checked session's), never a body field. Nothing in session 1 enforces that; it is a duty of that caller. Each
// player's money lives under their own document, so one player's calls never read or touch another's.

import { PLAYER_SPEND_LIMITS } from './limits.js';
import { readPaidCallsSwitch } from './switch.js';
import {
  PLAYER_SPEND_COLLECTION, PLAYER_SPEND_OPS_COLLECTION, CHARGE_ABOVE_RESERVATION, isUid, staleOpenIdsOf,
  planReserve, planSettle, planRelease, monthViewOf,
} from './ledger.js';
import { OP_ID } from './money.js';

export const ledgerRefOf = (db, uid) => db.collection(PLAYER_SPEND_COLLECTION).doc(uid);
export const opRefOf = (db, uid, opId) => ledgerRefOf(db, uid).collection(PLAYER_SPEND_OPS_COLLECTION).doc(opId);
const dataOf = (snap) => (snap?.exists ? snap.data() : null);

/** The ids a document path is built from are checked before any ref is made. */
function checkedPath(fn, uid, opId) {
  if (!isUid(uid)) throw new Error(`${fn}: uid must be the signed-in player's id`);
  if (typeof opId !== 'string' || !OP_ID.test(opId)) throw new Error(`${fn}: opId must be a safe document id`);
}

function logRefusal(fn, uid, result) {
  if (result.code === 'spend_state_invalid') console.error(`[PlayerSpend] PLAYER_SPEND_STATE_INVALID ${fn} ${uid} ${result.opId ?? ''} (${result.why}); refused, nothing written`);
}

function logAbove(uid, opId, above) {
  if (above) console.error(`[PlayerSpend] PLAYER_SPEND_CHARGE_ABOVE_RESERVATION ${uid} ${opId} (${CHARGE_ABOVE_RESERVATION}): model over by ${above.modelOverUsd} USD, searches over by ${above.searchOverUsd} USD; recorded as charged`);
}

/**
 * Reserve a paid call's maximum before the call, in the caller's transaction.
 * @param {object} args { uid, opId, line, purpose, sessionId, model: { id, maxInputTokens, maxOutputTokens, attempts }, searches, nowIso }
 * @param {{ limits?: object }} [options] the limit set (default: the set in force)
 * @returns {Promise<object>} { ok: true, ... } or { ok: false, code, ... }; no dollar figure either way
 */
export async function reservePlayerSpend(tx, db, args, { limits = PLAYER_SPEND_LIMITS } = {}) {
  checkedPath('reservePlayerSpend', args?.uid, args?.opId);
  const { uid, opId } = args;
  const switchState = await readPaidCallsSwitch(tx, db);
  const ledger = dataOf(await tx.get(ledgerRefOf(db, uid)));
  const op = dataOf(await tx.get(opRefOf(db, uid, opId)));
  const staleOps = {};
  for (const staleId of staleOpenIdsOf(ledger, args.nowIso)) staleOps[staleId] = dataOf(await tx.get(opRefOf(db, uid, staleId)));
  const plan = planReserve({ ledger, op, staleOps, switchState }, args, limits);
  if (!plan.result.ok) { logRefusal('reservePlayerSpend', uid, plan.result); return plan.result; }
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
  const ledger = dataOf(await tx.get(ledgerRefOf(db, uid)));
  const op = dataOf(await tx.get(opRefOf(db, uid, opId)));
  const plan = planSettle({ ledger, op }, args);
  if (!plan.result.ok) { logRefusal('settlePlayerSpend', uid, plan.result); return plan.result; }
  if (plan.ledger === null) return plan.result; // a replay, or closed earlier in full: nothing more to write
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
  const ledger = dataOf(await tx.get(ledgerRefOf(db, uid)));
  const op = dataOf(await tx.get(opRefOf(db, uid, opId)));
  const plan = planRelease({ ledger, op }, args);
  if (!plan.result.ok) { logRefusal('releasePlayerSpend', uid, plan.result); return plan.result; }
  if (plan.ledger === null) return plan.result;
  tx.update(opRefOf(db, uid, opId), plan.opPatch);
  tx.set(ledgerRefOf(db, uid), plan.ledger);
  return plan.result;
}

/**
 * One player's month (`YYYY-MM`, Eastern), by line, with its open reservations: for us, server only. Reads the
 * ledger and the month's operations (one query on the operation's month).
 */
export async function readPlayerSpendMonth(db, { uid, month }) {
  if (!isUid(uid)) throw new Error('readPlayerSpendMonth: uid must be a player\'s id');
  if (typeof month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new Error('readPlayerSpendMonth: month must be YYYY-MM');
  const ledger = dataOf(await ledgerRefOf(db, uid).get());
  const snap = await ledgerRefOf(db, uid).collection(PLAYER_SPEND_OPS_COLLECTION).where('month', '==', month).get();
  return monthViewOf({ uid, month, ledger, ops: snap.docs.map((d) => d.data()) });
}
