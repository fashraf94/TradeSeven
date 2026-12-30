// api/_utils/plainLines/lines.js
//
// Plain plan ideas, Part B: THE PLAIN LINES OF ONE PLAN, as they are worked out and stored (the build prompt's B2, B4
// and B6; the go of 27 Dec 2026, sections 1, 2 and 4). Pure: reads its arguments; no clock, no store, no network, no
// model. The call itself is call.js's; the two writers are sharedResearch/store.js's; what a screen is sent is view.js's.
//
//   plainInputOf     what the call is given, field by field, from a COMPLETE stored form, and nothing else: the
//                    company's short name, where the plan came from as ONE WORD (idea, area or company), the stored
//                    test (its kind, its text, its figure or its day) and the stored question. NEVER the player's typed
//                    words, a source, a finding, a fact, a link, another company, a candidate, a peer, the symbol, a
//                    price level, a close, or the sentence a plan opens with.
//   priceClauseOf    the plain test of a `price` test, written by CODE with the approved fixed words, as a clause that
//                    follows "Wrong if" (no full stop is stored): "{company}'s stock falls {percent}% from its {date}
//                    close", `{date}` the month and the day with no weekday ("Dec 21"). It is written from the stored
//                    value alone, so it is not shown over a stored TEXT that is about something else: one that does not
//                    speak of the stock, the shares or the close, or that names a second event with "or" (the build page
//                    of 29 Dec 2026, section 4 h). A player would read two different warnings, one above the other.
//   plainLinesOf     the record stored beside the form on its session, at `session.plainLines`, never inside the form:
//                    for the test and for the question, the line as the model wrote it, what the trim dropped, whether
//                    it was refused and why, the line shown, and the hash of the stored line it was written from; the
//                    route word that was sent; the call's words version, cost, time and outcome.
//
// THE STORED RECORD'S FIELDS (B6: the exam's harness reads them in one place, here):
//   schema         'plain-lines/1'
//   wordsVersion   the call's words version (prompt.js PLAIN_WORDS_VERSION)
//   state          'done' (the record is written once, when the stage ends)
//   startedAt, at  when the stage began and ended (ISO)
//   route          the route word that was sent: 'idea', 'area' or 'company'
//   call           { made, why, failed, timedOut, model, inputTokens, outputTokens, costUsd, elapsedMs, budgetMs }
//                    made: was a model call made. why (no call): 'no_time', 'spend_refused', 'request_too_large'.
//                    failed (a call that gave no answer): 'timeout', 'model_error', 'bad_answer'. costUsd: the call's own.
//   test           { by, written, trimmed, refused, shown, hash, keeps }
//   question       { by, written, trimmed, refused, shown, hash }
//                    by: 'code' (a price test's line) or 'model': whose line it is, or would be. written: the line as the
//                    model wrote it (null for code's line or none). trimmed: the category of the answer's end that was
//                    dropped, or null (tail.js). refused: null, or { reason, category } (checks.js REFUSALS). A plain
//                    test that was not asked for (the switch at 'question') is `missing`, `question_alone`: no failure.
//                    shown: the line a screen may show, or null. hash: of the stored test or question the line was
//                    written from (view.js). keeps (the test only): does the shown clause keep every number, every day
//                    and every part of a whole of the stored test (true or false; null when no line is shown)? It says
//                    which words lead the clause on the Plans tab's row and in the guide's sheet (view.js, THE THREE
//                    CASES).

import { FORM_WRONG_IF_CHECKS, FORM_PRICE_DIRECTIONS, FORM_PRICE_MOVE_PERCENTS } from '../../../src/constants/sharedResearch.js';
import { cameFromOf } from '../directionPlans/row.js';
import { ROUTE_WORDS, companyOf } from './checks.js';
import { MONTH_NAMES, OWN_NAME_WORD, dayOf, withoutNames } from './numbers.js';
import { keepsParts, namesTwoEvents, speaksOfTheStock, withoutStretches } from './readings.js';
import { PLAIN_LINES_SCHEMA, ROW_CASES, rowCaseOf, testHashOf, questionHashOf } from './view.js';

// what is shown, and the record by its shape: view.js's, handed on so the plain lines have one door for the server's callers
export { PLAIN_LINES_SCHEMA, ROW_CASES, testHashOf, questionHashOf, isPlainLines, writtenFor, rowCaseOf, plainViewOf, followedCopyOf } from './view.js';

const hasText = (v) => typeof v === 'string' && v.trim().length > 0;
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// ── what the call is given ───────────────────────────────────────────────────

/** Where the plan came from, as the one word the call is told: an offered direction is an area; the player stated nothing. */
export function routeWordOf(form, offerId = null) {
  const kind = cameFromOf(form, offerId).kind;
  if (kind === 'thought') return 'idea';
  return kind === 'company' ? 'company' : 'area';
}

/**
 * What the plain lines are written from, or null for a form that gets none: only a COMPLETE form with a chosen company,
 * a filled test of a known kind and a filled question.
 * @returns {null | { company: { symbol, whole, short, written, words }, route: string,
 *   test: { check: string, text: string, value: object|null, figure: string|null, day: string|null }, question: { text: string } }}
 */
export function plainInputOf(form, { offerId = null } = {}) {
  if (!isObject(form) || form.state !== 'complete' || !isObject(form.choice) || !hasText(form.choice.symbol)) return null;
  const w = form.fields?.wrongIf;
  const q = form.fields?.question;
  if (!isObject(w) || w.state !== 'filled' || !hasText(w.text) || !FORM_WRONG_IF_CHECKS.includes(w.check)) return null;
  if (!isObject(q) || q.state !== 'filled' || !hasText(q.text)) return null;
  const value = isObject(w.value) ? w.value : null;
  return {
    company: companyOf({ symbol: form.choice.symbol, name: form.choice.name }),
    route: routeWordOf(form, offerId),
    test: {
      check: w.check,
      text: w.text,
      value,
      figure: w.check === 'figure' && hasText(value?.figure) ? value.figure : null,
      day: w.check === 'date' && dayOf(value?.date) ? value.date : null,
    },
    question: { text: q.text },
  };
}

// ── the price test's line, by code ───────────────────────────────────────────

/** A stored day as the approved words say it: the month's short name and the day, no weekday and no year ("Dec 21"). */
export function closeDayWordsOf(day) {
  const d = dayOf(day);
  if (!d) return null;
  const names = MONTH_NAMES[d.month - 1];
  return `${names[1] ?? names[0]} ${d.day}`;
}

/** A price test's own text without the company's name: as it is written, by its symbol, or by one word of it ("Micron stock falls"). */
const priceTextOf = (text, company) => withoutNames(text, [...company.written, company.symbol])
  .replace(/(?<![\p{L}\p{N}])\p{Lu}[\p{L}\p{N}]*/gu, (word) => (company.words.has(word.toLowerCase()) ? OWN_NAME_WORD : word));

/**
 * The plain test of a `price` test, as a clause (no full stop), or why there is none: code cannot write it (the line is
 * `missing`), or the stored text is about more than the price (`reason: 'no_event'`).
 * @returns {{ clause: string } | { why: 'not_a_price_test'|'no_percent'|'no_direction'|'no_close_day'|'name_ends_in_s_mark' } | { reason: 'no_event', why: 'not_only_the_stock' }}
 */
export function priceClauseOf({ company, test }) {
  if (test.check !== 'price') return { why: 'not_a_price_test' };
  const v = test.value ?? {};
  if (!FORM_PRICE_MOVE_PERCENTS.includes(v.percent)) return { why: 'no_percent' };
  if (!FORM_PRICE_DIRECTIONS.includes(v.direction)) return { why: 'no_direction' };
  const day = closeDayWordsOf(v.closeDate);
  if (day === null) return { why: 'no_close_day' };
  // the approved words are "{company}'s stock ...": a name that already ends in "'s" has no approved form (the build's report)
  if (!company.short || /['\u2019]s$/i.test(company.short)) return { why: 'name_ends_in_s_mark' };
  const text = priceTextOf(test.text, company);
  if (!speaksOfTheStock(text) || namesTwoEvents(text)) return { reason: 'no_event', why: 'not_only_the_stock' };
  return { clause: `${company.short}'s stock ${v.direction} ${v.percent}% from its ${day} close` };
}

// ── the stored record ────────────────────────────────────────────────────────

const usdOf = (v) => (Number.isFinite(v) && v >= 0 ? Math.round(v * 1e6) / 1e6 : null);
const countOf = (v) => (Number.isSafeInteger(v) && v >= 0 ? v : null);

/** One stored line: who wrote it, the line as written, the trim's category, the refusal, the line shown, and its hash. */
const storedLineOf = (by, checked, hash) => ({
  by,
  written: checked.written ?? null,
  trimmed: checked.trimmed ?? null,
  refused: checked.refused ? { reason: checked.refused.reason, category: checked.refused.category ?? null } : null,
  shown: checked.shown ?? null,
  hash,
});

/**
 * Does the shown clause keep every number, day and part of a whole of the stored test? An allowed "three months" for one
 * quarter is no number of the clause's own, so it keeps none of the stored test's: a stored "three plants" stays dropped.
 */
function keepsAllOf(clause, wrongIf, names) {
  const stored = [wrongIf.text, wrongIf.value?.figure].filter(hasText).map((t) => withoutNames(t, names)).join(' ; ');
  const own = withoutStretches(withoutNames(clause, names), stored);
  return rowCaseOf(own, wrongIf, names) === ROW_CASES.KEEPS_ALL && keepsParts(own, stored);
}

/**
 * The record stored at `session.plainLines`.
 * @param {object} a
 * @param {object} a.form  the stored form the lines were written from
 * @param {object} a.input  plainInputOf(form)
 * @param {{ written, trimmed, refused, shown }} a.test  the test's line: code's (a price test) or the checked model line
 * @param {'code'|'model'} a.testBy
 * @param {{ written, trimmed, refused, shown }} a.question  the checked model line
 * @param {object} a.call  what the call was: { made, why, failed, timedOut, model, inputTokens, outputTokens, costUsd, elapsedMs, budgetMs }
 * @param {number} a.wordsVersion  the call's words version (prompt.js)
 */
export function plainLinesOf({ form, input, test, testBy, question, call, wordsVersion, startedAt, at }) {
  if (!ROUTE_WORDS.includes(input.route)) throw new TypeError('plainLines: a route word that is not one of the three');
  const testLine = storedLineOf(testBy, test, testHashOf(form.fields.wrongIf));
  // the row's case, worked out here, where the company's own name is known (a figure in the name is no number of the test)
  const keeps = testLine.shown === null ? null : keepsAllOf(testLine.shown, form.fields.wrongIf, input.company.written);
  return {
    schema: PLAIN_LINES_SCHEMA,
    wordsVersion,
    state: 'done',
    startedAt,
    at,
    route: input.route,
    call: {
      made: call.made === true,
      why: call.made === true ? null : call.why ?? null,
      failed: call.failed ?? null,
      timedOut: call.timedOut === true,
      model: call.model ?? null,
      inputTokens: countOf(call.inputTokens),
      outputTokens: countOf(call.outputTokens),
      costUsd: usdOf(call.costUsd),
      elapsedMs: countOf(call.elapsedMs),
      budgetMs: countOf(call.budgetMs),
    },
    test: { ...testLine, keeps },
    question: storedLineOf('model', question, questionHashOf(form.fields.question)),
  };
}
