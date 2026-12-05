// scripts/experiments/base-cards-v0-2-candidates/counting.mjs
//
// Two v0.2 candidates for the base cards, tested on an earlier stretch — WHAT IS COUNTED AND THE EIGHT READINGS
// (prompt §5), committed before the first request. PURE: trade items in, counts out.
//
// AN ITEM is { plan, trade, extra }: the plan (trades.mjs plansOf), the baseline trade as the replay's follower walked it
// (follow.mjs followTrade, called unchanged), and extra = { facts, sma20, fundReturn, spyReturn, hasFund,
// entry: { F, A }, hold: { cls, session } }. Every item is a baseline trade: a candidate's trades are the items its
// test passes, and the trades it skipped are the rest, each followed on paper by the same walk (prompt §2).
//
// THE MEASURES (prompt §5), on FINISHED trades only (still-running and not-graded trades are counted apart):
//   percent return          exit ÷ fill − 1, raw prices (the follower's exit: the stop's 10:00 sale, else the due close)
//   against the sector fund the trade's percent return minus its sector fund's over the same two moments (the replay's
//                           follow.mjs benchmarkReturn, unchanged). THE HEADLINE. A trade with no fund return (no
//                           fund, a missing price or a split) is counted apart.
//   per dollar at risk      the follower's r = (exit − fill) ÷ (fill − S); share that gained (r > 0) and the range
//   stopped trades          count; the median of the realized loss ÷ the planned risk, (fill − exit) ÷ (fill − S) = −r
//                           (positive for a loss); the share that LOST MORE THAN 1.5 TIMES THE PLANNED RISK, decided exactly:
//                           (fill − exit) > 1.5 × (fill − S), on the exact S (cards.mjs levelsOf), strict
// Averages carry the replay's seeded resample range (tally.mjs resampleRange, unchanged). Any average over fewer than
// 20 values prints "too few to tell" (tally.mjs averageCell). UNITS: a percent return or a gap against the fund is a
// FRACTION here (0.01 = one percentage point); the report prints points. 0.25 points is 0.0025.
//
// ONE TRADE PER STOCK (prompt §5): the replay's rule (trades.mjs onePerStock, unchanged) applied to EACH RUN'S OWN
// trades: a trade a candidate skipped never held the stock, so a later trade the baseline's rule blocked can be the
// candidate's. Under the rule, the "skipped" column is the baseline's one-per-stock trades that the candidate's test
// fails (what the rule-limited baseline traded and the candidate would not have). So under the rule a candidate's kept
// and skipped trades are NOT a partition of the baseline's (a kept trade can be one the baseline's rule blocked), and the
// trades table's "skipped" cell is the skipped set's own count, never a difference (reviews V2R-1, V2F-7).
//
// THE EIGHT READINGS (prompt §5), per group, each "true", "not true" or "too few to tell". A gap is rounded to 9
// decimals before it meets its line (the replay's review R-4: a gap exactly on the line must not read a hair off it).
//   1  baseline's average against the fund is BELOW zero                          too few: under 20 baseline values
//   2  F's kept trades' average against the fund minus baseline's ≥ 0.25 points   too few: under 20 kept values
//   3  F's kept trades' average minus F's skipped trades' ≥ 0.25 points           too few: under 20 on either side
//   4  among stopped trades, baseline's share beyond 1.5× minus F's ≥ 10 points    too few: under 20 stopped either side
//      (decided in whole numbers: 10·(b·nF − f·nB) ≥ nB·nF)
//   5  as 2, for A          6  as 3, for A
//   7  each candidate keeps at least half of baseline's finished trades (2·kept ≥ baseline), with F's and A's parts
//                                                                                 too few: under 20 baseline trades
//   8  readings 2 and 5 keep their sign under one trade per stock: the sign of (kept − baseline) on the averages
//      against the fund is the same with every trade and under the rule, with F's and A's parts; a gap of exactly 0
//      (after rounding) is a sign of its own: 0 and 0 keep their sign, 0 and +0.5 points do not (review V2F-6)
//                                                                                 too few: under 20 on any side
// A combined reading (7, 8) is true when both parts are, not true when either is not, else too few to tell.
// SUPPORTED (prompt §5, "How to read them", built to the letter: "its 'helps' and 'skips the right trades' readings are
// both true AND READING 7 IS TRUE"), per candidate per group: its helps and skips readings true and reading 7's COMBINED
// verdict true (both candidates keep half). NOT SUPPORTED when any of the three is not true. Otherwise too few to tell.
// Beside it, frozen with it and printed only in the exact values, supportedOwnCost reads the candidate's own part of
// reading 7 instead (review V2F-1); the report raises it as a founder question only if the two differ in a group.

import { toDecimal, subtractDecimal, multiplyDecimal, compareDecimal } from '../../../api/_utils/setupEvaluator/evidenceValues.js';
import { levelsOf } from '../base-cards-first-measurement/cards.mjs';
import { mean, median, averageCell, resultOf, TOO_FEW, GAP_DECIMALS, ATR_BANDS } from '../base-cards-ten-session-replay/tally.mjs';
import { onePerStock } from '../base-cards-ten-session-replay/trades.mjs';
import { HOLD_CLASSES } from './calendar.mjs';

export const LINES = Object.freeze({ helps: 0.0025, skips: 0.0025, tame: 0.10, beyondPlan: 1.5 });
/** The three groups, in the prompt's reading order. There are no real book-nights on this stretch. */
export const GROUPS = Object.freeze([
  Object.freeze({ id: 'cash', label: 'Diversifier, all-cash start', card: true }),
  Object.freeze({ id: 'trend', label: 'Trend Follower', card: true }),
  Object.freeze({ id: 'field', label: 'The field', card: false }),
]);
export const SET_IDS = Object.freeze(['baseline', 'F', 'A', 'FA', 'skippedF', 'skippedA', 'skippedFA']);

const TRUE = 'true';
const NOT_TRUE = 'not true';
const TOO_FEW_TO_TELL = 'too few to tell';
const rounded = (g) => Number(g.toFixed(GAP_DECIMALS));
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const finished = (x) => x.trade.status === 'finished';
const count = (arr, pred) => arr.filter(pred).length;

export const pctReturnOf = (trade) => trade.exit.price / trade.fill - 1;
/** The trade's percent return minus its sector fund's over the same moments; null without a fund return. */
export const vsFundOf = (x) => (isNum(x.extra?.fundReturn) ? pctReturnOf(x.trade) - x.extra.fundReturn : null);

/** A stopped trade that lost more than `k` times its planned risk, exactly: (fill − exit) > k × (fill − S). */
export function lostBeyondPlan(x, k = LINES.beyondPlan) {
  const t = x.trade;
  if (t.status !== 'finished' || t.exit.kind !== 'stop') return false;
  const lv = levelsOf(x.extra.facts);
  if (lv.status !== 'measurable') throw new Error('lostBeyondPlan: the levels are not measurable');
  const planned = subtractDecimal(toDecimal(t.fill), lv.exact.s);
  const lost = subtractDecimal(toDecimal(t.fill), toDecimal(t.exit.price));
  return compareDecimal(lost, multiplyDecimal(toDecimal(k), planned)) > 0;
}

/** Every §5 measure on one set of items. */
export function measuresOf(items) {
  const fin = items.filter(finished);
  const ng = items.filter((x) => x.trade.status === 'not_graded');
  const pct = fin.map((x) => pctReturnOf(x.trade));
  const vs = fin.map(vsFundOf).filter(isNum);
  const stopped = fin.filter((x) => x.trade.exit.kind === 'stop');
  const beyond = count(stopped, (x) => lostBeyondPlan(x));
  return {
    followed: items.length, finished: fin.length,
    running: count(items, (x) => x.trade.status === 'running'),
    notGraded: ng.length,
    notGradedWhy: ng.reduce((o, x) => { o[x.trade.why] = (o[x.trade.why] || 0) + 1; return o; }, {}),
    exitOpenUsed: count(fin, (x) => x.trade.exit.moment === 'official_open'),
    byStop: stopped.length, atDeadline: count(fin, (x) => x.trade.exit.kind === 'deadline'),
    pct: { n: pct.length, median: median(pct), average: averageCell(pct, { withRange: true }) },
    vsFund: { n: vs.length, missing: fin.length - vs.length, median: median(vs), average: averageCell(vs, { withRange: true }) },
    perRisk: resultOf(fin.map((x) => x.trade.r)),
    stopped: { n: stopped.length, medianR: median(stopped.map((x) => x.trade.r)), medianLoss: median(stopped.map((x) => -x.trade.r)), beyond, share: stopped.length ? beyond / stopped.length : null },
  };
}

/** The runs' trade sets over one group's baseline items. */
export function setsOf(items) {
  return {
    baseline: items,
    F: items.filter((x) => x.extra.entry.F),
    A: items.filter((x) => x.extra.entry.A),
    FA: items.filter((x) => x.extra.entry.F && x.extra.entry.A),
    skippedF: items.filter((x) => !x.extra.entry.F),
    skippedA: items.filter((x) => !x.extra.entry.A),
    skippedFA: items.filter((x) => !(x.extra.entry.F && x.extra.entry.A)),
  };
}

/** The same sets under one trade per stock (see the header). */
export function onePerStockSetsOf(items) {
  const s = setsOf(items);
  const base = onePerStock(s.baseline);
  return {
    baseline: base,
    F: onePerStock(s.F), A: onePerStock(s.A), FA: onePerStock(s.FA),
    skippedF: base.filter((x) => !x.extra.entry.F), skippedA: base.filter((x) => !x.extra.entry.A),
    skippedFA: base.filter((x) => !(x.extra.entry.F && x.extra.entry.A)),
  };
}

const measuresOfSets = (sets) => Object.fromEntries(SET_IDS.map((k) => [k, measuresOf(sets[k])]));

/** Baseline only: the stop's distance in signal-day average ranges (the replay's A3 bands), per dollar at risk and against the fund. */
export function bandsOf(items) {
  const fin = items.filter(finished);
  const known = fin.filter((x) => typeof x.trade.stopDistanceBand === 'string');
  const out = { finished: fin.length, unknown: fin.length - known.length, bands: {} };
  for (const b of ATR_BANDS) {
    const inBand = known.filter((x) => x.trade.stopDistanceBand === b.id);
    const vs = inBand.map(vsFundOf).filter(isNum);
    out.bands[b.id] = { perRisk: resultOf(inBand.map((x) => x.trade.r)), vsFund: { n: vs.length, median: median(vs), average: averageCell(vs) } };
  }
  return out;
}

/** Baseline only: results inside the hold against the rest (prompt §5), by the frozen classes (calendar.mjs). */
export function holdSplitOf(items) {
  const fin = items.filter(finished);
  const out = { finished: fin.length, classes: {}, insideSessions: {} };
  for (const c of HOLD_CLASSES) {
    const set = fin.filter((x) => x.extra.hold?.cls === c);
    const vs = set.map(vsFundOf).filter(isNum);
    out.classes[c] = { n: set.length, gained: count(set, (x) => x.trade.r > 0), vsFund: { n: vs.length, median: median(vs), average: averageCell(vs) } };
  }
  out.noClass = count(fin, (x) => !HOLD_CLASSES.includes(x.extra.hold?.cls));
  for (const x of fin.filter((y) => y.extra.hold?.cls === 'inside')) out.insideSessions[x.extra.hold.session] = (out.insideSessions[x.extra.hold.session] || 0) + 1;
  return out;
}

// ── The readings ─────────────────────────────────────────────────────────────────────────────────────────────────────

const tooFew = (detail) => ({ verdict: TOO_FEW_TO_TELL, ...detail });
const said = (ok, detail) => ({ verdict: ok ? TRUE : NOT_TRUE, ...detail });
const vsOf = (set) => set.filter(finished).map(vsFundOf).filter(isNum);

/** kept's average against the fund minus base's, with the counts; null when either side has under 20 values. */
function gapOf(kept, base) {
  const k = vsOf(kept);
  const b = vsOf(base);
  if (k.length < TOO_FEW || b.length < TOO_FEW) return { ok: false, nKept: k.length, nBase: b.length };
  const mk = mean(k);
  const mb = mean(b);
  return { ok: true, nKept: k.length, nBase: b.length, kept: mk, base: mb, gap: mk - mb };
}

function gapReading(kept, base, line) {
  const g = gapOf(kept, base);
  if (!g.ok) return tooFew({ nKept: g.nKept, nBase: g.nBase });
  return said(rounded(g.gap) >= line, { nKept: g.nKept, nBase: g.nBase, kept: g.kept, base: g.base, gap: g.gap });
}

function tameReading(baseline, kept) {
  const sb = baseline.filter(finished).filter((x) => x.trade.exit.kind === 'stop');
  const sk = kept.filter(finished).filter((x) => x.trade.exit.kind === 'stop');
  if (sb.length < TOO_FEW || sk.length < TOO_FEW) return tooFew({ nBase: sb.length, nKept: sk.length });
  const b = count(sb, (x) => lostBeyondPlan(x));
  const k = count(sk, (x) => lostBeyondPlan(x));
  // b/nB − k/nK ≥ 0.10  ⟺  10·(b·nK − k·nB) ≥ nB·nK (whole numbers; no float at the line; 10 = 1 ÷ LINES.tame)
  const ok = Math.round(1 / LINES.tame) * (b * sk.length - k * sb.length) >= sb.length * sk.length;
  return said(ok, { nBase: sb.length, nKept: sk.length, beyondBase: b, beyondKept: k, shareBase: b / sb.length, shareKept: k / sk.length });
}

function costPart(baseline, kept) {
  const nb = baseline.filter(finished).length;
  const nk = kept.filter(finished).length;
  if (nb < TOO_FEW) return tooFew({ nBase: nb, nKept: nk });
  return said(2 * nk >= nb, { nBase: nb, nKept: nk, share: nk / nb });
}

function signPart(kept, base, keptOps, baseOps) {
  const all = gapOf(kept, base);
  const ops = gapOf(keptOps, baseOps);
  if (!all.ok || !ops.ok) return tooFew({ all: { nKept: all.nKept, nBase: all.nBase }, onePerStock: { nKept: ops.nKept, nBase: ops.nBase } });
  return said(Math.sign(rounded(all.gap)) === Math.sign(rounded(ops.gap)), { gapAll: all.gap, gapOnePerStock: ops.gap, all: { nKept: all.nKept, nBase: all.nBase }, onePerStock: { nKept: ops.nKept, nBase: ops.nBase } });
}

/** Two parts → one verdict: true when both are, not true when either is not, else too few to tell. */
export function combined(parts) {
  const v = parts.map((p) => p.verdict);
  if (v.every((x) => x === TRUE)) return TRUE;
  if (v.some((x) => x === NOT_TRUE)) return NOT_TRUE;
  return TOO_FEW_TO_TELL;
}

/** Supported / not supported / too few to tell, from a candidate's helps, skips and cost verdicts. */
export function supportOf(helps, skips, cost) {
  const v = [helps.verdict, skips.verdict, cost.verdict];
  if (v.every((x) => x === TRUE)) return 'supported';
  if (v.some((x) => x === NOT_TRUE)) return 'not supported';
  return TOO_FEW_TO_TELL;
}

/** The eight readings and the support verdicts for one group's items. */
export function readingsOf(items) {
  const s = setsOf(items);
  const o = onePerStockSetsOf(items);
  const out = {};
  const b = vsOf(s.baseline);
  out[1] = b.length < TOO_FEW ? tooFew({ n: b.length }) : said(rounded(mean(b)) < 0, { n: b.length, mean: mean(b) });
  out[2] = gapReading(s.F, s.baseline, LINES.helps);
  out[3] = gapReading(s.F, s.skippedF, LINES.skips);
  out[4] = tameReading(s.baseline, s.F);
  out[5] = gapReading(s.A, s.baseline, LINES.helps);
  out[6] = gapReading(s.A, s.skippedA, LINES.skips);
  const costF = costPart(s.baseline, s.F);
  const costA = costPart(s.baseline, s.A);
  out[7] = { verdict: combined([costF, costA]), F: costF, A: costA };
  const signF = signPart(s.F, s.baseline, o.F, o.baseline);
  const signA = signPart(s.A, s.baseline, o.A, o.baseline);
  out[8] = { verdict: combined([signF, signA]), F: signF, A: signA };
  const supported = { F: supportOf(out[2], out[3], out[7]), A: supportOf(out[5], out[6], out[7]) };
  const supportedOwnCost = { F: supportOf(out[2], out[3], costF), A: supportOf(out[5], out[6], costA) };
  return { readings: out, supported, supportedOwnCost };
}

/** Every count for one group (prompt §5): the sets' measures, under one trade per stock too, the bands, the hold split, the readings. */
export function groupCountsOf(items) {
  const { readings, supported, supportedOwnCost } = readingsOf(items);
  return {
    runs: measuresOfSets(setsOf(items)),
    onePerStock: measuresOfSets(onePerStockSetsOf(items)),
    bands: bandsOf(items),
    hold: holdSplitOf(items),
    readings, supported, supportedOwnCost,
  };
}
