// scripts/daily-bars-backfill.test.js
//
// Beta task 5.1, session 2 — the backfill with a faked vendor and an in-memory store (the founder's go of 17 Dec 2026:
// "resume, a refused file, a difference on a held day, and the plan-only run making no call and no write"). The
// script is never executed as a process (house rule: a production script is checked by these rows only).

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { runBackfill, parseArgs, EXIT, unmappedClassRows } from './daily-bars-backfill.mjs';
import { makeFakeDb } from '../api/_utils/dailyBars/__fixtures__/fakeDb.js';
import { bulkFile, bulkText, rowFor } from '../api/_utils/dailyBars/__fixtures__/bulkFile.js';
import { requestOf } from '../api/_utils/dailyBars/fetch.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SESSIONS = ['2026-01-02', '2026-01-05', '2026-01-06', '2026-01-07', '2026-01-08', '2026-01-09'];
const SAT = () => new Date('2026-01-10T15:00:00.000Z'); // after Friday 9 Jan's file is final: one basis for all
const KEY = 'k3y/S3CRET+x=';
const ONLY = ['AAPL', 'AGL', 'MSFT', 'HEI-A', 'XLK', 'XLV', 'SPY'];
const PROJECT = 'pd-test-project';

/** The vendor double: whole-market files by date, splits files by date (empty by default), stocks' lists by code. */
function vendor({ files = {}, lists = {}, start = 1000, listCost = 1, limit = 100_000 } = {}) {
  const usage = { apiRequests: start };
  const calls = [];
  const impl = async (url) => {
    const kind = url.includes('/api/user?') ? 'usage' : /\/api\/splits\//.test(url) ? 'list' : url.includes('type=splits') ? 'splits' : 'eod';
    const date = /[?&]date=(\d{4}-\d{2}-\d{2})/.exec(url)?.[1] ?? null;
    const code = kind === 'list' ? decodeURIComponent(/\/splits\/([^?]+)\?/.exec(url)[1]) : null;
    calls.push({ kind, date, code, url });
    let body;
    if (kind === 'usage') body = { name: 'Holder Name', email: 'holder@example.com', apiRequests: usage.apiRequests, dailyRateLimit: limit, extraLimit: 500, apiRequestsDate: '2026-01-10' };
    else if (kind === 'list') { usage.apiRequests += listCost; body = lists[code] ?? []; }
    else { usage.apiRequests += 100; body = kind === 'splits' ? (files[`splits:${date}`] ?? []) : files[date]; }
    if (body instanceof Error) throw body;
    if (body === undefined) return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) };
    const text = Array.isArray(body) ? bulkText(body) : JSON.stringify(body);
    const bytes = Buffer.from(text, 'utf8');
    return { ok: true, status: 200, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length) };
  };
  return { impl, calls, usage, of: (k) => calls.filter((c) => c.kind === k) };
}

const filesFor = (sessions = SESSIONS, patch = () => ({})) => Object.fromEntries(sessions.map((s) => [s, bulkFile(s, { patch: patch(s) })]));

async function backfill({ argv = ['--go'], fake = makeFakeDb(), v = vendor({ files: filesFor() }), now = SAT, env = { FIREBASE_PROJECT_ID: PROJECT, EODHD_API_KEY: KEY } } = {}) {
  const lines = [];
  let loaded = 0;
  const code = await runBackfill({ argv, env, fetchImpl: v.impl, loadEnv: async () => { loaded += 1; }, getDb: async () => fake.db, print: (l) => lines.push(l), now, only: ONLY });
  return { code, lines, text: lines.join('\n'), fake, v, loaded };
}

const writesTo = (fake, collection) => fake.log.filter((w) => w.path.startsWith(`${collection}/`));

describe('the plan (no --go): it reads the store and makes no request, reads no key and writes nothing', () => {
  it('prints the project id, every download (no key in it), the calls against the cap, and every document; exit 0', async () => {
    const env = new Proxy({ FIREBASE_PROJECT_ID: PROJECT }, { get: (t, k) => { if (k === 'EODHD_API_KEY') throw new Error('the key was read'); return t[k]; } });
    const r = await backfill({ argv: [], env });
    expect(r.code).toBe(EXIT.OK);
    expect(r.v.calls).toEqual([]);
    expect(r.fake.log).toEqual([]);
    expect(r.lines[0]).toBe('daily-bars-backfill: PLAN ONLY: no vendor request, no write');
    expect(r.text).toContain(`database project: ${PROJECT}`);
    expect(r.text).toContain('sessions 2026-01-02 to 2026-01-09: 6; complete already: 0; to work: 6');
    expect(r.text).toContain('prices files, one a night not held: 6 x 100 = 600 calls');
    for (const s of SESSIONS) expect(r.lines).toContain(`    ${requestOf(s)}`);
    expect(r.text).toContain('at most 1,400 calls in all'); // 600 + 5 splits files (500) + 300 lists
    expect(r.text).toContain('dailyBarFiles/{session}: created once, 6: 2026-01-02, 2026-01-05, 2026-01-06, 2026-01-07, 2026-01-08, 2026-01-09');
    expect(r.text).toContain('dailyBars/{each of 2485 symbols}_2026: one create or update each, for the nights 2026-01-02 to 2026-01-09 (6)');
    expect(r.text).toContain('dailyRiskFacts/{session}_{each of 2485 symbols}: created once, the nights 2026-01-02, 2026-01-05, 2026-01-06, 2026-01-07, 2026-01-08, 2026-01-09 (6 x 2485)');
    expect(r.text).not.toMatch(/api_token/);
    expect(r.lines[r.lines.length - 1]).toMatch(/no request made, nothing written/);
  });
  it('nights already complete are left out of the plan; a held file is not fetched again', async () => {
    const fake = makeFakeDb();
    await backfill({ fake, argv: ['--go', '--through=2026-01-06'] });
    const r = await backfill({ fake, argv: [] });
    expect(r.text).toContain('complete already: 3; to work: 3');
    expect(r.text).toContain('prices files, one a night not held: 3 x 100 = 300 calls');
    expect(r.v.calls).toEqual([]);
  });
});

describe('--go', () => {
  it('no key: exit 4, no request, nothing written', async () => {
    const r = await backfill({ env: { FIREBASE_PROJECT_ID: PROJECT } });
    expect(r.code).toBe(EXIT.NO_KEY);
    expect(r.v.calls).toEqual([]);
    expect(r.fake.log).toEqual([]);
  });
  it('the day\'s remaining allowance below the most this run could spend: exit 5, only the counter read, nothing written', async () => {
    const r = await backfill({ v: vendor({ files: filesFor(), start: 100_000 + 500 - 1_399 }) });
    expect(r.code).toBe(EXIT.OVER_ALLOWANCE);
    expect(r.v.calls.map((c) => c.kind)).toEqual(['usage']);
    expect(r.fake.log).toEqual([]);
  });
  it('the whole run: one download a night, every night complete and kept by the backfill, the scan stored, the facts for every night marked a reconstruction', async () => {
    const r = await backfill();
    expect(r.code).toBe(EXIT.OK);
    expect(r.v.calls.map((c) => c.kind)).toEqual(['usage', ...SESSIONS.map(() => 'eod'), 'usage']);
    expect(r.v.of('eod').map((c) => c.date)).toEqual(SESSIONS);
    for (const s of SESSIONS) {
      const night = r.fake.get(`dailyBarNights/${s}`);
      expect(night).toMatchObject({ status: 'complete', reason: null, keptBy: 'backfill', splits: { held: false, by: 'ratio_check' } });
      expect(night.attempts).toEqual([expect.objectContaining({ by: 'backfill', status: 'complete' })]);
      expect(night.splits.scan.indicated).toEqual([]);
      expect(night.facts).toMatchObject({ status: 'complete', reconstruction: true });
      expect(r.fake.has(`dailyBarFiles/${s}`)).toBe(true);
    }
    // 2 Jan has no session before it in the store: the scan could check no one there
    expect(r.fake.get('dailyBarNights/2026-01-02').splits.scan.unknown).toEqual([...ONLY].sort());
    expect(r.fake.get('dailyBarNights/2026-01-05').splits.scan.unknown).toEqual([]);
    expect(Object.keys(r.fake.get('dailyBars/AAPL_2026').bars)).toEqual(SESSIONS);
    expect(r.fake.get('dailyRiskFacts/2026-01-09_AAPL')).toMatchObject({ reconstruction: true, complete: false, short: ['too_few_sessions'] });
    expect(r.fake.get('dailyRiskFacts/2026-01-09_AAPL').facts.move).toMatchObject({ ok: true });
    // each stock's yearly document is created once for the batch, never once a night
    expect(writesTo(r.fake, 'dailyBars').filter((w) => w.path === 'dailyBars/AAPL_2026')).toHaveLength(1);
    expect(r.text).toContain('usage counter after:');
    expect(r.text).toContain('this run spent 600 calls');
  });
  it('resume: a second sitting fetches nothing, writes no bar, and repeats no finished night', async () => {
    const first = await backfill();
    const before = first.fake.log.length;
    const again = await backfill({ fake: first.fake });
    expect(again.code).toBe(EXIT.OK);
    expect(again.v.calls.map((c) => c.kind)).toEqual(['usage', 'usage']);
    expect(first.fake.log.slice(before)).toEqual([]);
    expect(again.text).toContain('B. ratio scan: 0 nights to scan');
    for (const s of SESSIONS) expect(again.text).toContain(`D. ${s}: facts already stored`);
  });
  it('a stop mid-run (a download that fails) and a resume that fetches only that night', async () => {
    const files = { ...filesFor(), '2026-01-07': new Error('socket hang up') };
    const first = await backfill({ v: vendor({ files }) });
    expect(first.fake.get('dailyBarNights/2026-01-07')).toMatchObject({ status: 'failed', reason: 'request_failed', keptBy: 'backfill' });
    expect(first.text).toContain('D. 2026-01-09: waiting, 1 nights of its window not complete: 2026-01-07');
    expect(first.fake.get('dailyBarNights/2026-01-06').facts).toMatchObject({ status: 'complete' });
    const second = await backfill({ fake: first.fake });
    expect(second.v.of('eod').map((c) => c.date)).toEqual(['2026-01-07']);
    const night = second.fake.get('dailyBarNights/2026-01-07');
    expect(night.status).toBe('complete');
    expect(night.attempts.map((a) => [a.by, a.status, a.reason])).toEqual([['backfill', 'failed', 'request_failed'], ['backfill', 'complete', null]]);
    expect(second.fake.get('dailyBarNights/2026-01-09').facts).toMatchObject({ status: 'complete' });
  });
  it('a refused file: the night failed as not ready, with the file\'s counts, size and hash; nothing kept from it; the facts that need it wait', async () => {
    const thin = bulkFile('2026-01-06', { omit: ['SPY'] });
    const r = await backfill({ v: vendor({ files: { ...filesFor(), '2026-01-06': thin } }) });
    expect(r.code).toBe(EXIT.OK);
    const night = r.fake.get('dailyBarNights/2026-01-06');
    expect(night).toMatchObject({ status: 'failed', reason: 'file_not_ready', readiness: { ready: false, fundsDated: 15, funds: 16 } });
    expect(night.refused).toMatchObject({ rowCount: thin.length, bytes: Buffer.byteLength(bulkText(thin)) });
    expect(night.refused.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(night.attempts).toEqual([expect.objectContaining({ by: 'backfill', status: 'failed', reason: 'file_not_ready', readiness: expect.objectContaining({ ready: false }) })]);
    expect(r.fake.has('dailyBarFiles/2026-01-06')).toBe(false);
    expect(r.fake.get('dailyBars/AAPL_2026').bars['2026-01-06']).toBeUndefined();
    expect(r.text).toContain('2026-01-06 refused: file_not_ready');
    expect(r.text).toContain('D. 2026-01-07: waiting');
    expect(r.fake.get('dailyBarNights/2026-01-05').facts).toMatchObject({ status: 'complete' });
  });
  it('a held day fetched again: the bar held is kept and the difference recorded with its fetch time (Q-11)', async () => {
    const fake = makeFakeDb();
    const held = { open: 1.11, high: 1.22, low: 1.01, close: 1.17, adjustedClose: 1.17, volume: 5, fetchedAt: '2026-01-06T12:00:00.000Z', source: 'eodhd/eod-bulk-last-day/US' };
    fake.db.collection('dailyBars').doc('AAPL_2026').create({ schemaVersion: 1, symbol: 'AAPL', year: 2026, bars: { '2026-01-05': held }, differences: {}, adjustedChanges: {}, createdAt: 'T', updatedAt: 'T' });
    const r = await backfill({ fake });
    const doc = r.fake.get('dailyBars/AAPL_2026');
    expect(doc.bars['2026-01-05']).toEqual(held);
    expect(doc.differences['2026-01-05']).toEqual([expect.objectContaining({ fetchedAt: '2026-01-10T15:00:00.000Z', fields: expect.objectContaining({ close: { kept: 1.17, later: rowFor('AAPL', '2026-01-05').close } }) })]);
    expect(r.fake.get('dailyBarNights/2026-01-05').differences).toMatchObject({ raw: 1, rawSymbols: ['AAPL'] });
    expect(r.text).toContain('A. a held day fetched again differed: [{"session":"2026-01-05","raw":["AAPL"],"adjustedOnly":0}]');
  });
  // the fixture writes prices with two decimals, as the vendor's text does, so 0.68 here (16.84 in run stop 1's AGL)
  describe('a split (1-for-25, AGL at 7 Jan, the shape of run stop 1\'s own data)', () => {
    const agl = (s) => (s < '2026-01-07'
      ? { AGL: { open: 0.66, high: 0.69, low: 0.65, close: 0.68, adjusted_close: 17 } }
      : { AGL: { open: 16.5, high: 17.2, low: 16.4, close: 16.9, adjusted_close: 16.9 } });
    const lists = { 'AGL.US': [{ date: '2026-01-07', split: '1.000000/25.000000' }] };
    it('the scan flags it, the stock\'s list is fetched once (its cost measured), the exact ratio kept, the facts restated', async () => {
      const r = await backfill({ v: vendor({ files: filesFor(SESSIONS, agl), lists }) });
      expect(r.code).toBe(EXIT.OK);
      expect(r.fake.get('dailyBarNights/2026-01-07').splits.scan.indicated).toEqual(['AGL']);
      expect(r.v.calls.map((c) => c.kind)).toEqual(['usage', ...SESSIONS.map(() => 'eod'), 'usage', 'list', 'usage', 'usage']);
      expect(r.v.of('list')[0].url).toContain('/api/splits/AGL.US?from=2026-01-02&to=2026-01-09');
      expect(r.text).toContain('C. the first per-stock splits list cost 1 call(s) by the usage counter (ASSUMED 1)');
      expect(r.text).toContain('  AGL 2026-01-07 1.000000/25.000000 (ratio 0.04)');
      expect(r.fake.get('dailySplitFiles/symbol_AGL_2026-01-02_2026-01-09')).toMatchObject({ kind: 'symbol', symbol: 'AGL' });
      expect(r.fake.get('dailyBars/AGL_2026').splits['2026-01-07']).toMatchObject({ ratio: 0.04, split: '1.000000/25.000000' });
      // the stored bars are never changed
      expect(r.fake.get('dailyBars/AGL_2026').bars['2026-01-06'].close).toBe(0.68);
      const move = r.fake.get('dailyRiskFacts/2026-01-07_AGL').facts.move;
      expect(move).toMatchObject({ ok: true, priorClose: 0.68 / 0.04, value: 16.9 / (0.68 / 0.04) - 1 });
      expect(move.priorClose).toBeCloseTo(17, 12);
      expect(move.value).toBeCloseTo(-0.00588, 5); // not +2,385%
      expect(move.restated).toEqual([expect.objectContaining({ date: '2026-01-07', ratio: 0.04 })]);
    });
    it('a flagged date the vendor states no split for: its facts say split_in_window', async () => {
      const r = await backfill({ v: vendor({ files: filesFor(SESSIONS, agl), lists: { 'AGL.US': [] } }) });
      expect(r.text).toContain('AGL 2026-01-07: no_vendor_split_at_date');
      expect(r.fake.get('dailyRiskFacts/2026-01-07_AGL').facts.move).toMatchObject({ ok: false, reason: 'split_in_window', date: '2026-01-07' });
    });
    it('a list that costs other than 1 call: exit 6, nothing more fetched, no facts', async () => {
      const r = await backfill({ v: vendor({ files: filesFor(SESSIONS, agl), lists, listCost: 2 }) });
      expect(r.code).toBe(EXIT.COST_DIFFERS);
      expect(r.v.of('list')).toHaveLength(1);
      expect(writesTo(r.fake, 'dailyRiskFacts')).toEqual([]);
    });
    it('more flagged stocks than the cap: exit 7, no list fetched, no facts', async () => {
      const r = await backfill({ argv: ['--go', '--split-cap=0'], v: vendor({ files: filesFor(SESSIONS, agl), lists }) });
      expect(r.code).toBe(EXIT.SPLIT_CAP);
      expect(r.v.of('list')).toEqual([]);
      expect(writesTo(r.fake, 'dailyRiskFacts')).toEqual([]);
    });
  });
  it('two sittings on two bases: the night between them gets its splits file (the ratio check cannot speak across)', async () => {
    const fake = makeFakeDb();
    const thursday = () => new Date('2026-01-08T15:00:00.000Z'); // its files' basis: 7 Jan
    const first = await backfill({ fake, now: thursday });
    expect(first.v.of('eod').map((c) => c.date)).toEqual(SESSIONS.slice(0, 4));
    const second = await backfill({ fake });
    expect(second.v.of('eod').map((c) => c.date)).toEqual(['2026-01-08', '2026-01-09']);
    expect(second.v.of('splits').map((c) => c.date)).toEqual(['2026-01-08']);
    expect(fake.get('dailyBarNights/2026-01-08').splits).toMatchObject({ held: true, by: 'file' });
    expect(fake.get('dailyBarNights/2026-01-09').splits).toMatchObject({ held: false, by: 'ratio_check' });
    expect(fake.get('dailyRiskFacts/2026-01-09_AAPL').facts.move).toMatchObject({ ok: true });
  });
  it('ruling 8: a code that spells one of our share classes without being read as it is reported with its row; no mapping changes', async () => {
    const files = filesFor();
    files['2026-01-05'] = [...files['2026-01-05'], rowFor('HEIA', '2026-01-05', { close: 123.45 })];
    const r = await backfill({ v: vendor({ files }) });
    const line = r.lines.find((l) => l.startsWith('ruling 8:'));
    expect(line).toContain('"HEIA":{"ourClass":"HEI-A","nights":1,"sameCloseAsOurClass":0');
    expect(line).toContain('"close":123.45');
    expect(r.fake.get('dailyBars/HEI-A_2026').bars['2026-01-05'].close).toBe(rowFor('HEI-A', '2026-01-05').close);
    expect(unmappedClassRows([rowFor('HEI-A', 'd'), rowFor('HEI.A', 'd')], 'd')).toEqual([]);
  });
  it('never prints the key (as written, URL-encoded or JSON-escaped), the holder\'s name or email', async () => {
    const files = { ...filesFor(), '2026-01-08': new Error(`boom ${KEY} ${encodeURIComponent(KEY)}`) };
    const r = await backfill({ v: vendor({ files }) });
    for (const secret of [KEY, encodeURIComponent(KEY), JSON.stringify(KEY).slice(1, -1), 'Holder Name', 'holder@example.com']) expect(r.text).not.toContain(secret);
    expect(r.text).toContain('usage counter before: {"apiRequests":1000,"dailyRateLimit":100000,"apiRequestsDate":"2026-01-10","extraLimit":500}');
  });
});

describe('the arguments', () => {
  it('known ones only; a refused one is never echoed', async () => {
    expect(parseArgs(['--go', '--through=2026-03-02', '--split-cap=12', '--straddle-cap=0'])).toEqual({ ok: true, go: true, through: '2026-03-02', splitCap: 12, straddleCap: 0 });
    const r = await backfill({ argv: ['--go', KEY] });
    expect(r.code).toBe(EXIT.BAD_ARGS);
    expect(r.text).not.toContain(KEY);
    expect(r.loaded).toBe(0);
  });
  it('--through must be a completed session from 2 Jan 2026', async () => {
    for (const bad of ['--through=2025-12-31', '--through=2026-01-03', '--through=2026-01-12']) {
      const r = await backfill({ argv: ['--go', bad] });
      expect(r.code, bad).toBe(EXIT.BAD_ARGS);
      expect(r.v.calls).toEqual([]);
    }
  });
});

describe('the script\'s shape', () => {
  const text = readFileSync(path.join(HERE, 'daily-bars-backfill.mjs'), 'utf8');
  const entry = text.slice(text.indexOf('if (isDirectRun('));
  it('the entry point passes no narrowed list, loads the settings through loadLocalEnv, and checks them before opening the database', () => {
    expect(entry).not.toMatch(/\bonly\b/);
    expect(entry).toContain("await import('./loadLocalEnv.js')");
    expect(entry.indexOf('requireFirebaseCreds()')).toBeLessThan(entry.indexOf('getFirebaseAdmin()'));
    expect(entry).toContain('process.stdout.write');
  });
  it('the key is read once, inside the --go path; the account\'s fields are never named', () => {
    expect([...text.matchAll(/EODHD_API_KEY/g)]).toHaveLength(2); // the read, and its "not set" line
    expect(text).toContain('const apiKey = args.go ? env.EODHD_API_KEY : null;');
    expect(text).not.toMatch(/\.name\b|\.email\b/);
  });
});
