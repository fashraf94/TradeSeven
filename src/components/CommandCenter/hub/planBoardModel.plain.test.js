// src/components/CommandCenter/hub/planBoardModel.plain.test.js
//
// Plain plan ideas, Part B (the plan thread's go of 27 Dec 2026, section 1) — WHAT COULD GO WRONG, IN PLAIN WORDS, as the board's model
// decides it: the three named cases of a row's line and of the guide's sheet's, what each shows, and the card's sentence. In this build
// cases 2 and 3 show today's line. The draft for case 2 (the card's own title, then the plain clause) is one named constant away and is
// shown to no player: it is held here as a rule of the model, and drawn only on the build's local page.
// Every row and line is made up. The lines are filler: they say nothing of any plan.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ROW_CASES } from '../../../../api/_utils/plainLines/view.js';
import { PLANS_HUB_COPY as PLANS } from './hubCopy';
import { LEAVES_ONE_OUT_SHOWS, TEST_CASES, TEST_SHOWS, draftTitledOf, plainSentenceOf, testCaseOf, testLineOf } from './planBoardModel';

const STORED = 'orders fall below 1,121 in its next report';
const LINE = 'the kettle boils more slowly than before';
const rowOf = (plainTest, test = { line: STORED, percent: null }) => ({ kind: 'choose', sessionId: 's-1', symbol: 'ZNTB', name: 'Zentrobe Sheds, Inc.', test, ...(plainTest === undefined ? {} : { plainTest }) });

describe('the three cases, by name', () => {
  it('they are the server\'s own three, word for word', () => {
    expect(TEST_CASES).toEqual({ KEEPS_ALL: 'keeps_all', LEAVES_ONE_OUT: 'leaves_one_out', NO_PLAIN_LINE: 'no_plain_line' });
    expect({ ...TEST_CASES }).toEqual({ ...ROW_CASES });
    expect(Object.isFrozen(TEST_CASES)).toBe(true);
  });

  it.each([
    ['the plain clause keeps every number and day', { clause: LINE, case: 'keeps_all' }, 'keeps_all'],
    ['the plain clause leaves one out', { clause: LINE, case: 'leaves_one_out' }, 'leaves_one_out'],
    ['no plain test was sent (the switch off, a refused or missing line, an older plan)', undefined, 'no_plain_line'],
    ['null', null, 'no_plain_line'],
    ['a clause of spaces', { clause: '   ', case: 'keeps_all' }, 'no_plain_line'],
    ['a clause that is no text', { clause: 7, case: 'keeps_all' }, 'no_plain_line'],
    ['a case this file does not know', { clause: LINE, case: 'keeps_most' }, 'no_plain_line'],
    ['no case', { clause: LINE }, 'no_plain_line'],
  ])('%s', (_what, plainTest, expected) => {
    expect(testCaseOf(rowOf(plainTest))).toBe(expected);
  });

  it('no row at all is the third case', () => {
    expect([testCaseOf(null), testCaseOf(undefined), testCaseOf({})]).toEqual(['no_plain_line', 'no_plain_line', 'no_plain_line']);
  });
});

describe('what each case shows, as this build ships', () => {
  it('THE CONSTANT: case 2 shows today\'s line', () => {
    expect(LEAVES_ONE_OUT_SHOWS).toBe(TEST_SHOWS.TODAY);
    expect(TEST_SHOWS).toEqual({ PLAIN: 'plain', TODAY: 'today', TITLED: 'titled' });
  });

  it('case 1: the plain clause, to stand after "Wrong if"', () => {
    expect(testLineOf(rowOf({ clause: LINE, case: 'keeps_all' }))).toEqual({ case: 'keeps_all', shows: 'plain', clause: LINE });
  });

  it('case 2: today\'s line, the stored test', () => {
    expect(testLineOf(rowOf({ clause: LINE, case: 'leaves_one_out' }))).toEqual({ case: 'leaves_one_out', shows: 'today', clause: STORED });
  });

  it('case 3: today\'s line, the stored test', () => {
    expect(testLineOf(rowOf(undefined))).toEqual({ case: 'no_plain_line', shows: 'today', clause: STORED });
    expect(testLineOf(rowOf({ clause: LINE, case: 'something else' }))).toEqual({ case: 'no_plain_line', shows: 'today', clause: STORED });
  });

  it('a row with no test line draws nothing, with or without a plain test: there is no stored test to stand beside', () => {
    for (const test of [null, { line: null, percent: null }, { line: '', percent: 8 }, {}]) {
      expect(testLineOf(rowOf({ clause: LINE, case: 'keeps_all' }, test))).toBeNull();
      expect(testLineOf(rowOf(undefined, test))).toBeNull();
    }
    expect(testLineOf(null)).toBeNull();
  });

  it('the row is not changed by being read', () => {
    const row = Object.freeze(rowOf(Object.freeze({ clause: LINE, case: 'keeps_all' }), Object.freeze({ line: STORED, percent: null })));
    expect(() => testLineOf(row)).not.toThrow();
  });
});

describe('THE DRAFT for case 2, one named constant away (not approved; no player is shown it)', () => {
  it('asked for by name, case 2 shows the plain clause under the card\'s own title; cases 1 and 3 are as shipped', () => {
    expect(testLineOf(rowOf({ clause: LINE, case: 'leaves_one_out' }), TEST_SHOWS.TITLED)).toEqual({ case: 'leaves_one_out', shows: 'titled', clause: LINE });
    expect(testLineOf(rowOf({ clause: LINE, case: 'keeps_all' }), TEST_SHOWS.TITLED)).toEqual({ case: 'keeps_all', shows: 'plain', clause: LINE });
    expect(testLineOf(rowOf(undefined), TEST_SHOWS.TITLED)).toEqual({ case: 'no_plain_line', shows: 'today', clause: STORED });
  });

  it('its words are the card\'s title, a colon, and the clause', () => {
    expect(draftTitledOf(LINE)).toBe(`What could go wrong: ${LINE}`);
    expect(draftTitledOf(LINE).startsWith(`${PLANS.chart.risk}: `)).toBe(true);
  });

  it('an answer this file does not know is today\'s line, never a blank', () => {
    for (const odd of ['plain2', '', null, 7]) expect(testLineOf(rowOf({ clause: LINE, case: 'leaves_one_out' }), odd)).toEqual({ case: 'leaves_one_out', shows: 'today', clause: STORED });
    // and "plain" asked for case 2 is honoured as written: the constant is the one place that decides
    expect(testLineOf(rowOf({ clause: LINE, case: 'leaves_one_out' }), TEST_SHOWS.PLAIN).shows).toBe('plain');
  });

  it('the constant is written once, with the draft named beside it, so approving it is a one-line change', () => {
    const source = readFileSync(fileURLToPath(new URL('./planBoardModel.js', import.meta.url)), 'utf8');
    expect(source.match(/^export const LEAVES_ONE_OUT_SHOWS = .*$/gm)).toEqual(['export const LEAVES_ONE_OUT_SHOWS = SHOWS_TODAY;']);
    // the three plain words are the table's own values, each written once; the draft's is the one the line above would name
    expect(source.match(/^const SHOWS_[A-Z]+ = '[a-z]+';$/gm)).toEqual(["const SHOWS_PLAIN = 'plain';", "const SHOWS_TODAY = 'today';", "const SHOWS_TITLED = 'titled';"]);
    expect(source).toContain('export const TEST_SHOWS = /* @__PURE__ */ Object.freeze({ PLAIN: SHOWS_PLAIN, TODAY: SHOWS_TODAY, TITLED: SHOWS_TITLED });');
    expect(TEST_SHOWS).toEqual({ PLAIN: 'plain', TODAY: 'today', TITLED: 'titled' });
    // no value is read off the table where the file loads: a build with the form's switch off would keep the table for it
    expect(source).not.toMatch(/^(?:export )?const [A-Z_]+ = TEST_(?:SHOWS|CASES)\./m);
    // read in one place, the default of testLineOf; its two other mentions are its own line and the draft's comment
    expect(source.match(/LEAVES_ONE_OUT_SHOWS/g)).toHaveLength(3);
    expect(source).toContain('export function testLineOf(row, leavesOneOut = LEAVES_ONE_OUT_SHOWS) {');
    expect(source).toMatch(/IS A DRAFT, NOT APPROVED AND NOT SHOWN TO A PLAYER/);
  });
});

describe('the card\'s sentence: the capital and the full stop are the card\'s', () => {
  it.each([
    ['a clause in small letters', 'the kettle boils more slowly than before', 'The kettle boils more slowly than before.'],
    ['a clause that begins with a name', "Zentrobe Sheds's stock falls 20% from its Dec 21 close", "Zentrobe Sheds's stock falls 20% from its Dec 21 close."],
    ['a name written with a small first letter gets the capital too', 'eZentro sells fewer sheds', 'EZentro sells fewer sheds.'],
    ['a first letter with an accent', 'élan runs out', 'Élan runs out.'],
    ['a clause that begins with a figure', '3 yards close', '3 yards close.'],
    ['spaces around it go', '  the lamp goes out  ', 'The lamp goes out.'],
    ['one that ends in a mark already gets no second one', 'the lamp goes out.', 'The lamp goes out.'],
    ['a point inside a figure is no end mark', 'the price passes 1.90', 'The price passes 1.90.'],
  ])('%s', (_what, clause, sentence) => {
    expect(plainSentenceOf(clause)).toBe(sentence);
  });

  it('no clause, no sentence', () => {
    for (const none of [null, undefined, '', '   ', 7, {}]) expect(plainSentenceOf(none)).toBeNull();
  });
});
