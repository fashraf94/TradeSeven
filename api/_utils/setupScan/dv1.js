// api/_utils/setupScan/dv1.js
//
// Beta task 5.2, session 4 — THE DIVERSIFIER'S PATTERN, `dv1`: "the first close back above the 50-day average, by a stock
// that is ahead of its sector fund" (card 5 of the card coverage count, 21 Dec 2026; Astra's ruling of the same day on
// "ahead of its sector"; the plan thread's prompt of 22 Dec 2026). Pure.
//
// THREE CHECKS, each with its two numbers and whether it holds. A setup is found when all three do:
//   close_above_average                today's close > today's 50-day average
//   prior_close_at_or_under_average    yesterday's close <= yesterday's 50-day average
//   ahead_of_sector_fund               the stock-to-fund ratio's change over 20 sessions, today included > 0
//
// JUDGED AND NOT FOUND is one of four kinds, told from the checks alone, by the names the archetype's fixed lines use:
//   below_average           under the average (or at it), and ahead of its sector fund
//   below_average_lagging   under the average (or at it), and not ahead
//   already_above           above it today and yesterday, whatever the third check says
//   lagging_sector          the first close above it today, and not ahead
//
// WHAT IS CALLED AND NOT COPIED. The averages, the range and the prior high are the evaluator's own facts (computeTfFacts) on
// the adapter's window; yesterday's are the same function on the window without today. The averages and the range are its
// 4-decimal results. The window, the "not trusted" days and the splits go through the scan's one gate (gate.js), the stock's
// 51 sessions and the fund's 21 alike. The levels are levels.js's.
//
// EXACT AT A TIE (the founder's ruling of 22 Dec 2026): each check compares decimals. The ratio is never divided to be
// compared: ahead means today's stock close × the fund's of 20 sessions ago > the stock's of then × the fund's of today. The
// change kept beside it is that difference over the second product, so its sign is always the answer's. The average a close is
// compared with is the evaluator's, to four decimals. For prices in whole cents that is the average itself; for a price with
// finer decimals the fifth is rounded away, here as in the count and in `tf1`.
//
// THE FUND'S CLOSES are needed for every row: which of the four kinds a stock is cannot be said without them. A fund that is
// not held, lacks a session, or has a split or a listed date in its window leaves the row "could not be judged", named
// `fund_` and the gate's own reason. The prices are raw, so a fund's split is refused here, never restated.
//
// THE PART THIS SCAN DOES NOT SAY: whether the player covers the stock's sector. A row is one per stock and knows no player.

import { compareDecimal, multiplyDecimal, subtractDecimal, toDecimal, toNumber } from '../setupEvaluator/evidenceValues.js';
import { computeTfFacts } from '../setupEvaluator/tfSetupV1.js';
import { TF_SETUP_V1_THRESHOLDS as T } from '../setupEvaluator/thresholds.js';
import { DV1_FAMILY } from './constants.js';
import { windowRefusalOf } from './gate.js';
import { AVERAGE_LEVELS_RULE, averageLevelsFor } from './levels.js';
import { versionsOf } from './row.js';
import { windowEvidenceFor } from './rows.js';
import { sectorFundOf } from './source.js';

const D = toDecimal;

export const DV1_SETUP_VERSION = 'dv-setup-v1';
export const DV1_PATTERN = 'first_close_above_average';
/** The windows, the Trend Follower rule set's own lengths. They are kept with every row: a change there would be seen here. */
export const DV1_WINDOWS = Object.freeze({ average: T.smaSlowLength, high: T.swingLookbackBars, range: T.atrLength, strength: T.swingLookbackBars });
/** The stock's window: the average of yesterday needs one session more than today's. */
export const DV1_SESSIONS = DV1_WINDOWS.average + 1;
/** The fund's: today and the session the change is measured from. */
export const DV1_FUND_SESSIONS = DV1_WINDOWS.strength + 1;

const ABOVE = 'close_above_average';
const FIRST = 'prior_close_at_or_under_average';
const AHEAD = 'ahead_of_sector_fund';
/** Each kind of "nothing yet": which checks make it, in the order they are listed as failed. */
export const DV1_REASONS = Object.freeze(['below_average', 'below_average_lagging', 'already_above', 'lagging_sector']);

const OPS = Object.freeze({ '>': (c) => c > 0, '<=': (c) => c <= 0 });
/** One check in exact decimals: 'unknown' when either number is missing. */
const check = (id, lhs, op, rhs, facts) => ({ id, lhs, op, rhs, result: lhs === null || rhs === null ? 'unknown' : OPS[op](compareDecimal(D(lhs), D(rhs))), facts });

/** The reason of a judged row that is no setup, from its three checks; null for a setup. */
export function dv1ReasonOf(checks) {
  const holds = (id) => checks.find((c) => c.id === id).result === true;
  if (!holds(ABOVE)) return holds(AHEAD) ? 'below_average' : 'below_average_lagging';
  if (!holds(FIRST)) return 'already_above';
  return holds(AHEAD) ? null : 'lagging_sector';
}

/** (a − b) ÷ b, from the exact difference: its sign is the comparison's. */
const shareOf = (a, b) => toNumber(subtractDecimal(a, b)) / toNumber(b);

/**
 * The moves over the strength window: the stock's own, the fund's own, and the change of the stock-to-fund ratio.
 * The arguments are closes: the stock's today and 20 sessions ago, the fund's on the same two.
 */
export function strengthOf({ close, closeThen, fundClose, fundCloseThen }) {
  return {
    move: shareOf(D(close), D(closeThen)),
    fundMove: shareOf(D(fundClose), D(fundCloseThen)),
    ratioChange: shareOf(multiplyDecimal(D(close), D(fundCloseThen)), multiplyDecimal(D(closeThen), D(fundClose))),
  };
}

const FUND_FACTS = Object.freeze(['fundC', 'fundC_then', 'fundMove', 'ratioChange']);

/** The fund's window for the night: its bars, or why its closes cannot be used. */
function fundWindowOf({ symbol, session, fundHistory, nights }) {
  const fund = sectorFundOf(symbol);
  const no = (why, whyDetail = null) => ({ fund, bars: null, why, whyDetail: { fund, ...whyDetail } });
  if (fund === null) return no('no_sector_fund');
  if (fundHistory === null) return no('fund_not_held');
  const { evidence, answers } = windowEvidenceFor({ symbol: fund, session, history: fundHistory, nights, minBars: DV1_FUND_SESSIONS });
  const refusal = windowRefusalOf({ symbol: fund, history: fundHistory, evidence, answers });
  if (refusal) return no(`fund_${refusal.why}`, evidence.ok ? refusal.whyDetail : evidence.detail);
  return { fund, bars: evidence.bars, why: null, whyDetail: null };
}

const spanOf = (bars, newest, oldest) => (bars === null || bars.length <= oldest ? null : { from: bars[oldest].date, to: bars[newest].date });

/**
 * The record of one stock's window: the facts, the three checks and the verdict, which is derived from the checks and from
 * nothing else. `evidence`: rows.js windowEvidenceFor's, a refusal included; `theirs`: fundWindowOf's.
 */
export function evaluateDv1Entry({ evidence, fundWindow: theirs }) {
  const bars = evidence.ok ? evidence.bars : null;
  const today = computeTfFacts({ bars: bars ?? [] });
  const before = computeTfFacts({ bars: bars === null ? [] : bars.slice(1) });
  const back = DV1_WINDOWS.strength;
  const closeThen = bars === null ? null : bars[back].close;
  // the two moves are over one span: two windows of one calendar are on the same sessions, and one that was not would be refused
  const apart = bars !== null && theirs.bars !== null && [0, back].some((i) => theirs.bars[i].date !== bars[i].date);
  const fundWindow = apart ? { fund: theirs.fund, bars: null, why: 'fund_sessions_differ', whyDetail: { fund: theirs.fund } } : theirs;
  const measured = bars !== null && fundWindow.bars !== null;
  const fundClose = measured ? fundWindow.bars[0].close : null;
  const fundCloseThen = measured ? fundWindow.bars[back].close : null;
  const strength = measured ? strengthOf({ close: bars[0].close, closeThen, fundClose, fundCloseThen }) : { move: bars === null ? null : shareOf(D(bars[0].close), D(closeThen)), fundMove: null, ratioChange: null };
  const facts = {
    C: today.facts.C, C_prior: before.facts.C, SMA_slow: today.facts.SMA_slow, SMA_slow_prior: before.facts.SMA_slow, ATR: today.facts.ATR, swingHigh: today.facts.swingHigh,
    C_then: closeThen, move: strength.move, fundC: fundClose, fundC_then: fundCloseThen, fundMove: strength.fundMove, ratioChange: strength.ratioChange,
  };
  const checks = [
    check(ABOVE, facts.C, '>', facts.SMA_slow, ['C', 'SMA_slow']),
    check(FIRST, facts.C_prior, '<=', facts.SMA_slow_prior, ['C_prior', 'SMA_slow_prior']),
    check(AHEAD, facts.ratioChange, '>', 0, ['ratioChange']),
  ];
  const missing = Object.keys(facts).filter((n) => facts[n] === null);
  const unknown = bars === null ? { reason: evidence.reason, whyDetail: null } : fundWindow.why ? { reason: fundWindow.why, whyDetail: fundWindow.whyDetail } : missing.length > 0 ? { reason: 'missing_fact', whyDetail: null } : null;
  const reason = unknown ? unknown.reason : dv1ReasonOf(checks);
  const found = reason === null;
  return {
    ruleSet: dv1RuleSet(),
    asOf: evidence.asOf ?? null,
    basis: evidence.basis ?? null,
    source: evidence.source ?? null,
    sourceMeta: evidence.sourceMeta ?? null,
    evidenceClass: { bars: evidence.evidenceClass?.bars ?? null, verdict: 'derived' },
    evidence: {
      bars: { count: bars === null ? 0 : bars.length, newest: bars === null ? null : bars[0].date, oldest: bars === null ? null : bars[bars.length - 1].date },
      windows: {
        prior: spanOf(bars, 1, 1), average: today.evidence.windows.smaSlow, averagePrior: before.evidence.windows.smaSlow, range: today.evidence.windows.atr,
        high: today.evidence.windows.swing, strength: spanOf(bars, 0, back), then: spanOf(bars, back, back),
      },
      highOn: today.evidence.swingHigh.date,
      fund: { symbol: fundWindow.fund, why: fundWindow.why },
    },
    facts,
    missing,
    checks,
    ...(evidence.ok ? {} : { refusal: { reason: evidence.reason, detail: evidence.detail ?? null, expected: evidence.expected ?? null } }),
    verdict: unknown ? 'unknown' : found ? 'valid' : 'invalid',
    reason,
    whyDetail: unknown ? unknown.whyDetail : null,
    pattern: found ? DV1_PATTERN : null,
    patternsSatisfied: found ? [DV1_PATTERN] : [],
  };
}

/** What the rows were judged by: the setup's version and its windows. */
export const dv1RuleSet = () => ({ setupVersion: DV1_SETUP_VERSION, windows: { ...DV1_WINDOWS } });

function judge({ symbol, session, history, fundHistory, nights }) {
  const { evidence, answers } = windowEvidenceFor({ symbol, session, history, nights, minBars: DV1_SESSIONS });
  return { evidence, entry: evaluateDv1Entry({ evidence, fundWindow: fundWindowOf({ symbol, session, fundHistory, nights }) }), answers };
}

/** Every check that does not hold, whichever kind it makes. */
const failedChecksOf = (entry) => entry.checks.filter((c) => c.result === false).map((c) => ({ id: c.id, pattern: DV1_PATTERN }));

/** The readings, by their fixed names (row.js): [name, the fact, its window]. */
const NUMBERS = Object.freeze([
  ['dv1/close', 'C', null],
  ['dv1/close_prior', 'C_prior', 'prior'],
  ['dv1/sma50', 'SMA_slow', 'average'],
  ['dv1/sma50_prior', 'SMA_slow_prior', 'averagePrior'],
  ['dv1/atr14', 'ATR', 'range'],
  ['dv1/high20_prior', 'swingHigh', 'high'],
  ['dv1/close_20ago', 'C_then', 'then'],
  ['dv1/move20', 'move', 'strength'],
  ['dv1/fund_close', 'fundC', null],
  ['dv1/fund_close_20ago', 'fundC_then', 'then'],
  ['dv1/fund_move20', 'fundMove', 'strength'],
  ['dv1/ratio_change20', 'ratioChange', 'strength'],
]);
const numbersOf = (entry) => NUMBERS.map(([name, fact, window]) => [name, entry.facts[fact], window, FUND_FACTS.includes(fact) ? entry.evidence.fund.why : null]);

/** The Diversifier's rules (row.js says what each is). */
export const DV1 = Object.freeze({
  family: DV1_FAMILY, sessions: DV1_SESSIONS, levelsRule: AVERAGE_LEVELS_RULE,
  judge, failedChecksOf, levelsFor: averageLevelsFor, numbersOf, versions: () => versionsOf({ ruleSet: dv1RuleSet(), levelsRule: AVERAGE_LEVELS_RULE }),
});
