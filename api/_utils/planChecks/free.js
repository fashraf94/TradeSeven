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
//   paidTurnOf     whether a strained plan's check may pay: its first three, then every second one (21 Dec).
//   gapsRuledOf    which gaps make the result `data_gap`, which bring the next check forward, and for how long
//                  (ruling 8: three checks in a row at most, then the plan's own schedule).

import { sessionAfter, priceLevelOf } from '../sharedResearch/formSchedule.js';
import { etDateOf } from '../sharedResearch/session.js';
import { earningsUnknownReasonOf } from '../planWakes/earnings.js';
import { notTrustedIn } from '../corporateActionsNotTrusted.js';
import { splitFactorsOf, compareCloseToLevel, restatedTo } from './source.js';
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

/** The market day after `night`, on the calendar of record; null off it. */
export const nextMarketDayOf = (night) => (isIsoDay(night) ? sessionAfter(night, 1) : null);

/**
 * The gaps a check can meet. `result`: it makes the result `data_gap` when nothing stronger was found. `forward`: it
 * can heal by the next market day, so it brings the next check there. `line`: code's line for it (lines.js). A gap
 * with neither is a standing gap: listed on every record, never the result, never moving the schedule.
 */
export const GAPS = Object.freeze({
  news_not_read: Object.freeze({ result: true, forward: true, line: 'gap_news' }),
  figures_not_out: Object.freeze({ result: true, forward: true, line: 'gap_figures' }),
  prices_not_in: Object.freeze({ result: true, forward: true, line: 'gap_prices' }),
  budget: Object.freeze({ result: true, forward: false, line: 'gap_budget' }),
  paused: Object.freeze({ result: true, forward: false, line: 'gap_paused' }),
  earnings_not_read: Object.freeze({ result: true, forward: true, line: 'gap_reading' }),
  reading_not_finished: Object.freeze({ result: true, forward: true, line: 'gap_reading' }),
  earnings_unknown: Object.freeze({ result: false, forward: false, line: null }),
  price_level_unset: Object.freeze({ result: false, forward: false, line: null }),
  price_not_trusted: Object.freeze({ result: false, forward: false, line: null }),
  price_split_no_ratio: Object.freeze({ result: false, forward: false, line: null }),
  price_splits_unknown: Object.freeze({ result: false, forward: false, line: null }),
  price_missing_day: Object.freeze({ result: false, forward: false, line: null }),
  calendar_short: Object.freeze({ result: false, forward: false, line: null }),
});
/** When two gaps could be the result's line, the earlier of this order is said (the founder's table's order). */
export const GAP_LINE_ORDER = Object.freeze(['news_not_read', 'figures_not_out', 'prices_not_in', 'budget', 'paused', 'earnings_not_read', 'reading_not_finished']);

const gapOf = (code, facts = {}) => {
  if (!Object.hasOwn(GAPS, code)) throw new TypeError(`planChecks: no gap ${code}`);
  return { code, ...facts };
};

/**
 * The gaps as ruled for this check (ruling 8). `gapRun`: the checks in a row before this one that a gap brought
 * forward. Past GAP_FORWARD_MAX nothing is brought forward again, and a report whose figures never came is standing.
 * @returns {{ gaps: object[], isGapResult: boolean, forward: boolean, gapRun: number, lineGap: object|null }}
 *   each gap gains `result`, `forward` and `standing`; `lineGap` is the gap the result's line would say
 */
export function gapsRuledOf(gaps, { gapRun = 0 } = {}) {
  const before = Number.isSafeInteger(gapRun) && gapRun > 0 ? gapRun : 0;
  const spent = before >= GAP_FORWARD_MAX;
  const ruled = gaps.map((g) => {
    const rule = GAPS[g.code];
    const result = rule.result && !(spent && g.code === 'figures_not_out');
    const forward = rule.forward && !spent;
    return { ...g, result, forward, standing: !result && !forward };
  });
  const canHeal = gaps.some((g) => GAPS[g.code].forward);
  const forward = ruled.some((g) => g.forward);
  const lineGap = GAP_LINE_ORDER.map((code) => ruled.find((g) => g.code === code && g.result)).find(Boolean) ?? null;
  return { gaps: ruled, isGapResult: ruled.some((g) => g.result), forward, gapRun: !canHeal ? 0 : forward ? before + 1 : before, lineGap };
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
 * @returns {{ applies: false } | { applies: true, level, levelDay, direction, hit: object|null, tested: string[],
 *   testedTo: string, gaps: object[] }}  `hit`: `{ day, close, level, side: 'below'|'at'|'above' }`, the first close that met it
 */
export function priceTestOf({ symbol, wrongIf, night, prices, testedTo = null }) {
  if (wrongIf?.state !== 'filled' || wrongIf.check !== 'price') return { applies: false };
  const v = isObject(wrongIf.value) ? wrongIf.value : {};
  const direction = v.direction === 'falls' || v.direction === 'rises' ? v.direction : null;
  // a level the form never set is set here by the form's own function, from the close it was measured on
  const level = isPos(v.level) ? v.level : priceLevelOf({ close: v.close, percent: v.percent, direction });
  const levelDay = isIsoDay(v.closeDate) ? v.closeDate : null;
  const from = levelDay !== null && isIsoDay(testedTo) && testedTo > levelDay ? testedTo : levelDay;
  const none = (gaps) => ({ applies: true, level, levelDay, direction, hit: null, tested: [], testedTo: from, gaps });
  if (direction === null || !isPos(level) || levelDay === null) return none([gapOf('price_level_unset')]);
  const listed = notTrustedIn(symbol, levelDay, night);
  if (listed) return none([gapOf('price_not_trusted', { kind: listed.kind, from: listed.from, to: listed.to })]);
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
  let through = from;
  const missing = [];
  for (const day of days) {
    if (blocked && day >= blocked.date) break;
    if (!closeOf.has(day)) { missing.push(day); continue; }
    const close = closeOf.get(day);
    const side = compareCloseToLevel({ close, closeFactor: factors.get(day), level, levelFactor: factors.get(levelDay) });
    tested.push(day);
    through = day;
    if (direction === 'falls' ? side <= 0 : side >= 0) {
      const levelThatDay = restatedTo({ price: level, priceFactor: factors.get(levelDay), toFactor: factors.get(day) });
      hit = { day, close, level: Math.round(levelThatDay * 100) / 100, side: side === 0 ? 'at' : side < 0 ? 'below' : 'above' };
      break;
    }
  }
  if (hit === null) {
    if (blocked) gaps.push(gapOf(blocked.kind === 'indicated' ? 'price_split_no_ratio' : 'price_splits_unknown', { symbol, day: blocked.date }));
    // the newest days with no price may still come in: they are tested by the next check. A missing day with a tested
    // day after it stays missing: it is named, and the test goes on past it.
    const late = missing.filter((d) => d > through);
    const inside = missing.filter((d) => d < through);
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
 * A report is new when it is dated after the day the plan started and not after the night, and its name (symbol,
 * period, date) is not in `seen`. Its figures are out when `epsActual` is a number.
 * @returns {{ fresh: object[], waiting: object[], gaps: object[] }}
 */
export function reportsOf({ counted, earnings, night, startDay, seen = [] }) {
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
      if (!isIsoDay(r?.date) || r.date > night || !(r.date > startDay)) continue;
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

/** The unusual moves after `sinceDay`, up to the night, the newest first: the days whose stored fact says so. */
export function movesOf({ sessions, sinceDay, night }) {
  return (Array.isArray(sessions) ? sessions : [])
    .filter((s) => isIsoDay(s?.date) && s.date > sinceDay && s.date <= night && s.unusual === true && Number.isFinite(s.move))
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

/**
 * The three moves side by side (addition 2): the stock's, its sector fund's and the market's, each from its close on
 * the day the span starts (`base`: the last check's recorded closes, or the plan's start) to its close on the night.
 * The stock's earlier close is restated by the stored exact splits between the two days; with a split that has no
 * exact ratio its move is not said. Nothing is compared and no cause is written.
 * @returns {{ from: string|null, to: string, stock: object, fund: object, market: object }}
 */
export function threeMovesOf({ symbol, base, sessions, splits, night }) {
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
    fund: pairOf(hasText(tonight?.fund?.symbol) ? tonight.fund.symbol : base?.fund?.symbol ?? null, base?.fund?.close, tonight?.fund?.close),
    market: pairOf(hasText(tonight?.market?.symbol) ? tonight.market.symbol : base?.market?.symbol ?? null, base?.market?.close, tonight?.market?.close),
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
 * every second one (5, 7, 9, …). `ordinal` is this check's number in the row.
 */
export function paidTurnOf(health) {
  if (health?.state !== 'strained') return { allowed: true, ordinal: null };
  const before = Number.isSafeInteger(health.strainedChecks) && health.strainedChecks > 0 ? health.strainedChecks : 0;
  const ordinal = before + 1;
  return { allowed: ordinal <= STRAINED_PAID_EVERY_CHECK || ordinal % 2 === 1, ordinal };
}
