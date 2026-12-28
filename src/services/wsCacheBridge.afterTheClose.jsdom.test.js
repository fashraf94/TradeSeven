// @vitest-environment jsdom
// src/services/wsCacheBridge.afterTheClose.jsdom.test.js
//
// Pilot audit, item B: the live feed's last tick must not pass for the closing price.
//
// The bridge copies the live feed's prices into the browser's store once a minute. The feed keeps its last tick after
// the close, and a tick stored then would carry a storing time after the close, which is what makes a price "the closing
// price" (utils/marketSchedule.js isStillGood). So with the market closed the bridge stores no stock price. That line is
// older than the item; the item's rule now leans on it.
//
// The real bridge, store and market hours; the feed and the clock are made up. The market closes at 3:00 PM Central.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('./websocketService', () => ({ wsManager: { getAllCachedPrices: () => ({ AAPL: { price: 101 }, BTC: { price: 5 } }) } }));

import cache from './cacheService';
import { startWsCacheBridge, stopWsCacheBridge } from './wsCacheBridge';

const price = (type, symbol) => cache.get(type, symbol)?.price ?? null;

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  cache.clearAll();
});
afterEach(() => { stopWsCacheBridge(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe('the live feed’s last prices, after the close', () => {
  it.each([
    ['at the very close', '2026-12-28T21:00:00Z'],
    ['half an hour later, when a price asked for would be the closing one', '2026-12-28T21:31:00Z'],
    ['on New Year’s Day 2027', '2027-01-01T16:00:00Z'],
  ])('WB1 %s: no stock price is stored, minute after minute; crypto is, as before', (_what, time) => {
    vi.setSystemTime(new Date(time));
    startWsCacheBridge();
    for (let minute = 0; minute < 3; minute += 1) {
      expect(price('prices', 'AAPL')).toBe(null);
      expect(cache.getLastStored('prices', 'AAPL')).toBe(null);
      expect(price('crypto', 'BTC')).toBe(5);
      vi.advanceTimersByTime(60_000);
    }
  });

  it('WB2 CONTROL: in the session both are stored', () => {
    vi.setSystemTime(new Date('2026-12-28T16:00:00Z'));
    startWsCacheBridge();
    expect(price('prices', 'AAPL')).toBe(101);
    expect(price('crypto', 'BTC')).toBe(5);
  });
});
