// src/components/Flagship/model/chartModel.js
//
// THE CHART VIEW: the stock's candles with the plan's own prices on them. The
// chart itself is the app's (src/components/Research/StockChart.jsx); this
// turns a plan into what that chart draws, and into the card under it.

import { calculateRollingSMA } from '../../../services/technicalIndicators';
import { money } from '../words';

/** A week brings its volumes in millions of shares (the sample's are made up); a chart wants shares. */
const SHARES = 1e6;
/** The month before the week, and its last part: where the stock's own high and low come from. */
const MONTH = 28, LATELY = 12;
/** The two averages the patterns go by. */
const FAST = 20, SLOW = 50;

const bar = ({ date, open, high, low, close, volume }) => ({ date, open, high, low, close, volume: volume * SHARES });

/** What the app's chart takes: candles, the average, the two levels of the month, and the plan's three prices from its own day on. Null for a stock without a candle. */
export function chartModel(facts, { symbol, plan, wait, planDay }, timeframe) {
  const daily = facts.candles(symbol), days = daily.map(bar), bars = timeframe === '1W' ? facts.candles(symbol, true).map(bar) : days, last = days[days.length - 1], month = daily.filter((c) => c.day === undefined).slice(-MONTH), before = month.length ? month : daily, back = days.slice().reverse();
  if (!last) return null;
  const day = last.date < facts.dateOf(planDay) ? last.date : facts.dateOf(planDay); // a plan for a day that has no candle yet starts at the newest one
  return {
    bars, newestFirst: bars.slice().reverse(),
    average: { sma20: calculateRollingSMA(back, FAST), sma50: calculateRollingSMA(back, SLOW) },
    levels: { resistance: [{ price: Math.max(...before.map((c) => c.high)) }], support: [{ price: Math.min(...before.slice(-LATELY).map((c) => c.low)) }], currentPrice: last.close },
    marks: plan && !plan.unpriced ? { marks: [], shown: [], lit: [], dailyDates: days.map((d) => d.date), plan: { stop: plan.prices.out, target: plan.prices.bank, close: plan.prices.start, day, words: { stop: 'Get out', target: 'Bank' } } } : null,
    waitsFor: plan && wait && wait.price !== null ? wait.price : null,
  };
}

const COUNT = ['None of the three.', 'Only one of three.', 'Two of three.', 'All three say yes.'];
/** What the coach makes of its three checks. A stock can be its kind and pass few of them, or pass all three and still not be; `waits` says that its plan waits for something. */
function checkLine(found, likes, waits) {
  if (likes) return found === 3 ? 'All three say yes, so Coach likes it.' : `${COUNT[found]} ${found === 2 ? 'Coach can work with that.' : 'Coach gives it time.'}`;
  if (!waits) return found === 3 ? "All three say yes, but it is not Coach's kind of stock." : `${COUNT[found]} It is not Coach's kind of stock.`;
  return `${COUNT[found]} ${found === 2 ? 'Coach waits for the third.' : found === 3 ? 'Coach waits for its price.' : 'Coach waits.'}`;
}

const NOT_PRICED = { title: 'No price yet', line: "The plan's two prices show up here as soon as the stock has one." };
const NOT_WRITTEN = { title: 'No plan, so no prices yet', line: 'Make a plan and its two prices show up here.' }, NOT_OURS = { title: 'We cannot see their plan', line: 'Its prices show up here only while a stock is ours or free.' };

/** The card under the candles: the plan's two prices with what they risk and pay, or the coach's three checks. */
export function levelsModel(facts, { symbol, mine, free, board, leaves, drop, plan, wait, planDay }) {
  const on = mine && !leaves ? planDay : facts.day, checks = facts.coachChecks(symbol, on, drop), found = checks.filter((c) => c.ok).length, likes = facts.coachMood(symbol, on, drop) > 0 || (free && !!facts.cameTo(symbol));
  const both = { checks, checkLine: checkLine(found, likes, !!wait), found: `${found} of ${checks.length}` }, none = (note, empty) => ({ ...both, levels: null, note, empty });
  if (!plan) return leaves ? none('it leaves', leaves) : free || board ? none('no plan yet', NOT_WRITTEN) : none('not ours', NOT_OURS);
  if (plan.unpriced) return none('no price yet', NOT_PRICED);
  const { start, bank, out } = plan.prices, part = (size) => `${money(size)} \u00b7 ${((size / start) * 100).toFixed(1)}%`;
  return {
    ...both, note: 'the plan',
    levels: {
      from: wait ? 'once it starts' : `from ${facts.startsAtBell?.(symbol, planDay) ? 'about ' : ''}${money(start)}`, out: money(out), risk: part(start - out),
      bank: bank === null ? 'The close' : money(bank), reward: bank === null ? null : part(bank - start), ratio: bank === null ? null : ((bank - start) / (start - out)).toFixed(1),
    },
  };
}
