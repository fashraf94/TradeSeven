// api/cron/daily-bars.dark.test.js
//
// Beta task 5.1, rule 4 — THE SWITCH OFF ON THE REAL GRAPH. Nothing is mocked: the handler, the gate, the run, the
// store, the list and firebaseAdmin.js are the real modules, and DAILY_BARS_ENABLED is the shipped value. A call with
// the cron header answers exactly { skipped: true }, and afterwards no Firebase app exists (no handle was taken, not
// even by an import) and no request left the process. The flip pull request turns this file around or drops it.
//
// DEPENDENCY-SURFACE GUARD (BUILD_RULES §4): this file's REAL, unmocked import of the cron is the runtime guard for the
// library's import graph, src/config/dailyBarsFlags.js and src/utils/marketCalendar.js included. Never mock it.

import { describe, it, expect, vi, afterEach } from 'vitest';
import { getApps } from 'firebase-admin/app';
import { DAILY_BARS_ENABLED } from '../../src/config/dailyBarsFlags.js';

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe('the switch off, unmocked', () => {
  it('ships off', () => {
    expect(DAILY_BARS_ENABLED).toBe(false);
  });
  it('importing the cron and calling it takes no handle and makes no request', async () => {
    const fetchSpy = vi.fn(async () => { throw new Error('no request may leave'); });
    vi.stubGlobal('fetch', fetchSpy);
    vi.stubEnv('EODHD_API_KEY', 'sk-planted-vendor-key-3456');
    const appsBefore = getApps().length;
    const { default: handler } = await import('./daily-bars.js');
    const r = { statusCode: null, body: null };
    r.status = (c) => { r.statusCode = c; return r; };
    r.json = (b) => { r.body = b; return r; };
    await handler({ method: 'GET', headers: { 'x-vercel-cron': '1' } }, r);
    expect(r.statusCode).toBe(200);
    expect(JSON.stringify(r.body)).toBe('{"skipped":true}');
    expect(getApps().length).toBe(appsBefore);
    expect(appsBefore).toBe(0);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
