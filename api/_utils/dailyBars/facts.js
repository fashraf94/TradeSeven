// api/_utils/dailyBars/facts.js
//
// Beta task 5.1, session 2 — THE RISK FACTS, pure (the founder's go of 17 Dec 2026, rulings 4 and 5; the Phase 0
// table, docs/audits/20261216_PHASE0_NIGHTLY_BARS.md Q6; windows and cutoffs provisional, Q-4). No I/O, no clock: a
// fact is a function of the kept bars, the stored splits, the nights' split answers and a session, so tasks 5.2, 5.4
// and 5.5 can compute any past night's facts without a stored document, under the same missing rules (Q-6).
//
// THE GAME'S OWN FUNCTIONS, CALLED: calculateATR (technicalCalculations.js) for the swing, percentileRank
// (rankingHelpers.js) for the list rank, classifyVolume (setupEvaluator/volumePolicy.js) for the volume rule, and the
// adapter's own split check (setupEvaluator/dailyBarsAdapter.js buildDailyEvidence) for a split the vendor's adjusted
// close points at. None is copied, none is changed.
//
// EVERY FACT IS ON THE RAW BARS (FD-P3-2). The adjusted close is never a basis (ruling 3): it is read only by the split
// check. A fact whose window holds a split with an exact stored ratio is computed on copies of the bars restated by
// exactly that ratio (splits.js restateBars) and says so (`restated`: each split's date and ratio). Nothing stored is
// changed.
//
// MISSING IS SAID, NEVER GUESSED. A fact is `{ ok: true, ... }` with the numbers it rests on and its `window` (first
// date, last date, sessions), or `{ ok: false, reason, ... }` with what the reason names, and no number of its own.
// The reasons, in the order they are tested (the first that holds is the one given):
//   no_bar_tonight     the stock has no bar tonight: every fact is missing, never yesterday's values
//   too_few_sessions   the window reaches before the first session kept (2 Jan 2026), or before the stock's first bar
//                      (a stock that holds a bar in a year before those read has its first bar before the window)
//   gap_in_window      a calendar session inside the window, after the stock's first bar, has no bar: never bridged
//   split_in_window    a split is indicated inside the window and no exact ratio is stored for it
//   splits_unknown     a session inside the window has no splits answer: no stored file, and no stored ratio scan
//                      that could speak for the stock (its two bars fetched on different bases, or not scanned)
//   unusable_volume    the dollar volume only: a volume in its window is unusable under the shared policy
//   too_few_values     the rank only: fewer than 2 swings on the list tonight (Q-5)
//   zero_swing         move ÷ swing only: the swing is 0, so the ratio has no value
//   not_a_stock        a fund's rank and sector fund: they apply to the list's stocks only (not a shortfall)
//   not_ranked_yet     the rank of one stock's facts computed alone (symbolFactsOf): the rank needs the whole list
//                      (rankSwings); a stored document never carries it
// A fact built on another (move ÷ swing, the liquidity tier) is missing with that fact's reason and names it (`from`).
//
// THE SPLIT ANSWER FOR A SESSION D (a split dated D restates the bars before D):
//   1. an exact split stored for the stock at D: restate by its ratio;
//   2. else the night's splits file is held: the stock has no split at D, unless its row in that file could not be
//      read, or the file states a split for it at D that is not kept on its document (a failed write not yet
//      repaired): then a split is indicated with no ratio;
//   3. else the night's stored ratio scan (ratioScanOf, run once by the backfill and kept on the night): the adapter's
//      own split check on each stock's two bars around D, fetched on one basis (splits.js basisOf). A stock it tripped
//      on has a split indicated with no ratio; one it could not check is unknown; every other stock has none;
//   4. else the answer is unknown.
// The scan is stored, not run with the facts: the adapter asks the calendar for every row (about 2.5 ms a pair), so
// a night's facts would cost minutes. It is computed by the same check, once, and it reads only the two bars.

import { calculateATR } from '../technicalCalculations.js';
import { percentileRank } from '../rankingHelpers.js';
import { classifyVolume } from '../setupEvaluator/volumePolicy.js';
import { buildDailyEvidence } from '../setupEvaluator/dailyBarsAdapter.js';
import { toDecimal, subtractDecimal, multiplyDecimal, compareDecimal } from '../setupEvaluator/evidenceValues.js';
import { getPreviousSessionDate } from '../marketSchedule.js';
import {
  SCHEMA_VERSION, FIRST_SESSION, FACT_WINDOWS, ATR_PERIOD, UNUSUAL_LINE_RANK, OVERNIGHT_WORST, LIQUIDITY_TIERS, FACT_NAMES,
} from './constants.js';
import { kindOf, sectorFundOf, listRecord } from './list.js';
import { basisOf, restateBars, sessionOf } from './splits.js';
import { asAdapterRows } from './reader.js';

const isPos = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;
const byDateAsc = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** The facts a fund has (the rank and the sector fund apply to the list's stocks only). */
export const FUND_FACTS = Object.freeze(FACT_NAMES.filter((n) => n !== 'swingRank' && n !== 'sectorFund'));

/**
 * The `n` sessions ending at `session`, newest first, never before the first session kept (fewer when the calendar
 * or the store's start is reached). `session` must be a session of the calendar.
 */
export function sessionsBack(session, n) {
  const key = `${session}|${n}`;
  if (BACK_CACHE.has(key)) return [...BACK_CACHE.get(key)];
  const s = sessionOf(session);
  if (!s || !s.isTradingDay) throw new TypeError(`dailyBars facts: ${session} is not a session of the calendar`);
  const out = [];
  let d = session;
  while (d && d >= FIRST_SESSION && out.length < n) {
    out.push(d);
    d = getPreviousSessionDate(d);
  }
  if (BACK_CACHE.size > 5_000) BACK_CACHE.clear();
  BACK_CACHE.set(key, out);
  return [...out];
}
const BACK_CACHE = new Map();

/**
 * One stock's history, as the facts read it. `bars`: kept bars in any order, each `{ date, open, high, low, close,
 * volume, adjustedClose, fetchedAt }` (the reader's bars); `splits`: the stored exact splits, an array of
 * `{ date, ratio, ... }` or the reader's map of date → split. The first stored split of a date is the one used.
 */
export function historyOf({ symbol, bars = [], splits = [], heldBefore = false }) {
  const byDate = new Map();
  for (const b of Array.isArray(bars) ? bars : []) if (b && typeof b.date === 'string' && !byDate.has(b.date)) byDate.set(b.date, b);
  let first = null;
  for (const d of byDate.keys()) if (first === null || d < first) first = d;
  const list = Array.isArray(splits) ? splits : Object.entries(splits ?? {}).map(([date, s]) => ({ ...s, date }));
  const exact = new Map();
  for (const s of list) if (s && typeof s.date === 'string' && isPos(s.ratio) && !exact.has(s.date)) exact.set(s.date, s);
  return { symbol, byDate, first, heldBefore: heldBefore === true, exact, steps: new Map() };
}

/** A night's split answer as the facts read it: the night document's `splits` (or a map of session → that). */
const nightSplitsOf = (nights, d) => {
  if (!nights) return null;
  const n = typeof nights.get === 'function' ? nights.get(d) : nights[d];
  return n?.splits ?? null;
};

/**
 * The adapter's own split check on the stock's two bars around `d` (memoized on the history): 'step' when it trips,
 * 'none' when it passes, null when it cannot speak (a bar missing, the two fetched on different bases, an adjusted
 * close that is not a positive number, or any other refusal).
 */
export function ratioCheckAt(h, d) {
  if (h.steps.has(d)) return h.steps.get(d);
  let out = null;
  const prev = getPreviousSessionDate(d);
  const a = prev ? h.byDate.get(prev) : undefined;
  const b = h.byDate.get(d);
  if (a && b && isPos(a.adjustedClose) && isPos(b.adjustedClose)) {
    const basis = basisOf(b.fetchedAt);
    if (basis !== null && basis === basisOf(a.fetchedAt)) {
      const { rows } = asAdapterRows([a, b], { adjustedClose: true });
      const r = buildDailyEvidence({ rows, asOf: d, now: new Date(sessionOf(d).closeMs), minBars: 2 });
      if (r.ok && r.checks?.splitCheck === 'heuristic_ok') out = 'none';
      else if (!r.ok && r.reason === 'basis_discontinuity') out = 'step';
    }
  }
  h.steps.set(d, out);
  return out;
}

/**
 * The ratio scan of `sessions` for `histories` (the backfill's phase B; stored on each night): session →
 * `{ indicated: [symbols the check tripped on], unknown: [symbols it could not check] }`, each sorted. A session with
 * no session before it in the store (2 Jan 2026) has no pair: every symbol is unknown there.
 */
export function ratioScanOf(histories, sessions) {
  const out = new Map();
  for (const d of sessions) {
    const indicated = [];
    const unknown = [];
    for (const h of histories) {
      const check = ratioCheckAt(h, d);
      if (check === 'step') indicated.push(h.symbol);
      else if (check === null) unknown.push(h.symbol);
    }
    out.set(d, { indicated: indicated.sort(), unknown: unknown.sort() });
  }
  return out;
}

/** The split answer for session `d` (see the header): exact, indicated, none or unknown. */
export function splitAnswerAt(h, d, nights) {
  const ex = h.exact.get(d);
  if (ex) return { kind: 'exact', date: d, ratio: ex.ratio, split: ex.split ?? null, source: ex.source ?? null };
  const held = nightSplitsOf(nights, d);
  if (held?.held === true) {
    if (Array.isArray(held.rejected) && held.rejected.includes(h.symbol)) return { kind: 'indicated', date: d, by: 'file_row_unreadable' };
    // the file states a split for the stock at d, but it is not kept on the stock's document (its write failed, and
    // the repair has not run yet): a split with no stored ratio, never "none"
    if (Array.isArray(held.splits) && held.splits.some((x) => x?.symbol === h.symbol && x?.date === d)) return { kind: 'indicated', date: d, by: 'file_split_not_kept' };
    return { kind: 'none', date: d, by: 'file' };
  }
  const scan = held?.by === 'ratio_check' && held.scan && typeof held.scan === 'object' ? held.scan : null;
  if (scan && Array.isArray(scan.indicated) && Array.isArray(scan.unknown)) {
    if (scan.indicated.includes(h.symbol)) return { kind: 'indicated', date: d, by: 'ratio_check' };
    if (!scan.unknown.includes(h.symbol)) return { kind: 'none', date: d, by: 'ratio_check' };
  }
  return { kind: 'unknown', date: d };
}

const PRICE_FIELDS = ['open', 'high', 'low', 'close', 'volume'];
const rawOf = (date, bar) => {
  const out = { date };
  for (const f of PRICE_FIELDS) out[f] = bar[f] ?? null;
  return out;
};

/**
 * A fact's window: `size` sessions ending tonight, every one with a bar, every split answered; the bars restated
 * where an exact split applies. `{ ok: true, sessions, bars (newest first), restated, window }`, or a missing reason.
 */
export function windowOf(h, session, size, nights) {
  if (!h.byDate.has(session)) return { ok: false, reason: 'no_bar_tonight' };
  const sessions = sessionsBack(session, size);
  const window = { from: sessions[sessions.length - 1], to: session, sessions: sessions.length, required: size };
  if (sessions.length < size) return { ok: false, reason: 'too_few_sessions', required: size, available: sessions.length, since: FIRST_SESSION, window };
  const missing = sessions.filter((d) => !h.byDate.has(d));
  const beforeFirst = h.heldBefore ? [] : missing.filter((d) => d < h.first);
  if (beforeFirst.length > 0) return { ok: false, reason: 'too_few_sessions', required: size, available: size - beforeFirst.length, firstBar: h.first, window };
  if (missing.length > 0) return { ok: false, reason: 'gap_in_window', dates: [...missing].sort(byDateAsc), window };
  const restate = [];
  const indicated = [];
  const unknown = [];
  // a split dated the window's oldest session restates nothing inside the window
  for (let i = 0; i + 1 < sessions.length; i += 1) {
    const a = splitAnswerAt(h, sessions[i], nights);
    if (a.kind === 'exact') restate.push(a);
    else if (a.kind === 'indicated') indicated.push(a);
    else if (a.kind === 'unknown') unknown.push(a.date);
  }
  if (indicated.length > 0) {
    return { ok: false, reason: 'split_in_window', date: indicated[0].date, dates: indicated.map((a) => a.date).sort(byDateAsc), by: indicated.map((a) => a.by).reverse(), window };
  }
  if (unknown.length > 0) return { ok: false, reason: 'splits_unknown', dates: [...unknown].sort(byDateAsc), window };
  const bars = restateBars(sessions.map((d) => rawOf(d, h.byDate.get(d))), restate);
  const restated = restate.map((a) => ({ date: a.date, ratio: a.ratio, split: a.split, source: a.source })).sort((x, y) => byDateAsc(x.date, y.date));
  return { ok: true, sessions, bars, restated, window };
}

/** A missing fact passed on from the window: its reason and what the reason names, never a number of its own. */
const missingFrom = (w) => ({ ...w, ok: false });

/** The daily swing: calculateATR over 14 true ranges (15 bars), ÷ tonight's close. */
export function swingOf(h, session, nights) {
  const w = windowOf(h, session, FACT_WINDOWS.swing, nights);
  if (!w.ok) return missingFrom(w);
  const close = w.bars[0].close;
  const atr = calculateATR(w.bars.map((b) => b.high), w.bars.map((b) => b.low), w.bars.map((b) => b.close), ATR_PERIOD);
  // A kept bar's prices are positive (file.js barOfRow), and 15 bars give 14 true ranges: neither can fail here.
  if (!isPos(close) || atr === null) throw new Error('dailyBars facts: a full window without a positive close or a true range');
  return { ok: true, value: atr.value / close, atr: atr.value, close, window: w.window, restated: w.restated };
}

/** Tonight's move: close ÷ the prior session's close − 1. */
export function moveOf(h, session, nights) {
  const w = windowOf(h, session, FACT_WINDOWS.move, nights);
  if (!w.ok) return missingFrom(w);
  const [t, p] = w.bars;
  return { ok: true, value: t.close / p.close - 1, close: t.close, priorClose: p.close, window: w.window, restated: w.restated };
}

/** Tonight's move ÷ the swing (both fractions of the close). */
export function moveOverSwingOf(move, swing) {
  if (!move.ok) return { ...move, from: 'move' };
  if (!swing.ok) return { ...swing, from: 'swing' };
  if (swing.value === 0) return { ok: false, reason: 'zero_swing', window: swing.window };
  return { ok: true, value: move.value / swing.value, move: move.value, swing: swing.value, window: swing.window, restated: swing.restated };
}

/** A move's size as an exact decimal pair: |close − prior| and the prior close (both prices positive). */
const moveSizeOf = (close, prior) => {
  const d = subtractDecimal(toDecimal(close), toDecimal(prior));
  return { size: d.m < 0n ? { m: -d.m, e: d.e } : d, prior: toDecimal(prior) };
};
/** −1, 0 or 1 as size a (|c − p| ÷ p) is below, equal to or above size b, exactly: cross-multiplied by the priors. */
const compareMoveSize = (a, b) => compareDecimal(multiplyDecimal(a.size, b.prior), multiplyDecimal(b.size, a.prior));

/**
 * The unusual move: tonight's move against the 120 moves before it (122 bars). How many of the 120 were smaller in
 * size, and the line (the UNUSUAL_LINE_RANK-th largest size of the 120): beyond the line means beating 118 of 120.
 */
export function unusualMoveOf(h, session, nights) {
  const w = windowOf(h, session, FACT_WINDOWS.unusualMove, nights);
  if (!w.ok) return missingFrom(w);
  const moves = [];
  for (let i = 0; i + 1 < w.bars.length; i += 1) moves.push(w.bars[i].close / w.bars[i + 1].close - 1);
  const tonight = moves[0];
  const prior = moves.slice(1);
  // The sizes are compared in exact decimals (the shared evidenceValues.js helpers, as the adapter's own threshold
  // is): +10% from 1.00 to 1.10 and from 1.10 to 1.21 are the same size, though their doubles differ.
  const sizes = [];
  for (let i = 0; i + 1 < w.bars.length; i += 1) sizes.push(moveSizeOf(w.bars[i].close, w.bars[i + 1].close));
  const top = [];
  for (let i = 1; i < sizes.length; i += 1) {
    let at = top.length;
    while (at > 0 && compareMoveSize(sizes[i], sizes[top[at - 1]]) > 0) at -= 1;
    if (at < UNUSUAL_LINE_RANK) { top.splice(at, 0, i); if (top.length > UNUSUAL_LINE_RANK) top.pop(); }
  }
  const lineAt = top[UNUSUAL_LINE_RANK - 1];
  return {
    ok: true, tonight, size: Math.abs(tonight), smaller: sizes.slice(1).filter((s) => compareMoveSize(s, sizes[0]) < 0).length, of: prior.length,
    line: Math.abs(moves[lineAt]), lineRank: UNUSUAL_LINE_RANK, beyond: compareMoveSize(sizes[0], sizes[lineAt]) > 0, priorMoves: prior,
    window: w.window, restated: w.restated,
  };
}

/** The worst overnight drops: open ÷ the prior close − 1, over 120 sessions (121 bars); the worst few with their dates. */
export function overnightDropsOf(h, session, nights) {
  const w = windowOf(h, session, FACT_WINDOWS.overnightDrops, nights);
  if (!w.ok) return missingFrom(w);
  const moves = [];
  for (let i = 0; i + 1 < w.bars.length; i += 1) moves.push({ date: w.bars[i].date, value: w.bars[i].open / w.bars[i + 1].close - 1 });
  const worst = [...moves].sort((a, b) => a.value - b.value || byDateAsc(a.date, b.date)).slice(0, OVERNIGHT_WORST);
  return { ok: true, worst, held: moves.length, moves: moves.map((m) => m.value), window: w.window, restated: w.restated };
}

/** The 20-session dollar volume: the mean of close × volume, tonight included. Any unusable volume: missing, with the dates. */
export function dollarVolumeOf(h, session, nights) {
  const w = windowOf(h, session, FACT_WINDOWS.dollarVolume, nights);
  if (!w.ok) return missingFrom(w);
  const unusable = w.bars.map((b) => ({ date: b.date, ...classifyVolume(b.volume) })).filter((c) => !c.usable);
  if (unusable.length > 0) {
    const sorted = unusable.sort((a, b) => byDateAsc(a.date, b.date));
    return { ok: false, reason: 'unusable_volume', dates: sorted.map((u) => u.date), volumeReasons: sorted.map((u) => u.reason), window: w.window };
  }
  const daily = w.bars.map((b) => b.close * b.volume);
  return { ok: true, value: daily.reduce((a, b) => a + b, 0) / daily.length, daily, window: w.window, restated: w.restated };
}

/** The liquidity tier from the dollar volume (LIQUIDITY_TIERS, provisional). */
export function liquidityTierOf(dollarVolume) {
  if (!dollarVolume.ok) return { ...dollarVolume, from: 'dollarVolume' };
  const tier = LIQUIDITY_TIERS.find((t) => dollarVolume.value >= t.min);
  return { ok: true, tier: tier.tier, dollarVolume: dollarVolume.value, window: dollarVolume.window, restated: dollarVolume.restated };
}

/** The stock's sector fund: its bar and its move tonight. */
export function sectorFundFactOf(symbol, session, fundHistory, nights) {
  const fund = sectorFundOf(symbol);
  if (!fund) return { ok: false, reason: 'not_a_stock' };
  if (!fundHistory || !fundHistory.byDate.has(session)) return { ok: false, reason: 'no_bar_tonight', fund };
  const m = moveOf(fundHistory, session, nights);
  if (!m.ok) return { ...m, fund };
  return { ok: true, fund, close: m.close, priorClose: m.priorClose, move: m.value, window: m.window, restated: m.restated };
}

/**
 * Every fact of one symbol for one night but the list rank (it needs the whole list: rankSwings). Pure; `fundHistory`
 * is the stock's sector fund's history (historyOf), and `nights` the nights' split answers (a map of session → the
 * night document, or of session → `{ splits }`; factsRun.js readNightAnswers reads them; factsReader.js factsOfStore
 * reads them and calls this), or null: then every window of two bars or more is `splits_unknown`, said, never a number.
 */
export function symbolFactsOf({ symbol, session, history, nights = null, fundHistory = null }) {
  const kind = kindOf(symbol);
  if (!history.byDate.has(session)) {
    const facts = {};
    for (const n of FACT_NAMES) facts[n] = { ok: false, reason: 'no_bar_tonight' };
    if (kind !== 'stock') { facts.swingRank = { ok: false, reason: 'not_a_stock' }; facts.sectorFund = { ok: false, reason: 'not_a_stock' }; }
    return { symbol, kind, facts };
  }
  const swing = swingOf(history, session, nights);
  const move = moveOf(history, session, nights);
  const dollarVolume = dollarVolumeOf(history, session, nights);
  const facts = {
    swing,
    swingRank: kind === 'stock' ? { ok: false, reason: 'not_ranked_yet' } : { ok: false, reason: 'not_a_stock' },
    move,
    moveOverSwing: moveOverSwingOf(move, swing),
    unusualMove: unusualMoveOf(history, session, nights),
    overnightDrops: overnightDropsOf(history, session, nights),
    dollarVolume,
    liquidityTier: liquidityTierOf(dollarVolume),
    sectorFund: kind === 'stock' ? sectorFundFactOf(symbol, session, fundHistory, nights) : { ok: false, reason: 'not_a_stock' },
  };
  return { symbol, kind, facts };
}

/**
 * The list rank of the swing (Q-5): percentileRank among tonight's stocks with a swing, 0 to 100. A tie takes the
 * highest position of its group (percentileRank counts every value at or below). Fewer than 2 values: missing,
 * `too_few_values`. Funds are not ranked. Sets `facts.swingRank` on each stock's result; returns the count ranked.
 */
export function rankSwings(results) {
  const stocks = results.filter((r) => r.kind === 'stock');
  const values = stocks.filter((r) => r.facts.swing.ok).map((r) => r.facts.swing.value).sort((a, b) => a - b);
  for (const r of stocks) {
    if (!r.facts.swing.ok) r.facts.swingRank = { ...r.facts.swing, from: 'swing' };
    else if (values.length < 2) r.facts.swingRank = { ok: false, reason: 'too_few_values', values: values.length };
    else {
      const { value, window, restated } = r.facts.swing;
      r.facts.swingRank = { ok: true, value: percentileRank(value, values), of: values.length, swing: value, ties: 'highest_position', window, restated };
    }
  }
  return values.length;
}

/** The facts that apply to a symbol of this kind. */
export const factsThatApply = (kind) => (kind === 'stock' ? FACT_NAMES : FUND_FACTS);

/** Why a result is short: the distinct reasons of its missing facts that apply, sorted. */
export function shortOf(result) {
  const reasons = new Set();
  for (const n of factsThatApply(result.kind)) if (!result.facts[n].ok) reasons.add(result.facts[n].reason);
  return [...reasons].sort();
}

/** The stored document for one symbol's night (frozen as computed: created once, never written again). */
export function factsDocOf({ session, result, computedAt, reconstruction }) {
  const short = shortOf(result);
  return {
    schemaVersion: SCHEMA_VERSION,
    session,
    symbol: result.symbol,
    kind: result.kind,
    list: listRecord(),
    windows: FACT_WINDOWS,
    cutoffs: { atrPeriod: ATR_PERIOD, unusualLineRank: UNUSUAL_LINE_RANK, overnightWorst: OVERNIGHT_WORST, liquidityTiers: LIQUIDITY_TIERS },
    computedAt,
    reconstruction: reconstruction === true,
    complete: short.length === 0,
    short,
    facts: result.facts,
  };
}

/**
 * The night's facts count (pure): per kind, how many have every fact that applies, how many are short, and per
 * reason how many are short for it (a symbol short for two reasons is counted under each).
 */
export function factsCountOf(results) {
  const tally = (kind) => {
    const of = results.filter((r) => (kind === 'stock' ? r.kind === 'stock' : r.kind !== 'stock'));
    const byReason = {};
    let complete = 0;
    for (const r of of) {
      const short = shortOf(r);
      if (short.length === 0) complete += 1;
      for (const reason of short) byReason[reason] = (byReason[reason] ?? 0) + 1;
    }
    return { size: of.length, complete, short: of.length - complete, byReason };
  };
  return { stocks: tally('stock'), funds: tally('fund') };
}
