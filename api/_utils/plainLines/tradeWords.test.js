// api/_utils/plainLines/tradeWords.test.js
//
// Plain plan ideas, Part B: THE CLOSED LIST BEHIND `trade_word` (tradeWords.js; the go of 27 Dec 2026, section 3,
// answer (d): "closed, in one file, with a test"). This file holds the seed as the go wrote it, the sixteen short forms as
// the build page of 29 Dec 2026 wrote them (section 3), the list's size and its hash: a word comes or goes only with a change here, and that change is read by the exam's owner. Every line read here
// is filler about kettles and lanterns.

import { createHash } from 'node:crypto';
import { describe, it, expect } from 'vitest';
import { TRADE_WORD_SEED, TRADE_WORD_SHAPING, TRADE_WORD_ACCOUNTING, TRADE_WORD_SHORT, TRADE_WORD_FORMS, TRADE_WORDS, tradeWordIn } from './tradeWords.js';

/** The go's seed, written out a second time: section 3, answer (d). */
const THE_GOS_SEED = [
  'guidance', 'consensus', 'basis points', 'margin', 'valuation', 'multiple', 'yield', 'upside', 'downside', 'bullish', 'bearish', 'rally',
  'selloff', 'pullback', 'breakout', 'outperform', 'underperform', 'upgrade', 'downgrade', 'headwind', 'tailwind', 'catalyst', 'comps',
  'top line', 'bottom line', 'year over year', 'sequential', 'volatility', 'momentum', 'earnings per share', 'free cash flow',
];

/** The build page's sixteen, written out a second time, as the page writes them: words version 2, section 3. */
const THE_PAGES_SIXTEEN = 'RPO, cRPO, NII, NIM, AUM, FCF, GMV, ASP, NRR, ACV, TCV, SG&A, ROIC, FFO, AFFO, SKU'.split(', ');

/** The whole list, hashed: its four parts and its forms, in the order the file writes them. */
const LIST_HASH = '5a6d1f828ee51680937d0320866cb12d23208cfe2524a554a41fc99de4756471';

describe('the closed list', () => {
  it('its seed is the go\'s 31, word for word and in its order', () => {
    expect(TRADE_WORD_SEED).toEqual(THE_GOS_SEED);
    expect(TRADE_WORD_SEED).toHaveLength(31);
  });
  it('its short forms are the build page\'s sixteen, in its order, in small letters', () => {
    expect(TRADE_WORD_SHORT).toEqual(THE_PAGES_SIXTEEN.map((w) => w.toLowerCase()));
    expect(TRADE_WORD_SHORT).toHaveLength(16);
  });
  it('is the seed, then the shaping side\'s words, then the accounting words, then the short forms; no word twice', () => {
    expect(TRADE_WORDS).toEqual([...TRADE_WORD_SEED, ...TRADE_WORD_SHAPING, ...TRADE_WORD_ACCOUNTING, ...TRADE_WORD_SHORT]);
    expect(new Set(TRADE_WORDS).size).toBe(TRADE_WORDS.length);
    expect([TRADE_WORD_SEED.length, TRADE_WORD_SHAPING.length, TRADE_WORD_ACCOUNTING.length, TRADE_WORD_SHORT.length]).toEqual([31, 22, 80, 16]);
  });
  it('every word and form is small letters, figures aside, single spaces, no hyphen and no other mark but the "&" of one short form', () => {
    const all = [...TRADE_WORDS, ...Object.values(TRADE_WORD_FORMS).flat()];
    for (const entry of all) expect(entry, entry).toMatch(/^[a-z]+(?: (?:[a-z]+|&))*$|^sg&a$/);
    expect(all.filter((entry) => entry.includes('&'))).toEqual(['sg&a', 'sg & a']);
  });
  it('a form belongs to a listed word, is not itself a listed word, and stands once', () => {
    const forms = Object.values(TRADE_WORD_FORMS).flat();
    for (const listed of Object.keys(TRADE_WORD_FORMS)) expect(TRADE_WORDS, listed).toContain(listed);
    for (const form of forms) expect(TRADE_WORDS, form).not.toContain(form);
    expect(new Set(forms).size).toBe(forms.length);
  });
  it('is frozen, part by part', () => {
    for (const part of [TRADE_WORD_SEED, TRADE_WORD_SHAPING, TRADE_WORD_ACCOUNTING, TRADE_WORD_SHORT, TRADE_WORD_FORMS, TRADE_WORDS]) expect(Object.isFrozen(part)).toBe(true);
  });
  it('THE PIN: the whole list, by its hash. A change here is a change of the call\'s words (prompt.js prints the list)', () => {
    const hash = createHash('sha256').update(JSON.stringify([TRADE_WORD_SEED, TRADE_WORD_SHAPING, TRADE_WORD_ACCOUNTING, TRADE_WORD_SHORT, TRADE_WORD_FORMS]), 'utf8').digest('hex');
    expect(hash).toBe(LIST_HASH);
  });
});

describe('tradeWordIn: whole words, any case, a space or a hyphen inside a phrase', () => {
  it('every listed word and phrase is found in a line, as the list writes it', () => {
    for (const listed of TRADE_WORDS) {
      const found = tradeWordIn(`the kettle and its ${listed} again`);
      // a phrase that holds a shorter listed word is named whole: the longest reading wins
      expect(found, listed).toBe(listed);
    }
  });
  it('every form answers the word it is a form of', () => {
    for (const [listed, forms] of Object.entries(TRADE_WORD_FORMS)) {
      for (const form of forms) expect(tradeWordIn(`the kettle and its ${form} again`), form).toBe(listed);
    }
  });
  it.each([
    ['capitals', 'the kettle and its GUIDANCE', 'guidance'],
    ['a capital first letter', 'Margin on the kettle', 'margin'],
    ['a phrase with hyphens', 'the kettle boils year-over-year', 'year over year'],
    ['a phrase with spaces', 'the kettle boils year over year', 'year over year'],
    ['a phrase with a line of spaces', 'the kettle has free   cash  flow', 'free cash flow'],
    ['a hyphened form of a two-word entry', 'the same-store kettle', 'same store'],
    ['a word after a hyphen', 'the fourth-quarter kettle', 'quarter'],
    ['a word before a possessive', 'the quarter\'s kettle', 'quarter'],
    ['the longest reading wins', 'the kettle\'s earnings per share', 'earnings per share'],
    ['the longest reading wins, again', 'the kettle\'s free cash flow', 'free cash flow'],
    ['at the very start', 'revenue of the kettle', 'revenue'],
    ['at the very end', 'the kettle\'s revenue', 'revenue'],
    ['a short form in small letters', 'the kettle\'s eps and ebitda', 'ebitda'],
    ['"sell off", which is also how the noun is written', 'the kettle makers sell off their lanterns', 'selloff'],
    ['the noun with its hyphen', 'a sell-off in kettles', 'selloff'],
    ['a short form as the page writes it', 'the kettle\'s cRPO falls', 'crpo'],
    ['the short form with its "&"', 'the kettle\'s SG&A rises', 'sg&a'],
    ['the same, spaced', 'the kettle\'s SG & A rises', 'sg&a'],
    ['the same, in words', 'the kettle\'s SG and A rises', 'sg&a'],
    ['more than one of a short form', 'the kettle sells fewer SKUs', 'sku'],
    ['more than one of an older short form', 'the kettles\' ARPUs fall', 'arpu'],
  ])('found: %s', (_name, line, listed) => {
    expect(tradeWordIn(line)).toBe(listed);
  });
  it.each([
    ['none of them', 'the kettle boils more slowly than before'],
    ['a listed word inside a longer word', 'the marginal kettle yielded to the multiplex'],
    ['a longer word that begins with one', 'the kettle is a rallyist, an upgrader and a marginalia'],
    ['a phrase out of its order', 'year after year, over and over'],
    ['a phrase with a word between', 'the top of the line kettle'],
    ['a phrase glued together', 'the yearoveryear kettle'],
    ['a form that is not written out', 'the kettle was sequenced and its lantern margined'],
    ['words that hold a short form', 'the aspen kettle, a skull and a grasp of the nimble'],
    // the verbs left out on purpose, in every form but "sell off" (the list's header says why)
    ['the verb to sell off, in the present', 'the kettle maker sells off its lanterns'],
    ['the verb to sell off, going on', 'the kettle maker is selling off its lanterns'],
    ['the verb to sell off, in the past', 'the kettle maker sold off its lanterns'],
    ['the verb to pull back', 'the kettle maker pulls back and pulled back from the fair'],
    ['the verb to break out', 'a fire breaks out and broke out in the kettle shed'],
    ['an empty line', ''],
    ['not a text', null],
  ])('not found: %s', (_name, line) => {
    expect(tradeWordIn(line)).toBeNull();
  });
});
