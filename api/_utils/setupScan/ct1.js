// api/_utils/setupScan/ct1.js
//
// Beta task 5.2, session 5 — THE CONTRARIAN'S PATTERN, `ct1`: "today the stock dipped under its lowest low of the 20 sessions
// before, closed back above that floor, and did it on active volume" (card 17 of the card coverage count, 21 Dec 2026; the
// plan thread's prompt of 23 Dec 2026). Pure.
//
// THREE CHECKS, in this order, each with its two numbers and whether it holds. A setup is found when all three do:
//   undercut       today's low < the floor: the lowest low of the 20 sessions before today, today left out
//   reclaim        today's close > that floor
//   volume_floor   today's volume >= 1.2 × the average volume of the 20 sessions before today
//
// JUDGED AND NOT FOUND is named by the first check that failed, in that order: `no_undercut`, `no_reclaim`, `quiet_volume`.
// Every check that failed is listed beside it, so a quiet day that also made no new low says both.
//
// COULD NOT BE JUDGED: a reading is missing. A volume the shared policy calls unusable, today's or one of the twenty, is
// `unusable_volume`, whatever the two price checks say: a row with no volume answer is no "nothing yet". The scan's shared
// refusals (gate.js) come first and are unchanged.
//
// NO TREND CONDITION. The trend's state is the evaluator's own word for these 55 sessions (`uptrend`, `downtrend`,
// `no_trend`), kept as a reading. It gates nothing: no check and no verdict reads it.
//
// WHAT IS CALLED AND NOT COPIED. The close, the low, the floor, the 20-session average of closes, the range, the volume and
// its average are the evaluator's own facts (computeTfFacts) on the adapter's window, `tf1`'s own 55 sessions. The trend is
// its deriveRegime on its own checks. The window, the "not trusted" days and the splits go through the scan's one gate. The
// levels are levels.js's. What is new here: the three checks, and 1.2.
//
// EXACT AT A TIE (the founder's ruling of 22 Dec 2026): each check compares decimals. A close exactly at the floor is no
// reclaim; a volume exactly at 1.2 × its average holds. The volume is compared with the exact product, and the floor kept
// beside it is that product's nearest double: read the answer, never compare the two numbers again. The 20-session average
// the target is, and the range in the stop, are the evaluator's, rounded to four decimals, here as in the count, in `tf1`
// and in `dv1`. For prices in whole cents the average is exact at four decimals. For finer prices it is the rounded average
// that is compared with the close: a true average just above the close can round down to it, and then there is no target;
// and against a close finer than four decimals the rounded average can come out above a close the true one is not above.
//
// THE NAME `unusable_volume` is the prompt's and the count's (its gap name for a volume it cannot use). A stored `tf1` row
// whose breakout needs a volume that cannot be used says `missing_fact`, not this name (a `tf1` row that does not need the
// volume is judged without it): a reader of both families must not expect one word.
//
// THE PART THIS SCAN DOES NOT BUILD: the multi-day reclaim (closed below the floor, back above it within three sessions). It
// is a later candidate. Here the dip and the close back are one session's.

import { compareDecimal, multiplyDecimal, subtractDecimal, toDecimal, toNumber } from '../setupEvaluator/evidenceValues.js';
import { computeTfFacts, deriveRegime, entryChecks } from '../setupEvaluator/tfSetupV1.js';
import { MIN_COMPLETED_BARS, TF_SETUP_V1_THRESHOLDS as T } from '../setupEvaluator/thresholds.js';
import { CT1_FAMILY } from './constants.js';
import { BREAKDOWN_LEVELS_RULE, breakdownLevelsFor } from './levels.js';
import { versionsOf } from './row.js';
import { windowEvidenceFor } from './rows.js';

const D = toDecimal;

export const CT1_SETUP_VERSION = 'ct-setup-v1';
export const CT1_PATTERN = 'failed_breakdown_reclaim';
/** How many times its 20-session average today's volume must reach. The family's own number: nothing else in the scan has it. */
export const CT1_VOLUME_MULTIPLE = 1.2;
/** The windows, the Trend Follower rule set's own lengths. They are kept with every row: a change there would be seen here. */
export const CT1_WINDOWS = Object.freeze({ floor: T.swingLookbackBars, average: T.smaFastLength, range: T.atrLength, volume: T.volumeAverageLength });
/** The stock's window: `tf1`'s own. */
export const CT1_SESSIONS = MIN_COMPLETED_BARS;

const UNDERCUT = 'undercut';
const RECLAIM = 'reclaim';
const VOLUME = 'volume_floor';
/** Each kind of "nothing yet", by the check that makes it, in the order the checks are made. */
export const CT1_REASONS = Object.freeze({ [UNDERCUT]: 'no_undercut', [RECLAIM]: 'no_reclaim', [VOLUME]: 'quiet_volume' });
/** Why a row with every price cannot be judged: a volume is unusable. */
export const CT1_NO_VOLUME = 'unusable_volume';

const OPS = Object.freeze({ '<': (c) => c < 0, '>': (c) => c > 0, '>=': (c) => c >= 0 });
/**
 * One check in exact decimals: 'unknown' when either number is missing. `exact`: the right-hand side as it is compared, when
 * the number kept beside the answer is its rounding.
 */
const check = (id, lhs, op, rhs, facts, exact = null) => ({ id, lhs, op, rhs, result: lhs === null || rhs === null ? 'unknown' : OPS[op](compareDecimal(D(lhs), exact ?? D(rhs))), facts });

/** The reason of a judged row that is no setup: the first of its checks that failed; null for a setup. */
export function ct1ReasonOf(checks) {
  const first = checks.find((c) => c.result === false);
  return first ? CT1_REASONS[first.id] : null;
}

/** a − b as the exact difference's nearest double, and as a share of `of`; both null when a number is missing. */
function apartOf(a, b, of) {
  if (a === null || b === null) return { by: null, share: null };
  const by = toNumber(subtractDecimal(D(a), D(b)));
  return { by, share: by / of };
}

const PRICE_FACTS = Object.freeze(['C', 'low', 'floor', 'ATR', 'SMA_fast']);
const VOLUME_FACTS = Object.freeze(['V', 'V_avg', 'volumeFloor']);

/**
 * The record of one stock's window: the facts, the three checks and the verdict, which is derived from the checks and from
 * nothing else. `evidence`: rows.js windowEvidenceFor's, a refusal included.
 */
export function evaluateCt1Entry({ evidence }) {
  const bars = evidence.ok ? evidence.bars : null;
  const today = computeTfFacts({ bars: bars ?? [] });
  const { C, swingLow: floor, ATR, SMA_fast, V, V_avg } = today.facts;
  const low = today.evidence.pullbackLows[0]?.low ?? null; // the evaluator's own reading of today's low: a price, or null
  const floorExact = V_avg === null ? null : multiplyDecimal(D(CT1_VOLUME_MULTIPLE), D(V_avg));
  const under = apartOf(floor, low, floor);
  const back = apartOf(C, floor, floor);
  const regime = deriveRegime(entryChecks(today.facts, today.evidence.pullbackLows));
  const facts = {
    C, low, floor, undercut: under.by, undercutShare: under.share, reclaim: back.by, reclaimShare: back.share,
    V, V_avg, volumeFloor: floorExact === null ? null : toNumber(floorExact), ATR, SMA_fast, trend: regime === 'unknown' ? null : regime,
  };
  const checks = [
    check(UNDERCUT, facts.low, '<', facts.floor, ['low', 'floor']),
    check(RECLAIM, facts.C, '>', facts.floor, ['C', 'floor']),
    check(VOLUME, facts.V, '>=', facts.volumeFloor, ['V', 'V_avg'], floorExact),
  ];
  const lacks = (names) => names.some((n) => facts[n] === null);
  const volume = today.evidence.volume;
  const unknown = bars === null ? { reason: evidence.reason, whyDetail: null }
    : lacks(PRICE_FACTS) ? { reason: 'missing_fact', whyDetail: null }
      : lacks(VOLUME_FACTS) ? { reason: CT1_NO_VOLUME, whyDetail: { today: volume.bar0.usable ? null : volume.bar0.reason, sessions: volume.avg.unusable.map(({ date, reason }) => ({ date, reason })) } }
        : null;
  const reason = unknown ? unknown.reason : ct1ReasonOf(checks);
  const found = reason === null;
  const windows = today.evidence.windows;
  const newest = bars === null ? null : bars[0].date;
  return {
    ruleSet: ct1RuleSet(),
    asOf: evidence.asOf ?? null,
    basis: evidence.basis ?? null,
    source: evidence.source ?? null,
    sourceMeta: evidence.sourceMeta ?? null,
    evidenceClass: { bars: evidence.evidenceClass?.bars ?? null, verdict: 'derived' },
    evidence: {
      bars: { count: bars === null ? 0 : bars.length, newest, oldest: bars === null ? null : bars[bars.length - 1].date },
      windows: {
        floor: windows.swing, breakdown: windows.swing === null ? null : { from: windows.swing.from, to: newest }, average: windows.smaFast, range: windows.atr,
        volumeAvg: windows.volumeAvg, trend: windows.smaSlowPrior === null ? null : { from: windows.smaSlowPrior.from, to: newest },
      },
      floorOn: today.evidence.swingLow.date,
      volume: { today: { ...volume.bar0 }, average: { barsRequired: volume.avg.barsRequired, barsUsable: volume.avg.barsUsable } },
    },
    facts,
    missing: Object.keys(facts).filter((n) => facts[n] === null),
    checks,
    ...(evidence.ok ? {} : { refusal: { reason: evidence.reason, detail: evidence.detail ?? null, expected: evidence.expected ?? null } }),
    verdict: unknown ? 'unknown' : found ? 'valid' : 'invalid',
    reason,
    whyDetail: unknown ? unknown.whyDetail : null,
    pattern: found ? CT1_PATTERN : null,
    patternsSatisfied: found ? [CT1_PATTERN] : [],
  };
}

/** What the rows were judged by: the setup's version, its window, its windows and its volume multiple. */
export const ct1RuleSet = () => ({ setupVersion: CT1_SETUP_VERSION, sessions: CT1_SESSIONS, windows: { ...CT1_WINDOWS }, volumeMultiple: CT1_VOLUME_MULTIPLE });

function judge({ symbol, session, history, nights }) {
  const { evidence, answers } = windowEvidenceFor({ symbol, session, history, nights, minBars: CT1_SESSIONS });
  return { evidence, entry: evaluateCt1Entry({ evidence }), answers };
}

/** Every check that does not hold: the first of them is the row's reason. */
const failedChecksOf = (entry) => entry.checks.filter((c) => c.result === false).map((c) => ({ id: c.id, pattern: CT1_PATTERN }));

/** The readings, by their fixed names (row.js): [name, the fact, its window]. */
const NUMBERS = Object.freeze([
  ['ct1/close', 'C', null],
  ['ct1/low', 'low', null],
  ['ct1/low20_prior', 'floor', 'floor'],
  ['ct1/undercut', 'undercut', 'breakdown'],
  ['ct1/undercut_share', 'undercutShare', 'breakdown'],
  ['ct1/reclaim', 'reclaim', 'breakdown'],
  ['ct1/reclaim_share', 'reclaimShare', 'breakdown'],
  ['ct1/volume', 'V', null],
  ['ct1/volume_avg20_prior', 'V_avg', 'volumeAvg'],
  ['ct1/volume_floor', 'volumeFloor', 'volumeAvg'],
  ['ct1/atr14', 'ATR', 'range'],
  ['ct1/sma20', 'SMA_fast', 'average'],
  ['ct1/trend', 'trend', 'trend'],
]);
/** A volume reading that is missing says why by the policy's name; any other missing one is a missing fact (row.js). */
const numbersOf = (entry) => NUMBERS.map(([name, fact, window]) => [name, entry.facts[fact], window, entry.facts[fact] === null && VOLUME_FACTS.includes(fact) ? CT1_NO_VOLUME : null]);

/** The Contrarian's rules (row.js says what each is). */
export const CT1 = Object.freeze({
  family: CT1_FAMILY, sessions: CT1_SESSIONS, levelsRule: BREAKDOWN_LEVELS_RULE,
  judge, failedChecksOf, levelsFor: breakdownLevelsFor, numbersOf, versions: () => versionsOf({ ruleSet: ct1RuleSet(), levelsRule: BREAKDOWN_LEVELS_RULE }),
});
