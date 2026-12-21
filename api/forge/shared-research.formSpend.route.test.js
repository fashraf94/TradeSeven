// api/forge/shared-research.formSpend.route.test.js
//
// The research form's paid calls on the player's ledger, AT THE ROUTE (beta task 2.3, session 2), on the atomic
// in-memory double run under the server SDK's rule that no read follows a write in a transaction (strictDb below), the
// model, the search and the market reads as seams (no network). What is held:
//   - every paid call is made with its reservation open: the mocked model and search each look, at the moment they are
//     called, for the step's open reservation on the research_forms line, of the step's own kind; after the step, it is
//     settled at the real charge;
//   - a refused reservation answers the approved line (month_limit, research_paused) or the existing step_in_flight,
//     makes no call and no search and writes nothing of the step; a refusal for no room or a stop is counted once,
//     outside the transaction, and the answer never waits for it;
//   - the step's request ceiling, in UTF-8 bytes, answers with the form's own line (form_step_too_large, the founder's
//     answer 1 of 17 Dec 2026; the older steps keep prompt_too_large): no call, one log line of lengths only, the search
//     settled;
//   - the player's id is the signed-in one: a player id in the body is never read;
//   - a request that throws after its reservation and before a writer takes the step (a store read that fails) closes
//     it by what it had started (review SA-1, SB-2); the read's two closers settle what its call cost (review SC-1);
//   - with the form's switch off, nothing under playerSpend is touched by the route's transactions or stored (the
//     planOff golden, which sees every read, is the guard for reads; review SC-6).

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { FieldValue } from 'firebase-admin/firestore';
import { parse } from '@babel/parser';
import { makeSrFirestore } from '../_utils/sharedResearch/__fixtures__/srFirestore.js';
import { PARSE_OPTIONS } from '../_utils/filmRoom/__fixtures__/jsSource.js';

const state = vi.hoisted(() => ({
  mode: 'on', builder: 'on', questions: 'on', form: 'allowlist', universe: 'off', allowlisted: true, user: { uid: 'u1' }, db: null,
  turns: [], turnQueue: [], retrievals: [], retrievalQueue: [], atCall: [], counted: [], failGet: null, holdCount: null,
  failRead: null, failGetOnce: null, waited: [], throwFormRead: false, tooLarge: false, logs: [],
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
vi.mock('../_utils/shadowLogger.js', () => ({ logConversation: async (r) => { state.logs.push(r); return true; } }));
vi.mock('@vercel/functions', () => ({ waitUntil: (p) => { state.waited.push(p); return p; } }));
/** The step's reservations open in the store right now (the model and the search look at the moment they are called). */
const openNow = () => [...state.env.store.keys()].filter((k) => /^playerSpend\/[^/]+\/ops\//.test(k)).map((k) => state.env.doc(k)).filter((op) => op.state === 'reserved');
vi.mock('../_utils/sharedResearch/modelTurn.js', async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    runTurn: async (args) => {
      state.turns.push(args);
      state.atCall.push(['model', openNow().map((op) => ({ uid: op.uid, purpose: op.purpose, line: op.line }))]);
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
      state.atCall.push(['search', openNow().map((op) => ({ uid: op.uid, purpose: op.purpose, line: op.line }))]);
      const next = state.retrievalQueue.shift();
      if (typeof next === 'function') return next(args);
      return next ?? { items: [], costDollars: 0, elapsedMs: 5, readAt: new Date().toISOString() };
    },
  };
});
vi.mock('../_utils/sharedResearch/form.js', async (importOriginal) => {
  const real = await importOriginal();
  return { ...real, formReadOf: (...args) => { if (state.throwFormRead) throw new Error('test: formReadOf threw'); return real.formReadOf(...args); } };
});
vi.mock('../_utils/sharedResearch/promptBudget.js', async (importOriginal) => {
  const real = await importOriginal();
  return { ...real, fitPrompt: (args) => (state.tooLarge ? { ok: false, error: 'prompt_too_large', tokens: 99_999 } : real.fitPrompt(args)) };
});
vi.mock('../_utils/sharedResearch/formMarket.js', () => ({
  readLastClose: async () => ({ ok: true, close: 400, date: '2026-12-09' }),
  readEarningsDates: async () => ({ ok: true, dates: {} }),
}));

const { default: handler } = await import('./shared-research.js');
const { resetUidRateLimits } = await import('../_utils/sharedResearch/gate.js');
const { SR_SERVER_COPY } = await import('../_utils/sharedResearch/copy.js');
const { formSpendOpIdOf } = await import('../_utils/sharedResearch/formSpend.js');
const { reservePlayerSpend } = await import('../_utils/playerSpend/store.js');
const { OPEN_MAX, SEARCH_SET_ASIDE_USD } = await import('../_utils/playerSpend/limits.js');
const { usdOf, incurredChargeNanos } = await import('../_utils/playerSpend/money.js');
const { ledgerWith, lineLimit, reserveLimit, argsOf, priced } = await import('../_utils/playerSpend/__fixtures__/spendFixtures.js');

const UID = 'u1';
const NOW = '2026-12-17T15:00:00.000Z';
const LEDGER = `playerSpend/${UID}`;
const SWITCH = 'playerSpendConfig/switch';
const AGENT = { ownerId: UID, name: 'Atlas', archetype: 'contrarian', loadouts: { baggerbomb: { archetype: 'momentum_chaser', book: null } } };
const res = () => { const r = { statusCode: null, body: null }; r.status = (c) => { r.statusCode = c; return r; }; r.json = (b) => { r.body = b; return r; }; r.setHeader = () => r; return r; };
const post = async (body) => { resetUidRateLimits(); const r = res(); await handler({ method: 'POST', headers: {}, query: {}, body }, r); return r; };
const USAGE = { input: 8000, output: 900 };
const turnOk = (output) => ({ ok: true, output, usage: USAGE, model: 'claude-sonnet-5-5', attempts: 1, elapsedMs: 900, costUsd: 0.03, stopReason: 'end_turn' });
const READ_IDEA = () => ({ ok: true, output: { reading: 'idea', area: null, company: null, noneKind: null, plain: 'The player states a trend.' }, usage: { input: 300, output: 40 }, model: 'claude-sonnet-5-5', attempts: 1, elapsedMs: 400, costUsd: 0.001, stopReason: 'end_turn' });
const uuid = (n) => `9a8b7c6d-5e4f-4a3b-8c2d-${String(n).padStart(12, '0')}`;
const ITEMS = [1, 2, 3].map((index) => ({
  index, url: `https://news${index}.example.com/story-${index}`, title: `Story ${index}`, host: `news${index}.example.com`, publishedDate: '2026-12-01T00:00:00.000Z', highlights: [`Highlight ${index}`],
}));
const searched = (over = {}) => state.retrievalQueue.push({ items: ITEMS, costDollars: 0.005, elapsedMs: 300, readAt: new Date().toISOString(), ...over });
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

/** The server SDK's rule, which the double does not keep: in one transaction, no read after a write. */
const READ_AFTER_WRITE = 'Firestore transactions require all reads to be executed before all writes.';
/**
 * The double under the SDK's rule. Each transaction's operations are logged ([op, path]); `state.failGet` makes one
 * path's read reject in every transaction, `state.failGetOnce` in the next one only; `state.failRead` makes one
 * path's plain read (outside a transaction) reject; the refusal count's write (outside any transaction) is recorded as
 * sent, merge and increment included, and may be held (`state.holdCount`).
 */
const UNAVAILABLE = () => Object.assign(new Error('UNAVAILABLE: the read failed'), { code: 14 });
function strictDb(db) {
  return {
    ...db,
    collection: (name) => {
      const c = db.collection(name);
      if (name !== 'playerSpendRefusals') {
        if (!state.failRead?.startsWith(`${name}/`)) return c;
        return { ...c, doc: (id) => { const ref = c.doc(id); return ref.path === state.failRead ? { ...ref, get: () => Promise.reject(UNAVAILABLE()) } : ref; } };
      }
      return { ...c, doc: (id) => ({ path: `${name}/${id}`, set: async (data, opts) => { state.counted.push({ path: `${name}/${id}`, data, opts }); if (state.holdCount) await state.holdCount; } }) };
    },
    runTransaction: (fn, opts) => db.runTransaction((tx) => {
      let wrote = false;
      const ops = [];
      state.txs.push(ops);
      const w = (op) => (ref, ...a) => { wrote = true; ops.push([op, ref.path]); return tx[op](ref, ...a); };
      return fn({
        ...tx,
        get: (ref) => {
          if (wrote) throw new Error(READ_AFTER_WRITE);
          ops.push(['get', ref.path]);
          if (state.failGet && ref.path === state.failGet) return Promise.reject(UNAVAILABLE());
          if (state.failGetOnce && ref.path === state.failGetOnce) { state.failGetOnce = null; return Promise.reject(UNAVAILABLE()); }
          return tx.get(ref);
        },
        create: w('create'), set: w('set'), update: w('update'), delete: w('delete'),
      });
    }, opts),
  };
}

const isSpend = (p) => typeof p === 'string' && p.startsWith('playerSpend');
const opsOf = () => [...state.env.store.keys()].filter((k) => k.startsWith(`${LEDGER}/ops/`)).map((k) => state.env.doc(k));
const sessionOf = (id) => state.env.doc(`sharedResearchSessions/${id}`);
const settledCharge = ({ usage = USAGE, search = 0.005 } = {}) => usdOf(priced({ inputTokens: usage.input, outputTokens: usage.output }) + (search ? incurredChargeNanos(search) : 0));
async function linesOf(fn) {
  const lines = [];
  const spies = ['log', 'info', 'warn', 'error', 'debug'].map((m) => vi.spyOn(console, m).mockImplementation((...args) => { lines.push([m, args.join(' ')]); }));
  try { return { out: await fn(), lines }; } finally { for (const s of spies) s.mockRestore(); }
}
const tick = () => new Promise((r) => setTimeout(r, 0));
const openTicker = async (requestId = 'req-t') => (await post({ action: 'form', op: 'open', requestId, text: 'DE' })).body.session.sessionId;
const openSentence = async (requestId = 'req-s') => (await post({ action: 'form', op: 'open', requestId, text: 'Data centers are running short of power.' })).body.session.sessionId;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(NOW));
  const env = makeSrFirestore({ 'agents/agent-1': AGENT, 'peerRankings/DE': { ticker: 'DE', name: 'Deere & Company', sector: 'Industrials' } });
  Object.assign(state, {
    mode: 'on', builder: 'on', questions: 'on', form: 'allowlist', universe: 'off', allowlisted: true, user: { uid: UID }, env, db: strictDb(env.db),
    turns: [], turnQueue: [], retrievals: [], retrievalQueue: [], atCall: [], counted: [], txs: [], failGet: null, holdCount: null,
    failRead: null, failGetOnce: null, waited: [], throwFormRead: false, tooLarge: false, logs: [],
  });
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

describe('the strict database (the go\'s proof)', () => {
  it('a read after a write in one transaction fails; a read before it does not', async () => {
    const ref = state.env.db.collection('scratch').doc('a');
    await expect(state.db.runTransaction(async (tx) => { tx.set(ref, { n: 1 }); await tx.get(ref); })).rejects.toThrow(READ_AFTER_WRITE);
    await expect(state.db.runTransaction(async (tx) => { await tx.get(ref); tx.set(ref, { n: 1 }); return 'ok'; })).resolves.toBe('ok');
  });
});

describe('every paid call is made with its reservation open, and settled after (the go\'s items 1 and 4)', () => {
  it('a ticker form\'s step: its search and its model call each made while the step\'s fill reservation is open; then settled at the real charge', async () => {
    const id = await openTicker();
    expect(opsOf()).toEqual([]); // opening a form is no paid call
    searched();
    state.turnQueue.push(FILL());
    const r = await post({ action: 'form', op: 'step', sessionId: id, stepId: uuid(1) });
    expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
    const open = [{ uid: UID, purpose: 'form_fill', line: 'research_forms' }];
    expect(state.atCall).toEqual([['search', open], ['model', open]]);
    const [op] = opsOf();
    expect(op).toMatchObject({
      opId: formSpendOpIdOf({ sessionId: id, stepId: uuid(1), attempt: NOW }), uid: UID, sessionId: id, state: 'settled', closedBy: 'settle', chargeUsd: settledCharge(),
    });
    expect(state.env.doc(LEDGER).open).toEqual({});
    // every transaction kept the SDK's rule, and none made more than one ledger call
    for (const ops of state.txs) expect(ops.filter(([op, p]) => op === 'get' && p === LEDGER).length).toBeLessThanOrEqual(1);
  });

  it('a sentence form\'s read and its find: the read\'s call made under its read reservation (no search), the find\'s search and call under its find reservation; each settled', async () => {
    const id = await openSentence();
    state.turnQueue.push(READ_IDEA());
    expect((await post({ action: 'form', op: 'step', sessionId: id, stepId: uuid(100) })).statusCode).toBe(200);
    searched();
    state.turnQueue.push(FIND());
    expect((await post({ action: 'form', op: 'step', sessionId: id, stepId: uuid(1) })).statusCode).toBe(200);
    expect(state.atCall).toEqual([
      ['model', [{ uid: UID, purpose: 'form_read', line: 'research_forms' }]],
      ['search', [{ uid: UID, purpose: 'form_find', line: 'research_forms' }]],
      ['model', [{ uid: UID, purpose: 'form_find', line: 'research_forms' }]],
    ]);
    const ops = opsOf();
    expect(ops.map((o) => [o.purpose, o.state, o.searches.count])).toEqual(expect.arrayContaining([['form_read', 'settled', 0], ['form_find', 'settled', 1]]));
    expect(ops.find((o) => o.purpose === 'form_read').chargeUsd).toBe(settledCharge({ usage: { input: 300, output: 40 }, search: null }));
    expect(state.env.doc(LEDGER).open).toEqual({});
  });

  it('a replay of a finished step makes no reservation', async () => {
    const id = await openTicker();
    searched();
    state.turnQueue.push(FILL());
    await post({ action: 'form', op: 'step', sessionId: id, stepId: uuid(1) });
    const before = JSON.stringify(opsOf());
    const again = await post({ action: 'form', op: 'step', sessionId: id, stepId: uuid(1) });
    expect(again.statusCode).toBe(200);
    expect(state.turns).toHaveLength(1);
    expect(JSON.stringify(opsOf())).toBe(before);
    expect(state.txs.at(-1).filter(([, p]) => isSpend(p))).toEqual([]);
  });

  it('a model error whose usage is not known leaves the reservation open (the sweep charges it); a cut-off reply with its usage is settled', async () => {
    const id = await openTicker();
    searched();
    state.turnQueue.push({ ok: false, reason: 'model_error_529', usage: null, model: 'claude-sonnet-5-5', attempts: 2, elapsedMs: 900, costUsd: null, stopReason: null });
    await linesOf(() => post({ action: 'form', op: 'step', sessionId: id, stepId: uuid(1) }));
    expect(opsOf().map((o) => o.state)).toEqual(['reserved']);
    // the stale reservation stays open; the next step (a new attempt) reserves its own
    searched();
    state.turnQueue.push({ ...FILL(), ok: false, reason: 'output_cut_off', output: undefined, stopReason: 'max_tokens' });
    vi.setSystemTime(new Date('2026-12-17T15:05:00.000Z'));
    await linesOf(() => post({ action: 'form', op: 'step', sessionId: id, stepId: uuid(1) }));
    const second = opsOf().find((o) => o.reservedAt === '2026-12-17T15:05:00.000Z');
    expect(second).toMatchObject({ state: 'settled', chargeUsd: settledCharge() });
  });
});

describe('a request that throws after its reservation, before a writer takes the step (review SA-1, SB-2; the go\'s item 5)', () => {
  /** The step, a read failing where named; the answer is the throw's (a server error), as on main. */
  const thrown = async (id, stepId = uuid(1)) => {
    const { out: r, lines } = await linesOf(() => post({ action: 'form', op: 'step', sessionId: id, stepId }));
    expect(r.statusCode).toBe(500);
    expect(r.body).toMatchObject({ error: 'server_error' });
    return lines;
  };
  /** The close's own transaction: the session read, then the one ledger call, and nothing written but the ledger. */
  const expectCloseOnly = (ops, id) => {
    expect(ops[0]).toEqual(['get', `sharedResearchSessions/${id}`]);
    expect(ops.filter(([op, p]) => op !== 'get' && !isSpend(p))).toEqual([]);
    expect(ops.filter(([op, p]) => op === 'get' && p === LEDGER)).toHaveLength(1);
  };
  it('the day\'s count read fails before anything was made: no search, no call; released; the step left running, as on main', async () => {
    const id = await openTicker();
    state.failRead = `sharedResearchQuota/${UID}`;
    await thrown(id);
    expect(state.retrievals).toEqual([]);
    expect(state.turns).toEqual([]);
    expect(opsOf().map((o) => [o.purpose, o.state, o.chargeUsd])).toEqual([['form_fill', 'released', 0]]);
    expect(sessionOf(id).lastStep).toMatchObject({ stepId: uuid(1), status: 'running', startedAt: NOW });
    expectCloseOnly(state.txs.at(-1), id);
  });
  it('the same for the read: released', async () => {
    const id = await openSentence();
    state.failRead = `sharedResearchQuota/${UID}`;
    await thrown(id, uuid(100));
    expect(state.turns).toEqual([]);
    expect(opsOf().map((o) => [o.purpose, o.state])).toEqual([['form_read', 'released']]);
  });
  it('the partner\'s read fails after the search, before the call: the search settled, nothing more', async () => {
    const id = await openTicker();
    searched();
    state.failRead = 'agents/agent-1';
    await thrown(id);
    expect(state.retrievals).toHaveLength(1);
    expect(state.turns).toEqual([]);
    const [op] = opsOf();
    expect(op).toMatchObject({ state: 'settled', chargeUsd: usdOf(incurredChargeNanos(0.005)), attemptsMade: 0, searchesMade: 1 });
  });
  it('the search throws: settled at its set-aside, no call', async () => {
    const id = await openTicker();
    state.retrievalQueue.push(() => { throw new Error('test: the search threw'); });
    await thrown(id);
    expect(state.turns).toEqual([]);
    expect(opsOf()[0]).toMatchObject({ state: 'settled', searchChargeUsd: SEARCH_SET_ASIDE_USD, modelChargeUsd: 0 });
  });
  it('the names read fails after the call: the call and the search settled at the real charge', async () => {
    const id = await openTicker();
    searched();
    state.turnQueue.push(FILL());
    state.failRead = 'peerRankings/CAT';
    await thrown(id);
    expect(state.turns).toHaveLength(1);
    expect(opsOf()[0]).toMatchObject({ state: 'settled', chargeUsd: settledCharge() });
    expect(state.env.doc(LEDGER).open).toEqual({});
  });
  it('the call itself throws: left open, for the sweep to charge its maximum (it may have been billed)', async () => {
    const id = await openTicker();
    searched();
    // no model answer queued: the model's seam throws
    const txs = state.txs.length;
    await thrown(id);
    expect(opsOf().map((o) => o.state)).toEqual(['reserved']);
    expect(state.txs.slice(txs).flat().filter(([op, p]) => op !== 'get' && isSpend(p)).length).toBe(2); // the reservation's create and set only
  });
  it('a replay whose day\'s count read fails: nothing to close, no close run, nothing touched', async () => {
    const id = await openTicker();
    searched();
    state.turnQueue.push(FILL());
    await post({ action: 'form', op: 'step', sessionId: id, stepId: uuid(1) });
    const before = JSON.stringify(opsOf());
    const txs = state.txs.length;
    state.failRead = `sharedResearchQuota/${UID}`;
    const lines = await thrown(id);
    expect(JSON.stringify(opsOf())).toBe(before);
    expect(state.txs.slice(txs).flat().filter(([, p]) => isSpend(p))).toEqual([]);
    // a replay made no reservation, so no close transaction runs and none is logged as left open (battery T9)
    expect(state.txs.length - txs).toBe(1); // beginStep's own
    expect(lines.filter(([, l]) => l.includes('PLAYER_SPEND_NOT_CLOSED'))).toEqual([]);
  });
});

describe('the read\'s two closers settle what its call cost (review SC-1)', () => {
  it('the read\'s call made, then a throw before its save: settled at the call\'s usage, never released nor left open (fix check M4, M5)', async () => {
    const id = await openSentence();
    state.turnQueue.push(() => { state.throwFormRead = true; return READ_IDEA(); });
    const { out: r } = await linesOf(() => post({ action: 'form', op: 'step', sessionId: id, stepId: uuid(100) }));
    expect(r.statusCode).toBe(500);
    expect(state.turns).toHaveLength(1);
    expect(opsOf()).toHaveLength(1);
    expect(opsOf()[0]).toMatchObject({ purpose: 'form_read', state: 'settled', chargeUsd: settledCharge({ usage: { input: 300, output: 40 }, search: null }) });
  });
  it('a read whose answer is no use but whose usage is known: settled at that usage, never released', async () => {
    const id = await openSentence();
    state.turnQueue.push({ ...READ_IDEA(), ok: false, reason: 'model_refusal', output: undefined, usage: { input: 300, output: 5 }, stopReason: 'refusal' });
    const r = await post({ action: 'form', op: 'step', sessionId: id, stepId: uuid(100) });
    expect(r.statusCode).toBe(200);
    expect(opsOf()[0]).toMatchObject({ purpose: 'form_read', state: 'settled', chargeUsd: settledCharge({ usage: { input: 300, output: 5 }, search: null }) });
  });
  it('a read whose save is lost: failStep settles the call at its usage, never releases it', async () => {
    const id = await openSentence();
    // armed once the call is made: the next session read is recordRead's; failStep's, after it, answers
    state.turnQueue.push(() => { state.failGetOnce = `sharedResearchSessions/${id}`; return READ_IDEA(); });
    const { out: r } = await linesOf(() => post({ action: 'form', op: 'step', sessionId: id, stepId: uuid(100) }));
    expect(r.statusCode).toBe(500);
    expect(r.body).toMatchObject({ error: 'step_failed', reason: 'persist_failed' });
    expect(opsOf()[0]).toMatchObject({ purpose: 'form_read', state: 'settled', chargeUsd: settledCharge({ usage: { input: 300, output: 40 }, search: null }) });
  });
});

describe('a refused reservation (the go\'s item 3)', () => {
  const fullOpen = async () => {
    const db = state.env.db;
    for (let i = 0; i < OPEN_MAX; i += 1) {
      const r = await db.runTransaction((tx) => reservePlayerSpend(tx, db, argsOf({ opId: `o${i}`, nowIso: NOW, searches: 0, model: { ...argsOf().model, attempts: 1 } })));
      expect(r.ok).toBe(true);
    }
  };
  it.each([
    ['no room left this month', { [LEDGER]: ledgerWith({ research_forms: [lineLimit('research_forms') + reserveLimit, reserveLimit] }) }, null, 429, 'month_limit', 'month_limit'],
    ['the switch stopped', { [SWITCH]: { paidCalls: 'stopped' } }, null, 503, 'research_paused', 'paid_calls_stopped'],
    ['a read of the switch that fails', {}, SWITCH, 503, 'research_paused', null],
    ['the open list full', {}, 'full', 409, 'step_in_flight', null],
  ])('%s: the line, no call, no search, nothing of the step written; counted only for no room or a stop', async (_, seed, setup, status, code, counted) => {
    const id = await openTicker();
    for (const [k, v] of Object.entries(seed)) state.env.store.set(k, structuredClone(v));
    if (setup === 'full') await fullOpen();
    else if (setup) state.failGet = setup;
    const session = JSON.stringify(sessionOf(id));
    const quota = JSON.stringify(state.env.doc(`sharedResearchQuota/${UID}`));
    const opsBefore = JSON.stringify(opsOf());
    const { out: r, lines } = await linesOf(async () => { const x = await post({ action: 'form', op: 'step', sessionId: id, stepId: uuid(1) }); await tick(); return x; });
    expect(r.statusCode).toBe(status);
    expect(r.body).toEqual({ error: code, message: SR_SERVER_COPY[code] });
    expect(JSON.stringify(r.body)).not.toMatch(/\$|\d/); // no figure of any kind in the answer
    expect(state.turns).toEqual([]);
    expect(state.retrievals).toEqual([]);
    expect(JSON.stringify(sessionOf(id))).toBe(session); // no lastStep, no form
    expect(JSON.stringify(state.env.doc(`sharedResearchQuota/${UID}`))).toBe(quota);
    expect(JSON.stringify(opsOf())).toBe(opsBefore);
    if (counted) {
      expect(state.counted).toHaveLength(1);
      const [c] = state.counted;
      expect(c.path).toBe(`playerSpendRefusals/2026-12_${UID}`);
      expect(c.opts).toEqual({ merge: true });
      expect(c.data).toMatchObject({ v: 1, uid: UID, month: '2026-12', updatedAt: NOW });
      expect(Object.keys(c.data.counts)).toEqual([counted]);
      expect(c.data.counts[counted].isEqual(FieldValue.increment(1))).toBe(true);
    } else {
      expect(state.counted).toEqual([]);
      // never handed to the count at all: the count's own refusal of an uncounted code would log a line
      expect(lines.filter(([, l]) => l.includes('PLAYER_SPEND_REFUSAL_COUNT'))).toEqual([]);
    }
  });

  it('the approved lines, word for word (the founder\'s answers 1 and 2 of 17 Dec 2026); the older steps\' line unchanged', () => {
    expect(SR_SERVER_COPY.month_limit).toBe("This month's research steps are used. I can take the next step from the first day of next month; your form is kept as it is, and you can still open it or close it.");
    expect(SR_SERVER_COPY.research_paused).toBe("I can't take research steps right now. Your form is kept as it is, and you can still open it or close it.");
    expect(SR_SERVER_COPY.form_step_too_large).toBe('This step had more to read than a step can take, so it stopped before giving an answer. You can close this form.');
    expect(SR_SERVER_COPY.prompt_too_large).toBe('This investigation holds more than one step can read. Close it, or save what it found as an idea.');
    expect(SR_SERVER_COPY.step_in_flight).toBe('A step is already running for this investigation.');
  });

  it('the count never delays the answer: with its write never confirming and no timer ever firing, the answer comes on promise turns alone', async () => {
    const id = await openTicker();
    state.env.store.set(SWITCH, { paidCalls: 'stopped' });
    state.holdCount = new Promise(() => {}); // never settles
    // no timer fires from here on: a route that waited for the count (its write, or its deadline) would never answer
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
    vi.setSystemTime(new Date(NOW));
    const spies = ['warn', 'error'].map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
    let answered = null;
    post({ action: 'form', op: 'step', sessionId: id, stepId: uuid(1) }).then((r) => { answered = r; });
    for (let i = 0; i < 5_000 && answered === null; i += 1) await Promise.resolve();
    for (const s of spies) s.mockRestore();
    expect(answered, 'the answer waited for the count').not.toBeNull();
    expect(answered.statusCode).toBe(503);
    expect(answered.body.error).toBe('research_paused');
    expect(state.counted).toHaveLength(1);
    expect(vi.getTimerCount()).toBe(1); // the count's own deadline, still pending: the answer did not wait for it
  });

  it('on the platform, the count is handed to waitUntil, so it outlives the answer (review SC-4)', async () => {
    const CONTEXT = Symbol.for('@vercel/request-context');
    globalThis[CONTEXT] = { get: () => ({ waitUntil: () => undefined }) };
    try {
      const id = await openTicker();
      state.env.store.set(SWITCH, { paidCalls: 'stopped' });
      const { out: r } = await linesOf(() => post({ action: 'form', op: 'step', sessionId: id, stepId: uuid(1) }));
      expect(r.statusCode).toBe(503);
      expect(state.waited).toHaveLength(1);
      await state.waited[0];
      expect(state.counted).toHaveLength(1);
    } finally {
      delete globalThis[CONTEXT];
    }
    // off the platform, nothing is handed to it
    state.waited = [];
    const id2 = await openTicker('req-t2');
    await linesOf(() => post({ action: 'form', op: 'step', sessionId: id2, stepId: uuid(2) }));
    expect(state.waited).toEqual([]);
  });

  it('a count write that fails is logged only: the answer is the same', async () => {
    const id = await openTicker();
    state.env.store.set(SWITCH, { paidCalls: 'stopped' });
    state.holdCount = Promise.reject(new Error('UNAVAILABLE: the count failed'));
    state.holdCount.catch(() => {});
    const { out: r, lines } = await linesOf(async () => { const x = await post({ action: 'form', op: 'step', sessionId: id, stepId: uuid(1) }); await tick(); return x; });
    expect(r.body).toEqual({ error: 'research_paused', message: SR_SERVER_COPY.research_paused });
    expect(lines.filter(([, l]) => l.includes('PLAYER_SPEND_REFUSAL_COUNT_FAILED'))).toHaveLength(1);
  });
});

describe('the step\'s request ceiling, in UTF-8 bytes (the go\'s item 2)', () => {
  /**
   * Only the answer's code changed (the founder's answer 1): every record of the refused step still names its reason,
   * prompt_too_large: the session's last step, the form's failed step, the step's event entry and the call record.
   */
  async function recordsKeepTheReason(id) {
    expect(sessionOf(id).lastStep).toMatchObject({ status: 'failed', error: 'prompt_too_large' });
    expect(sessionOf(id).form.failedSteps.at(-1)).toMatchObject({ stepId: uuid(1), failed: 'prompt_too_large' });
    const ran = [...state.env.store.keys()].filter((k) => k.startsWith('ideaEvents/')).map((k) => state.env.doc(k)).filter((e) => e.kind === 'step_ran');
    expect(ran.map((e) => e.detail.failed)).toEqual(['prompt_too_large']);
    await Promise.all(state.waited);
    expect(state.logs.filter((l) => l.sessionId === id && l.outcome === 'failure').map((l) => l.failureReason)).toEqual(['prompt_too_large']);
  }

  it('a request over 40,000 bytes: the form\'s own line (form_step_too_large), no model call, one line of lengths only, the search settled; the records keep prompt_too_large', async () => {
    const id = await openTicker();
    // five items, each two highlights of three-byte characters: well under the character budget, far over in bytes
    const wide = [1, 2, 3, 4, 5].map((index) => ({ ...ITEMS[0], index, url: `https://wide${index}.example.com/a`, host: `wide${index}.example.com`, highlights: ['\u0800'.repeat(1_500), '\u0800'.repeat(1_500)] }));
    searched({ items: wide });
    const { out: r, lines } = await linesOf(() => post({ action: 'form', op: 'step', sessionId: id, stepId: uuid(1) }));
    expect(r.statusCode).toBe(400);
    expect(r.body).toEqual({ error: 'form_step_too_large', message: SR_SERVER_COPY.form_step_too_large });
    expect(state.turns).toEqual([]);
    expect(state.retrievals).toHaveLength(1);
    const fired = lines.filter(([, l]) => l.includes('FORM_STEP_CEILING'));
    expect(fired).toHaveLength(1);
    expect(fired[0][1]).toMatch(/^\[shared-research\] FORM_STEP_CEILING fill: system \d+ \+ user \d+ bytes, over 40000$/);
    expect(fired[0][1]).not.toContain('\u0800');
    const [op] = opsOf();
    expect(op).toMatchObject({ purpose: 'form_fill', state: 'settled', chargeUsd: usdOf(incurredChargeNanos(0.005)) });
    await recordsKeepTheReason(id);
  });

  it('the ceiling refuses and failStep\'s own write is lost: the reservation stays open, as item 5 says, and the throw closes nothing (fix check M6)', async () => {
    const id = await openTicker();
    const wide = [1, 2, 3, 4, 5].map((index) => ({ ...ITEMS[0], index, url: `https://wide${index}.example.com/a`, host: `wide${index}.example.com`, highlights: ['\u0800'.repeat(1_500), '\u0800'.repeat(1_500)] }));
    state.retrievalQueue.push(() => { state.failGetOnce = `sharedResearchSessions/${id}`; return { items: wide, costDollars: 0.005, elapsedMs: 5, readAt: new Date().toISOString() }; });
    const { out: r } = await linesOf(() => post({ action: 'form', op: 'step', sessionId: id, stepId: uuid(1) }));
    expect(r.statusCode).toBe(400);
    expect(r.body).toMatchObject({ error: 'form_step_too_large' });
    expect(state.turns).toEqual([]);
    expect(state.failGetOnce).toBeNull(); // failStep's session read was the one lost
    expect(opsOf().map((o) => [o.purpose, o.state])).toEqual([['form_fill', 'reserved']]);
  });

  it('the form\'s step over the token cap (fitPrompt refuses, before the byte ceiling is measured): the same line, form_step_too_large, no model call', async () => {
    const id = await openTicker();
    searched();
    state.tooLarge = true;
    const { out: r, lines } = await linesOf(() => post({ action: 'form', op: 'step', sessionId: id, stepId: uuid(1) }));
    expect(r.statusCode).toBe(400);
    expect(r.body).toEqual({ error: 'form_step_too_large', message: SR_SERVER_COPY.form_step_too_large });
    expect(state.turns).toEqual([]);
    expect(lines.filter(([, l]) => l.includes('FORM_STEP_CEILING'))).toEqual([]);
    await recordsKeepTheReason(id);
  });

  it('where each line is thrown (a parse of the route): form_step_too_large once, by stepForm only; prompt_too_large by the two older steps only; every refusal\'s code a literal', () => {
    const src = readFileSync(new URL('./shared-research.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    const ast = parse(src, PARSE_OPTIONS);
    const thrown = [];
    const loose = [];
    const strings = [];
    // each refusal is named by the top-level declaration it stands in: a helper is its own name, never stepForm's
    const nameOf = (st) => {
      const d = /^Export/.test(st.type) && st.declaration ? st.declaration : st;
      if (d.type === 'FunctionDeclaration') return d.id?.name ?? '<default>';
      if (d.type === 'VariableDeclaration') return d.declarations.map((x) => x.id?.name ?? '<pattern>').join(',');
      return `<${st.type}>`;
    };
    const walk = (node, top) => {
      if (!node || typeof node.type !== 'string') return;
      if (node.type === 'StringLiteral' && node.value === 'form_step_too_large') strings.push(top);
      if (node.type === 'TemplateElement' && node.value.cooked.includes('form_step_too_large')) strings.push(top);
      // no refusal is built but through refuse
      if (node.type === 'NewExpression' && node.callee.type === 'Identifier' && node.callee.name === 'SharedResearchError') loose.push(`${top}:${node.loc.start.line}`);
      const made = node.type === 'CallExpression' && node.callee.type === 'Identifier' && node.callee.name === 'refuse';
      if (made) {
        const [status, code] = node.arguments;
        if (status?.type !== 'NumericLiteral' || code?.type !== 'StringLiteral') loose.push(`${top}:${node.loc.start.line}`);
        else if (code.value === 'prompt_too_large' || code.value === 'form_step_too_large') thrown.push(`${top} ${status.value} ${code.value}`);
      }
      for (const [k, v] of Object.entries(node)) {
        if (k === 'loc' || /Comments$/.test(k)) continue;
        if (Array.isArray(v)) v.forEach((x) => walk(x, top));
        else if (v && typeof v === 'object') walk(v, top);
      }
    };
    for (const st of ast.program.body) walk(st, nameOf(st));
    expect(loose).toEqual([]);
    expect(thrown.sort()).toEqual(['handleBuildStep 400 prompt_too_large', 'handleStep 400 prompt_too_large', 'stepForm 400 form_step_too_large']);
    expect(strings).toEqual(['stepForm']); // the new code is written nowhere else the route could answer with it
  });

  it('an ordinary step (about a quarter of the ceiling) runs as before: the ceiling never fires; the byte boundary itself is held in formSpend.test.js', async () => {
    const id = await openTicker();
    searched();
    state.turnQueue.push(FILL());
    const { out: r, lines } = await linesOf(() => post({ action: 'form', op: 'step', sessionId: id, stepId: uuid(1) }));
    expect(r.statusCode).toBe(200);
    expect(lines.filter(([, l]) => /FORM_(STEP|READ)_CEILING/.test(l))).toEqual([]);
    // no figure of the ledger in the step's answer (review SC-9): none of its fields or lines is named in it
    expect(JSON.stringify(r.body)).not.toMatch(/maxUsd|chargeUsd|attemptMaxUsd|limitUsd|settledUsd|reservedUsd|releasedUsd|research_forms|playerSpend|setAside/i);
  });
});

describe('the player\'s id is the signed-in one (the go\'s item 7)', () => {
  it('a player id in the body is never read: the reservation and the count are the signed-in player\'s', async () => {
    const id = await openTicker();
    searched();
    state.turnQueue.push(FILL());
    const r = await post({ action: 'form', op: 'step', sessionId: id, stepId: uuid(1), uid: 'u2', userId: 'u2', playerId: 'u2' });
    expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
    expect([...state.env.store.keys()].filter(isSpend).every((k) => k === LEDGER || k.startsWith(`${LEDGER}/`))).toBe(true);
    expect(opsOf()).toHaveLength(1);
    // and a refusal is counted under the signed-in player
    const other = await openTicker('req-t2');
    state.env.store.set(SWITCH, { paidCalls: 'stopped' });
    await linesOf(async () => { await post({ action: 'form', op: 'step', sessionId: other, stepId: uuid(2), uid: 'u2', userId: 'u2' }); await tick(); });
    expect(state.counted.map((c) => [c.path, c.data.uid])).toEqual([[`playerSpendRefusals/2026-12_${UID}`, UID]]);
  });
});

describe('where the route hands `spend` (the census; a source-level dark pin)', () => {
  /** Every `spend` key in the route's source: the function declaration it stands in and the writer call it is handed to. */
  function spendKeysIn(src) {
    const ast = parse(src, PARSE_OPTIONS);
    const out = [];
    const walk = (node, fn, call) => {
      if (!node || typeof node.type !== 'string') return;
      const inside = node.type === 'FunctionDeclaration' ? node.id.name : fn;
      const callee = node.type === 'CallExpression' && node.callee.type === 'Identifier' ? node.callee.name : null;
      if (node.type === 'ObjectProperty' && !node.computed && (node.key.name ?? node.key.value) === 'spend') out.push(`${inside} ${call}`);
      for (const [k, v] of Object.entries(node)) {
        if (k === 'loc') continue;
        // a key belongs to the call whose own argument object holds it
        const next = callee && k === 'arguments' ? callee : node.type === 'ObjectExpression' ? call : node.type === 'CallExpression' ? null : call;
        if (Array.isArray(v)) v.forEach((x) => walk(x, inside, next));
        else if (v && typeof v === 'object') walk(v, inside, next);
      }
    };
    walk(ast.program, null, null);
    return out.sort();
  }
  it('to beginStep in stepForm, to the three closers in stepForm and readStep, and to the thrown step\'s close in stepFormClosing only: the form\'s step', () => {
    const src = readFileSync(new URL('./shared-research.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    expect(spendKeysIn(src)).toEqual([
      'readStep failStep', 'readStep recordRead',
      'stepForm beginStep', 'stepForm failStep', 'stepForm failStep', 'stepForm recordStep',
      'stepFormClosing closeThrownFormStep',
    ]);
    // the walk is alive
    expect(spendKeysIn('function f() { recordStep(db, { spend: 1 }); g({ spend: 2 }); }')).toEqual(['f g', 'f recordStep']);
  });
});

describe('dark: the form\'s switch off', () => {
  it('a form step answers as an unknown action, and no transaction touches playerSpend and nothing is stored under it (reads outside a transaction: the planOff golden)', async () => {
    const id = await openTicker();
    state.form = 'off';
    state.txs.length = 0;
    const r = await post({ action: 'form', op: 'step', sessionId: id, stepId: uuid(1) });
    expect(r.statusCode).toBe(400);
    expect(state.txs.flat().filter(([, p]) => isSpend(p))).toEqual([]);
    expect([...state.env.store.keys()].filter(isSpend)).toEqual([]);
  });
});
