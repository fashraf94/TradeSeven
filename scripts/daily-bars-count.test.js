// scripts/daily-bars-count.test.js
//
// Beta task 5.1, session 2 — the morning count (ruling 6) and the gap report (ruling 7), read-only, on an in-memory
// store filled by the backfill's own code. The script is never executed as a process (house rule).

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { runCount, parseArgs, lineOf, gapsOf, gapLines, attemptsOf, EXIT } from './daily-bars-count.mjs';
import { runBackfill } from './daily-bars-backfill.mjs';
import { makeFakeDb } from '../api/_utils/dailyBars/__fixtures__/fakeDb.js';
import { bulkFile, bulkText } from '../api/_utils/dailyBars/__fixtures__/bulkFile.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SESSIONS = ['2026-01-02', '2026-01-05', '2026-01-06', '2026-01-07', '2026-01-08', '2026-01-09'];
const SAT = () => new Date('2026-01-10T15:00:00.000Z');

/** A store as the backfill leaves it: 6 Jan refused as not ready; AAPL absent on 7 Jan; MSFT listed from 6 Jan. */
async function filledStore() {
  const files = Object.fromEntries(SESSIONS.map((s) => [s, bulkFile(s, { omit: [...(s === '2026-01-07' ? ['AAPL'] : []), ...(s < '2026-01-06' ? ['MSFT'] : [])] })]));
  files['2026-01-06'] = bulkFile('2026-01-06', { omit: ['SPY'] });
  const impl = async (url) => {
    const date = /[?&]date=(\d{4}-\d{2}-\d{2})/.exec(url)?.[1];
    const body = url.includes('/api/user?') ? { apiRequests: 0, dailyRateLimit: 100_000, extraLimit: 500 } : files[date];
    const bytes = Buffer.from(Array.isArray(body) ? bulkText(body) : JSON.stringify(body), 'utf8');
    return { ok: true, status: 200, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length) };
  };
  const fake = makeFakeDb();
  await runBackfill({ argv: ['--go'], env: { FIREBASE_PROJECT_ID: 'p', EODHD_API_KEY: 'k' }, fetchImpl: impl, loadEnv: async () => {}, getDb: async () => fake.db, print: () => {}, now: SAT, only: ['AAPL', 'MSFT', 'XLK'] });
  return fake;
}

async function count(fake, argv = []) {
  const lines = [];
  const before = fake.log.length;
  const code = await runCount({ argv, loadEnv: async () => {}, getDb: async () => fake.db, print: (l) => lines.push(l), now: SAT });
  expect(fake.log.slice(before)).toEqual([]); // read-only, every row
  return { code, lines, text: lines.join('\n') };
}

describe('the morning count: one line a night, read-only', () => {
  it('every night from 2 Jan: kept, missing by reason, the file\'s runs and refusals, the splits answer, and the facts', async () => {
    const fake = await filledStore();
    const r = await count(fake);
    expect(r.code).toBe(EXIT.OK);
    expect(r.lines).toHaveLength(SESSIONS.length);
    const [jan2, jan5, jan6, jan7, , jan9] = r.lines;
    expect(jan2).toMatch(/^2026-01-02 {2}complete · kept 2,468 of 2,469 stocks, 16 of 16 funds; missing 1 \(not_in_file 1\) · file: 1 run\(s\), refused not ready 0, failed 0, kept Jan 10, 2026, 9:00:00 AM CST; splits file not held 0 · splits: the backfill's ratio check · facts \(later reconstruction\): 0 of 2 stocks complete, 2 short \(/);
    expect(jan5).toContain('missing 1 (not_in_file 1)');
    expect(jan6).toBe('2026-01-06  failed (file_not_ready) · no bars kept · file: 1 run(s), refused not ready 1, failed 0; splits file not held 0 · splits: none recorded · facts: none (the night is not complete)');
    expect(jan7).toContain('kept 2,468 of 2,469 stocks'); // AAPL absent, MSFT now listed
    // 7 Jan follows a night not complete, so it is not scanned: every night whose window holds it waits for both
    expect(jan7).toContain('facts: not computed; 1 night(s) of the window not complete (2026-01-06); 1 night(s) of the window not scanned (2026-01-07)');
    expect(jan9).toContain('facts: not computed; 1 night(s) of the window not complete (2026-01-06); 1 night(s) of the window not scanned (2026-01-07)');
  });
  it('one night by its date', async () => {
    const fake = await filledStore();
    const r = await count(fake, ['2026-01-05']);
    expect(r.lines).toHaveLength(1);
    expect(r.lines[0]).toMatch(/^2026-01-05 {2}complete/);
    expect(r.lines[0]).toContain('facts (later reconstruction): 0 of 2 stocks complete, 2 short (too_few_sessions 1, no_bar_tonight 1)');
  });
  it('a night never kept says so', () => {
    expect(lineOf('2026-01-08', new Map())).toBe('2026-01-08  not kept (no night document)');
  });
  it('ruling 1: every run\'s line counts, a refusal before a success included', () => {
    const night = { status: 'complete', attempts: [
      { by: 'cron', status: 'failed', reason: 'file_not_ready' },
      { by: 'cron', status: 'failed', reason: 'http_status' },
      { by: 'cron', status: 'failed', reason: 'file_not_ready' },
      { by: 'cron', status: 'complete', reason: null },
    ] };
    expect(attemptsOf(night)).toEqual({ runs: 4, notReady: 2, failed: 1, splitsNotHeld: 0 });
    expect(lineOf('2026-01-08', new Map([['2026-01-08', night]]))).toContain('file: 4 run(s), refused not ready 2, failed 1; splits file not held 0');
  });
  it('ruling 1: a run that left the night partial for its splits file is counted, after the night completes too', () => {
    const night = { status: 'complete', attempts: [
      { by: 'cron', status: 'partial', reason: 'splits_file_not_ready' },
      { by: 'cron', status: 'partial', reason: 'splits_request_failed' },
      { by: 'cron', status: 'complete', reason: null },
    ], splits: { held: true, by: 'file', splits: [], rejected: [] } };
    expect(attemptsOf(night)).toEqual({ runs: 3, notReady: 0, failed: 0, splitsNotHeld: 2 });
    expect(lineOf('2026-01-08', new Map([['2026-01-08', night]]))).toContain('file: 3 run(s), refused not ready 0, failed 0; splits file not held 2 · splits: file, 0 stated');
  });
  it('a night\'s splits file and its facts count, as the nightly run leaves them', () => {
    const night = {
      status: 'complete', count: { stocks: { size: 2469, withBar: 2450, lacking: { not_in_file: 18, bad_row: 1 } }, funds: { size: 16, withBar: 16 } },
      attempts: [{ status: 'complete' }], file: { fetchedAt: '2026-12-18T10:15:00.000Z' },
      splits: { held: true, by: 'file', splits: [{ symbol: 'BFCH' }, { symbol: 'BFCHD' }], rejected: ['X'] },
      facts: { status: 'complete', reconstruction: false, count: { stocks: { size: 2469, complete: 2300, short: 169, byReason: { too_few_sessions: 100, gap_in_window: 60, no_bar_tonight: 19 } } } },
    };
    expect(lineOf('2026-12-17', new Map([['2026-12-17', night]]))).toBe('2026-12-17  complete · kept 2,450 of 2,469 stocks, 16 of 16 funds; missing 19 (not_in_file 18, bad_row 1) · file: 1 run(s), refused not ready 0, failed 0, kept Dec 18, 2026, 4:15:00 AM CST; splits file not held 0 · splits: file, 2 stated, 1 unreadable · facts: 2,300 of 2,469 stocks complete, 169 short (too_few_sessions 100, gap_in_window 60, no_bar_tonight 19)');
  });
});

describe('the gap report (ruling 7): measured, no remedy', () => {
  it('per stock: nights missing after its first bar, the longest unbroken run, the reasons; nights not complete apart', async () => {
    const fake = await filledStore();
    const r = await count(fake, ['--gaps']);
    expect(r.lines[0]).toBe('gap report: 5 complete nights; not complete: 2026-01-06');
    expect(r.lines[2]).toBe('latest complete night 2026-01-09: facts not computed');
    const row = (sym) => r.lines.find((l) => l.startsWith(`${sym}\t`));
    expect(row('AAPL')).toBe('AAPL\t2026-01-02\t1\t2\tnot_in_file 1\t2026-01-07');
    expect(row('MSFT')).toBe('MSFT\t2026-01-07\t0\t3\tnone\t'); // its first bar is 7 Jan (6 Jan is not complete)
    // 6 Jan is not complete: it is no stock's gap, but it breaks every stock's unbroken run (2 Jan to 5 Jan, then 7 to 9 Jan)
    expect(row('NVDA')).toBe('NVDA\t2026-01-02\t0\t3\tnone\t');
    expect(r.lines[1]).toBe('stocks by missing nights after their first bar: 0: 2468; 1: 1; 2-5: 0; 6-20: 0; over 20: 0; never a bar: 0');
  });
  it('a stock never with a bar is counted apart; the latest night\'s complete facts are read from its count', () => {
    const nights = new Map([
      ['2026-01-02', { status: 'complete', lacked: { ZZZ: 'not_in_file' } }],
      ['2026-01-05', { status: 'complete', lacked: { ZZZ: 'not_in_file', B: 'bad_row' }, facts: { count: { stocks: { size: 3, complete: 1 } } } }],
    ]);
    const g = gapsOf(['2026-01-02', '2026-01-05'], nights, ['A', 'B', 'ZZZ']);
    expect(g.per).toEqual([
      { symbol: 'A', first: '2026-01-02', missing: [], longest: 2, why: {} },
      { symbol: 'B', first: '2026-01-02', missing: ['2026-01-05'], longest: 1, why: { bad_row: 1 } },
      { symbol: 'ZZZ', first: null, missing: [], longest: 0, why: {} },
    ]);
    expect(gapLines(g)[1]).toBe('stocks by missing nights after their first bar: 0: 1; 1: 1; 2-5: 0; 6-20: 0; over 20: 0; never a bar: 1');
    expect(gapLines(g)[2]).toBe('latest complete night 2026-01-05: 1 of 3 stocks with every fact complete');
  });
  it('a night not complete breaks the unbroken run and is no stock\'s missing night', () => {
    const nights = new Map([
      ['2026-01-02', { status: 'complete', lacked: {} }],
      ['2026-01-05', { status: 'failed', lacked: {} }],
      ['2026-01-06', { status: 'complete', lacked: {} }],
      ['2026-01-07', { status: 'complete', lacked: {} }],
    ]);
    const g = gapsOf(['2026-01-02', '2026-01-05', '2026-01-06', '2026-01-07'], nights, ['A']);
    expect(g.per).toEqual([{ symbol: 'A', first: '2026-01-02', missing: [], longest: 2, why: {} }]);
    expect(g.notComplete).toEqual(['2026-01-05']);
  });
});

describe('the arguments and the script\'s shape', () => {
  it('known arguments only; a session must be one of the calendar from 2 Jan 2026', async () => {
    expect(parseArgs(['2026-01-05'])).toEqual({ ok: true, session: '2026-01-05', gaps: false });
    expect(parseArgs(['--gaps', '2026-01-05']).ok).toBe(false);
    const fake = makeFakeDb();
    for (const argv of [['--go'], ['2026-01-03'], ['2025-12-31'], ['sk-secret-value']]) {
      const r = await count(fake, argv);
      expect(r.code, argv[0]).toBe(EXIT.BAD_ARGS);
      expect(r.text).not.toContain('sk-secret-value');
    }
  });
  it('it reads the nights and their splits files\' two fields only: no fetch, no key, no write of any kind', () => {
    const text = readFileSync(path.join(HERE, 'daily-bars-count.mjs'), 'utf8');
    expect(text).not.toMatch(/EODHD|fetchImpl|globalThis\.fetch|api_token/);
    expect(text).not.toMatch(/\b(?:create|set|update|recordNight|recordSplits|createDayFile|createFactsDocs|extendRuns\w*|runTransaction)\s*\(/);
    expect(text).toContain("import { readNightAnswers, factsReadinessOf } from '../api/_utils/dailyBars/factsRun.js';");
    expect(text).not.toMatch(/from '\.\.\/api\/_utils\/dailyBars\/store\.js'/);
    const entry = text.slice(text.indexOf('if (isDirectRun('));
    expect(entry).toContain("await import('./loadLocalEnv.js')");
    expect(entry.indexOf('requireFirebaseCreds()')).toBeLessThan(entry.indexOf('getFirebaseAdmin()'));
  });
});
