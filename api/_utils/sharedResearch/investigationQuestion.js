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
import { forbiddenIn, strayTickersOf, sentencesOf, numberTokensOf, removalUnitsOf } from './stepSchema.js';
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
 *
 * Beta task 1.2 (the research form, ruling R5) passes `form`: `{ namesAPrice, scanUniverse }`. `namesAPrice` replaces the
 * price check with the form's narrower one (a price target or a forecast level for the stock — fault 3: "share price"
 * and the player's own "$10 billion" are no target); `scanUniverse` is the stray-ticker scan's universe (the form reads
 * the same word list the checker uses, small thing 1); and the sentence count and the forbidden check read whole
 * removal units (fault 4: never a split after "U.S."). The repair round adds `numbersFrom`: the facts of the verified,
 * sourced findings about the chosen stock, whose numbers the question may hold beside the player's own. With no `form`
 * every rule reads exactly as before.
 * @param {{ observation: string, universe?: object, partnerName?: string|null, form?: { namesAPrice: { test(text: string): boolean }, scanUniverse?: object, numbersFrom?: string[] }|null }} p
 * @returns {{ ok: true, text: string } | { ok: false, rule: string }}
 */
export function proposedQuestionOf(output, { observation, universe = gameUniverse, partnerName = null, form = null } = {}) {
  const text = clean(output?.question);
  const sentences = form ? removalUnitsOf : sentencesOf;
  const priceCheck = form ? form.namesAPrice : NAMES_A_PRICE;
  if (!text) return { ok: false, rule: 'empty' };
  if (text.length < PROPOSED_QUESTION_MIN || text.length > PROPOSED_QUESTION_MAX) return { ok: false, rule: 'length' };
  if (sentences(text).length !== 1) return { ok: false, rule: 'not_one_sentence' };
  if (!text.endsWith('?')) return { ok: false, rule: 'not_a_question' };
  if (forbiddenIn(text, form ? { partnerName, units: true } : { partnerName }).length > 0 || ASKED_ADVICE.test(text)) return { ok: false, rule: 'forbidden' };
  if (builderWordingOf(text, partnerName)) return { ok: false, rule: 'builder_wording' };
  if (priceCheck.test(text)) return { ok: false, rule: 'names_a_price' };
  if (strayTickersOf(text, form?.scanUniverse ?? universe).length > 0) return { ok: false, rule: 'stray_ticker' };
  const theirs = new Set([observation, ...(form?.numbersFrom ?? [])].flatMap((t) => numberTokensOf(t)));
  if (numberTokensOf(text).some((n) => !theirs.has(n))) return { ok: false, rule: 'unsupported_number' };
  if ([observation, ...sentences(clean(observation))].some((s) => wordsOf(s) === wordsOf(text))) return { ok: false, rule: 'player_words' };
  return { ok: true, text };
}

/** The player's edit (N-11): cleanPlayerText, 1 to 140 characters; null when it is not one. Free, any number of times. */
export const playerQuestionOf = (raw) => cleanPlayerText(raw, INVESTIGATION_QUESTION_MAX);
