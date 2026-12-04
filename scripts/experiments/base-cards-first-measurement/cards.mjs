// scripts/experiments/base-cards-first-measurement/cards.mjs
//
// The two base cards, first measurement (experiment prompt of 3 Dec 2026) — THE DEFINITIONS (prompt §3 to §5), as
// built. PURE: no clock, no file, no network, no Firestore. Every setting is the card's as written
// (docs/design/20261203_PULLBACK_AND_RESUME_BASE_CARDS_V0_1.md); none is tuned here.
//
// REUSE, NEVER REIMPLEMENT (prompt rule 3):
//   the setup verdict    the stored record's `entry`, or evaluateTfEntry on raw bars (setup-frequency/storeReplay.mjs)
//   the exact arithmetic toDecimal / addDecimal / subtractDecimal / multiplyDecimal / compareDecimal / toNumber
//                        (api/_utils/setupEvaluator/evidenceValues.js) — the evaluator's own numerical policy, so a plan
//                        sitting exactly at 1 to 1 is compared exactly (the cards' $100.80 example)
//   relative strength    computeRS and computeRSTrend (api/_utils/indexIntelligence.js:185, :208), called as
//                        api/cron/compute-index-intelligence.js:904–906 and :937 call them
//   correlation          computeReturnsSeries and pearson (api/_utils/correlationMath.js:114, :134), on an inner join
//                        of the two close series on date, as the Correlation Lab joins (api/research/correlationAssembly.js:69)
//
// NOTHING HERE READS A PRICE DATED AFTER THE NIGHT: every reading takes series the caller has already cut at the night
// (stage1.mjs cutAt). The first-window check (planAt) takes its price as an argument.

import { toDecimal, addDecimal, subtractDecimal, multiplyDecimal, compareDecimal, toNumber } from '../../../api/_utils/setupEvaluator/evidenceValues.js';
import { computeRS, computeRSTrend } from '../../../api/_utils/indexIntelligence.js';
import { computeReturnsSeries, pearson } from '../../../api/_utils/correlationMath.js';

// ---- The card's settings (section 1 to 3), as written -----------------------------------------------------------------

export const LEVELS_CITATION = 'Pullback and Resume · levels v0.1 · provisional';
export const CARD_IDS = Object.freeze({ trend: 'trend-follower/pullback-resume/v0.1', diversifier: 'diversifier/pullback-resume/v0.1' });
/** Stop S = L − 0.25 × A (card §1, "Levels"). */
export const STOP_ATR_BUFFER = 0.25;
/** The watchlist holds up to five names (card §2, "Selection"; Release 1 scope). */
export const WATCHLIST_SIZE = 5;
/** The 20-session change in the stock / benchmark price ratio (card §2, both comparisons; §3 sector leadership). */
export const RS_PERIOD = 20;
/** The app's 10-session stock / SPY relative-strength trend (card §2, "Renewed strength"). */
export const RS_TREND_LOOKBACK = 10;
/** 60 matched daily return observations through the cutoff (card §3, "Overlap with holdings"). */
export const CORRELATION_RETURNS = 60;
/** Pass when the weighted positive overlap is 0.75 or higher (card §3). */
export const OVERLAP_CUTOFF = 0.75;

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const isPrice = (v) => isNum(v) && v > 0;
const D = (x) => toDecimal(x);

// ---- §3.1 The setup (both cards) --------------------------------------------------------------------------------------

/**
 * What one setup record says about the pullback, from its `entry` (the evaluator's output, stored or rebuilt).
 * `valid_pullback` needs verdict valid AND pullback_resume among the satisfied patterns (card §1, "Observation"):
 * checking only the primary `pattern` would miss a day where both patterns qualify. A record that is unknown or refused
 * is an EVIDENCE GAP, by kind; a missing record is a gap too (the caller passes null). A valid breakout alone, and any
 * invalid verdict, is a plain "no pullback" — not a gap.
 * @returns {{ kind: 'valid_pullback'|'gap'|'no_pullback', why: string|null }}
 */
export function setupOf(entry, { expectedSession = null } = {}) {
  if (!entry || typeof entry !== 'object') return { kind: 'gap', why: 'missing_record' };
  if (entry.refusal) return { kind: 'gap', why: `refused:${entry.refusal.reason ?? 'unknown'}` };
  if (expectedSession && entry.asOf && entry.asOf !== expectedSession) return { kind: 'gap', why: 'stale_record' };
  if (entry.verdict === 'unknown') return { kind: 'gap', why: `unknown:${entry.reason ?? 'missing_fact'}` };
  if (entry.verdict === 'valid') {
    const ps = Array.isArray(entry.patternsSatisfied) ? entry.patternsSatisfied : [];
    return ps.includes('pullback_resume') ? { kind: 'valid_pullback', why: null } : { kind: 'no_pullback', why: 'valid_breakout_only' };
  }
  if (entry.verdict === 'invalid') return { kind: 'no_pullback', why: `invalid:${entry.reason ?? 'unknown'}` };
  return { kind: 'gap', why: `unknown:verdict_${String(entry.verdict)}` };
}

/** C, L, A and H from a record's own raw facts (card §1, "Levels"): L is the lowest of ALL THREE dated pullback lows. */
export function factsOf(entry) {
  const f = entry?.factsUsed || {};
  const lows = Array.isArray(entry?.evidence?.pullbackLows) ? entry.evidence.pullbackLows : null;
  const lowValues = lows ? lows.map((p) => (p && isNum(p.low) ? p.low : null)) : null;
  const L = lowValues && lowValues.length === 3 && lowValues.every(isPrice) ? Math.min(...lowValues) : null;
  return {
    C: isNum(f.C?.value) ? f.C.value : null,
    L,
    A: isNum(f.ATR?.value) ? f.ATR.value : null,
    H: isNum(f.swingHigh?.value) ? f.swingHigh.value : null,
    lows: lowValues,
  };
}

/**
 * The levels (card §1; prompt §3.1), compared exactly before any rounding.
 *   unavailable          an input missing or unusable, or A ≤ 0, or S ≤ 0, or S ≥ C
 *   prior_high_reached   sound inputs with H ≤ C: no ratio
 *   measurable           S < C < T
 * S and T are returned as the correctly rounded doubles of their exact values; every comparison is on the exact ones.
 */
export function levelsOf({ C, L, A, H }) {
  if (!isPrice(C) || !isPrice(L) || !isNum(A) || !isPrice(H)) return { status: 'unavailable', why: 'input_missing' };
  if (A <= 0) return { status: 'unavailable', why: 'atr_not_positive' };
  const s = subtractDecimal(D(L), multiplyDecimal(D(STOP_ATR_BUFFER), D(A)));
  if (compareDecimal(s, D(0)) <= 0) return { status: 'unavailable', why: 'stop_not_positive' };
  if (compareDecimal(s, D(C)) >= 0) return { status: 'unavailable', why: 'stop_at_or_above_close' };
  const S = toNumber(s);
  if (compareDecimal(D(H), D(C)) <= 0) return { status: 'prior_high_reached', S, T: H, C };
  return { status: 'measurable', S, T: H, C, exact: { s } };
}

/**
 * The plan at a price P (prompt §3.1): qualifies when S < P < T and reward ≥ risk, equality qualifying. The comparison
 * reward ≥ risk is (T − P) ≥ (P − S), in exact decimal. Returns the class and the ratio (a double, for display only).
 *   qualifies | under_1_to_1 | at_or_below_stop | at_or_above_target
 */
export function planAt(levels, P) {
  if (!levels || levels.status !== 'measurable') throw new Error('planAt: the levels are not measurable');
  if (!isPrice(P)) throw new Error('planAt: P is not a price');
  const s = levels.exact.s;
  const t = D(levels.T);
  const p = D(P);
  if (compareDecimal(p, s) <= 0) return { cls: 'at_or_below_stop', ratio: null };
  if (compareDecimal(p, t) >= 0) return { cls: 'at_or_above_target', ratio: null };
  const reward = subtractDecimal(t, p);
  const risk = subtractDecimal(p, s);
  const ratio = toNumber(reward) / toNumber(risk);
  return { cls: compareDecimal(reward, risk) >= 0 ? 'qualifies' : 'under_1_to_1', ratio };
}

/** The stop's distance (C − S) ÷ C, a share (prompt §6). Display only. */
export function stopDistanceOf(levels) {
  return levels && levels.status === 'measurable' ? (levels.C - levels.S) / levels.C : null;
}

// ---- Series helpers ----------------------------------------------------------------------------------------------------

/**
 * Two date → close maps joined on date, newest first, ending at `night`. Both must hold a bar dated the night itself:
 * a series whose last bar is before the night is not a reading for that night.
 * @returns {{ a: number[], b: number[], dates: string[] } | null}
 */
export function alignedNewestFirst(mapA, mapB, night) {
  if (!mapA || !mapB || !mapA.has(night) || !mapB.has(night)) return null;
  const dates = [...mapA.keys()].filter((d) => d <= night && mapB.has(d)).sort().reverse();
  return { a: dates.map((d) => mapA.get(d)), b: dates.map((d) => mapB.get(d)), dates };
}

// ---- §3.2 The Trend Follower's readings --------------------------------------------------------------------------------

/**
 * The three readings for one stock on one night (card §2; prompt §3.2), each `{ value, known, why }`. The closes are
 * the job's basis (mapDailyRows `close`, adjusted-preferred: compute-index-intelligence.js:150–175), joined on date.
 *   market   computeRS(stock, SPY, 20).change, percent; gate > 0
 *   sector   computeRS(stock, sector fund, 20).change, percent; gate > 0
 *   trend    computeRSTrend(stock, SPY, 10).trend; gate 'rising'
 * computeRSTrend answers 'flat' when it has too little data; that is UNKNOWN here, never a failed gate, so the length is
 * checked before it is called (card §2: "Count missing history separately").
 */
export function trendReadings({ stock, spy, fund, night }) {
  const out = {};
  const m = alignedNewestFirst(stock, spy, night);
  if (!m) out.market = { value: null, known: false, why: 'no_bar_on_the_night' };
  else {
    const rs = computeRS(m.a, m.b, RS_PERIOD);
    out.market = rs && isNum(rs.change) ? { value: rs.change, known: true, why: null } : { value: null, known: false, why: 'short_history' };
  }
  out.sector = sectorReading({ stock, fund, night });
  if (!m) out.trend = { value: null, known: false, why: 'no_bar_on_the_night' };
  else if (m.a.length < RS_TREND_LOOKBACK) out.trend = { value: null, known: false, why: 'short_history' };
  else {
    const t = computeRSTrend(m.a, m.b, RS_TREND_LOOKBACK);
    out.trend = { value: t.trend, slope: t.slope, known: true, why: null };
  }
  return out;
}

/** The 20-session stock / sector-fund change (both cards). `fund` null: the stock has no sector on today's map. */
export function sectorReading({ stock, fund, night }) {
  if (!fund) return { value: null, known: false, why: 'no_sector' };
  const s = alignedNewestFirst(stock, fund, night);
  if (!s) return { value: null, known: false, why: 'no_bar_on_the_night' };
  const rs = computeRS(s.a, s.b, RS_PERIOD);
  return rs && isNum(rs.change) ? { value: rs.change, known: true, why: null } : { value: null, known: false, why: 'short_history' };
}

/** The Trend Follower's gates, in the card's order. */
export const TREND_GATES = Object.freeze([
  { id: 'market', label: 'stock/SPY 20-session change > 0', passes: (r) => r.value > 0 },
  { id: 'sector', label: 'stock/sector-fund 20-session change > 0', passes: (r) => r.value > 0 },
  { id: 'trend', label: 'stock/SPY 10-session trend "rising"', passes: (r) => r.value === 'rising' },
]);

/** Ranking (card §2): market change descending, then sector change descending, then symbol A to Z. */
export function rankTrend(a, b) {
  if (a.readings.market.value !== b.readings.market.value) return b.readings.market.value - a.readings.market.value;
  if (a.readings.sector.value !== b.readings.sector.value) return b.readings.sector.value - a.readings.sector.value;
  return a.symbol < b.symbol ? -1 : a.symbol > b.symbol ? 1 : 0;
}

// ---- §3.3 The Diversifier's readings -----------------------------------------------------------------------------------

/**
 * The 60-session return correlation of two close maps through the night (card §3): an inner join on date, the
 * trailing 61 matched closes, computeReturnsSeries 'pct' (oldest first, as correlationMath.js requires) and pearson.
 * Thin (fewer than 61 matched closes, or a degenerate series): null.
 */
export function correlation60(mapA, mapB, night) {
  const j = alignedNewestFirst(mapA, mapB, night);
  if (!j || j.a.length < CORRELATION_RETURNS + 1) return null;
  const a = j.a.slice(0, CORRELATION_RETURNS + 1).reverse();
  const b = j.b.slice(0, CORRELATION_RETURNS + 1).reverse();
  const ra = computeReturnsSeries(a, 'pct');
  const rb = computeReturnsSeries(b, 'pct');
  if (!ra || !rb) return null;
  const r = pearson(ra, rb);
  return isNum(r) ? r : null;
}

/**
 * The book's fit for one candidate (card §3; prompt §3.3). `book` is null (holdings unknown) or
 * `{ cash: true }` (a verified all-cash book) or `{ holdings: [{ key, symbol, sector, weight, closes }] }` with weights
 * that are each holding's share of invested equity (cash excluded) at the night's close.
 *   exposure   the summed weight of holdings in the candidate's sector
 *   overlap    Σ weight × max(0, corr), the same instrument counting +1; each pair kept
 * "book fit unknown": holdings unknown, a holding with no sector, the candidate with no sector, or any pair's return
 * history thin. A verified all-cash book is the one exception to the pair-history rule.
 */
export function bookFit({ book, symbol, sector, closes, night }) {
  if (!book) return { known: false, why: 'holdings_unknown' };
  if (book.cash === true) return { known: true, exposure: 0, overlap: null, pairs: [], noHoldings: true };
  const holdings = Array.isArray(book.holdings) ? book.holdings : null;
  if (!holdings || holdings.length === 0) return { known: false, why: 'holdings_unknown' };
  if (!sector) return { known: false, why: 'candidate_no_sector' };
  if (holdings.some((h) => !h.sector)) return { known: false, why: 'holding_no_sector' };
  let exposure = 0;
  let overlap = 0;
  const pairs = [];
  for (const h of holdings) {
    if (!isNum(h.weight) || h.weight < 0) return { known: false, why: 'holding_weight_unknown' };
    if (h.sector === sector) exposure += h.weight;
    const corr = h.symbol === symbol ? 1 : correlation60(closes, h.closes, night);
    if (corr === null) return { known: false, why: 'thin_return_series', pairs };
    const contribution = h.weight * Math.max(corr, 0);
    overlap += contribution;
    pairs.push({ holding: h.key, corr, weight: h.weight, contribution });
  }
  return { known: true, exposure, overlap, pairs, noHoldings: false };
}

/** The Diversifier's gates, in the card's order. Sector exposure ranks; it is not a gate (card §3: no sector cap). */
export const DIVERSIFIER_GATES = Object.freeze([
  { id: 'sector', label: 'stock/sector-fund 20-session change > 0', passes: (r) => r.value > 0 },
  { id: 'overlap', label: 'weighted positive overlap below 0.75', passes: (r) => r.value === null || r.value < OVERLAP_CUTOFF },
]);

/** Ranking (card §3): lower exposure, then lower overlap, then higher sector leadership, then symbol. */
export function rankDiversifier(a, b) {
  const ea = a.fit.exposure; const eb = b.fit.exposure;
  if (ea !== eb) return ea - eb;
  const oa = a.fit.overlap ?? 0; const ob = b.fit.overlap ?? 0;
  if (oa !== ob) return oa - ob;
  if (a.readings.sector.value !== b.readings.sector.value) return b.readings.sector.value - a.readings.sector.value;
  return a.symbol < b.symbol ? -1 : a.symbol > b.symbol ? 1 : 0;
}

// ---- §4 The watchlists -------------------------------------------------------------------------------------------------

/**
 * Walk one card's gates over the night's valid pullbacks (prompt §4, §6 "Each gate"). Each candidate carries
 * `readings` keyed by gate id, each `{ value, known }`. Returns per candidate its outcome:
 *   pass | fail:<gate> (the first known failing gate, in order) | unknown:<gate> (the first unknown gate met in order)
 * and per gate the "alone" tallies: known fails, unknown, regardless of the other gates; and per candidate whether
 * every one of the card's readings is known ("usable identity readings", prompt §6).
 */
export function walkGates(candidates, gates) {
  const alone = Object.fromEntries(gates.map((g) => [g.id, { fails: 0, unknown: 0 }]));
  const outcomes = candidates.map((c) => {
    for (const g of gates) {
      const r = c.readings[g.id];
      if (!r || !r.known) alone[g.id].unknown += 1;
      else if (!g.passes(r)) alone[g.id].fails += 1;
    }
    for (const g of gates) {
      const r = c.readings[g.id];
      if (!r || !r.known) return `unknown:${g.id}`;
      if (!g.passes(r)) return `fail:${g.id}`;
    }
    return 'pass';
  });
  const usable = candidates.map((c) => gates.every((g) => c.readings[g.id]?.known === true));
  return { outcomes, alone, usable };
}

/** The watchlist: the passing names ranked by the card's rule, the first five. The reward floor is NOT applied. */
export function watchlistOf(candidates, outcomes, compare) {
  return candidates.filter((_, i) => outcomes[i] === 'pass').sort(compare).slice(0, WATCHLIST_SIZE);
}
