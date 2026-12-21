// api/cron/daily-bars.dark.test.js
//
// Beta task 5.1, rule 4 — THE SWITCH ON THE REAL GRAPH, turned around by the flip pull request (the founder's rulings
// of 21 Dec 2026). Nothing is mocked: the handler, the gate, the run, the store, the list and firebaseAdmin.js are the
// real modules, and DAILY_BARS_ENABLED is the shipped value, now true. Importing the cron takes no Firebase handle,
// makes no request, never reads the vendor key and prints nothing; a call without the cron header or the secret is
// refused (401) the same way; and a cron call with no vendor key answers { error: 'no_vendor_key' } (500) before it
// takes a handle or makes a request. The env and console spies are in place BEFORE the import, so an import-time read
// or print is caught too. Turning the switch off turns this file back (the switch off answers { skipped: true }).
//
// DEPENDENCY-SURFACE GUARD (BUILD_RULES §4): this file's REAL, unmocked import of the cron is the runtime guard for the
// library's import graph, src/config/dailyBarsFlags.js and src/utils/marketCalendar.js included. Never mock it.

// Nothing of the guarded graph is imported at the top of this file: the switch's module too is imported only after the
// spies, so an import-time read or print in it is caught as well.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { getApps } from 'firebase-admin/app';
import { cronHeaders, withCronTestSecret } from '../_utils/__fixtures__/cronAuth.js';

// The scheduler guard admits only the bearer (row F): the made-up test secret for this file.
withCronTestSecret();

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

/** The spies, then the real cron imported fresh; `run(req)` calls it and reports what it touched. */
async function armed() {
  const fetchSpy = vi.fn(async () => { throw new Error('no request may leave'); });
  vi.stubGlobal('fetch', fetchSpy);
  const printed = ['log', 'info', 'warn', 'error', 'debug'].map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
  const realEnv = process.env;
  const keyReads = [];
  process.env = new Proxy(realEnv, {
    get(target, name) {
      if (name === 'EODHD_API_KEY') keyReads.push(new Error('read').stack);
      return Reflect.get(target, name);
    },
  });
  const appsBefore = getApps().length;
  vi.resetModules();
  const { DAILY_BARS_ENABLED } = await import('../../src/config/dailyBarsFlags.js');
  const { default: handler } = await import('./daily-bars.js');
  const importKeyReads = keyReads.length;
  const run = async (req) => {
    const r = { statusCode: null, body: null };
    r.status = (c) => { r.statusCode = c; return r; };
    r.json = (b) => { r.body = b; return r; };
    await handler(req, r);
    return r;
  };
  const restore = () => { process.env = realEnv; };
  return { DAILY_BARS_ENABLED, run, restore, fetchSpy, printed, keyReads, importKeyReads, appsBefore };
}

describe('the switch on, unmocked', () => {
  it('ships on; importing the cron takes no handle, makes no request, never reads the key and prints nothing; a call without the cron header or the secret is refused the same way', async () => {
    vi.stubEnv('EODHD_API_KEY', 'sk-planted-vendor-key-3456');
    vi.stubEnv('CRON_SECRET', '');
    const a = await armed();
    try {
      expect(a.DAILY_BARS_ENABLED).toBe(true); // ships on
      expect(a.importKeyReads).toBe(0);
      const r = await a.run({ method: 'GET', headers: {} });
      expect(r.statusCode).toBe(401);
      expect(JSON.stringify(r.body)).toBe('{"error":"Unauthorized"}');
      expect(getApps().length).toBe(a.appsBefore);
      expect(a.appsBefore).toBe(0);
      expect(a.fetchSpy).not.toHaveBeenCalled();
      expect(a.keyReads).toEqual([]);
      expect(a.printed.flatMap((spy) => spy.mock.calls)).toEqual([]);
    } finally {
      a.restore();
    }
    // the graph's cold import took 5.8 s with twenty files running at once on Windows, past the 5 s default; about 1 s
    // alone
  }, 20_000);

  it('a cron call with no vendor key answers no_vendor_key before it takes a handle or makes a request, and prints nothing', async () => {
    vi.stubEnv('EODHD_API_KEY', '');
    const a = await armed();
    try {
      expect(a.DAILY_BARS_ENABLED).toBe(true);
      const r = await a.run({ method: 'GET', headers: cronHeaders() });
      expect(r.statusCode).toBe(500);
      expect(JSON.stringify(r.body)).toBe('{"error":"no_vendor_key"}');
      expect(getApps().length).toBe(a.appsBefore);
      expect(a.appsBefore).toBe(0);
      expect(a.fetchSpy).not.toHaveBeenCalled();
      expect(a.printed.flatMap((spy) => spy.mock.calls)).toEqual([]);
    } finally {
      a.restore();
    }
  }, 20_000);
});
