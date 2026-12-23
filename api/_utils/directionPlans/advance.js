// api/_utils/directionPlans/advance.js
//
// ONE ADVANCE OF A RUN (plans from a direction, session 1; the rulings of 22 Dec 2026, sections 3.2 to 3.9). The server
// decides what comes next: the read, the first look, opening the forms, then one step of each form that can move. The
// screen never names a step. One request moves every form that can move, side by side, inside the one function.
//
// THE STEP IS NOT HERE. `step(body, ctx)` is handed in by the caller: the route gives its own form step (the same
// function its `form` operation runs), answering into a held response instead of the wire. The job of session 3 will
// hand the same one. There is no second copy of a step, a check or a price: this module only asks for steps and reads
// how each ended.
//
//   body  { sessionId, stepId }: the step's id comes from the server (run.js runStepIdOf), never from the screen
//   ctx   { db, uid, t0, inTurn, stepIdOf }: the request's own start (every deadline of every step counts from it),
//         the turnstile below, and the id maker, so the step's admission refuses a form that moved on since it was read
//
// SIDE BY SIDE, RESERVED IN TURN (ruling 3.4). Each step takes its reservation, and later writes its result, through
// one turnstile for the request: the three reservations are taken one after another, the model work runs together, and
// the writes are made one after another, so no two transactions of this request meet on the player's month. One form's
// failure never stops the others: each step's ending is read apart.
//
// HOW A STEP ENDED, AS THE RUN READS IT:
//   moved    the form changed: a step ran, or failed and was written down as failed
//   busy     the step is in flight in another request, or this request read the form a moment too early (the step was
//            already done): nothing ran and nothing was charged (ruling 3.6)
//   month    the month had no room for the step's reservation
//   day      the player's day of steps, or the app's daily ceiling: a pause that clears by itself (ruling 3.9)
//   paused   paid research is switched off, or its ledger could not be read
//   stuck    anything else: the step did not run
// A month refusal is final only when nothing else of this run is held open (ruling 3.5): when another form of the run
// took a step in this request, or has one in flight, the form is left for the next advance.

import { refuse } from '../sharedResearch/session.js';
import { runMovesOf, runStepIdOf } from './run.js';
import { readRun, openRunForms, settleRun } from './store.js';

/** The longest one holder keeps the turnstile before the next goes ahead anyway: a stalled write never stalls the rest. */
export const TURN_HOLD_MAX_MS = 4_000;

/**
 * A turnstile: `inTurn(work)` starts `work` once every earlier one has ended (however it ended), and answers with
 * `work`'s own result or throw.
 */
export function turnsOf({ holdMaxMs = TURN_HOLD_MAX_MS } = {}) {
  let last = Promise.resolve();
  return (work) => {
    const mine = last.then(() => work());
    last = new Promise((resolve) => {
      const timer = setTimeout(resolve, holdMaxMs);
      timer.unref?.();
      const done = () => {
        clearTimeout(timer);
        resolve();
      };
      mine.then(done, done);
    });
    return mine;
  };
}

/** How a step ended, from its answer (or its refusal). */
export function stepEndingOf({ status, body }) {
  const code = typeof body?.error === 'string' ? body.error : null;
  if (code === null) return status === 200 && body?.replay !== true ? 'moved' : 'busy';
  if (code === 'step_failed' || code === 'form_step_too_large') return 'moved';
  if (code === 'step_in_flight' || code === 'invalid_intent') return 'busy';
  if (code === 'month_limit') return 'month';
  if (code === 'step_limit' || code === 'budget_paused') return 'day';
  if (code === 'research_paused') return 'paused';
  return 'stuck';
}

async function endingOf(step, body, ctx) {
  try {
    return stepEndingOf(await step(body, ctx));
  } catch (err) {
    if (err?.sharedResearch) return stepEndingOf({ status: err.status, body: { error: err.code } });
    console.error(`[direction-plans] a step of session ${body.sessionId} threw: ${err?.message || err}`);
    return 'stuck';
  }
}

/**
 * Advance a run once. `t0` is the request's start; `by` who moves it ('screen', or 'job' from session 3).
 * @returns {Promise<{ read: { origin: object, siblings: object[] }, busy: boolean, endings: string[] }>}
 *   `read`: the run's sessions as this advance leaves them; `busy`: nothing moved and a step was in flight or already
 *   done, so the screen waits and reads.
 */
export async function advanceRun({ db, uid, runId, t0, by = 'screen' }, { step }) {
  const nowIso = new Date(t0).toISOString();
  let read = await readRun(db, { uid, runId });
  if (!read) throw refuse(404, 'run_not_found');
  let moves = runMovesOf({ ...read, nowMs: t0 });
  let moved = false;
  let paused = false;
  if (moves.kind === 'open') {
    const opened = await openRunForms(db, { uid, runId, nowIso, by });
    moved = opened.opened > 0 || opened.why === 'month';
    paused = opened.why === 'paused';
    read = await readRun(db, { uid, runId });
    if (!read) throw refuse(404, 'run_not_found');
    moves = runMovesOf({ ...read, nowMs: t0 });
  }
  const inTurn = turnsOf();
  const endings = moves.kind === 'step'
    ? await Promise.all(moves.sessions.map((s) => endingOf(step, { sessionId: s.sessionId, stepId: runStepIdOf(s) }, { db, uid, t0, inTurn, stepIdOf: runStepIdOf })))
    : [];
  const any = (ending) => endings.includes(ending);
  moved = moved || any('moved');
  const busy = !moved && any('busy');
  const monthStop = any('month') && !moved && !any('busy');
  const wait = any('day') ? 'day' : any('paused') || paused ? 'paused' : any('month') && !monthStop ? 'month' : null;
  const settled = await settleRun(db, {
    uid, runId, nowIso: new Date().toISOString(), nowMs: Date.now(), by, moved, idle: !moved && !busy, wait, monthStop,
  });
  return { read: settled, busy, endings };
}
