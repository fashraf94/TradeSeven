// api/forge/shared-research.plan.route.test.js
//
// The plan file at the route (beta task 2.1, session 2), on the atomic in-memory Firestore double, the switch admitting
// the player, the model and the search as seams (the plan's own requests make neither):
//   - save, list, read and stop, from a form the route itself completed; the frozen research is the form the player saw;
//   - each refusal with its status and its fixed line, read by copy.js from PLAN_REFUSAL_LINES (no line written twice);
//   - rule 6: the player's id is the verified token's, never a body field; a stranger's plan answers as a missing one,
//     whole answer for whole answer; a stranger's session answers as a missing one;
//   - a malformed request is refused before any read; a player off the allowlist gets the unknown action's answer.
// The switch off is the golden's (shared-research.planOff.golden.test.js); the races are the store's (store.test.js).

import { readFileSync } from 'node:fs';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { makeSrFirestore } from '../_utils/sharedResearch/__fixtures__/srFirestore.js';
import { makeMaskedDb } from '../_utils/directionPlans/__fixtures__/maskedFirestore.js';

const state = vi.hoisted(() => ({
  mode: 'on', builder: 'on', questions: 'on', form: 'allowlist', universe: 'off', allowlisted: true, user: { uid: 'u1' }, db: null,
  turns: [], turnQueue: [], retrievals: [], retrievalQueue: [], untilFails: false,
}));
// the facts a plan keeps from its follow: the read of the form's stored row, which a row below makes fail
vi.mock('../_utils/directionPlans/followUntil.js', async (importOriginal) => {
  const real = await importOriginal();
  return { ...real, followUntilOf: (row) => { if (state.untilFails) throw new Error('test: the stored row could not be read'); return real.followUntilOf(row); } };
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
    runTurn: async (args) => {
      state.turns.push(args);
      const next = state.turnQueue.shift();
      if (!next) throw new Error('test: no model answer queued');
      return next;
    },
  };
});
vi.mock('../_utils/sharedResearch/retrieval.js', async (importOriginal) => {
  const real = await importOriginal();
  return { ...real, retrieve: async (args) => { state.retrievals.push(args); return state.retrievalQueue.shift() ?? { items: [], costDollars: 0, elapsedMs: 5, readAt: new Date().toISOString() }; } };
});
vi.mock('../_utils/sharedResearch/formMarket.js', () => ({
  readLastClose: async () => ({ ok: true, close: 400, date: '2026-12-09' }),
  readEarningsDates: async () => ({ ok: true, dates: {} }),
}));

const { default: handler } = await import('./shared-research.js');
const { resetUidRateLimits } = await import('../_utils/sharedResearch/gate.js');
const { SR_SERVER_COPY } = await import('../_utils/sharedResearch/copy.js');
const { PLAN_REFUSAL_LINES, PLAN_FOLLOW_MAX } = await import('../_utils/ideaPlans/model.js');
const { PLAN_NO_CHOICE_LINE, PLAN_NOT_FINISHED_LINE, PLAN_STALE_LINE, PLAN_NOT_FOUND_LINE, planLimitLineOf } = await import('../_utils/ideaPlans/words.js');
const { formDocs, sessionIdOf } = await import('../_utils/ideaPlans/__fixtures__/planForms.js');
const { monthsAfter } = await import('../_utils/directionPlans/row.js');

const UID = 'u1';
const STRANGER = 'u2';
const MISSING = '11111111-2222-4333-8444-555555555555';
const AGENT = { ownerId: UID, name: 'Atlas', archetype: 'contrarian', loadouts: { baggerbomb: { archetype: 'momentum_chaser', book: null } } };
const res = () => { const r = { statusCode: null, body: null }; r.status = (c) => { r.statusCode = c; return r; }; r.json = (b) => { r.body = b; return r; }; r.setHeader = () => r; return r; };
const post = async (body, uid = UID) => { resetUidRateLimits(); state.user = { uid }; const r = res(); await handler({ method: 'POST', headers: {}, query: {}, body }, r); return { status: r.statusCode, body: r.body }; };
const plan = (op, extra = {}, uid = UID) => post({ action: 'plan', op, ...extra }, uid);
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
let env;

/** A ticker form opened and completed through the route: its session id, and the form as the step answered it. */
async function completedForm(requestId = 'req-1', n = 1) {
  const o = await post({ action: 'form', op: 'open', requestId, text: 'DE' });
  state.retrievalQueue.push({ items: ITEMS, costDollars: 0.005, elapsedMs: 300, readAt: new Date().toISOString() });
  state.turnQueue.push(FILL());
  const s = await post({ action: 'form', op: 'step', sessionId: o.body.session.sessionId, stepId: `9a8b7c6d-5e4f-4a3b-8c2d-${String(n).padStart(12, '0')}` });
  expect(s.status, JSON.stringify(s.body)).toBe(200);
  expect(s.body.form).toMatchObject({ state: 'complete', next: 'done' });
  return { sessionId: o.body.session.sessionId, form: s.body.form };
}
const seedDocs = (docs) => { for (const [p, d] of Object.entries(docs)) env.store.set(p, structuredClone(d)); };
/** The reads and writes a request made. */
const touched = async (run) => { const r0 = env.reads.length; const w0 = env.writes.length; const out = await run(); return { out, reads: env.reads.slice(r0), writes: env.writes.slice(w0) }; };

beforeEach(() => {
  env = makeSrFirestore({ 'agents/agent-1': AGENT, 'peerRankings/DE': { ticker: 'DE', name: 'Deere & Company', sector: 'Industrials' } });
  Object.assign(state, {
    mode: 'on', builder: 'on', questions: 'on', form: 'allowlist', universe: 'off', allowlisted: true, user: { uid: UID }, db: env.db,
    turns: [], turnQueue: [], retrievals: [], retrievalQueue: [], untilFails: false,
  });
});

describe('save, list, read and stop, from a form the route completed', () => {
  it('save: the plan, its research the form the player saw; a repeat answers it again; no model call, no search', async () => {
    const { sessionId, form } = await completedForm();
    const [turns, searches] = [state.turns.length, state.retrievals.length];
    const saved = await plan('save', { sessionId });
    expect(saved.status, JSON.stringify(saved.body)).toBe(200);
    expect(Object.keys(saved.body)).toEqual(['plan']);
    expect(saved.body.plan).toMatchObject({ schema: 'fantasytrades.plan/1', planId: sessionId, userId: UID, rev: 1, status: 'following', choice: { symbol: 'DE', option: 'follow' } });
    expect(saved.body.plan.research).toEqual(form);
    // the stored plan, less the two fields it keeps for the server alone (directionPlans/pageCheckDay.js pagePlanOf): the
    // archetype stamped on the form's session, the player's own agent's; and what the plan keeps from the moment it is
    // followed (the plan thread's page of 31 Dec 2026, part 2), which the rows at the end of this file hold fact by fact
    const { archetype, atFollow, ...sent } = env.doc(`ideaPlans/${sessionId}`);
    expect(archetype).toBe(AGENT.archetype);
    expect(Object.keys(atFollow)).toEqual(['family', 'sectorFund', 'until']);
    expect(saved.body.plan).toEqual(sent);
    expect(env.doc(`ideaPlanIndex/${UID}`)).toMatchObject({ userId: UID, following: [sessionId] });
    const again = await plan('save', { sessionId });
    expect(again).toEqual({ status: 200, body: { plan: saved.body.plan, replay: true } });
    expect([state.turns.length, state.retrievals.length]).toEqual([turns, searches]);
  });
  it('list, read, stop, a retried stop, and the list after', async () => {
    const { sessionId } = await completedForm();
    const saved = (await plan('save', { sessionId })).body.plan;
    const listed = await plan('list');
    expect(listed).toEqual({ status: 200, body: { plans: [{ planId: sessionId, symbol: 'DE', name: 'Deere & Company', status: 'following', health: saved.health, nextCheckDate: saved.nextCheck.date, lastLine: { day: saved.story[0].day, text: saved.story[0].text } }], following: 1, max: PLAN_FOLLOW_MAX } });
    expect(await plan('read', { planId: sessionId })).toEqual({ status: 200, body: { plan: saved } });
    const stopped = await plan('stop', { planId: sessionId, rev: 1 });
    expect(stopped.status).toBe(200);
    expect(Object.keys(stopped.body)).toEqual(['plan']);
    expect(stopped.body.plan).toMatchObject({ status: 'ended', rev: 2 });
    expect(stopped.body.plan.story.at(-1).text).toBe('You stopped following Deere & Company (DE). Its research stays here to read.');
    expect(await plan('stop', { planId: sessionId, rev: 1 })).toEqual({ status: 200, body: { plan: stopped.body.plan, replay: true } });
    // a stopped plan stays readable (the build prompt), whole
    expect(await plan('read', { planId: sessionId })).toEqual({ status: 200, body: { plan: stopped.body.plan } });
    expect((await plan('list')).body).toMatchObject({ following: 0, plans: [{ planId: sessionId, status: 'ended' }] });
    expect(env.doc(`ideaPlanIndex/${UID}`).following).toEqual([]);
  });
  it('the save and the stop are stamped with the time of their own request', async () => {
    const { sessionId } = await completedForm();
    try {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date('2027-01-05T15:00:00.000Z'));
      const saved = await plan('save', { sessionId });
      expect(saved.status, JSON.stringify(saved.body)).toBe(200);
      expect([saved.body.plan.createdAt, saved.body.plan.updatedAt]).toEqual(['2027-01-05T15:00:00.000Z', '2027-01-05T15:00:00.000Z']);
      vi.setSystemTime(new Date('2027-01-06T15:00:00.000Z'));
      const stopped = await plan('stop', { planId: sessionId, rev: 1 });
      expect([stopped.body.plan.updatedAt, stopped.body.plan.ended.at]).toEqual(['2027-01-06T15:00:00.000Z', '2027-01-06T15:00:00.000Z']);
    } finally { vi.useRealTimers(); }
  });
});

describe('the refusals: each with its status and its fixed line (copy.js reads PLAN_REFUSAL_LINES)', () => {
  it('copy.js holds the five lines from PLAN_REFUSAL_LINES, and writes none of them itself', () => {
    for (const [code, line] of Object.entries(PLAN_REFUSAL_LINES)) expect(SR_SERVER_COPY[code], code).toBe(line);
    expect(Object.keys(PLAN_REFUSAL_LINES).sort()).toEqual(['plan_limit', 'plan_no_choice', 'plan_not_finished', 'plan_not_found', 'plan_stale']);
    const copySource = readFileSync(new URL('../_utils/sharedResearch/copy.js', import.meta.url), 'utf8');
    for (const line of Object.values(PLAN_REFUSAL_LINES)) expect(copySource.includes(line.slice(0, 30)), line).toBe(false);
  });
  it('plan_no_choice (400): a sentence form waiting for its read', async () => {
    const o = await post({ action: 'form', op: 'open', requestId: 'req-s', text: 'Data centers are running short of power.' });
    expect(await plan('save', { sessionId: o.body.session.sessionId })).toEqual({ status: 400, body: { error: 'plan_no_choice', message: PLAN_NO_CHOICE_LINE } });
  });
  it('plan_not_finished (400): a ticker form not yet stepped', async () => {
    const o = await post({ action: 'form', op: 'open', requestId: 'req-t', text: 'DE' });
    expect(await plan('save', { sessionId: o.body.session.sessionId })).toEqual({ status: 400, body: { error: 'plan_not_finished', message: PLAN_NOT_FINISHED_LINE } });
  });
  it('plan_limit (409): a sixth plan', async () => {
    const ids = [1, 2, 3, 4, 5, 6].map(sessionIdOf);
    for (const sessionId of ids) seedDocs(formDocs({ sessionId }));
    for (const sessionId of ids.slice(0, 5)) expect((await plan('save', { sessionId })).status).toBe(200);
    const { out, writes } = await touched(() => plan('save', { sessionId: ids[5] }));
    expect(out).toEqual({ status: 409, body: { error: 'plan_limit', message: planLimitLineOf(PLAN_FOLLOW_MAX) } });
    expect(writes).toEqual([]);
  });
  it('plan_stale (409): the plan as it is now comes with it', async () => {
    const { sessionId } = await completedForm();
    const saved = (await plan('save', { sessionId })).body.plan;
    expect(await plan('stop', { planId: sessionId, rev: 2 })).toEqual({ status: 409, body: { error: 'plan_stale', message: PLAN_STALE_LINE, plan: saved } });
  });
  it('plan_not_found (404): a plan that does not exist', async () => {
    expect(await plan('read', { planId: MISSING })).toEqual({ status: 404, body: { error: 'plan_not_found', message: PLAN_NOT_FOUND_LINE } });
  });
  it('a session that is not a form: invalid_intent, reason shape', async () => {
    seedDocs(formDocs({ sessionId: sessionIdOf(7), kind: 'ledger' }));
    expect(await plan('save', { sessionId: sessionIdOf(7) })).toEqual({ status: 400, body: { error: 'invalid_intent', message: SR_SERVER_COPY.invalid_intent, reason: 'shape' } });
  });
});

describe('rule 6: one player\'s plan', () => {
  it('a stranger\'s plan answers as a missing one, whole answer for whole answer: read, and a stop at any rev', async () => {
    const { sessionId } = await completedForm();
    await plan('save', { sessionId });
    const before = env.doc(`ideaPlans/${sessionId}`);
    const missingRead = await plan('read', { planId: MISSING }, STRANGER);
    const missingStop = await plan('stop', { planId: MISSING, rev: 1 }, STRANGER);
    expect(await plan('read', { planId: sessionId }, STRANGER)).toEqual(missingRead);
    for (const rev of [1, 2, 9]) expect(await plan('stop', { planId: sessionId, rev }, STRANGER)).toEqual(missingStop);
    expect(missingStop).toEqual(missingRead);
    expect(env.doc(`ideaPlans/${sessionId}`)).toEqual(before);
  });
  it('a stranger\'s session answers as a missing one, and a stranger\'s list holds none of the player\'s plans', async () => {
    const { sessionId } = await completedForm();
    await plan('save', { sessionId });
    expect(await plan('save', { sessionId }, STRANGER)).toEqual(await plan('save', { sessionId: MISSING }, STRANGER));
    expect((await plan('save', { sessionId: MISSING }, STRANGER)).body.error).toBe('session_not_found');
    expect(await plan('list', {}, STRANGER)).toEqual({ status: 200, body: { plans: [], following: 0, max: PLAN_FOLLOW_MAX } });
  });
  it('a player id in the body is never read: the save, the list and the stop are the signed-in player\'s', async () => {
    const { sessionId } = await completedForm();
    const saved = await plan('save', { sessionId, uid: STRANGER, userId: STRANGER, user: { uid: STRANGER } });
    expect(saved.body.plan.userId).toBe(UID);
    expect(env.doc(`ideaPlanIndex/${STRANGER}`)).toBeUndefined();
    expect((await plan('list', { uid: STRANGER, userId: STRANGER })).body.plans.map((p) => p.planId)).toEqual([sessionId]);
    expect((await plan('list', { uid: UID, userId: UID }, STRANGER)).body.plans).toEqual([]);
    expect((await plan('read', { planId: sessionId, userId: UID }, STRANGER)).status).toBe(404);
    expect((await plan('stop', { planId: sessionId, rev: 1, userId: UID }, STRANGER)).status).toBe(404);
  });
});

describe('rule 6, structurally: the route reads no player id from the body, under any name, on any op', () => {
  const NAMES = (id) => ({ uid: id, userId: id, user: { uid: id }, playerId: id, ownerId: id, owner: id, player: id, ctx: { uid: id }, auth: { uid: id }, token: { uid: id } });
  it('a stranger naming the owner in every field: read and stop are 404, the list is empty, nothing changes', async () => {
    const { sessionId } = await completedForm();
    await plan('save', { sessionId });
    const before = env.doc(`ideaPlans/${sessionId}`);
    expect((await plan('read', { planId: sessionId, ...NAMES(UID) }, STRANGER)).status).toBe(404);
    expect((await plan('stop', { planId: sessionId, rev: 1, ...NAMES(UID) }, STRANGER)).status).toBe(404);
    expect((await plan('list', NAMES(UID), STRANGER)).body.plans).toEqual([]);
    expect((await plan('save', { sessionId, ...NAMES(UID) }, STRANGER)).body.error).toBe('session_not_found');
    expect(env.doc(`ideaPlans/${sessionId}`)).toEqual(before);
  });
  it('the owner naming a stranger in every field: the save, the list, the read and the stop are the owner\'s', async () => {
    const { sessionId } = await completedForm();
    expect((await plan('save', { sessionId, ...NAMES(STRANGER) })).body.plan.userId).toBe(UID);
    expect((await plan('list', NAMES(STRANGER))).body.plans.map((r) => r.planId)).toEqual([sessionId]);
    expect((await plan('read', { planId: sessionId, ...NAMES(STRANGER) })).status).toBe(200);
    expect((await plan('stop', { planId: sessionId, rev: 1, ...NAMES(STRANGER) })).body.plan.status).toBe('ended');
    expect(env.doc(`ideaPlanIndex/${STRANGER}`)).toBeUndefined();
  });
  it('every key the route reads from a plan request\'s body is one of action, op, sessionId, planId and rev', async () => {
    const { sessionId } = await completedForm();
    const ALLOWED = ['action', 'op', 'sessionId', 'planId', 'rev'];
    for (const extra of [{ op: 'save', sessionId }, { op: 'list' }, { op: 'read', planId: sessionId }, { op: 'stop', planId: sessionId, rev: 1 }, { op: 'stop', planId: sessionId, rev: 1 }, { op: 'nope' }]) {
      const read = new Set();
      const body = new Proxy({ action: 'plan', ...extra, ...NAMES(STRANGER) }, {
        get(t, k, r) { if (typeof k === 'string') read.add(k); return Reflect.get(t, k, r); },
        has(t, k) { if (typeof k === 'string') read.add(`in:${k}`); return Reflect.has(t, k); },
        ownKeys(t) { read.add('ownKeys'); return Reflect.ownKeys(t); },
      });
      resetUidRateLimits();
      state.user = { uid: UID };
      const r = res();
      await handler({ method: 'POST', headers: {}, query: {}, body }, r);
      expect(r.statusCode, JSON.stringify(extra)).not.toBe(500);
      expect([...read].filter((k) => !ALLOWED.includes(k)), JSON.stringify(extra)).toEqual([]);
    }
  });
});

describe('a malformed request, and a player off the allowlist', () => {
  it.each([
    ['no op', {}],
    ['an unknown op', { op: 'delete' }],
    ['an op that is an inherited name', { op: 'toString' }],
    ['save with no session id', { op: 'save' }],
    ['save with an id that is no session id', { op: 'save', sessionId: '../ideaPlans/x' }],
    ['read with no plan id', { op: 'read' }],
    ['stop with no rev', { op: 'stop', planId: MISSING }],
    ['stop with rev 0', { op: 'stop', planId: MISSING, rev: 0 }],
    ['stop with a rev in words', { op: 'stop', planId: MISSING, rev: '1' }],
    ['stop with a fractional rev', { op: 'stop', planId: MISSING, rev: 1.5 }],
    ['stop with a plan id that is no id', { op: 'stop', planId: 'a/b', rev: 1 }],
  ])('%s: invalid_request, before any read', async (_, extra) => {
    const { out, reads, writes } = await touched(() => post({ action: 'plan', ...extra }));
    expect(out).toEqual({ status: 400, body: { error: 'invalid_request', message: SR_SERVER_COPY.invalid_request } });
    expect([reads, writes]).toEqual([[], []]);
  });
  it('the switch on: an action sent as an array (["plan"], ["form"]) answers as an unknown action, with no read, as main answered ["form"]', async () => {
    const unknown = await post({ action: 'nope' });
    for (const body of [{ action: ['plan'], op: 'list' }, { action: ['form'], op: 'open', requestId: 'req-arr', text: 'DE' }, { action: ['plan', 'x'], op: 'list' }]) {
      const { out, reads, writes } = await touched(() => post(body));
      expect(out, JSON.stringify(body)).toEqual(unknown);
      expect([reads, writes], JSON.stringify(body)).toEqual([[], []]);
    }
  });
  it('the switch on: an action that is an inherited name (toString, __proto__, ...) answers as an unknown action, with no read', async () => {
    const unknown = await post({ action: 'nope' });
    for (const action of ['toString', 'constructor', '__proto__', 'hasOwnProperty', 'valueOf']) {
      const { out, reads, writes } = await touched(() => post({ action, op: 'list' }));
      expect(out, action).toEqual(unknown);
      expect([reads, writes], action).toEqual([[], []]);
    }
  });
  it.each([['off'], ['allowlist']])("the switch '%s': a legacy action sent as an array still runs as that action, as on main (Object.hasOwn reads ['close'] as 'close'); the string check is the form actions' alone", async (form) => {
    state.form = form;
    const unknown = await post({ action: 'nope' });
    const named = await post({ action: 'close', sessionId: MISSING, reason: 'concluded' });
    const wrapped = await post({ action: ['close'], sessionId: MISSING, reason: 'concluded' });
    expect(named).toEqual({ status: 404, body: { error: 'session_not_found', message: SR_SERVER_COPY.session_not_found } });
    expect(named).not.toEqual(unknown);
    expect(wrapped).toEqual(named);
  });
  // Plans from a direction, session 2 (the screens' addition of 23 Dec 2026, point 1: "Address `GET
  // /api/forge/shared-research?list=plans`"): with the switch admitting the player, `?list=plans` is now the Plans tab's
  // one read, so it is held apart below. It still reads no plan whole: the plans' light fields by name, never the copy
  // of the research. With the switch off it answers as a bare GET does, as before.
  it.each([['allowlist'], ['off']])("the switch '%s': no GET reads a plan whole (a GET naming one answers, reads and writes as a bare GET does; the Plans tab's own list apart)", async (form) => {
    const { sessionId } = await completedForm();
    await plan('save', { sessionId });
    state.form = form;
    const get = async (query) => { resetUidRateLimits(); const r = res(); await handler({ method: 'GET', headers: {}, query, body: undefined }, r); return { status: r.statusCode, body: r.body }; };
    const bare = await touched(() => get({}));
    expect(bare.out).toEqual({ status: 400, body: { error: 'invalid_request', message: SR_SERVER_COPY.invalid_request } });
    for (const query of [{ planId: sessionId }, ...(form === 'off' ? [{ list: 'plans' }] : []), { plan: sessionId }, { op: 'read', planId: sessionId }]) {
      const t = await touched(() => get(query));
      expect([t.out, t.reads, t.writes], JSON.stringify(query)).toEqual([bare.out, bare.reads, []]);
    }
    expect(JSON.stringify(await get({ sessionId }))).not.toContain('fantasytrades.plan/1');
    if (form === 'allowlist') {
      const masked = makeMaskedDb(env.db);
      state.db = masked.db;
      const t = await touched(() => get({ list: 'plans' }));
      state.db = env.db;
      expect(t.out.status, JSON.stringify(t.out.body)).toBe(200);
      expect(t.out.body.rows.map((r) => [r.kind, r.planId])).toEqual([['followed', sessionId]]);
      expect(t.writes).toEqual([]);
      expect(JSON.stringify(t.out.body)).not.toContain('fantasytrades.plan/1');
      // the plans are read once, by a query that names its fields: never `research`, never `known`
      const planReads = masked.costs.filter((c) => c.path.includes('ideaPlans'));
      expect(planReads.map((c) => c.kind)).toEqual(['query']);
      // `lastCheck`: the row's "last check" state (the update panel, beta task 3.3), four small fields of the plan's own
      expect(planReads[0].fields).toEqual(['schema', 'planId', 'userId', 'rev', 'status', 'ended', 'choice', 'health', 'story', 'nextCheck', 'lastCheck', 'createdAt', 'updatedAt']);
      expect(Object.keys(env.doc(`ideaPlans/${sessionId}`))).toEqual(expect.arrayContaining(['research', 'known']));
    }
  });
  it('the switch on, a player off the allowlist: every op answers as an unknown action, with no read', async () => {
    const { sessionId } = await completedForm();
    await plan('save', { sessionId });
    state.allowlisted = false;
    const unknown = await post({ action: 'nope' });
    for (const extra of [{ op: 'save', sessionId }, { op: 'list' }, { op: 'read', planId: sessionId }, { op: 'stop', planId: sessionId, rev: 1 }]) {
      const { out, reads, writes } = await touched(() => post({ action: 'plan', ...extra }));
      expect(out).toEqual(unknown);
      expect([reads, writes]).toEqual([[], []]);
    }
  });
});

// ── what a plan keeps from the moment it is followed (the plan thread's page of 31 Dec 2026, part 2) ─────────────────────
//
// Kept at the follow, in the plan's own field `atFollow`: the pattern family of the archetype it was followed with, its
// stock's sector fund with the version of the list it was looked up in, and its "Follow until" day with where that day
// comes from. Each is null when it is not known. No answer of the route holds the field, and the follow makes no read
// for it: the save's transaction already holds the session.

describe('what a plan keeps from the moment it is followed', () => {
  const kept = (sessionId) => env.doc(`ideaPlans/${sessionId}`).atFollow;
  /** A request's reads and writes, each as its channel and its collection: the ids differ from one form to the next. */
  const shapeOf = (list) => list.map(([channel, path]) => `${channel} ${String(path).split('/')[0]}`);
  /** A finished form in the store, as the fixture makes it, with `over` on its session. */
  const seeded = (n, over = {}) => {
    const sessionId = sessionIdOf(n);
    const docs = formDocs({ sessionId });
    seedDocs({ ...docs, [`sharedResearchSessions/${sessionId}`]: { ...docs[`sharedResearchSessions/${sessionId}`], ...over } });
    return sessionId;
  };
  const rowOf = (over = {}) => ({ schema: 'plan-row/v1', lead: 'research', day: '2026-12-11', at: '2026-12-11T20:00:00.000Z', symbol: 'DE', name: 'Deere & Company', ...over });

  it('a form the route completed: the family of the player\'s archetype, the stock\'s sector fund with its list\'s version, and the day the board shows', async () => {
    const { sessionId } = await completedForm();
    expect((await plan('save', { sessionId })).status).toBe(200);
    const session = env.doc(`sharedResearchSessions/${sessionId}`);
    // the form's own row, stored when it finished: a price test and no report found, so three months from the row's own day
    expect(session.planRow.span).toMatchObject({ end: monthsAfter(session.planRow.day, 3), from: 'three_months' });
    expect(AGENT.archetype).toBe('contrarian');
    expect(kept(sessionId)).toEqual({
      family: 'ct1',
      sectorFund: { fund: 'XLI', listVersion: expect.stringMatching(/^[0-9a-f]{12}$/) },
      until: { day: session.planRow.span.end, from: 'three_months' },
    });
    // beside the two facts the plan kept already: the moment, and the archetype's id
    const stored = env.doc(`ideaPlans/${sessionId}`);
    expect([stored.archetype, stored.choice.at]).toEqual(['contrarian', stored.createdAt]);
  });
  it.each([
    ['the test\'s own day', { end: '2027-01-12', from: 'wrong_if_date', days: 32, group: 'medium' }, { day: '2027-01-12', from: 'wrong_if_date' }],
    ['the next report', { end: '2027-02-04', from: 'next_report', days: 55, group: 'medium' }, { day: '2027-02-04', from: 'next_report' }],
    ['a row with no end (stored before every plan had one): three months from the row\'s own day, as the screen shows it', undefined, { day: '2027-03-11', from: 'three_months' }],
  ])('the "Follow until" day is the stored row\'s: %s', async (_what, span, until) => {
    const sessionId = seeded(21, { planRow: rowOf(span === undefined ? {} : { span }) });
    expect((await plan('save', { sessionId })).status).toBe(200);
    expect(kept(sessionId).until).toEqual(until);
  });
  it.each([
    ['momentum_chaser', 'tf1'], ['diversifier', 'dv1'], ['contrarian', 'ct1'], ['guardian', null], ['analyst', null], ['degen', null],
  ])('the family is the one of the archetype stamped on the form\'s session: %s gives %s', async (archetypeCodeId, family) => {
    const sessionId = seeded(22, { attribution: { archetypeCodeId } });
    expect((await plan('save', { sessionId })).status).toBe(200);
    expect([env.doc(`ideaPlans/${sessionId}`).archetype, kept(sessionId).family]).toEqual([archetypeCodeId, family]);
  });
  it('it is the archetype the PLAN keeps that is read, not the player\'s agent of today: a session stamped with another one', async () => {
    // the player's agent is a Contrarian (ct1); this form's session was stamped when it was a Trend Follower
    const sessionId = seeded(23, { attribution: { archetypeCodeId: 'momentum_chaser' } });
    await plan('save', { sessionId });
    expect(kept(sessionId).family).toBe('tf1');
  });
  it('each fact is null when it is not known: a form with no stored row and no archetype keeps null for both, and its fund still', async () => {
    const sessionId = seeded(24);
    const saved = await plan('save', { sessionId });
    expect(saved.status).toBe(200);
    expect(env.doc(`ideaPlans/${sessionId}`).archetype).toBeNull();
    expect(kept(sessionId)).toEqual({ family: null, sectorFund: { fund: 'XLI', listVersion: expect.stringMatching(/^[0-9a-f]{12}$/) }, until: null });
  });
  it.each([
    ['a row of another schema', { schema: 'plan-row/v0', day: '2026-12-11', at: '2026-12-11T20:00:00.000Z', symbol: 'DE' }],
    ['a row that is a word', 'a row'],
    ['a row with no day', { schema: 'plan-row/v1', at: '2026-12-11T20:00:00.000Z', symbol: 'DE' }],
    ['a row that is null', null],
  ])('a row this build cannot read gives no day, and nothing is made up: %s', async (_what, planRow) => {
    const sessionId = seeded(25, { planRow });
    expect((await plan('save', { sessionId })).status).toBe(200);
    expect(kept(sessionId).until).toBeNull();
  });
  it('A FOLLOW NEVER FAILS BECAUSE OF THEM: the read of the row throws, the follow answers as it always did, and the field is null', async () => {
    const [ok, failing] = [seeded(26, { planRow: rowOf() }), seeded(27, { planRow: rowOf() })];
    const good = await touched(() => plan('save', { sessionId: ok }));
    state.untilFails = true;
    const bad = await touched(() => plan('save', { sessionId: failing }));
    state.untilFails = false;
    expect([good.out.status, bad.out.status]).toEqual([200, 200]);
    expect(kept(ok)).toMatchObject({ family: null, until: { day: '2027-03-11', from: 'three_months' } });
    expect(kept(failing)).toBeNull();
    // the same follow in every other way: the answer, the stored plan, the counter, and what was read and written
    // (the ids and the two requests' own times apart)
    const sameBut = (p) => ({
      ...p, planId: 'id', source: 'ids', createdAt: 'at', updatedAt: 'at', choice: { ...p.choice, at: 'at' }, atFollow: 'kept',
      story: p.story.map((line) => ({ ...line, at: 'at' })), known: p.known.map((entry) => ({ ...entry, addedAt: 'at' })),
    });
    expect(sameBut(env.doc(`ideaPlans/${failing}`))).toEqual(sameBut(env.doc(`ideaPlans/${ok}`)));
    expect(Object.keys(bad.out.body.plan)).toEqual(Object.keys(good.out.body.plan));
    expect(env.doc(`ideaPlanIndex/${UID}`).following).toEqual([ok, failing]);
    expect([shapeOf(bad.reads), shapeOf(bad.writes)]).toEqual([shapeOf(good.reads), shapeOf(good.writes)]);
  });
  it('NO READ MORE: a follow reads the form\'s session, its record, the plan, the counter and the event record, each once, and nothing else', async () => {
    const sessionId = seeded(28, { planRow: rowOf(), attribution: { archetypeCodeId: 'diversifier' } });
    const { out, reads, writes } = await touched(() => plan('save', { sessionId }));
    expect(out.status).toBe(200);
    expect(kept(sessionId)).toMatchObject({ family: 'dv1', sectorFund: { fund: 'XLI' }, until: { from: 'three_months' } });
    // EVERY read of the request, each channel, in the transaction and outside it: these five and nothing else. So no
    // stored night, no scan row, no agent and no price is read for the facts, awaited or not (the review of 31 Dec 2026,
    // R3-1: a row that compared the transaction's reads alone let a read outside it through)
    expect(reads.map(([channel, path]) => `${channel} ${path}`)).toEqual([
      `tx.get sharedResearchSessions/${sessionId}`, `tx.get researchWork/sr_${sessionId}`, `tx.get ideaPlans/${sessionId}`, `tx.get ideaPlanIndex/${UID}`,
      expect.stringMatching(/^tx\.get ideaEvents\//),
    ]);
    expect(shapeOf(writes)).toEqual(['tx.create ideaPlans', 'tx.set ideaPlanIndex', 'tx.create ideaEvents']);
  });
  it('no answer of the route holds the field: the save, its repeat, a read, the list, a stop, and the refusal of a stale stop', async () => {
    const sessionId = seeded(29, { planRow: rowOf(), attribution: { archetypeCodeId: 'momentum_chaser' } });
    const answers = [
      await plan('save', { sessionId }), await plan('save', { sessionId }), await plan('read', { planId: sessionId }), await plan('list'),
      await plan('stop', { planId: sessionId, rev: 9 }), await plan('stop', { planId: sessionId, rev: 1 }), await plan('read', { planId: sessionId }),
    ];
    expect(answers.map((a) => a.status)).toEqual([200, 200, 200, 200, 409, 200, 200]);
    expect(answers[4].body.plan.planId).toBe(sessionId);
    for (const a of answers) expect(JSON.stringify(a.body)).not.toMatch(/atFollow|tf1|listVersion/);
    // and the stored plan keeps it through the stop
    expect(kept(sessionId)).toMatchObject({ family: 'tf1', until: { day: '2027-03-11', from: 'three_months' } });
    expect(env.doc(`ideaPlans/${sessionId}`).status).toBe('ended');
  });
  it('the follow\'s event record holds nothing of the field: the record of a follow that kept its facts is the record of one whose rule failed', async () => {
    const eventsOf = (sessionId) => [...env.store.entries()].filter(([path, doc]) => path.startsWith('ideaEvents/') && JSON.stringify(doc).includes(sessionId)).map(([, doc]) => doc);
    const over = { planRow: rowOf({ span: { end: '2027-02-04', from: 'next_report', days: 55, group: 'medium' } }), attribution: { archetypeCodeId: 'momentum_chaser' } };
    const [ok, failing] = [seeded(31, over), seeded(32, over)];
    await plan('save', { sessionId: ok });
    state.untilFails = true;
    await plan('save', { sessionId: failing });
    state.untilFails = false;
    expect([kept(ok), kept(failing)]).toEqual([{ family: 'tf1', sectorFund: { fund: 'XLI', listVersion: expect.any(String) }, until: { day: '2027-02-04', from: 'next_report' } }, null]);
    const [withFacts, without] = [eventsOf(ok), eventsOf(failing)];
    expect([withFacts.length, without.length]).toEqual([1, 1]);
    expect(withFacts[0]).toMatchObject({ kind: 'plan_followed', by: 'player', detail: { planId: ok } });
    expect(JSON.stringify(withFacts)).not.toMatch(/atFollow|tf1|listVersion|next_report|2027-02-04|XLI/);
    // the same record but for the two forms' ids and the two requests' times: its fields, its line and its detail
    expect(Object.keys(withFacts[0]).sort()).toEqual(Object.keys(without[0]).sort());
    expect([withFacts[0].summary, Object.keys(withFacts[0].detail)]).toEqual([without[0].summary, ['planId']]);
  });
  it('a repeat of a follow made before this build fills nothing in: the stored plan keeps no such field', async () => {
    const sessionId = seeded(30, { planRow: rowOf() });
    await plan('save', { sessionId });
    const { atFollow: _kept, ...older } = env.doc(`ideaPlans/${sessionId}`);
    env.store.set(`ideaPlans/${sessionId}`, structuredClone(older));
    const { out, writes } = await touched(() => plan('save', { sessionId }));
    expect([out.status, out.body.replay]).toEqual([200, true]);
    expect(writes).toEqual([]);
    expect(Object.hasOwn(env.doc(`ideaPlans/${sessionId}`), 'atFollow')).toBe(false);
  });
});
