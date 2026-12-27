// api/_utils/planUpdates/since.js
//
// Beta task 3.3, the update panel, part E — THE PRICE SINCE THE PLAYER FOLLOWED, beside the stock's sector fund, as two
// plain percents. Pure: no store, no clock. reader.js reads the bars and the nights and hands them in.
//
// IT IS ITS OWN LINE. It is never the check's result, never moves the plan's health and never feeds the evidence level.
//
// THE DAY IT COUNTS FROM is the check's own (planChecks/run.js baseDayOf, the base of a first check's moves): the last
// market day whose close the follow had seen. That rule lives in the nightly job's file, which no player's route may
// load, so it is written again here (the plan thread's ruling of 24 Dec 2026, answer 17) and since.test.js holds the two
// equal over a grid of follow times, through the real job.
//
// THE SAME DAY IS THE NIGHT THE PLAN CAME IN for the pattern's replay (startDayOf; the plan thread's ruling 6 of 25 Dec 2026: one
// starting close for the price line and the picture). It is worked out from the plan's own time alone, with no clock.
//
// THE DAY IT RUNS TO is the newest night after that day with a stored bar of the stock, no later than the latest night a
// job has decided. The answer names both days: the update's own moves run over a different span (since the last check).
//
// WITHHELD ACROSS A SPLIT (the build prompt, part E), the stock's or the fund's. Every night of the span is asked for its
// split answer by the check's own rule (dailyBars/facts.js splitAnswerAt): an exact or an indicated split withholds the
// line, and so does a night with no answer, because "no split" cannot be said of it. Nothing is restated here.
//
// THE PERCENT is worked out exactly, on the closes' own decimal digits, and rounded once to one decimal, half away from
// zero: a float's last bit never moves a figure across a half (20 to 20.09 is 0.45 percent: "+0.5", never "+0.4"; 20 to
// 12.01 is 39.95 percent down: "-40.0", never "-39.9").
//
// THE SAME LINE DAY BY DAY (`series`; monitoring in tabs, the server half, Part C): one entry a market day from the day it
// counts from to the day it runs to, each day's close against the first one's by the same arithmetic. Its last entry is
// the two figures. A day with no bar is there with no figure, never left out. It is withheld when they are, and the fund
// is in no entry when it is left out of the line.

import { nightCloseIsoOf, splitAnswerAt } from './source.js';

const DAY_MS = 86_400_000;
const isDay = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
const isPos = (n) => typeof n === 'number' && Number.isFinite(n) && n > 0;

/**
 * The last market day whose close the plan's start had seen, or null when `sessions` (market days, the newest first)
 * holds none. THE CHECK'S RULE, word for word (planChecks/run.js baseDayOf): a close AT the follow time counts as seen.
 */
export function baseDayOf({ createdAt, sessions }) {
  const made = Date.parse(createdAt);
  if (!Number.isFinite(made)) return null;
  // a market day closes on its own date (in UTC too), so a day after the follow's date cannot have closed by then: those
  // are passed over without asking the calendar, which is the slow part for a plan followed long ago
  const madeDay = new Date(made).toISOString().slice(0, 10);
  for (const d of Array.isArray(sessions) ? sessions : []) { // newest first
    if (!isDay(d) || d > madeDay) continue;
    const close = Date.parse(nightCloseIsoOf(d));
    if (Number.isFinite(close) && close <= made) return d;
  }
  return null;
}

/** How many days back startDayOf looks: more than the market has ever been closed in a row. */
const LOOK_BACK_DAYS = 10;

/**
 * The day a plan's count starts from: baseDayOf's answer for the plan's own time, whatever night a job has decided since.
 * The days asked are the plan's own and those just before it; one the market was closed on has no close and is passed over.
 * Null for a plan with no time that can be read.
 */
export function startDayOf(plan) {
  const made = Date.parse(plan?.createdAt);
  if (!Number.isFinite(made)) return null;
  const sessions = Array.from({ length: LOOK_BACK_DAYS }, (_, i) => new Date(made - i * DAY_MS).toISOString().slice(0, 10));
  return baseDayOf({ createdAt: plan.createdAt, sessions });
}

/** A positive number's own decimal digits and how many of them follow the point; null for a number not written that way. */
function digitsOf(n) {
  if (!isPos(n)) return null;
  const m = /^(\d+)(?:\.(\d+))?$/.exec(String(n));
  return m ? { digits: BigInt(m[1] + (m[2] ?? '')), scale: (m[2] ?? '').length } : null;
}

/**
 * The move from `from` to `to` in TENTHS OF A PERCENT, a whole number: exact on the two closes' decimal digits, rounded
 * once, half away from zero. Null when either is not a positive number written in plain digits.
 */
export function tenthsOf(from, to) {
  const a = digitsOf(from);
  const b = digitsOf(to);
  if (a === null || b === null) return null;
  const scale = Math.max(a.scale, b.scale);
  const base = a.digits * 10n ** BigInt(scale - a.scale);
  const last = b.digits * 10n ** BigInt(scale - b.scale);
  const over = (last - base) * 1000n; // tenths of a percent, times `base`
  const size = over < 0n ? -over : over;
  const rounded = (size * 2n + base) / (base * 2n); // half up on the size: half away from zero
  const tenths = Number(over < 0n ? -rounded : rounded);
  return Number.isSafeInteger(tenths) ? tenths : null;
}

/** Tenths of a percent as the lines say a move: "+1.8", "-9.4", "0.0". */
export function tenthsText(tenths) {
  const size = Math.abs(tenths);
  return `${tenths > 0 ? '+' : tenths < 0 ? '-' : ''}${Math.floor(size / 10)}.${size % 10}`;
}

/** The worst split answer over `days` for one history: 'split' (exact or indicated), 'unknown', or 'none'. */
function splitOver(history, days, nights) {
  let worst = 'none';
  for (const d of days) {
    const kind = splitAnswerAt(history, d, nights)?.kind;
    if (kind === 'exact' || kind === 'indicated') return 'split';
    if (kind !== 'none') worst = 'unknown';
  }
  return worst;
}

const closeOn = (history, day) => {
  const bar = history?.byDate instanceof Map ? history.byDate.get(day) : null;
  return isPos(bar?.close) ? bar.close : null;
};

/**
 * The price since following.
 * @param {object} a
 * @param {string|null} a.baseDay     baseDayOf's answer
 * @param {string[]} a.span           the market days after `baseDay` up to the latest decided night, the OLDEST first
 * @param {object|null} a.history     the stock's history (dailyBars/facts.js historyOf), bars and exact splits
 * @param {string|null} a.fundSymbol  the stock's sector fund, or null when it has none
 * @param {object|null} a.fundHistory the fund's history
 * @param {Map|object|null} a.nights  the nights' split answers (dailyBars/factsRun.js readNightAnswers)
 * @returns {{ state: 'shown', from: string, through: string, stock: { tenths: number }, fund: { symbol: string, tenths: number }|null, fundLeftOut: string|null,
 *     series: Array<{ day: string, stock: number|null, fund: number|null }> }
 *   | { state: 'withheld', why: string }}  `why`: model.js PRICE_WITHHELD; `fundLeftOut`: model.js FUND_LEFT_OUT
 */
export function sinceOf({ baseDay, span, history, fundSymbol = null, fundHistory = null, nights = null }) {
  const withheld = (why) => ({ state: 'withheld', why });
  if (!isDay(baseDay)) return withheld('no_price');
  const days = (Array.isArray(span) ? span : []).filter((d) => isDay(d) && d > baseDay);
  if (days.length === 0) return withheld('starts_later');
  const from = closeOn(history, baseDay);
  if (from === null) return withheld('no_price');
  // the newest night of the span the stock has a bar on
  let through = null;
  for (const d of days) if (closeOn(history, d) !== null) through = d;
  if (through === null) return withheld('starts_later');
  const counted = days.filter((d) => d <= through);

  const stockSplit = splitOver(history, counted, nights);
  if (stockSplit === 'split') return withheld('split_since');
  // the fund's own bars on the two days, or it is left out and the stock's percent stands alone
  const fundFrom = fundSymbol ? closeOn(fundHistory, baseDay) : null;
  const fundTo = fundSymbol ? closeOn(fundHistory, through) : null;
  const fundPriced = fundFrom !== null && fundTo !== null;
  const fundSplit = fundPriced ? splitOver(fundHistory, counted, nights) : 'none';
  if (fundSplit === 'split') return withheld('split_since');
  if (stockSplit === 'unknown' || fundSplit === 'unknown') return withheld('split_not_known');

  const stock = tenthsOf(from, closeOn(history, through));
  if (stock === null) return withheld('no_price');
  const fund = fundPriced ? tenthsOf(fundFrom, fundTo) : null;
  return {
    state: 'shown', from: baseDay, through, stock: { tenths: stock },
    fund: fund === null ? null : { symbol: fundSymbol, tenths: fund },
    fundLeftOut: fund !== null ? null : fundSymbol ? 'no_price' : 'no_fund',
    series: [baseDay, ...counted].map((day) => ({ day, stock: tenthsOf(from, closeOn(history, day)), fund: fund === null ? null : tenthsOf(fundFrom, closeOn(fundHistory, day)) })),
  };
}
