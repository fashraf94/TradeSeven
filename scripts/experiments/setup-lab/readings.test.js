// scripts/experiments/setup-lab/readings.test.js
//
// The offline setup lab, THE CATALOGUE OF READINGS, over a made-up market (__fixtures__/market.mjs).
//   each family           its number and the sessions it reads, against the arithmetic written out here
//   not known is said     too few sessions, a gap, a stored split, a split with no ratio, a night with no split answer, a
//                         date on the "not trusted" list, an unusable volume: null with its reason, never a number (rule 4)
//   ties are exact        a comparison at a level is made in exact decimals (rule 3)
//   nothing after         a reading for a night is the same whatever the bars after that night say (rule 1)
//   a malformed reading   is refused with a line a person can act on

import { describe, expect, it } from 'vitest';
import { marketOf, SECTOR_FUNDS, SESSIONS, SPY, statedSplit, STOCKS } from './__fixtures__/market.mjs';
import { LabError, SECTOR_FUND_COUNT, WHY } from './constants.mjs';
import { inputOf } from './input.mjs';
import { answerOf, catalogue, compareValues, LATER, readingOf, SCAN_READINGS } from './readings.mjs';
import {
  calculateATR, calculateBollingerBands, calculateMACD, calculateRSISeries, compareDecimal, multiplyDecimal, sectorFundOf, toDecimal,
} from './source.mjs';

const m = marketOf();
const S = 'AAPL';
const I = 150;
const barsOf = (symbol, market = m) => market.bars.get(symbol);
/** The `n` values of a field ending `back` sessions before night `i`, newest first. */
const newest = (symbol, field, i, n, back = 0) => Array.from({ length: n }, (_, k) => barsOf(symbol)[i - back - k][field]);
const cellOf = (spec, symbol = S, i = I, market = m) => readingOf(spec).cell(market.input, market.input.reader(symbol), i);
const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;
const atrOf = (symbol, i, n) => calculateATR(newest(symbol, 'high', i, n + 1), newest(symbol, 'low', i, n + 1), newest(symbol, 'close', i, n + 1), n).value;
const sma = (symbol, i, n) => Number(mean(newest(symbol, 'close', i, n)).toFixed(4));
const fund = sectorFundOf(S);

describe('the catalogue', () => {
  it('lists every reading with one plain line, and the scan\'s 17 under the scan\'s names', () => {
    const list = catalogue();
    expect(list.length).toBeGreaterThan(40);
    for (const r of list) expect(r.about, r.id).toMatch(/^[A-Z].{15,}\.$/);
    expect(new Set(list.map((r) => r.id)).size).toBe(list.length);
    expect(SCAN_READINGS).toEqual([
      'tf1/close', 'tf1/sma20', 'tf1/sma50', 'tf1/sma50_5ago', 'tf1/high20_prior', 'tf1/low20_prior', 'tf1/atr14', 'tf1/volume', 'tf1/volume_avg20_prior',
      'tf1/low3_min', 'tf1/extension_guard', 'tf1/volume_floor', 'facts/swing14', 'facts/swing_rank', 'facts/dollar_volume20', 'facts/liquidity_tier', 'facts/sector_fund_move',
    ]);
  });
  it('swing pivots and retracement levels are listed as later, and asking for one says so', () => {
    expect(LATER).toEqual(['swing pivots', 'retracement levels']);
    expect(() => readingOf({ id: 'swing_pivot_high', params: { n: 5 } })).toThrow(/is not a reading of the catalogue \(swing pivots and retracement levels come later\)/);
  });
});

describe('each family: its number and the sessions it reads', () => {
  const b = barsOf(S);
  const hh20 = Math.max(...newest(S, 'high', I, 20, 1));
  const ROWS = [
    ['close', 'close', b[I].close, 0, 0],
    ['open', 'open', b[I].open, 0, 0],
    ['the high two sessions before', { id: 'high', params: { ago: 2 } }, b[I - 2].high, 2, 2],
    ['low', 'low', b[I].low, 0, 0],
    ['the average of 10 closes', { id: 'sma', params: { n: 10 } }, sma(S, I, 10), 9, 0],
    ['the same average three sessions before', { id: 'sma', params: { n: 10, ago: 3 } }, sma(S, I - 3, 10), 12, 3],
    ['the highest high of the 20 sessions before', { id: 'highest', params: { of: 'high', n: 20 } }, hh20, 20, 1],
    ['the highest high of 20 sessions, the night included', { id: 'highest', params: { of: 'high', n: 20, include_night: true } }, Math.max(...newest(S, 'high', I, 20)), 19, 0],
    ['the lowest low of 3 sessions, the night included', { id: 'lowest', params: { of: 'low', n: 3, include_night: true } }, Math.min(...newest(S, 'low', I, 3)), 2, 0],
    ['the lowest close of the 5 sessions before yesterday', { id: 'lowest', params: { of: 'close', n: 5, ago: 1 } }, Math.min(...newest(S, 'close', I, 5, 2)), 6, 2],
    ['the highest close of the 30 sessions before', { id: 'highest', params: { of: 'close', n: 30 } }, Math.max(...newest(S, 'close', I, 30, 1)), 30, 1],
    ['the average range of 14 sessions', { id: 'atr', params: { n: 14 } }, atrOf(S, I, 14), 14, 0],
    ['the average volume of the 20 sessions before', { id: 'volume_avg', params: { n: 20 } }, mean(newest(S, 'volume', I, 20, 1)), 20, 1],
    ['volume', 'volume', b[I].volume, 0, 0],
  ];
  it.each(ROWS)('%s', (_, spec, value, from, to) => {
    const reading = readingOf(spec);
    const cell = reading.cell(m.input, m.input.reader(S), I);
    expect(cell.why).toBeUndefined();
    expect(cell.v).toBe(value);
    expect(answerOf(reading, cell, m.sessions)).toMatchObject({ id: reading.id, value, from: SESSIONS[I - from], to: SESSIONS[I - to] });
  });

  const NEAR = [
    ['the high less the low', 'range', b[I].high - b[I].low, 0],
    ['a level: the 20 average plus two average ranges', { id: 'plus_ranges', params: { of: { id: 'sma', params: { n: 20 } }, k: 2, n: 14 } }, sma(S, I, 20) + 2 * atrOf(S, I, 14), 19],
    ['a level: one and a half times the average volume', { id: 'times', params: { of: { id: 'volume_avg', params: { n: 20 } }, k: 1.5 } }, 1.5 * mean(newest(S, 'volume', I, 20, 1)), 20, 1],
    ['the close\'s distance from the 20 average, in percent', { id: 'distance_pct', params: { from: { id: 'sma', params: { n: 20 } } } }, ((b[I].close - sma(S, I, 20)) / sma(S, I, 20)) * 100, 19],
    ['the close\'s distance from the prior high, in average ranges', { id: 'distance_ranges', params: { from: { id: 'highest', params: { of: 'high', n: 20 } }, n: 14 } }, (b[I].close - hh20) / atrOf(S, I, 14), 20],
    ['the volume against its 20-session average', { id: 'volume_ratio', params: { n: 20 } }, b[I].volume / mean(newest(S, 'volume', I, 20, 1)), 20],
    ['the stock\'s move over 20 sessions', { id: 'move_pct', params: { n: 20 } }, ((b[I].close - b[I - 20].close) / b[I - 20].close) * 100, 20],
    ['its sector fund\'s move over 20 sessions', { id: 'move_pct', params: { n: 20, on: 'sector_fund' } }, ((barsOf(fund)[I].close - barsOf(fund)[I - 20].close) / barsOf(fund)[I - 20].close) * 100, 20],
    ['SPY\'s move over 20 sessions', { id: 'move_pct', params: { n: 20, on: 'spy' } }, ((barsOf(SPY)[I].close - barsOf(SPY)[I - 20].close) / barsOf(SPY)[I - 20].close) * 100, 20],
    ['the daily swing', 'swing', atrOf(S, I, 14) / b[I].close, 14],
    ['the dollar volume', 'dollar_volume', mean(Array.from({ length: 20 }, (_, k) => b[I - k].close * b[I - k].volume)), 19],
    ['the sector fund\'s move on the night', 'sector_fund_move', barsOf(fund)[I].close / barsOf(fund)[I - 1].close - 1, 1],
  ];
  it.each(NEAR)('%s', (_, spec, value, from, to = 0) => {
    const cell = cellOf(spec);
    expect(cell.why).toBeUndefined();
    expect(Math.abs(cell.v - value)).toBeLessThanOrEqual(1e-9 * Math.max(1, Math.abs(value)));
    expect([cell.lo, cell.hi]).toEqual([I - from, I - to]);
  });

  it('the indicators that start from the first bar kept read every bar up to the night', () => {
    const prefix = newest(S, 'close', I, I + 1);
    expect(cellOf({ id: 'rsi', params: { n: 14 } })).toMatchObject({ v: calculateRSISeries(prefix, 14)[0], lo: 0, hi: I });
    expect(cellOf('macd_hist')).toMatchObject({ v: calculateMACD(prefix, 12, 26, 9).histogram, lo: 0, hi: I });
    // and need their own number of bars: an RSI of 14 needs 15, a MACD of 12, 26 and 9 needs 35
    expect(cellOf({ id: 'rsi', params: { n: 14 } }, S, 13)).toEqual({ why: WHY.tooFew });
    expect(cellOf({ id: 'rsi', params: { n: 14 } }, S, 14).v).toBe(calculateRSISeries(newest(S, 'close', 14, 15), 14)[0]);
    expect(cellOf('macd_hist', S, 33)).toEqual({ why: WHY.tooFew });
    expect(cellOf('macd_hist', S, 34).why).toBeUndefined();
  });
  it('the bands are the app\'s own over the last N closes', () => {
    const bands = calculateBollingerBands(newest(S, 'close', I, 20), 20, 2);
    expect(cellOf({ id: 'bb_lower', params: { n: 20 } })).toMatchObject({ v: bands.lower, lo: I - 19, hi: I });
    expect(cellOf({ id: 'bb_upper', params: { n: 20 } }).v).toBe(bands.upper);
    expect(cellOf({ id: 'bb_width', params: { n: 20 } }).v).toBe(bands.bandwidth);
  });
  it('the relative strength is the app\'s own: the change in the stock\'s close over its fund\'s', () => {
    const then = b[I - 20].close / barsOf(fund)[I - 20].close;
    const now = b[I].close / barsOf(fund)[I].close;
    expect(cellOf({ id: 'rs_change', params: { n: 20, vs: 'sector_fund' } })).toMatchObject({ v: Number((((now - then) / then) * 100).toFixed(3)), lo: I - 20, hi: I });
    const spyThen = b[I - 20].close / barsOf(SPY)[I - 20].close;
    expect(cellOf({ id: 'rs_change', params: { n: 20, vs: 'spy' } }).v).toBe(Number((((b[I].close / barsOf(SPY)[I].close - spyThen) / spyThen) * 100).toFixed(3)));
  });
  it('closes in a row above a level are counted against the level as it stood each session, up to the most', () => {
    const spec = { id: 'closes_in_row', params: { side: 'above', level: { id: 'sma', params: { n: 20 } }, max: 10 } };
    const below = { id: 'closes_in_row', params: { side: 'below', level: { id: 'sma', params: { n: 20 } }, max: 10 } };
    const counts = new Set();
    // HON and CMCSA each have a date that is not trusted: the stocks without one are counted here
    for (const symbol of STOCKS.filter((s) => !['HON', 'CMCSA'].includes(s))) {
      for (let i = 40; i < SESSIONS.length; i += 7) {
        const run = (holds) => { let n = 0; while (n < 10 && holds(barsOf(symbol)[i - n].close, sma(symbol, i - n, 20))) n += 1; return n; };
        const above = run((c, l) => c > l);
        expect(cellOf(spec, symbol, i).v).toBe(above);
        expect(cellOf(below, symbol, i).v).toBe(run((c, l) => c < l));
        counts.add(above);
      }
    }
    // the made-up market reaches the none, the some and the most
    expect([...counts].sort((x, y) => x - y)).toEqual(expect.arrayContaining([0, 1, 5, 10]));
    expect(cellOf(spec)).toMatchObject({ hi: I });
  });
  it('the sector fund\'s place among the 11 sector funds: 1 is the strongest move over N sessions', () => {
    const spec = { id: 'sector_fund_place', params: { n: 20 } };
    const moveOf = (f, i) => barsOf(f)[i].close / barsOf(f)[i - 20].close;
    const places = new Set();
    for (const symbol of STOCKS) {
      for (let i = 30; i < SESSIONS.length; i += 11) {
        const mine = moveOf(sectorFundOf(symbol), i);
        const place = 1 + SECTOR_FUNDS.filter((f) => moveOf(f, i) > mine).length;
        expect(cellOf(spec, symbol, i)).toMatchObject({ v: place, lo: i - 20, hi: i });
        places.add(place);
      }
    }
    expect(Math.min(...places)).toBe(1);
    expect(Math.max(...places)).toBe(11);
    expect(SECTOR_FUNDS).toHaveLength(11);
  });
  it('the swing\'s rank on the list rises with the swing, and the tier is a label', () => {
    const swings = STOCKS.map((s) => ({ swing: cellOf('swing', s).v, rank: cellOf('swing_rank', s).v }));
    for (const a of swings) for (const o of swings) if (a.swing < o.swing) expect(a.rank).toBeLessThan(o.rank);
    expect(Math.max(...swings.map((s) => s.rank))).toBe(100);
    expect(['deep', 'liquid', 'thin', 'very_thin']).toContain(cellOf('liquidity_tier').v);
    expect(readingOf('liquidity_tier').label).toBe(true);
  });
});

describe('not known is said (rule 4)', () => {
  it('too few sessions: a window that starts before the first bar kept', () => {
    expect(cellOf({ id: 'sma', params: { n: 50 } }, S, 48)).toEqual({ why: WHY.tooFew });
    expect(cellOf({ id: 'sma', params: { n: 50 } }, S, 49).v).toBe(sma(S, 49, 50));
    expect(cellOf({ id: 'sma', params: { n: 50, ago: 5 } }, S, 53)).toEqual({ why: WHY.tooFew });
    expect(cellOf({ id: 'sma', params: { n: 50, ago: 5 } }, S, 54).v).toBe(sma(S, 49, 50));
  });
  it('a missing bar: the night itself, or a gap in the window', () => {
    const gap = marketOf({ bars: (all) => all.set(S, all.get(S).filter((x) => x.date !== SESSIONS[100])) });
    expect(cellOf('close', S, 100, gap)).toEqual({ why: WHY.noBar });
    expect(cellOf({ id: 'sma', params: { n: 10 } }, S, 109, gap)).toEqual({ why: WHY.gap });
    expect(cellOf({ id: 'sma', params: { n: 10 } }, S, 110, gap).why).toBeUndefined();
    expect(cellOf('close', S, 101, gap).v).toBe(barsOf(S)[101].close);
    // the fund's missing bar is said as the fund's
    const fundGap = marketOf({ bars: (all) => all.set(fund, all.get(fund).filter((x) => x.date !== SESSIONS[100])) });
    expect(cellOf({ id: 'move_pct', params: { n: 5, on: 'sector_fund' } }, S, 100, fundGap)).toEqual({ why: `fund_${WHY.noBar}` });
    expect(cellOf({ id: 'move_pct', params: { n: 5, on: 'sector_fund' } }, S, 102, fundGap)).toEqual({ why: `fund_${WHY.gap}` });
    expect(cellOf({ id: 'sector_fund_place', params: { n: 5 } }, 'JPM', 102, fundGap)).toEqual({ why: `fund_${WHY.gap}` });
    expect(cellOf({ id: 'move_pct', params: { n: 5 } }, S, 102, fundGap).why).toBeUndefined();
  });
  it('a stored split inside the window: the reading is not known, and the prices are never restated (rule 5)', () => {
    const split = marketOf({ splits: { [S]: [{ date: SESSIONS[100], ratio: 2 }] } });
    const spec = { id: 'sma', params: { n: 10 } };
    // the window ends before the split, or starts on it: every bar is on one basis
    expect(cellOf(spec, S, 99, split).v).toBe(sma(S, 99, 10));
    expect(cellOf(spec, S, 109, split).v).toBe(sma(S, 109, 10));
    // the window crosses it
    for (const i of [100, 104, 108]) expect(cellOf(spec, S, i, split)).toEqual({ why: WHY.split });
    expect(cellOf('close', S, 100, split).v).toBe(barsOf(S)[100].close);
    expect(cellOf(spec, 'MSFT', 104, split).why).toBeUndefined();
  });
  it('a split a night\'s file states that the stock\'s own record does not hold: not known', () => {
    const stated = marketOf({ nights: (nights) => nights.set(SESSIONS[100], statedSplit(S, SESSIONS[100])) });
    expect(cellOf({ id: 'sma', params: { n: 10 } }, S, 104, stated)).toEqual({ why: WHY.splitUnverified });
    expect(cellOf({ id: 'sma', params: { n: 10 } }, S, 109, stated).why).toBeUndefined();
    expect(cellOf({ id: 'sma', params: { n: 10 } }, 'MSFT', 104, stated).why).toBeUndefined();
  });
  it('a night with no split answer: not known', () => {
    const blank = marketOf({ nights: (nights) => nights.set(SESSIONS[100], null) });
    expect(cellOf({ id: 'sma', params: { n: 10 } }, S, 104, blank)).toEqual({ why: WHY.splitsUnknown });
    expect(cellOf({ id: 'sma', params: { n: 10 } }, S, 99, blank).why).toBeUndefined();
  });
  it('a date on the "not trusted" list: not known for that stock, known for the others', () => {
    const whys = (symbol) => new Set(m.sessions.map((_, i) => cellOf({ id: 'sma', params: { n: 5 } }, symbol, i).why));
    expect(whys('HON').has(WHY.notTrusted)).toBe(true);
    expect(whys('CMCSA').has(WHY.notTrusted)).toBe(true);
    expect([...whys(S)].sort()).toEqual([WHY.tooFew, undefined].sort());
  });
  it('an unusable volume: the volume and its averages are not known, the prices still are', () => {
    const quiet = marketOf({ bars: (all) => { all.get(S)[100].volume = 0; } });
    expect(cellOf('volume', S, 100, quiet)).toEqual({ why: WHY.volume });
    expect(cellOf({ id: 'volume_avg', params: { n: 20 } }, S, 100, quiet).why).toBeUndefined();
    expect(cellOf({ id: 'volume_avg', params: { n: 20 } }, S, 101, quiet)).toEqual({ why: WHY.volume });
    expect(cellOf({ id: 'volume_avg', params: { n: 20 } }, S, 120, quiet)).toEqual({ why: WHY.volume });
    expect(cellOf({ id: 'volume_avg', params: { n: 20 } }, S, 121, quiet).why).toBeUndefined();
    expect(cellOf({ id: 'volume_ratio', params: { n: 20 } }, S, 100, quiet)).toEqual({ why: WHY.volume });
    expect(cellOf('tf1/volume_floor', S, 110, quiet)).toEqual({ why: WHY.volume });
    expect(cellOf('close', S, 100, quiet).v).toBe(barsOf(S)[100].close);
    expect(cellOf('dollar_volume', S, 100, quiet).why).toBe(WHY.volume);
  });
  it('an answer that is not known is written as null with its reason', () => {
    const reading = readingOf({ id: 'sma', params: { n: 50 } });
    expect(answerOf(reading, reading.cell(m.input, m.input.reader(S), 10), m.sessions)).toEqual({ id: 'sma', params: { n: 50 }, value: null, from: null, to: null, why: WHY.tooFew });
  });
});

describe('ties are exact (rule 3)', () => {
  const D = toDecimal;
  it('a level that floating point puts a hair off is still a tie', () => {
    // 1.5 × 3.18 is 4.77 and 3 × 2.2 is 6.6; in doubles the second product is a hair over
    expect(3 * 2.2).not.toBe(6.6);
    expect(compareValues({ v: 4.77 }, 1.5, { v: 3.18 })).toBe(0);
    expect(compareValues({ v: 6.6 }, 3, { v: 2.2 })).toBe(0);
    expect(compareValues({ v: 4.78 }, 1.5, { v: 3.18 })).toBe(1);
    expect(compareValues({ v: 4.76 }, 1.5, { v: 3.18 })).toBe(-1);
    // two recorded numbers that differ in their last digit are not a tie
    expect(compareValues({ v: 0.3 }, 1, { v: 0.1 + 0.2 })).toBe(-1);
  });
  it('a quotient is compared as its exact numerator and denominator', () => {
    const third = { v: 1 / 3, r: [D(1), D(3)] };
    expect(compareValues(third, 1, { v: 2 / 6, r: [D(2), D(6)] })).toBe(0);
    expect(compareValues(third, 1, { v: 0.3333333333333333 })).toBe(1);
    expect(compareValues({ v: 2 / 3, r: [D(2), D(3)] }, 2, third)).toBe(0);
  });
  it('two ranges equal as decimals are equal, though their floating-point subtractions are not', () => {
    const tie = marketOf({ bars: (all) => { Object.assign(all.get(S)[100], { high: 37, low: 35.91 }); Object.assign(all.get(S)[99], { high: 35.91, low: 34.82 }); } });
    expect(37 - 35.91 === 35.91 - 34.82).toBe(false);
    const [a, b] = [cellOf('range', S, 100, tie), cellOf('range', S, 99, tie)];
    expect([a.v, b.v]).toEqual([1.09, 1.09]);
    expect(compareValues(a, 1, b)).toBe(0);
  });
  it('near a tie and far from one, the answer is the exact one: many made-up prices and factors', () => {
    let seed = 20261223;
    const next = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    const FACTORS = [1, 1.5, 1.2, 2, 0.5, 0.98, 1.02, 3, 1.25, 0.8];
    let ties = 0;
    let hard = 0;
    for (let k = 0; k < 20000; k += 1) {
      const b = Math.round((1 + next() * 500) * 100) / 100;
      const factor = FACTORS[Math.floor(next() * FACTORS.length)];
      // a level's own number to four places, then the close a cent or less either side of it, or on it
      const level = Number((factor * b).toFixed(4));
      const a = k % 3 === 0 ? level : Math.round((level + (next() - 0.5) * 0.02) * 10000) / 10000;
      const exact = compareDecimal(D(a), multiplyDecimal(D(factor), D(b)));
      expect(compareValues({ v: a }, factor, { v: b })).toBe(exact);
      if (exact === 0) ties += 1;
      if (exact === 0 && a !== factor * b) hard += 1;
    }
    expect(ties).toBeGreaterThan(1000);
    expect(hard).toBeGreaterThan(50);
  }, 60_000);
});

describe('nothing dated after the night is read (rule 1)', () => {
  const CUT = 150;
  const after = (d) => d > SESSIONS[CUT];
  const SPECS = [
    ...SCAN_READINGS,
    'open', 'range', { id: 'sma', params: { n: 30, ago: 4 } }, { id: 'highest', params: { of: 'close', n: 15 } }, { id: 'lowest', params: { of: 'range', n: 6, ago: 1 } },
    { id: 'distance_pct', params: { from: { id: 'sma', params: { n: 20 } } } }, { id: 'distance_ranges', params: { from: { id: 'highest', params: { of: 'high', n: 20 } }, n: 14 } },
    { id: 'volume_ratio', params: { n: 20 } }, { id: 'closes_in_row', params: { side: 'above', level: { id: 'sma', params: { n: 10 } }, max: 5 } },
    { id: 'move_pct', params: { n: 20 } }, { id: 'move_pct', params: { n: 20, on: 'sector_fund' } }, { id: 'move_pct', params: { n: 20, on: 'spy' } },
    { id: 'sector_fund_place', params: { n: 20 } }, { id: 'rs_change', params: { n: 20, vs: 'sector_fund' } }, { id: 'rs_change', params: { n: 20, vs: 'spy' } },
    { id: 'rsi', params: { n: 14 } }, 'macd_hist', { id: 'bb_lower', params: { n: 20 } }, { id: 'bb_upper', params: { n: 20 } }, { id: 'bb_width', params: { n: 20 } },
  ];
  const signature = (market) => {
    const out = [];
    for (const spec of SPECS) {
      const reading = readingOf(spec);
      for (const symbol of STOCKS) {
        const stock = market.input.reader(symbol);
        for (let i = 0; i <= CUT; i += 1) {
          const c = reading.cell(market.input, stock, i);
          out.push(c.why ?? `${c.v}|${c.lo}|${c.hi}`);
        }
      }
    }
    return out;
  };
  const base = signature(m);

  it('later bars changed out of all recognition, a later split and later nights with no answer: every reading up to the night is the same', () => {
    const changed = marketOf({
      bars: (all) => { for (const list of all.values()) for (const x of list) if (after(x.date)) Object.assign(x, { open: x.open * 3, high: x.high * 9, low: x.low / 7, close: x.close * 5, volume: 0 }); },
      splits: Object.fromEntries([...STOCKS, ...SECTOR_FUNDS, SPY].map((s) => [s, [{ date: SESSIONS[CUT + 3], ratio: 4 }]])),
      nights: (nights) => { for (const d of nights.keys()) if (after(d)) nights.set(d, null); },
    });
    expect(base.filter((x) => !/^[a-z_]+$/.test(x)).length).toBeGreaterThan(40000);
    expect(signature(changed)).toEqual(base);
    // and the plant is seen where it should be: the night after the cut reads differently
    expect(cellOf('close', S, CUT + 1, changed).v).not.toBe(cellOf('close', S, CUT + 1).v);
    expect(cellOf({ id: 'sma', params: { n: 10 } }, S, CUT + 3, changed)).toEqual({ why: WHY.split });
    expect(cellOf({ id: 'sma', params: { n: 2 } }, S, CUT + 2, changed)).toEqual({ why: WHY.splitsUnknown });
  }, 60_000);
  it('later bars removed altogether: the same again', () => {
    expect(signature(marketOf({ sessions: SESSIONS.slice(0, CUT + 1) }))).toEqual(base);
  }, 60_000);
});

describe('ties, the other symbol\'s own questions, and what a reading may hold (the review\'s rows)', () => {
  const place = { id: 'sector_fund_place', params: { n: 20 } };
  const strength = (vs, n = 5) => ({ id: 'rs_change', params: { n, vs } });
  const without = (symbol, i) => marketOf({ bars: (all) => all.set(symbol, all.get(symbol).filter((x) => x.date !== SESSIONS[i])) });

  it('a close exactly at the level counts only when the reading says a tie counts', () => {
    // the level is the close itself: every session is a tie
    const row = (side, orEqual) => cellOf({ id: 'closes_in_row', params: { side, or_equal: orEqual, level: 'close', max: 5 } }).v;
    expect([row('above', false), row('below', false)]).toEqual([0, 0]);
    expect([row('above', true), row('below', true)]).toEqual([5, 5]);
  });

  it('a level that is not known inside the run of closes: the count is not known, it does not end there', () => {
    const quiet = marketOf({ bars: (all) => { all.get(S)[100].volume = 0; } });
    // every close is below the average volume, so the count goes on until it meets the session whose average is not known
    const spec = { id: 'closes_in_row', params: { side: 'below', level: { id: 'volume_avg', params: { n: 2 } }, max: 5 } };
    expect(cellOf(spec, S, 103, quiet)).toEqual({ why: WHY.volume });
    expect(cellOf(spec, S, 99, quiet).v).toBe(5);
  });

  it('two sector funds with the same move share the better place', () => {
    // the financials fund is given the technology fund's bars: the two move alike every night
    const tied = marketOf({ bars: (all) => all.set('XLF', all.get('XLK').map((x) => ({ ...x }))) });
    const moveOf = (f, i) => tied.bars.get(f)[i].close / tied.bars.get(f)[i - 20].close;
    const places = new Set();
    for (let i = 30; i < SESSIONS.length; i += 7) {
      const above = SECTOR_FUNDS.filter((f) => moveOf(f, i) > moveOf('XLK', i)).length;
      expect([cellOf(place, 'AAPL', i, tied).v, cellOf(place, 'JPM', i, tied).v], String(i)).toEqual([above + 1, above + 1]);
      places.add(above + 1);
    }
    expect(sectorFundOf('JPM')).toBe('XLF');
    // the pair is at the top on some night, and one below it there is no "second": the next fund is third
    expect(places.has(1)).toBe(true);
  });

  it('a place among the sector funds needs all 11: with one missing from the input it is not known', () => {
    const fewer = inputOf({ sessions: m.sessions, histories: new Map([...m.histories].filter(([s]) => s !== 'XLB')), nights: m.nights });
    expect(readingOf(place).cell(fewer, fewer.reader(S), I)).toEqual({ why: WHY.fundsMissing });
    expect(cellOf(place).v).toBeGreaterThanOrEqual(1);
    // the 11 is the product's own: the stocks' sectors name 11 funds between them, and the input reads each as a sector fund
    expect(new Set(STOCKS.map(sectorFundOf)).size).toBe(SECTOR_FUND_COUNT);
    expect([...new Set(STOCKS.map(sectorFundOf))].sort()).toEqual([...m.input.sectorFunds].sort());
    expect(SECTOR_FUND_COUNT).toBe(11);
  });

  it('the relative strength asks the fund\'s own window, and SPY\'s, and says whose is not held', () => {
    const fundGap = without(fund, 100);
    expect(cellOf(strength('sector_fund'), S, 100, fundGap)).toEqual({ why: `fund_${WHY.noBar}` });
    expect(cellOf(strength('sector_fund'), S, 102, fundGap)).toEqual({ why: `fund_${WHY.gap}` });
    expect(cellOf(strength('sector_fund'), S, 106, fundGap).why).toBeUndefined();
    expect(cellOf(strength('spy'), S, 102, fundGap).why).toBeUndefined();
    const spyGap = without(SPY, 100);
    expect(cellOf(strength('spy'), S, 102, spyGap)).toEqual({ why: `spy_${WHY.gap}` });
    expect(cellOf(strength('sector_fund'), S, 102, spyGap).why).toBeUndefined();
    // a stored split of the fund inside the window
    const fundSplit = marketOf({ splits: { [fund]: [{ date: SESSIONS[100], ratio: 2 }] } });
    expect(cellOf(strength('sector_fund'), S, 102, fundSplit)).toEqual({ why: `fund_${WHY.split}` });
    expect(cellOf(strength('sector_fund'), S, 105, fundSplit).why).toBeUndefined();
  });

  it('the relative strength needs the split answer of its window\'s oldest session: the stock\'s first, then the fund\'s', () => {
    const blank = marketOf({ nights: (nights) => nights.set(SESSIONS[100], null) });
    // the window of 9 sessions back from night 109 starts on the night with no answer
    expect(cellOf(strength('sector_fund', 9), S, 109, blank)).toEqual({ why: WHY.oldestSplitAnswer });
    expect(cellOf(strength('spy', 9), S, 109, blank)).toEqual({ why: WHY.oldestSplitAnswer });
    expect(cellOf(strength('sector_fund', 8), S, 109, blank).why).toBeUndefined();
    // a stock whose first bar kept is that session has nothing before it to restate: the fund still has
    const young = marketOf({ bars: (all) => all.set(S, all.get(S).filter((x) => x.date >= SESSIONS[100])), nights: (nights) => nights.set(SESSIONS[100], null) });
    expect(cellOf(strength('sector_fund', 9), S, 109, young)).toEqual({ why: `fund_${WHY.oldestSplitAnswer}` });
    expect(cellOf(strength('spy', 9), S, 109, young)).toEqual({ why: `spy_${WHY.oldestSplitAnswer}` });
  });

  it('an average range of zero: a distance in ranges is not known, and a level made of ranges is the reading itself', () => {
    const flat = marketOf({ bars: (all) => { for (const x of all.get(S)) if (x.date >= SESSIONS[80] && x.date <= SESSIONS[100]) Object.assign(x, { open: 50, high: 50, low: 50, close: 50 }); } });
    expect(cellOf({ id: 'atr', params: { n: 5 } }, S, 100, flat).v).toBe(0);
    expect(cellOf({ id: 'distance_ranges', params: { from: { id: 'sma', params: { n: 5 } }, n: 5 } }, S, 100, flat)).toEqual({ why: WHY.zeroRange });
    expect(cellOf({ id: 'plus_ranges', params: { of: { id: 'sma', params: { n: 5 } }, k: 2, n: 5 } }, S, 100, flat).v).toBe(50);
    expect(cellOf({ id: 'distance_ranges', params: { from: { id: 'sma', params: { n: 5 } }, n: 5 } }).why).toBeUndefined();
  });

  it('a multiple of an average that does not divide evenly is still a tie when it is one (rule 3)', () => {
    const thirds = marketOf({ bars: (all) => { const b = all.get(S); [33, 33, 34].forEach((v, k) => { b[97 + k].volume = v; }); b[100].volume = 100; } });
    const volume = cellOf('volume', S, 100, thirds);
    const average = cellOf({ id: 'volume_avg', params: { n: 3 } }, S, 100, thirds);
    const floor = cellOf({ id: 'times', params: { of: { id: 'volume_avg', params: { n: 3 } }, k: 3 } }, S, 100, thirds);
    // the number shown is made the evaluator's way, from the average as shown, and floating point puts it a hair over
    expect(floor.v).toBe(100.00000000000001);
    expect(volume.v >= floor.v).toBe(false);
    // the comparison is exact both ways: three times a third of 100 is 100
    expect(compareValues(volume, 3, average)).toBe(0);
    expect(compareValues(volume, 1, floor)).toBe(0);
    expect(compareValues(volume, 1, cellOf({ id: 'times', params: { of: { id: 'volume_avg', params: { n: 3 } }, k: 3.03 } }, S, 100, thirds))).toBe(-1);
    // and through a highest of such levels
    expect(compareValues(volume, 1, cellOf({ id: 'highest', params: { of: { id: 'times', params: { of: { id: 'volume_avg', params: { n: 3 } }, k: 3 } }, n: 1, include_night: true } }, S, 100, thirds))).toBe(0);
  });

  it('the MACD needs the longer of its two averages whole, whichever is written first', () => {
    const spec = { id: 'macd_hist', params: { fast: 100, slow: 10, signal: 5 } };
    expect(cellOf(spec, S, 50)).toEqual({ why: WHY.tooFew });
    expect(cellOf(spec, S, 103)).toEqual({ why: WHY.tooFew });
    expect(cellOf(spec, S, 104).v).toBe(calculateMACD(newest(S, 'close', 104, 105), 100, 10, 5).histogram);
  });

  it.each([
    ['the sector fund\'s move', { id: 'times', params: { of: 'sector_fund_move', k: 1 } }, 'sector_fund_move'],
    ['the sector fund\'s place', { id: 'highest', params: { of: place, n: 3 } }, 'sector_fund_place'],
    ['the relative strength', { id: 'lowest', params: { of: strength('spy'), n: 3 } }, 'rs_change'],
    ['the swing\'s rank on the list', { id: 'highest', params: { of: 'swing_rank', n: 3, on: 'sector_fund' } }, 'swing_rank'],
    ['one of the scan\'s names for such a reading', { id: 'closes_in_row', params: { side: 'above', level: 'facts/sector_fund_move', max: 3 } }, 'facts/sector_fund_move'],
    ['such a reading two deep', { id: 'times', params: { of: { id: 'plus_ranges', params: { of: strength('sector_fund'), k: 1, n: 5 } }, k: 2 } }, 'rs_change'],
  ])('a reading that says itself whose prices it reads is refused inside another: %s', (_, spec, id) => {
    expect(() => readingOf(spec, 'readings.x')).toThrow(LabError);
    expect(() => readingOf(spec, 'readings.x')).toThrow(`"${id}" says itself whose prices it reads: it cannot be used inside another reading. Compare it in a condition of its own, or wrap that condition`);
  });

  it('on its own it is a reading like any other, and is the same whatever was asked before it (rule 2)', () => {
    // a split with no ratio stated on the fund: the fund's window is not trusted from that night on
    const stated = () => marketOf({ nights: (nights) => nights.set(SESSIONS[152], statedSplit(fund, SESSIONS[152])) });
    const fresh = stated();
    const asked = stated();
    const spec = strength('sector_fund', 20);
    // asked on the nights before first, then on the night
    for (const i of [149, 150, 151]) cellOf(spec, S, i, asked);
    expect(cellOf(spec, S, 152, asked)).toEqual(cellOf(spec, S, 152, fresh));
    expect(cellOf(spec, S, 152, fresh)).toEqual({ why: `fund_${WHY.splitUnverified}` });
    // and the other way round: the night first, then the nights before
    const turned = stated();
    cellOf({ id: 'rs_change', params: { n: 20, vs: 'sector_fund', ago: 2 } }, S, 152, turned);
    expect(cellOf(spec, S, 150, turned)).toEqual(cellOf(spec, S, 150, stated()));
    expect(cellOf(spec, S, 150, turned).why).toBeUndefined();
  });
});

describe('a malformed reading is refused with a line a person can act on', () => {
  const ROWS = [
    ['a number for a reading', 5, /a reading is written \{ "id": "<a reading of the catalogue>", "params": \{ … \} \}, or as its id alone/],
    ['a param left out', { id: 'sma' }, /params\.n: is missing: write N, a number of sessions/],
    ['a param out of range', { id: 'sma', params: { n: 0 } }, /params\.n: is 0: write a whole number from 1 to 250/],
    ['a param that is not a whole number', { id: 'sma', params: { n: 2.5 } }, /params\.n: is 2\.5: write a whole number/],
    ['a param the reading does not take', { id: 'sma', params: { n: 20, m: 1 } }, /"m" is not a param of "sma": it takes n, ago, on/],
    ['a field that is not part of a reading', { id: 'sma', params: { n: 20 }, window: 3 }, /"window" is not part of a reading: write "id" and "params" only/],
    ['whose prices, said inside another reading', { id: 'highest', params: { of: { id: 'sma', params: { n: 20, on: 'spy' } }, n: 5 } }, /"on" belongs to the outermost reading only/],
    ['whose prices, for a reading that says itself', { id: 'rs_change', params: { n: 20, vs: 'spy', on: 'spy' } }, /"rs_change" says itself whose prices it reads and takes no "on"/],
    ['a side that is not one of the two', { id: 'closes_in_row', params: { side: 'over', level: 'close', max: 3 } }, /params\.side: is "over": write one of above, below/],
    ['one of the scan\'s names with a param', { id: 'tf1/sma20', params: { n: 5 } }, /"tf1\/sma20" is one of the scan's readings and takes no params/],
    ['a label inside another reading', { id: 'highest', params: { of: 'liquidity_tier', n: 5 } }, /"liquidity_tier" is a label, not a number/],
    ['a factor that is not a number', { id: 'times', params: { of: 'close', k: '2' } }, /params\.k: is "2": write a number/],
  ];
  it.each(ROWS)('%s', (_, spec, message) => {
    expect(() => readingOf(spec, 'readings.x')).toThrow(LabError);
    expect(() => readingOf(spec, 'readings.x')).toThrow(message);
  });
});
