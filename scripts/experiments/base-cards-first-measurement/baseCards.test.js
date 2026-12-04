// scripts/experiments/base-cards-first-measurement/baseCards.test.js
//
// The two base cards, first measurement: the definitions (cards.mjs), checked against the cards' own worked example
// (card §4) and the edges the prompt names. No network, no store, no model.

import { describe, it, expect } from 'vitest';
import {
  setupOf, factsOf, levelsOf, planAt, stopDistanceOf, alignedNewestFirst, trendReadings, sectorReading, correlation60,
  bookFit, walkGates, watchlistOf, rankTrend, rankDiversifier, TREND_GATES, DIVERSIFIER_GATES, OVERLAP_CUTOFF,
} from './cards.mjs';
import { computeRS } from '../../../api/_utils/indexIntelligence.js';

/** An evaluator-shaped entry with the four facts the levels read. */
const entryOf = ({ C = 100, lows = [99.2, 98, 98.6], A = 1.6, H = 104, verdict = 'valid', ps = ['pullback_resume'], asOf = '2026-11-02', refusal = null, reason = null } = {}) => ({
  verdict, reason, patternsSatisfied: ps, asOf, refusal,
  factsUsed: { C: { value: C }, ATR: { value: A }, swingHigh: { value: H } },
  evidence: { pullbackLows: lows.map((low, i) => ({ date: `d${i}`, low })) },
});

describe('the setup (card §1, prompt §3.1)', () => {
  it('a valid pullback needs pullback_resume among the satisfied patterns, not only as the primary pattern', () => {
    expect(setupOf(entryOf({ ps: ['breakout', 'pullback_resume'] })).kind).toBe('valid_pullback');
    expect(setupOf(entryOf({ ps: ['pullback_resume'] })).kind).toBe('valid_pullback');
  });
  it('a valid breakout alone does not count, and is not a gap', () => {
    expect(setupOf(entryOf({ ps: ['breakout'] }))).toEqual({ kind: 'no_pullback', why: 'valid_breakout_only' });
  });
  it('unknown, refused, missing and stale records are evidence gaps, by kind', () => {
    expect(setupOf(null)).toEqual({ kind: 'gap', why: 'missing_record' });
    expect(setupOf(entryOf({ verdict: 'unknown', reason: 'missing_fact', ps: [] }))).toEqual({ kind: 'gap', why: 'unknown:missing_fact' });
    expect(setupOf(entryOf({ verdict: 'unknown', refusal: { reason: 'basis_discontinuity' } }))).toEqual({ kind: 'gap', why: 'refused:basis_discontinuity' });
    expect(setupOf(entryOf({ asOf: '2026-10-30' }), { expectedSession: '2026-11-02' })).toEqual({ kind: 'gap', why: 'stale_record' });
  });
  it('an invalid verdict is a plain no-pullback', () => {
    expect(setupOf(entryOf({ verdict: 'invalid', reason: 'extended' }))).toEqual({ kind: 'no_pullback', why: 'invalid:extended' });
  });
});

describe('the levels (card §1 and the paired example, card §4)', () => {
  const lv = levelsOf(factsOf(entryOf()));
  it('L is the lowest of all three lows; S = L − 0.25 × A; T = H', () => {
    expect(factsOf(entryOf()).L).toBe(98);
    expect(lv).toMatchObject({ status: 'measurable', S: 97.6, T: 104, C: 100 });
  });
  it('at the close the stock offers $4.00 for $2.40 of risk, 1.67 to 1', () => {
    const p = planAt(lv, 100);
    expect(p.cls).toBe('qualifies');
    expect(p.ratio.toFixed(2)).toBe('1.67');
  });
  it('at $100.60 it qualifies at 1.13 to 1; at $100.80 exactly 1 to 1 qualifies; at $101.50 it does not', () => {
    expect(planAt(lv, 100.6).cls).toBe('qualifies');
    expect(planAt(lv, 100.6).ratio.toFixed(2)).toBe('1.13');
    expect(planAt(lv, 100.8).cls).toBe('qualifies');
    expect(planAt(lv, 100.81).cls).toBe('under_1_to_1');
    expect(planAt(lv, 101.5).cls).toBe('under_1_to_1');
  });
  it('equality is compared exactly, on a non-dyadic boundary (float would miss it)', () => {
    // S = 4.77 − 0.25 × 2.2 = 4.22, T = 9.53: the midpoint 6.875 is exactly 1 to 1.
    const l = levelsOf({ C: 5, L: 4.77, A: 2.2, H: 9.53 });
    expect(l.S).toBe(4.22);
    expect(planAt(l, 6.875).cls).toBe('qualifies');
    expect(planAt(l, 6.876).cls).toBe('under_1_to_1');
  });
  it('a price at or below the stop, or at or above the target, never qualifies', () => {
    expect(planAt(lv, 97.6).cls).toBe('at_or_below_stop');
    expect(planAt(lv, 104).cls).toBe('at_or_above_target');
  });
  it('H ≤ C: prior high already reached, no ratio', () => {
    expect(levelsOf({ C: 104, L: 98, A: 1.6, H: 104 }).status).toBe('prior_high_reached');
    expect(levelsOf({ C: 105, L: 98, A: 1.6, H: 104 }).status).toBe('prior_high_reached');
  });
  it('unavailable: a missing input, A ≤ 0, S ≤ 0, S ≥ C', () => {
    expect(levelsOf(factsOf(entryOf({ lows: [99, null, 98] }))).status).toBe('unavailable');
    expect(levelsOf({ C: 100, L: 98, A: 0, H: 104 })).toMatchObject({ status: 'unavailable', why: 'atr_not_positive' });
    expect(levelsOf({ C: 100, L: 0.2, A: 1, H: 104 })).toMatchObject({ status: 'unavailable', why: 'stop_not_positive' });
    expect(levelsOf({ C: 100, L: 0.25, A: 1, H: 104 })).toMatchObject({ status: 'unavailable', why: 'stop_not_positive' });
    expect(levelsOf({ C: 100, L: 100.5, A: 1, H: 104 })).toMatchObject({ status: 'unavailable', why: 'stop_at_or_above_close' });
    expect(levelsOf({ C: 100, L: 100.25, A: 1, H: 104 })).toMatchObject({ status: 'unavailable', why: 'stop_at_or_above_close' });
  });
  it('unavailable is decided before the prior high', () => {
    expect(levelsOf({ C: 100, L: 101, A: 1, H: 99 }).status).toBe('unavailable');
  });
  it('the stop distance is (C − S) ÷ C', () => {
    expect(stopDistanceOf(lv)).toBeCloseTo(0.024, 12);
  });
});

/** Date → close maps over consecutive day labels, newest last. */
const DAYS = Array.from({ length: 80 }, (_, i) => `2026-0${1 + Math.floor(i / 28)}-${String(1 + (i % 28)).padStart(2, '0')}`);
const mapOf = (f, days = DAYS) => new Map(days.map((d, i) => [d, f(i)]));

describe('the Trend Follower readings (card §2, prompt §3.2)', () => {
  const night = DAYS[DAYS.length - 1];
  const spy = mapOf((i) => 100 + i * 0.1);
  it('the market reading is the product\'s computeRS change on date-aligned closes', () => {
    const stock = mapOf((i) => 50 + i * 0.2);
    const r = trendReadings({ stock, spy, fund: spy, night });
    const a = alignedNewestFirst(stock, spy, night);
    expect(r.market.value).toBe(computeRS(a.a, a.b, 20).change);
    expect(r.market.known).toBe(true);
    expect(r.trend.known).toBe(true);
  });
  it('a stock with no bar on the night has unknown readings, never failed gates', () => {
    const stock = mapOf((i) => 50 + i, DAYS.slice(0, -1));
    const r = trendReadings({ stock, spy, fund: spy, night });
    expect(r.market).toMatchObject({ known: false, why: 'no_bar_on_the_night' });
    expect(r.trend).toMatchObject({ known: false });
    expect(r.sector).toMatchObject({ known: false });
  });
  it('short history: unknown, where computeRSTrend alone would say "flat"', () => {
    const short = DAYS.slice(-9);
    const r = trendReadings({ stock: mapOf((i) => 10 + i, short), spy: mapOf(() => 10, short), fund: null, night });
    expect(r.trend).toMatchObject({ known: false, why: 'short_history' });
    expect(r.market).toMatchObject({ known: false, why: 'short_history' });
    expect(r.sector).toMatchObject({ known: false, why: 'no_sector' });
  });
  it('dates are matched, not positions: a missing benchmark day is skipped on both sides', () => {
    const fundDays = DAYS.filter((_, i) => i !== DAYS.length - 5);
    const fund = mapOf(() => 100, fundDays);
    const stock = mapOf((i) => 50 + i);
    const a = alignedNewestFirst(stock, fund, night);
    expect(a.dates.includes(DAYS[DAYS.length - 5])).toBe(false);
    expect(sectorReading({ stock, fund, night }).value).toBe(computeRS(a.a, a.b, 20).change);
  });
  it('the gates: market > 0, sector > 0, trend rising', () => {
    const c = (market, sector, trend) => ({ readings: { market: { value: market, known: market !== null }, sector: { value: sector, known: sector !== null }, trend: { value: trend, known: trend !== null } } });
    const { outcomes, alone } = walkGates([c(1, 1, 'rising'), c(0, 1, 'rising'), c(1, -1, 'rising'), c(1, 1, 'flat'), c(null, -1, 'falling'), c(-1, -1, 'falling')], TREND_GATES);
    expect(outcomes).toEqual(['pass', 'fail:market', 'fail:sector', 'fail:trend', 'unknown:market', 'fail:market']);
    expect(alone).toEqual({ market: { fails: 2, unknown: 1 }, sector: { fails: 3, unknown: 0 }, trend: { fails: 3, unknown: 0 } });
  });
  it('ranking: market descending, then sector descending, then symbol', () => {
    const c = (symbol, market, sector) => ({ symbol, readings: { market: { value: market }, sector: { value: sector } } });
    const list = [c('B', 2, 1), c('A', 2, 1), c('C', 3, 0), c('D', 2, 5)].sort(rankTrend);
    expect(list.map((x) => x.symbol)).toEqual(['C', 'D', 'A', 'B']);
  });
  it('the watchlist keeps the first five passing names, with no reward floor', () => {
    const cands = Array.from({ length: 7 }, (_, i) => ({ symbol: `S${i}`, readings: { market: { value: i }, sector: { value: 0 } } }));
    const w = watchlistOf(cands, cands.map((_, i) => (i === 6 ? 'fail:market' : 'pass')), rankTrend);
    expect(w.map((x) => x.symbol)).toEqual(['S5', 'S4', 'S3', 'S2', 'S1']);
  });
});

describe('the Diversifier readings (card §3 and the paired example, card §4)', () => {
  const night = DAYS[DAYS.length - 1];
  /** A series whose daily returns are a weighted mix of two independent zig-zags, so its correlation is known in sign. */
  const zig = (i) => (i % 2 ? 1 : -1) * (1 + (i % 7) / 10);
  const zag = (i) => (i % 3 === 0 ? 1.5 : -0.7) + (i % 5) / 10;
  const levels = (f) => { let p = 100; return mapOf((i) => { p *= 1 + f(i) / 100; return p; }); };
  const cand = levels(zig);
  it('the same instrument held counts +1; a book with holdings has exposure and overlap', () => {
    const fit = bookFit({ book: { holdings: [{ key: 'h1', symbol: 'AAA', sector: 'XLK', weight: 0.5, closes: cand }, { key: 'h2', symbol: 'BBB', sector: 'XLE', weight: 0.5, closes: levels(zag) }] }, symbol: 'AAA', sector: 'XLK', closes: cand, night });
    expect(fit.known).toBe(true);
    expect(fit.exposure).toBe(0.5);
    expect(fit.pairs[0].corr).toBe(1);
    expect(fit.overlap).toBeCloseTo(0.5 + 0.5 * Math.max(0, fit.pairs[1].corr), 12);
  });
  it('the card\'s arithmetic: 0.5 × 0.94 + 0.3 × 0.90 + 0.2 × 0.20 = 0.78 passes on overlap; 0.21 qualifies', () => {
    const overlap = (pairs) => pairs.reduce((s, [w, c]) => s + w * Math.max(c, 0), 0);
    const g = DIVERSIFIER_GATES.find((x) => x.id === 'overlap');
    expect(overlap([[0.5, 0.94], [0.3, 0.9], [0.2, 0.2]])).toBeCloseTo(0.78, 12);
    expect(g.passes({ value: 0.78 })).toBe(false);
    expect(g.passes({ value: OVERLAP_CUTOFF })).toBe(false);
    expect(g.passes({ value: 0.21 })).toBe(true);
    expect(g.passes({ value: null })).toBe(true); // a verified all-cash book: no holdings to compare
  });
  it('a negative correlation contributes nothing', () => {
    const neg = new Map([...cand].map(([d, v]) => [d, 10000 / v]));
    const fit = bookFit({ book: { holdings: [{ key: 'h1', symbol: 'ZZZ', sector: 'XLE', weight: 1, closes: neg }] }, symbol: 'AAA', sector: 'XLK', closes: cand, night });
    expect(fit.pairs[0].corr).toBeLessThan(0);
    expect(fit.overlap).toBe(0);
  });
  it('book fit unknown: holdings unknown, a holding with no sector, a thin series', () => {
    expect(bookFit({ book: null, symbol: 'AAA', sector: 'XLK', closes: cand, night })).toMatchObject({ known: false, why: 'holdings_unknown' });
    expect(bookFit({ book: { holdings: [{ key: 'h', symbol: 'X', sector: null, weight: 1, closes: cand }] }, symbol: 'AAA', sector: 'XLK', closes: cand, night })).toMatchObject({ known: false, why: 'holding_no_sector' });
    const thin = mapOf((i) => 50 + i, DAYS.slice(-60));
    expect(bookFit({ book: { holdings: [{ key: 'h', symbol: 'X', sector: 'XLE', weight: 1, closes: thin }] }, symbol: 'AAA', sector: 'XLK', closes: cand, night })).toMatchObject({ known: false, why: 'thin_return_series' });
  });
  it('the correlation uses exactly 60 matched returns: 61 matched closes are enough, 60 are not', () => {
    expect(correlation60(cand, mapOf((i) => 50 + Math.sin(i), DAYS.slice(-61)), night)).not.toBeNull();
    expect(correlation60(cand, mapOf((i) => 50 + Math.sin(i), DAYS.slice(-60)), night)).toBeNull();
  });
  it('a verified all-cash book: exposure 0, no holdings, no pair history needed', () => {
    expect(bookFit({ book: { cash: true }, symbol: 'AAA', sector: null, closes: new Map(), night })).toEqual({ known: true, exposure: 0, overlap: null, pairs: [], noHoldings: true });
  });
  it('ranking: lower exposure, lower overlap, higher sector leadership, symbol', () => {
    const c = (symbol, exposure, overlap, sector) => ({ symbol, fit: { exposure, overlap }, readings: { sector: { value: sector } } });
    const list = [c('A', 0.2, 0.1, 5), c('B', 0, 0.5, 1), c('C', 0, 0.2, 1), c('D', 0, 0.2, 3), c('E', 0, 0.2, 3)].sort(rankDiversifier);
    expect(list.map((x) => x.symbol)).toEqual(['D', 'E', 'C', 'B', 'A']);
  });
});

// ---- Stage 1 cannot see a later bar (rule 10) ----------------------------------------------------------------------------

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildNight, cutAt } from './stage1.mjs';
import { seriesFor, sessionsBetween } from './dryRun.mjs';
import { windowBarStart, firstWindowPrice, windowPrice, priceBasisChanged } from './prices.mjs';
import { TICKER_TO_SECTOR } from '../../../api/_utils/rankingConfig.js';
import { classificationOf } from '../../../api/_utils/practiceField/symbols.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const importsOf = (file) => [...readFileSync(path.join(HERE, file), 'utf8').matchAll(/^import[^'"]*['"]([^'"]+)['"]/gm)].map((m) => m[1]);

describe('stage 1 sees nothing dated after the night (rule 10)', () => {
  const sessions = sessionsBetween('2026-01-05', '2026-12-03');
  const list = ['AAPL', 'XOM', 'JPM', 'MSFT', 'NVDA', 'CVX', 'LLY', 'HD'];
  const symbols = ['SPY', 'XLK', 'XLE', 'XLF', 'XLV', 'XLY', ...list];
  const base = Object.fromEntries(symbols.map((s) => [s, seriesFor(s, sessions)]));
  const books = [{ label: 'book 2', state: { values: { XOM: 6000, LLY: 4000 }, pending: [] } }];
  const args = (payloads, night) => ({ night, list, listSource: 'today', payloads, storedRecords: {}, fundOf: (s) => TICKER_TO_SECTOR[s] ?? null, sectorOf: classificationOf, books, spy: 'SPY' });
  // The first night in the autumn with a valid pullback, so the proof exercises every reading.
  const night = sessions.filter((d) => d >= '2026-09-01').find((d) => buildNight(args(base, d)).valid.length > 0);
  const run = (payloads) => JSON.stringify(buildNight(args(payloads, night)));
  const plain = run(base);
  it('the record has valid pullbacks to test with (the proof exercises the readings)', () => {
    const rec = JSON.parse(plain);
    expect(rec.valid.length).toBeGreaterThan(0);
    expect(Object.keys(rec.trend.outcomes).length).toBe(rec.valid.length);
  });
  it('rows after the night rewritten (every price tripled) give the same record, byte for byte', () => {
    const later = Object.fromEntries(Object.entries(base).map(([s, rows]) => [s, rows.map((r) => (r.date > night ? { ...r, open: r.open * 3, high: r.high * 3, low: r.low * 3, close: r.close * 3, adjusted_close: r.adjusted_close * 3 } : r))]));
    expect(run(later)).toBe(plain);
  });
  it('rows after the night removed give the same record', () => {
    expect(run(Object.fromEntries(Object.entries(base).map(([s, rows]) => [s, rows.filter((r) => r.date <= night)])))).toBe(plain);
  });
  it('control: a row ON the night changed does change the record', () => {
    const moved = Object.fromEntries(Object.entries(base).map(([s, rows]) => [s, rows.map((r) => (r.date === night ? { ...r, close: r.close * 1.07, adjusted_close: r.adjusted_close * 1.07, high: r.high * 1.07 } : r))]));
    expect(run(moved)).not.toBe(plain);
  });
  it('cutAt keeps rows dated on or before the night, as fresh objects', () => {
    const rows = cutAt(base.AAPL, night);
    expect(rows.every((r) => r.date <= night)).toBe(true);
    expect(rows[0]).not.toBe(base.AAPL.find((r) => r.date === rows[0].date));
  });
  it('stage 1 imports nothing that reads a next-session price', () => {
    expect(importsOf('stage1.mjs')).toEqual(['../setup-frequency/storeReplay.mjs', '../../../api/_utils/marketDataCache.js', './cards.mjs']);
    expect(importsOf('cards.mjs').some((s) => /prices|fetch|stage2/.test(s))).toBe(false);
  });
});

describe('the first window (prompt §5)', () => {
  it('the bar ending at 10:00 Eastern starts at 9:55, in winter and in summer', () => {
    expect(new Date(windowBarStart('2026-12-03', 'open30')).toISOString()).toBe('2026-12-03T14:55:00.000Z');
    expect(new Date(windowBarStart('2026-07-15', 'open30')).toISOString()).toBe('2026-07-15T13:55:00.000Z');
    expect(new Date(windowBarStart('2026-12-03', 'midday')).toISOString()).toBe('2026-12-03T17:40:00.000Z');
    expect(windowBarStart('2026-12-05', 'open30')).toBeNull(); // a Saturday
  });
  it('only the exact 9:55 bar counts: a missing bar is a missing price, never a neighbour', () => {
    const bar = (t, close) => ({ datetime: t, open: close, high: close, low: close, close, volume: 1 });
    const both = [bar('2026-12-03 14:50:00', 10), bar('2026-12-03 14:55:00', 11), bar('2026-12-03 15:00:00', 12)];
    expect(firstWindowPrice(both, '2026-12-03')).toBe(11);
    expect(firstWindowPrice([both[0], both[2]], '2026-12-03')).toBeNull();
    expect(windowPrice(both, '2026-12-03', 'midday')).toBeNull();
  });
  it('a split between the night and the next session is a price-basis change', () => {
    const sessions = sessionsBetween('2026-01-05', '2026-12-03');
    const split = seriesFor('AAPL', sessions, { split: '2026-10-16' });
    expect(priceBasisChanged({ payload: split, symbol: 'AAPL', next: '2026-10-16' })).toBe(true);
    expect(priceBasisChanged({ payload: split, symbol: 'AAPL', next: '2026-10-19' })).toBe(false);
    expect(priceBasisChanged({ payload: seriesFor('AAPL', sessions), symbol: 'AAPL', next: '2026-10-16' })).toBe(false);
  });
});
