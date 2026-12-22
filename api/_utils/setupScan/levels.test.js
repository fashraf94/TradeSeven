// api/_utils/setupScan/levels.test.js
//
// Beta task 5.2, session 1 — the check at a price, the stop's trigger, the halfway mark and the stop band, by hand, with
// every tie. Importing levels.js here unmocked, in Node, is the dependency-surface guard for the two src/ modules it uses
// (docs/BUILD_RULES.md §4).

import { describe, it, expect } from 'vitest';
import { PRACTICE_FIELD_SLOTS } from '../../../src/data/practiceFieldSlots.js';
import { checkAt, closedBelowStop, reachedHalfway, stopBandOf } from './levels.js';

/** Levels in setupLevelsOf's shape, by its own arithmetic. */
const levelsOf = ({ low, atr, target, close }) => {
  const stop = low - 0.25 * atr;
  return { rule: 'pullback-resume-levels/v0.1', close, low, atr, high: target, stop, risk: close - stop, target, reward: target === null ? null : target - close, ratio: target === null ? null : (target - close) / (close - stop) };
};
// stop 96.7459, target 108.4: the pullback of scanBars.js
const L = levelsOf({ low: 97.51, atr: 3.0564, target: 108.4, close: 100.4 });

describe('the check at a price: S < P < T and reward at least risk', () => {
  it.each([
    [100.4, []],
    [102.57, []], // reward 5.83, risk 5.8241
    [102.58, ['under_1_to_1']], // reward 5.82, risk 5.8341
    [108.39, ['under_1_to_1']],
    [108.4, ['at_or_above_target']],
    [109, ['at_or_above_target']],
    [96.75, []],
    [96.74, ['at_or_below_stop']],
    [90, ['at_or_below_stop']],
  ])('at %s: %j', (price, failed) => {
    expect(checkAt(price, L)).toEqual({ passed: failed.length === 0, failed, tie: null });
  });
  it('no target left: said, beside the stop when that fails too', () => {
    const none = levelsOf({ low: 97.51, atr: 3.0564, target: null, close: 102 });
    expect(checkAt(102, none)).toEqual({ passed: false, failed: ['no_target'], tie: null });
    expect(checkAt(90, none).failed).toEqual(['at_or_below_stop', 'no_target']);
  });
  it('a plan at exactly 1 to 1 qualifies, whatever floating point says: the tie is said, and whether floating point agrees', () => {
    // stop 39.9, target 42.1, price 41: both sides 1.1, and floating point says so
    expect(checkAt(41, levelsOf({ low: 40, atr: 0.4, target: 42.1, close: 41 }))).toEqual({ passed: true, failed: [], tie: { at: ['one_to_one'], agrees: true } });
    // stop 39.9, target 44.5, price 42.2: both sides 2.3, and floating point is one digit short
    const short = levelsOf({ low: 40, atr: 0.4, target: 44.5, close: 42.2 });
    expect(44.5 - 42.2 < 42.2 - short.stop).toBe(true);
    expect(short.ratio).toBeLessThan(1); // the number kept beside the answer: never compared again
    expect(checkAt(42.2, short)).toEqual({ passed: true, failed: [], tie: { at: ['one_to_one'], agrees: false } });
    // a ten-thousandth either side of it is no tie, and floating point agrees
    expect(checkAt(42.1999, short)).toEqual({ passed: true, failed: [], tie: null });
    expect(checkAt(42.2001, short)).toEqual({ passed: false, failed: ['under_1_to_1'], tie: null });
  });
  it('a price exactly at the stop fails, whatever floating point says, and is a tie', () => {
    expect(checkAt(39.9, levelsOf({ low: 40, atr: 0.4, target: 44.5, close: 42.2 }))).toEqual({ passed: false, failed: ['at_or_below_stop'], tie: { at: ['stop'], agrees: true } });
    // stop 40.27, which floating point holds one digit under it: that would have let the price through
    const under = levelsOf({ low: 40.37, atr: 0.4, target: 60.37, close: 42.37 });
    expect(under.stop).toBe(40.269999999999996);
    expect(checkAt(40.27, under)).toEqual({ passed: false, failed: ['at_or_below_stop'], tie: { at: ['stop'], agrees: false } });
    expect(checkAt(40.2701, under)).toEqual({ passed: true, failed: [], tie: null });
  });
});

describe('the stop\'s trigger: a close strictly below S', () => {
  it('above, below, and one ten-thousandth either side', () => {
    expect([96.75, 96.746, 96.7458, 90].map((c) => closedBelowStop(c, L).below)).toEqual([false, false, true, true]);
    expect(closedBelowStop(96.75, L).tie).toBe(null);
  });
  it('exactly at S is no stop, even where floating point is a digit off and would have said so: the tie says the two differ', () => {
    expect(closedBelowStop(39.9, levelsOf({ low: 40, atr: 0.4, target: 44.5, close: 42.2 }))).toEqual({ below: false, tie: { at: ['stop'], agrees: true } });
    const off = levelsOf({ low: 40.74, atr: 3.04, target: 50, close: 43 });
    expect(off.stop).toBe(39.980000000000004); // 39.98 by hand
    expect(closedBelowStop(39.98, off)).toEqual({ below: false, tie: { at: ['stop'], agrees: false } });
    expect(closedBelowStop(39.97, off)).toEqual({ below: true, tie: null });
  });
});

describe('the halfway mark, fill + (T − fill) ÷ 2', () => {
  it('100.65 to 108.4: reached at 104.525 and not under it', () => {
    expect([104.52, 104.525, 104.53].map((c) => reachedHalfway(c, 100.65, 108.4))).toEqual([false, true, true]);
  });
  it('exact where floating point is not: 0.1 and 0.3 meet at 0.2', () => {
    expect(reachedHalfway(0.2, 0.1, 0.3)).toBe(true);
    expect(0.2 - 0.1 >= 0.3 - 0.2).toBe(true);
    expect(reachedHalfway(0.7, 0.6, 0.8)).toBe(true);
    expect(0.7 - 0.6 >= 0.8 - 0.7).toBe(false); // what a float comparison would have said
  });
});

describe('the stop band: (close − stop) ÷ close against the short slot\'s own bounds, both inclusive', () => {
  const at = (close, stop) => stopBandOf(levelsOf({ low: Number((stop + 0.25).toFixed(4)), atr: 1, target: close * 2, close }));
  it('the bounds are the idea book\'s', () => {
    const { min, max } = PRACTICE_FIELD_SLOTS.B5_LINE_DISTANCE.short;
    expect([min, max]).toEqual([0.03, 0.08]);
    expect(at(100, 95)).toMatchObject({ min, max });
  });
  it.each([[97.01, 'below'], [97, 'inside'], [96.99, 'inside'], [95, 'inside'], [92.01, 'inside'], [91.99, 'above'], [60, 'above']])('a 100 close with the stop at %s: %s', (stop, side) => {
    expect(at(100, stop).side).toBe(side);
  });
  it('the distance is a share of the signal close', () => { expect(stopBandOf(L).distance).toBeCloseTo(3.6541 / 100.4, 12); });
  it('exactly on a bound is inside, whatever floating point says: the tie is said, and whether floating point agrees', () => {
    expect(at(20, 19.4)).toMatchObject({ side: 'inside', tie: { at: ['band_min'], agrees: true } });
    expect(at(21, 20.37)).toMatchObject({ side: 'inside', tie: { at: ['band_min'], agrees: false } });
    expect(at(21, 20.37).distance).toBeLessThan(0.03); // for show: never compared again
    expect(at(20, 18.4)).toMatchObject({ side: 'inside', tie: { at: ['band_max'], agrees: false } });
    expect(at(20, 18.4).distance).toBeGreaterThan(0.08);
    expect(at(21, 19.32)).toMatchObject({ side: 'inside', tie: { at: ['band_max'], agrees: true } });
    expect(at(25, 23)).toMatchObject({ side: 'inside', distance: 0.08, tie: { at: ['band_max'], agrees: true } });
    expect(at(100, 95).tie).toBe(null);
  });
});
