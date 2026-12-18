// scripts/daily-bars-probe.test.js
//
// Beta task 5.1 — run stop 1's probe, checked by rows only (the house rule: a production script is never executed to
// check it). Every dependency is a double: no request leaves, no environment file is read.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect, vi } from 'vitest';
import { parseArgs, planOf, runProbe, summarizeEod, adjustedCheck, summarizeSplits, sessionAllowed, centralOf, shareClassSpellings, EXIT } from './daily-bars-probe.mjs';
import { bulkFile, bulkText, rowFor } from '../api/_utils/dailyBars/__fixtures__/bulkFile.js';
import { LIST_STOCKS } from '../api/_utils/dailyBars/list.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = readFileSync(path.join(HERE, 'daily-bars-probe.mjs'), 'utf8');
const KEY = 'sk-planted-probe-key-7788';
const NAME = 'Planted Holder Name';
const EMAIL = 'planted.holder@example.invalid';
const NOW = () => new Date('2026-12-17T15:00:00Z');

function vendor({ splits = [{ code: 'AAPL', date: '2026-12-16', split: '4.000000/1.000000' }], user = null, splitsText = null } = {}) {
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
    if (u.searchParams.get('type') === 'splits') {
      if (splits instanceof Error) return Promise.reject(splits);
      if (splitsText !== null) { const b = Buffer.from(splitsText); return { ok: true, status: 200, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; }
      return body(splits);
    }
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
  it('a refused argument is never echoed: a key pasted by mistake stays unprinted', async () => {
    const r = await probe(['--go', `EODHD_API_KEY=${KEY}`]);
    expect(r.code).toBe(EXIT.BAD_ARGS);
    expect(r.text).toContain('argument 2; not shown');
    expect(r.text).not.toContain(KEY.slice(0, 12));
  });
  it.each([
    ['a Saturday', '2026-12-19'], ['a holiday', '2026-12-25'], ['the future', '2027-06-01'], ['2 Jan 2026 itself (call 2 asks for it)', '2026-01-02'],
    ['a session whose file is not final yet', '2026-12-17'], ['outside the calendar', '2025-12-31'],
  ])('--session refuses %s before anything is read or asked', async (_name, session) => {
    expect(sessionAllowed(session, NOW())).toBe(false);
    const fetchImpl = vi.fn();
    const r = await probe(['--go', `--session=${session}`], { fetchImpl });
    expect(r.code).toBe(EXIT.BAD_ARGS);
    expect(r.loadEnv).not.toHaveBeenCalled();
    expect(fetchImpl).not.toHaveBeenCalled();
  });
  it('--session takes a completed session whose file is final', async () => {
    expect(sessionAllowed('2026-12-15', NOW())).toBe(true);
    const r = await probe(['--session=2026-12-15']);
    expect(r.code).toBe(EXIT.OK);
    expect(r.lines[2]).toBe('  2. whole-market file, 2026-12-15  /api/eod-bulk-last-day/US?date=2026-12-15&fmt=json');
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
    expect(r.text).toContain('not measured: two reads give the total only');
    // each whole-market file gets the adjusted-close check, the latest one included (Phase 0's premise)
    expect(r.text).toContain('2. whole-market file, 2026-12-16: adjusted close against close, our rows');
    expect(r.text).toContain('3. whole-market file, 2026-01-02: adjusted close against close, our rows');
  });
  it('--each measures each download\'s cost', async () => {
    const r = await probe(['--go', '--each']);
    const costs = JSON.parse(r.text.slice(r.text.indexOf('cost of the run by the usage counter\n') + 'cost of the run by the usage counter\n'.length));
    expect(costs.spent).toBe(300);
    expect(costs.eachStep.map((s) => s.spent)).toEqual([100, 100, 100]);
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
  it('a key echoed as a URL carries it, or as JSON escapes it, is masked too', async () => {
    const odd = 'ab+c/d=e"f\\g-1234567';
    const echoed = [{ code: 'AAPL', date: '2026-12-16', url: `api_token=${encodeURIComponent(odd)}`, raw: odd }];
    const r = await probe(['--go'], { env: { EODHD_API_KEY: odd }, fetchImpl: vendor({ splits: echoed }).impl });
    for (const form of [odd, encodeURIComponent(odd), JSON.stringify(odd).slice(1, -1)]) expect(r.text).not.toContain(form);
    expect(r.text.match(/\[key\]/g).length).toBeGreaterThanOrEqual(2);
  });
});

describe('the summaries', () => {
  const S = '2026-12-16';
  const download = (payload) => {
    const text = Array.isArray(payload) ? bulkText(payload) : JSON.stringify(payload);
    return { payload: JSON.parse(text), text, bytes: 1234, sha256: 'ab'.repeat(32), fetchedAt: '2026-12-17T15:00:01.000Z', request: '/r', readMs: 5 };
  };
  it('a whole-market file: fields, a real row and its text, share-class spellings, what the list holds and lacks, the ready check, and the fit', () => {
    const file = bulkFile(S, { omit: ['AAPL', 'SPY'], dotted: true });
    const out = summarizeEod(download(file), S);
    expect(out.file).toEqual({ rowCount: file.length, bytes: 1234, sha256: 'ab'.repeat(32) });
    expect(out.fetchedAtCentral).toBe('Dec 17, 2026, 9:00:01 AM CST');
    expect(Object.keys(out.fields)).toEqual(['adjusted_close', 'close', 'code', 'date', 'exchange_short_name', 'high', 'low', 'open', 'volume']);
    expect(out.sampleRow).toEqual(file.find((r) => r.code === 'A'));
    expect(out.sampleRowText).toBe(bulkText([file.find((r) => r.code === 'A')]).slice(1, -1));
    expect(out.shareClassCodes['BRK-B']).toEqual(['BRK.B']);
    expect(out.shareClassSpellingsInFile['BRK-B']).toEqual(['BRK.B']);
    expect(out.readiness).toMatchObject({ ready: false, fundsDated: 15, funds: 16, datedStocks: 2468 });
    expect(out.stocks).toMatchObject({ size: 2469, dated: 2468, withBar: 2468, lacked: [['AAPL', 'not_in_file']] });
    expect(out.funds).toEqual({ size: 16, withBar: 15, lacked: [['SPY', 'not_in_file']] });
    expect(out.keptRowsFitOneDocument).toBe(true);
    expect(out.datesInFile).toEqual({ [S]: file.length });
    // session 2, ruling 9 (red on session 1's code, which read fit.rowsBytes and printed nothing): the kept rows' size, measured
    const ours = file.filter((r) => LIST_STOCKS.includes(r.code.replace(/\./g, '-')) || ['XLK', 'XLV', 'XLF', 'XLE', 'XLY', 'XLP', 'XLI', 'XLB', 'XLU', 'XLRE', 'XLC', 'QQQ', 'DIA', 'IWM', 'RSP'].includes(r.code));
    expect(out.keptRowsBytes).toBe(Buffer.byteLength(`[${ours.map((r) => bulkText([r]).slice(1, -1)).join(',')}]`, 'utf8'));
    expect(out.keptRowsBytes).toBeGreaterThan(300_000);
  });
  it('a share-class spelling the map cannot read still shows, apart from "not traded" (BRKB, never mapped to BRK-B)', () => {
    const file = bulkFile(S, { omit: ['BRK-B', 'BF-B'] });
    file.push({ ...rowFor('BRK-B', S), code: 'BRKB' });
    const out = summarizeEod(download(file), S);
    expect(out.shareClassCodes['BRK-B']).toEqual([]);
    expect(out.shareClassSpellingsInFile['BRK-B']).toEqual(['BRKB']);
    expect(out.shareClassSpellingsInFile['BF-B']).toEqual([]);
  });
  it('the adjusted-close check counts our rows whose adjusted close differs, largest first; prices as text count as the job reads them', () => {
    const rows = [rowFor('AAPL', '2026-01-02', { close: 100.13, adjusted_close: 98.77 }), rowFor('MSFT', '2026-01-02', { close: 50, adjusted_close: 50 }), rowFor('NVDA', '2026-01-02', { close: 180.37, adjusted_close: 18.04 }), rowFor('XOM', '2026-01-02', { adjusted_close: null }), rowFor('CVX', '2026-01-02', { close: '75.53', adjusted_close: '75.53' }), rowFor('ZZQ1', '2026-01-02', { close: 1, adjusted_close: 2 })];
    const out = adjustedCheck(download(rows));
    expect(out).toMatchObject({ rows: 5, equal: 2, differ: 2, missing: 1 });
    expect(out.largest.map((d) => d.code)).toEqual(['NVDA', 'AAPL']);
  });
  it('times are also given in US Central', () => {
    expect(centralOf('2026-07-01T10:15:00.000Z')).toBe('Jul 1, 2026, 5:15:00 AM CDT');
    expect(centralOf(null)).toBe(null);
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

describe('shareClassSpellings: every way a share class could be spelled', () => {
  it('any one separator or none, with or without .US, in either case; never a longer code', () => {
    const codes = ['BRK-B', 'BRK/B', 'BRK.B', 'BRKB', 'BRK.B.US', 'brk.b', 'BRK-BB', 'BRK', 'XBRK.B'];
    expect(shareClassSpellings(codes.map((code) => ({ code })))['BRK-B']).toEqual(['BRK-B', 'BRK/B', 'BRK.B', 'BRKB', 'BRK.B.US', 'brk.b']);
  });
});
