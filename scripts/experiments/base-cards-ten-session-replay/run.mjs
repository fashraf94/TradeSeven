// scripts/experiments/base-cards-ten-session-replay/run.mjs
//
// The two base cards followed for ten sessions (experiment prompt of 4 Dec 2026) — THE RUN. Code only: no model, no
// Exa, no desk, and NO PRODUCTION READ (see 2). Never imported by a test.
//
//   0  the write-verb grep; the run window (rule 7: a trading day from 5:05 pm Central, or a day the market is closed);
//      no other experiment's fetch holding a lock anywhere under a scripts/output folder
//   1  L (the last completed session now) and the first measurement's 119 nights, FIXED (15 Jun to 2 Dec: the 119
//      sessions before its own L, 3 Dec), never re-derived from this run's L
//   2  STAGE 1 AND ITS PRODUCTION READ, REUSED FROM DISK (prompt §2: "a saved copy on disk may be reused when found"):
//      the first measurement's stage1/nights.json and production.json from its run of 3 Dec, copied by file into this
//      run's folder with their SHA-256. They are a pair: the stored records behind stage 1's levels are the ones in that
//      production.json. So this run makes no production read and reads no Firestore credential. Rebuilding stage 1 on
//      this run's bars would move the adjusted closes behind its relative-strength readings, and the watchlists with them.
//   3  the daily bars (fetch.mjs fetchDaily, called unchanged; cap 160): SPY first as a probe that must end on L, then
//      the eleven sector funds and every stock with a close-qualified plan; from 2026-01-06 (the first measurement's
//      range start, so the split check's replay has the same lookback)
//   4  the 5-minute bars (fetch.mjs fetchFiveMinute, called unchanged; its own cap is 150, under the prompt's 160): the
//      same list, one request each, the first a probe that must reach the first night's next session's 9:55 bar
//   5  STAGE 2 (stage2.mjs checkNight, called unchanged) on this run's bars: the close and the first window; and the
//      wiring proof: its classes against the first measurement's stage2.json where that run had fetched the symbol
//   6  the trades (trades.mjs), each followed once (follow.mjs), with the signal-side facts (A2, A3) and the benchmarks
//   7  the counts (tally.mjs) and the two outputs (render.mjs)
//
// --dry runs every step on invented bars (dry.mjs): no network, no key read, no file outside the run folder read.
//
// USAGE: node scripts/experiments/base-cards-ten-session-replay/run.mjs [--dry] [--run <name>]

import { hash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeVerbGrep, parseEnv, MAIN_ENV } from '../directions-paper-test/lib.mjs';
import { runWindowOpen } from '../observation-first-paper-test/runtime.mjs';
import { lastCompletedSessionAt, replayOne } from '../setup-frequency/storeReplay.mjs';
import { getSessionForDate } from '../../../api/_utils/marketSchedule.js';
import { STOCK_UNIVERSE, TICKER_TO_SECTOR } from '../../../api/_utils/rankingConfig.js';
import { CANDIDATE_UNIVERSE } from '../../../api/_utils/mandateCandidateUniverse.js';
import { isUniverseStock, normSymbol, classificationOf } from '../../../api/_utils/practiceField/symbols.js';
import { barStartMs } from '../../../api/_utils/filmTape/bars.js';
import { fetchDaily, fetchFiveMinute, DAILY_CAP, INTRADAY_CAP } from '../base-cards-first-measurement/fetch.mjs';
import { buildNight } from '../base-cards-first-measurement/stage1.mjs';
import { checkNight } from '../base-cards-first-measurement/stage2.mjs';
import { windowBarStart, priceBasisChanged } from '../base-cards-first-measurement/prices.mjs';
import { levelsOf, planAt, factsOf } from '../base-cards-first-measurement/cards.mjs';
import { followTrade, benchmarkReturn, DEADLINE_SESSIONS } from './follow.mjs';
import { GROUPS, plansOf, entryClassOf, closeQualifiedSymbols, onePerStock, keyOf } from './trades.mjs';
import { bySource, aboveAverage, atrBands, rankingCost, readingsOf } from './tally.mjs';
import { renderReportTables, renderFounderFile } from './render.mjs';
import { inventedWorld } from './dry.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(HERE, '..', '..', '..');
const FIRST_RUN = 'C:/Users/fashr/portfolio-duel/.claude/worktrees/base-cards-first-measurement-a3d1ca/scripts/output/base-cards-first-measurement/run-20261203';
const FIRST_L = '2026-12-03';
const NIGHTS = 119;
const DAILY_FROM = '2026-01-06';
const SPY = 'SPY';
const SECTOR_FUNDS = Object.keys(STOCK_UNIVERSE);
const OUTPUT_PARENTS = ['C:/Users/fashr/portfolio-duel/scripts/output', ...(() => {
  const root = 'C:/Users/fashr/portfolio-duel/.claude/worktrees';
  try { return readdirSync(root).map((w) => `${root}/${w}/scripts/output`); } catch { return []; }
})()];

function die(msg) { console.error(`\nFATAL: ${msg}`); process.exit(1); }
const writeJson = (file, v) => { mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file, `${JSON.stringify(v, null, 1)}\n`); };
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const sha256 = (file) => hash('sha256', readFileSync(file), 'hex');

function runFolder(run) {
  const rel = `scripts/output/base-cards-ten-session-replay/${run}`;
  const probe = spawnSync('git', ['check-ignore', '-q', `${rel}/TEN_SESSIONS_FOR_THE_FOUNDER.md`], { cwd: PROJECT_ROOT });
  if (probe.status !== 0) die(`${rel} is not ignored by git: nothing is written`);
  const dir = path.join(PROJECT_ROOT, rel);
  mkdirSync(dir, { recursive: true });
  return dir;
}

/** Rule 7: any *.lock file under any scripts/output folder (depth 5), other than this run's own. */
function otherLocks(ownDir) {
  const hits = [];
  const walk = (dir, depth) => {
    if (depth > 5) return;
    let entries;
    try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) { if (e.name !== 'node_modules' && e.name !== 'bars') walk(p, depth + 1); } else if (e.name.endsWith('.lock') && !path.resolve(p).startsWith(path.resolve(ownDir))) hits.push(p);
    }
  };
  for (const parent of OUTPUT_PARENTS) walk(parent, 0);
  return hits;
}

/** The `n` sessions before `L`, oldest first. */
function nightsBefore(L, n) {
  const out = [];
  let d = L;
  while (out.length < n) { d = getSessionForDate(d)?.previousEtDate; if (!d) return null; out.push(d); }
  return out.reverse();
}

/** The first measurement's candidate list (its run.mjs todaysList, restated: that file is not importable by design). */
const todaysList = () => [...new Set(CANDIDATE_UNIVERSE.map(normSymbol).filter((s) => s !== null && isUniverseStock(s)))].sort();

async function main() {
  const t0 = Date.now();
  const grep = writeVerbGrep(HERE);
  if (grep.hits.length > 0) die(`write-verb grep failed:\n  ${grep.hits.join('\n  ')}`);
  const argv = process.argv;
  const dry = argv.includes('--dry');
  if (!dry && !runWindowOpen()) die('outside the run window (rule 7): a trading day from 5:05 pm Central, or a day the market is closed');
  const runName = argv.includes('--run') ? argv[argv.indexOf('--run') + 1] : `${dry ? 'dry' : 'run'}-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`;
  const runDir = runFolder(runName);
  const locks = otherLocks(runDir);
  if (!dry && locks.length > 0) die(`another experiment's fetch holds a lock (rule 7):\n  ${locks.join('\n  ')}`);
  const log = [];
  const say = (line) => { console.log(line); log.push(line); };
  say(`run ${runName}${dry ? ' (DRY: invented bars)' : ''}; other locks: ${locks.length}`);

  // ── 1. L and the nights. ──
  const last = lastCompletedSessionAt(Date.now());
  if (!last.ok) die('the calendar cannot name the last completed session');
  const L = dry ? '2026-12-04' : last.session;
  const nights = nightsBefore(FIRST_L, NIGHTS);
  if (!nights || nights[0] !== '2026-06-15' || nights[NIGHTS - 1] !== '2026-12-02') die('the first measurement\'s nights do not come back as 15 Jun .. 2 Dec');
  const nextOf = Object.fromEntries(nights.map((n, i) => [n, i + 1 < nights.length ? nights[i + 1] : FIRST_L]));
  say(`L ${L}; nights ${nights[0]} .. ${nights[NIGHTS - 1]} (${nights.length}, the first measurement's, fixed); deadline ${DEADLINE_SESSIONS} sessions after the entry session`);

  // ── 2. Stage 1 and its production read, from disk. ──
  let records;
  let exp;
  let firstDaily;
  let world = null;
  const inputs = {};
  if (dry) {
    world = inventedWorld({ nights, L, from: DAILY_FROM, list: todaysList(), funds: SECTOR_FUNDS });
    exp = world.export;
    const fundOf = (s) => TICKER_TO_SECTOR[s] ?? null;
    const divBooks = exp.books.filter((b) => b.archetype === 'diversifier');
    records = nights.map((night) => {
      const stored = exp.storedLists[night];
      const books = divBooks.filter((b) => b.createdEt && b.createdEt <= night).map((b) => ({ label: b.label, state: b.holdingsByNight[night] ?? null }));
      return buildNight({ night, list: stored || todaysList(), listSource: stored ? 'stored' : 'today', payloads: world.payloads, storedRecords: exp.setup[night] || {}, fundOf, sectorOf: classificationOf, books, spy: SPY });
    });
    firstDaily = (s) => world.payloads[s] || null;
    say(`stage 1: built on invented bars (${records.length} nights)`);
  } else {
    for (const [name, rel] of [['nights.json', 'stage1/nights.json'], ['production.json', 'production.json']]) {
      const src = path.join(FIRST_RUN, rel);
      if (!existsSync(src)) die(`the first measurement's ${rel} is not on disk at ${FIRST_RUN}`);
      const dst = path.join(runDir, 'inputs', name);
      mkdirSync(path.dirname(dst), { recursive: true });
      copyFileSync(src, dst);
      inputs[name] = { from: `${path.basename(FIRST_RUN)}/${rel}`, sha256: sha256(dst), bytes: readFileSync(dst).length };
      if (inputs[name].sha256 !== sha256(src)) die(`the copy of ${rel} differs from its source`);
    }
    records = readJson(path.join(runDir, 'inputs', 'nights.json'));
    exp = readJson(path.join(runDir, 'inputs', 'production.json'));
    if (records.length !== NIGHTS || records.some((r, i) => r.night !== nights[i])) die('stage 1 on disk is for other nights');
    const firstDailyDir = path.join(FIRST_RUN, 'daily', 'bars');
    firstDaily = (s) => { const f = path.join(firstDailyDir, `${s}.json`); return existsSync(f) ? readJson(f).payload : null; };
    say(`stage 1 and its production read REUSED from the first measurement's run (no production read here): ${Object.entries(inputs).map(([k, v]) => `${k} sha256 ${v.sha256.slice(0, 16)}…`).join('; ')}`);
  }

  // The close at the signal is stage 1's own facts; it needs no new price.
  const closeCheck = (r, s) => {
    const facts = r.names[s]?.facts;
    if (!facts) return null;
    const lv = levelsOf(facts);
    return lv.status === 'measurable' ? { levels: 'measurable', close: { cls: planAt(lv, lv.C).cls } } : { levels: lv.status };
  };
  const stocks = closeQualifiedSymbols(records, closeCheck);
  const plan = [SPY, ...SECTOR_FUNDS, ...stocks.filter((s) => s !== SPY && !SECTOR_FUNDS.includes(s))];
  say(`bar plan: ${plan.length} symbols (SPY, ${SECTOR_FUNDS.length} sector funds, ${plan.length - 1 - SECTOR_FUNDS.length} stocks with a close-qualified plan); daily cap ${DAILY_CAP}, 5-minute cap ${INTRADAY_CAP} (the first measurement's fetcher, called unchanged)`);
  if (plan.length > DAILY_CAP || plan.length > INTRADAY_CAP) die('the bar plan is over a cap: nothing is sent');

  // ── 3 and 4. The bars. ──
  let payloads;
  let candles;
  let fetched = { daily: null, intraday: null };
  const firstNext = nextOf[nights[0]];
  if (dry) {
    payloads = world.payloads;
    candles = world.candles;
  } else {
    const env = parseEnv(MAIN_ENV);
    say(`env EODHD_API_KEY: ${env.EODHD_API_KEY ? 'present' : 'ABSENT'} (value not printed); no other key is read`);
    if (!env.EODHD_API_KEY) die('the EODHD key is missing');
    process.env.EODHD_API_KEY = env.EODHD_API_KEY;
    // A resumed run (a fresh process after a STOP) reads what is already on disk: the guarded fetcher never asks a
    // symbol twice, failed or not (its counter, requests.json).
    const onDisk = (kind, s) => { const f = path.join(runDir, kind, 'bars', `${s}.json`); return existsSync(f) ? readJson(f).payload : null; };
    const probe = await fetchDaily({ symbols: [SPY], from: DAILY_FROM, to: L, runDir });
    const spyRows = probe.payloads[SPY] || onDisk('daily', SPY);
    if (!spyRows) die('the SPY daily request failed: nothing else is sent');
    if (spyRows[0]?.date !== L) die(`SPY's series ends on ${spyRows[0]?.date}, not on L (${L}): nothing else is sent`);
    const rest = await fetchDaily({ symbols: plan.slice(1), from: DAILY_FROM, to: L, runDir });
    payloads = {};
    for (const s of plan) { const f = path.join(runDir, 'daily', 'bars', `${s}.json`); if (existsSync(f)) payloads[s] = readJson(f).payload; }
    fetched.daily = { made: rest.made, failed: [...probe.failed, ...rest.failed], stoppedForHours: rest.stoppedForHours };
    say(`daily: ${Object.keys(payloads).length} of ${plan.length} series on hand; requests ${rest.made}; failed: ${fetched.daily.failed.join(', ') || 'none'}`);
    if (rest.stoppedForHours) die('the daily fetch stopped for market hours');

    const probeStart = windowBarStart(firstNext, 'open30');
    const hoursBack = Math.ceil((Date.now() - (probeStart - 2 * 86_400_000)) / 3_600_000);
    // The probe is the first symbol not yet asked (a resumed run's probe is the next one: a failed request is never retried).
    const intradayLog = () => { const f = path.join(runDir, 'intraday', 'requests.json'); return existsSync(f) ? readJson(f).log : []; };
    const asked = new Set(intradayLog().map((e) => e.symbol));
    const unasked = plan.filter((s) => !asked.has(s));
    let earliest = null;
    if (unasked.length > 0) {
      const probeSym = unasked[0];
      const p5 = await fetchFiveMinute({ symbols: [probeSym], from: firstNext, to: L, hoursBack, runDir });
      const pb = p5.payloads[probeSym];
      if (!Array.isArray(pb) || pb.length === 0) die(`the 5-minute probe (${probeSym}) returned no bars or failed (${intradayLog().find((e) => e.symbol === probeSym)?.outcome}): STOP`);
      earliest = Math.min(...pb.map((b) => barStartMs(b.datetime)).filter(Number.isFinite));
      say(`5-minute probe ${probeSym} (${asked.size} asked before): ${pb.length} bars, earliest ${new Date(earliest).toISOString()}, needed ${new Date(probeStart).toISOString()}; hoursBack ${hoursBack}`);
      if (!(earliest <= probeStart)) die('the 5-minute probe does not reach the first night\'s next session\'s 9:55 bar: STOP');
    }
    const r5 = await fetchFiveMinute({ symbols: unasked.slice(1), from: firstNext, to: L, hoursBack, runDir });
    candles = {};
    for (const s of plan) { const f = path.join(runDir, 'intraday', 'bars', `${s}.json`); if (existsSync(f)) candles[s] = readJson(f).payload; }
    const reqLog = readJson(path.join(runDir, 'intraday', 'requests.json')).log;
    fetched.intraday = { made: r5.made, failed: reqLog.filter((e) => !e.outcome.startsWith('rows:') || e.outcome === 'rows:0').map((e) => e.symbol), hoursBack, probeEarliest: earliest === null ? null : new Date(earliest).toISOString(), stoppedForHours: r5.stoppedForHours };
    say(`5-minute: ${Object.keys(candles).length} of ${plan.length} series on hand; requests ${r5.made}; failed or empty: ${fetched.intraday.failed.join(', ') || 'none'}`);
  }
  const fetchFailed = new Set(fetched.intraday?.failed || []);
  const lastBarOn = (s) => { const c = candles[s]; if (!Array.isArray(c) || !c.length) return null; return new Date(Math.max(...c.map((b) => barStartMs(b.datetime)).filter(Number.isFinite))).toISOString(); };
  say(`L's own 9:55 bar on hand for ${plan.filter((s) => Array.isArray(candles[s]) && candles[s].some((b) => barStartMs(b.datetime) === windowBarStart(L, 'open30'))).length} of ${plan.length} symbols`);

  // ── 5. Stage 2, unchanged, on this run's bars; and the wiring proof. ──
  const checks = {};
  for (const r of records) checks[r.night] = checkNight({ night: r, next: nextOf[r.night], payloads, candlesOf: (s) => candles[s] || null, fetchFailed });
  let wiring = null;
  if (!dry) {
    const theirs = readJson(path.join(FIRST_RUN, 'stage2.json')).checks;
    wiring = { compared: 0, same: 0, differ: [] };
    for (const r of records) {
      for (const s of r.valid) {
        const a = theirs[r.night]?.[s]; const b = checks[r.night][s];
        if (!a || !b || a.levels !== 'measurable') continue;
        if (a.firstWindow?.cls === 'not_fetched') continue;
        wiring.compared += 1;
        const same = a.close.cls === b.close.cls && a.firstWindow.cls === b.firstWindow.cls && a.firstWindow.price === b.firstWindow.price && a.open.cls === b.open.cls;
        if (same) wiring.same += 1; else wiring.differ.push({ night: r.night, symbol: s, was: `${a.close.cls}/${a.firstWindow.cls}/${a.firstWindow.price}`, now: `${b.close.cls}/${b.firstWindow.cls}/${b.firstWindow.price}` });
      }
    }
    say(`wiring proof: ${wiring.same} of ${wiring.compared} name-nights the first measurement priced give the same classes and price; ${wiring.differ.length} differ (nights: ${[...new Set(wiring.differ.map((d) => d.night))].join(', ') || 'none'})`);
  }
  writeJson(path.join(runDir, 'stage2.json'), { checks, wiring });

  // ── 6. The trades, each followed once. ──
  const plans = plansOf(records);
  const byKey = {};
  for (const p of plans) {
    const r = records.find((x) => x.night === p.night);
    byKey[p.key] ||= { night: p.night, symbol: p.symbol, rec: r.names[p.symbol], check: checks[p.night][p.symbol], cls: entryClassOf(checks[p.night][p.symbol]) };
  }
  const basisMemo = {};
  const basisOf = (s) => (session) => {
    const k = `${s}|${session}`;
    if (!(k in basisMemo)) basisMemo[k] = priceBasisChanged({ payload: payloads[s], symbol: s, next: session });
    return basisMemo[k];
  };
  const followed = {};
  const extras = {};
  const signalCheck = { rebuilt: 0, factsSame: 0, factsDiffer: 0, noSeries: 0 };
  for (const [key, k] of Object.entries(byKey)) {
    if (k.cls.kind !== 'trade') continue;
    const trade = followTrade({ entrySession: nextOf[k.night], fill: k.check.firstWindow.price, facts: k.rec.facts, payload: payloads[k.symbol], candles: candles[k.symbol] || null, L, basisChangedOn: basisOf(k.symbol) });
    followed[key] = trade;
    // The signal day's 20-session average (A2): the stored record's own SMA_fast (thresholds.js:32, smaFastLength 20)
    // when the levels are stored; else the store's chain replayed on the bars stage 1 used, cut at the night, its C, L, A
    // and H checked against stage 1's facts (a mismatch leaves the average unknown).
    let sma20 = null;
    if (k.rec.src === 'stored') sma20 = exp.setup?.[k.night]?.[k.symbol]?.entry?.factsUsed?.SMA_fast?.value ?? null;
    else {
      signalCheck.rebuilt += 1;
      const series = firstDaily(k.symbol);
      if (!series) signalCheck.noSeries += 1;
      else {
        const { entry } = replayOne({ series: series.filter((r) => r.date <= k.night), symbol: k.symbol, session: k.night, fetchedAt: 'stage1' });
        const f = factsOf(entry);
        const same = ['C', 'L', 'A', 'H'].every((x) => f[x] === k.rec.facts[x]);
        if (same) { signalCheck.factsSame += 1; sma20 = entry?.factsUsed?.SMA_fast?.value ?? null; } else signalCheck.factsDiffer += 1;
      }
    }
    const fund = TICKER_TO_SECTOR[k.symbol] ?? null;
    const hasFund = Boolean(fund && fund !== k.symbol && SECTOR_FUNDS.includes(fund));
    extras[key] = {
      src: k.rec.src, sma20: typeof sma20 === 'number' ? sma20 : null, atr: k.rec.facts.A, hasFund,
      fundReturn: hasFund ? benchmarkReturn({ trade, payload: payloads[fund], candles: candles[fund] || null, basisChangedOn: basisOf(fund) }) : null,
      spyReturn: benchmarkReturn({ trade, payload: payloads[SPY], candles: candles[SPY] || null, basisChangedOn: basisOf(SPY) }),
    };
  }
  say(`trades followed: ${Object.keys(followed).length} distinct entries; signal-side check on rebuilt levels: ${JSON.stringify(signalCheck)}`);

  // ── 7. The counts and the outputs. ──
  const itemsByGroup = {};
  const groups = {};
  for (const g of GROUPS) {
    const gp = plans.filter((p) => p.group === g.id);
    const blank = () => ({ plans: 0, trade: 0, not_measurable: 0, close_not_qualified: 0, no_entry_price: 0, window_not_qualified: 0 });
    const entries = blank();
    const entriesBySource = { stored: blank(), rebuilt: blank() }; // A6, review R-5
    const noEntryPriceWhy = {};
    for (const p of gp) {
      const c = byKey[p.key].cls;
      entries.plans += 1; entries[c.kind] += 1;
      const side = entriesBySource[byKey[p.key].rec?.src];
      if (side) { side.plans += 1; side[c.kind] += 1; }
      if (c.kind === 'no_entry_price') noEntryPriceWhy[c.why] = (noEntryPriceWhy[c.why] || 0) + 1;
    }
    const items = gp.filter((p) => followed[p.key]).map((p) => ({ plan: p, trade: followed[p.key], extra: extras[p.key] }));
    itemsByGroup[g.id] = items;
    const splitSrc = (fn) => ({ stored: fn(items.filter((x) => x.extra.src === 'stored')), rebuilt: fn(items.filter((x) => x.extra.src === 'rebuilt')), all: fn(items) });
    groups[g.id] = {
      entries, entriesBySource, noEntryPriceWhy,
      bySource: bySource(items), onePerStock: bySource(onePerStock(items)),
      aboveAverage: splitSrc(aboveAverage), atrBands: splitSrc(atrBands), readings: readingsOf(items),
    };
  }
  const resultOf = (night, s) => { const t = followed[keyOf(night, s)]; return t?.status === 'finished' ? t.r : undefined; };
  const nightsFor = (pick) => records.map((r) => {
    const o = pick(r);
    const passing = Object.entries(o.outcomes).filter(([, v]) => v === 'pass').map(([s]) => s);
    const closeClass = {}; const result = {}; const src = {};
    for (const s of passing) { const c = closeCheck(r, s); closeClass[s] = c?.levels === 'measurable' ? c.close.cls : null; src[s] = r.names[s]?.src ?? null; const v = resultOf(r.night, s); if (v !== undefined) result[s] = v; }
    return { passing, watchlist: o.watchlist, closeClass, result, src };
  });
  const bySrc = (nightsList) => ({ stored: rankingCost(nightsList, 'stored'), rebuilt: rankingCost(nightsList, 'rebuilt'), all: rankingCost(nightsList, 'all') });
  const counts = {
    meta: {
      L, nights: { first: nights[0], last: nights[NIGHTS - 1], count: NIGHTS }, deadlineSessions: DEADLINE_SESSIONS, dry,
      inputs, plan: { symbols: plan.length, stocks: plan.length - 1 - SECTOR_FUNDS.length }, fetched,
      setupSources: records.reduce((o, r) => { o[r.setupSource] = (o[r.setupSource] || 0) + 1; return o; }, {}),
      distinctEntries: Object.keys(followed).length, signalCheck, wiring: wiring ? { compared: wiring.compared, same: wiring.same, differ: wiring.differ.length, differNights: [...new Set(wiring.differ.map((d) => d.night))] } : null,
      lastBars: { spy: lastBarOn(SPY) }, elapsedMs: Date.now() - t0,
    },
    groups,
    rankingCost: { trend: bySrc(nightsFor((r) => r.trend)), cash: bySrc(nightsFor((r) => r.cash)) },
  };
  writeJson(path.join(runDir, 'counts.json'), counts);
  writeJson(path.join(runDir, 'trades.json'), Object.fromEntries(Object.entries(followed).map(([k, t]) => [k, { ...t, extra: extras[k] }])));
  if (wiring) writeJson(path.join(runDir, 'wiring.json'), wiring);
  const tables = renderReportTables(counts);
  const stockWords = stocks.filter((s) => s.length >= 3 && !SECTOR_FUNDS.includes(s) && s !== SPY);
  const leaked = stockWords.filter((s) => new RegExp(`(?<![A-Za-z0-9])${s}(?![A-Za-z0-9])`).test(tables));
  if (leaked.length > 0) die(`the report tables name a stock (${leaked.length}): nothing more is written`);
  writeFileSync(path.join(runDir, 'REPORT_TABLES.md'), tables);
  const founderFile = path.join(runDir, 'TEN_SESSIONS_FOR_THE_FOUNDER.md');
  writeFileSync(founderFile, renderFounderFile({ counts, itemsByGroup, L }));
  say(`done in ${Math.round((Date.now() - t0) / 1000)} s`);
  writeFileSync(path.join(runDir, 'run.log'), `${log.join('\n')}\n`);
  console.log(founderFile);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((err) => die(err?.stack || err?.message));
}
