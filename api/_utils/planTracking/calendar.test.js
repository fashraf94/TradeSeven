// api/_utils/planTracking/calendar.test.js
//
// THE DAYS AND THE OPENS of the tracked numbers, on the calendar of record: "the first official open strictly after" a
// moment, and after the end of a day; the market days between two days; and that a day the calendar does not hold is never
// guessed.

import { describe, it, expect } from 'vitest';
import { etWallClockToMs } from '../../../src/utils/marketCalendar.js';
import { closeMsOf, etDayOfMs, firstOpenAfter, firstOpenAfterDay, isDay, openMsOf, sessionsBetween } from './calendar.js';

const et = (day, hour, minute = 0) => etWallClockToMs(day, hour, minute);

describe('a market day\'s open and close', () => {
  it('half past nine and four in New York, in winter and in summer', () => {
    expect([openMsOf('2027-01-05'), closeMsOf('2027-01-05')]).toEqual([et('2027-01-05', 9, 30), et('2027-01-05', 16)]);
    expect([openMsOf('2027-07-06'), closeMsOf('2027-07-06')]).toEqual([et('2027-07-06', 9, 30), et('2027-07-06', 16)]);
    // winter is five hours behind UTC, summer four
    expect(new Date(openMsOf('2027-01-05')).toISOString()).toBe('2027-01-05T14:30:00.000Z');
    expect(new Date(openMsOf('2027-07-06')).toISOString()).toBe('2027-07-06T13:30:00.000Z');
  });
  it('a day that closes early closes at one', () => {
    // the day after Thanksgiving 2027
    expect(closeMsOf('2027-11-26')).toBe(et('2027-11-26', 13));
  });
  it('a weekend, a holiday, a day the calendar does not hold and what is no day have neither', () => {
    for (const day of ['2027-01-09', '2027-01-10', '2027-01-18', '2027-01-01', '2028-01-04', '2025-06-02', 'soon', '', null, undefined, 20270105]) {
      expect([openMsOf(day), closeMsOf(day)], String(day)).toEqual([null, null]);
    }
  });
  it('a day is four digits, two and two', () => {
    expect([isDay('2027-01-05'), isDay('2027-1-5'), isDay('2027-01-05T00:00:00Z'), isDay(null)]).toEqual([true, false, false, false]);
  });
});

describe('the New York day of a moment', () => {
  it('is New York\'s, not UTC\'s: nine in the evening of the 4th is the 4th there and the 5th in UTC', () => {
    expect(etDayOfMs(et('2027-01-04', 21))).toBe('2027-01-04');
    expect(new Date(et('2027-01-04', 21)).toISOString().slice(0, 10)).toBe('2027-01-05');
    expect([etDayOfMs(NaN), etDayOfMs(undefined)]).toEqual([null, null]);
  });
});

describe('the first official open strictly after a moment', () => {
  const dayOf = (ms) => firstOpenAfter(ms)?.day ?? null;
  it('before the open of a market day: that day\'s; at the open or after it: the next market day\'s', () => {
    const open = et('2027-01-05', 9, 30);
    expect(dayOf(open - 1)).toBe('2027-01-05');
    expect(dayOf(open)).toBe('2027-01-06');
    expect(dayOf(open + 1)).toBe('2027-01-06');
    expect(dayOf(et('2027-01-05', 23, 59))).toBe('2027-01-06');
    expect(firstOpenAfter(open - 1)).toEqual({ day: '2027-01-05', openMs: open });
  });
  it('over a weekend, a holiday and a long weekend', () => {
    expect(dayOf(et('2027-01-08', 12))).toBe('2027-01-11'); // Friday noon → Monday
    expect(dayOf(et('2027-01-09', 12))).toBe('2027-01-11'); // Saturday
    expect(dayOf(et('2027-01-15', 12))).toBe('2027-01-19'); // Friday before Martin Luther King Day → Tuesday
    expect(dayOf(et('2027-03-25', 12))).toBe('2027-03-29'); // Thursday before Good Friday → Monday
    expect(dayOf(et('2026-12-31', 12))).toBe('2027-01-04'); // New Year's Eve → Monday 4 Jan
  });
  it('where the calendar ends, it has no answer', () => {
    expect(firstOpenAfter(et('2027-12-31', 12))).toBe(null);
    expect(firstOpenAfter(Date.parse('2025-06-02T15:00:00.000Z'))).toBe(null);
    expect([firstOpenAfter(NaN), firstOpenAfter(null)]).toEqual([null, null]);
  });
});

describe('the first official open after the end of a day', () => {
  const dayOf = (day) => firstOpenAfterDay(day)?.day ?? null;
  it('the first market day strictly later than the day, whatever the day is', () => {
    expect(dayOf('2027-01-05')).toBe('2027-01-06');
    expect(dayOf('2027-01-08')).toBe('2027-01-11'); // Friday
    expect(dayOf('2027-01-09')).toBe('2027-01-11'); // Saturday
    expect(dayOf('2027-01-10')).toBe('2027-01-11'); // Sunday
    expect(dayOf('2027-01-15')).toBe('2027-01-19'); // before the holiday
    expect(dayOf('2027-01-18')).toBe('2027-01-19'); // the holiday itself
    expect(firstOpenAfterDay('2027-01-05')).toEqual({ day: '2027-01-06', openMs: et('2027-01-06', 9, 30) });
  });
  it('where the calendar ends, or for what is no day, it has no answer', () => {
    expect([dayOf('2027-12-31'), dayOf('soon'), dayOf(null)]).toEqual([null, null, null]);
  });
});

describe('the market days between two days', () => {
  it('both ends included, oldest first, weekends and holidays left out', () => {
    expect(sessionsBetween('2027-01-14', '2027-01-20')).toEqual(['2027-01-14', '2027-01-15', '2027-01-19', '2027-01-20']);
    expect(sessionsBetween('2027-01-05', '2027-01-05')).toEqual(['2027-01-05']);
    expect(sessionsBetween('2027-01-09', '2027-01-10')).toEqual([]);
    expect(sessionsBetween('2027-01-06', '2027-01-05')).toEqual([]);
  });
  it('across the turn of a year the calendar holds', () => {
    expect(sessionsBetween('2026-12-30', '2027-01-05')).toEqual(['2026-12-30', '2026-12-31', '2027-01-04', '2027-01-05']);
  });
  it('a span that leaves the calendar has no answer: a day it does not hold is never guessed', () => {
    expect(sessionsBetween('2027-12-30', '2028-01-04')).toBe(null);
    expect(sessionsBetween('2025-12-30', '2026-01-05')).toBe(null);
    expect([sessionsBetween('soon', '2027-01-05'), sessionsBetween('2027-01-05', null)]).toEqual([null, null]);
  });
  it('a year of them: 2027 has 251 market days', () => {
    expect(sessionsBetween('2027-01-01', '2027-12-31')).toHaveLength(251);
  });
});
