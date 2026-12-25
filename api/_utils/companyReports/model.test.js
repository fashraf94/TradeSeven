// api/_utils/companyReports/model.test.js
//
// Monitoring in tabs, the server half, Part A: what a new read of the report dates replaces, what it keeps, and what a
// stored document is read as. The run's own rows (whose companies, what fails) are run.test.js's.

import { describe, it, expect } from 'vitest';
import { ALL_TICKERS } from '../rankingConfig.js';
import {
  EMPTY_WIPES_AT, REPORTS_AHEAD_SESSIONS, REPORTS_BACK_SESSIONS, REPORTS_KEPT_DAYS, REPORT_DATES_COLLECTION, REPORT_DATES_SCHEMA_ID,
  isReportSymbol, losesDates, recordAfterRead, reportDatesOf, reportsInWindow,
} from './model.js';

const NIGHT = '2026-12-15';
const WINDOW = { from: '2026-12-08', through: '2027-03-18' };
const READ_AT = '2026-12-16T11:45:09.000Z';
const report = (date, timing = 'BeforeMarket', period = '2026-10-31') => ({ date, timing, period });
const stored = (reports, over = {}) => ({ schema: REPORT_DATES_SCHEMA_ID, symbol: 'DE', night: '2026-12-14', readAt: '2026-12-15T11:45:00.000Z', from: '2026-12-07', through: '2027-03-17', reports, ...over });
const held = (reports, over) => reportDatesOf(stored(reports, over), 'DE');
const after = (reports, before = null) => recordAfterRead({ symbol: 'DE', night: NIGHT, readAt: READ_AT, window: WINDOW, reports, held: before });
const days = (record) => record.reports.map((r) => r.date);

it('its names and its numbers, as the build prompt gives them', () => {
  expect([REPORT_DATES_COLLECTION, REPORT_DATES_SCHEMA_ID]).toEqual(['companyReportDates', 'fantasytrades.companyReportDates/1']);
  expect([REPORTS_BACK_SESSIONS, REPORTS_AHEAD_SESSIONS, REPORTS_KEPT_DAYS, EMPTY_WIPES_AT]).toEqual([5, 63, 130, 2]);
});

describe('which symbols can name a document', () => {
  it('every stock of the game\'s list can, and a share class as both lists write one', () => {
    // (the wider list was checked once, by hand, on 25 Dec 2026: none of its stocks is refused; a stock that ever is, the
    // run counts as one it cannot ask for)
    expect(ALL_TICKERS.length).toBeGreaterThan(200);
    expect([...ALL_TICKERS, 'BRK-B', 'BF-B', 'GEF-B'].filter((s) => !isReportSymbol(s))).toEqual([]);
  });
  it.each(['', ' ', 'de', 'DE/CAT', '../DE', '..', '.', '-DE', '__DE__', 'DE ', null, undefined, 7, {}, 'ABCDEFGHIJKLMNOP'])('%j cannot', (s) => expect(isReportSymbol(s)).toBe(false));
});

describe('the document a read makes', () => {
  it('names the stock, the night, when it was read, the window and the reports, and nothing else', () => {
    expect(after([report('2027-02-18')])).toEqual({
      schema: REPORT_DATES_SCHEMA_ID, symbol: 'DE', night: NIGHT, readAt: READ_AT, from: '2026-12-08', through: '2027-03-18', reports: [report('2027-02-18')],
    });
  });
  it('a report date that moved: only the new date stays', () => {
    expect(days(after([report('2027-02-25')], held([report('2027-02-18')])))).toEqual(['2027-02-25']);
  });
  it('a report date that vanished: gone from the document', () => {
    expect(days(after([], held([report('2027-02-18')])))).toEqual([]);
  });
  it('everything from the window\'s first day on is the new read\'s; a report dated before it stays', () => {
    const before = held([report('2026-11-24'), report('2026-12-07'), report('2026-12-08'), report('2026-12-09')]);
    expect(days(after([report('2027-02-18')], before))).toEqual(['2026-11-24', '2026-12-07', '2027-02-18']);
  });
  it('a past report stays 130 calendar days behind the night, and not 131', () => {
    // 15 Dec 2026 less 130 days is 7 Aug 2026
    expect(days(after([], held([report('2026-08-06'), report('2026-08-07'), report('2026-08-08')])))).toEqual(['2026-08-07', '2026-08-08']);
  });
  it('two reports in the window, and two rows of one day, are kept as the vendor gave them, the oldest first', () => {
    const rows = [report('2027-03-10', null, '2027-01-31'), report('2026-12-16'), report('2027-03-10', 'AfterMarket', '2027-01-31'), report('2026-12-16')];
    expect(after(rows).reports).toEqual([report('2026-12-16'), report('2027-03-10', null, '2027-01-31'), report('2027-03-10', 'AfterMarket', '2027-01-31')]);
  });
  it('the vendor\'s answer is never taken past the window it was asked for', () => {
    expect(days(after([report('2026-12-07'), report('2026-12-08'), report('2027-03-18'), report('2027-03-19')]))).toEqual(['2026-12-08', '2027-03-18']);
    expect(reportsInWindow([report('2027-02-31'), report('2027-02-18', '', '2026-10-31'), { date: '2027-02-18' }, null, 'x'], WINDOW)).toEqual([]);
    expect(reportsInWindow(undefined, WINDOW)).toEqual([]);
  });
  it('only a report\'s own three fields are kept of it', () => {
    expect(after([{ ...report('2027-02-18'), epsActual: 1.2, userId: 'x' }]).reports).toEqual([report('2027-02-18')]);
  });
});

describe('would a read with no report take a date away', () => {
  it.each([
    ['nothing stored', null, false],
    ['a document with no date', held([]), false],
    ['only dates before the window', held([report('2026-12-07')]), false],
    ['a date on the window\'s first day', held([report('2026-12-08')]), true],
    ['a date ahead', held([report('2027-02-18')]), true],
  ])('%s: %s', (_, before, loses) => expect(losesDates(before, WINDOW)).toBe(loses));
});

describe('a stored document as its readers take it', () => {
  it('gives back what the run wrote, without the schema', () => {
    const { schema: _schema, ...rest } = after([report('2027-02-18')]);
    expect(reportDatesOf(after([report('2027-02-18')]), 'DE')).toEqual(rest);
  });
  it.each([
    ['none', null], ['a text', 'x'], ['another stock\'s', stored([], { symbol: 'CAT' })], ['another schema', stored([], { schema: 'fantasytrades.companyReportDates/2' })],
    ['no night', stored([], { night: null })], ['a night that is no day', stored([], { night: '2026-02-30' })], ['no first day', stored([], { from: undefined })],
    ['no last day', stored([], { through: '' })], ['no time', stored([], { readAt: 'yesterday' })], ['no list', stored(null)],
    ['a report with no day', stored([{ timing: null, period: null }])], ['a report with a timing that is no text', stored([report('2027-02-18', 3)])], ['a report with a period that is no day', stored([report('2027-02-18', null, 'Q4')])],
  ])('%s: null, never guessed', (_, data) => expect(reportDatesOf(data, 'DE')).toBe(null));
});
