// api/_utils/sharedResearch/formSpend.js
//
// THE RESEARCH FORM'S PAID CALLS ON THE PLAYER'S LEDGER (beta task 2.3, session 2; the founder's go of 17 Dec 2026).
// Pure: no clock, no store, no network. The form's writers (store.js beginStep, recordStep, recordRead, failStep) call
// the ledger (playerSpend/store.js) with what this module works out; the route only hands them the facts (the step's
// kind, its model turn, its search).
//
// WHAT A STEP SETS ASIDE (the go's item 1). Every paid call of the form is reserved before it is made, in beginStep, on
// the research_forms line: the read, each step, and the step's search. The maximum covers everything the step can be
// billed for:
//   - the input ceiling: the step's request is at most FORM_STEP_MAX_BYTES UTF-8 bytes of system prompt and user
//     message (ruling 1, option A; the route refuses a larger one before the call, with the form's own ceiling line).
//     The read has no ceiling at run time (ruling 1 names the step's request only): its request is bounded by what it
//     can hold, its fixed system prompt and the player's words at their stored cap, which formSpend.test.js renders at
//     its largest and holds under FORM_READ_MAX_BYTES. A token holds at least one byte, so bytes bound tokens. To
//     that: the schema's own bytes, and OUTPUT_FORMAT_ALLOWANCE_TOKENS for what the API adds
//     to a structured-output request (the Phase 0 report, section 3, outside the repo and restated in session 2's build
//     record: a bound from 1,740 recorded calls, not a published figure);
//   - the output ceiling of its kind: FORM_STEP_OUTPUT_TOKENS, or FORM_READ_OUTPUT_TOKENS for the read;
//   - FORM_CALL_ATTEMPTS attempts: runTurn retries once on a transport error, and a retried call may be billed twice
//     (a network error says nothing about whether the first request was billed), so both are set aside;
//   - each search it may make (one for area, find, link and fill; none for the read and the retry), at the ledger's
//     set-aside (playerSpend/limits.js SEARCH_SET_ASIDE_USD).
//   No cache is sent (modelTurn.js), so cacheTtl is 'none'; no server tool is used.
//
// WHAT A STEP IS CHARGED (items 4 and 5). recordStep and recordRead settle at the real charge: the adapter's
// { input, output } mapped to the ledger's { inputTokens, outputTokens }, for the attempt the turn kept; an attempt
// before it (a transport error) is unknown, so null (the ledger charges it at its maximum); a turn whose usage is not
// in that shape is unknown altogether, so every attempt it may have made is charged at its maximum; the search at its
// reported cost, or null (its set-aside) when none was reported. failStep: no model call and no search, release; a search but no
// call (the ceiling or the deadline refused after searching), settle the search; a call with its usage known, settle;
// anything else is left open, and the ledger's sweep charges it its maximum.
//
// THE OPERATION'S ID (item 7) is derived from the session id, the step id and the step's attempt (the start time
// beginStep stores on lastStep, which a retried transaction sends again), never from a request's body.

import { createHash } from 'node:crypto';
import { MODELS } from './modelTurn.js';
import { FORM_SCHEMAS, FORM_AREA_SCHEMA, FORM_READ_SCHEMA } from './formSchema.js';
import { FORM_STEP_OUTPUT_TOKENS, FORM_READ_OUTPUT_TOKENS } from '../../../src/constants/sharedResearch.js';

/** The ledger's line the form's paid calls are made on (playerSpend/limits.js). */
export const FORM_SPEND_LINE = 'research_forms';
/** Ruling 1, option A: the most a form step's request may hold, in UTF-8 bytes of its system prompt and user message. */
export const FORM_STEP_MAX_BYTES = 40_000;
/**
 * The read's request bound, by the same measure, which its set-aside is sized on: NOT a ceiling the route enforces
 * (ruling 1 names the step's request only; a ceiling on the read is a question for the founder). Its system prompt is
 * fixed and its user message holds the player's words, at most OBSERVATION_MAX characters (session.js): its largest
 * possible request is far below this (a row in formSpend.test.js renders it and fails if a prompt change ever passes
 * it), and it keeps the read's set-aside near a sixth of a step's.
 */
export const FORM_READ_MAX_BYTES = 4_000;
/** What the API adds to a structured-output request above the schema's own bytes (Phase 0 section 3: a data-based bound). */
export const OUTPUT_FORMAT_ALLOWANCE_TOKENS = 3_000;
/** runTurn's attempts: one transport retry (modelTurn.js). */
export const FORM_CALL_ATTEMPTS = 2;
/** The step kinds a form request runs (form.js formStepKindOf), and the searches each may make. */
export const FORM_SPEND_SEARCHES = Object.freeze({ read: 0, area: 1, find: 1, link: 1, fill: 1, retry: 0 });
export const FORM_SPEND_KINDS = Object.freeze(Object.keys(FORM_SPEND_SEARCHES));
const OP_ID_SCHEMA = 'formSpend/1';

const utf8 = new TextEncoder();
/** A text's length in UTF-8 bytes. */
export const utf8BytesOf = (text) => utf8.encode(String(text ?? '')).length;

/** The schema a kind's request is asked in, as the route sends it. */
export function formSchemaOf(kind) {
  if (kind === 'read') return FORM_READ_SCHEMA;
  if (kind === 'area') return FORM_AREA_SCHEMA;
  if (Object.hasOwn(FORM_SCHEMAS, kind)) return FORM_SCHEMAS[kind];
  throw new TypeError(`formSpend: no schema for the step kind ${kind}`);
}

/** The ceiling of a kind's request, in UTF-8 bytes of system prompt and user message. */
export const formRequestMaxBytesOf = (kind) => (kind === 'read' ? FORM_READ_MAX_BYTES : FORM_STEP_MAX_BYTES);

/**
 * What a kind's reservation states: its purpose, its model with its ceilings and attempts, and its searches. The
 * input ceiling is the request's bytes, plus the schema's bytes, plus the allowance.
 */
export function formReservationOf(kind) {
  if (!Object.hasOwn(FORM_SPEND_SEARCHES, kind)) throw new TypeError(`formSpend: no reservation for the step kind ${kind}`);
  const maxInputTokens = formRequestMaxBytesOf(kind) + utf8BytesOf(JSON.stringify(formSchemaOf(kind))) + OUTPUT_FORMAT_ALLOWANCE_TOKENS;
  return {
    purpose: `form_${kind}`,
    model: {
      id: MODELS.step,
      maxInputTokens,
      maxOutputTokens: kind === 'read' ? FORM_READ_OUTPUT_TOKENS : FORM_STEP_OUTPUT_TOKENS,
      attempts: FORM_CALL_ATTEMPTS,
      cacheTtl: 'none',
      serverTools: [],
    },
    searches: FORM_SPEND_SEARCHES[kind],
  };
}

/**
 * The request's size against its kind's ceiling: null when it fits, else its lengths (the only thing the route logs
 * about it). Measured on the system prompt and the user message the model would be sent.
 */
export function formRequestOverOf({ kind, system, user }) {
  const systemBytes = utf8BytesOf(system);
  const userBytes = utf8BytesOf(user);
  const maxBytes = formRequestMaxBytesOf(kind);
  return systemBytes + userBytes > maxBytes ? { systemBytes, userBytes, maxBytes } : null;
}

/** A step attempt's ledger id: from the session id, the step id and the attempt (lastStep.startedAt), never the body. */
export function formSpendOpIdOf({ sessionId, stepId, attempt }) {
  if (typeof sessionId !== 'string' || typeof stepId !== 'string' || typeof attempt !== 'string') throw new TypeError('formSpend: an operation id needs the session, the step and its attempt');
  return `form-${createHash('sha256').update(JSON.stringify([OP_ID_SCHEMA, sessionId, stepId, attempt]), 'utf8').digest('hex')}`;
}

const isCount = (v) => Number.isSafeInteger(v) && v >= 0;
/**
 * The adapter's usage ({ input, output }, exactly) as the ledger reads it; any other shape is unknown (null). At least
 * one input token, as the ledger's own rule (ledger.js isReadableUsage: a call always reads its prompt): a usage with
 * none is unknown here too, so the turn is charged its whole maximum, never one attempt's.
 */
export function ledgerUsageOf(usage) {
  if (!usage || typeof usage !== 'object' || Array.isArray(usage)) return null;
  const keys = Object.keys(usage).sort();
  if (keys.length !== 2 || keys[0] !== 'input' || keys[1] !== 'output') return null;
  if (!isCount(usage.input) || usage.input < 1 || !isCount(usage.output)) return null;
  return { inputTokens: usage.input, outputTokens: usage.output };
}

/**
 * Each model attempt the turn made, as the ledger reads it (null: unknown, charged at the attempt's maximum). Its usage
 * known: the attempts before the last (transport errors) as null, then the last one's usage; a count that is unreadable
 * is taken at the most runTurn makes. Its usage unknown (any other shape, or none): the turn is unknown altogether, so
 * every attempt it may have made, never fewer than runTurn's most, is charged at its maximum (the go's item 4).
 */
export function attemptsOf(turn) {
  const usage = ledgerUsageOf(turn?.usage);
  const n = Number.isSafeInteger(turn?.attempts) && turn.attempts >= 1 ? turn.attempts : FORM_CALL_ATTEMPTS;
  if (usage === null) return Array(Math.max(n, FORM_CALL_ATTEMPTS)).fill(null);
  return [...Array(n - 1).fill(null), usage];
}

/** The searches a step made, as the ledger reads them: none, or one at its reported cost (null: its set-aside). */
export function searchesOf(search) {
  if (!search) return [];
  const usd = !search.error && typeof search.costDollars === 'number' && Number.isFinite(search.costDollars) && search.costDollars > 0 ? search.costDollars : null;
  return [usd];
}

/**
 * How recordStep and recordRead close a step's reservation: no model call and no search, a release; otherwise a
 * settlement at the real charge (a part whose cost is unknown at its maximum).
 * @returns {{ close: 'release' } | { close: 'settle', attempts: Array<object|null>, searches: Array<number|null> }}
 */
export function settlementOf({ turn = null, search = null } = {}) {
  if (!turn && !search) return { close: 'release' };
  return { close: 'settle', attempts: turn ? attemptsOf(turn) : [], searches: searchesOf(search) };
}

/**
 * How failStep closes a failed step's reservation: no model call and no search, a release; a search but no call, the
 * search settled; a call with its usage known, settled; a call whose usage is unknown (an abort, a model error), left
 * open for the sweep to charge at its maximum.
 * @returns {{ close: 'release' } | { close: 'settle', attempts, searches } | { close: 'open' }}
 */
export function failureCloseOf({ turn = null, search = null } = {}) {
  if (turn && ledgerUsageOf(turn.usage) === null) return { close: 'open' };
  return settlementOf({ turn, search });
}

/**
 * How a step's reservation closes when its request throws after beginStep and before a writer took the step (review
 * SA-1, SB-2), from what the request had STARTED, never from what it returned: no search and no call started, a
 * release; a search started and no call, the search settled (at its set-aside when it threw before it answered); a call
 * that returned, settled as failStep would (its usage known) or left open (unknown); a call that threw before it
 * returned, left open: it may have been billed, so the sweep charges its maximum (the go's item 5).
 * @param {{ searched: boolean, search: object|null, called: boolean, turn: object|null }} spent
 * @returns {{ close: 'release' } | { close: 'settle', attempts, searches } | { close: 'open' }}
 */
export function thrownCloseOf({ searched = false, search = null, called = false, turn = null } = {}) {
  if (called && !turn) return { close: 'open' };
  return failureCloseOf({ turn: called ? turn : null, search: searched ? (search ?? { error: 'threw' }) : null });
}

/**
 * What the player is told for a refused reservation (the ledger's header, FOR THE CALLER): a stopped switch, the
 * approved research_paused line; no room, the approved month_limit line; a full open list, the existing step_in_flight
 * answer. Every other code is a fault on our side, never the player's: the research_paused line, which is true for each
 * (the step is refused and never run) and carries no figure. The ledger has logged its code.
 */
export function formSpendRefusalOf(code) {
  if (code === 'month_limit') return { status: 429, code: 'month_limit' };
  if (code === 'open_full') return { status: 409, code: 'step_in_flight' };
  return { status: 503, code: 'research_paused' };
}
