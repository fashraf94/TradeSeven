// api/_utils/offeredDirections/basis.js
//
// Pilot build S2 — THE STORED FACTS THE CHOICE RESTS ON, read into the two things the chooser takes. Pure: reader.js
// hands in what it read from the nightly prices' store, and nothing here asks a database for anything.
//
//   sectorMovesOf  slot one. Each sector fund's move over the 20 market days to the night, and the market fund's, from
//                  their kept daily prices through the nightly prices' own window (every day there, every split
//                  answered and restated; a gap or a split that is not known is said, never bridged). It is the price
//                  move: dividends are not in it. A move is kept as it is shown, in whole tenths of a percent. A
//                  sector fund whose move is not known is left out of the choice, and the answer names that it was.
//   marksOf        slot two. How many of each sector's listed stocks the night's stored fact marks for an unusually large
//                  move. A stock on the "not trusted" list over the fact's days is left out, as the price-move wake
//                  leaves it out. One document in a shape this code does not know makes the whole count not known.

import { MARKET_SYMBOL, MARK_FACT, MARK_FACT_VERSIONS, MISSING, SECTOR_MOVE_DAYS } from './model.js';
import { LIST_STOCKS, SECTOR_FUNDS, notTrustedIn, sectorIdOf, windowOf } from './source.js';

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isPos = (n) => typeof n === 'number' && Number.isFinite(n) && n > 0;

/**
 * A move between two closes as it is shown: whole tenths of a percent, the half rounded away from zero. The division
 * leaves a move that is a half in decimals a hair under or over it (100 to 100.05 comes out 0.4999…), so the size is
 * first settled to six decimals: far finer than any price's four, far coarser than the division's error.
 */
export function tenthsOf(from, to) {
  const exact = (to / from - 1) * 1000;
  const size = Math.round(Number(Math.abs(exact).toFixed(6)));
  return exact < 0 && size > 0 ? -size : size;
}

/** How many of the list's stocks each sector has. */
export const LISTED_BY_SECTOR = Object.freeze(LIST_STOCKS.reduce((count, symbol) => {
  const sectorId = sectorIdOf(symbol);
  if (SECTOR_FUNDS.includes(sectorId)) count[sectorId] += 1;
  return count;
}, Object.fromEntries(SECTOR_FUNDS.map((s) => [s, 0]))));

/**
 * Slot one's facts. `histories`: symbol → its history (the nightly prices' readHistories); `nights`: session → the
 * night's answers on splits (readNightAnswers). `{ ok: true, marketTenths, sectors: [{ sectorId, tenths }], notKnown:
 * [sectorId], record }`, or `{ ok: false, missing, record }`. `notKnown`: the sector funds whose move could not be read
 * (they are not in `sectors`). `record` is what the stored night keeps: each fund's move, or why it is not known.
 */
export function sectorMovesOf({ night, histories, nights }) {
  const moveOf = (symbol) => {
    const history = histories.get(symbol);
    if (!history) return { ok: false, reason: 'no_history' };
    const w = windowOf(history, night, SECTOR_MOVE_DAYS + 1, nights);
    if (!w.ok) return { ok: false, reason: w.reason };
    const to = w.bars[0].close;
    const from = w.bars[w.bars.length - 1].close;
    return isPos(from) && isPos(to) ? { ok: true, tenths: tenthsOf(from, to) } : { ok: false, reason: 'no_close' };
  };
  const kept = (symbol, m) => (m.ok ? { symbol, tenths: m.tenths } : { symbol, reason: m.reason });
  const market = moveOf(MARKET_SYMBOL);
  const funds = SECTOR_FUNDS.map((sectorId) => ({ sectorId, move: moveOf(sectorId) }));
  const record = { days: SECTOR_MOVE_DAYS, market: kept(MARKET_SYMBOL, market), sectors: funds.map((f) => kept(f.sectorId, f.move)) };
  if (!market.ok) return { ok: false, missing: MISSING.marketMove, record };
  const sectors = funds.filter((f) => f.move.ok).map((f) => ({ sectorId: f.sectorId, tenths: f.move.tenths }));
  if (sectors.length === 0) return { ok: false, missing: MISSING.sectorMoves, record };
  return { ok: true, marketTenths: market.tenths, sectors, notKnown: funds.filter((f) => !f.move.ok).map((f) => f.sectorId), record };
}

/**
 * Slot two's facts. `docs`: what the night's marked documents hold (the fields in model.js MARK_FIELDS).
 * `{ ok: true, bySector, record }`, or `{ ok: false, missing, record }`. `record` is what the stored night keeps.
 */
export function marksOf({ night, docs }) {
  const bySector = Object.fromEntries(SECTOR_FUNDS.map((s) => [s, 0]));
  const record = { marked: docs.length, counted: 0, notTrusted: 0, notListedStocks: 0 };
  for (const doc of docs) {
    const fact = isObject(doc) && isObject(doc.facts) ? doc.facts[MARK_FACT] : null;
    const readable = isObject(fact) && MARK_FACT_VERSIONS.includes(doc.schemaVersion) && doc.session === night && typeof doc.symbol === 'string'
      && fact.ok === true && fact.beyond === true && isObject(fact.window) && fact.window.to === night && typeof fact.window.from === 'string' && fact.window.from < night;
    if (!readable) return { ok: false, missing: MISSING.unusualMovesUnreadable, record: { marked: docs.length } };
    const sectorId = sectorIdOf(doc.symbol); // a listed stock's sector; a fund has none, nor has a symbol the list no longer holds
    if (!Object.hasOwn(bySector, sectorId ?? '')) record.notListedStocks += 1;
    else if (notTrustedIn(doc.symbol, fact.window.from, fact.window.to)) record.notTrusted += 1;
    else {
      bySector[sectorId] += 1;
      record.counted += 1;
    }
  }
  return { ok: true, bySector, record: { ...record, bySector: { ...bySector } } };
}
