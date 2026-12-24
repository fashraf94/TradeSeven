// api/_utils/planPicture/format.js
//
// Pilot build S3 — THE FORMATS the picture needs and the archetype's read does not write (the lines file, sections 11 and
// 15), pure, in whole-number arithmetic on the number's exact decimal:
//   a percent        with a sign and two decimals, rounded half away from zero: +4.25%, -3.20%. No move at all is 0.00%
//   a size           how far a level is from the close: a bare percent with one decimal, rounded half up: 3.7
//   a stored ratio   a bare number with one decimal, cut and never rounded up: 2.1
//   a split's ratio  a bare number, no more decimals than it has and three at most: 2, 1.118
// A price and a day are written by the archetype read's own two functions.

import { tenthsText, unitsOf } from './source.js';

/** A fraction as a percent with a sign: 0.0425 → `+4.25%`. Null when it is not a finite number. */
export function percentText(x) {
  const units = unitsOf(x, 4); // hundredths of a percent
  if (units === null) return null;
  const size = units < 0n ? -units : units;
  return `${units > 0n ? '+' : units < 0n ? '-' : ''}${size / 100n}.${(size % 100n).toString().padStart(2, '0')}%`;
}

const pow10 = (n) => 10n ** BigInt(n);

/**
 * What percent `part` is of `whole`: 3.65 of 100.4 is `3.6`. One that would read `0.0` is written with two decimals, so a
 * level is never said to be at the close it is not at. Both are read to a hundred-millionth: a stored distance is a price less
 * a price in floating point (20.11 less 20 is 0.10999999999999943), and what that left behind must not turn a half down. Null
 * unless both are finite numbers above zero, and when two decimals would read zero too.
 */
export function sizeText(part, whole) {
  const [over, under] = [unitsOf(part, 8), unitsOf(whole, 8)];
  if (over === null || under === null || over <= 0n || under <= 0n) return null;
  /** The percent in whole units of 10^-places, half up. */
  const at = (places) => (over * pow10(2 + places) * 2n + under) / (under * 2n);
  if (at(1) > 0n) return tenthsText(at(1));
  return at(2) > 0n ? `0.${at(2).toString().padStart(2, '0')}` : null;
}

/**
 * A stored ratio of the target's distance to the stop's: whether the target is the closer of the two, and the ratio with one
 * decimal, cut. Both are read off one number, the ratio to a millionth: what the division left past that is no distance, and
 * the sentence and its number can never disagree. Null when it is not a number above zero.
 */
export function ratioOf(x) {
  const millionths = unitsOf(x, 6);
  if (millionths === null || millionths <= 0n) return null;
  return { closer: millionths < pow10(6), text: tenthsText(millionths / pow10(5)) };
}

/** A split's ratio: 2 → `2`, 1.118 → `1.118`. Null when it is not a number above zero. */
export function splitText(x) {
  const thousandths = unitsOf(x, 3);
  if (thousandths === null || thousandths <= 0n) return null;
  return `${thousandths / pow10(3)}.${(thousandths % pow10(3)).toString().padStart(3, '0')}`.replace(/\.?0+$/, '');
}
