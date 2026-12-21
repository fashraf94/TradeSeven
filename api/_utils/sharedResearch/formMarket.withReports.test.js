// api/_utils/sharedResearch/formMarket.withReports.test.js
//
// Beta task 3.1, the founder's ruling R-4: readEarningsDates asked `withReports: true` also answers each report's timing
// and fiscal period beside the dates, as the vendor's row states them (or null, never guessed). R-4's first condition:
// `dates` stays byte for byte what it is, and without the option the answer is exactly as before (formMarket.test.js is
// untouched and passes). The network is a fake: no row here reaches EODHD.

import { describe, it, expect } from 'vitest';
import { readEarningsDates } from './formMarket.js';

const jsonOf = (body, { ok = true, status = 200 } = {}) => async () => ({ ok, status, json: async () => body });
const KEY = 'test-key';
const ARGS = { symbols: ['DE', 'BRK-B', 'CAT', 'GEF-B'], from: '2026-12-10', to: '2027-01-10', apiKey: KEY };
const ROWS = [
  { code: 'DE.US', report_date: '2026-12-15', date: '2026-10-31', before_after_market: 'BeforeMarket', currency: 'USD' },
  { code: 'DE.US', report_date: '2026-12-15', date: '2026-10-31', before_after_market: 'BeforeMarket', currency: 'USD' },
  { code: 'DE.US', report_date: '2027-01-05', date: null, before_after_market: null },
  { code: 'BRK-B.US', report_date: '2026-12-20', date: '2026-09-30', before_after_market: '' },
  { code: 'BRK-B.US', report_date: '2026-12-20', date: 'Q3', before_after_market: 'AfterMarket' },
  { code: 'XOM.US', report_date: '2026-12-11', date: '2026-09-30', before_after_market: 'AfterMarket' },
  { code: 'CAT.US', report_date: 'soon', date: '2026-09-30', before_after_market: 'AfterMarket' },
  { code: 'GEF-B.US', report_date: '2026-12-18', before_after_market: 'after market close' },
];

describe('readEarningsDates, asked withReports (R-4)', () => {
  it('each report as the row states it: timing word for word or null, the fiscal period (the row\'s `date`) or null; once per (date, period, timing), sorted', async () => {
    const r = await readEarningsDates({ ...ARGS, fetchImpl: jsonOf({ type: 'Earnings', earnings: ROWS }), withReports: true });
    expect(r).toEqual({
      ok: true,
      dates: { DE: ['2026-12-15', '2027-01-05'], 'BRK-B': ['2026-12-20'], 'GEF-B': ['2026-12-18'] },
      reports: {
        DE: [{ date: '2026-12-15', timing: 'BeforeMarket', period: '2026-10-31' }, { date: '2027-01-05', timing: null, period: null }],
        // by date, then period (none first), then timing
        'BRK-B': [{ date: '2026-12-20', timing: 'AfterMarket', period: null }, { date: '2026-12-20', timing: null, period: '2026-09-30' }],
        'GEF-B': [{ date: '2026-12-18', timing: 'after market close', period: null }],
      },
    });
  });
  it('R-4\'s first condition: `dates` is the same with and without the option, and without it the answer is exactly as before (no `reports` key)', async () => {
    const without = await readEarningsDates({ ...ARGS, fetchImpl: jsonOf(ROWS) });
    const asked = await readEarningsDates({ ...ARGS, fetchImpl: jsonOf(ROWS), withReports: true });
    expect(JSON.stringify(asked.dates)).toBe(JSON.stringify(without.dates));
    expect(Object.keys(without)).toEqual(['ok', 'dates']);
    for (const notAsked of [false, 'true', 1, null]) {
      expect(await readEarningsDates({ ...ARGS, fetchImpl: jsonOf(ROWS), withReports: notAsked })).toEqual(without);
    }
  });
  it('no symbols: nothing read, an empty `reports` beside the empty `dates`; a failed read is the same failure either way', async () => {
    const never = () => { throw new Error('called'); };
    expect(await readEarningsDates({ ...ARGS, symbols: [], fetchImpl: never, withReports: true })).toEqual({ ok: true, dates: {}, reports: {} });
    expect(await readEarningsDates({ ...ARGS, symbols: [], fetchImpl: never })).toEqual({ ok: true, dates: {} });
    const failed = jsonOf({}, { ok: false, status: 503 });
    expect(await readEarningsDates({ ...ARGS, fetchImpl: failed, withReports: true })).toEqual({ ok: false, reason: 'http_503' });
    expect(await readEarningsDates({ ...ARGS, apiKey: '', fetchImpl: failed, withReports: true })).toEqual({ ok: false, reason: 'no_key' });
  });
  it('a symbol written with a dot ("BRK.B") reads as nothing either way: the reader matches rows back to "BRK-B" (as before, left as it is; the wake marks such a symbol unknown, planWakes/earnings.js)', async () => {
    const r = await readEarningsDates({ ...ARGS, symbols: ['BRK.B'], fetchImpl: jsonOf(ROWS), withReports: true });
    expect(r).toEqual({ ok: true, dates: {}, reports: {} });
    expect(await readEarningsDates({ ...ARGS, symbols: ['BRK.B'], fetchImpl: jsonOf(ROWS) })).toEqual({ ok: true, dates: {} });
  });
  it('the request is the same either way (one URL, the same symbols and window)', async () => {
    const seen = [];
    const fetchImpl = async (url) => { seen.push(url); return jsonOf(ROWS)(); };
    await readEarningsDates({ ...ARGS, fetchImpl });
    await readEarningsDates({ ...ARGS, fetchImpl, withReports: true });
    expect(seen).toHaveLength(2);
    expect(seen[1]).toBe(seen[0]);
  });
});

describe('rows that disagree are kept apart, never collapsed to one (R-4, second condition; the review\'s E34)', () => {
  it('two rows of one date and period that differ only in timing: two reports, each with its own timing', async () => {
    const rows = [
      { code: 'DE.US', report_date: '2026-12-15', date: '2026-10-31', before_after_market: 'BeforeMarket' },
      { code: 'DE.US', report_date: '2026-12-15', date: '2026-10-31', before_after_market: 'AfterMarket' },
    ];
    const r = await readEarningsDates({ symbols: ['DE'], from: '2026-12-10', to: '2027-01-10', apiKey: KEY, fetchImpl: jsonOf(rows), withReports: true });
    expect(r.reports.DE.map((x) => x.timing).sort()).toEqual(['AfterMarket', 'BeforeMarket']);
    expect(r.dates.DE).toEqual(['2026-12-15']);
  });
});
