// @vitest-environment jsdom
// src/services/cacheService.afterTheClose.jsdom.test.js
//
// Pilot audit, item B: after the close, a price from earlier in the day is not the closing price.
//
// While the market was closed, a stored price lived until the next opening however old it was: 10:00 AM's price was
// still on screen at 8:00 PM, and Thursday's close on Friday evening. The REAL store and market hours, on a made-up
// clock. Times in the rows are Central, the founder's; the market closes at 3:00 PM Central.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const at = (iso) => vi.setSystemTime(new Date(iso));
const seconds = (iso) => Date.parse(iso) / 1000;
let cache;
/** The app opened again: everything in memory gone, the browser's storage kept. */
const openAgain = async () => { vi.resetModules(); ({ default: cache } = await import('./cacheService.js')); };
const quote = (price, time = null) => ({ price, previousClose: 100, timestamp: time && seconds(time) });
const price = () => cache.get('prices', 'AAPL')?.price ?? null;
const chart = () => cache.get('intraday', 'ohlcv_AAPL_30m');

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  localStorage.clear();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  at('2026-12-28T15:00:00Z');
  await openAgain();
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

describe('stored before the close: not shown after it (Monday, December 28, 2026)', () => {
  it('B1 a price stored at 10:00 AM, at 3:05 PM', () => {
    at('2026-12-28T16:00:00Z'); cache.set('prices', 'AAPL', quote(101));
    at('2026-12-28T21:05:00Z'); expect(price()).toBe(null);
  });
  it('B2 and at 8:00 PM', () => {
    at('2026-12-28T16:00:00Z'); cache.set('prices', 'AAPL', quote(101));
    at('2026-12-29T02:00:00Z'); expect(price()).toBe(null);
  });
  it('B2b a price stored one minute before the close: shown until the close, and not at it', () => {
    at('2026-12-28T20:59:00Z'); cache.set('prices', 'AAPL', quote(101));
    at('2026-12-28T20:59:59Z'); expect(price()).toBe(101);
    at('2026-12-28T21:00:00Z'); expect(price()).toBe(null);
  });
  it('B3 the day’s chart the same, also through opening the app again', async () => {
    at('2026-12-28T16:00:00Z'); cache.set('intraday', 'ohlcv_AAPL_30m', [1, 2, 3]);
    at('2026-12-29T02:00:00Z'); expect(chart()).toBe(null);
    at('2026-12-28T16:00:00Z'); cache.set('intraday', 'ohlcv_AAPL_30m', [1, 2, 3]);
    at('2026-12-29T02:00:00Z'); await openAgain(); expect(chart()).toBe(null);
  });
  it('B5 a price stored at 7:00 AM, before the opening, when the app is opened after that day’s close', async () => {
    at('2026-12-28T13:00:00Z'); cache.set('prices', 'AAPL', quote(99));
    at('2026-12-28T21:05:00Z'); await openAgain();
    expect(price()).toBe(null);
  });
  it.each([
    ['B6 Thursday evening’s close, on Friday evening', '2026-12-18T01:00:00Z', '2026-12-19T01:00:00Z'],
    ['B8 a half day (December 24): 11:00 AM’s price at 12:05 PM', '2026-12-24T17:00:00Z', '2026-12-24T18:05:00Z'],
    ['B9 2027’s half day (November 26): 11:00 AM’s price at 12:05 PM', '2027-11-26T17:00:00Z', '2027-11-26T18:05:00Z'],
  ])('%s, and after opening the app again', async (_what, stored, read) => {
    at(stored); cache.set('prices', 'AAPL', quote(101));
    at(read); expect(price()).toBe(null);
    await openAgain(); expect(price()).toBe(null);
  });
});

describe('stored after the close: kept only once it is surely the closing price', () => {
  it('B4 asked at 3:01 PM, when the late feed still says 2:46 PM: shown for two minutes, then asked again', () => {
    at('2026-12-28T21:01:00Z'); cache.set('prices', 'AAPL', quote(101, '2026-12-28T20:46:00Z'));
    at('2026-12-28T21:02:59Z'); expect(price()).toBe(101);
    at('2026-12-28T21:03:01Z'); expect(price()).toBe(null);
  });
  it('B10 the quote’s own time is the close: kept, over the weekend too, and through opening the app again', async () => {
    at('2026-12-18T21:16:00Z'); cache.set('prices', 'AAPL', quote(102, '2026-12-18T21:00:00Z'));    // a Friday
    for (const read of ['2026-12-18T21:20:00Z', '2026-12-19T18:00:00Z', '2026-12-21T04:00:00Z', '2026-12-21T14:00:00Z']) {
      at(read); expect(price(), read).toBe(102);
      await openAgain(); expect(price(), `${read}, opened again`).toBe(102);
    }
  });
  it('B11 one second before the close is not the close', () => {
    at('2026-12-28T21:16:00Z'); cache.set('prices', 'AAPL', quote(101, '2026-12-28T20:59:59Z'));
    at('2026-12-28T21:19:00Z'); expect(price()).toBe(null);
  });
  it('B12 no usable time on the quote: kept from thirty minutes after the close, not one second earlier', () => {
    for (const time of [null, 'NA', undefined]) {
      at('2026-12-28T21:29:59Z'); cache.set('prices', 'AAPL', { price: 101, timestamp: time });
      at('2026-12-28T21:33:00Z'); expect(price()).toBe(null);
      at('2026-12-28T21:30:00Z'); cache.set('prices', 'AAPL', { price: 102, timestamp: time });
      at('2026-12-29T14:00:00Z'); expect(price()).toBe(102);
    }
  });
  it('B13 a day’s chart: asked again after five minutes, and kept from three hours after the close (the server may hand out one two hours old)', () => {
    at('2026-12-28T21:05:00Z'); cache.set('intraday', 'ohlcv_AAPL_30m', [1]);
    at('2026-12-28T21:09:59Z'); expect(chart()).toEqual([1]);
    at('2026-12-28T21:10:01Z'); expect(chart()).toBe(null);
    at('2026-12-28T23:59:59Z'); cache.set('intraday', 'ohlcv_AAPL_30m', [1, 2]);
    at('2026-12-29T00:05:00Z'); expect(chart()).toBe(null);
    at('2026-12-29T00:00:00Z'); cache.set('intraday', 'ohlcv_AAPL_30m', [1, 2, 3]);
    at('2026-12-29T14:00:00Z'); expect(chart()).toEqual([1, 2, 3]);
  });
  it('B14 New Year’s Day 2027, a Friday: Thursday’s close is the last one, all weekend', () => {
    at('2026-12-31T21:20:00Z'); cache.set('prices', 'AAPL', quote(103, '2026-12-31T21:00:00Z'));
    for (const read of ['2027-01-01T16:00:00Z', '2027-01-01T22:00:00Z', '2027-01-04T14:00:00Z']) { at(read); expect(price(), read).toBe(103); }
  });
  it('B15 the next session does not start on it', () => {
    at('2026-12-28T22:00:00Z'); cache.set('prices', 'AAPL', quote(102, '2026-12-28T21:00:00Z'));
    at('2026-12-29T14:19:00Z'); expect(price()).toBe(102);
    at('2026-12-29T14:25:00Z'); expect(price(), 'the ten minutes before the bell ask again').toBe(null);
    at('2026-12-29T14:26:00Z'); expect(price(), 'and so does the next reader').toBe(null);
    at('2026-12-29T14:31:00Z'); expect(price()).toBe(null);
  });
});

describe('CONTROL: what was right stays right', () => {
  it('BC1 in the session a price lives two minutes', () => {
    at('2026-12-28T16:00:00Z'); cache.set('prices', 'AAPL', quote(101));
    at('2026-12-28T16:01:59Z'); expect(price()).toBe(101);
    at('2026-12-28T16:02:01Z'); expect(price()).toBe(null);
  });
  it('BC2 crypto trades all night: two minutes, after the close as well', () => {
    at('2026-12-28T21:30:00Z'); cache.set('crypto', 'BTC', { price: 5 });
    at('2026-12-28T21:31:59Z'); expect(cache.get('crypto', 'BTC')).toEqual({ price: 5 });
    at('2026-12-28T21:32:01Z'); expect(cache.get('crypto', 'BTC')).toBe(null);
    expect(cache.getLastStored('prices', 'BTC')).toBe(null);
    expect(Object.keys(localStorage)).toEqual([]);
  });
  it('BC3 what the close does not settle lives as long as before: day-by-day history, company figures, news', () => {
    at('2026-12-28T16:00:00Z');
    for (const type of ['historical', 'fundamentals', 'technicals', 'earnings', 'volatility', 'news']) cache.set(type, 'X', { type });
    at('2026-12-28T16:59:00Z'); expect(cache.get('news', 'X')).toEqual({ type: 'news' });
    at('2026-12-29T02:00:00Z');
    for (const type of ['historical', 'fundamentals', 'technicals', 'earnings', 'volatility']) expect(cache.get(type, 'X'), type).toEqual({ type });
    expect(cache.get('news', 'X')).toBe(null);
  });
  it('BC4 a year the calendar does not hold: as before this change', () => {
    at('2028-03-01T16:00:00Z'); cache.set('prices', 'AAPL', quote(101));
    at('2028-03-01T22:00:00Z'); expect(price()).toBe(101);
  });
});

describe('what is left for when asking again fails: a stock’s last real price, however old', () => {
  const last = () => cache.getLastStored('prices', 'AAPL')?.price ?? null;

  it('BK1 past showing, it is still there: in the session, after the close, and for the evening before’s after opening the app again', async () => {
    at('2026-12-28T16:00:00Z'); cache.set('prices', 'AAPL', quote(101));
    at('2026-12-28T16:05:00Z'); expect(price()).toBe(null); expect(last()).toBe(101);
    at('2026-12-28T21:05:00Z'); expect(price()).toBe(null); expect(last()).toBe(101);
    at('2026-12-28T22:00:00Z'); cache.set('prices', 'AAPL', quote(102, '2026-12-28T21:00:00Z'));
    at('2026-12-29T16:00:00Z'); await openAgain(); expect(price()).toBe(null);      // opened in the next session…
    at('2026-12-29T21:05:00Z'); await openAgain(); expect(price()).toBe(null);      // …and once more after its close
    expect(last()).toBe(102);
  });
  it('BK2 a price of nothing, or a made-up one, does not take the place of a real one', () => {
    expect(last()).toBe(null);
    cache.set('prices', 'AAPL', quote(101)); cache.set('prices', 'AAPL', quote(0)); expect(last()).toBe(101);
    cache.set('prices', 'AAPL', { price: 430, isFallback: true }); expect(last()).toBe(101);
  });
  it('BK3 one price per stock is written down beside what is shown, and stays when that is thrown out for its age', () => {
    at('2026-12-28T22:00:00Z');
    cache.set('prices', 'AAPL', quote(102)); cache.set('intraday', 'ohlcv_AAPL_30m', [1]);
    expect(Object.keys(localStorage).sort()).toEqual(['mc_cache_intraday:ohlcv_AAPL_30m', 'mc_cache_lastPrice:AAPL', 'mc_cache_prices:AAPL']);
    at('2026-12-29T22:00:00Z'); expect(price()).toBe(null); expect(chart()).toBe(null);
    expect(Object.keys(localStorage)).toEqual(['mc_cache_lastPrice:AAPL']);
    cache.set('prices', 'AAPL', quote(103)); cache.set('prices', 'AAPL', quote(0));
    expect(JSON.parse(localStorage['mc_cache_lastPrice:AAPL']).value.price).toBe(103);
  });
  it('BK3b opening the app throws out what is too old, except each stock’s last price', async () => {
    at('2026-12-28T22:00:00Z');
    cache.set('prices', 'AAPL', quote(102)); cache.set('intraday', 'ohlcv_AAPL_30m', [1]); cache.set('historical', 'ohlcv_AAPL_1d', [1]);
    expect(Object.keys(localStorage)).toHaveLength(4);
    at('2026-12-30T16:00:00Z'); await openAgain();
    expect(Object.keys(localStorage)).toEqual(['mc_cache_lastPrice:AAPL']);
  });
  it('BK4 "ask again" for one stock or for all of them leaves it, for that may fail as well; clearing everything does not', () => {
    cache.set('prices', 'AAPL', quote(101));
    cache.delete('prices', 'AAPL'); expect(price()).toBe(null); expect(last()).toBe(101);
    cache.set('prices', 'AAPL', quote(102));
    cache.clearType('prices'); expect(price()).toBe(null); expect(last()).toBe(102);
    cache.clearAll(); expect(last()).toBe(null);
  });
  it('BK5 a price from the session is written down as well: opened again after the close, it is the last one, not the evening before’s', async () => {
    at('2026-12-28T22:00:00Z'); cache.set('prices', 'AAPL', quote(102, '2026-12-28T21:00:00Z'));
    at('2026-12-29T20:50:00Z'); cache.set('prices', 'AAPL', quote(112));
    at('2026-12-30T03:00:00Z'); await openAgain(); expect(price()).toBe(null); expect(last()).toBe(112);
  });
  it('BK5b another tab’s newer price counts, also for a stock this tab never had; an older one does not', async () => {
    at('2026-12-28T16:00:00Z'); cache.set('prices', 'AAPL', quote(101));
    const thisTab = cache;
    at('2026-12-28T20:50:00Z'); await openAgain(); cache.set('prices', 'AAPL', quote(112)); cache.set('prices', 'MSFT', quote(33));
    at('2026-12-28T21:05:00Z');
    expect(thisTab.getLastStored('prices', 'AAPL').price).toBe(112);
    expect(thisTab.getLastStored('prices', 'MSFT').price).toBe(33);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('full'); });
    thisTab.set('prices', 'AAPL', quote(115));
    expect(thisTab.getLastStored('prices', 'AAPL').price).toBe(115);
  });
  it('BK6 but it is never SHOWN from there: opened again in the session, one minute later, the app asks', async () => {
    at('2026-12-28T16:00:00Z'); cache.set('prices', 'AAPL', quote(101));
    at('2026-12-28T16:01:00Z'); await openAgain(); expect(price()).toBe(null);
  });
  it('BK7 no room in the browser’s storage: nothing breaks, and this page still has it', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw Object.assign(new Error('full'), { name: 'QuotaExceededError' }); });
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    at('2026-12-28T16:00:00Z'); cache.set('prices', 'AAPL', quote(101)); expect(price()).toBe(101);
    at('2026-12-28T21:05:00Z'); expect(last()).toBe(101);
  });
});

describe('and for the rest, what the app showed at this hour before the change', () => {
  it('BK8 a price of nothing, where there never was a real one: until it would have been asked for again', () => {
    at('2026-12-28T21:05:00Z'); cache.set('prices', 'ZZZQ', quote(0));
    at('2026-12-28T21:08:00Z'); expect(cache.get('prices', 'ZZZQ')).toBe(null); expect(cache.getLastStored('prices', 'ZZZQ')).toEqual(quote(0));
    at('2026-12-29T21:08:00Z'); expect(cache.getLastStored('prices', 'ZZZQ')).toBe(null);
  });
  it('BK9 a day’s chart: still there however often the app is opened that evening, and gone once it is too old', async () => {
    const lastChart = () => cache.getLastStored('intraday', 'ohlcv_AAPL_30m');
    at('2026-12-28T16:00:00Z'); cache.set('intraday', 'ohlcv_AAPL_30m', [1, 2]);
    for (const read of ['2026-12-28T21:05:00Z', '2026-12-28T21:10:00Z', '2026-12-28T23:00:00Z']) {
      at(read); await openAgain(); expect(chart(), read).toBe(null); expect(lastChart(), read).toEqual([1, 2]);
    }
    cache.memoryCache.clear(); expect(lastChart(), 'crowded out of the page’s memory').toEqual([1, 2]);
    at('2026-12-29T21:05:00Z'); expect(lastChart()).toBe(null);
  });
});
