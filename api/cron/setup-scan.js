// api/cron/setup-scan.js
//
// Beta task 5.2, session 3 — THE NIGHTLY JOB OF THE SETUP SCAN (build prompt of 22 Dec 2026). For each completed session,
// from the night of 21 Dec 2026 on: one row for every stock of the list, one case for every setup, and the fill checks and
// endings that came due. The night's plan (api/_utils/setupScan/night.js) is every decision about a setup and the run
// (run.js) is every decision about the nights; this file is auth, the switch, the database and the log.
//
// Schedule (vercel.json): `35 11,12 * * 2-6` UTC: Tuesday to Saturday at 5:35 and 6:35 AM Central standard time (6:35 and
// 7:35 AM in daylight time), the morning after each weekday session, after the nightly prices and before the job that
// wakes research. The calendar picks the nights, not the clock's minute; the second run finishes a night the first left
// unfinished, and with nothing to do a run reads one document and writes none.
//
// With SETUP_SCAN_ENABLED off it answers exactly { skipped: true } before it takes a Firestore handle. Auth: `Bearer
// CRON_SECRET` only, the one scheduler guard (api/_utils/cronSecretAuth.js). It makes no request: no vendor, no model. Crons
// do not run on a Vercel preview (BUILD_RULES §6).
//
// THE LOG. One line a run, `[setupScan] run {...}`: dates and counts. An error line of its own, as it happens, for a night
// stuck for three mornings or more (`[setupScan] stuck`), a case refused, a stock that was not handed in, a night left
// unfinished (one refused twice; or one the run had no time for, when it finished no night of that series), and a night that
// failed. An error is told by its name and numeric code only.

import { getFirebaseAdmin } from '../_utils/firebaseAdmin.js';
import { isCronSecretValid } from '../_utils/cronSecretAuth.js';
import { failureOf, runSetupScan } from '../_utils/setupScan/run.js';
import { storeOf } from '../_utils/setupScan/store.js';
import { setupScanOn } from '../_utils/setupScan/switch.js';

export const config = { maxDuration: 300 };

export default async function handler(req, res) {
  const handlerStartMs = Date.now();
  if (!isCronSecretValid(req)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  if (!setupScanOn()) return res.status(200).json({ skipped: true });
  try {
    const answer = await runSetupScan({
      store: storeOf(getFirebaseAdmin()),
      now: () => new Date(),
      clockMs: () => Date.now(),
      handlerStartMs,
      report: (line, detail) => console.error(`[setupScan] ${line}`, JSON.stringify(detail)),
    });
    (answer.ok ? console.log : console.error)('[setupScan] run', JSON.stringify(answer));
    return res.status(answer.ok ? 200 : 500).json(answer);
  } catch (err) {
    const failure = failureOf(err);
    console.error('[setupScan] run failed', JSON.stringify(failure));
    return res.status(500).json({ error: 'setup_scan_failed', ...failure });
  }
}
