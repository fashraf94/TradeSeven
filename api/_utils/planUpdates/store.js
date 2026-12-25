// api/_utils/planUpdates/store.js
//
// Beta task 3.3, the update panel — THE PLAYER'S ANSWERS TO AN UPDATE, and nothing else this folder writes. Four answers
// (the plan thread's rulings of 24 Dec 2026, answers 4 to 7): Keep following, Check again, Stop following, and the mark
// (useful or not useful). Each is recorded as an entry of the event record (ideaEvents/model.js: `update_answered`, and
// `player_marked` for the mark). NOTHING HERE ENDS A PLAN BUT STOP, changes a check's result, or spends money: no model,
// no search and no vendor is reached from this file.
//
//   keepUpdate     ONE transaction: the plan, the update and the entry are read; then the entry is created. A Keep changes
//                  nothing on the plan. On a plan that ended meanwhile nothing is written, and the answer says so.
//   markUpdate     the same, for the mark. ONCE FOR AN UPDATE (answer 5): the entry's id does not hold the mark, so a
//                  second mark, the same or the other, finds the first, writes nothing and answers the mark that is stored.
//                  A mark may be given on a plan that has ended.
//   askAgain       the wakes' own request (planWakes/requestStore.js requestCheck: its own limits stand, and its own
//                  transaction), then, when the request stands and an update was named, the answer's entry in a second
//                  transaction. THE TWO ARE NOT ONE TRANSACTION: the request's file is another task's, written to make
//                  the request and nothing else. If the entry cannot be written after the request was made, the request
//                  still stands, the failure is logged, and the player is told the request was sent: the same press
//                  again, while the request is still the open one, finds it and writes the entry then. Once the night's
//                  run has answered the request, its press id writes nothing more (it is looked up, and no more).
//                  THE SAME CHECK, SOONER (answer 7): a request wakes the plan's ordinary check at the next nightly run.
//                  Nothing about the check differs for it (the reason is only recorded on the check and its update).
//   stopFromPanel  the plan store's own stop (ideaPlans/store.js stopPlan), which re-reads the plan in its transaction:
//                  a plan that ended meanwhile is not stopped twice and nothing is written; a moved revision is refused
//                  with the plan as it is now. It is handed the entries of a Stop from the panel: `plan_stopped`, and
//                  the answer when the panel named an update (with none named, `plan_stopped` alone, as the plan page's
//                  Stop writes it). They are created in that ONE transaction with the stop (answer 4).
//
// ONLY THAT PLAYER. `uid` is the signed-in player's id, from the verified token. The plan must be the player's own, the
// update must say it is the player's and this plan's (the check's own test, planChecks/updates.js), and every entry is
// refused by the record's write unless it is the writer's own.
//
// A BUILDER THAT THROWS NEVER BLOCKS THE PLAYER AND IS NEVER SILENT (the event record's ruling 5): the record's own write
// logs one line, and the gap is counted on the plan's form session in the same transaction, as the plan store's stop
// counts it. The answer then says `saved: false`.
//
// The plan store's stop is imported here itself and not through source.js: the event record's census reads every call of
// a plan writer as a plain call beside its import (ideaEvents/store.test.js).

import { stopPlan } from '../ideaPlans/store.js';
import { ANSWER_LINES, MARK_LINES } from './lines.js';
import { ANSWERS, MARKS, UPDATE_NOT_FOUND } from './model.js';
import { isAnswerable } from './panel.js';
import {
  CHECK_REQUEST_OFF, appendEventsIn, eventGapPatchOf, eventIdOf, eventRefOf, isHostId, isOwnedPlan, isOwnedSession, ownUpdateOf, planCheckFlagOn,
  planRefOf, planStoppedEventOf, planWakeFlagOn, playerUpdateRefOf, refuse, requestCheck, sessionRefOf, updateAnsweredEventOf, updateMarkedEventOf,
} from './source.js';

const FOLLOWING = 'following';
const MARKED = 'player_marked';
const ANSWERED = 'update_answered';
const hasText = (s) => typeof s === 'string' && s.trim().length > 0;
const dataOf = (snap) => (snap?.exists ? snap.data() : null);

/** A stored document as the player's own update of this plan, one that can be answered; else the one refusal. */
function answerableOr404(data, { uid, planId, updateId }) {
  const update = ownUpdateOf(data, { uid, updateId, planId });
  if (update === null || !isAnswerable(update)) throw refuse(404, UPDATE_NOT_FOUND);
  return update;
}

/**
 * One answer's entry, in ONE transaction, every read before the one write: the plan (the owner check), the update (the
 * player's own, of this plan), the entry (already there: nothing is written), then the record's own write.
 * @returns {Promise<{ saved: boolean, replay: boolean, ended: boolean, mark: string|null }>}
 *   saved   the entry is in the record (written now, or already there)
 *   replay  it was already there
 *   ended   nothing was written because the plan has ended (an answer that needs a followed plan, and is not there yet)
 *   mark    for a mark: the mark the record holds (the first one given)
 * `writes: false` only looks: an entry already there is answered as there, and none is written.
 */
async function recordAnswer(db, { uid, planId, updateId, kind, value, nowIso, needsFollowing, writes = true }) {
  if (!hasText(uid)) throw new TypeError('an answer needs the signed-in player\'s id');
  if (!isHostId(planId) || !isHostId(updateId)) throw refuse(400, 'invalid_request');
  const planRef = planRefOf(db, planId);
  const updateRef = playerUpdateRefOf(db, updateId);
  return db.runTransaction(async (tx) => {
    const plan = dataOf(await tx.get(planRef));
    if (!isOwnedPlan(plan, uid) || plan.planId !== planId) throw refuse(404, 'plan_not_found');
    const update = answerableOr404(dataOf(await tx.get(updateRef)), { uid, planId, updateId });
    // the entry's id is made of the plan, the kind, the update and the update's own time (and, for an answer, the answer)
    const entryId = eventIdOf({ sessionId: planId, kind, stepId: updateId, attempt: update.at, variant: kind === ANSWERED ? value : null });
    const had = dataOf(await tx.get(eventRefOf(db, entryId)));
    // an entry that is already there is answered as there, FIRST: the same press again says the same after the plan has
    // ended as before it (review UP2-1: asked the other way round, a recorded Keep answered "not saved" once the plan ended)
    if (had !== null) return { saved: true, replay: true, ended: false, mark: kind === MARKED && MARKS.includes(had.detail?.mark) ? had.detail.mark : null };
    // asked only whether the entry is there (askAgain, for a press whose request no longer stands): nothing is written
    if (!writes) return { saved: false, replay: false, ended: false, mark: null };
    if (needsFollowing && plan.status !== FOLLOWING) return { saved: false, replay: false, ended: true, mark: null };
    const build = kind === MARKED
      ? () => [updateMarkedEventOf({ userId: uid, plan, at: nowIso, update, mark: value, summary: MARK_LINES[value] })]
      : () => [updateAnsweredEventOf({ userId: uid, plan, at: nowIso, update, answer: value, summary: ANSWER_LINES[value] })];
    const appended = await appendEventsIn(tx, db, build, { uid, sessionId: planId, stepId: updateId, kind });
    // a gap is counted on the plan's form session, read only when there is one to count (still before any write)
    const sessionRef = appended.gap ? sessionRefOf(db, planId) : null;
    const session = sessionRef ? dataOf(await tx.get(sessionRef)) : null;
    if (sessionRef && isOwnedSession(session, uid)) tx.update(sessionRef, eventGapPatchOf(session));
    else if (sessionRef) console.error(`[idea-events] the gap could not be counted: no form session ${planId} of the player's`);
    appended.write();
    return { saved: !appended.gap, replay: false, ended: false, mark: kind === MARKED && !appended.gap ? value : null };
  });
}

/** Keep following: the player's answer to one update of a plan they follow. */
export function keepUpdate(db, { uid, planId, updateId, nowIso }) {
  return recordAnswer(db, { uid, planId, updateId, kind: ANSWERED, value: ANSWERS.keep, nowIso, needsFollowing: true });
}

/** The mark on one update: `mark` is 'useful' or 'not_useful'. Once for an update: a second answers the first. */
export function markUpdate(db, { uid, planId, updateId, mark, nowIso }) {
  if (!MARKS.includes(mark)) throw refuse(400, 'invalid_request');
  return recordAnswer(db, { uid, planId, updateId, kind: MARKED, value: mark, nowIso, needsFollowing: false });
}

/** Whether a player may ask for another check: the wake job and the check both run (reader.js says the same to the screen). */
const requestsOpen = () => planCheckFlagOn() && planWakeFlagOn();

/**
 * Check again: ask for the plan's check at the next nightly run. `requestId` names the press, so the same press again is
 * the same request. `updateId`: the update the player was reading, or null (the answer's entry is then not written).
 * @returns {Promise<{ state: string, allowedFrom: string|null, replay: boolean, saved: boolean }>}
 *   state        model.js REQUEST_STATES: sent; open (one is already waiting); too_soon (with `allowedFrom`, the first
 *                market day another may be asked); off (requests are closed: nothing was read or kept); ended (the plan has ended)
 *   saved        the answer's entry is in the record
 */
export async function askAgain(db, { uid, planId, requestId, updateId = null, nowIso }) {
  if (!hasText(uid)) throw new TypeError('an answer needs the signed-in player\'s id');
  const told = (state, more = {}) => ({ state, allowedFrom: null, replay: false, saved: false, ...more });
  // closed: before any read, so nothing is kept that no job would ever answer
  if (!requestsOpen()) return told('off');
  if (!isHostId(planId) || (updateId !== null && !isHostId(updateId))) throw refuse(400, 'invalid_request');
  // the update is looked at BEFORE the request is made: a request is never left standing behind a refusal
  if (updateId !== null) answerableOr404(dataOf(await playerUpdateRefOf(db, updateId).get()), { uid, planId, updateId });
  const asked = await requestCheck(db, { uid, planId, requestId, nowIso });
  if (asked.ok !== true) {
    if (asked.code === CHECK_REQUEST_OFF) return told('off');
    if (asked.code === 'check_request_open') return told('open');
    if (asked.code === 'check_request_too_soon') return told('too_soon', { allowedFrom: hasText(asked.allowedFrom) ? asked.allowedFrom : null });
    if (asked.code === 'check_plan_ended') return told('ended');
    if (asked.code === 'check_plan_not_found') throw refuse(404, 'plan_not_found');
    throw refuse(400, 'invalid_request');
  }
  // THE ENTRY IS WRITTEN ONLY WHILE THE REQUEST STANDS: made now, or the same press again while it is still the open one
  // (the repair in the header). A press id of a request the night's run has already answered writes nothing, whatever
  // update the body names: no request stands, and nothing was asked about that update (review UP2-3). The record is
  // then only looked at, so `saved` still says whether the entry is there.
  const stands = asked.replay !== true || asked.record?.open?.requestId === requestId;
  let saved = false;
  if (updateId !== null) {
    // the request was made; only its entry is missing. Said once, with ids and never a word of the player's
    const unsaid = (why) => console.error(`[plan-updates] a check was asked for and its answer was not recorded: plan ${planId}, update ${updateId}: ${String(why).slice(0, 200)}`);
    try {
      const entry = await recordAnswer(db, { uid, planId, updateId, kind: ANSWERED, value: ANSWERS.again, nowIso, needsFollowing: true, writes: stands });
      saved = entry.saved;
      // the plan ended between the two transactions: nothing threw and nothing was written, so it is said here
      if (entry.ended) unsaid('the plan ended meanwhile');
    } catch (err) {
      unsaid(err?.code ?? err?.message ?? err);
    }
  }
  return told('sent', { replay: asked.replay === true, saved });
}

/** The two entries of a Stop from the panel: the plan's own `plan_stopped`, then the answer on the update it was read from. */
const stopEntriesOf = ({ uid, plan, update, nowIso }) => [
  planStoppedEventOf({ userId: uid, plan, at: nowIso }),
  ...(update === null ? [] : [updateAnsweredEventOf({ userId: uid, plan, at: nowIso, update, answer: ANSWERS.stop, rank: 1, summary: ANSWER_LINES.stop })]),
];

/**
 * Stop following, from the panel. `rev`: the plan's revision the player was shown. `updateId`: the update the player was
 * reading, or null (then only `plan_stopped` is written, as the plan page's Stop writes it).
 * @returns {Promise<{ plan: object, replay: boolean }>}  the plan store's own answer; `replay`: the plan had already
 *   ended, and nothing was written. Refuses as the plan store does (plan_not_found; plan_stale with the plan as it is now).
 */
export async function stopFromPanel(db, { uid, planId, rev, updateId = null, nowIso }) {
  if (!hasText(uid)) throw new TypeError('an answer needs the signed-in player\'s id');
  if (!isHostId(planId) || !Number.isInteger(rev) || rev < 1 || (updateId !== null && !isHostId(updateId))) throw refuse(400, 'invalid_request');
  // the update is created once and never changed, so it is read before the stop's own transaction
  const update = updateId === null ? null : answerableOr404(dataOf(await playerUpdateRefOf(db, updateId).get()), { uid, planId, updateId });
  return stopPlan(db, { uid, planId, rev, nowIso, events: (plan) => stopEntriesOf({ uid, plan, update, nowIso }) });
}
