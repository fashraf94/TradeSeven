// scripts/experiments/offered-directions-run/offeredRun.real.test.js
//
// Offered directions (pilot build S2), the run stop — THE HARNESS IN REAL MODE, THROUGH THE ROUTE'S OWN HANDLER, WITH THE
// MODEL SDK'S OWN CLIENT AND THE SEARCH CLIENT'S OWN CODE, ON A STUBBED NETWORK. Everything a real run uses is the real
// thing here but the network itself: the route, the SDK's client (its request building, its retry rule, its reading of
// an answer), the search client, the cap, the guard, the lock, the pages.
//
// NOTHING LEAVES THE PROCESS. The process's fetch is a stub for the whole of this file, put in place before any module
// of the route or the SDK is loaded, so a fetch kept at load time, or when a client is built, is the stub too. IT IS
// NEVER PUT BACK: this file keeps no hold of the fetch it found, so a run still under way after a row timed out finds
// the stub and nothing else. The two keys in the process are made up for this file.
//
// What these rows hold, which no dry run can:
//   · a real-mode form runs whole through the route: the read, the search and the area step each make ONE request for
//     one cap check, to their own host, through the guard, with no redirect followed, and each is charged what its
//     answer said
//   · the model client never retries by itself: answered 529 it asks once, where the SDK's own client, left to
//     itself, asks again; and a search the vendor refuses is asked once for each cap check too
//   · the made-up keys go out on the requests, and are in no file the run writes and no line it prints: also when a
//     vendor sends one back in its refusal, across the place where the search client cuts the vendor's answer short
//
// The module mocks are offered.run.mjs's, declared again here (the test runner hoists them per file), and this file's
// own: the folder real runs are made under may be a temporary one.

import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, beforeEach, describe, it, expect, vi } from 'vitest';

// the network, for the whole file: every request is kept, and answered by the row's own `answer`
const net = vi.hoisted(() => {
  const state = { reached: [], answer: null, stub: null };
  state.stub = async (url, init = {}) => {
    const call = {
      url: typeof url === 'string' ? url : String(url?.url ?? url),
      redirect: init.redirect ?? null,
      key: new Headers(init.headers ?? {}).get('x-api-key'),
      body: typeof init.body === 'string' ? JSON.parse(init.body) : null,
    };
    state.reached.push(call);
    if (!state.answer) throw new Error('the stubbed network was asked with no answer set');
    return state.answer(call);
  };
  globalThis.fetch = state.stub;
  return state;
});

vi.mock('../../../api/_utils/callRecords/mode.js', async () => (await import('./mocks.mjs')).gateAllowlist());
vi.mock('../../../api/_utils/hypothesisRecords/gate.js', async () => (await import('./mocks.mjs')).gateIdeaRecords());
vi.mock('../../../api/_utils/security.js', async () => (await import('./mocks.mjs')).gateSecurity());
vi.mock('../../../api/_utils/authMiddleware.js', async () => (await import('./mocks.mjs')).auth());
vi.mock('../../../api/_utils/firebaseAdmin.js', async () => (await import('./mocks.mjs')).store());
vi.mock('../../../api/_utils/shadowLogger.js', async () => (await import('./mocks.mjs')).shadowLog());
vi.mock('@vercel/functions', async () => (await import('./mocks.mjs')).vercelFunctions());
vi.mock('@anthropic-ai/sdk', async (importOriginal) => (await import('./mocks.mjs')).anthropicSdk(await importOriginal()));
vi.mock('../../../api/helpers/exaClient.js', async (importOriginal) => (await import('./mocks.mjs')).exaClient(await importOriginal()));
vi.mock('../../../src/config/sharedResearchFlags.js', async (importOriginal) => (await import('./mocks.mjs')).formFlags(await importOriginal()));
vi.mock('../../../api/_utils/sharedResearch/formMarket.js', async () => (await import('./mocks.mjs')).formMarket());
// this file's own: these rows name a temporary folder as the one real runs are made under. The real one still counts
const rowsOwn = vi.hoisted(() => ({ runsFolder: null }));
vi.mock('./runtime.mjs', async (importOriginal) => {
  const real = await importOriginal();
  return { ...real, underTheRunsFolder: (dir) => real.underTheRunsFolder(dir) || (rowsOwn.runsFolder !== null && real.underTheRunsFolder(dir, rowsOwn.runsFolder)) };
});

const { runOffered, seedDocsOf } = await import('./run.mjs');
const { fakeModel } = await import('./fakes.mjs');
const { LEDGER_FILE, prepareEnv } = await import('./runtime.mjs');
const { CAP_USD, MODEL_HOST, SEARCH_HOST, makeLedger, resetRun, seam } = await import('./seams.mjs');

// no inherited key and no database setting in this process; then the two keys, made up for this file. The route's model
// client and the search client each read theirs from the process, as in a real run
prepareEnv(null);
const MODEL_KEY = 'sk-made-up-key-for-the-stubbed-network-01';
const SEARCH_KEY = 'exa-made-up-key-for-the-stubbed-network-02';
process.env.CLAUDE_API_KEY = MODEL_KEY;
process.env.EXA_API_KEY = SEARCH_KEY;

const { default: handler } = await import('../../../api/forge/shared-research.js');
const { resetUidRateLimits } = await import('../../../api/_utils/sharedResearch/gate.js');
const { SESSIONS_COLLECTION } = await import('../../../api/_utils/sharedResearch/session.js');
const { formStepKindOf } = await import('../../../api/_utils/sharedResearch/form.js');
const { MODEL_PRICES } = await import('../../../api/_utils/sharedResearch/modelTurn.js');
const { makeSrFirestore } = await import('../../../api/_utils/sharedResearch/__fixtures__/srFirestore.js');
const { gameUniverse } = await import('../../../api/_utils/sharedResearch/companies.js');
const { GAME_COMPANY_NAMES } = await import('../../../api/_utils/sharedResearch/gameCompanyNames.js');
const { CATALOGUE } = await import('../../../api/_utils/offeredDirections/lines.js');
const { CATALOGUE_VERSION } = await import('../../../api/_utils/offeredDirections/catalogue.js');
const { default: SeamedClient } = await import('@anthropic-ai/sdk');

const deps = {
  handler, resetUidRateLimits, makeDb: () => makeSrFirestore(seedDocsOf(GAME_COMPANY_NAMES)).db, sessionsCollection: SESSIONS_COLLECTION, prices: MODEL_PRICES,
  entries: CATALOGUE.map((e) => ({ id: e.id, text: e.text })), catalogueVersion: CATALOGUE_VERSION, gameHas: (s) => gameUniverse.has(s), idOf: randomUUID, nextStepKindOf: formStepKindOf,
};
let root; // this file's own temporary folder
let n = 0;
/** A new, empty runs' folder of a row's own, named as the one real runs are made under for the length of the row. */
const runsFolder = () => { n += 1; const dir = path.join(root, `runs-${n}`); mkdirSync(dir); rowsOwn.runsFolder = dir; return dir; };
const realRun = (over) => runOffered(deps, { mode: 'real', founderSaidGo: true, capUsd: 8, textIds: ['card-payments'], runs: [1], log: () => {}, ...over });
const everyTextIn = (dir) => readdirSync(dir, { recursive: true }).map((p) => path.join(dir, String(p))).filter((f) => statSync(f).isFile()).map((f) => readFileSync(f, 'utf8')).join('\n');
const hostOf = (call) => new URL(call.url).host;
const to = (host) => net.reached.filter((c) => hostOf(c) === host);

const json = (status, value, headers = {}) => new Response(JSON.stringify(value), { status, headers: { 'content-type': 'application/json', ...headers } });
const SEARCH_CHARGE_USD = 0.004;
const modelAnswer = fakeModel({ textOf: () => seam.text });
/** The network as the two vendors would answer it: the made-up model's answer to the request's own body, and an empty search with its charge. */
const vendors = async (call) => (hostOf(call) === MODEL_HOST ? json(200, await modelAnswer(call.body)) : json(200, { results: [], costDollars: { total: SEARCH_CHARGE_USD } }));
/** The model API's "overloaded", which the SDK's own client asks again after: here it may do so one millisecond later. */
const overloaded = () => json(529, { type: 'error', error: { type: 'overloaded_error', message: 'Overloaded' } }, { 'retry-after-ms': '1' });

beforeAll(() => { root = mkdtempSync(path.join(os.tmpdir(), 'offered-run-real-rows-')); });
afterAll(() => {
  rmSync(root, { recursive: true, force: true });
  delete process.env.CLAUDE_API_KEY;
  delete process.env.EXA_API_KEY;
});
beforeEach(() => { net.reached.length = 0; net.answer = null; rowsOwn.runsFolder = null; });
// whatever a row did, the process's fetch is the stub again when it ends: the guard came off, and nothing put the network back
afterEach(() => { expect(globalThis.fetch).toBe(net.stub); });

describe('a real-mode run through the route\'s own handler, on a stubbed network', () => {
  it('a form runs whole: the read, the search and the area step each make one request for one cap check, to their own host, with no redirect followed', async () => {
    net.answer = vendors;
    const mine = runsFolder();
    const lines = [];
    const out = await realRun({ parent: mine, name: 'real-1', log: (line) => lines.push(line) });
    expect(out.records.map((r) => [r.id, r.run, r.stop])).toEqual([['card-payments', 1, 'after_area_step']]);
    expect(net.reached.map((c) => [hostOf(c), new URL(c.url).pathname, c.redirect])).toEqual([
      [MODEL_HOST, '/v1/messages', 'error'], [SEARCH_HOST, '/search', 'error'], [MODEL_HOST, '/v1/messages', 'error'],
    ]);
    // one request for each cap check that sent: the guard let through exactly what the ledger counted, and refused none
    expect(out.guard).toMatchObject({ allowed: 3, refused: [] });
    expect(out.ledger).toMatchObject({ calls: 2, searches: 1, notSent: [], spentBeforeMicros: 0 });
    expect(out.halt).toBeNull();
    // each call is charged what its answer said: the model's own token counts at the app's prices, the search's own charge
    const tokensIn = (body) => Math.ceil(Buffer.byteLength(JSON.stringify(body), 'utf8') / 4);
    const charged = to(MODEL_HOST).map((c) => Math.round(tokensIn(c.body) * MODEL_PRICES[c.body.model].inputPerMTok + 60 * MODEL_PRICES[c.body.model].outputPerMTok));
    expect(out.records[0].sends.map((s) => Math.round(s.chargedUsd * 1e6))).toEqual(charged);
    expect([out.ledger.modelMicros, out.ledger.searchMicros, out.ledger.spentMicros]).toEqual([charged[0] + charged[1], 4000, charged[0] + charged[1] + 4000]);
    // the pages say it was a real run, its ledger is saved as one, and the runs' folder is given back
    expect(out.first).not.toMatch(/DRY RUN/);
    expect(out.counts).toContain('Mode: real.');
    expect(JSON.parse(readFileSync(path.join(out.dir, LEDGER_FILE), 'utf8'))).toMatchObject({ mode: 'real', name: 'real-1', calls: 2, searches: 1, reservedMicros: 0 });
    expect(readdirSync(mine)).toEqual(['real-1']);
    // the made-up keys went out on the requests, each to its own host, and are in no file the run wrote and no line it
    // printed (no answer here sends one back: the last row's vendors do)
    expect(net.reached.map((c) => c.key)).toEqual([MODEL_KEY, SEARCH_KEY, MODEL_KEY]);
    const written = everyTextIn(out.dir);
    for (const key of [MODEL_KEY, SEARCH_KEY]) expect([written.includes(key), lines.join('\n').includes(key)]).toEqual([false, false]);
    expect(lines.length).toBeGreaterThan(1);
  });

  it('a form with a name waiting runs its link step too: five requests, one for each cap check, each to its own host, through the same tickets and ledger', async () => {
    // the made-up model proposes one company of the game's list with no link at the area step, so the route's next step is the link step
    const [symbol, name] = Object.entries(GAME_COMPANY_NAMES).sort(([a], [b]) => (a < b ? -1 : 1))[0];
    const waitingModel = fakeModel({ textOf: () => seam.text, waiting: { symbol, name } });
    net.answer = async (call) => (hostOf(call) === MODEL_HOST ? json(200, await waitingModel(call.body)) : json(200, { results: [], costDollars: { total: SEARCH_CHARGE_USD } }));
    const mine = runsFolder();
    const out = await realRun({ parent: mine, name: 'real-1' });
    const [rec] = out.records;
    expect([rec.id, rec.run, rec.stop]).toEqual(['card-payments', 1, 'after_link_step']);
    // the read; the area step's search and call; the link step's search and call: in that order, with no redirect followed
    expect(net.reached.map((c) => [hostOf(c), new URL(c.url).pathname, c.redirect])).toEqual([
      [MODEL_HOST, '/v1/messages', 'error'], [SEARCH_HOST, '/search', 'error'], [MODEL_HOST, '/v1/messages', 'error'], [SEARCH_HOST, '/search', 'error'], [MODEL_HOST, '/v1/messages', 'error'],
    ]);
    expect(net.reached.map((c) => c.key)).toEqual([MODEL_KEY, SEARCH_KEY, MODEL_KEY, SEARCH_KEY, MODEL_KEY]);
    // one request for each cap check that sent, and none refused: the link step took no ticket the cap did not hand out
    expect(out.guard).toMatchObject({ allowed: 5, refused: [] });
    expect(out.ledger).toMatchObject({ calls: 3, searches: 2, notSent: [], reservedMicros: 0 });
    expect(out.halt).toBeNull();
    // every call of the link step is on the one ledger: three model calls at their own token counts, two searches at their charge
    const tokensIn = (body) => Math.ceil(Buffer.byteLength(JSON.stringify(body), 'utf8') / 4);
    const charged = to(MODEL_HOST).map((c) => Math.round(tokensIn(c.body) * MODEL_PRICES[c.body.model].inputPerMTok + 60 * MODEL_PRICES[c.body.model].outputPerMTok));
    expect(rec.sends.map((s) => Math.round(s.chargedUsd * 1e6))).toEqual(charged);
    expect([out.ledger.modelMicros, out.ledger.searchMicros]).toEqual([charged[0] + charged[1] + charged[2], 8000]);
    // each call's largest charge was worked out by the same rule: a search's six cents, a model call's from its own body
    expect(rec.searches.map((s) => s.reportedUsd)).toEqual([SEARCH_CHARGE_USD, SEARCH_CHARGE_USD]);
    expect(rec.sends.every((s) => s.largestUsd > s.chargedUsd)).toBe(true);
    expect(rec.link).toMatchObject({ ran: true, waitedBefore: 1, sent: 1, searchesSent: 1 });
    expect(rec.link.became.map((b) => [b.symbol, b.became])).toEqual([[symbol, 'context']]);
    expect(JSON.parse(readFileSync(path.join(out.dir, LEDGER_FILE), 'utf8'))).toMatchObject({ mode: 'real', calls: 3, searches: 2, reservedMicros: 0 });
  });

  it('the model client never retries by itself: answered 529 it asks once for each cap check, where the SDK\'s own client, left to itself, asks again', async () => {
    net.answer = overloaded;
    const ask = { model: Object.keys(MODEL_PRICES)[0], max_tokens: 100, messages: [{ role: 'user', content: 'made-up words' }] };
    // the control: the SDK's own client, built to ask once more after a failure, asks twice
    const { default: SdkClient } = await vi.importActual('@anthropic-ai/sdk');
    await expect(new SdkClient({ apiKey: MODEL_KEY, maxRetries: 1, fetch: (url, init) => globalThis.fetch(url, init) }).messages.create(ask)).rejects.toMatchObject({ status: 529 });
    expect(net.reached).toHaveLength(2);
    // the harness's client, built to ask five times more, asks once: one cap check, one request
    net.reached.length = 0;
    resetRun();
    seam.prices = MODEL_PRICES;
    seam.ledger = makeLedger(CAP_USD);
    seam.transport = 'real';
    await expect(new SeamedClient({ apiKey: MODEL_KEY, maxRetries: 5 }).messages.create(ask)).rejects.toMatchObject({ status: 529 });
    expect([net.reached.length, seam.sends.length, seam.sends[0].error.status]).toEqual([1, 1, 529]);
    // and through the route: it tries a failed read once more itself, through the cap again; the client adds no request of its own
    net.reached.length = 0;
    const mine = runsFolder();
    const out = await realRun({ parent: mine, name: 'real-1' });
    const sends = out.records[0].sends;
    expect(out.records[0].stop).toMatch(/^read_failed_/);
    expect(sends.length).toBeGreaterThan(0);
    expect(sends.map((s) => [s.sent, s.error.status])).toEqual(sends.map(() => [true, 529]));
    expect(net.reached.map(hostOf)).toEqual(sends.map(() => MODEL_HOST));
    expect(out.guard).toMatchObject({ allowed: sends.length, refused: [] });
    // refused with a status: charged nothing, and the run did not halt
    expect([out.halt, out.ledger.spentMicros]).toEqual([null, 0]);
  });

  it('a search the vendor refuses is one request for each cap check too, and the area step\'s model call is not sent after it', async () => {
    net.answer = async (call) => (hostOf(call) === SEARCH_HOST ? json(500, { error: 'busy' }) : vendors(call));
    const mine = runsFolder();
    const out = await realRun({ parent: mine, name: 'real-1' });
    const rec = out.records[0];
    const searched = rec.searches.filter((s) => s.sent);
    expect(searched.length).toBeGreaterThan(0);
    expect(searched.every((s) => /Exa API error 500/.test(s.error.message))).toBe(true);
    expect(to(SEARCH_HOST)).toHaveLength(searched.length);
    // the read's one model call went out; the area step's did not
    expect(to(MODEL_HOST)).toHaveLength(rec.sends.filter((s) => s.sent).length);
    expect(to(MODEL_HOST)).toHaveLength(1);
    expect(rec.stop).not.toBe('after_area_step');
    expect(out.guard).toMatchObject({ allowed: net.reached.length, refused: [] });
    // a refusal with a status is charged nothing: the run spent its read alone
    expect(out.ledger).toMatchObject({ searchMicros: 0, calls: 1 });
  });

  it('vendors that send a key back: no part of either key is in any file the run wrote, any line the process printed, or the record of the error', async () => {
    const part = (key) => key.slice(0, 10);
    // everything the process prints while the rows run, as it would reach the console
    const printed = [];
    const spies = ['log', 'info', 'warn', 'error', 'debug'].map((method) => vi.spyOn(console, method).mockImplementation((...args) => { printed.push(args.map(String).join(' ')); }));
    const lines = [];
    let modelRun;
    let searchRun;
    try {
      // the control: the search client's own code cuts the vendor's answer at 200 characters, here ten characters into
      // the key, before the harness can see the answer whole
      const { queryExa } = await vi.importActual('../../../api/helpers/exaClient.js');
      const cutAcrossTheKey = async () => new Response(`${'y'.repeat(190)}${SEARCH_KEY}`, { status: 500 });
      net.answer = cutAcrossTheKey;
      const clientError = await queryExa({ query: 'made-up words' }).catch((err) => err);
      expect(clientError.message).toBe(`Exa API error 500: ${'y'.repeat(190)}${part(SEARCH_KEY)}`);
      net.reached.length = 0;

      // the model API refuses the read, and its error repeats the key it was sent
      net.answer = async (call) => (hostOf(call) === MODEL_HOST
        ? json(529, { type: 'error', error: { type: 'overloaded_error', message: `Overloaded for ${MODEL_KEY}` } }, { 'retry-after-ms': '1' })
        : vendors(call));
      modelRun = await realRun({ parent: runsFolder(), name: 'real-1', log: (line) => lines.push(line) });
      // the search vendor refuses the search, and its answer repeats the key across the client's cut
      net.answer = async (call) => (hostOf(call) === SEARCH_HOST ? cutAcrossTheKey() : vendors(call));
      searchRun = await realRun({ parent: runsFolder(), name: 'real-1', log: (line) => lines.push(line) });
    } finally {
      for (const spy of spies) spy.mockRestore();
    }
    // the keys did go out, and each vendor's refusal was recorded
    expect(net.reached.some((c) => c.key === SEARCH_KEY)).toBe(true);
    const modelErrors = modelRun.records[0].sends.map((s) => s.error.message);
    expect(modelErrors.length).toBeGreaterThan(0);
    for (const message of modelErrors) expect(message).toContain('Overloaded for [CLAUDE_API_KEY]');
    const searchErrors = searchRun.records[0].searches.filter((s) => s.sent).map((s) => s.error.message);
    expect(searchErrors.length).toBeGreaterThan(0);
    // a refused search keeps its status and none of the vendor's answer
    expect(searchErrors).toEqual(searchErrors.map(() => 'Exa API error 500'));
    const everywhere = [
      ['the files of the run the model refused', everyTextIn(modelRun.dir)], ['the files of the run the search refused', everyTextIn(searchRun.dir)],
      ['what the process printed', printed.join('\n')], ['the run\'s own lines', lines.join('\n')],
      ['the records in memory', JSON.stringify([modelRun.records, searchRun.records])], ['the pages handed back', [modelRun.first, modelRun.counts, searchRun.first, searchRun.counts].join('\n')],
    ];
    for (const [where, text] of everywhere) {
      for (const key of [MODEL_KEY, SEARCH_KEY]) expect([text.includes(key), text.includes(part(key))], `${where}: ${part(key)}`).toEqual([false, false]);
    }
    // the control: the model key's name stands where its value was, in the run's files
    expect(everywhere[0][1]).toContain('Overloaded for [CLAUDE_API_KEY]');
    expect(lines.length).toBeGreaterThan(2);
  });

  it('a request the SDK\'s client would send to another host is refused by the guard before it reaches the network, and halts the run', async () => {
    net.answer = vendors;
    // a scripted route in place of the real one: its read builds the harness's client with another host's address and asks once
    let form = null;
    const route = async (req, res) => {
      if (req.body.op === 'open') {
        form = { list: 'research', input: { read: 'sentence' }, route: { state: 'unread' } };
        return res.status(200).json({ session: { sessionId: 's1', universe: 'research' }, form });
      }
      try {
        await new SeamedClient({ apiKey: MODEL_KEY, baseURL: 'https://elsewhere.example.test' }).messages.create({ model: Object.keys(MODEL_PRICES)[0], max_tokens: 100, messages: [{ role: 'user', content: 'made-up words' }] });
      } catch {
        return res.status(502).json({ error: 'a_call_failed' });
      }
      return res.status(200).json({});
    };
    const db = { collection: () => ({ doc: () => ({ get: async () => ({ data: () => ({ form }) }) }) }) };
    const mine = runsFolder();
    const out = await runOffered({ ...deps, handler: route, makeDb: () => db }, { mode: 'real', founderSaidGo: true, capUsd: 8, parent: mine, name: 'real-1', textIds: ['card-payments', 'nuclear-power'], runs: [1], log: () => {} });
    expect(net.reached).toEqual([]);
    expect(out.guard).toMatchObject({ allowed: 0, refused: ['elsewhere.example.test'] });
    expect(out.halt).toBe('guard_refused');
    expect(out.records.map((r) => r.stop)).toEqual(['read_502', 'not_run_guard_refused']);
  });
});
