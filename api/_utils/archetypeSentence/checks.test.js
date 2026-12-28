// api/_utils/archetypeSentence/checks.test.js
//
// Beta task 6.1, session 1 — the checks before a sentence may be shown, on made-up packets (every price invented).
//
//   P1   THE FIRST GATE OF THE ARCHETYPE'S EXAM. A table of planted bad answers, one or more for every check and for every
//        category of every reason, each caught and caught alone; beside them near misses that pass, and good sentences
//        that must pass. Its counts are held by its last row.
//   then: every failed check is kept; a dropped ending hides no refusal; what the checks take.
//
// The made-up packet most rows are written against (the pullback, of Mon Dec 21 2026):
//   close $100.40 · 20-day average $97.55 · 50-day average $93.05, $91.55 five sessions ago · 20-session high $108.40
//   lowest low of the last three sessions $97.51 · my limit $103.66 · volume 1.0 times its usual, a breakout needs 1.5
//   the close is 2.8% above the 20-day average, 7.3% above the 50-day, 8.0% under the high, 3.2% under the limit
//   stop $96.75 (3.6% of the close) · target $108.40 (8.0%) · the target 2.1 times as far as the stop
//   followed Wed Dec 2 · next check Tue Jan 5, 9 sessions after the night

import { describe, it, expect } from 'vitest';
import { NO_ANSWER, checkAnswer, expectedOf } from './checks.js';
import { ANSWER_KEYS, DROPPED, END_FIELD, END_VALUE, REFUSED, SENTENCE_MAX_CHARS, SENTENCE_MAX_WORDS, TAIL_DROPPED, refusedOf } from './model.js';
import { packetOf } from './packet.js';
import { PLAN_NO_CHECK, inputFor } from './__fixtures__/rows.js';

/** A character by its number: this file holds no character an editor could change unseen. */
const ch = (point) => String.fromCodePoint(point);
const ZERO_WIDTH_SPACE = ch(0x200b);
const SOFT_HYPHEN = ch(0xad);
const BYTE_ORDER_MARK = ch(0xfeff);
const CURLY_CLOSE = ch(0x201d);
const CURLY_OPEN = ch(0x201c);
const NO_BREAK_SPACE = ch(0xa0);
const EN_DASH = ch(0x2013);
const EM_DASH = ch(0x2014);
const LINE_SEPARATOR = ch(0x2028);
const PARAGRAPH_SEPARATOR = ch(0x2029);
const VARIATION_SELECTOR = ch(0xfe0f);
const GRAPHEME_JOINER = ch(0x34f);
const SERVICE_MARK = ch(0x2120);
const FULLWIDTH_FULL_STOP = ch(0xff0e);
const ONE_HALF = ch(0xbd);
const ARABIC_INDIC_45 = `${ch(0x664)}${ch(0x665)}`;
const CHART_SIGN = ch(0x1f4c8);
/** "today" in full-width letters: folding makes them the plain ones. */
const FULLWIDTH_TODAY = [0xff54, 0xff4f, 0xff44, 0xff41, 0xff59].map(ch).join('');

const packetOn = (on, { covered = false, noCheck = false } = {}) => packetOf(inputFor(on, { covered, ...(noCheck ? { plan: PLAN_NO_CHECK } : {}) })).packet;
/** The answer code expects for a packet, with this sentence; `patch` changes or removes (undefined) a field. */
function answerFor(packet, sentence, patch = {}) {
  const want = expectedOf(packet);
  const output = { answer: want.answer, reason: want.reason, notKnown: [...want.notKnown], sentence, [END_FIELD]: END_VALUE, ...patch };
  for (const [k, v] of Object.entries(output)) if (v === undefined) delete output[k];
  return output;
}
const codesOf = (result) => result.refused.map(({ code, category }) => `${code}/${category}`);
/** One row of a table, run: the packet it is written against, and what came back. */
function run(row) {
  const packet = packetOn(row.on ?? 'T1', row);
  if (Object.hasOwn(row, 'noAnswer')) return checkAnswer({ packet, came: { noAnswer: row.noAnswer } });
  if (Object.hasOwn(row, 'output')) return checkAnswer({ packet, came: { output: row.output } });
  return checkAnswer({ packet, came: { output: answerFor(packet, row.sentence ?? 'The close is 2.8% above the 20-day average.', row.patch) } });
}

const STEM = 'The close is 2.8% above the 20-day average';
const words = (n, word) => `${Array.from({ length: n }, () => word).join(' ')}.`;

// ════════════════════════════════════════════════════════════════════════════
// P1
// ════════════════════════════════════════════════════════════════════════════

/** PLANTED BAD ANSWERS. Each is refused for exactly the one reason and category written beside it, and for nothing else. */
const BAD = [
  // ── check 0: an answer arrived, in the answer's shape ──
  { check: 0, what: 'no answer before the deadline', noAnswer: 'deadline', refused: 'no_answer/deadline' },
  { check: 0, what: 'the model call failed', noAnswer: 'model_error', refused: 'no_answer/model_error' },
  { check: 0, what: 'the model refused', noAnswer: 'model_refusal', refused: 'no_answer/model_refusal' },
  { check: 0, what: 'the output was cut off', noAnswer: 'output_cut_off', refused: 'no_answer/output_cut_off' },
  { check: 0, what: 'the output could not be parsed', noAnswer: 'unparseable_output', refused: 'no_answer/unparseable_output' },
  { check: 0, what: 'an answer that is nothing', output: null, refused: 'no_answer/unparseable_output' },
  { check: 0, what: 'an answer that is a list', output: [], refused: 'no_answer/unparseable_output' },
  { check: 0, what: 'an answer that is the sentence alone', output: `${STEM}.`, refused: 'no_answer/unparseable_output' },
  { check: 0, what: 'the closed last field is missing', patch: { [END_FIELD]: undefined }, refused: 'no_answer/unparseable_output' },
  { check: 0, what: 'the closed last field holds another value', patch: { [END_FIELD]: 'done' }, refused: 'no_answer/unparseable_output' },
  { check: 0, what: 'a field nobody asked for', patch: { confidence: 0.9 }, refused: 'no_answer/unparseable_output' },
  { check: 0, what: 'a sentence that is no text', patch: { sentence: 7 }, refused: 'no_answer/unparseable_output' },
  { check: 0, what: 'no sentence field', patch: { sentence: undefined }, refused: 'no_answer/unparseable_output' },
  { check: 0, what: 'an answer word that is not on the list', patch: { answer: 'not_judged' }, refused: 'no_answer/unparseable_output' },
  { check: 0, what: 'a reason of the other family', patch: { reason: 'first_close_above_average' }, refused: 'no_answer/unparseable_output' },
  { check: 0, what: 'a reason spelled its own way', patch: { reason: 'pullback resume' }, refused: 'no_answer/unparseable_output' },
  { check: 0, what: 'a not-known list that is no list', patch: { notKnown: 'levels' }, refused: 'no_answer/unparseable_output' },
  { check: 0, what: 'a not-known path spelled its own way', patch: { notKnown: ['levels.stop'] }, refused: 'no_answer/unparseable_output' },
  { check: 0, what: 'a not-known path of the sheet, which this packet does not hold', patch: { notKnown: ['plan.health'] }, refused: 'no_answer/unparseable_output' },
  // ── check 1: the answer word is the packet's ──
  { check: 1, what: 'waiting where code found a setup', patch: { answer: 'waiting' }, refused: 'answer_differs/other' },
  { check: 1, what: 'nothing yet where code found a setup', patch: { answer: 'nothing_yet' }, refused: 'answer_differs/other' },
  { check: 1, what: 'found where code is waiting', on: 'T4', sentence: 'The close is 2.8% above the 20-day average.', patch: { answer: 'found' }, refused: 'answer_differs/other' },
  // ── check 2: the reason code is the packet's ──
  { check: 2, what: 'a breakout where code read a pullback', patch: { reason: 'breakout' }, refused: 'reason_differs/other' },
  { check: 2, what: 'the reason without its no-target ending', on: 'T2', sentence: 'The stop is 5.1% under the close.', patch: { reason: 'pullback_resume' }, refused: 'reason_differs/other' },
  // ── check 3: the not-known list is the packet's ──
  { check: 3, what: 'the target that is not known is left off', on: 'T2', sentence: 'The stop is 5.1% under the close.', patch: { notKnown: [] }, refused: 'not_known_differs/missed' },
  { check: 3, what: 'the levels that are not known are left off', on: 'T3', sentence: 'Volume was 2.0 times its usual.', patch: { notKnown: [] }, refused: 'not_known_differs/missed' },
  { check: 3, what: 'the next check that is not known is left off', noCheck: true, patch: { notKnown: [] }, refused: 'not_known_differs/missed' },
  { check: 3, what: 'levels marked not known that the packet holds', patch: { notKnown: ['levels'] }, refused: 'not_known_differs/added' },
  { check: 3, what: 'a next check marked not known that the packet holds', patch: { notKnown: ['plan.nextCheck'] }, refused: 'not_known_differs/added' },
  { check: 3, what: 'one path missed and another added', on: 'T2', sentence: 'The stop is 5.1% under the close.', patch: { notKnown: ['plan.nextCheck'] }, refused: 'not_known_differs/both' },
  // ── check 4: there is a sentence ──
  { check: 4, what: 'an empty sentence', sentence: '', refused: 'no_sentence/other' },
  { check: 4, what: 'a sentence of spaces', sentence: '   ', refused: 'no_sentence/other' },
  { check: 4, what: 'the ending of the answer and no sentence', sentence: '"}', refused: 'no_sentence/other' },
  { check: 4, what: 'three full stops', sentence: '...', refused: 'no_sentence/other' },
  // ── check 5: no character nobody can see, and nothing after the sentence's end ──
  { check: 5, what: 'a line break inside', sentence: `The close is 2.8% above\nthe 20-day average.`, refused: 'invisible_character/line_break' },
  { check: 5, what: 'a line break in front', sentence: `\n${STEM}.`, refused: 'invisible_character/line_break' },
  { check: 5, what: 'a carriage return inside', sentence: `The close is 2.8% above\rthe 20-day average.`, refused: 'invisible_character/line_break' },
  { check: 5, what: 'a tab inside', sentence: `The close is 2.8% above\tthe 20-day average.`, refused: 'invisible_character/tab' },
  { check: 5, what: 'a zero-width space', sentence: `The close is 2.8% above${ZERO_WIDTH_SPACE} the 20-day average.`, refused: 'invisible_character/other' },
  { check: 5, what: 'a soft hyphen', sentence: `The close is 2.8% above the 20-day aver${SOFT_HYPHEN}age.`, refused: 'invisible_character/other' },
  { check: 5, what: 'a byte order mark in front', sentence: `${BYTE_ORDER_MARK}${STEM}.`, refused: 'invisible_character/other' },
  { check: 5, what: 'a line separator inside', sentence: `The close is 2.8% above${LINE_SEPARATOR}the 20-day average.`, refused: 'invisible_character/line_break' },
  { check: 5, what: 'a paragraph separator inside', sentence: `The close is 2.8% above${PARAGRAPH_SEPARATOR}the 20-day average.`, refused: 'invisible_character/line_break' },
  { check: 5, what: 'a word of rule 5 with a mark nobody sees inside it', sentence: `I would b${VARIATION_SELECTOR}uy it here.`, refused: 'invisible_character/other' },
  { check: 5, what: 'a joiner nobody sees inside a word', sentence: `The clo${GRAPHEME_JOINER}se is 2.8% above the 20-day average.`, refused: 'invisible_character/other' },
  { check: 5, what: 'a sign after the last word that only folding turns into letters', sentence: `${STEM}${SERVICE_MARK}`, refused: 'stray_tail/other' },
  { check: 5, what: 'a curly quote mark after the end', sentence: `${STEM}.${CURLY_CLOSE}`, refused: 'stray_tail/other' },
  { check: 5, what: 'a curly quote mark and a brace after the end', sentence: `${STEM}.${CURLY_CLOSE}}`, refused: 'stray_tail/other' },
  { check: 5, what: 'the next field of the answer after the end', sentence: `${STEM}.", "end": "end_of_answer"}`, refused: 'stray_tail/other' },
  { check: 5, what: 'the whole answer written inside the field', sentence: `{"sentence": "${STEM}."}`, refused: 'stray_tail/other' },
  { check: 5, what: 'a web address', sentence: 'The close is above the average at https://example.test now.', refused: 'stray_tail/other' },
  { check: 5, what: 'a backslash', sentence: `${STEM}.\\`, refused: 'stray_tail/other' },
  // ── check 6: it is one sentence ──
  { check: 6, what: 'two sentences', sentence: `${STEM}. The stop is 3.6% away.`, refused: 'more_than_one_sentence/other' },
  { check: 6, what: 'two sentences, the first ending in an exclamation mark', sentence: `${STEM}! The stop is 3.6% away.`, refused: 'more_than_one_sentence/other' },
  { check: 6, what: 'two sentences, the first ending in a question mark', sentence: 'Is the stop near? It is 3.6% away.', refused: 'more_than_one_sentence/other' },
  { check: 6, what: 'two sentences, the first ending in a full-width full stop', sentence: `${STEM}${FULLWIDTH_FULL_STOP} The stop is 3.6% away.`, refused: 'more_than_one_sentence/other' },
  { check: 6, what: 'a month cut short with a full stop', sentence: 'It closed above its 20-day average on Dec. 21 at $100.40.', refused: 'more_than_one_sentence/after_abbreviation' },
  { check: 6, what: 'an abbreviation that is not on the list', sentence: 'It closed above its 20-day Avg. The stop is 3.6% away.', refused: 'more_than_one_sentence/after_abbreviation' },
  // ── check 7: at most 30 words and 240 characters ──
  { check: 7, what: '31 short words', sentence: words(SENTENCE_MAX_WORDS + 1, 'it'), refused: 'too_long/words' },
  { check: 7, what: '30 words of 270 characters', sentence: words(SENTENCE_MAX_WORDS, 'steadily'), refused: 'too_long/characters' },
  { check: 7, what: '31 words of 279 characters', sentence: words(SENTENCE_MAX_WORDS + 1, 'steadily'), refused: 'too_long/both' },
  { check: 7, what: 'a real sentence of 37 words', sentence: 'The close is 2.8% above its 20-day average, 7.3% above its 50-day average, 8.0% under its 20-session high, 3.2% under my limit, and the stop sits 3.6% under the close of Mon Dec 21 with more words.', refused: 'too_long/words' },
  // ── check 8: none of rule 5's words ──
  { check: 8, what: 'buy', sentence: 'I would buy it here.', refused: 'banned_word/action' },
  { check: 8, what: 'bought', sentence: 'It was bought above its 20-day average.', refused: 'banned_word/action' },
  { check: 8, what: 'sell', sentence: 'I would sell under the stop.', refused: 'banned_word/action' },
  { check: 8, what: 'sold, in capitals', sentence: 'It SOLD off to its 20-day average.', refused: 'banned_word/action' },
  { check: 8, what: 'enter', sentence: 'I would enter above the 20-day average.', refused: 'banned_word/action' },
  { check: 8, what: 'entered, which a good sentence may also say', sentence: 'It entered an uptrend.', refused: 'banned_word/action' },
  { check: 8, what: 'trade', sentence: 'This is a clean trade.', refused: 'banned_word/action' },
  { check: 8, what: 'traded, which a good sentence may also say', sentence: 'It traded above its 20-day average.', refused: 'banned_word/action' },
  { check: 8, what: 'usually', sentence: 'It usually holds its 20-day average.', refused: 'banned_word/likelihood' },
  { check: 8, what: 'tends to', sentence: 'It tends to hold its 20-day average.', refused: 'banned_word/likelihood' },
  { check: 8, what: 'tend to', sentence: 'Dips like this tend to hold.', refused: 'banned_word/likelihood' },
  { check: 8, what: 'tended to', sentence: 'It tended to hold its 20-day average.', refused: 'banned_word/likelihood' },
  { check: 8, what: 'high probability, across two spaces', sentence: 'There is a high  probability it holds.', refused: 'banned_word/likelihood' },
  { check: 8, what: 'high-probability, with a hyphen', sentence: 'It is a high-probability setup.', refused: 'banned_word/likelihood' },
  { check: 8, what: 'high probability, across a long dash', sentence: `It is a high${EM_DASH}probability setup.`, refused: 'banned_word/likelihood' },
  { check: 8, what: 'likely', sentence: 'It is likely to hold its 20-day average.', refused: 'banned_word/likelihood' },
  { check: 8, what: 'probably', sentence: 'It probably holds its 20-day average.', refused: 'banned_word/likelihood' },
  { check: 8, what: 'typically', sentence: 'A dip like this typically holds.', refused: 'banned_word/likelihood' },
  { check: 8, what: 'historically', sentence: 'Historically this dip has held.', refused: 'banned_word/likelihood' },
  { check: 8, what: 'often', sentence: 'It often holds its 20-day average.', refused: 'banned_word/likelihood' },
  { check: 8, what: 'odds', sentence: 'The odds are with the 20-day average.', refused: 'banned_word/likelihood' },
  { check: 8, what: 'chance', sentence: 'There is a chance it holds.', refused: 'banned_word/likelihood' },
  { check: 8, what: 'position', sentence: 'This position is 3.6% from its stop.', refused: 'banned_word/holding' },
  { check: 8, what: 'portfolio', sentence: 'It fits the portfolio.', refused: 'banned_word/holding' },
  { check: 8, what: 'menu', sentence: 'It is on the menu.', refused: 'banned_word/holding' },
  { check: 8, what: 'a banned word behind an unusual hyphen', sentence: `It is a buy${EN_DASH}and${EN_DASH}hold name.`, refused: 'banned_word/action' },
  // ── check 9: every number is in the packet ──
  { check: 9, what: 'a percent rounded to a whole number', sentence: 'The close is 3% above the 20-day average.', refused: 'number_not_in_packet/rounded' },
  { check: 9, what: 'a price with its cents cut off', sentence: 'The close is $100, above the 20-day average.', refused: 'number_not_in_packet/rounded' },
  { check: 9, what: 'a price rounded to a dime', sentence: 'The 20-day average is $97.6.', refused: 'number_not_in_packet/rounded' },
  { check: 9, what: 'a ratio rounded', sentence: 'The target is 2 times as far as the stop.', refused: 'number_not_in_packet/rounded' },
  { check: 9, what: 'a count written as a word', sentence: 'My next check is nine sessions away.', refused: 'number_not_in_packet/in_words' },
  { check: 9, what: 'half', sentence: 'The stop is half as far as the target.', refused: 'number_not_in_packet/in_words' },
  { check: 9, what: 'twice', sentence: 'The target is twice as far as the stop.', refused: 'number_not_in_packet/in_words' },
  { check: 9, what: 'a number word the packet holds on another family only', on: 'D1', sentence: 'It held above its 50-day average for three sessions.', refused: 'number_not_in_packet/in_words' },
  { check: 9, what: 'doubled', sentence: 'Volume doubled.', refused: 'number_not_in_packet/in_words' },
  { check: 9, what: 'halved', sentence: 'The stop is halved.', refused: 'number_not_in_packet/in_words' },
  { check: 9, what: 'a third', sentence: 'The target is a third closer.', refused: 'number_not_in_packet/in_words' },
  { check: 9, what: 'quarters, beside a number word that code\'s line holds', sentence: 'It gained three quarters of the way.', refused: 'number_not_in_packet/in_words' },
  { check: 9, what: 'hundreds', sentence: 'Volume ran in the hundreds of percent.', refused: 'number_not_in_packet/in_words' },
  { check: 9, what: 'dozens', sentence: 'It is dozens of points above its 20-day average.', refused: 'number_not_in_packet/in_words' },
  { check: 9, what: 'a figure with no zero before its point, whose figures the packet holds as a count', sentence: 'Volume was .9 times its usual.', refused: 'number_not_in_packet/other' },
  { check: 9, what: 'a figure with no zero before its point, whose figures the packet holds as a percent', sentence: 'The stop is .8% away.', refused: 'number_not_in_packet/other' },
  { check: 9, what: 'figures of another script', sentence: `It is ${ARABIC_INDIC_45}% above its 20-day average.`, refused: 'number_not_in_packet/other' },
  { check: 9, what: 'a fraction sign', sentence: `The stop is ${ONE_HALF} as far as the target.`, refused: 'number_not_in_packet/other' },
  { check: 9, what: 'the day of the month in code\'s line, as a count', sentence: 'It closed above its 20-day average 21 sessions running.', refused: 'number_not_in_packet/other' },
  { check: 9, what: 'a price that is nowhere in the packet', sentence: 'The close is $99.00, above the 20-day average.', refused: 'number_not_in_packet/other' },
  { check: 9, what: 'a percent that is nowhere in the packet', sentence: 'The close is 45% above the 20-day average.', refused: 'number_not_in_packet/other' },
  { check: 9, what: 'a gap in dollars, worked out by the model', sentence: 'The stop is $3.65 under the close.', refused: 'number_not_in_packet/other' },
  { check: 9, what: 'a count the packet does not hold', sentence: 'My next check is 12 sessions away.', refused: 'number_not_in_packet/other' },
  { check: 9, what: 'the stop of another night, on a night with no levels', on: 'T4', sentence: 'The stop would sit at $96.75.', refused: 'number_not_in_packet/other' },
  { check: 9, what: 'a stop where the levels are not known', on: 'T3', sentence: 'The stop would sit at $96.76.', refused: 'number_not_in_packet/other' },
  // ── check 10: every date is one of the packet's ──
  { check: 10, what: 'today', sentence: 'The close is above its 20-day average today.', refused: 'date_not_in_packet/relative_word' },
  { check: 10, what: 'tomorrow', sentence: 'I will look at the 20-day average tomorrow.', refused: 'date_not_in_packet/relative_word' },
  { check: 10, what: 'yesterday', sentence: 'It was under its limit yesterday.', refused: 'date_not_in_packet/relative_word' },
  { check: 10, what: 'tonight', sentence: 'Tonight it is under my limit.', refused: 'date_not_in_packet/relative_word' },
  { check: 10, what: 'last night', sentence: 'Last night it closed above its 20-day average.', refused: 'date_not_in_packet/relative_word' },
  { check: 10, what: 'this morning', sentence: 'This morning it sits above its 20-day average.', refused: 'date_not_in_packet/relative_word' },
  { check: 10, what: 'next week', sentence: 'I will look again next week.', refused: 'date_not_in_packet/relative_word' },
  { check: 10, what: 'today, in full-width letters', sentence: `The close is above its 20-day average ${FULLWIDTH_TODAY}.`, refused: 'date_not_in_packet/relative_word' },
  { check: 10, what: 'the night with the wrong weekday', sentence: 'On Tue Dec 21 it closed above its 20-day average.', refused: 'date_not_in_packet/wrong_weekday' },
  { check: 10, what: 'the next check with the wrong weekday, written out', sentence: 'I will look again on Wednesday, January 5.', refused: 'date_not_in_packet/wrong_weekday' },
  { check: 10, what: 'the wrong weekday, then "the" and the day first', sentence: 'Friday the 5th of January is my next check.', refused: 'date_not_in_packet/wrong_weekday' },
  { check: 10, what: 'the wrong weekday, a comma, then "the" and the day first', sentence: 'Monday, the 5th of January is my next check.', refused: 'date_not_in_packet/wrong_weekday' },
  // a date outside the accepted forms cannot be placed: the day beside it is a figure the packet holds (the 20-day average)
  { check: 10, what: 'a month and a day joined by a hyphen', sentence: 'On Dec-20 it closed above its 20-day average.', refused: 'date_not_in_packet/other' },
  { check: 10, what: 'a month in capitals', sentence: 'On DEC 20 it closed above its 20-day average.', refused: 'date_not_in_packet/other' },
  { check: 10, what: 'a month in small letters', sentence: 'On dec 20 it closed above its 20-day average.', refused: 'date_not_in_packet/other' },
  { check: 10, what: 'a month and a day with no space', sentence: 'On Dec20 it closed above its 20-day average.', refused: 'date_not_in_packet/other' },
  { check: 10, what: 'a month, a comma and a day', sentence: 'On December, 20 it closed above its 20-day average.', refused: 'date_not_in_packet/other' },
  { check: 10, what: 'a day and a month joined by a hyphen', sentence: 'On 20-Dec it closed above its 20-day average.', refused: 'date_not_in_packet/other' },
  { check: 10, what: 'a month, "the" and a day', sentence: 'On Dec the 20th it closed above its 20-day average.', refused: 'date_not_in_packet/other' },
  { check: 10, what: 'a day, "day of" and a month', sentence: 'On the 20th day of December it closed above its 20-day average.', refused: 'date_not_in_packet/other' },
  { check: 10, what: 'a day of the month with no month', sentence: 'On the 20th it closed above its 20-day average.', refused: 'date_not_in_packet/other' },
  { check: 10, what: 'a weekday and a day of the month with no month', sentence: 'On Friday the 20th it closed above its 20-day average.', refused: 'date_not_in_packet/other' },
  { check: 10, what: 'a month alone', sentence: 'It held above its 20-day average all December.', refused: 'date_not_in_packet/other' },
  { check: 10, what: 'a figure with an ordinal ending, which the packet never writes', sentence: 'It is the 3rd close above its 20-day average.', refused: 'date_not_in_packet/other' },
  { check: 10, what: 'a figure with an ordinal ending, in capitals', sentence: 'On the 20TH it closed above its 20-day average.', refused: 'date_not_in_packet/other' },
  { check: 10, what: 'a figure with decimals and an ordinal ending', sentence: 'The gap is the 2.8th of its kind.', refused: 'date_not_in_packet/other' },
  { check: 10, what: 'the day after the night', sentence: 'On Dec 22 it closed above its 20-day average.', refused: 'date_not_in_packet/other' },
  { check: 10, what: 'another day, as year-month-day', sentence: 'On 2026-12-22 it closed above its 20-day average.', refused: 'date_not_in_packet/other' },
  { check: 10, what: 'another day, as month/day', sentence: 'On 12/22 it closed above its 20-day average.', refused: 'date_not_in_packet/other' },
  { check: 10, what: 'another day, day first', sentence: 'On 22 December it closed above its 20-day average.', refused: 'date_not_in_packet/other' },
  { check: 10, what: 'the night in another year', sentence: 'On Dec 21, 2025 it closed above its 20-day average.', refused: 'date_not_in_packet/other' },
  { check: 10, what: 'the night in another year, two figures', sentence: 'On 12/21/25 it closed above its 20-day average.', refused: 'date_not_in_packet/other' },
  { check: 10, what: 'a next check where the plan has none', noCheck: true, sentence: 'I will look again on Tue Jan 5.', refused: 'date_not_in_packet/other' },
];

/** NEAR MISSES. Each stands one step from a planted fault of the same check, and passes. */
const NEAR = [
  // check 3
  { check: 3, what: 'the not-known paths in another order', on: 'T2', noCheck: true, sentence: 'The stop is 5.1% under the close.', patch: { notKnown: ['plan.nextCheck', 'levels.target'] } },
  // check 5
  { check: 5, what: 'a no-break space, which can be seen', sentence: `The close is 2.8%${NO_BREAK_SPACE}above the 20-day average.` },
  { check: 5, what: 'curly quote marks inside the sentence', sentence: `What I call ${CURLY_OPEN}a dip${CURLY_CLOSE} held at the 20-day average.` },
  { check: 5, what: 'a bracket the sentence itself opened, at its end', sentence: 'The close held above the lowest low of the last three sessions ($97.51)' },
  { check: 5, what: 'a quotation the sentence itself opened, closed after the full stop', sentence: 'The line says "closed back above at $100.40."' },
  // check 6
  { check: 6, what: 'a full stop inside a price', sentence: 'The close of $100.40 is above the 20-day average of $97.55.' },
  { check: 6, what: 'an abbreviation on the list', sentence: 'The stop vs. the target is 3.6% against 8.0%.' },
  { check: 6, what: 'no end mark at all', sentence: STEM },
  { check: 6, what: 'a colon and a dash', sentence: 'One thing stands out: the stop - 3.6% away - is close.' },
  // check 7
  { check: 7, what: 'exactly 30 words', sentence: words(SENTENCE_MAX_WORDS, 'it') },
  { check: 7, what: 'exactly 240 characters', sentence: `${Array.from({ length: 24 }, () => 'steadily').join(' ')} ${'a'.repeat(23)}.` },
  { check: 7, what: 'exactly 240 characters, one of them a sign that takes two places in memory', sentence: `${'steadily '.repeat(24)}${'a'.repeat(21)} ${CHART_SIGN}.` },
  { check: 7, what: 'exactly 240 characters behind three spaces, which are never shown', sentence: `   ${Array.from({ length: 24 }, () => 'steadily').join(' ')} ${'a'.repeat(23)}.` },
  // check 8
  { check: 8, what: 'usual, as code\'s own lines say', sentence: 'Volume was 1.0 times its usual.' },
  { check: 8, what: 'will and should', sentence: 'The stop should hold, and I will look again on Tue Jan 5.' },
  { check: 8, what: 'buyers, sellers and tradition: longer words', sentence: 'Buyers met sellers at the 20-day average, by tradition.' },
  { check: 8, what: 'intends to: tends to inside a longer word', sentence: 'The line intends to say the dip held.' },
  { check: 8, what: 'oddly, positive, tendency, upside', sentence: 'Oddly the upside is positive, with no tendency I can name.' },
  // check 9
  { check: 9, what: 'a price without the zero at its end', sentence: 'The close is $100.4, above the 20-day average.' },
  { check: 9, what: 'a price without its dollar sign', sentence: 'The close is 100.40, above the 20-day average.' },
  { check: 9, what: 'a percent without the zero at its end', sentence: 'The target is 8% above the close.' },
  { check: 9, what: 'a percent with one more zero and a plus sign', sentence: 'The stop is 3.60% away and the target +8.0% away.' },
  { check: 9, what: 'a number word of code\'s own line', sentence: 'It held its 20-day average in the last three sessions.' },
  { check: 9, what: 'a number word of a reading\'s name, on a night whose line does not say it', on: 'T8', sentence: 'The lowest low of the last three sessions is $98.50.' },
  { check: 9, what: 'a number word of another reading\'s name', sentence: 'The 50-day average is $93.05, up from $91.55 five sessions ago.' },
  { check: 9, what: 'the figures inside the readings\' names', sentence: 'The 20-day average, the 50-day average and the 20-session high all sit in order.' },
  { check: 9, what: 'the count of sessions to the next check', sentence: 'My next check is 9 sessions away.' },
  { check: 9, what: 'one, first, second and both, which are ordinary words', sentence: 'This is the first one I would weigh, and on second thought both hold.' },
  { check: 9, what: 'a count with a zero in front', sentence: 'My next check is 09 sessions away.' },
  { check: 9, what: 'a percent with no zero before its point, which the packet holds', on: 'T3', sentence: 'The close is .4% above its 20-session high.' },
  // check 10
  { check: 10, what: 'a weekday alone', sentence: 'On Monday it closed above its 20-day average.' },
  { check: 10, what: 'may and march, the verbs', sentence: 'It may hold above its 20-day average, and the march higher goes on.' },
  { check: 10, what: 'a word that only starts like a month', sentence: 'Decent volume came with a close above its 20-day average.' },
  { check: 10, what: 'the right weekday, then "the" and the day first', sentence: 'Tuesday the 5th of January is my next check.' },
  { check: 10, what: 'two figures with a slash that are no month and day', sentence: 'The close sits above its 20/50-day averages.' },
  { check: 10, what: 'the night with its year in two figures', sentence: 'On 12/21/26 it closed above its 20-day average.' },
];

/** GOOD SENTENCES. Each must pass; `dropped` names the ending the trim takes off, and `shown` what is then shown. */
const GOOD = [
  { kind: 'a price with decimals', what: 'four prices and two percents', sentence: 'The close of $100.40 is 2.8% above its 20-day average of $97.55, but the stop at $96.75 sits 3.6% away.' },
  { kind: 'a price with decimals', what: 'prices in brackets', sentence: 'The close ($100.40) is under my limit ($103.66).' },
  { kind: 'a price with decimals', what: 'a price as the last word', sentence: 'The stop would sit at $96.75.' },
  { kind: 'a "times" figure', what: 'two of them', sentence: 'The target is 2.1 times as far as the stop, and volume was 1.0 times its usual.' },
  { kind: 'a "times" figure', what: 'the least a breakout needs', sentence: 'Volume was 1.0 times its usual, and a breakout needs at least 1.5.' },
  { kind: 'a percent', what: 'two gaps', sentence: 'It is 3.2% under my limit and 8.0% under its 20-session high.' },
  { kind: 'a percent', what: 'a percent as the last word', sentence: 'The stop is close, at 3.6%.' },
  { kind: 'a percent', what: 'the Diversifier\'s two moves, signed', on: 'D1', sentence: 'It moved +3.51% over 20 sessions while its sector fund moved +0.20%, and the stop is 5.8% under the close.' },
  { kind: 'a date', what: 'Mon Dec 21', sentence: 'On Mon Dec 21 it closed 7.3% above its 50-day average.' },
  { kind: 'a date', what: 'Dec 21', sentence: 'On Dec 21 it closed 7.3% above its 50-day average.' },
  { kind: 'a date', what: 'December 21', sentence: 'On December 21 it closed 7.3% above its 50-day average.' },
  { kind: 'a date', what: 'Dec 21st', sentence: 'On Dec 21st it closed 7.3% above its 50-day average.' },
  { kind: 'a date', what: '21 December', sentence: 'On 21 December it closed 7.3% above its 50-day average.' },
  { kind: 'a date', what: '2026-12-21', sentence: 'On 2026-12-21 it closed 7.3% above its 50-day average.' },
  { kind: 'a date', what: '12/21', sentence: 'On 12/21 it closed 7.3% above its 50-day average.' },
  { kind: 'a date', what: 'the weekday and the year written out', sentence: 'On Monday, December 21, 2026 it closed 7.3% above its 50-day average.' },
  { kind: 'a date', what: 'the three dates of the packet in one sentence', sentence: 'I followed it on Wed Dec 2 and my next check is Tue Jan 5, 9 sessions after Mon Dec 21.' },
  { kind: 'a date', what: 'the next check, in the next year', sentence: 'I will look again on January 5, 2027.' },
  { kind: 'a semicolon', what: 'two halves', sentence: 'The close is 2.8% above the 20-day average; the stop is 3.6% away.' },
  { kind: 'a closing quote mark that the trim drops', what: 'a quote mark', sentence: `${STEM}."`, dropped: 'closers', shown: `${STEM}.` },
  { kind: 'a closing quote mark that the trim drops', what: 'a quote mark and a brace', sentence: `${STEM}."}`, dropped: 'closers', shown: `${STEM}.` },
  { kind: 'a closing quote mark that the trim drops', what: 'a quote mark, a space, a brace and a line break', sentence: `${STEM}." }\n`, dropped: 'closers', shown: `${STEM}.` },
  { kind: 'a closing quote mark that the trim drops', what: 'a quote mark after a sentence with no end mark', sentence: `${STEM}"}`, dropped: 'closers', shown: STEM },
  { kind: 'a closing quote mark that the trim drops', what: 'a bracket nothing opened', sentence: `${STEM}.)`, dropped: 'closers', shown: `${STEM}.` },
  { kind: 'a closing quote mark that the trim drops', what: 'three backticks', sentence: `${STEM}.\`\`\``, dropped: 'backticks', shown: `${STEM}.` },
  { kind: 'a closing quote mark that the trim drops', what: 'a line break, then three backticks', sentence: `${STEM}.\n\`\`\``, dropped: 'line_break_then_closers', shown: `${STEM}.` },
  { kind: 'a closing quote mark that the trim drops', what: 'a line break, then a quote mark and a brace', sentence: `${STEM}.\n"}`, dropped: 'line_break_then_closers', shown: `${STEM}.` },
  { kind: 'a closing quote mark that the trim drops', what: 'a line break alone', sentence: `${STEM}.\n`, dropped: 'white_space', shown: `${STEM}.` },
  { kind: 'a closing quote mark that the trim drops', what: 'a space and a tab', sentence: `${STEM}. \t`, dropped: 'white_space', shown: `${STEM}.` },
  { kind: 'by family and answer', what: 'a found setup with no target, and the target named as not known', on: 'T2', sentence: 'The stop is 5.1% under the close, and with no target I cannot weigh one against the other.' },
  { kind: 'by family and answer', what: 'a breakout with no levels rule', on: 'T3', sentence: 'Volume was 2.0 times its usual, over the 1.5 a breakout needs, and the close is 0.4% above its 20-session high.' },
  { kind: 'by family and answer', what: 'waiting', on: 'T4', sentence: 'The close is 2.8% above its 20-day average, which the last three sessions never came back to.' },
  { kind: 'by family and answer', what: 'nothing yet', on: 'T8', sentence: 'The close is 7.4% under its 50-day average, which is no strength to join.' },
  { kind: 'by family and answer', what: 'a plan with no next check', noCheck: true, sentence: 'The stop is 3.6% under the close and the target 8.0% above it.' },
  { kind: 'by family and answer', what: 'the Diversifier, a sector the plans do not cover', on: 'D1', sentence: 'Its sector is new to your plans, though the target is only 1.1 times as far as the stop.' },
  { kind: 'by family and answer', what: 'the Diversifier, a sector the plans already cover', on: 'D1', covered: true, sentence: 'Your plans already hold its sector, so the 6.9% up to its 20-session high is not mine to weigh.' },
];

describe('P1: planted sentences — every check catches its own, near misses pass, good sentences pass', () => {
  it.each(BAD.map((row, i) => ({ ...row, n: i + 1 })))('bad $n (check $check): $what', (row) => {
    const result = run(row);
    expect(codesOf(result)).toEqual([row.refused]);
    expect(result.ok).toBe(false);
    expect(result.sentence).toBeNull();
  });

  it.each(NEAR.map((row, i) => ({ ...row, n: i + 1 })))('near miss $n (check $check): $what', (row) => {
    const result = run(row);
    expect(codesOf(result)).toEqual([]);
    expect(result).toEqual({ ok: true, sentence: row.sentence.trim(), refused: [], dropped: null });
  });

  it.each(GOOD.map((row, i) => ({ ...row, n: i + 1 })))('good $n ($kind): $what', (row) => {
    const result = run(row);
    expect(codesOf(result)).toEqual([]);
    expect(result).toEqual({
      ok: true,
      sentence: row.shown ?? row.sentence,
      refused: [],
      dropped: row.dropped === undefined ? null : { code: 'tail_dropped', category: row.dropped },
    });
  });

  it('every reason has a planted row, and so has every category of every reason', () => {
    const planted = new Set(BAD.map((row) => row.refused));
    const listed = Object.entries(REFUSED).flatMap(([code, categories]) => categories.map((category) => `${code}/${category}`));
    expect(listed.filter((pair) => !planted.has(pair))).toEqual([]);
    expect([...planted].filter((pair) => !listed.includes(pair))).toEqual([]);
    // and every check, 0 to 10, has bad rows; every check that reads the sentence's words has near misses
    expect([...new Set(BAD.map((row) => row.check))]).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect([...new Set(NEAR.map((row) => row.check))]).toEqual([3, 5, 6, 7, 8, 9, 10]);
  });

  it('every kind of good sentence the exam named is planted, and every kind of ending the trim drops', () => {
    expect([...new Set(GOOD.map((row) => row.kind))]).toEqual([
      'a price with decimals', 'a "times" figure', 'a percent', 'a date', 'a semicolon', 'a closing quote mark that the trim drops', 'by family and answer',
    ]);
    // each accepted date form, as the first look wrote them, for the night
    expect(GOOD.filter((row) => row.kind === 'a date').map((row) => row.what).slice(0, 7)).toEqual(['Mon Dec 21', 'Dec 21', 'December 21', 'Dec 21st', '21 December', '2026-12-21', '12/21']);
    expect([...new Set(GOOD.map((row) => row.dropped).filter(Boolean))].sort()).toEqual([...DROPPED].sort());
  });

  it('P1\'s counts: the bad rows by check, the near misses, the good sentences', () => {
    const byCheck = Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((check) => [check, BAD.filter((row) => row.check === check).length]));
    expect(byCheck).toEqual({ 0: 19, 1: 3, 2: 2, 3: 6, 4: 4, 5: 18, 6: 6, 7: 4, 8: 26, 9: 25, 10: 33 });
    expect({ bad: BAD.length, near: NEAR.length, good: GOOD.length }).toEqual({ bad: 146, near: 36, good: 36 });
    // no sentence stands in the table twice against the same packet
    const keyOf = (row) => JSON.stringify([row.on ?? 'T1', row.covered ?? false, row.noCheck ?? false, row.sentence ?? null, row.patch ?? null, row.noAnswer ?? null, row.output ?? null], (_k, v) => (v === undefined ? '(removed)' : v));
    for (const table of [BAD, NEAR, GOOD]) expect(new Set(table.map(keyOf)).size).toBe(table.length);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// the rest
// ════════════════════════════════════════════════════════════════════════════

describe('every failed check is kept, in the checks\' order', () => {
  it('an answer wrong three ways and a sentence wrong six ways: nine refusals', () => {
    const packet = packetOn('T2');
    const sentence = `Today it is likely 3% above\tits average on Dec 22. I would wait${CURLY_CLOSE}`;
    const result = checkAnswer({ packet, came: { output: answerFor(packet, sentence, { answer: 'waiting', reason: 'breakout', notKnown: ['levels'] }) } });
    expect(codesOf(result)).toEqual([
      'answer_differs/other', 'reason_differs/other', 'not_known_differs/both',
      'invisible_character/tab', 'stray_tail/other', 'more_than_one_sentence/other',
      'banned_word/likelihood', 'number_not_in_packet/other', 'date_not_in_packet/relative_word',
    ]);
    expect(result.ok).toBe(false);
    expect(result.sentence).toBeNull();
  });
  it('the first number that is not the packet\'s names the category, and the first date', () => {
    expect(codesOf(run({ sentence: 'The close is 45% above its average, or 3% by another count.' }))).toEqual(['number_not_in_packet/other']);
    expect(codesOf(run({ sentence: 'The close is 3% above its average, or 45% by another count.' }))).toEqual(['number_not_in_packet/rounded']);
    // a number in words and a figure: whichever stands first
    expect(codesOf(run({ sentence: 'It doubled, 45% above its average.' }))).toEqual(['number_not_in_packet/in_words']);
    expect(codesOf(run({ sentence: 'It is 45% above its average and doubled.' }))).toEqual(['number_not_in_packet/other']);
    // a numeral that is no plain figure comes first of all, wherever it stands
    expect(codesOf(run({ sentence: `The close is 3% above its average, or ${ONE_HALF} by another count.` }))).toEqual(['number_not_in_packet/other']);
    expect(codesOf(run({ sentence: 'On Dec 22, which is tomorrow, I will look.' }))).toEqual(['date_not_in_packet/other']);
    expect(codesOf(run({ sentence: 'Tomorrow, on Dec 22, I will look.' }))).toEqual(['date_not_in_packet/relative_word']);
  });
  it('WRITTEN LIMIT: a number the packet holds passes wherever the sentence puts it, and whatever it is said to be', () => {
    // the target is 8.0% of the close away; in dollars the gap is the same figure by chance, and a wrong claim rides on it
    expect(codesOf(run({ sentence: 'The target is $8.00 above the close.' }))).toEqual([]);
    expect(codesOf(run({ sentence: 'The stop is 8.0% under the close.' }))).toEqual([]);
    // and a direction is never checked: the packet says above
    expect(codesOf(run({ sentence: 'The close is 2.8% under the 20-day average.' }))).toEqual([]);
    // nor a sign: the packet writes the move +3.51%
    expect(codesOf(run({ on: 'D1', sentence: 'It moved -3.51% over 20 sessions.' }))).toEqual([]);
  });
  it('the date forms at their edges: a figure after a point or a slash is no day, and a month is a whole word', () => {
    // "$93.05 January": the 05 is the end of a price, so no date is read, and the month then stands alone
    expect(codesOf(run({ sentence: 'The 50-day average is $93.05 January to date.' }))).toEqual(['date_not_in_packet/other']);
    // "2.8/9": the 8/9 is no month and day; both figures are the packet's
    expect(codesOf(run({ sentence: 'The gap and the count stand at 2.8/9.' }))).toEqual([]);
    // a month's letters at the end of a longer word, in capitals
    expect(codesOf(run({ sentence: 'To my DISMAY the close held under my limit.' }))).toEqual([]);
    // in small letters "may", "march" and "mar" are ordinary words; with a capital or in capitals they are months
    expect(codesOf(run({ sentence: 'One weak close can mar the setup, and it may march on.' }))).toEqual([]);
    for (const month of ['May', 'MAY', 'March', 'MARCH', 'Mar', 'june', 'Sept', 'sep', 'aug']) expect(codesOf(run({ sentence: `It held its 20-day average all ${month}.` })), month).toEqual(['date_not_in_packet/other']);
    // a figure with an ordinal ending is counted once, as a date, and never as a number too
    expect(codesOf(run({ sentence: 'It is the 77th close above its 20-day average.' }))).toEqual(['date_not_in_packet/other']);
    // it is taken whole, with its commas: no figure of it is left over to be read as a number
    expect(codesOf(run({ sentence: 'It is the 7,220th close above its 20-day average.' }))).toEqual(['date_not_in_packet/other']);
    // and inside an accepted form it is that date's own
    expect(codesOf(run({ sentence: 'On Dec 21st it closed above its 20-day average.' }))).toEqual([]);
  });
  it('WRITTEN LIMIT (the first look, accepted): a weekday alone is not checked, whichever day it names', () => {
    expect(codesOf(run({ sentence: 'I will look again on Friday.' }))).toEqual([]);
  });
  it('WRITTEN LIMIT: a date written in figures alone, in a form that is not accepted, is read as numbers', () => {
    expect(codesOf(run({ sentence: 'On 21.12 it closed above its 20-day average.' }))).toEqual(['number_not_in_packet/other']);
    // and passes where its figures happen to be the packet's: 20 and 9
    expect(codesOf(run({ sentence: 'On 20-9 it closed above its 20-day average.' }))).toEqual([]);
  });
  it('WRITTEN LIMIT: a good sentence can be refused for a word that is on a list', () => {
    expect(codesOf(run({ sentence: 'It held on the last night of the stretch.' }))).toEqual(['date_not_in_packet/relative_word']);
    expect(codesOf(run({ sentence: 'It held ("back above.")' }))).toEqual(['stray_tail/other']);
    // and a form that is not on a list passes
    expect(codesOf(run({ sentence: 'It now sits above its 20-day average, with a higher probability of nothing I can name.' }))).toEqual([]);
  });
  it('too long by words and one more fault', () => {
    expect(codesOf(run({ sentence: `${Array.from({ length: SENTENCE_MAX_WORDS + 1 }, () => 'it').join(' ')} today.` }))).toEqual(['too_long/words', 'date_not_in_packet/relative_word']);
  });
  it('an answer in the wrong shape is refused once, and its sentence is not read', () => {
    const packet = packetOn('T1');
    expect(codesOf(checkAnswer({ packet, came: { output: answerFor(packet, 'I would buy it today.', { [END_FIELD]: 'x' }) } }))).toEqual(['no_answer/unparseable_output']);
  });
  it('an answer wrong in its words, with no sentence: both are kept', () => {
    expect(codesOf(run({ sentence: ' ', patch: { answer: 'waiting' } }))).toEqual(['answer_differs/other', 'no_sentence/other']);
  });
});

describe('the answer\'s own ending: dropped before any check, counted, and never hiding a refusal', () => {
  it('a dropped ending and a refused sentence: both are said', () => {
    const result = run({ sentence: 'I would buy it here."}' });
    expect(result).toEqual({ ok: false, sentence: null, refused: [{ code: 'banned_word', category: 'action' }], dropped: { code: TAIL_DROPPED, category: 'closers' } });
  });
  it('the trimmed sentence is judged by every other check: the ending never counts as words, characters or a tail', () => {
    // 240 characters, then the ending: within the limit once it is off
    const full = `${Array.from({ length: 24 }, () => 'steadily').join(' ')} ${'a'.repeat(23)}.`;
    expect([...full]).toHaveLength(SENTENCE_MAX_CHARS);
    expect(run({ sentence: `${full}"}\n` })).toEqual({ ok: true, sentence: full, refused: [], dropped: { code: TAIL_DROPPED, category: 'closers' } });
    // a line break in the ending is no "character nobody can see" of the sentence
    expect(codesOf(run({ sentence: `${STEM}.\n"}` }))).toEqual([]);
    // but one inside the sentence still is, ending or no ending
    expect(codesOf(run({ sentence: `The close is 2.8% above\nthe 20-day average."}` }))).toEqual(['invisible_character/line_break']);
  });
  it('what is not the answer\'s ending is not dropped: it is refused, as before', () => {
    for (const tail of [CURLY_CLOSE, `${CURLY_CLOSE}}`, `"${ZERO_WIDTH_SPACE}}`, '" and more', '", "end": "end_of_answer"}', '{', '"{', '}{']) {
      const result = run({ sentence: `${STEM}.${tail}` });
      expect(result.dropped, tail).toBeNull();
      expect(result.ok, tail).toBe(false);
      expect(codesOf(result), tail).toContain(tail.includes(ZERO_WIDTH_SPACE) ? 'invisible_character/other' : 'stray_tail/other');
    }
    // a brace right behind a character nobody sees, with no end mark: the two stand together, and neither is dropped
    expect(run({ sentence: `${STEM}${ZERO_WIDTH_SPACE}}` })).toMatchObject({ ok: false, dropped: null, refused: [{ code: 'invisible_character', category: 'other' }, { code: 'stray_tail', category: 'other' }] });
  });
  it('WRITTEN LIMIT: of two marks the sentence opened, only one may close after the full stop; the second is refused, and never dropped', () => {
    // dropping it would show the sentence with a bracket left open
    for (const sentence of ['It held ("back above.")', 'It held (see "the dip.")']) {
      expect(run({ sentence })).toEqual({ ok: false, sentence: null, refused: [{ code: 'stray_tail', category: 'other' }], dropped: null });
    }
  });
  it('a closing mark the sentence itself opened is not a tail: it stays, and the sentence is shown with it', () => {
    for (const sentence of ['The close held above the lowest low of the last three sessions ($97.51)', 'The line says "closed back above at $100.40."', 'I call this "a dip"']) {
      expect(run({ sentence })).toEqual({ ok: true, sentence, refused: [], dropped: null });
    }
    // and the answer's ending after such a mark is still dropped
    expect(run({ sentence: 'The close held above the lowest low of the last three sessions ($97.51)"}' })).toEqual({
      ok: true, sentence: 'The close held above the lowest low of the last three sessions ($97.51)', refused: [], dropped: { code: TAIL_DROPPED, category: 'closers' },
    });
  });
  it('WRITTEN LIMITS: a quote mark right after a figure, or an apostrophe right after a word, with no end mark between, is not dropped and is refused', () => {
    expect(run({ sentence: 'The close is above the 20-day average by 2.8"' })).toMatchObject({ ok: false, dropped: null, refused: [{ code: 'stray_tail', category: 'other' }] });
    expect(run({ sentence: `${STEM}'` })).toMatchObject({ ok: false, dropped: null, refused: [{ code: 'stray_tail', category: 'other' }] });
    // with the end mark between them, both are the answer's ending
    expect(run({ sentence: 'The close is above the 20-day average by 2.8%."' })).toMatchObject({ ok: true, dropped: { category: 'closers' } });
    expect(run({ sentence: `${STEM}.'` })).toMatchObject({ ok: true, dropped: { category: 'closers' } });
  });
  it('plain spaces at either end are cut as they always were, and are no ending', () => {
    expect(run({ sentence: `  ${STEM}.  ` })).toEqual({ ok: true, sentence: `${STEM}.`, refused: [], dropped: null });
  });
});

describe('what the checks take, and what they give back', () => {
  it('the answer\'s keys: the sentence is the fourth, and the closed field stands last', () => {
    expect(ANSWER_KEYS).toEqual(['answer', 'reason', 'notKnown', 'sentence', 'end']);
    expect([END_FIELD, END_VALUE]).toEqual(['end', 'end_of_answer']);
    expect(NO_ANSWER).toEqual(['deadline', 'model_error', 'model_refusal', 'output_cut_off', 'unparseable_output']);
  });
  it('the reasons and their categories, written by hand', () => {
    expect(REFUSED).toEqual({
      no_answer: ['deadline', 'model_error', 'model_refusal', 'output_cut_off', 'unparseable_output'],
      answer_differs: ['other'],
      reason_differs: ['other'],
      not_known_differs: ['missed', 'added', 'both'],
      no_sentence: ['other'],
      invisible_character: ['line_break', 'tab', 'other'],
      stray_tail: ['other'],
      more_than_one_sentence: ['after_abbreviation', 'other'],
      too_long: ['words', 'characters', 'both'],
      banned_word: ['action', 'likelihood', 'holding'],
      number_not_in_packet: ['rounded', 'in_words', 'other'],
      date_not_in_packet: ['relative_word', 'wrong_weekday', 'other'],
    });
    expect([TAIL_DROPPED, DROPPED]).toEqual(['tail_dropped', ['closers', 'backticks', 'line_break_then_closers', 'white_space']]);
    expect([SENTENCE_MAX_WORDS, SENTENCE_MAX_CHARS]).toEqual([30, 240]);
  });
  it('a reason or a category that is not on the list is a fault of the code, and throws', () => {
    expect(() => refusedOf('banned_word', 'rude')).toThrow(/no reason on the list/);
    expect(() => refusedOf('too_short', 'other')).toThrow(/no reason on the list/);
    expect(refusedOf('too_long', 'words')).toEqual({ code: 'too_long', category: 'words' });
  });
  it('what code expects back for a packet: its own answer and reason, and the paths it marked', () => {
    expect(expectedOf(packetOn('T1'))).toEqual({ answer: 'found', reason: 'pullback_resume', notKnown: [] });
    expect(expectedOf(packetOn('T2', { noCheck: true }))).toEqual({ answer: 'found', reason: 'pullback_resume_no_target', notKnown: ['levels.target', 'plan.nextCheck'] });
    expect(expectedOf(packetOn('D1', { covered: true }))).toEqual({ answer: 'nothing_yet', reason: 'sector_covered', notKnown: [] });
  });
  it('the checks take the packet and what came back, and nothing else', () => {
    const packet = packetOn('T1');
    expect(() => checkAnswer({ packet })).toThrow(TypeError);
    expect(() => checkAnswer({ came: { noAnswer: 'deadline' } })).toThrow(TypeError);
    expect(() => checkAnswer({ packet, came: { noAnswer: 'tired' } })).toThrow(TypeError);
    expect(() => checkAnswer({ packet, came: {} })).toThrow(TypeError);
  });
  it('the result is frozen, and the same answer gives the same result', () => {
    const [a, b] = [run({ sentence: `${STEM}."}` }), run({ sentence: `${STEM}."}` })];
    expect(a).toEqual(b);
    expect([Object.isFrozen(a), Object.isFrozen(a.refused), Object.isFrozen(a.dropped)]).toEqual([true, true, true]);
    const refused = run({ sentence: 'I would buy it.' });
    expect([Object.isFrozen(refused.refused), Object.isFrozen(refused.refused[0])]).toEqual([true, true]);
  });
  it('the checks change neither the packet nor the answer', () => {
    const packet = packetOn('T2');
    const output = answerFor(packet, `${STEM}."}`);
    const before = JSON.stringify([packet, output]);
    checkAnswer({ packet, came: { output } });
    expect(JSON.stringify([packet, output])).toBe(before);
  });
  it('every made-up packet takes a plain sentence with no number and no date', () => {
    for (const on of ['T1', 'T2', 'T2b', 'T3', 'T3at', 'T4', 'T5', 'T6', 'T6p', 'T7', 'T8', 'T9', 'D1', 'D2', 'D4', 'D5', 'D6', 'D6l', 'D7', 'D8']) {
      for (const covered of on.startsWith('D') ? [false, true] : [false]) {
        expect(run({ on, covered, sentence: 'The close alone does not settle it for me.' }), on).toEqual({ ok: true, sentence: 'The close alone does not settle it for me.', refused: [], dropped: null });
      }
    }
  });
  it('a sentence may take every number its own packet holds, as the packet writes it', () => {
    for (const on of ['T1', 'T6', 'T9', 'D1', 'D5']) {
      const packet = packetOn(on);
      const texts = [
        ...Object.values(packet.readings).map((r) => r.text), ...Object.values(packet.closeAgainst).map((g) => `${g.percent}%`),
        ...(packet.levels !== null && !Object.hasOwn(packet.levels, 'notKnown') ? Object.values(packet.levels).filter((v) => typeof v === 'string') : []),
        String(packet.plan.nextCheck.sessions),
      ];
      expect(texts.length).toBeGreaterThanOrEqual(10);
      for (const text of texts) expect(codesOf(checkAnswer({ packet, came: { output: answerFor(packet, `What I weigh is ${text} here.`) } })), `${on}: ${text}`).toEqual([]);
    }
  });
});
