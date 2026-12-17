// api/_utils/dailyBars/file.test.js
//
// Beta task 5.1 — from the night's file to the night's bars (rules 6 and 7): our rows kept as the vendor wrote them
// (ruling Q-13); one bar per symbol on the RAW basis with the adjusted close beside it; every symbol without a bar
// counted with its reason; the ready check's counts.

import { describe, it, expect } from 'vitest';
import { keepOurRows, splitTopLevelArray, barOfRow, barsOfNight, countDated, countStale, lackCounts } from './file.js';
import { dayFileOf, rowsOfDayFile } from './store.js';
import { KEPT_SYMBOLS, KEPT_SET, LIST_STOCKS } from './list.js';
import { LACK_REASONS, SOURCE } from './constants.js';
import { bulkFile, rowFor, asDownload, bulkText } from './__fixtures__/bulkFile.js';

const S = '2026-12-15';
const AT = '2026-12-16T10:15:03.000Z';

describe('keepOurRows: our rows, exactly as fetched, in file order', () => {
  it('keeps the rows of kept symbols only, each as the vendor wrote it, and counts the whole file', () => {
    const file = bulkFile(S, { extra: 25 });
    const dl = asDownload(file);
    const out = keepOurRows(dl);
    expect(out.ok).toBe(true);
    expect(out.rowCount).toBe(file.length);
    expect(out.rows).toHaveLength(KEPT_SYMBOLS.length);
    expect(out.rows).toEqual(file.filter((r) => KEPT_SET.has(r.code)));
    expect(out.rowTexts).toHaveLength(KEPT_SYMBOLS.length);
    // each kept text is a piece of the body, byte for byte, and reads back as its row
    for (const [i, t] of out.rowTexts.entries()) {
      expect(dl.text.includes(t)).toBe(true);
      expect(JSON.parse(t)).toEqual(out.rows[i]);
    }
  });
  it('the night\'s file keeps the text as fetched, never re-written (planted: rows stored as JSON.stringify gives them)', () => {
    const rows = [rowFor('AAPL', S, { open: 250.1, high: 252, low: 249.3, close: 251.2, adjusted_close: 251.2 }), rowFor('ZZQ1', S)];
    const dl = asDownload(rows);
    expect(dl.text).toContain('"open":250.10,"high":252.00');
    const out = keepOurRows(dl);
    const made = dayFileOf({ session: S, download: { request: 'r', fetchedAt: AT, bytes: 1, sha256: 'h' }, rowTexts: out.rowTexts, rowCount: out.rowCount, list: {} });
    expect(made.doc.rowsJson).toBe(`[${dl.text.slice(1, dl.text.indexOf(',\n'))}]`);
    expect(made.doc.rowsJson).toContain('"open":250.10,"high":252.00');
    expect(made.doc.rowsJson).not.toBe(JSON.stringify(out.rows));
    expect(rowsOfDayFile(made.doc)).toEqual(out.rows);
  });
  it('keeps a share class whose code carries a dot or .US, as received', () => {
    const rows = [{ ...rowFor('BRK-B', S), code: 'BRK.B' }, { ...rowFor('AAPL', S), code: 'AAPL.US' }, rowFor('NOTOURS', S)];
    const out = keepOurRows(asDownload(rows));
    expect(out.rows).toEqual(rows.slice(0, 2));
    expect(out.rowTexts.map((t) => JSON.parse(t).code)).toEqual(['BRK.B', 'AAPL.US']);
  });
  it('a payload that is not an array keeps nothing and says so', () => {
    expect(keepOurRows({ payload: { error: 'x' }, text: '{"error":"x"}' })).toEqual({ ok: false, reason: 'not_an_array', rowCount: null, rows: [], rowTexts: [] });
  });
  it('a body whose text does not match its parsed rows is refused, never re-written', () => {
    const rows = bulkFile(S, { symbols: ['AAPL', 'MSFT'], extra: 2 });
    const other = bulkText(bulkFile(S, { symbols: ['AAPL', 'XOM'], extra: 2 }));
    expect(keepOurRows({ payload: rows, text: other })).toMatchObject({ ok: false, reason: 'rows_unsplittable', rowCount: 4, rows: [], rowTexts: [] });
    expect(keepOurRows({ payload: rows, text: bulkText(rows.slice(1)) })).toMatchObject({ ok: false, reason: 'rows_unsplittable' });
    expect(keepOurRows({ payload: rows })).toMatchObject({ ok: false, reason: 'rows_unsplittable' });
  });
});

describe('splitTopLevelArray: the texts of the elements, cut exactly', () => {
  it.each([
    ['an empty array', '[]', []],
    ['spaces and newlines around and between', ' [ {"a":1} ,\n {"b":2.50}\n] \n', ['{"a":1}', '{"b":2.50}']],
    ['brackets, braces and commas inside strings', '[{"n":"a,b]}"},{"n":"[x"}]', ['{"n":"a,b]}"}', '{"n":"[x"}']],
    ['an escaped quote and a backslash inside a string', String.raw`[{"n":"say \"hi\", ok\\"},{"m":1}]`, [String.raw`{"n":"say \"hi\", ok\\"}`, '{"m":1}']],
    ['nested arrays and objects', '[{"a":[1,{"b":[2]}]},[3,4]]', ['{"a":[1,{"b":[2]}]}', '[3,4]']],
    ['scalars', '[1, "x", null, true, -2.50e3]', ['1', '"x"', 'null', 'true', '-2.50e3']],
  ])('%s', (_name, text, expected) => {
    expect(splitTopLevelArray(text)).toEqual(expected);
    expect(expected.map((t) => JSON.parse(t))).toEqual(JSON.parse(text));
  });
  it.each([
    ['not an array', '{"a":1}'], ['text after the array', '[1] x'], ['an unclosed array', '[{"a":1}'],
    ['an empty element', '[1,,2]'], ['a trailing comma', '[1,]'], ['not a string', null],
  ])('%s is no array', (_name, text) => {
    expect(splitTopLevelArray(text)).toBe(null);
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
    const { bars, lacked } = barsOfNight({ rows: keepOurRows(asDownload(bulkFile(S))).rows, session: S, fetchedAt: AT });
    expect(Object.keys(bars)).toHaveLength(2485);
    expect(lacked).toEqual({});
  });
  it('each reason, said and never guessed', () => {
    const rows = keepOurRows(asDownload(bulkFile(S, {
      omit: ['AAPL'],
      dupes: ['MSFT'],
      patch: { NVDA: { date: '2026-12-12' }, XOM: { close: 0 } },
    }))).rows;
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
    const rows = keepOurRows(asDownload(bulkFile(S, { dotted: true }))).rows;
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
    const rows = keepOurRows(asDownload(bulkFile(S, { omit: ['AAPL'], dupes: ['MSFT'], patch: { NVDA: { date: '2026-12-12' } } }))).rows;
    expect(countDated(rows, S, LIST_STOCKS)).toBe(LIST_STOCKS.length - 2);
  });
  it('countStale counts the listed symbols with rows but none dated the session; a symbol with no row is not stale', () => {
    const rows = bulkFile(S, { omit: ['AAPL'], dupes: ['MSFT'], patch: { NVDA: { date: '2026-12-12' }, XOM: { date: '2026-12-11' } } });
    rows.push(rowFor('CVX', '2026-12-12'));
    expect(countStale(rows, S, LIST_STOCKS)).toBe(2);
    expect(countStale(rows, S, ['AAPL', 'MSFT', 'CVX'])).toBe(0);
  });
  it('lackCounts names every reason, zero included', () => {
    expect(lackCounts({ AAPL: 'not_in_file', SPY: 'stale_date' }, ['AAPL', 'MSFT'], LACK_REASONS)).toEqual({ not_in_file: 1, duplicate_rows: 0, stale_date: 0, unusable_price: 0 });
  });
});

describe('the mutation lens\'s survivors (file.js)', () => {
  it.each([['null', null], ['absent', undefined]])('an open that is %s is no bar: never a default number, never the close', (_name, open) => {
    const row = rowFor('AAPL', S);
    if (open === undefined) delete row.open; else row.open = open;
    expect(barOfRow(row, AT)).toBe(null);
  });
  it('an escaped quote inside a string does not end it, even where the cut would come out the same in pairs', () => {
    expect(splitTopLevelArray(String.raw`[{"n":"a\"}"},{"m":1}]`)).toEqual([String.raw`{"n":"a\"}"}`, '{"m":1}']);
    expect(splitTopLevelArray(String.raw`["a\\",{"b":"\"],["}]`)).toEqual([String.raw`"a\\"`, String.raw`{"b":"\"],["}`]);
  });
  it('a row dated AFTER the session is stale too, never the session\'s bar', () => {
    const { bars, lacked } = barsOfNight({ rows: [rowFor('AAPL', '2026-12-16'), rowFor('MSFT', '2026-12-14'), rowFor('NVDA', S)], session: S, fetchedAt: AT, kept: ['AAPL', 'MSFT', 'NVDA'] });
    expect(lacked).toEqual({ AAPL: 'stale_date', MSFT: 'stale_date' });
    expect(Object.keys(bars)).toEqual(['NVDA']);
  });
});
