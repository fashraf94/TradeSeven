// src/flagship/real/reading.test.js
//
// Where a real stock stands before a week: its normal day is the app's own, and
// what is said about its chart is true of its days.

import { afterEach, describe, expect, it, vi } from 'vitest';
import thresholds from '../../../api/volatility/thresholds.js';
import { NOW } from '../__fixtures__/route.js';
import { madeUpFeed } from '../__fixtures__/feed.js';
import { weekSessions } from '../week.js';
import { ASKS, readDays } from './answers.js';
import { standing } from './market.js';
import { normalDayOf, readStock } from './reading.js';

const WEEK = weekSessions('2026-12-14');
const daysOf = (feed, symbol) => readDays(feed.answerTo(`/x?symbol=${symbol}&timeframe=1d&days=${ASKS.days.days}`).body);

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

/** What the app itself says a normal day of some stocks is, from rows that stand for the feed's answer to it. Nothing leaves the test. */
async function appsOwn(rowsOf) {
  vi.stubEnv('EODHD_API_KEY', 'made up');
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.stubGlobal('fetch', async (url) => ({ ok: true, status: 200, json: async () => rowsOf[new URL(url).pathname.split('/').pop().replace('.US', '')] }));
  let sent = null;
  const res = { setHeader: () => res, status: () => res, end: () => res, json: (body) => { sent = body; return res; } };
  await thresholds({ method: 'GET', headers: {}, socket: {}, query: { symbols: Object.keys(rowsOf).join(','), type: 'stock', nocache: '1' } }, res);
  return Object.fromEntries(Object.entries(sent.thresholds).map(([symbol, { threshold, isDefault }]) => [symbol, isDefault ? null : threshold]));
}

describe('a normal day', () => {
  it('is the number the app itself works out for the same days', async () => {
    const symbols = ['GEV', 'NVDA', 'KO', 'TSLA', 'XOM', 'SPY', 'XLU'], feed = madeUpFeed({ now: NOW, opens: { TSLA: { '2026-12-10': -14 }, KO: { '2026-12-11': 6 } } });
    const before = Object.fromEntries(symbols.map((s) => [s, standing(daysOf(feed, s), WEEK).before]));
    const app = await appsOwn(Object.fromEntries(symbols.map((s) => [s, before[s].slice(-32).map(({ date, open, high, low, close }) => ({ date, open, high, low, close }))])));
    expect(Object.fromEntries(symbols.map((s) => [s, normalDayOf(before[s])]))).toEqual(app);
    expect(new Set(Object.values(app)).size).toBeGreaterThan(4); // they do differ
  });

  it('is never less than 1 percent or more than 15, as in the app', async () => {
    const day = (size) => (k) => ({ date: `2026-11-${String(k + 1).padStart(2, '0')}`, open: 100, high: 100 + size, low: 100 - size, close: 100 }), still = Array.from({ length: 20 }, (_, k) => day(0.1)(k)), wild = Array.from({ length: 20 }, (_, k) => day(20)(k));
    expect([normalDayOf(still), normalDayOf(wild)]).toEqual([1, 15]);
    expect(await appsOwn({ KO: still, TSLA: wild })).toEqual({ KO: 1, TSLA: 15 });
  });

  it('counts the last five days more than the nine before them', () => {
    const day = (size) => ({ open: 100, high: 100 + size, low: 100 - size, close: 100 }), calm = Array.from({ length: 20 }, () => day(1)), late = [...calm.slice(0, 15), ...Array.from({ length: 5 }, () => day(2))], early = [...calm.slice(0, 6), ...Array.from({ length: 5 }, () => day(2)), ...calm.slice(0, 9)];
    expect(normalDayOf(calm)).toBe(2);
    expect(normalDayOf(early)).toBeCloseTo(2 * (0.7 * (19 / 14) + 0.3), 2);
    expect(normalDayOf(late)).toBeCloseTo(2 * (0.7 * (19 / 14) + 0.3 * 2), 2);
  });
});

describe('what a chart looks like', () => {
  /** Sixty days around these closes, each half a percent wide. */
  const around = (closes) => closes.map((close, k) => ({ date: `d${String(k).padStart(2, '0')}`, open: closes[k - 1] ?? close, high: Math.max(close, closes[k - 1] ?? close) * 1.0025, low: Math.min(close, closes[k - 1] ?? close) * 0.9975, close, volume: 1 }));
  /** Closes that move by these percents a day: [[days, percent], ...]. */
  const walk = (...parts) => { const list = [100]; for (const [days, pct] of parts) for (let k = 0; k < days; k += 1) list.push(list[list.length - 1] * (1 + pct / 100)); return list; };
  const NORMAL = 2, read = (...parts) => readStock(around(walk(...parts)), NORMAL);
  /** So much a day that four weeks of it make this many normal days. */
  const fourWeeksOf = (moves) => ((1 + (moves * NORMAL) / 100) ** (1 / 20) - 1) * 100;

  it('says what its days did', () => {
    expect(read([60, 0.3]).setup).toBe('up'); // a steady climb, with no old high in the way
    expect(read([40, 0.1], [20, -0.6]).setup).toBe('falling');
    expect(read([40, 0], [6, 1], [8, -0.6], [5, 1.2]).setup).toBe('breakout'); // over the high it had made before the dip
    expect(read([40, 0.4], [12, -0.9], [8, 0.5]).setup).toBe('turning'); // a real dip, and up from it
    expect(read([30, 0.05], [30, -0.05]).setup).toBe('sideways');
  });

  it('calls no chart falling that is hardly lower than four weeks ago', () => {
    const slipped = read([40, 0], [20, -0.09]), fell = read([40, 0], [20, -0.12]); // by 1.8 and by 2.4 percent, where a normal day is 2; both are under their averages
    expect([slipped.setup, fell.setup]).toEqual(['sideways', 'falling']);
  });

  it('calls a climb one from one and a half normal days in four weeks on, and coming back after a fall a turn from there on', () => {
    expect([1.46, 1.54].map((moves) => read([60, fourWeeksOf(moves)]).setup)).toEqual(['sideways', 'up']);
    expect([1.46, 1.54].map((moves) => read([35, -0.8], [25, fourWeeksOf(moves)]).setup)).toEqual(['sideways', 'turning']); // its 20 day average is still under the 50 day one
  });

  it('calls a long fall one even while the averages still point up: three normal days in four weeks', () => {
    const long = read([50, 0.5], [10, -1.4]), short = read([58, 0.5], [2, -0.9]);
    expect(long.setup).toBe('falling');
    expect(short.setup).not.toBe('falling');
    expect([-2.92, -3.08].map((moves) => read([40, 0.6], [20, fourWeeksOf(moves)]).setup)).toEqual(['sideways', 'falling']);
  });

  it('says it broke out as long as it is not under the old high again', () => {
    const before = walk([40, 0], [6, 1], [8, -0.6]), high = Math.max(...before) * 1.0025, ends = (...last) => readStock(around([...before, ...last]), NORMAL).setup;
    expect([ends(high * 1.01, high), ends(high * 1.01, high * 0.9999)]).toEqual(['breakout', 'up']);
  });

  it('scores a chart by how far it went in four weeks and how far it is from its high', () => {
    // 72 for a chart that went nowhere and is 1.7 normal days from its high, 2.4 for every normal day up, 4 for every one nearer to the high, which is a quarter of a percent over the highest close here
    expect(read([60, 0]).chart).toBe(78); // 72 + 4 x (1.7 - 0.125) = 78.3
    expect(read([60, fourWeeksOf(2.5)]).chart).toBe(84); // 78.3 + 2.4 x 2.5 = 84.3
    expect(read([40, 0], [20, fourWeeksOf(-2)]).chart).toBe(66); // 72 - 2.4 x 2 + 4 x (1.7 - 2.12) = 65.5
  });

  it('scores a climb near its high over one that fell far from it, from 50 to 95', () => {
    const scores = [read([60, 0.35]), read([30, 0.05], [30, 0.05]), read([30, 0.05], [30, -0.05]), read([40, 0.1], [20, -0.35]), read([30, 0.5], [30, -1.2])].map((r) => r.chart);
    expect([...scores].sort((a, b) => b - a)).toEqual(scores);
    expect(scores[0]).toBeGreaterThan(80);
    expect(scores[scores.length - 1]).toBe(50);
    expect(read([60, 1.5]).chart).toBe(95);
    expect(scores.every(Number.isInteger)).toBe(true);
  });

  it('says nothing about a chart with too few days', () => {
    expect(readStock(around(walk([25, 0.3])), NORMAL)).toBeNull();
    expect(readStock([], NORMAL)).toBeNull();
  });

  it('tells the stocks that went up from the ones that fell, and finds all five among many', () => {
    const reads = (drift) => { const feed = madeUpFeed({ now: NOW, drift: drift && Object.fromEntries(madeUpFeed({ now: NOW }).symbols.map((s) => [s, drift])) }); return feed.symbols.map((symbol) => { const { before } = standing(daysOf(feed, symbol), WEEK); return readStock(before, normalDayOf(before)).setup; }); };
    const up = reads('up'), fell = reads('falling'), share = (list, ...of) => list.filter((setup) => of.includes(setup)).length / list.length;
    expect(share(up, 'up', 'breakout')).toBeGreaterThan(0.5);
    expect(share(up, 'falling')).toBeLessThan(0.1);
    expect(share(fell, 'falling')).toBeGreaterThan(0.6);
    expect(share(fell, 'up', 'breakout')).toBeLessThan(0.1);
    expect([...new Set(reads())].sort()).toEqual(['breakout', 'falling', 'sideways', 'turning', 'up']);
  });
});
