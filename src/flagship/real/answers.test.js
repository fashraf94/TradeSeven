// src/flagship/real/answers.test.js
//
// What the price route answers, read into rows. Every answer here is made up
// (../__fixtures__/feed.js).

import { describe, expect, it } from 'vitest';
import { daysInstead, madeUpFeed } from '../__fixtures__/feed.js';
import { ASKS, readBars, readDays } from './answers.js';

const NOW = Date.parse('2027-01-02T06:00:00Z');
const address = (symbol, { timeframe, days }) => `/api/stocks/historical?symbol=${symbol}&timeframe=${timeframe}&days=${days}`;
const asked = (feed, symbol, what) => feed.answerTo(address(symbol, ASKS[what])).body;

describe('a stock\'s days', () => {
  it('stand oldest first, with the prices of their own day', () => {
    const feed = madeUpFeed({ now: NOW }), answer = asked(feed, 'GEV', 'days'), days = readDays(answer);
    expect(answer.data[0].date > answer.data[1].date).toBe(true); // the route sends the newest first
    expect(days.map((d) => d.date)).toEqual(answer.data.map((d) => d.date).reverse());
    expect(days[days.length - 1]).toEqual({ date: '2026-12-31', open: answer.data[0].open, high: answer.data[0].high, low: answer.data[0].low, close: answer.data[0].close, volume: answer.data[0].volume, scale: 1 });
  });

  it('leave out a row that lacks a price, or whose prices cannot be', () => {
    const feed = madeUpFeed({ now: NOW }), answer = asked(feed, 'GEV', 'days'), [first, second, third, fourth] = answer.data, all = readDays(answer).length;
    const broken = { ...answer, data: [{ ...first, close: 0 }, { ...second, high: second.low / 2 }, { ...third, date: 'yesterday' }, null, { ...fourth, volume: null }, ...answer.data.slice(4)] };
    const days = readDays(broken);
    expect(days).toHaveLength(all - 3);
    expect(days[days.length - 1]).toMatchObject({ date: fourth.date, close: fourth.close, volume: 0 });
  });

  it('change their scale on the day of a split, and on no other', () => {
    const feed = madeUpFeed({ now: NOW, split: { NFLX: { date: '2026-12-16', by: 10 }, KO: { date: '2026-12-16', by: 0.25 } }, dividend: { XOM: { date: '2026-12-16', pays: 0.03 } } });
    const scales = (symbol) => { const days = readDays(asked(feed, symbol, 'days')), at = days.findIndex((d) => d.date === '2026-12-16'); return [new Set(days.slice(0, at).map((d) => d.scale)), new Set(days.slice(at).map((d) => d.scale))].map((s) => [...s]); };
    expect(scales('NFLX')).toEqual([[1], [expect.closeTo(10, 2)]]); // ten for one: a share of before is worth ten of after
    expect(scales('KO')).toEqual([[1], [expect.closeTo(0.25, 3)]]); // four into one
    expect(scales('XOM')).toEqual([[1], [1]]); // a dividend is none
  });

  it('are not there when the route did not send them', () => {
    const feed = madeUpFeed({ now: NOW }), answer = asked(feed, 'GEV', 'days');
    for (const none of [null, undefined, '', { success: false, error: 'No' }, { ...answer, success: undefined }, { ...answer, timeframe: '1w' }, { ...answer, data: null }, { ...answer, data: [] }, { ...answer, data: [{}] }]) expect(readDays(none)).toBeNull();
  });
});

describe('a stock\'s bars', () => {
  it('stand oldest first, each with the moment it starts at', () => {
    const feed = madeUpFeed({ now: NOW }), answer = asked(feed, 'GEV', 'bars'), bars = readBars(answer), last = answer.data[0];
    expect(bars).toHaveLength(answer.data.length);
    expect(bars.every((b, k) => !k || b.at > bars[k - 1].at)).toBe(true);
    expect(bars[bars.length - 1]).toEqual({ at: Date.parse(last.date), open: last.open, high: last.high, low: last.low, close: last.close, volume: last.volume });
  });

  it('are not there when the route sends days instead, as it does when it has none', () => {
    const feed = madeUpFeed({ now: NOW }), answer = feed.answerTo(address('GEV', ASKS.bars)), instead = daysInstead(answer, feed.rows('GEV'));
    expect(instead.body.success).toBe(true); // it says so only in these two
    expect(instead.body.timeframe).toBe('1d');
    expect(readBars(instead.body)).toBeNull();
    expect(readBars({ ...answer.body, data: feed.rows('GEV') })).toBeNull(); // a day is no moment
    expect(readBars({ ...answer.body, timeframe: '1h' })).toBeNull();
    expect(readBars(null)).toBeNull();
  });
});
