// api/_utils/planChecks/paid.js
//
// Beta task 3.2 — THE PAID STEP'S CONTRACT: what a model is handed, what must come back, and the checks on it (rule 9).
// Pure: no clock, no store, no network, no model call. The caller makes the call (the form's own model turn, session 2),
// after it has set the money aside; this file builds the request and judges the answer.
//
// Two steps at most (ruling 4):
//   step one   reads a numbered list of the new things, by title or by one code-written sentence, and answers with the
//              numbers of those that could bear on the plan's reason or its wrong-if. It writes no words.
//   step two   reads the flagged things themselves (a headline with its article's text; a report or a move with its
//              sentence; what one search found, when a flagged thing has no text) and answers one verdict, the one
//              item it rests on, one quote from that item, and one sentence for the player.
//
// Every claim is tied to something handed in (rule 9). Code refuses, by name and without keeping the words:
//   item_not_handed            an item number that is not on the list
//   quote_not_in_item          a quote that is not in that item's text, word for word (explore/matchRule.js quoteIn)
//   quote_too_long             a quote past QUOTE_MAX_CHARS (ruling 4)
//   wrong_if_not_the_models    "the wrong-if was met" on a plan whose wrong-if is a price or a date: code owns those
//                              (rule 7), and the model may not answer for them
//   unreadable                 an answer of the wrong shape
// A refused claim never becomes a guess: check.js ends the check `data_gap` (the reading did not finish).
//
// The model's one sentence is held to the form's own word rules (form.js keptLinesOf: advice, forecasts, price
// targets, a ticker on no list, a date code sets, a number the item does not state). A sentence that fails is not
// kept anywhere: only why, its length and a hash (ruling 10). The claim itself stands, and code's line is used.
//
// A sentence that holds a character nobody can see is REFUSED, never stripped (the plan thread's answer 6 of
// 23 Dec 2026): any character of Unicode's format class (a zero-width space or joiner, the soft hyphen, a direction
// mark, the byte-order mark) or of its control class (a tab and a line break included). Such a character inside a
// word hides the word from every rule below it. The reason is its own, `invisible_character`, and it is tested before
// any other rule reads the sentence. Since 29 Dec 2026 (the word round, section 7) so is a line or a paragraph
// separator, and a mark nobody can see that Unicode files under neither class (a variation selector that belongs to no
// emoji, a joiner of marks, a filler letter). An accent written as a letter and a mark of its own is seen, and passes; so
// does a no-break space. Written limit: a look-alike letter from another alphabet.
//
// WHAT THE SENTENCE MAY NEVER SAY, BY CLASS (the word round, 29 Dec 2026): a forecast, advice, a word of value, a price
// view, talk of the plan. The table is sentenceClasses.js. It is asked last, so it only ever refuses more.
//
// THE SENTENCE FIELD DOES NOT ALWAYS END WHERE THE SENTENCE ENDS (the round after the Gate B sitting, 25 Dec 2026). The
// model can write, inside the field, the characters that would close its answer: a brace, a quote mark and a brace, a
// bracket, three backticks. Our reading adds none of them: the vendor's text is parsed whole, and a character after the
// answer makes the whole answer unreadable. So the check holds the end: a sentence ends at its end mark, with at most
// one closing quote mark or bracket that was opened inside it. Anything after that is a TAIL.
//
// THE ANSWER'S OWN ENDING IS DROPPED, AND ONLY THAT (the plan thread's ruling of 27 Dec 2026, on the exam owner's advice).
// A tail made only of plain closing marks, backticks and white space is the end of the model's answer, not a word of its
// sentence: it is dropped BEFORE any rule reads the sentence, and the kind of what was dropped is recorded
// (`tail_dropped`). A tail with anything else in it is REFUSED (`stray_tail`, tested right after `invisible_character`).
// Every rule then judges the sentence without its ending, so what is stored and shown is what was judged.
//
// A REPORT'S LINE IS CODE'S, always (the same round, section 3): figures are code's to state. When the item a verdict
// rests on is a report, the model's sentence is not judged and not kept (`report_line_is_codes`).
//
// The model is never asked whether a price or a date wrong-if was met, and nothing it answers can end a plan: the
// strongest thing a model's answer can become is `strained` (rule 8).

import { keptLinesOf, wordsFailOf } from '../sharedResearch/form.js';
import { RESEARCH_SESSION_UNIVERSE } from '../sharedResearch/sessionUniverse.js';
import { strayTickersOf } from '../sharedResearch/stepSchema.js';
import { quoteIn, underRule } from '../explore/matchRule.js';
import { publicationNameOf } from '../evidence/publicationNames.js';
import { classFailOf } from './sentenceClasses.js';
import {
  LINE_MAX_CHARS, QUOTE_MAX_CHARS, QUOTE_MIN_CHARS, STEP_ONE_MAX_BYTES, STEP_ONE_OUTPUT_TOKENS, STEP_TWO_MAX_BYTES, STEP_TWO_MAX_ITEMS,
  STEP_TWO_OUTPUT_TOKENS, droppedOf, hasText, isObject, removedOf, sha256,
} from './model.js';

const utf8BytesOf = (s) => Buffer.byteLength(String(s), 'utf8');
const pct = (move) => (Number.isFinite(move) ? `${move > 0 ? '+' : ''}${(Math.round(move * 1000) / 10).toFixed(1)}%` : 'not stored');

export const STEP_ONE_SYSTEM = [
  'You read new items for a research plan that a player follows on one stock. You give no advice and make no forecast.',
  'The plan has a reason (the fact the idea rests on) and a wrong-if (what would show the idea is wrong).',
  'You are given a numbered list of new items: headlines, reported figures and price moves.',
  'For each item decide one thing only: could it bear on the plan\'s reason or on its wrong-if?',
  'An item bears when it reports something about the same business matter as the reason or the wrong-if, for this company or for one of the peers named in the plan.',
  'Routine items do not bear: staff changes away from that matter, analyst ratings, market wraps, and comment on the share price.',
  'Do not judge whether a price level was reached or a date has passed. Code checks those.',
  'Answer with the numbers of the items that could bear. If none could, answer with an empty list. Use only numbers from the list.',
].join('\n');

export const STEP_TWO_SYSTEM = [
  'You read source text for a research plan that a player follows on one stock. You give no advice and make no forecast.',
  'The plan has a reason (the fact the idea rests on) and a wrong-if (what would show the idea is wrong).',
  'You are given up to three numbered items with their text. Read them and give one verdict:',
  '- none: nothing in the items bears on the reason or the wrong-if.',
  '- read_through: an item bears on the reason and does not go against it.',
  '- strained: an item goes against the reason.',
  '- wrong_if_claim: an item reports that the wrong-if has happened. Use it only when the plan says the wrong-if may be claimed.',
  'Name the one item your verdict rests on, by its number.',
  `Give one quote from that item, copied word for word, at least ${QUOTE_MIN_CHARS} and at most ${QUOTE_MAX_CHARS} characters, that shows it.`,
  `Write one plain sentence, at most ${LINE_MAX_CHARS} characters, that says what the item reports. One sentence only. No advice, no forecast, no price target, no date, no ticker other than the plan's own symbols, and no number that is not in the item.`,
  'The sentence is about the item only. Do not mention the plan, the wrong-if or the player, and do not say that anything has ended, was met or was confirmed.',
  'When the item is reported figures, the sentence names them as earnings per share.',
  'When the verdict is none, the item, the quote and the sentence are null.',
  'Do not judge whether a price level was reached or a date has passed. Code checks those.',
].join('\n');

/** The paid steps' prompt versions: a name and the hash of the words, recorded on every paid step (rule 10). */
export const PROMPT_VERSIONS = Object.freeze({
  one: `plan-check-one/1:${sha256(STEP_ONE_SYSTEM).slice(0, 12)}`,
  two: `plan-check-two/1:${sha256(STEP_TWO_SYSTEM).slice(0, 12)}`,
});

export const STEP_ONE_SCHEMA = Object.freeze({
  type: 'object',
  properties: { flagged: { type: 'array', items: { type: 'integer' }, description: 'The numbers of the items that could bear on the reason or the wrong-if.' } },
  required: ['flagged'],
  additionalProperties: false,
});
export const STEP_TWO_VERDICTS = Object.freeze(['none', 'read_through', 'strained', 'wrong_if_claim']);
/** Nullable as the form's own shapes say it (stepSchema.js): through anyOf, every key required, every object closed. */
const nullable = (t) => ({ anyOf: [t, { type: 'null' }] });
export const STEP_TWO_SCHEMA = Object.freeze({
  type: 'object',
  properties: {
    verdict: { type: 'string', enum: [...STEP_TWO_VERDICTS] },
    item: nullable({ type: 'integer', description: 'The number of the one item the verdict rests on.' }),
    quote: nullable({ type: 'string', description: `Word for word from that item, at most ${QUOTE_MAX_CHARS} characters.` }),
    line: nullable({ type: 'string', description: `One plain sentence, at most ${LINE_MAX_CHARS} characters.` }),
  },
  required: ['verdict', 'item', 'quote', 'line'],
  additionalProperties: false,
});

/** A report as the model reads it: code's sentence, with both figures. Earnings per share only, and it says so (ruling 5). */
export const reportSentenceOf = (r) => `${r.symbol} reported earnings per share of ${r.epsActual} for the period ending ${r.period ?? 'not stated'}, on ${r.date}. `
  + `${r.epsEstimate === null ? 'No expected figure was given.' : `The expected figure was ${r.epsEstimate}.`} Earnings per share only: no other figure of the report was read.`;
/** A move as the model reads it: the three one-day moves side by side, nothing compared. */
export const moveSentenceOf = (m, symbol) => `${symbol} closed ${pct(m.move)} on ${m.day}. Its sector fund${m.fundSymbol ? ` ${m.fundSymbol}` : ''} moved ${pct(m.fundMove)} and the market${m.marketSymbol ? ` ${m.marketSymbol}` : ''} ${pct(m.marketMove)}.`;

/** The words of a thing that a quote may come from: a headline's title and the part of its body that was handed in; a report's or a move's sentence. */
export function textOfThing(thing, { symbol, body = thing.body } = {}) {
  if (thing.kind === 'report') return reportSentenceOf(thing);
  if (thing.kind === 'move') return moveSentenceOf(thing, symbol);
  return hasText(body) ? `${thing.title}\n${body}` : thing.title;
}
const headOf = (thing, symbol) => {
  if (thing.kind === 'report') return `[figures] ${reportSentenceOf(thing)}`;
  if (thing.kind === 'move') return `[move] ${moveSentenceOf(thing, symbol)}`;
  // a page the one search found may carry no date: said, never printed as an empty or a null date
  return `[headline] ${thing.title} (${publicationNameOf(thing.source ?? 'source not stated')}, ${hasText(thing.publishedDate) ? thing.publishedDate : 'date not stated'})`;
};
/** Has this thing a text of its own beside its head line: a headline's article text, or the passages the one search returned for a page. */
const hasBody = (thing) => thing.kind !== 'report' && thing.kind !== 'move' && hasText(thing.body);

const textOf = (field) => (hasText(field?.text) ? field.text.trim() : 'not stated');

/** The plan and what changed since the last check, as both steps read them: the plan's own words, and code's facts. */
export function planBlockOf({ plan, counted, wokenBy, sinceDay, first, moves }) {
  const fields = plan?.research?.fields ?? {};
  const symbol = plan.choice.symbol;
  const peers = (Array.isArray(counted) ? counted : []).map((c) => (hasText(c) ? c : c?.symbol)).filter((s) => hasText(s) && s !== symbol);
  const kind = fields.wrongIf?.state === 'filled' && hasText(fields.wrongIf.check) ? fields.wrongIf.check : 'none';
  const said = (m) => (m && m.move !== null && hasText(m.symbol) ? `${m.symbol} ${pct(m.move)}` : null);
  const three = moves ? [said(moves.stock), said(moves.fund), said(moves.market)].filter(Boolean) : [];
  return [
    'PLAN',
    `Stock: ${symbol}${hasText(plan.choice.name) ? ` (${plan.choice.name})` : ''}`,
    `Question: ${textOf(fields.question)}`,
    `Reason: ${textOf(fields.fact)}`,
    `Wrong-if (kind: ${kind}): ${textOf(fields.wrongIf)}`,
    `The wrong-if may be claimed: ${kind === 'news' || kind === 'figure' ? 'yes' : 'no'}`,
    `Peers that count: ${peers.length > 0 ? peers.join(', ') : 'none'}`,
    first ? 'THIS IS THE FIRST CHECK' : `SINCE THE LAST CHECK (${sinceDay})`,
    `Woken by: ${(Array.isArray(wokenBy) ? wokenBy : []).join(', ') || 'not stated'}`,
    ...(three.length > 0 ? [`Moves over the same closes: ${three.join('; ')}`] : []),
  ].join('\n');
}

/**
 * Step one's request: the newest things that fit under STEP_ONE_MAX_BYTES, numbered from 1.
 * @returns {{ system, user, schema, maxOutputTokens, maxBytes, handed: { n: number, thing: object }[], left: object[] }}
 *   `left`: the things that did not fit (the oldest), not handed in
 */
export function stepOneRequestOf({ block, things, symbol }) {
  let count = things.length;
  for (;;) {
    const handed = things.slice(0, count).map((thing, i) => ({ n: i + 1, thing }));
    const user = `${block}\nNEW ITEMS\n${handed.map((h) => `${h.n}. ${headOf(h.thing, symbol)}`).join('\n')}`;
    if (count <= 1 || utf8BytesOf(STEP_ONE_SYSTEM) + utf8BytesOf(user) <= STEP_ONE_MAX_BYTES) {
      return { system: STEP_ONE_SYSTEM, user, schema: STEP_ONE_SCHEMA, maxOutputTokens: STEP_ONE_OUTPUT_TOKENS, maxBytes: STEP_ONE_MAX_BYTES, handed, left: things.slice(count) };
    }
    count -= 1;
  }
}

/**
 * Step one's answer, checked: the flagged numbers that were handed in, each once, in the list's order. A number that
 * was not handed in is refused and counted, never read as an item.
 * @returns {{ ok: true, flagged: number[], refused: number } | { ok: false, code: 'unreadable' }}
 */
export function checkStepOne(output, handed) {
  if (!isObject(output) || !Array.isArray(output.flagged)) return { ok: false, code: 'unreadable' };
  const numbers = new Set(handed.map((h) => h.n));
  const good = new Set(output.flagged.filter((n) => Number.isInteger(n) && numbers.has(n)));
  return { ok: true, flagged: handed.map((h) => h.n).filter((n) => good.has(n)), refused: output.flagged.length - output.flagged.filter((n) => Number.isInteger(n) && numbers.has(n)).length };
}

const cutBody = (body, max) => {
  if (!hasText(body) || body.length <= max) return body;
  const head = body.slice(0, max);
  const at = head.search(/\s\S*$/);
  return (at > 0 ? head.slice(0, at) : head).trimEnd();
};

/**
 * Step two's request: at most STEP_TWO_MAX_ITEMS things with their text, numbered from 1. Bodies are cut further, at a
 * word break, until the request fits under STEP_TWO_MAX_BYTES; each handed thing keeps the text it was handed with
 * (`text`), which is the only text a quote may come from. EVERY THING'S TEXT IS SENT: a headline's article text and a
 * found page's passages alike, so the text a quote is tested against is the text the model was shown.
 * @returns {{ system, user, schema, maxOutputTokens, maxBytes, handed: { n: number, thing: object, text: string }[] }}
 */
export function stepTwoRequestOf({ block, things, symbol }) {
  const list = things.slice(0, STEP_TWO_MAX_ITEMS);
  let max = Math.max(0, ...list.map((t) => (hasText(t.body) ? t.body.length : 0)));
  for (;;) {
    const handed = list.map((thing, i) => ({ n: i + 1, thing, text: textOfThing(thing, { symbol, body: cutBody(thing.body, max) }) }));
    const user = `${block}\nITEMS TO READ\n${handed.map((h) => `${h.n}. ${headOf(h.thing, symbol)}${hasBody(h.thing) ? `\n${cutBody(h.thing.body, max)}` : ''}`).join('\n---\n')}`;
    if (max <= 500 || utf8BytesOf(STEP_TWO_SYSTEM) + utf8BytesOf(user) <= STEP_TWO_MAX_BYTES) {
      return { system: STEP_TWO_SYSTEM, user, schema: STEP_TWO_SCHEMA, maxOutputTokens: STEP_TWO_OUTPUT_TOKENS, maxBytes: STEP_TWO_MAX_BYTES, handed };
    }
    max = Math.floor(max * 0.75);
  }
}

/**
 * What the model's sentence may not speak of: the plan, its wrong-if and the player. Whether a plan has ended, and
 * whether a wrong-if was met, are code's alone to say (rule 7); the sentence is about the item.
 */
const PLAN_WORDS = /\bwrong[\s-]?ifs?\b|\byou(?:rs?)?\b|\b(?:this|the|that) plan\b|\bplan (?:has|is|was|will)\b/i;
/**
 * The abbreviations whose full stop does not end a sentence (a full stop after a single capital letter does not either).
 * Matched whole and by case: "PepsiCo." and "said no." are not on it. None that also ends ordinary sentences is added.
 * WRITTEN LIMIT: a real second sentence that starts right after one of these, or right after a single capital letter, is
 * not caught by the one-sentence rule. Every other word rule still reads the whole text: some of them stop at a full
 * stop, so they read the sentence once more without the full stops that end nothing (lineCheckOf).
 */
export const ABBREVIATIONS_BY_CLASS = Object.freeze({
  // the brief of 25 Dec 2026
  first: Object.freeze(['U.S.', 'U.K.', 'E.U.', 'Inc.', 'Corp.', 'Co.', 'Ltd.', 'vs.', 'No.', 'St.', 'Mr.', 'Ms.', 'Mrs.', 'Dr.', 'Jr.', 'Sr.', 'e.g.', 'i.e.']),
  // the brief of 27 Dec 2026, class by class. May has no short form
  months: Object.freeze(['Jan.', 'Feb.', 'Mar.', 'Apr.', 'Jun.', 'Jul.', 'Aug.', 'Sep.', 'Sept.', 'Oct.', 'Nov.', 'Dec.']),
  // as news desks write them; a chain of capitals ("N.Y.", "D.C.") needs no entry, and the states never cut short have none
  states: Object.freeze(['Ala.', 'Ariz.', 'Ark.', 'Calif.', 'Colo.', 'Conn.', 'Del.', 'Fla.', 'Ga.', 'Ill.', 'Ind.', 'Kan.', 'Ky.', 'La.', 'Md.', 'Mass.', 'Mich.', 'Minn.', 'Miss.', 'Mo.', 'Mont.',
    'Neb.', 'Nev.', 'Okla.', 'Ore.', 'Pa.', 'Tenn.', 'Tex.', 'Vt.', 'Va.', 'Wash.', 'Wis.', 'Wyo.']),
  companiesAndOffices: Object.freeze(['Bros.', 'Cos.', 'Hldgs.', 'Grp.', 'Intl.', 'Mfg.', 'Assn.', 'Assoc.', 'Dept.', 'Div.', 'Govt.', 'Natl.', 'Univ.']),
  titles: Object.freeze(['Gov.', 'Sen.', 'Rep.', 'Prof.', 'Sens.', 'Reps.', 'Gen.', 'Lt.', 'Rev.', 'Hon.', 'Messrs.']),
  amounts: Object.freeze(['approx.', 'Approx.']),
});
export const ABBREVIATIONS = Object.freeze(Object.values(ABBREVIATIONS_BY_CLASS).flat());
/** The endings of a site's name, the one place where a small letter may follow a full stop with no space ("Booking.com"). */
const SITE_ENDINGS = /^(?:com|org|net|ai|io|co|gov|edu|tv)(?![\p{L}\p{N}])/u;
/**
 * A character nobody can see: Unicode's general categories Cf (format) and Cc (control), the two separators of lines and
 * paragraphs (Zl, Zp), and every other character Unicode says to draw nothing for (Default_Ignorable_Code_Point: a
 * variation selector, the combining grapheme joiner, a Hangul filler), with three blanks it does not list (the empty
 * braille cell, a filler of Khitan script, the null notehead). A variation selector right behind a symbol is an emoji's
 * own, and passes; behind a currency sign or a letter it does not. Tested on the
 * sentence as the model wrote it, before it is folded or its spaces are trimmed: that would drop a byte-order mark at
 * either end, and the rule is to refuse, never to strip. The one thing taken off before it is the answer's own ending
 * (withoutAnswersEnd), which may hold a tab or a line break and no other such character.
 */
const UNSEEN_CHARACTER = /[\p{Cf}\p{Cc}\p{Zl}\p{Zp}]|(?!\p{Variation_Selector})[\p{Default_Ignorable_Code_Point}\u{2800}\u{16FE4}\u{1D159}]|(?<![\p{So}\p{Extended_Pictographic}])\p{Variation_Selector}/u;
/** Why a sentence that holds one is not kept. Counted with the other reasons a sentence is replaced by code's line. */
export const INVISIBLE_CHARACTER = 'invisible_character';
/** Why a sentence with anything but the answer's own ending after its end is not kept. */
export const STRAY_TAIL = 'stray_tail';
/** Why no sentence of the model's is judged on a report: the line is code's (not a refusal: it is counted apart). */
export const REPORT_LINE_IS_CODES = 'report_line_is_codes';

/**
 * What the answer's own ending is made of, and nothing else: the plain closing marks, a backtick, and four kinds of white
 * space (a space, a tab, a line feed, a carriage return). A curly quote mark is not one, nor is a no-break space.
 */
const ENDING_CHAR = /^[)\]}"'` \t\n\r]$/;
const END_MARK = /[.!?\u2026\u3002]/;
const WORD_CHAR = /[\p{L}\p{N}]/u;
const IN_WORD = /[\p{L}\p{M}\p{N}&'-]/u;
const OPENER_OF = Object.freeze({ ')': '(', ']': '[' });
/** Characters with no place anywhere in a plain sentence: the first one starts the tail. */
const NEVER_IN_ONE = /[`\\{}]/;
/** What a quote mark may stand after when it opens: a space, an opening bracket, a hyphen, a slash, another quote mark. */
const BEFORE_OPENING = /[\s(["'/-]/;
/**
 * A single capital letter that is a word of its own, or a chain of them ("J.P.", "U.S.A.", "the chief-J. Smith" where a
 * long dash stood): not the last letter of "10-K." or "P/E.".
 */
const LONE_CAPITAL = /(?:^|[\s(["']|(?<=\p{Ll})-)(?:\p{Lu}\.)*\p{Lu}\.$/u;
/** What no plain sentence holds: a field's name in quote marks with its colon and a value ("verdict": "strained"), and a web address. */
const DATA_SHAPE = /(["'])[\p{L}\p{N}_-]+\1\s*:\s*(?:["'{[\d]|(?:null|true|false)\b)|[\p{L}\p{N}]+:\/\//u;
/** A year cut short (the '90s, fiscal '27): its apostrophe opens no quotation. */
const SHORT_YEAR = /^\d\d(?:s|(?![\p{L}\p{N}-]))/u;
/** What may follow the last word of a sentence that has no end mark: a unit or a mark of the word itself. */
const AFTER_LAST_WORD = /[\s%+\u00ae\u2122\u00b0\p{Sc}\p{M}]/u;

/**
 * WHERE THE SENTENCE ENDS, and what comes after. One walk over the text, for the two rules that ask it:
 *   tail     what follows the sentence's end and is not another sentence, or null. It starts at the first of: whatever
 *            follows an end mark, past at most one closing quote mark or bracket that was opened inside; a closing mark
 *            nothing opened; a brace, a backtick or a backslash (none has a place in a plain sentence, so a brace is
 *            never the one closing mark allowed); in a sentence with no end mark, anything after its last word that is not
 *            a unit or a closing mark opened inside; and the first DATA_SHAPE, wherever it stands
 *   second   the word before the first end mark that has more words after it, or null: more than one sentence
 * An end mark that ends nothing: the full stop of ABBREVIATIONS and of a single capital letter; a point inside a number;
 * a full stop inside a site's name; and one right before a comma, a semicolon, a colon, a hyphen, a slash or an
 * apostrophe that goes on with a word, when the word before it starts with a capital or is one letter long (an
 * abbreviation that is not on the list: "Fresno, Calif., plant", "9 a.m., they said"). A sentence that passed an
 * abbreviation has to reach an end mark of its own: with none, the abbreviation's full stop was the end, and what
 * follows it is a tail.
 * WRITTEN LIMITS: words after the last word of a sentence with no end mark at all; words that end in an end mark of their
 * own, after an abbreviation or after a capital word's full stop and a comma ("at Ford., null."); a site's ending glued
 * to the full stop ("tractors.com").
 */
export function endOfSentence(text) {
  const { tail, second } = walkOf(text);
  const at = tail === null ? text.search(DATA_SHAPE) : -1;
  return { tail: at < 0 ? tail : text.slice(at).trim(), second };
}
/**
 * The sentence without the full stops that end nothing: "in the U_S_ could fall". Only for the rules that stop at a full
 * stop. A figure keeps its point: "$1.5 billion" read as "$1_5 billion" would name a price.
 */
function withoutInnerStops(text) {
  const inner = new Set(walkOf(text).inner);
  return [...text].map((c, i) => (inner.has(i) ? '_' : c)).join('');
}
/**
 * The walk itself. `inner`: where the full stops of abbreviations and of sites' names stand (not the points of figures).
 * With a tail, `at` is where it starts and `open` the brackets and quote marks still open there.
 */
function walkOf(text) {
  const chars = [...text];
  const n = chars.length;
  const open = []; // the brackets and quote marks opened and not closed yet, oldest first
  const inner = [];
  let second = null;
  let passed = -1; // right after the last abbreviation's full stop that was passed over, with no end mark since
  const wordAt = (i) => i < n && WORD_CHAR.test(chars[i]);
  const wordsFrom = (i) => chars.slice(i).some((c) => WORD_CHAR.test(c));
  const pastSpaces = (i) => { let k = i; while (k < n && /\s/.test(chars[k])) k += 1; return k; };
  const wordBefore = (i) => { let k = i; while (k > 0 && IN_WORD.test(chars[k - 1])) k -= 1; return chars.slice(k, i).join(''); };
  const found = (from) => ({ tail: chars.slice(from).join('').trim(), second, inner, at: from, open });
  /** Close the newest open `mark`, and everything opened inside it. False when nothing opened it. */
  const close = (mark) => { const at = open.lastIndexOf(mark); if (at < 0) return false; open.length = at; return true; };
  /** Close with the character at `i`. False when it is no closing mark, or nothing inside the sentence opened it. */
  const closeAt = (i) => /[)\]"']/.test(chars[i] ?? '') && close(OPENER_OF[chars[i]] ?? chars[i]);
  /** Where the abbreviation that the full stop at `i` belongs to ends (one on the list, or a single capital letter); -1 for none. */
  const shortFormEnd = (i) => {
    for (const form of ABBREVIATIONS) {
      for (let k = form.indexOf('.'); k >= 0; k = form.indexOf('.', k + 1)) {
        // it stands whole around this full stop, and is not the end of a longer word
        const at = i - k;
        if (at >= 0 && chars.slice(at, at + form.length).join('') === form && !/[\p{L}\p{M}\p{N}&]/u.test(chars[at - 1] ?? '')) return at + form.length - 1;
      }
    }
    return LONE_CAPITAL.test(chars.slice(0, i + 1).join('')) ? i : -1;
  };
  /** A comma, a hyphen and the like at `i`, with a word right after it or after a space. */
  const goesOn = (i) => /[,;:/'-]/.test(chars[i] ?? '') && wordAt(pastSpaces(i + 1));
  /** Pass over the full stop at `i`, which ends nothing. */
  const passOver = (i) => { inner.push(i); passed = i + 1; };

  for (let i = 0; i < n; i += 1) {
    const c = chars[i];
    if (NEVER_IN_ONE.test(c)) return found(i);
    if (c === '(' || c === '[') { open.push(c); continue; }
    if (Object.hasOwn(OPENER_OF, c)) { if (!closeAt(i)) return found(i); continue; }
    if (c === '"') {
      if (close(c)) continue;
      if ((i === 0 || BEFORE_OPENING.test(chars[i - 1])) && !/\s/.test(chars[i + 1] ?? ' ') && wordsFrom(i + 1)) { open.push(c); continue; }
      // inches: a 65" screen, a 65"-wide one
      if (/\d/.test(chars[i - 1] ?? '') && /[\s-]/.test(chars[i + 1] ?? '') && wordAt(i + 2)) continue;
      return found(i);
    }
    if (c === '\'') {
      // before a word it opens, or it is inside a word, or it stands for the first half of a year
      if (wordAt(i + 1)) { if ((i === 0 || BEFORE_OPENING.test(chars[i - 1])) && !SHORT_YEAR.test(chars.slice(i + 1).join(''))) open.push(c); continue; }
      if (close(c)) continue;
      if (!wordsFrom(i + 1) && !END_MARK.test(chars[i + 1] ?? '')) return found(i); // the farmers' orders, the farmers'. are a word's own
      continue;
    }
    if (!END_MARK.test(c)) continue;

    let next = i + 1;
    while (next < n && END_MARK.test(chars[next])) next += 1;
    const oneStop = c === '.' && next === i + 1;
    const formEnd = oneStop ? shortFormEnd(i) : -1;
    if (formEnd > i) { inner.push(i); continue; } // the first full stop of "U.S." or "e.g."
    if (formEnd === i && wordsFrom(next)) {
      // the sentence goes on: a space, a capital or a figure ("J.P.Morgan", "No.1"), a closing mark (the walk asks whether
      // it was opened), or a comma and the like with a word after it
      if (!/[\s\p{Lu}\p{N})\]"]/u.test(chars[next]) && !goesOn(next)) return found(next);
      passOver(i);
      continue;
    }
    if (oneStop && wordAt(next)) {
      const inNumber = /\d/.test(chars[next]) && (i === 0 || /[\d\s(+\p{Sc}-]/u.test(chars[i - 1]));
      const inName = /\p{Ll}/u.test(chars[next]) && (/^\p{Ll}$/u.test(wordBefore(i)) || SITE_ENDINGS.test(chars.slice(next).join('')));
      if (!inNumber && !inName) return found(next);
      if (inName) inner.push(i);
      continue;
    }
    const word = wordBefore(i);
    if (closeAt(next)) next += 1;
    if (!wordsFrom(next)) {
      const rest = found(next);
      return rest.tail === '' ? { tail: null, second, inner } : rest;
    }
    if (/\s/.test(chars[next])) {
      second ??= word;
      passed = -1;
    } else {
      if (!(goesOn(next) && (/^\p{Lu}/u.test(word) || [...word].length === 1))) return found(next);
      passOver(i);
    }
    i = next - 1;
  }

  // no end mark at the end. An abbreviation was the last to have one: that was the end, and this is what follows it
  if (passed >= 0) return found(passed);
  // and none before: after the last word, only its own unit and the closing marks opened before it
  const last = chars.findLastIndex((c) => WORD_CHAR.test(c));
  const stray = chars.findIndex((c, i) => i > last && !AFTER_LAST_WORD.test(c) && !/[)\]}"']/.test(c));
  return stray < 0 ? { tail: null, second, inner } : found(last + 1);
}

/** A sentence with only its brackets, quote marks and dashes folded to the plain ones: every other character stays as written. */
const marksFolded = (s) => s.replace(/[\p{Ps}\p{Pe}\p{Pi}\p{Pf}\p{Pd}]/gu, (c) => underRule(c));

/**
 * The sentence without the end of the model's own answer (the ruling of 27 Dec 2026). What follows the sentence's end is
 * dropped only when every character of it is an ENDING_CHAR; else the text stays exactly as written, for the rules below
 * to refuse. Plain spaces alone are no ending: they are trimmed as they always were.
 * Never dropped, though it is made of nothing else: a mark that closes something the sentence opened; a quote mark right
 * after a figure of any kind (65", inches) or after a word (the farmers') where no end mark stands between them, since it may be the
 * word's own; and an ending with no word in front of it, which is no sentence.
 * @returns {{ text: string, dropped: null|'closers'|'backticks'|'line_break_then_closers' }}
 */
function withoutAnswersEnd(line) {
  const asWritten = { text: line, dropped: null };
  const chars = [...line];
  const folded = marksFolded(line);
  if ([...folded].length !== chars.length) return asWritten; // the walk's places are the text's own, or nothing is dropped
  const walk = walkOf(folded);
  // a tail starts right behind the last character a reader sees: white space before its first mark is part of it
  let at = walk.tail === null ? chars.length : walk.at;
  while (at > 0 && (/\s/.test(chars[at - 1]) || UNSEEN_CHARACTER.test(chars[at - 1]))) at -= 1;
  const ending = chars.slice(at);
  if (!ending.every((c) => ENDING_CHAR.test(c)) || ending.every((c) => c === ' ')) return asWritten;
  if (!chars.slice(0, at).some((c) => WORD_CHAR.test(c))) return asWritten;
  if (walk.tail !== null && ending.some((c) => walk.open.includes(OPENER_OF[c] ?? c))) return asWritten;
  if ((ending[0] === '"' && /\p{N}/u.test(chars[at - 1])) || (ending[0] === '\'' && WORD_CHAR.test(chars[at - 1]))) return asWritten;
  const text = ending.join('');
  return { text: chars.slice(0, at).join(''), dropped: /^[ \t]*[\n\r]/.test(text) ? 'line_break_then_closers' : text.includes('`') ? 'backticks' : 'closers' };
}

/**
 * The kind of the first character nobody can see: a separator of lines or paragraphs, a mark that is drawn as nothing, a
 * tab, a line break by what comes after it (white space passed over), or any other.
 */
function unseenKindOf(line) {
  const m = line.match(UNSEEN_CHARACTER);
  if (/[\p{Zl}\p{Zp}]/u.test(m[0])) return 'line_separator';
  if (!/[\p{Cf}\p{Cc}]/u.test(m[0])) return 'mark_in_word';
  if (m[0] === '\t') return 'tab';
  if (!/[\n\v\f\r\u0085]/.test(m[0])) return 'other';
  const [after = ''] = line.slice(m.index).replace(/^[\s\u0085]+/u, '');
  return WORD_CHAR.test(after) ? 'line_break_then_word' : 'line_break_then_other';
}
/** The word before the end mark: a capital and at most four letters (it may be an abbreviation that is not on the list), or any other. */
const secondKindOf = (word) => (/^\p{Lu}/u.test(word) && (word.match(/\p{L}/gu) ?? []).length <= 4 ? 'after_short_capital_word' : 'other');

/** The letters a share class is written with ("BRK-B"). */
const SHARE_CLASSES = Object.freeze([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']);
/** No symbol at all: handed this, the shared rule gives back every ticker-shaped word of a text. */
const NO_SYMBOL = Object.freeze({ has: () => false });
/**
 * The universe the ticker rule is handed: the check's own, and a word in capitals that stands in the handed item's own
 * text and is no symbol on the research directory ("the FAA", "BMW", "NASA": the ruling of 27 Dec 2026). A word that IS a
 * symbol there and not on the check's list is another stock's ticker, and is refused as before, item or no item. So is a
 * word whose share classes alone are symbols: of "MOG/B" the ticker rule reads "MOG", and the list holds "MOG-A" and "MOG-B".
 */
function withItemWords(universe, itemText) {
  const inItem = new Set(strayTickersOf(itemText, NO_SYMBOL));
  const isSymbol = (s) => universe.has(s) || RESEARCH_SESSION_UNIVERSE.has(s);
  const isAStocks = (s) => isSymbol(s) || SHARE_CLASSES.some((c) => isSymbol(`${s}-${c}`));
  return {
    has: (s) => universe.has(s),
    allowsWord: (w) => universe.allowsWord?.(w) === true || (inItem.has(w) && !isAStocks(w.replace('.', '-'))),
  };
}

/**
 * What stands after a company's name on a list of stocks and is no part of what the company is called: its legal form and
 * its kind of share ("HP Inc", "Deere & Company", "CoreWeave, Inc. Class A Common Stock").
 */
const LEGAL_FORM = /(?:,?\s+(?:&\s*|and\s+)?(?:Inc|Incorporated|Corp|Corporation|Co|Company|Ltd|Limited|plc|p\.l\.c|N\.?V|S\.?A|AG|SE|L\.?P|LLC|LLP|Class [A-Z]|(?:Common|Ordinary|American Depositary) (?:Stock|Shares?)|ADS|ADR)\.?)+$/i;
/** The ways the plan's company is written: its name as the plan writes it, and the same without its legal form. */
const nameFormsOf = (name) => [...new Set([name.trim(), name.trim().replace(LEGAL_FORM, '')])];
/** A name stands whole: no letter, figure or mark of a longer word or of an amount beside it ("3M" is not in "$3M" or "13M"). */
const RIGHT_BEFORE_A_NAME = /[\p{L}\p{M}\p{N}\p{Sc}&.-]$/u;
const RIGHT_AFTER_A_NAME = /^(?:[\p{L}\p{M}\p{N}&%]|[.,-]\p{N}|[.-]\p{Lu})/u;
/**
 * The sentence with the plan's own company name set aside (the ruling of 27 Dec 2026: the name always passes, whatever
 * marks it holds). The name as the plan writes it, and the same without its legal form, each become one plain word of the
 * same length that stands nowhere else in the sentence; `back` puts the name back, letter for letter, and `backUnstopped` without
 * the end marks it holds, which end nothing. Null when the plan has no name or the sentence does not hold it.
 */
function withNameAside(line, name) {
  if (!hasText(name) || UNSEEN_CHARACTER.test(name.trim())) return null;
  const put = [];
  let text = line;
  for (const form of nameFormsOf(name)) {
    const first = ['Q', 'X', 'Z', 'J'].find((c) => !text.includes(`${c}z`));
    if (form.length < 2 || first === undefined) continue;
    const word = first.padEnd(form.length, 'z');
    let out = '';
    let from = 0;
    for (let at = text.indexOf(form); at >= 0; at = text.indexOf(form, from)) {
      const end = at + form.length;
      const stands = !RIGHT_BEFORE_A_NAME.test(text.slice(0, at)) && !RIGHT_AFTER_A_NAME.test(text.slice(end));
      out += text.slice(from, at) + (stands ? word : form);
      from = end;
    }
    if (from === 0) continue;
    text = out + text.slice(from);
    put.unshift([word, form]);
  }
  const putBack = (t, written) => put.reduce((s, [word, form]) => s.split(word).join(written(form)), t);
  return text === line ? null : {
    text, names: put.map(([, form]) => form), back: (t) => putBack(t, (form) => form), backUnstopped: (t) => putBack(t, (form) => form.replace(/[.!?]/g, ' ')),
  };
}

/**
 * The model's one sentence, held to this task's own rules and then to the form's word rules. Kept only when it holds
 * no character nobody can see, has nothing after its end, is one sentence, speaks of the item and not of the plan,
 * every unit of it passes the form's rules, and no class of sentenceClasses.js finds a form of its own in it; else `{ text: null, removed }` with why (and, for three of the reasons, one
 * word from a closed list: model.js REMOVED_CATEGORIES), the length and a hash, never its words.
 * The answer's own ending is dropped before any of that, and `dropped` says so (model.js droppedOf), whether the sentence
 * is then kept or refused: a refusal is never hidden by it. A removed sentence's length and hash are those of the
 * sentence that was judged, without that ending.
 * A sentence that is refused and holds the plan's own company name is read once more with the name set aside, and that
 * reading stands: the name's capitals, figure or marks refuse nothing, and nothing else is let by. A sentence that is
 * kept without this is never read twice.
 * @param {string} line
 * @param {{ universe: { has: Function }, itemText: string, itemDate?: string|null, planName?: string|null }} p
 */
export function lineCheckOf(line, p) {
  if (!hasText(line)) return { text: null, removed: [removedOf('no_line', '')] };
  const asWritten = trimmedAndJudged(line, p);
  const aside = asWritten.text === null ? withNameAside(line, p.planName) : null;
  return aside === null ? asWritten : trimmedAndJudged(aside.text, { ...p, aside });
}
function trimmedAndJudged(line, p) {
  const { text, dropped } = withoutAnswersEnd(line);
  return { ...judgedOf(text, p), ...(dropped === null ? {} : { dropped: droppedOf(dropped) }) };
}
const AS_IT_IS = (text) => text;
/** The form's own date rule, asked of a text and of nothing else in it. */
const namesADate = (text) => keptLinesOf(text, { scan: { universe: { has: () => true } }, noDates: true }).removed.includes('names_a_date');
/**
 * The rules themselves, on the sentence without the answer's own ending. `aside`: withNameAside's, when the plan's name was
 * set aside. What is kept, a removed sentence's length and hash, and the last reading of every word rule and of the date
 * rule are of the sentence with the name in it: neither is blind to the words beside the name. (A name that itself holds a
 * date word is a name, and passes.)
 */
function judgedOf(line, { universe, itemText, itemDate = null, planName = null, aside = null }) {
  const back = aside === null ? AS_IT_IS : aside.back;
  // first of all, and before it is trimmed or folded: the length and the hash are those of the string that is read here
  if (UNSEEN_CHARACTER.test(line)) return { text: null, removed: [removedOf(INVISIBLE_CHARACTER, back(line), unseenKindOf(line))] };
  // then its end, on the sentence folded and on the sentence with only its marks folded (a small raised figure after the
  // full stop reads as a plain digit once folded)
  const read = [underRule(line).trim(), marksFolded(line.trim())];
  const walks = read.map(endOfSentence);
  if (walks.some((w) => w.tail !== null)) return { text: null, removed: [removedOf(STRAY_TAIL, back(line), 'other')] };
  const held = [{ fact: itemText, ...(itemDate ? { at: `${itemDate}T12:00:00.000Z` } : {}) }];
  const kept = keptLinesOf(line, { scan: { universe: withItemWords(universe, itemText) }, held, max: LINE_MAX_CHARS, noDates: true });
  if (!(kept.removed.length === 0 && hasText(kept.text))) return { text: null, removed: kept.removedText.map((r) => removedOf(r.code, back(r.text))) };
  // the form's rules passed; now this task's own two, on the sentence AS IT WILL BE STORED, folded (dashes of every
  // kind to a hyphen, every kind of space to one space): an unusual hyphen or a doubled space hides nothing. The
  // length and the hash kept for a removed sentence stay those of the sentence as it was judged, before it is folded.
  const own = back(line.trim());
  const folded = underRule(kept.text);
  if (PLAN_WORDS.test(back(folded)) || PLAN_WORDS.test(own)) return { text: null, removed: [removedOf('plan_words', own)] };
  const second = [endOfSentence(folded), ...walks].find((w) => w.second !== null);
  if (second) return { text: null, removed: [removedOf('more_than_one_sentence', own, secondKindOf(second.second))] };
  // Some of the form's rules look from one word to another and stop at a full stop: a forecast with an abbreviation in
  // the middle ("shares in the U.S. could fall") passed them. So its word rules read the sentence once more, folded and
  // without the full stops that end nothing
  const unstopped = withoutInnerStops(read[0]);
  const why = wordsFailOf(unstopped) || (aside === null ? null : wordsFailOf(back(read[0])) || wordsFailOf(aside.backUnstopped(unstopped))
    || (namesADate(back(read[0])) && !aside.names.some(namesADate) ? 'names_a_date' : null));
  if (why) return { text: null, removed: [removedOf(why, own)] };
  // last, the classes no sentence of the check may fall in, on the same two readings, each with the plan's name in it
  // whichever reading this is: a forecast of the company by name is refused on both. The name is put back as the plan
  // writes it, so it is folded with the rest once more ("Campbell’s")
  const p = { names: hasText(planName) ? nameFormsOf(planName).map(underRule) : [], itemText: underRule(itemText) };
  const said = classFailOf(underRule(back(folded)), p) ?? classFailOf(underRule(back(unstopped)), p);
  if (said) return { text: null, removed: [removedOf(said, own)] };
  return { text: back(kept.text), removed: [] };
}

/**
 * Step two's answer, checked (rule 9).
 * @param {object} output  the model's answer
 * @param {{ handed: object[], wrongIfKind: string|null, universe: { has: Function }, planName?: string|null }} p  planName: the plan's company, as the plan writes it
 * @returns {{ ok: true, verdict: 'none' }
 *   | { ok: true, verdict: string, n: number, thing: object, quote: string, line: string|null, removed: object[], lineIsCodes?: string, dropped?: object }
 *   | { ok: false, code: 'unreadable'|'item_not_handed'|'quote_not_in_item'|'quote_too_long'|'quote_too_short'|'wrong_if_not_the_models' }}
 *   `lineIsCodes`: only on a report. The model's sentence was not judged, and nothing of it is kept
 *   `dropped`: only when the answer's own ending stood after the sentence and was dropped: `{ code, category }`
 */
export function checkStepTwo(output, { handed, wrongIfKind, universe, planName = null }) {
  if (!isObject(output) || !STEP_TWO_VERDICTS.includes(output.verdict)) return { ok: false, code: 'unreadable' };
  if (output.verdict === 'none') return { ok: true, verdict: 'none' };
  if (output.verdict === 'wrong_if_claim' && wrongIfKind !== 'news' && wrongIfKind !== 'figure') return { ok: false, code: 'wrong_if_not_the_models' };
  const h = Number.isInteger(output.item) ? handed.find((x) => x.n === output.item) : null;
  if (!h) return { ok: false, code: 'item_not_handed' };
  if (!hasText(output.quote)) return { ok: false, code: 'quote_not_in_item' };
  const quote = output.quote.trim();
  if (quote.length > QUOTE_MAX_CHARS) return { ok: false, code: 'quote_too_long' };
  if (quote.length < QUOTE_MIN_CHARS) return { ok: false, code: 'quote_too_short' };
  if (!quoteIn(underRule(h.text), quote)) return { ok: false, code: 'quote_not_in_item' };
  if (h.thing.kind === 'report') return { ok: true, verdict: output.verdict, n: h.n, thing: h.thing, quote, line: null, removed: [], lineIsCodes: REPORT_LINE_IS_CODES };
  const line = lineCheckOf(output.line, { universe, itemText: h.text, itemDate: h.thing.publishedDate ?? h.thing.day ?? null, planName });
  return { ok: true, verdict: output.verdict, n: h.n, thing: h.thing, quote, line: line.text, removed: line.removed, ...(line.dropped ? { dropped: line.dropped } : {}) };
}
