// api/_utils/dailyBars/store.test.js
//
// Beta task 5.1 — the store (rule 6: a stored bar is never overwritten without a trace; founder ruling Q-11: a raw
// difference and an adjusted-close-only change are recorded apart; a complete night is never written again). Against
// the in-memory fake; test/rules/dailyBarsStore.rules.mjs runs the same claims against the emulator.

import { describe, it, expect } from 'vitest';
import { makeFakeDb } from './__fixtures__/fakeDb.js';
import {
  readNights, readPartialNights, readDayFile, dayFileOf, rowsOfDayFile, createDayFile, rawDifference, extendRuns, recordNight,
} from './store.js';
import { SCHEMA_VERSION, SOURCE, MAX_ROWS_JSON_BYTES, WRITE_RESERVE_MS } from './constants.js';

const S = '2026-12-15';
const T1 = '2026-12-16T10:15:03.000Z';
const T2 = '2026-12-17T10:15:04.000Z';
const bar = (patch = {}) => ({ open: 50.11, high: 52.37, low: 49.83, close: 51.77, volume: 4400, adjustedClose: 51.77, fetchedAt: T1, source: SOURCE, ...patch });
const FAR = Number.MAX_SAFE_INTEGER;
const extend = (db, bars, opts = {}) => extendRuns(db, { session: S, bars, writtenAt: opts.writtenAt ?? T1, deadlineMs: opts.deadlineMs ?? FAR, clockMs: opts.clockMs ?? (() => 0), chunk: opts.chunk });

describe('the night\'s file document', () => {
  const download = { request: '/api/eod-bulk-last-day/US?date=2026-12-15&fmt=json', fetchedAt: T1, bytes: 123456, sha256: 'ab'.repeat(32) };
  // our rows' texts as the vendor wrote them (file.js keepOurRows): `51.70` and the space stay as written
  const rowTexts = ['{"code":"AAPL","date":"2026-12-15","close":51.70}', '{"code":"BRK.B", "date":"2026-12-15","close":480.13}'];
  const rows = rowTexts.map((t) => JSON.parse(t));
  it('holds our rows as fetched, the whole file\'s count, size and hash, the request without a key and the list', () => {
    const made = dayFileOf({ session: S, download, rowTexts, rowCount: 48000, list: { size: 2469, kept: 2485, version: 'abc' } });
    expect(made.ok).toBe(true);
    const rowsJson = `[${rowTexts.join(',')}]`;
    expect(made.doc).toEqual({
      schemaVersion: SCHEMA_VERSION, session: S, source: SOURCE, request: download.request, fetchedAt: T1,
      file: { rowCount: 48000, bytes: 123456, sha256: 'ab'.repeat(32) }, list: { size: 2469, kept: 2485, version: 'abc' },
      rowsKept: 2, rowsBytes: Buffer.byteLength(rowsJson), rowsJson,
    });
    expect(made.doc.rowsJson).toContain('"close":51.70}');
    expect(rowsOfDayFile(made.doc)).toEqual(rows);
  });
  it('refuses rows that would not fit one document, rather than cutting them', () => {
    const big = Array.from({ length: 6000 }, (_, i) => JSON.stringify({ code: `S${i}`, note: 'x'.repeat(150) }));
    const made = dayFileOf({ session: S, download, rowTexts: big, rowCount: 6000, list: {} });
    expect(made.ok).toBe(false);
    expect(made.reason).toBe('rows_too_large');
    expect(made.rowsBytes).toBeGreaterThan(MAX_ROWS_JSON_BYTES);
  });
  it('is created once: a second create writes nothing and answers the first', async () => {
    const f = makeFakeDb();
    const first = dayFileOf({ session: S, download, rowTexts, rowCount: 10, list: {} }).doc;
    const second = dayFileOf({ session: S, download: { ...download, fetchedAt: T2, sha256: 'cd'.repeat(32) }, rowTexts: [], rowCount: 11, list: {} }).doc;
    expect(await createDayFile(f.db, S, first)).toEqual({ created: true, doc: first });
    const again = await createDayFile(f.db, S, second);
    expect(again).toEqual({ created: false, doc: first });
    expect(f.get(`dailyBarFiles/${S}`)).toEqual(first);
    expect(f.log.filter((w) => w.path === `dailyBarFiles/${S}`)).toHaveLength(1);
    expect(await readDayFile(f.db, S)).toEqual(first);
    expect(await readDayFile(f.db, '2026-12-14')).toBe(null);
  });
  it('a stored file whose rows are not an array is refused', () => {
    expect(() => rowsOfDayFile({ rowsJson: '{"a":1}' })).toThrow(TypeError);
  });
});

describe('rawDifference: a change in the raw open, high, low, close or volume (ruling Q-11)', () => {
  it('names each raw field that changed, with both values', () => {
    expect(rawDifference(bar(), bar({ close: 51.78, volume: 4500 }))).toEqual({ close: { kept: 51.77, later: 51.78 }, volume: { kept: 4400, later: 4500 } });
  });
  it('an adjusted close, a fetch time or a source alone is no raw difference', () => {
    expect(rawDifference(bar(), bar({ adjustedClose: 25.89, fetchedAt: T2, source: 'other' }))).toBe(null);
  });
  it('null and a missing volume are the same; zero and null are not', () => {
    expect(rawDifference(bar({ volume: null }), { ...bar(), volume: undefined })).toBe(null);
    expect(rawDifference(bar({ volume: 0 }), bar({ volume: null }))).toEqual({ volume: { kept: 0, later: null } });
  });
});

describe('extendRuns: a bar is added where none is held, and never written over', () => {
  it('a new symbol-year document is created with its first bar', async () => {
    const f = makeFakeDb();
    const out = await extend(f.db, { AAPL: bar() });
    expect(out).toMatchObject({ done: true, created: 1, written: 0, unchanged: 0, differences: { raw: [], adjustedOnly: [] }, notReached: [] });
    expect(f.get('dailyBars/AAPL_2026')).toEqual({ schemaVersion: SCHEMA_VERSION, symbol: 'AAPL', year: 2026, bars: { [S]: bar() }, differences: {}, adjustedChanges: {}, createdAt: T1, updatedAt: T1 });
  });
  it('the next session is added beside the bars already held, which stay as they were', async () => {
    const f = makeFakeDb({ 'dailyBars/AAPL_2026': { schemaVersion: 1, symbol: 'AAPL', year: 2026, bars: { '2026-12-14': bar({ close: 50.03 }) }, differences: {}, adjustedChanges: {}, createdAt: T1, updatedAt: T1 } });
    const out = await extend(f.db, { AAPL: bar() }, { writtenAt: T2 });
    expect([out.created, out.written]).toEqual([0, 1]);
    const doc = f.get('dailyBars/AAPL_2026');
    expect(doc.bars).toEqual({ '2026-12-14': bar({ close: 50.03 }), [S]: bar() });
    expect([doc.createdAt, doc.updatedAt]).toEqual([T1, T2]);
  });
  it('the same bar again writes nothing (a night written twice equals once)', async () => {
    const f = makeFakeDb();
    await extend(f.db, { AAPL: bar(), MSFT: bar({ close: 400.13 }) });
    const once = f.dump();
    const writes = f.log.length;
    const out = await extend(f.db, { AAPL: bar(), MSFT: bar({ close: 400.13 }) }, { writtenAt: T2 });
    expect([out.created, out.written, out.unchanged]).toEqual([0, 0, 2]);
    expect(f.log.length).toBe(writes);
    expect(f.dump()).toEqual(once);
  });
  it('a later fetch that differs in a raw field keeps the first bar and records the difference (planted: a bar overwritten without a trace)', async () => {
    const f = makeFakeDb();
    await extend(f.db, { AAPL: bar() });
    const later = bar({ close: 51.91, adjustedClose: 51.91, fetchedAt: T2 });
    const out = await extend(f.db, { AAPL: later }, { writtenAt: T2 });
    expect(out.differences).toEqual({ raw: ['AAPL'], adjustedOnly: [] });
    const doc = f.get('dailyBars/AAPL_2026');
    expect(doc.bars[S]).toEqual(bar());
    expect(doc.differences[S]).toEqual([{ fetchedAt: T2, source: SOURCE, fields: { close: { kept: 51.77, later: 51.91 } }, adjustedClose: { kept: 51.77, later: 51.91 } }]);
    expect(doc.adjustedChanges).toEqual({});
  });
  it('the same later fetch twice is recorded once; a third fetch is added after it', async () => {
    const f = makeFakeDb();
    await extend(f.db, { AAPL: bar() });
    await extend(f.db, { AAPL: bar({ close: 51.91, fetchedAt: T2 }) });
    await extend(f.db, { AAPL: bar({ close: 51.91, fetchedAt: T2 }) });
    await extend(f.db, { AAPL: bar({ volume: 9, fetchedAt: '2026-12-18T10:15:00.000Z' }) });
    const doc = f.get('dailyBars/AAPL_2026');
    expect(doc.differences[S].map((d) => d.fetchedAt)).toEqual([T2, '2026-12-18T10:15:00.000Z']);
    expect(doc.bars[S]).toEqual(bar());
  });
  it('an adjusted close that changes alone is recorded apart, as expected (ruling Q-11)', async () => {
    const f = makeFakeDb();
    await extend(f.db, { AAPL: bar() });
    const out = await extend(f.db, { AAPL: bar({ adjustedClose: 25.89, fetchedAt: T2 }) });
    expect(out.differences).toEqual({ raw: [], adjustedOnly: ['AAPL'] });
    const doc = f.get('dailyBars/AAPL_2026');
    expect(doc.bars[S]).toEqual(bar());
    expect(doc.differences).toEqual({});
    expect(doc.adjustedChanges[S]).toEqual([{ fetchedAt: T2, source: SOURCE, kept: 51.77, later: 25.89 }]);
  });
  it('two adjusted-only changes at different fetch times are both kept, in order; the same one again once', async () => {
    const f = makeFakeDb();
    const T3 = '2026-12-18T10:15:00.000Z';
    await extend(f.db, { AAPL: bar() });
    await extend(f.db, { AAPL: bar({ adjustedClose: 25.89, fetchedAt: T2 }) });
    await extend(f.db, { AAPL: bar({ adjustedClose: 25.89, fetchedAt: T2 }) });
    await extend(f.db, { AAPL: bar({ adjustedClose: 12.94, fetchedAt: T3 }) });
    expect(f.get('dailyBars/AAPL_2026').adjustedChanges[S]).toEqual([
      { fetchedAt: T2, source: SOURCE, kept: 51.77, later: 25.89 },
      { fetchedAt: T3, source: SOURCE, kept: 51.77, later: 12.94 },
    ]);
  });
  it('a bar lands in its session\'s year', async () => {
    const f = makeFakeDb();
    await extendRuns(f.db, { session: '2027-01-04', bars: { AAPL: bar() }, writtenAt: T1, deadlineMs: FAR, clockMs: () => 0 });
    expect(f.paths()).toEqual(['dailyBars/AAPL_2027']);
    expect(f.get('dailyBars/AAPL_2027').year).toBe(2027);
  });
  it('works in chunks, and stops before a chunk when the budget is nearly spent, naming what it did not reach', async () => {
    const f = makeFakeDb();
    const bars = Object.fromEntries(['A', 'B', 'C', 'D', 'E'].map((s) => [s, bar()]));
    let t = 0;
    const clockMs = () => { t += 1000; return t; };
    const out = await extend(f.db, bars, { chunk: 2, deadlineMs: 2000 + WRITE_RESERVE_MS, clockMs });
    expect(out.done).toBe(false);
    expect(out.created).toBe(4);
    expect(out.notReached).toEqual(['E']);
    expect(f.paths()).toEqual(['dailyBars/A_2026', 'dailyBars/B_2026', 'dailyBars/C_2026', 'dailyBars/D_2026']);
  });
  it('a failed commit writes nothing of its chunk and throws', async () => {
    const f = makeFakeDb();
    f.state.failWrites = 1;
    await expect(extend(f.db, { AAPL: bar() })).rejects.toThrow(/commit failed/);
    expect(f.paths()).toEqual([]);
  });
});

describe('recordNight: a complete night is final', () => {
  const night = (status, at) => ({ status, reason: null, lastRunAt: at, completedAt: status === 'complete' ? at : null });
  it('writes the night, counts its runs, keeps its first run time', async () => {
    const f = makeFakeDb();
    expect(await recordNight(f.db, S, night('partial', T1))).toEqual({ written: true, status: 'partial' });
    expect(await recordNight(f.db, S, night('complete', T2))).toEqual({ written: true, status: 'complete' });
    expect(f.get(`dailyBarNights/${S}`)).toEqual({
      ...night('complete', T2), schemaVersion: SCHEMA_VERSION, session: S, runs: 2, firstRunAt: T1,
      // session 2, ruling 1: every run's line, earlier first
      attempts: [{ at: T1, by: 'cron', status: 'partial', reason: null }, { at: T2, by: 'cron', status: 'complete', reason: null }],
    });
  });
  it('keeps the keeper of the night\'s prices file: a later run that finishes the night does not change it; the attempts say who ran', async () => {
    const f = makeFakeDb();
    const file = { fetchedAt: T1, rowCount: 1, bytes: 1, sha256: 'x', rowsKept: 1 };
    await recordNight(f.db, S, { ...night('partial', T1), file, keptBy: 'backfill' }, 'backfill');
    await recordNight(f.db, S, { ...night('complete', T2), file, keptBy: 'cron' }, 'cron');
    expect(f.get(`dailyBarNights/${S}`)).toMatchObject({ status: 'complete', keptBy: 'backfill', attempts: [{ by: 'backfill' }, { by: 'cron' }] });
    // a night with no prices file kept yet (a failed night) takes its keeper from the run that keeps one
    await recordNight(f.db, '2026-12-14', { ...night('failed', T1), file: null, keptBy: 'cron' }, 'cron');
    await recordNight(f.db, '2026-12-14', { ...night('complete', T2), file, keptBy: 'backfill' }, 'backfill');
    expect(f.get('dailyBarNights/2026-12-14').keptBy).toBe('backfill');
  });
  it('a complete night is never written again', async () => {
    const f = makeFakeDb();
    await recordNight(f.db, S, night('complete', T1));
    const before = f.dump();
    expect(await recordNight(f.db, S, night('failed', T2))).toEqual({ written: false, status: 'complete' });
    expect(f.dump()).toEqual(before);
  });
  it('readNights answers each session\'s night, or null', async () => {
    const f = makeFakeDb();
    await recordNight(f.db, S, night('partial', T1));
    const got = await readNights(f.db, ['2026-12-14', S]);
    expect(got.get('2026-12-14')).toBe(null);
    expect(got.get(S).status).toBe('partial');
    expect((await readNights(f.db, [])).size).toBe(0);
  });
});

describe('readPartialNights: the partial nights, oldest first', () => {
  it('names only partial nights, in session order, at most the limit', async () => {
    const f = makeFakeDb({
      'dailyBarNights/2026-12-10': { status: 'partial' }, 'dailyBarNights/2026-12-08': { status: 'partial' },
      'dailyBarNights/2026-12-09': { status: 'complete' }, 'dailyBarNights/2026-12-11': { status: 'failed' },
      'dailyBarNights/2026-12-14': { status: 'partial' }, 'dailyBarFiles/2026-12-01': { status: 'partial' },
    });
    expect(await readPartialNights(f.db, 5)).toEqual(['2026-12-08', '2026-12-10', '2026-12-14']);
    expect(await readPartialNights(f.db, 2)).toEqual(['2026-12-08', '2026-12-10']);
  });
});

describe('the fake keeps Firestore\'s field mask, so a row can see a mask that leaves out what the code reads', () => {
  it('a masked read holds only the masked fields', async () => {
    const f = makeFakeDb({ 'dailyBars/AAA_2026': { symbol: 'AAA', bars: { [S]: bar(), '2026-12-14': bar() }, differences: {} } });
    const ref = f.db.collection('dailyBars').doc('AAA_2026');
    const [snap] = await f.db.getAll(ref, { fieldMask: ['symbol', `bars.${S}`] });
    expect(snap.data()).toEqual({ symbol: 'AAA', bars: { [S]: bar() } });
    const inTx = await f.db.runTransaction(async (tx) => (await tx.getAll(ref, { fieldMask: [`differences.${S}`] }))[0].data());
    expect(inTx).toEqual({});
  });
});
