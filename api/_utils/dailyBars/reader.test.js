// api/_utils/dailyBars/reader.test.js
//
// Beta task 5.1 — the bar reader (section 3.3): one symbol's bars to any depth held, with fetch stamps, in either
// order; one night's bars for the whole list; and the adapter's rows built by the existing mapper, every price on the
// RAW basis, which the existing adapter (buildDailyEvidence) takes, with no split check it cannot earn.

import { describe, it, expect } from 'vitest';
import { makeFakeDb } from './__fixtures__/fakeDb.js';
import { readBars, readNightBars, asAdapterRows, LIST_CHANGED } from './reader.js';
import { extendRuns, dayFileOf } from './store.js';
import { asDownload } from './__fixtures__/bulkFile.js';
import { runDailyBars } from './run.js';
import { KEPT_SYMBOLS, LIST_VERSION, listRecord } from './list.js';
import { bulkFile, fakeFetch, rowFor } from './__fixtures__/bulkFile.js';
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
    expect(await readBars(f.db, 'NONE')).toEqual({ symbol: 'NONE', from: '2026-01-02', to: null, years: { 2026: 'none', 2027: 'none' }, bars: [], differences: {}, adjustedChanges: {}, splits: {}, splitDifferences: {} });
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

describe('readNightBars: one night, the whole list, from the night\'s stored file', () => {
  it('every kept symbol\'s bar of the night, the same bars the runs hold, with what lacked one', async () => {
    const f = makeFakeDb(Object.fromEntries(['2026-12-09', '2026-12-10', '2026-12-11', '2026-12-14'].map((d) => [`dailyBarNights/${d}`, { status: 'complete' }])));
    await runDailyBars({ db: f.db, apiKey: 'k', now: () => new Date('2026-12-16T10:15:00Z'), handlerStartMs: 0, clockMs: () => 0, fetchImpl: fakeFetch({ '2026-12-15': bulkFile('2026-12-15', { omit: ['AAPL'] }) }).impl });
    const night = await readNightBars(f.db, '2026-12-15');
    expect(night).toMatchObject({ session: '2026-12-15', held: true, lacked: { AAPL: 'not_in_file' }, listChanged: null });
    // the night's stamps, the request without a key, and the list it was kept under
    expect(night).toMatchObject({ fetchedAt: '2026-12-16T10:15:00.000Z', request: '/api/eod-bulk-last-day/US?date=2026-12-15&fmt=json', list: listRecord() });
    expect(night.file).toMatchObject({ rowCount: expect.any(Number), bytes: expect.any(Number), sha256: expect.stringMatching(/^[0-9a-f]{64}$/) });
    expect(Object.keys(night.bars)).toHaveLength(KEPT_SYMBOLS.length - 1);
    expect(night.bars.MSFT).toEqual(f.get('dailyBars/MSFT_2026').bars['2026-12-15']);
    expect(night.bars.MSFT.close).toBe(rowFor('MSFT', '2026-12-15').close);
    expect(night.file).toEqual(f.get('dailyBarFiles/2026-12-15').file);
  });
  it('a night with no stored file is said, never filled', async () => {
    const f = makeFakeDb();
    expect(await readNightBars(f.db, '2026-12-15')).toEqual({ session: '2026-12-15', held: false, fetchedAt: null, request: null, file: null, list: null, listChanged: null, bars: {}, lacked: {} });
    await expect(readNightBars(f.db, '15 Dec')).rejects.toThrow(TypeError);
  });
});

describe('asAdapterRows: the existing adapter takes them, every price on the raw basis', () => {
  // a bar whose adjusted close differs from its raw close (as a later, re-adjusted fetch would give)
  const bars = [{ date: '2026-12-14', ...bar(0, { close: 50.11, adjustedClose: 25.06 }) }, { date: '2026-12-15', ...bar(1) }];
  it('newest first, the mapper\'s shape, close and rawClose both the RAW close, no adjusted close by default, stamps kept (planted: the adjusted close as the basis)', () => {
    const { rows, dropped } = asAdapterRows(bars);
    expect(dropped).toBe(0);
    expect(rows.map((r) => r.date)).toEqual(['2026-12-15', '2026-12-14']);
    expect(rows[1]).toMatchObject({ close: 50.11, rawClose: 50.11, fetchedAt: bar(0).fetchedAt, source: SOURCE });
    expect(Object.hasOwn(rows[1], 'adjustedClose')).toBe(false);
  });
  it('with { adjustedClose: true } the vendor\'s adjusted close rides beside the raw prices; close stays raw', () => {
    const { rows } = asAdapterRows(bars, { adjustedClose: true });
    expect(rows[1]).toMatchObject({ close: 50.11, rawClose: 50.11, adjustedClose: 25.06 });
  });
  it('buildDailyEvidence accepts a window read from the store, on the raw closes, and says its split check is not available', async () => {
    const f = makeFakeDb();
    const sessions = sessionsEndingAt('2026-12-15', 70);
    await seed(f, 'AAPL', sessions, (i) => ({ adjustedClose: bar(i).close / 2 }));
    const { bars: kept } = await readBars(f.db, 'AAPL', { newestFirst: true });
    const { rows } = asAdapterRows(kept);
    const ev = buildDailyEvidence({ rows, asOf: '2026-12-15', now: new Date('2026-12-16T10:15:00Z'), minBars: 55, symbol: 'AAPL' });
    expect(ev.ok).toBe(true);
    expect(ev.bars).toHaveLength(55);
    expect(ev.bars.every((b, k) => b.close === bar(69 - k).close)).toBe(true);
    expect(ev.checks).toMatchObject({ splitCheck: 'not_available', splitCheckReason: 'adjustment_metadata_absent' });
  });
  it('a split in nightly-kept bars is never passed as checked (planted: the adjusted close handed over by default)', async () => {
    // nightly-kept bars: each adjusted close equals its raw close, so a 2-for-1 split on 8 Dec looks like a 50% fall
    const f = makeFakeDb();
    const sessions = sessionsEndingAt('2026-12-15', 60);
    const split = sessions.indexOf('2026-12-08');
    await seed(f, 'SPLT', sessions, (i) => {
      const c = Number((i >= split ? 50 + i * 0.03 : 100 + i * 0.06).toFixed(2));
      return { open: c, high: Number((c + 0.5).toFixed(2)), low: Number((c - 0.5).toFixed(2)), close: c, adjustedClose: c };
    });
    const { bars: kept } = await readBars(f.db, 'SPLT', { newestFirst: true });
    const ev = buildDailyEvidence({ rows: asAdapterRows(kept).rows, asOf: '2026-12-15', now: new Date('2026-12-16T10:15:00Z'), minBars: 55, symbol: 'SPLT' });
    expect(ev.checks?.splitCheck).not.toBe('heuristic_ok');
    expect(ev.checks?.splitCheck).toBe('not_available');
  });
});

describe('readNightBars: a night kept under another list says so, never guesses a reason', () => {
  it('a symbol with no row is lacked as list_changed, a stale row still as stale_date, and both versions are named', async () => {
    const f = makeFakeDb();
    const rows = bulkFile('2026-12-15', { omit: ['AAPL'] }).map((r) => (r.code === 'MSFT' ? { ...r, date: '2026-12-14' } : r));
    const doc = dayFileOf({ session: '2026-12-15', download: { ...asDownload(rows), bytes: 1, sha256: 'ab'.repeat(32), fetchedAt: '2026-12-16T10:15:00.000Z', request: '/r' }, rowTexts: JSON.parse(JSON.stringify(rows)).map((r) => JSON.stringify(r)), rowCount: rows.length, list: { ...listRecord(), version: 'older0000000' } });
    expect(doc.ok).toBe(true);
    await f.db.collection('dailyBarFiles').doc('2026-12-15').create(doc.doc);
    const night = await readNightBars(f.db, '2026-12-15');
    expect(night.listChanged).toEqual({ stored: 'older0000000', today: LIST_VERSION });
    expect(night.lacked).toEqual({ AAPL: LIST_CHANGED, MSFT: 'stale_date' });
    expect(LIST_CHANGED).toBe('list_changed');
  });
});

describe('readBars: the differences and adjusted-only changes come back, in range', () => {
  it('a later fetch that changes only the adjusted close is read back, and a range that ends before it leaves it out', async () => {
    const f = makeFakeDb();
    const sessions = ['2026-12-14', '2026-12-15'];
    await seed(f, 'AAPL', sessions);
    await extendRuns(f.db, { session: '2026-12-15', bars: { AAPL: bar(1, { adjustedClose: 50.19, fetchedAt: '2026-12-18T10:15:00.000Z' }) }, writtenAt: '2026-12-18T10:16:00.000Z', deadlineMs: FAR, clockMs: () => 0 });
    await extendRuns(f.db, { session: '2026-12-14', bars: { AAPL: bar(0, { close: 99.91, fetchedAt: '2026-12-18T10:15:00.000Z' }) }, writtenAt: '2026-12-18T10:16:00.000Z', deadlineMs: FAR, clockMs: () => 0 });
    const all = await readBars(f.db, 'AAPL');
    expect(all.adjustedChanges).toEqual({ '2026-12-15': [{ fetchedAt: '2026-12-18T10:15:00.000Z', source: SOURCE, kept: bar(1).close, later: 50.19 }] });
    expect(Object.keys(all.differences)).toEqual(['2026-12-14']);
    const early = await readBars(f.db, 'AAPL', { to: '2026-12-14' });
    expect(early.adjustedChanges).toEqual({});
    expect(Object.keys(early.differences)).toEqual(['2026-12-14']);
    const late = await readBars(f.db, 'AAPL', { from: '2026-12-15' });
    expect(late.differences).toEqual({});
    expect(Object.keys(late.adjustedChanges)).toEqual(['2026-12-15']);
  });
});
