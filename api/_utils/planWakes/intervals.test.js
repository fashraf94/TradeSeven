// api/_utils/planWakes/intervals.test.js
//
// Beta task 3.1, the founder's ruling R-8: every plan is reviewed each five sessions, whatever its option; a strained
// plan is checked at the next completed session; the next check after a check is the earlier of that and a report date.

import { describe, it, expect } from 'vitest';
import { CHECK_INTERVAL_SESSIONS, STRAINED_INTERVAL_SESSIONS, intervalSessionsOf, nextCheckAfterCheck } from './intervals.js';

const EARNINGS = { ok: true, dates: { DE: ['2026-12-16'], CAT: ['2026-12-18'] } };
const base = { night: '2026-12-10', option: 'follow', healthState: 'quiet', symbols: ['DE', 'CAT'] };

describe('the table (R-8)', () => {
  it('five sessions for follow, hold and trade; one while strained; nothing for an option it does not hold', () => {
    expect(CHECK_INTERVAL_SESSIONS).toEqual({ follow: 5, hold: 5, trade: 5 });
    expect(STRAINED_INTERVAL_SESSIONS).toBe(1);
    expect(intervalSessionsOf({ option: 'hold', healthState: 'read_through' })).toBe(5);
    expect(intervalSessionsOf({ option: 'trade', healthState: 'strained' })).toBe(1);
    expect(intervalSessionsOf({ option: 'sell', healthState: 'quiet' })).toBe(null);
    expect(intervalSessionsOf({ option: 'toString', healthState: 'quiet' })).toBe(null);
  });
});

describe('nextCheckAfterCheck', () => {
  it('a report before the interval\'s date sets the next check', () => {
    expect(nextCheckAfterCheck({ ...base, earnings: EARNINGS })).toEqual({
      ok: true, date: '2026-12-16', rule: 'earnings', earningsSymbol: 'DE', intervalSessions: 5, earningsRead: 'ok', reason: null, ruleVersion: 'plan-wake/1',
    });
  });
  it('a tie reads as earnings; no report inside it, the interval (five sessions, counted by hand)', () => {
    expect(nextCheckAfterCheck({ ...base, earnings: { ok: true, dates: { CAT: ['2026-12-17'] } } })).toMatchObject({ date: '2026-12-17', rule: 'earnings', earningsSymbol: 'CAT' });
    expect(nextCheckAfterCheck({ ...base, earnings: { ok: true, dates: { CAT: ['2026-12-18'] } } })).toMatchObject({ date: '2026-12-17', rule: 'interval', earningsSymbol: null });
  });
  it('strained: the next completed session, across Christmas; a report after it does not move it', () => {
    expect(nextCheckAfterCheck({ ...base, healthState: 'strained', earnings: EARNINGS })).toMatchObject({ date: '2026-12-11', rule: 'interval', intervalSessions: 1 });
    expect(nextCheckAfterCheck({ ...base, night: '2026-12-24', healthState: 'strained', earnings: EARNINGS })).toMatchObject({ date: '2026-12-28', rule: 'interval' });
    expect(nextCheckAfterCheck({ ...base, night: '2026-12-23', earnings: { ok: true, dates: {} } })).toMatchObject({ date: '2026-12-31', rule: 'interval' });
  });
  it('a failed read gives the interval, and says the read failed', () => {
    expect(nextCheckAfterCheck({ ...base, earnings: { ok: false, reason: 'http_503' } })).toMatchObject({ date: '2026-12-17', rule: 'interval', earningsRead: 'failed' });
  });
  it('near the calendar\'s end: no date, said; an option it does not hold, or a night that is not one: refused', () => {
    expect(nextCheckAfterCheck({ ...base, night: '2027-12-28', earnings: EARNINGS })).toMatchObject({ ok: true, date: null, rule: null, reason: 'calendar_short' });
    expect(nextCheckAfterCheck({ ...base, option: 'sell', earnings: EARNINGS })).toEqual({ ok: false, code: 'option_unknown', ruleVersion: 'plan-wake/1' });
    expect(nextCheckAfterCheck({ ...base, night: 'today', earnings: EARNINGS })).toEqual({ ok: false, code: 'night_unreadable', ruleVersion: 'plan-wake/1' });
  });
});
