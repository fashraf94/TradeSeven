// api/_utils/archetypeSentence/words.test.js
//
// Beta task 6.1, session 1 — the word lists (ruling 10): rule 5's words, each with its regular endings (s, es, ed, ing)
// and its irregular forms, written out in full in words.js and written out a second time here, by hand.

import { describe, it, expect } from 'vitest';
import { CODES, DV1_FAMILY, READINGS, TF1_FAMILY } from './model.js';
import { packetOf } from './packet.js';
import { READ_LINES } from './source.js';
import { BANNED_WORDS, NUMBER_WORDS, RELATIVE_DAY_PHRASES, RELATIVE_DAY_WORDS, bannedIn, relativeDaysIn, wordsIn } from './words.js';
import { NAMES, familyOf, inputFor } from './__fixtures__/rows.js';

/**
 * Rule 5's words and the seven the exam added, each with every form that is refused. A regular ending stands only where
 * it makes a word. "tend to" and "tended to" stand with "tends to" (ruling 10).
 */
const BY_HAND = [
  // word, category, its forms
  ['buy', 'action', ['buy', 'buys', 'buying', 'bought']],
  ['sell', 'action', ['sell', 'sells', 'selling', 'sold']],
  ['enter', 'action', ['enter', 'enters', 'entered', 'entering']],
  ['trade', 'action', ['trade', 'trades', 'traded', 'trading']],
  ['usually', 'likelihood', ['usually']],
  ['tends to', 'likelihood', ['tend to', 'tends to', 'tended to', 'tending to']],
  ['high probability', 'likelihood', ['high probability', 'high probabilities']],
  ['likely', 'likelihood', ['likely']],
  ['probably', 'likelihood', ['probably']],
  ['typically', 'likelihood', ['typically']],
  ['historically', 'likelihood', ['historically']],
  ['often', 'likelihood', ['often']],
  ['odds', 'likelihood', ['odds']],
  ['chance', 'likelihood', ['chance', 'chances', 'chanced', 'chancing']],
  ['position', 'holding', ['position', 'positions', 'positioned', 'positioning']],
  ['portfolio', 'holding', ['portfolio', 'portfolios']],
  ['menu', 'holding', ['menu', 'menus']],
];
const FORMS = BY_HAND.flatMap(([word, category, forms]) => forms.map((form) => ({ word, category, form })));

describe('rule 5\'s words, in full', () => {
  it('the list is exactly the forms written here by hand: 17 words, 41 forms, three categories', () => {
    expect(BY_HAND).toHaveLength(17);
    expect(FORMS).toHaveLength(41);
    for (const category of ['action', 'likelihood', 'holding']) {
      expect([...BANNED_WORDS[category]].sort(), category).toEqual(FORMS.filter((f) => f.category === category).map((f) => f.form).sort());
    }
    expect(Object.keys(BANNED_WORDS)).toEqual(['action', 'likelihood', 'holding']);
    expect(Object.values(BANNED_WORDS).flat()).toHaveLength(41);
    expect(new Set(Object.values(BANNED_WORDS).flat()).size).toBe(41);
  });
  it('the seven words the exam added are on it', () => {
    for (const word of ['likely', 'probably', 'typically', 'historically', 'often', 'odds', 'chance']) expect(BANNED_WORDS.likelihood, word).toContain(word);
  });
  it.each(FORMS)('$form is caught, as $category', ({ form, category }) => {
    expect(bannedIn(`It ${form} here.`)).toEqual({ form, category, index: 3 });
    expect(bannedIn(`It ${form.toUpperCase()} here.`)).toMatchObject({ form, category });
    expect(bannedIn(`${form[0].toUpperCase()}${form.slice(1)}, it holds.`)).toMatchObject({ form, category, index: 0 });
    expect(bannedIn(`It holds (${form})`)).toMatchObject({ form, category });
    // not inside a longer word
    expect(bannedIn(`It x${form} here.`)).toBeNull();
    expect(bannedIn(`It ${form}x here.`)).toBeNull();
    expect(bannedIn(`It ${form}9 here.`)).toBeNull();
  });
  it('a phrase of two words is caught across white space or hyphens between them, and not across anything else', () => {
    expect(bannedIn('It tends  to hold.')).toMatchObject({ form: 'tends to' });
    expect(bannedIn('It tends\nto hold.')).toMatchObject({ form: 'tends to' });
    expect(bannedIn('a high\tprobability')).toMatchObject({ form: 'high probability' });
    // the ordinary way to write it before a noun (the reader's review)
    expect(bannedIn('a high-probability dip')).toEqual({ form: 'high probability', category: 'likelihood', index: 2 });
    expect(bannedIn('a high - probability dip')).toMatchObject({ form: 'high probability' });
    expect(bannedIn('It tends-to hold.')).toMatchObject({ form: 'tends to' });
    // a long dash is a plain hyphen by the time the checks read the sentence: checks.test.js holds that
    expect(bannedIn('It tends, to my eye, upward.')).toBeNull();
    expect(bannedIn('a high/probability dip')).toBeNull();
    expect(bannedIn('a highprobability dip')).toBeNull();
  });
  it.each([
    'usual', 'will', 'should', 'would', 'could', 'may', 'might',
    // written limits: forms that are not on the list
    'unlikely', 'likelihood', 'probable', 'probability', 'typical', 'history', 'chancy', 'trader', 'traders', 'seller', 'buyer', 'buyers', 'entry', 'entries',
    // longer words that only hold one
    'intends to', 'tendency', 'tends toward', 'oddly', 'odd', 'tradition', 'positive', 'reposition', 'menus9', 'sellout', 'soften', 'buyback',
    // the words code's own lines use
    'setup', 'breakout', 'uptrend', 'downtrend', 'stretched', 'chase', 'join', 'cover', 'add',
  ])('passes: %s', (word) => {
    expect(bannedIn(`It is ${word} here.`)).toBeNull();
  });
  it('the first one in the text is named; where two start at the same place, the longer', () => {
    expect(bannedIn('I often buy.')).toEqual({ form: 'often', category: 'likelihood', index: 2 });
    expect(bannedIn('I buy often.')).toEqual({ form: 'buy', category: 'action', index: 2 });
    expect(bannedIn('No word of the rule.')).toBeNull();
    expect(bannedIn('')).toBeNull();
  });
});

describe('code\'s own words hold none of rule 5\'s words, so a sentence may always say what the packet says', () => {
  it('no line of an examined family', () => {
    const codes = [...Object.keys(CODES[TF1_FAMILY]), ...Object.keys(CODES[DV1_FAMILY])];
    expect(codes).toHaveLength(17);
    for (const code of codes) expect(bannedIn(READ_LINES[code]), code).toBeNull();
  });
  it('no reading\'s name, and no line of any made-up packet', () => {
    for (const family of [TF1_FAMILY, DV1_FAMILY]) for (const [key, spec] of Object.entries(READINGS[family])) expect(bannedIn(spec.name), `${family} ${key}`).toBeNull();
    for (const name of NAMES) {
      for (const covered of familyOf(name) === DV1_FAMILY ? [false, true] : [false]) {
        const { packet } = packetOf(inputFor(name, { covered }));
        expect(bannedIn(JSON.stringify(packet)), name).toBeNull();
        expect(relativeDaysIn(JSON.stringify(packet)), name).toEqual([]);
      }
    }
  });
});

describe('numbers written as words, and the words for a day only a clock can place', () => {
  /** The first look's list, as the plan thread accepted it (27 Dec 2026). */
  const FIRST_LOOK = [
    'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
    'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty',
    'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety',
    'hundred', 'thousand', 'million',
    'half', 'twice', 'double', 'triple', 'quarter', 'dozen',
  ];
  /** Added after the reader's review: the same words with their endings, the next of each row, and which-in-a-row from third up. */
  const ADDED = [
    'zero', 'hundreds', 'thousands', 'millions', 'billion', 'billions', 'trillion', 'trillions', 'dozens',
    'third', 'thirds', 'fourth', 'fourths', 'fifth', 'fifths', 'sixth', 'sixths', 'seventh', 'sevenths', 'eighth', 'eighths', 'ninth', 'ninths', 'tenth', 'tenths',
    'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth', 'seventeenth', 'eighteenth', 'nineteenth', 'twentieth',
    'thirtieth', 'fortieth', 'fiftieth', 'sixtieth', 'seventieth', 'eightieth', 'ninetieth',
    'hundredth', 'hundredths', 'thousandth', 'thousandths', 'millionth', 'millionths',
    'halves', 'halve', 'halved', 'halving', 'quarters', 'quartered', 'quartering',
    'thrice',
    'doubles', 'doubled', 'doubling', 'triples', 'tripled', 'tripling', 'quadruple', 'quadruples', 'quadrupled', 'quadrupling',
  ];
  it('the lists, written by hand: the first look\'s 35 number words and the 66 added after the review', () => {
    expect([FIRST_LOOK.length, ADDED.length]).toEqual([35, 66]);
    expect([...NUMBER_WORDS].sort()).toEqual([...FIRST_LOOK, ...ADDED].sort());
    expect(new Set(NUMBER_WORDS).size).toBe(101);
    expect(Object.isFrozen(NUMBER_WORDS)).toBe(true);
    expect(RELATIVE_DAY_WORDS).toEqual(['today', 'tomorrow', 'yesterday', 'tonight']);
    expect(RELATIVE_DAY_PHRASES).toEqual([
      'last night', 'this morning', 'this afternoon', 'this evening',
      'this week', 'last week', 'next week', 'this month', 'last month', 'next month', 'this year', 'last year', 'next year',
    ]);
    // ordinary words here, and so not on the list
    for (const word of ['one', 'once', 'first', 'second', 'single', 'both', 'couple', 'pair', 'twofold', 'threefold']) expect(NUMBER_WORDS, word).not.toContain(word);
  });
  it('every one in a text is found, whole and whatever its case, with where it stands', () => {
    expect(wordsIn('Three sessions, then twenty-two more; a half-day TODAY, doubled thirds.', NUMBER_WORDS)).toEqual([
      { word: 'three', index: 0 }, { word: 'twenty', index: 21 }, { word: 'two', index: 28 }, { word: 'half', index: 40 }, { word: 'doubled', index: 56 }, { word: 'thirds', index: 64 },
    ]);
    expect(wordsIn('Three sessions, then twenty-two more; a half-day TODAY.', RELATIVE_DAY_WORDS)).toEqual([{ word: 'today', index: 49 }]);
    // inside a longer word it is no number: often, network, halfway, threefold, tentative, seconds
    expect(wordsIn('often network halfway threefold todays tentative seconds', [...NUMBER_WORDS, ...RELATIVE_DAY_WORDS])).toEqual([]);
  });
  it('a day only a clock can place: every word, and the first of every phrase, the earliest first', () => {
    expect(relativeDaysIn('Last night it held; this morning, and again today, it holds.')).toEqual([{ word: 'last night', index: 0 }, { word: 'this morning', index: 20 }, { word: 'today', index: 44 }]);
    // across a hyphen or two spaces, and whatever its case; a longer word is not one
    expect(relativeDaysIn('It held last-night and NEXT  WEEK, not this weekly close at night.')).toEqual([{ word: 'last night', index: 8 }, { word: 'next week', index: 23 }]);
    for (const phrase of RELATIVE_DAY_PHRASES) expect(relativeDaysIn(`It holds ${phrase}.`), phrase).toEqual([{ word: phrase, index: 9 }]);
    expect(relativeDaysIn('The last three sessions, the next check, this close.')).toEqual([]);
    expect(relativeDaysIn('')).toEqual([]);
  });
  it('no line of an examined family holds a word for a day only a clock can place, and its number words are "three" alone', () => {
    const codes = [...Object.keys(CODES[TF1_FAMILY]), ...Object.keys(CODES[DV1_FAMILY])];
    for (const code of codes) expect(relativeDaysIn(READ_LINES[code]), code).toEqual([]);
    expect(codes.filter((code) => wordsIn(READ_LINES[code], NUMBER_WORDS).length > 0)).toEqual(['T1', 'T2', 'T4', 'T9']);
    expect([...new Set(codes.flatMap((code) => wordsIn(READ_LINES[code], NUMBER_WORDS).map((w) => w.word)))]).toEqual(['three']);
  });
  it('the number words the packets themselves hold: three and five for the Trend Follower, none for the Diversifier', () => {
    const held = (name) => { const { packet } = packetOf(inputFor(name)); return [...new Set(wordsIn([packet.read.line, ...Object.values(packet.readings).map((r) => r.name)].join(' '), NUMBER_WORDS).map((w) => w.word))].sort(); };
    for (const name of NAMES) expect(held(name), name).toEqual(familyOf(name) === TF1_FAMILY ? ['five', 'three'] : []);
  });
});
