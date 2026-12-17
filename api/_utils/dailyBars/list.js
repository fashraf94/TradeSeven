// api/_utils/dailyBars/list.js
//
// Beta task 5.1 — THE LIST OF RECORD for the nightly prices: the 228 game stocks and the 2,241 companies of the
// research directory (2,469), the 11 sector funds and five market funds (founder ruling Q-7: SPY, QQQ, IWM, RSP and
// DIA), 2,485 symbols in all. Each list comes from the code that has it (rule 11): the game list, the sector funds
// and the house sector ids from rankingConfig.js, the directory from researchDirectory.js, a stock's sector from
// researchUniverse.js researchSectorOf, the market funds from intraday/universe.js.
//
// THIS IS THE FIRST SCHEDULED READER OF THE RESEARCH LIST (founder ruling Q-1): the nightly job keeps prices for
// these symbols and nothing more. It is listed by name in researchUniverse.boundary.test.js; nothing outside this
// task's files imports it (dailyBarsImportGuard.test.js), so no game job and no agent reads the research list
// through it. It changes nothing it imports.

import { createHash } from 'node:crypto';
import { ALL_TICKERS, SECTOR_ETFS, STOCK_UNIVERSE } from '../rankingConfig.js';
import { RESEARCH_DIRECTORY, RESEARCH_DIRECTORY_META } from '../researchDirectory.js';
import { researchSectorOf } from '../researchUniverse.js';
import { INDEX_SYMBOLS } from '../intraday/universe.js';

/** The 2,469 stocks: the game list and the directory, sorted. */
export const LIST_STOCKS = Object.freeze([...new Set([...ALL_TICKERS, ...Object.keys(RESEARCH_DIRECTORY)])].sort());
export const LIST_SIZE = LIST_STOCKS.length;

/** The 11 sector funds, in rankingConfig's order. A stock's house sector id IS its sector fund's symbol. */
export const SECTOR_FUNDS = Object.freeze([...SECTOR_ETFS]);
/** The five market funds (Q-7), in intraday/universe.js's order. */
export const MARKET_FUNDS = Object.freeze([...INDEX_SYMBOLS]);

/** Every symbol a night keeps: the stocks, then the sector funds, then the market funds (2,485). */
export const KEPT_SYMBOLS = Object.freeze([...LIST_STOCKS, ...SECTOR_FUNDS, ...MARKET_FUNDS]);
export const KEPT_SET = new Set(KEPT_SYMBOLS);

const STOCK_SET = new Set(LIST_STOCKS);
const SECTOR_FUND_SET = new Set(SECTOR_FUNDS);
const MARKET_FUND_SET = new Set(MARKET_FUNDS);
const SECTOR_OF = new Map(LIST_STOCKS.map((s) => [s, researchSectorOf(s)]));

/** 'stock', 'sector_fund', 'market_fund', or null for a symbol not kept. */
export function kindOf(symbol) {
  if (STOCK_SET.has(symbol)) return 'stock';
  if (SECTOR_FUND_SET.has(symbol)) return 'sector_fund';
  if (MARKET_FUND_SET.has(symbol)) return 'market_fund';
  return null;
}

/** A stock's house sector id (a game stock: the house map; a directory stock: its entry), or null when not a stock of the list. */
export function sectorIdOf(symbol) {
  return SECTOR_OF.get(symbol) ?? null;
}

/** A stock's sector fund: the fund rankingConfig names for its sector id, or null. */
export function sectorFundOf(symbol) {
  const id = sectorIdOf(symbol);
  return id && STOCK_UNIVERSE[id]?.etf ? STOCK_UNIVERSE[id].etf : null;
}

/**
 * The list's version: the first 12 hex characters of the SHA-256 of its canonical form (every stock with its sector
 * id, then the two fund lists). Any change to the list, a sector or a fund changes it; every night records it.
 */
export const LIST_VERSION = createHash('sha256')
  .update(JSON.stringify({ stocks: LIST_STOCKS.map((s) => [s, SECTOR_OF.get(s)]), sectorFunds: SECTOR_FUNDS, marketFunds: MARKET_FUNDS }), 'utf8')
  .digest('hex')
  .slice(0, 12);

/** What a night records about the list it kept. */
export function listRecord() {
  return { size: LIST_SIZE, kept: KEPT_SYMBOLS.length, version: LIST_VERSION, directoryGeneratedOn: RESEARCH_DIRECTORY_META.generatedOn };
}
