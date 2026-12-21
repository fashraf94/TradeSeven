// api/cron/openPaidRoutes.everyMethod.test.js
//
// Open paid routes fix, row E (founder-approved 17 Dec 2026). Seven jobs checked their caller only when
// the request was a GET; a POST skipped the check and ran the whole job (compute-briefs: about 61 paid
// Perplexity calls). The same check now runs on every method. What the check accepts changed in row F (the
// scheduler guard, Dec 2026): only `Authorization: Bearer <CRON_SECRET>` with the secret set and not blank; the
// x-vercel-cron header admits nothing (the last row below).
// Each row stops at the first store read: Firestore's getFirestore is a fake that records the call and
// throws, so a job let past the check does no work and spends nothing, and a refused one never reaches
// it. Every outside fetch throws.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const reached = { firestore: 0 };
vi.mock('firebase-admin/app', () => ({ getApps: () => [{}], initializeApp: () => {}, cert: () => ({}) }));
vi.mock('firebase-admin/firestore', () => ({
  getFirestore: () => { reached.firestore += 1; throw new Error('PAST_THE_GATE'); },
  FieldValue: { serverTimestamp: () => 'SERVER_TS', increment: (n) => n, arrayUnion: (...a) => a, delete: () => 'DEL' },
  Timestamp: { now: () => ({ toMillis: () => 0 }), fromDate: (d) => ({ toDate: () => d, toMillis: () => d.getTime() }), fromMillis: (ms) => ({ toMillis: () => ms }) },
}));

const SECRET = 'cron-secret-for-tests';
const JOBS = [
  ['cron/compute-briefs', () => import('./compute-briefs.js')],
  ['cron/compute-estimates', () => import('./compute-estimates.js')],
  ['cron/compute-rankings', () => import('./compute-rankings.js')],
  ['cron/snake-draft-autopick', () => import('./snake-draft-autopick.js')],
  ['lobbies/cleanup-expired', () => import('../lobbies/cleanup-expired.js')],
  ['options/resolve-tournament', () => import('../options/resolve-tournament.js')],
  ['options/transition-status', () => import('../options/transition-status.js')],
];

let fetchSpy;
beforeEach(() => {
  reached.firestore = 0;
  fetchSpy = vi.fn(async (url) => { throw new Error(`no outside call in tests: ${url}`); });
  vi.stubGlobal('fetch', fetchSpy);
  vi.stubEnv('CRON_SECRET', SECRET);
  vi.stubEnv('EODHD_API_KEY', 'not-a-real-key');
  vi.stubEnv('PERPLEXITY_API_KEY', 'not-a-real-key');
  for (const name of ['FIREBASE_PROJECT_ID', 'FIREBASE_CLIENT_EMAIL', 'FIREBASE_PRIVATE_KEY']) vi.stubEnv(name, '');
  for (const m of ['log', 'warn', 'error', 'info']) vi.spyOn(console, m).mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function call(load, { method, headers = {} }) {
  const handler = (await load()).default;
  const req = { method, headers, query: {}, body: {} };
  const captured = {};
  const res = {
    status(code) { captured.code = code; return this; },
    json(payload) { captured.body = payload; return this; },
    end() { return this; },
    setHeader() { return this; },
  };
  try {
    await handler(req, res);
  } catch (err) {
    captured.thrown = err.message;
  }
  return captured;
}
const workStarted = () => reached.firestore > 0 || fetchSpy.mock.calls.length > 0;

describe('E — the job check runs on every method', () => {
  it.each(JOBS)('%s: a POST with no secret is refused (401) before any work', async (_name, load) => {
    const r = await call(load, { method: 'POST' });
    expect(r.code).toBe(401);
    expect(workStarted()).toBe(false);
  });

  // With CRON_SECRET set, as here. With it unset or empty: the last row below.
  it.each(JOBS)('%s: a POST with a wrong secret, or "Bearer undefined" (CRON_SECRET set), is refused (401)', async (_name, load) => {
    for (const authorization of ['Bearer wrong-secret', 'Bearer undefined']) {
      const r = await call(load, { method: 'POST', headers: { authorization } });
      expect(r.code).toBe(401);
    }
    expect(workStarted()).toBe(false);
  });

  it.each(JOBS)('%s: a GET with no secret is refused (401), as before', async (_name, load) => {
    const r = await call(load, { method: 'GET' });
    expect(r.code).toBe(401);
    expect(workStarted()).toBe(false);
  });

  it.each(JOBS)('%s: the scheduler\'s GET with the secret still runs the job', async (_name, load) => {
    const r = await call(load, { method: 'GET', headers: { authorization: `Bearer ${SECRET}` } });
    expect(r.code).not.toBe(401);
    expect(workStarted()).toBe(true);
  });

  it.each(JOBS)('%s: a POST with the secret still runs the job (manual runs keep working)', async (_name, load) => {
    const r = await call(load, { method: 'POST', headers: { authorization: `Bearer ${SECRET}` } });
    expect(r.code).not.toBe(401);
    expect(workStarted()).toBe(true);
  });

  // Row F (the scheduler guard): with CRON_SECRET unset, "Bearer undefined" used to match on all seven, and with it
  // empty, "Bearer " did; the x-vercel-cron header alone used to admit five of them (not options/*). All refused now,
  // on both methods.
  it.each(JOBS)('%s: the header alone, "Bearer undefined" with no secret and "Bearer " with an empty one are refused (row F)', async (_name, load) => {
    for (const method of ['GET', 'POST']) {
      expect((await call(load, { method, headers: { 'x-vercel-cron': '1' } })).code, `${method} header`).toBe(401);
      vi.stubEnv('CRON_SECRET', undefined);
      expect((await call(load, { method, headers: { authorization: 'Bearer undefined' } })).code, `${method} unset`).toBe(401);
      expect((await call(load, { method, headers: { authorization: 'Bearer undefined', 'x-vercel-cron': '1' } })).code, `${method} unset + header`).toBe(401);
      vi.stubEnv('CRON_SECRET', '');
      expect((await call(load, { method, headers: { authorization: 'Bearer ' } })).code, `${method} empty`).toBe(401);
      vi.stubEnv('CRON_SECRET', SECRET);
    }
    expect(workStarted()).toBe(false);
  });
});
