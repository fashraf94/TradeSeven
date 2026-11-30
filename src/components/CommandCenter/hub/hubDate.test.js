// src/components/CommandCenter/hub/hubDate.test.js
//
// Command Center hub, slice S1 — the header eyebrow's date (ET, BUILD_RULES
// §6) and the name it shows (prompt §4.2: the display name or username; no
// "Tester" literal).

import { describe, expect, it } from 'vitest';
import { formatHubDate, formatHubShortDate, formatHubTime, headerName } from './hubDate';

// The portfolio hub's round before the flip (spec PH-61, Amendment E; the design's "FRI 27 NOV · MARKET OPEN"): the phone's book header
// takes a short date, the weekday, the day and the month, in ET. Composed from the parts, so the order and the month's short form are
// the same on every runtime (en-GB's short September is "Sep" or "Sept" by ICU version).
describe('formatHubShortDate — the phone book header\'s short date, in US Eastern time', () => {
  it('reads the design\'s shape: weekday, day, month', () => {
    expect(formatHubShortDate(new Date(Date.UTC(2026, 10, 27, 15, 0)))).toBe('Fri 27 Nov');
    expect(formatHubShortDate(new Date(Date.UTC(2026, 9, 7, 15, 0)))).toBe('Wed 7 Oct');
  });

  it('September is "Sep", on every runtime', () => {
    expect(formatHubShortDate(new Date(Date.UTC(2026, 8, 1, 15, 0)))).toBe('Tue 1 Sep');
  });

  it('uses ET, not UTC, and follows the DST change', () => {
    expect(formatHubShortDate(new Date('2026-10-16T02:00:00Z'))).toBe('Thu 15 Oct');
    expect(formatHubShortDate(new Date('2026-11-28T04:59:00Z'))).toBe('Fri 27 Nov');
    expect(formatHubShortDate(new Date('2026-11-28T05:01:00Z'))).toBe('Sat 28 Nov');
  });

  // Every fifth hour of a year (1,752 instants): every hour of the day is reached, on days across both DST changes, inside a fast row.
  it('is the same day as the long date, across a year', () => {
    for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2027, 0, 1); t += 5 * 3600000) {
      const d = new Date(t);
      const [, long] = formatHubDate(d).split(', ');
      const [, day, month] = formatHubShortDate(d).split(' ');
      expect(long.split(' ')[1], d.toISOString()).toBe(day);
      expect(long.startsWith(month), d.toISOString()).toBe(true);
      expect(formatHubDate(d).startsWith(formatHubShortDate(d).split(' ')[0]), d.toISOString()).toBe(true);
    }
  });

  it('an invalid date reads as nothing', () => {
    expect(formatHubShortDate(new Date('nope'))).toBe('');
    expect(formatHubShortDate(undefined)).toBe('');
    expect(formatHubShortDate('2026-10-15')).toBe('');
  });
});

describe('formatHubDate — weekday, month and day in US Eastern time', () => {
  it('reads the design\'s shape', () => {
    expect(formatHubDate(new Date('2026-10-07T15:00:00Z'))).toBe('Wednesday, October 7');
    expect(formatHubDate(new Date('2026-10-15T16:00:00Z'))).toBe('Thursday, October 15');
  });

  it('uses ET, not UTC: 02:00 UTC on Oct 16 is still Thursday the 15th in New York (EDT)', () => {
    expect(formatHubDate(new Date('2026-10-16T02:00:00Z'))).toBe('Thursday, October 15');
  });

  it('follows the DST change: 03:30 UTC on Nov 1 2026 is Saturday Oct 31 in New York (EDT), 04:30 UTC on Nov 2 is Sunday Nov 1 (EST)', () => {
    expect(formatHubDate(new Date('2026-11-01T03:30:00Z'))).toBe('Saturday, October 31');
    expect(formatHubDate(new Date('2026-11-02T04:30:00Z'))).toBe('Sunday, November 1');
  });

  it('an invalid date reads as nothing', () => {
    expect(formatHubDate(new Date('nope'))).toBe('');
    expect(formatHubDate(undefined)).toBe('');
    expect(formatHubDate('2026-10-15')).toBe('');
  });
});

describe('headerName — the display name, else the username, else none', () => {
  it.each([
    [{ displayName: 'Flash', username: 'flash' }, 'Flash'],
    [{ displayName: '  ', username: 'flash' }, 'flash'],
    [{ username: ' flash ' }, 'flash'],
    [{}, ''],
    [null, ''],
    [{ displayName: 42 }, ''],
  ])('%j → %j', (user, expected) => {
    expect(headerName(user)).toBe(expected);
  });
});

describe('formatHubTime — a clock time in US Eastern time (slice S2a: as-of and cooldown times)', () => {
  it('reads the hour and minute in ET, across the DST change', () => {
    expect(formatHubTime(Date.UTC(2026, 9, 14, 14, 40, 20))).toBe('10:40 AM');
    expect(formatHubTime(Date.UTC(2026, 10, 2, 15, 5))).toBe('10:05 AM');
  });

  it('roundUp reads the next whole minute, and a whole minute as itself', () => {
    expect(formatHubTime(Date.UTC(2026, 9, 14, 14, 40, 20), { roundUp: true })).toBe('10:41 AM');
    expect(formatHubTime(Date.UTC(2026, 9, 14, 14, 41), { roundUp: true })).toBe('10:41 AM');
  });

  it('anything but a finite number reads as nothing', () => {
    for (const v of [null, undefined, Number.NaN, Number.POSITIVE_INFINITY, '1791384000000', new Date()]) expect(formatHubTime(v)).toBe('');
  });
});
