// api/forge/shared-research.planOff.golden.test.js
//
// Beta task 2.1, the plan file, session 2 (the founder's "go" of 16 Dec 2026; the build prompt's rule 4): with the
// research form's switch off, the `plan` action answers exactly as an unknown action does, and every other answer, read,
// write and stored document is what it was on main.
//
// THE GOLDEN IS WRITTEN BY THIS FILE ON MAIN'S CODE: first at c68aae5d (which holds pull requests 1185, 1186 and 1187),
// before any session 2 code existed; then again, after the build review asked for more (headers, log lines, key order,
// actions sent as arrays, reads by GET), on an LF archive of main at 4db16cc7 with only this file dropped in. Every entry
// of the first golden came out byte for byte the same in the second.
//   GENERATE_PLAN_OFF_GOLDEN=1 npx vitest run api/forge/shared-research.planOff.golden.test.js
// On main there is no `plan` action, so every `plan` request below answered as an unknown action there.
//
// The run: with the switch admitting the player, two ticker forms are opened and completed through the real route (the
// model and the search as fixed seams), and a plan for the first is put in the store by hand, with its counter and a
// stranger's plan, as if the switch had been on before. Then the switch is turned off and every request below is sent:
// the `plan` action's four operations and malformed ones, the form's own action, an unknown action, and the two reads.
// Then the reads by GET, the two main already had and three that name a plan. Compared with the golden, key by key and
// in key order (as JSON text): every answer, the headers each request set, the lines each one logged, every read and
// write the requests made, and every stored document at the end. A last row, with no golden, sends more requests than
// the per-player limit allows and finds the `plan` action limited on the same request as an unknown action.
//
// The runs that compare:
//   - the switch 'off';
//   - the switch 'allowlist', for a player who is not on the allowlist;
//   - the switch 'off', on a database that throws when it is touched at all: the `plan` and `form` requests answer as
//     on the golden, so they made no read.
//
// Beta task 2.2, session 2 (the event record; ruling Q-E of 16 Dec 2026): the setup's two forms, run with the switch on,
// now write their entries to the event record, which main never had. So the stored documents are compared WITHOUT the
// record's documents (their keys under IDEA_EVENTS_COLLECTION), and a row of its own finds that the setup wrote some and
// the requests with the switch off wrote none, not one entry read or written. The golden file stays main's.
//
// Beta task 2.3, session 2 (the player's ledger): the setup's two steps, run with the switch on, now reserve and settle
// on the player's ledger, which main never had. Its documents (every key under 'playerSpend': the ledger, its
// operations, the refusal counts and the master switch) are left out of `docs` the same way, and a row of its own finds
// that the setup wrote the ledger and two settled operations, and that with the switch off not one of those documents
// was read or written (the go's item 8: a golden row).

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
const { IDEA_EVENTS_COLLECTION } = await import('../_utils/ideaEvents/model.js');
/** A document of the event record (beta task 2.2, session 2), which the golden's `docs` leaves out (ruling Q-E). */
const isEventKey = (key) => key.startsWith(`${IDEA_EVENTS_COLLECTION}/`);
/** A document of the player's ledger, its refusal counts or its switch (beta task 2.3, session 2): left out the same way. */
const isSpendKey = (key) => key.startsWith('playerSpend');
const isGoldenKey = (key) => !isEventKey(key) && !isSpendKey(key);
/**
 * A finished form's stored row (plans from a direction, session 2: `planRow` on the form's session), which the setup's
 * two forms each write with the switch on. Left out of the golden's `docs` the same way: held apart (`rows`), then
 * taken out of each session before the comparison. The golden file stays main's.
 */
const storedRowsOf = (env) => Object.fromEntries([...env.store.keys()].sort()
  .filter((k) => k.startsWith('sharedResearchSessions/') && Object.hasOwn(env.doc(k) ?? {}, 'planRow')).map((k) => [k, env.doc(k).planRow]));
const lessStoredRow = (doc) => { if (!doc || !Object.hasOwn(doc, 'planRow')) return doc; const rest = { ...doc }; delete rest.planRow; return rest; };
const isNightKey = (key) => key.startsWith('dailyRiskFacts');

const GOLDEN = new URL('./__fixtures__/planOff.main.json', import.meta.url);
const NOW = '2026-12-16T19:00:00.000Z';
const UID = 'u1';
const AGENT = { ownerId: UID, name: 'Atlas', archetype: 'contrarian', loadouts: { baggerbomb: { archetype: 'momentum_chaser', book: null } } };
const res = () => {
  const r = { statusCode: null, body: null, headers: [] };
  r.status = (c) => { r.statusCode = c; return r; };
  r.json = (b) => { r.body = b; return r; };
  r.setHeader = (k, v) => { r.headers.push([k, v]); return r; };
  return r;
};
/** The headers each request set and the lines it logged, by request name (filled by `send`). */
let seen = { headers: {}, logs: {} };
const LOG_METHODS = ['log', 'info', 'warn', 'error', 'debug'];
async function send(name, method, payload, { reset = true } = {}) {
  if (reset) resetUidRateLimits();
  const lines = [];
  const spies = LOG_METHODS.map((m) => vi.spyOn(console, m).mockImplementation((...args) => { lines.push([m, args.map((a) => (a instanceof Error ? a.message : a))]); }));
  const r = res();
  try {
    await handler(method === 'post' ? { method: 'POST', headers: {}, query: {}, body: payload } : { method: 'GET', headers: {}, query: payload, body: undefined }, r);
  } finally { for (const s of spies) s.mockRestore(); }
  if (name) { seen.headers[name] = r.headers; seen.logs[name] = lines; }
  return { status: r.statusCode, body: r.body };
}
const post = (body) => send(null, 'post', body);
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
  ['plan, the action sent as an array', 'post', { action: ['plan'], op: 'list' }],
  ['form, the action sent as an array', 'post', { action: ['form'], op: 'open', requestId: 'req-off-2', text: 'DE' }],
];
/** The reads by GET after the requests: the two main already had, then three that name a plan. */
const GETS = (a) => [
  ['GET the session', { sessionId: a }],
  ['GET the open list', { list: 'open' }],
  ['GET a plan by its id', { planId: a }],
  ['GET a list of plans', { list: 'plans' }],
  ['GET a stranger\'s plan as a session', { sessionId: STRANGER_PLAN }],
];
/** The keys the golden holds; `headers` and `logs` were added by the second golden. */
const KEYS = ['ids', 'answers', 'headers', 'logs', 'actionReads', 'actionWrites', 'docs'];
/** Equal to the golden: as values (a readable diff), then as JSON text (key order too). */
function expectGolden(now, g) {
  for (const k of KEYS) {
    expect(now[k], k).toEqual(g[k]);
    expect(JSON.stringify(now[k]), `${k}, as JSON text`).toBe(JSON.stringify(g[k]));
  }
}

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
  // saved before 24 Dec 2026, as the golden holds it: with the words' first version (words.js is at its second since), and
  // without the archetype a plan keeps since 25 Dec 2026: the one stamped on the form's session, checked here and taken out
  const { archetype, ...made } = built.plan;
  expect(archetype).toBe(AGENT.archetype);
  const before = { ...made, wordsVersion: 1 };
  env.store.set(`ideaPlans/${a}`, before);
  env.store.set(`ideaPlanIndex/${UID}`, { userId: UID, following: [a], updatedAt: NOW });
  env.store.set(`ideaPlans/${STRANGER_PLAN}`, { ...before, planId: STRANGER_PLAN, userId: 'u2', source: { ...before.source, sessionId: STRANGER_PLAN } });
  Object.assign(state, { form, allowlisted });
  seen = { headers: {}, logs: {} };
  const eventsAtSetup = [...env.store.keys()].filter(isEventKey).sort();
  const eventDocsAtSetup = JSON.stringify(eventsAtSetup.map((k) => env.doc(k)));
  const spendAtSetup = [...env.store.keys()].filter(isSpendKey).sort();
  const spendDocsAtSetup = JSON.stringify(spendAtSetup.map((k) => env.doc(k)));
  const rowsAtSetup = JSON.parse(JSON.stringify(storedRowsOf(env)));
  const reads0 = env.reads.length;
  const writes0 = env.writes.length;
  const answers = {};
  for (const [name, method, body] of REQUESTS(a, b)) answers[name] = await send(name, method, body);
  const actionReads = env.reads.slice(reads0);
  const actionWrites = env.writes.slice(writes0);
  for (const [name, query] of GETS(a)) answers[name] = await send(name, 'get', query);
  const docs = Object.fromEntries([...env.store.keys()].filter(isGoldenKey).sort().map((k) => [k, lessStoredRow(env.doc(k))]));
  // the stored rows, apart from the golden: what the setup wrote, and what the requests and reads did to them
  const rows = {
    atSetup: rowsAtSetup, atEnd: JSON.parse(JSON.stringify(storedRowsOf(env))),
    nightsTouched: [...env.reads.slice(reads0), ...env.writes.slice(writes0)].filter(([, path]) => typeof path === 'string' && isNightKey(path)),
    sessions: [a, b].map((id) => `sharedResearchSessions/${id}`).sort(),
  };
  const eventsAtEnd = [...env.store.keys()].filter(isEventKey).sort();
  // the event record, apart from the golden: what the setup wrote, and what the requests and reads did to it
  const events = {
    atSetup: eventsAtSetup, atEnd: eventsAtEnd, docsUnchanged: JSON.stringify(eventsAtEnd.map((k) => env.doc(k))) === eventDocsAtSetup,
    touched: [...env.reads.slice(reads0), ...env.writes.slice(writes0)].filter(([, path]) => typeof path === 'string' && path.startsWith(IDEA_EVENTS_COLLECTION)),
  };
  // the player's ledger, apart from the golden in the same way
  const spendAtEnd = [...env.store.keys()].filter(isSpendKey).sort();
  const spend = {
    atSetup: spendAtSetup, atEnd: spendAtEnd, docsUnchanged: JSON.stringify(spendAtEnd.map((k) => env.doc(k))) === spendDocsAtSetup,
    setupDocs: JSON.parse(spendDocsAtSetup),
    touched: [...env.reads.slice(reads0), ...env.writes.slice(writes0)].filter(([, path]) => typeof path === 'string' && isSpendKey(path)),
  };
  return { ...JSON.parse(JSON.stringify({ ids: { a, b }, answers, headers: seen.headers, logs: seen.logs, actionReads, actionWrites, docs })), events, spend, rows };
}

/** The same requests on a database that throws when touched (the setup's forms are not needed: no request reaches one). */
async function runUntouchable() {
  Object.assign(state, { form: 'off', allowlisted: true });
  state.db = new Proxy({}, { get(_, key) { throw new Error(`test: the route touched the database (${String(key)})`); } });
  const answers = {};
  seen = { headers: {}, logs: {} };
  for (const [name, method, body] of REQUESTS('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000009')) answers[name] = await send(name, method, body);
  return JSON.parse(JSON.stringify({ answers, headers: seen.headers, logs: seen.logs }));
}

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(NOW)); });
afterEach(() => { vi.useRealTimers(); Object.assign(state, { form: 'allowlist', allowlisted: true }); });

describe('the switch off (rule 4): the plan action answers as an unknown action, and nothing else moves', () => {
  it('the golden is a real run: two forms completed, a plan stored, every request refused as unknown, nothing read or written', async () => {
    const { events, spend, rows, ...now } = await runAll(); // the event record (ruling Q-E), the ledger and the stored rows are not the golden's
    expect(Object.keys(rows.atSetup)).toEqual(rows.sessions);
    expect(spend.atSetup.length).toBeGreaterThan(0);
    expect(events.atSetup.length).toBeGreaterThan(0);
    if (process.env.GENERATE_PLAN_OFF_GOLDEN === '1') writeFileSync(GOLDEN, `${JSON.stringify(now, null, 2)}\n`);
    const g = JSON.parse(readFileSync(GOLDEN, 'utf8'));
    expect(g.docs[`ideaPlans/${g.ids.a}`]).toMatchObject({ schema: 'fantasytrades.plan/1', status: 'following', rev: 1 });
    expect(g.docs[`sharedResearchSessions/${g.ids.b}`].form).toMatchObject({ state: 'complete', next: 'done' });
    const unknown = g.answers['an unknown action'];
    expect(unknown).toEqual({ status: 400, body: { error: 'invalid_request', message: 'That request could not be read. Try again.' } });
    for (const [name] of REQUESTS(g.ids.a, g.ids.b)) {
      expect(g.answers[name], name).toEqual(unknown);
      expect(JSON.stringify(g.answers[name]), name).toBe(JSON.stringify(unknown));
      expect(g.headers[name], name).toEqual(g.headers['an unknown action']);
      expect(g.logs[name], name).toEqual([]);
    }
    expect(g.headers['an unknown action']).toEqual([['Cache-Control', 'no-store']]);
    expect(g.actionReads).toEqual([]);
    expect(g.actionWrites).toEqual([]);
    expect(g.answers['GET the session'].status).toBe(200);
    expect(g.answers['GET the open list'].status).toBe(200);
    // the reads that name a plan: none is a read of one on main (a plan is read by POST alone, and only with the switch on)
    for (const [name] of GETS(g.ids.a).slice(2)) expect(JSON.stringify(g.answers[name]), name).not.toContain('fantasytrades.plan/1');
  });
  it("the switch 'off': equal to the golden, key by key and in key order", async () => {
    const { events, spend, ...now } = await runAll({ form: 'off' });
    expectGolden(now, JSON.parse(readFileSync(GOLDEN, 'utf8')));
  });
  it("the switch 'allowlist', for a player not on the allowlist: equal to the golden", async () => {
    const { events, spend, ...now } = await runAll({ form: 'allowlist', allowlisted: false });
    expectGolden(now, JSON.parse(readFileSync(GOLDEN, 'utf8')));
  });
  it.each([
    ['off', true],
    ['allowlist', false],
  ])("the event record (beta task 2.2, session 2): the setup wrote entries; with the switch '%s' (on the allowlist: %s) nothing was read or written there", async (form, allowlisted) => {
    const { events } = await runAll({ form, allowlisted });
    // the setup's two ticker forms, with the switch on: opened, chosen by ticker, one step, ended complete (not vacuous)
    expect(events.atSetup).toHaveLength(8);
    expect(events.atEnd).toEqual(events.atSetup);
    expect(events.docsUnchanged).toBe(true);
    expect(events.touched).toEqual([]);
  });
  it.each([
    ['off', true],
    ['allowlist', false],
  ])("the player's ledger (beta task 2.3, session 2): the setup reserved and settled its two steps; with the switch '%s' (on the allowlist: %s) no ledger, operation, count or switch document was read or written", async (form, allowlisted) => {
    const { spend } = await runAll({ form, allowlisted });
    // the setup's two ticker forms, one step each, with the switch on: the ledger and two operations, both settled; no
    // switch document (missing means running) and no refusal count (nothing was refused). Not vacuous.
    expect(spend.atSetup).toHaveLength(3);
    expect(spend.atSetup[0]).toBe(`playerSpend/${UID}`);
    for (const key of spend.atSetup.slice(1)) {
      expect(key).toMatch(new RegExp(`^playerSpend/${UID}/ops/form-[0-9a-f]{64}$`));
      expect(spend.setupDocs[spend.atSetup.indexOf(key)]).toMatchObject({ line: 'research_forms', closedBy: 'settle' });
    }
    expect(spend.setupDocs[0].current.lines.research_forms.reservations).toBe(2);
    expect(spend.setupDocs[0].open).toEqual({});
    expect(spend.atEnd).toEqual(spend.atSetup);
    expect(spend.docsUnchanged).toBe(true);
    expect(spend.touched).toEqual([]);
  });
  it.each([
    ['off', true],
    ['allowlist', false],
  ])("a finished form's stored row (plans from a direction, session 2): the setup's two forms each wrote one; with the switch '%s' (on the allowlist: %s) none was written or changed, and no nightly fact was read", async (form, allowlisted) => {
    const { rows } = await runAll({ form, allowlisted });
    // the setup's two ticker forms, finished with the switch on: one row each (not vacuous)
    expect(Object.keys(rows.atSetup)).toEqual(rows.sessions);
    for (const row of Object.values(rows.atSetup)) expect(row).toMatchObject({ schema: 'plan-row/v1', lead: 'research', symbol: 'DE', day: '2026-12-16' });
    expect(rows.atEnd).toEqual(rows.atSetup);
    expect(rows.nightsTouched).toEqual([]);
  });
  it('on a database that throws when touched, every plan and form request answers as on the golden: no read was made', async () => {
    const now = await runUntouchable();
    const g = JSON.parse(readFileSync(GOLDEN, 'utf8'));
    for (const [name] of REQUESTS(g.ids.a, g.ids.b)) {
      expect(JSON.stringify(now.answers[name]), name).toBe(JSON.stringify(g.answers[name]));
      expect(now.headers[name], name).toEqual(g.headers[name]);
      expect(now.logs[name], name).toEqual(g.logs[name]);
    }
  });
  it.each([
    ['off', true],
    ['allowlist', false],
  ])("the per-player limit (switch '%s', on the allowlist: %s): the plan action is limited on the same request as an unknown action", async (form, allowlisted) => {
    Object.assign(state, { form, allowlisted });
    state.db = new Proxy({}, { get(_, key) { throw new Error(`test: the route touched the database (${String(key)})`); } });
    const { RATE_LIMITS } = await import('../_utils/sharedResearch/gate.js');
    const run = async (body) => {
      resetUidRateLimits();
      const out = [];
      for (let i = 0; i < RATE_LIMITS.POST.limit + 2; i += 1) out.push(await send(null, 'post', body, { reset: false }));
      return out;
    };
    const unknown = await run({ action: 'nope' });
    expect(unknown.map((r) => r.status)).toEqual([...Array(RATE_LIMITS.POST.limit).fill(400), 429, 429]);
    for (const body of [{ action: 'plan', op: 'list' }, { action: 'plan', op: 'save', sessionId: MISSING }, { action: 'form', op: 'open', requestId: 'r', text: 'DE' }]) {
      expect(JSON.stringify(await run(body)), JSON.stringify(body)).toBe(JSON.stringify(unknown));
    }
  });
});
