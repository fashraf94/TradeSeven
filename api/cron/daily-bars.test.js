// api/cron/daily-bars.test.js
//
// Beta task 5.1 — the nightly prices' cron (build prompt rule 4 and rule 10): auth (the bearer secret only; the cron
// header alone and an unset secret are refused); the switch off answering exactly { skipped: true } before the key is
// read, the Firestore handle taken or the run called; the switch on handing the run the key and its start; a thrown
// run a 500 that never carries the key. daily-bars.dark.test.js runs the switch-off row on the real, unmocked graph.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { CRON_TEST_SECRET, cronHeaders } from '../_utils/__fixtures__/cronAuth.js';

const state = vi.hoisted(() => ({ on: false, adminCalls: 0, runs: [], runResult: { status: 'ran' }, runThrows: null }));
vi.mock('../../src/config/dailyBarsFlags.js', () => ({ get DAILY_BARS_ENABLED() { return state.on; } }));
vi.mock('../_utils/firebaseAdmin.js', () => ({ getFirebaseAdmin: () => { state.adminCalls += 1; return { db: true }; } }));
vi.mock('../_utils/dailyBars/run.js', () => ({
  runDailyBars: async (p) => { state.runs.push(p); if (state.runThrows) throw state.runThrows; return state.runResult; },
}));

const { default: handler, config } = await import('./daily-bars.js');

const KEY = 'sk-planted-vendor-key-9012';
function res() {
  const r = { statusCode: null, body: null };
  r.status = (c) => { r.statusCode = c; return r; };
  r.json = (b) => { r.body = b; return r; };
  return r;
}
const call = async (headers = cronHeaders()) => { const r = res(); await handler({ method: 'GET', headers }, r); return r; };

beforeEach(() => {
  Object.assign(state, { on: false, adminCalls: 0, runs: [], runResult: { status: 'ran' }, runThrows: null });
  vi.stubEnv('CRON_SECRET', CRON_TEST_SECRET);
  vi.stubEnv('EODHD_API_KEY', KEY);
});
afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); });

describe('the handler', () => {
  it('declares maxDuration 300', () => {
    expect(config).toEqual({ maxDuration: 300 });
  });
});

describe('auth', () => {
  it('no header and no secret → 401, nothing else', async () => {
    state.on = true;
    const r = await call({});
    expect([r.statusCode, r.body]).toEqual([401, { error: 'Unauthorized' }]);
    expect([state.adminCalls, state.runs.length]).toEqual([0, 0]);
  });
  it('only the bearer secret is admitted; the vercel-cron header alone is refused (the scheduler guard, row F)', async () => {
    expect((await call({ 'x-vercel-cron': '1' })).statusCode).toBe(401);
    expect((await call(cronHeaders())).statusCode).toBe(200);
    expect((await call({ authorization: 'Bearer wrong' })).statusCode).toBe(401);
  });
  it('an unset or empty CRON_SECRET never matches "Bearer undefined" or "Bearer "', async () => {
    vi.stubEnv('CRON_SECRET', '');
    expect((await call({ authorization: 'Bearer ' })).statusCode).toBe(401);
    delete process.env.CRON_SECRET;
    expect((await call({ authorization: 'Bearer undefined' })).statusCode).toBe(401);
  });
});

describe('the switch off: exactly { skipped: true }, before anything', () => {
  it('no key read, no Firestore handle, no run', async () => {
    const envRead = vi.fn();
    const realEnv = process.env;
    process.env = new Proxy(realEnv, { get: (t, k) => { if (k === 'EODHD_API_KEY') envRead(); return t[k]; } });
    try {
      const r = await call();
      expect(r.statusCode).toBe(200);
      expect(JSON.stringify(r.body)).toBe('{"skipped":true}');
    } finally {
      process.env = realEnv;
    }
    expect([state.adminCalls, state.runs.length, envRead.mock.calls.length]).toEqual([0, 0, 0]);
  });
});

describe('the switch on', () => {
  it('hands the run the handle, the key and its start, and answers the run\'s summary', async () => {
    state.on = true;
    state.runResult = { status: 'ran', target: '2026-12-15', downloads: 1, nights: [] };
    const before = Date.now();
    const r = await call();
    expect([r.statusCode, r.body]).toEqual([200, state.runResult]);
    expect(state.adminCalls).toBe(1);
    expect(state.runs).toHaveLength(1);
    expect(state.runs[0].db).toEqual({ db: true });
    expect(state.runs[0].apiKey).toBe(KEY);
    expect(state.runs[0].handlerStartMs).toBeGreaterThanOrEqual(before);
    expect(state.runs[0].now()).toBeInstanceOf(Date);
  });
  it('no key → 500 no_vendor_key, before the handle or the run', async () => {
    state.on = true;
    vi.stubEnv('EODHD_API_KEY', '');
    const r = await call();
    expect([r.statusCode, r.body]).toEqual([500, { error: 'no_vendor_key' }]);
    expect([state.adminCalls, state.runs.length]).toEqual([0, 0]);
  });
  it('a thrown run → 500 with the error\'s name only: the key never reaches the answer or the log', async () => {
    state.on = true;
    state.runThrows = Object.assign(new TypeError(`bad https://eodhd.com/api/x?api_token=${KEY}`), { reason: KEY });
    const logged = [];
    vi.spyOn(console, 'error').mockImplementation((...a) => { logged.push(a.join(' ')); });
    vi.spyOn(console, 'log').mockImplementation((...a) => { logged.push(a.join(' ')); });
    const r = await call();
    expect([r.statusCode, r.body]).toEqual([500, { error: 'daily_bars_failed', name: 'TypeError' }]);
    expect(JSON.stringify(r.body)).not.toContain(KEY);
    expect(logged.join('\n')).not.toContain(KEY);
    expect(logged).toHaveLength(1);
  });
});
