// api/_utils/setupScan/ct1.run.test.js
//
// Beta task 5.2, session 5 — THE JOB WITH ITS THREE FAMILIES: the register as it is, on the real run, store and plans, over the
// small world of __fixtures__/ct1World.js (and the two earlier worlds, for what the third family leaves untouched). A row for
// every stock and kind, the cases followed to their endings, the catch-up, sameness, that a third family changes nothing of
// the first two, and that the families fail apart (rule 9). The pattern is ct1.test.js's.

import { describe, it, expect, vi } from 'vitest';
import { CT1 } from './ct1.js';
import { DV1 } from './dv1.js';
import { FAMILIES } from './families.js';
import { planNight } from './night.js';
import { readCases, readLatestNight, readRow } from './reader.js';
import { TF1 } from './row.js';
import { sessionsBack } from './source.js';
import { CT1_STOCKS, CT1_WORLD, DIP, dipBars } from './__fixtures__/ct1World.js';
import { DV1_STOCKS, DV1_WORLD } from './__fixtures__/dv1World.js';
import { AWAY, killAt, MINE, reveal, run, stored, storeFailingFor, worldTo } from './__fixtures__/scanRun.js';
import { COMPUTED_AT, factsOf, historyFrom, nightsTo, sessionsAfter } from './__fixtures__/scanBars.js';
import { morningAfter, NIGHTS, S, STOCKS } from './__fixtures__/scanWorld.js';

vi.setConfig({ testTimeout: 90_000 });

const NAMES = ['tf1', 'dv1', 'ct1'];
const all = { stocks: CT1_STOCKS, families: FAMILIES };
const alone = (i) => ({ stocks: CT1_STOCKS, families: FAMILIES.slice(i, i + 1) });
const UP = (family, nights) => ({ family, status: 'up_to_date', finished: nights, next: null });
/** Everything stored of one family, by collection and id. */
const only = (db, family) => Object.fromEntries(MINE.map((c) => [c, Object.fromEntries(Object.entries(db.all(c)).filter(([id]) => id === family || id.endsWith(`_${family}`)))]));
const rowsOn = (db, night) => Object.fromEntries(CT1_STOCKS.map((s) => [s, db.peek(`setupScanRows/${night}_${s}_ct1`)]));

describe('the register', () => {
  it('holds three families, and the third is this one', () => {
    expect([FAMILIES.map((f) => f.family), FAMILIES[2].versions()]).toEqual([NAMES, CT1.versions()]);
  });
});

describe('one night', () => {
  it('a row for every stock of the list, each answer and each kind; a case for each setup and for nothing else', async () => {
    const db = worldTo(S, CT1_WORLD);
    const { answer, reports } = await run(db, morningAfter(S), all);
    expect([answer, reports]).toEqual([{ ok: true, target: S, families: NAMES.map((f) => UP(f, [S])), tookMs: 0 }, []]);
    const rows = rowsOn(db, S);
    expect(Object.fromEntries(CT1_STOCKS.map((s) => [s, rows[s].answer === 'not_judged' ? rows[s].why : rows[s].failed ?? rows[s].answer]))).toEqual({
      AMD: 'setup', BAC: 'quiet_volume', CSCO: 'setup', GS: 'unusable_volume', IBM: 'setup', MSFT: 'no_reclaim', NVDA: 'split_in_window', ORCL: 'no_undercut', WFC: 'missing_bar',
    });
    expect(Object.fromEntries(CT1_STOCKS.map((s) => [s, rows[s].answer]))).toEqual({ AMD: 'setup', BAC: 'nothing_yet', CSCO: 'setup', GS: 'not_judged', IBM: 'setup', MSFT: 'nothing_yet', NVDA: 'not_judged', ORCL: 'nothing_yet', WFC: 'not_judged' });
    expect([rows.CSCO.levels.target, rows.CSCO.levels.stop, rows.IBM.levels.target, rows.IBM.levels.targetWhy]).toEqual([DIP.sma, DIP.stop, null, 'average_not_above_close']);
    expect([rows.CSCO.readings['ct1/trend'].value, rows.IBM.readings['ct1/trend'].value]).toEqual(['downtrend', 'uptrend']);
    expect(Object.keys(db.all('setupScanCases')).filter((id) => id.endsWith('_ct1'))).toEqual(['AMD', 'CSCO', 'IBM'].map((s) => `${S}_${s}_ct1`));
    expect(db.peek(`setupScanNights/${S}_ct1`)).toMatchObject({
      versions: CT1.versions(), rows: { total: 9, setup: 3, nothing_yet: 3, not_judged: 3 }, setupsByPattern: { failed_breakdown_reclaim: 3 },
      notJudgedByReason: { missing_bar: 1, split_in_window: 1, unusable_volume: 1 }, casesMade: 3,
    });
    expect(db.peek('setupScanState/ct1')).toMatchObject({ family: 'ct1', floor: S, lastFinished: S, waiting: null, versions: CT1.versions() });
  });
  it('the read door gives them by the family\'s name', async () => {
    const db = worldTo(S, CT1_WORLD);
    await run(db, morningAfter(S), all);
    for (const family of NAMES) expect((await readRow(db, family, 'CSCO')).row).toEqual(db.peek(`setupScanRows/${S}_CSCO_${family}`));
    expect(await readCases(db, 'ct1', 'CSCO')).toEqual({ night: S, open: [db.peek(`setupScanCases/${S}_CSCO_ct1`)], notFollowed: [], finished: [] });
    expect(await readLatestNight(db, 'ct1')).toEqual({ night: S, finishedAt: db.peek(`setupScanNights/${S}_ct1`).at });
  });
});

describe('the nights after', () => {
  it('its cases are followed as the others\' are: the fill check the next morning, the stop by its own rule, the time limit; the one with no target never', async () => {
    const db = worldTo(NIGHTS.at(-1), CT1_WORLD);
    await run(db, morningAfter(NIGHTS.at(-1)), all);
    const of = (s) => db.peek(`setupScanCases/${S}_${s}_ct1`);
    expect(of('CSCO')).toMatchObject({ followed: true, fillCheck: { session: NIGHTS[1], result: 'passed', price: 50.3 }, ending: { kind: 'stop', session: NIGHTS[3], holdSessions: 2, stopCloseOn: NIGHTS[3], sale: { session: NIGHTS[4], price: 47.2 } } });
    expect(of('CSCO').ending.sale.perRisk).toBeCloseTo((47.2 - 50.3) / (50.3 - DIP.stop), 12);
    expect(of('AMD')).toMatchObject({ followed: true, ending: { kind: 'time_limit', session: NIGHTS[11], holdSessions: 10, stopCloseOn: null } }); // ten sessions after the entry session
    expect(of('IBM')).toMatchObject({ followed: false, notFollowedWhy: 'close_check', closeCheck: { passed: false, failed: ['no_target'] }, fillCheck: null, ending: null });
    // both levels were fixed on the signal night: the later rows of the same stock moved nothing of the case
    expect([of('CSCO').levels.stop, of('CSCO').levels.target, of('AMD').levels.stop, of('AMD').levels.target]).toEqual([DIP.stop, DIP.sma, DIP.stop, DIP.sma]);
  });
  it('it waits for its own 55 sessions, as the first family does, and the second for its 51', async () => {
    const window = sessionsBack(S, CT1.sessions);
    const after = async (i) => {
      const db = worldTo(S, CT1_WORLD);
      db.put(`dailyBarNights/${window[i]}`, { ...db.peek(`dailyBarNights/${window[i]}`), status: 'partial' });
      return (await run(db, morningAfter(S), all)).answer.families.map((f) => [f.family, f.status, f.finished]);
    };
    expect(await after(DV1.sessions - 1)).toEqual([['tf1', 'waiting', []], ['dv1', 'waiting', []], ['ct1', 'waiting', []]]);
    expect(await after(CT1.sessions - 1)).toEqual([['tf1', 'waiting', []], ['dv1', 'up_to_date', [S]], ['ct1', 'waiting', []]]);
  });
  it('a close exactly at the stop does not stop it, one ten-thousandth under it does', async () => {
    const endOf = async (close) => {
      const world = { ...CT1_WORLD, bars: { ...CT1_WORLD.bars, CSCO: CT1_WORLD.bars.CSCO.map((b) => (b.date === NIGHTS[3] ? { ...b, close } : b)) } };
      const db = worldTo(NIGHTS[5], world);
      await run(db, morningAfter(NIGHTS[5]), alone(2));
      return db.peek(`setupScanCases/${S}_CSCO_ct1`).ending?.stopCloseOn ?? null;
    };
    expect([await endOf(47.975), await endOf(47.9749)]).toEqual([NIGHTS[4], NIGHTS[3]]); // at the stop it is the next session's close, 47, that ends it
  });
  it('fourteen nights caught up in one run are what fourteen runs write, each seeing only what was kept by its morning', async () => {
    const at = morningAfter(NIGHTS.at(-1)); // one clock for both, so only what each run could see differs
    const nightly = worldTo(S, CT1_WORLD);
    for (const night of NIGHTS) { reveal(nightly, night, CT1_WORLD); expect((await run(nightly, at, all)).answer.families.map((f) => f.finished)).toEqual([[night], [night], [night]]); }
    const once = worldTo(NIGHTS.at(-1), CT1_WORLD);
    expect((await run(once, at, all)).answer.families).toEqual(NAMES.map((f) => UP(f, [...NIGHTS])));
    expect(stored(nightly) === stored(once)).toBe(true);
  });
  it('a family added later catches itself up from the floor, and the two that were there do nothing again (rule 6)', async () => {
    const db = worldTo(NIGHTS[3], CT1_WORLD);
    const at = morningAfter(NIGHTS[3]);
    await run(db, at, { stocks: CT1_STOCKS, families: FAMILIES.slice(0, 2) });
    const [before, writes] = [JSON.stringify([only(db, 'tf1'), only(db, 'dv1')]), db.log.writes];
    expect((await run(db, at, all)).answer.families).toEqual([UP('tf1', []), UP('dv1', []), UP('ct1', NIGHTS.slice(0, 4))]);
    expect([JSON.stringify([only(db, 'tf1'), only(db, 'dv1')]) === before, db.log.writes > writes]).toEqual([true, true]);
    // and what it wrote is what it writes when it was there from the first night
    const whole = worldTo(NIGHTS[3], CT1_WORLD);
    await run(whole, at, all);
    expect(JSON.stringify(only(db, 'ct1'))).toBe(JSON.stringify(only(whole, 'ct1')));
  });
});

describe('the same night is the same rows', () => {
  it('run again, nothing is written; from nothing again, the same bytes; and whatever the order and the parts the stocks come in', async () => {
    const at = morningAfter(NIGHTS[2]);
    const db = worldTo(NIGHTS[2], CT1_WORLD);
    await run(db, at, all);
    const first = stored(db);
    const writes = db.log.writes;
    expect((await run(db, at, all)).answer.families).toEqual(NAMES.map((f) => UP(f, [])));
    expect([db.log.writes, stored(db) === first]).toEqual([writes, true]);
    for (const over of [{}, { stocks: [...CT1_STOCKS].reverse(), stocksAtOnce: 4 }, { stocks: ['ORCL', 'AMD', 'WFC', 'IBM', 'GS', 'MSFT', 'BAC', 'CSCO', 'NVDA'], stocksAtOnce: 200 }, { families: [...FAMILIES].reverse() }]) {
      const again = worldTo(NIGHTS[2], CT1_WORLD);
      await run(again, at, { ...all, ...over });
      expect(stored(again) === first).toBe(true);
    }
  });
  it('killed at any write, the next run ends with what one clean run writes', async () => {
    const at = morningAfter(NIGHTS[1]);
    const clean = worldTo(NIGHTS[1], CT1_WORLD);
    await run(clean, at, all);
    const whole = stored(clean);
    const total = clean.log.writes;
    for (let k = 1; k < total; k += 7) {
      const db = worldTo(NIGHTS[1], CT1_WORLD);
      killAt(db, k);
      await run(db, at, all);
      db.hooks.beforeWrite = null;
      await run(db, at, all);
      expect(stored(db) === whole, `killed at write ${k}`).toBe(true);
    }
  });
});

describe('`tf1` and `dv1` are untouched beside it', () => {
  it('their rows, cases, nights and series are, field for field and in the same order, what the two write without it: on each of the three worlds', async () => {
    for (const [stocks, world] of [[STOCKS, undefined], [DV1_STOCKS, DV1_WORLD], [CT1_STOCKS, CT1_WORLD]]) {
      const at = morningAfter(NIGHTS.at(-1));
      const [with3, with2] = [worldTo(NIGHTS.at(-1), world), worldTo(NIGHTS.at(-1), world)];
      await run(with3, at, { stocks, families: FAMILIES });
      await run(with2, at, { stocks, families: FAMILIES.slice(0, 2) });
      for (const family of ['tf1', 'dv1']) expect(JSON.stringify(only(with3, family))).toBe(JSON.stringify(only(with2, family)));
      expect(Object.keys(only(with3, 'ct1').setupScanRows)).toHaveLength(stocks.length * NIGHTS.length);
      expect(Object.keys(only(with2, 'ct1').setupScanRows)).toHaveLength(0);
    }
  });
  it('the bars are read once for the three families, not once for each', async () => {
    const reads = async (families) => { const db = worldTo(S, CT1_WORLD); await run(db, morningAfter(S), { stocks: CT1_STOCKS, families }); return db.log.order.filter((l) => l.startsWith('read dailyBars/')).length; };
    expect(await reads(FAMILIES)).toBe(await reads(FAMILIES.slice(0, 1)));
  });
  it('a case is followed by its own family\'s rule: one whose levels are another\'s is refused and named', () => {
    const stocks = [{ symbol: 'CSCO', history: historyFrom('CSCO', CT1_WORLD.bars.CSCO), fundHistory: historyFrom('XLK', CT1_WORLD.bars.XLK), facts: factsOf(S) }];
    const planOn = (night, held, rules, facts) => planNight({ session: night, lastFinished: night === S ? null : S, stocks: stocks.map((s) => ({ ...s, facts })), factsSource: 'stored', nights: nightsTo(NIGHTS[1]), held, outcomes: true, computedAt: COMPUTED_AT, reconstruction: false, rules });
    const [kase] = planOn(S, { rows: new Map(), cases: new Map() }, CT1, factsOf(S)).cases;
    const heldBy = (k) => ({ rows: new Map(), cases: new Map([[k.id, k]]) });
    expect(planOn(NIGHTS[1], heldBy(kase), CT1, factsOf(NIGHTS[1]))).toMatchObject({ refused: [], fillChecks: [{ id: kase.id, followed: true }] });
    for (const theirs of [TF1, DV1]) {
      const other = { ...kase, levels: { ...kase.levels, rule: theirs.levelsRule } };
      expect(planOn(NIGHTS[1], heldBy(other), CT1, factsOf(NIGHTS[1])).refused).toEqual([{ id: kase.id, why: 'levels_of_another_rule' }]);
      expect(planOn(NIGHTS[1], heldBy(kase), theirs, factsOf(NIGHTS[1])).refused).toEqual([{ id: kase.id, why: 'levels_of_another_rule' }]);
    }
  });
});

describe('the families fail apart (rule 9)', () => {
  const failed = (family, night, step) => ({ family, status: 'failed', night, step, name: 'Error', code: AWAY.code });
  it.each(NAMES)('the series of %s cannot be read at the very start of a run: the other two write their night, the answer names the one that failed, and nothing of it is written', async (broken) => {
    const db = worldTo(S, CT1_WORLD);
    const { answer, reports } = await run(db, morningAfter(S), { ...all, store: storeFailingFor(db, broken, { stocks: CT1_STOCKS }) });
    expect(answer).toEqual({ ok: false, target: S, families: NAMES.map((f) => (f === broken ? failed(f, null, 'read state') : UP(f, [S]))), tookMs: 0 });
    expect(reports).toEqual([['night failed', { family: broken, night: null, step: 'read state', name: 'Error', code: AWAY.code }]]);
    expect(JSON.stringify([answer, reports])).not.toContain(AWAY.message);
    // the two that ran hold what they hold when all three run; the one that failed holds nothing at all
    const clean = worldTo(S, CT1_WORLD);
    await run(clean, morningAfter(S), all);
    for (const family of NAMES) expect(JSON.stringify(only(db, family))).toBe(family === broken ? JSON.stringify(Object.fromEntries(MINE.map((c) => [c, {}]))) : JSON.stringify(only(clean, family)));
    // and the next run, the store back, finishes the one that failed: byte for byte what one clean run writes
    expect((await run(db, morningAfter(S), all)).answer.families).toEqual(NAMES.map((f) => UP(f, f === broken ? [S] : [])));
    expect(stored(db) === stored(clean)).toBe(true);
  });
  it.each(NAMES.flatMap((f) => [[f, 'readHeldRows'], [f, 'readHeldCases']]))('what is held of %s cannot be read (%s): the same, and the step is named', async (broken, read) => {
    const db = worldTo(S, CT1_WORLD);
    const { answer, reports } = await run(db, morningAfter(S), { ...all, store: storeFailingFor(db, broken, { stocks: CT1_STOCKS, reads: [read] }) });
    expect(answer.families).toEqual(NAMES.map((f) => (f === broken ? failed(f, S, 'read held') : UP(f, [S]))));
    expect([answer.ok, reports]).toEqual([false, [['night failed', { family: broken, night: S, step: 'read held', name: 'Error', code: AWAY.code }]]]);
    expect(Object.keys(db.all('setupScanRows')).filter((id) => id.endsWith(`_${broken}`))).toEqual([]);
    const clean = worldTo(S, CT1_WORLD);
    await run(clean, morningAfter(S), all);
    expect((await run(db, morningAfter(S), all)).answer.ok).toBe(true);
    expect(stored(db) === stored(clean)).toBe(true);
  });
  it.each(NAMES.flatMap((f) => [[f, 'createRows'], [f, 'finishNight']]))('the writes of %s fail (%s): its night is left failed at the step `write` or `finish`, the other two are written, and the next run ends with what one clean run writes', async (broken, write) => {
    const db = worldTo(S, CT1_WORLD);
    const real = storeFailingFor(db, 'none', { stocks: CT1_STOCKS });
    const away = () => { throw Object.assign(new Error(AWAY.message), { code: AWAY.code }); };
    const failing = { createRows: async (rows) => (rows.some((r) => r.id.endsWith(`_${broken}`)) ? away() : real.createRows(rows)), finishNight: async (a) => (a.family === broken ? away() : real.finishNight(a)) };
    const { answer, reports } = await run(db, morningAfter(S), { ...all, store: { ...real, [write]: failing[write] } });
    const mine = answer.families.find((f) => f.family === broken);
    expect(answer.families.map((f) => [f.family, f.status])).toEqual(NAMES.map((f) => [f, f === broken ? 'failed' : 'up_to_date']));
    expect([mine.night, mine.name, mine.code, mine.step, answer.ok, reports.map((r) => [r[0], r[1].family])]).toEqual([S, 'Error', AWAY.code, { createRows: 'write', finishNight: 'finish' }[write], false, [['night failed', broken]]]);
    expect(JSON.stringify([answer, reports])).not.toContain(AWAY.message);
    expect(NAMES.map((f) => db.peek(`setupScanState/${f}`)?.lastFinished ?? null)).toEqual(NAMES.map((f) => (f === broken ? null : S)));
    const clean = worldTo(S, CT1_WORLD);
    await run(clean, morningAfter(S), all);
    expect((await run(db, morningAfter(S), all)).answer.families).toEqual(NAMES.map((f) => UP(f, f === broken ? [S] : [])));
    expect(stored(db) === stored(clean)).toBe(true);
  });
  it('on a later morning too: the family that failed stays where it was, is behind by that night, and catches up when the store is back', async () => {
    for (const [i, broken] of NAMES.entries()) {
      const night = NIGHTS[1];
      const copy = worldTo(NIGHTS[2], CT1_WORLD);
      await run(copy, morningAfter(S), all);
      const { answer } = await run(copy, morningAfter(night), { ...all, store: storeFailingFor(copy, broken, { stocks: CT1_STOCKS }) });
      expect(answer.families.map((f) => [f.family, f.status])).toEqual(NAMES.map((f, k) => [f, k === i ? 'failed' : 'up_to_date']));
      expect(NAMES.map((f) => copy.peek(`setupScanState/${f}`).lastFinished)).toEqual(NAMES.map((f) => (f === broken ? S : night)));
      expect((await run(copy, morningAfter(NIGHTS[2]), all)).answer.families).toEqual(NAMES.map((f) => UP(f, f === broken ? [night, NIGHTS[2]] : [NIGHTS[2]])));
      // and then all three stand at the same night, with a row for every stock on each of the three nights
      expect(NAMES.map((f) => copy.peek(`setupScanState/${f}`).lastFinished)).toEqual(NAMES.map(() => NIGHTS[2]));
      expect(Object.keys(copy.all('setupScanRows')).filter((id) => id.endsWith(`_${broken}`)).length).toBe(3 * CT1_STOCKS.length);
    }
  });
  it('two families away at once: the third still writes its night', async () => {
    const db = worldTo(S, CT1_WORLD);
    const real = storeFailingFor(db, 'tf1', { stocks: CT1_STOCKS });
    const store = { ...real, readState: async (family) => { if (family === 'dv1') throw new RangeError(AWAY.message); return real.readState(family); } };
    const { answer } = await run(db, morningAfter(S), { ...all, store });
    expect(answer.families).toEqual([failed('tf1', null, 'read state'), { family: 'dv1', status: 'failed', night: null, step: 'read state', name: 'RangeError', code: null }, UP('ct1', [S])]);
  });
  it('what every family reads together is no family\'s: with the nights\' documents away the run itself fails, as it did', async () => {
    const db = worldTo(S, CT1_WORLD);
    const real = storeFailingFor(db, 'none', { stocks: CT1_STOCKS });
    await expect(run(db, morningAfter(S), { ...all, store: { ...real, readNights: async () => { throw new Error(AWAY.message); } } })).rejects.toThrow(AWAY.message);
    expect(db.log.writes).toBe(0);
  });
  it('and with the prices away, read once for all: every family is answered failed at the step `read`, by name, and they are not read again', async () => {
    const db = worldTo(S, CT1_WORLD);
    const real = storeFailingFor(db, 'none', { stocks: CT1_STOCKS });
    const readHistories = vi.fn(async () => { throw Object.assign(new Error(AWAY.message), { code: AWAY.code }); });
    const { answer, reports } = await run(db, morningAfter(S), { ...all, store: { ...real, readHistories } });
    expect(answer.families).toEqual(NAMES.map((f) => failed(f, S, 'read')));
    expect([answer.ok, readHistories.mock.calls.length, reports.map((r) => [r[0], r[1].family]), db.log.writes]).toEqual([false, 1, NAMES.map((f) => ['night failed', f]), 0]);
    expect(JSON.stringify([answer, reports])).not.toContain(AWAY.message);
  });
});

describe('the held-back dates (Astra, 21 Dec 2026)', () => {
  it.each(['2026-09-25', '2026-11-02', '2026-12-18'])('a case of `ct1` found on %s: the plan refuses to follow it, and no outcome is made', (signal) => {
    const [next] = sessionsAfter(signal, 1);
    const bars = dipBars(signal);
    const planOn = (night, held, outcomes, lastFinished) => planNight({
      session: night, lastFinished, nights: nightsTo(next), held, outcomes, factsSource: 'computed', computedAt: COMPUTED_AT, reconstruction: true, rules: CT1,
      stocks: [{ symbol: 'CSCO', history: historyFrom('CSCO', [{ ...bars[0], date: next, open: 50.3, close: 50.6, high: 51, low: 50.2, volume: 1_000_000 }, ...bars]), fundHistory: null, facts: factsOf(night) }],
    });
    const [kase] = planOn(signal, { rows: new Map(), cases: new Map() }, false, null).cases;
    expect([kase.signalSession, kase.closeCheck.passed, kase.followed]).toEqual([signal, true, null]);
    const held = { rows: new Map(), cases: new Map([[kase.id, kase]]) };
    expect(() => planOn(next, held, true, signal)).toThrow(/outcome/i);
    expect(planOn(next, held, false, signal)).toMatchObject({ fillChecks: [], endings: [] });
  });
});
