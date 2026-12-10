// scripts/bench/nightly-save/run.mjs
//
// The bench's nightly save (build prompt of 4 Dec 2026, with the founder's four changes of 5 Dec 2026): THE RUN.
//   node scripts/bench/nightly-save/run.mjs              save the last completed session's night, catch up, fill outcomes
//   node scripts/bench/nightly-save/run.mjs --dry        fakes only: no network, no key read; prints what it would save
//   node scripts/bench/nightly-save/run.mjs --verify     re-check every saved file's hash
//   --out <folder>                                       the bench folder (else FT_BENCH_DIR, else C:\Users\fashr\ft-bench)
// It judges nothing and calls no model. It writes only into the bench folder: each night file once (never over an
// existing one), and LATEST.md on every run. Keys are read from the main checkout's .env.local and named, never shown.

import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';
import { insideMarketHours } from '../../experiments/observation-first-paper-test/bars.mjs';
import { MAIN_CHECKOUT } from '../../experiments/exa-decisions-trial/trial.mjs';
import { fetchTodaysEarnings } from '../../../api/_utils/huddle/sharedLayer.js';
import { getSessionForDate } from '../../../api/_utils/marketSchedule.js';
import {
  ALL_SYMBOLS, NIGHT_SCHEMA, SCRIPT_VERSION, SECTOR_FUNDS, SETTINGS, SPY, STOCKS, STOCK_LIST_SOURCE,
  captureOf, isMarketSearch, marketPlanOf, nightAt, outcomeOf, picksOf, priorSession, resultsOf, rowOf, searchPlanOf, sealed, seriesOf,
  sessionsAfter, sessionsBefore, settled, shiftDays, windowOf,
} from './night.mjs';
import { benchDirOf, inputsFile, outcomeFile, readJson, savedNights, takeLock, verifyAll, writeLatest, writeOnce, liveExperiments } from './store.mjs';
import { fakeCalendarRow, fakeWorld, fetchBars, runSearches } from './sources.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
export const USAGE = 'usage: node scripts/bench/nightly-save/run.mjs [--dry | --verify] [--out <folder>]';

export function parseArgs(argv) {
  const out = { dry: false, verify: false, out: null };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--dry') out.dry = true;
    else if (a === '--verify') out.verify = true;
    else if (a === '--out' && typeof argv[i + 1] === 'string' && !argv[i + 1].startsWith('--')) { out.out = argv[i + 1]; i += 1; }
    else if (a.startsWith('--out=') && a.length > 6) out.out = a.slice(6);
    else return { ok: false, usage: `unknown or incomplete argument "${a.slice(0, 40)}"\n${USAGE}` };
  }
  if (out.dry && out.verify) return { ok: false, usage: `--dry and --verify do not go together\n${USAGE}` };
  return { ok: true, ...out };
}

/** The code that ran: the commit, the branch, and whether this folder's files are exactly as committed (the timer runs from a shared checkout). */
export const gitState = () => {
  const git = (...args) => spawnSync('git', ['-C', REPO, ...args], { encoding: 'utf8' });
  const h = git('rev-parse', 'HEAD');
  const b = git('rev-parse', '--abbrev-ref', 'HEAD');
  const s = git('status', '--porcelain', '--', 'scripts/bench/nightly-save');
  return { gitHead: h.status === 0 ? String(h.stdout).trim() : null, gitBranch: b.status === 0 ? String(b.stdout).trim() : null, benchCodeAsCommitted: s.status === 0 ? String(s.stdout).trim() === '' : null };
};

/** The two keys, from the main checkout's .env.local, and a leak scan that names any .env.local value found in a body. */
export function readKeys(file = path.join(MAIN_CHECKOUT, '.env.local')) {
  const env = parseEnv(readFileSync(file, 'utf8'));
  for (const name of ['EODHD_API_KEY', 'EXA_API_KEY']) if (!env[name]) throw new Error(`refused: ${name} is not set in ${file}`);
  const values = Object.entries(env).filter(([, v]) => typeof v === 'string' && v.length >= 8);
  return { EODHD_API_KEY: env.EODHD_API_KEY, EXA_API_KEY: env.EXA_API_KEY, leaks: (text) => values.filter(([, v]) => text.includes(v)).map(([k]) => k) };
}

const round6 = (x) => Math.round(x * 1e6) / 1e6;
const scriptOf = (cmd) => /scripts[\\/]+experiments[\\/]+[^\s"']+/i.exec(cmd)?.[0] ?? 'a script under scripts/experiments';

/**
 * One run. Everything that reaches outside is injected (tests and --dry pass fakes): `request` (bars), `calendarFetch`,
 * `exaFetch`, `keys` (a function, called only when there is something to fetch), `live` (the process check).
 */
export async function saveRun({ dir, nowMs, clock = () => Date.now(), keys, request, calendarFetch, exaFetch = globalThis.fetch, live = liveExperiments, head = null }) {
  const lock = takeLock(dir, { nowIso: new Date(nowMs).toISOString() });
  if (!lock.ok) return { status: 'skipped', line: `skipped: another run of the nightly save holds the lock (process ${lock.holder?.pid ?? 'unknown'})`, nights: [], outcomes: [] };
  try {
    const report = await runLocked({ dir, nowMs, clock, keys, request, calendarFetch, exaFetch, live, head });
    if (lock.cleared) report.notes.push(`a lock left by process ${lock.cleared.pid}, which is gone, was cleared`);
    writeLatest(dir, latestOf(dir, report, nowMs));
    return report;
  } finally {
    lock.release();
  }
}

async function runLocked({ dir, nowMs, clock, keys, request, calendarFetch, exaFetch, live, head }) {
  const report = { status: 'skipped', line: '', night: null, nights: [], outcomes: [], notes: [], priceRequests: 0 };
  const skip = (why) => Object.assign(report, { status: 'skipped', line: `skipped: ${why}` });
  const lx = live();
  if (!lx.known) return skip('the process list could not be read, so another experiment fetching could not be ruled out');
  if (lx.running.length) return skip(`another experiment is fetching (${lx.running.map((p) => `process ${p.pid}, ${scriptOf(p.commandLine)}`).join('; ')})`);
  const at = nightAt(nowMs);
  if (!at.ok) return skip(`the calendar of record has no night for ${at.today} (${at.reason})`);
  if (insideMarketHours(nowMs)) return skip('the market is open');
  if (!settled(at.night, nowMs)) return skip(`${at.night}'s bar is not final until ${SETTINGS.settleMinutes} minutes after its close`);
  const night = at.night;
  report.night = night;

  const saved = savedNights(dir);
  const toSave = saved.length === 0 ? [night] : [night, ...sessionsBefore(night, SETTINGS.catchUpSessions)].filter((d) => d >= saved[0] && !saved.includes(d)).sort();
  const pending = saved.filter((n) => !existsSync(outcomeFile(dir, n))).map((n) => ({ night: n, after: sessionsAfter(n, SETTINGS.outcomeSessions) }));
  for (const p of pending) if (p.after === null) report.notes.push(`${p.night}'s outcome cannot come due: the calendar of record ends before its tenth session`);
  const due = pending.filter((p) => p.after !== null && p.after.at(-1) <= night);
  if (toSave.length === 0 && due.length === 0) return Object.assign(report, { status: 'nothing_to_do', line: `nothing to do: ${night} is saved and no outcome is due` });

  const k = keys();
  const before = { EODHD_API_KEY: process.env.EODHD_API_KEY, EXA_API_KEY: process.env.EXA_API_KEY };
  process.env.EODHD_API_KEY = k.EODHD_API_KEY;
  process.env.EXA_API_KEY = k.EXA_API_KEY;
  try {
    const from = [...toSave.map((d) => shiftDays(d, -SETTINGS.historyDays)), ...due.map((p) => p.night)].sort()[0];
    const work = path.join(dir, 'work', new Date(nowMs).toISOString().replace(/[:.]/g, '-'));
    let bars;
    try {
      bars = await fetchBars({ symbols: ALL_SYMBOLS, from, to: night, dir: work, request, now: clock });
    } catch (err) {
      bars = { ok: false, why: String(err?.message ?? err).slice(0, 200), made: null };
    } finally {
      rmSync(path.join(work, 'bars'), { recursive: true, force: true }); // the series are not kept; requests.json is
    }
    report.priceRequests = bars.made;
    if (!bars.ok) return skip(`no bars: ${bars.why}`);
    const series = {};
    for (const s of ALL_SYMBOLS) series[s] = bars.payloads[s] ? seriesOf(bars.payloads[s]).rows : null;
    const shared = { dir, series, failed: bars.failed, made: bars.made, nowMs, clock, calendarFetch, exaFetch, k, head };
    for (const n of toSave) report.nights.push(await saveNight(n, shared));
    for (const p of due) {
      const file = outcomeOf({ night: p.night, sessions: p.after, series, capture: captureOf(p.after.at(-1), nowMs), runInfo: runInfoOf(head, { prices: bars.made }) });
      report.outcomes.push({ night: p.night, through: p.after.at(-1), written: writeOnce(outcomeFile(dir, p.night), file), missing: Object.keys(file.missing).length });
    }
  } finally {
    for (const [name, v] of Object.entries(before)) { if (v === undefined) delete process.env[name]; else process.env[name] = v; }
  }
  const wrote = report.nights.filter((n) => n.written);
  report.status = 'saved';
  report.line = `saved ${wrote.length} night(s)${wrote.length ? ` (${wrote.map((n) => `${n.night} ${n.capture}`).join(', ')})` : ''}, ${report.outcomes.filter((o) => o.written).length} outcome(s); `
    + `${report.nights.reduce((a, n) => a + n.searches.sent, 0)} searches, $${round6(report.nights.reduce((a, n) => a + n.searches.usd, 0))}`;
  return report;
}

const runInfoOf = (head, requests) => ({ gitHead: head?.gitHead ?? null, gitBranch: head?.gitBranch ?? null, benchCodeAsCommitted: head?.benchCodeAsCommitted ?? null, node: process.version, scriptVersion: SCRIPT_VERSION, requests });

async function saveNight(night, { dir, series, failed, made, nowMs, clock, calendarFetch, exaFetch, k, head }) {
  const prior = priorSession(night);
  const spyDates = (series[SPY] ?? []).filter((r) => r.date <= night).map((r) => r.date);
  const rowFor = (s) => (series[s] ? rowOf(series[s], night, spyDates) : { status: 'no_data', why: 'the price request failed' });
  const stocks = Object.fromEntries(STOCKS.map((s) => [s, rowFor(s)]));
  const market = { spy: { symbol: SPY, ...rowFor(SPY) }, sectorFunds: SECTOR_FUNDS.map((f) => ({ symbol: f.symbol, sector: f.sector, ...rowFor(f.symbol) })) };
  if (market.spy.status !== 'ok') return { night, written: false, why: 'SPY has no bar for this night', searches: { sent: 0, usd: 0 } };

  const cal = await fetchTodaysEarnings({ etDate: prior, toDate: night, apiKey: k.EODHD_API_KEY, ...(calendarFetch ? { fetchImpl: calendarFetch } : {}) });
  const results = cal.status === 'ok' ? resultsOf(cal.rows, night, prior) : [];
  const { picks, overLimit } = picksOf(stocks, results);
  const m = marketPlanOf(market, night); // sent first, every night
  const window = windowOf(prior, night);
  const s = await runSearches({ plan: [...m.plan, ...searchPlanOf(picks, night)], window, exaFetch, leaks: k.leaks, now: clock });
  const spent = { sent: s.attempted, usd: round6(s.usd) };
  // The founder's addition of 5 Dec: a night is written only once its first search (M-1) has come back. A later run
  // (the 10:00 pm one, or the catch-up) tries it again, and a later day marks it late.
  if (s.firstFailed) return { night, written: false, why: `${s.firstFailed}, so this night was not saved. A later run tries it again.`, searches: spent };
  const requests = m.notSent ? [...s.requests.slice(0, m.plan.length), m.notSent, ...s.requests.slice(m.plan.length)] : s.requests;
  const capture = captureOf(night, nowMs);
  const file = sealed({
    schema: NIGHT_SCHEMA,
    night: { sessionDate: night, priorSession: prior, ...capture },
    settings: SETTINGS,
    stockList: { source: STOCK_LIST_SOURCE, count: STOCKS.length, symbols: STOCKS },
    stocks,
    market,
    results: { calendar: { status: cal.status, reason: cal.reason ?? null, from: prior, to: night, rowsReturned: cal.rows.length }, listed: results },
    picks: { picked: picks, overLimit },
    searches: { window, textExtracts: s.textExtracts, textDroppedBecause: s.textDroppedBecause, namesDropped: s.namesDropped, stoppedBecause: s.stoppedBecause, requests },
    run: { ...runInfoOf(head, { prices: made, pricesFailed: failed, calendar: 1, searchesSent: s.attempted, searchesFailed: s.failed, searchesRefused: s.refused }), totalUsd: round6(s.usd) },
  });
  return {
    night, capture: capture.capture, daysLate: capture.daysLate, written: writeOnce(inputsFile(dir, night), file),
    spy: market.spy.movePct, funds: market.sectorFunds.map((f) => ({ symbol: f.symbol, movePct: f.movePct ?? null })),
    results, picks, overLimit,
    market: requests.filter(isMarketSearch).map((r) => ({ label: r.label, query: r.query, outcome: r.outcome, why: r.why ?? null, results: Array.isArray(r.response?.results) ? r.response.results.length : null, costUsd: r.costUsd ?? null })),
    searches: { ...spent, textExtracts: s.textExtracts, textDroppedBecause: s.textDroppedBecause, namesDropped: s.namesDropped, stoppedBecause: s.stoppedBecause },
  };
}

// ── LATEST.md ───────────────────────────────────────────────────────────────────────────────────────────────────────

const pct = (x) => (typeof x === 'number' ? `${x > 0 ? '+' : ''}${x.toFixed(2)}%` : 'no bar');
const central = (ms) => new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(ms));
/** One market search for LATEST.md: its query, how many results came back and its cost; or why it has none. */
const marketSearchOf = (r) => {
  if (r.outcome === 'not_sent') return `${r.label} not sent (${r.why})`;
  if (r.outcome !== 'ok') return `${r.label} "${r.query}" had no answer (${r.outcome})`;
  return `${r.label} "${r.query}" returned ${r.results ?? 'unreadable'} result${r.results === 1 ? '' : 's'}, $${r.costUsd}`;
};
const WHY = { move: (p) => `move ranks ${p.moveRank} of its last ${SETTINGS.lookbackMoves}`, big_move: () => `moved ${SETTINGS.bigMovePct.toFixed(1)}% or more`, volume: (p) => `volume ${p.volumeRatio.toFixed(1)}x its 20-day average`, results_after_prior_close: () => 'reported after the prior close', results_before_open: () => 'reported before this open', results_after_close: () => 'reports after this close' };

export function latestOf(dir, report, nowMs) {
  const L = ['# The bench: nightly save', '', `Last run: ${central(nowMs)} Central (${new Date(nowMs).toISOString()}).`, ''];
  if (report.status === 'skipped') L.push(`Skipped: ${report.line.replace(/^skipped: /, '')}. Nothing was saved this run.`, '');
  if (report.status === 'nothing_to_do') L.push(`Nothing to do: ${report.night} is already saved and no outcome is due. No request was made.`, '');
  for (const n of report.nights) {
    if (!n.written) { L.push(`## ${n.night}: not saved`, '', n.why ?? 'its file already exists, so it was left as it was.', ''); continue; }
    L.push(`## ${n.night} (${n.capture === 'same_night' ? 'saved the same night' : `saved ${n.daysLate} day(s) late`})`, '');
    L.push(`Market: SPY ${pct(n.spy)}. Sector funds: ${n.funds.map((f) => `${f.symbol} ${pct(f.movePct)}`).join(', ')}.`, '');
    L.push(`Market searches: ${n.market.map(marketSearchOf).join('; ')}.`, '');
    const timed = n.results.filter((r) => r.when !== 'untimed');
    L.push(`Results: ${timed.length ? timed.map((r) => `${r.symbol} ${r.when.replace(/_/g, ' ')}`).join(', ') : 'no listed company reported in the window'}${n.results.length > timed.length ? ` (and ${n.results.length - timed.length} with no time given)` : ''}.`, '');
    const marketSent = n.market.filter((r) => r.outcome !== 'not_sent').length;
    if (n.picks.length === 0) L.push(`Picked: none of the ${STOCKS.length} names, so no stock search was made. ${marketSent} market search${marketSent === 1 ? '' : 'es'} sent, $${n.searches.usd}.`, '');
    else {
      L.push(`Picked ${n.picks.length} of ${STOCKS.length} names${n.overLimit.length ? ` (${n.overLimit.length} more were past the limit of ${SETTINGS.maxPicks}: ${n.overLimit.join(', ')})` : ''}:`, '', '| # | Name | Move | Why picked |', '|---|---|---|---|');
      for (const p of n.picks) L.push(`| ${p.n} | ${p.company} (${p.symbol}) | ${pct(p.movePct)} | ${p.reasons.map((r) => WHY[r](p)).join('; ')} |`);
      L.push('', `Searches: ${n.searches.sent} sent, the market searches included, $${n.searches.usd}. Text extracts ${n.searches.textExtracts}${n.searches.textDroppedBecause ? ` (${n.searches.textDroppedBecause})` : ''}.${n.searches.namesDropped.length ? ` Left out to fit $${SETTINGS.capUsd}: ${n.searches.namesDropped.join(', ')}.` : ''}${n.searches.stoppedBecause ? ` Stopped: ${n.searches.stoppedBecause}.` : ''}`, '');
    }
  }
  for (const o of report.outcomes) L.push(`Outcome saved for ${o.night}: closes through ${o.through}${o.missing ? ` (${o.missing} symbol(s) with a gap)` : ''}.${o.written ? '' : ' (It already existed and was left as it was.)'}`);
  if (report.outcomes.length) L.push('');
  for (const note of report.notes) L.push(`Note: ${note}.`);
  if (report.notes.length) L.push('');

  const nights = savedNights(dir);
  const month = (report.night ?? new Date(nowMs).toISOString()).slice(0, 7);
  let monthUsd = 0;
  let monthNights = 0;
  for (const n of nights.filter((d) => d.startsWith(month))) { try { monthUsd += readJson(inputsFile(dir, n)).run.totalUsd ?? 0; monthNights += 1; } catch { /* counted by --verify */ } }
  const open = nights.filter((n) => !existsSync(outcomeFile(dir, n)));
  const nextDue = open.length ? sessionsAfter(open[0], SETTINGS.outcomeSessions)?.at(-1) ?? null : null;
  L.push('## The library', '', nights.length ? `Nights saved: ${nights.length}, from ${nights[0]} to ${nights.at(-1)}. Outcomes saved: ${nights.length - open.length}.` : 'Nights saved: none yet.');
  if (open.length) L.push(nextDue ? `Next outcome: ${open[0]}'s, after the close of ${nextDue}.` : `Next outcome: ${open[0]}'s, which the calendar of record cannot reach.`);
  L.push(`Search cost in ${month}: $${round6(monthUsd)} over ${monthNights} night(s).`, '', `Folder: ${dir}`, 'Check the files: node scripts/bench/nightly-save/run.mjs --verify', '');
  return L.join('\n');
}

// ── --dry ───────────────────────────────────────────────────────────────────────────────────────────────────────────

/** The run against a made-up market, in a temporary folder that is removed after. No network, no key read. */
export async function dryRun({ say = console.log, nowReal = Date.now() } = {}) {
  const at = nightAt(nowReal);
  if (!at.ok) throw new Error(`refused: the calendar of record has no night for ${at.today}`);
  const night = at.night;
  const nowMs = getSessionForDate(night).closeMs + 3 * 3_600_000;
  const [a, b, c, d] = STOCKS;
  const world = fakeWorld({ night, movers: { [a]: -9.5, [b]: 7.2 }, spikes: { [c]: 4 }, results: [fakeCalendarRow(d, night, 'AfterMarket')] });
  const dir = mkdtempSync(path.join(os.tmpdir(), 'ft-bench-dry-'));
  try {
    const report = await saveRun({
      dir, nowMs, clock: () => nowMs, request: world.request, calendarFetch: world.calendarFetch, exaFetch: world.exaFetch,
      keys: () => ({ EODHD_API_KEY: 'dry-run-not-a-key', EXA_API_KEY: 'dry-run-not-a-key', leaks: () => [] }),
      live: () => ({ known: true, running: [] }), head: gitState(),
    });
    const file = readJson(inputsFile(dir, night));
    say(`--dry: made-up prices, results and searches; nothing was sent. Would save ${inputsFile('<bench>', night)}:`);
    say(`  night ${night} (prior session ${file.night.priorSession}), ${Object.keys(file.stocks).length} stocks, SPY and ${file.market.sectorFunds.length} sector funds`);
    say(`  picks: ${file.picks.picked.map((p) => `${p.symbol} [${p.reasons.join(', ')}]`).join('; ') || 'none'}`);
    for (const r of file.searches.requests) say(`  ${r.label} ${r.kind.padEnd(7)} ${r.outcome} ${r.query}`);
    say(`  requests: ${world.counts.bars} price, ${world.counts.calendar} calendar, ${world.counts.exa} search; $${file.run.totalUsd}; ${Buffer.byteLength(readFileSync(inputsFile(dir, night)))} bytes; sha256 ${file.run.contentSha256}`);
    say(`  ${report.line}`);
    say('\n--- LATEST.md as it would read ---\n');
    say(readFileSync(path.join(dir, 'LATEST.md'), 'utf8'));
    return { report, counts: world.counts };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// ── main ────────────────────────────────────────────────────────────────────────────────────────────────────────────

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.ok) { console.error(args.usage); process.exitCode = 2; return; }
  if (args.dry) { await dryRun(); return; }
  const dir = benchDirOf({ out: args.out, envDir: process.env.FT_BENCH_DIR || null });
  if (args.verify) {
    const r = verifyAll(dir);
    for (const f of r) console.log(`${f.ok ? 'holds ' : 'BROKEN'} ${f.file}`);
    console.log(`${r.filter((f) => f.ok).length} of ${r.length} files hold their hash`);
    if (r.some((f) => !f.ok)) process.exitCode = 1;
    return;
  }
  const report = await saveRun({ dir, nowMs: Date.now(), keys: () => readKeys(), head: gitState() });
  console.log(`[${new Date().toISOString()}] ${report.line}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => { console.error(String(err?.message ?? err).slice(0, 300)); process.exitCode = 1; });
}
