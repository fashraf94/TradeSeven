// api/_utils/planChecks/spend.js
//
// Beta task 3.2, session 2 — THE CHECK'S PAID STEPS ON THE PLAYER'S LEDGER (rule 6; the plan thread's rulings 6 and 9 of
// 22 Dec 2026). Pure: no clock, no store, no network. The job (run.js) asks this file what a step sets aside and how its
// reservation closes; store.js makes the ledger's calls (playerSpend/store.js). The measures are the research form's own
// (sharedResearch/formSpend.js), called, not copied: a request's bytes bound its tokens, the schema's bytes and the
// structured-output allowance are added, and two attempts are set aside because the model turn retries once.
//
// WHAT A STEP SETS ASIDE, on the `monitoring` line, before the step is made:
//   - the form's model (ruling 6), at the step's own request ceiling (model.js STEP_ONE_MAX_BYTES, STEP_TWO_MAX_BYTES),
//     its schema's bytes and the allowance, and the step's own output ceiling;
//   - two attempts (the turn's one retry may be billed too);
//   - one search, only for a step two that asks for one.
//   No cache is sent and no server tool is used.
//
// HOW IT CLOSES
//   no search and no call made     released: nothing is charged
//   a search, a call, or both      settled at the real charge; a part whose cost is not known at its maximum (the
//                                  ledger's own rule for an unknown part)
//   A CALL LOST IN A CRASH         (ruling 9) is never made again. Its reservation is settled with every part unknown:
//                                  the ledger charges each at its maximum, which is the whole amount set aside, and
//                                  counts the parts as unknown. The check is told the call was lost (`call_lost`,
//                                  `costUnknown: true`), so its result is a gap. The ledger has the same rule for a
//                                  reservation nobody closes (a later reservation's sweep charges it in full after ten
//                                  minutes): a settlement that arrives after that sweep is answered and charges
//                                  nothing twice. ONCE A CHECK HAS LOST A CALL, the run that finishes it makes no
//                                  paid step of either kind (run.js): the result is a gap, by name.
//   A SEARCH THAT DID NOT ANSWER   is paid for at its set-aside. With nothing else to read, the model is not called
//                                  to read nothing: the step answers `search_failed`, a gap by name (never "nothing
//                                  found"). With a headline's own article in hand, the turn is made on what is there
//                                  and its answer carries `searchFailed`: when the turn's answer passes the
//                                  check's tests, the check records the same gap by name; when the turn fails, or
//                                  its answer is refused, the gap carries that reason, and the record's
//                                  `searchFailed` still says the search did not answer.
//   TOO LITTLE TIME LEFT           no reservation and no call: the step answers `out_of_time`, a gap by name, and
//                                  counts as no failed reading against the things it would have read.

import { MODELS } from '../sharedResearch/modelTurn.js';
import { FORM_CALL_ATTEMPTS, OUTPUT_FORMAT_ALLOWANCE_TOKENS, attemptsOf, searchesOf, utf8BytesOf } from '../sharedResearch/formSpend.js';
import { STEP_ONE_SCHEMA, STEP_TWO_SCHEMA } from './paid.js';
import { CHECK_SPEND_LINE, CHECK_STEPS, STEP_ONE_MAX_BYTES, STEP_ONE_OUTPUT_TOKENS, STEP_TWO_MAX_BYTES, STEP_TWO_OUTPUT_TOKENS, hasText } from './model.js';

/** Why a paid step that was not made, or whose answer is not there, answers as it does. */
export const CALL_LOST = 'call_lost';
export const REQUEST_TOO_LARGE = 'request_too_large';
/** The one search was made and did not answer: nothing was read, and the model is not asked to read nothing. */
export const SEARCH_FAILED = 'search_failed';
/** The run had too little time left to begin the step: nothing was set aside for a call and none was made. */
export const OUT_OF_TIME = 'out_of_time';

const STEP = Object.freeze({
  one: Object.freeze({ maxBytes: STEP_ONE_MAX_BYTES, schema: STEP_ONE_SCHEMA, maxOutputTokens: STEP_ONE_OUTPUT_TOKENS }),
  two: Object.freeze({ maxBytes: STEP_TWO_MAX_BYTES, schema: STEP_TWO_SCHEMA, maxOutputTokens: STEP_TWO_OUTPUT_TOKENS }),
});

/**
 * What one step's reservation states: the line, its purpose, the model with its ceilings and attempts, and its searches.
 * @param {{ step: 'one'|'two', search?: boolean }} p  `search`: step two asks for one search
 */
export function checkReservationOf({ step, search = false }) {
  if (!CHECK_STEPS.includes(step)) throw new TypeError(`planChecks spend: no reservation for the step ${String(step)}`);
  const s = STEP[step];
  return {
    line: CHECK_SPEND_LINE,
    purpose: `check_step_${step}`,
    model: {
      id: MODELS.step,
      maxInputTokens: s.maxBytes + utf8BytesOf(JSON.stringify(s.schema)) + OUTPUT_FORMAT_ALLOWANCE_TOKENS,
      maxOutputTokens: s.maxOutputTokens,
      attempts: FORM_CALL_ATTEMPTS,
      cacheTtl: 'none',
      serverTools: [],
    },
    searches: step === 'two' && search === true ? 1 : 0,
  };
}

/**
 * A step's request against the ceiling its reservation was sized on: null when it fits, else its sizes. A request that
 * does not fit is never sent (the reservation would not cover it).
 */
export function checkRequestOverOf({ step, system, user }) {
  if (!CHECK_STEPS.includes(step)) throw new TypeError(`planChecks spend: no ceiling for the step ${String(step)}`);
  const systemBytes = utf8BytesOf(system);
  const userBytes = utf8BytesOf(user);
  const { maxBytes } = STEP[step];
  return systemBytes + userBytes > maxBytes ? { systemBytes, userBytes, maxBytes } : null;
}

/**
 * How a step's reservation closes, from what the step STARTED (never from what it returned).
 * @param {{ lost?: boolean, reservedSearches?: number, searched?: boolean, search?: object|null, called?: boolean, turn?: object|null }} p
 *   lost              the call was lost in a crash: every part it may have made is unknown
 *   reservedSearches  the searches the reservation set aside (for a lost call: charged, since one may have run)
 *   searched, search  a search was started, and what it answered (null when it threw before answering)
 *   called, turn      a model call was started, and what the turn answered (null when it threw before answering)
 * @returns {{ close: 'release' } | { close: 'settle', attempts: Array<object|null>, searches: Array<number|null>, costUnknown: boolean }}
 */
export function checkSettlementOf({ lost = false, reservedSearches = 0, searched = false, search = null, called = false, turn = null } = {}) {
  if (lost === true) return { close: 'settle', attempts: attemptsOf(null), searches: reservedSearches > 0 ? [null] : [], costUnknown: true };
  if (!called && !searched) return { close: 'release' };
  const attempts = called ? attemptsOf(turn) : [];
  const searches = searched ? searchesOf(search ?? { error: 'threw' }) : [];
  return { close: 'settle', attempts, searches, costUnknown: attempts.includes(null) || searches.includes(null) };
}

/** What a search cost, as it reported it; null when it reported none (it is then charged at its set-aside). */
const searchCostOf = (search) => (search && !search.error && typeof search.costDollars === 'number' && Number.isFinite(search.costDollars) && search.costDollars > 0 ? search.costDollars : null);

/**
 * Is some part of what a step made charged at its set-aside and not at a reported cost? An attempt the turn does not
 * account for (its one retry, or a turn with no readable usage), or a search that reported no cost. The same rule the
 * settlement follows (checkSettlementOf), so the record's flag and the ledger's charge never disagree.
 */
export const costUnknownOf = ({ called = false, turn = null, searched = false, found = null } = {}) => (called && attemptsOf(turn).includes(null)) || (searched && searchCostOf(found) === null);

/**
 * What a step made, as the check's document keeps it beside its closed reservation (store.js): was the model called,
 * was the search made, and what each reported. The night script counts a night's paid steps and their cost from these,
 * whether or not the check was applied.
 */
export const stepMadeOf = ({ called = false, turn = null, searched = false, found = null } = {}) => ({
  called: called === true, searched: searched === true,
  costUsd: called && Number.isFinite(turn?.costUsd) ? turn.costUsd : null,
  searchCostUsd: searched ? searchCostOf(found) : null,
});

/**
 * A model turn's answer as the pure check takes it (check.js `paidStep`). Never the model's words beyond the parsed
 * output, which lives in memory only: nothing here is stored.
 */
export function stepAnswerOf({ turn, found = null, searched = false }) {
  const searchCostUsd = searched ? searchCostOf(found) : null;
  const base = {
    model: hasText(turn?.model) ? turn.model : MODELS.step,
    costUsd: Number.isFinite(turn?.costUsd) ? turn.costUsd : null,
    elapsedMs: Number.isFinite(turn?.elapsedMs) ? turn.elapsedMs : null,
    searchCostUsd, searched: searched === true,
  };
  // `costUnknown`: a part of this step is charged at its set-aside (`costUsd` is then only the part that was reported)
  const costUnknown = costUnknownOf({ called: true, turn, searched, found });
  if (turn?.ok === true) return { ok: true, output: turn.output, ...base, usage: turn.usage ?? null, attempts: Number.isSafeInteger(turn.attempts) ? turn.attempts : null, found, costUnknown };
  return { ok: false, reason: hasText(turn?.reason) ? turn.reason : 'model_error', ...base, costUnknown };
}

/** The answer for a call lost in a crash (ruling 9): no second call; its cost is not known. */
export const lostCallAnswerOf = () => ({ ok: false, reason: CALL_LOST, searched: null, model: MODELS.step, costUsd: null, costUnknown: true, elapsedMs: null });

/** The answer for a step whose money is settled and whose answer was lost with the run that made it: no second call. */
export const lostAnswerOf = () => ({ ok: false, reason: CALL_LOST, searched: null, model: MODELS.step, costUsd: null, costUnknown: false, elapsedMs: null });

/** The answer for a step of a check an earlier run had already paid a step of, and lost: this step was never made, and is not made now. */
export const notMadeAfterLossOf = () => ({ ok: false, reason: CALL_LOST, called: false, searched: false, model: MODELS.step, costUsd: null, costUnknown: false, elapsedMs: null });

/** The answer for a request that was built larger than its ceiling: no call was made. */
export const tooLargeAnswerOf = ({ found = null, searched = false } = {}) => ({ ok: false, reason: REQUEST_TOO_LARGE, called: false, searched: searched === true, model: MODELS.step, costUsd: null, costUnknown: costUnknownOf({ searched, found }), elapsedMs: null, searchCostUsd: searched ? searchCostOf(found) : null });

/** The answer for a step whose one search did not answer: the search is paid for (at its set-aside), and no call was made. */
export const searchFailedAnswerOf = () => ({ ok: false, reason: SEARCH_FAILED, called: false, searched: true, searchFailed: true, model: MODELS.step, costUsd: null, costUnknown: true, elapsedMs: null, searchCostUsd: null });

/** The answer for a step the run had no time left to begin: no call was made; a search made before it is settled as made. */
export const outOfTimeAnswerOf = ({ found = null, searched = false } = {}) => ({ ok: false, reason: OUT_OF_TIME, called: false, searched: searched === true, model: MODELS.step, costUsd: null, costUnknown: costUnknownOf({ searched, found }), elapsedMs: null, searchCostUsd: searched ? searchCostOf(found) : null });
