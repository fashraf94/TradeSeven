// api/_utils/playerSpend/refusals.js
//
// HOW MANY STEPS THE LEDGER REFUSED, BY CODE AND MONTH (beta task 2.3, session 2; the founder's answer 1 to session 1's
// questions). A refused reservation still writes nothing inside its transaction (rule 3) and keeps its one log line.
// Beside it, after a refusal for lack of room (month_limit) or a stopped switch (paid_calls_stopped), the form's caller
// makes ONE separate best-effort write here: outside any transaction, one call with no retry of our own and a short
// deadline, adding one to the count for that code in the player's month. Logs are short-lived; this count sizes the
// launch figure. The SDK itself may resend the write's commit after a transport error (UNAVAILABLE, RESOURCE_EXHAUSTED),
// so a refusal whose first commit landed unacknowledged can be counted twice: the count can run high, never low.
//
//   playerSpendRefusals/{month}_{uid}   { v, uid, month, counts: { month_limit?, paid_calls_stopped? }, updatedAt }
//
// The write never changes the player's answer and never throws: a failure, or a write not confirmed by its deadline, is
// logged only. Server only; firestore.rules denies the collection to every client, the owner included. The increment is
// handed in by the caller (firebase-admin's FieldValue.increment), so this module holds no client of its own.

import { isUid } from './ledger.js';
import { isInstant, spendMonthOf } from './money.js';

export const PLAYER_SPEND_REFUSALS_COLLECTION = 'playerSpendRefusals';
/** The codes counted: no room, and a stopped (or malformed) switch. Every other refusal is logged only. */
export const COUNTED_REFUSAL_CODES = Object.freeze(['month_limit', 'paid_calls_stopped']);
/** How long the one call is waited for before it is called unconfirmed (and logged); the write itself may land later. */
export const REFUSAL_COUNT_DEADLINE_MS = 1_500;
export const REFUSAL_COUNT_VERSION = 1;

/** One player's month: `YYYY-MM_uid` (the month first, fixed in length, so the id reads one way only). */
export const refusalCountRefOf = (db, uid, month) => db.collection(PLAYER_SPEND_REFUSALS_COLLECTION).doc(`${month}_${uid}`);

/**
 * Add one to a refusal's count for the player's month. One write (a merge with an increment), outside any transaction,
 * waited for at most `deadlineMs`. Never throws.
 * @param {object} args { uid, code, nowIso, increment: (n) => sentinel, deadlineMs? }
 * @returns {Promise<boolean>} true when the write was confirmed in time
 */
export async function countPlayerSpendRefusal(db, { uid, code, nowIso, increment, deadlineMs = REFUSAL_COUNT_DEADLINE_MS } = {}) {
  let timer = null;
  try {
    if (!isUid(uid)) throw new Error('uid must be a player\'s id');
    if (!COUNTED_REFUSAL_CODES.includes(code)) throw new Error(`the code ${String(code)} is not counted`);
    if (!isInstant(nowIso)) throw new Error('nowIso must be an ISO instant with its offset');
    if (typeof increment !== 'function') throw new Error('increment must be handed in');
    const month = spendMonthOf(nowIso);
    const write = Promise.resolve().then(() => refusalCountRefOf(db, uid, month).set(
      { v: REFUSAL_COUNT_VERSION, uid, month, counts: { [code]: increment(1) }, updatedAt: nowIso },
      { merge: true },
    ));
    const out = await Promise.race([write.then(() => 'counted'), new Promise((resolve) => { timer = setTimeout(() => resolve('unconfirmed'), deadlineMs); })]);
    if (out === 'unconfirmed') {
      write.catch((err) => console.error(`[PlayerSpend] PLAYER_SPEND_REFUSAL_COUNT_FAILED ${code} ${uid} (late): ${err?.message || err}`));
      console.error(`[PlayerSpend] PLAYER_SPEND_REFUSAL_COUNT_UNCONFIRMED ${code} ${uid} after ${deadlineMs} ms`);
      return false;
    }
    return true;
  } catch (err) {
    console.error(`[PlayerSpend] PLAYER_SPEND_REFUSAL_COUNT_FAILED ${String(code)} ${String(uid)}: ${err?.message || err}`);
    return false;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/** A month's counts, from the document as read (missing: none). Every counted code is present, 0 when none. */
export function refusalCountsOf(doc) {
  const counts = doc && typeof doc.counts === 'object' && doc.counts !== null ? doc.counts : {};
  return Object.fromEntries(COUNTED_REFUSAL_CODES.map((code) => [code, Number.isSafeInteger(counts[code]) && counts[code] > 0 ? counts[code] : 0]));
}
