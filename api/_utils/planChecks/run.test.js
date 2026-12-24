// api/_utils/planChecks/run.test.js
//
// THE NIGHTLY JOB OF THE CHECK, END TO END (beta task 3.2, session 2; the build prompt's tests 3.5 and the go of 23 Dec
// 2026). The run, the readings, the pure check, the store, the wake store's close, the event log and the player's ledger
// are all the real modules, on the wake store's in-memory database. The vendor, the model and the search are doubles
// that count every request (__fixtures__/checkNight.js): no request leaves this file and nothing is paid.
//
//   A  one woken plan, one check: every write in ONE transaction; the plan after a check; the fact sheet stored whole
//   B  money: no paid step without a reservation; a reservation always settled or released, a crash between included
//   C  one plan and one night, one paid check at most: two overlapping runs pay once; a check run twice writes once
//   D  only code ends a plan
//   E  nothing the model wrote that failed a check is stored or logged
//   F  the wakes: the move of record, two move nights, a wake made after its night's check
//   G  what one run can finish; a plan not reached; a check that throws
//   H  the plan read again: not admitted, stopped, changed
//   I  the news read reaches back for a thing that waits

import { describe, it, expect, vi, afterEach } from 'vitest';
import { checkOne, CHECKS_AT_ONCE, CHECK_START_RESERVE_MS, RUN_BUDGET_MS } from './run.js';
import { nextCheckAfterCheck } from '../planWakes/intervals.js';
import { priceDocs } from '../factSheet/__fixtures__/stored.js';
import { ledgerWith, lineLimit, reserveLimit } from '../playerSpend/__fixtures__/spendFixtures.js';
import { CLAIM_STALE_MS, checkIdOf, checkOpIdOf, updateIdOf } from './model.js';
import {
  NIGHT, NIGHT_CLOSE, MORNING, NEXT_NIGHT, NEXT_MORNING, UID, PLAN_ID, KEY, PRICE_WRONG_IF,
  planOfNight, seedOf, checkDbOf, headlineOf, vendorOf, modelOf, searchOf, runAt, wakesAfter, moveFactOf, factDocs,
} from './__fixtures__/checkNight.js';

afterEach(() => { vi.restoreAllMocks(); });

const FIVE_MIN = 300_000;
const CHECK_ID = checkIdOf({ planId: PLAN_ID, night: NIGHT });
const docsOf = (db, prefix) => Object.entries(db.everything()).filter(([k]) => k.startsWith(prefix)).map(([, v]) => v);
const planIn = (db, planId = PLAN_ID) => db.peek(`ideaPlans/${planId}`);
const checkIn = (db, night = NIGHT, planId = PLAN_ID) => db.peek(`ideaChecks/${checkIdOf({ planId, night })}`);
const updateIn = (db, night = NIGHT, planId = PLAN_ID) => db.peek(`ideaUpdates/${updateIdOf(checkIdOf({ planId, night }))}`);
const ledgerIn = (db, uid = UID) => db.peek(`playerSpend/${uid}`);
const opIn = (db, step, { night = NIGHT, uid = UID, planId = PLAN_ID } = {}) => db.peek(`playerSpend/${uid}/ops/${checkOpIdOf({ checkId: checkIdOf({ planId, night }), step })}`);
const wakesIn = (db) => docsOf(db, 'ideaWakes/');
const writesOf = (commit) => commit.map((w) => `${w.op} ${w.path.split('/')[0]}`).sort();
/** The model's two answers for one headline it reads through. */
const READS_THROUGH = { one: { flagged: [1] }, two: { verdict: 'read_through', item: 1, quote: 'orders for large farm equipment rose again this quarter', line: 'Deere said orders for large farm equipment rose again.' } };
const NOTHING = { one: { flagged: [] } };
/** The console, watched: every line any module printed. */
function watchConsole() {
  const spies = ['log', 'info', 'warn', 'error', 'debug'].map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
  return () => spies.flatMap((s) => s.mock.calls).map((c) => c.map(String).join(' '));
}

describe('A. one woken plan, one check', () => {
  it('a quiet first check: the wake\'s close, the plan, the event entry, the record and the update are written in ONE transaction', async () => {
    const db = checkDbOf();
    const before = db.log.commits.length;
    const vendor = vendorOf();
    const out = await runAt(db, { vendor });
    expect(out).toMatchObject({ ok: true, night: NIGHT, nightState: 'complete', woken: 1, started: 1, notReached: 0, paidSteps: 0, outcomes: { applied: 1 }, results: { quiet: 1 }, updatesWritten: 1, plansEnded: 0 });
    const commits = db.log.commits.slice(before);
    // the claim, then the one transaction: nothing else is ever written for a check that paid nothing
    expect(commits.map(writesOf)).toEqual([['create ideaChecks'], ['create ideaEvents', 'create ideaUpdates', 'set ideaChecks', 'update ideaPlans', 'update ideaWakes']]);
    const [wake] = wakesIn(db);
    expect(wake).toMatchObject({ state: 'closed', closed: { night: NIGHT, checkId: CHECK_ID, at: new Date(MORNING).toISOString() } });
    const [event] = docsOf(db, 'ideaEvents/');
    expect(event).toMatchObject({ kind: 'check_ran', by: 'monitor', userId: UID, sessionId: PLAN_ID, stepId: CHECK_ID, summary: 'A check ran.', detail: { woke: 'check_date', outcome: 'quiet', checkId: CHECK_ID } });
    expect(updateIn(db)).toMatchObject({ updateId: updateIdOf(CHECK_ID), checkId: CHECK_ID, planId: PLAN_ID, userId: UID, night: NIGHT, result: 'quiet', line: { by: 'code', code: 'quiet_first' } });
    // nothing was paid: the player's ledger was never touched, and the vendor was asked once for each read
    expect(ledgerIn(db)).toBe(undefined);
    expect(vendor.asked).toEqual({ earnings: [{ symbols: ['DE'], from: '2026-12-11', to: '2027-01-12' }], news: [{ symbol: 'DE.US', from: '2026-12-11', limit: '50' }], other: [] });
  });

  it('the plan after a check: its health, its revision, its next check date moved by nextCheckAfterCheck, the night it was set for', async () => {
    const db = checkDbOf();
    const made = planIn(db);
    await runAt(db);
    const plan = planIn(db);
    expect(plan.rev).toBe(made.rev + 1);
    expect(plan.status).toBe('following');
    expect(plan.health).toEqual({ state: 'holding', at: NIGHT_CLOSE, reason: 'nothing_new', strainedChecks: 0, calmChecks: 0 });
    expect(plan.lastCheck).toEqual({ night: NIGHT, checkId: CHECK_ID, at: new Date(MORNING).toISOString(), result: 'quiet' });
    const next = nextCheckAfterCheck({ night: NIGHT, option: made.choice.option, healthState: 'holding', symbols: ['DE'], earnings: { bySymbol: { DE: { state: 'read', reports: [] } } } });
    expect(next.ok && next.date > NIGHT).toBe(true);
    expect(plan.nextCheck).toEqual({ date: next.date, rule: next.rule, what: made.nextCheck.what, earningsSymbol: next.earningsSymbol ?? null, setOn: NIGHT });
    const check = checkIn(db);
    expect(check).toMatchObject({ state: 'done', applied: true, result: 'quiet', planRevAfter: made.rev + 1, nextCheckDate: next.date, nextCheckMoved: true, planEnded: false, wakesClosed: [wakesIn(db)[0].wakeId] });
    // what the next check reads is on the record
    expect(check.record.carry).toMatchObject({ night: NIGHT, checkId: CHECK_ID, readFrom: { news: NIGHT, earnings: NIGHT } });
  });

  it('the check\'s record stores the WHOLE fact sheet it acted on; the two setup slots stay empty', async () => {
    const db = checkDbOf();
    await runAt(db);
    const { sheet } = checkIn(db);
    expect(sheet.ok).toBe(true);
    expect(sheet.sheet).toMatchObject({ version: 'fact-sheet/2', symbol: 'DE', night: NIGHT });
    expect(Object.keys(sheet.sheet).sort()).toEqual(['night', 'plan', 'read', 'stock', 'symbol', 'version']);
    // the whole sheet: the plan's part and the stock's, with what was read
    expect(sheet.sheet.plan.check).toBeTypeOf('object');
    expect(Object.keys(sheet.sheet.stock).length).toBeGreaterThan(3);
    // the check does not call the archetype's read: both slots are as the sheet's builder leaves them with nothing handed in
    expect(sheet.sheet.stock.later.setupRead).toEqual({ value: null, why: 'not_built_yet' });
    expect(sheet.sheet.stock.later.setupLevels).toEqual({ value: null, why: 'not_built_yet' });
  });

  it('the plan\'s symbols are the wake\'s own stored list, and the run answers counts and codes only', async () => {
    const db = checkDbOf();
    const out = await runAt(db, { vendor: vendorOf({ headlines: [headlineOf()] }), model: modelOf(READS_THROUGH) });
    expect(checkIn(db).counted).toEqual({ from: 'wake', symbols: 1 });
    const said = JSON.stringify(out);
    for (const never of [UID, PLAN_ID, '"DE"', 'Deere', CHECK_ID, KEY, updateIn(db).line.text]) expect(said).not.toContain(never);
    expect(Object.keys(out).sort()).toEqual(['behindUnfinished', 'elapsedMs', 'lateMoveWakesClosed', 'lateWakesClosed', 'lateWakesLeftOpen', 'lostCalls', 'night', 'nightState', 'notApplied', 'notReached', 'ok', 'outcomes', 'paidSteps', 'plansEnded', 'results', 'runningElsewhere', 'started', 'unfinished', 'unfinishedTaken', 'updatesWritten', 'wakesUnreadable', 'woken']);
  });
});

describe('B. money is set aside before it is spent (rule 6)', () => {
  it('no paid step without a reservation: at each model call its reservation is open on the monitoring line; after the check both are settled at what the calls reported', async () => {
    const db = checkDbOf();
    const seen = [];
    const model = modelOf({ ...READS_THROUGH, before: async (step) => { seen.push({ step, op: opIn(db, step), onCheck: checkIn(db).steps[step], open: Object.keys(ledgerIn(db).open) }); } });
    const out = await runAt(db, { vendor: vendorOf({ headlines: [headlineOf()] }), model });
    expect(out).toMatchObject({ paidSteps: 2, results: { read_through: 1 } });
    expect(model.calls.map((c) => c.step)).toEqual(['one', 'two']);
    for (const s of seen) {
      expect(s.op).toMatchObject({ state: 'reserved', line: 'monitoring', purpose: `check_step_${s.step}`, uid: UID, sessionId: PLAN_ID });
      expect(s.onCheck).toMatchObject({ state: 'reserved', opId: s.op.opId });
      expect(s.open).toEqual([s.op.opId]); // one open reservation at a time: the first is closed before the second is set aside
    }
    // after: nothing left open, each operation settled at one known attempt (not at its maximum)
    const ledger = ledgerIn(db);
    expect(ledger.open).toEqual({});
    expect(ledger.current.reservedUsd).toBe(0);
    expect(ledger.current.flags.unknownParts).toBe(0);
    for (const step of ['one', 'two']) {
      const op = opIn(db, step);
      expect(op).toMatchObject({ state: 'settled', closedBy: 'settle', attemptsMade: 1, unknownParts: 0 });
      expect(op.chargeUsd).toBeLessThan(op.maxUsd);
      expect(checkIn(db).steps[step]).toMatchObject({ state: 'settled', close: 'settle', costUnknown: false, lost: false, ledger: 'ok' });
    }
    expect(ledger.current.lines.monitoring.settledUsd).toBeCloseTo(opIn(db, 'one').chargeUsd + opIn(db, 'two').chargeUsd, 9);
    expect(ledger.current.lines.research_forms.settledUsd).toBe(0);
  });

  it('a usage the ledger cannot read is charged at the step\'s maximum, and said', async () => {
    const db = checkDbOf();
    await runAt(db, { vendor: vendorOf({ headlines: [headlineOf()] }), model: modelOf({ ...NOTHING, usage: { input_tokens: 1_200, output_tokens: 90 } }) });
    const op = opIn(db, 'one');
    expect(op.chargeUsd).toBe(op.maxUsd);
    expect(op.unknownParts).toBe(2);
    expect(checkIn(db).steps.one).toMatchObject({ state: 'settled', costUnknown: true });
  });

  it.each([
    ['the master switch that stops every paid call', () => ({ 'playerSpendConfig/switch': { paidCalls: 'stopped' } }), 'paid_calls_stopped', 'paused'],
    ['the month\'s budget used up', () => ({ [`playerSpend/${UID}`]: ledgerWith({ monitoring: [lineLimit('monitoring') + reserveLimit, reserveLimit] }, { uid: UID }) }), 'month_limit', 'budget'],
  ])('a refused reservation (%s): no model call, nothing set aside, and the result is a gap whose reason is the budget', async (_label, more, code, reason) => {
    watchConsole(); // the ledger prints its own refusal line
    const db = checkDbOf(seedOf({ more: more() }));
    const ledgerBefore = JSON.stringify(ledgerIn(db) ?? null);
    const model = modelOf({});
    const out = await runAt(db, { vendor: vendorOf({ headlines: [headlineOf()] }), model });
    expect(model.calls).toEqual([]);
    expect(out).toMatchObject({ paidSteps: 0, outcomes: { applied: 1 }, results: { data_gap: 1 } });
    const check = checkIn(db);
    expect(check).toMatchObject({ result: 'data_gap', reason, steps: {} });
    expect(check.record.paid.map((p) => [p.step, p.called, p.refusedReservation])).toEqual([['one', false, code]]);
    expect(JSON.stringify(ledgerIn(db) ?? null)).toBe(ledgerBefore);
    expect(docsOf(db, `playerSpend/${UID}/ops/`)).toEqual([]);
    // code's own line, and the plan is still followed with its date moved
    expect(updateIn(db).line.by).toBe('code');
    expect(planIn(db)).toMatchObject({ status: 'following', rev: 2, lastCheck: { result: 'data_gap' } });
  });

  it('a model turn that fails is settled, never made again, and the result is a gap', async () => {
    const db = checkDbOf();
    const model = modelOf({ one: { fail: 'model_error_529' } });
    const out = await runAt(db, { vendor: vendorOf({ headlines: [headlineOf()] }), model });
    expect(model.calls).toHaveLength(1);
    expect(out).toMatchObject({ paidSteps: 1, results: { data_gap: 1 } });
    expect(opIn(db, 'one')).toMatchObject({ state: 'settled' });
    expect(ledgerIn(db).open).toEqual({});
    expect(checkIn(db).record.paid[0]).toMatchObject({ step: 'one', called: true, ok: false, failed: 'model_error_529' });
  });

  it('a step that throws is settled as not known: nothing stays set aside', async () => {
    const db = checkDbOf();
    const turn = vi.fn(async () => { throw new Error('the connection dropped'); });
    const out = await runAt(db, { vendor: vendorOf({ headlines: [headlineOf()] }), model: { turn } });
    expect(turn).toHaveBeenCalledTimes(1);
    expect(out).toMatchObject({ outcomes: { applied: 1 }, results: { data_gap: 1 } });
    const op = opIn(db, 'one');
    expect(op).toMatchObject({ state: 'settled' });
    expect(op.chargeUsd).toBe(op.maxUsd);
    expect(ledgerIn(db).open).toEqual({});
  });

  it('one search at most, set aside with the second step and settled at what it reported; with no search handed in none is set aside', async () => {
    const withSearch = checkDbOf(seedOf({ plan: planOfNight(), nights: [], more: { ...wakesAfter(planOfNight(), [{ night: NIGHT, move: moveFactOf() }]), ...factDocs(moveFactOf()) } }));
    const search = searchOf([], { costDollars: 0.0071 });
    const model = modelOf({ two: { verdict: 'none', item: null, quote: null, line: null } });
    await runAt(withSearch, { model, search });
    expect(search.asked).toHaveLength(1);
    expect(model.calls.map((c) => c.step)).toEqual(['two']);
    expect(opIn(withSearch, 'two')).toMatchObject({ state: 'settled', searches: { count: 1 }, searchesMade: 1 });
    expect(opIn(withSearch, 'two').searchChargeUsd).toBeCloseTo(0.0071, 9);
    expect(checkIn(withSearch).record.paid[0]).toMatchObject({ step: 'two', searched: true, searchCostUsd: 0.0071 });
    // no search handed in: a move alone is not read by a model at all, and nothing is paid
    const without = checkDbOf(seedOf({ plan: planOfNight(), nights: [], more: { ...wakesAfter(planOfNight(), [{ night: NIGHT, move: moveFactOf() }]), ...factDocs(moveFactOf()) } }));
    const none = modelOf({});
    await runAt(without, { model: none, search: null });
    expect(none.calls).toEqual([]);
    expect(ledgerIn(without)).toBe(undefined);
  });
});

describe('C. one plan and one night, one paid check at most (rule 5)', () => {
  it('two overlapping runs pay once: the second finds the night\'s check claimed and leaves it', async () => {
    const db = checkDbOf();
    const second = { out: null, model: modelOf(READS_THROUGH) };
    let started = false;
    const model = modelOf({
      ...READS_THROUGH,
      before: async () => {
        if (started) return;
        started = true;
        second.out = await runAt(db, { at: MORNING + 60_000, runId: 'the-second-run', vendor: vendorOf({ headlines: [headlineOf()] }), model: second.model });
      },
    });
    const first = await runAt(db, { vendor: vendorOf({ headlines: [headlineOf()] }), model });
    expect(second.out).toMatchObject({ ok: true, started: 1, paidSteps: 0, outcomes: { claimed_elsewhere: 1 }, updatesWritten: 0 });
    expect(second.model.calls).toEqual([]);
    expect(first).toMatchObject({ paidSteps: 2, outcomes: { applied: 1 }, updatesWritten: 1 });
    expect(model.calls.map((c) => c.step)).toEqual(['one', 'two']);
    expect(docsOf(db, `playerSpend/${UID}/ops/`)).toHaveLength(2);
    expect(docsOf(db, 'ideaUpdates/')).toHaveLength(1);
    expect(docsOf(db, 'ideaChecks/')).toHaveLength(1);
    expect(checkIn(db).claim.runId).toBe(`run-${MORNING}`);
  });

  it('a check run twice writes once: the next run finds no woken plan, and asking for the same plan and night again changes nothing', async () => {
    const db = checkDbOf();
    await runAt(db, { vendor: vendorOf({ headlines: [headlineOf()] }), model: modelOf(READS_THROUGH) });
    const after = JSON.stringify(db.everything());
    const model = modelOf({});
    const again = await runAt(db, { at: MORNING + FIVE_MIN, vendor: vendorOf({ headlines: [headlineOf()] }), model });
    expect(again).toMatchObject({ ok: true, woken: 0, started: 0, paidSteps: 0, outcomes: {} });
    const vendor = vendorOf({ headlines: [headlineOf()] });
    const ctx = { db, now: () => MORNING + FIVE_MIN, runId: 'a-third-run', admissionOf: () => 'invited', apiKey: KEY, fetchImpl: vendor.fetchImpl, turn: model.turn, search: null, deadlineAt: MORNING + FIVE_MIN + RUN_BUDGET_MS, shared: new Map() };
    expect(await checkOne(ctx, { planId: PLAN_ID, userId: UID, night: NIGHT })).toMatchObject({ outcome: 'night_already_checked', paidSteps: 0 });
    expect(model.calls).toEqual([]);
    expect(vendor.asked).toEqual({ earnings: [], news: [], other: [] });
    expect(JSON.stringify(db.everything())).toBe(after);
  });

  it('a crash after two paid steps: the next run does not take a young claim; a later one finishes the check, makes no call again, and settles the lost one at the amount set aside', async () => {
    const getLines = watchConsole();
    const db = checkDbOf();
    const model = modelOf(READS_THROUGH);
    // the one transaction fails to commit: the run that made both calls is gone, its second reservation still open
    db.hooks.failCommitOf = (path) => path.startsWith('ideaPlans/');
    const crashed = await runAt(db, { vendor: vendorOf({ headlines: [headlineOf()] }), model });
    db.hooks.failCommitOf = null;
    expect(crashed).toMatchObject({ outcomes: { failed: 1 }, updatesWritten: 0 });
    expect(checkIn(db)).toMatchObject({ state: 'running', steps: { one: { state: 'settled' }, two: { state: 'reserved' } } });
    expect(Object.keys(ledgerIn(db).open)).toEqual([opIn(db, 'two').opId]);
    expect(planIn(db).rev).toBe(1);
    expect(docsOf(db, 'ideaUpdates/')).toEqual([]);

    // five minutes later the claim is still young: left alone
    const young = await runAt(db, { at: MORNING + FIVE_MIN, vendor: vendorOf({ headlines: [headlineOf()] }), model });
    expect(FIVE_MIN).toBeLessThan(CLAIM_STALE_MS);
    expect(young).toMatchObject({ runningElsewhere: 1, outcomes: { claimed_elsewhere: 1 }, paidSteps: 0 });

    // ten minutes later it is taken over
    const later = await runAt(db, { at: MORNING + 2 * FIVE_MIN, vendor: vendorOf({ headlines: [headlineOf()] }), model });
    expect(model.calls.map((c) => c.step)).toEqual(['one', 'two']); // the crashed run's two calls, and none since
    expect(later).toMatchObject({ outcomes: { applied: 1 }, results: { data_gap: 1 }, lostCalls: 1, updatesWritten: 1 });
    const check = checkIn(db);
    expect(check).toMatchObject({ state: 'done', applied: true, result: 'data_gap', takenOver: 1, lostCalls: 1, steps: { one: { state: 'settled', lost: false }, two: { state: 'settled', lost: true, costUnknown: true, ledger: 'ok' } } });
    const lost = opIn(db, 'two');
    expect(lost).toMatchObject({ state: 'settled' });
    expect(lost.chargeUsd).toBe(lost.maxUsd); // the amount set aside, every part unknown
    expect(ledgerIn(db).open).toEqual({});
    expect(docsOf(db, `playerSpend/${UID}/ops/`)).toHaveLength(2); // no third reservation
    // the record: the first step's answer was not kept (a model's raw answer never is), so the reading stops there as a
    // lost call whose cost is known; the second step's lost reservation is on the check's own `steps`, above
    expect(check.record.paid.map((p) => [p.step, p.failed, p.costUnknown])).toEqual([['one', 'call_lost', false]]);
    expect(planIn(db)).toMatchObject({ rev: 2, lastCheck: { result: 'data_gap' } });
    expect(wakesIn(db).every((w) => w.state === 'closed')).toBe(true);
    // the failed run was logged by its error's name and code only
    expect(getLines().filter((l) => l.includes('planCheck'))).toEqual([]);
  });

  it('a crash after the first paid step alone: its reservation is settled at the amount set aside, and the step is not made again', async () => {
    watchConsole();
    const db = checkDbOf();
    const model = modelOf(NOTHING);
    db.hooks.failCommitOf = (path) => path.startsWith('ideaPlans/');
    await runAt(db, { vendor: vendorOf({ headlines: [headlineOf()] }), model });
    db.hooks.failCommitOf = null;
    expect(checkIn(db)).toMatchObject({ state: 'running', steps: { one: { state: 'reserved' } } });
    const later = await runAt(db, { at: MORNING + 2 * FIVE_MIN, vendor: vendorOf({ headlines: [headlineOf()] }), model });
    expect(model.calls).toHaveLength(1);
    expect(later).toMatchObject({ results: { data_gap: 1 }, lostCalls: 1 });
    const op = opIn(db, 'one');
    expect(op.chargeUsd).toBe(op.maxUsd);
    expect(ledgerIn(db).open).toEqual({});
    expect(checkIn(db).record.paid.map((p) => [p.step, p.failed, p.costUnknown])).toEqual([['one', 'call_lost', true]]);
  });

  it('the next morning an unfinished check is finished first, as its own night\'s check, and the plan is not checked twice for the same wakes', async () => {
    watchConsole();
    const plan = planOfNight();
    const db = checkDbOf(seedOf({ plan, through: NEXT_NIGHT, more: { [`ideaWakeNights/${NEXT_NIGHT}`]: { schema: 'fantasytrades.planWakeNight/1', night: NEXT_NIGHT, state: 'complete', ruleVersion: 'plan-wake/2' } } }));
    const model = modelOf(NOTHING);
    db.hooks.failCommitOf = (path) => path.startsWith('ideaPlans/');
    await runAt(db, { vendor: vendorOf({ headlines: [headlineOf()] }), model });
    db.hooks.failCommitOf = null;
    const morning = await runAt(db, { at: NEXT_MORNING, vendor: vendorOf({ headlines: [headlineOf()] }), model });
    // one check, the earlier night's; the plan's wakes are closed by it, so tonight's list is empty when it is read again
    expect(morning).toMatchObject({ night: NEXT_NIGHT, unfinished: 1, unfinishedTaken: 1, started: 1, woken: 0, lostCalls: 1, outcomes: { applied: 1 }, results: { data_gap: 1 } });
    expect(model.calls).toHaveLength(1);
    expect(docsOf(db, 'ideaChecks/').map((c) => [c.night, c.state])).toEqual([[NIGHT, 'done']]);
    expect(planIn(db).lastCheck).toMatchObject({ night: NIGHT, result: 'data_gap' });
  });

  it('a plan whose earlier check is still unfinished is not started tonight: it keeps its wakes and is counted', async () => {
    watchConsole();
    const db = checkDbOf(seedOf({ through: NEXT_NIGHT, more: { [`ideaWakeNights/${NEXT_NIGHT}`]: { schema: 'fantasytrades.planWakeNight/1', night: NEXT_NIGHT, state: 'complete', ruleVersion: 'plan-wake/2' } } }));
    const model = modelOf(NOTHING);
    db.hooks.failCommitOf = (path) => path.startsWith('ideaPlans/');
    await runAt(db, { vendor: vendorOf({ headlines: [headlineOf()] }), model });
    // the next morning the same failure meets the unfinished check again
    const morning = await runAt(db, { at: NEXT_MORNING, vendor: vendorOf({ headlines: [headlineOf()] }), model });
    db.hooks.failCommitOf = null;
    expect(morning).toMatchObject({ unfinished: 1, unfinishedTaken: 1, started: 1, behindUnfinished: 1, outcomes: { failed: 1 } });
    expect(docsOf(db, 'ideaChecks/').map((c) => [c.night, c.state])).toEqual([[NIGHT, 'running']]);
    expect(model.calls).toHaveLength(1);
    expect(wakesIn(db).every((w) => w.state === 'open')).toBe(true);
  });
});

describe('D. only code ends a plan (rules 7 and 8; ruling 14)', () => {
  it('a price wrong-if the stored closes crossed: the plan ends by code and leaves its player\'s counter in the same transaction, with no model call', async () => {
    const db = checkDbOf(seedOf({ plan: planOfNight({ wrongIf: PRICE_WRONG_IF }) }));
    const before = db.log.commits.length;
    const model = modelOf({});
    const out = await runAt(db, { model });
    expect(model.calls).toEqual([]);
    expect(out).toMatchObject({ results: { wrong_if: 1 }, plansEnded: 1, paidSteps: 0 });
    const plan = planIn(db);
    expect(plan).toMatchObject({ status: 'ended', ended: { at: new Date(MORNING).toISOString(), by: 'code', reason: 'wrong_if_price' }, health: { state: 'broken' } });
    expect(plan.story.at(-1)).toMatchObject({ code: 'ended_by_code', text: 'Ended by its wrong-if on Monday, December 14.' });
    expect(db.peek(`ideaPlanIndex/${UID}`)).toEqual({ userId: UID, following: [], updatedAt: new Date(MORNING).toISOString() });
    // the plan's end and the counter's change are one commit
    expect(writesOf(db.log.commits.slice(before).at(-1))).toEqual(['create ideaEvents', 'create ideaUpdates', 'set ideaChecks', 'set ideaPlanIndex', 'update ideaPlans', 'update ideaWakes']);
    expect(updateIn(db)).toMatchObject({ result: 'wrong_if', planEnded: true, nextCheckDate: null, line: { by: 'code', code: 'wrong_if_price' } });
    expect(checkIn(db)).toMatchObject({ planEnded: true, nextCheckMoved: null });
    // an ended plan is never checked again
    const again = await runAt(db, { at: MORNING + FIVE_MIN, model });
    expect(again).toMatchObject({ woken: 0, started: 0 });
  });

  it('a model that claims the wrong-if never ends the plan: it is strained, still followed, and still on the counter', async () => {
    const db = checkDbOf();
    const model = modelOf({ one: { flagged: [1] }, two: { verdict: 'wrong_if_claim', item: 1, quote: 'orders for large farm equipment rose again this quarter', line: 'Deere said orders for large farm equipment rose again.' } });
    const out = await runAt(db, { vendor: vendorOf({ headlines: [headlineOf()] }), model });
    expect(out).toMatchObject({ results: { strained: 1 }, plansEnded: 0 });
    expect(planIn(db)).toMatchObject({ status: 'following', ended: null, health: { state: 'strained', reason: 'wrong_if_claimed' } });
    expect(db.peek(`ideaPlanIndex/${UID}`).following).toEqual([PLAN_ID]);
    expect(updateIn(db)).toMatchObject({ result: 'strained', planEnded: false, line: { by: 'code', code: 'strained_wrong_if_item' } });
  });
});

describe('E. nothing the model wrote that failed a check is stored or logged (rules 9 and 10)', () => {
  const QUOTE = 'ZXQ-7781 a planted quote the article never said';
  const LINE = 'ZXQ-4412 You should sell your Deere shares before the next report.';
  const TRUE_QUOTE = 'orders for large farm equipment rose again this quarter';
  const neverIn = (db, getLines, out) => {
    const stored = JSON.stringify(db.everything());
    for (const text of [QUOTE, LINE, 'ZXQ-7781', 'ZXQ-4412', 'planted quote', 'You should sell']) {
      expect(stored).not.toContain(text);
      expect(getLines().join('\n')).not.toContain(text);
      expect(JSON.stringify(out)).not.toContain(text);
    }
  };

  it('a quote that is not in the item, with an item number that was not handed in: the answer is refused whole, kept as a code, and none of its words is in any stored field, any log line or the run\'s answer', async () => {
    const getLines = watchConsole();
    const db = checkDbOf();
    const model = modelOf({ one: { flagged: [1, 9] }, two: { verdict: 'strained', item: 1, quote: QUOTE, line: LINE } });
    const out = await runAt(db, { vendor: vendorOf({ headlines: [headlineOf()] }), model, log: console });
    neverIn(db, getLines, out);
    const check = checkIn(db);
    expect(check.record.paid[0]).toMatchObject({ step: 'one', refusedNumbers: 1 });
    expect(check.record.paid[1]).toMatchObject({ step: 'two', verdict: null, itemId: null, quote: null, sentence: null, removed: [], refusedClaim: 'quote_not_in_item' });
    // a model's refused answer never strains a plan: the reading did not finish, and the line is code's
    expect(check).toMatchObject({ result: 'data_gap', reason: 'reading_not_finished' });
    expect(planIn(db).health.state).toBe('not_checked');
    expect(updateIn(db).line.by).toBe('code');
  });

  it('a true quote with a line of advice: the line is removed and kept as a code, a length and a hash; the update\'s line is code\'s', async () => {
    const getLines = watchConsole();
    const db = checkDbOf();
    const model = modelOf({ one: { flagged: [1] }, two: { verdict: 'read_through', item: 1, quote: TRUE_QUOTE, line: LINE } });
    const out = await runAt(db, { vendor: vendorOf({ headlines: [headlineOf()] }), model, log: console });
    neverIn(db, getLines, out);
    const two = checkIn(db).record.paid[1];
    expect(two).toMatchObject({ verdict: 'read_through', quote: TRUE_QUOTE, sentence: 'removed', refusedClaim: null });
    expect(two.removed).toHaveLength(1);
    expect(Object.keys(two.removed[0]).sort()).toEqual(['code', 'hash', 'length']);
    expect(two.removed[0]).toMatchObject({ code: 'forbidden', length: LINE.length });
    expect(updateIn(db)).toMatchObject({ result: 'read_through', line: { by: 'code', code: 'read_through_item' } });
    expect(updateIn(db).items[0].quote).toBe(TRUE_QUOTE);
  });

  it('the vendor key is in no stored field and no log line', async () => {
    const getLines = watchConsole();
    const db = checkDbOf();
    await runAt(db, { vendor: vendorOf({ headlines: [headlineOf()], earningsStatus: 503 }), model: modelOf(READS_THROUGH), log: console });
    expect(JSON.stringify(db.everything())).not.toContain(KEY);
    expect(getLines().join('\n')).not.toContain(KEY);
  });
});

describe('F. the wakes', () => {
  const moveSeed = (nights, facts = []) => {
    const plan = planOfNight();
    return seedOf({ plan, nights: [], more: { ...wakesAfter(plan, nights), ...factDocs(...facts) } });
  };

  it('the wake\'s move is the move of record: the update\'s numbers equal the wake\'s, digit for digit, though the stored fact read tonight says otherwise', async () => {
    // the wake was made on a close of 51.99; the stored fact was restated to 52.31 afterwards
    const db = checkDbOf(moveSeed([{ night: NIGHT, move: moveFactOf({ close: 51.99 }) }], [moveFactOf({ close: 52.31 })]));
    const wake = wakesIn(db).find((w) => w.reason === 'unusual_move');
    const other = 52.31 / 47.7 - 1;
    expect(wake.facts.move.stock.move).not.toBe(other);
    await runAt(db, { model: modelOf({ two: { verdict: 'none', item: null, quote: null, line: null } }), search: searchOf([]) });
    const update = updateIn(db);
    const m = wake.facts.move;
    const shown = { kind: 'move', id: `move:${NIGHT}`, symbol: 'DE', day: NIGHT, move: m.stock.move, fundSymbol: m.sectorFund.symbol, fundMove: m.sectorFund.move, marketSymbol: m.market.symbol, marketMove: m.market.move };
    expect(update.wokenMoves).toEqual([shown]);
    expect(update.items).toEqual([shown]);
    expect(update).toMatchObject({ result: 'quiet', line: { by: 'code', code: 'quiet_moved_nothing_found' } });
    // the number the check read for itself is on the record as what was read, and nowhere a player can reach
    expect(JSON.stringify(update)).not.toContain(String(other));
    expect(checkIn(db).record.inputs.prices.sessions.find((s) => s.date === NIGHT).move).toBe(other);
  });

  it('the three moves side by side, when they span the wake\'s own day, are the wake\'s numbers and closes too: that day has one set of figures', async () => {
    const db = checkDbOf(seedOf({ through: NEXT_NIGHT }));
    await runAt(db); // the first check answers the night; the next session is a hard night
    const have = Object.fromEntries(Object.entries(db.everything()).filter(([k]) => k.startsWith('ideaWakes/') || k.startsWith('ideaWakeNights/')));
    for (const [path, doc] of Object.entries(wakesAfter(planIn(db), [{ night: NEXT_NIGHT, move: moveFactOf({ night: NEXT_NIGHT }) }], have))) if (!Object.hasOwn(have, path)) db.put(path, doc);
    for (const [path, doc] of Object.entries(factDocs(moveFactOf({ night: NEXT_NIGHT })))) db.put(path, doc);
    const wake = wakesIn(db).find((w) => w.reason === 'unusual_move');
    expect(wake.facts.move.closes).toEqual({ from: NIGHT, to: NEXT_NIGHT });
    const out = await runAt(db, { at: NEXT_MORNING, model: modelOf({ two: { verdict: 'none', item: null, quote: null, line: null } }), search: searchOf([]) });
    expect(out).toMatchObject({ night: NEXT_NIGHT, outcomes: { applied: 1 }, results: { quiet: 1 } });
    const m = wake.facts.move;
    const update = updateIn(db, NEXT_NIGHT);
    expect(update.moves).toEqual({
      from: NIGHT, to: NEXT_NIGHT, ofRecord: true,
      stock: { symbol: 'DE', fromClose: m.stock.priorClose, toClose: m.stock.close, move: m.stock.move },
      fund: { symbol: 'XLI', fromClose: m.sectorFund.priorClose, toClose: m.sectorFund.close, move: m.sectorFund.move },
      market: { symbol: 'SPY', fromClose: m.market.priorClose, toClose: m.market.close, move: m.market.move },
    });
    // the stored closes' own figure for that day (the last check's close to tonight's) is nowhere on the update
    const stored = checkIn(db, NEXT_NIGHT).record.inputs.prices.sessions.find((s) => s.date === NEXT_NIGHT).close / checkIn(db, NIGHT).record.carry.closes.close - 1;
    expect(Number.isFinite(stored) && stored !== m.stock.move).toBe(true);
    expect(JSON.stringify(update)).not.toContain(String(stored));
    // and the paid request said the same three numbers, not the closes' own
    expect(checkIn(db, NEXT_NIGHT).record.decisions.find((d) => d.step === 'moves').facts.three.ofRecord).toBe(true);
  });

  it('a first check whose span is longer than the wake\'s day keeps the three moves from the stored closes: the wake\'s day is one of several', async () => {
    const db = checkDbOf(moveSeed([{ night: NIGHT, move: moveFactOf() }], [moveFactOf()]));
    await runAt(db, { model: modelOf({ two: { verdict: 'none', item: null, quote: null, line: null } }), search: searchOf([]) });
    const update = updateIn(db);
    expect(update.moves).toMatchObject({ from: '2026-12-10', to: NIGHT, stock: { symbol: 'DE', fromClose: 472.75, toClose: 490.02 } });
    expect(update.moves.ofRecord).toBe(undefined);
  });

  it('a part the wake says is not known stays not known: the shorter line, and no number for it', async () => {
    const db = checkDbOf(moveSeed([{ night: NIGHT, move: moveFactOf({ fund: { ok: false, reason: 'fund_not_stored', fund: 'XLI' } }) }], [moveFactOf()]));
    const wake = wakesIn(db).find((w) => w.reason === 'unusual_move');
    expect(wake.facts.move.sectorFund.known).toBe(false);
    await runAt(db, { model: modelOf({ two: { verdict: 'none', item: null, quote: null, line: null } }), search: searchOf([]) });
    const update = updateIn(db);
    expect(update.wokenMoves[0]).toMatchObject({ move: wake.facts.move.stock.move, fundMove: null, marketMove: wake.facts.move.market.move });
    expect(update.line.text).not.toMatch(/sector fund/i);
    expect(update.line.text).toMatch(/the market/i);
  });

  it('two move nights in a row, the first not yet answered: one check, one update, and it names both nights', async () => {
    const db = checkDbOf(moveSeed([{ night: '2026-12-17', move: moveFactOf({ night: '2026-12-17' }) }, { night: NIGHT, move: moveFactOf({ close: 44.9 }) }], [moveFactOf({ night: '2026-12-17' }), moveFactOf({ close: 44.9 })]));
    expect(wakesIn(db).map((w) => [w.reason, w.opened.night]).sort()).toEqual([['check_date', NIGHT], ['unusual_move', '2026-12-17'], ['unusual_move', NIGHT]]);
    const out = await runAt(db, { model: modelOf({ two: { verdict: 'none', item: null, quote: null, line: null } }), search: searchOf([]) });
    expect(out).toMatchObject({ started: 1, outcomes: { applied: 1 }, updatesWritten: 1 });
    expect(docsOf(db, 'ideaChecks/')).toHaveLength(1);
    expect(docsOf(db, 'ideaUpdates/')).toHaveLength(1);
    expect(checkIn(db).nights).toEqual(['2026-12-17', NIGHT]);
    expect(updateIn(db).wokenMoves.map((m) => m.day).sort()).toEqual(['2026-12-17', NIGHT]);
    expect(updateIn(db).wokenBy.sort()).toEqual(['check_date', 'unusual_move']);
    expect(wakesIn(db).every((w) => w.state === 'closed' && w.closed.checkId === CHECK_ID)).toBe(true);
  });

  it('a move wake first made after its night\'s check ran is closed under that check: nothing is paid, no second update, and it is counted', async () => {
    const db = checkDbOf();
    await runAt(db);
    const after = { updates: docsOf(db, 'ideaUpdates/').length, plan: JSON.stringify(planIn(db)) };
    // the wake job's later run makes a move wake for the night already checked
    const wakeDocs = Object.fromEntries(Object.entries(db.everything()).filter(([k]) => k.startsWith('ideaWakes/') || k.startsWith('ideaWakeNights/')));
    const more = wakesAfter(planIn(db), [{ night: NIGHT, move: moveFactOf() }], wakeDocs);
    for (const [path, doc] of Object.entries(more)) if (!Object.hasOwn(wakeDocs, path)) db.put(path, doc);
    const late = wakesIn(db).find((w) => w.reason === 'unusual_move');
    expect(late).toMatchObject({ state: 'open', opened: { night: NIGHT } });
    const model = modelOf({});
    const search = searchOf([]);
    const out = await runAt(db, { at: MORNING + FIVE_MIN, model, search });
    expect(out).toMatchObject({ woken: 1, started: 1, lateWakesClosed: 1, lateMoveWakesClosed: 1, paidSteps: 0, updatesWritten: 0, outcomes: { night_already_checked: 1 } });
    expect(model.calls).toEqual([]);
    expect(search.asked).toEqual([]);
    expect(db.peek(`ideaWakes/${late.wakeId}`)).toMatchObject({ state: 'closed', closed: { night: NIGHT, checkId: CHECK_ID } });
    expect(checkIn(db).lateWakes).toEqual([{ wakeId: late.wakeId, reason: 'unusual_move', openedNight: NIGHT, closedAt: new Date(MORNING + FIVE_MIN).toISOString() }]);
    expect(docsOf(db, 'ideaUpdates/')).toHaveLength(after.updates);
    expect(JSON.stringify(planIn(db))).toBe(after.plan);
    expect(ledgerIn(db)).toBe(undefined);
    expect(docsOf(db, 'ideaChecks/')).toHaveLength(1);
  });
});

describe('G. what one run can finish', () => {
  const many = (n) => {
    const docs = { ...priceDocs() };
    for (let i = 1; i <= n; i += 1) {
      const plan = planOfNight({ planId: `plan-${i}`, userId: `player-${i}` });
      Object.assign(docs, { [`ideaPlans/${plan.planId}`]: plan, [`ideaPlanIndex/${plan.userId}`]: { userId: plan.userId, following: [plan.planId], updatedAt: plan.createdAt } }, wakesAfter(plan, [{ night: NIGHT }], Object.fromEntries(Object.entries(docs).filter(([k]) => k.startsWith('ideaWake')))));
    }
    return docs;
  };

  it('a plan the run has no room left to start is not started: it keeps its wakes, is counted, and the next run checks it once', async () => {
    const db = checkDbOf();
    const model = modelOf(NOTHING);
    // the clock stands past the point where a check may still be started
    const late = MORNING + RUN_BUDGET_MS - CHECK_START_RESERVE_MS + 1;
    const out = await runPlanChecksAt(db, { handlerStartMs: MORNING, clock: () => late, model });
    expect(out).toMatchObject({ ok: true, woken: 1, started: 0, notReached: 1, outcomes: {} });
    expect(docsOf(db, 'ideaChecks/')).toEqual([]);
    expect(wakesIn(db).every((w) => w.state === 'open')).toBe(true);
    expect(model.calls).toEqual([]);
    const next = await runAt(db, { at: MORNING + FIVE_MIN, vendor: vendorOf({ headlines: [headlineOf()] }), model });
    expect(next).toMatchObject({ started: 1, notReached: 0, outcomes: { applied: 1 } });
    expect(model.calls).toHaveLength(1);
    expect(docsOf(db, `playerSpend/${UID}/ops/`)).toHaveLength(1);
  });

  it(`six woken plans are all checked, never more than ${CHECKS_AT_ONCE} at once, each on its own player\'s ledger`, async () => {
    const db = checkDbOf(many(6));
    let now = 0;
    let most = 0;
    const model = modelOf({ ...NOTHING, before: async () => { now += 1; most = Math.max(most, now); await new Promise((r) => { setTimeout(r, 5); }); now -= 1; } });
    const out = await runAt(db, { vendor: vendorOf({ headlines: [headlineOf()] }), model });
    expect(out).toMatchObject({ woken: 6, started: 6, notReached: 0, paidSteps: 6, outcomes: { applied: 6 }, updatesWritten: 6 });
    expect(most).toBe(CHECKS_AT_ONCE);
    for (let i = 1; i <= 6; i += 1) {
      expect(docsOf(db, `playerSpend/player-${i}/ops/`)).toHaveLength(1);
      expect(db.peek(`playerSpend/player-${i}`).open).toEqual({});
    }
    expect(new Set(docsOf(db, 'ideaUpdates/').map((u) => u.userId)).size).toBe(6);
  });

  it('a check that throws is counted and logged by its error\'s name and code only; the others go on', async () => {
    const db = checkDbOf(many(3));
    db.hooks.failCommitOf = (path) => path === 'ideaPlans/plan-2';
    const log = { log: vi.fn(), error: vi.fn(), warn: vi.fn() };
    const out = await runAt(db, { log });
    db.hooks.failCommitOf = null;
    expect(out).toMatchObject({ started: 3, outcomes: { applied: 2, failed: 1 }, updatesWritten: 2 });
    expect(log.error.mock.calls).toEqual([['[planCheck] a check failed', '{"name":"Error","code":13}']]);
    expect(db.peek('ideaPlans/plan-2').rev).toBe(1);
    expect([db.peek('ideaPlans/plan-1').rev, db.peek('ideaPlans/plan-3').rev]).toEqual([2, 2]);
  });
});

describe('H. the plan is read again before anything is paid, and again inside the transaction', () => {
  it('a player no longer admitted: no check is claimed, nothing is paid, the wakes stay open', async () => {
    const db = checkDbOf();
    const before = JSON.stringify(db.everything());
    const model = modelOf({});
    const vendor = vendorOf({ headlines: [headlineOf()] });
    const out = await runAt(db, { admissionOf: () => null, model, vendor });
    expect(out).toMatchObject({ started: 1, outcomes: { not_admitted: 1 }, paidSteps: 0 });
    expect(JSON.stringify(db.everything())).toBe(before);
    expect(model.calls).toEqual([]);
    expect(vendor.asked).toEqual({ earnings: [], news: [], other: [] });
  });

  it.each([
    ['stopped by the player while the check ran', (plan) => ({ ...plan, status: 'ended', ended: { at: new Date(MORNING).toISOString(), by: 'player', reason: null }, rev: plan.rev + 1 }), 'plan_ended'],
    ['changed while the check ran (its revision moved)', (plan) => ({ ...plan, rev: plan.rev + 1 }), 'plan_changed'],
  ])('a plan %s is not written over: the check is closed as not applied, its money settled, and the wakes are left open', async (_label, change, code) => {
    const db = checkDbOf();
    let changed = null;
    const model = modelOf({ ...NOTHING, before: async () => { changed = change(planIn(db)); db.put(`ideaPlans/${PLAN_ID}`, changed); } });
    const out = await runAt(db, { vendor: vendorOf({ headlines: [headlineOf()] }), model });
    // the step was paid before the change was seen: it is counted as paid, and its result is dropped
    expect(out).toMatchObject({ outcomes: { not_applied: 1 }, notApplied: { [code]: 1 }, updatesWritten: 0, paidSteps: 1 });
    expect(planIn(db)).toEqual(changed);
    expect(checkIn(db)).toMatchObject({ state: 'done', applied: false, notApplied: code, steps: { one: { state: 'settled', ledger: 'ok' } } });
    expect(checkIn(db).record).toBe(undefined);
    expect(ledgerIn(db).open).toEqual({});
    expect(wakesIn(db).every((w) => w.state === 'open')).toBe(true);
    expect(docsOf(db, 'ideaUpdates/')).toEqual([]);
    expect(docsOf(db, 'ideaEvents/')).toEqual([]);
  });
});

describe('I. the news read reaches back far enough for a thing that waits (the go, section 4 point 1)', () => {
  it('a headline left unread across two checks is asked for again from its own day, handed in, and shown on the third', async () => {
    watchConsole();
    const THIRD_NIGHT = '2026-12-22';
    const THIRD_MORNING = Date.parse('2026-12-23T13:00:00.000Z');
    const old = headlineOf({ n: 7, day: '2026-12-15' });
    const plan = planOfNight();
    const db = checkDbOf(seedOf({ plan, through: THIRD_NIGHT }));
    const vendor = vendorOf({ headlines: [old] });
    const failing = modelOf({ one: { fail: 'model_error_529' } });
    /** The wake job's own decision for a later night, on the plan as the last check left it. */
    const wakeFor = (night) => {
      const have = Object.fromEntries(Object.entries(db.everything()).filter(([k]) => k.startsWith('ideaWakes/') || k.startsWith('ideaWakeNights/')));
      for (const [path, doc] of Object.entries(wakesAfter(planIn(db), [{ night }], have))) if (!Object.hasOwn(have, path)) db.put(path, doc);
    };

    // the first check: the reading fails, the headline of the 15th stays unread
    expect(await runAt(db, { vendor, model: failing })).toMatchObject({ results: { data_gap: 1 } });
    expect(checkIn(db, NIGHT).record.carry.readFrom.news).toBe('2026-12-15');
    expect(planIn(db).nextCheck.date).toBe(NEXT_NIGHT); // a gap is checked again on the next market day

    // the second check, the next session: asked from the 15th (not from the last check's night), and it fails again
    wakeFor(NEXT_NIGHT);
    expect(await runAt(db, { at: NEXT_MORNING, vendor, model: failing })).toMatchObject({ night: NEXT_NIGHT, results: { data_gap: 1 } });
    expect(vendor.asked.news.map((a) => a.from)).toEqual(['2026-12-11', '2026-12-15']);
    expect(checkIn(db, NEXT_NIGHT).record.carry.readFrom.news).toBe('2026-12-15');

    // the third: still asked from the 15th, handed in, read, and shown
    wakeFor(THIRD_NIGHT);
    const reading = modelOf(READS_THROUGH);
    expect(await runAt(db, { at: THIRD_MORNING, vendor, model: reading })).toMatchObject({ night: THIRD_NIGHT, results: { read_through: 1 } });
    expect(vendor.asked.news.map((a) => a.from)).toEqual(['2026-12-11', '2026-12-15', '2026-12-15']);
    expect(reading.calls[0].user).toContain(old.title);
    expect(updateIn(db, THIRD_NIGHT).items.map((i) => [i.kind, i.title, i.publishedDate])).toEqual([['headline', old.title, '2026-12-15']]);
    // once read, the next read no longer reaches back for it
    expect(checkIn(db, THIRD_NIGHT).record.carry.readFrom.news).toBe(THIRD_NIGHT);
    expect(failing.calls).toHaveLength(2);
  });
});

/** A run whose clock is not its start: for the row that stands the clock past the start reserve. */
async function runPlanChecksAt(db, { handlerStartMs, clock, model }) {
  const { runPlanChecks } = await import('./run.js');
  return runPlanChecks({ db, now: clock, handlerStartMs, runId: 'a-late-run', admissionOf: () => 'invited', apiKey: KEY, fetchImpl: vendorOf().fetchImpl, turn: model.turn, search: null, log: { log() {}, error() {}, warn() {} } });
}
