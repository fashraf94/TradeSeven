// api/_utils/dailyBars/splits.test.js
//
// Beta task 5.1, session 2 — the splits, pure (rulings 2 to 4): each row read by the shared parser with the vendor's
// own text kept, the ratio's direction pinned by run stop 1's AGL row, the basis of a fetch, and restating on copies.

import { describe, it, expect } from 'vitest';
import { readSplitRow, splitsOfFileRows, splitsOfSymbolRows, basisOf, restateBars, sessionOf } from './splits.js';
import { getSessionForDate } from '../marketSchedule.js';

const META = { source: 'eodhd/eod-bulk-last-day/US?type=splits', fileId: '2026-12-16', fetchedAt: '2026-12-17T15:00:00.000Z' };

describe('a split row, read by the shared parser (mandateCorporateActions.js parseSplitsPayload)', () => {
  it('N/M is N new shares for M old: run stop 1\'s AGL row 1.000000/25.000000 is the ratio 0.04, and 0.6736 ÷ 0.04 = 16.84', () => {
    const r = readSplitRow('AGL', { code: 'AGL', exchange: 'US', date: '2026-01-07', split: '1.000000/25.000000' }, META);
    expect(r).toEqual({ split: { symbol: 'AGL', date: '2026-01-07', ratio: 0.04, split: '1.000000/25.000000', ...META } });
    expect(0.6736 / r.split.ratio).toBeCloseTo(16.84, 12);
  });
  it('a forward split (2/1) is the ratio 2; the vendor\'s text is kept as written', () => {
    expect(readSplitRow('NVDA', { date: '2026-06-10', split: '2.000000/1.000000' }, META).split).toMatchObject({ ratio: 2, split: '2.000000/1.000000' });
  });
  it('a row the parser cannot read is a reject with its reason, never a guessed ratio', () => {
    for (const split of ['', 'x/2', '0/1', '1/0', null, '3:1']) {
      expect(readSplitRow('AAPL', { date: '2026-03-03', split }, META)).toEqual({ reject: { symbol: 'AAPL', date: '2026-03-03', split: typeof split === 'string' ? split : null, reason: 'malformed_split', ...META } });
    }
    expect(readSplitRow('AAPL', { split: '2/1' }, META).reject).toMatchObject({ date: null, reason: 'malformed_split' });
  });
  it('a 1:1 row changes nothing and is said as such', () => {
    expect(readSplitRow('AAPL', { date: '2026-03-03', split: '1.000000/1.000000' }, META)).toEqual({ noop: { symbol: 'AAPL', date: '2026-03-03', split: '1.000000/1.000000' } });
  });
  it('a whole-market file\'s rows: each read for the symbol its code names, in file order', () => {
    const rows = [
      { code: 'BRK.B', exchange: 'US', date: '2026-12-16', split: '3/1' },
      { code: 'AGL', exchange: 'US', date: '2026-12-16', split: 'bad' },
      { code: 'MSFT', exchange: 'US', date: '2026-12-16', split: '1/1' },
      { code: 'ab c', date: '2026-12-16', split: '2/1' }, // not a code of ours
    ];
    const out = splitsOfFileRows(rows, META);
    expect(out.splits.map((x) => [x.symbol, x.ratio])).toEqual([['BRK-B', 3]]);
    expect(out.rejects.map((x) => [x.symbol, x.reason])).toEqual([['AGL', 'malformed_split']]);
    expect(out.noops.map((x) => x.symbol)).toEqual(['MSFT']);
  });
  it('one stock\'s own list: its rows carry no code; every row is that stock\'s', () => {
    const out = splitsOfSymbolRows('AGL', [{ date: '2025-11-03', split: '1/10' }, { date: '2026-01-07', split: '1.000000/25.000000' }], META);
    expect(out.splits.map((x) => [x.symbol, x.date, x.ratio])).toEqual([['AGL', '2025-11-03', 0.1], ['AGL', '2026-01-07', 0.04]]);
    expect(splitsOfSymbolRows('AGL', { error: 'not a list' }, META)).toEqual({ splits: [], rejects: [], noops: [] });
  });
});

describe('the basis of a fetch: the latest session closed at the fetch time', () => {
  it.each([
    ['Saturday morning', '2026-01-10T15:00:00.000Z', '2026-01-09'],
    ['Thursday morning, before its close', '2026-01-08T15:00:00.000Z', '2026-01-07'],
    ['the moment of Thursday\'s close (21:00 UTC in January)', '2026-01-08T21:00:00.000Z', '2026-01-08'],
    ['a second before it', '2026-01-08T20:59:59.000Z', '2026-01-07'],
    ['the morning after a holiday (Friday 26 Dec, after Christmas)', '2026-12-26T15:00:00.000Z', '2026-12-24'],
  ])('%s', (_n, at, basis) => {
    expect(basisOf(at)).toBe(basis);
  });
  it('an unreadable time has no basis, never a guessed one', () => {
    for (const bad of [null, undefined, '', 'yesterday', 42]) expect(basisOf(bad)).toBe(null);
  });
  it('sessionOf is the calendar\'s own answer, remembered', () => {
    for (const d of ['2026-01-02', '2026-12-25', '2026-11-27']) expect(sessionOf(d)).toEqual(getSessionForDate(d));
    expect(sessionOf('2026-01-02')).toBe(sessionOf('2026-01-02'));
  });
});

describe('restating, on copies (ruling 4: prices divided, volume multiplied; stored bars never changed)', () => {
  const bars = [
    { date: '2026-01-09', open: 16.5, high: 17.2, low: 16.4, close: 16.9, volume: 100_000 },
    { date: '2026-01-07', open: 16.6, high: 17, low: 16.2, close: 16.8, volume: 90_000 },
    { date: '2026-01-06', open: 0.66, high: 0.69, low: 0.65, close: 0.6736, volume: 2_500_000 },
    { date: '2026-01-05', open: 0.64, high: 0.7, low: 0.63, close: 0.68, volume: null },
  ];
  it('a bar before the split\'s date is divided by its ratio (prices) and multiplied (volume); on or after it, untouched', () => {
    const copy = JSON.parse(JSON.stringify(bars));
    const out = restateBars(bars, [{ date: '2026-01-07', ratio: 0.04 }]);
    expect(bars).toEqual(copy);
    expect(out.map((b) => b.factor)).toEqual([1, 1, 0.04, 0.04]);
    expect(out[0]).toEqual({ ...bars[0], factor: 1 });
    expect(out[1]).toEqual({ ...bars[1], factor: 1 });
    expect(out[2]).toEqual({ date: '2026-01-06', open: 0.66 / 0.04, high: 0.69 / 0.04, low: 0.65 / 0.04, close: 0.6736 / 0.04, volume: 2_500_000 * 0.04, factor: 0.04 });
    expect(out[2].close).toBeCloseTo(16.84, 12);
    expect(out[3].volume).toBe(null); // the volume policy still sees what the vendor said
  });
  it('two splits compound for the bars before both', () => {
    const out = restateBars(bars, [{ date: '2026-01-09', ratio: 2 }, { date: '2026-01-07', ratio: 0.04 }]);
    expect(out.map((b) => b.factor)).toEqual([1, 2, 0.08, 0.08]);
    expect(out[1].close).toBe(16.8 / 2);
  });
});
