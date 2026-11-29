// api/_utils/sharedResearch/__fixtures__/probeB7a.js
//
// Shared Research B7a (Amendment C) — THE TWO RECORDED PROBES' AUTHORED INPUTS. B7a adds two structured-output schemas:
// `find_against` (thesisSchema.js BUILD_SCHEMAS.find_against, on the step model) and the investigation's question
// (investigationQuestion.js QUESTION_SCHEMA, on the frame model). The build prompt allows ONE live call for each and no
// other (scripts/sharedResearch/probeB7a.mjs makes them); thesisSchema.recorded.b7a.test.js replays the recordings.
// Authored facts, not market data.

import { emptyCard, cardContextOf, offeredGoalsOf, blockedNow } from '../thesis.js';
import { turnShapeOf, schemaKeyOf } from '../thesisSchema.js';

export const PROBE_B7A_READ_AT = '2026-11-29T15:00:00.000Z';
export const PROBE_B7A_NOW = '2026-11-29T15:00:05.000Z';
export const PROBE_B7A_EXCHANGE_ID = '6d7e8f90-a1b2-4c3d-8e4f-5061728394a5';
export const PROBE_B7A_NAMES = Object.freeze({ NVDA: 'NVIDIA Corporation', AMD: 'Advanced Micro Devices, Inc.' });
/** The question probe's words: the own-words entry of the B7a golden (api/forge/shared-research.questionsOff.golden.test.js). */
export const PROBE_B7A_OBSERVATION = 'I think Corning glass matters for AI data centers';

const id = (n) => `f_7c000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const SESSION_ID = '7e8f90a1-b2c3-4d4e-8f50-61728394a5b6';
const record = (findings) => ({
  researchWorkId: `sr_${SESSION_ID}`, userId: 'probe-user', origin: 'shared_research', state: 'open',
  host: { collection: 'sharedResearchSessions', id: SESSION_ID }, createdAt: '2026-11-29T14:50:00.000Z',
  question: 'Build a thesis on: I want to play AI', findings, summary: null, summaryRevisions: [],
});
const sourced = (n, kind, symbol, fact, url, label, at) => ({
  findingId: id(n), kind, symbol, fact, source: { recordKind: 'retrieval', recordId: url, label, url },
  at, asOf: at, status: 'verified', statusReason: null, supersedes: null,
});
const OBSERVATION = {
  findingId: id(1), kind: 'observation', symbol: null, fact: 'I want to play AI',
  source: { recordKind: 'exchange', recordId: '8f90a1b2-c3d4-4e5f-8061-728394a5b6c7', label: 'Your words' },
  at: '2026-11-29T14:50:00.000Z', asOf: null, status: 'unverified', statusReason: 'player_words', supersedes: null,
};
const NVDA_REL = sourced(2, 'relationship', 'NVDA', 'Supplier · Nvidia designs the accelerator chips most AI data centers buy.', 'https://news.example.com/nvda-accel', 'news.example.com · Nvidia accelerators', '2026-11-09T00:00:00.000Z');
const NVDA_SALES = sourced(3, 'earnings_fact', 'NVDA', 'Nvidia said its data-center segment was the large majority of its revenue last quarter.', 'https://news.example.com/nvda-results', 'news.example.com · Nvidia results', '2026-11-12T00:00:00.000Z');
const NVDA_SUPPORTED = [{ symbol: 'NVDA', name: 'NVIDIA Corporation', role: 'Supplier', relationship: 'Nvidia designs the accelerator chips most AI data centers buy.' }];

const item = (index, url, host, publishedDate, title, highlights) => ({ index, url, host, publishedDate, title, highlights });
const AGAINST_ITEMS = [
  item(0, 'https://industry.example.org/custom-chips', 'industry.example.org', '2026-11-07T00:00:00.000Z', 'Big buyers design their own AI chips', [
    'Several of the largest cloud companies design their own AI chips and use them alongside the accelerators they buy.',
    'One cloud company said it now runs more of its own AI work on chips it designs itself.',
  ]),
  item(1, 'https://news.example.com/amd-cloud', 'news.example.com', '2026-11-08T00:00:00.000Z', 'AMD wins accelerator orders from cloud buyers', [
    'AMD said cloud companies ordered its accelerator chips for new AI data centers.',
  ]),
  item(2, 'https://news.example.com/capex-plans', 'news.example.com', '2026-11-10T00:00:00.000Z', 'Spending plans for next year', [
    'The largest cloud companies said they plan to keep raising AI data-center spending next year.',
  ]),
];

/** The card find_against is offered on: the names and the why set, the why with no point against, no wrong-if yet. */
export function againstCard() {
  const c = emptyCard();
  c.theme = { state: 'set', value: 'AI data centers', by: 'player_wrote', suggestion: null };
  c.segment = { state: 'set', value: 'GPUs and accelerators', by: 'player_chose', findingIds: [], skipped: false, map: [
    { label: 'GPUs and accelerators', line: 'The chips that train and run models', findingIds: [] },
    { label: 'Data-center power', line: 'Electricity and cooling for the buildings', findingIds: [] },
  ] };
  c.names = { state: 'set', value: ['NVDA'], by: 'player_chose', blocked: null };
  c.why = {
    state: 'set', by: 'partner_suggested_confirmed', shared: 'it sells the accelerators AI data centers are buying',
    reasons: [{ symbol: 'NVDA', text: 'Data centers are the large majority of its revenue.', findingIds: [id(3)] }],
    against: null, proposal: null,
  };
  return c;
}

/** The find_against probe: its card, record, items, the session it is read in (the switch on) and the shape it is asked in. */
export function findAgainstProbe() {
  const card = againstCard();
  const rec = record([OBSERVATION, NVDA_REL, NVDA_SALES]);
  const session = { status: 'open', entry: { kind: 'observation' }, stepBudget: 10, stepsUsed: 5, exchanges: [] };
  const ctx = cardContextOf({ record: rec, supported: NVDA_SUPPORTED, session, frame: true });
  const offered = offeredGoalsOf(card, ctx);
  const shape = turnShapeOf({ goal: 'find_against', part: null }, offered, { deadEnd: blockedNow(card, ctx) });
  return {
    key: schemaKeyOf(shape), goal: 'find_against', part: null, direction: null, retrieval: 'items', entryKind: 'observation',
    card, record: rec, supported: NVDA_SUPPORTED, items: AGAINST_ITEMS, session, offered, shape,
  };
}
