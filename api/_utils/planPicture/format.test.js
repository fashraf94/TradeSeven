// api/_utils/planPicture/format.test.js
//
// Pilot build S3, and the plan page's session 2 — THE FORMATS, AND THE LEVEL DETECTOR ON THE SERVER. The detector is loaded here through the folder's
// own door with nothing mocked: a browser-only import added to src/services/levelDetection.js turns this file red.

import { describe, it, expect } from 'vitest';
import { percentText, ratioOf, sizeText, splitText } from './format.js';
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

describe('how far a level is from the close: a bare percent with one decimal', () => {
  it.each([
    // the T1 world: a close of 100.4, a stop 3.6541 under it, a target 8 over it (floating point: 8.000000000000014… is no matter)
    [3.6541, 100.4, '3.6'], [8, 100.4, '8.0'], [108.4 - 100.4, 100.4, '8.0'],
    // half goes up, exactly, on the decimal the number prints as: 0.35 of 10 is 3.5, 0.345 of 10 is 3.45
    [0.345, 10, '3.5'], [0.3449, 10, '3.4'], [0.0149, 0.4, '3.7'], [12.345, 100, '12.3'], [1, 3, '33.3'], [2, 3, '66.7'], [150, 100, '150.0'],
    // what floating point leaves of a price less a price is no distance: 0.11 of 20 is 0.55, and 0.27 of 24 is 1.125
    [20.11 - 20, 20, '0.6'], [20.13 - 20, 20, '0.7'], [100.45 - 100.4, 100, '0.1'], [20.10999999 - 20, 20, '0.5'],
    // never "0.0% above the close": one that small has two decimals, and past two there is nothing to say
    [0.05, 100, '0.1'], [0.049, 100, '0.05'], [0.005, 100, '0.01'], [0.0049, 100, null],
  ])('%s of %s is %s', (part, whole, text) => { expect(sizeText(part, whole)).toBe(text); });
  it('a level and a close of whole cents: the percent their two prices give, half up, whatever the subtraction left', () => {
    let halves = 0;
    const wrong = [];
    for (let close = 2000; close <= 50_000; close += 40) for (let up = 1; up <= 400; up += 7) {
      const tenths = (BigInt(up) * 2000n + BigInt(close)) / (BigInt(close) * 2n);
      if ((up * 2000) % close === 0 && ((up * 2000) / close) % 2 === 1) halves += 1;
      const said = sizeText((close + up) / 100 - close / 100, close / 100);
      if (tenths > 0n && said !== `${tenths / 10n}.${tenths % 10n}`) wrong.push([up, close, said]);
    }
    expect(wrong).toEqual([]);
    expect(halves).toBeGreaterThan(100);
  });
  it('nothing is said of what is no number, of zero, or of a side under zero', () => {
    for (const [a, b] of [[null, 1], [1, null], [undefined, 1], [0, 1], [1, 0], [-1, 2], [1, -2], [NaN, 1], [1, Infinity], ['1', 2]]) expect(sizeText(a, b)).toBeNull();
  });
});

describe('the target against the stop: the stored ratio, cut to one decimal', () => {
  it.each([
    [2.19, { closer: false, text: '2.1' }], [2.1, { closer: false, text: '2.1' }], [2.0999, { closer: false, text: '2.0' }], [1, { closer: false, text: '1.0' }], [1.04, { closer: false, text: '1.0' }], [12.96, { closer: false, text: '12.9' }],
    // what a division leaves past a millionth is no distance: 0.3 ÷ 0.1 is 2.9999999999999996
    [0.3 / 0.1, { closer: false, text: '3.0' }], [1 - 1e-12, { closer: false, text: '1.0' }],
    // under 1 the target is the closer one, and the sentence for it holds no number
    [0.99, { closer: true, text: '0.9' }], [0.999999, { closer: true, text: '0.9' }], [0.02, { closer: true, text: '0.0' }],
  ])('%s', (ratio, said) => { expect(ratioOf(ratio)).toEqual(said); });
  it('no ratio is said that is not a number above zero', () => {
    for (const r of [null, undefined, 0, -1, NaN, Infinity, '2']) expect(ratioOf(r)).toBeNull();
  });
});

describe('a split\'s ratio', () => {
  it.each([[2, '2'], [20, '20'], [100, '100'], [1.118, '1.118'], [1.05, '1.05'], [0.1, '0.1'], [0.5, '0.5'], [1.5, '1.5'], [1.00049, '1'], [3.3333333, '3.333']])('%s is %s', (ratio, text) => { expect(splitText(ratio)).toBe(text); });
  it('no text for what is no ratio', () => {
    for (const r of [null, undefined, 0, -2, NaN, '2', 0.0001]) expect(splitText(r)).toBeNull();
  });
});

describe('the older level detector, run here unchanged', () => {
  const money = (v) => `$${v.toFixed(2)}`;
  /** A band as it is sent: its two prices, each with its text. */
  const asBand = ({ priceRange: { low, high } }) => ({ low, high, lowText: money(low), highText: money(high) });
  it('on 109 bars: pairs of prices, of the bands it found, nearest first, and none of its scores or words', () => {
    const bars = turnBars(S, { n: 109 });
    const found = detectLevels(bars, {});
    const bands = bandsOf(bars);
    expect(found.support.length + found.resistance.length).toBeGreaterThan(0);
    expect(found.resistance[0]).toMatchObject({ confluenceScore: expect.any(Number), strength: expect.any(String), explanation: expect.any(String) });
    expect(bands).toEqual({ support: found.support.map(asBand), resistance: found.resistance.map(asBand), why: null });
  });
  it('it is handed no average, so no band is one of the two lines drawn beside it', () => {
    const bars = keptBars(S, { n: 109 });
    const [plain, withAverages] = [detectLevels(bars, {}), detectLevels(bars, { sma20: 97.55, sma50: 93.05 })];
    expect(JSON.stringify(plain)).not.toMatch(/SMA/);
    expect(JSON.stringify(withAverages)).toMatch(/SMA/);
    expect(bandsOf(bars).support).toEqual(plain.support.map(asBand));
  });
  it('none found: empty, by name', () => {
    expect(bandsOf([])).toEqual({ support: [], resistance: [], why: WHY.noBand });
  });
});
