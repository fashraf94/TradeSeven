// api/earnings/openPaidRoutes.earnings.test.js
//
// Open paid routes fix, rows B and D (founder-approved 17 Dec 2026).
//   B — verify-stock ran one paid Sonnet call with web search per quarter for anyone, and the caller
//       chose how many quarters. It now answers only the admin secret, and quarters are clamped.
//   D — verify-calendar, verify-batch, sync-queue and resolve-tournament let in anyone who added
//       ?testMode=true or sent x-vercel-cron: 1, and checked no one when CRON_SECRET was unset.
//       queue-verification's POST fed the paid queue with no check. All five now answer only the
//       admin secret (requireAdminSecret: header or Bearer; 500 when none is configured), and
//       verify-batch's ?limit is clamped.
// No row can spend: the Anthropic client is a fake, Firestore is a fake, and every outside fetch is
// routed to a canned answer or throws.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('../_utils/security.js', () => ({ applySecurityMiddleware: () => false }));

const claudeCreate = vi.fn(async () => ({
  content: [{ type: 'text', text: '{"beat_or_miss": "beat", "reported_eps": 1.1, "consensus_estimate": 1.0, "confidence": "high", "source": "test"}' }],
}));
vi.mock('@anthropic-ai/sdk', () => ({
  default: class FakeAnthropic { constructor() { this.messages = { create: (...a) => claudeCreate(...a) }; } },
}));

// A fake Firestore that answers every query with nothing and records what was asked.
const db = { collections: [], limits: [], writes: [] };
function emptySnapshot() { return { empty: true, size: 0, docs: [], forEach() {} }; }
function makeQuery(name) {
  const q = {
    where() { return q; },
    orderBy() { return q; },
    limit(n) { db.limits.push({ name, n }); return q; },
    get: async () => emptySnapshot(),
    count() { return { get: async () => ({ data: () => ({ count: 0 }) }) }; },
    doc: (id) => ({
      id,
      get: async () => ({ exists: false, data: () => undefined }),
      set: async (data) => { db.writes.push({ name, id, data }); },
      update: async (data) => { db.writes.push({ name, id, data }); },
    }),
  };
  return q;
}
const fakeFirestore = { collection: (name) => { db.collections.push(name); return makeQuery(name); }, batch: () => ({ set() {}, update() {}, commit: async () => {} }) };
vi.mock('firebase-admin/app', () => ({ getApps: () => [{}], initializeApp: () => {}, cert: () => ({}) }));
vi.mock('firebase-admin/firestore', () => ({
  getFirestore: () => fakeFirestore,
  FieldValue: { serverTimestamp: () => 'SERVER_TS', increment: (n) => n, arrayUnion: (...a) => a },
}));

const verifyStock = await import('./verify-stock.js');
const verifyCalendar = (await import('./verify-calendar.js')).default;
const verifyBatch = await import('./verify-batch.js');
const syncQueue = (await import('./sync-queue.js')).default;
const resolveTournament = (await import('./resolve-tournament.js')).default;
const queueVerification = (await import('./queue-verification.js')).default;

const SECRET = 'admin-secret-for-tests';

// Outside fetches: the two public reads the jobs make, and verify-stock when the calendar calls it.
let fetchSpy;
function routeFetch(url, init) {
  const u = String(url);
  if (u.includes('/api/stocks/earnings-history')) {
    const reactions = Array.from({ length: 20 }, (_, i) => ({ reportDate: `2024-0${(i % 9) + 1}-15`, epsActual: 1.1, epsEstimate: 1.0, surprisePercent: 10, didBeat: true, fiscalQuarter: (i % 4) + 1, fiscalYear: 2020 + i }));
    return { json: async () => ({ success: true, data: { reactions } }) };
  }
  if (u.includes('/api/stocks/earnings-calendar')) {
    return { json: async () => ({ success: true, events: [{ symbol: 'UAL' }, { symbol: 'DAL' }] }) };
  }
  if (u.includes('/api/earnings/verify-stock')) {
    return { json: async () => ({ success: true, source: 'cache', data: { mismatches: 0 }, _auth: init?.headers?.Authorization }) };
  }
  throw new Error(`no outside call in tests: ${u}`);
}

function invoke(handler, { method = 'GET', headers = {}, query = {}, body = {} } = {}) {
  const req = { method, headers: { host: 'localhost:3000', ...headers }, query, body };
  const captured = { done: false };
  const res = {
    status(code) { captured.code = code; return this; },
    json(payload) { captured.body = payload; return this; },
    end() { return this; },
    setHeader() { return this; },
  };
  captured.promise = Promise.resolve(handler(req, res)).then(() => { captured.done = true; });
  return captured;
}
// The jobs sleep 2 s between paid calls; drive the fake clock until the handler answers.
async function settle(captured) {
  for (let i = 0; i < 200 && !captured.done; i += 1) await vi.advanceTimersByTimeAsync(2_500);
  await captured.promise;
  return captured;
}
const run = (handler, req) => settle(invoke(handler, req));
const bearer = { authorization: `Bearer ${SECRET}` };

beforeEach(() => {
  vi.useFakeTimers();
  db.collections = []; db.limits = []; db.writes = [];
  claudeCreate.mockClear();
  fetchSpy = vi.fn(async (url, init) => routeFetch(url, init));
  vi.stubGlobal('fetch', fetchSpy);
  vi.stubEnv('ADMIN_SECRET', '');
  vi.stubEnv('CRON_SECRET', SECRET);
  vi.stubEnv('CLAUDE_API_KEY', 'not-a-real-key');
  // Never a real key or service account in a failure message, whatever the shell holds.
  vi.stubEnv('EODHD_API_KEY', 'not-a-real-key');
  for (const name of ['FIREBASE_PROJECT_ID', 'FIREBASE_CLIENT_EMAIL', 'FIREBASE_PRIVATE_KEY']) vi.stubEnv(name, '');
  for (const m of ['log', 'warn', 'error']) vi.spyOn(console, m).mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('B — verify-stock answers only the admin secret', () => {
  it('no secret → 401; ?testMode=true and x-vercel-cron do not admit; no fetch, no paid call', async () => {
    for (const req of [
      { query: { symbol: 'UAL', quarters: '12' } },
      { query: { symbol: 'UAL', testMode: 'true' } },
      { headers: { 'x-vercel-cron': '1' }, query: { symbol: 'UAL' } },
      { headers: { authorization: 'Bearer undefined' }, query: { symbol: 'UAL' } },
      { headers: { authorization: 'Bearer wrong-secret' }, query: { symbol: 'UAL' } },
    ]) {
      const r = await run(verifyStock.default, req);
      expect(r.code).toBe(401);
    }
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(claudeCreate).not.toHaveBeenCalled();
  });

  it('no secret configured at all → 500, fail closed (even "Bearer undefined" is refused)', async () => {
    vi.stubEnv('CRON_SECRET', '');
    const r = await run(verifyStock.default, { headers: { authorization: 'Bearer undefined' }, query: { symbol: 'UAL' } });
    expect(r.code).toBe(500);
    expect(claudeCreate).not.toHaveBeenCalled();
  });

  it('the secret holder still verifies: ?quarters=3 makes exactly 3 paid calls', async () => {
    const r = await run(verifyStock.default, { headers: bearer, query: { symbol: 'UAL', quarters: '3' } });
    expect(r.code).toBe(200);
    expect(r.body.source).toBe('fresh');
    expect(claudeCreate).toHaveBeenCalledTimes(3);
  });

  it('?quarters=0 or a negative makes no paid call, no history fetch and no cache write, even with forceRefresh', async () => {
    for (const quarters of ['0', '-5']) {
      for (const forceRefresh of ['false', 'true']) {
        const r = await run(verifyStock.default, { headers: bearer, query: { symbol: 'UAL', quarters, forceRefresh } });
        expect(r.code, `${quarters} ${forceRefresh}`).toBe(200);
        expect(r.body).toEqual({ success: true, source: 'none', data: null });
      }
    }
    expect(claudeCreate).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(db.writes).toEqual([]);
  });

  it('?quarters is clamped: 999 makes at most 12 paid calls; nonsense reads as 12', async () => {
    const r = await run(verifyStock.default, { headers: bearer, query: { symbol: 'UAL', quarters: '999' } });
    expect(r.code).toBe(200);
    expect(claudeCreate).toHaveBeenCalledTimes(verifyStock.MAX_VERIFY_QUARTERS);
    expect(verifyStock.MAX_VERIFY_QUARTERS).toBe(12);
    for (const [raw, want] of [['999', 12], ['12', 12], ['13', 12], ['1', 1], ['0', 0], ['-5', 0], ['abc', 12], [undefined, 12], [['1', '999'], 12], ['7.9', 7], [Infinity, 12]]) {
      expect(verifyStock.clampQuarters(raw), String(raw)).toBe(want);
    }
  });
});

describe('D — the earnings jobs answer only the admin secret', () => {
  const JOBS = [
    ['verify-calendar', () => verifyCalendar, 'GET'],
    ['verify-batch', () => verifyBatch.default, 'GET'],
    ['sync-queue', () => syncQueue, 'GET'],
    ['resolve-tournament', () => resolveTournament, 'GET'],
    ['resolve-tournament (POST)', () => resolveTournament, 'POST'],
    ['queue-verification (POST)', () => queueVerification, 'POST'],
  ];

  it.each(JOBS)('%s: ?testMode=true, x-vercel-cron, "Bearer undefined" and a wrong secret are all refused (401), with no work done', async (_name, h, method) => {
    for (const req of [
      { method, query: { testMode: 'true' } },
      { method, headers: { 'x-vercel-cron': '1' } },
      { method, headers: { authorization: 'Bearer undefined' } },
      { method, headers: { authorization: 'Bearer wrong-secret' }, query: { testMode: 'true', force: 'true' }, body: { symbol: 'UAL' } },
    ]) {
      const r = await run(h(), req);
      expect(r.code).toBe(401);
    }
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(claudeCreate).not.toHaveBeenCalled();
    expect(db.collections).toEqual([]);
  });

  it.each(JOBS)('%s: with no secret configured the route fails closed (500), where it used to check no one', async (_name, h, method) => {
    vi.stubEnv('CRON_SECRET', '');
    const r = await run(h(), { method, query: { testMode: 'true' }, body: { symbol: 'UAL' } });
    expect(r.code).toBe(500);
    expect(r.body).toEqual({ error: 'Server not configured for admin operations' });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(db.collections).toEqual([]);
  });

  it.each(JOBS)('%s: the secret holder is let past the gate', async (_name, h, method) => {
    const r = await run(h(), { method, headers: bearer, query: { days: '7' }, body: { symbol: 'UAL' } });
    const refusedAtTheGate = r.code === 401 || (r.code === 500 && r.body?.error === 'Server not configured for admin operations');
    expect(refusedAtTheGate).toBe(false);
    // Past the gate, each job reaches its store or its calendar read.
    expect(db.collections.length + fetchSpy.mock.calls.length).toBeGreaterThan(0);
  });

  it('the ADMIN_SECRET, when set, is the one key (the CRON_SECRET no longer opens these routes)', async () => {
    vi.stubEnv('ADMIN_SECRET', 'the-admin-key');
    expect((await run(syncQueue, { headers: bearer })).code).toBe(401);
    expect(db.collections).toEqual([]);
    const r = await run(syncQueue, { headers: { 'x-admin-secret': 'the-admin-key' } });
    expect(r.code).not.toBe(401);
    expect(fetchSpy.mock.calls.some(([u]) => String(u).includes('/api/stocks/earnings-calendar'))).toBe(true);
  });

  it('queue-verification: the status read (GET) stays public', async () => {
    const r = await run(queueVerification, { method: 'GET', query: { symbol: 'UAL' } });
    expect(r.code).not.toBe(401);
    expect(db.collections).toContain('verificationQueue');
  });
});

describe('D — verify-calendar, the one caller of verify-stock, still works and passes the secret on', () => {
  it('with the secret it reads the calendar, then calls verify-stock with Authorization: Bearer <secret> per stock', async () => {
    const r = await run(verifyCalendar, { headers: bearer, query: { days: '7' } });
    expect(r.code).toBe(200);
    expect(r.body.summary.stocksVerifiedThisRun).toBe(2);
    const stockCalls = fetchSpy.mock.calls.filter(([u]) => String(u).includes('/api/earnings/verify-stock'));
    expect(stockCalls.map(([u]) => String(u))).toEqual([
      'http://localhost:3000/api/earnings/verify-stock?symbol=UAL&quarters=12',
      'http://localhost:3000/api/earnings/verify-stock?symbol=DAL&quarters=12',
    ]);
    for (const [, init] of stockCalls) expect(init.headers.Authorization).toBe(`Bearer ${SECRET}`);
  });

  it('the secret it passes is the one verify-stock checks: the call verify-calendar makes is admitted', async () => {
    vi.stubEnv('ADMIN_SECRET', 'the-admin-key');
    await run(verifyCalendar, { headers: { 'x-admin-secret': 'the-admin-key' }, query: { days: '7' } });
    const [url, init] = fetchSpy.mock.calls.find(([u]) => String(u).includes('/api/earnings/verify-stock'));
    const q = Object.fromEntries(new URL(url).searchParams);
    const r = await run(verifyStock.default, { headers: { authorization: init.headers.Authorization }, query: q });
    expect(r.code).toBe(200);
  });

  it('without the secret it refuses before any outbound fetch (so a forged x-forwarded-host never receives the secret)', async () => {
    const r = await run(verifyCalendar, { headers: { 'x-forwarded-host': 'attacker.example', 'x-vercel-cron': '1' }, query: { testMode: 'true' } });
    expect(r.code).toBe(401);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe('D — verify-batch\'s ?limit is clamped by the server', () => {
  // A zero or negative limit reads as 5, not 0: Firestore drops a limit of 0 (it sends no limit at all,
  // @google-cloud/firestore build/src/reference/query.js:979), so 0 would read the whole queue.
  it('?limit=1000 reads at most 5 queued stocks; nonsense, zero and negatives read as 5; a smaller number is kept', async () => {
    expect(verifyBatch.MAX_STOCKS_PER_BATCH).toBe(5);
    await run(verifyBatch.default, { headers: bearer, query: { limit: '1000' } });
    const queueLimits = db.limits.filter((l) => l.name === 'verificationQueue').map((l) => l.n);
    expect(queueLimits.length).toBeGreaterThan(0);
    for (const n of queueLimits) expect(n).toBeLessThanOrEqual(5);
    for (const [raw, want] of [['1000', 5], ['5', 5], ['2', 2], ['0', 5], ['-1', 5], ['abc', 5], [undefined, 5], [['1', '1000'], 5]]) {
      expect(verifyBatch.clampBatchLimit(raw), String(raw)).toBe(want);
    }
  });
});
