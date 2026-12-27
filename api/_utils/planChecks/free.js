// api/_utils/planChecks/free.js
//
// Beta task 3.2 — THE FREE STEP: everything about a check that code decides from what is free to read, with no model.
// Pure: no clock, no store, no network. Each function answers one question and says the facts it answered on, so
// check.js can record every decision with its reason (rule 10).
//
//   priceTestOf    a `price` wrong-if against each stored close since it was last tested (ruling 3). Closes only. At
//                  the level counts; a cent short does not. A stored exact split after the level's day restates the
//                  level by its ratio (source.js, the nightly prices' own rule). A split with no exact ratio, a split
//                  answer that was never recorded, or a day on the "not trusted" list between the level's day and the
//                  night makes the test a gap by name. A market day with no stored price is a gap by name, and the
//                  other days are still tested. Only this function can find a wrong-if that ends a plan.
//   dateTestOf     a `date` wrong-if: has its day come? Code can tell that and nothing else, so the day passing is
//                  said once and never ends a plan (ruling 1).
//   reportsOf      the reports of the stock and its counted peers that no earlier check recorded (F-1's duty: compared
//                  against what earlier checks read, never against a fixed window). Figures are earnings per share
//                  only (ruling 5). A report whose figures are not out is a gap by name and stays new.
//   newsOf         the headlines the reader kept that no finished reading has seen, the newest first.
//   movesOf        the unusual moves since the last check, and the three moves side by side (addition 2): the stock's,
//                  its sector fund's and the market's over the same closes. No difference is computed, no cause said.
//                  Across a fund's own split that fund's side is withheld, never restated: not known for that stretch.
//   paidTurnOf     whether a strained plan's check may pay: its first three, then every second one (21 Dec).
//   gapsRuledOf    which gaps make the result `data_gap`, which bring the next check forward, and for how long
//                  (ruling 8: three checks in a row at most, then the plan's own schedule).

import { sessionAfter, priceLevelOf } from '../sharedResearch/formSchedule.js';
import { etDateOf } from '../sharedResearch/session.js';
import { earningsUnknownReasonOf } from '../planWakes/earnings.js';
import { splitFactorsOf, levelCentsAt, compareCloseToCents, restatedTo } from './source.js';
import {
  BODY_MAX_CHARS, BODY_MIN_CHARS, GAP_FORWARD_MAX, STEP_ONE_MAX_ITEMS, STRAINED_PAID_EVERY_CHECK, TITLE_MAX_CHARS,
  hasText, isIsoDay, isObject, isPos, reportIdOf, sha256,
} from './model.js';

const byDateAsc = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
const WALK_MAX = 800;

/**
 * The market days after `from`, up to and including `to`, on the calendar of record. Null when the walk leaves the
 * calendar's maintained years (never a guessed day).
 */
export function marketDaysAfter(from, to) {
  if (!isIsoDay(from) || !isIsoDay(to)) return null;
  const out = [];
  let d = from;
  for (let i = 0; i < WALK_MAX; i += 1) {
    d = sessionAfter(d, 1);
    if (d === null) return null;
    if (d > to) return out;
    out.push(d);
  }
  return null;
}

const dayBefore = (d) => new Date(Date.parse(`${d}T12:00:00.000Z`) - 86_400_000).toISOString().slice(0, 10);
/** The first market day on or after a day, on the calendar of record; null off it. */
export const marketDayOnOrAfter = (day) => (isIsoDay(day) ? sessionAfter(dayBefore(day), 1) : null);

/** The market day after `night`, on the calendar of record; null off it. */
export const nextMarketDayOf = (night) => (isIsoDay(night) ? sessionAfter(night, 1) : null);

/**
 * The gaps a check can meet. `result`: it makes the result `data_gap` when nothing stronger was found. `forward`: it
 * can heal by the next market day, so it brings the next check there (each gap for three checks in a row at most,
 * gapsRuledOf). `line`: code's line for it (lines.js), or null where the founder's table has none. A gap with neither
 * `result` nor `forward` is a standing gap: listed on every record, never the result, never moving the schedule.
 */
export const GAPS = Object.freeze({
  news_not_read: Object.freeze({ result: true, forward: true, line: 'gap_news' }),
  figures_not_out: Object.freeze({ result: true, forward: true, line: 'gap_figures' }),
  prices_not_in: Object.freeze({ result: true, forward: true, line: 'gap_prices' }),
  budget: Object.freeze({ result: true, forward: false, line: 'gap_budget' }),
  paused: Object.freeze({ result: true, forward: false, line: 'gap_paused' }),
  // the ledger refused the money because too many reservations were open at once (`open_full`): the reason is the
  // budget (rule 6), but the month's money is not used up, so the budget's line would be false. It clears in minutes:
  // the line is the reading's, and the check is tried again the next market day.
  budget_busy: Object.freeze({ result: true, forward: true, line: 'gap_reading' }),
  earnings_not_read: Object.freeze({ result: true, forward: true, line: 'gap_reading' }),
  reading_not_finished: Object.freeze({ result: true, forward: true, line: 'gap_reading' }),
  // a reading that failed three times on the same new things is not paid for a fourth time (ruling 11 on session 1):
  // the check that gives them up shows them as items under the reading's short line, once
  reading_given_up: Object.freeze({ result: true, forward: false, line: 'gap_reading_short' }),
  earnings_unknown: Object.freeze({ result: false, forward: false, line: null }),
  // the price test cannot run at all (ruling 2 on session 1). It is SAID ONCE: the first check that meets the cause
  // has the result `data_gap` and the cause's line; from the next check on, while the same cause lasts, the gap is
  // recorded on every check and is no longer the result (check.js hands it in as `said`). A cause that lasts (a split
  // with no exact ratio, a listed "not trusted" span) has the "can no longer test" line; any other, "could not test
  // at this check" (gapLineCodeOf).
  price_level_unset: Object.freeze({ result: true, forward: false, line: 'price_test_not_run' }),
  price_not_trusted: Object.freeze({ result: true, forward: false, line: 'price_test_stopped' }),
  price_split_no_ratio: Object.freeze({ result: true, forward: false, line: 'price_test_stopped' }),
  price_splits_unknown: Object.freeze({ result: true, forward: false, line: 'price_test_not_run' }),
  calendar_short: Object.freeze({ result: true, forward: false, line: 'price_test_not_run' }),
  // an unusual move whose sector fund's or the market's move is not stored: the "moved" line states the parts that
  // are stored, the gap is recorded, and it is never the result (ruling 2 on session 1)
  moves_not_stored: Object.freeze({ result: false, forward: false, line: null }),
  // the sector fund or the market fund had a split of its own inside the stretch the three moves are measured over (or
  // whether it had one was never recorded): that side is not known for the stretch. Named, and never the result
  fund_own_split: Object.freeze({ result: false, forward: false, line: null }),
  fund_split_unknown: Object.freeze({ result: false, forward: false, line: null }),
  // one market day with no stored price, with tested days after it: named, the other days are still tested, and the
  // day itself is tested by a later check if its price comes in
  price_missing_day: Object.freeze({ result: false, forward: false, line: null }),
});
/** The gaps of a price test that cannot run at all (ruling 2 on session 1): each is said once, then standing. */
export const PRICE_TEST_STOPS = Object.freeze(['price_split_no_ratio', 'price_not_trusted', 'price_splits_unknown', 'price_level_unset', 'calendar_short']);
/**
 * When two gaps could be the result's line, the earlier of this order is said. The two that are said once come first,
 * so each is said on the check that meets it: a price test that cannot run, then a reading given up (its things are
 * shown by that check only). Then the founder's table's order.
 */
export const GAP_LINE_ORDER = Object.freeze([...PRICE_TEST_STOPS, 'reading_given_up', 'news_not_read', 'figures_not_out', 'prices_not_in', 'budget', 'paused', 'budget_busy', 'earnings_not_read', 'reading_not_finished']);

/** The cause "the 'not trusted' list was not read", as a check leaves it for the next. */
export const PRICE_LIST_NOT_READ = 'price_not_trusted:list_not_read';
/** One price-test stop's cause, as the next check compares it: the gap's code, and for the list whether it was read. */
export const priceStopCauseOf = (g) => (g.code === 'price_not_trusted' && g.kind === 'list_not_read' ? PRICE_LIST_NOT_READ : g.code);
/** The step of the price test each stop is met at, in the order `priceTestOf` takes them. */
const PRICE_STOP_STEP = Object.freeze({ price_level_unset: 0, price_not_trusted: 1, calendar_short: 2, price_splits_unknown: 3, price_split_no_ratio: 3 });
const stopStepOf = (cause) => PRICE_STOP_STEP[String(cause).split(':')[0]] ?? -1;
/**
 * Whether a night stopped by the cause `met` could not tell if the earlier cause `before` still lasts: its test never
 * reached that step. A list that was not read hides a listed span too. The same cause hides nothing: it is the same.
 */
export const priceStopHides = (met, before) => met !== before && (met === PRICE_LIST_NOT_READ ? stopStepOf(before) >= 1 : stopStepOf(before) > stopStepOf(met));
/** The line a gap is said with (lines.js), or null. The "not trusted" list that was not read is not a lasting cause. */
export const gapLineCodeOf = (g) => (g.code === 'price_not_trusted' && g.kind === 'list_not_read' ? 'price_test_not_run' : GAPS[g.code].line);

const gapOf = (code, facts = {}) => {
  if (!Object.hasOwn(GAPS, code)) throw new TypeError(`planChecks: no gap ${code}`);
  return { code, ...facts };
};

/** One gap's own name: its code, its symbol and its report. Each gap has its own count of checks brought forward. */
export const gapKeyOf = (g) => `${g.code}|${g.symbol ?? ''}|${g.reportId ?? ''}`;

/**
 * The gaps as ruled for this check (ruling 8). `gapRuns`: for each gap that can heal, by its own name, the checks in a
 * row it has already brought forward. Each gap brings at most GAP_FORWARD_MAX checks forward; after that it does not,
 * and a report whose figures never came is standing. The count is each gap's own, so one report that never gets its
 * figures does not use up the checks owed to another report (F-1's duty). A gap handed in with `said: true` (a price
 * test that cannot run, already said by an earlier check for the same cause) is standing too: recorded, not the result.
 * @returns {{ gaps: object[], isGapResult: boolean, forward: boolean, gapRuns: object, lineGap: object|null, resultGap: object|null }}
 *   each gap gains `result`, `forward`, `standing` and `run`; `lineGap` is the gap the result's line would say;
 *   `resultGap` is the gap the result is named for (the line's, else the first that makes the result a gap)
 */
export function gapsRuledOf(gaps, { gapRuns = null } = {}) {
  const runs = isObject(gapRuns) ? gapRuns : {};
  const beforeOf = (g) => { const n = Object.hasOwn(runs, gapKeyOf(g)) ? runs[gapKeyOf(g)] : 0; return Number.isSafeInteger(n) && n > 0 ? n : 0; };
  const ruled = gaps.map((g) => {
    const rule = GAPS[g.code];
    const spent = rule.forward && beforeOf(g) >= GAP_FORWARD_MAX;
    const result = rule.result && !(spent && g.code === 'figures_not_out') && g.said !== true;
    const forward = rule.forward && !spent;
    return { ...g, result, forward, standing: !result && !forward, run: rule.forward ? (forward ? beforeOf(g) + 1 : beforeOf(g)) : null };
  });
  const next = {};
  for (const g of ruled) if (g.run !== null) next[gapKeyOf(g)] = g.run;
  const lineGap = GAP_LINE_ORDER.map((code) => ruled.find((g) => g.code === code && g.result)).find(Boolean) ?? null;
  return { gaps: ruled, isGapResult: ruled.some((g) => g.result), forward: ruled.some((g) => g.forward), gapRuns: next, lineGap, resultGap: lineGap ?? ruled.find((g) => g.result) ?? null };
}

/**
 * The `price` wrong-if against the stored closes (ruling 3).
 * @param {object} p
 *   symbol     the plan's stock
 *   wrongIf    the plan's stored wrong-if (form.js: `{ state, check, value: { percent, direction, close, closeDate, level } }`)
 *   night      the session the check answers
 *   prices     `{ state: 'read'|'failed', sessions: [{ date, close }], splits: [{ date, kind: 'exact'|'indicated'|'unknown', ratio }] }`:
 *              the stored closes after the day last tested, and each split answer since the level's day that is not "none"
 *   testedTo   the last day an earlier check tested through, or null for a first test
 *   notTrusted `(fromDay, toDay) => { kind, from, to } | null`: the repo's "not trusted" list, asked for this stock
 * @returns {{ applies: false } | { applies: true, level, levelDay, direction, hit: object|null, tested: string[],
 *   testedTo: string, gaps: object[] }}  `hit`: `{ day, close, level, side: 'below'|'at'|'above' }`, the first close that met it
 */
export function priceTestOf({ symbol, wrongIf, night, prices, testedTo = null, notTrusted = null }) {
  if (wrongIf?.state !== 'filled' || wrongIf.check !== 'price') return { applies: false };
  const v = isObject(wrongIf.value) ? wrongIf.value : {};
  const direction = v.direction === 'falls' || v.direction === 'rises' ? v.direction : null;
  // a level the form never set is set here by the form's own function, from the close it was measured on
  const level = isPos(v.level) ? v.level : priceLevelOf({ close: v.close, percent: v.percent, direction });
  const levelDay = isIsoDay(v.closeDate) ? v.closeDate : null;
  const from = levelDay !== null && isIsoDay(testedTo) && testedTo > levelDay ? testedTo : levelDay;
  const none = (gaps) => ({ applies: true, level, levelDay, direction, hit: null, tested: [], testedTo: from, gaps });
  if (direction === null || !isPos(level) || levelDay === null) return none([gapOf('price_level_unset')]);
  // the repo's "not trusted" list is the caller's to read (its file is the setup scan's, and its guard names every
  // reader): the caller hands in the list's own function for this stock. With none handed in the list was not read,
  // and the price test does not run on a guess.
  if (typeof notTrusted !== 'function') return none([gapOf('price_not_trusted', { kind: 'list_not_read', from: levelDay, to: night })]);
  const listed = notTrusted(levelDay, night);
  if (listed) return none([gapOf('price_not_trusted', { kind: listed.kind ?? null, from: listed.from ?? null, to: listed.to ?? null })]);
  if (prices?.state !== 'read' || !Array.isArray(prices.sessions)) return none([gapOf('prices_not_in', { symbol, why: 'not_read' })]);
  const days = marketDaysAfter(from, night);
  if (days === null) return none([gapOf('calendar_short', { from, to: night })]);

  const splits = (Array.isArray(prices.splits) ? prices.splits : []).filter((s) => isIsoDay(s?.date) && s.date > levelDay && s.date <= night);
  const exact = splits.filter((s) => s.kind === 'exact' && isPos(s.ratio)).map((s) => ({ date: s.date, ratio: s.ratio }));
  // a split with no exact ratio stops the test at its day: the level cannot be said in the basis of any close from then on
  const blocked = splits.filter((s) => !(s.kind === 'exact' && isPos(s.ratio))).sort(byDateAsc)[0] ?? null;
  const closeOf = new Map(prices.sessions.filter((s) => isIsoDay(s?.date) && isPos(s.close)).map((s) => [s.date, s.close]));
  const factors = splitFactorsOf([levelDay, ...days], exact);

  const gaps = [];
  const tested = [];
  let hit = null;
  // `through`: the last day tested with no missing day before it. The next check starts after it, so a day whose
  // price was not in is tested when it comes in, however many later days were tested meanwhile.
  let through = from;
  const missing = [];
  for (const day of days) {
    if (blocked && day >= blocked.date) break;
    if (!closeOf.has(day)) { missing.push(day); continue; }
    const close = closeOf.get(day);
    const levelCents = levelCentsAt({ level, levelFactor: factors.get(levelDay), toFactor: factors.get(day) });
    const side = compareCloseToCents(close, levelCents);
    tested.push(day);
    if (missing.length === 0) through = day;
    if (direction === 'falls' ? side <= 0 : side >= 0) {
      hit = { day, close, level: levelCents / 100, side: side === 0 ? 'at' : side < 0 ? 'below' : 'above' };
      break;
    }
  }
  if (hit === null) {
    if (blocked) gaps.push(gapOf(blocked.kind === 'indicated' ? 'price_split_no_ratio' : 'price_splits_unknown', { symbol, day: blocked.date }));
    // the newest days with no price may still come in: a gap that can heal. A missing day with a tested day after it
    // is named, and the test goes on past it.
    const lastTested = tested.length > 0 ? tested[tested.length - 1] : null;
    const late = missing.filter((d) => lastTested === null || d > lastTested);
    const inside = missing.filter((d) => lastTested !== null && d < lastTested);
    if (late.length > 0) gaps.push(gapOf('prices_not_in', { symbol, days: late }));
    if (inside.length > 0) gaps.push(gapOf('price_missing_day', { symbol, days: inside }));
  }
  return { applies: true, level, levelDay, direction, hit, tested, testedTo: through, gaps, restatedBy: exact };
}

/**
 * The `date` wrong-if (ruling 1): its day has come when the night is on or after it. `first` is true on the one check
 * that says so: an earlier check that already said it (`alreadySaid`) is never repeated.
 */
export function dateTestOf({ wrongIf, night, alreadySaid = false }) {
  if (wrongIf?.state !== 'filled' || wrongIf.check !== 'date' || !isIsoDay(wrongIf.value?.date)) return { applies: false };
  const day = wrongIf.value.date;
  const reached = night >= day;
  return { applies: true, day, reached, first: reached && alreadySaid !== true };
}

/**
 * The reports no earlier check recorded. `counted`: the plan's symbols (peers.js: `{ symbol, as }`, the stock first).
 * `earnings`: `{ state, bySymbol: { [symbol]: { state: 'read', reports: [{ date, timing, period, epsActual, epsEstimate }] } | { state, reason } } }`.
 * A report is in scope by the wake job's own rule (D-10 of task 3.1): its market day (the first one on or after its
 * date) is not before the market day the plan was made (`madeSession`), and its date is not after the night. So a
 * report on the day the player followed the stock is read, as the wake job wakes for it. It is new when its name
 * (symbol, period, date) is not in `seen`. Its figures are out when `epsActual` is a number.
 * @returns {{ fresh: object[], waiting: object[], gaps: object[] }}
 */
export function reportsOf({ counted, earnings, night, madeSession, seen = [] }) {
  const seenIds = new Set(seen);
  const fresh = [];
  const waiting = [];
  const gaps = [];
  const answers = earnings?.state === 'read' && isObject(earnings.bySymbol) ? earnings.bySymbol : null;
  for (const c of Array.isArray(counted) ? counted : []) {
    const symbol = hasText(c) ? c : c?.symbol;
    if (!hasText(symbol)) continue;
    const unknown = earningsUnknownReasonOf(symbol);
    if (unknown) { gaps.push(gapOf('earnings_unknown', { symbol, reason: unknown })); continue; }
    const a = answers && Object.hasOwn(answers, symbol) ? answers[symbol] : null;
    if (a?.state === 'unknown') { gaps.push(gapOf('earnings_unknown', { symbol, reason: hasText(a.reason) ? a.reason : 'unknown' })); continue; }
    if (a?.state !== 'read' || !Array.isArray(a.reports)) { gaps.push(gapOf('earnings_not_read', { symbol })); continue; }
    for (const r of a.reports) {
      if (!isIsoDay(r?.date) || r.date > night) continue;
      const due = marketDayOnOrAfter(r.date);
      if (due === null || !isIsoDay(madeSession) || due < madeSession) continue;
      const period = isIsoDay(r.period) ? r.period : null;
      const id = reportIdOf({ symbol, period, date: r.date });
      if (seenIds.has(id)) continue;
      const report = {
        kind: 'report', id, symbol, as: c?.as === 'peer' ? 'peer' : 'stock', date: r.date, period, timing: hasText(r.timing) ? r.timing : null,
        epsActual: Number.isFinite(r.epsActual) ? r.epsActual : null, epsEstimate: Number.isFinite(r.epsEstimate) ? r.epsEstimate : null,
        figures: 'earnings_per_share_only',
      };
      if (report.epsActual === null) { waiting.push(report); gaps.push(gapOf('figures_not_out', { symbol, period, day: r.date, reportId: id })); } else fresh.push(report);
    }
  }
  fresh.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  return { fresh, waiting, gaps };
}

const cutAtWord = (text, max) => {
  if (text.length <= max) return { text, cut: false };
  const head = text.slice(0, max);
  const at = head.search(/\s\S*$/);
  return { text: (at > 0 ? head.slice(0, at) : head).trimEnd(), cut: true };
};

/**
 * One headline as the check carries it: the reader's item with its text bounded. `body` is the article's text when it
 * is long enough to read as text (BODY_MIN_CHARS), cut at a word break past BODY_MAX_CHARS; the whole body's length and
 * hash are kept, never the whole body (ruling 10).
 */
export function headlineOf(raw) {
  const title = cutAtWord(String(raw.title ?? '').trim(), TITLE_MAX_CHARS).text;
  const whole = typeof raw.body === 'string' ? raw.body.trim() : '';
  const body = whole.length >= BODY_MIN_CHARS ? cutAtWord(whole, BODY_MAX_CHARS) : { text: null, cut: false };
  return {
    kind: 'headline', id: raw.newsId, title, url: raw.url, source: hasText(raw.source) ? raw.source : null,
    publishedAt: raw.publishedAt, publishedDate: etDateOf(raw.publishedAt),
    body: body.text, bodyCut: body.cut, bodyLength: whole.length, bodyHash: whole.length > 0 ? sha256(whole) : null,
  };
}

/**
 * The headlines no finished reading has seen. `news`: `{ state: 'read'|'failed', reason, cut, items }`, the reader's
 * items after its own relevance filter, each `{ newsId, title, url, source, publishedAt, body }`. New: published on or
 * after the day the plan started, not after `nowIso`, its id not in `seen`. The newest STEP_ONE_MAX_ITEMS are `fresh`;
 * the rest are `over` (named as not read, and not handed on again).
 * @returns {{ state: string, fresh: object[], over: object[], known: string[], gaps: object[] }}  `known`: every id the read returned
 */
export function newsOf({ symbol, news, startDay, nowIso, seen = [] }) {
  if (news?.state !== 'read' || !Array.isArray(news.items)) return { state: 'failed', fresh: [], over: [], known: [], gaps: [gapOf('news_not_read', { symbol, reason: hasText(news?.reason) ? news.reason : 'not_read' })] };
  const seenIds = new Set(seen);
  const nowMs = Date.parse(nowIso);
  const usable = news.items.filter((i) => hasText(i?.newsId) && hasText(i.title) && hasText(i.url) && Number.isFinite(Date.parse(i.publishedAt)));
  const fresh = usable
    .filter((i) => !seenIds.has(i.newsId) && Date.parse(i.publishedAt) <= nowMs && etDateOf(i.publishedAt) >= startDay)
    .map(headlineOf)
    .sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : a.publishedAt > b.publishedAt ? -1 : a.id < b.id ? -1 : 1));
  return { state: 'read', fresh: fresh.slice(0, STEP_ONE_MAX_ITEMS), over: fresh.slice(STEP_ONE_MAX_ITEMS), known: usable.map((i) => i.newsId), gaps: [] };
}

const moveOfSession = (s) => ({
  kind: 'move', id: `move:${s.date}`, day: s.date, move: s.move,
  fundSymbol: hasText(s.fund?.symbol) ? s.fund.symbol : null, fundMove: Number.isFinite(s.fund?.move) ? s.fund.move : null,
  marketSymbol: hasText(s.market?.symbol) ? s.market.symbol : null, marketMove: Number.isFinite(s.market?.move) ? s.market.move : null,
});

/**
 * The unusual moves after `sinceDay`, up to the night, the newest first: the days whose stored fact says so. `seen`:
 * the ids of the moves an earlier check gave up reading (ruling 11 on session 1); they are not new again.
 */
export function movesOf({ sessions, sinceDay, night, seen = [] }) {
  const seenIds = new Set(seen);
  return (Array.isArray(sessions) ? sessions : [])
    .filter((s) => isIsoDay(s?.date) && s.date > sinceDay && s.date <= night && s.unusual === true && Number.isFinite(s.move) && !seenIds.has(`move:${s.date}`))
    .map(moveOfSession)
    .sort((a, b) => (a.day < b.day ? 1 : -1));
}

/** One day's move as the "moved" lines say it, for a check woken for a move with no unusual day in its span. */
export function nightMoveOf({ sessions, night }) {
  const s = (Array.isArray(sessions) ? sessions : []).find((x) => x?.date === night && Number.isFinite(x.move));
  return s ? moveOfSession(s) : null;
}

const pairOf = (symbol, fromClose, toClose) => (isPos(fromClose) && isPos(toClose)
  ? { symbol, fromClose, toClose, move: toClose / fromClose - 1 }
  : { symbol, fromClose: isPos(fromClose) ? fromClose : null, toClose: isPos(toClose) ? toClose : null, move: null, reason: 'no_price' });

/** Why a fund's side of a move is withheld for the fund's own split: it had one, or nobody recorded whether it did. */
export const FUND_SPLIT_REASONS = Object.freeze(['fund_own_split', 'fund_split_unknown']);
/**
 * The reason a fund's side is withheld over a stretch, or null (the plan thread's answer 1 of 23 Dec 2026, on session 2:
 * "Across a fund's own split the check never restates the fund's side and never shows a move for it"). ANY split of the
 * fund's own withholds it, one with an exact ratio too: only a stock's own closes are ever restated here. A day whose
 * split answer was never recorded withholds it too, as it does for the stock. `fundSplits`: `[{ symbol, date, kind }]`,
 * each answer that is not "none" (source.js); the stretch is the days after `from`, up to and including `to`.
 */
function fundWithheldOf({ symbol, fundSplits, from, to }) {
  const inside = (Array.isArray(fundSplits) ? fundSplits : []).filter((s) => s?.symbol === symbol && isIsoDay(s.date) && s.date > from && s.date <= to);
  if (inside.length === 0) return null;
  return inside.some((s) => s.kind === 'exact' || s.kind === 'indicated') ? 'fund_own_split' : 'fund_split_unknown';
}

/**
 * A one-day move with the sides of a fund that split that very day taken out. The wake's own reading withholds them
 * already (planWakes/moves.js: `split_restated`, `split_in_window`, `splits_unknown`); this holds the ruling whatever a
 * stored move says. The stock's move stands.
 */
export function withoutSplitFund(m, fundSplits) {
  const withheld = new Set(splitSidesOf(m, fundSplits).map((s) => s.symbol));
  return { ...m, fundMove: withheld.has(m.fundSymbol) ? null : m.fundMove, marketMove: withheld.has(m.marketSymbol) ? null : m.marketMove };
}
/** The sides of a one-day move that are withheld for the fund's own split, each with why: `[{ symbol, reason, day }]`. */
export function splitSidesOf(m, fundSplits) {
  return [m.fundSymbol, m.marketSymbol].filter(hasText)
    .map((symbol) => ({ symbol, reason: fundWithheldOf({ symbol, fundSplits, from: dayBefore(m.day), to: m.day }), day: m.day }))
    .filter((s) => s.reason !== null);
}

/**
 * The three moves side by side (addition 2): the stock's, its sector fund's and the market's, each from its close on
 * the day the span starts (`base`: the last check's recorded closes, or the plan's start) to its close on the night.
 * The stock's earlier close is restated by the stored exact splits between the two days; with a split that has no
 * exact ratio its move is not said. A fund's side is withheld across the fund's own split, whatever its ratio
 * (fundWithheldOf), and its two closes are not put side by side. Nothing is compared and no cause is written.
 * @returns {{ from: string|null, to: string, stock: object, fund: object, market: object }}
 */
export function threeMovesOf({ symbol, base, sessions, splits, fundSplits = [], night }) {
  // "over the same closes": a fund or a market symbol that changed between the two days has no move to state
  const sideOf = (now, then) => {
    const symbolNow = hasText(now?.symbol) ? now.symbol : then?.symbol ?? null;
    if (hasText(now?.symbol) && hasText(then?.symbol) && now.symbol !== then.symbol) return { symbol: symbolNow, fromSymbol: then.symbol, fromClose: null, toClose: isPos(now.close) ? now.close : null, move: null, reason: 'symbol_changed' };
    const pair = pairOf(symbolNow, then?.close, now?.close);
    const reason = pair.move === null || from === null ? null : fundWithheldOf({ symbol: symbolNow, fundSplits, from, to: night });
    return reason === null ? pair : { symbol: symbolNow, fromClose: null, toClose: pair.toClose, move: null, reason };
  };
  const tonight = (Array.isArray(sessions) ? sessions : []).find((s) => s?.date === night) ?? null;
  const from = isIsoDay(base?.date) ? base.date : null;
  let stock = pairOf(symbol, base?.close, tonight?.close);
  if (stock.move !== null && from !== null) {
    const between = (Array.isArray(splits) ? splits : []).filter((s) => isIsoDay(s?.date) && s.date > from && s.date <= night);
    if (between.some((s) => !(s.kind === 'exact' && isPos(s.ratio)))) stock = { ...stock, move: null, reason: 'split_no_ratio' };
    else if (between.length > 0) {
      const f = splitFactorsOf([from, night], between.map((s) => ({ date: s.date, ratio: s.ratio })));
      const restated = restatedTo({ price: base.close, priceFactor: f.get(from), toFactor: f.get(night) });
      stock = { ...stock, fromCloseRestated: restated, move: tonight.close / restated - 1 };
    }
  }
  return {
    from, to: night, stock,
    fund: sideOf(tonight?.fund, base?.fund),
    market: sideOf(tonight?.market, base?.market),
  };
}

/** The closes of the night, as the next check's `base`: null when the night has no stored price. */
export function closesOf({ sessions, night }) {
  const s = (Array.isArray(sessions) ? sessions : []).find((x) => x?.date === night && isPos(x.close));
  if (!s) return null;
  const side = (x) => (hasText(x?.symbol) && isPos(x.close) ? { symbol: x.symbol, close: x.close } : null);
  return { date: night, close: s.close, fund: side(s.fund), market: side(s.market) };
}

/**
 * May this check pay? A plan that is not strained: yes. A strained plan: on its checks 1, 2 and 3 in the row, then on
 * every second one (5, 7, 9, …). `ordinal` is this check's number in the row. `restedLast`: the plan's last check
 * rested; it never rests twice running, so a gap (which leaves the count where it was) cannot hold a plan on its rest
 * turn for good.
 */
export function paidTurnOf(health, { restedLast = false } = {}) {
  if (health?.state !== 'strained') return { allowed: true, ordinal: null };
  const before = Number.isSafeInteger(health.strainedChecks) && health.strainedChecks > 0 ? health.strainedChecks : 0;
  const ordinal = before + 1;
  return { allowed: restedLast === true || ordinal <= STRAINED_PAID_EVERY_CHECK || ordinal % 2 === 1, ordinal };
}
