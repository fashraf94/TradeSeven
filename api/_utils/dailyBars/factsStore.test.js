// api/_utils/dailyBars/factsStore.test.js
//
// Beta task 5.1, session 2 — the stores and readers session 2 adds, on the in-memory store (the emulator rows in
// test/rules/dailyBarsStore.rules.mjs check the same on the real SDK): several nights in one call against night by
// night, the exact splits kept once, the splits files, the facts documents frozen, the night's count and ratio scan
// added once; the readers (splits, the adapter's rows with real split facts, a night's facts from the store); one
// stock's splits list as a download; and the nightly run's facts phase. Real calendar, real adapter, never mocked.

import { describe, it, expect, vi, afterEach } from 'vitest';
import { makeFakeDb } from './__fixtures__/fakeDb.js';
import { bulkFile, fakeFetch } from './__fixtures__/bulkFile.js';
import {
  extendRuns, extendRunsMany, recordNight, recordSplits, createSplitFile, createDayFile, readSplitFile, splitFileOf, splitFileIdOf, readSplitAnswers,
  readFileTimes, createFactsDocs, readFactsDoc, recordNightFacts, recordRatioScan,
} from './store.js';
import { readBars, readSplits, asAdapterRows } from './reader.js';
import { readHistories, factsReadiness, computeNightFacts, storeNightFacts, readNightAnswers, LONGEST_WINDOW } from './factsRun.js';
import { readFacts, readNightFacts, factsOfStore, readAdapterRows } from './factsReader.js';
import { sessionsBack, historyOf, symbolFactsOf } from './facts.js';
import { downloadSymbolSplits, symbolSplitsRequestOf } from './fetch.js';
import { runDailyBars } from './run.js';
import { buildDailyEvidence } from '../setupEvaluator/dailyBarsAdapter.js';
import { getSessionForDate } from '../marketSchedule.js';
import { SOURCE, FACT_WINDOWS } from './constants.js';

afterEach(() => { vi.restoreAllMocks(); });

const T1 = '2026-12-16T10:15:03.000Z';
const T2 = '2026-12-17T10:15:04.000Z';
const FAR = Number.MAX_SAFE_INTEGER;
const bar = (patch = {}) => ({ open: 50.11, high: 52.37, low: 49.83, close: 51.77, volume: 4400, adjustedClose: 51.77, fetchedAt: T1, source: SOURCE, ...patch });
const sortKeys = (v) => (Array.isArray(v) ? v.map(sortKeys) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys(v[k])])) : v);

describe('extendRunsMany: several nights of one year at once, under extendRuns\' own rules', () => {
  /** A store holding: B with 14 Dec equal; C with 14 Dec differing; D with 15 Dec, adjusted close differing later. */
  const start = () => ({
    'dailyBars/B_2026': { schemaVersion: 1, symbol: 'B', year: 2026, bars: { '2026-12-14': bar() }, differences: {}, adjustedChanges: {}, createdAt: T1, updatedAt: T1 },
    'dailyBars/C_2026': { schemaVersion: 1, symbol: 'C', year: 2026, bars: { '2026-12-14': bar({ close: 49.31 }) }, differences: {}, adjustedChanges: {}, createdAt: T1, updatedAt: T1 },
    'dailyBars/D_2026': { schemaVersion: 1, symbol: 'D', year: 2026, bars: { '2026-12-15': bar() }, differences: {}, adjustedChanges: {}, createdAt: T1, updatedAt: T1 },
  });
  const later = { fetchedAt: T2 };
  const nights = [
    { session: '2026-12-14', bars: { A: bar(later), B: bar(), C: bar(later) } },
    { session: '2026-12-15', bars: { A: bar({ ...later, close: 52.01 }), B: bar({ ...later, close: 52.2 }), D: bar({ ...later, adjustedClose: 25.88 }) } },
    { session: '2026-12-16', bars: { A: bar({ ...later, close: 52.4 }), C: bar({ ...later, close: 49.9 }), D: bar({ ...later, close: 53 }) } },
  ];
  it('the store after one call equals the store after one call a night; the per-night results are the same', async () => {
    const seq = makeFakeDb(start());
    const per = [];
    for (const n of nights) per.push(await extendRuns(seq.db, { session: n.session, bars: n.bars, writtenAt: T2, deadlineMs: FAR, clockMs: () => 0 }));
    const many = makeFakeDb(start());
    const out = await extendRunsMany(many.db, { nights, writtenAt: T2, deadlineMs: FAR, clockMs: () => 0 });
    expect(sortKeys(many.dump())).toEqual(sortKeys(seq.dump()));
    nights.forEach((n, i) => {
      const { done, notReached, ...one } = per[i];
      expect(out.nights.get(n.session), n.session).toEqual(one);
    });
    expect(out.nights.get('2026-12-14').differences).toEqual({ raw: ['C'], adjustedOnly: [] });
    expect(out.nights.get('2026-12-15').differences).toEqual({ raw: [], adjustedOnly: ['D'] });
    // and with fewer writes: one create or at most one update a document
    expect(many.log.map((w) => [w.kind, w.path])).toEqual([['create', 'dailyBars/A_2026'], ['update', 'dailyBars/B_2026'], ['update', 'dailyBars/C_2026'], ['update', 'dailyBars/D_2026']]);
    expect(seq.log.length).toBeGreaterThan(many.log.length);
  });
  it('the nights of one call share one year, and a session is given once', async () => {
    const f = makeFakeDb();
    await expect(extendRunsMany(f.db, { nights: [{ session: '2026-12-31', bars: {} }, { session: '2027-01-04', bars: {} }], writtenAt: T2, deadlineMs: FAR })).rejects.toThrow(/one year/);
    await expect(extendRunsMany(f.db, { nights: [{ session: '2026-12-31', bars: {} }, { session: '2026-12-31', bars: {} }], writtenAt: T2, deadlineMs: FAR })).rejects.toThrow(/twice/);
  });
});

describe('recordSplits: an exact split kept once on its stock\'s document; never overwritten', () => {
  const split = (patch = {}) => ({ symbol: 'AGL', date: '2026-01-07', ratio: 0.04, split: '1.000000/25.000000', source: 'eodhd/splits', fileId: 'symbol_AGL', fetchedAt: T1, ...patch });
  it('kept where none is; the same again is already kept; a different later one is appended to splitDifferences, once per source and fetch time', async () => {
    const f = makeFakeDb({ 'dailyBars/AGL_2026': { symbol: 'AGL', year: 2026, bars: { '2026-01-06': bar() } } });
    expect(await recordSplits(f.db, { splits: [split()], writtenAt: T1 })).toEqual({ kept: 1, already: 0, differences: [] });
    expect(await recordSplits(f.db, { splits: [split({ fetchedAt: T2 })], writtenAt: T2 })).toEqual({ kept: 0, already: 1, differences: [] });
    const other = split({ ratio: 0.05, split: '1/20', fetchedAt: T2, source: 'eodhd/eod-bulk-last-day/US?type=splits' });
    expect(await recordSplits(f.db, { splits: [other], writtenAt: T2 })).toEqual({ kept: 0, already: 0, differences: [{ symbol: 'AGL', date: '2026-01-07' }] });
    await recordSplits(f.db, { splits: [other], writtenAt: T2 });
    const doc = f.get('dailyBars/AGL_2026');
    expect(doc.splits['2026-01-07']).toEqual({ ratio: 0.04, split: '1.000000/25.000000', source: 'eodhd/splits', fileId: 'symbol_AGL', fetchedAt: T1 });
    expect(doc.splitDifferences['2026-01-07']).toEqual([{ ratio: 0.05, split: '1/20', source: other.source, fileId: 'symbol_AGL', fetchedAt: T2, kept: { ratio: 0.04, split: '1.000000/25.000000' } }]);
    expect(doc.bars).toEqual({ '2026-01-06': bar() }); // the bars are untouched
  });
  it('a second different split at a date with one difference held is appended after it, in a call of its own (the read reaches the differences held)', async () => {
    const f = makeFakeDb();
    await recordSplits(f.db, { splits: [split()], writtenAt: T1 });
    const second = split({ ratio: 0.05, split: '1/20', fetchedAt: T2 });
    const third = split({ ratio: 0.1, split: '1/10', fetchedAt: '2026-12-18T10:15:05.000Z' });
    await recordSplits(f.db, { splits: [second], writtenAt: T2 });
    expect(await recordSplits(f.db, { splits: [third], writtenAt: T2 })).toEqual({ kept: 0, already: 0, differences: [{ symbol: 'AGL', date: '2026-01-07' }] });
    expect(f.get('dailyBars/AGL_2026').splitDifferences['2026-01-07'].map((d) => d.split)).toEqual(['1/20', '1/10']);
    expect(f.get('dailyBars/AGL_2026').splits['2026-01-07'].split).toBe('1.000000/25.000000');
  });
  it('the same date twice in one call: the first is kept, the second is a difference; a stock with no document gets one with no bars', async () => {
    const f = makeFakeDb();
    const out = await recordSplits(f.db, { splits: [split(), split({ ratio: 0.1, split: '1/10', fetchedAt: T2 })], writtenAt: T1 });
    expect(out).toEqual({ kept: 1, already: 0, differences: [{ symbol: 'AGL', date: '2026-01-07' }] });
    const doc = f.get('dailyBars/AGL_2026');
    expect(doc).toMatchObject({ symbol: 'AGL', year: 2026, bars: {}, splits: { '2026-01-07': { ratio: 0.04 } } });
    expect(doc.splitDifferences['2026-01-07']).toHaveLength(1);
    // the bars of the night that follows land beside it (one update, never a second create)
    await extendRuns(f.db, { session: '2026-01-07', bars: { AGL: bar() }, writtenAt: T2, deadlineMs: FAR, clockMs: () => 0 });
    expect(Object.keys(f.get('dailyBars/AGL_2026').bars)).toEqual(['2026-01-07']);
  });
  it('the readers give them back: readBars beside the bars, readSplits alone (its read masked to the splits)', async () => {
    const f = makeFakeDb();
    await recordSplits(f.db, { splits: [split(), split({ symbol: 'AGL', date: '2027-02-01', ratio: 2, split: '2/1' })], writtenAt: T1 });
    expect((await readBars(f.db, 'AGL', { to: '2026-12-31' })).splits).toEqual({ '2026-01-07': { date: '2026-01-07', ...split(), symbol: undefined } });
    const s = await readSplits(f.db, 'AGL');
    expect(Object.keys(s.splits)).toEqual(['2026-01-07', '2027-02-01']);
    expect(s.splits['2027-02-01']).toMatchObject({ ratio: 2 });
    expect((await readSplits(f.db, 'AGL', { from: '2026-02-01', to: '2026-12-31' })).splits).toEqual({});
  });
});

describe('the splits files and the held-file reads', () => {
  it('a splits file is created once, keeps our rows as fetched with the file\'s count, size and hash; its id names a night or a stock\'s range', async () => {
    const download = { request: '/api/splits/AGL.US?from=2026-01-02&to=2026-12-16&fmt=json', fetchedAt: T1, bytes: 60, sha256: 'ab'.repeat(32) };
    const read = { splits: [{ symbol: 'AGL', date: '2026-01-07', ratio: 0.04, split: '1/25', source: 'x' }], rejects: [{ symbol: 'AGL', date: '2026-05-01', split: 'bad', reason: 'malformed_split' }], noops: [] };
    const made = splitFileOf({ kind: 'symbol', symbol: 'AGL', from: '2026-01-02', to: '2026-12-16', source: 'eodhd/splits', download, rowTexts: ['{"date":"2026-01-07","split":"1/25"}', '{"date":"2026-05-01","split":"bad"}'], rowCount: 2, list: { version: 'v' }, read });
    expect(made.ok).toBe(true);
    expect(made.doc).toMatchObject({ kind: 'symbol', symbol: 'AGL', file: { rowCount: 2, bytes: 60, sha256: 'ab'.repeat(32) }, rowsKept: 2, rowsJson: '[{"date":"2026-01-07","split":"1/25"},{"date":"2026-05-01","split":"bad"}]', splits: [{ symbol: 'AGL', date: '2026-01-07', ratio: 0.04, split: '1/25' }], rejected: [{ symbol: 'AGL', date: '2026-05-01', split: 'bad', reason: 'malformed_split' }] });
    expect(made.doc.request).not.toMatch(/api_token/);
    const id = splitFileIdOf({ symbol: 'AGL', from: '2026-01-02', to: '2026-12-16' });
    expect(id).toBe('symbol_AGL_2026-01-02_2026-12-16');
    expect(splitFileIdOf({ session: '2026-12-16' })).toBe('2026-12-16');
    const f = makeFakeDb();
    expect(await createSplitFile(f.db, id, made.doc)).toEqual({ created: true, doc: made.doc });
    expect((await createSplitFile(f.db, id, { ...made.doc, fetchedAt: T2 })).created).toBe(false);
    expect(await readSplitFile(f.db, id)).toEqual(made.doc);
    expect(await readSplitFile(f.db, 'nothing')).toBe(null);
  });
  it('the facts read a night\'s file by its rejected symbols; the backfill reads which files are held and when they were fetched', async () => {
    const f = makeFakeDb({
      'dailySplitFiles/2026-12-15': { fetchedAt: T1, rejected: [{ symbol: 'X' }], splits: [{ symbol: 'Y', date: '2026-12-15', ratio: 2, split: '2/1' }], rowsJson: '[]' },
      'dailyBarFiles/2026-12-15': { fetchedAt: T2, rowsJson: '[]' },
    });
    // and the splits it states, by symbol and date (one not kept on its stock is indicated, never "none": facts.js)
    expect([...(await readSplitAnswers(f.db, ['2026-12-14', '2026-12-15']))]).toEqual([['2026-12-15', { held: true, by: 'file', rejected: ['X'], splits: [{ symbol: 'Y', date: '2026-12-15' }] }]]);
    expect([...(await readFileTimes(f.db, 'prices', ['2026-12-14', '2026-12-15']))]).toEqual([['2026-12-15', T2]]);
    expect([...(await readFileTimes(f.db, 'splits', ['2026-12-15']))]).toEqual([['2026-12-15', T1]]);
    await expect(readFileTimes(f.db, 'dailyBars', ['2026-12-15'])).rejects.toThrow(/no file kind/);
  });
});

describe('the night\'s facts and ratio scan, added once', () => {
  const ratioNight = (patch = {}) => ({ status: 'complete', splits: { held: false, by: 'ratio_check' }, ...patch });
  it('the facts documents are created once, frozen as computed; a second store counts the first as kept', async () => {
    const f = makeFakeDb();
    const doc = { session: '2026-12-15', symbol: 'AAPL', complete: true, computedAt: T1 };
    expect(await createFactsDocs(f.db, [doc, { ...doc, symbol: 'MSFT' }, { ...doc, symbol: 'XLK' }], { chunk: 2 })).toEqual({ created: 3, kept: 0 });
    expect(await createFactsDocs(f.db, [{ ...doc, computedAt: T2, complete: false }])).toEqual({ created: 0, kept: 1 });
    expect(await readFactsDoc(f.db, '2026-12-15', 'AAPL')).toEqual(doc);
    expect(await readFacts(f.db, '2026-12-15', 'NVDA')).toBe(null);
  });
  it('a create that fails for any reason but "already exists" throws: never counted as kept (facts, a splits file, a prices file)', async () => {
    const f = makeFakeDb();
    const doc = { session: '2026-12-15', symbol: 'AAPL', complete: true, computedAt: T1 };
    f.state.failCreates = 1;
    await expect(createFactsDocs(f.db, [doc])).rejects.toMatchObject({ code: 14 });
    expect(f.has('dailyRiskFacts/2026-12-15_AAPL')).toBe(false);
    f.state.failCreates = 1;
    await expect(createSplitFile(f.db, '2026-12-15', { rowsJson: '[]' })).rejects.toMatchObject({ code: 14 });
    f.state.failCreates = 1;
    await expect(createDayFile(f.db, '2026-12-15', { rowsJson: '[]' })).rejects.toMatchObject({ code: 14 });
    expect(f.log).toEqual([]);
  });
  it('the count goes on a complete night only, once', async () => {
    const f = makeFakeDb({ 'dailyBarNights/2026-12-14': { status: 'partial' }, 'dailyBarNights/2026-12-15': ratioNight() });
    expect(await recordNightFacts(f.db, '2026-12-13', { status: 'complete' })).toEqual({ written: false, reason: 'night_not_complete' });
    expect(await recordNightFacts(f.db, '2026-12-14', { status: 'complete' })).toEqual({ written: false, reason: 'night_not_complete' });
    expect(await recordNightFacts(f.db, '2026-12-15', { status: 'complete', n: 1 })).toEqual({ written: true });
    expect(await recordNightFacts(f.db, '2026-12-15', { status: 'complete', n: 2 })).toEqual({ written: false, reason: 'facts_already_counted' });
    expect(f.get('dailyBarNights/2026-12-15').facts).toEqual({ status: 'complete', n: 1 });
    expect(await readNightFacts(f.db, '2026-12-15')).toEqual({ status: 'complete', n: 1 });
    expect(await readNightFacts(f.db, '2026-12-14')).toBe(null);
  });
  it('the ratio scan goes once on a complete night kept with no splits file; never on a file night; never replaced', async () => {
    const f = makeFakeDb({
      'dailyBarNights/2026-12-14': ratioNight({ status: 'partial' }),
      'dailyBarNights/2026-12-15': ratioNight(),
      'dailyBarNights/2026-12-16': { status: 'complete', splits: { held: true, by: 'file' } },
    });
    const scan = { at: T1, indicated: ['AGL'], unknown: ['ZZZ'] };
    expect(await recordRatioScan(f.db, '2026-12-14', scan)).toEqual({ written: false, reason: 'not_a_ratio_check_night' });
    expect(await recordRatioScan(f.db, '2026-12-16', scan)).toEqual({ written: false, reason: 'not_a_ratio_check_night' });
    expect(await recordRatioScan(f.db, '2026-12-15', scan)).toEqual({ written: true });
    expect(await recordRatioScan(f.db, '2026-12-15', { ...scan, indicated: [] })).toEqual({ written: false, reason: 'already_scanned' });
    expect(f.get('dailyBarNights/2026-12-15').splits).toEqual({ held: false, by: 'ratio_check', scan });
  });
  it('a night\'s splits file, held, answers for it whatever its night says (the backfill may fetch it after the night)', async () => {
    const f = makeFakeDb({
      'dailyBarNights/2026-12-15': ratioNight({ splits: { held: false, by: 'ratio_check', scan: { indicated: ['A'], unknown: [] } } }),
      'dailySplitFiles/2026-12-15': { rejected: [] },
      'dailySplitFiles/2026-12-16': { rejected: [{ symbol: 'B' }] },
    });
    const nights = await readNightAnswers(f.db, ['2026-12-14', '2026-12-15', '2026-12-16']);
    expect(nights.get('2026-12-14')).toBe(null);
    expect(nights.get('2026-12-15')).toMatchObject({ status: 'complete', splits: { held: true, by: 'file', rejected: [] } });
    expect(nights.get('2026-12-16')).toEqual({ splits: { held: true, by: 'file', rejected: ['B'], splits: [] } });
  });
});

describe('one stock\'s splits list, downloaded (the backfill\'s, for a flagged stock only)', () => {
  it('asks for the stock\'s vendor code and the range; the key is in the address only; the stored request never holds it', async () => {
    const fetch = fakeFetch({ 'symbolSplits:BRK-B.US': [{ date: '2026-03-02', split: '2/1' }] });
    const out = await downloadSymbolSplits({ symbol: 'BRK-B', from: '2026-01-02', to: '2026-12-16', apiKey: 'k/+=', fetchImpl: fetch.impl, now: () => new Date(T1) });
    expect(fetch.calls[0].url).toBe('https://eodhd.com/api/splits/BRK-B.US?from=2026-01-02&to=2026-12-16&api_token=k%2F%2B%3D&fmt=json');
    expect(out).toMatchObject({ payload: [{ date: '2026-03-02', split: '2/1' }], request: symbolSplitsRequestOf('BRK-B', '2026-01-02', '2026-12-16'), fetchedAt: T1 });
    expect(out.request).toBe('/api/splits/BRK-B.US?from=2026-01-02&to=2026-12-16&fmt=json');
  });
  it('refuses a symbol not of our spelling, a bad date or no key before any request; a failure says what failed', async () => {
    const fetch = fakeFetch({});
    for (const args of [{ symbol: 'brk.b' }, { symbol: 'AGL', from: '2026-1-2' }, { symbol: 'AGL', apiKey: '' }]) {
      await expect(downloadSymbolSplits({ from: '2026-01-02', to: '2026-12-16', apiKey: 'k', fetchImpl: fetch.impl, ...args })).rejects.toThrow(TypeError);
    }
    expect(fetch.calls).toEqual([]);
    await expect(downloadSymbolSplits({ symbol: 'NOPE', from: '2026-01-02', to: '2026-12-16', apiKey: 'k', fetchImpl: fetch.impl })).rejects.toMatchObject({ reason: 'http_status', status: 404 });
  });
});

// ── A store with a long history, kept night by night with each night's splits file (the nightly run's shape) ─────
const NIGHT = '2026-12-16';
const HIST = sessionsBack(NIGHT, 130).reverse();
const morningAfter = (d) => new Date(getSessionForDate(d).closeMs + 13 * 3600_000).toISOString();
const histBar = (d, i, k = 1) => ({ open: (20 + i * 0.11) * k, high: (20.9 + i * 0.11) * k, low: (19.4 + i * 0.11) * k, close: (20.3 + i * 0.11) * k, volume: 300_000 + i, adjustedClose: (20.3 + i * 0.11) * k, fetchedAt: morningAfter(d), source: SOURCE });
function longStore({ splitAt = null, ratio = 0.5, nightsPatch = {} } = {}) {
  const docs = {};
  for (const sym of ['AAPL', 'MSFT', 'XLK', 'AGL']) {
    const bars = {};
    HIST.forEach((d, i) => {
      // AGL: a 1-for-2 reverse split at splitAt: before it the raw prices are half
      const k = sym === 'AGL' && splitAt && d < splitAt ? ratio : sym === 'MSFT' ? 3 : 1;
      bars[d] = histBar(d, i, k);
    });
    docs[`dailyBars/${sym}_2026`] = { symbol: sym, year: 2026, bars };
  }
  for (const d of HIST) {
    docs[`dailyBarNights/${d}`] = { status: 'complete', session: d, keptBy: 'cron', splits: { held: true, by: 'file', rejected: [] }, ...(nightsPatch[d] ?? {}) };
    docs[`dailySplitFiles/${d}`] = { rejected: [] };
  }
  return docs;
}

describe('a night\'s facts from the store (factsRun.js, factsReader.js)', () => {
  it('waiting while a night of the window is not complete, naming it', async () => {
    const f = makeFakeDb(longStore({ nightsPatch: { [HIST[100]]: { status: 'partial' } } }));
    const ready = await factsReadiness(f.db, NIGHT);
    expect(ready.sessions).toHaveLength(LONGEST_WINDOW);
    expect(ready.notComplete).toEqual([HIST[100]]);
    expect(ready.waiting).toEqual([HIST[100]]);
  });
  it('waiting while a night of the window kept with no splits file has no ratio scan, naming it; the window\'s oldest night needs none', async () => {
    const ratio = { status: 'complete', splits: { held: false, by: 'ratio_check' } };
    const docs = longStore({ nightsPatch: { [HIST[100]]: ratio, [HIST[8]]: ratio } });
    delete docs[`dailySplitFiles/${HIST[100]}`];
    delete docs[`dailySplitFiles/${HIST[8]}`];
    const f = makeFakeDb(docs);
    const ready = await factsReadiness(f.db, NIGHT);
    expect(ready.sessions[ready.sessions.length - 1]).toBe(HIST[8]); // the window's oldest
    expect(ready.notComplete).toEqual([]);
    expect(ready.unscanned).toEqual([HIST[100]]);
    expect(ready.waiting).toEqual([HIST[100]]);
    await recordRatioScan(f.db, HIST[100], { at: T1, indicated: [], unknown: [] });
    expect((await factsReadiness(f.db, NIGHT)).waiting).toEqual([]);
  });
  it('computed by the pure functions from what the store holds, stored once, the night\'s count added once; a stock computed alone agrees', async () => {
    const f = makeFakeDb(longStore());
    const ready = await factsReadiness(f.db, NIGHT);
    expect(ready.notComplete).toEqual([]);
    const computed = await computeNightFacts(f.db, NIGHT, { nights: ready.nights, stocks: ['AAPL', 'MSFT', 'AGL'] });
    expect(computed.done).toBe(true);
    const aapl = computed.results.find((r) => r.symbol === 'AAPL');
    expect(Object.values(aapl.facts).every((x) => x.ok)).toBe(true);
    expect(aapl.facts.swingRank).toMatchObject({ ok: true, of: 3 });
    expect(aapl.facts.sectorFund).toMatchObject({ ok: true, fund: 'XLK' });
    // the same history through the pure function gives the same facts (the rank aside: it needs the whole list)
    const h = (await readHistories(f.db, ['AAPL'], ready.sessions)).get('AAPL');
    const alone = symbolFactsOf({ symbol: 'AAPL', session: NIGHT, history: h, nights: ready.nights, fundHistory: (await readHistories(f.db, ['XLK'], ready.sessions)).get('XLK') });
    expect({ ...alone.facts, swingRank: null }).toEqual({ ...aapl.facts, swingRank: null });
    expect(alone.facts.swingRank).toEqual({ ok: false, reason: 'not_ranked_yet' });
    expect((await factsOfStore(f.db, 'AAPL', NIGHT)).facts).toEqual(alone.facts);
    const stored = await storeNightFacts(f.db, NIGHT, { results: computed.results, count: computed.count, computedAt: T2, reconstruction: false });
    expect(stored).toMatchObject({ created: 19, kept: 0, night: { written: true } });
    expect(await readFacts(f.db, NIGHT, 'AAPL')).toMatchObject({ session: NIGHT, symbol: 'AAPL', complete: true, reconstruction: false, computedAt: T2, windows: FACT_WINDOWS });
    expect(await readNightFacts(f.db, NIGHT)).toMatchObject({ status: 'complete', reconstruction: false, count: computed.count, docs: { created: 19, kept: 0 } });
    const again = await storeNightFacts(f.db, NIGHT, { results: computed.results, count: computed.count, computedAt: '2026-12-18T00:00:00.000Z', reconstruction: true });
    expect(again).toMatchObject({ created: 0, kept: 19, night: { written: false, reason: 'facts_already_counted' } });
    expect((await readFacts(f.db, NIGHT, 'AAPL')).computedAt).toBe(T2);
  });
  it('the backfill\'s cache: the same facts, each yearly document read once for several nights', async () => {
    const f = makeFakeDb(longStore());
    const nightsOf = async (d) => (await factsReadiness(f.db, d)).nights;
    const two = [HIST[128], NIGHT];
    const plain = [];
    let reads = f.state.reads;
    for (const d of two) plain.push(await computeNightFacts(f.db, d, { nights: await nightsOf(d), stocks: ['AAPL', 'MSFT'] }));
    const plainReads = f.state.reads - reads;
    const cache = new Map();
    const cached = [];
    reads = f.state.reads;
    for (const d of two) cached.push(await computeNightFacts(f.db, d, { nights: await nightsOf(d), stocks: ['AAPL', 'MSFT'], cache }));
    expect(cached).toEqual(plain);
    // 18 yearly documents (16 funds and 2 stocks) read once, not once a night
    expect(plainReads - (f.state.reads - reads)).toBe(18);
    expect([...cache.keys()]).toContain('AAPL|2026');
  });
  it('a window inside one year asks whether the stock holds the year before (its symbol field only), so a stock that lacks the year\'s first sessions has a gap, not a later first bar', async () => {
    const night = '2027-02-12';
    const W = sessionsBack(night, 15).reverse();
    const bars = Object.fromEntries(W.slice(2).map((d, i) => [d, histBar(d, i)]));
    const f = makeFakeDb({
      'dailyBars/AAPL_2026': { symbol: 'AAPL', year: 2026, bars: { [NIGHT]: histBar(NIGHT, 0) } },
      'dailyBars/AAPL_2027': { symbol: 'AAPL', year: 2027, bars },
      'dailyBars/MSFT_2027': { symbol: 'MSFT', year: 2027, bars },
    });
    const hs = await readHistories(f.db, ['AAPL', 'MSFT'], W);
    expect(hs.get('AAPL')).toMatchObject({ heldBefore: true, first: W[2] });
    expect(hs.get('MSFT')).toMatchObject({ heldBefore: false, first: W[2] });
    // the year before is never read in full: AAPL's 2026 bar is not in its history
    expect(hs.get('AAPL').byDate.has(NIGHT)).toBe(false);
    expect(symbolFactsOf({ symbol: 'AAPL', session: night, history: hs.get('AAPL'), nights: null }).facts.swing).toMatchObject({ reason: 'gap_in_window', dates: W.slice(0, 2) });
    expect(symbolFactsOf({ symbol: 'MSFT', session: night, history: hs.get('MSFT'), nights: null }).facts.swing).toMatchObject({ reason: 'too_few_sessions', firstBar: W[2] });
    // a window in 2026 asks nothing before 2 Jan 2026
    const reads = f.state.reads;
    await readHistories(f.db, ['AAPL'], sessionsBack(NIGHT, 15));
    expect(f.state.reads - reads).toBe(1);
  });
  it('stops before a chunk near the deadline, storing nothing', async () => {
    const f = makeFakeDb(longStore());
    const ready = await factsReadiness(f.db, NIGHT);
    expect(await computeNightFacts(f.db, NIGHT, { nights: ready.nights, stocks: ['AAPL'], deadlineMs: 10_000, clockMs: () => 0 })).toEqual({ done: false });
  });
  it('an exact split stored in the window: the facts are restated; with none stored and no answer the window is split_in_window', async () => {
    const at = HIST[125];
    const f = makeFakeDb(longStore({ splitAt: at, ratio: 0.5 }));
    // the night's file states it
    await recordSplits(f.db, { splits: [{ symbol: 'AGL', date: at, ratio: 0.5, split: '1/2', source: 'eodhd/eod-bulk-last-day/US?type=splits', fileId: at, fetchedAt: morningAfter(at) }], writtenAt: T2 });
    const facts = (await factsOfStore(f.db, 'AGL', NIGHT)).facts;
    expect(facts.swing).toMatchObject({ ok: true, restated: [{ date: at, ratio: 0.5 }] });
    // its swing restated equals AAPL's (the same bars once restated: AGL's raw prices before the split are half)
    expect(facts.swing.value).toBeCloseTo((await factsOfStore(f.db, 'AAPL', NIGHT)).facts.swing.value, 12);
    // the same split with the file's row unreadable: indicated, no ratio stored
    const g = makeFakeDb({ ...longStore({ splitAt: at, ratio: 0.5 }), [`dailySplitFiles/${at}`]: { rejected: [{ symbol: 'AGL' }] } });
    expect((await factsOfStore(g.db, 'AGL', NIGHT)).facts.swing).toMatchObject({ ok: false, reason: 'split_in_window', date: at, by: ['file_row_unreadable'] });
  });
});

describe('the adapter gets real split facts (ruling 2): the derived adjusted close, from the stored splits only', () => {
  const asOf = NIGHT;
  const evidence = (rows) => buildDailyEvidence({ rows, asOf, now: new Date(getSessionForDate(asOf).closeMs + 3600_000), minBars: 15 });
  it('no split in the window: its own check passes on the derived close (heuristic_ok), never "not_available"', async () => {
    const f = makeFakeDb(longStore());
    const out = await readAdapterRows(f.db, 'AAPL', { from: sessionsBack(NIGHT, 15)[14], to: NIGHT });
    expect(out.adjustedCloseFrom).toBe('stored_splits');
    const r = evidence(out.rows);
    expect(r.ok).toBe(true);
    expect(r.checks.splitCheck).toBe('heuristic_ok');
    // the vendor's close stays off by default: the plain rows give the adapter no adjusted close
    expect(evidence(asAdapterRows(out.rows.map((x) => ({ ...x, close: x.rawClose })), {}).rows).checks.splitCheck).toBe('not_available');
  });
  it('a stored split inside the window: its own check trips at the split\'s date (planted: the raw bars alone could not say)', async () => {
    const at = HIST[125];
    const f = makeFakeDb(longStore({ splitAt: at }));
    await recordSplits(f.db, { splits: [{ symbol: 'AGL', date: at, ratio: 0.5, split: '1/2', source: 's', fileId: at, fetchedAt: T1 }], writtenAt: T2 });
    const out = await readAdapterRows(f.db, 'AGL', { from: sessionsBack(NIGHT, 15)[14], to: NIGHT });
    expect(out.answers[at]).toMatchObject({ kind: 'exact', ratio: 0.5 });
    const r = evidence(out.rows);
    expect(r).toMatchObject({ ok: false, reason: 'basis_discontinuity', detail: { date: at } });
  });
  it('an unknown answer in the window: the derived close is withheld there and the check says not_available, with the answers beside', async () => {
    const d = HIST[127];
    const docs = longStore();
    delete docs[`dailySplitFiles/${d}`];
    docs[`dailyBarNights/${d}`] = { status: 'complete', splits: { held: false, by: 'file', reason: 'splits_http_status' } };
    const f = makeFakeDb(docs);
    const out = await readAdapterRows(f.db, 'AAPL', { from: sessionsBack(NIGHT, 15)[14], to: NIGHT });
    expect(out.answers[d]).toEqual({ kind: 'unknown', date: d });
    expect(out.rows.find((x) => x.date === d).adjustedClose).toBe(null);
    expect(evidence(out.rows).checks).toMatchObject({ splitCheck: 'not_available', splitCheckReason: 'adjusted_close_missing' });
  });
  it('the vendor\'s adjusted close and the stored splits are never mixed', () => {
    expect(() => asAdapterRows([], { adjustedClose: true, splitAnswers: new Map() })).toThrow(/not both/);
  });
});

describe('the nightly run\'s facts phase', () => {
  const KEY = 'sk-planted-vendor-key-9012';
  it('a complete night whose window is complete gets its facts, not a reconstruction; once; the log line says so', async () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const docs = longStore();
    // the target night (16 Dec) is the run's own: remove what the store holds of it
    delete docs[`dailyBarNights/${NIGHT}`];
    delete docs[`dailySplitFiles/${NIGHT}`];
    for (const sym of ['AAPL', 'MSFT', 'XLK', 'AGL']) delete docs[`dailyBars/${sym}_2026`].bars[NIGHT];
    const f = makeFakeDb(docs);
    const fetch = fakeFetch({ [NIGHT]: bulkFile(NIGHT) });
    const run = () => runDailyBars({ db: f.db, apiKey: KEY, now: () => new Date('2026-12-17T10:15:00.000Z'), handlerStartMs: 0, clockMs: () => 0, fetchImpl: fetch.impl });
    const out = await run();
    expect(out.nights).toEqual([expect.objectContaining({ session: NIGHT, outcome: 'complete' })]);
    // the lookback's five nights: the four held got their facts too (they had none), the target's own as well
    // then the run's own older nights within the longest window, oldest first: the four whose windows the store
    // completes get their facts (they waited, and left the lookback); the rest still wait, summed in one entry
    const older = HIST.slice(121, 125);
    const waitingOlder = { session: HIST[8], outcome: 'waiting', reason: 'older_nights_waiting', nights: 113, last: HIST[120] };
    expect(out.facts.map((x) => [x.session, x.outcome])).toEqual([...sessionsBack(NIGHT, 5).reverse(), ...older].map((s) => [s, 'complete']).concat([[HIST[8], 'waiting']]));
    expect(out.facts[out.facts.length - 1]).toEqual(waitingOlder);
    for (const s of older) expect(f.get(`dailyBarNights/${s}`).facts).toMatchObject({ status: 'complete', reconstruction: false });
    const night = f.get(`dailyBarNights/${NIGHT}`);
    expect(night.facts).toMatchObject({ status: 'complete', reconstruction: false });
    expect(f.get(`dailyRiskFacts/${NIGHT}_AAPL`)).toMatchObject({ reconstruction: false });
    // tonight's bar is the run's own (from the bulk file), so tonight's move is a number
    expect(f.get(`dailyRiskFacts/${NIGHT}_AAPL`).facts.move.ok).toBe(true);
    const line = spy.mock.calls.map((c) => c.join(' ')).find((l) => l.startsWith('[dailyBars] run '));
    expect(JSON.parse(line.slice('[dailyBars] run '.length)).facts).toEqual([...sessionsBack(NIGHT, 5).reverse(), ...older].map((s) => ({ session: s, outcome: 'complete', reason: null })).concat([{ session: HIST[8], outcome: 'waiting', reason: 'older_nights_waiting' }]));
    // a second run: nothing to do, no facts written again
    const before = f.log.length;
    const again = await run();
    expect(again.facts).toEqual([waitingOlder]);
    expect(f.log.slice(before)).toEqual([]);
    // nine nights of the whole list (2,485 symbols each, most with no bars): about 3.5 s alone, more beside other files
  }, 20_000);
  it('a night the backfill kept gets facts marked a later reconstruction; near the deadline the facts are deferred, never half-stored', async () => {
    const docs = longStore({ nightsPatch: Object.fromEntries(HIST.map((d) => [d, { keptBy: 'backfill' }])) });
    const f = makeFakeDb(docs);
    const fetch = fakeFetch({});
    const late = await runDailyBars({ db: f.db, apiKey: KEY, now: () => new Date('2026-12-17T10:15:00.000Z'), handlerStartMs: 0, clockMs: () => 1e9, budgetMs: 1e9 + 1, fetchImpl: fetch.impl });
    expect(late.facts.every((x) => x.outcome === 'deferred' && x.reason === 'deadline')).toBe(true);
    expect(f.log.filter((w) => w.path.startsWith('dailyRiskFacts/'))).toEqual([]);
    const out = await runDailyBars({ db: f.db, apiKey: KEY, now: () => new Date('2026-12-17T10:15:00.000Z'), handlerStartMs: 0, clockMs: () => 0, fetchImpl: fetch.impl });
    expect(out.facts.find((x) => x.session === NIGHT)).toMatchObject({ outcome: 'complete' });
    // the backfill's older nights are the backfill's (Q-6: facts for its last 20 nights only): the run computes none
    expect(out.facts.map((x) => x.session)).toEqual(sessionsBack(NIGHT, 5).reverse());
    expect(f.get(`dailyBarNights/${NIGHT}`).facts.reconstruction).toBe(true);
    expect(f.get(`dailyRiskFacts/${NIGHT}_AAPL`).reconstruction).toBe(true);
  });
});
