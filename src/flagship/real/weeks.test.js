// src/flagship/real/weeks.test.js
//
// Which real weeks are on offer at a moment.

import { describe, expect, it } from 'vitest';
import { weeksToPlay } from './weeks.js';

const at = (moment) => weeksToPlay(Date.parse(moment)).map((week) => [week[0].date, week.length]);

describe('the weeks on offer', () => {
  it('are over, were open all day on every day, and are not older than the half hours the route has', () => {
    // Christmas Eve closed early, so the week of the 21st is not there
    expect(at('2027-01-02T06:00:00Z')).toEqual([['2026-12-14', 5], ['2026-12-28', 4]]);
    expect(at('2026-12-05T12:00:00Z')).toEqual([['2026-11-16', 5], ['2026-11-30', 5]]); // and not the one of Thanksgiving
  });

  it('drop out an hour before their first bell is twenty days ago, because asking takes a while', () => {
    expect(at('2027-01-03T15:29:00Z')).toEqual([['2026-12-28', 4]]);
    expect(at('2027-01-03T13:31:00Z')).toEqual([['2026-12-28', 4]]);
    expect(at('2027-01-03T13:29:00Z')).toEqual([['2026-12-14', 5], ['2026-12-28', 4]]);
  });

  it('come in the morning after their last day, once its prices have settled', () => {
    expect(at('2027-01-09T10:59:00Z')).toEqual([['2026-12-28', 4]]);
    expect(at('2027-01-09T11:00:00Z')).toEqual([['2026-12-28', 4], ['2027-01-04', 5]]);
  });

  it('may start on a Tuesday, and keep their hours when the clocks change', () => {
    expect(at('2027-01-25T12:00:00Z')).toEqual([['2027-01-11', 5], ['2027-01-19', 4]]);
    expect(at('2027-03-20T12:00:00Z')).toEqual([['2027-03-01', 5], ['2027-03-08', 5], ['2027-03-15', 5]]);
  });

  it('are none where the app\'s calendar does not reach', () => {
    expect(at('2040-01-20T12:00:00Z')).toEqual([]);
  });
});
