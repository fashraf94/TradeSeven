// api/_utils/plainLines/call.js
//
// Plain plan ideas, Part B: THE CALL (the build prompt's B1, B3 and rule 7; the go of 27 Dec 2026, rulings D9 and B1).
// One second small model call for one finished plan, on the research form's own model and adapter
// (sharedResearch/modelTurn.js runTurn), with its own clock, ONE attempt, and its money set aside before it is made.
//
// THE CLOCK (ruling D9, as the first look wrote it). The request that finished the form is a 30-second function. The
// call gets the smaller of 6 seconds and the time left until second 26.5 of that request. Under 2.5 seconds no call is
// made: the lines are `missing` and today's words show. ONE attempt: the adapter's own retry is never taken.
//
// THE MONEY (rule 7). plainReservationOf is what the call sets aside on the player's spend record before it is made,
// on the research form's line: one attempt at the model's price, on a request no larger than PLAIN_REQUEST_MAX_BYTES
// and an answer no larger than prompt.js PLAIN_OUTPUT_TOKENS. plainCloseOf says how the reservation closes: released
// when no call was made; settled at the real charge when the call's usage is known; settled at its maximum when it is
// not (a call that was cut off or failed may still have been billed). The ledger itself is called by the form's
// writers (sharedResearch/store.js), never from here.
//
// A FAILURE HERE NEVER FAILS A FORM OR A RUN: the form was stored complete before this starts, runPlainCall never
// throws, and what it answers is only ever stored beside the form.
//
// Nothing here logs a line, a stored test or a question.

import { createHash } from 'node:crypto';
import { MODELS, runTurn } from '../sharedResearch/modelTurn.js';
import { OUTPUT_FORMAT_ALLOWANCE_TOKENS, FORM_SPEND_LINE, utf8BytesOf, ledgerUsageOf } from '../sharedResearch/formSpend.js';
import { PLAIN_END, PLAIN_OUTPUT_TOKENS, PLAIN_SCHEMA_BOTH, plainRequestOf } from './prompt.js';
import { checkPlainLine, missingLineOf, unwrittenLineOf } from './checks.js';
import { priceClauseOf } from './lines.js';

/** The most the call gets. */
export const PLAIN_CALL_MS = 6_000;
/** The second of the request the call must have ended by. */
export const PLAIN_CALL_BY_MS = 26_500;
/** Under this much time, no call is made. */
export const PLAIN_CALL_MIN_MS = 2_500;
/** One attempt: no retry. */
export const PLAIN_CALL_ATTEMPTS = 1;
/** The ledger's line and the reservation's name. */
export const PLAIN_SPEND_LINE = FORM_SPEND_LINE;
export const PLAIN_SPEND_PURPOSE = 'plain_lines';
/**
 * The most a call's request may hold, in UTF-8 bytes of its system words and its message. A request past it is not
 * sent (the lines are `missing`): the set-aside is sized on it. call.test.js renders the largest request the stored
 * fields allow and holds it under this.
 */
export const PLAIN_REQUEST_MAX_BYTES = 7_000;
const OP_ID_SCHEMA = 'plainLines/1';

/** How long the call may take, in milliseconds, or 0 when there is no time for one. */
export function callBudgetOf({ t0, nowMs }) {
  const left = Math.min(PLAIN_CALL_MS, t0 + PLAIN_CALL_BY_MS - nowMs);
  return Number.isFinite(left) && left >= PLAIN_CALL_MIN_MS ? Math.floor(left) : 0;
}

/** What the call sets aside: its name, its model with its ceilings and its one attempt, and no search. */
export function plainReservationOf() {
  return {
    purpose: PLAIN_SPEND_PURPOSE,
    model: {
      id: MODELS.step,
      // a token holds at least one byte, so bytes bound tokens: the request, the larger answer shape, and what the API
      // adds to a structured-output request (formSpend.js)
      maxInputTokens: PLAIN_REQUEST_MAX_BYTES + utf8BytesOf(JSON.stringify(PLAIN_SCHEMA_BOTH)) + OUTPUT_FORMAT_ALLOWANCE_TOKENS,
      maxOutputTokens: PLAIN_OUTPUT_TOKENS,
      attempts: PLAIN_CALL_ATTEMPTS,
      cacheTtl: 'none',
      serverTools: [],
    },
    searches: 0,
  };
}

/** The call's ledger id: from the session, the step that finished the form and that step's attempt, never a request's body. */
export function plainOpIdOf({ sessionId, stepId, attempt }) {
  if (typeof sessionId !== 'string' || typeof stepId !== 'string' || typeof attempt !== 'string') throw new TypeError('plainLines: an operation id needs the session, the step and its attempt');
  return `plain-${createHash('sha256').update(JSON.stringify([OP_ID_SCHEMA, sessionId, stepId, attempt]), 'utf8').digest('hex')}`;
}

/**
 * How the call's reservation closes: no call made, a release; a call whose usage is known, settled at it; any other
 * call, settled with its one attempt unknown, which the ledger charges at the attempt's maximum.
 * @returns {{ close: 'release' } | { close: 'settle', attempts: Array<object|null>, searches: [] }}
 */
export function plainCloseOf(outcome) {
  if (!outcome || outcome.call.made !== true) return { close: 'release' };
  return { close: 'settle', attempts: [ledgerUsageOf(outcome.usage)], searches: [] };
}

/** A call that was not made, and why. */
export const noCallOf = (why, budgetMs = 0) => ({
  call: { made: false, why, failed: null, timedOut: false, model: null, inputTokens: null, outputTokens: null, costUsd: null, elapsedMs: null, budgetMs },
  usage: null,
  output: null,
});

const failureOf = (reason) => (reason === 'aborted' ? 'timeout' : /^model_error_|^model_refusal$/.test(String(reason)) ? 'model_error' : 'bad_answer');

/**
 * Make the call, once, under its clock. Never throws.
 * @param {object} a
 * @param {object} a.input  lines.js plainInputOf(form)
 * @param {boolean} a.tests  is a plain test wanted? Anything but true asks for the question alone, for every kind of test
 * @param {number} a.budgetMs  callBudgetOf(...): the call is cut off after it
 * @param {Function} [a.turn]  the model adapter (default: the research form's own runTurn)
 * @returns {Promise<{ call: object, usage: object|null, output: object|null }>}
 */
export async function runPlainCall({ input, tests, budgetMs, turn = runTurn, now = Date.now }) {
  if (!(budgetMs >= PLAIN_CALL_MIN_MS)) return noCallOf('no_time', 0);
  const request = plainRequestOf({ company: input.company.short, route: input.route, test: input.test, question: input.question.text, tests });
  if (utf8BytesOf(request.system) + utf8BytesOf(request.user) > PLAIN_REQUEST_MAX_BYTES) return noCallOf('request_too_large', budgetMs);
  const started = now();
  const cut = new AbortController();
  const timer = setTimeout(() => cut.abort(), budgetMs);
  let answer;
  try {
    // deadlineAt is the moment the call starts: the adapter retries only with room left before it, so it never does
    answer = await turn({ kind: 'step', system: request.system, user: request.user, schema: request.schema, signal: cut.signal, deadlineAt: started, maxOutputTokens: PLAIN_OUTPUT_TOKENS });
  } catch {
    answer = { ok: false, reason: cut.signal.aborted ? 'aborted' : 'model_error_threw', usage: null, model: MODELS.step, elapsedMs: now() - started, costUsd: null };
  } finally {
    clearTimeout(timer);
  }
  const usage = ledgerUsageOf(answer?.usage) ? answer.usage : null;
  const failed = answer?.ok === true ? null : failureOf(answer?.reason);
  // an answer whose last field is not the closed value is no answer: neither line is taken from it
  const whole = answer?.ok === true && answer.output !== null && typeof answer.output === 'object' && !Array.isArray(answer.output) && answer.output.end === PLAIN_END;
  return {
    call: {
      made: true,
      why: null,
      failed: failed ?? (whole ? null : 'bad_answer'),
      timedOut: failed === 'timeout',
      model: typeof answer?.model === 'string' ? answer.model : MODELS.step,
      inputTokens: usage?.input ?? null,
      outputTokens: usage?.output ?? null,
      costUsd: Number.isFinite(answer?.costUsd) ? answer.costUsd : null,
      elapsedMs: Number.isSafeInteger(answer?.elapsedMs) ? answer.elapsedMs : now() - started,
      budgetMs,
    },
    usage,
    output: whole ? answer.output : null,
  };
}

/**
 * The two lines of one plan, from the call's outcome: the test (code's for a `price` test, else the model's, checked)
 * and the question (the model's, checked). A line that never came is `missing`, with why. `tests` as in runPlainCall:
 * when it is not true NO PLAIN TEST IS WRITTEN, by the model or by code, and the record says `question_alone`, so a count
 * tells it from a failure.
 * @returns {{ test: object, testBy: 'code'|'model', question: object }}
 */
export function plainLinesFrom({ input, tests, outcome, names = {} }) {
  const whyMissing = outcome.call.made !== true ? outcome.call.why ?? 'no_call' : outcome.call.failed;
  const about = { company: input.company, route: input.route, names };
  const question = outcome.output === null
    ? missingLineOf(whyMissing ?? 'bad_answer')
    : checkPlainLine('question', outcome.output.plainQuestion, { ...about, stored: { text: input.question.text } });
  const testBy = input.test.check === 'price' ? 'code' : 'model';
  if (tests !== true) return { test: missingLineOf('question_alone'), testBy, question };
  if (testBy === 'code') {
    const price = priceClauseOf(input);
    const test = price.clause ? { written: null, trimmed: null, refused: null, shown: price.clause } : unwrittenLineOf(price.reason ?? 'missing', price.why);
    return { test, testBy, question };
  }
  const test = outcome.output === null
    ? missingLineOf(whyMissing ?? 'bad_answer')
    : checkPlainLine('test', outcome.output.plainTest, { ...about, stored: { text: input.test.text, figure: input.test.figure, day: input.test.day } });
  return { test, testBy, question };
}
