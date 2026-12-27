// @vitest-environment jsdom
// src/services/eodhdAPI.afterTheClose.jsdom.test.js
//
// Pilot audit, item B: after the close the app asks for the closing price, and when that fails it shows the last REAL
// price it had. The app's made-up numbers are not touched here: where no real price was ever stored, and in the
// session, a failed request answers exactly as before (the founder's own pull request has that part).
//
// The REAL price requests, store and market hours; the network and the clock are made up. Times in the rows are Central.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('./apiMonitor.js', () => ({ apiMonitor: { track: () => {} } }));

const at = (iso) => vi.setSystemTime(new Date(iso));
const seconds = (iso) => Date.parse(iso) / 1000;
let api;
let net;
const openAgain = async () => { vi.resetModules(); api = await import('./eodhdAPI.js'); };
/** What the server answers for a symbol; `null` leaves it out. */
const quotes = (bySymbol) => async (url) => {
  const asked = new URL(url, 'https://app.test').searchParams.get('symbols').split(',');
  const prices = Object.fromEntries(asked.filter((s) => bySymbol[s]).map((s) => [s, { previousClose: 100, changePercent: 1, quoteOrigin: { version: 1, price: 'provider-close' }, ...bySymbol[s] }]));
  return { ok: true, status: 200, json: async () => ({ success: true, count: Object.keys(prices).length, prices }) };
};
const down = async () => { throw new TypeError('Failed to fetch'); };
const ask = async (...symbols) => api.getMultipleStockPrices(symbols);
const askedFor = () => net.mock.calls.map(([url]) => new URL(url, 'https://app.test').searchParams.get('symbols') ?? url);

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  localStorage.clear();
  for (const m of ['log', 'warn']) vi.spyOn(console, m).mockImplementation(() => {});
  net = vi.fn(down);
  vi.stubGlobal('fetch', net);
  at('2026-12-28T15:00:00Z');
  await openAgain();
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('an ordinary evening', () => {
  it('BA1 2:58 PM’s price is replaced by the closing price, and that one is asked for no more', async () => {
    net.mockImplementation(quotes({ AAPL: { price: 101, timestamp: seconds('2026-12-28T20:43:00Z') } }));
    at('2026-12-28T20:58:00Z'); expect((await ask('AAPL')).AAPL.price).toBe(101);
    net.mockImplementation(quotes({ AAPL: { price: 105, timestamp: seconds('2026-12-28T21:00:00Z') } }));
    at('2026-12-28T21:16:00Z'); expect((await ask('AAPL')).AAPL.price).toBe(105);
    at('2026-12-29T03:00:00Z'); expect((await ask('AAPL')).AAPL.price).toBe(105);
    expect(net).toHaveBeenCalledTimes(2);
  });
});

describe('asking again fails after the close: the last real price', () => {
  beforeEach(async () => {
    net.mockImplementation(quotes({ AAPL: { price: 101, timestamp: seconds('2026-12-28T20:43:00Z') }, MSFT: { price: 410 } }));
    at('2026-12-28T20:58:00Z'); await ask('AAPL', 'MSFT');
  });

  it.each([
    ['no connection', down],
    ['a server error', async () => ({ ok: false, status: 500, json: async () => ({}) })],
    ['an answer that says no', async () => ({ ok: true, status: 200, json: async () => ({ success: false, error: 'x' }) })],
    ['the stock left out of the answer', quotes({ MSFT: { price: 411 } })],
    ['"NA" for a price', quotes({ AAPL: { price: 'NA' }, MSFT: { price: 411 } })],
  ])('BA2 %s', async (_what, answer) => {
    net.mockImplementation(answer);
    at('2026-12-28T21:05:00Z');
    const { AAPL } = await ask('AAPL', 'MSFT');
    expect(AAPL).toMatchObject({ price: 101, previousClose: 100, percentChange: 1, timestamp: seconds('2026-12-28T20:43:00Z'), quoteOrigin: { version: 1, price: 'provider-close' } });
    expect(AAPL).not.toHaveProperty('isFallback');
  });

  it('BA3 and it is asked for again next time: once the server answers, the closing price is shown', async () => {
    net.mockImplementation(quotes({ AAPL: { price: 'NA' } }));
    at('2026-12-28T21:05:00Z'); expect((await ask('AAPL')).AAPL.price).toBe(101);
    net.mockImplementation(quotes({ AAPL: { price: 105, timestamp: seconds('2026-12-28T21:00:00Z') } }));
    at('2026-12-28T21:06:00Z'); expect((await ask('AAPL')).AAPL.price).toBe(105);
  });

  it('BA4 the price expired in the session, with the server already down: it is still the last real one after the close', async () => {
    net.mockImplementation(down);
    at('2026-12-28T20:59:59Z'); await ask('AAPL');
    at('2026-12-28T21:05:00Z'); expect((await ask('AAPL')).AAPL.price).toBe(101);
  });

  it('BA5 the app opened again with the server down: the evening before’s closing price, however often it is opened', async () => {
    net.mockImplementation(quotes({ AAPL: { price: 105, timestamp: seconds('2026-12-28T21:00:00Z') } }));
    at('2026-12-28T21:16:00Z'); await ask('AAPL');
    net.mockImplementation(down);
    for (const time of ['2026-12-29T21:05:00Z', '2026-12-29T22:05:00Z']) {
      at(time); await openAgain(); expect((await ask('AAPL')).AAPL.price, time).toBe(105);
    }
  });

  it.each([
    ['a Saturday', '2027-01-09T18:00:00Z'],
    ['a holiday (Martin Luther King Day)', '2027-01-18T18:00:00Z'],
    ['the evening of a day with no trading, opened again', '2027-01-19T01:00:00Z', true],
    ['the ten minutes before the bell', '2027-01-19T14:25:00Z'],
    ['the hours before the bell', '2027-01-19T12:00:00Z'],
  ])('BA11 the same on %s: the last real price', async (_what, time, again) => {
    net.mockImplementation(quotes({ AAPL: { price: 108, timestamp: seconds('2027-01-08T20:44:00Z') } }));
    at('2027-01-08T20:59:00Z'); await ask('AAPL');                                    // a Friday, a minute before the close
    net.mockImplementation(down);
    at(time); if (again) await openAgain();
    expect((await ask('AAPL')).AAPL.price).toBe(108);
  });
});

describe('the made-up numbers: as before this change', () => {
  const MADE_UP = { change: 0, percentChange: 0, isFallback: true, quoteOrigin: { version: 1, price: 'configured-fallback', previousClose: 'configured-fallback' } };

  it('BA6 no real price was ever stored: the same answer as before, after the close too', async () => {
    for (const time of ['2026-12-28T16:00:00Z', '2026-12-28T21:05:00Z']) {
      at(time); expect((await ask('ZZZQ')).ZZZQ, time).toEqual({ price: 100, previousClose: 100, open: 100, ...MADE_UP });
    }
  });

  it('BA7 in the session a failed request answers as before, also when a real price was stored', async () => {
    net.mockImplementation(quotes({ ZZZQ: { price: 55 } }));
    at('2026-12-28T16:00:00Z'); await ask('ZZZQ');
    net.mockImplementation(down);
    at('2026-12-28T16:03:00Z'); expect((await ask('ZZZQ')).ZZZQ).toEqual({ price: 100, previousClose: 100, open: 100, ...MADE_UP });
  });

  it('BA8 a stock the provider has no price for, ever: nothing, as before', async () => {
    net.mockImplementation(quotes({ ZZZQ: { price: 'NA' } }));
    at('2026-12-28T21:05:00Z'); expect((await ask('ZZZQ')).ZZZQ).toMatchObject({ price: 0 });
  });

  it.each([
    ['no connection', down],
    ['the stock left out of the answer', quotes({})],
  ])('BA12 and when the next request fails (%s), still nothing: no made-up number where there was none before', async (_what, answer) => {
    for (const asked of ['2026-12-28T20:59:00Z', '2026-12-28T21:05:00Z']) {
      net.mockImplementation(quotes({ ZZZQ: { price: 'NA' } }));
      at(asked); await ask('ZZZQ');
      net.mockImplementation(answer);
      at('2026-12-28T21:08:00Z'); expect((await ask('ZZZQ')).ZZZQ, asked).toMatchObject({ price: 0 });
      expect((await ask('ZZZQ')).ZZZQ, asked).not.toHaveProperty('isFallback');
    }
  });
});

describe('the day’s chart', () => {
  const bars = (...closes) => async (url) => ({ ok: true, status: 200, json: async () => ({ success: true, timeframe: new URL(url, 'https://app.test').searchParams.get('timeframe'), data: closes.map((close) => ({ close })) }) });
  const chart = async (timeframe = '30m') => (await api.fetchHistoricalOHLCV('AAPL', timeframe, { days: 10 }))?.map((b) => b.close) ?? null;

  it('BA9 10:00 AM’s chart is asked for again after the close; when that fails, it is the one shown', async () => {
    net.mockImplementation(bars(1, 2));
    at('2026-12-28T16:00:00Z'); expect(await chart()).toEqual([1, 2]);
    net.mockImplementation(down);
    at('2026-12-28T21:05:00Z'); expect(await chart()).toEqual([1, 2]);
    net.mockImplementation(bars(1, 2, 3));
    expect(await chart()).toEqual([1, 2, 3]);
    expect(askedFor()).toHaveLength(3);
  });

  it('BA9b the same on a Saturday, and with the app opened again twice while the server is down', async () => {
    net.mockImplementation(bars(1, 2));
    at('2027-01-08T16:00:00Z'); await chart();
    net.mockImplementation(down);
    for (const time of ['2027-01-08T21:05:00Z', '2027-01-08T21:10:00Z', '2027-01-09T18:00:00Z']) {
      at(time); await openAgain(); expect(await chart(), time).toEqual([1, 2]);
    }
  });

  it('BA9c an answer with no bars in it takes no chart off the screen after the close; in the session it is the answer, as before', async () => {
    net.mockImplementation(bars(1, 2));
    at('2026-12-28T16:00:00Z'); await chart();
    net.mockImplementation(bars());
    at('2026-12-28T21:05:00Z'); expect(await chart()).toEqual([1, 2]);
    net.mockImplementation(down);
    expect(await chart()).toEqual([1, 2]);
    net.mockImplementation(bars());
    expect(await chart('5m')).toEqual([]);                                            // never had one: the answer itself,
    net.mockClear();
    at('2026-12-28T21:09:00Z'); expect(await chart('5m')).toEqual([]);
    expect(net).not.toHaveBeenCalled();                                               // kept its five minutes, as before
    at('2026-12-29T16:00:00Z'); expect(await chart()).toEqual([]);
  });

  it('BA9d the server has no 30-minute bars and sends day-by-day ones: after the close the day’s chart stays; in the session, or without one, they are the answer, as before', async () => {
    const dayByDay = async () => ({ ok: true, status: 200, json: async () => ({ success: true, timeframe: '1d', requestedTimeframe: '30m', fallbackMessage: 'Hourly data not available, showing daily', data: [{ close: 70 }, { close: 60 }] }) });
    net.mockImplementation(bars(1, 2));
    at('2026-12-28T16:00:00Z'); await chart();
    net.mockImplementation(dayByDay);
    at('2026-12-28T21:05:00Z'); expect(await chart()).toEqual([1, 2]);
    expect(await chart('5m')).toEqual([70, 60]);
    at('2026-12-29T16:00:00Z'); expect(await chart()).toEqual([70, 60]);
  });

  it('BA10 no chart, as before: a request that fails in the session, one never stored, and a day-by-day chart', async () => {
    net.mockImplementation(bars(1, 2));
    at('2026-12-28T16:00:00Z'); await chart(); await chart('1d');
    net.mockImplementation(down);
    at('2026-12-28T16:06:00Z'); expect(await chart()).toBe(null);
    at('2026-12-28T21:05:00Z'); expect(await chart('5m')).toBe(null);
    expect(await chart('1d'), 'kept for its 24 hours, as before').toEqual([1, 2]);
    at('2026-12-30T03:00:00Z'); expect(await chart('1d'), 'and then asked for again').toBe(null);
  });
});
