// api/_utils/directionPlans/lines.js
//
// EVERY LINE A PLAYER CAN READ FROM "PLANS FROM A DIRECTION" (session 1: the run), in this one file, so the founder can
// reword any of them here and nowhere else. The founder approves each line (the Phase 0 report of 22 Dec 2026 and the
// rulings on it, section 5); a line marked DRAFT was written by the build after those rulings and waits for a yes.
//
// The rules every line here keeps, each held from its own source (rules.test.js beside this file, and the server copy's
// guard):
//   - the research form's word rules (form.js wordsFailOf: no forecast, no confidence word, no price);
//   - its relative-date rule (formWords.js FORM_RELATIVE_DATE), but for the day's own lines, which the rulings wrote
//     with "today" and "tomorrow": those four are sent only while their day lasts, and none is ever stored;
//   - the server copy's banned list (sharedResearch/copy.guard.test.js, which reads this file);
//   - the tab's own words (rulings section 5): no line says "your form", "investigation" or "research steps";
//   - a line never calls anything a score, a probability or odds, and carries no cost.
//
// Code fills only what a function here takes: a count, a stock's label as the form shows it, or the word the player
// typed. Pure: no clock, no store, no network.

const plansOf = (n) => `${n} plan${n === 1 ? '' : 's'}`;
const companiesOf = (n) => `${n} compan${n === 1 ? 'y' : 'ies'}`;

// ── the day ─────────────────────────────────────────────────────────────────

/** A start past today's two (daily_limit). */
export const RUN_DAY_USED = "You have used today's two directions. You can start another tomorrow. Your plans are kept.";
/** On the start the give-back let in: an earlier one today ended with no finished plan. */
export const RUN_DAY_GIVEN_BACK = 'An earlier direction today ended with no finished plan, so it was not counted. This is your last one today.';

// ── a start that is refused ─────────────────────────────────────────────────

/** A second start while one is in flight (run_in_flight). */
export const RUN_IN_FLIGHT = 'Your agents are still working on your last direction. You can start another when they finish.';
/** The month cannot cover a start: one plan and a first look (month_limit, before anything is counted). */
export const RUN_MONTH_START = "This month's research is used up. You can start again on the first day of next month. Your plans are kept.";
/** The request does not fit: an operation, an id or an offered direction the server does not know. */
export const RUN_NOT_POSSIBLE = 'That is not possible right now. Reload the page and try again.';
/** DRAFT. A typed ticker the stock list does not hold (the form's own refusal, `not_on_list`): `word` is what the player typed. */
export const runOffListLineOf = ({ word }) => `${word} is not on the stock list, so it cannot be researched here.`;

// ── a run that waits, or stopped ────────────────────────────────────────────

/** The month ends a run: no room for its next step, with nothing else of the run held open. */
export const RUN_STOPPED_MONTH = "This month's research is used up, so your agents stopped here. What they finished is kept.";
/** Nothing moved the run for seven days. */
export const RUN_STOPPED_WEEK = 'This direction was left unfinished for a week, so it was closed. What finished is kept.';
/** A pause that clears by itself: the app's daily ceiling, or the player's day of steps. */
export const RUN_PAUSED_TODAY = 'Research is paused for today. This direction can go on tomorrow.';
/** DRAFT. A pause with no known end: paid research is switched off, or its ledger could not be read. */
export const RUN_PAUSED = 'Research is paused right now. This direction is kept and can go on later.';
/** DRAFT. A start while paid research is switched off, or its ledger could not be read (research_paused): nothing was started. */
export const RUN_PAUSED_START = 'Research is paused right now, so this direction was not started. You can try again later.';

// ── a run that ended ────────────────────────────────────────────────────────

/** None of its plans finished, and its count came back (once a day). */
export const RUN_NONE_FINISHED_GIVEN_BACK = "None of the plans could be finished, so this direction does not count toward today's two.";
/** None of its plans finished; the day's give-back was already used. */
export const RUN_NONE_FINISHED = 'None of the plans could be finished.';
/** DRAFT. The first look ended with no company to make a plan for (and the form's own "no company" line does not apply). */
export const RUN_NOTHING_FOUND = 'The research did not find a company to make a plan for.';
/** DRAFT. The first look itself could not be finished (its steps failed, or its next step could not be run three times in a row). */
export const RUN_FIRST_LOOK_FAILED = 'The research could not finish its first look, so no plan was made.';
/** DRAFT. The player closed the direction (the older close) before a plan was made. */
export const RUN_CLOSED = 'This direction was closed before a plan was made.';

/** Some of its plans finished: `finished` of `of` (2 of 3 is the approved wording; the other counts are DRAFT). */
export const runSomeFinishedLineOf = ({ finished, of }) => {
  const rest = of - finished;
  const tail = of === 3 && rest === 1 ? 'The third could not be finished.' : rest === 1 ? 'The other could not be finished.' : `The other ${rest} could not be finished.`;
  return `${finished} of ${of} plans ${finished === 1 ? 'is' : 'are'} finished. ${tail}`;
};

// ── the companies the research found ────────────────────────────────────────

/** A direction with one company. */
export const RUN_FAN_ONE = 'The research found one company in this direction and is finishing its plan.';
/** A direction with two or three companies, a plan for each. */
export const runFanAllLineOf = ({ found }) => `The research found ${found} companies in this direction and is finishing a plan for each.`;

/**
 * Fewer plans than companies, for money: `found` companies, `opened` plans, `leftOut` left out. The approved wording is
 * the one with two plans ("the first 2"); with one plan it says "the first" (DRAFT).
 */
export const runFewerLineOf = ({ found, opened, leftOut }) => `The research found ${companiesOf(found)}. What is left of this month's research covers ${plansOf(opened)}, so it is finishing ${opened === 1 ? 'the first' : `the first ${opened}`} and left ${leftOut} out.`;
/** On a company left out for money. */
export const RUN_LEFT_OUT = "Left out: this month's research did not cover it.";

// ── why a plan did not finish (the run's box) ───────────────────────────────

/** DRAFT. The plan ended with a part it needs not verified. */
export const PLAN_PART_MISSING = 'This plan could not be finished: a part of it could not be verified.';
/** DRAFT. The plan ended early: two of its steps failed, or failed steps used up its searches. */
export const PLAN_FAILED_TWICE = 'This plan could not be finished: the research failed twice on it.';
/** DRAFT. The run stopped for the month before this plan finished. */
export const PLAN_STOPPED_MONTH = "This plan was not finished: this month's research is used up.";
/** DRAFT. The run was closed after a week before this plan finished. */
export const PLAN_STOPPED_WEEK = 'This plan was not finished: the direction was left for a week, so it was closed.';
/** DRAFT. The plan's next step could not be run three times in a row (it died, its request failed, or it was refused), so the research left the plan as it is. */
export const PLAN_GAVE_UP = 'This plan could not be finished: the research could not go on with it.';
/** DRAFT. The player closed the plan (the older close) before it finished. */
export const PLAN_CLOSED = 'This plan was not finished: it was closed.';

// ── the event record (ideaEvents/model.js calls these, never copies them) ───

/** forms_opened (the record's new kind, written from session 2): the plans a direction opened, and how many the month left out. */
export const formsOpenedLineOf = ({ opened, leftOut }) => (leftOut > 0
  ? `The research opened ${plansOf(opened)} from your direction and left ${leftOut} out: this month's research did not cover it.`
  : `The research opened ${plansOf(opened)} from your direction.`);
/** stock_chosen, an idea a run moves: the agent chooses with no tap, so the entry is the research's (rulings answer 10). */
export const researchChoseLineOf = ({ label }) => `The research chose ${label}, the first company it found.`;

// ── a refusal's line, by its code ───────────────────────────────────────────

/**
 * The run's own line for a refusal one of its operations can meet, or null (the server's line for that code stands).
 * `extra` is the refusal's own (`reason` and `word` for a ticker off the list).
 */
export function runRefusalLineOf(code, extra = {}) {
  if (code === 'daily_limit') return RUN_DAY_USED;
  if (code === 'run_in_flight') return RUN_IN_FLIGHT;
  if (code === 'month_limit') return RUN_MONTH_START;
  // a run's operation is refused as paused only at a start (an advance keeps its steps' refusals to itself)
  if (code === 'research_paused') return RUN_PAUSED_START;
  if (code === 'invalid_request' && extra?.reason === 'not_on_list' && typeof extra.word === 'string' && extra.word) return runOffListLineOf({ word: extra.word });
  if (code === 'invalid_request' || code === 'invalid_intent' || code === 'run_not_found' || code === 'offer_unknown') return RUN_NOT_POSSIBLE;
  return null;
}
