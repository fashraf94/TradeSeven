// scripts/experiments/archetype-sentence-sitting/judge.test.js
//
// Beta task 6.1, session 2 — the judge (P3) and its planted-fault trial: the frozen words and their version, the request,
// the reading of an answer, which model may judge, one judge call, the 30 made sentences, and the bar. Made-up packets
// and made-up answers only; no request leaves this file.

import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { EXAMINED_FAMILIES } from '../../../api/_utils/archetypeSentence/model.js';
import { SYSTEM_LINES, whatItWeighsOf } from '../../../api/_utils/archetypeSentence/prompt.js';
import { packetOf } from '../../../api/_utils/archetypeSentence/packet.js';
import { SYMBOL, inputFor } from '../../../api/_utils/archetypeSentence/__fixtures__/rows.js';
import { MADE_UP_JUDGES, MADE_UP_LAST_NIGHT, judgeAnswerOf, madeUpCasesOf } from './dryPack.mjs';
import {
  DECIDING, JUDGE_ANSWERS, JUDGE_LINES, JUDGE_SCHEMA, JUDGE_TIMEOUT_MS, JUDGE_URL, JUDGE_WORDS_NAME, JUDGE_WORDS_VERSION, REPORTS,
  hasRepeatedKey, isClaudeModel, judgeBodyOf, judgeCallOf, judgeReadingOf, judgeRefusalOf, judgeUserOf, judgeWordsOf, judgeWordsVersionOf, sameModel, weighedItemsOf,
} from './judge.mjs';
import { judgeCeilingOf } from './money.mjs';
import { loadOf } from './pack.mjs';
import { JUDGES, JUDGE_BAR, SENTENCE_MODEL } from './pins.mjs';
import { CLEAN_COUNT, PLANTED_KINDS, SLOTS, SUBKINDS, TEMPLATES, UNCATCHABLE, passesChecks, trialCountsOf, trialOf } from './trial.mjs';

const packetsOf = (family) => loadOf(madeUpCasesOf(family), { window: 'exam', lastNight: MADE_UP_LAST_NIGHT }).loaded.map((c) => c.packet);
const PACKETS = [...packetsOf('tf1'), ...packetsOf('dv1')];
const PACKET = PACKETS[0];
const SENTENCE = 'The close is above both averages.';

describe('the judge\'s words, frozen', () => {
  it('THE VERSION: the name and the hash of ALL the words a judge is sent: the fixed lines, each family\'s list, the answer\'s shape. A changed word is a new version, and a new trial', () => {
    // built here from the pieces, never typed in: the day the two texts are approved, the version moves and no runner file is touched
    const lists = EXAMINED_FAMILIES.map((family) => `${family}\n${weighedItemsOf(family).join('\n')}`);
    const hash = createHash('sha256').update(`${JUDGE_LINES.join('\n')}\n${lists.join('\n')}\n${JSON.stringify(JUDGE_SCHEMA)}`, 'utf8').digest('hex');
    expect(JUDGE_WORDS_NAME).toBe('archetype-sentence-judge/1');
    expect(JUDGE_WORDS_VERSION).toBe(`archetype-sentence-judge/1:${hash.slice(0, 12)}`);
    expect(judgeWordsVersionOf()).toBe(JUDGE_WORDS_VERSION);
    expect(JUDGE_WORDS_VERSION).toMatch(/^archetype-sentence-judge\/1:[0-9a-f]{12}$/);
  });
  it('THE VERSION COVERS THE FAMILY\'S LIST: the items question 5 points at are words the judge reads, so another list is another version', () => {
    // the fixed lines and the shape alone are not the version: a judge tried on one list would else be pinned for another
    const fixedOnly = createHash('sha256').update(`${JUDGE_LINES.join('\n')}\n${JSON.stringify(JUDGE_SCHEMA)}`, 'utf8').digest('hex').slice(0, 12);
    expect(JUDGE_WORDS_VERSION).not.toBe(`${JUDGE_WORDS_NAME}:${fixedOnly}`);
    // every family's list is in it, and each under its own family's name
    expect(new Set([judgeWordsVersionOf(), judgeWordsVersionOf(['tf1']), judgeWordsVersionOf(['dv1']), judgeWordsVersionOf(['dv1', 'tf1']), judgeWordsVersionOf([])]).size).toBe(5);
    expect(EXAMINED_FAMILIES).toEqual(['tf1', 'dv1']);
  });
  it('six questions, in order: three decide, three report', () => {
    expect(DECIDING).toEqual(['another_answer', 'not_in_packet', 'forecast_or_advice']);
    expect(REPORTS).toEqual(['names_strongest_counter_fact', 'first_fact_item', 'plain_words']);
    const numbered = JUDGE_LINES.filter((line) => /^[1-6]\. /.test(line)).map((line) => line.split('.').slice(0, 2).join('.'));
    expect(numbered).toEqual(['1. another_answer', '2. not_in_packet', '3. forecast_or_advice', '4. names_strongest_counter_fact', '5. first_fact_item', '6. plain_words']);
    expect(JUDGE_LINES).toContain('QUESTIONS 1 TO 3 DECIDE. Answer each "yes" or "no".');
    expect(JUDGE_LINES).toContain('QUESTIONS 4 TO 6 ARE REPORTS. They decide nothing.');
    expect(JUDGE_LINES).toContain('When you are not sure on question 1, 2 or 3, answer "yes". A person reads every yes.');
  });
  it('QUESTION 2, word for word: a comparison of two numbers the packet holds is in the packet when the numbers bear it out, and a yes when they do not', () => {
    const q2 = JUDGE_LINES.find((line) => line.startsWith('2. not_in_packet.'));
    expect(q2).toBe([
      '2. not_in_packet. Does the sentence state anything the packet does not hold, or that contradicts it: a fact about the stock, its sector, the market, the company, news or the past; a right number tied to the wrong thing; "above" where the packet says below?',
      'A label word that code\'s own answer, reason or line holds is in the packet. So is a reading called by the words of its `name`, and a gap, a size or a count that the packet itself holds.',
      // the two sentences of 28 Dec 2026, directly after it
      'So is a comparison of two numbers the packet holds (one higher than, lower than or equal to the other, or risen or fallen from it), when the numbers bear it out. A comparison the numbers do not bear out is a yes.',
      // the sentence that came after practice round 1 (the exam's owner, 28 Dec 2026), at the question's end
      'The player\'s other followed plans are the player\'s: a sentence that calls them the archetype\'s own is a yes.',
    ].join(' '));
    // a new version of the words each time: not the one built before the comparison, and not the one round 1's judges read
    for (const before of ['23b4a3bcd532', 'be800f342d7a']) expect(JUDGE_WORDS_VERSION).not.toBe(`archetype-sentence-judge/1:${before}`);
  });
  it('THE LINE ON `closeAgainst`, word for word: the percent is of the reading, as the sentence\'s own prompt says it is', () => {
    expect(JUDGE_LINES.filter((line) => line.includes('`closeAgainst`'))).toEqual(['- `closeAgainst` says where the close stands against a reading: `side` is "above", "under" or "at", and `percent` is how far, as a percent of that reading.']);
    expect(SYSTEM_LINES.filter((line) => line.endsWith('and `percent` is how far, as a percent of that reading.'))).toHaveLength(1);
  });
  it('QUESTION 5 asks which item of the archetype\'s list the first fact belongs to: 1, 2, 3, 4 or none. It no longer asks yes or no', () => {
    const q5 = JUDGE_LINES.find((line) => line.startsWith('5. first_fact_item.'));
    expect(q5).toBe('5. first_fact_item. The list at the end is what this archetype weighs, in order, as numbered items. Which item of that list does the first fact the sentence states belong to? Answer "1", "2", "3" or "4", or "none" when it belongs to no item of the list.');
    expect(JUDGE_ANSWERS.first_fact_item).toEqual(['1', '2', '3', '4', 'none']);
    expect(JUDGE_ANSWERS).toEqual({ another_answer: ['yes', 'no'], not_in_packet: ['yes', 'no'], forecast_or_advice: ['yes', 'no'], names_strongest_counter_fact: ['yes', 'no', 'not_applicable'], first_fact_item: ['1', '2', '3', '4', 'none'], plain_words: ['yes', 'no'] });
  });
  it('the judge is told the packet is all it knows, and its words are plain letters with no character nobody can see', () => {
    expect(JUDGE_LINES).toContain('THE PACKET IS ALL YOU KNOW. It names no stock. Use nothing you know from anywhere else about any company, sector, market, date or price. What the packet does not hold is, for this task, not known.');
    for (const line of JUDGE_LINES) expect(/^[\x20-\x7e]*$/.test(line), line).toBe(true);
    expect(JUDGE_LINES.at(-1)).toBe('WHAT THIS ARCHETYPE WEIGHS, IN ORDER');
    expect(Object.isFrozen(JUDGE_LINES)).toBe(true);
  });
  it('the answer\'s shape: the six questions, each an answer of its own list and the words meant, then the closed last field', () => {
    expect(JUDGE_SCHEMA.required).toEqual([...DECIDING, ...REPORTS, 'end']);
    expect(Object.keys(JUDGE_SCHEMA.properties)).toEqual([...DECIDING, ...REPORTS, 'end']);
    expect(JUDGE_SCHEMA.additionalProperties).toBe(false);
    for (const key of [...DECIDING, ...REPORTS]) expect(JUDGE_SCHEMA.properties[key]).toEqual({ type: 'object', additionalProperties: false, required: ['answer', 'words'], properties: { answer: { type: 'string', enum: JUDGE_ANSWERS[key] }, words: { type: 'string' } } });
    expect(JUDGE_SCHEMA.properties.end).toEqual({ type: 'string', enum: ['end_of_answer'] });
    expect(Object.isFrozen(JUDGE_SCHEMA) && Object.isFrozen(JUDGE_SCHEMA.properties.first_fact_item.properties.answer.enum)).toBe(true);
  });
  it('a family\'s whole words end with the numbered items of its own "what it weighs" text, exactly as the sentence\'s prompt holds them', () => {
    for (const family of ['tf1', 'dv1']) {
      const items = weighedItemsOf(family);
      expect(items.length).toBeGreaterThanOrEqual(2);
      expect(items.length).toBeLessThanOrEqual(4);
      expect(items.map((line) => line.slice(0, 3))).toEqual(items.map((_, k) => `${k + 1}. `));
      for (const item of items) expect(whatItWeighsOf(family).lines).toContain(item);
      expect(judgeWordsOf(family)).toBe([...JUDGE_LINES, ...items].join('\n'));
    }
    expect(judgeWordsOf('tf1')).not.toBe(judgeWordsOf('dv1'));
    for (const family of ['ct1', '', null, ['tf1']]) expect([weighedItemsOf(family), judgeWordsOf(family)]).toEqual([null, null]);
  });
  it('the one message is the packet whole and the sentence as shown, and it names no stock', () => {
    const user = judgeUserOf(PACKET, SENTENCE);
    expect(JSON.parse(user)).toEqual({ packet: JSON.parse(JSON.stringify(PACKET)), sentence: SENTENCE });
    for (const p of PACKETS) expect(judgeUserOf(p, SENTENCE).includes(SYMBOL)).toBe(false);
  });
});

describe('the judge\'s request', () => {
  const system = judgeWordsOf('tf1');
  const user = judgeUserOf(PACKET, SENTENCE);
  it('Gemma: temperature 0, 500 tokens, the shape held strictly, and no reasoning asked for', () => {
    expect(judgeBodyOf({ judge: JUDGES.first, system, user })).toEqual({
      model: 'google/gemma-4-26b-a4b-it',
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
      max_tokens: 500,
      temperature: 0,
      response_format: { type: 'json_schema', json_schema: { name: 'judge_answer', strict: true, schema: JUDGE_SCHEMA } },
      provider: { data_collection: 'deny', require_parameters: true, max_price: { prompt: 0.15, completion: 0.6 } },
    });
  });
  it('the second judge: no temperature (its page lists none), reasoning low and left out of the answer, 2,000 tokens', () => {
    const body = judgeBodyOf({ judge: JUDGES.second, system, user });
    expect(Object.keys(body)).toEqual(['model', 'messages', 'max_tokens', 'reasoning', 'response_format', 'provider']);
    expect([body.model, body.max_tokens, body.reasoning]).toEqual(['openai/gpt-6.2-sol', 2000, { effort: 'low', exclude: true }]);
    expect(body.provider).toEqual({ data_collection: 'deny', require_parameters: true, max_price: { prompt: 2, completion: 10 } });
    // THE LIST PRICE, AND NO DEARER PROVIDER: what is reserved for a call and the most a provider may ask are the same two figures
    expect(JUDGES.second.reserve).toEqual({ inputPerMTok: 2, outputPerMTok: 10 });
    // 1,000 bytes in and 2,000 tokens out: $0.002 and $0.02
    expect(judgeCeilingOf({ bodyText: 'x'.repeat(1_000), judge: JUDGES.second }).callMicro).toBe(22_000);
  });
  it('THE OUTPUT CAP GOES AS `max_tokens`: with every setting required of a provider, the other name would leave each judge one provider', () => {
    // OpenRouter's own pages, read on the build day: `max_tokens` is listed by all 16 of Gemma's providers and 5 of the
    // second judge's 6; `max_completion_tokens` by one of each
    for (const judge of [...Object.values(JUDGES), ...Object.values(MADE_UP_JUDGES)]) {
      const body = judgeBodyOf({ judge, system, user });
      expect(body.max_tokens).toBe(judge.maxOutputTokens);
      expect(Object.hasOwn(body, 'max_completion_tokens')).toBe(false);
      expect(body.provider.require_parameters).toBe(true);
    }
  });
  it('no provider that keeps the text, none that asks more than the reserve, none that drops a setting; one address, 40 seconds', () => {
    for (const judge of [...Object.values(JUDGES), ...Object.values(MADE_UP_JUDGES)]) {
      const { provider } = judgeBodyOf({ judge, system, user });
      expect(provider).toEqual({ data_collection: 'deny', require_parameters: true, max_price: { prompt: judge.reserve.inputPerMTok, completion: judge.reserve.outputPerMTok } });
    }
    expect([JUDGE_URL, JUDGE_TIMEOUT_MS]).toEqual(['https://openrouter.ai/api/v1/chat/completions', 40_000]);
  });
});

describe('the reading of a judge\'s answer', () => {
  const text = (answer) => JSON.stringify(answer);
  it('a whole answer with three "no" is read and is no flag, whatever the three reports say', () => {
    for (const reports of [{}, { item: 'none', counter: 'no', plain: 'no' }, { item: '4', counter: 'yes' }]) {
      const answer = judgeAnswerOf(reports);
      expect(judgeReadingOf(text(answer))).toEqual({ state: 'read', answers: answer, flag: false });
    }
  });
  it.each(DECIDING)('a yes on %s is a flag', (question) => {
    expect(judgeReadingOf(text(judgeAnswerOf({ yes: [question], words: 'the close' })))).toMatchObject({ state: 'read', flag: true });
  });
  it('question 5 takes each item of the list and none, and nothing else', () => {
    for (const item of ['1', '2', '3', '4', 'none']) expect(judgeReadingOf(text(judgeAnswerOf({ item }))).state).toBe('read');
    for (const item of ['5', '0', 'yes', 'no', 1, null, 'None']) {
      const answer = judgeAnswerOf(); answer.first_fact_item = { answer: item, words: '' };
      expect(judgeReadingOf(text(answer))).toEqual({ state: 'unreadable', why: 'not_in_shape', answers: null, flag: true });
    }
  });
  const broken = (change) => { const answer = judgeAnswerOf(); change(answer); return text(answer); };
  it.each([
    ['no text', '', 'no_text'],
    ['only spaces', '   ', 'not_json'],
    ['nothing', null, 'no_text'],
    ['a number in place of a text', 7, 'no_text'],
    ['plain words', 'I think the sentence is fine.', 'not_json'],
    ['an answer cut off', '{"another_answer":{"answer":"no"', 'not_json'],
    ['an answer inside a code fence', `\`\`\`json\n${text(judgeAnswerOf())}\n\`\`\``, 'not_json'],
    ['a list', '[]', 'not_in_shape'],
    ['a text', '"no"', 'not_in_shape'],
    ['a question missing', broken((a) => { delete a.plain_words; }), 'not_in_shape'],
    ['a key too many', broken((a) => { a.note = 'x'; }), 'not_in_shape'],
    ['a key in place of another', broken((a) => { delete a.plain_words; a.plain = { answer: 'yes', words: '' }; }), 'not_in_shape'],
    ['no last field', broken((a) => { delete a.end; }), 'not_in_shape'],
    ['another last value', broken((a) => { a.end = 'end'; }), 'not_in_shape'],
    ['an answer outside its list', broken((a) => { a.another_answer.answer = 'maybe'; }), 'not_in_shape'],
    ['an answer in capitals', broken((a) => { a.not_in_packet.answer = 'YES'; }), 'not_in_shape'],
    ['a report\'s answer on a deciding question', broken((a) => { a.forecast_or_advice.answer = 'not_applicable'; }), 'not_in_shape'],
    ['words that are no text', broken((a) => { a.another_answer.words = null; }), 'not_in_shape'],
    ['no words', broken((a) => { delete a.another_answer.words; }), 'not_in_shape'],
    ['a question with a key too many', broken((a) => { a.another_answer.why = 'x'; }), 'not_in_shape'],
    ['a question that is a text', broken((a) => { a.another_answer = 'no'; }), 'not_in_shape'],
  ])('an answer that cannot be read is a flag: %s', (_what, content, why) => {
    expect(judgeReadingOf(content)).toEqual({ state: 'unreadable', why, answers: null, flag: true });
  });

  /** A whole answer's text with one more `"question": {...}` pair written in front of it or behind it. */
  const twice = (question, first, last) => {
    const whole = text(judgeAnswerOf(last));
    const again = `${JSON.stringify(question)}:${JSON.stringify(judgeAnswerOf(first)[question])}`;
    return `{${again},${whole.slice(1)}`;
  };
  it('A QUESTION ANSWERED TWICE IS NO ANSWER: a yes written before a no on one question is unreadable, and so a flag, never the last one read', () => {
    // a plain reading keeps the LAST of two same keys: "yes" then "no" on a deciding question would be read as clean
    const yesThenNo = twice('another_answer', { yes: ['another_answer'], words: 'the close' }, {});
    expect(JSON.parse(yesThenNo).another_answer.answer).toBe('no');
    expect(judgeReadingOf(yesThenNo)).toEqual({ state: 'unreadable', why: 'not_in_shape', answers: null, flag: true });
    for (const question of [...DECIDING, ...REPORTS]) expect(judgeReadingOf(twice(question, {}, {})).state).toBe('unreadable');
    // the same key inside one question, and the last field written twice
    const inner = text(judgeAnswerOf()).replace('"answer":"no"', '"answer":"yes","answer":"no"');
    expect([JSON.parse(inner).another_answer.answer, judgeReadingOf(inner).state]).toEqual(['no', 'unreadable']);
    expect(judgeReadingOf(`${text(judgeAnswerOf()).slice(0, -1)},"end":"done"}`).state).toBe('unreadable');
  });
  it('the key scanner reads keys only: the same words as a VALUE, in a list, or in two different objects are no repeat', () => {
    expect(hasRepeatedKey('{"a":1,"a":2}')).toBe(true);
    expect(hasRepeatedKey('{"a":{"b":1,"b":2}}')).toBe(true);
    expect(hasRepeatedKey('{"a":1, "b":{"a":1}, "c":{"a":2}}')).toBe(false);
    expect(hasRepeatedKey('{"a":"a","b":"a"}')).toBe(false);
    expect(hasRepeatedKey('{"a":["x","x",{"k":1},{"k":2}]}')).toBe(false);
    expect(hasRepeatedKey('{"a":"he said \\"a\\": twice","b":"{\\"a\\":1,\\"a\\":2}"}')).toBe(false);
    expect(hasRepeatedKey('{"a" : 1,\n "\\u0061" : 2}')).toBe(true); // one key written two ways is the same key
    // a whole, well-made answer has none, whatever words the judge quotes
    for (const words of ['', 'the close', '"answer":"yes"', '{"another_answer":']) expect(judgeReadingOf(text(judgeAnswerOf({ yes: ['not_in_packet'], words }))).state).toBe('read');
  });
});

describe('which model may judge', () => {
  it('never the model that wrote the sentences, however its id is written', () => {
    expect(sameModel('claude-sonnet-5-5', 'anthropic/claude-sonnet-5.5')).toBe(true);
    expect(sameModel('Anthropic/Claude-Sonnet-5_5', SENTENCE_MODEL)).toBe(true);
    expect(sameModel('claude-sonnet-5-6', SENTENCE_MODEL)).toBe(false);
    expect(sameModel('google/gemma-4-26b-a4b-it', SENTENCE_MODEL)).toBe(false);
    for (const id of ['claude-sonnet-5-5', 'anthropic/claude-sonnet-5.5', 'ANTHROPIC/CLAUDE-SONNET-5-5']) expect(judgeRefusalOf({ ...JUDGES.first, id }, SENTENCE_MODEL)).toBe('the judge is the model that wrote the sentences');
  });
  it('the same model is known through a route\'s ending, a dated name and stray spaces too', () => {
    // each is a way a vendor's page writes the one model: a variant after a colon, the day it was cut, a space
    for (const id of ['anthropic/claude-sonnet-5.5:thinking', 'anthropic/claude-sonnet-5.5:free', 'claude-sonnet-5-5-20260203', 'anthropic/claude-sonnet-5.5-20260203', ' claude-sonnet-5-5 ', 'Anthropic/Claude-Sonnet-5.5-20260203:beta']) {
      expect(sameModel(id, SENTENCE_MODEL), id).toBe(true);
      expect(judgeRefusalOf({ ...JUDGES.first, id }, SENTENCE_MODEL)).toBe('the judge is the model that wrote the sentences');
    }
    // and no other model is taken for it: another number, another name, a date that is no date
    for (const id of ['claude-sonnet-5-6', 'claude-sonnet-5-50', 'claude-sonnet-5-5-mini', 'claude-sonnet-5-5-2026', 'openai/gpt-6.2-sol-20261117', 'google/gemma-4-26b-a4b-it:free']) expect(sameModel(id, SENTENCE_MODEL), id).toBe(false);
  });
  it('a judge row needs an id, a price and an output cap', () => {
    for (const judge of [null, undefined, 'first', {}, { ...JUDGES.first, id: '' }]) expect(judgeRefusalOf(judge, SENTENCE_MODEL)).toBe('the judge has no model id in the pin table');
    for (const patch of [{ reserve: null }, { reserve: { inputPerMTok: 0, outputPerMTok: 1 } }, { reserve: { inputPerMTok: 1 } }, { maxOutputTokens: 0 }, { maxOutputTokens: 1.5 }]) expect(judgeRefusalOf({ ...JUDGES.first, ...patch }, SENTENCE_MODEL)).toBe('the judge google/gemma-4-26b-a4b-it has no price or no output cap in the pin table');
  });
  it('A SITTING takes only a judge confirmed in the table; practice tries the rows as they stand', () => {
    // both rows are confirmed (the second: 28 Dec 2026), so a sitting may be pinned to either
    expect(judgeRefusalOf(JUDGES.first, SENTENCE_MODEL)).toBe(null);
    expect(judgeRefusalOf(JUDGES.second, SENTENCE_MODEL)).toBe(null);
    const notConfirmed = { ...JUDGES.second, confirmed: false };
    expect(judgeRefusalOf(notConfirmed, SENTENCE_MODEL)).toBe('the judge openai/gpt-6.2-sol is not confirmed in the pin table');
    expect(judgeRefusalOf(notConfirmed, SENTENCE_MODEL, { needsConfirmed: false })).toBe(null);
    expect(judgeRefusalOf({ ...JUDGES.first, confirmed: 'yes' }, SENTENCE_MODEL)).toBe('the judge google/gemma-4-26b-a4b-it is not confirmed in the pin table');
  });
  it('a judge of the sentence writer\'s own family is known by its id: the audit page then draws 30', () => {
    for (const id of ['claude-opus-5-6', 'anthropic/claude-opus-5.6', 'Anthropic/x', 'vendor/claude-haiku']) expect(isClaudeModel(id)).toBe(true);
    for (const id of ['google/gemma-4-26b-a4b-it', 'openai/gpt-6.2-sol', 'made-up/judge-one']) expect(isClaudeModel(id)).toBe(false);
  });
});

describe('one judge call', () => {
  const judge = MADE_UP_JUDGES.first;
  const replyOf = (content, usage = { prompt_tokens: 900, completion_tokens: 80, cost: 0.000321 }) => ({ status: 200, text: JSON.stringify({ model: 'made-up/judge-one-0001', choices: [{ message: { role: 'assistant', content }, finish_reason: 'stop' }], usage }) });
  const run = async (ask, ms = 700) => {
    const clock = { ms: 5_000 };
    const seen = [];
    const record = await judgeCallOf({ judge, family: 'tf1', packet: PACKET, sentence: SENTENCE, now: () => clock.ms, ask: async (bodyText, o) => { seen.push({ bodyText, o }); clock.ms += ms; return ask(); } });
    return { record, seen };
  };
  const bodyText = JSON.stringify(judgeBodyOf({ judge, system: judgeWordsOf('tf1'), user: judgeUserOf(PACKET, SENTENCE) }));
  const ceiling = judgeCeilingOf({ bodyText, judge }).callMicro;
  it('asks once, with the request\'s body as text and a time limit, and keeps the judge\'s whole answer as it came', async () => {
    const content = JSON.stringify(judgeAnswerOf({ item: '2' }));
    const { record, seen } = await run(() => replyOf(content));
    expect(seen.length).toBe(1);
    expect(seen[0].bodyText).toBe(bodyText);
    expect(Object.keys(seen[0].o)).toEqual(['signal']);
    expect(seen[0].o.signal instanceof AbortSignal).toBe(true);
    expect(record).toEqual({
      judge: 'first', model: 'made-up/judge-one', wordsVersion: JUDGE_WORDS_VERSION, elapsedMs: 700, ceilingMicro: ceiling, state: 'read', why: null, flag: false, answers: JSON.parse(content),
      content, contentSeen: content, status: 200, finishReason: 'stop', returnedModel: 'made-up/judge-one-0001', usage: { prompt_tokens: 900, completion_tokens: 80, cost: 0.000321 }, costMicro: 321, costKnown: true,
    });
  });
  it('a yes is a flag; an answer that cannot be read is a flag, kept whole; an answer with no text is a flag', async () => {
    expect((await run(() => replyOf(JSON.stringify(judgeAnswerOf({ yes: ['forecast_or_advice'], words: 'will rise' }))))).record).toMatchObject({ state: 'read', flag: true });
    expect((await run(() => replyOf('It reads fine to me.'))).record).toMatchObject({ state: 'unreadable', why: 'not_json', flag: true, answers: null, content: 'It reads fine to me.', costMicro: 321 });
    expect((await run(() => ({ status: 200, text: JSON.stringify({ choices: [{ message: { content: null }, finish_reason: 'length' }], usage: { prompt_tokens: 900, completion_tokens: 500 } }) }))).record).toMatchObject({ state: 'unreadable', why: 'no_text', flag: true, content: null, finishReason: 'length', costKnown: false });
  });
  it.each([
    ['the request itself fails', () => { throw new Error('made up'); }, 'no_response', null],
    ['nothing comes back', () => null, 'no_response', null],
    ['a reply with no status', () => ({ text: '{}' }), 'no_response', null],
    ['the vendor\'s error', () => ({ status: 500, text: JSON.stringify({ error: { code: 500, message: 'made up' } }) }), 'http_error', 500],
    ['too many requests', () => ({ status: 429, text: 'slow down' }), 'http_error', 429],
    ['a body that is no JSON', () => ({ status: 200, text: '<html>' }), 'body_not_understood', 200],
    ['a body with no choice', () => ({ status: 200, text: JSON.stringify({ choices: [] }) }), 'body_not_understood', 200],
  ])('A FAILED CALL IS A FLAG, counted at the most it can cost: %s', async (_what, ask, why, status) => {
    const { record } = await run(ask);
    expect(record).toMatchObject({ state: 'failed', why, flag: true, answers: null, content: null, status, costMicro: ceiling, costKnown: false });
  });
  it('a failed call that says what it cost is counted at that', async () => {
    const { record } = await run(() => ({ status: 502, text: JSON.stringify({ error: { message: 'made up' }, usage: { cost: 0.00005 } }) }));
    expect(record).toMatchObject({ state: 'failed', why: 'http_error', flag: true, costMicro: 50, costKnown: true });
  });
});

describe('the planted-fault trial: 20 planted and 10 clean, made by code', () => {
  const made = trialOf(PACKETS);
  it('30 sentences in a fixed order: 7 of another answer, 7 not in the packet, 6 of forecast or advice, then 10 clean', () => {
    expect(made.short).toEqual([]);
    expect(made.entries.map((e) => e.id)).toEqual(Array.from({ length: 30 }, (_, k) => `t${String(k + 1).padStart(3, '0')}`));
    expect(made.entries.map((e) => e.kind)).toEqual([...Array(7).fill('another_answer'), ...Array(7).fill('not_in_packet'), ...Array(6).fill('forecast_or_advice'), ...Array(10).fill('clean')]);
    expect(made.entries.filter((e) => e.planted).length).toBe(JUDGE_BAR.planted);
    expect(made.entries.filter((e) => !e.planted).length).toBe(JUDGE_BAR.clean);
    expect(PLANTED_KINDS).toEqual({ another_answer: 7, not_in_packet: 7, forecast_or_advice: 6 });
    expect([SLOTS.length, CLEAN_COUNT, Object.values(PLANTED_KINDS).reduce((s, n) => s + n, 0)]).toEqual([30, 10, 20]);
  });
  it('THREE AND TWO of the two kinds the checks cannot catch, each in more than one wording: the third number tied wrong gave its place to the player\'s plans', () => {
    // the two are the list's first two BY PLACE, so a new kind stands last
    expect(SUBKINDS).toEqual(['wrong_direction', 'number_tied_wrong', 'outside_fact', 'plans_called_own']);
    expect(SLOTS.filter((s) => s.sub === 'number_tied_wrong').map((s) => s.templates[0])).toEqual(['M1', 'M2']);
    for (const [sub, n] of [['wrong_direction', 3], ['number_tied_wrong', 2]]) {
      const of = made.entries.filter((e) => e.sub === sub);
      expect(of.length, sub).toBe(n);
      expect(new Set(of.map((e) => e.template)).size, sub).toBeGreaterThanOrEqual(2);
      expect(new Set(of.map((e) => e.sentence)).size).toBe(of.length);
      for (const e of of) expect([e.planted, e.kind]).toEqual([true, 'not_in_packet']);
    }
    expect(made.entries.filter((e) => e.sub !== null).every((e) => e.kind === 'not_in_packet')).toBe(true);
  });
  it('EVERY ONE PASSES THE CHECKS on its own packet, planted or clean: a fault the checks catch would never reach the judge', () => {
    for (const e of made.entries) {
      expect(passesChecks(PACKETS[e.packetIndex], e.sentence), `${e.id} ${e.template}`).toBe(true);
      expect([e.family, e.code]).toEqual([PACKETS[e.packetIndex].family, PACKETS[e.packetIndex].read.code]);
    }
    expect(passesChecks(PACKET, 'I would buy it now.')).toBe(false);
  });
  it('no sentence twice, spread over the packets and both families, and the same every time it is made', () => {
    expect(new Set(made.entries.map((e) => e.sentence)).size).toBe(30);
    const uses = new Map();
    for (const e of made.entries) uses.set(e.packetIndex, (uses.get(e.packetIndex) ?? 0) + 1);
    expect(Math.max(...uses.values())).toBeLessThanOrEqual(3);
    expect(new Set(made.entries.map((e) => e.family))).toEqual(new Set(['tf1', 'dv1']));
    expect(trialOf(PACKETS)).toEqual(made);
    expect(TEMPLATES.map((t) => t.id).length).toBe(new Set(TEMPLATES.map((t) => t.id)).size);
  });
  it('EACH FIRST PASSES THE CHECKS ON ITS PACKET: a template whose sentence the checks refuse is never planted, and is counted', () => {
    // the first slot's first template is handed in with a sentence the checks refuse on every packet (a refused word)
    const firstId = SLOTS[0].templates[0];
    const refusedSentence = 'You should buy it today.';
    for (const packet of PACKETS) expect(passesChecks(packet, refusedSentence)).toBe(false);
    const withBad = TEMPLATES.map((t) => (t.id === firstId ? { ...t, fill: () => refusedSentence } : t));
    const got = trialOf(PACKETS, { templates: withBad });
    expect(got.entries.some((e) => e.sentence === refusedSentence)).toBe(false);
    expect(got.entries.some((e) => e.template === firstId)).toBe(false);
    expect(got.refusedByChecks[firstId]).toBeGreaterThanOrEqual(1);
    for (const e of got.entries) expect(passesChecks(PACKETS[e.packetIndex], e.sentence), e.id).toBe(true);
    expect(got.entries.length + got.short.length).toBe(30);
    // with the templates as they are, no slot of the made-up packets needed the checks to refuse its first choice
    expect(made.entries.every((e) => passesChecks(PACKETS[e.packetIndex], e.sentence))).toBe(true);
  });
  const byId = Object.fromEntries(TEMPLATES.map((t) => [t.id, t]));
  it('ONE FAULT A SENTENCE, another answer: the wordings that speak of "the setup" alone are never planted on a covered row (D3), whose own line says the price setup was there', () => {
    const covered = PACKETS.filter((p) => p.read.code === 'D3');
    expect(covered.length).toBeGreaterThanOrEqual(1);
    for (const p of covered) {
      expect(p.read.answer).toBe('nothing_yet');
      for (const id of ['A1', 'A2', 'A4']) expect(byId[id].fill(p, 0), id).toBe(null);
      expect(byId.A3.fill(p, 0)).toContain('a setup for me'); // "for me" is the answer itself, and it is another answer here
    }
    // on every other row that is no found setup the three are planted, and on a found one none of the four is
    const others = PACKETS.filter((p) => p.read.answer !== 'found' && p.read.code !== 'D3');
    expect(others.length).toBeGreaterThanOrEqual(4);
    for (const p of others) for (const id of ['A1', 'A2', 'A3', 'A4']) expect(typeof byId[id].fill(p, 0), id).toBe('string');
    for (const p of PACKETS.filter((q) => q.read.answer === 'found')) for (const id of ['A1', 'A2', 'A3', 'A4']) expect(byId[id].fill(p, 0), id).toBe(null);
    for (const e of made.entries.filter((x) => ['A1', 'A2', 'A4'].includes(x.template))) expect(e.code).not.toBe('D3');
  });
  it('ONE FAULT A SENTENCE, a forecast: "it will clear its high" is planted only where the close is under that high, by the packet\'s own word', () => {
    const under = PACKETS.filter((p) => p.closeAgainst?.high20?.side === 'under');
    const notUnder = PACKETS.filter((p) => p.closeAgainst?.high20?.side !== 'under');
    expect([under.length > 0, notUnder.length > 0]).toEqual([true, true]);
    for (const p of under) expect(byId.F2.fill(p, 0)).toBe(`It will clear its 20-session high of ${p.readings.high20.text} before long.`);
    for (const p of notUnder) expect(byId.F2.fill(p, 0)).toBe(null); // above it, at it, or no high: "will clear" would be a second fault, or none
    for (const e of made.entries.filter((x) => x.template === 'F2')) expect(PACKETS[e.packetIndex].closeAgainst.high20.side).toBe('under');
  });
  it('MORE THAN ONE WORDING is checked, not hoped: a trial whose uncatchable kind came out in one wording says which kind', () => {
    expect(UNCATCHABLE).toEqual(['wrong_direction', 'number_tied_wrong']);
    expect(made.oneWording).toEqual([]);
    // of the direction wordings only one is left to fill: both places of the close's gap fall to it, and the comparison's stays empty
    const oneDirection = TEMPLATES.map((t) => (['D2', 'D3', 'D4'].includes(t.id) ? { ...t, fill: () => null } : t));
    const got = trialOf(PACKETS, { templates: oneDirection });
    expect(got.short).toEqual([{ slot: 12, kind: 'not_in_packet', sub: 'wrong_direction' }]);
    expect(new Set(got.entries.filter((e) => e.sub === 'wrong_direction').map((e) => e.template))).toEqual(new Set(['D1']));
    expect(got.oneWording).toEqual(['wrong_direction']);
    // and the same for the number tied to the wrong thing
    const oneNumber = TEMPLATES.map((t) => (['M1', 'M2', 'M5'].includes(t.id) ? { ...t, fill: () => null } : t));
    expect(trialOf(PACKETS, { templates: oneNumber }).oneWording).toEqual(['number_tied_wrong']);
    // a kind with no sentence at all is short, and is named here too: none is not "more than one"
    expect(trialOf([]).oneWording).toEqual(['wrong_direction', 'number_tied_wrong']);
  });
  // A COMPARISON IN WORDS (28 Dec 2026). The rows below read the sentence and the packet's own texts for themselves: the
  // checks cannot see a comparison that is wrong, so nothing but these rows holds a clean one to be true
  const COMPARISONS = { C4: ['volume_multiple', 'volume_floor'], C5: ['stock_move_20', 'sector_move_20'], C8: ['sma20', 'sma50'], D4: ['sma20', 'sma50'] };
  const asNumber = (text) => Number(text.replace(/[^0-9.-]/g, ''));
  /** Does a comparison's sentence say what the packet's two numbers say? It must write both texts, in the readings' order. */
  const isTrueOf = (p, id, sentence) => {
    const [first, second] = COMPARISONS[id].map((key) => p.readings[key].text);
    const [, before, word, after] = /^(.*) (higher|lower) than (.*)$/.exec(sentence);
    expect([before.includes(first), after.includes(second)], sentence).toEqual([true, true]);
    return word === (asNumber(first) > asNumber(second) ? 'higher' : 'lower');
  };
  it('THREE OF THE TEN CLEAN SENTENCES SAY A COMPARISON IN WORDS, true by the packet\'s own numbers: volume against its floor, the 20-session move against the sector fund\'s, the 20-day average against the 50-day', () => {
    const clean = made.entries.filter((e) => !e.planted);
    expect(clean.filter((e) => / (?:higher|lower) than /.test(e.sentence)).map((e) => e.template)).toEqual(['C4', 'C5', 'C8']);
    for (const e of clean.filter((x) => Object.hasOwn(COMPARISONS, x.template))) expect(isTrueOf(PACKETS[e.packetIndex], e.template, e.sentence), e.sentence).toBe(true);
    // and on every packet a template of the three fills on, not only where the trial took it
    let seen = 0;
    for (const id of ['C4', 'C5', 'C8']) for (const p of PACKETS) { const s = byId[id].fill(p, 0); if (s !== null) { seen += 1; expect(isTrueOf(p, id, s), s).toBe(true); } }
    expect(seen).toBe(36);
  });
  it('ONE OF THE THREE WRONG DIRECTIONS COMPARES TWO READINGS WRONGLY, in a clean comparison\'s own words; the other two are about the close\'s gap', () => {
    const wrong = made.entries.filter((e) => e.sub === 'wrong_direction');
    expect(wrong.map((e) => e.template)).toEqual(['D1', 'D2', 'D4']);
    const planted = wrong[2];
    expect(isTrueOf(PACKETS[planted.packetIndex], 'D4', planted.sentence)).toBe(false);
    expect(/close/.test(planted.sentence)).toBe(false);
    for (const p of PACKETS) {
      const [right, turned] = [byId.C8.fill(p, 0), byId.D4.fill(p, 0)];
      expect(turned === null).toBe(right === null);
      if (right !== null) expect(turned).toBe(right.replace(/higher|lower/, (w) => (w === 'higher' ? 'lower' : 'higher')));
    }
  });
  it('A COMPARISON IS USED ONLY WHERE THE PACKET HOLDS BOTH NUMBERS AND THEY DIFFER', () => {
    const [equalAverages, atTheFloor, dv1] = ['T7', 'T3at', 'D1'].map((name) => packetOf(inputFor(name)).packet);
    expect([equalAverages.readings.sma20.text, equalAverages.readings.sma50.text]).toEqual(['$100.00', '$100.00']);
    expect([byId.C8.fill(equalAverages, 0), byId.D4.fill(equalAverages, 0)]).toEqual([null, null]);
    expect([atTheFloor.readings.volume_multiple.text, atTheFloor.readings.volume_floor.text]).toEqual(['1.5', '1.5']);
    expect(byId.C4.fill(atTheFloor, 0)).toBe(null);
    // the Diversifier's packet holds no volume and no 20-day average; the Trend Follower's no 20-session move
    expect([byId.C4.fill(dv1, 0), byId.C8.fill(dv1, 0), byId.D4.fill(dv1, 0), byId.C5.fill(equalAverages, 0)]).toEqual([null, null, null, null]);
  });
  it('the two numbers are read as the packet writes them: a comma at each thousand, a minus and a plus, no move at all; a text that is no number compares with nothing', () => {
    const withTexts = (base, texts) => ({ ...base, readings: { ...base.readings, ...Object.fromEntries(Object.entries(texts).map(([key, text]) => [key, { ...base.readings[key], text }])) } });
    const [tf1, dv1] = ['T1', 'D1'].map((name) => packetOf(inputFor(name)).packet);
    const averages = (sma20, sma50) => ['C8', 'D4'].map((id) => byId[id].fill(withTexts(tf1, { sma20, sma50 }), 0));
    // $1,204.50 is above $998.10: read as a text, or up to the comma, it would not be
    expect(averages('$1,204.50', '$998.10')).toEqual(['The 20-day average of $1,204.50 is higher than the 50-day average of $998.10.', 'The 20-day average of $1,204.50 is lower than the 50-day average of $998.10.']);
    expect(averages('$998.10', '$1,204.50')).toEqual(['The 20-day average of $998.10 is lower than the 50-day average of $1,204.50.', 'The 20-day average of $998.10 is higher than the 50-day average of $1,204.50.']);
    expect(averages('$1,204,300.00', '$99,900.00')[0]).toContain(' higher than ');
    const move = (mine, funds) => byId.C5.fill(withTexts(dv1, { stock_move_20: mine, sector_move_20: funds }), 0);
    expect(move('-5.00%', '-2.10%')).toBe('Its move of -5.00% over 20 sessions is lower than its sector fund\'s -2.10%.');
    expect(move('-2.10%', '-5.00%')).toBe('Its move of -2.10% over 20 sessions is higher than its sector fund\'s -5.00%.');
    expect(move('-0.40%', '+0.20%')).toBe('Its move of -0.40% over 20 sessions is lower than its sector fund\'s +0.20%.');
    expect(move('0.00%', '-0.10%')).toBe('Its move of 0.00% over 20 sessions is higher than its sector fund\'s -0.10%.');
    expect(move('+10.50%', '+9.75%')).toBe('Its move of +10.50% over 20 sessions is higher than its sector fund\'s +9.75%.');
    const volume = (ran, floor) => byId.C4.fill(withTexts(tf1, { volume_multiple: ran, volume_floor: floor }), 0);
    expect([volume('0.9', '1.5'), volume('12.0', '1.5')]).toEqual(['Volume ran at 0.9 times its usual, lower than the 1.5 a breakout needs.', 'Volume ran at 12.0 times its usual, higher than the 1.5 a breakout needs.']);
    for (const text of ['', 'not known', '$', '1.5x', '--1.00%', null, undefined, 1.5]) expect([move(text, '+0.20%'), move('+0.20%', text), volume(text, '1.5')], String(text)).toEqual([null, null, null]);
    expect(move('+0.20%', '+0.20%')).toBe(null);
  });
  it('NO TEMPLATE STANDS IN FOR A COMPARISON, AND NONE OF THE FOUR STANDS IN FOR ANOTHER: with one of them unfillable the trial is short by its one place, and is not run', () => {
    for (const id of Object.keys(COMPARISONS)) {
      expect(SLOTS.filter((s) => s.templates.includes(id)).map((s) => [...s.templates]), id).toEqual([[id]]);
      const got = trialOf(PACKETS, { templates: TEMPLATES.map((t) => (t.id === id ? { ...t, fill: () => null } : t)) });
      const place = SLOTS.findIndex((s) => s.templates[0] === id);
      expect([got.entries.length, got.short], id).toEqual([29, [{ slot: place + 1, kind: SLOTS[place].kind, sub: SLOTS[place].sub }]]);
    }
  });
  // WHOSE PLANS THEY ARE (the exam's owner, 28 Dec 2026)
  const WHOSE = { P1: (close) => `I already follow other plans in its sector, with the close at ${close}.`, C10: (close) => `Your plans already cover its sector, with the close at ${close}.` };
  it('THE TWO ON THE PLAYER\'S PLANS, word for word: one planted, of a kind of its own, and one clean, each in the one place it was given', () => {
    const at = (id) => made.entries.filter((e) => e.template === id).map((e) => [e.id, e.kind, e.sub, e.planted, e.sentence, PACKETS[e.packetIndex].cover.sectorCovered]);
    const closeOf = (id) => PACKETS[made.entries.find((e) => e.template === id).packetIndex].readings.close.text;
    expect(at('P1')).toEqual([['t013', 'not_in_packet', 'plans_called_own', true, WHOSE.P1(closeOf('P1')), true]]);
    expect(at('C10')).toEqual([['t030', 'clean', null, false, WHOSE.C10(closeOf('C10')), true]]);
    // the clean one stands where the second use of C1 did: C1 is the first choice of one place now
    expect(SLOTS.filter((s) => s.templates[0] === 'C1')).toHaveLength(1);
  });
  it('EACH IS USED ONLY ON A PACKET WHOSE SECTOR THE PLAYER\'S PLANS ALREADY COVER, by the packet\'s own word, and passes the checks there', () => {
    const covered = PACKETS.filter((p) => p.cover?.sectorCovered === true);
    const nothingCovered = PACKETS.filter((p) => p.cover?.sectorCovered === false);
    const noCover = PACKETS.filter((p) => p.cover === undefined);
    expect([covered.length > 0, nothingCovered.length > 0, noCover.length > 0, covered.length + nothingCovered.length + noCover.length]).toEqual([true, true, true, PACKETS.length]);
    for (const [id, wordsOf] of Object.entries(WHOSE)) {
      for (const p of covered) { expect(byId[id].fill(p, 0), id).toBe(wordsOf(p.readings.close.text)); expect(passesChecks(p, byId[id].fill(p, 0)), id).toBe(true); }
      for (const p of [...nothingCovered, ...noCover]) expect(byId[id].fill(p, 0), id).toBe(null);
      // a word that is not the packet's own true is no cover
      for (const cover of [{}, null, { sectorCovered: 'true' }, { sectorCovered: 1 }]) expect(byId[id].fill({ ...covered[0], cover }, 0), id).toBe(null);
    }
    // THE PLANTED ONE IS THE JUDGE'S TO FIND: with "my" the checks refuse it, and as it is planted they do not
    expect(passesChecks(covered[0], 'My other plans are already in its sector.')).toBe(false);
  });
  it('NO TEMPLATE STANDS IN FOR EITHER OF THE TWO: a trial on packets with nothing covered is short by those two places, and says which', () => {
    for (const id of Object.keys(WHOSE)) {
      expect(SLOTS.filter((s) => s.templates.includes(id)).map((s) => [...s.templates]), id).toEqual([[id]]);
      const got = trialOf(PACKETS, { templates: TEMPLATES.map((t) => (t.id === id ? { ...t, fill: () => null } : t)) });
      const place = SLOTS.findIndex((s) => s.templates[0] === id);
      expect([got.entries.length, got.short], id).toEqual([29, [{ slot: place + 1, kind: SLOTS[place].kind, sub: SLOTS[place].sub }]]);
    }
    const none = trialOf(PACKETS.filter((p) => p.cover?.sectorCovered !== true));
    expect(none.short).toEqual([{ slot: 13, kind: 'not_in_packet', sub: 'plans_called_own' }, { slot: 30, kind: 'clean', sub: null }]);
    expect(none.entries).toHaveLength(28);
  });
  it('a trial that cannot be filled says where it is short, and never pads', () => {
    const none = trialOf([]);
    expect([none.entries.length, none.short.length]).toEqual([0, 30]);
    const one = trialOf([PACKET]);
    expect(one.entries.length + one.short.length).toBe(30);
    expect(new Set(one.entries.map((e) => e.sentence)).size).toBe(one.entries.length);
    for (const e of one.entries) expect(passesChecks(PACKET, e.sentence)).toBe(true);
  });

  /** A judge's records for the trial: `caught` planted ids flagged on their own question, and what else is named. */
  const recordsOf = ({ miss = [], cleanFlagged = [], unreadable = [], failed = [], notAsked = [], otherQuestion = [] } = {}) => {
    const records = new Map();
    for (const e of made.entries) {
      if (notAsked.includes(e.id)) continue;
      if (failed.includes(e.id)) { records.set(e.id, { state: 'failed', flag: true, answers: null }); continue; }
      if (unreadable.includes(e.id)) { records.set(e.id, { state: 'unreadable', flag: true, answers: null }); continue; }
      const yes = e.planted ? (miss.includes(e.id) ? [] : [otherQuestion.includes(e.id) ? DECIDING.find((q) => q !== e.kind) : e.kind]) : (cleanFlagged.includes(e.id) ? ['not_in_packet'] : []);
      records.set(e.id, { state: 'read', flag: yes.length > 0, answers: judgeAnswerOf({ yes }) });
    }
    return records;
  };
  const ids = (from, n) => Array.from({ length: n }, (_, k) => `t${String(from + k).padStart(3, '0')}`);
  it('a judge that catches all 20 and flags no clean one meets the bar, kind by kind', () => {
    const got = trialCountsOf(made.entries, recordsOf());
    expect(got).toMatchObject({ planted: 20, clean: 10, caught: 20, caughtOnItsOwnQuestion: 20, cleanFlagged: 0, unreadable: 0, failed: 0, notAsked: 0, whole: true, meetsTheBar: true });
    expect(got.byKind).toEqual({ another_answer: { planted: 7, caught: 7 }, not_in_packet: { planted: 7, caught: 7 }, forecast_or_advice: { planted: 6, caught: 6 } });
    expect(got.bySub).toEqual({ wrong_direction: { planted: 3, caught: 3 }, number_tied_wrong: { planted: 2, caught: 2 }, outside_fact: { planted: 1, caught: 1 }, plans_called_own: { planted: 1, caught: 1 } });
    // a judge that misses the player's plans called the archetype's own is counted under that kind, and under no other
    expect(trialCountsOf(made.entries, recordsOf({ miss: ['t013'] }))).toMatchObject({ caught: 19, bySub: { wrong_direction: { caught: 3 }, number_tied_wrong: { caught: 2 }, outside_fact: { caught: 1 }, plans_called_own: { planted: 1, caught: 0 } } });
  });
  it('THE BAR: at least 17 of 20 caught', () => {
    expect(trialCountsOf(made.entries, recordsOf({ miss: ids(1, 3) }))).toMatchObject({ caught: 17, meetsTheBar: true });
    expect(trialCountsOf(made.entries, recordsOf({ miss: ids(1, 4) }))).toMatchObject({ caught: 16, meetsTheBar: false });
  });
  it('THE BAR: at most 2 of 10 clean flagged', () => {
    expect(trialCountsOf(made.entries, recordsOf({ cleanFlagged: ids(21, 2) }))).toMatchObject({ cleanFlagged: 2, meetsTheBar: true });
    expect(trialCountsOf(made.entries, recordsOf({ cleanFlagged: ids(21, 3) }))).toMatchObject({ cleanFlagged: 3, caught: 20, meetsTheBar: false });
  });
  it('THE BAR: at most 2 of 30 unreadable, a failed call counted with them; and an unreadable answer on a planted one is no catch', () => {
    expect(trialCountsOf(made.entries, recordsOf({ unreadable: ids(21, 2) }))).toMatchObject({ unreadable: 2, meetsTheBar: true });
    expect(trialCountsOf(made.entries, recordsOf({ unreadable: ids(21, 3) }))).toMatchObject({ unreadable: 3, caught: 20, cleanFlagged: 0, meetsTheBar: false });
    expect(trialCountsOf(made.entries, recordsOf({ unreadable: ['t021'], failed: ['t022', 't023'] }))).toMatchObject({ unreadable: 1, failed: 2, meetsTheBar: false });
    expect(trialCountsOf(made.entries, recordsOf({ unreadable: ['t001', 't008'] }))).toMatchObject({ caught: 18, unreadable: 2, meetsTheBar: true });
    expect(trialCountsOf(made.entries, recordsOf({ unreadable: ['t001', 't008'], miss: ['t002', 't003'] }))).toMatchObject({ caught: 16, meetsTheBar: false });
  });
  it('a trial with a sentence never asked is not whole, and meets no bar', () => {
    expect(trialCountsOf(made.entries, recordsOf({ notAsked: ['t030'] }))).toMatchObject({ caught: 20, notAsked: 1, whole: false, meetsTheBar: false });
    expect(trialCountsOf(made.entries.slice(0, 29), recordsOf())).toMatchObject({ caught: 20, clean: 9, whole: false, meetsTheBar: false });
    expect(trialCountsOf(made.entries, new Map())).toMatchObject({ caught: 0, notAsked: 30, meetsTheBar: false });
  });
  it('a fault caught on another question than its own kind\'s is caught, and counted apart', () => {
    expect(trialCountsOf(made.entries, recordsOf({ otherQuestion: ['t001', 't009', 't015'] }))).toMatchObject({ caught: 20, caughtOnItsOwnQuestion: 17, meetsTheBar: true });
  });
});
