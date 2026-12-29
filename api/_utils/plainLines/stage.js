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
// THE STEP'S ANSWER NEVER WAITS FOR THIS PAST THE STEP'S OWN DEADLINE (PLAIN_STAGE_BY_MS, counted from the request's
// start like the call's clock). The call has its clock (call.js); the two writes have this one:
//   - no write is STARTED with less than PLAIN_WRITE_MIN_MS left, not even one that was waiting for the request's
//     turnstile when the time ran out;
//   - a write that has not answered by the deadline is no longer waited for, and the turnstile is given up at that
//     same moment, so a stalled write of this stage holds another form's save no longer than to this stage's own
//     deadline (until then it does hold it: the turnstile runs one write at a time);
//   - the reservation is waited for only until the moment after which no call could follow it anyway (never for less
//     than PLAIN_WRITE_MIN_MS).
// A write that is not waited for may still land. When it does not, the lines are not kept (today's words show) and
// money that was set aside is closed by the ledger's own sweep, at its maximum, ten minutes on.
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
// kept all the same, at no cost. THAT KEEPING WRITE NEEDS TIME TOO: with less than PLAIN_WRITE_MIN_MS left to the
// stage's deadline (past second 27.75 of the request) nothing is stored at all, not the `missing` mark and not a
// price test's code line. The session then has no `plainLines` field, which every reader takes as "no plain line"
// (today's words show), exactly as for a plan made before this build.
//
// THE MONEY IS CLOSED WHATEVER HAPPENS FROM THE MOMENT THE RESERVATION IS SENT (it counts as set aside from then on,
// even when its own answer never comes or comes as a failure: the write may have landed): by the keeping transaction,
// or, when anything after that throws, by one more transaction that only closes it (released when no call was made;
// settled at the call's real usage; settled as unknown, at its maximum, when the usage is not known). Closing a
// reservation that was never made changes nothing. If the closing fails too, the ledger's own sweep closes it at its
// maximum ten minutes on.
//
// The switch (gate.js) is the CALLER's to read: the route reaches this only with plain questions on, and says in `tests`
// whether plain tests are on too. Without them the call asks for the question alone and no plain test is written.
//
// A failure is logged by its name and code only: never a line, a stored test, a question or a player's id.

import { PLAIN_WORDS_VERSION } from './prompt.js';
import { plainInputOf, plainLinesOf, writtenFor, testHashOf, questionHashOf } from './lines.js';
import { PLAIN_CALL_BY_MS, PLAIN_CALL_MIN_MS, callBudgetOf, noCallOf, plainCloseOf, plainLinesFrom, plainOpIdOf, plainReservationOf, runPlainCall } from './call.js';

/** The stage hands the step back by here, counted from the request's start: the step's own deadline (shared-research.js DEADLINE_MS). */
export const PLAIN_STAGE_BY_MS = 28_000;
/** No write is started with less than this left. */
export const PLAIN_WRITE_MIN_MS = 250;

const nameAndCodeOf = (err) => `${String(err?.name ?? 'Error').slice(0, 40)} ${Number.isInteger(err?.code) ? err.code : ''}`.trimEnd();
const alone = (work) => work();

/** A write that was never started: there was no time left for it. */
const NOT_STARTED = Symbol('not started');
/** A write that was started and had not answered when the stage stopped waiting. It may still land. */
const NO_ANSWER = Symbol('no answer');
const unanswered = (out) => out === NOT_STARTED || out === NO_ANSWER;

/**
 * One write of the stage, through the request's turnstile, waited for only until `byMs`. Answers the write's own
 * answer, NOT_STARTED or NO_ANSWER; throws what the write throws while it is still waited for.
 */
async function boundedWrite(inTurn, work, { byMs, now }) {
  const left = () => byMs - now();
  if (left() < PLAIN_WRITE_MIN_MS) return NOT_STARTED;
  let started = false;
  let timer = null;
  const late = new Promise((resolve) => { timer = setTimeout(() => resolve(NO_ANSWER), left()); });
  // inside the turnstile: a write whose turn comes too late is not started, and one that is running gives the turn
  // up at the moment the stage stops waiting for it
  const inItsTurn = () => {
    if (left() < PLAIN_WRITE_MIN_MS) return NOT_STARTED;
    started = true;
    return Promise.race([work(), late]);
  };
  try {
    const running = Promise.resolve().then(() => inTurn(inItsTurn));
    // a write that fails after the stage has moved on is nobody's to catch
    running.catch(() => {});
    const out = await Promise.race([running, late]);
    return out === NO_ANSWER && !started ? NOT_STARTED : out;
  } finally {
    clearTimeout(timer);
  }
}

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
 * @param {boolean} a.tests  are plain tests on (gate.js plainTestsOn)? Anything but true asks for the question alone
 * @param {Function} [a.inTurn]  the request's turnstile for its transactions
 * @param {{ reservePlainLines: Function, recordPlainLines: Function }} a.store  sharedResearch/store.js's two writers
 * @param {Function} [a.turn]  the model adapter (default: the research form's own)
 * @returns {Promise<null | { state: 'kept'|'not_kept'|'failed', plainLines?: object }>}  null: not a form that gets plain lines
 */
export async function runPlainStage({ db, uid, sessionId, stepId, attempt, t0, session, tests, inTurn = alone, store, turn = undefined, now = Date.now }) {
  const stageBy = t0 + PLAIN_STAGE_BY_MS;
  const write = (work, byMs = stageBy) => boundedWrite(inTurn, work, { byMs, now });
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
      // from here the money counts as set aside, whatever answer comes back, or none: it is closed below either way
      reserved = true;
      // a reservation is waited for only while a call could still follow it (and never for less than a write's least time)
      const set = await write(
        () => store.reservePlainLines(db, { uid, sessionId, opId, nowIso: startedAt, reservation: plainReservationOf(), admit: wanted }),
        Math.min(stageBy, Math.max(t0 + PLAIN_CALL_BY_MS - PLAIN_CALL_MIN_MS, now() + PLAIN_WRITE_MIN_MS)),
      );
      if (set === NOT_STARTED) {
        reserved = false;
        outcome = noCallOf('no_time');
      } else if (set === NO_ANSWER) {
        // it may have landed: no call is made, and the keeping transaction releases it if it did
        outcome = noCallOf('no_time');
      } else if (!set.ok) {
        // the reservation answered that nothing was set aside
        reserved = false;
        if (set.why !== 'spend_refused') return { state: 'not_kept' };
        outcome = noCallOf('spend_refused');
      } else {
        // the reservation took time: the call gets what is left now
        const budgetMs = callBudgetOf({ t0, nowMs: now() });
        outcome = budgetMs === 0 ? noCallOf('no_time') : await runPlainCall({ input, tests, budgetMs, ...(turn ? { turn } : {}), now });
      }
    }

    const lines = plainLinesFrom({ input, tests, outcome });
    const at = new Date(now()).toISOString();
    const plainLines = plainLinesOf({ form, input, test: lines.test, testBy: lines.testBy, question: lines.question, call: outcome.call, wordsVersion: PLAIN_WORDS_VERSION, startedAt, at });
    const close = reserved ? plainCloseOf(outcome) : null;
    const kept = await write(() => store.recordPlainLines(db, { uid, sessionId, opId, nowIso: at, close, build: (s) => (wanted(s) ? plainLines : null) }));
    if (unanswered(kept)) {
      // the step's answer does not wait: the lines are not kept unless that write still lands, and today's words show.
      // A write that was never started cannot land: money set aside is then the sweep's alone to close.
      const closing = !reserved ? '' : kept === NO_ANSWER ? '; money set aside is closed by that write if it lands, else by the ledger\'s sweep at its maximum' : '; money set aside is closed by the ledger\'s sweep at its maximum';
      console.error(`[plain-lines] PLAIN_LINES_WRITE_LATE ${sessionId}: ${kept === NO_ANSWER ? 'no answer by the deadline' : 'no time left to start'}${closing}`);
      reserved = false;
      return { state: 'not_kept' };
    }
    // the keeping transaction closed the money, whether or not it kept the lines
    reserved = false;
    return kept.stored ? { state: 'kept', plainLines } : { state: 'not_kept' };
  } catch (err) {
    // the form is stored; the lines are not: today's words show
    console.error(`[plain-lines] PLAIN_LINES_STAGE_FAILED ${sessionId}: ${nameAndCodeOf(err)}`);
    if (reserved) {
      try {
        const closed = await write(() => store.recordPlainLines(db, { uid, sessionId, opId, nowIso: new Date(now()).toISOString(), close: plainCloseOf(outcome), build: () => null }));
        // a closing write that was started may still land and close the money itself; one never started cannot
        if (unanswered(closed)) console.error(`[plain-lines] PLAIN_LINES_SPEND_NOT_CLOSED ${sessionId}: ${closed === NO_ANSWER ? 'no answer by the deadline; closed by that write if it lands, else by the ledger\'s sweep at its maximum' : 'no time left to start; the ledger\'s sweep closes it at its maximum'}`);
      } catch (closeErr) {
        console.error(`[plain-lines] PLAIN_LINES_SPEND_NOT_CLOSED ${sessionId}: ${nameAndCodeOf(closeErr)}; the ledger's sweep closes it at its maximum`);
      }
    }
    return { state: 'failed' };
  }
}
