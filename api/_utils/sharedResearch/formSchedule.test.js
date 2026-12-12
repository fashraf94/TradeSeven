// api/_utils/sharedResearch/formSchedule.test.js
//
// The research form, slice A (beta task 1.2): the next check date, by code (prompt §2.1; rule 6), and the price level of
// a `price` wrong-if (ruling R6). Session counting walks the calendar of record (src/utils/marketCalendar.js).

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sessionAfter, nextCheckOf, priceLevelOf } from './formSchedule.js';
import * as SETTINGS from '../../../src/constants/sharedResearch.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));

describe('sessions on the calendar of record', () => {
  it('counts trading days only: weekends and the Christmas holiday are skipped', () => {
    expect(sessionAfter('2026-12-10', 1)).toBe('2026-12-11'); // Thursday → Friday
    expect(sessionAfter('2026-12-11', 1)).toBe('2026-12-14'); // Friday → Monday
    expect(sessionAfter('2026-12-23', 2)).toBe('2026-12-28'); // Dec 25 is closed
    expect(sessionAfter('2026-12-10', 5)).toBe('2026-12-17');
  });
  it('a walk past the maintained years, or a bad input, gives no date', () => {
    expect(sessionAfter('2027-12-30', 5)).toBe(null);
    expect(sessionAfter('12/10/2026', 5)).toBe(null);
    expect(sessionAfter('2026-12-10', 0)).toBe(null);
  });
});

describe('the next check date (prompt §2.1)', () => {
  const base = { todayEt: '2026-12-10', symbols: ['DE', 'CAT', 'ETN'] };
  it('the stock reports inside the first-check interval: that day, rule earnings', () => {
    expect(nextCheckOf({ ...base, earnings: { ok: true, dates: { DE: ['2026-12-15'] } } })).toMatchObject({ date: '2026-12-15', rule: 'earnings', earningsSymbol: 'DE', earningsRead: 'ok' });
  });
  it('a peer reports inside it: that day, rule earnings, the peer named', () => {
    expect(nextCheckOf({ ...base, earnings: { ok: true, dates: { ETN: ['2026-12-14'], DE: ['2026-12-16'] } } })).toMatchObject({ date: '2026-12-14', rule: 'earnings', earningsSymbol: 'ETN' });
  });
  it('neither reports inside it: the fifth session after today, rule first_check', () => {
    expect(nextCheckOf({ ...base, earnings: { ok: true, dates: { DE: ['2026-12-28'] } } })).toMatchObject({ date: '2026-12-17', rule: 'first_check', earningsSymbol: null });
  });
  it('an earnings day ON the fifth session reads as earnings (a tie)', () => {
    expect(nextCheckOf({ ...base, earnings: { ok: true, dates: { CAT: ['2026-12-17'] } } })).toMatchObject({ date: '2026-12-17', rule: 'earnings', earningsSymbol: 'CAT' });
  });
  it('stores every earnings date of the stock or a peer within 15 sessions, and none past it or before tomorrow', () => {
    const r = nextCheckOf({ ...base, earnings: { ok: true, dates: { DE: ['2026-12-10', '2026-12-28', '2027-01-20'], CAT: ['2026-12-30'], XOM: ['2026-12-11'] } } });
    expect(r.earningsWithin15).toEqual([{ symbol: 'DE', date: '2026-12-28' }, { symbol: 'CAT', date: '2026-12-30' }]);
  });
  it('a failed earnings read falls back to the first-check rule, and says the read failed', () => {
    expect(nextCheckOf({ ...base, earnings: { ok: false, reason: 'timeout' } })).toMatchObject({ date: '2026-12-17', rule: 'first_check', earningsRead: 'failed', earningsWithin15: [] });
    expect(nextCheckOf({ ...base, earnings: null })).toMatchObject({ rule: 'first_check', earningsRead: 'failed' });
  });
  it('a calendar that does not cover the sessions: no date, the reason in plain words', () => {
    expect(nextCheckOf({ todayEt: '2027-12-29', symbols: ['DE'], earnings: { ok: true, dates: {} } })).toMatchObject({ date: null, rule: null, reason: 'The market calendar does not cover the next sessions, so no check date could be set.' });
  });
});

describe('the two interval settings are read from one place', () => {
  it('the form stores the constants module\'s values, and formSchedule.js holds no session count of its own', () => {
    const r = nextCheckOf({ todayEt: '2026-12-10', symbols: ['DE'], earnings: null });
    expect(r.firstCheckSessions).toBe(SETTINGS.FORM_FIRST_CHECK_SESSIONS);
    expect(r.reviewSessions).toBe(SETTINGS.FORM_REVIEW_SESSIONS);
    expect([SETTINGS.FORM_FIRST_CHECK_SESSIONS, SETTINGS.FORM_REVIEW_SESSIONS, SETTINGS.FORM_EARNINGS_LOOKAHEAD_SESSIONS]).toEqual([5, 10, 15]);
    const src = readFileSync(path.join(HERE, 'formSchedule.js'), 'utf8');
    expect(src).toMatch(/import \{[^}]*FORM_FIRST_CHECK_SESSIONS[^}]*FORM_REVIEW_SESSIONS[^}]*\} from '\.\.\/\.\.\/\.\.\/src\/constants\/sharedResearch\.js'/);
    // every session count it walks is a named setting, never a number of its own
    const calls = [...src.matchAll(/sessionAfter\(([^)]*)\)/g)].map((m) => m[1]).filter((a) => !/^etDate, n$/.test(a));
    expect(calls).toEqual(['todayEt, FORM_FIRST_CHECK_SESSIONS', 'todayEt, FORM_EARNINGS_LOOKAHEAD_SESSIONS']);
  });
});

describe('the price level of a price wrong-if (ruling R6)', () => {
  it('the close moved by the percent, to the cent', () => {
    expect(priceLevelOf({ close: 400, percent: 15, direction: 'falls' })).toBe(340);
    expect(priceLevelOf({ close: 123.45, percent: 10, direction: 'rises' })).toBe(135.8);
  });
  it('no close, or no direction: no level', () => {
    expect(priceLevelOf({ close: null, percent: 15, direction: 'falls' })).toBe(null);
    expect(priceLevelOf({ close: 400, percent: 15, direction: 'sideways' })).toBe(null);
  });
});
