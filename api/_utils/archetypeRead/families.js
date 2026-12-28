// api/_utils/archetypeRead/families.js
//
// Beta task 6.5 — THE FAMILIES' MAPPINGS, the one place a family registers (rule 8): from a stored row of the setup scan
// to an answer, a line's code, a reason, and which pattern plays and how far (rule 12). Pure, and no line's words are
// here: those are lines.js's. A new family is one more entry of FAMILIES, with its codes in lines.js.
//
//   tf1   the Trend Follower's (the lines file, section 2)       archetype `momentum_chaser`
//   dv1   the Diversifier's (sections 3 and 13)                  archetype `diversifier`
//   ct1   the Contrarian's (sections 10, 16 and 17)              archetype `contrarian`
//
// A MAPPING READS WHAT THE ROW ALREADY SAYS and classifies nothing a second time: `answer`, `patternsSatisfied`, `failed`,
// `failedChecks`, `levels` and, for the Trend Follower's "no trend" against "downtrend", the evaluator's own `regime`.
// "Waiting" is made here (the lines file, section 6): the row keeps `nothing_yet` with its reason, and T4, T5, T6 and D4
// are shown as waiting. One more answer is made here and not by the row: a Diversifier's setup row is not judged when the
// join could not read the sector of another followed plan (model.js COVER_NOT_KNOWN).
//
// A mapping returns null for a row it does not understand. read.js then says nothing about that row (model.js,
// ROW_NOT_UNDERSTOOD): a wrong sentence is never the fallback.
//
// WHAT A MAPPING HANDS BACK:
//   answer, code, reason     the read's answer, the line's code in lines.js, and why
//   pattern, lastStep        which pattern "Play the pattern" walks, and the last step it shows (the lines file, sections
//                            8 to 10); both null when nothing plays
//   uses                     each placeholder of the line and where its value is read on the row
//   sameDayBreakout          true when both trend patterns hold: the line gains "and a breakout on the same day"
//   trend                    the trend a Contrarian's found line names, by the evaluator's own word, or null: the line names none
//   showLevels               true when the row's stop and target go on the answer: a found setup with levels
//   notKnown                 what the line had to leave out, each with the scan's own reason

import { LABELS, TREND_OPENING } from './lines.js';
import { ANSWERS, COVER_NOT_KNOWN, COVER_NOT_KNOWN_REASON } from './model.js';
import { CT1_FAMILY, DV1_FAMILY, LEVELS_WHY, NO_AVERAGE_TARGET_WHY, NO_TARGET_WHY, ROW_ANSWERS, TF1_FAMILY, TF_SETUP_V1_THRESHOLDS, describeRuleSet } from './source.js';

/** The patterns, by the scan's own names for them (a test holds these equal to the evaluator's and the scan's). */
export const PATTERNS = Object.freeze({ pullback: 'pullback_resume', breakout: 'breakout', firstCloseAbove: 'first_close_above_average', failedBreakdown: 'failed_breakdown_reclaim' });

// ── where a placeholder's value is read (read.js valueOf reads it) ──────────
// Exported for the plan page's steps (api/_utils/planPicture/), which fill Part 2's placeholders by these same rules.

/** One of the row's readings, by its fixed name. */
export const reading = (name) => Object.freeze({ kind: 'reading', name });
/** One of the row's own levels: the same number the chart draws. */
export const level = (which) => Object.freeze({ kind: 'level', which });
/** The display name of the row's sector. */
export const SECTOR = Object.freeze({ kind: 'sector' });
/** The night the row is of: the day a line speaks of (version 3 of the lines). */
export const NIGHT = Object.freeze({ kind: 'night' });
/** One of the fixed reasons N3 names (lines.js NOT_JUDGED_WHY), and what it was read from. */
const why = (key, from) => Object.freeze({ kind: 'why', key, from });
/** A `tf1` row's volume over the usual volume, cut to one decimal; `holds` is what the row's own volume check found. */
export const volumeMultiple = (holds) => Object.freeze({ kind: 'multiple', of: 'tf1/volume', over: 'tf1/volume_avg20_prior', floor: TF_SETUP_V1_THRESHOLDS.breakoutVolumeMultiple, holds });
/** The multiple a breakout needs: the rule's own number, which the row's stored floor over its stored average must equal. */
export const VOLUME_FLOOR = Object.freeze({ kind: 'rule_multiple', value: TF_SETUP_V1_THRESHOLDS.breakoutVolumeMultiple, stored: 'tf1/volume_floor', over: 'tf1/volume_avg20_prior' });

const NOTHING_PLAYS = Object.freeze({ pattern: null, lastStep: null });
const said = (answer, code, reason, plays, uses, extra = {}) => Object.freeze({
  answer, code, reason, ...plays, uses: Object.freeze(uses), sameDayBreakout: false, trend: null, showLevels: false, notKnown: Object.freeze([]), ...extra,
});
const NO_TARGET = Object.freeze([Object.freeze({ what: 'target', why: NO_TARGET_WHY })]);
const noLevels = (why) => Object.freeze([Object.freeze({ what: 'levels', why })]);
const COVER_UNKNOWN = Object.freeze({ what: 'cover', why: COVER_NOT_KNOWN });
const idsOf = (checks) => (Array.isArray(checks) ? checks.map((c) => c?.id) : []);

// ── the Trend Follower's: tf1 (the lines file, section 2; which pattern plays, section 8) ──

const TF = Object.freeze({ close: reading('tf1/close'), sma20: reading('tf1/sma20'), sma50: reading('tf1/sma50'), high20: reading('tf1/high20_prior'), extension_limit: reading('tf1/extension_guard') });
/** The steps of each trend pattern, as the lines file shows them (sections 7 and 8). */
const TF_STEPS = Object.freeze({ dip: 3, volume: 4, notStretched: 5, all: 6 });

function tf1Of(row) {
  const held = Array.isArray(row.patternsSatisfied) ? row.patternsSatisfied : [];
  const pullback = held.includes(PATTERNS.pullback);
  const breakout = held.includes(PATTERNS.breakout);
  if (row.answer === ROW_ANSWERS.setup) {
    if (pullback) {
      const plays = { pattern: PATTERNS.pullback, lastStep: TF_STEPS.all };
      const both = { sameDayBreakout: breakout };
      // the rule made no levels at all (a stop at or under zero): the line says so, and nothing is drawn
      if (row.levels === null) {
        return row.levelsWhy === LEVELS_WHY.none ? said(ANSWERS.found, 'T9', 'pullback_resume_no_levels', plays, { day: NIGHT, sma20: TF.sma20, close: TF.close }, { ...both, notKnown: noLevels(LEVELS_WHY.none) }) : null;
      }
      if (row.levels?.target === null) {
        return said(ANSWERS.found, 'T2', 'pullback_resume_no_target', plays, { day: NIGHT, sma20: TF.sma20, high20: TF.high20 }, { ...both, showLevels: true, notKnown: NO_TARGET });
      }
      return said(ANSWERS.found, 'T1', 'pullback_resume', plays, { day: NIGHT, sma20: TF.sma20, close: TF.close, stop: level('stop'), target: level('target') }, { ...both, showLevels: true });
    }
    if (breakout && row.levels === null && row.levelsWhy === LEVELS_WHY.breakout) {
      return said(ANSWERS.found, 'T3', 'breakout', { pattern: PATTERNS.breakout, lastStep: TF_STEPS.all }, { day: NIGHT, close: TF.close, high20: TF.high20, volume_multiple: volumeMultiple(true) }, { notKnown: noLevels(LEVELS_WHY.breakout) });
    }
    return null;
  }
  if (row.answer !== ROW_ANSWERS.nothingYet) return null;
  if (row.failed === 'regime') {
    // the evaluator's own word for it: its two downtrend checks both hold, or the stock is in no trend at all
    if (row.entry?.regime === 'downtrend') return said(ANSWERS.nothingYet, 'T8', 'downtrend', NOTHING_PLAYS, {});
    if (row.entry?.regime === 'no_trend') return said(ANSWERS.nothingYet, 'T7', 'no_trend', NOTHING_PLAYS, { sma20: TF.sma20, sma50: TF.sma50 });
    return null;
  }
  if (row.failed === 'no_setup') {
    // the lines file, section 6, note 2: T4 against T5 is read from two checks already on the row
    const failed = idsOf(row.failedChecks);
    if (failed.includes('breakout_close')) {
      // T4 says the stock has not come back to its average: that is the row's own failed touch
      if (!failed.includes('pullback_touch')) return null;
      return said(ANSWERS.waiting, 'T4', 'no_dip_to_the_average', { pattern: PATTERNS.pullback, lastStep: TF_STEPS.dip }, { sma20: TF.sma20, high20: TF.high20, volume_floor: VOLUME_FLOOR });
    }
    if (failed.includes('breakout_volume')) {
      return said(ANSWERS.waiting, 'T5', 'breakout_volume_short', { pattern: PATTERNS.breakout, lastStep: TF_STEPS.volume }, { close: TF.close, high20: TF.high20, volume_multiple: volumeMultiple(false), volume_floor: VOLUME_FLOOR });
    }
    return null;
  }
  if (row.failed === 'extended') {
    // the pattern that held plays as far as "It is not stretched"; with both, Pullback and Resume, as on a found night
    const pattern = pullback ? PATTERNS.pullback : breakout ? PATTERNS.breakout : null;
    return pattern === null ? null : said(ANSWERS.waiting, 'T6', 'extended', { pattern, lastStep: TF_STEPS.notStretched }, { close: TF.close, extension_limit: TF.extension_limit });
  }
  return null;
}

// ── the Diversifier's: dv1 (the lines file, sections 3 and 13; what plays, section 9) ──

const DV = Object.freeze({ close: reading('dv1/close'), sma50: reading('dv1/sma50'), high20: reading('dv1/high20_prior') });
/** The steps of card 5, as the lines file shows them (section 9). */
const DV_STEPS = Object.freeze({ closedBackAbove: 3, sector: 4, all: 5 });
/** The windows the Diversifier's lines name ("50-day", "20 sessions", "20-session high"): the rule set they were written for. */
export const DV1_WRITTEN_FOR = Object.freeze({ setupVersion: 'dv-setup-v1', windows: Object.freeze({ average: 50, high: 20, range: 14, strength: 20 }) });

/** The Diversifier's three stored checks, by the scan's own names for them (a test holds these equal to the rows'). */
export const DV_CHECKS = Object.freeze({ above: 'close_above_average', first: 'prior_close_at_or_under_average', ahead: 'ahead_of_sector_fund' });

/** Which kind of "no setup" a judged row is, from which of its three checks failed (the lines file, section 13's table). */
function dv1KindOf(failed) {
  const no = (id) => failed.includes(id);
  if (no(DV_CHECKS.above)) return no(DV_CHECKS.ahead) ? 'below_average_lagging' : 'below_average';
  if (no(DV_CHECKS.first)) return 'already_above';
  return no(DV_CHECKS.ahead) ? 'lagging_sector' : null;
}

/** The found line of a setup row, by its levels; null for levels the scan does not make. */
function dv1FoundOf(row, whole) {
  if (row.levels === null) {
    return row.levelsWhy === LEVELS_WHY.none ? said(ANSWERS.found, 'D8', 'first_close_above_average_no_levels', whole, { day: NIGHT, close: DV.close, sma50: DV.sma50, sector: SECTOR }, { notKnown: noLevels(LEVELS_WHY.none) }) : null;
  }
  if (row.levels?.target === null) {
    return said(ANSWERS.found, 'D2', 'first_close_above_average_no_target', whole, { day: NIGHT, sma50: DV.sma50, high20: DV.high20 }, { showLevels: true, notKnown: NO_TARGET });
  }
  return said(ANSWERS.found, 'D1', 'first_close_above_average', whole, { day: NIGHT, close: DV.close, sma50: DV.sma50, sector: SECTOR, stop: level('stop'), target: level('target') }, { showLevels: true });
}

function dv1Of(row, cover) {
  const whole = { pattern: PATTERNS.firstCloseAbove, lastStep: DV_STEPS.all };
  const failed = idsOf(row.failedChecks);
  if (row.answer === ROW_ANSWERS.setup) {
    // found: all three checks hold
    if (row.pattern !== PATTERNS.firstCloseAbove || failed.length > 0 || typeof row.sectorFund !== 'string') return null;
    // what the row is, whoever reads it: a setup whose levels the scan does not make is not understood, covered or not
    const found = dv1FoundOf(row, whole);
    if (found === null) return null;
    // "Covered" (section 3): another of the player's followed plans is in the sector, by the scan's own sector fund
    if (cover.funds.includes(row.sectorFund)) return said(ANSWERS.nothingYet, 'D3', 'sector_covered', { pattern: PATTERNS.firstCloseAbove, lastStep: DV_STEPS.sector }, { day: NIGHT, sector: SECTOR });
    // The setup is "in a sector the player does not already cover" (section 3). When the join could not read the sector
    // of another followed plan, that is not known, and "not known, never held" (section 12, ruling 1): the row is not
    // read as found and no line says "which your plans do not cover". It is not judged, and N3 names what is missing.
    if (Array.isArray(cover.unknown) && cover.unknown.length > 0) {
      return said(ANSWERS.notJudged, 'N3', COVER_NOT_KNOWN_REASON, NOTHING_PLAYS, { day: NIGHT, why: why('another_plans_sector', 'cover.unknown') }, { notKnown: Object.freeze([COVER_UNKNOWN]) });
    }
    return found;
  }
  if (row.answer !== ROW_ANSWERS.nothingYet) return null;
  // the three stored checks tell the lines apart (section 13), and the row's own word for its kind must say the same
  const kind = dv1KindOf(failed);
  if (kind === null || kind !== row.failed) return null;
  if (kind === 'below_average') return said(ANSWERS.waiting, 'D4', kind, { pattern: PATTERNS.firstCloseAbove, lastStep: DV_STEPS.closedBackAbove }, { close: DV.close, sma50: DV.sma50 });
  if (kind === 'below_average_lagging') return said(ANSWERS.nothingYet, 'D5', kind, NOTHING_PLAYS, { sma50: DV.sma50 });
  if (kind === 'already_above') return said(ANSWERS.nothingYet, 'D6', kind, NOTHING_PLAYS, { sma50: DV.sma50 });
  return said(ANSWERS.nothingYet, 'D7', kind, NOTHING_PLAYS, { day: NIGHT, sma50: DV.sma50 });
}

// ── the Contrarian's: ct1 (the lines file, sections 16 and 17; what plays, section 10) ──
// All of it happens in one session: it never waits, and there is no line for waiting.

const CT = Object.freeze({ close: reading('ct1/close'), low: reading('ct1/low'), floor: reading('ct1/low20_prior'), average_20: reading('ct1/sma20') });
/** The steps of the Contrarian's pattern, as the lines file shows them. */
const CT_STEPS = Object.freeze({ closedBackAbove: 2, volume: 3, all: 4 });
/**
 * The rule set the Contrarian's lines were written for: the windows they name ("20-session floor", "20-day average") and the
 * multiple its volume needs. As text on purpose, as the Diversifier's is: a row of another rule set is not read.
 */
export const CT1_WRITTEN_FOR = Object.freeze({
  setupVersion: 'ct-setup-v1', sessions: 55, windows: Object.freeze({ floor: 20, average: 20, range: 14, volume: 20 }), volumeMultiple: 1.2,
});
/** A `ct1` row's volume over the usual volume, cut to one decimal; `holds` is what the row's own volume check found. */
export const ctVolumeMultiple = (holds) => Object.freeze({ kind: 'multiple', of: 'ct1/volume', over: 'ct1/volume_avg20_prior', floor: CT1_WRITTEN_FOR.volumeMultiple, holds });
/** The multiple this pattern needs, its rule's own number. The row's `ct1/volume_floor` is in shares: it is checked against this and never shown. */
export const CT_VOLUME_FLOOR = Object.freeze({ kind: 'rule_multiple', value: CT1_WRITTEN_FOR.volumeMultiple, stored: 'ct1/volume_floor', over: 'ct1/volume_avg20_prior' });

/** The Contrarian's three stored checks, by the scan's own names for them (a test holds these equal to the rows'). */
export const CT_CHECKS = Object.freeze({ under: 'undercut', back: 'reclaim', volume: 'volume_floor' });
/** The scan's own word for a night with no setup, by the first of the three that failed, in the scan's order (the same test). */
export const CT_NOTHING_YET = Object.freeze([
  Object.freeze([CT_CHECKS.under, 'no_undercut']), Object.freeze([CT_CHECKS.back, 'no_reclaim']), Object.freeze([CT_CHECKS.volume, 'quiet_volume']),
]);
/** How far above its floor the night closed, as a percent of the floor, cut to one decimal. A close under the floor has none, so B1 is never said of one. */
const CT_GAP = Object.freeze({ kind: 'percent_over', of: 'ct1/close', over: 'ct1/low20_prior' });
/**
 * The trend a found line names: the evaluator's own regime, which the scan keeps on the row as `ct1/trend` and a `tf1` row carries
 * as `entry.regime`. One word, counted once, so "uptrend" is one thing for both archetypes (a test holds the two rows' words
 * equal). Null for a row that has none, and for a word the lines do not know: the line then names no trend.
 */
function ctTrendOf(row) {
  const kept = row.readings?.['ct1/trend'];
  const word = kept !== null && typeof kept === 'object' && !Object.hasOwn(kept, 'why') ? kept.value : null;
  return typeof word === 'string' && Object.hasOwn(TREND_OPENING.words, word) ? word : null;
}
const NO_AVERAGE_TARGET = Object.freeze([Object.freeze({ what: 'target', why: NO_AVERAGE_TARGET_WHY })]);

/** The found line of a setup row, by its levels; null for levels the scan does not make. */
function ct1FoundOf(row) {
  const whole = { pattern: PATTERNS.failedBreakdown, lastStep: CT_STEPS.all };
  const uses = { day: NIGHT, floor: CT.floor, close: CT.close, volume_multiple: ctVolumeMultiple(true) };
  const trend = ctTrendOf(row);
  if (row.levels === null) {
    return row.levelsWhy === LEVELS_WHY.none ? said(ANSWERS.found, 'R9', 'failed_breakdown_reclaim_no_levels', whole, uses, { trend, notKnown: noLevels(LEVELS_WHY.none) }) : null;
  }
  if (row.levels?.target === null) {
    // R2 says why there is no target, so the row's own reason must be that one
    return row.levels.targetWhy === NO_AVERAGE_TARGET_WHY ? said(ANSWERS.found, 'R2', 'failed_breakdown_reclaim_no_target', whole, { ...uses, average_20: CT.average_20 }, { trend, showLevels: true, notKnown: NO_AVERAGE_TARGET }) : null;
  }
  return said(ANSWERS.found, 'R1', 'failed_breakdown_reclaim', whole, { ...uses, low: CT.low, stop: level('stop'), target: level('target') }, { trend, showLevels: true });
}

function ct1Of(row) {
  const failed = idsOf(row.failedChecks);
  // found: all three checks hold
  if (row.answer === ROW_ANSWERS.setup) return row.pattern === PATTERNS.failedBreakdown && failed.length === 0 ? ct1FoundOf(row) : null;
  if (row.answer !== ROW_ANSWERS.nothingYet) return null;
  // the first check that failed tells the lines apart, and the row's own word for it must say the same
  const kind = CT_NOTHING_YET.find(([id]) => failed.includes(id))?.[1] ?? null;
  if (kind === null || kind !== row.failed) return null;
  if (kind === 'no_undercut') return said(ANSWERS.nothingYet, 'B1', kind, NOTHING_PLAYS, { close: CT.close, day: NIGHT, gap: CT_GAP, floor: CT.floor });
  if (kind === 'no_reclaim') return said(ANSWERS.nothingYet, 'B2', kind, { pattern: PATTERNS.failedBreakdown, lastStep: CT_STEPS.closedBackAbove }, { floor: CT.floor, close: CT.close });
  return said(ANSWERS.nothingYet, 'B3', kind, { pattern: PATTERNS.failedBreakdown, lastStep: CT_STEPS.volume }, { floor: CT.floor, volume_multiple: ctVolumeMultiple(false), volume_floor: CT_VOLUME_FLOOR });
}

// ── the register ────────────────────────────────────────────────────────────

/**
 * Each family's entry:
 *   family      the scan's name for it, the last part of its rows' ids
 *   archetype   the code id a player's agent carries (`agents/{id}.archetype`)
 *   labels      what every read of the family carries (the lines file, section 1)
 *   needsCover  true when its mapping takes the join with the player's other followed plans
 *   ruleSet     the rule set its lines were written for: a row of another one is not read
 *   codes       its lines' codes in lines.js
 *   map         (row, cover) → what families.js hands back, or null
 */
export const FAMILIES = Object.freeze({
  [TF1_FAMILY]: Object.freeze({
    family: TF1_FAMILY, archetype: 'momentum_chaser', labels: Object.freeze([LABELS.lookOnly]), needsCover: false,
    ruleSet: () => describeRuleSet(), codes: Object.freeze(['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9']), map: tf1Of,
  }),
  [DV1_FAMILY]: Object.freeze({
    family: DV1_FAMILY, archetype: 'diversifier', labels: Object.freeze([LABELS.lookOnly, LABELS.results]), needsCover: true,
    ruleSet: () => DV1_WRITTEN_FOR, codes: Object.freeze(['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8']), map: dv1Of,
  }),
  [CT1_FAMILY]: Object.freeze({
    family: CT1_FAMILY, archetype: 'contrarian', labels: Object.freeze([LABELS.lookOnly, LABELS.results]), needsCover: false,
    ruleSet: () => CT1_WRITTEN_FOR, codes: Object.freeze(['R1', 'R2', 'R9', 'B1', 'B2', 'B3']), map: ct1Of,
  }),
});

/** The family of a player's archetype, or null when it has none on main (rule 7). One player, one archetype, one family. */
export function familyOfArchetype(archetype) {
  if (typeof archetype !== 'string') return null;
  return Object.values(FAMILIES).find((f) => f.archetype === archetype)?.family ?? null;
}
