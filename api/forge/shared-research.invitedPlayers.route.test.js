// api/forge/shared-research.invitedPlayers.route.test.js
//
// Invited players and privacy (the beta task's rulings R1 to R10 of 17 Dec 2026 and the go of 18 Dec 2026;
// the build prompt's section 3), AT THE ROUTE, on the in-memory Firestore double kept to the server SDK's rule (no read
// after a write in one transaction), with the model, the search and the market reads as seams. INVITED_PLAYER_UIDS is
// read for real (invitedPlayers/list.js); the cockpit's list is the flags mock's. The notice's contact is a test value
// (its placeholder is held in notice.test.js and in one row here, by a getter).
//
//   - admission: an invited player reaches the form, the plan and the notice; every older action, and Explore's list,
//     answers as an unknown one, with nothing read; the founder is not refused them; a uid on both lists keeps the
//     founder's path;
//   - the notice: not accepted refuses every form and plan operation (403 notice_needed) before ANY other read, so no
//     ledger read, no reservation, no refusal count and no entry (the go's item 1); accepted admits; a new version asks
//     again; the acceptance is the signed-in player's, never the body's; while the contact is the placeholder it cannot
//     be accepted;
//   - two invited accounts cannot see each other: for every path of the Phase 0 report's Q5 table, account B with
//     account A's ids gets exactly what a missing id gets, and a malformed or a reserved id the same (ruling R3);
//   - a new account starts, leaves and resumes: every request built only from the earlier answers;
//   - the form's three lines (the go's item 6), for every player; the older steps keep theirs (copy.guard.test.js and
//     shared-research.route.test.js);
//   - the open list leaves out a finished form (ruling R10);
//   - THE DEEP SCAN: every answer an invited player gets in this file, at every status, is checked as it is made: every
//     field it carries is one the player view names (ruling R5), no key is one of ours, and no planted cost, time,
//     token count or model name is in it; the last row says which statuses and codes the scan saw.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { makeSrFirestore } from '../_utils/sharedResearch/__fixtures__/srFirestore.js';
import { makeMaskedDb } from '../_utils/directionPlans/__fixtures__/maskedFirestore.js';

const state = vi.hoisted(() => ({
  mode: 'allowlist', builder: 'on', questions: 'on', form: 'allowlist', universe: 'off', cockpit: ['u1'], user: { uid: 'u1' }, db: null, env: null,
  turns: [], turnQueue: [], retrievals: [], retrievalQueue: [], txs: [], counted: [], tooLarge: false, logs: [], waited: [],
  contact: 'removals@example.test', scanned: [], ids: 0, hyp: null,
}));
// session 3 (review JD-1): the switch of the job that finishes a run alone is pinned OFF here, so its flip does not move
// this file's rows. A run with the switch on is in shared-research.run.route.test.js ("one switch, off").
vi.mock('../../src/config/directionPlansFlags.js', () => ({ DIRECTION_PLANS_JOB_ENABLED: false }));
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
vi.mock('../_utils/callRecords/mode.js', () => ({ isCockpitOwnerAllowlisted: (uid) => state.cockpit.includes(uid) }));
// the idea records' admission: the cockpit list unless a row sets it apart (`hyp`: the review's IPA-2, idea records off)
vi.mock('../_utils/hypothesisRecords/gate.js', () => ({ hypothesisRecordsOnFor: (uid) => (state.hyp ?? state.cockpit).includes(uid) }));
vi.mock('../_utils/firebaseAdmin.js', () => ({ getFirebaseAdmin: () => state.db }));
vi.mock('../_utils/security.js', () => ({ applySecurityMiddleware: () => false }));
vi.mock('../_utils/authMiddleware.js', () => ({ requireAuth: async () => state.user }));
vi.mock('../_utils/shadowLogger.js', () => ({ logConversation: async (r) => { state.logs.push(r); return true; } }));
vi.mock('@vercel/functions', () => ({ waitUntil: (p) => { state.waited.push(p); return p; } }));
vi.mock('../_utils/invitedPlayers/noticeContact.js', () => ({
  NOTICE_CONTACT_PLACEHOLDER: "[the founder's contact]",
  get NOTICE_CONTACT() { return state.contact; },
}));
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
      const next = state.retrievalQueue.shift();
      return next ?? { items: [], costDollars: 0, elapsedMs: 5, readAt: new Date().toISOString() };
    },
  };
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
const { SR_SERVER_COPY, SR_FORM_STEP_COPY } = await import('../_utils/sharedResearch/copy.js');
const { PLAYER_ANSWER } = await import('../_utils/invitedPlayers/playerView.js');
const { NOTICE_VERSION, NOTICE_TITLE, NOTICE_BUTTON, noticeParagraphsOf } = await import('../_utils/invitedPlayers/notice.js');
const { readPlansTab } = await import('../_utils/directionPlans/tab.js');
const { FORM_PER_DAY } = await import('../../src/constants/sharedResearch.js');
const { reservePlayerSpend } = await import('../_utils/playerSpend/store.js');
const { OPEN_MAX } = await import('../_utils/playerSpend/limits.js');
const { ledgerWith, lineLimit, reserveLimit, argsOf } = await import('../_utils/playerSpend/__fixtures__/spendFixtures.js');
const { FORM_STEP_CALLS_PER_DAY, GLOBAL_STEPS_PER_DAY_DEFAULT, FORM_STEP_MAX } = await import('../../src/constants/sharedResearch.js');

const NOW = '2026-12-18T15:00:00.000Z';
const TODAY = '2026-12-18'; // the ET day of NOW
const FOUNDER = 'u1';
const A = 'u2';
const B = 'u3';
const INVITED = [A, B];
const INVITED_ENV = 'INVITED_PLAYER_UIDS';
const MISSING = '11111111-2222-4333-8444-555555555555';
const MALFORMED = 'not an id!';
const RESERVED = '__x__';
/** A path with a reserved id in it: the server refuses one (F3, on the emulator); the double does not, so rows look at the reads. */
const RESERVED_PATH = /(^|\/)__.*__(\/|$)/;
const agentOf = (ownerId, name) => ({ ownerId, name, archetype: 'contrarian', loadouts: { baggerbomb: { archetype: 'momentum_chaser', book: null } } });
const SEED = {
  'agents/agent-1': agentOf(FOUNDER, 'Atlas'),
  'agents/agent-2': agentOf(A, 'Orion'),
  'agents/agent-3': agentOf(B, 'Vega'),
  'peerRankings/DE': { ticker: 'DE', name: 'Deere & Company', sector: 'Industrials' },
};

// ── planted figures the deep scan looks for (none may reach an invited player) ──
//
// The four whole numbers are thirteen digits long (the founder's ruling of 23 Dec 2026, question 9). The scan fails when
// a planted figure appears ANYWHERE in an answer, and an answer carries random ids: a version-4 id is groups of 8, 4, 4,
// 4 and 12 hexadecimal characters, and digits are hexadecimal characters, so a short figure can turn up inside one by
// chance ("9177" did, in a session id, on 23 Dec 2026). No group of such an id is longer than twelve characters, so no
// id can hold a figure of thirteen. None starts with 1, so none can be a time in milliseconds either.
// What the length costs: the spend ledger cannot price token counts this large, so it charges each call of this file
// its attempt's maximum, as usage it could not read. A call priced from its counts, as every call here was on `main`,
// is kept in one row near the end ("the long planted token counts and the ledger").
const COST = 0.0271828;
const SEARCH_COST = 0.0031415;
const STEP_COST = '0.030324'; // the two together, as the form's step stores it (rounded to the millionth)
const TOKENS_IN = 8_123_340_562_917;
const TOKENS_OUT = 9_177_402_655_318;
const ELAPSED = 9_876_512_340_671;
const SEARCH_ELAPSED = 4_321_098_765_123;
const MODEL = 'claude-sonnet-5-5';
// WHERE AN UNCUT ANSWER HOLDS A FIGURE (plans from a direction, session 3; the follow-up's note). The model call's own
// cost, its token counts and its time, and the search's cost and time, AS THE RAW FIGURES planted above, are in no
// answer the route builds, cut or not: they go to the research record and the ledger. So looking for those six proves
// the route does not send them, and not that the cut removes them. What an uncut answer DOES hold is what the form
// keeps of each step: its cost rounded to the millionth (a step's, a read's, the form's running total, and the
// search's cost alone when the model call after it fails at no cost) and the time it took by the route's own clock.
// The three costs below are those, as stored, and the scan looks for them too; the times are planted and looked for in
// "what an uncut answer holds" near the end, as values (a time is a short number, which an id could hold as text).
// THE SCAN'S LIMIT (session 3, review JD-8): it looks for each figure as it is stored. A figure sent in another form
// (a cost in cents, a time in whole seconds, either inside a sentence) is not found by its value; what stands against
// that is the list of fields an invited answer may hold (PLAYER_ANSWER) and the list of our keys (OUR_KEY).
const READ_COST = '0.027183'; // a read's cost, as the form's route stores it (COST to the millionth)
const FORM_COST = '0.057507'; // a read and one step together, as the form's running total holds them
const SEARCH_ONLY_COST = '0.003142'; // a search's cost alone (SEARCH_COST to the millionth): the form's total after a paid search whose model call failed at no cost
const PLANTED_TEXT = ['0.0271828', '0.0031415', STEP_COST, String(TOKENS_IN), String(TOKENS_OUT), String(ELAPSED), String(SEARCH_ELAPSED), READ_COST, FORM_COST, SEARCH_ONLY_COST];
/** A key that is ours wherever it stands (a reason code at the top level is checked apart: `reason` is a plain line below it). */
const OUR_KEY = /cost|usd|dollar|token|usage|elapsed|^calls$|^searched$|^searches$|model|said$|overrode|^failed$|userId|researchWorkId|findingId|linkId|spend|eventGaps|attribution|requestId|^query$|method|retrieval|telemetry|schema|wordsVersion|marks|sellsRemoved|forcedBy|recordId|recordKind|statusReason|^word$/i;

const turnOk = (output) => ({ ok: true, output, usage: { input: TOKENS_IN, output: TOKENS_OUT }, model: MODEL, attempts: 1, elapsedMs: ELAPSED, costUsd: COST, stopReason: 'end_turn' });
const READ_IDEA = () => ({ ok: true, output: { reading: 'idea', area: null, company: null, noneKind: null, plain: 'The player states a trend.' }, usage: { input: TOKENS_IN, output: TOKENS_OUT }, model: MODEL, attempts: 1, elapsedMs: ELAPSED, costUsd: COST, stopReason: 'end_turn' });
const READ_NONE = () => ({ ok: true, output: { reading: 'none', area: null, company: null, noneKind: 'market_view', plain: 'The player states a view of the market.' }, usage: { input: TOKENS_IN, output: TOKENS_OUT }, model: MODEL, attempts: 1, elapsedMs: ELAPSED, costUsd: COST, stopReason: 'end_turn' });
const ITEMS = [1, 2, 3].map((index) => ({
  index, url: `https://news${index}.example.com/story-${index}`, title: `Story ${index}`, host: `news${index}.example.com`, publishedDate: '2026-12-01T00:00:00.000Z', highlights: [`Highlight ${index}`],
}));
const searched = (over = {}) => state.retrievalQueue.push({ items: ITEMS, costDollars: SEARCH_COST, elapsedMs: SEARCH_ELAPSED, readAt: new Date().toISOString(), ...over });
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
const uuid = (n) => `9a8b7c6d-5e4f-4a3b-8c2d-${String(n).padStart(12, '0')}`;

/** The SDK's rule the double does not keep: in one transaction, no read after a write. Each transaction's ops are logged. */
const READ_AFTER_WRITE = 'Firestore transactions require all reads to be executed before all writes.';
function strictDb(db) {
  return {
    ...db,
    collection: (name) => {
      const c = db.collection(name);
      if (name !== 'playerSpendRefusals') return c;
      return { ...c, doc: (id) => ({ path: `${name}/${id}`, set: async (data, opts) => { state.counted.push({ path: `${name}/${id}`, data, opts }); } }) };
    },
    runTransaction: (fn, opts) => db.runTransaction((tx) => {
      let wrote = false;
      const ops = [];
      state.txs.push(ops);
      const w = (op) => (ref, ...a) => { wrote = true; ops.push([op, ref.path]); return tx[op](ref, ...a); };
      return fn({
        ...tx,
        get: (ref) => { if (wrote) throw new Error(READ_AFTER_WRITE); ops.push(['get', ref.path]); return tx.get(ref); },
        create: w('create'), set: w('set'), update: w('update'), delete: w('delete'),
      });
    }, opts),
  };
}

// ── the deep scan (ruling R5; the build prompt's section 3) ──
/** The paths of `value` that `shape` does not name. */
function unnamedPaths(value, shape, path = '') {
  if (shape === true) return value === null || ['string', 'number', 'boolean'].includes(typeof value) ? [] : [`${path} (not a leaf)`];
  if (value === null) return [];
  if (Array.isArray(shape)) return Array.isArray(value) ? value.flatMap((x, i) => unnamedPaths(x, shape[0], `${path}[${i}]`)) : [`${path} (not a list)`];
  if (typeof value !== 'object' || Array.isArray(value)) return [`${path} (not an object)`];
  return Object.entries(value).flatMap(([k, v]) => (Object.hasOwn(shape, k) ? unnamedPaths(v, shape[k], `${path}.${k}`) : [`${path}.${k}`]));
}
function keysOf(value, out = [], at = '') {
  if (Array.isArray(value)) for (const x of value) keysOf(x, out, at);
  else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) { if (`${at}${k}` !== RISK_WORD) out.push(k); keysOf(v, out, `${at}${k}.`); }
  return out;
}
/**
 * Plans from a direction, session 2: the screens' contract v1.1 names one field `word`, a board row's risk word ("Calm",
 * "Jumpy": a line of ours). It is passed over here by its place alone; a `word` anywhere else is still one of our keys
 * (the word a player typed never comes back: the ruling of 18 Dec 2026).
 */
const RISK_WORD = 'rows.risk.word';
/**
 * The same build: the Plans tab's read carries the notice's approved words, and they name the two providers (ruling R6:
 * "(Anthropic)", "(Exa)"). The scan reads the answer for a model name with those paragraphs taken out, and only after
 * holding that they are the approved paragraphs, word for word.
 */
function lessNoticeWords(body) {
  if (!Array.isArray(body?.notice?.paragraphs)) return body;
  expect(body.notice.paragraphs, 'the notice\'s paragraphs are the approved ones').toEqual([...noticeParagraphsOf(state.contact)]);
  return { ...body, notice: { ...body.notice, paragraphs: [] } };
}
/** Every check of the deep scan, on one invited answer. */
function scan(status, body) {
  const text = JSON.stringify(body);
  expect(unnamedPaths(body, PLAYER_ANSWER), `unnamed fields in ${text.slice(0, 300)}`).toEqual([]);
  expect(keysOf(body).filter((k) => OUR_KEY.test(k)), 'our keys').toEqual([]);
  expect(Object.hasOwn(body, 'reason'), 'a reason code at the top').toBe(false);
  expect(JSON.stringify(lessNoticeWords(body)), 'a model name').not.toMatch(/claude|sonnet|opus|haiku|fable|anthropic|gpt/i);
  for (const t of PLANTED_TEXT) expect(text, `a planted figure ${t}`).not.toContain(t);
  expect(text, 'a dollar sign').not.toContain('$');
  if (status >= 400) expect(typeof body.error, `an error answer names its code (${text.slice(0, 200)})`).toBe('string');
  state.scanned.push([status, body.error ?? null]);
}

/** One request, as `uid`. An invited player's answer is scanned as it is made. */
async function send(uid, method, payload) {
  resetUidRateLimits();
  state.user = { uid };
  const r = { statusCode: null, body: null, headers: [] };
  r.status = (c) => { r.statusCode = c; return r; };
  r.json = (b) => { r.body = b; return r; };
  r.setHeader = (k, v) => { r.headers.push([k, v]); return r; };
  const spies = ['warn', 'error'].map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
  try {
    await handler(method === 'post' ? { method: 'POST', headers: {}, query: {}, body: payload } : { method: 'GET', headers: {}, query: payload, body: undefined }, r);
  } finally { for (const s of spies) s.mockRestore(); }
  if (INVITED.includes(uid) && process.env[INVITED_ENV]) scan(r.statusCode, r.body);
  return { status: r.statusCode, body: r.body, headers: r.headers };
}
const post = (uid, body) => send(uid, 'post', body);
const get = (uid, query) => send(uid, 'get', query);
const accept = (uid) => state.env.store.set(`playerNotices/${uid}`, { userId: uid, version: NOTICE_VERSION, acceptedAt: NOW });
const openTicker = async (uid, requestId = 'req-t') => {
  const o = await post(uid, { action: 'form', op: 'open', requestId, text: 'DE' });
  expect(o.status, JSON.stringify(o.body)).toBe(200);
  return o.body.session.sessionId;
};
const fillStep = async (uid, sessionId, n = 1) => {
  searched();
  state.turnQueue.push(FILL());
  return post(uid, { action: 'form', op: 'step', sessionId, stepId: uuid(n) });
};
const reads = () => state.env.reads.length;
/** A player may open three investigations a day: the rows that open more start each from a new day's count. */
const newDay = (uid) => state.env.store.delete(`sharedResearchQuota/${uid}`);
const writes = () => state.env.writes.length;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(NOW));
  const env = makeSrFirestore(SEED);
  // reads that name their fields (the Plans tab's) go through the masked double, which also keeps the bill
  const masked = makeMaskedDb(env.db);
  Object.assign(state, {
    mode: 'allowlist', builder: 'on', questions: 'on', form: 'allowlist', universe: 'off', cockpit: [FOUNDER], user: { uid: FOUNDER }, env, masked, db: strictDb(masked.db),
    turns: [], turnQueue: [], retrievals: [], retrievalQueue: [], txs: [], counted: [], tooLarge: false, logs: [], waited: [], contact: 'removals@example.test', hyp: null,
  });
  process.env[INVITED_ENV] = `${A},${B}`;
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); delete process.env[INVITED_ENV]; });

describe('the strict database', () => {
  it('a read after a write in one transaction fails; a read before it does not', async () => {
    const ref = state.env.db.collection('scratch').doc('a');
    await expect(state.db.runTransaction(async (tx) => { tx.set(ref, { n: 1 }); await tx.get(ref); })).rejects.toThrow(READ_AFTER_WRITE);
    await expect(state.db.runTransaction(async (tx) => { await tx.get(ref); tx.set(ref, { n: 1 }); return 'ok'; })).resolves.toBe('ok');
  });
});

describe('admission (rulings R1 and R2)', () => {
  const OLDER = [
    ['frame', { action: 'frame', requestId: 'req-f', text: 'Deere and farm sales' }],
    ['open', { action: 'open', requestId: 'req-o', entry: { kind: 'observation', text: 'Deere' } }],
    ['step', { action: 'step', sessionId: MISSING, stepId: uuid(5), intent: 'next' }],
    ['close', { action: 'close', sessionId: MISSING, reason: 'done' }],
    ['adopt', { action: 'adopt', sessionId: MISSING }],
    ['card', { action: 'card', sessionId: MISSING }],
    ['question', { action: 'question', sessionId: MISSING }],
    ['an unknown action', { action: 'nope' }],
    ['the action as an array', { action: ['form'], op: 'open', requestId: 'r', text: 'DE' }],
    ['no action', {}],
  ];
  const UNKNOWN = { error: 'invalid_request', message: SR_SERVER_COPY.invalid_request };
  it.each(OLDER)('an invited player\'s older action (%s) answers as an unknown one, before any read or write', async (_, body) => {
    accept(A);
    const [r0, w0] = [reads(), writes()];
    const r = await post(A, body);
    expect([r.status, r.body]).toEqual([400, UNKNOWN]);
    expect(state.env.reads.slice(r0)).toEqual([]);
    expect(state.env.writes.slice(w0)).toEqual([]);
  });
  it('Explore\'s list answers as an unknown list (the day\'s counts read, as for any list it does not know); the open list answers', async () => {
    accept(A);
    const r = await get(A, { list: 'explore' });
    expect([r.status, r.body]).toEqual([400, UNKNOWN]);
    expect(await get(A, { list: 'nope' })).toMatchObject({ status: 400, body: UNKNOWN });
    expect((await get(A, { list: 'open' })).status).toBe(200);
  });
  it('the founder is not refused them: the older actions are read (a refusal of their own words, not an unknown action); Explore answers', async () => {
    const frame = await post(FOUNDER, { action: 'frame', requestId: 'req-f', text: 'Deere and farm sales' });
    expect(frame.body.error).toBe('invalid_observation');
    const step = await post(FOUNDER, { action: 'step', sessionId: MISSING, stepId: uuid(5), intent: 'next' });
    expect([step.status, step.body.error]).toEqual([404, 'session_not_found']);
    expect((await get(FOUNDER, { list: 'explore' })).status).toBe(200);
  });
  it('the founder\'s `notice` is an unknown action, and the founder\'s answers are not cut (a step\'s cost is in the founder\'s form, as on main)', async () => {
    expect((await post(FOUNDER, { action: 'notice', op: 'accept', version: 1 })).body).toEqual(UNKNOWN);
    const id = await openTicker(FOUNDER);
    const s = await fillStep(FOUNDER, id);
    expect(s.status).toBe(200);
    expect(s.body.form.steps[0].costUsd).toBe(Number(STEP_COST));
    expect(s.body.session.researchWorkId).toMatch(/^sr_/);
    expect(Object.hasOwn((await get(FOUNDER, { list: 'open' })).body, 'notice')).toBe(false);
  });
  it('a uid on both lists keeps the founder\'s path: no notice asked, the answer not cut', async () => {
    process.env[INVITED_ENV] = `${FOUNDER},${A}`;
    const id = await openTicker(FOUNDER);
    const s = await fillStep(FOUNDER, id);
    expect(s.body.form.steps[0].costUsd).toBe(Number(STEP_COST));
    expect(state.env.reads.filter(([, p]) => String(p).startsWith('playerNotices'))).toEqual([]);
  });
  it('a uid on both lists keeps the founder\'s path when idea records are off too: the founder\'s 404 before any read, never the invited door (the review\'s IPA-2)', async () => {
    process.env[INVITED_ENV] = `${FOUNDER},${A}`;
    state.hyp = [];
    accept(FOUNDER); // were the invited door open, the form would open
    const [r0, w0] = [reads(), writes()];
    for (const [method, payload] of [['post', { action: 'form', op: 'open', requestId: 'r-h', text: 'DE' }], ['post', { action: 'notice', op: 'accept', version: 1 }], ['get', { list: 'open' }]]) {
      const r = await send(FOUNDER, method, payload);
      expect([r.status, r.body], JSON.stringify(payload)).toEqual([404, { error: 'disabled' }]);
    }
    expect(state.env.reads.slice(r0)).toEqual([]);
    expect(state.env.writes.slice(w0)).toEqual([]);
  });
  it.each([
    ['the form\'s switch off', () => { state.form = 'off'; }],
    ['the list unset', () => { delete process.env[INVITED_ENV]; }],
    ['the list empty', () => { process.env[INVITED_ENV] = ''; }],
    ['the list malformed', () => { process.env[INVITED_ENV] = `${A};${B}`; }],
    ['one entry malformed', () => { process.env[INVITED_ENV] = `${A},not a uid!`; }],
    ['the research route off', () => { state.mode = 'off'; }],
  ])('%s: the invited player gets the 404 a player on no list gets, before any read', async (_, set) => {
    accept(A);
    set();
    const r0 = reads();
    for (const [method, payload] of [['post', { action: 'form', op: 'open', requestId: 'r', text: 'DE' }], ['post', { action: 'notice', op: 'accept', version: 1 }], ['get', { list: 'open' }]]) {
      const r = await send(A, method, payload);
      expect([r.status, r.body]).toEqual([404, { error: 'disabled' }]);
    }
    expect(state.env.reads.slice(r0)).toEqual([]);
  });
});

describe('the notice (ruling R6; the go\'s item 1)', () => {
  const NEEDED = { error: 'notice_needed', message: SR_SERVER_COPY.notice_needed, notice: { version: NOTICE_VERSION, accepted: false } };
  it.each([
    ['form open', { action: 'form', op: 'open', requestId: 'req-n', text: 'DE' }],
    ['form step', { action: 'form', op: 'step', sessionId: MISSING, stepId: uuid(1) }],
    ['form step, a malformed id', { action: 'form', op: 'step', sessionId: MALFORMED, stepId: 'x' }],
    ['form, no op', { action: 'form' }],
    ['plan list', { action: 'plan', op: 'list' }],
    ['plan save', { action: 'plan', op: 'save', sessionId: MISSING }],
    ['plan read', { action: 'plan', op: 'read', planId: MISSING }],
    ['plan stop', { action: 'plan', op: 'stop', planId: MISSING, rev: 1 }],
    // plans from a direction, session 1 (ruling 3.1): the run's operations stand behind the notice as the form's do
    ['run start', { action: 'run', op: 'start', requestId: 'req-r', text: 'DE' }],
    ['run advance', { action: 'run', op: 'advance', runId: MISSING }],
    ['run, no op', { action: 'run' }],
  ])('not accepted: %s is refused 403 notice_needed; the one read is the notice\'s own; nothing written, no transaction', async (_, body) => {
    const [r0, w0, t0] = [reads(), writes(), state.txs.length];
    const r = await post(A, body);
    expect([r.status, r.body]).toEqual([403, NEEDED]);
    expect(state.env.reads.slice(r0)).toEqual([['get', `playerNotices/${A}`]]);
    expect(state.env.writes.slice(w0)).toEqual([]);
    expect(state.txs.length).toBe(t0);
  });
  it('the go\'s item 1: an open form\'s step, the notice not accepted: no ledger read, no reservation, no refusal count, no entry, no call', async () => {
    accept(A);
    const id = await openTicker(A);
    state.env.store.delete(`playerNotices/${A}`);
    const before = JSON.stringify([...state.env.store.entries()]);
    const [r0, t0] = [reads(), state.txs.length];
    searched();
    state.turnQueue.push(FILL());
    const r = await post(A, { action: 'form', op: 'step', sessionId: id, stepId: uuid(1) });
    expect([r.status, r.body]).toEqual([403, NEEDED]);
    expect(state.env.reads.slice(r0)).toEqual([['get', `playerNotices/${A}`]]);
    expect(state.txs.length).toBe(t0);
    expect(state.counted).toEqual([]);
    expect(state.turns).toEqual([]);
    expect(state.retrievals).toEqual([]);
    expect(JSON.stringify([...state.env.store.entries()])).toBe(before);
  });
  it('accepted admits: the form opens; the acceptance is recorded once, in one transaction, read before it is written', async () => {
    const t0 = state.txs.length;
    const a = await post(A, { action: 'notice', op: 'accept', version: NOTICE_VERSION });
    expect([a.status, a.body]).toEqual([200, { notice: { version: NOTICE_VERSION, accepted: true } }]);
    expect(state.txs.slice(t0)).toEqual([[['get', `playerNotices/${A}`], ['set', `playerNotices/${A}`]]]);
    expect(state.env.doc(`playerNotices/${A}`)).toEqual({ userId: A, version: NOTICE_VERSION, acceptedAt: NOW });
    expect((await post(A, { action: 'form', op: 'open', requestId: 'req-a', text: 'DE' })).status).toBe(200);
    // accepted again: a replay, nothing written, the first time kept
    vi.setSystemTime(new Date('2026-12-18T16:00:00.000Z'));
    const again = await post(A, { action: 'notice', op: 'accept', version: NOTICE_VERSION });
    expect(again.body).toEqual({ notice: { version: NOTICE_VERSION, accepted: true }, replay: true });
    expect(state.txs.at(-1)).toEqual([['get', `playerNotices/${A}`]]);
    expect(state.env.doc(`playerNotices/${A}`).acceptedAt).toBe(NOW);
  });
  it('a new version asks again: an acceptance of an older version is refused, and accepting the current one replaces it', async () => {
    state.env.store.set(`playerNotices/${A}`, { userId: A, version: NOTICE_VERSION - 1, acceptedAt: '2026-12-01T15:00:00.000Z' });
    expect((await post(A, { action: 'plan', op: 'list' })).body).toEqual(NEEDED);
    expect((await get(A, { list: 'open' })).body.notice).toEqual({ version: NOTICE_VERSION, accepted: false });
    await post(A, { action: 'notice', op: 'accept', version: NOTICE_VERSION });
    expect(state.env.doc(`playerNotices/${A}`)).toEqual({ userId: A, version: NOTICE_VERSION, acceptedAt: NOW });
    expect((await post(A, { action: 'plan', op: 'list' })).status).toBe(200);
    expect((await get(A, { list: 'open' })).body.notice).toEqual({ version: NOTICE_VERSION, accepted: true });
  });
  it('the acceptance is the signed-in player\'s, never the body\'s: a player id in the body is not read', async () => {
    await post(A, { action: 'notice', op: 'accept', version: NOTICE_VERSION, uid: B, userId: B, playerId: B });
    expect(state.env.doc(`playerNotices/${A}`)).toMatchObject({ userId: A });
    expect(state.env.store.has(`playerNotices/${B}`)).toBe(false);
    expect((await post(B, { action: 'plan', op: 'list' })).body).toEqual(NEEDED);
    // a record that names another player is not this player's acceptance
    state.env.store.set(`playerNotices/${B}`, { userId: A, version: NOTICE_VERSION, acceptedAt: NOW });
    expect((await post(B, { action: 'plan', op: 'list' })).body).toEqual(NEEDED);
  });
  it.each([
    ['another version', { op: 'accept', version: NOTICE_VERSION + 1 }],
    // a page loaded before the notice's words changed still sends the version it was shown (24 Dec 2026: 1, now 2)
    ['the version before this one', { op: 'accept', version: NOTICE_VERSION - 1 }],
    ['the version as text', { op: 'accept', version: String(NOTICE_VERSION) }],
    ['no version', { op: 'accept' }],
    ['no op', {}],
    ['another op', { op: 'read' }],
    // the review's IPC-9: the op is checked on its own, not through the version
    ['no op, the current version', { version: NOTICE_VERSION }],
    ['another op, the current version', { op: 'read', version: NOTICE_VERSION }],
    ['the op as a list, the current version', { op: ['accept'], version: NOTICE_VERSION }],
  ])('%s: 400 invalid_request, nothing written', async (_, extra) => {
    const w0 = writes();
    const r = await post(A, { action: 'notice', ...extra });
    expect([r.status, r.body]).toEqual([400, { error: 'invalid_request', message: SR_SERVER_COPY.invalid_request }]);
    expect(state.env.writes.slice(w0)).toEqual([]);
  });
  it('while the contact is still the placeholder the notice cannot be accepted: 403 notice_needed, nothing read or written', async () => {
    state.contact = "[the founder's contact]";
    const [r0, w0] = [reads(), writes()];
    const r = await post(A, { action: 'notice', op: 'accept', version: NOTICE_VERSION });
    expect([r.status, r.body]).toEqual([403, NEEDED]);
    expect(state.env.reads.slice(r0)).toEqual([]);
    expect(state.env.writes.slice(w0)).toEqual([]);
    expect((await post(A, { action: 'form', op: 'open', requestId: 'req-p', text: 'DE' })).body).toEqual(NEEDED);
  });
  it('the open list carries the notice for an invited player only', async () => {
    expect((await get(A, { list: 'open' })).body).toEqual({ open: [], quota: expect.any(Object), notice: { version: NOTICE_VERSION, accepted: false } });
    expect(Object.keys((await get(FOUNDER, { list: 'open' })).body)).toEqual(['open', 'quota']);
  });
  it('the open list\'s notice is the signed-in player\'s: B, not accepted, naming A (accepted) in the query reads B\'s own (the review\'s IPC-8)', async () => {
    accept(A);
    expect((await get(A, { list: 'open' })).body.notice).toEqual({ version: NOTICE_VERSION, accepted: true });
    for (const key of ['uid', 'userId', 'playerId']) {
      expect((await get(B, { list: 'open', [key]: A })).body.notice, key).toEqual({ version: NOTICE_VERSION, accepted: false });
    }
  });
});

describe('two invited accounts cannot see each other (the build prompt\'s section 3; rulings R3 and R5)', () => {
  /** A's completed form, its plan, and a half-done form; B accepted, with nothing of its own. */
  async function twoAccounts() {
    accept(A);
    accept(B);
    const done = await openTicker(A, 'req-a1');
    expect((await fillStep(A, done)).status).toBe(200);
    expect((await post(A, { action: 'plan', op: 'save', sessionId: done })).status).toBe(200);
    const half = await openTicker(A, 'req-a2');
    return { done, half };
  }
  /** Every Q5 path that takes an id, as B sends it with `id` (the step ids B's own). */
  const PATHS = [
    ['GET ?sessionId=', (id) => ['get', { sessionId: id }]],
    ['form step', (id) => ['post', { action: 'form', op: 'step', sessionId: id, stepId: uuid(7) }]],
    ['form step with a choice', (id) => ['post', { action: 'form', op: 'step', sessionId: id, stepId: uuid(8), choice: { symbol: 'DE' } }]],
    ['plan save', (id) => ['post', { action: 'plan', op: 'save', sessionId: id }]],
    ['plan read', (id) => ['post', { action: 'plan', op: 'read', planId: id }]],
    ['plan stop', (id) => ['post', { action: 'plan', op: 'stop', planId: id, rev: 1 }]],
  ];
  it.each(PATHS)('%s: A\'s finished form, A\'s half-done form, a malformed id and a reserved id each answer exactly as a missing id', async (_, build) => {
    const { done, half } = await twoAccounts();
    const answerFor = async (id) => { const [method, payload] = build(id); const r = await send(B, method, payload); return JSON.stringify([r.status, r.body, r.headers]); };
    const missing = await answerFor(MISSING);
    expect(JSON.parse(missing)[0]).toBe(404);
    const r0 = reads();
    for (const id of [done, half, MALFORMED, RESERVED, '', '__session__', `${'a'.repeat(129)}`]) expect(await answerFor(id), id).toBe(missing);
    // a reserved id is never read: the server refuses one (F3), so reading it would answer 500, not the missing one's 404;
    // the double does not refuse it, so this is the row that sees the reserved leg here (the review's IPA-4)
    expect(state.env.reads.slice(r0).filter(([, p]) => RESERVED_PATH.test(String(p)))).toEqual([]);
    // and nothing of A's was changed by B's requests
    expect(state.env.doc(`ideaPlans/${done}`)).toMatchObject({ status: 'following', rev: 1, userId: A });
    expect(state.env.doc(`sharedResearchSessions/${half}`).lastStep ?? null).toBeNull();
  });
  it('B\'s lists name nothing of A\'s; A\'s lists name A\'s', async () => {
    const { done, half } = await twoAccounts();
    expect((await get(B, { list: 'open' })).body.open).toEqual([]);
    expect((await post(B, { action: 'plan', op: 'list' })).body).toMatchObject({ plans: [], following: 0 });
    expect((await get(A, { list: 'open' })).body.open.map((r) => r.sessionId)).toEqual([half]); // the finished form left out (R10)
    expect((await post(A, { action: 'plan', op: 'list' })).body.plans.map((p) => p.planId)).toEqual([done]);
  });
  it('Q5\'s request id: B opening with A\'s request id gets a new form of B\'s own, as a never-used one does; A\'s is A\'s replay (the review\'s IPD-7)', async () => {
    accept(A);
    accept(B);
    const aId = await openTicker(A, 'req-shared');
    const shared = await post(B, { action: 'form', op: 'open', requestId: 'req-shared', text: 'DE' });
    expect(shared.status, JSON.stringify(shared.body)).toBe(200);
    expect(Object.hasOwn(shared.body, 'replay')).toBe(false);
    expect(shared.body.session.sessionId).not.toBe(aId);
    expect(state.env.doc(`sharedResearchSessions/${shared.body.session.sessionId}`).userId).toBe(B);
    const never = await post(B, { action: 'form', op: 'open', requestId: 'req-never-used', text: 'DE' });
    expect(never.status).toBe(200);
    expect(keysOf(shared.body).sort()).toEqual(keysOf(never.body).sort());
    const again = await post(A, { action: 'form', op: 'open', requestId: 'req-shared', text: 'DE' });
    expect([again.status, again.body.replay, again.body.session.sessionId]).toEqual([200, true, aId]);
    expect(state.env.doc(`sharedResearchSessions/${aId}`).userId).toBe(A);
  });
  it('a non-string id is not read as one: 400, as the founder\'s path answers it', async () => {
    accept(B);
    for (const sessionId of [7, ['x'], { id: 'x' }, null]) {
      expect((await post(B, { action: 'plan', op: 'save', sessionId })).body).toEqual({ error: 'invalid_request', message: SR_SERVER_COPY.invalid_request });
    }
    expect((await post(B, { action: 'plan', op: 'save' })).status).toBe(400);
  });
  it('a player id in the body or the query is never read: B naming A gets B\'s own, on every form and plan path', async () => {
    const { done, half } = await twoAccounts();
    const asA = { uid: A, userId: A, playerId: A, ownerId: A };
    // the lists: B's own (empty), not A's
    expect((await post(B, { action: 'plan', op: 'list', ...asA })).body).toMatchObject({ plans: [], following: 0 });
    expect((await get(B, { list: 'open', ...asA })).body.open).toEqual([]);
    // A's ids, with A named in the body or the query: exactly as a missing id
    const same = async (build) => {
      const named = await build(done, asA);
      const missing = await build(MISSING, {});
      expect(JSON.stringify([named.status, named.body])).toBe(JSON.stringify([missing.status, missing.body]));
      expect(named.status).toBe(404);
    };
    await same((id, extra) => post(B, { action: 'plan', op: 'read', planId: id, ...extra }));
    await same((id, extra) => post(B, { action: 'plan', op: 'stop', planId: id, rev: 1, ...extra }));
    await same((id, extra) => post(B, { action: 'plan', op: 'save', sessionId: id, ...extra }));
    await same((id, extra) => post(B, { action: 'form', op: 'step', sessionId: id, stepId: uuid(9), ...extra }));
    await same((id, extra) => get(B, { sessionId: id, ...extra }));
    expect(state.env.doc(`sharedResearchSessions/${half}`).userId).toBe(A);
    // a form B opens naming A is B's
    const opened = await post(B, { action: 'form', op: 'open', requestId: 'req-b-named', text: 'DE', ...asA });
    expect(opened.status).toBe(200);
    expect(state.env.doc(`sharedResearchSessions/${opened.body.session.sessionId}`).userId).toBe(B);
    expect((await get(A, { list: 'open' })).body.open.map((r) => r.sessionId)).toEqual([half]);
  });
  it('the go\'s item 4: an invited player\'s ledger is made by their first reservation; nothing is seeded', async () => {
    expect(state.env.store.has(`playerSpend/${B}`)).toBe(false);
    await post(B, { action: 'notice', op: 'accept', version: NOTICE_VERSION });
    await get(B, { list: 'open' });
    const id = await openTicker(B, 'req-ledger');
    await post(B, { action: 'plan', op: 'list' });
    expect([...state.env.store.keys()].filter((k) => k.startsWith('playerSpend'))).toEqual([]);
    expect((await fillStep(B, id)).status).toBe(200);
    expect(state.env.store.has(`playerSpend/${B}`)).toBe(true);
    // the step's own reservation, under the ledger (its subcollection), and no other player's
    expect([...state.env.store.keys()].filter((k) => k.startsWith('playerSpend/') && !k.startsWith(`playerSpend/${B}`))).toEqual([]);
  });
  it('a research session that is not a form, even B\'s own, answers as a missing one', async () => {
    accept(B);
    state.env.store.set('sharedResearchSessions/ledger-b', { sessionId: 'ledger-b', userId: B, status: 'open', researchWorkId: null, exchanges: [], stepsUsed: 0, stepBudget: 10, createdAt: NOW, updatedAt: NOW });
    const own = await get(B, { sessionId: 'ledger-b' });
    expect(JSON.stringify([own.status, own.body])).toBe(JSON.stringify([(await get(B, { sessionId: MISSING })).status, (await get(B, { sessionId: MISSING })).body]));
  });
});

describe('a new account starts, leaves and resumes (the build prompt\'s section 3): every request built from earlier answers', () => {
  it('a ticker form: the notice, open, leave, find it in the list, finish, follow the plan, find it, stop it', async () => {
    // a fresh account: an agent only (made by onboarding), nothing else
    const list0 = await get(B, { list: 'open' });
    expect(list0.body.notice).toEqual({ version: NOTICE_VERSION, accepted: false });
    const ok = await post(B, { action: 'notice', op: 'accept', version: list0.body.notice.version });
    expect(ok.body.notice.accepted).toBe(true);
    const opened = await post(B, { action: 'form', op: 'open', requestId: 'req-b-1', text: 'DE' });
    expect(opened.status).toBe(200);
    expect(opened.body.next).toBe('step');
    // leaves; a new sign-in knows nothing but the answers it reads
    const list1 = await get(B, { list: 'open' });
    expect(list1.body.open).toHaveLength(1);
    const back = await get(B, { sessionId: list1.body.open[0].sessionId });
    expect(back.status).toBe(200);
    expect(back.body.form).toMatchObject({ state: 'running', next: 'step', choice: { symbol: 'DE' } });
    searched();
    state.turnQueue.push(FILL());
    const finished = await post(B, { action: 'form', op: 'step', sessionId: back.body.session.sessionId, stepId: uuid(21) });
    expect(finished.status, JSON.stringify(finished.body)).toBe(200);
    expect(finished.body.form).toMatchObject({ state: 'complete', next: 'done' });
    expect(finished.body.form.fields.question.text).toBe("Will Deere's sales to farmers keep falling through next year?");
    // the same step sent again (a double tap) is a replay, and its answer is the same view
    expect((await post(B, { action: 'form', op: 'step', sessionId: back.body.session.sessionId, stepId: uuid(21) })).body).toMatchObject({ replay: true, next: 'done' });
    // the finished form leaves the open list (R10); the plan is followed from the form's id
    expect((await get(B, { list: 'open' })).body.open).toEqual([]);
    const saved = await post(B, { action: 'plan', op: 'save', sessionId: finished.body.session.sessionId });
    expect(saved.status).toBe(200);
    expect(saved.body.plan).toMatchObject({ status: 'following', rev: 1, choice: { symbol: 'DE' } });
    const plans = await post(B, { action: 'plan', op: 'list' });
    expect(plans.body.plans.map((p) => [p.symbol, p.status])).toEqual([['DE', 'following']]);
    const read = await post(B, { action: 'plan', op: 'read', planId: plans.body.plans[0].planId });
    expect(read.body.plan.research).toMatchObject({ state: 'complete', input: { text: 'DE' } });
    const stopped = await post(B, { action: 'plan', op: 'stop', planId: read.body.plan.planId, rev: read.body.plan.rev });
    expect(stopped.body.plan).toMatchObject({ status: 'ended', rev: 2, ended: { by: 'player' } });
    const stale = await post(B, { action: 'plan', op: 'stop', planId: read.body.plan.planId, rev: 7 });
    expect(stale.body.plan === undefined || stale.body.plan.status === 'ended').toBe(true);
  });
  it('a sentence form: the read, the find, then the player\'s choice named by a symbol read from the answer', async () => {
    accept(B);
    const opened = await post(B, { action: 'form', op: 'open', requestId: 'req-b-2', text: 'Data centers are running short of power.' });
    const id = opened.body.session.sessionId;
    state.turnQueue.push(READ_IDEA());
    const read = await post(B, { action: 'form', op: 'step', sessionId: id, stepId: uuid(100) });
    expect(read.status, JSON.stringify(read.body)).toBe(200);
    expect(read.body.form.route).toMatchObject({ state: 'read', kind: 'idea' });
    searched();
    state.turnQueue.push(FIND());
    const found = await post(B, { action: 'form', op: 'step', sessionId: id, stepId: uuid(1) });
    expect(found.body.next).toBe('choose');
    // the review's IPF-3: a second count, the find's two findings, so a cost of ours rounded at any scale cannot pass both
    expect(found.body.changed).toEqual({ findings: 2 });
    const pick = found.body.form.candidates[0];
    expect(pick).toEqual({ symbol: 'ETN', name: expect.any(String), role: 'Supplier', sells: 'Eaton sells switchgear that data center builders pay for.', ifRight: 'gains' });
    searched();
    state.turnQueue.push(FILL());
    const chose = await post(B, { action: 'form', op: 'step', sessionId: id, stepId: uuid(2), choice: { symbol: pick.symbol } });
    expect(chose.status, JSON.stringify(chose.body)).toBe(200);
    expect(chose.body.form.choice).toMatchObject({ symbol: 'ETN', by: 'player' });
  });
});

describe('the form\'s three lines (the go\'s item 6), for every player', () => {
  /** A form open for `uid`, then the store set so its next step is refused with `code`. */
  const SETUPS = {
    step_limit: [429, (uid) => state.env.store.set(`sharedResearchQuota/${uid}`, { etDate: TODAY, investigationsOpened: 1, framingsRun: 0, stepCalls: FORM_STEP_CALLS_PER_DAY })], // the form's own day of step calls (rulings of 22 Dec 2026, answer 7)
    budget_paused: [503, () => state.env.store.set('sharedResearchQuota/_global', { etDate: TODAY, steps: GLOBAL_STEPS_PER_DAY_DEFAULT, framings: 0, stepCalls: 0 })],
    budget_spent: [409, (uid, id) => { state.env.store.get(`sharedResearchSessions/${id}`).stepsUsed = FORM_STEP_MAX; }],
  };
  it.each([FOUNDER, A].flatMap((uid) => Object.keys(SETUPS).map((code) => [uid === FOUNDER ? 'the founder' : 'an invited player', code, uid])))('%s, %s: the form\'s own line, word for word, with the code and its status; nothing run', async (_, code, uid) => {
    accept(A);
    const id = await openTicker(uid);
    const [status, set] = SETUPS[code];
    set(uid, id);
    const r = await post(uid, { action: 'form', op: 'step', sessionId: id, stepId: uuid(3) });
    expect([r.status, r.body]).toEqual([status, { error: code, message: SR_FORM_STEP_COPY[code] }]);
    expect(r.body.message).not.toContain('saving an idea');
    expect(state.turns).toEqual([]);
    expect(state.retrievals).toEqual([]);
  });
  it('the approved lines, word for word', () => {
    expect(SR_FORM_STEP_COPY).toEqual({
      step_limit: "You have used today's research steps. You can take another tomorrow; your form is kept as it is, and you can still open it or close it.",
      budget_paused: 'Research steps are paused for today because the daily research budget is used. Your form is kept as it is, and you can still open it or close it.',
      budget_spent: 'This form has used all of its steps. You can still open it or close it.',
    });
  });
});

describe('the spend lines reach an invited player word for word, through the cut view (the go\'s item 3)', () => {
  const LEDGER = `playerSpend/${A}`;
  const fullOpen = async () => {
    const db = state.env.db;
    for (let i = 0; i < OPEN_MAX; i += 1) {
      const r = await db.runTransaction((tx) => reservePlayerSpend(tx, db, argsOf({ uid: A, opId: `o${i}`, nowIso: NOW, searches: 0, model: { ...argsOf().model, attempts: 1 } })));
      expect(r.ok).toBe(true);
    }
  };
  it.each([
    ['month_limit', 429, () => state.env.store.set(LEDGER, ledgerWith({ research_forms: [lineLimit('research_forms') + reserveLimit, reserveLimit] }, { uid: A }))],
    ['research_paused', 503, () => state.env.store.set('playerSpendConfig/switch', { paidCalls: 'stopped' })],
    ['step_in_flight', 409, fullOpen],
  ])('%s: %d, the code and its line, no figure', async (code, status, set) => {
    accept(A);
    const id = await openTicker(A);
    await set();
    const r = await post(A, { action: 'form', op: 'step', sessionId: id, stepId: uuid(4) });
    expect([r.status, r.body]).toEqual([status, { error: code, message: SR_SERVER_COPY[code] }]);
    expect(JSON.stringify(r.body)).not.toMatch(/\d/);
  });
  it('the form\'s ceiling: 400 form_step_too_large, its line', async () => {
    accept(A);
    const id = await openTicker(A);
    searched();
    state.tooLarge = true;
    const r = await post(A, { action: 'form', op: 'step', sessionId: id, stepId: uuid(4) });
    expect([r.status, r.body]).toEqual([400, { error: 'form_step_too_large', message: SR_SERVER_COPY.form_step_too_large }]);
  });
  it('a failed step: the cut form and `step_failed`, without our reason code', async () => {
    accept(A);
    const id = await openTicker(A);
    searched();
    state.turnQueue.push({ ok: false, reason: 'model_error_529', usage: { input: TOKENS_IN, output: 5 }, model: MODEL, attempts: 2, elapsedMs: ELAPSED, costUsd: COST, stopReason: null });
    const r = await post(A, { action: 'form', op: 'step', sessionId: id, stepId: uuid(4) });
    expect(r.body.error).toBe('step_failed');
    expect(r.body.session.lastStep).toEqual({ stepId: uuid(4), status: 'failed', error: 'model_error_529' });
    expect(r.body.form.failedSteps).toEqual([{ stepId: uuid(4), pass: 2, kind: expect.any(String), at: expect.any(String) }]);
  });
  it('a stale stop: 409 plan_stale with the cut plan', async () => {
    accept(A);
    const id = await openTicker(A);
    await fillStep(A, id);
    await post(A, { action: 'plan', op: 'save', sessionId: id });
    const r = await post(A, { action: 'plan', op: 'stop', planId: id, rev: 5 });
    expect(r.status).toBe(409);
    expect(r.body).toMatchObject({ error: 'plan_stale', plan: { planId: id, rev: 1, status: 'following' } });
    expect(Object.keys(r.body.plan)).not.toContain('userId');
  });
});

describe('the open list leaves out a finished form (ruling R10)', () => {
  it('for an invited player and for the founder on the form\'s switch: a finished form is left out, three half-done ones shown, the stored form unchanged', async () => {
    // the finished form is the newest (the review's IPC-1): the list keeps the three newest, so a finished form left in
    // would push the oldest half-done one out, and this row fails for either player
    accept(A);
    for (const uid of [A, FOUNDER]) {
      const halves = [];
      for (let i = 0; i < 3; i += 1) {
        vi.setSystemTime(new Date(Date.parse(NOW) + (i + 1) * 60_000));
        newDay(uid);
        halves.push(await openTicker(uid, `req-half-${uid}-${i}`));
      }
      vi.setSystemTime(new Date(Date.parse(NOW) + 10 * 60_000));
      newDay(uid);
      const done = await openTicker(uid, `req-done-${uid}`);
      expect((await fillStep(uid, done)).body.next, uid).toBe('done');
      const stored = JSON.stringify(state.env.doc(`sharedResearchSessions/${done}`));
      vi.setSystemTime(new Date(NOW));
      const open = (await get(uid, { list: 'open' })).body.open.map((r) => r.sessionId);
      expect(open.sort(), uid).toEqual([...halves].sort());
      expect(JSON.stringify(state.env.doc(`sharedResearchSessions/${done}`))).toBe(stored);
    }
  });
  it('a form read as `none` ends incomplete with nothing left to do: it is left out too, for an invited player and the founder (R10 keys on `next`; the review\'s IPC-2)', async () => {
    accept(A);
    for (const uid of [A, FOUNDER]) {
      newDay(uid);
      const o = await post(uid, { action: 'form', op: 'open', requestId: `req-none-${uid}`, text: 'I think the whole market is too expensive.' });
      expect(o.status, JSON.stringify(o.body)).toBe(200);
      const id = o.body.session.sessionId;
      expect((await get(uid, { list: 'open' })).body.open.map((r) => r.sessionId), uid).toEqual([id]);
      state.turnQueue.push(READ_NONE());
      const read = await post(uid, { action: 'form', op: 'step', sessionId: id, stepId: uuid(200) });
      expect([read.status, read.body.form?.state, read.body.form?.next], JSON.stringify(read.body).slice(0, 300)).toEqual([200, 'incomplete', 'done']);
      expect((await get(uid, { list: 'open' })).body.open, uid).toEqual([]);
    }
  });
  it('a fourth half-done form: the list shows three (the form\'s screen must know it)', async () => {
    accept(A);
    for (let i = 0; i < 4; i += 1) {
      vi.setSystemTime(new Date(Date.parse(NOW) + i * 60_000));
      newDay(A);
      await openTicker(A, `req-q-${i}`);
    }
    expect((await get(A, { list: 'open' })).body.open).toHaveLength(3);
  });
});

describe('an invited player\'s open list holds forms only, and their GET is cut (the review\'s IPA-3 and IPA-6)', () => {
  /**
   * An older session and its research record, as a uid with a cockpit past may own: a builder session, or a ledger one
   * (the older research step, stored with no `shape`; the review's IPF-1).
   */
  const seedOlder = (uid, id, at, shape = 'builder') => {
    state.env.store.set(`researchWork/sr_${id}`, { researchWorkId: `sr_${id}`, userId: uid, origin: 'shared_research', state: 'open', host: { collection: 'sharedResearchSessions', id }, question: 'An older idea', findings: [], createdAt: at, telemetry: { lastTurnAt: null } });
    state.env.store.set(`sharedResearchSessions/${id}`, { sessionId: id, userId: uid, status: 'open', ...(shape ? { shape } : {}), researchWorkId: `sr_${id}`, exchanges: [], stepsUsed: 0, stepBudget: 10, createdAt: at, updatedAt: at });
  };
  it('an older session of theirs is left out of the list (it would open as a missing one); their form is listed; the founder\'s list is as before', async () => {
    accept(B);
    seedOlder(B, 'older-b-1', '2026-12-01T15:00:00.000Z');
    seedOlder(B, 'older-b-2', '2026-12-02T15:00:00.000Z');
    seedOlder(B, 'older-b-3', '2026-12-03T15:00:00.000Z', null);
    expect((await get(B, { list: 'open' })).body.open).toEqual([]);
    expect((await get(B, { sessionId: 'older-b-1' })).status).toBe(404);
    expect((await get(B, { sessionId: 'older-b-3' })).status).toBe(404);
    const id = await openTicker(B);
    expect((await get(B, { list: 'open' })).body.open.map((r) => r.sessionId)).toEqual([id]);
    seedOlder(FOUNDER, 'older-f-1', '2026-12-01T15:00:00.000Z');
    expect((await get(FOUNDER, { list: 'open' })).body.open.map((r) => r.sessionId)).toEqual(['older-f-1']);
  });
  it('three older sessions newer than their half-done form never push it off their list: the cut is made before the three are kept (the review\'s IPF-2)', async () => {
    accept(B);
    const id = await openTicker(B);
    seedOlder(B, 'older-b-4', '2026-12-18T16:00:00.000Z');
    seedOlder(B, 'older-b-5', '2026-12-18T16:01:00.000Z', null);
    seedOlder(B, 'older-b-6', '2026-12-18T16:02:00.000Z');
    expect((await get(B, { list: 'open' })).body.open.map((r) => r.sessionId)).toEqual([id]);
  });
  it('the GET of their form carries none of the session\'s or the record\'s own fields; the founder\'s carries them', async () => {
    accept(A);
    const id = await openTicker(A);
    const g = await get(A, { sessionId: id });
    expect(g.status).toBe(200);
    expect(Object.keys(g.body).sort()).toEqual(['companies', 'form', 'next', 'quota', 'record', 'session']);
    for (const part of [g.body.session, g.body.record]) {
      for (const k of ['researchWorkId', 'userId', 'entry', 'telemetry']) expect(Object.hasOwn(part, k), k).toBe(false);
    }
    const fid = await openTicker(FOUNDER);
    expect((await get(FOUNDER, { sessionId: fid })).body.session.researchWorkId).toMatch(/^sr_/);
  });
});

describe('what the cut keeps is the value it names (the review\'s IPC-4 and IPC-10)', () => {
  it('a form step\'s `changed.findings` is the number of findings that landed (the fixture\'s three), for an invited player and for the founder: never a figure re-expressed', async () => {
    accept(A);
    for (const uid of [A, FOUNDER]) {
      const id = await openTicker(uid, `req-changed-${uid}`);
      const r = await fillStep(uid, id);
      expect([r.status, r.body.changed], uid).toEqual([200, { findings: 3 }]);
    }
  });
  it('a ticker off the list: the invited player\'s answer is exactly the code and its line; the founder\'s also names the word and the reason', async () => {
    accept(A);
    const invited = await post(A, { action: 'form', op: 'open', requestId: 'req-off', text: 'TSM' });
    expect([invited.status, invited.body]).toEqual([400, { error: 'invalid_request', message: SR_SERVER_COPY.invalid_request }]);
    const founder = await post(FOUNDER, { action: 'form', op: 'open', requestId: 'req-off', text: 'TSM' });
    expect([founder.status, founder.body]).toEqual([400, { error: 'invalid_request', message: SR_SERVER_COPY.invalid_request, reason: 'not_on_list', word: 'TSM' }]);
  });
});

// Plans from a direction, session 1 (the rulings of 22 Dec 2026, 3.1 and 3.8; the screens' contract, section 2).
describe('the run, for an invited player', () => {
  const NEEDED = { error: 'notice_needed', message: SR_SERVER_COPY.notice_needed, notice: { version: NOTICE_VERSION, accepted: false } };
  it('the read of a run, the notice not accepted: 403 notice_needed; the one read is the notice\'s own', async () => {
    const [r0, w0] = [reads(), writes()];
    const r = await get(A, { runId: MISSING });
    expect([r.status, r.body]).toEqual([403, NEEDED]);
    expect(state.env.reads.slice(r0)).toEqual([['get', `playerNotices/${A}`]]);
    expect(state.env.writes.slice(w0)).toEqual([]);
  });
  it('accepted: start, advance and the read answer with the run, every field one the player\'s view names (the scan reads each answer); a second start is refused with the run', async () => {
    accept(A);
    const started = await post(A, { action: 'run', op: 'start', requestId: 'req-run', text: 'DE' });
    expect(started.status, JSON.stringify(started.body)).toBe(200);
    expect(Object.keys(started.body)).toEqual(['run']);
    const { runId } = started.body.run;
    expect(started.body.run).toMatchObject({ state: 'filling', finishesAlone: false, forms: [{ sessionId: runId, symbol: 'DE', state: 'running' }] });
    const second = await post(A, { action: 'run', op: 'start', requestId: 'req-run-2', text: 'CAT' });
    expect([second.status, second.body.error, second.body.run.runId]).toEqual([409, 'run_in_flight', runId]);
    expect(Object.keys(second.body).sort()).toEqual(['error', 'message', 'run']);
    searched();
    state.turnQueue.push(FILL());
    const advanced = await post(A, { action: 'run', op: 'advance', runId });
    expect(advanced.status, JSON.stringify(advanced.body)).toBe(200);
    expect(Object.keys(advanced.body)).toEqual(['run']);
    expect(advanced.body.run).toMatchObject({ state: 'done', finished: 1, message: null });
    const read = await get(A, { runId });
    expect([read.status, read.body]).toEqual([200, { run: advanced.body.run }]);
    // the run's form is the player's own form: it opens by the form's own read
    expect((await get(A, { sessionId: runId })).status).toBe(200);
  });
  it('B cannot see A\'s run: its read and its advance answer exactly as a missing run does, and so does a malformed id', async () => {
    accept(A);
    accept(B);
    const { runId } = (await post(A, { action: 'run', op: 'start', requestId: 'req-run', text: 'DE' })).body.run;
    const missing = await get(B, { runId: MISSING });
    expect(missing.status).toBe(404);
    expect(missing.body.error).toBe('run_not_found');
    expect(await get(B, { runId })).toEqual(missing);
    const missingAdvance = await post(B, { action: 'run', op: 'advance', runId: MISSING });
    expect(missingAdvance.status).toBe(404);
    expect(await post(B, { action: 'run', op: 'advance', runId })).toEqual(missingAdvance);
    expect(state.turns).toEqual([]);
    expect(await post(B, { action: 'run', op: 'advance', runId: MALFORMED })).toEqual(missingAdvance);
    expect(await get(B, { runId: MALFORMED })).toEqual(missing);
    // a player id in the body is never read: B naming A starts B's own run
    const own = await post(B, { action: 'run', op: 'start', requestId: 'req-run', text: 'DE', uid: A, userId: A });
    expect(own.status, JSON.stringify(own.body)).toBe(200);
    expect(own.body.run.runId).not.toBe(runId);
    expect(state.env.doc(`sharedResearchSessions/${own.body.run.runId}`).userId).toBe(B);
  });
  it('the founder\'s run answers are the same fields: nothing of the run is kept from an invited player, and nothing more is sent to the founder', async () => {
    accept(A);
    const invited = await post(A, { action: 'run', op: 'start', requestId: 'req-run', text: 'DE' });
    const founder = await post(FOUNDER, { action: 'run', op: 'start', requestId: 'req-run', text: 'DE' });
    expect(founder.status, JSON.stringify(founder.body)).toBe(200);
    const shapeOf = (v) => (Array.isArray(v) ? v.map(shapeOf) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).map((k) => [k, shapeOf(v[k])])) : typeof v);
    expect(shapeOf(invited.body)).toEqual(shapeOf(founder.body));
  });
});

// ── the Plans tab's one read, for an invited player (plans from a direction, session 2) ──
//
// The rulings of 22 Dec 2026, section 7: "every contract field present in an invited player's answer (a field missing
// from `PLAYER_ANSWER` must redden a test), 200 before the notice is accepted with no rows, 404 for a player who is not
// admitted". The screens' addition of 23 Dec 2026, point 4: "Before the note is accepted: `plansTab`, `pilot`, `notice`
// and `runs` only. No `counts`, `rows`, `run`, `offers` or `blocked`. After it: `counts` always holds `toChoose`,
// `following` and `max`, zero included."
describe('the Plans tab\'s read, for an invited player', () => {
  const tab = (uid) => get(uid, { list: 'plans' });
  const TAB_KEYS = ['plansTab', 'pilot', 'notice', 'runs', 'directionMax', 'offers', 'run', 'rows', 'counts', 'blocked'];
  const wordsOf = (accepted) => ({ version: NOTICE_VERSION, accepted, ready: true, title: NOTICE_TITLE, paragraphs: [...noticeParagraphsOf('removals@example.test')], button: NOTICE_BUTTON });
  const EMPTY = { runs: { usedToday: 0, perDay: FORM_PER_DAY }, directionMax: 500, offers: [], run: null, rows: [], counts: { toChoose: 0, following: 0, max: 5 }, blocked: null };
  const nightOf = (symbol) => state.env.store.set(`dailyRiskFacts/2026-12-17_${symbol}`, {
    session: '2026-12-17', symbol, facts: { swing: { ok: true, value: 0.0184 }, swingRank: { ok: true, value: 71.4, of: 498 }, liquidityTier: { ok: true, tier: 'deep' } },
  });
  /** One run of one company, finished: its form holds its stored row. */
  const finishedRun = async (uid, requestId = 'req-run') => {
    const started = await post(uid, { action: 'run', op: 'start', requestId, text: 'DE' });
    expect(started.status, JSON.stringify(started.body)).toBe(200);
    const { runId } = started.body.run;
    searched();
    state.turnQueue.push(FILL());
    const advanced = await post(uid, { action: 'run', op: 'advance', runId });
    expect(advanced.body.run, JSON.stringify(advanced.body)).toMatchObject({ state: 'done', finished: 1 });
    return runId;
  };

  it('a player who is not admitted gets the 404 a player on no list gets, before any read; so does an invited player the list no longer names', async () => {
    const [r0, w0] = [reads(), writes()];
    const stranger = await tab('u9');
    expect([stranger.status, stranger.body]).toEqual([404, { error: 'disabled' }]);
    process.env[INVITED_ENV] = B;
    const removed = await tab(A);
    expect([removed.status, removed.body]).toEqual([404, { error: 'disabled' }]);
    expect(state.env.reads.slice(r0)).toEqual([]);
    expect(state.env.writes.slice(w0)).toEqual([]);
  });

  it('before the note is accepted: 200 with `plansTab`, `pilot`, `notice` and `runs` only, whatever the store holds; the notice\'s record and the day\'s count are the only reads', async () => {
    // a finished plan, a followed plan and a run stand in the store under this player's id; then the note is not accepted
    accept(A);
    const first = await finishedRun(A, 'req-run-1');
    expect((await post(A, { action: 'plan', op: 'save', sessionId: first })).status).toBe(200);
    await finishedRun(A, 'req-run-2');
    state.env.store.delete(`playerNotices/${A}`);
    const [r0, w0, c0] = [reads(), writes(), state.masked.costs.length];
    const r = await tab(A);
    expect(state.masked.charged(state.masked.costs.slice(c0))).toBe(2);
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(Object.keys(r.body)).toEqual(['plansTab', 'pilot', 'notice', 'runs']);
    expect(r.body).toEqual({ plansTab: true, pilot: true, notice: wordsOf(false), runs: { usedToday: FORM_PER_DAY, perDay: FORM_PER_DAY } });
    expect(state.env.reads.slice(r0)).toEqual([['get', `playerNotices/${A}`], ['get', `sharedResearchQuota/${A}`]]);
    expect(state.env.writes.slice(w0)).toEqual([]);
    // a record of an older version is not this version's acceptance
    state.env.store.set(`playerNotices/${A}`, { userId: A, version: NOTICE_VERSION - 1, acceptedAt: NOW });
    expect(Object.keys((await tab(A)).body)).toEqual(['plansTab', 'pilot', 'notice', 'runs']);
  });

  it('the notice\'s contact still the placeholder: `ready` is false and no title, paragraph or button is sent, so the placeholder never reaches a screen', async () => {
    state.contact = "[the founder's contact]";
    const r = await tab(A);
    expect([r.status, r.body]).toEqual([200, { plansTab: true, pilot: true, notice: { version: NOTICE_VERSION, accepted: false, ready: false }, runs: { usedToday: 0, perDay: FORM_PER_DAY } }]);
    expect(JSON.stringify(r.body)).not.toContain('[');
  });

  // the screens' addition of 23 Dec, point 5: the failure lines of the tab's read and of the run's operations do not end
  // with "Try again". An invited player is admitted by the invitation, not by the form's own list: the line is theirs too.
  it('the per-player request limit, for an invited player: the tab\'s read and a run operation answer the run\'s own line; the older list keeps the older one', async () => {
    accept(A);
    const raw = async (method, payload) => {
      state.user = { uid: A };
      const r = { statusCode: null, body: null };
      r.status = (c) => { r.statusCode = c; return r; };
      r.json = (b) => { r.body = b; return r; };
      r.setHeader = () => r;
      await handler(method === 'POST' ? { method, headers: {}, query: {}, body: payload } : { method, headers: {}, query: payload, body: undefined }, r);
      return r;
    };
    const hammer = async (sendOne, n) => { let last = null; for (let i = 0; i < n; i += 1) last = await sendOne(); return last; };
    const LINE = 'Too many requests in the last minute. Wait a moment.';
    resetUidRateLimits();
    const tabHit = await hammer(() => raw('GET', { list: 'plans' }), 31);
    expect([tabHit.statusCode, tabHit.body]).toEqual([429, { error: 'rate_limited', message: LINE }]);
    const readHit = await raw('GET', { runId: '9a8b7c6d-5e4f-4a3b-8c2d-000000000001' });
    expect([readHit.statusCode, readHit.body.message]).toEqual([429, LINE]);
    const listHit = await raw('GET', { list: 'open' });
    expect([listHit.statusCode, listHit.body.message]).toEqual([429, SR_SERVER_COPY.rate_limited]);
    resetUidRateLimits();
    const runHit = await hammer(() => raw('POST', { action: 'run', op: 'advance', runId: '9a8b7c6d-5e4f-4a3b-8c2d-000000000001' }), 11);
    expect([runHit.statusCode, runHit.body]).toEqual([429, { error: 'rate_limited', message: LINE }]);
    expect(LINE.endsWith('try again.') || LINE.endsWith('Try again.')).toBe(false);
    expect(SR_SERVER_COPY.rate_limited).not.toBe(LINE);
    resetUidRateLimits();
  });

  it('accepting stays today\'s request; after it the tab answers whole: every field by name, the counts with their zeros, the notice with its words', async () => {
    const accepted = await post(A, { action: 'notice', op: 'accept', version: NOTICE_VERSION });
    expect([accepted.status, accepted.body]).toEqual([200, { notice: { version: NOTICE_VERSION, accepted: true } }]);
    const [w0, c0] = [writes(), state.masked.costs.length];
    const r = await tab(A);
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(Object.keys(r.body)).toEqual(TAB_KEYS);
    expect(r.body).toEqual({ plansTab: true, pilot: true, notice: wordsOf(true), ...EMPTY });
    expect(state.env.writes.slice(w0)).toEqual([]);
    // an invited player's empty board: the founder's eight documents and the notice's record
    expect(state.masked.charged(state.masked.costs.slice(c0))).toBe(9);
  });

  it('a full board reaches the player whole: its rows, its run and its counts are what the tab\'s own read made (a field the view did not name would be cut here)', async () => {
    accept(A);
    nightOf('DE');
    const first = await finishedRun(A, 'req-run-1');
    const saved = await post(A, { action: 'plan', op: 'save', sessionId: first });
    expect(saved.status, JSON.stringify(saved.body)).toBe(200);
    vi.setSystemTime(Date.parse(NOW) + 60_000);
    const second = await finishedRun(A, 'req-run-2');
    const r = await tab(A);
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    const raw = await readPlansTab(state.masked.db, { uid: A, nowMs: Date.now() });
    expect(Object.keys(r.body)).toEqual(TAB_KEYS);
    // a followed row's "last check" state is the route's own addition to the tab's read (the update panel's row rule,
    // beta task 3.3): it is held whole just below, and the rest of the answer is the tab's own read
    const body = { ...r.body, rows: r.body.rows.map((row) => ({ ...row, check: undefined })) };
    expect({ ...body, plansTab: undefined, pilot: undefined, notice: undefined }).toEqual({ ...raw, plansTab: undefined, pilot: undefined, notice: undefined });
    expect(r.body.rows.map((x) => x.check)).toEqual([undefined, { code: 'not_checked', day: null, words: null, next: null, on: false }]);
    // and the read is not an empty one: a row to choose and a followed row, each with every part filled
    expect(r.body.rows.map((x) => [x.kind, x.symbol, x.sessionId ?? x.planId])).toEqual([['choose', 'DE', second], ['followed', 'DE', first]]);
    expect(r.body.counts).toEqual({ toChoose: 1, following: 1, max: 5 });
    expect(r.body.run).toMatchObject({ runId: second, state: 'done', finished: 1 });
    for (const row of r.body.rows) {
      expect(row).toMatchObject({ lead: 'research', name: 'Deere & Company', direction: null, archetype: null, isNew: true, risk: { word: 'Jumpy', usualMove: 'Usually moves 1.8 percent in a day' } });
      expect(['thin', 'supported', 'well']).toContain(row.evidence.level);
      for (const k of ['idea', 'answerBy']) expect(typeof row[k], k).toBe('string');
      for (const [part, keys] of [['evidence', ['level', 'words', 'counts']], ['span', ['group', 'words', 'why']], ['risk', ['word', 'usualMove']], ['test', ['line', 'percent']]]) expect(Object.keys(row[part]), part).toEqual(keys);
      // how long to follow the plan, with the page's own sentence, and the next check in words: all three reach an invited player
      expect([row.span.words, row.span.why, row.checkLine]).toEqual([expect.stringMatching(/^Follow until its next report, or [A-Z][a-z]{2} \d{1,2} at the latest\.$/), 'Companies usually report every three months.', expect.stringMatching(/^Next check [A-Z][a-z]{2} [A-Z][a-z]{2} \d{1,2}$/)]);
    }
    expect(r.body.rows[0]).toMatchObject({ leaves: 'Dec 25', ended: null });
    expect(r.body.rows[1]).toMatchObject({ rev: saved.body.plan.rev, leaves: null, ended: null, health: { state: 'not_checked', words: 'Not checked yet' }, lastLine: { day: 'Dec 18' } });
    expect(r.body.runs).toEqual({ usedToday: FORM_PER_DAY, perDay: FORM_PER_DAY });
    expect(r.body.blocked).toEqual({ code: 'daily_limit', message: "You have used today's two directions. You can start another tomorrow. Your plans are kept." });
    // the stored row's own facts are in the store and not in the answer
    const stored = state.env.doc(`sharedResearchSessions/${second}`).planRow;
    expect(stored).toMatchObject({ liquidityTier: 'deep', risk: { night: '2026-12-17', rank: 71.4 } });
    for (const planted of ['liquidityTier', 'deep', '2026-12-17', '71.4', '0.0184', 'evidence-level']) expect(JSON.stringify(r.body), planted).not.toContain(planted);
  });

  it('B\'s tab holds nothing of A\'s: no row, no run, no count, none of A\'s day', async () => {
    accept(A);
    accept(B);
    const first = await finishedRun(A, 'req-run-1');
    await post(A, { action: 'plan', op: 'save', sessionId: first });
    const r = await tab(B);
    expect([r.status, r.body]).toEqual([200, { plansTab: true, pilot: true, notice: wordsOf(true), ...EMPTY }]);
  });

  it('the founder gets no notice and `pilot` false; no notice record is read for the founder', async () => {
    const r0 = reads();
    const r = await tab(FOUNDER);
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(Object.keys(r.body)).toEqual(TAB_KEYS.filter((k) => k !== 'notice'));
    expect(r.body).toEqual({ plansTab: true, pilot: false, ...EMPTY });
    expect(state.env.reads.slice(r0).filter(([, path]) => String(path).startsWith('playerNotices'))).toEqual([]);
  });

  it('research switched off: the invited player\'s tab says so in `blocked`, a code and a line', async () => {
    accept(A);
    state.env.store.set('playerSpendConfig/switch', { paidCalls: 'stopped' });
    const r = await tab(A);
    expect(r.body.blocked).toEqual({ code: 'research_paused', message: 'Research is paused right now. You can start a direction later.' });
  });

  it.each([
    ['the plans cannot be read', 'ideaPlans', true],
    ['the notice cannot be read', 'playerNotices', false],
  ])('a failure of the tab\'s read (%s): 500 with the plain line, never one that ends with "Try again"', async (_n, broken, accepted) => {
    if (accepted) accept(A);
    const real = state.db;
    state.db = { ...real, collection: (name) => { if (name === broken) throw new Error('test: the store is down'); return real.collection(name); } };
    const r = await tab(A);
    expect([r.status, r.body]).toEqual([500, { error: 'server_error', message: 'Something went wrong with the research.' }]);
    // the older form's own read, failing the same way, keeps its line
    const older = await get(A, { list: 'open' });
    if (broken === 'playerNotices') expect([older.status, older.body.message]).toEqual([500, SR_SERVER_COPY.server_error]);
    state.db = real;
  });
});

// The fresh review of the follow-up (FU-3). The planted token counts are now thirteen digits long, and the spend ledger
// cannot price counts that large: it charges such a call its attempt's maximum, as usage it could not read
// (playerSpend/ledger.js attemptChargeOf). So every call the rows above settle is settled that way, where on `main` each
// was priced from its counts. This row keeps the priced settlement in this file: the same step with the counts `main`
// planted. They are not planted here, so no id can make the scan fail on them by chance; the row looks for them as
// values instead (a whole number, or a string that is exactly the number), which an id can never be.
describe('the long planted token counts and the ledger (the review of the follow-up, FU-3)', () => {
  const COUNTS_ON_MAIN = { input: 81_233, output: 9_177 };
  const docs = () => [...state.env.store.keys()].map((path) => [path, state.env.doc(path)]);
  const settledOf = (uid) => docs().filter(([path, d]) => path.startsWith(`playerSpend/${uid}/ops/`) && d.state === 'settled').map(([, d]) => d);
  const leavesOf = (v, out = []) => {
    if (Array.isArray(v)) for (const x of v) leavesOf(x, out);
    else if (v && typeof v === 'object') for (const x of Object.values(v)) leavesOf(x, out);
    else out.push(v);
    return out;
  };
  /** One invited player opens a form, takes its step, saves the plan and reads the tab: every answer, and the calls settled. */
  const walk = async (uid, usage) => {
    accept(uid);
    const id = await openTicker(uid);
    searched();
    state.turnQueue.push({ ...FILL(), ...(usage ? { usage } : {}) });
    const answers = [
      await post(uid, { action: 'form', op: 'step', sessionId: id, stepId: uuid(1) }),
      await post(uid, { action: 'plan', op: 'save', sessionId: id }),
      await get(uid, { list: 'plans' }),
    ];
    expect(answers.map((r) => r.status), JSON.stringify(answers.map((r) => r.body?.error ?? null))).toEqual([200, 200, 200]);
    return { id, answers, settled: settledOf(uid) };
  };

  it('a step with the planted counts is settled as a call the ledger could not price; the same step with the counts `main` planted is priced, its counts are in the store, and no answer to the invited player holds them', async () => {
    const before = state.scanned.length;
    const planted = await walk(A, null);
    const priced = await walk(B, COUNTS_ON_MAIN);
    // every answer of both players went through the scan (send() scans each answer to an invited player)
    expect(state.scanned.length - before).toBe(4 + 4);
    // the planted counts: one model call, not priced. The counts of `main`: the same call, priced
    expect(planted.settled.map((o) => [o.purpose, o.attemptsMade, o.unknownParts])).toEqual([['form_fill', 1, 1]]);
    expect(priced.settled.map((o) => [o.purpose, o.attemptsMade, o.unknownParts])).toEqual([['form_fill', 1, 0]]);
    expect(priced.settled[0].modelChargeUsd).not.toBe(planted.settled[0].modelChargeUsd);
    // the priced call's counts are in the store, so there is something the cut must keep back
    const held = docs().filter(([path]) => path.includes(priced.id) || path.startsWith(`playerSpend/${B}`) || path.startsWith('ideaEvents/')).map(([, d]) => leavesOf(d));
    for (const n of Object.values(COUNTS_ON_MAIN)) expect(held.some((leaves) => leaves.includes(n)), String(n)).toBe(true);
    // and no answer holds them, as a number or as a string that is the number
    for (const r of priced.answers) {
      const leaves = leavesOf(r.body);
      for (const n of Object.values(COUNTS_ON_MAIN)) expect(leaves.filter((x) => x === n || x === String(n)), String(n)).toEqual([]);
    }
    // the two players are answered with the same fields: what the ledger charged changes nothing an invited player reads
    expect(priced.answers.map((r) => keysOf(r.body).sort())).toEqual(planted.answers.map((r) => keysOf(r.body).sort()));
  });
});

describe('the planted figures cannot turn up by chance (the founder\'s ruling of 23 Dec 2026, question 9)', () => {
  it('each planted whole number has thirteen digits, one more than the longest run of digits a random id can hold, and none can be a time in milliseconds', () => {
    for (const n of [TOKENS_IN, TOKENS_OUT, ELAPSED, SEARCH_ELAPSED]) {
      expect(Number.isSafeInteger(n), String(n)).toBe(true);
      expect(String(n), String(n)).toMatch(/^[2-9]\d{12}$/);
      expect(PLANTED_TEXT, String(n)).toContain(String(n));
    }
    // the six with a point in them cannot sit inside an id either: an id holds no point
    for (const text of PLANTED_TEXT.filter((x) => !/^\d+$/.test(x))) expect(text).toMatch(/^0\.\d{6,7}$/);
    expect(PLANTED_TEXT.length).toBe(10);
  });

  it('the costs the scan looks for are the planted ones as the form stores them: a step\'s, a read\'s, and the two together, each to the millionth', () => {
    const millionth = (n) => String(Math.round(n * 1e6) / 1e6);
    expect([STEP_COST, READ_COST, FORM_COST, SEARCH_ONLY_COST]).toEqual([millionth(COST + SEARCH_COST), millionth(COST), millionth(Number(millionth(COST)) + Number(millionth(COST + SEARCH_COST))), millionth(SEARCH_COST)]);
    for (const text of [STEP_COST, READ_COST, FORM_COST, SEARCH_ONLY_COST]) expect(PLANTED_TEXT).toContain(text);
  });
});

// Plans from a direction, session 3 (the follow-up's note, taken as a test-only change). The rows above look for figures
// that no answer holds, cut or not. This row plants the figures an UNCUT answer does hold, shows that the founder's
// answer (which is not cut) and the store hold each one where the form keeps it, and that no answer to the invited
// player holds any of them. The times are made real: the model's fake moves the clock, and the route measures a step by
// its own clock.
describe('what an uncut answer holds, and the cut keeps back (session 3)', () => {
  const READ_MS = 4_219;
  const STEP_MS = 21_713;
  const leavesOf = (v, out = []) => {
    if (Array.isArray(v)) for (const x of v) leavesOf(x, out);
    else if (v && typeof v === 'object') for (const x of Object.values(v)) leavesOf(x, out);
    else out.push(v);
    return out;
  };
  /** A sentence form for `uid`: opened, read (the read takes READ_MS), then its find (which takes STEP_MS). Every answer. */
  const walk = async (uid, n) => {
    const opened = await post(uid, { action: 'form', op: 'open', requestId: `req-cut-${n}`, text: 'Data centers are running short of power.' });
    expect(opened.status, JSON.stringify(opened.body)).toBe(200);
    const id = opened.body.session.sessionId;
    state.turnQueue.push(() => { vi.setSystemTime(Date.now() + READ_MS); return READ_IDEA(); });
    const read = await post(uid, { action: 'form', op: 'step', sessionId: id, stepId: uuid(200 + n) });
    searched();
    state.turnQueue.push(() => { vi.setSystemTime(Date.now() + STEP_MS); return FIND(); });
    const found = await post(uid, { action: 'form', op: 'step', sessionId: id, stepId: uuid(210 + n) });
    expect([read.status, found.status], JSON.stringify([read.body?.error, found.body?.error])).toEqual([200, 200]);
    return { id, answers: [opened, read, found] };
  };
  /** The five figures, where a form keeps them. */
  const figuresOf = (form) => [form.route.costUsd, form.route.elapsedMs, form.steps[0].costUsd, form.steps[0].elapsedMs, form.costUsd];
  const FIGURES = [Number(READ_COST), READ_MS, Number(STEP_COST), STEP_MS, Number(FORM_COST)];
  // where an uncut answer holds a step's time and its cost: wherever a form is answered whole; the two lists hold neither
  const UNCUT_HOLDS = [['step', true, true], ['again', true, true], ['saved', true, true], ['plan', true, true], ['list', false, false], ['tab', false, false]];

  it('a read and a step, each with its cost and its time: the founder\'s uncut answer and the store hold all five where the form keeps them; no answer to the invited player holds one, as text or as a value', async () => {
    accept(A);
    const before = state.scanned.length;
    const founder = await walk(FOUNDER, 1);
    const invited = await walk(A, 2);
    // the founder is not an invited player: their answers are not cut, and not scanned
    expect(state.scanned.length - before).toBe(3);
    // what could leak: the uncut answer holds each figure, and so does the invited player's own form in the store
    expect(figuresOf(founder.answers[2].body.form)).toEqual(FIGURES);
    expect(figuresOf(state.env.doc(`sharedResearchSessions/${invited.id}`).form)).toEqual(FIGURES);
    // what does not: every answer to the invited player
    for (const r of invited.answers) {
      const text = JSON.stringify(r.body);
      const leaves = leavesOf(r.body);
      for (const cost of [READ_COST, STEP_COST, FORM_COST]) expect(text, `a cost ${cost}`).not.toContain(cost);
      for (const n of FIGURES) expect(leaves.filter((x) => x === n || x === String(n)), `a figure ${n}`).toEqual([]);
    }
    // the keys that carry them are in the founder's answer and in none of the invited player's
    const figureKeys = (r) => [...new Set(keysOf(r.body).filter((k) => /cost|elapsed/i.test(k)))].sort();
    expect(figureKeys(founder.answers[2])).toEqual(['costUsd', 'elapsedMs']);
    expect(invited.answers.map(figureKeys)).toEqual([[], [], []]);
    // and the invited player's form still says where it stands
    expect(invited.answers[2].body.next).toBe('choose');
  });

  // Review JD-3: the row above looks at three answers (open, read, find). A form is answered in more places: read again
  // (GET ?sessionId=), followed as a plan, the plan read and listed, and the Plans tab. This row finishes a company's
  // form in one step with a real cost and a real time, follows it, and looks at each of those answers.
  const ANSWERS = ['step', 'again', 'saved', 'plan', 'list', 'tab'];
  const finish = async (uid, n) => {
    const id = await openTicker(uid, `req-fin-${n}`);
    searched();
    state.turnQueue.push(() => { vi.setSystemTime(Date.now() + STEP_MS); return FILL(); });
    const step = await post(uid, { action: 'form', op: 'step', sessionId: id, stepId: uuid(220 + n) });
    const again = await get(uid, { sessionId: id });
    const saved = await post(uid, { action: 'plan', op: 'save', sessionId: id });
    const plan = await post(uid, { action: 'plan', op: 'read', planId: saved.body?.plan?.planId });
    const list = await post(uid, { action: 'plan', op: 'list' });
    const tab = await get(uid, { list: 'plans' });
    const out = { id, step, again, saved, plan, list, tab };
    expect(ANSWERS.map((k) => out[k].status), JSON.stringify(ANSWERS.map((k) => out[k].body?.error ?? null))).toEqual(ANSWERS.map(() => 200));
    return out;
  };
  const holds = (r, n) => leavesOf(r.body).some((x) => x === n || x === String(n));

  it('a finished form, followed as a plan: the step\'s cost and its time are in the founder\'s uncut answers wherever a form is answered whole, and in no answer to the invited player (the step, the form read again, the plan saved, read and listed, the tab)', async () => {
    accept(A);
    const founder = await finish(FOUNDER, 1);
    const invited = await finish(A, 2);
    // what could leak: where an uncut answer holds the step's time, and its cost. [answer, the time, the cost]
    expect(ANSWERS.map((k) => [k, holds(founder[k], STEP_MS), holds(founder[k], Number(STEP_COST))])).toEqual(UNCUT_HOLDS);
    // and the invited player's own form in the store holds both
    expect(state.env.doc(`sharedResearchSessions/${invited.id}`).form.steps[0]).toMatchObject({ costUsd: Number(STEP_COST), elapsedMs: STEP_MS });
    // what does not: every one of those answers to the invited player, as a value or as text that is the value
    for (const k of ANSWERS) {
      expect([k, holds(invited[k], STEP_MS), holds(invited[k], Number(STEP_COST))]).toEqual([k, false, false]);
      expect(JSON.stringify(invited[k].body), k).not.toContain(STEP_COST);
      expect([...new Set(keysOf(invited[k].body).filter((key) => /cost|elapsed/i.test(key)))], k).toEqual([]);
    }
  });

  // Review JD-5: the search's cost DOES reach an uncut answer in one case, rounded: a paid search whose model call then
  // fails with no cost of its own leaves the search's cost alone as the form's running total.
  it('a paid search whose model call fails at no cost: the founder\'s uncut answer holds the search\'s cost alone, to the millionth; no answer to the invited player holds it', async () => {
    accept(A);
    const failing = async (uid, n) => {
      const id = await openTicker(uid, `req-fail-${n}`);
      searched();
      state.turnQueue.push({ ok: false, reason: 'model_error_529', usage: null, model: MODEL, attempts: 2, elapsedMs: ELAPSED, costUsd: 0, stopReason: null });
      const step = await post(uid, { action: 'form', op: 'step', sessionId: id, stepId: uuid(230 + n) });
      const again = await get(uid, { sessionId: id });
      return { id, step, again };
    };
    const founder = await failing(FOUNDER, 1);
    const invited = await failing(A, 2);
    expect([founder.again.status, invited.again.status]).toEqual([200, 200]);
    expect(founder.again.body.form.costUsd).toBe(Number(SEARCH_ONLY_COST));
    expect(state.env.doc(`sharedResearchSessions/${invited.id}`).form.costUsd).toBe(Number(SEARCH_ONLY_COST));
    for (const r of [invited.step, invited.again]) {
      expect(JSON.stringify(r.body)).not.toContain(SEARCH_ONLY_COST);
      expect(holds(r, Number(SEARCH_ONLY_COST))).toBe(false);
    }
  });
});

describe('the deep scan saw every status and code (the last row of this file)', () => {
  it('statuses 200, 400, 403, 404, 409, 429 and 503, and every refusal named in the go', () => {
    const statuses = new Set(state.scanned.map(([s]) => s));
    for (const s of [200, 400, 403, 404, 409, 429, 503]) expect(statuses.has(s), `status ${s}`).toBe(true);
    const codes = new Set(state.scanned.map(([, c]) => c));
    for (const c of ['invalid_request', 'notice_needed', 'session_not_found', 'plan_not_found', 'plan_stale', 'step_failed', 'month_limit', 'research_paused', 'step_in_flight', 'form_step_too_large', 'step_limit', 'budget_paused', 'budget_spent']) {
      expect(codes.has(c), c).toBe(true);
    }
    expect(state.scanned.length).toBeGreaterThan(100);
  });
});
