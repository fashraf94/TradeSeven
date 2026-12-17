// api/_utils/ideaEvents/words.test.js
//
// The event record's fixed lines (beta task 2.2, session 1; ruling Q-H): each of the 22 new lines word for word as the
// founder approved it (twenty as written, the "first candidate" line reworded; the failed read's line added in session 2,
// approved word for word by the rulings of 17 Dec 2026, ruling 1), the three called lines equal to their own sources, and every line — with the longest label a stock can have — through the four word checks: the form's
// honesty rules (form.js wordsFailOf), the form's relative-date rule (formWords.js FORM_RELATIVE_DATE), the server
// copy's banned list (read from copy.guard.test.js, one list, never a second copy), and SUMMARY_MAX. No line is written
// for a reserved kind (model.test.js refuses them).

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as WORDS from './words.js';
import {
  SUMMARY_MAX, OPENED_WORDS_LINE, openedTickerLineOf, READ_IDEA_LINE, READ_DIRECTION_LINE, readOneCompanyLineOf, READ_FAILED_LINE, STEP_FIND_LINE,
  STEP_AREA_LINE, STEP_LINK_LINE, stepFillLineOf, stepRetryLineOf, STEP_FAILED_LINE, chosenByPlayerLineOf, chosenFromContextLineOf,
  chosenFirstCandidateLineOf, chosenByTickerLineOf, chosenBySentenceLineOf, endedCompleteLineOf, endedIncompleteLineOf,
  ENDED_NOTHING_RESEARCHED_LINE, ENDED_STEPS_FAILED_LINE, ENDED_SEARCHES_SPENT_LINE,
} from './words.js';
import { wordsFailOf, NOT_RESEARCHED } from '../sharedResearch/form.js';
import { FORM_RELATIVE_DATE } from '../sharedResearch/formWords.js';
import { startedLineOf, stoppedLineOf, planDateWordsOf } from '../ideaPlans/words.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DE = 'Deere & Company (DE)';
// The longest label a stock on either list has (76 characters): LLYVA's, as the research list names it. Written out
// here, never read from that list's module (which a census keeps to its own importers).
const LONGEST = 'Liberty Live Holdings, Inc. Series A Liberty Live Group Common Stock (LLYVA)';

/** The server copy's banned list, read from its guard's own source (one list, never a second copy of it). */
function copyGuardBanned() {
  const src = readFileSync(path.join(HERE, '..', 'sharedResearch', 'copy.guard.test.js'), 'utf8');
  const m = /const BANNED = (\[[\s\S]*?\]);/.exec(src);
  if (!m) throw new Error('copy.guard.test.js: its BANNED list was not found');
  return new Function(`return ${m[1]};`)();
}

/** Every line the module holds, with a label filled in: [name, line]. */
const LABELLED = [
  ['openedTickerLineOf', openedTickerLineOf], ['readOneCompanyLineOf', readOneCompanyLineOf], ['stepFillLineOf', stepFillLineOf],
  ['stepRetryLineOf', stepRetryLineOf], ['chosenByPlayerLineOf', chosenByPlayerLineOf], ['chosenFromContextLineOf', chosenFromContextLineOf],
  ['chosenFirstCandidateLineOf', chosenFirstCandidateLineOf], ['chosenByTickerLineOf', chosenByTickerLineOf],
  ['chosenBySentenceLineOf', chosenBySentenceLineOf], ['endedCompleteLineOf', endedCompleteLineOf], ['endedIncompleteLineOf', endedIncompleteLineOf],
];
const FIXED = [
  ['OPENED_WORDS_LINE', OPENED_WORDS_LINE], ['READ_IDEA_LINE', READ_IDEA_LINE], ['READ_DIRECTION_LINE', READ_DIRECTION_LINE], ['READ_FAILED_LINE', READ_FAILED_LINE],
  ['STEP_FIND_LINE', STEP_FIND_LINE], ['STEP_AREA_LINE', STEP_AREA_LINE], ['STEP_LINK_LINE', STEP_LINK_LINE], ['STEP_FAILED_LINE', STEP_FAILED_LINE],
  ['ENDED_NOTHING_RESEARCHED_LINE', ENDED_NOTHING_RESEARCHED_LINE], ['ENDED_STEPS_FAILED_LINE', ENDED_STEPS_FAILED_LINE],
  ['ENDED_SEARCHES_SPENT_LINE', ENDED_SEARCHES_SPENT_LINE],
];

describe('the 22 new lines, word for word (ruling Q-H; session 2, ruling 1)', () => {
  // moved by session 2 (ruling 1 of 17 Dec 2026): the failed read's line is the 22nd, the 11th fixed one
  it('the module holds exactly these: 11 fixed lines, 11 with a label, and SUMMARY_MAX', () => {
    expect(Object.keys(WORDS).sort()).toEqual([...FIXED.map(([n]) => n), ...LABELLED.map(([n]) => n), 'SUMMARY_MAX'].sort());
    expect(FIXED.length + LABELLED.length).toBe(22);
    expect(SUMMARY_MAX).toBe(160);
  });
  it('form_opened, read_ran', () => {
    expect(OPENED_WORDS_LINE).toBe('You opened research on an idea in your own words.');
    expect(openedTickerLineOf({ label: DE })).toBe('You opened research on Deere & Company (DE).');
    expect(READ_IDEA_LINE).toBe('Your words were read as an idea, so the research looks for who gets paid.');
    expect(READ_DIRECTION_LINE).toBe('Your words were read as an area, so the research looks for companies selling into it.');
    expect(readOneCompanyLineOf({ label: DE })).toBe('Your words were read as one company, Deere & Company (DE), so the research is on it.');
    // a read that failed or made no call (session 2, ruling 1): the founder's words, as pasted
    expect(READ_FAILED_LINE).toBe('The read of your words did not finish, so the research treats them as an idea.');
  });
  it('step_ran', () => {
    expect(STEP_FIND_LINE).toBe('The research looked for the companies paid in this idea.');
    expect(STEP_AREA_LINE).toBe('The research looked for companies selling into this area.');
    expect(STEP_LINK_LINE).toBe('The research looked for sources that link the companies to this idea.');
    expect(stepFillLineOf({ label: DE })).toBe('The research looked for sources on Deere & Company (DE) to fill in its parts.');
    expect(stepRetryLineOf({ label: DE })).toBe('The research tried once more, with no search, to fill the parts still open on Deere & Company (DE).');
    expect(STEP_FAILED_LINE).toBe('A research step did not finish, so nothing it found was kept.');
  });
  it('stock_chosen, the "first candidate" line as the ruling reworded it', () => {
    expect(chosenByPlayerLineOf({ label: DE })).toBe('You chose Deere & Company (DE).');
    expect(chosenFromContextLineOf({ label: DE })).toBe('You chose Deere & Company (DE) from the other names the research found.');
    expect(chosenFirstCandidateLineOf({ label: DE })).toBe("You went with the research's first candidate, Deere & Company (DE).");
    expect(chosenByTickerLineOf({ label: DE })).toBe('You chose Deere & Company (DE) by its ticker.');
    expect(chosenBySentenceLineOf({ label: DE })).toBe('Your words named Deere & Company (DE), so it is the chosen stock.');
  });
  it('form_ended', () => {
    expect(endedCompleteLineOf({ label: DE })).toBe('The research on Deere & Company (DE) is complete.');
    expect(endedIncompleteLineOf({ label: DE })).toBe('The research on Deere & Company (DE) ended with one of its parts missing.');
    expect(ENDED_NOTHING_RESEARCHED_LINE).toBe('The research ended with nothing researched.');
    expect(ENDED_STEPS_FAILED_LINE).toBe('The research ended early because its steps failed.');
    expect(ENDED_SEARCHES_SPENT_LINE).toBe('The research ended early because failed steps used up its searches.');
  });
  it('the three called lines stay their own modules\': no copy of them in the event modules', () => {
    const own = ['words.js', 'model.js', 'read.js'].map((f) => readFileSync(path.join(HERE, f), 'utf8')).join('\n');
    // each called line's own fixed words, read from the line itself
    const marks = [NOT_RESEARCHED, stoppedLineOf({ label: 'X' }).split('X')[1].trim(), startedLineOf({ label: 'X', nextCheckWords: 'Y' }).split('X')[0].trim()];
    expect(marks).toEqual(['Nothing was researched for these words.', '. Its research stays here to read.', 'You started following']);
    expect(marks.filter((m) => own.includes(m))).toEqual([]);
  });
});

describe('every line passes the four word checks, with the longest label', () => {
  const lines = [
    ...FIXED.map(([, l]) => l),
    ...LABELLED.flatMap(([, of]) => [of({ label: DE }), of({ label: LONGEST })]),
    // the called lines, as an entry writes them
    NOT_RESEARCHED,
    startedLineOf({ label: LONGEST, nextCheckWords: planDateWordsOf('2027-09-29', '2026-12-30') }),
    stoppedLineOf({ label: LONGEST }),
  ];
  it('the longest label is 76 characters', () => {
    expect(LONGEST).toHaveLength(76);
  });
  it('the form\'s honesty rules (no advice, forecast, confidence word or price target)', () => {
    expect(lines.filter((l) => wordsFailOf(l) !== null)).toEqual([]);
    expect(wordsFailOf('You should buy Deere & Company (DE).')).not.toBeNull(); // the rule is alive
  });
  it('no relative date ("on", "by", "next" or "after" before a weekday)', () => {
    expect(lines.filter((l) => FORM_RELATIVE_DATE.test(l))).toEqual([]);
    expect(FORM_RELATIVE_DATE.test('Its next check is on Wednesday, December 23.')).toBe(true); // the rule is alive
  });
  it('the server copy\'s banned list', () => {
    const banned = copyGuardBanned();
    expect(banned.length).toBeGreaterThan(10);
    expect(banned.some((re) => re.test('100%'))).toBe(true); // the list read is the live one
    expect(lines.flatMap((l) => banned.filter((re) => re.test(l)).map((re) => `${l} :: ${re.source}`))).toEqual([]);
  });
  it(`at most ${SUMMARY_MAX} characters, the longest label in`, () => {
    expect(lines.filter((l) => l.length > SUMMARY_MAX)).toEqual([]);
    expect(Math.max(...lines.map((l) => l.length))).toBeLessThanOrEqual(SUMMARY_MAX);
  });
});
