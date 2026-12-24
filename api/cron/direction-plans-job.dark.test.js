// api/cron/direction-plans-job.dark.test.js
//
// Plans from a direction, session 3 — THE SWITCH OFF, ON THE REAL GRAPH (the go of 23 Dec 2026, section 4, item 2: "With
// it off the job reads nothing and answers at once"). Nothing is mocked: the handler, the gate, the pass, the route's
// own module (whose form step the job is handed) and firebaseAdmin.js are the real modules, and
// DIRECTION_PLANS_JOB_ENABLED is the shipped value, false. Importing the job takes no Firebase handle, makes no request,
// reads no key or list and prints nothing; a call without the secret is refused; and the scheduler's own call answers
// exactly { skipped: true }, still with no handle, no request and no key read. The spies are in place BEFORE the import,
// so an import-time read or print is caught too. The flip turns this file round.
//
// DEPENDENCY-SURFACE GUARD (BUILD_RULES §4): this file's REAL, unmocked import of the job is the runtime guard for its
// import graph, src/config/directionPlansFlags.js and the route's module included. Never mock it.

import { describe, it, expect, vi, afterEach } from 'vitest';
import { getApps } from 'firebase-admin/app';
import { cronHeaders, withCronTestSecret } from '../_utils/__fixtures__/cronAuth.js';

withCronTestSecret();
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

const WATCHED = ['ANTHROPIC_API_KEY', 'EXA_API_KEY', 'EODHD_API_KEY', 'FIREBASE_PROJECT_ID', 'FIREBASE_CLIENT_EMAIL', 'FIREBASE_PRIVATE_KEY', 'INVITED_PLAYER_UIDS'];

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
      const { DIRECTION_PLANS_JOB_ENABLED } = await import('../../src/config/directionPlansFlags.js');
      const { default: handler, config } = await import('./direction-plans-job.js');
      const { finishesAloneOn } = await import('../_utils/directionPlans/jobGate.js');
      expect(DIRECTION_PLANS_JOB_ENABLED).toBe(false); // ships off
      expect(finishesAloneOn()).toBe(false);
      // the function's limit is the route's: every deadline inside the step holds as it does for a screen's request
      const route = await import('../forge/shared-research.js');
      expect(config).toEqual({ maxDuration: 30 });
      expect(config).toEqual(route.config);
      expect(typeof route.stepFormClosing).toBe('function');
      const call = async (headers, method = 'GET') => {
        const r = { statusCode: null, body: null };
        r.status = (c) => { r.statusCode = c; return r; };
        r.json = (b) => { r.body = b; return r; };
        await handler({ method, headers }, r);
        return [r.statusCode, JSON.stringify(r.body)];
      };
      expect(await call({})).toEqual([401, '{"error":"Unauthorized"}']);
      expect(await call({ 'x-vercel-cron': '1' })).toEqual([401, '{"error":"Unauthorized"}']);
      expect(await call(cronHeaders())).toEqual([200, '{"skipped":true}']);
      expect(await call(cronHeaders(), 'POST')).toEqual([200, '{"skipped":true}']);
      expect(getApps()).toEqual([]);
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(reads).toEqual([]);
      expect(printed.flatMap((spy) => spy.mock.calls)).toEqual([]);
    } finally {
      process.env = realEnv;
    }
  }, 60_000);
});
