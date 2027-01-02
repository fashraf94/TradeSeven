// src/components/Flagship/model/replayModel.js
//
// "PLAY THE PATTERN" IN THE GAME: one pattern on a stock's chart as the picture
// that the player of Ideas takes (src/components/CommandCenter/hub/
// planPlayModel.js and planChartModel.js, used as they are). Each check of the
// pattern is a step on its own day, and the last step is where a plan on it
// would bank and get out. A pattern that is not on the chart plays up to the
// check that ended it.

import { STYLES } from '../../../flagship/rules.js';
import { chartDay, money } from '../words';
import { nameOfPattern, stepsOf, styleOf } from './patternModel';
import { drawPlan } from './planModel';

/** The player's chart is drawn for this many days (sections/PlanChart.jsx CHART_DAYS). */
const DAYS = 60;
const FAST = 20, SLOW = 50;
/** What the player's chart knows how to draw for a step: the average it is about, or the stock beside a fund. It rings the day of any other one and adds nothing. */
const DRAWS = Object.freeze({
  trend: 'regime_stack', rising: 'slow_rising', dipped: 'pullback_touch', resumed: 'pullback_close', stockUp: 'pullback_close',
  wasUnder: 'prior_close_at_or_under_average', closedOver: 'close_above_average', beatsSector: 'ahead_of_sector_fund', sectorUp: 'ahead_of_sector_fund',
});

const value = (v) => ({ value: v, text: money(v) });
/** The average of the closes up to each of the last days; null where the chart does not go back far enough. */
const averageAt = (days, k, size) => (k + 1 < size ? null : days.slice(k + 1 - size, k + 1).reduce((sum, d) => sum + d.close, 0) / size);

/** The fund of the stock's sector over the last 20 days, beside which the player draws the stock. Null without its prices. */
function besideFund({ fund, facts: { then, last } }) {
  const from = fund?.days.findIndex((d) => d.date === then.date) ?? -1, to = fund?.days.findIndex((d) => d.date === last) ?? -1;
  return from < 0 || to < 0 ? null : { symbol: fund.symbol, moves: { from: then.date, to: last }, base: { date: then.date, close: fund.days[from].close }, closes: fund.days.slice(from + 1, to + 1).map(({ date, close }) => ({ date, close })) };
}

/** The last step: where a plan on the pattern banks and gets out, and what the player's two tiles say about it. */
function pricesOf(facts, { symbol, day, start }, id) {
  const style = styleOf(id), { prices: { start: from, bank, out } } = drawPlan(facts, { symbol, style, place: 0, day, start }), away = (price) => `${((Math.abs(price - from) / from) * 100).toFixed(1)}%`;
  return {
    line: `A ${STYLES[style].label.toLowerCase()} plan banks at ${money(bank)}, the target, and gets out at ${money(out)}, the stop.`, levels: { target: value(bank), stop: value(out) },
    tiles: { target: `${away(bank)} above the start`, stop: `${away(out)} below the start`, ratio: `The target is ${((bank - from) / (from - out)).toFixed(1)} times as far as the stop.` },
  };
}

/**
 * @param {Object} o
 * @param {string} o.symbol
 * @param {string} o.pattern   its id (src/flagship/patterns.js)
 * @param {number} o.planDay   the morning whose chart is played
 * @param {number} o.start     the price a plan would start at
 * @returns {Object|null} null for a chart that nobody can read, or one too short to be drawn
 */
export function replayOf(facts, { symbol, pattern, planDay, start }) {
  const chart = facts.chartOn(symbol, planDay);
  if (!chart || chart.days.length < DAYS) return null;
  const { days, patterns, facts: { fast, slow } } = chart, from = days.length - DAYS, shown = days.slice(from), { there, checks } = patterns[pattern], last = days[days.length - 1];
  const steps = stepsOf(chart, pattern), prices = there && Number.isFinite(start) ? pricesOf(facts, { symbol, day: planDay, start }, pattern) : null, end = { check: 'levels', heading: 'That sets the two prices', holds: prices ? true : null, line: prices?.line ?? '', day: last.date };
  return {
    state: there ? 'found' : 'so_far', pattern, name: nameOfPattern(pattern), until: chartDay(last.date, last.date), through: checks.length + (prices ? 1 : 0),
    steps: [...steps.map(({ check, heading, holds, line, made }) => ({ check: DRAWS[check] ?? check, heading, holds, line, day: made?.day ?? null })), end].map((step, k) => ({ number: k + 1, ...step })),
    candles: { days: shown.map(({ date, open, high, low, close, volume }) => ({ date, open, high, low, close, volume })) },
    averages: shown.map((_, k) => ({ sma20: averageAt(days, from + k, FAST), sma50: averageAt(days, from + k, SLOW) })),
    levels: prices?.levels ?? {}, tiles: prices?.tiles ?? null,
    /** The two averages as the rules read them that morning: a step says the same price as the chart. */
    latest: { close: value(last.close), sma20: value(fast), sma50: value(slow) }, fund: besideFund(chart),
  };
}
