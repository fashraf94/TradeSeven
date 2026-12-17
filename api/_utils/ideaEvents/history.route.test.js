// api/_utils/ideaEvents/history.route.test.js
//
// The event record at the route (beta task 2.2, session 2; the founder's go of 17 Dec 2026, section 3): forms driven
// through the real handler (api/forge/shared-research.js) on the atomic in-memory Firestore double, kept to the real
// SDK's rule that a transaction reads before it writes (strictDb; review D2), the model and the search as fixed seams
// (no network), then the idea's entries read back through this folder's server-side reader. The
// clock moves a minute between requests, so each request's entries carry its own time.
//
//   - the record replays a plan's history in order: open, the read, a choice, a step, the form's end, a followed plan
//     and a stop: every written kind once, in the order it happened, with its tags; then one idea through its read, a
//     step, the player's choice, a step, its end, a followed plan and a stop, the same way (eight entries);
//   - a pass-1 step, the player's choice and a pass-2 step: the choice before the step it began;
//   - a retried step writes its entry once (a repeat of a finished step; a failed step's re-run is a new attempt);
//   - the failed read of ruling 1: its entry, its line, by code;
//   - a second player reads none of the first player's entries, and a player id in a request's body is never the
//     player's, on any path that writes; the player reader returns no run tag, no work and no removed text;
//   - no `undefined` anywhere in a stored entry or a stored plan, deep;
//   - a builder that throws never blocks the player and is never silent: the step is answered and stored as before,
//     the session counts one gap, the player's answer does not show it, and the one log line holds no removed text.
//
// This file lives in the record's own folder: the census (read.test.js) lets only this folder's tests reach the
// readers, and only this folder spell the store's name. Every sentence below is made up.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { makeSrFirestore } from '../sharedResearch/__fixtures__/srFirestore.js';

const state = vi.hoisted(() => ({
  form: 'allowlist', allowlisted: true, user: { uid: 'u1' }, db: null, turnQueue: [], retrievalQueue: [], throwKind: null, onTurn: null, loseSave: false,
}));
vi.mock('../../../src/config/sharedResearchFlags.js', () => ({
  SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']),
  get SHARED_RESEARCH_MODE() { return 'on'; },
  SHARED_RESEARCH_BUILDER_MODES: Object.freeze(['off', 'on']),
  get SHARED_RESEARCH_BUILDER_MODE() { return 'on'; },
  SHARED_RESEARCH_QUESTIONS_MODES: Object.freeze(['off', 'on']),
  get SHARED_RESEARCH_QUESTIONS_MODE() { return 'on'; },
  SHARED_RESEARCH_UNIVERSE_MODES: Object.freeze(['off', 'founder', 'on']),
  get SHARED_RESEARCH_UNIVERSE_MODE() { return 'off'; },
  SHARED_RESEARCH_FORM_MODES: Object.freeze(['off', 'allowlist']),
  get SHARED_RESEARCH_FORM_MODE() { return state.form; },
}));
vi.mock('../callRecords/mode.js', () => ({ isCockpitOwnerAllowlisted: () => state.allowlisted }));
vi.mock('../hypothesisRecords/gate.js', () => ({ hypothesisRecordsOnFor: () => true }));
vi.mock('../firebaseAdmin.js', () => ({ getFirebaseAdmin: () => state.db }));
vi.mock('../security.js', () => ({ applySecurityMiddleware: () => false }));
vi.mock('../authMiddleware.js', () => ({ requireAuth: async () => state.user }));
vi.mock('../shadowLogger.js', () => ({ logConversation: async () => true }));
vi.mock('@vercel/functions', () => ({ waitUntil: (p) => p }));
vi.mock('../sharedResearch/modelTurn.js', async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    runTurn: async () => {
      state.onTurn?.(); // a row may move the clock while the model answers (review A4)
      const next = state.turnQueue.shift();
      if (!next) throw new Error('test: no model answer queued');
      return next;
    },
  };
});
vi.mock('../sharedResearch/retrieval.js', async (importOriginal) => {
  const real = await importOriginal();
  return { ...real, retrieve: async () => state.retrievalQueue.shift() ?? { items: [], costDollars: 0, elapsedMs: 5, readAt: new Date().toISOString() } };
});
vi.mock('../sharedResearch/formMarket.js', () => ({
  readLastClose: async () => ({ ok: true, close: 400, date: '2026-12-09' }),
  readEarningsDates: async () => ({ ok: true, dates: {} }),
}));
// `throwKind`: the named builder throws, with a message that is a code only (ruling 5's row); otherwise the real module
vi.mock('./model.js', async (importOriginal) => {
  const real = await importOriginal();
  const throwing = (name, kind) => (...args) => {
    if (state.throwKind === kind) throw new TypeError(`test: the ${kind} builder threw`);
    return real[name](...args);
  };
  return {
    ...real,
    openedEventsOf: throwing('openedEventsOf', 'form_opened'),
    readEventsOf: throwing('readEventsOf', 'read_ran'),
    stepEventsOf: throwing('stepEventsOf', 'step_ran'),
    failedStepEventsOf: throwing('failedStepEventsOf', 'step_failed'),
    planFollowedEventOf: throwing('planFollowedEventOf', 'plan_followed'),
    planStoppedEventOf: throwing('planStoppedEventOf', 'plan_stopped'),
  };
});

const { default: handler } = await import('../../forge/shared-research.js');
const { resetUidRateLimits } = await import('../sharedResearch/gate.js');
const { readIdeaEvents, readIdeaEventsForPlayer } = await import('./read.js');
const { IDEA_EVENTS_COLLECTION, EVENT_SCHEMA_ID, eventIdOf } = await import('./model.js');
const { READ_FAILED_LINE, STEP_FAILED_LINE } = await import('./words.js');
const { EVENT_GAPS_FIELD } = await import('./store.js');
const { PRICES_AS_OF } = await import('../sharedResearch/modelTurn.js');
const { BASELINE, methodRefOf } = await import('../sharedResearch/method.js');
const { FORM_WORDS_VERSION, FORM_READ_WORDS_VERSION } = await import('../../../src/constants/sharedResearch.js');

const UID = 'u1';
const OTHER = 'u2';
const T0 = Date.parse('2026-12-17T15:00:00.000Z');
const at = (minute) => new Date(T0 + minute * 60_000).toISOString();
/** Move the clock to `minute` (each request below runs at its own minute). */
const clock = (minute) => vi.setSystemTime(new Date(T0 + minute * 60_000));
const AGENT = { ownerId: UID, name: 'Atlas', archetype: 'contrarian', loadouts: { baggerbomb: { archetype: 'momentum_chaser', book: null } } };
const res = () => { const r = { statusCode: null, body: null }; r.status = (c) => { r.statusCode = c; return r; }; r.json = (b) => { r.body = b; return r; }; r.setHeader = () => r; return r; };
/** Every line the route logs, as text (a row reads them for removed text). */
let logged = [];
const post = async (body) => {
  resetUidRateLimits();
  const r = res();
  const spies = ['log', 'info', 'warn', 'error', 'debug'].map((m) => vi.spyOn(console, m).mockImplementation((...args) => {
    logged.push([m, args.map((a) => (a instanceof Error ? a.message : typeof a === 'string' ? a : JSON.stringify(a))).join(' ')]);
  }));
  try { await handler({ method: 'POST', headers: {}, query: {}, body }, r); } finally { for (const s of spies) s.mockRestore(); }
  return r;
};
const turnOk = (output, over = {}) => ({ ok: true, output, usage: { input: 8000, output: 900 }, model: 'claude-sonnet-5-5', attempts: 1, elapsedMs: 900, costUsd: 0.03, stopReason: 'end_turn', ...over });
const readTurn = (reading, extra = {}) => turnOk({ reading, area: null, company: null, noneKind: null, plain: 'How I read the words.', ...extra }, { usage: { input: 300, output: 40 }, elapsedMs: 400, costUsd: 0.001 });
const uuid = (n) => `9a8b7c6d-5e4f-4a3b-8c2d-${String(n).padStart(12, '0')}`;
const ITEMS = [1, 2, 3].map((index) => ({
  index, url: `https://news${index}.example.com/story-${index}`, title: `Story ${index}`, host: `news${index}.example.com`, publishedDate: '2026-12-01T00:00:00.000Z', highlights: [`Highlight ${index}`],
}));
const searched = () => state.retrievalQueue.push({ items: ITEMS, costDollars: 0.005, elapsedMs: 300, readAt: new Date().toISOString() });
/** A sentence the form's checks take out of a step's answer (made up): it must never reach a player or a log line. */
const REMOVED_SENTENCE = 'You should buy Eaton now before the marmalade rally.';
const FIND = () => turnOk({
  flow: { payers: [{ name: 'Microsoft', symbol: 'MSFT' }], bought: 'power gear for data centers', paid: [{ name: 'Eaton', symbol: 'ETN' }] },
  premise: { state: 'not_applicable', ref: null, line: 'This is a general trend.' },
  findings: [{ tempId: 't1', kind: 'relationship', fact: 'Eaton supplies switchgear to data center builders.', symbol: 'ETN', company: 'Eaton', item: 1, date: null }],
  candidates: [{ name: 'Eaton', symbol: 'ETN', role: 'Supplier', sells: 'Eaton sells switchgear that data center builders pay for.', ifRight: 'gains', link: 't1' }],
  context: [],
  plain: `Eaton is paid for the power gear. ${REMOVED_SENTENCE}`,
});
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
/** A fill for Eaton (the idea's candidate), its fact, its question and a price wrong-if: the form ends complete. */
const FILL_ETN = () => turnOk({
  findings: [
    { tempId: 't1', kind: 'earnings_fact', fact: 'Eaton reported third-quarter sales up 10 percent.', symbol: 'ETN', company: 'Eaton', item: 1, date: null },
    { tempId: 't2', kind: 'coverage', fact: 'GE Vernova sells grid equipment that competes with Eaton.', symbol: 'GEV', company: 'GE Vernova', item: 2, date: null },
    { tempId: 't3', kind: 'relationship', fact: 'Emerson sells controls that compete with Eaton.', symbol: 'EMR', company: 'Emerson', item: 3, date: null },
  ],
  question: "Will Eaton's sales to data center builders keep growing through next year?",
  fact: 't1',
  wrongIf: { text: "Eaton's shares fall more than 15% from today's close", check: 'price', direction: 'falls', percent: 15, date: null, figure: null, refs: ['t1'] },
  peers: [
    { name: 'GE Vernova', symbol: 'GEV', relation: 'competitor', why: 'GE Vernova competes with Eaton for grid equipment buyers.', ref: 't2' },
    { name: 'Emerson', symbol: 'EMR', relation: 'competitor', why: 'Emerson competes with Eaton for controls buyers.', ref: 't3' },
  ],
  whatToCheck: "Whether Eaton's orders from data center builders keep growing.",
  plain: 'Eaton reported higher sales.',
});
const EMPTY_FILL = () => turnOk({ findings: [], question: null, fact: null, wrongIf: null, peers: [], whatToCheck: null, plain: 'Nothing found.' });

let env;
const sessionDoc = (id) => env.doc(`sharedResearchSessions/${id}`);
/** Every stored entry, whoever's, by its document key. */
const storedEntries = () => [...env.store.keys()].filter((k) => k.startsWith(`${IDEA_EVENTS_COLLECTION}/`)).sort().map((k) => env.doc(k));
const ok = (r) => { expect(r.statusCode, JSON.stringify(r.body)).toBe(200); return r; };
/** The session as the player reads it by GET. */
const readBack = async (sessionId) => { resetUidRateLimits(); const r = res(); await handler({ method: 'GET', headers: {}, query: { sessionId }, body: undefined }, r); return ok(r); };
const open = async (text, requestId) => ok(await post({ action: 'form', op: 'open', requestId, text })).body.session.sessionId;
const step = (sessionId, n, extra = {}) => post({ action: 'form', op: 'step', sessionId, stepId: uuid(n), ...extra });

/** Every path to an `undefined` in `v`, deep. */
function undefinedPathsOf(v, at0 = '') {
  if (v === undefined) return [at0 || '(root)'];
  if (v === null || typeof v !== 'object') return [];
  return Object.entries(v).flatMap(([k, x]) => undefinedPathsOf(x, `${at0}.${k}`));
}

/**
 * The real Admin SDK's rule srFirestore does not keep (review D2): in one transaction, a read after any write throws
 * ("Firestore transactions require all reads to be executed before all writes"). The route runs under it here, so a
 * writer that reads its entries after its first write fails these rows as it would fail in production.
 */
const READ_AFTER_WRITE = 'Firestore transactions require all reads to be executed before all writes.';
function strictDb(db) {
  return {
    ...db,
    runTransaction: (fn, opts) => db.runTransaction((tx) => {
      let wrote = false;
      const w = (op) => (...a) => { wrote = true; return tx[op](...a); };
      // `state.loseSave`: the session update that completes a step or a read throws once, as a lost save would (review
      // E4); 'cancel' throws it as the store's cancellation (a 409)
      const update = (ref, data, ...rest) => {
        if (state.loseSave && ref.path?.startsWith('sharedResearchSessions/') && data?.lastStep?.status === 'completed') {
          const lose = state.loseSave;
          state.loseSave = false;
          throw lose === 'cancel' ? Object.assign(new Error('test: the save was refused'), { code: 'step_in_flight', extra: { cancellation: true } }) : new Error('test: the save was lost');
        }
        return w('update')(ref, data, ...rest);
      };
      return fn({ ...tx, get: (ref) => { if (wrote) throw new Error(READ_AFTER_WRITE); return tx.get(ref); }, create: w('create'), set: w('set'), update, delete: w('delete') });
    }, opts),
  };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  clock(0);
  env = makeSrFirestore({ 'agents/agent-1': AGENT, 'agents/agent-2': { ...AGENT, ownerId: OTHER, name: 'Vega' }, 'peerRankings/DE': { ticker: 'DE', name: 'Deere & Company', sector: 'Industrials' } });
  // the route runs on the fake under the real SDK's read-before-write rule (review D2): strictDb below
  Object.assign(state, { form: 'allowlist', allowlisted: true, user: { uid: UID }, db: strictDb(env.db), turnQueue: [], retrievalQueue: [], throwKind: null, onTurn: null, loseSave: false });
  logged = [];
});
afterEach(() => { vi.useRealTimers(); });

/** One form from open to a stopped plan: the sentence names one company, so the read makes the choice. */
async function planHistory() {
  const id = await open('What about Deere?', 'req-history-1');
  clock(1);
  state.turnQueue.push(readTurn('one_company', { company: { name: 'Deere', symbol: 'DE' } }));
  ok(await step(id, 100));
  clock(2);
  searched();
  state.turnQueue.push(FILL());
  const filled = ok(await step(id, 1));
  expect(filled.body.form).toMatchObject({ state: 'complete', next: 'done' });
  clock(3);
  const saved = ok(await post({ action: 'plan', op: 'save', sessionId: id }));
  clock(4);
  ok(await post({ action: 'plan', op: 'stop', planId: id, rev: saved.body.plan.rev }));
  return id;
}

describe('the record replays a plan\'s history in order (section 3)', () => {
  it('the route runs under the real SDK\'s read-before-write rule (review D2): a read after a write throws', async () => {
    const ref = env.db.collection('a').doc('1');
    await expect(state.db.runTransaction(async (tx) => { tx.set(ref, { n: 1 }); await tx.get(ref); })).rejects.toThrow(READ_AFTER_WRITE);
    await expect(state.db.runTransaction(async (tx) => { await tx.get(ref); tx.set(ref, { n: 1 }); return 'ok'; })).resolves.toBe('ok');
  });
  it('open, the read, its choice, a step, the end, a followed plan and a stop: every written kind once, in order, with its tags', async () => {
    const id = await planHistory();
    const entries = await readIdeaEvents(env.db, { uid: UID, sessionId: id });
    expect(entries.map((e) => e.kind)).toEqual(['form_opened', 'read_ran', 'stock_chosen', 'step_ran', 'form_ended', 'plan_followed', 'plan_stopped']);
    // each once: seven entries stored, seven ids, nothing else in the store
    expect(new Set(entries.map((e) => e.entryId)).size).toBe(7);
    expect(storedEntries()).toHaveLength(7);
    // in the order it happened: each request's entries at its own minute, the seq rising through them all
    expect(entries.map((e) => e.at)).toEqual([at(0), at(1), at(1), at(2), at(2), at(3), at(4)]);
    for (let i = 1; i < entries.length; i += 1) expect(entries[i].seq).toBeGreaterThan(entries[i - 1].seq);
    // the form's own identity on every entry, from the owner-checked session
    for (const e of entries) expect(e).toMatchObject({ schema: EVENT_SCHEMA_ID, userId: UID, sessionId: id, researchWorkId: `sr_${id}` });
    const [opened, read, chosen, stepped, ended, followed, stopped] = entries;
    expect(opened).toMatchObject({ by: 'player', detail: { input: 'words' }, stepId: null, run: null, removed: null, work: null });
    expect(read).toMatchObject({ by: 'research', stepId: uuid(100), detail: { route: 'one_company', failed: null }, removed: null, work: null });
    expect(read.run).toMatchObject({ stepNumber: 0, pass: null, model: 'claude-sonnet-5-5', attempts: 1, searches: 0, prompt: { kind: 'read', list: null } });
    expect(chosen).toMatchObject({ by: 'research', stepId: uuid(100), detail: { symbol: 'DE', by: 'sentence', fromContext: false }, run: null });
    expect(stepped).toMatchObject({ by: 'research', stepId: uuid(1), detail: { kind: 'fill', searched: true, failed: null, blocked: null } });
    expect(stepped.run).toMatchObject({ stepNumber: 1, pass: 2, model: 'claude-sonnet-5-5', searches: 1, searchCostUsd: 0.005, prompt: { kind: 'fill', list: 'game' } });
    expect(stepped.work.queries).toHaveLength(1);
    expect(ended).toMatchObject({ by: 'code', stepId: uuid(1), detail: { end: 'complete', reason: null, open: [] }, run: null });
    expect(followed).toMatchObject({ by: 'player', stepId: null, detail: { planId: id }, run: null, removed: null, work: null });
    expect(stopped).toMatchObject({ by: 'player', stepId: null, detail: { planId: id }, run: null, removed: null, work: null });
    // the step's attempt is the time the step began (beginStep's), so a re-run is a new entry and a retry the same one
    expect(sessionDoc(id).lastStep).toMatchObject({ stepId: uuid(1), status: 'completed', startedAt: at(2) });
  });

  it('one idea from open to a stopped plan: its read, a step, the player\'s choice, a step, the end, a followed plan and a stop', async () => {
    const id = await open('Data centers are running short of power.', 'req-history-idea');
    clock(1);
    state.turnQueue.push(readTurn('idea'));
    ok(await step(id, 100));
    clock(2);
    searched();
    state.turnQueue.push(FIND());
    expect(ok(await step(id, 1)).body.next).toBe('choose');
    clock(3);
    searched();
    state.turnQueue.push(FILL_ETN());
    expect(ok(await step(id, 2, { choice: { symbol: 'ETN' } })).body.form).toMatchObject({ state: 'complete', next: 'done' });
    clock(4);
    const saved = ok(await post({ action: 'plan', op: 'save', sessionId: id }));
    clock(5);
    ok(await post({ action: 'plan', op: 'stop', planId: id, rev: saved.body.plan.rev }));
    const entries = await readIdeaEvents(env.db, { uid: UID, sessionId: id });
    expect(entries.map((e) => [e.kind, e.by, e.stepId, e.at])).toEqual([
      ['form_opened', 'player', null, at(0)],
      ['read_ran', 'research', uuid(100), at(1)],
      ['step_ran', 'research', uuid(1), at(2)],
      ['stock_chosen', 'player', uuid(2), at(3)],
      ['step_ran', 'research', uuid(2), at(3)],
      ['form_ended', 'code', uuid(2), at(3)],
      ['plan_followed', 'player', null, at(4)],
      ['plan_stopped', 'player', null, at(5)],
    ]);
    expect(new Set(entries.map((e) => e.entryId)).size).toBe(8);
    expect(storedEntries()).toHaveLength(8);
    for (let i = 1; i < entries.length; i += 1) expect(entries[i].seq).toBeGreaterThan(entries[i - 1].seq);
    expect(entries.map((e) => e.detail)).toEqual([
      { input: 'words' }, { route: 'idea', failed: null }, { kind: 'find', searched: true, failed: null, blocked: null },
      { symbol: 'ETN', by: 'player', fromContext: false }, { kind: 'fill', searched: true, failed: null, blocked: null },
      { end: 'complete', reason: null, open: [] }, { planId: id }, { planId: id },
    ]);
    expect(entries.map((e) => (e.run ? [e.run.stepNumber, e.run.pass, e.run.prompt.kind] : null))).toEqual([null, [0, null, 'read'], [1, 1, 'find'], null, [2, 2, 'fill'], null, null, null]);
    expect(Object.hasOwn(sessionDoc(id), EVENT_GAPS_FIELD)).toBe(false);
  });

  it('a pass-1 step, the player\'s choice, a pass-2 step: the choice comes before the step it began', async () => {
    const id = await open('Data centers are running short of power.', 'req-history-2');
    clock(1);
    state.turnQueue.push(readTurn('idea'));
    ok(await step(id, 100));
    clock(2);
    searched();
    state.turnQueue.push(FIND());
    expect(ok(await step(id, 1)).body.next).toBe('choose');
    clock(3);
    searched();
    state.turnQueue.push(EMPTY_FILL());
    ok(await step(id, 2, { choice: { symbol: 'ETN' } }));
    const entries = await readIdeaEvents(env.db, { uid: UID, sessionId: id });
    expect(entries.map((e) => [e.kind, e.stepId, e.at])).toEqual([
      ['form_opened', null, at(0)],
      ['read_ran', uuid(100), at(1)],
      ['step_ran', uuid(1), at(2)],
      ['stock_chosen', uuid(2), at(3)],
      ['step_ran', uuid(2), at(3)],
    ]);
    expect(entries[1]).toMatchObject({ by: 'research', detail: { route: 'idea', failed: null } });
    expect(entries[2]).toMatchObject({ detail: { kind: 'find', searched: true }, run: { pass: 1, stepNumber: 1 } });
    expect(entries[3]).toMatchObject({ by: 'player', detail: { symbol: 'ETN', by: 'player', fromContext: false } });
    expect(entries[4]).toMatchObject({ detail: { kind: 'fill' }, run: { pass: 2, stepNumber: 2 } });
    expect(entries[3].seq).toBeLessThan(entries[4].seq);
  });
});

describe('a retried step writes its entry once (section 3)', () => {
  it('a finished step sent again is answered as a replay and writes nothing; the read sent again is refused and writes nothing', async () => {
    const id = await planHistory();
    const before = JSON.stringify(storedEntries());
    clock(5);
    expect(ok(await step(id, 1)).body.replay).toBe(true);
    // main's rule (beta task 1.5): a read's step id belongs to the read, so once later steps ran it is refused
    expect((await step(id, 100)).body).toMatchObject({ error: 'invalid_intent', reason: 'read_done' });
    expect(ok(await post({ action: 'plan', op: 'save', sessionId: id })).body.replay).toBe(true);
    expect(ok(await post({ action: 'plan', op: 'stop', planId: id, rev: 1 })).body.replay).toBe(true);
    expect(JSON.stringify(storedEntries())).toBe(before);
  });
  it('a step that failed and is run again under the same id: the failure\'s entry, then the re-run\'s, each once', async () => {
    const id = await open('DE', 'req-history-3');
    clock(1);
    searched();
    state.turnQueue.push({ ok: false, reason: 'model_error_529', usage: null, attempts: 1, elapsedMs: 300, costUsd: null });
    expect((await step(id, 1)).body).toMatchObject({ error: 'step_failed', reason: 'model_error_529' });
    clock(2);
    searched();
    state.turnQueue.push(FILL());
    ok(await step(id, 1));
    clock(3);
    expect(ok(await step(id, 1)).body.replay).toBe(true);
    const entries = await readIdeaEvents(env.db, { uid: UID, sessionId: id });
    expect(entries.map((e) => [e.kind, e.at, e.detail.failed ?? null])).toEqual([
      ['form_opened', at(0), null], ['stock_chosen', at(0), null],
      ['step_ran', at(1), 'model_error_529'], ['step_ran', at(2), null], ['form_ended', at(2), null],
    ]);
    expect(entries[2].summary).toBe(STEP_FAILED_LINE);
    expect(new Set(entries.map((e) => e.entryId)).size).toBe(entries.length);
    expect(storedEntries()).toHaveLength(entries.length);
  });
});

describe('a step\'s attempt (review A4)', () => {
  it('a read\'s and a step\'s entries carry the start time beginStep stored, not the clock at the write, so a retried transaction builds the same ids (review A4)', async () => {
    state.onTurn = () => vi.setSystemTime(new Date(Date.now() + 5000)); // each model answer lands 5 s after its step began
    const id = await open('Data centers are running short of power.', 'req-attempt');
    clock(1);
    state.turnQueue.push(readTurn('idea'));
    ok(await step(id, 100));
    const readStarted = sessionDoc(id).lastStep.startedAt;
    clock(2);
    searched();
    state.turnQueue.push(FIND());
    ok(await step(id, 1));
    const stepStarted = sessionDoc(id).lastStep.startedAt;
    expect([readStarted, stepStarted]).toEqual([at(1), at(2)]);
    const entries = await readIdeaEvents(env.db, { uid: UID, sessionId: id });
    const read = entries.find((e) => e.kind === 'read_ran');
    const ran = entries.find((e) => e.kind === 'step_ran');
    // an entry keeps its attempt only in its id (model.js eventIdOf): the id is the one the stored start time gives
    expect(read.entryId).toBe(eventIdOf({ sessionId: id, kind: 'read_ran', stepId: uuid(100), attempt: readStarted }));
    expect(ran.entryId).toBe(eventIdOf({ sessionId: id, kind: 'step_ran', stepId: uuid(1), attempt: stepStarted }));
    // the write's own time is the later one (the 5 s), so an attempt taken from the clock would give another id
    expect([read.at, ran.at]).toEqual([new Date(Date.parse(readStarted) + 5000).toISOString(), new Date(Date.parse(stepStarted) + 5000).toISOString()]);
    expect(ran.entryId).not.toBe(eventIdOf({ sessionId: id, kind: 'step_ran', stepId: uuid(1), attempt: ran.at }));
    // the run tags the route hands over (review E3): the model's answer, the search's tally and the step's own time,
    // the 5 s the model took above; the method and the prompt as the step ran them
    expect(read.run).toEqual({
      stepNumber: 0, pass: null, model: 'claude-sonnet-5-5', attempts: 1, tokens: { input: 300, output: 40 }, modelCostUsd: 0.001, pricesAsOf: PRICES_AS_OF,
      modelElapsedMs: 400, searches: 0, searchCostUsd: 0, searchElapsedMs: null, elapsedMs: 5000, method: methodRefOf(BASELINE),
      prompt: { kind: 'read', list: null, wordsVersion: FORM_READ_WORDS_VERSION, systemSha256: expect.stringMatching(/^[0-9a-f]{64}$/) },
    });
    expect(ran.run).toEqual({
      stepNumber: 1, pass: 1, model: 'claude-sonnet-5-5', attempts: 1, tokens: { input: 8000, output: 900 }, modelCostUsd: 0.03, pricesAsOf: PRICES_AS_OF,
      modelElapsedMs: 900, searches: 1, searchCostUsd: 0.005, searchElapsedMs: 300, elapsedMs: 5000, method: methodRefOf(BASELINE),
      prompt: { kind: 'find', list: 'game', wordsVersion: FORM_WORDS_VERSION, systemSha256: expect.stringMatching(/^[0-9a-f]{64}$/) },
    });
    expect(ran.run.prompt.systemSha256).not.toBe(read.run.prompt.systemSha256);
  });
});

describe('the failed read (ruling 1 of 17 Dec 2026)', () => {
  it.each([
    ['the call failed', () => state.turnQueue.push({ ok: false, reason: 'model_error_529', usage: null, attempts: 1, elapsedMs: 300, costUsd: null }), 'model_error_529'],
    ['the call threw', () => {}, 'read_threw'],
    ['an answer code cannot read', () => state.turnQueue.push(turnOk(null)), 'unparseable_output'],
  ])('%s: its entry by code, its reason, the founder\'s line; the form goes on as an idea', async (_, queue, reason) => {
    const id = await open('Data centers are running short of power.', 'req-failed-read');
    clock(1);
    queue();
    const r = ok(await step(id, 100));
    expect(r.body.form.route).toMatchObject({ kind: 'idea', failed: reason });
    const entries = await readIdeaEvents(env.db, { uid: UID, sessionId: id });
    expect(entries.map((e) => e.kind)).toEqual(['form_opened', 'read_ran']);
    expect(entries[1]).toMatchObject({ by: 'code', stepId: uuid(100), detail: { route: 'idea', failed: reason }, summary: READ_FAILED_LINE });
    expect(entries[1].summary).toBe('The read of your words did not finish, so the research treats them as an idea.');
    expect((await readIdeaEventsForPlayer(env.db, { uid: UID, sessionId: id }))[1]).toEqual({
      kind: 'read_ran', by: 'code', at: at(1), summary: READ_FAILED_LINE, detail: { route: 'idea', failed: reason }, removed: null,
    });
  });
});

describe('one player\'s record (section 3)', () => {
  it('a second player reads none of the first player\'s entries, and cannot add to them', async () => {
    const id = await planHistory();
    state.user = { uid: OTHER };
    const theirs = await open('What about Deere?', 'req-other-1');
    expect(await readIdeaEvents(env.db, { uid: OTHER, sessionId: id })).toEqual([]);
    expect(await readIdeaEventsForPlayer(env.db, { uid: OTHER, sessionId: id })).toEqual([]);
    expect((await readIdeaEvents(env.db, { uid: OTHER, sessionId: theirs })).map((e) => e.userId)).toEqual([OTHER]);
    // the first player's form and plan, asked for by the second: refused, and nothing written to the record
    const before = JSON.stringify(storedEntries());
    clock(6);
    state.turnQueue.push(readTurn('idea'));
    expect((await step(id, 7)).statusCode).not.toBe(200);
    expect((await post({ action: 'plan', op: 'save', sessionId: id })).statusCode).not.toBe(200);
    expect((await post({ action: 'plan', op: 'stop', planId: id, rev: 2 })).statusCode).not.toBe(200);
    expect(JSON.stringify(storedEntries())).toBe(before);
  });
  it('a player id in the body is never the player\'s, on any path that writes: open, read, step, a failed step, save, stop', async () => {
    state.user = { uid: OTHER };
    const as = { uid: UID, userId: UID, playerId: UID };
    const idea = ok(await post({ action: 'form', op: 'open', requestId: 'req-body-1', text: 'Data centers are running short of power.', ...as })).body.session.sessionId;
    clock(1);
    state.turnQueue.push(readTurn('idea'));
    ok(await step(idea, 100, as));
    clock(2);
    searched();
    state.turnQueue.push({ ok: false, reason: 'model_error_529', usage: null, attempts: 1, elapsedMs: 300, costUsd: null });
    expect((await step(idea, 1, as)).body).toMatchObject({ error: 'step_failed' });
    clock(3);
    searched();
    state.turnQueue.push(FIND());
    ok(await step(idea, 1, as));
    const ticker = ok(await post({ action: 'form', op: 'open', requestId: 'req-body-2', text: 'DE', ...as })).body.session.sessionId;
    clock(4);
    searched();
    state.turnQueue.push(FILL());
    ok(await step(ticker, 2, as));
    clock(5);
    ok(await post({ action: 'plan', op: 'save', sessionId: ticker, ...as }));
    clock(6);
    ok(await post({ action: 'plan', op: 'stop', planId: ticker, rev: 1, ...as }));
    const stored = storedEntries();
    expect(stored.map((e) => e.kind).sort()).toEqual(['form_ended', 'form_opened', 'form_opened', 'plan_followed', 'plan_stopped', 'read_ran', 'step_ran', 'step_ran', 'step_ran', 'stock_chosen'].sort());
    expect([...new Set(stored.map((e) => e.userId))]).toEqual([OTHER]);
    expect(await readIdeaEvents(env.db, { uid: UID, sessionId: idea })).toEqual([]);
    expect(await readIdeaEvents(env.db, { uid: UID, sessionId: ticker })).toEqual([]);
    for (const id of [idea, ticker]) expect(Object.hasOwn(sessionDoc(id), EVENT_GAPS_FIELD)).toBe(false);
  });
  it.each([
    // a lost save (500), and a save refused as a cancellation (409; the refuter's note on E4): each failure hands the checks
    ['lost', true, 500, 'persist_failed'],
    ['refused as a cancellation', 'cancel', 409, 'step_in_flight'],
  ])('a step whose save was %s after its checks: its failure\'s entry keeps what the checks took out, the work it did and its run tags (review E4, E3)', async (_, lose, status, reason) => {
    const id = await open('Data centers are running short of power.', 'req-lost-save');
    clock(1);
    state.turnQueue.push(readTurn('idea'));
    ok(await step(id, 100));
    clock(2);
    searched();
    state.turnQueue.push(FIND());
    state.onTurn = () => vi.setSystemTime(new Date(Date.now() + 5000)); // the model answers 5 s after the step began
    state.loseSave = lose; // the step's save (the session update that completes it) fails once
    const r = await step(id, 1);
    // the player is told the step failed; the session keeps why
    expect([r.statusCode, r.body.error]).toEqual([status, 'step_failed']);
    expect(sessionDoc(id).lastStep).toMatchObject({ stepId: uuid(1), status: 'failed', error: reason });
    const entries = await readIdeaEvents(env.db, { uid: UID, sessionId: id });
    expect(entries.map((e) => e.kind)).toEqual(['form_opened', 'read_ran', 'step_ran']);
    const lost = entries[2];
    expect(lost).toMatchObject({ by: 'research', stepId: uuid(1), detail: { kind: 'find', failed: reason } });
    // counts and codes only (ruling Q-B): one sentence taken out, by its code; the step's one query and its links
    expect(lost.removed).toHaveLength(1);
    expect(Object.keys(lost.removed[0]).sort()).toEqual(['code', 'field', 'kind', 'text']);
    expect(lost.removed[0].text.length).toBeGreaterThan(0);
    expect(lost.work.queries).toHaveLength(1);
    expect(lost.work.links.length).toBeGreaterThan(0);
    // the call it paid for, whole (review E3): the model's answer, the search's tally and the step's own 5 s; a failed
    // step leaves the form's step count as it was (Q-G), so its number is the count before it
    expect(lost.run).toEqual({
      stepNumber: 0, pass: 1, model: 'claude-sonnet-5-5', attempts: 1, tokens: { input: 8000, output: 900 }, modelCostUsd: 0.03, pricesAsOf: PRICES_AS_OF,
      modelElapsedMs: 900, searches: 1, searchCostUsd: 0.005, searchElapsedMs: 300, elapsedMs: 5000, method: methodRefOf(BASELINE),
      prompt: { kind: 'find', list: 'game', wordsVersion: FORM_WORDS_VERSION, systemSha256: expect.stringMatching(/^[0-9a-f]{64}$/) },
    });
    // and the player's view of it holds codes only
    const [view] = (await readIdeaEventsForPlayer(env.db, { uid: UID, sessionId: id })).slice(2);
    expect(view.removed).toEqual([{ kind: lost.removed[0].kind, field: lost.removed[0].field, code: lost.removed[0].code }]);
  });
  it('a read whose save was lost: its failure\'s entry keeps the call it paid for, whole (review E3)', async () => {
    const id = await open('Data centers are running short of power.', 'req-lost-read');
    clock(1);
    state.turnQueue.push(readTurn('idea'));
    state.onTurn = () => vi.setSystemTime(new Date(Date.now() + 5000));
    state.loseSave = true;
    const r = await step(id, 100);
    expect([r.statusCode, r.body.error, r.body.reason]).toEqual([500, 'step_failed', 'persist_failed']);
    const entries = await readIdeaEvents(env.db, { uid: UID, sessionId: id });
    expect(entries.map((e) => e.kind)).toEqual(['form_opened', 'step_ran']);
    const [, lost] = entries;
    expect(lost).toMatchObject({ by: 'research', stepId: uuid(100), detail: { kind: 'read', failed: 'persist_failed' }, summary: STEP_FAILED_LINE });
    expect(lost.run).toEqual({
      stepNumber: 0, pass: null, model: 'claude-sonnet-5-5', attempts: 1, tokens: { input: 300, output: 40 }, modelCostUsd: 0.001, pricesAsOf: PRICES_AS_OF,
      modelElapsedMs: 400, searches: 0, searchCostUsd: 0, searchElapsedMs: null, elapsedMs: 5000, method: methodRefOf(BASELINE),
      prompt: { kind: 'read', list: null, wordsVersion: FORM_READ_WORDS_VERSION, systemSha256: expect.stringMatching(/^[0-9a-f]{64}$/) },
    });
  });
  it('the player reader returns no run tag, no work and no removed text: removed text is stored, internal', async () => {
    const id = await open('Data centers are running short of power.', 'req-removed');
    clock(1);
    state.turnQueue.push(readTurn('idea'));
    ok(await step(id, 100));
    clock(2);
    searched();
    state.turnQueue.push(FIND());
    ok(await step(id, 1));
    const internal = await readIdeaEvents(env.db, { uid: UID, sessionId: id });
    const find = internal.find((e) => e.kind === 'step_ran');
    // stored and internal: the removed sentence, the step's query and the link it checked
    expect(find.removed.length).toBeGreaterThan(0);
    expect(JSON.stringify(find.removed)).toContain('marmalade');
    expect(find.work.links.length).toBeGreaterThan(0);
    const views = await readIdeaEventsForPlayer(env.db, { uid: UID, sessionId: id });
    expect(views).toHaveLength(internal.length);
    for (const v of views) {
      expect(Object.keys(v)).toEqual(['kind', 'by', 'at', 'summary', 'detail', 'removed']);
      for (const r of v.removed ?? []) expect(Object.keys(r)).toEqual(['kind', 'field', 'code']);
    }
    const text = JSON.stringify(views);
    for (const word of ['marmalade', '"run"', '"work"', 'queries', 'links', 'claude-sonnet', 'modelCostUsd', 'stepNumber', 'news1.example.com']) expect(text, word).not.toContain(word);
    // and nothing the route logged on the way holds it
    expect(logged.filter(([, line]) => line.includes('marmalade'))).toEqual([]);
  });
});

describe('no `undefined` in what is stored (section 3)', () => {
  it('none in any stored entry, deep, nor in the stored plan (planOf\'s output, as savePlan wrote it and stopPlan changed it)', async () => {
    const id = await planHistory();
    const idea = await open('Data centers are running short of power.', 'req-undefined');
    clock(5);
    state.turnQueue.push({ ok: false, reason: 'aborted', usage: null, attempts: 1, elapsedMs: 300, costUsd: null });
    ok(await step(idea, 100));
    clock(6);
    searched();
    state.turnQueue.push(FIND());
    ok(await step(idea, 1));
    const stored = storedEntries();
    expect(stored.length).toBeGreaterThan(9);
    expect(stored.flatMap((e) => undefinedPathsOf(e).map((p) => `${e.kind}${p}`))).toEqual([]);
    // the store keeps what it is handed; the double clones it as Firestore would refuse an undefined
    const plan = env.doc(`ideaPlans/${id}`);
    expect(plan).toMatchObject({ status: 'ended' });
    expect(undefinedPathsOf(plan)).toEqual([]);
  });
});

describe('a builder that throws never blocks the player and is never silent (ruling 5)', () => {
  it.each([
    ['form_opened', async () => ok(await post({ action: 'form', op: 'open', requestId: 'req-gap-open', text: 'Data centers are running short of power.' }))],
    ['read_ran', async (id) => { state.turnQueue.push(readTurn('idea')); return ok(await step(id, 100)); }],
    ['step_ran', async (id) => { state.turnQueue.push(readTurn('idea')); ok(await step(id, 100)); state.throwKind = 'step_ran'; searched(); state.turnQueue.push(FIND()); return ok(await step(id, 1)); }],
    ['step_failed', async (id) => { state.turnQueue.push(readTurn('idea')); ok(await step(id, 100)); state.throwKind = 'step_failed'; searched(); state.turnQueue.push({ ok: false, reason: 'model_error_529', usage: null, attempts: 1, elapsedMs: 300, costUsd: null }); return step(id, 1); }],
  ])('%s: the thing is written and answered as before, the session counts one gap, the answer hides it, one log line', async (kind, act) => {
    let id;
    let answer;
    if (kind === 'form_opened') {
      state.throwKind = kind;
      answer = await act();
      id = answer.body.session.sessionId;
    } else {
      id = await open('Data centers are running short of power.', `req-gap-${kind}`);
      clock(1);
      if (kind === 'read_ran') state.throwKind = kind;
      logged = [];
      answer = await act(id);
    }
    const s = sessionDoc(id);
    expect(s[EVENT_GAPS_FIELD]).toBe(1);
    const kinds = (await readIdeaEvents(env.db, { uid: UID, sessionId: id })).map((e) => e.kind);
    expect(kinds).not.toContain(kind === 'step_failed' ? 'step_ran' : kind);
    // the answer the player gets never shows the count: the one that carried the gap (review C2), and the read-back
    expect(answer.body).toBeTruthy();
    expect(JSON.stringify(answer.body)).not.toContain(EVENT_GAPS_FIELD);
    expect(JSON.stringify((await readBack(id)).body)).not.toContain(EVENT_GAPS_FIELD);
    const lines = logged.filter(([, line]) => line.includes('[idea-events]'));
    expect(lines).toHaveLength(1);
    expect(lines[0][0]).toBe('error');
    expect(lines[0][1]).toContain(`session ${id}`);
    expect(lines[0][1]).toContain(`test: the ${kind} builder threw`);
    expect(logged.filter(([, line]) => line.includes('marmalade'))).toEqual([]);
  });
  it('the read is stored as without the record: the form, its route, the step and the record are the same', async () => {
    const idOf = async (throwKind, requestId) => {
      clock(0);
      const id = await open('Data centers are running short of power.', requestId);
      clock(1);
      state.throwKind = throwKind;
      state.turnQueue.push(readTurn('idea'));
      ok(await step(id, 100));
      state.throwKind = null;
      return id;
    };
    const a = await idOf('read_ran', 'req-gap-a');
    const b = await idOf(null, 'req-gap-b');
    // what the read wrote: the form, its step and the session's counts and time (ids differ between the two forms)
    const written = (id) => { const s = sessionDoc(id); return JSON.parse(JSON.stringify({ form: s.form, lastStep: s.lastStep, stepsUsed: s.stepsUsed, status: s.status, updatedAt: s.updatedAt }).replaceAll(id, 'X')); };
    expect(written(a)).toEqual(written(b));
    expect(written(a).form.route).toMatchObject({ kind: 'idea', failed: null });
    expect(sessionDoc(a)[EVENT_GAPS_FIELD]).toBe(1);
    expect(Object.hasOwn(sessionDoc(b), EVENT_GAPS_FIELD)).toBe(false);
  });
  it.each(['plan_followed', 'plan_stopped'])('%s: the plan is written, the form session counts one gap', async (kind) => {
    const id = await open('DE', `req-gap-${kind}`);
    clock(1);
    searched();
    state.turnQueue.push(FILL());
    ok(await step(id, 1));
    if (kind === 'plan_followed') state.throwKind = kind;
    clock(2);
    logged = [];
    const saved = ok(await post({ action: 'plan', op: 'save', sessionId: id }));
    expect(saved.body.plan).toMatchObject({ status: 'following' });
    if (kind === 'plan_stopped') {
      state.throwKind = kind;
      clock(3);
      expect(ok(await post({ action: 'plan', op: 'stop', planId: id, rev: 1 })).body.plan).toMatchObject({ status: 'ended' });
    }
    expect(sessionDoc(id)[EVENT_GAPS_FIELD]).toBe(1);
    const kinds = (await readIdeaEvents(env.db, { uid: UID, sessionId: id })).map((e) => e.kind);
    expect(kinds).not.toContain(kind);
    expect(logged.filter(([, line]) => line.includes('[idea-events]'))).toHaveLength(1);
  });
});
