// api/_utils/playerSpend/limits.pin.test.js
//
// THE ONE PIN of the player's monthly limit (beta task 2.3; the founder's ruling of 17 Dec 2026: "No test outside one
// pin repeats the figures"). Every figure of the set in force, and the per-call constants beside it, is written here
// and nowhere else in the tests: every other test derives its amounts from limits.js. A later release that changes the
// limit changes limits.js and this file, and nothing else in the tests.

import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import {
  PILOT_LIMITS, PLAYER_SPEND_LIMITS, RESERVE_LINE, SEARCH_SET_ASIDE_USD, STALE_AFTER_MS, OPEN_MAX,
} from './limits.js';
import { limitSetProblem } from './ledger.js';
import { nanosOf } from './money.js';

describe('the pilot\'s set, version 1', () => {
  it('is $10 a month: $2.40 research forms, $4.50 monitoring, $1.20 Film Room, $0 archetype, $1.90 reserve', () => {
    expect(PILOT_LIMITS).toEqual({
      name: 'pilot',
      version: 1,
      totalUsd: 10,
      lines: { research_forms: 2.4, monitoring: 4.5, film_room: 1.2, archetype: 0, reserve: 1.9 },
    });
  });
  it('is the set in force, frozen, and well formed', () => {
    expect(PLAYER_SPEND_LIMITS).toBe(PILOT_LIMITS);
    expect(Object.isFrozen(PILOT_LIMITS)).toBe(true);
    expect(Object.isFrozen(PILOT_LIMITS.lines)).toBe(true);
    expect(limitSetProblem(PILOT_LIMITS)).toBeNull();
    expect(RESERVE_LINE).toBe('reserve');
  });
  it('its lines add up to its total exactly (the total is still checked on its own)', () => {
    const sum = Object.values(PILOT_LIMITS.lines).reduce((s, usd) => s + nanosOf(usd), 0);
    expect(sum).toBe(nanosOf(PILOT_LIMITS.totalUsd));
  });
});

describe('the per-call constants', () => {
  it('a search is set aside at $0.012 (ruling 6)', () => { expect(SEARCH_SET_ASIDE_USD).toBe(0.012); });
  it('an open reservation is stale after 10 minutes', () => { expect(STALE_AFTER_MS).toBe(600_000); });
  it('a player holds at most 20 reservations open', () => { expect(OPEN_MAX).toBe(20); });
});

describe('no other test repeats the figures', () => {
  it('the other test files of the ledger, its fixtures and its denials test write none of the limit\'s figures', () => {
    const here = new URL('.', import.meta.url);
    const files = readdirSync(here).filter((f) => f.endsWith('.test.js') && f !== 'limits.pin.test.js').map((f) => new URL(f, here));
    files.push(new URL('__fixtures__/spendFixtures.js', here), new URL('../../../test/rules/playerSpendDenials.rules.mjs', import.meta.url));
    expect(files.length).toBe(6);
    const FIGURE = /(?<![\d.])(2\.40?|4\.50?|1\.20?|1\.90?|0\.012|10\.00?)(?!\d)|totalUsd: 10\b/;
    for (const f of files) expect(readFileSync(f, 'utf8'), f.pathname).not.toMatch(FIGURE);
  });
});
