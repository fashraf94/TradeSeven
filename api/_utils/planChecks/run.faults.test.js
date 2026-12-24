// api/_utils/planChecks/run.faults.test.js
//
// THE NIGHTLY JOB OF THE CHECK WHEN SOMETHING GOES WRONG (beta task 3.2, session 2). The rows the review of the job
// asked for (docs/audits/20261223_PLAN_CHECK_SESSION2_REVIEW.md), end to end on the same real modules and the same
// doubles as run.test.js: no request leaves this file and nothing is paid.
//
//   J  after a lost call: no paid step of either kind is made by the run that finishes the check, and the check is a
//      gap whatever is or is not new; a crashed check that can no longer be applied has its money settled and counted
//   K  the money when a step half-happens: a search that does not answer, a second step refused, a full open list, a
//      claim lost while a call is out
//   K2 a search that does not answer while a headline's own article is in hand: the article is still read
//   J2 an applied finish whose commit landed with its answer lost: nothing is written twice
//   L  time: the vendor reads are cut off; no paid step is begun, and no model call made, without time for it
//   M  what stops a check before it claims, and what changes under it: a last check that cannot be read, a wake
//      withdrawn while the check runs, a plan no run reached
//   N  what the model is shown and what the next read reaches back to

import { describe, it, expect, vi, afterEach } from 'vitest';
import { CHECK_START_RESERVE_MS, RUN_BUDGET_MS, STEP_CALL_MIN_MS, STEP_START_MIN_MS, STEP_TIMEOUT_MS, runPlanChecks } from './run.js';
import { reservePlayerSpend } from '../playerSpend/store.js';
import { OPEN_MAX } from '../playerSpend/limits.js';
import { checkReservationOf, checkSettlementOf, stepMadeOf } from './spend.js';
import { claimCheck, reserveStep, settleStep } from './store.js';
import { checkIdOf, checkOpIdOf, updateIdOf } from './model.js';
import { nightChecksOf } from './night.js';
import {
  NIGHT, MORNING, NEXT_NIGHT, NEXT_MORNING, UID, PLAN_ID, KEY,
  planOfNight, seedOf, checkDbOf, headlineOf, vendorOf, modelOf, searchOf, runAt, wakesAfter, moveFactOf, factDocs,
} from './__fixtures__/checkNight.js';

afterEach(() => { vi.restoreAllMocks(); });

const FIVE_MIN = 300_000;
const LATER = MORNING + 2 * FIVE_MIN; // past the age at which a claim may be taken over
const CHECK_ID = checkIdOf({ planId: PLAN_ID, night: NIGHT });
const docsOf = (db, prefix) => Object.entries(db.everything()).filter(([k]) => k.startsWith(prefix)).map(([, v]) => v);
const planIn = (db) => db.peek(`ideaPlans/${PLAN_ID}`);
const checkIn = (db, night = NIGHT) => db.peek(`ideaChecks/${checkIdOf({ planId: PLAN_ID, night })}`);
const updateIn = (db, night = NIGHT) => db.peek(`ideaUpdates/${updateIdOf(checkIdOf({ planId: PLAN_ID, night }))}`);
const ledgerIn = (db) => db.peek(`playerSpend/${UID}`);
const opsIn = (db) => docsOf(db, `playerSpend/${UID}/ops/`);
const opIn = (db, step, night = NIGHT) => db.peek(`playerSpend/${UID}/ops/${checkOpIdOf({ checkId: checkIdOf({ planId: PLAN_ID, night }), step })}`);
const wakesIn = (db) => docsOf(db, 'ideaWakes/');
const paidOf = (db, night = NIGHT) => checkIn(db, night).record.paid.map((p) => [p.step, p.called, p.failed]);
const READS_THROUGH = { one: { flagged: [1] }, two: { verdict: 'read_through', item: 1, quote: 'orders for large farm equipment rose again this quarter', line: 'Deere said orders for large farm equipment rose again.' } };
const NOTHING = { one: { flagged: [] } };
const NONE_FOUND = { two: { verdict: 'none', item: null, quote: null, line: null } };
const quietConsole = () => ['log', 'info', 'warn', 'error', 'debug'].map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
/** A plan woken by an unusual move alone: its check reads through what one search finds (step two, no step one). */
const moveOnly = () => {
  const plan = planOfNight();
  return checkDbOf(seedOf({ plan, nights: [], more: { ...wakesAfter(plan, [{ night: NIGHT, move: moveFactOf() }]), ...factDocs(moveFactOf()) } }));
};
/** A run whose one transaction fails to commit: the run is gone, and what it paid for is still on the check. */
async function crashed(db, run) {
  db.hooks.failCommitOf = (path) => path.startsWith('ideaPlans/');
  const out = await run();
  db.hooks.failCommitOf = null;
  expect(out).toMatchObject({ outcomes: { failed: 1 } });
  return out;
}
/** The wake job's own decision for a later night, on the plan as the last check left it. `move`: an unusual move that night. */
function wakeFor(db, night, move = undefined) {
  const have = Object.fromEntries(Object.entries(db.everything()).filter(([k]) => k.startsWith('ideaWakes/') || k.startsWith('ideaWakeNights/')));
  for (const [path, doc] of Object.entries(wakesAfter(planIn(db), [move ? { night, move } : { night }], have))) if (!Object.hasOwn(have, path)) db.put(path, doc);
}

describe('J. after a lost call no paid step is made, and the check is a gap (rule 5; ruling 9)', () => {
  it('the run that finishes a crashed check finds NOTHING new: the check is still a gap, never "quiet", and no call is made', async () => {
    quietConsole();
    const db = checkDbOf();
    const model = modelOf(NOTHING);
    await crashed(db, () => runAt(db, { vendor: vendorOf({ headlines: [headlineOf()] }), model }));
    expect(checkIn(db)).toMatchObject({ state: 'running', steps: { one: { state: 'reserved' } } });
    // by the time the check is finished, the headline the lost call was paid to read is gone from the vendor's file
    const later = await runAt(db, { at: LATER, vendor: vendorOf(), model });
    expect(model.calls).toHaveLength(1); // the crashed run's own, and none since
    expect(later).toMatchObject({ outcomes: { applied: 1 }, results: { data_gap: 1 }, lostCalls: 1, paidSteps: 0, updatesWritten: 1 });
    const check = checkIn(db);
    expect(check).toMatchObject({ state: 'done', applied: true, result: 'data_gap', lostCalls: 1, steps: { one: { state: 'settled', lost: true, costUnknown: true } } });
    expect(check.record.gaps).toContainEqual(expect.objectContaining({ code: 'reading_not_finished', why: 'call_lost' }));
    expect(check.record.decisions.filter((d) => d.step === 'paid').map((d) => d.code)).toEqual(['not_run_call_lost']);
    expect(check.record.paid).toEqual([]);
    expect(ledgerIn(db).open).toEqual({});
    expect(opsIn(db)).toHaveLength(1);
    // a gap is checked again on the next market day, and the update's line is code's
    expect(planIn(db)).toMatchObject({ rev: 2, lastCheck: { result: 'data_gap' }, nextCheck: { date: NEXT_NIGHT } });
    expect(updateIn(db).line.by).toBe('code');
  });

  it('the lost call was step two with its search; the run that finishes the check would read a new headline: no step is made, nothing more is set aside, and the lost search is settled with the call', async () => {
    quietConsole();
    const db = moveOnly();
    const model = modelOf(NONE_FOUND);
    const search = searchOf([]);
    await crashed(db, () => runAt(db, { model, search }));
    expect(checkIn(db)).toMatchObject({ state: 'running', steps: { two: { state: 'reserved', searches: 1 } } });
    expect(checkIn(db).steps.one).toBe(undefined);
    // a headline is in the vendor's file by the time the check is finished: step one, which no run ever set aside
    const later = await runAt(db, { at: LATER, vendor: vendorOf({ headlines: [headlineOf()] }), model, search });
    expect(model.calls.map((c) => c.step)).toEqual(['two']);
    expect(search.asked).toHaveLength(1);
    expect(later).toMatchObject({ outcomes: { applied: 1 }, results: { data_gap: 1 }, lostCalls: 1, paidSteps: 0 });
    expect(opsIn(db)).toHaveLength(1); // no reservation for step one
    const lost = opIn(db, 'two');
    expect(lost).toMatchObject({ state: 'settled', searches: { count: 1 }, searchesMade: 1 });
    expect(lost.chargeUsd).toBe(lost.maxUsd); // the call and its search, each at its set-aside
    expect(ledgerIn(db).open).toEqual({});
    expect(checkIn(db).steps).toMatchObject({ two: { state: 'settled', lost: true, costUnknown: true, called: null, searched: null } });
    expect(checkIn(db).steps.one).toBe(undefined);
    expect(paidOf(db)).toEqual([['one', false, 'call_lost']]);
  });

  it('a move-only night whose one paid step was lost, finished with the move still there: the record says the step was called (it may have been) and that nobody knows of its search, and the night script\'s two lines count the same searches', async () => {
    quietConsole();
    const db = moveOnly();
    const model = modelOf(NONE_FOUND);
    const search = searchOf([]);
    await crashed(db, () => runAt(db, { model, search }));
    const later = await runAt(db, { at: LATER, model, search });
    expect(model.calls).toHaveLength(1);
    expect(search.asked).toHaveLength(1);
    expect(later).toMatchObject({ outcomes: { applied: 1 }, results: { data_gap: 1 }, lostCalls: 1 });
    const check = checkIn(db);
    expect(check.record.paid.map((p) => [p.step, p.called, p.searched, p.failed])).toEqual([['two', true, null, 'call_lost']]);
    expect(check.steps.two).toMatchObject({ state: 'settled', lost: true, called: null, searched: null });
    const s = nightChecksOf({ night: NIGHT, checks: [check], nowMs: LATER });
    expect([s.searches, s.money.searches, s.lostCalls]).toEqual([0, 0, 1]);
  });

  it('a second step an earlier run made with no search and closed before the run was lost: the run that finishes the check passes on that no search was made, and none is counted', async () => {
    quietConsole();
    // No run leaves this today: a second step that was NOT lost has its money closed only inside the check's one
    // transaction, which finishes the check with it (a lost one is closed outside it, by the run that takes over). It
    // is made here through the store's own functions, as an earlier run would have written it.
    const db = moveOnly();
    const earlier = { checkId: CHECK_ID, runId: 'an-earlier-run' };
    const at = new Date(MORNING).toISOString();
    expect(await claimCheck(db, { planId: PLAN_ID, userId: UID, symbol: 'DE', night: NIGHT, runId: earlier.runId, nowIso: at })).toMatchObject({ ok: true, checkId: CHECK_ID, taken: 'new' });
    expect(await reserveStep(db, { ...earlier, step: 'two', reservation: checkReservationOf({ step: 'two', search: false }), nowIso: at })).toMatchObject({ ok: true });
    const turn = { ok: true, output: {}, usage: { input: 1_200, output: 90 }, model: 'model-of-the-row', attempts: 1, elapsedMs: 5, costUsd: 0.02, stopReason: 'end_turn' };
    expect(await settleStep(db, { ...earlier, step: 'two', settlement: checkSettlementOf({ called: true, turn }), nowIso: at, made: stepMadeOf({ called: true, turn }) })).toEqual({ ok: true, ledger: 'ok' });
    expect(checkIn(db)).toMatchObject({ state: 'running', steps: { two: { state: 'settled', lost: false, called: true, searched: false, costUsd: 0.02 } } });

    // the run that takes the check over would search for the move's cause: it makes no call and no search
    const model = modelOf(NONE_FOUND);
    const search = searchOf([]);
    const later = await runAt(db, { at: LATER, model, search });
    expect(model.calls).toEqual([]);
    expect(search.asked).toEqual([]);
    expect(later).toMatchObject({ outcomes: { applied: 1 }, results: { data_gap: 1 }, lostCalls: 0 });
    const check = checkIn(db);
    expect(check.record.paid.map((p) => [p.step, p.searched, p.failed, p.costUsd])).toEqual([['two', false, 'call_lost', 0.02]]);
    const s = nightChecksOf({ night: NIGHT, checks: [check], nowMs: LATER });
    expect([s.searches, s.money.searches]).toEqual([0, 0]);
  });

  it.each([
    ['its plan was stopped by the player', (db) => db.put(`ideaPlans/${PLAN_ID}`, { ...planIn(db), status: 'ended', ended: { at: new Date(MORNING + 60_000).toISOString(), by: 'player', reason: null }, rev: planIn(db).rev + 1 }), {}, 'plan_ended'],
    ['its plan is no longer the player\'s', (db) => db.put(`ideaPlans/${PLAN_ID}`, { ...planIn(db), userId: 'someone-else' }), {}, 'plan_gone'],
    ['its player is no longer admitted', () => {}, { admissionOf: () => null }, 'not_admitted'],
  ])('a crashed check that can no longer be applied (%s): its lost call is settled and counted, the check is closed as not applied, and nothing else is written', async (_label, change, over, code) => {
    quietConsole();
    const db = checkDbOf();
    const model = modelOf(NOTHING);
    await crashed(db, () => runAt(db, { vendor: vendorOf({ headlines: [headlineOf()] }), model }));
    change(db);
    const plan = JSON.stringify(planIn(db));
    const wakes = JSON.stringify(wakesIn(db));
    const later = await runAt(db, { at: LATER, vendor: vendorOf({ headlines: [headlineOf()] }), model, ...over });
    expect(model.calls).toHaveLength(1);
    expect(later).toMatchObject({ outcomes: { [code]: 1 }, lostCalls: 1, paidSteps: 0, updatesWritten: 0, results: {} });
    expect(checkIn(db)).toMatchObject({ state: 'done', applied: false, notApplied: code, steps: { one: { state: 'settled', lost: true, costUnknown: true, ledger: 'ok' } } });
    const op = opIn(db, 'one');
    expect(op.chargeUsd).toBe(op.maxUsd);
    expect(ledgerIn(db).open).toEqual({});
    expect(JSON.stringify(planIn(db))).toBe(plan);
    expect(JSON.stringify(wakesIn(db))).toBe(wakes);
    expect(docsOf(db, 'ideaUpdates/')).toEqual([]);
    expect(docsOf(db, 'ideaEvents/')).toEqual([]);
    // and the run after that finds nothing of that night's to settle or pay again
    const after = JSON.stringify(db.everything());
    const again = await runAt(db, { at: LATER + FIVE_MIN, vendor: vendorOf({ headlines: [headlineOf()] }), model, ...over });
    expect(again).toMatchObject({ lostCalls: 0, paidSteps: 0 });
    expect(model.calls).toHaveLength(1);
    expect(JSON.stringify(db.everything())).toBe(after);
  });
});

describe('K. the money when a step half-happens (rule 6)', () => {
  it.each([
    ['answers that it failed', async () => ({ error: 'retrieval_timeout' }), 'search_failed'],
    // a search that throws did not answer either: one name for both
    ['throws', async () => { throw new Error('the search dropped'); }, 'search_failed'],
  ])('a search that %s: the model is not called to read nothing, the search is settled at its set-aside, and the result is a gap, never "no public cause found"', async (_label, search, failed) => {
    const db = moveOnly();
    const model = modelOf({});
    const out = await runAt(db, { model, search: { search } });
    expect(model.calls).toEqual([]);
    expect(out).toMatchObject({ outcomes: { applied: 1 }, results: { data_gap: 1 }, paidSteps: 0 });
    const check = checkIn(db);
    expect(check.steps.two).toMatchObject({ state: 'settled', close: 'settle', called: false, searched: true, costUnknown: true, costUsd: null, searchCostUsd: null, ledger: 'ok' });
    expect(check.record.paid.map((p) => [p.step, p.called, p.searched, p.failed, p.costUnknown])).toEqual([['two', false, true, failed, true]]);
    expect(check.record.gaps).toContainEqual(expect.objectContaining({ code: 'reading_not_finished', why: failed }));
    const op = opIn(db, 'two');
    expect(op).toMatchObject({ state: 'settled', searchesMade: 1, attemptsMade: 0 });
    expect(ledgerIn(db).open).toEqual({});
    // the result is the gap's: no "moved, and nothing was found" line is said for a search that never answered
    expect(check.result).toBe('data_gap');
    expect(check.reason).not.toMatch(/moved/);
    expect(updateIn(db).line.by).toBe('code');
  });

  it('step one paid and step two refused (the master switch thrown between them): the first is settled at what it reported, the second is never called, and the result is a gap', async () => {
    quietConsole(); // the ledger prints its own refusal line
    const db = checkDbOf();
    const model = modelOf({ one: { flagged: [1] }, before: async (step) => { if (step === 'one') db.put('playerSpendConfig/switch', { paidCalls: 'stopped' }); } });
    const out = await runAt(db, { vendor: vendorOf({ headlines: [headlineOf()] }), model });
    expect(model.calls.map((c) => c.step)).toEqual(['one']);
    expect(out).toMatchObject({ paidSteps: 1, outcomes: { applied: 1 }, results: { data_gap: 1 } });
    const check = checkIn(db);
    expect(check).toMatchObject({ reason: 'paused', steps: { one: { state: 'settled', close: 'settle', called: true, searched: false, costUsd: 0.008, costUnknown: false, ledger: 'ok' } } });
    expect(check.steps.two).toBe(undefined);
    expect(check.record.paid.map((p) => [p.step, p.called, p.refusedReservation])).toEqual([['one', true, null], ['two', false, 'paid_calls_stopped']]);
    expect(ledgerIn(db).open).toEqual({});
    expect(opsIn(db)).toHaveLength(1);
  });

  it('the player\'s open list is full: the reservation is refused, no call is made, and the gap says the budget is busy, not spent', async () => {
    quietConsole();
    const db = checkDbOf();
    // twenty reservations of the player's own still open elsewhere (the ledger's limit on its open list)
    const r = checkReservationOf({ step: 'one' });
    for (let i = 0; i < OPEN_MAX; i += 1) {
      const res = await db.runTransaction((tx) => reservePlayerSpend(tx, db, { uid: UID, opId: `another-${i}`, line: 'research_forms', purpose: 'form_step', sessionId: 'another-session', model: { ...r.model, maxInputTokens: 100, maxOutputTokens: 10, attempts: 1 }, searches: 0, nowIso: new Date(MORNING - 60_000 + i).toISOString() }));
      expect(res).toMatchObject({ ok: true });
    }
    const ledgerBefore = JSON.stringify(ledgerIn(db));
    const model = modelOf({});
    const out = await runAt(db, { vendor: vendorOf({ headlines: [headlineOf()] }), model });
    expect(model.calls).toEqual([]);
    expect(out).toMatchObject({ paidSteps: 0, outcomes: { applied: 1 }, results: { data_gap: 1 } });
    expect(checkIn(db)).toMatchObject({ result: 'data_gap', reason: 'budget_busy', steps: {} });
    expect(checkIn(db).record.paid.map((p) => [p.step, p.called, p.refusedReservation])).toEqual([['one', false, 'open_full']]);
    expect(JSON.stringify(ledgerIn(db))).toBe(ledgerBefore);
    // a refused reservation is not a failed reading: the headline has no count against it
    expect(checkIn(db).record.carry.unread).toEqual({});
  });

  it('a run that loses its claim while a paid call is out writes nothing of its own: the plan is untouched, and its reservation is the new holder\'s to close', async () => {
    const db = checkDbOf();
    const model = modelOf({ ...NOTHING, before: async () => { const doc = checkIn(db); db.put(`ideaChecks/${CHECK_ID}`, { ...doc, claim: { ...doc.claim, runId: 'another-run' } }); } });
    const out = await runAt(db, { vendor: vendorOf({ headlines: [headlineOf()] }), model });
    expect(out).toMatchObject({ outcomes: { claim_lost: 1 }, updatesWritten: 0, results: {} });
    expect(planIn(db).rev).toBe(1);
    expect(checkIn(db)).toMatchObject({ state: 'running', claim: { runId: 'another-run' }, steps: { one: { state: 'reserved' } } });
    expect(wakesIn(db).every((w) => w.state === 'open')).toBe(true);
    expect(docsOf(db, 'ideaUpdates/')).toEqual([]);
    expect(docsOf(db, 'ideaEvents/')).toEqual([]);
    expect(Object.keys(ledgerIn(db).open)).toEqual([opIn(db, 'one').opId]);
  });
});

describe('L. time: nothing waits without a limit, and no paid step is begun without time for it', () => {
  /** A vendor that never answers, and honours the signal it is handed (as the platform's own fetch does). */
  const hanging = () => {
    const asked = [];
    const fetchImpl = (url, opts) => new Promise((_resolve, reject) => {
      asked.push(new URL(url).pathname);
      const signal = opts?.signal;
      if (!signal) return; // no limit handed in: this request would wait for ever, and the row would time out
      if (signal.aborted) { reject(signal.reason); return; }
      signal.addEventListener('abort', () => reject(signal.reason), { once: true });
    });
    return { asked, fetchImpl };
  };
  /** A vendor whose answers come back with only `leftMs` of the run left. `t`: the row's clock. */
  const slowVendor = (t, leftMs, headlines = [headlineOf()]) => {
    const base = vendorOf({ headlines });
    return { asked: base.asked, fetchImpl: async (url, opts) => { const r = await base.fetchImpl(url, opts); t.ms = MORNING + RUN_BUDGET_MS - leftMs; return r; } };
  };

  it('a vendor that never answers is cut off at the reads\' limit, every request of the check: both readings failed, the check still finishes as a gap, and nothing is paid', async () => {
    const db = checkDbOf();
    const vendor = hanging();
    const model = modelOf({});
    const started = Date.now();
    const out = await runAt(db, { vendor, model, vendorTimeoutMs: 60 });
    expect(Date.now() - started).toBeLessThan(3_000);
    expect(vendor.asked.some((p) => p.endsWith('/calendar/earnings'))).toBe(true);
    expect(vendor.asked.some((p) => p.endsWith('/news'))).toBe(true);
    expect(model.calls).toEqual([]);
    expect(out).toMatchObject({ outcomes: { applied: 1 }, results: { data_gap: 1 }, paidSteps: 0 });
    expect(checkIn(db)).toMatchObject({ state: 'done', applied: true, earningsRead: { state: 'failed' }, newsRead: { state: 'failed' } });
    expect(ledgerIn(db)).toBe(undefined);
    expect(planIn(db)).toMatchObject({ rev: 2, lastCheck: { result: 'data_gap' } });
  });

  it('too little of the run left to begin a paid step: nothing is set aside, no call is made, and the headline stays unread with no failed reading against it', async () => {
    const db = checkDbOf();
    const t = { ms: MORNING };
    const model = modelOf({});
    const out = await runAt(db, { clock: () => t.ms, vendor: slowVendor(t, STEP_START_MIN_MS - 1), model });
    expect(model.calls).toEqual([]);
    expect(out).toMatchObject({ outcomes: { applied: 1 }, results: { data_gap: 1 }, paidSteps: 0 });
    expect(ledgerIn(db)).toBe(undefined);
    const check = checkIn(db);
    expect(check.steps).toEqual({});
    expect(paidOf(db)).toEqual([['one', false, 'out_of_time']]);
    expect(check.record.gaps).toContainEqual(expect.objectContaining({ code: 'reading_not_finished', why: 'out_of_time' }));
    // nothing was tried: no failed reading is counted, and the next read still reaches back for the headline
    expect(check.record.carry.unread).toEqual({});
    expect(check.record.carry.readFrom.news <= NIGHT).toBe(true);
    expect(check.record.carry.seen.news).toEqual([]);
  });

  it('with exactly the time a step needs, it is begun: the limit is a floor, not a wall', async () => {
    const db = checkDbOf();
    const t = { ms: MORNING };
    const model = modelOf(NOTHING);
    const out = await runAt(db, { clock: () => t.ms, vendor: slowVendor(t, STEP_START_MIN_MS), model });
    expect(model.calls).toHaveLength(1);
    expect(out).toMatchObject({ paidSteps: 1, results: { quiet: 1 } });
  });

  it('a step that searches needs the search\'s own limit more: with less, no search is made and nothing is set aside', async () => {
    const db = moveOnly();
    const t = { ms: MORNING };
    const model = modelOf({});
    const search = searchOf([]);
    // the move's own stored facts are read from the database, not the vendor: the earnings read moves the clock
    const out = await runAt(db, { clock: () => t.ms, vendor: slowVendor(t, STEP_START_MIN_MS + 1, []), model, search });
    expect(search.asked).toEqual([]);
    expect(model.calls).toEqual([]);
    expect(out).toMatchObject({ results: { data_gap: 1 }, paidSteps: 0 });
    expect(ledgerIn(db)).toBe(undefined);
    expect(paidOf(db)).toEqual([['two', false, 'out_of_time']]);
  });

  it('the search came back with too little of the run left for the model: no call is made, the search is settled at what it reported, and the result is a gap', async () => {
    const db = moveOnly();
    const t = { ms: MORNING };
    const asked = [];
    const search = { search: async (args) => { asked.push(args); t.ms = MORNING + RUN_BUDGET_MS - STEP_CALL_MIN_MS + 1; return { items: [], costDollars: 0.0071, elapsedMs: 3, readAt: new Date(MORNING).toISOString() }; } };
    const model = modelOf({});
    const out = await runAt(db, { clock: () => t.ms, model, search });
    expect(asked).toHaveLength(1);
    expect(model.calls).toEqual([]);
    expect(out).toMatchObject({ outcomes: { applied: 1 }, results: { data_gap: 1 }, paidSteps: 0 });
    expect(checkIn(db).steps.two).toMatchObject({ state: 'settled', close: 'settle', called: false, searched: true, costUnknown: false, costUsd: null, searchCostUsd: 0.0071, ledger: 'ok' });
    expect(opIn(db, 'two').searchChargeUsd).toBeCloseTo(0.0071, 9);
    expect(opIn(db, 'two')).toMatchObject({ state: 'settled', attemptsMade: 0, searchesMade: 1 });
    expect(ledgerIn(db).open).toEqual({});
    expect(paidOf(db)).toEqual([['two', false, 'out_of_time']]);
  });

  it('a model turn is given what is left of the run, and never more than its own limit', async () => {
    for (const [leftMs, want] of [[RUN_BUDGET_MS, STEP_TIMEOUT_MS], [20_000, 20_000], [STEP_START_MIN_MS, STEP_START_MIN_MS]]) {
      const db = checkDbOf();
      const t = { ms: MORNING };
      const model = modelOf(NOTHING);
      const seen = [];
      const turn = (args) => { seen.push({ left: args.deadlineAt - t.ms, signal: args.signal instanceof AbortSignal }); return model.turn(args); };
      await runAt(db, { clock: () => t.ms, vendor: slowVendor(t, leftMs), model: { turn } });
      expect(seen, `with ${leftMs} ms left`).toEqual([{ left: want, signal: true }]);
    }
  });
});

describe('M. what stops a check before it claims, and what changes under it', () => {
  it('a last check whose record cannot be read stops the plan\'s next check before anything is claimed or paid, and the wakes stay open', async () => {
    const db = checkDbOf(seedOf({ through: NEXT_NIGHT }));
    await runAt(db);
    expect(planIn(db).lastCheck).toMatchObject({ night: NIGHT, checkId: CHECK_ID });
    // a quiet check's next date is days away: the next night's wake is an unusual move's
    wakeFor(db, NEXT_NIGHT, moveFactOf({ night: NEXT_NIGHT }));
    expect(wakesIn(db).filter((w) => w.state === 'open').map((w) => [w.reason, w.opened.night])).toEqual([['unusual_move', NEXT_NIGHT]]);
    // what that check left for the next one is not there to read
    db.put(`ideaChecks/${CHECK_ID}`, { ...checkIn(db), record: { ...checkIn(db).record, carry: null } });
    const before = JSON.stringify(db.everything());
    const model = modelOf({});
    const vendor = vendorOf({ headlines: [headlineOf({ day: NEXT_NIGHT })] });
    const out = await runAt(db, { at: NEXT_MORNING, vendor, model });
    expect(out).toMatchObject({ night: NEXT_NIGHT, started: 1, outcomes: { last_check_unreadable: 1 }, paidSteps: 0, updatesWritten: 0 });
    expect(model.calls).toEqual([]);
    expect(vendor.asked).toEqual({ earnings: [], news: [], other: [] });
    expect(JSON.stringify(db.everything())).toBe(before);
  });

  it.each([
    ['one of its two wakes', 1],
    ['every wake it was answering', 2],
  ])('%s withdrawn while the check runs: the wake is left as it is; the check answers the rest, and with none left it is closed as not applied with its money settled', async (_label, n) => {
    const plan = planOfNight();
    const db = checkDbOf(seedOf({ plan, more: { ...factDocs(moveFactOf()) } }));
    // the night's own check-date wake, and a move wake beside it
    const have = Object.fromEntries(Object.entries(db.everything()).filter(([k]) => k.startsWith('ideaWakes/') || k.startsWith('ideaWakeNights/')));
    for (const [path, doc] of Object.entries(wakesAfter(plan, [{ night: NIGHT, move: moveFactOf() }], have))) if (!Object.hasOwn(have, path)) db.put(path, doc);
    expect(wakesIn(db).map((w) => w.reason).sort()).toEqual(['check_date', 'unusual_move']);
    const gone = wakesIn(db).slice(0, n).map((w) => w.wakeId);
    const model = modelOf({
      ...NOTHING,
      before: async () => { for (const w of wakesIn(db).filter((x) => gone.includes(x.wakeId))) db.put(`ideaWakes/${w.wakeId}`, { ...w, state: 'withdrawn', withdrawn: { at: new Date(MORNING).toISOString(), why: 'plan_ended' } }); },
    });
    const out = await runAt(db, { vendor: vendorOf({ headlines: [headlineOf()] }), model, search: searchOf([]) });
    expect(model.calls).toHaveLength(1);
    expect(ledgerIn(db).open).toEqual({});
    expect(checkIn(db).steps.one).toMatchObject({ state: 'settled', called: true, ledger: 'ok' });
    for (const id of gone) expect(db.peek(`ideaWakes/${id}`).state).toBe('withdrawn');
    expect([...checkIn(db).wakesRefused].sort()).toEqual([...gone].sort());
    if (n === 1) {
      expect(out).toMatchObject({ outcomes: { applied: 1 }, updatesWritten: 1 });
      expect(checkIn(db)).toMatchObject({ state: 'done', applied: true });
      expect(wakesIn(db).filter((w) => !gone.includes(w.wakeId)).map((w) => [w.state, w.closed.checkId])).toEqual([['closed', CHECK_ID]]);
      expect(planIn(db).rev).toBe(2);
    } else {
      expect(out).toMatchObject({ outcomes: { not_applied: 1 }, notApplied: { no_wakes_left: 1 }, updatesWritten: 0 });
      expect(checkIn(db)).toMatchObject({ state: 'done', applied: false, notApplied: 'no_wakes_left' });
      expect(planIn(db).rev).toBe(1);
      expect(docsOf(db, 'ideaUpdates/')).toEqual([]);
    }
  });

  it('a woken plan no run reached is checked the next morning, once: one check answers the wake, one reading is paid, and nothing is paid again after', async () => {
    const db = checkDbOf(seedOf({ through: NEXT_NIGHT, more: { [`ideaWakeNights/${NEXT_NIGHT}`]: { schema: 'fantasytrades.planWakeNight/1', night: NEXT_NIGHT, state: 'complete', ruleVersion: 'plan-wake/2' } } }));
    const model = modelOf(NOTHING);
    const vendor = () => vendorOf({ headlines: [headlineOf()] });
    // the morning's last run had no room left to start it
    const late = MORNING + RUN_BUDGET_MS - CHECK_START_RESERVE_MS + 1;
    const missed = await runPlanChecks({ db, now: () => late, handlerStartMs: MORNING, runId: 'the-last-run', admissionOf: () => 'invited', apiKey: KEY, fetchImpl: vendor().fetchImpl, turn: model.turn, search: null, log: { log() {}, error() {}, warn() {} } });
    expect(missed).toMatchObject({ ok: true, night: NIGHT, woken: 1, started: 0, notReached: 1 });
    expect(docsOf(db, 'ideaChecks/')).toEqual([]);
    expect(wakesIn(db).every((w) => w.state === 'open')).toBe(true);
    // the next morning: the wake is still open, and is answered by that morning's check
    const next = await runAt(db, { at: NEXT_MORNING, vendor: vendor(), model });
    expect(next).toMatchObject({ night: NEXT_NIGHT, woken: 1, started: 1, notReached: 0, outcomes: { applied: 1 }, paidSteps: 1 });
    expect(docsOf(db, 'ideaChecks/').map((c) => [c.night, c.state, c.applied])).toEqual([[NEXT_NIGHT, 'done', true]]);
    expect(wakesIn(db).map((w) => [w.opened.night, w.state, w.closed.night])).toEqual([[NIGHT, 'closed', NEXT_NIGHT]]);
    expect(model.calls).toHaveLength(1);
    expect(opsIn(db)).toHaveLength(1);
    const again = await runAt(db, { at: NEXT_MORNING + FIVE_MIN, vendor: vendor(), model });
    expect(again).toMatchObject({ woken: 0, started: 0, paidSteps: 0 });
    expect(model.calls).toHaveLength(1);
    expect(opsIn(db)).toHaveLength(1);
  });
});

describe('M2. a wake made after its night\'s check ran, when that check\'s record is not there to close it under', () => {
  it('the wake is left open and counted by the run (lateWakesLeftOpen): nothing is paid, nothing is written, and every later run says it again', async () => {
    const db = checkDbOf();
    await runAt(db);
    // the wake job's later run makes a move wake for the night already checked
    wakeFor(db, NIGHT, moveFactOf());
    const late = wakesIn(db).find((w) => w.reason === 'unusual_move');
    expect(late).toMatchObject({ state: 'open', opened: { night: NIGHT } });
    // the plan names a last check whose document is not in the store (this should never happen)
    db.put(`ideaPlans/${PLAN_ID}`, { ...planIn(db), lastCheck: { ...planIn(db).lastCheck, checkId: 'check-not-there' } });
    const before = JSON.stringify(db.everything());
    const model = modelOf({});
    const search = searchOf([]);
    const vendor = vendorOf({});
    for (const at of [MORNING + FIVE_MIN, MORNING + 2 * FIVE_MIN]) {
      const out = await runAt(db, { at, model, search, vendor });
      expect(out).toMatchObject({ woken: 1, started: 1, lateWakesClosed: 0, lateMoveWakesClosed: 0, lateWakesLeftOpen: 1, paidSteps: 0, updatesWritten: 0, outcomes: { night_already_checked: 1 } });
    }
    expect(model.calls).toEqual([]);
    expect(search.asked).toEqual([]);
    expect(vendor.asked).toEqual({ earnings: [], news: [], other: [] });
    expect(JSON.stringify(db.everything())).toBe(before);
    expect(db.peek(`ideaWakes/${late.wakeId}`)).toMatchObject({ state: 'open' });
  });

  it('planted: with that check\'s record in the store the same wake is closed under it, and nothing is left open', async () => {
    const db = checkDbOf();
    await runAt(db);
    wakeFor(db, NIGHT, moveFactOf());
    const late = wakesIn(db).find((w) => w.reason === 'unusual_move');
    const out = await runAt(db, { at: MORNING + FIVE_MIN });
    expect(out).toMatchObject({ lateWakesClosed: 1, lateMoveWakesClosed: 1, lateWakesLeftOpen: 0 });
    expect(db.peek(`ideaWakes/${late.wakeId}`)).toMatchObject({ state: 'closed', closed: { checkId: CHECK_ID } });
  });
});

describe('N. what the model is shown, and what the next read reaches back to', () => {
  it('the passages the one search returned for a page are in the request the model reads: a quote from them is checked against the text it was shown, and passes', async () => {
    const db = moveOnly();
    const passage = 'Deere shares rose after dealers reported the strongest order book in three years.';
    const page = { url: 'https://www.reuters.com/markets/deere-order-book', title: 'Deere order book grows', host: 'www.reuters.com', publishedDate: NIGHT, highlights: [passage] };
    const model = modelOf({ two: (args) => {
      const n = Number(/(\d+)\. [^\n]*Deere order book grows/.exec(args.user)?.[1]);
      return { verdict: 'read_through', item: n, quote: 'dealers reported the strongest order book in three years', line: 'Dealers reported the strongest order book in three years.' };
    } });
    const out = await runAt(db, { model, search: searchOf([page]) });
    expect(model.calls).toHaveLength(1);
    expect(model.calls[0].user).toContain(passage);
    expect(out).toMatchObject({ outcomes: { applied: 1 }, paidSteps: 1 });
    const [step] = checkIn(db).record.paid;
    expect(step).toMatchObject({ step: 'two', called: true, ok: true, verdict: 'read_through', refusedClaim: null, quote: 'dealers reported the strongest order book in three years' });
    expect(step.itemId).toMatch(/^found:/);
    expect(step.found.map((f) => f.url)).toEqual([page.url]);
  });

  it('a first check whose news read failed reads from the plan\'s start again at the next check, not from the first check\'s night', async () => {
    quietConsole();
    const db = checkDbOf(seedOf({ through: NEXT_NIGHT }));
    const down = vendorOf({ newsStatus: 500 });
    expect(await runAt(db, { vendor: down })).toMatchObject({ results: { data_gap: 1 } });
    const start = down.asked.news[0].from;
    expect(start < NIGHT).toBe(true);
    expect(checkIn(db)).toMatchObject({ newsRead: { state: 'failed' } });
    expect(checkIn(db).record.carry.readFrom.news).toBe(start);
    // the next check: a headline from before the first check's night, which that check never saw
    wakeFor(db, NEXT_NIGHT);
    const old = headlineOf({ n: 3, day: '2026-12-15' });
    const up = vendorOf({ headlines: [old] });
    const model = modelOf(READS_THROUGH);
    expect(await runAt(db, { at: NEXT_MORNING, vendor: up, model })).toMatchObject({ night: NEXT_NIGHT, results: { read_through: 1 } });
    expect([...new Set(up.asked.news.map((a) => a.from))]).toEqual([start]);
    expect(model.calls[0].user).toContain(old.title);
    expect(updateIn(db, NEXT_NIGHT).items.map((i) => [i.kind, i.publishedDate])).toEqual([['headline', '2026-12-15']]);
  });
});

describe('K2. the one search does not answer while a headline\'s own article is in hand: the article is still read (the fresh reader\'s JF-1)', () => {
  // two new headlines: the first carries its article, the second a title only, so the one search is asked for the second
  const WITH_TEXT = headlineOf({ n: 1 });
  const TITLE_ONLY = headlineOf({ n: 2, text: '' });
  const night = () => checkDbOf();
  const vendor = () => vendorOf({ headlines: [WITH_TEXT, TITLE_ONLY] });
  const NONE = { verdict: 'none', item: null, quote: null, line: null };
  const idOf = (check, headline) => check.record.inputs.news.items.find((i) => i.title === headline.title).id;
  const failing = { search: async () => ({ error: 'retrieval_timeout' }) };

  it.each([
    ['answers that it failed', async () => ({ error: 'retrieval_timeout' })],
    ['throws', async () => { throw new Error('the search dropped'); }],
  ])('a search that %s: the model is still called on the article in hand; that headline is read, the other has one failed reading; the search is settled at its set-aside and the result is a gap by name', async (_label, search) => {
    const db = night();
    const model = modelOf({ one: { flagged: [1, 2] }, two: NONE });
    const out = await runAt(db, { vendor: vendor(), model, search: { search } });
    expect(model.calls.map((c) => c.step)).toEqual(['one', 'two']);
    expect(out).toMatchObject({ outcomes: { applied: 1 }, results: { data_gap: 1 }, paidSteps: 2 });
    const check = checkIn(db);
    const [read, waiting] = [idOf(check, WITH_TEXT), idOf(check, TITLE_ONLY)];
    // the article was in the request, and nothing a search found was
    expect(model.calls[1].user).toContain('orders for large farm equipment rose again this quarter');
    expect(check.record.paid.map((p) => [p.step, p.called, p.searched, p.searchFailed ?? null, p.searchFor ?? null, p.failed])).toEqual([['one', true, undefined, null, null, null], ['two', true, true, true, waiting, null]]);
    expect(check.record.gaps.filter((g) => g.code === 'reading_not_finished')).toEqual([expect.objectContaining({ why: 'search_failed' })]);
    expect(check.record.carry.unread).toEqual({ [waiting]: { failed: 1, why: 'search_failed' } });
    expect(check.record.carry.seen.news).toEqual([read]);
    expect(check.record.carry.newsWaiting).toBe(1);
    // the money: the turn at what it reported, the search at its set-aside (its cost is not known)
    expect(check.steps.two).toMatchObject({ state: 'settled', close: 'settle', called: true, searched: true, costUsd: 0.02, searchCostUsd: null, costUnknown: true, ledger: 'ok' });
    expect(opIn(db, 'two')).toMatchObject({ state: 'settled', searchesMade: 1, attemptsMade: 1 });
    expect(ledgerIn(db).open).toEqual({});
    expect(updateIn(db).line.by).toBe('code');
  });

  it('something in the article that may go against the reason: the plan is strained on that headline; the failed search is still on the record, and its headline still waits', async () => {
    const db = night();
    const model = modelOf({ one: { flagged: [1, 2] }, two: ({ user }) => ({ verdict: 'strained', item: Number(/(\d+)\. \[headline\] [^\n]*part 1 \(/.exec(user)[1]), quote: 'orders for large farm equipment rose again this quarter', line: 'Deere said orders for large farm equipment rose again.' }) });
    const out = await runAt(db, { vendor: vendor(), model, search: failing });
    expect(out).toMatchObject({ outcomes: { applied: 1 }, results: { strained: 1 }, paidSteps: 2 });
    const check = checkIn(db);
    expect(check.record.items.map((i) => i.id)).toEqual([idOf(check, WITH_TEXT)]);
    expect(check.record.gaps.filter((g) => g.code === 'reading_not_finished')).toEqual([expect.objectContaining({ why: 'search_failed' })]);
    expect(check.record.carry.unread).toEqual({ [idOf(check, TITLE_ONLY)]: { failed: 1, why: 'search_failed' } });
    expect(planIn(db).health.state).toBe('strained');
  });

  it('two headlines with a title only stand ahead of the one with its article: after the failed search the step reads all three (the second fresh reader\'s JG-1)', async () => {
    const at = (h, hour) => ({ ...h, date: `${NIGHT}T${hour}:30:00+00:00` });
    const db = night();
    const model = modelOf({ one: { flagged: [1, 2, 3] }, two: NONE });
    const headlines = [at(headlineOf({ n: 3, text: '' }), 17), at(headlineOf({ n: 2, text: '' }), 16), at(WITH_TEXT, 15)];
    const out = await runAt(db, { vendor: vendorOf({ headlines }), model, search: failing });
    expect(model.calls.map((c) => c.step)).toEqual(['one', 'two']);
    expect(model.calls[1].user).toContain('orders for large farm equipment rose again this quarter');
    expect(out).toMatchObject({ outcomes: { applied: 1 }, results: { data_gap: 1 }, paidSteps: 2 });
    const check = checkIn(db);
    const two = check.record.paid[1];
    expect(two.handed.map((h) => h.kind)).toEqual(['headline', 'headline', 'headline']);
    // the article and the second title are read; the newest title, which the search was for, has its one failed reading
    expect(check.record.carry.seen.news).toHaveLength(2);
    expect(check.record.carry.seen.news).toContain(idOf(check, WITH_TEXT));
    expect(check.record.carry.unread).toEqual({ [two.searchFor]: { failed: 1, why: 'search_failed' } });
    expect(two.searchFor).toBe(two.handed[0].id);
  });

  it.each([
    ['fails', { fail: 'model_error_529' }, 'model_error_529'],
    ['throws', () => { throw new Error('the turn dropped'); }, 'step_threw'],
  ])('the search did not answer and the turn then %s: both headlines wait with one failed reading each, the record says the search failed, and the money is closed once', async (_label, two, reason) => {
    const db = night();
    const model = modelOf({ one: { flagged: [1, 2] }, two });
    const out = await runAt(db, { vendor: vendor(), model, search: failing });
    expect(model.calls.map((c) => c.step)).toEqual(['one', 'two']);
    expect(out).toMatchObject({ outcomes: { applied: 1 }, results: { data_gap: 1 } });
    const check = checkIn(db);
    const paid = check.record.paid[1];
    // never "a search that found nothing": the record says it was made and that it failed
    expect([paid.step, paid.called, paid.searched, paid.searchFailed, paid.failed, paid.found]).toEqual(['two', true, true, true, reason, []]);
    expect(Object.values(check.record.carry.unread).map((u) => u.failed)).toEqual([1, 1]);
    expect(check.record.carry.seen.news).toEqual([]);
    expect(check.steps.two).toMatchObject({ state: 'settled', close: 'settle', called: true, searched: true, searchCostUsd: null, costUnknown: true, ledger: 'ok' });
    expect(opIn(db, 'two')).toMatchObject({ state: 'settled', searchesMade: 1 });
    expect(ledgerIn(db).open).toEqual({});
    expect(updateIn(db).line.by).toBe('code');
  });

  it('the search did not answer and came back with too little of the run left for the model: no call is made, nothing is counted as read or as failed, and the record still says the search failed', async () => {
    const db = night();
    const t = { ms: MORNING };
    const model = modelOf({ one: { flagged: [1, 2] }, two: NONE });
    const search = { search: async () => { t.ms = MORNING + RUN_BUDGET_MS - STEP_CALL_MIN_MS + 1; return { error: 'retrieval_timeout' }; } };
    const out = await runAt(db, { clock: () => t.ms, vendor: vendor(), model, search });
    expect(model.calls.map((c) => c.step)).toEqual(['one']);
    expect(out).toMatchObject({ outcomes: { applied: 1 }, results: { data_gap: 1 }, paidSteps: 1 });
    const check = checkIn(db);
    const paid = check.record.paid[1];
    expect([paid.step, paid.called, paid.searched, paid.searchFailed, paid.failed]).toEqual(['two', false, true, true, 'out_of_time']);
    // a step not begun for lack of time is no failed reading: both headlines wait, and are handed in again
    expect([check.record.carry.seen.news, check.record.carry.unread, check.record.carry.newsWaiting]).toEqual([[], {}, 2]);
    expect(check.steps.two).toMatchObject({ state: 'settled', close: 'settle', called: false, searched: true, searchCostUsd: null, costUnknown: true, ledger: 'ok' });
    expect(ledgerIn(db).open).toEqual({});
  });

  it('planted: with no article in hand (both headlines a title only) the model is not called to read nothing, as before', async () => {
    const db = night();
    const model = modelOf({ one: { flagged: [1, 2] }, two: NONE });
    const out = await runAt(db, { vendor: vendorOf({ headlines: [headlineOf({ n: 1, text: '' }), TITLE_ONLY] }), model, search: failing });
    expect(model.calls.map((c) => c.step)).toEqual(['one']);
    expect(out).toMatchObject({ outcomes: { applied: 1 }, results: { data_gap: 1 }, paidSteps: 1 });
    const check = checkIn(db);
    expect(check.record.paid.map((p) => [p.step, p.called, p.searched, p.searchFailed ?? null, p.failed])).toEqual([['one', true, undefined, null, null], ['two', false, true, true, 'search_failed']]);
    // both were to be read by the step that made no call: each has one failed reading
    expect(Object.values(check.record.carry.unread)).toEqual([{ failed: 1, why: 'search_failed' }, { failed: 1, why: 'search_failed' }]);
  });

  it('planted: the same night with a search that answers and finds nothing is a finished reading of both: quiet, nothing waits', async () => {
    const db = night();
    const model = modelOf({ one: { flagged: [1, 2] }, two: NONE });
    const out = await runAt(db, { vendor: vendor(), model, search: searchOf([]) });
    expect(out).toMatchObject({ outcomes: { applied: 1 }, results: { quiet: 1 }, paidSteps: 2 });
    const check = checkIn(db);
    expect([check.record.carry.unread, check.record.carry.newsWaiting, check.record.carry.seen.news.length]).toEqual([{}, 0, 2]);
    expect(check.record.paid[1]).toMatchObject({ searched: true, searchFailed: false });
  });
});

describe('J2. an APPLIED finish whose commit landed with its answer lost: the function runs again and writes nothing twice (rule 5; the review\'s JT-5)', () => {
  /** The database saves the finish and loses its answer: the SDK then runs the same function again (store.js header). */
  const losingTheFinishAnswer = (db) => {
    const real = db.runTransaction.bind(db);
    const seen = { reruns: 0, afterFirst: null, second: null };
    db.runTransaction = async (fn) => {
      const out = await real(fn);
      if (out?.applied !== true || out.again === true) return out;
      seen.reruns += 1;
      seen.afterFirst = JSON.stringify(db.everything());
      seen.second = await real(fn);
      return seen.second;
    };
    return seen;
  };

  it('a paid check that read through: one update, one `check_ran`, the plan moved once, the money settled once, and the run counts it applied', async () => {
    const db = checkDbOf();
    const seen = losingTheFinishAnswer(db);
    const model = modelOf(READS_THROUGH);
    const out = await runAt(db, { vendor: vendorOf({ headlines: [headlineOf()] }), model });
    expect(seen.reruns).toBe(1);
    // the second run of the function met its own finished document and wrote nothing
    expect(seen.second).toMatchObject({ ok: true, applied: true, again: true, updateWritten: true, planEnded: false });
    expect(JSON.stringify(db.everything())).toBe(seen.afterFirst);
    expect(out).toMatchObject({ outcomes: { applied: 1 }, results: { read_through: 1 }, paidSteps: 2, updatesWritten: 1 });
    expect(model.calls.map((c) => c.step)).toEqual(['one', 'two']);
    expect(docsOf(db, 'ideaUpdates/')).toHaveLength(1);
    expect(docsOf(db, 'ideaEvents/').map((e) => e.kind).sort()).toEqual(['check_ran', 'known_entry_added']);
    expect(checkIn(db)).toMatchObject({ state: 'done', applied: true, result: 'read_through' });
    expect(ledgerIn(db).open).toEqual({});
    expect(opsIn(db).map((op) => op.state)).toEqual(['settled', 'settled']);
    // and the next run finds the night finished: nothing is paid or written again
    const after = JSON.stringify(db.everything());
    const again = await runAt(db, { at: MORNING + FIVE_MIN, vendor: vendorOf({ headlines: [headlineOf()] }), model });
    expect(again).toMatchObject({ paidSteps: 0, updatesWritten: 0 });
    expect(model.calls).toHaveLength(2);
    expect(JSON.stringify(db.everything())).toBe(after);
  });

  it('planted: the same night with no answer lost writes the same documents (the lost answer changed nothing stored)', async () => {
    const lost = checkDbOf();
    losingTheFinishAnswer(lost);
    await runAt(lost, { vendor: vendorOf({ headlines: [headlineOf()] }), model: modelOf(READS_THROUGH) });
    const whole = checkDbOf();
    await runAt(whole, { vendor: vendorOf({ headlines: [headlineOf()] }), model: modelOf(READS_THROUGH) });
    expect(JSON.stringify(lost.everything())).toBe(JSON.stringify(whole.everything()));
  });
});
