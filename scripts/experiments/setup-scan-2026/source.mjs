// scripts/experiments/setup-scan-2026/source.mjs
//
// Beta task 5.2, session 2, THE 2026 MEASUREMENT: its one door to the repository, and its scope. Every function and
// constant of the nightly prices (task 5.1), the setup scan (session 1), the 228's stored records and the card count that
// this experiment uses is named here and nowhere else, so the import guards name one file. All of it is called as it is.
//
// THE SCOPE is fixed: every session from 2 Jan to 18 Dec 2026 and the list of 21 Dec 2026. checkScope stops anything that
// would run on another list or calendar. The last night is the fence's own constant (fence.js MEASUREMENT_LAST_NIGHT).
//
// WHAT MAY BE READ is written here as two plans, each a list of { collection, ids, fields }: the snapshot of the kept
// prices, and the 228's records for the parity count. The reader (live.mjs) reads a document of a plan or nothing.

import { ALL_TICKERS } from '../../../api/_utils/rankingConfig.js';
import { COLLECTIONS, FIRST_SESSION } from '../../../api/_utils/dailyBars/constants.js';
import { sessionsBack } from '../../../api/_utils/dailyBars/facts.js';
import { computeNightFacts, readHistories, readNightAnswers } from '../../../api/_utils/dailyBars/factsRun.js';
import { KEPT_SYMBOLS, LIST_STOCKS, LIST_VERSION, MARKET_FUNDS, SECTOR_FUNDS, sectorFundOf } from '../../../api/_utils/dailyBars/list.js';
import { SPLIT_RATIO_JUMP } from '../../../api/_utils/setupEvaluator/dailyBarsAdapter.js';
import { compareDecimal, multiplyDecimal, subtractDecimal, toDecimal } from '../../../api/_utils/setupEvaluator/evidenceValues.js';
import { describeRuleSet, MIN_COMPLETED_BARS } from '../../../api/_utils/setupEvaluator/thresholds.js';
import { evaluateTfEntry } from '../../../api/_utils/setupEvaluator/tfSetupV1.js';
import { ruleKeyOf, snapshotIdOf } from '../../../api/_utils/setupEvidence/key.js';
import { stateOf } from '../../../api/_utils/setupScan/case.js';
import { CT1, CT1_SESSIONS, evaluateCt1Entry } from '../../../api/_utils/setupScan/ct1.js';
import { DV1_FUND_SESSIONS, DV1_SESSIONS } from '../../../api/_utils/setupScan/dv1.js';
import { FAMILIES } from '../../../api/_utils/setupScan/families.js';
import { MEASUREMENT_LAST_NIGHT, OUTCOME_LAST_BAR, OUTCOME_LAST_SIGNAL, stageBInputOf } from '../../../api/_utils/setupScan/fence.js';
import { gateOf } from '../../../api/_utils/setupScan/gate.js';
import { planNight } from '../../../api/_utils/setupScan/night.js';
import { DAILY_OPEN_PROXY } from '../../../api/_utils/setupScan/priceSources.js';
import { ROW_FACTS } from '../../../api/_utils/setupScan/row.js';
import { evidenceFor, windowEvidenceFor } from '../../../api/_utils/setupScan/rows.js';
import { stageB } from '../../../api/_utils/setupScan/stageB.js';
import { evaluateCards, needOf, trendOf } from '../card-coverage-count/cards.mjs';
import { checkedWindow, fundAt, readerAt } from '../card-coverage-count/windows.mjs';

export {
  computeNightFacts, CT1_SESSIONS, DV1_FUND_SESSIONS, DV1_SESSIONS, readHistories, readNightAnswers, sectorFundOf, evaluateCt1Entry, evaluateTfEntry, stateOf, MEASUREMENT_LAST_NIGHT,
  OUTCOME_LAST_BAR, OUTCOME_LAST_SIGNAL, stageBInputOf, gateOf, planNight, DAILY_OPEN_PROXY, ROW_FACTS, evidenceFor, windowEvidenceFor, stageB, SPLIT_RATIO_JUMP, COLLECTIONS,
  compareDecimal, multiplyDecimal, subtractDecimal, toDecimal,
};

/** The register's families by name (session 4), and each one's own plan of a night: `tf1`'s is planNight itself. */
export const FAMILY_NAMES = Object.freeze(FAMILIES.map((f) => f.family));
export const planOfFamily = (family) => FAMILIES.find((f) => f.family === family).plan;

/** The sessions an evaluator's window holds. */
export const WINDOW_SESSIONS = MIN_COMPLETED_BARS;

/** Every session from the first one kept to the last night of the measurement, oldest first. */
export const SESSIONS = Object.freeze(sessionsBack(MEASUREMENT_LAST_NIGHT, 366).reverse());
export const STOCKS = LIST_STOCKS;
export const GAME_STOCKS = Object.freeze([...ALL_TICKERS]);
export const FUNDS = Object.freeze([...SECTOR_FUNDS, ...MARKET_FUNDS]);
/** The first session the sweep kept the 228's records for (docs/audits/20261117_SETUP_FREQUENCY_COUNT.md). */
export const PARITY_FIRST_SESSION = '2026-11-16';
export const PARITY_SESSIONS = Object.freeze(SESSIONS.filter((d) => d >= PARITY_FIRST_SESSION));
/** Above this many documents the parity read is not asked for: the founder rules first (the go of 22 Dec 2026, section 3). */
export const PARITY_READ_LIMIT = 10_000;
/** The database project the nightly prices were kept in (docs/audits/20261217_BUILD_NIGHTLY_BARS_SESSION2.md, run stop 2). */
export const PROJECT = Object.freeze({ id: 'tradeseven', variable: 'FIREBASE_PROJECT_ID' });
export const CREDENTIAL_NAMES = Object.freeze([PROJECT.variable, 'FIREBASE_CLIENT_EMAIL', 'FIREBASE_PRIVATE_KEY']);

/** What the card count of 21 Dec 2026 found on the same nights (docs/audits/20261221_CARD_COVERAGE_COUNT.md). */
export const CARD_COUNT = Object.freeze({ stockNights: 599_967, readable: 457_930, valid: 45_356 });
/** Its card 5, the Diversifier's pattern, on the game's stocks: stock-nights it could read, fires, median a night. */
export const CARD_FIVE = Object.freeze({ readable: 43_900, found: 1_002, median: 4 });
/**
 * Its card 17, the Contrarian's pattern, on the game's stocks: the same three, and the fires of the card's two controls,
 * `17v` (no volume check) and `17l` (the volume at or under 1.2 times its average).
 */
export const CARD_SEVENTEEN = Object.freeze({ readable: 50_800, found: 900, median: 2, '17v': 2_696, '17l': 1_796 });
/** The sessions the count's card 17 reads, by the count's own table: 21, where this scan's family reads `tf1`'s 55. */
export const CARD_SEVENTEEN_SESSIONS = needOf('17');

const EXPECTED = Object.freeze({ sessions: 243, stocks: 2_469, kept: 2_485, game: 228, list: 'b30e8feb106b', ruleKey: 'tf-setup-v1.26f3f411b566.tf-setup-v1~sem-1', paritySessions: 24 });

/** Throws unless the calendar, the list and the rule set are the ones this measurement was planned on. */
export function checkScope() {
  const got = { sessions: SESSIONS.length, stocks: STOCKS.length, kept: KEPT_SYMBOLS.length, game: GAME_STOCKS.length, list: LIST_VERSION, ruleKey: ruleKeyOf(describeRuleSet()), paritySessions: PARITY_SESSIONS.length };
  for (const [k, want] of Object.entries(EXPECTED)) if (got[k] !== want) throw new Error(`setup-scan-2026: the scope changed: ${k} is ${got[k]}, not ${want}`);
  if (SESSIONS[0] !== FIRST_SESSION || SESSIONS[SESSIONS.length - 1] !== '2026-12-18') throw new Error('setup-scan-2026: the scope changed: the first or last session');
  return got;
}

const YEARS = [...new Set(SESSIONS.map((d) => d.slice(0, 4)))];

/** The snapshot of the kept prices: everything the measurement needs, once. */
export const SNAPSHOT_PLAN = Object.freeze([
  Object.freeze({ collection: COLLECTIONS.bars, ids: Object.freeze(KEPT_SYMBOLS.flatMap((s) => YEARS.map((y) => `${s}_${y}`))), fields: Object.freeze(['symbol', 'bars', 'splits']) }),
  Object.freeze({ collection: COLLECTIONS.nights, ids: SESSIONS, fields: Object.freeze(['session', 'status', 'reason', 'splits', 'facts.status', 'lacked', 'list', 'keptBy', 'file.fetchedAt']) }),
  Object.freeze({ collection: COLLECTIONS.splitFiles, ids: SESSIONS, fields: Object.freeze(['rejected', 'splits']) }),
]);

export const parityIdOf = (session, symbol) => snapshotIdOf({ session, symbol, ruleSet: describeRuleSet() });
/** The 228's stored records for the sessions the sweep has kept, by id: one that was never stored counts as a read too. */
export const PARITY_PLAN = Object.freeze([
  Object.freeze({
    collection: 'setupEvidence',
    ids: Object.freeze(PARITY_SESSIONS.flatMap((d) => GAME_STOCKS.map((s) => parityIdOf(d, s)))),
    fields: Object.freeze(['schemaVersion', 'key', 'status', 'evidence', 'entry', 'refusal', 'capturedAt']),
  }),
]);
export const docsOf = (plan) => plan.reduce((n, p) => n + p.ids.length, 0);

/**
 * What the card count said of one stock and night: its own window (restated by stored splits, its six disputed spans set
 * apart) and its own trend reading, called. `readable`: its window held. `why`: its refusal's reason.
 */
export function cardCountOf(history, session, nights) {
  const w = checkedWindow(history, session, MIN_COMPLETED_BARS, nights);
  const { entry } = trendOf(w);
  return { readable: w.ok, verdict: entry.verdict, why: w.ok ? null : w.reason };
}

/**
 * The card count's card 5 for one night: symbol → its own answer, by its own functions, called. `data` is the count's own
 * shape: `{ sessions, history, nights }`. No rank is handed in: the cards that need one say so, and card 5 does not.
 * @returns {(symbol: string) => { missing: string }|{ fire: false }|{ fire: true, valid: boolean, ordered: boolean, qualifies: boolean, stop: number, target: number|null, test: object }}
 */
export function cardFiveOn(data, session) {
  const i = data.sessions.indexOf(session);
  const funds = new Map();
  const fundOf = (symbol) => {
    const f = sectorFundOf(symbol);
    if (!funds.has(f)) funds.set(f, fundAt(readerAt(data, f, i)));
    return funds.get(f);
  };
  return (symbol) => evaluateCards(readerAt(data, symbol, i), { fund: fundOf(symbol) }).out['5'];
}

/** The third family's own levels of an answer and its record (levels.js, through the family's rules): called, never worked out here. */
export const ct1LevelsFor = (a) => CT1.levelsFor(a);

/**
 * The card count's card 17 and its two controls for one night: symbol → the count's own three answers, by its own functions,
 * called. Nothing is handed in beside the stock's own prices: card 17 reads no fund and no rank.
 * @returns {(symbol: string) => { card: object, loose: object, literal: object }} card 17, `17v` and `17l`, each in cardFiveOn's shape
 */
export function cardSeventeenOn(data, session) {
  const i = data.sessions.indexOf(session);
  return (symbol) => {
    const { out } = evaluateCards(readerAt(data, symbol, i), {});
    return { card: out['17'], loose: out['17v'], literal: out['17l'] };
  };
}
