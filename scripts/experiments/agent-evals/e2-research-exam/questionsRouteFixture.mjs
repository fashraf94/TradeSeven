// scripts/experiments/agent-evals/e2-research-exam/questionsRouteFixture.mjs
//
// E2 — the questions route test's own fixture, for the request-equality proof (§3; review I-10). That test drives the route
// with the builder AND the five questions on (its flag mock), as main runs them, and has its own proposal, claim check,
// map and names answers. Copied from api/forge/shared-research.questions.route.test.js — UID, AGENT, ITEMS, seed()'s
// documents, EMPTY, CHECK(), MAP(), NAMES(), openOwn()'s words and the proposal in its propose row — because a test file
// cannot be imported without running its tests. The ids and the frozen time are the exam's (that test reads the clock).

export const Q_UID = 'u1';
export const Q_AGENT = { ownerId: Q_UID, name: 'Atlas', archetype: 'contrarian', loadouts: { baggerbomb: { archetype: 'momentum_chaser', book: null } } };
export const Q_ITEMS = [
  { index: 0, url: 'https://news.example.com/nvda-ai', title: 'Nvidia accelerators lead AI data centers', host: 'news.example.com', publishedDate: '2026-11-06T00:00:00.000Z', highlights: ['Nvidia sells the accelerators most AI data centers buy.'] },
  { index: 1, url: 'https://news.example.com/nvda-rev', title: 'Nvidia data-center revenue', host: 'news.example.com', publishedDate: '2026-11-07T00:00:00.000Z', highlights: ['Data-center sales were most of its revenue.'] },
  { index: 2, url: 'https://news.example.com/buyers', title: 'Large buyers design their own chips', host: 'news.example.com', publishedDate: '2026-11-08T00:00:00.000Z', highlights: ['Several large buyers design their own chips.'] },
];
export const qSeedDocs = (agentName = 'Atlas') => ({
  'agents/agent-1': { ...Q_AGENT, name: agentName },
  'fantasyTimesStories/story-1': { headline: 'Data centers push accelerator orders higher', reporterName: 'Kim', reporterBeat: 'Sector Strategist', publishedAt: '2026-11-12T13:00:00.000Z', primaryTicker: 'NVDA', tickers: ['NVDA'], status: 'published', type: 'sector' },
  'exploreStories/ex-1': { status: 'published', title: 'Who sells the glass inside AI data centers', version: 3, reporter: { name: 'Ana', beat: 'Thematic & Industry Research' }, publishedAt: '2026-11-25T13:00:00.000Z', tickers: ['NVDA'] },
  'peerRankings/NVDA': { ticker: 'NVDA', name: 'NVIDIA Corporation', sector: 'Technology' },
});
const EMPTY = { reply: '', findings: [], companies: [], themeSuggestion: null, segments: [], why: null, wrongIfOptions: [], timeFramePick: null, pick: null };
export const Q_OBSERVATION = 'I think Corning glass matters for AI data centers';
export const Q_PROPOSAL = { question: 'Which companies earn from the glass inside AI data centers?' };
export const Q_CHECK = {
  ...EMPTY, reply: 'The company\'s own release states it.', themeSuggestion: '',
  findings: [{ tempId: 'v1', kind: 'release', fact: 'Nvidia reported record data-center revenue.', symbolCandidate: 'NVDA', companyName: 'Nvidia', support: { kind: 'retrieval', index: 1, from: [], reason: null }, at: '2026-11-07', supersedes: null }],
};
export const Q_MAP = {
  ...EMPTY, reply: 'Here is how the theme splits.',
  segments: [{ label: 'GPUs and accelerators', line: 'The chips that train and run models', refs: [] }, { label: 'Data-center power', line: 'Electricity and cooling for the buildings', refs: [] }],
  pick: { value: 'GPUs and accelerators', reason: 'It is where sales tie most directly to the theme.' },
};
export const Q_NAMES = {
  ...EMPTY, reply: 'One listed company has a sourced connection to this segment.',
  findings: [{ tempId: 'n1', kind: 'relationship', fact: 'Nvidia sells the accelerators most AI data centers buy.', symbolCandidate: 'NVDA', companyName: 'Nvidia', support: { kind: 'retrieval', index: 0, from: [], reason: null }, at: null, supersedes: null }],
  companies: [{ companyName: 'Nvidia', symbolCandidate: 'NVDA', role: 'Supplier', relationshipRef: 'n1', openRef: null, claim: null }],
  pick: { value: 'NVDA', reason: 'It has the sourced connection.' },
};
/** The four model answers in the order the investigation asks for them: the proposal, the check, the map, the names. */
export const Q_OUTPUTS = [Q_PROPOSAL, Q_CHECK, Q_MAP, Q_NAMES];
