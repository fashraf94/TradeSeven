// api/_utils/setupScan/row.js
//
// Beta task 5.2, session 1 — ONE NIGHT'S ROW FOR ONE STOCK (Phase 0, question 5), pure. Every stock of the list gets one,
// whatever the answer. A row is a record: no score, no "buy", no recommendation (rule 10).
//
//   answer        'setup' | 'nothing_yet' | 'not_judged', with its detail (gate.js)
//   entry         the evaluator's record as computed, whole (ruling R-7). It is there even when the row says "could not be
//                 judged": what the evaluator said about those bars is then no answer
//   levels        setupLevels.js's own, for a setup with Pullback and Resume among its patterns; else null with why
//   facts         the night's facts of task 5.1, copied as they are, with the id of their stored document
//   readings      name → { value, from, to }: the night's numbers under fixed names, each with the dates it was computed
//                 on, so a later setup written as data can read them without computing them again. One that cannot be
//                 trusted is null with why, never a number. The evaluator's numbers (tf1/…) are on raw prices, so across a
//                 split or a listed date they are withheld. Task 5.1's (facts/…) are its own, restated by it where a split
//                 has a stored ratio: such a one says so (`restated`, each split's date and ratio). One on a listed date is
//                 withheld, and so is one across a stored split that 5.1 did not restate (one dated on a day with no
//                 session): the stock's, or the sector fund's for the fund's own move
//   reserved      named and null: the market and sector stamp (task 5.5), the report inside the hold, with why
//
// FROZEN AS COMPUTED (rule 7): the row is a function of what it is handed, the time included, and night.js never makes one
// for an id already held.
//
// EVERY FAMILY'S ROW IS THIS ROW (session 4). What a family says for itself is its rules, one object: TF1 below, DV1 in
// dv1.js. The rest, the gate and its order, the facts, the readings' withholding and the shape, is the same for all.
//   family          the suffix of the ids
//   sessions        how many sessions its window holds: the nights a night waits for
//   levelsRule      the rule its levels name
//   judge           { symbol, session, history, fundHistory, nights } → { evidence, entry, answers }: the stock's window through
//                   the adapter, and the family's record of it. A record has checks, verdict ('valid', 'invalid', 'unknown'),
//                   reason, missing, pattern, patternsSatisfied and evidence.windows, on a refusal too
//   failedChecksOf  the record's failed checks, for its reason
//   levelsFor       the levels of the answer, or null with why
//   numbersOf       the record's numbers for the readings: [name, value, its window's name (null: the session alone), why it is
//                   missing (optional)]
//   versions        what its rows and cases were made by

import { copyData } from '../setupEvaluator/evidenceValues.js';
import { describeRuleSet } from '../setupEvaluator/thresholds.js';
import { MIN_COMPLETED_BARS } from '../setupEvaluator/thresholds.js';
import { LEVELS_RULE } from '../../../src/components/Research/ChartRead/setupLevels.js';
import { NOT_TRUSTED_VERSION, notTrustedIn } from '../corporateActionsNotTrusted.js';
import { COLLECTIONS, kindOf, LIST_VERSION, sectorFundOf, sectorIdOf } from './source.js';
import { EARNINGS_WHY, FAMILY, SCAN_VERSION, SCHEMA_VERSION } from './constants.js';
import { evidenceFor, exactSplitsIn } from './rows.js';
import { gateOf, tf1FailedChecksOf } from './gate.js';
import { levelsFor } from './levels.js';

/** The id of a stock's row for a night, and of its case when the row is a setup. */
export const idOf = (session, symbol, family = FAMILY) => `${session}_${symbol}_${family}`;

/** The versions every row and case of a family carries: a rule change is a new version beside the old rows. */
export const versionsOf = ({ ruleSet, levelsRule }) => ({ version: SCAN_VERSION, ruleSet, levelsRule, listVersion: LIST_VERSION, notTrustedVersion: NOT_TRUSTED_VERSION });
/** `tf1`'s. */
export const scanVersions = () => versionsOf({ ruleSet: { ...describeRuleSet() }, levelsRule: LEVELS_RULE });

const FACT_SOURCES = Object.freeze(['stored', 'computed']);
/** The facts of task 5.1 a row copies (its own names). */
export const ROW_FACTS = Object.freeze(['swingRank', 'liquidityTier', 'sectorFund']);

/**
 * The night's facts as the row keeps them. `facts`: 5.1's facts for the stock and night, from its stored document or from
 * its own functions (ruling R-8), or null when none is held. `notTrusted` names each copied fact whose own window touches
 * a listed date: 5.1 froze it before the list existed, and it is not to be used as a real move.
 */
function factsCopyOf({ facts, source, session, symbol }) {
  if (facts && !FACT_SOURCES.includes(source)) throw new TypeError('setupScan row: facts are handed in with their source, stored or computed');
  if (facts && !ROW_FACTS.every((n) => facts[n])) throw new TypeError(`setupScan row: ${symbol}'s facts are handed in as 5.1's own facts by name, not as the document that holds them`);
  for (const n of ROW_FACTS) if (facts?.[n]?.window && facts[n].window.to !== session) throw new TypeError(`setupScan row: ${symbol}'s ${n} is ${facts[n].window.to}'s, not ${session}'s`);
  const copied = Object.fromEntries(ROW_FACTS.map((n) => [n, facts?.[n] ? copyData(facts[n]) : { ok: false, reason: 'facts_not_held' }]));
  const touches = (n) => {
    const w = copied[n].window;
    return Boolean(w && notTrustedIn(n === 'sectorFund' ? copied[n].fund : symbol, w.from, w.to));
  };
  return {
    source: facts ? source : null,
    storedAs: source === 'stored' && facts ? { collection: COLLECTIONS.facts, id: `${session}_${symbol}` } : null,
    ...copied,
    notTrusted: ROW_FACTS.filter((n) => copied[n].ok && touches(n)),
  };
}

/** `tf1`'s numbers by name: [name, the value, the name of the window it was computed on (null: the session alone)]. */
function evaluatorNumbersOf(entry) {
  const fact = (n) => entry.factsUsed[n].value;
  const side = (id, which) => entry.checks.find((c) => c.id === id)[which];
  return [
    ['tf1/close', fact('C'), null],
    ['tf1/sma20', fact('SMA_fast'), 'smaFast'],
    ['tf1/sma50', fact('SMA_slow'), 'smaSlow'],
    ['tf1/sma50_5ago', fact('SMA_slow_5ago'), 'smaSlowPrior'],
    ['tf1/high20_prior', fact('swingHigh'), 'swing'],
    ['tf1/low20_prior', fact('swingLow'), 'swing'],
    ['tf1/atr14', fact('ATR'), 'atr'],
    ['tf1/volume', fact('V'), null],
    ['tf1/volume_avg20_prior', fact('V_avg'), 'volumeAvg'],
    ['tf1/low3_min', side('pullback_touch', 'lhs'), 'pullbackTouch'],
    ['tf1/extension_guard', side('extension', 'rhs'), 'smaFast'],
    ['tf1/volume_floor', side('breakout_volume', 'rhs'), 'volumeAvg'],
  ];
}

/** The Trend Follower's rules (see the header): the evaluator's and the Chart view's own, called. */
export const TF1 = Object.freeze({
  family: FAMILY, sessions: MIN_COMPLETED_BARS, levelsRule: LEVELS_RULE,
  judge: evidenceFor, failedChecksOf: tf1FailedChecksOf, levelsFor, numbersOf: evaluatorNumbersOf, versions: scanVersions,
});

/** The copied facts' numbers by name: [name, the fact, the field that holds the number]. */
const FACT_READINGS = Object.freeze([
  ['facts/swing14', 'swingRank', 'swing'],
  ['facts/swing_rank', 'swingRank', 'value'],
  ['facts/dollar_volume20', 'liquidityTier', 'dollarVolume'],
  ['facts/liquidity_tier', 'liquidityTier', 'tier'],
  ['facts/sector_fund_move', 'sectorFund', 'move'],
]);

function readingsOf({ session, history, fundHistory, entry, gate, facts, rules }) {
  const out = {};
  const put = (name, value, window, why, restated = []) => {
    const w = { from: window?.from ?? null, to: window?.to ?? null };
    out[name] = value === null || why ? { value: null, ...w, why: why ?? 'missing_fact' } : { value, ...w };
    if (restated.length > 0) out[name].restated = restated.map(({ date, ratio }) => ({ date, ratio }));
  };
  // the evaluator's own unknown keeps the numbers it has; any other "could not be judged" withholds them all
  const withheld = gate.whyBy && gate.whyBy !== 'evaluator' ? gate.why : null;
  for (const [name, value, window, why = null] of rules.numbersOf(entry)) {
    put(name, value, window === null ? { from: session, to: session } : entry.evidence.windows[window], withheld ?? why);
  }
  const missed = (h, f) => h !== null && exactSplitsIn(h, f.window.from, f.window.to).some((s) => !(f.restated ?? []).some((r) => r.date === s.date));
  const doubt = (fact, f) => (facts.notTrusted.includes(fact) ? 'not_trusted' : missed(fact === 'sectorFund' ? fundHistory : history, f) ? 'split_in_window' : null);
  for (const [name, fact, field] of FACT_READINGS) {
    const f = facts[fact];
    put(name, f.ok ? f[field] : null, f.window, f.ok ? doubt(fact, f) : f.reason, f.restated);
  }
  return out;
}

/**
 * One stock's row for one night.
 * @param {object} a
 * @param {string} a.session a session of the calendar
 * @param {string} a.symbol a stock of the list (a fund has no row)
 * @param {object} a.history the stock's kept history (source.js historyOf)
 * @param {object|null} a.fundHistory its sector fund's, for the splits the fund's move may rest on; null when not at hand
 * @param {Map|null} a.nights session → the night's document with its `splits`
 * @param {object|null} a.facts 5.1's facts for the stock and night, or null
 * @param {'stored'|'computed'|null} a.factsSource where they came from
 * @param {string} a.computedAt when the caller computes it (ISO): no clock is read here
 * @param {boolean} a.reconstruction true for a past night computed later
 * @param {object} [a.rules] the family's (see the header)
 */
export function rowOf({ session, symbol, history, fundHistory = null, nights, facts = null, factsSource = null, computedAt, reconstruction, rules = TF1 }) {
  if (kindOf(symbol) !== 'stock') throw new TypeError(`setupScan row: ${symbol} is not a stock of the list`);
  if (typeof computedAt !== 'string' || typeof reconstruction !== 'boolean') throw new TypeError('setupScan row: `computedAt` and `reconstruction` are the caller\'s to say');
  if (fundHistory && fundHistory.symbol !== sectorFundOf(symbol)) throw new TypeError(`setupScan row: ${symbol} was handed another fund's bars`);
  const { evidence, entry, answers } = rules.judge({ symbol, session, history, fundHistory, nights });
  const gate = gateOf({ symbol, history, evidence, entry, answers, failedChecksOf: rules.failedChecksOf });
  const factsCopy = factsCopyOf({ facts, source: factsSource, session, symbol });
  return {
    schemaVersion: SCHEMA_VERSION,
    id: idOf(session, symbol, rules.family),
    session,
    symbol,
    sectorId: sectorIdOf(symbol),
    sectorFund: sectorFundOf(symbol),
    scan: rules.versions(),
    ...gate,
    entry,
    ...rules.levelsFor({ answer: gate.answer, entry, session, symbol }),
    facts: factsCopy,
    readings: readingsOf({ session, history, fundHistory, entry, gate, facts: factsCopy, rules }),
    reserved: { marketStamp: null, sectorStamp: null, reportInHold: null, reportInHoldWhy: reconstruction ? EARNINGS_WHY.past : EARNINGS_WHY.live },
    computedAt,
    reconstruction,
  };
}
