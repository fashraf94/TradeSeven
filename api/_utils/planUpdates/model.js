// api/_utils/planUpdates/model.js
//
// Beta task 3.3, the update panel — ITS CODES, in one place. Pure: no store, no clock, no import. The panel's answer is
// codes, days and stored lines; the words a player reads for a code are the screens' (the hub's copy, session 3), on the
// founder's approved lines. Nothing here is a sentence.
//
// Three lists below are COPIES of another task's own list (the check's five results, the plan's health states, the wake
// reasons). This folder's pure files load nothing of the check but its lines, so the lists are written again here and
// model.test.js holds each equal to its source, name for name.

/** The version of the panel's answer: a screen can tell which shape it was sent. */
export const PANEL_VERSION = 'update-panel/2';

/** The check's five results (planChecks/model.js CHECK_RESULTS). */
export const CHECK_RESULTS = Object.freeze(['quiet', 'read_through', 'strained', 'wrong_if', 'data_gap']);
/** A followed plan's health (planChecks/model.js PLAN_HEALTH_STATES). */
export const HEALTH_STATES = Object.freeze(['not_checked', 'holding', 'strained', 'broken']);
/** What can wake a check (planWakes/model.js WAKE_REASONS). */
export const WAKE_REASONS = Object.freeze(['check_date', 'earnings_own', 'earnings_peer', 'request', 'unusual_move']);
/** The reason of a check that came on its own date. A check woken WITHOUT it came early; one woken with it and another reason was due that night. */
export const WAKE_ON_DATE = 'check_date';
/** The reason of a check a price move woke: the only one "why now" is said for. */
export const WAKE_BY_MOVE = 'unusual_move';

/**
 * The row's "last check" state, and the panel's (part C). From the PLAN'S OWN `lastCheck`, `health` and `status`, never
 * from the newest update: a check can run and store no update (a strained plan's quiet check).
 *   not_checked   no check has run on this plan
 *   quiet         the last check found nothing
 *   read_through  the last check found something to read
 *   strained      the plan is strained: the player's call
 *   gap           the last check could not read everything
 *   ended         the plan has ended (by its own test, or the player stopped following it)
 */
export const CHECK_STATES = Object.freeze(['not_checked', 'quiet', 'read_through', 'strained', 'gap', 'ended']);

/**
 * The head's one fixed line, by code (the plan thread's ruling of 24 Dec 2026: "Code chooses one fixed line from the
 * check's result and the two parts' states"). `_open`: at least one part of the idea still has no source.
 *   not_checked   no check yet
 *   silent        the plan's last check stored no update (nothing new to tell)
 *   ended         the player stopped following, or the plan ended with no update of its end to show
 *   wrong_if      the last check ended the plan by its own test
 *   quiet, read_through, strained, data_gap, each alone or with `_open`
 *   unreadable    the plan's stored check is not one this build can read: nothing is said
 */
export const HEAD_CODES = Object.freeze([
  'not_checked', 'silent', 'ended', 'wrong_if',
  'quiet', 'quiet_open', 'read_through', 'read_through_open', 'strained', 'strained_open', 'data_gap', 'data_gap_open',
  'unreadable',
]);
/** The results whose head line has an `_open` form. */
export const HEAD_WITH_PARTS = Object.freeze(['quiet', 'read_through', 'strained', 'data_gap']);

/**
 * A part of the idea and its source's state, as the plan's saved research holds it (directionPlans/evidence.js premiseOf
 * and linkOf). A part is OPEN when no source shows it: the premise `not_shown` or `unconfirmed` (it stands as the
 * player's own observation), the link `not_supported`. A premise whose source is old (`stale`) has a source: it is not
 * open. `not_applicable` is not a part: it is not drawn.
 */
export const PART_OPEN = Object.freeze({ premise: Object.freeze(['not_shown', 'unconfirmed']), link: Object.freeze(['not_supported']) });
export const PART_NOT_APPLICABLE = 'not_applicable';

/** The player's answers to an update (ideaEvents/model.js `update_answered`), and their marks (`player_marked`). */
export const ANSWERS = Object.freeze({ keep: 'keep', again: 'check_again', stop: 'stop' });
export const MARKS = Object.freeze(['useful', 'not_useful']);
/** The panel's operations, as the route's `panel` action names them. */
export const PANEL_OPS = Object.freeze(['keep', 'again', 'mark', 'stop']);
/** The option code puts first, by the row's state (answer 15: a data gap puts Keep first, as a quiet check does). A strained plan, and one not checked yet, have none. */
export const KEEP_FIRST_STATES = Object.freeze(['quiet', 'read_through', 'gap']);

/** How many earlier checks the panel lists under the newest (answer 13: the short list, not the link). */
export const EARLIER_MAX = 5;

/**
 * The price since following (part E): why it is not shown.
 *   split_since      the stock, or its sector fund, split since the player followed: withheld
 *   split_not_known  a night since then has no split answer for one of the two, so "no split" cannot be said: withheld
 *   no_price         no stored nightly price for the stock on the day the count starts from
 *   starts_later     no stored night after the follow yet: nothing to state
 *   not_read         the prices could not be read this time
 */
export const PRICE_WITHHELD = Object.freeze(['split_since', 'split_not_known', 'no_price', 'starts_later', 'not_read']);
/** Why the sector fund's percent is left out beside the stock's: the stock has no sector fund, or the fund has no stored price on one of the two days. */
export const FUND_LEFT_OUT = Object.freeze(['no_fund', 'no_price']);

/** The third question (the scan's read): a read, no pattern for this player (and which of the two reasons), or not read this time. */
export const SCAN_STATES = Object.freeze(['read', 'no_pattern', 'not_read']);
export const NO_PATTERN_WHY = Object.freeze(['no_archetype', 'no_family']);

/** What a request for another check came to (planWakes/requests.js, said as the panel's states). */
export const REQUEST_STATES = Object.freeze(['sent', 'open', 'too_soon', 'off', 'ended']);

/** How many of a plan's updates one panel reads from the updates' reader: the most it returns. The query reads all of them either way. */
export const UPDATES_READ = 50;

// ── the plan's calendar (monitoring in tabs, the server half, Part B; calendar.js) ──
/** How many months the calendar reaches back, and ahead. */
export const CALENDAR_MONTHS = 3;
/**
 * What a day of the calendar is, in the order one day's rows are sent:
 *   plan      the plan's own: CALENDAR_PLAN_CODES
 *   company   a report of the plan's own stock (`report`)
 *   around    a report of a related company the plan kept (`report`)
 *   economy   ECONOMY_CODES
 *   closed    the market is closed all day: the holiday's code (holidays.js)
 */
export const CALENDAR_KINDS = Object.freeze(['plan', 'company', 'around', 'economy', 'closed']);
/** The plan's own days: followed, a stored check's night by its result, the plan's test's own day, the next check, the end. */
export const CALENDAR_PLAN_CODES = Object.freeze(['followed', ...CHECK_RESULTS.map((r) => `check_${r}`), 'test_day', 'next_check', 'ended']);
/** The three kinds of economic news shown, by the macro calendar's own category: the Fed's rate decision, the jobs report, consumer prices. */
export const ECONOMY_CODES = Object.freeze({ FOMC: 'fed_decision', NFP: 'jobs_report', CPI: 'consumer_prices' });
/** Which read the report dates rest on: the nightly job's, the plan's own research's, or some of each. */
export const REPORTS_BY = Object.freeze(['nightly', 'research', 'both']);
/** Why a company has no report on any day shown: none is listed; its dates were not read, or the read no longer reaches today; the vendor's calendar cannot be asked for it. */
export const NO_DATE_WHY = Object.freeze(['none', 'not_read', 'not_covered']);
/** A report later than this many market days after today is sent as expected. */
export const EXPECTED_AFTER_SESSIONS = 15;
/** How far the plan's own research read the report calendar, in market days (src/constants/sharedResearch.js FORM_EARNINGS_LOOKAHEAD_SESSIONS). */
export const RESEARCH_AHEAD_SESSIONS = 15;
/** The stocks the vendor's calendar cannot be asked for: a COPY of the nightly job's list (planWakes/earnings.js), held equal by calendar.test.js. */
export const NOT_COVERED_SYMBOLS = Object.freeze(['GEF-B', 'MKC-V', 'HEI-A']);

// ── the sources behind the evidence level, and the stock's industry (Part C; sources.js, panel.js) ──
/** The parts of the idea a source can be cited for, in the order the research cites them. */
export const SOURCE_PARTS = Object.freeze(['premise', 'company', 'link', 'fact', 'wrong_if', 'question', 'peers']);
/** The evidence levels as stored with the finished research: a COPY of directionPlans/evidence.js, held equal by model.test.js. */
export const EVIDENCE_LEVELS = Object.freeze(['thin', 'supported', 'well']);
/** Which stock list a company's industry comes from: the game's own, or the wider research list. */
export const INDUSTRY_LISTS = Object.freeze(['game', 'research']);

// ── the agent's notes, one page a week (Part D; notes.js) ──
/** The most weeks shown. */
export const NOTE_WEEKS = 14;
/** What a drawn day of a week holds, the first of these when it holds more: the calendar's own codes for the plan's days, or a day the market is closed. */
export const NOTE_DAY_CODES = Object.freeze(['ended', 'followed', ...CHECK_RESULTS.map((r) => `check_${r}`), 'closed']);
/** What a week's page is written by, the first of these that fits. */
export const NOTE_CODES = Object.freeze(['ended', 'strained', 'touched', 'picked', 'gap', 'quiet', 'no_check']);
/** What the player did: followed the plan, an answer to an update, or a mark on one. */
export const NOTE_ACTS = Object.freeze(['followed', ...Object.values(ANSWERS), ...MARKS]);
/** How many of the newest updates have the player's answers read (the plan thread's rulings of 25 Dec 2026, addition 2). */
export const ANSWERS_READ = 12;

/**
 * The one new refusal of the panel's answers: the update asked about is not one of the player's own on this plan, or is
 * one this build cannot answer. A missing update and another player's answer alike. (Every other refusal is the plan
 * store's own: invalid_request, plan_not_found, plan_stale.)
 */
export const UPDATE_NOT_FOUND = 'update_not_found';

/**
 * The lines of the two event kinds the panel writes are APPROVED since December 28, 2026 (lines.js LINES_STATUS); one that
 * changes is a draft again. The folder's guard holds this beside the check's switch: the check cannot be on while a line
 * waits for the founder. An update comes from a check alone: before the first one there is none to answer, and no entry.
 */
export const LINES_STATUSES = Object.freeze(['draft', 'approved']);
