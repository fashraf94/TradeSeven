// api/_utils/directionPlans/advance.js
//
// ONE ADVANCE OF A RUN (plans from a direction, session 1; the rulings of 22 Dec 2026, sections 3.2 to 3.9). The server
// decides what comes next: the read, the first look, opening the forms, then one step of each form that can move. The
// screen never names a step. One request moves every form that can move, side by side, inside the one function.
//
// THE STEP IS NOT HERE. `step(body, ctx)` is handed in by the caller: the route gives its own form step (the same
// function its `form` operation runs), answering into a held response instead of the wire. The job of session 3
// (job.js) hands the same one. There is no second copy of a step, a check or a price: this module only asks for steps and reads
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
//   moved    the step answered as run: it ran, or it failed and said so. Whether the form changed is read from the form
//            itself when the run is settled (store.js settleRun): a failure whose note could not be written answers as
//            a failure all the same, and counts as a try
//   busy     the step is in flight in another request, or this request read the form a moment too early (the step was
//            already done), or the form is held after a lost save and was not asked (below): nothing ran and nothing
//            was charged (ruling 3.6)
//   month    the month had no room for the step's reservation
//   day      the player's day of steps, or the app's daily ceiling: a pause that clears by itself (ruling 3.9)
//   paused   paid research is switched off, or its ledger could not be read
//   stuck    anything else: the step did not run
// A month refusal is final only when nothing else of this run is held open (ruling 3.5): the run stops for the month
// only when EVERY form that can move was refused by the month in this request. When another form took a step, has one
// in flight, is held after a lost save, or could not run its step (it may have held room that comes back), the form is
// left for the next advance.
//
// BUSY, AT ONCE (the contract's "Moving it"): a request that finds a step of the run already in flight takes no step,
// charges nothing, and answers busy with the run as it is.
//
// A STEP THAT BEGAN AND NEVER ENDED (ruling 3.7) is taken again once it is 35 seconds old. Before it is, the try is
// counted on the run (store.js settleRun, run.js RUN_STUCK_TRIES): after three in a row the run gives the form up.
//
// A STEP THAT RAN, FAILED AND LEFT ITS FORM WHERE IT STOOD (a lost read) is one try, counted once. When the settling
// of the run that should have counted it was itself lost, the count is made here, before the step is asked for again
// (run.js uncountedFailure), and a form whose failed run is still not counted is not asked: three tries are three runs
// of the step, never four (the review's FX-5).
//
// A FORM THIS ADVANCE READ A MOMENT TOO EARLY (session 3, review JC-1). A failed step that left its form where it stood
// keeps the step's id, so the id alone cannot tell a request that read the form before that step ran from one that read
// it after. The step is handed an id maker for the form AS THIS ADVANCE READ IT (stepIdAsReadOf): once the session's
// last step is another one than the one read here, or ended since, the step's admission refuses this request as in
// flight, before anything is counted or reserved. So a request that stalls between its read and its step, while another
// request runs the step, fails and counts the last try, never runs the step a fourth time.
// THE RUN CLOSED MEANWHILE (review KA-1). The same id maker gives no id once the stored session's run reads closed, so
// a request that stalled while the run was closed (its week ran out, the month stopped it, its last form was given up)
// is refused before its step begins. KNOWN LIMITS. Only a run's first session holds the run: a stalled request for a
// step of another session of the run (the second and the third stock's form) cannot see the close from that form's
// session, and the step's admission reads no other document: that step still runs once, is paid, and its result is
// saved on a run already closed. And a form given up while the run stays OPEN (its other forms go on) is not seen
// either: a request that stalled before that form's step still runs it once (review LA-6). Neither is ever a fourth
// payment of one step.
//
// THE JOB, WHEN THE OPENING OF THE FORMS THROWS (session 3, reviews LA-1 and MA-1 to MA-4). A screen's request fails,
// as before. For the job the run is read again, and NO STEP IS TAKEN in this advance whatever it reads as: a pass
// whose opening threw may be late, and a step begun late reserves and searches before it sees its time is gone
// (MA-4). (The pass's other runs take their steps as always.)
//   - a step is in flight (a player's own pick began meanwhile): busy, nothing counted (MA-2);
//   - the run is no longer to be opened. Its forms are there: the opening landed and only its answer was lost, which
//     is this advance's own move and no try (MA-3); or another request opened or closed the run meanwhile (busy). The
//     forms' steps are the next pass's;
//   - the run is still to be opened. The opening ANSWERS a wait for paid research when it can read the ledger; when
//     it threw it could not say. So the paid-calls switch is asked (the job hands the pass's one reading of it): while
//     it is not known to be on, the run waits for paid research and no try is spent (the go's item 3, "while it is
//     off"; MA-1). With it on, this is a try that moved nothing, and the settling below counts it as one of the job's
//     five ("anything else"): a fault of the store or of the run's documents, or an opening that lost to other
//     requests on every attempt.
// The switch is asked right after the throw, BEFORE the run is read again, so that nothing is read between that read
// and the settling (review NA-1: asked after it, a move that landed while the switch was being read was not seen).
// KNOWN LIMITS. (1) Anything that lands between the run's second read and the settling's own transaction (this
// advance's opening, late; another request's opening; a step beginning) is settled as a try that moved nothing, or as
// a wait for paid research, on a run that did move. The next move takes the count and the mark off. That false try
// can be the FIFTH only when what landed is a step beginning (a player's own pick on the older form's screen): an
// opening that lands there takes the old count off first, so the false try is the first of a new count (review
// PA-2). The pick does not write the run's block, so it does not take the count off, and the job then leaves the run
// alone until a screen moves it or its week ends (review OA-1). (2) CLOSED for the job (the follow-up of 24 Dec
// 2026, question 15; reviews NA-2 and OA-2). A mark of waiting for paid research is taken off by a move, by another
// wait written over it, by the close, and now by a try of the job's that is counted (store.js settleRun). So a run
// marked while the switch could not be read, whose opening then throws five times with the switch on, loses the mark
// at the first of those tries and is given up without it: its player no longer reads that research is paused. A
// screen's own try that moved nothing leaves the mark, as before.
// (3) Not changed here: an opening that SUCCEEDS late in a pass goes on to the forms' steps in that advance, for the
// job as for a screen (the step looks at its time after it has reserved and searched: the route's file).
// Every OTHER throw of an advance (its reads, its settlings) still spends no try: there the run may only be waiting,
// and the settling may have landed (job.js, review KB-1).
//
// A STEP WHOSE RESULT COULD NOT BE SAVED (the founder's ruling of 23 Dec 2026, question 7) ran, and its result was not
// kept; the failure was written down. That form is not asked for a step again until 35 seconds after the failure was
// written (run.js heldAfterLostSave says which failures those are): its next try, or the same step when the form stood
// where it was (a lost read). Inside those 35 seconds its ending here is `busy`: nothing ran and nothing was charged.
// So the run's other forms take their steps as always; the steps of a run with a held form never stop it for the month;
// and when the held form is the only one that can move, the request answers busy with the run as it is, and this
// request writes nothing of its own.
// The rule is asked here only, where each form's step is asked for. Known limits, told to the founder: the forms of a
// run are opened without asking it, so after a player's own pick on the older screen whose save was lost, the run's
// first plan (it takes over the first session, and that session's last step with it) waits out the 35 seconds though
// it lost nothing; and the older screen's own step operation is not held.

import { refuse } from '../sharedResearch/session.js';
import { runMovesOf, runStepIdOf, inFlight, diedStep, heldAfterLostSave, uncountedFailure } from './run.js';
import { readRun, openRunForms, settleRun } from './store.js';

/** The longest one holder keeps the turnstile before the next goes ahead anyway: a stalled write never stalls the rest. */
export const TURN_HOLD_MAX_MS = 4_000;

/**
 * A turnstile: `inTurn(work)` starts `work` once every earlier one has ended (however it ended), and answers with
 * `work`'s own result or throw. A holder is waited for `holdMaxMs` at most, counted from the moment its own work starts.
 */
export function turnsOf({ holdMaxMs = TURN_HOLD_MAX_MS } = {}) {
  let last = Promise.resolve();
  return (work) => {
    let open;
    const next = new Promise((resolve) => { open = resolve; });
    const mine = last.then(() => {
      const timer = setTimeout(open, holdMaxMs);
      timer.unref?.();
      const done = () => {
        clearTimeout(timer);
        open();
      };
      const running = Promise.resolve().then(work);
      running.then(done, done);
      return running;
    });
    last = next;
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

/**
 * What a failure may say in the log: its name and a numeric code, never its message. The job runs this with nobody
 * watching, and a message can carry an id or a word (session 3, review JA-5).
 */
const nameAndCodeOf = (err) => `${String(err?.name ?? 'Error').slice(0, 40)} ${Number.isInteger(err?.code) ? err.code : ''}`.trimEnd();

async function endingOf(step, body, ctx) {
  try {
    return stepEndingOf(await step(body, ctx));
  } catch (err) {
    if (err?.sharedResearch) return stepEndingOf({ status: err.status, body: { error: err.code } });
    console.error(`[direction-plans] a step of session ${body.sessionId} threw: ${nameAndCodeOf(err)}`);
    return 'stuck';
  }
}

/**
 * The id maker a step is handed for the form session `read`, as this advance read it (the header, review JC-1): the
 * server's id for the step the stored session can take now, and none once the stored session's last step is not the
 * one read here (another began since, or it ended since). The step's admission compares it with the id asked for.
 */
export const stepIdAsReadOf = (read) => (stored) => {
  // the run was closed since this advance read it: no step of a closed run is begun (review KA-1). Only a run's first
  // session holds the run, so this is seen for that session's steps and not for the run's other forms (the header)
  if (stored?.run?.open === false) return null;
  const [was, is] = [read?.lastStep ?? null, stored?.lastStep ?? null];
  return (was?.startedAt ?? null) === (is?.startedAt ?? null) && (was?.status ?? null) === (is?.status ?? null) ? runStepIdOf(stored) : null;
};

/**
 * Advance a run once. `t0` is the request's start; `by` who moves it ('screen', or 'job' from session 3). `paidOn`: the
 * caller read the paid-calls switch and found it on (the job, when a run it advances waits for paid research): a try
 * that ends waiting for paid research all the same is then not the switch's doing, and counts (store.js settleRun).
 * `paidIsOn`: asks the paid-calls switch when `paidOn` does not say (the job hands its pass's one reading); asked only
 * when the job's opening of the forms threw (the header). Not handed, the switch is not known to be on.
 * @returns {Promise<{ read: { origin: object, siblings: object[] }, busy: boolean, endings: string[] }>}
 *   `read`: the run's sessions as this advance leaves them; `busy`: a step was in flight, or nothing moved and a step
 *   was already done or is held after a lost save, so the screen waits and reads.
 */
export async function advanceRun({ db, uid, runId, t0, by = 'screen', paidOn = false, paidIsOn = async () => false }, { step }) {
  const nowIso = new Date(t0).toISOString();
  let read = await readRun(db, { uid, runId });
  if (!read) throw refuse(404, 'run_not_found');
  const sessionsOf = (r) => [r.origin, ...r.siblings];
  if (read.origin.run.open === true) {
    // a step already in flight: busy at once, the run as it is, nothing charged
    if (sessionsOf(read).some((s) => inFlight(s, t0))) return { read, busy: true, endings: [] };
    // a step that began and never ended, or one that ran and failed with its try not yet counted: the try is counted
    // before the step is taken again
    if (sessionsOf(read).some((s) => diedStep(s, t0) || uncountedFailure(read.origin.run, s))) read = await settleRun(db, { uid, runId, nowIso, nowMs: t0, by });
  }
  let moves = runMovesOf({ ...read, nowMs: t0 });
  let moved = false;
  let paused = false;
  if (moves.kind === 'open') {
    let opened = null;
    try {
      opened = await openRunForms(db, { uid, runId, nowIso, nowMs: t0, by });
    } catch (err) {
      // a screen's request fails as before. For the job, see below (the header, review LA-1)
      if (by !== 'job') throw err;
      console.error(`[direction-plans] the forms of run ${runId} could not be opened: ${nameAndCodeOf(err)}`);
    }
    // a step landed on the first session between the read and here: busy, as above
    if (opened?.why === 'busy') return { read, busy: true, endings: [] };
    // the job's opening threw: is paid research on? Asked before the run is read again (the header, review NA-1)
    const on = opened === null && (paidOn === true || (await paidIsOn()) === true);
    read = await readRun(db, { uid, runId });
    if (!read) throw refuse(404, 'run_not_found');
    moves = runMovesOf({ ...read, nowMs: t0 });
    if (opened === null) {
      // THE JOB'S OPENING THREW (the header). No step is taken in this advance, whatever the run reads as now.
      // a step in flight: busy, as at the top (review MA-2)
      if (read.origin.run.open === true && sessionsOf(read).some((s) => inFlight(s, t0))) return { read, busy: true, endings: [] };
      // no longer to be opened: the opening landed with its answer lost (this advance's own move, and no try: review
      // MA-3), or another request opened or closed the run meanwhile (busy). The forms' steps are the next pass's (MA-4)
      if (moves.kind !== 'open') return { read, busy: !(read.origin.run.movedBy === by && read.origin.run.movedAt === nowIso), endings: [] };
      // still to be opened: a try that moved nothing, unless paid research is not known to be on (review MA-1)
      paused = !on;
    } else {
      moved = opened.opened > 0 || opened.why === 'month';
      paused = opened.why === 'paused';
    }
  }
  const inTurn = turnsOf();
  const run = read.origin.run;
  const ends = moves.kind === 'step'
    ? await Promise.all(moves.sessions.map(async (s) => ({
      id: s.sessionId,
      // a form whose last step's result could not be saved less than 35 seconds ago is not asked yet (question 7); nor
      // is one whose failed run of this step the run's count still has not taken (it is counted first, above)
      ending: heldAfterLostSave(s, t0) || uncountedFailure(run, s)
        ? 'busy'
        : await endingOf(step, { sessionId: s.sessionId, stepId: runStepIdOf(s) }, { db, uid, t0, inTurn, stepIdOf: stepIdAsReadOf(s) }),
    })))
    : [];
  const endings = ends.map((e) => e.ending);
  const any = (ending) => endings.includes(ending);
  const idsOf = (ending) => ends.filter((e) => e.ending === ending).map((e) => e.id);
  moved = moved || any('moved');
  const busy = !moved && any('busy');
  const monthStop = endings.length > 0 && endings.every((ending) => ending === 'month');
  const wait = any('day') ? 'day' : any('paused') || paused ? 'paused' : any('month') && !monthStop ? 'month' : null;
  const settled = await settleRun(db, {
    // a wait carries the request's START: the moment its steps were judged at (the day refused is that moment's New
    // York date, also when midnight passes before the run is settled; session 3, review JA-3). The same moment says
    // which pass this is: the job counts one try for a pass, however often the store runs the settling (store.js)
    uid, runId, nowIso: new Date().toISOString(), nowMs: Date.now(), by, moved, idle: !moved && !busy, wait, waitAt: nowIso, paidOn, pass: nowIso, monthStop,
    movedIds: idsOf('moved'), stuckIds: idsOf('stuck'),
    asked: moves.kind === 'step' ? Object.fromEntries(moves.sessions.map((s) => [s.sessionId, runStepIdOf(s)])) : {},
  });
  return { read: settled, busy, endings };
}
