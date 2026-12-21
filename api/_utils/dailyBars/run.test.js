// api/_utils/dailyBars/run.test.js
//
// Beta task 5.1 — the nightly run, on the real calendar (src/utils/marketCalendar.js), an in-memory store and a fetch
// double. Section 3.5's rows: a night written twice equals once; a holiday makes no request; a half day is a session;
// missing is said, never guessed; the key is never stored or answered; an unfinished file is never frozen; a partial
// night is finished from its stored file; every run writes one log line.
//
// DEPENDENCY-SURFACE GUARD (BUILD_RULES §4): the REAL, unmocked import of run.js (and through it the calendar of record,
// src/utils/marketCalendar.js) is the runtime guard for that import. Never mock it.

import { describe, it, expect, vi, afterEach } from 'vitest';
import { makeFakeDb } from './__fixtures__/fakeDb.js';
import { bulkFile, bulkText, fakeFetch, rowFor } from './__fixtures__/bulkFile.js';
import { latestFetchableSession, lookbackSessions, runDailyBars, readinessOf } from './run.js';
import { LIST_STOCKS, SECTOR_FUNDS, MARKET_FUNDS } from './list.js';
import { SOURCE, DOWNLOAD_RESERVE_MS, RUN_BUDGET_MS, MAX_SHARE_STALE } from './constants.js';
import { requestOf } from './fetch.js';

const KEY = 'sk-planted-vendor-key-5678';
const at = (iso) => new Date(iso);
const WED = '2026-12-16T10:15:00.000Z'; // the morning after Tuesday 15 Dec
const DEC = ['2026-12-09', '2026-12-10', '2026-12-11', '2026-12-14', '2026-12-15'];
const completeNights = (sessions) => Object.fromEntries(sessions.map((s) => [`dailyBarNights/${s}`, { status: 'complete', session: s }]));
// session 2: a night is two downloads, its prices file and its splits file; these split the calls by kind
const eodCalls = (fetch) => fetch.calls.filter((c) => !c.url.includes('type=splits')).map((c) => /date=([\d-]+)/.exec(c.url)[1]);
const splitCalls = (fetch) => fetch.calls.filter((c) => c.url.includes('type=splits')).map((c) => /date=([\d-]+)/.exec(c.url)[1]);

afterEach(() => { vi.restoreAllMocks(); });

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
    expect(fetch.calls).toHaveLength(2);
    expect(fetch.calls[0].url).toContain('date=2026-12-15');
    expect(fetch.calls[1].url).toContain('type=splits&date=2026-12-15');
    expect(out).toMatchObject({ status: 'ran', target: '2026-12-15', downloads: 2 });
    expect(out.nights).toEqual([{ session: '2026-12-15', outcome: 'complete', reason: null, bars: 2484, lacked: 1, differences: { raw: 0, adjustedOnly: 0 } }]);

    const file = f.get('dailyBarFiles/2026-12-15');
    expect(file.request).toBe(requestOf('2026-12-15'));
    expect(file.rowsKept).toBe(2484);
    // the vendor's text for MSFT's row, byte for byte (ruling Q-13)
    expect(file.rowsJson).toContain(bulkText([rowFor('MSFT', '2026-12-15')]).slice(1, -1));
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
    // session 2: the night's splits file held (an empty one: no split tonight), and the run's attempt line
    expect(night.splits).toMatchObject({ held: true, by: 'file', splits: [], rejected: [], kept: 0 });
    expect(night.attempts).toEqual([{ at: WED, by: 'cron', status: 'complete', reason: null }]);
    expect(night.keptBy).toBe('cron');
  });

  it('a night written twice equals a night written once: the second run makes no request and no write', async () => {
    const f = makeFakeDb(completeNights(DEC.slice(0, 4)));
    const fetch = fakeFetch({ '2026-12-15': bulkFile('2026-12-15') });
    await run(f, fetch);
    const once = f.dump();
    const writes = f.log.length;
    const again = await run(f, fetch, '2026-12-16T11:15:00Z');
    expect(fetch.calls).toHaveLength(2);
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
    // no prices download; the night's splits file was not held, so it alone is asked for
    expect([eodCalls(second), splitCalls(second)]).toEqual([[], ['2026-12-15']]);
    expect(g.get('dailyBars/MSFT_2026').bars['2026-12-15'].close).toBe(400.13);
  });
});

describe('the calendar decides', () => {
  it('a holiday makes no request: the morning after 25 Dec asks only for 24 Dec, and once it is complete, nothing', async () => {
    const before = ['2026-12-18', '2026-12-21', '2026-12-22', '2026-12-23'];
    const f = makeFakeDb(completeNights(before));
    const fetch = fakeFetch({ '2026-12-24': bulkFile('2026-12-24') });
    await run(f, fetch, '2026-12-25T10:15:00Z');
    expect(fetch.calls.map((c) => /date=([\d-]+)/.exec(c.url)[1])).toEqual(['2026-12-24', '2026-12-24']);
    await run(f, fetch, '2026-12-26T10:15:00Z');
    await run(f, fetch, '2026-12-26T11:15:00Z');
    expect(fetch.calls).toHaveLength(2);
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
    expect(out).toEqual({ status: 'calendar_missing', target: null, sessions: [], downloads: 0, nights: [], facts: [] });
    expect([fetch.calls.length, f.log.length, f.state.reads]).toEqual([0, 0, 0]);
  });
});

describe('a night that cannot be finished is said, never guessed', () => {
  it('an unfinished file (too few dated rows) freezes nothing; the night is failed; a later run asks again', async () => {
    const f = makeFakeDb(completeNights(DEC.slice(0, 4)));
    const half = new Set(LIST_STOCKS.slice(0, 1500));
    const early = bulkFile('2026-12-15', { patch: Object.fromEntries([...half].map((s) => [s, { date: '2026-12-14' }])) });
    const out = await run(f, fakeFetch({ '2026-12-15': early }));
    const readiness = { ready: false, fundsDated: 16, funds: 16, datedStocks: 969, staleStocks: 1500, stocks: 2469 };
    expect(out.nights).toEqual([{ session: '2026-12-15', outcome: 'failed', reason: 'file_not_ready', readiness }]);
    expect(f.has('dailyBarFiles/2026-12-15')).toBe(false);
    expect(f.paths().filter((p) => p.startsWith('dailyBars/'))).toEqual([]);
    const night = f.get('dailyBarNights/2026-12-15');
    expect(night).toMatchObject({ status: 'failed', reason: 'file_not_ready', readiness, count: null, lacked: null });
    // what was refused is identified: its fetch time, size, hash and row count; never its body
    const body = Buffer.from(bulkText(early), 'utf8');
    expect(night.refused).toEqual({ fetchedAt: WED, rowCount: early.length, bytes: body.length, sha256: (await import('node:crypto')).createHash('sha256').update(body).digest('hex') });
    expect(night.rowsJson).toBeUndefined();
    const fetch = fakeFetch({ '2026-12-15': bulkFile('2026-12-15') });
    await run(f, fetch, '2026-12-16T11:15:00Z');
    expect([eodCalls(fetch), splitCalls(fetch)]).toEqual([['2026-12-15'], ['2026-12-15']]);
    expect(f.get('dailyBarNights/2026-12-15')).toMatchObject({ status: 'complete', runs: 2 });
    // ruling 1: the refusal is still there after the success, with its readiness
    expect(f.get('dailyBarNights/2026-12-15').attempts).toEqual([
      { at: WED, by: 'cron', status: 'failed', reason: 'file_not_ready', readiness },
      { at: '2026-12-16T11:15:00.000Z', by: 'cron', status: 'complete', reason: null },
    ]);
  });
  it('a file whose funds are still on the day before is unfinished, even with most stocks dated (planted: a ready check that looks at stocks only)', async () => {
    const f = makeFakeDb(completeNights(DEC.slice(0, 4)));
    const stale = [...SECTOR_FUNDS, ...MARKET_FUNDS, ...LIST_STOCKS.slice(0, 40)];
    const early = bulkFile('2026-12-15', { patch: Object.fromEntries(stale.map((s) => [s, { date: '2026-12-14' }])) });
    const out = await run(f, fakeFetch({ '2026-12-15': early }));
    expect(out.nights[0]).toMatchObject({ outcome: 'failed', reason: 'file_not_ready', readiness: { ready: false, fundsDated: 0, datedStocks: 2429, staleStocks: 40 } });
    expect(f.has('dailyBarFiles/2026-12-15')).toBe(false);
  });
  it('more than MAX_SHARE_STALE of the stocks still on another day is unfinished; at or under it, the file is kept and those stocks lack a bar', () => {
    const cap = Math.floor(MAX_SHARE_STALE * LIST_STOCKS.length);
    const fileWith = (n) => bulkFile('2026-12-15', { patch: Object.fromEntries(LIST_STOCKS.slice(0, n).map((s) => [s, { date: '2026-12-14' }])) });
    expect(readinessOf(fileWith(cap), '2026-12-15')).toMatchObject({ ready: true, staleStocks: cap });
    expect(readinessOf(fileWith(cap + 1), '2026-12-15')).toMatchObject({ ready: false, staleStocks: cap + 1 });
  });
  it('stocks with no row at all are the ordinary gap, not an unfinished file: kept, each lacking not_in_file', async () => {
    const f = makeFakeDb(completeNights(DEC.slice(0, 4)));
    const missing = LIST_STOCKS.slice(0, 120);
    const out = await run(f, fakeFetch({ '2026-12-15': bulkFile('2026-12-15', { omit: missing }) }));
    expect(out.nights[0]).toMatchObject({ outcome: 'complete', lacked: 120 });
    expect(f.get('dailyBarNights/2026-12-15').count.stocks.lacking.not_in_file).toBe(120);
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
  it('at most four downloads a run (two nights, each its prices and its splits); the rest wait for the next run', async () => {
    const f = makeFakeDb();
    const fetch = fakeFetch(Object.fromEntries(DEC.map((s) => [s, bulkFile(s)])));
    const first = await run(f, fetch);
    expect(first.downloads).toBe(4);
    expect(first.nights.map((n) => [n.session, n.outcome, n.reason])).toEqual([
      ['2026-12-09', 'complete', null], ['2026-12-10', 'complete', null],
      ['2026-12-11', 'deferred', 'download_cap'], ['2026-12-14', 'deferred', 'download_cap'], ['2026-12-15', 'deferred', 'download_cap'],
    ]);
    await run(f, fetch, '2026-12-16T11:15:00Z');
    await run(f, fetch, '2026-12-17T10:15:00Z');
    expect(eodCalls(fetch)).toEqual([...DEC, '2026-12-16']);
    // the double holds no 16 Dec file: that night failed on its prices, so its splits were never asked for
    expect(splitCalls(fetch)).toEqual(DEC);
    expect(f.get('dailyBarNights/2026-12-16')).toMatchObject({ status: 'failed', reason: 'http_status', splits: null });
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
    // no second prices download: the stored file finishes the bars; the splits file, deferred by the deadline, is asked for once
    expect([eodCalls(fetch), splitCalls(fetch)]).toEqual([['2026-12-15'], ['2026-12-15']]);
    expect(f.get('dailyBarNights/2026-12-15')).toMatchObject({ status: 'complete', runs: 2 });

    const g = makeFakeDb(completeNights(DEC.slice(0, 4)));
    await run(g, fakeFetch({ '2026-12-15': bulkFile('2026-12-15') }));
    const barsOf = (db) => Object.fromEntries(db.paths().filter((p) => p.startsWith('dailyBars/')).map((p) => [p, db.get(p).bars]));
    expect(barsOf(f)).toEqual(barsOf(g));
  });
  it('a partial night older than the lookback is finished from its stored file, with no download, after the lookback\'s nights', async () => {
    const f = makeFakeDb(completeNights(['2026-12-02', '2026-12-03', '2026-12-04', '2026-12-07']));
    const fetch = fakeFetch({ '2026-12-08': bulkFile('2026-12-08') });
    let t = 0;
    await run(f, fetch, '2026-12-09T10:15:00Z', { clockMs: () => { t += 30_000; return t; } });
    expect(f.get('dailyBarNights/2026-12-08').status).toBe('partial');
    // a week passes with the switch off; 8 Dec is now outside the lookback of 15 Dec
    const g = makeFakeDb({ ...f.dump(), ...completeNights(DEC) });
    const later = fakeFetch({});
    const out = await run(g, later);
    // no prices download; its splits file (deferred by the deadline that cut it short) is the one download it needs
    expect([eodCalls(later), splitCalls(later)]).toEqual([[], ['2026-12-08']]);
    expect(out.resumed).toEqual(['2026-12-08']);
    expect(out.nights).toEqual([expect.objectContaining({ session: '2026-12-08', outcome: 'complete', reason: null })]);
    expect(g.get('dailyBarNights/2026-12-08')).toMatchObject({ status: 'complete', runs: 2 });
    const h = makeFakeDb(completeNights(['2026-12-02', '2026-12-03', '2026-12-04', '2026-12-07']));
    await run(h, fakeFetch({ '2026-12-08': bulkFile('2026-12-08') }), '2026-12-09T10:15:00Z');
    expect(g.get('dailyBars/AAPL_2026').bars).toEqual(h.get('dailyBars/AAPL_2026').bars);
  });
  it('an older partial night whose splits download was made three times without being kept is not asked again (100 calls each); a refusal by the run\'s own limits is no try', async () => {
    const f = makeFakeDb(completeNights(['2026-12-02', '2026-12-03', '2026-12-04', '2026-12-07']));
    let t = 0;
    await run(f, fakeFetch({ '2026-12-08': bulkFile('2026-12-08') }), '2026-12-09T10:15:00Z', { clockMs: () => { t += 30_000; return t; } });
    const tries = (reasons) => {
      const dump = { ...f.dump(), ...completeNights(DEC) };
      dump['dailyBarNights/2026-12-08'].attempts = reasons.map((reason) => ({ by: 'cron', at: WED, status: 'partial', reason }));
      return makeFakeDb(dump);
    };
    const spent = tries(['splits_not_an_array', 'splits_http_status', 'splits_not_an_array']);
    const quiet = fakeFetch({});
    const out = await run(spent, quiet);
    expect(splitCalls(quiet)).toEqual([]);
    expect(out.resumed).toEqual([]);
    expect(out.nights).toEqual([{ session: '2026-12-08', outcome: 'deferred', reason: 'older_splits_tries_spent', nights: 1 }]);
    expect(spent.get('dailyBarNights/2026-12-08').status).toBe('partial');
    // two that cost a call, and refusals by the run's own limits and a failed write that cost none: asked again
    const left = tries(['splits_not_an_array', 'splits_download_cap', 'splits_deadline', 'splits_write_failed', 'splits_http_status']);
    const asked = fakeFetch({});
    const again = await run(left, asked);
    expect(splitCalls(asked)).toEqual(['2026-12-08']);
    expect(again.resumed).toEqual(['2026-12-08']);
  });
  it('an older night the backfill left partial (its splits file over the backfill\'s cap, no call made) is finished by the nightly run, which keeps its keeper: no facts for it outside the backfill\'s nights (Q-6)', async () => {
    const f = makeFakeDb(completeNights(['2026-12-02', '2026-12-03', '2026-12-04', '2026-12-07']));
    let t = 0;
    await run(f, fakeFetch({ '2026-12-08': bulkFile('2026-12-08') }), '2026-12-09T10:15:00Z', { clockMs: () => { t += 30_000; return t; } });
    const dump = { ...f.dump(), ...completeNights(DEC) };
    for (const s of ['2026-12-02', '2026-12-03', '2026-12-04', '2026-12-07']) dump[`dailyBarNights/${s}`].keptBy = 'backfill';
    Object.assign(dump['dailyBarNights/2026-12-08'], {
      keptBy: 'backfill', attempts: [1, 2, 3].map(() => ({ by: 'backfill', at: WED, status: 'partial', reason: 'splits_straddle_cap' })),
    });
    const left = makeFakeDb(dump);
    expect(left.get('dailyBarNights/2026-12-08').file).not.toBe(null); // its prices file is held
    const asked = fakeFetch({});
    const out = await run(left, asked);
    expect(splitCalls(asked)).toEqual(['2026-12-08']);
    expect(out.resumed).toEqual(['2026-12-08']);
    const night = left.get('dailyBarNights/2026-12-08');
    expect(night).toMatchObject({ status: 'complete', keptBy: 'backfill' });
    expect(night.attempts.map((a) => a.by)).toEqual(['backfill', 'backfill', 'backfill', 'cron']);
    // the facts' catch-up leaves every night the backfill kept to the backfill: none of them is taken or waits
    expect(out.facts.filter((x) => x.reason === 'older_nights_waiting')).toEqual([]);
  });
  it('a partial night older than the lookback with no stored file is left for the backfill, with no download', async () => {
    const f = makeFakeDb({ ...completeNights(DEC), 'dailyBarNights/2026-12-01': { status: 'partial', session: '2026-12-01' } });
    const fetch = fakeFetch({ '2026-12-01': bulkFile('2026-12-01') });
    const out = await run(f, fetch);
    expect(fetch.calls).toHaveLength(0);
    expect(out.nights).toEqual([{ session: '2026-12-01', outcome: 'deferred', reason: 'no_file_outside_lookback' }]);
  });
  it('a night another run finished first is reported as complete and not written again', async () => {
    const f = makeFakeDb(completeNights(DEC.slice(0, 4)));
    await run(f, fakeFetch({ '2026-12-15': bulkFile('2026-12-15') }));
    const writes = f.log.length;
    // this run read the nights before the other run completed 15 Dec
    const db = { ...f.db, getAll: async (...refs) => refs.map(() => ({ exists: false, data: () => undefined })) };
    const out = await runDailyBars({ db, apiKey: KEY, now: () => at(WED), handlerStartMs: 0, clockMs: () => 0, fetchImpl: fakeFetch({}).impl });
    expect(out.nights.find((n) => n.session === '2026-12-15')).toMatchObject({ outcome: 'complete', reason: 'already_complete' });
    expect(f.log.length).toBe(writes);
  });
  it('a failed write leaves the night partial; the next run finishes it', async () => {
    const f = makeFakeDb(completeNights(DEC.slice(0, 4)));
    const fetch = fakeFetch({ '2026-12-15': bulkFile('2026-12-15') });
    f.state.failWrites = 1;
    const out = await run(f, fetch);
    expect(out.nights[0]).toMatchObject({ outcome: 'partial', reason: 'write_failed' });
    expect(f.get('dailyBarNights/2026-12-15')).toMatchObject({ status: 'partial', reason: 'write_failed' });
    await run(f, fetch, '2026-12-16T11:15:00Z');
    expect(fetch.calls).toHaveLength(2);
    expect(f.get('dailyBarNights/2026-12-15').status).toBe('complete');
  });
});

describe('the log: one line a run (Phase 0: a failed night is seen in a one-line log)', () => {
  const linesOf = (spy) => spy.mock.calls.map((c) => c.join(' ')).filter((l) => l.startsWith('[dailyBars] run '));
  const parsed = (line) => JSON.parse(line.slice('[dailyBars] run '.length));
  it('a run that keeps a night writes one line with the night\'s outcome, never the key', async () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const f = makeFakeDb(completeNights(DEC.slice(0, 4)));
    await run(f, fakeFetch({ '2026-12-15': bulkFile('2026-12-15', { omit: ['AAPL'] }) }));
    const lines = linesOf(spy);
    expect(lines).toHaveLength(1);
    expect(parsed(lines[0])).toEqual({
      status: 'ran', target: '2026-12-15', downloads: 2, nights: [{ session: '2026-12-15', outcome: 'complete', reason: null, bars: 2484, lacked: 1 }],
      // the night is complete, but its facts wait for the nights before it (only five are held here)
      facts: DEC.map((s) => ({ session: s, outcome: 'waiting', reason: 'nights_not_complete' })),
    });
    expect(spy.mock.calls.flat().join(' ')).not.toContain(KEY);
  });
  it('a failed night is in the line with its reason', async () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const f = makeFakeDb(completeNights(DEC.slice(0, 4)));
    await run(f, fakeFetch({ '2026-12-15': { status: 402 } }));
    expect(parsed(linesOf(spy)[0]).nights).toEqual([{ session: '2026-12-15', outcome: 'failed', reason: 'http_status', bars: null, lacked: null }]);
  });
  it('a run with nothing to do, and a run outside the calendar, each still write their line', async () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
    await run(makeFakeDb(completeNights(DEC)), fakeFetch({}));
    await run(makeFakeDb(), fakeFetch({}), '2028-01-04T11:15:00Z');
    expect(linesOf(spy).map(parsed)).toEqual([
      { status: 'ran', target: '2026-12-15', downloads: 0, nights: [], facts: DEC.map((s) => ({ session: s, outcome: 'waiting', reason: 'nights_not_complete' })) },
      { status: 'calendar_missing', target: null, downloads: 0, nights: [], facts: [] },
    ]);
  });
  it('a run the store stops with a throw still writes its one line, with what it did before the throw', async () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const f = makeFakeDb(completeNights(DEC.slice(0, 4)));
    f.state.failWrites = 2; // the stock chunk's commit, then the night's own (the empty splits file writes no split)
    await expect(run(f, fakeFetch({ '2026-12-15': bulkFile('2026-12-15') }))).rejects.toThrow('UNAVAILABLE');
    expect(linesOf(spy).map(parsed)).toEqual([{ status: 'threw', target: '2026-12-15', downloads: 2, nights: [], facts: [] }]);
    expect(f.has('dailyBarFiles/2026-12-15')).toBe(true);
  });
  it('a store error carrying a key-like text never reaches any line (only the error\'s name is logged)', async () => {
    const printed = ['log', 'error', 'warn', 'info'].map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
    const out = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
    const f = makeFakeDb(completeNights(DEC.slice(0, 4)));
    f.state.failWrites = 1;
    f.state.failMessage = `UNAVAILABLE ${KEY}`;
    await run(f, fakeFetch({ '2026-12-15': bulkFile('2026-12-15') }));
    const all = [...printed.flatMap((s) => s.mock.calls), ...out.mock.calls].flat().map(String).join('\n');
    expect(all).toContain('stock writes failed');
    expect(all).not.toContain(KEY);
  });
});

describe('the mutation lens\'s survivors (run.js)', () => {
  const quiet = () => { vi.spyOn(console, 'log').mockImplementation(() => {}); vi.spyOn(console, 'error').mockImplementation(() => {}); };
  it('the ready share is taken over the 2,469 stocks: 2,223 dated and the rest absent is ready, 2,222 is not', () => {
    const absent = (n) => LIST_STOCKS.slice(0, LIST_STOCKS.length - n);
    expect(readinessOf(bulkFile('2026-12-15', { omit: absent(2223) }), '2026-12-15')).toMatchObject({ ready: true, datedStocks: 2223, staleStocks: 0, stocks: 2469 });
    expect(readinessOf(bulkFile('2026-12-15', { omit: absent(2222) }), '2026-12-15')).toMatchObject({ ready: false, datedStocks: 2222 });
  });
  it('kept rows too large for one document: the night is failed rows_too_large, nothing frozen, the refused file said', async () => {
    quiet();
    const f = makeFakeDb(completeNights(DEC.slice(0, 4)));
    const fat = bulkFile('2026-12-15', { patch: Object.fromEntries([...LIST_STOCKS, ...SECTOR_FUNDS, ...MARKET_FUNDS].map((s) => [s, { note: 'x'.repeat(300) }])) });
    const out = await run(f, fakeFetch({ '2026-12-15': fat }));
    expect(out.nights).toEqual([{ session: '2026-12-15', outcome: 'failed', reason: 'rows_too_large' }]);
    expect(f.has('dailyBarFiles/2026-12-15')).toBe(false);
    expect(f.get('dailyBarNights/2026-12-15').refused).toMatchObject({ rowCount: fat.length });
  });
  it('a file another run kept between our read and our create is the one the bars come from, never our download', async () => {
    quiet();
    const seed = makeFakeDb(completeNights(DEC.slice(0, 4)));
    await run(seed, fakeFetch({ '2026-12-15': bulkFile('2026-12-15', { patch: { MSFT: { close: 400.13 } } }) }));
    const g = makeFakeDb({ ...completeNights(DEC.slice(0, 4)), 'dailyBarFiles/2026-12-15': seed.get('dailyBarFiles/2026-12-15') });
    const realCollection = g.db.collection;
    let hidden = true; // our run reads the file as missing; the other run created it just after
    const db = { ...g.db, collection: (name) => {
      const c = realCollection(name);
      if (name !== 'dailyBarFiles') return c;
      return { ...c, doc: (id) => { const ref = c.doc(id); return { ...ref, get: async () => (hidden ? (hidden = false, { exists: false, data: () => undefined }) : ref.get()) }; } };
    } };
    await runDailyBars({ db, apiKey: KEY, now: () => at(WED), handlerStartMs: 0, clockMs: () => 0, fetchImpl: fakeFetch({ '2026-12-15': bulkFile('2026-12-15', { patch: { MSFT: { close: 999.99 } } }) }).impl });
    expect(g.get('dailyBars/MSFT_2026').bars['2026-12-15'].close).toBe(400.13);
  });
  it('a payload that is not a list: the refused file\'s row count is null, never 0', async () => {
    quiet();
    const f = makeFakeDb(completeNights(DEC.slice(0, 4)));
    await run(f, fakeFetch({ '2026-12-15': { error: 'limit' } }));
    expect(f.get('dailyBarNights/2026-12-15')).toMatchObject({ status: 'failed', reason: 'not_an_array', refused: { rowCount: null } });
  });
  it('a write-failed night says its writes and differences are not known (null), never zeros', async () => {
    quiet();
    const f = makeFakeDb(completeNights(DEC.slice(0, 4)));
    f.state.failWrites = 1;
    await run(f, fakeFetch({ '2026-12-15': bulkFile('2026-12-15') }));
    expect(f.get('dailyBarNights/2026-12-15')).toMatchObject({ status: 'partial', reason: 'write_failed', writes: null, differences: null });
  });
  it('a partial night inside the lookback is worked once a run, never again as an older one', async () => {
    quiet();
    const f = makeFakeDb(completeNights(DEC.slice(0, 4)));
    const fetch = fakeFetch({ '2026-12-15': bulkFile('2026-12-15') });
    let t = 0;
    await run(f, fetch, WED, { clockMs: () => { t += 30_000; return t; } });
    const second = await run(f, fetch, '2026-12-16T11:15:00Z');
    expect(second.resumed).toEqual([]);
    expect(second.nights.map((n) => n.session)).toEqual(['2026-12-15']);
  });
});
