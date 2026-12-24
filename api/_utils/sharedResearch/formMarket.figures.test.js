// api/_utils/sharedResearch/formMarket.figures.test.js
//
// Beta task 3.2, the plan thread's ruling 5 of 22 Dec 2026 ("Earnings per share only... The reader's default answer stays
// byte for byte the same, held by a test."): readEarningsDates asked `withReports: true` AND `withFigures: true` also
// answers each report's earnings per share as the vendor's row states them, stated and expected, or null (never guessed).
// Without both, every answer is byte for byte what it was: the form's `{ ok, dates }` and the wake job's reports of
// `{ date, timing, period }`. The answers of before are written out here by hand, as text, so a change to either is a
// red row and not a silent one. The network is a fake: no row here reaches EODHD.

import { describe, it, expect } from 'vitest';
import { readEarningsDates } from './formMarket.js';

const KEY = 'test-key-figures';
const ARGS = { symbols: ['DE', 'CAT', 'BRK-B'], from: '2026-12-10', to: '2027-01-10', apiKey: KEY };

/** A fake vendor that keeps every address it was asked. */
function vendorOf(body, { ok = true, status = 200 } = {}) {
  const urls = [];
  return { urls, fetchImpl: async (url) => { urls.push(url); return { ok, status, json: async () => body }; } };
}

// the vendor's rows, with its earnings-per-share fields in every state a row can give them
const ROWS = [
  { code: 'DE.US', report_date: '2026-12-15', date: '2026-10-31', before_after_market: 'BeforeMarket', actual: 4.77, estimate: 4.52 },
  { code: 'DE.US', report_date: '2027-01-05', date: null, before_after_market: null, actual: null, estimate: 2.2 },
  { code: 'CAT.US', report_date: '2026-12-18', date: '2026-09-30', before_after_market: 'AfterMarket', actual: '5.31', estimate: Number.NaN },
  { code: 'BRK-B.US', report_date: '2026-12-20', date: '2026-09-30', before_after_market: 'AfterMarket', actual: -0.13, estimate: 0 },
  { code: 'XOM.US', report_date: '2026-12-11', date: '2026-09-30', before_after_market: 'AfterMarket', actual: 9.99, estimate: 9.98 },
];
/** The same rows as the vendor sent them before anyone read a figure: no `actual`, no `estimate`. */
const bare = (rows) => rows.map((row) => { const copy = { ...row }; delete copy.actual; delete copy.estimate; return copy; });

// what the reader answered before this option existed, written by hand
const DEFAULT_BEFORE = '{"ok":true,"dates":{"DE":["2026-12-15","2027-01-05"],"CAT":["2026-12-18"],"BRK-B":["2026-12-20"]}}';
const REPORTS_BEFORE = '{"ok":true,"dates":{"DE":["2026-12-15","2027-01-05"],"CAT":["2026-12-18"],"BRK-B":["2026-12-20"]},'
  + '"reports":{"DE":[{"date":"2026-12-15","timing":"BeforeMarket","period":"2026-10-31"},{"date":"2027-01-05","timing":null,"period":null}],'
  + '"CAT":[{"date":"2026-12-18","timing":"AfterMarket","period":"2026-09-30"}],'
  + '"BRK-B":[{"date":"2026-12-20","timing":"AfterMarket","period":"2026-09-30"}]}}';

describe('readEarningsDates, not asked for figures: byte for byte as before (ruling 5)', () => {
  it('the form\'s default answer is the text it was, whether or not the vendor\'s rows carry figures', async () => {
    for (const rows of [ROWS, bare(ROWS)]) {
      expect(JSON.stringify(await readEarningsDates({ ...ARGS, fetchImpl: vendorOf(rows).fetchImpl }))).toBe(DEFAULT_BEFORE);
      expect(JSON.stringify(await readEarningsDates({ ...ARGS, fetchImpl: vendorOf({ type: 'Earnings', earnings: rows }).fetchImpl }))).toBe(DEFAULT_BEFORE);
    }
  });
  it('the wake job\'s answer (withReports) is the text it was: no figure in any report, whatever the rows carry', async () => {
    for (const rows of [ROWS, bare(ROWS)]) {
      const text = JSON.stringify(await readEarningsDates({ ...ARGS, fetchImpl: vendorOf(rows).fetchImpl, withReports: true }));
      expect(text).toBe(REPORTS_BEFORE);
      expect(text).not.toMatch(/eps|actual|estimate|4\.77|4\.52|2\.2|5\.31/i);
    }
  });
  it('withFigures alone, or anything that is not exactly `true`, changes nothing', async () => {
    // without withReports: the default answer, to the byte
    for (const withFigures of [true, false, 'true', 1, null, undefined]) {
      expect(JSON.stringify(await readEarningsDates({ ...ARGS, fetchImpl: vendorOf(ROWS).fetchImpl, withFigures }))).toBe(DEFAULT_BEFORE);
      expect(JSON.stringify(await readEarningsDates({ ...ARGS, fetchImpl: vendorOf(ROWS).fetchImpl, withReports: 'true', withFigures }))).toBe(DEFAULT_BEFORE);
    }
    // with withReports: the wake job's answer, to the byte, unless withFigures is exactly true
    for (const withFigures of [false, 'true', 1, null, undefined, {}]) {
      expect(JSON.stringify(await readEarningsDates({ ...ARGS, fetchImpl: vendorOf(ROWS).fetchImpl, withReports: true, withFigures }))).toBe(REPORTS_BEFORE);
    }
    // planted: asked for both, the text is no longer the old one (so the rows above can fail)
    expect(JSON.stringify(await readEarningsDates({ ...ARGS, fetchImpl: vendorOf(ROWS).fetchImpl, withReports: true, withFigures: true }))).not.toBe(REPORTS_BEFORE);
  });
  it('the request is the same either way: one address, the same text, whatever is asked', async () => {
    const asked = [];
    for (const options of [{}, { withReports: true }, { withFigures: true }, { withReports: true, withFigures: true }]) {
      const vendor = vendorOf(ROWS);
      await readEarningsDates({ ...ARGS, fetchImpl: vendor.fetchImpl, ...options });
      expect(vendor.urls).toHaveLength(1);
      asked.push(vendor.urls[0]);
    }
    expect(new Set(asked).size).toBe(1);
    expect(asked[0]).toBe(`https://eodhd.com/api/calendar/earnings?symbols=DE.US,CAT.US,BRK-B.US&from=2026-12-10&to=2027-01-10&api_token=${KEY}&fmt=json`);
  });
  it('a failed read, no key and no symbols answer as before, asked for figures or not', async () => {
    const never = () => { throw new Error('called'); };
    for (const options of [{}, { withFigures: true }, { withReports: true, withFigures: true }]) {
      expect(await readEarningsDates({ ...ARGS, fetchImpl: vendorOf({}, { ok: false, status: 503 }).fetchImpl, ...options })).toEqual({ ok: false, reason: 'http_503' });
      expect(await readEarningsDates({ ...ARGS, apiKey: '', fetchImpl: never, ...options })).toEqual({ ok: false, reason: 'no_key' });
      expect(await readEarningsDates({ ...ARGS, fetchImpl: vendorOf('not rows').fetchImpl, ...options })).toEqual({ ok: false, reason: 'unreadable' });
      expect(await readEarningsDates({ ...ARGS, from: 'soon', fetchImpl: never, ...options })).toEqual({ ok: false, reason: 'bad_window' });
    }
    expect(await readEarningsDates({ ...ARGS, symbols: [], fetchImpl: never, withFigures: true })).toEqual({ ok: true, dates: {} });
    expect(await readEarningsDates({ ...ARGS, symbols: [], fetchImpl: never, withReports: true, withFigures: true })).toEqual({ ok: true, dates: {}, reports: {} });
  });
});

describe('readEarningsDates, asked withReports and withFigures: earnings per share as the row states them', () => {
  it('each report also carries epsActual and epsEstimate: a number, or null when the row gives none or gives anything that is not a number', async () => {
    const r = await readEarningsDates({ ...ARGS, fetchImpl: vendorOf(ROWS).fetchImpl, withReports: true, withFigures: true });
    expect(r).toEqual({
      ok: true,
      dates: { DE: ['2026-12-15', '2027-01-05'], CAT: ['2026-12-18'], 'BRK-B': ['2026-12-20'] },
      reports: {
        DE: [
          { date: '2026-12-15', timing: 'BeforeMarket', period: '2026-10-31', epsActual: 4.77, epsEstimate: 4.52 },
          // no stated figure yet: null, and the expected one as given
          { date: '2027-01-05', timing: null, period: null, epsActual: null, epsEstimate: 2.2 },
        ],
        // a figure written as text is not read as a number, and "not a number" is not a figure
        CAT: [{ date: '2026-12-18', timing: 'AfterMarket', period: '2026-09-30', epsActual: null, epsEstimate: null }],
        // a loss and a zero are figures
        'BRK-B': [{ date: '2026-12-20', timing: 'AfterMarket', period: '2026-09-30', epsActual: -0.13, epsEstimate: 0 }],
      },
    });
    // a symbol that was not asked for is in neither part, figures or no figures
    expect(JSON.stringify(r)).not.toMatch(/XOM|9\.99|9\.98/);
  });
  it('rows with no figure fields at all: every report\'s two figures are null, and nothing else moves', async () => {
    const withFigures = await readEarningsDates({ ...ARGS, fetchImpl: vendorOf(bare(ROWS)).fetchImpl, withReports: true, withFigures: true });
    const stripped = { ...withFigures, reports: Object.fromEntries(Object.entries(withFigures.reports).map(([s, list]) => [s, list.map(({ epsActual, epsEstimate, ...rest }) => { expect([epsActual, epsEstimate]).toEqual([null, null]); return rest; })])) };
    expect(JSON.stringify(stripped)).toBe(REPORTS_BEFORE);
  });
  it('`dates` is the same text with and without figures, and only the two figure keys are added to a report', async () => {
    const plain = await readEarningsDates({ ...ARGS, fetchImpl: vendorOf(ROWS).fetchImpl, withReports: true });
    const figures = await readEarningsDates({ ...ARGS, fetchImpl: vendorOf(ROWS).fetchImpl, withReports: true, withFigures: true });
    expect(JSON.stringify(figures.dates)).toBe(JSON.stringify(plain.dates));
    expect(Object.keys(figures)).toEqual(['ok', 'dates', 'reports']);
    for (const [symbol, list] of Object.entries(figures.reports)) {
      expect(list.map((r) => Object.keys(r))).toEqual(list.map(() => ['date', 'timing', 'period', 'epsActual', 'epsEstimate']));
      expect(list.map(({ date, timing, period }) => ({ date, timing, period }))).toEqual(plain.reports[symbol]);
    }
  });
  it('a report the vendor lists twice is still answered once (by date, period and timing), with one row\'s figures: the later row\'s', async () => {
    const twice = [
      { code: 'DE.US', report_date: '2026-12-15', date: '2026-10-31', before_after_market: 'BeforeMarket', actual: null, estimate: 4.52 },
      { code: 'DE.US', report_date: '2026-12-15', date: '2026-10-31', before_after_market: 'BeforeMarket', actual: 4.77, estimate: 4.52 },
    ];
    const r = await readEarningsDates({ ...ARGS, symbols: ['DE'], fetchImpl: vendorOf(twice).fetchImpl, withReports: true, withFigures: true });
    expect(r.reports).toEqual({ DE: [{ date: '2026-12-15', timing: 'BeforeMarket', period: '2026-10-31', epsActual: 4.77, epsEstimate: 4.52 }] });
  });
});
