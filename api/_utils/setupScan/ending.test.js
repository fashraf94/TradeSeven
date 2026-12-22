// api/_utils/setupScan/ending.test.js
//
// Beta task 5.2, session 1 — THE FILL CHECK AND THE WALK, by hand (rulings R-4 and R-5). The setup is the pullback of
// scanBars.js found on 24 Jun 2026: stop 96.7459, target 108.4. Entry 25 Jun, due 10 Jul, sale 13 Jul. Filled at 100.65,
// it risks 3.9041 a share and its halfway mark is 104.525.

import { describe, it, expect } from 'vitest';
import { caseOf, withFillCheck } from './case.js';
import { endingOf, fillCheckOf } from './ending.js';
import { dailyPricesOf } from './priceSources.js';
import { rowOf } from './row.js';
import { scheduleOf } from './schedule.js';
import { barsAfter, COMPUTED_AT, historyFrom, indicatedFor, keptBars, nightsTo, notStorable, pullbackBars } from './__fixtures__/scanBars.js';

const S = '2026-06-24';
const { holding, saleSessionIfDue: SALE } = scheduleOf(S);
const DUE = holding[10];
const RISK = 100.65 - 96.7459;
const FUND = 'XLK';
/** Twelve sessions after the signal, quiet: the entry opens at 100.65, every close 101.2, the due close 102.3, the sale opens at 101.9. */
const quiet = () => [[100.65, 101.2], ...Array.from({ length: 9 }, () => [101, 101.2]), [101, 102.3], [101.9, 101.1]];
const FUND_AFTER = () => [[50.2, 50.4], ...Array.from({ length: 9 }, () => [50.5, 50.6]), [50.7, 51.1], [50.9, 50.8]];

function world({ after = quiet(), fundAfter = FUND_AFTER(), splits = [], fundSplits = [], over = {}, symbol = 'AAPL', readThrough = SALE } = {}) {
  const history = historyFrom(symbol, [...barsAfter(S, after), ...pullbackBars(S)], splits);
  const fundHistory = fundAfter === null ? null : historyFrom(FUND, [...barsAfter(S, fundAfter), ...keptBars(S, { closeAt: (i) => 50 - 0.1 * i, range: 0.5 })], fundSplits);
  const nights = nightsTo(SALE, over);
  const kase = caseOf({ row: rowOf({ session: S, symbol, history, nights, computedAt: COMPUTED_AT, reconstruction: true }), prior: null });
  const args = { history, fundHistory, nights, prices: dailyPricesOf({ history, fundHistory, sessions: [...holding, SALE] }), readThrough, computedAt: COMPUTED_AT };
  return { kase, args };
}
const check = (o) => { const { kase, args } = world(o); return fillCheckOf({ kase, ...args }); };
/** Fill, check and walk; `edit(args)` changes what the walk is handed. */
function walk(o = {}, edit = (a) => a) {
  const { kase, args } = world(o);
  const a = edit(args);
  const followed = withFillCheck(kase, fillCheckOf({ kase, ...a, readThrough: SALE }));
  return endingOf({ kase: followed, ...a });
}
const at = (list, i, bar) => list.map((b, k) => (k === i ? bar : b));

describe('the fill check, once the entry session is in', () => {
  const entry = (open) => check({ after: at(quiet(), 0, [open, 101.2]) });
  it('passes between the stop and the target with reward at least risk; the price keeps its label', () => {
    expect(entry(100.65)).toEqual({ session: '2026-06-25', result: 'passed', price: 100.65, source: 'daily_open_proxy', fund: { symbol: FUND, price: 50.2, source: 'daily_open_proxy', why: null }, failed: [], why: null, tie: null, computedAt: COMPUTED_AT });
  });
  it('no fund price that morning is said there and then, and the stock\'s own check stands', () => {
    expect(check({ fundAfter: at(FUND_AFTER(), 0, null) })).toMatchObject({ result: 'passed', fund: { symbol: FUND, price: null, source: null, why: 'no_price' } });
    expect(check({ fundAfter: null })).toMatchObject({ result: 'passed', fund: { price: null, why: 'not_held' } });
  });
  it.each([[96.7, ['at_or_below_stop']], [108.4, ['at_or_above_target']], [103.2, ['under_1_to_1']]])('fails at %s with the check that failed: %j', (open, failed) => {
    expect(entry(open)).toMatchObject({ result: 'failed', price: open, failed, why: null });
  });
  it.each([
    ['no bar', { after: at(quiet(), 0, null) }, 'no_price'],
    ['an exact split that morning', { splits: [{ date: '2026-06-25', ratio: 1.03, split: '103/100' }] }, 'split'],
    ['a split flagged with no ratio', { over: { '2026-06-25': indicatedFor('AAPL') } }, 'split_unverified'],
    ['no split answer', { over: { '2026-06-25': null } }, 'splits_unknown'],
    ['a split and no bar: the split is why', { after: at(quiet(), 0, null), splits: [{ date: '2026-06-25', ratio: 2, split: '2/1' }] }, 'split'],
  ])('cannot be judged: %s', (_n, o, why) => {
    expect(check(o)).toEqual({ session: '2026-06-25', result: 'not_judged', price: null, source: null, fund: null, failed: [], why, tie: null, computedAt: COMPUTED_AT });
  });
  it('cannot be judged: an exact split stored for the weekend between the signal and the entry', () => {
    const friday = '2026-06-26';
    const { entrySession } = scheduleOf(friday);
    const history = historyFrom('AAPL', [...barsAfter(friday, [[100.65, 101.2]]), ...pullbackBars(friday)], [{ date: '2026-06-27', ratio: 1.03, split: '103/100' }]);
    const nights = nightsTo(entrySession);
    const kase = caseOf({ row: rowOf({ session: friday, symbol: 'AAPL', history, nights, computedAt: COMPUTED_AT, reconstruction: true }), prior: null });
    const prices = dailyPricesOf({ history, fundHistory: null, sessions: [entrySession] });
    expect(fillCheckOf({ kase, history, fundHistory: null, nights, prices, readThrough: entrySession, computedAt: COMPUTED_AT })).toMatchObject({ session: '2026-06-29', result: 'not_judged', why: 'split' });
  });
  it('is not made before the entry session is in', () => {
    const { kase, args } = world({ readThrough: S });
    expect(fillCheckOf({ kase, ...args })).toBe(null);
  });
});

describe('the time limit', () => {
  it('carries both numbers, apart: the settlement sale at the next open and the value at the due close, each with its label and the fund at the same moments', () => {
    const { ending } = walk();
    expect(ending).toMatchObject({ kind: 'time_limit', session: DUE, holdSessions: 10, stopCloseOn: null, why: null, dueCloseBelowStop: false, targetCloseOn: null, halfwayCloseOn: null, ties: [] });
    expect(ending.sale).toMatchObject({ at: 'settlement_sale', session: SALE, price: 101.9, source: 'daily_open_proxy', why: null });
    expect(ending.sale.move).toBeCloseTo(101.9 / 100.65 - 1, 12);
    expect(ending.sale.perRisk).toBeCloseTo(1.25 / 3.9041, 9);
    expect(ending.sale.fund).toEqual({ symbol: FUND, move: 50.9 / 50.2 - 1, from: { price: 50.2, source: 'daily_open_proxy' }, to: { price: 50.9, source: 'daily_open_proxy' }, why: null, on: null });
    expect(ending.dueClose).toMatchObject({ at: 'due_close', session: DUE, price: 102.3, source: 'official_close', why: null });
    expect(ending.dueClose.perRisk).toBeCloseTo(1.65 / 3.9041, 9);
    expect(ending.dueClose.fund).toEqual({ symbol: FUND, move: 51.1 / 50.2 - 1, from: { price: 50.2, source: 'daily_open_proxy' }, to: { price: 51.1, source: 'official_close' }, why: null, on: null });
    expect(ending.dueClose.relative).toBeCloseTo(102.3 / 100.65 - 51.1 / 50.2, 12);
    expect(notStorable(ending)).toEqual([]);
  });
  it('a close below the stop on the due session: the date wins, and it is noted', () => {
    const { ending } = walk({ after: at(quiet(), 10, [97, 95.2]) });
    expect(ending).toMatchObject({ kind: 'time_limit', session: DUE, holdSessions: 10, stopCloseOn: null, dueCloseBelowStop: true });
    expect([ending.dueClose.price, ending.sale.price]).toEqual([95.2, 101.9]);
  });
  it.each([
    ['a split', { splits: [{ date: SALE, ratio: 2, split: '2/1' }] }, 'split'],
    ['no split answer', { over: { [SALE]: null } }, 'splits_unknown'],
    ['no bar', { after: at(quiet(), 11, null) }, 'gap'],
  ])('%s on the sale session leaves the sale without a price and never unmakes the time limit', (_n, o, why) => {
    const { ending } = walk(o);
    expect(ending).toMatchObject({ kind: 'time_limit', dueClose: { price: 102.3 }, sale: { at: 'settlement_sale', session: SALE, price: null, source: null, move: null, perRisk: null, fund: null, relative: null, why } });
    expect(notStorable(ending)).toEqual([]);
  });
});

describe('the stop: the first close strictly below S, sold the next session', () => {
  it('on the third session; the sale at the next one\'s price', () => {
    const { ending } = walk({ after: at(at(quiet(), 2, [98, 96.7]), 3, [95.5, 97]) });
    expect(ending).toMatchObject({ kind: 'stop', session: '2026-06-29', stopCloseOn: '2026-06-29', holdSessions: 2, dueClose: null, dueCloseBelowStop: null });
    expect(ending.sale).toMatchObject({ at: 'stop_sale', session: '2026-06-30', price: 95.5, source: 'daily_open_proxy' });
    expect(ending.sale.perRisk).toBeCloseTo(-5.15 / RISK, 9);
    expect(ending.sale.fund).toMatchObject({ from: { price: 50.2 }, to: { price: 50.5, source: 'daily_open_proxy' } });
  });
  it('on the entry session itself, and on the last session before the due one', () => {
    expect(walk({ after: at(quiet(), 0, [100.65, 96.1]) }).ending).toMatchObject({ kind: 'stop', session: holding[0], holdSessions: 0, sale: { session: holding[1] } });
    expect(walk({ after: at(quiet(), 9, [97, 96.1]) }).ending).toMatchObject({ kind: 'stop', session: holding[9], holdSessions: 9, sale: { session: DUE, price: 101 } });
  });
  it('a low under the stop with the close above it is no stop, nor is the open', () => {
    expect(walk({ after: at(quiet(), 2, { open: 95, close: 97, low: 90 }) }).ending.kind).toBe('time_limit');
  });
  it('an exact tie with the stop is kept on the ending, with its session', () => {
    const { ending } = walk({ after: at(quiet(), 2, [98, 96.7459]) });
    expect(ending.ties).toHaveLength(1);
    expect(ending.ties[0]).toMatchObject({ session: '2026-06-29', at: ['stop'] });
  });
  it('the sale is the open as it is, a gap up included: no lower reading of the day is taken', () => {
    expect(walk({ after: at(at(quiet(), 2, [98, 96.7]), 3, { open: 104, close: 97, low: 90 }) }).ending.sale.perRisk).toBeCloseTo(3.35 / RISK, 9);
  });
});

describe('the target and the halfway mark end nothing (R-5)', () => {
  it('each recorded once, by close, and the case goes on to its time limit', () => {
    const { ending } = walk({ after: at(at(at(quiet(), 3, [104, 104.53]), 5, [108, 108.4]), 7, [108, 112]) });
    expect(ending).toMatchObject({ kind: 'time_limit', halfwayCloseOn: holding[3], targetCloseOn: holding[5] });
  });
  it('one close can reach both; a high alone reaches neither', () => {
    expect(walk({ after: at(quiet(), 4, [104, 109]) }).ending).toMatchObject({ halfwayCloseOn: holding[4], targetCloseOn: holding[4] });
    expect(walk({ after: at(quiet(), 4, { open: 104, close: 104.52, high: 120 }) }).ending).toMatchObject({ halfwayCloseOn: null, targetCloseOn: null });
  });
  it('a target reached and then a stop: the ending is the stop, the target stays on it', () => {
    expect(walk({ after: at(at(quiet(), 2, [104, 109]), 5, [98, 96]) }).ending).toMatchObject({ kind: 'stop', session: holding[5], targetCloseOn: holding[2] });
  });
});

describe('broken: the frozen levels cannot be compared any more', () => {
  const D = '2026-07-01'; // the fifth session of the hold
  it.each([
    ['an exact split', { splits: [{ date: D, ratio: 1.03, split: '103/100' }] }, 'split'],
    ['a split flagged with no ratio', { over: { [D]: indicatedFor('AAPL') } }, 'split_unverified'],
    ['no split answer', { over: { [D]: null } }, 'splits_unknown'],
    ['no bar', { after: at(quiet(), 4, null) }, 'gap'],
  ])('%s inside the hold', (_n, o, why) => {
    const { ending } = walk(o);
    expect(ending).toMatchObject({ kind: 'broken', session: D, holdSessions: 4, why, sale: null, dueClose: null, stopCloseOn: null });
    expect(notStorable(ending)).toEqual([]);
  });
  it('a listed date inside the hold (SPGI, 1 Jul)', () => {
    expect(walk({ symbol: 'SPGI', fundAfter: null }).ending).toMatchObject({ kind: 'broken', session: D, why: 'not_trusted' });
  });
  it('the break comes before the close of its own session: a split is never read as a stop', () => {
    expect(walk({ after: at(quiet(), 4, [50, 50.6]), splits: [{ date: D, ratio: 2, split: '2/1' }] }).ending).toMatchObject({ kind: 'broken', why: 'split', stopCloseOn: null });
  });
  it.each([
    ['a split', { splits: [{ date: '2026-06-30', ratio: 2, split: '2/1' }] }, 'split'],
    ['no bar', { after: at(at(quiet(), 2, [98, 96.7]), 3, null) }, 'gap'],
  ])('%s on a stop\'s sale session: broken, with the stop\'s own close named', (_n, o, why) => {
    expect(walk({ after: at(quiet(), 2, [98, 96.7]), ...o }).ending).toMatchObject({ kind: 'broken', stopCloseOn: '2026-06-29', session: '2026-06-30', holdSessions: 3, why, sale: null });
  });
  it('a source with no price for a stop\'s sale: broken, never a price from elsewhere', () => {
    const { ending } = walk({ after: at(quiet(), 2, [98, 96.7]) }, (a) => ({ ...a, prices: { ...a.prices, stopSale: { stock: {}, fund: {} } } }));
    expect(ending).toMatchObject({ kind: 'broken', why: 'no_price', sale: null });
  });
  it('an exact split stored on a day with no session, between two of the hold\'s: broken on the session after it', () => {
    expect(walk({ splits: [{ date: '2026-06-27', ratio: 2, split: '2/1' }] }).ending).toMatchObject({ kind: 'broken', session: '2026-06-29', why: 'split' }); // a Saturday
    expect(walk({ fundSplits: [{ date: '2026-06-27', ratio: 2, split: '2/1' }] }).ending.sale.fund).toMatchObject({ why: 'split', on: '2026-06-29' });
  });
  it('a split after the last price is no break', () => {
    const stopped = at(quiet(), 2, [98, 96.7]);
    expect(walk({ after: stopped, splits: [{ date: '2026-07-02', ratio: 2, split: '2/1' }] }).ending.kind).toBe('stop');
  });
});

describe('the sector fund over the same two moments', () => {
  const none = (o, edit) => walk(o, edit).ending;
  it.each([
    ['a split of the fund\'s on the second session of the hold', { fundSplits: [{ date: '2026-06-26', ratio: 2, split: '2/1' }] }, 'split', '2026-06-26'],
    ['a split of the fund\'s inside the hold', { fundSplits: [{ date: '2026-07-01', ratio: 2, split: '2/1' }] }, 'split', '2026-07-01'],
    ['the fund\'s split flagged with no ratio', { over: { '2026-07-01': indicatedFor(FUND) } }, 'split_unverified', '2026-07-01'],
    ['no fund price at the entry', { fundAfter: at(FUND_AFTER(), 0, null) }, 'no_price', '2026-06-25'],
    ['no fund price at the settlement sale', { fundAfter: at(FUND_AFTER(), 11, null) }, 'no_price', SALE],
    ['no fund price at the due close', { fundAfter: at(FUND_AFTER(), 10, null) }, 'no_price', DUE, 'dueClose'],
    ['no fund bars held', { fundAfter: null }, 'not_held', null],
  ])('%s: no comparison, with why; the stock\'s ending stands', (_n, o, why, on, moment = 'sale') => {
    const e = none(o);
    expect(e).toMatchObject({ kind: 'time_limit', [moment]: { relative: null, fund: { symbol: FUND, move: null, from: null, to: null, why, on } } });
    expect(e.sale.perRisk).toBeCloseTo(1.25 / 3.9041, 9);
    expect(notStorable(e)).toEqual([]);
  });
  it('a split of the fund\'s on the entry session is before the entry price: it breaks nothing; one after the due session touches the sale and not the due close', () => {
    expect(none({ fundSplits: [{ date: '2026-06-25', ratio: 2, split: '2/1' }] }).sale.fund.why).toBe(null);
    const e = none({ fundSplits: [{ date: SALE, ratio: 2, split: '2/1' }] });
    expect([e.dueClose.fund.why, e.sale.fund.why]).toEqual([null, 'split']);
  });
});

describe('the entry is measured once', () => {
  it('the fund starts from its price kept with the fill check, whatever a later table says', () => {
    const { kase, args } = world();
    const followed = withFillCheck(kase, fillCheckOf({ kase, ...args }));
    const other = { ...args.prices, entry: { stock: { [holding[0]]: { price: 99, source: 'x' } }, fund: { [holding[0]]: { price: 40, source: 'x' } } } };
    const { ending } = endingOf({ kase: followed, ...args, prices: other });
    expect(ending.sale.fund.from).toEqual({ price: 50.2, source: 'daily_open_proxy' });
    expect(ending).toEqual(endingOf({ kase: followed, ...args }).ending);
  });
});

describe('the ties of an ending are the walk\'s own', () => {
  it('a tie at the fill stays with the fill check', () => {
    const { kase, args } = world();
    const tie = { at: ['one_to_one'], agrees: true };
    expect(endingOf({ kase: withFillCheck(kase, { ...fillCheckOf({ kase, ...args }), tie }), ...args }).ending.ties).toEqual([]);
  });
});

describe('a break that is known only after the fill check', () => {
  it('a split on the entry session, stored later: broken on the entry session, the fill check left as it was', () => {
    const { kase, args } = world();
    const followed = withFillCheck(kase, fillCheckOf({ kase, ...args }));
    const later = world({ splits: [{ date: holding[0], ratio: 2, split: '2/1' }] });
    expect(endingOf({ kase: followed, ...later.args }).ending).toMatchObject({ kind: 'broken', session: holding[0], holdSessions: 0, why: 'split', sale: null });
  });
});

describe('an ending is given once its last price is in, and is then the same whenever it is computed', () => {
  const stops = at(at(quiet(), 2, [98, 96.7]), 3, [95.5, 97]);
  it('open before that; a stop already seen is said', () => {
    expect(walk({ after: stops, readThrough: '2026-06-26' })).toEqual({ ending: null, readThrough: '2026-06-26', stopTriggeredOn: null });
    expect(walk({ after: stops, readThrough: '2026-06-29' })).toEqual({ ending: null, readThrough: '2026-06-29', stopTriggeredOn: '2026-06-29' });
    expect(walk({ readThrough: DUE })).toEqual({ ending: null, readThrough: DUE, stopTriggeredOn: null });
    expect(walk({ after: at(quiet(), 10, [97, 96.5]), readThrough: DUE }).stopTriggeredOn).toBe(null); // on the due session the date wins
  });
  it('the night of the sale and weeks after: the same ending', () => {
    expect(walk({ after: stops, readThrough: '2026-06-30' }).ending).toEqual(walk({ after: stops }).ending);
  });
  it('nothing after `readThrough` is read: rewritten bars there change nothing', () => {
    const wild = stops.map((b, i) => (i > 3 ? [9999, 1] : b));
    expect(walk({ after: wild, readThrough: '2026-06-30' }).ending).toEqual(walk({ after: stops, readThrough: '2026-06-30' }).ending);
  });
});

describe('the walk chooses no price of its own (R-4)', () => {
  const label = (table, price, source) => Object.fromEntries(Object.keys(table).map((d) => [d, { price, source }]));
  it('every price and every label is the one handed in: another source changes them and nothing here', () => {
    const { ending } = walk({}, (a) => ({
      ...a,
      prices: {
        entry: { stock: label(a.prices.entry.stock, 100.8, 'ten_am'), fund: label(a.prices.entry.fund, 50.3, 'ten_am') },
        stopSale: a.prices.stopSale,
        settlementSale: { stock: label(a.prices.entry.stock, 103, 'ten_am'), fund: label(a.prices.entry.fund, 51, 'ten_am') },
        dueClose: { stock: label(a.prices.dueClose.stock, 102.9, 'other_close'), fund: label(a.prices.dueClose.fund, 51.4, 'other_close') },
      },
    }));
    expect(ending.sale).toMatchObject({ price: 103, source: 'ten_am', fund: { from: { price: 50.3, source: 'ten_am' }, to: { price: 51, source: 'ten_am' } } });
    expect(ending.dueClose).toMatchObject({ price: 102.9, source: 'other_close', fund: { to: { price: 51.4, source: 'other_close' } } });
    expect(ending.dueClose.perRisk).toBeCloseTo((102.9 - 100.8) / (100.8 - 96.7459), 9);
  });
  it('a stop\'s sale takes the stop\'s table, for the stock and the fund; a moment the source gives as null has no price', () => {
    const stopped = { after: at(quiet(), 2, [98, 96.7]) };
    const own = (a) => ({ ...a, prices: { ...a.prices, stopSale: { stock: label(a.prices.entry.stock, 95, 'own_stop'), fund: label(a.prices.entry.fund, 49, 'own_stop') } } });
    expect(walk(stopped, own).ending.sale).toMatchObject({ at: 'stop_sale', price: 95, source: 'own_stop', fund: { to: { price: 49, source: 'own_stop' } } });
    const gone = (a) => ({ ...a, prices: { ...a.prices, settlementSale: { stock: { [SALE]: null }, fund: {} } } });
    expect(walk({}, gone).ending).toMatchObject({ kind: 'time_limit', sale: { price: null, why: 'no_price' } });
  });
  it('a fund that did not move is a number, not a missing one', () => {
    const { ending } = walk({ fundAfter: at(FUND_AFTER(), 11, [50.2, 50.8]) });
    expect([ending.sale.fund.move, ending.sale.relative]).toEqual([0, ending.sale.move]);
  });
  it('a price with no label, or a label with no price, is refused', () => {
    for (const bad of [{ price: 100.65 }, { price: 100.65, source: '' }, { price: null, source: 'x' }, { price: 0, source: 'x' }, { price: '100', source: 'x' }]) {
      expect(() => walk({}, (a) => ({ ...a, prices: { ...a.prices, entry: { stock: { '2026-06-25': bad }, fund: {} } } }))).toThrow('no label or no value');
    }
  });
  it('the shipped source: the raw opens for the entry and the sales, labelled a daily-open proxy; the official close for the due value, only the sessions asked for', () => {
    const { args } = world();
    const p = dailyPricesOf({ history: args.history, fundHistory: null, sessions: [holding[0], DUE, '2026-07-04'] });
    expect(p.entry).toEqual({ stock: { [holding[0]]: { price: 100.65, source: 'daily_open_proxy' }, [DUE]: { price: 101, source: 'daily_open_proxy' } }, fund: {} });
    expect(p.dueClose.stock[DUE]).toEqual({ price: 102.3, source: 'official_close' });
    expect([p.stopSale, p.settlementSale]).toEqual([p.entry, p.entry]);
  });
  it('another symbol\'s bars, or a case that is not followed, is refused', () => {
    const { kase, args } = world();
    expect(() => fillCheckOf({ kase, ...args, history: historyFrom('MSFT', []) })).toThrow('another symbol');
    expect(() => fillCheckOf({ kase, ...args, fundHistory: historyFrom('XLF', []) })).toThrow('another symbol');
    expect(() => endingOf({ kase, ...args })).toThrow('is not followed');
    for (const field of ['entrySession', 'dueSession', 'saleSessionIfDue', 'signalSession']) expect(() => fillCheckOf({ kase: { ...kase, [field]: '2026-06-26' }, ...args }), field).toThrow('are not its schedule');
    expect(() => fillCheckOf({ kase: { ...kase, levels: { ...kase.levels, rule: 'pullback-resume-levels/v0.2' } }, ...args })).toThrow('are another rule');
  });
});
