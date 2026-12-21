// api/_utils/sharedResearch/formSchedule.earningsWithin.test.js
//
// Beta task 3.1 (the founder's ruling R-8, under R-4's first condition): the form's earnings loop, moved out of
// nextCheckOf into earningsWithinOf so the plan wakes' next check after a check calls it instead of copying it. The form's
// answers stay the same: formSchedule.test.js is untouched and passes, and the rows below hold nextCheckOf's stored list
// to the shared helper's answer.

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

describe('the form\'s answers stay the same (R-4\'s first condition)', () => {
  it.each([
    ['2026-12-10', ['DE', 'CAT', 'ETN']],
    ['2026-12-10', ['ETN']],
    ['2026-12-01', ['DE', 'XOM']],
    ['2026-12-23', ['DE', 'CAT', 'ETN', 'XOM']],
  ])('today %s, symbols %j: nextCheckOf stores exactly the shared helper\'s list over its own look-ahead', (todayEt, symbols) => {
    const form = nextCheckOf({ todayEt, symbols, earnings: EARNINGS });
    const lookahead = sessionAfter(todayEt, FORM_EARNINGS_LOOKAHEAD_SESSIONS);
    expect(form.earningsWithin15).toEqual(earningsWithinOf({ todayEt, lookahead, symbols, earnings: EARNINGS }));
  });
});
