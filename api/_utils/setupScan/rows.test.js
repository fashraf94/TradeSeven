// api/_utils/setupScan/rows.test.js
//
// Beta task 5.2, session 1 — the scan's rows are 5.1's own row reader's rows. The scan reads the whole list's bars once
// and makes the reader's three pure calls itself (Phase 0, question 1: the reader called once per stock would read each
// night's answers again for every stock); here both run over ONE fake database and must agree on every row.

import { describe, it, expect } from 'vitest';
import { makeFakeDb } from '../dailyBars/__fixtures__/fakeDb.js';
import { readAdapterRows } from '../dailyBars/factsReader.js';
import { readHistories, readNightAnswers } from '../dailyBars/factsRun.js';
import { adapterRowsOf, evidenceFor, lookbackFrom } from './rows.js';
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
