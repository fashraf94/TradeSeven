// scripts/bench/nightly-save/nightlySave.test.js
//
// The bench's nightly save, against fakes for every network call: bars, the results calendar and Exa. No row sends
// anything. The night used is Monday 7 December 2026 on the calendar of record.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { getApps } from 'firebase-admin/app';
import { getSessionForDate } from '../../../api/_utils/marketSchedule.js';
import { importSpecifiersOf, opaqueImportsOf, resolveImport } from '../../../api/_utils/filmRoom/__fixtures__/jsSource.js';
import { writeVerbGrep } from '../../experiments/directions-paper-test/lib.mjs';
import { ALL_SYMBOLS, STOCKS, hashHolds, priorSession, sessionsAfter, sessionsBefore, windowOf } from './night.mjs';
import { benchDirOf, inputsFile, liveExperiments, outcomeFile, readJson, savedNights, takeLock, verifyAll, writeOnce } from './store.mjs';
import { fakeCalendarRow, fakeWorld, runSearches } from './sources.mjs';
import { gitState, parseArgs, readKeys, saveRun } from './run.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..', '..', '..');
const N = '2026-12-07';
const SLOW = 120_000;
/** An instant `hours` after a session's close (2.5: settled, and still the same UTC date). */
const at = (night, hours = 2.5) => getSessionForDate(night).closeMs + hours * 3_600_000;
const KEYS = () => ({ EODHD_API_KEY: 'test-not-a-key', EXA_API_KEY: 'test-not-a-key', leaks: () => [] });
const NOBODY = () => ({ known: true, running: [] });

let dirs = [];
const tmp = () => { const d = mkdtempSync(path.join(os.tmpdir(), 'ft-bench-test-')); dirs.push(d); return d; };
const runAt = (dir, nowMs, world, extra = {}) => saveRun({
  dir, nowMs, clock: () => nowMs, keys: KEYS, request: world.request, calendarFetch: world.calendarFetch, exaFetch: world.exaFetch, live: NOBODY, head: HEAD, ...extra,
});
const HEAD = { gitHead: 'a'.repeat(40), gitBranch: 'test-branch', benchCodeAsCommitted: false };
const night = (dir, n = N) => readJson(inputsFile(dir, n));

beforeEach(() => { vi.spyOn(console, 'log').mockImplementation(() => {}); });
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
  dirs = [];
});

describe('the night file holds nothing from after the night', () => {
  it('a bar dated after the night, planted in every series, never reaches the file', async () => {
    const dir = tmp();
    const future = sessionsAfter(N, 1)[0];
    const world = fakeWorld({ night: N, movers: { AAPL: -9 }, futureBar: future });
    expect((await runAt(dir, at(N), world)).status).toBe('saved');
    const file = night(dir);
    expect(JSON.stringify({ stocks: file.stocks, market: file.market })).not.toContain(future);
    for (const row of [...Object.values(file.stocks), file.market.spy, ...file.market.sectorFunds]) {
      expect(row.status).toBe('ok');
      expect(row.date).toBe(N);
      expect(row.volume).not.toBe(1); // the planted bar's
    }
    expect(file.picks.picked.map((p) => p.symbol)).toEqual(['AAPL']);
    expect(hashHolds(file)).toBe(true);
    // the numbers: rank among the last 250 (1 = largest), the 20-session average with tonight left out, closes kept apart
    const raw = (await world.request('AAPL', { from: '2025-11-01', to: N })).filter((r) => r.date <= N).reverse();
    const prev20 = raw.slice(-21, -1).map((r) => r.volume);
    const avg = prev20.reduce((x, y) => x + y, 0) / 20;
    expect(file.stocks.AAPL).toMatchObject({ moveRank: 1, movesCounted: 250, volumesCounted: 250, volume: raw.at(-1).volume, avgVolume20: avg, volumeRatio: raw.at(-1).volume / avg });
    expect(file.stocks.AAPL.movePct).toBeCloseTo(-9, 9);
    expect(file.stocks.AAPL.adjustedClose).toBe(raw.at(-1).adjusted_close);
    expect(file.stocks.AAPL.rawClose).toBe(raw.at(-1).close);
    expect(file.stocks.AAPL.rawClose).not.toBe(file.stocks.AAPL.adjustedClose);
  }, SLOW);

  it('outcome.json is written only once ten sessions have closed, in its own file, never inside inputs.json', async () => {
    const dir = tmp();
    const ten = sessionsAfter(N, 10);
    await runAt(dir, at(N), fakeWorld({ night: N }));
    const r9 = await runAt(dir, at(ten[8]), fakeWorld({ night: ten[8] }));
    expect(r9.outcomes).toEqual([]);
    expect(existsSync(outcomeFile(dir, N))).toBe(false);
    const r10 = await runAt(dir, at(ten[9]), fakeWorld({ night: ten[9] }));
    expect(r10.outcomes.map((o) => o.night)).toEqual([N]);
    const out = readJson(outcomeFile(dir, N));
    expect(out.sessions).toEqual(ten);
    expect(Object.keys(out.closes)).toEqual([...ALL_SYMBOLS]);
    expect(out.closes.SPY.map((c) => c.date)).toEqual([N, ...ten]);
    expect(out.missing).toEqual({});
    expect(hashHolds(out)).toBe(true);
    const inputs = night(dir);
    expect(Object.keys(inputs)).not.toContain('closes');
    const bars = JSON.stringify({ stocks: inputs.stocks, market: inputs.market });
    for (const d of ten) expect(bars).not.toContain(d);
  }, SLOW);
});

describe('picks and searches', () => {
  it('a quiet night writes a file with no picks and makes no search', async () => {
    const dir = tmp();
    const world = fakeWorld({ night: N });
    expect((await runAt(dir, at(N), world)).status).toBe('saved');
    const file = night(dir);
    expect(file.picks).toEqual({ picked: [], overLimit: [] });
    expect(file.searches.requests).toEqual([]);
    expect(file.run.totalUsd).toBe(0);
    expect(world.counts).toEqual({ bars: ALL_SYMBOLS.length, calendar: 1, exa: 0 });
    expect(savedNights(dir)).toEqual([N]); // an empty library saves tonight only
  }, SLOW);

  it('change 1: a name picked only for a report after tonight\'s close gets a results query; its news query stays', async () => {
    const dir = tmp();
    const prior = priorSession(N);
    const world = fakeWorld({ night: N, movers: { MSFT: 8 }, results: [fakeCalendarRow('AVGO', N, 'AfterMarket'), fakeCalendarRow('MSFT', N, 'AfterMarket'), fakeCalendarRow('NVDA', N, 'BeforeMarket'), fakeCalendarRow('AMZN', prior, 'AfterMarket'), fakeCalendarRow('AAPL', N, null)] });
    await runAt(dir, at(N), world);
    const file = night(dir);
    const bySym = Object.fromEntries(file.picks.picked.map((p) => [p.symbol, p]));
    expect(bySym.AVGO.reasons).toEqual(['results_after_close']);
    expect(bySym.MSFT.reasons).toEqual(['move', 'results_after_close']);
    expect(bySym.NVDA.reasons).toEqual(['results_before_open']);
    expect(bySym.AMZN.reasons).toEqual(['results_after_prior_close']);
    expect(bySym.AAPL).toBeUndefined(); // untimed: kept in the file, never a pick
    expect(file.results.listed.find((r) => r.symbol === 'AAPL').when).toBe('untimed');
    const q = Object.fromEntries(file.searches.requests.map((r) => [`${r.symbol}-${r.kind}`, r.query]));
    expect(q['AVGO-results']).toBe('Broadcom Inc (AVGO) earnings results December 7, 2026');
    expect(q['AVGO-news']).toBe('Broadcom Inc (AVGO) news');
    expect(q['MSFT-why']).toMatch(/^Why did .* \(MSFT\) stock rise 8\.0% on December 7, 2026$/);
    expect(q['NVDA-why']).toBeDefined();
    expect(readFileSync(path.join(dir, 'LATEST.md'), 'utf8')).toContain('reports after this close');
  }, SLOW);

  it('every result is kept as returned, an undated one marked, with the exact query, window, time and cost', async () => {
    const dir = tmp();
    await runAt(dir, at(N), fakeWorld({ night: N, movers: { AAPL: -9 } }));
    const file = night(dir);
    const [a] = file.searches.requests;
    // from 00:00 Eastern on the prior session (Friday 4 December) through 23:59:59.999 Eastern on the night
    expect(windowOf(priorSession(N), N)).toEqual({ startPublishedDate: '2026-12-04T05:00:00.000Z', endPublishedDate: '2026-12-08T04:59:59.999Z' });
    expect(a.body).toEqual({ query: a.query, type: 'auto', numResults: 10, startPublishedDate: '2026-12-04T05:00:00.000Z', endPublishedDate: '2026-12-08T04:59:59.999Z', contents: { text: { maxCharacters: 1000 }, highlights: true } });
    expect(a.response.results).toHaveLength(10);
    expect(a.marks.filter((m) => m.noDate).map((m) => m.i)).toEqual([7]);
    expect(a.response.results[7].publishedDate).toBeUndefined();
    expect(a).toMatchObject({ outcome: 'ok', costUsd: 0.007, requestedAt: new Date(at(N)).toISOString() });
    // the run record: the code that ran, the requests made, the cost, the hash
    expect(file.run).toMatchObject({ ...HEAD, node: process.version, scriptVersion: '1.0.0', totalUsd: 0.014, requests: { prices: ALL_SYMBOLS.length, pricesFailed: [], calendar: 1, searchesSent: 2, searchesFailed: 0, searchesRefused: 0 } });
    expect(file.run.contentSha256).toMatch(/^[0-9a-f]{64}$/);
    const real = gitState();
    expect(real.gitHead).toMatch(/^[0-9a-f]{40}$/);
    expect(typeof real.benchCodeAsCommitted).toBe('boolean');
  }, SLOW);
});

describe('the caps', () => {
  const fifteenMovers = (n) => Object.fromEntries(STOCKS.slice(0, n).map((s, i) => [s, 5 + i]));

  it('twenty movers: fifteen picks, the most unusual first, and thirty searches', async () => {
    const dir = tmp();
    const world = fakeWorld({ night: N, movers: fifteenMovers(20) });
    await runAt(dir, at(N), world);
    const file = night(dir);
    expect(file.picks.picked.map((p) => p.symbol)).toEqual(STOCKS.slice(5, 20).reverse());
    expect(file.picks.overLimit).toEqual(STOCKS.slice(0, 5).reverse());
    expect(world.counts.exa).toBe(30);
    expect(file.run.requests.searchesSent).toBe(30);
  }, SLOW);

  it('the request cap holds at thirty even for a longer plan', async () => {
    vi.stubEnv('EXA_API_KEY', 'test-not-a-key');
    const plan = Array.from({ length: 32 }, (_, i) => ({ label: `S${String((i >> 1) + 1).padStart(2, '0')}-${i % 2 ? 'B' : 'A'}`, symbol: `X${i >> 1}`, kind: i % 2 ? 'news' : 'why', query: `q${i}` }));
    const world = fakeWorld({ night: N, usdText: 0.001, usdPlain: 0.001 });
    const s = await runSearches({ plan, window: windowOf(priorSession(N), N), exaFetch: world.exaFetch, leaks: () => [], now: () => 0 });
    expect(world.counts.exa).toBe(30);
    expect(s.attempted).toBe(30);
    expect(s.requests[30].outcome).toBe('refused_by_cap');
    expect(s.requests[31].outcome).toBe('not_sent');
    expect(s.stoppedBecause).toMatch(/cap/);
  });

  it('change 2: past $0.50, text goes first; then the least unusual names lose their searches', async () => {
    const dir = tmp();
    const world = fakeWorld({ night: N, movers: fifteenMovers(15), usdText: 0.04, usdPlain: 0.03 });
    await runAt(dir, at(N), world);
    const file = night(dir);
    expect(file.searches.textExtracts).toBe('dropped after the first search');
    expect(file.searches.textDroppedBecause).toMatch(/0\.04/);
    const sent = file.searches.requests.filter((r) => r.outcome === 'ok');
    expect(sent.map((r) => r.textExtracts)).toEqual([true, ...Array(15).fill(false)]);
    expect(sent.slice(1).every((r) => r.body.contents.text === undefined)).toBe(true);
    expect(file.searches.namesDropped).toEqual(file.picks.picked.slice(8).map((p) => p.symbol));
    expect(world.counts.exa).toBe(16);
    expect(file.run.totalUsd).toBeCloseTo(0.49, 9);
    expect(file.run.totalUsd).toBeLessThanOrEqual(0.5);
  }, SLOW);

  it('change 2: when dropping text is enough, no name is dropped', async () => {
    const dir = tmp();
    const world = fakeWorld({ night: N, movers: fifteenMovers(15), usdText: 0.02, usdPlain: 0.01 });
    await runAt(dir, at(N), world);
    const file = night(dir);
    expect(file.searches.textExtracts).toBe('dropped after the first search');
    expect(file.searches.namesDropped).toEqual([]);
    expect(world.counts.exa).toBe(30);
    expect(file.run.totalUsd).toBeCloseTo(0.31, 9);
  }, SLOW);

  it('a price that rises after the first search still stops at $0.50', async () => {
    const dir = tmp();
    const world = fakeWorld({ night: N, movers: fifteenMovers(15), usdText: 0.007, usdAfterFirst: 0.1 });
    await runAt(dir, at(N), world);
    const file = night(dir);
    expect(file.run.totalUsd).toBeLessThanOrEqual(0.5);
    expect(world.counts.exa).toBe(5);
    expect(file.searches.stoppedBecause).toMatch(/cap/);
  }, SLOW);
});

describe('the library', () => {
  it('never overwrites: a repeat run makes no request and leaves the night file byte for byte', async () => {
    const dir = tmp();
    await runAt(dir, at(N), fakeWorld({ night: N, movers: { AAPL: -9 } }));
    const before = readFileSync(inputsFile(dir, N));
    const world = fakeWorld({ night: N, movers: { MSFT: 9 } });
    const r = await runAt(dir, at(N, 5), world, { keys: () => { throw new Error('keys read'); } });
    expect(r.status).toBe('nothing_to_do');
    expect(world.counts).toEqual({ bars: 0, calendar: 0, exa: 0 });
    expect(readFileSync(inputsFile(dir, N)).equals(before)).toBe(true);
    expect(readFileSync(path.join(dir, 'LATEST.md'), 'utf8')).toContain('Nothing to do');
    expect(writeOnce(inputsFile(dir, N), { planted: true })).toBe(false);
    expect(readFileSync(inputsFile(dir, N)).equals(before)).toBe(true);
  }, SLOW);

  it('a catch-up night is marked late, cut at its own night, and never earlier than the first saved night', async () => {
    const dir = tmp();
    const back = sessionsBefore(N, 4); // newest first: Dec 4, 3, 2, 1
    writeOnce(inputsFile(dir, back[2]), { planted: 'the first saved night' });
    const r = await runAt(dir, at(N), fakeWorld({ night: N }));
    expect(r.nights.map((n) => n.night)).toEqual([back[1], back[0], N]);
    expect(existsSync(inputsFile(dir, back[3]))).toBe(false);
    expect(night(dir).night).toMatchObject({ capture: 'same_night', daysLate: 0 });
    expect(night(dir, back[0]).night).toMatchObject({ capture: 'late', daysLate: 3 });
    expect(night(dir, back[1]).night).toMatchObject({ capture: 'late', daysLate: 4 });
    const late = night(dir, back[0]);
    for (const row of [...Object.values(late.stocks), late.market.spy]) expect(row.date).toBe(back[0]);
  }, SLOW);

  it('a run the morning after saves the night late, by one day', async () => {
    const dir = tmp();
    const next = sessionsAfter(N, 1)[0];
    await runAt(dir, getSessionForDate(next).openMs - 2.5 * 3_600_000, fakeWorld({ night: N }));
    expect(night(dir).night).toMatchObject({ sessionDate: N, capture: 'late', daysLate: 1 });
  }, SLOW);

  it('--verify finds a changed file', async () => {
    const dir = tmp();
    await runAt(dir, at(N), fakeWorld({ night: N, movers: { AAPL: -9 } }));
    expect(verifyAll(dir)).toEqual([{ file: `nights/${N}/inputs.json`, ok: true }]);
    const file = night(dir);
    file.stocks.AAPL.close += 0.01;
    writeFileSync(inputsFile(dir, N), JSON.stringify(file));
    expect(verifyAll(dir)).toEqual([{ file: `nights/${N}/inputs.json`, ok: false }]);
  }, SLOW);
});

describe('when the run leaves without saving', () => {
  it('refuses a bench folder inside a git working tree, and fails closed when git cannot run', () => {
    expect(() => benchDirOf({ out: REPO })).toThrow(/refused/);
    expect(() => benchDirOf({ out: path.join(REPO, 'not-there', 'bench') })).toThrow(/refused/);
    expect(() => benchDirOf({ envDir: HERE })).toThrow(/refused/);
    const ok = tmp();
    expect(benchDirOf({ out: ok })).toBe(path.resolve(ok));
    expect(() => benchDirOf({ out: ok, git: () => ({ error: new Error('no git') }) })).toThrow(/could not be checked/);
  });

  it('the market open, or the bar not final: no request', async () => {
    const dir = tmp();
    const world = fakeWorld({ night: N });
    expect((await runAt(dir, getSessionForDate(N).openMs + 3_600_000, world)).line).toMatch(/market is open/);
    expect((await runAt(dir, at(N, 1), world)).line).toMatch(/not final/);
    expect(world.counts).toEqual({ bars: 0, calendar: 0, exa: 0 });
    expect(savedNights(dir)).toEqual([]);
  });

  it('SPY with no bar for the night: one request, then nothing', async () => {
    const dir = tmp();
    const world = fakeWorld({ night: N, movers: { AAPL: -9 } });
    const request = async (s, o) => (await world.request(s, o)).filter((r) => r.date !== N);
    const r = await runAt(dir, at(N), world, { request });
    expect(r.line).toMatch(/SPY has no bar for 2026-12-07/);
    expect(world.counts).toEqual({ bars: 1, calendar: 0, exa: 0 });
    expect(savedNights(dir)).toEqual([]);
  });

  it('another experiment fetching, or a process list it cannot read: skipped and said', async () => {
    const dir = tmp();
    const world = fakeWorld({ night: N });
    const busy = () => ({ known: true, running: [{ pid: 4242, commandLine: 'node scripts\\experiments\\some-trial\\run.mjs --go' }] });
    expect((await runAt(dir, at(N), world, { live: busy })).line).toMatch(/another experiment is fetching \(process 4242, scripts\\experiments\\some-trial\\run\.mjs\)/);
    expect(readFileSync(path.join(dir, 'LATEST.md'), 'utf8')).toContain('another experiment is fetching');
    expect((await runAt(dir, at(N), world, { live: () => ({ known: false, running: [] }) })).line).toMatch(/could not be ruled out/);
    expect(world.counts).toEqual({ bars: 0, calendar: 0, exa: 0 });
  });

  it('the process check: an experiment script counts; a test run of one does not (founder, 5 Dec); this run never does', () => {
    const list = () => [
      { pid: 1, commandLine: '"C:\\Program Files\\nodejs\\node.exe" scripts\\experiments\\trial\\run.mjs --go' },
      { pid: 2, commandLine: 'node /home/x/repo/scripts/experiments/trial/fetch.mjs' },
      { pid: 3, commandLine: '"C:\\Program Files\\nodejs\\node.exe" C:\\repo\\node_modules\\vitest\\vitest.mjs run scripts/experiments/cards/candidates.test.js' },
      { pid: 4, commandLine: 'node node_modules/vitest/vitest.mjs run scripts/experiments/cards' },
      { pid: 5, commandLine: 'node scripts\\experiments\\cards\\candidates.spec.mjs' },
      { pid: 6, commandLine: 'node scripts/experiments/latest-tests/run.mjs' },
      { pid: 7, commandLine: 'node scripts/bench/nightly-save/run.mjs' },
      { pid: 8, commandLine: 'node scripts/experiments/trial/run.mjs' },
    ];
    expect(liveExperiments({ pid: 8, list }).running.map((p) => p.pid)).toEqual([1, 2, 6]);
    expect(liveExperiments({ list: () => null })).toEqual({ known: false, running: [] });
  });

  it('a lock held by a live run skips; a lock left by a gone process is cleared and said', async () => {
    const dir = tmp();
    const held = takeLock(dir);
    const world = fakeWorld({ night: N });
    expect((await runAt(dir, at(N), world)).line).toMatch(/holds the lock/);
    expect(world.counts.bars).toBe(0);
    held.release();
    writeFileSync(path.join(dir, 'nightly-save.lock'), JSON.stringify({ pid: 2147483646, startedAt: 'then' }));
    const r = await runAt(dir, at(N), world);
    expect(r.status).toBe('saved');
    expect(r.notes.join(' ')).toMatch(/2147483646, which is gone, was cleared/);
    expect(existsSync(path.join(dir, 'nightly-save.lock'))).toBe(false);
  }, SLOW);

  it('the keys: read exactly from a CRLF .env.local with a comment and quotes; a missing one is named, never shown', () => {
    const file = path.join(tmp(), '.env.local');
    writeFileSync(file, '# a comment\r\nEODHD_API_KEY=fake-eodhd-value-1\r\nEXA_API_KEY="fake-exa-value-22"\r\nSHORT=tiny\r\nLONGER_NAME=another-fake-value\r\n');
    const k = readKeys(file);
    expect(k.EODHD_API_KEY).toBe('fake-eodhd-value-1');
    expect(k.EXA_API_KEY).toBe('fake-exa-value-22');
    expect(k.leaks('a body holding another-fake-value')).toEqual(['LONGER_NAME']);
    expect(k.leaks('Why did Apple Inc. (AAPL) stock rise 2.0% on December 7, 2026 tiny')).toEqual([]);
    writeFileSync(file, 'EODHD_API_KEY=fake-eodhd-value-1\r\n');
    let message = '';
    try { readKeys(file); } catch (err) { message = err.message; }
    expect(message).toMatch(/^refused: EXA_API_KEY is not set in /);
    expect(message).not.toContain('fake-eodhd-value-1');
  });

  it('arguments: anything unknown is refused with the usage, before anything is read', () => {
    expect(parseArgs([])).toEqual({ ok: true, dry: false, verify: false, out: null });
    expect(parseArgs(['--dry'])).toMatchObject({ ok: true, dry: true });
    expect(parseArgs(['--verify', '--out', 'D:/bench'])).toMatchObject({ ok: true, verify: true, out: 'D:/bench' });
    expect(parseArgs(['--out=D:/b'])).toMatchObject({ ok: true, out: 'D:/b' });
    for (const bad of [['--out'], ['--out', '--dry'], ['--bogus'], ['--dry', '--verify'], ['run']]) expect(parseArgs(bad)).toMatchObject({ ok: false, usage: expect.stringContaining('usage:') });
  });
});

describe('the import check: no model client, no Firestore write', () => {
  const BENCH = ['night.mjs', 'store.mjs', 'sources.mjs', 'run.mjs'].map((f) => path.join(HERE, f));
  const MODEL_HOST = /api\.anthropic\.com|api\.openai\.com|generativelanguage\.googleapis\.com|api\.perplexity\.ai/;
  const ADMIN_READER = path.join(REPO, 'api', '_utils', 'marketDataCache.js');
  /** Walk every static import from the entries; name what does not belong. */
  const problemsOf = (entries) => {
    const seen = new Set();
    const problems = [];
    const visit = (file) => {
      if (seen.has(file)) return;
      seen.add(file);
      const src = readFileSync(file, 'utf8');
      const rel = path.relative(REPO, file).split(path.sep).join('/');
      for (const o of opaqueImportsOf(src, file)) problems.push(`${rel}: an import no reading can follow (${JSON.stringify(o)})`);
      if (MODEL_HOST.test(src)) problems.push(`${rel}: names a model API host`);
      for (const spec of importSpecifiersOf(src, file)) {
        const to = resolveImport(file, spec, REPO);
        if (to) visit(to);
        else if (spec.startsWith('node:') || spec.startsWith('.')) continue; // a builtin, or a local data file (the KB's JSON)
        else if (/^firebase-admin\/(app|firestore)$/.test(spec) && file === ADMIN_READER) continue;
        else problems.push(`${rel}: imports the package ${spec}`);
      }
    };
    entries.forEach(visit);
    return { problems, modules: [...seen] };
  };

  it('the bench reaches no model client, no package but the read cache\'s Firebase, and writes nothing', () => {
    const { problems, modules } = problemsOf(BENCH);
    expect(problems).toEqual([]);
    expect(modules.length).toBeGreaterThan(40);
    expect(writeVerbGrep(HERE)).toEqual({ files: ['night.mjs', 'run.mjs', 'sources.mjs', 'store.mjs'], hits: [] });
  });

  it('the check names a planted model client, SDK and Firestore import, and a planted write', () => {
    const d = tmp();
    // The planted text is built from pieces, so that no census reading this file's raw text takes it for a real import or write.
    const joined = (...parts) => parts.join('');
    const plant = (name, text) => { const f = path.join(d, name); writeFileSync(f, text); return f; };
    const sonar = pathToFileURL(path.join(REPO, 'api', 'helpers', 'sonar.js')).href;
    expect(problemsOf([plant('a.mjs', `import x from '${sonar}';\nexport default x;\n`)]).problems.join('\n')).toMatch(/sonar\.js: names a model API host/);
    expect(problemsOf([plant('b.mjs', `import A from '${joined('@anthropic-ai', '/sdk')}';\nexport default A;\n`)]).problems.join('\n')).toMatch(/imports the package @anthropic-ai\/sdk/);
    expect(problemsOf([plant('c.mjs', `import { x } from '${joined('firebase-admin', '/firestore')}';\nexport default x;\n`)]).problems.join('\n')).toMatch(/imports the package firebase-admin\/firestore/);
    expect(writeVerbGrep(d).hits.join('\n')).toMatch(/c\.mjs: imports the Admin SDK/);
    plant('d.mjs', `export const f = (store) => store.${joined('se', 't')}({ a: 1 });\n`);
    expect(writeVerbGrep(d).hits.join('\n')).toMatch(/d\.mjs: write verb \.set\(/);
  });

  it('a whole run starts no Firebase app', async () => {
    const dir = tmp();
    await runAt(dir, at(N), fakeWorld({ night: N, movers: { AAPL: -9 } }));
    expect(getApps()).toEqual([]);
  }, SLOW);
});
