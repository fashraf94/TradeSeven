// scripts/experiments/archetype-sentence-sitting/money.mjs
//
// Beta task 6.1, session 2: THE MONEY. One cap a run, in dollars, and no argument or variable raises it: $5 a sitting,
// $2 a practice round. The plan check runner's pattern (scripts/experiments/plan-check-sitting/sitting.mjs), written
// again for two kinds of call:
//
//   a sentence call   the form's own step model, at the ledger's own price row. Two attempts at most (the adapter's one
//                     retry, only when no answer arrived). Its cost is counted from the usage the adapter reports; an
//                     attempt whose usage is not known is counted at the most an attempt can cost.
//   a judge call      one plain request to OpenRouter, one attempt. Its cost is what OpenRouter reports for the call; a
//                     call that reports none is counted at the most it can cost, at the row's reserve price.
//
// RESERVED MONEY IS COUNTED: a call is started only when the cap would hold even if the call cost the most it can. The
// most a call can cost counts every byte of its request as one token, which no request can pass.
//
// All in millionths of a dollar. Pure.

import { MODEL_PRICES_PER_MTOK } from '../../../api/_utils/modelPriceTable.js';
import { SENTENCE_MODEL } from './pins.mjs';

export const CAP_USD = Object.freeze({ sitting: 5, practice: 2 });
/** The most a sentence call may write (the go's ruling 3). An answer cut off here is counted under its own reason. */
export const SENTENCE_MAX_OUTPUT_TOKENS = 400;
/** The adapter's attempts for one call: the first, and one retry when no answer arrived. */
export const SENTENCE_ATTEMPTS = 2;
export const SENTENCE_PRICE = MODEL_PRICES_PER_MTOK[SENTENCE_MODEL];

const MICRO = 1_000_000;
const bytesOf = (s) => Buffer.byteLength(String(s), 'utf8');
const isCount = (n) => Number.isSafeInteger(n) && n >= 0;
/** A number of millionths of a dollar, rounded up; a hair above a whole number is that number, and nothing is zero (never minus zero). */
const roundedUp = (micro) => Math.max(0, Math.ceil(micro - 1e-6));
/** Tokens at a price for a million, in millionths of a dollar, rounded up. */
const microOf = (inputTokens, outputTokens, price) => roundedUp((inputTokens * price.inputPerMTok) + (outputTokens * price.outputPerMTok));

/** A price row that can be reserved at: two positive numbers. Null when it is one, else what is wrong. */
export const priceRefusalOf = (price, what) => (price !== null && typeof price === 'object' && Number.isFinite(price.inputPerMTok) && Number.isFinite(price.outputPerMTok) && price.inputPerMTok > 0 && price.outputPerMTok > 0 ? null : `no price for ${what}`);

/** The most one sentence call can cost: its whole request counted a token a byte, the output cap, both attempts. */
export function sentenceCeilingOf({ system, user, schema }, price = SENTENCE_PRICE) {
  const maxInputTokens = bytesOf(system) + bytesOf(user) + bytesOf(JSON.stringify(schema));
  const attemptMicro = microOf(maxInputTokens, SENTENCE_MAX_OUTPUT_TOKENS, price);
  return { attemptMicro, callMicro: attemptMicro * SENTENCE_ATTEMPTS };
}

/**
 * What a sentence turn cost, from what the adapter reports (modelTurn.js runTurn: `usage` is the last attempt's, or null
 * when it is not known; `attempts` is 1 or 2). An attempt whose usage is not known is counted at the ceiling.
 */
export function sentenceCostOf(turn, ceiling, price = SENTENCE_PRICE) {
  const attempts = turn?.attempts === 2 ? 2 : 1;
  const known = isCount(turn?.usage?.input) && isCount(turn?.usage?.output);
  const last = known ? microOf(turn.usage.input, turn.usage.output, price) : ceiling.attemptMicro;
  return { micro: last + ((attempts - 1) * ceiling.attemptMicro), known: known && attempts === 1 };
}

/** The most one judge call can cost: its whole request counted a token a byte, the row's output cap, at the row's reserve price. */
export function judgeCeilingOf({ bodyText, judge }) {
  return { callMicro: microOf(bytesOf(bodyText), judge.maxOutputTokens, judge.reserve) };
}

/**
 * What a judge call cost. OpenRouter reports each call's cost in its own credits, which are dollars (`usage.cost`). A
 * call with no such number is counted from its reported tokens at the reserve price, and one with neither at the most
 * it can cost. A reported cost above the ceiling is kept as reported: it is what was charged.
 */
export function judgeCostOf(usage, ceiling, judge) {
  if (Number.isFinite(usage?.cost) && usage.cost >= 0) return { micro: roundedUp(usage.cost * MICRO), known: true };
  if (isCount(usage?.prompt_tokens) && isCount(usage?.completion_tokens)) return { micro: microOf(usage.prompt_tokens, usage.completion_tokens, judge.reserve), known: false };
  return { micro: ceiling.callMicro, known: false };
}

/** A run's spend against its cap. `already` is what an earlier part of the same sitting spent (a finishing reads it from the ledger). */
export function spendOf(capUsd, already = { micro: 0, calls: 0 }) {
  const capMicro = Math.round(capUsd * MICRO);
  let micro = already.micro;
  let calls = already.calls;
  return {
    capMicro,
    capUsd,
    get micro() { return micro; },
    get calls() { return calls; },
    get usd() { return micro / MICRO; },
    /** May a call that could cost this much be started? Only when the cap would hold even at the most it can cost. */
    mayStart: (callMicro) => micro + callMicro <= capMicro,
    add: (costMicro) => { micro += costMicro; calls += 1; },
  };
}

/** The most a run could cost by its size limits alone, and the most it can cost: the cap, whenever the limits are above it. */
export function mostOf({ ceilingsMicro, capUsd }) {
  const byLimits = ceilingsMicro.reduce((s, m) => s + m, 0);
  const capMicro = Math.round(capUsd * MICRO);
  return { byLimitsUsd: byLimits / MICRO, capUsd, mostUsd: Math.min(byLimits, capMicro) / MICRO };
}

export const usdOf = (micro) => micro / MICRO;
