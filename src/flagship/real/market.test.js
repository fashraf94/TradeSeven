// src/flagship/real/market.test.js
//
// A real week's prices: what the rules are told, and when. Every price here is
// made up (../__fixtures__/feed.js).

import { describe, expect, it } from 'vitest';
import { daysInstead, madeUpFeed } from '../__fixtures__/feed.js';
import { playDay, turnedBy } from '../plan.js';
import { standOf } from '../solo/moments.js';
import { weekSessions } from '../week.js';
import { ASKS, readBars, readDays } from './answers.js';
import { PRINT, marketOf, standing } from './market.js';

const NOW = Date.parse('2027-01-02T06:00:00Z'), WEEK = weekSessions('2026-12-14'), HALF_HOUR = 30 * 60_000, CLOSE = 13;
const answers = (feed, what) => new Map(feed.symbols.map((symbol) => [symbol, (what === 'days' ? readDays : readBars)(feed.answerTo(`/api/stocks/historical?symbol=${symbol}&timeframe=${ASKS[what].timeframe}&days=${ASKS[what].days}`).body)]));
/** The market of a made-up feed. Every stock moves 2% on a normal day unless the test says otherwise. */
const marketFrom = (feed, { week = WEEK, usual = 2 } = {}) => marketOf({ week, days: answers(feed, 'days'), bars: answers(feed, 'bars'), stockOf: (symbol) => ({ symbol, normalDayPct: usual }) });
const feed = madeUpFeed({ now: NOW, seed: 5 }), market = marketFrom(feed), SOME = ['GEV', 'NVDA', 'KO', 'TSLA', 'SPY', 'XLU'];
const cents = (n) => Math.round(n * 100) / 100;
/** The half hours of a day, oldest first, as the feed made them before it cut them into bars. */
const sent = (symbol, day, from = feed) => from.halfHours(symbol).filter((b) => b.at >= WEEK[day].openMs && b.at < WEEK[day].closeMs);
const rowOf = (symbol, day, from = feed) => from.rows(symbol).find((r) => r.date === WEEK[day].date);

describe('a day\'s fourteen moments', () => {
  it('are the opening price, the end of every half hour, and the official close', () => {
    for (const symbol of SOME) for (let day = 0; day < 5; day += 1) {
      const bars = sent(symbol, day), prices = Array.from({ length: CLOSE + 1 }, (_, step) => market.priceAt(symbol, day, step));
      expect(bars).toHaveLength(13);
      expect(prices).toEqual([bars[0].open, ...bars.slice(0, -1).map((b) => b.close), rowOf(symbol, day).close]);
      const before = day ? rowOf(symbol, day - 1).close : feed.rows(symbol).find((r) => r.date < WEEK[0].date).close;
      expect(market.closeBefore(symbol, day)).toBe(before);
      market.pathOf(symbol, day).forEach((pct, step) => expect(pct).toBeCloseTo((prices[step] / before - 1) * 100, 5));
    }
  });

  it('do not know the hours before the bell and after the close', () => {
    const all = answers(feed, 'bars').get('GEV'), only = all.filter((b) => WEEK.some((d) => b.at >= d.openMs && b.at < d.closeMs)), quiet = marketOf({ week: WEEK, days: answers(feed, 'days'), bars: new Map([['GEV', only]]), stockOf: () => ({ normalDayPct: 2 }) });
    expect(only).toHaveLength(5 * 13);
    for (const { openMs, closeMs } of WEEK) expect(all.filter((b) => [openMs - HALF_HOUR, closeMs].includes(b.at))).toHaveLength(2); // the feed does have them
    for (let day = 0; day < 5; day += 1) expect(quiet.barsOf('GEV', day, CLOSE)).toEqual(market.barsOf('GEV', day, CLOSE));
  });
});

describe('what the rules are told', () => {
  it('is the opening price at the bell, and each half hour once it is over', () => {
    const [bar] = sent('GEV', 0), { openMs } = WEEK[0];
    expect(market.barsOf('GEV', 0, 0)).toEqual([{ at: openMs, open: bar.open, high: bar.open, low: bar.open, close: bar.open, volume: 0 }]);
    expect(market.barsOf('GEV', 0, 1)[1]).toMatchObject({ at: openMs + PRINT, open: bar.open, high: bar.high, low: bar.low, close: bar.close });
    for (let step = 0; step <= CLOSE; step += 1) {
      const bars = market.barsOf('GEV', 0, step);
      expect(bars).toHaveLength(step + 1);
      bars.slice(1).forEach((b, k) => expect(b.at + HALF_HOUR - (k ? 0 : PRINT)).toBeLessThanOrEqual(market.timeOf(0, step)));
    }
  });

  it('never tells a safe plan what a fund did in a half hour that is not over', () => {
    for (let step = 0; step <= CLOSE; step += 1) {
      const bars = market.watchedBars('SPY', 1, step);
      expect(bars).toHaveLength(step);
      if (step) expect(bars[step - 1].close).toBe(step === CLOSE ? sent('SPY', 1)[12].close : market.priceAt('SPY', 1, step));
    }
    // a fund that fell all through the first half hour: known at 10:00, not at the bell
    const fell = madeUpFeed({ now: NOW, seed: 5, opens: { SPY: { [WEEK[1].date]: -3 } } }), down = marketFrom(fell, { usual: 1 }), watch = (step) => [{ symbol: 'SPY', lastClose: down.closeBefore('SPY', 1), normalDayPct: 1, bars: down.watchedBars('SPY', 1, step) }];
    expect(down.pathOf('SPY', 1)[0]).toBeCloseTo(-3, 1);
    expect(turnedBy(watch(1), down.timeOf(1, 0), WEEK[1])).toBeNull();
    expect(turnedBy(watch(1), down.timeOf(1, 0) + PRINT, WEEK[1])).toBeNull();
    expect(turnedBy(watch(1), down.timeOf(1, 1), WEEK[1])).toMatchObject({ symbol: 'SPY' });
  });

  it('ends a plan at the opening price when that is past one of its prices', () => {
    const date = WEEK[1].date, jumped = marketFrom(madeUpFeed({ now: NOW, seed: 5, opens: { GEV: { [date]: 7 }, KO: { [date]: -6 } } }));
    const day = (symbol) => playDay({ symbol, role: 'star', normalDayPct: 2, lastClose: jumped.closeBefore(symbol, 1), session: WEEK[1], bars: jumped.barsOf(symbol, 1, CLOSE), close: jumped.priceAt(symbol, 1, CLOSE) });
    expect(day('GEV').end).toEqual({ why: 'bank', at: WEEK[1].openMs, price: jumped.priceAt('GEV', 1, 0) });
    expect(day('KO').end).toEqual({ why: 'out', at: WEEK[1].openMs, price: jumped.priceAt('KO', 1, 0) });
    expect(day('GEV').pct).toBeCloseTo(7, 1);
  });
});

describe('a split', () => {
  const date = WEEK[2].date, moves = (from, symbol) => { const m = marketFrom(from); return [0, 1, 2, 3, 4].map((day) => m.pathOf(symbol, day)); };
  const plain = moves(madeUpFeed({ now: NOW, seed: 5 }), 'NFLX'), close = (rows) => rows.flat().map((n) => expect.closeTo(n, 1));

  it.each([['in the shares of their own day', false], ['in today\'s shares', true]])('is no move, whether the bars are counted %s', (_, todaysShares) => {
    for (const by of [10, 0.25]) expect(moves(madeUpFeed({ now: NOW, seed: 5, split: { NFLX: { date, by } }, todaysShares }), 'NFLX').flat()).toEqual(close(plain));
  });

  it.each([['of their own day', false], ['of today', true]])('changes how every price and every share of the week is counted, large or small, with bars in the shares %s', (_, todaysShares) => {
    for (const by of [10, 1.5, 0.25]) {
      const m = marketFrom(madeUpFeed({ now: NOW, seed: 5, split: { NFLX: { date, by } }, todaysShares })), parts = ['open', 'high', 'low', 'close'];
      /** How many times the prices of the same week without a split, and how many of its shares. */
      const same = (now, then) => { expect(now).toHaveLength(then.length); now.forEach((b, k) => { for (const part of parts) expect(b[part] / then[k][part] / by).toBeCloseTo(1, 3); expect((b.volume / then[k].volume) * by).toBeCloseTo(1, 3); }); };
      for (let day = 0; day < 5; day += 1) same(m.barsOf('NFLX', day, CLOSE).slice(1), market.barsOf('NFLX', day, CLOSE).slice(1));
      same(m.closedCandles('NFLX', 5), market.closedCandles('NFLX', 5));
    }
  });

  it('on the last day before the week leaves that day\'s prices as they were', () => {
    const from = madeUpFeed({ now: NOW, seed: 5, split: { KO: { date: '2026-12-11', by: 4 } } }), m = marketFrom(from), row = from.rows('KO').find((r) => r.date === '2026-12-11');
    expect(m.closeBefore('KO', 0)).toBe(row.close);
    expect(m.candlesOf('KO', null).slice(-2).map((c) => c.close / row.close)).toEqual([expect.closeTo(market.candlesOf('KO', null).slice(-2)[0].close / market.closeBefore('KO', 0), 3), 1]);
  });

  it('leaves the week in the shares it started with, and the months before it too', () => {
    const from = madeUpFeed({ now: NOW, seed: 5, split: { NFLX: { date, by: 10 }, KO: { date: '2026-11-03', by: 3 } } }), m = marketFrom(from);
    expect(m.priceAt('NFLX', 4, CLOSE)).toBeCloseTo(rowOf('NFLX', 4, from).close * 10, 0);
    const candles = m.candlesOf('KO', null), jump = candles.slice(1).map((c, k) => Math.abs(c.open / candles[k].close - 1));
    expect(Math.max(...jump)).toBeLessThan(0.05);
    const plainly = market.candlesOf('KO', null); // a stock that never split
    expect(candles).toHaveLength(plainly.length);
    candles.forEach((c, k) => { for (const part of ['open', 'high', 'low', 'close', 'volume']) expect(c[part] / plainly[k][part]).toBeCloseTo(1, 3); });
    expect(candles[candles.length - 1].close).toBe(from.rows('KO').find((r) => r.date < WEEK[0].date).close); // the prices of the week's start are as they were
  });

  it('is not what a dividend is', () => {
    const paid = marketFrom(madeUpFeed({ now: NOW, seed: 5, dividend: { XOM: { date, pays: 0.04 } } }));
    for (let day = 0; day < 5; day += 1) expect(paid.pathOf('XOM', day)).toEqual(market.pathOf('XOM', day));
  });
});

describe('what the feed does not have', () => {
  it('is a stock that stood still for that half hour', () => {
    const m = marketFrom(madeUpFeed({ now: NOW, seed: 5, lacks: { GEV: ({ date, slot }) => date === WEEK[0].date && (slot === 0 || slot === 4) } })), at = (step) => m.priceAt('GEV', 0, step);
    expect(at(0)).toBe(rowOf('GEV', 0).open); // the day's own row knows where it opened
    expect(at(1)).toBe(at(0));
    expect(at(5)).toBe(at(4));
    expect(m.barsOf('GEV', 0, CLOSE)[5]).toMatchObject({ open: at(4), high: at(4), low: at(4), close: at(4), volume: 0 });
    expect(at(CLOSE)).toBe(rowOf('GEV', 0).close);
  });

  it('is no day to play with when there is too little of it: nine of the thirteen half hours are, ten are enough', () => {
    const ten = marketFrom(madeUpFeed({ now: NOW, seed: 5, lacks: { GEV: ({ date, slot }) => date === WEEK[1].date && slot > 9 } }));
    expect(ten.barsOf('GEV', 1, CLOSE)).toHaveLength(14);
    expect([11, 12].map((step) => ten.priceAt('GEV', 1, step))).toEqual(Array(2).fill(ten.priceAt('GEV', 1, 10)));
    const m = marketFrom(madeUpFeed({ now: NOW, seed: 5, lacks: { GEV: ({ date, slot }) => date === WEEK[1].date && slot > 8 } }));
    expect(m.barsOf('GEV', 1, CLOSE)).toEqual([]);
    expect(m.priceAt('GEV', 1, 5)).toBeNull();
    expect(playDay({ symbol: 'GEV', role: 'star', normalDayPct: 2, lastClose: m.closeBefore('GEV', 1), session: WEEK[1], bars: m.barsOf('GEV', 1, CLOSE), close: m.priceAt('GEV', 1, CLOSE) })).toMatchObject({ status: 'no_data', points: 0 });
    // it closed somewhere, which is known in the evening, and the next day starts there
    expect(m.closeBefore('GEV', 2)).toBe(rowOf('GEV', 1).close);
    expect(m.pathOf('GEV', 1)).toEqual([...Array(CLOSE).fill(0), expect.closeTo((rowOf('GEV', 1).close / rowOf('GEV', 0).close - 1) * 100, 5)]);
  });

  it('can be a whole day: then the stock keeps the close it had', () => {
    const from = madeUpFeed({ now: NOW, seed: 5 }), days = answers(from, 'days'), bars = answers(from, 'bars');
    days.set('GEV', days.get('GEV').filter((d) => d.date !== WEEK[3].date));
    const m = marketOf({ week: WEEK, days, bars, stockOf: () => ({ normalDayPct: 2 }) });
    expect(m.priceAt('GEV', 3, 4)).toBeNull();
    expect(m.closeBefore('GEV', 4)).toBe(m.closeBefore('GEV', 3));
    expect(m.pathOf('GEV', 3)).toEqual(Array(14).fill(0));
    expect(m.closedCandles('GEV', 4).pop()).toEqual({ n: m.candlesOf('GEV', null).length + 4, day: 3, date: WEEK[3].date, ...Object.fromEntries(['open', 'high', 'low', 'close'].map((part) => [part, m.closeBefore('GEV', 3)])), volume: 0 });
  });

  it('can be the whole week: then the stock is worth what it was before it', () => {
    const days = answers(feed, 'days'), bars = answers(feed, 'bars'), before = days.get('GEV').filter((d) => d.date < WEEK[0].date), m = marketOf({ week: WEEK, days: days.set('GEV', before), bars, stockOf: () => ({ normalDayPct: 2 }) });
    expect(standing(before, WEEK)).toMatchObject({ before: { length: before.length }, days: Array(5).fill(null) });
    expect([0, 1, 5].map((day) => m.closeBefore('GEV', day))).toEqual(Array(3).fill(before[before.length - 1].close));
    expect(m.priceAt('GEV', 0, 0)).toBeNull();
  });

  it('is nothing at all when a stock has no day before the week', () => {
    const days = readDays(feed.answerTo('/api/stocks/historical?symbol=GEV&timeframe=1d&days=400').body);
    expect(standing(days.filter((d) => d.date >= WEEK[0].date), WEEK)).toBeNull();
    expect(standing(days, WEEK).before.every((d) => d.date < WEEK[0].date)).toBe(true);
  });
});

describe('the candles', () => {
  it('hold what has been traded, and no more', () => {
    for (const step of [0, 1, 6, 12]) {
      const candles = market.candlesOf('NVDA', { day: 2, step }), now = candles[candles.length - 1], past = sent('NVDA', 2).slice(0, step);
      expect(candles.map((c) => c.n)).toEqual(candles.map((_, k) => k + 1));
      expect(now).toMatchObject({ day: 2, date: WEEK[2].date, open: sent('NVDA', 2)[0].open, close: market.priceAt('NVDA', 2, step) });
      expect(now.high).toBe(Math.max(now.open, now.close, ...past.map((b) => b.high)));
      expect(now.low).toBe(Math.min(now.open, now.close, ...past.map((b) => b.low)));
      expect(now.volume).toBeCloseTo(past.reduce((n, b) => n + b.volume, 0) / 1e6, 9);
    }
  });

  it('are whole for the days before the one that runs', () => {
    for (const step of [0, 4]) expect(market.candlesOf('NVDA', { day: 2, step }).slice(0, -1)).toEqual(market.closedCandles('NVDA', 2));
    expect(market.closedCandles('NVDA', 2).slice(-2).map((c) => [c.date, c.close])).toEqual([0, 1].map((day) => [WEEK[day].date, rowOf('NVDA', day).close]));
  });

  it('are the official days once those have closed', () => {
    const candles = market.closedCandles('NVDA', 3), last = candles[candles.length - 1], row = rowOf('NVDA', 2);
    expect(last).toMatchObject({ date: WEEK[2].date, close: row.close, volume: row.volume / 1e6 });
    expect(cents(last.high)).toBeGreaterThanOrEqual(cents(row.high) - 0.02);
    expect(market.closedCandles('NVDA', 0)).toEqual(market.candlesOf('NVDA', null));
    expect(market.closedCandles('NVDA', 0).pop().date).toBe('2026-12-11');
  });

  it('give the closes of four weeks, and what they say', () => {
    const month = market.monthPrices('NVDA');
    expect(month).toHaveLength(21);
    expect(month[20]).toBe(market.closeBefore('NVDA', 0));
    for (let closed = 0; closed <= 5; closed += 1) {
      const all = market.closedCandles('NVDA', closed).map((c) => c.close), now = all[all.length - 1], said = market.chartOf('NVDA', closed);
      expect(said.above).toBe(now > all.slice(-20).reduce((a, b) => a + b, 0) / 20);
      expect(said.higher).toBe(now > all[all.length - 21]);
    }
    // of every stock on every evening: the last twenty one closes, and none that is older
    for (const symbol of feed.symbols) for (let closed = 0; closed <= 5; closed += 1) {
      const four = market.closedCandles(symbol, closed).slice(-21).map((c) => c.close);
      expect([symbol, closed, market.chartOf(symbol, closed)]).toEqual([symbol, closed, standOf({ closes: four, normalDayPct: 2, monthAgo: four[0] })]);
    }
  });

  it('add up two days of moves, not more', () => {
    const closes = [0, 1, 2, 3].map((d) => market.pathOf('TSLA', d)[CLOSE]);
    expect(market.lastDays('TSLA', 0)).toBe(0);
    expect(market.lastDays('TSLA', 1)).toBe(closes[0]);
    expect(market.lastDays('TSLA', 4)).toBe(closes[3] + closes[2]);
  });
});

it('is no market without half hours: the route sent days instead', () => {
  const answer = feed.answerTo('/api/stocks/historical?symbol=GEV&timeframe=5m&days=20');
  expect(readBars(daysInstead(answer, feed.rows('GEV')).body)).toBeNull();
});
