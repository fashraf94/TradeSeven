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

  /** An answer with these days and nothing else. */
  const only = (...rows) => ({ success: true, timeframe: '1d', data: rows.map((row, k) => ({ date: `2026-12-${String(k + 1).padStart(2, '0')}`, open: 10, high: 11, low: 9, close: 10, volume: 100, ...row })) });

  it('are left out one by one: a day with a single price that cannot be, and none for being small', () => {
    const bad = [{ open: 0 }, { high: null }, { low: -9 }, { close: NaN }, { open: '10' }, { high: Infinity }, { open: 10, close: 12 }, { open: 12 }, { low: 10.5 }, { close: 8 }, { open: 8 }];
    expect(readDays(only({}, ...bad, {})).map((d) => d.date)).toEqual(['2026-12-01', '2026-12-13']);
    const penny = { open: 0.02, high: 0.03, low: 0.01, close: 0.02 }, flat = { open: 10, high: 10, low: 10, close: 10 };
    expect(readDays(only(penny, flat)).map((d) => d.close)).toEqual([0.02, 10]);
    expect(readDays(only({ volume: 1 }, { volume: 0 }, { volume: -5 }, { volume: '100' }, { volume: undefined })).map((d) => d.volume)).toEqual([1, 0, 0, 0, 0]);
  });

  it('stand in order however they were sent', () => {
    const { data, ...answer } = only({}, {}, {}, {}, {}), [a, b, c, d, e] = data, days = (...rows) => readDays({ ...answer, data: rows }).map((row) => row.date);
    expect([days(c, a, e, b, d), days(a, b, c, d, e), days(e, d, c, b, a)]).toEqual(Array(3).fill(data.map((row) => row.date)));
  });

  it('tell a small split from a large dividend, and make none of a day that does not say what is left of its close', () => {
    const scales = (...left) => readDays(only(...left.map((adjusted) => ({ adjusted_close: adjusted })))).map((d) => Number(d.scale.toFixed(6)));
    expect(scales(8, 10, 10)).toEqual([1, 1.25, 1.25]); // five for four
    expect(scales(12.5, 10)).toEqual([1, 0.8]);
    expect(scales(9, 10)).toEqual([1, 1]); // a tenth of its price paid out
    expect(scales(5, null, 5, 10, undefined, 10)).toEqual([1, 1, 1, 2, 2, 2]);
    expect(scales(null, null, 5, 5, 0, 10)).toEqual([1, 1, 1, 1, 1, 2]);
    expect(scales(null, undefined)).toEqual([1, 1]);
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

describe('a stock\'s half hours', () => {
  const HALF_HOUR = 30 * 60_000;
  /** An answer with bars that start at these minutes of 9:30 AM, five minutes each. */
  const at = (...list) => ({ success: true, timeframe: '5m', data: list.map(([minute, row]) => ({ date: new Date(Date.parse('2026-12-14T14:30:00Z') + minute * 60_000).toISOString(), open: 10, high: 11, low: 9, close: 10, volume: 100, ...row })) });

  it('are made of the route\'s bars of five minutes, oldest first, each with the moment it starts at', () => {
    const feed = madeUpFeed({ now: NOW }), answer = asked(feed, 'GEV', 'bars'), read = readBars(answer), own = feed.halfHours('GEV');
    expect(answer.data[0].date > answer.data[1].date).toBe(true); // the route sends the newest first
    expect(answer.data.length).toBeGreaterThan(6 * own.length);
    expect(read.every((b, k) => b.at % HALF_HOUR === 0 && (!k || b.at > read[k - 1].at))).toBe(true);
    expect(read.filter((b) => own.some((o) => o.at === b.at))).toEqual(own); // and the hours around the session beside them
    expect(read.length).toBeGreaterThan(own.length);
  });

  it('take the first price, the highest, the lowest, the last and every share of the bars that are there', () => {
    const answer = at([25, { open: 15, high: 16, low: 14, close: 15.5, volume: 7 }], [0, { open: 10, high: 12, low: 9.5, close: 11, volume: 1 }], [5, { open: 11, high: 11.5, low: 8, close: 9, volume: 2 }], [55, { open: 20, high: 21, low: 19, close: 20.5, volume: 4 }]);
    const open = Date.parse('2026-12-14T14:30:00Z');
    expect(readBars(answer)).toEqual([{ at: open, open: 10, high: 16, low: 8, close: 15.5, volume: 10 }, { at: open + HALF_HOUR, open: 20, high: 21, low: 19, close: 20.5, volume: 4 }]); // the second one begins where its only bar does
    expect(readBars(at([30, {}], [29, {}])).map((b) => b.at)).toEqual([open, open + HALF_HOUR]);
  });

  it('leave out a bar whose prices cannot be', () => {
    expect(readBars(at([0, { high: 99, close: 0 }], [5, { open: 9.5, low: 9.25 }], [10, { low: 10.5 }], [15, null], [20, { high: 10.75, volume: null }]))).toEqual([{ at: Date.parse('2026-12-14T14:30:00Z'), open: 9.5, high: 11, low: 9, close: 10, volume: 200 }]);
    expect(readBars(at([0, { close: 0 }]))).toBeNull();
  });

  it('are not there when the route sends days instead, as it does when it has none', () => {
    const feed = madeUpFeed({ now: NOW }), answer = feed.answerTo(address('GEV', ASKS.bars)), instead = daysInstead(answer, feed.rows('GEV'));
    expect(instead.body.success).toBe(true); // it says so only in these two
    expect(instead.body.timeframe).toBe('1d');
    expect(readBars(instead.body)).toBeNull();
    expect(readBars({ ...answer.body, data: feed.rows('GEV') })).toBeNull(); // a day is no moment
    for (const timeframe of ['1m', '30m', '1h']) expect(readBars({ ...answer.body, timeframe })).toBeNull();
    for (const none of [null, { ...answer.body, success: false }, { ...answer.body, data: [] }]) expect(readBars(none)).toBeNull();
  });

  it('are asked for as bars the feed has: of half hours it has none, and the route would send days', () => {
    const feed = madeUpFeed({ now: NOW });
    expect(ASKS).toEqual({ days: { timeframe: '1d', days: 400 }, bars: { timeframe: '5m', days: 20 } });
    expect(feed.answerTo(address('GEV', { timeframe: '30m', days: 20 })).body).toMatchObject({ success: true, timeframe: '1d', requestedTimeframe: '30m' });
  });
});
