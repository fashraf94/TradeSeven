// api/_utils/planPicture/steps.js
//
// Pilot build S3 — "PLAY THE PATTERN", the steps, pure (the lines file, sections 7 to 12 and 14 to 16). Each step is one of the
// scan's own stored checks, read off the archetype read's answer and never made again (rule 2), with its numbers read off
// the stored row by the archetype read's own value rules, and its line filled from the one constants file (rule 4).
//
// TWO THINGS ARE DECIDED HERE, as the lines file says they are: the 20-day average against the 50-day (section 12, ruling
// 2: the row holds both numbers and not the comparison), and the sector step, from the archetype read's own join.
//
//   holds   true | false | null. Null is "not judged": `why` says whether an earlier step failed, another plan's sector
//           could not be read, or a split hides the count
//
// A STEP AFTER ONE THAT DOES NOT HOLD is not judged and shows the shared line. The last step is always the stop and
// target, and is set only when every step before it holds.
//
// THE LEVELS RULE IS PINNED (the addition's ruling 6). The last step's words say how the stop is made ("just under the
// dip's low", "the average less one usual day's range"). LEVELS_WORDS_WRITTEN_FOR is the rule each was written for, as
// text on purpose: were it the scan's own constant it would move with the scan, and the words would then describe another
// rule. On any other rule the last step is not available, by name, and no stop or target is handed on.

import { FROM, WHY } from './model.js';
import { percentText } from './format.js';
import {
  ANSWERS, COVER_NOT_KNOWN_REASON, CT1_FAMILY, CT_CHECKS, CT_VOLUME_FLOOR, DV1_FAMILY, DV_CHECKS, LEVELS_WHY, NIGHT, PATTERNS, PLAY_THE_PATTERN, SECTOR, TF1_FAMILY, VOLUME_FLOOR,
  compareDecimal, ctVolumeMultiple, dayText, filled, level, reading, toDecimal, valueOf, volumeMultiple,
} from './source.js';

/** The levels rule each family's step words were written for. A new rule needs new words before it is written here. */
export const LEVELS_WORDS_WRITTEN_FOR = Object.freeze({
  [TF1_FAMILY]: 'pullback-resume-levels/v0.1', [DV1_FAMILY]: 'first-close-above-levels/v0.1', [CT1_FAMILY]: 'failed-breakdown-levels/v0.1',
});

const { shared, patterns: WORDS } = PLAY_THE_PATTERN;

// ── each pattern's steps, in the lines file's order ─────────────────────────
//   check   the stored check it reads (its name on the row); `cover` and `levels` are no check of the row
//   uses    its line's placeholders and where each is read: a function when that depends on whether the step holds
//   day     the day it rests on: tonight unless it says otherwise

const TF = Object.freeze({
  close: reading('tf1/close'), sma20: reading('tf1/sma20'), sma50: reading('tf1/sma50'), sma50_5ago: reading('tf1/sma50_5ago'),
  low3: reading('tf1/low3_min'), high20: reading('tf1/high20_prior'), extension_limit: reading('tf1/extension_guard'),
});
const DV = Object.freeze({ close: reading('dv1/close'), sma50: reading('dv1/sma50'), close_prev: reading('dv1/close_prior'), sma50_prev: reading('dv1/sma50_prior'), high20: reading('dv1/high20_prior') });
const CT = Object.freeze({ close: reading('ct1/close'), low: reading('ct1/low'), floor: reading('ct1/low20_prior'), average_20: reading('ct1/sma20') });
/** Where each number is on a family's row, by its name in the lines: the steps' own table, which the replay reads tonight's numbers by. */
export const READINGS = Object.freeze({ [TF1_FAMILY]: TF, [DV1_FAMILY]: DV, [CT1_FAMILY]: CT });
const counted = (what) => Object.freeze({ kind: 'counted', what });
const move = (name) => Object.freeze({ kind: 'move', name });

const TREND_IS_UP = Object.freeze({ check: 'regime_stack', compares: Object.freeze(['tf1/sma20', 'tf1/sma50']), uses: { sma20: TF.sma20, sma50: TF.sma50 } });
const FIFTY_DAY_RISING = Object.freeze({ check: 'slow_rising', uses: { sma50: TF.sma50, sma50_5ago: TF.sma50_5ago } });
const NOT_STRETCHED = Object.freeze({ check: 'extension', uses: { close: TF.close, extension_limit: TF.extension_limit } });
const LEVELS = 'levels';
const COVER = 'cover';
const STOP_AND_TARGET = Object.freeze({ stop: level('stop'), target: level('target') });

const STEPS = Object.freeze({
  [PATTERNS.pullback]: Object.freeze([
    TREND_IS_UP,
    FIFTY_DAY_RISING,
    Object.freeze({ check: 'pullback_touch', restsOn: 'low3', day: 'low3', uses: { low3_day: counted('low3_day'), low3: TF.low3, sma20: TF.sma20 } }),
    Object.freeze({ check: 'pullback_close', uses: { close: TF.close, sma20: TF.sma20 } }),
    NOT_STRETCHED,
    Object.freeze({ check: LEVELS, uses: { ...STOP_AND_TARGET, high20: TF.high20 } }),
  ]),
  [PATTERNS.breakout]: Object.freeze([
    TREND_IS_UP,
    FIFTY_DAY_RISING,
    Object.freeze({ check: 'breakout_close', uses: { close: TF.close, high20: TF.high20 } }),
    Object.freeze({ check: 'breakout_volume', uses: (holds) => ({ volume_multiple: volumeMultiple(holds), volume_floor: VOLUME_FLOOR }) }),
    NOT_STRETCHED,
    Object.freeze({ check: LEVELS, uses: {} }),
  ]),
  [PATTERNS.firstCloseAbove]: Object.freeze([
    Object.freeze({ check: DV_CHECKS.first, day: 'yesterday', uses: { prev_day: counted('prev_day'), close_prev: DV.close_prev, sma50_prev: DV.sma50_prev } }),
    Object.freeze({ check: DV_CHECKS.ahead, restsOn: 'moves', uses: { stock_move_20: move('dv1/move20'), sector_move_20: move('dv1/fund_move20') } }),
    Object.freeze({ check: DV_CHECKS.above, uses: { day: NIGHT, close: DV.close, sma50: DV.sma50 } }),
    Object.freeze({ check: COVER, uses: { sector: SECTOR } }),
    Object.freeze({ check: LEVELS, uses: { ...STOP_AND_TARGET, high20: DV.high20 } }),
  ]),
  // all four are the night's own: the dip, the close back, its volume and the levels are one session's
  [PATTERNS.failedBreakdown]: Object.freeze([
    Object.freeze({ check: CT_CHECKS.under, uses: { day: NIGHT, low: CT.low, floor: CT.floor } }),
    Object.freeze({ check: CT_CHECKS.back, uses: { day: NIGHT, close: CT.close, floor: CT.floor } }),
    Object.freeze({ check: CT_CHECKS.volume, uses: (holds) => ({ day: NIGHT, volume_multiple: ctVolumeMultiple(holds), volume_floor: CT_VOLUME_FLOOR }) }),
    Object.freeze({ check: LEVELS, uses: { ...STOP_AND_TARGET, average_20: CT.average_20 } }),
  ]),
});

/** The patterns whose steps are built: every one the lines file has. */
export const PATTERNS_BUILT = Object.freeze(Object.keys(STEPS));
for (const name of PATTERNS_BUILT) if (STEPS[name].length !== WORDS[name].steps.length) throw new Error(`planPicture: ${name}'s steps are not the lines file's`);

/** A pattern's own title, by the lines file. */
export const titleOf = (pattern) => WORDS[pattern].title;

/**
 * Which pattern plays and how far: the archetype read's own (rule 2). One reason of its "not judged" plays too (the
 * addition's ruling 2): a Diversifier's setup whose sector step could not be read plays as far as that step.
 * @param {object} said  the archetype read's answer for the plan's stock
 */
export function playsOf(said) {
  if (said.pattern !== null) return { pattern: said.pattern, through: said.lastStep };
  if (said.reason !== COVER_NOT_KNOWN_REASON) return { pattern: null, through: null };
  return { pattern: PATTERNS.firstCloseAbove, through: STEPS[PATTERNS.firstCloseAbove].findIndex((s) => s.check === COVER) + 1 };
}

/**
 * Section 8 of the lines file: a found night on which both trend patterns hold plays Pullback and Resume, and says the
 * second one in a sentence of its own. The scan's row lists every pattern that held; the words are the lines file's. Else null.
 */
export const sameDayBreakoutOf = ({ said, row }) => (said.answer === ANSWERS.found && said.pattern === PATTERNS.pullback && row.patternsSatisfied.includes(PATTERNS.breakout) ? PLAY_THE_PATTERN.sameDayBreakout : null);

const isNumber = (v) => typeof v === 'number' && Number.isFinite(v);
const readingValue = (row, name) => (isNumber(row.readings?.[name]?.value) ? row.readings[name].value : null);
/** One number of a step: its value, as the line writes it, and where it is from. Null when the row does not hold it. */
function numberOf(name, source, { row, low3, days }) {
  if (source.kind === 'counted') {
    const day = source.what === 'low3_day' ? low3.day : days.yesterday;
    return day === null ? null : { value: day, text: dayText(day), from: FROM.bars };
  }
  if (source.kind === 'move') {
    const v = readingValue(row, source.name);
    return v === null ? null : { value: v, text: percentText(v), from: FROM.row };
  }
  const v = valueOf(row, name, source);
  return v === null ? null : { value: v.value, text: v.text, from: FROM.row };
}

/** Whether the row's check holds: its stored result, or the one comparison the row leaves to this read. Null: not there. */
function heldOf(spec, { row, said }) {
  if (spec.compares) {
    const [a, b] = spec.compares.map((name) => readingValue(row, name));
    return a === null || b === null ? null : compareDecimal(toDecimal(a), toDecimal(b)) > 0;
  }
  const check = said.checks.find((c) => c.id === spec.check);
  return typeof check?.holds === 'boolean' ? check.holds : null;
}

/**
 * The sector step (section 12, ruling 1, as changed on 23 Dec 2026; the addition's ruling 2): not known is never held.
 *
 * A FINISHED FORM IS JUDGED AS A FOLLOWED PLAN IS. The archetype's read makes its join with the player's other followed
 * plans for both, and the picture never says less than the read it rests on. So the shared line "Not known until you
 * follow this plan." is said by nothing here: it waits in lines.js for a read that hands on no join, and there is none (a
 * Diversifier's read made without its join throws).
 */
function coverStep({ cover, said }) {
  if (cover.funds.includes(said.sectorFund)) return { holds: false, why: null };
  if (cover.unknown.length > 0) return { holds: null, why: WHY.coverNotKnown, line: shared.coverNotKnown };
  return { holds: true, why: null };
}

/**
 * The last step. `set` when every step before it holds, the row's levels rule is the one its words describe, and the row
 * holds levels: only then are a stop and a target handed on, the row's own two (said.levels).
 */
function levelsStep({ pattern, row, said, family, before }) {
  const not = (why, line, holds = null) => ({ holds, why, line, stop: null, target: null, noTarget: null });
  if (row.scan?.levelsRule !== LEVELS_WORDS_WRITTEN_FOR[family] || (row.levels !== null && row.levels?.rule !== LEVELS_WORDS_WRITTEN_FOR[family])) {
    return not(WHY.levelsRuleNotKnown, shared.levelsRuleNotKnown);
  }
  if (!before) return not(WHY.stepBefore, shared.notSet);
  if (pattern === PATTERNS.breakout) return not(LEVELS_WHY.breakout, WORDS[pattern].steps.at(-1).holds);
  if (said.levels === null) return not(LEVELS_WHY.none, shared.notSetNoLevels, false);
  // why there is no target is the read's own answer: the high before for two of the families, the 20-day average for the third
  const noTarget = said.levels.target === null ? said.notKnown.find((n) => n.what === 'target')?.why ?? null : null;
  return { holds: true, why: null, stop: said.levels.stop, target: said.levels.target, noTarget };
}

/** What a step that is not set or not known may name: the night it speaks of, and no number of the row's. */
const OF_THE_NIGHT = Object.freeze({ day: NIGHT });

const namesIn = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);

/**
 * The steps of the pattern that plays, every one of them, in order. The screen stops at `through`.
 * @param {object} a
 * @param {string} a.pattern   playsOf's
 * @param {object} a.said      the archetype read's answer for the plan's stock, with its checks
 * @param {object} a.row       the stored row that answer was read from
 * @param {string} a.family
 * @param {{ funds: string[], unknown: string[] }|null} a.cover   the archetype read's join
 * @param {{ value: number|null, day: string|null, why: string|null }} a.low3   window.js: the lowest of the last three lows
 * @param {{ why: string|null }} a.moves   window.js: both moves over 20 sessions
 * @param {{ tonight: string, yesterday: string }} a.days
 * @returns {{ ok: true, steps: object[], levels: { stop: number|null, target: number|null, stopWhy: string|null, targetWhy: string|null } } | { ok: false }}
 *   `ok: false`: the row lacks a check or a number a step needs. A step is never half said
 */
export function stepsOf({ pattern, said, row, family, cover, low3, moves, days }) {
  const words = WORDS[pattern];
  const from = { row, low3, days };
  const steps = [];
  let before = true;
  let levels = null;
  for (const [i, spec] of STEPS[pattern].entries()) {
    const text = words.steps[i];
    const base = { number: i + 1, check: spec.check, heading: text.heading };
    if (spec.check === LEVELS) {
      const s = levelsStep({ pattern, row, said, family, before });
      const template = s.holds === true ? (s.target === null ? words.noTarget : text.holds) : s.line;
      const numbers = numbersOf(template, s.holds === true ? spec.uses : OF_THE_NIGHT, from);
      if (numbers === null) return { ok: false };
      steps.push({ ...base, holds: s.holds, why: s.why, day: s.holds === true ? days.tonight : null, numbers, line: filled(template, numbers) });
      levels = { stop: s.stop, target: s.target, stopWhy: s.stop === null ? s.why : null, targetWhy: s.target === null ? s.noTarget ?? s.why : null };
      continue;
    }
    if (!before) {
      steps.push({ ...base, holds: null, why: WHY.afterAStep, day: null, numbers: {}, line: shared.afterAStepThatFails });
      continue;
    }
    // what is counted from the bars is not said across a split, and the step it stands on shows the split line (rule 5)
    if ((spec.restsOn === 'low3' && low3.why === WHY.splitInWindow) || (spec.restsOn === 'moves' && moves.why === WHY.splitInWindow)) {
      steps.push({ ...base, holds: null, why: WHY.splitInWindow, day: null, numbers: {}, line: shared.splitInWindow });
      before = false;
      continue;
    }
    const judged = spec.check === COVER ? coverStep({ cover, said }) : { holds: heldOf(spec, { row, said }), why: null };
    if (judged.why !== null) {
      const numbers = numbersOf(judged.line, OF_THE_NIGHT, from);
      if (numbers === null) return { ok: false };
      steps.push({ ...base, holds: null, why: judged.why, day: null, numbers, line: filled(judged.line, numbers) });
      before = false;
      continue;
    }
    if (judged.holds === null) return { ok: false };
    const template = judged.holds ? text.holds : text.not;
    const uses = typeof spec.uses === 'function' ? spec.uses(judged.holds) : spec.uses;
    const numbers = numbersOf(template, uses, from);
    if (numbers === null) return { ok: false };
    const day = spec.day === 'low3' ? low3.day : spec.day === 'yesterday' ? days.yesterday : days.tonight;
    steps.push({ ...base, holds: judged.holds, why: null, day, numbers, line: filled(template, numbers) });
    before = judged.holds;
  }
  return { ok: true, steps, levels };
}

/** The numbers a line names, each read where `uses` says; null when one of them is not there. */
function numbersOf(template, uses, from) {
  const out = {};
  for (const name of new Set(namesIn(template))) {
    if (!Object.hasOwn(uses, name)) throw new Error(`planPicture: a line names {${name}} and its step hands in no value for it`);
    const n = numberOf(name, uses[name], from);
    if (n === null || n.text === null) return null;
    out[name] = n;
  }
  return out;
}
