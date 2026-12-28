// scripts/experiments/archetype-sentence-sitting/sentence.mjs
//
// Beta task 6.1, session 2: ONE SENTENCE CALL, with the sentence folder's own functions and no other: `systemOf`,
// `userOf`, `schemaOf` for the request, `checkAnswer` for what comes back, `promptVersionOf` for the record. There is no
// second ask after an answer exists: the adapter's one retry happens only when no answer arrived.
//
//   the model     the form's own step model, through the form's own adapter (kind `step`)
//   the cap       400 tokens out. An answer cut off there is counted under its own reason
//   the deadline  40 seconds a call, the retry included. Every call's time is recorded, with its attempts
//   SHOWN_WITHIN  the page that shows the sentence waits 8 seconds: a sentence that comes later reaches no player
//
// WHAT COMES BACK IS ONE OF THREE:
//   shown    an answer arrived and every check passed
//   refused  an answer arrived, or the model itself gave none (it refused, was cut off at the cap, or wrote what could
//            not be read), and a check refused it
//   failed   the call failed on the way: the service's error or the network (`model_error`), or the 40 seconds ran out
//            (`deadline`). Stored as "no sentence", never asked again, and counted apart from refused.

import { CHECKS_VERSION, isObject } from '../../../api/_utils/archetypeSentence/model.js';
import { beyondTheLineOf, checkAnswer } from '../../../api/_utils/archetypeSentence/checks.js';
import { promptVersionOf, schemaOf, systemOf, userOf } from '../../../api/_utils/archetypeSentence/prompt.js';
import { seenOf } from './ledger.mjs';
import { SENTENCE_MAX_OUTPUT_TOKENS, sentenceCeilingOf, sentenceCostOf } from './money.mjs';
import { isFirstCall } from './pack.mjs';

/** The adapter's kind for the sentence's model. */
export const SENTENCE_KIND = 'step';
/** One call's time limit, the retry included: the plan check's own 40 seconds. */
export const CALL_TIMEOUT_MS = 40_000;
/** THE ONE NUMBER FOR "IN TIME TO BE SHOWN": the page that shows the sentence waits this long, and no longer. */
export const SHOWN_WITHIN_MS = 8_000;
/** The two ways a call fails on the way. */
export const FAILED_KINDS = Object.freeze(['deadline', 'model_error']);

/** What one case's call sends: the family's own words and shape, and the packet as the one user message. Null for a family with no text. */
export function requestOf(family, packet) {
  const system = systemOf(family);
  const schema = schemaOf(family);
  return system === null || schema === null ? null : { system, user: userOf(packet), schema, maxOutputTokens: SENTENCE_MAX_OUTPUT_TOKENS };
}

const MODELS_OWN = Object.freeze(['model_refusal', 'output_cut_off', 'unparseable_output']);
/**
 * What the adapter handed back, as the checks take it, and whether the call failed on the way.
 * @returns {{ came: { output: object } | { noAnswer: string }, failed: null|'deadline'|'model_error' }}
 */
export function cameOf(turn) {
  if (turn?.ok === true && isObject(turn.output)) return { came: { output: turn.output }, failed: null };
  const reason = typeof turn?.reason === 'string' ? turn.reason : '';
  if (turn?.ok === true) return { came: { noAnswer: 'unparseable_output' }, failed: null }; // an answer that is no object
  if (reason === 'aborted') return { came: { noAnswer: 'deadline' }, failed: 'deadline' };
  if (MODELS_OWN.includes(reason)) return { came: { noAnswer: reason }, failed: null };
  // the service's error, the network, or a word this runner does not know: the call failed on the way
  return { came: { noAnswer: 'model_error' }, failed: 'model_error' };
}

/**
 * One sentence call, from the request to its record. Never throws for what the model or the network did.
 * @param {object} p
 *   call   one entry of pack.mjs callsOf: `{ call, caseId, repeat, place, family, code, packet, versions }`
 *   turn   `(args, about) => Promise<turn>`: the model turn, in the adapter's own shape (modelTurn.js runTurn)
 * @returns {Promise<object>} the call's record, as the ledger keeps it
 */
export async function sentenceCallOf({ call, turn, now = Date.now, timeoutMs = CALL_TIMEOUT_MS }) {
  const request = requestOf(call.family, call.packet);
  const ceiling = sentenceCeilingOf(request);
  const started = now();
  let t = null;
  let thrown = false;
  try {
    t = await turn({ kind: SENTENCE_KIND, system: request.system, user: request.user, schema: request.schema, maxOutputTokens: request.maxOutputTokens, signal: AbortSignal.timeout(timeoutMs), deadlineAt: started + timeoutMs }, { call: call.call, place: call.place, family: call.family });
  } catch { thrown = true; }
  const elapsedMs = Math.max(0, now() - started);
  const { came, failed } = thrown ? { came: { noAnswer: 'model_error' }, failed: 'model_error' } : cameOf(t);
  const checked = checkAnswer({ packet: call.packet, came });
  // a turn that threw may have been sent twice: both attempts are counted at the most they can cost
  const cost = thrown ? { micro: ceiling.callMicro, known: false } : sentenceCostOf(t, ceiling);
  const outcome = failed !== null ? 'failed' : checked.ok ? 'shown' : 'refused';
  const written = Object.hasOwn(came, 'output') && typeof came.output.sentence === 'string' ? came.output.sentence : null;
  return {
    call: call.call, caseId: call.caseId, repeat: call.repeat, firstCall: isFirstCall(call), place: call.place, family: call.family, code: call.code,
    packet: call.packet, versions: call.versions, promptVersion: promptVersionOf(call.family), checksVersion: CHECKS_VERSION,
    model: typeof t?.model === 'string' ? t.model : null,
    // the answer as the model wrote it: the parsed answer (the adapter hands back no other), or why none came
    came: Object.hasOwn(came, 'output') ? { output: came.output } : { noAnswer: came.noAnswer, reason: thrown ? 'thrown' : (typeof t?.reason === 'string' ? t.reason : null) },
    // beside it, as a person can read it: the whole answer and the sentence, every character nobody can see as its code
    answerSeen: Object.hasOwn(came, 'output') ? seenOf(JSON.stringify(came.output)) : null,
    sentenceSeen: written === null ? null : seenOf(written),
    outcome, failed,
    shown: checked.sentence, refused: checked.refused, dropped: checked.dropped === null ? [] : [checked.dropped.category],
    beyond: outcome === 'shown' ? beyondTheLineOf({ packet: call.packet, sentence: checked.sentence }) : null,
    elapsedMs, inTime: outcome === 'shown' && elapsedMs <= SHOWN_WITHIN_MS,
    turnElapsedMs: Number.isFinite(t?.elapsedMs) ? t.elapsedMs : null, attempts: t?.attempts === 2 ? 2 : thrown ? null : 1, stopReason: typeof t?.stopReason === 'string' ? t.stopReason : null,
    usage: isObject(t?.usage) ? { input: t.usage.input ?? null, output: t.usage.output ?? null } : null,
    costMicro: cost.micro, costKnown: cost.known, ceilingMicro: ceiling.callMicro,
  };
}
