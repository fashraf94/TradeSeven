// @vitest-environment jsdom
// src/hooks/useDashboardScores.afterTheClose.jsdom.test.jsx
//
// Pilot audit, item B, on the old dashboard (kept as the way back). It reads stored prices and asked for none once the
// market was closed. With an old price no longer served after the close, its scores would have dropped to zero: it now
// keeps the last price until the closing one is stored, and asks for that one.
//
// The REAL hook, store and market hours; the price requests and the clock are made up. Times are Central.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';

const net = vi.hoisted(() => ({ stocks: null, crypto: null }));
vi.mock('../services/eodhdAPI', () => ({
  POPULAR_CRYPTO: [],
  stockAPI: { getMultipleStockPrices: (s) => net.stocks(s), getMultipleCryptoPrices: (s) => net.crypto(s) },
}));
vi.mock('../components/Dashboard/ClashCard', () => ({ buildDraftStandings: () => ({}) }));
vi.mock('../firebase/config', () => ({ db: {}, auth: {}, default: {} }));

import cacheService from '../services/cacheService';
import { useDashboardScores } from './useDashboardScores';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const BATTLES = [{
  type: 'v4',
  battle: {
    id: 'b1', _v: 4, creator: { odUserId: 'me', portfolio: { star: [{ symbol: 'AAPL', direction: 'long', baseATR: 2 }, { symbol: 'BTC', direction: 'long', baseATR: 2 }] } },
    opponent: { odUserId: 'you', portfolio: { star: [{ symbol: 'MSFT', direction: 'long', baseATR: 2 }] } },
    state: { status: 'active', startingPrices: { AAPL: 100, BTC: 100, MSFT: 100 } },
    timing: { actualStart: '2026-12-24T15:00:00Z' },                   // a later day: the previous close counts too
  },
}];

let root;
let scores;
function Probe() { scores = useDashboardScores(BATTLES, 'me'); return null; }
const mine = () => scores.get('b1')?.myScore ?? null;
const pass = (ms) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
/** The price every stock has from now on, and the time on its quote. */
const market = (price, time) => {
  net.stocks = vi.fn(async (symbols) => { for (const s of symbols) cacheService.set('prices', s, { price, previousClose: 97, timestamp: Date.parse(time) / 1000 }); return {}; });
};
const outage = () => { net.stocks = vi.fn(async () => ({})); };

beforeEach(async () => {
  vi.useFakeTimers({ now: Date.parse('2026-12-28T20:59:00Z') });       // Monday, 2:59 PM
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);          // jsdom calls its page hidden; the hook rests then
  localStorage.clear();
  cacheService.clearAll();
  for (const m of ['log', 'warn']) vi.spyOn(console, m).mockImplementation(() => {});
  net.crypto = vi.fn(async (symbols) => { for (const s of symbols) cacheService.set('crypto', s, { price: 100 }); return {}; });
  market(103, '2026-12-28T20:44:00Z');
  root = createRoot(document.createElement('div'));
  await act(async () => { root.render(<Probe />); });
  await pass(5000);
});
afterEach(async () => { await act(async () => root.unmount()); vi.useRealTimers(); vi.restoreAllMocks(); });

describe('the old dashboard over the close', () => {
  it('BD1 the score never drops to zero, and moves to the closing price', async () => {
    const before = mine();
    expect(before).toBeGreaterThan(0);
    outage();
    for (let i = 0; i < 24; i += 1) { await pass(5000); expect(mine(), `${(i + 1) * 5} s later`).toBe(before); } // over the close, with no answer
    expect(net.stocks).toHaveBeenCalled();
    market(106, '2026-12-28T21:00:00Z');
    await pass(20_000);
    expect(mine()).toBeGreaterThan(before);
  });

  it('BD2 once the closing price is stored, nothing more is asked for; crypto is not asked for after the close, as before', async () => {
    market(106, '2026-12-28T21:00:00Z');
    await pass(3 * 60_000);
    net.stocks.mockClear(); net.crypto.mockClear();
    await pass(10 * 60_000);
    expect(net.stocks).not.toHaveBeenCalled();
    expect(net.crypto).not.toHaveBeenCalled();
  });

  it('BD3 CONTROL: in the session both are asked for every fifteen seconds', async () => {
    vi.setSystemTime(Date.parse('2026-12-28T17:00:00Z'));
    net.stocks.mockClear(); net.crypto.mockClear();
    await pass(60_000);
    expect(net.stocks).toHaveBeenCalledTimes(4);
    expect(net.crypto).toHaveBeenCalledTimes(4);
  });
});
