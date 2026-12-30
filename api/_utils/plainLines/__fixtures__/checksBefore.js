// api/_utils/plainLines/checks.js
//
// Plain plan ideas, Part B: WHAT CODE REFUSES (the build prompt's B5; the go of 27 Dec 2026, section 3). The model
// writes two lines: the plain test, a clause that will be read after "Wrong if", and the plain question. Each is checked
// ALONE; one refused line never refuses the other. A refused line is never shown: the screens keep today's words.
//
// ORDER. First the end of the model's own answer is dropped (tail.js), counted with its category. Then the line meets
// the checks in this order and takes the FIRST reason it meets, with a category under it:
//
//   missing            no line came (the caller's: no call, a failed call, a field left out). Here: an empty field.
//   shape              the clause: a line break, a character nobody sees, a quote mark, a bracket, an end mark (a point
//                      inside a figure is none), a colon, a semicolon, any other mark with no place in a plain line,
//                      a mark at its beginning or at its end (a comma, a dash, an apostrophe: the screens add a full
//                      stop after it), a first word of If, Wrong, It or That, or fewer than two words.
//                      the question: the same, but a colon and a semicolon may stand; it must end in a question mark
//                      and hold no other end mark (exactly one sentence), with no mark before the question mark; and
//                      it begins with a capital letter (or with the company's own name, as that is written).
//   too_long           the clause over 90 characters (not counting "Wrong if"); the question over 140.
//   speaks_of_player   you, your, yours, yourself, yourselves (category `player`); we, our, ours, ourselves, us, I, my,
//                      myself, me (category `first_person`; whole words; "us" in small letters only, "I" as a capital
//                      only); and for a plan from an area or from only a company: idea, view, observation (category
//                      `player`).
//   abbreviation       a word with two or more capital letters, or a capital letter joined to a figure, that is no
//                      word of the company's own name.
//   other_company      a listed company the line names that is not the plan's own and that the stored line does not
//                      name (category `listed`); or a word written with a capital that neither the company's name
//                      nor the stored line holds (category `capital_word`): in the question, not its first word.
//   number             a figure, a day, a month, a number in words or a day of the week that the stored line does not
//                      hold (numbers.js). A figure in the company's own name is no number of the stored line.
//   trade_word         a word or a phrase of the closed list (tradeWords.js, category `list`), or a wording the form's
//                      own honesty rules refuse in every line the model writes (form.js wordsFailOf: advice, a
//                      forecast, a named price; category `honesty`).
//
// THE COMPANY'S OWN NAME PASSES EVERY RULE, whatever marks it holds: it is taken out of the line, as it is written,
// before ANY check reads it (the length alone counts it), and each of its words passes the rules that read one word.
//
// WHAT CODE DOES NOT JUDGE: whether the plain test says the same condition as the stored test, in the same direction.
// The held-out pass and the exam are for that (the build prompt, section 5).
//
// Pure: reads its arguments. Nothing here logs, stores or sends a line.

import { INVESTIGATION_QUESTION_MAX } from '../../../../src/constants/sharedResearch.js';
import { shortNameOf } from '../../../../src/constants/companyShortName.js';
import { companiesNamedBy, wordsFailOf } from '../../sharedResearch/form.js';
import { gameUniverse } from '../../sharedResearch/companies.js';
import { RESEARCH_SESSION_UNIVERSE } from '../../sharedResearch/sessionUniverse.js';
import { withoutAnswersEnd } from '../tail.js';
import { tradeWordIn } from './tradeWordsBefore.js';
import { MONTH_NAMES, OWN_NAME_WORD, storedHoldingsOf, strayNumberOf, withoutNames } from '../numbers.js';

/** The reasons, in the order a line meets them. */
export const REFUSALS = Object.freeze(['missing', 'shape', 'too_long', 'speaks_of_player', 'abbreviation', 'other_company', 'number', 'trade_word']);
/** The clause's length, not counting "Wrong if". */
export const PLAIN_TEST_MAX = 90;
/** The question's length: today's rule for the stored question. */
export const PLAIN_QUESTION_MAX = INVESTIGATION_QUESTION_MAX;
/** The words the route may be: where the plan came from, as the call is told (the go's ruling B2). */
export const ROUTE_WORDS = Object.freeze(['idea', 'area', 'company']);
/** The most of a written line that is kept: a field far past any line is cut for the store, and refused whole anyway. */
export const WRITTEN_KEEP_MAX = 1000;
/** The two lists a line is read against for another company's name: the game's, and the research list. */
const UNIVERSES = Object.freeze([gameUniverse, RESEARCH_SESSION_UNIVERSE]);

const WORD = /[\p{L}\p{N}]+/gu;
/** A word as the capital rules read it: joined by "&" or "/" it is one ("S&P", "P/E", "AT&T"). */
const JOINED_WORD = /[\p{L}\p{N}]+(?:[&/][\p{L}\p{N}]+)*/gu;
const MONTHS = new Set(MONTH_NAMES.flat());

const hasText = (v) => typeof v === 'string' && v.trim().length > 0;
const lengthOf = (s) => [...s].length;
const capitalsIn = (word) => [...word].filter((c) => /\p{Lu}/u.test(c)).length;

/**
 * The plan's company as the checks read it: its symbol, its whole name, its short name (the name the screens say), the
 * ways its name is written, longest first, and each word of its name in small letters.
 */
export function companyOf({ symbol = null, name = null } = {}) {
  const whole = hasText(name) ? name.trim() : hasText(symbol) ? symbol.trim() : '';
  const short = whole ? shortNameOf(whole) : '';
  const written = [...new Set([whole, short].filter(Boolean))].sort((a, b) => b.length - a.length);
  const words = new Set([...whole.matchAll(JOINED_WORD), ...whole.matchAll(WORD)].map((m) => m[0].toLowerCase()));
  return { symbol: hasText(symbol) ? symbol.trim() : null, whole, short, written, words };
}

/** A text with the company's own name, as it is written, taken out: a plain word no rule refuses stands where it stood. */
const withoutOwnName = (text, company) => withoutNames(text, company.written);

// ── shape ────────────────────────────────────────────────────────────────────

const LINE_BREAK = /[\n\r\u0085\u2028\u2029]/u;
const UNSEEN = /[\p{Cc}\p{Cf}]/u;
/** A double quote mark of any kind, an opening single one, and a straight or curly single one that follows no word. */
const QUOTE_MARK = /["\u201C\u201D\u201E\u201F\u00AB\u00BB\u2039\u203A\u2018\u201A\u201B]|(?<![\p{L}\p{N}])['\u2019]/u;
const BRACKET = /[()[\]{}<>\p{Ps}\p{Pe}]/u;
/** An end mark that ends something: a full stop, a question mark, an exclamation mark or "…", but not a point inside a figure. */
const END_MARK = /[!?\u2026\u3002]|\.(?!\d)|(?<!\d)\./u;
/** What a plain line is written with: letters and their marks, figures, plain spaces, and these marks. */
const PLAIN_CLAUSE = /^[\p{L}\p{M}\p{N} ,'\u2019\u2010\u2011\u2013\u2014\-/&%+.\p{Sc}]*$/u;
const PLAIN_QUESTION = /^[\p{L}\p{M}\p{N} ,'\u2019\u2010\u2011\u2013\u2014\-/&%+.\p{Sc}:;?]*$/u;
const NOT_FIRST = new Set(['if', 'wrong', 'it', 'that']);
/** How a line begins and ends: with a letter, a figure or a money sign; and at its end a percent sign too. No other mark. */
const BEGINS_PLAIN = /^[\p{L}\p{N}\p{Sc}]/u;
const ENDS_PLAIN = /[\p{L}\p{N}%\p{Sc}]$/u;
const wordsOf = (s) => [...s.matchAll(WORD)].map((m) => m[0]);

/** The clause's shape: the category of the first rule it breaks, or null. */
function clauseShapeOf(s) {
  if (LINE_BREAK.test(s)) return 'line_break';
  if (UNSEEN.test(s)) return 'invisible';
  if (QUOTE_MARK.test(s)) return 'quote_mark';
  if (BRACKET.test(s)) return 'bracket';
  if (END_MARK.test(s)) return 'end_mark';
  if (s.includes(':')) return 'colon';
  if (s.includes(';')) return 'semicolon';
  if (!PLAIN_CLAUSE.test(s)) return 'mark';
  // the screens write a full stop after the clause, and the card a capital before it: a comma, a dash or an
  // apostrophe at either end would be shown as it stands
  if (!BEGINS_PLAIN.test(s)) return 'begins_with_mark';
  if (!ENDS_PLAIN.test(s)) return 'ends_with_mark';
  const words = wordsOf(s);
  if (words.length < 2) return 'no_words';
  if (NOT_FIRST.has(words[0].toLowerCase())) return 'begins_with';
  return null;
}

/** The question's shape: the category of the first rule it breaks, or null. */
function questionShapeOf(s) {
  if (LINE_BREAK.test(s)) return 'line_break';
  if (UNSEEN.test(s)) return 'invisible';
  if (QUOTE_MARK.test(s)) return 'quote_mark';
  if (BRACKET.test(s)) return 'bracket';
  if (!s.endsWith('?')) return 'no_question_mark';
  if (END_MARK.test(s.slice(0, -1))) return 'more_than_one_sentence';
  if (!PLAIN_QUESTION.test(s)) return 'mark';
  if (!BEGINS_PLAIN.test(s)) return 'begins_with_mark';
  // the question is shown as it is written: a small first letter would be shown small. The company's own name
  // begins a question as that name is written (the word that stands for it here is in small letters)
  if (/^\p{Ll}/u.test(s) && !s.startsWith(OWN_NAME_WORD)) return 'no_capital';
  if (!ENDS_PLAIN.test(s.slice(0, -1))) return 'ends_with_mark';
  if (wordsOf(s).length < 2) return 'no_words';
  return null;
}

// ── speaks of the player ─────────────────────────────────────────────────────

const whole = (words, flags) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${words})(?![\\p{L}\\p{N}])`, flags);
const PLAYER = whole('you|your|yours|yourself|yourselves', 'iu');
const FIRST_PERSON_ANY_CASE = whole('we|our|ours|ourselves|my|myself|me', 'iu');
const FIRST_PERSON_AS_WRITTEN = whole('us|I', 'u');
const PLAYERS_THOUGHT = whole('ideas?|views?|observations?', 'iu');

function speaksOfPlayerOf(s, route) {
  if (PLAYER.test(s)) return 'player';
  if (FIRST_PERSON_ANY_CASE.test(s) || FIRST_PERSON_AS_WRITTEN.test(s)) return 'first_person';
  // a plan from an area or from only a company: the player named it and stated no idea (the go's ruling B2)
  if (route !== 'idea' && PLAYERS_THOUGHT.test(s)) return 'player';
  return null;
}

// ── abbreviation ─────────────────────────────────────────────────────────────

function abbreviationOf(s, company) {
  for (const [word] of s.matchAll(JOINED_WORD)) {
    if (company.words.has(word.toLowerCase())) continue;
    if (capitalsIn(word) >= 2) return 'capitals';
    if (/\p{Lu}/u.test(word) && /\p{N}/u.test(word)) return 'capital_and_figure';
  }
  return null;
}

// ── another company ──────────────────────────────────────────────────────────

/** The listed companies a text names, on both lists, by symbol. */
function listedIn(text, names) {
  const found = new Map();
  for (const universe of UNIVERSES) for (const c of companiesNamedBy(text, { universe, names })) found.set(c.symbol, c);
  return [...found.values()];
}

function otherCompanyOf(s, { company, storedText, question, names }) {
  const allowed = new Set(listedIn(storedText, names).map((c) => c.symbol));
  // a company's other share class is the same company: it is read by its short name
  const other = listedIn(s, names).find((c) => c.symbol !== company.symbol && !allowed.has(c.symbol) && shortNameOf(c.name) !== company.short);
  if (other) return 'listed';
  const stored = new Set(wordsOf(storedText));
  const words = wordsOf(s);
  const stray = words.find((word, i) => /^\p{Lu}/u.test(word)
    && !(question && i === 0)
    && word !== 'I'
    && !MONTHS.has(word)
    && !company.words.has(word.toLowerCase())
    && !stored.has(word));
  return stray === undefined ? null : 'capital_word';
}

// ── the checks, in order ─────────────────────────────────────────────────────

/** A line that never came, with why: the caller's (no call, a failed call), or a field the answer left out. */
export const missingLineOf = (category) => ({ written: null, trimmed: null, refused: { reason: 'missing', category }, shown: null });

const refusedOf = (written, trimmed, reason, category) => ({ written, trimmed, refused: { reason, category }, shown: null });

/**
 * Check one line the model wrote.
 * @param {'test'|'question'} kind
 * @param {*} field  the answer's field, as the model wrote it
 * @param {object} about
 * @param {{ symbol, whole, short, written, words }} about.company  companyOf(...)
 * @param {'idea'|'area'|'company'} about.route  where the plan came from, as the call was told
 * @param {{ text: string, figure?: string|null, day?: string|null }} about.stored  the stored line this one was written
 *   from: the test's text with its figure and its day, or the question's text
 * @param {object} [about.names]  the form's own names by symbol (displayNameOf), when it has any
 * @returns {{ written: string|null, trimmed: null|string, refused: null|{ reason: string, category: string }, shown: string|null }}
 */
export function checkPlainLine(kind, field, { company, route, stored, names = {} }) {
  if (!hasText(field)) return missingLineOf('left_out');
  const question = kind === 'question';
  const written = lengthOf(field) > WRITTEN_KEEP_MAX ? [...field].slice(0, WRITTEN_KEEP_MAX).join('') : field;
  const cut = withoutAnswersEnd(field);
  // plain spaces at either end are no part of a line; any other white space there is refused below, never stripped
  const line = cut.text.replace(/^ +| +$/g, '');
  const refuse = (reason, category) => refusedOf(written, cut.dropped, reason, category);
  // the company's own name passes every rule: the checks read the line without it
  const read = withoutOwnName(line, company);

  const shape = question ? questionShapeOf(read) : clauseShapeOf(read);
  if (shape) return refuse('shape', shape);
  if (lengthOf(line) > (question ? PLAIN_QUESTION_MAX : PLAIN_TEST_MAX)) return refuse('too_long', question ? 'over_140' : 'over_90');
  const speaks = speaksOfPlayerOf(read, route);
  if (speaks) return refuse('speaks_of_player', speaks);
  const short = abbreviationOf(read, company);
  if (short) return refuse('abbreviation', short);
  const storedText = [stored.text, stored.figure].filter(hasText).join(' ');
  const other = otherCompanyOf(read, { company, storedText, question, names });
  if (other) return refuse('other_company', other);
  // the stored line's numbers are read without the company's own name too: a figure in a name is no number of the test
  const held = storedHoldingsOf({ texts: [stored.text, stored.figure].map((t) => withoutOwnName(t, company)), day: stored.day ?? null });
  const number = strayNumberOf(read, held);
  if (number) return refuse('number', number.category);
  if (tradeWordIn(read) !== null) return refuse('trade_word', 'list');
  if (wordsFailOf(read) !== null) return refuse('trade_word', 'honesty');
  return { written, trimmed: cut.dropped, refused: null, shown: line };
}
