// api/forge/shared-research.invitedList.route.test.js
//
// Beta task 1.3, the wider stock list for invited players (the founder's go of 12 Dec 2026, section 3.2): AN ADMITTED
// PLAYER WHO IS NOT THE FOUNDER, AT THE ROUTE, on the atomic in-memory Firestore double, with the model, the search, the
// market reads and the provider's network as seams (no network, no model, no Firestore). The wider list's switch
// (SHARED_RESEARCH_UNIVERSE_MODE) is read per request through the flags mock:
//   - at 'founder' the invited player's investigations take no stamp; at 'on' they do (builder and form);
//   - at 'on', "ANET" and "Arista Networks" resolve to Arista Networks: on the form, as the whole input (ticker-first)
//     and inside a sentence (the model names it, the form keeps it); on the builder, as a symbol and as a name alone;
//   - a saved idea holding a research-only company is still refused by equip (`research_only_list`);
//   - an investigation opened on the game list before the switch moved keeps the game list (and a research one keeps
//     the research list when the switch moves back);
//   - a player who is not admitted gets the same 404 at every value of the switch, and nothing is written.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { makeSrFirestore } from '../_utils/sharedResearch/__fixtures__/srFirestore.js';
import { makeLoadoutWriterDb, makeReqRes } from '../_utils/__fixtures__/loadoutWriterDb.js';

const state = vi.hoisted(() => ({
  mode: 'allowlist', builder: 'on', questions: 'on', form: 'allowlist', universe: 'founder', admitted: [], user: { uid: 'invited-2' }, db: null,
  turns: [], turnQueue: [], retrievals: [], retrievalQueue: [], logs: [], signalLogs: [], fetches: [], closes: [], earnings: [],
}));
vi.mock('../../src/config/sharedResearchFlags.js', () => ({
  SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']),
  get SHARED_RESEARCH_MODE() { return state.mode; },
  SHARED_RESEARCH_BUILDER_MODES: Object.freeze(['off', 'on']),
  get SHARED_RESEARCH_BUILDER_MODE() { return state.builder; },
  SHARED_RESEARCH_QUESTIONS_MODES: Object.freeze(['off', 'on']),
  get SHARED_RESEARCH_QUESTIONS_MODE() { return state.questions; },
  SHARED_RESEARCH_UNIVERSE_MODES: Object.freeze(['off', 'founder', 'on']),
  get SHARED_RESEARCH_UNIVERSE_MODE() { return state.universe; },
  SHARED_RESEARCH_FORM_MODES: Object.freeze(['off', 'allowlist']),
  get SHARED_RESEARCH_FORM_MODE() { return state.form; },
}));
vi.mock('../../src/config/perGameLoadoutFlags.js', () => ({ PER_GAME_LOADOUT_ENABLED: true }));
vi.mock('../_utils/callRecords/mode.js', () => ({ isCockpitOwnerAllowlisted: (uid) => state.admitted.includes(uid) }));
vi.mock('../_utils/hypothesisRecords/gate.js', () => ({ hypothesisRecordsOnFor: () => true }));
vi.mock('../_utils/firebaseAdmin.js', () => ({ getFirebaseAdmin: () => state.db }));
vi.mock('../_utils/security.js', () => ({ applySecurityMiddleware: () => false }));
vi.mock('../_utils/authMiddleware.js', () => ({ requireAuth: async () => state.user }));
vi.mock('../_utils/shadowLogger.js', () => ({ logConversation: async (r) => { state.logs.push(r); return true; }, logSignalDrops: async (r) => { state.signalLogs.push(r); } }));
vi.mock('@vercel/functions', () => ({ waitUntil: (p) => p }));
vi.mock('../_utils/sharedResearch/modelTurn.js', async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    runTurn: async (args) => {
      state.turns.push(args);
      const next = state.turnQueue.shift();
      if (!next) throw new Error('test: no model answer queued');
      return structuredClone(next);
    },
  };
});
vi.mock('../_utils/sharedResearch/retrieval.js', async (importOriginal) => {
  const real = await importOriginal();
  return { ...real, retrieve: async (args) => { state.retrievals.push(args); return structuredClone(state.retrievalQueue.shift() ?? { items: [], costDollars: 0, elapsedMs: 5, readAt: new Date().toISOString() }); } };
});
vi.mock('../_utils/sharedResearch/formMarket.js', () => ({
  readLastClose: async (args) => { state.closes.push(args); return { ok: true, close: 120, date: '2026-12-11' }; },
  readEarningsDates: async (args) => { state.earnings.push(args); return { ok: true, dates: {} }; },
}));

const { default: handler } = await import('./shared-research.js');
const { default: equipWatchlist } = await import('../agent/equip-watchlist.js');
const { resetUidRateLimits } = await import('../_utils/sharedResearch/gate.js');
const { RESEARCH_NAMES_RULE } = await import('../_utils/sharedResearch/stepPrompt.js');
const { PRACTICE_FIELD_FOUNDER_ENV } = await import('../_utils/practiceField/playerList.js');
const { eligibilityOf } = await import('../_utils/sharedResearch/sessionUniverse.js');
const { ALL_TICKERS } = await import('../_utils/rankingConfig.js');

const FOUNDER = 'founder-1';
const INVITED = 'invited-2';
const STRANGER = 'stranger-3';
const UNIVERSE_VALUES = ['off', 'founder', 'on'];
const agentOf = (uid, name) => ({ ownerId: uid, name, archetype: 'contrarian', loadouts: { baggerbomb: { archetype: 'momentum_chaser', book: null } } });
const seed = () => makeSrFirestore({
  'agents/agent-1': agentOf(FOUNDER, 'Atlas'),
  'agents/agent-2': agentOf(INVITED, 'Rook'),
  'agents/agent-3': agentOf(STRANGER, 'Pawn'),
  'peerRankings/NVDA': { ticker: 'NVDA', name: 'NVIDIA Corporation', sectorId: 'XLK', sectorName: 'Technology', compositeRank: 2, totalPeers: 21, computedAt: new Date('2026-11-26T11:00:51.000Z') },
  'fantasyTimesStories/story-1': { headline: 'Switch orders rise as AI data centers expand', reporterName: 'Kim', reporterBeat: 'Sector Strategist', publishedAt: '2026-11-12T13:00:00.000Z', primaryTicker: 'NVDA', tickers: ['NVDA'], status: 'published', type: 'sector' },
  'fantasyTimesStories/story-2': { headline: 'Data centers keep buying network gear', reporterName: 'Kim', reporterBeat: 'Sector Strategist', publishedAt: '2026-11-13T13:00:00.000Z', primaryTicker: 'NVDA', tickers: ['NVDA'], status: 'published', type: 'sector' },
});
const res = () => { const r = { statusCode: null, body: null }; r.status = (c) => { r.statusCode = c; return r; }; r.json = (b) => { r.body = b; return r; }; r.setHeader = () => r; return r; };
const as = (uid) => { state.user = { uid }; };
const post = async (body) => { resetUidRateLimits(); const r = res(); await handler({ method: 'POST', headers: {}, query: {}, body }, r); return r; };
const get = async (query) => { resetUidRateLimits(); const r = res(); await handler({ method: 'GET', headers: {}, query, body: undefined }, r); return r; };
const turnOk = (output) => ({ ok: true, output, usage: { input: 8000, output: 600 }, model: 'claude-sonnet-5-5', attempts: 1, elapsedMs: 900, costUsd: 0.022, stopReason: 'end_turn' });
// beta task 1.5: a sentence form's first request is its read step (its own request, no search). These rows read the
// sentence as an idea first, so the steps that follow are main's, unchanged; the read's call is counted where a row
// counts calls
const READ_IDEA = () => ({ ok: true, output: { reading: 'idea', area: null, company: null, noneKind: null, plain: 'The player states a trend.' }, usage: { input: 300, output: 40 }, model: 'claude-sonnet-5-5', attempts: 1, elapsedMs: 400, costUsd: 0.001, stopReason: 'end_turn' });
const uuid = (n) => `9a8b7c6d-5e4f-4a3b-8c2d-${String(n).padStart(12, '0')}`;
const opId = (n) => `1b2c3d4e-5f6a-4b7c-8d9e-${String(n).padStart(12, '0')}`;
let env;
const sessionDoc = (id) => env.doc(`sharedResearchSessions/${id}`);
const sessionKeys = () => [...env.store.keys()].filter((k) => k.startsWith('sharedResearchSessions/'));

// ── the builder's answers: Arista Networks in a sourced finding ─────────────────────────────────────────────────────
const ITEMS = [
  { index: 0, url: 'https://news.example.com/arista-switches', title: 'Arista Networks (ANET) switch demand from AI data centers', host: 'news.example.com', publishedDate: '2026-11-06T00:00:00.000Z', highlights: ['Arista Networks sells the network switches inside AI data centers.'] },
  { index: 1, url: 'https://news.example.com/arista-results', title: 'Arista results', host: 'news.example.com', publishedDate: '2026-11-07T00:00:00.000Z', highlights: ['Data-center switch sales rose.'] },
  { index: 2, url: 'https://news.example.com/hyperscalers', title: 'Hyperscalers design their own switches', host: 'news.example.com', publishedDate: '2026-11-08T00:00:00.000Z', highlights: ['Some buyers design their own switches.'] },
];
const search = () => ({ items: ITEMS, costDollars: 0.005, elapsedMs: 300, readAt: new Date().toISOString() });
const EMPTY = { reply: '', findings: [], companies: [], themeSuggestion: null, segments: [], why: null, wrongIfOptions: [], timeFramePick: null, pick: null };
const out = (over) => turnOk({ ...EMPTY, ...over });
const MAP = () => out({
  reply: 'Here is how the idea splits.',
  segments: [{ label: 'Data-center networking', line: 'The switches that link the servers', refs: [] }, { label: 'Data-center power', line: 'Electricity and cooling for the buildings', refs: [] }],
  pick: { part: 'segment', value: 'Data-center networking', reason: 'It is where the idea ties most directly to sales.', refs: [], reasons: [] },
});
/** The partner names Arista: by name alone (no symbol, as the research session's rule asks), or with its symbol. */
const ARISTA = ({ symbol = null } = {}) => out({
  reply: 'One listed company has a sourced connection to this segment.',
  findings: [{ tempId: 'a1', kind: 'relationship', fact: 'Arista Networks sells the network switches inside AI data centers.', symbolCandidate: symbol, companyName: 'Arista Networks', support: { kind: 'retrieval', index: 0, from: [], reason: null }, at: null, supersedes: null }],
  companies: [{ companyName: 'Arista Networks', symbolCandidate: symbol, role: 'Supplier', relationshipRef: 'a1', openRef: null, claim: null }],
  pick: { part: 'names', value: 'ANET', reason: 'It has the sourced connection.', refs: ['a1'], reasons: [] },
});
const WHY = () => out({
  reply: 'One reason holds up in the sources, and one point cuts against it.',
  findings: [
    { tempId: 'w1', kind: 'earnings_fact', fact: 'Arista Networks said data-center switch sales rose.', symbolCandidate: null, companyName: 'Arista Networks', support: { kind: 'retrieval', index: 1, from: [], reason: null }, at: null, supersedes: null },
    { tempId: 'w2', kind: 'coverage', fact: 'Some buyers design their own switches.', symbolCandidate: null, companyName: null, support: { kind: 'retrieval', index: 2, from: [], reason: null }, at: null, supersedes: null },
  ],
  why: {
    shared: 'it sells the switches AI data centers are buying',
    reasons: [{ companyName: 'Arista Networks', symbolCandidate: null, text: 'Its data-center switch sales rose.', refs: ['w1'] }],
    against: { text: 'Some buyers design their own switches.', refs: ['w2'] },
  },
  wrongIfOptions: [{ text: 'data-center switch orders fall for two quarters', refs: [] }],
  timeFramePick: { horizon: 'positional', reason: 'Build-outs run over several quarters.' },
  pick: { part: 'wrongIf', value: 'data-center switch orders fall for two quarters', reason: 'It is the business condition to check.', refs: [], reasons: [] },
});

async function openOwn(observation, requestId) {
  const r = await post({ action: 'open', requestId, entry: { kind: 'observation', observation } });
  expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
  return r.body;
}
async function build(sessionId, n, goal, answer) {
  if (goal !== 'pick') state.retrievalQueue.push(search());
  state.turnQueue.push(answer);
  return post({ action: 'step', sessionId, stepId: uuid(n), intent: 'build', goal });
}
/** The map, then the segment set on the card: find_names is then on offer. */
async function mapped(sessionId, n) {
  const m = await build(sessionId, n, 'map_segments', MAP());
  expect(m.statusCode, JSON.stringify(m.body)).toBe(200);
  const t = await post({ action: 'card', sessionId, opId: opId(100 + n), rev: m.body.thesis.rev, op: 'set', part: 'segment', value: 'Data-center networking' });
  expect(t.statusCode, JSON.stringify(t.body)).toBe(200);
  return t;
}

// ── the form's answers: Arista Networks named in a sentence, paid for switches ──────────────────────────────────────
const FORM_ITEMS = [1, 2, 3].map((index) => ({
  index, url: `https://news${index}.example.com/story-${index}`, title: `Story ${index}`, host: `news${index}.example.com`, publishedDate: '2026-12-01T00:00:00.000Z', highlights: [`Highlight ${index}`],
}));
const searched = () => state.retrievalQueue.push({ items: FORM_ITEMS, costDollars: 0.005, elapsedMs: 300, readAt: new Date().toISOString() });
const FIND = () => turnOk({
  flow: { payers: [{ name: 'Microsoft', symbol: 'MSFT' }], bought: 'network switches for data centers', paid: [{ name: 'Arista Networks', symbol: 'ANET' }] },
  premise: { state: 'not_applicable', ref: null, line: 'This is a general trend.' },
  findings: [{ tempId: 't1', kind: 'relationship', fact: 'Arista Networks sells the network switches inside AI data centers.', symbol: 'ANET', company: 'Arista Networks', item: 1, date: null }],
  candidates: [{ name: 'Arista Networks', symbol: 'ANET', role: 'Supplier', sells: 'Arista Networks sells switches that data center builders pay for.', ifRight: 'gains', link: 't1' }],
  context: [],
  plain: 'Arista Networks is paid for the switches.',
});
const SENTENCE = 'AI data centers keep ordering more network switches from Arista Networks.';
const SENTENCE_TICKER = 'AI data centers keep ordering more ANET switches.';
const openForm = async (text, requestId) => post({ action: 'form', op: 'open', requestId, text });
const stepForm = async (sessionId, n, extra = {}) => post({ action: 'form', op: 'step', sessionId, stepId: uuid(n), ...extra });
const readAsIdea = async (sessionId, n = 100) => {
  state.turnQueue.push(READ_IDEA());
  const r = await post({ action: 'form', op: 'step', sessionId, stepId: uuid(n) });
  expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
  expect(r.body.form.route).toMatchObject({ state: 'read', kind: 'idea' });
  return r;
};

beforeEach(() => {
  env = seed();
  Object.assign(state, {
    mode: 'allowlist', builder: 'on', questions: 'on', form: 'allowlist', universe: 'founder', admitted: [FOUNDER, INVITED], user: { uid: INVITED }, db: env.db,
    turns: [], turnQueue: [], retrievals: [], retrievalQueue: [], logs: [], signalLogs: [], fetches: [], closes: [], earnings: [],
  });
  process.env[PRACTICE_FIELD_FOUNDER_ENV] = FOUNDER;
  // no provider network: a research company's numbers fetch fails inside and its row reads "not available today"
  vi.stubGlobal('fetch', async (url) => { state.fetches.push(String(url)); throw new Error('test: no network'); });
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
// the founder-list setting as it was before this file (review C5: put back, never only deleted)
const founderEnvBefore = Object.prototype.hasOwnProperty.call(process.env, PRACTICE_FIELD_FOUNDER_ENV) ? process.env[PRACTICE_FIELD_FOUNDER_ENV] : undefined;
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  if (founderEnvBefore === undefined) delete process.env[PRACTICE_FIELD_FOUNDER_ENV];
  else process.env[PRACTICE_FIELD_FOUNDER_ENV] = founderEnvBefore;
});

it('the premise: Arista Networks is on the research list only, and the invited player is admitted but not the founder', () => {
  expect([eligibilityOf('ANET'), ALL_TICKERS.includes('ANET')]).toEqual(['research', false]);
  expect(state.admitted).toContain(INVITED);
  expect(process.env[PRACTICE_FIELD_FOUNDER_ENV]).toBe(FOUNDER);
  expect(state.admitted).not.toContain(STRANGER);
});

describe("the stamp at open: 'founder' gives the invited player none, 'on' gives it (builder and form)", () => {
  it("the builder: no stamp at 'off' or 'founder', no field and no `universe` in the view; the research stamp at 'on'", async () => {
    for (const [universe, n] of [['off', 1], ['founder', 2]]) {
      state.universe = universe;
      const o = await openOwn('I think Arista Networks switches matter for AI data centers', `req-b-${n}`);
      expect('universe' in sessionDoc(o.session.sessionId), universe).toBe(false);
      expect('universe' in o.session, universe).toBe(false);
    }
    state.universe = 'on';
    const o = await openOwn('I think Arista Networks switches matter for AI data centers', 'req-b-3');
    expect(sessionDoc(o.session.sessionId).universe).toBe('research');
    expect(o.session.universe).toBe('research');
    // its first step runs on the research list: the one research rule in the prompt
    await build(o.session.sessionId, 1, 'map_segments', MAP());
    expect(state.turns.at(-1).system).toContain(RESEARCH_NAMES_RULE);
  });
  it("the form: on the game list at 'founder' (no stamp, the form's list 'game'); on the research list at 'on'", async () => {
    const a = await openForm(SENTENCE, 'req-f-1');
    expect(a.statusCode, JSON.stringify(a.body)).toBe(200);
    expect('universe' in sessionDoc(a.body.session.sessionId)).toBe(false);
    expect(a.body.form.list).toBe('game');
    state.universe = 'on';
    const b = await openForm(SENTENCE, 'req-f-2');
    expect(b.statusCode, JSON.stringify(b.body)).toBe(200);
    expect(sessionDoc(b.body.session.sessionId).universe).toBe('research');
    expect(b.body.session.universe).toBe('research');
    expect(b.body.form.list).toBe('research');
  });
  it("a story open (from a FantasyTimes story): no stamp at 'founder', the research stamp at 'on' (review C4)", async () => {
    const story = (n, recordId) => post({ action: 'open', requestId: `req-st-${n}`, entry: { kind: 'item', itemRef: { recordKind: 'fantasyTimesStories', recordId }, question: 'Which companies earn from the switch orders?' } });
    const a = await story(1, 'story-1');
    expect(a.statusCode, JSON.stringify(a.body)).toBe(200);
    expect('universe' in sessionDoc(a.body.session.sessionId)).toBe(false);
    state.universe = 'on';
    const b = await story(2, 'story-2');
    expect(b.statusCode, JSON.stringify(b.body)).toBe(200);
    expect(sessionDoc(b.body.session.sessionId).universe).toBe('research');
    // the story opened at 'founder', opened again at 'on': its live investigation answers, on the list it opened on
    const again = await story(3, 'story-1');
    expect([again.statusCode, again.body.existing, again.body.session.sessionId]).toEqual([200, true, a.body.session.sessionId]);
    expect('universe' in sessionDoc(a.body.session.sessionId)).toBe(false);
  });
  it("nothing changes for the founder: stamped at 'founder' and at 'on'", async () => {
    as(FOUNDER);
    for (const [universe, n] of [['founder', 1], ['on', 2]]) {
      state.universe = universe;
      const o = await openOwn('I think Arista Networks switches matter', `req-fo-${n}`);
      expect(sessionDoc(o.session.sessionId).universe, universe).toBe('research');
    }
  });
});

describe("at 'on', \"ANET\" and \"Arista Networks\" resolve to Arista Networks for the invited player", () => {
  it('the form, ticker-first: the whole input "ANET" or "Arista Networks" opens on Arista Networks as the choice', async () => {
    state.universe = 'on';
    for (const [text, n] of [['ANET', 1], ['Arista Networks', 2], ['$ANET', 3]]) {
      // the form's day holds two opens (rulings of 22 Dec 2026, answer 7): the third input is read on a cleared count
      if (n === 3) await state.db.collection('sharedResearchQuota').doc(state.user.uid).delete();
      const o = await openForm(text, `req-t-${n}`);
      expect(o.statusCode, `${text}: ${JSON.stringify(o.body)}`).toBe(200);
      expect(o.body.form.input, text).toEqual({ text, read: 'ticker', symbol: 'ANET' });
      expect(o.body.form.choice, text).toMatchObject({ symbol: 'ANET', by: 'ticker' });
      expect(o.body.form.list, text).toBe('research');
    }
  });
  it("the same inputs at 'founder' (the game list): \"ANET\" is refused as not on the list, \"Arista Networks\" is read as a sentence", async () => {
    const t = await openForm('ANET', 'req-g-1');
    expect([t.statusCode, t.body.error, t.body.reason]).toEqual([400, 'invalid_request', 'not_on_list']);
    const n = await openForm('Arista Networks', 'req-g-2');
    expect(n.statusCode, JSON.stringify(n.body)).toBe(200);
    expect(n.body.form.input).toEqual({ text: 'Arista Networks', read: 'sentence', symbol: null });
    expect(n.body.form.list).toBe('game');
  });
  it.each([
    ['"Arista Networks"', SENTENCE],
    ['"ANET"', SENTENCE_TICKER],
  ])('the form, %s inside a sentence: the model names Arista Networks (ANET) as paid, and the form keeps it as a candidate; on the game list it does not', async (_t, sentence) => {
    state.universe = 'on';
    const o = await openForm(sentence, 'req-s-1');
    expect(o.body.form.input.read).toBe('sentence');
    // the read ran on the session's own list: on the research list it names Arista Networks (review DWC-3)
    expect((await readAsIdea(o.body.session.sessionId)).body.form.route.named.map((n) => n.symbol)).toEqual(['ANET']);
    searched();
    state.turnQueue.push(FIND());
    const p1 = await stepForm(o.body.session.sessionId, 1);
    expect(p1.statusCode, JSON.stringify(p1.body)).toBe(200);
    expect(p1.body.form.list).toBe('research');
    expect(p1.body.form.candidates.map((c) => c.symbol)).toEqual(['ANET']);
    expect(p1.body.form.candidates[0].name).toMatch(/^Arista Networks/);
    // the step ran on the research list: its prompt carries the research rule, and the player's own words reach the
    // model as typed, "ANET" included (review C2, C3)
    expect(state.turns.at(-1).system).toContain(RESEARCH_NAMES_RULE);
    expect(state.turns.at(-1).user).toContain(`The player's words (their observation, not a fact): ${sentence}`);
    // the player taps Arista Networks: the choice is read on the research list (review C4); the step after it fails here
    expect(p1.body.form.next).toBe('choose');
    state.turnQueue.push({ ok: false, reason: 'error', attempts: 1, costUsd: 0, elapsedMs: 10 });
    const tap = await stepForm(o.body.session.sessionId, 3, { choice: { symbol: 'ANET' } });
    expect([tap.statusCode, tap.body.error, tap.body.reason], JSON.stringify(tap.body)).not.toEqual([400, 'invalid_intent', 'not_on_list']);
    // the choice was taken: the step after it ran (pass 2's fill) and failed only on the model's queued error
    expect([tap.statusCode, tap.body.error], JSON.stringify(tap.body)).toEqual([200, 'step_failed']);
    expect(tap.body.form.failedSteps.at(-1)).toMatchObject({ pass: 2, kind: 'fill' });
    // the same answer on a game-list form (opened at 'founder'): Arista Networks is not kept
    state.universe = 'founder';
    const g = await openForm(sentence, 'req-s-2');
    expect((await readAsIdea(g.body.session.sessionId, 101)).body.form.route.named).toEqual([]);
    searched();
    state.turnQueue.push(FIND());
    const q1 = await stepForm(g.body.session.sessionId, 2);
    expect(q1.statusCode, JSON.stringify(q1.body)).toBe(200);
    expect(q1.body.form.list).toBe('game');
    expect((q1.body.form.candidates ?? []).map((c) => c.symbol)).not.toContain('ANET');
    expect(state.turns.at(-1).system).not.toContain(RESEARCH_NAMES_RULE);
    // on the game list the player's "ANET" reaches the model masked, as before
    if (sentence === SENTENCE_TICKER) expect(state.turns.at(-1).user).toContain("(symbol not in the app's records)");
    else expect(state.turns.at(-1).user).toContain(`The player's words (their observation, not a fact): ${sentence}`);
  });
  it.each([
    ['by name alone (no symbol)', {}],
    ['by its symbol', { symbol: 'ANET' }],
  ])('the builder, %s: Arista Networks ends as a verified relationship carrying ANET, a supported company marked research', async (_t, how) => {
    state.universe = 'on';
    const o = await openOwn('I think Arista Networks switches matter for AI data centers', 'req-n-1');
    const id = o.session.sessionId;
    await mapped(id, 1);
    const r = await build(id, 2, 'find_names', ARISTA(how));
    expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
    expect(r.body.record.findings.find((f) => f.kind === 'relationship')).toMatchObject({ symbol: 'ANET', status: 'verified' });
    expect(r.body.companies.supported).toEqual([expect.objectContaining({ symbol: 'ANET', eligibility: 'research' })]);
    expect(r.body.companies.supported[0].name).toMatch(/^Arista Networks/);
    expect(r.body.storedRows.find((x) => x.symbol === 'ANET')).toMatchObject({ research: true, ranking: null });
  });
  it("the builder at 'founder' (the game list): the same answer leaves Arista Networks a lead, with no symbol", async () => {
    const o = await openOwn('I think Arista Networks switches matter for AI data centers', 'req-n-2');
    const id = o.session.sessionId;
    await mapped(id, 1);
    const r = await build(id, 2, 'find_names', ARISTA());
    expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
    expect(r.body.companies.supported).toEqual([]);
    expect(r.body.companies.leads).toEqual([expect.objectContaining({ name: 'Arista Networks', symbol: null })]);
  });
});

describe('a saved idea holding a research-only company is still refused by equip', () => {
  it("the invited player saves an idea with Arista Networks at 'on'; equip answers research_only_list and writes nothing", async () => {
    state.universe = 'on';
    const o = await openOwn('I think Arista Networks switches matter for AI data centers', 'req-e-1');
    const id = o.session.sessionId;
    let rev = o.thesis.rev;
    const step = async (n, goal, a) => { const r = await build(id, n, goal, a); expect(r.statusCode, JSON.stringify(r.body)).toBe(200); rev = r.body.thesis.rev; return r; };
    const tap = async (n, op, part, value) => { const r = await post({ action: 'card', sessionId: id, opId: opId(n), rev, op, part, ...(value === undefined ? {} : { value }) }); expect(r.statusCode, JSON.stringify(r.body)).toBe(200); rev = r.body.thesis.rev; return r; };
    await step(1, 'map_segments', MAP());
    await tap(1, 'set', 'segment', 'Data-center networking');
    await step(2, 'find_names', ARISTA());
    await tap(2, 'set', 'names', ['ANET']);
    await step(3, 'build_why', WHY());
    await tap(3, 'confirm', 'why');
    await tap(4, 'set', 'wrongIf', { option: 0, priceLines: [] });
    await tap(5, 'set', 'timeFrame', 'positional');
    const saved = await post({ action: 'adopt', sessionId: id, rev });
    expect(saved.statusCode, JSON.stringify(saved.body)).toBe(200);
    const stored = env.doc(`watchlists/${saved.body.watchlistId}`);
    expect(stored.tickers.map((t) => t.symbol)).toEqual(['ANET']);
    expect(stored.sourceSharedResearchSessionId).toBe(id);
    // the equip route, on the list exactly as the route stored it, for each loadout
    for (const loadout of ['league', 'baggerbomb', undefined]) {
      const agent = { ownerId: INVITED, archetype: 'contrarian', equippedWatchlistId: null, equippedWatchlistName: null, activeBattleId: null, settingsRev: 5 };
      const fx = makeLoadoutWriterDb({ agentDocs: { 'agent-2': agent }, watchlists: { [saved.body.watchlistId]: structuredClone(stored) }, groups: [] });
      state.db = fx.db;
      const before = JSON.stringify(fx.state.agentDocs);
      const { req, res: r } = makeReqRes({ agentId: 'agent-2', watchlistId: saved.body.watchlistId, ...(loadout === undefined ? {} : { loadout }) });
      await equipWatchlist(req, r);
      expect([r.statusCode, r.body.error], String(loadout)).toEqual([400, 'research_only_list']);
      expect(JSON.stringify(fx.state.agentDocs), String(loadout)).toBe(before);
    }
    expect(state.signalLogs).toEqual([]);
  });
});

describe('an investigation keeps the list it opened on when the switch moves', () => {
  it("a game-list builder opened at 'founder' keeps the game list after the switch moves to 'on': no stamp, no rule, Arista Networks a lead", async () => {
    const o = await openOwn('I think Arista Networks switches matter for AI data centers', 'req-k-1');
    const id = o.session.sessionId;
    state.universe = 'on';
    await mapped(id, 1);
    expect(state.turns.at(-1).system).not.toContain(RESEARCH_NAMES_RULE);
    const r = await build(id, 2, 'find_names', ARISTA());
    expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
    expect('universe' in r.body.session).toBe(false);
    expect('universe' in sessionDoc(id)).toBe(false);
    expect('storedRows' in r.body).toBe(false); // a research session's step answer alone carries its stored rows
    expect(r.body.companies.supported).toEqual([]);
    expect(r.body.companies.leads).toEqual([expect.objectContaining({ name: 'Arista Networks', symbol: null })]);
  });
  it("a game-list form opened at 'founder' keeps the game list after the switch moves to 'on', at its step and its read", async () => {
    const o = await openForm(SENTENCE, 'req-k-2');
    const id = o.body.session.sessionId;
    state.universe = 'on';
    searched();
    state.turnQueue.push(FIND());
    const p1 = await stepForm(id, 1);
    expect(p1.statusCode, JSON.stringify(p1.body)).toBe(200);
    expect(p1.body.form.list).toBe('game');
    expect((p1.body.form.candidates ?? []).map((c) => c.symbol)).not.toContain('ANET');
    // its step ran on the game list: no research rule in the prompt (review C3)
    expect(state.turns.at(-1).system).not.toContain(RESEARCH_NAMES_RULE);
    const read = await get({ sessionId: id });
    expect(read.statusCode, JSON.stringify(read.body)).toBe(200);
    expect(read.body.form.list).toBe('game');
    expect('universe' in sessionDoc(id)).toBe(false);
  });
  it("going back: a research investigation opened at 'on' keeps the research list when the switch moves back to 'founder'", async () => {
    state.universe = 'on';
    const o = await openOwn('I think Arista Networks switches matter for AI data centers', 'req-k-3');
    const id = o.session.sessionId;
    state.universe = 'founder';
    await mapped(id, 1);
    expect(state.turns.at(-1).system).toContain(RESEARCH_NAMES_RULE);
    const r = await build(id, 2, 'find_names', ARISTA());
    expect(r.body.session.universe).toBe('research');
    expect(r.body.companies.supported.map((c) => [c.symbol, c.eligibility])).toEqual([['ANET', 'research']]);
    // and a new one opened now is on the game list again
    const n = await openOwn('I think Arista Networks switches matter', 'req-k-4');
    expect('universe' in sessionDoc(n.session.sessionId)).toBe(false);
  });
});

describe('a player who is not admitted gets the same 404 at every value of the switch', () => {
  it.each(UNIVERSE_VALUES)("at '%s': the open, the form's open and the read answer 404 disabled; nothing is written, no model call", async (universe) => {
    state.universe = universe;
    as(STRANGER);
    const open = await post({ action: 'open', requestId: 'req-x-1', entry: { kind: 'observation', observation: 'I think Arista Networks switches matter' } });
    const form = await openForm('ANET', 'req-x-2');
    const read = await get({ sessionId: 'any' });
    for (const r of [open, form, read]) expect([r.statusCode, r.body]).toEqual([404, { error: 'disabled' }]);
    expect(sessionKeys()).toEqual([]);
    expect(state.turns).toEqual([]);
    expect(state.retrievals).toEqual([]);
  });
  it('the answers are the same at every value, and the same as with the investigation route off for everyone', async () => {
    as(STRANGER);
    const answers = [];
    for (const universe of UNIVERSE_VALUES) {
      state.universe = universe;
      const r = await openForm('ANET', `req-y-${universe}`);
      answers.push([r.statusCode, r.body]);
    }
    state.mode = 'off';
    const off = await openForm('ANET', 'req-y-off');
    expect(answers).toEqual(UNIVERSE_VALUES.map(() => [off.statusCode, off.body]));
  });
});
