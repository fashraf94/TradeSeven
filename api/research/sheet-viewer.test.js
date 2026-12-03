// api/research/sheet-viewer.test.js
//
// GET /api/research/sheet-viewer (OB-3) — the research modal's viewer-level
// verdict, for the caller's own uid only:
//   · signed out → 401 before any answer;
//   · off the list → { allowlisted: false }; on the list → { allowlisted: true };
//   · the list read at call time (a change of the variable is seen at once);
//   · the per-user window full → 429; the middleware's own limit answers first;
//   · a wrong verb → 405;
//   · every answer from the cache rung on is `private, no-store`;
//   · the answer is ONE boolean key;
//   · it reads and writes nothing: the database double throws on ANY access, and
//     the source imports only the middleware, auth and the allowlist reader.

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const state = vi.hoisted(() => ({ uid: 'player-on-list', ipLimited: false }));

vi.mock('../_utils/security.js', () => ({
  applySecurityMiddleware: (_req, res) => {
    if (!state.ipLimited) return false;
    res.status(429).json({ error: 'Too many requests' });
    return true;
  },
}));
vi.mock('../_utils/authMiddleware.js', () => ({
  requireAuth: async (_req, res) => {
    if (!state.uid) { res.status(401).json({ error: 'Authentication required' }); return null; }
    return { uid: state.uid, firebase: { sign_in_provider: 'password' } };
  },
}));
const touched = { count: 0 };
vi.mock('../_utils/firebaseAdmin.js', () => ({
  getFirebaseAdmin: () => new Proxy({}, { get() { touched.count += 1; throw new Error('the sheet-viewer route touched Firestore'); } }),
}));

const { default: handler, resetSheetViewerRateLimit, SHEET_VIEWER_USER_RATE_LIMIT } = await import('./sheet-viewer.js');

const mkRes = () => ({
  statusCode: null, body: null, headers: {},
  setHeader(k, v) { this.headers[k.toLowerCase()] = v; },
  status(c) { this.statusCode = c; return this; },
  json(b) { this.body = b; return this; },
});
const call = async (method = 'GET', { query = {}, headers = {}, body } = {}) => {
  const res = mkRes();
  await handler({ method, headers: { 'user-agent': 'sheet-viewer', ...headers }, query, ...(body !== undefined ? { body } : {}) }, res);
  return res;
};

beforeEach(() => {
  state.uid = 'player-on-list'; state.ipLimited = false; touched.count = 0;
  resetSheetViewerRateLimit();
  vi.stubEnv('COCKPIT_ALLOWLIST_UIDS', 'someone-else, player-on-list ,another');
});
afterEach(() => { vi.unstubAllEnvs(); });

describe('GET /api/research/sheet-viewer', () => {
  it('a player on the list: 200 { allowlisted: true }, private and never stored', async () => {
    const res = await call();
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ allowlisted: true });
    expect(res.headers['cache-control']).toBe('private, no-store');
  });

  it('a player off the list: 200 { allowlisted: false }', async () => {
    state.uid = 'player-off-list';
    const res = await call();
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ allowlisted: false });
  });

  it('the list is read at call time: removed from the variable, the next answer is false; unset, nobody', async () => {
    expect((await call()).body).toEqual({ allowlisted: true });
    vi.stubEnv('COCKPIT_ALLOWLIST_UIDS', 'someone-else');
    expect((await call()).body).toEqual({ allowlisted: false });
    vi.stubEnv('COCKPIT_ALLOWLIST_UIDS', '');
    expect((await call()).body).toEqual({ allowlisted: false });
  });

  it('signed out: 401 before any answer, still private and never stored', async () => {
    state.uid = null;
    const res = await call();
    expect(res.statusCode).toBe(401);
    expect(res.body).toEqual({ error: 'Authentication required' });
    expect(res.headers['cache-control']).toBe('private, no-store');
  });

  it('a wrong verb: 405 (POST, PUT, DELETE), before auth', async () => {
    for (const m of ['POST', 'PUT', 'DELETE']) {
      const res = await call(m);
      expect(res.statusCode).toBe(405);
      expect(res.headers['cache-control']).toBe('private, no-store');
    }
  });

  it('rate-limited: the caller\'s own window full → 429; another caller is still answered', async () => {
    for (let i = 0; i < SHEET_VIEWER_USER_RATE_LIMIT.limit; i++) expect((await call()).statusCode).toBe(200);
    const limited = await call();
    expect(limited.statusCode).toBe(429);
    expect(limited.body).toEqual({ error: 'rate_limited' });
    expect(limited.headers['cache-control']).toBe('private, no-store');
    state.uid = 'player-off-list';
    expect((await call()).statusCode).toBe(200);
  });

  it('the middleware\'s per-IP limit answers first (its own 429)', async () => {
    state.ipLimited = true;
    const res = await call();
    expect(res.statusCode).toBe(429);
    expect(res.body).toEqual({ error: 'Too many requests' });
  });

  it('only ever the caller\'s own answer: a uid named in the query, the body or a header changes nothing', async () => {
    const other = { query: { uid: 'player-on-list', ownerId: 'player-on-list' }, body: { uid: 'player-on-list' }, headers: { 'x-uid': 'player-on-list' } };
    state.uid = 'player-off-list';
    expect((await call('GET', other)).body).toEqual({ allowlisted: false });
    state.uid = 'player-on-list';
    expect((await call('GET', { query: { uid: 'player-off-list' }, body: { uid: 'player-off-list' }, headers: { 'x-uid': 'player-off-list' } })).body).toEqual({ allowlisted: true });
  });

  it('the answer is ONE key, a boolean — nothing about the list or anyone else', async () => {
    expect(Object.keys((await call()).body)).toEqual(['allowlisted']);
    state.uid = 'player-off-list';
    const off = await call();
    expect(Object.keys(off.body)).toEqual(['allowlisted']);
    expect(typeof off.body.allowlisted).toBe('boolean');
  });

  it('never reads or writes: zero database touches on every path, and the source imports only the middleware, auth and the allowlist reader', async () => {
    await call();
    state.uid = 'player-off-list'; await call();
    state.uid = null; await call();
    await call('POST');
    expect(touched.count).toBe(0);
    const here = path.dirname(fileURLToPath(import.meta.url));
    const src = readFileSync(path.join(here, 'sheet-viewer.js'), 'utf8');
    const imports = [...src.matchAll(/^import .* from '([^']+)';$/gm)].map((m) => m[1]);
    expect(imports).toEqual(['../_utils/security.js', '../_utils/authMiddleware.js', '../_utils/callRecords/mode.js']);
    const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
    expect(code).not.toMatch(/firebase|firestore|\bdb\b|\.collection\(|\.doc\(|runTransaction|\.batch\(|\bfetch\(|https?:/i);
  });
});
