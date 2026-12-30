// api/_utils/directionPlans/store.js
//
// THE RUN IN THE STORE (plans from a direction, session 1; the rulings of 22 Dec 2026, sections 3 and 4). The rules are
// run.js's and fanOut.js's; this module reads and writes the form sessions a run is made of, and nothing else of the
// player's: no new collection, no new document for a player, no new field on the day's counters, no new index.
//
//   readRun          a run's sessions, by id (its first session, then its other forms). No write.
//   runAnswerOf      the run as the screens read it (run.js runViewOf), with the day's give-back worked out when the
//                    run ended with forms and none finished. No write.
//   runStartOf       the start rules openOwnWords asks for inside its one transaction (sharedResearch/store.js `start`):
//                    one run in flight for a player, the month's room for a start, and the day's two with its give-back.
//   formDayStartOf   the same day's rule for the older form's `open` (rulings answer 7: it takes the same two).
//   openRunForms     opening the forms: one transaction, no model call. Twice is once.
//   settleRun        what an advance leaves on the run: when it moved and who moved it, the tries that moved nothing,
//                    the tries in a row that could not run a form's step, why it waits, and the close once nothing
//                    more will move it, with the companies a direction that came to no plan found (named.js).
//
// THE MONEY is asked of the ledger and never worked out here: sharedResearch/store.js readFormRoom reads the master
// switch and the player's month and answers what the amounts in money.js cover (playerSpend/ledger.js planRoom, the
// reservation's own arithmetic). Inside a transaction it is that transaction's one ledger call, and it only reads.
//
// TWO AT ONCE. A start reads the player's day document and writes it, as every open does, so two starts from two
// devices cannot both commit on the same read: the second is run again by the store, finds the first's run in flight
// and is refused. Opening the forms reads the run's first session and writes it, so the second finds the forms open.

import { FORM_PER_DAY, FORM_GIVE_BACK_MAX } from '../../../src/constants/sharedResearch.js';
import { SESSIONS_COLLECTION, etDateOf, isOwnedSession, refuse } from '../sharedResearch/session.js';
import { sessionRefOf, readFormRoom, mintRecord } from '../sharedResearch/store.js';
import { RESEARCH_WORK_COLLECTION, isOwnedRecord } from '../researchRecords/model.js';
import { researchWorkRefOf } from '../researchRecords/store.js';
import {
  isRunOrigin, isRunFormOf, newRunOf, runStandingOf, runPhaseOf, closedRunOf, ranEmpty, runViewOf, inFlight, diedStep, runTriesOf, triedLately, runStepIdOf,
  failedRunOf, failedRunCountAt, jobTriesOf, withoutJobTries, mayName,
} from './run.js';
import { fanOutOf, formsWantedOf, leftOutOf } from './fanOut.js';
import { areaFoundIn, namedIn } from './named.js';
import { runStartAskOf, runFormsAskOf } from './money.js';
import { RUN_IN_FLIGHT, RUN_MONTH_START, RUN_PAUSED_START, RUN_DAY_GIVEN_BACK, formsOpenedLineOf, researchChoseLineOf } from './lines.js';
import { isDirectionForm } from '../sharedResearch/form.js';
import { appendEventsIn, eventGapPatchOf } from '../ideaEvents/store.js';
import { formsOpenedEventOf, researchChoiceEventOf } from '../ideaEvents/model.js';

/**
 * The newest research records read to find a day's runs. A day holds at most nine records of runs (three starts of at
 * most three forms) and three of the older investigation flow; the rest is room for the day's other research records,
 * so they do not push a run out of the day's count (review B-11).
 */
export const RUN_DAY_READ = 30;

const dataOf = (snap) => (snap?.exists ? snap.data() : null);
/** A reader outside any transaction: the same `get(ref or query)` a transaction has. */
const plainly = { get: (target) => target.get() };

// ── reading a run ───────────────────────────────────────────────────────────

async function siblingsOf(reader, db, origin, uid) {
  const ids = (Array.isArray(origin.run.forms) ? origin.run.forms : []).filter((id) => id !== origin.sessionId);
  const out = [];
  for (const id of ids) {
    const s = dataOf(await reader.get(sessionRefOf(db, id)));
    if (isOwnedSession(s, uid) && isRunFormOf(s, origin.run.id)) out.push(s);
  }
  return out;
}

async function runOf(reader, db, { uid, runId }) {
  const origin = dataOf(await reader.get(sessionRefOf(db, runId)));
  if (!isOwnedSession(origin, uid) || !isRunOrigin(origin)) return null;
  return { origin, siblings: await siblingsOf(reader, db, origin, uid) };
}

/** A run's sessions, or null when `runId` names no run of this player. One read for each of its forms; no write. */
export const readRun = (db, { uid, runId }) => runOf(plainly, db, { uid, runId });

// ── the day ─────────────────────────────────────────────────────────────────

/**
 * Today's runs that are over with no finished plan, oldest first: the ones a day can give back (rulings answer 7:
 * worked out, never stored). Found from the player's newest research records (the index `listOpen` already reads by),
 * then their sessions by id; each run is read from its sessions as they stand (run.js ranEmpty), whether or not its
 * close was written.
 */
async function emptyRunsTodayIn(reader, db, { uid, nowIso, nowMs }) {
  const today = etDateOf(nowIso);
  const snap = await reader.get(db.collection(RESEARCH_WORK_COLLECTION).where('userId', '==', uid).orderBy('createdAt', 'desc').limit(RUN_DAY_READ));
  const ids = snap.docs.map((d) => d.data())
    .filter((r) => isOwnedRecord(r, uid) && r.host?.collection === SESSIONS_COLLECTION && typeof r.createdAt === 'string' && etDateOf(r.createdAt) === today)
    .map((r) => r.host.id);
  const empty = [];
  for (const id of ids) {
    const s = dataOf(await reader.get(sessionRefOf(db, id)));
    if (!isOwnedSession(s, uid) || !isRunOrigin(s) || etDateOf(s.run.startedAt) !== today) continue;
    if (ranEmpty({ origin: s, siblings: await siblingsOf(reader, db, s, uid), nowMs })) empty.push(s);
  }
  return empty.sort((a, b) => (a.run.startedAt < b.run.startedAt ? -1 : a.run.startedAt > b.run.startedAt ? 1 : 0));
}

/**
 * The run as the screens read it. Only a run that ended TODAY with forms and none finished asks the day whether its
 * count came back (the day gives back its oldest such run, at most FORM_GIVE_BACK_MAX); every other run costs no read.
 */
export async function runAnswerOf(db, { uid, origin, siblings, nowMs, note = null }) {
  const nowIso = new Date(nowMs).toISOString();
  const at = runStandingOf({ origin, siblings, nowMs });
  let givenBack = null;
  if (at.state === 'done' && at.forms.length > 0 && at.finished === 0 && etDateOf(origin.run.startedAt) === etDateOf(nowIso)) {
    const empty = await emptyRunsTodayIn(plainly, db, { uid, nowIso, nowMs });
    givenBack = empty.slice(0, FORM_GIVE_BACK_MAX).some((s) => s.sessionId === origin.sessionId);
  }
  return runViewOf({ origin, siblings, nowMs, note, givenBack });
}

/** The day's count for a start on the form's path: two, and one more when the day gives a run back. */
async function perDayIn(tx, db, { uid, day, nowIso, nowMs }) {
  if (day.investigationsOpened < FORM_PER_DAY) return { perDay: FORM_PER_DAY, givenBack: 0 };
  const givenBack = Math.min((await emptyRunsTodayIn(tx, db, { uid, nowIso, nowMs })).length, FORM_GIVE_BACK_MAX);
  return { perDay: FORM_PER_DAY + givenBack, givenBack };
}

/** The older form's `open`: the same two a day, with the same give-back (rulings answer 7). It reads; it writes nothing. */
export const formDayStartOf = (db, { uid, nowIso, nowMs = Date.parse(nowIso) }) => async (tx, { day }) => ({ perDay: (await perDayIn(tx, db, { uid, day, nowIso, nowMs })).perDay });

// ── a start ─────────────────────────────────────────────────────────────────

/**
 * A start's one write: each open run of the player's that is over is closed (its block only), among the writes of
 * openOwnWords' transaction, which read it. A named function so the protected-store scan counts the site.
 */
function closeRunsIn(tx, db, closing) {
  for (const s of closing) tx.update(sessionRefOf(db, s.sessionId), { run: s.run });
}

/**
 * A run's start rules, for openOwnWords' transaction (after its replay, before its day's count): reads only, then one
 * write among the transaction's own.
 *   1. One run in flight for a player (ruling 3.10): a run of theirs still open and not over refuses the start (409
 *      run_in_flight, with the line and the run). An open run that is over (its forms ended, or seven days idle) is
 *      closed here, so a run nobody came back to never blocks a new one.
 *   2. The month (section 4): room for one form and the first look, or the start is refused with the month's line
 *      (429 month_limit) and counts nothing; paid research switched off, or a ledger that cannot be read, refuses as
 *      paused (503 research_paused).
 *   3. The day: two, and one more when an earlier run today ended with no finished plan; openOwnWords refuses past it.
 * `out.note` is the line for the start the give-back let in, set on the transaction's last attempt.
 * `startedFrom`: where the direction started, already cleaned (startedFrom.js), or null. It is written beside `run`, in
 * the same new session and by the same write, and only when there is one.
 * `offerId`: the id of the offered direction the run was started by, or null for typed words. The route hands only an id
 * the catalogue holds and may start (run.js runOfferOf). It is written the same way, beside `run`, and only when there is one;
 * the opening of forms copies it to each of the run's plans (fanOut.js), and a finished form's row keeps it (row.js).
 */
export function runStartOf(db, { uid, sessionId, nowIso, nowMs, startedFrom = null, offerId = null }) {
  const out = { note: null };
  const start = async (tx, { day }) => {
    out.note = null;
    const snap = await tx.get(db.collection(SESSIONS_COLLECTION).where('userId', '==', uid).where('run.open', '==', true));
    const closing = [];
    for (const origin of snap.docs.map((d) => d.data()).filter((s) => isOwnedSession(s, uid) && isRunOrigin(s))) {
      const siblings = await siblingsOf(tx, db, origin, uid);
      const at = runStandingOf({ origin, siblings, nowMs });
      if (!at.over) throw refuse(409, 'run_in_flight', { message: RUN_IN_FLIGHT, run: runViewOf({ origin, siblings, nowMs }) });
      closing.push({ ...origin, run: closedRunOf(origin.run, at, nowIso) });
    }
    const room = await readFormRoom(tx, db, { uid, nowIso, asks: [runStartAskOf()] });
    if (!room.ok) throw refuse(503, 'research_paused', { message: RUN_PAUSED_START });
    if (!room.covers[0]) throw refuse(429, 'month_limit', { message: RUN_MONTH_START });
    const { perDay, givenBack } = await perDayIn(tx, db, { uid, day, nowIso, nowMs });
    if (givenBack > 0 && day.investigationsOpened < perDay) out.note = RUN_DAY_GIVEN_BACK;
    return {
      perDay,
      session: { run: newRunOf({ id: sessionId, nowIso }), ...(startedFrom ? { startedFrom } : {}), ...(typeof offerId === 'string' && offerId.length > 0 ? { offerId } : {}) },
      write: (writer) => closeRunsIn(writer, db, closing),
    };
  };
  return { start, out };
}

// ── opening the forms ───────────────────────────────────────────────────────

/**
 * The record's entry for one form a run opens (rulings answer 10, session 2): a direction's `forms_opened`, by code,
 * with the counts and this form's place; an idea's choice, the research's own. The run's lines are handed from the
 * run's one lines file. openRunForms takes this as its default builder (`entryOf`), as every writer of the record is
 * handed its builder, so a builder that fails can be shown never to block the forms.
 */
export function runFormEntryOf({ direction, uid, session, at, index, found, opened, leftOut }) {
  return direction
    ? formsOpenedEventOf({ userId: uid, session, at, index, found, opened, leftOut, summary: formsOpenedLineOf({ opened, leftOut }) })
    : researchChoiceEventOf({ userId: uid, session, at, lineOf: researchChoseLineOf });
}

/**
 * Open a run's forms (ruling 3.2): one transaction, no model call. It reads the run's first session, its record and
 * the month's room (the one ledger call, a read), then writes the agent's choice on the first session, a new session
 * and record for each other company the month covers, and the companies left out. A run whose forms are already open
 * answers `not_now` and writes nothing: twice is once. The month covering no form stops the run here (section 5: the
 * room fell between the first look and the forms), and a direction's companies are then all named as left out. A step
 * in flight on the first session (a player's own pick on the older form's screen, still accepted: rulings answer 13)
 * answers `busy` and writes nothing: the pick, when it lands, makes the run's one plan (review B-2).
 * @returns {Promise<{ opened: number, why: null|'not_now'|'busy'|'no_candidate'|'paused'|'month'|string }>}
 */
export async function openRunForms(db, { uid, runId, nowIso, nowMs = Date.parse(nowIso), by = 'screen', entryOf = runFormEntryOf }) {
  return db.runTransaction(async (tx) => {
    const origin = dataOf(await tx.get(sessionRefOf(db, runId)));
    if (!isOwnedSession(origin, uid) || !isRunOrigin(origin)) throw refuse(404, 'run_not_found');
    if (inFlight(origin, nowMs)) return { opened: 0, why: 'busy' };
    if (origin.run.open !== true || origin.run.stop || Array.isArray(origin.run.forms) || runPhaseOf(origin) !== 'choose') return { opened: 0, why: 'not_now' };
    const wanted = formsWantedOf(origin.form);
    if (wanted < 1) return { opened: 0, why: 'no_candidate' };
    const record = origin.researchWorkId ? dataOf(await tx.get(researchWorkRefOf(db, origin.researchWorkId))) : null;
    if (!isOwnedRecord(record, uid) || record.state !== 'open') return { opened: 0, why: 'not_now' };
    const room = await readFormRoom(tx, db, { uid, nowIso, asks: Array.from({ length: wanted }, (_, i) => runFormsAskOf(i + 1)) });
    if (!room.ok) return { opened: 0, why: 'paused' };
    // the amounts grow with the count, so the forms covered are the leading ones
    const covered = room.covers.lastIndexOf(true) + 1;
    if (covered < 1) {
      const stop = { code: 'month', at: nowIso };
      const leftOut = leftOutOf(origin.form, 0);
      // a move, as every move: the job's own count comes off with it (session 3, review JB-5)
      tx.update(sessionRefOf(db, runId), { run: closedRunOf(withoutJobTries({ ...origin.run, stop, found: wanted, leftOut, movedAt: nowIso, movedBy: by, idleTries: 0 }), { stop, finished: 0 }, nowIso) });
      return { opened: 0, why: 'month' };
    }
    const out = fanOutOf({ origin, record, covered, nowIso, mint: mintRecord });
    if (!out.ok) return { opened: 0, why: out.reason };
    // THE RECORD (rulings answer 10, session 2). The choice lands on the stored form here, before the first step of the
    // second pass, so that step writes no stock_chosen (ideaEvents/model.js choiceEntryOf): the line a tap writes, "You
    // went with the research's first candidate", is never written for a choice no one tapped. In its place, in this
    // same transaction: a direction writes `forms_opened`, by code, on each form's own session; an idea writes the
    // research's own choice on its one session. Every entry is read before the first write (ideaEvents/store.js
    // appendEventsIn); an entry that cannot be built never blocks the forms, and its session counts the gap.
    const sessions = [out.origin, ...out.siblings.map((s) => s.session)];
    const direction = isDirectionForm(origin.form);
    const appended = [];
    for (const [index, session] of sessions.entries()) {
      appended.push(await appendEventsIn(
        tx, db,
        () => [entryOf({ direction, uid, session, at: nowIso, index, found: wanted, opened: sessions.length, leftOut: out.leftOut.length })],
        { uid, sessionId: session.sessionId, kind: direction ? 'forms_opened' : 'stock_chosen' },
      ));
    }
    tx.update(sessionRefOf(db, runId), {
      form: out.origin.form,
      run: withoutJobTries({ ...out.origin.run, movedAt: nowIso, movedBy: by, idleTries: 0, wait: null }),
      updatedAt: nowIso,
      ...(appended[0].gap ? eventGapPatchOf(origin) : {}),
    });
    for (const [i, s] of out.siblings.entries()) {
      tx.create(sessionRefOf(db, s.session.sessionId), { ...s.session, ...(appended[i + 1].gap ? eventGapPatchOf(s.session) : {}) });
      tx.create(researchWorkRefOf(db, s.record.researchWorkId), s.record);
    }
    for (const a of appended) a.write();
    return { opened: 1 + out.siblings.length, why: null };
  });
}

// ── what an advance leaves on the run ───────────────────────────────────────

/** How long the close waits for the record it reads the companies' names in: as long as the tab waits for its offers (offers.js). */
export const NAMES_DEADLINE_MS = 1500;

/**
 * The research record for one close: read when it is first asked for, and waited for NAMES_DEADLINE_MS at the most. The store
 * can run the closing write again, and each time it is given the same answer.
 */
function recordForClose(db) {
  const inTime = async (workId) => {
    let timer = null;
    const slow = new Promise((_, reject) => { timer = setTimeout(() => reject(Object.assign(new Error('the record is slow to come'), { code: 'read_slow' })), NAMES_DEADLINE_MS); });
    try {
      return dataOf(await Promise.race([researchWorkRefOf(db, workId).get(), slow]));
    } finally {
      clearTimeout(timer);
    }
  };
  let asked = null;
  return (workId) => (asked ??= inTime(workId));
}

/**
 * The companies the write that closes a run keeps on it (named.js): of a direction that came to no plan, and only when its
 * first look found any; else none. The facts are in the research record (`recordOf`, recordForClose). CLOSING NEVER WAITS ON
 * THEM (the go of 29 Dec 2026): a record that is missing or another player's, one that is late, and any fault on the way, give
 * no names, and the run closes with the line it always had. So the record is read beside the transaction and not through it: a
 * read that fails inside one can take the close down with it.
 */
async function namesAtClose(recordOf, { uid, origin, at }) {
  try {
    if (!mayName({ origin, at }) || areaFoundIn(origin).length === 0) return [];
    const record = await recordOf(origin.researchWorkId);
    return isOwnedRecord(record, uid) ? namedIn({ session: origin, record }) : [];
  } catch (err) {
    console.error(`[direction-plans] the companies run ${origin.sessionId} found could not be named: ${err?.name} ${err?.code ?? ''}`.trimEnd());
    return [];
  }
}

/**
 * After an advance's steps: one transaction on the run's first session (its other forms are read, never written).
 *   moved      something of the run changed: `movedAt`, who moved it, the tries back to zero, the wait cleared
 *   idle       this request tried and nothing could move (no step in flight elsewhere): one more try that moved nothing
 *   wait       why the run waits now ('day', 'paused', or 'month' for a form the month could not take while the run's
 *              other forms held their reservations), or null
 *   waitAt     the moment the wait is written with: the START of the request that met it, when it is handed (an
 *              advance hands its own; the day a step refused is that moment's New York date, also when midnight has
 *              passed by the time the run is settled). Without it, the moment of the settling
 *   paidOn     the caller read the paid-calls switch and found it on (the job): see THE JOB'S OWN COUNT below
 *   pass       which pass settles, for the job: the moment that pass began (an advance hands its own start). Without
 *              it, the moment of this settling. See ONE PASS, ONE TRY below
 *   monthStop  the month could not pay a step and nothing else of the run was held open (ruling 3.5): the run stops
 *   movedIds   the forms whose step answered as run (it ran, or it failed and said so)
 *   stuckIds   the forms whose step could not be run (the store refused it for a reason the run does not know, or it
 *              threw)
 *   asked      by form, the id of the step this request asked for (run.js runStepIdOf)
 * THE COUNT OF TRIES IS READ FROM THE FORM, NOT FROM THE ANSWER (the fresh read of session 1's late fixes, 23 Dec 2026).
 * A count belongs to the step the form stood at. A form that stands at another step has moved, and starts again:
 * whoever moved it, and also when the request that moved it lost its last write. A form that still stands at the step
 * this request asked for did not move, whatever the answer said: a failure whose note could not be written answers as a
 * failure all the same, and a read whose save was lost leaves the form waiting for its read. So:
 *   - a step that began and never ended (it died, its request threw, or its failure was never written down) is counted
 *     once, by the start it stored, when it is found dead;
 *   - a form that stands where it stood, with no step running, counts one more try, unless a try of that form was
 *     counted less than RUN_TRY_GAP_MS ago (a burst of failing requests is one try);
 *   - a dead step already counted, whose step was asked for again and refused before it began, counts the same way;
 *   - a dead step is counted once, also when the form is moved with no step taken while it is still the session's last
 *     step (the research's own choice; the player's pick): it is not counted again against a step that never ran;
 *   - a step that RAN and failed, leaving the form where it stood (a read whose save was lost), is counted once, by the
 *     moment that run of it began, whichever request settles the run and however late: three tries are three runs of
 *     the step, never four (session 3, the go's item 7; the review's FX-5). It is counted 35 seconds apart from the
 *     count before it, as every try is (review JC-4): when a try of the form was counted less than that ago, this one
 *     is counted by the first settling after the 35 seconds, and until it is counted an advance does not ask for the
 *     step again (advance.js; the form is held 35 seconds after the failure in any case, run.js heldAfterLostSave). Its
 *     stamp is the moment it would have been counted had every settling come on time: its own end, or 35 seconds after
 *     the count before it, whichever is later (run.js failedRunCountAt; review KA-2). So a settling that was lost, or
 *     came late, does not push the next count back, and the run is closed at its third paid try as it is with nothing
 *     lost. A request that asked for the step and began no new run of it (it was refused before it began) is counted
 *     as before, 35 seconds apart.
 * THE JOB'S OWN COUNT (session 3): a try by the job that moved nothing adds one to `jobTries`, unless the run only
 * waits for the day, or for paid research with the switch not known to be on. Paid research answers "paused" for the
 * switch and for every fault of the player's ledger alike; the go's item 3 spends no try "while it is off", so a try
 * that ends paused when the job read the switch as ON (`paidOn`) is one of the five (review JB-1, JA-1). Whatever moves
 * the run takes the count off (run.js, the header).
 * ONE PASS, ONE TRY (the follow-up of 24 Dec 2026, question 13). The store runs this function AGAIN when a commit fails
 * with some codes. When the commit had landed and only its answer was lost, the second run reads the block the first
 * one wrote, and it used to add one more to the job's count each time: one pass could spend all five tries. So the
 * count is written together with the pass that made it (`jobTryPass`), and a settling that finds its own pass on the
 * block adds nothing to the count. `pass` is the same in every run of this function for one settling, and the next
 * pass has another. NOT CHANGED: the run's own count of idle tries (`idleTries`, older than the job; nothing reads it)
 * is still added to by each run of the function. KNOWN: whatever moves the run takes the pass off with the count
 * (run.js), so a move that lands between this settling's commit and the store running it again lets the second run
 * count one try anew, on a run that has just moved. The count then stands at one, as it did before the follow-up
 * (review QA-3).
 * A COUNTED TRY OF THE JOB'S TAKES AN OLD MARK OF WAITING FOR PAID RESEARCH OFF (the same follow-up, question 15;
 * reviews NA-2 and OA-2). A run that is marked so when a pass reads it is advanced only if that pass read the switch as
 * on (job.js), so a try that then moved nothing and met no wait is counted, and the mark, which the switch no longer
 * explains, goes with it. (The mark is also written when the player's own ledger cannot be read. If that fault lasts
 * and the try ends another way, the mark goes all the same, and the next request that meets the pause writes it
 * again: review QA-5.) Only a counted try takes it off: the same settling run again, its pass already on the block,
 * leaves a mark another request wrote meanwhile (review QA-2).
 * A wait this try met is written just after, as before. KNOWN: a mark another request writes between the pass's read
 * and this settling is taken off the same way, with no reading of the switch behind it; the next request that meets
 * the pause writes it again. And a run whose mark was taken off is not marked when the next pass reads it, so that
 * pass may not read the switch, and a try of it that ends paused is then free once more, as a first one is (job.js).
 * And the close, once nothing more will move the run (a form given up after RUN_STUCK_TRIES tries can move no more). The
 * same write keeps the companies a direction that came to no plan found, when there are any (namesAtClose).
 * Written only when the block changes.
 * @returns {Promise<{ origin: object, siblings: object[] }>} the run's sessions as this leaves them
 */
export async function settleRun(db, { uid, runId, nowIso, nowMs, by = 'screen', moved = false, idle = false, wait = null, waitAt = null, paidOn = false, pass = null, monthStop = false, movedIds = [], stuckIds = [], asked = {} }) {
  const recordOf = recordForClose(db);
  return db.runTransaction(async (tx) => {
    const read = await runOf(tx, db, { uid, runId });
    if (!read) throw refuse(404, 'run_not_found');
    const { origin, siblings } = read;
    if (origin.run.open !== true) return read;
    let run = origin.run;
    if (moved) run = withoutJobTries({ ...run, movedAt: nowIso, movedBy: by, idleTries: 0, wait: null });
    else if (idle) {
      run = { ...run, idleTries: (Number.isInteger(run.idleTries) ? run.idleTries : 0) + 1 };
      // the job's own patience: waiting for the day is not a try, nor is waiting for paid research, unless the job read
      // the switch as on (the go's item 3: "while it is off")
      const counted = by === 'job' && wait !== 'day' && (wait !== 'paused' || paidOn === true);
      // one pass, one try: a settling that finds its own pass on the block has counted already, and the store is
      // running this function again. A counted try takes an old mark of waiting for paid research off; a wait this try
      // met is written just below (the header)
      const passAt = pass ?? nowIso;
      if (counted && run.jobTryPass !== passAt) run = { ...run, jobTries: jobTriesOf(run) + 1, jobTryPass: passAt, ...(run.wait?.code === 'paused' ? { wait: null } : {}) };
    }
    if (wait) run = { ...run, wait: { code: wait, at: waitAt ?? nowIso } };
    if (monthStop) run = { ...run, stop: { code: 'month', at: nowIso } };
    const tries = { ...(run.tries ?? {}) };
    for (const s of [origin, ...siblings]) {
      const id = s.sessionId;
      const step = runStepIdOf(s);
      // the form stands at another step than the one its tries were counted at: it moved, so it starts again. (A count
      // from before counts named their step is set back as it was then: by the request that moved the form.)
      const had = tries[id];
      if (had && (had.step !== undefined ? had.step !== step : movedIds.includes(id) && asked[id] !== step)) {
        // the count is gone. While the session's last step is a dead one, the death the count had seen stays seen: that
        // same death is not counted again below, and another one is
        if (diedStep(s, nowMs)) tries[id] = { n: 0, seen: had.seen ?? null, at: null, step };
        else delete tries[id];
      }
      const n = runTriesOf({ tries }, s);
      // this request asked for the form's step, and the form still stands at it. An answer that says the step ran
      // counts as a try only when the step asked for is known and is still the form's own.
      const stood = stuckIds.includes(id) ? asked[id] === undefined || asked[id] === step : movedIds.includes(id) && asked[id] === step;
      const lately = triedLately({ tries }, id, nowMs);
      const ran = failedRunOf(s);
      if (diedStep(s, nowMs)) {
        if (tries[id]?.seen !== s.lastStep.startedAt) tries[id] = { n: n + 1, seen: s.lastStep.startedAt, at: nowIso, step };
        else if (stood && stuckIds.includes(id) && !lately) tries[id] = { n: n + 1, seen: tries[id].seen, at: nowIso, step };
      } else if (ran !== null && tries[id]?.seen !== ran) {
        // the step ran, failed and left the form where it stood: that run of it is one try, counted once, and 35
        // seconds apart from the count before it (a later settling takes it then; the step is not asked meanwhile).
        // Its stamp is the moment it would have been counted on time, not this settling's own (review KA-2)
        if (!lately) tries[id] = { n: n + 1, seen: ran, at: failedRunCountAt(s, tries[id]?.at, nowIso), step };
      } else if (stood && s.lastStep?.status !== 'running' && !lately) {
        tries[id] = { n: n + 1, seen: tries[id]?.seen ?? null, at: nowIso, step };
      }
    }
    if (JSON.stringify(tries) !== JSON.stringify(run.tries ?? {})) run = { ...run, tries };
    const at = runStandingOf({ origin: { ...origin, run }, siblings, nowMs });
    if (at.over) {
      run = closedRunOf(run, at, nowIso);
      const named = await namesAtClose(recordOf, { uid, origin: { ...origin, run }, at });
      if (named.length > 0) run = { ...run, named };
    }
    if (JSON.stringify(run) === JSON.stringify(origin.run)) return read;
    tx.update(sessionRefOf(db, runId), { run });
    return { origin: { ...origin, run }, siblings };
  });
}
