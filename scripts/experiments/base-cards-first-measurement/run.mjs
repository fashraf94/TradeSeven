#!/usr/bin/env node
// scripts/experiments/base-cards-first-measurement/run.mjs
//
// The two base cards, first measurement (experiment prompt of 3 Dec 2026) — THE RUN. Code only: no model, no Exa, no
// desk. The only file here that imports the Admin SDK (directions-paper-test/lib.mjs writeVerbGrep checks it).
//
//   0  the write-verb grep; the run window (rule 8: a trading day from 5:05 pm Central, or a day the market is
//      closed); no other experiment's fetch holding a lock
//   1  L (setup-frequency/storeReplay.mjs lastCompletedSessionAt) and the 119 nights before it
//   2  the production read, through the read-only proxy (readProduction.mjs); ids replaced by labels
//   3  the daily bars: SPY alone first as a probe, then the rest (fetch.mjs; cap 160)
//   4  STAGE 1: every night's record, from data dated on or before that night, written to disk (stage1/nights.json)
//   5  the 5-minute bars: the watchlists' symbols and the real fills' symbols, the first request a probe that must
//      reach the first night's next session's 9:55 bar, else STOP (rule 5) (fetch.mjs; cap 150)
//   6  STAGE 2: stage 1's records READ BACK FROM DISK, then the close, the first window and the open (stage2.mjs)
//   7  the counts (counts.mjs) and the two outputs (render.mjs)
//
// --dry runs every step on invented bars and an invented export: no network, no Firestore, no key read.
//
// USAGE: node scripts/experiments/base-cards-first-measurement/run.mjs [--dry] [--run <name>]

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeVerbGrep, readOnlyDb, parseEnv, MAIN_ENV, LABELS_DUMP, scrubberOf, UID_SHAPE } from '../directions-paper-test/lib.mjs';
import { runWindowOpen } from '../observation-first-paper-test/runtime.mjs';
import { lastCompletedSessionAt } from '../setup-frequency/storeReplay.mjs';
import { getSessionForDate } from '../../../api/_utils/marketSchedule.js';
import { STOCK_UNIVERSE, TICKER_TO_SECTOR } from '../../../api/_utils/rankingConfig.js';
import { CANDIDATE_UNIVERSE } from '../../../api/_utils/mandateCandidateUniverse.js';
import { isUniverseStock, normSymbol, classificationOf } from '../../../api/_utils/practiceField/symbols.js';
import { barStartMs } from '../../../api/_utils/filmTape/bars.js';
import { readSetupRecords, readStoredLists, readBooks, DIVERSIFIER_ID } from './readProduction.mjs';
import { fetchDaily, fetchFiveMinute, DAILY_CAP, INTRADAY_CAP } from './fetch.mjs';
import { buildNight } from './stage1.mjs';
import { checkNight, checkFill } from './stage2.mjs';
import { windowBarStart } from './prices.mjs';
import { factsOf } from './cards.mjs';
import { replayOne } from '../setup-frequency/storeReplay.mjs';
import { unitsOf, populationA, bySource, overlapTest, storedVsRebuilt, crossCheck, missingInputs, perSession, fillSummary, countUnits } from './counts.mjs';
import { TREND_GATES, DIVERSIFIER_GATES } from './cards.mjs';
import { renderFounderFile, renderReportTables } from './render.mjs';
import { invented } from './dryRun.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(HERE, '..', '..', '..');
const NIGHTS = 119;
const LOOKBACK_DAYS = 160;
const SPY = 'SPY';
const SECTOR_FUNDS = Object.keys(STOCK_UNIVERSE);
const SETUP_COUNT_REPLAY = 'C:/Users/fashr/Documents/FantasyTrades/SetupFrequency/run-20261117/replay.json';
const OUTPUT_PARENTS = ['C:/Users/fashr/portfolio-duel/scripts/output', ...(() => {
  const root = 'C:/Users/fashr/portfolio-duel/.claude/worktrees';
  try { return readdirSync(root).map((w) => `${root}/${w}/scripts/output`); } catch { return []; }
})()];

function die(msg) { console.error(`\nFATAL: ${msg}`); process.exit(1); }
const writeJson = (file, v) => { mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file, `${JSON.stringify(v, null, 1)}\n`); };
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));

/** The run folder under the git-ignored scripts/output/; stops when git would not ignore it. */
function runFolder(run) {
  const rel = `scripts/output/base-cards-first-measurement/${run}`;
  const probe = spawnSync('git', ['check-ignore', '-q', `${rel}/BASE_CARDS_FOR_THE_FOUNDER.md`], { cwd: PROJECT_ROOT });
  if (probe.status !== 0) die(`${rel} is not ignored by git: nothing is written`);
  const dir = path.join(PROJECT_ROOT, rel);
  mkdirSync(dir, { recursive: true });
  return dir;
}

/** Rule 8: no other experiment's fetch running — any requests.lock under another experiment's output folder. */
function otherFetchLocks(ownDir) {
  const hits = [];
  const walk = (dir, depth) => {
    if (depth > 3) return; // <output>/<experiment>/<run>/[daily|intraday]/requests.lock
    let entries;
    try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) { if (e.name !== 'node_modules') walk(p, depth + 1); } else if (e.name === 'requests.lock' && !path.resolve(p).startsWith(path.resolve(ownDir))) hits.push(p);
    }
  };
  for (const parent of OUTPUT_PARENTS) walk(parent, 0);
  return hits;
}

/** The `n` sessions before `L`, oldest first (the calendar of record). */
export function nightsBefore(L, n) {
  const out = [];
  let d = L;
  while (out.length < n) {
    d = getSessionForDate(d)?.previousEtDate;
    if (!d) return null;
    out.push(d);
  }
  return out.reverse();
}

/**
 * The 5-minute bars (rule 5): one request per plan symbol not yet in the run's request log (a symbol already asked,
 * failed or not, is never asked again). The first symbol not yet asked is the probe, and it must reach the first
 * night's next session's 9:55 bar. STOP (rule 5) on: the probe answering no bars, its earliest bar later than that,
 * or a second transport failure (the first one, AAPL at 18:42 CST on 3 Dec, came 70 ms after the request, after 12
 * idle minutes: a reused idle connection is the likely cause, so it does not by itself say what the function can reach).
 */
async function fetchIntraday({ plan, firstNext, L, runDir, say }) {
  const probeStart = windowBarStart(firstNext, 'open30');
  const hoursBack = Math.ceil((Date.now() - (probeStart - 2 * 86_400_000)) / 3_600_000);
  const counterFile = path.join(runDir, 'intraday', 'requests.json');
  const logOf = () => (existsSync(counterFile) ? readJson(counterFile).log : []);
  const asked = new Set(logOf().map((e) => e.symbol));
  const earlierTransport = logOf().filter((e) => e.outcome.startsWith('failed:')).length;
  const unasked = plan.filter((s) => !asked.has(s));
  let earliestIso = null;
  if (unasked.length > 0) {
    const probeSym = unasked[0];
    say(`5-minute probe: ${probeSym} (${asked.size} symbol(s) asked before, never asked again); hoursBack ${hoursBack}`);
    const probe = await fetchFiveMinute({ symbols: [probeSym], from: firstNext, to: L, hoursBack, runDir });
    const entry = logOf().find((e) => e.symbol === probeSym);
    if (entry?.outcome.startsWith('failed:')) {
      die(`the 5-minute probe (${probeSym}) failed at transport (${entry.outcome})${earlierTransport > 0 ? ': a second transport failure' : ''}: STOP (rule 5)`);
    }
    const bars = probe.payloads[probeSym];
    if (!Array.isArray(bars) || bars.length === 0) die(`the 5-minute probe (${probeSym}) returned no bars: STOP (rule 5)`);
    const earliest = Math.min(...bars.map((b) => barStartMs(b.datetime)).filter(Number.isFinite));
    earliestIso = new Date(earliest).toISOString();
    say(`5-minute probe: ${bars.length} bars, earliest ${earliestIso}, needed ${new Date(probeStart).toISOString()}`);
    if (!(earliest <= probeStart)) die('the 5-minute probe does not reach the first night\'s next session\'s 9:55 bar: STOP (rule 5)');
    await fetchFiveMinute({ symbols: unasked.slice(1), from: firstNext, to: L, hoursBack, runDir });
  }
  const candles = {};
  for (const s of plan) {
    const f = path.join(runDir, 'intraday', 'bars', `${s}.json`);
    if (existsSync(f)) candles[s] = readJson(f).payload;
  }
  const log = logOf();
  const failed = log.filter((e) => !e.outcome.startsWith('rows:') || e.outcome === 'rows:0').map((e) => e.symbol);
  say(`5-minute series on hand: ${Object.keys(candles).length} of ${plan.length}; requests made ${log.length}; failed or empty: ${failed.join(', ') || 'none'}`);
  return { candles, intraday: { made: log.length, failed, outcomes: log.map((e) => ({ symbol: e.symbol, outcome: e.outcome })), hoursBack, probeEarliest: earliestIso } };
}

/** Today's candidate list (prompt §2): the curated universe as candidatesOf filters it (agentSources.js:67). */
export function todaysList() {
  return [...new Set(CANDIDATE_UNIVERSE.map(normSymbol).filter((s) => s !== null && isUniverseStock(s)))].sort();
}

async function main() {
  const t0 = Date.now();
  const grep = writeVerbGrep(HERE);
  if (grep.hits.length > 0) die(`write-verb grep failed:\n  ${grep.hits.join('\n  ')}`);
  const argv = process.argv;
  const dry = argv.includes('--dry');
  if (!dry && !runWindowOpen()) die('outside the run window (rule 8): a trading day from 5:05 pm Central, or a day the market is closed');
  const runName = argv.includes('--run') ? argv[argv.indexOf('--run') + 1] : `${dry ? 'dry' : 'run'}-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`;
  const runDir = runFolder(runName);
  const locks = otherFetchLocks(runDir);
  if (!dry && locks.length > 0) die(`another experiment's fetch holds a lock (rule 8):\n  ${locks.join('\n  ')}`);
  const log = [];
  const say = (line) => { console.log(line); log.push(line); };

  // ── 1. L and the nights. ──
  const last = lastCompletedSessionAt(Date.now());
  if (!last.ok) die('the calendar cannot name the last completed session');
  const L = dry ? '2026-12-03' : last.session;
  // --dry-nights N shortens a DRY run for quick checks only; a real run always counts all 119 nights.
  const dryNights = dry && argv.includes('--dry-nights') ? Number(argv[argv.indexOf('--dry-nights') + 1]) : null;
  const nights = nightsBefore(L, NIGHTS)?.slice(dryNights ? -dryNights : 0);
  if (!nights) die('the calendar runs out');
  const nextOf = Object.fromEntries(nights.map((n, i) => [n, i + 1 < nights.length ? nights[i + 1] : L]));
  const from = new Date(Date.parse(`${nights[0]}T12:00:00Z`) - LOOKBACK_DAYS * 86_400_000).toISOString().slice(0, 10);
  say(`L ${L}; nights ${nights[0]} .. ${nights[nights.length - 1]} (${nights.length}); daily range ${from} .. ${L}`);
  const today = todaysList();
  say(`today's candidate list: ${today.length} names`);

  // ── 2. The production read (or the invented export). ──
  let exp;
  let ids = [];
  let reads = {};
  let env = {};
  const fake = dry ? invented({ nights, L, from, list: today, funds: SECTOR_FUNDS }) : null;
  // --from-disk: the run's own production read, already on disk (production.json, ids already replaced by labels),
  // stands in for a second read; no Firestore client is made. --fetch-only also takes stage 1 from disk and stops after
  // the 5-minute bars (the resume after the first run's probe failed at transport, 3 Dec).
  const fetchOnly = argv.includes('--fetch-only');
  const productionFromDisk = fetchOnly || argv.includes('--from-disk');
  const productionFile = path.join(runDir, 'production.json');
  if (dry) {
    exp = fake.export;
  } else if (productionFromDisk) {
    if (!existsSync(productionFile)) die('--from-disk: no production.json in the run folder');
    const saved = readJson(productionFile);
    reads = saved.reads;
    delete saved.reads;
    exp = saved;
    env = parseEnv(MAIN_ENV);
    say(`env EODHD_API_KEY: ${env.EODHD_API_KEY ? 'present' : 'ABSENT'} (value not printed); production read taken from the run's own production.json (no second read)`);
    if (!env.EODHD_API_KEY) die('a credential is missing');
    if (fetchOnly) {
      const stage1File = path.join(runDir, 'stage1', 'nights.json');
      if (!existsSync(stage1File)) die('--fetch-only: no stage1/nights.json in the run folder');
      const recs = readJson(stage1File);
      if (recs.length !== nights.length || recs[0].night !== nights[0]) die('--fetch-only: stage 1 on disk is for other nights');
      process.env.EODHD_API_KEY = env.EODHD_API_KEY;
      const watch = [...new Set(recs.flatMap((r) => [...r.trend.watchlist, ...r.cash.watchlist, ...r.popA.flatMap((b) => b.watchlist)]))].sort();
      const fills = exp.books.flatMap((b) => b.fills.map((f) => f.symbol)).filter(Boolean);
      const plan = [...new Set([...watch, ...fills])];
      say(`5-minute plan: ${plan.length} requests (cap ${INTRADAY_CAP}): ${watch.length} watchlist symbols, ${new Set(fills).size} fill symbols`);
      if (plan.length > INTRADAY_CAP) die('the 5-minute plan is over its cap: nothing is sent');
      await fetchIntraday({ plan, firstNext: nextOf[nights[0]], L, runDir, say });
      writeFileSync(path.join(runDir, 'fetch-only.log'), `${log.join('\n')}\n`);
      say(`fetch-only: done in ${Math.round((Date.now() - t0) / 1000)} s`);
      return;
    }
  } else {
    env = parseEnv(MAIN_ENV);
    for (const k of ['FIREBASE_ADMIN_CREDENTIALS', 'EODHD_API_KEY']) say(`env ${k}: ${env[k] ? 'present' : 'ABSENT'} (value not printed)`);
    if (!env.FIREBASE_ADMIN_CREDENTIALS || !env.EODHD_API_KEY) die('a credential is missing');
    const dump = readJson(LABELS_DUMP);
    const founderUid = (dump.battles || []).find((b) => b.acct === 'founder')?.doc?.ownerId;
    if (typeof founderUid !== 'string') die('the labels dump names no founder');
    const { initializeApp, getApps, cert } = await import('firebase-admin/app');
    const { getFirestore } = await import('firebase-admin/firestore');
    if (getApps().length === 0) initializeApp({ credential: cert(JSON.parse(env.FIREBASE_ADMIN_CREDENTIALS)) });
    const ro = readOnlyDb(getFirestore(), reads);
    const storedLists = await readStoredLists(ro, { nights });
    const listSymbols = [...new Set([...today, ...Object.values(storedLists.lists).flat()])];
    const setup = await readSetupRecords(ro, { nights, symbols: listSymbols });
    const bookRead = await readBooks(ro, { nights, founderUid });
    ids = [founderUid, ...bookRead.ids];
    exp = { setup: setup.records, setupCounts: setup.counts, ruleSet: setup.ruleSet, storedLists: storedLists.lists, listMeta: storedLists.meta, books: bookRead.books };
  }
  const { scrub, leaks } = scrubberOf(ids.map((id, i) => [id, `id-${i}`]));
  const writeScrubbed = (file, value) => {
    const text = scrub(`${JSON.stringify(value, null, 1)}\n`);
    const l = leaks(text);
    if (l.ids > 0) die(`an id would be written to ${path.basename(file)}: nothing more is written`);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, text);
  };
  if (!productionFromDisk) writeScrubbed(productionFile, { ...exp, reads });
  const divBooks = exp.books.filter((b) => b.archetype === DIVERSIFIER_ID);
  say(`live books: ${exp.books.length} (${exp.books.map((b) => `${b.label}: ${b.archetype}`).join('; ')}); Diversifier books: ${divBooks.length}`);

  // ── 3. The daily bars: SPY first as a probe, then the rest. ──
  const held = divBooks.flatMap((b) => Object.values(b.holdingsByNight).flatMap((s) => (s ? Object.keys(s.values) : [])));
  const fillSymbols = exp.books.flatMap((b) => b.fills.map((f) => f.symbol)).filter(Boolean);
  const stockSymbols = [...new Set([...today, ...Object.values(exp.storedLists).flat(), ...held, ...fillSymbols])].sort();
  const dailyPlan = [SPY, ...SECTOR_FUNDS, ...stockSymbols.filter((s) => s !== SPY && !SECTOR_FUNDS.includes(s))];
  say(`daily plan: ${dailyPlan.length} requests (cap ${DAILY_CAP})`);
  if (dailyPlan.length > DAILY_CAP) die('the daily plan is over its cap: nothing is sent');
  let payloads;
  let daily = { made: 0, failed: [] };
  if (dry) payloads = fake.payloads;
  else {
    process.env.EODHD_API_KEY = env.EODHD_API_KEY;
    const probe = await fetchDaily({ symbols: [SPY], from, to: L, runDir });
    const spyRows = probe.payloads[SPY] || (existsSync(path.join(runDir, 'daily', 'bars', `${SPY}.json`)) ? readJson(path.join(runDir, 'daily', 'bars', `${SPY}.json`)).payload : null);
    if (!spyRows) die('the SPY request failed: nothing else is sent');
    if (spyRows[0]?.date !== L) die(`SPY's series ends on ${spyRows[0]?.date}, not on L (${L}): nothing else is sent`);
    const rest = await fetchDaily({ symbols: dailyPlan.slice(1), from, to: L, runDir });
    payloads = {};
    for (const s of dailyPlan) {
      const f = path.join(runDir, 'daily', 'bars', `${s}.json`);
      if (existsSync(f)) payloads[s] = readJson(f).payload;
    }
    daily = { made: rest.made, failed: [...probe.failed, ...rest.failed], stoppedForHours: rest.stoppedForHours };
  }
  say(`daily series on hand: ${Object.keys(payloads).length} of ${dailyPlan.length}; failed: ${daily.failed.length}`);

  // ── 4. STAGE 1, written to disk. ──
  const fundOf = (s) => TICKER_TO_SECTOR[s] ?? null;
  const records = [];
  for (const night of nights) {
    const stored = exp.storedLists[night];
    const list = stored || today;
    const books = divBooks.filter((b) => b.createdEt && b.createdEt <= night).map((b) => ({ label: b.label, state: b.holdingsByNight[night] ?? null }));
    records.push(buildNight({ night, list, listSource: stored ? 'stored' : 'today', payloads, storedRecords: exp.setup[night] || {}, fundOf, sectorOf: classificationOf, books, spy: SPY }));
  }
  const stage1File = path.join(runDir, 'stage1', 'nights.json');
  writeJson(stage1File, records);
  say(`stage 1: ${records.length} nights written to disk`);

  // ── 5. The 5-minute bars. ──
  const onWatch = [...new Set(records.flatMap((r) => [...r.trend.watchlist, ...r.cash.watchlist, ...r.popA.flatMap((b) => b.watchlist)]))].sort();
  const intradayPlan = [...new Set([...onWatch, ...fillSymbols])];
  say(`5-minute plan: ${intradayPlan.length} requests (cap ${INTRADAY_CAP}): ${onWatch.length} watchlist symbols, ${new Set(fillSymbols).size} fill symbols`);
  if (intradayPlan.length > INTRADAY_CAP) die('the 5-minute plan is over its cap: nothing is sent');
  const firstNext = nextOf[nights[0]];
  let candles = {};
  let intraday = { made: 0, failed: [] };
  if (dry) candles = fake.candles;
  else if (intradayPlan.length > 0) ({ candles, intraday } = await fetchIntraday({ plan: intradayPlan, firstNext, L, runDir, say }));

  // ── 6. STAGE 2, from stage 1's file on disk. ──
  const fromDisk = readJson(stage1File);
  const checks = {};
  for (const r of fromDisk) checks[r.night] = checkNight({ night: r, next: nextOf[r.night], payloads, candlesOf: (s) => candles[s] || null, fetchFailed: new Set(intraday.failed || []) });
  const prevOf = (session) => getSessionForDate(session)?.previousEtDate ?? null;
  const fillChecks = [];
  for (const b of exp.books) {
    for (const fill of b.fills) {
      const before = prevOf(fill.session);
      const payload = payloads[fill.symbol];
      let levelsFacts = null;
      const storedBefore = exp.setup[before]?.[fill.symbol]?.entry ?? null;
      const entry = storedBefore || (payload && before ? replayOne({ series: payload.filter((r) => r.date <= before), symbol: fill.symbol, session: before, fetchedAt: 'stage2' }).entry : null);
      if (entry) levelsFacts = factsOf(entry);
      fillChecks.push({ book: b.label, levelsSource: storedBefore ? 'stored' : (entry ? 'rebuilt' : 'none'), ...checkFill({ fill, candles: candles[fill.symbol] || null, payload, levelsFacts, fetched: Boolean(candles[fill.symbol]) }) });
    }
  }
  writeJson(path.join(runDir, 'stage2.json'), { checks, fillChecks });

  // ── 7. The counts and the outputs. ──
  const trendIds = TREND_GATES.map((g) => g.id);
  const divIds = DIVERSIFIER_GATES.map((g) => g.id);
  const bookUnits = unitsOf(fromDisk, 'books');
  let theirs = null;
  if (existsSync(SETUP_COUNT_REPLAY) && !dry) theirs = readJson(SETUP_COUNT_REPLAY).bySymbol;
  const counts = {
    meta: {
      L, nights: { first: nights[0], last: nights[nights.length - 1], count: nights.length }, todaysList: today.length,
      storedListNights: Object.keys(exp.storedLists).length, listMeta: exp.listMeta, setupCounts: exp.setupCounts, ruleSet: exp.ruleSet,
      setupSources: fromDisk.reduce((o, r) => { o[r.setupSource] = (o[r.setupSource] || 0) + 1; return o; }, {}),
      books: exp.books.map((b) => ({ label: b.label, archetype: b.archetype, epochArchetypes: b.epochArchetypes, createdEt: b.createdEt, nightsInWindow: b.nightsInWindow, fills: b.fills.length, ideas: b.ideaCount })),
      daily: { planned: dailyPlan.length, ...daily }, intraday: { planned: intradayPlan.length, watchlistSymbols: onWatch.length, ...intraday },
      reads, dry, elapsedMs: Date.now() - t0,
    },
    trend: bySource(unitsOf(fromDisk, 'trend'), checks, trendIds),
    cash: bySource(unitsOf(fromDisk, 'cash'), checks, divIds),
    books: populationA(bookUnits, checks, divIds, divBooks.map((b) => b.label)),
    overlap: overlapTest(bookUnits),
    storedVsRebuilt: storedVsRebuilt(fromDisk),
    crossCheck: theirs ? crossCheck(fromDisk, theirs) : null,
    missing: missingInputs(fromDisk, checks),
    perSession: perSession(fromDisk, checks),
    fills: fillSummary(fillChecks),
  };
  const countsForReport = { ...counts, crossCheck: counts.crossCheck ? { ...counts.crossCheck, differ: counts.crossCheck.differ.length } : null };
  writeScrubbed(path.join(runDir, 'counts.json'), countsForReport);
  const tables = renderReportTables(countsForReport);
  const tablesText = scrub(tables);
  if (leaks(tablesText).ids > 0 || (tablesText.match(UID_SHAPE) || []).length > 0) die('the report tables carry an id-shaped token');
  writeFileSync(path.join(runDir, 'REPORT_TABLES.md'), tablesText);
  const founder = scrub(renderFounderFile({ counts, records: fromDisk, checks, fillChecks, divBooks, crossDiffer: counts.crossCheck?.differ ?? [] }));
  if (leaks(founder).ids > 0 || (founder.match(UID_SHAPE) || []).length > 0) die('the founder\'s file carries an id or an id-shaped token');
  const founderFile = path.join(runDir, 'BASE_CARDS_FOR_THE_FOUNDER.md');
  writeFileSync(founderFile, founder);
  writeFileSync(path.join(runDir, 'run.log'), `${log.join('\n')}\n`);
  say(`done in ${Math.round((Date.now() - t0) / 1000)} s`);
  console.log(founderFile);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((err) => die(err?.stack || err?.message));
}
