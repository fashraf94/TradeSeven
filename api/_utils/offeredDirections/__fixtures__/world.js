// api/_utils/offeredDirections/__fixtures__/world.js
//
// Pilot build S2 — a small stored world for the rows: the nights, the funds' kept prices and the marked stocks' facts, in
// the shapes the nightly prices store them (dailyBarNights, dailyBars, dailyRiskFacts), on the in-memory database. The
// nightly prices' names and sessions come through this folder's one door (source.js), as the product files get them.

import { MARKET_SYMBOL, OFFERED_NIGHTS_COLLECTION, SECTOR_MOVE_DAYS } from '../model.js';
import { COLLECTIONS, LIST_STOCKS, SECTOR_FUNDS, notTrustedIn, sectorIdOf, sessionsBack } from '../source.js';
import { makeFakeDb } from './fakeDb.js';

/** A market night (a Tuesday), and a time the next morning in New York when it is the latest night whose prices are final. */
export const NIGHT = '2026-12-22';
export const MORNING_AFTER = new Date('2026-12-23T15:00:00Z');
/** The market nights before it, newest first: NIGHT_BEFORE is the Monday. */
export const [, NIGHT_BEFORE, TWO_NIGHTS_BEFORE] = sessionsBack(NIGHT, 3);

/** The first `n` listed stocks of a sector that are not on the "not trusted" list this year. */
export const stocksOf = (sectorId, n, skip = 0) => LIST_STOCKS.filter((s) => sectorIdOf(s) === sectorId && !notTrustedIn(s, '2026-01-01', '2026-12-31')).slice(skip, skip + n);

export const nightPath = (night) => `${OFFERED_NIGHTS_COLLECTION}/${night}`;
export const factPath = (night, symbol) => `${COLLECTIONS.facts}/${night}_${symbol}`;
export const pricesPath = (symbol, year) => `${COLLECTIONS.bars}/${symbol}_${year}`;
export const keptNightPath = (night) => `${COLLECTIONS.nights}/${night}`;

const bar = (close) => ({ open: close, high: close, low: close, close, volume: 1_000_000 });
/** A close that is `pct` percent above 100, written as a price is (four decimals at most). */
export const closeAt = (pct) => Number((100 * (1 + pct / 100)).toFixed(4));

/**
 * A stock's stored facts for a night, marked for an unusually large move unless `fact` says otherwise. The fact is under
 * the name the nightly prices store it by, written out here and not taken from this folder's constant: a constant that
 * drifted from the store's name would otherwise pass every row.
 */
export function factDoc(night, symbol, fact = {}, over = {}) {
  return {
    schemaVersion: 1, session: night, symbol, kind: 'stock', computedAt: '2026-12-23T10:20:00.000Z', complete: true,
    facts: {
      unusualMove: { ok: true, tonight: 0.081, size: 0.081, smaller: 120, of: 120, line: 0.052, lineRank: 3, beyond: true, priorMoves: [0.011, -0.023], window: { from: '2026-06-30', to: night, sessions: 122, required: 122 }, restated: [], ...fact },
      move: { ok: true, value: 0.081 },
    },
    ...over,
  };
}

/** A night's own document, as the nightly prices keep it once its prices and facts are in. */
const keptNight = (status = 'complete', factsStatus = 'complete') => ({
  status,
  splits: { held: false, by: 'ratio_check', scan: { indicated: [], unknown: [] } },
  ...(factsStatus ? { facts: { status: factsStatus } } : {}),
});

/**
 * The stored world for `night`.
 *   market   the market fund's move over the 20 days, in percent
 *   moves    { sectorId: percent }: each sector fund's move (a sector not named moves with the market)
 *   marks    { sectorId: n }: how many of the sector's listed stocks are marked that night
 *   nightStatus, factsStatus   the night's own document ('complete' unless said; factsStatus null leaves the facts out)
 */
export function worldOf({ night = NIGHT, market = 0, moves = {}, marks = {}, nightStatus = 'complete', factsStatus = 'complete' } = {}) {
  const sessions = sessionsBack(night, SECTOR_MOVE_DAYS + 6);
  const docs = {};
  for (const s of sessions) docs[keptNightPath(s)] = keptNight();
  docs[keptNightPath(night)] = keptNight(nightStatus, factsStatus);
  for (const symbol of [...SECTOR_FUNDS, MARKET_SYMBOL]) {
    const pct = symbol === MARKET_SYMBOL ? market : (moves[symbol] ?? market);
    const byYear = {};
    for (const s of sessions) (byYear[s.slice(0, 4)] ??= {})[s] = bar(s === night ? closeAt(pct) : 100);
    for (const [year, bars] of Object.entries(byYear)) docs[pricesPath(symbol, year)] = { symbol, bars, splits: {} };
  }
  for (const [sectorId, n] of Object.entries(marks)) for (const symbol of stocksOf(sectorId, n)) docs[factPath(night, symbol)] = factDoc(night, symbol);
  const fake = makeFakeDb(docs);
  return { fake, db: fake.db, night, sessions };
}
