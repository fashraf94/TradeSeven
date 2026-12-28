// api/_utils/plainLines/stage.js
//
// Plain plan ideas, Part B: THE STAGE (the build prompt's B1, rules 6 and 7; the go of 27 Dec 2026, rulings D9, B1, D10).
// Once, right after the fill step has stored a COMPLETE form, in the same step of the run: set the call's money aside,
// make the one small call under its clock, check the two lines, and keep them beside the form.
//
// THE FORM IS STORED COMPLETE BEFORE THIS STARTS (the route calls it after recordStep has answered), and nothing here
// writes the form, its row or its step. So neither the call's failure nor the step's own deadline can cost a finished
// form: runPlainStage NEVER THROWS, and what it does is only ever stored at `session.plainLines`, a field of its own.
//
// ONCE. A complete form is never stepped again (form.js formStepKindOf), a replayed request answers before the route
// reaches this, and the ledger id comes from the session, the finishing step and its attempt: a second run of the same
// step could not set the same call aside twice. Lines already written from the stored test and question as they are
// are never written again (lines.js writtenFor), by the reserve's own read and by the record's.
//
// ON WHICH FORMS: every complete form (lines.js plainInputOf); never a form that ended without a plan.
//
// THE ORDER: the clock is read; with time for a call, the money is set aside (one transaction, through the request's
// turnstile); the clock is read again; the call is made (never inside the turnstile: three forms of a run call side by
// side); the lines are checked; one transaction closes the money and keeps the lines. With no time for a call, or the
// ledger refusing, no call is made and the lines are kept as `missing`: for a `price` test the line code writes is
// kept all the same, at no cost.
//
// THE MONEY IS CLOSED WHATEVER HAPPENS AFTER IT WAS SET ASIDE: by the keeping transaction, or, when anything after the
// reservation throws, by one more transaction that only closes it (released when no call was made; settled at the
// call's real usage; settled as unknown, at its maximum, when the usage is not known). If that fails too, the ledger's
// own sweep closes it at its maximum ten minutes on.
//
// The switch (gate.js plainLinesFlagOn) is the CALLER's to read: the route reaches this only with it on.
//
// A failure is logged by its name and code only: never a line, a stored test, a question or a player's id.

import { PLAIN_WORDS_VERSION } from './prompt.js';
import { plainInputOf, plainLinesOf, writtenFor, testHashOf, questionHashOf } from './lines.js';
import { callBudgetOf, noCallOf, plainCloseOf, plainLinesFrom, plainOpIdOf, plainReservationOf, runPlainCall } from './call.js';

const nameAndCodeOf = (err) => `${String(err?.name ?? 'Error').slice(0, 40)} ${Number.isInteger(err?.code) ? err.code : ''}`.trimEnd();
const alone = (work) => work();

/**
 * Run the stage for one session whose form the step just stored.
 * @param {object} a
 * @param {object} a.db
 * @param {string} a.uid  the signed-in player's id
 * @param {string} a.sessionId
 * @param {string} a.stepId  the step that finished the form
 * @param {string} a.attempt  that step's attempt (lastStep.startedAt), which names the ledger id
 * @param {number} a.t0  the request's own start, in milliseconds
 * @param {object} a.session  the session as recordStep left it
 * @param {Function} [a.inTurn]  the request's turnstile for its transactions
 * @param {{ reservePlainLines: Function, recordPlainLines: Function }} a.store  sharedResearch/store.js's two writers
 * @param {Function} [a.turn]  the model adapter (default: the research form's own)
 * @returns {Promise<null | { state: 'kept'|'not_kept'|'failed', plainLines?: object }>}  null: not a form that gets plain lines
 */
export async function runPlainStage({ db, uid, sessionId, stepId, attempt, t0, session, inTurn = alone, store, turn = undefined, now = Date.now }) {
  let opId = null;
  let reserved = false;
  let outcome = null;
  try {
    const form = session?.form;
    const input = plainInputOf(form, { offerId: session?.offerId ?? null });
    if (input === null || writtenFor(session.plainLines, form)) return null;
    const startedAt = new Date(now()).toISOString();
    const testHash = testHashOf(form.fields.wrongIf);
    const questionHash = questionHashOf(form.fields.question);
    /** Is this still the same finished form, with no plain lines of its own yet? Read inside each transaction. */
    const wanted = (s) => s?.form?.state === 'complete' && testHashOf(s.form.fields?.wrongIf) === testHash && questionHashOf(s.form.fields?.question) === questionHash && !writtenFor(s.plainLines, s.form);
    opId = plainOpIdOf({ sessionId, stepId, attempt });

    if (callBudgetOf({ t0, nowMs: now() }) === 0) {
      outcome = noCallOf('no_time');
    } else {
      const set = await inTurn(() => store.reservePlainLines(db, { uid, sessionId, opId, nowIso: startedAt, reservation: plainReservationOf(), admit: wanted }));
      if (!set.ok && set.why !== 'spend_refused') return { state: 'not_kept' };
      if (!set.ok) {
        outcome = noCallOf('spend_refused');
      } else {
        reserved = true;
        // the reservation took time: the call gets what is left now
        const budgetMs = callBudgetOf({ t0, nowMs: now() });
        outcome = budgetMs === 0 ? noCallOf('no_time') : await runPlainCall({ input, budgetMs, ...(turn ? { turn } : {}), now });
      }
    }

    const lines = plainLinesFrom({ input, outcome });
    const at = new Date(now()).toISOString();
    const plainLines = plainLinesOf({ form, input, test: lines.test, testBy: lines.testBy, question: lines.question, call: outcome.call, wordsVersion: PLAIN_WORDS_VERSION, startedAt, at });
    const close = reserved ? plainCloseOf(outcome) : null;
    const kept = await inTurn(() => store.recordPlainLines(db, { uid, sessionId, opId, nowIso: at, close, build: (s) => (wanted(s) ? plainLines : null) }));
    // the keeping transaction closed the money, whether or not it kept the lines
    reserved = false;
    return kept.stored ? { state: 'kept', plainLines } : { state: 'not_kept' };
  } catch (err) {
    // the form is stored; the lines are not: today's words show
    console.error(`[plain-lines] PLAIN_LINES_STAGE_FAILED ${sessionId}: ${nameAndCodeOf(err)}`);
    if (reserved) {
      try {
        await inTurn(() => store.recordPlainLines(db, { uid, sessionId, opId, nowIso: new Date(now()).toISOString(), close: plainCloseOf(outcome), build: () => null }));
      } catch (closeErr) {
        console.error(`[plain-lines] PLAIN_LINES_SPEND_NOT_CLOSED ${sessionId}: ${nameAndCodeOf(closeErr)}; the ledger's sweep closes it at its maximum`);
      }
    }
    return { state: 'failed' };
  }
}
