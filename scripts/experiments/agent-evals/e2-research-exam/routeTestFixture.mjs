// scripts/experiments/agent-evals/e2-research-exam/routeTestFixture.mjs
//
// E2 — the builder route test's own fixture, for the request-equality proof (§3) and the wire row. Copied from
// api/forge/shared-research.builder.route.test.js (UID, AGENT, ITEMS, the peerRankings seed, EMPTY, MAP(), NAMES(), and
// openOwn's words 'I want to play AI'): a test file cannot be imported without running its tests. QUESTION and VERIFY
// are the exam's own (that route test has no question turn and no claim-check answer); the ids are the exam's.

export const RT_UID = 'u1';
export const RT_AGENT = { ownerId: RT_UID, name: 'Atlas', archetype: 'contrarian', loadouts: { baggerbomb: { archetype: 'momentum_chaser', book: null } } };
export const RT_ITEMS = [
  { index: 0, url: 'https://news.example.com/nvda-ai', title: 'Nvidia accelerators lead AI data centers', host: 'news.example.com', publishedDate: '2026-11-06T00:00:00.000Z', highlights: ['Nvidia sells the accelerators most AI data centers buy.'] },
  { index: 1, url: 'https://news.example.com/nvda-rev', title: 'Nvidia data-center revenue', host: 'news.example.com', publishedDate: '2026-11-07T00:00:00.000Z', highlights: ['Data-center sales were most of its revenue.'] },
  { index: 2, url: 'https://news.example.com/buyers', title: 'Large buyers design their own chips', host: 'news.example.com', publishedDate: '2026-11-08T00:00:00.000Z', highlights: ['Several large buyers design their own chips.'] },
];
export const rtSeedDocs = (agentName = 'Atlas') => ({
  'agents/agent-1': { ...RT_AGENT, name: agentName },
  'peerRankings/NVDA': { ticker: 'NVDA', name: 'NVIDIA Corporation', sector: 'Technology' },
  'peerRankings/AMD': { ticker: 'AMD', name: 'Advanced Micro Devices, Inc.', sector: 'Technology' },
});
export const EMPTY = { reply: '', findings: [], companies: [], themeSuggestion: null, segments: [], why: null, wrongIfOptions: [], timeFramePick: null, pick: null };
export const QUESTION = { question: 'Which companies get paid when AI spending grows?' };
export const VERIFY = { ...EMPTY, reply: 'A source discusses the player\'s words.', themeSuggestion: '', findings: [{ tempId: 'v1', kind: 'coverage', fact: 'Nvidia sells the accelerators most AI data centers buy.', symbolCandidate: null, companyName: null, support: { kind: 'retrieval', index: 0, from: [], reason: null }, at: null, supersedes: null }] };
export const MAP = {
  ...EMPTY, reply: 'Here is how the theme splits. The map is reasoning, not a ranking.',
  segments: [{ label: 'GPUs and accelerators', line: 'The chips that train and run models', refs: [] }, { label: 'Data-center power', line: 'Electricity and cooling for the buildings', refs: [] }],
  pick: { part: 'segment', value: 'GPUs and accelerators', reason: 'It is where sales tie most directly to the theme.', refs: [], reasons: [] },
};
export const NAMES = {
  ...EMPTY, reply: 'One listed company has a sourced connection to this segment.',
  findings: [{ tempId: 'n1', kind: 'relationship', fact: 'Nvidia sells the accelerators most AI data centers buy.', symbolCandidate: 'NVDA', companyName: 'Nvidia', support: { kind: 'retrieval', index: 0, from: [], reason: null }, at: null, supersedes: null }],
  companies: [{ companyName: 'Nvidia', symbolCandidate: 'NVDA', role: 'Supplier', relationshipRef: 'n1', openRef: null, claim: null }],
  pick: { part: 'names', value: 'NVDA', reason: 'It has the sourced connection.', refs: ['n1'], reasons: [] },
};
export const OUTPUTS = [QUESTION, VERIFY, MAP, NAMES];
/** The script `letter`'s third step, a pick on the segment: the builder route test's own pick answer (its row at :292). */
export const PICK = { ...EMPTY, reply: 'I would stand on GPUs and accelerators.', pick: { part: 'segment', value: 'GPUs and accelerators', reason: 'Sales tie to it most directly.', refs: [], reasons: [{ text: 'It is the easiest to tie to sales.', refs: [] }, { text: 'The theme names it first.', refs: [] }] } };
export const LETTER_OUTPUTS = [QUESTION, VERIFY, MAP, PICK];
export const turnOk = (output, model) => ({ ok: true, output, usage: { input: 8000, output: 600 }, model, attempts: 1, elapsedMs: 900, costUsd: 0.022, stopReason: 'end_turn' });
export const rtIds = () => {
  const ids = ['req-own-1', '9a8b7c6d-5e4f-4a3b-8c2d-000000000001', '9a8b7c6d-5e4f-4a3b-8c2d-000000000002', '1b2c3d4e-5f6a-4b7c-8d9e-000000000001', '9a8b7c6d-5e4f-4a3b-8c2d-000000000003', '1b2c3d4e-5f6a-4b7c-8d9e-000000000002'];
  return () => ids.shift();
};
export const FROZEN = new Date('2026-11-20T15:00:00.000Z');
