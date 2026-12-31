// api/_utils/archetypeSentence/words.test.js
//
// Beta task 6.1, session 1 — the word lists (ruling 10): rule 5's words, each with its regular endings (s, es, ed, ing)
// and its irregular forms, written out in full in words.js and written out a second time here, by hand.

import { describe, it, expect } from 'vitest';
import { CODES, DV1_FAMILY, READINGS, TF1_FAMILY } from './model.js';
import { packetOf } from './packet.js';
import { READ_LINES } from './source.js';
import { BANNED_WORDS, CONCLUSION_WORDS, NUMBER_WORDS, RELATIVE_DAY_PHRASES, RELATIVE_DAY_WORDS, bannedIn, conclusionIn, relativeDaysIn, wordsIn } from './words.js';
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
  // session 2 (the plan thread, 27 Dec 2026): three more, with the regular endings that make a word
  ['unlikely', 'likelihood', ['unlikely']],
  ['probable', 'likelihood', ['probable', 'probables']],
  ['probability', 'likelihood', ['probability', 'probabilities']],
  // the go for the exam's runner (the plan thread, 27 Dec 2026): two more, as "probability" and "unlikely" were added
  ['likelihood', 'likelihood', ['likelihood', 'likelihoods']],
  ['improbable', 'likelihood', ['improbable']],
  ['position', 'holding', ['position', 'positions', 'positioned', 'positioning']],
  ['portfolio', 'holding', ['portfolio', 'portfolios']],
  ['menu', 'holding', ['menu', 'menus']],
];
const FORMS = BY_HAND.flatMap(([word, category, forms]) => forms.map((form) => ({ word, category, form })));

describe('rule 5\'s words, in full', () => {
  it('the list is exactly the forms written here by hand: 22 words, 49 forms, three categories', () => {
    expect(BY_HAND).toHaveLength(22);
    expect(FORMS).toHaveLength(49);
    for (const category of ['action', 'likelihood', 'holding']) {
      expect([...BANNED_WORDS[category]].sort(), category).toEqual(FORMS.filter((f) => f.category === category).map((f) => f.form).sort());
    }
    expect(Object.keys(BANNED_WORDS)).toEqual(['action', 'likelihood', 'holding']);
    expect(Object.values(BANNED_WORDS).flat()).toHaveLength(49);
    expect(new Set(Object.values(BANNED_WORDS).flat()).size).toBe(49);
    expect(Object.fromEntries(Object.entries(BANNED_WORDS).map(([category, forms]) => [category, forms.length]))).toEqual({ action: 16, likelihood: 25, holding: 8 });
  });
  it('the seven words the exam added are on it, the three of session 2, and the two of the runner\'s go', () => {
    for (const word of ['likely', 'probably', 'typically', 'historically', 'often', 'odds', 'chance']) expect(BANNED_WORDS.likelihood, word).toContain(word);
    for (const word of ['unlikely', 'probable', 'probability']) expect(BANNED_WORDS.likelihood, word).toContain(word);
    for (const word of ['likelihood', 'likelihoods', 'improbable']) expect(BANNED_WORDS.likelihood, word).toContain(word);
    // and no other category holds one of them
    for (const word of ['likelihood', 'likelihoods', 'improbable']) expect([...BANNED_WORDS.action, ...BANNED_WORDS.holding], word).not.toContain(word);
  });
  /** The second word of a phrase that is a form of its own: with the phrase's first word spoiled, it is still caught. */
  const INSIDE = { 'high probability': 'probability', 'high probabilities': 'probabilities' };
  it.each(FORMS)('$form is caught, as $category', ({ form, category }) => {
    expect(bannedIn(`It ${form} here.`)).toEqual({ form, category, index: 3 });
    expect(bannedIn(`It ${form.toUpperCase()} here.`)).toMatchObject({ form, category });
    expect(bannedIn(`${form[0].toUpperCase()}${form.slice(1)}, it holds.`)).toMatchObject({ form, category, index: 0 });
    expect(bannedIn(`It holds (${form})`)).toMatchObject({ form, category });
    // not inside a longer word
    expect(bannedIn(`It x${form} here.`)?.form ?? null).toBe(INSIDE[form] ?? null);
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
    expect(bannedIn('It tends/to hold.')).toBeNull();
    expect(bannedIn('a highprobability dip')).toBeNull();
    // across a slash the phrase is not matched; since session 2 its second word is a form of its own, and is
    expect(bannedIn('a high/probability dip')).toEqual({ form: 'probability', category: 'likelihood', index: 7 });
  });
  it.each([
    'usual', 'will', 'should', 'would', 'could', 'may', 'might',
    // written limits: forms that are not on the list
    'improbably', 'improbability', 'improbables', 'probabilistic', 'unlikelier', 'likelier', 'typical', 'history', 'chancy', 'trader', 'traders', 'seller', 'buyer', 'buyers', 'entry', 'entries',
    // and two that stay off the list by the plan thread's word (27 Dec 2026)
    'current', 'lately',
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
  it('THE FIVE WORDS OF SESSION 2: no Trend Follower or Diversifier line holds one, in any form, and no reading\'s name', () => {
    // unlikely, probable, probability (with their endings) · now, currently
    const FIVE = /(?<![\p{L}\p{N}])(?:unlikely|probables?|probabilit(?:y|ies)|now|currently)(?![\p{L}\p{N}])/iu;
    const codes = [...Object.keys(CODES[TF1_FAMILY]), ...Object.keys(CODES[DV1_FAMILY])];
    expect(codes).toHaveLength(17);
    for (const code of codes) expect(FIVE.test(READ_LINES[code]), code).toBe(false);
    for (const family of [TF1_FAMILY, DV1_FAMILY]) for (const [key, spec] of Object.entries(READINGS[family])) expect(FIVE.test(spec.name), `${family} ${key}`).toBe(false);
    // the pattern bites, and the two lists catch each of the five
    for (const word of ['unlikely', 'probable', 'probables', 'probability', 'probabilities', 'now', 'Now', 'currently']) expect(FIVE.test(`It is ${word} above.`), word).toBe(true);
    for (const word of ['unlikely', 'probable', 'probability']) expect(bannedIn(`It is ${word} above.`), word).toMatchObject({ form: word, category: 'likelihood' });
    for (const word of ['now', 'currently']) expect(relativeDaysIn(`It is ${word} above.`), word).toEqual([{ word, index: 6 }]);
  });
  it('THE TWO WORDS OF THE RUNNER\'S GO: no Trend Follower or Diversifier line holds one, in any form, and no reading\'s name', () => {
    // likelihood (with its ending) · improbable
    const TWO = /(?<![\p{L}\p{N}])(?:likelihoods?|improbable)(?![\p{L}\p{N}])/iu;
    const codes = [...Object.keys(CODES[TF1_FAMILY]), ...Object.keys(CODES[DV1_FAMILY])];
    expect(codes).toHaveLength(17);
    for (const code of codes) expect(TWO.test(READ_LINES[code]), code).toBe(false);
    for (const family of [TF1_FAMILY, DV1_FAMILY]) for (const [key, spec] of Object.entries(READINGS[family])) expect(TWO.test(spec.name), `${family} ${key}`).toBe(false);
    // the pattern bites, and the list catches each form
    for (const word of ['likelihood', 'Likelihood', 'likelihoods', 'improbable', 'IMPROBABLE']) expect(TWO.test(`It is ${word} above.`), word).toBe(true);
    for (const word of ['likelihood', 'likelihoods', 'improbable']) expect(bannedIn(`It is ${word} above.`), word).toEqual({ form: word, category: 'likelihood', index: 6 });
    // "improbable" is caught as itself, never as the "probable" inside it: that one needs no letter before it
    expect(bannedIn('It is improbable.')).toEqual({ form: 'improbable', category: 'likelihood', index: 6 });
    expect(bannedIn('An improbable, probable thing.')).toMatchObject({ form: 'improbable', index: 3 });
  });
});

describe('the words of a conclusion of the model\'s own (30 Dec 2026), in full', () => {
  // written out a second time, by hand, from the plan thread's page: word by word, each with its forms
  const FOLLOWS = [
    ['so'], ['therefore'], ['thus'], ['hence'], ['thereby'], ['consequently'], ['accordingly'],
    ['mean', 'means', 'meant', 'meaning'], ['suggest', 'suggests', 'suggested', 'suggesting'], ['signal', 'signals', 'signaled', 'signalled', 'signaling', 'signalling'],
    ['confirm', 'confirms', 'confirmed', 'confirming', 'confirmation'], ['imply', 'implies', 'implied', 'implying'], ['indicate', 'indicates', 'indicated', 'indicating'],
    ['show', 'shows', 'showed', 'shown', 'showing'], ['tell', 'tells', 'told', 'telling'], ['point to', 'points to', 'pointed to', 'pointing to'],
    ['why'], ['because'], ['due to'], ['thanks to'], ['driven by'],
  ];
  const JUDGES = [
    ['enough'], ['too'], ['strong', 'stronger', 'strongest', 'strongly'], ['weak', 'weaker', 'weakest', 'weakly', 'weakness'], ['thin', 'thinner'], ['light', 'lighter'], ['heavy', 'heavier'],
    ['small', 'smaller'], ['big', 'bigger'], ['large', 'larger'], ['modest'], ['solid'], ['healthy'], ['barely'], ['merely'], ['just'], ['hardly'], ['slightly'], ['comfortably'], ['clearly'],
    ['decisive', 'decisively'], ['convincing', 'convincingly', 'convinced'], ['lack', 'lacks', 'lacked', 'lacking'], ['support', 'supports', 'supported', 'supporting'],
    ['room'], ['ready'], ['looks'], ['seems'], ['appears'],
  ];
  it('the list is exactly the forms written here by hand: 52 that say what follows, 51 that judge, two categories, no form twice', () => {
    expect(CONCLUSION_WORDS).toEqual({ follows: FOLLOWS.flat(), judges: JUDGES.flat() });
    expect([FOLLOWS.flat().length, JUDGES.flat().length]).toEqual([52, 51]);
    const all = Object.values(CONCLUSION_WORDS).flat();
    expect(new Set(all).size).toBe(all.length);
    expect([Object.isFrozen(CONCLUSION_WORDS), Object.isFrozen(CONCLUSION_WORDS.follows), Object.isFrozen(CONCLUSION_WORDS.judges)]).toEqual([true, true, true]);
    // none is a word of rule 5's: a sentence is never refused twice for one word
    for (const form of all) expect(bannedIn(`It is ${form} here.`), form).toBeNull();
    for (const form of Object.values(BANNED_WORDS).flat()) expect(conclusionIn(`It is ${form} here.`), form).toBeNull();
  });
  it('NOT ON THE LIST, on purpose: fourteen words, and no form of the list is found in one', () => {
    for (const word of ['only', 'well', 'short of', 'falls short', 'need', 'wait', 'look for', 'better', 'clear', 'strength', 'stretched', 'high', 'low', 'usual']) {
      expect(Object.values(CONCLUSION_WORDS).flat(), word).not.toContain(word);
      expect(conclusionIn(`It is ${word} here.`), word).toBeNull();
    }
  });
  it('each is found whole and in any case, with its category and where it stands; the first in the text is named', () => {
    for (const [category, forms] of [['follows', FOLLOWS.flat()], ['judges', JUDGES.flat()]]) for (const form of forms) {
      expect(conclusionIn(`It ${form} here.`), form).toEqual({ form, category, index: 3 });
      expect(conclusionIn(`It ${form.toUpperCase()} here.`), form).toEqual({ form, category, index: 3 });
      for (const longer of [`x${form}`, `${form}x`, `${form}9`]) expect(conclusionIn(`It ${longer} here.`), longer).toBeNull();
    }
    expect(conclusionIn('It is strong, so it held.')).toEqual({ form: 'strong', category: 'judges', index: 6 });
    expect(conclusionIn('So it is strong.')).toEqual({ form: 'so', category: 'follows', index: 0 });
    for (const word of ['also', 'showroom', 'justify', 'toolkit', 'meanwhile', 'toolbox', 'lightly', 'roomy', 'already', 'look', 'seem', 'appear', '']) expect(conclusionIn(word), word).toBeNull();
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
    expect(RELATIVE_DAY_WORDS).toEqual(['today', 'tomorrow', 'yesterday', 'tonight', 'now', 'currently']);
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
    // nor is "now" or "currently" inside a longer word a word for the clock
    expect(wordsIn('know known nowhere snow nowadays current concurrently', RELATIVE_DAY_WORDS)).toEqual([]);
    expect(wordsIn('Now, and currently, it holds for now.', RELATIVE_DAY_WORDS)).toEqual([{ word: 'now', index: 0 }, { word: 'currently', index: 9 }, { word: 'now', index: 33 }]);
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
