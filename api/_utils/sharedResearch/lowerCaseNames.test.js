// api/_utils/sharedResearch/lowerCaseNames.test.js
//
// Beta task 1.6, ruling C4 (the exam owner's and the plan's, Dec 13 2026): the hand list's own rules. Together the two
// lists hold every one-word name, every symbol of three or more letters and every short name of the 228, each once, each
// with its own company; the words the owner left off are off, the words the owner put on are on (C11), the founder's
// answers of Dec 13 hold (emr and gis off, brk-b off), and so does the plan owner's note of the same day (the short
// names: 280 on the list and 74 left off).

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { LOWER_CASE_NAMES, LOWER_CASE_LEFT_OFF } from './lowerCaseNames.js';
import { lookupKeyOf } from './sessionUniverse.js';
import { companiesNamedBy, displayNameOf } from './form.js';
import { GAME_COMPANY_NAMES } from './gameCompanyNames.js';
import { ALL_TICKERS, isRetiredStock } from '../rankingConfig.js';

const LIVE = ALL_TICKERS.filter((s) => Object.hasOwn(GAME_COMPANY_NAMES, s));
const pairOf = (word, symbol) => `${word}/${symbol}`;
/**
 * The short names (the plan owner's note of Dec 13): each single word of a live game company's listed name, as written,
 * that companiesNamedBy reads with its capital, and in lower case only by the hand list or not at all; keyed as
 * lookupKeyOf spells it ("lowes", "t mobile"), each with the word as written.
 */
const SHORT = new Map();
for (const s of LIVE) {
  for (const raw of displayNameOf(s).split(/\s+/)) {
    const written = raw.replace(/^[,.;:()]+|[,.;:()]+$/g, '');
    const key = lookupKeyOf(written);
    if (!key) continue;
    const cap = companiesNamedBy(`${written} is up.`).find((x) => x.symbol === s);
    const low = companiesNamedBy(`${written.toLowerCase()} is up.`).find((x) => x.symbol === s);
    if (cap && cap.by !== 'lower case' && (!low || low.by === 'lower case')) SHORT.set(pairOf(key, s), written);
  }
}

describe('the hand list (ruling C4)', () => {
  it('is data only: two frozen arrays, no import', () => {
    expect(Object.isFrozen(LOWER_CASE_NAMES)).toBe(true);
    expect(Object.isFrozen(LOWER_CASE_LEFT_OFF)).toBe(true);
    const source = readFileSync(new URL('./lowerCaseNames.js', import.meta.url), 'utf8');
    expect(source).not.toMatch(/^\s*import\b/m);
    for (const row of LOWER_CASE_NAMES) expect(row).toHaveLength(2);
    for (const row of LOWER_CASE_LEFT_OFF) expect(row).toHaveLength(4);
  });

  it('the two lists together hold exactly every one-word name, every symbol of three or more letters and every short name of the 228, each once, with its own company', () => {
    const expected = new Set();
    for (const s of LIVE) {
      const key = lookupKeyOf(GAME_COMPANY_NAMES[s]);
      if (key && !key.includes(' ')) expected.add(pairOf(key, s));
      if ((s.match(/[A-Z]/g) ?? []).length >= 3) expected.add(pairOf(s.toLowerCase(), s));
    }
    for (const pair of SHORT.keys()) expected.add(pair);
    expect(SHORT.size).toBeGreaterThan(83); // the 83 short names, and the one-word names that read the same way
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
      expect(['name', 'symbol', 'name+symbol', 'short name'], word).toContain(kind);
      const isName = lookupKeyOf(GAME_COMPANY_NAMES[symbol]) === word;
      const isSymbol = word === symbol.toLowerCase();
      expect(kind, word).toBe(isName && isSymbol ? 'name+symbol' : isName ? 'name' : isSymbol ? 'symbol' : 'short name');
      if (kind === 'short name') expect(SHORT.has(pairOf(word, symbol)), word).toBe(true);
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

  it('the founder\'s answers of Dec 13: emr and gis are off, brk-b stays off; fox, visa, apple, affirm, intel, oracle and amazon stay on; iff, lmt, noc, hal, len, lin and vici stay on', () => {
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
  });

  it('the plan owner\'s note of Dec 13: the 54 short names are on, the 21 are off, "meta" is on and only once; 280 on the list and 74 left off', () => {
    const on = new Set(LOWER_CASE_NAMES.map(([w, s]) => pairOf(w, s)));
    const off = new Set(LOWER_CASE_LEFT_OFF.map(([w, s]) => pairOf(w, s)));
    const ON = [
      ['abbott', 'ABT'], ['alexandria', 'ARE'], ['berkshire', 'BRK-B'], ['bristol myers', 'BMY'], ['chipotle', 'CMG'],
      ['cisco', 'CSCO'], ['coinbase', 'COIN'], ['conagra', 'CAG'], ['costco', 'COST'], ['devon', 'DVN'],
      ['diamondback', 'FANG'], ['dupont', 'DD'], ['elevance', 'ELV'], ['emerson', 'EMR'], ['fargo', 'WFC'],
      ['ford', 'F'], ['freeport mcmoran', 'FCX'], ['gilead', 'GILD'], ['goldcorp', 'NEM'], ['grumman', 'NOC'],
      ['hathaway', 'BRK-B'], ['heinz', 'KHC'], ['horton', 'DHI'], ['kraft', 'KHC'], ['lockheed', 'LMT'],
      ['lowes', 'LOW'], ['marriott', 'MAR'], ['meta', 'META'], ['mid america', 'MAA'], ['mondelez', 'MDLZ'],
      ['newmont', 'NEM'], ['nextera', 'NEE'], ['northrop', 'NOC'], ['novo', 'NVO'], ['occidental', 'OXY'],
      ['oreilly', 'ORLY'], ['procter', 'PG'], ['quanta', 'PWR'], ['robinhood', 'HOOD'], ['ross', 'ROST'],
      ['sachs', 'GS'], ['schwab', 'SCHW'], ['sempra', 'SRE'], ['simon', 'SPG'], ['t mobile', 'TMUS'],
      ['take two', 'TTWO'], ['targa', 'TRGP'], ['thermo', 'TMO'], ['tyson', 'TSN'], ['valero', 'VLO'],
      ['vernova', 'GEV'], ['verizon', 'VZ'], ['vulcan', 'VMC'], ['xcel', 'XEL'],
    ];
    const OFF = [
      ['automatic', 'ADP'], ['baker', 'BKR'], ['bloom', 'BE'], ['charter', 'CHTR'], ['chase', 'JPM'], ['depot', 'HD'],
      ['duke', 'DUK'], ['exchange', 'ICE'], ['extra', 'EXR'], ['income', 'O'], ['iron', 'IRM'], ['kinder', 'KMI'],
      ['marathon', 'MPC'], ['mills', 'GIS'], ['mountain', 'IRM'], ['palo', 'PANW'], ['philip', 'PM'], ['tree', 'DLTR'],
      ['walt', 'DIS'], ['wells', 'WFC'], ['news', 'NWS'],
    ];
    expect(ON).toHaveLength(54);
    expect(OFF).toHaveLength(21);
    for (const [w, s] of ON) expect(on.has(pairOf(w, s)), w).toBe(true);
    for (const [w, s] of OFF) {
      expect(off.has(pairOf(w, s)), w).toBe(true);
      expect(on.has(pairOf(w, s)), w).toBe(false);
    }
    expect([...LOWER_CASE_NAMES, ...LOWER_CASE_LEFT_OFF].filter(([w]) => w === 'meta')).toEqual([['meta', 'META']]);
    expect(on.has(pairOf('kraft', 'KHC'))).toBe(true);
    expect(LOWER_CASE_NAMES).toHaveLength(280);
    expect(LOWER_CASE_LEFT_OFF).toHaveLength(74);
  });

  it('every short name on the list names its company in lower case, and none left off does', () => {
    const on = new Set(LOWER_CASE_NAMES.map(([w, s]) => pairOf(w, s)));
    for (const [pair, written] of SHORT) {
      const symbol = pair.slice(pair.lastIndexOf('/') + 1);
      const low = companiesNamedBy(`${written.toLowerCase()} is up.`).some((x) => x.symbol === symbol);
      expect(low, pair).toBe(on.has(pair));
    }
  });

  it('a symbol that is an ordinary word stays off ("now", "cost", "low", "well", "cat", "are"); one that is no word is on ("msft", "nvda")', () => {
    const on = new Set(LOWER_CASE_NAMES.map(([w]) => w));
    for (const w of ['now', 'cost', 'low', 'well', 'cat', 'are']) expect(on.has(w), w).toBe(false);
    for (const w of ['msft', 'nvda']) expect(on.has(w), w).toBe(true);
  });
});
