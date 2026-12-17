// api/_utils/dailyBars/list.test.js
//
// Beta task 5.1 — the list of record and the symbol map (build prompt rule 9; section 3.5: "all 2,469 resolve to one
// vendor code each, no two to the same"; founder ruling Q-7: five market funds). Listed by name in
// researchUniverse.boundary.test.js (ruling Q-1), because it reads the directory to count it.

import { createHash } from 'node:crypto';
import { describe, it, expect } from 'vitest';
import { ALL_TICKERS, SECTOR_ETFS, STOCK_UNIVERSE } from '../rankingConfig.js';
import { RESEARCH_DIRECTORY } from '../researchDirectory.js';
import {
  LIST_STOCKS, LIST_SIZE, SECTOR_FUNDS, MARKET_FUNDS, KEPT_SYMBOLS, KEPT_SET, LIST_VERSION,
  kindOf, sectorIdOf, sectorFundOf, listRecord,
} from './list.js';
import { vendorCodeOf, ourSymbolOfCode } from './symbols.js';

const SHARE_CLASSES = ['AGM-A', 'AKO-A', 'AKO-B', 'BF-A', 'BF-B', 'BH-A', 'BIO-B', 'BRK-B', 'CIG-C', 'GEF-B', 'HEI-A', 'MKC-V', 'MOG-A', 'MOG-B', 'TAP-A', 'UHAL-B', 'WSO-B'];

describe('the list: 2,469 stocks, 11 sector funds, 5 market funds, 2,485 kept', () => {
  it('the stocks are the game list and the directory, with no overlap and nothing else', () => {
    const directory = Object.keys(RESEARCH_DIRECTORY);
    expect(ALL_TICKERS).toHaveLength(228);
    expect(directory).toHaveLength(2241);
    expect(directory.filter((s) => ALL_TICKERS.includes(s))).toEqual([]);
    expect(LIST_SIZE).toBe(2469);
    expect(new Set(LIST_STOCKS)).toEqual(new Set([...ALL_TICKERS, ...directory]));
    expect([...LIST_STOCKS]).toEqual([...LIST_STOCKS].sort());
  });
  it('the funds are rankingConfig\'s eleven and the five of ruling Q-7, and none is a stock', () => {
    expect(SECTOR_FUNDS).toEqual([...SECTOR_ETFS]);
    expect(SECTOR_FUNDS).toHaveLength(11);
    expect([...MARKET_FUNDS].sort()).toEqual(['DIA', 'IWM', 'QQQ', 'RSP', 'SPY']);
    for (const f of [...SECTOR_FUNDS, ...MARKET_FUNDS]) expect(LIST_STOCKS.includes(f), f).toBe(false);
  });
  it('2,485 kept symbols, each once, each of one kind', () => {
    expect(KEPT_SYMBOLS).toHaveLength(2485);
    expect(KEPT_SET.size).toBe(2485);
    const kinds = { stock: 0, sector_fund: 0, market_fund: 0 };
    for (const s of KEPT_SYMBOLS) kinds[kindOf(s)] += 1;
    expect(kinds).toEqual({ stock: 2469, sector_fund: 11, market_fund: 5 });
    expect(kindOf('NOTOURS')).toBe(null);
  });
  it('every stock has a house sector id whose fund is one of the eleven', () => {
    for (const s of LIST_STOCKS) {
      const id = sectorIdOf(s);
      expect(id, s).toBeTruthy();
      expect(STOCK_UNIVERSE[id]?.etf, s).toBe(sectorFundOf(s));
      expect(SECTOR_FUNDS.includes(sectorFundOf(s)), s).toBe(true);
    }
    expect(sectorIdOf('SPY')).toBe(null);
    expect(sectorFundOf('NOTOURS')).toBe(null);
  });
  it('the list records its size, the kept count, a 12-hex version and the directory date', () => {
    expect(LIST_VERSION).toMatch(/^[0-9a-f]{12}$/);
    expect(listRecord()).toEqual({ size: 2469, kept: 2485, version: LIST_VERSION, directoryGeneratedOn: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) });
  });
});

describe('the symbol map, in one place', () => {
  it('all 2,485 resolve to one vendor code each, no two to the same, and back', () => {
    const seen = new Map();
    for (const s of KEPT_SYMBOLS) {
      const code = vendorCodeOf(s);
      expect(code, s).toMatch(/^[A-Z0-9-]+\.US$/);
      expect(seen.has(code), `${s} and ${seen.get(code)} share ${code}`).toBe(false);
      seen.set(code, s);
      expect(ourSymbolOfCode(code)).toBe(s);
      expect(ourSymbolOfCode(s)).toBe(s);
    }
    expect(seen.size).toBe(2485);
  });
  it('the 17 share classes are spelled with a dash, asked with a dash, and read back from a dot or a dash', () => {
    expect(LIST_STOCKS.filter((s) => s.includes('-'))).toEqual(SHARE_CLASSES);
    for (const s of SHARE_CLASSES) {
      expect(vendorCodeOf(s)).toBe(`${s}.US`);
      expect(ourSymbolOfCode(s.replace('-', '.'))).toBe(s);
      expect(ourSymbolOfCode(`${s.replace('-', '.')}.US`)).toBe(s);
      expect(ourSymbolOfCode(s.toLowerCase())).toBe(s);
    }
  });
  it('a code that cannot be ours reads as null', () => {
    for (const bad of [null, undefined, 12, '', ' ', 'A B', 'A/B', '.US', '-X']) expect(ourSymbolOfCode(bad), String(bad)).toBe(null);
  });
});

describe('the list\'s version covers every stock, its sector id and both fund lists', () => {
  it('is the first 12 hex characters of the canonical form\'s SHA-256', () => {
    const canonical = JSON.stringify({ stocks: LIST_STOCKS.map((s) => [s, sectorIdOf(s)]), sectorFunds: SECTOR_FUNDS, marketFunds: MARKET_FUNDS });
    expect(LIST_VERSION).toBe(createHash('sha256').update(canonical, 'utf8').digest('hex').slice(0, 12));
    expect(LIST_STOCKS.every((s) => typeof sectorIdOf(s) === 'string')).toBe(true);
  });
});
