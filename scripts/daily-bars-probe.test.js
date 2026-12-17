// scripts/daily-bars-probe.test.js
//
// Beta task 5.1 — run stop 1's probe, checked by rows only (the house rule: a production script is never executed to
// check it). Every dependency is a double: no request leaves, no environment file is read.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect, vi } from 'vitest';
import { parseArgs, planOf, runProbe, summarizeEod, adjustedCheck, summarizeSplits, EXIT } from './daily-bars-probe.mjs';
import { bulkFile, rowFor } from '../api/_utils/dailyBars/__fixtures__/bulkFile.js';
import { LIST_STOCKS } from '../api/_utils/dailyBars/list.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = readFileSync(path.join(HERE, 'daily-bars-probe.mjs'), 'utf8');
const KEY = 'sk-planted-probe-key-7788';
const NAME = 'Planted Holder Name';
const EMAIL = 'planted.holder@example.invalid';
const NOW = () => new Date('2026-12-17T15:00:00Z');

function vendor({ splits = [{ code: 'AAPL', date: '2026-12-16', split: '4.000000/1.000000' }], user = null } = {}) {
  let usage = 100;
  const calls = [];
  const impl = async (url) => {
    calls.push(url);
    const u = new URL(url);
    const body = (obj) => {
      const b = Buffer.from(JSON.stringify(obj));
      return { ok: true, status: 200, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) };
    };
    if (u.pathname === '/api/user') return body(user ?? { name: NAME, email: EMAIL, apiRequests: usage, dailyRateLimit: 100000, apiRequestsDate: '2026-12-17', subscriptionType: 'x' });
    usage += 100;
    if (u.searchParams.get('type') === 'splits') return splits instanceof Error ? Promise.reject(splits) : body(splits);
    const date = u.searchParams.get('date');
    return body(bulkFile(date, { omit: ['AAPL'] }));
  };
  return { impl, calls };
}
async function probe(argv, { env = { EODHD_API_KEY: KEY }, fetchImpl = vendor().impl, loadEnv = vi.fn(async () => {}) } = {}) {
  const lines = [];
  const code = await runProbe({ argv, env, fetchImpl, loadEnv, print: (l) => lines.push(l), now: NOW });
  return { code, text: lines.join('\n'), lines, loadEnv };
}

describe('the arguments: known ones only, refused before the key is looked up', () => {
  it('parses --go, --each and --session', () => {
    expect(parseArgs([])).toEqual({ ok: true, go: false, each: false, session: null });
    expect(parseArgs(['--go', '--each', '--session=2026-12-15'])).toEqual({ ok: true, go: true, each: true, session: '2026-12-15' });
  });
  it.each([['--help'], ['-h'], ['--go=yes'], ['--session=2026-12-1'], ['--session'], ['go'], ['--write']])('refuses %s', async (a) => {
    expect(parseArgs([a]).ok).toBe(false);
    const fetchImpl = vi.fn();
    const r = await probe(['--go', a], { fetchImpl });
    expect(r.code).toBe(EXIT.BAD_ARGS);
    expect(r.loadEnv).not.toHaveBeenCalled();
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

describe('without --go: the plan is printed, nothing is asked and no key is read', () => {
  it('three downloads and two usage reads, about 300 calls, for the latest completed session', async () => {
    const fetchImpl = vi.fn();
    const r = await probe([], { fetchImpl });
    expect(r.code).toBe(EXIT.OK);
    expect(r.loadEnv).not.toHaveBeenCalled();
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(r.lines[0]).toBe('daily-bars-probe: 3 downloads (ASSUMED 100 calls each, about 300) and 2 usage reads (ASSUMED 0 each). Writes nothing.');
    expect(r.lines.slice(1, 6)).toEqual([
      '  1. usage counter, before',
      '  2. whole-market file, 2026-12-16  /api/eod-bulk-last-day/US?date=2026-12-16&fmt=json',
      '  3. whole-market file, 2026-01-02  /api/eod-bulk-last-day/US?date=2026-01-02&fmt=json',
      '  4. splits file, 2026-12-16  /api/eod-bulk-last-day/US?type=splits&date=2026-12-16&fmt=json',
      '  5. usage counter, after',
    ]);
  });
  it('--each reads the counter between downloads (four reads)', () => {
    expect(planOf({ session: '2026-12-16', each: true }).map((c) => c.kind)).toEqual(['usage', 'eod', 'usage', 'eod', 'usage', 'splits', 'usage']);
  });
});

describe('with --go', () => {
  it('no key: exit 4, no request', async () => {
    const fetchImpl = vi.fn();
    const r = await probe(['--go'], { env: {}, fetchImpl });
    expect(r.code).toBe(EXIT.NO_KEY);
    expect(r.loadEnv).toHaveBeenCalledTimes(1);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
  it('the calls go in order, and the key, the holder\'s name and email are never printed', async () => {
    const v = vendor();
    const r = await probe(['--go'], { fetchImpl: v.impl });
    expect(r.code).toBe(EXIT.OK);
    expect(v.calls.map((u) => { const x = new URL(u); return `${x.pathname}?${x.searchParams.get('type') ?? ''}${x.searchParams.get('date') ?? ''}`; })).toEqual([
      '/api/user?', '/api/eod-bulk-last-day/US?2026-12-16', '/api/eod-bulk-last-day/US?2026-01-02', '/api/eod-bulk-last-day/US?splits2026-12-16', '/api/user?',
    ]);
    expect(r.text).not.toContain(KEY);
    expect(r.text).not.toContain(NAME);
    expect(r.text).not.toContain(EMAIL);
    expect(r.text).not.toContain('subscriptionType');
    expect(r.text).toContain('"spent": 300');
  });
  it('a failed download is reported and the probe goes on', async () => {
    const v = vendor({ splits: new Error(`fetch failed https://eodhd.com/api/x?api_token=${KEY}`) });
    const r = await probe(['--go'], { fetchImpl: v.impl });
    expect(r.code).toBe(EXIT.OK);
    expect(r.text).toContain('splits file, 2026-12-16: FAILED');
    expect(r.text).toContain('"reason": "request_failed"');
    expect(r.text).not.toContain(KEY);
    expect(v.calls).toHaveLength(5);
  });
  it('a key the vendor echoes into a body is masked in every printed line', async () => {
    const v = vendor({ splits: [{ code: 'AAPL', date: '2026-12-16', note: `bad token ${KEY}` }] });
    const r = await probe(['--go'], { fetchImpl: v.impl });
    expect(r.text).not.toContain(KEY);
    expect(r.text).toContain('[key]');
  });
});

describe('the summaries', () => {
  const S = '2026-12-16';
  const download = (payload) => ({ payload, bytes: 1234, sha256: 'ab'.repeat(32), fetchedAt: '2026-12-17T15:00:01.000Z', request: '/r', readMs: 5 });
  it('a whole-market file: fields, a real row, share-class spellings, what the list holds and lacks, and the fit', () => {
    const file = bulkFile(S, { omit: ['AAPL', 'SPY'], dotted: true });
    const out = summarizeEod(download(file), S);
    expect(out.file).toEqual({ rowCount: file.length, bytes: 1234, sha256: 'ab'.repeat(32) });
    expect(Object.keys(out.fields)).toEqual(['adjusted_close', 'close', 'code', 'date', 'exchange_short_name', 'high', 'low', 'open', 'volume']);
    expect(out.sampleRow).toBe(file.find((r) => r.code === 'A'));
    expect(out.shareClassCodes['BRK-B']).toEqual(['BRK.B']);
    expect(out.stocks).toMatchObject({ size: 2469, dated: 2468, withBar: 2468, lacked: [['AAPL', 'not_in_file']] });
    expect(out.funds).toEqual({ size: 16, withBar: 15, lacked: [['SPY', 'not_in_file']] });
    expect(out.keptRowsFitOneDocument).toBe(true);
    expect(out.datesInFile).toEqual({ [S]: file.length });
  });
  it('the adjusted-close check counts our rows whose adjusted close differs, largest first', () => {
    const rows = [rowFor('AAPL', '2026-01-02', { close: 100.13, adjusted_close: 98.77 }), rowFor('MSFT', '2026-01-02', { close: 50, adjusted_close: 50 }), rowFor('NVDA', '2026-01-02', { close: 180.37, adjusted_close: 18.04 }), rowFor('XOM', '2026-01-02', { adjusted_close: null }), rowFor('ZZQ1', '2026-01-02', { close: 1, adjusted_close: 2 })];
    const out = adjustedCheck(rows);
    expect(out).toMatchObject({ rows: 4, equal: 1, differ: 2, missing: 1 });
    expect(out.largest.map((d) => d.code)).toEqual(['NVDA', 'AAPL']);
  });
  it('the splits file: its fields and our rows; a non-list answer is described, not guessed', () => {
    const rows = [{ code: 'AAPL', date: S, split: '4/1' }, { code: 'ZZQ9', date: S, split: '1/10' }];
    expect(summarizeSplits(download(rows))).toMatchObject({ rowCount: 2, fields: { code: 2, date: 2, split: 2 }, ourRows: [rows[0]] });
    expect(summarizeSplits(download({ message: 'not found' }))).toMatchObject({ isArray: false, payloadType: 'object', keys: ['message'] });
  });
});

describe('the script\'s shape', () => {
  it('loads the environment only inside the go path, through loadLocalEnv, and writes nothing', () => {
    expect(SRC.match(/loadLocalEnv/g)).toHaveLength(2);
    expect(SRC).toMatch(/^    loadEnv: async \(\) => \{ await import\('\.\/loadLocalEnv\.js'\); \},$/m);
    expect(SRC).not.toMatch(/^import .*loadLocalEnv/m);
    expect(SRC).not.toMatch(/firebaseAdmin|getFirestore|writeFile|appendFile|createWriteStream|\.set\(|\.create\(|\.update\(/);
    expect(SRC).not.toMatch(/console\.(log|error|warn|info)/);
  });
  it('runs only as the entry point', () => {
    expect(SRC).toMatch(/^if \(isDirectRun\(import\.meta\.url, process\.argv\[1\]\)\) \{$/m);
  });
  it('the list it reads is the list of record', () => {
    expect(LIST_STOCKS).toHaveLength(2469);
  });
});
