// api/_utils/factSheet/model.js
//
// THE FACT SHEET: ITS SHAPE (beta task 5.3; the build prompt of 22 Dec 2026). One small record for one stock on one
// completed night: every fact code holds about it, each with its date and where it came from, and "not known" with the
// reason where code holds nothing. This file is data and small checks only: it imports nothing.
//
//   { version, symbol, night, read, stock, plan }
//     version  'fact-sheet/1'
//     night    the completed session the sheet is for (YYYY-MM-DD)
//     read     the versions of what was read: `stock` (the same for every player) and `plan` (null with no plan)
//     stock    groups of facts, the same for every player
//     plan     groups of facts about the one plan handed in, or null when none was
//
// A FACT is a leaf of `stock` or `plan`:
//   known      { value, asOf, from }        value  a number, a date, a list, a stored word, or true/false; never null
//                                           asOf   the day the fact is of, never after the night
//                                           from   where it was read: stored documents by path, or `code:` and a file. A
//                                                  wake is named by its collection only: its id is made from the check date
//                                                  or the peer it is for, and not every reader may see those (rule 8)
//              and, only when there is something to say:
//                sessionsOld  how many sessions older than the night the fact is (rule 6); absent when it is the night's own
//                window       { from, to }: the first and last session of a move
//                on           the date of a highest or lowest close
//                stored       a risk fact as task 5.1 stored it, less its `ok` and its list of 120 past moves
//                since, reasons   an owed check: the first night it was owed, and why
//                readBy       a report date: which read of the schedule it came from
//   not known  { value: null, why }         why    one of REASONS, and nothing else
// So "not known" is never a zero, a "no" or an empty list: those are known.
//
// WHO MAY READ WHAT (rule 8) is FACT_READERS below: one entry for each fact that has a ruling, by its path. A ruling that
// changes a mark changes this constant and its test, and nothing else. A fact with no entry reaches no reader.

// VERSION 2 (beta task 3.2's job session, 23 Dec 2026): the slot `plan.later.researchSinceCheck` is filled (build.js), and
// a plan a nightly check has answered dates its next check by the night the check stored for it (`nextCheck.setOn`).
export const FACT_SHEET_VERSION = 'fact-sheet/2';

/** The three readers a fact can be marked for. */
export const READERS = Object.freeze(['research', 'archetype', 'player']);

/** Why a fact is not known: the whole list. The first ten are task 5.1's own reasons, passed on as they are. */
export const REASONS = Object.freeze({
  no_bar_tonight: 'No price is kept for this symbol on the night.',
  too_few_sessions: 'The kept prices do not reach back far enough.',
  gap_in_window: 'A session inside the window has no price.',
  split_in_window: 'A split falls inside the window; prices are raw and are not adjusted here.',
  splits_unknown: 'The nightly prices could not say whether a split falls inside the window.',
  unusable_volume: 'The volume kept is not usable.',
  too_few_values: 'Task 5.1 had too few values to measure it.',
  zero_swing: 'The daily swing is zero, so nothing can be divided by it.',
  not_a_stock: 'It applies to stocks only, and this symbol is a fund.',
  not_ranked_yet: 'The night\'s list rank was not computed.',

  not_trusted: 'A date on the "not trusted" list of corporate actions falls inside the window.',
  no_bars_kept: 'No price of this symbol is kept up to the night.',
  no_earlier_bar: 'No price of this symbol is kept before the night.',
  list_not_the_nights: 'The night was kept under another version of the list, and nothing stored says what held then.',
  no_name_held: 'No list code reads holds a name for this symbol.',
  dated_after_the_night: 'What code holds is dated after the night.',
  risk_facts_not_stored: 'Task 5.1 stored no risk facts for this symbol on the night.',

  no_bar_that_session: 'No price is kept for the session the plan was followed.',
  followed_this_night: 'The night is the plan\'s first session: none has passed since.',
  followed_after_the_night: 'The plan was followed after the night.',
  plan_had_ended: 'The plan had ended by the night.',
  changed_after_the_night: 'It was written again after the night, and what it was before is not kept.',
  not_on_the_plan: 'The plan holds none.',
  waits_on_no_report: 'The next check was not set by a company\'s report.',

  wake_job_not_run: 'The wake job has no finished run for the night.',
  wake_night_partial: 'The wake job\'s run for the night was not complete.',
  wake_unreadable: 'A wake that is this plan\'s, or may be, could not be read.',

  vendor_code_unknown: 'The vendor writes this symbol another way, so its report dates are not trusted.',
  symbol_with_dot: 'The vendor\'s report dates are never matched to a symbol written with a dot.',
  no_report_ahead: 'The newest read of the schedule listed no report still to come in the days it covered.',
  report_dates_read_failed: 'The report dates were asked for and the read failed.',
  not_kept_yet: 'No stored document the sheet reads holds it yet.',
  not_built_yet: 'A later task fills this.',
});

/** Why there is no sheet at all: the caller asked for something no sheet can be made for. */
export const REFUSALS = Object.freeze({
  night_not_a_session: 'The night is not a session the calendar holds.',
  night_not_complete: 'The nightly prices hold no complete night for it.',
  symbol_not_on_the_list: 'The symbol is none of the listed stocks and funds.',
  plan_unreadable: 'The plan handed in has no id, owner, stock, status or times that can be read.',
  plan_for_another_symbol: 'The plan handed in is for another stock.',
});

const ALL = READERS;
const RESEARCH_AND_PLAYER = Object.freeze(['research', 'player']);
/** For code, which reads the whole sheet: on no cut sheet (ruled 22 Dec 2026). */
const CODE_ONLY = Object.freeze([]);

const each = (paths, readers) => paths.map((p) => [p, readers]);
/** A window's three moves, side by side: the stock's, its sector fund's and SPY's. */
const sideBySide = (path) => ['stock', 'sectorFund', 'spy'].map((who) => `${path}.${who}`);

/**
 * The empty slots, by path, and the task that fills each. Each is null with `not_built_yet` until then. None has an entry
 * in FACT_READERS, so none is on a cut sheet: the task that fills one rules on its readers when it does.
 */
export const EMPTY_SLOTS = Object.freeze({
  'stock.later.setupRead': '5.2 and 6.5: the night\'s setup read for the stock',
  'stock.later.setupLevels': '5.2 and 6.5: that setup\'s levels',
  'stock.later.setupCases': 'after the setup scan runs live: the count of finished setup cases on this stock',
  'stock.later.marketStamp': '5.5: the market stamp',
  'stock.later.sectorStamp': '5.5: the sector stamp',
  'stock.later.character': '6.6: character facts such as size and valuation',
  'stock.later.reportDates': 'a later small task: the report dates for the whole list',
});

/** Every fact of the sheet but the empty slots, by its path, and who may read it (the prompt's section 2 and the rulings). */
export const FACT_READERS = Object.freeze(Object.fromEntries([
  ...each(['symbol', 'name', 'sector', 'sectorFund', 'inGame'].map((n) => `stock.who.${n}`), ALL),
  ...each(['close', 'open', 'high', 'low', 'volume', 'priorClose'].map((n) => `stock.price.${n}`), ALL),
  ...each(['lastSession', 'overnight', 'fiveSessions', 'twentySessions'].flatMap((n) => sideBySide(`stock.moves.${n}`)), ALL),
  ...each(['highestClose', 'lowestClose', 'historyStart'].map((n) => `stock.range.${n}`), ALL),
  ...each(['swing', 'swingRank', 'move', 'moveOverSwing', 'unusualMove', 'overnightDrops', 'dollarVolume', 'sectorFund'].map((n) => `stock.risk.${n}`), ALL),
  // a printed label has become a model's decision before; the dollar volume it is made from stays for all three
  ...each(['stock.risk.liquidityTier'], CODE_ONLY),
  ...each(['splits', 'splitAnswersUnknown', 'datesNotTrusted', 'sessionsMissing'].map((n) => `stock.notTrusted.${n}`), ALL),

  ...each(['day', 'session', 'close'].map((n) => `plan.followed.${n}`), ALL),
  ...each(sideBySide('plan.moves'), ALL),
  ...each(['plan.health.state'], ALL),
  ...each(['date', 'rule', 'waitsOn'].map((n) => `plan.nextCheck.${n}`), RESEARCH_AND_PLAYER),
  ...each(['plan.check.owed'], ALL),
  ...each(['plan.report.nextDate'], ALL),
  // Filled by task 3.2's job session (version fact-sheet/2): the result of the plan's last nightly check, by code, dated by
  // its night. Its readers are not ruled yet, so it reaches none: it is on the whole sheet only, which code reads.
  ...each(['plan.later.researchSinceCheck'], CODE_ONLY),
]));

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Is `v` a fact (a leaf), rather than a group of them? */
export const isFact = (v) => isObject(v) && Object.hasOwn(v, 'value');

/** "Not known", with its reason. A reason off the list throws: the list is fixed. */
export function notKnown(why) {
  if (typeof why !== 'string' || !Object.hasOwn(REASONS, why)) throw new TypeError(`factSheet: ${String(why)} is not a reason on the list`);
  return { value: null, why };
}

/** Every fact of a sheet's `stock` and `plan`, as [path, fact], in path order. */
export function factsOf(sheet) {
  const out = [];
  const walk = (node, path) => {
    if (isFact(node)) out.push([path, node]);
    else if (isObject(node)) for (const k of Object.keys(node)) walk(node[k], `${path}.${k}`);
    else throw new TypeError(`factSheet: ${path} is neither a fact nor a group`);
  };
  walk(sheet.stock, 'stock');
  if (sheet.plan !== null) walk(sheet.plan, 'plan');
  return out.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
}

/**
 * The same value with every object's keys in order, so one sheet has one spelling whatever order the store gave its
 * maps in (rule 4). It throws on what a stored record cannot say exactly: undefined, a number that is not finite, or
 * anything that is not a plain value, list or object. Lists keep their order.
 */
export function canonicalOf(v) {
  if (v === null || typeof v === 'string' || typeof v === 'boolean') return v;
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) throw new TypeError('factSheet: a number that is not finite');
    return v === 0 ? 0 : v;
  }
  if (Array.isArray(v)) return Object.freeze(v.map(canonicalOf));
  if (isObject(v) && [Object.prototype, null].includes(Object.getPrototypeOf(v))) {
    return Object.freeze(Object.fromEntries(Object.keys(v).sort().map((k) => [k, canonicalOf(v[k])])));
  }
  throw new TypeError(`factSheet: a value the sheet cannot hold (${typeof v})`);
}
