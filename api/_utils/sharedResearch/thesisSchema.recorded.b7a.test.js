// api/_utils/sharedResearch/thesisSchema.recorded.b7a.test.js
//
// Shared Research B7a (Amendment C) — THE TWO NEW SCHEMAS ON REAL ANSWERS. The build prompt allowed one live call for
// each new structured-output schema and no other: test/fixtures/sharedResearch/b7a.find_against.recorded.json (the step
// model, BUILD_SCHEMAS.find_against) and b7a.question.recorded.json (the frame model, QUESTION_SCHEMA), recorded once by
// scripts/sharedResearch/probeB7a.mjs against __fixtures__/probeB7a.js; b7a.probes.ledger.json lists both calls. Nothing
// here calls a model.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
import { describe, it, expect } from 'vitest';
import { validateBuildTurn, BUILD_SCHEMAS } from './thesisSchema.js';
import { applyProposals, cardContextOf, thesisViewOf } from './thesis.js';
import { companiesOf } from './companies.js';
import { landedOf } from './questions.js';
import { proposedQuestionOf } from './investigationQuestion.js';
import { costUsd, MODELS } from './modelTurn.js';
import { BASELINE } from './method.js';
import { findAgainstProbe, PROBE_B7A_READ_AT, PROBE_B7A_NOW, PROBE_B7A_EXCHANGE_ID, PROBE_B7A_NAMES, PROBE_B7A_OBSERVATION } from './__fixtures__/probeB7a.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const FIXTURES = resolve(HERE, '../../../test/fixtures/sharedResearch');
const read = (name) => JSON.parse(readFileSync(resolve(FIXTURES, name), 'utf8'));
const AGAINST = read('b7a.find_against.recorded.json');
const QUESTION = read('b7a.question.recorded.json');
const LEDGER = read('b7a.probes.ledger.json');

describe('both new schemas compiled live, once each', () => {
  it('the ledger: exactly the two calls, one per schema, within $0.10, each the recording\'s', () => {
    expect(LEDGER.calls.map((c) => c.key)).toEqual(['find_against', 'question']);
    expect(LEDGER.calls.reduce((s, c) => s + c.costUsd, 0)).toBeLessThanOrEqual(0.1);
    expect(LEDGER.calls[0]).toMatchObject({ ok: true, attempts: 1, usage: AGAINST.usage, costUsd: AGAINST.costUsd });
    expect(LEDGER.calls[1]).toMatchObject({ ok: true, attempts: 1, usage: QUESTION.usage, costUsd: QUESTION.costUsd });
  });
  it('find_against answered in full on the current step model, in its own schema', () => {
    expect(AGAINST).toMatchObject({ key: 'find_against', schemaKey: 'find_against', model: MODELS.step, ok: true, stopReason: 'end_turn', apiError: null });
    expect(Object.keys(AGAINST.output).sort()).toEqual(Object.keys(BUILD_SCHEMAS.find_against.properties).sort());
    expect(AGAINST.costUsd).toBe(costUsd(MODELS.step, AGAINST.usage));
  });
  it('the question answered in full on the current frame model', () => {
    expect(QUESTION).toMatchObject({ key: 'question', model: MODELS.frame, ok: true, stopReason: 'end_turn', apiError: null });
    expect(Object.keys(QUESTION.output)).toEqual(['question']);
    expect(QUESTION.costUsd).toBe(costUsd(MODELS.frame, QUESTION.usage));
  });
  it('no recording holds the key or a header', () => {
    for (const r of [AGAINST, QUESTION, LEDGER]) {
      const text = JSON.stringify(r);
      expect(text).not.toMatch(/sk-ant|x-api-key|authorization/i);
    }
  });
});

describe('the recorded find_against answer, validated and landed as the route would', () => {
  const p = findAgainstProbe();
  let n = 0;
  const v = validateBuildTurn(AGAINST.output, {
    record: p.record, items: p.items, readAt: PROBE_B7A_READ_AT, partnerExchangeId: PROBE_B7A_EXCHANGE_ID, partnerAt: PROBE_B7A_NOW, nowIso: PROBE_B7A_NOW,
    mintFindingId: () => `f_7d000000-0000-4000-8000-${String(++n).padStart(12, '0')}`, names: PROBE_B7A_NAMES, partnerName: 'Atlas', method: BASELINE,
    card: p.card, goal: p.goal, part: p.part, shape: p.shape,
  });
  it('passes B1\'s rules; its point against is sourced and lands on the why; nothing else on the why moves', () => {
    expect(v.ok).toBe(true);
    expect(v.proposals.against?.findingIds.length).toBeGreaterThan(0);
    const after = { ...p.record, findings: [...p.record.findings, ...v.findings] };
    const card = applyProposals(p.card, v.proposals, cardContextOf({ record: after, supported: companiesOf(after).supported }));
    expect(card.why).toEqual({ ...p.card.why, against: { text: v.proposals.against.text, findingIds: v.proposals.against.findingIds } });
    expect(landedOf(p.card, card, cardContextOf({ record: after })).map((l) => l.code)).toEqual(expect.arrayContaining(['point_against', 'wrong_if_options']));
    const session = { ...p.session, exchanges: [] };
    const view = thesisViewOf(card, cardContextOf({ record: after, supported: companiesOf(after).supported, session, frame: true }));
    expect(view.questions.find((q) => q.id === 'breaks')).toMatchObject({ state: 'partly', missing: [{ code: 'wrong_if' }] });
    expect(view.choices.research.map((g) => g.goal)).not.toContain('find_against');
  });
  it('the reply stands (a point against landed)', () => {
    expect(v.notes).not.toContain('reply_replaced:no_against');
    expect(v.reply.length).toBeGreaterThan(0);
  });
});

describe('the recorded question proposal, checked as the route would', () => {
  it('is kept', () => {
    expect(proposedQuestionOf(QUESTION.output, { observation: PROBE_B7A_OBSERVATION, partnerName: 'Atlas' })).toEqual({ ok: true, text: QUESTION.output.question.trim() });
  });
});
