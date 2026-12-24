// api/_utils/setupScan/dv1.run.test.js
//
// Beta task 5.2, session 4 — THE JOB WITH ITS FIRST TWO FAMILIES, on the real run, store and plans (the register whole, with
// the third, is ct1.run.test.js's, session 5), over the small world of __fixtures__/dv1World.js (and scanWorld.js's, for
// `tf1`). A row for every stock and kind, the cases followed to their endings, the catch-up, sameness, and that a second
// family changes nothing of the first. The pattern is dv1.test.js's.

import { describe, it, expect, vi } from 'vitest';
import { DV1 } from './dv1.js';
import { FAMILIES } from './families.js';
import { planNight } from './night.js';
import { readCases, readLatestNight, readRow } from './reader.js';
import { TF1 } from './row.js';
import { sessionsBack } from './source.js';
import { MIN_COMPLETED_BARS } from '../setupEvaluator/thresholds.js';
import { DV1_STOCKS, DV1_WORLD, fundBars, TURN, turnBars } from './__fixtures__/dv1World.js';
import { killAt, MINE, reveal, run, stored, worldTo } from './__fixtures__/scanRun.js';
import { COMPUTED_AT, factsOf, historyFrom, nightsTo, sessionsAfter } from './__fixtures__/scanBars.js';
import { morningAfter, NIGHTS, S, STOCKS } from './__fixtures__/scanWorld.js';

vi.setConfig({ testTimeout: 60_000 });

const both = { stocks: DV1_STOCKS, families: FAMILIES.slice(0, 2) };
const alone = (i) => ({ stocks: DV1_STOCKS, families: FAMILIES.slice(i, i + 1) });
const UP = (family, nights) => ({ family, status: 'up_to_date', finished: nights, next: null });
/** Everything stored of one family, by collection and id. */
const only = (db, family) => Object.fromEntries(MINE.map((c) => [c, Object.fromEntries(Object.entries(db.all(c)).filter(([id]) => id === family || id.endsWith(`_${family}`)))]));
const rowsOn = (db, night) => Object.fromEntries(DV1_STOCKS.map((s) => [s, db.peek(`setupScanRows/${night}_${s}_dv1`)]));

describe('one night', () => {
  it('a row for every stock of the list, each answer and each kind; a case for each setup and for nothing else', async () => {
    const db = worldTo(S, DV1_WORLD);
    const { answer, reports } = await run(db, morningAfter(S), both);
    expect([answer.families, reports]).toEqual([[UP('tf1', [S]), UP('dv1', [S])], []]);
    const rows = rowsOn(db, S);
    expect(Object.fromEntries(DV1_STOCKS.map((s) => [s, rows[s].answer === 'not_judged' ? rows[s].why : rows[s].failed ?? rows[s].answer]))).toEqual({
      AMD: 'setup', BAC: 'below_average_lagging', CSCO: 'setup', GS: 'lagging_sector', IBM: 'setup', MSFT: 'already_above', NVDA: 'split_in_window', ORCL: 'below_average', WFC: 'missing_bar',
    });
    expect([rows.CSCO.levels.target, rows.IBM.levels.target, rows.IBM.levels.targetWhy]).toEqual([104, null, 'prior_high_not_above_close']);
    expect(Object.keys(db.all('setupScanCases'))).toEqual(['AMD', 'CSCO', 'IBM'].map((s) => `${S}_${s}_dv1`));
    expect(db.peek(`setupScanNights/${S}_dv1`)).toMatchObject({ versions: DV1.versions(), rows: { setup: 3, nothing_yet: 4, not_judged: 2 }, setupsByPattern: { first_close_above_average: 3 } });
  });
  it('the read door gives them by the family\'s name', async () => {
    const db = worldTo(S, DV1_WORLD);
    await run(db, morningAfter(S), both);
    expect((await readRow(db, 'dv1', 'CSCO')).row).toEqual(db.peek(`setupScanRows/${S}_CSCO_dv1`));
    expect((await readRow(db, 'tf1', 'CSCO')).row).toEqual(db.peek(`setupScanRows/${S}_CSCO_tf1`));
    expect(await readCases(db, 'dv1', 'CSCO')).toEqual({ night: S, open: [db.peek(`setupScanCases/${S}_CSCO_dv1`)], notFollowed: [], finished: [] });
    expect(await readLatestNight(db, 'dv1')).toEqual({ night: S, finishedAt: db.peek(`setupScanNights/${S}_dv1`).at });
  });
});

describe('the nights after', () => {
  it('its cases are followed as `tf1`\'s are: the fill check the next morning, the stop by its own rule, the time limit; the one with no target never', async () => {
    const db = worldTo(NIGHTS.at(-1), DV1_WORLD);
    await run(db, morningAfter(NIGHTS.at(-1)), both);
    const of = (s) => db.peek(`setupScanCases/${S}_${s}_dv1`);
    expect(of('CSCO')).toMatchObject({ followed: true, fillCheck: { session: NIGHTS[1], result: 'passed', price: 97.5 }, ending: { kind: 'stop', session: NIGHTS[3], holdSessions: 2, stopCloseOn: NIGHTS[3], sale: { session: NIGHTS[4], price: 90.5 } } });
    expect(of('CSCO').ending.sale.perRisk).toBeCloseTo((90.5 - 97.5) / (97.5 - TURN.stop), 12);
    expect(of('AMD')).toMatchObject({ followed: true, ending: { kind: 'time_limit', session: NIGHTS[11], holdSessions: 10, stopCloseOn: null } }); // ten sessions after the entry session
    expect(of('IBM')).toMatchObject({ followed: false, notFollowedWhy: 'close_check', fillCheck: null, ending: null });
  });
  it('it waits for its own 51 sessions and no more: a night 51 back that is not complete holds it, one 52 back holds the first family alone', async () => {
    const window = sessionsBack(S, MIN_COMPLETED_BARS);
    const after = async (i) => {
      const db = worldTo(S, DV1_WORLD);
      db.put(`dailyBarNights/${window[i]}`, { ...db.peek(`dailyBarNights/${window[i]}`), status: 'partial' });
      return (await run(db, morningAfter(S), both)).answer.families.map((f) => [f.family, f.status, f.finished]);
    };
    expect(await after(DV1.sessions - 1)).toEqual([['tf1', 'waiting', []], ['dv1', 'waiting', []]]);
    expect(await after(DV1.sessions)).toEqual([['tf1', 'waiting', []], ['dv1', 'up_to_date', [S]]]);
  });
  it('a close exactly at the stop does not stop it, one ten-thousandth under it does', async () => {
    const endOf = async (close) => {
      const world = { ...DV1_WORLD, bars: { ...DV1_WORLD.bars, CSCO: DV1_WORLD.bars.CSCO.map((b) => (b.date === NIGHTS[3] ? { ...b, close } : b)) } };
      const db = worldTo(NIGHTS[5], world);
      await run(db, morningAfter(NIGHTS[5]), alone(1));
      return db.peek(`setupScanCases/${S}_CSCO_dv1`).ending?.stopCloseOn ?? null;
    };
    expect([await endOf(91.646), await endOf(91.6459)]).toEqual([NIGHTS[4], NIGHTS[3]]); // at the stop it is the next session's close, 90.2, that ends it
  });
  it('fourteen nights caught up in one run are what fourteen runs write, each seeing only what was kept by its morning', async () => {
    const at = morningAfter(NIGHTS.at(-1)); // one clock for both, so only what each run could see differs
    const nightly = worldTo(S, DV1_WORLD);
    for (const night of NIGHTS) { reveal(nightly, night, DV1_WORLD); expect((await run(nightly, at, both)).answer.families.map((f) => f.finished)).toEqual([[night], [night]]); }
    const once = worldTo(NIGHTS.at(-1), DV1_WORLD);
    expect((await run(once, at, both)).answer.families).toEqual([UP('tf1', [...NIGHTS]), UP('dv1', [...NIGHTS])]);
    expect(stored(nightly) === stored(once)).toBe(true);
  });
});

describe('the same night is the same rows', () => {
  it('run again, nothing is written; from nothing again, the same bytes; and whatever the order and the parts the stocks come in', async () => {
    const at = morningAfter(NIGHTS[2]);
    const db = worldTo(NIGHTS[2], DV1_WORLD);
    await run(db, at, both);
    const first = stored(db);
    const writes = db.log.writes;
    expect((await run(db, at, both)).answer.families).toEqual([UP('tf1', []), UP('dv1', [])]);
    expect([db.log.writes, stored(db) === first]).toEqual([writes, true]);
    for (const over of [{}, { stocks: [...DV1_STOCKS].reverse(), stocksAtOnce: 4 }, { stocks: ['ORCL', 'AMD', 'WFC', 'IBM', 'GS', 'MSFT', 'BAC', 'CSCO', 'NVDA'], stocksAtOnce: 200 }]) {
      const again = worldTo(NIGHTS[2], DV1_WORLD);
      await run(again, at, { ...both, ...over });
      expect(stored(again) === first).toBe(true);
    }
  });
  it('killed at any write, the next run ends with what one clean run writes', async () => {
    const at = morningAfter(NIGHTS[1]);
    const clean = worldTo(NIGHTS[1], DV1_WORLD);
    await run(clean, at, both);
    const whole = stored(clean);
    const total = clean.log.writes;
    for (let k = 1; k < total; k += 5) {
      const db = worldTo(NIGHTS[1], DV1_WORLD);
      killAt(db, k);
      await run(db, at, both);
      db.hooks.beforeWrite = null;
      await run(db, at, both);
      expect(stored(db) === whole, `killed at write ${k}`).toBe(true);
    }
  });
});

describe('`tf1` is untouched beside it', () => {
  it('its rows, cases, nights and series are, field for field and in the same order, what it writes alone: on its own world and on this one', async () => {
    for (const [stocks, world] of [[STOCKS, undefined], [DV1_STOCKS, DV1_WORLD]]) {
      const at = morningAfter(NIGHTS.at(-1));
      const [with2, with1] = [worldTo(NIGHTS.at(-1), world), worldTo(NIGHTS.at(-1), world)];
      await run(with2, at, { stocks, families: FAMILIES });
      await run(with1, at, { stocks, families: FAMILIES.slice(0, 1) });
      expect(JSON.stringify(only(with2, 'tf1'))).toBe(JSON.stringify(only(with1, 'tf1')));
      expect(Object.keys(only(with2, 'dv1').setupScanRows)).toHaveLength(stocks.length * NIGHTS.length);
    }
  });
  it('the bars are read once for both families, not once for each', async () => {
    const reads = async (families) => { const db = worldTo(S, DV1_WORLD); await run(db, morningAfter(S), { stocks: DV1_STOCKS, families }); return db.log.order.filter((l) => l.startsWith('read dailyBars/')).length; };
    expect(await reads(FAMILIES)).toBe(await reads(FAMILIES.slice(0, 1)));
  });
  it('a case is followed by its own family\'s rule: one whose levels are the other\'s is refused and named', () => {
    const session = S;
    const stocks = [{ symbol: 'CSCO', history: historyFrom('CSCO', DV1_WORLD.bars.CSCO), fundHistory: historyFrom('XLK', DV1_WORLD.bars.XLK), facts: factsOf(session) }];
    const planOn = (night, held, rules, facts) => planNight({ session: night, lastFinished: night === S ? null : S, stocks: stocks.map((s) => ({ ...s, facts })), factsSource: 'stored', nights: nightsTo(NIGHTS[1]), held, outcomes: true, computedAt: COMPUTED_AT, reconstruction: false, rules });
    const [kase] = planOn(S, { rows: new Map(), cases: new Map() }, DV1, factsOf(S)).cases;
    const heldBy = (k) => ({ rows: new Map(), cases: new Map([[k.id, k]]) });
    expect(planOn(NIGHTS[1], heldBy(kase), DV1, factsOf(NIGHTS[1]))).toMatchObject({ refused: [], fillChecks: [{ id: kase.id, followed: true }] });
    const other = { ...kase, levels: { ...kase.levels, rule: TF1.levelsRule } };
    expect(planOn(NIGHTS[1], heldBy(other), DV1, factsOf(NIGHTS[1])).refused).toEqual([{ id: kase.id, why: 'levels_of_another_rule' }]);
    expect(planOn(NIGHTS[1], heldBy(kase), TF1, factsOf(NIGHTS[1])).refused).toEqual([{ id: kase.id, why: 'levels_of_another_rule' }]);
  });
});

describe('the held-back dates (Astra, 21 Dec 2026)', () => {
  it.each(['2026-09-25', '2026-11-02', '2026-12-18'])('a case of `dv1` found on %s: the plan refuses to follow it, and no outcome is made', (signal) => {
    const [next] = sessionsAfter(signal, 1);
    const bars = turnBars(signal);
    const planOn = (night, held, outcomes, lastFinished) => planNight({
      session: night, lastFinished, nights: nightsTo(next), held, outcomes, factsSource: 'computed', computedAt: COMPUTED_AT, reconstruction: true, rules: DV1,
      stocks: [{ symbol: 'CSCO', history: historyFrom('CSCO', [{ ...bars[0], date: next, open: 97.5 }, ...bars]), fundHistory: historyFrom('XLK', [{ ...fundBars(signal)[0], date: next }, ...fundBars(signal)]), facts: factsOf(night) }],
    });
    const [kase] = planOn(signal, { rows: new Map(), cases: new Map() }, false, null).cases;
    expect([kase.signalSession, kase.closeCheck.passed, kase.followed]).toEqual([signal, true, null]);
    const held = { rows: new Map(), cases: new Map([[kase.id, kase]]) };
    expect(() => planOn(next, held, true, signal)).toThrow(/outcome/i);
    expect(planOn(next, held, false, signal)).toMatchObject({ fillChecks: [], endings: [] });
  });
});
