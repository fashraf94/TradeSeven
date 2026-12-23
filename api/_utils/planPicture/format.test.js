// api/_utils/planPicture/format.test.js
//
// Pilot build S3 — THE TWO FORMATS, AND THE LEVEL DETECTOR ON THE SERVER. The detector is loaded here through the folder's
// own door with nothing mocked: a browser-only import added to src/services/levelDetection.js turns this file red.

import { describe, it, expect } from 'vitest';
import { dayText, percentText } from './format.js';
import { bandsOf } from './bands.js';
import { WHY } from './model.js';
import { detectLevels } from './source.js';
import { S, keptBars, turnBars } from './__fixtures__/worlds.js';

describe('a percent, with a sign and two decimals', () => {
  it.each([
    [0.0425, '+4.25%'], [-0.032, '-3.20%'], [0, '0.00%'], [-0, '0.00%'], [0.00004, '0.00%'], [-0.00004, '0.00%'], [0.00005, '+0.01%'], [-0.00005, '-0.01%'],
    [0.0351063829787234, '+3.51%'], [1.5, '+150.00%'], [-0.999, '-99.90%'], [0.10005, '+10.01%'], [1e-9, '0.00%'], [12.345678, '+1234.57%'],
  ])('%s is %s', (x, text) => { expect(percentText(x)).toBe(text); });
  it('what is no number has none', () => {
    for (const x of [null, undefined, NaN, Infinity, '0.04', {}]) expect(percentText(x)).toBeNull();
  });
});

describe('a day, as a line writes it', () => {
  it.each([['2026-12-08', 'December 8'], ['2027-01-15', 'January 15'], ['2026-02-28', 'February 28'], ['2026-10-01', 'October 1'], ['2028-02-29', 'February 29'], ['2026-04-30', 'April 30']])('%s is %s', (d, text) => { expect(dayText(d)).toBe(text); });
  it('what is no day has none', () => {
    for (const d of [null, undefined, '', '2026-13-01', '2026-00-10', '2026-12-00', '2026-12-32', '2026-02-29', '2026-02-31', '2026-04-31', '2026-12-8', 20261208, '2026-12-08T00:00:00Z']) expect(dayText(d)).toBeNull();
  });
});

describe('the older level detector, run here unchanged', () => {
  it('on 109 bars: pairs of prices, of the bands it found, nearest first, and none of its scores or words', () => {
    const bars = turnBars(S, { n: 109 });
    const found = detectLevels(bars, {});
    const bands = bandsOf(bars);
    expect(found.support.length + found.resistance.length).toBeGreaterThan(0);
    expect(found.resistance[0]).toMatchObject({ confluenceScore: expect.any(Number), strength: expect.any(String), explanation: expect.any(String) });
    expect(bands).toEqual({ support: found.support.map((l) => ({ low: l.priceRange.low, high: l.priceRange.high })), resistance: found.resistance.map((l) => ({ low: l.priceRange.low, high: l.priceRange.high })), why: null });
  });
  it('it is handed no average, so no band is one of the two lines drawn beside it', () => {
    const bars = keptBars(S, { n: 109 });
    const [plain, withAverages] = [detectLevels(bars, {}), detectLevels(bars, { sma20: 97.55, sma50: 93.05 })];
    expect(JSON.stringify(plain)).not.toMatch(/SMA/);
    expect(JSON.stringify(withAverages)).toMatch(/SMA/);
    expect(bandsOf(bars).support).toEqual(plain.support.map((l) => ({ low: l.priceRange.low, high: l.priceRange.high })));
  });
  it('none found: empty, by name', () => {
    expect(bandsOf([])).toEqual({ support: [], resistance: [], why: WHY.noBand });
  });
});
