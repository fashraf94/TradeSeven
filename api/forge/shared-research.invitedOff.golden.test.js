// api/forge/shared-research.invitedOff.golden.test.js
//
// Beta task 2.4, invited players and privacy (the build prompt's rule 3; the go of 18 Dec 2026, "Standing rules"): with
// SHARED_RESEARCH_FORM_MODE 'off', and INVITED_PLAYER_UIDS unset, empty or naming a player, every answer, header, log
// line, read, write and stored document is byte for byte main's. A player on the invited list alone is answered exactly
// as a player on no list (404 disabled, before any read), and the founder, on the cockpit list, is answered exactly as on
// main whatever the invited list holds (a uid on both lists keeps the founder's path: ruling R1).
//
// THE GOLDEN IS WRITTEN BY THIS FILE ON MAIN'S CODE: an LF archive of main at e6f06d0cb (pull request 1198 merged), with
// only this file dropped in. On main there is no invited list, so INVITED_PLAYER_UIDS changes nothing there.
//   GENERATE_INVITED_OFF_GOLDEN=1 npx vitest run api/forge/shared-research.invitedOff.golden.test.js
//
// The run: with the form's switch on, the founder opens and completes one ticker form through the real route (the model
// and the search as fixed seams), and a plan for it is put in the store by hand. Then the switch is set as each run says,
// and the same requests are sent by the founder (u1) and by a player on the invited list alone (u2): every older action,
// the notice, the form's and the plan's actions, an unknown action, and the reads by GET (the open list, Explore, the
// founder's form, a missing id, a malformed id and a reserved one). Compared with the golden, key by key and in key order
// (as JSON text): every answer, the headers each request set, the lines each one logged, every read and write the requests
// made, and every stored document at the end.
//
// What the compared requests reach (the review's IPD-6): with the form's switch off, every POST the founder sends here
// is refused with a 400 (`frame` and `open` refuse their words, `step` its direction, and every other action, the
// form's, the plan's and the notice's among them, answers `invalid_request`), so the requests write nothing and the
// writes compared are none; the stored documents compared are the setup's, written with the switch on. Held elsewhere,
// by main's unchanged goldens and the older route tests: the older actions' successes with the five questions' switch
// off (shared-research.questionsOff.golden.test.js), and the founder's reads and the plan's refusals with the form's
// switch off (shared-research.planOff.golden.test.js).
//
// The runs that compare (each against the same golden):
//   - the switch 'off', the invited list unset;
//   - the switch 'off', the invited list naming u2;
//   - the switch 'off', the invited list naming u1 and u2 (u1 on both lists);
//   - the switch 'off', the invited list empty;
//   - the switch 'allowlist', the invited list unset: u2 is on no list, so u2's answers are the golden's (the founder's,
//     with the switch on, are not compared: the open list then leaves out a finished form, ruling R10);
//   - the switch 'allowlist', the invited list malformed: it admits nobody, so u2's answers are the golden's.

import { readFileSync, writeFileSync } from 'node:fs';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { makeSrFirestore } from '../_utils/sharedResearch/__fixtures__/srFirestore.js';

const state = vi.hoisted(() => ({
  mode: 'allowlist', builder: 'on', questions: 'on', form: 'allowlist', universe: 'off', cockpit: ['u1'], user: { uid: 'u1' }, db: null, ids: 0,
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
// the cockpit's list, as production reads it for both gates (the route's admission and idea records)
vi.mock('../_utils/callRecords/mode.js', () => ({ isCockpitOwnerAllowlisted: (uid) => state.cockpit.includes(uid) }));
vi.mock('../_utils/hypothesisRecords/gate.js', () => ({ hypothesisRecordsOnFor: (uid) => state.cockpit.includes(uid) }));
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

const GOLDEN = new URL('./__fixtures__/invitedOff.main.json', import.meta.url);
const INVITED_ENV = 'INVITED_PLAYER_UIDS';
const NOW = '2026-12-18T19:00:00.000Z';
const FOUNDER = 'u1';
const INVITED = 'u2';
const AGENTS = {
  'agents/agent-1': { ownerId: FOUNDER, name: 'Atlas', archetype: 'contrarian', loadouts: { baggerbomb: { archetype: 'momentum_chaser', book: null } } },
  'agents/agent-2': { ownerId: INVITED, name: 'Orion', archetype: 'contrarian', loadouts: { baggerbomb: { archetype: 'momentum_chaser', book: null } } },
};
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
async function send(name, uid, method, payload) {
  resetUidRateLimits();
  state.user = { uid };
  const lines = [];
  const spies = LOG_METHODS.map((m) => vi.spyOn(console, m).mockImplementation((...args) => { lines.push([m, args.map((a) => (a instanceof Error ? a.message : a))]); }));
  const r = res();
  try {
    await handler(method === 'post' ? { method: 'POST', headers: {}, query: {}, body: payload } : { method: 'GET', headers: {}, query: payload, body: undefined }, r);
  } finally { for (const s of spies) s.mockRestore(); }
  if (name) { seen.headers[name] = r.headers; seen.logs[name] = lines; }
  return { status: r.statusCode, body: r.body };
}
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
const MISSING = '11111111-2222-4333-8444-555555555555';

/** The founder's ticker form, opened and completed through the real route with the switch on. */
async function completedForm() {
  const o = await send(null, FOUNDER, 'post', { action: 'form', op: 'open', requestId: 'req-a', text: 'DE' });
  expect(o.status, JSON.stringify(o.body)).toBe(200);
  state.retrievalQueue.push({ items: ITEMS, costDollars: 0.005, elapsedMs: 300, readAt: new Date().toISOString() });
  state.turnQueue.push(FILL());
  const s = await send(null, FOUNDER, 'post', { action: 'form', op: 'step', sessionId: o.body.session.sessionId, stepId: step(1) });
  expect(s.status, JSON.stringify(s.body)).toBe(200);
  expect(s.body.form).toMatchObject({ state: 'complete', next: 'done' });
  return o.body.session.sessionId;
}

/** Every request each player sends, in order (`a`: the founder's completed form, which is also the plan's id). */
const REQUESTS = (a) => [
  ['frame', 'post', { action: 'frame', requestId: 'req-f', text: 'Deere and farm sales' }],
  ['open', 'post', { action: 'open', requestId: 'req-o', entry: { kind: 'observation', text: 'Deere' } }],
  ['step', 'post', { action: 'step', sessionId: a, stepId: step(5), intent: 'direction' }],
  ['close', 'post', { action: 'close', sessionId: MISSING, reason: 'done' }],
  ['adopt', 'post', { action: 'adopt', sessionId: MISSING }],
  ['card', 'post', { action: 'card', sessionId: MISSING }],
  ['question', 'post', { action: 'question', sessionId: MISSING }],
  ['notice accept', 'post', { action: 'notice', op: 'accept', version: 1 }],
  ['notice, no op', 'post', { action: 'notice' }],
  ['form open', 'post', { action: 'form', op: 'open', requestId: 'req-x', text: 'DE' }],
  ['form step, the founder\'s form', 'post', { action: 'form', op: 'step', sessionId: a, stepId: step(9) }],
  ['form step, a reserved id', 'post', { action: 'form', op: 'step', sessionId: '__x__', stepId: step(9) }],
  ['form step, a malformed id', 'post', { action: 'form', op: 'step', sessionId: 'not an id!', stepId: step(9) }],
  ['plan list', 'post', { action: 'plan', op: 'list' }],
  ['plan save', 'post', { action: 'plan', op: 'save', sessionId: a }],
  ['plan read', 'post', { action: 'plan', op: 'read', planId: a }],
  ['plan read, missing', 'post', { action: 'plan', op: 'read', planId: MISSING }],
  ['plan stop', 'post', { action: 'plan', op: 'stop', planId: a, rev: 1 }],
  ['an unknown action', 'post', { action: 'nope' }],
  ['no action', 'post', {}],
  ['GET the open list', 'get', { list: 'open' }],
  ['GET Explore', 'get', { list: 'explore' }],
  ['GET the founder\'s form', 'get', { sessionId: a }],
  ['GET a missing id', 'get', { sessionId: MISSING }],
  ['GET a malformed id', 'get', { sessionId: 'not an id!' }],
  ['GET a reserved id', 'get', { sessionId: '__x__' }],
  ['GET with no id', 'get', {}],
];
const PLAYERS = [['founder', FOUNDER], ['invited', INVITED]];
/** The keys the golden holds. */
const KEYS = ['ids', 'answers', 'headers', 'logs', 'actionReads', 'actionWrites', 'docs'];
/** Equal to the golden: as values (a readable diff), then as JSON text (key order too). */
function expectGolden(now, g, { only = null } = {}) {
  for (const k of KEYS) {
    if (only && ['actionReads', 'actionWrites', 'docs'].includes(k)) continue;
    const pick = (v) => (only && ['answers', 'headers', 'logs'].includes(k)
      ? Object.fromEntries(Object.entries(v).filter(([name]) => name.startsWith(`${only} `))) : v);
    expect(pick(now[k]), k).toEqual(pick(g[k]));
    expect(JSON.stringify(pick(now[k])), `${k}, as JSON text`).toBe(JSON.stringify(pick(g[k])));
  }
  // one player alone: the golden's reads and writes are both players', so here none is the bar (refused before any read)
  if (only) {
    expect(now.actionReads, 'actionReads').toEqual([]);
    expect(now.actionWrites, 'actionWrites').toEqual([]);
  }
}

/** The setup with the switch on, then every request with the switch and the invited list as given. */
async function runAll({ form = 'off', invited = undefined, players = PLAYERS } = {}) {
  Object.assign(state, { mode: 'allowlist', form: 'allowlist', cockpit: [FOUNDER], ids: 0, turnQueue: [], retrievalQueue: [] });
  delete process.env[INVITED_ENV];
  const env = makeSrFirestore({ ...AGENTS, 'peerRankings/DE': { ticker: 'DE', name: 'Deere & Company', sector: 'Industrials' } });
  state.db = env.db;
  const a = await completedForm();
  const session = env.doc(`sharedResearchSessions/${a}`);
  const built = planOf({ session, record: env.doc(`researchWork/${session.researchWorkId}`), userId: FOUNDER, nowIso: NOW });
  expect(built.ok).toBe(true);
  // saved before 24 Dec 2026, as the golden holds it: with the words' first version (words.js is at its second since), and
  // without the archetype a plan keeps since 25 Dec 2026: the one stamped on the form's session, checked here and taken out
  const { archetype, ...made } = built.plan;
  expect(archetype).toBe(AGENTS['agents/agent-1'].archetype);
  env.store.set(`ideaPlans/${a}`, { ...made, wordsVersion: 1 });
  env.store.set(`ideaPlanIndex/${FOUNDER}`, { userId: FOUNDER, following: [a], updatedAt: NOW });
  const rowsAtSetup = { [`sharedResearchSessions/${a}`]: env.doc(`sharedResearchSessions/${a}`).planRow };
  state.form = form;
  if (invited !== undefined) process.env[INVITED_ENV] = invited;
  seen = { headers: {}, logs: {} };
  const reads0 = env.reads.length;
  const writes0 = env.writes.length;
  const answers = {};
  for (const [who, uid] of players) {
    for (const [name, method, body] of REQUESTS(a)) answers[`${who} ${name}`] = await send(`${who} ${name}`, uid, method, body);
  }
  const actionReads = env.reads.slice(reads0);
  const actionWrites = env.writes.slice(writes0);
  // A finished form's stored row (plans from a direction, session 2: `planRow` on the form's session), which the
  // setup's form writes with the switch on, is not the golden's: held apart (`rows`), then taken out of its session
  // before the comparison. The golden file stays main's.
  const rowsAtEnd = Object.fromEntries([...env.store.keys()].sort()
    .filter((k) => k.startsWith('sharedResearchSessions/') && Object.hasOwn(env.doc(k) ?? {}, 'planRow')).map((k) => [k, env.doc(k).planRow]));
  const lessStoredRow = (doc) => { if (!doc || !Object.hasOwn(doc, 'planRow')) return doc; const rest = { ...doc }; delete rest.planRow; return rest; };
  const docs = Object.fromEntries([...env.store.keys()].sort().map((k) => [k, lessStoredRow(env.doc(k))]));
  const rows = {
    atSetup: rowsAtSetup, atEnd: rowsAtEnd,
    nightsTouched: [...actionReads, ...actionWrites].filter(([, path]) => typeof path === 'string' && path.startsWith('dailyRiskFacts')),
  };
  return JSON.parse(JSON.stringify({ ids: { a }, answers, headers: seen.headers, logs: seen.logs, actionReads, actionWrites, docs, rows }));
}

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(NOW)); });
afterEach(() => { vi.useRealTimers(); delete process.env[INVITED_ENV]; Object.assign(state, { form: 'allowlist', cockpit: [FOUNDER] }); });

describe('the invited list with the switch off (rule 3): every answer, read, write and stored document as on main', () => {
  it('the golden is a real run: a form completed, a plan stored, the invited player refused before any read', async () => {
    const { rows, ...now } = await runAll(); // the stored row is not the golden's
    // the setup's form, finished with the switch on, wrote its row; the requests neither changed it nor read a nightly fact
    expect(rows.atSetup[`sharedResearchSessions/${now.ids.a}`]).toMatchObject({ schema: 'plan-row/v1', lead: 'research', symbol: 'DE' });
    expect(rows.atEnd).toEqual(rows.atSetup);
    expect(rows.nightsTouched).toEqual([]);
    if (process.env.GENERATE_INVITED_OFF_GOLDEN === '1') writeFileSync(GOLDEN, `${JSON.stringify(now, null, 2)}\n`);
    const g = JSON.parse(readFileSync(GOLDEN, 'utf8'));
    expect(g.docs[`ideaPlans/${g.ids.a}`]).toMatchObject({ schema: 'fantasytrades.plan/1', status: 'following', rev: 1 });
    expect(g.docs[`sharedResearchSessions/${g.ids.a}`].form).toMatchObject({ state: 'complete', next: 'done' });
    // the player on the invited list alone: every request answered 404 disabled, as a player on no list
    for (const [name] of REQUESTS(g.ids.a)) {
      expect(g.answers[`invited ${name}`], name).toEqual({ status: 404, body: { error: 'disabled' } });
      expect(g.logs[`invited ${name}`], name).toEqual([]);
    }
    // the founder's reads answer (not vacuous): the form and the open list
    expect(g.answers['founder GET the founder\'s form'].status).toBe(200);
    expect(g.answers['founder GET the open list'].status).toBe(200);
    expect(g.answers['founder GET the open list'].body.open.map((r) => r.sessionId)).toEqual([g.ids.a]);
    expect(g.answers['founder notice accept']).toEqual({ status: 400, body: { error: 'invalid_request', message: 'That request could not be read. Try again.' } });
  });
  it.each([
    ['unset', undefined],
    ['naming the invited player', INVITED],
    ['naming the founder and the invited player', `${FOUNDER},${INVITED}`],
    ['empty', ''],
  ])("the switch 'off', the invited list %s: equal to the golden, key by key and in key order", async (_, invited) => {
    const now = await runAll({ form: 'off', invited });
    expectGolden(now, JSON.parse(readFileSync(GOLDEN, 'utf8')));
    // the stored row, apart from the golden: as the setup wrote it, and no nightly fact read
    expect(Object.keys(now.rows.atSetup)).toEqual([`sharedResearchSessions/${now.ids.a}`]);
    expect(now.rows.atEnd).toEqual(now.rows.atSetup);
    expect(now.rows.nightsTouched).toEqual([]);
  });
  it.each([
    ['unset', undefined],
    ['malformed (admits nobody)', `${INVITED};${FOUNDER}`],
    ['malformed by one entry (admits nobody)', `${INVITED},not a uid!`],
  ])("the switch 'allowlist', the invited list %s: the invited player's answers equal the golden's", async (_, invited) => {
    expectGolden(await runAll({ form: 'allowlist', invited, players: [['invited', INVITED]] }), JSON.parse(readFileSync(GOLDEN, 'utf8')), { only: 'invited' });
  });
});
