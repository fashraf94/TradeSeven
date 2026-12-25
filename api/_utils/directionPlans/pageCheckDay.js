// api/_utils/directionPlans/pageCheckDay.js
//
// THE NEXT CHECK'S DAY ON A PLAN'S OWN PAGE (the groundwork of the onboarding guide, 24 Dec 2026, item 5: "A passed check
// day is never printed"). A plan can wait on the board for seven days, and its first check day counts from the day its
// research finished, so the day can have passed before anybody follows the plan. The page's Dates tab draws the day it is
// sent, so a day that has passed is left out here, by the board row's own rule (row.js ahead): today is still said.
//
// The page reads a plan to choose from its form's session, a followed one from its plan file, and the chart of either from
// its picture. All three are cut on a COPY, in the route's answer and nowhere else: what is stored keeps its day (the
// nightly wake and the plan's own rules read it), and the picture is still built from what is stored. Only the day goes:
// the line on what the check looks at stays. Pure: no clock, no store, no network.

import { ahead } from './row.js';

const passed = (date, todayEt) => typeof date === 'string' && ahead(date, todayEt) === null;

/** A next check as the page is sent it: the same object, or a copy without its day once that day has passed. */
const saidOf = (nextCheck, todayEt) => (passed(nextCheck?.date, todayEt) ? { ...nextCheck, date: null } : nextCheck);

/** A research form (sharedResearch/form.js formViewOf) as the plan's page is sent it. `todayEt`: the Eastern day of the read. */
export function pageFormOf(form, todayEt) {
  const stored = form?.fields?.nextCheck;
  const said = saidOf(stored, todayEt);
  return said === stored ? form : { ...form, fields: { ...form.fields, nextCheck: said } };
}

/** The one field a plan keeps for the server alone: the archetype it was followed with, which the pattern's replay reads (ideaPlans/model.js). */
const NOT_SENT = 'archetype';

/**
 * A plan file as the plan's page is sent it: its own next check, and the one in its copy of the research. Both, because the
 * screen says the research's own when the plan's is missing (src/services/directionPlansService.js planPageOf). The
 * archetype it was followed with stays here: every answer that holds a plan whole comes through this function.
 */
export function pagePlanOf(plan, todayEt) {
  const nextCheck = saidOf(plan?.nextCheck, todayEt);
  const research = pageFormOf(plan?.research, todayEt);
  const said = nextCheck === plan?.nextCheck && research === plan?.research ? plan : { ...plan, nextCheck, research };
  return said && Object.hasOwn(said, NOT_SENT) ? Object.fromEntries(Object.entries(said).filter(([name]) => name !== NOT_SENT)) : said;
}

/** The picture's two marks of a day to come, as it says each when it has none: its own reasons, held to them by its own route test. */
const NO_MARK = Object.freeze({ nextCheck: { date: null, why: 'not_stored' }, nextReport: { date: null, symbol: null, why: 'no_report_stored' } });

/**
 * A plan's picture as the plan's page is sent it: its marks for the next check and for the next earnings report. The picture
 * measures both from its own night, which is stored the next morning or later, so a day can be after that night and have
 * passed by now. The page prints the report's day, in the Dates tab and on the card of what could go wrong, and for a check
 * that waits on a report that is the check day itself.
 */
export function pagePictureOf(picture, todayEt) {
  const gone = Object.keys(NO_MARK).filter((mark) => passed(picture?.plan?.[mark]?.date, todayEt));
  return gone.length === 0 ? picture : { ...picture, plan: { ...picture.plan, ...Object.fromEntries(gone.map((mark) => [mark, { ...NO_MARK[mark] }])) } };
}

/**
 * The pattern's replay as the screen is sent it (the picture's own replay.js): the picture in it is of the night the plan came in, so
 * its marks are the oldest there are, and are cut as any picture's.
 */
export function pageReplayOf(replay, todayEt) {
  const picture = pagePictureOf(replay?.then?.picture, todayEt);
  return picture === replay?.then?.picture ? replay : { ...replay, then: { ...replay.then, picture } };
}
