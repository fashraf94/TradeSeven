// api/_utils/planPicture/format.js
//
// Pilot build S3 — THE TWO FORMATS the step lines need and the archetype's read does not write (the lines file, section
// 11), pure, in whole-number arithmetic on the number's exact decimal:
//   a percent   with a sign and two decimals, rounded half away from zero: +4.25%, -3.20%. No move at all is 0.00%
//   a day       the month's name and the day: December 18. No weekday: no line of this app puts "on" before one

import { unitsOf } from './source.js';

/** A fraction as a percent with a sign: 0.0425 → `+4.25%`. Null when it is not a finite number. */
export function percentText(x) {
  const units = unitsOf(x, 4); // hundredths of a percent
  if (units === null) return null;
  const size = units < 0n ? -units : units;
  return `${units > 0n ? '+' : units < 0n ? '-' : ''}${size / 100n}.${(size % 100n).toString().padStart(2, '0')}%`;
}

const MONTHS = Object.freeze(['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']);

/** The days of a month, 1 to 12. */
const daysIn = (year, month) => (month === 2 ? (year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28) : [4, 6, 9, 11].includes(month) ? 30 : 31);

/** A session's date as a line writes it: 2026-12-08 → `December 8`. Null when it is not a day of the calendar. */
export function dayText(date) {
  const m = typeof date === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(date) : null;
  const month = m ? MONTHS[Number(m[2]) - 1] : undefined;
  if (month === undefined) return null;
  return Number(m[3]) < 1 || Number(m[3]) > daysIn(Number(m[1]), Number(m[2])) ? null : `${month} ${Number(m[3])}`;
}
