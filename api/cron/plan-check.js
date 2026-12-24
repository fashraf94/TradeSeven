// api/cron/plan-check.js
//
// Beta task 3.2 — THE NIGHTLY JOB OF THE CHECK ON A FOLLOWED PLAN (build prompt of 22 Dec 2026; the plan thread's rulings
// of 22 and 23 Dec 2026; the go for session 2). For the latest completed session: each woken plan gets its one check.
// The run (api/_utils/planChecks/run.js) is the order of things, the pure check (check.js) every decision, and the store
// (store.js) every write; this file is auth, the switch and the wiring: the database, the vendor key, the admission
// check, the form's model turn and the form's one search.
//
// Schedule (vercel.json): every five minutes of the 13:00 hour UTC, Tuesday to Saturday: twelve runs, from 7:00 to
// 7:55 AM Central standard time (8:00 to 8:55 AM in daylight time), the morning after each weekday session, after the
// wake job's last run at 6:45. The calendar picks the night, not the clock's minute. A run that finds no woken plan
// makes one read and no write; a plan one run did not reach is found by the next.
//
// With PLAN_CHECK_ENABLED off it answers exactly { skipped: true } before it takes a Firestore handle or makes a request.
// Auth: `Bearer CRON_SECRET` only, the one scheduler guard (api/_utils/cronSecretAuth.js). The vendor key is read here and
// handed to the run alone: never printed, logged, stored or answered. With no key the news and earnings reads are said
// as not read, and the check's result is a gap. Crons do not run on a Vercel preview (BUILD_RULES §6).
//
// MONEY. A paid step is made only after it is set aside on the player's `monitoring` line (playerSpend/store.js, through
// planChecks/store.js). The master switch that stops every paid call stops this one: a reservation it refuses makes no
// call. The answer below holds counts and codes only: no player, no plan, no line a player reads, no model's words.

import { randomUUID } from 'node:crypto';
import { getFirebaseAdmin } from '../_utils/firebaseAdmin.js';
import { isCronSecretValid } from '../_utils/cronSecretAuth.js';
import { planCheckFlagOn } from '../_utils/planChecks/gate.js';
import { runPlanChecks } from '../_utils/planChecks/run.js';
import { researchFormAdmissionOf } from '../_utils/sharedResearch/gate.js';
import { runTurn } from '../_utils/sharedResearch/modelTurn.js';
import { retrieve } from '../_utils/sharedResearch/retrieval.js';

export const config = { maxDuration: 300 };

export default async function handler(req, res) {
  const handlerStartMs = Date.now();
  if (!isCronSecretValid(req)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  if (!planCheckFlagOn()) return res.status(200).json({ skipped: true });
  try {
    const answer = await runPlanChecks({
      db: getFirebaseAdmin(),
      now: () => Date.now(),
      handlerStartMs,
      runId: randomUUID(),
      apiKey: process.env.EODHD_API_KEY,
      fetchImpl: (url, opts) => globalThis.fetch(url, opts),
      admissionOf: researchFormAdmissionOf,
      turn: (args) => runTurn(args),
      search: (args) => retrieve(args),
    });
    if (!answer.ok) console.error('[planCheck] the night was refused', JSON.stringify(answer));
    else console.log('[planCheck] run', JSON.stringify(answer));
    return res.status(answer.ok ? 200 : 500).json(answer);
  } catch (err) {
    // The name, and a numeric code (Firestore's errors are all named Error; 7 is refused, 9 a missing index). Never the
    // message: it can carry a request address, and an address can carry the key.
    const name = String(err?.name ?? 'Error').slice(0, 40);
    const code = Number.isInteger(err?.code) ? err.code : null;
    console.error('[planCheck] run failed', JSON.stringify({ name, code }));
    return res.status(500).json({ error: 'plan_check_failed', name, code });
  }
}
