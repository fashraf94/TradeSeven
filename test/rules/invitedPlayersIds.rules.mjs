// test/rules/invitedPlayersIds.rules.mjs
//
// Beta task 2.4 (ruling R3 of 17 Dec 2026): ON INVITED PLAYERS' PATHS A MALFORMED AND A RESERVED ID ANSWER EXACTLY AS A
// MISSING ONE, PROVEN ON THE EMULATOR. Not a security-rules test: the route runs through the Admin SDK against the real
// Firestore emulator, so it rides the emulator runner, `npm run test:rules` (firebase emulators:exec sets
// FIRESTORE_EMULATOR_HOST), outside the default suite (the researchRecordExtension.rules.mjs precedent). The model, the
// search and the market reads are seams; the stores, the ledger and the transactions are the real code on the real SDK.
//
//   - player A opens a form, finishes it and follows its plan, and leaves a second form half done;
//   - player B, for every path that takes a session or a plan id, gets exactly what a missing id gets for A's ids, a
//     malformed id, a reserved id (`__x__`, which the server SDK refuses to read) and an id with a slash (the request
//     id's row, a stranger's treated as a new request, is in the route test);
//   - the notice's acceptance is one transaction, read before it is written, on the real SDK;
//   - the founder's own path is RECORDED, not changed (F3 of the Phase 0 report): what a reserved id answers there.
//
// Each row works on this run's ids; afterAll deletes every document they wrote.

import { beforeAll, afterAll, describe, it, expect, vi } from 'vitest';

const state = vi.hoisted(() => ({ db: null, user: null, turnQueue: [], founder: '' }));
vi.mock('../../src/config/sharedResearchFlags.js', () => ({
  SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']),
  SHARED_RESEARCH_MODE: 'allowlist',
  SHARED_RESEARCH_BUILDER_MODES: Object.freeze(['off', 'on']),
  SHARED_RESEARCH_BUILDER_MODE: 'on',
  SHARED_RESEARCH_QUESTIONS_MODES: Object.freeze(['off', 'on']),
  SHARED_RESEARCH_QUESTIONS_MODE: 'on',
  SHARED_RESEARCH_UNIVERSE_MODES: Object.freeze(['off', 'founder', 'on']),
  SHARED_RESEARCH_UNIVERSE_MODE: 'off',
  SHARED_RESEARCH_FORM_MODES: Object.freeze(['off', 'allowlist']),
  SHARED_RESEARCH_FORM_MODE: 'allowlist',
}));
vi.mock('../../api/_utils/callRecords/mode.js', () => ({ isCockpitOwnerAllowlisted: (uid) => uid === state.founder }));
vi.mock('../../api/_utils/hypothesisRecords/gate.js', () => ({ hypothesisRecordsOnFor: (uid) => uid === state.founder }));
vi.mock('../../api/_utils/firebaseAdmin.js', () => ({ getFirebaseAdmin: () => state.db }));
vi.mock('../../api/_utils/security.js', () => ({ applySecurityMiddleware: () => false }));
vi.mock('../../api/_utils/authMiddleware.js', () => ({ requireAuth: async () => state.user }));
vi.mock('../../api/_utils/shadowLogger.js', () => ({ logConversation: async () => true }));
vi.mock('@vercel/functions', () => ({ waitUntil: (p) => p }));
vi.mock('../../api/_utils/invitedPlayers/noticeContact.js', () => ({
  NOTICE_CONTACT_PLACEHOLDER: "[the founder's contact]",
  NOTICE_CONTACT: 'removals@example.test',
}));
vi.mock('../../api/_utils/sharedResearch/modelTurn.js', async (importOriginal) => ({
  ...(await importOriginal()),
  runTurn: async () => { const next = state.turnQueue.shift(); if (!next) throw new Error('test: no model answer queued'); return next; },
}));
vi.mock('../../api/_utils/sharedResearch/retrieval.js', async (importOriginal) => ({
  ...(await importOriginal()),
  retrieve: async () => ({
    items: [1, 2, 3].map((index) => ({ index, url: `https://news${index}.example.com/s-${index}`, title: `Story ${index}`, host: `news${index}.example.com`, publishedDate: '2026-12-01T00:00:00.000Z', highlights: [`Highlight ${index}`] })),
    costDollars: 0.001, elapsedMs: 5, readAt: new Date().toISOString(),
  }),
}));
vi.mock('../../api/_utils/sharedResearch/formMarket.js', () => ({
  readLastClose: async () => ({ ok: true, close: 400, date: '2026-12-09' }),
  readEarningsDates: async () => ({ ok: true, dates: {} }),
}));

const { initializeApp, deleteApp } = await import('firebase-admin/app');
const { getFirestore } = await import('firebase-admin/firestore');
const { default: handler } = await import('../../api/forge/shared-research.js');
const { resetUidRateLimits } = await import('../../api/_utils/sharedResearch/gate.js');
const { NOTICE_VERSION } = await import('../../api/_utils/invitedPlayers/notice.js');

const RUN = Date.now().toString(36);
const FOUNDER = `ipi-founder-${RUN}`;
const A = `ipi-a-${RUN}`;
const B = `ipi-b-${RUN}`;
const UIDS = [FOUNDER, A, B];
const ENV = 'INVITED_PLAYER_UIDS';
const MISSING = '11111111-2222-4333-8444-555555555555';
const uuid = (n) => `9a8b7c6d-5e4f-4a3b-8c2d-${String(n).padStart(12, '0')}`;
const FILL = {
  ok: true, usage: { input: 10, output: 10 }, model: 'test-model', attempts: 1, elapsedMs: 5, costUsd: 0.001, stopReason: 'end_turn',
  output: {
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
  },
};

let app;
let createdRanking = false;
const BEFORE_ENV = process.env[ENV];

async function send(uid, method, payload) {
  resetUidRateLimits();
  state.user = { uid };
  const r = { statusCode: null, body: null };
  r.status = (c) => { r.statusCode = c; return r; };
  r.json = (b) => { r.body = b; return r; };
  r.setHeader = () => r;
  const quiet = ['warn', 'error'].map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
  try {
    await handler(method === 'post' ? { method: 'POST', headers: {}, query: {}, body: payload } : { method: 'GET', headers: {}, query: payload, body: undefined }, r);
  } finally { for (const s of quiet) s.mockRestore(); }
  return { status: r.statusCode, body: r.body };
}
const post = (uid, body) => send(uid, 'post', body);

beforeAll(async () => {
  const host = process.env.FIRESTORE_EMULATOR_HOST || '';
  // only ever the local emulator
  if (!/^(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(host)) throw new Error(`invitedPlayersIds needs the local Firestore emulator (FIRESTORE_EMULATOR_HOST=${host || 'unset'}); run npm run test:rules`);
  app = initializeApp({ projectId: 'demo-tradeseven-rules' }, `invited-players-ids-${RUN}`);
  state.db = getFirestore(app);
  state.founder = FOUNDER;
  process.env[ENV] = `${A},${B}`;
  const db = state.db;
  for (const [n, uid] of UIDS.entries()) {
    await db.doc(`agents/ipi-agent-${n}-${RUN}`).set({ ownerId: uid, name: `Agent ${n}`, archetype: 'contrarian', loadouts: { baggerbomb: { archetype: 'momentum_chaser', book: null } } });
  }
  if (!(await db.doc('peerRankings/DE').get()).exists) {
    createdRanking = true;
    await db.doc('peerRankings/DE').set({ ticker: 'DE', name: 'Deere & Company', sector: 'Industrials' });
  }
  for (const uid of [A, B]) await db.doc(`playerNotices/${uid}`).set({ userId: uid, version: NOTICE_VERSION, acceptedAt: '2026-12-18T15:00:00.000Z' });
});

afterAll(async () => {
  if (BEFORE_ENV === undefined) delete process.env[ENV]; else process.env[ENV] = BEFORE_ENV;
  if (!state.db) return;
  const db = state.db;
  // every document this run wrote: its players' own (by id or by userId/ownerId) and the run's agents
  const mine = (doc) => { const d = doc.data() || {}; return UIDS.includes(doc.id) || doc.id.includes(RUN) || UIDS.includes(d.userId) || UIDS.includes(d.ownerId) || UIDS.includes(d.uid); };
  for (const col of await db.listCollections()) {
    for (const doc of (await col.get()).docs) if (mine(doc)) await db.recursiveDelete(doc.ref);
  }
  if (createdRanking) await db.doc('peerRankings/DE').delete();
  if (app) await deleteApp(app);
});

describe('player A\'s research and plan, on the real SDK', () => {
  const ids = {};
  it('A opens a form, finishes it, follows its plan, and leaves another half done', async () => {
    const opened = await post(A, { action: 'form', op: 'open', requestId: `req-${RUN}-1`, text: 'DE' });
    expect(opened.status, JSON.stringify(opened.body)).toBe(200);
    ids.done = opened.body.session.sessionId;
    state.turnQueue.push(FILL);
    const step = await post(A, { action: 'form', op: 'step', sessionId: ids.done, stepId: uuid(1) });
    expect(step.status, JSON.stringify(step.body)).toBe(200);
    expect(step.body.form.next).toBe('done');
    const saved = await post(A, { action: 'plan', op: 'save', sessionId: ids.done });
    expect(saved.status, JSON.stringify(saved.body)).toBe(200);
    const half = await post(A, { action: 'form', op: 'open', requestId: `req-${RUN}-2`, text: 'DE' });
    expect(half.status).toBe(200);
    ids.half = half.body.session.sessionId;
    expect((await state.db.doc(`ideaPlans/${ids.done}`).get()).data()).toMatchObject({ userId: A, status: 'following' });
  });

  const PATHS = [
    ['GET ?sessionId=', (id) => ['get', { sessionId: id }]],
    ['form step', (id) => ['post', { action: 'form', op: 'step', sessionId: id, stepId: uuid(7) }]],
    ['plan save', (id) => ['post', { action: 'plan', op: 'save', sessionId: id }]],
    ['plan read', (id) => ['post', { action: 'plan', op: 'read', planId: id }]],
    ['plan stop', (id) => ['post', { action: 'plan', op: 'stop', planId: id, rev: 1 }]],
  ];
  it.each(PATHS)('B on %s: A\'s ids, a malformed, a reserved and a slashed id each answer exactly as a missing id (404)', async (_, build) => {
    const answerFor = async (id) => { const [method, payload] = build(id); return JSON.stringify(await send(B, method, payload)); };
    const missing = await answerFor(MISSING);
    expect(JSON.parse(missing).status).toBe(404);
    for (const id of [ids.done, ids.half, 'not an id!', '__x__', '__session__', 'a/b', '.', '..']) expect(await answerFor(id), id).toBe(missing);
    expect((await state.db.doc(`ideaPlans/${ids.done}`).get()).data()).toMatchObject({ status: 'following', rev: 1 });
  });

  it('A\'s own ids still answer A', async () => {
    expect((await send(A, 'get', { sessionId: ids.half })).status).toBe(200);
    expect((await post(A, { action: 'plan', op: 'read', planId: ids.done })).body.plan).toMatchObject({ planId: ids.done, status: 'following' });
  });
});

describe('the notice\'s acceptance on the real SDK (one transaction, read before it is written)', () => {
  it('a new player accepts: the record is the signed-in player\'s; accepted again, a replay that keeps the first time', async () => {
    const C = `ipi-c-${RUN}`;
    process.env[ENV] = `${A},${B},${C}`;
    UIDS.push(C);
    expect((await post(C, { action: 'plan', op: 'list' })).body.error).toBe('notice_needed');
    const first = await post(C, { action: 'notice', op: 'accept', version: NOTICE_VERSION, uid: A });
    expect(first).toEqual({ status: 200, body: { notice: { version: NOTICE_VERSION, accepted: true } } });
    const stored = (await state.db.doc(`playerNotices/${C}`).get()).data();
    expect(stored).toEqual({ userId: C, version: NOTICE_VERSION, acceptedAt: expect.any(String) });
    const again = await post(C, { action: 'notice', op: 'accept', version: NOTICE_VERSION });
    expect(again.body).toEqual({ notice: { version: NOTICE_VERSION, accepted: true }, replay: true });
    expect((await state.db.doc(`playerNotices/${C}`).get()).data()).toEqual(stored);
    expect((await post(C, { action: 'plan', op: 'list' })).status).toBe(200);
  });
});

describe('the founder\'s path, recorded (F3 of the Phase 0 report; reported, not fixed)', () => {
  // the SDK retries the refused read before it gives up (about 15 s seen), so this row has its own timeout
  it('a reserved id on the founder\'s own GET and plan read: what the real SDK answers', { timeout: 90_000 }, async () => {
    const get = await send(FOUNDER, 'get', { sessionId: '__x__' });
    const read = await post(FOUNDER, { action: 'plan', op: 'read', planId: '__x__' });
    const missing = await send(FOUNDER, 'get', { sessionId: MISSING });
    console.log(`F3 on the emulator: founder GET __x__ -> ${get.status} ${get.body?.error}; plan read __x__ -> ${read.status} ${read.body?.error}; GET missing -> ${missing.status} ${missing.body?.error}`);
    expect(missing.status).toBe(404);
    expect([get.status, read.status].every((s) => [404, 500].includes(s))).toBe(true);
  });
});
