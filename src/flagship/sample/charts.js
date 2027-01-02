// src/flagship/sample/charts.js
//
// WHAT THE SAMPLE'S CHARTS SAY on each morning of the week, read by the game's
// own rules (../patterns.js, ../lines.js) from the days that have closed. The
// market never changes, so every morning is read once.

import { linesOf } from '../lines.js';
import { readChart } from '../patterns.js';
import { MARKET, fundOf, stockOf } from './slate.js';
import { barsOf, closeBefore, closedCandles } from './market.js';

const once = (fn) => { const seen = new Map(); return (...args) => { const key = args.join('|'); if (!seen.has(key)) seen.set(key, fn(...args)); return seen.get(key); }; };
const fundAt = once((fund, closed) => ({ symbol: fund, days: closedCandles(fund, closed) }));

/**
 * A stock's chart once `closed` days of the week have closed: the patterns on it, the numbers behind them, its lines, and
 * the days it was read from, oldest first, with those of its sector's fund and of SPY. Null for one that cannot be read.
 */
export const chartAt = once((symbol, closed) => {
  const from = { days: closedCandles(symbol, closed), fund: fundAt(fundOf(symbol), closed), spy: fundAt(MARKET, closed) }, read = readChart({ ...from, normalDayPct: stockOf(symbol).normalDayPct });
  return read && { ...read, ...from, lines: linesOf(read.facts) };
});

/** SPY and the fund of a stock's sector on a day, up to a moment: what a safe plan watches (../plan.js turnedBy). */
export const watchOn = once((symbol, day, step) => [MARKET, fundOf(symbol)].map((fund) => ({ symbol: fund, lastClose: closeBefore(fund, day), normalDayPct: stockOf(fund).normalDayPct, bars: barsOf(fund, day, step) })));
