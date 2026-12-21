// api/_utils/sharedResearch/formSchedule.earningsWithin.test.js
//
// Beta task 3.1 (the founder's ruling R-8, under R-4's first condition): the form's earnings loop, moved out of
// nextCheckOf into earningsWithinOf so the plan wakes' next check after a check calls it instead of copying it. The form's
// answers stay the same: formSchedule.test.js is untouched and passes, and the rows below hold nextCheckOf's stored list
// to lists counted by hand (never to the helper it calls, which could not fail).

import { describe, it, expect } from 'vitest';
import { earningsWithinOf, nextCheckOf, sessionAfter } from './formSchedule.js';
import { FORM_EARNINGS_LOOKAHEAD_SESSIONS } from '../../../src/constants/sharedResearch.js';

const EARNINGS = { ok: true, dates: { DE: ['2026-12-10', '2026-12-15', '2027-01-07', 'soon'], CAT: ['2026-12-15', '2026-12-11'], ETN: ['2026-12-31'], XOM: ['2026-12-12'] } };

describe('earningsWithinOf', () => {
  it('every report date after today and on or before the look-ahead, once per symbol and date, by date then symbol', () => {
    expect(earningsWithinOf({ todayEt: '2026-12-10', lookahead: '2026-12-31', symbols: ['DE', 'CAT', 'ETN', 'DE', 7], earnings: EARNINGS })).toEqual([
      { symbol: 'CAT', date: '2026-12-11' },
      { symbol: 'CAT', date: '2026-12-15' },
      { symbol: 'DE', date: '2026-12-15' },
      { symbol: 'ETN', date: '2026-12-31' },
    ]);
  });
  it('a read that failed, or anything that is not a read, gives none', () => {
    for (const earnings of [{ ok: false, reason: 'http_503' }, null, undefined, { dates: EARNINGS.dates }]) {
      expect(earningsWithinOf({ todayEt: '2026-12-10', lookahead: '2026-12-31', symbols: ['DE'], earnings })).toEqual([]);
    }
  });
  it('symbols not asked for are not read; no symbols, none', () => {
    expect(earningsWithinOf({ todayEt: '2026-12-10', lookahead: '2026-12-31', symbols: ['XOM'], earnings: EARNINGS })).toEqual([{ symbol: 'XOM', date: '2026-12-12' }]);
    expect(earningsWithinOf({ todayEt: '2026-12-10', lookahead: '2026-12-31', symbols: null, earnings: EARNINGS })).toEqual([]);
  });
});

describe('the form\'s stored list, counted by hand (R-4\'s first condition)', () => {
  it.each([
    // 15 sessions after 10 Dec, across Christmas: 4 Jan 2027; DE's 7 Jan is past it
    ['2026-12-10', ['DE', 'CAT', 'ETN'], '2027-01-04', [{ symbol: 'CAT', date: '2026-12-11' }, { symbol: 'CAT', date: '2026-12-15' }, { symbol: 'DE', date: '2026-12-15' }, { symbol: 'ETN', date: '2026-12-31' }]],
    ['2026-12-10', ['ETN'], '2027-01-04', [{ symbol: 'ETN', date: '2026-12-31' }]],
    ['2026-12-01', ['DE', 'XOM'], '2026-12-22', [{ symbol: 'DE', date: '2026-12-10' }, { symbol: 'XOM', date: '2026-12-12' }, { symbol: 'DE', date: '2026-12-15' }]],
    ['2026-12-23', ['DE', 'CAT', 'ETN', 'XOM'], '2027-01-15', [{ symbol: 'ETN', date: '2026-12-31' }, { symbol: 'DE', date: '2027-01-07' }]],
  ])('today %s, symbols %j: the look-ahead is %s, and nextCheckOf stores the list written here', (todayEt, symbols, lookahead, list) => {
    expect(FORM_EARNINGS_LOOKAHEAD_SESSIONS).toBe(15);
    expect(sessionAfter(todayEt, FORM_EARNINGS_LOOKAHEAD_SESSIONS)).toBe(lookahead);
    expect(nextCheckOf({ todayEt, symbols, earnings: EARNINGS }).earningsWithin15).toEqual(list);
  });
});
