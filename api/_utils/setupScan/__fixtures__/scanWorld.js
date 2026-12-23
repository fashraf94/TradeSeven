// api/_utils/setupScan/__fixtures__/scanWorld.js
//
// Beta task 5.2, session 3 — A SMALL KEPT WORLD for the job's rows: six stocks of the list and two of the funds, as the
// nightly prices (task 5.1) keep them, from the summer of 2026 through January 2027, and what is kept of it by the morning
// after any night. The bars are scanBars.js's own (its header has the arithmetic). Every price is made up.
//
//   AAPL   the pullback on S; stopped on its third session, sold on the fourth
//   JPM    a breakout on S: a setup with no levels, so its case is never followed
//   KO     no bar on 2 Dec: "could not be judged"
//   MSFT   the pullback on S, followed to its time limit; three later nights are setups again
//   NVDA   the pullback on S; an exact 2-for-1 split on its third session ends its case as broken
//   ORCL   the pullback on S; the next open is 0.16% above the stop, so the entry passes, and it is stopped at once

import { sectorFundOf } from '../source.js';
import { barsAfter, breakoutBars, factsOf, keptBars, nightsTo, pullbackBars, sessionsAfter } from './scanBars.js';

export const S = '2026-12-21';
/** S and the thirteen sessions after it: past the sale session of every case found on S, and into January. */
export const NIGHTS = Object.freeze([S, ...sessionsAfter(S, 13)]);
export const STOCKS = Object.freeze(['AAPL', 'JPM', 'KO', 'MSFT', 'NVDA', 'ORCL']);
if (!STOCKS.every((s) => sectorFundOf(s) !== null)) throw new Error('scanWorld: a stock is not on the list');

const flat = (n, open, close) => Array.from({ length: n }, () => [open, close]);
const AFTER = {
  AAPL: [[100.65, 101.2], [101, 101.2], [98, 96.1], [95.5, 95], ...flat(9, 95, 95.2)],
  JPM: flat(13, 102.1, 102.3),
  KO: flat(13, 100.5, 100.6),
  MSFT: Array.from({ length: 13 }, (_, i) => (i === 1 ? { open: 101.01, close: 101.21, low: 97 } : [101 + 0.01 * i, 101.2 + 0.01 * i])),
  NVDA: [[100.7, 101.1], [101, 101.3], ...flat(11, 50.6, 50.7)],
  ORCL: [[96.9, 96.2], ...flat(12, 96.05, 96.3)],
};
const SPLITS = { NVDA: [{ date: NIGHTS[3], ratio: 2, split: '2.000000/1.000000' }] };
const onS = {
  AAPL: pullbackBars(S), JPM: breakoutBars(S), MSFT: pullbackBars(S), NVDA: pullbackBars(S), ORCL: pullbackBars(S),
  KO: pullbackBars(S).filter((b) => b.date !== '2026-12-02'),
};
const FUNDS = {
  XLK: [...barsAfter(S, Array.from({ length: 13 }, (_, i) => [50.2 + 0.03 * i, 50.3 + 0.03 * i])), ...keptBars(S, { closeAt: (i) => 50 - 0.1 * i, range: 0.5 })],
  XLF: [...barsAfter(S, Array.from({ length: 13 }, (_, i) => [30 + 0.1 * i, 30.07 + 0.1 * i])), ...keptBars(S, { closeAt: (i) => 30 - 0.02 * i, range: 0.3 })],
};
/** symbol → every bar it will ever have. */
export const BARS = Object.freeze({ ...Object.fromEntries(STOCKS.map((s) => [s, [...barsAfter(S, AFTER[s]), ...onS[s]]])), ...FUNDS });

/** The documents of one symbol, one a year, with its bars and splits through `through`. */
export function yearlyDocs(symbol, bars, splits, through) {
  const out = {};
  for (const { date, ...bar } of bars) {
    if (date > through) continue;
    const doc = out[`dailyBars/${symbol}_${date.slice(0, 4)}`] ??= { symbol, bars: {}, splits: {} };
    doc.bars[date] = bar;
  }
  for (const { date, ...split } of splits) if (date <= through) out[`dailyBars/${symbol}_${date.slice(0, 4)}`].splits[date] = split;
  return out;
}

/** This file's world. Another (dv1World.js) is handed to keptThrough in the same shape. */
export const WORLD = Object.freeze({ stocks: STOCKS, bars: BARS, splits: SPLITS });

/** What the nightly prices hold by the morning after `through`: path → document. */
export function keptThrough(through, { stocks, bars: all, splits } = WORLD) {
  const docs = {};
  for (const [symbol, bars] of Object.entries(all)) Object.assign(docs, yearlyDocs(symbol, bars, splits[symbol] ?? [], through));
  for (const [night, doc] of nightsTo(through)) docs[`dailyBarNights/${night}`] = doc;
  for (const night of NIGHTS.filter((n) => n <= through)) {
    for (const symbol of stocks) docs[`dailyRiskFacts/${night}_${symbol}`] = { session: night, symbol, facts: factsOf(night, { fund: sectorFundOf(symbol) }) };
  }
  return docs;
}

/** The first scheduled run after `night`: 11:35 UTC on the next calendar day. */
export const morningAfter = (night, days = 1) => new Date(Date.parse(`${night}T11:35:00.000Z`) + days * 86_400_000);
