// api/_utils/sharedResearch/investigationQuestion.js
//
// Shared Research — THE INVESTIGATION'S QUESTION, pure (Amendment C N-11, N-12; K-9;
// docs/specs/20261129_SHARED_RESEARCH_SPEC_V1_2_AMENDMENT_C_FIVE_QUESTIONS.md). An own-words thesis builder gains
// `session.question = { text, by, at }`: the partner's ONE proposal — the player's words turned into one plain question
// (`by: 'partner_proposed'`) — or the player's own edit (`by: 'player_wrote'`). This module holds the proposal's
// schema, the rule a proposal is kept by, and the rule an edit is read by. The prompt is stepPrompt.js
// buildQuestionSystemPrompt (the prompt-honesty registry's module); the writes are store.js's. No I/O.
//
// The research record's own `question` never changes (N-11).

import { INVESTIGATION_QUESTION_MAX } from '../../../src/constants/sharedResearch.js';
import { forbiddenIn, strayTickersOf, sentencesOf, numberTokensOf } from './stepSchema.js';
import { builderWordingOf, NAMES_A_PRICE } from './thesisWords.js';
import { gameUniverse } from './companies.js';
import { cleanPlayerText } from './session.js';

/** A kept proposal's length, in characters (N-11). */
export const PROPOSED_QUESTION_MIN = 20;
export const PROPOSED_QUESTION_MAX = INVESTIGATION_QUESTION_MAX;
/** The proposal's model deadline (K-9): one frame-kind turn, at most this long. */
export const QUESTION_MODEL_MS = 8_000;

/** The proposal's structured output (K-9): `{ question }`, closed. */
export const QUESTION_SCHEMA = Object.freeze({
  type: 'object',
  additionalProperties: false,
  required: ['question'],
  properties: {
    question: { type: 'string', description: 'One plain question a thesis could answer, in one sentence ending with a question mark, 20 to 140 characters.' },
  },
});

// eslint-disable-next-line no-control-regex -- control characters never reach a record
const clean = (v) => (typeof v === 'string' ? v.normalize('NFKC').replace(/\p{Cf}/gu, '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim() : '');
/** The same words, read loosely: case, punctuation and spacing aside. */
const wordsOf = (s) => clean(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** Advice asked as a question ("Should I buy …?"): forbiddenIn reads the statement's order only (review H11). */
const ASKED_ADVICE = /\bshould\s+(?:I|we|you|investors|players?)\s+(?:buy|sell|short|own|add|trim|hold)\b/i;

/**
 * The partner's proposal, checked (N-11). Kept only when it is one sentence, 20 to 140 characters, ends with a
 * question mark, passes forbiddenIn (the partner's own name a subject too), holds no stray ticker and no number the
 * player did not write, and is not the player's words repeated. The prompt's own "never a price, a forecast or a
 * recommendation" is held too (review H11): the builder's wording rules (thesisWords.js builderWordingOf), no price
 * named (NAMES_A_PRICE), no advice asked as a question; and no single sentence of the player's words handed back. The
 * rule's name when it fails; a dropped proposal stores nothing.
 * @param {object} output   the parsed model answer
 * @param {{ observation: string, universe?: object, partnerName?: string|null }} p
 * @returns {{ ok: true, text: string } | { ok: false, rule: string }}
 */
export function proposedQuestionOf(output, { observation, universe = gameUniverse, partnerName = null } = {}) {
  const text = clean(output?.question);
  if (!text) return { ok: false, rule: 'empty' };
  if (text.length < PROPOSED_QUESTION_MIN || text.length > PROPOSED_QUESTION_MAX) return { ok: false, rule: 'length' };
  if (sentencesOf(text).length !== 1) return { ok: false, rule: 'not_one_sentence' };
  if (!text.endsWith('?')) return { ok: false, rule: 'not_a_question' };
  if (forbiddenIn(text, { partnerName }).length > 0 || ASKED_ADVICE.test(text)) return { ok: false, rule: 'forbidden' };
  if (builderWordingOf(text, partnerName)) return { ok: false, rule: 'builder_wording' };
  if (NAMES_A_PRICE.test(text)) return { ok: false, rule: 'names_a_price' };
  if (strayTickersOf(text, universe).length > 0) return { ok: false, rule: 'stray_ticker' };
  const theirs = new Set(numberTokensOf(observation));
  if (numberTokensOf(text).some((n) => !theirs.has(n))) return { ok: false, rule: 'unsupported_number' };
  if ([observation, ...sentencesOf(clean(observation))].some((s) => wordsOf(s) === wordsOf(text))) return { ok: false, rule: 'player_words' };
  return { ok: true, text };
}

/** The player's edit (N-11): cleanPlayerText, 1 to 140 characters; null when it is not one. Free, any number of times. */
export const playerQuestionOf = (raw) => cleanPlayerText(raw, INVESTIGATION_QUESTION_MAX);
