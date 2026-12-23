// api/_utils/planChecks/source.js
//
// Beta task 3.2 — THE CHECK'S ONE DOOR TO THE NIGHTLY PRICES (api/_utils/dailyBars/; its import guard names this file,
// ruling 15 of 22 Dec 2026). Session 1 holds the pure half: how a stored split restates a price, by the library's own
// rule (dailyBars/splits.js restateBars: a bar dated before a split's date is divided by its ratio), called, not
// copied. Session 2 adds the reads of the stored closes and facts to this same file. Pure: no clock, no store.
//
// THE LEVEL IS A CENT VALUE. The form sets a level to the cent. After a split the restated level is rounded to the
// cent again, half up, and that cent level is the one a close is tested against and the one the line shows, so a close
// exactly on it reads "at" in both. The arithmetic is exact integers on the numbers' decimal forms (the evidence
// helpers the nightly facts use): a ratio the vendor stores as a rounded number (1 for 3 is 0.333…) lands on the
// same cent as the true ratio would.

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
 * A level set on an earlier day, said in a later day's basis, in whole cents, rounded half up:
 * level × toFactor ÷ levelFactor × 100. All three are positive.
 */
export function levelCentsAt({ level, levelFactor, toFactor }) {
  const top = multiplyDecimal(multiplyDecimal(toDecimal(level), toDecimal(toFactor)), { m: 100n, e: 0 });
  const bottom = toDecimal(levelFactor);
  const e = top.e - bottom.e;
  const n = e >= 0 ? top.m * 10n ** BigInt(e) : top.m;
  const d = e >= 0 ? bottom.m : bottom.m * 10n ** BigInt(-e);
  return Number((2n * n + d) / (2n * d));
}

/** −1, 0 or 1 as a close is below, at or above a level given in whole cents. Exact. */
export const compareCloseToCents = (close, cents) => compareDecimal(toDecimal(close), { m: BigInt(cents), e: -2 });

/** A price of an earlier day said in a later day's basis (for the moves side by side; no decision rests on it). */
export const restatedTo = ({ price, priceFactor, toFactor }) => (price * toFactor) / priceFactor;
