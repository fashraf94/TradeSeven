// api/_utils/planChecks/lines.js
//
// Beta task 3.2 — EVERY LINE OF THE CHECK A PLAYER CAN READ, in one file, so task 3.3 can reword any of them with one
// edit. Each is word for word the line the founder approved on 22 Dec 2026 (the plan thread's rulings, section 4): the
// fallback lines code writes when the model's own sentence is absent or failed a check, the story line of a plan that
// code ended, and the two fixed lines of the event record. "Session" and "tonight" are not player words: the lines say
// "market day" and "this check". Pure; nothing here decides anything.
//
// How the blanks are filled (code's, from stored facts; lines.test.js holds each):
//   {SYMBOL}       the plan's stock, or the report's
//   {date}         a day in words, as the plan's own lines say it (ideaPlans/words.js planDateWordsOf): "Friday,
//                  February 12", with the year added when it is not the check's year
//   {x} {y} {z}    a one-day move in percent, one decimal, with its sign: "+3.1", "-9.4"
//   {close} {level}  dollars, to the cent
//   {period}       "the period ending {date}", or "its latest period" when the vendor's row names none
//   {title} {publication}  the item's own headline, and its source as said (evidence/publicationNames.js)

import { planDateWordsOf } from '../ideaPlans/words.js';
import { publicationNameOf } from '../evidence/publicationNames.js';

export const PLAN_CHECK_WORDS_VERSION = 1;

/** A day in words against the check's own day; the day itself when it is not a date (never an empty blank). */
export const dayWordsOf = (day, night) => planDateWordsOf(day, night) ?? String(day ?? '');
/** A move as the lines say it: "+3.1" or "-9.4" (percent, one decimal). */
export const percentWordsOf = (move) => {
  const p = Math.round(move * 1000) / 10;
  return `${p > 0 ? '+' : p < 0 ? '-' : ''}${Math.abs(p).toFixed(1)}`;
};
export const dollarsOf = (n) => Number(n).toFixed(2);
export const periodWordsOf = (period, night) => (planDateWordsOf(period, night) ? `the period ending ${planDateWordsOf(period, night)}` : 'its latest period');
const itemWordsOf = ({ title, source, publishedDate }, night) => `${title}, ${publicationNameOf(source)}, ${dayWordsOf(publishedDate, night)}`;

/** The key of each line, in the founder's table's order. A result's line is recorded with its key. */
export const LINE_CODES = Object.freeze([
  'quiet', 'quiet_first', 'quiet_moved_nothing_found', 'quiet_moved_no_reading',
  'read_through_item', 'strained_item', 'strained_wrong_if_item', 'strained_date_passed', 'wrong_if_price',
  'gap_news', 'gap_figures', 'gap_prices', 'gap_budget', 'gap_paused', 'gap_reading',
]);

export const LINES = Object.freeze({
  quiet: ({ symbol, lastCheckDay, night }) => `Nothing new on ${symbol} since the last check on ${dayWordsOf(lastCheckDay, night)}.`,
  quiet_first: ({ symbol }) => `Nothing new on ${symbol} since you followed it.`,
  quiet_moved_nothing_found: ({ symbol, move, fundMove, marketMove, day, night }) => `${symbol} moved ${percentWordsOf(move)}% on ${dayWordsOf(day, night)}. Its sector fund moved ${percentWordsOf(fundMove)}% and the market ${percentWordsOf(marketMove)}%. We found no public cause.`,
  quiet_moved_no_reading: ({ symbol, move, fundMove, marketMove, day, night }) => `${symbol} moved ${percentWordsOf(move)}% on ${dayWordsOf(day, night)}. Its sector fund moved ${percentWordsOf(fundMove)}% and the market ${percentWordsOf(marketMove)}%.`,
  read_through_item: ({ item, night }) => `A new item may relate to your reason: ${itemWordsOf(item, night)}.`,
  strained_item: ({ item, night }) => `A new item may go against your reason: ${itemWordsOf(item, night)}.`,
  strained_wrong_if_item: ({ item, night }) => `A new item may match your wrong-if. It is not confirmed: ${itemWordsOf(item, night)}.`,
  strained_date_passed: ({ day, night }) => `The date in your wrong-if, ${dayWordsOf(day, night)}, has passed. We could not confirm whether it happened.`,
  wrong_if_price: ({ symbol, close, day, side, level, night }) => `${symbol} closed at $${dollarsOf(close)} on ${dayWordsOf(day, night)}, ${side} your wrong-if level of $${dollarsOf(level)}. This plan has ended.`,
  gap_news: ({ symbol }) => `We could not read the news on ${symbol} for this check. We will check again on the next market day.`,
  gap_figures: ({ symbol, period, day, night }) => `${symbol}'s report for ${periodWordsOf(period, night)} was due ${dayWordsOf(day, night)}. Its figures are not out yet. We will check again on the next market day.`,
  gap_prices: ({ symbol }) => `The latest prices for ${symbol} are not in yet. We will check again on the next market day.`,
  gap_budget: () => 'This month\'s research budget is used up. This check read prices and dates only.',
  gap_paused: () => 'Checks that read the news are paused. This check read prices and dates only.',
  gap_reading: () => 'This check could not finish its reading. We will check again on the next market day.',
});

/**
 * The lines that end "We will check again on the next market day." Each is said only by a check whose next check IS
 * on the next market day; a check that cannot keep that promise has no approved line (check.js).
 */
export const LINES_PROMISING_NEXT_DAY = Object.freeze(['gap_news', 'gap_figures', 'gap_prices', 'gap_reading']);

/** The story line of a plan code ended, on the day of the close that met its wrong-if. */
export const storyEndedLineOf = ({ day, night }) => `Ended by its wrong-if on ${dayWordsOf(day, night)}.`;
/** The event record's fixed lines for the two kinds session 2 opens (ruling 17). */
export const CHECK_RAN_LINE = 'A check ran.';
export const KNOWN_ENTRY_ADDED_LINE = 'A new item was added to what we know.';

/** One of code's lines: `{ text, by: 'code', code }`. A key that is not on the list is a fault of the caller's. */
export function codeLineOf(code, facts = {}) {
  if (!Object.hasOwn(LINES, code)) throw new TypeError(`planChecks lines: no line ${code}`);
  return { text: LINES[code](facts), by: 'code', code };
}
