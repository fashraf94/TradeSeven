// api/cron/setup-scan.test.js
//
// Beta task 5.2, session 3 — the nightly job's file, with the switch mocked on: the one guard, the switch, the wiring, its
// schedule, and that no failure's message reaches the answer or the log. The run is run.test.js's; the switch as shipped, on
// the real graph, is the dark test's. The last block runs the real run through the handler, on the in-memory database.

import { readFileSync } from 'node:fs';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { CRON_TEST_SECRET, cronHeaders } from '../_utils/__fixtures__/cronAuth.js';

const state = vi.hoisted(() => ({ on: true, handles: 0, db: null, runs: [], answer: null, throws: null, noHandle: null, real: false, wrap: null }));
vi.mock('../../src/config/setupScanFlags.js', () => ({ get SETUP_SCAN_ENABLED() { return state.on; } }));
vi.mock('../_utils/firebaseAdmin.js', () => ({ getFirebaseAdmin: () => { state.handles += 1; if (state.noHandle) throw state.noHandle; return state.db; } }));
vi.mock('../_utils/setupScan/run.js', async (importOriginal) => {
  const real = await importOriginal();
  return { ...real, runSetupScan: async (p) => { state.runs.push(p); if (state.real) return real.runSetupScan({ ...p, store: (state.wrap ?? ((s) => s))({ ...p.store, stocks: state.stocks }) }); if (state.throws) throw state.throws; return state.answer; } };
});

const { default: handler, config } = await import('./setup-scan.js');
const { storeOf } = await import('../_utils/setupScan/store.js');
const { makeScanDb } = await import('../_utils/setupScan/__fixtures__/scanDb.js');
const { worldTo } = await import('../_utils/setupScan/__fixtures__/scanRun.js');
const { morningAfter, NIGHTS, S, STOCKS } = await import('../_utils/setupScan/__fixtures__/scanWorld.js');

const SECRET = 'a planted secret 7731';
const VERCEL = JSON.parse(readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8'));
const printed = { log: [], error: [], warn: [], info: [] };
async function call(headers = cronHeaders()) {
  const r = { statusCode: null, body: null };
  r.status = (c) => { r.statusCode = c; return r; };
  r.json = (b) => { r.body = b; return r; };
  await handler({ method: 'GET', headers }, r);
  return r;
}
beforeEach(() => {
  Object.assign(state, { on: true, handles: 0, db: makeScanDb(), runs: [], answer: { ok: true, target: S, families: [], tookMs: 1 }, throws: null, noHandle: null, real: false, wrap: null, stocks: STOCKS });
  vi.stubEnv('CRON_SECRET', CRON_TEST_SECRET);
  for (const m of Object.keys(printed)) { printed[m].length = 0; vi.spyOn(console, m).mockImplementation((...a) => { printed[m].push(a); }); }
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('auth and the switch', () => {
  it.each([['no header', {}], ['the vercel-cron header alone', { 'x-vercel-cron': '1' }], ['a wrong secret', { authorization: 'Bearer wrong' }]])('%s: 401, no handle, no run', async (_, headers) => {
    const r = await call(headers);
    expect([r.statusCode, r.body, state.handles, state.runs]).toEqual([401, { error: 'Unauthorized' }, 0, []]);
  });
  it('the switch off: exactly { skipped: true }, no handle, no run, no line', async () => {
    state.on = false;
    const r = await call();
    expect([r.statusCode, r.body, state.handles, state.runs, Object.values(printed).flat()]).toEqual([200, { skipped: true }, 0, [], []]);
  });
});

describe('the wiring', () => {
  it('hands the run the store on the one handle, the clock and its own start, and nothing else', async () => {
    vi.useFakeTimers({ now: Date.parse('2026-12-22T11:35:00.000Z') });
    expect((await call()).statusCode).toBe(200);
    expect([state.handles, state.runs.length]).toEqual([1, 1]);
    const p = state.runs[0];
    expect(Object.keys(p).sort()).toEqual(['clockMs', 'handlerStartMs', 'now', 'report', 'store']); // the families and the budget are the run's own
    expect([p.handlerStartMs, p.clockMs(), p.now().toISOString()]).toEqual([Date.parse('2026-12-22T11:35:00.000Z'), Date.parse('2026-12-22T11:35:00.000Z'), '2026-12-22T11:35:00.000Z']);
    expect(Object.keys(p.store).sort()).toEqual(Object.keys(storeOf(state.db)).sort());
    expect(p.store.stocks).toHaveLength(2469);
  });
  it('35 11,12 on Tuesday to Saturday: after the nightly prices of the same mornings and before the wake job, and up to 300 seconds', () => {
    const at = (path) => VERCEL.crons.filter((c) => c.path === path).map((c) => c.schedule);
    expect([at('/api/cron/daily-bars'), at('/api/cron/setup-scan'), at('/api/cron/plan-wake')]).toEqual([['15 10,11 * * 2-6'], ['35 11,12 * * 2-6'], ['45 11,12 * * 2-6']]);
    expect(config).toEqual({ maxDuration: 300 });
  });
});

describe('the answer and the log', () => {
  it('one line a run, with the answer as it is; a run that is not ok answers 500 and logs it as an error', async () => {
    expect(await call()).toMatchObject({ statusCode: 200, body: state.answer });
    expect(printed).toEqual({ log: [['[setupScan] run', JSON.stringify(state.answer)]], error: [], warn: [], info: [] });
    state.answer = { ok: false, target: null, families: [{ family: 'tf1', status: 'calendar_missing' }], tookMs: 1 };
    expect(await call()).toMatchObject({ statusCode: 500, body: state.answer });
    expect(printed.error).toEqual([['[setupScan] run', JSON.stringify(state.answer)]]);
  });
  it('what the run reports is an error line of its own', async () => {
    await call();
    state.runs[0].report('stuck', { family: 'tf1', night: S, mornings: 3 });
    expect(printed.error).toEqual([['[setupScan] stuck', `{"family":"tf1","night":"${S}","mornings":3}`]]);
  });
  it.each([
    ['a thrown run', 'throws', new TypeError(SECRET), { name: 'TypeError', code: null }],
    ['a database error, by its number', 'throws', Object.assign(new Error(`9 FAILED_PRECONDITION: ${SECRET}`), { code: 9 }), { name: 'Error', code: 9 }],
    ['a code that is text', 'throws', Object.assign(new Error(SECRET), { code: SECRET }), { name: 'Error', code: null }],
    ['no database', 'noHandle', new RangeError(SECRET), { name: 'RangeError', code: null }],
  ])('%s: 500 by name and numeric code, the message nowhere', async (_, how, err, failure) => {
    state[how] = err;
    const r = await call();
    expect([r.statusCode, r.body]).toEqual([500, { error: 'setup_scan_failed', ...failure }]);
    expect(printed.error).toEqual([['[setupScan] run failed', JSON.stringify(failure)]]);
    expect(JSON.stringify([r.body, printed])).not.toContain(SECRET);
  });
});

describe('the real run through the handler', () => {
  it('finishes the night, asks for nothing over the network, and logs dates and counts only', async () => {
    const f = vi.fn();
    vi.stubGlobal('fetch', f);
    vi.useFakeTimers({ now: morningAfter(S), toFake: ['Date'] });
    Object.assign(state, { real: true, db: worldTo(S) });
    const r = await call();
    const done = (family) => ({ family, status: 'up_to_date', finished: [S], next: null });
    expect([r.statusCode, r.body]).toEqual([200, { ok: true, target: S, families: [done('tf1'), done('dv1'), done('ct1')], tookMs: 0 }]);
    expect(Object.keys(state.db.all('setupScanRows')).sort()).toEqual(STOCKS.flatMap((s) => [`${S}_${s}_ct1`, `${S}_${s}_dv1`, `${S}_${s}_tf1`]).sort());
    expect(f).not.toHaveBeenCalled();
    expect(Object.values(printed).flat()).toEqual([['[setupScan] run', JSON.stringify(r.body)]]);
  }, 30_000);
  it('a write that fails mid-night: 500, the night, the step, the name and the number, and never the message', async () => {
    vi.useFakeTimers({ now: morningAfter(NIGHTS[0]), toFake: ['Date'] });
    Object.assign(state, { real: true, db: worldTo(S) });
    state.db.hooks.beforeWrite = () => { throw Object.assign(new Error(SECRET), { code: 14 }); };
    const r = await call();
    const failed = (family) => ({ family, status: 'failed', night: S, step: 'write', name: 'Error', code: 14 });
    expect([r.statusCode, r.body.families]).toEqual([500, [failed('tf1'), failed('dv1'), failed('ct1')]]);
    expect(printed.error.map((l) => l[0])).toEqual(['[setupScan] night failed', '[setupScan] night failed', '[setupScan] night failed', '[setupScan] run']);
    expect(JSON.stringify([r.body, printed])).not.toContain(SECRET);
  }, 30_000);
  it.each(['tf1', 'dv1', 'ct1'])('the series of %s cannot be read (session 5): 500, that family named with the step, the name and the number, never the message; the other two finish the night', async (broken) => {
    vi.useFakeTimers({ now: morningAfter(S), toFake: ['Date'] });
    const failing = (store) => ({ ...store, readState: async (family) => { if (family === broken) throw Object.assign(new Error(SECRET), { code: 14 }); return store.readState(family); } });
    Object.assign(state, { real: true, db: worldTo(S), wrap: failing });
    const r = await call();
    const done = (family) => ({ family, status: 'up_to_date', finished: [S], next: null });
    const said = (family) => (family === broken ? { family, status: 'failed', night: null, step: 'read state', name: 'Error', code: 14 } : done(family));
    expect([r.statusCode, r.body]).toEqual([500, { ok: false, target: S, families: ['tf1', 'dv1', 'ct1'].map(said), tookMs: 0 }]);
    expect(printed.error).toEqual([['[setupScan] night failed', JSON.stringify({ family: broken, night: null, step: 'read state', name: 'Error', code: 14 })], ['[setupScan] run', JSON.stringify(r.body)]]);
    expect([...new Set(Object.keys(state.db.all('setupScanRows')).map((id) => id.slice(id.lastIndexOf('_') + 1)))].sort()).toEqual(['ct1', 'dv1', 'tf1'].filter((f) => f !== broken));
    expect(JSON.stringify([r.body, printed])).not.toContain(SECRET);
  }, 30_000);
});
