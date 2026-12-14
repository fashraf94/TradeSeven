// api/forge/shared-research.form.route.test.js
//
// The research form, slice A (beta task 1.2) — THE FORM AT THE ROUTE, on the atomic in-memory Firestore double with the
// model, the search and the market reads as seams (no network). The switch (SHARED_RESEARCH_FORM_MODE) is read per
// request: off, the `form` action answers exactly as an unknown action; on, `op: 'open'` reads a ticker or a sentence
// and `op: 'step'` runs one step a request (ruling R2) — the replay, the choice, the step ceiling, a reply cut off at the
// cap, the form session kept apart from the ledger and the builder (ruling R3), and the GET read.

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { makeSrFirestore } from '../_utils/sharedResearch/__fixtures__/srFirestore.js';

const state = vi.hoisted(() => ({
  mode: 'on', builder: 'on', questions: 'on', form: 'allowlist', universe: 'off', allowlisted: true, user: { uid: 'u1' }, db: null,
  turns: [], turnQueue: [], retrievals: [], retrievalQueue: [], logs: [], closes: [], earnings: [], closeAnswer: null, earningsAnswer: null,
  logLate: false, companiesThrow: false,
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
vi.mock('../_utils/callRecords/mode.js', () => ({ isCockpitOwnerAllowlisted: () => state.allowlisted }));
vi.mock('../_utils/hypothesisRecords/gate.js', () => ({ hypothesisRecordsOnFor: () => true }));
vi.mock('../_utils/firebaseAdmin.js', () => ({ getFirebaseAdmin: () => state.db }));
vi.mock('../_utils/security.js', () => ({ applySecurityMiddleware: () => false }));
vi.mock('../_utils/authMiddleware.js', () => ({ requireAuth: async () => state.user }));
// `logLate`: the record lands a few milliseconds after the call, as a real write does, so a row can see whether the
// route waited for it (review B4)
vi.mock('../_utils/shadowLogger.js', () => ({ logConversation: async (r) => { if (state.logLate) await new Promise((t) => setTimeout(t, 20)); state.logs.push(r); return true; } }));
// `companiesThrow`: the companies read throws (review B4); otherwise the real module
vi.mock('../_utils/sharedResearch/companies.js', async (importOriginal) => {
  const real = await importOriginal();
  return { ...real, companiesOf: (...args) => { if (state.companiesThrow) throw new Error('test: the companies read failed'); return real.companiesOf(...args); } };
});
vi.mock('@vercel/functions', () => ({ waitUntil: (p) => p }));
vi.mock('../_utils/sharedResearch/modelTurn.js', async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    runTurn: async (args) => {
      state.turns.push(args);
      const next = state.turnQueue.shift();
      if (!next) throw new Error('test: no model answer queued');
      return typeof next === 'function' ? next(args) : next;
    },
  };
});
vi.mock('../_utils/sharedResearch/retrieval.js', async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    retrieve: async (args) => {
      state.retrievals.push(args);
      return state.retrievalQueue.shift() ?? { items: [], costDollars: 0, elapsedMs: 5, readAt: new Date().toISOString() };
    },
  };
});
vi.mock('../_utils/sharedResearch/formMarket.js', () => ({
  readLastClose: async (args) => { state.closes.push(args); return state.closeAnswer ?? { ok: true, close: 400, date: '2026-12-09' }; },
  readEarningsDates: async (args) => { state.earnings.push(args); return state.earningsAnswer ?? { ok: true, dates: {} }; },
}));

const { default: handler } = await import('./shared-research.js');
const { resetUidRateLimits } = await import('../_utils/sharedResearch/gate.js');
const { FORM_SCHEMAS } = await import('../_utils/sharedResearch/formSchema.js');
const { FORM_STEP_MAX, FORM_STEP_OUTPUT_TOKENS } = await import('../../src/constants/sharedResearch.js');

const UID = 'u1';
const AGENT = { ownerId: UID, name: 'Atlas', archetype: 'contrarian', loadouts: { baggerbomb: { archetype: 'momentum_chaser', book: null } } };
const seed = () => makeSrFirestore({ 'agents/agent-1': AGENT, 'peerRankings/DE': { ticker: 'DE', name: 'Deere & Company', sector: 'Industrials' } });
const res = () => { const r = { statusCode: null, body: null }; r.status = (c) => { r.statusCode = c; return r; }; r.json = (b) => { r.body = b; return r; }; r.setHeader = () => r; return r; };
const post = async (body) => { resetUidRateLimits(); const r = res(); await handler({ method: 'POST', headers: {}, query: {}, body }, r); return r; };
const get = async (query) => { resetUidRateLimits(); const r = res(); await handler({ method: 'GET', headers: {}, query, body: undefined }, r); return r; };
const turnOk = (output) => ({ ok: true, output, usage: { input: 8000, output: 900 }, model: 'claude-sonnet-5-5', attempts: 1, elapsedMs: 900, costUsd: 0.03, stopReason: 'end_turn' });
// beta task 1.5: a sentence form's first request is its read step (its own request, no search). These rows read the
// sentence as an idea first, so the steps that follow are main's, unchanged; the read's call is counted where a row
// counts calls
const READ_IDEA = () => ({ ok: true, output: { reading: 'idea', area: null, company: null, noneKind: null, plain: 'The player states a trend.' }, usage: { input: 300, output: 40 }, model: 'claude-sonnet-5-5', attempts: 1, elapsedMs: 400, costUsd: 0.001, stopReason: 'end_turn' });
const uuid = (n) => `9a8b7c6d-5e4f-4a3b-8c2d-${String(n).padStart(12, '0')}`;
let env;
const sessionDoc = (id) => env.doc(`sharedResearchSessions/${id}`);

const ITEMS = [1, 2, 3].map((index) => ({
  index, url: `https://news${index}.example.com/story-${index}`, title: `Story ${index}`, host: `news${index}.example.com`, publishedDate: '2026-12-01T00:00:00.000Z', highlights: [`Highlight ${index}`],
}));
const searched = () => state.retrievalQueue.push({ items: ITEMS, costDollars: 0.005, elapsedMs: 300, readAt: new Date().toISOString() });
const FILL = () => turnOk({
  findings: [
    { tempId: 't1', kind: 'earnings_fact', fact: 'Deere reported fiscal fourth-quarter sales down 11 percent.', symbol: 'DE', company: 'Deere', item: 1, date: null },
    { tempId: 't2', kind: 'coverage', fact: 'Caterpillar sells tractors and loaders that compete with Deere.', symbol: 'CAT', company: 'Caterpillar', item: 2, date: null },
    { tempId: 't3', kind: 'relationship', fact: 'Eaton supplies electrical parts to Deere.', symbol: 'ETN', company: 'Eaton', item: 3, date: null },
  ],
  question: "Will Deere's sales to farmers keep falling through next year?",
  fact: 't1',
  wrongIf: { text: "Deere's shares fall more than 15% from today's close", check: 'price', direction: 'falls', percent: 15, date: null, figure: null, refs: ['t1'] },
  peers: [
    { name: 'Caterpillar', symbol: 'CAT', relation: 'competitor', why: 'Caterpillar competes with Deere for machine buyers.', ref: 't2' },
    { name: 'Eaton', symbol: 'ETN', relation: 'supplier', why: 'Eaton supplies parts that go into Deere machines.', ref: 't3' },
  ],
  whatToCheck: "Whether Deere's orders from farmers keep falling.",
  plain: 'Deere reported lower sales.',
});
const FIND = () => turnOk({
  flow: { payers: [{ name: 'Microsoft', symbol: 'MSFT' }], bought: 'power gear for data centers', paid: [{ name: 'Eaton', symbol: 'ETN' }] },
  premise: { state: 'not_applicable', ref: null, line: 'This is a general trend.' },
  findings: [{ tempId: 't1', kind: 'relationship', fact: 'Eaton supplies switchgear to data center builders.', symbol: 'ETN', company: 'Eaton', item: 1, date: null }],
  candidates: [{ name: 'Eaton', symbol: 'ETN', role: 'Supplier', sells: 'Eaton sells switchgear that data center builders pay for.', ifRight: 'gains', link: 't1' }],
  context: [],
  plain: 'Eaton is paid for the power gear.',
});

const openForm = async (text, requestId = 'req-form-1') => post({ action: 'form', op: 'open', requestId, text });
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
    mode: 'on', builder: 'on', questions: 'on', form: 'allowlist', universe: 'off', allowlisted: true, user: { uid: UID }, db: env.db,
    turns: [], turnQueue: [], retrievals: [], retrievalQueue: [], logs: [], closes: [], earnings: [], closeAnswer: null, earningsAnswer: null,
    logLate: false, companiesThrow: false,
  });
});

describe('the switch (rule 3, §2.4)', () => {
  it.each([
    ['off', { form: 'off' }],
    ['on, but the player is not on the allowlist', { allowlisted: false }],
    ['an unknown value', { form: 'on' }],
  ])('%s: the form action answers exactly as an unknown action does, and nothing is written', async (_, over) => {
    Object.assign(state, over);
    const unknown = await post({ action: 'bogus', op: 'open', requestId: 'r-1', text: 'DE' });
    const form = await post({ action: 'form', op: 'open', requestId: 'r-1', text: 'DE' });
    expect(form.statusCode).toBe(unknown.statusCode);
    expect(form.body).toEqual(unknown.body);
    expect(form.statusCode).toBe(400);
    expect([...env.store.keys()].filter((k) => k.startsWith('sharedResearchSessions/'))).toEqual([]);
    expect(state.turns).toEqual([]);
  });
  it('the switch off changes nothing on the builder: the same open answers the same, switch off or on', async () => {
    const open = async (form) => {
      env = seed();
      Object.assign(state, { db: env.db, form });
      const r = await post({ action: 'open', requestId: 'req-own-1', entry: { kind: 'observation', observation: 'I think Corning glass matters for AI data centers' } });
      expect(r.statusCode).toBe(200);
      return JSON.stringify(r.body).replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, 'ID').replace(/\d{4}-\d{2}-\d{2}T[\d:.]+Z/g, 'T');
    };
    expect(await open('off')).toBe(await open('allowlist'));
  });
});

describe('open (§2.1: ticker-first or a sentence)', () => {
  it('a named ticker opens a form session at pass 2, the stock chosen by the ticker; a retried open finds it', async () => {
    const r = await openForm('DE');
    expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
    expect(r.body.form).toMatchObject({ schema: 'research-form/v1', input: { text: 'DE', read: 'ticker', symbol: 'DE' }, list: 'game', pass: 2, next: 'step', state: 'running' });
    expect(r.body.form.choice).toEqual({ symbol: 'DE', name: 'Deere & Company', by: 'ticker', fromContext: false });
    expect(r.body.next).toBe('step');
    const stored = sessionDoc(r.body.session.sessionId);
    expect(stored).toMatchObject({ shape: 'form', stepBudget: FORM_STEP_MAX });
    expect(stored.thesis).toBeUndefined(); // the form sets nothing on the builder's card
    const again = await openForm('DE');
    expect(again.body.session.sessionId).toBe(r.body.session.sessionId);
    expect(again.body.replay).toBe(true);
    expect(state.turns).toEqual([]);
  });
  it('a ticker off the session\'s list stops before any call, at no cost', async () => {
    const r = await openForm('TSM');
    expect(r.statusCode).toBe(400);
    expect(r.body).toMatchObject({ error: 'invalid_request', reason: 'not_on_list', word: 'TSM' });
    expect(state.turns).toEqual([]);
    expect(state.retrievals).toEqual([]);
  });
  it('on a research session, a research-list ticker is ticker-first', async () => {
    state.universe = 'on';
    const r = await openForm('TSM');
    expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
    expect(r.body.form).toMatchObject({ list: 'research', input: { read: 'ticker', symbol: 'TSM' }, pass: 2 });
  });
  it('a sentence opens at pass 1', async () => {
    const r = await openForm('Data centers are running short of power.');
    expect(r.body.form).toMatchObject({ input: { read: 'sentence', symbol: null }, pass: 1, choice: null, next: 'step' });
  });
});

describe('a step a request (ruling R2)', () => {
  it('a ticker form fills in one step: one search, one capped model call, the market reads by code, complete', async () => {
    const o = await openForm('DE');
    searched();
    state.turnQueue.push(FILL());
    const r = await stepForm(o.body.session.sessionId, 1);
    expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
    expect(state.turns).toHaveLength(1);
    expect(state.turns[0].schema).toBe(FORM_SCHEMAS.fill);
    expect(state.turns[0].maxOutputTokens).toBe(FORM_STEP_OUTPUT_TOKENS);
    expect(state.retrievals).toHaveLength(1);
    expect(state.closes.map((c) => c.symbol)).toEqual(['DE']);
    expect(state.earnings[0].symbols).toEqual(['DE', 'CAT', 'ETN']);
    expect(r.body.form).toMatchObject({ state: 'complete', next: 'done', stepsUsed: 1, searches: 1 });
    expect(r.body.form.fields.wrongIf.value).toMatchObject({ close: 400, level: 340 });
    expect(r.body.form.steps[0]).toMatchObject({ pass: 2, kind: 'fill', searched: true, calls: 1, costUsd: 0.035 });
    // the record holds this step's findings, and the session's exchange the agent's own words
    const s = sessionDoc(o.body.session.sessionId);
    expect(s.exchanges.at(-1)).toMatchObject({ who: 'partner', kind: 'step', text: 'Deere reported lower sales.', intent: 'form' });
    // a further step is refused before any call is counted
    const done = await stepForm(o.body.session.sessionId, 2);
    expect(done.statusCode).toBe(400);
    expect(done.body).toMatchObject({ error: 'invalid_intent', reason: 'form_done' });
    expect(state.turns).toHaveLength(1);
  });
  it('a retried request with the same step id finds the step it started: no second call', async () => {
    const o = await openForm('DE');
    searched();
    state.turnQueue.push(FILL());
    const first = await stepForm(o.body.session.sessionId, 1);
    const again = await stepForm(o.body.session.sessionId, 1);
    expect(again.statusCode).toBe(200);
    expect(again.body.replay).toBe(true);
    expect(again.body.form).toEqual(first.body.form);
    expect(state.turns).toHaveLength(1);
  });
  it('a reply cut off at the cap fails its step: nothing lands, the step can run again', async () => {
    const o = await openForm('DE');
    searched();
    state.turnQueue.push({ ok: false, reason: 'output_cut_off', usage: { input: 8000, output: 2000 }, model: 'claude-sonnet-5-5', attempts: 1, elapsedMs: 900, costUsd: 0.04, stopReason: 'max_tokens' });
    const r = await stepForm(o.body.session.sessionId, 1);
    expect(r.statusCode).toBe(200);
    expect(r.body).toMatchObject({ error: 'step_failed', reason: 'output_cut_off' });
    // no step used, but its search and its cost stay on the form
    expect(r.body.form).toMatchObject({ stepsUsed: 0, steps: [], searches: 1, costUsd: 0.045 });
    expect(r.body.form.failedSteps).toEqual([expect.objectContaining({ stepId: uuid(1), kind: 'fill', searched: true, calls: 1, failed: 'output_cut_off', costUsd: 0.045 })]);
    expect(sessionDoc(o.body.session.sessionId).stepsUsed ?? 0).toBe(0);
  });
  it('the founder\'s answer to Q1: two failed steps end the form incomplete, their searches and costs kept (ruling R1); a third step is refused before any search or call', async () => {
    const o = await openForm('DE');
    const id = o.body.session.sessionId;
    const cut = { ok: false, reason: 'output_cut_off', usage: { input: 8000, output: 2000 }, model: 'claude-sonnet-5-5', attempts: 1, elapsedMs: 900, costUsd: 0.04, stopReason: 'max_tokens' };
    for (const n of [1, 1]) { // the same id re-run: each re-run searched again
      searched();
      state.turnQueue.push(cut);
      const r = await stepForm(id, n);
      expect(r.body.reason).toBe('output_cut_off');
    }
    const f = sessionDoc(id).form;
    expect(f).toMatchObject({ searches: 2, stepsUsed: 0, state: 'incomplete', next: 'done', costUsd: 0.09 });
    expect(f.failedSteps).toHaveLength(2);
    expect(Object.values(f.fields).map((x) => [x.state, x.reason])).toEqual(Array(5).fill(['not_verified', 'Two steps of this form failed, so it stopped here.']));
    const r = await stepForm(id, 2);
    expect(r.body).toMatchObject({ error: 'invalid_intent', reason: 'form_done' });
    expect([state.retrievals.length, state.turns.length]).toEqual([2, 2]);
  });
  it('one failed step leaves the form running: the next step runs (a failed step uses no step)', async () => {
    const o = await openForm('DE');
    const id = o.body.session.sessionId;
    searched();
    state.turnQueue.push({ ok: false, reason: 'output_cut_off', usage: { input: 8000, output: 2000 }, model: 'claude-sonnet-5-5', attempts: 1, elapsedMs: 900, costUsd: 0.04, stopReason: 'max_tokens' });
    expect((await stepForm(id, 1)).body.reason).toBe('output_cut_off');
    expect(sessionDoc(id).form).toMatchObject({ state: 'running', next: 'step', stepsUsed: 0, searches: 1 });
    searched();
    state.turnQueue.push(FILL());
    const r = await stepForm(id, 2);
    expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
    expect(r.body.form).toMatchObject({ stepsUsed: 1, searches: 2 });
  });
  it('review B2, under Q1: on a sentence, two failed finds end the form incomplete; a third step is refused before any search or call', async () => {
    const o = await openForm('Data centers are running short of power.');
    const id = o.body.session.sessionId;
    await readAsIdea(id);
    const cut = { ok: false, reason: 'output_cut_off', usage: { input: 8000, output: 2000 }, model: 'claude-sonnet-5-5', attempts: 1, elapsedMs: 900, costUsd: 0.04, stopReason: 'max_tokens' };
    for (const n of [1, 2]) {
      searched();
      state.turnQueue.push(cut);
      expect((await stepForm(id, n)).body.reason).toBe('output_cut_off');
    }
    const f = sessionDoc(id).form;
    expect(f).toMatchObject({ searches: 2, stepsUsed: 0, state: 'incomplete', next: 'done' });
    expect(Object.values(f.fields).map((x) => x.state)).toEqual(Array(5).fill('not_verified'));
    const r = await stepForm(id, 3);
    expect(r.body).toMatchObject({ error: 'invalid_intent', reason: 'form_done' });
    expect([state.retrievals.length, state.turns.length]).toEqual([2, 3]); // the read's call, then the two finds
  });
  it('review B1, under Q1: a candidate waiting for its link, its searches spent by two failed link attempts, turns to context (searches spent); the form ends incomplete, never stuck', async () => {
    const o = await openForm('Data centers are running short of power.');
    const id = o.body.session.sessionId;
    await readAsIdea(id);
    const cut = { ok: false, reason: 'output_cut_off', usage: { input: 8000, output: 2000 }, model: 'claude-sonnet-5-5', attempts: 1, elapsedMs: 900, costUsd: 0.04, stopReason: 'max_tokens' };
    searched();
    const find = FIND();
    find.output.candidates[0].link = 'nope';
    state.turnQueue.push(find);
    const p1 = await stepForm(id, 1);
    expect(p1.body.form).toMatchObject({ next: 'step', searches: 1 });
    expect(p1.body.form.pending.map((p) => p.symbol)).toEqual(['ETN']);
    searched();
    state.turnQueue.push(cut);
    expect((await stepForm(id, 2)).body.reason).toBe('output_cut_off');
    // one failed link attempt: still waiting, the link step can run again
    expect(sessionDoc(id).form).toMatchObject({ searches: 2, next: 'step', state: 'running' });
    searched();
    state.turnQueue.push(cut);
    expect((await stepForm(id, 3)).body.reason).toBe('output_cut_off');
    const f = sessionDoc(id).form;
    expect(f).toMatchObject({ searches: 3, next: 'done', pending: [], state: 'incomplete' });
    expect(f.context.find((c) => c.symbol === 'ETN')).toMatchObject({ reason: 'unsupported', detail: 'searches_spent' });
    expect((await stepForm(id, 4)).body).toMatchObject({ error: 'invalid_intent', reason: 'form_done' });
    expect([state.retrievals.length, state.turns.length]).toEqual([3, 4]); // the read's call, then three
  });
  it('pass 1, then the choice: without one the step is refused at no cost; the agent\'s choice is the first candidate', async () => {
    const o = await openForm('Data centers are running short of power.');
    const id = o.body.session.sessionId;
    await readAsIdea(id);
    searched();
    state.turnQueue.push(FIND());
    const p1 = await stepForm(id, 1);
    expect(p1.statusCode, JSON.stringify(p1.body)).toBe(200);
    expect(p1.body.form.candidates.map((c) => c.symbol)).toEqual(['ETN']);
    expect(p1.body.form.context.map((c) => [c.symbol, c.reason])).toEqual([['MSFT', 'payer']]);
    expect(p1.body.next).toBe('choose');
    expect(state.retrievals[0].focus).toMatch(/^who gets paid if this is right/);
    const none = await stepForm(id, 2);
    expect(none.body).toMatchObject({ error: 'invalid_intent', reason: 'choice_needed' });
    expect(state.turns).toHaveLength(2); // the read's call and the find's
    searched();
    state.turnQueue.push(FILL());
    const p2 = await stepForm(id, 3, { choice: { agent: true } });
    expect(p2.statusCode, JSON.stringify(p2.body)).toBe(200);
    expect(p2.body.form.choice).toEqual({ symbol: 'ETN', name: 'Eaton Corporation PLC', by: 'agent', fromContext: false });
    expect(p2.body.form.pass).toBe(2);
  });
  it('the player may pick a context name: recorded as the player\'s', async () => {
    const o = await openForm('Data centers are running short of power.');
    const id = o.body.session.sessionId;
    await readAsIdea(id);
    searched();
    state.turnQueue.push(FIND());
    await stepForm(id, 1);
    searched();
    state.turnQueue.push(FILL());
    const r = await stepForm(id, 2, { choice: { symbol: 'MSFT' } });
    expect(r.body.form.choice).toEqual({ symbol: 'MSFT', name: 'Microsoft Corporation', by: 'player', fromContext: true });
  });
  it('the step ceiling: a form session\'s budget is six steps, and a seventh is refused before any call', async () => {
    const o = await openForm('DE');
    const id = o.body.session.sessionId;
    const s = sessionDoc(id);
    env.store.set(`sharedResearchSessions/${id}`, { ...s, stepsUsed: FORM_STEP_MAX, form: { ...s.form, stepsUsed: FORM_STEP_MAX } });
    const r = await stepForm(id, 1);
    expect(r.statusCode).toBe(409);
    expect(r.body.error).toBe('budget_spent');
    expect(state.turns).toEqual([]);
  });
});

describe('the second repair round at the route (review R6-3)', () => {
  it('a sells line removed whole, its link a fact longer than a line: the fact is the line, the form goes on, and the stored finding holds it whole', async () => {
    const o = await openForm('Data centers are running short of power.');
    const id = o.body.session.sessionId;
    await readAsIdea(id);
    searched();
    const fact = 'Eaton supplies switchgear, transformers and power distribution gear to the builders of large data centers across the United States, Europe and Asia, and it ships that gear to them on long supply contracts that its biggest buyers sign and renew with it each year.';
    expect(fact.length).toBeGreaterThan(250);
    state.turnQueue.push(turnOk({
      flow: { payers: [{ name: 'Microsoft', symbol: 'MSFT' }], bought: 'power gear for data centers', paid: [{ name: 'Eaton', symbol: 'ETN' }] },
      premise: { state: 'not_applicable', ref: null, line: 'This is a general trend.' },
      findings: [{ tempId: 't1', kind: 'relationship', fact, symbol: 'ETN', company: 'Eaton', item: 1, date: null }],
      candidates: [{ name: 'Eaton', symbol: 'ETN', role: 'Supplier', sells: 'Eaton sells switchgear, 47 percent of what data center builders buy.', ifRight: 'gains', link: 't1' }],
      context: [],
      plain: 'Eaton is paid for the power gear.',
    }));
    const p1 = await stepForm(id, 1);
    expect(p1.statusCode, JSON.stringify(p1.body)).toBe(200);
    expect(p1.body.next).toBe('choose');
    // the line is the link finding's own stored fact without its role (the server may have named the company first),
    // whole; the candidate's finding holds it whole after the candidate's role
    const facts = (env.doc(`researchWork/sr_${id}`)?.findings ?? []).map((f) => f.fact);
    const link = facts.find((f) => f.startsWith('Other · ') && f.includes(fact));
    expect(link).toBeTruthy();
    const line = link.slice('Other · '.length);
    expect(p1.body.form.candidates[0]).toMatchObject({ symbol: 'ETN', sells: line, sellsReplaced: true, sellsRemoved: ['unsupported_number'] });
    expect(facts).toContain(`Supplier · ${line}`);
  });
});

describe('a form session stays apart (ruling R3)', () => {
  it('the ledger step and the builder step refuse it; GET reads its form', async () => {
    const o = await openForm('DE');
    const id = o.body.session.sessionId;
    const ledger = await post({ action: 'step', sessionId: id, stepId: uuid(9), intent: 'next' });
    expect(ledger.statusCode).toBe(400);
    expect(ledger.body).toMatchObject({ error: 'invalid_intent', reason: 'shape' });
    const builder = await post({ action: 'step', sessionId: id, stepId: uuid(8), intent: 'build', goal: 'map_segments' });
    expect(builder.statusCode).toBe(400);
    expect(builder.body).toMatchObject({ error: 'invalid_intent', reason: 'shape' });
    const read = await get({ sessionId: id });
    expect(read.statusCode).toBe(200);
    expect(read.body.form).toEqual(o.body.form);
    expect(read.body.thesis).toBeUndefined();
    expect(state.turns).toEqual([]);
  });
  it('a builder session is refused by the form step', async () => {
    const b = await post({ action: 'open', requestId: 'req-own-2', entry: { kind: 'observation', observation: 'I think Corning glass matters for AI data centers' } });
    const r = await stepForm(b.body.session.sessionId, 1);
    expect(r.statusCode).toBe(400);
    expect(r.body).toMatchObject({ error: 'invalid_intent', reason: 'shape' });
  });
});

// ── the planted-bug battery at f3da41b3: a row for each bug that survived (docs/audits/20261210_RESEARCH_FORM_A_BUILD_REVIEW.md) ──

describe('the rows the planted-bug battery asked for', () => {
  it('a step records every attempt its model call made, answered or failed (review B8)', async () => {
    const o = await openForm('DE');
    const id = o.body.session.sessionId;
    searched();
    state.turnQueue.push({ ok: false, reason: 'output_cut_off', usage: { input: 8000, output: 2000 }, model: 'claude-sonnet-5-5', attempts: 2, elapsedMs: 900, costUsd: 0.04, stopReason: 'max_tokens' });
    expect((await stepForm(id, 1)).body.reason).toBe('output_cut_off');
    searched();
    state.turnQueue.push({ ...FILL(), attempts: 2 });
    const r = await stepForm(id, 2);
    expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
    expect(r.body.form.failedSteps).toMatchObject([{ calls: 2 }]);
    expect(r.body.form.steps).toMatchObject([{ calls: 2 }]);
  });
  it('a throw reading the companies after a saved step still settles the call\'s record before the answer goes (review B4)', async () => {
    const o = await openForm('DE');
    searched();
    state.logLate = true;
    state.turnQueue.push(() => { state.companiesThrow = true; return FILL(); }); // the throw comes after the step is saved
    const r = await stepForm(o.body.session.sessionId, 1);
    expect(r.statusCode).toBe(500);
    expect(sessionDoc(o.body.session.sessionId).form.stepsUsed).toBe(1);
    expect(state.logs.filter((l) => l.intent === 'form')).toMatchObject([{ outcome: 'completion' }]);
  });
  it('the earnings read starts today and covers the next 15 sessions', async () => {
    const { etDateOf } = await import('../_utils/sharedResearch/session.js');
    const { sessionAfter } = await import('../_utils/sharedResearch/formSchedule.js');
    const { FORM_EARNINGS_LOOKAHEAD_SESSIONS } = await import('../../src/constants/sharedResearch.js');
    const o = await openForm('DE');
    searched();
    state.turnQueue.push(FILL());
    expect((await stepForm(o.body.session.sessionId, 1)).statusCode).toBe(200);
    const { from, to } = state.earnings[0];
    expect(from).toBe(etDateOf(new Date().toISOString()));
    const through = sessionAfter(from, FORM_EARNINGS_LOOKAHEAD_SESSIONS);
    expect([typeof through, to >= through], `${from} to ${to}, the 15th session ${through}`).toEqual(['string', true]);
  });
});
