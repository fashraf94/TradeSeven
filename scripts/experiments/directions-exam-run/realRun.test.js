// scripts/experiments/directions-exam-run/realRun.test.js
// The pack the runner holds now: leave-out-1 (since 31 Dec 2026). The directions-3 pack, which the runner sat on 29 Dec 2026, is spent.
//
// The leave-out-1 check's run — THE HARNESS IN REAL MODE, THROUGH THE ROUTE'S OWN HANDLER, WITH THE MODEL SDK'S OWN CLIENT
// AND THE SEARCH CLIENT'S OWN CODE, ON A STUBBED NETWORK. Everything a real run uses is the real thing here but the
// network: the route, the SDK's client, the search client, the cap, the tickets, the guard, the lock, the ledger.
//
// NOTHING LEAVES THE PROCESS. The process's fetch is a stub for the whole of this file, put in place before any module of
// the route or the SDK is loaded, and never put back. The two keys are made up for this file. Every pack here is made up.
//
// What these rows hold, which no dry run can:
//   · three forms side by side: every request has its own cap check, through the SDK's and the search client's own code
//   · the cap cuts a run of three forms on the money set aside, before it is spent
//   · a read that hangs is cut by the app's own deadline, is known as cut off, and is sent once more
//   · once: a second real run sits only what no earlier one started; the lock; what earlier runs spent

import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const net = vi.hoisted(() => {
  const state = { reached: [], answer: null, stub: null, open: 0, most: 0 };
  state.stub = async (url, init = {}) => {
    const call = { url: String(url?.url ?? url), redirect: init.redirect ?? null, key: new Headers(init.headers ?? {}).get('x-api-key'), body: typeof init.body === 'string' ? JSON.parse(init.body) : null, signal: init.signal ?? null };
    state.reached.push(call);
    if (!state.answer) throw new Error('the stubbed network was asked with no answer set');
    state.open += 1;
    state.most = Math.max(state.most, state.open);
    try { return await state.answer(call); } finally { state.open -= 1; }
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
vi.mock('../../../src/config/plainLinesFlags.js', async (importOriginal) => (await import('./mocks.mjs')).plainLinesFlags(await importOriginal()));
vi.mock('../../../api/_utils/directionPlans/advance.js', async (importOriginal) => (await import('./mocks.mjs')).directionAdvance(await importOriginal()));
vi.mock('../../../api/_utils/sharedResearch/formMarket.js', async () => (await import('./mocks.mjs')).formMarket());

const { runExam, OWNER_FILE } = await import('./run.mjs');
const { nyDayOf } = await import('./market.mjs');
const { madeUpModel, madeUpSearch, madeUpSnapshot } = await import('./fakes.mjs');
const { LEDGER_FILE, LOCK_FILE, prepareEnv } = await import('../offered-directions-run/runtime.mjs');
const { MODEL_HOST, SEARCH_HOST, seam } = await import('./seams.mjs');
const { NAMES, wordingStateOf } = await import('./wording.mjs');

// no inherited key and no database setting in this process; then the two keys, made up for this file
prepareEnv(null);
const MODEL_KEY = 'sk-made-up-key-for-the-stubbed-network-01';
const SEARCH_KEY = 'exa-made-up-key-for-the-stubbed-network-02';
process.env.CLAUDE_API_KEY = MODEL_KEY;
process.env.EXA_API_KEY = SEARCH_KEY;
const { loadApp } = await import('./app.mjs');

const NOW = Date.parse('2027-01-05T18:00:00Z');
const THREE = 'I like companies that make heavy machines. What should we look at?'; // a direction whose three forms are filled (fakes.mjs)
const packOf = (...cases) => ({ cases: cases.map(([id, part, runs, sentence]) => ({ id, part, runs, sentence })), sha256: 'a'.repeat(64), bytes: 1, name: 'made-up' });
const [W1, S1, S3, F4] = [['W1', 'whole_run', 1, THREE], ['S1', 'read', 1, 'I like companies that lay railway track.'], ['S3', 'read', 1, 'Is the whole market going up?'], ['F4', 'first_look', 1, 'Tell me something good.']];

const json = (status, value) => new Response(JSON.stringify(value), { status, headers: { 'content-type': 'application/json' } });
const hostOf = (call) => new URL(call.url).host;
const later = (ms) => new Promise((r) => { setTimeout(r, ms); });
/** The network as the two vendors would answer it, from the made-up model and search; a cut-off answer hangs until the request is dropped. */
const vendorsOf = ({ slow = () => 0 } = {}) => {
  const [model, search] = [madeUpModel(), madeUpSearch()];
  return async (call) => {
    if (hostOf(call) === SEARCH_HOST) {
      await later(slow(call));
      try { return json(200, await search(call.body)); } catch { return json(500, { error: 'busy' }); }
    }
    let answer;
    try { answer = await model(call.body); } catch (err) {
      if (err.name !== 'AbortError') return json(err.status, { type: 'error', error: { type: 'invalid_request_error', message: err.message } });
      return new Promise((_resolve, reject) => { call.signal.addEventListener('abort', () => reject(call.signal.reason ?? err)); });
    }
    await later(slow(call));
    return json(200, answer);
  };
};

let root;
let app;
let n = 0;
const runsFolder = () => { n += 1; const dir = path.join(root, `runs-${n}`); mkdirSync(dir); return dir; };
const market = () => ({ snapshot: madeUpSnapshot(nyDayOf(Date.now())), sha256: 'b'.repeat(64) });
const real = (runsParent, over = {}) => runExam(app, { mode: 'real', founderSaidGo: true, capUsd: 3, pack: packOf(W1), market: market(), runsParent, name: 'sitting-1', log: () => {}, ...over });
const everyTextIn = (dir) => readdirSync(dir, { recursive: true }).map((p) => path.join(dir, String(p))).filter((f) => statSync(f).isFile()).map((f) => readFileSync(f, 'utf8')).join('\n');

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW, shouldAdvanceTime: true });
  root = mkdtempSync(path.join(os.tmpdir(), 'directions-exam-real-rows-'));
  // a real run starts only with the plain wording's switch held: the state is the one read from the switch's file as the app got it
  app = await loadApp();
}, 120_000);
afterAll(() => { vi.useRealTimers(); rmSync(root, { recursive: true, force: true }); delete process.env.CLAUDE_API_KEY; delete process.env.EXA_API_KEY; });
beforeEach(() => { net.reached.length = 0; net.answer = null; net.open = 0; net.most = 0; });
afterEach(() => { expect(globalThis.fetch).toBe(net.stub); });

describe('three forms side by side, through the SDK\'s client and the search client', () => {
  it('EVERY REQUEST HAS ITS OWN CAP CHECK: answered in the other order than they were sent, none is refused, each goes to its own host, and each is on its own form', async () => {
    let k = 0;
    net.answer = vendorsOf({ slow: () => { k += 1; return 60 - (k % 3) * 25; } });
    const out = await real(runsFolder());
    const [f] = out.facts;
    expect([f.route.kind, f.stop, f.forms.map((x) => [x.symbol, x.state])]).toEqual(['direction', 'the_run_is_over', [['DE', 'complete'], ['CAT', 'complete'], ['AGCO', 'complete']]]);
    // three were on the wire at one moment
    expect(net.most).toBe(3);
    expect(net.reached.map((c) => c.redirect)).toEqual(net.reached.map(() => 'error'));
    expect(net.reached.map((c) => c.key)).toEqual(net.reached.map((c) => (hostOf(c) === MODEL_HOST ? MODEL_KEY : SEARCH_KEY)));
    // one request for each cap check, and one line on the ledger for each
    expect([out.guard.allowed, out.guard.refused, out.halt]).toEqual([net.reached.length, [], null]);
    expect(out.ledger.lines).toHaveLength(net.reached.length);
    expect([out.ledger.calls, out.ledger.searches]).toEqual([net.reached.filter((c) => hostOf(c) === MODEL_HOST).length, net.reached.filter((c) => hostOf(c) === SEARCH_HOST).length]);
    // each form's calls are its own: two fills and two searches a form, one of them the search the vendor refused; and the one call for its plain lines
    for (const x of f.forms) {
      const mine = out.ledger.lines.filter((l) => l.phase === 'form' && l.sessionId === x.sessionId);
      expect(mine.filter((l) => l.kind !== 'wording').map((l) => l.what).sort(), x.symbol).toEqual(['model', 'model', 'search', 'search']);
      expect(mine.filter((l) => l.kind === 'wording').map((l) => [l.what, l.ended]), x.symbol).toEqual([['model', 'answered']]);
      expect([x.wording.call.made, x.wording.test.shown !== null, x.wording.question.shown !== null], x.symbol).toEqual([true, true, true]);
    }
    expect(f.failedTries.map((t) => t.why).sort()).toEqual(['answer_unreadable', 'status_500']);
    expect(out.ledger.reservedMicros).toBe(0);
  }, 60_000);

  it('THE CAP HOLDS ON THE MONEY SET ASIDE: with room for one form\'s call at a time, a second is refused though what was spent alone would have let it through', async () => {
    net.answer = vendorsOf({ slow: () => 5 });
    const whole = await real(runsFolder());
    const firstLook = whole.ledger.lines.filter((l) => l.phase === 'first_look').reduce((s, l) => s + l.micros, 0);
    net.reached.length = 0;
    net.answer = vendorsOf({ slow: () => 5 });
    // after the first look: one search's largest charge fits twice, and not three times
    const capUsd = (firstLook + 150_000) / 1e6;
    const out = await real(runsFolder(), { capUsd });
    expect(out.halt).toBe('cap_usd');
    expect(out.ledger.notSent.length).toBeGreaterThan(0);
    // the first one refused: what was spent and its own largest charge were well inside the cap
    expect(out.ledger.notSent[0]).toMatchObject({ what: 'search', why: 'cap_usd', phase: 'form' });
    expect(firstLook + 60_000).toBeLessThan(Math.round(capUsd * 1e6));
    expect(out.ledger.spentMicros).toBeLessThanOrEqual(Math.round(capUsd * 1e6));
    expect([out.guard.allowed, out.ledger.lines.length]).toEqual([net.reached.length, net.reached.length]);
    // the case is said to be cut short, never "as it ended"
    expect(out.facts.map((f) => f.stop)).toEqual(['cut_short']);
    expect(out.counts).toContain('| Stopped early | cap_usd |');
  }, 60_000);
});

describe('a read that hangs', () => {
  it('is cut by the app\'s own deadline, is known as cut off through the SDK\'s own error, and is sent once more on a fresh store; both are paid for', async () => {
    net.answer = vendorsOf();
    const out = await real(runsFolder(), { pack: packOf(S1) });
    const [f] = out.facts;
    expect([f.firstTry.route.readFailed, f.firstTry.stop, f.route.kind, f.route.said, f.stop]).toEqual(['aborted', 'read_cut_off', 'direction', 'direction', 'after_the_read']);
    expect(net.reached).toHaveLength(2);
    expect(out.ledger.lines.map((l) => [l.kind, l.attempt, l.ended])).toEqual([['read', 1, 'no_answer'], ['read', 2, 'answered']]);
    // the dropped call may be billed: it is charged its largest
    expect(out.ledger.lines[0].micros).toBeGreaterThan(out.ledger.lines[1].micros);
    expect(readFileSync(path.join(out.dir, OWNER_FILE), 'utf8')).toContain('FIRST TRY, NOT COUNTED');
  }, 60_000);
});

describe('once, over every real run of this exam', () => {
  it('a second real run sits only what no earlier one started, counts what they spent, and a third has nothing left', async () => {
    const mine = runsFolder();
    net.answer = vendorsOf();
    const first = await real(mine, { pack: packOf(S3, F4) });
    expect(first.facts.map((f) => f.id)).toEqual(['S3', 'F4']);
    const said = [];
    const second = await real(mine, { pack: packOf(S3, F4, ['S3x', 'read', 1, 'Is the whole market going up?']), name: 'sitting-2', log: (l) => said.push(l) });
    expect(second.facts.map((f) => f.id)).toEqual(['S3x']);
    expect(second.ledger.spentBeforeMicros).toBe(first.ledger.spentMicros);
    expect(second.meta).toMatchObject({ planned: 3, satBefore: 2 });
    expect(said.join('\n')).toContain('3 in the pack, 2 sat by earlier real runs, 1 to sit');
    net.reached.length = 0;
    await expect(real(mine, { pack: packOf(S3, F4), name: 'sitting-3' })).rejects.toThrow('every sitting of the pack was sat by an earlier real run; nothing was sent');
    expect([net.reached, existsSync(path.join(mine, 'sitting-3')), existsSync(path.join(mine, LOCK_FILE))]).toEqual([[], false, false]);
  });
  it('a sitting that was started and never finished is not started again: it is on the ledger before its first request', async () => {
    const mine = runsFolder();
    let onDisk = null;
    net.answer = async (call) => { onDisk ??= JSON.parse(readFileSync(path.join(mine, 'sitting-1', LEDGER_FILE), 'utf8')); return vendorsOf()(call); };
    await real(mine, { pack: packOf(S3) });
    expect([onDisk.mode, onDisk.sat, onDisk.reservedMicros > 0]).toEqual(['real', [{ id: 'S3', run: 1 }], true]);
  });
  it('a sitting the cap cut short after its calls began is sat: a later run does not sit it again', async () => {
    const mine = runsFolder();
    net.answer = vendorsOf();
    const first = await real(mine, { capUsd: 0.08 });
    expect([first.halt, first.facts.map((f) => f.stop), first.guard.allowed > 0]).toEqual(['cap_usd', ['cut_short'], true]);
    expect(JSON.parse(readFileSync(path.join(first.dir, LEDGER_FILE), 'utf8')).sat).toEqual([{ id: 'W1', run: 1 }]);
    net.reached.length = 0;
    await expect(real(mine, { name: 'sitting-2' })).rejects.toThrow('every sitting of the pack was sat by an earlier real run');
    expect(net.reached).toEqual([]);
  }, 60_000);
  it('the cap counts the earlier runs, what a stopped one had set aside too', async () => {
    const mine = runsFolder();
    mkdirSync(path.join(mine, 'stopped'));
    writeFileSync(path.join(mine, 'stopped', LEDGER_FILE), JSON.stringify({ mode: 'real', spentMicros: 2_900_000, reservedMicros: 99_999, sat: [] }));
    net.answer = vendorsOf();
    const out = await real(mine, { pack: packOf(S3) });
    expect([out.halt, net.reached.length, out.ledger.spentBeforeMicros]).toEqual(['cap_usd', 0, 2_999_999]);
    // nothing was sent for it, so it was not sat: a later run may start it
    expect([out.facts, out.meta.notSat, JSON.parse(readFileSync(path.join(out.dir, LEDGER_FILE), 'utf8')).sat]).toEqual([[], [{ id: 'S3', run: 1 }], []]);
  });
  it('an earlier real run whose ledger does not say what it sat, or a folder with no ledger, stops the run before anything is sent', async () => {
    const mine = runsFolder();
    mkdirSync(path.join(mine, 'older'));
    await expect(real(mine)).rejects.toThrow('holds no ledger that can be read (older)');
    writeFileSync(path.join(mine, 'older', LEDGER_FILE), JSON.stringify({ mode: 'real', spentMicros: 0, reservedMicros: 0 }));
    await expect(real(mine)).rejects.toThrow('does not say what it sat');
    expect([net.reached, readdirSync(mine)]).toEqual([[], ['older']]);
  });
  it('ONE REAL RUN AT A TIME: while one is alive a second is refused and sends nothing; when it ends the folder is free', async () => {
    const mine = runsFolder();
    const hold = [];
    const vendors = vendorsOf();
    net.answer = async (call) => { await new Promise((r) => { hold.push(r); }); return vendors(call); };
    const first = real(mine, { pack: packOf(S3) });
    while (hold.length === 0) await later(5);
    const sent = net.reached.length;
    await expect(real(mine, { pack: packOf(F4), name: 'sitting-2' })).rejects.toThrow('directions exam: the run "sitting-1" holds the runs\' folder, so nothing was sent');
    expect([net.reached.length, existsSync(path.join(mine, 'sitting-2')), existsSync(path.join(mine, LOCK_FILE))]).toEqual([sent, false, true]);
    hold.forEach((go) => go());
    net.answer = vendors;
    await first;
    expect(existsSync(path.join(mine, LOCK_FILE))).toBe(false);
  });
});

describe('a real run does not start', () => {
  const refused = async (over, why) => {
    const mine = runsFolder();
    await expect(real(mine, over)).rejects.toThrow(why);
    expect([net.reached, readdirSync(mine)]).toEqual([[], []]);
  };
  it('without the founder\'s go, after 10:00 PM Central, without a snapshot of today, above the cap, outside its runs\' folder, or with the plain wording\'s switch not held', async () => {
    await refused({ founderSaidGo: false }, 'founder\'s own typed "go"');
    await refused({ founderSaidGo: 'yes' }, 'founder\'s own typed "go"');
    await refused({ nowMs: () => Date.parse('2027-01-06T04:30:00Z') }, 'does not start after 10:00 PM Central');
    await refused({ market: { snapshot: madeUpSnapshot('2027-01-04'), sha256: null } }, 'the market snapshot is of another day');
    await refused({ market: null }, 'no market snapshot');
    await refused({ capUsd: 3.01 }, 'never raised above $3');
    await refused({ parent: root }, 'made under this exam\'s one runs\' folder');
    // no such file; a file whose switch has a name it does not know; a switch it knows, not held on (a made-up one, and the app's own name, also at its middle setting)
    const states = [{ fileExists: false }, { fileExists: true, flags: { X: 'on' } }, { fileExists: true, flags: { X: 'off' }, names: { mode: 'X', on: 'on' } }, { fileExists: true, flags: { [NAMES.mode]: 'off' } }, { fileExists: true, flags: { [NAMES.mode]: 'question' } }].map(wordingStateOf);
    expect(states.map((s) => s.state)).toEqual(['not_on_this_build', 'not_recognised', 'not_held', 'not_held', 'not_held']);
    for (const wording of states) {
      await expect(runExam({ ...app, wording }, { mode: 'real', founderSaidGo: true, capUsd: 3, pack: packOf(S3), market: market(), runsParent: runsFolder(), name: 'x', log: () => {} })).rejects.toThrow(`${wording.line}; nothing was sent`);
    }
    expect(net.reached).toEqual([]);
    // and the state these rows' own runs started in was read, not said
    expect(app.wording).toEqual({ state: 'held_on', mayRunForReal: true, line: 'the plain wording: its switch is held on for this process' });
  });
  it('and it stops between two sittings when the New York day changes: the rest are not sat, and are named', async () => {
    net.answer = vendorsOf();
    let asked = 0;
    // the run asks the day as it starts, and before each sitting
    const nowMs = () => { asked += 1; return asked <= 4 ? NOW : NOW + 86_400_000; };
    const out = await real(runsFolder(), { pack: packOf(S3, F4), nowMs });
    expect([out.halt, out.facts.map((f) => f.id), out.meta.notSat]).toEqual(['day_changed', ['S3'], [{ id: 'F4', run: 1 }]]);
    expect(out.counts).toContain('Not sat: F4-r1.');
  });
});

describe('the keys', () => {
  it('go out on the requests and are in no file, no line and no page, also when a vendor sends one back', async () => {
    const lines = [];
    const cut = `${'y'.repeat(190)}${SEARCH_KEY}`; // the search client cuts a vendor's answer at 200 characters, across the key
    const vendors = vendorsOf();
    const kinds = [];
    net.answer = async (call) => {
      kinds.push(hostOf(call));
      if (hostOf(call) === SEARCH_HOST) return new Response(cut, { status: 500 });
      if (kinds.filter((h) => h === MODEL_HOST).length === 2) return json(529, { type: 'error', error: { type: 'overloaded_error', message: `Overloaded for ${MODEL_KEY}` } });
      return vendors(call);
    };
    const out = await real(runsFolder(), { log: (l) => lines.push(l) });
    expect(net.reached.some((c) => c.key === MODEL_KEY) && net.reached.some((c) => c.key === SEARCH_KEY)).toBe(true);
    const everywhere = `${everyTextIn(out.dir)}\n${lines.join('\n')}\n${JSON.stringify(out.facts)}`;
    for (const key of [MODEL_KEY, SEARCH_KEY]) expect([everywhere.includes(key), everywhere.includes(key.slice(0, 10))]).toEqual([false, false]);
    expect(everywhere).toContain('Overloaded for [CLAUDE_API_KEY]'); // the control
  }, 60_000);
  it('the SDK\'s own client makes no try of its own: a read answered 529 is one request for each cap check', async () => {
    net.answer = async () => json(529, { type: 'error', error: { type: 'overloaded_error', message: 'Overloaded' } });
    const out = await real(runsFolder(), { pack: packOf(S3) });
    expect(net.reached.length).toBeGreaterThan(0);
    expect([out.ledger.lines.length, out.guard.allowed, out.ledger.spentMicros]).toEqual([net.reached.length, net.reached.length, 0]);
    expect([out.facts[0].firstTry, out.facts[0].route.readFailed]).toEqual([null, 'model_error_529']);
    expect(seam.halt).toBeNull();
  });
});
