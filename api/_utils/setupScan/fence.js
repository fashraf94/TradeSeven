// api/_utils/setupScan/fence.js
//
// Beta task 5.2, session 1 — THE DATE FENCE (Astra's ruling of 21 Dec 2026, the build prompt's question 9), pure. How often
// setups appear is a count and may cover every stored night. So may the stop band at the signal close: it is a reading of
// that night, spends no outcome evidence, stays descriptive and is never used to tune the band. What happened after a setup
// is an outcome, and outcomes are fenced:
//
//   setups found through 20 Aug 2026   may be followed, on bars through 8 Sep 2026 and none later (the last of them is
//                                      due 4 Sep and sold 8 Sep)
//   9 to 24 Sep 2026                   a gap that is not read for outcomes
//   25 Sep to 18 Dec 2026              reserved for one later check of one frozen proposal; this task never reads an
//                                      outcome in it
//   setups found after 18 Dec 2026     new data: their endings come as they come
//
// TWO LOCKS, EITHER ENOUGH ALONE. (1) Everything that reads an outcome (the fill check and the walk, ending.js) asks
// `assertOutcomeAllowed` first, which throws for any setup found from 21 Aug to 18 Dec, whoever calls, and throws when any
// bar or price handed to it is dated after the fence. (2) The measurement's outcome stage (stageB.js) is handed an input
// built here: the setups through 20 Aug only, and copies of the bars, splits and nights through 8 Sep only.

import { historyOf } from './source.js';

/** The last signal whose outcome may be read in the measurement. */
export const OUTCOME_LAST_SIGNAL = '2026-08-20';
/** The last bar, price, split or night an outcome of the measurement may read. */
export const OUTCOME_LAST_BAR = '2026-09-08';
export const OUTCOME_GAP = Object.freeze({ from: '2026-09-09', to: '2026-09-24' });
export const OUTCOME_RESERVED = Object.freeze({ from: '2026-09-25', to: '2026-12-18' });
/** The last night the measurement counts: live nights after it are the nightly job's. */
export const MEASUREMENT_LAST_NIGHT = OUTCOME_RESERVED.to;

export class OutcomeFenceError extends Error {
  constructor(message) {
    super(`setupScan fence: ${message}`);
    this.name = 'OutcomeFenceError';
  }
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * May the outcome of a setup found on `signalSession` be read? `{ lastBar }` when it may (null: no last bar, new data), or
 * null when it may not. A date this file cannot read may not.
 */
export function outcomeWindowOf(signalSession) {
  if (typeof signalSession !== 'string' || !DATE_RE.test(signalSession)) return null;
  if (signalSession <= OUTCOME_LAST_SIGNAL) return { lastBar: OUTCOME_LAST_BAR };
  if (signalSession > OUTCOME_RESERVED.to) return { lastBar: null };
  return null;
}

/** Throws unless the outcome may be read and every date in `dates` is inside the fence. Returns the last bar allowed, or null. */
export function assertOutcomeAllowed(signalSession, dates) {
  const window = outcomeWindowOf(signalSession);
  if (window === null) throw new OutcomeFenceError(`no outcome is read for a setup found on ${signalSession}`);
  if (window.lastBar !== null) {
    for (const d of dates) if (!(d <= window.lastBar)) throw new OutcomeFenceError(`an outcome was handed ${d}, after ${window.lastBar}`);
  }
  return window.lastBar;
}

/** A kept bar's fields an outcome may read: its own session's, never the vendor's adjusted close, which later actions move. */
const BAR_FIELDS_READ = Object.freeze(['date', 'open', 'high', 'low', 'close', 'volume', 'fetchedAt', 'source']);

/** A copy of a history with no bar and no split after `lastBar`. */
export function cutHistory(history, lastBar) {
  const bars = [...history.byDate.values()].filter((b) => b.date <= lastBar).map((b) => Object.fromEntries(BAR_FIELDS_READ.map((f) => [f, b[f] ?? null])));
  const splits = [...history.exact.values()].filter((s) => s.date <= lastBar).map((s) => ({ ...s }));
  return historyOf({ symbol: history.symbol, bars, splits, heldBefore: history.heldBefore });
}

/**
 * The outcome stage's whole input, built once from the measurement's snapshot: the setups through 20 Aug, the histories
 * they and their sector funds need, and the nights, all cut at 8 Sep. Nothing later is in what it returns.
 * @param {{ cases: object[], histories: Map<string, object>, nights: Map<string, object> }} a
 */
export function stageBInputOf({ cases, histories, nights }) {
  const kept = cases.filter((c) => c.signalSession <= OUTCOME_LAST_SIGNAL);
  const symbols = new Set(kept.flatMap((c) => [c.symbol, c.sectorFund]));
  return {
    cases: kept,
    histories: new Map([...histories].filter(([s]) => symbols.has(s)).map(([s, h]) => [s, cutHistory(h, OUTCOME_LAST_BAR)])),
    nights: new Map([...nights].filter(([d]) => d <= OUTCOME_LAST_BAR)),
  };
}
