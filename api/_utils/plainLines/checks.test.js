// api/_utils/plainLines/checks.test.js
//
// Plain plan ideas, Part B: WHAT CODE REFUSES (checks.js; the build prompt's B5; the go of 27 Dec 2026, section 3). One
// table for each reason, the order a line meets them in, and what a stored line lets through. The rules the words' version 2
// brought (the build page of 29 Dec 2026, section 4, a to j) have their own tables in readings.test.js; every line of this
// file runs through the old rules and the new ones in oldAndNew.test.js.
//
// NO EXAMPLE OF A PLAIN LINE STANDS HERE (the go's first paragraph). The company is made up, the stored test and the
// stored question are made up, and every line checked is filler about kettles and lanterns: it is there to meet a rule
// or to pass them all, never to say a plan's test in plain words.

import { describe, it, expect } from 'vitest';
import { INVESTIGATION_QUESTION_MAX } from '../../../src/constants/sharedResearch.js';
import { REFUSALS, PLAIN_TEST_MAX, PLAIN_QUESTION_MAX, ROUTE_WORDS, WRITTEN_KEEP_MAX, companyOf, checkPlainLine, missingLineOf } from './checks.js';

const ZEN = companyOf({ symbol: 'ZNTB', name: 'Zentrobe Sheds, Inc.' });
// three made-up stored tests, one of each kind the model rewrites, and a made-up stored question
const FIGURE_TEST = { text: 'Zentrobe Sheds reports fewer than the 1,121 sheds it sold in the half year to June 2026.', figure: '1,121 sheds', day: null };
const DATE_TEST = { text: 'Zentrobe Sheds has not opened its second yard by 2027-06-30.', figure: null, day: '2027-06-30' };
const NEWS_TEST = { text: 'Zentrobe Sheds stops selling sheds to builders.', figure: null, day: null };
const QUESTION = { text: 'Does Zentrobe Sheds still sell more sheds in Harrowgate than it did in 2024?' };

const LINE = 'the kettle boils more slowly than before';
const ASKED = 'Does the lantern still burn through the night?';
const clause = (line, over = {}) => checkPlainLine('test', line, { company: ZEN, route: 'idea', stored: FIGURE_TEST, ...over });
const asked = (line, over = {}) => checkPlainLine('question', line, { company: ZEN, route: 'idea', stored: QUESTION, ...over });
const outcomeOf = (r) => (r.refused ? `${r.refused.reason}/${r.refused.category}` : 'shown');
const ch = (codePoint) => String.fromCodePoint(codePoint);

describe('the rules\' own numbers', () => {
  it('the reasons, in the order a line meets them', () => {
    expect(REFUSALS).toEqual(['missing', 'no_event', 'shape', 'too_long', 'speaks_of_player', 'abbreviation', 'other_company', 'stale_time', 'number', 'trade_word']);
  });
  it('120 characters for the clause; today\'s length of the stored question, 140, for the question', () => {
    expect(PLAIN_TEST_MAX).toBe(120);
    expect(PLAIN_QUESTION_MAX).toBe(INVESTIGATION_QUESTION_MAX);
    expect(PLAIN_QUESTION_MAX).toBe(140);
  });
  it('the three words a plan\'s route may be', () => {
    expect(ROUTE_WORDS).toEqual(['idea', 'area', 'company']);
  });
});

describe('a line that passes every rule is shown as it was written', () => {
  it('the clause', () => {
    expect(clause(LINE)).toEqual({ written: LINE, trimmed: null, refused: null, shown: LINE });
  });
  it('the question', () => {
    expect(asked(ASKED)).toEqual({ written: ASKED, trimmed: null, refused: null, shown: ASKED });
  });
  it('plain spaces at either end are no part of the line', () => {
    expect(clause(`  ${LINE}   `)).toEqual({ written: `  ${LINE}   `, trimmed: null, refused: null, shown: LINE });
  });
  it.each([
    ['a quote mark and a brace', '"}', 'closers'],
    ['backticks', '```', 'backticks'],
    ['a line break and a brace', '\n}', 'line_break_then_closers'],
    ['a tab', '\t', 'closers'],
  ])('the end of the model\'s own answer is dropped first, and counted: %s', (_name, tail, category) => {
    expect(clause(`${LINE}${tail}`)).toEqual({ written: `${LINE}${tail}`, trimmed: category, refused: null, shown: LINE });
    expect(asked(`${ASKED}${tail}`)).toEqual({ written: `${ASKED}${tail}`, trimmed: category, refused: null, shown: ASKED });
  });
  it('a refused line keeps what the trim dropped, and is never shown', () => {
    expect(clause(`${LINE}."}`)).toEqual({ written: `${LINE}."}`, trimmed: 'closers', refused: { reason: 'shape', category: 'end_mark' }, shown: null });
  });
  it(`the line as written is kept to ${WRITTEN_KEEP_MAX} characters, and a longer one is refused whole`, () => {
    const long = `${LINE} ${'x'.repeat(1500)}`;
    const out = clause(long);
    expect(out.written).toBe(long.slice(0, WRITTEN_KEEP_MAX));
    expect(outcomeOf(out)).toBe('too_long/over_120');
    expect(out.shown).toBeNull();
  });
});

describe('missing: no line came', () => {
  it.each([
    ['an empty field', ''], ['spaces only', '    '], ['white space only', ' \n\t '], ['null', null], ['left out', undefined], ['a number', 42], ['an object', { text: LINE }], ['a list', [LINE]],
  ])('%s', (_name, field) => {
    expect(clause(field)).toEqual({ written: null, trimmed: null, refused: { reason: 'missing', category: 'left_out' }, shown: null });
    expect(asked(field)).toEqual({ written: null, trimmed: null, refused: { reason: 'missing', category: 'left_out' }, shown: null });
  });
  it('the caller names why a line never came', () => {
    expect(missingLineOf('timeout')).toEqual({ written: null, trimmed: null, refused: { reason: 'missing', category: 'timeout' }, shown: null });
  });
});

describe('shape: the clause', () => {
  it.each([
    ['a line break inside', 'the kettle boils\nmore slowly', 'line_break'],
    ['a carriage return inside', 'the kettle boils\rmore slowly', 'line_break'],
    ['a line separator', `the kettle boils${ch(0x2028)}more slowly`, 'line_break'],
    ['a tab inside', 'the kettle\tboils more slowly', 'invisible'],
    ['a zero-width space', `the ket${ch(0x200b)}tle boils more slowly`, 'invisible'],
    ['a byte order mark in front', `${ch(0xfeff)}${LINE}`, 'invisible'],
    ['a soft hyphen', `the ket${ch(0xad)}tle boils more slowly`, 'invisible'],
    ['double quote marks', 'the kettle "boils" more slowly', 'quote_mark'],
    ['curly double quote marks', `the kettle ${ch(0x201c)}boils${ch(0x201d)} more slowly`, 'quote_mark'],
    ['single quote marks around a word', 'the kettle \'boils\' more slowly', 'quote_mark'],
    ['a curly opening single quote mark', `the kettle ${ch(0x2018)}boils more slowly`, 'quote_mark'],
    ['angle quote marks', `the kettle ${ch(0xab)}boils${ch(0xbb)} more slowly`, 'quote_mark'],
    ['an apostrophe that follows no word', 'the kettle \' boils more slowly', 'quote_mark'],
    ['round brackets', 'the kettle (the old one) boils more slowly', 'bracket'],
    ['square brackets', 'the kettle [old] boils more slowly', 'bracket'],
    ['angle brackets', 'the kettle <old> boils more slowly', 'bracket'],
    ['a full stop at the end', `${LINE}.`, 'end_mark'],
    ['a full stop inside: two sentences', 'the kettle boils. the lantern dims', 'end_mark'],
    ['a question mark', 'the kettle boils more slowly?', 'end_mark'],
    ['an exclamation mark', 'the kettle boils more slowly!', 'end_mark'],
    ['three dots as one mark', `the kettle boils more slowly${ch(0x2026)}`, 'end_mark'],
    ['a point after a figure, with no figure behind it', 'the kettle holds 1,121. cups', 'end_mark'],
    ['a point before a figure, with no figure in front', 'the kettle holds .5 cups', 'end_mark'],
    ['a colon', 'the kettle boils: more slowly', 'colon'],
    ['a semicolon', 'the kettle boils; the lantern dims', 'semicolon'],
    ['a star', 'the kettle boils * more slowly', 'mark'],
    ['an equals sign', 'the kettle = the lantern', 'mark'],
    ['a hash', 'the kettle #boils more slowly', 'mark'],
    ['an underscore', 'the kettle_boils more slowly', 'mark'],
    ['a backslash', 'the kettle\\lantern boils more slowly', 'mark'],
    ['a no-break space', `the kettle${ch(0xa0)}boils more slowly`, 'mark'],
    ['one word', 'kettle', 'no_words'],
    ['one figure and no word', '5%', 'no_words'],
    // a mark at either end would be shown as it stands: the screens add a full stop after the clause
    ['no word at all', '%%', 'begins_with_mark'],
    ['a comma at the end', `${LINE},`, 'ends_with_mark'],
    ['a dash at the end', `${LINE} -`, 'ends_with_mark'],
    ['a long dash at the end', `${LINE} ${ch(0x2014)}`, 'ends_with_mark'],
    ['a slash at the end', `${LINE}/`, 'ends_with_mark'],
    ['an apostrophe after the last word', `${LINE}'`, 'ends_with_mark'],
    ['a curly apostrophe after the last word', `${LINE}${ch(0x2019)}`, 'ends_with_mark'],
    ['a comma at the beginning', `, ${LINE}`, 'begins_with_mark'],
    ['a dash at the beginning', `- ${LINE}`, 'begins_with_mark'],
    ['a percent sign at the beginning', `% ${LINE}`, 'begins_with_mark'],
    ['begins with if', 'if the kettle boils more slowly', 'begins_with'],
    ['begins with If', 'If the kettle boils more slowly', 'begins_with'],
    ['begins with wrong', 'wrong when the kettle boils', 'begins_with'],
    ['begins with Wrong', 'Wrong if the kettle boils', 'begins_with'],
    ['begins with it', 'it boils more slowly than before', 'begins_with'],
    ['begins with it\'s', 'it\'s boiling more slowly than before', 'begins_with'],
    ['begins with that', 'that kettle boils more slowly', 'begins_with'],
    ['begins with That', 'That kettle boils more slowly', 'begins_with'],
  ])('refused: %s', (_name, line, category) => {
    expect(outcomeOf(clause(line))).toBe(`shape/${category}`);
    expect(clause(line).shown).toBeNull();
  });
  it.each([
    ['an apostrophe inside a word', 'the kettle\'s lid doesn\'t rattle as before'],
    ['an apostrophe after a word', 'the kettles\' lids rattle less than before'],
    ['a curly apostrophe inside a word', `the kettle${ch(0x2019)}s lid rattles less than before`],
    ['a comma', 'the kettle boils more slowly, as before'],
    ['a hyphen and a dash', `the well-worn kettle ${ch(0x2013)} the old one ${ch(0x2014)} boils more slowly`],
    ['a slash and an ampersand', 'the kettle and/or the lantern & lamp go out'],
    ['an accented letter', 'the caf\u00e9 kettle boils more slowly than before'],
    ['a word that only begins like one of the four', 'item after item goes missing from the kettle shelf'],
    ['two plain spaces in a row', 'the kettle  boils more slowly'],
  ])('passes: %s', (_name, line) => {
    expect(outcomeOf(clause(line))).toBe('shown');
    expect(clause(line).shown).toBe(line);
  });
  it('a point inside a figure is no end mark, and the same figure with a money sign passes', () => {
    const stored = { text: 'Zentrobe Sheds reports less than the 1.90 it reported a year before.', figure: '1.90', day: null };
    expect(outcomeOf(clause('the kettle costs less than 1.90', { stored }))).toBe('shown');
    expect(outcomeOf(clause('the kettle costs less than $1.90', { stored }))).toBe('shown');
    expect(outcomeOf(clause('$1.90 is more than the kettle costs', { stored }))).toBe('shown');
    // a percent sign the stored figure has not makes it another number
    expect(outcomeOf(clause('the kettle fills to less than 1.90%', { stored }))).toBe('number/digit');
  });
  it('a clause may end in a percent sign, when the stored figure has one', () => {
    const stored = { text: 'Zentrobe Sheds reports growth under 19%.', figure: '19%', day: null };
    expect(outcomeOf(clause('the kettle fills to less than 19%', { stored }))).toBe('shown');
    expect(outcomeOf(clause('the kettle fills to less than 19 percent', { stored }))).toBe('shown');
  });
});

describe('shape: the question', () => {
  it.each([
    ['no question mark', 'Does the lantern still burn through the night', 'no_question_mark'],
    ['a full stop at the end', 'Does the lantern still burn through the night.', 'no_question_mark'],
    ['a question mark, then an exclamation mark', 'Does the lantern still burn?!', 'no_question_mark'],
    ['two questions', 'Does the lantern burn? Does the kettle boil?', 'more_than_one_sentence'],
    ['a sentence, then a question', 'The lantern burns. Does the kettle boil?', 'more_than_one_sentence'],
    ['an exclamation, then the question mark', 'Does the lantern still burn!?', 'more_than_one_sentence'],
    ['two question marks', 'Does the lantern still burn??', 'more_than_one_sentence'],
    ['a line break inside', 'Does the lantern\nstill burn?', 'line_break'],
    ['a zero-width space', `Does the lan${ch(0x200b)}tern still burn?`, 'invisible'],
    ['double quote marks', 'Does the "lantern" still burn?', 'quote_mark'],
    ['brackets', 'Does the lantern (the old one) still burn?', 'bracket'],
    ['a star', 'Does the lantern * still burn?', 'mark'],
    ['one word', 'Why?', 'no_words'],
    // the question is shown as it is written
    ['a small first letter', 'does the lantern still burn through the night?', 'no_capital'],
    ['a small first letter after a trimmed space', '  does the lantern still burn?', 'no_capital'],
    ['a dash at the beginning', '- Does the lantern still burn?', 'begins_with_mark'],
    ['a comma at the beginning', ', does the lantern still burn?', 'begins_with_mark'],
    ['a dash before the question mark', 'Does the lantern still burn -?', 'ends_with_mark'],
    ['a comma before the question mark', 'Does the lantern still burn,?', 'ends_with_mark'],
    ['a space before the question mark', 'Does the lantern still burn ?', 'ends_with_mark'],
    ['an apostrophe before the question mark', 'Does the lantern still burn like the kettles\'?', 'ends_with_mark'],
    ['only a question mark', '?', 'begins_with_mark'],
  ])('refused: %s', (_name, line, category) => {
    expect(outcomeOf(asked(line))).toBe(`shape/${category}`);
    expect(asked(line).shown).toBeNull();
  });
  it('a question begins with the company\'s own name as that name is written, whatever its first letter', () => {
    const company = companyOf({ symbol: 'EZNT', name: 'eZentro Sheds, Inc.' });
    const stored = { text: 'Does eZentro Sheds still sell sheds to builders?' };
    expect(company.short).toBe('eZentro Sheds');
    expect(outcomeOf(asked('eZentro Sheds still sells sheds to builders?', { company, stored }))).toBe('shown');
    // another word with a small first letter is still refused
    expect(outcomeOf(asked('ezentro still sells sheds to builders?', { company, stored }))).toBe('shape/no_capital');
  });
  it('a question may begin with a figure the stored question holds', () => {
    expect(outcomeOf(asked('2024 was the better year for the lantern?'))).toBe('shown');
  });
  it.each([
    ['a colon', 'One thing first: does the lantern still burn?'],
    ['a semicolon', 'The kettle is old; does the lantern still burn?'],
    ['an apostrophe', 'Doesn\'t the lantern\'s wick still burn?'],
    ['begins with one of the clause\'s four words', 'If the kettle is old, does the lantern still burn?'],
    ['begins with It', 'It burns, but does the lantern last the night?'],
  ])('passes: %s', (_name, line) => {
    expect(outcomeOf(asked(line))).toBe('shown');
    expect(asked(line).shown).toBe(line);
  });
});

describe('too_long: over 120 for the clause, over 140 for the question, counted in characters', () => {
  const padded = (start, length) => `${start}${'x'.repeat(length - start.length)}`;
  it('the clause: 91 passes, 120 passes, 121 does not', () => {
    const at120 = padded('the kettle boils more slowly than ', 120);
    expect([...at120]).toHaveLength(120);
    expect(outcomeOf(clause(at120.slice(0, 91)))).toBe('shown');
    expect(outcomeOf(clause(at120))).toBe('shown');
    expect(outcomeOf(clause(`${at120}x`))).toBe('too_long/over_120');
  });
  it('the question: 140 passes, 141 does not', () => {
    const at140 = `${padded('Does the lantern still burn through the ', 139)}?`;
    expect([...at140]).toHaveLength(140);
    expect(outcomeOf(asked(at140))).toBe('shown');
    expect(outcomeOf(asked(`X${at140}`))).toBe('too_long/over_140');
  });
  it('a letter outside the basic plane counts once', () => {
    const letter = ch(0x1d41a);
    const at120 = `the kettle ${letter.repeat(109)}`;
    expect(at120.length).toBeGreaterThan(120);
    expect([...at120]).toHaveLength(120);
    expect(outcomeOf(clause(at120))).toBe('shown');
    expect(outcomeOf(clause(`${at120}${letter}`))).toBe('too_long/over_120');
  });
  it('the company\'s own name counts toward the length', () => {
    const at120 = padded('Zentrobe Sheds keeps its kettle ', 120);
    expect(outcomeOf(clause(at120))).toBe('shown');
    expect(outcomeOf(clause(`${at120}x`))).toBe('too_long/over_120');
  });
  it('"Wrong if" is not counted: the clause never holds it', () => {
    const with9 = padded('the kettle boils ', 120);
    expect([...`Wrong if ${with9}`].length).toBe(129);
    expect(outcomeOf(clause(with9))).toBe('shown');
  });
});

describe('speaks_of_player', () => {
  it.each([
    ['you', 'the kettle you own boils more slowly', 'player'],
    ['You', 'the kettle You own boils more slowly', 'player'],
    ['your', 'the kettle in your shed boils more slowly', 'player'],
    ['YOUR', 'the kettle in YOUR shed boils more slowly', 'player'],
    ['yours', 'the kettle that is yours boils more slowly', 'player'],
    ['yourself', 'the kettle bought for yourself boils more slowly', 'player'],
    ['yourselves', 'the kettle bought for yourselves boils more slowly', 'player'],
    ['ours', 'the kettle like ours boils more slowly', 'first_person'],
    ['ourselves', 'the kettle bought for ourselves boils more slowly', 'first_person'],
    ['myself', 'the kettle bought for myself boils more slowly', 'first_person'],
    ['we', 'the kettle we own boils more slowly', 'first_person'],
    ['We', 'the kettle We own boils more slowly', 'first_person'],
    ['our', 'the kettle in our shed boils more slowly', 'first_person'],
    ['Our', 'the kettle in Our shed boils more slowly', 'first_person'],
    ['us', 'the kettle near us boils more slowly', 'first_person'],
    ['I', 'the kettle I own boils more slowly', 'first_person'],
    ['my', 'the kettle in my shed boils more slowly', 'first_person'],
    ['My', 'the kettle in My shed boils more slowly', 'first_person'],
    ['me', 'the kettle near me boils more slowly', 'first_person'],
    ['ME', 'the kettle near ME boils more slowly', 'first_person'],
    ['we, after an apostrophe', 'the kettle we\'ve kept boils more slowly', 'first_person'],
  ])('refused in the clause and in the question: %s', (_name, line, category) => {
    expect(outcomeOf(clause(line))).toBe(`speaks_of_player/${category}`);
    expect(outcomeOf(asked(`Does ${line}?`))).toBe(`speaks_of_player/${category}`);
  });
  it.each([
    ['a word that holds one', 'the women at home welcome the hourly bus by the yew tree'],
    ['i in small letters is no "I"', 'the kettle i boils more slowly'],
    ['mine is not on the list: it is also a pit', 'the kettle is dug from a mine'],
  ])('passes: %s', (_name, line) => {
    expect(outcomeOf(clause(line))).toBe('shown');
  });
  it('"us" is refused in small letters only; in capitals it meets the next rules', () => {
    expect(outcomeOf(clause('the kettle near us boils'))).toBe('speaks_of_player/first_person');
    expect(outcomeOf(clause('the kettle near US boils'))).toBe('abbreviation/capitals');
    expect(outcomeOf(clause('the kettle near Us boils'))).toBe('other_company/capital_word');
  });
  describe.each(['area', 'company'])('a plan from only an area or a company (route %s): the player stated no idea', (route) => {
    it.each([
      ['idea'], ['ideas'], ['Idea'], ['view'], ['views'], ['VIEW'], ['observation'], ['observations'], ['Observation'],
    ])('%s is refused in the clause and in the question', (word) => {
      expect(outcomeOf(clause(`the kettle and the ${word} boil more slowly`, { route }))).toBe('speaks_of_player/player');
      expect(outcomeOf(asked(`Does the ${word} of the lantern still hold?`, { route }))).toBe('speaks_of_player/player');
    });
    it('a word that only holds one passes', () => {
      expect(outcomeOf(clause('the ideal kettle gets a good review from each viewer', { route }))).toBe('shown');
    });
  });
  it('a plan from an idea may speak of an idea, a view or an observation', () => {
    for (const word of ['idea', 'view', 'observation']) {
      expect(outcomeOf(clause(`the kettle and the ${word} boil more slowly`, { route: 'idea' })), word).toBe('shown');
      expect(outcomeOf(asked(`Does the ${word} of the lantern still hold?`, { route: 'idea' })), word).toBe('shown');
    }
  });
});

describe('abbreviation', () => {
  it.each([
    ['two capitals', 'the kettle of the CEO boils more slowly', 'capitals'],
    ['a country in capitals', 'the kettle sold in the UK boils more slowly', 'capitals'],
    ['two letters', 'the AI kettle boils more slowly', 'capitals'],
    ['capitals inside a word', 'the McKettle boils more slowly', 'capitals'],
    ['capitals joined by an ampersand', 'the kettle of the R&D shed boils more slowly', 'capitals'],
    ['capitals joined by a slash', 'the kettle with a low P/E boils more slowly', 'capitals'],
    ['capitals around a figure', 'the B2B kettle boils more slowly', 'capitals'],
    ['a capital and a figure', 'the Q3 kettle boils more slowly', 'capital_and_figure'],
    ['a figure and a capital', 'the 5G kettle boils more slowly', 'capital_and_figure'],
  ])('refused: %s', (_name, line, category) => {
    expect(outcomeOf(clause(line))).toBe(`abbreviation/${category}`);
    expect(outcomeOf(asked(`Does ${line}?`))).toBe(`abbreviation/${category}`);
  });
  it('in small letters it is no abbreviation for this rule: a figure in it meets the number rule', () => {
    expect(outcomeOf(clause('the q3 kettle boils more slowly'))).toBe('number/digit');
  });
  it('a word of the company\'s own name passes, whole or in part', () => {
    const company = companyOf({ symbol: 'ZQV', name: 'ZQ&V Lanterns Corp' });
    const stored = { text: 'ZQ&V Lanterns stops selling lanterns to builders.', figure: null, day: null };
    for (const line of ['ZQ&V Lanterns sells fewer kettles than before', 'the ZQ&V kettle boils more slowly', 'the ZQ kettle boils more slowly']) {
      expect(outcomeOf(clause(line, { company, stored })), line).toBe('shown');
    }
    expect(outcomeOf(clause('the ZQX kettle boils more slowly', { company, stored }))).toBe('abbreviation/capitals');
  });
  it('a company known only by its symbol: the symbol is its name', () => {
    const company = companyOf({ symbol: 'KTLZ', name: null });
    const stored = { text: 'KTLZ stops selling kettles to builders.', figure: null, day: null };
    expect(outcomeOf(clause('KTLZ sells fewer kettles than before', { company, stored }))).toBe('shown');
  });
});

describe('other_company', () => {
  it.each([
    ['a listed company by name', 'the kettle is no longer sold at Costco'],
    ['a listed company in small letters', 'the kettle is no longer sold at costco'],
    ['a listed company as the clause\'s first word', 'Costco no longer sells the kettle'],
  ])('refused, as listed: %s', (_name, line) => {
    expect(outcomeOf(clause(line))).toBe('other_company/listed');
    expect(outcomeOf(asked(`Does it hold that ${line}?`))).toBe('other_company/listed');
  });
  it('a listed company is refused as the question\'s first word too', () => {
    expect(outcomeOf(asked('Costco still sells the lantern?'))).toBe('other_company/listed');
  });
  it('a company the stored test names may stand in the plain test', () => {
    const stored = { text: 'Zentrobe Sheds loses its contract to sell sheds through Costco.', figure: null, day: null };
    expect(outcomeOf(clause('the kettle is no longer sold at Costco', { stored }))).toBe('shown');
    // and no other
    expect(outcomeOf(clause('the kettle is no longer sold at Kroger', { stored }))).toBe('other_company/listed');
  });
  it('a company the stored question names may stand in the plain question: from the stored question, not from the stored test', () => {
    const stored = { text: 'Does Zentrobe Sheds still sell its sheds through Costco?' };
    expect(outcomeOf(asked('Does the lantern still sell at Costco?', { stored }))).toBe('shown');
    expect(outcomeOf(asked('Does the lantern still sell at Kroger?', { stored }))).toBe('other_company/listed');
    // the question's own stored line names none: a company the stored TEST names is refused in the question
    expect(outcomeOf(asked('Does the lantern still sell at Costco?'))).toBe('other_company/listed');
  });
  it('the company\'s own other share class is the same company', () => {
    const company = companyOf({ symbol: 'GOOGL', name: 'Alphabet Inc Class A' });
    const stored = { text: 'Alphabet stops selling kettles to builders.', figure: null, day: null };
    // written as the name is: taken out before the rules read the line
    expect(outcomeOf(clause('Alphabet sells fewer kettles than before', { company, stored }))).toBe('shown');
    // in small letters it is still there, and reads as both share classes: neither is another company
    expect(outcomeOf(clause('the alphabet kettle boils more slowly', { company, stored }))).toBe('shown');
    // the same line under another company names another company
    expect(outcomeOf(clause('the alphabet kettle boils more slowly'))).toBe('other_company/listed');
  });
  it.each([
    ['a place the stored test does not hold', 'the kettle is no longer sold in Harrowgate'],
    ['a person', 'the kettle of Mr Tiverton boils more slowly'],
    ['a product', 'the Brewmaster kettle boils more slowly'],
    ['a capital on the clause\'s first word', 'The kettle boils more slowly than before'],
  ])('refused, as a word with a capital that neither the name nor the stored line holds: %s', (_name, line) => {
    expect(outcomeOf(clause(line))).toBe('other_company/capital_word');
  });
  it('the question\'s first word has a capital of its own', () => {
    expect(outcomeOf(asked('Does the lantern still burn?'))).toBe('shown');
    expect(outcomeOf(asked('Does the lantern still burn in Tiverton?'))).toBe('other_company/capital_word');
  });
  it('a word with a capital that the stored line holds passes: in the question from the stored question', () => {
    expect(outcomeOf(asked('Does the lantern still burn in Harrowgate?'))).toBe('shown');
    // the stored test does not hold it
    expect(outcomeOf(clause('the kettle is no longer sold in Harrowgate'))).toBe('other_company/capital_word');
    // as the stored line writes it: another case is another word
    expect(outcomeOf(asked('Does the lantern still burn in HARROWGATE?'))).toBe('abbreviation/capitals');
  });
  it('a word of the company\'s own name passes, and a month is no name', () => {
    expect(outcomeOf(clause('the Zentrobe kettle boils more slowly'))).toBe('shown');
    expect(outcomeOf(clause('the kettle boils more slowly by June'))).toBe('shown');
  });
  it('the form\'s own names by symbol are read too', () => {
    expect(outcomeOf(clause('the kettle is no longer sold at quillfeather', { names: { COST: 'Quillfeather' } }))).toBe('shown');
  });
});

describe('number: a number or a day only when the stored line holds it', () => {
  // the stored test's kind, by the line the model returned
  const LINES = [
    ['no number', LINE],
    ['the stored figure', 'the kettle holds fewer than 1,121 cups'],
    ['the stored figure, spelled another way', 'the kettle holds fewer than 1121 cups'],
    ['a month and a day', 'the lantern is not lit by June 30'],
    ['a day as year, month, day', 'the lantern is not lit by 2027-06-30'],
    ['a month alone', 'the lantern is not lit by June'],
    ['a number in words', 'the kettle is half full'],
    ['another figure', 'the kettle holds 40 cups'],
  ];
  const EXPECTED = {
    figure: ['shown', 'shown', 'shown', 'number/day', 'number/day', 'shown', 'shown', 'number/digit'],
    // the stored test says something has not happened by a day: a month alone does not keep that day
    date: ['shown', 'number/digit', 'number/digit', 'shown', 'shown', 'number/deadline_without_day', 'number/written_out', 'number/digit'],
    news: ['shown', 'number/digit', 'number/digit', 'number/day', 'number/day', 'number/month', 'number/written_out', 'number/digit'],
  };
  const STORED = { figure: FIGURE_TEST, date: DATE_TEST, news: NEWS_TEST };
  describe.each(Object.keys(STORED))('a stored test of kind %s', (kind) => {
    it.each(LINES.map(([name, line], i) => [name, line, EXPECTED[kind][i]]))('%s', (_name, line, expected) => {
      expect(outcomeOf(clause(line, { stored: STORED[kind] }))).toBe(expected);
    });
  });
  it('the question: only a number the stored QUESTION holds', () => {
    expect(outcomeOf(asked('Does the lantern burn as it did in 2024?'))).toBe('shown');
    // the stored test holds 2026 and June; the stored question does not
    expect(outcomeOf(asked('Does the lantern burn as it did in 2026?'))).toBe('number/digit');
    expect(outcomeOf(asked('Does the lantern burn as it did in June?'))).toBe('number/month');
    expect(outcomeOf(asked('Does the lantern burn twice as long?'))).toBe('number/written_out');
  });
  it('the question: whose dollar it is, before its sign, is read there too (the exam owner\'s ruling, point 5)', () => {
    const stored = { text: 'Does Zentrobe Sheds stay above Hong Kong $50 billion?', figure: null, day: null };
    expect(outcomeOf(asked('Does the lantern stay above $50 billion?', { stored }))).toBe('number/digit');
    expect(outcomeOf(asked('Does the lantern stay above Hong Kong $50 billion?', { stored }))).toBe('shown');
  });
  it('thirteen to nineteen are refused as "twelve" is, and pass where the stored line holds the word (the exam owner\'s ruling, point 3)', () => {
    const stored = { text: 'Zentrobe Sheds opens fewer than 12 sheds.', figure: '12 sheds', day: null };
    for (const word of ['twelve', 'thirteen', 'fifteen', 'nineteen']) {
      expect(outcomeOf(clause(`the kettle maker opens under ${word} lanterns`, { stored })), word).toBe('number/written_out');
      expect(outcomeOf(clause(`the kettle maker opens under ${word} lanterns`, { stored: { text: `Zentrobe Sheds opens fewer than ${word} sheds.`, figure: null, day: null } })), word).toBe('shown');
      expect(outcomeOf(asked(`Does the lantern burn for ${word} nights?`)), word).toBe('number/written_out');
    }
  });
  it('the stored figure counts even when the test\'s text does not state it', () => {
    const stored = { text: 'Zentrobe Sheds reports fewer sheds sold than a year before.', figure: '1,121 sheds', day: null };
    expect(outcomeOf(clause('the kettle holds fewer than 1,121 cups', { stored }))).toBe('shown');
    expect(outcomeOf(clause('the kettle holds fewer than 1,121 cups', { stored: { ...stored, figure: null } }))).toBe('number/digit');
  });
  it('the stored day counts even when the test\'s text does not state it', () => {
    const stored = { text: 'Zentrobe Sheds has not opened its second yard by the day it named.', figure: null, day: '2027-06-30' };
    expect(outcomeOf(clause('the kettle has not boiled by June 30', { stored }))).toBe('shown');
    expect(outcomeOf(clause('the kettle has not boiled by June 30', { stored: { ...stored, day: null } }))).toBe('number/day');
    // another day of the same month is not the stored day
    expect(outcomeOf(clause('the kettle has not boiled by June 29', { stored }))).toBe('number/day');
  });
  it.each([
    ['its day of the month, as a percent', 'the kettle boils 30% more slowly than before'],
    ['its day of the month, as an amount of money', 'the kettle costs $30 more than before'],
    ['its day of the month, as a count, beside its month', 'the lantern sells 30 cups by June'],
    ['its month\'s number, as a count', 'the kettle sells 6 lanterns fewer'],
    ['its year, as a percent', 'the kettle is 2027% as loud as before'],
  ])('A DAY\'S NUMBERS ANSWER FOR NO FIGURE: the stored day lends a plain line no number but itself: %s', (_name, line) => {
    expect(outcomeOf(clause(line, { stored: DATE_TEST }))).toBe('number/digit');
  });
  it('the stored day itself passes; its month, and its year written as a year, are no numbers of the line\'s own', () => {
    expect(outcomeOf(clause('the lantern is not lit by June 30', { stored: DATE_TEST }))).toBe('shown');
    expect(outcomeOf(clause('the lantern is not lit by 30 June', { stored: DATE_TEST }))).toBe('shown');
    expect(outcomeOf(clause('the lantern goes out in June', { stored: DATE_TEST }))).toBe('shown');
    expect(outcomeOf(clause('the lantern goes out in 2027', { stored: DATE_TEST }))).toBe('shown');
    // but a line that says something has NOT happened must keep the stored day whole: a month or a year is a wider time
    expect(outcomeOf(clause('the lantern is not lit by June', { stored: DATE_TEST }))).toBe('number/deadline_without_day');
    expect(outcomeOf(clause('the lantern is not lit in 2027', { stored: DATE_TEST }))).toBe('number/deadline_without_day');
    expect(outcomeOf(clause('the lantern is not lit by June 30, 2027', { stored: DATE_TEST }))).toBe('shown');
    expect(outcomeOf(clause('the lantern is not lit by June 30, 2028', { stored: DATE_TEST }))).toBe('number/day');
  });
  it.each([
    ['a fraction sign', `the kettle is ${ch(0xbd)} as loud as before`],
    ['a digit of another script', `the kettle holds ${ch(0xff13)} cups`],
    ['a raised figure', `the kettle covers more m${ch(0xb2)} than before`],
    ['a Roman numeral\'s own sign', `the lantern ${ch(0x216b)} goes out`],
  ])('a numeral that is no plain digit is a number: %s', (_name, line) => {
    expect(outcomeOf(clause(line, { stored: NEWS_TEST }))).toBe('number/digit');
  });
  it('a day of the week is a day: refused unless the stored line holds it', () => {
    expect(outcomeOf(clause('the kettle stops boiling by friday', { stored: NEWS_TEST }))).toBe('number/weekday');
    // with its capital it meets the rule on a word written with a capital first
    expect(outcomeOf(clause('the kettle stops boiling by Friday', { stored: NEWS_TEST }))).toBe('other_company/capital_word');
    const stored = { text: 'Zentrobe Sheds has not opened its second yard by Friday.', figure: null, day: null };
    expect(outcomeOf(clause('the kettle stops boiling by Friday', { stored }))).toBe('shown');
    expect(outcomeOf(clause('the kettle stops boiling by Tuesday', { stored }))).toBe('other_company/capital_word');
    expect(outcomeOf(clause('the kettle stops boiling by tuesday', { stored }))).toBe('number/weekday');
  });
  it('A FIGURE IN THE COMPANY\'S OWN NAME IS NO NUMBER OF THE STORED LINE: it lends a plain line no number', () => {
    const company = companyOf({ symbol: 'ZSXS', name: 'Zentrobe 66 Sheds, Inc.' });
    const stored = { text: 'Zentrobe 66 Sheds stops selling sheds to builders.', figure: null, day: null };
    expect(outcomeOf(clause('the kettle sells 66 lanterns fewer', { company, stored }))).toBe('number/digit');
    expect(outcomeOf(clause('Zentrobe 66 Sheds sells fewer kettles', { company, stored }))).toBe('shown');
    // the same figure as the stored test's own number still counts
    const own = { text: 'Zentrobe 66 Sheds sells fewer than 66 sheds.', figure: '66 sheds', day: null };
    expect(outcomeOf(clause('Zentrobe 66 Sheds sells fewer than 66 kettles', { company, stored: own }))).toBe('shown');
  });
  it('the verb may and the word march in small letters pass', () => {
    expect(outcomeOf(clause('the lanterns may march past the kettle', { stored: NEWS_TEST }))).toBe('shown');
  });
  // A FIGURE IS ITS VALUE, ITS SIGN AND ITS UNIT, HOWEVER THE UNIT IS SPELLED (the review of 28 Dec 2026, LG-1, LG-2,
  // LG-5). Typed forms against stored forms, through the check's own door.
  const BARE = { text: 'Zentrobe Sheds sells fewer than 19 sheds.', figure: '19 sheds', day: null };
  const PERCENT = { text: 'Zentrobe Sheds reports growth under 19%.', figure: '19%', day: null };
  const PERCENT_WORD = { text: 'Zentrobe Sheds reports a 19-percent fall in sheds sold.', figure: '19-percent', day: null };
  const SIZE_WORD = { text: 'Zentrobe Sheds reports sales below $1.2 billion.', figure: '$1.2bn', day: null };
  const SIZE_SHORT = { text: 'Zentrobe Sheds reports sales below $1.2bn.', figure: '$1.2bn', day: null };
  const MINUS = { text: 'Zentrobe Sheds\' growth falls below -5%.', figure: '-5%', day: null };
  const PLUS = { text: 'Zentrobe Sheds\' growth falls below 5%.', figure: '5%', day: null };
  it.each([
    ['a bare 19, written bare', BARE, 'the kettle sells fewer than 19 lanterns', 'shown'],
    ['a bare 19, written 19%', BARE, 'the kettle sells 19% fewer lanterns', 'number/digit'],
    ['a bare 19, written "19 %"', BARE, 'the kettle sells 19 % fewer lanterns', 'number/digit'],
    ['a bare 19, written "19-percent"', BARE, 'the kettle sells 19-percent fewer lanterns', 'number/digit'],
    ['a bare 19, written "19  percent"', BARE, 'the kettle sells 19  percent fewer lanterns', 'number/digit'],
    ['a bare 19, written "19 pct"', BARE, 'the kettle sells 19 pct fewer lanterns', 'number/digit'],
    ['a bare 19, written "19 per cent"', BARE, 'the kettle sells 19 per cent fewer lanterns', 'number/digit'],
    ['a bare 19, written "19 times"', BARE, 'the kettle sells 19 times fewer lanterns', 'number/digit'],
    ['a bare 19, written -19', BARE, 'the kettle sells -19 lanterns', 'number/digit'],
    ['a stored 19%, written 19%', PERCENT, 'the kettle grows under 19%', 'shown'],
    ['a stored 19%, written "19 %"', PERCENT, 'the kettle grows under 19 % a year', 'shown'],
    ['a stored 19%, written "19 percent"', PERCENT, 'the kettle grows under 19 percent', 'shown'],
    ['a stored 19%, written "19-percent"', PERCENT, 'the kettle has under 19-percent growth', 'shown'],
    ['a stored 19%, written bare', PERCENT, 'the kettle grows by under 19', 'number/digit'],
    ['a stored 19%, written in percentage points', PERCENT, 'the kettle grows under 19 percentage points', 'number/digit'],
    ['a stored "19-percent", written 19%', PERCENT_WORD, 'the kettle falls by 19%', 'shown'],
    ['a stored "19-percent", written bare', PERCENT_WORD, 'the kettle falls by 19', 'number/digit'],
    ['a stored size word, written with it', SIZE_WORD, 'the kettle brings in below $1.2 billion', 'shown'],
    ['a stored size word, written short', SIZE_WORD, 'the kettle brings in below $1.2bn', 'shown'],
    ['a stored size word, written bare', SIZE_WORD, 'the kettle brings in below $1.2', 'number/digit'],
    ['a stored size word, written as another size', SIZE_WORD, 'the kettle brings in below $1.2 million', 'number/digit'],
    ['a stored short size, written short', SIZE_SHORT, 'the kettle brings in below $1.2bn', 'shown'],
    ['a stored short size, written after a space', SIZE_SHORT, 'the kettle brings in below $1.2 bn', 'shown'],
    ['a stored short size, written bare', SIZE_SHORT, 'the kettle brings in below $1.2', 'number/digit'],
    // the go: a number in words is refused unless the stored text holds the same WORD
    ['a stored short size, written with the size word', SIZE_SHORT, 'the kettle brings in below $1.2 billion', 'number/written_out'],
    ['a stored -5%, written -5%', MINUS, 'the kettle slows to below -5%', 'shown'],
    ['a stored -5%, written "minus 5%"', MINUS, 'the kettle slows to below minus 5%', 'shown'],
    ['a stored -5%, written 5%', MINUS, 'the kettle slows to below 5%', 'number/digit'],
    ['a stored 5%, written -5%', PLUS, 'the kettle slows to below -5%', 'number/digit'],
    ['a stored 5%, written "minus 5%"', PLUS, 'the kettle slows to below minus 5%', 'number/digit'],
    ['a stored 5%, written "negative 5%"', PLUS, 'the kettle slows to below negative 5%', 'number/digit'],
    ['a stored 5%, in a range that is no minus', PLUS, 'the kettle slows to 5%-5% and stays', 'shown'],
  ])('typed against stored: %s', (_name, stored, line, expected) => {
    expect(outcomeOf(clause(line, { stored }))).toBe(expected);
  });
  // NOTHING WRITTEN AGAINST A FIGURE IS LEFT UNREAD (the review of 28 Dec 2026, LJ-1 to LJ-7), through the check's own
  // door: a spaced unit, every hyphen and dash, a size word joined, the times sign, a unit two figures only MAY share,
  // a figure that begins with its point, cents and other money, and a unit the code does not know.
  const sign = (code) => String.fromCharCode(code);
  const EURO = sign(0x20ac);
  const CENT = sign(0xa2);
  const TIMES = sign(0xd7);
  const POINTS = { text: 'Zentrobe Sheds\' share falls by more than 2 pp.', figure: '2 pp', day: null };
  const SPACED_SIZE = { text: 'Zentrobe Sheds reports sales below $3 M.', figure: '$3 M', day: null };
  const JOINED_WORD = { text: 'Zentrobe Sheds reports sales below $1.2billion.', figure: '$1.2billion', day: null };
  const TIMES_SIGN = { text: `Zentrobe Sheds' debt passes 3${TIMES} its sales.`, figure: `3${TIMES}`, day: null };
  const MAY_SHARE = { text: 'Zentrobe Sheds sells 30 or 12% fewer sheds.', figure: '30 or 12%', day: null };
  const POINT_FIRST = { text: 'Zentrobe Sheds\' growth falls below .5%.', figure: '.5%', day: null };
  const CENTS = { text: 'Zentrobe Sheds\' price falls below 50 cents.', figure: '50 cents', day: null };
  const DOLLARS = { text: 'Zentrobe Sheds\' price falls below $50.', figure: '$50', day: null };
  const EUROS = { text: `Zentrobe Sheds' price falls below ${EURO}50.`, figure: `${EURO}50`, day: null };
  const WEIGHT = { text: 'Zentrobe Sheds\' load falls below 5 kg.', figure: '5 kg', day: null };
  const NO_BREAK_PERCENT = { text: `Zentrobe Sheds reports a 19${sign(0x2011)}percent fall in sheds sold.`, figure: `19${sign(0x2011)}percent`, day: null };
  const NO_BREAK_MINUS = { text: `Zentrobe Sheds' growth falls below ${sign(0x2011)}5%.`, figure: `${sign(0x2011)}5%`, day: null };
  it.each([
    ['a bare 19, written "19 pp" (LJ-1)', BARE, 'the kettle sells 19 pp fewer lanterns', 'number/digit'],
    ['a bare 19, written "19 bp"', BARE, 'the kettle sells 19 bp fewer lanterns', 'number/digit'],
    ['a bare 19, written "19 mm"', BARE, 'the kettle sells 19 mm fewer lanterns', 'number/digit'],
    ['a bare 19, written "19 m"', BARE, 'the kettle sells 19 m fewer lanterns', 'number/digit'],
    ['a bare 19, written "19 points"', BARE, 'the kettle sells 19 points fewer lanterns', 'number/digit'],
    ['a bare 19, written "19 cents"', BARE, 'the kettle sells 19 cents fewer lanterns', 'number/digit'],
    ['a bare 19, written with a euro sign', BARE, `the kettle sells ${EURO}19 fewer lanterns`, 'number/digit'],
    ['a bare 19, written with a unit the code does not know', BARE, 'the kettle sells 19 kg fewer lanterns', 'number/digit'],
    ['a bare 19, written with a short word nobody thought of', BARE, 'the kettle sells 19 mio lanterns', 'number/digit'],
    // the go: a stored 1.90 and a written $1.90 are the same
    ['a bare 19, written with a dollar sign', BARE, 'the kettle sells $19 fewer lanterns', 'shown'],
    ['a stored "2 pp", written the same', POINTS, 'the kettle falls by more than 2 pp', 'shown'],
    ['a stored "2 pp", written as percentage points', POINTS, 'the kettle falls by more than 2 percentage points', 'shown'],
    ['a stored "2 pp", written bare', POINTS, 'the kettle falls by more than 2', 'number/digit'],
    ['a stored "2 pp", written as a percent', POINTS, 'the kettle falls by more than 2%', 'number/digit'],
    ['a stored "$3 M", written short', SPACED_SIZE, 'the kettle brings in below $3mn', 'shown'],
    ['a stored "$3 M", written bare', SPACED_SIZE, 'the kettle brings in below $3', 'number/digit'],
    ['a stored "$3 M", written with the size word the stored text does not hold', SPACED_SIZE, 'the kettle brings in below $3 million', 'number/written_out'],
    ['a stored size word joined to its figure, written apart (LJ-3)', JOINED_WORD, 'the kettle brings in below $1.2 billion', 'shown'],
    ['a stored size word joined to its figure, written short', JOINED_WORD, 'the kettle brings in below $1.2bn', 'shown'],
    ['a stored size word joined to its figure, written bare', JOINED_WORD, 'the kettle brings in below $1.2', 'number/digit'],
    ['a stored short size, written with the size word joined (LJ-3)', SIZE_SHORT, 'the kettle brings in below $1.2billion', 'number/written_out'],
    ['a stored times sign, written with an x (LJ-4)', TIMES_SIGN, 'the kettle debt passes 3x its sales', 'shown'],
    ['a stored times sign, written with the word', TIMES_SIGN, 'the kettle debt passes 3 times its sales', 'shown'],
    ['a stored times sign, written bare', TIMES_SIGN, 'the kettle debt passes 3 of its sales', 'number/digit'],
    ['two figures that may share a sign, written the same way (LJ-5)', MAY_SHARE, 'the kettle sells 30 or 12% fewer', 'shown'],
    ['two figures that may share a sign, the first written with it', MAY_SHARE, 'the kettle sells 30% fewer or 12% fewer', 'number/digit'],
    ['two figures that may share a sign, the first written bare and apart', MAY_SHARE, 'the kettle sells 30 fewer or 12% fewer', 'number/digit'],
    ['a stored ".5%", written with its nought (LJ-6)', POINT_FIRST, 'the kettle slows to below 0.5%', 'shown'],
    ['a stored ".5%", written 5%', POINT_FIRST, 'the kettle slows to below 5%', 'number/digit'],
    ['stored cents, written with the cent sign (LJ-7)', CENTS, `the kettle costs under 50${CENT}`, 'shown'],
    ['stored cents, written with the word', CENTS, 'the kettle costs under 50 cents', 'shown'],
    ['stored cents, written as dollars', CENTS, 'the kettle costs under $50', 'number/digit'],
    ['stored dollars, written as cents', DOLLARS, `the kettle costs under 50${CENT}`, 'number/digit'],
    ['stored dollars, written as euros', DOLLARS, `the kettle costs under ${EURO}50`, 'number/digit'],
    ['stored dollars, written with the word', DOLLARS, 'the kettle costs under 50 dollars', 'shown'],
    ['stored dollars, written bare', DOLLARS, 'the kettle costs under 50', 'shown'],
    ['stored euros, written with the word', EUROS, 'the kettle costs under 50 euros', 'shown'],
    ['stored euros, written as dollars', EUROS, 'the kettle costs under $50', 'number/digit'],
    ['stored euros, written bare', EUROS, 'the kettle costs under 50', 'number/digit'],
    ['a stored unit the code does not know, written the same', WEIGHT, 'the kettle weighs under 5 kg', 'shown'],
    ['a stored unit the code does not know, written joined', WEIGHT, 'the kettle weighs under 5kg', 'shown'],
    ['a stored unit the code does not know, written bare', WEIGHT, 'the kettle weighs under 5', 'number/digit'],
    ['a stored unit the code does not know, written as another', WEIGHT, 'the kettle weighs under 5 lb', 'number/digit'],
    ['a stored "19-percent" with the hyphen that does not break, written 19% (LJ-2)', NO_BREAK_PERCENT, 'the kettle falls by 19%', 'shown'],
    ['a stored "19-percent" with the hyphen that does not break, written bare', NO_BREAK_PERCENT, 'the kettle falls by 19', 'number/digit'],
    ['a stored minus written with the hyphen that does not break, written "minus 5%"', NO_BREAK_MINUS, 'the kettle slows to below minus 5%', 'shown'],
    ['a stored minus written with the hyphen that does not break, written -5%', NO_BREAK_MINUS, 'the kettle slows to below -5%', 'shown'],
    ['a stored minus written with the hyphen that does not break, written 5%', NO_BREAK_MINUS, 'the kettle slows to below 5%', 'number/digit'],
  ])('nothing written against a figure is left unread: %s', (_name, stored, line, expected) => {
    expect(outcomeOf(clause(line, { stored }))).toBe(expected);
  });
  // WHAT IS WRITTEN AGAINST A NUMBER IS READ TO ITS END (the review of 28 Dec 2026, fourth round, LM-1 to LM-9), through
  // the check's own door: money after a size, a money sign or a money code standing apart, a unit with a slash, the
  // coin of the money named before it, money and sizes named by a longer word, the word minus with a hyphen, a day's
  // number with a size after it, a numeral that is no plain digit with a unit, and a number in words with one.
  const HALF_SIGN = sign(0xbd);
  const EUROS_AFTER_SIZE = { text: 'Zentrobe Sheds reports sales below 1.2 billion euros.', figure: '1.2 billion euros', day: null };
  const DOLLARS_WITH_SIZE = { text: 'Zentrobe Sheds reports sales below $1.2 billion.', figure: '$1.2 billion', day: null };
  const EURO_SIGN_APART = { text: `Zentrobe Sheds' price falls below ${EURO} 50.`, figure: `${EURO} 50`, day: null };
  const MONEY_CODE = { text: 'Zentrobe Sheds\' price falls below CHF 50.', figure: 'CHF 50', day: null };
  const SIZE_WITH_SLASH = { text: 'Zentrobe Sheds reports sales below $3 bn/year.', figure: '$3 bn/year', day: null };
  const WORD_WITH_PERCENT = { text: 'Zentrobe Sheds\' sales fall by two percent.', figure: 'two percent', day: null };
  const WORD_ALONE = { text: 'Zentrobe Sheds sells fewer than two sheds.', figure: 'two sheds', day: null };
  const US_CENTS = { text: 'Zentrobe Sheds\' price falls below 50 US cents.', figure: '50 US cents', day: null };
  const EURO_CENTS = { text: 'Zentrobe Sheds\' price falls below 50 euro cents.', figure: '50 euro cents', day: null };
  const YUAN = { text: 'Zentrobe Sheds\' price falls below 50 yuan.', figure: '50 yuan', day: null };
  const MINUS_FIVE = { text: 'Zentrobe Sheds\' growth falls below -5%.', figure: '-5%', day: null };
  const DAY_IN_WORDS = { text: 'Zentrobe Sheds has not opened its second yard by June 30.', figure: null, day: '2027-06-30' };
  const FRACTION = { text: `Zentrobe Sheds sells ${HALF_SIGN} of its sheds.`, figure: null, day: null };
  const TWO_OF_ONE_SIZE = { text: 'Zentrobe Sheds reports sales between 1.2 billion and 1.5 billion euros.', figure: '1.2 billion and 1.5 billion euros', day: null };
  it.each([
    ['stored euros after a size, written as dollars (LM-1)', EUROS_AFTER_SIZE, 'the kettle brings in below $1.2bn', 'number/digit'],
    ['stored euros after a size, written bare (LM-1)', EUROS_AFTER_SIZE, 'the kettle brings in below 1.2bn', 'number/digit'],
    ['stored euros after a size, written with the euro sign', EUROS_AFTER_SIZE, `the kettle brings in below ${EURO}1.2bn`, 'shown'],
    ['stored euros after a size, written the same way', EUROS_AFTER_SIZE, 'the kettle brings in below 1.2bn euros', 'shown'],
    ['stored dollars with a size, written as euros after it (LM-1)', DOLLARS_WITH_SIZE, 'the kettle brings in below 1.2bn euros', 'number/digit'],
    ['stored dollars with a size, written as dollars', DOLLARS_WITH_SIZE, 'the kettle brings in below $1.2bn', 'shown'],
    ['stored dollars, written with a euro sign and a space (LM-2)', DOLLARS, `the kettle costs under ${EURO} 50`, 'number/digit'],
    ['stored dollars, written with a euro sign after a space (LM-2)', DOLLARS, `the kettle costs under 50 ${EURO}`, 'number/digit'],
    ['stored dollars, written with a dollar sign and a space', DOLLARS, 'the kettle costs under $ 50', 'shown'],
    ['a stored euro sign and a space, written as dollars (LM-2)', EURO_SIGN_APART, 'the kettle costs under $50', 'number/digit'],
    ['a stored euro sign and a space, written joined', EURO_SIGN_APART, `the kettle costs under ${EURO}50`, 'shown'],
    ['a stored euro sign and a space, written with the word', EURO_SIGN_APART, 'the kettle costs under 50 euros', 'shown'],
    ['a stored money code, written as dollars (LM-3)', MONEY_CODE, 'the kettle costs under $50', 'number/digit'],
    ['a stored money code, written bare (LM-3)', MONEY_CODE, 'the kettle costs under 50', 'number/digit'],
    ['a stored money code, written as a money word the list holds', MONEY_CODE, 'the kettle costs under 50 francs', 'number/digit'],
    ['a stored size with a slash, written bare (LM-4)', SIZE_WITH_SLASH, 'the kettle brings in below $3', 'number/digit'],
    ['a stored size with a slash, written without the slash (LM-4)', SIZE_WITH_SLASH, 'the kettle brings in below $3bn', 'number/digit'],
    ['a bare 19, written with a percent and a slash (LM-4)', BARE, 'the kettle sells 19 percent/year fewer lanterns', 'number/digit'],
    // LM-5, the go's letter for the refusal: a number in words is asked for by its word alone. The row's rule asks for more (lines.test.js)
    ['a stored number in words with a percent, written bare: the same word, so it is shown (LM-5)', WORD_WITH_PERCENT, 'the kettle falls by two', 'shown'],
    ['a stored bare number in words, written with a percent: the same word, so it is shown (LM-5)', WORD_ALONE, 'the kettle sells two percent fewer lanterns', 'shown'],
    ['a stored fraction sign, written with a percent (LM-5)', FRACTION, `the kettle sells ${HALF_SIGN} percent of its lanterns`, 'number/digit'],
    ['a stored fraction sign, written the same way', FRACTION, `the kettle sells ${HALF_SIGN} of its lanterns`, 'shown'],
    ['stored "US cents", written as dollars (LM-6)', US_CENTS, 'the kettle costs under $50', 'number/digit'],
    ['stored "US cents", written as cents', US_CENTS, 'the kettle costs under 50 cents', 'shown'],
    ['stored "euro cents", written as euros (LM-6)', EURO_CENTS, `the kettle costs under ${EURO}50`, 'number/digit'],
    ['stored "euro cents", written the same way', EURO_CENTS, 'the kettle costs under 50 euro cents', 'shown'],
    ['stored yuan, written as dollars (LM-7)', YUAN, 'the kettle costs under $50', 'number/digit'],
    ['stored yuan, written the same way', YUAN, 'the kettle costs under 50 yuan', 'shown'],
    ['stored dollars, written as yuan (LM-7)', DOLLARS, 'the kettle costs under 50 yuan', 'number/digit'],
    ['a bare 19, written with a size in the plural (LM-7)', BARE, 'the kettle sells 19 millions of lanterns', 'number/digit'],
    ['a bare 19, written in bips (LM-7)', BARE, 'the kettle sells 19 bips fewer', 'number/digit'],
    ['a bare 19, written in grand (LM-7)', BARE, 'the kettle sells 19 grand of lanterns', 'number/digit'],
    ['a stored 5%, written "minus-5%" (LM-8)', PLUS, 'the kettle slows to below minus-5%', 'number/digit'],
    ['a stored 5%, written "negative-5%" (LM-8)', PLUS, 'the kettle slows to below negative-5%', 'number/digit'],
    ['a stored -5%, written "minus-5%"', MINUS_FIVE, 'the kettle slows to below minus-5%', 'shown'],
    ['a stored day, written with a size after its number (LM-9)', DAY_IN_WORDS, 'the kettle sold in June 30 m lanterns', 'number/digit'],
    ['a stored day, written as the day', DAY_IN_WORDS, 'the kettle is not lit by June 30', 'shown'],
    ['money after two stored figures of one size, the first written as dollars', TWO_OF_ONE_SIZE, 'the kettle brings in above $1.2 billion', 'number/digit'],
    ['money after two stored figures of one size, the first written with the euro sign', TWO_OF_ONE_SIZE, `the kettle brings in above ${EURO}1.2 billion`, 'shown'],
  ])('what is written against a number is read to its end: %s', (_name, stored, line, expected) => {
    expect(outcomeOf(clause(line, { stored }))).toBe(expected);
  });
  // THE READING GOES ON TO THE END OF WHAT IS WRITTEN AGAINST A NUMBER (the fifth review, LO-1 to LO-5, LP-1 to LP-3),
  // through the check's own door: a coin or a pound with whose it is, "pounds sterling", a unit or money after a plus
  // joined to the figure, a size after its money, a next word with another figure in it, a minus joined to money that
  // stands apart, and "hundred" after a figure.
  const POUND = sign(0xa3);
  const CANADIAN_CENTS = { text: 'Zentrobe Sheds\' price falls below 50 Canadian cents.', figure: '50 Canadian cents', day: null };
  const PLUS_PERCENT = { text: 'Zentrobe Sheds grows by 10+ percent.', figure: '10+ percent', day: null };
  const SIZE_PLUS_EUROS = { text: 'Zentrobe Sheds reports sales above 5bn+ euros.', figure: '5bn+ euros', day: null };
  const POUNDS_STERLING = { text: 'Zentrobe Sheds reports sales below 1.2 billion pounds sterling.', figure: '1.2 billion pounds sterling', day: null };
  const BRITISH_POUNDS = { text: 'Zentrobe Sheds\' price falls below 50 British pounds.', figure: '50 British pounds', day: null };
  const FIVE_HUNDRED = { text: 'Zentrobe Sheds sells fewer than 5 hundred sheds.', figure: '5 hundred sheds', day: null };
  const TWO_THIRDS = { text: 'Zentrobe Sheds\' sales fall by two-thirds.', figure: 'two-thirds', day: null };
  const EUR_BN = { text: 'Zentrobe Sheds reports sales below 1.2 EUR bn.', figure: '1.2 EUR bn', day: null };
  const USD_MILLION = { text: 'Zentrobe Sheds reports sales below 50 USD million.', figure: '50 USD million', day: null };
  const BN_FY = { text: 'Zentrobe Sheds reports sales below $3 bn/FY27.', figure: '$3 bn/FY27', day: null };
  it.each([
    ['stored Canadian cents, written as dollars (LO-1)', CANADIAN_CENTS, 'the kettle costs under $50', 'number/digit'],
    ['stored Canadian cents, written as cents with no word of whose (LO-1)', CANADIAN_CENTS, 'the kettle costs under 50 cents', 'number/digit'],
    ['stored Canadian cents, written the same way', CANADIAN_CENTS, 'the kettle costs under 50 Canadian cents', 'shown'],
    ['a stored "10+ percent", written "10+" (LO-2)', PLUS_PERCENT, 'the kettle sells 10+ lanterns', 'number/digit'],
    ['a stored "10+ percent", written "10+%"', PLUS_PERCENT, 'the kettle grows by 10+%', 'shown'],
    ['stored euros after "5bn+", written as dollars (LO-2)', SIZE_PLUS_EUROS, 'the kettle brings in above $5bn+ of sheds', 'number/digit'],
    ['stored euros after "5bn+", written the same way', SIZE_PLUS_EUROS, 'the kettle brings in above 5bn+ euros', 'shown'],
    ['stored pounds sterling, written as dollars (LO-3)', POUNDS_STERLING, 'the kettle brings in below $1.2bn', 'number/digit'],
    ['stored pounds sterling, written with the pound sign', POUNDS_STERLING, `the kettle brings in below ${POUND}1.2bn`, 'shown'],
    ['stored British pounds, written as dollars (LO-3)', BRITISH_POUNDS, 'the kettle costs under $50', 'number/digit'],
    ['stored British pounds, written the same way', BRITISH_POUNDS, 'the kettle costs under 50 British pounds', 'shown'],
    ['a stored "5 hundred", written "5" (LO-4)', FIVE_HUNDRED, 'the kettle sells fewer than 5 lanterns', 'number/digit'],
    ['a stored "5 hundred", written "5 hundred"', FIVE_HUNDRED, 'the kettle sells fewer than 5 hundred lanterns', 'shown'],
    // LO-5, the go's letter for the refusal: a number in words is asked for by its word alone. The row's rule asks for more (lines.test.js)
    ['a stored "two-thirds", written "two": the same word, so it is shown (LO-5)', TWO_THIRDS, 'the kettle falls by two', 'shown'],
    ['a stored "1.2 EUR bn", written without its size (LP-1)', EUR_BN, `the kettle brings in below ${EURO}1.2`, 'number/digit'],
    ['a stored "1.2 EUR bn", written with its size', EUR_BN, `the kettle brings in below ${EURO}1.2bn`, 'shown'],
    ['a stored "50 USD million", written "$50" (LP-1)', USD_MILLION, 'the kettle brings in below $50', 'number/digit'],
    ['a stored "50 USD million", written "$50 million"', USD_MILLION, 'the kettle brings in below $50 million', 'shown'],
    ['a stored "$3 bn/FY27", written "$3" (LP-2)', BN_FY, 'the kettle brings in below $3', 'number/digit'],
    ['a stored euro sign and a space, written with a minus joined to the sign (LP-3)', EURO_SIGN_APART, `the kettle costs under -${EURO} 50`, 'number/digit'],
    ['a stored euro sign and a space, written the same way', EURO_SIGN_APART, `the kettle costs under ${EURO} 50`, 'shown'],
  ])('the reading goes on to the end of what is written against a number: %s', (_name, stored, line, expected) => {
    expect(outcomeOf(clause(line, { stored }))).toBe(expected);
  });
  // NO WORD IN THE PLACE OF A UNIT OR OF MONEY IS DROPPED BECAUSE MORE IS WRITTEN AGAINST IT (the sixth review, LR-1 to
  // LR-5, LS-1 to LS-3), through the check's own door: a money word or a coin with a slash joined to it, a size or a
  // short unit after its money, a money sign and a slash before another figure, an abbreviation's point, a unit kept as
  // written after two figures, "per cent" with more against it, "Pounds" with a capital, and money after "in".
  const EUROS_A_YEAR = { text: 'Zentrobe Sheds sells below 1.2 billion euros/year.', figure: '1.2 billion euros/year', day: null };
  const US_CENTS_A_POUND = { text: 'Zentrobe Sheds\' price falls below 50 US cents/pound.', figure: '50 US cents/pound', day: null };
  const EUR_BN_A_YEAR = { text: 'Zentrobe Sheds sells below 1.2 EUR bn/year.', figure: '1.2 EUR bn/year', day: null };
  const EUR_MIO = { text: 'Zentrobe Sheds sells below 1.2 EUR mio.', figure: '1.2 EUR mio', day: null };
  const EURO_SLASH = { text: `Zentrobe Sheds' price rises above 50 ${EURO}/100 kg.`, figure: `50 ${EURO}/100 kg`, day: null };
  const BN_POINT_EUROS = { text: 'Zentrobe Sheds sells below 1.2 bn. euros.', figure: '1.2 bn. euros', day: null };
  const TEN_AND_TWELVE_MIO = { text: 'Zentrobe Sheds sells between 10 and 12 mio sheds.', figure: '10 and 12 mio', day: null };
  const PER_CENT_A_YEAR = { text: 'Zentrobe Sheds grows under 19 per cent/year.', figure: '19 per cent/year', day: null };
  const BRITISH_POUNDS_CAPITAL = { text: 'Zentrobe Sheds\' price falls below 50 British Pounds by then.', figure: '50 British Pounds', day: null };
  const IN_EUROS = { text: 'Zentrobe Sheds reports sales below 1.2 billion in euros.', figure: '1.2 billion in euros', day: null };
  const HONG_KONG = { text: 'Zentrobe Sheds\' price falls below Hong Kong $50.', figure: 'Hong Kong $50', day: null };
  const BARE_DOLLARS = { text: 'Zentrobe Sheds\' price falls below $50.', figure: '$50', day: null };
  const BARE_DOLLARS_THERE = { text: 'Zentrobe Sheds\' price in Hong Kong falls below $50.', figure: '$50', day: null };
  const CDN_AFTER = { text: 'Zentrobe Sheds sells below $5 billion CDN.', figure: '$5 billion CDN', day: null };
  const CAN_AFTER = { text: 'Zentrobe Sheds sells below $5 billion CAN.', figure: '$5 billion CAN', day: null };
  const EUROS_AND_A_BARE_FIELD = { text: 'Zentrobe Sheds sells below 7 billion euros.', figure: '7 billion', day: null };
  const CAN_THE_VERB = { text: 'Zentrobe Sheds\' shares at $50 can not hold.', figure: null, day: null };
  it.each([
    ['stored euros/year after a size, written as dollars (LR-1)', EUROS_A_YEAR, 'the kettle brings in less than $1.2 billion a year', 'number/digit'],
    ['stored euros/year after a size, written the same way', EUROS_A_YEAR, 'the kettle brings in less than 1.2 billion euros/year', 'shown'],
    ['stored US cents/pound, written as dollars (LR-1)', US_CENTS_A_POUND, 'the kettle costs under $50', 'number/digit'],
    ['a stored "1.2 EUR bn/year", written without its size (LR-2)', EUR_BN_A_YEAR, `the kettle brings in less than ${EURO}1.2 a year`, 'number/digit'],
    ['a stored "1.2 EUR mio", written without it (LR-2)', EUR_MIO, `the kettle brings in less than ${EURO}1.2`, 'number/digit'],
    ['a stored "1.2 EUR mio", written with it', EUR_MIO, `the kettle brings in less than ${EURO}1.2 mio`, 'shown'],
    ['a stored euro sign and slash before another figure, written as dollars (LR-3)', EURO_SLASH, 'the kettle costs above $50', 'number/digit'],
    ['a stored "1.2 bn. euros", written as dollars (LR-4)', BN_POINT_EUROS, 'the kettle brings in less than $1.2bn', 'number/digit'],
    ['a stored "1.2 bn. euros", written as euros', BN_POINT_EUROS, `the kettle brings in less than ${EURO}1.2bn`, 'shown'],
    ['a stored "between 10 and 12 mio", written "10" (LR-5)', TEN_AND_TWELVE_MIO, 'the kettle sells fewer than 10 lanterns', 'number/digit'],
    ['a stored "between 10 and 12 mio", written the same way', TEN_AND_TWELVE_MIO, 'the kettle sells between 10 and 12 mio lanterns', 'shown'],
    ['a stored "19 per cent/year", written "19" (LS-1)', PER_CENT_A_YEAR, 'the kettle slows by 19', 'number/digit'],
    ['stored "British Pounds", written as dollars (LS-2)', BRITISH_POUNDS_CAPITAL, 'the kettle costs under $50', 'number/digit'],
    ['stored "British Pounds", written as British pounds', BRITISH_POUNDS_CAPITAL, 'the kettle costs under 50 British pounds', 'shown'],
    ['a stored "1.2 billion in euros", written as dollars (LS-3)', IN_EUROS, 'the kettle brings in below $1.2bn', 'number/digit'],
    ['a stored "1.2 billion in euros", written as euros', IN_EUROS, `the kettle brings in below ${EURO}1.2bn`, 'shown'],
    // LR-6, a stated limit until the exam owner's ruling of 28 Dec 2026 (point 5): whose dollar it is, before its sign
    ['a stored "Hong Kong $50", written "$50" (LR-6)', HONG_KONG, 'the kettle costs under $50', 'number/digit'],
    ['a stored "Hong Kong $50", written with its words', HONG_KONG, 'the kettle costs under Hong Kong $50', 'shown'],
    ['a stored "Hong Kong $50", written without the number', HONG_KONG, 'the kettle costs less than before', 'shown'],
    ['a stored "$50", written as Hong Kong dollars: refused already as a name the stored line does not hold', BARE_DOLLARS, 'the kettle costs under Hong Kong $50', 'other_company/capital_word'],
    ['a stored "$50" in a line that names Hong Kong, written as Hong Kong dollars', BARE_DOLLARS_THERE, 'the kettle costs under Hong Kong $50', 'number/digit'],
    ['the same, written "$50"', BARE_DOLLARS_THERE, 'the kettle costs under $50', 'shown'],
    // the exam owner's answer of the evening of 28 Dec 2026: "CDN: YES, on the list, and CAN with it."
    ['a stored "$5 billion CDN", written "$5 billion" (MF-1)', CDN_AFTER, 'the kettle brings in less than $5 billion', 'number/digit'],
    ['a stored "$5 billion CAN", written "$5 billion"', CAN_AFTER, 'the kettle brings in less than $5 billion', 'number/digit'],
    ['a stored "$5 billion CAN", written without the number', CAN_AFTER, 'the kettle brings in less than before', 'shown'],
    ['the verb "can" after the amount: the bare dollar is the stored one', CAN_THE_VERB, 'the kettle costs $50', 'shown'],
    // the exam owner's answer of that evening to MF-3: where the test's own words give the amount another money, the
    // figure field's bare amount lets nothing through. An amount in US dollars, or one only the field holds: as before
    ['Hong Kong dollars in the text, a bare "$50" in the field, written "$50" (MF-3)', { ...HONG_KONG, figure: '$50' }, 'the kettle costs under $50', 'number/digit'],
    ['the same, written with its words', { ...HONG_KONG, figure: '$50' }, 'the kettle costs under Hong Kong $50', 'shown'],
    ['a euro sign in the text, the field bare, written as dollars (MF-3)', { text: `Zentrobe Sheds' price falls below ${EURO}50.`, figure: '50', day: null }, 'the kettle costs under $50', 'number/digit'],
    ['euros in words in the text, the field bare, written as dollars', EUROS_AND_A_BARE_FIELD, 'the kettle brings in less than $7 billion', 'number/digit'],
    ['the same, written with no money', EUROS_AND_A_BARE_FIELD, 'the kettle sells fewer than 7 billion lanterns', 'number/digit'],
    ['the same, written as euros', EUROS_AND_A_BARE_FIELD, `the kettle brings in less than ${EURO}7 billion`, 'shown'],
    ['the same, written without the number', EUROS_AND_A_BARE_FIELD, 'the kettle brings in less than before', 'shown'],
    ['a code joined to the figure in the text, the field bare, written as dollars (MG-1)', { text: 'Zentrobe Sheds sells below RMB7 billion.', figure: '7 billion', day: null }, 'the kettle brings in less than $7 billion', 'number/digit'],
    ['a mark before the number in the text, the field bare, written as dollars', { text: 'Zentrobe Sheds sells <7 billion euros.', figure: '7 billion', day: null }, 'the kettle brings in less than $7 billion', 'number/digit'],
    ['the US dollar\'s own code there: as before', { text: 'Zentrobe Sheds sells below USD7 billion.', figure: '7 billion', day: null }, 'the kettle brings in less than $7 billion', 'shown'],
    ['a stored "$5 billion CDN" with "$5 billion" in the field, written "$5 billion": both answers of that evening', { ...CDN_AFTER, figure: '$5 billion' }, 'the kettle brings in less than $5 billion', 'number/digit'],
    ['US dollars in the text, the field without the size, written as the field has it: as before', { text: 'Zentrobe Sheds sells below $7 billion.', figure: '$7', day: null }, 'the kettle costs under $7', 'shown'],
    ['no number in the text, the field alone holds it: as before', { text: 'Zentrobe Sheds sells fewer sheds.', figure: '7 billion', day: null }, 'the kettle brings in less than $7 billion', 'shown'],
  ])('no word in the place of a unit or of money is dropped: %s', (_name, stored, line, expected) => {
    expect(outcomeOf(clause(line, { stored }))).toBe(expected);
  });
  // WHAT IS READ AFTER A FIGURE, PLACE BY PLACE (the seventh review, LU-1 to LU-4, LV-1 to LV-4, LV-6), through the
  // check's own door: a coin or a rate after a size and its money, a second money, a point and a capital before money,
  // a first figure that could be a year in a range written out, money written once after two figures of a kept unit.
  const HALF_A_PERCENT_A_YEAR = { text: 'Zentrobe Sheds grows by less than half a percent/year.', figure: null, day: null };
  const EURO_CENTS_AFTER_A_SIZE = { text: 'Zentrobe Sheds sells below 1.2 billion euro cents.', figure: '1.2 billion euro cents', day: null };
  const EUROS_AND_A_RATE_APART = { text: 'Zentrobe Sheds sells below 1.2 billion euros /year.', figure: '1.2 billion euros /year', day: null };
  const EUROS_PER_ANNUM = { text: 'Zentrobe Sheds sells below 1.2 billion euros p.a.', figure: '1.2 billion euros p.a.', day: null };
  const EUR_THEN_MIO_IN_CAPITALS = { text: 'Zentrobe Sheds sells below 1.2 EUR MIO.', figure: '1.2 EUR MIO', day: null };
  const BN_POINT_FRANCS = { text: 'Zentrobe Sheds sells below 1.2 bn. CHF.', figure: '1.2 bn. CHF', day: null };
  const BN_POINT_FRANCS_IN_WORDS = { text: 'Zentrobe Sheds sells below 1.2 bn. Swiss francs.', figure: '1.2 bn. Swiss francs', day: null };
  const BN_POINT_EUR = { text: 'Zentrobe Sheds sells below 1.2 bn. EUR.', figure: '1.2 bn. EUR', day: null };
  const MIO_POINT_EURO_SIGN = { text: `Zentrobe Sheds sells below 5 mio. ${EURO}.`, figure: `5 mio. ${EURO}`, day: null };
  const BN_POINT_DOLLARS = { text: 'Zentrobe Sheds sells below 1.2 bn. USD.', figure: '1.2 bn. USD', day: null };
  const TWO_SENTENCES = { text: 'Zentrobe Sheds sells below $1.2bn. The yen fell.', figure: null, day: null };
  const TWO_SENTENCES_AND_THE_FIELD = { ...TWO_SENTENCES, figure: '$1.2bn' };
  const YEAR_LIKE_MIO = { text: 'Zentrobe Sheds sells between 2000 and 2500 mio sheds.', figure: 'between 2000 and 2500 mio', day: null };
  const YEAR_LIKE_EUROS = { text: 'Zentrobe Sheds sells between 2000 and 2500 euros.', figure: 'between 2000 and 2500 euros', day: null };
  const YEAR_LIKE_NO_RANGE_WORD = { text: 'Zentrobe Sheds sells 2000 to 2500 mio sheds.', figure: null, day: null };
  const TWO_MIO_EUROS = { text: 'Zentrobe Sheds sells between 1.2 mio and 1.5 mio euros.', figure: '1.2 mio and 1.5 mio euros', day: null };
  const TWO_BILLION_EUROS_A_YEAR = { text: 'Zentrobe Sheds sells between 1 billion and 1.5 billion euros/year.', figure: '1 billion and 1.5 billion euros/year', day: null };
  const BILLION_CENTS = { text: 'Zentrobe Sheds sells below 1.2 billion cents.', figure: '1.2 billion cents', day: null };
  const MILLION_KG = { text: 'Zentrobe Sheds ships below 5 million kg.', figure: '5 million kg', day: null };
  const PERCENT_PER_ANNUM = { text: 'Zentrobe Sheds grows below 5% p.a.', figure: '5% p.a.', day: null };
  it.each([
    // the refusal asks for a number in words by its word alone, to the go's letter. What the row's rule reads against
    // it (LU-1) is no part of this door: lines.test.js and numbers.test.js hold that (LY-8)
    ['a stored "half a percent/year", written "half": the refusal asks for the word alone', HALF_A_PERCENT_A_YEAR, 'the kettle grows by less than half', 'shown'],
    ['stored euro cents after a size, written as euros (LU-2)', EURO_CENTS_AFTER_A_SIZE, `the kettle brings in less than ${EURO}1.2bn`, 'number/digit'],
    ['stored euro cents after a size, written the same way', EURO_CENTS_AFTER_A_SIZE, 'the kettle brings in less than 1.2 billion euro cents', 'shown'],
    ['a stored "1.2 billion euros /year", written without the rate (LU-2)', EUROS_AND_A_RATE_APART, `the kettle brings in less than ${EURO}1.2bn`, 'number/digit'],
    ['a stored "1.2 billion euros p.a.", written without the rate (LV-6)', EUROS_PER_ANNUM, `the kettle brings in less than ${EURO}1.2bn`, 'number/digit'],
    ['a stored "1.2 EUR MIO", written as euros (LU-3)', EUR_THEN_MIO_IN_CAPITALS, `the kettle brings in less than ${EURO}1.2`, 'number/digit'],
    ['a stored "1.2 bn. CHF", written as dollars (LU-4)', BN_POINT_FRANCS, 'the kettle brings in less than $1.2bn', 'number/digit'],
    // the money after such a point is kept WITH ITS POINT: a line that writes it plainly does not answer it. In euros,
    // which a line can write and the code names one way, so this row turns red when the point is dropped (LY-7)
    ['a stored "1.2 bn. EUR", written as euros: the point makes it unsure, so it is not answered either', BN_POINT_EUR, `the kettle brings in less than ${EURO}1.2bn`, 'number/digit'],
    ['a stored "1.2 bn. EUR", written as dollars', BN_POINT_EUR, 'the kettle brings in less than $1.2bn', 'number/digit'],
    ['a stored "1.2 bn. Swiss francs", written as dollars (LU-4)', BN_POINT_FRANCS_IN_WORDS, 'the kettle brings in less than $1.2bn', 'number/digit'],
    ['a stored euro sign after "mio." and a point, written as dollars (LV-3)', MIO_POINT_EURO_SIGN, 'the kettle brings in less than $5 mio', 'number/digit'],
    ['a stored "1.2 bn. USD": the dollar adds nothing, a bare size answers it', BN_POINT_DOLLARS, 'the kettle brings in less than $1.2bn', 'shown'],
    ['two sentences, the second begins with money: unsure, so today\'s words stay (the cost)', TWO_SENTENCES, 'the kettle brings in less than $1.2bn', 'number/digit'],
    ['the same with the figure in the test\'s own field: the field answers', TWO_SENTENCES_AND_THE_FIELD, 'the kettle brings in less than $1.2bn', 'shown'],
    ['a stored "between 2000 and 2500 mio", written "2000" (LV-1)', YEAR_LIKE_MIO, 'the kettle sells fewer than 2000 lanterns', 'number/digit'],
    ['a stored "between 2000 and 2500 mio", written the same way', YEAR_LIKE_MIO, 'the kettle sells between 2000 and 2500 mio lanterns', 'shown'],
    ['a stored "between 2000 and 2500 euros", written as dollars (LV-1)', YEAR_LIKE_EUROS, 'the kettle costs below $2000', 'number/digit'],
    ['a stored "between 2000 and 2500 euros", the first written as dollars', YEAR_LIKE_EUROS, 'the kettle costs between $2000 and 2500 euros', 'number/digit'],
    ['a stored "between 2000 and 2500 euros", written the same way', YEAR_LIKE_EUROS, 'the kettle costs between 2000 and 2500 euros', 'shown'],
    ['a stored "1.2 mio and 1.5 mio euros", the first written as dollars (LV-2)', TWO_MIO_EUROS, 'the kettle sells fewer than $1.2 mio lanterns', 'number/digit'],
    ['a stored "1.2 mio and 1.5 mio euros", written the same way', TWO_MIO_EUROS, 'the kettle sells between 1.2 mio and 1.5 mio euros', 'shown'],
    ['a stored "1 billion and 1.5 billion euros/year", the first written as dollars (LV-2)', TWO_BILLION_EUROS_A_YEAR, 'the kettle sells fewer than $1 billion', 'number/digit'],
    ['a stored "1 billion and 1.5 billion euros/year", the first as dollars and the second kept', TWO_BILLION_EUROS_A_YEAR, 'the kettle sells between $1 billion and 1.5 billion euros/year', 'number/digit'],
    ['a stored "1 billion and 1.5 billion euros/year", written the same way', TWO_BILLION_EUROS_A_YEAR, 'the kettle sells between 1 billion and 1.5 billion euros/year', 'shown'],
    ['a stored euro sign and slash before another figure, both figures written, the first as dollars (LV-4)', EURO_SLASH, `the kettle costs above $50 and ${EURO}/100 kg`, 'number/digit'],
    ['a stored "between 10 and 12 mio", both written, the first apart from its unit (LV-4)', TEN_AND_TWELVE_MIO, 'the kettle sells 10 lanterns and, apart, 12 mio', 'number/digit'],
    ['stored "1.2 billion cents", written as dollars', BILLION_CENTS, 'the kettle brings in less than $1.2 billion', 'number/digit'],
    // WHAT IS NOT READ, on purpose: stated limits
    ['a stored "5 million kg", written "5 million": shown (a stated limit: a short word after a size is not read)', MILLION_KG, 'the kettle ships less than 5 million', 'shown'],
    ['a stored "5% p.a.", written "5%": shown (a stated limit: nothing is read after a share)', PERCENT_PER_ANNUM, 'the kettle grows less than 5%', 'shown'],
    ['a stored "2000 to 2500 mio" with no "from" before it, written "2000": shown (a stated limit: the first is read as a year)', YEAR_LIKE_NO_RANGE_WORD, 'the kettle sells fewer than 2000 lanterns', 'shown'],
  ])('what is read after a figure, place by place: %s', (_name, stored, line, expected) => {
    expect(outcomeOf(clause(line, { stored }))).toBe(expected);
  });
  // THE EIGHTH REVIEW (LX-1 to LX-5, LY-1, LY-3 to LY-6), through the check's own door: lines wrongly passed are
  // refused, and good lines wrongly refused are shown.
  const TWO_SIZES_EUROS = { text: 'Zentrobe Sheds sells between 800 million and 1.2 billion euros.', figure: null, day: null };
  const TWO_MIO_ONE_CAPITAL = { text: 'Zentrobe Sheds sells between 1.2 Mio and 1.5 Mio Euro.', figure: null, day: null };
  const OF_A_PERCENT = { text: 'Zentrobe Sheds grows by less than 0.5 of a percent.', figure: null, day: null };
  const ABOUT_AFTER_BETWEEN = { text: 'Zentrobe Sheds sells between about 2000 and 2500 euros.', figure: null, day: null };
  const SIZE_BEFORE_KEPT_MONEY = { text: `Zentrobe Sheds sells between ${EURO}1.2 and 1.5 billion euros/year.`, figure: null, day: null };
  const FIFTY_DOLLARS = { text: 'Zentrobe Sheds\' price falls below $50.', figure: null, day: null };
  const TWO_DOLLAR_SIZES = { text: 'Zentrobe Sheds sells between $1.2 and $1.5 billion.', figure: null, day: null };
  const YEAR_LIKE_EUROS_ALONE = { text: 'Zentrobe Sheds sells between 2000 and 2500 euros.', figure: null, day: null };
  const UNSURE_AND_THE_FIELD = { text: 'Zentrobe Sheds sells between 2000 and 2050 euros.', figure: '2000 euros', day: null };
  const CENTS_AND_THREE_CAPITALS = { text: 'Zentrobe Sheds earns under 50 cents EPS.', figure: null, day: null };
  const PERCENT_AND_BARE_FIELD = { text: 'Zentrobe Sheds reports growth under 19%.', figure: '19', day: null };
  it.each([
    ['a stored "between 800 million and 1.2 billion euros", the first written as dollars (LX-1)', TWO_SIZES_EUROS, 'the kettle sells fewer than $800 million lanterns', 'number/digit'],
    ['the same, the first written as euros', TWO_SIZES_EUROS, `the kettle sells fewer than ${EURO}800 million lanterns`, 'shown'],
    ['a stored "1.2 Mio and 1.5 Mio Euro", the first written as dollars (LX-2)', TWO_MIO_ONE_CAPITAL, 'the kettle sells fewer than $1.2 mio lanterns', 'number/digit'],
    ['the same, the first written as euros', TWO_MIO_ONE_CAPITAL, 'the kettle sells fewer than 1.2 mio euro', 'shown'],
    ['a stored "0.5 of a percent", written "0.5" (LX-3)', OF_A_PERCENT, 'the kettle grows by less than 0.5', 'number/digit'],
    ['the same, written "0.5%"', OF_A_PERCENT, 'the kettle grows by less than 0.5%', 'shown'],
    ['a stored "between about 2000 and 2500 euros", written as dollars (LX-4)', ABOUT_AFTER_BETWEEN, 'the kettle costs below $2000', 'number/digit'],
    ['the same, written as euros', ABOUT_AFTER_BETWEEN, `the kettle costs below ${EURO}2000`, 'shown'],
    ['stored euros and "1.5 billion euros/year", the first written without the size (LX-5)', SIZE_BEFORE_KEPT_MONEY, `the kettle brings in more than ${EURO}1.2`, 'number/digit'],
    ['a stored "$50", a contraction after it (LY-1)', FIFTY_DOLLARS, 'the kettle at $50 doesn\'t sell', 'shown'],
    ['a stored "$1.2 and $1.5 billion", the size written twice (LY-3)', TWO_DOLLAR_SIZES, 'the kettle brings in $1.2 billion to $1.5 billion', 'shown'],
    ['the same, the first written without the size', TWO_DOLLAR_SIZES, 'the kettle brings in more than $1.2', 'number/digit'],
    ['a stored "between 2000 and 2500 euros", the money written on each (LY-4)', YEAR_LIKE_EUROS_ALONE, `the kettle costs between ${EURO}2000 and ${EURO}2500`, 'shown'],
    ['a number the text is unsure of and the field says again: the field\'s reading is allowed (LY-5)', UNSURE_AND_THE_FIELD, 'the kettle costs under 2000 euros', 'shown'],
    ['a stored "50 cents EPS", written "50 cents a share" (LY-6)', CENTS_AND_THREE_CAPITALS, 'the kettle earns less than 50 cents a share', 'shown'],
    ['a percent in the text and the bare figure in the field, written bare: the field holds it (the go: text, figure or day)', PERCENT_AND_BARE_FIELD, 'the kettle grows under 19', 'shown'],
    ['the same, written with a unit neither holds', PERCENT_AND_BARE_FIELD, 'the kettle grows under 19 pp', 'number/digit'],
  ])('lines wrongly passed and good lines wrongly refused, both closed: %s', (_name, stored, line, expected) => {
    expect(outcomeOf(clause(line, { stored }))).toBe(expected);
  });
  // the ninth review, at the door: what the eighth round's fixes lost, and their near kin
  const TO_MORE_THAN = { text: 'Zentrobe Sheds grows from 800 million to more than 1.2 billion euros.', figure: null, day: null };
  const CODE_BEFORE_EACH = { text: 'Zentrobe Sheds sells between EUR 1.2 and EUR 1.5 billion.', figure: null, day: null };
  const WHOSE_AFTER_A_SIZE = { text: 'Zentrobe Sheds sells above 5 billion Abu Dhabi dirhams.', figure: null, day: null };
  const DOLLARS_AND_THREE_CAPITALS = { text: 'Zentrobe Sheds sells below $1.2 billion ARR.', figure: null, day: null };
  const MILLIONS_OF_A_CODE = { text: 'Zentrobe Sheds sells below 450 CHF\'m.', figure: null, day: null };
  // the tenth review (MD-1, MD-3, MD-4)
  const EUROS_AND_THREE_CAPITALS = { text: `Zentrobe Sheds sells below ${EURO}50 million FCF.`, figure: null, day: null };
  const WHICH_DOLLAR = { text: 'Zentrobe Sheds sells below $5 billion HKD.', figure: null, day: null };
  const WHICH_DOLLAR_IN_WORDS = { text: 'Zentrobe Sheds sells below 5 billion dollars HKD.', figure: null, day: null };
  const A_CONTRACTION_IN_CAPITALS = { text: 'Zentrobe Sheds keeps 50 OK\'d sheds.', figure: null, day: null };
  const A_YEAR_AND_AN_AMOUNT = { text: 'Zentrobe Sheds grows from 2025 to more than 5 billion euros.', figure: null, day: null };
  // the eleventh review (ME-1, ME-2, ME-3): how far the reading after the dollar reaches
  const WHICH_DOLLAR_BEHIND_IN = { text: 'Zentrobe Sheds sells below $5 billion in HKD.', figure: null, day: null };
  const A_MEASURE_BEHIND_OF = { text: 'Zentrobe Sheds sells below $1.2 billion of ARR.', figure: null, day: null };
  const A_MONTH_BETWEEN = { text: 'Zentrobe Sheds sells above $5 billion in December ARR.', figure: null, day: null };
  const CAPITALS_PAST_A_POINT = { text: 'Zentrobe Sheds sells below $5 billion. CEO stays.', figure: null, day: null };
  const EUROS_IN_THE_FIELD = { text: 'Zentrobe Sheds\' sales stay below 1.2 billion.', figure: `${EURO}1.2 billion`, day: null };
  it.each([
    ['a stored "from 800 million to more than 1.2 billion euros", the first written as dollars (MA-1)', TO_MORE_THAN, 'the kettle sells fewer than $800 million lanterns', 'number/digit'],
    ['the same, the first written as euros', TO_MORE_THAN, `the kettle sells fewer than ${EURO}800 million lanterns`, 'shown'],
    ['a stored "between EUR 1.2 and EUR 1.5 billion", the first written without the size (MA-2)', CODE_BEFORE_EACH, `the kettle brings in less than ${EURO}1.2`, 'number/digit'],
    ['the same, written with the size', CODE_BEFORE_EACH, `the kettle brings in less than ${EURO}1.2 billion`, 'shown'],
    ['a stored "5 billion Abu Dhabi dirhams", written as dollars (MB-1)', WHOSE_AFTER_A_SIZE, 'the kettle brings in more than $5 billion', 'number/digit'],
    ['a stored "$1.2 billion ARR", written without the letters: they are no money code (the exam owner\'s ruling, point 1)', DOLLARS_AND_THREE_CAPITALS, 'the kettle brings in less than $1.2 billion', 'shown'],
    ['the same, written with the letters: the stored line holds them, and the word list refuses them', DOLLARS_AND_THREE_CAPITALS, 'the kettle brings in less than $1.2 billion ARR', 'trade_word/list'],
    ['the same, another number', DOLLARS_AND_THREE_CAPITALS, 'the kettle brings in less than $1.3 billion', 'number/digit'],
    ['a stored euro sign and "50 million FCF", written without the letters (MB-3)', EUROS_AND_THREE_CAPITALS, `the kettle brings in less than ${EURO}50 million`, 'shown'],
    ['a stored "$5 billion HKD", written "$5 billion": three capitals after the dollar may say which dollar (MD-1)', WHICH_DOLLAR, 'the kettle brings in less than $5 billion', 'number/digit'],
    ['the same, written with the capitals: the stored line holds them, so the line may say which dollar (rule c of version 2; MD-1)', WHICH_DOLLAR, 'the kettle brings in less than $5 billion HKD', 'shown'],
    ['the same, another dollar\'s letters', WHICH_DOLLAR, 'the kettle brings in less than $5 billion CAD', 'abbreviation/capitals'],
    ['a stored "5 billion dollars HKD", written "$5 billion" (MD-1)', WHICH_DOLLAR_IN_WORDS, 'the kettle brings in less than $5 billion', 'number/digit'],
    ['a stored "$5 billion in HKD", written "$5 billion": which dollar, behind "in" (ME-1)', WHICH_DOLLAR_BEHIND_IN, 'the kettle brings in less than $5 billion', 'number/digit'],
    ['a stored "$1.2 billion of ARR", written "$1.2 billion": the closed list tells it from the row above (the ruling, point 1)', A_MEASURE_BEHIND_OF, 'the kettle brings in less than $1.2 billion', 'shown'],
    ['the same stored test, a line with no number: shown (ME-1)', A_MEASURE_BEHIND_OF, 'the kettle brings in less than before', 'shown'],
    ['a stored "$5 billion in December ARR", the month written: it is a month of the text (the ruling, point 1)', A_MONTH_BETWEEN, 'the kettle boils less in December', 'shown'],
    ['a stored "$5 billion. CEO stays.", written "$5 billion" (the ruling, point 1)', CAPITALS_PAST_A_POINT, 'the kettle brings in less than $5 billion', 'shown'],
    ['a stored "50 OK\'d sheds", written "50": a contraction in capitals says nothing (MD-4)', A_CONTRACTION_IN_CAPITALS, 'the kettle keeps 50 lanterns', 'shown'],
    ['a stored year and "to more than" an amount, the year written alone: a stated limit (MD-3)', A_YEAR_AND_AN_AMOUNT, 'the kettle sells more than 5 billion euros of lanterns after 2025', 'number/digit'],
    ['a stored "450 CHF\'m", written "$450" (MB-4)', MILLIONS_OF_A_CODE, 'the kettle brings in less than $450', 'number/digit'],
    ['the text bare and euros in the field: the refusal allows either reading, as before (the go: text, figure or day)', EUROS_IN_THE_FIELD, 'the kettle brings in under $1.2bn', 'shown'],
    ['the same, written as the field has it', EUROS_IN_THE_FIELD, `the kettle brings in under ${EURO}1.2bn`, 'shown'],
  ])('the ninth review, at the door: %s', (_name, stored, line, expected) => {
    expect(outcomeOf(clause(line, { stored }))).toBe(expected);
  });
  // the twelfth review (MF-4, MF-5): three capitals of the money-code list before a dollar sign are read as the money. Since
  // version 2 a plain line may write the three capitals the stored line holds (rule c), so the amount can be kept
  const A_CODE_BEFORE_THE_SIGN = { text: 'Zentrobe Sheds sells below CAD $50 million.', figure: null, day: null };
  it.each([
    ['the bare dollar', 'the kettle brings in less than $50 million', 'number/digit'],
    ['the code as it is written', 'the kettle brings in less than CAD $50 million', 'shown'],
    ['another code', 'the kettle brings in less than USD $50 million', 'abbreviation/capitals'],
    ['the dollar\'s name in words', 'the kettle brings in less than 50 million Canadian dollars', 'other_company/capital_word'],
    ['the letter joined to the sign', 'the kettle brings in less than C$50 million', 'other_company/capital_word'],
    ['no amount at all', 'the kettle brings in less than before', 'shown'],
  ])('against a stored amount with a money code before its sign, only the line that writes the same code keeps the amount (MF-4, and rule c of version 2): %s', (_name, line, expected) => {
    expect(outcomeOf(clause(line, { stored: A_CODE_BEFORE_THE_SIGN }))).toBe(expected);
  });
  it('a stated limit: the company\'s own ticker is no name of it, so one that is a money code too says whose dollar it is, right before the sign (MF-5)', () => {
    const priced = (ticker) => ({ company: companyOf({ symbol: ticker, name: 'Zentrobe Sheds, Inc.' }), stored: { text: `Zentrobe Sheds falls below ${ticker} $100.`, figure: null, day: null } });
    expect(outcomeOf(clause('the kettle costs under $100', priced('ZAR')))).toBe('number/digit');
    expect(outcomeOf(clause('the kettle costs under $100', priced('ZQX')))).toBe('shown');
    // a company whose name is its ticker is taken out by its name, as before
    const named = { company: companyOf({ symbol: 'ZAR', name: 'ZAR Inc.' }), stored: { text: 'It falls below ZAR $100.', figure: null, day: null } };
    expect(outcomeOf(clause('the kettle costs under $100', named))).toBe('shown');
  });
  it('the question reads a point and a capital before money, and a year-like first figure, the same way (the seventh review)', () => {
    const francs = { text: 'Will Zentrobe Sheds keep sales above 1.2 bn. CHF?' };
    expect(outcomeOf(asked('Does the kettle keep bringing in more than $1.2bn?', { stored: francs }))).toBe('number/digit');
    const range = { text: 'Will Zentrobe Sheds keep its price between 2000 and 2500 euros?' };
    expect(outcomeOf(asked('Does the kettle still cost more than $2000?', { stored: range }))).toBe('number/digit');
    expect(outcomeOf(asked('Does the kettle still cost between 2000 and 2500 euros?', { stored: range }))).toBe('shown');
  });
  it('the question reads money after a size and a money code the same way, from the stored question (LM-1, LM-3)', () => {
    const euros = { text: 'Will Zentrobe Sheds keep sales above 1.2 billion euros?' };
    expect(outcomeOf(asked('Does the kettle keep bringing in more than $1.2bn?', { stored: euros }))).toBe('number/digit');
    expect(outcomeOf(asked(`Does the kettle keep bringing in more than ${EURO}1.2bn?`, { stored: euros }))).toBe('shown');
    expect(outcomeOf(asked('Does the kettle still cost more than $50?', { stored: { text: 'Will Zentrobe Sheds keep its price above CHF 50?' } }))).toBe('number/digit');
  });
  // every hyphen and dash a plain clause may hold is read alike; the two it may not hold are stopped by the shape rule
  it.each([
    ['the hyphen U+2010', sign(0x2010), 'number/digit'],
    ['the hyphen that does not break, U+2011', sign(0x2011), 'number/digit'],
    ['the figure dash, U+2012', sign(0x2012), 'shape/mark'],
    ['the en dash', sign(0x2013), 'number/digit'],
    ['the em dash', sign(0x2014), 'number/digit'],
    ['the minus sign', sign(0x2212), 'shape/mark'],
  ])('a unit after %s where the stored figure has none, and a minus written with it where the stored figure has none (LJ-2)', (_name, dash, expected) => {
    expect(outcomeOf(clause(`the kettle sells 19${dash}percent fewer lanterns`, { stored: BARE }))).toBe(expected);
    expect(outcomeOf(clause(`the kettle slows to below ${dash}5%`, { stored: PLUS }))).toBe(expected);
  });
  it('the question reads all of it the same way, from the stored question', () => {
    const points = { text: 'Will Zentrobe Sheds keep its share from falling by more than 2 pp?' };
    expect(outcomeOf(asked('Does the kettle keep its share from falling by more than 2 percentage points?', { stored: points }))).toBe('shown');
    expect(outcomeOf(asked('Does the kettle keep its share from falling by more than 2?', { stored: points }))).toBe('number/digit');
    const euros = { text: `Will Zentrobe Sheds keep its price above ${EURO}50?` };
    expect(outcomeOf(asked('Does the kettle stay above 50 euros?', { stored: euros }))).toBe('shown');
    expect(outcomeOf(asked('Does the kettle stay above $50?', { stored: euros }))).toBe('number/digit');
    const pointFirst = { text: 'Will Zentrobe Sheds keep growth above .5%?' };
    expect(outcomeOf(asked('Does the kettle keep growing by more than 0.5%?', { stored: pointFirst }))).toBe('shown');
    expect(outcomeOf(asked('Does the kettle keep growing by more than 5%?', { stored: pointFirst }))).toBe('number/digit');
  });  it('letters joined to a stored figure are not taken off it: a stored "q3" lends no 3, a stored "30th" no 30', () => {
    const quarter = { text: 'Zentrobe Sheds reports fewer sheds sold in its q3 than before.', figure: null, day: null };
    expect(outcomeOf(clause('the kettle sells 3 lanterns fewer', { stored: quarter }))).toBe('number/digit');
    expect(outcomeOf(clause('the q3 kettle boils more slowly', { stored: quarter }))).toBe('shown');
    const ordinal = { text: 'Zentrobe Sheds closes its 30th yard.', figure: null, day: null };
    expect(outcomeOf(clause('the kettle maker shuts 30 huts', { stored: ordinal }))).toBe('number/digit');
    expect(outcomeOf(clause('the kettle maker shuts its 30th hut', { stored: ordinal }))).toBe('shown');
  });
  it('a day of the week with a plural s is a day of the week', () => {
    expect(outcomeOf(clause('the kettle boils less on fridays', { stored: NEWS_TEST }))).toBe('number/weekday');
  });
  it('the question reads its figures the same way, from the stored question', () => {
    const stored = { text: 'Will Zentrobe Sheds keep growing by more than 19% a year?' };
    expect(outcomeOf(asked('Does the kettle still grow by more than 19 percent a year?', { stored }))).toBe('shown');
    expect(outcomeOf(asked('Does the kettle still grow by more than 19 a year?', { stored }))).toBe('number/digit');
    expect(outcomeOf(asked('Does the kettle still grow by more than -19% a year?', { stored }))).toBe('number/digit');
  });
});

describe('trade_word', () => {
  it.each([
    ['a word of the go\'s seed', 'the kettle loses momentum'],
    ['a word from the shaping side', 'the kettle brings in less revenue'],
    ['a general accounting word', 'the kettle has less goodwill'],
    ['a phrase', 'the kettle boils more slowly year over year'],
    ['a form of a listed word', 'the kettle gets downgrades'],
  ])('refused, from the closed list: %s', (_name, line) => {
    expect(outcomeOf(clause(line))).toBe('trade_word/list');
    expect(outcomeOf(asked(`Does it hold that ${line}?`))).toBe('trade_word/list');
  });
  it('a listed word with a capital meets an earlier rule, but not as the question\'s first word', () => {
    expect(outcomeOf(clause('the kettle loses Momentum'))).toBe('other_company/capital_word');
    expect(outcomeOf(clause('the kettle loses MOMENTUM'))).toBe('abbreviation/capitals');
    expect(outcomeOf(asked('Momentum of the lantern still holds?'))).toBe('trade_word/list');
  });
  it.each([
    ['advice', 'players should buy the kettle'],
    ['a promise', 'the kettle is guaranteed to boil'],
    ['odds', 'the kettle is a sure thing'],
  ])('refused, by the form\'s own honesty rules: %s', (_name, line) => {
    expect(outcomeOf(clause(line))).toBe('trade_word/honesty');
    expect(outcomeOf(asked(`Does it hold that ${line}?`))).toBe('trade_word/honesty');
  });
});

describe('THE COMPANY\'S OWN NAME PASSES EVERY RULE, whatever marks it holds', () => {
  it.each([
    ['an end mark and brackets', { symbol: 'ZAPL', name: 'Zap! Lanterns (Holdings) Ltd.' }, 'Zap! Lanterns (Holdings)'],
    ['an apostrophe and an ampersand', { symbol: 'OKSN', name: 'O\'Kettle & Sons' }, 'O\'Kettle & Sons'],
    ['a point inside', { symbol: 'KTLC', name: 'Kettle.com, Inc.' }, 'Kettle.com'],
    ['a number in words and a listed word', { symbol: 'TWLV', name: 'Twelve Momentum Kettles Co.' }, 'Twelve Momentum Kettles'],
    ['a figure', { symbol: 'KTLN', name: '9 Kettles Corp' }, '9 Kettles'],
    ['capitals', { symbol: 'KTLU', name: 'KTL Lanterns Inc.' }, 'KTL Lanterns'],
    ['a word the player rule reads', { symbol: 'KTLW', name: 'We Kettle Co.' }, 'We Kettle'],
    ['a colon', { symbol: 'KTLX', name: 'Kettle: Lantern Works' }, 'Kettle: Lantern Works'],
    ['a word the honesty rules read', { symbol: 'KTLG', name: 'Kettle Guarantee Works, Inc.' }, 'Kettle Guarantee Works'],
    ['a day of the week', { symbol: 'KTLF', name: 'Friday Kettle Co.' }, 'Friday Kettle'],
    ['a numeral that is no plain digit', { symbol: 'KTLH', name: 'Kettle \u00BD Works' }, 'Kettle \u00BD Works'],
  ])('%s', (_name, choice, short) => {
    const company = companyOf(choice);
    expect(company.short).toBe(short);
    const stored = { text: `${short} stops selling kettles to builders.`, figure: null, day: null };
    const storedQuestion = { text: `Does ${short} still sell kettles to builders?` };
    const line = `${short} sells fewer kettles than before`;
    const question = `Does ${short} still sell kettles as before?`;
    expect(clause(line, { company, stored })).toEqual({ written: line, trimmed: null, refused: null, shown: line });
    expect(asked(question, { company, stored: storedQuestion })).toEqual({ written: question, trimmed: null, refused: null, shown: question });
    // the whole name, with its legal form, passes too
    expect(outcomeOf(clause(`${company.whole} sells fewer kettles`, { company, stored }))).toBe('shown');
  });
  it('the same marks outside the name are still refused', () => {
    const company = companyOf({ symbol: 'ZAPL', name: 'Zap! Lanterns (Holdings) Ltd.' });
    const stored = { text: 'Zap! Lanterns (Holdings) stops selling kettles to builders.', figure: null, day: null };
    expect(outcomeOf(clause('Zap! Lanterns (Holdings) sells (fewer) kettles', { company, stored }))).toBe('shape/bracket');
    expect(outcomeOf(clause('Zap! Lanterns (Holdings) sells fewer kettles!', { company, stored }))).toBe('shape/end_mark');
  });
  it('the name\'s own words pass the rules that read one word, in any case; another word in capitals does not', () => {
    expect(outcomeOf(clause('ZENTROBE SHEDS sells fewer kettles'))).toBe('shown');
    expect(outcomeOf(clause('ZENTROBE KETTLES sells fewer kettles'))).toBe('abbreviation/capitals');
  });
  it('a part of the name is not the name: a listed word or a number in it is refused when it stands alone', () => {
    const company = companyOf({ symbol: 'TWLV', name: 'Twelve Momentum Kettles Co.' });
    const stored = { text: 'The company stops selling kettles to builders.', figure: null, day: null };
    expect(outcomeOf(clause('the kettle maker loses momentum', { company, stored }))).toBe('trade_word/list');
    expect(outcomeOf(clause('the kettle maker sells twelve kettles', { company, stored }))).toBe('number/written_out');
  });
  it('the name at the end of the line, closing its own bracket, is not taken for the answer\'s end', () => {
    const company = companyOf({ symbol: 'ZAPL', name: 'Zap! Lanterns (Holdings) Ltd.' });
    const stored = { text: 'Zap! Lanterns (Holdings) stops selling kettles to builders.', figure: null, day: null };
    const line = 'fewer kettles are sold by Zap! Lanterns (Holdings)';
    expect(clause(line, { company, stored })).toEqual({ written: line, trimmed: null, refused: null, shown: line });
  });
});

describe('THE ORDER: a line that breaks several rules takes the first', () => {
  const pad = ' xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx';
  const BASE = 'the kettle boils';
  // one fragment that breaks one rule each, in the order of the rules
  const BREAKS = [
    ['shape/semicolon', ';'],
    ['too_long/over_120', pad],
    ['speaks_of_player/first_person', ' for us'],
    ['abbreviation/capitals', ' and the CEO'],
    ['other_company/capital_word', ' in Harrowgate'],
    ['stale_time/moving_stretch', ' this year'],
    ['number/digit', ' with 40 cups'],
    ['trade_word/list', ' and less revenue'],
  ];
  it.each(BREAKS)('alone: %s', (expected, fragment) => {
    expect(outcomeOf(clause(`${BASE}${fragment}`))).toBe(expected);
  });
  it('the fragments together, without the padding, are a line short enough to be read by every rule', () => {
    const all = `${BASE}${BREAKS.filter(([, fragment]) => fragment !== pad).map(([, fragment]) => fragment).join('')}`;
    expect([...all].length).toBeLessThanOrEqual(PLAIN_TEST_MAX);
  });
  it.each(BREAKS.map(([expected], i) => [expected, i]))('with every later rule broken too: %s', (expected, i) => {
    const line = `${BASE}${BREAKS.slice(i).map(([, fragment]) => fragment).reverse().join('')}`;
    expect(outcomeOf(clause(line))).toBe(expected);
  });
  const ASKED_BREAKS = [
    ['shape/no_question_mark', (s) => s.slice(0, -1)],
    ['too_long/over_140', (s) => `${s.slice(0, -1)}${pad}?`],
    ['speaks_of_player/player', (s) => `${s.slice(0, -1)} for you?`],
    ['abbreviation/capital_and_figure', (s) => `${s.slice(0, -1)} in Q3?`],
    ['other_company/listed', (s) => `${s.slice(0, -1)} at costco?`],
    ['stale_time/today', (s) => `${s.slice(0, -1)} today?`],
    ['number/written_out', (s) => `${s.slice(0, -1)} twice?`],
    ['trade_word/honesty', (s) => `${s.slice(0, -1)} as a sure thing?`],
  ];
  // the plain test's own reason comes before the shape: whatever else the line breaks, a stored test that names no event, or
  // names two where the line keeps one, is refused for that
  it.each([
    ['no_event/said_none', NEWS_TEST, 'none'],
    ['no_event/only_when_due', { text: 'Zentrobe Sheds\' second yard is not expected before 2028.', figure: null, day: null }, null],
    ['no_event/one_of_two', { text: 'Zentrobe Sheds loses its yard, or stops selling sheds.', figure: null, day: null }, null],
  ])('no_event before every other rule: %s', (expected, stored, only) => {
    const line = only ?? `${BASE}${BREAKS.map(([, fragment]) => fragment).reverse().join('')}`;
    expect(outcomeOf(clause(line, { stored }))).toBe(expected);
    // a line that never came is missing, whatever the stored test says
    expect(outcomeOf(clause('', { stored }))).toBe('missing/left_out');
  });
  it('no_event is the plain test\'s alone: the question of a plan whose stored question reads the same is judged by its own rules', () => {
    for (const text of ['Zentrobe Sheds\' second yard is not expected before 2028.', 'Does Zentrobe Sheds keep its yard, or sell more sheds?']) {
      expect(outcomeOf(asked(ASKED, { stored: { text } }))).toBe('shown');
    }
    expect(outcomeOf(asked('none', { stored: QUESTION }))).toBe('shape/no_question_mark');
  });
  it.each(ASKED_BREAKS)('the question, alone: %s', (expected, broken) => {
    expect(outcomeOf(asked(broken(ASKED)))).toBe(expected);
  });
  it.each(ASKED_BREAKS.map(([expected], i) => [expected, i]))('the question, with every later rule broken too: %s', (expected, i) => {
    const line = ASKED_BREAKS.slice(i).reverse().reduce((s, [, broken]) => broken(s), ASKED);
    expect(outcomeOf(asked(line))).toBe(expected);
  });
});
