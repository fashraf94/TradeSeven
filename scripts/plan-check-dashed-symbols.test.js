// scripts/plan-check-dashed-symbols.test.js
//
// Does the earnings calendar know the three dashed symbols (scripts/plan-check-dashed-symbols.mjs), run with a made-up
// vendor only: the script itself is NEVER executed here, and no request leaves this file. The founder runs it by hand at
// a later stop. What these rows hold: one request a symbol and three in all; it prints only whether a date came back,
// never a date, an address or the key; it opens no database and writes nothing; and nothing in it runs on import.

import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runDashed, EXIT, DASHED_SYMBOLS, WINDOW_DAYS } from './plan-check-dashed-symbols.mjs';
import { EARNINGS_UNKNOWN_SYMBOLS } from '../api/_utils/planWakes/earnings.js';
import { importSpecifiersOf, stripComments } from '../api/_utils/filmRoom/__fixtures__/jsSource.js';

const KEY = 'PLANTED-KEY-do-not-print-4477';
const NOW = Date.parse('2026-12-23T15:00:00.000Z');
const FROM = '2026-08-25'; // 120 days before
const TO = '2027-04-22'; // 120 days after
const PLANTED_DATES = ['2026-12-03', '2027-03-04'];
const rows = (list) => ({ ok: true, status: 200, json: async () => list });
const rowOf = (code, date) => ({ code, report_date: date, date: '2026-10-31', before_after_market: 'AfterMarket', actual: 4.77, estimate: 2.2, note: 'PLANTED-VENDOR-TEXT' });
const symbolAsked = (url) => new URL(url).searchParams.get('symbols');

/** The script's asking, with a vendor that answers by the symbol asked. */
async function go(opts = {}) {
  const { argv = [], answerOf = () => rows([]), now = NOW } = opts;
  // a key that is handed in as `undefined` is no key: only a call that names none gets the planted one
  const key = Object.hasOwn(opts, 'key') ? opts.key : KEY;
  const printed = [];
  const asked = [];
  const deps = {
    loadEnv: vi.fn(async () => {}),
    keyOf: vi.fn(() => key),
    fetchImpl: vi.fn(async (url, ...rest) => { asked.push({ url: String(url), rest }); return answerOf(symbolAsked(String(url)), String(url)); }),
    print: (l) => printed.push(l),
    now: () => new Date(now),
  };
  return { code: await runDashed({ argv, ...deps }), printed, asked, deps };
}
/** A vendor that knows GEF-B (two dates), knows nothing of MKC-V, and answers HEI-A with another company's row. */
const mixed = (symbol) => {
  if (symbol === 'GEF-B.US') return rows(PLANTED_DATES.map((d) => rowOf('GEF-B.US', d)));
  if (symbol === 'MKC-V.US') return rows([]);
  return rows([rowOf('AAPL.US', '2027-01-28')]);
};

describe('the three dashed symbols, asked of the earnings calendar', () => {
  it('the three are the three the wake reads as "earnings unknown"', () => {
    expect([...DASHED_SYMBOLS]).toEqual([...EARNINGS_UNKNOWN_SYMBOLS]);
    expect([...DASHED_SYMBOLS]).toEqual(['GEF-B', 'MKC-V', 'HEI-A']);
    expect(Object.isFrozen(DASHED_SYMBOLS)).toBe(true);
    expect(EXIT).toEqual({ OK: 0, FAILED: 1, BAD_ARGS: 2, NO_KEY: 5 });
  });
  it('exactly one request a symbol, three in all, each naming only that symbol, for 120 days back and ahead', async () => {
    const { code, asked, deps } = await go({ answerOf: mixed });
    expect(code).toBe(EXIT.OK);
    expect(asked).toHaveLength(3);
    expect(deps.fetchImpl).toHaveBeenCalledTimes(3);
    expect(asked.map((a) => symbolAsked(a.url))).toEqual(['GEF-B.US', 'MKC-V.US', 'HEI-A.US']);
    for (const [i, a] of asked.entries()) {
      const url = new URL(a.url);
      // the form's own earnings read, at the vendor's own address, over https
      expect(`${url.protocol}//${url.host}${url.pathname}`).toBe('https://eodhd.com/api/calendar/earnings');
      expect([...url.searchParams.keys()].sort()).toEqual(['api_token', 'fmt', 'from', 'symbols', 'to']);
      expect([url.searchParams.get('from'), url.searchParams.get('to'), url.searchParams.get('fmt')]).toEqual([FROM, TO, 'json']);
      // no other symbol rides along: not the other two, and no list
      expect(url.searchParams.get('symbols')).not.toContain(',');
      for (const other of DASHED_SYMBOLS.filter((_, j) => j !== i)) expect(a.url).not.toContain(other);
      // nothing but the address is handed to the request: no body, no header
      expect(a.rest).toEqual([]);
    }
    expect(WINDOW_DAYS).toEqual({ back: 120, ahead: 120 });
  });
  it('the window follows the clock', async () => {
    const { asked } = await go({ now: Date.parse('2027-02-01T15:00:00.000Z') });
    const url = new URL(asked[0].url);
    expect([url.searchParams.get('from'), url.searchParams.get('to')]).toEqual(['2026-10-04', '2027-06-01']);
  });
  it('it prints whether a date came back for each, and nothing else', async () => {
    const { printed } = await go({ answerOf: mixed });
    expect(printed).toEqual([
      `the earnings calendar, asked about 3 symbols, one request each, for ${FROM} to ${TO}:`,
      'GEF-B   a date came back',
      'MKC-V   no date came back',
      // a row of another company in the answer is not this symbol's date
      'HEI-A   no date came back',
    ]);
  });
  it('never a date from the vendor\'s rows, never the request address, never the key, never a vendor\'s word', async () => {
    const { printed, asked } = await go({ answerOf: mixed });
    // the row stands on a vendor that was handed the key and answered with dates
    expect(asked.every((a) => new URL(a.url).searchParams.get('api_token') === KEY)).toBe(true);
    const all = printed.join('\n');
    for (const never of [KEY, 'PLANTED', ...PLANTED_DATES, '2027-01-28', '2026-10-31', 'AfterMarket', '4.77', '2.2', 'http', 'eodhd', 'api_token', '.US', 'AAPL']) expect(all, never).not.toContain(never);
    // the only days printed are the window's own two, in the first line
    expect(all.match(/\d{4}-\d{2}-\d{2}/g)).toEqual([FROM, TO]);
    expect(printed.slice(1).join('\n')).not.toMatch(/\d{4}/);
  });
  it.each([
    ['a row whose date is not a day', [{ code: 'GEF-B.US', report_date: 'soon' }]],
    ['a row with no date', [{ code: 'GEF-B.US' }]],
    ['a row with no code', [{ report_date: '2026-12-03' }]],
    ['an empty answer', []],
  ])('%s is "no date came back"', async (_name, list) => {
    const { printed } = await go({ answerOf: () => rows(list) });
    expect(printed.slice(1)).toEqual(['GEF-B   no date came back', 'MKC-V   no date came back', 'HEI-A   no date came back']);
  });
  it('planted: the same vendor with a dated row for each symbol prints "a date came back" three times', async () => {
    const { printed } = await go({ answerOf: (symbol) => rows([rowOf(symbol, '2026-12-03')]) });
    expect(printed.slice(1)).toEqual(['GEF-B   a date came back', 'MKC-V   a date came back', 'HEI-A   a date came back']);
  });
});

describe('a read that fails prints the reader\'s code only', () => {
  const failing = (how) => (symbol) => (symbol === 'MKC-V.US' ? how() : rows([rowOf(symbol, '2026-12-03')]));
  it.each([
    ['the vendor answers 503', () => ({ ok: false, status: 503, json: async () => ({ message: 'PLANTED vendor error text' }) }), 'http_503'],
    ['the vendor answers 401', () => ({ ok: false, status: 401, json: async () => ({}) }), 'http_401'],
    ['no answer at all', () => undefined, 'http_none'],
    ['an answer that is not a list', () => ({ ok: true, status: 200, json: async () => ({ message: 'PLANTED not a list' }) }), 'unreadable'],
    ['the request throws', () => { throw new Error(`PLANTED request to https://eodhd.com/api/calendar/earnings?api_token=${KEY} failed`); }, 'network'],
    ['the request times out', () => { throw Object.assign(new Error('PLANTED timed out'), { name: 'TimeoutError' }); }, 'timeout'],
    ['the request is aborted', () => { throw Object.assign(new Error('PLANTED aborted'), { name: 'AbortError' }); }, 'timeout'],
    ['the answer\'s body cannot be read', () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('PLANTED Unexpected token < in JSON'); } }), 'network'],
  ])('%s: "not read" with its code, the other two are still asked, and nothing of the failure is printed', async (_name, how, codeWord) => {
    const { code, printed, asked } = await go({ answerOf: failing(how) });
    expect(code).toBe(EXIT.OK);
    expect(asked).toHaveLength(3);
    expect(printed.slice(1)).toEqual(['GEF-B   a date came back', `MKC-V   not read (${codeWord})`, 'HEI-A   a date came back']);
    const all = printed.join('\n');
    for (const never of [KEY, 'PLANTED', 'https://', 'api_token', 'Unexpected']) expect(all).not.toContain(never);
  });
  it.each([
    ['words', 'PLANTED status words'],
    ['two digits', 99],
    ['four digits', 5031],
    ['an object', { text: 'PLANTED' }],
  ])('a status that is not three digits (%s) prints as "failed", never as it came', async (_name, status) => {
    const { printed } = await go({ answerOf: failing(() => ({ ok: false, status, json: async () => ({}) })) });
    expect(printed[2]).toBe('MKC-V   not read (failed)');
    expect(printed.join('\n')).not.toContain('PLANTED');
  });
});

describe('what it refuses', () => {
  it.each([['left out', undefined], ['empty', ''], ['null', null], ['a number', 7]])('a vendor key that is %s: its own exit code, and no request', async (_name, key) => {
    const { code, printed, asked, deps } = await go({ key });
    expect(code).toBe(EXIT.NO_KEY);
    expect(code).toBe(5);
    expect(printed).toEqual(['plan-check-dashed-symbols: no vendor key is set']);
    expect(asked).toEqual([]);
    expect(deps.fetchImpl).not.toHaveBeenCalled();
    // the key is looked for after the local settings were loaded
    expect(deps.loadEnv).toHaveBeenCalledTimes(1);
  });
  it.each([[['GEF-B']], [['--all']], [['AAPL', 'MSFT']], [['']]])('an argument %j is refused: nothing is loaded, no key is read and nothing is asked', async (argv) => {
    const { code, printed, asked, deps } = await go({ argv });
    expect(code).toBe(EXIT.BAD_ARGS);
    expect(printed).toEqual(['plan-check-dashed-symbols: it takes no argument']);
    expect(asked).toEqual([]);
    expect(deps.loadEnv).not.toHaveBeenCalled();
    expect(deps.keyOf).not.toHaveBeenCalled();
    expect(deps.fetchImpl).not.toHaveBeenCalled();
  });
  it('planted: with no argument and a key, the three requests are made', async () => {
    const { code, asked, deps } = await go();
    expect(code).toBe(EXIT.OK);
    expect(asked).toHaveLength(3);
    expect(deps.keyOf).toHaveBeenCalledTimes(1);
  });
});

describe('by its own text', () => {
  const file = path.join(path.dirname(fileURLToPath(import.meta.url)), 'plan-check-dashed-symbols.mjs');
  const text = readFileSync(file, 'utf8');
  const code = stripComments(text, file);
  it('it imports the form\'s earnings read and nothing that opens a database', () => {
    expect(importSpecifiersOf(text, file).sort()).toEqual(['../api/_utils/sharedResearch/formMarket.js', './loadLocalEnv.js', 'node:path', 'node:process', 'node:url']);
    expect(code).not.toMatch(/firebase|firestore|getDb|collection\s*\(|runTransaction/i);
  });
  it('it writes nothing: no store write and no file write', () => {
    expect(code).not.toMatch(/\.(?:set|update|create|delete|add|commit)\s*\(|writeFile|appendFile|createWriteStream|node:fs/);
  });
  it('the key is read in one place, and the network is reached in one place: both behind the "run directly" test', () => {
    expect(code.match(/process\.env/g)).toHaveLength(1);
    expect(code).toContain('keyOf: () => process.env.EODHD_API_KEY,');
    expect(code.match(/fetch\s*\(/g)).toHaveLength(1);
    expect(code).toContain('fetchImpl: (url, opts) => globalThis.fetch(url, opts),');
    const guardAt = code.indexOf('if (isDirectRun(import.meta.url, process.argv[1])) {');
    expect(guardAt).toBeGreaterThan(0);
    expect(code.indexOf('process.env')).toBeGreaterThan(guardAt);
    expect(code.indexOf('globalThis.fetch')).toBeGreaterThan(guardAt);
    // the key is never printed by the script's own text either: its only prints are fixed words, a symbol and a code
    expect(code).not.toMatch(/print\([^)]*apiKey/);
  });
  it('nothing in it runs on import: the one call of the asking sits behind the "run directly" test, and importing it makes no request', async () => {
    expect(code.match(/runDashed\s*\(/g)).toHaveLength(2);
    expect(code).toMatch(/if \(isDirectRun\(import\.meta\.url, process\.argv\[1\]\)\) \{\s*runDashed\(/);
    const net = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => { throw new Error('no request may leave this file'); });
    const exitBefore = process.exitCode;
    try {
      vi.resetModules();
      const fresh = await import('./plan-check-dashed-symbols.mjs');
      await new Promise((r) => setTimeout(r, 20));
      expect(typeof fresh.runDashed).toBe('function');
      expect(net).not.toHaveBeenCalled();
      expect(process.exitCode).toBe(exitBefore);
    } finally {
      net.mockRestore();
    }
  });
});
