// api/cron/setup-scan.dark.test.js
//
// Beta task 5.2 — THE SWITCH ON THE REAL GRAPH, turned round by the pull request that turned the job on (the plan thread's
// prompt of 22 Dec 2026; the daily-bars.dark.test.js precedent). Nothing is mocked: the handler, the switch, the run, the
// store and firebaseAdmin.js are the real modules, and SETUP_SCAN_ENABLED is the shipped value, now true. Importing the job
// takes no Firebase handle, makes no request, reads no key and prints nothing to the console; a call without the secret, or with the
// scheduler's old header alone, is refused (401) the same way; and the scheduler's own call with no database settings ends
// in the job's own named failure, `setup_scan_failed` (500), with one log line and no vendor or model request. The spies are
// in place BEFORE the import, so an import-time read or print is caught too. Turning the switch off turns this file back
// (off, the job answers { skipped: true }).
//
// WITH THE SWITCH ON, THIS FILE CALLS THE REAL JOB. The row that sends the secret first sets all three database settings to
// nothing, whatever the computer it runs on holds, and no connection of any kind can open while the file's spies stand (fetch,
// and the socket under http, https and the database library), so no run of it can reach a database or a vendor.
//
// DEPENDENCY-SURFACE GUARD (BUILD_RULES §4): this file's REAL, unmocked import of the job is the runtime guard for its
// import graph, src/config/setupScanFlags.js and src/utils/marketCalendar.js included. Never mock it.

// Nothing of the guarded graph is imported at the top of this file: the switch's module too is imported only after the
// spies, so an import-time read or print in it is caught as well.
import net from 'node:net';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { getApps } from 'firebase-admin/app';
import { cronHeaders, withCronTestSecret } from '../_utils/__fixtures__/cronAuth.js';

withCronTestSecret();
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

/** The three settings firebaseAdmin.js takes a handle with. */
const DATABASE = ['FIREBASE_CLIENT_EMAIL', 'FIREBASE_PRIVATE_KEY', 'FIREBASE_PROJECT_ID'];
/** Every vendor's and model's key the server reads anywhere: this job reads none of them. */
const KEYS = ['ANTHROPIC_API_KEY', 'CLAUDE_API_KEY', 'ELEVENLABS_API_KEY', 'EODHD_API_KEY', 'EXA_API_KEY', 'OPENROUTER_API_KEY', 'PERPLEXITY_API_KEY'];

/** The settings, then the spies, then the real job imported fresh; `call(headers)` calls it as the scheduler does. */
async function armed({ database }) {
  for (const name of DATABASE) vi.stubEnv(name, database(name));
  for (const name of KEYS) vi.stubEnv(name, `planted-${name}`);
  const fetchSpy = vi.fn(async () => { throw new Error('no request may leave'); });
  vi.stubGlobal('fetch', fetchSpy);
  const socketSpy = vi.spyOn(net.Socket.prototype, 'connect').mockImplementation(() => { throw new Error('no connection may open'); });
  const printed = Object.fromEntries(['log', 'info', 'warn', 'error', 'debug'].map((m) => [m, vi.spyOn(console, m).mockImplementation(() => {})]));
  const realEnv = process.env;
  const reads = [];
  process.env = new Proxy(realEnv, {
    get(target, name) {
      if (DATABASE.includes(name) || KEYS.includes(name)) reads.push(name);
      return Reflect.get(target, name);
    },
  });
  const restore = () => { process.env = realEnv; };
  try {
    vi.resetModules();
    const { SETUP_SCAN_ENABLED } = await import('../../src/config/setupScanFlags.js');
    const { default: handler, config } = await import('./setup-scan.js');
    const call = async (headers) => {
      const r = { statusCode: null, body: null };
      r.status = (c) => { r.statusCode = c; return r; };
      r.json = (b) => { r.body = b; return r; };
      await handler({ method: 'GET', headers }, r);
      return [r.statusCode, r.body];
    };
    const lines = () => Object.entries(printed).flatMap(([m, spy]) => spy.mock.calls.map((args) => [m, ...args]));
    return { SETUP_SCAN_ENABLED, config, call, restore, fetchSpy, socketSpy, reads, lines };
  } catch (err) {
    restore();
    throw err;
  }
}

describe('the switch on, unmocked', () => {
  it('ships on; importing the job, and a call without the secret or with x-vercel-cron alone: no handle, no request, no key read, nothing printed; both calls are refused the same way', async () => {
    const a = await armed({ database: (name) => `planted-${name}` });
    try {
      expect(a.SETUP_SCAN_ENABLED).toBe(true); // ships on
      expect(a.config).toEqual({ maxDuration: 300 });
      expect(await a.call({})).toEqual([401, { error: 'Unauthorized' }]);
      expect(await a.call({ 'x-vercel-cron': '1' })).toEqual([401, { error: 'Unauthorized' }]);
      expect(getApps()).toEqual([]);
      expect(a.fetchSpy).not.toHaveBeenCalled();
      expect(a.socketSpy).not.toHaveBeenCalled();
      expect(a.reads).toEqual([]);
      expect(a.lines()).toEqual([]);
    } finally {
      a.restore();
    }
  }, 30_000);

  it('the scheduler\'s call with no database settings ends in the job\'s own named failure and one log line: no handle, no vendor or model request, no vendor or model key read', async () => {
    const a = await armed({ database: () => '' });
    try {
      expect(a.SETUP_SCAN_ENABLED).toBe(true);
      const [status, body] = await a.call(cronHeaders());
      expect(status).toBe(500);
      // the failure is told by its name alone: one word, so never the library's own message
      expect(body).toEqual({ error: 'setup_scan_failed', name: expect.stringMatching(/^\w*Error$/), code: null });
      expect(a.lines()).toEqual([['error', '[setupScan] run failed', JSON.stringify({ name: body.name, code: null })]]);
      expect(getApps()).toEqual([]);
      expect(a.fetchSpy).not.toHaveBeenCalled();
      expect(a.socketSpy).not.toHaveBeenCalled();
      // past the switch it asked for the three database settings, and for no other watched name
      expect([...new Set(a.reads)].sort()).toEqual(DATABASE);
    } finally {
      a.restore();
    }
  }, 30_000);
});
