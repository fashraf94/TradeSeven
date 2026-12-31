// api/_utils/planUpdates/atFollow.test.js
//
// WHAT A PLAN KEEPS FROM THE MOMENT IT IS FOLLOWED: the rule (reader.js atFollowOf; the plan thread's page of 31 Dec
// 2026, part 2, and its rulings 2 to 5 of that day).
//   - the pattern family of the archetype the plan was followed with, for each of the game's six archetypes; null for a
//     plan that keeps no archetype and for an archetype with no pattern;
//   - the stock's sector fund with the version of the list it was looked up in; a stock the list does not hold gets NO
//     fund: never a guess, never the market's fund;
//   - the "Follow until" day and where it comes from, as the route read them; null where there is none;
//   - each fact is worked out on its own: one that cannot be read is null, the others stand, and the rule never throws;
//   - it reads no store (it is handed none) and answers at once, so a follow makes no read more for these.
// The names of the families and of the funds are written out here: a row that only called the code's own lookups again
// would pass whatever they said. The tickers are ones the repository's tests already use.

import { describe, it, expect } from 'vitest';
import { atFollowOf } from './reader.js';
import * as answer from './answer.js';
import { LIST_VERSION, sectorFundFactOf } from './source.js';

const UNTIL = Object.freeze({ day: '2027-03-23', from: 'three_months' });
const planOf = (over = {}) => ({ planId: 's-1', userId: 'u1', archetype: 'momentum_chaser', choice: { symbol: 'DE', name: 'Deere & Company' }, ...over });
/** A record that throws when `key` is read; every other key reads as `rest` has it. */
const throwsOn = (key, rest) => new Proxy(rest, { get(target, k) { if (k === key) throw new Error(`test: ${String(key)} cannot be read`); return target[k]; } });

describe('the three facts, as records of plain values', () => {
  it('a Trend Follower\'s plan on a stock of the list, with a row: the family, the fund and its list\'s version, the day and its source', () => {
    expect(atFollowOf({ plan: planOf(), until: UNTIL })).toEqual({
      family: 'tf1',
      sectorFund: { fund: 'XLI', listVersion: LIST_VERSION },
      until: { day: '2027-03-23', from: 'three_months' },
    });
  });
  it('the keys are exactly the three, in that order, and every value is one the store can write (no undefined anywhere)', () => {
    for (const a of [{ plan: planOf(), until: UNTIL }, { plan: planOf({ archetype: null, choice: { symbol: 'ZZZT' } }), until: null }, { plan: null }, {}]) {
      const kept = atFollowOf(a);
      expect(Object.keys(kept)).toEqual(['family', 'sectorFund', 'until']);
      expect(JSON.parse(JSON.stringify(kept))).toEqual(kept);
      expect(JSON.stringify(kept)).not.toContain('undefined');
    }
  });
  it('whatever it is handed, the answer is the three fixed keys and every leaf is a word or null: nothing a store refuses to write (the review of 31 Dec 2026, R1-1)', () => {
    const leavesOf = (v) => (v !== null && typeof v === 'object' ? Object.values(v).flatMap(leavesOf) : [v]);
    const odd = ['toString', '__proto__', 'constructor', 'hasOwnProperty', '', ' ', 7, null, undefined, {}, [], 'momentum_chaser', 'DE'];
    const untils = [UNTIL, null, { day: 7, from: [] }, { day: '', from: '' }, { day: '2027-02-04', from: 'next_report', more: { '': 1 }, list: [[1]] }];
    let seen = 0;
    for (const archetype of odd) for (const symbol of odd) for (const until of untils) {
      const kept = atFollowOf({ plan: planOf({ archetype, choice: { symbol } }), until });
      expect(Object.keys(kept)).toEqual(['family', 'sectorFund', 'until']);
      if (kept.sectorFund !== null) expect(Object.keys(kept.sectorFund)).toEqual(['fund', 'listVersion']);
      if (kept.until !== null) expect(Object.keys(kept.until)).toEqual(['day', 'from']);
      const leaves = leavesOf(kept);
      expect(leaves.filter((leaf) => !(leaf === null || (typeof leaf === 'string' && leaf.length > 0))), JSON.stringify(kept)).toEqual([]);
      seen += leaves.length;
    }
    // the loop ran, and over answers that hold words as well as nulls
    expect(seen).toBeGreaterThan(odd.length * odd.length * untils.length * 3);
  });
  it('the list\'s version is the nightly prices\' own: twelve hex characters', () => {
    expect(LIST_VERSION).toMatch(/^[0-9a-f]{12}$/);
  });
  it('the route\'s one file of this folder passes the same rule on', () => {
    expect(answer.atFollowOf).toBe(atFollowOf);
  });
  it('it is handed no store and answers at once: not a promise', () => {
    expect(atFollowOf.length).toBe(1);
    expect(atFollowOf({ plan: planOf(), until: UNTIL })).not.toBeInstanceOf(Promise);
  });
});

describe('the family: of the archetype the plan was followed with, or null', () => {
  it.each([
    ['momentum_chaser', 'tf1'], ['diversifier', 'dv1'], ['contrarian', 'ct1'],
    // the game's three archetypes with no pattern
    ['degen', null], ['analyst', null], ['guardian', null],
  ])('%s: %s', (archetype, family) => {
    expect(atFollowOf({ plan: planOf({ archetype }), until: UNTIL }).family).toBe(family);
  });
  it.each([
    ['null (the session had none)', null], ['absent', undefined], ['an empty word', ''], ['a name nobody has', 'trend_follower'],
    ['the display name, not the id', 'Trend Follower'], ['a number', 7], ['a record', { id: 'momentum_chaser' }],
  ])('no family for an archetype that is %s', (_what, archetype) => {
    const kept = atFollowOf({ plan: planOf({ archetype }), until: UNTIL });
    expect(kept.family).toBeNull();
    // the other two stand
    expect([kept.sectorFund, kept.until]).toEqual([{ fund: 'XLI', listVersion: LIST_VERSION }, UNTIL]);
  });
  it('it is the plan\'s OWN archetype that is read: nothing else on the plan names a family', () => {
    const kept = atFollowOf({ plan: planOf({ archetype: 'guardian', research: { archetype: 'contrarian' }, family: 'dv1', atFollow: { family: 'tf1' } }), until: UNTIL });
    expect(kept.family).toBeNull();
  });
});

describe('the sector fund: as the list names it, never a guess', () => {
  it.each([['DE', 'XLI'], ['AAPL', 'XLK'], ['JPM', 'XLF'], ['XOM', 'XLE']])('%s: %s, with the list\'s version', (symbol, fund) => {
    expect(atFollowOf({ plan: planOf({ choice: { symbol } }), until: UNTIL }).sectorFund).toEqual({ fund, listVersion: LIST_VERSION });
    // and it is the nightly prices' own answer for that stock
    expect(sectorFundFactOf(symbol, null, null, null).fund).toBe(fund);
  });
  it.each([
    ['a stock the list does not hold', 'ZZZT'], ['a sector fund itself', 'XLK'], ['the market\'s fund', 'SPY'], ['a stock in small letters', 'de'],
  ])('%s gets NO fund, and still says which list was asked', (_what, symbol) => {
    const kept = atFollowOf({ plan: planOf({ choice: { symbol } }), until: UNTIL });
    expect(kept.sectorFund).toEqual({ fund: null, listVersion: LIST_VERSION });
    expect(JSON.stringify(kept.sectorFund)).not.toMatch(/XL[A-Z]|SPY|QQQ/);
    expect([kept.family, kept.until]).toEqual(['tf1', UNTIL]);
  });
  it.each([
    ['no choice', { choice: null }], ['a choice with no stock', { choice: { name: 'Deere' } }], ['an empty stock', { choice: { symbol: '' } }], ['a stock that is no word', { choice: { symbol: 42 } }],
  ])('a plan with %s: null, and no list is named', (_what, over) => {
    expect(atFollowOf({ plan: planOf(over), until: UNTIL }).sectorFund).toBeNull();
  });
});

describe('the "Follow until" day: as the route read it, or null', () => {
  it.each([
    ['the test\'s own day', { day: '2027-01-12', from: 'wrong_if_date' }],
    ['the next report', { day: '2027-02-04', from: 'next_report' }],
    ['three months', { day: '2027-03-23', from: 'three_months' }],
  ])('%s is kept as the pair, and nothing else of what it is handed', (_what, until) => {
    expect(atFollowOf({ plan: planOf(), until: { ...until, group: 'medium', days: 43, words: 'Follow until ...' } }).until).toEqual(until);
  });
  it.each([
    ['no row (null)', null], ['absent', undefined], ['a day and no source', { day: '2027-02-04' }], ['a source and no day', { from: 'next_report' }],
    ['an empty day', { day: '', from: 'next_report' }], ['a day that is no word', { day: 20270204, from: 'next_report' }], ['a word', '2027-02-04'],
  ])('%s: null, and nothing is made up', (_what, until) => {
    const kept = atFollowOf({ plan: planOf(), until });
    expect(kept.until).toBeNull();
    expect([kept.family, kept.sectorFund]).toEqual(['tf1', { fund: 'XLI', listVersion: LIST_VERSION }]);
  });
});

describe('each fact on its own: one that cannot be read is null, the others stand, and the rule never throws', () => {
  it('the archetype cannot be read', () => {
    expect(atFollowOf({ plan: throwsOn('archetype', planOf()), until: UNTIL })).toEqual({ family: null, sectorFund: { fund: 'XLI', listVersion: LIST_VERSION }, until: UNTIL });
  });
  it('the choice cannot be read', () => {
    expect(atFollowOf({ plan: throwsOn('choice', planOf()), until: UNTIL })).toEqual({ family: 'tf1', sectorFund: null, until: UNTIL });
  });
  it('the day cannot be read', () => {
    expect(atFollowOf({ plan: planOf(), until: throwsOn('day', { from: 'next_report' }) })).toEqual({ family: 'tf1', sectorFund: { fund: 'XLI', listVersion: LIST_VERSION }, until: null });
  });
  it('nothing can be read: three nulls, no throw', () => {
    const nothing = throwsOn('archetype', throwsOn('choice', {}));
    expect(() => atFollowOf({ plan: nothing, until: throwsOn('day', {}) })).not.toThrow();
    expect(atFollowOf({ plan: nothing, until: throwsOn('day', {}) })).toEqual({ family: null, sectorFund: null, until: null });
  });
  it.each([['no plan', { plan: null, until: UNTIL }], ['a plan that is a word', { plan: 'plan', until: UNTIL }], ['nothing at all', {}]])('%s: the plan\'s two facts are null', (_what, a) => {
    expect(atFollowOf(a)).toMatchObject({ family: null, sectorFund: null });
  });
  it('it changes nothing it is handed', () => {
    const plan = Object.freeze({ ...planOf(), choice: Object.freeze({ symbol: 'DE' }) });
    const kept = atFollowOf({ plan, until: UNTIL });
    expect(kept.until).not.toBe(UNTIL);
    expect(plan).toEqual({ ...planOf(), choice: { symbol: 'DE' } });
  });
});
