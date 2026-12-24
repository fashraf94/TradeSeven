// api/_utils/archetypeRead/format.test.js
//
// Beta task 6.5 — how a stored number is written (the lines file, section 5): exact, in decimals that are not dyadic, so a
// floating-point slip would show.

import { describe, it, expect } from 'vitest';
import { formatHubMarketDate } from '../../../src/components/CommandCenter/hub/activityDates.js';
import { dayText, isWholeUnits, priceText, tenthsCutOf, tenthsText, unitsOf } from './format.js';

describe('a price: a dollar sign and two decimals', () => {
  it.each([
    [100.4, '$100.40'], [97.55, '$97.55'], [96.7459, '$96.75'], [108.4, '$108.40'], [104, '$104.00'], [0.5, '$0.50'], [3, '$3.00'],
    // half a cent goes away from zero, on the decimal the number prints as: floating point holds 1.005 as 1.00499999999999989…
    [1.005, '$1.01'], [2.675, '$2.68'], [1.115, '$1.12'], [0.005, '$0.01'], [0.0049, '$0.00'], [8.345, '$8.35'], [1.0049999, '$1.00'],
    [1234.5, '$1,234.50'], [999.995, '$1,000.00'], [1234567.891, '$1,234,567.89'], [999.99, '$999.99'], [1000, '$1,000.00'],
    [1e-7, '$0.00'], [1e21, '$1,000,000,000,000,000,000,000.00'],
  ])('%s is written %s', (value, text) => {
    expect(priceText(value)).toBe(text);
  });
  it('what is no finite number has no text', () => {
    for (const v of [null, undefined, NaN, Infinity, -Infinity, '100.4', {}, [], true]) expect(priceText(v)).toBe(null);
  });
  it('floating point alone would write three of these wrong', () => {
    expect([1.005, 2.675, 1.115].map((v) => v.toFixed(2))).toEqual(['1.00', '2.67', '1.11']);
    expect([1.005, 2.675, 1.115].map(priceText)).toEqual(['$1.01', '$2.68', '$1.12']);
  });
});

describe('whole units, exactly', () => {
  it('unitsOf rounds half away from zero on the exact decimal', () => {
    expect([unitsOf(1.5, 1), unitsOf(1.45, 1), unitsOf(1.44, 1), unitsOf(-1.45, 1), unitsOf(2, 1), unitsOf(0.05, 1), unitsOf(1e3, 1)]).toEqual([15n, 15n, 14n, -15n, 20n, 1n, 10000n]);
    expect(unitsOf('1.5', 1)).toBe(null);
  });
  it('isWholeUnits says whether anything would be rounded away', () => {
    expect([isWholeUnits(1.5, 1), isWholeUnits(2, 1), isWholeUnits(1.25, 1), isWholeUnits(1.25, 2), isWholeUnits(NaN, 1), isWholeUnits(150, 1)]).toEqual([true, true, false, true, false, true]);
  });
  it('tenths are written with one decimal', () => {
    expect([tenthsText(14n), tenthsText(15n), tenthsText(20n), tenthsText(0n), tenthsText(123n), tenthsText(9n)]).toEqual(['1.4', '1.5', '2.0', '0.0', '12.3', '0.9']);
  });
});

describe('a day: as the plan\'s page writes one', () => {
  it.each([
    ['2026-12-21', 'Mon Dec 21'], ['2026-12-18', 'Fri Dec 18'], ['2027-01-04', 'Mon Jan 4'], ['2026-09-08', 'Tue Sep 8'], ['2028-02-29', 'Tue Feb 29'], ['2000-02-29', 'Tue Feb 29'], ['2100-03-01', 'Mon Mar 1'],
  ])('%s is %s', (date, text) => { expect(dayText(date)).toBe(text); });
  it('is the page\'s own way of writing a day, on every day of thirty years', () => {
    let days = 0;
    for (let ms = Date.UTC(2010, 0, 1, 12); ms < Date.UTC(2040, 0, 1); ms += 86_400_000) {
      const date = new Date(ms).toISOString().slice(0, 10);
      const mine = dayText(date);
      if (mine !== formatHubMarketDate(date)) expect([date, mine]).toEqual([date, formatHubMarketDate(date)]);
      days += 1;
    }
    expect(days).toBe(10957);
  });
  it('what is no day of the calendar has no text', () => {
    for (const d of [null, undefined, '', '0000-01-01', '2026-13-01', '2026-00-10', '2026-12-00', '2026-12-32', '2026-02-29', '2100-02-29', '2026-02-31', '2026-04-31', '2026-12-8', 20261208, '2026-12-08T00:00:00Z', ' 2026-12-08']) expect(dayText(d), String(d)).toBeNull();
  });
});

describe('a multiple is cut to one decimal, never rounded up', () => {
  it.each([
    [1_400_000, 1_000_000, 14n], [1_460_000, 1_000_000, 14n], [1_499_999, 1_000_000, 14n], [1_500_000, 1_000_000, 15n], [1_999_999, 1_000_000, 19n], [2_000_000, 1_000_000, 20n],
    [0, 1_000_000, 0n], [99_999, 1_000_000, 0n], [12_345_678, 1_000_000, 123n],
    // an average is seldom whole: these are exact where floating point is not (3.3 ÷ 2.2 is 1.4999999999999998 there)
    [3.3, 2.2, 15n], [4.77, 3.18, 15n], [1_655_432.55, 1_103_621.7, 15n], [1_655_432.54, 1_103_621.7, 14n], [0.3, 0.1, 30n], [0.7, 0.1, 70n],
  ])('%s over %s holds %s whole tenths', (volume, usual, tenths) => {
    expect(tenthsCutOf(volume, usual)).toBe(tenths);
  });
  it('floating point would cut four of those one tenth short', () => {
    expect([Math.floor((3.3 / 2.2) * 10), Math.floor((4.77 / 3.18) * 10), Math.floor((0.7 / 0.1) * 10), Math.floor((0.3 / 0.1) * 10)]).toEqual([14, 14, 69, 29]);
    expect(3.3 / 2.2).toBeLessThan(1.5);
  });
  it('nothing is said of a volume or an average that is no number, of a volume under zero, or of an average of zero', () => {
    for (const [n, d] of [[null, 1], [1, null], [1, 0], [1, -2], [-1, 2], [NaN, 1], [1, Infinity], ['1', 1]]) expect(tenthsCutOf(n, d)).toBe(null);
  });
});
