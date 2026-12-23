// scripts/experiments/plan-wake-moves/count.mjs
//
// The price-move wake, Phase 0 (23 Dec 2026), question 3: THE COUNT. Hand-run, offline, read-only. Committed with the build
// (the founder's go of 23 Dec 2026); its results stay outside the repository. One exception waits for the founder's ruling:
// the replay of the number of record (api/_utils/planWakes/replay.moves.test.js) cannot be a test without the move nights,
// so a copy of this run's third file (`patterns.json`: counts of move nights, no stock named, no price) is the fixture
// api/_utils/planWakes/__fixtures__/movePatterns.js.
//
//   node scripts/experiments/plan-wake-moves/count.mjs
//   --snapshot=<file>   the saved 2026 prices (default: <home>/pd-measurements/setup-scan-2026/snapshot.ndjson)
//   --out=<folder>      where the three result files go (default: <home>/pd-measurements/plan-wake-moves)
//
// WHAT IT COUNTS. For every stock of the list and every night of 2026 that was kept, the nightly prices' own fact
// `unusualMove` (api/_utils/dailyBars/facts.js unusualMoveOf), computed by the nightly prices' own night function
// (factsRun.js computeNightFacts, which calls it) over the saved file as a database that answers reads only. Nothing
// is re-derived here: each night's answer is the wake's own decision (api/_utils/planWakes/moves.js moveAnswerOf, the one
// the nightly job uses) on that fact, and this file adds up.
//
// A night's answer, as ruling 5 of the build prompt has it:
//   wake            the fact is known and `beyond` is true (the night's move beats 118 of the 120 before it)
//   quiet           the fact is known and `beyond` is false
//   not known       the fact's own missing reason (no_bar_tonight, too_few_sessions, gap_in_window, split_in_window,
//                   splits_unknown), or `not_trusted` (its 122-session window touches a span of the "not trusted"
//                   list), or `split_restated` (its window crosses a stored split, which the fact restates and answers:
//                   the ruling's letter says such a window wakes nothing)
//
// NO OUTCOMES. Counts of moves only: nothing here reads a price after the night it answers for, and no return after a
// move is computed, printed or stored. The file is read through 18 Dec 2026 and no further (offline.mjs refuses more).
//
// THE DOOR. The nightly prices' library is reached through the 2026 measurement's one door (../setup-scan-2026/source.mjs,
// already on the nightly prices' import list), so this folder adds no importer of that library. The "not trusted" list
// is read by the wake's decision, not here: this file is no reader of it.

import { mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';
import { moveAnswerOf, MOVE_FACTS_VERSIONS, MOVE_NOT_TRUSTED_VERSION } from '../../../api/_utils/planWakes/moves.js';
import { loadFile, offlineDb } from '../setup-scan-2026/offline.mjs';
import { computeNightFacts, FUNDS, GAME_STOCKS, MEASUREMENT_LAST_NIGHT, readNightAnswers, sectorFundOf, SESSIONS, STOCKS } from '../setup-scan-2026/source.mjs';

export const DEFAULT_SNAPSHOT = path.join(homedir(), 'pd-measurements', 'setup-scan-2026', 'snapshot.ndjson');
export const DEFAULT_OUT = path.join(homedir(), 'pd-measurements', 'plan-wake-moves');
export const FILES = Object.freeze({ summary: 'count.json', moves: 'moves.json', patterns: 'patterns.json' });
/** The window the replay of the number of record walks: a quarter of trading, as task 3.1's replay has it. */
export const REPLAY_WINDOW_NIGHTS = 63;
/** The sessions the report counts in: a month of trading. */
export const PER = 21;
/** The gap the count tries for "three nights running": the request rule's own (requests.js CHECK_REQUEST_GAP_SESSIONS). */
export const GAP_SESSIONS = 5;
/** A night counts as "the list moved together" at each of these shares of the stocks whose fact was known. */
export const TOGETHER_SHARES = Object.freeze([0.05, 0.1, 0.2, 0.3]);
const MARKET = 'SPY';

export function parseArgs(argv) {
  const out = { snapshot: DEFAULT_SNAPSHOT, out: DEFAULT_OUT };
  for (const [i, a] of argv.entries()) {
    if (/^--snapshot=./.test(a)) out.snapshot = path.resolve(a.slice('--snapshot='.length));
    else if (/^--out=./.test(a)) out.out = path.resolve(a.slice('--out='.length));
    else return { ok: false, error: `unknown argument (argument ${i + 1}; not shown)` };
  }
  return { ok: true, ...out };
}

/**
 * One stock's answer on one night: the wake's own decision on the night's facts, laid out as the nightly prices store them
 * (the document's version is the one the wake reads). `why` is the wake's "not known" code; `beyond` what the fact itself
 * said, where it said anything; `up` the direction of the night's move.
 */
export function answerOf(symbol, session, facts) {
  const a = moveAnswerOf({ night: session, symbol, doc: { schemaVersion: MOVE_FACTS_VERSIONS.at(-1), session, symbol, facts } });
  return { known: a.known, why: a.known ? null : a.reason, beyond: a.beyond, up: typeof a.tonight === 'number' ? a.tonight > 0 : null };
}

/** Nearest-rank percentile of sorted numbers (ascending): the smallest value with at least p% of the values at or below it. */
export function percentileOf(sorted, p) {
  if (sorted.length === 0) return null;
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1))];
}

const round = (v, d = 2) => (v === null ? null : Math.round(v * 10 ** d) / 10 ** d);

/** A list of rates, summed up the way the report asks: the middle, the 5th and the 95th stock. */
export function spreadOf(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const sum = sorted.reduce((a, b) => a + b, 0);
  return {
    stocks: sorted.length, p5: round(percentileOf(sorted, 5)), middle: round(percentileOf(sorted, 50)), p95: round(percentileOf(sorted, 95)),
    highest: round(sorted.at(-1) ?? null), mean: round(sorted.length ? sum / sorted.length : null), none: sorted.filter((v) => v === 0).length,
  };
}

/** The wakes left when a stock may wake at most once in any `gap` sessions (indices ascending). */
export function keptWithGap(indices, gap) {
  const kept = [];
  for (const i of indices) if (kept.length === 0 || i - kept.at(-1) >= gap) kept.push(i);
  return kept;
}

/** Runs of nights in a row (indices ascending): each run's length. */
export function runsOf(indices) {
  const runs = [];
  for (let k = 0; k < indices.length; k += 1) {
    if (k > 0 && indices[k] === indices[k - 1] + 1) runs[runs.length - 1] += 1;
    else runs.push(1);
  }
  return runs;
}

const bump = (o, k, by = 1) => { o[k] = (o[k] ?? 0) + by; };

/**
 * Every stock-window's pattern of move nights, for the replay of question 4 (api/_utils/planWakes/replay.moves.test.js): the
 * count's `moves` laid on two windows of `nights` sessions, the first and the last of the span. Each entry is
 * `[pattern, stockWindows]`: the window's move nights (0 is its first night) joined by commas, '' for none, and how many
 * stock-windows have exactly those nights; in order of the pattern's length, then its text. No stock is named and no price
 * is held: only which nights had a move, and how many stock-windows did.
 */
export function movePatternsOf(moves, nights) {
  if (!Number.isInteger(nights) || nights < 1 || !Number.isInteger(moves?.spanNights) || moves.spanNights < nights) throw new Error('plan-wake-moves: the span is shorter than the window');
  const windows = [0, moves.spanNights - nights];
  const counted = new Map();
  const add = (pattern, by) => { if (by > 0) counted.set(pattern, (counted.get(pattern) ?? 0) + by); };
  for (const stock of Object.values(moves.stocks)) for (const from of windows) add(stock.wakes.filter((i) => i >= from && i < from + nights).map((i) => i - from).join(','), 1);
  add('', moves.quietStocks * windows.length);
  const patterns = [...counted].sort(([a], [b]) => a.length - b.length || (a < b ? -1 : a > b ? 1 : 0));
  return { nights, windows, stockWindows: patterns.reduce((sum, [, n]) => sum + n, 0), patterns };
}

/**
 * The whole count. `nightFacts(i, session)` answers one night's results (computeNightFacts's `results`): every fund's
 * and every stock's `{ symbol, facts }`. Pure but for that call.
 */
export async function countMoves({ sessions, stocks, funds, gameStocks, nightFacts, say = () => {} }) {
  const game = new Set(gameStocks);
  const sectorFunds = funds.filter((f) => stocks.some((s) => sectorFundOf(s) === f));
  const per = new Map(stocks.map((s) => [s, { known: 0, okNights: 0, beyondOk: 0, wakes: [], loose: [] }]));
  const nights = [];
  const all = { stockNights: 0, wake: 0, quiet: 0, notKnown: {} };
  const span = { stockNights: 0, wake: 0, quiet: 0, notKnown: {}, withheldMoves: {}, up: 0, down: 0 };
  const beside = { fund: 0, fundNotKnown: 0, noFund: 0, market: 0, marketNotKnown: 0, fundOrMarket: 0 };
  let required = null;
  let spanStart = null;
  for (let i = 0; i < sessions.length; i += 1) {
    const session = sessions[i];
    const results = await nightFacts(i, session);
    const by = new Map(results.map((r) => [r.symbol, r.facts.unusualMove]));
    const factsOf = new Map(results.map((r) => [r.symbol, r.facts]));
    if (required === null) {
      required = [...by.values()].find((u) => typeof (u.required ?? u.window?.required) === 'number');
      required = required ? required.required ?? required.window.required : null;
      if (required === null) throw new Error('plan-wake-moves: the first night names no window size');
      spanStart = required - 1;
    }
    const inSpan = i >= spanStart;
    const unusualOf = (f) => { const u = by.get(f); return !u || !u.ok ? null : u.beyond === true; };
    const market = unusualOf(MARKET);
    const fundsUnusual = sectorFunds.filter((f) => unusualOf(f) === true);
    const night = { i, session, inSpan, known: 0, wakes: 0, up: 0, down: 0, notKnown: {}, market, fundsUnusual: fundsUnusual.length, fundsKnown: sectorFunds.filter((f) => unusualOf(f) !== null).length };
    for (const s of stocks) {
      const u = by.get(s);
      if (!u) throw new Error(`plan-wake-moves: ${session} has no answer for a listed stock`);
      const a = answerOf(s, session, factsOf.get(s));
      const state = !a.known ? 'notKnown' : a.beyond ? 'wake' : 'quiet';
      all.stockNights += 1;
      if (state === 'notKnown') bump(all.notKnown, a.why); else all[state] += 1;
      if (!inSpan) continue;
      const mine = per.get(s);
      const at = i - spanStart;
      span.stockNights += 1;
      if (u.ok) { mine.okNights += 1; if (u.beyond) { mine.beyondOk += 1; mine.loose.push(at); } }
      if (state === 'notKnown') {
        bump(span.notKnown, a.why);
        bump(night.notKnown, a.why);
        if (a.beyond === true) bump(span.withheldMoves, a.why);
        continue;
      }
      mine.known += 1;
      night.known += 1;
      span[state] += 1;
      if (state !== 'wake') continue;
      mine.wakes.push(at);
      night.wakes += 1;
      if (a.up) { night.up += 1; span.up += 1; } else { night.down += 1; span.down += 1; }
      const fund = sectorFundOf(s);
      const fundUnusual = fund ? unusualOf(fund) : null;
      if (!fund) beside.noFund += 1; else if (fundUnusual === null) beside.fundNotKnown += 1; else if (fundUnusual) beside.fund += 1;
      if (market === null) beside.marketNotKnown += 1; else if (market) beside.market += 1;
      if (fundUnusual === true || market === true) beside.fundOrMarket += 1;
    }
    nights.push(night);
    if ((i + 1) % 20 === 0 || i === sessions.length - 1) say(`  ${i + 1} of ${sessions.length} nights`);
  }

  const spanNights = sessions.length - spanStart;
  const rateOf = (n, over) => (over > 0 ? (n * PER) / over : null);
  const rows = [...per.entries()].map(([symbol, m]) => ({ symbol, ...m }));
  const everyNight = rows.filter((r) => r.known === spanNights);
  const spreads = {
    // every listed stock over the whole span: what a plan that follows the stock for these nights would see
    allStocks: spreadOf(rows.map((r) => rateOf(r.wakes.length, spanNights))),
    // the stocks whose fact was known on every night of the span (no listing gap, no split, no disputed date)
    knownEveryNight: spreadOf(everyNight.map((r) => rateOf(r.wakes.length, spanNights))),
    // each stock over its own known nights, where it had at least three months of them
    overOwnKnownNights: spreadOf(rows.filter((r) => r.known >= 63).map((r) => rateOf(r.wakes.length, r.known))),
    gameStocks: spreadOf(rows.filter((r) => game.has(r.symbol)).map((r) => rateOf(r.wakes.length, spanNights))),
    // the looser reading of ruling 5: a window the fact restated for a stored split, or one on the "not trusted" list, still wakes
    allStocksFactAsStored: spreadOf(rows.map((r) => rateOf(r.loose.length, spanNights))),
    // with at most one move wake in any GAP_SESSIONS sessions
    allStocksWithGap: spreadOf(rows.map((r) => rateOf(keptWithGap(r.wakes, GAP_SESSIONS).length, spanNights))),
  };

  const runs = { 1: 0, 2: 0, 3: 0, '4+': 0, longest: 0 };
  let wakesInARow = 0;
  let droppedByGap = 0;
  const wakesPerStock = {};
  for (const r of rows) {
    bump(wakesPerStock, r.wakes.length >= 6 ? '6+' : String(r.wakes.length));
    for (const len of runsOf(r.wakes)) { bump(runs, len >= 4 ? '4+' : String(len)); runs.longest = Math.max(runs.longest, len); wakesInARow += len - 1; }
    droppedByGap += r.wakes.length - keptWithGap(r.wakes, GAP_SESSIONS).length;
  }

  const inSpanNights = nights.filter((n) => n.inSpan);
  const shareOf = (n) => (n.known > 0 ? n.wakes / n.known : 0);
  const shares = inSpanNights.map(shareOf).sort((a, b) => a - b);
  const together = TOGETHER_SHARES.map((t) => {
    const hit = inSpanNights.filter((n) => shareOf(n) >= t);
    return {
      atLeast: t, nights: hit.length, wakes: hit.reduce((a, n) => a + n.wakes, 0), shareOfAllWakes: round(span.wake ? hit.reduce((a, n) => a + n.wakes, 0) / span.wake : null, 3),
      marketUnusualOn: hit.filter((n) => n.market === true).length, dates: hit.map((n) => n.session),
    };
  });
  const wakesOnMarketNights = inSpanNights.filter((n) => n.market === true).reduce((a, n) => a + n.wakes, 0);
  const top = [...inSpanNights].sort((a, b) => b.wakes - a.wakes || (a.session < b.session ? -1 : 1)).slice(0, 10)
    .map((n) => ({ session: n.session, wakes: n.wakes, known: n.known, share: round(shareOf(n), 3), up: n.up, down: n.down, marketUnusual: n.market, sectorFundsUnusual: n.fundsUnusual, sectorFundsKnown: n.fundsKnown }));

  const summary = {
    scope: { sessions: sessions.length, first: sessions[0], last: sessions.at(-1), stocks: stocks.length, funds: funds.length, gameStocks: gameStocks.length, notTrusted: MOVE_NOT_TRUSTED_VERSION },
    window: { required, spanStart, spanFirst: sessions[spanStart], spanLast: sessions.at(-1), spanNights },
    allNights: all,
    span: {
      ...span,
      known: span.wake + span.quiet,
      wakeShareOfKnown: round(span.wake / (span.wake + span.quiet), 5),
      oneIn: round((span.wake + span.quiet) / span.wake, 1),
      factOk: rows.reduce((a, r) => a + r.okNights, 0),
      factBeyond: rows.reduce((a, r) => a + r.beyondOk, 0),
    },
    perStockPer21: spreads,
    wakesPerStock,
    beside: { wakes: span.wake, ...beside, fundShare: round(beside.fund / span.wake, 3), marketShare: round(beside.market / span.wake, 3), fundOrMarketShare: round(beside.fundOrMarket / span.wake, 3) },
    inARow: { runs, wakesThatFollowAWakeOfTheNightBefore: wakesInARow, droppedByGap: { gap: GAP_SESSIONS, wakes: droppedByGap, share: round(droppedByGap / span.wake, 3) } },
    nightly: {
      nights: inSpanNights.length, noWake: inSpanNights.filter((n) => n.wakes === 0).length,
      wakesANight: { p5: percentileOf(inSpanNights.map((n) => n.wakes).sort((a, b) => a - b), 5), middle: percentileOf(inSpanNights.map((n) => n.wakes).sort((a, b) => a - b), 50), p95: percentileOf(inSpanNights.map((n) => n.wakes).sort((a, b) => a - b), 95) },
      shareANight: { middle: round(percentileOf(shares, 50), 4), p95: round(percentileOf(shares, 95), 4), highest: round(shares.at(-1) ?? null, 4) },
      marketUnusualNights: inSpanNights.filter((n) => n.market === true).length, wakesOnMarketUnusualNights: wakesOnMarketNights,
      together,
    },
    topNights: top,
  };
  const moves = {
    spanFirst: sessions[spanStart], spanNights,
    // each stock's wake nights as numbers of the span (0 is its first night): the letter of ruling 5, then the fact as stored
    stocks: Object.fromEntries(rows.filter((r) => r.loose.length > 0 || r.wakes.length > 0).map((r) => [r.symbol, { wakes: r.wakes, asStored: r.loose }])),
    quietStocks: rows.filter((r) => r.loose.length === 0 && r.wakes.length === 0).length,
    nights: inSpanNights.map((n) => ({ session: n.session, wakes: n.wakes, known: n.known, marketUnusual: n.market, sectorFundsUnusual: n.fundsUnusual })),
  };
  return { summary, moves };
}

/**
 * The run's result files as `[name, text]`: the summary, each stock's move nights, and those nights laid on two windows of
 * `nights` sessions (movePatternsOf): the one file the replay's fixture is a copy of.
 */
export function resultFilesOf({ summary, moves }, nights = REPLAY_WINDOW_NIGHTS) {
  return [
    [FILES.summary, `${JSON.stringify(summary, null, 2)}\n`],
    [FILES.moves, `${JSON.stringify(moves)}\n`],
    [FILES.patterns, `${JSON.stringify(movePatternsOf(moves, nights))}\n`],
  ];
}

/** @param {{ argv: string[], say: (line: string) => void, clockMs?: () => number }} deps */
export async function main({ argv, say, clockMs = () => Date.now() }) {
  const args = parseArgs(argv);
  if (!args.ok) { say(args.error); return 2; }
  const started = clockMs();
  say(`reading ${args.snapshot} (read only)`);
  const db = offlineDb(loadFile(args.snapshot, { lastNight: MEASUREMENT_LAST_NIGHT }));
  const answers = await readNightAnswers(db, [...SESSIONS]);
  const cache = new Map();
  const { summary, moves } = await countMoves({
    sessions: SESSIONS, stocks: STOCKS, funds: FUNDS, gameStocks: GAME_STOCKS, say,
    nightFacts: async (_i, session) => {
      const got = await computeNightFacts(db, session, { nights: answers, cache });
      if (!got.done) throw new Error(`plan-wake-moves: ${session} was not computed whole`);
      return got.results;
    },
  });
  summary.seconds = Math.round((clockMs() - started) / 1000);
  mkdirSync(args.out, { recursive: true });
  for (const [name, text] of resultFilesOf({ summary, moves })) writeFileSync(path.join(args.out, name), text);
  say(JSON.stringify(summary, null, 2));
  say(`files: ${args.out}`);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main({ argv: process.argv.slice(2), say: (line) => process.stdout.write(`${line}\n`) });
}
