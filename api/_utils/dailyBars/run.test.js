// api/_utils/dailyBars/run.test.js
//
// Beta task 5.1 — the nightly run, on the real calendar (src/utils/marketCalendar.js), an in-memory store and a fetch
// double. Section 3.5's rows: a night written twice equals once; a holiday makes no request; a half day is a session;
// missing is said, never guessed; the key is never stored or answered.
//
// DEPENDENCY-SURFACE GUARD (BUILD_RULES §4): the REAL, unmocked import of run.js (and through it the calendar of record,
// src/utils/marketCalendar.js) is the runtime guard for that import. Never mock it.

import { describe, it, expect } from 'vitest';
import { makeFakeDb } from './__fixtures__/fakeDb.js';
import { bulkFile, fakeFetch, rowFor } from './__fixtures__/bulkFile.js';
import { latestFetchableSession, lookbackSessions, runDailyBars } from './run.js';
import { LIST_STOCKS } from './list.js';
import { SOURCE, DOWNLOAD_RESERVE_MS, RUN_BUDGET_MS } from './constants.js';
import { requestOf } from './fetch.js';

const KEY = 'sk-planted-vendor-key-5678';
const at = (iso) => new Date(iso);
const WED = '2026-12-16T10:15:00.000Z'; // the morning after Tuesday 15 Dec
const DEC = ['2026-12-09', '2026-12-10', '2026-12-11', '2026-12-14', '2026-12-15'];
const completeNights = (sessions) => Object.fromEntries(sessions.map((s) => [`dailyBarNights/${s}`, { status: 'complete', session: s }]));

async function run(f, fetch, iso = WED, extra = {}) {
  return runDailyBars({ db: f.db, apiKey: KEY, now: () => at(iso), handlerStartMs: 0, clockMs: () => 0, fetchImpl: fetch.impl, ...extra });
}

describe('the target: the latest session whose file is final', () => {
  it.each([
    ['Wednesday 4:15 AM Central', '2026-12-16T10:15:00Z', '2026-12-15'],
    ['Tuesday 4:15 AM Central, after a weekend', '2026-12-15T10:15:00Z', '2026-12-14'],
    ['Saturday 4:15 AM Central', '2026-12-19T10:15:00Z', '2026-12-18'],
    ['a Friday holiday\'s morning (25 Dec)', '2026-12-25T10:15:00Z', '2026-12-24'],
    ['the morning after it (Saturday 26 Dec): the half day before the holiday', '2026-12-26T10:15:00Z', '2026-12-24'],
    ['the morning after a half day (Saturday 28 Nov)', '2026-11-28T10:15:00Z', '2026-11-27'],
    ['an evening run asks for the session before, not tonight\'s unfinished file', '2026-12-15T23:30:00Z', '2026-12-14'],
    ['eight hours after the close, tonight\'s file is final', '2026-12-16T05:00:00Z', '2026-12-15'],
    ['a minute short of eight hours, it is not', '2026-12-16T04:59:00Z', '2026-12-14'],
  ])('%s', (_name, iso, session) => {
    expect(latestFetchableSession(at(iso))).toEqual({ ok: true, session });
  });
  it('outside the calendar\'s years it answers calendar_missing, never a guessed session', () => {
    expect(latestFetchableSession(at('2028-01-04T11:15:00Z'))).toMatchObject({ ok: false, reason: 'calendar_missing' });
    expect(latestFetchableSession(at('2026-01-02T10:15:00Z'))).toMatchObject({ ok: false, reason: 'calendar_missing' });
  });
});

describe('the lookback', () => {
  it('five sessions, oldest first, skipping weekends and holidays', () => {
    expect(lookbackSessions('2026-12-15')).toEqual(DEC);
    expect(lookbackSessions('2026-12-28')).toEqual(['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-28']);
  });
  it('never before the first session of 2026', () => {
    expect(lookbackSessions('2026-01-07')).toEqual(['2026-01-02', '2026-01-05', '2026-01-06', '2026-01-07']);
    expect(lookbackSessions('2026-01-02')).toEqual(['2026-01-02']);
  });
});

describe('one night', () => {
  it('one download by the date; the file kept once; every symbol\'s bar written; the night complete and counted', async () => {
    const f = makeFakeDb(completeNights(DEC.slice(0, 4)));
    const fetch = fakeFetch({ '2026-12-15': bulkFile('2026-12-15', { omit: ['AAPL'], patch: { NVDA: { close: 180.37, adjusted_close: 90.19 } } }) });
    const out = await run(f, fetch);
    expect(fetch.calls).toHaveLength(1);
    expect(fetch.calls[0].url).toContain('date=2026-12-15');
    expect(out).toMatchObject({ status: 'ran', target: '2026-12-15', downloads: 1 });
    expect(out.nights).toEqual([{ session: '2026-12-15', outcome: 'complete', reason: null, bars: 2484, lacked: 1, differences: { raw: 0, adjustedOnly: 0 } }]);

    const file = f.get('dailyBarFiles/2026-12-15');
    expect(file.request).toBe(requestOf('2026-12-15'));
    expect(file.rowsKept).toBe(2484);
    expect(file.file.rowCount).toBe(2484 + 40);

    const nvda = f.get('dailyBars/NVDA_2026').bars['2026-12-15'];
    expect([nvda.close, nvda.adjustedClose, nvda.source, nvda.fetchedAt]).toEqual([180.37, 90.19, SOURCE, file.fetchedAt]);
    expect(f.has('dailyBars/AAPL_2026')).toBe(false);

    const night = f.get('dailyBarNights/2026-12-15');
    expect(night).toMatchObject({ status: 'complete', reason: null, runs: 1, request: requestOf('2026-12-15'), lacked: { AAPL: 'not_in_file' } });
    expect(night.count.stocks).toEqual({ size: 2469, withBar: 2468, lacking: { not_in_file: 1, duplicate_rows: 0, stale_date: 0, unusable_price: 0 } });
    expect(night.count.funds).toEqual({ size: 16, withBar: 16, lacking: { not_in_file: 0, duplicate_rows: 0, stale_date: 0, unusable_price: 0 } });
    expect(night.file).toEqual({ fetchedAt: file.fetchedAt, rowCount: 2524, bytes: file.file.bytes, sha256: file.file.sha256, rowsKept: 2484 });
    expect(night.completedAt).toBe(WED);
  });

  it('a night written twice equals a night written once: the second run makes no request and no write', async () => {
    const f = makeFakeDb(completeNights(DEC.slice(0, 4)));
    const fetch = fakeFetch({ '2026-12-15': bulkFile('2026-12-15') });
    await run(f, fetch);
    const once = f.dump();
    const writes = f.log.length;
    const again = await run(f, fetch, '2026-12-16T11:15:00Z');
    expect(fetch.calls).toHaveLength(1);
    expect(f.log.length).toBe(writes);
    expect(f.dump()).toEqual(once);
    expect(again).toMatchObject({ status: 'ran', downloads: 0, nights: [] });
  });

  it('the key is in the request address only: never in the store or the answer', async () => {
    const f = makeFakeDb(completeNights(DEC.slice(0, 4)));
    const out = await run(f, fakeFetch({ '2026-12-15': bulkFile('2026-12-15') }));
    expect(JSON.stringify(f.dump())).not.toContain(KEY);
    expect(JSON.stringify(out)).not.toContain(KEY);
  });

  it('the bars come from the stored file: a file another run kept is used, with no download', async () => {
    const f = makeFakeDb(completeNights(DEC.slice(0, 4)));
    const first = fakeFetch({ '2026-12-15': bulkFile('2026-12-15', { patch: { MSFT: { close: 400.13 } } }) });
    await run(f, first);
    const fileDoc = f.get('dailyBarFiles/2026-12-15');
    const g = makeFakeDb({ ...completeNights(DEC.slice(0, 4)), 'dailyBarFiles/2026-12-15': fileDoc });
    const second = fakeFetch({ '2026-12-15': bulkFile('2026-12-15', { patch: { MSFT: { close: 999.99 } } }) });
    await run(g, second);
    expect(second.calls).toHaveLength(0);
    expect(g.get('dailyBars/MSFT_2026').bars['2026-12-15'].close).toBe(400.13);
  });
});

describe('the calendar decides', () => {
  it('a holiday makes no request: the morning after 25 Dec asks only for 24 Dec, and once it is complete, nothing', async () => {
    const before = ['2026-12-18', '2026-12-21', '2026-12-22', '2026-12-23'];
    const f = makeFakeDb(completeNights(before));
    const fetch = fakeFetch({ '2026-12-24': bulkFile('2026-12-24') });
    await run(f, fetch, '2026-12-25T10:15:00Z');
    expect(fetch.calls.map((c) => /date=([\d-]+)/.exec(c.url)[1])).toEqual(['2026-12-24']);
    await run(f, fetch, '2026-12-26T10:15:00Z');
    await run(f, fetch, '2026-12-26T11:15:00Z');
    expect(fetch.calls).toHaveLength(1);
    expect(f.has('dailyBarNights/2026-12-25')).toBe(false);
    expect(f.paths().some((p) => p.includes('2026-12-25'))).toBe(false);
  });
  it('a half day is a session: 27 Nov is fetched and kept', async () => {
    const f = makeFakeDb(completeNights(['2026-11-20', '2026-11-23', '2026-11-24', '2026-11-25']));
    const fetch = fakeFetch({ '2026-11-27': bulkFile('2026-11-27') });
    const out = await run(f, fetch, '2026-11-28T10:15:00Z');
    expect(out.target).toBe('2026-11-27');
    expect(f.get('dailyBarNights/2026-11-27').status).toBe('complete');
    expect(f.get('dailyBars/AAPL_2026').bars['2026-11-27'].close).toBe(rowFor('AAPL', '2026-11-27').close);
  });
  it('outside the calendar: no read, no request, no write', async () => {
    const f = makeFakeDb();
    const fetch = fakeFetch({});
    const out = await run(f, fetch, '2028-01-04T11:15:00Z');
    expect(out).toEqual({ status: 'calendar_missing', target: null, downloads: 0, nights: [] });
    expect([fetch.calls.length, f.log.length, f.state.reads]).toEqual([0, 0, 0]);
  });
});

describe('a night that cannot be finished is said, never guessed', () => {
  it('an unfinished file (too few dated rows) freezes nothing; the night is failed; a later run asks again', async () => {
    const f = makeFakeDb(completeNights(DEC.slice(0, 4)));
    const half = new Set(LIST_STOCKS.slice(0, 1500));
    const early = bulkFile('2026-12-15', { patch: Object.fromEntries([...half].map((s) => [s, { date: '2026-12-14' }])) });
    const out = await run(f, fakeFetch({ '2026-12-15': early }));
    expect(out.nights).toEqual([{ session: '2026-12-15', outcome: 'failed', reason: 'file_not_ready', datedStocks: 969 }]);
    expect(f.has('dailyBarFiles/2026-12-15')).toBe(false);
    expect(f.paths().filter((p) => p.startsWith('dailyBars/'))).toEqual([]);
    expect(f.get('dailyBarNights/2026-12-15')).toMatchObject({ status: 'failed', reason: 'file_not_ready', datedStocks: 969, count: null, lacked: null });
    const fetch = fakeFetch({ '2026-12-15': bulkFile('2026-12-15') });
    await run(f, fetch, '2026-12-16T11:15:00Z');
    expect(fetch.calls).toHaveLength(1);
    expect(f.get('dailyBarNights/2026-12-15')).toMatchObject({ status: 'complete', runs: 2 });
  });
  it.each([
    ['a refused request', { status: 402 }, 'http_status'],
    ['a network error', new Error('ECONNRESET'), 'request_failed'],
    ['a body that is not JSON', '<html>busy</html>', 'not_json'],
    ['a payload that is not a list', { error: 'limit' }, 'not_an_array'],
  ])('%s: the night is failed with its reason, nothing frozen', async (_name, answer, reason) => {
    const f = makeFakeDb(completeNights(DEC.slice(0, 4)));
    const out = await run(f, fakeFetch({ '2026-12-15': answer }));
    expect(out.nights).toEqual([{ session: '2026-12-15', outcome: 'failed', reason }]);
    expect(f.get('dailyBarNights/2026-12-15')).toMatchObject({ status: 'failed', reason, file: null, count: null });
    expect(f.paths()).toEqual([...DEC.map((s) => `dailyBarNights/${s}`)]);
    expect(JSON.stringify(f.dump())).not.toContain(KEY);
  });
});

describe('a backlog is worked oldest first, within the run\'s limits', () => {
  it('at most two downloads a run; the rest wait for the next run', async () => {
    const f = makeFakeDb();
    const fetch = fakeFetch(Object.fromEntries(DEC.map((s) => [s, bulkFile(s)])));
    const first = await run(f, fetch);
    expect(first.nights.map((n) => [n.session, n.outcome, n.reason])).toEqual([
      ['2026-12-09', 'complete', null], ['2026-12-10', 'complete', null],
      ['2026-12-11', 'deferred', 'download_cap'], ['2026-12-14', 'deferred', 'download_cap'], ['2026-12-15', 'deferred', 'download_cap'],
    ]);
    await run(f, fetch, '2026-12-16T11:15:00Z');
    await run(f, fetch, '2026-12-17T10:15:00Z');
    expect(fetch.calls.map((c) => /date=([\d-]+)/.exec(c.url)[1])).toEqual([...DEC, '2026-12-16']);
  });
  it('no new download starts without the reserve left in the budget', async () => {
    const f = makeFakeDb(completeNights(DEC.slice(0, 4)));
    const fetch = fakeFetch({ '2026-12-15': bulkFile('2026-12-15') });
    const out = await run(f, fetch, WED, { clockMs: () => RUN_BUDGET_MS - DOWNLOAD_RESERVE_MS + 1 });
    expect(out.nights).toEqual([{ session: '2026-12-15', outcome: 'deferred', reason: 'deadline' }]);
    expect(fetch.calls).toHaveLength(0);
    expect(f.log).toHaveLength(0);
  });
  it('a night cut short by the budget is partial, and the next run finishes it from the stored file with no download', async () => {
    const f = makeFakeDb(completeNights(DEC.slice(0, 4)));
    const fetch = fakeFetch({ '2026-12-15': bulkFile('2026-12-15') });
    let t = 0;
    const out = await run(f, fetch, WED, { clockMs: () => { t += 30_000; return t; } });
    expect(out.nights[0]).toMatchObject({ session: '2026-12-15', outcome: 'partial', reason: 'deadline' });
    const partial = f.get('dailyBarNights/2026-12-15');
    expect(partial.status).toBe('partial');
    expect(partial.writes.notReached).toBeGreaterThan(0);
    await run(f, fetch, '2026-12-16T11:15:00Z');
    expect(fetch.calls).toHaveLength(1);
    expect(f.get('dailyBarNights/2026-12-15')).toMatchObject({ status: 'complete', runs: 2 });

    const g = makeFakeDb(completeNights(DEC.slice(0, 4)));
    await run(g, fakeFetch({ '2026-12-15': bulkFile('2026-12-15') }));
    const barsOf = (db) => Object.fromEntries(db.paths().filter((p) => p.startsWith('dailyBars/')).map((p) => [p, db.get(p).bars]));
    expect(barsOf(f)).toEqual(barsOf(g));
  });
  it('a failed write leaves the night partial; the next run finishes it', async () => {
    const f = makeFakeDb(completeNights(DEC.slice(0, 4)));
    const fetch = fakeFetch({ '2026-12-15': bulkFile('2026-12-15') });
    f.state.failWrites = 1;
    const out = await run(f, fetch);
    expect(out.nights[0]).toMatchObject({ outcome: 'partial', reason: 'write_failed' });
    expect(f.get('dailyBarNights/2026-12-15')).toMatchObject({ status: 'partial', reason: 'write_failed' });
    await run(f, fetch, '2026-12-16T11:15:00Z');
    expect(fetch.calls).toHaveLength(1);
    expect(f.get('dailyBarNights/2026-12-15').status).toBe('complete');
  });
});
