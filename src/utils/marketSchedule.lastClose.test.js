// src/utils/marketSchedule.lastClose.test.js
//
// Pilot audit, item B: when did the market last close? A stored price older than that moment is not the day's last.
//
// Every day the calendar of record holds, at the minutes that matter. The expected answer is worked out by a separate
// route: a plain list of every close in the calendar, and the latest one that is not in the future. The day of the test
// run plays no part.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { getLastCloseMs } from './marketSchedule.js';
import { MAINTAINED_HOLIDAY_YEARS, etWallClockToMs, isEarlyCloseDate, isMarketHoliday } from './marketCalendar.js';

const FIRST = MAINTAINED_HOLIDAY_YEARS[0];
const LAST = MAINTAINED_HOLIDAY_YEARS.at(-1);
const dates = [];
for (let t = Date.UTC(FIRST, 0, 1); t <= Date.UTC(LAST, 11, 31); t += 86_400_000) dates.push(new Date(t));
const iso = (d) => d.toISOString().slice(0, 10);
const closes = dates
  .filter((d) => d.getUTCDay() % 6 !== 0 && !isMarketHoliday(iso(d)))
  .map((d) => etWallClockToMs(iso(d), isEarlyCloseDate(iso(d)) ? 13 : 16, 0));

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); });
afterEach(() => { vi.useRealTimers(); });

describe('the last close, by the calendar of record', () => {
  it('L1 every day of every year it holds, around both closing times and at both ends of the day', () => {
    const wrong = [];
    let i = -1;                                             // the last close not in the future, walked forward with the days
    for (const d of dates) {
      const noon = etWallClockToMs(iso(d), 12, 0);
      for (const minutes of [-719, -150, 59, 60, 239, 240, 719]) { // from noon: 12:01 AM, 9:30, 12:59, 1:00, 3:59, 4:00 and 11:59 PM Eastern
        const now = noon + minutes * 60_000;
        vi.setSystemTime(now);
        while (i + 1 < closes.length && closes[i + 1] <= now) i += 1;
        const want = i < 0 ? null : closes[i];
        const got = getLastCloseMs();
        if (got !== want) wrong.push(`${new Date(now).toISOString()} → ${got && new Date(got).toISOString()}, not ${want && new Date(want).toISOString()}`);
      }
    }
    expect(wrong).toEqual([]);
    expect(closes.length).toBeGreaterThan(240 * MAINTAINED_HOLIDAY_YEARS.length);
  }, 30_000);

  it('L2 to the second: one second before the close it is still the day before’s', () => {
    vi.setSystemTime('2026-12-28T20:59:59Z');
    expect(new Date(getLastCloseMs()).toISOString()).toBe('2026-12-24T18:00:00.000Z'); // Thursday's half day; Friday was Christmas
    vi.setSystemTime('2026-12-28T21:00:00Z');
    expect(new Date(getLastCloseMs()).toISOString()).toBe('2026-12-28T21:00:00.000Z');
  });

  it('L3 a year the calendar does not hold has no answer', () => {
    vi.setSystemTime(Date.UTC(LAST + 1, 2, 3, 23, 0));
    expect(getLastCloseMs()).toBe(null);
    vi.setSystemTime(Date.UTC(FIRST - 1, 2, 3, 23, 0));
    expect(getLastCloseMs()).toBe(null);
  });
});
