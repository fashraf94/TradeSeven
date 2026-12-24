// api/_utils/planChecks/store.js
//
// Beta task 3.2, session 2 (the go of 23 Dec 2026) — THE CHECK'S TWO STORES, AND ITS WRITES. Only the nightly job
// (run.js) calls this file, and this file is the only writer of the two stores:
//
//   ideaChecks/{checkId}     the check's whole record: one document a plan and a night, at the id made from the two
//                            (model.js checkIdOf). Never read by a player's route. While the job works on a check the
//                            document is `running`: it holds the run's claim and each paid step's reservation, so a
//                            second run, or a run after a crash, pays for nothing twice. Finished, it is `done`: applied
//                            to the plan (with the record, the fact sheet the check acted on, and what the next check
//                            reads), or not applied, with why (model.js CHECK_NOT_APPLIED_CODES).
//   ideaUpdates/{updateId}   what a player may read of a check: one a check at most, created once, never changed.
//
// ONE PLAN AND ONE NIGHT, ONE PAID CHECK AT MOST (rule 5), by these four:
//   claimCheck      creates the night's document, or takes over one whose claim is older than CLAIM_STALE_MS. A claim
//                   younger than that is another run at work: the check is left to it. A document that is `done` is
//                   never run again.
//   reserveStep     sets a paid step aside on the player's `monitoring` line and writes the step on the document, in ONE
//                   transaction. A step already on the document is never reserved, and so never made, a second time.
//                   (The database can save a commit and lose its answer; the function then runs again and meets its own
//                   write. The step this very call reserved is answered as reserved, so its call is made once and its
//                   reservation is closed like any other. finishCheck answers its own finished document the same way.)
//   settleStep      closes one step's reservation and writes what it cost on the document, in ONE transaction: for the
//                   first paid step when a second follows, and for a call lost in a crash (ruling 9: no second call; the
//                   ledger charges every part it cannot know at its maximum, which is the amount set aside).
//   finishCheck     THE ONE TRANSACTION (rule 11): it reads the document (still this run's), the plan (still followed,
//                   still the revision), the wakes (planWakes/store.js closeWakesIn), the event entries (ideaEvents/
//                   store.js appendEventsIn) and the update; then closes the last open reservation; then writes the
//                   wakes' close, the plan (ideaPlans/model.js checkedPlanOf), the plan's counter when code ended the
//                   plan, the `check_ran` entry, the document and the player's update. All or nothing. NO FINISHED
//                   CHECK HOLDS A RESERVATION NOBODY CLOSES: a step still `reserved` that this transaction does not
//                   close stops it before any write (`step_left_reserved`); the check stays unfinished, and the run
//                   that takes it over settles the step as a lost call.
//
// THE LEDGER'S CALLING RULE (playerSpend/store.js): at most ONE ledger call in a transaction, after the caller's last read
// and before its first write. So the last paid step is settled inside finishCheck, and a first step that a second
// follows is settled in its own transaction before the second is set aside. Every function here reads first, then makes
// its one ledger call, then writes.
//
// NOTHING THE MODEL WROTE THAT FAILED A CHECK IS STORED (rule 9): this file stores what check.js returns, which holds
// what passed, and for the rest a code, a length and a hash. A model's raw answer is never handed to this file.

import { reservePlayerSpend, settlePlayerSpend, releasePlayerSpend } from '../playerSpend/store.js';
import { closeWakesIn } from '../planWakes/store.js';
import { planRefOf, planIndexRefOf, isOwnedPlan, followingOf } from '../ideaPlans/store.js';
import { checkedPlanOf } from '../ideaPlans/model.js';
import { appendEventsIn, eventGapPatchOf } from '../ideaEvents/store.js';
import { checkEventsOf } from '../ideaEvents/model.js';
import { sessionRefOf } from '../sharedResearch/store.js';
import { isOwnedSession } from '../sharedResearch/session.js';
import { CHECK_RAN_LINE, KNOWN_ENTRY_ADDED_LINE } from './lines.js';
import {
  IDEA_CHECKS_COLLECTION, IDEA_UPDATES_COLLECTION, CHECK_RUN_SCHEMA_ID, CHECK_STEPS, CLAIM_STALE_MS, CHECK_SPEND_LINE,
  CHECK_NOT_APPLIED_CODES, checkIdOf, checkOpIdOf, updateIdOf, hasText, isIsoDay, isObject,
} from './model.js';

export const checkRefOf = (db, checkId) => db.collection(IDEA_CHECKS_COLLECTION).doc(checkId);
export const updateRefOf = (db, updateId) => db.collection(IDEA_UPDATES_COLLECTION).doc(updateId);
const dataOf = (snap) => (snap?.exists ? snap.data() : null);
const msOf = (iso) => Date.parse(iso);

/**
 * A value as the database can keep it: plain data only. A property that is undefined is left out, and a number that is
 * not finite becomes null (JSON's own rule), so one stray field never refuses a whole check.
 */
export const storableOf = (value) => JSON.parse(JSON.stringify(value));

/** What the database would still refuse in a value, or null: a list directly inside a list. */
export function storableProblemOf(value, path = '') {
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      if (Array.isArray(value[i])) return `${path}[${i}]: a list inside a list`;
      const inner = storableProblemOf(value[i], `${path}[${i}]`);
      if (inner) return inner;
    }
    return null;
  }
  if (isObject(value)) {
    for (const [k, v] of Object.entries(value)) {
      if (k.length === 0 || /^__.*__$/.test(k)) return `${path}.${k}: a field name the database keeps for itself`;
      const inner = storableProblemOf(v, `${path}.${k}`);
      if (inner) return inner;
    }
  }
  return null;
}

/**
 * The fact sheet as the check's document keeps it: whole. A sheet the database cannot keep is stored as that refusal,
 * and the check goes on (the sheet is a record of what the check acted on, never a reason to lose the check).
 */
export function storedSheetOf(sheet) {
  if (sheet === null || sheet === undefined) return null;
  const kept = storableOf(sheet);
  return storableProblemOf(kept, 'sheet') !== null ? { ok: false, code: 'not_storable' } : kept;
}

/** Is this stored check this plan's and this night's, at its own id? */
const isCheckOf = (doc, { checkId, planId, userId, night }) => isObject(doc) && doc.schema === CHECK_RUN_SCHEMA_ID
  && doc.checkId === checkId && doc.planId === planId && doc.userId === userId && doc.night === night;

/** Is the document being worked on by this run? */
const isMine = (doc, runId) => doc?.state === 'running' && hasText(runId) && doc.claim?.runId === runId;

/**
 * Take the night's check for this run, or learn why not.
 *   { ok: true, checkId, taken: 'new'|'own'|'over', steps }   `steps`: the paid steps an earlier run left on the document
 *   { ok: false, code: 'claimed', checkId }                   another run is at work on it
 *   { ok: false, code: 'done', checkId, applied, notApplied } the night's check is finished: never run again
 *   { ok: false, code: 'check_unreadable', checkId }          the id holds something that is not this plan's check
 */
export async function claimCheck(db, { planId, userId, symbol, night, runId, nowIso }) {
  if (!hasText(planId) || !hasText(userId) || !isIsoDay(night) || !hasText(runId) || !Number.isFinite(msOf(nowIso))) throw new TypeError('claimCheck needs the plan, its player, the night, the run and the time');
  const checkId = checkIdOf({ planId, night });
  const ref = checkRefOf(db, checkId);
  return db.runTransaction(async (tx) => {
    const doc = dataOf(await tx.get(ref));
    if (doc === null) {
      tx.create(ref, {
        schema: CHECK_RUN_SCHEMA_ID, checkId, planId, userId, symbol: hasText(symbol) ? symbol : null, night,
        state: 'running', claim: { runId, at: nowIso }, startedAt: nowIso, updatedAt: nowIso, steps: {}, lateWakes: [],
      });
      return { ok: true, checkId, taken: 'new', steps: {} };
    }
    if (!isCheckOf(doc, { checkId, planId, userId, night })) return { ok: false, code: 'check_unreadable', checkId };
    if (doc.state === 'done') return { ok: false, code: 'done', checkId, applied: doc.applied === true, notApplied: doc.notApplied ?? null };
    if (doc.state !== 'running') return { ok: false, code: 'check_unreadable', checkId };
    const steps = isObject(doc.steps) ? doc.steps : {};
    if (doc.claim?.runId === runId) return { ok: true, checkId, taken: 'own', steps };
    const claimedAt = msOf(doc.claim?.at);
    if (Number.isFinite(claimedAt) && msOf(nowIso) - claimedAt < CLAIM_STALE_MS) return { ok: false, code: 'claimed', checkId };
    tx.update(ref, { claim: { runId, at: nowIso }, updatedAt: nowIso, takenOver: (Number.isSafeInteger(doc.takenOver) ? doc.takenOver : 0) + 1 });
    return { ok: true, checkId, taken: 'over', steps };
  });
}

/**
 * Set one paid step aside (rule 6), and write it on the check's document, in one transaction.
 *   { ok: true, opId }               reserved: the step may be made, once
 *   { ok: false, refused: code }     the ledger refused (the month's limit, the master switch, the open list...): nothing
 *                                    is written, and no call may be made
 *   { ok: false, code }              `claim_lost` (the document is not this run's any more) or `step_already_there` (an
 *                                    earlier run reserved or made this step): no call may be made
 * `reservation`: spend.js checkReservationOf's answer.
 */
export async function reserveStep(db, { checkId, runId, step, reservation, nowIso }) {
  if (!CHECK_STEPS.includes(step)) throw new TypeError('reserveStep needs the step');
  const ref = checkRefOf(db, checkId);
  return db.runTransaction(async (tx) => {
    const doc = dataOf(await tx.get(ref));
    if (!isMine(doc, runId)) return { ok: false, code: 'claim_lost' };
    const there = isObject(doc.steps) ? doc.steps[step] : undefined;
    // this very call's own reservation, met again after a commit whose answer was lost (see the header): it is open,
    // nothing is set aside twice, and the step may be made once
    if (isObject(there) && there.state === 'reserved' && there.runId === runId && there.at === nowIso && hasText(there.opId)) return { ok: true, opId: there.opId, again: true };
    if (there !== undefined) return { ok: false, code: 'step_already_there' };
    const opId = checkOpIdOf({ checkId, step });
    const reserved = await reservePlayerSpend(tx, db, {
      uid: doc.userId, opId, line: CHECK_SPEND_LINE, purpose: reservation.purpose, sessionId: doc.planId,
      model: reservation.model, searches: reservation.searches, nowIso,
    });
    if (reserved?.ok !== true) return { ok: false, refused: hasText(reserved?.code) ? reserved.code : 'reservation_refused' };
    tx.update(ref, { [`steps.${step}`]: { state: 'reserved', opId, at: nowIso, runId, searches: reservation.searches }, updatedAt: nowIso });
    return { ok: true, opId };
  });
}

/** The ledger call that closes a reservation: a release, or a settlement of each attempt and search made. */
const closeOnLedger = (tx, db, { uid, opId, settlement, nowIso }) => (settlement.close === 'release'
  ? releasePlayerSpend(tx, db, { uid, opId, nowIso, modelCalls: 0, searches: 0 })
  : settlePlayerSpend(tx, db, { uid, opId, nowIso, attempts: settlement.attempts, searches: settlement.searches }));

/**
 * A step as the document keeps it once its reservation is closed: what was charged is the ledger's to say, not this
 * file's. `made` (spend.js stepMadeOf): was the model called, was the search made, and what each reported; the night
 * script counts a night's paid steps and their cost from these. A lost call's parts are not known: null.
 */
const closedStepOf = (before, { settlement, closed, nowIso, lost = false, made = null }) => ({
  ...before, state: 'settled', closedAt: nowIso, close: settlement.close, costUnknown: settlement.costUnknown === true,
  called: lost === true ? null : made?.called === true, searched: lost === true ? null : made?.searched === true,
  costUsd: Number.isFinite(made?.costUsd) ? made.costUsd : null, searchCostUsd: Number.isFinite(made?.searchCostUsd) ? made.searchCostUsd : null,
  lost: lost === true,
  ledger: closed?.ok === true ? 'ok' : (hasText(closed?.code) ? closed.code : 'refused'),
});

/**
 * Close one step's reservation and write the step as settled, in one transaction: the first paid step when a second
 * follows, and a call lost in a crash. `settlement`: spend.js checkSettlementOf's answer. `lost`: the call was lost
 * (ruling 9). `made`: spend.js stepMadeOf's answer, what the step made and what each part reported.
 *   { ok: true, ledger }   `ledger`: 'ok', or the ledger's refusal code (the step is written as settled either way: a
 *                          settlement the ledger refuses is said on the document, and no call is ever made again)
 *   { ok: false, code }    `claim_lost` or `step_not_reserved`
 */
export async function settleStep(db, { checkId, runId, step, settlement, nowIso, lost = false, made = null }) {
  const ref = checkRefOf(db, checkId);
  return db.runTransaction(async (tx) => {
    const doc = dataOf(await tx.get(ref));
    if (!isMine(doc, runId)) return { ok: false, code: 'claim_lost' };
    const before = isObject(doc.steps) ? doc.steps[step] : undefined;
    if (!isObject(before) || before.state !== 'reserved' || !hasText(before.opId)) return { ok: false, code: 'step_not_reserved' };
    const closed = await closeOnLedger(tx, db, { uid: doc.userId, opId: before.opId, settlement, nowIso });
    const after = closedStepOf(before, { settlement, closed, nowIso, lost, made });
    tx.update(ref, { [`steps.${step}`]: after, updatedAt: nowIso });
    return { ok: true, ledger: after.ledger };
  });
}

/**
 * Close the wakes that were opened on a night already checked, under THAT check's id and THAT night, and pay for
 * nothing (rule 5; planWakes/reader.js ONE CHECK A NIGHT). The check's document keeps each one (`lateWakes`), so the
 * night script can count a move wake closed without a check of its own.
 *   { ok: true, closed: string[] }     the ids closed now (ones this check closed before are not counted twice)
 *   { ok: false, code }                `last_check_missing` (the plan's last check has no finished, applied document: the
 *                                      wakes are left open) or the wake store's own refusal
 * `wakes`: [{ wakeId, reason, openedNight }].
 */
export async function closeLateWakes(db, { planId, userId, checkId, night, wakes, nowIso }) {
  const list = (Array.isArray(wakes) ? wakes : []).filter((w) => hasText(w?.wakeId));
  if (list.length === 0) return { ok: true, closed: [] };
  const ref = checkRefOf(db, checkId);
  return db.runTransaction(async (tx) => {
    const doc = dataOf(await tx.get(ref));
    if (!isCheckOf(doc, { checkId, planId, userId, night }) || doc.state !== 'done' || doc.applied !== true) return { ok: false, code: 'last_check_missing' };
    let ids = list.map((w) => w.wakeId);
    let closing = await closeWakesIn(tx, db, { planId, wakeIds: ids, checkId, night, nowIso });
    if (!closing.ok && closing.code === 'wake_not_open') {
      // a wake closed or withdrawn meanwhile is left as it is; the rest are closed
      ids = ids.filter((id) => !closing.wakeIds.includes(id));
      if (ids.length === 0) return { ok: true, closed: [] };
      closing = await closeWakesIn(tx, db, { planId, wakeIds: ids, checkId, night, nowIso });
    }
    if (!closing.ok) return { ok: false, code: closing.code };
    if (closing.closing.length === 0) return { ok: true, closed: [] };
    const added = list.filter((w) => closing.closing.includes(w.wakeId)).map((w) => ({ wakeId: w.wakeId, reason: hasText(w.reason) ? w.reason : null, openedNight: isIsoDay(w.openedNight) ? w.openedNight : null, closedAt: nowIso }));
    closing.write();
    tx.update(ref, { lateWakes: [...(Array.isArray(doc.lateWakes) ? doc.lateWakes : []), ...added], updatedAt: nowIso });
    return { ok: true, closed: closing.closing };
  });
}

/** The check's document once it is finished. */
const doneDocOf = (doc, { nowIso, applied, notApplied = null, steps, extra = {} }) => ({
  ...doc, state: 'done', applied, notApplied, finishedAt: nowIso, updatedAt: nowIso, claim: { ...doc.claim, releasedAt: nowIso }, steps, ...extra,
});

/**
 * THE ONE TRANSACTION of a check (see the header).
 * @param {object} p
 *   checkId, runId, nowIso   the check, the run that holds it, the check's time
 *   planId, userId, planRev  the plan the check was made on, its player, and the revision it was read at
 *   night, nightCloseIso     the session the check answers, and its close
 *   out                      check.js runCheck's answer (`ran: true`); or null with `notApplied` (a check that cannot be
 *                            applied: its money is settled and its document closed, and nothing else is written)
 *   notApplied               a CHECK_NOT_APPLIED_CODES code, only with `out: null`
 *   wakeIds                  the wakes the check answered
 *   sheet                    the fact sheet the check acted on, whole, or its refusal `{ ok: false, code }`
 *   open                     the paid step whose reservation is still open: `{ step, settlement, made }`, or null
 *   extra                    plain facts of the run to keep on the document (what was read, what was counted)
 * @returns {Promise<{ ok: true, applied: boolean, notApplied: string|null, wakesClosed: string[], wakesRefused: string[],
 *   updateWritten: boolean, planEnded: boolean, ledger: string|null } | { ok: false, code: 'claim_lost'|'step_left_reserved' }>}
 */
export async function finishCheck(db, { checkId, runId, nowIso, planId, userId, planRev, night, nightCloseIso, out = null, notApplied = null, wakeIds = [], sheet = null, open = null, extra = {} }) {
  if (out === null && !CHECK_NOT_APPLIED_CODES.includes(notApplied)) throw new TypeError('finishCheck needs the check\'s answer, or why it is not applied');
  if (out !== null && (out.ran !== true || out.checkId !== checkId)) throw new TypeError('finishCheck: the answer is not this check\'s');
  // only code ends a plan, and only with the result that says so (rule 8): an ending that is not null or the ending
  // itself, or one beside any other result, is a caller's fault, refused here before anything is read or written
  if (out !== null && !(out.ends === null ? out.result !== 'wrong_if' : isObject(out.ends) && out.result === 'wrong_if')) throw new TypeError('finishCheck: the answer\'s ending and its result do not agree');
  // what the database would refuse is found before the transaction: a record it cannot keep stops this check, said; a
  // fact sheet it cannot keep is stored as that refusal, and the check goes on
  const record = out === null ? null : storableOf(out.record);
  const recordProblem = record === null ? null : storableProblemOf(record, 'record');
  if (recordProblem !== null) throw new TypeError(`finishCheck: the record cannot be stored (${recordProblem})`);
  const sheetStored = storedSheetOf(sheet);
  const ref = checkRefOf(db, checkId);
  const planRef = planRefOf(db, planId);
  return db.runTransaction(async (tx) => {
    // ── every read ────────────────────────────────────────────────────────────
    const doc = dataOf(await tx.get(ref));
    // this very call's own finished document, met again after a commit whose answer was lost (see the header): every
    // write landed once, and the answer is read back from it
    if (doc?.state === 'done' && hasText(runId) && doc.claim?.runId === runId && doc.finishedAt === nowIso) {
      return {
        ok: true, applied: doc.applied === true, notApplied: doc.notApplied ?? null, wakesClosed: Array.isArray(doc.wakesClosed) ? doc.wakesClosed : [],
        wakesRefused: Array.isArray(doc.wakesRefused) ? doc.wakesRefused : [], updateWritten: doc.applied === true && hasText(doc.updateId), planEnded: doc.planEnded === true, ledger: null, again: true,
      };
    }
    if (!isMine(doc, runId)) return { ok: false, code: 'claim_lost' };
    // no finished check holds a reservation nobody closes (see the header): decided before the ledger is called
    const held = isObject(doc.steps) ? doc.steps : {};
    const closes = open !== null && isObject(held[open.step]) && held[open.step].state === 'reserved' && hasText(held[open.step].opId) ? open.step : null;
    if (CHECK_STEPS.some((s) => s !== closes && isObject(held[s]) && held[s].state === 'reserved')) return { ok: false, code: 'step_left_reserved' };
    let why = notApplied;
    let plan = null;
    let index = null;
    let closing = null;
    let refused = [];
    let appended = null;
    let session = null;
    let sessionRef = null;
    let updateThere = false;
    let after = null;
    let following = null;
    if (out !== null) {
      plan = dataOf(await tx.get(planRef));
      if (!isOwnedPlan(plan, userId) || plan.planId !== planId) why = 'plan_gone';
      else if (plan.status !== 'following') why = 'plan_ended';
      else if (plan.rev !== planRev) why = 'plan_changed';
    }
    if (out !== null && why === null) {
      let ids = [...new Set((Array.isArray(wakeIds) ? wakeIds : []).filter(hasText))];
      closing = ids.length > 0 ? await closeWakesIn(tx, db, { planId, wakeIds: ids, checkId, night, nowIso }) : { ok: false, code: 'wakes_invalid', wakeIds: [] };
      if (!closing.ok && closing.code === 'wake_not_open') {
        // a wake closed or withdrawn while the check ran is left as it is; the check answers the rest
        refused = closing.wakeIds;
        ids = ids.filter((id) => !refused.includes(id));
        closing = ids.length > 0 ? await closeWakesIn(tx, db, { planId, wakeIds: ids, checkId, night, nowIso }) : { ok: false, code: 'wake_not_open', wakeIds: refused };
      }
      if (!closing.ok) why = 'no_wakes_left';
    }
    if (out !== null && why === null) {
      // a plan ended by code leaves its player's counter in this same transaction (rule 11; ruling 14)
      if (out.ends !== null) {
        index = dataOf(await tx.get(planIndexRefOf(db, userId)));
        following = followingOf(index, userId).filter((id) => id !== planId); // a counter that is not the player's stops the check here, before any write
      }
      after = checkedPlanOf(plan, {
        nowIso, night, nightCloseIso, checkId, result: out.result, health: { ...out.health.after },
        nextCheck: out.nextCheck?.ok === true && isIsoDay(out.nextCheck.date) ? { date: out.nextCheck.date, rule: out.nextCheck.rule, earningsSymbol: out.nextCheck.earningsSymbol } : null,
        known: out.known, ends: out.ends,
      });
      appended = await appendEventsIn(tx, db, () => checkEventsOf({
        userId, plan: after, at: nowIso, checkId, nightCloseIso, woke: out.record.wokenBy.join(','), outcome: out.result,
        knownAdded: out.known.add ? { symbol: out.known.add.symbol, kind: out.known.add.kind } : null,
        lines: { checkRan: CHECK_RAN_LINE, knownEntryAdded: KNOWN_ENTRY_ADDED_LINE },
      }), { uid: userId, sessionId: planId, stepId: checkId, kind: 'check_ran' });
      // a gap is counted on the form session, read only when there is one to count (still before any write)
      sessionRef = appended.gap ? sessionRefOf(db, planId) : null;
      session = sessionRef ? dataOf(await tx.get(sessionRef)) : null;
      if (out.update !== null) updateThere = (await tx.get(updateRefOf(db, updateIdOf(checkId)))).exists === true;
    }

    // ── the one ledger call: the reservation still open ───────────────────────
    const steps = { ...held };
    let ledger = null;
    if (closes !== null) {
      const closed = await closeOnLedger(tx, db, { uid: doc.userId, opId: steps[closes].opId, settlement: open.settlement, nowIso });
      steps[closes] = closedStepOf(steps[closes], { settlement: open.settlement, closed, nowIso, made: open.made ?? null });
      ledger = steps[closes].ledger;
    }

    // ── every write ───────────────────────────────────────────────────────────
    if (why !== null) {
      tx.set(ref, doneDocOf(doc, { nowIso, applied: false, notApplied: why, steps, extra: storableOf({ ...extra, wakesRefused: refused }) }));
      return { ok: true, applied: false, notApplied: why, wakesClosed: [], wakesRefused: refused, updateWritten: false, planEnded: false, ledger };
    }
    closing.write();
    tx.update(planRef, after);
    if (following !== null) tx.set(planIndexRefOf(db, userId), { userId, following, updatedAt: nowIso });
    if (sessionRef && isOwnedSession(session, userId)) tx.update(sessionRef, eventGapPatchOf(session));
    else if (sessionRef) console.error('[plan-check] the event gap could not be counted: the plan has no form session of the player\'s');
    appended.write();
    const writeUpdate = out.update !== null && !updateThere;
    tx.set(ref, doneDocOf(doc, {
      nowIso, applied: true, steps,
      extra: storableOf({
        ...extra,
        result: out.result, reason: out.reason, paidSteps: out.paidSteps, costUsd: out.costUsd, planRevAfter: after.rev, planEnded: out.ends !== null,
        nextCheckDate: after.nextCheck?.date ?? null, nextCheckMoved: out.ends !== null ? null : out.nextCheck?.ok === true && isIsoDay(out.nextCheck.date),
        updateId: out.update !== null ? out.update.updateId : null, updateNotSent: out.record.updateNotSent ?? null,
        wakesClosed: closing.closing, wakesAlready: closing.already, wakesRefused: refused, eventGap: appended.gap === true,
        record, sheet: sheetStored,
      }),
    }));
    if (writeUpdate) tx.create(updateRefOf(db, out.update.updateId), storableOf(out.update));
    return { ok: true, applied: true, notApplied: null, wakesClosed: closing.closing, wakesRefused: refused, updateWritten: writeUpdate, planEnded: out.ends !== null, ledger };
  });
}

/** A check's document as stored, whatever its state, or null: the job's look before it claims or closes one. */
export async function readCheckDoc(db, checkId) {
  if (!hasText(checkId)) return null;
  const doc = dataOf(await checkRefOf(db, checkId).get());
  return isObject(doc) && doc.schema === CHECK_RUN_SCHEMA_ID && doc.checkId === checkId ? doc : null;
}

/** A finished, applied check's document, whole (the job reads what the last check left for this one), or null. */
export async function readAppliedCheck(db, checkId) {
  if (!hasText(checkId)) return null;
  const doc = dataOf(await checkRefOf(db, checkId).get());
  return isObject(doc) && doc.schema === CHECK_RUN_SCHEMA_ID && doc.checkId === checkId && doc.state === 'done' && doc.applied === true ? doc : null;
}

/** Every check still `running`, each `{ checkId, planId, userId, night, claimAt }`: one equality query, for the run's first look. */
export async function readRunningChecks(db) {
  const snap = await db.collection(IDEA_CHECKS_COLLECTION).where('state', '==', 'running').get();
  return snap.docs.map((d) => d.data()).filter((c) => isObject(c) && c.schema === CHECK_RUN_SCHEMA_ID && hasText(c.checkId) && hasText(c.planId) && hasText(c.userId) && isIsoDay(c.night))
    .map((c) => ({ checkId: c.checkId, planId: c.planId, userId: c.userId, night: c.night, claimAt: c.claim?.at ?? null }));
}
