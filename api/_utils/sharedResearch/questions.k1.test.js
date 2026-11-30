// api/_utils/sharedResearch/questions.k1.test.js
//
// Shared Research B7b K-1 — the founder's ruling on B7a's Q-11: the wrong-if's price-line choice (`set wrongIf` with
// `input: 'priceLines'`) never makes a question movable. Price lines answer no question, so `nextQuestion` never
// suggests `breaks` for them. With the switch off nothing changes (thesisViewOf carries no frame keys; the switch-off
// golden, api/forge/shared-research.questionsOff.golden.test.js, passes unedited).

import { describe, it, expect } from 'vitest';
import { emptyCard, cardContextOf, thesisViewOf } from './thesis.js';
import { questionsOf, frameOf } from './questions.js';

const F = (findingId, kind, symbol, status) => ({
  findingId, kind, symbol, status, fact: `${findingId} fact`, source: { recordKind: 'retrieval', recordId: `https://x.example/${findingId}`, label: 'x.example · t', url: `https://x.example/${findingId}` },
  at: '2026-11-10T00:00:00.000Z', asOf: null, statusReason: null, supersedes: null,
});
const FINDINGS = [F('rN', 'relationship', 'NVDA', 'verified'), F('eN', 'earnings_fact', 'NVDA', 'verified'), F('c1', 'coverage', null, 'verified')];
const SUPPORTED = [{ symbol: 'NVDA', relationshipFindingId: 'rN' }];

/**
 * The one card where the letter mattered (B7a §14, B1): the names and the wrong-if set, the why unset (so `find_against`
 * is not offered), the time frame set, and every step spent — the price-line choice is the only offer `breaks` maps to.
 */
function priceLinesOnlyCard() {
  const c = emptyCard();
  c.names = { state: 'set', value: ['NVDA'], by: 'player_chose', blocked: null };
  c.wrongIf = { ...c.wrongIf, state: 'set', by: 'player_wrote', text: 'big buyers cut spending for two quarters', findingIds: [] };
  c.timeFrame = { state: 'set', by: 'player_chose', value: 'positional', suggestion: null };
  return c;
}
const ctxOf = (frame) => cardContextOf({
  record: { researchWorkId: 'sr_k1', state: 'open', findings: FINDINGS }, supported: SUPPORTED,
  session: { status: 'open', stepsUsed: 10, stepBudget: 10, entry: { kind: 'observation' }, exchanges: [] }, frame,
});

describe('B7b K-1: the price-line choice never makes a question movable (the founder\'s ruling on Q-11)', () => {
  it('on the card where it was the only offer for `breaks`, nextQuestion is null; every other free wrong-if choice still counts', () => {
    const view = thesisViewOf(priceLinesOnlyCard(), ctxOf(true));
    // the card is what the row needs: the price-line choice offered, nothing on offer for research, breaks not answered
    expect(view.choices.research).toEqual([]);
    expect(view.choices.free).toContainEqual({ op: 'set', part: 'wrongIf', input: 'priceLines', options: ['NVDA'] });
    expect(view.questions.find((q) => q.id === 'breaks')).toMatchObject({ state: 'partly', missing: [{ code: 'point_against' }] });
    expect(view.nextQuestion).toBeNull();
    // the rule itself, on frameOf: the price-line choice alone moves nothing; a wrong-if option still moves `breaks`
    const qs = questionsOf(priceLinesOnlyCard(), ctxOf(true));
    expect(frameOf(qs, { research: [], free: [{ op: 'set', part: 'wrongIf', input: 'priceLines', options: ['NVDA'] }] }).nextQuestion).toBeNull();
    expect(frameOf(qs, { research: [], free: [{ op: 'set', part: 'wrongIf', value: { option: 0 } }] }).nextQuestion).toBe('breaks');
    expect(frameOf(qs, { research: [], free: [{ op: 'set', part: 'wrongIf', input: 'text', max: 200 }] }).nextQuestion).toBe('breaks');
  });
  it('with the switch off the view carries no frame keys, as before', () => {
    const view = thesisViewOf(priceLinesOnlyCard(), ctxOf(false));
    expect(view).not.toHaveProperty('questions');
    expect(view).not.toHaveProperty('nextQuestion');
  });
});
