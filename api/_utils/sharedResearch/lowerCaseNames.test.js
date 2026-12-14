// api/_utils/sharedResearch/lowerCaseNames.test.js
//
// Beta task 1.6, ruling C4 (the exam owner's and the plan's, Dec 13 2026): the hand list's own rules. Together the two
// lists hold every one-word name and every symbol of three or more letters of the 228, each once, each with its own
// company; the words the owner left off are off, the words the owner put on are on (C11), and the founder's answers
// of Dec 13 hold (emr and gis off, brk-b off; 226 on the list and 54 left off).

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { LOWER_CASE_NAMES, LOWER_CASE_LEFT_OFF } from './lowerCaseNames.js';
import { lookupKeyOf } from './sessionUniverse.js';
import { GAME_COMPANY_NAMES } from './gameCompanyNames.js';
import { ALL_TICKERS, isRetiredStock } from '../rankingConfig.js';

const LIVE = ALL_TICKERS.filter((s) => Object.hasOwn(GAME_COMPANY_NAMES, s));
const pairOf = (word, symbol) => `${word}/${symbol}`;

describe('the hand list (ruling C4)', () => {
  it('is data only: two frozen arrays, no import', () => {
    expect(Object.isFrozen(LOWER_CASE_NAMES)).toBe(true);
    expect(Object.isFrozen(LOWER_CASE_LEFT_OFF)).toBe(true);
    const source = readFileSync(new URL('./lowerCaseNames.js', import.meta.url), 'utf8');
    expect(source).not.toMatch(/^\s*import\b/m);
    for (const row of LOWER_CASE_NAMES) expect(row).toHaveLength(2);
    for (const row of LOWER_CASE_LEFT_OFF) expect(row).toHaveLength(4);
  });

  it('the two lists together hold exactly every one-word name and every symbol of three or more letters of the 228, each once, with its own company', () => {
    const expected = new Set();
    for (const s of LIVE) {
      const key = lookupKeyOf(GAME_COMPANY_NAMES[s]);
      if (key && !key.includes(' ')) expected.add(pairOf(key, s));
      if ((s.match(/[A-Z]/g) ?? []).length >= 3) expected.add(pairOf(s.toLowerCase(), s));
    }
    const held = [...LOWER_CASE_NAMES.map(([w, s]) => pairOf(w, s)), ...LOWER_CASE_LEFT_OFF.map(([w, s]) => pairOf(w, s))];
    expect(new Set(held).size).toBe(held.length); // each once, on one list only
    expect([...held].sort()).toEqual([...expected].sort());
  });

  it('every word is in lower case, and names a listed company that is not retired', () => {
    for (const [word, symbol] of [...LOWER_CASE_NAMES, ...LOWER_CASE_LEFT_OFF]) {
      expect(word, symbol).toBe(word.toLowerCase());
      expect(LIVE.includes(symbol) && !isRetiredStock(symbol), symbol).toBe(true);
    }
  });

  it('each word left off says what it is and why, on one line', () => {
    for (const [word, symbol, kind, why] of LOWER_CASE_LEFT_OFF) {
      expect(['name', 'symbol', 'name+symbol'], word).toContain(kind);
      const isName = lookupKeyOf(GAME_COMPANY_NAMES[symbol]) === word;
      const isSymbol = word === symbol.toLowerCase();
      expect(kind, word).toBe(isName && isSymbol ? 'name+symbol' : isName ? 'name' : 'symbol');
      expect(typeof why === 'string' && why.length > 10 && !why.includes('\n'), word).toBe(true);
    }
  });

  it('the five ordinary names the owner left off are off (booking, match, mosaic, progressive, southern)', () => {
    const off = new Set(LOWER_CASE_LEFT_OFF.map(([w]) => w));
    const on = new Set(LOWER_CASE_NAMES.map(([w]) => w));
    for (const w of ['booking', 'match', 'mosaic', 'progressive', 'southern']) {
      expect(off.has(w), w).toBe(true);
      expect(on.has(w), w).toBe(false);
    }
  });

  it('C11: aon, cme, csx, fmc, slb and udr are on; dow, ppl and rtx are off', () => {
    const on = new Set(LOWER_CASE_NAMES.map(([w, s]) => pairOf(w, s)));
    const off = new Set(LOWER_CASE_LEFT_OFF.map(([w, s]) => pairOf(w, s)));
    for (const s of ['AON', 'CME', 'CSX', 'FMC', 'SLB', 'UDR']) expect(on.has(pairOf(s.toLowerCase(), s)), s).toBe(true);
    for (const s of ['DOW', 'PPL', 'RTX']) expect(off.has(pairOf(s.toLowerCase(), s)), s).toBe(true);
  });

  it('the founder\'s answers of Dec 13: emr and gis are off, brk-b stays off; fox, visa, apple, affirm, intel, oracle and amazon stay on; iff, lmt, noc, hal, len, lin and vici stay on; 226 on the list and 54 left off', () => {
    const on = new Set(LOWER_CASE_NAMES.map(([w, s]) => pairOf(w, s)));
    const off = new Set(LOWER_CASE_LEFT_OFF.map(([w, s]) => pairOf(w, s)));
    for (const s of ['EMR', 'GIS', 'BRK-B']) {
      expect(off.has(pairOf(s.toLowerCase(), s)), s).toBe(true);
      expect(on.has(pairOf(s.toLowerCase(), s)), s).toBe(false);
    }
    const why = new Map(LOWER_CASE_LEFT_OFF.map(([w, , , y]) => [w, y]));
    expect(why.get('emr')).toMatch(/^electronic medical records\b/);
    expect(why.get('gis')).toMatch(/^geographic information systems\b/);
    for (const [w, s] of [['fox', 'FOXA'], ['visa', 'V'], ['apple', 'AAPL'], ['affirm', 'AFRM'], ['intel', 'INTC'], ['oracle', 'ORCL'], ['amazon', 'AMZN']]) expect(on.has(pairOf(w, s)), w).toBe(true);
    for (const s of ['IFF', 'LMT', 'NOC', 'HAL', 'LEN', 'LIN', 'VICI']) expect(on.has(pairOf(s.toLowerCase(), s)), s).toBe(true);
    expect(LOWER_CASE_NAMES).toHaveLength(226);
    expect(LOWER_CASE_LEFT_OFF).toHaveLength(54);
  });

  it('a symbol that is an ordinary word stays off ("now", "cost", "low", "well", "cat", "are"); one that is no word is on ("msft", "nvda")', () => {
    const on = new Set(LOWER_CASE_NAMES.map(([w]) => w));
    for (const w of ['now', 'cost', 'low', 'well', 'cat', 'are']) expect(on.has(w), w).toBe(false);
    for (const w of ['msft', 'nvda']) expect(on.has(w), w).toBe(true);
  });
});
