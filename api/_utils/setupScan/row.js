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
//                 trusted is null with why, never a number: a reading across a split or a listed date is not one
//   reserved      named and null: the market and sector stamp (task 5.5), the report inside the hold
//
// FROZEN AS COMPUTED (rule 7): the row is a function of what it is handed, the time included, and night.js never makes one
// for an id already held.

import { copyData } from '../setupEvaluator/evidenceValues.js';
import { describeRuleSet } from '../setupEvaluator/thresholds.js';
import { LEVELS_RULE } from '../../../src/components/Research/ChartRead/setupLevels.js';
import { NOT_TRUSTED_VERSION, notTrustedIn } from '../corporateActionsNotTrusted.js';
import { COLLECTIONS, kindOf, LIST_VERSION, sectorFundOf, sectorIdOf } from './source.js';
import { FAMILY, SCAN_VERSION, SCHEMA_VERSION } from './constants.js';
import { evidenceFor } from './rows.js';
import { gateOf } from './gate.js';
import { levelsFor } from './levels.js';

/** The id of a stock's row for a night, and of its case when the row is a setup. */
export const idOf = (session, symbol) => `${session}_${symbol}_${FAMILY}`;

/** The versions every row and case carries: a rule change is a new version beside the old rows. */
export function scanVersions() {
  return { version: SCAN_VERSION, ruleSet: { ...describeRuleSet() }, levelsRule: LEVELS_RULE, listVersion: LIST_VERSION, notTrustedVersion: NOT_TRUSTED_VERSION };
}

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

/** The evaluator's numbers by name: [name, the value, the name of the window it was computed on (null: the session alone)]. */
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

/** The copied facts' numbers by name: [name, the fact, the field that holds the number]. */
const FACT_READINGS = Object.freeze([
  ['facts/swing14', 'swingRank', 'swing'],
  ['facts/swing_rank', 'swingRank', 'value'],
  ['facts/dollar_volume20', 'liquidityTier', 'dollarVolume'],
  ['facts/liquidity_tier', 'liquidityTier', 'tier'],
  ['facts/sector_fund_move', 'sectorFund', 'move'],
]);

function readingsOf({ session, entry, gate, facts }) {
  const out = {};
  const put = (name, value, window, why) => {
    const w = { from: window?.from ?? null, to: window?.to ?? null };
    out[name] = value === null || why ? { value: null, ...w, why: why ?? 'missing_fact' } : { value, ...w };
  };
  // the evaluator's own unknown keeps the numbers it has; any other "could not be judged" withholds them all
  const withheld = gate.whyBy && gate.whyBy !== 'evaluator' ? gate.why : null;
  for (const [name, value, window] of evaluatorNumbersOf(entry)) {
    put(name, value, window === null ? { from: session, to: session } : entry.evidence.windows[window], withheld);
  }
  for (const [name, fact, field] of FACT_READINGS) {
    const f = facts[fact];
    put(name, f.ok ? f[field] : null, f.window, f.ok ? (facts.notTrusted.includes(fact) ? 'not_trusted' : null) : f.reason);
  }
  return out;
}

/**
 * One stock's row for one night.
 * @param {object} a
 * @param {string} a.session a session of the calendar
 * @param {string} a.symbol a stock of the list (a fund has no row)
 * @param {object} a.history the stock's kept history (source.js historyOf)
 * @param {Map|null} a.nights session → the night's document with its `splits`
 * @param {object|null} a.facts 5.1's facts for the stock and night, or null
 * @param {'stored'|'computed'|null} a.factsSource where they came from
 * @param {string} a.computedAt when the caller computes it (ISO): no clock is read here
 * @param {boolean} a.reconstruction true for a past night computed later
 */
export function rowOf({ session, symbol, history, nights, facts = null, factsSource = null, computedAt, reconstruction }) {
  if (kindOf(symbol) !== 'stock') throw new TypeError(`setupScan row: ${symbol} is not a stock of the list`);
  if (typeof computedAt !== 'string' || typeof reconstruction !== 'boolean') throw new TypeError('setupScan row: `computedAt` and `reconstruction` are the caller\'s to say');
  const { evidence, entry, answers } = evidenceFor({ symbol, session, history, nights });
  const gate = gateOf({ symbol, evidence, entry, answers });
  const factsCopy = factsCopyOf({ facts, source: factsSource, session, symbol });
  return {
    schemaVersion: SCHEMA_VERSION,
    id: idOf(session, symbol),
    session,
    symbol,
    sectorId: sectorIdOf(symbol),
    sectorFund: sectorFundOf(symbol),
    scan: scanVersions(),
    ...gate,
    entry,
    ...levelsFor({ answer: gate.answer, entry, session, symbol }),
    facts: factsCopy,
    readings: readingsOf({ session, entry, gate, facts: factsCopy }),
    reserved: { marketStamp: null, sectorStamp: null, reportInHold: null },
    computedAt,
    reconstruction,
  };
}
