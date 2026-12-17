// api/_utils/dailyBars/file.test.js
//
// Beta task 5.1 — from the night's file to the night's bars (rules 6 and 7): our rows kept as received; one bar per
// symbol on the RAW basis with the adjusted close beside it; every symbol without a bar counted with its reason.

import { describe, it, expect } from 'vitest';
import { keepOurRows, barOfRow, barsOfNight, countDated, lackCounts } from './file.js';
import { KEPT_SYMBOLS, KEPT_SET, LIST_STOCKS } from './list.js';
import { LACK_REASONS, SOURCE } from './constants.js';
import { bulkFile, rowFor } from './__fixtures__/bulkFile.js';

const S = '2026-12-15';
const AT = '2026-12-16T10:15:03.000Z';

describe('keepOurRows: our rows, exactly as received, in file order', () => {
  it('keeps the rows of kept symbols only, untouched, and counts the whole file', () => {
    const file = bulkFile(S, { extra: 25 });
    const out = keepOurRows(file);
    expect(out.ok).toBe(true);
    expect(out.rowCount).toBe(file.length);
    expect(out.rows).toHaveLength(KEPT_SYMBOLS.length);
    expect(out.rows).toEqual(file.filter((r) => KEPT_SET.has(r.code)));
    expect(out.rows[0]).toBe(file.find((r) => KEPT_SET.has(r.code)));
  });
  it('keeps a share class whose code carries a dot or .US, as received', () => {
    const rows = [{ ...rowFor('BRK-B', S), code: 'BRK.B' }, { ...rowFor('AAPL', S), code: 'AAPL.US' }, rowFor('NOTOURS', S)];
    expect(keepOurRows(rows).rows).toEqual(rows.slice(0, 2));
  });
  it('a payload that is not an array keeps nothing and says so', () => {
    expect(keepOurRows({ error: 'x' })).toEqual({ ok: false, reason: 'not_an_array', rowCount: null, rows: [] });
  });
});

describe('barOfRow: the raw basis, with the adjusted close beside it', () => {
  it('the bar\'s close is the RAW close, never the adjusted close (planted: the adjusted close used as the basis)', () => {
    const row = rowFor('AAPL', S, { open: 50.11, high: 52.37, low: 49.83, close: 51.77, adjusted_close: 25.89, volume: 4400 });
    expect(barOfRow(row, AT)).toEqual({ open: 50.11, high: 52.37, low: 49.83, close: 51.77, volume: 4400, adjustedClose: 25.89, fetchedAt: AT, source: SOURCE });
  });
  it('a missing adjusted close is kept as null, never filled from the close', () => {
    const row = rowFor('AAPL', S, { adjusted_close: null });
    expect(barOfRow(row, AT).adjustedClose).toBe(null);
    const { adjusted_close: _drop, ...without } = rowFor('AAPL', S);
    expect(barOfRow(without, AT).adjustedClose).toBe(null);
  });
  it('a volume of zero or null is kept as given', () => {
    expect(barOfRow(rowFor('AAPL', S, { volume: 0 }), AT).volume).toBe(0);
    expect(barOfRow(rowFor('AAPL', S, { volume: null }), AT).volume).toBe(null);
  });
  it.each([
    ['a zero open', { open: 0 }], ['a missing high', { high: null }], ['a negative low', { low: -1 }],
    ['a missing raw close (the adjusted close never stands in)', { close: null, adjusted_close: 10.37 }],
    ['a text price', { close: 'n/a' }], ['an infinite price', { high: Infinity }],
  ])('%s is no bar', (_name, patch) => {
    expect(barOfRow(rowFor('AAPL', S, patch), AT)).toBe(null);
  });
});

describe('barsOfNight: one bar per symbol, or a reason', () => {
  it('a full file gives every kept symbol a bar, and lacks none', () => {
    const { bars, lacked } = barsOfNight({ rows: keepOurRows(bulkFile(S)).rows, session: S, fetchedAt: AT });
    expect(Object.keys(bars)).toHaveLength(2485);
    expect(lacked).toEqual({});
  });
  it('each reason, said and never guessed', () => {
    const rows = keepOurRows(bulkFile(S, {
      omit: ['AAPL'],
      dupes: ['MSFT'],
      patch: { NVDA: { date: '2026-12-12' }, XOM: { close: 0 } },
    })).rows;
    const { bars, lacked } = barsOfNight({ rows, session: S, fetchedAt: AT });
    expect(lacked).toEqual({ AAPL: 'not_in_file', MSFT: 'duplicate_rows', NVDA: 'stale_date', XOM: 'unusable_price' });
    for (const s of ['AAPL', 'MSFT', 'NVDA', 'XOM']) expect(Object.hasOwn(bars, s)).toBe(false);
    expect(Object.keys(bars)).toHaveLength(2481);
  });
  it('two rows for one symbol are never chosen between, even when one is stale', () => {
    const rows = [rowFor('AAPL', S), rowFor('AAPL', '2026-12-12')];
    expect(barsOfNight({ rows, session: S, fetchedAt: AT, kept: ['AAPL'] }).lacked).toEqual({ AAPL: 'duplicate_rows' });
  });
  it('a dot-spelled share class gets its bar under the dashed name', () => {
    const rows = keepOurRows(bulkFile(S, { dotted: true })).rows;
    const { bars, lacked } = barsOfNight({ rows, session: S, fetchedAt: AT });
    expect(lacked).toEqual({});
    expect(bars['BRK-B'].close).toBe(rowFor('BRK-B', S).close);
  });
  it('every bar carries the night\'s fetch time and source', () => {
    const { bars } = barsOfNight({ rows: [rowFor('AAPL', S)], session: S, fetchedAt: AT, kept: ['AAPL'] });
    expect([bars.AAPL.fetchedAt, bars.AAPL.source]).toEqual([AT, SOURCE]);
  });
});

describe('the counts', () => {
  it('countDated counts the listed symbols with a row dated the session, once each', () => {
    const rows = keepOurRows(bulkFile(S, { omit: ['AAPL'], dupes: ['MSFT'], patch: { NVDA: { date: '2026-12-12' } } })).rows;
    expect(countDated(rows, S, LIST_STOCKS)).toBe(LIST_STOCKS.length - 2);
  });
  it('lackCounts names every reason, zero included', () => {
    expect(lackCounts({ AAPL: 'not_in_file', SPY: 'stale_date' }, ['AAPL', 'MSFT'], LACK_REASONS)).toEqual({ not_in_file: 1, duplicate_rows: 0, stale_date: 0, unusable_price: 0 });
  });
});
