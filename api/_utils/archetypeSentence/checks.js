// api/_utils/archetypeSentence/checks.js
//
// Beta task 6.1, session 1 — THE CHECKS BEFORE A SENTENCE MAY BE SHOWN, pure: the packet the model was shown and what
// came back, and nothing else. A refused sentence is never shown: code's own line then stands alone.
//
// In this order, and EVERY FAILED CHECK IS KEPT, not only the first:
//    0  an answer arrived, in the answer's shape                         no_answer
//    1  the answer word is the packet's                                  answer_differs
//    2  the reason code is the packet's                                  reason_differs
//    3  the not-known list holds each marked path, and none with a value not_known_differs
//    4  there is a sentence                                              no_sentence
//       ── the answer's own ending is dropped here, before any rule below reads the sentence (tail_dropped: a note) ──
//    5  no character nobody can see                                      invisible_character
//       nothing after the sentence's end                                 stray_tail
//    6  it is one sentence                                               more_than_one_sentence
//    7  at most 30 words and 240 characters                              too_long
//    8  none of rule 5's words                                           banned_word
//    9  every number is in the packet, once formats are made equal       number_not_in_packet
//   10  every date is one of the packet's, and no weekday on its own     date_not_in_packet
//   11  none of code's own names: a key, an id, a line's code            code_name
//   12  no "my plans", "my sector", "my close": not the archetype's own  not_its_own
//   13  no conclusion of the model's own: the Trend Follower ALONE       own_conclusion
// Each reason carries one category of its closed list (model.js REFUSED), so the counts say what kind of fault it was.
//
// WHAT CODE CANNOT CHECK, and the exam measures: a wrong direction word ("above" where the packet says under), a right
// number tied to the wrong thing, the player's plans called the archetype's own with no "my" or "our" ("I already follow
// other plans in its sector"), and whether the sentence weighs what the archetype weighs.
// "I closed above the average" has no "my" either, and is not caught. Nor is a conclusion in words that words.js
// CONCLUSION_WORDS does not hold.

import {
  ANSWER_KEYS, CODE_NAMES, CONCLUSION_FAMILIES, DROPPED, END_FIELD, END_VALUE, NOT_ITS_OWN, NOT_KNOWN_PATHS, REFUSED, SENTENCE_ANSWERS, SENTENCE_MAX_CHARS, SENTENCE_MAX_WORDS,
  TAIL_DROPPED, hasText, isObject, reasonsOf, refusedOf,
} from './model.js';
import { notKnownOf } from './packet.js';
import { UNSEEN_CHARACTER, endOfSentence, folded, marksFolded, secondKindOf, unseenKindOf, withoutAnswersEnd } from './sentenceEnd.js';
import { NUMBER_WORDS, bannedIn, conclusionIn, relativeDaysIn, wordsIn } from './words.js';

/** Why no answer came, as the caller reports it; the last of them is also this file's word for an answer of the wrong shape. */
export const NO_ANSWER = REFUSED.no_answer;

/** What code expects back for a packet: its own answer and reason, and the paths it marked not known. */
export const expectedOf = (packet) => Object.freeze({ answer: packet.read.answer, reason: packet.read.reason, notKnown: Object.freeze(notKnownOf(packet)) });
/** What the packet holds at a not-known path: null where it holds null, or nothing at all (the target of levels that are null, or marked). */
const heldAt = (packet, path) => path.split('.').reduce((at, key) => (isObject(at) && Object.hasOwn(at, key) ? at[key] : null), packet);

const inShape = (output, family) => isObject(output)
  && Object.keys(output).length === ANSWER_KEYS.length && ANSWER_KEYS.every((k) => Object.hasOwn(output, k))
  && SENTENCE_ANSWERS.includes(output.answer) && reasonsOf(family).includes(output.reason)
  && Array.isArray(output.notKnown) && output.notKnown.every((p) => Object.values(NOT_KNOWN_PATHS).includes(p))
  && typeof output.sentence === 'string' && output[END_FIELD] === END_VALUE;

// ── dates ───────────────────────────────────────────────────────────────────
// The forms a date may be written in (accepted as the first look wrote them), for a packet date of 2026-12-18:
//   Fri Dec 18 · Dec 18 · December 18 · Dec 18th · 18 December · 2026-12-18 · 12/18
// In those forms a month's name starts with a capital, as a date's does. A weekday, where written, must be that date's
// ("Tuesday the 5th of January" too).
//
// OUTSIDE THOSE FORMS (after the reader's review, 27 Dec 2026) a date cannot be placed, and is refused:
//   a month's name anywhere else in the sentence, in any case: "Dec-20", "DEC 20", "20-Dec", "all December". In small
//   letters "may", "march" and "mar" are ordinary words, and pass
//   a figure with an ordinal ending: "the 20th", "its 3rd close"
// A WEEKDAY ON ITS OWN IS REFUSED, ALWAYS (session 2, the plan thread, 27 Dec 2026), with a category of its own: a
// weekday's name anywhere outside those forms, in any case, short or whole, one or many ("on Friday", "Mon", "Mondays",
// "Monday's close"). In small letters "sat", "sun", "wed" and "weds" are ordinary words, and pass. A weekday inside a form
// is that date's own: right, it passes; wrong, it is counted as a wrong weekday and never twice.
// WRITTEN LIMITS: a date written in figures alone in a form not listed above ("21.12.", "12-21") is read as numbers.
// And the right weekday of a packet date is refused where no form holds the two together: "Monday 12/21", "Dec 21, a
// Monday".

const MONTH = '(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)(?!\\p{L})';
const WEEKDAY = '(?:(Sun|Mon|Tue|Wed|Thu|Fri|Sat)(?:day|sday|nesday|rsday|urday|s|r|rs)?(?!\\p{L})\\.?,?\\s+(?:the\\s+)?)?';
const YEAR = '(?:,?\\s+(\\d{4})(?![\\p{L}\\p{N}]))?';
const DAY = '(\\d{1,2})(?:st|nd|rd|th)?(?![\\p{L}\\p{N}])';
const MONTHS = Object.freeze(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']);
const DATE_FORMS = Object.freeze([
  // Fri Dec 18, Dec 18th, December 18, 2026
  { pattern: new RegExp(`(?<![\\p{L}\\p{N}])${WEEKDAY}${MONTH}\\.?\\s+${DAY}${YEAR}`, 'gu'), read: (m) => ({ weekday: m[1] ?? null, month: MONTHS.indexOf(m[2].slice(0, 3)) + 1, day: Number(m[3]), year: m[4] ?? null }) },
  // 18 December, Fri 18th of Dec
  { pattern: new RegExp(`(?<![\\p{L}\\p{N}.,$])${WEEKDAY}${DAY}\\s+(?:of\\s+)?${MONTH}\\.?${YEAR}`, 'gu'), read: (m) => ({ weekday: m[1] ?? null, month: MONTHS.indexOf(m[3].slice(0, 3)) + 1, day: Number(m[2]), year: m[4] ?? null }) },
  // 2026-12-18
  { pattern: /(?<![\p{L}\p{N}-])(\d{4})-(\d{2})-(\d{2})(?![\p{L}\p{N}-])/gu, read: (m) => ({ weekday: null, month: Number(m[2]), day: Number(m[3]), year: m[1] }) },
  // 12/18, 12/18/2026
  { pattern: /(?<![\p{L}\p{N}/.$,-])(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?(?![\p{L}\p{N}/]|\.\d)/gu, read: (m) => ({ weekday: null, month: Number(m[1]), day: Number(m[2]), year: m[3] ?? null }) },
]);

/** Every date written in a text in one of the forms, each with where it stands: the earliest first, none inside another. No two forms start at the same place. */
function datesIn(text) {
  const all = DATE_FORMS.flatMap(({ pattern, read }) => [...text.matchAll(pattern)].map((m) => ({ index: m.index, length: m[0].length, ...read(m) })))
    .filter((d) => d.month >= 1 && d.month <= 12 && d.day >= 1 && d.day <= 31)
    .sort((a, b) => a.index - b.index);
  const out = [];
  for (const d of all) if (out.length === 0 || d.index >= out.at(-1).index + out.at(-1).length) out.push(d);
  return out;
}
/** A month's name wherever it stands, in any case. In small letters these three are ordinary words. */
const MONTH_NAME = new RegExp(`(?<!\\p{L})${MONTH}`, 'giu');
const ORDINARY_IN_SMALL_LETTERS = Object.freeze(['may', 'march', 'mar']);
/**
 * A figure with an ordinal ending, in any case, taken whole with its commas and its decimals ("the 20th", "the 1,220th",
 * "the 2.8th"): a day of the month with no month, or a count the packet never writes that way.
 */
const ORDINAL_FIGURE = /\d+(?:,\d{3})*(?:\.\d+)?(?:st|nd|rd|th)(?![\p{L}\p{N}])/giu;
/** What is left of a date once the forms are taken out of a text: each stretch is a date no rule can place. */
function unplacedIn(rest) {
  const months = [...rest.matchAll(MONTH_NAME)].filter((m) => !ORDINARY_IN_SMALL_LETTERS.includes(m[0]));
  return [...months, ...rest.matchAll(ORDINAL_FIGURE)].map((m) => ({ index: m.index, length: m[0].length }));
}
/** A weekday's name wherever it stands, in any case: short or whole, one or many. In small letters these four are ordinary words. */
const WEEKDAY_NAME = /(?<!\p{L})(?:Sun(?:days?)?|Mon(?:days?)?|Tue(?:s|sdays?)?|Wed(?:s|nesdays?)?|Thu(?:r|rs|rsdays?)?|Fri(?:days?)?|Sat(?:urdays?)?)(?!\p{L})/giu;
const WEEKDAYS_ORDINARY_IN_SMALL_LETTERS = Object.freeze(['sat', 'sun', 'wed', 'weds']);
/** What is left of a weekday once the forms are taken out of a text: each one stands on its own. */
const weekdaysAloneIn = (rest) => [...rest.matchAll(WEEKDAY_NAME)].filter((m) => !WEEKDAYS_ORDINARY_IN_SMALL_LETTERS.includes(m[0])).map((m) => ({ index: m.index, length: m[0].length }));
/** A text with the given stretches blanked, each place kept: what is left is read for its numbers. */
function without(text, spans) {
  const chars = text.split('');
  for (const { index, length } of spans) for (let i = index; i < index + length; i += 1) chars[i] = ' ';
  return chars.join('');
}
/** The packet's own dates: the night, the day the plan was followed and its next check where it has one. */
const datesOf = (packet) => [packet.night, packet.plan.followed, packet.plan.nextCheck].filter((d) => isObject(d) && hasText(d.date) && hasText(d.text));
/** Why a written date is not one of the packet's, or null when it is. */
function dateFaultOf(written, dates) {
  const same = dates.filter(({ date }) => Number(date.slice(5, 7)) === written.month && Number(date.slice(8, 10)) === written.day
    && (written.year === null || (written.year.length === 4 ? date.slice(0, 4) === written.year : date.slice(2, 4) === written.year)));
  if (same.length === 0) return 'other';
  return written.weekday !== null && !same.some(({ text }) => text.slice(0, 3) === written.weekday) ? 'wrong_weekday' : null;
}

// ── numbers ─────────────────────────────────────────────────────────────────
// FORMATS MADE EQUAL before comparing: a dollar sign, thousands commas, a leading plus or minus, a percent sign, zeros at
// the end of the decimals ($41.2 equals $41.20) and zeros in front (09 equals 9, .9 equals 0.9) are dropped. A ROUNDING
// IS NOT A FORMAT: "4.3%" for +4.25% would put a number on the page that the page does not show, so it is refused, and
// counted as that. A FIGURE IS ONE OF THE TEN PLAIN ONES: a figure of another script, a fraction sign or a raised figure
// is a number code cannot read, and is refused whatever it says.

const FIGURE = /\d+(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?|(?<![\d.])\.\d+/g;
/** A numeral that is not one of the ten plain figures. */
const OTHER_NUMERAL = /[^\P{N}0-9]/u;
/** A figure as it is compared: no commas, no zeros at the end of its decimals, no zeros before it, and a zero before a bare point. */
function plainFigure(written) {
  const [whole, decimals = ''] = written.replaceAll(',', '').split('.');
  const kept = decimals.replace(/0+$/, '');
  const head = whole.replace(/^0+(?=\d)/, '') || '0';
  return kept === '' ? head : `${head}.${kept}`;
}
/** Is `x` the figure `of` with decimals taken off: cut, or rounded half up? Both are compared as whole numbers. */
function isRounded(x, of) {
  const [[xWhole, xDecimals = ''], [whole, decimals = '']] = [x.split('.'), of.split('.')];
  if (xDecimals.length >= decimals.length) return false;
  const scale = 10n ** BigInt(decimals.length - xDecimals.length);
  const [mine, full] = [BigInt(xWhole + xDecimals), BigInt(whole + decimals)];
  return mine === full / scale || mine === (full + scale / 2n) / scale;
}
const figuresIn = (text) => [...text.matchAll(FIGURE)].map((m) => ({ figure: plainFigure(m[0]), index: m.index }));

/**
 * The texts of a packet a sentence may take a number from: code's line (its dates aside), every reading's name and
 * text, every gap, the levels, and the count of sessions to the next check. Not a code, and not a date.
 */
function numberTextsOf(packet) {
  const line = packet.read.line;
  // the levels' own texts: the stop, the target where it is known, and the sizes. A mark of "not known" holds a code, no number
  const levels = isObject(packet.levels) && !Object.hasOwn(packet.levels, 'notKnown') ? Object.values(packet.levels).filter(hasText) : [];
  const sessions = Number.isSafeInteger(packet.plan.nextCheck?.sessions) ? [String(packet.plan.nextCheck.sessions)] : [];
  return {
    words: [line, ...Object.values(packet.readings).map((r) => r.name)],
    figures: [without(line, datesIn(line)), ...Object.values(packet.readings).flatMap((r) => [r.name, r.text]), ...Object.values(packet.closeAgainst).map((g) => g.percent), ...levels, ...sessions],
  };
}

// ── code's own names ────────────────────────────────────────────────────────
// A SENTENCE IS WORDS (session 2, the plan thread, 27 Dec 2026). Code's names for things are refused, each kind counted
// as its own category:
//   underscore   any underscore, with the letters and figures joined to it: regime_stack, sma50_5ago, pullback_resume
//   backtick     any backtick left once the answer's own ending is off
//   line_code    a line's code as a whole word, in any case: T1 to T9, D1 to D8
//   key_or_id    a key or an id that is no ordinary word, whole and in any case: sma20, closeAgainst, nextCheck, tf1
// The last two lists are model.js CODE_NAMES, derived there from the packet's own lists. A key that is an ordinary word
// (close, levels, target, stop, plan) is on neither, and passes. A NAME IS TAKEN WHOLE: its figures are no numbers of
// check 9's, so one fault is counted once.

const escapedName = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** The names of a list, each as a whole word in any case: no letter, figure or underscore on either side. */
const wholeNames = (names) => new RegExp(`(?<![\\p{L}\\p{N}_])(?:${names.map(escapedName).join('|')})(?![\\p{L}\\p{N}_])`, 'giu');
const CODE_NAME_PATTERNS = Object.freeze([
  Object.freeze({ category: 'underscore', pattern: /[\p{L}\p{N}_]*_[\p{L}\p{N}_]*/gu }),
  Object.freeze({ category: 'backtick', pattern: /`/g }),
  Object.freeze({ category: 'line_code', pattern: wholeNames(CODE_NAMES.lineCodes) }),
  Object.freeze({ category: 'key_or_id', pattern: wholeNames(CODE_NAMES.keysAndIds) }),
]);
/** Every name of code's in a text, each with where it stands and its kind: the earliest first. No two kinds can start at the same place. */
function codeNamesIn(text) {
  return CODE_NAME_PATTERNS.flatMap(({ category, pattern }) => [...text.matchAll(pattern)].map((m) => ({ index: m.index, length: m[0].length, category })))
    .sort((a, b) => a.index - b.index);
}

// ── what is not the archetype's own ─────────────────────────────────────────
// THE PLANS ARE THE PLAYER'S, THE SECTOR IS THE STOCK'S (the plan thread, 28 Dec 2026), AND THE STOCK'S NUMBERS ARE THE
// STOCK'S (29 Dec 2026). The forms are model.js NOT_ITS_OWN, closed lists: "my" or "our", then none or some of the words
// between, then a plan, a sector or a number of the stock's, in any case. The numbers have words between of their own, and any
// figure is one more: "my last close", "my rising 50-day average". IT DOES NOT REACH PAST ANOTHER WORD: "my limit, and your
// other plans cover it" passes. The marks TO_THE_NEXT names are no words, and hide nothing: "my other, followed plans", 'my
// "other" plans'. Any other mark ends the form. ONE EXCEPTION: a clause can end on "own", so a comma, a dash (a hyphen is one)
// or an opening bracket right after it ends the form too: "the view is my own, other plans of yours hold it".
//
// A NUMBER OF THE STOCK'S PASSES WHEN ONE OF THE ARCHETYPE'S OWN WORDS COMES RIGHT AFTER IT: "my price target", "my volume
// floor". Right after it is with white space, quote marks or asterisks between the two and nothing else, or the one hyphen
// that joins them. A comma, a bracket, a slash or any other dash begins another thing, a long dash with no spaces too, and
// here as well a mark hides nothing: "2.9% above my 20-day average, target 8.0% away" is refused.

const oneWordOf = (words) => `(?:${words.map(escapedName).join('|')})`;
/**
 * What stands from one word of a form to the next: white space, quote marks, asterisks, a slash or a closing bracket; and, but
 * for right after "own", a comma, a dash or an opening bracket.
 */
const TO_THE_NEXT = '(?:[\\s"\'*/)\\]]|(?<!own[\\s"\'*/)\\]]*)[,([-])+';
/** The end of a whole word. */
const WHOLE = '(?![\\p{L}\\p{N}_])';
/** A figure, with its dollar sign, its plus, its decimals and its percent sign. A minus or a comma in it is one of the marks above. */
const ANY_FIGURE = '[+$]*(?:\\d+(?:\\.\\d+)?|\\.\\d+)%?';
/** One of the archetype's own words, right after what stands before it. */
const RIGHT_AFTER_ITS_OWN = `(?:[\\s"'*]+|-)${oneWordOf(NOT_ITS_OWN.itsOwn)}${WHOLE}`;
/** None or some of the words between, then one of the last words, whole. */
const thenOne = (between, last) => `(?:${TO_THE_NEXT}${between})*${TO_THE_NEXT}${last}${WHOLE}`;
/** The forms, one named group for each category. A number of the stock's is read with its own "'s", never as the bare word before one. */
const CALLED_ITS_OWN = new RegExp(`(?<![\\p{L}\\p{N}_])${oneWordOf(NOT_ITS_OWN.owner)}(?:${[
  thenOne(oneWordOf(NOT_ITS_OWN.between), `(?:(?<plans>${oneWordOf(NOT_ITS_OWN.plans)})|(?<sector>${oneWordOf(NOT_ITS_OWN.sector)}))`),
  `${thenOne(`(?:${oneWordOf(NOT_ITS_OWN.numbersBetween)}|${ANY_FIGURE})`, `(?<numbers>${oneWordOf(NOT_ITS_OWN.numbers)})`)}(?!'s${WHOLE})(?!${RIGHT_AFTER_ITS_OWN})`,
].join('|')})`, 'iu');
/** The minus sign, and every dash that is no hyphen. The hyphens are "-" and U+2010, and NFKC makes the one that never breaks a U+2010. */
const LONG_DASH = new RegExp(`(?![-${String.fromCodePoint(0x2010)}])[\\p{Pd}${String.fromCodePoint(0x2212)}]`, 'gu');
/**
 * The first thing in a text that is called the archetype's own and is not, as its category; null when there is none. The text
 * comes as written and is folded here: a long dash joins no two words, and once folded it could not be told from a hyphen, so
 * it first gets a space on each side.
 */
function calledItsOwnIn(text) {
  const found = CALLED_ITS_OWN.exec(folded(text.normalize('NFKC').replace(LONG_DASH, ' - ')));
  return found === null ? null : REFUSED.not_its_own.find((category) => found.groups[category] !== undefined);
}

// ── the checks ──────────────────────────────────────────────────────────────

/** The rules on the sentence itself, on what is left once the answer's own ending is off. Every fault, in the checks' order. */
function sentenceFaultsOf(text, packet) {
  const faults = [];
  // 5: before it is folded or cut, so that nothing is stripped unseen
  if (UNSEEN_CHARACTER.test(text)) faults.push(refusedOf('invisible_character', unseenKindOf(text)));
  // its end, on the sentence folded and on the sentence with only its marks folded
  const walks = [folded(text), marksFolded(text.trim())].map(endOfSentence);
  if (walks.some((w) => w.tail !== null)) faults.push(refusedOf('stray_tail', 'other'));
  // 6
  const second = walks.find((w) => w.second !== null)?.second ?? null;
  if (second !== null) faults.push(refusedOf('more_than_one_sentence', secondKindOf(second)));
  // 7: on the sentence as it would be shown
  const shown = text.trim();
  const tooMany = shown.split(/\s+/u).filter(Boolean).length > SENTENCE_MAX_WORDS;
  const tooWide = [...shown].length > SENTENCE_MAX_CHARS;
  if (tooMany || tooWide) faults.push(refusedOf('too_long', tooMany && tooWide ? 'both' : tooMany ? 'words' : 'characters'));
  // 8 to 13: on the sentence folded, so an unusual hyphen, quote mark or space hides nothing
  const plain = folded(text);
  const banned = bannedIn(plain);
  if (banned !== null) faults.push(refusedOf('banned_word', banned.category));

  const written = datesIn(plain);
  const allowed = numberTextsOf(packet);
  const figures = new Set(allowed.figures.flatMap((t) => figuresIn(t).map((f) => f.figure)));
  const words = new Set(allowed.words.flatMap((t) => wordsIn(t, NUMBER_WORDS).map((w) => w.word)));
  // what is left once the dates in an accepted form are out: a month's name or a figure with an ordinal ending there is
  // a date no rule can place (check 10), and that figure is no number of check 9's
  const rest = without(plain, written);
  const unplaced = unplacedIn(rest);
  // code's own names (check 11): each is taken whole, so its figures are no numbers of check 9's either
  const named = codeNamesIn(plain);
  const numbersText = without(rest, [...unplaced.filter((u) => /^\d/.test(rest.slice(u.index))), ...named]);
  // 9: the first number that is not the packet's names the category; a numeral that is no plain figure comes first of all
  const strange = [
    ...(OTHER_NUMERAL.test(text) ? [{ index: -1, category: 'other' }] : []),
    ...figuresIn(numbersText).filter((f) => !figures.has(f.figure)).map((f) => ({ index: f.index, category: [...figures].some((of) => isRounded(f.figure, of)) ? 'rounded' : 'other' })),
    ...wordsIn(numbersText, NUMBER_WORDS).filter((w) => !words.has(w.word)).map((w) => ({ index: w.index, category: 'in_words' })),
  ].sort((a, b) => a.index - b.index);
  if (strange.length > 0) faults.push(refusedOf('number_not_in_packet', strange[0].category));
  // 10: the first date that is not the packet's, or cannot be placed, or the first weekday on its own, or the first word
  // for a day that only a clock can place
  const dates = datesOf(packet);
  const wrong = [
    ...written.map((d) => ({ index: d.index, category: dateFaultOf(d, dates) })).filter((d) => d.category !== null),
    ...unplaced.map((u) => ({ index: u.index, category: 'other' })),
    ...weekdaysAloneIn(rest).map((w) => ({ index: w.index, category: 'weekday_alone' })),
    ...relativeDaysIn(plain).map((w) => ({ index: w.index, category: 'relative_word' })),
  ].sort((a, b) => a.index - b.index);
  if (wrong.length > 0) faults.push(refusedOf('date_not_in_packet', wrong[0].category));
  // 11: the first of code's own names
  if (named.length > 0) faults.push(refusedOf('code_name', named[0].category));
  // 12: it folds the text itself, for it still has to see which dash is a long one
  const calledItsOwn = calledItsOwnIn(text);
  if (calledItsOwn !== null) faults.push(refusedOf('not_its_own', calledItsOwn));
  // 13: for the families on its own short list. For any other family it is not run
  const conclusion = CONCLUSION_FAMILIES.includes(packet.family) ? conclusionIn(plain) : null;
  if (conclusion !== null) faults.push(refusedOf('own_conclusion', conclusion.category));
  return faults;
}

/**
 * The checks on what came back for a packet.
 * @param {object} a
 * @param {object} a.packet  the packet the model was shown (packet.js packetOf)
 * @param {{ output: object } | { noAnswer: string }} a.came  the model's answer as parsed; or why none came, one of NO_ANSWER
 * @returns {{ ok: boolean, sentence: string|null, refused: { code: string, category: string }[], dropped: { code: string, category: string }|null }}
 *   `sentence`  the sentence that may be shown: as the model wrote it, without the answer's own ending and with its outer
 *               spaces cut. Null when anything was refused
 *   `refused`   every failed check, in the checks' order
 *   `dropped`   set when the answer's own ending stood after the sentence and was dropped, whether the sentence is then
 *               shown or refused: a refusal is never hidden by it
 */
export function checkAnswer({ packet, came }) {
  if (!isObject(packet) || !isObject(came)) throw new TypeError('archetypeSentence: the checks take the packet and what came back');
  const result = (refused, sentence = null, dropped = null) => Object.freeze({ ok: refused.length === 0, sentence: refused.length === 0 ? sentence : null, refused: Object.freeze(refused), dropped });
  // 0
  if (!Object.hasOwn(came, 'output')) {
    if (!NO_ANSWER.includes(came.noAnswer)) throw new TypeError('archetypeSentence: why no answer came is one of the list');
    return result([refusedOf('no_answer', came.noAnswer)]);
  }
  const { output } = came;
  if (!inShape(output, packet.family)) return result([refusedOf('no_answer', 'unparseable_output')]);

  const refused = [];
  const expected = expectedOf(packet);
  // 1 and 2
  if (output.answer !== expected.answer) refused.push(refusedOf('answer_differs', 'other'));
  if (output.reason !== expected.reason) refused.push(refusedOf('reason_differs', 'other'));
  // 3: a marked path the answer leaves out, or a path it adds where the packet holds a value. To add one where the packet
  // holds null or nothing is no fault: the levels of a night with no setup are not marked, and there is nothing to know
  const missed = expected.notKnown.some((p) => !output.notKnown.includes(p));
  const added = output.notKnown.some((p) => !expected.notKnown.includes(p) && heldAt(packet, p) !== null);
  if (missed || added) refused.push(refusedOf('not_known_differs', missed && added ? 'both' : missed ? 'missed' : 'added'));
  // 4: nothing at all, or no letter and no figure in it (the answer's ending alone is no sentence)
  if (!/[\p{L}\p{N}]/u.test(output.sentence)) return result([...refused, refusedOf('no_sentence', 'other')]);

  const { text, dropped } = withoutAnswersEnd(output.sentence);
  const note = dropped === null ? null : Object.freeze({ code: TAIL_DROPPED, category: DROPPED.includes(dropped) ? dropped : DROPPED[0] });
  return result([...refused, ...sentenceFaultsOf(text, packet)], text.trim(), note);
}

// ── for the exam's counts ───────────────────────────────────────────────────
// NO CHECK, AND NO CHECK'S CODE: nothing above calls this, and it refuses nothing (the go for the exam's runner, the plan
// thread, 27 Dec 2026, ruling 6). The exam's counts page counts the shown sentences that carry a packet number or a packet
// date that code's own line does not hold. Finding a sentence's numbers and dates is this file's, with its forgiving
// formats, so the count is made here and handed out as two numbers.

/**
 * How many of a sentence's numbers and dates are the packet's and are NOT in code's line.
 *   numbers  each figure, and each number written as a word, that the packet holds (numberTextsOf) and code's line, its
 *            dates aside, does not. A date's own figures and the figures of one of code's names are no numbers here, as in
 *            check 9
 *   dates    each date in an accepted form that is one of the packet's and that code's line does not write
 * Each is counted every time it is written. A number or a date that is not the packet's at all is not counted here: check
 * 9 or check 10 refuses that sentence, and it is never shown.
 * @param {object} a
 * @param {object} a.packet    the packet the model was shown
 * @param {string} a.sentence  a sentence, as it would be shown
 * @returns {{ numbers: number, dates: number }}
 */
export function beyondTheLineOf({ packet, sentence }) {
  if (!isObject(packet) || typeof sentence !== 'string') throw new TypeError('archetypeSentence: the count takes the packet and a sentence');
  const plain = folded(sentence);
  const line = packet.read.line;
  const lineDates = datesIn(line);
  const allowed = numberTextsOf(packet);
  const figuresOf = (t) => figuresIn(t).map((f) => f.figure);
  const wordsOf = (t) => wordsIn(t, NUMBER_WORDS).map((w) => w.word);
  const [packetFigures, lineFigures] = [new Set(allowed.figures.flatMap(figuresOf)), new Set(figuresOf(without(line, lineDates)))];
  const [packetWords, lineWords] = [new Set(allowed.words.flatMap(wordsOf)), new Set(wordsOf(line))];
  // the sentence's numbers, read as check 9 reads them: its dates, a date no rule can place and code's names set aside
  const written = datesIn(plain);
  const rest = without(plain, written);
  const numbersText = without(rest, [...unplacedIn(rest).filter((u) => /^\d/.test(rest.slice(u.index))), ...codeNamesIn(plain)]);
  const numbers = figuresOf(numbersText).filter((f) => packetFigures.has(f) && !lineFigures.has(f)).length
    + wordsOf(numbersText).filter((w) => packetWords.has(w) && !lineWords.has(w)).length;
  // the packet's dates a written date names, placed as check 10 places one; its weekday is not asked again
  const packetDates = datesOf(packet);
  const namedBy = (d) => packetDates.filter(({ date }) => Number(date.slice(5, 7)) === d.month && Number(date.slice(8, 10)) === d.day
    && (d.year === null || (d.year.length === 4 ? date.slice(0, 4) === d.year : date.slice(2, 4) === d.year))).map(({ date }) => date);
  const inLine = new Set(lineDates.flatMap(namedBy));
  const dates = written.map(namedBy).filter((named) => named.length > 0 && !named.some((date) => inLine.has(date))).length;
  return Object.freeze({ numbers, dates });
}
