// api/cron/plan-wake.js
//
// Beta task 3.1 — THE NIGHTLY JOB OF "WHAT WAKES RESEARCH" (build prompt of 21 Dec 2026; the founder's rulings R-1 to R-14
// and the go for session 2). For the latest completed session: which followed plans get a paid check tonight, and why.
// The run (api/_utils/planWakes/run.js) and the rules (rules.js) are every decision; this file is auth, the switch and
// the wiring: the database, the vendor key, the admission check and the peer map.
//
// Schedule (vercel.json): `45 11,12 * * 2-6` UTC: Tuesday to Saturday at 5:45 and 6:45 AM Central standard time (6:45
// and 7:45 AM in daylight time), the morning after each weekday session, after the nightly prices and before the open.
// The calendar picks the night, not the clock's minute, so no Eastern-time guard is needed; the second run finishes a
// night the first left partial, and on a complete night the wake run makes no request and no write.
//
// With PLAN_WAKE_ENABLED off it answers exactly { skipped: true } before it takes a Firestore handle or makes a request.
// Auth: `Bearer CRON_SECRET` only, the one scheduler guard (api/_utils/cronSecretAuth.js). The vendor key is read here and
// handed to the run alone: never printed, logged, stored or answered. With no key the earnings read is stored as failed
// (`no_key`), and check dates and requests still wake their plans. Crons do not run on a Vercel preview (BUILD_RULES §6).
//
// THE PRICE-MOVE WAKE (rule version plan-wake/2) has its own switch, PLAN_WAKE_MOVES_ENABLED, read here once the job's own
// switch is on and handed to the run as `movesOn`. Off: the run makes no read of the nightly prices' stored facts and the
// rules decide as version 1 did. On: one read by id of dailyRiskFacts, for the followed stocks and the market; no import
// of the nightly prices, no vendor call for it, no new schedule, no new collection.
//
// THE PEER MAP (the founder's ruling of 21 Dec 2026 on session 1's question 11): this file is the map's second named
// reader, after the form's route. Its terms, held by sharedResearch/peerMap.test.js: this file only; no model call is
// reachable from it; it reads the link ids on the record and the ids of the links due on the night, and nothing else.
//
// THE CALENDAR'S OWN READ (monitoring in tabs, the server half, Part A; the build prompt of 25 Dec 2026). Once the wake run
// has answered a night, a second, separate read keeps the report dates of the same players' companies, 63 market days
// ahead, for the update panel's calendar (api/_utils/companyReports/run.js; one document a stock, companyReportDates).
// The wake run's window, rules and night are as they were. This read fails alone: whatever becomes of it, the job's
// answer and its status are the wake run's. It has no switch and no schedule of its own.

import { runReportDates } from '../_utils/companyReports/run.js';
import { getFirebaseAdmin } from '../_utils/firebaseAdmin.js';
import { isCronSecretValid } from '../_utils/cronSecretAuth.js';
import { planWakeFlagOn, planWakeMovesFlagOn } from '../_utils/planWakes/gate.js';
import { runPlanWake } from '../_utils/planWakes/run.js';
import { researchFormAdmissionOf } from '../_utils/sharedResearch/gate.js';
import { peerMapLinkIdsOf, peerMapLinksDueOf } from '../_utils/sharedResearch/peerMap.js';

export const config = { maxDuration: 300 };

/** The vendor's way out, for both reads: the global fetch as it is when the request is made. */
const ask = (url, opts) => globalThis.fetch(url, opts);

/**
 * An error as the log may say it: its name, and a numeric code (Firestore's errors are all named Error; 7 is refused, 9 a
 * missing index). Never the message: it can carry a request address, and an address can carry the key.
 */
const errorSaid = (err) => ({ name: String(err?.name ?? 'Error').slice(0, 40), code: Number.isInteger(err?.code) ? err.code : null });

/** The calendar's own read, after the wake run has answered `night`. It never throws and answers nothing. */
async function keepReportDates({ db, handlerStartMs, night }) {
  try {
    const kept = await runReportDates({ db, now: () => Date.now(), handlerStartMs, night, apiKey: process.env.EODHD_API_KEY, fetchImpl: ask, admissionOf: researchFormAdmissionOf });
    if (kept.ok) console.log('[companyReports] run', JSON.stringify(kept));
    else console.error('[companyReports] the read was not finished', JSON.stringify(kept));
  } catch (err) {
    console.error('[companyReports] run failed', JSON.stringify(errorSaid(err)));
  }
}

export default async function handler(req, res) {
  const handlerStartMs = Date.now();
  if (!isCronSecretValid(req)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  if (!planWakeFlagOn()) return res.status(200).json({ skipped: true });
  try {
    const db = getFirebaseAdmin();
    const answer = await runPlanWake({
      db,
      now: () => Date.now(),
      handlerStartMs,
      apiKey: process.env.EODHD_API_KEY,
      fetchImpl: ask,
      admissionOf: researchFormAdmissionOf,
      peerMapOn: (night) => ({ linkIds: peerMapLinkIdsOf(), dueLinkIds: peerMapLinksDueOf(night).map((l) => l.linkId) }),
      movesOn: planWakeMovesFlagOn(),
    });
    if (!answer.ok) console.error('[planWake] the night was refused', JSON.stringify(answer));
    else console.log('[planWake] run', JSON.stringify(answer));
    if (answer.ok) await keepReportDates({ db, handlerStartMs, night: answer.night });
    return res.status(answer.ok ? 200 : 500).json(answer);
  } catch (err) {
    const said = errorSaid(err);
    console.error('[planWake] run failed', JSON.stringify(said));
    return res.status(500).json({ error: 'plan_wake_failed', ...said });
  }
}
