// api/_utils/sharedResearch/excusedWords.test.js
//
// Beta task 1.1, fix A2 (b): the approved list of capital words that are no company's ticker. The build prompt: "A test
// refuses any word that is a game-list or directory symbol" (quoted in short). Each row plants the fault it names.

import { describe, it, expect } from 'vitest';
import { EXCUSED_WORDS } from './excusedWords.js';
import { gameUniverse } from './companies.js';
import { RESEARCH_SESSION_UNIVERSE } from './sessionUniverse.js';
import { ACRONYMS, INDEX_NAMES, excusingUniverseOf, strayTickersOf } from './stepSchema.js';

/** The words of a list that are a symbol on the game list or in the directory (a dotted class as the lists write it). */
const symbolsIn = (list) => list.filter((w) => gameUniverse.has(w.replace('.', '-')) || RESEARCH_SESSION_UNIVERSE.has(w.replace('.', '-')));

describe('A2 (b): the approved word list', () => {
  it('holds the 127 approved words, frozen, none repeated, each one the scan can read (two to five capitals)', () => {
    expect(EXCUSED_WORDS).toHaveLength(127);
    expect(Object.isFrozen(EXCUSED_WORDS)).toBe(true);
    expect(new Set(EXCUSED_WORDS).size).toBe(EXCUSED_WORDS.length);
    expect(EXCUSED_WORDS.filter((w) => !/^[A-Z]{2,5}$/.test(w))).toEqual([]);
    expect(EXCUSED_WORDS.slice(0, 8)).toEqual(['CNBC', 'AP', 'NFL', 'FCC', 'CFA', 'DRAM', 'NAND', 'COBOL']); // the seeds
  });
  it('no word is a symbol on the game list or in the directory — and a symbol planted into a copy is refused', () => {
    expect(symbolsIn([...EXCUSED_WORDS])).toEqual([]);
    expect(symbolsIn([...EXCUSED_WORDS, 'ASIC', 'UTI', 'NVDA'])).toEqual(['ASIC', 'UTI', 'NVDA']); // the plant: a directory seed, a directory symbol, a game symbol
  });
  it('no word was allowed already (ACRONYMS, the index names): each one earns its place', () => {
    expect(EXCUSED_WORDS.filter((w) => ACRONYMS.includes(w) || INDEX_NAMES.includes(w))).toEqual([]);
  });
  it('the validators\' scan excuses each word; the default scan still reads each as stray (it does not move)', () => {
    const wide = excusingUniverseOf(gameUniverse);
    expect(EXCUSED_WORDS.filter((w) => strayTickersOf(`Coverage from ${w} says so.`, wide).length > 0)).toEqual([]);
    expect(EXCUSED_WORDS.filter((w) => strayTickersOf(`Coverage from ${w} says so.`).length === 0)).toEqual([]);
  });
});
