// scripts/experiments/agent-evals/e2-research-exam/e2.wire.test.js
//
// E2 — THE REAL PATH, OFFLINE (prompt §7). The real run's own wiring — transport 'real': the route's Anthropic client
// (through the SDK seam) and exaClient.js's queryExa — driven through the fetch guard onto a stubbed network that answers
// as the two APIs answer. Its own file, so the route's model client is built here, by this file's first call.
//
//   - the model client is built BEFORE the guard is installed, and the guard still sees every model request;
//   - only api.anthropic.com and api.exa.ai are reached; a 529 is retried once, as the route allows, and both attempts
//     are recorded; the caps' ledger charges the answered usage, not the 529;
//   - the bytes on the wire are the bytes recorded (their SHA-256), for every model request and every search.

import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { createHash } from 'node:crypto';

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

const { default: handler } = await import('../../../../api/forge/shared-research.js');
const { resetUidRateLimits } = await import('../../../../api/_utils/sharedResearch/gate.js');
const { readInvestigation } = await import('../../../../api/_utils/sharedResearch/store.js');
const modelTurn = await import('../../../../api/_utils/sharedResearch/modelTurn.js');
const { makeSrFirestore } = await import('../../../../api/_utils/sharedResearch/__fixtures__/srFirestore.js');
const { seam, makeLedger, installFetchGuard, fakeModel, resetRecording, resetHalt, MODEL_HOST, SEARCH_HOST } = await import('./seams.mjs');
const { runInvestigation } = await import('./harness.mjs');
const { CAPS } = await import('./definitions.mjs');
const { RT_UID, RT_ITEMS, rtSeedDocs, OUTPUTS, rtIds } = await import('./routeTestFixture.mjs');

const sha = (s) => createHash('sha256').update(s).digest('hex');
const jsonResponse = (status, value) => new Response(JSON.stringify(value), { status, headers: { 'content-type': 'application/json' } });
const saved = { fetch: globalThis.fetch, CLAUDE_API_KEY: process.env.CLAUDE_API_KEY, EXA_API_KEY: process.env.EXA_API_KEY };
const restoreEnv = (k) => { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; };
afterEach(() => { globalThis.fetch = saved.fetch; restoreEnv('CLAUDE_API_KEY'); restoreEnv('EXA_API_KEY'); });
beforeEach(() => { resetHalt(); });

describe('the real path, offline (§7)', () => {
  it('the guard sees every request of a client built before it; a 529 is retried once; the ledger charges usage; wire bytes = recorded bytes', async () => {
    process.env.CLAUDE_API_KEY = 'e2-wire-test-not-a-key';
    process.env.EXA_API_KEY = 'e2-wire-test-not-a-key';
    seam.pricing = { costUsd: modelTurn.costUsd, MODEL_PRICES: modelTurn.MODEL_PRICES };
    seam.ledger = makeLedger(CAPS);
    seam.canSend = () => true;
    resetRecording();

    // the route's client is built now, before the guard: one turn through the fake transport (no network). The global
    // fetch then is a stub that throws, so a client that kept its construction-time fetch fails here, offline
    globalThis.fetch = async () => { throw new Error('test: the network before the guard was reached'); };
    seam.transport = fakeModel();
    await modelTurn.runTurn({ kind: 'frame', system: 's', user: 'u', schema: { type: 'object', properties: {}, additionalProperties: false } });
    resetRecording();
    seam.ledger = makeLedger(CAPS);

    // the network under the guard: the two APIs, answered as they answer; one 529 first
    const wire = [];
    const answers = [...OUTPUTS];
    let modelRequests = 0;
    globalThis.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : (input?.url ?? String(input));
      const { host, pathname } = new URL(url);
      wire.push({ host, pathname, body: init?.body });
      if (host === 'api.anthropic.com' && pathname === '/v1/messages') {
        modelRequests += 1;
        if (modelRequests === 1) return jsonResponse(529, { type: 'error', error: { type: 'overloaded_error', message: 'Overloaded' } });
        const sent = JSON.parse(init.body);
        return jsonResponse(200, {
          id: `msg_${modelRequests}`, type: 'message', role: 'assistant', model: sent.model,
          content: [{ type: 'text', text: JSON.stringify(answers.shift()) }], stop_reason: 'end_turn', stop_sequence: null,
          usage: { input_tokens: 900, output_tokens: 120 },
        });
      }
      if (host === 'api.exa.ai' && pathname === '/search') {
        return jsonResponse(200, { results: RT_ITEMS.map((it) => ({ url: it.url, title: it.title, publishedDate: it.publishedDate, highlights: it.highlights })), costDollars: { total: 0.005 }, searchType: 'auto', requestId: 'r' });
      }
      throw new Error(`test network: ${host}${pathname} is not stubbed`);
    };
    const guard = installFetchGuard([MODEL_HOST, SEARCH_HOST]);
    seam.transport = 'real';
    seam.searchTransport = 'real';
    let record;
    try {
      ({ record } = await runInvestigation(
        { handler, resetUidRateLimits, readInvestigation, makeDb: () => makeSrFirestore(rtSeedDocs()).db, mintId: rtIds(), canAct: () => null, uid: RT_UID },
        { caseRow: { id: 'X0', type: 'clear_seller', sentence: 'I want to play AI' }, run: 1, mode: 'follow' },
      ));
    } finally {
      guard.undo();
    }

    // the guard saw it all, and only the two hosts
    expect(guard.tally.refused).toEqual([]);
    expect(guard.tally.hosts).toEqual({ 'api.anthropic.com': 5, 'api.exa.ai': 3 });
    expect(guard.tally.allowed).toBe(8);
    expect(wire.map((w) => w.host)).toEqual(['api.anthropic.com', 'api.anthropic.com', 'api.exa.ai', 'api.anthropic.com', 'api.exa.ai', 'api.anthropic.com', 'api.exa.ai', 'api.anthropic.com']);

    // the investigation ran as the proof's fixture runs: the question, three steps, two taps, NVDA on the card
    expect(record.question).toMatchObject({ sent: true, status: 200 });
    expect(record.steps.map((s) => [s.goal, s.status, s.error])).toEqual([['verify_source', 200, null], ['map_segments', 200, null], ['find_names', 200, null]]);
    expect(record.final.thesis.parts.names.value).toEqual(['NVDA']);

    // the 529: retried once, both attempts recorded, the first not charged
    expect(record.question.sends).toHaveLength(2);
    expect(record.question.sends[0]).toMatchObject({ sent: true, error: expect.objectContaining({ status: 529 }), chargedUsd: null });
    expect(record.question.sends[1]).toMatchObject({ sent: true, error: null, usage: { input: 900, output: 120 } });
    const u = { input: 900, output: 120 };
    const expectedUsd = modelTurn.costUsd('claude-haiku-5-5', u) + 3 * modelTurn.costUsd('claude-sonnet-5-5', u);
    expect(seam.ledger.state.calls).toBe(5);
    expect(seam.ledger.state.searches).toBe(3);
    expect(seam.ledger.state.usd).toBeCloseTo(expectedUsd, 9);

    // the bytes on the wire are the bytes recorded
    const modelWire = wire.filter((w) => w.host === 'api.anthropic.com').map((w) => sha(w.body));
    expect(modelWire).toEqual(seam.sends.filter((s) => s.sent).map((s) => s.bodySha256));
    const searchWire = wire.filter((w) => w.host === 'api.exa.ai').map((w) => sha(w.body));
    expect(searchWire).toEqual(seam.searches.filter((s) => s.sent).map((s) => s.bodySha256));
    expect(new Set(modelWire).size).toBe(4); // the retry sends the same body again; four distinct turns
  });

  it('a model error with no status (no answer from the API) is charged its worst case; one with a status is not', async () => {
    process.env.CLAUDE_API_KEY = 'e2-wire-test-not-a-key';
    seam.pricing = { costUsd: modelTurn.costUsd, MODEL_PRICES: modelTurn.MODEL_PRICES };
    seam.ledger = makeLedger(CAPS);
    seam.canSend = () => true;
    resetRecording();
    let n = 0;
    globalThis.fetch = async () => { n += 1; if (n <= 2) throw new TypeError('fetch failed'); return jsonResponse(400, { type: 'error', error: { type: 'invalid_request_error', message: 'x' } }); };
    const guard = installFetchGuard([MODEL_HOST]);
    seam.transport = 'real';
    try {
      const a = await modelTurn.runTurn({ kind: 'frame', system: 's', user: 'u', schema: { type: 'object', properties: {}, additionalProperties: false } });
      expect(a).toMatchObject({ ok: false, reason: 'model_error_network', attempts: 2 });
      const b = await modelTurn.runTurn({ kind: 'frame', system: 's', user: 'u', schema: { type: 'object', properties: {}, additionalProperties: false } });
      expect(b).toMatchObject({ ok: false, reason: 'model_error_400', attempts: 1 });
    } finally {
      guard.undo();
    }
    expect(seam.sends.map((s) => [s.sent, s.error?.status ?? null, (s.error?.chargedUsd ?? 0) > 0])).toEqual([[true, null, true], [true, null, true], [true, 400, false]]);
    expect(seam.ledger.state.calls).toBe(3);
    expect(seam.ledger.state.usd).toBeCloseTo(2 * (Math.round(seam.sends[0].error.chargedUsd * 1e6) / 1e6), 9); // the ledger keeps micro-dollars
  });
});
