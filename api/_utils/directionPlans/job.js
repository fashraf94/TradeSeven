// api/_utils/directionPlans/job.js
//
// THE JOB THAT FINISHES A RUN AFTER THE APP CLOSES (plans from a direction, session 3; the one-page look of session 1,
// ruled on 23 Dec 2026 with four changes, and the go of 23 Dec 2026, section 4). One pass, every minute
// (api/cron/direction-plans-job.js, vercel.json). The pass moves a run by THE SAME ADVANCE a screen's request runs
// (advance.js advanceRun, with `by: 'job'`), handed the same form step: there is no second copy of a step, a check or a
// price here, and everything the step refuses a screen it refuses the job (the month, the day of steps, the app's
// ceiling, paid research switched off, a form held after a lost save).
//
// ONE PASS
//   1. One query: research sessions where `run.open == true`. Only a run's first session holds that field, so the
//      answer is one document for each open run of every player, from the single-field index the store keeps by itself.
//   2. Each open run gets one turn, from its stored block alone (jobTurnOf, pure):
//        close     nothing moved it for seven days: it is closed, not advanced (run.js RUN_IDLE_MS)
//        fresh     something moved it less than two minutes ago: a screen is on it, or was a moment ago; left alone
//        gave_up   five tries of the job's in a row moved nothing: left alone until a screen moves it or its week
//                  runs out (run.js RUN_JOB_TRIES, jobGaveUp)
//        waiting   it waits for the day (`run.wait.code` 'day') and the New York date has not changed since: skipped
//        advance   everything else
//   3. PAID RESEARCH. When a run to advance waits for paid research (`run.wait.code` 'paused'), the paid-calls switch
//      is read, once a pass. While it is off, or cannot be read, the pass advances nothing: every run it would have
//      advanced is counted as waiting, and no try is spent. When it is ON, the runs are advanced, and a try that ends
//      "paused" all the same is not the switch's doing (the step answers paused for every fault of the player's
//      ledger too): it is one of the five (store.js settleRun, `paidOn`). The same one reading is handed to every
//      advance, which asks it when its opening of a run's forms threw (advance.js): so the switch is also read, still
//      once, in a pass where no run is marked and an opening threw.
//   4. With nothing to close and nothing to advance the pass ends here: it has written nothing. So does a pass that
//      reaches this point with its five seconds already gone: it would take no run, so it takes no lease.
//   5. THE LEASE: one document, taken in a transaction until 50 seconds after the pass began. A pass that finds it
//      held does nothing more, so two passes do not work side by side while their clocks agree (a pass comes every 60
//      seconds, and a function lives 30; a reader whose clock runs more than about 20 seconds AHEAD of the writer's
//      can see a lease as ended while its pass still works: review LA-8). The lease is judged by the clock as it reads
//      inside that transaction, after the lease was read. A lease that reads minutes further ahead than a pass could
//      have written it is nobody's, and is taken.
//   6. THE PLAYER MUST STILL BE ALLOWED IN. Before each advance the job asks what the route asks for that player: the
//      form's switch and the lists (sharedResearch/gate.js researchFormAdmissionOf), and for an invited player the
//      notice accepted. A player who is no longer admitted gets no step from the job. Closing a run at seven days asks
//      nothing: it takes no step and costs the player nothing.
//   7. At most three runs are advanced, side by side; at most three are closed. THE ORDER OF THE ADVANCES
//      (passOrderOf): two places go to the two runs that moved longest ago; the third goes to the others in turn, begun
//      at a place that moves on by one each pass. A run that never moves (its advance throws, or is busy, every time)
//      keeps the oldest move for ever, so with all three places given oldest first, three of them would hold the three
//      places against every other player's run for seven days (review JA-2, JB-2). Two such runs still hold the two
//      first places; the third place is what the others then share. NO BOUND IS PROMISED: the place is the minute
//      divided by how many runs wait, and that number changes as runs come and go, so a run's turn can be passed over
//      (review KB-3). The closings go round the same way, all three places, in the order the query gave them.
//      No run is taken once five seconds of the function have gone, so every step has its deadlines as the route's
//      steps have them: they count from the function's start, and the function's limit is the route's (30 seconds).
//   8. One count line for the log, and the same counts as the answer: no player id, no run id, nothing a player typed.
//      A pass that throws (its query, or the lease) prints its failure's name and code in place of the line.
//
// WAITING IS NOT FAILING (the ruling's first change). A try of the job's that ends waiting for the day, or for paid
// research while the switch is not known to be on, is not counted (store.js settleRun), and a run that waits for the
// day is not advanced at all. THE FIVE TRIES: a try that moved nothing for another reason is counted by the advance's
// own settling, and by nothing else. NOT COUNTED:
//   - a try that found a step in flight (busy);
//   - a try whose advance THREW (review KB-1). The pass cannot tell what the advance knew when it threw: the run may
//     only wait for the day or for paid research, a step of it may be in flight, or its settling may have landed with
//     only the answer lost. Counting it would spend a try the go's item 3 says is not spent. ONE THROW IS COUNTED, by
//     the advance itself and through its own settling: the opening of the run's forms, once the advance has read the
//     run again and found no step in flight, the forms still to be opened, and paid research on (advance.js, reviews
//     LA-1, MA-1 to MA-4). So a run whose forms cannot be opened is given up at five tries. A run whose READS or
//     SETTLINGS throw every time is still never given up by the job: it takes its turn, and a line in the log. One
//     whose reads throw is closed at its seven days. One whose settlings throw is not closed by the job either (the
//     closing is a settling): the player's screen reads it as stopped, and their next start closes it (review MA-5);
//   - the first try of a run not yet marked as waiting for paid research, when it ends paused. The pass reads the
//     switch itself only when a run to advance is marked so (an advance whose opening threw asks the same reading:
//     step 3 above), and it is the PASS's reading: such a run is asked six times, not five,
//     unless a marked run stands beside it in the same pass (then its first paused try counts). A wait for the month
//     written over the mark frees one more asking. So does a counted try that met no wait: it takes the mark off (the
//     follow-up of 24 Dec 2026, question 15; store.js settleRun), so a run whose tries end paused and otherwise in
//     turn can be asked up to ten times, not six. Both figures leave waits for the day out: a wait for the day is not
//     counted and is written over the mark, so the next try that ends paused, on a later New York day, is a first one
//     again (at most one such a day, inside the run's seven days; review QA-4). Nothing is paid by any of them. A
//     switch turned off after the pass read it can cost one try.
// ONE PASS, ONE TRY (the same follow-up, question 13): the settling counts a try together with the pass that made it,
// by the function's start, so the store running the settling again adds nothing (store.js settleRun).
//
// Server only. The lease's document holds two times and nothing of a player.

import { SESSIONS_COLLECTION, etDateOf } from '../sharedResearch/session.js';
import { readPaidCallsSwitch } from '../playerSpend/switch.js';
import { RUN_IDLE_MS, isRunOrigin, jobGaveUp } from './run.js';
import { advanceRun } from './advance.js';
import { settleRun } from './store.js';

/** A run nothing moved for this long has no screen on it: two minutes. */
export const JOB_STALLED_MS = 2 * 60_000;
/** The runs one pass advances, side by side: three (nine model calls at once at most). */
export const JOB_RUNS_A_PASS = 3;
/** Of those three places, the ones that go to the runs that moved longest ago: two. The third goes round (passOrderOf). */
export const JOB_OLDEST_PLACES = 2;
/** The runs one pass closes at seven days: three. */
export const JOB_CLOSES_A_PASS = 3;
/** No run is taken once this much of the function has gone: five seconds. */
export const JOB_TAKE_BY_MS = 5_000;
/** How long a pass holds the lease: 50 seconds, under the minute between two passes. */
export const JOB_LEASE_MS = 50_000;
/**
 * A lease is never written further ahead than its 50 seconds. One that reads further ahead than that, by more than this
 * allowance for two machines' clocks, is no pass's (a hand's edit, a broken clock): it is taken, so it can never stop
 * the job for good (review JA-4). FIVE MINUTES, not seconds (review KB-2): an allowance of seconds let a pass whose
 * clock ran a few seconds behind another's take a lease the other had just written, and work beside it. The price is
 * that a wrong lease up to five minutes and 50 seconds ahead stops the job for that long.
 */
export const JOB_LEASE_AHEAD_MS = 5 * 60_000;
/** The most open runs one pass reads. A queue is looked at when about 20 are open at once (the ruling). */
export const JOB_OPEN_READ = 200;
/** Where the lease lives: one document, server only (firestore.rules denies every collection it does not name). */
export const JOB_COLLECTION = 'directionPlansJob';
export const JOB_LEASE_ID = 'lease';
/** How the pass's one log line starts: the words to search the log for. */
export const JOB_LOG_PREFIX = '[direction-plans] job';

/**
 * The counts of one pass. Every open run the pass read is in exactly one of them, so they add up to `open`:
 *   advanced    this pass moved it                      busy        a step of it was in flight, or a form of it is held: nothing taken
 *   waiting     it waits for the day or paid research    closed      this pass closed it, or found it over, with no step
 *   gaveUp      the job's five tries are spent           fresh       something moved it in the last two minutes
 *   idle        the advance ran and moved nothing        notAllowed  its player is no longer admitted: no step
 *   later       not taken this pass: over three, after five seconds, or the lease was held
 *   failed      the advance or the closing threw (the log has its name and code)
 * `advanced` is every move this pass made: a step that ran, a paid step that ran and failed, the forms opened, and a
 * run this pass's advance ended (its last plan finished, or the month had no room when its forms were opened). `idle`
 * is a try that was counted: also one that ended waiting for paid research with the switch read as on, and one whose
 * opening of the forms threw with paid research on and the forms still to be opened. One `idle` is no try: a closing
 * that found its run moved meanwhile and left it open. `busy` is also, after an opening that threw, a run another
 * request opened meanwhile, or one that is over and still open (the next pass that takes it closes it). `closed` is
 * also a run another request closed while this pass's advance stood before its step. `waiting` is also a run whose
 * opening threw while paid research was not known to be on. `failed` spends no
 * try.
 */
export const JOB_COUNTS = Object.freeze(['advanced', 'busy', 'waiting', 'closed', 'gaveUp', 'fresh', 'idle', 'notAllowed', 'later', 'failed']);
const newCounts = () => ({ open: 0, ...Object.fromEntries(JOB_COUNTS.map((k) => [k, 0])), lease: 'none', full: false });

const plainly = { get: (target) => target.get() };
const waitsAs = (origin, code) => origin.run.wait?.code === code;

/**
 * What the job does with one open run, from the block on its first session and the time. Pure.
 * @returns {'close'|'fresh'|'gave_up'|'waiting'|'advance'}
 */
export function jobTurnOf(origin, { nowMs }) {
  const run = origin.run;
  const movedMs = Date.parse(run.movedAt);
  if (nowMs >= movedMs + RUN_IDLE_MS) return 'close';
  if (nowMs - movedMs < JOB_STALLED_MS) return 'fresh';
  if (jobGaveUp(run)) return 'gave_up';
  if (waitsAs(origin, 'day') && etDateOf(run.wait.at) === etDateOf(new Date(nowMs).toISOString())) return 'waiting';
  return 'advance';
}

/**
 * The lease: true when this pass took it, false while another pass holds it. One transaction, one document. `now` is
 * the clock, read INSIDE the transaction after the lease was read, and again each time the transaction is run again: a
 * transaction that waited does not judge the lease another pass wrote meanwhile by an old time (review KB-2).
 * THE LEASE ENDS 50 seconds after the pass BEGAN (`t0`, the function's start), whenever its transaction ran (review
 * LA-3): the function lives 30 seconds from its start, so that covers its whole life. Counted from the transaction's
 * own moment, a pass whose transaction waited ten seconds held the lease past the start of the next pass, though it
 * was past its own five seconds and took no run.
 */
export async function takeJobLease(db, { now, t0 }) {
  const ref = db.collection(JOB_COLLECTION).doc(JOB_LEASE_ID);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const nowMs = now();
    const until = Date.parse(snap.exists ? snap.data()?.until : null);
    // held: a time still to come, and no further ahead than a pass could have written it
    if (Number.isFinite(until) && until > nowMs && until <= nowMs + JOB_LEASE_MS + JOB_LEASE_AHEAD_MS) return false;
    tx.set(ref, { until: new Date(t0 + JOB_LEASE_MS).toISOString(), takenAt: new Date(nowMs).toISOString() });
    return true;
  });
}

/** Is paid research running now? A read that fails is not a yes. */
async function paidResearchRunning(db) {
  try {
    return (await readPaidCallsSwitch(plainly, db)).running === true;
  } catch {
    return false;
  }
}

/** A response that keeps what the step answers: how an advance reads its steps' endings (the route's own shape). */
function heldAnswer() {
  const held = { status: 200, body: null };
  const res = {
    status(code) { held.status = code; return res; },
    setHeader() { return res; },
    json(body) { held.body = body; return res; },
  };
  return { res, held };
}

/** The step an advance is handed, from the route's own form step: the same wrapper the route's advance makes. */
export const jobStepOf = (formStep) => async (stepBody, stepCtx) => {
  const { res, held } = heldAnswer();
  await formStep(stepBody, res, stepCtx);
  return held;
};

/** What a failure may say in the log: a name and a code, never a message (a message can carry an id or a word). */
const failureOf = (err) => ({
  name: String(err?.name ?? 'Error').slice(0, 40),
  code: Number.isInteger(err?.code) ? err.code : null,
});

/**
 * One run, advanced once: which count it lands in. `paidOn`: this pass read the paid-calls switch and found it on.
 * `paidIsOn`: the pass's one reading of the switch, for an advance that has to ask (its opening threw).
 */
async function advanceOne({ db, t0, step, paidOn, paidIsOn }, origin) {
  try {
    const out = await advanceRun({ db, uid: origin.userId, runId: origin.sessionId, t0, by: 'job', paidOn, paidIsOn }, { step });
    const settled = out.read.origin;
    // nothing taken. A run that was closed while this advance stood before its step (another request gave its last
    // form up, the month stopped it) is found over, not busy (review LA-9)
    if (out.busy) return settled.run.open === true ? 'busy' : 'closed';
    // the run was stalled when the pass read it, so a move by the job since the function began is this pass's own
    if (settled.run.movedBy === 'job' && Date.parse(settled.run.movedAt) >= t0) return 'advanced';
    if (settled.run.open !== true) return 'closed';
    // the advance ended waiting, for the day or (the switch not read as on) for paid research: the wait was written by
    // this advance, with the function's start, and no try was spent
    const waits = (waitsAs(settled, 'day') || (waitsAs(settled, 'paused') && !paidOn)) && Date.parse(settled.run.wait.at) >= t0;
    return waits ? 'waiting' : 'idle';
  } catch (err) {
    console.error(`${JOB_LOG_PREFIX}: a run could not be advanced`, JSON.stringify(failureOf(err)));
    // no try is spent, and nothing more is written (the header, "NOT COUNTED"; review KB-1): the advance's own settling
    // is the only thing that counts a try, and the pass cannot tell whether it landed
    return 'failed';
  }
}

/** One run past its seven days, closed: the same settling a screen's advance ends with, and no step. */
async function closeOne({ db, now }, origin) {
  try {
    const nowMs = now();
    const out = await settleRun(db, { uid: origin.userId, runId: origin.sessionId, nowIso: new Date(nowMs).toISOString(), nowMs, by: 'job' });
    return out.origin.run.open === true ? 'idle' : 'closed';
  } catch (err) {
    console.error(`${JOB_LOG_PREFIX}: a run could not be closed`, JSON.stringify(failureOf(err)));
    return 'failed';
  }
}

/** Is this player still allowed in? The route's own questions, with no request in hand. Never throws: no answer is a no. */
async function allowedIn(uid, { admissionOf, noticeAcceptedOf }) {
  try {
    const path = admissionOf(uid);
    if (path === 'owner') return true;
    return path === 'invited' && (await noticeAcceptedOf(uid)) === true;
  } catch {
    return false;
  }
}

/**
 * The same list, begun at the place pass number `turn` starts from: the place moves on by one each pass, and the list
 * goes round. While the list keeps its length, every run in it is first once in as many passes as it is long; when the
 * length changes between passes the place jumps, and no such count holds (review KB-3).
 */
export const fromTurn = (list, turn) => {
  const from = list.length > 0 ? turn % list.length : 0;
  return [...list.slice(from), ...list.slice(0, from)];
};

/**
 * The order one pass takes its runs to advance in. `oldestFirst` is the runs, the one that moved longest ago first.
 * The first two keep their places; the others follow, begun at this pass's place (fromTurn). So the two oldest are
 * first in line every pass, and the third place is the one that goes round. (A run whose player is no longer allowed
 * in takes no place: the next in this order has it.)
 */
export const passOrderOf = (oldestFirst, turn) => [...oldestFirst.slice(0, JOB_OLDEST_PLACES), ...fromTurn(oldestFirst.slice(JOB_OLDEST_PLACES), turn)];

/**
 * One pass. `t0` is the function's start (every deadline of every step counts from it); `step` is the route's form step
 * wrapped by jobStepOf; `admissionOf(uid)` answers 'owner', 'invited' or null; `noticeAcceptedOf(uid)` answers true when
 * an invited player accepted the notice.
 * @returns {Promise<object>} the pass's counts: `open`, JOB_COUNTS, `lease` ('none' | 'taken' | 'held') and `full` (the
 *   read came back at its cap, so there may be open runs this pass did not see)
 */
export async function runJobPass({ db, t0, now = () => Date.now(), step, admissionOf, noticeAcceptedOf }) {
  const counts = newCounts();
  const snap = await db.collection(SESSIONS_COLLECTION).where('run.open', '==', true).limit(JOB_OPEN_READ).get();
  const origins = snap.docs.map((d) => d.data()).filter((s) => isRunOrigin(s) && typeof s.userId === 'string' && s.userId.length > 0);
  counts.open = origins.length;
  counts.full = snap.docs.length >= JOB_OPEN_READ;
  const readMs = now();
  const toClose = [];
  let toAdvance = [];
  for (const origin of origins) {
    const turn = jobTurnOf(origin, { nowMs: readMs });
    if (turn === 'close') toClose.push(origin);
    else if (turn === 'advance') toAdvance.push(origin);
    else counts[turn === 'gave_up' ? 'gaveUp' : turn] += 1;
  }
  // the paid-calls switch: read at most once a pass, and only when something asks (a run that waits for paid research,
  // below; an advance whose opening of the forms threw, advance.js)
  let paid = null;
  const paidIsOn = () => {
    paid ??= paidResearchRunning(db);
    return paid;
  };
  // paid research: a run that waits for it has the switch read, once a pass. While it is off nothing is advanced; when
  // it is on, a try that ends paused all the same is counted (the header, item 3)
  let paidOn = false;
  if (toAdvance.some((origin) => waitsAs(origin, 'paused'))) {
    paidOn = await paidIsOn();
    if (!paidOn) {
      counts.waiting += toAdvance.length;
      toAdvance = [];
    }
  }
  if (toClose.length === 0 && toAdvance.length === 0) return counts;
  const inTime = () => now() - t0 < JOB_TAKE_BY_MS;
  // the five seconds have gone already (a slow read): no run would be taken, so no lease is taken either
  if (!inTime()) {
    counts.later += toClose.length + toAdvance.length;
    return counts;
  }
  if (!(await takeJobLease(db, { now, t0 }))) {
    counts.lease = 'held';
    counts.later += toClose.length + toAdvance.length;
    return counts;
  }
  counts.lease = 'taken';
  // which pass this is: the minute of the function's start. The place both lists go round from moves on with it
  const turn = Math.floor(t0 / 60_000);
  const work = [];
  // the runs past their seven days: closed one after another, beside the advances; all three places go round
  work.push((async () => {
    for (const [i, origin] of fromTurn(toClose, turn).entries()) {
      if (i >= JOB_CLOSES_A_PASS || !inTime()) counts.later += 1;
      else counts[await closeOne({ db, now }, origin)] += 1;
    }
  })());
  // the runs to advance: the two that moved longest ago, then the others in turn; three at most, side by side
  toAdvance.sort((a, b) => (a.run.movedAt < b.run.movedAt ? -1 : a.run.movedAt > b.run.movedAt ? 1 : 0));
  let taken = 0;
  for (const origin of passOrderOf(toAdvance, turn)) {
    if (taken >= JOB_RUNS_A_PASS || !inTime()) { counts.later += 1; continue; }
    const allowed = await allowedIn(origin.userId, { admissionOf, noticeAcceptedOf });
    if (!allowed) counts.notAllowed += 1;
    // the question took time (a notice's read): the five seconds are looked at again before the run is taken
    else if (inTime()) {
      taken += 1;
      work.push(advanceOne({ db, t0, step, paidOn, paidIsOn }, origin).then((count) => { counts[count] += 1; }));
    } else counts.later += 1;
  }
  await Promise.all(work);
  return counts;
}

/** The pass's one line for the log: counts and the lease's word. No id of a player or a run, nothing a player typed. */
export const jobLogLineOf = (counts) => `${JOB_LOG_PREFIX} ${JSON.stringify(counts)}`;
