// scripts/experiments/base-cards-v0-2-candidates/run.mjs
//
// Two v0.2 candidates for the base cards, tested on an earlier stretch (experiment prompt of 5 Dec 2026) — THE RUN.
// Code only: no model call, no search, no production read or write. The test imports its todaysList, failedSymbols and
// intradayFailedEntry; retry.mjs imports otherLocks and intradayFailedEntry.
//
//   0  the write-verb grep; the run window (a trading day from 5:05 pm Central, or a day the market is closed); no
//      other experiment's fetch holding a lock in any worktree's scripts/output (checked before every request stage)
//   1  the stretch (stretch.mjs, as the founder ruled on 5 Dec 2026) and the data edge; today's candidate list
//   2  THE TWO PROBES ON SPY, the first requests (prompt §3): the daily series must hold at least 60 sessions before
//      the first night; the 5-minute series must hold the bar ending 10:00 am Eastern on the session after the first
//      night. Either fails: STOP and print the furthest reachable night. The official open never stands in.
//      `--probe` stops here and prints the request plan: THE WAIT (prompt §7 step 4).
//   3  the daily bars for the rest (the first measurement's fetch.mjs fetchDaily, called unchanged; cap 160), asked
//      only up to the edge, and every series cut at the edge
//   4  STAGE 1 (the first measurement's stage1.mjs buildNight, called unchanged) on every night, written to disk and
//      read back; today's list on every night, no stored records, no books: every level "rebuilt"
//   5  the 5-minute bars (fetch.mjs fetchFiveMinute, called unchanged; cap 150) for SPY, the funds and every stock with
//      a plan at 1 to 1 or better at a close; every series cut at the edge
//   6  STAGE 2 (stage2.mjs checkNight, called unchanged): the close and 10:00
//   7  the results calendar (calendar.mjs; cap 30)
//   8  the trades: the baseline's, each followed once by the replay's follower (follow.mjs followTrade, unchanged) with
//      L = the edge; the entry tests (entry.mjs); the benchmarks (follow.mjs benchmarkReturn); the hold (calendar.mjs).
//      Checks: no trade still running; F skips exactly the baseline trades in the replay's closest stop band.
//   9  the counts (counting.mjs), the tables and the readable file (render.mjs)
//
// After the founder's ruling on Q-1 (5 Dec 2026, "re-ask once"), retry.mjs re-asks the five failed requests once into
// a copy of the run's folder, and this script re-counts that copy with no request (every series is in the counters).
// A symbol whose retry answered is not counted as failed (failedSymbols); nothing else here changed.
//
// --dry   every step on invented data (dry.mjs) through the same guarded fetchers: no network, no key read.
//
// USAGE: node scripts/experiments/base-cards-v0-2-candidates/run.mjs [--dry | --probe] [--run <name>]

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeVerbGrep, parseEnv, MAIN_ENV } from '../directions-paper-test/lib.mjs';
import { runWindowOpen } from '../observation-first-paper-test/runtime.mjs';
import { replayOne } from '../setup-frequency/storeReplay.mjs';
import { STOCK_UNIVERSE, TICKER_TO_SECTOR } from '../../../api/_utils/rankingConfig.js';
import { CANDIDATE_UNIVERSE } from '../../../api/_utils/mandateCandidateUniverse.js';
import { isUniverseStock, normSymbol, classificationOf } from '../../../api/_utils/practiceField/symbols.js';
import { fetchDaily, fetchFiveMinute, DAILY_CAP, INTRADAY_CAP } from '../base-cards-first-measurement/fetch.mjs';
import { buildNight, cutAt } from '../base-cards-first-measurement/stage1.mjs';
import { checkNight } from '../base-cards-first-measurement/stage2.mjs';
import { windowBarStart, firstWindowPrice, priceBasisChanged } from '../base-cards-first-measurement/prices.mjs';
import { levelsOf, planAt, factsOf } from '../base-cards-first-measurement/cards.mjs';
import { followTrade, benchmarkReturn } from '../base-cards-ten-session-replay/follow.mjs';
import { plansOf, closeQualifiedSymbols, entryClassOf } from '../base-cards-ten-session-replay/trades.mjs';
import { stretchOf, nextOf, dailyFromOf, cutDaily, cutCandles, sessionsBefore, calendarWindows, lookbackGaps, windowHasGap, PROBE_SESSIONS_BEFORE } from './stretch.mjs';
import { entryTests } from './entry.mjs';
import { fetchCalendar, calendarIndex, resultsInsideHold, calendarSymbolOf, CAP_CALENDAR } from './calendar.mjs';
import { GROUPS, groupCountsOf } from './counting.mjs';
import { renderReportTables, renderFounderFile } from './render.mjs';
import { inventedWorld, dryRequests, DRY_NOW } from './dry.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(HERE, '..', '..', '..');
const SPY = 'SPY';
const SECTOR_FUNDS = Object.keys(STOCK_UNIVERSE);
const OUTPUT_PARENTS = ['C:/Users/fashr/portfolio-duel/scripts/output', ...(() => {
  const root = 'C:/Users/fashr/portfolio-duel/.claude/worktrees';
  try { return readdirSync(root).map((w) => `${root}/${w}/scripts/output`); } catch { return []; }
})()];

function die(msg) { console.error(`\nFATAL: ${msg}`); process.exit(1); }
const writeJson = (file, v) => { mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file, `${JSON.stringify(v, null, 1)}\n`); };
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));

function runFolder(run) {
  const rel = `scripts/output/base-cards-v0-2-candidates/${run}`;
  const probe = spawnSync('git', ['check-ignore', '-q', `${rel}/V0_2_CANDIDATES_FOR_THE_FOUNDER.md`], { cwd: PROJECT_ROOT });
  if (probe.status !== 0) die(`${rel} is not ignored by git: nothing is written`);
  const dir = path.join(PROJECT_ROOT, rel);
  mkdirSync(dir, { recursive: true });
  return dir;
}

/** Any *.lock under any worktree's scripts/output (depth 6), other than this run's own: another experiment is fetching. */
export function otherLocks(ownDir, parents = OUTPUT_PARENTS) {
  const hits = [];
  const walk = (dir, depth) => {
    if (depth > 6) return;
    let entries;
    try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) { if (e.name !== 'node_modules' && e.name !== 'bars') walk(p, depth + 1); } else if (e.name.endsWith('.lock') && !path.resolve(p).startsWith(path.resolve(ownDir))) hits.push(p);
    }
  };
  for (const parent of parents) walk(parent, 0);
  return hits;
}

/** A 5-minute request failed when it returned no bars (stage 2 reads an empty series as failed too). */
export const intradayFailedEntry = (e) => !e.outcome.startsWith('rows:') || e.outcome === 'rows:0';

/**
 * The symbols whose every request failed by `bad`. A symbol a later retry answered (retry.mjs, the founder's ruling of
 * 5 Dec 2026) is not failed; with no retry in the log this is every symbol of a failed entry, as before.
 */
export function failedSymbols(log, bad) {
  const failed = [...new Set(log.filter(bad).map((e) => e.symbol))];
  return failed.filter((s) => !log.some((e) => e.symbol === s && !bad(e)));
}

/** Today's candidate list: the first measurement's run.mjs todaysList, restated (that file is not imported; a test pins the two equal). */
export const todaysList = () => [...new Set(CANDIDATE_UNIVERSE.map(normSymbol).filter((s) => s !== null && isUniverseStock(s)))].sort();

/** The request plan (prompt §7 step 4). */
function requestPlan({ list, windows, from, stretch, made }) {
  const daily = 1 + SECTOR_FUNDS.length + list.length;
  const intradayMax = 1 + SECTOR_FUNDS.length + list.length;
  return {
    daily: { total: daily, made: made.daily, cap: DAILY_CAP, from, to: stretch.edge },
    intraday: { atMost: intradayMax, made: made.intraday, cap: INTRADAY_CAP },
    calendar: { total: windows.length, made: made.calendar, cap: CAP_CALENDAR, from: windows[0]?.from, to: windows[windows.length - 1]?.to },
    lines: [
      `  daily bars  ${daily} series in all (SPY, ${SECTOR_FUNDS.length} sector funds, ${list.length} stocks on today's list), ${from} to ${stretch.edge}; ${made.daily} made so far (the probe); cap ${DAILY_CAP}`,
      `  5-minute    at most ${intradayMax} series (SPY, the funds, and the stocks with a plan at 1 to 1 or better at a close: known after stage 1); ${made.intraday} made so far (the probe); cap ${INTRADAY_CAP}`,
      `  calendar    ${windows.length} windows of 7 days, ${windows[0]?.from} to ${windows[windows.length - 1]?.to}; ${made.calendar} made so far; cap ${CAP_CALENDAR}`,
      '  models 0, search 0; no production read or write',
    ],
  };
}

const countOf = (file) => (existsSync(file) ? readJson(file).made : 0);

/** The two probes on SPY (prompt §3). Returns the outcome; writes probes.json. */
async function runProbes({ runDir, stretch, next, from, say, fake }) {
  const opts = fake ? { now: () => DRY_NOW } : {};
  const first = stretch.first;
  const firstNext = next[first];
  const onDisk = (kind) => { const f = path.join(runDir, kind, 'bars', `${SPY}.json`); return existsSync(f) ? readJson(f).payload : null; };

  const d = await fetchDaily({ symbols: [SPY], from, to: stretch.edge, runDir, ...(fake ? { request: fake.daily } : {}), ...opts });
  const dailyRows = cutDaily(d.payloads[SPY] || onDisk('daily'), stretch.edge);
  const before = sessionsBefore(dailyRows, first);
  const earliest = dailyRows.length ? dailyRows.map((r) => r.date).sort()[0] : null;
  const dailyOk = before >= PROBE_SESSIONS_BEFORE && dailyRows.some((r) => r.date === first);
  say(`probe 1, daily SPY: ${dailyRows.length} rows to the edge, earliest ${earliest}; ${before} sessions before the first night (${first}); needed ${PROBE_SESSIONS_BEFORE} and a row on the night: ${dailyOk ? 'PASS' : 'FAIL'}`);

  const probeStart = windowBarStart(firstNext, 'open30');
  const nowMs = fake ? DRY_NOW : Date.now();
  const hoursBack = Math.ceil((nowMs - (probeStart - 2 * 86_400_000)) / 3_600_000);
  const p5 = await fetchFiveMinute({ symbols: [SPY], from: firstNext, to: stretch.edge, hoursBack, runDir, ...(fake ? { request: fake.intraday } : {}), ...opts });
  const bars = cutCandles(p5.payloads[SPY] || onDisk('intraday'), stretch.edge) || [];
  const fw = firstWindowPrice(bars, firstNext);
  const intradayOk = fw !== null;
  say(`probe 2, 5-minute SPY (hoursBack ${hoursBack}): ${bars.length} bars to the edge; the bar ending 10:00 on ${firstNext} ${intradayOk ? `holds ${fw}: PASS` : 'is missing: FAIL'}`);

  const out = { at: new Date(nowMs).toISOString(), first, firstNext, daily: { ok: dailyOk, rows: dailyRows.length, earliest, sessionsBeforeFirst: before }, intraday: { ok: intradayOk, bars: bars.length, firstWindow: fw, hoursBack } };
  if (!dailyOk) {
    // The furthest reachable night: the earliest night of the stretch with 60 sessions before it and a row on it.
    out.daily.furthestNight = stretch.nights.find((n) => sessionsBefore(dailyRows, n) >= PROBE_SESSIONS_BEFORE && dailyRows.some((r) => r.date === n)) ?? null;
    say(`  the furthest reachable night by the daily series: ${out.daily.furthestNight ?? 'none in the stretch'}`);
  }
  if (!intradayOk) {
    out.intraday.furthestNight = stretch.nights.find((n) => firstWindowPrice(bars, next[n]) !== null) ?? null;
    say(`  the furthest reachable night by the 5-minute series: ${out.intraday.furthestNight ?? 'none in the stretch'}`);
  }
  out.ok = dailyOk && intradayOk;
  writeJson(path.join(runDir, 'probes.json'), out);
  return out;
}

async function main() {
  const t0 = Date.now();
  const grep = writeVerbGrep(HERE);
  if (grep.hits.length > 0) die(`write-verb grep failed:\n  ${grep.hits.join('\n  ')}`);
  const argv = process.argv;
  const dry = argv.includes('--dry');
  const probeOnly = argv.includes('--probe');
  if (!dry && !runWindowOpen()) die('outside the run window: a trading day from 5:05 pm Central, or a day the market is closed');
  const runName = argv.includes('--run') ? argv[argv.indexOf('--run') + 1] : `${dry ? 'dry' : 'run'}-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`;
  const runDir = runFolder(runName);
  const log = [];
  const say = (line) => { console.log(line); log.push(line); };
  const lockCheck = (stage) => {
    if (dry) return;
    const locks = otherLocks(runDir);
    if (locks.length > 0) die(`another experiment's fetch holds a lock (before ${stage}):\n  ${locks.join('\n  ')}`);
  };
  lockCheck('the probes');
  say(`run ${runName}${dry ? ' (DRY: invented data)' : ''}${probeOnly ? ' (PROBES, then the wait)' : ''}`);

  // ── 1. The stretch, the edge, the list. ──
  const stretch = stretchOf();
  const next = nextOf(stretch.nights);
  const from = dailyFromOf(stretch.first);
  const list = todaysList();
  const windows = calendarWindows(stretch.first, stretch.edge);
  say(`stretch: ${stretch.named} nights, ${stretch.first} to ${stretch.lastNight} (the calendar of record names ${stretch.named} of the prompt's 119; short by ${stretch.shortBy}: the founder's ruling of 5 Dec 2026)`);
  say(`the last night's settlement sale: ${stretch.lastLiquidation}; the next night (${stretch.nextNight}) would settle on ${stretch.nextNightLiquidation}; the bound ${stretch.bound}; the data edge ${stretch.edge}`);
  say(`today's list: ${list.length} stocks; sector funds ${SECTOR_FUNDS.length}; daily range ${from} to ${stretch.edge}`);
  if (stretch.lastLiquidation >= stretch.bound || stretch.edge >= stretch.bound) die('the stretch touches the bound');

  const fake = dry ? dryRequests(inventedWorld({ nights: stretch.nights, edge: stretch.edge, from, list, funds: SECTOR_FUNDS, spy: SPY }), list, { failFrom: windows[4]?.from }) : null;
  const opts = dry ? { now: () => DRY_NOW } : {};
  let apiKey = 'dry-run';
  if (!dry) {
    const env = parseEnv(MAIN_ENV);
    say(`env EODHD_API_KEY: ${env.EODHD_API_KEY ? 'present' : 'ABSENT'} (value not printed); no other key is read`);
    if (!env.EODHD_API_KEY) die('the EODHD key is missing');
    process.env.EODHD_API_KEY = env.EODHD_API_KEY;
    apiKey = env.EODHD_API_KEY;
  }

  // ── 2. The probes. ──
  const probesFile = path.join(runDir, 'probes.json');
  let probes = existsSync(probesFile) ? readJson(probesFile) : null;
  if (!probes) probes = await runProbes({ runDir, stretch, next, from, say, fake });
  else say(`probes already run at ${probes.at}: daily ${probes.daily.ok ? 'PASS' : 'FAIL'}, 5-minute ${probes.intraday.ok ? 'PASS' : 'FAIL'}`);
  if (!probes.ok) die('a probe failed: STOP (prompt §3). The furthest reachable night is printed above and kept in probes.json.');
  const made = () => ({ daily: countOf(path.join(runDir, 'daily', 'requests.json')), intraday: countOf(path.join(runDir, 'intraday', 'requests.json')), calendar: countOf(path.join(runDir, 'calendar-requests.json')) });
  const plan = requestPlan({ list, windows, from, stretch, made: made() });
  writeJson(path.join(runDir, 'request-plan.json'), plan);
  say('REQUEST PLAN:');
  for (const l of plan.lines) say(l);
  if (plan.daily.total > DAILY_CAP || plan.intraday.atMost > INTRADAY_CAP || plan.calendar.total > CAP_CALENDAR) die('the plan is over a cap: nothing more is sent');
  if (probeOnly) {
    say(`WAIT: the probes passed. Nothing more is sent until the founder says "run". Resume with: node scripts/experiments/base-cards-v0-2-candidates/run.mjs --run ${runName}`);
    writeFileSync(path.join(runDir, 'probe.log'), `${log.join('\n')}\n`);
    return;
  }

  // ── 3. The daily bars. ──
  lockCheck('the daily bars');
  const dailyPlan = [SPY, ...SECTOR_FUNDS, ...list.filter((s) => s !== SPY && !SECTOR_FUNDS.includes(s))];
  const dRest = await fetchDaily({ symbols: dailyPlan.slice(1), from, to: stretch.edge, runDir, ...(fake ? { request: fake.daily } : {}), ...opts });
  if (dRest.stoppedForHours) die('the daily fetch stopped for market hours');
  const payloads = {};
  for (const s of dailyPlan) { const f = path.join(runDir, 'daily', 'bars', `${s}.json`); if (existsSync(f)) payloads[s] = cutDaily(readJson(f).payload, stretch.edge); }
  const dailyLog = readJson(path.join(runDir, 'daily', 'requests.json')).log;
  const dailyFailed = failedSymbols(dailyLog, (e) => !e.outcome.startsWith('rows:'));
  say(`daily: ${Object.keys(payloads).length} of ${dailyPlan.length} series on hand; requests ${dailyLog.length}; failed: ${dailyFailed.join(', ') || 'none'}`);
  for (const s of [SPY, ...SECTOR_FUNDS]) if (!payloads[s]) die(`no daily series for ${s}`);
  const gaps = lookbackGaps(payloads, { spy: SPY });
  const spySessions = payloads[SPY].map((r) => r.date).sort();
  say(`the 2025 lookback (no adjacency check there): SPY lacks ${gaps.spyMissingWeekdays.length} weekdays (${gaps.spyMissingWeekdays.join(', ') || 'none'}); ${Object.keys(gaps.bySymbol).length} other series lack one or more of SPY's 2025 dates`);

  // ── 4. Stage 1, written to disk and read back. ──
  const fundOf = (s) => TICKER_TO_SECTOR[s] ?? null;
  const built = stretch.nights.map((night) => buildNight({ night, list, listSource: 'today', payloads, storedRecords: {}, fundOf, sectorOf: classificationOf, books: [], spy: SPY }));
  const stage1File = path.join(runDir, 'stage1', 'nights.json');
  writeJson(stage1File, built);
  const records = readJson(stage1File);
  const sources = records.reduce((o, r) => { o[r.setupSource] = (o[r.setupSource] || 0) + 1; return o; }, {});
  say(`stage 1: ${records.length} nights written and read back; setup sources ${JSON.stringify(sources)}; valid pullbacks ${records.reduce((a, r) => a + r.valid.length, 0)}`);

  // ── 5. The 5-minute bars. ──
  const closeCheck = (r, s) => {
    const facts = r.names[s]?.facts;
    if (!facts) return null;
    const lv = levelsOf(facts);
    return lv.status === 'measurable' ? { levels: 'measurable', close: { cls: planAt(lv, lv.C).cls } } : { levels: lv.status };
  };
  const stocks = closeQualifiedSymbols(records, closeCheck);
  const intradayPlan = [SPY, ...SECTOR_FUNDS, ...stocks.filter((s) => s !== SPY && !SECTOR_FUNDS.includes(s))];
  say(`5-minute plan: ${intradayPlan.length} series (SPY, ${SECTOR_FUNDS.length} funds, ${intradayPlan.length - 1 - SECTOR_FUNDS.length} stocks with a plan at 1 to 1 or better at a close); cap ${INTRADAY_CAP}`);
  if (intradayPlan.length > INTRADAY_CAP) die('the 5-minute plan is over its cap: nothing is sent');
  lockCheck('the 5-minute bars');
  const probeStart = windowBarStart(next[stretch.first], 'open30');
  const hoursBack = Math.ceil(((dry ? DRY_NOW : Date.now()) - (probeStart - 2 * 86_400_000)) / 3_600_000);
  const r5 = await fetchFiveMinute({ symbols: intradayPlan.slice(1), from: next[stretch.first], to: stretch.edge, hoursBack, runDir, ...(fake ? { request: fake.intraday } : {}), ...opts });
  if (r5.stoppedForHours) die('the 5-minute fetch stopped for market hours');
  const candles = {};
  for (const s of intradayPlan) { const f = path.join(runDir, 'intraday', 'bars', `${s}.json`); if (existsSync(f)) candles[s] = cutCandles(readJson(f).payload, stretch.edge); }
  const intradayLog = readJson(path.join(runDir, 'intraday', 'requests.json')).log;
  const intradayFailed = failedSymbols(intradayLog, intradayFailedEntry);
  say(`5-minute: ${Object.keys(candles).length} of ${intradayPlan.length} series on hand; requests ${intradayLog.length}; failed or empty: ${intradayFailed.join(', ') || 'none'}; hoursBack ${hoursBack}`);
  const retried = intradayLog.filter((e) => e.retryOf !== undefined);
  if (retried.length > 0) say(`5-minute retries (the founder's ruling of 5 Dec 2026, once): ${retried.map((e) => `${e.symbol} ${e.outcome}`).join('; ')}`);

  // ── 6. Stage 2. ──
  const checks = {};
  for (const r of records) checks[r.night] = checkNight({ night: r, next: next[r.night], payloads, candlesOf: (s) => candles[s] || null, fetchFailed: new Set(intradayFailed) });
  writeJson(path.join(runDir, 'stage2.json'), checks);

  // ── 7. The results calendar. ──
  lockCheck('the calendar');
  const cal = await fetchCalendar({ plan: windows, dir: runDir, apiKey, ...(fake ? { request: fake.calendar } : {}), ...opts, open: () => dry || runWindowOpen() });
  const index = calendarIndex({ plan: windows, windows: cal.windows });
  const noRowDays = Object.entries(index.covered).filter(([d, v]) => v === false && new Date(`${d}T12:00:00Z`).getUTCDay() % 6 !== 0).map(([d]) => d);
  say(`calendar: ${Object.keys(cal.windows).length} of ${windows.length} windows answered; requests ${cal.made}; failed: ${cal.failed.join(', ') || 'none'}; weekdays with no row of any exchange: ${noRowDays.join(', ') || 'none'}`);
  const calCounter = path.join(runDir, 'calendar-requests.json');
  const calRetried = existsSync(calCounter) ? readJson(calCounter).log.filter((e) => e.retryOf !== undefined) : [];
  if (calRetried.length > 0) say(`calendar retries (the founder's ruling of 5 Dec 2026, once): ${calRetried.map((e) => `${e.label} ${e.outcome}`).join('; ')}`);
  const rawRows = Object.fromEntries(Object.entries(cal.windows).map(([k, w]) => [k, w.rawRows ?? null]));
  say(`calendar rows per window (raw, any exchange): ${Object.entries(rawRows).map(([k, n]) => `${k.slice(0, 3)} ${n}`).join(', ')}`);

  // ── 8. The trades. ──
  const plans = plansOf(records);
  const byKey = {};
  for (const p of plans) {
    if (byKey[p.key]) continue;
    const r = records.find((x) => x.night === p.night);
    byKey[p.key] = { night: p.night, symbol: p.symbol, rec: r.names[p.symbol], check: checks[p.night][p.symbol] };
  }
  const basisMemo = {};
  const basisOf = (s) => (session) => {
    const k = `${s}|${session}`;
    if (!(k in basisMemo)) basisMemo[k] = priceBasisChanged({ payload: payloads[s], symbol: s, next: session });
    return basisMemo[k];
  };
  const followed = {};
  const extras = {};
  const entries = {};
  for (const [key, k] of Object.entries(byKey)) {
    // The signal day's SMA_fast: the store's chain on the very series stage 1 read (stage1.mjs cutAt at the night), its
    // C, L, A and H checked against stage 1's facts.
    let sma20 = null;
    if (entryClassOf(k.check).kind === 'trade') {
      const { entry } = replayOne({ series: cutAt(payloads[k.symbol], k.night), symbol: k.symbol, session: k.night, fetchedAt: 'stage1' });
      const f = factsOf(entry);
      if (!['C', 'L', 'A', 'H'].every((x) => f[x] === k.rec.facts[x])) die(`the signal's facts do not rebuild for ${key}: a bug, nothing is counted`);
      sma20 = entry?.factsUsed?.SMA_fast?.value ?? null;
    }
    let tests;
    try { tests = entryTests({ check: k.check, facts: k.rec?.facts, sma20 }); } catch (err) { die(`${err.message} (${key})`); }
    entries[key] = tests;
    if (!tests.baseline) continue;
    const trade = followTrade({ entrySession: next[k.night], fill: tests.P, facts: k.rec.facts, payload: payloads[k.symbol], candles: candles[k.symbol] || null, L: stretch.edge, basisChangedOn: basisOf(k.symbol) });
    followed[key] = trade;
    const fund = TICKER_TO_SECTOR[k.symbol] ?? null;
    const hasFund = Boolean(fund && fund !== k.symbol && SECTOR_FUNDS.includes(fund));
    extras[key] = {
      src: k.rec.src, facts: k.rec.facts, sma20, atr: k.rec.facts.A, hasFund, fund,
      fundReturn: hasFund ? benchmarkReturn({ trade, payload: payloads[fund], candles: candles[fund] || null, basisChangedOn: basisOf(fund) }) : null,
      spyReturn: benchmarkReturn({ trade, payload: payloads[SPY], candles: candles[SPY] || null, basisChangedOn: basisOf(SPY) }),
      entry: { F: tests.F, A: tests.A },
      // Within 1e-5 of either candidate's line: the vendor's float noise could have decided it (review V2R-8). Recorded only.
      nearLine: { F: Math.abs(tests.P - levelsOf(k.rec.facts).S - 0.5 * k.rec.facts.A) <= 1e-5, A: Math.abs(tests.P - sma20) <= 1e-5 },
      lookbackGap: windowHasGap({ night: k.night, spySessions, missing: gaps.bySymbol[k.symbol] }),
      hold: trade.status === 'finished' ? resultsInsideHold({ night: k.night, trade, rows: index.bySymbol[calendarSymbolOf(k.symbol)] || [], index }) : { cls: null, session: null, reached: null, reports: [] },
    };
  }
  const all = Object.values(followed);
  const running = all.filter((t) => t.status === 'running').length;
  say(`trades: ${all.length} baseline entries followed once; finished ${all.filter((t) => t.status === 'finished').length}; not graded ${all.filter((t) => t.status === 'not_graded').length}; still running ${running}`);
  if (running > 0) die('a trade is still running at the edge: the stretch is wrong');
  const latest = all.filter((t) => t.status === 'finished').map((t) => (t.exit.kind === 'stop' ? t.exit.session : t.exit.settlementSale.session)).sort().pop();
  if (latest && latest >= stretch.bound) die(`a sale falls on ${latest}, not before the bound`);
  // The followed trades are exactly the baseline entries (a skipped entry is followed too), and F's skips, read from the
  // entries, are exactly the baseline trades in the replay's closest band, trade for trade.
  const baselineKeys = Object.keys(entries).filter((k) => entries[k].baseline).sort();
  if (JSON.stringify(baselineKeys) !== JSON.stringify(Object.keys(followed).sort())) die(`${baselineKeys.length} baseline entries but ${Object.keys(followed).length} followed trades: a bug`);
  const skipF = baselineKeys.filter((k) => !entries[k].F);
  if (baselineKeys.filter((k) => !entries[k].A).some((k) => !followed[k])) die('a trade A skips was not followed: a bug');
  const bandLow = Object.keys(followed).filter((k) => followed[k].stopDistanceBand === 'under_0_5').sort();
  if (JSON.stringify(skipF) !== JSON.stringify(bandLow)) die(`F skips ${skipF.length} trades but ${bandLow.length} sit in the closest band: a bug`);
  say(`checks: no trade running; the latest sale ${latest}; every baseline entry followed (${baselineKeys.length}); F skips the ${skipF.length} trades of the closest stop band, trade for trade`);
  const nearF = Object.values(extras).filter((x) => x.nearLine.F).length;
  const nearA = Object.values(extras).filter((x) => x.nearLine.A).length;
  const gapTrades = Object.values(extras).filter((x) => x.lookbackGap).length;
  say(`recorded: ${nearF} trades within 1e-5 of F's line, ${nearA} of A's; ${gapTrades} trades whose window holds a 2025 date the stock lacks`);

  // ── 9. The counts and the outputs. ──
  const itemsByGroup = {};
  const groups = {};
  for (const g of GROUPS) {
    const gp = plans.filter((p) => p.group === g.id);
    const e = { plans: 0, trade: 0, not_measurable: 0, close_not_qualified: 0, no_entry_price: 0, window_not_qualified: 0, skippedF: 0, skippedA: 0 };
    const noEntryPriceWhy = {};
    for (const p of gp) {
      const t = entries[p.key];
      e.plans += 1; e[t.cls.kind] += 1;
      if (t.cls.kind === 'no_entry_price') noEntryPriceWhy[t.cls.why] = (noEntryPriceWhy[t.cls.why] || 0) + 1;
      if (t.baseline && !t.F) e.skippedF += 1;
      if (t.baseline && !t.A) e.skippedA += 1;
    }
    const items = gp.filter((p) => followed[p.key]).map((p) => ({ plan: p, trade: followed[p.key], extra: extras[p.key] }));
    itemsByGroup[g.id] = items;
    const fin = items.filter((x) => x.trade.status === 'finished');
    groups[g.id] = { entries: e, noEntryPriceWhy, recorded: { lookbackGap: fin.filter((x) => x.extra.lookbackGap).length, nearLineF: fin.filter((x) => x.extra.nearLine.F).length, nearLineA: fin.filter((x) => x.extra.nearLine.A).length }, ...groupCountsOf(items) };
  }
  const counts = {
    meta: {
      dry, stretch: { first: stretch.first, last: stretch.lastNight, named: stretch.named, shortBy: stretch.shortBy, bound: stretch.bound, edge: stretch.edge, lastLiquidation: stretch.lastLiquidation },
      list: list.length, daily: { planned: dailyPlan.length, made: dailyLog.length, failed: dailyFailed }, intraday: { planned: intradayPlan.length, made: intradayLog.length, failed: intradayFailed, hoursBack },
      calendar: { windows: windows.length, made: cal.made, failed: cal.failed, noRowDays, rawRows }, probes, setupSources: sources,
      lookback: { spyMissingWeekdays: gaps.spyMissingWeekdays, seriesWithGaps: Object.keys(gaps.bySymbol).length, gapsBySeries: gaps.bySymbol, trades: gapTrades },
      nearLine: { F: nearF, A: nearA },
      distinctEntries: all.length, latestSale: latest, elapsedMs: Date.now() - t0,
    },
    groups,
  };
  writeJson(path.join(runDir, 'counts.json'), counts);
  writeJson(path.join(runDir, 'trades.json'), Object.fromEntries(Object.entries(followed).map(([k, t]) => [k, { ...t, extra: extras[k] }])));
  const tables = renderReportTables(counts);
  const stockWords = list.filter((s) => s.length >= 3 && !SECTOR_FUNDS.includes(s) && s !== SPY);
  const leaked = stockWords.filter((s) => new RegExp(`(?<![A-Za-z0-9])${s.replace('.', '\\.')}(?![A-Za-z0-9])`).test(tables));
  if (leaked.length > 0) die(`the report tables name a stock (${leaked.length}): nothing more is written`);
  writeFileSync(path.join(runDir, 'REPORT_TABLES.md'), tables);
  const founderFile = path.join(runDir, 'V0_2_CANDIDATES_FOR_THE_FOUNDER.md');
  writeFileSync(founderFile, renderFounderFile({ counts, itemsByGroup, stretch }));
  say(`done in ${Math.round((Date.now() - t0) / 1000)} s`);
  writeFileSync(path.join(runDir, 'run.log'), `${log.join('\n')}\n`);
  console.log(founderFile);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((err) => die(err?.stack || err?.message));
}
