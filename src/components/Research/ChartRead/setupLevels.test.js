// src/components/Research/ChartRead/setupLevels.test.js
//
// The setup's levels — §5's rule `pullback-resume-levels/v0.1` (build prompt of 3 Dec 2026, LV-2, LV-3, LV-6, LV-7):
// the rule's own test vector, each condition at and either side of its edge, full precision, the store's own evaluator's
// records (their L3 and H20 are marks 4 and 5's values), and the module's purity (a server route can import it).

import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'node:fs';
import { LEVELS_RULE, STOP_ATR_FRACTION, levelsApply, lowestPullbackLow, setupLevelsOf } from './setupLevels.js';
import { bodyFor } from './__fixtures__/chartReadRecords.js';
import { marksOf } from './marks.js';
import { formatPrice, formatRatio } from './format.js';

/** A record with §5's inputs only (the vector's shape): close, the three lows, ATR, the 20-session high. A key given as
 *  undefined stays undefined (a missing input), so no default parameters here. */
// As the evaluator writes them (review LB1-4): the lows newest first, the first on the record's own day, and the
// pullback_touch check's lhs their lowest (mark 4's value).
const DAYS = ['2026-11-17', '2026-11-16', '2026-11-13'];
const lowest = (lows) => { const ok = lows.filter((v) => typeof v === 'number' && Number.isFinite(v) && v > 0); return ok.length ? Math.min(...ok) : null; };
const rec = (o = {}) => {
  const pick = (k, d) => (Object.prototype.hasOwnProperty.call(o, k) ? o[k] : d);
  const lows = pick('lows', [99, 97, 98]);
  const dates = pick('dates', DAYS);
  return {
    session: pick('session', '2026-11-17'), verdict: pick('verdict', 'valid'), patternsSatisfied: pick('patterns', ['pullback_resume']),
    facts: { C: pick('C', 100), ATR: pick('ATR', 4), swingHigh: pick('H', 106) },
    pullbackLows: lows.map((low, i) => ({ date: dates[i], low })),
    checks: [{ id: 'pullback_touch', lhs: pick('touch', lowest(lows)) }],
  };
};

describe('§5: the rule', () => {
  it('its name and its one constant', () => {
    expect(LEVELS_RULE).toBe('pullback-resume-levels/v0.1');
    expect(STOP_ATR_FRACTION).toBe(0.25);
  });
  it('the rule\'s test vector: close $100, three-session low $97, ATR $4, prior high $106 → stop $96.00, target $106.00, 1.5', () => {
    const lv = setupLevelsOf(rec());
    expect(lv).toEqual({ rule: LEVELS_RULE, close: 100, low: 97, atr: 4, high: 106, stop: 96, risk: 4, target: 106, reward: 6, ratio: 1.5 });
    expect([formatPrice(lv.stop), formatPrice(lv.target), formatRatio(lv.ratio)]).toEqual(['$96.00', '$106.00', '1.5']);
  });
  it('L3 is the lowest of the three lows, wherever it sits', () => {
    expect(lowestPullbackLow(rec({ lows: [97, 99, 98] }))).toBe(97);
    expect(lowestPullbackLow(rec({ lows: [99, 98, 97] }))).toBe(97);
    expect(setupLevelsOf(rec({ lows: [99, 98, 97] })).stop).toBe(96);
  });
  it('the same levels for every archetype: the rule reads the record alone', () => {
    expect(setupLevelsOf.length).toBe(1);
    expect(setupLevelsOf({ ...rec(), archetype: 'momentum_chaser' })).toEqual(setupLevelsOf({ ...rec(), archetype: 'capital_preserver' }));
  });
});

describe('LV-6: H20 at or under the close — the stop and its risk, no target and no ratio', () => {
  it.each([['equal', 100], ['under', 99.99], ['far under', 80]])('%s (H20 %s)', (_, H) => {
    expect(setupLevelsOf(rec({ H }))).toEqual({ rule: LEVELS_RULE, close: 100, low: 97, atr: 4, high: H, stop: 96, risk: 4, target: null, reward: null, ratio: null });
  });
  it('compared at full precision: a high a millionth above the close is a target', () => {
    const lv = setupLevelsOf(rec({ H: 100.000001 }));
    expect(lv.target).toBe(100.000001);
    expect(lv.ratio).toBeGreaterThan(0);
  });
});

describe('LV-7: no levels — an input missing, not a number or not positive; Stop ≥ Close; Stop ≤ 0', () => {
  const BAD = [['missing', undefined], ['null', null], ['NaN', Number.NaN], ['Infinity', Number.POSITIVE_INFINITY], ['a string', '100'], ['zero', 0], ['negative', -1]];
  it.each(BAD)('the close %s', (_, v) => expect(setupLevelsOf(rec({ C: v }))).toBeNull());
  it.each(BAD)('the ATR %s', (_, v) => expect(setupLevelsOf(rec({ ATR: v }))).toBeNull());
  it.each(BAD)('the 20-session high %s', (_, v) => expect(setupLevelsOf(rec({ H: v }))).toBeNull());
  it.each(BAD)('one of the three lows %s', (_, v) => expect(setupLevelsOf(rec({ lows: [99, v, 98] }))).toBeNull());
  it('the lows missing, not a list, or empty; the facts missing; no record', () => {
    expect(setupLevelsOf({ ...rec(), pullbackLows: undefined })).toBeNull();
    expect(setupLevelsOf({ ...rec(), pullbackLows: { low: 97 } })).toBeNull();
    expect(setupLevelsOf({ ...rec(), pullbackLows: [] })).toBeNull();
    expect(setupLevelsOf({ ...rec(), pullbackLows: [null, { low: 97 }, { low: 98 }] })).toBeNull();
    expect(setupLevelsOf({ ...rec(), facts: null })).toBeNull();
    expect(setupLevelsOf(null)).toBeNull();
    expect(setupLevelsOf('read')).toBeNull();
  });
  it('Stop ≥ Close: at the close, above it — none; a hair under it — levels', () => {
    expect(setupLevelsOf(rec({ lows: [101, 102, 103] }))).toBeNull(); // 101 − 1 = 100 = the close
    expect(setupLevelsOf(rec({ lows: [105, 102, 103] }))).toBeNull(); // 101 > 100
    const lv = setupLevelsOf(rec({ lows: [100.999999, 102, 103] }));
    expect(lv).not.toBeNull();
    expect(lv.stop).toBeLessThan(100);
  });
  it('Stop ≤ 0: at zero, under it — none; a cent over — levels', () => {
    expect(setupLevelsOf(rec({ lows: [1, 2, 3] }))).toBeNull(); // 1 − 1 = 0
    expect(setupLevelsOf(rec({ lows: [0.5, 2, 3] }))).toBeNull(); // −0.5
    expect(setupLevelsOf(rec({ lows: [1.01, 2, 3] })).stop).toBeCloseTo(0.01, 10);
  });
  it('compared at full precision: a stop half a cent under the close is a stop, though both print $100.00', () => {
    const lv = setupLevelsOf(rec({ C: 100.004, lows: [101.0035, 102, 103] })); // stop 100.0035
    expect(lv.stop).toBeCloseTo(100.0035, 10);
    expect(lv.stop < lv.close).toBe(true);
    expect([formatPrice(lv.stop), formatPrice(lv.close)]).toEqual(['$100.00', '$100.00']);
  });
});

describe('LV-2: the card exists only on a valid record with Pullback and Resume among its patterns', () => {
  it.each([
    ['valid · pullback', 'valid', ['pullback_resume'], true],
    ['valid · both, the breakout listed first', 'valid', ['breakout', 'pullback_resume'], true],
    ['valid · breakout only', 'valid', ['breakout'], false],
    ['invalid · pullback still satisfied (stretched)', 'invalid', ['pullback_resume'], false],
    ['unknown', 'unknown', ['pullback_resume'], false],
    ['refused', 'refused', [], false],
    ['valid · no list', 'valid', undefined, false],
  ])('%s', (_, verdict, patterns, want) => {
    expect(levelsApply({ ...rec(), verdict, patternsSatisfied: patterns })).toBe(want);
  });
  it('no record', () => {
    expect(levelsApply(null)).toBe(false);
    expect(levelsApply(undefined)).toBe(false);
  });
});

// Review LB1-4 (refuter LBV1-4): §5's L3 is "the lowest of pullbackLows — the three completed sessions ending on the record
// day (mark 4)". The evaluator writes exactly that, but a stored record with two lows, lows from another day, or a lowest
// that is not mark 4's value got levels (with two lows mark 4 is not drawn, and the card printed a stop citing no ④). Any
// of those is an input §5 defines that is missing, so LV-7: no levels.
describe('review LB1-4: L3 is mark 4\'s own low — three lows ending on the record\'s day, their lowest the touch check\'s lhs; else LV-7', () => {
  it('two lows, or four: no levels', () => {
    expect(setupLevelsOf({ ...rec(), pullbackLows: rec().pullbackLows.slice(0, 2) })).toBeNull();
    expect(setupLevelsOf({ ...rec(), pullbackLows: [...rec().pullbackLows, { date: '2026-11-12', low: 98 }] })).toBeNull();
    expect(lowestPullbackLow({ ...rec(), pullbackLows: rec().pullbackLows.slice(0, 2) })).toBeNull();
  });
  it('the newest low not on the record\'s day (lows a month earlier), or a record with no session: no levels', () => {
    expect(setupLevelsOf(rec({ dates: ['2026-10-16', '2026-10-15', '2026-10-14'] }))).toBeNull();
    expect(setupLevelsOf(rec({ dates: ['2026-11-16', '2026-11-17', '2026-11-13'] }))).toBeNull();
    expect(setupLevelsOf(rec({ session: undefined }))).toBeNull();
  });
  it('their lowest not the touch check\'s lhs (a split pair), or no touch check: no levels', () => {
    expect(setupLevelsOf(rec({ touch: 48.5 }))).toBeNull();
    expect(setupLevelsOf(rec({ touch: 97.0000001 }))).toBeNull();
    expect(setupLevelsOf({ ...rec(), checks: [] })).toBeNull();
    expect(setupLevelsOf({ ...rec(), checks: undefined })).toBeNull();
  });
  it('as the evaluator writes them: levels (the vector)', () => {
    expect(setupLevelsOf(rec()).stop).toBe(96);
    expect(lowestPullbackLow(rec())).toBe(97);
  });
});

describe('the store\'s own evaluator: its records through the route\'s projection', () => {
  const SESSION = '2026-11-17';
  const B = {};
  beforeAll(async () => {
    for (const s of ['VALID_PULLBACK', 'LEVELS_ABOVE_ONE', 'BOTH_PATTERNS', 'PULLBACK_NO_V', 'NO_ADJUSTMENT', 'VALID_BREAKOUT', 'EXTENDED', 'NO_SETUP', 'REGIME_A', 'UNKNOWN_V', 'SPLIT']) B[s] = await bodyFor(s, { session: SESSION });
  });
  it('which records carry levels (LV-2)', () => {
    const apply = Object.fromEntries(Object.entries(B).map(([k, b]) => [k, levelsApply(b.read)]));
    expect(apply).toEqual({
      VALID_PULLBACK: true, LEVELS_ABOVE_ONE: true, BOTH_PATTERNS: true, PULLBACK_NO_V: true, NO_ADJUSTMENT: true,
      VALID_BREAKOUT: false, EXTENDED: false, NO_SETUP: false, REGIME_A: false, UNKNOWN_V: false, SPLIT: false,
    });
  });
  it('each record\'s levels from its own fields, by hand: L3 is mark 4\'s value, H20 mark 5\'s', () => {
    for (const k of ['VALID_PULLBACK', 'LEVELS_ABOVE_ONE', 'BOTH_PATTERNS', 'PULLBACK_NO_V', 'NO_ADJUSTMENT']) {
      const r = B[k].read;
      const lv = setupLevelsOf(r);
      const low = Math.min(...r.pullbackLows.map((p) => p.low));
      const stop = low - 0.25 * r.facts.ATR;
      expect(lv.stop, k).toBe(stop);
      expect(lv.risk, k).toBe(r.facts.C - stop);
      const marks = marksOf(r);
      expect(marks.find((m) => m.n === 4)?.value, k).toBe(lv.low);
      expect(marks.find((m) => m.n === 5)?.value, k).toBe(lv.high);
    }
  });
  it('VALID_PULLBACK: a ratio under 1 (0.2); LEVELS_ABOVE_ONE: above it (1.6); BOTH_PATTERNS and PULLBACK_NO_V: the prior high reached', () => {
    expect(formatRatio(setupLevelsOf(B.VALID_PULLBACK.read).ratio)).toBe('0.2');
    expect(formatRatio(setupLevelsOf(B.LEVELS_ABOVE_ONE.read).ratio)).toBe('1.6');
    expect(B.BOTH_PATTERNS.read.patternsSatisfied).toEqual(['breakout', 'pullback_resume']);
    for (const k of ['BOTH_PATTERNS', 'PULLBACK_NO_V']) {
      const lv = setupLevelsOf(B[k].read);
      expect([lv.target, lv.ratio], k).toEqual([null, null]);
      expect(lv.high <= lv.close, k).toBe(true);
    }
  });
});

describe('Node-clean (Phase 0 point 8): a server route can import the same file later', () => {
  it('the module imports nothing — no React, no UI module, no I/O', () => {
    const src = fs.readFileSync(new URL('./setupLevels.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/^\s*import\b/m);
    expect(src).not.toMatch(/\brequire\(|\bDate\b|\bfetch\(|\bwindow\b|\bdocument\b/);
  });
});
