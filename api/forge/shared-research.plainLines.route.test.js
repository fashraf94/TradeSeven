// api/forge/shared-research.plainLines.route.test.js
//
// Plain plan ideas, Part B, AT THE ROUTE: the second small call after a research form finishes, on the atomic in-memory
// double run under the server SDK's rule that no read follows a write in a transaction, with the model, the search and
// the market reads as seams (no network). The plain lines' switch is a double, so its three settings run whatever ships.
// What is held:
//   - SWITCH OFF: the finishing step makes the fill step's one call and no other, sets nothing more aside, stores no
//     `plainLines`, and no answer holds a plain line;
//   - SWITCH ON (both lines): THE FORM IS STORED COMPLETE BEFORE THE CALL STARTS (the model double looks into the store at the moment
//     it is called); the call is made with its own reservation open and the fill step's already settled; it is sent the
//     plain lines' own words and never the fill step's; afterwards its money is settled and the lines are beside the form;
//   - THE QUESTION ALONE (the switch's middle setting, the build page of 29 Dec 2026, section 5): the call asks for the
//     question alone for every kind of test, no plain test is written by the model or by code, the record says why, and no
//     answer sends a plain test, also not one stored while both lines were on;
//   - THE FILL STEP IS BYTE FOR BYTE: its request, the form it stores and the step's own answer are the same with the
//     switch on and off;
//   - A FAILURE NEVER FAILS A FORM: the call cut off, throwing or answering badly, or no time left for it, and the step
//     still answers 200 with the finished form, stored complete;
//   - the answers that carry a plain line: the form's read-back, the Plans tab's row, the followed plan's page;
//   - AN INVITED PLAYER is sent the same lines in the same places (their answer is cut to invitedPlayers/playerView.js's
//     list, which names `plain` and `plainTest`: the plan thread's ruling of 28 Dec 2026), and nothing of the stored record;
//   - a plain line reaches no search, no log record and no event.
// Every sentence a model double "writes" here is made up; the plain lines are filler about kettles and lanterns.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { makeSrFirestore } from '../_utils/sharedResearch/__fixtures__/srFirestore.js';

const state = vi.hoisted(() => ({
  plain: 'off', mode: 'on', user: { uid: 'u1' }, db: null, env: null, turns: [], turnQueue: [], retrievals: [], retrievalQueue: [], atCall: [], txs: [], logs: [], waited: [],
}));
vi.mock('../../src/config/plainLinesFlags.js', () => ({ get PLAIN_LINES_MODE() { return state.plain; } }));
vi.mock('../../src/config/sharedResearchFlags.js', () => ({
  SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']),
  get SHARED_RESEARCH_MODE() { return state.mode; }, // 'on', but for the invited player's rows: they are let in only at 'allowlist'
  SHARED_RESEARCH_BUILDER_MODES: Object.freeze(['off', 'on']),
  SHARED_RESEARCH_BUILDER_MODE: 'on',
  SHARED_RESEARCH_QUESTIONS_MODES: Object.freeze(['off', 'on']),
  SHARED_RESEARCH_QUESTIONS_MODE: 'on',
  SHARED_RESEARCH_UNIVERSE_MODES: Object.freeze(['off', 'founder', 'on']),
  SHARED_RESEARCH_UNIVERSE_MODE: 'off',
  SHARED_RESEARCH_FORM_MODES: Object.freeze(['off', 'allowlist']),
  SHARED_RESEARCH_FORM_MODE: 'allowlist',
}));
vi.mock('../_utils/callRecords/mode.js', () => ({ isCockpitOwnerAllowlisted: (uid) => uid !== 'u2' })); // u2: the invited player
vi.mock('../_utils/invitedPlayers/noticeContact.js', () => ({ NOTICE_CONTACT_PLACEHOLDER: "[the founder's contact]", NOTICE_CONTACT: 'removals@example.test' }));
vi.mock('../_utils/hypothesisRecords/gate.js', () => ({ hypothesisRecordsOnFor: () => true }));
vi.mock('../_utils/firebaseAdmin.js', () => ({ getFirebaseAdmin: () => state.db }));
vi.mock('../_utils/security.js', () => ({ applySecurityMiddleware: () => false }));
vi.mock('../_utils/authMiddleware.js', () => ({ requireAuth: async () => state.user }));
vi.mock('../_utils/shadowLogger.js', () => ({ logConversation: async (r) => { state.logs.push(r); return true; } }));
vi.mock('@vercel/functions', () => ({ waitUntil: (p) => { state.waited.push(p); return p; } }));
/** What the store holds at the moment a seam is called: the open reservations, and each form session's state. */
const storeNow = () => {
  const keys = [...state.env.store.keys()];
  return {
    open: keys.filter((k) => /^playerSpend\/[^/]+\/ops\//.test(k)).map((k) => state.env.doc(k)).filter((op) => op.state === 'reserved').map((op) => ({ purpose: op.purpose, line: op.line })),
    settled: keys.filter((k) => /^playerSpend\/[^/]+\/ops\//.test(k)).map((k) => state.env.doc(k)).filter((op) => op.state === 'settled').map((op) => op.purpose),
    forms: keys.filter((k) => k.startsWith('sharedResearchSessions/')).map((k) => state.env.doc(k)).map((s) => ({ state: s.form?.state ?? null, next: s.form?.next ?? null, hasPlain: Object.hasOwn(s, 'plainLines'), form: structuredClone(s.form ?? null) })),
  };
};
vi.mock('../_utils/sharedResearch/modelTurn.js', async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    runTurn: async (args) => {
      state.turns.push(args);
      state.atCall.push(['model', storeNow()]);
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
      state.atCall.push(['search', storeNow()]);
      const next = state.retrievalQueue.shift();
      return next ?? { items: [], costDollars: 0, elapsedMs: 5, readAt: new Date().toISOString() };
    },
  };
});
vi.mock('../_utils/sharedResearch/formMarket.js', () => ({
  readLastClose: async () => ({ ok: true, close: 400, date: '2026-12-09' }),
  readEarningsDates: async () => ({ ok: true, dates: {} }),
}));

const { default: handler } = await import('./shared-research.js');
const { resetUidRateLimits } = await import('../_utils/sharedResearch/gate.js');
const { NOTICE_VERSION } = await import('../_utils/invitedPlayers/notice.js');
const { PLAIN_SYSTEM_BOTH, PLAIN_SYSTEM_QUESTION, PLAIN_SCHEMA_BOTH, PLAIN_SCHEMA_QUESTION, PLAIN_OUTPUT_TOKENS, PLAIN_WORDS_VERSION } = await import('../_utils/plainLines/prompt.js');
const { PLAIN_LINES_SCHEMA, plainInputOf, priceClauseOf, testHashOf, questionHashOf } = await import('../_utils/plainLines/lines.js');
const { plainOpIdOf } = await import('../_utils/plainLines/call.js');
const { makeMaskedDb } = await import('../_utils/directionPlans/__fixtures__/maskedFirestore.js');

const UID = 'u1';
const NOW = '2026-12-17T15:00:00.000Z';
const LEDGER = `playerSpend/${UID}`;
const AGENT = { ownerId: UID, name: 'Atlas', archetype: 'contrarian', loadouts: { baggerbomb: { archetype: 'momentum_chaser', book: null } } };
const LINE = 'the kettle boils more slowly than before';
const ASKED = 'Does the lantern still burn through the night?';
const QUESTION = 'Will Costco keep adding members through next year?';
const res = () => { const r = { statusCode: null, body: null }; r.status = (c) => { r.statusCode = c; return r; }; r.json = (b) => { r.body = b; return r; }; r.setHeader = () => r; return r; };
const post = async (body) => { resetUidRateLimits(); const r = res(); await handler({ method: 'POST', headers: {}, query: {}, body }, r); return r; };
const get = async (query) => { resetUidRateLimits(); const r = res(); await handler({ method: 'GET', headers: {}, query, body: undefined }, r); return r; };
const USAGE = { input: 8000, output: 900 };
const turnOk = (output, over = {}) => ({ ok: true, output, usage: USAGE, model: 'claude-sonnet-5-5', attempts: 1, elapsedMs: 900, costUsd: 0.03, stopReason: 'end_turn', ...over });
const PLAIN_USAGE = { input: 1234, output: 56 };
const plainOk = (output) => turnOk(output, { usage: PLAIN_USAGE, elapsedMs: 1500, costUsd: 0.003028 });
const uuid = (n) => `9a8b7c6d-5e4f-4a3b-8c2d-${String(n).padStart(12, '0')}`;
const ITEMS = [1, 2, 3].map((index) => ({
  index, url: `https://news${index}.example.com/story-${index}`, title: `Story ${index}`, host: `news${index}.example.com`, publishedDate: '2026-12-01T00:00:00.000Z', highlights: [`Highlight ${index}`],
}));
const PRICE_TEST = { text: "Costco's shares fall more than 15% from today's close", check: 'price', direction: 'falls', percent: 15, date: null, figure: null, refs: ['t1'] };
const NEWS_TEST = { text: 'Costco says fewer members renewed than a year before.', check: 'news', direction: null, percent: null, date: null, figure: null, refs: ['t1'] };
const FILL = (wrongIf = PRICE_TEST) => turnOk({
  findings: [
    { tempId: 't1', kind: 'earnings_fact', fact: 'Costco reported higher sales in its latest quarter.', symbol: 'COST', company: 'Costco', item: 1, date: null },
    { tempId: 't2', kind: 'coverage', fact: 'Kroger sells groceries that compete with Costco.', symbol: 'KR', company: 'Kroger', item: 2, date: null },
    { tempId: 't3', kind: 'relationship', fact: 'Alphabet sells advertising that Costco buys.', symbol: 'GOOGL', company: 'Alphabet', item: 3, date: null },
  ],
  question: QUESTION,
  fact: 't1',
  wrongIf,
  peers: [
    { name: 'Kroger', symbol: 'KR', relation: 'competitor', why: 'Kroger competes with Costco for grocery shoppers.', ref: 't2' },
    { name: 'Alphabet', symbol: 'GOOGL', relation: 'supplier', why: 'Alphabet sells advertising that Costco buys.', ref: 't3' },
  ],
  whatToCheck: 'Whether Costco keeps adding members.',
  plain: 'Costco reported higher sales.',
});

/** The server SDK's rule, which the double does not keep: in one transaction, no read after a write. */
const READ_AFTER_WRITE = 'Firestore transactions require all reads to be executed before all writes.';
function strictDb(db) {
  return {
    ...db,
    runTransaction: (fn, opts) => db.runTransaction((tx) => {
      let wrote = false;
      const ops = [];
      state.txs.push(ops);
      const w = (op) => (ref, ...a) => { wrote = true; ops.push([op, ref.path, op === 'update' ? Object.keys(a[0] ?? {}) : null]); return tx[op](ref, ...a); };
      return fn({
        ...tx,
        get: (ref) => { if (wrote) throw new Error(READ_AFTER_WRITE); ops.push(['get', ref.path, null]); return tx.get(ref); },
        create: w('create'), set: w('set'), update: w('update'), delete: w('delete'),
      });
    }, opts),
  };
}
const sessionOf = (id) => state.env.doc(`sharedResearchSessions/${id}`);
const opsOf = () => [...state.env.store.keys()].filter((k) => k.startsWith(`${LEDGER}/ops/`)).map((k) => state.env.doc(k));
const everythingStored = () => JSON.stringify([...state.env.store.entries()]);
async function linesOf(fn) {
  const lines = [];
  const spies = ['log', 'info', 'warn', 'error', 'debug'].map((m) => vi.spyOn(console, m).mockImplementation((...args) => { lines.push([m, args.join(' ')]); }));
  try { return { out: await fn(), lines }; } finally { for (const s of spies) s.mockRestore(); }
}
function fresh() {
  const env = makeSrFirestore({ 'agents/agent-1': AGENT, 'peerRankings/COST': { ticker: 'COST', name: 'Costco Wholesale Corp', sector: 'Consumer Staples' } });
  Object.assign(state, { plain: 'off', mode: 'on', user: { uid: UID }, env, db: strictDb(env.db), turns: [], turnQueue: [], retrievals: [], retrievalQueue: [], atCall: [], txs: [], logs: [], waited: [] });
}
const open = async () => (await post({ action: 'form', op: 'open', requestId: 'req-1', text: 'COST' })).body.session.sessionId;
/** Open a ticker form and take its one finishing step. `plain`: what the second call answers (queued after the fill's). */
async function finish({ wrongIf = PRICE_TEST, plain = undefined, fill = FILL(wrongIf), stepId = uuid(1) } = {}) {
  const id = await open();
  state.retrievalQueue.push({ items: ITEMS, costDollars: 0.005, elapsedMs: 300, readAt: new Date().toISOString() });
  state.turnQueue.push(fill);
  if (plain !== undefined) state.turnQueue.push(plain);
  const r = await post({ action: 'form', op: 'step', sessionId: id, stepId });
  return { id, r };
}
/** The Plans tab's read, on the double that answers a read by its named fields (the tab asks for no document whole). */
async function tab() {
  const held = state.db;
  state.db = makeMaskedDb(state.env.db).db;
  try { return await get({ list: 'plans' }); } finally { state.db = held; }
}
const QUESTION_ONLY = () => plainOk({ plainQuestion: ASKED, end: 'done' });
const BOTH = () => plainOk({ plainTest: LINE, plainQuestion: ASKED, end: 'done' });
/** An id-free copy: every v4 id and every finding id as a fixed word, so two runs can be laid side by side. */
const noIds = (v) => JSON.parse(JSON.stringify(v).replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, 'ID'));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(NOW));
  fresh();
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

describe('SWITCH OFF: today\'s step, and nothing more', () => {
  it('the finishing step makes the fill step\'s one call; nothing more is set aside; no plain lines are stored; no answer holds one', async () => {
    const { id, r } = await finish();
    expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
    expect(r.body.form).toMatchObject({ state: 'complete', next: 'done' });
    expect(state.turns).toHaveLength(1);
    expect(opsOf().map((op) => [op.purpose, op.state])).toEqual([['form_fill', 'settled']]);
    expect(Object.hasOwn(sessionOf(id), 'plainLines')).toBe(false);
    expect(state.txs.flat().filter(([op, , keys]) => op === 'update' && keys?.includes('plainLines'))).toEqual([]);
    const back = await get({ sessionId: id });
    expect(back.statusCode).toBe(200);
    expect(Object.hasOwn(back.body, 'plain')).toBe(false);
  });
  it('lines stored earlier (the switch was on, then off again): no answer sends them', async () => {
    state.plain = 'both';
    const { id } = await finish({ plain: QUESTION_ONLY() });
    expect(sessionOf(id).plainLines.question.shown).toBe(ASKED);
    state.plain = 'off';
    const back = await get({ sessionId: id });
    expect(Object.hasOwn(back.body, 'plain')).toBe(false);
    expect(JSON.stringify(back.body)).not.toContain('lantern');
    const board = await tab();
    expect(board.statusCode).toBe(200);
    expect(board.body.rows.map((x) => x.sessionId)).toEqual([id]);
    expect(JSON.stringify(board.body)).not.toMatch(/lantern|plainTest|plainLines/);
    const saved = await post({ action: 'plan', op: 'save', sessionId: id });
    expect(saved.statusCode, JSON.stringify(saved.body)).toBe(200);
    expect(JSON.stringify(saved.body)).not.toMatch(/lantern|"plain"|plainLines/);
    expect(Object.hasOwn(state.env.doc(`ideaPlans/${id}`), 'plainLines')).toBe(false);
  });
});

describe('SWITCH ON: one second call, after the form is stored complete, under its own reservation', () => {
  beforeEach(() => { state.plain = 'both'; });

  it('THE FORM IS STORED COMPLETE BEFORE THE CALL STARTS, with the fill step\'s money settled and the call\'s own set aside', async () => {
    const { id, r } = await finish({ plain: QUESTION_ONLY() });
    expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
    expect(state.turns).toHaveLength(2);
    const [, atFill, atPlain] = state.atCall;
    expect(state.atCall.map(([what]) => what)).toEqual(['search', 'model', 'model']);
    // at the fill step's call the form is not finished; at the plain lines' call it is, in the store itself
    expect(atFill[1].forms.map((f) => [f.state, f.next])).not.toEqual([['complete', 'done']]);
    expect(atFill[1].open).toEqual([{ purpose: 'form_fill', line: 'research_forms' }]);
    expect(atPlain[1].forms.map((f) => [f.state, f.next, f.hasPlain])).toEqual([['complete', 'done', false]]);
    expect(atPlain[1].open).toEqual([{ purpose: 'plain_lines', line: 'research_forms' }]);
    expect(atPlain[1].settled).toEqual(['form_fill']);
    // and the form stored then is the form stored at the end: the stage writes nothing of it
    expect(sessionOf(id).form).toEqual(atPlain[1].forms[0].form);
  });
  it('what the call is sent: the plain lines\' own words and shape, the company\'s short name, the route word and the stored question; one attempt', async () => {
    const { id } = await finish({ plain: QUESTION_ONLY() });
    const [fill, plain] = state.turns;
    // a price test: code writes the test's line, so the call is asked for the question alone
    expect(plain.system).toBe(PLAIN_SYSTEM_QUESTION);
    expect(plain.schema).toEqual(PLAIN_SCHEMA_QUESTION);
    expect(plain.kind).toBe('step');
    expect(plain.maxOutputTokens).toBe(PLAIN_OUTPUT_TOKENS);
    expect(plain.deadlineAt).toBe(Date.parse(NOW));
    expect(plain.user).toBe(`Company: Costco Wholesale\nWhere the plan came from: company\nStored question: ${QUESTION}`);
    // nothing of the fill step's request is in it, and nothing of it is in the fill step's
    expect(plain.system).not.toBe(fill.system);
    for (const never of ['COST\n', 'Kroger', 'Alphabet', 'news1.example.com', 'Highlight', 'higher sales', id]) expect(plain.user, never).not.toContain(never);
    expect(JSON.stringify(fill)).not.toMatch(/kettle|lantern|Where the plan came from/);
  });
  it('afterwards: the call\'s money is settled at its real usage, nothing stays open, and the lines are beside the form', async () => {
    const { id } = await finish({ plain: QUESTION_ONLY() });
    const ops = opsOf();
    expect(ops.map((op) => [op.purpose, op.state]).sort()).toEqual([['form_fill', 'settled'], ['plain_lines', 'settled']]);
    const plainOp = ops.find((op) => op.purpose === 'plain_lines');
    expect(plainOp).toMatchObject({ opId: plainOpIdOf({ sessionId: id, stepId: uuid(1), attempt: NOW }), uid: UID, sessionId: id, line: 'research_forms', closedBy: 'settle' });
    expect(Number(plainOp.chargeUsd)).toBeGreaterThan(0);
    expect(Number(plainOp.chargeUsd)).toBeLessThan(0.005);
    expect(state.env.doc(LEDGER).open).toEqual({});
    const s = sessionOf(id);
    const input = plainInputOf(s.form);
    expect(s.plainLines).toMatchObject({
      schema: PLAIN_LINES_SCHEMA, wordsVersion: PLAIN_WORDS_VERSION, state: 'done', route: 'company',
      call: { made: true, failed: null, timedOut: false, inputTokens: 1234, outputTokens: 56, costUsd: 0.003028, budgetMs: 6000 },
      test: { by: 'code', written: null, refused: null, shown: priceClauseOf(input).clause, hash: testHashOf(s.form.fields.wrongIf) },
      question: { by: 'model', written: ASKED, refused: null, shown: ASKED, hash: questionHashOf(s.form.fields.question) },
    });
    expect(s.plainLines.test.shown).toBe('Costco Wholesale\'s stock falls 15% from its Dec 9 close');
    expect(Object.hasOwn(s.form, 'plainLines')).toBe(false);
    // every transaction kept the SDK's rule, made at most one ledger call, and exactly one wrote the one field
    for (const ops2 of state.txs) expect(ops2.filter(([op, p]) => op === 'get' && p === LEDGER).length).toBeLessThanOrEqual(1);
    expect(state.txs.flat().filter(([op, , keys]) => op === 'update' && keys?.includes('plainLines'))).toEqual([['update', `sharedResearchSessions/${id}`, ['plainLines']]]);
  });
  it('a test the model writes (kind `news`): the call is asked for both lines, and both are kept', async () => {
    const { id, r } = await finish({ wrongIf: NEWS_TEST, plain: BOTH() });
    expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
    const s = sessionOf(id);
    expect(s.form.fields.wrongIf).toMatchObject({ state: 'filled', check: 'news', text: NEWS_TEST.text });
    const [, plain] = state.turns;
    expect(plain.system).toBe(PLAIN_SYSTEM_BOTH);
    expect(plain.schema).toEqual(PLAIN_SCHEMA_BOTH);
    expect(plain.user).toBe(`Company: Costco Wholesale\nWhere the plan came from: company\nTest kind: news\nStored test: ${NEWS_TEST.text}\nStored question: ${QUESTION}`);
    expect(s.plainLines).toMatchObject({ test: { by: 'model', written: LINE, shown: LINE, refused: null }, question: { by: 'model', shown: ASKED } });
  });
  it('the step\'s own answer carries no plain line (it is the fill step\'s answer); the form\'s read-back carries both', async () => {
    const { id, r } = await finish({ wrongIf: NEWS_TEST, plain: BOTH() });
    expect(JSON.stringify(r.body)).not.toMatch(/kettle|lantern|plainLines|"plain"/);
    const back = await get({ sessionId: id });
    expect(back.statusCode).toBe(200);
    expect(back.body.plain).toEqual({ test: { clause: LINE, case: 'keeps_all' }, question: { line: ASKED } });
    expect(Object.hasOwn(back.body.form, 'plainLines')).toBe(false);
    expect(JSON.stringify(back.body)).not.toMatch(/plainLines|"written"|costUsd":0\.003028/);
  });
  it('a refused line is stored with its reason and never sent: the read-back carries the other line alone', async () => {
    const { id } = await finish({ wrongIf: NEWS_TEST, plain: plainOk({ plainTest: 'the kettle boils 40 times a day', plainQuestion: ASKED, end: 'done' }) });
    expect(sessionOf(id).plainLines.test).toMatchObject({ written: 'the kettle boils 40 times a day', shown: null, refused: { reason: 'number' } });
    const back = await get({ sessionId: id });
    expect(back.body.plain).toEqual({ test: null, question: { line: ASKED } });
    expect(JSON.stringify(back.body)).not.toContain('40 times');
  });
  it('the same step asked again (a replay): no second call of either kind, nothing more set aside, the lines as they were', async () => {
    const { id } = await finish({ plain: QUESTION_ONLY() });
    const before = everythingStored();
    const again = await post({ action: 'form', op: 'step', sessionId: id, stepId: uuid(1) });
    expect(again.statusCode, JSON.stringify(again.body)).toBe(200);
    expect(state.turns).toHaveLength(2);
    expect(opsOf()).toHaveLength(2);
    expect(JSON.parse(everythingStored()).find(([p]) => p === `sharedResearchSessions/${id}`)[1].plainLines).toEqual(JSON.parse(before).find(([p]) => p === `sharedResearchSessions/${id}`)[1].plainLines);
  });
});

describe('THE QUESTION ALONE: no plain test is asked for, written, or sent', () => {
  beforeEach(() => { state.plain = 'question'; });
  /** Every answer a plain test could ride in: the form read back, the tab, the plan followed, the plan read, the tab again. */
  async function answersOf(id) {
    const back = await get({ sessionId: id });
    const board = await tab();
    const saved = await post({ action: 'plan', op: 'save', sessionId: id });
    const read = await post({ action: 'plan', op: 'read', planId: id });
    const after = await tab();
    for (const r of [back, board, saved, read, after]) expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
    return { back: back.body, choose: board.body.rows.find((x) => x.sessionId === id), saved: saved.body.plan, read: read.body.plan, followed: after.body.rows.find((x) => x.planId === id || x.sessionId === id) };
  }
  const ALONE = { test: null, question: { line: ASKED } };

  it.each([
    ['a price test, whose line code would write', PRICE_TEST, 'code'],
    ['a news test, whose line the model would write', NEWS_TEST, 'model'],
  ])('%s: one call for the question alone, and the record says why the plan has no plain test', async (_name, wrongIf, by) => {
    const { id, r } = await finish({ wrongIf, plain: QUESTION_ONLY() });
    expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
    expect(state.turns).toHaveLength(2);
    const [, plain] = state.turns;
    expect(plain.system).toBe(PLAIN_SYSTEM_QUESTION);
    expect(plain.schema).toEqual(PLAIN_SCHEMA_QUESTION);
    expect(plain.user).toBe(`Company: Costco Wholesale\nWhere the plan came from: company\nStored question: ${QUESTION}`);
    expect(plain.user).not.toContain(sessionOf(id).form.fields.wrongIf.text);
    const { plainLines, form } = sessionOf(id);
    expect(plainLines.call).toMatchObject({ made: true, failed: null, costUsd: 0.003028 });
    expect(plainLines.test).toEqual({ by, written: null, trimmed: null, refused: { reason: 'missing', category: 'question_alone' }, shown: null, hash: testHashOf(form.fields.wrongIf), keeps: null });
    expect(plainLines.question).toMatchObject({ by: 'model', shown: ASKED, refused: null });
    expect(opsOf().map((op) => [op.purpose, op.state]).sort()).toEqual([['form_fill', 'settled'], ['plain_lines', 'settled']]);
    const sent = await answersOf(id);
    expect([sent.back.plain, sent.saved.plain, sent.read.plain]).toEqual([ALONE, ALONE, ALONE]);
    expect([Object.hasOwn(sent.choose, 'plainTest'), Object.hasOwn(sent.followed, 'plainTest')]).toEqual([false, false]);
    // today's exact test is still what each place is sent
    expect([sent.back.form.fields.wrongIf.text, sent.read.research.fields.wrongIf.text]).toEqual([form.fields.wrongIf.text, form.fields.wrongIf.text]);
  });
  it('a plain test the model writes though none was asked for is not kept, not even as written', async () => {
    const { id } = await finish({ wrongIf: NEWS_TEST, plain: BOTH() });
    expect(sessionOf(id).plainLines.test).toMatchObject({ written: null, shown: null, refused: { reason: 'missing', category: 'question_alone' } });
    expect(JSON.stringify(sessionOf(id))).not.toContain('kettle');
  });
  it.each([
    ['code\'s own line for a price test', PRICE_TEST, () => QUESTION_ONLY(), 'stock falls 15% from its'],
    ['the model\'s line for a news test', NEWS_TEST, () => BOTH(), 'kettle'],
  ])('A PLAN WHOSE PLAIN TEST WAS STORED WHILE BOTH LINES WERE ON: no answer sends it, and following the plan copies none: %s', async (_name, wrongIf, plain, words) => {
    state.plain = 'both';
    const { id } = await finish({ wrongIf, plain: plain() });
    expect(sessionOf(id).plainLines.test.shown).toContain(words);
    state.plain = 'question';
    const sent = await answersOf(id);
    expect([sent.back.plain, sent.saved.plain, sent.read.plain]).toEqual([ALONE, ALONE, ALONE]);
    expect([sent.choose.kind, Object.hasOwn(sent.choose, 'plainTest'), sent.followed.kind, Object.hasOwn(sent.followed, 'plainTest')]).toEqual(['choose', false, 'followed', false]);
    expect(JSON.stringify(sent)).not.toContain(words);
    expect(JSON.stringify(state.env.doc(`ideaPlans/${id}`).plainLines)).not.toContain(words);
  });
  it('A PLAN FOLLOWED WHILE BOTH LINES WERE ON keeps its stored copy, and neither its page nor its row is sent the plain test', async () => {
    state.plain = 'both';
    const { id } = await finish({ wrongIf: NEWS_TEST, plain: BOTH() });
    expect((await answersOf(id)).followed).toMatchObject({ kind: 'followed', plainTest: { clause: LINE, case: 'keeps_all' } });
    state.plain = 'question';
    const read = await post({ action: 'plan', op: 'read', planId: id });
    expect(read.body.plan.plain).toEqual(ALONE);
    const row = (await tab()).body.rows.find((x) => x.planId === id || x.sessionId === id);
    expect([row.kind, Object.hasOwn(row, 'plainTest')]).toEqual(['followed', false]);
    expect(JSON.stringify([read.body, row])).not.toContain('kettle');
    // the copy in the store is as it was: turning the plain tests on again shows it again
    expect(state.env.doc(`ideaPlans/${id}`).plainLines.test.shown).toBe(LINE);
    state.plain = 'both';
    expect((await post({ action: 'plan', op: 'read', planId: id })).body.plan.plain.test).toEqual({ clause: LINE, case: 'keeps_all' });
  });
  it('a plan made with the question alone keeps today\'s test after both lines are turned on: nothing is written again', async () => {
    const { id } = await finish({ wrongIf: NEWS_TEST, plain: QUESTION_ONLY() });
    state.plain = 'both';
    const sent = await answersOf(id);
    expect([sent.back.plain, sent.saved.plain, sent.read.plain]).toEqual([ALONE, ALONE, ALONE]);
    expect([Object.hasOwn(sent.choose, 'plainTest'), Object.hasOwn(sent.followed, 'plainTest')]).toEqual([false, false]);
    expect(state.turns).toHaveLength(2);
  });
});

describe('A SETTING THE CODE DOES NOT KNOW is the switch off: no call, nothing stored, nothing sent', () => {
  it.each([[true], ['on'], ['BOTH'], ['tests'], [null], [undefined]])('the setting %j', async (odd) => {
    state.plain = odd;
    const { id, r } = await finish();
    expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
    expect(state.turns).toHaveLength(1);
    expect(Object.hasOwn(sessionOf(id), 'plainLines')).toBe(false);
    expect(Object.hasOwn((await get({ sessionId: id })).body, 'plain')).toBe(false);
  });
});

describe('THE FILL STEP IS BYTE FOR BYTE with the switch on and off', () => {
  it.each(['both', 'question'])('its request, the form it stores and the step\'s own answer are the same; the session differs by the one new field: %s', async (setting) => {
    const off = await finish();
    const offTurn = state.turns[0];
    const offAnswer = off.r.body;
    const offSession = sessionOf(off.id);
    fresh();
    state.plain = setting;
    const on = await finish({ plain: QUESTION_ONLY() });
    const onTurn = state.turns[0];
    for (const part of ['kind', 'system', 'schema', 'maxOutputTokens']) expect(onTurn[part], part).toEqual(offTurn[part]);
    expect(noIds(onTurn.user)).toEqual(noIds(offTurn.user));
    expect(on.r.statusCode).toBe(off.r.statusCode);
    expect(noIds(on.r.body)).toEqual(noIds(offAnswer));
    const { plainLines, ...rest } = sessionOf(on.id);
    expect(plainLines).toBeTruthy();
    expect(noIds(rest)).toEqual(noIds(offSession));
    expect(noIds(rest.form)).toEqual(noIds(offSession.form));
  });
});

describe('A FAILURE OF THE CALL NEVER FAILS A FORM', () => {
  beforeEach(() => { state.plain = 'both'; });
  const expectFinished = (id, r) => {
    expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
    expect(r.body.form).toMatchObject({ state: 'complete', next: 'done' });
    expect(sessionOf(id).form).toMatchObject({ state: 'complete', next: 'done' });
    expect(sessionOf(id).form.fields.question).toMatchObject({ state: 'filled', text: QUESTION });
    expect(state.env.doc(LEDGER).open).toEqual({});
  };
  it.each([
    ['cut off at its clock', () => ({ ok: false, reason: 'aborted', usage: null, model: 'claude-sonnet-5-5', elapsedMs: 6000, costUsd: null }), 'timeout'],
    ['the model answered an error', () => ({ ok: false, reason: 'model_error_529', usage: null, model: 'claude-sonnet-5-5', elapsedMs: 700, costUsd: null }), 'model_error'],
    ['the adapter threw', () => () => { throw new Error('test: the second call threw'); }, 'model_error'],
    ['an answer without its closing field', () => plainOk({ plainTest: LINE, plainQuestion: ASKED }), 'bad_answer'],
    ['an answer that is no record', () => plainOk('lines'), 'bad_answer'],
  ])('%s: the step answers 200 with the finished form; the lines are missing; the money is closed', async (_name, answer, failed) => {
    const { out: { id, r } } = await linesOf(() => finish({ wrongIf: NEWS_TEST, plain: answer() }));
    expectFinished(id, r);
    const s = sessionOf(id);
    expect(s.plainLines.call).toMatchObject({ made: true, failed });
    for (const line of [s.plainLines.test, s.plainLines.question]) expect(line).toMatchObject({ shown: null, refused: { reason: 'missing', category: failed } });
    // today's words show: the read-back carries no plain line
    expect(Object.hasOwn((await get({ sessionId: id })).body, 'plain')).toBe(false);
    expect(opsOf().map((op) => [op.purpose, op.state]).sort()).toEqual([['form_fill', 'settled'], ['plain_lines', 'settled']]);
  });
  it('no time left (the fill step took 25 of its seconds): no second call, nothing more set aside, the lines missing as `no_time`', async () => {
    const slow = () => { vi.setSystemTime(new Date(Date.parse(NOW) + 25_000)); return FILL(NEWS_TEST); };
    const { id, r } = await finish({ fill: slow });
    expectFinished(id, r);
    expect(state.turns).toHaveLength(1);
    expect(opsOf().map((op) => op.purpose)).toEqual(['form_fill']);
    expect(sessionOf(id).plainLines).toMatchObject({ call: { made: false, why: 'no_time' }, test: { shown: null, refused: { reason: 'missing', category: 'no_time' } } });
  });
  it('no time left, on a price test: code\'s line is kept and sent all the same, at no cost', async () => {
    const slow = () => { vi.setSystemTime(new Date(Date.parse(NOW) + 25_000)); return FILL(PRICE_TEST); };
    const { id, r } = await finish({ fill: slow });
    expectFinished(id, r);
    expect(state.turns).toHaveLength(1);
    const back = await get({ sessionId: id });
    expect(back.body.plain).toEqual({ test: { clause: 'Costco Wholesale\'s stock falls 15% from its Dec 9 close', case: 'keeps_all' }, question: null });
  });
  it('a form that did not finish gets no call: a fill the checks send back makes one model call', async () => {
    const id = await open();
    state.retrievalQueue.push({ items: ITEMS, costDollars: 0.005, elapsedMs: 300, readAt: new Date().toISOString() });
    state.turnQueue.push({ ok: false, reason: 'model_error_529', usage: null, model: 'claude-sonnet-5-5', attempts: 1, elapsedMs: 900, costUsd: null });
    const { out: r } = await linesOf(() => post({ action: 'form', op: 'step', sessionId: id, stepId: uuid(1) }));
    expect(state.turns).toHaveLength(1);
    expect(sessionOf(id).form.state).not.toBe('complete');
    expect(Object.hasOwn(sessionOf(id), 'plainLines')).toBe(false);
    expect(opsOf().map((op) => op.purpose)).toEqual(['form_fill']);
    expect(typeof r.statusCode).toBe('number');
  });
});

describe('WHERE A PLAIN LINE GOES, AND WHERE IT NEVER GOES', () => {
  beforeEach(() => { state.plain = 'both'; });
  it('the Plans tab\'s row carries the plain test with its case; the followed plan keeps the two shown lines and its page is sent `plain`, never the stored copy', async () => {
    const { id } = await finish({ wrongIf: NEWS_TEST, plain: BOTH() });
    const board = await tab();
    expect(board.statusCode, JSON.stringify(board.body)).toBe(200);
    const row = board.body.rows.find((x) => x.sessionId === id);
    expect(row).toMatchObject({ kind: 'choose', plainTest: { clause: LINE, case: 'keeps_all' } });
    const saved = await post({ action: 'plan', op: 'save', sessionId: id });
    expect(saved.statusCode, JSON.stringify(saved.body)).toBe(200);
    expect(state.env.doc(`ideaPlans/${id}`).plainLines).toEqual({
      schema: PLAIN_LINES_SCHEMA, wordsVersion: PLAIN_WORDS_VERSION,
      test: { shown: LINE, hash: testHashOf(sessionOf(id).form.fields.wrongIf), keeps: true }, question: { shown: ASKED, hash: questionHashOf(sessionOf(id).form.fields.question) },
    });
    expect(saved.body.plan.plain).toEqual({ test: { clause: LINE, case: 'keeps_all' }, question: { line: ASKED } });
    expect(Object.hasOwn(saved.body.plan, 'plainLines')).toBe(false);
    // the tab, once followed: the row reads the plan's own copy
    const after = await tab();
    expect(after.body.rows.find((x) => x.planId === id || x.sessionId === id)).toMatchObject({ kind: 'followed', plainTest: { clause: LINE, case: 'keeps_all' } });
  });
  it('a plain line reaches no search, no log record and no event; it is stored on the session alone until the plan is followed', async () => {
    const { id } = await finish({ wrongIf: NEWS_TEST, plain: BOTH() });
    await Promise.all(state.waited);
    expect(JSON.stringify(state.retrievals)).not.toMatch(/kettle|lantern/);
    expect(JSON.stringify(state.logs)).not.toMatch(/kettle|lantern|plainLines|plain_lines/);
    const holders = [...state.env.store.keys()].filter((k) => /kettle|lantern/.test(JSON.stringify(state.env.doc(k))));
    expect(holders).toEqual([`sharedResearchSessions/${id}`]);
    // and within the session, in the one new field alone
    const { plainLines: _plainLines, ...rest } = sessionOf(id);
    expect(JSON.stringify(rest)).not.toMatch(/kettle|lantern/);
    // the fill step's request holds no plain line and nothing of the plain lines' words
    expect(state.turns[0].system).not.toContain('Wrong if');
  });
  it('the console holds no plain line, no stored test and no question, whatever the call did', async () => {
    const { lines } = await linesOf(async () => {
      await finish({ wrongIf: NEWS_TEST, plain: BOTH() });
      fresh(); state.plain = 'both';
      await finish({ wrongIf: NEWS_TEST, plain: plainOk({ plainTest: 'the kettle boils 40 times a day', plainQuestion: 'No mark', end: 'done' }) });
      fresh(); state.plain = 'both';
      await finish({ wrongIf: NEWS_TEST, plain: () => { throw new Error(LINE); } });
    });
    const said = lines.map(([, text]) => text).join('\n');
    for (const never of ['kettle', 'lantern', NEWS_TEST.text, QUESTION, 'No mark']) expect(said).not.toContain(never);
  });
});

// THE INVITED PLAYER'S OWN PATH, on the same handler: let in by the invited list alone, the notice accepted, and every
// answer cut to the players' list (invitedPlayers/playerView.js). Each row reads the answers as they leave the route.
describe('AN INVITED PLAYER is sent the plain lines where the founder is, and nothing of the stored record', () => {
  const INVITED = 'u2';
  beforeEach(() => {
    vi.stubEnv('INVITED_PLAYER_UIDS', INVITED);
    const env = makeSrFirestore({
      'agents/agent-2': { ...AGENT, ownerId: INVITED }, 'peerRankings/COST': { ticker: 'COST', name: 'Costco Wholesale Corp', sector: 'Consumer Staples' },
      [`playerNotices/${INVITED}`]: { userId: INVITED, version: NOTICE_VERSION, acceptedAt: NOW },
    });
    Object.assign(state, { plain: 'both', mode: 'allowlist', user: { uid: INVITED }, env, db: strictDb(env.db) });
  });
  afterEach(() => { vi.unstubAllEnvs(); });
  /** Every answer a plan's plain lines could ride in, as this player is sent them: the form read back, the tab, the plan followed, the plan read, the tab again. */
  async function answers(id) {
    const back = await get({ sessionId: id });
    const board = await tab();
    const saved = await post({ action: 'plan', op: 'save', sessionId: id });
    const read = await post({ action: 'plan', op: 'read', planId: id });
    const after = await tab();
    for (const r of [back, board, saved, read, after]) expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
    // this is the invited player's own door: the tab says so, and an answer names nothing of ours
    expect([board.body.pilot, Object.hasOwn(saved.body.plan, 'userId')]).toEqual([true, false]);
    return { back: back.body, choose: board.body.rows.find((x) => x.sessionId === id), saved: saved.body.plan, read: read.body.plan, followed: after.body.rows.find((x) => x.planId === id) };
  }
  const RECORD_WORDS = /plainLines|"written"|"trimmed"|"refused"|"shown"|"hash"|"keeps"|wordsVersion|plain-lines\/1|costUsd|budgetMs/;

  it('SWITCH ON: the read-back, the plan\'s page and both kinds of row hold the lines, as the founder\'s do', async () => {
    const { id, r } = await finish({ wrongIf: NEWS_TEST, plain: BOTH() });
    expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
    expect(sessionOf(id).userId).toBe(INVITED);
    const sent = await answers(id);
    const plain = { test: { clause: LINE, case: 'keeps_all' }, question: { line: ASKED } };
    expect([sent.back.plain, sent.saved.plain, sent.read.plain]).toEqual([plain, plain, plain]);
    expect([sent.choose.kind, sent.choose.plainTest, sent.followed.kind, sent.followed.plainTest]).toEqual(['choose', plain.test, 'followed', plain.test]);
    // today's own words are still sent beside them: the screens draw the exact test in small text
    expect([sent.back.form.fields.wrongIf.text, sent.back.form.fields.question.text, sent.read.research.fields.wrongIf.text]).toEqual([NEWS_TEST.text, QUESTION, NEWS_TEST.text]);
    expect(JSON.stringify(sent)).not.toMatch(RECORD_WORDS);
  });
  it('a refused line is never sent, nor its reason: the other line comes alone, and the row keeps today\'s', async () => {
    const { id } = await finish({ wrongIf: NEWS_TEST, plain: plainOk({ plainTest: 'the kettle boils 40 times a day', plainQuestion: ASKED, end: 'done' }) });
    expect(sessionOf(id).plainLines.test).toMatchObject({ shown: null, refused: { reason: 'number' } });
    const sent = await answers(id);
    const alone = { test: null, question: { line: ASKED } };
    expect([sent.back.plain, sent.saved.plain, sent.read.plain]).toEqual([alone, alone, alone]);
    expect([Object.hasOwn(sent.choose, 'plainTest'), Object.hasOwn(sent.followed, 'plainTest')]).toEqual([false, false]);
    expect(JSON.stringify(sent)).not.toMatch(/kettle|40 times/);
    expect(JSON.stringify(sent)).not.toMatch(RECORD_WORDS);
  });
  it('THE QUESTION ALONE, with both lines stored: every answer holds the question and none the plain test', async () => {
    const { id } = await finish({ wrongIf: NEWS_TEST, plain: BOTH() });
    expect(sessionOf(id).plainLines.test.shown).toBe(LINE);
    state.plain = 'question';
    const sent = await answers(id);
    const alone = { test: null, question: { line: ASKED } };
    expect([sent.back.plain, sent.saved.plain, sent.read.plain]).toEqual([alone, alone, alone]);
    expect([Object.hasOwn(sent.choose, 'plainTest'), Object.hasOwn(sent.followed, 'plainTest')]).toEqual([false, false]);
    expect(JSON.stringify(sent)).not.toMatch(/kettle/);
    expect(JSON.stringify(sent)).not.toMatch(RECORD_WORDS);
  });
  it('SWITCH OFF again, with the lines stored: no answer names a plain line', async () => {
    const { id } = await finish({ wrongIf: NEWS_TEST, plain: BOTH() });
    expect(sessionOf(id).plainLines.test.shown).toBe(LINE);
    state.plain = 'off';
    expect(JSON.stringify(await answers(id))).not.toMatch(/kettle|lantern|"plain"|plainTest|plainLines/);
  });
});
