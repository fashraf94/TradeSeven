// src/flagship/real/reading.js
//
// WHERE A REAL STOCK STANDS BEFORE A WEEK, from the days that have closed: how
// far it moves on a normal day, what its chart looks like, and how good that
// chart is. In the sample somebody wrote these three down; here they are worked
// out, so that what a coach says about a chart is true of its days.

import { readDays } from '../patterns.js';
import { standOf } from '../solo/moments.js';
import { MONTH } from './market.js';

const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
const between = (low, n, high) => Math.max(low, Math.min(high, n));

/**
 * How far a stock moves on a normal day, in percent: the app's own number for it (api/volatility/thresholds.js), from the
 * days before the week, oldest first. It is fixed for the week.
 */
export function normalDayOf(days) {
  const from = days.length - 14, far = days.slice(from).map(({ high, low, close }, k) => { const was = days[from + k - 1].close; return (Math.max(high - low, Math.abs(high - was), Math.abs(low - was)) / close) * 100; });
  return Number(between(1, 0.7 * mean(far) + 0.3 * mean(far.slice(-5)), 15).toFixed(2));
}

/** In normal days over the four weeks: how much of a move is a climb, how much of one is a fall, and how much of one is a fall whatever its averages say. */
const CLIMB = 1.5, SLIDE = 1, FALL = 3;
/** The score of a chart that went nowhere and is as far from its high as most are; what a normal day up over the four weeks adds, and what a normal day nearer to the high does. */
const SCORE = Object.freeze({ from: 72, month: 2.4, high: 4, usual: 1.7, least: 50, most: 95 });

/**
 * What a chart looks like, and how good it is from 50 to 95.
 *   breakout  it closed over an old high in the last three days and is still there
 *   up        over its averages, the short one over the long one, and higher than four weeks ago
 *   falling   under its averages, the short one under the long one, and lower than four weeks ago; or a long way down in the four weeks
 *   turning   it had a real dip and is up from it; or it came back over its average after a fall
 *   sideways  none of these
 * @param {Array} days  the days before the week, oldest first (market.js standing)
 * @returns {{ setup: string, chart: number }|null} null = too few days to say anything
 */
export function readStock(days, normalDayPct) {
  const f = readDays(days);
  if (!f) return null;
  const closes = days.slice(-MONTH - 1).map((d) => d.close), move = (from, to) => ((to / from - 1) * 100) / normalDayPct, month = move(closes[0], f.close), fromHigh = move(f.high.price, f.close);
  const over = f.close > f.fast, rising = f.fast > f.slow, { turned } = standOf({ closes, normalDayPct, monthAgo: closes[0] });
  const setup = f.broke && f.close >= f.broke.high.price ? 'breakout'
    : over && rising && month >= CLIMB ? 'up'
      : !over && month <= (rising ? -FALL : -SLIDE) ? 'falling'
        : turned || (over && !rising && month >= CLIMB) ? 'turning' : 'sideways';
  return { setup, chart: Math.round(between(SCORE.least, SCORE.from + SCORE.month * month + SCORE.high * (fromHigh + SCORE.usual), SCORE.most)) };
}
