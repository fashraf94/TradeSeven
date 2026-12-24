// api/_utils/directionPlans/pageCheckDay.js
//
// THE NEXT CHECK'S DAY ON A PLAN'S OWN PAGE (the groundwork of the onboarding guide, 24 Dec 2026, item 5: "A passed check
// day is never printed"). A plan can wait on the board for seven days, and its first check day counts from the day its
// research finished, so the day can have passed before anybody follows the plan. The page's Dates tab draws the day it is
// sent, so a day that has passed is left out here, by the board row's own rule (row.js ahead): today is still said.
//
// The page reads a plan to choose from its form's session, and a followed one from its plan file. Both are cut on a COPY,
// in the route's answer and nowhere else: what is stored keeps its day (the nightly wake and the plan's own rules read
// it), and so does what the server's other readers are handed (the page's picture is built from the stored plan). Only the
// day goes: the line on what the check looks at stays. Pure: no clock, no store, no network.

import { ahead } from './row.js';

/** A next check as the page is sent it: the same object, or a copy without its day once that day has passed. */
const saidOf = (nextCheck, todayEt) => (typeof nextCheck?.date === 'string' && ahead(nextCheck.date, todayEt) === null ? { ...nextCheck, date: null } : nextCheck);

/** A research form (sharedResearch/form.js formViewOf) as the plan's page is sent it. `todayEt`: the Eastern day of the read. */
export function pageFormOf(form, todayEt) {
  const stored = form?.fields?.nextCheck;
  const said = saidOf(stored, todayEt);
  return said === stored ? form : { ...form, fields: { ...form.fields, nextCheck: said } };
}

/**
 * A plan file as the plan's page is sent it: its own next check, and the one in its copy of the research. Both, because the
 * screen says the research's own when the plan's is missing (src/services/directionPlansService.js planPageOf).
 */
export function pagePlanOf(plan, todayEt) {
  const nextCheck = saidOf(plan?.nextCheck, todayEt);
  const research = pageFormOf(plan?.research, todayEt);
  return nextCheck === plan?.nextCheck && research === plan?.research ? plan : { ...plan, nextCheck, research };
}
