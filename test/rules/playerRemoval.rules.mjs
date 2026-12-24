// test/rules/playerRemoval.rules.mjs
//
// The by-hand removal of one invited player's data (ruling R7 of 17 Dec 2026; its build prompt of 18 Dec 2026),
// PROVEN ON THE FIRESTORE EMULATOR through the Admin SDK. Not a security-rules test: it rides the emulator runner,
// `npm run test:rules` (firebase emulators:exec sets FIRESTORE_EMULATOR_HOST), outside the default suite (the
// invitedPlayersIds.rules.mjs precedent). The players' data is written by the app's own code: the research route plays
// each player's pilot (the notice, two forms, a step, a plan followed), and the ledger's own writer counts a refusal.
// Then each player asks for a check on their plan, and the nightly job of "what wakes research" (beta task 3.1) decides
// that night: a wake and a request record of each player's, by the job's own store. The next morning the check on a
// followed plan (beta task 3.2) answers each woken plan: a check's whole record and a player's update, by its own store.
// The model, the search, the market reads and the shadow log's upload are seams; the stores, the ledger and the
// transactions are the real code on the real SDK. The removal is the founder's command itself (runCli), handed the
// emulator's database and a storage double built from the shadow lines the route really logged.
//
// The oracle is NOT the removal's list: it walks every collection and subcollection of the emulator and finds every
// document whose path or any value holds the player's id. So "every store holds zero of A's" is proven against what the
// app wrote, not against what the removal thinks it wrote; the only documents of A's left are the game's (the agent the
// route needs), which this removal never touches. Its limits (review I-1): it finds the player by the id alone (a value
// that holds it, or a path); it reads Firestore, not the shadow log (that is the storage double's, checked by name); and
// it sees what this journey writes. The pilot's other writers (a stopped plan, a released or settled charge) write the
// same stores, by the same owner field; the build record's inventory lists them.
//
//   - A and B (and C) each play the pilot; every store on the list holds each one's documents;
//   - the plan reads and writes nothing: the whole emulator is the same after it, update times included;
//   - A is removed, the shadow log searched (the default): the oracle finds nothing of A's but the agent; B's documents
//     are the same byte for byte, update times included; the run closes the removal on its machine, and the same
//     command again there finds 0 and names the close, never "left: 0" (the build prompt's line 44: "says found 0";
//     refuter K); on another machine (no checkpoint), a second run finds 0 and, with nothing left to date the shadow
//     log, never says "left: 0", and so does a run on the days the first receipt keeps;
//   - C's removal crashes between batches, and the same command run again on the same machine finishes it; B is untouched;
//   - the refusals: a uid gate reads nothing; an account with a session that is not a form; a document at the player's
//     id whose owner is someone else. Each deletes nothing.
//
// Each row works on this run's ids; afterAll deletes every document they wrote.

import { beforeAll, afterAll, describe, it, expect, vi } from 'vitest';

const state = vi.hoisted(() => ({ db: null, user: null, turnQueue: [], shadow: [] }));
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
vi.mock('../../src/config/planWakeFlags.js', () => ({ PLAN_WAKE_ENABLED: true }));
vi.mock('../../api/_utils/callRecords/mode.js', () => ({ isCockpitOwnerAllowlisted: () => false }));
vi.mock('../../api/_utils/hypothesisRecords/gate.js', () => ({ hypothesisRecordsOnFor: () => false }));
vi.mock('../../api/_utils/firebaseAdmin.js', () => ({ getFirebaseAdmin: () => state.db }));
vi.mock('../../api/_utils/security.js', () => ({ applySecurityMiddleware: () => false }));
vi.mock('../../api/_utils/authMiddleware.js', () => ({ requireAuth: async () => state.user }));
// the shadow log's upload is the seam: each line the route logs is kept, to be filed as shadowLogger.js files it
vi.mock('../../api/_utils/shadowLogger.js', () => ({ logConversation: async (r) => { state.shadow.push({ record: r, at: new Date().toISOString() }); return true; } }));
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
  // `reports` as well: the wake job asks for them, and an answer without them is a failed read, never "no report"
  readEarningsDates: async () => ({ ok: true, dates: {}, reports: {} }),
}));

const { initializeApp, deleteApp } = await import('firebase-admin/app');
const { getFirestore, FieldValue } = await import('firebase-admin/firestore');
const { default: handler } = await import('../../api/forge/shared-research.js');
const { resetUidRateLimits } = await import('../../api/_utils/sharedResearch/gate.js');
const { NOTICE_VERSION } = await import('../../api/_utils/invitedPlayers/notice.js');
const { countPlayerSpendRefusal } = await import('../../api/_utils/playerSpend/refusals.js');
const { requestCheck } = await import('../../api/_utils/planWakes/requestStore.js');
const { runPlanWake } = await import('../../api/_utils/planWakes/run.js');
const { nightCloseIsoOf } = await import('../../api/_utils/planWakes/model.js');
const { runPlanChecks } = await import('../../api/_utils/planChecks/run.js');
const { STORES } = await import('../../api/_utils/playerRemoval/model.js');
const { planFirestore, countsOf } = await import('../../api/_utils/playerRemoval/firestore.js');
const { SHADOW_PREFIX } = await import('../../api/_utils/playerRemoval/shadow.js');
const { makeShadowBucket } = await import('../../api/_utils/playerRemoval/__fixtures__/removalDoubles.js');
const { runCli, EXIT, checkpointRecordOf, closeRecordOf } = await import('../../scripts/remove-player-data.mjs');

const RUN = Date.now().toString(36);
const A = `prm-a-${RUN}`;
const B = `prm-b-${RUN}`;
const C = `prm-c-${RUN}`;
const D = `prm-d-${RUN}`;
const E = `prm-e-${RUN}`;
const UIDS = [A, B, C, D, E];
const ENV = 'INVITED_PLAYER_UIDS';
const GAME_TYPED = 'what the player typed in the workshop';
const uuid = (n) => `9a8b7c6d-5e4f-4a3b-8c2d-${String(n).padStart(12, '0')}`;
const FILL = () => ({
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
});

let app;
let createdRanking = false;
const BEFORE_ENV = process.env[ENV];
let stepN = 0;

async function send(uid, method, payload) {
  resetUidRateLimits();
  state.user = { uid };
  const r = { statusCode: null, body: null };
  r.status = (c) => { r.statusCode = c; return r; };
  r.json = (b) => { r.body = b; return r; };
  r.setHeader = () => r;
  const quiet = ['warn', 'error', 'log', 'info'].map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
  try {
    await handler(method === 'post' ? { method: 'POST', headers: {}, query: {}, body: payload } : { method: 'GET', headers: {}, query: payload, body: undefined }, r);
  } finally { for (const s of quiet) s.mockRestore(); }
  return { status: r.statusCode, body: r.body };
}
const post = (uid, body) => send(uid, 'post', body);

/** One player's pilot, through the route: the notice, a form finished and its plan followed, a second form half done. */
async function playThePilot(uid) {
  const ok = (res, what) => expect(res.status, `${uid} ${what}: ${JSON.stringify(res.body)}`).toBe(200);
  ok(await post(uid, { action: 'notice', op: 'accept', version: NOTICE_VERSION }), 'notice');
  const opened = await post(uid, { action: 'form', op: 'open', requestId: `req-${uid}-1`, text: 'DE' });
  ok(opened, 'open');
  const sessionId = opened.body.session.sessionId;
  state.turnQueue.push(FILL());
  stepN += 1;
  const step = await post(uid, { action: 'form', op: 'step', sessionId, stepId: uuid(stepN) });
  ok(step, 'step');
  expect(step.body.form.next).toBe('done');
  ok(await post(uid, { action: 'plan', op: 'save', sessionId }), 'plan save');
  const asked = await requestCheck(state.db, { uid, planId: sessionId, requestId: `check-${uid}`, nowIso: new Date().toISOString() });
  expect(asked, `${uid} check now`).toMatchObject({ ok: true, replay: false });
  requestSession = asked.request.session;
  ok(await post(uid, { action: 'form', op: 'open', requestId: `req-${uid}-2`, text: 'DE' }), 'second open');
  // a refusal count, by the ledger's own writer (the route counts one when a player meets the month's limit)
  expect(await countPlayerSpendRefusal(state.db, { uid, code: 'month_limit', nowIso: new Date().toISOString(), increment: (n) => FieldValue.increment(n) })).toBe(true);
}

/** The night of the players' requests, decided by the job: each player's request wakes their plan. */
let requestSession = null;
async function decideTheNight(uids) {
  const at = Date.parse(nightCloseIsoOf(requestSession)) + 15 * 3_600_000;
  const out = await runPlanWake({
    db: state.db, now: () => at, handlerStartMs: at, apiKey: 'test-key', fetchImpl: async () => { throw new Error('the market read is a seam'); },
    admissionOf: (uid) => (uids.includes(uid) ? 'invited' : null), peerMapOn: () => ({ linkIds: [], dueLinkIds: [] }), log: { log() {}, error() {} },
  });
  expect(out).toMatchObject({ ok: true, night: requestSession, state: 'complete', wokenBy: { request: uids.length }, notApplied: {} });
}

/**
 * The morning after, the check on a followed plan answers each woken plan (beta task 3.2): one check's record in
 * ideaChecks and one update in ideaUpdates for each player, written by the check's own store in its one transaction.
 * No price is stored for the night and the news read is a seam that fails, so each check is a gap and pays nothing: the
 * model is never asked.
 */
async function checkTheNight(uids) {
  const at = Date.parse(nightCloseIsoOf(requestSession)) + 16 * 3_600_000;
  const out = await runPlanChecks({
    db: state.db, now: () => at, handlerStartMs: at, runId: `prm-check-${RUN}`, apiKey: 'test-key', fetchImpl: async () => { throw new Error('the market read is a seam'); },
    admissionOf: (uid) => (uids.includes(uid) ? 'invited' : null), turn: async () => { throw new Error('test: no paid step is expected'); }, search: null, log: { log() {}, error() {}, warn() {} },
  });
  expect(out).toMatchObject({ ok: true, night: requestSession, woken: uids.length, outcomes: { applied: uids.length }, updatesWritten: uids.length, paidSteps: 0 });
}

/** Every document in the emulator, every collection and subcollection (a parent with no document of its own included). */
async function everyDoc(db) {
  const out = [];
  const walk = async (cols) => {
    for (const col of cols) {
      for (const ref of await col.listDocuments()) {
        const snap = await ref.get();
        if (snap.exists) out.push(snap);
        await walk(await ref.listCollections());
      }
    }
  };
  await walk(await db.listCollections());
  return out;
}
const holds = (v, uid) => (typeof v === 'string' ? v.includes(uid) : Array.isArray(v) ? v.some((x) => holds(x, uid)) : v !== null && typeof v === 'object' ? Object.entries(v).some(([k, x]) => k.includes(uid) || holds(x, uid)) : false);
/** The oracle: every document whose path or any value holds the id. */
const docsOf = async (uid) => (await everyDoc(state.db)).filter((s) => s.ref.path.includes(uid) || holds(s.data(), uid));
const GAME_SIDE = (path) => path.startsWith('agents/');
const canon = (v) => (Array.isArray(v) ? v.map(canon) : v !== null && typeof v === 'object' && v.constructor === Object
  ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])])) : v);
/** A document as stored: its data, keys sorted, and its update time to the nanosecond. */
const asStored = (snap) => ({ data: JSON.stringify(canon(snap.data())), updateTime: `${snap.updateTime.seconds}.${String(snap.updateTime.nanoseconds).padStart(9, '0')}` });
const storedMap = (snaps) => Object.fromEntries(snaps.map((s) => [s.ref.path, asStored(s)]).sort(([a], [b]) => a.localeCompare(b)));

/**
 * The founder's command, handed the emulator and a storage double (an empty shadow log unless one is given); what it
 * prints and writes is kept. `records` is the machine's folder: hand in an earlier command's to run on the same machine
 * (its checkpoints are read back), or leave it out for another machine.
 */
function command({ getDb = async () => state.db, bucket = makeShadowBucket({}), batchSize = null, records = [] } = {}) {
  const printed = [];
  const deps = {
    getDb: vi.fn(getDb),
    getBucket: vi.fn(async () => bucket),
    loadEnv: vi.fn(async () => {}),
    print: (s) => printed.push(String(s)),
    writeRecord: (kind, body) => { records.push({ kind, body: JSON.parse(JSON.stringify(body)) }); return `scripts/output/player-removal/emulator-${kind}.json`; },
    readCheckpoints: async (uid) => records.filter((r) => r.kind === checkpointRecordOf(uid) || r.kind === closeRecordOf(uid)).map((r, i) => ({ path: `scripts/output/player-removal/emulator-${i}-${r.kind}.json`, body: r.body })),
    ...(batchSize ? { batchSize } : {}),
  };
  return { deps, printed, records, run: (argv) => runCli(argv, deps), text: () => printed.join('\n') };
}
const uidArgs = (uid) => ['--uid', uid, '--confirm-uid', uid];

/**
 * The shadow log as shadowLogger.js files it: one line per file, under its UTC day, from the lines the route really
 * logged; plus one game line each for A and B (what the player typed in the workshop). `researchOf[uid]`: the names of
 * that player's research files.
 */
function shadowLog() {
  const files = {};
  const researchOf = {};
  state.shadow.forEach(({ record, at }, i) => {
    const name = `${SHADOW_PREFIX}${at.slice(0, 10)}/${Date.parse(at)}_research${i}.jsonl`;
    files[name] = `${JSON.stringify({ ...record, _stream: 'conversations', _loggedAt: at })}\n`;
    (researchOf[record.userId] ??= []).push(name);
  });
  const now = new Date().toISOString();
  const gameOf = {};
  for (const uid of [A, B]) {
    gameOf[uid] = `${SHADOW_PREFIX}${now.slice(0, 10)}/${Date.parse(now)}_game-${uid}.jsonl`;
    files[gameOf[uid]] = `${JSON.stringify({ userId: uid, gameMode: 'workshop', userMessage: GAME_TYPED, _stream: 'conversations', _loggedAt: now })}\n`;
  }
  return { bucket: makeShadowBucket(files), researchOf, gameOf };
}

beforeAll(async () => {
  const host = process.env.FIRESTORE_EMULATOR_HOST || '';
  // only ever the local emulator
  if (!/^(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(host)) throw new Error(`playerRemoval needs the local Firestore emulator (FIRESTORE_EMULATOR_HOST=${host || 'unset'}); run npm run test:rules`);
  app = initializeApp({ projectId: 'demo-tradeseven-rules' }, `player-removal-${RUN}`);
  state.db = getFirestore(app);
  process.env[ENV] = UIDS.join(',');
  const db = state.db;
  for (const [n, uid] of UIDS.entries()) {
    await db.doc(`agents/prm-agent-${n}-${RUN}`).set({ ownerId: uid, name: `Agent ${n}`, archetype: 'contrarian', loadouts: { baggerbomb: { archetype: 'momentum_chaser', book: null } } });
  }
  if (!(await db.doc('peerRankings/DE').get()).exists) {
    createdRanking = true;
    await db.doc('peerRankings/DE').set({ ticker: 'DE', name: 'Deere & Company', sector: 'Industrials' });
  }
}, 120_000);

afterAll(async () => {
  if (BEFORE_ENV === undefined) delete process.env[ENV]; else process.env[ENV] = BEFORE_ENV;
  if (!state.db) return;
  const db = state.db;
  for (const snap of await everyDoc(db)) {
    if (UIDS.some((uid) => snap.ref.path.includes(uid) || holds(snap.data(), uid)) || snap.ref.path.includes(RUN)) await db.recursiveDelete(snap.ref);
  }
  if (requestSession) await db.doc(`ideaWakeNights/${requestSession}`).delete();
  if (createdRanking) await db.doc('peerRankings/DE').delete();
  if (app) await deleteApp(app);
}, 120_000);

/** B's documents as stored once A, B and C have played: every later row compares B against it. */
let keepB = null;

describe('the removal on the emulator, the players\' data written by the app itself', () => {
  it('A, B and C play the pilot: every store on the list holds each one\'s documents', { timeout: 120_000 }, async () => {
    for (const uid of [A, B, C]) await playThePilot(uid);
    await decideTheNight([A, B, C]);
    await checkTheNight([A, B, C]);
    for (const uid of [A, B, C]) {
      const counts = countsOf(await planFirestore(state.db, uid));
      for (const s of STORES) expect(counts[s.key], `${uid} ${s.label}`).toBeGreaterThan(0);
      if (uid === A) console.log(`player removal on the emulator: A's documents by store ${JSON.stringify(counts)}; the oracle finds ${(await docsOf(A)).length} (the agent included)`);
    }
    expect(state.shadow.filter((l) => l.record.userId === A).length).toBeGreaterThan(0);
    keepB = storedMap(await docsOf(B));
    expect(Object.keys(keepB).length).toBeGreaterThan(STORES.length);
  });

  it('the plan reads and writes nothing: the whole emulator is the same after it, update times included', { timeout: 120_000 }, async () => {
    const before = storedMap(await everyDoc(state.db));
    const { bucket } = shadowLog();
    const names = bucket.names();
    const cmd = command({ bucket });
    expect(await cmd.run(uidArgs(A))).toBe(EXIT.DONE);
    expect(cmd.text()).toContain('PLAN ONLY: nothing was deleted.');
    expect(cmd.text()).not.toMatch(/NOTHING FOUND|NO NOTICE/);
    expect(storedMap(await everyDoc(state.db))).toEqual(before);
    expect(bucket.names()).toEqual(names);
    expect(bucket.calls.deletes).toEqual([]);
    // the manifest's paths are every one of A's documents on the list: the oracle's, but the game's
    const oracle = (await docsOf(A)).map((s) => s.ref.path).filter((p) => !GAME_SIDE(p)).sort();
    expect(cmd.records[0].body.stores.flatMap((s) => s.paths).sort()).toEqual(oracle);
  });

  it('A is removed, with the shadow log: nothing of A\'s is left but the game\'s; B is the same byte for byte; a second run finds 0', { timeout: 120_000 }, async () => {
    const { bucket, researchOf, gameOf } = shadowLog();
    const aResearch = researchOf[A] ?? [];
    expect(aResearch.length).toBeGreaterThan(0);
    const kept = bucket.names().filter((n) => !aResearch.includes(n));
    const cmd = command({ bucket });
    expect(await cmd.run([...uidArgs(A), '--go'])).toBe(EXIT.DONE);
    expect(cmd.printed.filter((l) => l.startsWith('left: '))).toEqual(['left: 0']);
    // the oracle: every collection and subcollection, every value
    expect((await docsOf(A)).map((s) => s.ref.path).filter((p) => !GAME_SIDE(p))).toEqual([]);
    expect((await docsOf(A)).map((s) => s.ref.path)).toEqual([expect.stringMatching(/^agents\//)]);
    expect(storedMap(await docsOf(B))).toEqual(keepB);
    // the shadow log: A's research files gone; B's and A's game line kept
    expect([...bucket.calls.deletes].sort()).toEqual([...aResearch].sort());
    expect(bucket.names()).toEqual(kept);
    expect(kept).toContain(gameOf[A]);
    expect(cmd.text()).not.toContain(GAME_TYPED);
    const receipt = cmd.records.find((r) => r.kind === 'receipt').body;
    console.log(`player removal on the emulator: A removed, ${receipt.rows.reduce((n, r) => n + r.deleted, 0)} documents in ${receipt.rows.length} stores, left ${receipt.rows.reduce((n, r) => n + r.left, 0)}; shadow ${JSON.stringify(receipt.shadow)} of ${state.shadow.length} research lines logged; B's ${Object.keys(keepB).length} documents the same`);
    // safe to run twice: the run kept its checkpoint before its first delete and closed the removal before "left: 0";
    // the same command again, on the same machine, finds 0, deletes nothing and names the close, never "left: 0" (the
    // build prompt's line 44: "says found 0"; refuter K)
    expect(receipt.shadow).toMatchObject({ mode: 'searched', covers: true, left: 0, late: 0 });
    const checkpoints = cmd.records.filter((r) => r.kind === checkpointRecordOf(A));
    expect(checkpoints).toEqual([expect.objectContaining({ body: expect.objectContaining({ uid: A, noneRan: false, window: receipt.activity }) })]);
    const closes = cmd.records.filter((r) => r.kind === closeRecordOf(A));
    expect(closes).toEqual([expect.objectContaining({ body: expect.objectContaining({ uid: A, at: receipt.endedAt }) })]);
    const again = command({ bucket, records: cmd.records });
    expect(await again.run([...uidArgs(A), '--go'])).toBe(EXIT.LEFT);
    expect(again.text()).toMatch(/^total\s+0$/m);
    expect(again.text()).toContain('NOTHING FOUND for this id in any store. After an earlier removal of it, that is expected.');
    expect(again.text()).toContain(`closed      a removal of theirs on this machine was closed at ${receipt.endedAt}`);
    expect(again.text()).not.toContain('(from the checkpoint of an earlier run on this machine)');
    expect(again.printed.filter((l) => l.startsWith('left: '))).toEqual([expect.stringMatching(/^left: the shadow log, not searched: nothing of theirs is left to date it, and a removal of theirs on this machine was closed at /)]);
    // on another machine (no checkpoint): 0 found, and with nothing left to date the shadow log, never "left: 0"
    const elsewhere = command({ bucket });
    expect(await elsewhere.run([...uidArgs(A), '--go'])).toBe(EXIT.LEFT);
    expect(elsewhere.text()).toMatch(/^total\s+0$/m);
    expect(elsewhere.printed.filter((l) => l.startsWith('left: '))).toEqual([expect.stringMatching(/^left: the shadow log, not searched: nothing of theirs is left to date it, and this machine holds no checkpoint of this removal /)]);
    // there, on the days the first receipt keeps, given by hand: 0 found again, and still not "left: 0"
    const byHand = command({ bucket });
    expect(await byHand.run([...uidArgs(A), '--days', receipt.shadow.days, '--go'])).toBe(EXIT.LEFT);
    expect(byHand.text()).toMatch(/^total\s+0$/m);
    expect(byHand.text()).toContain('days given by hand');
    expect(byHand.text()).toMatch(/^shadow log \(research lines\)\s+0\s+0\s+0$/m);
    expect(byHand.printed.filter((l) => l.startsWith('left: '))).toEqual([`left: the shadow log on any day outside ${receipt.shadow.days}: these days were given by hand, and no run can check them (bring the receipts to a session).`]);
    expect(again.text() + elsewhere.text() + byHand.text() + JSON.stringify(cmd.records)).not.toContain(GAME_TYPED);
    expect(bucket.names()).toEqual(kept);
    expect(storedMap(await docsOf(B))).toEqual(keepB);
  });

  it('C\'s removal crashes between batches; the same command run again finishes it, and B is untouched', { timeout: 120_000 }, async () => {
    let commits = 0;
    const crashing = new Proxy(state.db, {
      get(target, key) {
        if (key === 'batch') {
          return () => {
            const batch = target.batch();
            const commit = batch.commit.bind(batch);
            batch.commit = async () => { commits += 1; if (commits === 4) throw new Error('the process died between batches'); return commit(); };
            return batch;
          };
        }
        const v = Reflect.get(target, key, target);
        return typeof v === 'function' ? v.bind(target) : v;
      },
    });
    const all = (await docsOf(C)).filter((s) => !GAME_SIDE(s.ref.path)).length;
    const first = command({ getDb: async () => crashing, batchSize: 1 });
    expect(await first.run([...uidArgs(C), '--go'])).toBe(EXIT.FAILED);
    expect(first.text()).toContain('Run the same command again');
    const left = (await docsOf(C)).filter((s) => !GAME_SIDE(s.ref.path)).length;
    expect(left).toBe(all - 3);
    const rerun = command({ batchSize: 1, records: first.records });
    expect(await rerun.run([...uidArgs(C), '--go'])).toBe(EXIT.DONE);
    expect((await docsOf(C)).map((s) => s.ref.path).filter((p) => !GAME_SIDE(p))).toEqual([]);
    expect(storedMap(await docsOf(B))).toEqual(keepB);
  });
});

describe('the refusals on the emulator: each deletes nothing', () => {
  it('a mismatched, malformed or reserved uid: refused before the database is opened', async () => {
    for (const argv of [['--uid', B, '--confirm-uid', A, '--go'], ['--uid', 'a/b', '--confirm-uid', 'a/b', '--go'], ['--uid', '_global', '--confirm-uid', '_global', '--go']]) {
      const cmd = command({ getDb: async () => { throw new Error('the database must not be opened'); } });
      expect(await cmd.run(argv)).toBe(EXIT.REFUSED);
      expect(cmd.deps.getDb).not.toHaveBeenCalled();
      expect(cmd.text()).toContain('Nothing was read.');
    }
    expect(storedMap(await docsOf(B))).toEqual(keepB);
  });

  it('an account with a session that is not a form (a history outside the pilot): refused whole', { timeout: 120_000 }, async () => {
    await playThePilot(D);
    await state.db.doc(`sharedResearchSessions/prm-builder-${RUN}`).set({ userId: D, shape: 'builder', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    const before = storedMap(await docsOf(D));
    const cmd = command();
    expect(await cmd.run([...uidArgs(D), '--go'])).toBe(EXIT.REFUSED);
    expect(cmd.text()).toContain(`REFUSED  sharedResearchSessions/prm-builder-${RUN}: a session that is not a research form`);
    expect(cmd.text()).toContain('Nothing was deleted.');
    expect(storedMap(await docsOf(D))).toEqual(before);
  });

  it('a document at the player\'s id whose owner field holds someone else: refused whole, and that document never deleted', { timeout: 120_000 }, async () => {
    await playThePilot(E);
    await state.db.doc(`ideaPlanIndex/${E}`).set({ userId: `prm-stranger-${RUN}`, following: [], updatedAt: new Date().toISOString() });
    const before = storedMap(await docsOf(E));
    const cmd = command();
    expect(await cmd.run([...uidArgs(E), '--go'])).toBe(EXIT.REFUSED);
    expect(cmd.text()).toContain(`REFUSED  ideaPlanIndex/${E}: found by the player's id, but its owner field holds someone else`);
    expect(storedMap(await docsOf(E))).toEqual(before);
  });
});
