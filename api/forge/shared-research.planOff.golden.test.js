// api/forge/shared-research.planOff.golden.test.js
//
// Beta task 2.1, the plan file, session 2 (the founder's "go" of 16 Dec 2026; the build prompt's rule 4): with the
// research form's switch off, the `plan` action answers exactly as an unknown action does, and every other answer, read,
// write and stored document is what it was on main.
//
// THE GOLDEN WAS WRITTEN BY THIS FILE AT MAIN'S TIP (c68aae5d, which holds pull requests 1185, 1186 and 1187), before
// any session 2 code existed:
//   GENERATE_PLAN_OFF_GOLDEN=1 npx vitest run api/forge/shared-research.planOff.golden.test.js
// On main there is no `plan` action, so every `plan` request below answered as an unknown action there.
//
// The run: with the switch admitting the player, two ticker forms are opened and completed through the real route (the
// model and the search as fixed seams), and a plan for the first is put in the store by hand, with its counter and a
// stranger's plan, as if the switch had been on before. Then the switch is turned off and every request below is sent:
// the `plan` action's four operations and malformed ones, the form's own action, an unknown action, and the two reads.
// Compared with the golden, key by key: every answer, every read and write those requests made, and every stored
// document at the end.
//
// The runs that compare:
//   - the switch 'off';
//   - the switch 'allowlist', for a player who is not on the allowlist;
//   - the switch 'off', on a database that throws when it is touched at all: the `plan` and `form` requests answer as
//     on the golden, so they made no read.

import { readFileSync, writeFileSync } from 'node:fs';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { makeSrFirestore } from '../_utils/sharedResearch/__fixtures__/srFirestore.js';

const state = vi.hoisted(() => ({
  mode: 'on', builder: 'on', questions: 'on', form: 'allowlist', universe: 'off', allowlisted: true, user: { uid: 'u1' }, db: null, ids: 0,
  turnQueue: [], retrievalQueue: [],
}));
vi.mock('node:crypto', async (importOriginal) => {
  const real = await importOriginal();
  return { ...real, randomUUID: () => `00000000-0000-4000-8000-${String(++state.ids).padStart(12, '0')}` };
});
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
vi.mock('../_utils/shadowLogger.js', () => ({ logConversation: async () => true }));
vi.mock('@vercel/functions', () => ({ waitUntil: (p) => p }));
vi.mock('../_utils/sharedResearch/modelTurn.js', async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    runTurn: async () => {
      const next = state.turnQueue.shift();
      if (!next) throw new Error('test: no model answer queued');
      return next;
    },
  };
});
vi.mock('../_utils/sharedResearch/retrieval.js', async (importOriginal) => {
  const real = await importOriginal();
  return { ...real, retrieve: async () => state.retrievalQueue.shift() ?? { items: [], costDollars: 0, elapsedMs: 5, readAt: new Date().toISOString() } };
});
vi.mock('../_utils/sharedResearch/formMarket.js', () => ({
  readLastClose: async () => ({ ok: true, close: 400, date: '2026-12-09' }),
  readEarningsDates: async () => ({ ok: true, dates: {} }),
}));

const { default: handler } = await import('./shared-research.js');
const { resetUidRateLimits } = await import('../_utils/sharedResearch/gate.js');
const { planOf } = await import('../_utils/ideaPlans/model.js');

const GOLDEN = new URL('./__fixtures__/planOff.main.json', import.meta.url);
const NOW = '2026-12-16T19:00:00.000Z';
const UID = 'u1';
const AGENT = { ownerId: UID, name: 'Atlas', archetype: 'contrarian', loadouts: { baggerbomb: { archetype: 'momentum_chaser', book: null } } };
const res = () => { const r = { statusCode: null, body: null }; r.status = (c) => { r.statusCode = c; return r; }; r.json = (b) => { r.body = b; return r; }; r.setHeader = () => r; return r; };
const post = async (body) => { resetUidRateLimits(); const r = res(); await handler({ method: 'POST', headers: {}, query: {}, body }, r); return { status: r.statusCode, body: r.body }; };
const get = async (query) => { resetUidRateLimits(); const r = res(); await handler({ method: 'GET', headers: {}, query, body: undefined }, r); return { status: r.statusCode, body: r.body }; };
const turnOk = (output) => ({ ok: true, output, usage: { input: 8000, output: 900 }, model: 'claude-sonnet-5-5', attempts: 1, elapsedMs: 900, costUsd: 0.03, stopReason: 'end_turn' });
const ITEMS = [1, 2, 3].map((index) => ({
  index, url: `https://news${index}.example.com/story-${index}`, title: `Story ${index}`, host: `news${index}.example.com`, publishedDate: '2026-12-01T00:00:00.000Z', highlights: [`Highlight ${index}`],
}));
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
const step = (n) => `9a8b7c6d-5e4f-4a3b-8c2d-${String(n).padStart(12, '0')}`;
const STRANGER_PLAN = '7e6d5c4b-3a29-4180-9f7e-6d5c4b3a2918';
const MISSING = '11111111-2222-4333-8444-555555555555';

/** A ticker form opened and completed through the real route, with the switch admitting the player. */
async function completedForm(requestId, n) {
  const o = await post({ action: 'form', op: 'open', requestId, text: 'DE' });
  state.retrievalQueue.push({ items: ITEMS, costDollars: 0.005, elapsedMs: 300, readAt: new Date().toISOString() });
  state.turnQueue.push(FILL());
  const s = await post({ action: 'form', op: 'step', sessionId: o.body.session.sessionId, stepId: step(n) });
  expect(s.status, JSON.stringify(s.body)).toBe(200);
  expect(s.body.form).toMatchObject({ state: 'complete', next: 'done' });
  return o.body.session.sessionId;
}

/** Every request the switch-off run sends, in order (`a` and `b`: the two completed forms). */
const REQUESTS = (a, b) => [
  ['plan save, a form with a plan', 'post', { action: 'plan', op: 'save', sessionId: a }],
  ['plan save, a form with no plan', 'post', { action: 'plan', op: 'save', sessionId: b }],
  ['plan save, an id that is no session', 'post', { action: 'plan', op: 'save', sessionId: MISSING }],
  ['plan save, no id', 'post', { action: 'plan', op: 'save' }],
  ['plan list', 'post', { action: 'plan', op: 'list' }],
  ['plan read, the player\'s own', 'post', { action: 'plan', op: 'read', planId: a }],
  ['plan read, a stranger\'s', 'post', { action: 'plan', op: 'read', planId: STRANGER_PLAN }],
  ['plan read, missing', 'post', { action: 'plan', op: 'read', planId: MISSING }],
  ['plan stop, the right rev', 'post', { action: 'plan', op: 'stop', planId: a, rev: 1 }],
  ['plan stop, a stale rev', 'post', { action: 'plan', op: 'stop', planId: a, rev: 7 }],
  ['plan, a player id in the body', 'post', { action: 'plan', op: 'list', uid: 'u2', userId: 'u2' }],
  ['plan, no op', 'post', { action: 'plan' }],
  ['plan, an unknown op', 'post', { action: 'plan', op: 'nope' }],
  ['form open', 'post', { action: 'form', op: 'open', requestId: 'req-off-1', text: 'DE' }],
  ['form step', 'post', { action: 'form', op: 'step', sessionId: b, stepId: step(9) }],
  ['an unknown action', 'post', { action: 'nope' }],
  ['no action', 'post', {}],
];

/** The setup with the switch on, then every request with the switch as `form` / `allowlisted` say. */
async function runAll({ form = 'off', allowlisted = true } = {}) {
  Object.assign(state, { form: 'allowlist', allowlisted: true, ids: 0, turnQueue: [], retrievalQueue: [] });
  const env = makeSrFirestore({ 'agents/agent-1': AGENT, 'peerRankings/DE': { ticker: 'DE', name: 'Deere & Company', sector: 'Industrials' } });
  state.db = env.db;
  const a = await completedForm('req-a', 1);
  const b = await completedForm('req-b', 2);
  // a plan for `a`, its counter, and a stranger's plan, as if the switch had been on before
  const session = env.doc(`sharedResearchSessions/${a}`);
  const built = planOf({ session, record: env.doc(`researchWork/${session.researchWorkId}`), userId: UID, nowIso: NOW });
  expect(built.ok).toBe(true);
  env.store.set(`ideaPlans/${a}`, built.plan);
  env.store.set(`ideaPlanIndex/${UID}`, { userId: UID, following: [a], updatedAt: NOW });
  env.store.set(`ideaPlans/${STRANGER_PLAN}`, { ...built.plan, planId: STRANGER_PLAN, userId: 'u2', source: { ...built.plan.source, sessionId: STRANGER_PLAN } });
  Object.assign(state, { form, allowlisted });
  const reads0 = env.reads.length;
  const writes0 = env.writes.length;
  const answers = {};
  for (const [name, method, body] of REQUESTS(a, b)) answers[name] = method === 'post' ? await post(body) : await get(body);
  const actionReads = env.reads.slice(reads0);
  const actionWrites = env.writes.slice(writes0);
  answers['GET the session'] = await get({ sessionId: a });
  answers['GET the open list'] = await get({ list: 'open' });
  const docs = Object.fromEntries([...env.store.keys()].sort().map((k) => [k, env.doc(k)]));
  return JSON.parse(JSON.stringify({ ids: { a, b }, answers, actionReads, actionWrites, docs }));
}

/** The same requests on a database that throws when touched (the setup's forms are not needed: no request reaches one). */
async function runUntouchable() {
  Object.assign(state, { form: 'off', allowlisted: true });
  state.db = new Proxy({}, { get(_, key) { throw new Error(`test: the route touched the database (${String(key)})`); } });
  const answers = {};
  for (const [name, method, body] of REQUESTS('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000009')) answers[name] = method === 'post' ? await post(body) : await get(body);
  return JSON.parse(JSON.stringify(answers));
}

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(NOW)); });
afterEach(() => { vi.useRealTimers(); Object.assign(state, { form: 'allowlist', allowlisted: true }); });

describe('the switch off (rule 4): the plan action answers as an unknown action, and nothing else moves', () => {
  it('the golden is a real run: two forms completed, a plan stored, every request refused as unknown, nothing read or written', async () => {
    const now = await runAll();
    if (process.env.GENERATE_PLAN_OFF_GOLDEN === '1') writeFileSync(GOLDEN, `${JSON.stringify(now, null, 2)}\n`);
    const g = JSON.parse(readFileSync(GOLDEN, 'utf8'));
    expect(g.docs[`ideaPlans/${g.ids.a}`]).toMatchObject({ schema: 'fantasytrades.plan/1', status: 'following', rev: 1 });
    expect(g.docs[`sharedResearchSessions/${g.ids.b}`].form).toMatchObject({ state: 'complete', next: 'done' });
    const unknown = g.answers['an unknown action'];
    expect(unknown).toEqual({ status: 400, body: { error: 'invalid_request', message: 'That request could not be read. Try again.' } });
    for (const [name] of REQUESTS(g.ids.a, g.ids.b)) expect(g.answers[name], name).toEqual(unknown);
    expect(g.actionReads).toEqual([]);
    expect(g.actionWrites).toEqual([]);
    expect(g.answers['GET the session'].status).toBe(200);
    expect(g.answers['GET the open list'].status).toBe(200);
  });
  it("the switch 'off': equal to the golden, key by key", async () => {
    const now = await runAll({ form: 'off' });
    const g = JSON.parse(readFileSync(GOLDEN, 'utf8'));
    for (const k of ['ids', 'answers', 'actionReads', 'actionWrites', 'docs']) expect(now[k], k).toEqual(g[k]);
  });
  it("the switch 'allowlist', for a player not on the allowlist: equal to the golden", async () => {
    const now = await runAll({ form: 'allowlist', allowlisted: false });
    const g = JSON.parse(readFileSync(GOLDEN, 'utf8'));
    for (const k of ['ids', 'answers', 'actionReads', 'actionWrites', 'docs']) expect(now[k], k).toEqual(g[k]);
  });
  it('on a database that throws when touched, every plan and form request answers as on the golden: no read was made', async () => {
    const answers = await runUntouchable();
    const g = JSON.parse(readFileSync(GOLDEN, 'utf8'));
    for (const [name] of REQUESTS(g.ids.a, g.ids.b)) expect(answers[name], name).toEqual(g.answers[name]);
  });
});
