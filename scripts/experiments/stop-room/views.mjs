// scripts/experiments/stop-room/views.mjs
//
// Beta task 5.4, room below the stop: HOW STOPS ARE COUNTED. PURE.
//
// THE UNIT is the signal day's ATR14 (the founder's go of 21 Dec 2026). Dollars a share are never compared across stocks.
//
// FOUR VIEWS, always side by side (build prompt rule 9), because many stops share one market day:
//   trade        every stop
//   stock-day    one row per stock and sale session: its worst stop
//   day          one row per sale session: its worst stop. A day counts as covered only when all its stops are.
//   independent  Astra's rule: a stock's first eligible entry counts; every later entry of that stock through the first
//                one's scheduled settlement-sale session is set aside, EVEN WHEN A STOP ENDED IT EARLY. (The replay's own
//                rule, trades.mjs onePerStock, frees the stock at the sale; it is counted beside this one.)
// A group's row is ONE REAL STOP, its worst by the whole shortfall, so its two parts still add up.
//
// PERCENTILES are nearest-rank: the smallest value with at least that share of the rows at or under it. So "room that
// covers 95 of 100" really does cover at least 95 of 100 of the rows it was read from.
//
// RANGES resample WHOLE SALE DAYS, never single stops: the days of the set are drawn with replacement, as many as there
// are, DRAWS times, by a counter-based draw (fmix32) from a fixed seed; the range is the middle 90%.

import { median, mean } from '../base-cards-ten-session-replay/tally.mjs';
import { onePerStock } from '../base-cards-ten-session-replay/trades.mjs';

export const DRAWS = 20_000;
export const SEED = 20261221;
export const LEVEL = 0.9;
/** The share of stops the measured room must cover. */
export const COVER = 0.95;

/** The nearest-rank percentile, or null for no values. The hair keeps 0.95 × 20 at 19, not 20. */
export function percentile(values, q) {
  if (values.length === 0) return null;
  const s = Float64Array.from(values).sort();
  return s[Math.max(0, Math.ceil(q * s.length - 1e-9) - 1)];
}

/** The usable stops of a run's rows. */
export const stopsOf = (rows) => rows.filter((r) => r.stop?.usable === true);
/** The stops counted apart, by reason. */
export function setApart(rows) {
  const out = {};
  for (const r of rows) if (r.stop && r.stop.usable !== true) out[r.stop.why] = (out[r.stop.why] ?? 0) + 1;
  return out;
}

/** Astra's independent cases among finished trades (see the header). `rows` in entry order, as rowsOf gives them. */
export function independentOf(rows) {
  const reservedThrough = new Map();
  return rows.filter((r) => {
    if (r.status !== 'finished') return false;
    const until = reservedThrough.get(r.symbol);
    if (until !== undefined && r.entrySession <= until) return false;
    reservedThrough.set(r.symbol, r.liquidationSession ?? '9999-12-31');
    return true;
  });
}

/** The replay's own one-trade-per-stock rule over the field, called (trades.mjs onePerStock). */
export const onePerStockOf = (rows) => onePerStock(rows.map((r) => ({ plan: { symbol: r.symbol, book: null }, trade: r.trade, row: r }))).map((x) => x.row);

/** Shortfalls in average ranges. */
export const inRanges = Object.freeze({
  whole: (r) => r.stop.whole / r.atr,
  part1: (r) => r.stop.part1 / r.atr,
  part2: (r) => r.stop.part2 / r.atr,
});

export const stockDayOf = (r) => `${r.symbol}|${r.stop.saleSession}`;
export const dayOf = (r) => r.stop.saleSession;

/** One row per group: the row whose `value` is largest (the first on a tie). */
export function worstOf(rows, keyOf, value) {
  const out = new Map();
  for (const r of rows) {
    const k = keyOf(r);
    if (!out.has(k) || value(r) > value(out.get(k))) out.set(k, r);
  }
  return [...out.values()];
}

/** The four views of a set of stops, each a list of real stops. `independent` is the set's independent stops. */
export function viewsOf(stops, independent, value = inRanges.whole) {
  return { trade: stops, stockDay: worstOf(stops, stockDayOf, value), day: worstOf(stops, dayOf, value), independent };
}

const fmix32 = (h) => {
  let x = h >>> 0;
  x ^= x >>> 16; x = Math.imul(x, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16;
  return x >>> 0;
};

/**
 * The middle 90% of `stat` over resampled days, or null for no rows. `stat` is given the drawn days, each a list of
 * rows; a day drawn twice is two days.
 */
export function rangeByDay(rows, dayKey, stat, { draws = DRAWS, seed = SEED, level = LEVEL } = {}) {
  const byDay = new Map();
  for (const r of rows) {
    const k = dayKey(r);
    if (!byDay.has(k)) byDay.set(k, []);
    byDay.get(k).push(r);
  }
  const days = [...byDay.values()];
  if (days.length === 0) return null;
  const out = new Array(draws);
  let counter = 0;
  for (let b = 0; b < draws; b += 1) {
    const drawn = new Array(days.length);
    for (let i = 0; i < days.length; i += 1) {
      counter += 1;
      drawn[i] = days[Math.floor((fmix32((seed ^ Math.imul(counter, 0x9e3779b1)) + counter) / 4294967296) * days.length)];
    }
    out[b] = stat(drawn);
  }
  out.sort((a, b) => a - b);
  const tail = (1 - level) / 2;
  return { lo: out[Math.floor(tail * draws)], hi: out[Math.ceil((1 - tail) * draws) - 1], days: days.length };
}

/** One quantity over a list of stops. `aboveZero`: how many lost something in it. */
export function spreadOf(rows, value) {
  const v = rows.map(value);
  return { n: v.length, median: median(v), mean: mean(v), p75: percentile(v, 0.75), p90: percentile(v, 0.9), p95: percentile(v, COVER), worst: v.length ? Math.max(...v) : null, aboveZero: v.filter((x) => x > 0).length };
}

/** The two parts and the whole, in average ranges, in the four views. */
export function partsOf(stops, independent) {
  const views = viewsOf(stops, independent);
  return Object.fromEntries(Object.entries(views).map(([view, rows]) => [view, { rows: rows.length, part1: spreadOf(rows, inRanges.part1), part2: spreadOf(rows, inRanges.part2), whole: spreadOf(rows, inRanges.whole) }]));
}

/** THE MEASURED ROOM: the whole shortfall 95 of 100 rows stay at or under, in the four views, with its range by day. */
export function measuredRoomOf(stops, independent) {
  const whole = inRanges.whole;
  const views = viewsOf(stops, independent);
  const p95 = (rows) => percentile(rows.map(whole), COVER);
  const stat = {
    trade: (days) => p95(days.flat()),
    stockDay: (days) => p95(days.flatMap((d) => worstOf(d, stockDayOf, whole))),
    day: (days) => p95(days.map((d) => worstOf(d, dayOf, whole)[0])),
    independent: (days) => p95(days.flat()),
  };
  return Object.fromEntries(Object.entries(views).map(([view, rows]) => [view, {
    n: rows.length, room: p95(rows), range: rangeByDay(view === 'independent' ? independent : stops, dayOf, stat[view]),
    atOrBeyond: rows.filter((r) => whole(r) >= p95(rows)).length,
  }]));
}

/** Two answers as one: a false decides it, else an unknown leaves it undecided, else it is true. */
export const both = (a, b) => (a === false || b === false ? false : a === null || b === null ? null : true);

/**
 * How many stops a room would have covered, in the four views. `coveredBy(row)` answers true, false, or null when the
 * room cannot be computed for that stop. A stock and day, or a day, is covered only when ALL its stops are known and
 * covered; with an unknown stop and no uncovered one it is UNDECIDED: counted apart, and in no share.
 */
export function coverageOf(stops, independent, coveredBy) {
  const all = (rows, keyOf) => {
    const by = new Map();
    for (const r of rows) by.set(keyOf(r), both(by.has(keyOf(r)) ? by.get(keyOf(r)) : true, coveredBy(r)));
    const answers = [...by.values()];
    const undecided = answers.filter((x) => x === null).length;
    return { covered: answers.filter((x) => x === true).length, of: answers.length - undecided, undecided };
  };
  const trade = all(stops, (r) => r.key);
  return { known: trade.of, missing: trade.undecided, trade, stockDay: all(stops, stockDayOf), day: all(stops, dayOf), independent: all(independent, (r) => r.key) };
}

/** How many of a set of stops sold at or above the line ("recovered", by the sale and nothing later: ruling 8). */
export const recoveredBySale = (rows) => rows.filter((r) => r.stop.whole <= 0).length;

export { median, mean };
