// api/cron/daily-bars.dark.test.js
//
// Beta task 5.1, rule 4 — THE SWITCH OFF ON THE REAL GRAPH. Nothing is mocked: the handler, the gate, the run, the
// store, the list and firebaseAdmin.js are the real modules, and DAILY_BARS_ENABLED is the shipped value. A call with
// the cron header answers exactly { skipped: true }, and afterwards no Firebase app exists (no handle was taken, not
// even by an import), no request left the process, the vendor key was never read and nothing was printed: the env and
// console spies are in place BEFORE the import, so an import-time read or print is caught too. The flip pull request
// turns this file around or drops it.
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

describe('the switch off, unmocked', () => {
  it('importing the cron and calling it takes no handle, makes no request, never reads the key and prints nothing', async () => {
    const fetchSpy = vi.fn(async () => { throw new Error('no request may leave'); });
    vi.stubGlobal('fetch', fetchSpy);
    vi.stubEnv('EODHD_API_KEY', 'sk-planted-vendor-key-3456');
    const printed = ['log', 'info', 'warn', 'error', 'debug'].map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
    const realEnv = process.env;
    const keyReads = [];
    process.env = new Proxy(realEnv, {
      get(target, name) {
        if (name === 'EODHD_API_KEY') keyReads.push(new Error('read').stack);
        return Reflect.get(target, name);
      },
    });
    try {
      const appsBefore = getApps().length;
      vi.resetModules();
      const { DAILY_BARS_ENABLED } = await import('../../src/config/dailyBarsFlags.js');
      expect(DAILY_BARS_ENABLED).toBe(false); // ships off
      const { default: handler } = await import('./daily-bars.js');
      const r = { statusCode: null, body: null };
      r.status = (c) => { r.statusCode = c; return r; };
      r.json = (b) => { r.body = b; return r; };
      await handler({ method: 'GET', headers: cronHeaders() }, r);
      expect(r.statusCode).toBe(200);
      expect(JSON.stringify(r.body)).toBe('{"skipped":true}');
      expect(getApps().length).toBe(appsBefore);
      expect(appsBefore).toBe(0);
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(keyReads).toEqual([]);
      expect(printed.flatMap((spy) => spy.mock.calls)).toEqual([]);
    } finally {
      process.env = realEnv;
    }
    // session 2's graph adds eleven modules (the facts, the splits, the facts' readers and run, and the shared exact
    // decimals and rank they call): a cold import of the whole graph took 5.8 s with twenty files running at once on
    // Windows, past the 5 s default; about 1 s alone
  }, 20_000);
});
