// api/_utils/archetypeRead/format.js
//
// Beta task 6.5 — HOW A STORED NUMBER IS WRITTEN IN A LINE (the lines file, section 5), pure. Every function works on the
// number's exact decimal (its shortest round-trip form), in whole-number arithmetic, so the text never rests on a
// floating-point slip: 1.005 is written $1.01, and 2.675 $2.68.
//
//   a price    a dollar sign and two decimals, rounded half away from zero, with a comma at each thousand
//   times      a bare number with one decimal
//   a day      the weekday, the month and the day, as the plan's page writes one: Mon Dec 21 (version 3 of the lines)
//
// A MULTIPLE IS CUT, NEVER ROUNDED UP (docs/BUILD_RULES.md §9, a label must agree with its decision). "On 1.5 times its
// usual volume. A breakout needs at least 1.5" must never be said of a volume the row found short, and rounding 1.46 would
// say it. Cut to one decimal, a volume under 1.5 times reads 1.4 at most and one at or over it 1.5 at least.

import { toDecimal } from './source.js';

const pow10 = (k) => 10n ** BigInt(k);

/**
 * `x` in whole units of 10^-places, rounded half away from zero, exactly. Null when `x` is not a finite number.
 * @returns {bigint|null}
 */
export function unitsOf(x, places) {
  const d = toDecimal(x);
  if (d === null) return null;
  const shift = d.e + places;
  if (shift >= 0) return d.m * pow10(shift);
  const divisor = pow10(-shift);
  const size = d.m < 0n ? -d.m : d.m;
  const rounded = size / divisor + ((size % divisor) * 2n >= divisor ? 1n : 0n);
  return d.m < 0n ? -rounded : rounded;
}

/** Is `x` a whole number of 10^-places, with nothing rounded away? */
export function isWholeUnits(x, places) {
  const d = toDecimal(x);
  return d !== null && (d.e + places >= 0 || d.m % pow10(-(d.e + places)) === 0n);
}

/** A price as a line writes it: `$1,234.50`. Null when it is not a finite number. */
export function priceText(x) {
  const cents = unitsOf(x, 2);
  if (cents === null) return null;
  const size = cents < 0n ? -cents : cents;
  const whole = (size / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${cents < 0n ? '-' : ''}$${whole}.${(size % 100n).toString().padStart(2, '0')}`;
}

/** Tenths as a line writes them: 14 → `1.4`. */
export const tenthsText = (tenths) => `${tenths / 10n}.${tenths % 10n}`;

/**
 * How many whole tenths `numerator ÷ denominator` holds, cut and never rounded: 1.46 and 1.49 are both 14. Exact. Null
 * unless the numerator is a finite number at or above zero and the denominator a finite number above zero.
 * @returns {bigint|null}
 */
export function tenthsCutOf(numerator, denominator) {
  const n = toDecimal(numerator);
  const d = toDecimal(denominator);
  if (n === null || d === null || n.m < 0n || d.m <= 0n) return null;
  const e = Math.min(n.e, d.e);
  return (n.m * pow10(n.e - e) * 10n) / (d.m * pow10(d.e - e));
}

/**
 * How far `value` is above `base`, in whole tenths of a percent of `base`, cut and never rounded: 76.40 over 75.42 is 1.2993…%,
 * which is 12. Exact, worked out on the two stored decimals: tenthsCutOf cuts one stored number over another, and a difference of
 * two is no stored number. `equal`: the two are the same number, which a cut of 0 alone does not say.
 * @returns {{ tenths: bigint, equal: boolean }|null}  null unless both are finite numbers, `base` above zero and `value` at or over it
 */
export function percentOverCutOf(value, base) {
  const v = toDecimal(value);
  const b = toDecimal(base);
  if (v === null || b === null || b.m <= 0n) return null;
  const e = Math.min(v.e, b.e);
  const over = v.m * pow10(v.e - e) - b.m * pow10(b.e - e);
  return over < 0n ? null : { tenths: (over * 1000n) / (b.m * pow10(b.e - e)), equal: over === 0n };
}

const WEEKDAYS = Object.freeze(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
const MONTHS = Object.freeze(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']);
/** Each month's part of the weekday's count, January's and February's taken with the year before. */
const MONTH_PART = Object.freeze([0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4]);
const isLeap = (year) => year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
const daysIn = (year, month) => (month === 2 ? (isLeap(year) ? 29 : 28) : [4, 6, 9, 11].includes(month) ? 30 : 31);

/**
 * A session's date as a line writes it: 2026-12-21 → `Mon Dec 21`, the way the plan's page writes a day (its own function,
 * src/components/CommandCenter/hub/activityDates.js, takes a clock's calendar; a test holds the two alike). Whole numbers
 * only: no clock and no calendar of the machine's is asked. Null when it is not a day of the calendar.
 */
export function dayText(date) {
  const m = typeof date === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(date) : null;
  if (!m) return null;
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > daysIn(year, month)) return null;
  const y = month < 3 ? year - 1 : year;
  const weekday = (y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) + MONTH_PART[month - 1] + day) % 7;
  return `${WEEKDAYS[weekday]} ${MONTHS[month - 1]} ${day}`;
}
