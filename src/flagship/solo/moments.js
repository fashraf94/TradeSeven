// src/flagship/solo/moments.js
//
// WHAT THE MARKET OF EVERY WEEK HAS IN COMMON, the made-up one's
// (../sample/market.js) and a real one's (../real/market.js).
//
// A day is fourteen moments, 9:30 AM to 4:00 PM ET, half an hour apart, and
// the thirteen bars between them.

/** How long a bar lasts. */
export const HALF_HOUR = 30 * 60_000;
/** The last moment of a day (the close), and the moment of the plan check. */
export const CLOSE = 13;
export const CHECK = 9;
/**
 * Right after the bell. In a real week a stock opens somewhere else than it closed, and the opening price counts at the bell
 * (`PRINT`, ../real/market.js): what the player says once they have seen it counts from the first half hour on. Half a step,
 * so that it lies after everything said before the bell and before everything said later.
 */
export const RUNG = 0.5;

const DAY = 86_400_000;
/** The Monday of a date's week, as a number. */
const mondayOf = (date) => { const day = Date.parse(`${date}T12:00:00Z`) / DAY; return Math.floor((day + 3) / 7); };

/** Five days in one candle, dated by its first day and standing in the middle of them. */
export function weekly(candles) {
  const weeks = [];
  for (const c of candles) {
    const w = mondayOf(c.date), last = weeks[weeks.length - 1];
    if (last?.w !== w) weeks.push({ ...c, w, from: c.n, to: c.n });
    else Object.assign(last, { close: c.close, high: Math.max(last.high, c.high), low: Math.min(last.low, c.low), volume: last.volume + c.volume, to: c.n });
  }
  return weeks.map((c) => ({ ...c, n: (c.from + c.to) / 2, wide: true }));
}

/**
 * What the closes of the last four weeks say about a stock, in its normal days. The coaches check these.
 * @param {Object} o
 * @param {number[]} o.closes        oldest first, up to the last one
 * @param {number} o.normalDayPct
 * @param {number} o.monthAgo        the close of four weeks ago
 */
export function standOf({ closes, normalDayPct, monthAgo }) {
  const last = closes[closes.length - 1], recent = closes.slice(-20), days = (from, to) => ((to / from - 1) * 100) / normalDayPct, high = Math.max(...closes), week = closes.slice(-6), low = Math.min(...week);
  const dropped = recent.some((c, k) => days(Math.max(...recent.slice(0, k + 1)), c) <= -1.5);
  return {
    above: last > recent.reduce((a, b) => a + b, 0) / recent.length, higher: last > monthAgo, // than its 20 day average, and than four weeks ago
    near: days(high, last) >= -0.5, far: days(high, last) <= -2, // from its high
    dropped, turned: dropped && days(low, last) >= 0.75 && last > week[week.length - 3], // a real dip in the last four weeks, and up from it now
    climbs: days(week[0], last) >= 0.5, // over the last five days
  };
}
