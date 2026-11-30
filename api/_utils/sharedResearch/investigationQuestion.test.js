// api/_utils/sharedResearch/investigationQuestion.test.js
//
// Shared Research B7a (Amendment C N-11; K-6, K-9) — THE INVESTIGATION'S QUESTION AND THE CLAIM CHECK'S WORDS, pure:
// each rule a proposal is dropped by, the player's edit and its bounds, the proposal's prompt (no forbidden pattern or
// signal; the user turn is renderFrameUser's, masked), the working-question line in the builder's user turn only when a
// session has a question, and the claim check's goal line by entry kind.

import { describe, it, expect } from 'vitest';
import {
  proposedQuestionOf, playerQuestionOf, QUESTION_SCHEMA, PROPOSED_QUESTION_MIN, PROPOSED_QUESTION_MAX, QUESTION_MODEL_MS,
} from './investigationQuestion.js';
import { buildQuestionSystemPrompt, renderFrameUser, renderBuildUser } from './stepPrompt.js';
import { forbiddenIn } from './stepSchema.js';
import { emptyCard } from './thesis.js';
import { FORBIDDEN_SIGNALS } from '../__fixtures__/promptHonestyRegistry.js';
import { INVESTIGATION_QUESTION_MAX } from '../../../src/constants/sharedResearch.js';

const WORDS = 'I think Corning glass matters for AI data centers';
const keep = (question, observation = WORDS) => proposedQuestionOf({ question }, { observation, partnerName: 'Atlas' });

describe('a proposal is kept only when it passes every check (N-11)', () => {
  it('a plain question is kept, trimmed', () => {
    expect(keep('  How does Corning glass reach the inside of AI data centers?  ')).toEqual({ ok: true, text: 'How does Corning glass reach the inside of AI data centers?' });
  });
  it.each([
    ['empty', '', 'empty'],
    ['shorter than 20 characters', 'Is glass key?', 'length'],
    ['longer than 140 characters', `Which companies earn from the glass ${'and the fiber '.repeat(10)}inside AI data centers?`, 'length'],
    ['two sentences', 'Glass matters. Who sells the glass inside AI data centers?', 'not_one_sentence'],
    ['no question mark', 'Which companies sell the glass inside AI data centers', 'not_a_question'],
    ['a forbidden pattern', 'Is Corning a strong buy as AI data centers keep spending?', 'forbidden'],
    ['the partner\'s own name as the subject of a promise', 'Will Atlas buy glass makers as AI data centers grow?', 'forbidden'],
    ['a stray ticker', 'Does QZXW sell the glass inside AI data centers?', 'stray_ticker'],
    ['a number the player did not write', 'Will Corning sell 40 tons of glass to AI data centers?', 'unsupported_number'],
    ['the player\'s words repeated', 'I think Corning glass matters for AI data centers?', 'player_words'],
    ['advice asked as a question (review H11)', 'Should I buy Corning shares before AI glass demand peaks?', 'forbidden'],
    ["praise, the builder's own wording (review H11)", 'Is Corning the clear winner as AI data centers buy more glass?', 'builder_wording'],
    ['a share-price move asked as a question (review H11)', 'Will its stock rise as AI data centers buy more glass?', 'names_a_price'],
    ['a price named (review H11)', "Will Corning's share price follow AI data centers?", 'names_a_price'],
  ])('%s → dropped (%s)', (_, question, rule) => {
    expect(keep(question)).toEqual({ ok: false, rule });
  });
  it('one sentence of a longer observation handed back is the player\'s words too (review H11)', () => {
    const words = 'Corning makes the glass. Does Corning glass matter for AI data centers';
    expect(keep('Does Corning glass matter for AI data centers?', words)).toEqual({ ok: false, rule: 'player_words' });
    expect(keep('Which companies earn from the glass in AI data centers?', words).ok).toBe(true);
  });
  it('a number the player wrote may stay', () => {
    expect(keep('Do the 3 glass makers earn from AI data centers?', 'The 3 glass makers will win from AI')).toEqual({ ok: true, text: 'Do the 3 glass makers earn from AI data centers?' });
  });
  it('a malformed answer is dropped, never thrown on', () => {
    expect(proposedQuestionOf(null, { observation: WORDS })).toEqual({ ok: false, rule: 'empty' });
    expect(proposedQuestionOf({ question: 42 }, { observation: WORDS })).toEqual({ ok: false, rule: 'empty' });
  });
  it('the bounds: 20 to 140 characters; the schema closed; the call\'s deadline 8 seconds', () => {
    expect([PROPOSED_QUESTION_MIN, PROPOSED_QUESTION_MAX, INVESTIGATION_QUESTION_MAX, QUESTION_MODEL_MS]).toEqual([20, 140, 140, 8000]);
    expect(QUESTION_SCHEMA).toMatchObject({ type: 'object', additionalProperties: false, required: ['question'] });
    expect(Object.keys(QUESTION_SCHEMA.properties)).toEqual(['question']);
  });
});

describe('the player\'s edit (N-11: cleanPlayerText, 1 to 140 characters)', () => {
  it.each([
    ['plain', 'Which glass makers earn from AI?', 'Which glass makers earn from AI?'],
    ['trimmed, <>{} stripped', '  Who <b>earns</b> {here}?  ', 'Who bearns/b here?'],
    ['140 characters', 'x'.repeat(140), 'x'.repeat(140)],
    ['141 characters', 'x'.repeat(141), null],
    ['empty', '   ', null],
    ['not a string', 7, null],
  ])('%s', (_, raw, want) => {
    expect(playerQuestionOf(raw)).toBe(want);
  });
});

describe('the proposal\'s prompt', () => {
  const system = buildQuestionSystemPrompt({ partnerName: 'Atlas' });
  it('no forbidden pattern and no forbidden signal in its own text', () => {
    expect(forbiddenIn(system)).toEqual([]);
    expect(FORBIDDEN_SIGNALS.length).toBeGreaterThan(0);
    for (const [name, re] of FORBIDDEN_SIGNALS) expect(re.test(system), name).toBe(false);
  });
  it('asks for one plain question, never a price, a forecast or a recommendation', () => {
    expect(system).toContain('Turn it into one plain question a thesis could answer');
    expect(system).toContain('Never a price, a forecast or a recommendation');
    expect(system).toContain('at most 140 characters, ending with a question mark');
  });
  it('the user turn is the player\'s words, masked as renderFrameUser masks them', () => {
    expect(renderFrameUser({ observation: 'QZXW sells the glass' })).toBe("The player's observation (their words, not a fact):\n(symbol not in the app's records) sells the glass");
  });
});

describe('the working question in the builder\'s user turn (K-9)', () => {
  const render = (workingQuestion, over = {}) => renderBuildUser({
    question: `Build a thesis on: ${WORDS}`, entryKind: 'observation', goal: 'map_segments', card: emptyCard(), supported: [], stepsLeft: 9,
    findings: [], items: [], retrieval: 'none', ...(workingQuestion === undefined ? {} : { workingQuestion }), ...over,
  });
  it('none stored: today\'s prompt, byte for byte', () => {
    expect(render(null)).toBe(render(undefined));
    expect(render(null)).not.toContain('Working question');
  });
  it('one line after the fixed question, in its writer\'s wording, never a fact — masked', () => {
    const lines = render({ text: 'Which glass makers, QZXW too, earn from AI?', by: 'player_wrote', at: 'x' }).split('\n');
    expect(lines[0]).toBe(`Question (fixed; never change it): Build a thesis on: ${WORDS}`);
    expect(lines[1]).toBe("Working question (in the player's wording; a question to answer, not a fact): Which glass makers, (symbol not in the app's records) too, earn from AI?");
    expect(lines[2]).toBe("Started from: the player's own words (their observation, not a fact)");
    expect(render({ text: 'Who sells the glass?', by: 'partner_proposed', at: 'x' }).split('\n')[1]).toBe('Working question (in your proposed wording; a question to answer, not a fact): Who sells the glass?');
    expect(render(null).split('\n').length + 1).toBe(lines.length);
  });
});

describe('the claim check\'s goal line (K-6)', () => {
  const line = (entryKind, card = emptyCard()) => renderBuildUser({
    question: 'q', entryKind, goal: 'verify_source', card, supported: [], stepsLeft: 9, findings: [], items: [], retrieval: 'none',
  }).split('\n').find((l) => l.startsWith('This step:'));
  const STORY = "This step: check the starting point against its primary source: find the filing, release or report it rests on, and that source's own date. Suggest a theme for the thesis in a short phrase (themeSuggestion).";
  it('a story and a drop: today\'s line, byte for byte', () => {
    expect(line('item')).toBe(STORY);
    expect(line('signaldrop')).toBe(STORY);
  });
  it('own words: check what the player wrote against an original source, its own date, and say so plainly when there is none', () => {
    expect(line('observation')).toBe("This step: check what the player wrote against an original source: find the company filing, release or report that states it, and that source's own date. When no such source turns up, say so plainly. Suggest a theme for the thesis in a short phrase (themeSuggestion).");
  });
  it('own words with a theme or a suggestion: no theme asked for', () => {
    const themed = emptyCard();
    themed.theme = { state: 'set', value: 'AI', by: 'player_wrote', suggestion: null };
    const suggested = emptyCard();
    suggested.theme = { ...suggested.theme, suggestion: 'AI chips' };
    for (const c of [themed, suggested]) expect(line('observation', c)).not.toContain('themeSuggestion');
  });
});
