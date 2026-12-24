// api/_utils/planChecks/wakeRunMeets.test.js
//
// THE REPLAY'S CASE 30 (the plan thread's addition 5, 22 Dec 2026): the wake job's second run (6:45 AM Central) and a
// check, on one plan. A check raises the plan's revision, and the wake job's writes are refused when a revision has
// moved. These rows show what happens in each order, on the wake store's own in-memory database and with the wake
// job's own run, reader and close; nothing in the wake folder is changed for them.
//
//   A. the first run completed the night: the second run reads the night's document and makes no write, check or no check;
//   B. the first run left the night partial, and the check finished before the second run read: the second run decides
//      on the new revision; a wake it opens for the night already checked gets no second check (case 26) and is
//      closed under the first check's id;
//   C. the check commits between the second run's read and its write: A REAL COLLISION. The run's writes for that
//      plan are refused whole (`rev_moved`), counted on the night's document, which stays partial; the earnings wake it
//      would have opened is never written, and the next night's run does not make it up, because the wake job counts
//      the report as answered by the check of its night. No report is missed for that, since the check reads the
//      calendar itself and records what it read (F-1's duty). The cure is the job's schedule: session 1's record.
//
// In rows A to C the check's own write is stood in for by the wake store's closeWakesIn and a plan whose revision is
// raised, as the wake job's own rows do (planWakes/run.test.js). Row D is the same meeting with NOTHING stood in for
// (session 2; the go of 23 Dec 2026, section 4 point 6): the check's own job and its one transaction (store.js
// finishCheck) commit between the wake job's read and its write, on one database.

import { describe, it, expect, vi } from 'vitest';
import { runPlanWake } from '../planWakes/run.js';
import { readWokenPlans } from '../planWakes/reader.js';
import { closeWakesIn } from '../planWakes/store.js';
import { makeWakeDb } from '../planWakes/__fixtures__/wakeDb.js';
import { runCheck } from './check.js';
import { checkIdOf } from './model.js';
import { NIGHT as JOB_NIGHT, UID, PLAN_ID, planOfNight, seedOf, checkDbOf, runAt as runCheckJobAt } from './__fixtures__/checkNight.js';

const KEY = 'planted-vendor-key-7781';
// Tuesday 15 Dec 2026; the wake job's two runs are 11:45 and 12:45 UTC the next morning (5:45 and 6:45 AM Central)
const NIGHT = '2026-12-15';
const FIRST = Date.parse('2026-12-16T11:45:00.000Z');
const SECOND = Date.parse('2026-12-16T12:45:00.000Z');
const REPORT = { AAA: [{ date: NIGHT, timing: 'AfterMarket', period: '2026-10-31' }] };
const quiet = () => ({ log: vi.fn(), error: vi.fn(), warn: vi.fn() });
const http503 = () => ({ ok: false, status: 503, json: async () => ({}) });

/** A fake earnings calendar over `table`. `fail`: answer 503. `before`: run once the plans are read and before any write. */
function vendorOf(table, { fail = false, before = async () => {} } = {}) {
  const asked = [];
  const fetchImpl = async (url) => {
    const u = new URL(url);
    const symbols = u.searchParams.get('symbols').split(',').map((c) => c.replace(/\.US$/, ''));
    asked.push(symbols);
    await before();
    if (fail) return http503();
    const rows = symbols.flatMap((s) => (table[s] ?? []).filter((r) => r.date >= u.searchParams.get('from') && r.date <= u.searchParams.get('to'))
      .map((r) => ({ code: `${s}.US`, report_date: r.date, date: r.period, before_after_market: r.timing })));
    return { ok: true, status: 200, json: async () => ({ earnings: rows }) };
  };
  return { asked, fetchImpl };
}
const runAt = (db, at, vendor) => runPlanWake({ db, now: () => at, handlerStartMs: at, apiKey: KEY, fetchImpl: vendor.fetchImpl, admissionOf: () => 'owner', peerMapOn: () => ({ linkIds: [], dueLinkIds: [] }), log: quiet() });

const seed = () => ({
  'ideaPlans/plan-1': {
    schema: 'fantasytrades.plan/1', planId: 'plan-1', userId: 'u-1', rev: 1, createdAt: '2026-11-13T15:00:00.000Z', updatedAt: '2026-11-13T15:00:00.000Z',
    status: 'following', choice: { symbol: 'AAA', option: 'follow' }, nextCheck: { date: NIGHT, rule: 'first_check' },
    health: { state: 'not_checked', at: null, reason: null }, known: [], research: { fields: { peers: { items: [], dropped: [] } } },
  },
});
const SESSION = { date: NIGHT, close: 100.4, move: 0.001, unusual: false, fund: { symbol: 'XLI', close: 141.3, move: 0.001 }, market: { symbol: 'SPY', close: 702.1, move: 0.001 } };
const START = { date: '2026-11-13', close: 99.1, fund: { symbol: 'XLI', close: 140 }, market: { symbol: 'SPY', close: 700 } };

/** The pure check on the plan as woken tonight, with the calendar's answer the check itself read. */
async function checkOf(db, { nowIso, reports = [], last = null, paidStep = async () => { throw new Error('a paid step was asked for'); } }) {
  const woken = (await readWokenPlans(db, { night: NIGHT })).plans.find((p) => p.planId === 'plan-1');
  const out = await runCheck({
    plan: db.peek('ideaPlans/plan-1'), wakes: woken.wakeIds.map((wakeId) => ({ wakeId, reason: woken.reasons[0] })), night: NIGHT, nowIso, admission: 'owner',
    counted: [{ symbol: 'AAA', as: 'stock' }], universe: { has: () => true }, last,
    readings: { prices: { state: 'read', sessions: [SESSION], splits: [] }, start: START, earnings: { state: 'read', bySymbol: { AAA: { state: 'read', reports } } }, news: { state: 'read', items: [] } },
    paidStep,
  });
  return { woken, out };
}
/** Session 2's write, stood in for: the wakes closed under the check's id, and the plan's revision raised. */
async function writeCheck(db, { wakeIds, checkId, nowIso, nextCheckDate }) {
  const closing = await db.runTransaction(async (tx) => {
    const c = await closeWakesIn(tx, db, { planId: 'plan-1', wakeIds, checkId, night: NIGHT, nowIso });
    if (c.ok) c.write();
    return c;
  });
  const plan = db.peek('ideaPlans/plan-1');
  if (nextCheckDate) db.put('ideaPlans/plan-1', { ...plan, rev: plan.rev + 1, nextCheck: { date: nextCheckDate, rule: 'interval' } });
  return closing;
}
const wakesOf = (db) => Object.values(db.all('ideaWakes')).map((w) => [w.reason, w.state, w.opened?.night ?? null, w.planRev, w.closed?.checkId ?? null]).sort();
const CHECK_ID = checkIdOf({ planId: 'plan-1', night: NIGHT });

describe('case 30: the wake job\'s 6:45 AM run and a check on the same plan (addition 5)', () => {
  it('A. a night the first run completed: the second run makes no write and asks the vendor nothing, though a check has moved the plan\'s revision', async () => {
    const db = makeWakeDb(seed());
    expect(await runAt(db, FIRST, vendorOf({}))).toMatchObject({ state: 'complete', changes: { writes: 1, created: { open: 1 } } });
    const { woken, out } = await checkOf(db, { nowIso: '2026-12-16T12:00:00.000Z' });
    // five market days after 15 Dec 2026: 16, 17, 18, 21, 22
    expect([out.result, out.nextCheck.date, out.checkId]).toEqual(['quiet', '2026-12-22', CHECK_ID]);
    expect((await writeCheck(db, { wakeIds: woken.wakeIds, checkId: out.checkId, nowIso: '2026-12-16T12:00:00.000Z', nextCheckDate: out.nextCheck.date })).ok).toBe(true);
    expect(db.peek('ideaPlans/plan-1').rev).toBe(2);
    const commits = db.log.commits.length;
    const everything = JSON.stringify(db.everything());
    const again = vendorOf(REPORT);
    expect(await runAt(db, SECOND, again)).toEqual({ ok: true, night: NIGHT, already: 'complete' });
    expect([again.asked, db.log.commits.length, JSON.stringify(db.everything()) === everything]).toEqual([[], commits, true]);
    expect(wakesOf(db)).toEqual([['check_date', 'closed', NIGHT, 1, CHECK_ID]]);
  });

  it('B. a partial night, the check finished before the second run reads: its wake for the night already checked gets no second check and is closed under the first one\'s id', async () => {
    const db = makeWakeDb(seed());
    expect(await runAt(db, FIRST, vendorOf({}, { fail: true }))).toMatchObject({ state: 'partial', partialWhy: ['earnings_not_read'] });
    // the check reads the calendar itself: the report is there, its figures are not out, and it records the gap
    const first = await checkOf(db, { nowIso: '2026-12-16T12:00:00.000Z', reports: [{ date: NIGHT, timing: 'AfterMarket', period: '2026-10-31', epsActual: null, epsEstimate: 1.2 }] });
    expect([first.out.result, first.out.reason, first.out.nextCheck.date]).toEqual(['data_gap', 'figures_not_out', '2026-12-16']);
    expect((await writeCheck(db, { wakeIds: first.woken.wakeIds, checkId: first.out.checkId, nowIso: '2026-12-16T12:00:00.000Z', nextCheckDate: first.out.nextCheck.date })).ok).toBe(true);

    // 6:45 AM: the run reads the plan at its new revision and decides on it; nothing is refused
    const second = await runAt(db, SECOND, vendorOf(REPORT));
    expect(second).toMatchObject({ state: 'complete', notApplied: {}, changes: { writes: 1, created: { open: 1 } } });
    expect(wakesOf(db)).toEqual([['check_date', 'closed', NIGHT, 1, CHECK_ID], ['earnings_own', 'open', NIGHT, 2, null]]);

    // the late wake: one plan and one night have one check. The pure check answers that the night has its check.
    const late = await checkOf(db, { nowIso: '2026-12-16T13:00:00.000Z', last: first.out.carry });
    expect(late.woken.reasons).toEqual(['earnings_own']);
    expect(late.out).toEqual({ ran: false, why: 'night_already_checked', checkId: CHECK_ID });
    // and the caller closes it under that id, with nothing paid and the plan left as it is
    expect((await writeCheck(db, { wakeIds: late.woken.wakeIds, checkId: late.out.checkId, nowIso: '2026-12-16T13:00:00.000Z', nextCheckDate: null })).ok).toBe(true);
    expect(wakesOf(db)).toEqual([['check_date', 'closed', NIGHT, 1, CHECK_ID], ['earnings_own', 'closed', NIGHT, 2, CHECK_ID]]);
    expect((await readWokenPlans(db, { night: NIGHT })).plans).toEqual([]);
    expect(db.peek('ideaPlans/plan-1').rev).toBe(2);
  });

  it('C. the check commits between the second run\'s read and its write: the run\'s writes for the plan are refused whole and counted; the wake is not made up later; the check itself read the report', async () => {
    const db = makeWakeDb(seed());
    expect(await runAt(db, FIRST, vendorOf({}, { fail: true }))).toMatchObject({ state: 'partial', partialWhy: ['earnings_not_read'] });

    // the check, with the calendar's answer it read itself: the report with its figures, handed to the paid step
    const asked = [];
    const paidStep = async ({ step, build }) => {
      asked.push(step);
      build(null);
      return { ok: true, output: step === 'one' ? { flagged: [1] } : { verdict: 'none', item: null, quote: null, line: null }, model: 'row-model', costUsd: 0.01, elapsedMs: 1, usage: null, attempts: 1 };
    };
    let check = null;
    const during = async () => {
      if (check) return;
      check = await checkOf(db, { nowIso: '2026-12-16T12:45:30.000Z', reports: [{ date: NIGHT, timing: 'AfterMarket', period: '2026-10-31', epsActual: 1.31, epsEstimate: 1.2 }], paidStep });
      await writeCheck(db, { wakeIds: check.woken.wakeIds, checkId: check.out.checkId, nowIso: '2026-12-16T12:45:30.000Z', nextCheckDate: check.out.nextCheck.date });
    };
    // the vendor's answer is the moment between the run's read of the plans and its writes
    const second = await runAt(db, SECOND, vendorOf(REPORT, { before: during }));

    // the run decided on revision 1 and the plan is at 2: all of that plan's writes are refused, none half-made
    expect(second).toMatchObject({ state: 'partial', partialWhy: ['writes_not_applied'], notApplied: { rev_moved: 1 }, changes: { writes: 0, created: { open: 0, scheduled: 0 } } });
    expect(wakesOf(db)).toEqual([['check_date', 'closed', NIGHT, 1, CHECK_ID]]);
    // it is counted, not silent: the night's document says so, and this was the morning's last run
    expect(db.all('ideaWakeNights')[NIGHT]).toMatchObject({ state: 'partial', notApplied: { rev_moved: 1 }, runs: 2 });

    // the check read the report itself, paid for its reading once, and recorded it: no report was missed
    expect(asked).toEqual(['one', 'two']);
    expect([check.out.result, check.out.paidSteps, check.out.carry.seen.reports]).toEqual(['quiet', 2, ['AAA|2026-10-31|2026-12-15']]);

    // the next night's run does not make the wake up: the wake job counts the report as answered by the check of its night
    const next = await runAt(db, Date.parse('2026-12-17T11:45:00.000Z'), vendorOf(REPORT));
    expect(next).toMatchObject({ state: 'complete', changes: { writes: 0 } });
    expect(wakesOf(db)).toEqual([['check_date', 'closed', NIGHT, 1, CHECK_ID]]);
    expect((await readWokenPlans(db, { night: '2026-12-16' })).plans).toEqual([]);
  });
});

describe('D. the same meeting with the check\'s own job and store: its one transaction commits between the wake run\'s read and its write', () => {
  // Friday 18 Dec 2026 (the job fixtures' night); the wake job's two runs are 11:45 and 12:45 UTC on Saturday the 19th
  const RUN_ONE = Date.parse('2026-12-19T11:45:00.000Z');
  const RUN_TWO = Date.parse('2026-12-19T12:45:00.000Z');
  const JOB_CHECK_ID = checkIdOf({ planId: PLAN_ID, night: JOB_NIGHT });
  const wakeRunAt = (db, at, vendor) => runPlanWake({ db, now: () => at, handlerStartMs: at, apiKey: KEY, fetchImpl: vendor.fetchImpl, admissionOf: () => 'invited', peerMapOn: () => ({ linkIds: [], dueLinkIds: [] }), log: quiet() });
  const wakesIn = (db) => Object.entries(db.everything()).filter(([k]) => k.startsWith('ideaWakes/')).map(([, w]) => [w.reason, w.state, w.opened?.night ?? null, w.planRev, w.closed?.checkId ?? null]).sort();

  it('the wake run\'s writes for the plan are refused whole (rev_moved) and counted on the night; the check\'s own close of the wake stands, and the plan is at the check\'s revision', async () => {
    // the plan, its player's counter and the stored prices; the wake is the wake job's own to make
    const db = checkDbOf(seedOf({ plan: planOfNight(), nights: [] }));
    const first = await wakeRunAt(db, RUN_ONE, vendorOf({}, { fail: true }));
    expect(first).toMatchObject({ state: 'partial', partialWhy: ['earnings_not_read'] });
    expect(wakesIn(db)).toEqual([['check_date', 'open', JOB_NIGHT, 1, null]]);

    // 6:45 AM: the run reads the plan at revision 1; before it writes, the check's job runs whole on the same database
    let job = null;
    const during = async () => { if (job === null) job = await runCheckJobAt(db, { at: RUN_TWO + 30_000 }); };
    const second = await wakeRunAt(db, RUN_TWO, vendorOf({ DE: [{ date: JOB_NIGHT, timing: 'AfterMarket', period: '2026-10-31' }] }, { before: during }));

    // the check's one transaction: the wake closed under its id, the plan's revision raised, the update written
    expect(job).toMatchObject({ ok: true, night: JOB_NIGHT, started: 1, outcomes: { applied: 1 }, updatesWritten: 1 });
    expect(db.peek(`ideaPlans/${PLAN_ID}`)).toMatchObject({ rev: 2, lastCheck: { night: JOB_NIGHT, checkId: JOB_CHECK_ID } });
    expect(db.peek(`ideaChecks/${JOB_CHECK_ID}`)).toMatchObject({ state: 'done', applied: true, planRevAfter: 2, userId: UID });

    // the wake run decided on revision 1: every write it had for that plan is refused, none half-made, and it is counted
    expect(second).toMatchObject({ state: 'partial', partialWhy: ['writes_not_applied'], notApplied: { rev_moved: 1 }, changes: { writes: 0, created: { open: 0, scheduled: 0 } } });
    expect(wakesIn(db)).toEqual([['check_date', 'closed', JOB_NIGHT, 1, JOB_CHECK_ID]]);
    expect(db.peek(`ideaWakeNights/${JOB_NIGHT}`)).toMatchObject({ state: 'partial', notApplied: { rev_moved: 1 }, runs: 2 });

    // and the next run of the check's job finds nothing to do for that night: one plan and one night, one check
    const again = await runCheckJobAt(db, { at: RUN_TWO + 330_000 });
    expect(again).toMatchObject({ ok: true, woken: 0, started: 0, paidSteps: 0 });
    expect(Object.keys(db.everything()).filter((k) => k.startsWith('ideaChecks/'))).toEqual([`ideaChecks/${JOB_CHECK_ID}`]);
  });

  it('planted: with no check between its read and its write, the same second run opens its earnings wake', async () => {
    const db = checkDbOf(seedOf({ plan: planOfNight(), nights: [] }));
    await wakeRunAt(db, RUN_ONE, vendorOf({}, { fail: true }));
    const second = await wakeRunAt(db, RUN_TWO, vendorOf({ DE: [{ date: JOB_NIGHT, timing: 'AfterMarket', period: '2026-10-31' }] }));
    expect(second).toMatchObject({ state: 'complete', notApplied: {}, changes: { writes: 1, created: { open: 1 } } });
    expect(wakesIn(db)).toEqual([['check_date', 'open', JOB_NIGHT, 1, null], ['earnings_own', 'open', JOB_NIGHT, 1, null]]);
  });
});
