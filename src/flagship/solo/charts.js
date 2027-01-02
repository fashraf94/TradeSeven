// src/flagship/solo/charts.js
//
// WHAT THE CHARTS SAY on each morning of a week, read by the game's own rules
// (../patterns.js, ../lines.js) from the days that have closed. What has closed
// never changes, so every morning is read once.

import { linesOf } from '../lines.js';
import { readChart } from '../patterns.js';
import { MARKET, fundOf } from './companies.js';
import { once } from './once.js';

/**
 * The charts of one week's market.
 * @param {Object} week
 * @param {(symbol: string) => Object} week.stockOf                        a stock or a fund
 * @param {(symbol: string, day: number, step: number) => Array} week.barsOf   its bars of a day up to a moment
 * @param {(symbol: string, day: number) => number} week.closeBefore       the last close before a day
 * @param {(symbol: string, closed: number) => Array} week.closedCandles   its daily candles once that many days have closed
 */
export function chartsOf({ stockOf, barsOf, closeBefore, closedCandles }) {
  const fundAt = once((fund, closed) => ({ symbol: fund, days: closedCandles(fund, closed) }));
  return {
    /**
     * A stock's chart once `closed` days of the week have closed: the patterns on it, the numbers behind them, its lines, and
     * the days it was read from, oldest first, with those of its sector's fund and of SPY. Null for one that cannot be read.
     */
    chartAt: once((symbol, closed) => {
      const from = { days: closedCandles(symbol, closed), fund: fundAt(fundOf(symbol), closed), spy: fundAt(MARKET, closed) }, read = readChart({ ...from, normalDayPct: stockOf(symbol).normalDayPct });
      return read && { ...read, ...from, lines: linesOf(read.facts) };
    }),
    /** SPY and the fund of a stock's sector on a day, up to a moment: what a safe plan watches (../plan.js turnedBy). */
    watchOn: once((symbol, day, step) => [MARKET, fundOf(symbol)].map((fund) => ({ symbol: fund, lastClose: closeBefore(fund, day), normalDayPct: stockOf(fund).normalDayPct, bars: barsOf(fund, day, step) }))),
  };
}
