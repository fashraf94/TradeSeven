// api/_utils/planChecks/check.js
//
// Beta task 3.2, session 1 — THE CHECK ON A FOLLOWED PLAN, PURE (the build prompt's section 3.1; the plan thread's
// rulings of 22 Dec 2026). For one woken plan and one night it decides one of five results, the health the result
// implies, the one line a player would read, the items it rests on, anything for "what we know", and the next check's
// date; and it builds the record a second reader replays the decision from (rule 10). It reads no clock, no store and
// no network: the caller hands in the plan, its wakes, the night, the free readings, what the last check left, and a
// function that makes a paid step. It writes nothing: session 2's job writes what this returns, in one transaction.
//
// THE ORDER OF A CHECK
//   1. May it run? A plan that has ended, or an owner who is no longer admitted, gets no check: nothing is decided and
//      nothing is paid (`{ ran: false, why }`). A night that already has its check gets no second one (rule 5): a wake
//      that arrives after it is the caller's to close under that check's id (`why: 'night_already_checked'`).
//   2. The free step (free.js): the price wrong-if, the date wrong-if, the new reports, the new headlines, the unusual
//      moves, the three moves side by side, and every gap, each with the facts it was decided on.
//   3. A price wrong-if that was met ends the check there: the plan ends by code and nothing is paid (rules 7 and 8).
//   4. The paid step, only when something new could bear on the reason or the wrong-if, and only on a strained plan's
//      paying turn. Step one flags; step two reads what was flagged (paid.js). A move with nothing else new is not
//      handed to step one by itself: there is nothing to read beside it, so it goes to step two only with what one
//      search found, and only where the caller can search.
//   5. The result: the first of wrong_if, strained, data_gap, read_through, quiet that applies (ruling 7).
//   6. The line: the model's own sentence only for a read-through or a strained result, and only when it passed
//      (paid.js lineCheckOf); else code's line from the founder's tables (lines.js). A result that rests on a report
//      always has code's line: the model's sentence for it is not judged, not shown and not kept. Every update has a
//      line: a check with no line sends no update, and its record says so (`updateNotSent`), so the night script can
//      count it.
//
// A STRAINED PLAN'S REST CHECK reads nothing paid. What it did not read stays new for the next check (headlines,
// reports and unusual moves alike), and a plan never rests two checks running.
//
// THE RULINGS ON SESSION 1 (22 Dec 2026), as built here:
//   1   a gap past its three brought-forward checks keeps its line without "We will check again on the next market day."
//   2   a price test that cannot run is SAID ONCE: the first check that meets the cause has the result `data_gap`
//       with the cause's own line (unless a stronger result takes the check, by the order of results). From the next
//       check on, while the same cause lasts, it is a standing gap: recorded on every check, never the result, no
//       line. `priceTest` on the record and on every update says whether the test is stopped, and why. A cause that
//       goes away: the test runs again from the level's own day. A night that cannot tell whether the cause lasts
//       (the stored prices, or the "not trusted" list, were not read) keeps what the last check left as it was and
//       says nothing again. A move with a part that is not stored is never the result: the line states what is stored.
//   3   no filler words: a report and a move have their own fallback lines
//   10  the check that returns a strained plan to holding after its calm checks says so, once
//   11  a reading that failed three times on the same new things is not paid for a fourth time: the things are marked
//       seen, named in the record, and shown as items under "This check could not finish its reading." Which
//       readings count as failed is written once, above `readingFailedOf`: every reason but two (the ledger
//       refused the money; the run had no time left for the step). A thing's count stays until the thing is
//       read or given up, whether or not a later night's readings return it. The things are given up, and shown,
//       by a check that says their own short line: a check with something else to say first (a finding, a wrong-if
//       code met, a price test met for the first time) leaves them waiting, unread and unpaid, and so does a check
//       that already gives up as many things as an update shows.
//
// WHAT THE CALLER HANDS IN
//   plan        the stored plan (ideaPlans/model.js): its id, revision, status, stock, option, frozen research, `known`,
//               and `health: { state, strainedChecks, calmChecks }` (the two counts are this task's, ruling 14)
//   wakes       the open wakes this check answers: `[{ wakeId, reason }]`. A wake the price-move wake made also carries
//               `move`, THE MOVE OF RECORD (the go of 23 Dec 2026 for session 2, section 3): the job maps the wake's
//               stored `facts.move` to it field by field, as the wake's own record says (section 9):
//               `{ day, move, fundSymbol, fundMove, marketSymbol, marketMove }`, a part the wake says is not known as
//               null. For a day a wake carries, this is the only move the check states: the sessions' own figure for
//               that day is never read, `nightMoveOf` is never reached, and the shorter "moved" lines say what is left.
//               The wake's two sessions and closes come with it (`from`, `close`, `priorClose`, and the fund's and the
//               market's): when the three moves side by side span exactly that day, they are the wake's numbers too.
//               Two move wakes answered by one check (the first night was not answered before the second): one check,
//               one update; the line states the newest, the update's items name each night, and both are on the record
//               and the update as `wokenMoves`. The replay hands in no move, so nothing of it changes there.
//   night, nightCloseIso, nowIso   the session answered, its close, and the check's own time
//   admission   'owner' | 'invited' | null (the wake job's own admission answer)
//   counted     the plan's symbols tonight (planWakes/peers.js countedSymbolsOf's `counted`): the stock first
//   universe    the list a written ticker must be on (`has(symbol)`), for the form's word rules
//   last        what the last check left for this one, or null on a first check:
//               `{ night, checkId, seen: { news, reports, moves }, closes, priceTestedTo, dateReached, gapRuns, rested,
//               movesSince, moveSaid, priceStopped: { why, since } | null, unread: { [id]: { failed, why } },
//               readFrom: { news, earnings } }`. `readFrom` is for the caller's two reads (the go of 23 Dec 2026,
//               section 4.1): the day each must reach back to, so a thing that waits is handed in again. The news read
//               starts no later than the day of the oldest headline this check left unread, and never later than this
//               check's night; the earnings read the same for a report that waits for its figures
//   readings.prices.sessions   when `last.priceStopped` is set, the caller hands the closes since the level's own
//               day, not only those after the day last tested: a cause that has gone restarts the test from that day
//   readings    `{ prices: { state, source, sessions, splits, fundSplits? }, start, earnings: { state, readAt, bySymbol },
//               news: { state, readAt, cut, reason, items } }` (free.js says each shape)
//   notTrusted  `(fromDay, toDay) => { kind, from, to } | null`: the repo's "not trusted" list asked for this stock
//               (corporateActionsNotTrusted.js notTrustedIn, bound to the stock by the caller). Not a function: the
//               list was not read, and a price wrong-if is a gap by name
//   canSearch   whether the caller can run one search for a flagged thing that has no text (false in the sitting)
//   paidStep    `async ({ step: 'one'|'two', search, build }) => answer`. The caller sets the money aside, runs the
//               search when one is asked, calls `build(found)` for the request, makes the model turn, and settles.
//               answer: `{ ok: true, output, model, costUsd, elapsedMs, usage, attempts, found }`,
//                       `{ ok: false, refused: <the ledger's code> }` when the reservation was refused (no call made),
//                       or `{ ok: false, reason, model, costUsd, costUnknown, elapsedMs }` when the turn failed. A call
//                       lost in a crash comes back this way from the caller, settled at what was set aside with
//                       `costUnknown: true`; the check never asks for a second call (ruling 9). A step that was not
//                       made comes back with `called: false`. `searched`: false says its search was not made,
//                       null that nobody knows (a call lost with an earlier run), anything else that it was.
//               The step is also handed `textInHand` (session 2): true when a thing the step reads once its
//                       search has not answered carries its own text (a headline with its article). When the one search does not
//                       answer and `textInHand` is true, the caller calls `build(null, { searchFailed: true })`,
//                       makes the turn on the things in hand (three of the check's own: the place kept for what the
//                       search finds is free), and adds `searchFailed: true` to its answer: those things are read,
//                       the thing the search was for is not, and the gap says so (`reading_not_finished`,
//                       `search_failed`). With no text in hand the caller makes no call. "Nothing found" is never
//                       said for a search that failed.
//   lostCall    true when an earlier run of this plan's and this night's check paid for a step and was lost (the
//               job's, session 2). The result is then a gap by name (`reading_not_finished`, `call_lost`) whether or
//               not anything is new tonight (the go of 23 Dec 2026, section 2 point 4). A wrong-if code met still
//               comes first, by the order. Off by default: the replay hands in none.
//
// ONLY CODE ENDS A PLAN. `ends` is set in exactly one place below, from priceTestOf's `hit`. No model answer reaches
// it: check.test.js feeds every answer a model could give and the plan never ends.

import { nextCheckAfterCheck } from '../planWakes/intervals.js';
import { etDateOf } from '../sharedResearch/session.js';
import { publicationNameOf } from '../evidence/publicationNames.js';
import {
  LINES_PROMISING_NEXT_DAY, LINE_WITHOUT_PROMISE, MOVED_LINES, PLAN_CHECK_WORDS_VERSION, codeLineOf, fallbackLineCodeOf, movedLineCodeOf, storyEndedLineOf,
} from './lines.js';
import {
  FUND_SPLIT_REASONS, PRICE_TEST_STOPS, closesOf, dateTestOf, gapLineCodeOf, gapsRuledOf, marketDayOnOrAfter, movesOf, newsOf, nextMarketDayOf, nightMoveOf, paidTurnOf,
  priceStopCauseOf, priceStopHides, priceTestOf, reportsOf, splitSidesOf, threeMovesOf, withoutSplitFund,
} from './free.js';
import { PROMPT_VERSIONS, checkStepOne, checkStepTwo, planBlockOf, stepOneRequestOf, stepTwoRequestOf } from './paid.js';
import {
  CALM_CHECKS_TO_HOLDING, CHECK_RESULT_ORDER, CHECK_SCHEMA_ID, ENDED_BY_CODE, ENDED_REASON_PRICE, GIVEN_UP_SHOWN_MAX, KNOWN_MONITOR_MAX,
  PLAN_CHECK_RULE_VERSION, PLAN_HEALTH_STATES, READING_FAILED_MAX, SEEN_MOVES_MAX, SEEN_NEWS_MAX, SEEN_REPORTS_MAX, STEP_ONE_MAX_ITEMS, STEP_TWO_MAX_ITEMS,
  UNREAD_MAX, UPDATE_ITEMS_MAX, UPDATE_SCHEMA_ID, checkIdOf, hasText, isIsoDay, isObject, isPos, sha256, updateIdOf,
} from './model.js';
import { updateReadBlockOf } from './updates.js';

/**
 * The ledger's refusals: the month's money is used up; too many reservations are open at once (the budget's too, but
 * not the month's money: its own gap, free.js); paid calls are stopped. Any other is a fault, said as a reading that
 * did not finish.
 */
const BUDGET_REFUSALS = ['month_limit'];
const BUDGET_BUSY_REFUSALS = ['open_full'];
const PAUSED_REFUSALS = ['paid_calls_stopped'];

const countOf = (n) => (Number.isSafeInteger(n) && n > 0 ? n : 0);
const healthOf = (h) => ({
  state: PLAN_HEALTH_STATES.includes(h?.state) ? h.state : 'not_checked',
  strainedChecks: countOf(h?.strainedChecks),
  calmChecks: countOf(h?.calmChecks),
});

/** A thing as the player's update and the record's item list carry it: facts only, never a sentence of code's. */
function itemViewOf(thing, { symbol, quote = null } = {}) {
  if (thing.kind === 'report') {
    return { kind: 'report', id: thing.id, symbol: thing.symbol, date: thing.date, period: thing.period, epsActual: thing.epsActual, epsEstimate: thing.epsEstimate, figures: thing.figures };
  }
  if (thing.kind === 'move') {
    return { kind: 'move', id: thing.id, symbol, day: thing.day, move: thing.move, fundSymbol: thing.fundSymbol, fundMove: thing.fundMove, marketSymbol: thing.marketSymbol, marketMove: thing.marketMove };
  }
  return {
    kind: thing.kind, id: thing.id, title: thing.title, url: thing.url, source: thing.source,
    publication: hasText(thing.source) ? publicationNameOf(thing.source) : null, publishedDate: thing.publishedDate,
    ...(quote ? { quote } : {}),
  };
}

/**
 * The facts a finding's fallback line is filled from (ruling 3 on session 1: no filler words). A report's line names
 * the report's own symbol and its day; a move's, the plan's stock, the move and its day; `{title}` and `{publication}`
 * are filled only from a headline or a found page.
 */
const fallbackFactsOf = (thing, { symbol, night }) => {
  if (thing.kind === 'report') return { symbol: thing.symbol, day: thing.date, night };
  if (thing.kind === 'move') return { symbol, move: thing.move, day: thing.day, night };
  return { item: { title: thing.title, source: thing.source ?? 'source not stated', publishedDate: thing.publishedDate }, night };
};

/**
 * The one search a flagged thing with no text may ask for (the form's own search, run by the caller): an unusual move
 * with no headline beside it, a report (it has only its figures), or a headline with no body.
 */
function searchOf(things, { symbol, name }) {
  const who = hasText(name) ? `${name} (${symbol})` : symbol;
  const move = things.find((t) => t.kind === 'move');
  if (move && !things.some((t) => t.kind === 'headline')) return { symbol, question: `Why did ${who} shares move on ${move.day}?`, for: move.id };
  const report = things.find((t) => t.kind === 'report');
  if (report) return { symbol: report.symbol, question: `${report.symbol} earnings report ${report.date}`, for: report.id };
  const bare = things.find((t) => t.kind === 'headline' && !hasText(t.body));
  return bare ? { symbol, question: bare.title, for: bare.id } : null;
}

/** What a search found, as things step two can read: each page's title and the passages the search returned. */
function foundThingsOf(found) {
  const items = Array.isArray(found?.items) ? found.items : [];
  return items
    .filter((i) => hasText(i?.url) && hasText(i.title))
    .map((i) => ({
      kind: 'found', id: `found:${sha256(i.url).slice(0, 16)}`, title: String(i.title).trim(), url: i.url, source: hasText(i.host) ? i.host : null,
      publishedDate: isIsoDay(String(i.publishedDate ?? '').slice(0, 10)) ? String(i.publishedDate).slice(0, 10) : null,
      body: (Array.isArray(i.highlights) ? i.highlights : []).filter(hasText).join(' ') || null,
    }));
}

/** One paid step, as the record keeps it (rule 10): never the model's words, only what passed and why the rest did not. */
const paidEntryOf = (step, answer, extra) => ({
  step, promptVersion: PROMPT_VERSIONS[step], called: answer?.refused === undefined && answer?.called !== false,
  ok: answer?.ok === true, model: answer?.model ?? null, costUsd: Number.isFinite(answer?.costUsd) ? answer.costUsd : null,
  elapsedMs: Number.isFinite(answer?.elapsedMs) ? answer.elapsedMs : null, usage: isObject(answer?.usage) ? answer.usage : null,
  attempts: Number.isSafeInteger(answer?.attempts) ? answer.attempts : null, costUnknown: answer?.costUnknown === true,
  refusedReservation: hasText(answer?.refused) ? answer.refused : null, failed: answer?.ok === true || hasText(answer?.refused) ? null : (hasText(answer?.reason) ? answer.reason : 'no_answer'),
  ...extra,
});

/** What became of the model's sentence, as the record says it: it passed, it was removed, or none was judged (the line is code's: paid.js). */
const sentenceOf = (answer) => answer.lineIsCodes ?? (answer.line ? 'passed' : 'removed');

/**
 * What the check read, for the player's update (updates.js: counts of what was read, never of calls or money). Each
 * from what the check already has in hand:
 *   headlines        the headlines it was handed (none when the news was not read)
 *   headlinesCut     the vendor's answer came back at its limit, so there may have been more
 *   priceNights      the nights whose stored close it was handed, a first check's starting night among them
 *   reportCalendar   the report calendar was read for the plan's own stock. A read that failed for the stock, or a stock
 *                    the vendor cannot be asked about, is not one
 */
function readBlockOf({ symbol, readings, news, sessions, night }) {
  const nights = new Set([...sessions, readings?.start].filter((s) => isIsoDay(s?.date) && s.date <= night && isPos(s.close)).map((s) => s.date));
  const calendar = readings?.earnings;
  return updateReadBlockOf({
    headlines: news.known.length, headlinesCut: news.state === 'read' && readings?.news?.cut === true,
    priceNights: readings?.prices?.state === 'read' ? nights.size : 0,
    reportCalendar: calendar?.state === 'read' && isObject(calendar.bySymbol) && Object.hasOwn(calendar.bySymbol, symbol) && calendar.bySymbol[symbol]?.state === 'read',
  });
}

/**
 * A wake's move of record as a thing the check carries (see the header). Null for anything that is not one: a move with
 * no day or no number is never stated.
 */
function wakeMoveOf(m) {
  if (!isObject(m) || !isIsoDay(m.day) || !Number.isFinite(m.move)) return null;
  return {
    kind: 'move', id: `move:${m.day}`, day: m.day, move: m.move,
    fundSymbol: hasText(m.fundSymbol) ? m.fundSymbol : null, fundMove: Number.isFinite(m.fundMove) ? m.fundMove : null,
    marketSymbol: hasText(m.marketSymbol) ? m.marketSymbol : null, marketMove: Number.isFinite(m.marketMove) ? m.marketMove : null,
  };
}

/** The two sessions a wake's move runs over, with each side's two closes as the wake holds them; null when it names none. */
function wakeSpanOf(m) {
  if (!isObject(m) || !isIsoDay(m.day) || !isIsoDay(m.from) || !(m.from < m.day)) return null;
  const pos = (x) => (Number.isFinite(x) && x > 0 ? x : null);
  return {
    from: m.from, to: m.day,
    stock: { from: pos(m.priorClose), to: pos(m.close) }, fund: { from: pos(m.fundPriorClose), to: pos(m.fundClose) }, market: { from: pos(m.marketPriorClose), to: pos(m.marketClose) },
  };
}

/**
 * The three moves side by side when their span IS a day a wake carries (the last check answered the session before):
 * the wake's own numbers and closes, whole, so no second figure is ever shown for that day (the go of 23 Dec 2026,
 * section 3 point 2). A part the wake says is not known is not said here either; a fund's side withheld for the fund's
 * own split names the split.
 */
function threeOfRecordOf({ symbol, three, move, span, splitSides }) {
  const splitOf = (sym, was) => splitSides.find((s) => s.symbol === sym)?.reason ?? (FUND_SPLIT_REASONS.includes(was?.reason) ? was.reason : null);
  const side = (sym, value, closes, was) => (Number.isFinite(value)
    ? { symbol: sym ?? was?.symbol ?? null, fromClose: closes.from, toClose: closes.to, move: value }
    : { symbol: sym ?? was?.symbol ?? null, fromClose: null, toClose: null, move: null, reason: splitOf(sym, was) ?? 'not_known_on_the_wake' });
  return {
    from: three.from, to: three.to, ofRecord: true,
    stock: { symbol, fromClose: span.stock.from, toClose: span.stock.to, move: move.move },
    fund: side(move.fundSymbol, move.fundMove, span.fund, three.fund),
    market: side(move.marketSymbol, move.marketMove, span.market, three.market),
  };
}

/** The gap a paid step that did not answer leaves: the budget, the pause, or a reading that did not finish. */
function paidGapOf(answer) {
  if (hasText(answer?.refused)) {
    if (BUDGET_REFUSALS.includes(answer.refused)) return { code: 'budget', refusal: answer.refused };
    if (BUDGET_BUSY_REFUSALS.includes(answer.refused)) return { code: 'budget_busy', refusal: answer.refused };
    if (PAUSED_REFUSALS.includes(answer.refused)) return { code: 'paused', refusal: answer.refused };
    return { code: 'reading_not_finished', why: 'reservation_refused', refusal: answer.refused };
  }
  return { code: 'reading_not_finished', why: hasText(answer?.reason) ? answer.reason : 'no_answer' };
}

/**
 * A paid step that did not give a finished reading: does it count as a failed reading against the things it was to
 * read (ruling 11 on session 1: three failed readings and a thing is given up)? The rule, once: EVERY reason counts,
 * but the two below.
 *   NO   the ledger refused the reservation, whatever the ledger's code (no call, nothing paid); and the run had no
 *        time left for the step (the job's `out_of_time`, also when its search was already made and paid for).
 *        Neither is the things' fault: three such nights must not give a thing up.
 *   YES  everything else, whether or not a model call was made: a call that failed or could not be read; a claim code
 *        refused; a request built larger than its ceiling; a step that threw; a refusal by the check's own store; the
 *        one search failing with nothing else to read; and a call lost with an earlier run (`call_lost`: what that
 *        call was handed is not known, so each thing handed to the run that finishes the check loses one try, one it
 *        first meets tonight included). Three of any of these in a row on the same things stop the paying.
 * One more failed reading is counted outside this function: when the one search fails and the turn is still made on
 * the things in hand, the thing the search was for takes one (`search_failed`), and the others are read.
 */
const READING_NOT_TRIED = ['reservation_refused', 'out_of_time'];
const readingFailedOf = (gap) => gap.code === 'reading_not_finished' && !READING_NOT_TRIED.includes(gap.why);

/**
 * Run one check. See the header for what is handed in.
 * @returns {Promise<{ ran: false, why: 'plan_ended'|'not_admitted'|'no_wakes' }
 *   | { ran: false, why: 'night_already_checked'|'night_before_last_check', checkId: string|null } | { ran: true, checkId: string,
 *   result: string, reason: string, health: { before: object, after: object }, line: object|null, items: object[],
 *   known: { add: object|null, drop: object|null }, nextCheck: object|null, ends: object|null, paidSteps: number,
 *   costUsd: number, priceTest: object|null, carry: object, record: object, update: object|null }>}
 *   `priceTest`: null on a plan with no price wrong-if; else `{ running, why, since }` (ruling 2c on session 1)
 */
export async function runCheck({ plan, wakes, night, nightCloseIso = null, nowIso, admission, counted, universe, last = null, readings, notTrusted = null, canSearch = false, paidStep, lostCall = false }) {
  if (!isIsoDay(night) || !Number.isFinite(Date.parse(nowIso))) throw new TypeError('runCheck needs the night and the check\'s time');
  if (!isObject(plan) || !hasText(plan.planId) || !hasText(plan.choice?.symbol)) throw new TypeError('runCheck needs the stored plan');
  if (plan.status !== 'following') return { ran: false, why: 'plan_ended' };
  if (admission !== 'owner' && admission !== 'invited') return { ran: false, why: 'not_admitted' };
  const answered = (Array.isArray(wakes) ? wakes : []).filter((w) => hasText(w?.wakeId));
  if (answered.length === 0) return { ran: false, why: 'no_wakes' };
  // one plan and one night, one check: the night's check is already made, or a later night's is
  if (isObject(last) && isIsoDay(last.night) && last.night >= night) {
    return { ran: false, why: last.night === night ? 'night_already_checked' : 'night_before_last_check', checkId: hasText(last.checkId) ? last.checkId : null };
  }

  const symbol = plan.choice.symbol;
  const fields = plan.research?.fields ?? {};
  const wrongIf = fields.wrongIf ?? null;
  const wrongIfKind = wrongIf?.state === 'filled' && hasText(wrongIf.check) ? wrongIf.check : null;
  const checkId = checkIdOf({ planId: plan.planId, night });
  const startDay = etDateOf(plan.createdAt);
  if (!isIsoDay(startDay)) throw new TypeError('runCheck: the plan has no start time');
  // the market day the plan was made, as the wake job reads it (D-10): the day itself when it is one, else the next
  const madeSession = marketDayOnOrAfter(startDay);
  if (madeSession === null) throw new TypeError('runCheck: the plan\'s start is off the calendar');
  const first = !isObject(last) || !isIsoDay(last.night);
  const sinceDay = first ? startDay : last.night;
  // unusual moves are read from the day the last finished reading left them (a rest turn or a failed reading holds them)
  const movesSince = !first && isIsoDay(last.movesSince) && last.movesSince < last.night ? last.movesSince : sinceDay;
  const before = healthOf(plan.health);
  const wokenBy = [...new Set(answered.map((w) => (hasText(w.reason) ? w.reason : 'not_stated')))];
  const sessions = Array.isArray(readings?.prices?.sessions) ? readings.prices.sessions : [];
  const splits = Array.isArray(readings?.prices?.splits) ? readings.prices.splits : [];
  // the sector fund's and the market fund's own splits: across one, that fund's side of a move is withheld
  const fundSplits = Array.isArray(readings?.prices?.fundSplits) ? readings.prices.fundSplits : [];
  const decisions = [];
  const decide = (step, code, facts = {}) => { decisions.push({ step, code, facts, ruleVersion: PLAN_CHECK_RULE_VERSION }); };

  // ── 2. the free step ───────────────────────────────────────────────────────
  // a price test that cannot run at all (ruling 2 on session 1): what the last check left of it, and what this one meets
  const stopCodeOf = (why) => String(why).split(':')[0];
  const stopBefore = !first && isObject(last.priceStopped) && hasText(last.priceStopped.why) && PRICE_TEST_STOPS.includes(stopCodeOf(last.priceStopped.why)) ? last.priceStopped : null;
  const stopOf = (p) => (p.applies ? p.gaps.find((g) => PRICE_TEST_STOPS.includes(g.code)) ?? null : null);
  // the stored prices were not read: the test got no further than that, so it cannot tell whether a cause still lasts
  const untoldOf = (p) => p.applies && p.gaps.some((g) => g.code === 'prices_not_in' && g.why === 'not_read');
  let price = priceTestOf({ symbol, wrongIf, night, prices: readings?.prices, testedTo: first ? null : last.priceTestedTo ?? null, notTrusted });
  let restarted = false;
  if (price.applies && stopBefore !== null && stopOf(price) === null && !untoldOf(price)) {
    // the cause has gone: the test runs again from the level's own day, not from where it had got to
    price = priceTestOf({ symbol, wrongIf, night, prices: readings?.prices, testedTo: null, notTrusted });
    restarted = true;
  }
  const stop = stopOf(price);
  const metCause = stop === null ? null : priceStopCauseOf(stop);
  // A stop the last check left, on a night that cannot tell whether it lasts: the stored prices were not read, or the
  // test stopped at an earlier step (the "not trusted" list was not read, so it never looked at the split). The
  // earlier cause is kept as it was and nothing is said again: the player has been told the test is not running,
  // and the flag still says so.
  const stopHeld = stopBefore !== null && (stop === null ? untoldOf(price) : priceStopHides(metCause, stopBefore.why));
  const stopCause = stopHeld ? stopBefore.why : metCause;
  // met by an earlier check for this same cause: recorded, no longer the result, no line
  const stopSame = !stopHeld && stop !== null && stopBefore !== null && stopBefore.why === metCause;
  const stopSince = stopCause === null ? null : (stopSame || stopHeld) && isIsoDay(stopBefore.since) ? stopBefore.since : night;
  const priceTest = !price.applies ? null : stopCause === null ? { running: true, why: null, since: null } : { running: false, why: stopCause, since: stopSince };
  const date = dateTestOf({ wrongIf, night, alreadySaid: !first && last.dateReached === true });
  const reports = reportsOf({ counted, earnings: readings?.earnings, night, madeSession, seen: first ? [] : last.seen?.reports ?? [] });
  const news = newsOf({ symbol, news: readings?.news, startDay, nowIso, seen: first ? [] : last.seen?.news ?? [] });
  // The moves of record the wakes carry, the newest first, one a day. For a day a wake carries, the wake's move is the
  // one stated: the sessions' own figure for that day is left out here, so no second number can be shown beside it.
  const wakeMoves = [];
  const wakeSpans = new Map();
  for (const w of answered) {
    const m = wakeMoveOf(w.move);
    if (m === null || m.day > night || wakeMoves.some((x) => x.day === m.day)) continue;
    wakeMoves.push(withoutSplitFund(m, fundSplits));
    const span = wakeSpanOf(w.move);
    if (span !== null) wakeSpans.set(m.day, span);
  }
  wakeMoves.sort((a, b) => (a.day < b.day ? 1 : -1));
  const wakeMoveDays = new Set(wakeMoves.map((m) => m.day));
  const sessionMoves = movesOf({ sessions, sinceDay: movesSince, night, seen: first ? [] : last.seen?.moves ?? [] }).map((m) => withoutSplitFund(m, fundSplits));
  const movesAll = wakeMoves.length === 0 ? sessionMoves : [...wakeMoves, ...sessionMoves.filter((m) => !wakeMoveDays.has(m.day))].sort((a, b) => (a.day < b.day ? 1 : -1));
  const threeFromCloses = threeMovesOf({ symbol, base: first ? readings?.start ?? null : last.closes ?? null, sessions, splits, fundSplits, night });
  // a span that is exactly the night's own move of record is stated in the wake's numbers, never in a second figure
  const nightOfRecord = wakeMoves.find((m) => m.day === night) ?? null;
  const nightSpan = nightOfRecord === null ? null : wakeSpans.get(night) ?? null;
  const three = nightSpan !== null && threeFromCloses.from === nightSpan.from
    ? threeOfRecordOf({ symbol, three: threeFromCloses, move: nightOfRecord, span: nightSpan, splitSides: splitSidesOf(nightOfRecord, fundSplits) })
    : threeFromCloses;

  // a reading that failed READING_FAILED_MAX times on a thing is not paid for again on it (ruling 11 on session 1):
  // the thing is given up here, before anything is handed to a paid step
  const unreadBefore = !first && isObject(last.unread) ? last.unread : {};
  const failedOf = (id) => (Object.hasOwn(unreadBefore, id) ? countOf(unreadBefore[id]?.failed) : 0);
  // every new thing at that count is spent, a headline past the newest twenty too: none is handed to a paid step again
  const spent = [...movesAll, ...reports.fresh, ...news.fresh, ...news.over].filter((t) => failedOf(t.id) >= READING_FAILED_MAX);
  const spentIds = new Set(spent.map((t) => t.id));
  const moves = movesAll.filter((m) => !spentIds.has(m.id));

  const gaps = [];
  const addGap = (g) => { if (!gaps.some((x) => x.code === g.code && (x.symbol ?? null) === (g.symbol ?? null) && (x.reportId ?? null) === (g.reportId ?? null))) gaps.push(g); };
  if (price.applies) {
    for (const g of price.gaps) addGap(g === stop && (stopSame || stopHeld) ? { ...g, said: true } : g);
    // the gap is recorded on every check while it lasts, a night that could not test it included
    if (stopHeld && !gaps.some((x) => x.code === stopCodeOf(stopBefore.why))) addGap({ code: stopCodeOf(stopBefore.why), symbol, said: true, held: true });
    decide('price', price.hit ? 'hit' : price.gaps.length > 0 ? 'not_judged' : 'not_hit', { level: price.level, levelDay: price.levelDay, direction: price.direction, tested: price.tested, testedTo: price.testedTo, hit: price.hit, restatedBy: price.restatedBy ?? [], gaps: price.gaps.map((g) => g.code), restartedFromLevelDay: restarted, stopped: priceTest.running ? null : { why: stopCause, since: stopSince, metBefore: stopSame || stopHeld, heldUntested: stopHeld } });
  } else decide('price', 'no_price_wrong_if', { kind: wrongIfKind });
  // the night's own price is needed whatever the wrong-if's kind: the moves are read from it
  const pricesIn = readings?.prices?.state === 'read' && sessions.some((s) => s?.date === night);
  if (!pricesIn) addGap({ code: 'prices_not_in', symbol, days: [night] });
  // a fund's own split inside the stretch the three moves are measured over: that side is not known there, and it is
  // named (never the result, never a line; its reason is on the side itself)
  for (const side of [threeFromCloses.fund, threeFromCloses.market]) if (FUND_SPLIT_REASONS.includes(side.reason)) addGap({ code: side.reason, symbol: side.symbol, from: threeFromCloses.from, to: night });
  // and a one-day move whose day is not in that stretch (a reading that failed held it), or with no close to measure from
  for (const s of movesAll.flatMap((m) => splitSidesOf(m, fundSplits))) addGap({ code: s.reason, symbol: s.symbol, day: s.day });
  if (date.applies) decide('date', date.first ? 'reached_now' : date.reached ? 'reached_before' : 'not_reached', { day: date.day, night });
  for (const g of [...reports.gaps, ...news.gaps]) addGap(g);
  decide('reports', reports.fresh.length > 0 ? 'new' : 'none_new', { fresh: reports.fresh.map((r) => r.id), waiting: reports.waiting.map((r) => r.id), earningsState: readings?.earnings?.state ?? null });
  decide('news', news.state !== 'read' ? 'not_read' : news.fresh.length > 0 ? 'new' : 'none_new', { fresh: news.fresh.map((i) => i.id), over: news.over.map((i) => i.id), returned: news.known.length, cut: readings?.news?.cut === true });
  // The vendor's list was cut at its limit while an earlier check still owed a headline: the last check left one
  // unread (`newsWaiting`, a headline of its own night included), or its read starts before its night. The one that
  // waited may not have come back, and nothing else would say so. Recorded, and counted by the night script; never a
  // line.
  const newsWaitingBefore = !first && Number.isSafeInteger(last.newsWaiting) && last.newsWaiting > 0 ? last.newsWaiting : 0;
  // the last check's own news read failed (it says so with a null count): every headline since its start is owed
  const lastNewsNotRead = !first && last.newsWaiting === null;
  const newsOwedFrom = !first && isIsoDay(last.readFrom?.news) && (last.readFrom.news < last.night || newsWaitingBefore > 0 || lastNewsNotRead) ? last.readFrom.news : null;
  if (newsOwedFrom !== null && news.state === 'read' && readings?.news?.cut === true) decide('news_owed', 'cut_while_owed', { owedFrom: newsOwedFrom, waiting: newsWaitingBefore, lastReadFailed: lastNewsNotRead, returned: news.known.length });
  decide('moves', moves.length > 0 ? 'unusual' : 'none_unusual', { days: moves.map((m) => m.day), sinceDay: movesSince, three, ...(wakeMoves.length > 0 ? { ofRecord: wakeMoves.map((m) => m.day) } : {}) });

  // ── 3 and 4. the paid step ─────────────────────────────────────────────────
  const paid = [];
  let finding = null;
  let refusedClaim = null;
  const readingDone = new Set(); // the ids of the things a finished reading covered, and of the ones given up
  const failedNow = new Map(); // the things a reading that failed was handed, with why it failed (ruling 11)
  const things = [...reports.fresh, ...moves, ...news.fresh].filter((t) => !spentIds.has(t.id)).slice(0, STEP_ONE_MAX_ITEMS);
  const readable = things.filter((t) => t.kind !== 'move');
  const turn = paidTurnOf(before, { restedLast: !first && last.rested === true });
  let rested = false;
  let movesHandled = moves.length === 0; // stated or read by a finished reading; else held for the next paying check
  let movesNotRead = []; // the flagged moves a finished second step did not read, by id: they keep the moves' span open
  let movesReadHere = []; // and the moves that check did read, kept as seen so the open span does not hand them in again
  const handedIds = new Set(); // what step one was really sent

  // an earlier run of this check paid for a step and was lost: a gap by name, whatever is or is not new tonight
  if (lostCall === true) addGap({ code: 'reading_not_finished', why: 'call_lost' });
  if (price.hit) decide('paid', 'not_run_plan_ended_by_code', { things: things.length });
  else if (things.length === 0) decide('paid', lostCall === true ? 'not_run_call_lost' : 'not_run_nothing_new');
  else if (!turn.allowed) {
    rested = true;
    decide('paid', 'not_run_rest_turn', { ordinal: turn.ordinal, held: things.map((t) => t.id) });
  } else if (readable.length === 0 && canSearch !== true) {
    movesHandled = true;
    decide('paid', 'not_run_move_alone_no_search', { days: moves.map((m) => m.day) });
  } else {
    if (typeof paidStep !== 'function') throw new TypeError('runCheck needs the function that makes a paid step');
    decide('paid', 'run', { ordinal: turn.ordinal, things: things.map((t) => t.id), searchAllowed: canSearch === true });
    const block = planBlockOf({ plan, counted, wokenBy, sinceDay, first, moves: three });
    let flagged = [];
    let goOn = true;

    if (readable.length > 0) {
      const request = stepOneRequestOf({ block, things, symbol });
      const answer = await paidStep({ step: 'one', search: null, build: () => ({ system: request.system, user: request.user, schema: request.schema, maxOutputTokens: request.maxOutputTokens, maxBytes: request.maxBytes }) });
      const checked = answer?.ok === true ? checkStepOne(answer.output, request.handed) : null;
      if (answer?.refused === undefined && answer?.called !== false) for (const h of request.handed) handedIds.add(h.thing.id);
      paid.push(paidEntryOf('one', answer, {
        handed: request.handed.map((h) => ({ n: h.n, kind: h.thing.kind, id: h.thing.id })), left: request.left.map((t) => t.id),
        flagged: checked?.ok ? checked.flagged.map((n) => request.handed[n - 1].thing.id) : [], refusedNumbers: checked?.ok ? checked.refused : 0,
        unreadable: checked !== null && !checked.ok,
      }));
      if (!checked?.ok) {
        const gap = checked === null ? paidGapOf(answer) : { code: 'reading_not_finished', why: 'answer_unreadable' };
        addGap(gap);
        if (readingFailedOf(gap)) for (const h of request.handed) failedNow.set(h.thing.id, gap.why);
        decide('paid_one', 'not_finished', { gap: gap.code });
        goOn = false;
      } else {
        flagged = checked.flagged.map((n) => request.handed[n - 1].thing);
        const flaggedIds = new Set(flagged.map((t) => t.id));
        // a thing step one read and did not flag is read; one that did not fit is named as not read and not handed on again
        for (const h of request.handed) if (!flaggedIds.has(h.thing.id)) readingDone.add(h.thing.id);
        for (const t of request.left) readingDone.add(t.id);
        // the headlines past the newest twenty are named as not read and not handed on again, once a reading finished
        for (const i of news.over) readingDone.add(i.id);
        decide('paid_one', flagged.length > 0 ? 'flagged' : 'nothing_flagged', { flagged: [...flaggedIds] });
        if (flagged.length === 0) { goOn = false; movesHandled = true; }
      }
    } else flagged = things; // moves alone, where the caller can search: read through what one search finds

    if (goOn) {
      const search = canSearch === true ? searchOf(flagged, { symbol, name: plan.choice.name }) : null;
      // The step reads three things. With a search the third place is kept for what the search finds, and the thing
      // the search is for is always one of the check's own: a search is never paid for a thing the step does not read.
      const ownOf = (n) => {
        const first = flagged.slice(0, n);
        return search === null || first.some((t) => t.id === search.for) ? first : [...flagged.slice(0, n - 1), flagged.find((t) => t.id === search.for)];
      };
      const own = ownOf(search ? STEP_TWO_MAX_ITEMS - 1 : STEP_TWO_MAX_ITEMS);
      // when the search does not answer, its place is free again: the step reads three of the check's own
      const ownAlone = ownOf(STEP_TWO_MAX_ITEMS);
      let handedOwn = own; // the check's own things in the request as it was built
      let builtAlone = false; // the request was built after the search did not answer
      let request = null;
      let foundThings = [];
      const answer = await paidStep({
        step: 'two',
        search: search ? { symbol: search.symbol, question: search.question } : null,
        // a thing the step would read with no search carries its own text (only a headline with its article does): a
        // search that does not answer still leaves something to read
        textInHand: ownAlone.some((t) => t.kind === 'headline' && hasText(t.body)),
        build: (found, { searchFailed: alone = false } = {}) => {
          builtAlone = search !== null && alone === true;
          handedOwn = builtAlone ? ownAlone : own;
          foundThings = builtAlone ? [] : foundThingsOf(found);
          const list = [...handedOwn, ...foundThings].slice(0, STEP_TWO_MAX_ITEMS);
          request = stepTwoRequestOf({ block, things: list, symbol });
          return { system: request.system, user: request.user, schema: request.schema, maxOutputTokens: request.maxOutputTokens, maxBytes: request.maxBytes };
        },
      });
      const checked = answer?.ok === true && request !== null ? checkStepTwo(answer.output, { handed: request.handed, wrongIfKind, universe, planName: plan.choice.name }) : null;
      // the search did not answer: the caller says so on its answer, or said so when it had the request built, or
      // gives it as the step's reason. One of the three is enough: a failed search is never read as "nothing found"
      const searchFailed = search !== null && (answer?.searchFailed === true || builtAlone || answer?.reason === 'search_failed');
      paid.push(paidEntryOf('two', answer, {
        // was a search made? false: none was asked, the ledger refused the money, or the caller says it was not made;
        // null: nobody knows (a call lost with an earlier run); true: it was
        searched: search === null || answer?.refused !== undefined || answer?.searched === false ? false : answer?.searched === null ? null : true,
        searchFailed, searchFor: search?.for ?? null, searchCostUsd: Number.isFinite(answer?.searchCostUsd) ? answer.searchCostUsd : null,
        // the search as asked and each page it found, with its source and date (rule 10); a page's text by length and hash only
        search: search ? { symbol: search.symbol, question: search.question } : null,
        found: foundThings.map((t) => ({ id: t.id, title: t.title, url: t.url, source: t.source, publishedDate: t.publishedDate })),
        handed: (request?.handed ?? []).map((h) => ({ n: h.n, kind: h.thing.kind, id: h.thing.id, textLength: h.text.length, textHash: sha256(h.text) })),
        verdict: checked?.ok ? checked.verdict : null, itemId: checked?.ok && checked.verdict !== 'none' ? checked.thing.id : null,
        quote: checked?.ok && checked.verdict !== 'none' ? checked.quote : null,
        sentence: checked?.ok && checked.verdict !== 'none' ? sentenceOf(checked) : null,
        removed: checked?.ok && checked.verdict !== 'none' ? checked.removed : [],
        // the answer's own ending stood after the sentence and was dropped, whether the sentence then passed or not
        ...(checked?.dropped ? { dropped: checked.dropped } : {}),
        refusedClaim: checked !== null && !checked.ok ? checked.code : null,
      }));
      if (checked === null) {
        const gap = paidGapOf(answer);
        addGap(gap);
        if (readingFailedOf(gap)) for (const t of handedOwn) failedNow.set(t.id, gap.why);
        decide('paid_two', 'not_finished', { gap: gap.code });
      } else if (!checked.ok) {
        // a claim that fails a check is refused by name and never becomes a guess: the reading did not finish
        refusedClaim = checked.code;
        for (const t of handedOwn) failedNow.set(t.id, 'claim_refused');
        addGap({ code: 'reading_not_finished', why: 'claim_refused', refused: checked.code });
        decide('paid_two', 'claim_refused', { refused: checked.code });
      } else {
        if (checked.verdict !== 'none') finding = { verdict: checked.verdict, thing: checked.thing, quote: checked.quote, line: checked.line, removed: checked.removed };
        // A search that failed while the things in hand were read: every thing but the one the search was for is
        // read. That one is not (unless the finding rests on it): it takes one failed reading. And the gap is said
        // whenever the search failed, a finding on the search's own thing included: a failed search is a gap by name,
        // so the result is never "nothing found", and a read-through beside it is shown under the gap (session 1's
        // ruling 4a: the item is shown, the health stays, nothing joins "what we know").
        const unreadId = searchFailed && finding?.thing.id !== search.for ? search.for : null;
        for (const t of handedOwn) if (t.id !== unreadId) readingDone.add(t.id);
        if (unreadId !== null) failedNow.set(unreadId, 'search_failed');
        if (searchFailed) addGap({ code: 'reading_not_finished', why: 'search_failed' });
        // A flagged move this step did not read keeps the span of the moves open, so the next check finds it again:
        // one that had no place in the request (the step reads three things, and a search's own thing takes one), or
        // the one whose search failed. Such a move is never said to have been looked into (the "moved" line, below).
        movesNotRead = flagged.filter((t) => t.kind === 'move' && (t.id === unreadId || !handedOwn.some((h) => h.id === t.id))).map((t) => t.id);
        if (movesNotRead.length === 0) movesHandled = true;
        else movesReadHere = moves.filter((m) => readingDone.has(m.id)).map((m) => m.id);
        decide('paid_two', checked.verdict, {
          itemId: finding?.thing.id ?? null, sentence: finding ? sentenceOf(checked) : null,
          ...(searchFailed ? { searchFailed: true, notRead: unreadId } : {}), ...(movesNotRead.length > 0 ? { movesNotRead } : {}),
        });
      }
    }
  }

  // The spent things are given up by a check that says their own short line, and shows them under it. A check with
  // something else to say first leaves them waiting: a finding (so a read-through beside them keeps its effect), a
  // wrong-if code met, a price test met for the first time (its line is said once too). And one check gives up no
  // more than its update shows. A thing that waits is not read and not paid for: it keeps its count.
  const giveUpWaits = finding !== null || (price.applies && price.hit !== null) || (date.applies && date.first) || (stop !== null && !stopSame && !stopHeld);
  const givenUp = giveUpWaits ? [] : spent.slice(0, GIVEN_UP_SHOWN_MAX);
  const givenUpIds = new Set(givenUp.map((t) => t.id));
  if (spent.length > 0) {
    const named = givenUp.map((t) => ({ id: t.id, kind: t.kind, failed: failedOf(t.id), why: hasText(unreadBefore[t.id]?.why) ? unreadBefore[t.id].why : null }));
    if (named.length > 0) addGap({ code: 'reading_given_up', things: named });
    decide('given_up', named.length > 0 ? 'not_read_again' : 'waits', { things: named, after: READING_FAILED_MAX, waiting: spent.filter((t) => !givenUpIds.has(t.id)).map((t) => t.id) });
  }
  for (const id of spentIds) { if (givenUpIds.has(id)) readingDone.add(id); else readingDone.delete(id); }

  // ── 5. the result ──────────────────────────────────────────────────────────
  // a check woken for a move with no unusual day in its span: the wake's own move of record when it carries one; the
  // night's stored figure only when no wake carries a move (the replay's cases, and a wake made before rule plan-wake/2)
  const nightMove = wokenBy.includes('unusual_move') && wakeMoves.length === 0 ? nightMoveOf({ sessions, night }) : null;
  const moved = moves[0] ?? (wokenBy.includes('unusual_move') ? wakeMoves[0] ?? (nightMove === null ? null : withoutSplitFund(nightMove, fundSplits)) : null);
  // a move whose fund's or market's move is not stored: the gap is recorded, never the result, and the "moved" line
  // states the parts that are stored (ruling 2 on session 1)
  const fundStored = moved !== null && Number.isFinite(moved.fundMove);
  const marketStored = moved !== null && Number.isFinite(moved.marketMove);
  if (moved !== null) for (const s of splitSidesOf(moved, fundSplits)) addGap({ code: s.reason, symbol: s.symbol, day: s.day });
  if (moved !== null && !(fundStored && marketStored)) addGap({ code: 'moves_not_stored', symbol, day: moved.day, fundStored, marketStored });
  const ruled = gapsRuledOf(gaps, { gapRuns: first ? null : last.gapRuns });
  const applies = {
    wrong_if: price.applies && price.hit !== null,
    strained: date.applies && date.first ? true : finding !== null && (finding.verdict === 'strained' || finding.verdict === 'wrong_if_claim'),
    data_gap: ruled.isGapResult,
    read_through: finding !== null && finding.verdict === 'read_through',
    quiet: true,
  };
  const result = CHECK_RESULT_ORDER.find((r) => applies[r]);
  const paidSteps = paid.filter((p) => p.called).length;
  const heldUnread = rested && readable.length > 0;
  // "We found no public cause." is said only of a move a paid reading looked into: a flagged move that had no place
  // in the second step is stated alone, and waits for the next check
  const movedLooked = moved !== null && paidSteps > 0 && !movesNotRead.includes(moved.id);
  // a move already stated is not stated again in the very same words: the line with no reading is said once
  const movedSayable = moved !== null && !(!movedLooked && !first && last.moveSaid === moved.day);
  // the quiet check that completes a strained plan's calm checks returns it to holding (ruling 2 of the go)
  const strainedBefore = before.state === 'strained';
  const returnsToHolding = result === 'quiet' && strainedBefore && before.calmChecks + 1 >= CALM_CHECKS_TO_HOLDING;

  let reason;
  let line = null;
  if (result === 'wrong_if') {
    reason = 'price_hit';
    line = codeLineOf('wrong_if_price', { symbol, close: price.hit.close, day: price.hit.day, side: price.hit.side, level: price.hit.level, night });
  } else if (result === 'strained' && date.applies && date.first) {
    reason = 'date_reached';
    line = codeLineOf('strained_date_passed', { day: date.day, night });
  } else if (result === 'strained' || result === 'read_through') {
    reason = finding.verdict === 'wrong_if_claim' ? 'wrong_if_claimed' : finding.verdict === 'strained' ? 'model_strained' : 'model_read_through';
    // a wrong-if the model believes was met is always said in code's words, as not confirmed (the approved line);
    // the model's own sentence, when it passed, is kept for "what we know" only. Code's fallback line is the thing's
    // own: a headline's or a found page's, a report's, a move's (ruling 3 on session 1). On a report there is no
    // sentence of the model's here at all: `finding.line` is null
    line = finding.line && finding.verdict !== 'wrong_if_claim'
      ? { text: finding.line, by: 'model', code: null }
      : codeLineOf(fallbackLineCodeOf({ verdict: finding.verdict, kind: finding.thing.kind }), fallbackFactsOf(finding.thing, { symbol, night }));
  } else if (result === 'data_gap') {
    reason = ruled.resultGap.code;
    if (ruled.lineGap) line = codeLineOf(gapLineCodeOf(ruled.lineGap), { symbol: ruled.lineGap.symbol ?? symbol, period: ruled.lineGap.period ?? null, day: ruled.lineGap.day ?? null, night });
  } else if (movedSayable) {
    // the move line wins over the "back to holding" line; the health change is on the update's health fields
    reason = movedLooked ? 'moved_nothing_found' : 'moved_no_reading';
    line = codeLineOf(movedLineCodeOf({ found: movedLooked, fundStored, marketStored }), { symbol, move: moved.move, fundMove: moved.fundMove, marketMove: moved.marketMove, day: moved.day, night });
  } else {
    reason = heldUnread ? 'rest_turn' : paidSteps > 0 ? 'nothing_flagged' : 'nothing_new';
    // the check that returns a strained plan to holding says so, once (ruling 10 on session 1). A rest turn that
    // holds unread things has nothing else to say; any other quiet check says "nothing new"
    if (returnsToHolding) line = codeLineOf('back_to_holding', { symbol });
    else if (!heldUnread) line = first ? codeLineOf('quiet_first', { symbol }) : codeLineOf('quiet', { symbol, lastCheckDay: last.night, night });
  }

  // ── the health the result implies ──────────────────────────────────────────
  let after;
  if (result === 'wrong_if') after = { state: 'broken', strainedChecks: 0, calmChecks: 0 };
  else if (result === 'strained') after = { state: 'strained', strainedChecks: (strainedBefore ? before.strainedChecks : 0) + 1, calmChecks: 0 };
  else if (result === 'data_gap') after = { ...before };
  else if (result === 'read_through') after = { state: 'holding', strainedChecks: 0, calmChecks: 0 };
  else if (!strainedBefore) after = { state: 'holding', strainedChecks: 0, calmChecks: 0 };
  // a quiet check on a strained plan, paid or free, a rest turn too: one more check in the row with no new strained
  // result (ruling 2). What a rest turn left unread stays new, and the next check reads it.
  else if (returnsToHolding) after = { state: 'holding', strainedChecks: 0, calmChecks: 0 };
  else after = { state: 'strained', strainedChecks: before.strainedChecks + 1, calmChecks: before.calmChecks + 1 };
  decide('result', result, { reason, applies: Object.fromEntries(CHECK_RESULT_ORDER.map((r) => [r, applies[r]])), paidSteps });
  decide('health', after.state, { before, after });

  // ── only code ends a plan: here, and only on the price wrong-if code tested ──
  const ends = price.applies && price.hit !== null
    ? { by: ENDED_BY_CODE, reason: ENDED_REASON_PRICE, at: nowIso, day: price.hit.day, close: price.hit.close, level: price.hit.level, side: price.hit.side, storyLine: storyEndedLineOf({ day: price.hit.day, night }) }
    : null;

  // ── the items the result rests on, and "what we know" ──────────────────────
  let items = [];
  if (finding) items.push(itemViewOf(finding.thing, { symbol, quote: finding.thing.kind === 'headline' || finding.thing.kind === 'found' ? finding.quote : null }));
  // the things a reading gave up are shown once, as items, under their own short line (ruling 11 on session 1)
  items.push(...givenUp.map((t) => itemViewOf(t, { symbol })));
  if (!finding && result === 'data_gap') items.push(...things.map((t) => itemViewOf(t, { symbol }))); // ruling 7: a gap still shows what was found
  if (items.length === 0 && MOVED_LINES.includes(line?.code)) {
    items.push(itemViewOf(moved, { symbol }));
    // one check answering two move nights names each night a wake carries (the go of 23 Dec 2026, section 3.4)
    for (const m of wakeMoves) if (m.id !== moved.id) items.push(itemViewOf(m, { symbol }));
  }
  items = items.slice(0, UPDATE_ITEMS_MAX);
  // every move of record this check answers, whatever its line says: the record's and the update's own list
  const wokenMoves = wakeMoves.map((m) => itemViewOf(m, { symbol }));

  const known = { add: null, drop: null };
  const heldKnown = Array.isArray(plan.known) ? plan.known : [];
  if (finding && (result === 'read_through' || result === 'strained') && finding.line && hasText(finding.thing.url) && isIsoDay(finding.thing.publishedDate) && !heldKnown.some((k) => k?.source?.url === finding.thing.url)) {
    known.add = {
      kind: 'fact', symbol, text: finding.line, quote: finding.quote,
      source: { from: 'monitor', url: finding.thing.url, publishedDate: finding.thing.publishedDate, newsId: finding.thing.kind === 'headline' ? finding.thing.id : null, checkId },
      addedAt: nowIso,
    };
    const monitors = heldKnown.filter((k) => k?.source?.from === 'monitor');
    if (monitors.length >= KNOWN_MONITOR_MAX) known.drop = [...monitors].sort((a, b) => (String(a.addedAt) < String(b.addedAt) ? -1 : 1))[0];
  }
  decide('known', known.add ? 'entry_added' : 'none', { url: known.add?.source.url ?? null, dropped: known.drop?.source?.url ?? null });

  // ── the next check: always moved, through the wake job's own function (rule 11) ──
  let nextCheck = null;
  if (ends === null) {
    const answer = nextCheckAfterCheck({
      night, option: plan.choice.option, healthState: after.state, symbols: counted,
      earnings: readings?.earnings?.state === 'read' ? { bySymbol: readings.earnings.bySymbol } : {}, atNextSession: ruled.forward,
    });
    nextCheck = answer.ok
      ? { ok: true, date: answer.date, rule: answer.rule, earningsSymbol: answer.earningsSymbol, intervalSessions: answer.intervalSessions, earningsRead: answer.earningsRead, notRead: answer.notRead, reason: answer.reason, broughtForward: ruled.forward, ruleVersion: answer.ruleVersion }
      : { ok: false, code: answer.code, ruleVersion: answer.ruleVersion };
    decide('next_check', answer.ok ? (answer.rule ?? 'no_date') : answer.code, { date: answer.ok ? answer.date : null, broughtForward: ruled.forward, gapRuns: ruled.gapRuns });
  } else decide('next_check', 'plan_ended', {});

  // A line that ends "We will check again on the next market day." is said only for a gap that is still brought
  // forward, when the next check IS on that day. A gap past its three checks keeps its line without that sentence
  // (ruling 1 on session 1). A late report has no shorter line: past its three it is standing, not the result; if its
  // promise cannot be kept for another cause (the calendar ran out), the check has no line.
  if (line !== null && LINES_PROMISING_NEXT_DAY.includes(line.code)) {
    const kept = ruled.lineGap?.forward === true && nextCheck?.ok === true && nextCheck.date !== null && nextCheck.date === nextMarketDayOf(night);
    if (!kept) {
      const short = Object.hasOwn(LINE_WITHOUT_PROMISE, line.code) ? LINE_WITHOUT_PROMISE[line.code] : null;
      decide('line', short ? 'said_without_the_promise' : 'not_said_next_check_is_later', { code: line.code, broughtForward: ruled.lineGap?.forward === true, nextCheckDate: nextCheck?.ok === true ? nextCheck.date : null });
      line = short ? codeLineOf(short, { symbol: ruled.lineGap?.symbol ?? symbol }) : null;
    }
  }

  // ── what the next check reads ──────────────────────────────────────────────
  // a headline once read stays read, whether or not the vendor returns it tonight, so it is not paid for twice. The
  // list is cut from its front: the ones the vendor no longer returns go first, the ones it returns tonight last.
  const priorNews = first ? [] : last.seen?.news ?? [];
  const returned = new Set(news.state === 'read' ? news.known : priorNews);
  const newsSeen = [...priorNews.filter((id) => !returned.has(id)), ...priorNews.filter((id) => returned.has(id)), ...[...news.fresh, ...news.over].filter((i) => readingDone.has(i.id)).map((i) => i.id)];
  const saidMove = MOVED_LINES.includes(line?.code) ? moved.day : null;
  const reportsSeen = [...(first ? [] : last.seen?.reports ?? []), ...reports.fresh.filter((r) => readingDone.has(r.id)).map((r) => r.id)];
  // An unusual move that waits to be given up keeps the span it is read from open. So does a night whose stored prices
  // were not read (or do not hold the night): the days of the span were not looked at, so a move held from an earlier
  // check, or one in between, is still to be found. The moves this check did handle (a wake's own) are then kept as
  // seen, so the open span does not hand them in a second time.
  const movesWaiting = spent.some((t) => t.kind === 'move' && !givenUpIds.has(t.id));
  const movesDone = movesHandled && !movesWaiting;
  const movesSeen = [...(first ? [] : last.seen?.moves ?? []), ...givenUp.filter((t) => t.kind === 'move').map((t) => t.id), ...(movesDone && !pricesIn ? moves.map((m) => m.id) : []), ...movesReadHere];
  // What failed readings have left unread, thing by thing. A count stays until its thing is read or given up: a check
  // that made no reading on it (a rest turn, a refused reservation), or whose readings did not return it (the news
  // was not read, the vendor left the headline out for a night), neither adds to the count nor clears it. A reading
  // that failed adds one for each thing it was handed.
  const unreadCounts = {};
  for (const id of Object.keys(unreadBefore)) {
    if (readingDone.has(id) || failedOf(id) === 0) continue;
    unreadCounts[id] = { failed: failedOf(id), why: hasText(unreadBefore[id]?.why) ? unreadBefore[id].why : null };
  }
  for (const [id, why] of failedNow) if (!readingDone.has(id)) unreadCounts[id] = { failed: failedOf(id) + 1, why };
  // The list holds UNREAD_MAX things. Past it the oldest counts are dropped, and said: a thing whose count was dropped
  // is new again with no failed reading against it, so it can be read (and paid for) up to three more times.
  const unreadAll = Object.entries(unreadCounts);
  const unread = Object.fromEntries(unreadAll.slice(-UNREAD_MAX));
  if (unreadAll.length > UNREAD_MAX) decide('unread', 'oldest_dropped', { dropped: unreadAll.length - UNREAD_MAX, kept: UNREAD_MAX });
  // What the caller's next two reads must reach back to (the go of 23 Dec 2026, section 4.1). A headline this check left
  // unread (a reading that failed, a rest turn, a thing that waits to be given up) must be handed in again, so the next
  // news read starts no later than its day; a report that waits for its figures, or was left unread, the same for the
  // earnings read. Neither is ever later than this check's night. A day the last check left is kept while this night
  // could not tell whether it is still owed: the read failed, or a thing with a failed reading against it was not
  // returned tonight.
  const tonightIds = new Set([...movesAll, ...reports.fresh, ...reports.waiting, ...news.fresh, ...news.over].map((t) => t.id));
  const owedUnseen = Object.keys(unread).some((id) => !tonightIds.has(id));
  // A FIRST check whose read failed never read the days since the plan started: the next read still starts there.
  const heldFromOf = (key, wasRead) => {
    if (first) return wasRead ? [] : [key === 'news' ? startDay : madeSession];
    return isObject(last.readFrom) && isIsoDay(last.readFrom[key]) && (!wasRead || owedUnseen) ? [last.readFrom[key]] : [];
  };
  const earliestOf = (days) => [night, ...days].filter(isIsoDay).sort()[0];
  const readFrom = {
    news: earliestOf([...[...news.fresh, ...news.over].filter((i) => !readingDone.has(i.id)).map((i) => i.publishedDate), ...heldFromOf('news', news.state === 'read')]),
    earnings: earliestOf([...reports.waiting.map((r) => r.date), ...reports.fresh.filter((r) => !readingDone.has(r.id)).map((r) => r.date), ...heldFromOf('earnings', readings?.earnings?.state === 'read')]),
  };
  const carry = {
    night, checkId,
    seen: { news: [...new Set(newsSeen)].slice(-SEEN_NEWS_MAX), reports: [...new Set(reportsSeen)].slice(-SEEN_REPORTS_MAX), moves: [...new Set(movesSeen)].slice(-SEEN_MOVES_MAX) },
    closes: closesOf({ sessions, night }) ?? (first ? readings?.start ?? null : last.closes ?? null),
    priceTestedTo: price.applies ? price.testedTo : null,
    // the price test that cannot run: its cause, and the night a check first met it
    priceStopped: stopCause === null ? null : { why: stopCause, since: stopSince },
    unread,
    dateReached: (date.applies && date.reached) || (!first && last.dateReached === true),
    gapRuns: ruled.gapRuns,
    rested,
    movesSince: movesDone && pricesIn ? night : movesSince,
    moveSaid: saidMove ?? (first ? null : last.moveSaid ?? null),
    readFrom,
    // the headlines returned tonight that no finished reading covered: the next check owes them (see `news_owed`).
    // Null when tonight's news read failed: then every headline since the read's start is owed
    newsWaiting: news.state === 'read' ? [...news.fresh, ...news.over].filter((i) => !readingDone.has(i.id)).length : null,
  };

  // ── the record (rule 10) and the player's update ───────────────────────────
  const costUsd = paid.reduce((sum, p) => sum + (p.costUsd ?? 0) + (p.searchCostUsd ?? 0), 0);
  const health = { before, after: { ...after, at: nowIso, reason } };
  const record = {
    schema: CHECK_SCHEMA_ID, checkId, ruleVersion: PLAN_CHECK_RULE_VERSION, wordsVersion: PLAN_CHECK_WORDS_VERSION, promptVersions: { ...PROMPT_VERSIONS },
    planId: plan.planId, userId: plan.userId ?? null, planRev: plan.rev ?? null, symbol, night, nightCloseIso, at: nowIso,
    wakes: answered.map((w) => ({ wakeId: w.wakeId, reason: hasText(w.reason) ? w.reason : null })), wokenBy,
    since: { first, night: first ? null : last.night, checkId: first ? null : last.checkId ?? null, startDay },
    plan: { wrongIf: wrongIf === null ? null : structuredClone(wrongIf), wrongIfKind, counted: (Array.isArray(counted) ? counted : []).map((c) => (hasText(c) ? { symbol: c } : { symbol: c?.symbol, as: c?.as })), healthBefore: before },
    inputs: {
      prices: { state: readings?.prices?.state ?? null, source: readings?.prices?.source ?? null, sessions: structuredClone(sessions), splits: structuredClone(splits), ...(fundSplits.length > 0 ? { fundSplits: structuredClone(fundSplits) } : {}), start: first ? readings?.start ?? null : null },
      earnings: { state: readings?.earnings?.state ?? null, readAt: readings?.earnings?.readAt ?? null, bySymbol: isObject(readings?.earnings?.bySymbol) ? structuredClone(readings.earnings.bySymbol) : null },
      news: {
        state: readings?.news?.state ?? null, readAt: readings?.news?.readAt ?? null, cut: readings?.news?.cut === true, returned: news.known,
        items: [...news.fresh, ...news.over].map((i) => ({ id: i.id, title: i.title, url: i.url, source: i.source, publishedAt: i.publishedAt, bodyLength: i.bodyLength, bodyHash: i.bodyHash, bodyCut: i.bodyCut, new: true, handed: handedIds.has(i.id) })),
      },
    },
    decisions, paid, gaps: ruled.gaps, refusedClaim,
    result, reason, health, line, items, known: { add: known.add, drop: known.drop ? { url: known.drop.source?.url ?? null, addedAt: known.drop.addedAt ?? null } : null },
    moves: three, nextCheck, ends, paidSteps, costUsd, priceTest, carry,
    ...(wokenMoves.length > 0 ? { wokenMoves } : {}),
  };
  // a strained plan's quiet check that stays strained has nothing to tell the player; every other check does.
  // EVERY UPDATE HAS A LINE (ruling 8 on session 1): a check with no line sends no update, and the record names why,
  // so the night script can count a check that had items and no line.
  const silent = result === 'quiet' && after.state === 'strained' && !MOVED_LINES.includes(line?.code);
  const update = silent || line === null ? null : {
    schema: UPDATE_SCHEMA_ID, updateId: updateIdOf(checkId), checkId, planId: plan.planId, userId: plan.userId ?? null, symbol, night, at: nowIso,
    result, health: { before: before.state, after: after.state }, wokenBy,
    line: { text: line.text, by: line.by, code: line.code }, items, moves: three,
    figures: items.some((i) => i.kind === 'report') ? 'earnings_per_share_only' : null,
    priceTest,
    knownAdded: known.add !== null, planEnded: ends !== null, nextCheckDate: nextCheck?.ok ? nextCheck.date : null, wordsVersion: PLAN_CHECK_WORDS_VERSION,
    read: readBlockOf({ symbol, readings, news, sessions, night }),
    ...(wokenMoves.length > 0 ? { wokenMoves } : {}),
  };
  record.updateNotSent = update !== null ? null : silent ? 'strained_quiet' : items.length > 0 ? 'no_line_with_items' : 'no_line';
  return { ran: true, checkId, result, reason, health, line, items, known, nextCheck, ends, paidSteps, costUsd, priceTest, carry, record, update };
}
