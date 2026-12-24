// api/_utils/ideaPlans/words.js
//
// THE PLAN FILE'S FIXED LINES (beta task 2.1; the founder approved them as ruling R8, 16 Dec 2026). Every line a plan
// writes into its story, and every refusal a plan request answers with, is written here once. Code fills only the parts
// in braces in the ruling: a stock's label (form.js labelOf, "Deere & Company (DE)"), a date said in words
// (huddle/spoken.js spokenDateOf) and the most plans followed at one time (model.js PLAN_FOLLOW_MAX).
//
// A date is said with its weekday, month and day ("Wednesday, December 23"); its year is added only when it is not the
// year the plan started ("Thursday, January 7, 2027"). No line says the day it was written: each story line carries its
// own `day`, which a screen shows beside it. No line puts "on", "by", "next" or "after" before a weekday (the form reads
// that as a relative date, formWords.js FORM_RELATIVE_DATE), promises a result, or says the research is right.
//
// Pure: no clock, no store, no network.

import { spokenDateOf } from '../huddle/spoken.js';

/** The version of these lines, stored on every plan (`wordsVersion`), so a later change of wording is known. */
// Version 2 (the plan thread's go of 24 Dec 2026, item 5: "A passed check day is never printed"): the story's first line
// without its second sentence for a plan whose check day had already passed when following began. No word is new.
export const PLAN_WORDS_VERSION = 2;

/**
 * A plan's date in words: "2026-12-23" → "Wednesday, December 23", with ", 2027" added when its year is not the year of
 * `startDay` (the day the plan started, YYYY-MM-DD) or `startDay` is not a date. Null when `day` is not a date.
 */
export function planDateWordsOf(day, startDay) {
  const said = spokenDateOf(day);
  if (!said) return null;
  const sameYear = typeof startDay === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(startDay) && startDay.slice(0, 4) === day.slice(0, 4);
  return sameYear ? said : `${said}, ${day.slice(0, 4)}`;
}

/**
 * The next check's day as the story's first line says it, or null when there is none to say: `day` had already passed on
 * `startDay`, the Eastern day following began. A plan can wait on the board for seven days, and its first check day counts
 * from the day its research finished. A check day of the very day following began is said. The plan's story and its entry in
 * the event record both ask here, so the two always read alike.
 */
export const startedCheckWordsOf = (day, startDay) => (typeof day === 'string' && typeof startDay === 'string' && day < startDay ? null : planDateWordsOf(day, startDay));

/** The story's first line: "You started following {label}. Its next check is {date}." With no day to say, its first sentence alone. */
export const startedLineOf = ({ label, nextCheckWords = null }) => `You started following ${label}.${nextCheckWords === null ? '' : ` Its next check is ${nextCheckWords}.`}`;

/** The story's line at a stop: "You stopped following {label}. Its research stays here to read." */
export const stoppedLineOf = ({ label }) => `You stopped following ${label}. Its research stays here to read.`;

/** `plan_not_finished`: the form has a chosen stock but did not end complete. */
export const PLAN_NOT_FINISHED_LINE = 'This research is missing one of its parts, so it cannot be followed.';

/** `plan_no_choice`: the form has no chosen stock. */
export const PLAN_NO_CHOICE_LINE = 'No stock was chosen in this research, so there is nothing to follow.';

/** `plan_limit`, with the most plans followed at one time written in (model.js writes PLAN_FOLLOW_MAX). */
export const planLimitLineOf = (max) => `You are following ${max} plans, the most at one time. Stop following one of them to follow this one.`;

/** `plan_stale`: the revision sent is not the plan's (it is answered with the plan as it is now). */
export const PLAN_STALE_LINE = 'This plan changed in another tab or on another device. Here it is as it is now: please try again.';

/** `plan_not_found`: no plan with this id, or another player's plan (rule 6: the two read alike). */
export const PLAN_NOT_FOUND_LINE = 'That plan could not be found.';
