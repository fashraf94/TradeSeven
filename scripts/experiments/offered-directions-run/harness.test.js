// scripts/experiments/offered-directions-run/harness.test.js
//
// Offered directions (pilot build S2), the run stop — THE HARNESS'S OWN RULES, on its parts and on its source:
//   · it imports nothing from the research exam's folder, and opens no exam file
//   · two hosts in a real run, none in a dry run; every other request is refused and halts the run; one cap check is
//     one request, and a redirect is never followed
//   · the cap: every real run's spend so far plus the largest charge the next call can make, before every send
//   · the keys by name: "present" or "missing", never a value; no file the run writes holds one
//   · the run's folder is outside the repository; the counts page holds no company and no model line
//   · a failed call is never reported as the model's reading of a text
// The whole harness through the route's own handler is offeredRun.dry.test.js.

import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmdirSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, afterEach, beforeAll, beforeEach, describe, it, expect } from 'vitest';
import { callNamesOf, importSpecifiersOf, opaqueImportsOf, stripComments } from '../../../api/_utils/filmRoom/__fixtures__/jsSource.js';
import { SEARCH_SET_ASIDE_USD } from '../../../api/_utils/playerSpend/limits.js';
import { OUTPUT_FORMAT_ALLOWANCE_TOKENS } from '../../../api/_utils/sharedResearch/formSpend.js';
import { MODEL_PRICES } from '../../../api/_utils/sharedResearch/modelTurn.js';
import { runForm } from './drive.mjs';
import { anthropicSdk } from './mocks.mjs';
import { countsPageOf, factsOf, firstParagraphOf, flaggedOf, namesOf, ownerPrintOf } from './print.mjs';
import { RUN_AGENT_DOC, RUN_PLAYER, askedOf, capLineOf, capOf, runOffered, seedDocsOf } from './run.mjs';
import { DATABASE_ENV, DEFAULT_OUT_PARENT, KEY_NAMES, LEDGER_FILE, earlierSpendOf, envFileOf, loadKeys, outDirOf, prepareEnv, scrubKeys, underTheRunsFolder } from './runtime.mjs';
import {
  ALLOWED_HOSTS, CAP_USD, FORMAT_ALLOWANCE_TOKENS, HALT_AFTER_MODEL_ERRORS, HALT_AFTER_SEARCH_ERRORS, MODEL_HOST, SEARCH_HOST, SEARCH_LARGEST_USD,
  installFetchGuard, largestModelUsdOf, makeLedger, realModelUsdOf, resetRun, seam, searchThroughSeam, sendThroughSeam, usageOf,
} from './seams.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..', '..');
const FOLDER = 'scripts/experiments/offered-directions-run/';
const OWN = readdirSync(HERE).filter((n) => /\.(?:mjs|js)$/.test(n)).sort().map((name) => ({ name, path: `${FOLDER}${name}`, text: readFileSync(join(HERE, name), 'utf8').replace(/\r\n/g, '\n') }));
const code = (f) => stripComments(f.text, f.path);
const own = (name) => OWN.find((f) => f.name === name);
const importsOf = ({ path, text }) => importSpecifiersOf(text, path).map((s) => (s.startsWith('.') ? posix.normalize(posix.join(posix.dirname(path), s)) : s));
const isTest = (f) => /\.test\.js$/.test(f.name);
const PRODUCT = OWN.filter((f) => !isTest(f));

const MODEL = 'claude-sonnet-5-5';
const body = (over = {}) => ({ model: MODEL, max_tokens: 2500, system: 'A system prompt.', messages: [{ role: 'user', content: 'Some words.' }], ...over });
const answer = (usage = { input_tokens: 1000, output_tokens: 200 }) => ({ content: [{ type: 'text', text: '{"a":1}' }], stop_reason: 'end_turn', usage });

let tmp;
let made = 0;
/** A new empty folder under this file's own temporary folder. */
const freshDir = () => { made += 1; const dir = join(tmp, `d${made}`); mkdirSync(dir); return dir; };
beforeAll(() => { tmp = mkdtempSync(join(os.tmpdir(), 'offered-run-unit-')); });
afterAll(() => { rmSync(tmp, { recursive: true, force: true }); });

beforeEach(() => {
  resetRun();
  seam.prices = MODEL_PRICES;
  seam.ledger = makeLedger(CAP_USD);
  seam.transport = async () => answer();
  seam.searchTransport = async () => ({ results: [], costDollars: { total: 0.005 } });
});
afterEach(() => { resetRun(); seam.ledger = null; seam.transport = null; seam.searchTransport = null; seam.prices = null; });

describe('the harness is its own', () => {
  it('holds these files and no other', () => {
    expect(OWN.map((f) => f.name)).toEqual(['drive.mjs', 'fakes.mjs', 'harness.test.js', 'mocks.mjs', 'offered.run.mjs', 'offeredRun.dry.test.js', 'print.mjs', 'run.mjs', 'runtime.mjs', 'seams.mjs', 'vitest.offered.config.mjs']);
  });
  it('imports nothing from the research exam\'s folder, and nothing a static reading cannot follow', () => {
    expect(OWN.flatMap((f) => importsOf(f).filter((p) => /agent-evals|e2-research-exam|directions-paper-test/.test(p)).map((p) => `${f.name}: ${p}`))).toEqual([]);
    expect(OWN.flatMap((f) => opaqueImportsOf(f.text, f.path))).toEqual([]);
  });
  it('names no exam file: no pack, no key, no fixture of the exam\'s', () => {
    const exam = /answer_key|blind-key|\bfresh\b|directions-[123]|cases\.|check-1|directions-paper-test|agent-evals|e2-research-exam/;
    expect(OWN.filter((f) => f.name !== 'harness.test.js' && exam.test(code(f))).map((f) => f.name)).toEqual([]);
    expect(exam.test("import { CASES } from '../agent-evals/e2-research-exam/definitions.mjs';")).toBe(true);
  });
  it('what each product file imports is this, whole', () => {
    // each import once (the entry loads the mocks' file once for each module it replaces)
    expect(Object.fromEntries(PRODUCT.map((f) => [f.name, [...new Set(importsOf(f).map((p) => (p.startsWith(FOLDER) ? `./${p.slice(FOLDER.length)}` : p)))].sort()]))).toEqual({
      'drive.mjs': ['./seams.mjs'],
      'fakes.mjs': [],
      'mocks.mjs': ['./seams.mjs'],
      'offered.run.mjs': [
        './mocks.mjs', './run.mjs', './runtime.mjs',
        'api/_utils/offeredDirections/catalogue.js', 'api/_utils/offeredDirections/lines.js',
        'api/_utils/sharedResearch/__fixtures__/srFirestore.js', 'api/_utils/sharedResearch/companies.js', 'api/_utils/sharedResearch/gameCompanyNames.js',
        'api/_utils/sharedResearch/gate.js', 'api/_utils/sharedResearch/modelTurn.js', 'api/_utils/sharedResearch/session.js', 'api/forge/shared-research.js',
        'node:crypto', 'node:fs', 'node:path', 'node:url', 'src/config/sharedResearchFlags.js', 'vitest',
      ].sort(),
      'print.mjs': [],
      'run.mjs': ['./drive.mjs', './fakes.mjs', './print.mjs', './runtime.mjs', './seams.mjs', 'node:fs', 'node:path', 'node:url'],
      'runtime.mjs': ['node:fs', 'node:path'],
      'seams.mjs': ['node:crypto'],
      'vitest.offered.config.mjs': ['node:path', 'node:url', 'vitest/config'],
    });
  });
  it('the route is called as a function in this process: no file holds the live site\'s address or any address but the two hosts\' names', () => {
    const addresses = OWN.filter((f) => !isTest(f)).flatMap((f) => [...code(f).matchAll(/https?:\/\/[^\s'"`)]+/g)].map((m) => `${f.name}: ${m[0]}`));
    expect(addresses).toEqual([]);
    expect(PRODUCT.filter((f) => /vercel\.app|tradeseven|marketclash|firebaseio|googleapis/i.test(code(f))).map((f) => f.name)).toEqual([]);
  });
});

describe('the two hosts', () => {
  const BAD = ['https://example.com/x', 'http://api.anthropic.com/v1/messages', 'https://api.anthropic.com.evil.test/v1', 'https://firestore.googleapis.com/v1/x', 'https://api.exa.ai:8443/search', 'not an address'];
  it('are the model\'s and the search\'s, and the search client\'s own address is on the second', () => {
    expect(ALLOWED_HOSTS).toEqual(['api.anthropic.com', 'api.exa.ai']);
    expect([MODEL_HOST, SEARCH_HOST]).toEqual([...ALLOWED_HOSTS]);
    expect(readFileSync(join(ROOT, 'api/helpers/exaClient.js'), 'utf8')).toContain(`'https://${SEARCH_HOST}/search'`);
  });
  it('a request to either passes on its own cap check; to any other host, or not over https, it is refused, counted, and halts the run', async () => {
    const calls = [];
    const target = { fetch: async (url, init) => { calls.push([typeof url === 'string' ? url : url.url, init]); return 'ok'; } };
    const guard = installFetchGuard(ALLOWED_HOSTS, target);
    seam.ticket = MODEL_HOST;
    expect(await target.fetch('https://api.anthropic.com/v1/messages', { method: 'POST', redirect: 'follow' })).toBe('ok');
    seam.ticket = SEARCH_HOST;
    expect(await target.fetch({ url: 'https://api.exa.ai/search' })).toBe('ok');
    expect(seam.halt).toBeNull();
    // a redirect is never followed, whatever the caller asked for
    expect(calls).toEqual([['https://api.anthropic.com/v1/messages', { method: 'POST', redirect: 'error' }], ['https://api.exa.ai/search', { redirect: 'error' }]]);
    for (const bad of BAD) {
      seam.ticket = MODEL_HOST; // a ticket opens no other host
      await expect(target.fetch(bad), bad).rejects.toThrow('is refused');
    }
    expect(calls).toHaveLength(2);
    expect(guard.tally.allowed).toBe(2);
    expect(guard.tally.refused).toEqual(['example.com', 'api.anthropic.com', 'api.anthropic.com.evil.test', 'firestore.googleapis.com', 'api.exa.ai:8443', 'an unreadable address']);
    expect(seam.halt).toBe('guard_refused');
    guard.undo();
    expect(await target.fetch('https://example.com/x')).toBe('ok');
  });
  it('a dry run allows no host at all', async () => {
    const target = { fetch: async () => 'ok' };
    installFetchGuard([], target);
    for (const [url, host] of [['https://api.anthropic.com/v1/messages', MODEL_HOST], ['https://api.exa.ai/search', SEARCH_HOST]]) {
      seam.ticket = host;
      await expect(target.fetch(url)).rejects.toThrow('is refused');
    }
  });
  it('one cap check, one request: with no ticket of its own, a second time on one ticket, or on the other host\'s ticket, a request is refused and halts the run', async () => {
    const sent = [];
    const target = { fetch: async (url) => { sent.push(url); return 'ok'; } };
    const guard = installFetchGuard(ALLOWED_HOSTS, target);
    await expect(target.fetch('https://api.anthropic.com/v1/messages')).rejects.toThrow('no cap check of its own');
    expect(seam.halt).toBe('guard_no_cap_check');
    resetRun();
    seam.ticket = MODEL_HOST;
    expect(await target.fetch('https://api.anthropic.com/v1/messages')).toBe('ok');
    expect(seam.ticket).toBeNull(); // the request took it
    await expect(target.fetch('https://api.anthropic.com/v1/messages')).rejects.toThrow('no cap check of its own');
    expect(seam.halt).toBe('guard_no_cap_check');
    resetRun();
    seam.ticket = SEARCH_HOST;
    await expect(target.fetch('https://api.anthropic.com/v1/messages')).rejects.toThrow('no cap check of its own');
    expect(sent).toEqual(['https://api.anthropic.com/v1/messages']);
    expect(guard.tally).toMatchObject({ allowed: 1, refused: Array(3).fill('api.anthropic.com with no cap check of its own') });
    guard.undo();
  });
  it('a cap check hands out its host\'s ticket for the length of its own call, and a call that is not sent gets none', async () => {
    const seen = [];
    seam.transport = async () => { seen.push(seam.ticket); return answer(); };
    seam.searchTransport = async () => { seen.push(seam.ticket); return { results: [] }; };
    await sendThroughSeam(body(), {}, null);
    expect(seam.ticket).toBeNull();
    await searchThroughSeam({ query: 'q' }, {}, null);
    expect(seam.ticket).toBeNull();
    seam.transport = async () => { seen.push(seam.ticket); throw Object.assign(new Error('overloaded'), { status: 529 }); };
    await expect(sendThroughSeam(body(), {}, null)).rejects.toThrow('overloaded');
    expect([seen, seam.ticket]).toEqual([[MODEL_HOST, SEARCH_HOST, MODEL_HOST], null]);
    seam.ledger = makeLedger(0.0001);
    seam.transport = async () => { seen.push('sent'); return answer(); };
    await expect(sendThroughSeam(body(), {}, null)).rejects.toMatchObject({ notSent: 'cap_usd' });
    expect([seen.includes('sent'), seam.ticket]).toEqual([false, null]);
  });
  it('the model client never retries by itself, whatever it is built with, and asks the process\'s own fetch at each request', async () => {
    class Client {
      constructor(options) { this.options = options; this.messages = { create: async () => 'the client\'s own call' }; }
    }
    const { default: Seamed, Anthropic } = anthropicSdk({ default: Client, other: 1 });
    expect(Anthropic).toBe(Seamed);
    const client = new Seamed({ apiKey: 'made-up', maxRetries: 5, fetch: () => 'a fetch kept from construction' });
    expect(client.options).toMatchObject({ apiKey: 'made-up', maxRetries: 0 });
    expect(new Seamed().options.maxRetries).toBe(0);
    // its fetch is looked up when a request is made, so the guard put on the process later still sees every request
    const real = globalThis.fetch;
    try {
      globalThis.fetch = async (url, init) => ['the fetch in place now', url, init];
      expect(await client.options.fetch('u', { a: 1 })).toEqual(['the fetch in place now', 'u', { a: 1 }]);
    } finally {
      globalThis.fetch = real;
    }
    // and its one call goes through the cap
    seam.transport = 'real';
    expect(await client.messages.create(body(), {})).toBe('the client\'s own call');
    expect(seam.sends).toHaveLength(1);
  });
});

describe('the cap', () => {
  it('is 8 dollars; a setting may lower it and never raise it; and it is the first thing a run prints', () => {
    expect([CAP_USD, capOf(undefined), capOf(''), capOf('5'), capOf(8)]).toEqual([8, 8, 8, 5, 8]);
    for (const bad of ['8.01', '100', '0', '-1', 'eight', NaN]) expect(() => capOf(bad), String(bad)).toThrow();
    expect(capLineOf(8, 'real')).toMatch(/^\[offered run\] THE CAP: \$8\.00, over every real run of the run stop together\. A real run/);
    expect(capLineOf(8, 'dry')).toMatch(/^\[offered run\] THE CAP: \$8\.00, over every real run of the run stop together\. A dry run/);
    const logs = [...code(own('offered.run.mjs')).matchAll(/console\.log\(([^\n]*)/g)].map((m) => m[1]);
    expect(logs[0]).toMatch(/^capLineOf\(capOf\(env\.OD_CAP_USD\), /);
  });
  it('a real run with no go from the founder is refused: only the exact word counts, and a dry run needs none', () => {
    expect(askedOf({})).toEqual({ mode: 'dry', capUsd: 8, runs: [1, 2], textIds: null, founderSaidGo: false });
    expect(askedOf({ OD_MODE: 'dry', OD_FOUNDER_SAID_GO: 'no' }).mode).toBe('dry');
    // a dry run never carries the go, whatever is set
    expect(askedOf({ OD_MODE: 'dry', OD_FOUNDER_SAID_GO: 'yes' }).founderSaidGo).toBe(false);
    for (const said of [undefined, '', 'no', 'YES', 'Yes', ' yes', 'yes ', 'true', '1', 'go']) {
      expect(() => askedOf({ OD_MODE: 'real', OD_FOUNDER_SAID_GO: said }), String(said)).toThrow('the founder\'s own typed "go"');
    }
    expect(askedOf({ OD_MODE: 'real', OD_FOUNDER_SAID_GO: 'yes' })).toEqual({ mode: 'real', capUsd: 8, runs: [1, 2], textIds: null, founderSaidGo: true });
    // a mode that is neither is refused, never read as a dry run or a real one
    for (const mode of ['REAL', 'live', '', 'Dry']) expect(() => askedOf({ OD_MODE: mode, OD_FOUNDER_SAID_GO: 'yes' }), mode).toThrow('OD_MODE must be dry or real');
    // the cap may be lowered, never raised; the runs are 1 and 2, each once; the texts are ids, each once
    expect(askedOf({ OD_CAP_USD: '2.5', OD_RUNS: '1', OD_TEXTS: 'card-payments, nuclear-power,' })).toEqual({ mode: 'dry', capUsd: 2.5, runs: [1], textIds: ['card-payments', 'nuclear-power'], founderSaidGo: false });
    expect(() => askedOf({ OD_CAP_USD: '9' })).toThrow('never raised');
    for (const runs of ['3', '1,1', '0', 'one', '1,2,3']) expect(() => askedOf({ OD_RUNS: runs }), runs).toThrow('OD_RUNS');
    expect(() => askedOf({ OD_TEXTS: 'card-payments,nuclear-power, card-payments' })).toThrow('each catalogue id once');
  });
  it('in the entry, the go is checked before the env file is read, and the env file before any module of the route is loaded', () => {
    const text = code(own('offered.run.mjs'));
    const [asked, envFile, route] = ['= askedOf(env);', 'readFileSync(envFileOf()', "import('../../../api/forge/shared-research.js')"].map((needle) => text.indexOf(needle));
    expect(asked).toBeGreaterThan(-1);
    expect(asked).toBeLessThan(envFile);
    expect(envFile).toBeLessThan(route);
    // what the run goes by is what askedOf answered, whole, and the entry reads the go's setting nowhere itself
    expect(text).toContain('const asked = askedOf(env);');
    expect(text).toContain('{ ...asked, parent, name: env.OD_OUT }');
    expect(text.includes('OD_FOUNDER_SAID_GO')).toBe(false);
    expect(text.includes('founderSaidGo')).toBe(false);
  });
  it('the run itself refuses, whoever calls it, before it makes a folder: a real run with no go, a cap above 8, a real run outside the one runs\' folder, a folder in the repository', async () => {
    const parent = freshDir();
    const ask = (over) => runOffered({}, { mode: 'dry', capUsd: 8, parent, name: 'x', log: () => {}, ...over });
    await expect(ask({ mode: 'real' })).rejects.toThrow('the founder\'s own typed "go"');
    await expect(ask({ mode: 'real', founderSaidGo: 'yes' })).rejects.toThrow('the founder\'s own typed "go"');
    await expect(ask({ mode: 'real', founderSaidGo: true })).rejects.toThrow('the one runs\' folder');
    await expect(ask({ mode: 'live' })).rejects.toThrow('the mode must be dry or real');
    for (const capUsd of [8.01, 80]) await expect(ask({ capUsd }), String(capUsd)).rejects.toThrow('never raised');
    for (const capUsd of [0, -1, NaN]) await expect(ask({ capUsd }), String(capUsd)).rejects.toThrow('a dollar figure above 0');
    await expect(ask({ parent: join(ROOT, 'docs') })).rejects.toThrow('outside the repository');
    await expect(ask({ name: '../x' })).rejects.toThrow('OD_OUT');
    await expect(ask({ textIds: ['a', 'a'], founderSaidGo: false })).rejects.toThrow('named once');
    expect(readdirSync(parent)).toEqual([]);
    expect(existsSync(join(ROOT, 'docs', 'x'))).toBe(false);
    // the one runs' folder, however it is written; nothing deeper, and nowhere else
    expect([`${DEFAULT_OUT_PARENT}/run-1`, 'c:\\users\\fashr\\PD-MEASUREMENTS\\offered-directions\\runs\\run-1'].map((d) => underTheRunsFolder(d))).toEqual([true, true]);
    expect([`${DEFAULT_OUT_PARENT}/a/run-1`, DEFAULT_OUT_PARENT, 'C:/Users/fashr/pd-measurements/offered-directions/run-1', `${DEFAULT_OUT_PARENT}-2/run-1`].map((d) => underTheRunsFolder(d))).toEqual([false, false, false, false]);
  });
  it('the real spend so far plus the next call\'s largest charge must fit: at the cap it does, a millionth over it does not', () => {
    const ledger = makeLedger(1);
    ledger.model(0.4);
    ledger.search(0.1);
    expect(ledger.spentUsd()).toBe(0.5);
    expect([ledger.refuse(0.5), ledger.refuse(0.499999), ledger.refuse(0.500001), ledger.refuse(0)]).toEqual([null, null, 'cap_usd', null]);
    expect([ledger.refuse(Infinity), ledger.refuse(NaN), ledger.refuse(-1)]).toEqual(['no_price', 'no_price', 'no_price']);
    expect(ledger.state).toMatchObject({ calls: 1, searches: 1, modelMicros: 400_000, searchMicros: 100_000, spentMicros: 500_000, spentBeforeMicros: 0 });
    for (const bad of [0, -1, NaN, Infinity, '8']) expect(() => makeLedger(bad)).toThrow();
  });
  it('the spend so far counts what the real runs before this one spent: the same sum, from the first call', () => {
    const ledger = makeLedger(1, () => {}, { spentBeforeMicros: 600_000 });
    expect([ledger.refuse(0.4), ledger.refuse(0.400001)]).toEqual([null, 'cap_usd']);
    ledger.model(0.3);
    expect([ledger.refuse(0.1), ledger.refuse(0.100001), ledger.spentUsd()]).toEqual([null, 'cap_usd', 0.3]);
    expect(ledger.state).toMatchObject({ spentBeforeMicros: 600_000, spentMicros: 300_000 });
    // earlier runs that spent the whole cap leave no room for any call that costs anything
    expect(makeLedger(8, () => {}, { spentBeforeMicros: 8_000_000 }).refuse(0.000001)).toBe('cap_usd');
    for (const bad of [-1, 0.5, NaN, '600000', null]) expect(() => makeLedger(1, () => {}, { spentBeforeMicros: bad }), String(bad)).toThrow('earlier runs');
  });
  it('a call in flight is on the saved ledger as reserved, and off it once its charge is known', async () => {
    const saved = [];
    seam.ledger = makeLedger(CAP_USD, (state) => saved.push({ reserved: state.reservedMicros, spent: state.spentMicros }));
    const b = body();
    const largest = Math.round(largestModelUsdOf(b) * 1e6);
    let during = null;
    seam.transport = async () => { during = { ...saved.at(-1) }; return answer(); };
    await sendThroughSeam(b, {}, null);
    expect(during).toEqual({ reserved: largest, spent: 0 });
    expect(saved.at(-1)).toMatchObject({ reserved: 0 });
    expect(saved.at(-1).spent).toBeGreaterThan(0);
    seam.searchTransport = async () => { during = { ...saved.at(-1) }; throw new Error('Exa API error 500: oops'); };
    const spent = saved.at(-1).spent;
    await expect(searchThroughSeam({ query: 'q' }, {}, null)).rejects.toThrow('500');
    expect(during).toEqual({ reserved: 60_000, spent });
    expect(saved.at(-1)).toEqual({ reserved: 0, spent });
  });
  it('a model call\'s largest charge: its bytes as input tokens plus the format allowance, and its whole output allowance', () => {
    const b = body();
    const bytes = Buffer.byteLength(JSON.stringify(b), 'utf8');
    const p = MODEL_PRICES[MODEL];
    expect(largestModelUsdOf(b)).toBeCloseTo(((bytes + 3000) * p.inputPerMTok + 2500 * p.outputPerMTok) / 1e6, 12);
    // more words, or a higher output ceiling, can only raise it
    expect(largestModelUsdOf(body({ system: 'x'.repeat(4000) }))).toBeGreaterThan(largestModelUsdOf(b));
    expect(largestModelUsdOf(body({ max_tokens: 5000 }))).toBeGreaterThan(largestModelUsdOf(b));
    // a model with no price row, or a call with no output ceiling, has no largest charge
    expect([largestModelUsdOf(body({ model: 'some-other-model' })), largestModelUsdOf(body({ max_tokens: undefined })), largestModelUsdOf(null)]).toEqual([Infinity, Infinity, Infinity]);
    expect([FORMAT_ALLOWANCE_TOKENS, OUTPUT_FORMAT_ALLOWANCE_TOKENS]).toEqual([3000, 3000]);
  });
  it('no answer can cost more than its call\'s largest charge: tokens never outnumber bytes', () => {
    const b = body({ system: 'é'.repeat(3000) });
    const bytes = Buffer.byteLength(JSON.stringify(b), 'utf8');
    const most = realModelUsdOf(b, { input: bytes + FORMAT_ALLOWANCE_TOKENS, output: 2500, cacheWrite: 0, cacheRead: 0 });
    expect(most).toBeCloseTo(largestModelUsdOf(b), 12);
  });
  it('a model call\'s real charge is its answer\'s own counts; cached tokens are never under-counted; unreadable counts are no charge to read', () => {
    const p = MODEL_PRICES[MODEL];
    expect(realModelUsdOf(body(), usageOf(answer()))).toBeCloseTo((1000 * p.inputPerMTok + 200 * p.outputPerMTok) / 1e6, 12);
    expect(realModelUsdOf(body(), usageOf(answer({ input_tokens: 100, output_tokens: 10, cache_creation_input_tokens: 50, cache_read_input_tokens: 30 })))).toBeCloseTo(((100 + 100 + 30) * p.inputPerMTok + 10 * p.outputPerMTok) / 1e6, 12);
    expect([usageOf({}), usageOf(answer({ input_tokens: '5', output_tokens: 1 })), usageOf(answer({ input_tokens: 5 })), usageOf(answer({ input_tokens: -1, output_tokens: 1 }))]).toEqual([null, null, null, null]);
    expect(realModelUsdOf(body(), null)).toBeNull();
  });
  it('a search\'s largest charge is five times what the app\'s own ledger sets aside for one', () => {
    expect([SEARCH_SET_ASIDE_USD, SEARCH_LARGEST_USD]).toEqual([0.012, 0.06]);
    expect(SEARCH_LARGEST_USD).toBeCloseTo(5 * SEARCH_SET_ASIDE_USD, 12);
  });
});

describe('what the real runs before this one spent', () => {
  const ledgerIn = (parent, name, ledger) => { mkdirSync(join(parent, name)); if (ledger !== undefined) writeFileSync(join(parent, name, LEDGER_FILE), typeof ledger === 'string' ? ledger : JSON.stringify(ledger)); };
  it('is read from each run\'s saved ledger: a real run\'s spend and what it had reserved count, a dry run\'s count for nothing', () => {
    const parent = freshDir();
    ledgerIn(parent, 'real-1', { mode: 'real', spentMicros: 1_250_000, reservedMicros: 0 });
    ledgerIn(parent, 'real-2', { mode: 'real', spentMicros: 400_000, reservedMicros: 77_000 }); // it died with a call in flight
    ledgerIn(parent, 'dry-1', { mode: 'dry', spentMicros: 5_000_000, reservedMicros: 0 });
    writeFileSync(join(parent, 'a-note.txt'), 'not a run');
    expect(earlierSpendOf(parent)).toEqual({
      spentMicros: 1_727_000,
      runs: [{ name: 'dry-1', mode: 'dry', micros: 0 }, { name: 'real-1', mode: 'real', micros: 1_250_000 }, { name: 'real-2', mode: 'real', micros: 477_000 }],
      unreadable: [],
    });
    expect(earlierSpendOf(parent, { except: 'real-1' }).spentMicros).toBe(477_000);
    // no runs' folder yet: nothing was spent
    expect(earlierSpendOf(join(parent, 'not-made-yet'))).toEqual({ spentMicros: 0, runs: [], unreadable: [] });
    expect(LEDGER_FILE).toBe('ledger.json');
  });
  it('a folder with no ledger that can be read is named, never counted as nothing', () => {
    const parent = freshDir();
    ledgerIn(parent, 'a-no-ledger');
    ledgerIn(parent, 'b-not-json', '{ "mode": "real", ');
    ledgerIn(parent, 'c-no-mode', { spentMicros: 1, reservedMicros: 0 });
    ledgerIn(parent, 'd-other-mode', { mode: 'live', spentMicros: 1, reservedMicros: 0 });
    ledgerIn(parent, 'e-real-no-spend', { mode: 'real', reservedMicros: 0 });
    ledgerIn(parent, 'f-real-no-reserve', { mode: 'real', spentMicros: 1 });
    ledgerIn(parent, 'g-real-negative', { mode: 'real', spentMicros: -1, reservedMicros: 0 });
    ledgerIn(parent, 'h-real-text', { mode: 'real', spentMicros: '100', reservedMicros: 0 });
    ledgerIn(parent, 'i-real-fraction', { mode: 'real', spentMicros: 1.5, reservedMicros: 0 });
    ledgerIn(parent, 'z-good', { mode: 'real', spentMicros: 9, reservedMicros: 0 });
    const read = earlierSpendOf(parent);
    expect(read.unreadable).toEqual(['a-no-ledger', 'b-not-json', 'c-no-mode', 'd-other-mode', 'e-real-no-spend', 'f-real-no-reserve', 'g-real-negative', 'h-real-text', 'i-real-fraction']);
    expect([read.spentMicros, read.runs]).toEqual([9, [{ name: 'z-good', mode: 'real', micros: 9 }]]);
  });
  it('in the run, the earlier spend is read before anything is made, an unreadable folder stops it, and the ledger starts from that spend', () => {
    const text = code(own('run.mjs'));
    const [read, stopped, made, ledger] = ['const earlier = earlierSpendOf(path.dirname(dir));', 'if (earlier.unreadable.length > 0) throw', 'mkdirSync(', 'makeLedger(capUsd, save, { spentBeforeMicros: earlier.spentMicros })'].map((needle) => text.indexOf(needle));
    expect(read).toBeGreaterThan(-1);
    expect(read).toBeLessThan(stopped);
    expect(stopped).toBeLessThan(made);
    expect(made).toBeLessThan(ledger);
  });
});

describe('a model call through the cap', () => {
  it('sent when it fits, and charged what its answer cost', async () => {
    await sendThroughSeam(body(), {}, null);
    const p = MODEL_PRICES[MODEL];
    expect(seam.ledger.state).toMatchObject({ calls: 1, spentMicros: Math.round(1000 * p.inputPerMTok + 200 * p.outputPerMTok) });
    expect(seam.sends[0]).toMatchObject({ sent: true, response: { stopReason: 'end_turn' } });
  });
  it('not sent when its largest charge does not fit on top of the real spend; the run halts, and nothing after it is sent', async () => {
    seam.ledger = makeLedger(0.02);
    let sent = 0;
    seam.transport = async () => { sent += 1; return answer(); };
    await expect(sendThroughSeam(body({ system: 'x'.repeat(8000) }), {}, null)).rejects.toMatchObject({ status: 499, notSent: 'cap_usd' });
    expect([sent, seam.halt, seam.ledger.state.spentMicros]).toEqual([0, 'cap_usd', 0]);
    // a small call that would fit is not sent either: the run has halted
    await expect(sendThroughSeam(body(), {}, null)).rejects.toMatchObject({ notSent: 'halted' });
    await expect(searchThroughSeam({ query: 'q' }, {}, null)).rejects.toThrow('search not sent (halted)');
    expect(sent).toBe(0);
    expect(seam.ledger.state.notSent.map((x) => [x.what, x.why])).toEqual([['model', 'cap_usd'], ['model', 'halted'], ['search', 'halted']]);
  });
  it('a model with no price is never sent', async () => {
    await expect(sendThroughSeam(body({ model: 'some-other-model' }), {}, null)).rejects.toMatchObject({ notSent: 'no_price' });
    expect(seam.halt).toBe('no_price');
  });
  it('an answer with no readable counts is charged its largest', async () => {
    seam.transport = async () => ({ content: [], usage: null });
    const b = body();
    await sendThroughSeam(b, {}, null);
    expect(seam.ledger.state.spentMicros).toBe(Math.round(largestModelUsdOf(b) * 1e6));
  });
  it('an answer that cost more than its call\'s largest charge is charged what it cost, and halts the run: the bound the cap rests on was wrong', async () => {
    const b = body();
    const p = MODEL_PRICES[MODEL];
    seam.transport = async () => answer({ input_tokens: 400_000, output_tokens: 200 });
    await sendThroughSeam(b, {}, null);
    expect(seam.ledger.state.spentMicros).toBe(Math.round(400_000 * p.inputPerMTok + 200 * p.outputPerMTok));
    expect(seam.ledger.state.spentMicros).toBeGreaterThan(Math.round(largestModelUsdOf(b) * 1e6));
    expect([seam.halt, seam.sends[0].response.overLargest]).toEqual(['model_over_largest', true]);
    await expect(sendThroughSeam(b, {}, null)).rejects.toMatchObject({ notSent: 'halted' });
    // the control: an answer at its largest, to the token, halts nothing
    resetRun();
    seam.ledger = makeLedger(CAP_USD);
    seam.transport = async () => answer({ input_tokens: Buffer.byteLength(JSON.stringify(b), 'utf8') + FORMAT_ALLOWANCE_TOKENS, output_tokens: 2500 });
    await sendThroughSeam(b, {}, null);
    expect([seam.halt, seam.sends[0].response.overLargest]).toEqual([null, undefined]);
  });
  it('a call that ends with no answer may still be billed: its largest is charged. One the API refused with a status is charged nothing', async () => {
    const b = body();
    seam.transport = async () => { throw new Error('socket hang up'); };
    await expect(sendThroughSeam(b, {}, null)).rejects.toThrow('socket hang up');
    expect(seam.ledger.state.spentMicros).toBe(Math.round(largestModelUsdOf(b) * 1e6));
    seam.transport = async () => { throw Object.assign(new Error('overloaded'), { status: 529 }); };
    await expect(sendThroughSeam(b, {}, null)).rejects.toThrow('overloaded');
    expect(seam.ledger.state.spentMicros).toBe(Math.round(largestModelUsdOf(b) * 1e6));
    expect(seam.halt).toBeNull();
  });
  it('the API refusing the run itself (a 401, a 400) halts it; so do four errors in a row', async () => {
    seam.transport = async () => { throw Object.assign(new Error('bad key'), { status: 401 }); };
    await expect(sendThroughSeam(body(), {}, null)).rejects.toThrow('bad key');
    expect(seam.halt).toBe('model_401');
    resetRun();
    seam.transport = async () => { throw Object.assign(new Error('rate'), { status: 429 }); };
    for (let i = 0; i < HALT_AFTER_MODEL_ERRORS; i += 1) { expect(seam.halt).toBeNull(); await expect(sendThroughSeam(body(), {}, null)).rejects.toThrow('rate'); }
    expect(seam.halt).toBe('model_errors_in_a_row');
  });
  it('a real run sends through the SDK\'s own call, and a dry run never reaches it', async () => {
    let inner = 0;
    seam.transport = 'real';
    await sendThroughSeam(body(), {}, async () => { inner += 1; return answer(); });
    seam.transport = async () => answer();
    await sendThroughSeam(body(), {}, async () => { inner += 1; return answer(); });
    expect(inner).toBe(1);
  });
});

describe('a search through the cap', () => {
  it('sent when six cents fit on top of the real spend, and charged what the vendor reports', async () => {
    await searchThroughSeam({ query: 'q' }, {}, null);
    expect(seam.ledger.state).toMatchObject({ searches: 1, searchMicros: 5000, spentMicros: 5000 });
  });
  it('not sent when six cents do not fit; the run halts, and the step\'s model call is not sent either', async () => {
    seam.ledger = makeLedger(0.05);
    let sent = 0;
    seam.searchTransport = async () => { sent += 1; return { results: [] }; };
    await expect(searchThroughSeam({ query: 'q' }, {}, null)).rejects.toThrow('search not sent (cap_usd)');
    expect([sent, seam.halt]).toEqual([0, 'cap_usd']);
    await expect(sendThroughSeam(body(), {}, null)).rejects.toMatchObject({ status: 499, notSent: 'halted' });
  });
  it('a search that reports nothing is charged its largest; one that reports more than its largest halts the run', async () => {
    seam.searchTransport = async () => ({ results: [] });
    await searchThroughSeam({ query: 'q' }, {}, null);
    expect(seam.ledger.state.spentMicros).toBe(60_000);
    seam.searchTransport = async () => ({ results: [], costDollars: { total: 0.09 } });
    await searchThroughSeam({ query: 'q' }, {}, null);
    expect([seam.ledger.state.spentMicros, seam.halt]).toEqual([150_000, 'search_over_largest']);
    await expect(sendThroughSeam(body(), {}, null)).rejects.toMatchObject({ notSent: 'halted' });
  });
  it('a search the vendor refused with a status is charged nothing; one that ended with no answer is charged its largest', async () => {
    seam.searchTransport = async () => { throw new Error('Exa API error 500: oops'); };
    await expect(searchThroughSeam({ query: 'q' }, {}, null)).rejects.toThrow('500');
    expect(seam.ledger.state.spentMicros).toBe(0);
    seam.searchTransport = async () => { throw new Error('The operation was aborted'); };
    await expect(searchThroughSeam({ query: 'q' }, {}, null)).rejects.toThrow('aborted');
    expect(seam.ledger.state.spentMicros).toBe(60_000);
    // and the step's model call after a failed search is not sent, though the run goes on: the next one is
    expect(seam.halt).toBeNull();
    await expect(sendThroughSeam(body(), {}, null)).rejects.toMatchObject({ notSent: 'search_failed' });
    await sendThroughSeam(body(), {}, null);
    expect(seam.sends.map((s) => s.sent)).toEqual([false, true]);
  });
  it('no key for the search, or the vendor refusing the run itself, halts it', async () => {
    seam.searchTransport = async () => { throw new Error('EXA_API_KEY not configured'); };
    await expect(searchThroughSeam({ query: 'q' }, {}, null)).rejects.toThrow('not configured');
    expect(seam.halt).toBe('search_no_key');
    resetRun();
    seam.searchTransport = async () => { throw new Error('Exa API error 402: payment required'); };
    await expect(searchThroughSeam({ query: 'q' }, {}, null)).rejects.toThrow('402');
    expect(seam.halt).toBe('search_402');
  });
  it('three search errors in a row halt the run; a search that answers in between starts the count again', async () => {
    const failing = async () => { throw new Error('Exa API error 503: busy'); };
    seam.searchTransport = failing;
    for (let i = 0; i < HALT_AFTER_SEARCH_ERRORS - 1; i += 1) await expect(searchThroughSeam({ query: 'q' }, {}, null)).rejects.toThrow('503');
    expect(seam.halt).toBeNull();
    seam.searchTransport = async () => ({ results: [], costDollars: { total: 0.005 } });
    await searchThroughSeam({ query: 'q' }, {}, null);
    seam.searchTransport = failing;
    for (let i = 0; i < HALT_AFTER_SEARCH_ERRORS; i += 1) { expect(seam.halt).toBeNull(); await expect(searchThroughSeam({ query: 'q' }, {}, null)).rejects.toThrow('503'); }
    expect([HALT_AFTER_SEARCH_ERRORS, seam.halt]).toEqual([3, 'search_errors_in_a_row']);
  });
});

describe('the keys, by name', () => {
  const FILE = ['# a comment', 'OTHER_SECRET=zzz-other', 'CLAUDE_API_KEY="sk-made-up-for-this-row"', 'export EXA_API_KEY=exa-made-up-for-this-row', 'EODHD_API_KEY=eod-made-up'].join('\r\n');
  it('two names are read, into the process they are handed, and the answer is "present" or "missing": never a value', () => {
    const target = {};
    const status = loadKeys(FILE, target);
    expect(status).toEqual({ CLAUDE_API_KEY: 'present', EXA_API_KEY: 'present' });
    expect(Object.keys(target).sort()).toEqual(['CLAUDE_API_KEY', 'EXA_API_KEY']);
    expect(target).toEqual({ CLAUDE_API_KEY: 'sk-made-up-for-this-row', EXA_API_KEY: 'exa-made-up-for-this-row' });
    expect(JSON.stringify(status)).not.toMatch(/made-up|zzz|sk-|exa-/);
    expect(loadKeys('CLAUDE_API_KEY=\nNOTHING=1', {})).toEqual({ CLAUDE_API_KEY: 'missing', EXA_API_KEY: 'missing' });
    expect(KEY_NAMES).toEqual(['CLAUDE_API_KEY', 'EXA_API_KEY']);
    expect(envFileOf()).toBe('C:/Users/fashr/portfolio-duel/.env.local');
  });
  it('before a run, every database, SDK and proxy setting and any inherited key is cleared; a dry run reads no file and holds no key', () => {
    const target = {
      PATH: 'x', CLAUDE_API_KEY: 'inherited', EXA_API_KEY: 'inherited', ANTHROPIC_BASE_URL: 'https://elsewhere.test', ANTHROPIC_API_KEY: 'k', ANTHROPIC_AUTH_TOKEN: 't',
      GOOGLE_APPLICATION_CREDENTIALS: '/a.json', FIREBASE_SERVICE_ACCOUNT: '{}', FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080', GCLOUD_PROJECT: 'p', GOOGLE_CLOUD_PROJECT: 'p',
      HTTPS_PROXY: 'http://proxy.test', https_proxy: 'http://proxy.test', NODE_EXTRA_CA_CERTS: '/ca.pem',
    };
    const dry = prepareEnv(null, target);
    expect(Object.keys(target)).toEqual(['PATH']);
    expect(dry.keys).toEqual({ CLAUDE_API_KEY: 'not read (dry run)', EXA_API_KEY: 'not read (dry run)' });
    expect(dry.cleared).toHaveLength(13);
    const real = prepareEnv(FILE, { CLAUDE_API_KEY: 'inherited' });
    expect(real.keys).toEqual({ CLAUDE_API_KEY: 'present', EXA_API_KEY: 'present' });
    expect(JSON.stringify([dry, real])).not.toMatch(/inherited|made-up|proxy\.test|a\.json/);
    expect(['FIREBASE_PROJECT_ID', 'GOOGLE_APPLICATION_CREDENTIALS', 'FIRESTORE_EMULATOR_HOST'].every((k) => DATABASE_ENV.test(k))).toBe(true);
  });
  it('a key\'s value is taken out of any text before it is written: its name is left in its place', () => {
    const source = { CLAUDE_API_KEY: 'sk-made-up-for-this-row', EXA_API_KEY: 'exa-made-up-for-this-row', OTHER: 'left-as-it-is' };
    const text = 'error: 401 for sk-made-up-for-this-row; then exa-made-up-for-this-row twice: exa-made-up-for-this-row; left-as-it-is';
    expect(scrubKeys(text, source)).toBe('error: 401 for [CLAUDE_API_KEY]; then [EXA_API_KEY] twice: [EXA_API_KEY]; left-as-it-is');
    // no key in the process (a dry run): the text is as it was; a value too short to be a key blanks no ordinary word
    expect(scrubKeys(text, {})).toBe(text);
    expect(scrubKeys('the read ran', { CLAUDE_API_KEY: 'the', EXA_API_KEY: '' })).toBe('the read ran');
    expect(scrubKeys(42, source)).toBe('42');
  });
  it('no file of the harness reads a key\'s value out of the process, prints one, or writes one', () => {
    // the names appear once, as data, in runtime.mjs; nowhere is `process.env.<a key>` or `env.<a key>` read
    expect(PRODUCT.filter((f) => /(?:env|target|source)\s*(?:\.\s*|\[\s*['"`])(?:CLAUDE_API_KEY|EXA_API_KEY)/.test(code(f))).map((f) => f.name)).toEqual([]);
    // the search seam reads the search client's own error message, which holds the name: that one pattern set aside
    const MESSAGE = '/EXA_API_KEY not configured/';
    expect(code(own('seams.mjs')).split(MESSAGE)).toHaveLength(2);
    expect(PRODUCT.filter((f) => /CLAUDE_API_KEY|EXA_API_KEY/.test(code(f).split(MESSAGE).join(''))).map((f) => f.name)).toEqual(['runtime.mjs']);
    // the env file is read in one place, the entry, and its text goes to prepareEnv and nowhere else
    const readers = PRODUCT.filter((f) => /envFileOf\(/.test(code(f).replace(/export const envFileOf[^\n]*/, ''))).map((f) => f.name);
    expect(readers).toEqual(['offered.run.mjs']);
    expect(code(own('offered.run.mjs'))).toMatch(/prepareEnv\(mode === 'real' \? readFileSync\(envFileOf\(\), 'utf8'\) : null\)/);
    // what is printed about the keys is the status map
    expect(code(own('offered.run.mjs'))).toMatch(/keys \(names only\): \$\{Object\.entries\(prepared\.keys\)/);
    // a setting is reached by a name held in a variable in three places, all in runtime.mjs: a key is put in, a setting
    // is cleared, and a key's value is looked up in the one function that takes it out of a text
    const lookups = PRODUCT.flatMap((f) => [...code(f).matchAll(/\b(?:source|target|env)\[(?!['"`])[^\]]+\]/g)].map((m) => `${f.name}: ${m[0]}`));
    expect(lookups).toEqual(['runtime.mjs: target[n]', 'runtime.mjs: target[k]', 'runtime.mjs: source[n]']);
  });
});

describe('the run\'s folder', () => {
  const repoRoot = ROOT;
  it('is outside the repository and outside the main checkout, or the run refuses', () => {
    const outside = freshDir();
    expect(outDirOf({ name: 'run-1', parent: outside, repoRoot })).toBe(`${outside.replace(/\\/g, '/')}/run-1`);
    for (const parent of [repoRoot, join(repoRoot, 'docs', 'audits'), 'C:/Users/fashr/portfolio-duel', 'C:/Users/fashr/portfolio-duel/.claude/worktrees/x', 'c:\\users\\fashr\\PORTFOLIO-DUEL\\docs']) {
      expect(() => outDirOf({ name: 'run-1', parent, repoRoot }), parent).toThrow('outside the repository');
    }
    for (const name of [undefined, '', '../x', 'a/b', 'a\\b', '.hidden', 'x'.repeat(80)]) expect(() => outDirOf({ name, parent: outside, repoRoot }), String(name)).toThrow('OD_OUT');
    for (const parent of [undefined, null, '', 5]) expect(() => outDirOf({ name: 'run-1', parent: parent === undefined ? '' : parent, repoRoot }), String(parent)).toThrow();
  });
  it('the default is the one runs\' folder on this PC; on a system where that path would open under the working folder, it is refused', () => {
    expect(DEFAULT_OUT_PARENT).toBe('C:/Users/fashr/pd-measurements/offered-directions/runs');
    if (process.platform === 'win32') expect(outDirOf({ name: 'run-1', repoRoot })).toBe('C:/Users/fashr/pd-measurements/offered-directions/runs/run-1');
    // the same check, on any system: a relative folder opens under the working folder, which here is the repository
    expect(process.cwd().replace(/\\/g, '/').toLowerCase()).toBe(repoRoot.replace(/\\/g, '/').toLowerCase());
    expect(() => outDirOf({ name: 'run-1', parent: 'some/relative/folder', repoRoot })).toThrow('outside the repository');
    if (process.platform !== 'win32') expect(() => outDirOf({ name: 'run-1', repoRoot })).toThrow('outside the repository');
  });
  it('a link or a junction into a repository is followed: the folder it leads to is refused', () => {
    // a made-up repository in the temporary folder, and a link beside it that leads into it
    const base = freshDir();
    const madeUpRepo = join(base, 'repo');
    mkdirSync(join(madeUpRepo, 'docs'), { recursive: true });
    const link = join(base, 'looks-outside');
    symlinkSync(join(madeUpRepo, 'docs'), link, 'junction');
    try {
      expect(() => outDirOf({ name: 'run-1', parent: link, repoRoot: madeUpRepo, mainRoot: null })).toThrow('outside the repository');
      // the control: a plain folder beside it is outside
      mkdirSync(join(base, 'really-outside'));
      expect(outDirOf({ name: 'run-1', parent: join(base, 'really-outside'), repoRoot: madeUpRepo, mainRoot: null })).toMatch(/really-outside\/run-1$/);
    } finally {
      // the link itself is taken away first, never the folder it leads to
      try { unlinkSync(link); } catch { rmdirSync(link); }
    }
    expect(existsSync(join(madeUpRepo, 'docs'))).toBe(true);
  });
  it('only the run file writes, through one function, and only under the run\'s folder', () => {
    const writers = PRODUCT.filter((f) => callNamesOf(f.text, f.path).some((c) => /^(?:writeFileSync|writeFile|appendFileSync|appendFile|mkdirSync|createWriteStream|renameSync|copyFileSync|rmSync|unlinkSync)$/.test(c.name))).map((f) => f.name);
    expect(writers).toEqual(['run.mjs']);
    const run = code(own('run.mjs'));
    const targets = [...run.matchAll(/(?:writeFileSync|mkdirSync)\(([^,]+),/g)].map((m) => m[1].trim());
    expect(targets).toEqual(['path.join(dir', 'path.join(dir']);
    // the one write takes any key's value out of its text first; and `dir` is the folder outDirOf answered
    expect(run).toContain('const put = (file, text) => writeFileSync(path.join(dir, file), scrubKeys(text));');
    expect(run).toContain('const dir = outDirOf({ name, parent, repoRoot: REPO_ROOT });');
  });
});

describe('the made-up player', () => {
  it('is one made-up id with one made-up agent, seeded into each form\'s in-memory store with the game list\'s names', () => {
    const docs = seedDocsOf({ AAA: 'Aaa Corp', BBB: 'Bbb Inc' });
    expect(Object.keys(docs)).toEqual(['agents/offered-run-agent-01', 'peerRankings/AAA', 'peerRankings/BBB']);
    expect(docs['agents/offered-run-agent-01']).toEqual({ ownerId: RUN_PLAYER, name: 'Atlas', archetype: 'contrarian', loadouts: { baggerbomb: { archetype: 'momentum_chaser', book: null } } });
    expect(docs['agents/offered-run-agent-01']).not.toBe(RUN_AGENT_DOC);
    expect(RUN_PLAYER).toBe('offered-run-player-01');
  });
});

describe('one form, on a scripted route', () => {
  /** A route and a store that answer from a script: each post takes the next reply, which may set the stored form. */
  function scripted(replies) {
    let form = null;
    const posts = [];
    const db = { collection: () => ({ doc: () => ({ get: async () => ({ data: () => ({ form }) }) }) }) };
    const handler = async (req, res) => {
      posts.push(req.body);
      const next = replies[posts.length - 1];
      if (!next) throw new Error('the script has no reply left');
      if (next.form !== undefined) form = next.form;
      res.status(next.status ?? 200).json(next.body ?? {});
    };
    let n = 0;
    return { posts, deps: { handler, resetUidRateLimits: () => {}, makeDb: () => db, mintId: () => { n += 1; return `id-${n}`; }, sessionsCollection: 'sessions' } };
  }
  const opened = { body: { session: { sessionId: 's1', universe: 'research' }, form: { list: 'research', input: { read: 'sentence' }, route: { state: 'unread' } } } };
  const route = (over) => ({ state: 'read', kind: 'direction', said: 'direction', overrode: null, failed: null, area: 'an area', ...over });
  const read = (over) => ({ body: {}, form: { route: route(over) } });
  const stopOf = async (replies) => {
    const s = scripted(replies);
    const rec = await runForm(s.deps, { entry: { id: 'one-text', text: 'One text' }, run: 1 });
    return [rec.stop, s.posts.length];
  };

  it('the open, the read, the area step: three posts, and the form ends there', async () => {
    const s = scripted([opened, read(), { body: {}, form: { route: route(), state: 'running', next: 'choose', steps: [{ kind: 'area', pass: 1 }] } }]);
    const rec = await runForm(s.deps, { entry: { id: 'one-text', text: 'One text' }, run: 2 });
    expect([rec.stop, rec.run, rec.id]).toEqual(['after_area_step', 2, 'one-text']);
    expect(s.posts.map((p) => [p.action, p.op])).toEqual([['form', 'open'], ['form', 'step'], ['form', 'step']]);
    expect(s.posts[0]).toMatchObject({ text: 'One text' });
  });
  it('a read that gave no reading is a failed call, named with its reason: never "not a direction", and its area step is never sent', async () => {
    expect(await stopOf([opened, read({ kind: 'idea', said: null, overrode: 'read_failed', failed: 'timeout' })])).toEqual(['read_failed_timeout', 2]);
    expect(await stopOf([opened, read({ kind: 'idea', said: null, overrode: 'read_failed', failed: 'Request timed out: 30 s!' })])).toEqual(['read_failed_Request_timed_out_30_s', 2]);
    // either mark alone is enough
    expect(await stopOf([opened, read({ kind: 'idea', said: null, overrode: 'read_failed', failed: null })])).toEqual(['read_failed_unknown', 2]);
    expect(await stopOf([opened, read({ kind: 'idea', said: null, overrode: null, failed: 'route_threw' })])).toEqual(['read_failed_route_threw', 2]);
    // even if the failed read's form were filed as a direction, nothing more is sent for it
    expect(await stopOf([opened, read({ kind: 'direction', failed: 'unparseable_output' })])).toEqual(['read_failed_unparseable_output', 2]);
  });
  it('a read that gave a reading other than a direction, or that the form\'s code overrode, is "not read as a direction"', async () => {
    expect(await stopOf([opened, read({ kind: 'idea', said: 'idea' })])).toEqual(['not_read_as_a_direction', 2]);
    expect(await stopOf([opened, read({ kind: 'idea', said: 'direction', overrode: 'event_word' })])).toEqual(['not_read_as_a_direction', 2]);
    expect(await stopOf([opened, read({ kind: 'none', said: 'none' })])).toEqual(['not_read_as_a_direction', 2]);
  });
  it('an area step whose call failed is named with the form\'s own reason, and is not a step that ran', async () => {
    const failedStep = { status: 504, body: { error: 'step_failed', reason: 'timeout' }, form: { route: route(), state: 'running', failedSteps: [{ kind: 'area', reason: 'model_timeout' }] } };
    expect(await stopOf([opened, read(), failedStep])).toEqual(['area_step_failed_model_timeout', 3]);
    // with no reason on the stored step, the answer's own
    expect(await stopOf([opened, read(), { ...failedStep, form: { route: route(), failedSteps: [{ kind: 'area' }] } }])).toEqual(['area_step_failed_timeout', 3]);
  });
  it('a first step that is not the area step is said, whether it ran or failed', async () => {
    expect(await stopOf([opened, read(), { body: {}, form: { route: route(), steps: [{ kind: 'links', pass: 1 }] } }])).toEqual(['first_step_was_links', 3]);
    expect(await stopOf([opened, read(), { body: {}, form: { route: route(), steps: [] } }])).toEqual(['first_step_was_unknown', 3]);
    expect(await stopOf([opened, read(), { status: 504, body: { error: 'step_failed', reason: 'timeout' }, form: { route: route(), failedSteps: [{ kind: 'links', reason: 'timeout' }] } }])).toEqual(['first_step_was_links', 3]);
  });
  it('a form that does not open, opens with no read, or whose read answers an error, stops there with its reason', async () => {
    expect(await stopOf([{ status: 403, body: { error: 'not_allowed' } }])).toEqual(['open_refused_not_allowed', 1]);
    expect(await stopOf([{ status: 200, body: {} }])).toEqual(['open_refused_200', 1]);
    expect(await stopOf([{ body: { session: { sessionId: 's1' }, form: { input: { read: 'ticker' }, route: { state: 'none' } } } }])).toEqual(['opened_with_no_read', 1]);
    expect(await stopOf([opened, { status: 500, body: { error: 'server', reason: 'boom' } }])).toEqual(['read_500_boom', 2]);
    expect(await stopOf([opened, { body: {}, form: { route: { state: 'unread' } } }])).toEqual(['read_left_no_route', 2]);
    expect(await stopOf([opened, { body: {}, form: null }])).toEqual(['read_left_no_route', 2]);
    expect(await stopOf([opened, read(), { status: 409, body: { error: 'busy' }, form: { route: route() } }])).toEqual(['area_busy', 3]);
  });
  it('once the run has halted, a form is not opened at all', async () => {
    seam.halt = 'cap_usd';
    expect(await stopOf([opened])).toEqual(['not_run_cap_usd', 0]);
  });
});

describe('the pages', () => {
  const gameHas = (s) => ['AAA', 'BBB', 'CCC'].includes(s);
  const entries = [{ id: 'one-text', text: 'One text' }, { id: 'two-text', text: 'Two text' }, { id: 'three-text', text: 'Three text' }];
  const stored = {
    state: 'running', next: 'choose',
    candidates: [{ symbol: 'AAA', name: 'Aaa Corp', role: 'Supplier', linkFound: 'area_step' }, { symbol: 'ZZZ', name: 'Zzz Ltd', role: 'Product owner', linkFound: 'area_step' }],
    pending: [{ symbol: 'BBB', name: 'Bbb Inc', role: 'Supplier', reason: 'link_missing' }],
    context: [{ symbol: 'CCC', name: 'Ccc Co', role: 'Customer', reason: 'role', detail: null }, { symbol: null, name: 'Private Co', role: null, reason: 'unsupported', detail: 'link_not_found' }],
  };
  const direction = { state: 'read', kind: 'direction', said: 'direction', overrode: null, failed: null, area: 'an area', line: 'The model said a sentence about it.' };
  const whole = (id, run, over = {}) => ({
    id, run, stop: 'after_area_step', open: { list: 'research' }, marketAsks: 0, chargedUsd: 0.04,
    read: { status: 200, notSent: null, route: direction },
    area: { status: 200 }, stored, sends: [{ sent: true }, { sent: true }], searches: [{ sent: true }], ...over,
  });
  const records = [
    whole('one-text', 1),
    // one company of the game's list proposed: under the bar of two
    whole('two-text', 1, { stored: { ...stored, candidates: [stored.candidates[0]], pending: [] } }),
    whole('one-text', 2, { stop: 'not_read_as_a_direction', read: { status: 200, notSent: null, route: { state: 'read', kind: 'none', said: 'none', overrode: null, failed: null, line: 'Not an area.' } }, area: null, stored: null, sends: [{ sent: true }], searches: [] }),
    { id: 'two-text', run: 2, stop: 'not_run_cap_usd', open: null, read: null, area: null, stored: null, sends: [], searches: [], marketAsks: 0, chargedUsd: 0 },
    // a read that gave no reading: the route answered 200 and filed the form as an idea
    whole('three-text', 1, { stop: 'read_failed_timeout', read: { status: 200, notSent: null, route: { state: 'read', kind: 'idea', said: null, overrode: 'read_failed', failed: 'timeout', line: null } }, area: null, stored: null, searches: [] }),
    // an area step whose call failed: nothing came back to count
    whole('three-text', 2, { stop: 'area_step_failed_timeout', area: { status: 504, failed: true, failedWhy: 'timeout' }, stored: { ...stored, candidates: [], pending: [], context: [] } }),
  ];
  const facts = records.map((r) => factsOf(r, gameHas));
  const meta = {
    name: 'row', dry: false, startedAt: '2026-12-24T00:00:00.000Z', catalogueVersion: 'abc', planned: 6, runs: [1, 2], halt: 'cap_usd', guard: { allowed: 5, refused: [] },
    ledger: { capUsd: 8, spentBeforeMicros: 250_000, spentMicros: 120_000, modelMicros: 100_000, searchMicros: 20_000, calls: 5, searches: 2, notSent: [{ what: 'model' }] },
  };

  it('a form\'s companies come in the form\'s own order, each with its role and its reason code', () => {
    expect(namesOf(stored).map((n) => [n.where, n.symbol, n.role, n.code])).toEqual([
      ['candidate', 'AAA', 'Supplier', 'area_step'], ['candidate', 'ZZZ', 'Product owner', 'area_step'],
      ['waiting_for_link', 'BBB', 'Supplier', 'link_missing'], ['context', 'CCC', 'Customer', 'role'], ['context', null, null, 'unsupported:link_not_found'],
    ]);
    expect(namesOf(null)).toEqual([]);
  });
  it('"brought back" counts the companies proposed (candidates and those waiting for a link) that are on the game\'s list, each once; context is counted apart', () => {
    expect(facts[0]).toMatchObject({ ranWhole: true, direction: true, areaRan: true, candidates: 2, waiting: 1, context: 2, gameProposed: 2, gameKept: 1, gameAll: 3 });
    expect(facts[1]).toMatchObject({ gameProposed: 1, gameKept: 1, gameAll: 2 });
    expect(facts[2]).toMatchObject({ ranWhole: true, readRan: true, direction: false, readAs: 'none', areaRan: false, gameProposed: null });
    expect(facts[3]).toMatchObject({ ranWhole: false, readRan: false, direction: null, areaRan: false });
    // the same symbol twice is one company; a company not on the game's list is none
    expect(factsOf(whole('one-text', 1, { stored: { ...stored, pending: [{ symbol: 'AAA', name: 'Aaa Corp', role: 'Supplier', reason: 'link_missing' }] } }), gameHas).gameProposed).toBe(1);
    expect(factsOf(whole('one-text', 1, { stored: { ...stored, candidates: [stored.candidates[1]], pending: [] } }), gameHas)).toMatchObject({ gameProposed: 0, gameKept: 0, gameAll: 1 });
  });
  it('a failed call is no reading and no count: a read that gave no reading is not "not a direction", and a failed area step is not "fewer than two"', () => {
    expect(facts[4]).toMatchObject({ stop: 'read_failed_timeout', ranWhole: false, readRan: false, readAs: null, direction: null, areaRan: false, gameProposed: null });
    expect(facts[5]).toMatchObject({ stop: 'area_step_failed_timeout', ranWhole: false, readRan: true, direction: true, areaRan: false, areaFailed: true, gameProposed: null, gameKept: null, gameAll: null });
    // either mark of a failed read is enough, whatever the route was filed as
    for (const r of [{ ...direction, failed: 'timeout' }, { ...direction, overrode: 'read_failed' }, { ...direction, kind: 'idea', said: null, failed: 'no_call' }]) {
      expect(factsOf(whole('one-text', 1, { stop: 'read_failed_x', read: { status: 200, notSent: null, route: r } }), gameHas)).toMatchObject({ readRan: false, direction: null, readAs: null });
    }
    // a read whose call was not sent, or that answered an error, did not run either
    expect(factsOf(whole('one-text', 1, { stop: 'read_not_sent_cap_usd', read: { status: 499, notSent: 'cap_usd', route: null } }), gameHas).readRan).toBe(false);
    expect(factsOf(whole('one-text', 1, { stop: 'read_500', read: { status: 500, notSent: null, route: direction } }), gameHas).readRan).toBe(false);
  });
  it('the first paragraph names every text not read as a direction, every text with fewer than two, and every text that did not run, with its runs', () => {
    expect(flaggedOf(facts, entries)).toEqual({
      notDirection: [{ id: 'one-text', runs: [2] }],
      fewerThanTwo: [{ id: 'two-text', runs: [1] }],
      didNotRun: [{ id: 'two-text', runs: ['2 (not_run_cap_usd)'] }, { id: 'three-text', runs: ['1 (read_failed_timeout)', '2 (area_step_failed_timeout)'] }],
    });
    expect(firstParagraphOf(facts, entries, { planned: 6 })).toBe('3 of 6 forms ran whole. Not read as a direction: `one-text` (run 2). Brought back fewer than two of the game\'s companies: `two-text` (run 1). Did not run whole: `two-text` (run 2 (not_run_cap_usd)), `three-text` (run 1 (read_failed_timeout); run 2 (area_step_failed_timeout)).');
    const clean = [whole('one-text', 1), whole('one-text', 2)].map((r) => factsOf(r, gameHas));
    expect(firstParagraphOf(clean, [entries[0]], { planned: 2 })).toBe('2 of 2 forms ran whole. Every text whose read ran was read as a direction. Every text whose area step ran brought back at least two of the game\'s companies. No text was left out.');
    expect(firstParagraphOf(clean, [entries[0]], { planned: 2, dry: true })).toMatch(/^THIS WAS A DRY RUN: /);
    // exactly two is at the bar
    const two = factsOf(whole('one-text', 1), gameHas);
    expect([two.gameProposed, flaggedOf([two], entries).fewerThanTwo]).toEqual([2, []]);
  });
  it('a run that stopped on an error of its own says so first, and says how many forms were never started', () => {
    const cut = firstParagraphOf(facts.slice(0, 5), entries, { planned: 6, crashed: 'the store broke' });
    expect(cut).toMatch(/^THE RUN STOPPED ON AN ERROR OF ITS OWN \(the store broke\): /);
    expect(cut).toContain('3 of 6 forms ran whole.');
    expect(cut).toContain('1 of the 6 planned forms were never started.');
    expect(cut).not.toContain('No text was left out.');
    const page = countsPageOf(facts.slice(0, 5), entries, { ...meta, crashed: 'the store broke' });
    expect(page).toContain('The run stopped on an error of its own: these counts cover only the forms that ran before it.');
    expect(page).toContain('| `three-text` | 2 | not_started | — | — | — | — |');
    expect(page).not.toContain('the store broke');
  });
  it('the owner\'s print holds the route and each company with its role and reason code, and says it is not for the repository', () => {
    const page = ownerPrintOf(records, entries, gameHas, meta);
    expect(page).toContain('**Not for the repository.**');
    expect(page).toContain('| 1 | Aaa Corp | AAA | yes | candidate | Supplier | area_step |');
    expect(page).toContain('| 2 | Zzz Ltd | ZZZ | no | candidate | Product owner | area_step |');
    expect(page).toContain('| 5 | Private Co | — | no | context | — | unsupported:link_not_found |');
    expect(page).toContain('- Route: **none** (the model said none); the model\'s line on its read: "Not an area."');
    expect(page).toContain('- Route: **direction** (the model said direction); area words: "an area"; the model\'s line on its read: "The model said a sentence about it."');
    // a failed read is printed as a failed read, and a failed area step as one: never as the model's reading or a count
    expect(page).toContain('- Route: the read gave no reading (timeout). The form was filed as "idea" by default, which is not a reading of the text');
    expect(page).toContain('- Area step: its call failed (timeout). Nothing is counted for it.');
    expect(page).toContain('The run halted: cap_usd.');
    expect(page).toContain('Spend: this run $0.1200 (model $0.1000 over 5 calls; search $0.0200 over 2 searches); earlier real runs $0.2500; together $0.3700 of a cap of $8.0000.');
    expect(page.indexOf('## `one-text`')).toBeLessThan(page.indexOf('## `two-text`'));
    // a code override of the model's reading is printed with what the model said
    const overridden = whole('one-text', 1, { stop: 'not_read_as_a_direction', read: { status: 200, notSent: null, route: { ...direction, kind: 'idea', overrode: 'event_word' } }, area: null, stored: null });
    expect(ownerPrintOf([overridden], [entries[0]], gameHas, meta)).toContain('- Route: **idea** (the model said direction; code overrode it: event_word)');
  });
  it('the counts page holds counts and catalogue ids only: no company, no symbol, no line of the model\'s', () => {
    const page = countsPageOf(facts, entries, meta);
    for (const word of ['Aaa', 'AAA', 'Zzz', 'ZZZ', 'Bbb', 'Ccc', 'Private Co', 'Supplier', 'The model said', 'Not an area', 'an area']) expect(page.includes(word), word).toBe(false);
    expect(page).toContain('| Forms planned | 6 |');
    expect(page).toContain('| Forms that ran whole | 3 |');
    expect(page).toContain('| Reads that gave a reading | 4 |');
    expect(page).toContain('| Read as a direction | 3 |');
    expect(page).toContain('| Read as something else | 1 |');
    expect(page).toContain('| Area steps that ran | 2 |');
    expect(page).toContain('| Area steps whose call failed | 1 |');
    expect(page).toContain('| Area steps with two or more of the game\'s companies proposed | 1 |');
    expect(page).toContain('| Area steps with fewer than two | 1 |');
    expect(page).toContain('| Spend, this run | $0.1200 |');
    expect(page).toContain('| Spend, earlier real runs | $0.2500 |');
    expect(page).toContain('| Cap, over every real run | $8.0000 |');
    expect(page).toContain('Halt: cap_usd.');
    expect(page).toContain('Texts not read as a direction, by catalogue id: `one-text` (run 2).');
    expect(page).toContain('Texts that did not run whole, by catalogue id: `two-text` (run 2 (not_run_cap_usd)), `three-text` (run 1 (read_failed_timeout), 2 (area_step_failed_timeout)).');
  });
  it('the counts page says, for each text and each run, the route and how many of the game\'s companies came back', () => {
    const page = countsPageOf(facts, entries, meta);
    const rows = page.slice(page.indexOf('| Catalogue id |')).split('\n').filter((l) => l.startsWith('| `'));
    expect(rows).toEqual([
      '| `one-text` | 1 | after_area_step | direction | 2 | 1 | 3 |',
      '| `one-text` | 2 | not_read_as_a_direction | none | — | — | — |',
      '| `two-text` | 1 | after_area_step | direction | 1 | 1 | 2 |',
      '| `two-text` | 2 | not_run_cap_usd | — | — | — | — |',
      '| `three-text` | 1 | read_failed_timeout | — | — | — | — |',
      '| `three-text` | 2 | area_step_failed_timeout | direction | — | — | — |',
    ]);
    // a stop's reason is a code on this page, never a sentence: anything else in it is flattened
    const odd = countsPageOf([{ ...facts[4], stop: 'read_failed_Aaa Corp said: no | really' }], [entries[2]], { ...meta, runs: [1] });
    expect(odd).toContain('| `three-text` | 1 | read_failed_Aaa_Corp_said_no_really | — | — | — | — |');
  });
});
