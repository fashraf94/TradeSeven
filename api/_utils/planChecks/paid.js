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
// any other rule reads the sentence. Written limits: a look-alike letter from another alphabet, and an invisible
// character that Unicode files under neither of those two classes (a variation selector, a filler letter).
//
// The model is never asked whether a price or a date wrong-if was met, and nothing it answers can end a plan: the
// strongest thing a model's answer can become is `strained` (rule 8).

import { keptLinesOf } from '../sharedResearch/form.js';
import { quoteIn, underRule } from '../explore/matchRule.js';
import { publicationNameOf } from '../evidence/publicationNames.js';
import {
  LINE_MAX_CHARS, QUOTE_MAX_CHARS, QUOTE_MIN_CHARS, STEP_ONE_MAX_BYTES, STEP_ONE_OUTPUT_TOKENS, STEP_TWO_MAX_BYTES, STEP_TWO_MAX_ITEMS,
  STEP_TWO_OUTPUT_TOKENS, hasText, isObject, removedOf, sha256,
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
/** More than one sentence: an end mark with more words after it. (An abbreviation's full stop reads the same; then code's line is used.) */
const SECOND_SENTENCE = /[.!?]["')\]]*\s+\S/;
/** A sentence about reported figures names them (ruling 5: every line that uses the figures says so). */
export const FIGURES_WORDS = /\bearnings per share\b/i;
/**
 * A character nobody can see: Unicode's general categories Cf (format) and Cc (control), and no other. Tested on the
 * sentence exactly as the model wrote it, before it is trimmed or folded: trimming would drop a byte-order mark or a
 * line break at either end, and the rule is to refuse, never to strip.
 */
const UNSEEN_CHARACTER = /[\p{Cf}\p{Cc}]/u;
/** Why a sentence that holds one is not kept. Counted with the other reasons a sentence is replaced by code's line. */
export const INVISIBLE_CHARACTER = 'invisible_character';

/**
 * The model's one sentence, held to this task's own rules and then to the form's word rules. Kept only when it holds
 * no character nobody can see, is one sentence, speaks of the item and not of the plan, names reported figures as
 * earnings per share (`figures`), and every unit of it passes the form's rules; else `{ text: null, removed }` with
 * why, the length and a hash, never its words.
 */
export function lineCheckOf(line, { universe, itemText, itemDate = null, figures = false }) {
  if (!hasText(line)) return { text: null, removed: [removedOf('no_line', '')] };
  // first of all, and on the sentence as it was written: the length and the hash are those of the model's own string
  if (UNSEEN_CHARACTER.test(line)) return { text: null, removed: [removedOf(INVISIBLE_CHARACTER, line)] };
  const held = [{ fact: itemText, ...(itemDate ? { at: `${itemDate}T12:00:00.000Z` } : {}) }];
  const kept = keptLinesOf(line, { scan: { universe }, held, max: LINE_MAX_CHARS, noDates: true });
  if (!(kept.removed.length === 0 && hasText(kept.text))) return { text: null, removed: kept.removedText.map((r) => removedOf(r.code, r.text)) };
  // the form's rules passed; now this task's own three, on the sentence AS IT WILL BE STORED, folded (dashes of every
  // kind to a hyphen, every kind of space to one space): an unusual hyphen or a doubled space hides nothing. The
  // length and the hash kept for a removed sentence stay those of the sentence as the model wrote it.
  const own = line.trim();
  const folded = underRule(kept.text);
  const fails = (rule) => rule.test(folded) || rule.test(own);
  if (fails(PLAN_WORDS)) return { text: null, removed: [removedOf('plan_words', own)] };
  if (fails(SECOND_SENTENCE)) return { text: null, removed: [removedOf('more_than_one_sentence', own)] };
  if (figures === true && !FIGURES_WORDS.test(folded)) return { text: null, removed: [removedOf('figures_not_named', own)] };
  return { text: kept.text, removed: [] };
}

/**
 * Step two's answer, checked (rule 9).
 * @param {object} output  the model's answer
 * @param {{ handed: object[], wrongIfKind: string|null, universe: { has: Function } }} p
 * @returns {{ ok: true, verdict: 'none' }
 *   | { ok: true, verdict: string, n: number, thing: object, quote: string, line: string|null, removed: object[] }
 *   | { ok: false, code: 'unreadable'|'item_not_handed'|'quote_not_in_item'|'quote_too_long'|'quote_too_short'|'wrong_if_not_the_models' }}
 */
export function checkStepTwo(output, { handed, wrongIfKind, universe }) {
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
  const line = lineCheckOf(output.line, { universe, itemText: h.text, itemDate: h.thing.publishedDate ?? h.thing.date ?? h.thing.day ?? null, figures: h.thing.kind === 'report' });
  return { ok: true, verdict: output.verdict, n: h.n, thing: h.thing, quote, line: line.text, removed: line.removed };
}
