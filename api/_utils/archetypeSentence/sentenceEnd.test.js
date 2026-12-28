// api/_utils/archetypeSentence/sentenceEnd.test.js
//
// Beta task 6.1, session 1 — where a sentence ends, what stands after it, and the answer's own ending that is dropped.
// These are the plan check's rules written a second time (sentenceEnd.js says why), held here on this folder's own rows.

import { describe, it, expect } from 'vitest';
import { ABBREVIATIONS, UNSEEN_CHARACTER, endOfSentence, folded, marksFolded, secondKindOf, unseenKindOf, withoutAnswersEnd } from './sentenceEnd.js';

/** A character by its number: this file holds no character an editor could change unseen. */
const ch = (point) => String.fromCodePoint(point);
const CURLY_CLOSE = ch(0x201d);
const CURLY_OPEN = ch(0x201c);
const CURLY_APOSTROPHE = ch(0x2019);
const NO_BREAK_SPACE = ch(0xa0);
const ELLIPSIS = ch(0x2026);
const EM_DASH = ch(0x2014);
const MINUS = ch(0x2212);
const ZERO_WIDTH_SPACE = ch(0x200b);
const SOFT_HYPHEN = ch(0xad);
const FULLWIDTH_A = ch(0xff21);

describe('the lists', () => {
  it('the abbreviations whose full stop ends no sentence: the 18 of pull request 1246, written by hand', () => {
    expect(ABBREVIATIONS).toEqual(['U.S.', 'U.K.', 'E.U.', 'Inc.', 'Corp.', 'Co.', 'Ltd.', 'vs.', 'No.', 'St.', 'Mr.', 'Ms.', 'Mrs.', 'Dr.', 'Jr.', 'Sr.', 'e.g.', 'i.e.']);
    expect(Object.isFrozen(ABBREVIATIONS)).toBe(true);
  });
  it('a character nobody can see: one that draws nothing of its own, and no other', () => {
    const unseen = [
      '\n', '\r', '\t', ZERO_WIDTH_SPACE, SOFT_HYPHEN, ch(0xfeff), ch(0x200d), ch(0x202e), ch(0x00), ch(0x85), // a control or a format character
      ch(0x2028), ch(0x2029), // the line and the paragraph separator
      ch(0xfe0f), ch(0x34f), ch(0x301), ch(0x20e3), // a mark that only changes the letter before it
      ch(0xe000), ch(0x378), // a private-use place, and one no character stands at
    ];
    for (const c of unseen) expect(UNSEEN_CHARACTER.test(c), `U+${c.codePointAt(0).toString(16)}`).toBe(true);
    // seen: a space of any width, a letter with its accent in one, a sign, a sign that takes two places in memory
    for (const c of [' ', NO_BREAK_SPACE, 'a', '.', CURLY_CLOSE, EM_DASH, ch(0x2003), ch(0xe9), ch(0x2120), ch(0xff0e), ch(0x1f4c8)]) expect(UNSEEN_CHARACTER.test(c), `U+${c.codePointAt(0).toString(16)}`).toBe(false);
    expect(UNSEEN_CHARACTER.source).toBe('[\\p{C}\\p{Zl}\\p{Zp}\\p{M}]');
  });
  it('the kind of the first unseen character', () => {
    expect(['a\nb', 'a\rb', `a${ch(0x85)}b`, `a${ch(0x0b)}b`, `a${ch(0x2028)}b`, `a${ch(0x2029)}b`, 'a\tb', `a${ZERO_WIDTH_SPACE}b`, `a${SOFT_HYPHEN}b`, `a${ch(0xfe0f)}b`, `a${ZERO_WIDTH_SPACE}\nb`].map(unseenKindOf))
      .toEqual(['line_break', 'line_break', 'line_break', 'line_break', 'line_break', 'line_break', 'tab', 'other', 'other', 'other', 'other']);
  });
  it('the word before a first sentence\'s end: a capital and at most four letters may be an abbreviation that is not on the list', () => {
    expect(['Dec', 'Avg', 'Sept', 'Est', 'A', 'above', 'Above', 'dec', '', '21', 'Jan1'].map(secondKindOf))
      .toEqual(['after_abbreviation', 'after_abbreviation', 'after_abbreviation', 'after_abbreviation', 'after_abbreviation', 'other', 'other', 'other', 'other', 'other', 'after_abbreviation']);
  });
});

describe('the folding: unusual forms of a mark hide nothing', () => {
  it('quote marks, dashes, spaces and compatibility forms fold to the plain ones; a soft hyphen goes; the outer spaces are cut', () => {
    expect(folded(`  ${CURLY_OPEN}a dip${CURLY_CLOSE}${NO_BREAK_SPACE}held${EM_DASH}the plan${CURLY_APOSTROPHE}s ${MINUS}2% ${FULLWIDTH_A}  \n x `)).toBe('"a dip" held-the plan\'s -2% A x');
    expect(folded(`buy${SOFT_HYPHEN}ing`)).toBe('buying');
    expect(folded(ELLIPSIS)).toBe('...');
    expect([folded(undefined), folded(null), folded(7)]).toEqual(['', '', '']);
  });
  it('only the marks are folded, one for one, where every other character must stay as written', () => {
    const line = `${CURLY_OPEN}a dip${CURLY_CLOSE}${NO_BREAK_SPACE}held${EM_DASH}it\n`;
    expect(marksFolded(line)).toBe(`"a dip"${NO_BREAK_SPACE}held-it\n`);
    expect([...marksFolded(line)]).toHaveLength([...line].length);
  });
});

describe('where a sentence ends', () => {
  it.each([
    // one sentence, nothing after it
    ['It closed above its average.', null, null],
    ['It closed above its average', null, null],
    ['It closed above?!', null, null],
    // a point inside a number ends nothing
    ['It closed at $100.40.', null, null],
    ['It closed at $100.40', null, null],
    ['Volume was 1.5 times its usual.', null, null],
    ['It moved +3.51% against +0.20%.', null, null],
    // the listed abbreviations, and a single capital letter
    ['The U.S. market closed above.', null, null],
    ['It is, e.g. above its average.', null, null],
    ['The stop vs. the target is close.', null, null],
    ['Plan A. is above.', null, null],
    // a site's name
    ['It is at example.com today.', null, null],
    // brackets and quote marks the sentence itself opened
    ['It closed above (its average).', null, null],
    ['It closed above (its average)', null, null],
    ['It said "above."', null, null],
    ['It said "above".', null, null],
    ['The plans\' dates hold.', null, null],
    // more than one sentence: the word before the first end mark
    ['It closed above. The stop is near.', null, 'above'],
    ['It closed above! The stop is near.', null, 'above'],
    ['It closed above... the stop is near.', null, 'above'],
    ['It closed above on Dec. 21 at a high.', null, 'Dec'],
    // a tail: what stands after the end and is no sentence
    ['It closed above.)', ')', null],
    ['It closed above."', '"', null],
    ['It closed above."}', '"}', null],
    ['It closed above.```', '```', null],
    ['It closed above"}', '"}', null],
    ['It closed above\'', '\'', null],
    ['It holds the plans\'', '\'', null],
    ['The gap is 2.8"', '"', null],
    ['It closed above.\\', '\\', null],
    ['It closed above {its average}.', '{its average}.', null],
    ['It closed above.", "end": "x"}', '", "end": "x"}', null],
    ['It closed above. "end": "x"', '"end": "x"', 'above'],
    ['See https://example.test now.', 'test now.', null],
    ['"}', '"}', null],
    // an end mark right before a semicolon or a comma that goes on: it ends nothing only after a capital or a single letter
    ['It held its average.;the stop is near.', ';the stop is near.', null],
    ['It held its average.,then the stop is near.', ',then the stop is near.', null],
    ['It held Above.;the stop is near.', null, null],
    ['It held A.;the stop is near.', null, null],
    // of two marks opened inside, only one may close after the full stop
    ['It held ("back above.")', ')', null],
  ])('%j: tail %j, second %j', (text, tail, second) => {
    expect(endOfSentence(text)).toEqual({ tail, second });
  });
  it('WRITTEN LIMIT: a second sentence right after a listed abbreviation or a single capital letter is not seen', () => {
    expect(endOfSentence('It beat the U.S. The stop is near.')).toEqual({ tail: null, second: null });
    expect(endOfSentence('It held plan A. The stop is near.')).toEqual({ tail: null, second: null });
  });
});

describe('the answer\'s own ending: dropped when it is made only of plain closing marks, backticks and plain white space', () => {
  it.each([
    // dropped, and what kind it was
    ['It closed above."', 'It closed above.', 'closers'],
    ['It closed above."}', 'It closed above.', 'closers'],
    ['It closed above.)', 'It closed above.', 'closers'],
    ['It closed above.}]', 'It closed above.', 'closers'],
    ['It closed above.\'', 'It closed above.', 'closers'],
    ['It closed above. " }', 'It closed above.', 'closers'],
    ['It closed above.)"', 'It closed above.', 'closers'],
    ['It closed above"}', 'It closed above', 'closers'],
    ['The gap is 2.8%"', 'The gap is 2.8%', 'closers'],
    ['A (first) dip held."', 'A (first) dip held.', 'closers'],
    ['It closed above.```', 'It closed above.', 'backticks'],
    ['It closed above." ```', 'It closed above.', 'backticks'],
    ['It closed above.\n```', 'It closed above.', 'line_break_then_closers'],
    ['It closed above.\r\n"}', 'It closed above.', 'line_break_then_closers'],
    ['It closed above. \n"}', 'It closed above.', 'line_break_then_closers'],
    ['It closed above.\n', 'It closed above.', 'white_space'],
    ['It closed above.\t', 'It closed above.', 'white_space'],
    ['It closed above. \r\n ', 'It closed above.', 'white_space'],
    // a closing mark the sentence itself opened is not a tail: only what follows it is dropped
    ['It closed "above."}', 'It closed "above."', 'closers'],
    ['It closed above (its average)"}', 'It closed above (its average)', 'closers'],
  ])('%j is cut to %j: %s', (line, text, dropped) => {
    expect(withoutAnswersEnd(line)).toEqual({ text, dropped });
  });

  it.each([
    ['nothing after the end', 'It closed above.'],
    ['no end mark and nothing after', 'It closed above'],
    ['plain spaces alone, which are cut as they always were', 'It closed above.  '],
    ['a bracket the sentence opened', 'It closed above (its average)'],
    ['a quotation the sentence opened', 'It said "above."'],
    ['a quotation the sentence opened, closed before the full stop', 'It said "above".'],
    ['a curly quote mark', `It closed above.${CURLY_CLOSE}`],
    ['a curly quote mark among plain ones', `It closed above."${CURLY_CLOSE}}`],
    ['a no-break space', `It closed above.${NO_BREAK_SPACE}`],
    ['a zero-width space among the marks', `It closed above."${ZERO_WIDTH_SPACE}}`],
    ['a word after the marks', 'It closed above." and more'],
    ['the next field of the answer', 'It closed above.", "end": "x"}'],
    ['a second sentence', 'It closed above. The stop is near.'],
    ['a backslash', 'It closed above.\\'],
    ['a quote mark right after a figure, with no end mark (inches)', 'The gap is 2.8"'],
    ['a quote mark right after a figure of another kind (a raised one)', `The gap is 2.8${ch(0xb2)}"`],
    ['an apostrophe right after a word, with no end mark (the word\'s own)', 'It holds the plans\''],
    ['an ending with no word in front of it', '"}'],
    ['an ending with spaces around it and no word', ' "} '],
    ['a line break inside the sentence', 'It closed\nabove.'],
    ['a brace that opens', 'It closed above.{'],
    ['a quote mark, then a brace that opens', 'It closed above."{'],
    ['the second of two marks the sentence opened: dropping it would leave a bracket open', 'It held ("back above.")'],
    ['a brace right behind a character nobody sees, with no end mark', `It closed above${ZERO_WIDTH_SPACE}}`],
    ['a brace behind a mark that only changes the letter before it', `It closed above${ch(0x301)}}`],
    ['an empty text', ''],
  ])('never dropped: %s', (_what, line) => {
    expect(withoutAnswersEnd(line)).toEqual({ text: line, dropped: null });
  });

  it('what is kept is the text exactly as written: nothing inside the sentence is folded or cut', () => {
    const line = `  It closed${NO_BREAK_SPACE}${CURLY_OPEN}above${CURLY_CLOSE}${EM_DASH}just.`;
    expect(withoutAnswersEnd(`${line}"}\n`)).toEqual({ text: line, dropped: 'closers' });
  });
});
