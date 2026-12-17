// api/_utils/dailyBars/reader.test.js
//
// Beta task 5.1 — the bar reader (section 3.3): any depth held, with fetch stamps, in either order; and the adapter's
// rows built by the existing mapper, which the existing adapter (buildDailyEvidence) takes on the RAW basis.

import { describe, it, expect } from 'vitest';
import { makeFakeDb } from './__fixtures__/fakeDb.js';
import { readBars, asAdapterRows } from './reader.js';
import { extendRuns } from './store.js';
import { SOURCE } from './constants.js';
import { buildDailyEvidence } from '../setupEvaluator/dailyBarsAdapter.js';
import { getPreviousSessionDate } from '../marketSchedule.js';

const FAR = Number.MAX_SAFE_INTEGER;
const bar = (i, patch = {}) => {
  const close = Number((100 + i * 0.37).toFixed(2));
  return { open: Number((close - 0.21).toFixed(2)), high: Number((close + 1.13).toFixed(2)), low: Number((close - 1.07).toFixed(2)), close, volume: 1_000_000 + i, adjustedClose: close, fetchedAt: `2026-12-17T10:15:${String(i % 60).padStart(2, '0')}.000Z`, source: SOURCE, ...patch };
};
/** The `n` sessions ending at `last`, oldest first (the real calendar). */
function sessionsEndingAt(last, n) {
  const out = [last];
  while (out.length < n) out.push(getPreviousSessionDate(out[out.length - 1]));
  return out.reverse();
}
async function seed(f, symbol, sessions, patchOf = () => ({})) {
  for (const [i, s] of sessions.entries()) {
    await extendRuns(f.db, { session: s, bars: { [symbol]: bar(i, patchOf(i, s)) }, writtenAt: '2026-12-17T10:16:00.000Z', deadlineMs: FAR, clockMs: () => 0 });
  }
}

describe('readBars: any depth held, oldest first or newest first, with fetch stamps', () => {
  it('reads across the year documents, in date order, every bar with its stamp and source', async () => {
    const f = makeFakeDb();
    const sessions = sessionsEndingAt('2027-01-06', 80);
    await seed(f, 'AAPL', sessions);
    expect(f.paths()).toEqual(['dailyBars/AAPL_2026', 'dailyBars/AAPL_2027']);
    const out = await readBars(f.db, 'AAPL');
    expect(out.years).toEqual({ 2026: 'held', 2027: 'held' });
    expect(out.bars.map((b) => b.date)).toEqual(sessions);
    expect(out.bars[0]).toEqual({ date: sessions[0], ...bar(0) });
    expect(out.bars.every((b) => b.source === SOURCE && typeof b.fetchedAt === 'string')).toBe(true);
    const newest = await readBars(f.db, 'AAPL', { newestFirst: true });
    expect(newest.bars.map((b) => b.date)).toEqual([...sessions].reverse());
  });
  it('no cap: two hundred and forty bars come back whole', async () => {
    const f = makeFakeDb();
    const sessions = sessionsEndingAt('2026-12-15', 240);
    await seed(f, 'MSFT', sessions);
    expect((await readBars(f.db, 'MSFT')).bars).toHaveLength(240);
  });
  it('a range is inclusive at both ends, and reads only the years it needs', async () => {
    const f = makeFakeDb();
    const sessions = sessionsEndingAt('2027-01-06', 30);
    await seed(f, 'AAPL', sessions);
    const before = f.state.reads;
    const out = await readBars(f.db, 'AAPL', { from: '2026-12-01', to: '2026-12-31' });
    expect(f.state.reads - before).toBe(1);
    expect(out.years).toEqual({ 2026: 'held' });
    expect(out.bars.map((b) => b.date)).toEqual(sessions.filter((s) => s >= '2026-12-01' && s <= '2026-12-31'));
  });
  it('a symbol with nothing kept reads as no bars and says which years are absent', async () => {
    const f = makeFakeDb();
    expect(await readBars(f.db, 'NONE')).toEqual({ symbol: 'NONE', from: '2026-01-02', to: null, years: { 2026: 'none', 2027: 'none' }, bars: [], differences: {}, adjustedChanges: {} });
  });
  it('a recorded later difference comes with the bars of its range; the kept bar is the first', async () => {
    const f = makeFakeDb();
    await seed(f, 'AAPL', ['2026-12-14', '2026-12-15']);
    await extendRuns(f.db, { session: '2026-12-15', bars: { AAPL: bar(1, { close: 77.77, fetchedAt: '2026-12-18T10:15:00.000Z' }) }, writtenAt: 'x', deadlineMs: FAR, clockMs: () => 0 });
    const out = await readBars(f.db, 'AAPL');
    expect(out.bars[1].close).toBe(bar(1).close);
    expect(out.differences['2026-12-15'][0].fields.close).toEqual({ kept: bar(1).close, later: 77.77 });
    expect((await readBars(f.db, 'AAPL', { to: '2026-12-14' })).differences).toEqual({});
  });
  it('refuses a bad symbol or date before any read', async () => {
    const f = makeFakeDb();
    await expect(readBars(f.db, '')).rejects.toThrow(TypeError);
    await expect(readBars(f.db, 'AAPL', { from: '2026-1-2' })).rejects.toThrow(TypeError);
    expect(f.state.reads).toBe(0);
  });
});

describe('asAdapterRows: the existing adapter takes them, on the raw basis', () => {
  it('newest first, the mapper\'s shape, the raw close as rawClose and the adjusted close beside it, stamps kept', () => {
    const bars = [{ date: '2026-12-14', ...bar(0, { close: 50.11, adjustedClose: 25.06 }) }, { date: '2026-12-15', ...bar(1) }];
    const { rows, dropped } = asAdapterRows(bars);
    expect(dropped).toBe(0);
    expect(rows.map((r) => r.date)).toEqual(['2026-12-15', '2026-12-14']);
    expect(rows[1]).toMatchObject({ rawClose: 50.11, adjustedClose: 25.06, close: 25.06, fetchedAt: bar(0).fetchedAt, source: SOURCE });
  });
  it('buildDailyEvidence accepts a window read from the store and works on the raw closes, not the adjusted (planted: the adjusted close as the basis)', async () => {
    const f = makeFakeDb();
    const sessions = sessionsEndingAt('2026-12-15', 70);
    // every adjusted close is half the raw close (a constant ratio: no split inside the window), so the two bases differ
    await seed(f, 'AAPL', sessions, (i) => ({ adjustedClose: bar(i).close / 2 }));
    const { bars } = await readBars(f.db, 'AAPL', { newestFirst: true });
    const { rows } = asAdapterRows(bars);
    const ev = buildDailyEvidence({ rows, asOf: '2026-12-15', now: new Date('2026-12-16T10:15:00Z'), minBars: 55, symbol: 'AAPL' });
    expect(ev.ok).toBe(true);
    expect(ev.bars).toHaveLength(55);
    expect(ev.bars[0]).toMatchObject({ date: '2026-12-15', close: bar(69).close, adjustedClose: bar(69).close / 2 });
    expect(ev.bars.every((b, k) => b.close === bar(69 - k).close)).toBe(true);
  });
});
