// api/_utils/setupScan/fence.test.js
//
// Beta task 5.2, session 1 — THE DATE FENCE (rule 8a, the build prompt's question 9): the pinned dates, each lock alone,
// and the proof that nothing after 8 Sep 2026 can reach an outcome: everything after it rewritten, the outcome stage's
// output is byte for byte the same.

import { describe, it, expect } from 'vitest';
import {
  assertOutcomeAllowed, cutHistory, MEASUREMENT_LAST_NIGHT, OUTCOME_GAP, OUTCOME_LAST_BAR, OUTCOME_LAST_SIGNAL, OUTCOME_RESERVED, OutcomeFenceError, outcomeWindowOf, stageBInputOf,
} from './fence.js';
import { caseOf, stateOf, withFillCheck } from './case.js';
import { endingOf, fillCheckOf } from './ending.js';
import { dailyPricesOf } from './priceSources.js';
import { rowOf } from './row.js';
import { scheduleOf } from './schedule.js';
import { stageB } from './stageB.js';
import { barsAfter, COMPUTED_AT, historyFrom, indicatedFor, keptBars, nightsTo, notStorable, pullbackBars, sessionsAfter } from './__fixtures__/scanBars.js';

const LAST = '2026-08-20';
const NIGHTS_TO = '2026-10-30';

/** A setup found on `session`, with `after` for the sessions behind it. */
function setupAt(session, { symbol = 'AAPL', after = null, splits = [], over = {} } = {}) {
  const n = sessionsAfter(session, 60).filter((d) => d <= NIGHTS_TO).length;
  const history = historyFrom(symbol, [...barsAfter(session, after ?? Array.from({ length: n }, (_, i) => [100.65 + 0.01 * i, 101.2 + 0.01 * i])), ...pullbackBars(session)], splits);
  const nights = nightsTo(NIGHTS_TO, over);
  const kase = caseOf({ row: rowOf({ session, symbol, history, nights, computedAt: COMPUTED_AT, reconstruction: true }), prior: null });
  return { kase, history, nights };
}
const fundTo = (session, tail = (i) => 50 + 0.05 * i) => historyFrom('XLK', [...barsAfter(session, sessionsAfter(session, 60).filter((d) => d <= NIGHTS_TO).map((_, i) => [tail(i), tail(i) + 0.1])), ...keptBars(session, { closeAt: (i) => 50 - 0.1 * i, range: 0.5 })]);

describe('the pinned dates', () => {
  it('setups through 20 Aug on bars through 8 Sep; the gap; the reserve; the measurement\'s last night', () => {
    expect([OUTCOME_LAST_SIGNAL, OUTCOME_LAST_BAR, MEASUREMENT_LAST_NIGHT]).toEqual(['2026-08-20', '2026-09-08', '2026-12-18']);
    expect([OUTCOME_GAP, OUTCOME_RESERVED]).toEqual([{ from: '2026-09-09', to: '2026-09-24' }, { from: '2026-09-25', to: '2026-12-18' }]);
  });
  it('the last setup inside it settles on the last bar inside it', () => {
    expect(scheduleOf(OUTCOME_LAST_SIGNAL).saleSessionIfDue).toBe(OUTCOME_LAST_BAR);
    expect(scheduleOf('2026-08-21').saleSessionIfDue > OUTCOME_LAST_BAR).toBe(true);
  });
  it.each([
    ['2026-01-02', { lastBar: '2026-09-08' }], ['2026-08-20', { lastBar: '2026-09-08' }],
    ['2026-08-21', null], ['2026-09-08', null], ['2026-09-09', null], ['2026-09-24', null], ['2026-09-25', null], ['2026-12-18', null],
    ['2026-12-21', { lastBar: null }], ['2027-03-01', { lastBar: null }],
    [null, null], [undefined, null], ['', null], ['2026-8-20', null], [20260820, null],
  ])('a setup found on %s: %j', (session, window) => { expect(outcomeWindowOf(session)).toEqual(window); });
  it('a bar on 8 Sep is in, one on 9 Sep is out, and an undated one is out', () => {
    expect(assertOutcomeAllowed(LAST, ['2026-08-21', '2026-09-08'])).toBe('2026-09-08');
    expect(() => assertOutcomeAllowed(LAST, ['2026-09-08', '2026-09-09'])).toThrow(OutcomeFenceError);
    expect(() => assertOutcomeAllowed(LAST, [undefined])).toThrow(OutcomeFenceError);
    expect(assertOutcomeAllowed('2026-12-21', ['2027-01-29'])).toBe(null);
  });
});

describe('lock 1: the outcome code itself refuses, whoever calls', () => {
  const argsFor = ({ history, nights }, { fundHistory = null, readThrough = OUTCOME_LAST_BAR, kase }) => ({
    history, fundHistory, nights, readThrough, computedAt: COMPUTED_AT, prices: dailyPricesOf({ history, fundHistory, sessions: [...scheduleOf(kase.signalSession).holding, kase.saleSessionIfDue] }),
  });
  const passed = { result: 'passed', session: 'x', price: 100.65, source: 'daily_open_proxy', fund: { symbol: 'XLK', price: null, source: null, why: 'no_price' }, failed: [], why: null, tie: null, computedAt: COMPUTED_AT };
  it.each(['2026-08-21', '2026-09-15', '2026-10-14'])('a setup found on %s: neither the fill check nor the walk runs', (session) => {
    const s = setupAt(session);
    const args = argsFor(s, { kase: s.kase, readThrough: '2026-10-30' });
    expect(() => fillCheckOf({ kase: s.kase, ...args })).toThrow('no outcome is read');
    expect(() => endingOf({ kase: withFillCheck(s.kase, passed), ...args })).toThrow('no outcome is read');
    // not even with nothing but bars inside the fence
    const cut = cutHistory(s.history, OUTCOME_LAST_BAR);
    expect(() => fillCheckOf({ kase: s.kase, ...argsFor({ history: cut, nights: s.nights }, { kase: s.kase }) })).toThrow('no outcome is read');
  });
  it('a setup of 20 Aug handed any one thing dated after 8 Sep: refused, each on its own', () => {
    const s = setupAt(LAST);
    const cut = { history: cutHistory(s.history, OUTCOME_LAST_BAR), nights: s.nights };
    const fund = cutHistory(fundTo(LAST), OUTCOME_LAST_BAR);
    const good = argsFor(cut, { kase: s.kase, fundHistory: fund });
    expect(fillCheckOf({ kase: s.kase, ...good }).result).toBe('passed');
    const late = { '2026-09-09': { price: 101, source: 'x' } };
    const withLate = (moment, leg) => ({ ...good.prices, [moment]: { ...good.prices[moment], [leg]: { ...good.prices[moment][leg], ...late } } });
    const bad = {
      'the stock\'s bars': { history: s.history },
      'the fund\'s bars': { fundHistory: fundTo(LAST) },
      'the last session read': { readThrough: '2026-09-09' },
      ...Object.fromEntries(['entry', 'stopSale', 'settlementSale', 'dueClose'].flatMap((m) => ['stock', 'fund'].map((leg) => [`${m} ${leg}`, { prices: withLate(m, leg) }]))),
    };
    expect(Object.keys(bad)).toHaveLength(11);
    for (const [name, change] of Object.entries(bad)) {
      expect(() => fillCheckOf({ kase: s.kase, ...good, ...change }), name).toThrow('after 2026-09-08');
      expect(() => endingOf({ kase: withFillCheck(s.kase, passed), ...good, ...change }), name).toThrow('after 2026-09-08');
    }
  });
});

describe('lock 2: the outcome stage is handed nothing later', () => {
  const early = setupAt('2026-07-15');
  const last = setupAt(LAST, { symbol: 'MSFT' });
  const first = setupAt('2026-08-21', { symbol: 'NVDA' });
  const reserved = setupAt('2026-10-01', { symbol: 'AMD' });
  const cases = [early, last, first, reserved].map((s) => s.kase);
  const histories = new Map([['AAPL', early.history], ['MSFT', last.history], ['NVDA', first.history], ['AMD', reserved.history], ['XLK', fundTo('2026-07-15')], ['XLF', keptBars(LAST).length ? historyFrom('XLF', keptBars(LAST)) : null]]);
  const input = stageBInputOf({ cases, histories, nights: early.nights });
  it('only the setups through 20 Aug, only the histories they need, and no date after 8 Sep in anything', () => {
    expect(input.cases.map((c) => c.signalSession)).toEqual(['2026-07-15', LAST]);
    expect([...input.histories.keys()].sort()).toEqual(['AAPL', 'MSFT', 'XLK']);
    const dates = [...input.nights.keys(), ...[...input.histories.values()].flatMap((h) => [...h.byDate.keys(), ...h.exact.keys()])].sort();
    expect(dates.at(-1)).toBe(OUTCOME_LAST_BAR);
    expect([...early.history.byDate.keys()].sort().at(-1) > '2026-10-01').toBe(true); // there was something to cut
  });
  it('a cut history keeps the raw bar and drops the vendor\'s adjusted close, which later actions move', () => {
    const bar = input.histories.get('AAPL').byDate.get('2026-07-16');
    expect(Object.keys(bar)).toEqual(['date', 'open', 'high', 'low', 'close', 'volume', 'fetchedAt', 'source']);
    expect(bar.close).toBe(early.history.byDate.get('2026-07-16').close);
  });
  it('a split after 8 Sep is cut, one on 8 Sep is kept', () => {
    const h = cutHistory(historyFrom('AAPL', pullbackBars(LAST), [{ date: '2026-09-08', ratio: 2 }, { date: '2026-09-09', ratio: 2 }]), OUTCOME_LAST_BAR);
    expect([...h.exact.keys()]).toEqual(['2026-09-08']);
    // whether the stock had bars the year before is an old fact, and stays
    for (const heldBefore of [true, false]) expect(cutHistory({ ...h, heldBefore }, OUTCOME_LAST_BAR).heldBefore).toBe(heldBefore);
  });
});

describe('the outcome stage, and the rewrite proof', () => {
  const SPLIT_LATE = [{ date: '2026-09-09', ratio: 2, split: '2/1' }];
  /** Four setups of one stock each: one to its time limit, one stopped, one broken, one that fails at the entry; and two nights the fence keeps out. */
  function snapshot(rewrite) {
    const late = rewrite ? (list, session) => list.map((b, i) => (sessionsAfter(session, list.length)[i] > OUTCOME_LAST_BAR ? { open: 9000 + i, close: 0.01 * (i + 1) } : b)) : (list) => list;
    const list = (session, patch = {}) => sessionsAfter(session, 60).filter((d) => d <= NIGHTS_TO).map((_, i) => patch[i] ?? [100.65 + 0.01 * i, 101.2 + 0.01 * i]);
    const make = (symbol, session, patch, splits = []) => setupAt(session, { symbol, after: late(list(session, patch), session), splits: [...splits, ...(rewrite && session < SPLIT_LATE[0].date ? SPLIT_LATE : [])] });
    const parts = {
      AAPL: make('AAPL', LAST, {}), MSFT: make('MSFT', '2026-07-15', { 2: [98, 96.1] }),
      NVDA: make('NVDA', '2026-07-15', {}, [{ date: '2026-07-22', ratio: 1.03, split: '103/100' }]), AMD: make('AMD', '2026-08-03', { 0: [103.2, 104] }),
      ORCL: make('ORCL', '2026-08-21', {}), QCOM: make('QCOM', '2026-10-01', {}),
    };
    const histories = new Map(Object.entries(parts).map(([s, p]) => [s, p.history]));
    histories.set('XLK', fundTo('2026-07-15', rewrite ? (i) => (sessionsAfter('2026-07-15', 60)[i] > OUTCOME_LAST_BAR ? 7000 + i : 50 + 0.05 * i) : undefined));
    const over = rewrite ? Object.fromEntries([...nightsTo(NIGHTS_TO).keys()].filter((d) => d > OUTCOME_LAST_BAR).map((d, i) => [d, i % 2 ? null : indicatedFor('AAPL')])) : {};
    return { cases: Object.values(parts).map((p) => p.kase), histories, nights: nightsTo(NIGHTS_TO, over) };
  }
  const run = (snap, options = {}) => stageB(stageBInputOf(snap), { computedAt: COMPUTED_AT, ...options });
  it('every setup it is handed is settled: ended or not followed, each kind here', () => {
    const out = run(snapshot(false));
    expect(out.map((c) => [c.symbol, stateOf(c), c.ending?.kind ?? c.notFollowedWhy])).toEqual([['AAPL', 'ended', 'time_limit'], ['MSFT', 'ended', 'stop'], ['NVDA', 'ended', 'broken'], ['AMD', 'not_followed', 'fill_check']]);
    expect(out[0].ending.sale.session).toBe(OUTCOME_LAST_BAR);
    expect(out[0].ending.sale.fund.move).not.toBe(null);
    for (const c of out) expect(notStorable(c)).toEqual([]);
  });
  it('THE PROOF: every bar, fund bar, split and night after 8 Sep rewritten, the outcome stage says byte for byte the same', () => {
    const [plain, wild] = [snapshot(false), snapshot(true)];
    // the rewrite is real: the bars differ after the date, for the stocks and the fund
    for (const s of ['AAPL', 'XLK']) expect(wild.histories.get(s).byDate.get('2026-09-09').open).not.toBe(plain.histories.get(s).byDate.get('2026-09-09').open);
    expect(wild.histories.get('AAPL').exact.size).toBe(1);
    expect(wild.nights.get('2026-09-10')).not.toEqual(plain.nights.get('2026-09-10'));
    expect(JSON.stringify(run(wild))).toBe(JSON.stringify(run(plain)));
  });
  it('and the proof can fail: a bar of 8 Sep itself changes it', () => {
    const plain = snapshot(false);
    const moved = snapshot(false);
    moved.histories.get('AAPL').byDate.get('2026-09-08').open += 1;
    expect(JSON.stringify(run(moved))).not.toBe(JSON.stringify(run(plain)));
  });
  it('a price source that kept the whole history in hand is refused by the first lock', () => {
    const plain = snapshot(false);
    const leaky = ({ fundHistory }) => dailyPricesOf({ history: plain.histories.get('AAPL'), fundHistory, sessions: ['2026-08-21', '2026-09-09'] });
    expect(() => run(plain, { priceSource: leaky })).toThrow(OutcomeFenceError);
  });
  it('handed an uncut input, it throws; so does a case that came with an outcome of its own, or with dates that are not its signal\'s', () => {
    const plain = snapshot(false);
    expect(() => stageB(plain, { computedAt: COMPUTED_AT })).toThrow(OutcomeFenceError);
    const input = stageBInputOf(plain);
    const settled = stageB(input, { computedAt: COMPUTED_AT });
    for (const c of settled) expect(() => stageB({ ...input, cases: [c] }, { computedAt: COMPUTED_AT }), c.symbol).toThrow('was handed in with an outcome');
    expect(() => stageB({ ...input, cases: [{ ...input.cases[0], saleSessionIfDue: '2026-09-09' }] }, { computedAt: COMPUTED_AT })).toThrow('are not its schedule');
  });
  it('a setup of a reserved night whose signal date is written as a live one is refused by its own dates', () => {
    const s = setupAt('2026-10-14');
    const args = { history: s.history, fundHistory: null, nights: s.nights, readThrough: '2026-10-30', computedAt: COMPUTED_AT, prices: dailyPricesOf({ history: s.history, fundHistory: null, sessions: ['2026-10-15'] }) };
    for (const signalSession of ['2026-12-21', '2026-13-01']) expect(() => fillCheckOf({ kase: { ...s.kase, signalSession }, ...args })).toThrow('are not its schedule');
  });
});
