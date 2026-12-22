// api/_utils/__fixtures__/cronAuth.js
//
// The scheduler guard's test helper (row F, Dec 2026). Every scheduled job admits only
// `Authorization: Bearer <CRON_SECRET>` (api/_utils/cronSecretAuth.js); a test that calls a job as the scheduler does
// sets the made-up secret below and sends it. The `x-vercel-cron` header admits nothing, so no test sends it to get in.
//
//   import { cronHeaders, withCronTestSecret } from '../_utils/__fixtures__/cronAuth.js';
//   withCronTestSecret();                                  // sets CRON_SECRET for the file, puts the old value back after
//   await handler({ method: 'GET', headers: cronHeaders() }, res);
//
// CRON_TEST_SECRET is a fixed made-up string, never a real secret. The helper sets process.env directly (not
// vi.stubEnv), so a file's own vi.unstubAllEnvs() never removes it mid-file.

import { beforeAll, afterAll } from 'vitest';

export const CRON_TEST_SECRET = 'made-up-cron-secret-for-tests';

/** The scheduler's headers: the bearer, plus any extra headers a row needs. */
export function cronHeaders(extra = {}) {
  return { authorization: `Bearer ${CRON_TEST_SECRET}`, ...extra };
}

/** Sets CRON_SECRET to the test secret for the whole file (or describe block); restores the old value afterwards. */
export function withCronTestSecret() {
  let had = false;
  let saved;
  beforeAll(() => {
    had = Object.prototype.hasOwnProperty.call(process.env, 'CRON_SECRET');
    saved = process.env.CRON_SECRET;
    process.env.CRON_SECRET = CRON_TEST_SECRET;
  });
  afterAll(() => {
    if (had) process.env.CRON_SECRET = saved;
    else delete process.env.CRON_SECRET;
  });
}
