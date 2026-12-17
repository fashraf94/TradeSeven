// test/rules/dailyBarsStore.rules.mjs
//
// Beta task 5.1 — THE NIGHTLY PRICES' STORE AGAINST THE REAL FIRESTORE EMULATOR. Not a security-rules test: the
// store's writes and the whole nightly run, through the Admin SDK as in production, so it rides the emulator runner,
// `npm run test:rules` (firebase emulators:exec sets FIRESTORE_EMULATOR_HOST), outside the default suite (no `.test.` in
// the name). The setupEvidenceStore.rules.mjs precedent. What the in-memory fake (api/_utils/dailyBars/__fixtures__/
// fakeDb.js) only assumes is checked here on the real SDK: `create` on an existing document fails with code 6; a
// transaction's getAll with a field mask on a date-keyed path (and that the mask holds the differences already kept, so
// a second differing fetch adds to them and never replaces them); an update whose key is a date-keyed dotted path; a
// transaction that creates a document it just read as missing; the equality query for partial nights; the night's
// rows kept as the vendor's own text, byte for byte; and two writers at once, which only the real SDK's transactions
// serialize (a read taken outside the transaction would let the second overwrite the first without a trace).
//
// The vendor is a fetch double and the clock a fixed function; nothing waits and nothing leaves the machine. The file
// clears its four collections before and after.
//
// DEPENDENCY-SURFACE GUARD (BUILD_RULES §4): the REAL, unmocked import of the library is the runtime guard for its
// import graph here too. Never mock it.

import { beforeAll, afterAll, describe, it, expect } from 'vitest';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { createDayFile, readDayFile, extendRuns, recordNight, readNights, readPartialNights } from '../../api/_utils/dailyBars/store.js';
import { runDailyBars } from '../../api/_utils/dailyBars/run.js';
import { readBars } from '../../api/_utils/dailyBars/reader.js';
import { SOURCE } from '../../api/_utils/dailyBars/constants.js';
import { bulkFile, bulkText, fakeFetch } from '../../api/_utils/dailyBars/__fixtures__/bulkFile.js';

const RUN = Date.now().toString(36);
const COLLS = ['dailyBarFiles', 'dailyBars', 'dailyBarNights', 'dailyRiskFacts'];
const T1 = '2026-12-16T10:15:03.000Z';
const T2 = '2026-12-17T10:15:04.000Z';
const FAR = Number.MAX_SAFE_INTEGER;
const bar = (patch = {}) => ({ open: 50.11, high: 52.37, low: 49.83, close: 51.77, volume: 4400, adjustedClose: 51.77, fetchedAt: T1, source: SOURCE, ...patch });

let app;
let db;

async function clearMine() {
  for (const c of COLLS) {
    for (;;) {
      const snap = await db.collection(c).limit(400).get();
      if (snap.empty) break;
      const batch = db.batch();
      for (const d of snap.docs) batch.delete(d.ref);
      await batch.commit();
    }
  }
}
/** Every document of the four collections, keys sorted (the stored-doc comparison rule). */
async function dump() {
  const sortKeys = (v) => (Array.isArray(v) ? v.map(sortKeys) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys(v[k])])) : v);
  const out = {};
  for (const c of COLLS) {
    const snap = await db.collection(c).get();
    for (const d of snap.docs) out[`${c}/${d.id}`] = sortKeys(d.data());
  }
  return JSON.stringify(Object.fromEntries(Object.keys(out).sort().map((k) => [k, out[k]])));
}

beforeAll(async () => {
  const host = process.env.FIRESTORE_EMULATOR_HOST || '';
  // only ever the local emulator
  if (!/^(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(host)) throw new Error(`dailyBarsStore needs the local Firestore emulator (FIRESTORE_EMULATOR_HOST=${host || 'unset'}) — run npm run test:rules`);
  app = initializeApp({ projectId: 'demo-tradeseven-rules' }, `daily-bars-store-${RUN}`);
  db = getFirestore(app);
  await clearMine();
});
afterAll(async () => {
  if (db) await clearMine();
  if (app) await deleteApp(app);
});

describe('the night\'s file: created once', () => {
  it('a second create writes nothing and answers the first (the real ALREADY_EXISTS, code 6)', async () => {
    const first = { session: '2026-12-01', rowsJson: '[1]', fetchedAt: T1 };
    expect(await createDayFile(db, '2026-12-01', first)).toEqual({ created: true, doc: first });
    expect(await createDayFile(db, '2026-12-01', { session: '2026-12-01', rowsJson: '[2]', fetchedAt: T2 })).toEqual({ created: false, doc: first });
    expect(await readDayFile(db, '2026-12-01')).toEqual(first);
  });
});

describe('a symbol\'s run of bars on the real SDK', () => {
  it('created in a transaction after reading it as missing; the next session added by a date-keyed dotted path', async () => {
    const one = await extendRuns(db, { session: '2026-12-14', bars: { AAA: bar() }, writtenAt: T1, deadlineMs: FAR, clockMs: () => 0 });
    expect([one.created, one.written]).toEqual([1, 0]);
    const two = await extendRuns(db, { session: '2026-12-15', bars: { AAA: bar({ close: 52.03 }) }, writtenAt: T2, deadlineMs: FAR, clockMs: () => 0 });
    expect([two.created, two.written]).toEqual([0, 1]);
    const doc = (await db.doc('dailyBars/AAA_2026').get()).data();
    expect(Object.keys(doc.bars).sort()).toEqual(['2026-12-14', '2026-12-15']);
    expect(doc.bars['2026-12-15'].close).toBe(52.03);
    expect(doc.bars['2026-12-14']).toEqual(bar());
    expect([doc.createdAt, doc.updatedAt]).toEqual([T1, T2]);
  });
  it('a later fetch that differs keeps the first bar and records the difference; an adjusted-only change is apart', async () => {
    await extendRuns(db, { session: '2026-12-14', bars: { BBB: bar() }, writtenAt: T1, deadlineMs: FAR, clockMs: () => 0 });
    const raw = await extendRuns(db, { session: '2026-12-14', bars: { BBB: bar({ close: 51.91, fetchedAt: T2 }) }, writtenAt: T2, deadlineMs: FAR, clockMs: () => 0 });
    expect(raw.differences).toEqual({ raw: ['BBB'], adjustedOnly: [] });
    const adj = await extendRuns(db, { session: '2026-12-14', bars: { BBB: bar({ adjustedClose: 25.89, fetchedAt: '2026-12-18T10:15:00.000Z' }) }, writtenAt: T2, deadlineMs: FAR, clockMs: () => 0 });
    expect(adj.differences).toEqual({ raw: [], adjustedOnly: ['BBB'] });
    const doc = (await db.doc('dailyBars/BBB_2026').get()).data();
    expect(doc.bars['2026-12-14']).toEqual(bar());
    expect(doc.differences['2026-12-14']).toEqual([{ fetchedAt: T2, source: SOURCE, fields: { close: { kept: 51.77, later: 51.91 } }, adjustedClose: { kept: 51.77, later: 51.77 } }]);
    expect(doc.adjustedChanges['2026-12-14']).toEqual([{ fetchedAt: '2026-12-18T10:15:00.000Z', source: SOURCE, kept: 51.77, later: 25.89 }]);
  });
  it('two later fetches that differ in different ways: the first bar is kept and BOTH differences are recorded, in order', async () => {
    const T3 = '2026-12-18T10:15:05.000Z';
    await extendRuns(db, { session: '2026-12-14', bars: { DDD: bar() }, writtenAt: T1, deadlineMs: FAR, clockMs: () => 0 });
    const one = await extendRuns(db, { session: '2026-12-14', bars: { DDD: bar({ close: 51.91, fetchedAt: T2 }) }, writtenAt: T2, deadlineMs: FAR, clockMs: () => 0 });
    const two = await extendRuns(db, { session: '2026-12-14', bars: { DDD: bar({ volume: 4471, fetchedAt: T3 }) }, writtenAt: T3, deadlineMs: FAR, clockMs: () => 0 });
    expect([one.differences.raw, two.differences.raw]).toEqual([['DDD'], ['DDD']]);
    const doc = (await db.doc('dailyBars/DDD_2026').get()).data();
    expect(doc.bars['2026-12-14']).toEqual(bar());
    expect(doc.differences['2026-12-14']).toEqual([
      { fetchedAt: T2, source: SOURCE, fields: { close: { kept: 51.77, later: 51.91 } }, adjustedClose: { kept: 51.77, later: 51.77 } },
      { fetchedAt: T3, source: SOURCE, fields: { volume: { kept: 4400, later: 4471 } }, adjustedClose: { kept: 51.77, later: 51.77 } },
    ]);
    // the same differing fetch seen again is not recorded twice
    const again = await extendRuns(db, { session: '2026-12-14', bars: { DDD: bar({ volume: 4471, fetchedAt: T3 }) }, writtenAt: T3, deadlineMs: FAR, clockMs: () => 0 });
    expect((await db.doc('dailyBars/DDD_2026').get()).data().differences['2026-12-14']).toHaveLength(2);
    expect(again.differences.raw).toEqual(['DDD']); // still counted as differing this run; the record holds it once
  });
  it('the field-masked read sees the held bar: an equal bar writes nothing', async () => {
    await extendRuns(db, { session: '2026-12-14', bars: { CCC: bar() }, writtenAt: T1, deadlineMs: FAR, clockMs: () => 0 });
    const before = (await db.doc('dailyBars/CCC_2026').get()).updateTime;
    const again = await extendRuns(db, { session: '2026-12-14', bars: { CCC: bar() }, writtenAt: T2, deadlineMs: FAR, clockMs: () => 0 });
    expect([again.created, again.written, again.unchanged]).toEqual([0, 0, 1]);
    expect((await db.doc('dailyBars/CCC_2026').get()).updateTime.isEqual(before)).toBe(true);
  });
});

describe('two writers at once on the real SDK: the reads are the transaction\'s, so the second sees the first', () => {
  it('two fetches of one session for one symbol at once: one bar is kept and the other is recorded as a difference', async () => {
    await extendRuns(db, { session: '2026-12-11', bars: { RACE: bar() }, writtenAt: T1, deadlineMs: FAR, clockMs: () => 0 });
    const a = bar({ close: 51.81, fetchedAt: T1 });
    const b = bar({ close: 51.93, fetchedAt: T2 });
    await Promise.all([a, b].map((x) => extendRuns(db, { session: '2026-12-14', bars: { RACE: x }, writtenAt: x.fetchedAt, deadlineMs: FAR, clockMs: () => 0 })));
    const doc = (await db.doc('dailyBars/RACE_2026').get()).data();
    const kept = doc.bars['2026-12-14'];
    expect([51.81, 51.93]).toContain(kept.close);
    const other = kept.close === 51.81 ? b : a;
    expect(doc.differences['2026-12-14']).toEqual([{ fetchedAt: other.fetchedAt, source: SOURCE, fields: { close: { kept: kept.close, later: other.close } }, adjustedClose: { kept: kept.adjustedClose, later: other.adjustedClose } }]);
  }, 60_000);
  it('two runs recording one night at once: both are counted', async () => {
    await Promise.all([T1, T2].map((t) => recordNight(db, '2026-11-20', { status: 'failed', lastRunAt: t, completedAt: null })));
    expect((await db.doc('dailyBarNights/2026-11-20').get()).data()).toMatchObject({ status: 'failed', runs: 2 }); // failed, so the partial-nights query below is not touched
  }, 60_000);
});

describe('the reader on the real SDK', () => {
  it('reads the bars a run kept, oldest first and newest first, with their stamps', async () => {
    const out = await readBars(db, 'AAA');
    expect(out.years).toEqual({ 2026: 'held', 2027: 'none' });
    expect(out.bars.map((b) => [b.date, b.close, b.fetchedAt])).toEqual([['2026-12-14', 51.77, T1], ['2026-12-15', 52.03, T1]]);
    expect((await readBars(db, 'AAA', { newestFirst: true })).bars.map((b) => b.date)).toEqual(['2026-12-15', '2026-12-14']);
  });
});

describe('the night: complete is final', () => {
  it('a complete night is never written again', async () => {
    await recordNight(db, '2026-12-02', { status: 'complete', lastRunAt: T1, completedAt: T1 });
    expect(await recordNight(db, '2026-12-02', { status: 'failed', lastRunAt: T2, completedAt: null })).toEqual({ written: false, status: 'complete' });
    const nights = await readNights(db, ['2026-12-02', '2026-12-03']);
    expect(nights.get('2026-12-02')).toMatchObject({ status: 'complete', runs: 1, lastRunAt: T1 });
    expect(nights.get('2026-12-03')).toBe(null);
  });
  it('the partial nights are found by the real equality query, oldest first', async () => {
    await recordNight(db, '2026-11-30', { status: 'partial', lastRunAt: T1, completedAt: null });
    await recordNight(db, '2026-11-24', { status: 'partial', lastRunAt: T1, completedAt: null });
    await recordNight(db, '2026-11-25', { status: 'failed', lastRunAt: T1, completedAt: null });
    expect(await readPartialNights(db, 5)).toEqual(['2026-11-24', '2026-11-30']);
    expect(await readPartialNights(db, 1)).toEqual(['2026-11-24']);
  });
});

describe('the whole run on the real SDK', () => {
  it('one night, then the same night again: one request, and the store is the same after the second run', async () => {
    await clearMine();
    const DEC = ['2026-12-09', '2026-12-10', '2026-12-11', '2026-12-14'];
    for (const s of DEC) await db.doc(`dailyBarNights/${s}`).set({ status: 'complete', session: s });
    const fetch = fakeFetch({ '2026-12-15': bulkFile('2026-12-15', { omit: ['AAPL'] }) });
    const go = (iso) => runDailyBars({ db, apiKey: 'sk-planted-emulator-key', now: () => new Date(iso), handlerStartMs: 0, clockMs: () => 0, fetchImpl: fetch.impl });
    const first = await go('2026-12-16T10:15:00Z');
    expect(first.nights).toEqual([{ session: '2026-12-15', outcome: 'complete', reason: null, bars: 2484, lacked: 1, differences: { raw: 0, adjustedOnly: 0 } }]);
    const once = await dump();
    const second = await go('2026-12-16T11:15:00Z');
    expect(second).toMatchObject({ downloads: 0, nights: [] });
    expect(fetch.calls).toHaveLength(1);
    expect(await dump()).toBe(once);
    expect(once).not.toContain('sk-planted-emulator-key');
    const night = (await db.doc('dailyBarNights/2026-12-15').get()).data();
    expect(night).toMatchObject({ status: 'complete', runs: 1, lacked: { AAPL: 'not_in_file' } });
    // the kept rows are the vendor's own text, byte for byte (prices like 250.10 keep their written form)
    const keptText = (await db.doc('dailyBarFiles/2026-12-15').get()).data().rowsJson;
    const kept = new Set(JSON.parse(keptText).map((r) => r.code));
    const keptRows = bulkFile('2026-12-15', { omit: ['AAPL'] }).filter((r) => kept.has(r.code));
    expect(keptRows).toHaveLength(2484);
    expect(keptText).toBe(`[${keptRows.map((r) => bulkText([r]).slice(1, -1)).join(',')}]`);
    expect((await db.collection('dailyBars').count().get()).data().count).toBe(2484);
  }, 120_000);
});
