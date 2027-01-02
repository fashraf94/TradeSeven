// src/flagship/real/route.test.js
//
// THE WHOLE WAY OF A PRICE: from what the feed sends, through the app's own
// price route as it is (api/stocks/historical.js), to what the game reads. The
// route's code runs inside the test, and the feed behind it is made up
// (../__fixtures__/feed.js). Nothing leaves the test.
//
// It holds three things that the other tests only assume: that the made-up
// route answers like the real one, that the real one does not turn the game
// away at its pace, and what one real week costs at the feed.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import historical from '../../../api/stocks/historical.js';
import { madeUpFeed } from '../__fixtures__/feed.js';
import { NOW } from '../__fixtures__/route.js';
import { ASKS, readBars, readDays } from './answers.js';
import { LIMITS, createPrices } from './prices.js';
import { SYMBOLS } from './realWeek.js';

/** What the feed counts for one request (docs/audits/20261007_EODHD_CALL_CENSUS.md:147, and the feed's own price list). */
const UNITS = { eod: 1, intraday: 5 };
const addressOf = (symbol, { timeframe, days }) => `/api/stocks/historical?symbol=${symbol}&timeframe=${timeframe}&days=${days}`;

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  vi.stubEnv('EODHD_API_KEY', 'made up');
  for (const how of ['log', 'warn', 'error']) vi.spyOn(console, how).mockImplementation(() => {}); // the route writes down what it does
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

/**
 * The app's route with a made-up feed behind it, in the place of the browser's `fetch` and of the route's own.
 * @param {Object} [o]
 * @param {Object} [o.feed]
 * @param {string} [o.from]   the address the player's requests come from: the route counts them by it
 * @param {(what: string, symbol: string, interval: string) => Object|undefined} [o.says]   what the feed answers instead, as far as it is not the usual: { status, rows }
 */
function theRoute({ feed = madeUpFeed({ now: NOW }), from = '203.0.113.7', says = () => undefined } = {}) {
  const asked = [], answered = [];
  /** The feed's own answers: days newest first, bars oldest first, and a bar without prices for every moment nobody traded. */
  const rowsOf = {
    eod: (symbol) => feed.rows(symbol).map(({ date, open, high, low, close, adjusted_close, volume }) => ({ date, open, high, low, close, adjusted_close, volume })),
    intraday: (symbol) => feed.bars(symbol).flatMap(({ date, open, high, low, close, volume }) => { const timestamp = Date.parse(date) / 1000, of = (t) => ({ timestamp: t, gmtoffset: 0, datetime: new Date(t * 1000).toISOString().slice(0, 19).replace('T', ' ') }); return [{ ...of(timestamp), open, high, low, close, volume }, { ...of(timestamp + 60), open: null, high: null, low: null, close: null, volume: null }]; }).reverse(),
  };
  const theFeed = async (address) => {
    const url = new URL(address), [, , what, name] = url.pathname.split('/'), symbol = name.replace('.US', ''), interval = url.searchParams.get('interval'), own = says(what, symbol, interval) ?? {};
    asked.push({ what, symbol, interval });
    return { ok: (own.status ?? 200) < 300, status: own.status ?? 200, json: async () => own.rows ?? rowsOf[what](symbol) };
  };
  async function answerTo(address) {
    const url = new URL(address, 'https://app.test'), headers = new Headers();
    let status = 200, body = null;
    const res = { setHeader: (name, value) => headers.set(name, String(value)), removeHeader: (name) => headers.delete(name), status: (code) => { status = code; return res; }, json: (sent) => { body = sent; return res; }, end: () => res };
    await historical({ method: 'GET', headers: { 'x-forwarded-for': from }, socket: {}, query: Object.fromEntries(url.searchParams) }, res);
    answered.push(status);
    return { ok: status < 300, status, headers, json: async () => JSON.parse(JSON.stringify(body)) };
  }
  vi.stubGlobal('fetch', (address) => (address.startsWith('/') ? answerTo(address) : theFeed(address)));
  return { feed, asked, answered, answerTo, units: () => asked.reduce((sum, { what }) => sum + UNITS[what], 0) };
}
const bodyOf = async (route, symbol, ask) => (await route.answerTo(`${addressOf(symbol, ask)}&nocache=1`)).json(); // what it has at hand from another test does not count

describe('the app\'s price route', () => {
  it('answers like the made-up one of the other tests, in days and in bars', async () => {
    const route = theRoute({ from: '203.0.113.1' });
    for (const ask of [ASKS.days, ASKS.bars]) {
      const [real, played] = [await bodyOf(route, 'GEV', ask), route.feed.answerTo(addressOf('GEV', ask)).body];
      expect({ ...real, data: null, description: null, count: 0 }).toEqual({ ...played, data: null, description: null, count: 0 });
      expect(Object.keys(real.data[0]).sort()).toEqual(Object.keys(played.data[0]).sort());
      const read = ask === ASKS.days ? readDays : readBars, since = played.data[played.data.length - 1].date;
      expect(read(real).filter((row) => !row.date || row.date >= since)).toEqual(read(played));
    }
    expect(route.asked).toEqual([{ what: 'eod', symbol: 'GEV', interval: null }, { what: 'intraday', symbol: 'GEV', interval: '5m' }]); // one request of the feed for each, the bars as they are
  });

  it('sends days when the feed refuses or has no bars, after asking it once more, and that is no answer for the game', async () => {
    for (const none of [{ status: 404 }, { status: 422 }, { rows: [] }, { rows: { error: 'No data' } }]) {
      const route = theRoute({ from: '203.0.113.2', says: (what) => (what === 'intraday' ? none : undefined) }), body = await bodyOf(route, 'NVDA', ASKS.bars);
      expect(body).toMatchObject({ success: true, timeframe: '1d', requestedTimeframe: '5m' });
      expect(readBars(body)).toBeNull();
      expect(route.asked.map((a) => a.what)).toEqual(['intraday', 'eod']);
    }
  });
});

describe('a whole real week', () => {
  const ALL = 2 * SYMBOLS.length * LIMITS.apart + 60_000;

  it('comes through the route at the game\'s pace, and costs the feed 300 units when the route has nothing at hand', async () => {
    const route = theRoute({ from: '203.0.113.3' }), prices = createPrices();
    prices.want();
    await vi.advanceTimersByTimeAsync(ALL);
    expect(prices.snapshot()).toMatchObject({ done: 100, stoppedAt: null });
    expect(new Set(route.answered)).toEqual(new Set([200])); // never turned away
    expect(route.asked).toEqual([...SYMBOLS.map((symbol) => ({ what: 'eod', symbol, interval: null })), ...SYMBOLS.map((symbol) => ({ what: 'intraday', symbol, interval: '5m' }))]);
    expect(route.units()).toBe(300);
    for (const symbol of SYMBOLS) expect(prices.snapshot().bars.get(symbol)).toEqual(readBars(route.feed.answerTo(addressOf(symbol, ASKS.bars)).body));
    // another page within the hour: the route still has the days at hand, but keeps bars for five minutes only
    const again = createPrices();
    again.want();
    await vi.advanceTimersByTimeAsync(ALL);
    expect([again.snapshot().done, route.units()]).toEqual([100, 300 + 250]);
  });

  it('leaves the player six requests a minute for their own charts, and goes on beside them', async () => {
    const route = theRoute({ from: '203.0.113.4' }), prices = createPrices();
    prices.want();
    await vi.advanceTimersByTimeAsync(60_000); // the route's first minute is full up to its last moment
    expect(route.answered).toHaveLength(24);
    for (let n = 0; n < 6; n += 1) await route.answerTo(addressOf(SYMBOLS[n], { timeframe: '1w', days: 1095 }));
    await vi.advanceTimersByTimeAsync(ALL);
    expect([prices.snapshot().done, route.answered.length, new Set(route.answered)]).toEqual([100, 106, new Set([200])]);
  });

  it('gives way at once when they take more than that', async () => {
    const route = theRoute({ from: '203.0.113.6' }), prices = createPrices();
    prices.want();
    await vi.advanceTimersByTimeAsync(30_000);
    expect(route.answered).toHaveLength(12);
    for (let n = 0; n < 18; n += 1) await route.answerTo(addressOf(SYMBOLS[n], { timeframe: '1w', days: 1095 }));
    await vi.advanceTimersByTimeAsync(ALL);
    expect(prices.snapshot()).toMatchObject({ done: 12, stoppedAt: SYMBOLS[12] });
    expect(route.answered).toEqual([...Array(30).fill(200), 429]); // the one refusal is the game's, and nothing comes after it
  });

  it('stops where the feed has no bars, and the feed is asked for nothing more', async () => {
    const route = theRoute({ from: '203.0.113.5', feed: madeUpFeed({ now: NOW, seed: 9 }), says: (what, symbol) => (what === 'intraday' && symbol === SYMBOLS[3] ? { rows: [] } : undefined) }), prices = createPrices();
    await vi.advanceTimersByTimeAsync(2 * 3_600_000); // what the route had at hand from before is gone
    prices.want();
    await vi.advanceTimersByTimeAsync(3 * ALL);
    expect(prices.snapshot()).toMatchObject({ done: 53, bars: null, stoppedAt: SYMBOLS[3] });
    expect(route.answered).toHaveLength(54);
    expect(route.units()).toBe(50 + 3 * 5 + 5 + 1); // the last one counts twice: bars, and then days
  });
});
