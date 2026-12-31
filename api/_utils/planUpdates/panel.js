// api/_utils/planUpdates/panel.js
//
// Beta task 3.3, the update panel — WHAT ONE FOLLOWED PLAN'S PANEL SAYS, pure: codes, days and stored lines, built from
// what reader.js read. No store, no clock, no network, no model. The words a player reads for a code are the screens'
// (session 3, on the founder's approved lines); the only sentences here are ones already stored or already approved:
// the update's own line as the check stored it, the plan's own sentences, the check's line for a price test that
// cannot run, and the scan's own word and line.
//
// THE ROW'S STATE COMES FROM THE PLAN (the plan thread's ruling of 24 Dec 2026, finding 2): its own `lastCheck`, `health`
// and `nextCheck`. An update, when there is one, adds to it. A check can run and store no update (a strained plan's
// quiet check): the row then still says the check ran, and the head says there is nothing new to read.
//
// A STORED LINE IS SHOWN AS STORED. `line.text` leaves here byte for byte, whoever wrote it (`line.by`: code or the
// model). Nothing here trims, joins or rewords it.
//
// THE PARTS, in the order the panel draws them:
//   check    the row's "last check" state, the day of that check and the next check's day (part C)
//   head     the code of the head's one fixed line: the check's result and whether a part of the idea has no source
//   update   the newest update: its line, its items, the price test's standing line, why it came early (part F), what it
//            read (part D, only when the update holds the block), and what the player answered
//   earlier  the checks before it: day and stored line (answer 13)
//   parts    the idea's two parts and each one's source state (the second question)
//   test     the plan's own test and, for a dated one, whether its day has passed
//   price    the price since following (part E; since.js), and the same line day by day, in tenths of a percent
//   scan     the nightly scan's read on this stock for the player's archetype (the third question)
//   actions  which answers are open, and which one code puts first (part B)
//   calendar what happened on the plan and what is set to come, by day (monitoring in tabs, the server half; calendar.js)
//   sources  the sources the plan's research counted, one a site, and `level`, the evidence level stored with them (sources.js)
//   companyInfo  the stock's name, its industry, and which stock list that came from
//   pattern  how many of the archetype's steps hold tonight, the first that does not, and whether the replay has an answer (pattern.js)
//   notes    one page a week: its days, its code and numbers, and what the player did (notes.js)
//
// A PART MADE ELSEWHERE COMES IN WHOLE. The calendar, the sources, the pattern and the notes are built by their own files and handed in finished;
// one that could not be read or built is null here and takes nothing with it (reader.js).
//
// WHAT A PLAYER NEVER GETS FROM HERE: an id of a check or of an item, a cost, a count of calls or searches, a reason code
// of the check, the plan's research whole. `read`'s four are counts of what was read (planChecks/updates.js).

import {
  ANSWERS, CHECK_RESULTS, EARLIER_MAX, FUND_LEFT_OUT, HEAD_WITH_PARTS, HEALTH_STATES, KEEP_FIRST_STATES, MARKS, PANEL_VERSION, PART_NOT_APPLICABLE,
  PART_OPEN, PRICE_WITHHELD, WAKE_BY_MOVE, WAKE_ON_DATE, WAKE_REASONS,
} from './model.js';
import { tenthsText } from './since.js';
import {
  NO_FAMILY_WHY, ROW, SCAN_ANSWERS, SCAN_READ_STATES, STOCK_INDUSTRIES, checkLineOf, dayAheadOf, etDateOf, linkOf, listIndustryOf, percentWordsOf, premiseOf, scanViewOf, updateReadOf,
} from './source.js';

const FOLLOWING = 'following';
const hasText = (s) => typeof s === 'string' && s.trim().length > 0;
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isDay = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(`${d}T12:00:00.000Z`));
const isIsoTime = (t) => typeof t === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(t) && Number.isFinite(Date.parse(t));
// a field is sent as the plain value it is, or as null: never an object by reference
const text = (v) => (hasText(v) ? v : null);
const number = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
/** A day anywhere at the head of a time ("2026-12-18T14:00:00.000Z"), or the day itself; null when it is neither. */
const dayOfStamp = (v) => (typeof v === 'string' && isDay(v.slice(0, 10)) ? v.slice(0, 10) : null);

// ── the row's state (part C) ────────────────────────────────────────────────

/** The plan's own last check: undefined when none has run; null when what is stored is not one this build can read. */
export function lastCheckOf(plan) {
  const c = plan?.lastCheck;
  if (c === null || c === undefined) return undefined;
  if (!isObject(c) || !isDay(c.night) || !CHECK_RESULTS.includes(c.result)) return null;
  return { night: c.night, result: c.result, checkId: hasText(c.checkId) ? c.checkId : null };
}

/**
 * The day a plan ended, or null while it is followed: the day of the close that ended it where the plan keeps one (its own
 * price test's; the check runs the morning after), else the Eastern day it was ended on. The board's row says the same day.
 */
export const endedDayOf = (plan) => (plan.status === FOLLOWING ? null : isDay(plan.ended?.day) ? plan.ended.day : typeof plan.ended?.at === 'string' ? etDateOf(plan.ended.at) : null);

const STATE_OF_RESULT = Object.freeze({ quiet: 'quiet', read_through: 'read_through', data_gap: 'gap', strained: 'strained' });

/**
 * The "last check" state of a plan's row and of its panel: `{ code, day, words, next, on }`.
 *   code   model.js CHECK_STATES; null when the plan's stored check cannot be read (the row then draws nothing: never a guess)
 *   day    the night of the plan's last check, and `words` that day as the board writes a day ("Dec 30")
 *   next   the next check: `{ day, words, due }`, or null. `due`: its day is today or has passed (`todayEt`, the Eastern
 *          day of the read). A DAY THAT HAS PASSED IS NOT SENT: `day` and `words` are then null and `due` alone says it,
 *          by the board row's own rule for a day to come (directionPlans/row.js ahead: today is still said), so a
 *          screen prints the day it is sent and compares no dates. Null for an ended plan, for a plan with no next
 *          day, and WHILE CHECKS DO NOT RUN (`checksOn` false: answer 9, no day is promised that no job will keep)
 *   on     whether checks run
 */
export function checkStateOf({ plan, todayEt, checksOn }) {
  const following = plan?.status === FOLLOWING;
  const last = lastCheckOf(plan);
  const strained = plan?.health?.state === 'strained';
  let code;
  if (!following) code = 'ended';
  else if (last === undefined) code = 'not_checked';
  else if (last === null) code = null;
  else if (strained) code = 'strained';
  // a result that ends a plan, on a plan still followed: the two do not agree, so nothing is said
  else code = STATE_OF_RESULT[last.result] ?? null;
  const day = last ? last.night : null;
  const nextDay = following && checksOn === true && isDay(plan?.nextCheck?.date) ? plan.nextCheck.date : null;
  // the day as it is said: itself while it is today or ahead, and not at all once it has passed
  const said = dayAheadOf(nextDay, todayEt);
  return {
    code, day, words: ROW.dayOf(day, todayEt),
    next: nextDay === null ? null : { day: said, words: ROW.dayOf(said, todayEt), due: !isDay(todayEt) || nextDay <= todayEt },
    on: checksOn === true,
  };
}

// ── an update, as a player may read it ──────────────────────────────────────

/**
 * Can this update be answered (kept, marked, asked about again)? Its answer's entry is made of the update's own time,
 * result and wake reasons (ideaEvents/model.js), so each must be there and of its kind.
 */
export function isAnswerable(update) {
  return isObject(update) && hasText(update.updateId) && hasText(update.planId) && isIsoTime(update.at) && CHECK_RESULTS.includes(update.result)
    && Array.isArray(update.wokenBy) && update.wokenBy.some(hasText);
}

const moveText = (m) => (number(m) === null ? null : percentWordsOf(m));

/** One item of an update, by its kind, named field by named field: a report, a price move, or a headline or found page. */
function itemViewOf(item, todayEt) {
  if (!isObject(item) || !hasText(item.kind)) return null;
  if (item.kind === 'report') {
    return { kind: 'report', symbol: text(item.symbol), date: text(item.date), words: ROW.dayOf(item.date, todayEt), period: text(item.period), epsActual: number(item.epsActual), epsEstimate: number(item.epsEstimate) };
  }
  if (item.kind === 'move') {
    return {
      kind: 'move', symbol: text(item.symbol), day: text(item.day), words: ROW.weekdayOf(item.day, todayEt), move: number(item.move), moveText: moveText(item.move),
      fundSymbol: text(item.fundSymbol), fundMove: number(item.fundMove), fundMoveText: moveText(item.fundMove),
      marketSymbol: text(item.marketSymbol), marketMove: number(item.marketMove), marketMoveText: moveText(item.marketMove),
    };
  }
  return {
    kind: item.kind, title: text(item.title), url: text(item.url), publication: text(item.publication), publishedDate: text(item.publishedDate),
    words: ROW.dayOf(dayOfStamp(item.publishedDate), todayEt), quote: text(item.quote),
  };
}

/**
 * The line of a price test that cannot run, by its cause as an update stores it (`priceTest.why`). A COPY of the check's
 * own rule (planChecks/free.js gapLineCodeOf: a cause that lasts has the "can no longer test" line; any other, "could
 * not test at this check"), written again because that file loads the check's readers; panel.test.js holds the two
 * equal for every cause. A cause not listed has no line.
 */
export const PRICE_TEST_LINE_OF = Object.freeze({
  price_level_unset: 'price_test_not_run',
  price_not_trusted: 'price_test_stopped',
  'price_not_trusted:list_not_read': 'price_test_not_run',
  price_split_no_ratio: 'price_test_stopped',
  price_splits_unknown: 'price_test_not_run',
  calendar_short: 'price_test_not_run',
});

/**
 * The price test's standing line: null on a plan with no price test (or a flag that cannot be read); `running: true`
 * with no line while it runs; else the check's own approved line for its cause, with the day it stopped. The check says
 * that line ONCE, as the result's line of the check that met the cause: there `line` is null here, so the screen does
 * not say it twice.
 */
function priceTestViewOf(update, todayEt) {
  const t = update.priceTest;
  if (!isObject(t)) return null;
  if (t.running === true) return { running: true, since: null, sinceWords: null, line: null };
  if (t.running !== false) return null;
  const code = hasText(t.why) && Object.hasOwn(PRICE_TEST_LINE_OF, t.why) ? PRICE_TEST_LINE_OF[t.why] : null;
  const said = code !== null && update.line?.code === code;
  const since = isDay(t.since) ? t.since : null;
  return { running: false, since, sinceWords: ROW.dayOf(since, todayEt), line: code === null || said || !hasText(update.symbol) ? null : checkLineOf(code, { symbol: update.symbol }).text };
}

/** The update's own line, as stored: its text byte for byte, and who wrote it. Null when the update holds none. */
const lineViewOf = (line) => (isObject(line) && typeof line.text === 'string' && line.text.length > 0 ? { text: line.text, by: text(line.by) } : null);

const reasonsOf = (update) => (Array.isArray(update?.wokenBy) ? update.wokenBy.filter((r) => WAKE_REASONS.includes(r)) : []);

/**
 * The newest update as the panel shows it.
 * @param {object} update   the stored update (the player's own, of this plan)
 * @param {object} a
 * @param {boolean} a.current    it is the update of the plan's last check
 * @param {{ mark: string|null, answers: string[] }} a.answered  what the player already answered on it
 */
function updateViewOf(update, { current, answered, todayEt }) {
  const reasons = reasonsOf(update);
  // "why now": only when the stored update says a price move woke its check, and names the moves
  const moves = reasons.includes(WAKE_BY_MOVE) && Array.isArray(update.wokenMoves) ? update.wokenMoves.map((m) => itemViewOf(m, todayEt)).filter((m) => m?.kind === 'move') : [];
  const read = updateReadOf(update);
  const before = HEALTH_STATES.includes(update.health?.before) ? update.health.before : null;
  const after = HEALTH_STATES.includes(update.health?.after) ? update.health.after : null;
  return {
    updateId: update.updateId,
    night: update.night, words: ROW.dayOf(update.night, todayEt),
    result: CHECK_RESULTS.includes(update.result) ? update.result : null,
    current,
    // woken, and NOT on its own date: the check came early. A check that was due that night came on time, whatever
    // else joined it (a report set for the same day, a price move): its own date is among the reasons (review UP7-1)
    early: reasons.length > 0 && !reasons.includes(WAKE_ON_DATE),
    line: lineViewOf(update.line),
    items: (Array.isArray(update.items) ? update.items : []).map((i) => itemViewOf(i, todayEt)).filter((i) => i !== null),
    figures: text(update.figures),
    priceTest: priceTestViewOf(update, todayEt),
    was: before !== null && after !== null && before !== after ? { state: before, words: ROW.health[before] } : null,
    planEnded: update.planEnded === true,
    why: moves.length > 0 ? moves : null,
    // what the check read: only when the update holds the block (one stored before the check wrote it has none: no part D)
    ...(read === null ? {} : { read }),
    answerable: isAnswerable(update),
    mark: MARKS.includes(answered?.mark) ? answered.mark : null,
    answers: Object.values(ANSWERS).filter((a) => Array.isArray(answered?.answers) && answered.answers.includes(a)),
  };
}

/** An earlier check, in the short list: its day, its result and its stored line. */
const earlierViewOf = (update, todayEt) => ({ night: update.night, words: ROW.dayOf(update.night, todayEt), result: CHECK_RESULTS.includes(update.result) ? update.result : null, line: lineViewOf(update.line) });

// ── the idea's two parts, and its test ──────────────────────────────────────

/**
 * The two parts of the idea, each with its source's state as the plan's saved research holds it, and the part's own
 * sentences (they are the plan's, already a player's to read). A part that does not apply is null: it is not drawn.
 * `open`: how many parts have no source.
 */
export function partsOf(research) {
  const premiseState = premiseOf(research);
  const linkState = linkOf(research);
  const chosen = hasText(research?.choice?.symbol) ? (Array.isArray(research.candidates) ? research.candidates : []).find((c) => c?.symbol === research.choice.symbol) ?? null : null;
  const premise = premiseState === PART_NOT_APPLICABLE ? null : { state: premiseState, open: PART_OPEN.premise.includes(premiseState), claim: text(research?.premise?.claim), line: text(research?.premise?.line) };
  const link = linkState === PART_NOT_APPLICABLE ? null : { state: linkState, open: PART_OPEN.link.includes(linkState), sells: text(chosen?.sells), ifRight: text(chosen?.ifRight) };
  return { premise, link, open: [premise, link].filter((p) => p?.open === true).length };
}

/**
 * The plan's own test, as stored, and for a test with a date of its own that day: `passed` once the day is behind the
 * read's Eastern day, so a screen says its answer was due and never "Answer by" a day that has gone.
 */
export function testOf(research, todayEt) {
  const w = research?.fields?.wrongIf;
  if (!isObject(w) || !hasText(w.text)) return null;
  const day = w.check === 'date' && isDay(w.value?.date) ? w.value.date : null;
  return { line: w.text, check: text(w.check), answerBy: day === null ? null : { day, words: ROW.weekdayOf(day, todayEt), passed: !isDay(todayEt) || day < todayEt } };
}

// ── the price since following, and the scan's read ──────────────────────────

/** since.js's answer with its days in words and each percent as a figure and as text. Null for a plan that has ended. */
function priceViewOf(price, { symbol, todayEt }) {
  if (price === null) return null;
  if (price?.state !== 'shown') return { state: 'withheld', why: PRICE_WITHHELD.includes(price?.why) ? price.why : 'not_read' };
  const percentOf = (tenths) => ({ percent: tenths / 10, text: tenthsText(tenths) });
  return {
    state: 'shown', from: price.from, fromWords: ROW.dayOf(price.from, todayEt), through: price.through, throughWords: ROW.dayOf(price.through, todayEt),
    stock: { symbol, ...percentOf(price.stock.tenths) },
    fund: price.fund ? { symbol: price.fund.symbol, ...percentOf(price.fund.tenths) } : null,
    fundLeftOut: FUND_LEFT_OUT.includes(price.fundLeftOut) ? price.fundLeftOut : null,
    series: price.series.map(({ day, stock, fund }) => ({ day, stock, fund })),
  };
}

// ── the company ─────────────────────────────────────────────────────────────

/**
 * The stock's name as the plan holds it, and its industry: the game's own list first, else the wider research list's, in
 * the screener's own words. `list` says which. Null where neither gives one: never a guess from the sector.
 */
export function companyInfoOf(plan) {
  const symbol = text(plan.choice?.symbol);
  const game = symbol !== null && Object.hasOwn(STOCK_INDUSTRIES, symbol) ? text(STOCK_INDUSTRIES[symbol]) : null;
  const wider = symbol !== null && game === null ? text(listIndustryOf(symbol)) : null;
  return { name: text(plan.choice?.name), industry: game ?? wider, list: game !== null ? 'game' : wider !== null ? 'research' : null };
}

/**
 * The third question: the nightly scan's read on this stock for the player's archetype, cut to what a player may be sent
 * (the read's own view), with its own approved word and line and the night it rests on. `play`: the way into "Play the
 * pattern" is there only for a found setup AND while the plan page's picture is on (answer 10). A player whose archetype
 * has no pattern, or who has no archetype, gets which of the two. Null for a plan that has ended.
 * `labels`: THE READ'S OWN LABELS GO WITH ITS LINE ("Look only", and for some patterns a second one about results). They
 * are the read's own words, every read carries them, and a found setup's line names a stop and a target: it is never
 * sent without them (review UP4-1).
 */
function scanPartOf(scan, { symbol, todayEt, pictureOn }) {
  if (scan === null) return null;
  const read = scan?.ok === true ? scan.read : null;
  if (read?.state === SCAN_READ_STATES.noFamily) return { state: 'no_pattern', why: read.why === NO_FAMILY_WHY.noArchetype ? 'no_archetype' : 'no_family' };
  if (read?.state !== SCAN_READ_STATES.read) return { state: 'not_read' };
  const view = scanViewOf(read);
  const stock = view.stocks.find((s) => s.symbol === symbol) ?? null;
  if (stock === null) return { state: 'not_read' };
  // the stock's own labels, else the read's; a read that carries none at all is not sent (no job writes one)
  const said = (list) => list.filter((l) => hasText(l));
  const labels = said(stock.labels).length > 0 ? said(stock.labels) : said(view.labels);
  if (labels.length === 0) return { state: 'not_read' };
  return {
    // `answerWord`: the scan's own word for its answer, under the name the plan page's picture sends it by
    state: 'read', answer: stock.answer, answerWord: stock.word, line: stock.line, night: stock.night, nightWords: ROW.dayOf(stock.night, todayEt),
    labels,
    play: stock.answer === SCAN_ANSWERS.found && pictureOn === true,
  };
}

// ── the pattern's state on a followed plan's short row ───────────────────────

/** Why a short row has no answer to say: the player's agent has no archetype, the archetype has no pattern, or there is no read for the stock. */
export const ROW_PATTERN_WHY = Object.freeze({ noArchetype: 'no_archetype', noPattern: 'no_pattern', noRead: 'no_read' });
/** The read's answers a short row says, each for one night. Anything else the read holds for a stock is no answer. */
const ROW_PATTERN_ANSWERS = Object.freeze([SCAN_ANSWERS.found, SCAN_ANSWERS.waiting, SCAN_ANSWERS.nothingYet, SCAN_ANSWERS.notJudged]);

/**
 * THE PATTERN'S STATE ON A FOLLOWED PLAN'S SHORT ROW (the plan thread's page of 31 Dec 2026, part 1): the read's answer
 * for the plan's own stock, the night that answer is for, and, where there is no answer, why. `archetype` is the id of
 * the archetype the read was made by, which the screen names. Pure: handed the scan's read as the reader made it.
 *   - THE NIGHT IS THE READ'S OWN, as the read holds it for this stock: never today, never the latest market night.
 *   - A STOCK WITH NO READ IS NEVER "NOTHING YET". A stock that is not on the scan's list, a night with no row for it,
 *     a scan that has not finished a night: each is `no_read`, with no answer and no night.
 *   - A read that could not be made for this plan at all (not the player's, not a plan the read knows) is no piece: null.
 * @param {object} a
 * @param {object|null} a.got     the scan's read door's answer: `{ ok: true, read }`, or `{ ok: false }`
 * @param {string|null} a.symbol  the plan's own stock
 * @param {string} a.todayEt      the Eastern day of the read, for the night's words alone
 * @returns {{ archetype: string|null, answer: string|null, night: string|null, nightWords: string|null, why: string|null }|null}
 */
export function rowPatternOf({ got, symbol, todayEt }) {
  const read = got?.ok === true ? got.read : null;
  const none = (why) => ({ archetype: text(read.archetype), answer: null, night: null, nightWords: null, why });
  if (read?.state === SCAN_READ_STATES.noFamily) return none(read.why === NO_FAMILY_WHY.noArchetype ? ROW_PATTERN_WHY.noArchetype : ROW_PATTERN_WHY.noPattern);
  if (read?.state !== SCAN_READ_STATES.read) return null;
  const stock = scanViewOf(read).stocks.find((s) => s.symbol === symbol) ?? null;
  if (stock === null || !ROW_PATTERN_ANSWERS.includes(stock.answer) || !isDay(stock.night)) return none(ROW_PATTERN_WHY.noRead);
  return { archetype: text(read.archetype), answer: stock.answer, night: stock.night, nightWords: ROW.weekdayOf(stock.night, todayEt), why: null };
}

// ── the head and the answers ────────────────────────────────────────────────

/** The code of the head's one fixed line (model.js HEAD_CODES). `shown`: the update of the plan's last check, or null. */
export function headCodeOf({ state, shown, open }) {
  if (state.code === null) return 'unreadable';
  if (state.code === 'ended') return shown?.result === 'wrong_if' ? 'wrong_if' : 'ended';
  if (state.code === 'not_checked') return 'not_checked';
  if (shown === null) return 'silent';
  if (!HEAD_WITH_PARTS.includes(shown.result)) return 'unreadable';
  return open > 0 ? `${shown.result}_open` : shown.result;
}

/**
 * Which answers are open, and which one code puts first (part B).
 *   keep    the plan is followed and its last check stored an update that can be answered
 *   again   the plan is followed and requests for a check are open (`requestsOn`: the wakes' switch; closed, no button)
 *   stop    the plan is followed
 *   mark    there is an update that can be marked (also on a plan that has ended)
 *   newIdea the plan has ended: the panel says why and offers a new idea
 *   first   'keep' after a quiet check, a read-through or a data gap; none on a strained plan, on one not checked yet
 *           and on one that has ended. Stop is never first.
 */
export function actionsOf({ following, state, shown, newest, requestsOn }) {
  const keep = following && shown !== null && isAnswerable(shown);
  return {
    first: keep && KEEP_FIRST_STATES.includes(state.code) ? ANSWERS.keep : null,
    keep,
    again: following && requestsOn === true,
    stop: following,
    mark: newest !== null && isAnswerable(newest),
    newIdea: !following,
  };
}

// ── the panel ───────────────────────────────────────────────────────────────

/**
 * One plan's panel.
 * @param {object} a
 * @param {object} a.plan        the stored plan, the signed-in player's own (the reader checked)
 * @param {{ updates: object[], more: boolean }} a.updates  the plan's updates, the newest first
 * @param {{ mark: string|null, answers: string[] }} [a.answered]  what the player answered on the newest update
 * @param {object|null} a.price  since.js sinceOf's answer; `{ state: 'withheld', why: 'not_read' }`; null for an ended plan
 * @param {object|null} a.scan   the archetype's read (`{ ok, read }`); anything else reads as not read; null for an ended plan
 * @param {string} a.todayEt     the Eastern day of the read
 * @param {boolean} a.checksOn   whether checks run (the check's switch)
 * @param {boolean} a.requestsOn whether a player may ask for a check (the wakes' switch)
 * @param {boolean} a.pictureOn  whether the plan page's picture is on
 * @param {object|null} [a.calendar]  calendar.js calendarOf's answer; null when it could not be made
 * @param {object[]|null} [a.sources]  sources.js sourcesOf's answer; null when the plan's research could not be read
 * @param {string|null} [a.level]      sources.js storedLevelOf's answer
 * @param {object|null} [a.pattern]    pattern.js patternOf's answer; null when the scan's read could not be read
 * @param {object|null} [a.notes]      notes.js notesOf's answer; null when they could not be made
 */
export function panelOf({ plan, updates, answered = null, price, scan, todayEt, checksOn, requestsOn, pictureOn, calendar = null, sources = null, level = null, pattern = null, notes = null }) {
  const following = plan.status === FOLLOWING;
  const symbol = text(plan.choice?.symbol);
  const state = checkStateOf({ plan, todayEt, checksOn });
  const list = Array.isArray(updates?.updates) ? updates.updates.filter(isObject) : [];
  const newest = list[0] ?? null;
  const lastCheckId = lastCheckOf(plan)?.checkId ?? null;
  const current = newest !== null && lastCheckId !== null && newest.checkId === lastCheckId;
  const shown = current ? newest : null;
  const parts = partsOf(plan.research);
  const health = HEALTH_STATES.includes(plan.health?.state) ? plan.health.state : null;
  const endedDay = endedDayOf(plan);
  const earlier = list.slice(1, 1 + EARLIER_MAX);
  return {
    version: PANEL_VERSION,
    planId: plan.planId, rev: plan.rev, symbol, name: text(plan.choice?.name),
    following,
    ended: following ? null : { by: text(plan.ended?.by), reason: text(plan.ended?.reason), day: endedDay, words: ROW.dayOf(endedDay, todayEt) },
    check: state,
    health: health === null ? null : { state: health, words: ROW.health[health] },
    head: { code: headCodeOf({ state, shown, open: parts.open }) },
    update: newest === null ? null : updateViewOf(newest, { current, answered, todayEt }),
    earlier: { items: earlier.map((u) => earlierViewOf(u, todayEt)), more: list.length > 1 + EARLIER_MAX || (updates?.more === true) },
    parts,
    test: testOf(plan.research, todayEt),
    price: priceViewOf(price, { symbol, todayEt }),
    scan: scanPartOf(scan, { symbol, todayEt, pictureOn }),
    actions: actionsOf({ following, state, shown, newest, requestsOn }),
    calendar,
    sources, level,
    companyInfo: companyInfoOf(plan),
    pattern,
    notes,
  };
}
