// api/_utils/setupScan/levels.js
//
// Beta task 5.2, session 1 — THE SETUP'S LEVELS AND WHAT IS CHECKED AGAINST THEM, pure.
//
// The levels are the Chart view's own rule, `pullback-resume-levels/v0.1` (setupLevels.js), imported and never restated
// (rule 5): the evaluator's record goes through the Chart view's own projection (projectSetupRecord) and that read goes to
// the rule, so the scan's stop and the Levels card's are one number. The rule is written for Pullback and Resume: a
// breakout alone has no levels, and says so (ruling R-6). A night where both patterns hold has them.
//
// DEPENDENCY SURFACE (docs/BUILD_RULES.md §4): setupLevels.js and the read contract are src/ modules with no imports of
// their own; levels.test.js imports this file unmocked in Node, and that import is the guard.
//
// EVERY ANSWER HERE IS MADE IN EXACT DECIMALS (the founder's ruling on ties, 22 Dec 2026), on the levels' own close, low,
// range and target. The numbers kept beside an answer (the levels' stop, risk and ratio, the band's distance) stay
// setupLevelsOf's floating point, and at a tie they can sit one last digit on the other side: read the answer, never
// compare those again.
//
// THE CHECK AT A PRICE P (the base cards' "Trigger and expiry"): S < P < T and reward at least risk, at the signal close
// and again at the entry price. A plan at exactly 1 to 1 qualifies, as the card says.
//
// THE STOP'S TRIGGER is December's: a close strictly below S, so a close exactly at S never stops
// (scripts/experiments/base-cards-ten-session-replay/follow.mjs, "THE STOP"). The halfway mark is compared the same way.
//
// TIES ARE COUNTED, NOT HIDDEN. Floating point can miss an equality by the last digit. The check, the stop's trigger and
// the band each say when the exact decimals are equal (`tie`), and whether floating point would have answered the same
// (`agrees`).

import { LEVELS_RULE, levelsApply, setupLevelsOf, STOP_ATR_FRACTION } from '../../../src/components/Research/ChartRead/setupLevels.js';
import { PRACTICE_FIELD_SLOTS } from '../../../src/data/practiceFieldSlots.js';
import { projectSetupRecord, RECORD_SCHEMA_VERSION } from '../setupRead/projection.js';
import { compareDecimal, multiplyDecimal, subtractDecimal, toDecimal } from '../setupEvaluator/evidenceValues.js';
import { ANSWERS, LEVELS_WHY, SLOT } from './constants.js';

const D = toDecimal;

/** The levels of a row's answer, or null with why there are none. */
export function levelsFor({ answer, entry, session, symbol }) {
  if (answer !== ANSWERS.setup) return { levels: null, levelsWhy: answer === ANSWERS.notJudged ? LEVELS_WHY.notJudged : LEVELS_WHY.nothingYet };
  const record = { schemaVersion: RECORD_SCHEMA_VERSION, key: { session, symbol, ruleSet: entry.ruleSet }, status: 'ok', entry };
  const read = projectSetupRecord(record, { session, symbol, behind: false });
  if (!levelsApply(read)) return { levels: null, levelsWhy: LEVELS_WHY.breakout };
  const levels = setupLevelsOf(read);
  return levels ? { levels, levelsWhy: null } : { levels: null, levelsWhy: LEVELS_WHY.none };
}

/**
 * Are these levels the rule's of today? A held case's stop is compared by the rule's own fraction (exactStopOf), so a case
 * of an earlier rule is not followed by a later one.
 */
export const ofThisRule = (levels) => levels.rule === LEVELS_RULE;

/** The stop as an exact decimal of the levels' own low and range, by the rule's own fraction. */
const exactStopOf = (levels) => subtractDecimal(D(levels.low), multiplyDecimal(D(STOP_ATR_FRACTION), D(levels.atr)));

/** A tie's record: where the exact decimals are equal, and whether floating point would answer the same. Null when neither matters. */
const tieOf = (at, agrees) => (at.length > 0 || !agrees ? { at, agrees } : null);

/**
 * The check at a price: what fails, in order, and nothing when it passes.
 *   at_or_below_stop, no_target (the 20-session high is already reached), at_or_above_target, under_1_to_1
 */
export function checkAt(price, levels) {
  const p = D(price);
  const s = exactStopOf(levels);
  const { stop, target } = levels;
  const failed = [];
  const at = [];
  const overStop = compareDecimal(p, s);
  if (overStop === 0) at.push('stop');
  if (overStop <= 0) failed.push('at_or_below_stop');
  if (target === null) failed.push('no_target');
  else if (compareDecimal(p, D(target)) >= 0) failed.push('at_or_above_target');
  if (failed.length === 0) {
    const room = compareDecimal(subtractDecimal(D(target), p), subtractDecimal(p, s));
    if (room === 0) at.push('one_to_one');
    if (room < 0) failed.push('under_1_to_1');
  }
  const passed = failed.length === 0;
  const floating = price > stop && target !== null && price < target && target - price >= price - stop;
  return { passed, failed, tie: tieOf(at, floating === passed) };
}

/** Is `close` strictly below the stop, exactly: the stop's trigger. A close exactly at S does not stop. */
export function closedBelowStop(close, levels) {
  const exact = compareDecimal(D(close), exactStopOf(levels));
  const below = exact < 0;
  return { below, tie: tieOf(exact === 0 ? ['stop'] : [], below === (close < levels.stop)) };
}

/** Did `close` reach the halfway mark, fill + (T − fill) ÷ 2? Exact: twice the close against fill + T. */
export function reachedHalfway(close, fill, target) {
  const c = D(close);
  return compareDecimal(subtractDecimal(c, D(fill)), subtractDecimal(D(target), c)) >= 0;
}

/**
 * Which side of the idea book's stop band the stop falls on, at the signal close: (close − stop) ÷ close against the
 * short slot's bounds, both inclusive. 'below' is a stop nearer than the band allows, 'above' one farther. A reading, not a
 * check: nothing is refused by it. `side` is compared as close − stop against the bound × close, exactly; `distance` is the
 * floating-point share, for show.
 */
export function stopBandOf(levels) {
  const { min, max } = PRACTICE_FIELD_SLOTS.B5_LINE_DISTANCE[SLOT];
  const distance = levels.risk / levels.close;
  const c = D(levels.close);
  const risk = subtractDecimal(c, exactStopOf(levels));
  const toMin = compareDecimal(risk, multiplyDecimal(D(min), c));
  const toMax = compareDecimal(risk, multiplyDecimal(D(max), c));
  const at = toMin === 0 ? ['band_min'] : toMax === 0 ? ['band_max'] : [];
  const side = toMin < 0 ? 'below' : toMax > 0 ? 'above' : 'inside';
  const floating = distance < min ? 'below' : distance > max ? 'above' : 'inside';
  return { side, distance, min, max, tie: tieOf(at, floating === side) };
}
