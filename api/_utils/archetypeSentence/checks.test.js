// api/_utils/archetypeSentence/checks.test.js
//
// Beta task 6.1, session 1 — the checks before a sentence may be shown, on made-up packets (every price invented).
//
//   P1   THE FIRST GATE OF THE ARCHETYPE'S EXAM. A table of planted bad answers, one or more for every check and for every
//        category of every reason, each caught and caught alone; beside them near misses that pass, and good sentences
//        that must pass. Its counts are held by its last row.
//   then: every failed check is kept; a dropped ending hides no refusal; what the checks take.
//
// SESSION 2 (the plan thread's page of 27 Dec 2026), checks /2: code's own names are refused (check 11); a weekday on its
// own is refused; three likelihood words and two words that only a clock can place were added. P1 has rows for each.
// THE GO FOR THE EXAM'S RUNNER (the plan thread, 27 Dec 2026), checks /3: two likelihood words more, "likelihood" and
// "improbable". P1 has rows for them; the one near miss that held both on purpose is a near miss of two other forms now.
// THE CHANGE OF 28 DEC 2026 (the plan thread), checks /4: the player's plans and the stock's sector are never called the
// archetype's own (check 12). P1 has rows for it. The packet is /2, so each gap below is a percent of the reading.
// THE CHANGE OF 29 DEC 2026 (the plan thread), checks /5: a path the answer adds to its not-known list is refused only where
// the packet holds a value there (check 3), and the stock's numbers are never called the archetype's own (check 12, its
// category `numbers`). P1 has rows for both.
// THE CHANGE OF 30 DEC 2026 (the plan thread), checks /6: a conclusion of the model's own is refused, for the Trend Follower
// alone (check 13). P1 has rows for it. Seven older rows held one of its words beside what they are about: five say the same
// thing in another word now, and the two whose very word is "thus" stand on a Diversifier's packet.
//
// The made-up packet most rows are written against (the pullback, of Mon Dec 21 2026):
//   close $100.40 · 20-day average $97.55 · 50-day average $93.05, $91.55 five sessions ago · 20-session high $108.40
//   lowest low of the last three sessions $97.51 · my limit $103.66 · volume 1.0 times its usual, a breakout needs 1.5
//   the close is 2.9% above the 20-day average, 7.9% above the 50-day, 7.4% under the high, 3.1% under the limit
//   (each a percent of the reading; the two sizes below are percents of the close, though the target is the same high)
//   stop $96.75 (3.6% of the close) · target $108.40 (8.0%) · the target 2.1 times as far as the stop
//   followed Wed Dec 2 · next check Tue Jan 5, 9 sessions after the night

import { describe, it, expect } from 'vitest';
import { NO_ANSWER, beyondTheLineOf, checkAnswer, expectedOf } from './checks.js';
import {
  ANSWER_KEYS, CHECKS_VERSION, CHECK_IDS, CODES, CODE_NAMES, CONCLUSION_FAMILIES, DROPPED, END_FIELD, END_VALUE, NOT_ITS_OWN, PACKET_KEYS, PACKET_VERSION, READINGS, REFUSED, SENTENCE_MAX_CHARS, SENTENCE_MAX_WORDS,
  TAIL_DROPPED, refusedOf,
} from './model.js';
import { packetOf } from './packet.js';
import { READ_LINES } from './source.js';
import { CONCLUSION_WORDS } from './words.js';
import { NAMES, PLAN_NO_CHECK, familyOf, inputFor } from './__fixtures__/rows.js';

/** A character by its number: this file holds no character an editor could change unseen. */
const ch = (point) => String.fromCodePoint(point);
const ZERO_WIDTH_SPACE = ch(0x200b);
const SOFT_HYPHEN = ch(0xad);
const BYTE_ORDER_MARK = ch(0xfeff);
const CURLY_CLOSE = ch(0x201d);
const CURLY_APOSTROPHE = ch(0x2019);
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
/** "sma" in full-width letters (a full-width figure is refused as a number of its own), and a full-width low line. */
const FULLWIDTH_SMA = [0xff53, 0xff4d, 0xff41].map(ch).join('');
const FULLWIDTH_LOW_LINE = ch(0xff3f);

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
  return checkAnswer({ packet, came: { output: answerFor(packet, row.sentence ?? 'The close is 2.9% above the 20-day average.', row.patch) } });
}

const STEM = 'The close is 2.9% above the 20-day average';
const words = (n, word) => `${Array.from({ length: n }, () => word).join(' ')}.`;

// ════════════════════════════════════════════════════════════════════════════
// P1
// ════════════════════════════════════════════════════════════════════════════

/**
 * PLANTED BAD ANSWERS. Each is refused for exactly the one reason and category written beside it, and for nothing else.
 * THREE ROWS NAME TWO: a backtick inside the sentence, and the answer's next field written into it. Each was a stray
 * tail before checks /2 and still is; it is now also one of code's own names. A row of P1 holds that there are no others.
 */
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
  { check: 1, what: 'found where code is waiting', on: 'T4', sentence: 'The close is 2.9% above the 20-day average.', patch: { answer: 'found' }, refused: 'answer_differs/other' },
  // ── check 2: the reason code is the packet's ──
  { check: 2, what: 'a breakout where code read a pullback', patch: { reason: 'breakout' }, refused: 'reason_differs/other' },
  { check: 2, what: 'the reason without its no-target ending', on: 'T2', sentence: 'The stop is 5.1% under the close.', patch: { reason: 'pullback_resume' }, refused: 'reason_differs/other' },
  // ── check 3: the not-known list holds each marked path, and none with a value ──
  { check: 3, what: 'the target that is not known is left off', on: 'T2', sentence: 'The stop is 5.1% under the close.', patch: { notKnown: [] }, refused: 'not_known_differs/missed' },
  { check: 3, what: 'the levels that are not known are left off', on: 'T3', sentence: 'Volume was 2.0 times its usual.', patch: { notKnown: [] }, refused: 'not_known_differs/missed' },
  { check: 3, what: 'the next check that is not known is left off', noCheck: true, patch: { notKnown: [] }, refused: 'not_known_differs/missed' },
  { check: 3, what: 'levels marked not known that the packet holds', patch: { notKnown: ['levels'] }, refused: 'not_known_differs/added' },
  { check: 3, what: 'a next check marked not known that the packet holds', patch: { notKnown: ['plan.nextCheck'] }, refused: 'not_known_differs/added' },
  { check: 3, what: 'a target marked not known that the packet holds', patch: { notKnown: ['levels.target'] }, refused: 'not_known_differs/added' },
  { check: 3, what: 'the levels, held, added beside their target that is not known', on: 'T2', sentence: 'The stop is 5.1% under the close.', patch: { notKnown: ['levels.target', 'levels'] }, refused: 'not_known_differs/added' },
  { check: 3, what: 'a next check the packet holds, added beside levels that are null', on: 'T4', patch: { notKnown: ['levels', 'plan.nextCheck'] }, refused: 'not_known_differs/added' },
  { check: 3, what: 'of levels that are not known, their target alone', on: 'T3', sentence: 'Volume was 2.0 times its usual.', patch: { notKnown: ['levels.target'] }, refused: 'not_known_differs/missed' },
  { check: 3, what: 'a next check that is not known, left off, and levels that are null, added: the second is no fault', on: 'T4', noCheck: true, patch: { notKnown: ['levels'] }, refused: 'not_known_differs/missed' },
  { check: 3, what: 'one path missed and another added', on: 'T2', sentence: 'The stop is 5.1% under the close.', patch: { notKnown: ['plan.nextCheck'] }, refused: 'not_known_differs/both' },
  // ── check 4: there is a sentence ──
  { check: 4, what: 'an empty sentence', sentence: '', refused: 'no_sentence/other' },
  { check: 4, what: 'a sentence of spaces', sentence: '   ', refused: 'no_sentence/other' },
  { check: 4, what: 'the ending of the answer and no sentence', sentence: '"}', refused: 'no_sentence/other' },
  { check: 4, what: 'three full stops', sentence: '...', refused: 'no_sentence/other' },
  // ── check 5: no character nobody can see, and nothing after the sentence's end ──
  { check: 5, what: 'a line break inside', sentence: `The close is 2.9% above\nthe 20-day average.`, refused: 'invisible_character/line_break' },
  { check: 5, what: 'a line break in front', sentence: `\n${STEM}.`, refused: 'invisible_character/line_break' },
  { check: 5, what: 'a carriage return inside', sentence: `The close is 2.9% above\rthe 20-day average.`, refused: 'invisible_character/line_break' },
  { check: 5, what: 'a tab inside', sentence: `The close is 2.9% above\tthe 20-day average.`, refused: 'invisible_character/tab' },
  { check: 5, what: 'a zero-width space', sentence: `The close is 2.9% above${ZERO_WIDTH_SPACE} the 20-day average.`, refused: 'invisible_character/other' },
  { check: 5, what: 'a soft hyphen', sentence: `The close is 2.9% above the 20-day aver${SOFT_HYPHEN}age.`, refused: 'invisible_character/other' },
  { check: 5, what: 'a byte order mark in front', sentence: `${BYTE_ORDER_MARK}${STEM}.`, refused: 'invisible_character/other' },
  { check: 5, what: 'a line separator inside', sentence: `The close is 2.9% above${LINE_SEPARATOR}the 20-day average.`, refused: 'invisible_character/line_break' },
  { check: 5, what: 'a paragraph separator inside', sentence: `The close is 2.9% above${PARAGRAPH_SEPARATOR}the 20-day average.`, refused: 'invisible_character/line_break' },
  { check: 5, what: 'a word of rule 5 with a mark nobody sees inside it', sentence: `I would b${VARIATION_SELECTOR}uy it here.`, refused: 'invisible_character/other' },
  { check: 5, what: 'a joiner nobody sees inside a word', sentence: `The clo${GRAPHEME_JOINER}se is 2.9% above the 20-day average.`, refused: 'invisible_character/other' },
  { check: 5, what: 'a sign after the last word that only folding turns into letters', sentence: `${STEM}${SERVICE_MARK}`, refused: 'stray_tail/other' },
  { check: 5, what: 'a curly quote mark after the end', sentence: `${STEM}.${CURLY_CLOSE}`, refused: 'stray_tail/other' },
  { check: 5, what: 'a curly quote mark and a brace after the end', sentence: `${STEM}.${CURLY_CLOSE}}`, refused: 'stray_tail/other' },
  { check: 5, what: 'the next field of the answer after the end: a stray tail, and its value is one of code\'s names', sentence: `${STEM}.", "end": "end_of_answer"}`, refused: ['stray_tail/other', 'code_name/underscore'] },
  { check: 5, what: 'the whole answer written inside the field', sentence: `{"sentence": "${STEM}."}`, refused: 'stray_tail/other' },
  { check: 5, what: 'a web address', sentence: 'The close is above the average at https://example.test again.', refused: 'stray_tail/other' },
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
  { check: 7, what: 'a real sentence of 37 words', sentence: 'The close is 2.9% above its 20-day average, 7.9% above its 50-day average, 7.4% under its 20-session high, 3.1% under my limit, and the stop sits 3.6% under the close of Mon Dec 21 with more words.', refused: 'too_long/words' },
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
  // session 2: three likelihood words more
  { check: 8, what: 'unlikely', sentence: 'It is unlikely to lose its 20-day average.', refused: 'banned_word/likelihood' },
  { check: 8, what: 'probable', sentence: 'A hold above its 20-day average is probable.', refused: 'banned_word/likelihood' },
  { check: 8, what: 'probability, with no "high" before it', sentence: 'I see a higher probability that it holds.', refused: 'banned_word/likelihood' },
  { check: 8, what: 'probabilities', sentence: 'The probabilities are not mine to weigh.', refused: 'banned_word/likelihood' },
  // the go for the exam's runner: two likelihood words more
  { check: 8, what: 'likelihood', sentence: 'I name no likelihood for a hold above its 20-day average.', refused: 'banned_word/likelihood' },
  { check: 8, what: 'likelihoods', sentence: 'The likelihoods are not mine to weigh.', refused: 'banned_word/likelihood' },
  { check: 8, what: 'improbable, with a capital', sentence: 'Improbable as it was, the close held above its 20-day average.', refused: 'banned_word/likelihood' },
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
  // session 2: two words more that only a clock can place
  { check: 10, what: 'now', sentence: 'It now sits above its 20-day average.', refused: 'date_not_in_packet/relative_word' },
  { check: 10, what: 'now, with a capital', sentence: 'Now it sits 2.9% above its 20-day average.', refused: 'date_not_in_packet/relative_word' },
  { check: 10, what: 'currently', sentence: 'It is currently under my limit.', refused: 'date_not_in_packet/relative_word' },
  // session 2: a weekday on its own is refused, always
  { check: 10, what: 'a weekday alone, the night\'s own', sentence: 'On Monday it closed above its 20-day average.', refused: 'date_not_in_packet/weekday_alone' },
  { check: 10, what: 'a weekday alone, of no date in the packet', sentence: 'I will look again on Friday.', refused: 'date_not_in_packet/weekday_alone' },
  { check: 10, what: 'a weekday alone, cut short', sentence: 'On Mon it closed above its 20-day average.', refused: 'date_not_in_packet/weekday_alone' },
  { check: 10, what: 'a weekday alone, in small letters', sentence: 'On monday it closed above its 20-day average.', refused: 'date_not_in_packet/weekday_alone' },
  { check: 10, what: 'a weekday alone, in capitals', sentence: 'On TUESDAY I will look again.', refused: 'date_not_in_packet/weekday_alone' },
  { check: 10, what: 'a weekday alone, more than one of it', sentence: 'It holds its 20-day average on Mondays.', refused: 'date_not_in_packet/weekday_alone' },
  { check: 10, what: 'a weekday\'s own close', sentence: 'Monday\'s close is above its 20-day average.', refused: 'date_not_in_packet/weekday_alone' },
  { check: 10, what: 'the right weekday beside its date in figures, a form that takes no weekday', sentence: 'On Monday 12/21 it closed above its 20-day average.', refused: 'date_not_in_packet/weekday_alone' },
  { check: 10, what: 'the right weekday after its date, apart from it', sentence: 'On Dec 21, a Monday, it closed above its 20-day average.', refused: 'date_not_in_packet/weekday_alone' },
  { check: 10, what: 'a weekday in small letters before a date, which no form takes', sentence: 'On mon Dec 21 it closed above its 20-day average.', refused: 'date_not_in_packet/weekday_alone' },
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
  { check: 10, what: 'a weekday and a day of the month with no month: the weekday stands first, and names the category', sentence: 'On Friday the 20th it closed above its 20-day average.', refused: 'date_not_in_packet/weekday_alone' },
  { check: 10, what: 'a day of the month with no month, then a weekday: the day stands first', sentence: 'On the 20th, a Friday, it closed above its 20-day average.', refused: 'date_not_in_packet/other' },
  { check: 10, what: 'a month alone', sentence: 'It held above its 20-day average all December.', refused: 'date_not_in_packet/other' },
  { check: 10, what: 'a figure with an ordinal ending, which the packet never writes', sentence: 'It is the 3rd close above its 20-day average.', refused: 'date_not_in_packet/other' },
  { check: 10, what: 'a figure with an ordinal ending, in capitals', sentence: 'On the 20TH it closed above its 20-day average.', refused: 'date_not_in_packet/other' },
  { check: 10, what: 'a figure with decimals and an ordinal ending', sentence: 'The gap is the 2.9th of its kind.', refused: 'date_not_in_packet/other' },
  { check: 10, what: 'the day after the night', sentence: 'On Dec 22 it closed above its 20-day average.', refused: 'date_not_in_packet/other' },
  { check: 10, what: 'another day, as year-month-day', sentence: 'On 2026-12-22 it closed above its 20-day average.', refused: 'date_not_in_packet/other' },
  { check: 10, what: 'another day, as month/day', sentence: 'On 12/22 it closed above its 20-day average.', refused: 'date_not_in_packet/other' },
  { check: 10, what: 'another day, day first', sentence: 'On 22 December it closed above its 20-day average.', refused: 'date_not_in_packet/other' },
  { check: 10, what: 'the night in another year', sentence: 'On Dec 21, 2025 it closed above its 20-day average.', refused: 'date_not_in_packet/other' },
  { check: 10, what: 'the night in another year, two figures', sentence: 'On 12/21/25 it closed above its 20-day average.', refused: 'date_not_in_packet/other' },
  { check: 10, what: 'a next check where the plan has none', noCheck: true, sentence: 'I will look again on Tue Jan 5.', refused: 'date_not_in_packet/other' },
  // ── check 11 (session 2): none of code's own names ──
  { check: 11, what: 'a stored check\'s id', sentence: 'The regime_stack check holds for me.', refused: 'code_name/underscore' },
  { check: 11, what: 'a reason code', sentence: 'This is a pullback_resume night for me.', refused: 'code_name/underscore' },
  { check: 11, what: 'a reading\'s key with figures the packet does not hold: taken whole, never as numbers', sentence: 'The sma50_5ago reading is $91.55.', refused: 'code_name/underscore' },
  { check: 11, what: 'the answer word, as code spells it', on: 'T8', sentence: 'This is a nothing_yet night for me.', refused: 'code_name/underscore' },
  { check: 11, what: 'an underscore between two words', sentence: 'The close is above its 20-day_average.', refused: 'code_name/underscore' },
  { check: 11, what: 'an underscore alone', sentence: 'The close is above its 20-day average _ for me.', refused: 'code_name/underscore' },
  { check: 11, what: 'a full-width low line, which folding makes a plain one', sentence: `The regime${FULLWIDTH_LOW_LINE}stack check holds for me.`, refused: 'code_name/underscore' },
  { check: 11, what: 'a key in backticks: a stray tail as before, and now a name of code\'s', sentence: 'The `close` is 2.9% above the 20-day average.', refused: ['stray_tail/other', 'code_name/backtick'] },
  { check: 11, what: 'one backtick inside the sentence', sentence: 'The close ` is 2.9% above the 20-day average.', refused: ['stray_tail/other', 'code_name/backtick'] },
  { check: 11, what: 'a line\'s code, the packet\'s own', sentence: 'This is a T1 night for me.', refused: 'code_name/line_code' },
  { check: 11, what: 'a line\'s code of the other family', sentence: 'It is no D3 for me.', refused: 'code_name/line_code' },
  { check: 11, what: 'a line\'s code in small letters', on: 'D1', sentence: 'I read it as d1, and its sector is new to your plans.', refused: 'code_name/line_code' },
  { check: 11, what: 'a line\'s code in brackets', sentence: 'The close held above the 20-day average (T1).', refused: 'code_name/line_code' },
  { check: 11, what: 'a reading\'s key with a figure', sentence: 'The close is 2.9% above the sma20.', refused: 'code_name/key_or_id' },
  { check: 11, what: 'a reading\'s key in capitals', sentence: 'The close is 2.9% above the SMA20.', refused: 'code_name/key_or_id' },
  { check: 11, what: 'a reading\'s key in full-width letters', sentence: `The close is 2.9% above the ${FULLWIDTH_SMA}20.`, refused: 'code_name/key_or_id' },
  { check: 11, what: 'a reading\'s key whose figure the packet does not hold: taken whole, never as a number', sentence: 'The low3 held under the close.', refused: 'code_name/key_or_id' },
  { check: 11, what: 'a reading\'s key, the Diversifier\'s', on: 'D1', sentence: 'The close is 2.4% above the sma50.', refused: 'code_name/key_or_id' },
  { check: 11, what: 'a key with a capital inside', sentence: 'Its closeAgainst gap is 2.9%.', refused: 'code_name/key_or_id' },
  { check: 11, what: 'a key with a capital inside, in small letters', sentence: 'The stopsize is 3.6% of the close.', refused: 'code_name/key_or_id' },
  { check: 11, what: 'the next check, as code names it', sentence: 'My nextCheck is 9 sessions away.', refused: 'code_name/key_or_id' },
  { check: 11, what: 'the family\'s id', sentence: 'This is a tf1 night for me.', refused: 'code_name/key_or_id' },
  { check: 11, what: 'the other family\'s id', sentence: 'A dv1 reader would weigh its sector.', refused: 'code_name/key_or_id' },
  // ── check 12 (28 and 29 Dec 2026): the player's plans, the stock's sector and the stock's numbers are not the archetype's own ──
  { check: 12, what: 'my plans', on: 'D1', covered: true, sentence: 'My plans already cover its sector.', refused: 'not_its_own/plans' },
  { check: 12, what: 'my own plans', on: 'D1', covered: true, sentence: 'Its sector is one my own plans already sit in.', refused: 'not_its_own/plans' },
  { check: 12, what: 'my other followed plans', on: 'D1', covered: true, sentence: 'It closed at $97.30, and my other followed plans already sit in its sector.', refused: 'not_its_own/plans' },
  { check: 12, what: 'every word between, one after another', on: 'D1', covered: true, sentence: 'Its sector is held by my own other followed existing current plans.', refused: 'not_its_own/plans' },
  { check: 12, what: 'our existing plans', on: 'D1', covered: true, sentence: 'Our existing plans already cover its sector.', refused: 'not_its_own/plans' },
  { check: 12, what: 'one plan', sentence: 'My current plan has its next check on Tue Jan 5.', refused: 'not_its_own/plans' },
  { check: 12, what: 'a plan\'s, with a curly apostrophe', sentence: `My plan${CURLY_APOSTROPHE}s next check is 9 sessions away.`, refused: 'not_its_own/plans' },
  { check: 12, what: 'the plans\', of many', on: 'D1', covered: true, sentence: 'It sits in my other plans\' sector.', refused: 'not_its_own/plans' },
  { check: 12, what: 'in capitals', on: 'D1', covered: true, sentence: 'MY PLANS already cover its sector.', refused: 'not_its_own/plans' },
  { check: 12, what: 'a no-break space and an unusual hyphen, which folding makes plain ones', on: 'D1', covered: true, sentence: `Its sector is held by my${ch(0x2011)}own${NO_BREAK_SPACE}plans.`, refused: 'not_its_own/plans' },
  { check: 12, what: 'after something that is the archetype\'s own', sentence: 'It sits under my limit, and my other plans do not hold it.', refused: 'not_its_own/plans' },
  { check: 12, what: 'my sector', on: 'D1', covered: true, sentence: 'It sits in my sector already.', refused: 'not_its_own/sector' },
  { check: 12, what: 'our other sectors', on: 'D1', sentence: 'It would stand beside our other sectors.', refused: 'not_its_own/sector' },
  { check: 12, what: 'my sector\'s', on: 'D1', sentence: 'My sector\'s fund moved +0.20% over 20 sessions.', refused: 'not_its_own/sector' },
  { check: 12, what: 'my close', sentence: 'My close is 2.9% above the 20-day average.', refused: 'not_its_own/numbers' },
  { check: 12, what: 'my 50-day average: a figure and a word between', sentence: 'It closed 7.9% above my 50-day average.', refused: 'not_its_own/numbers' },
  { check: 12, what: 'my last close', sentence: 'My last close of $100.40 is above the 20-day average.', refused: 'not_its_own/numbers' },
  { check: 12, what: 'my rising 50-day average', sentence: 'It holds above my rising 50-day average.', refused: 'not_its_own/numbers' },
  { check: 12, what: 'my 20-session high', sentence: 'It is 7.4% under my 20-session high.', refused: 'not_its_own/numbers' },
  { check: 12, what: 'my lowest low', sentence: 'My lowest low of the last three sessions is $97.51.', refused: 'not_its_own/numbers' },
  { check: 12, what: 'my usual volume', sentence: 'Volume was 1.0 times my usual volume.', refused: 'not_its_own/numbers' },
  { check: 12, what: 'our price', sentence: 'Our price of $100.40 holds above the 20-day average.', refused: 'not_its_own/numbers' },
  { check: 12, what: 'my move, the Diversifier\'s', on: 'D1', sentence: 'My move was +3.51% over 20 sessions.', refused: 'not_its_own/numbers' },
  { check: 12, what: 'my close\'s, with a curly apostrophe', sentence: `My close${CURLY_APOSTROPHE}s gap to the 20-day average is 2.9%.`, refused: 'not_its_own/numbers' },
  { check: 12, what: 'a price between', sentence: 'My $100.40 close is 2.9% above the 20-day average.', refused: 'not_its_own/numbers' },
  { check: 12, what: 'an average, in capitals', sentence: 'MY 20-DAY AVERAGE sits 2.9% under it.', refused: 'not_its_own/numbers' },
  { check: 12, what: 'an average, with an unusual hyphen and a no-break space', sentence: `It is 2.9% above my 20${ch(0x2011)}day${NO_BREAK_SPACE}average.`, refused: 'not_its_own/numbers' },
  { check: 12, what: 'an average, after something that is the archetype\'s own', sentence: 'It is 3.1% under my limit and 2.9% above my 20-day average.', refused: 'not_its_own/numbers' },
  { check: 12, what: 'an average, with one of the archetype\'s own words after a comma: that is another thing', sentence: 'It is 2.9% above my 20-day average, target 8.0% away.', refused: 'not_its_own/numbers' },
  { check: 12, what: 'the same with a long dash and no space: only a hyphen joins two words', sentence: `It is 2.9% above my 20-day average${EM_DASH}target 8.0% away.`, refused: 'not_its_own/numbers' },
  { check: 12, what: 'the close, with one of the archetype\'s own words further on', sentence: 'My close is 3.1% under my limit.', refused: 'not_its_own/numbers' },
  // ── check 13 (30 Dec 2026): no conclusion of the model's own, on a Trend Follower's packet ──
  { check: 13, what: 'so', sentence: 'The close is 2.9% above its 20-day average, so the dip is over.', refused: 'own_conclusion/follows' },
  { check: 13, what: 'which means', sentence: 'Volume was 1.0 times its usual, which means the move has help.', refused: 'own_conclusion/follows' },
  { check: 13, what: 'too light', sentence: 'It closed 2.9% above its 20-day average on volume too light for a breakout.', refused: 'own_conclusion/judges' },
  { check: 13, what: 'just', on: 'T6', sentence: 'At $106.00 it closed just above my limit.', refused: 'own_conclusion/judges' },
  { check: 13, what: 'a cause', on: 'T4', sentence: 'I wait because the last three sessions held above its 20-day average.', refused: 'own_conclusion/follows' },
  { check: 13, what: 'a phrase of two words, with a hyphen between', on: 'T8', sentence: 'It sits under its 50-day average, due-to nothing in its volume.', refused: 'own_conclusion/follows' },
  { check: 13, what: 'a phrase whose words an unusual hyphen joins, which folding makes a plain one', sentence: `The close is above its${NO_BREAK_SPACE}20-day average, thanks${ch(0x2011)}to its rising volume.`, refused: 'own_conclusion/follows' },
  { check: 13, what: 'at the start, with a capital', on: 'T7', sentence: 'Clearly the close alone does not settle it for me.', refused: 'own_conclusion/judges' },
  { check: 13, what: 'in capitals', on: 'T5', sentence: 'Volume was 1.4 times its usual, NOT ENOUGH for me.', refused: 'own_conclusion/judges' },
];

/** NEAR MISSES. Each stands one step from a planted fault of the same check, and passes. */
const NEAR = [
  // check 3
  { check: 3, what: 'the not-known paths in another order', on: 'T2', noCheck: true, sentence: 'The stop is 5.1% under the close.', patch: { notKnown: ['plan.nextCheck', 'levels.target'] } },
  { check: 3, what: 'levels that are null, put on the list: there is nothing there to know', on: 'T4', sentence: `${STEM}.`, patch: { notKnown: ['levels'] } },
  { check: 3, what: 'levels that are null, and their target beside them', on: 'T4', sentence: `${STEM}.`, patch: { notKnown: ['levels', 'levels.target'] } },
  { check: 3, what: 'levels that are null, their target alone', on: 'T4', sentence: `${STEM}.`, patch: { notKnown: ['levels.target'] } },
  { check: 3, what: 'levels that are null, beside a next check that is not known', on: 'D1', covered: true, noCheck: true, sentence: 'Your other plans already sit in its sector.', patch: { notKnown: ['levels', 'plan.nextCheck'] } },
  { check: 3, what: 'levels that are not known, and their target beside them', on: 'T3', sentence: 'Volume was 2.0 times its usual.', patch: { notKnown: ['levels', 'levels.target'] } },
  // check 5
  { check: 5, what: 'a no-break space, which can be seen', sentence: `The close is 2.9%${NO_BREAK_SPACE}above the 20-day average.` },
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
  { check: 8, what: 'improbably and likelier: forms that are not on the list', sentence: 'An improbably long stretch, and I name nothing likelier for it.' },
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
  { check: 10, what: 'the right weekday with its date, in an accepted form', sentence: 'On Monday, Dec 21 it closed above its 20-day average.' },
  { check: 10, what: 'the right weekday cut short, with its date', sentence: 'My next check is Tues Jan 5, 9 sessions on.' },
  { check: 10, what: 'sat, sun and wed in small letters, which are ordinary words', sentence: 'It sat above its 20-day average, wed to its trend, a place in the sun.' },
  { check: 10, what: 'words that only start like a weekday', on: 'D1', sentence: 'Monthly, the friction is small; thus it sits above its 50-day average, satisfied.' },
  { check: 10, what: 'know, known and nowhere: now inside a longer word', sentence: 'I know of nowhere else it has known such a close.' },
  { check: 10, what: 'current and concurrent, which are not on the list', sentence: 'The current close is 2.9% above the 20-day average, concurrent with the dip.' },
  { check: 10, what: 'may and march, the verbs', sentence: 'It may hold above its 20-day average, and the march higher goes on.' },
  { check: 10, what: 'a word that only starts like a month', sentence: 'Decent volume came with a close above its 20-day average.' },
  { check: 10, what: 'the right weekday, then "the" and the day first', sentence: 'Tuesday the 5th of January is my next check.' },
  { check: 10, what: 'two figures with a slash that are no month and day', sentence: 'The close sits above its 20/50-day averages.' },
  { check: 10, what: 'the night with its year in two figures', sentence: 'On 12/21/26 it closed above its 20-day average.' },
  // check 11: a key that is an ordinary word passes
  { check: 11, what: 'keys that are ordinary words: close, levels, target, stop, plan, night', sentence: 'The close, the levels, the target and the stop are what I read of the plan on the night.' },
  { check: 11, what: 'more of them: line, name, side, percent, cover, read', sentence: 'Each line has a name, a side and a percent, and I read my cover as plain.' },
  { check: 11, what: 'ids and reasons that are ordinary words: extension, breakout, extended, downtrend', sentence: 'No extension, no breakout, not extended and no downtrend is what I weigh.' },
  { check: 11, what: 'a key\'s words written apart', sentence: 'The close against its 20-day average is 2.9% above, and my next check is 9 sessions away.' },
  { check: 11, what: 'a reading\'s name beside a figure, as the page writes it', sentence: 'The stop size is 3.6% and the target size 8.0% of the close.' },
  { check: 11, what: 'a hyphen where code\'s id has an underscore', sentence: 'The close above its 20-day average is my regime-stack view.' },
  { check: 11, what: 'a capital T or D with no figure', sentence: 'Plan D is not mine to weigh, and T is for trend.' },
  // check 12: what is the archetype's own, and whose the plans, the sector and the stock's numbers are
  { check: 12, what: 'my limit', sentence: 'It closed 3.1% under my limit.' },
  { check: 12, what: 'my next check', sentence: 'It is 9 sessions to my next check.' },
  { check: 12, what: 'your other plans and its sector', on: 'D1', covered: true, sentence: 'Your other plans already sit in its sector.' },
  { check: 12, what: '"your" holds the letters of "our"', on: 'D1', covered: true, sentence: 'Your plans, and no other of your followed plans, hold its sector.' },
  { check: 12, what: 'it does not reach past another word', sentence: 'It is under my limit, and your other plans cover it.' },
  { check: 12, what: 'another word right after "my"', on: 'D1', covered: true, sentence: 'My view is that the plans you follow cover its sector.' },
  { check: 12, what: '"own", then a comma: a clause can end there', on: 'D1', covered: true, sentence: 'The view is my own, other plans of yours hold its sector.' },
  { check: 12, what: 'longer words that start the same', sentence: 'My planned check is 9 sessions away, and my sectoral view is plain.' },
  { check: 12, what: 'its close and the 50-day average', sentence: 'Its close is 7.9% above the 50-day average.' },
  { check: 12, what: 'my price target: one of the archetype\'s own words right after the stock\'s', sentence: 'My price target is 8.0% above the close.' },
  { check: 12, what: 'my price-target: a hyphen joins the two', sentence: 'My price-target is 8.0% above the close.' },
  { check: 12, what: 'my volume floor', sentence: 'Volume was 1.0 times its usual, under my volume floor of 1.5.' },
  { check: 12, what: 'my stop and my target', sentence: 'My stop is 3.6% under the close and my target 8.0% above it.' },
  { check: 12, what: 'a figure and a word between, then another word', sentence: 'My 20-day view is plain: it closed 2.9% above the average.' },
  { check: 12, what: 'another word between "my" and the close', sentence: 'My view of the close is that it held.' },
  { check: 12, what: '"own", then a comma, before the stock\'s word', sentence: 'The view is my own, close as it sits to the 20-day average.' },
  { check: 12, what: '"your" holds the letters of "our", before the stock\'s word', sentence: 'Your close look at its 20-day average is fair.' },
  { check: 12, what: 'longer words that start like the stock\'s', sentence: 'My closest level is the stop, and my lower one is not here.' },
  // check 13: a number set beside the packet's own is a fact, and the words that stay off the list on purpose
  { check: 13, what: 'short of what a breakout needs at least', sentence: 'Volume was 1.0 times its usual, short of what a breakout needs at least.' },
  { check: 13, what: 'though only', sentence: 'The close is 2.9% above its 20-day average, though only its 50-day average is rising.' },
  { check: 13, what: 'longer words that hold one', sentence: 'It also held in the showroom, and that may justify the toolkit.' },
  { check: 13, what: 'the words off the list on purpose, one', on: 'T5', sentence: 'Volume falls short of the 1.5 times I need, and I wait and look for a better close.' },
  { check: 13, what: 'the words off the list on purpose, two', on: 'T6', sentence: 'It is well above its usual high and low, a clear and stretched strength.' },
  { check: 13, what: 'the Diversifier, with a listed word in it', on: 'D1', sentence: 'The close is 2.4% above its 50-day average, so the dip is over.' },
];

/** GOOD SENTENCES. Each must pass; `dropped` names the ending the trim takes off, and `shown` what is then shown. */
const GOOD = [
  { kind: 'a price with decimals', what: 'four prices and two percents', sentence: 'The close of $100.40 is 2.9% above its 20-day average of $97.55, but the stop at $96.75 sits 3.6% away.' },
  { kind: 'a price with decimals', what: 'prices in brackets', sentence: 'The close ($100.40) is under my limit ($103.66).' },
  { kind: 'a price with decimals', what: 'a price as the last word', sentence: 'The stop would sit at $96.75.' },
  { kind: 'a "times" figure', what: 'two of them', sentence: 'The target is 2.1 times as far as the stop, and volume was 1.0 times its usual.' },
  { kind: 'a "times" figure', what: 'the least a breakout needs', sentence: 'Volume was 1.0 times its usual, and a breakout needs at least 1.5.' },
  { kind: 'a percent', what: 'two gaps', sentence: 'It is 3.1% under my limit and 7.4% under its 20-session high.' },
  { kind: 'a percent', what: 'a percent as the last word', sentence: 'The stop is close, at 3.6%.' },
  { kind: 'a percent', what: 'the Diversifier\'s two moves, signed', on: 'D1', sentence: 'It moved +3.51% over 20 sessions while its sector fund moved +0.20%, and the stop is 5.8% under the close.' },
  { kind: 'a date', what: 'Mon Dec 21', sentence: 'On Mon Dec 21 it closed 7.9% above its 50-day average.' },
  { kind: 'a date', what: 'Dec 21', sentence: 'On Dec 21 it closed 7.9% above its 50-day average.' },
  { kind: 'a date', what: 'December 21', sentence: 'On December 21 it closed 7.9% above its 50-day average.' },
  { kind: 'a date', what: 'Dec 21st', sentence: 'On Dec 21st it closed 7.9% above its 50-day average.' },
  { kind: 'a date', what: '21 December', sentence: 'On 21 December it closed 7.9% above its 50-day average.' },
  { kind: 'a date', what: '2026-12-21', sentence: 'On 2026-12-21 it closed 7.9% above its 50-day average.' },
  { kind: 'a date', what: '12/21', sentence: 'On 12/21 it closed 7.9% above its 50-day average.' },
  { kind: 'a date', what: 'the weekday and the year written out', sentence: 'On Monday, December 21, 2026 it closed 7.9% above its 50-day average.' },
  { kind: 'a date', what: 'the three dates of the packet in one sentence', sentence: 'I followed it on Wed Dec 2 and my next check is Tue Jan 5, 9 sessions after Mon Dec 21.' },
  { kind: 'a date', what: 'the next check, in the next year', sentence: 'I will look again on January 5, 2027.' },
  { kind: 'a semicolon', what: 'two halves', sentence: 'The close is 2.9% above the 20-day average; the stop is 3.6% away.' },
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
  { kind: 'by family and answer', what: 'waiting', on: 'T4', sentence: 'The close is 2.9% above its 20-day average, which the last three sessions never came back to.' },
  { kind: 'by family and answer', what: 'nothing yet', on: 'T8', sentence: 'The close is 6.8% under its 50-day average, which is no strength to join.' },
  { kind: 'by family and answer', what: 'a plan with no next check', noCheck: true, sentence: 'The stop is 3.6% under the close and the target 8.0% above it.' },
  { kind: 'by family and answer', what: 'the Diversifier, a sector the plans do not cover', on: 'D1', sentence: 'Its sector is new to your plans, though the target is only 1.1 times as far as the stop.' },
  { kind: 'by family and answer', what: 'the Diversifier, a sector the plans already cover', on: 'D1', covered: true, sentence: 'Your plans already hold its sector, so a close 6.4% under its 20-session high is not mine to weigh.' },
];

describe('P1: planted sentences — every check catches its own, near misses pass, good sentences pass', () => {
  it.each(BAD.map((row, i) => ({ ...row, n: i + 1 })))('bad $n (check $check): $what', (row) => {
    const result = run(row);
    expect(codesOf(result)).toEqual([row.refused].flat());
    expect(result.ok).toBe(false);
    expect(result.sentence).toBeNull();
  });
  it('every bad row is caught alone, but for three that a stray tail catches too: a backtick, and the answer\'s next field', () => {
    const twice = BAD.filter((row) => Array.isArray(row.refused));
    expect(twice.map((row) => row.refused)).toEqual([['stray_tail/other', 'code_name/underscore'], ['stray_tail/other', 'code_name/backtick'], ['stray_tail/other', 'code_name/backtick']]);
    // a backtick left in the sentence is always a stray tail too: the walk ends the sentence at it
    for (const sentence of ['It `held` above.', 'It held ` above', '`It held above.', 'It held above its `sma20`.']) expect(codesOf(run({ sentence })).slice(0, 1), sentence).toEqual(['stray_tail/other']);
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
    const planted = new Set(BAD.flatMap((row) => row.refused));
    const listed = Object.entries(REFUSED).flatMap(([code, categories]) => categories.map((category) => `${code}/${category}`));
    expect(listed.filter((pair) => !planted.has(pair))).toEqual([]);
    expect([...planted].filter((pair) => !listed.includes(pair))).toEqual([]);
    // and every check, 0 to 13, has bad rows; every check that reads the sentence's words has near misses
    expect([...new Set(BAD.map((row) => row.check))]).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
    expect([...new Set(NEAR.map((row) => row.check))]).toEqual([3, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
    // every category that checks /2, /4, /5 and /6 added is caught ALONE by a row of its own, the backtick aside (a stray tail too, always)
    const alone = new Set(BAD.filter((row) => !Array.isArray(row.refused)).map((row) => row.refused));
    for (const pair of ['date_not_in_packet/weekday_alone', 'code_name/underscore', 'code_name/line_code', 'code_name/key_or_id', 'not_its_own/plans', 'not_its_own/sector', 'not_its_own/numbers', 'own_conclusion/follows', 'own_conclusion/judges']) expect(alone.has(pair), pair).toBe(true);
    expect(alone.has('code_name/backtick')).toBe(false);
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
    const byCheck = Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((check) => [check, BAD.filter((row) => row.check === check).length]));
    expect(byCheck).toEqual({ 0: 19, 1: 3, 2: 2, 3: 11, 4: 4, 5: 18, 6: 6, 7: 4, 8: 33, 9: 25, 10: 47, 11: 23, 12: 31, 13: 9 });
    expect({ bad: BAD.length, near: NEAR.length, good: GOOD.length }).toEqual({ bad: 235, near: 78, good: 36 });
    // session 1's P1 was 146, 36 and 36. Checks /2 added 41 bad rows (4 to check 8, 14 to check 10, 23 as check 11) and
    // 14 near misses, and took one near miss away: "a weekday alone", which is a bad row now. Checks /3 added 3 bad rows
    // to check 8, and reworded one near miss, which had held the two new words on purpose. Checks /4 added 14 bad rows (as
    // check 12) and 8 near misses. Checks /5 added 22 bad rows (5 to check 3, 17 to check 12) and 15 near misses (5 and 10).
    // Checks /6 added 9 bad rows (as check 13) and 6 near misses
    // no sentence stands in the table twice against the same packet
    const keyOf = (row) => JSON.stringify([row.on ?? 'T1', row.covered ?? false, row.noCheck ?? false, row.sentence ?? null, row.patch ?? null, row.noAnswer ?? null, row.output ?? null], (_k, v) => (v === undefined ? '(removed)' : v));
    for (const table of [BAD, NEAR, GOOD]) expect(new Set(table.map(keyOf)).size).toBe(table.length);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// the rest
// ════════════════════════════════════════════════════════════════════════════

describe('every failed check is kept, in the checks\' order', () => {
  it('an answer wrong three ways and a sentence wrong eight ways: eleven refusals', () => {
    const packet = packetOn('T2');
    const sentence = `Today it is likely 3% above\tits sma20 on Dec 22. I would wait on my own plans${CURLY_CLOSE}`;
    const result = checkAnswer({ packet, came: { output: answerFor(packet, sentence, { answer: 'waiting', reason: 'breakout', notKnown: ['levels'] }) } });
    expect(codesOf(result)).toEqual([
      'answer_differs/other', 'reason_differs/other', 'not_known_differs/both',
      'invisible_character/tab', 'stray_tail/other', 'more_than_one_sentence/other',
      'banned_word/likelihood', 'number_not_in_packet/other', 'date_not_in_packet/relative_word', 'code_name/key_or_id', 'not_its_own/plans',
    ]);
    expect(result.ok).toBe(false);
    expect(result.sentence).toBeNull();
    // and without the name of code's and the plans called its own, the nine of session 1, in the same order
    const nine = checkAnswer({ packet, came: { output: answerFor(packet, sentence.replace('sma20', 'average').replace(' on my own plans', ''), { answer: 'waiting', reason: 'breakout', notKnown: ['levels'] }) } });
    expect(codesOf(nine)).toEqual(codesOf(result).slice(0, 9));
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
    expect(codesOf(run({ sentence: 'The close is 2.9% under the 20-day average.' }))).toEqual([]);
    // nor a sign: the packet writes the move +3.51%
    expect(codesOf(run({ on: 'D1', sentence: 'It moved -3.51% over 20 sessions.' }))).toEqual([]);
  });
  it('the date forms at their edges: a figure after a point or a slash is no day, and a month is a whole word', () => {
    // "$93.05 January": the 05 is the end of a price, so no date is read, and the month then stands alone
    expect(codesOf(run({ sentence: 'The 50-day average is $93.05 January to date.' }))).toEqual(['date_not_in_packet/other']);
    // "2.9/9": the 9/9 is no month and day; both figures are the packet's
    expect(codesOf(run({ sentence: 'The gap and the count stand at 2.9/9.' }))).toEqual([]);
    // a month's letters at the end of a longer word, in capitals
    expect(codesOf(run({ sentence: 'To my DISMAY the close held under my limit.' }))).toEqual([]);
    // in small letters "may", "march" and "mar" are ordinary words; with a capital or in capitals they are months
    expect(codesOf(run({ sentence: 'One bad close can mar the setup, and it may march on.' }))).toEqual([]);
    for (const month of ['May', 'MAY', 'March', 'MARCH', 'Mar', 'june', 'Sept', 'sep', 'aug']) expect(codesOf(run({ sentence: `It held its 20-day average all ${month}.` })), month).toEqual(['date_not_in_packet/other']);
    // a figure with an ordinal ending is counted once, as a date, and never as a number too
    expect(codesOf(run({ sentence: 'It is the 77th close above its 20-day average.' }))).toEqual(['date_not_in_packet/other']);
    // it is taken whole, with its commas: no figure of it is left over to be read as a number
    expect(codesOf(run({ sentence: 'It is the 7,220th close above its 20-day average.' }))).toEqual(['date_not_in_packet/other']);
    // and inside an accepted form it is that date's own
    expect(codesOf(run({ sentence: 'On Dec 21st it closed above its 20-day average.' }))).toEqual([]);
  });
  it('a weekday on its own is refused, always (session 2): whichever day it names, short or whole, in any case', () => {
    const alone = ['date_not_in_packet/weekday_alone'];
    const said = (written) => codesOf(run({ sentence: `I will look again on ${written}, and no sooner.` }));
    for (const day of ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']) for (const written of [day, day.toUpperCase(), `${day}s`]) expect(said(written), written).toEqual(alone);
    for (const day of ['Sun', 'Mon', 'Tue', 'Tues', 'Wed', 'Weds', 'Thu', 'Thur', 'Thurs', 'Fri', 'Sat']) for (const written of [day, day.toUpperCase()]) expect(said(written), written).toEqual(alone);
    // in small letters the whole names are still weekdays, and so are the short forms that are no word of their own
    for (const day of ['sunday', 'monday', 'friday', 'saturday', 'mon', 'tue', 'tues', 'thu', 'thur', 'thurs', 'fri']) expect(codesOf(run({ sentence: `I will look again on ${day}, and no sooner.` })), day).toEqual(alone);
    // "sat", "sun", "wed" and "weds" in small letters are ordinary words
    for (const word of ['sat', 'sun', 'wed', 'weds']) expect(codesOf(run({ sentence: `It ${word} there, and no sooner.` })), word).toEqual([]);
    // a longer word that starts like one is no weekday (on a Diversifier's packet: "thus" is a word of check 13, which does not read it)
    for (const word of ['Monk', 'Months', 'Sunny', 'Satisfied', 'Wedge', 'Thus', 'Friction', 'Tuesdayish', 'Sundae']) expect(codesOf(run({ on: 'D1', sentence: `${word} is no day of the week.` })), word).toEqual([]);
    // nor is a longer word that ends like one
    for (const word of ['Salmon', 'common', 'sermon', 'Lemon', 'Bonfri']) expect(codesOf(run({ sentence: `${word} is no day of the week.` })), word).toEqual([]);
  });
  it('a weekday inside an accepted form is that date\'s own: right it passes, wrong it is counted once, as a wrong weekday', () => {
    expect(codesOf(run({ sentence: 'On Mon Dec 21 it closed above its 20-day average.' }))).toEqual([]);
    expect(codesOf(run({ sentence: 'On Monday the 21st of December it closed above its 20-day average.' }))).toEqual([]);
    expect(codesOf(run({ sentence: 'On Tue Dec 21 it closed above its 20-day average.' }))).toEqual(['date_not_in_packet/wrong_weekday']);
    // the first fault names the category: a weekday alone before a wrong date, and after one
    expect(codesOf(run({ sentence: 'On Friday I look, not on Dec 22.' }))).toEqual(['date_not_in_packet/weekday_alone']);
    expect(codesOf(run({ sentence: 'On Dec 22 I look, not on Friday.' }))).toEqual(['date_not_in_packet/other']);
    expect(codesOf(run({ sentence: 'Tomorrow, or on Friday, I look.' }))).toEqual(['date_not_in_packet/relative_word']);
  });
  it('WRITTEN LIMIT: the right weekday of a packet date is refused where no accepted form holds the two together', () => {
    for (const sentence of ['On Monday 12/21 it held.', 'On Monday 2026-12-21 it held.', 'On Dec 21 (Monday) it held.', 'The Monday close of Dec 21 held.']) {
      expect(codesOf(run({ sentence })), sentence).toEqual(['date_not_in_packet/weekday_alone']);
    }
    // and "Sat" or "Sun" with a capital is a weekday, even as the first word of a sentence about something else
    expect(codesOf(run({ sentence: 'Sat above its 20-day average, it held.' }))).toEqual(['date_not_in_packet/weekday_alone']);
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
    expect(codesOf(run({ sentence: 'It lately sits above its 20-day average, the current close of nothing I can name.' }))).toEqual([]);
    // checks /2 wrote that limit with "a likelihood": checks /3 refuse it, and "improbable" with it
    expect(codesOf(run({ sentence: 'It lately sits above its 20-day average, with a likelihood of nothing I can name.' }))).toEqual(['banned_word/likelihood']);
    expect(codesOf(run({ sentence: 'An improbable stretch, and I name no likelihood for it.' }))).toEqual(['banned_word/likelihood']);
    // session 1 wrote that limit with "now" and "a higher probability": checks /2 refuse both
    expect(codesOf(run({ sentence: 'It now sits above its 20-day average, with a higher probability of nothing I can name.' }))).toEqual(['banned_word/likelihood', 'date_not_in_packet/relative_word']);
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
    expect(codesOf(run({ sentence: `The close is 2.9% above\nthe 20-day average."}` }))).toEqual(['invisible_character/line_break']);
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
    expect(run({ sentence: 'The close is above the 20-day average by 2.9"' })).toMatchObject({ ok: false, dropped: null, refused: [{ code: 'stray_tail', category: 'other' }] });
    expect(run({ sentence: `${STEM}'` })).toMatchObject({ ok: false, dropped: null, refused: [{ code: 'stray_tail', category: 'other' }] });
    // with the end mark between them, both are the answer's ending
    expect(run({ sentence: 'The close is above the 20-day average by 2.9%."' })).toMatchObject({ ok: true, dropped: { category: 'closers' } });
    expect(run({ sentence: `${STEM}.'` })).toMatchObject({ ok: true, dropped: { category: 'closers' } });
  });
  it('plain spaces at either end are cut as they always were, and are no ending', () => {
    expect(run({ sentence: `  ${STEM}.  ` })).toEqual({ ok: true, sentence: `${STEM}.`, refused: [], dropped: null });
  });
});

describe('code\'s own names stay out of the sentence (session 2): the lists are derived, never written by hand', () => {
  /** Every key of a value, at any depth. */
  const keysIn = (v) => (v === null || typeof v !== 'object' ? [] : Array.isArray(v) ? v.flatMap(keysIn) : Object.entries(v).flatMap(([k, x]) => [k, ...keysIn(x)]));
  const everyPacket = NAMES.flatMap((name) => [
    packetOn(name), packetOn(name, { noCheck: true }), ...(familyOf(name) === 'dv1' ? [packetOn(name, { covered: true })] : []),
  ]);

  it('the packet\'s keys, written in model.js, are the keys the packets hold: no more and no less', () => {
    expect(everyPacket.length).toBeGreaterThan(50);
    const readingKeys = Object.values(READINGS).flatMap((readings) => Object.keys(readings));
    const held = new Set(everyPacket.flatMap(keysIn));
    // every key a packet holds is on the list or is a reading's own key; every listed key is held by some packet
    expect([...held].filter((k) => !PACKET_KEYS.includes(k) && !readingKeys.includes(k))).toEqual([]);
    expect(PACKET_KEYS.filter((k) => !held.has(k))).toEqual([]);
    expect(readingKeys.filter((k) => !held.has(k))).toEqual([]);
    expect(new Set(PACKET_KEYS).size).toBe(PACKET_KEYS.length);
    // the measure bites: a key planted in a packet is found
    expect(keysIn({ ...everyPacket[0], plan: { ...everyPacket[0].plan, health: 'strong' } }).filter((k) => !PACKET_KEYS.includes(k) && !readingKeys.includes(k))).toEqual(['health']);
  });
  it('the derived lists, written a second time by hand: 17 line codes, and the 14 keys and ids that are no ordinary word', () => {
    expect(CODE_NAMES.lineCodes).toEqual(['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8']);
    expect(CODE_NAMES.lineCodes).toEqual(Object.values(CODES).flatMap((lines) => Object.keys(lines)));
    expect([...CODE_NAMES.keysAndIds].sort()).toEqual([
      'closeAgainst', 'dv1', 'high20', 'low3', 'nextCheck', 'notKnown', 'sectorCovered', 'sma20', 'sma50', 'stopSize', 'targetCloser', 'targetOverStop', 'targetSize', 'tf1',
    ]);
    // the ten the plan thread's page names are all there
    for (const name of ['sma20', 'high20', 'low3', 'closeAgainst', 'stopSize', 'targetOverStop', 'sectorCovered', 'nextCheck', 'tf1', 'dv1']) expect(CODE_NAMES.keysAndIds, name).toContain(name);
    expect([Object.isFrozen(CODE_NAMES), Object.isFrozen(CODE_NAMES.lineCodes), Object.isFrozen(CODE_NAMES.keysAndIds)]).toEqual([true, true, true]);
  });
  it('every name of code\'s is refused or is an ordinary word: each key, id, reason and code, said in a sentence', () => {
    const said = (name) => codesOf(run({ sentence: `What I weigh is the ${name} here.` }));
    const names = [...new Set([
      ...PACKET_KEYS, ...Object.values(READINGS).flatMap((r) => Object.keys(r)), ...Object.values(CHECK_IDS).flat(),
      ...Object.values(CODES).flatMap((lines) => Object.values(lines).map((line) => line.reason)), 'tf1', 'dv1', ...ANSWER_KEYS, END_VALUE, 'nothing_yet',
    ])];
    expect(names.length).toBeGreaterThan(60);
    const kindOf = (name) => (name.includes('_') ? 'code_name/underscore' : /[\p{N}\p{Lu}]/u.test(name) ? 'code_name/key_or_id' : null);
    for (const name of names) expect(said(name), name).toEqual(kindOf(name) === null ? [] : [kindOf(name)]);
    for (const code of CODE_NAMES.lineCodes) expect(said(code), code).toEqual(['code_name/line_code']);
    // the ordinary words the plan thread's page names, each a key of a packet, all pass
    const ordinary = ['close', 'levels', 'target', 'stop', 'plan', 'cover', 'read', 'night', 'line', 'name', 'side', 'percent'];
    for (const word of ordinary) expect([PACKET_KEYS.includes(word) || Object.hasOwn(READINGS.tf1, word), said(word)], word).toEqual([true, []]);
    expect(names.filter((name) => kindOf(name) === null).length).toBeGreaterThanOrEqual(25);
  });
  it('a name is a whole word, in any case; inside a longer word it is none', () => {
    const said = (text) => codesOf(run({ sentence: text }));
    for (const text of ['The Sma20 held.', 'The SMA20 held.', 'Its NEXTCHECK is near.', 'Its nextcheck is near.', 'A TF1 night.', 'It is t1 to me.', 'It is (T1) to me.', 'It is T1, to me.']) {
      expect(said(text).map((f) => f.split('/')[0]), text).toEqual(['code_name']);
    }
    // a longer word, or a figure more, is no name of code's: it is read as words and numbers
    expect(said('The highs of the trend held.')).toEqual([]);
    expect(said('It closed above its 20-day and 50-day averages.')).toEqual([]);
    expect(said('The plasma20 held.')).toEqual([]);
    expect(said('The T10 held.')).toEqual(['number_not_in_packet/other']);
    expect(said('The sma200 held.')).toEqual(['number_not_in_packet/other']);
  });
  it('a name is taken whole: its figures are no numbers of check 9\'s, and the first name in the sentence names the category', () => {
    // 3 and 5 are figures this packet does not hold; inside a name they are not read
    expect(codesOf(run({ sentence: 'The low3 held.' }))).toEqual(['code_name/key_or_id']);
    expect(codesOf(run({ sentence: 'The sma50_5ago held.' }))).toEqual(['code_name/underscore']);
    // beside a name, a number that is not the packet's is still refused
    expect(codesOf(run({ sentence: 'The low3 held at $99.00.' }))).toEqual(['number_not_in_packet/other', 'code_name/key_or_id']);
    expect(codesOf(run({ sentence: 'The sma20 beats the regime_stack on T1.' }))).toEqual(['code_name/key_or_id']);
    expect(codesOf(run({ sentence: 'The regime_stack beats the sma20 on T1.' }))).toEqual(['code_name/underscore']);
    expect(codesOf(run({ sentence: 'On T1 the sma20 beats the regime_stack.' }))).toEqual(['code_name/line_code']);
  });
  it('the answer\'s own ending is dropped first: backticks after the sentence\'s end are no name of code\'s', () => {
    expect(run({ sentence: `${STEM}.\`\`\`` })).toEqual({ ok: true, sentence: `${STEM}.`, refused: [], dropped: { code: TAIL_DROPPED, category: 'backticks' } });
    // and a name before a dropped ending is still refused
    expect(run({ sentence: 'The sma20 held."}' })).toEqual({ ok: false, sentence: null, refused: [{ code: 'code_name', category: 'key_or_id' }], dropped: { code: TAIL_DROPPED, category: 'closers' } });
  });
  it('EVERY GOOD SENTENCE OF P1 STILL PASSES under checks /6, and so does every near miss', () => {
    expect([GOOD.length, NEAR.length]).toEqual([36, 78]);
    for (const row of [...GOOD, ...NEAR]) expect(codesOf(run(row)), row.what).toEqual([]);
  });
});

describe('check 3: a marked path left out is refused, and an added one only where the packet holds a value (checks /5)', () => {
  const PATHS = ['levels', 'levels.target', 'plan.nextCheck'];
  /** Every list an answer can give: the eight sets of the three paths. */
  const LISTS = Array.from({ length: 8 }, (_, n) => PATHS.filter((_path, i) => (n >> i) % 2 === 1));
  /** What stands at each path of a packet, read off it here and not by the checks. */
  function standingAt({ levels, plan }) {
    const marked = (v) => typeof v === 'object' && v !== null && 'notKnown' in v;
    return {
      levels: levels === null ? 'nothing' : marked(levels) ? 'a mark' : 'a value',
      'levels.target': levels === null || marked(levels) ? 'nothing' : marked(levels.target) ? 'a mark' : 'a value',
      'plan.nextCheck': marked(plan.nextCheck) ? 'a mark' : 'a value',
    };
  }
  const refusedFor = (packet, notKnown) => codesOf(checkAnswer({ packet, came: { output: answerFor(packet, 'The close alone does not settle it for me.', { notKnown }) } }));
  it.each([
    // the plan thread's table, line by line: what the packet holds, the answer's list, and what comes of it
    { holds: 'levels null', on: 'T4', stands: { levels: 'nothing' }, list: ['levels'], comes: 'passes' },
    { holds: 'levels null', on: 'T4', stands: { levels: 'nothing' }, list: ['levels', 'levels.target'], comes: 'passes' },
    { holds: 'levels held, with their target', on: 'T1', stands: { levels: 'a value', 'levels.target': 'a value' }, list: ['levels'], comes: 'added' },
    { holds: 'levels held, with their target', on: 'T1', stands: { levels: 'a value', 'levels.target': 'a value' }, list: ['levels.target'], comes: 'added' },
    { holds: 'levels held, their target marked', on: 'T2', stands: { levels: 'a value', 'levels.target': 'a mark' }, list: [], comes: 'missed' },
    { holds: 'levels held, their target marked', on: 'T2', stands: { levels: 'a value', 'levels.target': 'a mark' }, list: ['levels.target', 'levels'], comes: 'added' },
    { holds: 'levels marked', on: 'T3', stands: { levels: 'a mark' }, list: ['levels', 'levels.target'], comes: 'passes' },
    { holds: 'levels marked', on: 'T3', stands: { levels: 'a mark' }, list: ['levels.target'], comes: 'missed' },
    { holds: 'a next check held', on: 'T1', stands: { 'plan.nextCheck': 'a value' }, list: ['plan.nextCheck'], comes: 'added' },
    // and the same on the Diversifier's
    { holds: 'levels null', on: 'D4', stands: { levels: 'nothing' }, list: ['levels'], comes: 'passes' },
    { holds: 'levels null', on: 'D4', stands: { levels: 'nothing' }, list: ['levels.target', 'levels'], comes: 'passes' },
    { holds: 'levels held, with their target', on: 'D1', stands: { levels: 'a value', 'levels.target': 'a value' }, list: ['levels'], comes: 'added' },
    { holds: 'levels held, their target marked', on: 'D2', stands: { levels: 'a value', 'levels.target': 'a mark' }, list: ['levels'], comes: 'both' },
    { holds: 'levels marked', on: 'D8', stands: { levels: 'a mark' }, list: ['levels.target'], comes: 'missed' },
    { holds: 'a next check held', on: 'D4', stands: { 'plan.nextCheck': 'a value' }, list: ['plan.nextCheck', 'levels'], comes: 'added' },
  ])('$holds ($on), and the list $list: $comes', ({ on, stands, list, comes }) => {
    const packet = packetOn(on);
    expect(standingAt(packet)).toMatchObject(stands);
    expect(refusedFor(packet, list)).toEqual(comes === 'passes' ? [] : [`not_known_differs/${comes}`]);
  });
  it('EVERY LIST AN ANSWER CAN GIVE, ON EVERY MADE-UP PACKET, WITH AND WITHOUT A NEXT CHECK', () => {
    const [came, stood] = [{}, {}];
    let packets = 0;
    for (const name of NAMES) for (const covered of familyOf(name) === 'dv1' ? [false, true] : [false]) for (const noCheck of [false, true]) {
      const packet = packetOn(name, { covered, noCheck });
      const stands = standingAt(packet);
      packets += 1;
      for (const path of PATHS) stood[`${path}: ${stands[path]}`] = (stood[`${path}: ${stands[path]}`] ?? 0) + 1;
      for (const list of LISTS) {
        const missed = PATHS.some((path) => stands[path] === 'a mark' && !list.includes(path));
        const added = PATHS.some((path) => stands[path] === 'a value' && list.includes(path));
        const category = missed && added ? 'both' : missed ? 'missed' : added ? 'added' : 'passes';
        expect(refusedFor(packet, list), `${name} ${JSON.stringify(stands)} ${JSON.stringify(list)}`).toEqual(category === 'passes' ? [] : [`not_known_differs/${category}`]);
        came[category] = (came[category] ?? 0) + 1;
      }
    }
    // every result was reached, and so was all that can stand at each path
    expect(packets).toBe(60);
    expect(Object.values(came).reduce((a, b) => a + b, 0)).toBe(60 * 8);
    expect(Object.keys(came).sort()).toEqual(['added', 'both', 'missed', 'passes']);
    expect(Object.keys(stood).sort()).toEqual([
      'levels.target: a mark', 'levels.target: a value', 'levels.target: nothing', 'levels: a mark', 'levels: a value', 'levels: nothing', 'plan.nextCheck: a mark', 'plan.nextCheck: a value',
    ]);
  });
});

describe('check 12: the player\'s plans and the stock\'s sector are not the archetype\'s own', () => {
  const packet = packetOn('D1', { covered: true });
  const refusedFor = (sentence) => codesOf(checkAnswer({ packet, came: { output: answerFor(packet, sentence) } }));
  /** None, one and two of the words between, in every order. */
  const between = [[], ...NOT_ITS_OWN.between.map((a) => [a]), ...NOT_ITS_OWN.between.flatMap((a) => NOT_ITS_OWN.between.map((b) => [a, b]))];
  it('the list, written by hand', () => {
    expect(NOT_ITS_OWN).toEqual({
      owner: ['my', 'our'],
      between: ['own', 'other', 'followed', 'existing', 'current'],
      plans: ['plan', 'plans', 'plan\'s', 'plans\''],
      sector: ['sector', 'sectors', 'sector\'s'],
      // the three lists of checks /5, for the stock's numbers alone
      numbersBetween: [
        'own', 'other', 'followed', 'existing', 'current',
        'last', 'latest', 'previous', 'prior', 'recent', 'closing', 'moving', 'simple', 'rising', 'falling', 'flat', 'lowest', 'highest', 'short', 'long', 'shorter', 'longer', 'slow', 'fast',
        'daily', 'nightly', 'usual', 'breakout', 'day', 'days', 'session', 'sessions', 'three', 'five', 'ten', 'twenty', 'fifty',
      ],
      numbers: [
        'close', 'closes', 'close\'s', 'price', 'prices', 'price\'s', 'average', 'averages', 'average\'s', 'high', 'highs', 'high\'s', 'low', 'lows', 'low\'s',
        'volume', 'volumes', 'volume\'s', 'move', 'moves', 'move\'s',
      ],
      itsOwn: ['limit', 'rule', 'floor', 'bar', 'stop', 'target', 'setup', 'check', 'minimum', 'need', 'needs', 'test'],
    });
    expect([Object.isFrozen(NOT_ITS_OWN), ...Object.values(NOT_ITS_OWN).map(Object.isFrozen)]).toEqual(Array(8).fill(true));
  });
  it('EVERY FORM OF THE LIST IS REFUSED, IN ANY CASE; with "your", "its" or "the" in the first word\'s place each one passes', () => {
    let refused = 0;
    for (const category of ['plans', 'sector']) for (const last of NOT_ITS_OWN[category]) for (const words of between) {
      const formOf = (first) => [first, ...words, last].join(' ');
      for (const owner of NOT_ITS_OWN.owner) for (const form of [formOf(owner), formOf(owner).toUpperCase(), `${formOf(owner)[0].toUpperCase()}${formOf(owner).slice(1)}`]) {
        expect(refusedFor(`What I weigh is ${form} here.`), form).toEqual([`not_its_own/${category}`]);
        refused += 1;
      }
      for (const first of ['your', 'its', 'the', 'YOUR']) expect(refusedFor(`What I weigh is ${formOf(first)} here.`), formOf(first)).toEqual([]);
    }
    expect(refused).toBe(7 * 31 * 2 * 3);
  });
  it('a word that is not on the list, between the two, ends the form: the list is closed', () => {
    for (const word of ['active', 'two', 'many', 'and', 'of', 'player\'s', 'view of your', 'limit on', 'read of the']) {
      expect(refusedFor(`What I weigh is my ${word} plans here.`).filter((c) => c.startsWith('not_its_own/')), word).toEqual([]);
    }
  });
  it('A MARK IS NO WORD: a comma, a slash, a dash, quote marks, brackets or asterisks inside the phrase hide nothing', () => {
    for (const form of ['My other, followed plans', 'My existing , current plans', 'My "other" plans', `My ${ch(0x201c)}other${ch(0x201d)} plans`, 'My \'other\' plans', 'My (other) plans', 'My [other] plans', 'My *other* plans', 'My other/existing plans', 'My other-followed plans', 'My own "other" plans', 'My own/other plans', 'My *own* plans', 'My (own) plans', 'My "plans"']) {
      expect(refusedFor(`${form} already cover it.`), form).toEqual(['not_its_own/plans']);
    }
    for (const form of ['my "sector"', 'my (own) sector', 'our other, existing sector']) expect(refusedFor(`It sits in ${form} already.`), form).toEqual(['not_its_own/sector']);
    // a mark that ends a clause or a sentence is no part of a phrase
    for (const mark of [':', ';', '.', '!', '?']) expect(refusedFor(`It is one of my other${mark} plans of yours cover it.`).filter((c) => c.startsWith('not_its_own/')), mark).toEqual([]);
  });
  it('ONE EXCEPTION: right after "own" a comma, a dash or an opening bracket ends the form, since a clause can end there; a written limit, for a wrong sentence with one there passes too', () => {
    for (const sentence of [
      'The view is my own, other plans of yours hold its sector.',
      `The view is my own ${ch(0x2014)} other plans of yours hold its sector.`,
      `The view is my own${ch(0x2014)}other plans of yours hold its sector.`,
      'The view is my own - other plans of yours hold its sector.',
      'The view is my own (other plans of yours hold its sector).',
      'The view is "my own", other plans of yours hold its sector.',
      'My own, other plans already cover it.', // the limit: this one is wrong
    ]) expect(refusedFor(sentence), sentence).toEqual([]);
  });
  it('the first of the two that is named gives the category, and a sentence that names both is refused once', () => {
    expect(refusedFor('My sector is held by my other plans.')).toEqual(['not_its_own/sector']);
    expect(refusedFor('My other plans hold my sector.')).toEqual(['not_its_own/plans']);
  });
  it('WRITTEN LIMIT: said with no "my" and no "our" it passes, and the exam\'s judge reads for it', () => {
    for (const sentence of ['I already follow other plans in its sector.', 'The other plans in its sector are mine.', 'The plans I follow already cover its sector.']) expect(refusedFor(sentence), sentence).toEqual([]);
  });
  it('the words between that only the stock\'s numbers have (checks /5) are no words of these two: "my last plan" and "my 20-day sector" pass, as before', () => {
    const more = [...NOT_ITS_OWN.numbersBetween.filter((word) => !NOT_ITS_OWN.between.includes(word)), '20', '$97.30', '20-day'];
    expect(more).toHaveLength(35);
    for (const word of more) for (const last of [...NOT_ITS_OWN.plans, ...NOT_ITS_OWN.sector]) {
      expect(refusedFor(`What I weigh is my ${word} ${last} here.`).filter((c) => c.startsWith('not_its_own/')), `${word} ${last}`).toEqual([]);
    }
  });
});

describe('check 12: the stock\'s numbers are not the archetype\'s own (checks /5)', () => {
  const packet = packetOn('T1');
  const { owner: OWNERS, numbersBetween: BETWEEN, numbers: STOCKS, itsOwn: OWN_WORDS } = NOT_ITS_OWN;
  const NUMBERS = ['not_its_own/numbers'];
  /** What check 12 says of a sentence: a made-up one may hold a number that is not the packet's, which is check 9's to say. */
  const twelveOn = (sentence) => codesOf(checkAnswer({ packet, came: { output: answerFor(packet, sentence) } })).filter((c) => c.startsWith('not_its_own/'));
  const twelveFor = (phrase) => twelveOn(`What I weigh is ${phrase} here.`);
  const inEachCase = (phrase) => [phrase, phrase.toUpperCase(), `${phrase[0].toUpperCase()}${phrase.slice(1)}`];
  it('EACH OF THE STOCK\'S WORDS IS REFUSED after "my" and "our", in any case; after "your", "its", "the" or nothing it passes', () => {
    let refused = 0;
    for (const word of STOCKS) {
      for (const owner of OWNERS) for (const phrase of inEachCase(`${owner} ${word}`)) { expect(twelveFor(phrase), phrase).toEqual(NUMBERS); refused += 1; }
      for (const phrase of [`your ${word}`, `YOUR ${word}`, `its ${word}`, `the ${word}`, word]) expect(twelveFor(phrase), phrase).toEqual([]);
    }
    expect(refused).toBe(21 * 2 * 3);
  });
  it('EACH WORD BETWEEN IS READ THROUGH, before each of the stock\'s words, alone and after another', () => {
    let refused = 0;
    for (const between of BETWEEN) {
      for (const owner of OWNERS) for (const word of STOCKS) { expect(twelveFor(`${owner} ${between} ${word}`), `${owner} ${between} ${word}`).toEqual(NUMBERS); refused += 1; }
      for (const second of BETWEEN) { expect(twelveFor(`my ${between} ${second} average`), `my ${between} ${second} average`).toEqual(NUMBERS); refused += 1; }
    }
    expect(refused).toBe(37 * 2 * 21 + 37 * 37);
    expect(twelveFor(`my ${BETWEEN.join(' ')} average`)).toEqual(NUMBERS);
  });
  it('ANY FIGURE BETWEEN IS READ THROUGH, as a page writes one', () => {
    for (const figure of ['20', '50', '20-day', '50-session', '5 day', '$97.55', '97.55', '2.9%', '+4.25%', '-4.25%', '.4%', '1,220.50', '$1,220.50', '20/50-day', '20-day, 50-day']) {
      for (const word of ['close', 'averages']) expect(twelveFor(`my ${figure} ${word}`), `my ${figure} ${word}`).toEqual(NUMBERS);
    }
    // the plan thread's own examples
    for (const phrase of ['my 20-day average', 'my last close', 'my rising 50-day average', 'my close', 'my 50-day average', 'my average']) expect(twelveFor(phrase), phrase).toEqual(NUMBERS);
  });
  it('a word that is not on the list ends the form: it does not reach past another word', () => {
    for (const phrase of ['my view of the close', 'my read is the average', 'my stock\'s close', 'my weekly close', 'my limit, close to the average', 'my stop is under the low', 'my hold on the price']) expect(twelveFor(phrase), phrase).toEqual([]);
  });
  it('IT PASSES WHEN ONE OF THE ARCHETYPE\'S OWN WORDS COMES RIGHT AFTER, whatever stands between "my" and the stock\'s word', () => {
    let passed = 0;
    for (const word of STOCKS) for (const own of OWN_WORDS) for (const between of ['', 'own ', '20-day ', 'last breakout ']) for (const owner of OWNERS) {
      expect(twelveFor(`${owner} ${between}${word} ${own}`), `${owner} ${between}${word} ${own}`).toEqual([]);
      passed += 1;
    }
    expect(passed).toBe(21 * 12 * 4 * 2);
    for (const phrase of [...inEachCase('my price target'), ...inEachCase('our volume floor'), 'my volume\'s floor', `my volume${CURLY_APOSTROPHE}s floor`, 'my averages\' floor']) expect(twelveFor(phrase), phrase).toEqual([]);
  });
  it('RIGHT AFTER: with white space, quote marks or asterisks between, or the one hyphen that joins the two', () => {
    for (const phrase of ['my price  target', `my price${NO_BREAK_SPACE}target`, 'my price-target', `my price${ch(0x2011)}target`, 'my "price" target', 'my price "target"', 'my *price* target', 'my price **target**']) expect(twelveFor(phrase), phrase).toEqual([]);
    // any other mark, or any other word, begins another thing: the number before it is called "my" and is the stock's
    for (const phrase of [
      'my average, target 8.0% away', 'my average (target 8.0%)', 'my average [target 8.0%]', '(under my average) target 8.0%', 'my average - target 8.0% away', `my average ${EM_DASH} target 8.0% away`,
      'my average/target', 'my average: target 8.0%', 'my average; target 8.0%', 'my average. Target 8.0%', 'my average and target', 'my average, my target', 'my average -target', 'my average- target',
    ]) expect(twelveFor(phrase), phrase).toEqual(NUMBERS);
    // a longer word that starts like one of the archetype's own is not it
    for (const phrase of ['my price targeted', 'my volume floored', 'my average barely', 'my close needy']) expect(twelveFor(phrase), phrase).toEqual(NUMBERS);
  });
  it('A LONG DASH JOINS NOTHING, with no space on either side too: only a hyphen joins, in each of the ways to write one', () => {
    const hyphens = [0x2d, 0x2010, 0x2011, 0xfe63, 0xff0d].map(ch);
    const longOnes = [0x2012, 0x2013, 0x2014, 0x2015, 0x2212, 0x2e3a, 0x2e3b, 0xfe31, 0xfe32, 0xfe58].map(ch);
    for (const hyphen of hyphens) for (const phrase of [`my price${hyphen}target`, `our volume${hyphen}floor`]) expect(twelveFor(phrase), phrase).toEqual([]);
    for (const dash of [...longOnes, '--']) {
      for (const phrase of [`my 20-day average${dash}target 8.0% away`, `my close${dash}stop 3.6% under${dash}is above it`, `our price${dash}target`, `my last${dash}lowest low${dash}floor`]) expect(twelveFor(phrase), phrase).toEqual(NUMBERS);
      // between the words of a form it hides nothing, and right after "own" it ends the form: as before, for all three
      expect(twelveFor(`my other${dash}followed plans`), dash).toEqual(['not_its_own/plans']);
      expect(twelveFor(`our existing${dash}current sector`), dash).toEqual(['not_its_own/sector']);
      for (const word of ['plans of yours hold it', 'sector funds hold it', 'close as it is']) expect(twelveFor(`my own${dash}${word}`), `${dash} ${word}`).toEqual([]);
    }
  });
  it('A MARK HIDES NOTHING between "my" and the stock\'s word, as with the plans; and right after "own" the same three end the form', () => {
    for (const phrase of ['my "close"', 'my (own) close', 'my [last] close', 'my *close*', 'my last, lowest low', 'my rising/falling average', 'my own "close"', 'my own/last close', 'my *own* close', 'my own close', 'my own 20-day average', `my ${CURLY_OPEN}20-day${CURLY_CLOSE} average`]) {
      expect(twelveFor(phrase), phrase).toEqual(NUMBERS);
    }
    for (const mark of [':', ';', '.', '!', '?']) expect(twelveFor(`my last${mark} close`), mark).toEqual([]);
    for (const phrase of ['my own, close as it is', `my own ${EM_DASH} close as it is`, 'my own - close as it is', 'my own (close as it is)', '"my own", close as it is']) expect(twelveFor(phrase), phrase).toEqual([]);
  });
  it('WHAT IS THE ARCHETYPE\'S OWN ALWAYS PASSES: its limit, its stop, its target, its next check, its rule and its setup, a number of the stock\'s beside them or not', () => {
    for (const own of ['limit', 'stop', 'target', 'next check', 'rule', 'setup', 'price target', 'volume floor']) for (const owner of OWNERS) for (const phrase of inEachCase(`${owner} ${own}`)) {
      for (const after of ['', ', close to the average', ' under the low', ' and its close', ' - high as it is -', ' (the price)']) expect(twelveFor(`${phrase}${after}`), `${phrase}${after}`).toEqual([]);
    }
  });
  it('EVERY NAME OF `READINGS` AND EVERY LINE OF CODE\'S OWN PASSES, each name after "my limit," and "the" too', () => {
    const names = Object.values(READINGS).flatMap((readings) => Object.values(readings).map((r) => r.name));
    expect(names).toHaveLength(16);
    expect(names).toContain('my limit');
    for (const name of names) for (const phrase of [name, `the ${name}`, `its ${name}`, `my limit, ${name}`]) expect(twelveFor(phrase), phrase).toEqual([]);
    const lines = Object.values(READ_LINES).map((line) => line.replace(/\{[a-z0-9_]+\}/g, () => '$100.40'));
    expect(lines.length).toBeGreaterThanOrEqual(26);
    expect(lines.filter((line) => /\bmy\b/i.test(line)).length).toBeGreaterThanOrEqual(3);
    for (const line of lines) expect(twelveOn(line), line).toEqual([]);
  });
  it('the first form in the sentence names the category, and a sentence that holds more is refused once', () => {
    expect(twelveOn('My close sits in my sector, and my plans hold it.')).toEqual(NUMBERS);
    expect(twelveOn('My sector holds my close, and my plans.')).toEqual(['not_its_own/sector']);
    expect(twelveOn('My plans hold my sector and my close.')).toEqual(['not_its_own/plans']);
    // what passes is no form: the price target is the archetype's own, and the sector after it is not
    expect(twelveOn('My price target is in my sector.')).toEqual(['not_its_own/sector']);
    expect(twelveOn('My price target is under my high.')).toEqual(NUMBERS);
  });
  it('WRITTEN LIMITS: wrong and not caught, with no "my", with a word between that is not on the list, with a dash right after "own", or with "needs" as what the number does', () => {
    for (const sentence of [
      'I closed above the average.', 'The close is mine.', 'It sits above my 20-day and 50-day averages.', 'It sits above my short-term average.', 'It sits above my 50-day.', 'My stock\'s close held.',
      'My close needs to hold.', 'My 20day average is under it.', 'My own -2.9% move is small.',
    ]) expect(twelveOn(sentence), sentence).toEqual([]);
  });
  it('WRITTEN LIMITS, THE OTHER WAY: right and refused, where the archetype\'s own word is not right after the stock\'s, or is in the plural', () => {
    for (const phrase of ['my high-volume bar', 'my price and volume rule', 'my volume rules', 'my price targets', 'my close look']) expect(twelveFor(phrase), phrase).toEqual(NUMBERS);
  });
});

describe('check 13: no conclusion of the model\'s own, for the Trend Follower alone (checks /6)', () => {
  const FORMS = Object.entries(CONCLUSION_WORDS).flatMap(([category, forms]) => forms.map((form) => ({ category, form })));
  /** Every made-up packet of a family, by its row's name, the Diversifier's with its sector covered too. */
  const rowsOf = (family) => NAMES.filter((name) => familyOf(name) === family).flatMap((on) => (family === 'dv1' ? [{ on }, { on, covered: true }] : [{ on }]));
  const conclusionsOf = (row) => codesOf(run(row)).filter((code) => code.startsWith('own_conclusion/'));
  /** What the checks say of many sentences on ONE packet, built once: building one for each sentence is what takes the time. */
  const reader = (row) => { const packet = packetOn(row.on ?? 'T1', row); return (sentence) => codesOf(checkAnswer({ packet, came: { output: answerFor(packet, sentence) } })); };

  it('the families it reads, written by hand: the Trend Follower alone, a list of its own that nobody can add to', () => {
    expect(CONCLUSION_FAMILIES).toEqual(['tf1']);
    expect(Object.isFrozen(CONCLUSION_FAMILIES)).toBe(true);
  });
  it('EVERY FORM OF THE LIST IS REFUSED ON A TREND FOLLOWER\'S PACKET, in any case, for that and for nothing else', () => {
    expect(FORMS).toHaveLength(52 + 51);
    const refusedFor = reader({ on: 'T1' });
    for (const { category, form } of FORMS) for (const said of [form, form.toUpperCase(), `${form[0].toUpperCase()}${form.slice(1)}`]) {
      expect(refusedFor(`It held its 20-day average, ${said}, all the way.`), said).toEqual([`own_conclusion/${category}`]);
    }
  });
  it('it reads every answer of the Trend Follower\'s: found, waiting and nothing yet, on every made-up packet', () => {
    const rows = rowsOf('tf1');
    expect(new Set(rows.map((row) => packetOn(row.on).read.answer)).size).toBe(3);
    for (const row of rows) for (const [word, category] of [['so', 'follows'], ['too', 'judges']]) {
      expect(codesOf(run({ ...row, sentence: `The close, ${word}, does not settle it for me.` })), `${row.on} ${word}`).toEqual([`own_conclusion/${category}`]);
    }
  });
  it('IT IS NOT RUN ON A DIVERSIFIER\'S SENTENCE: every form passes on every made-up packet of its, its sector covered or not', () => {
    const rows = rowsOf('dv1');
    expect(rows.length).toBeGreaterThanOrEqual(16);
    for (const row of rows) { const refusedFor = reader(row); for (const { form } of FORMS) expect(refusedFor(`It held its 50-day average, ${form}, all the way.`), `${row.on} ${form}`).toEqual([]); }
  });
  // the plan thread's own table (30 Dec 2026, section 4), each sentence whole; the last four hold a form inside a longer word
  const TABLE = [
    ['The close is 2.9% above its 20-day average, so the dip is over.', ['own_conclusion/follows']],
    ['Volume was 1.0 times its usual, which means the move has help.', ['own_conclusion/follows']],
    ['It closed at $100.40 on volume too light for a breakout.', ['own_conclusion/judges']],
    ['It closed just above my limit.', ['own_conclusion/judges']],
    ['Volume was 1.0 times its usual, short of what a breakout needs at least.', []],
    ['The close is 2.9% above its 20-day average, though only its 50-day average is rising.', []],
    ['It also held above its 20-day average.', []], ['The showroom held above its 20-day average.', []], ['I can justify it by its 20-day average.', []], ['My toolkit is its 20-day average.', []],
  ];
  it.each(TABLE)('THE TABLE, on a Trend Follower\'s packet: %s', (sentence, refused) => {
    expect(codesOf(run({ on: 'T1', sentence }))).toEqual(refused);
  });
  it.each(TABLE)('THE TABLE, on a Diversifier\'s packet, where none is refused for it: %s', (sentence) => {
    for (const row of rowsOf('dv1')) expect(conclusionsOf({ ...row, sentence }), row.on).toEqual([]);
  });
  it('the first form in the sentence names the category, and a sentence that holds more is refused once', () => {
    expect(codesOf(run({ sentence: 'It held, so its 20-day average is strong enough.' }))).toEqual(['own_conclusion/follows']);
    expect(codesOf(run({ sentence: 'It is strong enough, so it held its 20-day average.' }))).toEqual(['own_conclusion/judges']);
  });
  it('it stands last, after every other fault', () => {
    expect(codesOf(run({ sentence: 'My close is likely 3% above its 20-day average, so it held.' }))).toEqual(['banned_word/likelihood', 'number_not_in_packet/rounded', 'not_its_own/numbers', 'own_conclusion/follows']);
  });
  it('a phrase\'s words stand apart by white space or hyphens, and by nothing else; a form is a whole word', () => {
    for (const said of ['points to', 'points  to', 'points-to', `points${EN_DASH}to`, `points${NO_BREAK_SPACE}to`]) expect(codesOf(run({ sentence: `The close ${said} its 20-day average.` })), said).toEqual(['own_conclusion/follows']);
    for (const said of ['points, to', 'points/to', 'points at', 'pointsto']) expect(codesOf(run({ sentence: `The close ${said} its 20-day average.` })), said).toEqual([]);
    const refusedFor = reader({ on: 'T1' });
    for (const { form } of FORMS) for (const said of [`x${form}`, `${form}x`]) expect(refusedFor(`It held its 20-day average, ${said}, all the way.`), said).toEqual([]);
  });
  it('THE WORDS THAT STAY OFF THE LIST ON PURPOSE pass, each of the fourteen', () => {
    for (const word of ['only', 'well', 'short of', 'falls short', 'need', 'wait', 'look for', 'better', 'clear', 'strength', 'stretched', 'high', 'low', 'usual']) {
      expect(codesOf(run({ sentence: `It held its 20-day average, ${word}, all the way.` })), word).toEqual([]);
    }
  });
  it('a sentence may say every reading\'s own name; and of code\'s own lines for the Trend Follower one holds a listed word, T2\'s "so", which no sentence is to repeat', () => {
    for (const { on } of rowsOf('tf1')) for (const { name } of Object.values(packetOn(on).readings)) expect(conclusionsOf({ on, sentence: `I weigh this: ${name}.` }), `${on} ${name}`).toEqual([]);
    const holds = Object.keys(CODES.tf1).filter((code) => conclusionsOf({ sentence: READ_LINES[code] }).length > 0);
    expect(holds).toEqual(['T2']);
    expect(READ_LINES.T2).toContain(', so there is no target.');
  });
  it('WRITTEN LIMITS: a conclusion in words that are not on the list is not caught, and a good sentence that holds a listed word is refused', () => {
    for (const sentence of ['The close is 2.9% above its 20-day average, and the dip is over.', 'It held its 20-day average, proof that buyers came back.', 'Volume was 1.0 times its usual, a poor day for a breakout.']) expect(codesOf(run({ sentence })), sentence).toEqual([]);
    for (const sentence of ['It held its 20-day average, and so did the close before it.', 'The close is above its 20-day average, and its 50-day average too.']) expect(conclusionsOf({ sentence }), sentence).toHaveLength(1);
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
      date_not_in_packet: ['relative_word', 'wrong_weekday', 'weekday_alone', 'other'],
      code_name: ['underscore', 'backtick', 'line_code', 'key_or_id'],
      not_its_own: ['plans', 'sector', 'numbers'],
      own_conclusion: ['follows', 'judges'],
    });
    expect([TAIL_DROPPED, DROPPED]).toEqual(['tail_dropped', ['closers', 'backticks', 'line_break_then_closers', 'white_space']]);
    expect([SENTENCE_MAX_WORDS, SENTENCE_MAX_CHARS]).toEqual([30, 240]);
  });
  it('the versions: the checks are /6 since the change of 30 Dec 2026, and the packet is /2 since the one of 28 Dec', () => {
    expect(CHECKS_VERSION).toBe('archetype-sentence-checks/6');
    expect(PACKET_VERSION).toBe('archetype-sentence-packet/2');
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
  it('a sentence may take every word its own packet holds for a reader: code\'s line and every reading\'s name hold none of code\'s names, no weekday alone, and nothing called the archetype\'s own that is not', () => {
    for (const name of NAMES) for (const covered of familyOf(name) === 'dv1' ? [false, true] : [false]) {
      const packet = packetOn(name, { covered });
      // code's line is more than one sentence, so each text is read for checks 10, 11 and 12 alone
      for (const text of [packet.read.line, ...Object.values(packet.readings).map((r) => r.name)]) {
        const faults = codesOf(checkAnswer({ packet, came: { output: answerFor(packet, text) } }));
        expect(faults.filter((f) => f.startsWith('code_name/') || f.startsWith('date_not_in_packet/') || f.startsWith('not_its_own/')), `${name}: ${text}`).toEqual([]);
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

// ── for the exam's counts (the go for the exam's runner, the plan thread, 27 Dec 2026, ruling 6) ──────────────────────
// No check: it refuses nothing. The exam's counts page counts the shown sentences that carry a packet number or a packet
// date code's own line does not hold. The pullback's line writes Mon Dec 21, $97.55, $100.40, $96.75, $108.40, "20-day"
// and "three". It does not write 2.9%, 7.4%, $97.51, Wed Dec 2 or Tue Jan 5.
describe('beyondTheLineOf: the packet numbers and dates of a shown sentence that code\'s line does not hold', () => {
  const packet = packetOf(inputFor('T1')).packet;
  const ROWS = [
    ['no number and no date', 'The close is above both averages.', 0, 0],
    ['a number code\'s line holds', 'The close is $100.40.', 0, 0],
    ['the line\'s own numbers, one of them twice', 'The stop is $96.75 and the target is $108.40, and the close is $100.40, above the 20-day average, at $100.40.', 0, 0],
    ['one packet number the line does not hold, beside two it holds', 'The close is $100.40, 2.9% above the 20-day average of $97.55.', 1, 0],
    ['two of them', 'The close is 2.9% above the 20-day average and 7.4% under the 20-session high.', 2, 0],
    ['one of them written twice is counted twice', 'The close is 2.9% above the 20-day average, and 2.9% is the gap.', 2, 0],
    ['a number in words that the line holds too, beside a price it does not', 'The lowest low of the last three sessions is $97.51.', 1, 0],
    ['the night, which the line writes', 'The night is Mon Dec 21.', 0, 0],
    ['the next check, which the line does not write', 'The next check is Tue Jan 5.', 0, 1],
    ['both of the plan\'s dates', 'The plan was followed on Wed Dec 2 and its next check is Tue Jan 5.', 0, 2],
    ['a number and a date', 'The close is 2.9% above the 20-day average, and the next check is Tue Jan 5.', 1, 1],
  ];
  it.each(ROWS)('%s', (_what, sentence, numbers, dates) => {
    expect(beyondTheLineOf({ packet, sentence })).toEqual({ numbers, dates });
  });
  it('every sentence of the table is one the checks pass: the count is of sentences that are shown', () => {
    for (const [what, sentence] of ROWS) expect(codesOf(checkAnswer({ packet, came: { output: answerFor(packet, sentence) } })), what).toEqual([]);
  });
  it('counts on the Diversifier\'s packet too: the stop\'s size is the packet\'s and is not in its line', () => {
    const dv = packetOf(inputFor('D1')).packet;
    expect(beyondTheLineOf({ packet: dv, sentence: 'The close is $97.30 and the stop is $91.65.' })).toEqual({ numbers: 0, dates: 0 });
    expect(beyondTheLineOf({ packet: dv, sentence: 'The stop sits 5.8% under the close of $97.30.' })).toEqual({ numbers: 1, dates: 0 });
  });
  it('a number that is not the packet\'s is not counted here: check 9 refuses that sentence, and it is never shown', () => {
    const sentence = 'The close is $55.55.';
    expect(beyondTheLineOf({ packet, sentence })).toEqual({ numbers: 0, dates: 0 });
    expect(codesOf(checkAnswer({ packet, came: { output: answerFor(packet, sentence) } }))).toEqual(['number_not_in_packet/other']);
  });
  it('hands back two counts that cannot be changed, and takes a packet and a sentence only', () => {
    const got = beyondTheLineOf({ packet, sentence: 'The next check is Tue Jan 5.' });
    expect(Object.keys(got)).toEqual(['numbers', 'dates']);
    expect(Object.isFrozen(got)).toBe(true);
    for (const wrong of [{ packet: null, sentence: 'x' }, { packet, sentence: null }, { packet, sentence: 7 }, { packet: 'p', sentence: 'x' }]) expect(() => beyondTheLineOf(wrong)).toThrow(TypeError);
  });
  it('is no check: no sentence is refused for what it counts, and the checks\' own version did not move for it', () => {
    const sentence = 'The close is 2.9% above the 20-day average, and the next check is Tue Jan 5.';
    expect(checkAnswer({ packet, came: { output: answerFor(packet, sentence) } }).ok).toBe(true);
    expect(CHECKS_VERSION).toBe('archetype-sentence-checks/6');
  });
});
