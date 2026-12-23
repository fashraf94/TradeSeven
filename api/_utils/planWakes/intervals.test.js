// api/_utils/planWakes/intervals.test.js
//
// Beta task 3.1, the founder's ruling R-8: every plan is reviewed each five sessions, whatever its option; a strained
// plan is checked at the next completed session; the next check after a check is the earlier of that and a report date.

import { describe, it, expect } from 'vitest';
import { CHECK_INTERVAL_SESSIONS, STRAINED_INTERVAL_SESSIONS, NEXT_SESSION_INTERVAL_SESSIONS, intervalSessionsOf, nextCheckAfterCheck } from './intervals.js';

const read = (...dates) => ({ state: 'read', reports: dates.map((date) => ({ date, timing: null, period: null })) });
const answer = (bySymbol) => ({ bySymbol });
const EARNINGS = answer({ DE: read('2026-12-16'), CAT: read('2026-12-18') });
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
      ok: true, date: '2026-12-16', rule: 'earnings', earningsSymbol: 'DE', intervalSessions: 5, earningsRead: 'ok', notRead: [], reason: null, ruleVersion: 'plan-wake/1',
    });
  });
  it('a tie reads as earnings; no report inside it, the interval (five sessions, counted by hand)', () => {
    expect(nextCheckAfterCheck({ ...base, earnings: answer({ DE: read(), CAT: read('2026-12-17') }) })).toMatchObject({ date: '2026-12-17', rule: 'earnings', earningsSymbol: 'CAT' });
    expect(nextCheckAfterCheck({ ...base, earnings: answer({ DE: read(), CAT: read('2026-12-18') }) })).toMatchObject({ date: '2026-12-17', rule: 'interval', earningsSymbol: null, earningsRead: 'ok' });
  });
  it('strained: the next completed session, across Christmas; a report after it does not move it', () => {
    expect(nextCheckAfterCheck({ ...base, healthState: 'strained', earnings: EARNINGS })).toMatchObject({ date: '2026-12-11', rule: 'interval', intervalSessions: 1 });
    expect(nextCheckAfterCheck({ ...base, night: '2026-12-24', healthState: 'strained', earnings: EARNINGS })).toMatchObject({ date: '2026-12-28', rule: 'interval' });
    expect(nextCheckAfterCheck({ ...base, night: '2026-12-23', earnings: answer({ DE: read(), CAT: read() }) })).toMatchObject({ date: '2026-12-31', rule: 'interval' });
  });
  it('a failed read gives the interval, and says the read failed, naming each symbol not read', () => {
    const failed = { state: 'failed', reason: 'http_503' };
    expect(nextCheckAfterCheck({ ...base, earnings: answer({ DE: failed, CAT: failed }) })).toMatchObject({ date: '2026-12-17', rule: 'interval', earningsRead: 'failed', notRead: [{ symbol: 'DE', state: 'failed', reason: 'http_503' }, { symbol: 'CAT', state: 'failed', reason: 'http_503' }] });
    expect(nextCheckAfterCheck({ ...base, earnings: null })).toMatchObject({ rule: 'interval', earningsRead: 'failed' });
  });
  it('per symbol: one read and one failed is `partial`, and the failed one is never "no report" (rule 7)', () => {
    const r = nextCheckAfterCheck({ ...base, earnings: answer({ DE: read(), CAT: { state: 'failed', reason: 'http_503' } }) });
    expect(r).toMatchObject({ date: '2026-12-17', rule: 'interval', earningsRead: 'partial', notRead: [{ symbol: 'CAT', state: 'failed', reason: 'http_503' }] });
    // a symbol missing from the answer is not read; a read with a date that is not a day is unreadable
    expect(nextCheckAfterCheck({ ...base, earnings: answer({ DE: read('2026-12-16') }) })).toMatchObject({ date: '2026-12-16', earningsRead: 'partial', notRead: [{ symbol: 'CAT', state: 'failed', reason: 'not_read' }] });
    expect(nextCheckAfterCheck({ ...base, earnings: answer({ DE: read('2026-12-32'), CAT: read() }) })).toMatchObject({ date: '2026-12-17', rule: 'interval', notRead: [{ symbol: 'DE', state: 'failed', reason: 'unreadable' }] });
  });
  it('R-3: a symbol on the unknown list never sets the date, even when an answer reads it', () => {
    const r = nextCheckAfterCheck({ ...base, symbols: ['DE', 'GEF-B'], earnings: answer({ DE: read(), 'GEF-B': read('2026-12-14') }) });
    expect(r).toMatchObject({ date: '2026-12-17', rule: 'interval', earningsSymbol: null, earningsRead: 'partial', notRead: [{ symbol: 'GEF-B', state: 'unknown', reason: 'vendor_code_unknown' }] });
  });
  it('near the calendar\'s end: no date, said; an option it does not hold, or a night that is not one: refused', () => {
    expect(nextCheckAfterCheck({ ...base, night: '2027-12-28', earnings: EARNINGS })).toMatchObject({ ok: true, date: null, rule: null, reason: 'calendar_short' });
    expect(nextCheckAfterCheck({ ...base, option: 'sell', earnings: EARNINGS })).toEqual({ ok: false, code: 'option_unknown', ruleVersion: 'plan-wake/1' });
    expect(nextCheckAfterCheck({ ...base, night: 'today', earnings: EARNINGS })).toEqual({ ok: false, code: 'night_unreadable', ruleVersion: 'plan-wake/1' });
  });
});

describe('the symbols it is handed (the review\'s D-7: a list it cannot read is never "no report")', () => {
  it('peers.js `counted` entries read as their symbols', () => {
    const earnings = answer({ DE: read('2026-12-11'), CAT: read() });
    const bySymbol = nextCheckAfterCheck({ ...base, earnings });
    const byEntry = nextCheckAfterCheck({ ...base, symbols: [{ symbol: 'DE', as: 'stock' }, { symbol: 'CAT', as: 'research' }], earnings });
    expect(byEntry).toEqual(bySymbol);
    expect(byEntry).toMatchObject({ ok: true, date: '2026-12-11', rule: 'earnings', earningsSymbol: 'DE', earningsRead: 'ok' });
  });
  it('a list it cannot read is refused, `symbols_unreadable`', () => {
    for (const symbols of [[], undefined, null, 'DE', [{ as: 'stock' }], ['DE', ''], ['DE', 7], [null]]) {
      expect(nextCheckAfterCheck({ ...base, symbols, earnings: answer({ DE: read() }) }), JSON.stringify(symbols) ?? 'undefined').toEqual({ ok: false, code: 'symbols_unreadable', ruleVersion: 'plan-wake/1' });
    }
  });
});

// Beta task 3.2 (the plan thread's ruling 8 of 22 Dec 2026): the one added input. A check that met a gap which can heal
// by the next market day asks for its next check there. Left out, every answer above is exactly as it was.
describe('atNextSession: the next check at the next session, asked for by a check (task 3.2)', () => {
  // 10 Dec 2026 is a Thursday: the next session is Friday 11 Dec, and five sessions on is Thursday 17 Dec
  const quietEarnings = answer({ DE: read(), CAT: read() });
  it('true: one session, for every option and whatever the health', () => {
    expect(NEXT_SESSION_INTERVAL_SESSIONS).toBe(1);
    for (const option of ['follow', 'hold', 'trade']) {
      for (const healthState of ['holding', 'strained', 'not_checked']) {
        expect(intervalSessionsOf({ option, healthState, atNextSession: true })).toBe(1);
        expect(nextCheckAfterCheck({ ...base, option, healthState, earnings: quietEarnings, atNextSession: true }))
          .toMatchObject({ ok: true, date: '2026-12-11', rule: 'interval', earningsSymbol: null, intervalSessions: 1, earningsRead: 'ok' });
      }
    }
  });
  it('a report after the next session does not move it; an option the table does not hold is still refused', () => {
    expect(nextCheckAfterCheck({ ...base, earnings: EARNINGS, atNextSession: true })).toMatchObject({ ok: true, date: '2026-12-11', rule: 'interval', intervalSessions: 1 });
    expect(intervalSessionsOf({ option: 'sell', healthState: 'holding', atNextSession: true })).toBe(null);
    expect(nextCheckAfterCheck({ ...base, option: 'sell', earnings: EARNINGS, atNextSession: true })).toMatchObject({ ok: false, code: 'option_unknown' });
  });
  it('left out, false, or anything that is not `true`: the answer is the same as without it, key for key', () => {
    const cases = [
      { ...base, earnings: EARNINGS },
      { ...base, earnings: quietEarnings },
      { ...base, healthState: 'strained', earnings: quietEarnings },
      { ...base, earnings: {} },
      { ...base, option: 'sell', earnings: EARNINGS },
      { ...base, symbols: [], earnings: EARNINGS },
    ];
    // the two answers the table above gives without it, written out: five sessions, and one while strained
    expect(nextCheckAfterCheck(cases[1])).toMatchObject({ date: '2026-12-17', rule: 'interval', intervalSessions: 5 });
    expect(nextCheckAfterCheck(cases[2])).toMatchObject({ date: '2026-12-11', rule: 'interval', intervalSessions: 1 });
    for (const input of cases) {
      const without = JSON.stringify(nextCheckAfterCheck(input));
      for (const atNextSession of [undefined, false, null, 0, 1, 'true', 'yes', {}, []]) {
        expect(JSON.stringify(nextCheckAfterCheck({ ...input, atNextSession })), String(JSON.stringify(atNextSession))).toBe(without);
      }
    }
    expect(intervalSessionsOf({ option: 'follow', healthState: 'holding', atNextSession: 1 })).toBe(5);
    expect(intervalSessionsOf({ option: 'follow', healthState: 'holding' })).toBe(5);
  });
});
