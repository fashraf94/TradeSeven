// api/_utils/planChecks/source.js
//
// Beta task 3.2 — THE CHECK'S ONE DOOR TO THE NIGHTLY PRICES (api/_utils/dailyBars/; its import guard names this file,
// ruling 15 of 22 Dec 2026). Session 1 holds the pure half: how a stored split restates a price, by the library's own
// rule (dailyBars/splits.js restateBars: a bar dated before a split's date is divided by its ratio), called, not
// copied. Session 2 adds the reads of the stored closes and facts to this same file. Pure: no clock, no store.
//
// The comparison of a close with a level is made in exact decimals (the evidence helpers the nightly facts use), so a
// close exactly at a restated level reads as "at", never as a cent above or below by a rounding of doubles.

import { restateBars } from '../dailyBars/splits.js';
import { toDecimal, multiplyDecimal, compareDecimal } from '../setupEvaluator/evidenceValues.js';

const byNewest = (a, b) => (a < b ? 1 : a > b ? -1 : 0);

/**
 * Each day's factor against the newest day's basis: the product of the ratios of the exact splits dated after it
 * (restateBars' own `factor`). `days`: ISO days; `exactSplits`: `{ date, ratio }` each. A map of day → factor.
 */
export function splitFactorsOf(days, exactSplits) {
  const list = [...new Set(days)].sort(byNewest);
  const bars = restateBars(list.map((date) => ({ date, open: 1, high: 1, low: 1, close: 1, volume: null })), exactSplits);
  return new Map(bars.map((b) => [b.date, b.factor]));
}

/**
 * A close of one day against a level set on an earlier day, each in its own day's basis: −1, 0 or 1 as the close is
 * below, at or above the level restated to the close's day. Exact: close × levelFactor against level × closeFactor.
 */
export function compareCloseToLevel({ close, closeFactor, level, levelFactor }) {
  const left = multiplyDecimal(toDecimal(close), toDecimal(levelFactor));
  const right = multiplyDecimal(toDecimal(level), toDecimal(closeFactor));
  return compareDecimal(left, right);
}

/** A price of an earlier day said in a later day's basis (for a record or a line; the decision is compareCloseToLevel's). */
export const restatedTo = ({ price, priceFactor, toFactor }) => (price * toFactor) / priceFactor;
