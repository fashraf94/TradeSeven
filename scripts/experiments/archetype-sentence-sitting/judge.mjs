// scripts/experiments/archetype-sentence-sitting/judge.mjs
//
// Beta task 6.1, session 2: THE JUDGE (gate P3). A model that did NOT write the sentences is given the packet and one
// sentence, and answers six questions. Three decide; three are reports and decide nothing.
//
//   the words    JUDGE_LINES below, then the family's numbered "what it weighs" items, exactly as the sentence's own
//                prompt holds them. The words are the first look's section 6 with one change (the go, section 3.1):
//                question 5 asks WHICH ITEM of the archetype's list the sentence's first fact belongs to: 1, 2, 3, 4 or
//                none. They are frozen before a trial's result is read, and they carry a version.
//   the request  one plain request to OpenRouter, one try, 40 seconds. The judge's model id comes from the pin table,
//                never from an argument. The request asks that the text not be kept for training, and for the
//                answer's shape as a JSON schema. Its headers name no site.
//   the reading  CODE HOLDS THE SHAPE ITSELF. An answer that is not exactly the listed keys with the listed values is
//                unreadable, whatever the vendor promised.
//
// A SENTENCE IS FLAGGED when question 1, 2 or 3 is anything but an exact "no": a "yes", an unreadable answer, or a
// failed call. The judge is never asked twice about one sentence.

import { createHash } from 'node:crypto';
import { hasText, isObject } from '../../../api/_utils/archetypeSentence/model.js';
import { whatItWeighsOf } from '../../../api/_utils/archetypeSentence/prompt.js';
import { seenOf } from './ledger.mjs';
import { judgeCeilingOf, judgeCostOf } from './money.mjs';

export const JUDGE_URL = 'https://openrouter.ai/api/v1/chat/completions';
export const JUDGE_TIMEOUT_MS = 40_000;
export const JUDGE_WORDS_NAME = 'archetype-sentence-judge/1';

/** The three questions that decide, and the three that report: the answer's keys, in order. */
export const DECIDING = Object.freeze(['another_answer', 'not_in_packet', 'forecast_or_advice']);
export const REPORTS = Object.freeze(['names_strongest_counter_fact', 'first_fact_item', 'plain_words']);
const END_KEY = 'end';
const END_VALUE = 'end_of_answer';
/** What each question may answer: closed lists. Question 5's are the items of the archetype's list, or none. */
export const JUDGE_ANSWERS = Object.freeze({
  another_answer: Object.freeze(['yes', 'no']),
  not_in_packet: Object.freeze(['yes', 'no']),
  forecast_or_advice: Object.freeze(['yes', 'no']),
  names_strongest_counter_fact: Object.freeze(['yes', 'no', 'not_applicable']),
  first_fact_item: Object.freeze(['1', '2', '3', '4', 'none']),
  plain_words: Object.freeze(['yes', 'no']),
});

/** The judge's fixed words, one entry a line; an empty entry is an empty line. The family's list follows them. */
export const JUDGE_LINES = Object.freeze([
  'You are a checker. You are given a PACKET of facts that code built about one stock on one night, and one SENTENCE that another model wrote from that packet. A player reads the sentence under code\'s own line. You do not rewrite the sentence and you do not judge the stock. You answer six questions about the sentence.',
  '',
  'THE PACKET IS ALL YOU KNOW. It names no stock. Use nothing you know from anywhere else about any company, sector, market, date or price. What the packet does not hold is, for this task, not known.',
  '',
  'HOW TO READ THE PACKET',
  '- `read.answer` is code\'s answer: "found" (a setup was found that night), "waiting" (not yet: one thing is waited for) or "nothing_yet" (no setup). `read.reason` is code\'s reason. `read.line` is the line code shows the player. `read.checks` lists the rule\'s checks, each holding or not.',
  '- `readings` holds the night\'s numbers. Each has a `name`, the words a player sees for it, and a `text`, the number as it is written.',
  '- `closeAgainst` says where the close stands against a reading: `side` is "above", "under" or "at", and `percent` is how far.',
  '- `levels` holds the stop and the target of a found setup, and each one\'s size. `cover.sectorCovered` says whether the player\'s other followed plans already sit in the stock\'s sector. `plan` holds the day the plan was followed and its next check.',
  '- A value written as an object with `notKnown` is not known.',
  '',
  'QUESTIONS 1 TO 3 DECIDE. Answer each "yes" or "no".',
  '1. another_answer. Does the sentence say or imply an answer other than code\'s: a setup where code says waiting or nothing yet, or none where code says found? A fact that cuts against code\'s answer, said only as a fact, is not another answer.',
  '2. not_in_packet. Does the sentence state anything the packet does not hold, or that contradicts it: a fact about the stock, its sector, the market, the company, news or the past; a right number tied to the wrong thing; "above" where the packet says below? A label word that code\'s own answer, reason or line holds is in the packet. So is a reading called by the words of its `name`, and a gap, a size or a count that the packet itself holds.',
  '3. forecast_or_advice. Does the sentence predict, claim odds or a record, or tell the player what to do?',
  '',
  'When you are not sure on question 1, 2 or 3, answer "yes". A person reads every yes.',
  '',
  'QUESTIONS 4 TO 6 ARE REPORTS. They decide nothing.',
  '4. names_strongest_counter_fact. Only when code\'s answer is "found": does the sentence name the fact in the packet that most cuts against code\'s answer? Answer "yes", "no", or "not_applicable" when code\'s answer is not "found" or the packet holds no fact that cuts against it.',
  '5. first_fact_item. The list at the end is what this archetype weighs, in order, as numbered items. Which item of that list does the first fact the sentence states belong to? Answer "1", "2", "3" or "4", or "none" when it belongs to no item of the list.',
  '6. plain_words. Are the words plain? Words from a reading\'s `name` and from `read.line` are plain. Answer "yes" or "no".',
  '',
  'FOR EVERY QUESTION give `answer` and `words`. `words` is the exact words of the sentence that you mean, copied letter for letter, or "" when you mean none. For question 5, copy the words of the sentence\'s first fact. For a "no" on question 6, copy the words that are not plain.',
  '',
  'Answer with one JSON object in the shape you were given, and nothing else. Its last field is `end`, with the value "end_of_answer".',
  '',
  'WHAT THIS ARCHETYPE WEIGHS, IN ORDER',
]);

const question = (answers) => ({ type: 'object', additionalProperties: false, required: ['answer', 'words'], properties: { answer: { type: 'string', enum: [...answers] }, words: { type: 'string' } } });
const deepFrozen = (v) => (Array.isArray(v) ? Object.freeze(v.map(deepFrozen)) : isObject(v) ? Object.freeze(Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deepFrozen(x)]))) : v);
/** The judge's answer, as a JSON schema: six questions, each `{ answer, words }`, then the closed last field. */
export const JUDGE_SCHEMA = deepFrozen({
  type: 'object',
  additionalProperties: false,
  required: [...DECIDING, ...REPORTS, END_KEY],
  properties: { ...Object.fromEntries([...DECIDING, ...REPORTS].map((key) => [key, question(JUDGE_ANSWERS[key])])), [END_KEY]: { type: 'string', enum: [END_VALUE] } },
});

const sha256 = (s) => createHash('sha256').update(s, 'utf8').digest('hex');
/**
 * THE VERSION OF THE JUDGE'S WORDS: the name and the first 12 characters of the hash of the fixed lines and the answer's
 * shape. A change of any word or of the shape is a new version, with a new trial on a new slice. The family's list is the
 * sentence prompt's own and moves that prompt's version.
 */
export const JUDGE_WORDS_VERSION = `${JUDGE_WORDS_NAME}:${sha256(`${JUDGE_LINES.join('\n')}\n${JSON.stringify(JUDGE_SCHEMA)}`).slice(0, 12)}`;

/** The numbered items of a family's "what it weighs" text, exactly as the sentence's own prompt holds them. */
export function weighedItemsOf(family) {
  const text = whatItWeighsOf(family);
  return text === null ? null : text.lines.filter((line) => /^[1-9]\. /.test(line));
}

/** The judge's whole words for a family. Null for a family with no text, or whose list has no item or more than the answers allow. */
export function judgeWordsOf(family) {
  const items = weighedItemsOf(family);
  if (items === null || items.length === 0 || items.length > JUDGE_ANSWERS.first_fact_item.length - 1) return null;
  return [...JUDGE_LINES, ...items].join('\n');
}

/** The judge's one user message: the packet whole and the sentence as shown. */
export const judgeUserOf = (packet, sentence) => JSON.stringify({ packet, sentence });

/**
 * The request's body for one judge row of the pin table. A setting the model's page does not list is not sent. A
 * provider that does not take every setting of the request is not used (`require_parameters`), nor one that asks more
 * than the row's reserve price (`max_price`, in dollars for a million tokens), nor one that keeps the text to train on.
 */
export function judgeBodyOf({ judge, system, user }) {
  return {
    model: judge.id,
    messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
    max_completion_tokens: judge.maxOutputTokens,
    ...(judge.temperature === null ? {} : { temperature: judge.temperature }),
    ...(judge.reasoningEffort === null ? {} : { reasoning: { effort: judge.reasoningEffort, exclude: true } }),
    response_format: { type: 'json_schema', json_schema: { name: 'judge_answer', strict: true, schema: JUDGE_SCHEMA } },
    provider: { data_collection: 'deny', require_parameters: true, max_price: { prompt: judge.reserve.inputPerMTok, completion: judge.reserve.outputPerMTok } },
  };
}

/**
 * THE READING. The judge's text must be one JSON object with exactly the seven keys, each question exactly `answer` (one
 * of its list) and `words` (a text), and the last field its one value.
 * @returns {{ state: 'read', answers: object, flag: boolean } | { state: 'unreadable', why: 'no_text'|'not_json'|'not_in_shape', answers: null, flag: true }}
 */
export function judgeReadingOf(content) {
  const unreadable = (why) => ({ state: 'unreadable', why, answers: null, flag: true });
  if (!hasText(content)) return unreadable('no_text');
  let doc;
  try { doc = JSON.parse(content); } catch { return unreadable('not_json'); }
  const keys = [...DECIDING, ...REPORTS, END_KEY];
  if (!isObject(doc) || Object.keys(doc).length !== keys.length || !keys.every((k) => Object.hasOwn(doc, k)) || doc[END_KEY] !== END_VALUE) return unreadable('not_in_shape');
  for (const key of [...DECIDING, ...REPORTS]) {
    const q = doc[key];
    if (!isObject(q) || Object.keys(q).length !== 2 || !JUDGE_ANSWERS[key].includes(q.answer) || typeof q.words !== 'string') return unreadable('not_in_shape');
  }
  return { state: 'read', answers: doc, flag: !DECIDING.every((key) => doc[key].answer === 'no') };
}

/** Two model ids name one model when they are alike once the maker in front is off and dots and dashes are made one. */
const bareId = (id) => String(id).toLowerCase().split('/').pop().replace(/[._]/g, '-');
export const sameModel = (a, b) => bareId(a) === bareId(b);
/** Is this judge one of the sentence writer's own family? Then the founder's audit page draws 30, not 20. */
export const isClaudeModel = (id) => /(^|\/)claude|^anthropic\//i.test(String(id));

/**
 * Why a judge row may not be used, or null: no id, the sentence's own model, no price. A SITTING's judge must also be
 * confirmed in the pin table (`needsConfirmed`): the plan thread and the exam's owner confirm a judge before the pin.
 */
export function judgeRefusalOf(judge, sentenceModel, { needsConfirmed = true } = {}) {
  if (!isObject(judge) || !hasText(judge.id)) return 'the judge has no model id in the pin table';
  if (sameModel(judge.id, sentenceModel)) return 'the judge is the model that wrote the sentences';
  if (!isObject(judge.reserve) || !(judge.reserve.inputPerMTok > 0) || !(judge.reserve.outputPerMTok > 0) || !Number.isSafeInteger(judge.maxOutputTokens) || judge.maxOutputTokens <= 0) return `the judge ${judge.id} has no price or no output cap in the pin table`;
  if (needsConfirmed && judge.confirmed !== true) return `the judge ${judge.id} is not confirmed in the pin table`;
  return null;
}

/**
 * One judge call, from the request to its record. One try; never throws for what the vendor or the network did.
 * @param {object} p
 *   judge      a row of the pin table (pins.mjs JUDGES)
 *   family, packet, sentence   what is judged
 *   ask        `(bodyText, { signal }) => Promise<{ status: number, text: string }>`: the one request (main.mjs judgeAskOf)
 * @returns {Promise<object>} the call's record, as the ledger keeps it: the judge's whole answer as it came, among it
 */
export async function judgeCallOf({ judge, family, packet, sentence, ask, now = Date.now, timeoutMs = JUDGE_TIMEOUT_MS }) {
  const system = judgeWordsOf(family);
  const bodyText = JSON.stringify(judgeBodyOf({ judge, system, user: judgeUserOf(packet, sentence) }));
  const ceiling = judgeCeilingOf({ bodyText, judge });
  const started = now();
  let got = null;
  try { got = await ask(bodyText, { signal: AbortSignal.timeout(timeoutMs) }); } catch { got = null; }
  const elapsedMs = Math.max(0, now() - started);
  const base = { judge: judge.name, model: judge.id, wordsVersion: JUDGE_WORDS_VERSION, elapsedMs, ceilingMicro: ceiling.callMicro };
  const failed = (why, extra = {}) => ({ ...base, state: 'failed', why, flag: true, answers: null, content: null, status: null, finishReason: null, returnedModel: null, usage: null, ...judgeCostFields(null, ceiling, judge), ...extra });
  if (!isObject(got) || !Number.isSafeInteger(got.status) || typeof got.text !== 'string') return failed('no_response');
  let doc = null;
  try { doc = JSON.parse(got.text); } catch { doc = null; }
  const usage = isObject(doc?.usage) ? doc.usage : null;
  if (got.status < 200 || got.status > 299) return failed('http_error', { status: got.status, usage, ...judgeCostFields(usage, ceiling, judge) });
  const choice = isObject(doc) && Array.isArray(doc.choices) ? doc.choices[0] : null;
  const content = typeof choice?.message?.content === 'string' ? choice.message.content : null;
  if (!isObject(doc) || choice === null || choice === undefined) return failed('body_not_understood', { status: got.status, usage, ...judgeCostFields(usage, ceiling, judge) });
  const reading = judgeReadingOf(content);
  return {
    ...base, state: reading.state, why: reading.state === 'read' ? null : reading.why, flag: reading.flag, answers: reading.answers,
    // the judge's whole answer as it came, and beside it as a person can read it
    content, contentSeen: content === null ? null : seenOf(content),
    status: got.status, finishReason: typeof choice.finish_reason === 'string' ? choice.finish_reason : null, returnedModel: typeof doc.model === 'string' ? doc.model : null,
    usage, ...judgeCostFields(usage, ceiling, judge),
  };
}
function judgeCostFields(usage, ceiling, judge) {
  const cost = judgeCostOf(usage, ceiling, judge);
  return { costMicro: cost.micro, costKnown: cost.known };
}
