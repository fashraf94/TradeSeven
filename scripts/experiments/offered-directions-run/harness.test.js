// scripts/experiments/offered-directions-run/harness.test.js
//
// Offered directions (pilot build S2), the run stop — THE HARNESS'S OWN RULES, on its parts and on its source:
//   · it imports nothing from the research exam's folder, and opens no exam file
//   · two hosts in a real run, none in a dry run; every other request is refused and halts the run
//   · the cap: the real spend so far plus the largest charge the next call can make, before every send
//   · the keys by name: "present" or "missing", never a value
//   · the run's folder is outside the repository; the counts page holds no company and no model line
// The whole harness through the route's own handler is offeredRun.dry.test.js.

import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, it, expect } from 'vitest';
import { callNamesOf, importSpecifiersOf, opaqueImportsOf, stripComments } from '../../../api/_utils/filmRoom/__fixtures__/jsSource.js';
import { SEARCH_SET_ASIDE_USD } from '../../../api/_utils/playerSpend/limits.js';
import { OUTPUT_FORMAT_ALLOWANCE_TOKENS } from '../../../api/_utils/sharedResearch/formSpend.js';
import { MODEL_PRICES } from '../../../api/_utils/sharedResearch/modelTurn.js';
import { countsPageOf, factsOf, firstParagraphOf, flaggedOf, namesOf, ownerPrintOf } from './print.mjs';
import { RUN_AGENT_DOC, RUN_PLAYER, askedOf, capLineOf, capOf, seedDocsOf } from './run.mjs';
import { DATABASE_ENV, KEY_NAMES, envFileOf, loadKeys, outDirOf, prepareEnv } from './runtime.mjs';
import {
  ALLOWED_HOSTS, CAP_USD, FORMAT_ALLOWANCE_TOKENS, HALT_AFTER_MODEL_ERRORS, MODEL_HOST, SEARCH_HOST, SEARCH_LARGEST_USD,
  installFetchGuard, largestModelUsdOf, makeLedger, realModelUsdOf, resetRun, seam, searchThroughSeam, sendThroughSeam, usageOf,
} from './seams.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..', '..');
const FOLDER = 'scripts/experiments/offered-directions-run/';
const OWN = readdirSync(HERE).filter((n) => /\.(?:mjs|js)$/.test(n)).sort().map((name) => ({ name, path: `${FOLDER}${name}`, text: readFileSync(join(HERE, name), 'utf8').replace(/\r\n/g, '\n') }));
const code = (f) => stripComments(f.text, f.path);
const importsOf = ({ path, text }) => importSpecifiersOf(text, path).map((s) => (s.startsWith('.') ? posix.normalize(posix.join(posix.dirname(path), s)) : s));
const isTest = (f) => /\.test\.js$/.test(f.name);
const PRODUCT = OWN.filter((f) => !isTest(f));

const MODEL = 'claude-sonnet-5-5';
const body = (over = {}) => ({ model: MODEL, max_tokens: 2500, system: 'A system prompt.', messages: [{ role: 'user', content: 'Some words.' }], ...over });
const answer = (usage = { input_tokens: 1000, output_tokens: 200 }) => ({ content: [{ type: 'text', text: '{"a":1}' }], stop_reason: 'end_turn', usage });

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
      'run.mjs': ['./drive.mjs', './fakes.mjs', './print.mjs', './seams.mjs', 'node:fs', 'node:path'],
      'runtime.mjs': ['node:path'],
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
  it('are the model\'s and the search\'s, and the search client\'s own address is on the second', () => {
    expect(ALLOWED_HOSTS).toEqual(['api.anthropic.com', 'api.exa.ai']);
    expect([MODEL_HOST, SEARCH_HOST]).toEqual([...ALLOWED_HOSTS]);
    expect(readFileSync(join(ROOT, 'api/helpers/exaClient.js'), 'utf8')).toContain(`'https://${SEARCH_HOST}/search'`);
  });
  it('a request to either passes; to any other host, or not over https, it is refused, counted, and halts the run', async () => {
    const calls = [];
    const target = { fetch: async (url) => { calls.push(String(url)); return 'ok'; } };
    const guard = installFetchGuard(ALLOWED_HOSTS, target);
    expect(await target.fetch('https://api.anthropic.com/v1/messages')).toBe('ok');
    expect(await target.fetch({ url: 'https://api.exa.ai/search' })).toBe('ok');
    expect(seam.halt).toBeNull();
    for (const bad of ['https://example.com/x', 'http://api.anthropic.com/v1/messages', 'https://api.anthropic.com.evil.test/v1', 'https://firestore.googleapis.com/v1/x', 'https://api.exa.ai:8443/search', 'not an address']) {
      await expect(target.fetch(bad), bad).rejects.toThrow('is refused');
    }
    expect(calls).toEqual(['https://api.anthropic.com/v1/messages', '[object Object]']);
    expect(guard.tally.allowed).toBe(2);
    expect(guard.tally.refused).toEqual(['example.com', 'api.anthropic.com', 'api.anthropic.com.evil.test', 'firestore.googleapis.com', 'api.exa.ai:8443', 'an unreadable address']);
    expect(seam.halt).toBe('guard_refused');
    guard.undo();
    expect(await target.fetch('https://example.com/x')).toBe('ok');
  });
  it('a dry run allows no host at all', async () => {
    const target = { fetch: async () => 'ok' };
    installFetchGuard([], target);
    for (const url of ['https://api.anthropic.com/v1/messages', 'https://api.exa.ai/search']) await expect(target.fetch(url)).rejects.toThrow('is refused');
  });
});

describe('the cap', () => {
  it('is 8 dollars; a setting may lower it and never raise it; and it is the first thing a run prints', () => {
    expect([CAP_USD, capOf(undefined), capOf(''), capOf('5'), capOf(8)]).toEqual([8, 8, 8, 5, 8]);
    for (const bad of ['8.01', '100', '0', '-1', 'eight', NaN]) expect(() => capOf(bad), String(bad)).toThrow();
    expect(capLineOf(8, 'real')).toMatch(/^\[offered run\] THE CAP: \$8\.00\. A real run/);
    expect(capLineOf(8, 'dry')).toMatch(/^\[offered run\] THE CAP: \$8\.00\. A dry run/);
    const entry = OWN.find((f) => f.name === 'offered.run.mjs');
    const logs = [...code(entry).matchAll(/console\.log\(([^\n]*)/g)].map((m) => m[1]);
    expect(logs[0]).toMatch(/^capLineOf\(capOf\(env\.OD_CAP_USD\), /);
  });
  it('a real run with no go from the founder is refused: only the exact word counts, and a dry run needs none', () => {
    expect(askedOf({})).toEqual({ mode: 'dry', capUsd: 8, runs: [1, 2], textIds: null });
    expect(askedOf({ OD_MODE: 'dry', OD_FOUNDER_SAID_GO: 'no' }).mode).toBe('dry');
    for (const said of [undefined, '', 'no', 'YES', 'Yes', ' yes', 'yes ', 'true', '1', 'go']) {
      expect(() => askedOf({ OD_MODE: 'real', OD_FOUNDER_SAID_GO: said }), String(said)).toThrow('the founder\'s own typed "go"');
    }
    expect(askedOf({ OD_MODE: 'real', OD_FOUNDER_SAID_GO: 'yes' })).toEqual({ mode: 'real', capUsd: 8, runs: [1, 2], textIds: null });
    // a mode that is neither is refused, never read as a dry run or a real one
    for (const mode of ['REAL', 'live', '', 'Dry']) expect(() => askedOf({ OD_MODE: mode, OD_FOUNDER_SAID_GO: 'yes' }), mode).toThrow('OD_MODE must be dry or real');
    // the cap may be lowered, never raised; the runs are 1 and 2, each once; the texts are ids
    expect(askedOf({ OD_CAP_USD: '2.5', OD_RUNS: '1', OD_TEXTS: 'card-payments, nuclear-power,' })).toEqual({ mode: 'dry', capUsd: 2.5, runs: [1], textIds: ['card-payments', 'nuclear-power'] });
    expect(() => askedOf({ OD_CAP_USD: '9' })).toThrow('never raised');
    for (const runs of ['3', '1,1', '0', 'one', '1,2,3']) expect(() => askedOf({ OD_RUNS: runs }), runs).toThrow('OD_RUNS');
  });
  it('in the entry, the go is checked before the env file is read, and the env file before any module of the route is loaded', () => {
    const text = code(OWN.find((f) => f.name === 'offered.run.mjs'));
    const [asked, envFile, route] = ['= askedOf(env);', 'readFileSync(envFileOf()', "import('../../../api/forge/shared-research.js')"].map((needle) => text.indexOf(needle));
    expect(asked).toBeGreaterThan(-1);
    expect(asked).toBeLessThan(envFile);
    expect(envFile).toBeLessThan(route);
    // the mode the run goes by is the one askedOf answered, and the entry reads the go's setting nowhere itself
    expect(text).toContain('const { mode, capUsd, runs, textIds } = askedOf(env);');
    expect(text.includes('OD_FOUNDER_SAID_GO')).toBe(false);
  });
  it('the real spend so far plus the next call\'s largest charge must fit: at the cap it does, a millionth over it does not', () => {
    const ledger = makeLedger(1);
    ledger.model(0.4);
    ledger.search(0.1);
    expect(ledger.spentUsd()).toBe(0.5);
    expect([ledger.refuse(0.5), ledger.refuse(0.499999), ledger.refuse(0.500001), ledger.refuse(0)]).toEqual([null, null, 'cap_usd', null]);
    expect([ledger.refuse(Infinity), ledger.refuse(NaN), ledger.refuse(-1)]).toEqual(['no_price', 'no_price', 'no_price']);
    expect(ledger.state).toMatchObject({ calls: 1, searches: 1, modelMicros: 400_000, searchMicros: 100_000, spentMicros: 500_000 });
    for (const bad of [0, -1, NaN, Infinity, '8']) expect(() => makeLedger(bad)).toThrow();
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
    await expect(sendThroughSeam(body(), {}, null)).rejects.toMatchObject({ status: 499 });
  });
  it('a search that reports nothing is charged its largest; one that reports more than its largest halts the run', async () => {
    seam.searchTransport = async () => ({ results: [] });
    await searchThroughSeam({ query: 'q' }, {}, null);
    expect(seam.ledger.state.spentMicros).toBe(60_000);
    seam.searchTransport = async () => ({ results: [], costDollars: { total: 0.09 } });
    await searchThroughSeam({ query: 'q' }, {}, null);
    expect([seam.ledger.state.spentMicros, seam.halt]).toEqual([150_000, 'search_over_largest']);
  });
  it('a search the vendor refused with a status is charged nothing; one that ended with no answer is charged its largest', async () => {
    seam.searchTransport = async () => { throw new Error('Exa API error 500: oops'); };
    await expect(searchThroughSeam({ query: 'q' }, {}, null)).rejects.toThrow('500');
    expect(seam.ledger.state.spentMicros).toBe(0);
    seam.searchTransport = async () => { throw new Error('The operation was aborted'); };
    await expect(searchThroughSeam({ query: 'q' }, {}, null)).rejects.toThrow('aborted');
    expect(seam.ledger.state.spentMicros).toBe(60_000);
    // and the step's model call after a failed search is not sent
    await expect(sendThroughSeam(body(), {}, null)).rejects.toMatchObject({ notSent: 'search_failed' });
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
  it('no file of the harness reads a key\'s value out of the process, prints one, or writes one', () => {
    // the names appear once, as data, in runtime.mjs; nowhere is `process.env.<a key>` or `env.<a key>` read
    expect(PRODUCT.filter((f) => /(?:env|target)\s*(?:\.\s*|\[\s*['"`])(?:CLAUDE_API_KEY|EXA_API_KEY)/.test(code(f))).map((f) => f.name)).toEqual([]);
    // the search seam reads the search client's own error message, which holds the name: that one pattern set aside
    const MESSAGE = '/EXA_API_KEY not configured/';
    expect(code(OWN.find((f) => f.name === 'seams.mjs')).split(MESSAGE)).toHaveLength(2);
    expect(PRODUCT.filter((f) => /CLAUDE_API_KEY|EXA_API_KEY/.test(code(f).split(MESSAGE).join(''))).map((f) => f.name)).toEqual(['runtime.mjs']);
    // the env file is read in one place, the entry, and its text goes to prepareEnv and nowhere else
    const readers = PRODUCT.filter((f) => /envFileOf\(/.test(code(f).replace(/export const envFileOf[^\n]*/, ''))).map((f) => f.name);
    expect(readers).toEqual(['offered.run.mjs']);
    expect(code(OWN.find((f) => f.name === 'offered.run.mjs'))).toMatch(/prepareEnv\(mode === 'real' \? readFileSync\(envFileOf\(\), 'utf8'\) : null\)/);
    // what is printed about the keys is the status map
    expect(code(OWN.find((f) => f.name === 'offered.run.mjs'))).toMatch(/keys \(names only\): \$\{Object\.entries\(prepared\.keys\)/);
  });
});

describe('the run\'s folder', () => {
  const repoRoot = ROOT;
  it('is outside the repository and outside the main checkout, or the run refuses', () => {
    expect(outDirOf({ name: 'run-1', repoRoot })).toBe('C:/Users/fashr/pd-measurements/offered-directions/runs/run-1');
    for (const parent of [repoRoot, join(repoRoot, 'docs', 'audits'), 'C:/Users/fashr/portfolio-duel', 'C:/Users/fashr/portfolio-duel/.claude/worktrees/x', 'c:\\users\\fashr\\PORTFOLIO-DUEL\\docs']) {
      expect(() => outDirOf({ name: 'run-1', parent, repoRoot }), parent).toThrow('outside the repository');
    }
    for (const name of [undefined, '', '../x', 'a/b', 'a\\b', '.hidden', 'x'.repeat(80)]) expect(() => outDirOf({ name, repoRoot }), String(name)).toThrow('OD_OUT');
  });
  it('only the run file writes, and only under the run\'s folder', () => {
    const writers = PRODUCT.filter((f) => callNamesOf(f.text, f.path).some((c) => /^(?:writeFileSync|writeFile|appendFileSync|appendFile|mkdirSync|createWriteStream|renameSync|copyFileSync)$/.test(c.name))).map((f) => f.name);
    expect(writers).toEqual(['run.mjs']);
    const run = code(OWN.find((f) => f.name === 'run.mjs'));
    const targets = [...run.matchAll(/(?:writeFileSync|mkdirSync)\(([^,]+),/g)].map((m) => m[1].trim());
    expect(targets.length).toBeGreaterThanOrEqual(6);
    expect(targets.filter((t) => !t.startsWith('path.join(outDir'))).toEqual([]);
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

describe('the pages', () => {
  const gameHas = (s) => ['AAA', 'BBB', 'CCC'].includes(s);
  const entries = [{ id: 'one-text', text: 'One text' }, { id: 'two-text', text: 'Two text' }];
  const stored = {
    state: 'running', next: 'choose',
    candidates: [{ symbol: 'AAA', name: 'Aaa Corp', role: 'Supplier', linkFound: 'area_step' }, { symbol: 'ZZZ', name: 'Zzz Ltd', role: 'Product owner', linkFound: 'area_step' }],
    pending: [{ symbol: 'BBB', name: 'Bbb Inc', role: 'Supplier', reason: 'link_missing' }],
    context: [{ symbol: 'CCC', name: 'Ccc Co', role: 'Customer', reason: 'role', detail: null }, { symbol: null, name: 'Private Co', role: null, reason: 'unsupported', detail: 'link_not_found' }],
  };
  const whole = (id, run, over = {}) => ({
    id, run, stop: 'after_area_step', open: { list: 'research' }, marketAsks: 0, chargedUsd: 0.04,
    read: { status: 200, notSent: null, route: { kind: 'direction', said: 'direction', overrode: null, area: 'an area', line: 'The model said a sentence about it.' } },
    area: { status: 200 }, stored, sends: [{ sent: true }, { sent: true }], searches: [{ sent: true }], ...over,
  });
  const records = [
    whole('one-text', 1),
    whole('two-text', 1, { stored: { ...stored, candidates: [stored.candidates[1]], pending: [] } }),
    whole('one-text', 2, { stop: 'not_read_as_a_direction', read: { status: 200, notSent: null, route: { kind: 'none', said: 'none', line: 'Not an area.' } }, area: null, stored: null, sends: [{ sent: true }], searches: [] }),
    { id: 'two-text', run: 2, stop: 'not_run_cap_usd', open: null, read: null, area: null, stored: null, sends: [], searches: [], marketAsks: 0, chargedUsd: 0 },
  ];
  const facts = records.map((r) => factsOf(r, gameHas));
  const meta = { name: 'row', dry: false, startedAt: '2026-12-24T00:00:00.000Z', catalogueVersion: 'abc', planned: 4, halt: 'cap_usd', guard: { allowed: 5, refused: [] }, ledger: { capUsd: 8, spentMicros: 120_000, modelMicros: 100_000, searchMicros: 20_000, calls: 5, searches: 2, notSent: [{ what: 'model' }] } };

  it('a form\'s companies come in the form\'s own order, each with its role and its reason code', () => {
    expect(namesOf(stored).map((n) => [n.where, n.symbol, n.role, n.code])).toEqual([
      ['candidate', 'AAA', 'Supplier', 'area_step'], ['candidate', 'ZZZ', 'Product owner', 'area_step'],
      ['waiting_for_link', 'BBB', 'Supplier', 'link_missing'], ['context', 'CCC', 'Customer', 'role'], ['context', null, null, 'unsupported:link_not_found'],
    ]);
    expect(namesOf(null)).toEqual([]);
  });
  it('"brought back" counts the companies proposed (candidates and those waiting for a link) that are on the game\'s list, each once; context is counted apart', () => {
    expect(facts[0]).toMatchObject({ ranWhole: true, direction: true, areaRan: true, candidates: 2, waiting: 1, context: 2, gameProposed: 2, gameKept: 1, gameAll: 3 });
    expect(facts[1]).toMatchObject({ gameProposed: 0, gameKept: 0, gameAll: 1 });
    expect(facts[2]).toMatchObject({ ranWhole: true, readRan: true, direction: false, readAs: 'none', areaRan: false, gameProposed: null });
    expect(facts[3]).toMatchObject({ ranWhole: false, readRan: false, direction: null, areaRan: false });
    // the same symbol twice is one company
    expect(factsOf(whole('one-text', 1, { stored: { ...stored, pending: [{ symbol: 'AAA', name: 'Aaa Corp', role: 'Supplier', reason: 'link_missing' }] } }), gameHas).gameProposed).toBe(1);
  });
  it('the first paragraph names every text not read as a direction, every text with fewer than two, and every text that did not run, with its runs', () => {
    expect(flaggedOf(facts, entries)).toEqual({
      notDirection: [{ id: 'one-text', runs: [2] }],
      fewerThanTwo: [{ id: 'two-text', runs: [1] }],
      didNotRun: [{ id: 'two-text', runs: ['2 (not_run_cap_usd)'] }],
    });
    expect(firstParagraphOf(facts, entries, { planned: 4 })).toBe('3 of 4 forms ran whole. Not read as a direction: `one-text` (run 2). Brought back fewer than two of the game\'s companies: `two-text` (run 1). Did not run whole: `two-text` (run 2 (not_run_cap_usd)).');
    const clean = [whole('one-text', 1), whole('one-text', 2)].map((r) => factsOf(r, gameHas));
    expect(firstParagraphOf(clean, [entries[0]], { planned: 2 })).toBe('2 of 2 forms ran whole. Every text whose read ran was read as a direction. Every text whose area step ran brought back at least two of the game\'s companies. No text was left out.');
    expect(firstParagraphOf(clean, [entries[0]], { planned: 2, dry: true })).toMatch(/^THIS WAS A DRY RUN: /);
  });
  it('the owner\'s print holds the route and each company with its role and reason code, and says it is not for the repository', () => {
    const page = ownerPrintOf(records, entries, gameHas, meta);
    expect(page).toContain('**Not for the repository.**');
    expect(page).toContain('| 1 | Aaa Corp | AAA | yes | candidate | Supplier | area_step |');
    expect(page).toContain('| 2 | Zzz Ltd | ZZZ | no | candidate | Product owner | area_step |');
    expect(page).toContain('| 5 | Private Co | — | no | context | — | unsupported:link_not_found |');
    expect(page).toContain('- Route: **none** (the model said none)');
    expect(page).toContain('The run halted: cap_usd.');
    expect(page.indexOf('## `one-text`')).toBeLessThan(page.indexOf('## `two-text`'));
  });
  it('the counts page holds counts and catalogue ids only: no company, no symbol, no line of the model\'s', () => {
    const page = countsPageOf(facts, entries, meta);
    for (const word of ['Aaa', 'AAA', 'Zzz', 'ZZZ', 'Bbb', 'Ccc', 'Private Co', 'Supplier', 'The model said', 'Not an area', 'an area']) expect(page.includes(word), word).toBe(false);
    expect(page).toContain('| Forms planned | 4 |');
    expect(page).toContain('| Forms that ran whole | 3 |');
    expect(page).toContain('| Read as a direction | 2 |');
    expect(page).toContain('| Area steps with fewer than two | 1 |');
    expect(page).toContain('| Spend, total | $0.1200 |');
    expect(page).toContain('Halt: cap_usd.');
    expect(page).toContain('Texts not read as a direction, by catalogue id: `one-text` (run 2).');
  });
});
