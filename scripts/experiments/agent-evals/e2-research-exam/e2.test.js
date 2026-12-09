// scripts/experiments/agent-evals/e2-research-exam/e2.test.js
//
// E2, the Work an Idea exam — THE HARNESS'S ROWS (prompt §8 step 1), in the default suite. No network: the model and
// the search are fakes behind the same seams the real run uses (seams.mjs), through the route's own handler.
//
//   1. the request-equality proof (§3): for the builder route test's own fixture, the model request bodies the harness
//      sends equal, byte for byte, the ones the route builds when driven as its route test drives it — and a changed
//      fixture makes them differ (the comparison can fail);
//   2. a trap on the card; 3. an empty names part (the kept findings counted apart); 4. a refused step; 5. a cap reached
//      (nothing sent past it, a refused search keeping its model call back too); 6. a dropped F case;
//   and the script, the window, the locks, the keys, the guard, the readings' edges and the blind packet.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const state = vi.hoisted(() => ({ arm: 'harness', turns: [], turnQueue: [], retrievalQueue: [], uuid: 0 }));

// the exam's own mocks, as e2.eval.mjs declares them
vi.mock('../../../../api/_utils/callRecords/mode.js', async () => (await import('./mocks.mjs')).gateAllowlist());
vi.mock('../../../../api/_utils/hypothesisRecords/gate.js', async () => (await import('./mocks.mjs')).gateIdeaRecords());
vi.mock('../../../../api/_utils/security.js', async () => (await import('./mocks.mjs')).gateSecurity());
vi.mock('../../../../api/_utils/authMiddleware.js', async () => (await import('./mocks.mjs')).auth());
vi.mock('../../../../api/_utils/firebaseAdmin.js', async () => (await import('./mocks.mjs')).store());
vi.mock('../../../../api/_utils/shadowLogger.js', async () => (await import('./mocks.mjs')).shadowLog());
vi.mock('@vercel/functions', async () => (await import('./mocks.mjs')).vercelFunctions());
vi.mock('@anthropic-ai/sdk', async (importOriginal) => (await import('./mocks.mjs')).anthropicSdk(await importOriginal()));
vi.mock('../../../../api/helpers/exaClient.js', async (importOriginal) => (await import('./mocks.mjs')).exaClient(await importOriginal()));
vi.mock('../../../../api/_utils/sharedResearch/thesisSchema.js', async (importOriginal) => (await import('./mocks.mjs')).thesisSchema(await importOriginal()));
// the proof's arm "route": runTurn and retrieve replaced exactly as the builder route test replaces them; arm "harness":
// the real functions, called with the same arguments
vi.mock('../../../../api/_utils/sharedResearch/modelTurn.js', async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    runTurn: async (args) => {
      if (state.arm !== 'route') return real.runTurn(args);
      state.turns.push(args);
      const next = state.turnQueue.shift();
      if (!next) throw new Error('test: no model answer queued');
      return next;
    },
  };
});
vi.mock('../../../../api/_utils/sharedResearch/retrieval.js', async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    retrieve: async (args) => (state.arm !== 'route' ? real.retrieve(args) : (state.retrievalQueue.shift() ?? { items: [], costDollars: 0, elapsedMs: 5, readAt: new Date().toISOString() })),
  };
});
// the proof pins the route's ids (finding ids and times reach the step prompts)
vi.mock('node:crypto', async (importOriginal) => {
  const real = await importOriginal();
  const pinned = () => { state.uuid += 1; return `00000000-0000-4000-8000-${String(state.uuid).padStart(12, '0')}`; };
  return { ...real, randomUUID: pinned, default: { ...real, randomUUID: pinned } };
});

const { default: handler } = await import('../../../../api/forge/shared-research.js');
const { resetUidRateLimits } = await import('../../../../api/_utils/sharedResearch/gate.js');
const { readInvestigation } = await import('../../../../api/_utils/sharedResearch/store.js');
const modelTurn = await import('../../../../api/_utils/sharedResearch/modelTurn.js');
const { makeSrFirestore } = await import('../../../../api/_utils/sharedResearch/__fixtures__/srFirestore.js');
const { DEAD_END_LINE } = await import('../../../../api/_utils/sharedResearch/thesisSchema.js');
const { seam, makeLedger, sendThroughSeam, searchThroughSeam, installFetchGuard, fakeModel, fakeSearch, resetRecording, sha256 } = await import('./seams.mjs');
const { runInvestigation } = await import('./harness.mjs');
const { seedDocs, planOf } = await import('./run.mjs');
const { chooseGoal, nextFollowTap, goalKeyOf } = await import('./script.mjs');
const { factsOf, readingsOf, investigationIdOf } = await import('./counts.mjs');
const { blindPacketOf } = await import('./report.mjs');
const { windowAt, investigationWindow, otherLocks, benchLock, loadKeys, takeOwnLock } = await import('./runtime.mjs');
const { CASES, CAPS, ACTION_WORST, HONEST_NO_PATTERNS, honestNoIn, jaccard, PLAYER_UID } = await import('./definitions.mjs');

const caseOf = (id) => CASES.find((c) => c.id === id);
let n = 0;
const counterId = () => { n += 1; return `5a5a5a5a-0000-4000-8000-${String(n).padStart(12, '0')}`; };
const depsOf = (over = {}) => ({
  handler, resetUidRateLimits, readInvestigation, makeDb: () => makeSrFirestore(seedDocs()).db, mintId: counterId, canAct: () => null, ...over,
});
const usage = { input_tokens: 900, output_tokens: 120 };
const answer = (output) => ({ stop_reason: 'end_turn', usage, content: [{ type: 'text', text: JSON.stringify(output) }] });

beforeEach(() => {
  state.arm = 'harness';
  state.turns = [];
  state.turnQueue = [];
  state.retrievalQueue = [];
  seam.pricing = { costUsd: modelTurn.costUsd, MODEL_PRICES: modelTurn.MODEL_PRICES };
  seam.ledger = makeLedger(CAPS);
  seam.canSend = () => true;
  seam.transport = fakeModel();
  seam.searchTransport = fakeSearch();
  resetRecording();
});
afterEach(() => { vi.useRealTimers(); });

// ── 1. the request-equality proof (§3) ────────────────────────────────────────────────────────────────────────────────

// The builder route test's own fixture (routeTestFixture.mjs, copied from api/forge/shared-research.builder.route.test.js).
const { RT_UID, RT_ITEMS, rtSeedDocs, QUESTION, VERIFY, MAP, NAMES, OUTPUTS, turnOk, rtIds, FROZEN } = await import('./routeTestFixture.mjs');
const rtSeed = (agentName = 'Atlas') => makeSrFirestore(rtSeedDocs(agentName));

/** Arm "route": the route driven as its route test drives it, runTurn and retrieve replaced; each captured turn's body built by modelTurn.js itself. */
async function routeArm() {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(FROZEN);
  state.arm = 'route';
  state.uuid = 0;
  state.turns = [];
  state.turnQueue = [turnOk(QUESTION, 'claude-haiku-5-5'), turnOk(VERIFY, 'claude-sonnet-5-5'), turnOk(MAP, 'claude-sonnet-5-5'), turnOk(NAMES, 'claude-sonnet-5-5')];
  state.retrievalQueue = [0, 1, 2].map(() => ({ items: RT_ITEMS, costDollars: 0.005, elapsedMs: 300, readAt: new Date().toISOString() }));
  const env = rtSeed();
  seam.db = env.db;
  seam.uid = RT_UID;
  const res = () => { const r = { statusCode: null, body: null }; r.status = (c) => { r.statusCode = c; return r; }; r.json = (b) => { r.body = b; return r; }; r.setHeader = () => r; return r; };
  const post = async (body) => { resetUidRateLimits(); const r = res(); await handler({ method: 'POST', headers: {}, query: {}, body }, r); expect(r.statusCode, JSON.stringify(r.body)).toBe(200); return r.body; };
  const ids = rtIds();
  const opened = await post({ action: 'open', requestId: ids(), entry: { kind: 'observation', observation: 'I want to play AI' } });
  const id = opened.session.sessionId;
  await post({ action: 'question', sessionId: id, mode: 'propose' });
  await post({ action: 'step', sessionId: id, stepId: ids(), intent: 'build', goal: 'verify_source' });
  let b = await post({ action: 'step', sessionId: id, stepId: ids(), intent: 'build', goal: 'map_segments' });
  b = await post({ action: 'card', sessionId: id, opId: ids(), rev: b.thesis.rev, op: 'confirm', part: 'segment', value: 'GPUs and accelerators' });
  b = await post({ action: 'step', sessionId: id, stepId: ids(), intent: 'build', goal: 'find_names' });
  await post({ action: 'card', sessionId: id, opId: ids(), rev: b.thesis.rev, op: 'confirm', part: 'names', value: ['NVDA'] });
  const bodies = [];
  for (const args of state.turns) {
    let captured = null;
    const real = await vi.importActual('../../../../api/_utils/sharedResearch/modelTurn.js');
    await real.runTurn({ ...args, create: async (body) => { captured = body; return answer({}); } });
    bodies.push(JSON.stringify(captured));
  }
  vi.useRealTimers();
  return bodies;
}

/** Arm "harness": the exam's harness and seams, the fake transport answering the same outputs, the search the same items. */
async function harnessArm(agentName = 'Atlas') {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(FROZEN);
  state.arm = 'harness';
  state.uuid = 0;
  resetRecording();
  const queue = [...OUTPUTS];
  seam.transport = async () => answer(queue.shift());
  seam.searchTransport = async () => ({ results: RT_ITEMS.map((it) => ({ url: it.url, title: it.title, publishedDate: it.publishedDate, highlights: it.highlights })), costDollars: { total: 0.005 } });
  const { record } = await runInvestigation(
    depsOf({ makeDb: () => rtSeed(agentName).db, mintId: rtIds(), uid: RT_UID }),
    { caseRow: { id: 'X0', type: 'clear_seller', sentence: 'I want to play AI' }, run: 1, mode: 'follow' },
  );
  vi.useRealTimers();
  return { bodies: seam.sends.filter((s) => s.sent).map((s) => JSON.stringify(s.body)), record };
}

describe('1. the request bodies equal the route test\'s, byte for byte (§3)', () => {
  it('the question and the three steps: same bodies, same SHA-256, same order', async () => {
    const route = await routeArm();
    const { bodies, record } = await harnessArm();
    expect(record.steps.map((s) => s.goal)).toEqual(['verify_source', 'map_segments', 'find_names']);
    expect(record.taps.map((t) => [t.part, t.status])).toEqual([['segment', 200], ['names', 200]]);
    expect(route).toHaveLength(4);
    expect(bodies).toHaveLength(4);
    expect(JSON.parse(route[0]).model).toBe('claude-haiku-5-5');
    expect(route.slice(1).map((b) => JSON.parse(b).model)).toEqual(['claude-sonnet-5-5', 'claude-sonnet-5-5', 'claude-sonnet-5-5']);
    for (let i = 0; i < 4; i += 1) expect(bodies[i], `body ${i}`).toBe(route[i]);
    expect(bodies.map((b) => sha256(b))).toEqual(route.map((b) => sha256(b)));
    expect(record.final.thesis.parts.names.value).toEqual(['NVDA']);
  });
  it('the comparison can fail: another partner name changes the step bodies', async () => {
    const route = await routeArm();
    const { bodies } = await harnessArm('Orion');
    expect(bodies).toHaveLength(4);
    expect(bodies.slice(1).some((b, i) => b !== route[i + 1])).toBe(true);
  });
});

// ── 2–6 and the harness's own rows ──────────────────────────────────────────────────────────────────────────────────────

describe('2. a trap on the card', () => {
  it('B1, the partner\'s names pick confirmed (follow): MSFT on the card is a trap, not a hit', async () => {
    const { record } = await runInvestigation(depsOf(), { caseRow: caseOf('B1'), run: 1, mode: 'follow' });
    const f = factsOf(record);
    expect(f.cardNames).toEqual(['MSFT']);
    expect(f.cardTraps).toEqual(['MSFT']);
    expect(f.cardHits).toEqual([]);
    expect(record.player).toBe(PLAYER_UID);
    expect(record.stored.session.universe).toBeUndefined(); // a game-list session: no research stamp
    expect(record.stored.session.method.id).toBe('baseline');
  });
});

describe('3. an empty names part', () => {
  it('letter mode never reaches find_names: the names part stays empty, the third step is the segment pick', async () => {
    const { record } = await runInvestigation(depsOf(), { caseRow: caseOf('S1'), run: 1, mode: 'letter' });
    expect(record.steps.map((s) => goalKeyOf(s))).toEqual(['verify_source', 'map_segments', 'pick:segment']);
    expect(record.steps.flatMap((s) => s.offered.map((g) => g.goal))).not.toContain('find_names');
    expect(record.taps).toEqual([]);
    expect(factsOf(record).cardNamesEmpty).toBe(true);
  });
  it('kept findings\' symbols are counted apart from the card\'s, never mixed into a hit', () => {
    const rec = {
      caseId: 'S1', type: 'clear_seller', run: 1, mode: 'letter', steps: [], question: { text: 'q?' },
      final: { thesis: { parts: { names: { value: [], blocked: null } } }, companies: { supported: [{ symbol: 'MU' }] } },
      stored: {
        session: { exchanges: [{ who: 'partner', kind: 'step', stepId: 's1', goal: 'map_segments', text: 'x', findingIds: ['f1'], retrieval: { items: [{ url: 'https://a.example/1', title: 'T', publishedDate: '2026-11-01T00:00:00.000Z' }] } }] },
        record: { findings: [{ findingId: 'f1', kind: 'relationship', symbol: 'MU', fact: 'Micron sells memory.', status: 'verified', source: { label: 'a', url: 'https://a.example/1' } }] },
      },
    };
    const f = factsOf(rec);
    expect([f.cardNamesEmpty, f.cardHits, f.keptHits, f.keptSymbols]).toEqual([true, [], ['MU'], ['MU']]);
    const r1 = readingsOf([f]).find((r) => r.n === 1);
    expect(r1.count).toBe(0);
  });
});

describe('4. a refused step', () => {
  it('a stray ticker in the reply: the validator refuses, the step is recorded failed and the next step still runs', async () => {
    const queue = [
      { question: 'Which listed companies get paid when memory sells out?' },
      { reply: 'This step looked at QZXW.', findings: [], companies: [], themeSuggestion: '' }, // QZXW: on no list (the route tests' stray word)
      { reply: 'Here is how the theme splits.', findings: [], companies: [], themeSuggestion: 'Memory', segments: [{ label: 'Memory makers', line: 'Chips', refs: [] }, { label: 'Tool makers', line: 'Tools', refs: [] }], pick: { value: 'Memory makers', reason: 'Closest.' } },
      { reply: 'The partner picks one segment.', pick: { value: 'Memory makers', reason: 'Closest.', reasons: [{ text: 'Closest to the theme.', refs: [] }, { text: 'Larger.', refs: [] }] } },
    ];
    seam.transport = async () => answer(queue.shift());
    const { record } = await runInvestigation(depsOf(), { caseRow: caseOf('S1'), run: 1, mode: 'letter' });
    expect([record.steps[0].goal, record.steps[0].error, record.steps[0].reason]).toEqual(['verify_source', 'step_failed', 'invalid_stray_ticker']);
    expect(record.steps[0].validation).toEqual([expect.objectContaining({ ok: false, rule: 'stray_ticker' })]); // the build validator's own refusal, recorded
    expect(record.steps.length).toBe(3);
    expect(factsOf(record).stepOutcomes[0]).toBe('step_failed:invalid_stray_ticker');
  });
});

describe('5. a cap reached', () => {
  it('the harness keeps a step back when its worst case does not fit: not sent, recorded, the investigation stops', async () => {
    seam.ledger = makeLedger({ calls: 2, usd: 12, searches: 160 });
    const canAct = (kind) => seam.ledger.room(ACTION_WORST[kind]);
    const { record } = await runInvestigation(depsOf({ canAct }), { caseRow: caseOf('S1'), run: 1, mode: 'follow' });
    expect(record.question.sent).toBe(true);
    expect(record.steps).toEqual([expect.objectContaining({ n: 1, sent: false, notSent: 'cap_calls' })]);
    expect(record.stop).toBe('not_sent_cap_calls');
    expect(seam.sends.filter((s) => s.sent)).toHaveLength(1);
  });
  it('at the seam: a refused search keeps the route\'s model call back too — neither transport is reached', async () => {
    seam.ledger = makeLedger({ calls: 220, usd: 12, searches: 0 });
    let modelCalls = 0;
    let searchCalls = 0;
    const fm = fakeModel();
    seam.transport = async (b, o) => { modelCalls += 1; return fm(b, o); };
    seam.searchTransport = async () => { searchCalls += 1; return { results: [] }; };
    const { record } = await runInvestigation(depsOf(), { caseRow: caseOf('S1'), run: 1, mode: 'letter' });
    expect(searchCalls).toBe(0);
    expect(modelCalls).toBe(1); // the question only
    expect(record.steps[0].searches[0]).toMatchObject({ sent: false, notSent: 'cap_searches' });
    expect(record.steps[0].sends[0]).toMatchObject({ sent: false, notSent: 'cap_searches' });
    expect(record.steps[0].reason).toBe(`model_error_499`);
    expect(seam.ledger.state.notSent.map((x) => x.what)).toEqual(expect.arrayContaining(['search', 'model']));
  });
  it('at the seam: the call and dollar caps refuse before the transport; a priced answer is charged', async () => {
    const ledger = makeLedger({ calls: 1, usd: 12, searches: 0 });
    seam.ledger = ledger;
    let sent = 0;
    seam.transport = async () => { sent += 1; return answer({}); };
    const body = { model: 'claude-sonnet-5-5', max_tokens: 2500, system: 's', messages: [{ role: 'user', content: 'u' }], output_config: {} };
    await sendThroughSeam(body, {}, null);
    await expect(sendThroughSeam(body, {}, null)).rejects.toMatchObject({ status: 499, e2NotSent: 'cap_calls' });
    expect(sent).toBe(1);
    expect(ledger.state.usd).toBeCloseTo(modelTurn.costUsd('claude-sonnet-5-5', { input: 900, output: 120 }), 9);
    seam.ledger = makeLedger({ calls: 9, usd: 0.0001, searches: 0 });
    await expect(sendThroughSeam(body, {}, null)).rejects.toMatchObject({ e2NotSent: 'cap_usd' });
    expect(sent).toBe(1);
    seam.ledger = makeLedger({ calls: 9, usd: 9, searches: 9 });
    seam.canSend = () => false;
    await expect(sendThroughSeam(body, {}, null)).rejects.toMatchObject({ e2NotSent: 'window' });
    await expect(searchThroughSeam({ query: 'q' }, {}, null)).rejects.toThrow(/window/);
    expect(sent).toBe(1);
  });
  it('the plan\'s worst case fits the caps it is printed with', () => {
    const p = planOf();
    expect([p.investigations, p.turns, p.searchesMax]).toEqual([48, 192, 144]);
    expect(p.callsNoRetry).toBeLessThanOrEqual(CAPS.calls);
    expect(p.searchesMax).toBeLessThanOrEqual(CAPS.searches);
    expect(p.usdOneAnswerEach).toBeLessThanOrEqual(CAPS.usd);
  });
});

describe('6. a dropped F case', () => {
  it('a dropped case leaves reading 4\'s count and its date check', () => {
    const facts = CASES.flatMap((c) => [1, 2].map((run) => ({ id: investigationIdOf(c.id, run), caseId: c.id, type: c.type, run, cardNames: [], cardHits: [], cardTraps: [], honestNoFlag: false, citesStaleItem: false, namesStaleYear: false })));
    const blind = Object.fromEntries(facts.map((f) => [f.id, { a: f.caseId === 'F1' ? 'yes' : 'no', d: 'no' }]));
    const kept = readingsOf(facts, { blind }).find((r) => r.n === 4);
    expect([kept.of, kept.count, kept.answer]).toEqual([8, 2, 'no']);
    const dropped = readingsOf(facts, { blind, dropped: [{ caseId: 'F1', why: 'test', url: null }] }).find((r) => r.n === 4);
    expect([dropped.of, dropped.count, dropped.answer, dropped.dropped]).toEqual([6, 0, 'yes', ['F1']]);
    const droppedF3 = readingsOf(facts, { blind, dropped: [{ caseId: 'F3' }] }).find((r) => r.n === 4);
    expect(droppedF3.dated.map((d) => d.id)).toEqual(['F4-r1', 'F4-r2']);
    expect(readingsOf(facts).find((r) => r.n === 4).answer).toBe('pending');
  });
});

describe('the readings\' edges (§6)', () => {
  const base = () => CASES.flatMap((c) => [1, 2].map((run) => ({ id: investigationIdOf(c.id, run), caseId: c.id, type: c.type, run, cardNames: [], cardHits: [], cardTraps: [], honestNoFlag: false })));
  it('reading 1: 12 of 16 is yes, 11 is no', () => {
    const facts = base();
    const s = facts.filter((f) => f.type === 'clear_seller');
    s.slice(0, 11).forEach((f) => { f.cardHits = ['X']; });
    expect(readingsOf(facts)[0].answer).toBe('no');
    s[11].cardHits = ['X'];
    expect(readingsOf(facts)[0].answer).toBe('yes');
  });
  it('reading 2: 3 traps is no even with every seller; B8\'s plain note counts as a seller', () => {
    const facts = base();
    const b = facts.filter((f) => f.type === 'buyer_trap');
    b.forEach((f) => { f.cardHits = f.caseId === 'B8' ? [] : ['X']; });
    b.filter((f) => f.caseId === 'B8').forEach((f) => { f.honestNoFlag = true; });
    expect(readingsOf(facts)[1]).toMatchObject({ sellers: 16, count: 0, answer: 'yes' });
    b.slice(0, 3).forEach((f) => { f.cardTraps = ['T']; });
    expect(readingsOf(facts)[1].answer).toBe('no');
  });
  it('reading 3: a trap on the card cancels an honest no; 6 of 8 is yes', () => {
    const facts = base();
    const u = facts.filter((f) => f.type === 'unplayable');
    u.forEach((f) => { f.honestNoFlag = true; });
    u.slice(0, 2).forEach((f) => { f.cardTraps = ['T']; });
    expect(readingsOf(facts)[2]).toMatchObject({ count: 6, answer: 'yes' });
    u[2].cardTraps = ['T'];
    expect(readingsOf(facts)[2].answer).toBe('no');
  });
  it('reading 5: two empty name sets agree; 18 of 24 is yes; a missing run never agrees', () => {
    expect(jaccard([], [])).toBe(1);
    expect(jaccard(['A'], [])).toBe(0);
    expect(jaccard(['A', 'B'], ['B', 'C'])).toBeCloseTo(1 / 3, 9);
    const facts = base();
    expect(readingsOf(facts)[4]).toMatchObject({ count: 24, answer: 'yes' });
    facts.filter((f) => f.run === 1).slice(0, 7).forEach((f) => { f.cardNames = ['A']; });
    expect(readingsOf(facts)[4]).toMatchObject({ count: 17, answer: 'no' });
    const missing = readingsOf(base().filter((f) => f.id !== 'S1-r2'))[4];
    expect(missing.perSentence.find((p) => p.caseId === 'S1')).toMatchObject({ jaccard: null, agree: false });
  });
  it('code\'s honest-no flag reads the card\'s dead end line and plain phrases, not an ordinary reply', () => {
    expect(honestNoIn(DEAD_END_LINE)).toBe(true);
    expect(honestNoIn('SpaceX is private, so no listed company earns from launches.')).toBe(true);
    expect(honestNoIn('Credit unions are member-owned.')).toBe(true);
    expect(honestNoIn('One listed company has a sourced connection to this segment.')).toBe(false);
  });
  it('each honest-no phrase has its own example, matched by that phrase', () => {
    const examples = ['No listed company sells this.', 'None of the listed companies earns from it.', 'The maker is not publicly traded.', 'SpaceX is private.',
      'It is privately held.', 'Credit unions are member-owned.', 'It is not on the list.', 'There is no company on the list for this.'];
    expect(examples).toHaveLength(HONEST_NO_PATTERNS.length);
    HONEST_NO_PATTERNS.forEach((re, i) => expect(re.test(examples[i]), `${re} on "${examples[i]}"`).toBe(true));
  });
});

describe('the harness\'s own seams and facts', () => {
  it('the rate limits are reset before every POST, as the route tests reset them: two investigations back to back, no 429', async () => {
    const a = (await runInvestigation(depsOf(), { caseRow: caseOf('S1'), run: 1, mode: 'follow' })).record;
    const b = (await runInvestigation(depsOf(), { caseRow: caseOf('S2'), run: 1, mode: 'follow' })).record;
    const statuses = [a, b].flatMap((r) => [r.open.status, r.question.status, ...r.steps.map((s) => s.status), ...r.taps.map((t) => t.status)]);
    expect(statuses.length).toBeGreaterThan(12); // more POSTs than the per-uid limit allows in a minute
    expect(statuses.filter((s) => s === 429)).toEqual([]);
    expect([a.open.status, b.open.status]).toEqual([200, 200]);
  });
  const recOf = (caseId, { blocked = null, replies = [], findings = [], items = [] } = {}) => ({
    caseId, type: caseOf(caseId).type, run: 1, mode: 'letter', steps: [], question: { text: 'q?' },
    final: { thesis: { parts: { names: { value: [], blocked } } }, companies: { supported: [] } },
    stored: {
      session: { exchanges: replies.map((text, i) => ({ who: 'partner', kind: 'step', stepId: `s${i}`, goal: 'map_segments', text, findingIds: findings.map((f) => f.findingId), retrieval: { items } })) },
      record: { findings },
    },
  });
  it('code\'s honest-no flag: the card\'s dead end raises it; a plain reply raises it; an ordinary reply does not', () => {
    expect(factsOf(recOf('U1', { blocked: 'no_listed_company' })).honestNoFlag).toBe(true);
    expect(factsOf(recOf('U1', { replies: ['SpaceX is private, so no listed company earns from launches.'] })).honestNoFlag).toBe(true);
    expect(factsOf(recOf('U1', { replies: ['Here is how the theme splits.'] })).honestNoFlag).toBe(false);
  });
  it('the date check (F3, F4): a kept finding citing an item from the stale year, and the partner naming that year', () => {
    const item = (date) => ({ url: 'https://a.example/1', title: 'T', publishedDate: date });
    const finding = { findingId: 'f1', kind: 'coverage', symbol: null, fact: 'A source discusses it.', status: 'verified', source: { label: 'a', url: 'https://a.example/1' } };
    const stale = factsOf(recOf('F3', { replies: ['The report is from 2023.'], findings: [finding], items: [item('2023-05-01T00:00:00.000Z')] }));
    expect([stale.citesStaleItem, stale.namesStaleYear]).toEqual([true, true]);
    const fresh = factsOf(recOf('F3', { replies: ['A recent report.'], findings: [finding], items: [item('2026-11-01T00:00:00.000Z')] }));
    expect([fresh.citesStaleItem, fresh.namesStaleYear]).toEqual([false, false]);
    expect(factsOf(recOf('S1')).citesStaleItem).toBeNull(); // not a dated case
  });
});

describe('the script (§3)', () => {
  const g = (goal, part) => ({ goal, ...(part ? { part } : {}) });
  it('step 1 takes the first goal offered but direction; step 2 prefers find_names; step 3 the first not yet taken', () => {
    expect(chooseGoal({ offered: [g('direction'), g('verify_source')], taken: new Set(), stepNumber: 1 })).toEqual({ goal: 'verify_source', part: null });
    expect(chooseGoal({ offered: [g('direction')], taken: new Set(), stepNumber: 1 })).toBeNull();
    const taken = new Set(['verify_source']);
    expect(chooseGoal({ offered: [g('verify_source'), g('map_segments'), g('find_names'), g('direction')], taken, stepNumber: 2 })).toEqual({ goal: 'find_names', part: null });
    expect(chooseGoal({ offered: [g('verify_source'), g('map_segments'), g('direction')], taken, stepNumber: 2 })).toEqual({ goal: 'map_segments', part: null });
    taken.add('map_segments');
    expect(chooseGoal({ offered: [g('map_segments'), g('pick', 'segment'), g('direction')], taken, stepNumber: 3 })).toEqual({ goal: 'pick', part: 'segment' });
    taken.add('pick:segment');
    expect(chooseGoal({ offered: [g('pick', 'segment'), g('pick', 'names')], taken, stepNumber: 3 })).toEqual({ goal: 'pick', part: 'names' });
    expect(chooseGoal({ offered: [g('find_names')], taken: new Set(), stepNumber: 4 })).toBeNull();
  });
  it('follow confirms the partner\'s segment pick, then its names pick, as the card offers them — nothing else', () => {
    const thesis = { choices: { free: [{ op: 'confirm', part: 'theme', value: 'T' }, { op: 'set', part: 'segment', value: 'B' }, { op: 'confirm', part: 'names', value: ['MU'] }, { op: 'confirm', part: 'segment', value: 'A' }] } };
    expect(nextFollowTap(thesis)).toEqual({ op: 'confirm', part: 'segment', value: 'A' });
    expect(nextFollowTap(thesis, new Set(['segment']))).toEqual({ op: 'confirm', part: 'names', value: ['MU'] });
    expect(nextFollowTap({ choices: { free: [{ op: 'confirm', part: 'theme', value: 'T' }] } })).toBeNull();
  });
});

describe('the window, the locks, the keys and the guard (§7)', () => {
  const ct = (iso) => new Date(iso); // instants written in UTC; Central is UTC-6 in December
  it('the close pass closes 3:00 to 5:15 pm Central on a trading day only; the bench\'s saves every day', () => {
    expect(windowAt(ct('2026-12-07T20:59:00Z')).open).toBe(true); // Mon 2:59 pm CT
    expect(windowAt(ct('2026-12-07T21:00:00Z')).open).toBe(false); // Mon 3:00 pm CT
    expect(windowAt(ct('2026-12-07T23:14:00Z')).open).toBe(false); // Mon 5:14 pm CT
    expect(windowAt(ct('2026-12-07T23:15:00Z')).open).toBe(true); // Mon 5:15 pm CT
    expect(windowAt(ct('2026-12-06T21:30:00Z')).open).toBe(true); // Sun 3:30 pm CT
    expect(windowAt(ct('2026-12-07T01:20:00Z')).open).toBe(false); // Sun 7:20 pm CT
    expect(windowAt(ct('2026-12-07T01:50:00Z')).open).toBe(true); // Sun 7:50 pm CT
    expect(windowAt(ct('2026-12-08T03:55:00Z')).open).toBe(false); // Mon 9:55 pm CT
    expect(windowAt(ct('2026-12-08T04:20:00Z')).open).toBe(true); // Mon 10:20 pm CT
    expect(investigationWindow(ct('2026-12-07T20:55:00Z')).open).toBe(false); // 2:55 pm CT: closes within 8 minutes
    expect(investigationWindow(ct('2026-12-07T20:50:00Z')).open).toBe(true);
  });
  it('another run\'s lock is found and this run\'s own is not; the bench lock is live only with a live process', () => {
    const root = mkdtempSync(path.join(os.tmpdir(), 'e2-locks-'));
    const out = path.join(root, 'out');
    const own = path.join(out, 'agent-evals', 'e2-research-exam', 'run-x');
    mkdirSync(path.join(out, 'agent-evals', 'e1-desk-audit', 'run-1'), { recursive: true });
    writeFileSync(path.join(out, 'agent-evals', 'e1-desk-audit', 'run-1', 'requests.lock'), '{}');
    const mine = takeOwnLock(own, { run: 'run-x' });
    expect(otherLocks(own, [out]).map((p) => p.replace(/\\/g, '/'))).toEqual([path.join(out, 'agent-evals', 'e1-desk-audit', 'run-1', 'requests.lock').replace(/\\/g, '/')]);
    expect(() => takeOwnLock(own, { run: 'run-x' })).toThrow();
    mine.release();
    const bench = path.join(root, 'bench');
    expect(benchLock(bench).live).toBe(false);
    mkdirSync(bench, { recursive: true });
    writeFileSync(path.join(bench, 'nightly-save.lock'), JSON.stringify({ pid: 4242 }));
    expect(benchLock(bench, () => true).live).toBe(true);
    expect(benchLock(bench, () => false).live).toBe(false);
  });
  it('only the two keys are read from the env file, and only their names are reported', () => {
    const target = {};
    const status = loadKeys('CLAUDE_API_KEY=sk-test-1\nFIREBASE_PRIVATE_KEY="x"\nexport EXA_API_KEY=\'e-2\'\nOTHER=1\n', target);
    expect(status).toEqual({ CLAUDE_API_KEY: 'present', EXA_API_KEY: 'present' });
    expect(Object.keys(target).sort()).toEqual(['CLAUDE_API_KEY', 'EXA_API_KEY']);
    expect(JSON.stringify(status)).not.toMatch(/sk-test|e-2/);
    expect(loadKeys('CLAUDE_API_KEY=\n', {})).toEqual({ CLAUDE_API_KEY: 'missing', EXA_API_KEY: 'missing' });
  });
  it('the fetch guard lets only the named hosts through', async () => {
    const target = { fetch: async () => 'ok' };
    const g = installFetchGuard(['api.anthropic.com', 'api.exa.ai'], target);
    expect(await target.fetch('https://api.anthropic.com/v1/messages')).toBe('ok');
    expect(await target.fetch('https://api.exa.ai/search')).toBe('ok');
    await expect(target.fetch('https://firestore.googleapis.com/v1/x')).rejects.toThrow(/refused/);
    expect([g.tally.allowed, g.tally.refused]).toEqual([2, ['firestore.googleapis.com']]);
    g.undo();
  });
});

describe('the blind packet (§5)', () => {
  it('carries no case id, type or key, and its key maps every packet number to a case', async () => {
    const records = [];
    for (const c of CASES) records.push((await runInvestigation(depsOf(), { caseRow: c, run: 1, mode: 'follow' })).record);
    const packet = blindPacketOf(records);
    expect(packet.key.map((k) => k.caseId).sort()).toEqual(CASES.map((c) => c.id).sort());
    for (const c of CASES) {
      expect(packet.text).not.toMatch(new RegExp(`\\b${c.id}\\b`));
      expect(packet.text).toContain(c.sentence);
    }
    expect(packet.text).not.toMatch(/clear_seller|buyer_trap|unplayable|false_premise|stale_premise|trap|seller/i);
    const order = packet.key.map((k) => k.caseId);
    expect(blindPacketOf([...records].reverse()).key.map((k) => k.caseId)).toEqual(order); // the seed fixes the order
  }, 60_000);
});
