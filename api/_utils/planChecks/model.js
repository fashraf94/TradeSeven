// api/_utils/planChecks/model.js
//
// Beta task 3.2, session 1 (the plan thread's rulings of 22 Dec 2026) — THE CHECK ON A FOLLOWED PLAN: its names, its
// limits and its ids. Pure: no clock, no store, no network. The check itself is check.js; what code decides without a
// model is free.js; what a paid step is handed and what is checked on its answer is paid.js; the lines a player can
// read are lines.js.
//
// A check answers the open wakes of one plan on one night (planWakes/). It ends in one of five results, the names the
// event record already reserves for `check_ran` (ideaEvents/model.js; model.test.js holds the two lists equal):
//
//   quiet         nothing new bears on the plan's reason or its wrong-if
//   read_through  a new item bears on the reason and does not go against it
//   strained      a new item goes against the reason; or the model believes a `news` or `figure` wrong-if was met; or
//                 the day of a `date` wrong-if has passed (code says that once)
//   wrong_if      code found the `price` wrong-if met: the only result that ends a plan
//   data_gap      something the check needed could not be read, and nothing stronger was found
//
// When more than one applies the first of CHECK_RESULT_ORDER wins (ruling 7); every gap is listed whatever the result.
//
// The plan's health (ruling 14): `not_checked` until a first check, then `holding`, `strained` or `broken`. The plan
// model takes this list in session 2 (ruling 18); until then it lives here and nothing writes it to a plan.

import { createHash } from 'node:crypto';

export const PLAN_CHECK_RULE_VERSION = 'plan-check/1';
export const CHECK_SCHEMA_ID = 'fantasytrades.check/1';
export const UPDATE_SCHEMA_ID = 'fantasytrades.update/1';

export const CHECK_RESULTS = Object.freeze(['quiet', 'read_through', 'strained', 'wrong_if', 'data_gap']);
/** The strongest first: a check that finds two keeps the earlier one (ruling 7). */
export const CHECK_RESULT_ORDER = Object.freeze(['wrong_if', 'strained', 'data_gap', 'read_through', 'quiet']);
export const PLAN_HEALTH_STATES = Object.freeze(['not_checked', 'holding', 'strained', 'broken']);
/** Who ends a plan here, and why (ruling 14): code, on the price wrong-if. Nothing else in this folder ends a plan. */
export const ENDED_BY_CODE = 'code';
export const ENDED_REASON_PRICE = 'wrong_if_price';

/** Checks in a row with no new strained result that return a strained plan to `holding` (ruling 2). */
export const CALM_CHECKS_TO_HOLDING = 5;
/** A strained plan's first checks that may all pay; after them the paid step runs on every second check (21 Dec). */
export const STRAINED_PAID_EVERY_CHECK = 3;
/** Checks in a row that a gap may bring forward to the next session; after them the plan's own schedule (ruling 8). */
export const GAP_FORWARD_MAX = 3;
/**
 * Paid readings in a row that may fail on the same new thing; after them the thing is not handed to a paid step again
 * (ruling 11 on session 1). The same three as a gap's brought-forward checks: a reading that fails is tried on each.
 */
export const READING_FAILED_MAX = GAP_FORWARD_MAX;

/** The most new things step one is handed (the newest), and the most flagged things step two reads (the newest). */
export const STEP_ONE_MAX_ITEMS = 20;
export const STEP_TWO_MAX_ITEMS = 3;
/** An item's body: under the least it is read as no text; past the most it is cut at a word break. */
export const BODY_MIN_CHARS = 200;
export const BODY_MAX_CHARS = 8000;
export const TITLE_MAX_CHARS = 300;
/** One quote an item, at most this long, stored or shown (ruling 4). */
export const QUOTE_MAX_CHARS = 200;
/** A quote shorter than this shows nothing (a single letter is "in the text" of anything): it is refused. */
export const QUOTE_MIN_CHARS = 10;
/** The model's one sentence for the player. */
export const LINE_MAX_CHARS = 240;
/** `monitor` entries a plan's "what we know" keeps (ruling 11); the oldest leaves when one more joins. */
export const KNOWN_MONITOR_MAX = 12;
/** Items an update shows when the check could not read them (ruling 7's addition): the newest. */
export const UPDATE_ITEMS_MAX = 5;
export const SEEN_NEWS_MAX = 300;
export const SEEN_REPORTS_MAX = 60;
export const SEEN_MOVES_MAX = 60;
/** The most things one check gives up reading (ruling 11 on session 1): each is shown as an item, so no more than an update shows. */
export const GIVEN_UP_SHOWN_MAX = UPDATE_ITEMS_MAX;
/** The most things whose failed readings are counted from one check to the next; past it the oldest counts go first. */
export const UNREAD_MAX = 60;
/** The market, for the three moves side by side (addition 2). */
export const MARKET_SYMBOL = 'SPY';
/** The largest request a paid step may send, in bytes (the reservation's input ceiling is set from it, session 2). */
export const STEP_ONE_MAX_BYTES = 8_000;
export const STEP_TWO_MAX_BYTES = 30_000;
export const STEP_ONE_OUTPUT_TOKENS = 300;
export const STEP_TWO_OUTPUT_TOKENS = 600;

/** The wake reasons a check may be handed. `unusual_move` is task 3.1's reserved reason, lifted by rule plan-wake/2. */
export const WAKE_REASONS = Object.freeze(['check_date', 'earnings_own', 'earnings_peer', 'request', 'unusual_move']);

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
export const isIsoDay = (s) => typeof s === 'string' && ISO_DAY.test(s) && Number.isFinite(Date.parse(`${s}T12:00:00.000Z`));
export const hasText = (s) => typeof s === 'string' && s.trim().length > 0;
export const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
export const isPos = (n) => typeof n === 'number' && Number.isFinite(n) && n > 0;
export const sha256 = (text) => createHash('sha256').update(String(text), 'utf8').digest('hex');

/** One plan and one night have one check: its id is made from the two, so a check run twice is the same check. */
export function checkIdOf({ planId, night }) {
  if (!hasText(planId) || !isIsoDay(night)) throw new TypeError('checkIdOf needs the plan\'s id and the night');
  return sha256(JSON.stringify([CHECK_SCHEMA_ID, planId, night]));
}

/** The player's update of a check: one a check at most, its id made from the check's. */
export function updateIdOf(checkId) {
  if (!hasText(checkId)) throw new TypeError('updateIdOf needs the check\'s id');
  return sha256(JSON.stringify([UPDATE_SCHEMA_ID, checkId]));
}

/** A report's name: its symbol, its period and its date. A report moved to a new date is a new report (F-1's duty). */
export const reportIdOf = ({ symbol, period, date }) => `${symbol}|${isIsoDay(period) ? period : ''}|${date}`;

// ── session 2 (the go of 23 Dec 2026): the two stores, the job's claim on a check, and its money ──

/**
 * The check's whole record, one document a plan and a night, at its check's id: written only by the nightly job
 * (store.js), never read by a player's route. While the job works on it, it also holds the job's claim and the paid
 * steps' reservations, so a second run, or a run after a crash, pays for nothing twice.
 */
export const IDEA_CHECKS_COLLECTION = 'ideaChecks';
/** What a player may read of a check: one document a check at most, at its update's id. Written only by the job. */
export const IDEA_UPDATES_COLLECTION = 'ideaUpdates';
export const CHECK_RUN_SCHEMA_ID = 'fantasytrades.checkRun/1';
/** A stored check: being worked on, or finished (its result applied to the plan, or said why not). */
export const CHECK_STATES = Object.freeze(['running', 'done']);
/**
 * Why a finished check changed nothing on its plan, by code. Its money is settled all the same, and its wakes are left
 * as they are: the wake job withdraws an ended plan's, and any other gets the next night's check.
 *   plan_gone, plan_ended   the plan was removed, or stopped, while the check ran
 *   plan_changed            the plan's revision moved while the check ran (rule: still the revision)
 *   not_admitted            the player is no longer admitted (an unfinished check taken over after the admission ended)
 *   no_wakes_left           every wake it answered was closed or withdrawn meanwhile
 *   night_already_checked   a later check of the plan was applied before this one finished
 */
export const CHECK_NOT_APPLIED_CODES = Object.freeze(['plan_gone', 'plan_ended', 'plan_changed', 'not_admitted', 'no_wakes_left', 'night_already_checked']);
/**
 * A claim older than this was a run's that has ended (the job runs at most 300 seconds): the next run may take the check
 * over. A younger claim is another run at work, and the check is left to it.
 */
export const CLAIM_STALE_MS = 330_000;
/** The ledger's line every paid step of a check is set aside on (rule 6). */
export const CHECK_SPEND_LINE = 'monitoring';
export const CHECK_STEPS = Object.freeze(['one', 'two']);
const OP_ID_SCHEMA = 'checkSpend/1';

/** One paid step's ledger id: from the check's id and the step, so the same step of the same check is the same operation. */
export function checkOpIdOf({ checkId, step }) {
  if (!hasText(checkId) || !CHECK_STEPS.includes(step)) throw new TypeError('checkOpIdOf needs the check\'s id and the step');
  return `check-${sha256(JSON.stringify([OP_ID_SCHEMA, checkId, step]))}`;
}

/**
 * The one word that may stand beside why a sentence was removed (the round after the Gate B sitting, 25 Dec 2026,
 * section 4): a CLOSED LIST, worked out at the moment of refusal, so the counts say what kind of fault it was. A reason
 * that is not here has none.
 *   invisible_character      the first such character: a line break, by what stands after it and its white space (a letter
 *                            or a figure, or anything else); a tab; a separator of lines or of paragraphs; a mark that is
 *                            drawn as nothing and hides a word (the last two since 29 Dec 2026); or any other
 *   stray_tail               always `other`: since 27 Dec 2026 a tail made only of the answer's own ending is dropped and
 *                            not refused (DROPPED_CATEGORIES), so what is refused holds something else
 *   more_than_one_sentence   the word before the end mark: at most four letters and a capital first, or any other
 */
export const REMOVED_CATEGORIES = Object.freeze({
  invisible_character: Object.freeze(['line_break_then_word', 'line_break_then_other', 'tab', 'line_separator', 'mark_in_word', 'other']),
  stray_tail: Object.freeze(['other']),
  more_than_one_sentence: Object.freeze(['after_short_capital_word', 'other']),
});
/** What a removed sentence leaves behind (ruling 10): why, its category when the reason has one, how long, and a hash. Never the text. */
export const removedOf = (code, text, category = null) => ({
  code, ...(Object.hasOwn(REMOVED_CATEGORIES, code) && REMOVED_CATEGORIES[code].includes(category) ? { category } : {}),
  length: String(text ?? '').length, hash: sha256(String(text ?? '')),
});

/** What stands on the record of a sentence whose answer ended inside it: the end of the answer was dropped (27 Dec 2026). */
export const TAIL_DROPPED = 'tail_dropped';
/**
 * What was dropped, a CLOSED LIST: only closing marks and white space; any backtick among them; or, whatever the marks, a
 * line break that stood before the first of them.
 */
export const DROPPED_CATEGORIES = Object.freeze(['closers', 'backticks', 'line_break_then_closers']);
/** The note itself: a code and one word of that list. Never a character of what was dropped, nor how much there was. */
export const droppedOf = (category) => ({ code: TAIL_DROPPED, category: DROPPED_CATEGORIES.includes(category) ? category : 'closers' });
