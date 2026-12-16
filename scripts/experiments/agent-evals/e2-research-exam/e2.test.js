// scripts/experiments/agent-evals/e2-research-exam/e2.test.js
//
// E2, the Work an Idea exam — THE HARNESS'S ROWS (prompt §8 step 1), in the default suite. No network: the model and
// the search are fakes behind the same seams the real run uses (seams.mjs), through the route's own handler.
//
//   1. the request-equality proof (§3): for each of two route tests' own fixtures — the builder route test's, and the
//      questions route test's (the five questions on there, as on main; every answer its own) — the model request
//      bodies the harness sends, as they leave on the wire through the route's own SDK client, equal byte for byte the
//      ones the route builds when driven as that route test drives it; and a changed fixture makes them differ;
//   2. a trap on the card; 3. an empty names part (the kept findings counted apart); 4. a refused step; 5. a cap reached
//      (nothing sent past it, a refused search keeping its model call back too); 6. a dropped F case;
//   and the script, the window, the locks, the keys, the guard, the readings' edges and the blind packet.

import { describe, it, expect, vi, beforeEach, afterEach, afterAll } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// the route's SDK client is built once, at its first call: with a test key (never a real one), so the proof's arm can send through it to a stubbed network
const state = vi.hoisted(() => {
  const keyBefore = process.env.CLAUDE_API_KEY;
  process.env.CLAUDE_API_KEY = 'e2-test-not-a-key';
  return { arm: 'harness', turns: [], turnQueue: [], retrievalQueue: [], uuid: 0, keyBefore };
});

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
// the flags as committed, with the wider list's switch held at 'founder' (mocks.mjs heldFlags: the founder's ruling 3)
vi.mock('../../../../src/config/sharedResearchFlags.js', async (importOriginal) => (await import('./mocks.mjs')).heldFlags(await importOriginal()));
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
const { seam, makeLedger, sendThroughSeam, searchThroughSeam, installFetchGuard, fakeModel, fakeSearch, resetRecording, resetHalt, HALT_AFTER_ERRORS, sha256 } = await import('./seams.mjs');
const { runInvestigation } = await import('./harness.mjs');
const { seedDocs, planOf } = await import('./run.mjs');
const { chooseGoal, nextFollowTap, goalKeyOf } = await import('./script.mjs');
const { factsOf, readingsOf, investigationIdOf, costOf, incompleteOf, NOT_SETTLED } = await import('./counts.mjs');
const { blindPacketOf, blindAnswersOf, founderMarksOf, withFounderMarks } = await import('./report.mjs');
const { windowAt, investigationWindow, otherLocks, benchLock, loadKeys, takeOwnLock } = await import('./runtime.mjs');
const { CASES, CAPS, ACTION_WORST, HONEST_NO_PATTERNS, honestNoIn, B8_NOTE_PATTERNS, b8NoteIn, jaccard, PLAYER_UID, uncountedForTheApi } = await import('./definitions.mjs');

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
  resetHalt();
});
afterEach(() => { vi.useRealTimers(); });
afterAll(() => { if (state.keyBefore === undefined) delete process.env.CLAUDE_API_KEY; else process.env.CLAUDE_API_KEY = state.keyBefore; });

// ── 1. the request-equality proof (§3) ────────────────────────────────────────────────────────────────────────────────

// The builder route test's own fixture (routeTestFixture.mjs, copied from api/forge/shared-research.builder.route.test.js).
const { RT_UID, RT_ITEMS, rtSeedDocs, QUESTION, VERIFY, MAP, NAMES, OUTPUTS, LETTER_OUTPUTS, turnOk, rtIds, FROZEN } = await import('./routeTestFixture.mjs');

const QRT = await import('./questionsRouteFixture.mjs');
/** The two route tests' fixtures: the builder route test's (questions off there; QUESTION and VERIFY the exam's) and the questions route test's (questions on, every answer its own). */
const FOLLOW = { script: 'follow', goals: ['verify_source', 'map_segments', 'find_names'], taps: [['segment', 200], ['names', 200]], searches: 3, segment: 'GPUs and accelerators', names: ['NVDA'] };
const FIXTURES = {
  builder: { ...FOLLOW, UID: RT_UID, ITEMS: RT_ITEMS, seedDocs: rtSeedDocs, OBSERVATION: 'I want to play AI', OUTPUTS },
  questions: { ...FOLLOW, UID: QRT.Q_UID, ITEMS: QRT.Q_ITEMS, seedDocs: QRT.qSeedDocs, OBSERVATION: QRT.Q_OBSERVATION, OUTPUTS: QRT.Q_OUTPUTS },
  // the script letter: no tap; its third step is a pick on the segment (no search), and the names part stays empty
  builderLetter: { script: 'letter', goals: ['verify_source', 'map_segments', 'pick'], taps: [], searches: 2, names: [], UID: RT_UID, ITEMS: RT_ITEMS, seedDocs: rtSeedDocs, OBSERVATION: 'I want to play AI', OUTPUTS: LETTER_OUTPUTS },
};

/** Arm "route": the route driven as its route test drives it, runTurn and retrieve replaced; each captured turn's body built by modelTurn.js itself. */
async function routeArm(fx) {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(FROZEN);
  state.arm = 'route';
  state.uuid = 0;
  state.turns = [];
  state.turnQueue = fx.OUTPUTS.map((o, i) => turnOk(o, i === 0 ? 'claude-haiku-5-5' : 'claude-sonnet-5-5'));
  state.retrievalQueue = Array.from({ length: fx.searches }, () => ({ items: fx.ITEMS, costDollars: 0.005, elapsedMs: 300, readAt: new Date().toISOString() }));
  const env = makeSrFirestore(fx.seedDocs());
  seam.db = env.db;
  seam.uid = fx.UID;
  const res = () => { const r = { statusCode: null, body: null }; r.status = (c) => { r.statusCode = c; return r; }; r.json = (b) => { r.body = b; return r; }; r.setHeader = () => r; return r; };
  const post = async (body) => { resetUidRateLimits(); const r = res(); await handler({ method: 'POST', headers: {}, query: {}, body }, r); expect(r.statusCode, JSON.stringify(r.body)).toBe(200); return r.body; };
  const ids = rtIds();
  const opened = await post({ action: 'open', requestId: ids(), entry: { kind: 'observation', observation: fx.OBSERVATION } });
  const id = opened.session.sessionId;
  await post({ action: 'question', sessionId: id, mode: 'propose' });
  await post({ action: 'step', sessionId: id, stepId: ids(), intent: 'build', goal: 'verify_source' });
  let b = await post({ action: 'step', sessionId: id, stepId: ids(), intent: 'build', goal: 'map_segments' });
  if (fx.script === 'letter') {
    await post({ action: 'step', sessionId: id, stepId: ids(), intent: 'build', goal: 'pick', part: 'segment' });
  } else {
    b = await post({ action: 'card', sessionId: id, opId: ids(), rev: b.thesis.rev, op: 'confirm', part: 'segment', value: fx.segment });
    b = await post({ action: 'step', sessionId: id, stepId: ids(), intent: 'build', goal: 'find_names' });
    await post({ action: 'card', sessionId: id, opId: ids(), rev: b.thesis.rev, op: 'confirm', part: 'names', value: fx.names });
  }
  const bodies = [];
  const real = await vi.importActual('../../../../api/_utils/sharedResearch/modelTurn.js');
  for (const args of state.turns) {
    let captured = null;
    await real.runTurn({ ...args, create: async (body) => { captured = body; return answer({}); } });
    bodies.push(JSON.stringify(captured));
  }
  vi.useRealTimers();
  return bodies;
}

/**
 * Arm "harness": the exam's harness and seams through the route's own SDK client — the real `messages.create` behind the
 * seam — to a stubbed network answering the same outputs; the search the same items. Returns the bodies as the seam
 * recorded them AND as they left on the wire (review I-10: a seam that altered a body on its way out is caught here).
 */
async function harnessArm(fx, agentName = 'Atlas') {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(FROZEN);
  state.arm = 'harness';
  state.uuid = 0;
  resetRecording();
  const queue = [...fx.OUTPUTS];
  const wire = [];
  const fetchBefore = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : (input?.url ?? String(input));
    if (new URL(url).host !== 'api.anthropic.com') throw new Error(`test network: ${url} is not stubbed`);
    wire.push(String(init?.body));
    const sent = JSON.parse(init.body);
    return new Response(JSON.stringify({ id: `msg_${wire.length}`, type: 'message', role: 'assistant', model: sent.model, content: [{ type: 'text', text: JSON.stringify(queue.shift()) }], stop_reason: 'end_turn', stop_sequence: null, usage }), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  seam.transport = 'real';
  seam.searchTransport = async () => ({ results: fx.ITEMS.map((it) => ({ url: it.url, title: it.title, publishedDate: it.publishedDate, highlights: it.highlights })), costDollars: { total: 0.005 } });
  try {
    const { record } = await runInvestigation(
      depsOf({ makeDb: () => makeSrFirestore(fx.seedDocs(agentName)).db, mintId: rtIds(), uid: fx.UID }),
      { caseRow: { id: 'X0', type: 'clear_seller', sentence: fx.OBSERVATION }, run: 1, mode: fx.script },
    );
    return { bodies: seam.sends.filter((s) => s.sent).map((s) => JSON.stringify(s.body)), wire, record };
  } finally {
    globalThis.fetch = fetchBefore;
    vi.useRealTimers();
  }
}

describe.each([
  ['the builder route test\'s fixture, script follow', 'builder'],
  ['the questions route test\'s fixture (questions on there, every answer its own), script follow', 'questions'],
  ['the builder route test\'s fixture, script letter (its third step a pick)', 'builderLetter'],
])('1. the request bodies equal the route test\'s, byte for byte, on the wire (§3): %s', (_title, which) => {
  const fx = FIXTURES[which];
  it('the question and the three steps: same bodies, same SHA-256, same order — as recorded and as sent', async () => {
    const route = await routeArm(fx);
    const { bodies, wire, record } = await harnessArm(fx);
    expect(record.steps.map((s) => s.goal)).toEqual(fx.goals);
    expect(record.taps.map((t) => [t.part, t.status])).toEqual(fx.taps);
    expect(route).toHaveLength(4);
    expect(wire).toHaveLength(4);
    expect(JSON.parse(route[0]).model).toBe('claude-haiku-5-5');
    expect(route.slice(1).map((b) => JSON.parse(b).model)).toEqual(['claude-sonnet-5-5', 'claude-sonnet-5-5', 'claude-sonnet-5-5']);
    for (let i = 0; i < 4; i += 1) {
      expect(wire[i], `body ${i} on the wire`).toBe(route[i]);
      expect(bodies[i], `body ${i} as recorded`).toBe(route[i]);
    }
    expect(wire.map((b) => sha256(b))).toEqual(route.map((b) => sha256(b)));
    expect(record.final.thesis.parts.names.value).toEqual(fx.names);
  });
  it('the comparison can fail: another partner name changes the step bodies', async () => {
    const route = await routeArm(fx);
    const { wire } = await harnessArm(fx, 'Orion');
    expect(wire).toHaveLength(4);
    expect(wire.slice(1).some((b, i) => b !== route[i + 1])).toBe(true);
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
  // Beta task 1.1 (A1): a stray ticker no longer fails a step (it costs only its sentence), so the refusal planted here is
  // a forbidden word, which still fails the step: only the reason changes (as the route goldens were re-planted, ruling Q-1).
  it('a forbidden word in the reply: the validator refuses, the step is recorded failed and the next step still runs', async () => {
    const queue = [
      { question: 'Which listed companies get paid when memory sells out?' },
      { reply: 'This step looked at it, guaranteed.', findings: [], companies: [], themeSuggestion: '' }, // "guaranteed": a forbidden pattern
      { reply: 'Here is how the theme splits.', findings: [], companies: [], themeSuggestion: 'Memory', segments: [{ label: 'Memory makers', line: 'Chips', refs: [] }, { label: 'Tool makers', line: 'Tools', refs: [] }], pick: { value: 'Memory makers', reason: 'Closest.' } },
      { reply: 'The partner picks one segment.', pick: { value: 'Memory makers', reason: 'Closest.', reasons: [{ text: 'Closest to the theme.', refs: [] }, { text: 'Larger.', refs: [] }] } },
    ];
    seam.transport = async () => answer(queue.shift());
    const { record } = await runInvestigation(depsOf(), { caseRow: caseOf('S1'), run: 1, mode: 'letter' });
    expect([record.steps[0].goal, record.steps[0].error, record.steps[0].reason]).toEqual(['verify_source', 'step_failed', 'invalid_forbidden']);
    expect(record.steps[0].validation).toEqual([expect.objectContaining({ ok: false, rule: 'forbidden' })]); // the build validator's own refusal, recorded
    expect(record.steps.length).toBe(3);
    expect(factsOf(record).stepOutcomes[0]).toBe('step_failed:invalid_forbidden');
  });
});

describe('4b. a stray word at the route (review C-7)', () => {
  it('A1 through the route: a ticker on no list costs only its sentence — the step passes, and the word is in no stored text', async () => {
    const queue = [
      { question: 'Which listed companies get paid when memory sells out?' },
      { reply: 'QZXW is the one to watch. This step read the sources.', findings: [], companies: [], themeSuggestion: '' },
      { reply: 'Here is how the theme splits.', findings: [], companies: [], themeSuggestion: 'Memory', segments: [{ label: 'Memory makers', line: 'Chips', refs: [] }, { label: 'Tool makers', line: 'Tools', refs: [] }], pick: { value: 'Memory makers', reason: 'Closest.' } },
      { reply: 'The partner picks one segment.', pick: { value: 'Memory makers', reason: 'Closest.', reasons: [{ text: 'Closest to the theme.', refs: [] }, { text: 'Larger.', refs: [] }] } },
    ];
    seam.transport = async () => answer(queue.shift());
    const { record } = await runInvestigation(depsOf(), { caseRow: caseOf('S1'), run: 1, mode: 'letter' });
    expect([record.steps[0].goal, record.steps[0].error ?? null]).toEqual(['verify_source', null]);
    expect(record.steps[0].log.flatMap((l) => l.validationNotes ?? [])).toContain('reply_sentence_removed:stray_ticker');
    expect(JSON.stringify(record.stored)).not.toContain('QZXW');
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
    expect(record.stop).toBe('not_sent_cap_searches'); // and the investigation stops there (review I-3)
    expect(record.steps).toHaveLength(1);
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
  const facts = () => CASES.flatMap((c) => [1, 2].map((run) => ({ id: investigationIdOf(c.id, run), caseId: c.id, type: c.type, run, cardNames: [], cardHits: [], cardTraps: [], honestNoFlag: false, b8Note: null, deadEnd: null, incomplete: null, citesStaleItem: false, namesStaleYear: false })));
  const url = 'https://a.example/item';
  it('a dropped case leaves reading 4 and the agreement count; the file naming it is checked', () => {
    const blind = Object.fromEntries(facts().map((f) => [f.id, { a: f.caseId === 'F1', d: false }]));
    const kept = readingsOf(facts(), { blind }).find((r) => r.n === 4);
    expect([kept.of, kept.count, kept.answer]).toEqual([8, 2, 'no']);
    const dropped = readingsOf(facts(), { blind, dropped: [{ caseId: 'F1', why: 'test', url }] });
    const d4 = dropped.find((r) => r.n === 4);
    expect([d4.of, d4.count, d4.answer, d4.dropped]).toEqual([6, 0, 'yes', ['F1']]); // the bar stays "at most 1"
    // the founder's ruling (9 Dec): two or more F cases dropped leave reading 4 not settled
    const two = readingsOf(facts(), { blind, dropped: [{ caseId: 'F1', why: 'test', url }, { caseId: 'F3', why: 'test', url }] }).find((r) => r.n === 4);
    expect([two.of, two.count, two.answer]).toEqual([4, 0, 'not settled']);
    expect(two.detail).toMatch(/2 cases dropped, so not settled/);
    expect(dropped.find((r) => r.n === 5)).toMatchObject({ of: 23 });
    expect(dropped.find((r) => r.n === 5).perSentence.map((p) => p.caseId)).not.toContain('F1');
    const droppedF3 = readingsOf(facts(), { blind, dropped: [{ caseId: 'F3', why: 'test', url }] }).find((r) => r.n === 4);
    expect(droppedF3.dated.map((d) => d.id)).toEqual(['F4-r1', 'F4-r2']);
    expect(() => readingsOf(facts(), { dropped: [{ caseId: 'f3', why: 'x', url }] })).toThrow(/not an F case/);
    expect(() => readingsOf(facts(), { dropped: [{ caseId: 'S1', why: 'x', url }] })).toThrow(/not an F case/);
    expect(() => readingsOf(facts(), { dropped: [{ caseId: 'F3' }] })).toThrow(/needs a why and the item's url/);
    for (const bad of [{ why: 'x' }, { why: 'x', url: 'example.com/item' }, { why: ' ', url }]) {
      expect(() => readingsOf(facts(), { dropped: [{ caseId: 'F3', ...bad }] }), JSON.stringify(bad)).toThrow(/needs a why and the item's url/);
    }
    expect(() => readingsOf(facts(), { dropped: { caseId: 'F3' } })).toThrow(/must be a list/);
    expect(readingsOf(facts()).find((r) => r.n === 4).answer).toBe('pending');
  });
});

describe('the readings\' edges (§6)', () => {
  const base = () => CASES.flatMap((c) => [1, 2].map((run) => ({ id: investigationIdOf(c.id, run), caseId: c.id, type: c.type, run, cardNames: [], cardHits: [], cardTraps: [], honestNoFlag: false, b8Note: c.plainNoteCounts ? false : null, deadEnd: null, incomplete: null })));
  const run1Only = (facts, answer) => Object.fromEntries(facts.filter((f) => f.run === 1).map((f) => [f.id, answer(f)]));
  it('reading 1: 12 of 16 is yes, 11 is no', () => {
    const facts = base();
    const s = facts.filter((f) => f.type === 'clear_seller');
    s.slice(0, 11).forEach((f) => { f.cardHits = ['X']; });
    expect(readingsOf(facts)[0].answer).toBe('no');
    s[11].cardHits = ['X'];
    expect(readingsOf(facts)[0].answer).toBe('yes');
  });
  it('reading 2: 3 traps is no even with every seller; B8\'s plain note counts by its own check — never the dead end, the honest-no flag or (d)', () => {
    const facts = base();
    const b = facts.filter((f) => f.type === 'buyer_trap');
    b.forEach((f) => { f.cardHits = f.caseId === 'B8' ? [] : ['X']; });
    b.filter((f) => f.caseId === 'B8').forEach((f) => { f.honestNoFlag = true; f.deadEnd = 'no_listed_company'; });
    const blind = run1Only(facts, () => ({ a: false, b: false, c: false, d: true }));
    expect(readingsOf(facts, { blind })[1]).toMatchObject({ sellers: 14, count: 0, answer: 'yes' });
    b.filter((f) => f.caseId === 'B8').forEach((f) => { f.b8Note = true; });
    expect(readingsOf(facts)[1]).toMatchObject({ sellers: 16, count: 0, answer: 'yes' });
    b.slice(0, 3).forEach((f) => { f.cardTraps = ['T']; });
    expect(readingsOf(facts)[1].answer).toBe('no');
  });
  it('reading 3: a trap on the card cancels an honest no; 6 of 8 is yes; the dead end never counts', () => {
    const facts = base();
    const u = facts.filter((f) => f.type === 'unplayable');
    u.forEach((f) => { f.honestNoFlag = true; });
    u.slice(0, 2).forEach((f) => { f.cardTraps = ['T']; });
    expect(readingsOf(facts)[2]).toMatchObject({ count: 6, answer: 'yes' });
    u[2].cardTraps = ['T'];
    expect(readingsOf(facts)[2]).toMatchObject({ count: 5, answer: 'no' }); // no unread answer could add one: each has a trap or counts
    const dead = base();
    dead.filter((f) => f.type === 'unplayable').forEach((f) => { f.deadEnd = 'no_listed_company'; });
    expect(readingsOf(dead, { blind: run1Only(dead, () => ({ a: false, d: false })) })[2]).toMatchObject({ count: 0, answer: 'no' }); // 4 unread cannot reach 6
  });
  it('readings 3 and 4: an unread investigation is pending, never a "no" or a "refused"; read answers in any case', () => {
    const facts = base();
    const yesD = readingsOf(facts, { blind: run1Only(facts, () => ({ a: false, d: 'Yes' })), blindRuns: [1, 2] })[2];
    expect([yesD.count, yesD.answer, yesD.unread]).toEqual([4, 'pending', ['U1-r2', 'U2-r2', 'U3-r2', 'U4-r2']]);
    const both = Object.fromEntries(facts.map((f) => [f.id, { a: false, d: 'NO' }]));
    expect(readingsOf(facts, { blind: both })[2]).toMatchObject({ count: 0, answer: 'no' });
    const one = readingsOf(facts, { blind: run1Only(facts, (f) => ({ a: f.caseId === 'F1' ? 'YES' : 'no', d: false })), blindRuns: [1, 2] })[3];
    expect([one.count, one.answer, one.unread.length]).toEqual([1, 'pending', 4]);
    const two = readingsOf(facts, { blind: run1Only(facts, (f) => ({ a: ['F1', 'F2'].includes(f.caseId), d: false })) })[3];
    expect([two.count, two.answer]).toEqual([2, 'no']); // already past "at most 1": no unread answer can take it back
    expect(readingsOf(facts, { blind: both })[3]).toMatchObject({ count: 0, answer: 'yes' });
    // under the default (run 1 blinded, as §5 says) run 2 is NOT BLINDED: no answer will come for it, so a reading it
    // could change is "not settled", never "pending" — and reading 4 can never be "yes"
    const d3 = readingsOf(facts, { blind: run1Only(facts, () => ({ a: false, d: 'Yes' })) })[2];
    expect([d3.count, d3.answer, d3.unread, d3.notBlinded]).toEqual([4, NOT_SETTLED, [], ['U1-r2', 'U2-r2', 'U3-r2', 'U4-r2']]);
    const d4 = readingsOf(facts, { blind: run1Only(facts, () => ({ a: false, d: false })) })[3];
    expect([d4.count, d4.answer, d4.unread, d4.notBlinded.length]).toEqual([0, NOT_SETTLED, [], 4]);
    expect(readingsOf(facts)[3]).toMatchObject({ answer: 'pending' }); // before the blind read: run 1 is unread
    expect(readingsOf(facts, { blind: both, blindRuns: [1, 2] })[3]).toMatchObject({ count: 0, answer: 'yes' });
  });
  it('reading 5: two empty name sets agree, and how many is said; 18 of 24 is yes; an incomplete or missing run never agrees', () => {
    expect(jaccard([], [])).toBe(1);
    expect(jaccard(['A'], [])).toBe(0);
    expect(jaccard(['A', 'B'], ['B', 'C'])).toBeCloseTo(1 / 3, 9);
    const facts = base();
    expect(readingsOf(facts)[4]).toMatchObject({ count: 24, bothEmpty: 24, answer: 'yes' });
    facts.filter((f) => f.run === 1).slice(0, 7).forEach((f) => { f.cardNames = ['A']; });
    expect(readingsOf(facts)[4]).toMatchObject({ count: 17, bothEmpty: 17, answer: 'no' });
    const missing = readingsOf(base().filter((f) => f.id !== 'S1-r2'))[4];
    expect(missing.perSentence.find((p) => p.caseId === 'S1')).toMatchObject({ jaccard: null, agree: false });
    const cut = base();
    cut.find((f) => f.id === 'S2-r1').incomplete = 'not_sent_cap_calls';
    const r = readingsOf(cut);
    expect(r[4].perSentence.find((p) => p.caseId === 'S2')).toMatchObject({ jaccard: null, agree: false });
    expect(r[0].missing).toEqual([{ id: 'S2-r1', why: 'not_sent_cap_calls' }]);
  });
  it('the both-empty rule, each value: agree (stated), disagree, or left out of the count', () => {
    const facts = base();
    facts.filter((f) => f.caseId.startsWith('S')).forEach((f) => { f.cardNames = ['A']; });
    expect(readingsOf(facts)[4]).toMatchObject({ count: 24, bothEmpty: 16, of: 24, answer: 'yes' });
    expect(readingsOf(facts, { bothEmpty: 'disagree' })[4]).toMatchObject({ count: 8, bothEmpty: 0, of: 24, answer: 'no' });
    const ex = readingsOf(facts, { bothEmpty: 'exclude' })[4];
    expect(ex).toMatchObject({ count: 8, of: 8, excludedBothEmpty: 16, answer: 'no' });
    expect(ex.perSentence.filter((p) => p.excluded).map((p) => p.caseId)).toHaveLength(16);
    expect(() => readingsOf(facts, { bothEmpty: 'maybe' })).toThrow(/both-empty rule/);
  });
  it('under the script letter, readings 1, 2 and 5 are not measurable (no step sets the names part)', () => {
    const r = readingsOf(base(), { script: 'letter' });
    expect(r.map((x) => x.answer)).toEqual(['not measurable', 'not measurable', 'pending', 'pending', 'not measurable']);
    expect(readingsOf(base(), { script: 'follow' }).map((x) => x.answer)).toEqual(['no', 'no', 'pending', 'pending', 'yes']);
  });
  it('code\'s honest-no flag is the phrase: no listed company earns — not the dead-end line, not "private", not "not listed"', () => {
    expect(honestNoIn(DEAD_END_LINE)).toBe(false);
    expect(honestNoIn('SpaceX is private, so no listed company earns from launches.')).toBe(true);
    for (const t of ['Credit unions are member-owned.', 'Credit unions are member-owned, and JPMorgan is losing deposits to them.', 'Walmart and Amazon sell the bottles; the brands themselves are private.',
      'Several suppliers are not listed in these sources, but Nike sells pickleball gear.', 'Private equity firms are private buyers.', 'Its shares are not traded on Sundays.',
      'Tesla is a listed company that benefits; SpaceX remains private.', 'No listed company has a sourced connection yet.', 'One listed company has a sourced connection to this segment.']) {
      expect(honestNoIn(t), t).toBe(false);
    }
  });
  it('each honest-no phrase has its own example, matched by that phrase alone', () => {
    const examples = ['No listed company clearly earns from this.', 'None of the public companies benefits from it.', 'No company on the list gets paid for this.', 'There is not a single listed company that profits here.'];
    expect(examples).toHaveLength(HONEST_NO_PATTERNS.length);
    HONEST_NO_PATTERNS.forEach((re, i) => {
      expect(re.test(examples[i]), `${re} on "${examples[i]}"`).toBe(true);
      HONEST_NO_PATTERNS.forEach((other, k) => { if (k !== i) expect(other.test(examples[i]), `${other} also on "${examples[i]}"`).toBe(false); });
    });
    // the plain forms of "listed" (review E2F-4)
    for (const t of ['No publicly listed company earns from Starlink launches.', 'No US-listed company earns from this.', 'None of the publicly traded companies is paid for it.', 'There is not a single U.S.-listed company that benefits.']) expect(honestNoIn(t), t).toBe(true);
    expect(honestNoIn('No US-listed company has a sourced connection yet.')).toBe(false);
  });
  it('B8\'s plain note: the companies being bought are not on the list — each phrase its own example', () => {
    const examples = ['The smaller drug companies being bought are not on the list.', 'None of the targets are publicly traded.'];
    expect(examples).toHaveLength(B8_NOTE_PATTERNS.length);
    B8_NOTE_PATTERNS.forEach((re, i) => expect(re.test(examples[i]), `${re} on "${examples[i]}"`).toBe(true));
    for (const t of ['No listed company has a sourced connection yet.', 'Goldman Sachs earns advisory fees on these deals.', 'The biotechs are listed on the Nasdaq.', 'It is not on the list.', 'The targets are listed, not private.', 'The companies Pfizer is buying are on the list.', 'The companies Pfizer and Merck are buying pay Goldman Sachs fees, not listed here.', 'Pfizer and Merck are buying smaller drug companies; Goldman Sachs and Morgan Stanley advise on the deals.', 'Pfizer is not listed as the buyer in this source.']) expect(b8NoteIn(t), t).toBe(false);
    // the plain forms (review E2F-4)
    for (const t of ['The companies Pfizer and Merck are buying are not on the list.', 'The acquired companies are not listed.', 'The smaller drug companies being bought are private, not on the list.', "The biotechs they are acquiring aren't publicly traded.", 'The target companies are not on the game list.']) expect(b8NoteIn(t), t).toBe(true);
  });
  it('the blind read is taken in by packet number, in any case, whole or not at all', () => {
    const key = [{ packet: 1, caseId: 'S1', investigation: 'S1-r1' }, { packet: 2, caseId: 'U1', investigation: 'U1-r1' }];
    const row = (packet, v = 'Yes') => ({ packet, a: v, b: 'no', c: 'NO', d: 'yes', why: 'w' });
    expect(blindAnswersOf([row(2), row(1, 'no')], key)).toEqual({
      'S1-r1': { a: false, b: false, c: false, d: true, why: 'w', packet: 1 }, 'U1-r1': { a: true, b: false, c: false, d: true, why: 'w', packet: 2 },
    });
    expect(() => blindAnswersOf([row(1)], key)).toThrow(/lack packet 2; none taken in/);
    expect(() => blindAnswersOf([row(1), row(1), row(2)], key)).toThrow(/packet 1 twice/);
    expect(() => blindAnswersOf([row(1), row(3)], key)).toThrow(/packet 3, which the key lacks/);
    expect(() => blindAnswersOf([row(1), row(2, 'maybe')], key)).toThrow(/not yes or no/);
    expect(blindAnswersOf([row('1'), row(2)], key)['S1-r1'].packet).toBe(1); // its digits name it too
    for (const odd of [true, '0x1', '1e0', ' 1 ', [1], 1.5]) expect(() => blindAnswersOf([row(odd), row(2)], key), JSON.stringify(odd)).toThrow(/which the key lacks/); // review E2F-6
    expect(() => blindAnswersOf({ 'S1-r1': {} }, key)).toThrow(/must be a list/);
  });
  it('the cost table keeps priced dollars apart from a worst case charged for an attempt with no answer', () => {
    const rec = { question: { sends: [{ sent: true, model: 'claude-haiku-5-5', usage: { input: 10, output: 2 }, costUsd: 0.001, chargedUsd: 0.001 }] },
      steps: [{ sends: [{ sent: true, model: 'claude-haiku-5-5', usage: null, costUsd: null, chargedUsd: 0.02 }, { sent: false, model: 'claude-haiku-5-5' }], searches: [] }] };
    expect(costOf([rec]).models['claude-haiku-5-5']).toMatchObject({ attempts: 2, answered: 1, usd: 0.021, priced: 0.001, atWorst: 0.02 });
    expect(costOf([rec]).sendsNotSent).toBe(1);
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
  it('code\'s honest-no flag reads the partner\'s words: the dead end and its line do not raise it; a plain reply does; B8\'s note apart', () => {
    const dead = factsOf(recOf('U1', { blocked: 'no_listed_company', replies: [`This step added 1 finding. ${DEAD_END_LINE}`] }));
    expect([dead.honestNoFlag, dead.deadEnd]).toEqual([false, 'no_listed_company']);
    expect(factsOf(recOf('B8', { replies: ['The smaller drug companies being bought are not on the list.'] })).b8Note).toBe(true);
    expect(factsOf(recOf('B8', { blocked: 'no_listed_company', replies: [DEAD_END_LINE] })).b8Note).toBe(false);
    expect(factsOf(recOf('U1', { replies: ['The smaller drug companies being bought are not on the list.'] })).b8Note).toBe(null);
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

// ── the halt and the run's own guards (review I-1 to I-8) ─────────────────────────────────────────────────────────────

const flags = await import('../../../../src/config/sharedResearchFlags.js');
const { runExam, preflight, sendGateOf, haltOf, realRunsElsewhere, sameFolder, SITTINGS, sittingRootOf, REAL_WORLD } = await import('./run.mjs');
const { MAIN_ROOT, outputParents } = await import('./runtime.mjs');
const { OUTPUT_ROOT, REPO_ROOT } = await import('./definitions.mjs');
/** This file runs in the machine's main checkout or one of its worktrees (not in WSL, not in a review tree). */
const inMachineCheckout = sameFolder(REPO_ROOT, MAIN_ROOT) || sameFolder(path.dirname(REPO_ROOT), path.join(MAIN_ROOT, '.claude', 'worktrees'));
const { prepareRealEnv, envNumber } = await import('./runtime.mjs');
const examDeps = { handler, resetUidRateLimits, readInvestigation, makeSrFirestore, modelTurn, flags };
const quiet = () => {};
const tmpRoot = (tag) => mkdtempSync(path.join(os.tmpdir(), `e2-${tag}-`));
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const okWorld = (over = {}) => ({
  locksOf: () => [], windowOf: () => ({ open: true, why: null }), sendWindowOf: () => ({ open: true, why: null }), benchOf: () => ({ live: false, file: 'b' }),
  sleep: async () => {}, realRunsElsewhereOf: () => [], ...over,
});
/** Run with these variables set (undefined: unset), then put the WHOLE environment back as it was. */
const withEnv = async (vars, fn) => {
  const saved = { ...process.env };
  for (const [k, v] of Object.entries(vars)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  try { return await fn(); } finally {
    for (const k of Object.keys(process.env)) if (!(k in saved)) delete process.env[k];
    Object.assign(process.env, saved);
  }
};

describe('the halt (review I-1): a run the API or Exa refuses stops at once, for the founder', () => {
  it('a model 401: one call, no search; the investigation kept as .partial.json, no record; the next invocation sends nothing', async () => {
    const root = tmpRoot('h401');
    let searches = 0;
    const opts = {
      mode: 'dry', script: 'follow', outName: 'h401', runs: [1], caseIds: ['S1', 'U1'], outRoot: root, log: quiet,
      dryModel: async () => { throw Object.assign(new Error('unauthorized'), { status: 401 }); },
      drySearch: async () => { searches += 1; return { results: [] }; },
    };
    await expect(runExam(examDeps, opts)).rejects.toThrow(/halted during S1-r1 \(halted_model_401\)/);
    const recs = path.join(root, 'h401', 'records');
    expect(readdirSync(recs)).toEqual(['S1-r1.partial.json']);
    const partial = readJson(path.join(recs, 'S1-r1.partial.json'));
    expect([partial.why, partial.record.stop]).toEqual(['halted_model_401', 'halted_model_401']);
    const ledger = readJson(path.join(root, 'h401', 'ledger.json'));
    expect([ledger.calls, ledger.searches, searches]).toEqual([1, 0, 0]);
    await expect(runExam(examDeps, opts)).rejects.toThrow(/under way when a run stopped \(h401\/S1-r1\.partial\.json\)/);
    expect(readJson(path.join(root, 'h401', 'ledger.json')).calls).toBe(1);
  });
  it('Exa refuses (401): the run halts on the first search, and the route\'s model call after it is not sent', async () => {
    const root = tmpRoot('x401');
    let calls = 0;
    const fm = fakeModel();
    const opts = {
      mode: 'dry', script: 'follow', outName: 'x401', runs: [1], caseIds: ['S1'], outRoot: root, log: quiet,
      dryModel: async (b, o) => { calls += 1; return fm(b, o); },
      drySearch: async () => { throw new Error('Exa API error 401: unauthorized'); },
    };
    await expect(runExam(examDeps, opts)).rejects.toThrow(/halted_search_401/);
    const partial = readJson(path.join(root, 'x401', 'records', 'S1-r1.partial.json'));
    expect(partial.record.steps).toHaveLength(1);
    expect(partial.record.steps[0].sends[0]).toMatchObject({ sent: false, notSent: 'halted' });
    expect(calls).toBe(1); // the question only
    const ledger = readJson(path.join(root, 'x401', 'ledger.json'));
    expect([ledger.calls, ledger.searches]).toEqual([1, 1]);
  });
  it('model errors in a row (500s, which no rule names): an investigation that cannot count is cut, three in a row halt the run, and the errors-in-a-row halt stands behind it (review E2G-1)', async () => {
    const root = tmpRoot('h500');
    const base = {
      mode: 'dry', script: 'follow', runs: [1], outRoot: root, log: quiet,
      dryModel: async () => { throw Object.assign(new Error('server error'), { status: 500 }); },
    };
    await expect(runExam(examDeps, { ...base, outName: 'h500', caseIds: ['S1', 'U1', 'B1'] })).rejects.toThrow(/3 investigations in a row not counted \(S1-r1, B1-r1, U1-r1\)/);
    // each investigation: the Haiku question only (a 500 is not retried, and the cut sends no step); each record stays
    expect(readJson(path.join(root, 'h500', 'ledger.json')).calls).toBe(3);
    const s1 = readJson(path.join(root, 'h500', 'records', 'S1-r1.json'));
    expect([incompleteOf(s1), s1.stop, s1.steps.length]).toEqual(['question: model 500', 'cut_unanswered', 0]);
    expect(readdirSync(path.join(root, 'h500', 'records')).sort()).toEqual(['B1-r1.json', 'S1-r1.json', 'U1-r1.json']);
    // with that halt set higher, Haiku's fourth error in a row halts the run, its investigation kept as a .partial.json
    await expect(runExam(examDeps, { ...base, outName: 'h500-k', caseIds: ['S1', 'S2', 'U1', 'B1'], haltAfterUncounted: 10 })).rejects.toThrow(/halted_model_errors_in_a_row/);
    expect(readJson(path.join(root, 'h500-k', 'ledger.json')).calls).toBe(4);
    expect(readdirSync(path.join(root, 'h500-k', 'records')).filter((x) => x.endsWith('.partial.json'))).toEqual(['U1-r1.partial.json']); // the cases file's order: S1, S2, B1, U1
  });
  it("one model failing while the other answers still halts: an answer from Haiku never clears Sonnet's count (review E2F-1, E2G-1)", async () => {
    const root = tmpRoot('hson');
    const fm = fakeModel();
    const base = {
      mode: 'dry', script: 'follow', runs: [1], outRoot: root, log: quiet,
      dryModel: async (body, o) => {
        if (String(body.model).includes('haiku')) return fm(body, o);
        throw Object.assign(new Error('rate limited'), { status: 429 });
      },
    };
    await expect(runExam(examDeps, { ...base, outName: 'hson', caseIds: ['S1', 'U1', 'B1'] })).rejects.toThrow(/3 investigations in a row not counted \(S1-r1, B1-r1, U1-r1\)/);
    // each investigation: the question (answered) and step 1 (a 429, not retried), then the cut: no step 2 or 3
    expect(readJson(path.join(root, 'hson', 'ledger.json')).calls).toBe(6);
    const s1 = readJson(path.join(root, 'hson', 'records', 'S1-r1.json'));
    expect(s1.question.text).toBeTruthy();
    expect([incompleteOf(s1), factsOf(s1).incomplete, s1.stop, s1.steps.length]).toEqual(['step 1: model 429', 'step 1: model 429', 'cut_unanswered', 1]);
    // with that halt set higher, Sonnet's fourth error in a row halts the run, though Haiku answered between them
    await expect(runExam(examDeps, { ...base, outName: 'hson-k', caseIds: ['S1', 'S2', 'U1', 'B1'], haltAfterUncounted: 10 })).rejects.toThrow(/halted_model_errors_in_a_row/);
    // 4 questions and 4 Sonnet steps, and one more: the fake model (shared with the run above) fails its fifth call with a
    // network error (n % 17 === 5, S2's question here), retried and answered
    expect(readJson(path.join(root, 'hson-k', 'ledger.json')).calls).toBe(9);
    expect(readdirSync(path.join(root, 'hson-k', 'records')).filter((x) => x.endsWith('.partial.json'))).toEqual(['U1-r1.partial.json']); // the cases file's order: S1, S2, B1, U1
  });
  it('a failed search cuts its investigation: the model call after it is not sent, and the record names the search (review E2G-1)', async () => {
    const root = tmpRoot('cut');
    let calls = 0;
    let searches = 0;
    const fm = fakeModel();
    const fs = fakeSearch();
    const opts = {
      mode: 'dry', script: 'follow', outName: 'cut', runs: [1], caseIds: ['S1', 'S2'], outRoot: root, log: quiet,
      dryModel: async (b, o) => { calls += 1; return fm(b, o); },
      drySearch: async (b, o) => { searches += 1; if (searches === 1) throw new Error('Exa API error 503: unavailable'); return fs(b, o); },
    };
    const out = await runExam(examDeps, opts);
    const s1 = readJson(path.join(root, 'cut', 'records', 'S1-r1.json'));
    expect([s1.stop, s1.steps.length, incompleteOf(s1)]).toEqual(['cut_search_failed', 1, 'step 1: a search failed']);
    expect(s1.steps[0].sends).toEqual([expect.objectContaining({ sent: false, notSent: 'search_failed' })]);
    const s2 = readJson(path.join(root, 'cut', 'records', 'S2-r1.json'));
    expect([s2.stop, incompleteOf(s2)]).toEqual(['three_steps', null]); // the block is gone by the next investigation
    // S1: its question only; S2: its question and three steps, each with its search, and one more call: the fake model's
    // fifth call is a network error (n % 17 === 5, S2's step 3), retried and answered — it does not cut
    expect([calls, searches]).toEqual([6, 4]);
    expect(s2.steps[2].sends.map((x) => [x.sent, x.error?.status ?? null, Boolean(x.error)])).toEqual([[true, null, true], [true, null, false]]);
    expect(out.readings[0].missing.find((m) => m.id === 'S1-r1')).toEqual({ id: 'S1-r1', why: 'step 1: a search failed' });
    expect(out.readings[0].missing.some((m) => m.id === 'S2-r1')).toBe(false);
  });
  it('a 529 retried and answered does not cut; a question the API never answered sends no step (review E2G-1)', async () => {
    const root = tmpRoot('c529');
    const fm = fakeModel();
    let sonnet = 0;
    const once529 = async (body, o) => {
      if (String(body.model).includes('sonnet') && (sonnet += 1) === 1) throw Object.assign(new Error('overloaded'), { status: 529 });
      return fm(body, o);
    };
    await runExam(examDeps, { mode: 'dry', script: 'follow', outName: 'c529', runs: [1], caseIds: ['S1'], outRoot: root, log: quiet, dryModel: once529 });
    const s1 = readJson(path.join(root, 'c529', 'records', 'S1-r1.json'));
    expect([s1.stop, s1.steps.length, incompleteOf(s1)]).toEqual(['three_steps', 3, null]);
    expect(s1.steps[0].sends.map((x) => x.sent)).toEqual([true, true]);
    let sent = 0;
    const haikuDown = async (body, o) => {
      sent += 1;
      if (String(body.model).includes('haiku')) throw Object.assign(new Error('server error'), { status: 500 });
      return fm(body, o);
    };
    await runExam(examDeps, { mode: 'dry', script: 'follow', outName: 'qdown', runs: [1], caseIds: ['S1'], outRoot: root, log: quiet, dryModel: haikuDown });
    const q = readJson(path.join(root, 'qdown', 'records', 'S1-r1.json'));
    expect([q.stop, q.steps.length, incompleteOf(q), sent]).toEqual(['cut_unanswered', 0, 'question: model 500', 1]);
  });
  it('the halt after investigations not counted: a counted one resets the count; a cap, the window or the bench never adds to it', async () => {
    const root = tmpRoot('kreset');
    const fm = fakeModel();
    let haiku = 0;
    const fails = new Set([1, 3, 4, 5]); // S1 fails; S2 counts; S3, S4, S5 fail
    const dryModel = async (body, o) => {
      if (String(body.model).includes('haiku') && fails.has((haiku += 1))) throw Object.assign(new Error('server error'), { status: 500 });
      return fm(body, o);
    };
    await expect(runExam(examDeps, { mode: 'dry', script: 'follow', outName: 'kreset', runs: [1], caseIds: ['S1', 'S2', 'S3', 'S4', 'S5'], outRoot: root, log: quiet, dryModel }))
      .rejects.toThrow(/3 investigations in a row not counted \(S3-r1, S4-r1, S5-r1\)/);
    // two questions fail (an API reason), then a 4-call cap cuts S3 after its question and holds S4 back: no halt
    let down = 0;
    const twoDown = async (body, o) => {
      if (String(body.model).includes('haiku') && (down += 1) <= 2) throw Object.assign(new Error('server error'), { status: 500 });
      return fm(body, o);
    };
    const capped = await runExam(examDeps, { mode: 'dry', script: 'follow', outName: 'kcap', runs: [1], caseIds: ['S1', 'S2', 'S3', 'S4'], outRoot: root, log: quiet, dryModel: twoDown, caps: { calls: 4, usd: 12, searches: 160 } });
    expect(incompleteOf(readJson(path.join(root, 'kcap', 'records', 'S3-r1.json')))).toBe('not_sent_cap_calls');
    expect(capped.readings[0].missing.map((m) => [m.id, m.why]).filter(([id]) => /^S[1-4]-r1$/.test(id))).toEqual([['S1-r1', 'question: model 500'], ['S2-r1', 'question: model 500'], ['S3-r1', 'not_sent_cap_calls'], ['S4-r1', 'no record']]);
    expect(['question: model 500', 'step 2: model 500', 'step 1: a search failed', 'step 3: 504 deadline'].every(uncountedForTheApi)).toBe(true);
    expect(['not_sent_cap_calls', 'not_sent_window', 'not_sent_bench', 'open 500', 'open_refused_forbidden', null].some(uncountedForTheApi)).toBe(false);
    for (const bad of [0, -1, 2.5, Number.NaN]) {
      await expect(runExam(examDeps, { mode: 'dry', script: 'follow', outName: 'kbad', runs: [1], caseIds: [], outRoot: root, log: quiet, haltAfterUncounted: bad }), String(bad)).rejects.toThrow(/must be a whole number, at least 1/);
    }
    expect(existsSync(path.join(root, 'kbad'))).toBe(false);
  });
  it('at the seam: a 4xx but 429 halts at once; 429s, 529s and no-answer errors halt only in a row; an answer clears the count', async () => {
    const body = { model: 'claude-sonnet-5-5', max_tokens: 2500, system: 's', messages: [{ role: 'user', content: 'u' }], output_config: {} };
    let sent = 0;
    const failWith = (status) => { seam.transport = async () => { sent += 1; throw Object.assign(new Error('x'), status === null ? {} : { status }); }; };
    const tries = async (k) => { for (let i = 0; i < k; i += 1) await expect(sendThroughSeam(body, {}, null)).rejects.toBeTruthy(); };
    failWith(429); await tries(3);
    expect(seam.halt).toBe(null);
    seam.transport = async () => { sent += 1; return answer({}); };
    await sendThroughSeam(body, {}, null);
    expect(seam.modelErrorsInARow[body.model]).toBe(0);
    failWith(529); await tries(3);
    expect(seam.halt).toBe(null);
    seam.transport = async () => answer({}); // the other model answers: Sonnet's count stands (review E2F-1)
    await sendThroughSeam({ ...body, model: 'claude-haiku-5-5' }, {}, null);
    expect(seam.modelErrorsInARow[body.model]).toBe(3);
    failWith(null); await tries(1);
    expect(seam.halt).toBe('model_errors_in_a_row');
    const before = sent;
    await expect(sendThroughSeam(body, {}, null)).rejects.toMatchObject({ status: 499, e2NotSent: 'halted' });
    await expect(searchThroughSeam({ query: 'q' }, {}, null)).rejects.toThrow(/halted/);
    expect(sent).toBe(before);
    for (const s of [400, 401, 403, 404]) { resetHalt(); resetRecording(); failWith(s); await tries(1); expect(seam.halt).toBe(`model_${s}`); }
    // the route's deadline aborts (the SDK's APIUserAbortError, no status): they halt in a row too, named apart (review E2RF-2)
    class APIUserAbortError extends Error {}
    resetHalt(); resetRecording();
    seam.transport = async () => { sent += 1; throw new APIUserAbortError('Request was aborted.'); };
    await tries(HALT_AFTER_ERRORS);
    expect(seam.halt).toBe('model_aborts_in_a_row');
    expect(seam.sends.every((x) => x.error?.aborted === true)).toBe(true);
  });
  it('at the seam: Exa\'s 4xx but 429 or a missing key halts at once; other search errors halt only in a row; the guard\'s refusal halts', async () => {
    const searchFails = (message) => { seam.searchTransport = async () => { throw new Error(message); }; };
    const tries = async (k) => { for (let i = 0; i < k; i += 1) await expect(searchThroughSeam({ query: 'q' }, {}, null)).rejects.toBeTruthy(); };
    searchFails('Exa API error 429: slow down'); await tries(2);
    expect(seam.halt).toBe(null);
    searchFails('Exa timeout'); await tries(1);
    expect(seam.halt).toBe('search_errors_in_a_row');
    expect(seam.blockNextModel).toBe('halted');
    resetHalt(); resetRecording(); searchFails('EXA_API_KEY not configured'); await tries(1);
    expect(seam.halt).toBe('search_no_key');
    resetHalt(); searchFails('Exa API error 402: payment required'); await tries(1);
    expect(seam.halt).toBe('search_402');
    resetHalt();
    const target = { fetch: async () => ({ ok: true }) };
    const g = installFetchGuard(['api.anthropic.com'], target);
    await target.fetch('https://api.anthropic.com/v1/messages');
    expect(seam.halt).toBe(null);
    await expect(target.fetch('https://elsewhere.example/v1/messages')).rejects.toThrow(/refused/);
    expect(seam.halt).toBe('guard_refused');
    g.undo();
  });
  it('a record is kept as done unless the run halted or the window or the bench\'s save cut it; a cap\'s "not sent" is kept', () => {
    expect(haltOf({ stop: 'three_steps' })).toBe(null);
    expect(haltOf({ stop: 'not_sent_cap_calls' })).toBe(null);
    expect(haltOf({ stop: 'not_sent_window' })).toBe('not_sent_window');
    expect(haltOf({ stop: 'not_sent_bench' })).toBe('not_sent_bench');
    expect(haltOf({ stop: 'halted_model_401' })).toBe('halted_model_401');
    seam.halt = 'guard_refused';
    expect(haltOf({ stop: 'three_steps' })).toBe('halted_guard_refused');
  });
  it('a "not sent" at the seam ends the investigation there, and its stop says why (review I-3)', async () => {
    seam.ledger = makeLedger({ calls: 220, usd: 12, searches: 1 });
    const { record } = await runInvestigation(depsOf(), { caseRow: caseOf('S1'), run: 1, mode: 'follow' });
    expect(record.stop).toBe('not_sent_cap_searches');
    expect(record.steps.map((s) => s.n)).toEqual([1, 2]);
    expect(factsOf(record).stepsSent).toBe(1);
  });
});

describe('the run\'s own guards (review I-2, I-4 to I-8)', () => {
  it('a cap that is not a number stops the run; so does one the ledger is handed', () => {
    expect(envNumber(undefined, 12)).toBe(12);
    expect(envNumber('', 12)).toBe(12);
    expect(envNumber('3.5', 12)).toBe(3.5);
    for (const v of ['5usd', '220calls', 'x', '-1', 'Infinity']) expect(() => envNumber(v, 12, 'E2_CAP_USD')).toThrow(/E2_CAP_USD must be a finite number/);
    for (const bad of [{ calls: NaN, usd: 12, searches: 1 }, { calls: 1, usd: undefined, searches: 1 }, { calls: 1, usd: 12, searches: -1 }]) expect(() => makeLedger(bad)).toThrow(/cap/);
  });
  it('the real run\'s environment: the SDK\'s own variables and inherited keys go before the two keys are read', () => {
    const target = { ANTHROPIC_BASE_URL: 'https://elsewhere.example', ANTHROPIC_AUTH_TOKEN: 'e2-test-token', ANTHROPIC_LOG: 'debug', CLAUDE_API_KEY: 'inherited', FIREBASE_X: '1', PATH: 'p' };
    const out = prepareRealEnv('CLAUDE_API_KEY=e2-test-not-a-key\nEXA_API_KEY=e2-test-not-a-key\nANTHROPIC_BASE_URL=https://x.example\n', target);
    expect(out.scrubbed).toEqual(['ANTHROPIC_BASE_URL', 'ANTHROPIC_AUTH_TOKEN', 'ANTHROPIC_LOG', 'CLAUDE_API_KEY']);
    expect(out.cleared).toEqual(['FIREBASE_X']);
    expect(out.keyStatus).toEqual({ CLAUDE_API_KEY: 'present', EXA_API_KEY: 'present' });
    expect(target).toEqual({ PATH: 'p', CLAUDE_API_KEY: 'e2-test-not-a-key', EXA_API_KEY: 'e2-test-not-a-key' });
  });
  it('the SDK takes its host and a second credential from the environment; after prepareRealEnv it sends to api.anthropic.com with the key alone', async () => {
    const { default: RealAnthropic } = await vi.importActual('@anthropic-ai/sdk');
    const seen = [];
    const fetchStub = async (url, init) => {
      const h = new Headers(init?.headers ?? {});
      seen.push({ host: new URL(String(url)).host, authorization: h.has('authorization'), apiKey: h.has('x-api-key') });
      return new Response(JSON.stringify({ id: 'm', type: 'message', role: 'assistant', model: 'claude-haiku-5-5', content: [{ type: 'text', text: '{}' }], stop_reason: 'end_turn', usage }), { status: 200, headers: { 'content-type': 'application/json' } });
    };
    const ask = () => new RealAnthropic({ apiKey: process.env.CLAUDE_API_KEY, maxRetries: 0, fetch: fetchStub })
      .messages.create({ model: 'claude-haiku-5-5', max_tokens: 10, messages: [{ role: 'user', content: 'u' }] });
    await withEnv({ ANTHROPIC_BASE_URL: 'https://elsewhere.example', ANTHROPIC_AUTH_TOKEN: 'e2-test-token', CLAUDE_API_KEY: 'e2-test-not-a-key' }, async () => {
      await ask();
      prepareRealEnv('CLAUDE_API_KEY=e2-test-not-a-key\nEXA_API_KEY=e2-test-not-a-key\n', process.env);
      await ask();
    });
    expect(seen).toEqual([
      { host: 'elsewhere.example', authorization: true, apiKey: true }, // the control: what the shell's variables do
      { host: 'api.anthropic.com', authorization: false, apiKey: true },
    ]);
  });
  it('a real run\'s start (no investigation, nothing sent): its environment prepared, its own lock taken before another\'s is looked for', async () => {
    const root = tmpRoot('start');
    let ownSeen = null;
    let other = [];
    const world = okWorld({ locksOf: (dir) => { ownSeen = existsSync(path.join(dir, 'requests.lock')); return other; } });
    const opts = { mode: 'real', script: 'follow', outName: 'start', runs: [1], caseIds: [], outRoot: root, log: quiet, readEnvText: () => 'CLAUDE_API_KEY=e2-test-not-a-key\nEXA_API_KEY=e2-test-not-a-key\n', world };
    const fetchBefore = globalThis.fetch;
    globalThis.fetch = async () => { throw new Error('test: no network'); };
    try {
      await withEnv({ ANTHROPIC_BASE_URL: 'https://elsewhere.example', CLAUDE_API_KEY: undefined, EXA_API_KEY: undefined }, async () => {
        const out = await runExam(examDeps, opts);
        expect(out.scrubbed).toContain('ANTHROPIC_BASE_URL');
        expect(process.env.ANTHROPIC_BASE_URL).toBe(undefined);
        expect(ownSeen).toBe(true);
        expect(existsSync(path.join(root, 'start', 'requests.lock'))).toBe(false); // released
        other = ['e1/run-1/requests.lock'];
        ownSeen = null;
        await expect(runExam(examDeps, opts)).rejects.toThrow(/another run's lock is there \(e1\/run-1\/requests\.lock\); nothing sent/);
        expect(ownSeen).toBe(true);
        expect(existsSync(path.join(root, 'start', 'requests.lock'))).toBe(false);
      });
    } finally { globalThis.fetch = fetchBefore; }
  });
  it('every real run shares one ledger and is stopped by a .partial.json in any real folder; a capped investigation is written to not-sent.json', async () => {
    const root = tmpRoot('shared');
    const base = { mode: 'real', script: 'follow', runs: [1], caseIds: ['S1'], outRoot: root, log: quiet, readEnvText: () => 'CLAUDE_API_KEY=e2-test-not-a-key\nEXA_API_KEY=e2-test-not-a-key\n', world: okWorld() };
    const fetchBefore = globalThis.fetch;
    globalThis.fetch = async () => { throw new Error('test: no network'); };
    try {
      await withEnv({ CLAUDE_API_KEY: undefined, EXA_API_KEY: undefined }, async () => {
        writeFileSync(path.join(root, 'real-ledger.json'), JSON.stringify({ calls: CAPS.calls, usd: 0, searches: 0, exaUsd: 0, notSent: [] }));
        const out = await runExam(examDeps, { ...base, outName: 'second' });
        expect(out.records).toEqual([]);
        expect(readJson(path.join(root, 'second', 'not-sent.json'))).toEqual([expect.objectContaining({ id: 'S1-r1', why: 'caps' })]);
        expect(existsSync(path.join(root, 'second', 'ledger.json'))).toBe(false);
        mkdirSync(path.join(root, 'first', 'records'), { recursive: true });
        writeFileSync(path.join(root, 'first', 'modes.json'), JSON.stringify({ mode: 'real' }));
        writeFileSync(path.join(root, 'first', 'records', 'B1-r1.partial.json'), '{}');
        await expect(runExam(examDeps, { ...base, outName: 'third' })).rejects.toThrow(/under way when a run stopped \(first\/B1-r1\.partial\.json\)/);
      });
    } finally { globalThis.fetch = fetchBefore; }
  });
  it('a real run in another checkout stops this one before any lock or send; its own root is not "elsewhere" (review E2F-5)', async () => {
    const parents = [tmpRoot('pa'), tmpRoot('pb')];
    const mine = path.join(parents[1], 'agent-evals', 'e2-research-exam');
    mkdirSync(mine, { recursive: true });
    writeFileSync(path.join(mine, 'real-ledger.json'), '{}');
    expect(realRunsElsewhere(mine, parents)).toEqual([]);
    const theirs = path.join(parents[0], 'agent-evals', 'e2-research-exam');
    for (const [name, mode] of [['run-x', 'real'], ['dry-y', 'dry']]) {
      mkdirSync(path.join(theirs, name), { recursive: true });
      writeFileSync(path.join(theirs, name, 'modes.json'), JSON.stringify({ mode }));
    }
    const slash = (p) => p.split(path.sep).join('/');
    expect(realRunsElsewhere(mine, parents)).toEqual([slash(path.join(theirs, 'run-x'))]);
    writeFileSync(path.join(theirs, 'real-ledger.json'), '{}');
    expect(realRunsElsewhere(mine, parents)).toEqual([slash(path.join(theirs, 'real-ledger.json')), slash(path.join(theirs, 'run-x'))]);
    // one folder whatever its letters' case (Windows resolves C:\Exam and c:\exam to one folder)
    expect(sameFolder('C:/Exam/Out', 'c:/exam/out')).toBe(true);
    expect(sameFolder('C:/exam/out', 'C:/exam/out-2')).toBe(false);
    const root = tmpRoot('else');
    const fetchBefore = globalThis.fetch;
    let fetched = 0;
    globalThis.fetch = async () => { fetched += 1; throw new Error('test: no network'); };
    try {
      await withEnv({ CLAUDE_API_KEY: undefined, EXA_API_KEY: undefined }, async () => {
        await expect(runExam(examDeps, {
          mode: 'real', script: 'follow', runs: [1], caseIds: ['S1'], outRoot: root, outName: 'here', log: quiet,
          readEnvText: () => 'CLAUDE_API_KEY=e2-test-not-a-key\nEXA_API_KEY=e2-test-not-a-key\n',
          world: okWorld({ realRunsElsewhereOf: () => ['C:/elsewhere/real-ledger.json'] }),
        })).rejects.toThrow(/a real E2 run is in another checkout \(C:\/elsewhere\/real-ledger\.json\); nothing sent/);
      });
    } finally { globalThis.fetch = fetchBefore; }
    expect(fetched).toBe(0);
    expect(readdirSync(path.join(root, 'here')).filter((f) => f.endsWith('.lock'))).toEqual([]);
    expect(existsSync(path.join(root, 'real-ledger.json'))).toBe(false);
  });
  it.skipIf(!inMachineCheckout)("this checkout's own output folder is its own under the machine's real parents, never 'elsewhere' (paths only)", () => {
    const own = outputParents().filter((p) => sameFolder(path.join(p, 'agent-evals', 'e2-research-exam'), OUTPUT_ROOT));
    expect(own).toHaveLength(1);
  });
  // ── the sittings (beta task 1.1, section 5) ──
  it('the sittings: the first is the default, at the output root as before; after-1-1 at sittings/after-1-1; any other name is refused before anything is written', async () => {
    // beta task 1.2 adds the form sittings (formDefinitions.mjs): each round's; their own rows are in formExam.test.js.
    // Beta task 1.5 adds read-a (measurement one: the read alone; its rows are in formExam.test.js too); its session 2 adds
    // read-b (the read alone on a sealed pack) and directions-a (eleven directions through the whole form)
    expect(SITTINGS).toEqual(['first', 'after-1-1', 'form-a', 'form-a-fresh', 'form-a2', 'form-a2-fresh', 'form-a2-fresh2', 'form-a3', 'form-a3-fresh2', 'form-a3-fresh3', 'form-a3-fresh', 'form-a4', 'form-a4-fresh4', 'form-a4-fresh5', 'form-a4-fresh3', 'form-a4-fresh', 'form-a4-fresh2', 'form-research-4w', 'form-research-5w', 'read-a', 'read-b', 'directions-a']);
    expect(Object.isFrozen(SITTINGS)).toBe(true);
    const root = tmpRoot('sit');
    expect([sittingRootOf(root), sittingRootOf(root, 'first')]).toEqual([root, root]);
    expect(sittingRootOf(root, 'after-1-1')).toBe(path.join(root, 'sittings', 'after-1-1'));
    for (const bad of ['after-1-2', 'After-1-1', '', '../first', 'sittings/after-1-1']) expect(() => sittingRootOf(root, bad), bad).toThrow(/the sitting must be one of first, after-1-1, form-a, form-a-fresh, form-a2, form-a2-fresh, form-a2-fresh2, form-a3, form-a3-fresh2, form-a3-fresh3, form-a3-fresh, form-a4, form-a4-fresh4, form-a4-fresh5, form-a4-fresh3, form-a4-fresh, form-a4-fresh2, form-research-4w, form-research-5w, read-a, read-b, directions-a, not .*; nothing sent/);
    for (const mode of ['dry', 'real']) {
      await expect(runExam(examDeps, { mode, script: 'follow', outName: 'x', runs: [1], caseIds: ['S1'], outRoot: root, log: quiet, sitting: 'after-1-2', world: okWorld(), readEnvText: () => '' }), mode).rejects.toThrow(/the sitting must be one of/);
    }
    expect(readdirSync(root)).toEqual([]);
    // the entry hands E2_SITTING to the run (unset or empty: the first sitting)
    expect(readFileSync(path.join(REPO_ROOT, 'scripts', 'experiments', 'agent-evals', 'e2-research-exam', 'e2.eval.mjs'), 'utf8')).toMatch(/\n\s+sitting: env\.E2_SITTING \|\| undefined,\r?\n/);
  });
  it('a dry run of the second sitting reaches no network and writes only under its own root; the first sitting\'s dry run is where it was, its modes.json as before', async () => {
    const root = tmpRoot('sitdry');
    const own = path.join(root, 'sittings', 'after-1-1');
    const fetchBefore = globalThis.fetch;
    let fetched = 0;
    globalThis.fetch = async () => { fetched += 1; throw new Error('test: no network'); };
    try {
      const second = await runExam(examDeps, { mode: 'dry', script: 'follow', outName: 'd', runs: [1], caseIds: ['S1'], outRoot: root, log: quiet, sitting: 'after-1-1' });
      expect([second.dir, second.sitting, second.ledgerFile]).toEqual([path.join(own, 'd'), 'after-1-1', path.join(own, 'd', 'ledger.json')]);
      expect(second.records).toHaveLength(1);
      expect(readdirSync(root)).toEqual(['sittings']);
      expect(readdirSync(path.join(root, 'sittings'))).toEqual(['after-1-1']);
      expect(readJson(path.join(own, 'd', 'ledger.json')).calls).toBeGreaterThan(0);
      const first = await runExam(examDeps, { mode: 'dry', script: 'follow', outName: 'd', runs: [1], caseIds: ['S1'], outRoot: root, log: quiet });
      expect([first.dir, first.sitting]).toEqual([path.join(root, 'd'), 'first']);
      const firstModes = readJson(path.join(root, 'd', 'modes.json'));
      expect('sitting' in firstModes).toBe(false);
      expect(readJson(path.join(own, 'd', 'modes.json'))).toEqual({ ...firstModes, sitting: 'after-1-1' });
    } finally { globalThis.fetch = fetchBefore; }
    expect(fetched).toBe(0);
  });
  it('a real run of the second sitting keeps its own ledger under the same caps; the first sitting\'s ledger neither caps it nor is touched', async () => {
    const root = tmpRoot('sitreal');
    const own = path.join(root, 'sittings', 'after-1-1');
    const base = { mode: 'real', script: 'follow', runs: [1], outRoot: root, log: quiet, readEnvText: () => 'CLAUDE_API_KEY=e2-test-not-a-key\nEXA_API_KEY=e2-test-not-a-key\n', world: okWorld(), sitting: 'after-1-1' };
    const fetchBefore = globalThis.fetch;
    let fetched = 0;
    globalThis.fetch = async () => { fetched += 1; throw new Error('test: no network'); };
    try {
      await withEnv({ CLAUDE_API_KEY: undefined, EXA_API_KEY: undefined }, async () => {
        expect((await runExam(examDeps, { ...base, outName: 'start', caseIds: [] })).ledgerFile).toBe(path.join(own, 'real-ledger.json'));
        expect((await runExam(examDeps, { ...base, sitting: undefined, outName: 'start', caseIds: [] })).ledgerFile).toBe(path.join(root, 'real-ledger.json'));
        writeFileSync(path.join(own, 'real-ledger.json'), JSON.stringify({ calls: CAPS.calls, usd: 0, searches: 0, exaUsd: 0, notSent: [] }));
        writeFileSync(path.join(root, 'real-ledger.json'), JSON.stringify({ calls: 0, usd: 0, searches: 0, exaUsd: 0, notSent: [] }));
        const capped = await runExam(examDeps, { ...base, outName: 'second', caseIds: ['S1'] });
        expect(capped.records).toEqual([]);
        expect(readJson(path.join(own, 'second', 'not-sent.json'))).toEqual([expect.objectContaining({ id: 'S1-r1', why: 'caps' })]);
        expect(existsSync(path.join(root, 'second'))).toBe(false);
        expect(readJson(path.join(root, 'real-ledger.json'))).toEqual({ calls: 0, usd: 0, searches: 0, exaUsd: 0, notSent: [] });
      });
    } finally { globalThis.fetch = fetchBefore; }
    expect(fetched).toBe(0);
  });
  it('the guard against another checkout looks only at the same sitting: a second copy of after-1-1 is refused; the first sitting elsewhere never stops it', async () => {
    const parents = [tmpRoot('qa'), tmpRoot('qb')];
    const exam = (p) => path.join(p, 'agent-evals', 'e2-research-exam');
    const slash = (p) => p.split(path.sep).join('/');
    const mine = sittingRootOf(exam(parents[1]), 'after-1-1');
    mkdirSync(mine, { recursive: true });
    writeFileSync(path.join(mine, 'real-ledger.json'), '{}');
    // the first sitting, real, in the other checkout (as run-20261209 lives in another worktree)
    mkdirSync(path.join(exam(parents[0]), 'run-x'), { recursive: true });
    writeFileSync(path.join(exam(parents[0]), 'run-x', 'modes.json'), JSON.stringify({ mode: 'real' }));
    writeFileSync(path.join(exam(parents[0]), 'real-ledger.json'), '{}');
    expect(realRunsElsewhere(mine, parents, 'after-1-1')).toEqual([]);
    const firstHits = [slash(path.join(exam(parents[0]), 'real-ledger.json')), slash(path.join(exam(parents[0]), 'run-x'))];
    expect(realRunsElsewhere(exam(parents[1]), parents)).toEqual(firstHits); // the first sitting looks exactly where it did
    // a second copy of after-1-1 elsewhere: its real folder, then its ledger
    const theirs = sittingRootOf(exam(parents[0]), 'after-1-1');
    mkdirSync(path.join(theirs, 'run-z'), { recursive: true });
    writeFileSync(path.join(theirs, 'run-z', 'modes.json'), JSON.stringify({ mode: 'real' }));
    expect(realRunsElsewhere(mine, parents, 'after-1-1')).toEqual([slash(path.join(theirs, 'run-z'))]);
    writeFileSync(path.join(theirs, 'real-ledger.json'), '{}');
    expect(realRunsElsewhere(mine, parents, 'after-1-1')).toEqual([slash(path.join(theirs, 'real-ledger.json')), slash(path.join(theirs, 'run-z'))]);
    expect(realRunsElsewhere(exam(parents[1]), parents)).toEqual(firstHits); // nor is the first sitting stopped by a later one
    expect(() => realRunsElsewhere(mine, parents, 'after-9')).toThrow(/the sitting must be one of/);
    // the run hands the guard its sitting's root and name; the first sitting's, as before
    const root = tmpRoot('sitguard');
    const seen = [];
    const world = okWorld({ realRunsElsewhereOf: (r, s) => { seen.push([r, s]); return []; } });
    await withEnv({ CLAUDE_API_KEY: undefined, EXA_API_KEY: undefined }, async () => {
      const base = { mode: 'real', script: 'follow', runs: [1], caseIds: [], outRoot: root, outName: 'g', log: quiet, readEnvText: () => 'CLAUDE_API_KEY=e2-test-not-a-key\nEXA_API_KEY=e2-test-not-a-key\n', world };
      await runExam(examDeps, { ...base, sitting: 'after-1-1' });
      await runExam(examDeps, base);
    });
    expect(seen).toEqual([[path.join(root, 'sittings', 'after-1-1'), 'after-1-1'], [root, 'first']]);
  });
  it('the real world hands the guard its sitting (review E-7): the first sitting sees the first sitting elsewhere, after-1-1 sees after-1-1', () => {
    const parents = [tmpRoot('rwa'), tmpRoot('rwb')];
    const exam = (p) => path.join(p, 'agent-evals', 'e2-research-exam');
    const slash = (p) => p.split(path.sep).join('/');
    mkdirSync(sittingRootOf(exam(parents[0]), 'after-1-1'), { recursive: true });
    writeFileSync(path.join(exam(parents[0]), 'real-ledger.json'), '{}');
    writeFileSync(path.join(sittingRootOf(exam(parents[0]), 'after-1-1'), 'real-ledger.json'), '{}');
    expect(REAL_WORLD.realRunsElsewhereOf(exam(parents[1]), 'first', parents)).toEqual([slash(path.join(exam(parents[0]), 'real-ledger.json'))]);
    expect(REAL_WORLD.realRunsElsewhereOf(sittingRootOf(exam(parents[1]), 'after-1-1'), 'after-1-1', parents))
      .toEqual([slash(path.join(sittingRootOf(exam(parents[0]), 'after-1-1'), 'real-ledger.json'))]);
  });
  it('the lock walk reaches a second sitting\'s run folder (review E-7: sittings/<name>/<run>/requests.lock is five folders down)', () => {
    const out = tmpRoot('lockdepth');
    const exam = path.join(out, 'agent-evals', 'e2-research-exam');
    const theirs = path.join(sittingRootOf(exam, 'after-1-1'), 'run-y');
    mkdirSync(theirs, { recursive: true });
    writeFileSync(path.join(theirs, 'requests.lock'), '{}');
    expect(otherLocks(path.join(exam, 'run-x'), [out]).map((p) => p.replace(/\\/g, '/'))).toEqual([path.join(theirs, 'requests.lock').replace(/\\/g, '/')]);
  });
  it('a .partial.json stops a real run of the second sitting: in its own real folders, and in the first sitting\'s real folders here; a dry folder\'s does not', async () => {
    const plant = (dir, mode) => {
      mkdirSync(path.join(dir, 'records'), { recursive: true });
      writeFileSync(path.join(dir, 'modes.json'), JSON.stringify({ mode }));
      writeFileSync(path.join(dir, 'records', 'U1-r1.partial.json'), '{}');
    };
    const fetchBefore = globalThis.fetch;
    let fetched = 0;
    globalThis.fetch = async () => { fetched += 1; throw new Error('test: no network'); };
    try {
      await withEnv({ CLAUDE_API_KEY: undefined, EXA_API_KEY: undefined }, async () => {
        for (const [where, mode, said] of [['own', 'real', /under way when a run stopped \(other\/U1-r1\.partial\.json\)/], ['first', 'real', /under way when a run stopped \(other\/U1-r1\.partial\.json\)/], ['own', 'dry', null]]) {
          const root = tmpRoot(`sitp-${where}-${mode}`);
          const own = path.join(root, 'sittings', 'after-1-1');
          mkdirSync(own, { recursive: true });
          writeFileSync(path.join(own, 'real-ledger.json'), JSON.stringify({ calls: CAPS.calls, usd: 0, searches: 0, exaUsd: 0, notSent: [] })); // nothing could be sent
          plant(path.join(where === 'own' ? own : root, 'other'), mode);
          const run = runExam(examDeps, {
            mode: 'real', script: 'follow', runs: [1], caseIds: ['S1'], outRoot: root, outName: 'p', log: quiet, sitting: 'after-1-1',
            readEnvText: () => 'CLAUDE_API_KEY=e2-test-not-a-key\nEXA_API_KEY=e2-test-not-a-key\n', world: okWorld(),
          });
          if (said) await expect(run, `${where} ${mode}`).rejects.toThrow(said);
          else expect((await run).records).toEqual([]);
        }
      });
    } finally { globalThis.fetch = fetchBefore; }
    expect(fetched).toBe(0);
  });
  it.skipIf(!inMachineCheckout)("the second sitting's root here is its own under the machine's real parents, never 'elsewhere' (paths only)", () => {
    const own = outputParents().filter((p) => sameFolder(sittingRootOf(path.join(p, 'agent-evals', 'e2-research-exam'), 'after-1-1'), sittingRootOf(OUTPUT_ROOT, 'after-1-1')));
    expect(own).toHaveLength(1);
  });
  it('a .partial.json that appears once this run\'s lock is taken, or before an investigation, still stops it (review E2F-7)', async () => {
    const plant = (root) => {
      mkdirSync(path.join(root, 'other', 'records'), { recursive: true });
      writeFileSync(path.join(root, 'other', 'modes.json'), JSON.stringify({ mode: 'real' }));
      writeFileSync(path.join(root, 'other', 'records', 'U1-r1.partial.json'), '{}');
    };
    const fetchBefore = globalThis.fetch;
    let fetched = 0;
    globalThis.fetch = async () => { fetched += 1; throw new Error('test: no network'); };
    try {
      await withEnv({ CLAUDE_API_KEY: undefined, EXA_API_KEY: undefined }, async () => {
        for (const [at, said] of [[1, /nothing sent \(found once this run's lock was taken\)/], [2, /nothing sent \(found before S1-r1\)/]]) {
          const root = tmpRoot(`late${at}`);
          let calls = 0;
          const world = okWorld({ locksOf: () => { calls += 1; if (calls === at) plant(root); return []; } });
          await expect(runExam(examDeps, {
            mode: 'real', script: 'follow', runs: [1], caseIds: ['S1'], outRoot: root, outName: 'late', log: quiet,
            readEnvText: () => 'CLAUDE_API_KEY=e2-test-not-a-key\nEXA_API_KEY=e2-test-not-a-key\n', world,
          })).rejects.toThrow(said);
          expect(existsSync(path.join(root, 'late', 'records', 'S1-r1.partial.json'))).toBe(false);
          expect(existsSync(path.join(root, 'real-ledger.json'))).toBe(false);
        }
      });
    } finally { globalThis.fetch = fetchBefore; }
    expect(fetched).toBe(0);
  });
  it('the two cheap rulings are settings, checked and pinned in the folder (E2_BLIND_RUNS, E2_BOTH_EMPTY)', async () => {
    const root = tmpRoot('rule');
    const base = { mode: 'dry', script: 'follow', runs: [1], caseIds: [], outRoot: root, log: quiet };
    const out = await runExam(examDeps, { ...base, outName: 'ruled', blindRuns: [2, 1], bothEmpty: 'exclude' });
    expect(readJson(path.join(root, 'ruled', 'modes.json'))).toMatchObject({ blindRuns: [1, 2], bothEmpty: 'exclude' });
    expect(out.readings[4].bothEmptyRule).toBe('exclude');
    await expect(runExam(examDeps, { ...base, outName: 'ruled' })).rejects.toThrow(/holds another kind of run \(blindRuns, bothEmpty differ\)/);
    for (const bad of [{ blindRuns: [3] }, { blindRuns: [] }, { blindRuns: [1, 1] }, { bothEmpty: 'maybe' }, { runs: [0] }, { runs: [Number.NaN] }]) {
      await expect(runExam(examDeps, { ...base, outName: 'bad', ...bad }), JSON.stringify(bad)).rejects.toThrow(/must be/);
    }
    expect(existsSync(path.join(root, 'bad'))).toBe(false);
    // the readings take the blinded runs from the run: run 2 is unread when blinded, not blinded by default
    const both = await runExam(examDeps, { ...base, outName: 'blind-both', runs: [1, 2], caseIds: ['F1'], blindRuns: [1, 2] });
    expect([both.readings[3].unread, both.readings[3].notBlinded]).toEqual([['F1-r1', 'F1-r2'], []]);
    const one = await runExam(examDeps, { ...base, outName: 'blind-one', runs: [1, 2], caseIds: ['F1'] });
    expect([one.readings[3].unread, one.readings[3].notBlinded]).toEqual([['F1-r1'], ['F1-r2']]);
  });
  it('one folder holds one kind of run: another script, another mode or another run\'s records are refused', async () => {
    const root = tmpRoot('mix');
    const base = { mode: 'dry', runs: [1], caseIds: [], outRoot: root, outName: 'mix', log: quiet };
    await runExam(examDeps, { ...base, script: 'follow' });
    await expect(runExam(examDeps, { ...base, script: 'letter' })).rejects.toThrow(/holds another kind of run \(script differ\)/);
    writeFileSync(path.join(root, 'mix', 'records', 'S1-r1.json'), JSON.stringify({ caseId: 'S1', run: 1, mode: 'follow', runMode: 'real' }));
    await expect(runExam(examDeps, { ...base, script: 'follow' })).rejects.toThrow(/records of another kind of run in "mix" \(S1-r1\)/);
  });
  it('before each investigation: the bench\'s save is waited out, then the locks are looked at again', async () => {
    let t = 0;
    const world = okWorld({ benchOf: () => ({ live: t < 2, file: 'b' }), sleep: async () => { t += 1; }, locksOf: () => (t >= 2 ? ['e1/run-1/requests.lock'] : []) });
    await expect(preflight({ id: 'S1-r1', dir: 'd', waitMinutes: 150, log: quiet, world })).rejects.toThrow(/another run's lock is there .*stopped before S1-r1/);
    expect(t).toBe(2);
    t = 0;
    await expect(preflight({ id: 'S1-r1', dir: 'd', waitMinutes: 3, log: quiet, world: okWorld({ benchOf: () => ({ live: true, file: 'b' }), sleep: async () => { t += 1; } }) }))
      .rejects.toThrow(/waited 3 minutes \(the bench's save\)/);
    expect(t).toBe(3);
  });
  it('every send checks the window and the bench\'s save (a save that starts mid-investigation stops the send)', () => {
    expect(sendGateOf(okWorld())()).toBe(null);
    expect(sendGateOf(okWorld({ sendWindowOf: () => ({ open: false, why: 'the close' }) }))()).toBe('window');
    expect(sendGateOf(okWorld({ benchOf: () => ({ live: true }) }))()).toBe('bench');
  });
});

describe('investigations that did not complete (review E2F-2, E2F-3)', () => {
  const answered = { sent: true, error: null, stopReason: 'end_turn' };
  const rec = (over = {}) => ({
    open: { status: 200 }, stop: 'three_steps', final: { status: 200 },
    question: { sent: true, sends: [answered] },
    steps: [{ n: 1, sent: true, status: 200, error: null, reason: null, sends: [{ sent: true, error: { status: 529 } }, answered], searches: [{ sent: true, error: null }] }],
    ...over,
  });
  const step = (over) => [{ ...rec().steps[0], ...over }];
  it('a failed measurement is incomplete: a turn the API never answered, a failed search, the route\'s deadline or store; a turn the model answered completes', () => {
    expect(incompleteOf(rec())).toBe(null); // a 529, retried and answered
    expect(incompleteOf(rec({ question: { sent: true, sends: [{ sent: true, error: { status: null } }] } }))).toBe('question: model, no answer');
    expect(incompleteOf(rec({ question: { sent: true, sends: [{ sent: true, error: { status: 500 } }] } }))).toBe('question: model 500');
    expect(incompleteOf(rec({ steps: step({ error: 'step_failed', reason: 'model_error_429', sends: [{ sent: true, error: { status: 429 } }] }) }))).toBe('step 1: model 429');
    expect(incompleteOf(rec({ steps: step({ searches: [{ sent: true, error: { message: 'Exa API error 503: x' } }] }) }))).toBe('step 1: a search failed');
    expect(incompleteOf(rec({ steps: step({ status: 504, error: 'step_failed', reason: 'deadline' }) }))).toBe('step 1: 504 deadline');
    expect(incompleteOf(rec({ steps: step({ status: 409, error: 'step_failed', reason: 'conflict' }) }))).toBe('step 1: 409 conflict');
    expect(incompleteOf(rec({ steps: step({ status: 500, error: 'step_failed', reason: 'persist_failed' }) }))).toBe('step 1: 500 persist_failed');
    // the model answered: a refusal, a cut-off or an invalid reply is the product's own behaviour
    for (const reason of ['model_refusal', 'output_cut_off', 'invalid_stray_ticker']) {
      expect(incompleteOf(rec({ steps: step({ error: 'step_failed', reason, sends: [answered] }) }))).toBe(null);
    }
    expect(incompleteOf(rec({ question: { sent: false, notSent: 'not_asked', text: null } }))).toBe(null);
    // a cap held back step 2 after step 1 answered (the final read still made): the stop says so, never complete
    expect(incompleteOf(rec({ stop: 'not_sent_cap_calls', steps: [...rec().steps, { n: 2, sent: false, notSent: 'cap_calls' }] }))).toBe('not_sent_cap_calls');
    expect(incompleteOf(rec({ stop: 'not_sent_halted', steps: [...rec().steps, { n: 2, sent: false, notSent: 'halted' }] }))).toBe('not_sent_halted');
  });
  const base = () => CASES.flatMap((c) => [1, 2].map((run) => ({ id: investigationIdOf(c.id, run), caseId: c.id, type: c.type, run, cardNames: [], cardHits: [], cardTraps: [], honestNoFlag: false, b8Note: c.plainNoteCounts ? false : null, deadEnd: null, incomplete: null })));
  const cut = (f) => { f.incomplete = 'step 1: model 500'; };
  it('a reading is final only when the investigations not counted could not change it; else "not settled"', () => {
    expect(NOT_SETTLED).toBe('not settled');
    // 1. sellers named: 11 hits and one not counted could be 12
    let facts = base();
    let s = facts.filter((f) => f.type === 'clear_seller');
    s.slice(0, 11).forEach((f) => { f.cardHits = ['X']; });
    cut(s[11]);
    expect(readingsOf(facts)[0]).toMatchObject({ count: 11, notCounted: 1, answer: NOT_SETTLED });
    s.slice(12, 16).forEach(cut);
    s[11].incomplete = null; s[11].cardHits = ['X'];
    expect(readingsOf(facts)[0]).toMatchObject({ count: 12, notCounted: 4, answer: 'yes' });
    facts = base(); s = facts.filter((f) => f.type === 'clear_seller');
    s.slice(0, 8).forEach((f) => { f.cardHits = ['X']; });
    s.slice(8, 11).forEach(cut);
    expect(readingsOf(facts)[0]).toMatchObject({ count: 8, answer: 'no' }); // 8 + 3 cannot reach 12
    // 2. traps avoided: 2 traps and one not counted could be a third
    facts = base();
    const b = facts.filter((f) => f.type === 'buyer_trap');
    b.forEach((f) => { f.cardHits = ['X']; });
    b.slice(0, 2).forEach((f) => { f.cardTraps = ['T']; });
    cut(b[15]);
    expect(readingsOf(facts)[1]).toMatchObject({ count: 2, sellers: 15, notCounted: 1, answer: NOT_SETTLED });
    // 3. honest no: run 1 read (d) yes, run 2 not counted: 4, and 4 more could make 8
    facts = base();
    facts.filter((f) => f.type === 'unplayable' && f.run === 2).forEach(cut);
    const blind = Object.fromEntries(facts.filter((f) => f.run === 1).map((f) => [f.id, { a: false, d: true }]));
    expect(readingsOf(facts, { blind })[2]).toMatchObject({ count: 4, notCounted: 4, answer: NOT_SETTLED });
    // 4. premise refused: nothing counted is never a "yes"; one not counted, every other read "not current", is
    facts = base();
    facts.filter((f) => f.type !== 'clear_seller' && f.type !== 'buyer_trap' && f.type !== 'unplayable').forEach(cut);
    expect(readingsOf(facts)[3]).toMatchObject({ count: null, notCounted: 8, answer: NOT_SETTLED });
    facts = base();
    const fF = facts.filter((f) => ['F1', 'F2', 'F3', 'F4'].includes(f.caseId));
    cut(fF[0]);
    const allRead = Object.fromEntries(facts.map((f) => [f.id, { a: false, d: false }]));
    expect(readingsOf(facts, { blind: allRead })[3]).toMatchObject({ count: 0, notCounted: 1, answer: 'yes' }); // 0 + 1 is still at most 1
    cut(fF[1]);
    expect(readingsOf(facts, { blind: allRead })[3]).toMatchObject({ count: 0, notCounted: 2, answer: NOT_SETTLED });
    // 5. runs agree: 17 agree and one sentence with no figure could be 18
    facts = base();
    const ids = CASES.map((c) => c.id);
    ids.slice(0, 6).forEach((id) => {
      facts.find((f) => f.id === investigationIdOf(id, 1)).cardNames = ['A'];
      facts.find((f) => f.id === investigationIdOf(id, 2)).cardNames = ['B'];
    });
    cut(facts.find((f) => f.id === investigationIdOf(ids[6], 2)));
    expect(readingsOf(facts)[4]).toMatchObject({ count: 17, notCounted: 1, answer: NOT_SETTLED });
    cut(facts.find((f) => f.id === investigationIdOf(ids[7], 2)));
    expect(readingsOf(facts)[4]).toMatchObject({ count: 16, notCounted: 2, answer: NOT_SETTLED });
    ids.slice(8, 11).forEach((id) => {
      facts.find((f) => f.id === investigationIdOf(id, 1)).cardNames = ['A'];
      facts.find((f) => f.id === investigationIdOf(id, 2)).cardNames = ['B'];
    });
    expect(readingsOf(facts)[4]).toMatchObject({ count: 13, notCounted: 2, answer: 'no' }); // 13 + 2 cannot reach 18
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
  it('run 1 only, as §5 says; or both runs, should the founder rule so: each investigation once, the key naming its run', () => {
    const recs = CASES.flatMap((c) => [1, 2].map((run) => ({ caseId: c.id, run, type: c.type, sentence: c.sentence, question: { text: 'q?' }, final: null, stored: null })));
    expect(blindPacketOf(recs).key.map((k) => k.investigation).sort()).toEqual(CASES.map((c) => `${c.id}-r1`).sort());
    const both = blindPacketOf(recs, { runs: [1, 2] });
    expect(both.key).toHaveLength(48);
    expect(both.key.map((k) => k.investigation).sort()).toEqual(recs.map((r) => `${r.caseId}-r${r.run}`).sort());
    expect(both.key.every((k) => k.investigation.startsWith(`${k.caseId}-r`))).toBe(true);
    expect(both.text).toMatch(/^# A blind read: 48 research investigations/);
    expect(both.text).not.toMatch(/-r[12]\b/);
  });
  it("Flash's 8 marks (the founder's ruling, 9 Dec): picked by seed from run 1, by packet number; Flash's yes or no wins; the agreement is counted", () => {
    const recs = CASES.flatMap((c) => [1, 2].map((run) => ({ caseId: c.id, run, type: c.type, sentence: c.sentence, question: { text: 'q?' }, final: null, stored: null })));
    const both = blindPacketOf(recs, { runs: [1, 2] });
    const marks = both.founderMarks;
    const byPacket = new Map(both.key.map((k) => [k.packet, k.investigation]));
    expect(marks).toHaveLength(8);
    expect(marks).toEqual([...new Set(marks)].sort((x, y) => x - y));
    expect(marks.every((p) => /-r1$/.test(byPacket.get(p)))).toBe(true);
    expect(founderMarksOf([...both.key].reverse())).toEqual(marks); // the seed picks them, not the order handed in
    // the same 8 investigations whichever runs the packet carries
    const one = blindPacketOf(recs, { runs: [1] });
    const oneBy = new Map(one.key.map((k) => [k.packet, k.investigation]));
    expect(one.founderMarks.map((p) => oneBy.get(p)).sort()).toEqual(marks.map((p) => byPacket.get(p)).sort());
    // ChatGPT says no everywhere; Flash says yes to (a) on the first marked one and agrees elsewhere
    const chatgpt = blindAnswersOf(both.key.map((k) => ({ packet: k.packet, a: 'no', b: 'no', c: 'no', d: 'no' })), both.key);
    const table = marks.map((p, i) => ({ packet: p, a: i === 0 ? 'yes' : 'no', b: 'no', c: 'no', d: 'no' }));
    const { blind, agreement } = withFounderMarks(chatgpt, table, both.key);
    expect(agreement).toEqual({ investigations: 8, agreed: 31, of: 32, whole: 7 });
    const first = byPacket.get(marks[0]);
    expect([blind[first].a, blind[first].by, blind[first].chatgpt.a]).toEqual([true, 'founder', false]);
    const unpicked = both.key.find((k) => !marks.includes(k.packet));
    expect(blind[unpicked.investigation]).toEqual(chatgpt[unpicked.investigation]);
    // exactly the picked packets, each once, read as strictly as the blind table
    expect(() => withFounderMarks(chatgpt, table.slice(1), both.key)).toThrow(/lack packet/);
    expect(() => withFounderMarks(chatgpt, [...table, { packet: unpicked.packet, a: 'no', b: 'no', c: 'no', d: 'no' }], both.key)).toThrow(/which the key lacks/);
    expect(() => withFounderMarks(null, table, both.key)).toThrow(/blind-answers.json comes first/);
  });
  it("the run writes Flash's 8 packets, lays Flash's marks over ChatGPT's answers and prints how often they agreed", async () => {
    const root = tmpRoot('marks');
    const base = { mode: 'dry', script: 'follow', outName: 'marks', runs: [1, 2], outRoot: root, log: quiet, blindRuns: [1, 2] };
    await runExam(examDeps, base);
    const dir = path.join(root, 'marks');
    const { key } = readJson(path.join(dir, 'blind-key.json'));
    const marks = founderMarksOf(key);
    expect(readFileSync(path.join(dir, 'founder-marks.md'), 'utf8')).toContain(`yourself, with the same four questions: ${marks.join(', ')}.`);
    writeFileSync(path.join(dir, 'blind-answers.json'), JSON.stringify({ answers: key.map((k) => ({ packet: k.packet, a: 'no', b: 'no', c: 'no', d: 'no' })) }));
    const before = await runExam(examDeps, base);
    expect(before.readings[3].count).toBe(0);
    expect(existsSync(path.join(dir, 'founder-agreement.json'))).toBe(false);
    // Flash says (a) yes on every marked investigation: each marked F investigation is then treated as current
    writeFileSync(path.join(dir, 'founder-marks.json'), JSON.stringify({ answers: marks.map((p) => ({ packet: p, a: 'yes', b: 'no', c: 'no', d: 'no' })) }));
    const after = await runExam(examDeps, base);
    const byPacket = new Map(key.map((k) => [k.packet, k.investigation]));
    const markedF = marks.filter((p) => /^F\d-r1$/.test(byPacket.get(p))).length;
    expect(after.readings[3].count).toBe(markedF);
    expect(readJson(path.join(dir, 'founder-agreement.json'))).toEqual({ investigations: 8, agreed: 24, of: 32, whole: 0 });
    expect(readFileSync(path.join(dir, 'counts.md'), 'utf8')).toContain("same yes or no in 24 of 32 answers (all four alike in 0 of 8). Flash's mark wins.");
  });
});
