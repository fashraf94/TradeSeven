// api/_utils/ideaPlans/words.test.js
//
// The plan file's fixed lines (beta task 2.1; ruling R8): each line word for word as the founder approved it, the date
// rule (weekday, month and day; the year only when it is not the start's year), and every line through the word checks
// it must pass: the form's honesty rules (form.js wordsFailOf), the form's relative-date rule (formWords.js
// FORM_RELATIVE_DATE), and the server copy's banned list, read from its own guard (copy.guard.test.js), where the five
// refusal lines go in session 2.

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  PLAN_WORDS_VERSION, planDateWordsOf, startedCheckWordsOf, startedLineOf, stoppedLineOf, PLAN_NOT_FINISHED_LINE, PLAN_NO_CHOICE_LINE, planLimitLineOf, PLAN_STALE_LINE,
  PLAN_NOT_FOUND_LINE,
} from './words.js';
import { PLAN_REFUSAL_LINES, PLAN_FOLLOW_MAX } from './model.js';
import { wordsFailOf } from '../sharedResearch/form.js';
import { FORM_RELATIVE_DATE } from '../sharedResearch/formWords.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DE = 'Deere & Company (DE)';

/** The server copy's banned list, read from its guard's own source (one list, never a second copy of it). */
function copyGuardBanned() {
  const src = readFileSync(path.join(HERE, '..', 'sharedResearch', 'copy.guard.test.js'), 'utf8');
  const m = /const BANNED = (\[[\s\S]*?\]);/.exec(src);
  if (!m) throw new Error('copy.guard.test.js: its BANNED list was not found');
  return new Function(`return ${m[1]};`)();
}

describe('the fixed lines, word for word (ruling R8)', () => {
  it('the story\'s two lines', () => {
    expect(startedLineOf({ label: DE, nextCheckWords: planDateWordsOf('2026-12-23', '2026-12-16') })).toBe('You started following Deere & Company (DE). Its next check is Wednesday, December 23.');
    expect(stoppedLineOf({ label: DE })).toBe('You stopped following Deere & Company (DE). Its research stays here to read.');
  });
  it('the five refusals, by code', () => {
    expect(PLAN_REFUSAL_LINES).toEqual({
      plan_not_finished: 'This research is missing one of its parts, so it cannot be followed.',
      plan_no_choice: 'No stock was chosen in this research, so there is nothing to follow.',
      plan_limit: 'You are following 5 plans, the most at one time. Stop following one of them to follow this one.',
      plan_stale: 'This plan changed in another tab or on another device. Here it is as it is now: please try again.',
      plan_not_found: 'That plan could not be found.',
    });
    expect(PLAN_REFUSAL_LINES.plan_limit).toBe(planLimitLineOf(PLAN_FOLLOW_MAX));
    expect([PLAN_NOT_FINISHED_LINE, PLAN_NO_CHOICE_LINE, PLAN_STALE_LINE, PLAN_NOT_FOUND_LINE].every((l) => Object.values(PLAN_REFUSAL_LINES).includes(l))).toBe(true);
    // 2 since 24 Dec 2026: the story's first line without its second sentence when the check day had passed at Follow
    expect(PLAN_WORDS_VERSION).toBe(2);
  });
});

// The plan thread's go of 24 Dec 2026, Part 4, item 5: "At Follow, when the plan's check day is before today's Eastern
// day, the story's first line ends after its first sentence ("You started following {label}.")." No word is new.
describe('the next check in the story\'s first line: only while its day has not passed', () => {
  const line = (day, start) => startedLineOf({ label: DE, nextCheckWords: startedCheckWordsOf(day, start) });
  it.each([
    ['ahead', '2026-12-23', '2026-12-16', 'You started following Deere & Company (DE). Its next check is Wednesday, December 23.'],
    ['the day it is followed', '2026-12-23', '2026-12-23', 'You started following Deere & Company (DE). Its next check is Wednesday, December 23.'],
    ['the day before', '2026-12-22', '2026-12-23', 'You started following Deere & Company (DE).'],
    ['the last day of the year before', '2026-12-31', '2027-01-02', 'You started following Deere & Company (DE).'],
    ['next year', '2027-01-07', '2026-12-30', 'You started following Deere & Company (DE). Its next check is Thursday, January 7, 2027.'],
  ])('%s: %s, followed %s', (_what, day, start, words) => {
    expect(line(day, start)).toBe(words);
  });
  it('with no start day to compare with, the day is said; with no day, there is nothing to say', () => {
    expect(startedCheckWordsOf('2026-12-23', null)).toBe(planDateWordsOf('2026-12-23', null));
    for (const day of [null, undefined, '', 'soon', 20261223]) expect(startedCheckWordsOf(day, '2026-12-01'), String(day)).toBeNull();
  });
});

describe('a date in words: weekday, month and day; the year only when it is not the year the plan started', () => {
  it.each([
    ['2026-12-23', '2026-12-16', 'Wednesday, December 23'],
    ['2027-01-07', '2026-12-30', 'Thursday, January 7, 2027'],
    ['2027-01-07', '2027-01-04', 'Thursday, January 7'],
    ['2027-01-07', null, 'Thursday, January 7, 2027'],
  ])('%s, started %s → %s', (day, start, words) => {
    expect(planDateWordsOf(day, start)).toBe(words);
  });
  it('not a date → null', () => {
    expect(planDateWordsOf('2026-12-3', '2026-12-01')).toBeNull();
    expect(planDateWordsOf(null, '2026-12-01')).toBeNull();
  });
});

describe('every line passes the word checks', () => {
  const lines = [
    startedLineOf({ label: DE, nextCheckWords: planDateWordsOf('2026-12-23', '2026-12-16') }),
    startedLineOf({ label: DE, nextCheckWords: planDateWordsOf('2027-01-07', '2026-12-30') }),
    startedLineOf({ label: DE, nextCheckWords: null }),
    stoppedLineOf({ label: DE }),
    ...Object.values(PLAN_REFUSAL_LINES),
  ];
  it('the form\'s honesty rules (no advice, forecast, confidence word or price target)', () => {
    expect(lines.filter((l) => wordsFailOf(l) !== null)).toEqual([]);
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
});
