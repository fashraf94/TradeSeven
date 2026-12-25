// api/_utils/planUpdates/holidays.test.js
//
// Part B: the table of the days the market is closed. Held equal to the market calendar day for day, over every year that
// calendar holds; and each code held to its own holiday by the holiday's own rule, so two codes swapped are caught too.

import { describe, it, expect } from 'vitest';
import { MAINTAINED_HOLIDAY_YEARS, getSessionForDate } from '../../../src/utils/marketCalendar.js';
import { CLOSED_CODES, CLOSED_DAYS, YEARS_HELD } from './holidays.js';

const DAY = 86_400_000;
const at = (y, m, d) => Date.UTC(y, m - 1, d, 12);
const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);
const weekday = (ms) => new Date(ms).getUTCDay();
/** The `n`th such weekday (0 Sunday) of a month; `n` = -1 for the last one. */
function nth(y, m, wanted, n) {
  if (n === -1) { let ms = at(y, m + 1, 0); while (weekday(ms) !== wanted) ms -= DAY; return ms; }
  let ms = at(y, m, 1);
  while (weekday(ms) !== wanted) ms += DAY;
  return ms + (n - 1) * 7 * DAY;
}
/** A fixed date as the exchange observes it: Friday for a Saturday, Monday for a Sunday. */
const observed = (ms) => (weekday(ms) === 6 ? ms - DAY : weekday(ms) === 0 ? ms + DAY : ms);
/** Easter Sunday by the usual rule for the Gregorian calendar. */
function easter(y) {
  const a = y % 19; const b = Math.floor(y / 100); const c = y % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  return at(y, Math.floor((h + l - 7 * m + 114) / 31), ((h + l - 7 * m + 114) % 31) + 1);
}
/** Each holiday's day in a year, by its own rule. New Year's Day on a Saturday is not kept (the exchange's own rule). */
const byRule = (y) => ({
  ...(weekday(at(y, 1, 1)) === 6 ? {} : { new_year: observed(at(y, 1, 1)) }), mlk_day: nth(y, 1, 1, 3), presidents_day: nth(y, 2, 1, 3), good_friday: easter(y) - 2 * DAY,
  memorial_day: nth(y, 5, 1, -1), juneteenth: observed(at(y, 6, 19)), independence_day: observed(at(y, 7, 4)), labor_day: nth(y, 9, 1, 1), thanksgiving: nth(y, 11, 4, 4), christmas: observed(at(y, 12, 25)),
});

describe('the days the market is closed', () => {
  it('the table is the market calendar\'s closed weekdays, day for day, over every year it holds', () => {
    const closed = [];
    let weekdays = 0;
    for (const y of MAINTAINED_HOLIDAY_YEARS) {
      for (let ms = at(y, 1, 1); new Date(ms).getUTCFullYear() === y; ms += DAY) {
        if (weekday(ms) === 0 || weekday(ms) === 6) continue;
        weekdays += 1;
        const session = getSessionForDate(dayOf(ms));
        expect(session, dayOf(ms)).not.toBeNull();
        if (session.isTradingDay !== true) closed.push(dayOf(ms));
      }
    }
    expect(weekdays).toBeGreaterThan(500);
    expect(Object.keys(CLOSED_DAYS)).toEqual(closed);
    expect(YEARS_HELD).toEqual({ first: Math.min(...MAINTAINED_HOLIDAY_YEARS), last: Math.max(...MAINTAINED_HOLIDAY_YEARS) });
  });
  it('each code is its own holiday, by that holiday\'s own rule', () => {
    const expected = MAINTAINED_HOLIDAY_YEARS.flatMap((y) => Object.entries(byRule(y)).map(([code, ms]) => [dayOf(ms), code]));
    expect(Object.entries(CLOSED_DAYS)).toEqual(expected);
    expect([...new Set(Object.values(CLOSED_DAYS))]).toEqual([...CLOSED_CODES]);
    // the rules are alive: days known apart from this file
    expect(dayOf(byRule(2027).good_friday)).toBe('2027-03-26');
    expect(dayOf(byRule(2025).good_friday)).toBe('2025-04-18');
    expect(byRule(2028).new_year).toBeUndefined();
  });
});
