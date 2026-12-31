// api/_utils/directionPlans/lines.js
//
// EVERY LINE A PLAYER CAN READ FROM "PLANS FROM A DIRECTION" (session 1: the run; session 2: the tab's read and a row's
// words), in this one file, so the founder can reword any of them here and nowhere else. The founder approved the run's
// lines word for word on 23 Dec 2026, 8:50 AM CT (the Phase 0 report of 22 Dec, the rulings on it, section 5, and the
// rulings of 23 Dec, sections 2 and 3). Session 2 wrote nine more lines and the rule for a date's year after those
// rulings; the founder approved them as written on 23 Dec 2026, 2:43 PM CT. No line here waits for a yes.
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
// Code fills only what a function here takes: a count, a stock's label as the form shows it, a date or a stored figure.
// Nothing a player typed is ever put inside a line. Pure: no clock, no store, no network.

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
/**
 * The request does not fit: an operation, an id or an offered direction the server does not know. The founder's
 * line of 22 Dec ended "and try again."; the screen now puts its own "Try again" link beside every failure line (the
 * screens' addition of 23 Dec, point 5), so those words were cut and the rest is as approved.
 */
export const RUN_NOT_POSSIBLE = 'That is not possible right now. Reload the page.';
/**
 * A typed ticker the stock list does not hold (the form's own refusal, `not_on_list`): the fixed line (rulings of 23 Dec,
 * section 2, point 5). Nothing a player typed comes back inside a line of ours; the screen holds the word it sent.
 */
export const RUN_OFF_LIST = 'That ticker is not on the stock list, so it cannot be researched here.';
/** A server error on the tab's read or on one of the run's operations (the screens' addition of 23 Dec, point 5). */
export const RUN_SERVER_ERROR = 'Something went wrong with the research.';
/** Too many requests in a minute, on the tab's read or on one of the run's operations (the older line ends "and try again."). */
export const RUN_RATE_LIMITED = 'Too many requests in the last minute. Wait a moment.';

// ── a run that waits, or stopped ────────────────────────────────────────────

/** The month ends a run of which at least one plan has finished: no room for its next step, with nothing else of the run held open. */
export const RUN_STOPPED_MONTH = "This month's research is used up, so your agents stopped here. What they finished is kept.";
/**
 * The month ends a run of which no plan has finished, wherever it stopped it: its first look, the opening of its plans
 * (rulings of 23 Dec, section 3) or a plan's own step (the founder's ruling of 23 Dec 2026, question 2). Nothing had
 * finished, so "What they finished is kept" would be untrue.
 */
export const RUN_STOPPED_MONTH_NO_PLAN = "This month's research is used up, so your agents stopped before a plan was made.";
/** Nothing moved the run for seven days. */
export const RUN_STOPPED_WEEK = 'This direction was left unfinished for a week, so it was closed. What finished is kept.';
/** A pause that clears by itself: the app's daily ceiling, or the player's day of steps. */
export const RUN_PAUSED_TODAY = 'Research is paused for today. This direction can go on tomorrow.';
/** A pause with no known end: paid research is switched off, or its ledger could not be read. */
export const RUN_PAUSED = 'Research is paused right now. This direction is kept and can go on later.';
/** A start while paid research is switched off, or its ledger could not be read (research_paused): nothing was started. */
export const RUN_PAUSED_START = 'Research is paused right now, so this direction was not started. You can try again later.';

// ── a run that ended ────────────────────────────────────────────────────────

/** None of its plans finished, and its count came back (once a day). */
export const RUN_NONE_FINISHED_GIVEN_BACK = "None of the plans could be finished, so this direction does not count toward today's two.";
/** None of its plans finished; the day's give-back was already used. */
export const RUN_NONE_FINISHED = 'None of the plans could be finished.';
/**
 * Words nothing can be researched for, by the read's own kind (formRoute.js `noneKind`). The form's three lines say
 * "I" (formWords.js FORM_NONE_LINES, an examined file, untouched); a run says "your agents" (rulings of 23 Dec, section 3).
 */
export const RUN_NONE_LINES = Object.freeze({
  market_view: 'That is a view on the whole market. Name an area or a company and your agents can look for who gets paid.',
  too_loose: 'That is too wide to search honestly. Name an area, a product or a company.',
  not_research: 'Your agents can research an idea, an area or a stock. Say what you want to look at.',
});
/**
 * The first look of an idea found no company on the stock list (the founder's line of 30 Dec 2026). The form says the same
 * end in its own line, which stays where it is (formWords.js FORM_NO_LISTED_PAID, an examined file, untouched); a run says
 * this one. An area's own line ("None of this area's companies was found on the list.") is the form's for a run too.
 */
export const RUN_NO_LISTED_COMPANY = 'Your agents found no company on the stock list that fits this direction. Next time, try naming the area or the product behind it.';
/** The first look ended with no company to make a plan for (and the form's own "no company" line does not apply). */
export const RUN_NOTHING_FOUND = 'The research did not find a company to make a plan for.';
/**
 * The same ending, when the first look did find companies of the area and the screen names them (named.js): the founder's
 * words of 29 Dec 2026, by how many names stand under the line. Neither says that one of them gains.
 */
export const RUN_FOUND_SEVERAL = 'The research found companies in this direction, but did not make a plan for any of them.';
export const RUN_FOUND_ONE = 'The research found a company in this direction, but did not make a plan for it.';
/** The first look itself could not be finished (its steps failed, or its next step could not be run three times in a row). */
export const RUN_FIRST_LOOK_FAILED = 'The research could not finish its first look, so no plan was made.';
/** The player closed the direction (the older close) before a plan was made. */
export const RUN_CLOSED = 'This direction was closed before a plan was made.';

/** Some of its plans finished: `finished` of `of` (the wording for 2 of 3, and the same words for the other counts). */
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
 * the one with two plans ("the first 2"); with one plan it says "the first".
 */
export const runFewerLineOf = ({ found, opened, leftOut }) => `The research found ${companiesOf(found)}. What is left of this month's research covers ${plansOf(opened)}, so it is finishing ${opened === 1 ? 'the first' : `the first ${opened}`} and left ${leftOut} out.`;
/** On a company left out for money. */
export const RUN_LEFT_OUT = "Left out: this month's research did not cover it.";

// ── why a plan did not finish (the run's box) ───────────────────────────────

/** The plan ended with a part it needs not verified. */
export const PLAN_PART_MISSING = 'This plan could not be finished: a part of it could not be verified.';
/** The plan ended early: two of its steps failed, or failed steps used up its searches. */
export const PLAN_FAILED_TWICE = 'This plan could not be finished: the research failed twice on it.';
/** The run stopped for the month before this plan finished. */
export const PLAN_STOPPED_MONTH = "This plan was not finished: this month's research is used up.";
/** The run was closed after a week before this plan finished. */
export const PLAN_STOPPED_WEEK = 'This plan was not finished: the direction was left for a week, so it was closed.';
/** The plan's next step could not be run three times in a row (it died, its request failed, or it was refused), so the research left the plan as it is. */
export const PLAN_GAVE_UP = 'This plan could not be finished: the research could not go on with it.';
/** The player closed the plan (the older close) before it finished. */
export const PLAN_CLOSED = 'This plan was not finished: it was closed.';

// ── the event record (the run's fan-out hands these to ideaEvents/model.js; nothing copies them) ───

/** forms_opened (the record's new kind, written from session 2): the plans a direction opened, and how many the month left out. */
export const formsOpenedLineOf = ({ opened, leftOut }) => (leftOut > 0
  ? `The research opened ${plansOf(opened)} from your direction and left ${leftOut} out: this month's research did not cover it.`
  : `The research opened ${plansOf(opened)} from your direction.`);
/** stock_chosen, an idea a run moves: the agent chooses with no tap, so the entry is the research's (rulings answer 10). */
export const researchChoseLineOf = ({ label }) => `The research chose ${label}, the first company it found.`;

// ── the tab: no start is possible now (said before the tap) ─────────────────
//
// The tab's `blocked` says why before the player types (rulings of 22 Dec, section 4). Today's two used and the month
// used up read as the start's own refusals do (RUN_DAY_USED, RUN_MONTH_START). The two pauses need words of their own:
// the run's lines say "this direction", and before a tap there is none.

/** Paid research is switched off, or its ledger could not be read: no start now, with no known end. */
export const TAB_PAUSED = 'Research is paused right now. You can start a direction later.';
/** The app's daily ceiling is reached, or the player's own day of steps is used: no start until the next day. */
export const TAB_PAUSED_TODAY = 'Research is paused for today. You can start a direction tomorrow.';

// ── a row of the board (session 2) ──────────────────────────────────────────
//
// A row's words are labels and ready lines the screen draws as sent, in one object so that they are told apart from the
// sentences above: most are not sentences and end with no full stop. Dates are written month first ("Dec 30"), with the
// year only when the day is far from the day the row is read (yearTailOf). Nothing here calls the evidence level a score, a
// probability or odds; no model writes these words and none is printed into a model's prompt.

const MONTHS = Object.freeze(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']);
const WEEKDAYS = Object.freeze(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
/** A calendar day (YYYY-MM-DD) as its parts, or null when it is not one. */
function dayPartsOf(day) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(typeof day === 'string' ? day : '');
  if (!m) return null;
  const at = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12));
  if (at.getUTCFullYear() !== Number(m[1]) || at.getUTCMonth() !== Number(m[2]) - 1 || at.getUTCDate() !== Number(m[3])) return null;
  return { year: m[1], monthIndex: at.getUTCMonth(), month: MONTHS[at.getUTCMonth()], date: at.getUTCDate(), weekday: WEEKDAYS[at.getUTCDay()] };
}
/** A day is written without its year from this many months before the month of the read … */
export const YEARLESS_MONTHS_BACK = 5;
/** … to this many after it: twelve months in all, so a month and a date name one day only. */
export const YEARLESS_MONTHS_AHEAD = 6;
/**
 * The year rule (not a line). ", 2027" after a day, or nothing. The screens' contract writes next January with no year
 * in December ("Answer by Tue Jan 12"), so the year is left out for the twelve months around the read (five back, six
 * ahead) and written outside them. `today`: the Eastern day of the read; without one the year is always written.
 */
const yearTailOf = (parts, today) => {
  const t = /^(\d{4})-(\d{2})-\d{2}$/.exec(typeof today === 'string' ? today : '');
  if (!t) return `, ${parts.year}`;
  const months = (Number(parts.year) - Number(t[1])) * 12 + parts.monthIndex - (Number(t[2]) - 1);
  return months >= -YEARLESS_MONTHS_BACK && months <= YEARLESS_MONTHS_AHEAD ? '' : `, ${parts.year}`;
};

export const ROW = Object.freeze({
  /** "Dec 30" (or "Dec 30, 2027" read a year before); null when `day` is not a date. `today`: the Eastern day of the read. */
  dayOf: (day, today) => {
    const p = dayPartsOf(day);
    return p ? `${p.month} ${p.date}${yearTailOf(p, today)}` : null;
  },
  /** "Wed Dec 30" (or "Wed Dec 30, 2027"); null when `day` is not a date. */
  weekdayOf: (day, today) => {
    const p = dayPartsOf(day);
    return p ? `${p.weekday} ${p.month} ${p.date}${yearTailOf(p, today)}` : null;
  },
  /** The evidence level's three words, by its code. */
  evidence: Object.freeze({ thin: 'Thin', supported: 'Supported', well: 'Well supported' }),
  /** The counts a level never shows without (rulings of 22 Dec, answer 4 and section 5). */
  countsLineOf: ({ sources, within30, peers }) => `${sources} source${sources === 1 ? '' : 's'}, ${within30} from the last 30 days, ${peers} peer${peers === 1 ? '' : 's'}`,
  /**
   * HOW LONG TO FOLLOW A PLAN (the founder's lines of 30 Dec 2026, letter for letter), by where the plan's end comes
   * from (row.js SPAN_FROMS): the day in its test, the company's own next report, or three months after the day the plan
   * was made. `day`: the end day by dayOf, so with no weekday. Every row says one of the three until its day has passed.
   */
  followLineOf: Object.freeze({
    wrong_if_date: ({ day }) => `Follow until ${day}, when its test ends.`,
    next_report: ({ day }) => `Follow until its next report, expected ${day}.`,
    three_months: ({ day }) => `Follow until its next report, or ${day} at the latest.`,
  }),
  /** The sentence the plan's own page adds behind that line, and a card never shows. A test's day needs none. */
  followWhy: Object.freeze({ wrong_if_date: null, next_report: 'That is when new numbers come out.', three_months: 'Companies usually report every three months.' }),
  /**
   * The end day has passed (from the day after it). On a plan the player follows, both sentences; on a plan to choose
   * from, the first alone: nobody follows it, so there is nothing to keep or to stop.
   */
  followPassedLineOf: ({ day, followed }) => (followed ? `Its planned time ended ${day}. You can keep following it or stop.` : `Its planned time ended ${day}.`),
  /**
   * NO ROW SAYS THESE ANY MORE (how long to follow a plan, the plan thread's go of 30 Dec 2026, ruling 3: they stay in the
   * code, uncalled). The span's words by its group were the approved legend cut to a row's lane; `short` is the
   * archetype's, and no row ever had it.
   */
  span: Object.freeze({ short: 'About two weeks', medium: 'Up to three months', longer: 'More than three months' }),
  /** No end date (rulings of 22 Dec, answer 12 and section 5). Uncalled too: every row has an end now. */
  spanNoneLineOf: ({ nextCheck }) => (nextCheck ? `No end date yet. The next check is ${nextCheck}.` : 'No end date yet.'),
  /** Risk's word, by the third of the stock list its usual daily move ranks in. */
  risk: Object.freeze({ calm: 'Calm', average: 'Average', jumpy: 'Jumpy' }),
  /** A stock with no nightly prices, or none stored when its form finished (the contract, section 3). */
  riskNotKnown: 'Not known yet',
  /** The usual daily move, from the last stored night: `percent` is the figure as text ("1.8"). */
  usualMoveLineOf: ({ percent }) => `Usually moves ${percent} percent in a day`,
  /**
   * The line under the test (the contract, section 3): the test's own date, else this company's next report, else the next
   * check. The note under a plan's chart reads it (`answerBy`). The card and the top of the page say the next check alone,
   * once (`checkLine`: nextCheckLineOf), behind how long to follow the plan and its risk.
   */
  answerByLineOf: ({ day }) => `Answer by ${day}`,
  nextReportLineOf: ({ day }) => `Next report ${day}`,
  nextCheckLineOf: ({ day }) => `Next check ${day}`,
  /**
   * A followed plan's health, by its state (planChecks/model.js PLAN_HEALTH_STATES). Every plan is
   * `not_checked` until the plan check's job runs; the three other words are the screens' own, written here for that day.
   */
  health: Object.freeze({ not_checked: 'Not checked yet', holding: 'Holding', strained: 'Strained', broken: 'Broken' }),
  /** A plan the player stopped following: `day` is the day in words. */
  stoppedLineOf: ({ day }) => `You stopped following it on ${day}`,
  /** A plan that ended any other way (none does in this build). */
  endedLineOf: ({ day }) => `It ended on ${day}`,
});

// ── a refusal's line, by its code ───────────────────────────────────────────

/**
 * The run's own line for a refusal one of its operations can meet, or null (the server's line for that code stands).
 * `extra` is the refusal's own (`reason` for a ticker off the list; the word typed is never read).
 */
export function runRefusalLineOf(code, extra = {}) {
  if (code === 'daily_limit') return RUN_DAY_USED;
  if (code === 'run_in_flight') return RUN_IN_FLIGHT;
  if (code === 'month_limit') return RUN_MONTH_START;
  // a run's operation is refused as paused only at a start (an advance keeps its steps' refusals to itself)
  if (code === 'research_paused') return RUN_PAUSED_START;
  if (code === 'invalid_request' && extra?.reason === 'not_on_list') return RUN_OFF_LIST;
  if (code === 'server_error') return RUN_SERVER_ERROR;
  if (code === 'rate_limited') return RUN_RATE_LIMITED;
  if (code === 'invalid_request' || code === 'invalid_intent' || code === 'run_not_found' || code === 'offer_unknown') return RUN_NOT_POSSIBLE;
  return null;
}

/** "Try again" at a line's end: the screen puts its own link beside every failure line of the tab and of the run. */
const TRY_AGAIN_TAIL = /\btry again\.?$/i;

/**
 * The line a failure of the Plans tab's read or of one of the run's operations is answered with (session 2; the
 * screens' addition of 23 Dec 2026, point 5): the run's own line for the code (above), else the server's line for it
 * (`line`); and where that line would end with "Try again", the plain server-error line. The route hands this to
 * sendSharedResearchError, so a refusal, a record's refusal and a thrown error are all answered through it.
 */
export function runFailureLineOf(code, line, extra = {}) {
  return runRefusalLineOf(code, extra) ?? (TRY_AGAIN_TAIL.test(String(line ?? '')) ? RUN_SERVER_ERROR : line);
}
