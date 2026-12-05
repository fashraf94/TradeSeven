// scripts/experiments/base-cards-v0-2-candidates/entry.mjs
//
// Two v0.2 candidates for the base cards, tested on an earlier stretch — THE THREE ENTRY TESTS (prompt §2), FROZEN.
// PURE. Committed before any request; nothing here changes after it (prompt §9).
//
//   Baseline, v0.1   the card as written: S < P < T and reward ≥ risk at the signal close AND again at 10:00, equality
//                    qualifying. This is the replay's own test, called unchanged (trades.mjs entryClassOf on the first
//                    measurement's stage 2 check, which applies cards.mjs planAt at P = C and at P = the 10:00 price).
//   Candidate F      baseline AND  P − S ≥ 0.5 × ATR14. P is the 10:00 price, S the frozen stop (its EXACT decimal,
//                    cards.mjs levelsOf exact.s), ATR14 the signal day's (the record's factsUsed.ATR, stage 1's fact A:
//                    the 14 true ranges of bars 0..13, thresholds.js). EQUALITY PASSES. The stop stays where the card
//                    placed it.
//   Candidate A      baseline AND  P > SMA20. SMA20 is the signal day's 20-session average (the record's
//                    factsUsed.SMA_fast). EQUALITY FAILS.
//
// Every comparison is exact decimal (setupEvaluator/evidenceValues.js), as cards.mjs compares. A candidate's test runs
// only on a baseline trade, so its trades are a subset of the baseline's with the same fill: a trade a candidate skips
// is the baseline's own trade, followed once, and its paper result is the baseline's (prompt §2).
//
// F's test is the complement of the replay's closest stop-distance band (follow.mjs stopDistanceBandOf 'under_0_5',
// (fill − S) < 0.5 × A on the same exact S and the same fill): the run checks that F skips exactly the baseline trades
// in that band, trade for trade.

import { toDecimal, subtractDecimal, multiplyDecimal, compareDecimal } from '../../../api/_utils/setupEvaluator/evidenceValues.js';
import { levelsOf } from '../base-cards-first-measurement/cards.mjs';
import { entryClassOf } from '../base-cards-ten-session-replay/trades.mjs';

/** Candidate F's floor, in signal-day average ranges. */
export const STOP_FLOOR_ATR = 0.5;
/** The three runs, in the report's order, and the side table (F and A together; it carries no reading). */
export const RUNS = Object.freeze([
  Object.freeze({ id: 'baseline', label: 'Baseline, v0.1' }),
  Object.freeze({ id: 'F', label: 'Candidate F, the stop floor' }),
  Object.freeze({ id: 'A', label: 'Candidate A, the average check' }),
]);
export const SIDE = Object.freeze({ id: 'FA', label: 'F and A together (side table, no reading)' });

const D = (x) => toDecimal(x);
const isPrice = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;

/** Candidate F's test: P − S ≥ 0.5 × A, exactly. Equality passes. */
export function stopFloorPasses({ P, exactS, A }) {
  if (!isPrice(P) || !isPrice(A) || !exactS) throw new Error('stopFloorPasses: P, S and a positive ATR are needed');
  return compareDecimal(subtractDecimal(D(P), exactS), multiplyDecimal(D(STOP_FLOOR_ATR), D(A))) >= 0;
}

/** Candidate A's test: P > SMA20, exactly. Equality fails. */
export function aboveAveragePasses({ P, sma20 }) {
  if (!isPrice(P) || !isPrice(sma20)) throw new Error('aboveAveragePasses: P and a positive SMA20 are needed');
  return compareDecimal(D(P), D(sma20)) > 0;
}

/**
 * The three entry tests on one plan (stage 2's check of the name, stage 1's facts, the signal day's SMA_fast).
 * Returns { cls, baseline, F, A, P } where cls is the replay's entryClassOf. A plan that is not a baseline trade is
 * no trade under any run. A baseline trade with no positive SMA20 is a definition that cannot be built: it throws, and
 * the run stops and asks (prompt §9); a valid pullback's record always carries SMA_fast, since the evaluator's trend
 * check reads it.
 */
export function entryTests({ check, facts, sma20 }) {
  const cls = entryClassOf(check);
  if (cls.kind !== 'trade') return { cls, baseline: false, F: false, A: false, P: null };
  const lv = levelsOf(facts);
  if (lv.status !== 'measurable') throw new Error('entryTests: a trade whose levels are not measurable');
  const P = check.firstWindow.price;
  if (!isPrice(sma20)) throw new Error('entryTests: a baseline trade without the signal day\'s SMA_fast: stop and ask');
  return { cls, baseline: true, F: stopFloorPasses({ P, exactS: lv.exact.s, A: facts.A }), A: aboveAveragePasses({ P, sma20 }), P };
}
