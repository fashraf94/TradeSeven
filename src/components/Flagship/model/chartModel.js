// src/components/Flagship/model/chartModel.js
//
// THE CHART VIEW: the stock's candles with the plan's own prices on them. The
// chart itself is the app's (src/components/Research/StockChart.jsx); this
// turns a plan into what that chart draws, and into the card under it.

import { calculateRollingSMA } from '../../../services/technicalIndicators';
import { money } from '../words';

/** The sample's volume is a share of the busiest day; a chart wants shares traded. */
const SHARES = 1e6;
/** The month before the week, and its last part: where the stock's own high and low come from. */
const MONTH = 28, LATELY = 12;
const AVERAGE_DAYS = 20;

const bar = ({ date, open, high, low, close, volume }) => ({ date, open, high, low, close, volume: volume * SHARES });

/** What the app's chart takes: candles, the average, the two levels of the month, and the plan's three prices from its own day on. Null for a stock without a candle. */
export function chartModel(facts, { symbol, plan, wait, planDay }, timeframe) {
  const daily = facts.candles(symbol), days = daily.map(bar), bars = timeframe === '1W' ? facts.candles(symbol, true).map(bar) : days, last = days[days.length - 1], month = daily.filter((c) => c.day === undefined).slice(-MONTH), before = month.length ? month : daily;
  if (!last) return null;
  const day = last.date < facts.dateOf(planDay) ? last.date : facts.dateOf(planDay); // a plan for a day that has no candle yet starts at the newest one
  return {
    bars, newestFirst: bars.slice().reverse(),
    average: { sma20: calculateRollingSMA(days.slice().reverse(), AVERAGE_DAYS), sma50: [] },
    levels: { resistance: [{ price: Math.max(...before.map((c) => c.high)) }], support: [{ price: Math.min(...before.slice(-LATELY).map((c) => c.low)) }], currentPrice: last.close },
    marks: plan && { marks: [], shown: [], lit: [], dailyDates: days.map((d) => d.date), plan: { stop: plan.prices.out, target: plan.prices.bank, close: plan.prices.start, day, words: { stop: 'Get out', target: 'Bank' } } },
    waitsFor: plan && wait && wait.price !== null ? wait.price : null,
  };
}

const CHECK_LINES = ['None of the three. Coach waits.', 'Only one of three. Coach waits.', 'Two of three. Coach can work with that.', 'All three say yes, so Coach likes the chart.'];
/** Two are enough for a coach only when the stock is its kind. */
const NOT_ENOUGH = 'Two of three. Coach waits for the third.';

const NOT_WRITTEN = { title: 'No plan, so no prices yet', line: 'Make a plan and its two prices show up here.' }, NOT_OURS = { title: 'We cannot see their plan', line: 'Its prices show up here only while a stock is ours or free.' };

/** The card under the candles: the plan's two prices with what they risk and pay, or the coach's three checks. */
export function levelsModel(facts, { symbol, mine, free, board, plan, wait, planDay }) {
  const on = mine ? planDay : facts.day, checks = facts.coachChecks(symbol, on), found = checks.filter((c) => c.ok).length;
  const both = { checks, checkLine: found === 2 && facts.coachMood(symbol, on) <= 0 ? NOT_ENOUGH : CHECK_LINES[found], found: `${found} of ${checks.length}` };
  if (!plan) { const ours = free || board; return { ...both, levels: null, note: ours ? 'no plan yet' : 'not ours', empty: ours ? NOT_WRITTEN : NOT_OURS }; }
  const { start, bank, out } = plan.prices, part = (size) => `${money(size)} \u00b7 ${((size / start) * 100).toFixed(1)}%`;
  return {
    ...both, note: 'the plan',
    levels: {
      from: wait ? 'once it starts' : `from ${money(start)}`, out: money(out), risk: part(start - out),
      bank: bank === null ? 'The close' : money(bank), reward: bank === null ? null : part(bank - start), ratio: bank === null ? null : ((bank - start) / (start - out)).toFixed(1),
    },
  };
}
