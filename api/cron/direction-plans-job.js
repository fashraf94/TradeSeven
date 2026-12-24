// api/cron/direction-plans-job.js
//
// Plans from a direction, session 3 — THE JOB THAT FINISHES A RUN AFTER THE APP CLOSES (the go of 23 Dec 2026, section
// 4). The pass (api/_utils/directionPlans/job.js) is every decision; this file is auth, the switch and the wiring: the
// database, the route's own form step, and the questions the route asks before it lets a player in.
//
// Schedule (vercel.json): `* * * * *`: every minute, all day (players start runs in the evening too). The pass finds
// the runs nothing moved for two minutes and moves each by the advance a screen's request runs.
//
// With DIRECTION_PLANS_JOB_ENABLED off it answers exactly { skipped: true } before it takes a Firestore handle or reads
// anything. Auth: `Bearer CRON_SECRET` only, the one scheduler guard (api/_utils/cronSecretAuth.js). Crons do not run on
// a Vercel preview (BUILD_RULES §6).
//
// THE STEP is the route's own (api/forge/shared-research.js stepFormClosing, exported for this file and changed in no
// other way): the job never has a copy of it. The function's limit is the route's, 30 seconds, and the pass hands every
// step this function's own start, so each deadline inside the step holds as it does for a screen's request.
//
// The answer and the one log line are counts: no player id, no run id, nothing a player typed.

import { getFirebaseAdmin } from '../_utils/firebaseAdmin.js';
import { isCronSecretValid } from '../_utils/cronSecretAuth.js';
import { finishesAloneOn } from '../_utils/directionPlans/jobGate.js';
import { runJobPass, jobStepOf, jobLogLineOf, JOB_LOG_PREFIX } from '../_utils/directionPlans/job.js';
import { researchFormAdmissionOf } from '../_utils/sharedResearch/gate.js';
import { assertNoticeAccepted } from '../_utils/invitedPlayers/notice.js';
import { stepFormClosing } from '../forge/shared-research.js';

export const config = { maxDuration: 30 };

export default async function handler(req, res) {
  if (!isCronSecretValid(req)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  if (!finishesAloneOn()) return res.status(200).json({ skipped: true });
  // the function's start, as the pass and every step count it: nothing but the two checks above came before
  const t0 = Date.now();
  try {
    const db = getFirebaseAdmin();
    const counts = await runJobPass({
      db,
      t0,
      now: () => Date.now(),
      step: jobStepOf(stepFormClosing),
      admissionOf: researchFormAdmissionOf,
      // the route's own check, for an invited player (it throws while the notice is not accepted: the pass reads that as a no)
      noticeAcceptedOf: async (uid) => { await assertNoticeAccepted(db, { uid }); return true; },
    });
    console.log(jobLogLineOf(counts));
    return res.status(200).json(counts);
  } catch (err) {
    // The name, and a numeric code (Firestore's errors are all named Error; 7 is refused, 9 a missing index). Never the
    // message: it can carry an id.
    const name = String(err?.name ?? 'Error').slice(0, 40);
    const code = Number.isInteger(err?.code) ? err.code : null;
    console.error(`${JOB_LOG_PREFIX}: the pass failed`, JSON.stringify({ name, code }));
    return res.status(500).json({ error: 'direction_plans_job_failed', name, code });
  }
}
