// api/cron/plan-check.dark.test.js
//
// Beta task 3.2, rule 4 — THE SWITCH OFF, ON THE REAL GRAPH. Nothing is mocked: the handler, the gate, the run, the store,
// the readers, the form's model turn, the form's search and firebaseAdmin.js are the real modules, and PLAN_CHECK_ENABLED
// is the shipped value, false. Importing the job takes no Firebase handle, makes no request, reads no key and prints
// nothing; a call without the secret is refused; and the scheduler's own call answers exactly { skipped: true }, still
// with no handle, no request and no key read. The spies are in place BEFORE the import, so an import-time read or print
// is caught too. The flip turns this file round.
//
// DEPENDENCY-SURFACE GUARD (BUILD_RULES §4): this file's REAL, unmocked import of the job is the runtime guard for its
// import graph, src/config/planCheckFlags.js and src/utils/marketCalendar.js included. Never mock it.

import { describe, it, expect, vi, afterEach } from 'vitest';
import { getApps } from 'firebase-admin/app';
import { cronHeaders, withCronTestSecret } from '../_utils/__fixtures__/cronAuth.js';

withCronTestSecret();
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

// the vendor key, the database's three, the invited list, and what a paid step would need: the model's key under both
// of the names the server reads it by (CLAUDE_API_KEY is the one the form's model turn uses), and the search's
const WATCHED = ['EODHD_API_KEY', 'FIREBASE_PROJECT_ID', 'FIREBASE_CLIENT_EMAIL', 'FIREBASE_PRIVATE_KEY', 'INVITED_PLAYER_UIDS', 'ANTHROPIC_API_KEY', 'CLAUDE_API_KEY', 'EXA_API_KEY'];

describe('the switch off, unmocked', () => {
  it('importing the job, a refused call and the scheduler\'s call: no handle, no request, no key or list read, nothing printed; the answer is exactly { skipped: true }', async () => {
    for (const name of WATCHED) vi.stubEnv(name, `planted-${name}`);
    const fetchSpy = vi.fn(async () => { throw new Error('no request may leave'); });
    vi.stubGlobal('fetch', fetchSpy);
    const printed = ['log', 'info', 'warn', 'error', 'debug'].map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
    const realEnv = process.env;
    const reads = [];
    process.env = new Proxy(realEnv, { get(target, name) { if (WATCHED.includes(name)) reads.push(name); return Reflect.get(target, name); } });
    try {
      vi.resetModules();
      const { PLAN_CHECK_ENABLED } = await import('../../src/config/planCheckFlags.js');
      const { default: handler, config } = await import('./plan-check.js');
      expect(PLAN_CHECK_ENABLED).toBe(false); // ships off
      expect(config).toEqual({ maxDuration: 300 });
      const call = async (headers) => {
        const r = { statusCode: null, body: null };
        r.status = (c) => { r.statusCode = c; return r; };
        r.json = (b) => { r.body = b; return r; };
        await handler({ method: 'GET', headers }, r);
        return [r.statusCode, JSON.stringify(r.body)];
      };
      expect(await call({})).toEqual([401, '{"error":"Unauthorized"}']);
      expect(await call({ 'x-vercel-cron': '1' })).toEqual([401, '{"error":"Unauthorized"}']);
      expect(await call(cronHeaders())).toEqual([200, '{"skipped":true}']);
      expect(getApps()).toEqual([]);
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(reads).toEqual([]);
      expect(printed.flatMap((spy) => spy.mock.calls)).toEqual([]);
    } finally {
      process.env = realEnv;
    }
  }, 30_000);
});
