// api/_utils/planChecks/night.test.js
//
// ONE NIGHT'S CHECKS, COUNTED (beta task 3.2, session 2; the go of 23 Dec 2026, section 5): night.js over stored checks.
// The checks are REAL ones where they can be: the job is run with the doubles of __fixtures__/checkNight.js and the
// documents it stored are read back, so the shape counted here is the shape the store writes. A variant of one (a gap, a
// lost call, a full list) is that real document with the named fields changed. Nothing here reaches a network.
//
// THE PRIVACY ROWS hold the file's own promise: no player, plan, stock, headline, line or model's word is ever printed.

import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CHECK_RUN_SCHEDULE, checkRunLeftFor, nightChecksOf, checkLooksOf, checkLinesOf, wakeScriptLineOf } from './night.js';
import { CHECK_NOT_APPLIED_CODES, CHECK_RESULTS, CHECK_RUN_SCHEMA_ID, CLAIM_STALE_MS, UNREAD_MAX, checkIdOf } from './model.js';
import { readNightChecks } from './reader.js';
import { readWokenPlans } from '../planWakes/reader.js';
import {
  NIGHT, MORNING, PRICE_WRONG_IF, checkDbOf, seedOf, planOfNight, runAt, vendorOf, modelOf, searchOf, headlineOf,
} from './__fixtures__/checkNight.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const PLANTED_PLAN = 'plan-PLANTED-7731';
const PLANTED_PLAYER = 'player-PLANTED-5512';
const FOUND = [{ url: 'https://www.example.com/a', title: 'Deere dealers report', host: 'www.example.com', publishedDate: NIGHT, highlights: ['Dealers report inventories falling for a third month in a row, the company said.'] }];

/** The night's stored checks after one run of the job over one plan, read back whole, with the plans still woken. */
async function nightAfter({ plan, vendor = vendorOf(), model = modelOf(), search = null }) {
  const db = checkDbOf(seedOf({ plan }));
  const answer = await runAt(db, { vendor, model, search });
  return { db, answer, checks: await readNightChecks(db, { night: NIGHT }), woken: await readWokenPlans(db, { night: NIGHT }) };
}

let QUIET; // a first check with nothing new: paid nothing
let PAID; // two headlines, both paid steps and one search; the planted player and plan
let ENDED; // the price wrong-if crossed: ended by code
beforeAll(async () => {
  QUIET = await nightAfter({ plan: planOfNight({ planId: 'plan-quiet' }) });
  PAID = await nightAfter({
    plan: planOfNight({ planId: PLANTED_PLAN, userId: PLANTED_PLAYER }),
    vendor: vendorOf({ headlines: [headlineOf({ n: 1 }), headlineOf({ n: 2, text: 'short' })] }),
    model: modelOf({ one: { flagged: [1, 2] }, two: { verdict: 'none', item: null, quote: null, line: null } }),
    search: searchOf(FOUND),
  });
  ENDED = await nightAfter({ plan: planOfNight({ planId: 'plan-ended', wrongIf: PRICE_WRONG_IF }) });
});

/** A stored check made from a real one: its own plan (so its own id), then the named changes. */
function variantOf(base, planId, change = () => {}) {
  const doc = structuredClone(base);
  doc.planId = planId;
  doc.checkId = checkIdOf({ planId, night: NIGHT });
  change(doc);
  return doc;
}
/** A check a run is still working on, as store.js claimCheck writes it. */
const runningOf = (planId, claimedAt, over = {}) => ({
  schema: CHECK_RUN_SCHEMA_ID, checkId: checkIdOf({ planId, night: NIGHT }), planId, userId: 'player-x', symbol: 'DE', night: NIGHT,
  state: 'running', claim: { runId: 'run-x', at: new Date(claimedAt).toISOString() }, startedAt: new Date(claimedAt).toISOString(), updatedAt: new Date(claimedAt).toISOString(), steps: {}, lateWakes: [], ...over,
});
/** The night's counts. `unfinished`: the checks still running of any night, read and none found unless a row says otherwise. */
const countOf = (checks, woken = null, nowMs = MORNING, unfinished = []) => nightChecksOf({ night: NIGHT, checks, woken, unfinished, nowMs });
const looks = (lines) => lines.filter((l) => l.startsWith('LOOK AT'));
const lineOf = (lines, name) => lines.find((l) => l.startsWith(name));

describe('the real documents the rows stand on', () => {
  it('the three runs applied a quiet check, a paid one with a search, and one that ended its plan', () => {
    expect([QUIET.answer.outcomes, PAID.answer.outcomes, ENDED.answer.outcomes]).toEqual([{ applied: 1 }, { applied: 1 }, { applied: 1 }]);
    expect(QUIET.checks).toHaveLength(1);
    expect(QUIET.checks[0]).toMatchObject({ schema: CHECK_RUN_SCHEMA_ID, state: 'done', applied: true, result: 'quiet', paidSteps: 0 });
    expect(PAID.checks[0]).toMatchObject({ state: 'done', applied: true, paidSteps: 2, planId: PLANTED_PLAN, userId: PLANTED_PLAYER });
    expect(PAID.checks[0].record.paid.map((p) => [p.step, p.called, p.searched === true])).toEqual([['one', true, false], ['two', true, true]]);
    expect(ENDED.checks[0]).toMatchObject({ state: 'done', applied: true, result: 'wrong_if', planEnded: true });
  });
});

describe('a clean night', () => {
  it('one quiet check: every count, and exactly "LOOK AT     nothing"', () => {
    const lines = checkLinesOf(countOf(QUIET.checks, QUIET.woken), { runLeft: true });
    expect(lines).toEqual([
      `the check on a followed plan: the night of ${NIGHT}`,
      'checks      stored 1: applied 1, not applied 0, still running 0',
      'results     quiet 1, read_through 0, strained 0, wrong_if 0, data_gap 0; plans ended by code 0',
      'woken by    check_date 1 (a check with two reasons counts under each); moves of record 0',
      'paid        of the 1 applied checks, nothing 1 (100%); paid steps 0 (first 0, second 0, searches 0), 0.00 a check; refused by the ledger: none; steps that failed: none',
      'money       every stored check, applied or not: paid steps 0 (first 0, second 0; a lost call counts as made), searches 0; cost known $0.0000; steps whose cost is not known 0 (charged at the amount set aside); on checks not applied or still running: 0 steps, $0.0000',
      'gaps        results that are a gap, by reason: none; every gap met: none',
      'updates     written 1, not sent: none; items 0, 0.00 a check',
      'headlines   stored 0, with no publication 0; shown with no publication 0; news reads cut at the vendor\'s limit 0',
      'wakes       closed without a check of their own: none; closed or withdrawn while a check ran 0; checks that answered a wake of an earlier night 0',
      'left woken  0 plans: no check started 0, held behind an earlier night\'s unfinished check 0, check still running 0, check not applied 0, woken again since their check 0',
      'other       fact sheet not stored: none; counted the stock alone 0',
      'LOOK AT     nothing',
    ]);
    expect(checkLooksOf(countOf(QUIET.checks, QUIET.woken))).toEqual([]);
    // whether a run is left changes no line of a clean night
    expect(checkLinesOf(countOf(QUIET.checks, QUIET.woken), { runLeft: false })).toEqual(lines);
  });
  it('the paid check: its two steps, its one search and its cost; its two stored headlines both carry a publication', () => {
    const s = countOf(PAID.checks, PAID.woken);
    expect(s).toMatchObject({ applied: 1, paidNothing: 0, paidSteps: 2, stepsCalled: { one: 1, two: 1 }, searches: 1, headlinesStored: 2, headlinesNoPublication: 0, costUnknownSteps: 0, lostCalls: 0 });
    // step one 0.008, step two 0.02, the search 0.005
    expect(s.costUsd).toBeCloseTo(0.033, 10);
    const lines = checkLinesOf(s);
    expect(lineOf(lines, 'paid')).toBe('paid        of the 1 applied checks, nothing 0 (0%); paid steps 2 (first 1, second 1, searches 1), 2.00 a check; refused by the ledger: none; steps that failed: none');
    // the money line is counted from the document's own steps, as the store closed them: the same two steps, search and cost
    expect(s.money).toEqual({ steps: { one: 1, two: 1 }, searches: 1, knownUsd: expect.closeTo(0.033, 10), stepsNotApplied: 0, knownNotAppliedUsd: 0, reservedOnDone: 0 });
    expect(lineOf(lines, 'money')).toBe('money       every stored check, applied or not: paid steps 2 (first 1, second 1; a lost call counts as made), searches 1; cost known $0.0330; steps whose cost is not known 0 (charged at the amount set aside); on checks not applied or still running: 0 steps, $0.0000');
    expect(lineOf(lines, 'headlines')).toBe('headlines   stored 2, with no publication 0; shown with no publication 0; news reads cut at the vendor\'s limit 0');
    expect(looks(lines)).toEqual(['LOOK AT     nothing']);
  });
  it('the ended plan: counted under its result and as ended by code, and it is not "a date that did not move"', () => {
    const s = countOf(ENDED.checks, ENDED.woken);
    expect(s).toMatchObject({ applied: 1, plansEnded: 1, dateNotMoved: 0, results: { wrong_if: 1, quiet: 0 } });
    expect(lineOf(checkLinesOf(s), 'results')).toBe('results     quiet 0, read_through 0, strained 0, wrong_if 1, data_gap 0; plans ended by code 1');
    expect(looks(checkLinesOf(s))).toEqual(['LOOK AT     nothing']);
  });
  it('no check stored and no plan woken: zeros, a share that says so, and nothing to look at', () => {
    const lines = checkLinesOf(countOf([], { ok: true, plans: [], unreadable: [] }));
    expect(lineOf(lines, 'checks')).toBe('checks      stored 0: applied 0, not applied 0, still running 0');
    expect(lineOf(lines, 'paid')).toContain('of the 0 applied checks, nothing 0 (no check yet); paid steps 0 (first 0, second 0, searches 0), ? a check');
    expect(looks(lines)).toEqual(['LOOK AT     nothing']);
  });
});

describe('a mixed night, by result and by state', () => {
  const mixed = () => [
    QUIET.checks[0],
    PAID.checks[0],
    ENDED.checks[0],
    variantOf(QUIET.checks[0], 'plan-gap', (d) => {
      Object.assign(d, { result: 'data_gap', reason: 'news_not_read', updateId: null, updateNotSent: 'no_line' });
      d.record.gaps = [{ code: 'news_not_read' }, { code: 'reading_not_finished', why: 'call_lost' }];
    }),
    variantOf(QUIET.checks[0], 'plan-changed', (d) => { Object.assign(d, { applied: false, notApplied: 'plan_changed' }); }),
    runningOf('plan-young', MORNING - 1_000),
    runningOf('plan-stale', MORNING - CLAIM_STALE_MS),
    { ...QUIET.checks[0], schema: 'another/1', checkId: 'x1' },
    { ...QUIET.checks[0], night: '2026-12-17', checkId: 'x2' },
    variantOf(QUIET.checks[0], 'plan-odd', (d) => { d.state = 'odd'; }),
  ];
  it('the counts', () => {
    const s = countOf(mixed());
    expect(s).toMatchObject({
      stored: 10, unreadable: 3, running: 2, runningStale: 1, done: 5, applied: 4,
      notApplied: { plan_changed: 1 },
      results: { quiet: 2, read_through: 0, strained: 0, wrong_if: 1, data_gap: 1 },
      wokenBy: { check_date: 4 },
      paidNothing: 3, paidSteps: 2, stepsCalled: { one: 1, two: 1 }, searches: 1,
      gapReasons: { news_not_read: 1 }, gaps: { news_not_read: 1, 'reading_not_finished:call_lost': 1 },
      updates: 3, updatesNotSent: { no_line: 1 }, plansEnded: 1, headlinesStored: 2,
    });
    expect(Object.keys(s.results)).toEqual(CHECK_RESULTS);
  });
  it('the lines: three of four paid nothing, half a paid step a check, the gap by its reason', () => {
    const lines = checkLinesOf(countOf(mixed()), { runLeft: true });
    expect(lineOf(lines, 'checks')).toBe('checks      stored 10: applied 4, not applied 1, still running 2');
    expect(lineOf(lines, 'results')).toBe('results     quiet 2, read_through 0, strained 0, wrong_if 1, data_gap 1; plans ended by code 1');
    expect(lineOf(lines, 'paid')).toContain('of the 4 applied checks, nothing 3 (75%); paid steps 2 (first 1, second 1, searches 1), 0.50 a check;');
    expect(lineOf(lines, 'money')).toContain('paid steps 2 (first 1, second 1; a lost call counts as made), searches 1; cost known $0.0330;');
    expect(lineOf(lines, 'gaps')).toBe('gaps        results that are a gap, by reason: news_not_read 1; every gap met: news_not_read 1, reading_not_finished:call_lost 1');
    expect(lineOf(lines, 'updates')).toBe('updates     written 3, not sent: no_line 1; items 0, 0.00 a check');
    expect(looks(lines)).toEqual([
      'LOOK AT     stored checks that cannot be read: 3',
      'LOOK AT     checks a run left unfinished: 1 (a run of the job still to come takes them up; a paid call that was lost is not made again)',
      'LOOK AT     the plans still woken were not read, so "not reached" is not known for this night',
      'LOOK AT     checks not applied: plan_changed 1',
    ]);
  });
  it('a result the model does not know is counted as other, and said', () => {
    const s = countOf([variantOf(QUIET.checks[0], 'plan-mystery', (d) => { d.result = 'mystery'; })], { ok: true, plans: [], unreadable: [] });
    expect(s.results.other).toBe(1);
    expect(lineOf(checkLinesOf(s), 'results')).toBe('results     quiet 0, read_through 0, strained 0, wrong_if 0, data_gap 0, other 1; plans ended by code 0');
    expect(looks(checkLinesOf(s))).toEqual(['LOOK AT     applied checks with a result outside the five: 1']);
  });
  it('every code a check may not be applied for is counted under its own name', () => {
    const s = countOf(CHECK_NOT_APPLIED_CODES.map((code, i) => variantOf(QUIET.checks[0], `plan-na-${i}`, (d) => { Object.assign(d, { applied: false, notApplied: code }); })));
    expect(s.notApplied).toEqual(Object.fromEntries(CHECK_NOT_APPLIED_CODES.map((c) => [c, 1])));
    expect(s.applied).toBe(0);
    // a check that was not applied adds nothing to the results, the paid steps or the updates
    expect([s.results.quiet, s.paidNothing, s.updates]).toEqual([0, 0, 0]);
  });
});

describe('a check a run left unfinished', () => {
  it.each([
    ['one millisecond younger than the limit: a run is still at work', CLAIM_STALE_MS - 1, 0],
    ['exactly at the limit: left unfinished', CLAIM_STALE_MS, 1],
    ['long past it', CLAIM_STALE_MS * 4, 1],
  ])('a claim %s', (_name, age, stale) => {
    const s = countOf([runningOf('plan-r', MORNING - age)]);
    expect([s.running, s.runningStale]).toEqual([1, stale]);
    expect(looks(checkLinesOf(s)).some((l) => l.includes('left unfinished'))).toBe(stale === 1);
  });
  it('a claim with no readable time is left unfinished, never taken for a run at work', () => {
    expect(countOf([runningOf('plan-r', MORNING, { claim: { runId: 'r', at: 'not a time' } })]).runningStale).toBe(1);
    expect(countOf([runningOf('plan-r', MORNING, { claim: null })]).runningStale).toBe(1);
  });
  it('what happens next is said by whether a run is still to come', () => {
    const s = countOf([runningOf('plan-r', MORNING - CLAIM_STALE_MS)], { ok: true, plans: [], unreadable: [] });
    expect(looks(checkLinesOf(s, { runLeft: true }))).toEqual(['LOOK AT     checks a run left unfinished: 1 (a run of the job still to come takes them up; a paid call that was lost is not made again)']);
    expect(looks(checkLinesOf(s, { runLeft: false }))).toEqual(['LOOK AT     checks a run left unfinished: 1 (no run is left for this night: the next morning\'s run takes them up; none is paid twice; a paid call that was lost is not made again)']);
  });
  it('the money of a step on an unfinished or not-applied check is still counted', () => {
    const s = countOf([
      runningOf('plan-r', MORNING - 1_000, { steps: { one: { state: 'settled', lost: true, costUnknown: true, ledger: 'ok' } }, takenOver: 1 }),
      variantOf(QUIET.checks[0], 'plan-na', (d) => { Object.assign(d, { applied: false, notApplied: 'plan_ended', steps: { one: { state: 'settled', lost: false, costUnknown: true, ledger: 'ok' } } }); }),
    ]);
    expect(s).toMatchObject({ lostCalls: 1, costUnknownSteps: 2, takenOver: 1, applied: 0 });
  });
});

describe('the night\'s money: every stored check, applied or not, from each document\'s own steps', () => {
  const settled = (o = {}) => ({ state: 'settled', close: 'settle', lost: false, costUnknown: false, ledger: 'ok', called: true, searched: false, costUsd: 0.008, searchCostUsd: null, ...o });
  const none = { ok: true, plans: [], unreadable: [] };

  it('a step paid on a check that was then not applied, and one on a check still running, are counted and said: the applied checks\' own line does not hold them', () => {
    const s = countOf([
      PAID.checks[0],
      variantOf(QUIET.checks[0], 'plan-dropped', (d) => { Object.assign(d, { applied: false, notApplied: 'plan_changed', steps: { one: settled(), two: settled({ searched: true, costUsd: 0.02, searchCostUsd: 0.005 }) } }); }),
      runningOf('plan-working', MORNING - 1_000, { steps: { one: settled({ costUsd: 0.009 }) } }),
    ], none);
    // the applied checks' line: the paid check alone
    expect([s.applied, s.paidSteps, s.stepsCalled, s.searches]).toEqual([1, 2, { one: 1, two: 1 }, 1]);
    // the money line: all three documents (0.033 + 0.033 + 0.009)
    expect(s.money).toEqual({ steps: { one: 3, two: 2 }, searches: 2, knownUsd: expect.closeTo(0.075, 10), stepsNotApplied: 3, knownNotAppliedUsd: expect.closeTo(0.042, 10), reservedOnDone: 0 });
    const lines = checkLinesOf(s);
    expect(lineOf(lines, 'money')).toBe('money       every stored check, applied or not: paid steps 5 (first 3, second 2; a lost call counts as made), searches 2; cost known $0.0750; steps whose cost is not known 0 (charged at the amount set aside); on checks not applied or still running: 3 steps, $0.0420');
    expect(looks(lines)).toEqual([
      'LOOK AT     checks not applied: plan_changed 1',
      'LOOK AT     paid steps on checks that were not applied or are not finished: 3 ($0.0420 known): paid for, with no result on the plan so far (a check still running may yet give one)',
    ]);
  });

  it('a lost call counts as a step made (it may have been), with no known cost; a search made with no model call is a search and no step', () => {
    const s = countOf([
      // each with the record the job writes beside such a step (run.faults.test.js J, K and run.tooLarge.test.js)
      variantOf(QUIET.checks[0], 'plan-lost', (d) => { d.steps = { two: settled({ lost: true, costUnknown: true, called: null, searched: null, costUsd: null }) }; d.record.paid = [{ step: 'one', called: false, ok: false, refusedReservation: null, failed: 'call_lost', searched: false }]; }),
      variantOf(QUIET.checks[0], 'plan-search-only', (d) => { d.steps = { two: settled({ called: false, searched: true, costUsd: null, searchCostUsd: 0.0071 }) }; d.record.paid = [{ step: 'two', called: false, ok: false, refusedReservation: null, failed: 'search_failed', searched: true, searchFailed: true }]; }),
      variantOf(QUIET.checks[0], 'plan-released', (d) => { d.steps = { one: settled({ close: 'release', called: false, costUsd: null }) }; d.record.paid = [{ step: 'one', called: false, ok: false, refusedReservation: null, failed: 'request_too_large', searched: false }]; }),
    ], none);
    expect(s.money).toEqual({ steps: { one: 0, two: 1 }, searches: 1, knownUsd: expect.closeTo(0.0071, 10), stepsNotApplied: 0, knownNotAppliedUsd: 0, reservedOnDone: 0 });
    expect([s.lostCalls, s.costUnknownSteps]).toEqual([1, 1]);
    // "paid nothing" is about money: a lost call and a search with no model call both paid, though neither is a paid
    // step on the record; a released reservation paid nothing
    expect([s.applied, s.paidSteps, s.paidNothing]).toEqual([3, 0, 1]);
    expect(lineOf(checkLinesOf(s), 'paid')).toBe('paid        of the 3 applied checks, nothing 1 (33%); paid steps 0 (first 0, second 0, searches 1), 0.00 a check; refused by the ledger: none; steps that failed: call_lost 1, request_too_large 1, search_failed 1');
    // the two lines count the same searches: one made, by the check whose search failed
    expect(s.searches).toBe(s.money.searches);
    expect(wakeScriptLineOf(s)).toContain('paid nothing 1');
  });
  it('planted: the same three checks with no steps on their documents all paid nothing', () => {
    const s = countOf(['plan-lost', 'plan-search-only', 'plan-released'].map((id) => variantOf(QUIET.checks[0], id, (d) => { d.steps = {}; })), none);
    expect([s.applied, s.paidNothing]).toEqual([3, 3]);
  });

  it('a finished check that still holds money set aside is said: it should never happen', () => {
    const s = countOf([variantOf(QUIET.checks[0], 'plan-held', (d) => { d.steps = { one: { state: 'reserved', opId: 'check-x', searches: 0 } }; })], none);
    expect(s.money.reservedOnDone).toBe(1);
    expect(looks(checkLinesOf(s))).toEqual(['LOOK AT     finished checks that still hold money set aside: 1 (this should never happen: the ledger charges it in full later)']);
    // planted: the same step on a check still running is a run at work, and nothing to look at
    const working = countOf([runningOf('plan-working', MORNING - 1_000, { steps: { one: { state: 'reserved', opId: 'check-x', searches: 0 } } })], none);
    expect(working.money.reservedOnDone).toBe(0);
    expect(looks(checkLinesOf(working))).toEqual(['LOOK AT     nothing']);
  });

  it('a step of an older shape (no "called" kept) and a cost that is not a number count nothing, and do not break the sum', () => {
    const s = countOf([variantOf(QUIET.checks[0], 'plan-old', (d) => { d.steps = { one: { state: 'settled', lost: false, costUnknown: false, ledger: 'ok', costUsd: 'a lot' }, two: 'words' }; })], none);
    expect(s.money).toEqual({ steps: { one: 0, two: 0 }, searches: 0, knownUsd: 0, stepsNotApplied: 0, knownNotAppliedUsd: 0, reservedOnDone: 0 });
  });
});

describe('the paid steps', () => {
  it('a call lost in a crash, a step whose cost was not reported, and a settlement the ledger refused: each said', () => {
    const s = countOf([
      variantOf(QUIET.checks[0], 'plan-lost', (d) => { d.steps = { one: { state: 'settled', lost: true, costUnknown: true, ledger: 'ok' } }; d.takenOver = 2; }),
      variantOf(QUIET.checks[0], 'plan-unknown', (d) => { d.steps = { two: { state: 'settled', lost: false, costUnknown: true, ledger: 'op_closed' } }; }),
      // a step still reserved has no settlement to refuse
      variantOf(QUIET.checks[0], 'plan-reserved', (d) => { d.steps = { one: { state: 'reserved', opId: 'check-x', searches: 0 } }; }),
    ], { ok: true, plans: [], unreadable: [] });
    expect(s).toMatchObject({ lostCalls: 1, costUnknownSteps: 2, settleRefused: { op_closed: 1 }, takenOver: 2 });
    expect(looks(checkLinesOf(s))).toEqual([
      'LOOK AT     paid calls lost in a crash: 1 (each settled at the amount set aside; none was made again)',
      'LOOK AT     paid steps whose cost was not reported: 1 (charged at the amount set aside)',
      'LOOK AT     settlements the ledger refused: op_closed 1',
      'LOOK AT     finished checks that still hold money set aside: 1 (this should never happen: the ledger charges it in full later)',
      'LOOK AT     checks taken over from an earlier run: 2',
    ]);
  });
  it('a lost call alone does not also print as "cost not reported"', () => {
    const s = countOf([variantOf(QUIET.checks[0], 'plan-lost', (d) => { d.steps = { one: { state: 'settled', lost: true, costUnknown: true, ledger: 'ok' } }; })], { ok: true, plans: [], unreadable: [] });
    expect(looks(checkLinesOf(s))).toEqual(['LOOK AT     paid calls lost in a crash: 1 (each settled at the amount set aside; none was made again)']);
  });
  it('a reservation the ledger refused and a step that failed are counted by their codes; a refused step is not a call', () => {
    const s = countOf([variantOf(QUIET.checks[0], 'plan-refused', (d) => {
      d.paidSteps = 1;
      d.record.paid = [
        { step: 'one', called: false, ok: false, refusedReservation: 'month_limit', failed: null },
        { step: 'two', called: true, ok: false, refusedReservation: null, failed: 'model_error_529', searched: true },
        { step: 'two', called: false, ok: false, refusedReservation: null, failed: 'request_too_large', searched: true },
      ];
    })]);
    // a search that was made is counted whether or not a model call followed it: the too-large step's search too
    expect(s).toMatchObject({ reservationsRefused: { month_limit: 1 }, stepsFailed: { model_error_529: 1, request_too_large: 1 }, stepsCalled: { one: 0, two: 1 }, searches: 2, paidSteps: 1, paidNothing: 0 });
    expect(lineOf(checkLinesOf(s), 'paid')).toBe('paid        of the 1 applied checks, nothing 0 (0%); paid steps 1 (first 0, second 1, searches 2), 1.00 a check; refused by the ledger: month_limit 1; steps that failed: model_error_529 1, request_too_large 1');
    // and each is something to look at
    expect(looks(checkLinesOf(countOf([variantOf(QUIET.checks[0], 'plan-refused', (d) => { d.record.paid = [{ step: 'one', called: false, refusedReservation: 'month_limit', failed: null }, { step: 'two', called: true, failed: 'model_error_529' }]; })], { ok: true, plans: [], unreadable: [] })))).toEqual([
      'LOOK AT     paid steps the ledger refused to set money aside for: month_limit 1 (no call was made; the result is a gap)',
      'LOOK AT     paid steps that did not finish: model_error_529 1',
    ]);
  });
});

describe('updates, items, headlines and the "unread" list', () => {
  it('a check that had items and no line sends no update, and is counted and said', () => {
    const s = countOf([
      variantOf(QUIET.checks[0], 'plan-noline', (d) => { Object.assign(d, { updateId: null, updateNotSent: 'no_line_with_items' }); }),
      variantOf(QUIET.checks[0], 'plan-strained', (d) => { Object.assign(d, { updateId: null, updateNotSent: 'strained_quiet' }); }),
    ], { ok: true, plans: [], unreadable: [] });
    expect(s).toMatchObject({ noLineWithItems: 1, updates: 0, updatesNotSent: { no_line_with_items: 1, strained_quiet: 1 } });
    expect(looks(checkLinesOf(s))).toEqual(['LOOK AT     checks that had items and no line (no update sent): 1']);
    // planted: with its update written, nothing is said
    expect(countOf([QUIET.checks[0]]).noLineWithItems).toBe(0);
  });
  it('a full "unread" list, and one that dropped its oldest', () => {
    const unreadOf = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`thing-${i}`, { failed: 1, why: 'model_error' }]));
    const full = variantOf(QUIET.checks[0], 'plan-full', (d) => { d.record.carry.unread = unreadOf(UNREAD_MAX); d.record.decisions.push({ step: 'unread', code: 'oldest_dropped', facts: { dropped: 2, kept: UNREAD_MAX } }); });
    const atLimit = variantOf(QUIET.checks[0], 'plan-at', (d) => { d.record.carry.unread = unreadOf(UNREAD_MAX); });
    const under = variantOf(QUIET.checks[0], 'plan-under', (d) => { d.record.carry.unread = unreadOf(UNREAD_MAX - 1); });
    expect(UNREAD_MAX).toBe(60);
    const s = countOf([full, atLimit, under], { ok: true, plans: [], unreadable: [] });
    expect([s.unreadFull, s.unreadDropped]).toEqual([2, 1]);
    expect(looks(checkLinesOf(s))).toEqual(['LOOK AT     full "unread" lists (60 things): 2; lists that dropped their oldest: 1']);
    expect(looks(checkLinesOf(countOf([under], { ok: true, plans: [], unreadable: [] })))).toEqual(['LOOK AT     nothing']);
  });
  it('stored headlines that carry no publication, and shown items that carry none', () => {
    const s = countOf([variantOf(QUIET.checks[0], 'plan-pubs', (d) => {
      d.record.inputs.news.items = [{ id: 'a', source: null }, { id: 'b', source: '' }, { id: 'c', source: '   ' }, { id: 'd', source: 'reuters.com' }];
      d.record.inputs.news.cut = true;
      // a report and a move never carry a publication: only a headline or a found page can lack one
      d.record.items = [{ kind: 'headline', publication: null }, { kind: 'found', publication: 'Reuters' }, { kind: 'report', publication: null }, { kind: 'move' }];
    })]);
    expect(s).toMatchObject({ headlinesStored: 4, headlinesNoPublication: 3, itemsShownNoPublication: 1, items: 4, newsCut: 1 });
    const lines = checkLinesOf(s);
    expect(lineOf(lines, 'headlines')).toBe('headlines   stored 4, with no publication 3; shown with no publication 1; news reads cut at the vendor\'s limit 1');
    expect(lineOf(lines, 'updates')).toBe('updates     written 1, not sent: none; items 4, 4.00 a check');
  });
});

describe('wakes closed without a check of their own', () => {
  it('a move wake made after its night\'s check ran is counted, and said; other reasons are counted by name', () => {
    const s = countOf([
      variantOf(QUIET.checks[0], 'plan-late', (d) => { d.lateWakes = [{ wakeId: 'w1', reason: 'unusual_move', openedNight: NIGHT }, { wakeId: 'w2', reason: 'earnings_own', openedNight: NIGHT }]; }),
      variantOf(QUIET.checks[0], 'plan-late-2', (d) => { d.lateWakes = [{ wakeId: 'w3', reason: 'unusual_move', openedNight: NIGHT }]; d.wakesRefused = ['w8', 'w9']; }),
    ], { ok: true, plans: [], unreadable: [] });
    expect(s).toMatchObject({ lateWakes: { unusual_move: 2, earnings_own: 1 }, lateMoveWakes: 2, wakesRefused: 2 });
    const lines = checkLinesOf(s);
    expect(lineOf(lines, 'wakes')).toBe('wakes       closed without a check of their own: earnings_own 1, unusual_move 2; closed or withdrawn while a check ran 2; checks that answered a wake of an earlier night 0');
    expect(looks(lines)).toEqual(['LOOK AT     move wakes closed without a check of their own (made after the night\'s check ran): 2']);
  });
  it('planted: a late wake of another reason alone is counted and is nothing to look at', () => {
    const s = countOf([variantOf(QUIET.checks[0], 'plan-late', (d) => { d.lateWakes = [{ wakeId: 'w2', reason: 'earnings_own', openedNight: NIGHT }]; })], { ok: true, plans: [], unreadable: [] });
    expect([s.lateWakes, s.lateMoveWakes]).toEqual([{ earnings_own: 1 }, 0]);
    expect(looks(checkLinesOf(s))).toEqual(['LOOK AT     nothing']);
  });
});

describe('the plans still woken', () => {
  const woken = (plans, unreadable = []) => ({ ok: true, night: NIGHT, nightState: 'complete', plans, unreadable });
  const p = (planId, late = false) => ({ planId, userId: 'player-x', wakeIds: ['w'], reasons: ['check_date'], since: NIGHT, late });
  it('each by what its check of the night is: none started, still running, not applied, or applied and woken again', () => {
    const checks = [
      runningOf('plan-b', MORNING - 1_000),
      variantOf(QUIET.checks[0], 'plan-c', (d) => { Object.assign(d, { applied: false, notApplied: 'plan_changed' }); }),
      variantOf(QUIET.checks[0], 'plan-d'),
    ];
    const s = countOf(checks, woken([p('plan-a'), p('plan-a2', true), p('plan-b'), p('plan-c'), p('plan-d')], [{ wakeId: 'bad' }]));
    expect(s.woken).toEqual({ plans: 5, notStarted: 2, held: 0, running: 1, notApplied: 1, appliedSince: 1, late: 1, wakesUnreadable: 1 });
    const lines = checkLinesOf(s, { runLeft: false });
    expect(lineOf(lines, 'left woken')).toBe('left woken  5 plans: no check started 2, held behind an earlier night\'s unfinished check 0, check still running 1, check not applied 1, woken again since their check 1');
    expect(looks(lines)).toEqual([
      'LOOK AT     woken plans no check was started for: 2 (not reached in the run\'s time, the player no longer admitted, or the plan\'s last check cannot be read; their wakes stay open: no run is left for this night: the next morning\'s run takes them up; none is paid twice)',
      'LOOK AT     woken plans whose check of the night was not applied: 1 (their wakes stay open for the next night\'s check)',
      'LOOK AT     plans woken again since their check of the night, with no run left for it: 1 (the next morning\'s run closes those wakes under that check, or answers them)',
      'LOOK AT     stored wakes that cannot be used: 1',
      'LOOK AT     checks not applied: plan_changed 1',
    ]);
    // with a run of the job still to come, a plan woken again since its check is that run\'s to take up: not said
    expect(looks(checkLinesOf(s, { runLeft: true })).some((l) => l.includes('woken again since'))).toBe(false);
  });
  it('a plan held behind an EARLIER night\'s unfinished check is counted by itself, never under "no check started", and the unfinished checks are said', () => {
    const unfinished = [
      { planId: 'plan-h', night: '2026-12-17', claimAt: new Date(MORNING - 86_400_000).toISOString() },
      { planId: 'plan-h', night: '2026-12-16', claimAt: new Date(MORNING - 2 * 86_400_000).toISOString() },
      { planId: 'plan-gone', night: '2026-12-15', claimAt: null },
      { planId: 'plan-tonight', night: NIGHT, claimAt: new Date(MORNING - 1_000).toISOString() }, // tonight\'s own: not an earlier night\'s
      null, { planId: '', night: '2026-12-17' }, { planId: 'plan-x', night: 'not a day' },
    ];
    const s = countOf([], woken([p('plan-h'), p('plan-a'), p('plan-tonight')]), MORNING, unfinished);
    expect(s.earlierUnfinished).toEqual({ checks: 3, plans: 2, plansWokenTonight: 1 });
    expect(s.woken).toMatchObject({ plans: 3, notStarted: 2, held: 1 });
    const lines = checkLinesOf(s, { runLeft: true });
    expect(lineOf(lines, 'left woken')).toBe('left woken  3 plans: no check started 2, held behind an earlier night\'s unfinished check 1, check still running 0, check not applied 0, woken again since their check 0');
    expect(looks(lines)).toEqual([
      'LOOK AT     checks of an EARLIER night still unfinished: 3, on 2 plans (a plan is not checked again until its earlier check finishes; woken tonight and held behind one: 1). A check that fails the same way on every run stays here until someone looks',
      'LOOK AT     woken plans no check was started for: 2 (not reached in the run\'s time, the player no longer admitted, or the plan\'s last check cannot be read; their wakes stay open: a run of the job still to come takes them up)',
    ]);
    // no plan and no night of theirs is printed
    for (const never of ['plan-h', 'plan-gone', '2026-12-17', '2026-12-16', '2026-12-15']) expect(lines.join('\n')).not.toContain(never);
  });
  it('the unfinished checks not read: said, and a plan held behind one is counted under "no check started"', () => {
    const s = nightChecksOf({ night: NIGHT, checks: [], woken: woken([p('plan-h')]), unfinished: null, nowMs: MORNING });
    expect(s.earlierUnfinished).toBe(null);
    expect(s.woken).toMatchObject({ notStarted: 1, held: 0 });
    expect(looks(checkLinesOf(s, { runLeft: true }))).toEqual([
      'LOOK AT     the unfinished checks of earlier nights were not read, so a plan held behind one is counted under "no check started"',
      'LOOK AT     woken plans no check was started for: 1 (not reached in the run\'s time, the player no longer admitted, or the plan\'s last check cannot be read; their wakes stay open: a run of the job still to come takes them up)',
    ]);
    // not handed in at all is the same as not read
    expect(nightChecksOf({ night: NIGHT, checks: [], woken: woken([]), nowMs: MORNING }).earlierUnfinished).toBe(null);
  });
  it('the real reader: before the job runs the plan is woken with no check; after its check its wakes are closed', async () => {
    const db = checkDbOf();
    const before = countOf(await readNightChecks(db, { night: NIGHT }), await readWokenPlans(db, { night: NIGHT }));
    expect(before.woken).toMatchObject({ plans: 1, notStarted: 1 });
    expect(looks(checkLinesOf(before, { runLeft: true }))).toEqual(['LOOK AT     woken plans no check was started for: 1 (not reached in the run\'s time, the player no longer admitted, or the plan\'s last check cannot be read; their wakes stay open: a run of the job still to come takes them up)']);
    await runAt(db);
    const after = countOf(await readNightChecks(db, { night: NIGHT }), await readWokenPlans(db, { night: NIGHT }));
    expect(after.woken).toEqual({ plans: 0, notStarted: 0, held: 0, running: 0, notApplied: 0, appliedSince: 0, late: 0, wakesUnreadable: 0 });
    expect(looks(checkLinesOf(after))).toEqual(['LOOK AT     nothing']);
  });
  it.each([['not handed in', undefined], ['null', null], ['a read that was refused', { ok: false, code: 'night_unknown' }]])('the woken plans %s: "not reached" is said to be unknown, never taken for none', (_name, w) => {
    const s = nightChecksOf({ night: NIGHT, checks: QUIET.checks, woken: w, unfinished: [], nowMs: MORNING });
    expect(s.woken).toBe(null);
    const lines = checkLinesOf(s);
    expect(lineOf(lines, 'left woken')).toBe('left woken  not read');
    expect(looks(lines)).toEqual(['LOOK AT     the plans still woken were not read, so "not reached" is not known for this night']);
  });
});

describe('the rest of what a night can hold', () => {
  it('a next check date that could not be moved; an event entry not written; stored prices not read; a taken-over check', () => {
    const s = countOf([
      variantOf(QUIET.checks[0], 'plan-nodate', (d) => { d.nextCheckMoved = false; }),
      variantOf(QUIET.checks[0], 'plan-gapevent', (d) => { d.eventGap = true; }),
      variantOf(QUIET.checks[0], 'plan-prices', (d) => { d.record.inputs.prices.state = 'failed'; }),
      QUIET.checks[0],
    ], { ok: true, plans: [], unreadable: [] });
    expect(s).toMatchObject({ dateNotMoved: 1, eventGaps: 1, pricesNotRead: 1, plansEnded: 0 });
    expect(looks(checkLinesOf(s))).toEqual([
      'LOOK AT     checks that could not move the next check date (the calendar ran out): 1',
      'LOOK AT     checks whose event entry was not written (counted as a gap on the form): 1',
      'LOOK AT     checks whose stored prices were not read: 1',
    ]);
  });
  it('a fact sheet not stored is counted by its code, the stock counted alone is counted, and moves of record are counted', () => {
    const s = countOf([
      variantOf(QUIET.checks[0], 'plan-s1', (d) => { d.sheet = { ok: false, code: 'night_not_complete' }; d.counted = { from: 'stock_alone', symbols: 1 }; d.record.wokenMoves = [{ day: NIGHT }, { day: '2026-12-17' }]; }),
      variantOf(QUIET.checks[0], 'plan-s2', (d) => { d.sheet = null; }),
      QUIET.checks[0],
    ]);
    expect(s).toMatchObject({ sheetNotStored: { night_not_complete: 1, not_stored: 1 }, countedFromStockAlone: 1, movesOfRecord: 2 });
    const lines = checkLinesOf(s);
    expect(lineOf(lines, 'other')).toBe('other       fact sheet not stored: night_not_complete 1, not_stored 1; counted the stock alone 1');
    expect(lineOf(lines, 'woken by')).toBe('woken by    check_date 3 (a check with two reasons counts under each); moves of record 2');
    expect(looks(checkLinesOf(countOf([variantOf(QUIET.checks[0], 'plan-s1', (d) => { d.sheet = { ok: false, code: 'night_not_complete' }; d.counted = { from: 'stock_alone', symbols: 1 }; })], { ok: true, plans: [], unreadable: [] })))).toEqual([
      'LOOK AT     checks whose fact sheet was not stored: night_not_complete 1',
      'LOOK AT     checks that counted the stock alone (the wake held no list of peers): 1',
    ]);
  });
  it('a check that answered a wake opened on an earlier night (a plan an earlier morning did not reach) is counted, and said', () => {
    const s = countOf([
      variantOf(QUIET.checks[0], 'plan-carried', (d) => { d.wakesAnswered = [{ wakeId: 'w1', reason: 'check_date', openedNight: '2026-12-17' }, { wakeId: 'w2', reason: 'unusual_move', openedNight: NIGHT }]; }),
      variantOf(QUIET.checks[0], 'plan-tonight', (d) => { d.wakesAnswered = [{ wakeId: 'w3', reason: 'check_date', openedNight: NIGHT }]; }),
      variantOf(QUIET.checks[0], 'plan-odd', (d) => { d.wakesAnswered = [{ wakeId: 'w4', openedNight: 'not a day' }, null]; }),
    ], { ok: true, plans: [], unreadable: [] });
    expect(s.answeredEarlierNight).toBe(1);
    const lines = checkLinesOf(s);
    expect(lineOf(lines, 'wakes')).toBe('wakes       closed without a check of their own: none; closed or withdrawn while a check ran 0; checks that answered a wake of an earlier night 1');
    expect(looks(lines)).toEqual(['LOOK AT     checks that answered a wake opened on an earlier night: 1 (a plan an earlier morning did not reach, or whose check of that night was not applied; answered now, once)']);
  });
  it('a news read cut at the vendor\'s limit is said; one cut while an earlier check still owed a headline is counted beside it', () => {
    const cut = (planId, owed) => variantOf(QUIET.checks[0], planId, (d) => {
      d.record.inputs.news.cut = true;
      if (owed) d.record.decisions.push({ step: 'news_owed', code: 'cut_while_owed', facts: { owedFrom: '2026-12-15', returned: 50 } });
    });
    const s = countOf([cut('plan-cut', false), cut('plan-cut-owed', true), QUIET.checks[0]], { ok: true, plans: [], unreadable: [] });
    expect([s.newsCut, s.newsCutWhileOwed]).toEqual([2, 1]);
    expect(looks(checkLinesOf(s))).toEqual(['LOOK AT     news reads cut at the vendor\'s limit: 2; of these, while an earlier check still owed a headline: 1 (a headline that waited may not have come back)']);
  });
  it('a check woken for two reasons counts under each', () => {
    const s = countOf([variantOf(QUIET.checks[0], 'plan-two', (d) => { d.record.wokenBy = ['check_date', 'unusual_move']; }), QUIET.checks[0]]);
    expect(s.wokenBy).toEqual({ check_date: 2, unusual_move: 1 });
  });
  it('a night that is not a day throws', () => {
    expect(() => nightChecksOf({ night: 'yesterday', checks: [], nowMs: MORNING })).toThrow(TypeError);
    expect(() => nightChecksOf({ night: '2026-13-40', checks: [], nowMs: MORNING })).toThrow(TypeError);
  });
  it('checks that is not a list is no check, and a document that is not one is unreadable', () => {
    expect(countOf(null).stored).toBe(0);
    expect(countOf([null, 'words', 7, []])).toMatchObject({ stored: 4, unreadable: 4, applied: 0 });
  });
});

describe('the wake job\'s one line of the night\'s checks', () => {
  it('no check stored: says so, and names the checks\' own script', () => {
    expect(wakeScriptLineOf(countOf([]))).toBe(`checks      none stored for the night (the check's own summary: node scripts/plan-check-night.mjs ${NIGHT})`);
  });
  it('checks stored: applied by result, not applied, still running, and how many paid nothing', () => {
    expect(wakeScriptLineOf(countOf(QUIET.checks))).toBe(`checks      stored 1: applied 1 (quiet 1), not applied 0, still running 0; paid nothing 1 of 1; more: node scripts/plan-check-night.mjs ${NIGHT}`);
    const many = countOf([
      QUIET.checks[0], PAID.checks[0], ENDED.checks[0],
      variantOf(QUIET.checks[0], 'plan-na', (d) => { Object.assign(d, { applied: false, notApplied: 'plan_gone' }); }),
      runningOf('plan-r', MORNING - 1_000),
    ]);
    expect(wakeScriptLineOf(many)).toBe(`checks      stored 5: applied 3 (quiet 2, wrong_if 1), not applied 1, still running 1; paid nothing 2 of 3; more: node scripts/plan-check-night.mjs ${NIGHT}`);
    // stored, and none applied yet
    expect(wakeScriptLineOf(countOf([runningOf('plan-r', MORNING - 1_000)]))).toBe(`checks      stored 1: applied 0 (none), not applied 0, still running 1; paid nothing 0 of 0; more: node scripts/plan-check-night.mjs ${NIGHT}`);
  });
});

/** Every text VALUE in a document, however deep (a field's name is the code's own word, not the player's). */
function textsOf(v, out = []) {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => textsOf(x, out));
  else if (v !== null && typeof v === 'object') Object.values(v).forEach((x) => textsOf(x, out));
  return out;
}

describe('THE PRIVACY ROWS: nothing of a player is printed', () => {
  const printedOf = (checks, woken) => {
    const s = countOf(checks, woken);
    return [...checkLinesOf(s, { runLeft: true }), ...checkLinesOf(s, { runLeft: false }), wakeScriptLineOf(s)];
  };
  it('the real paid check: no player, no plan, no stock, no id, no headline, no address, no line a player reads', () => {
    const doc = PAID.checks[0];
    const printed = printedOf(PAID.checks, { ok: true, plans: [{ planId: PLANTED_PLAN, userId: PLANTED_PLAYER, wakeIds: ['w'], reasons: ['check_date'], since: NIGHT, late: false }], unreadable: [] }).join('\n');
    // the row stands on a check that holds all of these
    expect(doc.userId).toBe(PLANTED_PLAYER);
    expect(doc.planId).toBe(PLANTED_PLAN);
    expect(doc.symbol).toBe('DE');
    expect(doc.record.inputs.news.items.map((i) => i.title)).toEqual(expect.arrayContaining([expect.stringContaining('Deere (NYSE: DE) raises its outlook')]));
    expect(doc.record.line.text.length).toBeGreaterThan(10);
    for (const never of [PLANTED_PLAN, PLANTED_PLAYER, 'PLANTED', 'Deere', 'reuters', 'example.com', 'https://', doc.checkId, doc.updateId, doc.claim.runId, doc.record.line.text]) expect(printed).not.toContain(never);
    expect(printed).not.toMatch(/\bDE\b/);
    // every text of the stored check that is 12 characters or longer (an id, a title, an address, a time, a hash, a
    // line): none is printed. This check holds no gap, so no code that long is owed to a line; the one exception is a
    // result's own name, which every summary prints as a label.
    const long = [...new Set(textsOf(doc).filter((t) => t.length >= 12 && !CHECK_RESULTS.includes(t)))];
    expect(long.length).toBeGreaterThan(40);
    for (const t of long) expect(printed, t).not.toContain(t);
  });
  it('a stored check whose EVERY text field is planted: none of it is printed; what is not a code is counted as "other"', () => {
    // every text, at every depth, becomes a planted phrase (words with spaces: never a code), but the four fields that
    // make a document a check of this night at all
    let n = 0;
    const KEEP = new Set(['schema', 'night', 'state', 'checkId']);
    const plant = (v, top = false) => {
      if (typeof v === 'string') { n += 1; return `PLANTED secret words ${n}`; }
      if (Array.isArray(v)) return v.map((x) => plant(x));
      if (v !== null && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, top && KEEP.has(k) ? x : plant(x)]));
      return v;
    };
    const rich = variantOf(PAID.checks[0], 'plan-rich', (d) => {
      d.lateWakes = [{ wakeId: 'w1', reason: 'unusual_move', openedNight: NIGHT }];
      d.record.gaps = [{ code: 'reading_not_finished', why: 'model_error', symbol: 'DE' }];
      d.record.paid.push({ step: 'two', called: false, refusedReservation: 'month_limit', failed: null });
      d.record.items = [{ kind: 'headline', title: 'A headline', publication: 'Reuters', quote: 'word for word' }];
      d.record.refusedClaim = { code: 'quote_not_in_item', length: 31, hash: 'abc' };
      d.sheet = { ok: false, code: 'night_not_complete' };
      d.steps.one.ledger = 'op_closed';
    });
    const applied = plant(rich, true);
    const gap = { ...plant(variantOf(rich, 'plan-rich-gap'), true), result: 'data_gap' };
    const notApplied = { ...plant(variantOf(rich, 'plan-rich-na'), true), applied: false };
    const running = { ...plant(runningOf('plan-rich-run', MORNING - CLAIM_STALE_MS), true) };
    const woken = { ok: true, plans: [{ planId: 'PLANTED secret plan', userId: 'PLANTED secret player', wakeIds: ['PLANTED secret wake'], reasons: ['PLANTED secret reason'], since: NIGHT, late: true }], unreadable: [{ wakeId: 'PLANTED secret wake 2' }] };
    expect(n).toBeGreaterThan(150);
    const s = countOf([applied, gap, notApplied, running], woken);
    // the planted texts were counted, as "other", wherever a code was expected
    expect(s).toMatchObject({
      // (a late wake on each of the three finished checks; the running one holds none)
      applied: 2, notApplied: { other: 1 }, running: 1, gapReasons: { other: 1 }, lateWakes: { other: 3 }, wokenBy: { other: 2 },
      gaps: { 'other:other': 2 }, reservationsRefused: { other: 2 }, sheetNotStored: { other: 2 }, results: { other: 1, data_gap: 1 },
    });
    // a step whose own state is planted is not a settled step, so it is no refused settlement (the row below plants the
    // ledger's code alone)
    expect(s.settleRefused).toEqual({});
    const printed = printedOf([applied, gap, notApplied, running], woken).join('\n');
    expect(printed).not.toContain('PLANTED');
    expect(printed).not.toContain('secret');
    expect(printed).toContain('other');
    // and the summary object itself holds none of it either: only counts under code names
    expect(JSON.stringify(s)).not.toContain('PLANTED');
  });
  it.each([
    ['the result\'s reason', (d) => { Object.assign(d, { result: 'data_gap', reason: 'Deere told dealers to wait' }); }, 'gapReasons'],
    ['why it was not applied', (d) => { Object.assign(d, { applied: false, notApplied: 'the player stopped it' }); }, 'notApplied'],
    ['a gap\'s why', (d) => { d.record.gaps = [{ code: 'reading_not_finished', why: 'the model said: sell now' }]; }, 'gaps'],
    ['why no update was sent', (d) => { Object.assign(d, { updateId: null, updateNotSent: 'a line with words' }); }, 'updatesNotSent'],
    ['a step\'s failure', (d) => { d.record.paid = [{ step: 'one', called: true, failed: 'Error: request to https://x/y?api_token=abc failed' }]; }, 'stepsFailed'],
    ['a refused reservation', (d) => { d.record.paid = [{ step: 'one', called: false, refusedReservation: 'limit reached for player-one' }]; }, 'reservationsRefused'],
    ['a late wake\'s reason', (d) => { d.lateWakes = [{ wakeId: 'w', reason: 'woken for Deere' }]; }, 'lateWakes'],
    ['a woken reason', (d) => { d.record.wokenBy = ['because of Deere']; }, 'wokenBy'],
    ['the fact sheet\'s code', (d) => { d.sheet = { ok: false, code: 'no sheet for Deere' }; }, 'sheetNotStored'],
    ['a settlement\'s refusal', (d) => { d.steps = { one: { state: 'settled', lost: false, costUnknown: false, ledger: 'refused for player-one' } }; }, 'settleRefused'],
    ['a code longer than a code is', (d) => { Object.assign(d, { result: 'data_gap', reason: 'x'.repeat(61) }); }, 'gapReasons'],
  ])('free text where a code belongs (%s) is counted as "other" and never printed', (_name, change, field) => {
    const doc = variantOf(QUIET.checks[0], 'plan-free', change);
    const s = countOf([doc]);
    expect(Object.keys(s[field]).some((k) => k.split(':').includes('other'))).toBe(true);
    const printed = printedOf([doc], { ok: true, plans: [], unreadable: [] }).join('\n');
    for (const never of ['Deere', 'player-one', 'api_token', 'sell now', 'stopped', 'a line with words', 'x'.repeat(61)]) expect(printed).not.toContain(never);
  });
  it('planted: a code the code wrote IS printed, so the rows above can fail', () => {
    const doc = variantOf(QUIET.checks[0], 'plan-code', (d) => { Object.assign(d, { result: 'data_gap', reason: 'month_limit' }); });
    expect(printedOf([doc], { ok: true, plans: [], unreadable: [] }).join('\n')).toContain('by reason: month_limit 1');
  });
});

describe('is a run of the job still to come for a night', () => {
  it('the schedule is the one in vercel.json', () => {
    expect(CHECK_RUN_SCHEDULE).toEqual({ everyMinutes: 5, hour: 13, days: [2, 3, 4, 5, 6], runs: 12 });
    const vercel = JSON.parse(readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
    const entries = vercel.crons.filter((c) => c.path === '/api/cron/plan-check');
    expect(entries).toEqual([{ path: '/api/cron/plan-check', schedule: `*/${CHECK_RUN_SCHEDULE.everyMinutes} ${CHECK_RUN_SCHEDULE.hour} * * ${CHECK_RUN_SCHEDULE.days[0]}-${CHECK_RUN_SCHEDULE.days.at(-1)}` }]);
    // every five minutes of one hour is twelve runs
    expect(60 / CHECK_RUN_SCHEDULE.everyMinutes).toBe(CHECK_RUN_SCHEDULE.runs);
  });
  it.each([
    ['Saturday 19 Dec, an hour before the first run', '2026-12-19T12:00:00.000Z', '2026-12-18', true],
    ['Saturday, between the first run and the second', '2026-12-19T13:02:00.000Z', '2026-12-18', true],
    ['Saturday, one second before the last run', '2026-12-19T13:54:59.000Z', '2026-12-18', true],
    ['Saturday, at the last run\'s own minute: none is left after it', '2026-12-19T13:55:00.000Z', '2026-12-18', false],
    ['Saturday, a minute after the last run', '2026-12-19T13:56:00.000Z', '2026-12-18', false],
    ['Sunday: no run until Tuesday, and that one checks Monday night', '2026-12-20T12:00:00.000Z', '2026-12-18', false],
    ['the next Tuesday, asked about Friday night: that run checks Monday night', '2026-12-22T12:00:00.000Z', '2026-12-18', false],
    ['the next Tuesday, asked about Monday night', '2026-12-22T12:00:00.000Z', '2026-12-21', true],
    ['Friday night itself, an hour after the close: Saturday\'s runs are to come', '2026-12-18T22:00:00.000Z', '2026-12-18', true],
    ['a Thursday night, on Friday before the runs', '2026-12-18T12:00:00.000Z', '2026-12-17', true],
    ['a Thursday night, on Friday after the runs', '2026-12-18T14:00:00.000Z', '2026-12-17', false],
  ])('%s', (_name, iso, night, left) => {
    expect(checkRunLeftFor(night, Date.parse(iso))).toBe(left);
  });
  it('a night before a market holiday has runs on two mornings: Christmas Eve 2026 is checked on Friday and again reachable on Saturday', () => {
    // Friday 25 Dec 2026 has no session: Saturday's runs still find Thursday the 24th as the latest night
    expect(checkRunLeftFor('2026-12-24', Date.parse('2026-12-25T12:00:00.000Z'))).toBe(true);
    expect(checkRunLeftFor('2026-12-24', Date.parse('2026-12-25T14:00:00.000Z'))).toBe(true);
    expect(checkRunLeftFor('2026-12-24', Date.parse('2026-12-26T12:00:00.000Z'))).toBe(true);
    expect(checkRunLeftFor('2026-12-24', Date.parse('2026-12-26T14:00:00.000Z'))).toBe(false);
  });
});

describe('a real gap night', () => {
  // A FIRST check that ends as a gap leaves the plan's health as it was, `not_checked` (check.js). The plan model once
  // refused that health, so the one transaction threw, the check stayed `running` and every later run threw on it again.
  // These rows hold the whole path: the gap is applied, stored, counted by its reason, and its wakes are closed.
  it.each([
    ['the news read failed', { newsStatus: 503 }],
    ['the earnings read failed', { earningsStatus: 503 }],
  ])('a first check on a night when %s is applied as a gap, counted by its reason, and its wakes are closed', async (_name, vendorArgs) => {
    const { answer, checks, woken } = await nightAfter({ plan: planOfNight({ planId: 'plan-gap-real' }), vendor: vendorOf(vendorArgs) });
    expect(answer.outcomes).toEqual({ applied: 1 });
    expect(answer.results).toEqual({ data_gap: 1 });
    const s = countOf(checks, woken);
    expect(s).toMatchObject({ stored: 1, applied: 1, running: 0, paidNothing: 1, results: { data_gap: 1 } });
    // its reason is a code the code wrote, printed under its own name
    expect(Object.keys(s.gapReasons)).toHaveLength(1);
    expect(Object.keys(s.gapReasons)).not.toContain('other');
    expect(s.woken).toMatchObject({ plans: 0 });
  });
});

describe('a code is known by its shape: anything else is counted as "other", never printed', () => {
  const none = { ok: true, plans: [], unreadable: [] };
  const asReason = (reason) => variantOf(QUIET.checks[0], 'plan-shape', (d) => { Object.assign(d, { result: 'data_gap', reason }); });
  const printedOf = (doc) => { const s = countOf([doc], none); return [...checkLinesOf(s, { runLeft: true }), ...checkLinesOf(s, { runLeft: false }), wakeScriptLineOf(s)].join('\n'); };

  it.each([
    ['a player\'s id with a hyphen', 'player-one'],
    ['an id with capitals', 'k7QxPm2Zr'],
    ['one long run of letters and digits, as a database id is', 'u8f3a9c2e1b7d4a6f'],
    ['a word with more than three digits', 'plan_20261218'],
    ['a hash', 'a3f9c2e17b6d4f08'],
    ['a symbol', 'DE'],
    ['two colons', 'a:b:c'],
    ['an empty word', 'model__error'],
    ['a trailing underscore', 'month_limit_'],
    ['a space', 'month limit'],
    ['a dot, as a host or an address has', 'reuters.com'],
    ['a slash', 'ideaPlans/plan-1'],
    ['longer than a code is', 'x'.repeat(61)],
    ['not a text at all', 529],
  ])('%s is not a code', (_name, value) => {
    const doc = asReason(value);
    expect(countOf([doc], none).gapReasons).toEqual({ other: 1 });
    if (typeof value === 'string') expect(printedOf(doc)).not.toContain(value);
    expect(printedOf(doc)).toContain('by reason: other 1');
  });

  it.each(['month_limit', 'model_error_529', 'http_503', 'figures_not_out', 'reading_not_finished', 'earnings_per_share_only', 'not_run_plan_ended_by_code', 'out_of_time', 'search_failed', 'a'])('%s is a code, printed under its own name', (code) => {
    expect(printedOf(asReason(code))).toContain(`by reason: ${code} 1`);
  });

  it('a gap\'s code and its why are each held to the shape by themselves', () => {
    const doc = variantOf(QUIET.checks[0], 'plan-shape', (d) => { d.record.gaps = [{ code: 'reading_not_finished', why: 'player-one' }, { code: 'plan-PLANTED-7731', why: 'timeout' }, { code: 'news_not_read' }]; });
    expect(countOf([doc], none).gaps).toEqual({ 'reading_not_finished:other': 1, 'other:timeout': 1, news_not_read: 1 });
    expect(printedOf(doc)).not.toMatch(/player-one|PLANTED/);
  });

  it('every code the job itself can write for a check that is not applied, a result, a wake and a step passes the shape', () => {
    const codes = [...CHECK_NOT_APPLIED_CODES, ...CHECK_RESULTS, 'check_date', 'unusual_move', 'earnings_own', 'earnings_peer', 'call_lost', 'request_too_large', 'step_threw', 'no_answer', 'answer_unreadable', 'claim_refused', 'reservation_refused', 'month_limit', 'open_full', 'paid_calls_stopped', 'no_line', 'no_line_with_items', 'strained_quiet', 'night_not_complete', 'sheet_read_failed', 'not_stored', 'op_closed'];
    for (const code of codes) expect(countOf([asReason(code)], none).gapReasons, code).toEqual({ [code]: 1 });
  });
});

describe('the schedule is fixed in UTC: in daylight time the same runs are an hour later by the clock in Chicago, and "a run is left" is still right', () => {
  // US daylight time starts Sunday 14 Mar 2027. 13:00 to 13:55 UTC is 7:00 to 7:55 AM Central in winter and 8:00 to 8:55 AM
  // Central from then on; the market's close moves from 21:00 to 20:00 UTC, and the latest finished night at 13:00 UTC
  // is the day before either way.
  it.each([
    ['Friday 12 Mar 2027, the last winter-time morning, before the runs: Thursday night', '2027-03-12T12:00:00.000Z', '2027-03-11', true],
    ['Tuesday 16 Mar 2027, the first daylight-time runs, before them: Monday night', '2027-03-16T12:00:00.000Z', '2027-03-15', true],
    ['the same morning, one second before the last run', '2027-03-16T13:54:59.000Z', '2027-03-15', true],
    ['the same morning, at the last run\'s own minute', '2027-03-16T13:55:00.000Z', '2027-03-15', false],
    ['Monday 15 Mar 2027 (no run on a Monday), asked about Friday night: Saturday\'s runs were its last', '2027-03-15T12:00:00.000Z', '2027-03-12', false],
    ['Saturday 13 Mar 2027, before the runs: Friday night', '2027-03-13T12:00:00.000Z', '2027-03-12', true],
    ['Monday 15 Mar 2027, 20:30 UTC, half an hour after the daylight-time close: Tuesday\'s runs check tonight', '2027-03-15T20:30:00.000Z', '2027-03-15', true],
    ['Monday 15 Mar 2027, 19:30 UTC, before the close: tonight has not closed, and Tuesday\'s runs will still check it', '2027-03-15T19:30:00.000Z', '2027-03-15', true],
  ])('%s', (_name, iso, night, left) => {
    expect(checkRunLeftFor(night, Date.parse(iso))).toBe(left);
  });
});
