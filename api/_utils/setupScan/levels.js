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
//
// A SECOND RULE (session 4): `first-close-above-levels/v0.1`, the levels of `dv1`, card 5 of the card coverage count.
// Stop = today's 50-day average less one 14-day range; target = the high of the 20 sessions before today when it is above
// the close, else none, said by name in the levels (`targetWhy`). Everything checked against a stop and a target below is the
// same for both rules. A case's stop is worked out by the rule its levels name.
//
// A THIRD RULE (session 5): `failed-breakdown-levels/v0.1`, the levels of `ct1`, card 17 of the card coverage count.
// Stop = today's low less a quarter of the 14-day range; target = the 20-session average of closes on the signal night, today
// included, when it is above the close, else none, said by name (`targetWhy`). The quarter is the Chart view's own fraction,
// called: the first rule's stop is a low less the same fraction, so one function works both out (ct1.test.js holds the
// fraction at a quarter for this rule's version: a change of the Chart view's is a new version of this rule, never a
// silent move of its stops).

import { LEVELS_RULE, levelsApply, setupLevelsOf, STOP_ATR_FRACTION } from '../../../src/components/Research/ChartRead/setupLevels.js';
import { PRACTICE_FIELD_SLOTS } from '../../../src/data/practiceFieldSlots.js';
import { projectSetupRecord, RECORD_SCHEMA_VERSION } from '../setupRead/projection.js';
import { compareDecimal, multiplyDecimal, subtractDecimal, toDecimal, toNumber } from '../setupEvaluator/evidenceValues.js';
import { ANSWERS, LEVELS_WHY, NO_AVERAGE_TARGET_WHY, NO_TARGET_WHY, SLOT } from './constants.js';

/** The rule of `dv1`'s levels (see the header). */
export const AVERAGE_LEVELS_RULE = 'first-close-above-levels/v0.1';
/** The rule of `ct1`'s levels (see the header). */
export const BREAKDOWN_LEVELS_RULE = 'failed-breakdown-levels/v0.1';

const D = toDecimal;

/** Why an answer that is no setup has no levels; null for a setup. */
const noLevelsFor = (answer) => (answer === ANSWERS.setup ? null : { levels: null, levelsWhy: answer === ANSWERS.notJudged ? LEVELS_WHY.notJudged : LEVELS_WHY.nothingYet });

/** The levels of a `tf1` row's answer, or null with why there are none. */
export function levelsFor({ answer, entry, session, symbol }) {
  const none = noLevelsFor(answer);
  if (none) return none;
  const record = { schemaVersion: RECORD_SCHEMA_VERSION, key: { session, symbol, ruleSet: entry.ruleSet }, status: 'ok', entry };
  const read = projectSetupRecord(record, { session, symbol, behind: false });
  if (!levelsApply(read)) return { levels: null, levelsWhy: LEVELS_WHY.breakout };
  const levels = setupLevelsOf(read);
  return levels ? { levels, levelsWhy: null } : { levels: null, levelsWhy: LEVELS_WHY.none };
}

const positive = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;
/** `dv1`'s stop as an exact decimal: the average less one range. */
const averageStopOf = ({ average, atr }) => subtractDecimal(D(average), D(atr));

/**
 * The levels of a `dv1` row's answer, or null with why there are none (no range, or a stop that is no price). `facts` of the
 * record: C the close, SMA_slow the average, ATR the range, swingHigh the prior high.
 */
export function averageLevelsFor({ answer, entry }) {
  const none = noLevelsFor(answer);
  if (none) return none;
  const { C: close, SMA_slow: average, ATR: atr, swingHigh: high } = entry.facts;
  const exact = positive(atr) ? averageStopOf({ average, atr }) : null;
  if (exact === null || compareDecimal(exact, D(0)) <= 0) return { levels: null, levelsWhy: LEVELS_WHY.none };
  const stop = toNumber(exact);
  const risk = toNumber(subtractDecimal(D(close), exact));
  const target = compareDecimal(D(high), D(close)) > 0 ? high : null;
  const reward = target === null ? null : toNumber(subtractDecimal(D(target), D(close)));
  return {
    levels: { rule: AVERAGE_LEVELS_RULE, close, average, atr, high, stop, risk, target, reward, ratio: target === null ? null : reward / risk, targetWhy: target === null ? NO_TARGET_WHY : null },
    levelsWhy: null,
  };
}

/** `tf1`'s stop and `ct1`'s as an exact decimal: a low less the Chart view's own fraction of the range. */
const lowStopOf = ({ low, atr }) => subtractDecimal(D(low), multiplyDecimal(D(STOP_ATR_FRACTION), D(atr)));

/**
 * The levels of a `ct1` row's answer, or null with why there are none (a stop that is no price). `facts` of the record: C the
 * close, low today's low, ATR the range, SMA_fast the 20-session average of closes, today included.
 */
export function breakdownLevelsFor({ answer, entry }) {
  const none = noLevelsFor(answer);
  if (none) return none;
  const { C: close, low, ATR: atr, SMA_fast: average } = entry.facts;
  const exact = lowStopOf({ low, atr });
  if (compareDecimal(exact, D(0)) <= 0) return { levels: null, levelsWhy: LEVELS_WHY.none };
  const stop = toNumber(exact);
  const risk = toNumber(subtractDecimal(D(close), exact));
  const target = compareDecimal(D(average), D(close)) > 0 ? average : null;
  const reward = target === null ? null : toNumber(subtractDecimal(D(target), D(close)));
  return {
    levels: { rule: BREAKDOWN_LEVELS_RULE, close, low, atr, average, stop, risk, target, reward, ratio: target === null ? null : reward / risk, targetWhy: target === null ? NO_AVERAGE_TARGET_WHY : null },
    levelsWhy: null,
  };
}

/**
 * Are these levels the rule's of today, `rule` being the family's own? A held case's stop is worked out by its rule
 * (exactStopOf), so a case of an earlier rule is not followed by a later one.
 */
export const ofThisRule = (levels, rule = LEVELS_RULE) => levels.rule === rule;
/** Are these levels of a rule this file can work out a stop by? */
export const ofAKnownRule = (levels) => [LEVELS_RULE, AVERAGE_LEVELS_RULE, BREAKDOWN_LEVELS_RULE].some((rule) => ofThisRule(levels, rule));

/** The stop as an exact decimal of the levels' own numbers, by the rule they name: `dv1`'s from its average, `tf1`'s and `ct1`'s from their low. */
const exactStopOf = (levels) => (ofThisRule(levels, AVERAGE_LEVELS_RULE) ? averageStopOf(levels) : lowStopOf(levels));

/** A tie's record: where the exact decimals are equal, and whether floating point would answer the same. Null when neither matters. */
const tieOf = (at, agrees) => (at.length > 0 || !agrees ? { at, agrees } : null);

/**
 * The check at a price: what fails, in order, and nothing when it passes.
 *   at_or_below_stop, no_target (the levels have none: `targetWhy` names why), at_or_above_target, under_1_to_1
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
