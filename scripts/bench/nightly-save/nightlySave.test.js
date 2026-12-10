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
import { ALL_SYMBOLS, SECTOR_FUNDS, SETTINGS, STOCKS, hashHolds, largestSectorOf, marketQuery, picksOf, priorSession, sealed, sectorQuery, sessionsAfter, sessionsBefore, windowOf } from './night.mjs';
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
const latestOf = (dir) => readFileSync(path.join(dir, 'LATEST.md'), 'utf8');
const SECTOR_SYMBOLS = new Set(SECTOR_FUNDS.map((f) => f.symbol));
/** The fake market with no sector fund bar on the night. */
const noSectorBar = (world, n = N) => async (s, o) => (await world.request(s, o)).filter((r) => !(SECTOR_SYMBOLS.has(s) && r.date === n));
const exaJson = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
/**
 * The fake market where each of `symbols` had ten bigger moves (about +9% each) in the 250 sessions before the night, so
 * a move under 8% tonight ranks 11th: big by size, not by its own rank.
 */
const wildYear = (world, symbols, n = N) => async (s, o) => {
  const rows = await world.request(s, o); // newest first
  if (!symbols.includes(s)) return rows;
  const asc = [...rows].reverse();
  const i = asc.findIndex((r) => r.date === n);
  const steps = Array.from({ length: 10 }, (_, k) => asc[i - 20 - k * 15].date);
  return rows.map((r) => ({ ...r, adjusted_close: r.adjusted_close * 1.09 ** steps.filter((d) => r.date >= d).length }));
};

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
  it('a quiet night writes a file with no picks and sends exactly the two market searches, no stock search', async () => {
    const dir = tmp();
    const world = fakeWorld({ night: N });
    expect((await runAt(dir, at(N), world)).status).toBe('saved');
    const file = night(dir);
    expect(file.picks).toEqual({ picked: [], overLimit: [] });
    expect(file.searches.requests.map((r) => [r.label, r.kind, r.outcome])).toEqual([['M-1', 'market', 'ok'], ['M-2', 'sector', 'ok']]);
    expect(file.searches.requests.some((r) => Object.hasOwn(r, 'symbol'))).toBe(false); // a fund is never filed as a stock
    expect(file.run.totalUsd).toBe(0.014);
    expect(file.run.requests.searchesSent).toBe(2);
    expect(world.counts).toEqual({ bars: ALL_SYMBOLS.length, calendar: 1, exa: 2 });
    expect(savedNights(dir)).toEqual([N]); // an empty library saves tonight only
    const latest = latestOf(dir);
    expect(latest).toContain(`Picked: none of the ${STOCKS.length} names, so no stock search was made. 2 market searches sent, $0.014.`);
    // every fake move tonight is +0.01%: both market searches ask what moved
    expect(latest).toMatch(/\nMarket searches: M-1 "What moved the US stock market on December 7, 2026" returned 10 results, \$0\.007; M-2 "What moved [A-Za-z ]+ stocks on December 7, 2026" returned 10 results, \$0\.007\.\n/);
  }, SLOW);

  it('the market searches go out before any stock search, labelled M-1 and M-2, with the fund, sector and move', async () => {
    const dir = tmp();
    const world = fakeWorld({ night: N, movers: { SPY: -1.5, XLK: -3.76, XLV: 2.1, AAPL: -9 } });
    const sent = [];
    const exaFetch = async (url, init) => { sent.push(JSON.parse(init.body).query); return world.exaFetch(url, init); };
    await runAt(dir, at(N), world, { exaFetch });
    const file = night(dir);
    const [m1, m2, ...rest] = file.searches.requests;
    expect(m1).toMatchObject({ label: 'M-1', kind: 'market', fund: 'SPY', query: 'Why did the US stock market fall 1.5% on December 7, 2026', outcome: 'ok', textExtracts: true, costUsd: 0.007 });
    expect(m1.movePct).toBe(file.market.spy.movePct);
    expect(m2).toMatchObject({ label: 'M-2', kind: 'sector', fund: 'XLK', sector: 'Technology', query: 'Why did Technology stocks fall 3.8% on December 7, 2026', outcome: 'ok', textExtracts: true });
    expect(m2.movePct).toBe(file.market.sectorFunds.find((f) => f.symbol === 'XLK').movePct);
    expect([m1, m2].some((r) => Object.hasOwn(r, 'symbol'))).toBe(false);
    expect(rest.map((r) => [r.label, r.symbol, r.kind])).toEqual([['S01-A', 'AAPL', 'why'], ['S01-B', 'AAPL', 'news']]);
    expect(sent).toEqual(file.searches.requests.map((r) => r.query)); // the order they were sent in
    // the same body, window and saving as the stock searches
    expect(m1.body).toEqual({ query: m1.query, type: 'auto', numResults: 10, ...windowOf(priorSession(N), N), contents: { text: { maxCharacters: 1000 }, highlights: true } });
    expect(m1.response.results).toHaveLength(10);
    expect(m1.marks.filter((mk) => mk.noDate).map((mk) => mk.i)).toEqual([7]);
    expect(m1.requestedAt).toBe(new Date(at(N)).toISOString());
    expect(latestOf(dir)).toContain('\nMarket searches: M-1 "Why did the US stock market fall 1.5% on December 7, 2026" returned 10 results, $0.007; M-2 "Why did Technology stocks fall 3.8% on December 7, 2026" returned 10 results, $0.007.\n');
  }, SLOW);

  it('the wording: M-1 falls, rises or asks what moved; M-2 is the largest sector move by size, unrounded, an exact tie to the first symbol', () => {
    expect(marketQuery(-1.5016640060607545, '2026-12-04')).toBe('Why did the US stock market fall 1.5% on December 4, 2026');
    expect(marketQuery(0.96, N)).toBe('Why did the US stock market rise 1.0% on December 7, 2026');
    for (const flat of [-0.04, 0.049, 0, null]) expect(marketQuery(flat, N)).toBe('What moved the US stock market on December 7, 2026');
    const f = (symbol, movePct, status = 'ok') => ({ symbol, sector: SECTOR_FUNDS.find((s) => s.symbol === symbol).sector, status, movePct });
    // Friday 4 December's saved moves: Technology fell the most by size
    const friday = [f('XLK', -3.758), f('XLF', -0.265), f('XLV', 1.567), f('XLY', -0.679), f('XLP', 1.003), f('XLE', 0.127), f('XLI', -0.958), f('XLB', 0.747), f('XLU', -0.538), f('XLRE', 1.071), f('XLC', -0.552)];
    expect(sectorQuery(largestSectorOf(friday), '2026-12-04')).toBe('Why did Technology stocks fall 3.8% on December 4, 2026');
    expect(largestSectorOf([f('XLV', 2.5), f('XLK', -2.4)]).symbol).toBe('XLV'); // by size, either sign
    expect(largestSectorOf([f('XLV', 2.4), f('XLK', -2.5)]).symbol).toBe('XLK');
    expect(largestSectorOf([f('XLV', 2.5), f('XLE', -2.5)]).symbol).toBe('XLE'); // an exact tie: the symbol that sorts first,
    expect(largestSectorOf([f('XLE', -2.5), f('XLV', 2.5)]).symbol).toBe('XLE'); // in either order
    expect(largestSectorOf([f('XLB', 3.75), f('XLV', 3.76)]).symbol).toBe('XLV'); // Q-3: unrounded, though both print 3.8
    expect(largestSectorOf([f('XLK', null), f('XLE', -9, 'no_bar_tonight'), f('XLU', 0.2)]).symbol).toBe('XLU'); // no move, no bar: left out
    expect(largestSectorOf([f('XLK', null), f('XLE', undefined, 'no_bar_tonight')])).toBeNull();
    expect(sectorQuery(f('XLRE', 1.04), N)).toBe('Why did Real Estate stocks rise 1.0% on December 7, 2026');
    expect(sectorQuery(f('XLU', -0.04), N)).toBe('What moved Utilities stocks on December 7, 2026'); // Q-1
  });

  it('no sector fund bar tonight: M-1 only, and the file says why M-2 was not sent', async () => {
    const dir = tmp();
    const world = fakeWorld({ night: N });
    await runAt(dir, at(N), world, { request: noSectorBar(world) });
    const file = night(dir);
    expect(file.market.sectorFunds.map((x) => x.status)).toEqual(SECTOR_FUNDS.map(() => 'no_bar_tonight'));
    expect(file.searches.requests.map((r) => [r.label, r.kind, r.outcome])).toEqual([['M-1', 'market', 'ok'], ['M-2', 'sector', 'not_sent']]);
    expect(file.searches.requests[1].why).toBe('no sector fund has a move for this night');
    expect(world.counts.exa).toBe(1);
    expect(hashHolds(file)).toBe(true);
    const latest = latestOf(dir);
    expect(latest).toContain('Market searches: M-1 "What moved the US stock market on December 7, 2026" returned 10 results, $0.007; M-2 not sent (no sector fund has a move for this night).');
    expect(latest).toContain('1 market search sent, $0.007.');
  }, SLOW);

  it('the founder\'s addition: M-1 fails, so no night file is written and LATEST.md says why; a later run saves the night, late', async () => {
    const dir = tmp();
    const first = sessionsBefore(N, 1)[0];
    writeOnce(inputsFile(dir, first), { planted: 'the first saved night' }); // the catch-up never goes back before it
    const world = fakeWorld({ night: N, movers: { AAPL: -9 } });
    let down = 0;
    const r1 = await runAt(dir, at(N), world, { exaFetch: async () => { down += 1; return exaJson(500, { error: 'down' }); } });
    expect(r1.nights.map((n) => [n.night, n.written])).toEqual([[N, false]]);
    expect(down).toBe(1); // nothing after M-1
    expect(existsSync(inputsFile(dir, N))).toBe(false);
    expect(latestOf(dir)).toContain(`## ${N}: not saved\n\nM-1, the first search, did not come back (http_500), so this night was not saved. A later run tries it again.\n`);
    // the 10:00 pm run: M-1 comes back with no cost, so still not saved
    const noCost = async (url, init) => { const body = await (await world.exaFetch(url, init)).json(); delete body.costDollars; return exaJson(200, body); };
    const r2 = await runAt(dir, at(N, 5), world, { exaFetch: noCost });
    expect(r2.nights.map((n) => [n.night, n.written])).toEqual([[N, false]]);
    expect(existsSync(inputsFile(dir, N))).toBe(false);
    expect(latestOf(dir)).toContain('M-1, the first search, reported no cost (the dollar cap needs one), so this night was not saved. A later run tries it again.');
    // the next session's run, search working: the night is saved late, beside the new night
    const next = sessionsAfter(N, 1)[0];
    const r3 = await runAt(dir, at(next), fakeWorld({ night: next }));
    expect(r3.nights.map((n) => [n.night, n.written])).toEqual([[N, true], [next, true]]);
    expect(night(dir).night).toMatchObject({ sessionDate: N, capture: 'late', daysLate: 1 });
    expect(night(dir).searches.requests.slice(0, 2).map((r) => [r.label, r.outcome])).toEqual([['M-1', 'ok'], ['M-2', 'ok']]);
    expect(night(dir, next).night).toMatchObject({ capture: 'same_night' });
    expect(hashHolds(night(dir))).toBe(true);
  }, SLOW);

  it('change 1: a name picked only for a report after tonight\'s close gets a results query; its news query stays', async () => {
    const dir = tmp();
    const prior = priorSession(N);
    const world = fakeWorld({ night: N, movers: { MSFT: 8 }, results: [fakeCalendarRow('AVGO', N, 'AfterMarket'), fakeCalendarRow('MSFT', N, 'AfterMarket'), fakeCalendarRow('NVDA', N, 'BeforeMarket'), fakeCalendarRow('AMZN', prior, 'AfterMarket'), fakeCalendarRow('AAPL', N, null)] });
    await runAt(dir, at(N), world);
    const file = night(dir);
    const bySym = Object.fromEntries(file.picks.picked.map((p) => [p.symbol, p]));
    expect(bySym.AVGO.reasons).toEqual(['results_after_close']);
    expect(bySym.MSFT.reasons).toEqual(['move', 'big_move', 'results_after_close']); // +8% is at least the 6% setting (6 Dec 2026)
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
    const a = file.searches.requests.find((r) => r.label === 'S01-A');
    // from 00:00 Eastern on the prior session (Friday 4 December) through 23:59:59.999 Eastern on the night
    expect(windowOf(priorSession(N), N)).toEqual({ startPublishedDate: '2026-12-04T05:00:00.000Z', endPublishedDate: '2026-12-08T04:59:59.999Z' });
    expect(a.body).toEqual({ query: a.query, type: 'auto', numResults: 10, startPublishedDate: '2026-12-04T05:00:00.000Z', endPublishedDate: '2026-12-08T04:59:59.999Z', contents: { text: { maxCharacters: 1000 }, highlights: true } });
    expect(a.response.results).toHaveLength(10);
    expect(a.marks.filter((m) => m.noDate).map((m) => m.i)).toEqual([7]);
    expect(a.response.results[7].publishedDate).toBeUndefined();
    expect(a).toMatchObject({ outcome: 'ok', costUsd: 0.007, requestedAt: new Date(at(N)).toISOString() });
    // the run record: the code that ran, the requests made, the cost, the hash
    expect(file.run).toMatchObject({ ...HEAD, node: process.version, scriptVersion: '1.2.0', totalUsd: 0.028, requests: { prices: ALL_SYMBOLS.length, pricesFailed: [], calendar: 1, searchesSent: 4, searchesFailed: 0, searchesRefused: 0 } });
    expect(file.run.contentSha256).toMatch(/^[0-9a-f]{64}$/);
    const real = gitState();
    expect(real.gitHead).toMatch(/^[0-9a-f]{40}$/);
    expect(typeof real.benchCodeAsCommitted).toBe('boolean');
  }, SLOW);
});

describe('the big-move reason (build prompt of 6 Dec 2026)', () => {
  /** Every stock with an ordinary night: a small move ranked 120th, its usual volume. */
  const quiet = () => Object.fromEntries(STOCKS.map((s) => [s, { status: 'ok', movePct: 0.4, moveRank: 120, volumeRatio: 1, volumeRank: 100 }]));

  it('a move at exactly the setting (6%) is picked, a fall as a rise; a move just under it, ranked 6th, is not', () => {
    expect(SETTINGS.bigMovePct).toBe(6); // the founder's size, 9 Dec 2026
    const rows = quiet();
    rows.AAPL = { ...rows.AAPL, movePct: SETTINGS.bigMovePct, moveRank: 40 };
    rows.AMZN = { ...rows.AMZN, movePct: -SETTINGS.bigMovePct, moveRank: 41 };
    rows.MSFT = { ...rows.MSFT, movePct: SETTINGS.bigMovePct - 1e-9, moveRank: 6 }; // prints as 6.0, and still under it
    rows.NVDA = { ...rows.NVDA, movePct: null, moveRank: null }; // a bar with no move is never picked by size
    const { picks, overLimit } = picksOf(rows, []);
    expect(picks.map((p) => [p.symbol, p.reasons])).toEqual([['AAPL', ['big_move']], ['AMZN', ['big_move']]]);
    expect(overLimit).toEqual([]);
  });

  it('a fall and a rise of the same size are both picked by size alone, and the night file saves the setting', async () => {
    const dir = tmp();
    const world = fakeWorld({ night: N, movers: { MSFT: -7, AMZN: 7 } });
    await runAt(dir, at(N), world, { request: wildYear(world, ['MSFT', 'AMZN']) });
    const file = night(dir);
    expect([file.stocks.MSFT.moveRank, file.stocks.AMZN.moveRank]).toEqual([11, 11]); // not in their own top 5
    expect(file.stocks.MSFT.movePct).toBeCloseTo(-7, 9);
    expect(file.stocks.AMZN.movePct).toBeCloseTo(7, 9);
    expect(file.picks.picked.map((p) => [p.symbol, p.reasons]).sort()).toEqual([['AMZN', ['big_move']], ['MSFT', ['big_move']]]);
    expect(file.settings.bigMovePct).toBe(6);
    expect(file.run.scriptVersion).toBe('1.2.0');
    expect(hashHolds(file)).toBe(true);
  }, SLOW);

  it('a name picked by rank and by size (and volume) carries every reason and appears once', async () => {
    const dir = tmp();
    await runAt(dir, at(N), fakeWorld({ night: N, movers: { AAPL: -9 }, spikes: { AAPL: 4 } }));
    const file = night(dir);
    expect(file.picks.picked.map((p) => [p.symbol, p.reasons])).toEqual([['AAPL', ['move', 'big_move', 'volume']]]);
    expect(file.picks.overLimit).toEqual([]);
    expect(file.searches.requests.filter((r) => r.symbol).map((r) => [r.label, r.symbol, r.kind])).toEqual([['S01-A', 'AAPL', 'why'], ['S01-B', 'AAPL', 'news']]);
    expect(latestOf(dir)).toMatch(/\n\| 1 \| Apple Inc\. \(AAPL\) \| -9\.00% \| move ranks 1 of its last 250; moved 6\.0% or more; volume \d+\.\dx its 20-day average \|\n/);
  }, SLOW);

  it('a name picked only by size gets the "why did it move" query and its news query, not the results query, even when it reports after tonight\'s close', async () => {
    const dir = tmp();
    const world = fakeWorld({ night: N, movers: { MSFT: -7, AMZN: 7 }, results: [fakeCalendarRow('AMZN', N, 'AfterMarket')] });
    await runAt(dir, at(N), world, { request: wildYear(world, ['MSFT', 'AMZN']) });
    const file = night(dir);
    const bySym = Object.fromEntries(file.picks.picked.map((p) => [p.symbol, p]));
    expect(bySym.MSFT.reasons).toEqual(['big_move']);
    expect(bySym.AMZN.reasons).toEqual(['big_move', 'results_after_close']); // it has moved already: ask why
    const q = Object.fromEntries(file.searches.requests.filter((r) => r.symbol).map((r) => [`${r.symbol}-${r.kind}`, r.query]));
    expect(q).toEqual({
      'MSFT-why': 'Why did Microsoft Corporation (MSFT) stock fall 7.0% on December 7, 2026',
      'MSFT-news': 'Microsoft Corporation (MSFT) news',
      'AMZN-why': 'Why did Amazon.com Inc (AMZN) stock rise 7.0% on December 7, 2026',
      'AMZN-news': 'Amazon.com Inc (AMZN) news',
    });
    const latest = latestOf(dir);
    expect(latest).toContain('| Microsoft Corporation (MSFT) | -7.00% | moved 6.0% or more |\n');
    expect(latest).toContain('| Amazon.com Inc (AMZN) | +7.00% | moved 6.0% or more; reports after this close |\n');
  }, SLOW);

  it('with more than 15 names, the order (rank, then size, then symbol) and the limit hold, and the names past the limit are listed', async () => {
    const dir = tmp();
    const byRank = STOCKS.slice(0, 12); // rank 1 tonight, under 6%: picked by rank alone, the larger first
    const bySize = STOCKS.slice(12, 20); // 6% or more, ranked 11th: picked by size alone
    const sizes = [6.2, 6.6, 7.0, 7.4, 7.8, -6.4, -6.8, -7.2];
    const movers = { ...Object.fromEntries(byRank.map((s, i) => [s, 3 + i * 0.1])), ...Object.fromEntries(bySize.map((s, i) => [s, sizes[i]])) };
    const world = fakeWorld({ night: N, movers });
    await runAt(dir, at(N), world, { request: wildYear(world, bySize) });
    const file = night(dir);
    expect(bySize.map((s) => file.stocks[s].moveRank)).toEqual(Array(8).fill(11));
    const sizeOrder = [...bySize].sort((a, b) => Math.abs(movers[b]) - Math.abs(movers[a])); // 7.8, 7.4, -7.2, 7.0, -6.8, 6.6, -6.4, 6.2
    expect(file.picks.picked.map((p) => p.symbol)).toEqual([...[...byRank].reverse(), ...sizeOrder.slice(0, 3)]);
    expect(file.picks.picked.map((p) => p.n)).toEqual(Array.from({ length: 15 }, (_, i) => i + 1));
    expect(file.picks.picked.slice(12).every((p) => p.reasons.join() === 'big_move')).toBe(true);
    expect(file.picks.overLimit).toEqual(sizeOrder.slice(3));
    expect(world.counts.exa).toBe(32);
    expect(latestOf(dir)).toContain(`(5 more were past the limit of 15: ${sizeOrder.slice(3).join(', ')})`);
  }, SLOW);
});

describe('the caps', () => {
  const fifteenMovers =(n) => Object.fromEntries(STOCKS.slice(0, n).map((s, i) => [s, 5 + i]));

  it('twenty movers: fifteen picks, the most unusual first, and 32 searches, the two market searches first', async () => {
    const dir = tmp();
    const world = fakeWorld({ night: N, movers: fifteenMovers(20) });
    await runAt(dir, at(N), world);
    const file = night(dir);
    expect(file.picks.picked.map((p) => p.symbol)).toEqual(STOCKS.slice(5, 20).reverse());
    expect(file.picks.overLimit).toEqual(STOCKS.slice(0, 5).reverse());
    expect(world.counts.exa).toBe(32);
    expect(file.run.requests.searchesSent).toBe(32);
    expect(file.searches.requests.map((r) => r.label)).toEqual(['M-1', 'M-2', ...file.picks.picked.flatMap((p) => [`S${String(p.n).padStart(2, '0')}-A`, `S${String(p.n).padStart(2, '0')}-B`])]);
    expect(file.searches.requests.every((r) => r.outcome === 'ok')).toBe(true);
    expect(file.searches.stoppedBecause).toBeNull();
  }, SLOW);

  it('the request cap holds at 32 even for a longer plan, and stops there', async () => {
    vi.stubEnv('EXA_API_KEY', 'test-not-a-key');
    const market = [{ label: 'M-1', kind: 'market', fund: 'SPY', movePct: -1, query: 'm1' }, { label: 'M-2', kind: 'sector', fund: 'XLK', sector: 'Technology', movePct: -2, query: 'm2' }];
    const plan = [...market, ...Array.from({ length: 32 }, (_, i) => ({ label: `S${String((i >> 1) + 1).padStart(2, '0')}-${i % 2 ? 'B' : 'A'}`, symbol: `X${i >> 1}`, kind: i % 2 ? 'news' : 'why', query: `q${i}` }))];
    const world = fakeWorld({ night: N, usdText: 0.001, usdPlain: 0.001 });
    const s = await runSearches({ plan, window: windowOf(priorSession(N), N), exaFetch: world.exaFetch, leaks: () => [], now: () => 0 });
    expect(world.counts.exa).toBe(32);
    expect(s.attempted).toBe(32);
    expect(s.requests.slice(0, 2).map((r) => [r.label, r.outcome])).toEqual([['M-1', 'ok'], ['M-2', 'ok']]);
    expect(s.requests[32].outcome).toBe('refused_by_cap');
    expect(s.requests[33].outcome).toBe('not_sent');
    expect(s.stoppedBecause).toMatch(/cap of 32 searches/);
  });

  it('change 2: past $0.50, text goes first; then the least unusual names lose their searches', async () => {
    const dir = tmp();
    const world = fakeWorld({ night: N, movers: fifteenMovers(15), usdText: 0.04, usdPlain: 0.03 });
    await runAt(dir, at(N), world);
    const file = night(dir);
    expect(file.searches.textExtracts).toBe('dropped after the first search');
    expect(file.searches.textDroppedBecause).toMatch(/0\.04; 32 searches/);
    const sent = file.searches.requests.filter((r) => r.outcome === 'ok');
    expect(sent.slice(0, 2).map((r) => r.label)).toEqual(['M-1', 'M-2']); // M-1 measured with text, M-2 without
    expect(sent.map((r) => r.textExtracts)).toEqual([true, ...Array(15).fill(false)]);
    expect(sent.slice(1).every((r) => r.body.contents.text === undefined)).toBe(true);
    expect(file.searches.namesDropped).toEqual(file.picks.picked.slice(7).map((p) => p.symbol));
    expect(world.counts.exa).toBe(16);
    expect(file.run.totalUsd).toBeCloseTo(0.49, 9);
    expect(file.run.totalUsd).toBeLessThanOrEqual(0.5);
  }, SLOW);

  it('change 2: M-1\'s cost is projected over all 32 searches, the market searches included', async () => {
    // $0.016 x 32 = $0.512 passes $0.50 (the 30 stock searches alone, $0.48, would not): text goes
    const dir = tmp();
    const world = fakeWorld({ night: N, movers: fifteenMovers(15), usdText: 0.016, usdPlain: 0.007 });
    await runAt(dir, at(N), world);
    const file = night(dir);
    expect(file.searches.textExtracts).toBe('dropped after the first search');
    expect(file.searches.textDroppedBecause).toBe('the first search cost $0.016; 32 searches at that cost would pass $0.5');
    expect(file.searches.namesDropped).toEqual([]);
    expect(world.counts.exa).toBe(32);
  }, SLOW);

  it('change 2: when not even one name fits, every name loses its searches and the market searches still go', async () => {
    // M-1 $0.10 with text, M-2 $0.20 without: $0.30, and one more name ($0.40) would pass $0.50
    const dir = tmp();
    const world = fakeWorld({ night: N, movers: fifteenMovers(15), usdText: 0.1, usdPlain: 0.2 });
    await runAt(dir, at(N), world);
    const file = night(dir);
    expect(file.searches.requests.slice(0, 2).map((r) => [r.label, r.outcome, r.textExtracts])).toEqual([['M-1', 'ok', true], ['M-2', 'ok', false]]);
    expect(file.searches.namesDropped).toEqual(file.picks.picked.map((p) => p.symbol));
    expect(file.searches.requests.slice(2).every((r) => r.outcome === 'not_sent')).toBe(true);
    expect(world.counts.exa).toBe(2);
    expect(file.run.totalUsd).toBeCloseTo(0.3, 9);
  }, SLOW);

  it('a plan of M-1 alone ends after M-1, even when M-1 by itself passes $0.50', async () => {
    vi.stubEnv('EXA_API_KEY', 'test-not-a-key');
    const world = fakeWorld({ night: N, usdText: 0.6 });
    const plan = [{ label: 'M-1', kind: 'market', fund: 'SPY', movePct: -1, query: 'm1' }];
    const s = await runSearches({ plan, window: windowOf(priorSession(N), N), exaFetch: world.exaFetch, leaks: () => [], now: () => 0 });
    expect(s.requests.map((r) => [r.label, r.outcome])).toEqual([['M-1', 'ok']]);
    expect(s).toMatchObject({ attempted: 1, textExtracts: 'kept', firstFailed: null, stoppedBecause: null });
    expect(world.counts.exa).toBe(1);
  });

  it('change 2: when dropping text is enough, no name is dropped', async () => {
    const dir = tmp();
    const world = fakeWorld({ night: N, movers: fifteenMovers(15), usdText: 0.02, usdPlain: 0.01 });
    await runAt(dir, at(N), world);
    const file = night(dir);
    expect(file.searches.textExtracts).toBe('dropped after the first search');
    expect(file.searches.namesDropped).toEqual([]);
    expect(file.searches.requests.slice(0, 2).map((r) => [r.label, r.outcome])).toEqual([['M-1', 'ok'], ['M-2', 'ok']]);
    expect(world.counts.exa).toBe(32);
    expect(file.run.totalUsd).toBeCloseTo(0.33, 9);
  }, SLOW);

  it('a price that rises after the first search still stops at $0.50, the market searches sent', async () => {
    const dir = tmp();
    const world = fakeWorld({ night: N, movers: fifteenMovers(15), usdText: 0.007, usdAfterFirst: 0.1 });
    await runAt(dir, at(N), world);
    const file = night(dir);
    expect(file.run.totalUsd).toBeLessThanOrEqual(0.5);
    expect(world.counts.exa).toBe(5);
    expect(file.searches.requests.slice(0, 2).map((r) => [r.label, r.outcome])).toEqual([['M-1', 'ok'], ['M-2', 'ok']]);
    expect(file.searches.stoppedBecause).toMatch(/cap/);
  }, SLOW);

  it('change 2 with no sector move: S01-A is the measure, so the names are fitted after M-1 alone, and a name with a search out is never dropped', async () => {
    // fits: M-1 $0.05 with text, then $0.04 a search; 0.05 + 0.04 x (2 x 5) = 0.45, so five names keep both searches
    const dir = tmp();
    const world = fakeWorld({ night: N, movers: fifteenMovers(15), usdText: 0.05, usdPlain: 0.04 });
    await runAt(dir, at(N), world, { request: noSectorBar(world) });
    const file = night(dir);
    expect(file.searches.requests.slice(0, 3).map((r) => [r.label, r.outcome, r.textExtracts ?? null])).toEqual([['M-1', 'ok', true], ['M-2', 'not_sent', null], ['S01-A', 'ok', false]]);
    expect(file.searches.namesDropped).toEqual(file.picks.picked.slice(5).map((p) => p.symbol));
    expect(world.counts.exa).toBe(11);
    expect(file.run.totalUsd).toBeCloseTo(0.45, 9);
    // tight: M-1 $0.10, then $0.25 a search. No name fits, but S01-A is out already: it is kept, never listed as dropped
    const tight = tmp();
    const w2 = fakeWorld({ night: N, movers: fifteenMovers(15), usdText: 0.1, usdPlain: 0.25 });
    await runAt(tight, at(N), w2, { request: noSectorBar(w2) });
    const t = night(tight);
    const labels = t.searches.requests.map((r) => r.label);
    expect(new Set(labels).size).toBe(labels.length); // no search recorded twice
    expect(t.searches.requests.find((r) => r.label === 'S01-A').outcome).toBe('ok');
    expect(t.searches.namesDropped).not.toContain(t.picks.picked[0].symbol);
    expect(w2.counts.exa).toBe(2);
    expect(t.run.totalUsd).toBeLessThanOrEqual(0.5);
  }, SLOW);

  it('Q-2: on a night that drops text, M-2 failing stops the stock searches, and the saved night says why; on a night that keeps text it stops nothing', async () => {
    const failSecond = (world) => { let n = 0; return async (url, init) => { n += 1; return n === 2 ? exaJson(500, { error: 'down' }) : world.exaFetch(url, init); }; };
    const dir = tmp();
    const world = fakeWorld({ night: N, movers: fifteenMovers(15), usdText: 0.04, usdPlain: 0.03 });
    await runAt(dir, at(N), world, { exaFetch: failSecond(world) });
    const file = night(dir);
    expect(file.searches.requests.slice(0, 2).map((r) => [r.label, r.outcome])).toEqual([['M-1', 'ok'], ['M-2', 'http_500']]);
    expect(file.searches.stoppedBecause).toBe('M-2, the second search, did not come back (http_500)');
    expect(file.searches.requests.slice(2).every((r) => r.outcome === 'not_sent' && r.why === file.searches.stoppedBecause)).toBe(true);
    expect(world.counts.exa).toBe(1); // M-1 only reached the fake; M-2 met the planted failure
    expect(hashHolds(file)).toBe(true);
    const keeps = tmp();
    const w2 = fakeWorld({ night: N, movers: fifteenMovers(15) });
    await runAt(keeps, at(N), w2, { exaFetch: failSecond(w2) });
    const k = night(keeps);
    expect(k.searches.requests[1].outcome).toBe('http_500');
    expect(k.searches.requests.slice(2).every((r) => r.outcome === 'ok')).toBe(true);
    expect(w2.counts.exa).toBe(31);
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

  it('nights saved by script 1.0.0 (no market searches) and 1.1.0 (no big-move setting) still hold under --verify, untouched beside a 1.2.0 night', async () => {
    const [p1, p2] = sessionsBefore(N, 2); // newest first: Friday 4 and Thursday 3 December
    // each saved by this code, then given back its old shape and sealed: 1.0.0 has no searches, a cap of 30 and no
    // bigMovePct; 1.1.0 has the market searches and no bigMovePct
    const old = async (n) => { const src = tmp(); await runAt(src, at(n), fakeWorld({ night: n })); const { bigMovePct: _gone, ...settings } = night(src, n).settings; return { file: night(src, n), settings }; };
    const a = await old(p2);
    const v10 = sealed({ ...a.file, settings: { ...a.settings, capSearches: 30 }, searches: { ...a.file.searches, requests: [] }, run: { ...a.file.run, scriptVersion: '1.0.0', totalUsd: 0, requests: { ...a.file.run.requests, searchesSent: 0 } } });
    const b = await old(p1);
    const v11 = sealed({ ...b.file, settings: b.settings, run: { ...b.file.run, scriptVersion: '1.1.0' } });
    const dir = tmp();
    writeOnce(inputsFile(dir, p2), v10);
    writeOnce(inputsFile(dir, p1), v11);
    const before = [readFileSync(inputsFile(dir, p2)), readFileSync(inputsFile(dir, p1))];
    expect(verifyAll(dir)).toEqual([{ file: `nights/${p2}/inputs.json`, ok: true }, { file: `nights/${p1}/inputs.json`, ok: true }]);
    const r = await runAt(dir, at(N), fakeWorld({ night: N }));
    expect(r.nights.map((n) => [n.night, n.written])).toEqual([[N, true]]);
    expect(verifyAll(dir)).toEqual([p2, p1, N].map((n) => ({ file: `nights/${n}/inputs.json`, ok: true })));
    expect(readFileSync(inputsFile(dir, p2)).equals(before[0])).toBe(true);
    expect(readFileSync(inputsFile(dir, p1)).equals(before[1])).toBe(true);
    const files = [p2, p1, N].map((n) => night(dir, n));
    expect(files.map((f) => f.run.scriptVersion)).toEqual(['1.0.0', '1.1.0', '1.2.0']);
    expect(files.map((f) => f.settings.bigMovePct)).toEqual([undefined, undefined, 6]);
    expect(files.map((f) => f.settings.capSearches)).toEqual([30, 32, 32]);
    // The files above are sealed by the code under test. This one carries a hash taken with script 1.1.0's code, so a
    // change to the hash itself (which would break every saved night) shows here too.
    const sealedBefore = { schema: 'ft.bench-night.v1', night: { sessionDate: '2026-12-04' }, settings: { topMoves: 5, capSearches: 32 }, picks: { picked: [], overLimit: [] }, run: { scriptVersion: '1.1.0', contentSha256: '508e0f941a4cbf89099368cdc2b85e1be94b0fbbc0953596c8ee1fd8655b93e4' } };
    expect(hashHolds(sealedBefore)).toBe(true);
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
