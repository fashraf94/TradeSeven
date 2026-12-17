// api/cron/daily-bars.js
//
// Beta task 5.1 — THE NIGHTLY PRICES' CRON (build prompt of 16 Dec 2026; Phase 0 report
// docs/audits/20261216_PHASE0_NIGHTLY_BARS.md). For the latest completed session: one download of the vendor's
// whole-market file by its date, the rows of our 2,485 symbols kept as fetched, each symbol's run of bars extended,
// the night's count written. The run (api/_utils/dailyBars/run.js) is every rule; this file is auth, the switch, the
// key and the wiring.
//
// Schedule (vercel.json): `15 10,11 * * 2-6` UTC: Tuesday to Saturday at 4:15 and 5:15 AM Central standard time
// (5:15 and 6:15 AM in daylight time), the morning after each weekday session. The second run finishes what the
// first could not; a night already complete makes no request and no write.
//
// With DAILY_BARS_ENABLED off it answers exactly { skipped: true } before it reads the key, takes a Firestore handle
// or makes a request. Auth: the vercel-cron header or `Bearer CRON_SECRET`, the house pattern (an unset secret never
// matches). The vendor key is read here, from the environment, by the process that needs it, and is handed to the run
// alone: it is never printed, logged, stored or answered (rule 10). Crons do not run on Vercel preview (BUILD_RULES
// §6): verification is the unit and emulator rows, then the founder's run stops.

import { getFirebaseAdmin } from '../_utils/firebaseAdmin.js';
import { dailyBarsFlagOn } from '../_utils/dailyBars/gate.js';
import { runDailyBars } from '../_utils/dailyBars/run.js';

export const config = { maxDuration: 300 };

export default async function handler(req, res) {
  const handlerStartMs = Date.now();
  const isVercelCron = req.headers?.['x-vercel-cron'] === '1';
  const secret = process.env.CRON_SECRET;
  const bearerOk = typeof secret === 'string' && secret.length > 0 && req.headers?.authorization === `Bearer ${secret}`;
  if (!isVercelCron && !bearerOk) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  if (!dailyBarsFlagOn()) return res.status(200).json({ skipped: true });
  const apiKey = process.env.EODHD_API_KEY;
  if (typeof apiKey !== 'string' || apiKey.length === 0) return res.status(500).json({ error: 'no_vendor_key' });
  try {
    const summary = await runDailyBars({ db: getFirebaseAdmin(), apiKey, handlerStartMs, now: () => new Date() });
    return res.status(200).json(summary);
  } catch (err) {
    // The name only: a message can carry a request address, and an address can carry the key.
    console.error('[dailyBars] run failed', JSON.stringify({ name: String(err?.name ?? 'Error').slice(0, 40) }));
    return res.status(500).json({ error: 'daily_bars_failed', name: String(err?.name ?? 'Error').slice(0, 40) });
  }
}
