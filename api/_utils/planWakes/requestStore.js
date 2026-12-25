// api/_utils/planWakes/requestStore.js
//
// "CHECK NOW": THE REQUEST'S ONE WRITE (beta task 3.1, session 2; ruling R-9, Phase 0 Q8). A file of its own, so that the
// route task 3.3 adds can make a request without reaching the job's writes or task 3.2's reader. Called since beta task
// 3.3 by the update panel's "Check again": planUpdates/store.js askAgain, from the research route's `panel` action.
//
// One transaction: the plan and the plan's request record are read before the one write, so two requests at once cannot
// both pass (the second retries, and its retry reads the first). Every limit is checkRequestOf's (requests.js). It writes
// ideaCheckRequests/{planId} and nothing else: the plan is only read (rule 5).

import { IDEA_CHECK_REQUESTS_COLLECTION } from './model.js';
import { checkRequestOf } from './requests.js';
import { planWakeFlagOn } from './gate.js';
import { isValidForgeId } from '../idValidation.js';
import { IDEA_PLANS_COLLECTION } from '../ideaPlans/model.js';

/** The answer while the switch is off (rule 4): before any read, so nothing is kept that no job would ever answer. */
export const CHECK_REQUEST_OFF = 'check_request_off';

/**
 * A player's "check now" on one plan. `uid` is the signed-in player's id, from the verified token, never from the
 * request's body; `nowIso` the server's own clock. Answers as checkRequestOf does, or `{ ok: false, code:
 * 'check_request_off' }` while the switch is off.
 */
export async function requestCheck(db, { uid, planId, requestId, nowIso }) {
  if (!planWakeFlagOn()) return { ok: false, code: CHECK_REQUEST_OFF };
  // a malformed id never reaches a document path; checkRequestOf says which refusal it is
  if (!isValidForgeId(planId) || !isValidForgeId(requestId)) return checkRequestOf({ uid, planId, requestId, nowIso, plan: null, record: null });
  const planRef = db.collection(IDEA_PLANS_COLLECTION).doc(planId);
  const recordRef = db.collection(IDEA_CHECK_REQUESTS_COLLECTION).doc(planId);
  return db.runTransaction(async (tx) => {
    const plan = await tx.get(planRef);
    const record = await tx.get(recordRef);
    const answer = checkRequestOf({ uid, planId, requestId, nowIso, plan: plan.exists ? plan.data() : null, record: record.exists ? record.data() : null });
    if (answer.ok && !answer.replay) tx.set(recordRef, answer.record);
    return answer;
  });
}
