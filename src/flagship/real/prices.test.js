// src/flagship/real/prices.test.js
//
// The one file that asks for prices, and what it promises: how much it asks
// for, how fast, when it stops, and that it keeps what it got to itself. The
// route is played by the test (../__fixtures__/route.js); nothing is asked.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NOW, playedRoute } from '../__fixtures__/route.js';
import { daysInstead } from '../__fixtures__/feed.js';
import { readBars, readDays } from './answers.js';
import { LIMITS, createPrices } from './prices.js';
import { SYMBOLS } from './realWeek.js';

const MINUTE = 60_000;
beforeEach(() => { vi.useFakeTimers({ now: NOW }); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

/** A page with the route behind it. */
function page(o) {
  const route = playedRoute(o);
  vi.stubGlobal('fetch', route.fetch);
  return { ...route, prices: createPrices() };
}
const wait = (ms) => vi.advanceTimersByTimeAsync(ms);
/** Everything there is to ask for, at the slowest pace. */
const ALL = 2 * SYMBOLS.length * LIMITS.apart + MINUTE;
const gaps = (sent) => sent.slice(1).map((s, k) => s.at - sent[k].at);

describe('how much is asked for', () => {
  it('is nothing until somebody wants a real week', async () => {
    const { prices, sent } = page();
    prices.subscribe(() => {});
    await wait(ALL);
    expect(sent).toEqual([]);
    expect(prices.snapshot()).toEqual({ done: 0, of: 100, days: null, bars: null, left: 50 * 2600, stoppedAt: null });
  });

  it('is every series once: the days of the forty stocks and the ten funds, then their bars', async () => {
    const { prices, sent, addresses, atOnce } = page();
    prices.want();
    await wait(ALL);
    expect(SYMBOLS).toHaveLength(50);
    expect(addresses()).toEqual([...SYMBOLS.map((s) => `/api/stocks/historical?symbol=${s}&timeframe=1d&days=400`), ...SYMBOLS.map((s) => `/api/stocks/historical?symbol=${s}&timeframe=5m&days=20`)]);
    expect(new Set(addresses()).size).toBe(sent.length);
    expect(sent.length).toBeLessThanOrEqual(LIMITS.most);
    expect(LIMITS.most).toBe(100);
    expect(atOnce()).toBe(1);
  });

  it('never goes over the cap, and no second week costs anything: nothing more goes out once all is in, whoever wants it again', async () => {
    const { prices, sent } = page(), done = prices.want();
    await wait(ALL);
    const [all, { days, bars }] = [sent.length, prices.snapshot()];
    done(); prices.want(); prices.want();
    await wait(10 * ALL);
    expect(sent).toHaveLength(all);
    expect(prices.snapshot()).toMatchObject({ done: 100, left: 0 });
    expect([prices.snapshot().days, prices.snapshot().bars]).toEqual([days, bars]);
  });

  it('is never more than the cap, also if a week ever needed more stocks', async () => {
    vi.resetModules();
    vi.doMock('./realWeek.js', () => ({ SYMBOLS: Array.from({ length: 70 }, (_, k) => `S${k}`) }));
    const { createPrices: longer } = await import('./prices.js'), { feed, sent } = page({ says: (n, address) => ({ status: 200, body: feed.answerTo(address.replace(/symbol=S\d+/, 'symbol=GEV')).body }) }), prices = longer();
    vi.doUnmock('./realWeek.js');
    prices.want();
    await wait(4 * ALL);
    expect(sent).toHaveLength(100);
    expect(prices.snapshot()).toMatchObject({ done: 100, of: 140, bars: null, stoppedAt: null });
  });
});

describe('how fast', () => {
  it('and how much are the numbers that were agreed on for a feed the whole app shares', () => {
    expect(LIMITS).toEqual({ most: 100, apart: 2600, apartCached: 500, patience: 30_000 });
    expect(Object.isFrozen(LIMITS)).toBe(true);
  });

  it('is never more than 24 in a minute for what reaches the route, which allows 30: the player\'s own charts keep 6', async () => {
    const { prices, sent } = page();
    prices.want();
    await wait(ALL);
    expect(new Set(gaps(sent))).toEqual(new Set([LIMITS.apart]));
    // from any one of them on, also when that one took two seconds longer to get there than the others
    for (const { at } of sent) expect(sent.filter((s) => s.at >= at && s.at <= at + MINUTE + 2000).length).toBeLessThanOrEqual(24);
  });

  it('is half a second after an answer that the cache in front of the route gave', async () => {
    const { prices, sent } = page({ says: () => ({ cache: 'HIT' }), takes: 120 });
    prices.want();
    await wait(ALL);
    expect(new Set(gaps(sent))).toEqual(new Set([120 + LIMITS.apartCached]));
    expect(prices.snapshot().done).toBe(100);
  });

  it('counts only the cache\'s own word HIT: without it, or with any other, a request has reached the route', async () => {
    const words = [null, 'MISS', 'STALE', 'REVALIDATED', 'PRERENDER', 'BYPASS', 'hit', 'HIT, MISS', 'HIT'], { prices, sent } = page({ says: (n) => ({ cache: words[(n - 1) % words.length] }) });
    prices.want();
    await wait(ALL);
    expect(gaps(sent).slice(0, 18)).toEqual([...Array(8).fill(LIMITS.apart), 200 + LIMITS.apartCached, ...Array(8).fill(LIMITS.apart), 200 + LIMITS.apartCached]);
  });

  it('waits for an answer before the next one goes out, however long it takes', async () => {
    const { prices, sent, atOnce } = page({ says: (n) => (n === 3 ? { takes: 9000 } : undefined) });
    prices.want();
    await wait(MINUTE);
    const [first, second, late, then] = gaps(sent);
    expect([first, second, then]).toEqual(Array(3).fill(LIMITS.apart));
    expect(late).toBeGreaterThanOrEqual(9000);
    expect(late).toBeLessThan(9010); // and then right away
    expect(atOnce()).toBe(1);
  });
});

describe('when it stops', () => {
  const html = '<!doctype html><title>Sign in</title>';
  it.each([
    ['too many requests', { status: 429, body: { error: 'Too many requests' } }],
    ['a stock it does not know', { status: 404, body: { success: false } }],
    ['a fault of the route', { status: 500, body: { error: 'Failed' } }],
    ['a refusal that brings prices all the same', { status: 429 }],
    ['no connection', { fails: true }],
    ['a page instead of an answer', { body: html }],
    ['an answer that says no', { body: { success: false } }],
    ['an answer without rows', { body: { success: true, timeframe: '1d', data: [] } }],
  ])('is at the first refusal or failure, for good: %s', async (_, seventh) => {
    const { prices, sent } = page({ says: (n) => (n === 7 ? seventh : undefined) }), heard = vi.fn();
    prices.subscribe(heard);
    const done = prices.want();
    await wait(ALL);
    expect(sent).toHaveLength(7);
    expect(prices.snapshot()).toMatchObject({ done: 6, days: null, bars: null, stoppedAt: SYMBOLS[6] });
    done(); prices.want(); prices.want();
    await wait(10 * ALL);
    expect(sent).toHaveLength(7); // no second try, however often somebody wants it
    expect(heard).toHaveBeenCalledTimes(7);
  });

  it('is also when the route sends days instead of bars, as it does when it has none', async () => {
    const { feed } = playedRoute(), { prices, sent } = page({ feed, says: (n, address) => (n === 53 ? daysInstead(feed.answerTo(address), feed.rows(SYMBOLS[2])) : undefined) });
    prices.want();
    await wait(ALL);
    expect(sent).toHaveLength(53);
    expect(prices.snapshot()).toMatchObject({ done: 52, bars: null, stoppedAt: SYMBOLS[2] });
    expect(prices.snapshot().days.size).toBe(50);
  });

  it('is after half a minute without an answer', async () => {
    const { prices, sent, atOnce } = page({ says: (n) => (n === 2 ? { silent: true } : undefined) });
    prices.want();
    await wait(LIMITS.apart + LIMITS.patience - 1);
    expect(prices.snapshot().stoppedAt).toBeNull();
    await wait(1);
    expect(prices.snapshot().stoppedAt).toBe(SYMBOLS[1]);
    await wait(ALL);
    expect(sent).toHaveLength(2);
    expect(atOnce()).toBe(1);
  });

  it('waits while nobody wants the prices: what is on its way is kept, and it goes on where it was', async () => {
    const { prices, sent, addresses } = page({ takes: 1000 }), done = prices.want();
    await wait(2 * LIMITS.apart + 300); // the third one is on its way
    done(); done();
    await wait(MINUTE);
    expect(sent).toHaveLength(3);
    expect(prices.snapshot().done).toBe(3);
    prices.want();
    await wait(0);
    expect(addresses()[3]).toContain(`symbol=${SYMBOLS[3]}&`);
    await wait(ALL);
    expect(new Set(addresses()).size).toBe(100);
    expect(sent).toHaveLength(100);
  });

  it('keeps its pace for somebody who comes and goes', async () => {
    const { prices, sent, atOnce } = page({ takes: 300 });
    for (let n = 0; n < 200; n += 1) { const done = prices.want(); await wait(20); done(); await wait(30); }
    const again = prices.want();
    await wait(MINUTE);
    again();
    expect(Math.min(...gaps(sent))).toBeGreaterThanOrEqual(LIMITS.apart);
    expect(atOnce()).toBe(1);
  });
});

describe('what it hands on', () => {
  it('is each half once the last of it is in, read into plain rows, and how long the rest takes', async () => {
    const { prices, feed } = page();
    prices.want();
    await wait(0); await wait(200);
    expect(prices.snapshot()).toMatchObject({ done: 1, days: null, left: 49 * LIMITS.apart });
    await wait(48 * LIMITS.apart);
    expect(prices.snapshot()).toMatchObject({ done: 49, days: null });
    await wait(LIMITS.apart);
    const { days, bars, left } = prices.snapshot();
    expect([...days.keys()]).toEqual(SYMBOLS);
    expect(days.get('GEV')).toEqual(readDays(feed.answerTo('/x?symbol=GEV&timeframe=1d&days=400').body));
    expect([bars, left]).toEqual([null, 50 * LIMITS.apart]);
    await wait(50 * LIMITS.apart);
    expect(prices.snapshot().days).toBe(days); // the same answer, so nobody works it out again
    expect(prices.snapshot().bars.get('XLE')).toEqual(readBars(feed.answerTo('/x?symbol=XLE&timeframe=5m&days=20').body));
  });

  it('tells everybody who listens, and nobody who has left', async () => {
    const { prices } = page(), [stays, leaves] = [vi.fn(), vi.fn()];
    prices.subscribe(stays);
    const gone = prices.subscribe(leaves);
    prices.want();
    await wait(LIMITS.apart + 300);
    gone();
    await wait(LIMITS.apart);
    expect([stays.mock.calls.length, leaves.mock.calls.length]).toEqual([3, 2]);
  });
});
