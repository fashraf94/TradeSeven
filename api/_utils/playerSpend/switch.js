// api/_utils/playerSpend/switch.js
//
// THE MASTER SWITCH FOR PAID CALLS (beta task 2.3, ruling 3). One document, playerSpendConfig/switch, read inside the
// reservation's own transaction with no cache, so a stop takes effect on the very next reservation:
//
//   missing                              running (go-live needs no document; deleting it turns paid calls back on)
//   { paidCalls: 'running', ... }        running
//   { paidCalls: 'stopped', ... }        stopped: the reservation is refused and nothing is written
//   anything else                        malformed: refused, as stopped (a typo never means running)
//   a failed read                        not an answer: the read throws inside the caller's transaction, so the
//                                        transaction fails, no reservation is made and nothing is written. It is not
//                                        the paid_calls_stopped refusal; the research form (session 2, store.js
//                                        beginStep) answers it with the research_paused line and never runs the step
//
// Its reach: every call that reserves through the player's ledger (store.js reservePlayerSpend), which since session 2
// is the research form's paid steps (its read, each step and the step's search); no other paid call reserves yet.
// Settling and releasing never read it: what a call already cost is always recorded. Nothing in this module remembers a
// read.
// Server only; firestore.rules denies the document to every client.

export const PLAYER_SPEND_CONFIG_COLLECTION = 'playerSpendConfig';
export const PAID_CALLS_SWITCH_ID = 'switch';

export const switchRefOf = (db) => db.collection(PLAYER_SPEND_CONFIG_COLLECTION).doc(PAID_CALLS_SWITCH_ID);

/**
 * The switch's one meaning, from its document as the transaction read it. Pure.
 * @returns {{ running: boolean, state: 'missing'|'running'|'stopped'|'malformed' }}
 */
export function paidCallsStateOf(snap) {
  if (!snap || typeof snap !== 'object' || typeof snap.exists !== 'boolean') return { running: false, state: 'malformed' };
  if (snap.exists === false) return { running: true, state: 'missing' };
  const d = typeof snap.data === 'function' ? snap.data() : undefined;
  if (d === null || typeof d !== 'object' || Array.isArray(d)) return { running: false, state: 'malformed' };
  if (d.paidCalls === 'running') return { running: true, state: 'running' };
  if (d.paidCalls === 'stopped') return { running: false, state: 'stopped' };
  return { running: false, state: 'malformed' };
}

/** Read the switch in the caller's transaction. Never cached: one read per reservation. A failed read throws. */
export async function readPaidCallsSwitch(tx, db) {
  return paidCallsStateOf(await tx.get(switchRefOf(db)));
}
