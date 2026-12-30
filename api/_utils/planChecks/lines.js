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

// Version 2 (the plan thread's rulings on session 1, 22 Dec 2026, section 3): a gap's line without its last sentence
// for a gap that is no longer brought forward; the two lines of a price test that cannot run; the "moved" lines that
// state only the parts that are stored; a report's and a move's own fallback lines (no filler words: {title} and
// {publication} are filled only from a headline or a found page); and the line of a plan that returns to holding.
// Version 3 (23 Dec 2026): "date not stated" joins the approved words. The founder chose "Yes, use them as written";
// session 2's record said the version would go from 2 to 3 in the change that takes the DRAFT mark off.
// Version 4 (the round after the Gate B sitting, 25 Dec 2026): no line of code's changed a word. What changed is which
// words a player may read: a model's sentence with anything after its end is refused, an abbreviation's full stop no
// longer ends a sentence, and a report's line is always code's (paid.js).
// Version 5 (27 Dec 2026): no line of code's changed a word. The end of the model's own answer is dropped from its
// sentence before the rules read it; a capital word of the item's own and the plan's own company name are no stray
// ticker; and more short forms end no sentence (paid.js).
// Version 6 (the word round, 29 Dec 2026): no line of code's changed a word. A model's sentence is refused when it makes a
// forecast, gives advice, uses a word of value, gives a price view or speaks of the plan (sentenceClasses.js), and when it
// holds a line separator or a mark nobody can see.
export const PLAN_CHECK_WORDS_VERSION = 6;

/** A day in words against the check's own day; the day itself when it is not a date (never an empty blank). */
export const dayWordsOf = (day, night) => planDateWordsOf(day, night) ?? String(day ?? '');
/** A move as the lines say it: "+3.1" or "-9.4" (percent, one decimal). */
export const percentWordsOf = (move) => {
  const p = Math.round(move * 1000) / 10;
  return `${p > 0 ? '+' : p < 0 ? '-' : ''}${Math.abs(p).toFixed(1)}`;
};
export const dollarsOf = (n) => Number(n).toFixed(2);
export const periodWordsOf = (period, night) => (planDateWordsOf(period, night) ? `the period ending ${planDateWordsOf(period, night)}` : 'its latest period');
/**
 * The words in a date's place when a found page states no date. APPROVED as written by the founder on 23 Dec 2026
 * (the plan thread's page of that day, section 5). A headline from the vendor always carries its date; a page the one
 * search found may not. Without these words the item's line would end ", ."
 */
export const DATE_NOT_STATED_WORDS = 'date not stated';
const itemWordsOf = ({ title, source, publishedDate }, night) => `${title}, ${publicationNameOf(source)}, ${publishedDate === null || publishedDate === undefined || publishedDate === '' ? DATE_NOT_STATED_WORDS : dayWordsOf(publishedDate, night)}`;

/** The key of each line, in the founder's table's order. A result's line is recorded with its key. */
export const LINE_CODES = Object.freeze([
  'quiet', 'quiet_first', 'quiet_moved_nothing_found', 'quiet_moved_no_reading',
  'read_through_item', 'strained_item', 'strained_wrong_if_item', 'strained_date_passed', 'wrong_if_price',
  'gap_news', 'gap_figures', 'gap_prices', 'gap_budget', 'gap_paused', 'gap_reading',
  // the rulings on session 1, section 3, in its table's order
  'gap_news_short', 'gap_prices_short', 'gap_reading_short', 'price_test_stopped', 'price_test_not_run',
  'quiet_moved_no_reading_market', 'quiet_moved_no_reading_fund', 'quiet_moved_no_reading_alone',
  'quiet_moved_nothing_found_market', 'quiet_moved_nothing_found_fund', 'quiet_moved_nothing_found_alone',
  'read_through_report', 'strained_report', 'strained_wrong_if_report',
  'read_through_move', 'strained_move', 'strained_wrong_if_move',
  'back_to_holding',
]);

const movedOf = ({ symbol, move, day, night }) => `${symbol} moved ${percentWordsOf(move)}% on ${dayWordsOf(day, night)}.`;
const reportWordsOf = ({ symbol, day, night }) => `${symbol}'s earnings per share, reported ${dayWordsOf(day, night)}.`;
const NO_CAUSE = 'We found no public cause.';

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
  // a gap past its three brought-forward checks: its line without the last sentence (ruling 1 on session 1)
  gap_news_short: ({ symbol }) => `We could not read the news on ${symbol} for this check.`,
  gap_prices_short: ({ symbol }) => `The latest prices for ${symbol} are not in yet.`,
  gap_reading_short: () => 'This check could not finish its reading.',
  // the price test that cannot run, said once (ruling 2): a cause that lasts, and any other cause
  price_test_stopped: ({ symbol }) => `We can no longer test your price wrong-if on ${symbol}. A change to its shares means we cannot restate your level exactly.`,
  price_test_not_run: ({ symbol }) => `We could not test your price wrong-if on ${symbol} at this check.`,
  // a move with a part that is not stored: the line states the parts that are (ruling 2). `_market`: the fund's move
  // is not stored; `_fund`: the market's is not; `_alone`: neither is
  quiet_moved_no_reading_market: ({ symbol, move, marketMove, day, night }) => `${movedOf({ symbol, move, day, night })} The market moved ${percentWordsOf(marketMove)}%.`,
  quiet_moved_no_reading_fund: ({ symbol, move, fundMove, day, night }) => `${movedOf({ symbol, move, day, night })} Its sector fund moved ${percentWordsOf(fundMove)}%.`,
  quiet_moved_no_reading_alone: ({ symbol, move, day, night }) => movedOf({ symbol, move, day, night }),
  quiet_moved_nothing_found_market: ({ symbol, move, marketMove, day, night }) => `${movedOf({ symbol, move, day, night })} The market moved ${percentWordsOf(marketMove)}%. ${NO_CAUSE}`,
  quiet_moved_nothing_found_fund: ({ symbol, move, fundMove, day, night }) => `${movedOf({ symbol, move, day, night })} Its sector fund moved ${percentWordsOf(fundMove)}%. ${NO_CAUSE}`,
  quiet_moved_nothing_found_alone: ({ symbol, move, day, night }) => `${movedOf({ symbol, move, day, night })} ${NO_CAUSE}`,
  // a report's and a move's own fallback lines (ruling 3): {SYMBOL} in a report's line is the report's own symbol
  read_through_report: ({ symbol, day, night }) => `A new report may relate to your reason: ${reportWordsOf({ symbol, day, night })}`,
  strained_report: ({ symbol, day, night }) => `A new report may go against your reason: ${reportWordsOf({ symbol, day, night })}`,
  strained_wrong_if_report: ({ symbol, day, night }) => `A new report may match your wrong-if. It is not confirmed: ${reportWordsOf({ symbol, day, night })}`,
  read_through_move: ({ symbol, move, day, night }) => `A price move may relate to your reason: ${movedOf({ symbol, move, day, night })}`,
  strained_move: ({ symbol, move, day, night }) => `A price move may go against your reason: ${movedOf({ symbol, move, day, night })}`,
  strained_wrong_if_move: ({ symbol, move, day, night }) => `A price move may match your wrong-if. It is not confirmed: ${movedOf({ symbol, move, day, night })}`,
  // the check that returns a strained plan to holding after its calm checks (ruling 10). The line says "five": the
  // count is model.js CALM_CHECKS_TO_HOLDING, and lines.test.js holds the two together
  back_to_holding: ({ symbol }) => `Nothing new has gone against your reason on ${symbol} for five checks in a row.`,
});

/**
 * The lines that end "We will check again on the next market day." Each is said only for a gap that is still brought
 * forward, by a check whose next check IS on the next market day. Past its three checks a gap keeps its line without
 * that sentence (LINE_WITHOUT_PROMISE); a late report has no such line, because after its three checks it is standing
 * and no longer the result.
 */
export const LINES_PROMISING_NEXT_DAY = Object.freeze(['gap_news', 'gap_figures', 'gap_prices', 'gap_reading']);
export const LINE_WITHOUT_PROMISE = Object.freeze({ gap_news: 'gap_news_short', gap_prices: 'gap_prices_short', gap_reading: 'gap_reading_short' });

/** The "moved" lines: every key that states a move after a quiet check, so a check can tell its line is one. */
export const MOVED_LINES = Object.freeze([
  'quiet_moved_nothing_found', 'quiet_moved_no_reading',
  'quiet_moved_no_reading_market', 'quiet_moved_no_reading_fund', 'quiet_moved_no_reading_alone',
  'quiet_moved_nothing_found_market', 'quiet_moved_nothing_found_fund', 'quiet_moved_nothing_found_alone',
]);
/** The "moved" line for the parts that are stored: all three, the market only, the fund only, or the stock alone. */
export const movedLineCodeOf = ({ found, fundStored, marketStored }) => {
  const head = found ? 'quiet_moved_nothing_found' : 'quiet_moved_no_reading';
  return fundStored && marketStored ? head : marketStored ? `${head}_market` : fundStored ? `${head}_fund` : `${head}_alone`;
};
/** A finding's fallback line: by the finding (a read-through, a strained reading, a wrong-if claim) and by its thing. */
export const fallbackLineCodeOf = ({ verdict, kind }) => {
  const head = verdict === 'wrong_if_claim' ? 'strained_wrong_if' : verdict === 'strained' ? 'strained' : 'read_through';
  return `${head}_${kind === 'report' ? 'report' : kind === 'move' ? 'move' : 'item'}`;
};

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
