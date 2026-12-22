// api/_utils/setupScan/rows.test.js
//
// Beta task 5.2, session 1 — the scan's rows are 5.1's own row reader's rows. The scan reads the whole list's bars once
// and makes the reader's three pure calls itself (Phase 0, question 1: the reader called once per stock would read each
// night's answers again for every stock); here both run over ONE fake database and must agree on every row.

import { describe, it, expect } from 'vitest';
import { makeFakeDb } from '../dailyBars/__fixtures__/fakeDb.js';
import { readAdapterRows } from '../dailyBars/factsReader.js';
import { factsReadinessOf, readHistories, readNightAnswers } from '../dailyBars/factsRun.js';
import { barOfRow } from '../dailyBars/file.js';
import { nightsWaitedFor } from './night.js';
import { adapterRowsOf, evidenceFor, exactSplitsIn, lookbackFrom } from './rows.js';
import { sessionsBack } from './source.js';
import { barsAfter, keptBars, nightsTo, pullbackBars } from './__fixtures__/scanBars.js';

const SESSION = '2026-12-18';
const SYMBOLS = ['AAPL', 'TR', 'ENHA', 'GEF-B', 'JPM'];

/** A store holding five stocks: one plain, one with an exact split, one with a flagged date and an exact split, one with a gap, one with an unscanned night. */
function store() {
  const docs = {};
  const put = (symbol, bars, splits = {}) => { docs[`dailyBars/${symbol}_2026`] = { symbol, year: 2026, bars: Object.fromEntries(bars.map(({ date, ...b }) => [date, b])), splits }; };
  put('AAPL', [...barsAfter(SESSION, [[101, 102]]), ...pullbackBars(SESSION)]);
  put('TR', keptBars(SESSION), { '2026-11-20': { ratio: 1.03, split: '103/100', source: 's', fetchedAt: 'f' } });
  put('ENHA', keptBars(SESSION), { '2026-10-29': { ratio: 0.1, split: '1/10', source: 's', fetchedAt: 'f' } });
  put('GEF-B', keptBars(SESSION).filter((b) => b.date !== '2026-12-01'));
  put('JPM', keptBars(SESSION), { '2026-12-21': { ratio: 2, split: '2/1', source: 's', fetchedAt: 'f' } }); // after the session: never read
  for (const [d, n] of nightsTo('2026-12-21', {
    '2026-10-26': { held: false, by: 'ratio_check', scan: { indicated: ['ENHA'], unknown: [] } },
    '2026-11-04': { held: false, by: 'ratio_check', scan: null },
  })) docs[`dailyBarNights/${d}`] = { session: d, ...n };
  return makeFakeDb(docs).db;
}

describe('the rows are 5.1\'s own row reader\'s, stock by stock (one database, both paths)', () => {
  it.each(SYMBOLS)('%s: the same rows, dropped count, derivation and answers', async (symbol) => {
    const db = store();
    const from = lookbackFrom(SESSION);
    const theirs = await readAdapterRows(db, symbol, { from, to: SESSION });
    const dates = [...nightsTo(SESSION).keys()].filter((d) => d >= from);
    const history = (await readHistories(db, SYMBOLS, dates)).get(symbol);
    const nights = await readNightAnswers(db, dates);
    const ours = adapterRowsOf({ history, nights, from, to: SESSION });
    expect(theirs.rows.length).toBeGreaterThan(80); // the proof read something
    expect(ours.rows).toEqual(theirs.rows);
    expect(ours.dropped).toBe(theirs.dropped);
    expect(ours.adjustedCloseFrom).toBe('stored_splits');
    expect(Object.fromEntries(ours.answers)).toEqual(theirs.answers);
  });
  it('the five are really five kinds of answer (a proof over identical stocks would prove less)', async () => {
    const db = store();
    const kinds = {};
    for (const s of SYMBOLS) kinds[s] = [...new Set(Object.values((await readAdapterRows(db, s, { from: lookbackFrom(SESSION), to: SESSION })).answers).map((a) => a.kind))].sort();
    expect(kinds).toEqual({ AAPL: ['none', 'unknown'], TR: ['exact', 'none', 'unknown'], ENHA: ['exact', 'indicated', 'none', 'unknown'], 'GEF-B': ['none', 'unknown'], JPM: ['none', 'unknown'] });
  });
});

describe('what a night waits for is 5.1\'s own rule for its facts, over the evaluator\'s window', () => {
  it('every mix of nights: where 5.1 waits for a night of these 55, so does the scan, and for no other', () => {
    const window = sessionsBack(SESSION, 55);
    const kinds = [
      { status: 'complete', splits: { held: true, rejected: [], splits: [] } }, { status: 'partial', splits: { held: false } }, { status: 'failed' }, null,
      { status: 'complete', splits: { held: false, by: 'ratio_check', scan: null } }, { status: 'complete', splits: { held: false, by: 'ratio_check', scan: { indicated: [], unknown: [] } } },
    ];
    for (let turn = 0; turn < kinds.length; turn += 1) {
      const nights = new Map([...nightsTo(SESSION).keys()].map((d, i) => [d, kinds[(i * 7 + turn) % kinds.length]]));
      const theirs = factsReadinessOf(SESSION, nights).waiting.filter((d) => window.includes(d));
      // 5.1's window is longer, so the oldest of these 55 needs its scan there and not here
      const oldest = window.at(-1);
      const expected = theirs.filter((d) => d !== oldest || nights.get(d)?.status !== 'complete').sort();
      expect(nightsWaitedFor(SESSION, nights)).toEqual(expected);
      expect(expected.length).toBeGreaterThan(20);
    }
  });
});

describe('what the store keeps and what it does not', () => {
  it('a day with any price that is no price is not kept as a bar at all: the scan sees a gap there (parity.test.js, "where the paths part")', () => {
    const raw = { date: SESSION, open: 100, high: 101, low: 99, close: 100, adjusted_close: 100, volume: 5 };
    expect(barOfRow(raw, 'f')).toMatchObject({ close: 100 });
    for (const field of ['open', 'high', 'low', 'close']) expect(barOfRow({ ...raw, [field]: 0 }, 'f')).toBe(null);
    expect(barOfRow({ ...raw, volume: 0 }, 'f')).toMatchObject({ close: 100, volume: 0 });
  });
  it('the lookback holds its own first day and the night, and nothing outside', () => {
    const bars = keptBars(SESSION, { n: 120 });
    const history = { symbol: 'AAPL', byDate: new Map(bars.map((b) => [b.date, b])), exact: new Map(), steps: new Map(), first: bars.at(-1).date, heldBefore: false };
    const dates = adapterRowsOf({ history, nights: null, from: bars[70].date, to: bars[2].date }).rows.map((r) => r.date);
    expect([dates[0], dates.at(-1), dates.length]).toEqual([bars[2].date, bars[70].date, 69]);
  });
  it('the exact splits of a span, by their stored dates: after the first day, through the last, oldest first', () => {
    const history = { exact: new Map([['2026-06-13', { date: '2026-06-13', ratio: 2 }], ['2026-06-10', { date: '2026-06-10', ratio: 3 }], ['2026-06-09', { date: '2026-06-09', ratio: 4 }], ['2026-06-16', { date: '2026-06-16', ratio: 5 }]]) };
    expect(exactSplitsIn(history, '2026-06-09', '2026-06-15')).toEqual([{ date: '2026-06-10', ratio: 3 }, { date: '2026-06-13', ratio: 2 }]);
  });
});

describe('the evidence', () => {
  const evidenceOn = async (symbol, session) => {
    const db = store();
    const dates = [...nightsTo('2026-12-21').keys()];
    return evidenceFor({ symbol, session, history: (await readHistories(db, [symbol], dates)).get(symbol), nights: await readNightAnswers(db, dates) });
  };
  it('130 calendar days of bars, the session included; tonight\'s own source and fetch time; the derivation said', async () => {
    const { evidence } = await evidenceOn('AAPL', SESSION);
    expect(lookbackFrom(SESSION)).toBe('2026-08-10');
    expect(evidence.source).toBe('eodhd/eod-bulk-last-day/US');
    expect(evidence.sourceMeta).toEqual({ fetchedAt: '2026-12-19T03:00:00.000Z', from: '2026-08-10', to: SESSION, adjustedCloseFrom: 'stored_splits' });
    expect(evidence.checks.completedSession).toBe('complete');
    expect([evidence.asOf, evidence.requestedAsOf]).toEqual([SESSION, SESSION]);
    expect(evidence.dropped).toBe(0); // the bar of the next session was never handed on
  });
  it('the bars\' class: contemporaneous when tonight\'s bar was fetched while the session was the last completed one', async () => {
    expect((await evidenceOn('AAPL', SESSION)).evidence.evidenceClass.bars).toBe('contemporaneous');
    expect((await evidenceOn('AAPL', '2026-12-17')).evidence.evidenceClass.bars).toBe('later_reconstruction');
  });
  it('a date that is no session is the caller\'s mistake, never a row', async () => {
    for (const d of ['2026-12-19', '2026-12-25', '2028-01-03', 'soon']) await expect(evidenceOn('AAPL', d)).rejects.toThrow('is not a session of the calendar');
  });
});
