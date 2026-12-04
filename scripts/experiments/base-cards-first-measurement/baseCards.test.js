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

// ---- What is counted (prompt §6) and the three readings (prompt §7) ------------------------------------------------------

import { READINGS, countUnits, bySource, overlapTest, storedVsRebuilt } from './counts.mjs';
import { holdingsOf, capturedLate } from './stage1.mjs';

describe('the three readings, at their thresholds (prompt §7)', () => {
  const [R1, R2, R3] = READINGS;
  it('R1: empty on more than half the units; exactly half is not more than half', () => {
    expect(R1.test({ units: 119, emptyUnits: 60 })).toBe(true);
    expect(R1.test({ units: 119, emptyUnits: 59 })).toBe(false);
    expect(R1.test({ units: 120, emptyUnits: 60 })).toBe(false);
    expect(R1.test({ units: 0, emptyUnits: 0 })).toBe(false);
  });
  it('R2: fewer than 1 in 4 measurable close plans at least 1 to 1; exactly 1 in 4 is not fewer', () => {
    expect(R2.test({ measurable: 100, closeQualifies: 24 })).toBe(true);
    expect(R2.test({ measurable: 100, closeQualifies: 25 })).toBe(false);
    expect(R2.test({ measurable: 0, closeQualifies: 0 })).toBe(false);
  });
  it('R3: any single gate alone removing more than 8 in 10; exactly 8 in 10 is not more', () => {
    expect(R3.test({ valid: 100, gates: [{ aloneFails: 10 }, { aloneFails: 81 }] })).toBe(true);
    expect(R3.test({ valid: 100, gates: [{ aloneFails: 80 }, { aloneFails: 80 }] })).toBe(false);
    expect(R3.test({ valid: 0, gates: [{ aloneFails: 0 }] })).toBe(false);
  });
});

describe('the counts (prompt §6)', () => {
  const zero = { market: { fails: 0, unknown: 0 }, sector: { fails: 0, unknown: 0 }, trend: { fails: 0, unknown: 0 } };
  const units = [
    { night: 'n1', setupSource: 'rebuilt', listSize: 10, valid: ['A', 'B', 'C', 'D'], walk: {
      outcomes: { A: 'pass', B: 'fail:market', C: 'unknown:sector', D: 'fail:trend' },
      alone: { market: { fails: 1, unknown: 0 }, sector: { fails: 1, unknown: 1 }, trend: { fails: 2, unknown: 0 } },
      usable: ['A', 'B', 'D'], watchlist: ['A'] } },
    { night: 'n2', setupSource: 'stored', listSize: 12, valid: [], walk: { outcomes: {}, alone: zero, usable: [], watchlist: [] } },
    { night: 'n3', setupSource: 'rebuilt', listSize: 11, valid: ['E', 'F'], walk: { outcomes: { E: 'pass', F: 'pass' }, alone: zero, usable: ['E', 'F'], watchlist: ['E', 'F'] } },
  ];
  const m = (close, fw, open, stopDistance) => ({ levels: 'measurable', close: { cls: close }, firstWindow: { cls: fw }, open: { cls: open }, stopDistance });
  const checks = {
    n1: { A: m('qualifies', 'qualifies', 'under_1_to_1', 0.02), B: { levels: 'unavailable', why: 'stop_at_or_above_close' }, C: { levels: 'prior_high_reached' }, D: m('under_1_to_1', 'qualifies', 'qualifies', 0.05) },
    n3: { E: m('qualifies', 'no_price', 'qualifies', 0.04), F: m('qualifies', 'under_1_to_1', 'basis_changed', 0.025) },
  };
  const ids = ['market', 'sector', 'trend'];
  const c = countUnits(units, checks, ids);
  it('the funnel: list, valid, usable, passing, on the watchlist', () => {
    expect(c.funnel).toEqual({ units: 3, list: 33, valid: 6, usable: 5, pass: 3, watchlist: 3 });
  });
  it('each gate alone and in the card\'s order, unknowns beside the fails', () => {
    expect(c.gates).toEqual([
      { id: 'market', aloneFails: 1, aloneUnknown: 0, inOrderFails: 1, inOrderUnknown: 0 },
      { id: 'sector', aloneFails: 1, aloneUnknown: 1, inOrderFails: 0, inOrderUnknown: 1 },
      { id: 'trend', aloneFails: 2, aloneUnknown: 0, inOrderFails: 1, inOrderUnknown: 0 },
    ]);
  });
  it('the watchlist\'s plans: the first window and the open counted only on close-qualified plans with a usable price', () => {
    expect(c.watch).toMatchObject({ names: 3, measurable: 3, closeQualifies: 3, fwUsable: 2, fwStill: 1, openUsable: 2, openStill: 1 });
    expect(c.watch.firstWindow).toEqual({ qualifies: 1, no_price: 1, under_1_to_1: 1 });
    expect(c.watch.open).toEqual({ under_1_to_1: 1, qualifies: 1, basis_changed: 1 });
    expect(c.watch.stopDistance).toEqual({ n: 3, min: 0.02, median: 0.025, max: 0.04, under3pct: 2 });
  });
  it('across all valid pullbacks: every level class by kind, and the measurable plans', () => {
    expect(c.all.levels).toEqual({ measurable: 4, 'unavailable:stop_at_or_above_close': 1, prior_high_reached: 1 });
    expect(c.all).toMatchObject({ names: 6, measurable: 4, closeQualifies: 3, fwUsable: 2, fwStill: 1 });
    expect(c.all.stopDistance).toEqual({ n: 4, min: 0.02, median: 0.0325, max: 0.05, under3pct: 2 });
  });
  it('the nights: empty units and names per unit; the readings read these counts', () => {
    expect(c.nights).toEqual({ units: 3, emptyUnits: 1, perUnit: { n: 3, min: 0, median: 1, max: 2 } });
    expect(c.readings.map((r) => r.holds)).toEqual([false, false, false]);
    const quiet = countUnits([units[1], units[1], units[0]], checks, ids);
    expect(quiet.readings[0].holds).toBe(true);
  });
  it('stored and rebuilt nights apart, then together', () => {
    const b = bySource(units, checks, ids);
    expect([b.rebuilt.funnel.units, b.storedOrMixed.funnel.units, b.all.funnel.units]).toEqual([2, 1, 3]);
    expect(b.rebuilt.funnel.valid).toBe(6);
  });
  it('the overlap test: invested book-nights only; 0.75 itself is excluded; thin history apart', () => {
    const fit = (overlap) => ({ exposure: 0, overlap, pairs: [] });
    const u = [
      { invested: true, known: true, valid: ['X', 'Y', 'Z', 'W'], walk: { fits: { X: fit(0.75), Y: fit(0.7499), Z: { unknown: 'thin_return_series' }, W: fit(1) } } },
      { invested: false, known: true, valid: ['X'], walk: { fits: { X: fit(0.9) } } },
      { invested: false, known: false, valid: [], walk: { fits: {} } },
    ];
    expect(overlapTest(u)).toEqual({ bookNights: 3, knownBookNights: 2, investedBookNights: 1, candidates: 4, withHistory: 3, without: { thin_return_series: 1 }, excluded: 2 });
  });
  it('stored against rebuilt: exact agreement per field; a stored record with no rebuilt one apart', () => {
    const s = { v: 'valid', ps: ['pullback_resume'], C: 1, L: 2, A: 3, H: 4 };
    const nights = [{ names: {
      A: { src: 'stored', late: true, vsRebuilt: { stored: s, rebuilt: { ...s, A: 3.0001 } } },
      B: { src: 'stored', late: false, vsRebuilt: { stored: s, rebuilt: null } },
      C: { src: 'rebuilt' },
    } }];
    expect(storedVsRebuilt(nights)).toEqual({ pairs: 1, noRebuilt: 1, verdict: 1, patterns: 1, C: 1, L: 1, A: 0, H: 1, late: 1, storedNames: 2 });
  });
});

describe('stage 1\'s book and capture-time helpers', () => {
  it('weights are each holding\'s share of invested equity; zero and unknown values are left out', () => {
    expect(holdingsOf({ B: 3000, A: 1000, Z: 0, Q: Number.NaN })).toEqual([{ key: 'A', symbol: 'A', weight: 0.25 }, { key: 'B', symbol: 'B', weight: 0.75 }]);
    expect(holdingsOf({})).toEqual([]);
  });
  it('captured late: after 6:00 pm Eastern on the session day, in winter and in summer', () => {
    expect(capturedLate('2026-12-02T21:00:00.000Z', '2026-12-02')).toBe(false); // 4:00 pm EST
    expect(capturedLate('2026-12-02T23:00:00.000Z', '2026-12-02')).toBe(false); // 6:00 pm EST exactly
    expect(capturedLate('2026-12-02T23:00:30.000Z', '2026-12-02')).toBe(true); // 30 seconds after 6:00 pm
    expect(capturedLate('2026-12-02T23:01:00.000Z', '2026-12-02')).toBe(true);
    expect(capturedLate('2026-12-03T05:30:00.000Z', '2026-12-02')).toBe(true); // 12:30 am the next day
    expect(capturedLate('2026-07-15T22:00:00.000Z', '2026-07-15')).toBe(false); // 6:00 pm EDT exactly
    expect(capturedLate('2026-07-15T22:05:00.000Z', '2026-07-15')).toBe(true);
    expect(capturedLate('not a time', '2026-07-15')).toBeNull();
  });
});

describe('stage 1: the stored record first, and each book\'s own list (prompt §2, §3.3)', () => {
  const sessions = sessionsBetween('2026-01-05', '2026-12-03');
  const list = ['AAPL', 'XOM', 'JPM', 'MSFT', 'NVDA', 'CVX', 'LLY', 'HD'];
  const symbols = ['SPY', 'XLK', 'XLE', 'XLF', 'XLV', 'XLY', ...list];
  const base = Object.fromEntries(symbols.map((s) => [s, seriesFor(s, sessions)]));
  const args = (night, extra = {}) => ({ night, list, listSource: 'today', payloads: base, storedRecords: {}, fundOf: (s) => TICKER_TO_SECTOR[s] ?? null, sectorOf: classificationOf, books: [], spy: 'SPY', ...extra });
  const night = sessions.filter((d) => d >= '2026-09-01').find((d) => buildNight(args(d)).valid.length >= 2);
  const plain = buildNight(args(night));
  it('a stored record is used in place of the rebuilt one, labelled stored, with its rebuilt verdict kept beside it', () => {
    const notValid = list.find((s) => !plain.valid.includes(s));
    const stored = { entry: entryOf({ asOf: night }), capturedAt: `${night}T21:30:00.000Z` };
    const rec = buildNight(args(night, { storedRecords: { [notValid]: stored } }));
    expect(rec.names[notValid].src).toBe('stored');
    expect(rec.names[notValid].setup.kind).toBe('valid_pullback');
    expect(rec.names[notValid].rebuiltValid).toBe(false);
    expect(rec.names[notValid].late).toBe(false);
    expect(rec.valid).toContain(notValid);
    expect(rec.setupSource).toBe('mixed');
  });
  it('a stored record dated another session is a stale-record gap', () => {
    const sym = plain.valid[0];
    const rec = buildNight(args(night, { storedRecords: { [sym]: { entry: entryOf({ asOf: '2026-01-02' }), capturedAt: `${night}T21:30:00.000Z` } } }));
    expect(rec.names[sym].setup).toEqual({ kind: 'gap', why: 'stale_record' });
    expect(rec.gaps.stale_record).toBe(1);
    expect(rec.valid).not.toContain(sym);
  });
  it('a book\'s held and pending names leave its own list; the all-cash start keeps them', () => {
    const [held, pending] = plain.valid;
    const rec = buildNight(args(night, { books: [{ label: 'book 2', state: { values: { [held]: 5000, XOM: 5000 }, pending: [pending] } }] }));
    expect(Object.keys(rec.popA[0].outcomes)).not.toContain(held);
    expect(Object.keys(rec.popA[0].outcomes)).not.toContain(pending);
    expect(Object.keys(rec.cash.outcomes)).toEqual(expect.arrayContaining([held, pending]));
    expect(rec.popA[0]).toMatchObject({ known: true, invested: true });
    expect(rec.popA[0].holdings.map((h) => h.weight)).toEqual([0.5, 0.5]);
  });
  it('a book-night with unknown holdings: book fit unknown for every candidate, so no watchlist place', () => {
    const rec = buildNight(args(night, { books: [{ label: 'book 3', state: null }] }));
    expect(rec.popA[0].known).toBe(false);
    expect(Object.values(rec.popA[0].fits).every((f) => f.unknown === 'holdings_unknown')).toBe(true);
    expect(rec.popA[0].watchlist).toEqual([]);
  });
});

// ---- The review's fixes (findings 1, 2, 3, 4, 5, 9) --------------------------------------------------------------------

import { inputLabelOf, unitsOf, populationA } from './counts.mjs';
import { checkName } from './stage2.mjs';

describe('the split check: unknown is never "no split" (review findings 4, 5)', () => {
  const sessions = sessionsBetween('2026-01-05', '2026-12-03');
  const split = seriesFor('AAPL', sessions, { split: '2026-10-16' });
  it('no series: unknown', () => {
    expect(priceBasisChanged({ payload: undefined, symbol: 'AAPL', next: '2026-10-16' })).toBeNull();
    expect(priceBasisChanged({ payload: [], symbol: 'AAPL', next: '2026-10-16' })).toBeNull();
  });
  it('the next session\'s adjusted close missing: unknown, though a split is there', () => {
    const noAdj = split.map((r) => { if (r.date !== '2026-10-16') return r; const copy = { ...r }; delete copy.adjusted_close; return copy; });
    expect(priceBasisChanged({ payload: noAdj, symbol: 'AAPL', next: '2026-10-16' })).toBeNull();
  });
  it('a bar missing inside the window: unknown', () => {
    const idx = split.findIndex((r) => r.date === '2026-10-16');
    const holed = split.filter((_, i) => i !== idx + 30);
    expect(priceBasisChanged({ payload: holed, symbol: 'AAPL', next: '2026-10-16' })).toBeNull();
  });
  it('stage 2 counts an unknown basis apart, never as a failed plan, and does not throw on a missing series', () => {
    const rec = { facts: { C: 100, L: 98, A: 1.6, H: 104 } };
    const c = checkName({ rec, symbol: 'AAPL', next: '2026-10-16', payload: undefined, candles: [] });
    expect(c.firstWindow.cls).toBe('basis_unknown');
    expect(c.open.cls).toBe('basis_unknown');
    expect(c.close.cls).toBe('qualifies');
  });
});

describe('each input carries its own label; population A counts known book-nights only (review findings 1, 2, 3, 9c)', () => {
  it('stored, stored and captured late, rebuilt', () => {
    expect(inputLabelOf({ src: 'stored', late: false })).toBe('stored');
    expect(inputLabelOf({ src: 'stored', late: true })).toBe('stored_late');
    expect(inputLabelOf({ src: 'rebuilt' })).toBe('rebuilt');
  });
  const walk = (outcomes, watchlist) => ({ outcomes, alone: { sector: { fails: 0, unknown: 0 }, overlap: { fails: 0, unknown: 0 } }, usable: Object.keys(outcomes), watchlist, fits: {} });
  const nights = [{
    night: 'n1', setupSource: 'mixed', listSource: 'today', listSize: 4,
    names: { A: { src: 'stored', late: true }, B: { src: 'stored', late: false }, C: { src: 'rebuilt' }, D: { src: 'rebuilt' } },
    trend: walk({ A: 'pass', B: 'pass', C: 'pass' }, ['A', 'C']),
    cash: walk({ A: 'pass', B: 'pass', C: 'pass' }, ['A']),
    popA: [
      { label: 'book 2', known: true, invested: true, taken: ['B', 'X'], ...walk({ A: 'pass', C: 'pass' }, ['C']) },
      { label: 'book 3', known: false, invested: false, taken: [], ...walk({ A: 'unknown:overlap', B: 'unknown:overlap', C: 'unknown:overlap' }, []) },
    ],
  }];
  const m = { levels: 'measurable', close: { cls: 'qualifies' }, firstWindow: { cls: 'qualifies' }, open: { cls: 'qualifies' }, stopDistance: 0.05 };
  const checks = { n1: { A: m, B: m, C: { ...m, close: { cls: 'under_1_to_1' } } } };
  it('the counts split by each valid pullback\'s own label', () => {
    const c = countUnits(unitsOf(nights, 'trend'), checks, ['sector', 'overlap']);
    expect(c.byInput.stored_late).toMatchObject({ valid: 1, pass: 1, watchlist: 1, watchMeasurable: 1, watchCloseQualifies: 1, watchFwStill: 1 });
    expect(c.byInput.stored).toMatchObject({ valid: 1, pass: 1, watchlist: 0, allCloseQualifies: 1 });
    expect(c.byInput.rebuilt).toMatchObject({ valid: 1, pass: 1, watchlist: 1, watchCloseQualifies: 0, watchMeasurable: 1 });
  });
  it('a book\'s list leaves out its own held and pending names that are on the list', () => {
    const u = unitsOf(nights, 'books');
    expect(u.map((x) => x.listSize)).toEqual([3, 4]);
  });
  it('a book-night with unknown holdings is counted beside, never as an empty watchlist', () => {
    const p = populationA(unitsOf(nights, 'books'), checks, ['sector', 'overlap'], ['book 2', 'book 3']);
    expect(p.unknownBookNights).toEqual({ all: 1, perBook: { 'book 2': 0, 'book 3': 1 } });
    expect(p.all.nights).toMatchObject({ units: 1, emptyUnits: 0 });
    expect(p.all.funnel.valid).toBe(2);
    expect(p.perBook['book 3'].nights.units).toBe(0);
    expect(p.investedOnly.funnel.units).toBe(1);
  });
});

describe('the refuter\'s fixes (refuter findings 4 and B)', () => {
  const sessions = sessionsBetween('2026-01-05', '2026-12-03');
  const payload = seriesFor('AAPL', sessions);
  const rec = { facts: { C: 100, L: 98, A: 1.6, H: 104 } };
  it('a symbol whose one 5-minute request failed is "fetch failed", told apart from a symbol never asked', () => {
    expect(checkName({ rec, symbol: 'AAPL', next: '2026-10-16', payload, candles: null, fetchFailed: true }).firstWindow.cls).toBe('fetch_failed');
    expect(checkName({ rec, symbol: 'AAPL', next: '2026-10-16', payload, candles: null }).firstWindow.cls).toBe('not_fetched');
  });
  it('a stored record with no capture time is its own kind, never "on time"', () => {
    expect(inputLabelOf({ src: 'stored', late: null })).toBe('stored_capture_time_unknown');
  });
});
