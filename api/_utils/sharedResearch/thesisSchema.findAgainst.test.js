// api/_utils/sharedResearch/thesisSchema.findAgainst.test.js
//
// Shared Research B7a (Amendment C K-7; N-7 to N-9) — THE POINT AGAINST'S OWN STEP: its schema (reply, findings,
// against, wrongIfOptions, pick — no companies), what it accepts, the validator's rules on it (rule 2: a current finding;
// rule 3: the line's wording and numbers; rule 4 on its wrong-if options), the drop when the why is unset or already has
// one, the plain server line when no sourced point against turned up, a `direction` step asked in its shape, its goal
// line and search focus, and the system prompt unchanged.

import { describe, it, expect } from 'vitest';
import {
  validateBuildTurn, BUILD_SCHEMAS, BUILD_SHAPES, buildSchemaOf, schemaKeyOf, turnShapeOf, acceptsOf, NO_AGAINST_LINE, builderFallbackReplyOf,
  NO_AGAINST_REST, noAgainstLineOf,
} from './thesisSchema.js';
import { STEP_SCHEMA } from './stepSchema.js';
import { emptyCard, applyProposals, cardContextOf, offeredGoalsOf } from './thesis.js';
import { companiesOf } from './companies.js';
import { renderBuildUser, buildBuildSystemPrompt, THESIS_BUILDER_RULES } from './stepPrompt.js';

const id = (n) => `f_00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const NOW = '2026-11-29T15:00:05.000Z';
const READ = '2026-11-29T15:00:01.000Z';
const src = (n) => ({ recordKind: 'retrieval', recordId: `https://n.example/${n}`, label: 'n.example · t', url: `https://n.example/${n}` });
const F = (n, kind, symbol, status, fact) => ({ findingId: id(n), kind, symbol, status, fact, source: src(n), at: '2026-11-01T00:00:00.000Z', asOf: null, statusReason: status === 'verified' ? null : 'inference', supersedes: null });
const RECORD = {
  researchWorkId: 'sr_s1', state: 'open', question: 'Build a thesis on: AI',
  findings: [
    F(1, 'relationship', 'NVDA', 'verified', 'Supplier · Nvidia sells accelerators to data centers.'),
    F(2, 'earnings_fact', 'NVDA', 'verified', 'Nvidia said data-center revenue was 78% of sales.'),
    F(3, 'inference', 'NVDA', 'unverified', 'Nvidia probably keeps its lead.'),
    F(4, 'coverage', null, 'verified', 'Four of six large buyers design their own chips.'),
  ],
};
const ITEMS = [{ index: 0, url: 'https://news.example.com/amd', title: 'AMD wins a cloud order', host: 'news.example.com', publishedDate: '2026-11-10T00:00:00.000Z', highlights: ['AMD won an accelerator order from a cloud buyer.'] }];
const NAMES = { NVDA: 'NVIDIA Corporation', AMD: 'Advanced Micro Devices, Inc.' };

/** The card find_against is offered on: names and why set, no point against, no wrong-if. */
function againstCard({ against = null, why = true, names = ['NVDA'] } = {}) {
  const c = emptyCard();
  c.theme = { state: 'set', value: 'AI', by: 'player_wrote', suggestion: null };
  c.names = { state: 'set', value: names, by: 'player_chose', blocked: null };
  if (why) c.why = { state: 'set', by: 'player_chose', shared: 'it sells the accelerators data centers buy', reasons: [{ symbol: 'NVDA', text: 'Data centers are most of its sales.', findingIds: [id(2)] }], against, proposal: null };
  return c;
}
const base = (over = {}) => ({ reply: 'Large buyers design their own chips, which cuts against the why.', findings: [], against: { text: '', refs: [] }, wrongIfOptions: [], pick: null, ...over });
function validate(output, { goal = 'find_against', card = againstCard(), record = RECORD, shape, frame = true } = {}) {
  let n = 100;
  return validateBuildTurn(output, {
    record, items: ITEMS, readAt: READ, partnerExchangeId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d', partnerAt: NOW, nowIso: NOW,
    mintFindingId: () => id(++n), names: NAMES, partnerName: 'Atlas', card, goal, part: null, ...(shape ? { shape } : {}), frame,
  });
}
const AGAINST = { text: 'Four of six large buyers design their own chips.', refs: [id(4)] };

describe('the schema (K-7)', () => {
  it('one new shape, last; its schema holds reply, findings, against, wrongIfOptions and pick — no companies', () => {
    expect(BUILD_SHAPES.at(-1)).toEqual({ goal: 'find_against', part: null });
    expect(Object.keys(BUILD_SCHEMAS).at(-1)).toBe('find_against');
    expect(schemaKeyOf({ goal: 'find_against' })).toBe('find_against');
    const s = buildSchemaOf({ goal: 'find_against', part: null });
    expect(Object.keys(s.properties)).toEqual(['reply', 'findings', 'against', 'wrongIfOptions', 'pick']);
    expect(s.required).toEqual(['reply', 'findings', 'against', 'wrongIfOptions', 'pick']);
    expect(s.properties.findings).toBe(STEP_SCHEMA.properties.findings);
    expect(s.properties.against).toMatchObject({ type: 'object', additionalProperties: false, required: ['text', 'refs'] });
    expect(s.properties.against.properties.text.description).toContain('at most 240 characters');
    expect(s.properties.against.properties.text.description).toContain('an empty string when you found none');
    expect(Object.keys(s.properties.pick.anyOf[0].properties)).toEqual(['value', 'reason']); // a research goal's pick
    expect(s.properties.wrongIfOptions).toBe(BUILD_SCHEMAS.build_why.properties.wrongIfOptions);
  });
  it('accepts the point against, wrong-if options and a pick (for the wrong-if) — and nothing else', () => {
    expect(acceptsOf('find_against')).toEqual(['against', 'wrongIfOptions', 'pick']);
    for (const g of ['verify_source', 'map_segments', 'find_names', 'build_why', 'pick', 'direction']) expect(acceptsOf(g)).not.toContain('against');
  });
  it('every earlier schema is unchanged in key and place', () => {
    expect(Object.keys(BUILD_SCHEMAS)).toEqual(['verify_source', 'map_segments', 'find_names', 'build_why', 'pick', 'strengthen:theme', 'strengthen:segment', 'strengthen:names', 'strengthen:why', 'strengthen:wrongIf', 'strengthen:timeFrame', 'direction', 'find_against']);
    expect(Object.keys(BUILD_SCHEMAS.build_why.properties)).toEqual(['reply', 'findings', 'why', 'wrongIfOptions', 'timeFramePick', 'pick']);
  });
});

describe('the validator (rules 2 to 4; N-8, N-9)', () => {
  it('a sourced point against is proposed for the card\'s names; the reply stands', () => {
    const v = validate(base({ against: AGAINST }));
    expect(v.ok).toBe(true);
    expect(v.proposals.against).toEqual({ text: AGAINST.text, findingIds: [id(4)], forNames: ['NVDA'] });
    expect(v.reply).toBe('Large buyers design their own chips, which cuts against the why.');
    expect(v.cardChanged).toBe(true);
  });
  it('one resting on a finding this turn adds (a tempId) is sourced too', () => {
    const v = validate(base({
      findings: [{ tempId: 'a1', kind: 'coverage', fact: 'AMD won an accelerator order from a cloud buyer.', symbolCandidate: 'AMD', companyName: 'AMD', support: { kind: 'retrieval', index: 0, from: [], reason: null }, at: null, supersedes: null }],
      against: { text: 'A rival won an accelerator order from a cloud buyer.', refs: ['a1'] },
    }));
    expect(v.proposals.against.findingIds).toEqual([v.findings[0].findingId]);
  });
  it('N-9: an unsourced one is dropped, and the reply is replaced by the plain line', () => {
    const v = validate(base({ against: { text: 'Big buyers might build their own chips.', refs: [] } }));
    expect(v.ok).toBe(true);
    expect(v.proposals.against).toBeUndefined();
    expect(v.notes).toContain('dropped:against:no_finding');
    expect(v.notes).toContain('reply_replaced:no_against');
    expect(v.reply).toBe(NO_AGAINST_LINE);
    expect(NO_AGAINST_LINE).toBe('No point against could go on the card this step.');
  });
  it('a ref that names no current finding drops it (invalid_source)', () => {
    const v = validate(base({ against: { text: 'Buyers design their own chips.', refs: ['f_nope'] } }));
    expect(v.notes).toContain('dropped:against:invalid_source');
    expect(v.reply).toBe(NO_AGAINST_LINE);
  });
  it('an empty one (none found) is no proposal at all — and the reply says none turned up', () => {
    const v = validate(base());
    expect(v.proposals.against).toBeUndefined();
    expect(v.notes.filter((n) => n.startsWith('dropped:against'))).toEqual([]);
    expect(v.reply).toBe(NO_AGAINST_LINE);
  });
  it('rule 3: a number no Source-backed finding it cites holds, a forbidden pattern, a stray ticker — each dropped', () => {
    expect(validate(base({ against: { text: 'Nine of ten buyers, about 90%, design their own chips.', refs: [id(4)] } })).notes).toContain('dropped:against:unsupported_number');
    expect(validate(base({ against: { text: 'You should sell before buyers design their own chips.', refs: [id(4)] } })).notes).toContain('dropped:against:forbidden');
    expect(validate(base({ against: { text: 'QZXW designs its own chips.', refs: [id(4)] } })).notes).toContain('dropped:against:stray_ticker');
  });
  it('over 240 characters it is dropped (never cut into the card)', () => {
    expect(validate(base({ against: { text: `Buyers design chips ${'x'.repeat(240)}`, refs: [id(4)] } })).notes).toContain('dropped:against:length');
  });
  it('a why that is not set, or already has one, drops it', () => {
    expect(validate(base({ against: AGAINST }), { card: againstCard({ why: false }) }).notes).toContain('dropped:against:why_unset');
    expect(validate(base({ against: AGAINST }), { card: againstCard({ against: { text: 'x', findingIds: [id(4)] } }) }).notes).toContain('dropped:against:against_set');
  });
  it('rule 4 on its wrong-if options; its pick is for the wrong-if and lands with them', () => {
    const v = validate(base({
      against: AGAINST,
      wrongIfOptions: [{ text: 'big buyers move their work to their own chips', refs: [id(4)] }, { text: 'its share price falls below $100', refs: [] }],
      pick: { value: 'big buyers move their work to their own chips', reason: 'It is the point against made checkable.' },
    }));
    expect(v.proposals.wrongIfOptions).toEqual([{ text: 'big buyers move their work to their own chips', findingIds: [id(4)] }]);
    expect(v.notes).toContain('dropped:wrongIf.option:1:names_a_price');
    expect(v.proposals.pick).toMatchObject({ part: 'wrongIf', value: 'big buyers move their work to their own chips', asked: false });
  });
  it('the point against dropped but options landed: the plain line says the card shows the rest (review H6)', () => {
    const v = validate(base({ against: { text: 'x', refs: [] }, wrongIfOptions: [{ text: 'big buyers stop ordering', refs: [] }] }));
    expect(v.proposals.wrongIfOptions).toHaveLength(1);
    expect(v.reply).toBe(`${NO_AGAINST_LINE} ${NO_AGAINST_REST}`);
    expect(v.reply).toBe(noAgainstLineOf({ landed: true }));
    expect(NO_AGAINST_REST).toBe('The card shows what else this step proposes.');
  });
  it('a sourced point against dropped for its wording gets the same true line — it never says none was sourced (review H6)', () => {
    const v = validate(base({ against: { text: 'QZXW and others design their own chips.', refs: [id(4)] } }));
    expect(v.notes).toContain('dropped:against:stray_ticker');
    expect(v.reply).toBe(NO_AGAINST_LINE);
  });
  it('a point against already standing is kept; a stale one (its finding superseded) may be replaced (review F2b)', () => {
    const card = againstCard({ against: { text: 'Old point', findingIds: [id(4)] } });
    expect(validate(base({ against: AGAINST }), { card }).notes).toContain('dropped:against:against_set');
    const corrected = { ...RECORD, findings: [...RECORD.findings, { ...F(9, 'coverage', null, 'verified', 'Four of seven large buyers design their own chips.'), supersedes: id(4) }] };
    const v = validate(base({ against: { text: 'Four of seven large buyers design their own chips.', refs: [id(9)] } }), { card, record: corrected });
    expect(v.notes.filter((n) => n.startsWith('dropped:against'))).toEqual([]);
    expect(v.proposals.against.findingIds).toEqual([id(9)]);
  });
  it('on a card whose wrong-if is set its options are not landed — nothing could choose them (review H7)', () => {
    const card = againstCard();
    card.wrongIf = { ...card.wrongIf, state: 'set', by: 'player_wrote', text: 'buyers stop ordering', findingIds: [] };
    const v = validate(base({ against: AGAINST, wrongIfOptions: [{ text: 'big buyers move their work to their own chips', refs: [id(4)] }] }), { card });
    expect(v.notes).toContain('dropped:wrongIfOptions:wrong_if_set');
    expect(v.proposals.wrongIfOptions).toBeNull();
    expect(v.proposals.against).toBeTruthy();
  });
  it('the point against landed and the reply breaks a rule: the usual plain line, not the no-against one', () => {
    const v = validate(base({ against: AGAINST, reply: 'Its stock will rise anyway.' }));
    expect(v.proposals.against).toBeTruthy();
    expect(v.reply).toBe(builderFallbackReplyOf(0, { landed: true }));
  });
  it('landed as the validator\'s own preview lands it: on the why, nothing else on the why', () => {
    const card = againstCard();
    const v = validate(base({ against: AGAINST }));
    const after = applyProposals(card, v.proposals, cardContextOf({ record: RECORD, supported: companiesOf(RECORD).supported }));
    expect(after.why).toEqual({ ...card.why, against: { text: AGAINST.text, findingIds: [id(4)] } });
  });
  it('another goal\'s turn carrying an against is ignored with a note (only find_against lands it)', () => {
    const c = againstCard();
    c.why = { ...c.why, state: 'unset', by: null, shared: null, reasons: [] };
    let n = 100;
    const v = validateBuildTurn({ reply: 'r', findings: [], themeSuggestion: '', segments: [], why: null, wrongIfOptions: [], timeFramePick: null, pick: null, against: AGAINST }, {
      record: RECORD, items: ITEMS, readAt: READ, partnerExchangeId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d', partnerAt: NOW, nowIso: NOW,
      mintFindingId: () => id(++n), names: NAMES, partnerName: 'Atlas', card: c, goal: 'build_why', part: null,
    });
    expect(v.notes).toContain('ignored:against');
    expect(v.proposals.against).toBeUndefined();
  });
});

describe('C7 R-3: a point against needs a Source-backed finding — never the player\'s own observation (the switch on)', () => {
  const OBS = { ...F(6, 'observation', null, 'unverified', 'I think big buyers build their own chips.'), statusReason: 'player_words' };
  const withObs = { ...RECORD, findings: [...RECORD.findings, OBS] };
  it('find_against citing only an inference is dropped (not_source_backed), and the plain line replaces the reply', () => {
    const v = validate(base({ against: { text: 'Nvidia may not keep its lead.', refs: [id(3)] } }));
    expect(v.notes).toContain('dropped:against:not_source_backed');
    expect(v.proposals.against).toBeUndefined();
    expect(v.reply).toBe(NO_AGAINST_LINE);
  });
  it('citing only the player\'s own observation is dropped', () => {
    const v = validate(base({ against: { text: 'Big buyers build their own chips.', refs: [id(6)] } }), { record: withObs });
    expect(v.notes).toContain('dropped:against:not_source_backed');
  });
  it('the player\'s own observation never counts — even one marked verified', () => {
    const odd = { ...RECORD, findings: [...RECORD.findings, F(7, 'observation', null, 'verified', 'Big buyers build their own chips.')] };
    const v = validate(base({ against: { text: 'Big buyers build their own chips.', refs: [id(7)] } }), { record: odd });
    expect(v.notes).toContain('dropped:against:not_source_backed');
  });
  it('one Source-backed finding among its refs is enough', () => {
    const v = validate(base({ against: { text: 'Large buyers design their own chips.', refs: [id(3), id(4)] } }));
    expect(v.proposals.against.findingIds).toEqual([id(3), id(4)]);
  });
  it('the point against inside a why proposal follows the same rule', () => {
    let n = 100;
    const ask = (against, frame) => validateBuildTurn({
      reply: 'One reason holds.', findings: [], why: { shared: 'it sells the accelerators data centers buy', reasons: [{ companyName: 'Nvidia', symbolCandidate: 'NVDA', text: 'Data centers are most of its sales.', refs: [id(2)] }], against },
      wrongIfOptions: [], timeFramePick: null, pick: null,
    }, {
      record: withObs, items: ITEMS, readAt: READ, partnerExchangeId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d', partnerAt: NOW, nowIso: NOW,
      mintFindingId: () => id(++n), names: NAMES, partnerName: 'Atlas', card: againstCard({ why: false }), goal: 'build_why', part: null, frame,
    });
    const inference = ask({ text: 'Nvidia may not keep its lead.', refs: [id(3)] }, true);
    expect(inference.notes).toContain('dropped:why.against:not_source_backed');
    expect(inference.proposals.why.against).toBeNull();
    expect(ask({ text: 'Big buyers build their own chips.', refs: [id(6)] }, true).proposals.why.against).toBeNull();
    expect(ask({ text: 'Large buyers design their own chips.', refs: [id(4)] }, true).proposals.why.against).toEqual({ text: 'Large buyers design their own chips.', findingIds: [id(4)] });
    // the switch off: today's rule 2 (a current finding)
    expect(ask({ text: 'Nvidia may not keep its lead.', refs: [id(3)] }, false).proposals.why.against).toEqual({ text: 'Nvidia may not keep its lead.', findingIds: [id(3)] });
  });
});

describe('a direction step asked in find_against\'s shape (turnShapeOf\'s existing rule)', () => {
  const ctx = cardContextOf({ record: RECORD, supported: companiesOf(RECORD).supported, session: { status: 'open', stepsUsed: 4, stepBudget: 10, entry: { kind: 'item' }, exchanges: [{ who: 'partner', kind: 'step', goal: 'verify_source', findingIds: [] }] }, frame: true });
  const shape = turnShapeOf({ goal: 'direction' }, offeredGoalsOf(againstCard(), ctx));
  it('is asked as find_against when it is the first research goal on offer', () => {
    expect(shape).toEqual({ goal: 'find_against', part: null });
  });
  it('lands a sourced point against; a none-found reply stands; a dropped one gets the plain line', () => {
    expect(validate(base({ against: AGAINST }), { goal: 'direction', shape }).proposals.against).toBeTruthy();
    const none = validate(base(), { goal: 'direction', shape });
    expect(none.reply).toBe('Large buyers design their own chips, which cuts against the why.');
    const dropped = validate(base({ against: { text: 'Buyers build chips.', refs: [] } }), { goal: 'direction', shape });
    expect(dropped.reply).toBe(NO_AGAINST_LINE);
  });
});

describe('its goal line and the prompt (K-7: the goal line carries the field\'s format; the system prompt does not change)', () => {
  const render = (card, over = {}) => renderBuildUser({
    question: 'Build a thesis on: AI', entryKind: 'observation', goal: 'find_against', part: null, shape: { goal: 'find_against', part: null }, card,
    supported: [{ symbol: 'NVDA', name: 'NVIDIA Corporation', role: 'Supplier', relationship: 'sells accelerators' }], stepsLeft: 4, findings: RECORD.findings, items: ITEMS, retrieval: 'items', ...over,
  });
  it('names the names, the shared reason and the theme, and the field\'s format', () => {
    const u = render(againstCard());
    const line = u.split('\n').find((l) => l.startsWith('This step:'));
    expect(line).toContain('the why for NVDA (because it sells the accelerators data centers buy) on the theme AI');
    expect(line).toContain('Write it in against: text (at most 240 characters) and refs (the findings it rests on, at least one); an empty text with empty refs when you find none');
    expect(line).toContain('wrongIfOptions');
  });
  it('with the wrong-if set it asks for no options and no pick', () => {
    const c = againstCard();
    c.wrongIf = { ...c.wrongIf, state: 'set', by: 'player_wrote', text: 'buyers stop ordering', findingIds: [] };
    const line = render(c).split('\n').find((l) => l.startsWith('This step:'));
    expect(line).toContain('The wrong-if is already set: leave wrongIfOptions empty and pick null.');
  });
  it('the builder system prompt and the rulebook constant are untouched by B7a', () => {
    const p = buildBuildSystemPrompt({ partnerName: 'Atlas' });
    expect(p).toContain(`The thesis builder:\n${THESIS_BUILDER_RULES}`);
    expect(p).not.toContain('find_against');
    expect(p).not.toContain('Working question');
  });
});
