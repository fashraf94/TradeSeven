// src/components/CommandCenter/hub/activityDates.days.test.js
//
// Monitoring in tabs — the days a screen counts itself (the go of Dec 27, 2026, ruling 5): calendar days between today in New York and a sent day,
// and the weekdays between two marks of a picture. No holiday is known here: the closed days are the ones the server sends.

import { describe, expect, it } from 'vitest';
import { calendarDaysBetween, etMarketDate, formatHubWeekday, marketDateAfter, weekdaysBetween } from './activityDates';

describe('today in New York', () => {
  it('is New York\'s own date at any hour of the machine\'s clock, in winter and in summer', () => {
    expect(['2026-12-31T04:59:59.000Z', '2026-12-31T05:00:00.000Z', '2027-07-04T03:59:59.000Z', '2027-07-04T04:00:00.000Z'].map((at) => etMarketDate(Date.parse(at)))).toEqual(['2026-12-30', '2026-12-31', '2027-07-03', '2027-07-04']);
    expect(etMarketDate(Number.NaN)).toBe('');
  });
});

describe('the days from one day to another', () => {
  it.each([
    ['2026-12-31', '2026-12-31', 0], ['2026-12-31', '2027-01-01', 1], ['2026-12-28', '2027-02-19', 53], ['2026-12-31', '2027-02-19', 50], ['2027-01-02', '2026-12-31', -2],
    // over both changes of the clock, and over a leap day
    ['2027-03-13', '2027-03-15', 2], ['2026-10-31', '2026-11-02', 2], ['2028-02-28', '2028-03-01', 2], ['2026-12-31', '2027-12-31', 365],
  ])('%s to %s: %d', (from, to, days) => expect(calendarDaysBetween(from, to)).toBe(days));
  it('a day that is no date has no distance, and is never counted as none', () => {
    for (const bad of [null, undefined, '', 'soon', '2026-02-30', '2026-13-01', 20261231]) expect([calendarDaysBetween(bad, '2026-12-31'), calendarDaysBetween('2026-12-31', bad), weekdaysBetween(bad, '2026-12-31'), weekdaysBetween('2026-12-31', bad)], String(bad)).toEqual([null, null, [], []]);
  });
});

describe('a day of a week (the agent\'s notes)', () => {
  it('has its whole name, read from the date alone', () => {
    expect(['2026-12-28', '2026-12-29', '2027-01-02', '2027-01-03'].map(formatHubWeekday)).toEqual(['Monday', 'Tuesday', 'Saturday', 'Sunday']);
  });
  it('is so many days after another, over a year\'s end, both changes of the clock and a leap day', () => {
    expect([['2026-12-28', 0], ['2026-12-28', 4], ['2027-03-12', 3], ['2026-10-30', 3], ['2028-02-28', 2], ['2027-01-04', -7]].map(([day, n]) => marketDateAfter(day, n))).toEqual(['2026-12-28', '2027-01-01', '2027-03-15', '2026-11-02', '2028-03-01', '2026-12-28']);
  });
  it('is nothing for what is no date', () => {
    for (const bad of [null, undefined, '', 'soon', '2026-02-30', 20261231]) expect([formatHubWeekday(bad), marketDateAfter(bad, 1)], String(bad)).toEqual(['', '']);
  });
});

describe('the weekdays between two marks', () => {
  it('leaves both marks out, and every Saturday and Sunday', () => {
    expect(weekdaysBetween('2026-12-22', '2026-12-30')).toEqual(['2026-12-23', '2026-12-24', '2026-12-25', '2026-12-28', '2026-12-29']);
    expect(weekdaysBetween('2027-01-01', '2027-01-04')).toEqual([]);
    expect(weekdaysBetween('2027-01-02', '2027-01-05')).toEqual(['2027-01-04']);
    expect([weekdaysBetween('2026-12-30', '2026-12-30'), weekdaysBetween('2026-12-31', '2026-12-30')]).toEqual([[], []]);
  });
  it('goes over the changes of the clock without a day twice or left out', () => {
    expect(weekdaysBetween('2027-03-11', '2027-03-17')).toEqual(['2027-03-12', '2027-03-15', '2027-03-16']);
    expect(weekdaysBetween('2026-10-29', '2026-11-04')).toEqual(['2026-10-30', '2026-11-02', '2026-11-03']);
  });
});
