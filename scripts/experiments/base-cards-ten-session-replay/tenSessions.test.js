// scripts/experiments/base-cards-ten-session-replay/tenSessions.test.js
//
// The two base cards followed for ten sessions: the follower (follow.mjs), the trade selection (trades.mjs), the
// counting and the five readings (tally.mjs), and the report's tables (render.mjs). No network, no store, no model.

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { sessionAfter } from '../../../api/_utils/practiceField/windows.js';
import { windowBarStart } from '../base-cards-first-measurement/prices.mjs';
import { checkName } from '../base-cards-first-measurement/stage2.mjs';
import { levelsOf } from '../base-cards-first-measurement/cards.mjs';
import { followTrade, holdingSessions, halfwayOf, sizeOf, benchmarkReturn, rawDailyOf, stopDistanceBandOf, DEADLINE_SESSIONS, SIZE_SETTINGS } from './follow.mjs';
import { plansOf, entryClassOf, onePerStock, heldThrough, closeQualifiedSymbols } from './trades.mjs';
import { resampleRange, averageCell, measuresOf, readingsOf, rankingCost, aboveAverage, atrBands, TOO_FEW } from './tally.mjs';
import { renderReportTables, examplesOf } from './render.mjs';
import { toNumber } from '../../../api/_utils/setupEvaluator/evidenceValues.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const E = '2026-11-02'; // a Monday; session 11 (E + 10) is 16 Nov
const sess = (k) => sessionAfter(E, k); // k = 0 is the entry session (the prompt's session 1)
const CARD = { C: 100, L: 98, A: 1.6, H: 104 }; // card §4: S 97.60, T 104.00
const NONDYADIC = { C: 5, L: 4.77, A: 2.2, H: 9.53 }; // S = 4.22 exactly, T 9.53

/** A daily payload from closes by session offset (k = 0 … ), raw = close; adjusted_close optional per row. */
function payloadOf(closes, { adjusted = {}, highs = {}, opens = {} } = {}) {
  return closes.map((c, k) => ({
    date: sess(k), open: opens[k] ?? c, high: highs[k] ?? c, low: c, close: c, adjusted_close: adjusted[k] ?? c, volume: 1000,
  })).reverse();
}
/** 9:55 bars (the first window) by session offset; `skip` leaves one out. */
function candlesOf(prices, { skip = [] } = {}) {
  return prices.map((p, k) => (skip.includes(k) || p == null ? null : { datetime: new Date(windowBarStart(sess(k), 'open30')).toISOString().replace('T', ' ').slice(0, 19), open: p, high: p, low: p, close: p, volume: 1 })).filter(Boolean);
}
const L_FAR = '2026-12-31';
const noSplit = () => false;
const follow = (a) => followTrade({ entrySession: E, L: L_FAR, basisChangedOn: noSplit, facts: CARD, ...a });
const flat = (v, n = 13) => Array.from({ length: n }, () => v);

describe('the deadline: the book\'s own clock (windows.js:231–245; settlement.js:20–27; E7, E17)', () => {
  it('the short slot is ten sessions after the entry session, read from the book\'s table: the prompt\'s session 11', () => {
    expect(DEADLINE_SESSIONS).toBe(10);
    const s = holdingSessions(E);
    expect(s).toHaveLength(11);
    expect(s[0]).toBe(E);
    expect(s[10]).toBe('2026-11-16');
  });
  it('a trade with no stop is valued at the due session\'s close; the settlement sale\'s fill sits beside it', () => {
    const closes = flat(101); closes[10] = 102.1; closes[11] = 150;
    const fw = flat(101); fw[11] = 99;
    const t = follow({ fill: 100.6, payload: payloadOf(closes), candles: candlesOf(fw) });
    expect(t.status).toBe('finished');
    expect(t.exit).toMatchObject({ kind: 'deadline', session: '2026-11-16', moment: 'close', price: 102.1 });
    expect(t.r).toBeCloseTo((102.1 - 100.6) / 3, 10);
    expect(t.exit.settlementSale).toMatchObject({ session: '2026-11-17', price: 99, source: 'first_window' });
    expect(t.path).toHaveLength(11);
  });
  it('a close below S on the due session is not a stop: the deadline wins (E7), and it is recorded', () => {
    const closes = flat(101); closes[10] = 97;
    const t = follow({ fill: 100.6, payload: payloadOf(closes), candles: candlesOf(flat(101)) });
    expect(t.exit.kind).toBe('deadline');
    expect(t.exit.dueCloseBelowStop).toBe(true);
    expect(t.r).toBeCloseTo((97 - 100.6) / 3, 10);
  });
  it('the due session after L: still running, whatever the walk saw; a close below S seen by L is kept beside it (review R-1)', () => {
    const open = follow({ fill: 100.6, payload: payloadOf(flat(101)), candles: candlesOf(flat(101)), L: sess(9) });
    expect(open).toMatchObject({ status: 'running', why: 'deadline_after_L', lastSeen: sess(9) });
    expect(open.stoppedByL).toBeUndefined();
    const closes = flat(101); closes[3] = 97;
    const at = (L) => follow({ fill: 100.6, payload: payloadOf(closes), candles: candlesOf(flat(101)), L });
    // The stop's own session, its sale window, and every session to the one before the due session: still running.
    for (const k of [3, 4, 9]) expect(at(sess(k))).toMatchObject({ status: 'running', why: 'deadline_after_L', stoppedByL: { n: 4, session: sess(3), saleSession: sess(4) } });
    expect(at(sess(10))).toMatchObject({ status: 'finished', exit: { kind: 'stop', session: sess(4) } });
    // The review's case: two trades entered the same day, one stopped, one not, are counted alike while running.
    const m = measuresOf([at(sess(4)), open].map((trade) => ({ plan: {}, trade, extra: {} })));
    expect(m.trades).toMatchObject({ followed: 2, finished: 0, running: 2, runningStoppedByL: 1 });
    expect(m.result.n).toBe(0);
    expect(m.ended.stop).toBe(0);
    // One trade per stock: the stopped one frees its stock after the stop's sale window; the other holds it past L.
    expect(heldThrough(at(sess(4)))).toBe(sess(4));
    expect(heldThrough(open)).toBe('9999-12-31');
  });
  it('the settlement sale is split-checked like every sale: a split or an unknown basis leaves it without a price, and the result stands (review R-2)', () => {
    const closes = flat(101); closes[10] = 102;
    const fw = flat(101); fw[11] = 51;
    const t = follow({ fill: 100.6, payload: payloadOf(closes), candles: candlesOf(fw), basisChangedOn: (s) => s === sess(11) });
    expect(t.status).toBe('finished');
    expect(t.r).toBeCloseTo((102 - 100.6) / 3, 10);
    expect(t.exit.settlementSale).toMatchObject({ session: sess(11), price: null, source: 'split', r: null });
    const u = follow({ fill: 100.6, payload: payloadOf(closes), candles: candlesOf(fw), basisChangedOn: (s) => (s === sess(11) ? null : false) });
    expect(u.exit.settlementSale).toMatchObject({ price: null, source: 'basis_unknown' });
    const v = follow({ fill: 100.6, payload: payloadOf(closes), candles: candlesOf(fw) });
    expect(v.exit.settlementSale).toMatchObject({ price: 51, source: 'first_window' });
    // Each sale price's source is counted (refuter): the open fallback is labelled and counted, not silent.
    const o = follow({ fill: 100.6, payload: payloadOf(closes, { opens: { 11: 101.5 } }), candles: candlesOf(fw, { skip: [11] }) });
    expect(o.exit.settlementSale).toMatchObject({ price: 101.5, source: 'official_open' });
    const m = measuresOf([t, u, v, o].map((trade) => ({ plan: {}, trade, extra: {} })));
    expect(m.settlementSale).toMatchObject({ deadlineTrades: 4, withSalePrice: 2, sources: { split: 1, basis_unknown: 1, first_window: 1, official_open: 1 } });
  });
});

describe('the stop (card §1 "Management"): a close strictly below S, sold at the next first window', () => {
  it('a close exactly at S does not stop; just below does — on a non-dyadic S (4.77 − 0.25 × 2.2 = 4.22)', () => {
    expect(levelsOf(NONDYADIC).S).toBe(4.22);
    const at = flat(5); at[2] = 4.22;
    const t1 = follow({ facts: NONDYADIC, fill: 5, payload: payloadOf(at), candles: candlesOf(flat(5)) });
    expect(t1.exit.kind).toBe('deadline');
    const below = flat(5); below[2] = 4.2199;
    const fw = flat(5); fw[3] = 4.1;
    const t2 = follow({ facts: NONDYADIC, fill: 5, payload: payloadOf(below), candles: candlesOf(fw) });
    expect(t2.exit).toMatchObject({ kind: 'stop', trigger: { n: 3, session: sess(2) }, session: sess(3), moment: 'first_window', price: 4.1 });
    expect(t2.r).toBeCloseTo((4.1 - 5) / (5 - 4.22), 10);
  });
  it('the entry session\'s own close counts (session 1)', () => {
    const closes = flat(101); closes[0] = 97.5;
    const fw = flat(101); fw[1] = 97;
    const t = follow({ fill: 100.6, payload: payloadOf(closes), candles: candlesOf(fw) });
    expect(t.exit).toMatchObject({ kind: 'stop', trigger: { n: 1 }, session: sess(1), price: 97 });
    expect(t.r).toBeLessThan(-1);
  });
  it('EVERY PRICE IS RAW: an adjusted close below S with the raw close at or above S fires no stop', () => {
    const closes = flat(101); closes[4] = 97.6;
    const adjusted = { 4: 96, 5: 96, 6: 96 };
    const t = follow({ fill: 100.6, payload: payloadOf(closes, { adjusted }), candles: candlesOf(flat(101)) });
    expect(t.exit.kind).toBe('deadline');
    expect(rawDailyOf(payloadOf(closes, { adjusted }))[sess(4)].close).toBe(97.6);
  });
  it('a missing 9:55 bar on the sale session falls back to that session\'s official open, labelled', () => {
    const closes = flat(101); closes[2] = 97;
    const t = follow({ fill: 100.6, payload: payloadOf(closes, { opens: { 3: 96.5 } }), candles: candlesOf(flat(101), { skip: [3] }) });
    expect(t.exit).toMatchObject({ kind: 'stop', moment: 'official_open', price: 96.5 });
  });
  it('a split inside the holding, or a split check that cannot run, ends the trade as not graded', () => {
    const p = payloadOf(flat(101)); const c = candlesOf(flat(101));
    expect(follow({ fill: 100.6, payload: p, candles: c, basisChangedOn: (s) => s === sess(4) })).toMatchObject({ status: 'not_graded', why: 'split', at: sess(4) });
    expect(follow({ fill: 100.6, payload: p, candles: c, basisChangedOn: (s) => (s === sess(6) ? null : false) })).toMatchObject({ status: 'not_graded', why: 'basis_unknown' });
  });
  it('a missing close inside the holding: not graded', () => {
    const p = payloadOf(flat(101)).filter((r) => r.date !== sess(5));
    expect(follow({ fill: 100.6, payload: p, candles: candlesOf(flat(101)) })).toMatchObject({ status: 'not_graded', why: 'missing_close' });
  });
});

describe('progress (card §1 "Progress"): the halfway mark and the target, recorded, nothing sold', () => {
  it('the card\'s own example: a fill at 100.60 gives a halfway mark of 102.30', () => {
    expect(toNumber(halfwayOf(100.6, 104))).toBe(102.3);
  });
  it('the first close at or above it is "review"; a close at T is the target; a touch in the day is recorded apart', () => {
    const closes = flat(101); closes[2] = 102.3; closes[5] = 104; closes[7] = 103;
    const t = follow({ fill: 100.6, payload: payloadOf(closes, { highs: { 4: 104.5 } }), candles: candlesOf(flat(101)) });
    expect(t.observed.halfway).toEqual({ n: 3, session: sess(2) });
    expect(t.observed.target).toEqual({ n: 6, session: sess(5) });
    expect(t.observed.touch).toEqual({ n: 5, session: sess(4) });
    expect(t.exit.kind).toBe('deadline');
    expect(t.bestCloseR).toBeCloseTo((104 - 100.6) / 3, 10);
  });
  it('just under the halfway mark is not review', () => {
    const closes = flat(101); closes[2] = 102.29;
    expect(follow({ fill: 100.6, payload: payloadOf(closes), candles: candlesOf(flat(101)) }).observed.halfway).toBe(null);
  });
});

describe('the two paper twins, on the same entry', () => {
  it('the target sale sells everything at the first window after the first close at or above T', () => {
    const closes = flat(101); closes[3] = 104.2;
    const fw = flat(101); fw[4] = 104.5;
    const t = follow({ fill: 100.6, payload: payloadOf(closes), candles: candlesOf(fw) });
    expect(t.twins.target).toMatchObject({ graded: true, endedBy: 'target_sale', session: sess(4), price: 104.5 });
    expect(t.twins.target.r).toBeCloseTo((104.5 - 100.6) / 3, 10);
    expect(t.exit.kind).toBe('deadline');
  });
  it('the trim sells half the one-place shares, rounded down, after the first halfway close; the rest follows the card', () => {
    const closes = flat(101); closes[2] = 102.5; closes[10] = 100;
    const fw = flat(101); fw[3] = 102.4;
    const t = follow({ fill: 100.6, payload: payloadOf(closes), candles: candlesOf(fw) });
    const N = t.sizes.one_place.shares;
    expect(N).toBe(198); // the cap: floor(20,000 ÷ 100.60) = 198, under the risk's 223
    const h = 99;
    expect(t.twins.trim).toMatchObject({ graded: true, trimmed: true, shares: 198, sold: 99, session: sess(3), price: 102.4 });
    expect(t.twins.trim.r).toBeCloseTo((h * (102.4 - 100.6) + (N - h) * (100 - 100.6)) / (N * 3), 10);
  });
  it('an odd share count trims half ROUNDED DOWN', () => {
    // S = 108.5 − 0.25 × 0.4 = 108.4; a fill at 109 risks 0.60 a share: the risk allows 1,116 shares, the cap
    // floor(20,000 ÷ 109) = 183, an odd count. Half rounded down is 91; rounded up would be 92.
    const facts = { C: 109, L: 108.5, A: 0.4, H: 120 };
    const closes = flat(109.5); closes[2] = 115;
    const fw = flat(109.5); fw[3] = 114;
    const t = follow({ facts, fill: 109, payload: payloadOf(closes), candles: candlesOf(fw) });
    expect(t.sizes.one_place).toMatchObject({ shares: 183, limit: 'cap' });
    expect(t.twins.trim).toMatchObject({ trimmed: true, shares: 183, sold: 91 });
    expect(t.twins.trim.r).toBeCloseTo((91 * (114 - 109) + 92 * (109.5 - 109)) / (183 * (109 - 108.4)), 9);
  });
  it('a stop before the halfway close leaves no trim; a halfway close on the due session leaves no trim (E7)', () => {
    const a = flat(101); a[2] = 97; a[4] = 103;
    const ta = follow({ fill: 100.6, payload: payloadOf(a), candles: candlesOf(flat(101)) });
    expect(ta.exit.kind).toBe('stop');
    expect(ta.twins.trim).toMatchObject({ trimmed: false });
    expect(ta.twins.trim.r).toBe(ta.r);
    const b = flat(101); b[10] = 103;
    const tb = follow({ fill: 100.6, payload: payloadOf(b), candles: candlesOf(flat(101)) });
    expect(tb.observed.halfway.n).toBe(11);
    expect(tb.twins.trim.trimmed).toBe(false);
    expect(tb.twins.target.endedBy).toBe('deadline');
  });
  it('the trim, then the stop: both sales graded against the same original dollars at risk', () => {
    const closes = flat(101); closes[1] = 102.5; closes[5] = 97;
    const fw = flat(101); fw[2] = 102; fw[6] = 96;
    const t = follow({ fill: 100.6, payload: payloadOf(closes), candles: candlesOf(fw) });
    expect(t.exit).toMatchObject({ kind: 'stop', price: 96 });
    expect(t.twins.trim.r).toBeCloseTo((99 * (102 - 100.6) + 99 * (96 - 100.6)) / (198 * 3), 10);
  });
});

describe('size, as arithmetic only (§4, not built)', () => {
  it('each floor is exact: 670 ÷ 0.67 is 1,000 shares (a float gives 999.999…)', () => {
    const lv = levelsOf({ C: 10.1, L: 9.5, A: 0.4, H: 12 });
    const z = sizeOf({ fill: 10.07, S: lv.S, exactS: lv.exact.s }, SIZE_SETTINGS[0]);
    expect(z).toMatchObject({ shares: 1000, limit: 'risk', byRisk: 1000, byCap: 1986 });
    expect(z.usdAtRisk).toBeCloseTo(670, 9);
  });
  it('the cap sets the size when it gives fewer shares; three places caps at 6,667', () => {
    const lv = levelsOf(CARD);
    expect(sizeOf({ fill: 100.6, S: lv.S, exactS: lv.exact.s }, SIZE_SETTINGS[0])).toMatchObject({ shares: 198, limit: 'cap' });
    expect(sizeOf({ fill: 100.6, S: lv.S, exactS: lv.exact.s }, SIZE_SETTINGS[1])).toMatchObject({ shares: 66, limit: 'cap' });
  });
});

describe('no look-ahead (prompt rule 9)', () => {
  it('rewriting every bar after a stopped trade\'s sale leaves the trade unchanged', () => {
    const closes = flat(101); closes[3] = 97;
    const fw = flat(101); fw[4] = 96.8;
    const a = follow({ fill: 100.6, payload: payloadOf(closes), candles: candlesOf(fw) });
    const closes2 = closes.map((c, k) => (k > 4 ? 300 - k : c)); const fw2 = fw.map((c, k) => (k > 4 ? 1 : c));
    const b = follow({ fill: 100.6, payload: payloadOf(closes2), candles: candlesOf(fw2) });
    expect(b).toEqual(a);
    const closes3 = closes.map((c, k) => (k === 3 ? 97.7 : c)); // the trigger close itself does matter
    expect(follow({ fill: 100.6, payload: payloadOf(closes3), candles: candlesOf(fw) }).exit.kind).toBe('deadline');
  });
  it('rewriting every bar after the due close leaves the RESULT unchanged (only the settlement sale beside it reads the next window)', () => {
    const fw = flat(101);
    const a = follow({ fill: 100.6, payload: payloadOf(flat(101)), candles: candlesOf(fw) });
    const b = follow({ fill: 100.6, payload: payloadOf(flat(101).map((c, k) => (k > 10 ? 5 : c))), candles: candlesOf(fw.map((c, k) => (k > 11 ? 5 : c))) });
    expect(b.r).toBe(a.r);
    expect(b.exit.price).toBe(a.exit.price);
  });
  it('the entry decision (stage 2, unchanged) reads the night\'s facts and the 9:55 bar only: later 5-minute bars and later days do not move it', () => {
    const rec = { facts: CARD };
    const base = payloadOf(flat(101));
    const c1 = candlesOf([100.6]);
    const a = checkName({ rec, symbol: 'ZZZQ', next: E, payload: base, candles: c1 });
    const later = [...c1, { datetime: new Date(windowBarStart(E, 'open30') + 5 * 60_000).toISOString().replace('T', ' ').slice(0, 19), open: 200, high: 200, low: 200, close: 200, volume: 1 }];
    const b = checkName({ rec, symbol: 'ZZZQ', next: E, payload: base.map((r) => (r.date > E ? { ...r, close: 1, adjusted_close: 1 } : r)), candles: later });
    expect(b.firstWindow).toEqual(a.firstWindow);
    expect(b.close).toEqual(a.close);
  });
});

describe('benchmarks: the same two moments the stock used', () => {
  it('first window to the due close for a deadline trade; first window to first window for a stop; the open when the stock fell back to it', () => {
    const t = follow({ fill: 100.6, payload: payloadOf(flat(101)), candles: candlesOf(flat(101)) });
    const fund = payloadOf(flat(50).map((v, k) => (k === 10 ? 55 : v)), { opens: { 10: 52 } }); // the due close, not its open
    expect(benchmarkReturn({ trade: t, payload: fund, candles: candlesOf(flat(50)), basisChangedOn: noSplit })).toBeCloseTo(0.1, 12);
    const closes = flat(101); closes[2] = 97;
    const ts = follow({ fill: 100.6, payload: payloadOf(closes, { opens: { 3: 96 } }), candles: candlesOf(flat(101), { skip: [3] }) });
    expect(ts.exit.moment).toBe('official_open');
    expect(benchmarkReturn({ trade: ts, payload: payloadOf(flat(50), { opens: { 3: 45 } }), candles: candlesOf(flat(50)), basisChangedOn: noSplit })).toBeCloseTo(-0.1, 12);
  });
  it('a benchmark split, or an unknown basis, on any session after the entry up to the exit leaves no return (review R-6)', () => {
    const t = follow({ fill: 100.6, payload: payloadOf(flat(101)), candles: candlesOf(flat(101)) });
    const fund = payloadOf(flat(50).map((v, k) => (k >= 5 ? 25 : v)));
    expect(benchmarkReturn({ trade: t, payload: fund, candles: candlesOf(flat(50)), basisChangedOn: (s) => s === sess(5) })).toBeNull();
    expect(benchmarkReturn({ trade: t, payload: fund, candles: candlesOf(flat(50)), basisChangedOn: (s) => (s === sess(10) ? null : false) })).toBeNull();
    // A split after the exit is not this trade's: the return stands.
    const closes = flat(101); closes[2] = 97;
    const ts = follow({ fill: 100.6, payload: payloadOf(closes), candles: candlesOf(flat(101)) });
    expect(benchmarkReturn({ trade: ts, payload: payloadOf(flat(50)), candles: candlesOf(flat(50)), basisChangedOn: (s) => s > sess(3) })).toBeCloseTo(0, 12);
    expect(benchmarkReturn({ trade: ts, payload: payloadOf(flat(50)), candles: candlesOf(flat(50)), basisChangedOn: (s) => s === sess(3) })).toBeNull();
  });
  it("a twin's sale that fell back to the official open is counted apart (review R-7)", () => {
    const closes = flat(101); closes[2] = 104.5;
    const t = follow({ fill: 100.6, payload: payloadOf(closes, { opens: { 3: 104.9 } }), candles: candlesOf(flat(101), { skip: [3] }) });
    expect(t.twins.target).toMatchObject({ graded: true, endedBy: 'target_sale', moment: 'official_open', price: 104.9 });
    const m = measuresOf([{ plan: {}, trade: t, extra: {} }]);
    expect(m.trades.exitPriceMissing).toBe(0);
    expect(m.trades.twinExitPriceMissing).toEqual({ trim: 1, target: 1 });
  });
});

// ── trades.mjs ───────────────────────────────────────────────────────────────────────────────────────────────────────

const rec = (night, { trend = [], cash = [], books = [], valid = [] } = {}) => ({ night, trend: { watchlist: trend }, cash: { watchlist: cash }, popA: books, valid });

describe('which plans become trades (prompt §2)', () => {
  it('four groups, one plan per book and night for the real books, the field is every valid pullback', () => {
    const plans = plansOf([rec('2026-11-02', { trend: ['A'], cash: ['A', 'B'], books: [{ label: 'b1', watchlist: ['B'] }], valid: ['A', 'B', 'C'] })]);
    expect(plans.filter((p) => p.group === 'trend').map((p) => p.symbol)).toEqual(['A']);
    expect(plans.filter((p) => p.group === 'cash').map((p) => p.symbol)).toEqual(['A', 'B']);
    expect(plans.filter((p) => p.group === 'books')).toEqual([{ group: 'books', book: 'b1', night: '2026-11-02', symbol: 'B', key: '2026-11-02|B' }]);
    expect(plans.filter((p) => p.group === 'field')).toHaveLength(3);
  });
  it('a trade needs the close AND the first window; a missing bar or a changed basis is counted apart, never a trade', () => {
    const q = { cls: 'qualifies' };
    expect(entryClassOf({ levels: 'measurable', close: q, firstWindow: q })).toEqual({ kind: 'trade', why: null });
    expect(entryClassOf({ levels: 'prior_high_reached' }).kind).toBe('not_measurable');
    expect(entryClassOf({ levels: 'measurable', close: { cls: 'under_1_to_1' }, firstWindow: q }).kind).toBe('close_not_qualified');
    for (const cls of ['no_price', 'basis_changed', 'basis_unknown', 'fetch_failed', 'not_fetched']) expect(entryClassOf({ levels: 'measurable', close: q, firstWindow: { cls } })).toEqual({ kind: 'no_entry_price', why: cls });
    for (const cls of ['under_1_to_1', 'at_or_below_stop', 'at_or_above_target']) expect(entryClassOf({ levels: 'measurable', close: q, firstWindow: { cls } }).kind).toBe('window_not_qualified');
  });
  it('the 5-minute plan is every stock with a close-qualified measurable plan', () => {
    const r = rec('n', { valid: ['A', 'B', 'C'] });
    const checks = { A: { levels: 'measurable', close: { cls: 'qualifies' } }, B: { levels: 'measurable', close: { cls: 'under_1_to_1' } }, C: { levels: 'unavailable' } };
    expect(closeQualifiedSymbols([r, rec('m', { valid: ['A'] })], (x, s) => checks[s])).toEqual(['A']);
  });
  it('one trade per stock: held from entry through the session its sale fills; an entry on the sale\'s own window is skipped', () => {
    const tr = (entrySession, saleSession, status = 'finished') => ({ entrySession, status, exit: { kind: 'stop', session: saleSession } });
    const items = [
      { plan: { symbol: 'A', book: null }, trade: tr('2026-11-02', '2026-11-05') },
      { plan: { symbol: 'A', book: null }, trade: tr('2026-11-05', '2026-11-09') }, // the sale's own window: skipped
      { plan: { symbol: 'A', book: null }, trade: tr('2026-11-06', '2026-11-10') }, // after the sale: kept
      { plan: { symbol: 'B', book: null }, trade: tr('2026-11-03', null, 'running') },
      { plan: { symbol: 'B', book: null }, trade: tr('2026-12-01', null, 'running') }, // B still held past L: skipped
    ];
    expect(onePerStock(items).map((x) => `${x.plan.symbol}${x.trade.entrySession}`)).toEqual(['A2026-11-02', 'B2026-11-03', 'A2026-11-06']);
    expect(heldThrough({ status: 'finished', exit: { kind: 'deadline', settlementSale: { session: '2026-11-17' } } })).toBe('2026-11-17');
    expect(heldThrough({ status: 'not_graded', liquidationSession: '2026-11-17' })).toBe('2026-11-17');
  });
});

// ── tally.mjs ────────────────────────────────────────────────────────────────────────────────────────────────────────

/** A finished trade item with result r. */
const item = (r, { kind = 'deadline', src = 'rebuilt', trim = r, target = r, fill = 100, sma20 = 99, atr = 2, risk = 1, band = '1_to_2', fundReturn = null, spyReturn = null } = {}) => ({
  plan: { symbol: 'ZZZQ', night: '2026-11-02', book: null },
  extra: { src, sma20, atr, hasFund: fundReturn !== null, fundReturn, spyReturn },
  trade: {
    status: 'finished', r, fill, riskPerShare: risk, stopDistanceBand: band, entrySession: E,
    exit: { kind, price: fill + r * risk, moment: kind === 'stop' ? 'first_window' : 'close', session: E, dueCloseBelowStop: false, settlementSale: { session: E, r: null } },
    observed: { halfway: null, target: null, touch: null }, bestCloseR: r, worstCloseR: r,
    twins: { trim: { graded: true, trimmed: trim !== r, r: trim }, target: { graded: true, endedBy: target !== r ? 'target_sale' : kind, r: target } },
    sizes: { one_place: { shares: 10, limit: 'risk', usdAtRisk: 670 }, three_places: { shares: 5, limit: 'cap', usdAtRisk: 335 } },
    path: [],
  },
});

describe('the counting (prompt §5)', () => {
  it('the plausible range is seeded and repeatable, and holds the mean', () => {
    const v = Array.from({ length: 40 }, (_, i) => (i % 7) - 2.5);
    const a = resampleRange(v); const b = resampleRange(v);
    expect(a).toEqual(b);
    const m = v.reduce((x, y) => x + y, 0) / v.length;
    expect(a.lo).toBeLessThan(m);
    expect(a.hi).toBeGreaterThan(m);
    expect(resampleRange(v, { seed: 1 })).not.toEqual(a);
  });
  it('"too few to tell" replaces an average under 20 trades, and not at 20', () => {
    expect(averageCell(flat(1, TOO_FEW - 1))).toMatchObject({ tooFew: true, mean: null });
    expect(averageCell(flat(1, TOO_FEW))).toMatchObject({ tooFew: false, mean: 1 });
  });
  it('the measures: ended, losses against the plan, the twins, the market and size', () => {
    const items = [item(-1.5, { kind: 'stop' }), item(-0.8, { kind: 'stop' }), item(2, { trim: 1.2, target: 2.5, fundReturn: 0.01, spyReturn: 0.005 })];
    const m = measuresOf(items);
    expect(m.trades).toMatchObject({ followed: 3, finished: 3, running: 0, notGraded: 0 });
    expect(m.ended).toMatchObject({ stop: 2, deadline: 1 });
    expect(m.losses).toMatchObject({ stopped: 2, beyondPlan: 1, worst: -1.5 });
    expect(m.result).toMatchObject({ n: 3, gained: 1, best: 2, worst: -1.5 });
    expect(m.twins.trim).toMatchObject({ n: 3, acted: 1 });
    expect(m.market.vsFund.n).toBe(1);
    expect(m.market.vsFund.median).toBeCloseTo(0.02 - 0.01, 12); // the trade: (fill + 2 × 1) ÷ 100 − 1 = +2%
    expect(m.size.one_place).toMatchObject({ n: 3, byRisk: 3, byCap: 0 });
  });
  it('A2 and A3 split the finished trades as defined', () => {
    const items = [item(1, { fill: 100, sma20: 99 }), item(-1, { fill: 100, sma20: 100 }), item(0, { sma20: null })];
    const a = aboveAverage(items);
    expect(a).toMatchObject({ finished: 3, unknown: 1 });
    expect(a.above.n).toBe(1); expect(a.notAbove.n).toBe(1);
    const b = atrBands(['under_0_5', '0_5_to_1', '1_to_2', '1_to_2', 'over_2', null].map((band) => item(1, { band })));
    expect(b).toMatchObject({ finished: 6, unknown: 1 });
    expect(Object.fromEntries(Object.entries(b.bands).map(([k, v]) => [k, v.n]))).toEqual({ under_0_5: 1, '0_5_to_1': 1, '1_to_2': 2, over_2: 1 });
  });
  it("A3's band is decided exactly: (fill − S) at exactly 0.5, 1 and 2 ATR lands in the band that holds it (review R-3)", () => {
    const band = (facts, fill) => followTrade({ entrySession: E, L: L_FAR, basisChangedOn: noSplit, facts, fill, payload: payloadOf(flat(fill)), candles: candlesOf(flat(fill)) }).stopDistanceBand;
    expect(band({ C: 3.01, L: 3, A: 0.4, H: 4 }, 3.3)).toBe('1_to_2'); // S 2.9: 0.4 = 1 ATR (a float ratio gave 0.9999…)
    expect(band({ C: 3.01, L: 3, A: 0.6, H: 4 }, 3.15)).toBe('0_5_to_1'); // S 2.85: 0.3 = 0.5 ATR (0.4999…)
    expect(band({ C: 3.01, L: 3, A: 0.4, H: 4 }, 3.7)).toBe('1_to_2'); // 0.8 = 2 ATR (2.0000…4)
    expect(band({ C: 3.01, L: 3, A: 0.4, H: 4 }, 3.71)).toBe('over_2');
    expect(band({ C: 3.01, L: 3, A: 0.6, H: 4 }, 3.14)).toBe('under_0_5');
    const exactS = levelsOf(NONDYADIC).exact.s; // 4.22
    expect(stopDistanceBandOf({ fill: 4.77, exactS, A: 2.2 })).toBe('under_0_5'); // 0.55 < 1.1
    expect(stopDistanceBandOf({ fill: 5.32, exactS, A: 2.2 })).toBe('0_5_to_1'); // 1.10 = 0.5 ATR
    expect(stopDistanceBandOf({ fill: 6.42, exactS, A: 2.2 })).toBe('1_to_2'); // 2.20 = 1 ATR
    expect(stopDistanceBandOf({ fill: 8.62, exactS, A: 2.2 })).toBe('1_to_2'); // 4.40 = 2 ATR
    expect(stopDistanceBandOf({ fill: 8.63, exactS, A: 2.2 })).toBe('over_2');
    expect(stopDistanceBandOf({ fill: 4.77, exactS, A: null })).toBeNull();
  });
  it('A1: the ranking\'s cost, across all passing names, the watchlist, and the crowded nights\' top five against the rest', () => {
    const passing = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
    const closeClass = { A: 'qualifies', B: 'under_1_to_1', C: 'under_1_to_1', D: 'under_1_to_1', E: 'under_1_to_1', F: 'qualifies', G: null };
    const r = rankingCost([{ passing, watchlist: ['A', 'B', 'C', 'D', 'E'], closeClass, result: { A: 1, F: -0.5 } }, { passing: ['A'], watchlist: ['A'], closeClass: { A: 'qualifies' }, result: {} }]);
    expect(r.allPass).toEqual({ measurable: 7, atLeast1to1: 3 });
    expect(r.watch).toEqual({ measurable: 6, atLeast1to1: 2 });
    expect(r.crowdedNights).toBe(1);
    expect(r.top).toEqual({ measurable: 5, atLeast1to1: 1 });
    expect(r.left).toEqual({ measurable: 1, atLeast1to1: 1 });
    expect(r.topResult.n).toBe(1); expect(r.leftResult.n).toBe(1);
  });
  it('A1 by source (A6): only the names of that source count, and a night is crowded by all its passing names', () => {
    const passing = ['A', 'B', 'C', 'D', 'E', 'F'];
    const src = { A: 'stored', B: 'rebuilt', C: 'rebuilt', D: 'rebuilt', E: 'rebuilt', F: 'stored' };
    const closeClass = Object.fromEntries(passing.map((s) => [s, 'qualifies']));
    const nights = [{ passing, watchlist: ['A', 'B', 'C', 'D', 'E'], closeClass, result: { A: 1, F: 2 }, src }];
    const stored = rankingCost(nights, 'stored');
    expect(stored).toMatchObject({ crowdedNights: 1, allPass: { measurable: 2 }, watch: { measurable: 1 }, top: { measurable: 1 }, left: { measurable: 1 } });
    expect(stored.leftResult.n).toBe(1);
    expect(rankingCost(nights, 'rebuilt')).toMatchObject({ crowdedNights: 1, allPass: { measurable: 4 }, left: { measurable: 0 } });
    expect(rankingCost(nights)).toMatchObject({ allPass: { measurable: 6 } });
  });
});

describe('the five readings (prompt §6), each true / not true / too few', () => {
  const many = (n, r, o) => Array.from({ length: n }, () => item(r, o));
  it('1: the average above zero with the range clear of zero; too few under 20', () => {
    expect(readingsOf(many(19, 1))[1].verdict).toBe('too few to tell');
    expect(readingsOf([...many(15, 1), ...many(5, 0.5)])[1].verdict).toBe('true');
    expect(readingsOf([...many(10, 1), ...many(10, -0.9)])[1].verdict).toBe('not true');
  });
  it('2: more than 1 in 3 stopped trades past −1; exactly 1 in 3 is not true', () => {
    expect(readingsOf([...many(8, -1.2, { kind: 'stop' }), ...many(13, -1, { kind: 'stop' })])[2]).toMatchObject({ verdict: 'true', n: 21, beyond: 8 });
    expect(readingsOf([...many(7, -1.2, { kind: 'stop' }), ...many(14, -1, { kind: 'stop' })])[2]).toMatchObject({ verdict: 'not true', beyond: 7 });
    expect(readingsOf(many(19, -1.2, { kind: 'stop' }))[2].verdict).toBe('too few to tell');
  });
  it('3 and 4: a twin\'s average differing by more than 0.10 either way', () => {
    expect(readingsOf(many(20, 1, { target: 1.11, trim: 0.89 }))[3].verdict).toBe('true');
    expect(readingsOf(many(20, 1, { target: 1.11, trim: 0.89 }))[4].verdict).toBe('true');
    expect(readingsOf(many(20, 1, { target: 1.05, trim: 0.95 }))[3].verdict).toBe('not true');
  });
  it('3 to 5: a gap exactly at the threshold is not beyond it, whatever the float sums print (review R-4)', () => {
    expect(readingsOf(many(20, 1.2, { target: 1.3, trim: 1.3 }))[3]).toMatchObject({ verdict: 'not true' });
    expect(readingsOf(many(20, 2.2, { target: 2.3, trim: 2.3 }))[4]).toMatchObject({ verdict: 'not true' });
    expect(readingsOf(many(20, 1.3, { target: 1.2, trim: 1.2 }))[3]).toMatchObject({ verdict: 'not true' });
    expect(readingsOf(many(20, 1.2, { target: 1.3000001 }))[3]).toMatchObject({ verdict: 'true' });
    const rest = (r) => many(20, r, { fill: 100, sma20: 99 });
    const below = (r) => many(20, r, { fill: 98, sma20: 99 });
    expect(readingsOf([...below(1.1), ...rest(1.3)])[5]).toMatchObject({ verdict: 'not true' });
    expect(readingsOf([...below(0.1), ...rest(0.3)])[5]).toMatchObject({ verdict: 'not true' });
    expect(readingsOf([...below(0.1), ...rest(0.3000001)])[5]).toMatchObject({ verdict: 'true' });
  });
  it('5: below the average doing worse by more than 0.20; too few when either side is under 20', () => {
    const below = many(20, 0, { fill: 98, sma20: 99 }); const rest = many(20, 0.3, { fill: 100, sma20: 99 });
    expect(readingsOf([...below, ...rest])[5]).toMatchObject({ verdict: 'true', below: 20, rest: 20 });
    expect(readingsOf([...many(20, 0.15, { fill: 98, sma20: 99 }), ...rest])[5].verdict).toBe('not true');
    expect(readingsOf([...many(19, 0, { fill: 98, sma20: 99 }), ...rest])[5].verdict).toBe('too few to tell');
  });
});

describe('the outputs', () => {
  it('the report\'s tables come from the counts alone and name no stock', () => {
    const m = { bySource: { stored: measuresOf([]), rebuilt: measuresOf([item(1)]), all: measuresOf([item(1)]) } };
    const g = {
      entries: { plans: 1, trade: 1, not_measurable: 0, close_not_qualified: 0, no_entry_price: 0, window_not_qualified: 0 }, noEntryPriceWhy: {},
      entriesBySource: { stored: { plans: 0, trade: 0, not_measurable: 0, close_not_qualified: 0, no_entry_price: 0, window_not_qualified: 0 }, rebuilt: { plans: 1, trade: 1, not_measurable: 0, close_not_qualified: 0, no_entry_price: 0, window_not_qualified: 0 } },
      bySource: m.bySource, onePerStock: m.bySource,
      aboveAverage: { stored: aboveAverage([]), rebuilt: aboveAverage([item(1)]), all: aboveAverage([item(1)]) },
      atrBands: { stored: atrBands([]), rebuilt: atrBands([item(1)]), all: atrBands([item(1)]) }, readings: readingsOf([item(1)]),
    };
    const rc = { stored: rankingCost([]), rebuilt: rankingCost([]), all: rankingCost([]) };
    const counts = { groups: { trend: g, cash: g, books: g, field: g }, rankingCost: { trend: rc, cash: rc } };
    const text = renderReportTables(counts);
    expect(text).toContain('too few to tell');
    expect(text).not.toMatch(/ZZZQ/);
  });
  it('twelve examples by position, in signal-date order', () => {
    const items = Array.from({ length: 30 }, (_, i) => ({ ...item(1), plan: { symbol: `S${String(i).padStart(2, '0')}`, night: `2026-07-${String(i + 1).padStart(2, '0')}` } }));
    const ex = examplesOf(items);
    expect(ex).toHaveLength(12);
    expect(ex[0].plan.symbol).toBe('S00');
    expect(ex[11].plan.symbol).toBe('S29');
    expect(examplesOf(items, 1).map((x) => x.plan.symbol)).toEqual(['S14']); // the worked trade: the middle one
  });
});

describe('the build\'s own boundaries', () => {
  it('the pure modules import no fetcher, no store and no clock-reading run file', () => {
    for (const f of ['follow.mjs', 'trades.mjs', 'tally.mjs', 'render.mjs']) {
      const text = readFileSync(path.join(HERE, f), 'utf8');
      expect(text).not.toMatch(/fetch\.mjs|firebase|readProduction|run\.mjs['"]/);
      expect(text).not.toMatch(/Date\.now\(\)|new Date\(\)/);
    }
  });
  it('the first measurement\'s code is imported, never copied: the levels and prices come from its modules', () => {
    const text = readFileSync(path.join(HERE, 'follow.mjs'), 'utf8');
    expect(text).toMatch(/from '\.\.\/base-cards-first-measurement\/cards\.mjs'/);
    expect(text).toMatch(/from '\.\.\/base-cards-first-measurement\/prices\.mjs'/);
    expect(text).toMatch(/sessionAfter, slotSessions \} from '\.\.\/\.\.\/\.\.\/api\/_utils\/practiceField\/windows\.js'/);
  });
});
