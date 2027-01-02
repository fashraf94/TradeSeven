// src/flagship/real/market.js
//
// A REAL WEEK'S MARKET, from what the price route answered: the same questions
// as the made-up one (../sample/market.js), with real prices behind them.
//
// A real stock opens somewhere else than it closed the night before. So the
// first thing a plan hears of a day is its opening price, at the bell, and only
// then the first half hour. The rules are told both, one after the other: a
// plan that is past one of its prices at the bell ends there, at the opening
// price, and nobody can change it before that.

import { CHECK, CLOSE, HALF_HOUR, standOf, weekly } from '../solo/moments.js';
import { once } from '../solo/once.js';

/** The first half hour starts this long after the opening price, in ms: after it, and before anything else. */
export const PRINT = 1;
/** A day with fewer of its thirteen half hours than this has no prices to play with. One that misses a few stood still in them. */
const ENOUGH = 10;
/** Trading days in the four weeks before. */
export const MONTH = 20;
/** The last half hour bar and the official close are the same kind of share when they are this close to each other. */
const SAME = 1.2;
/** Volumes are in millions of shares. */
const MILLION = 1e6;

/** A move in percent, to a millionth of one. */
const moveOf = (price, last) => Math.round((price / last - 1) * 1e8) / 1e6;
/** Several bars as one. */
const joined = (bars) => ({ open: bars[0].open, high: Math.max(...bars.map((b) => b.high)), low: Math.min(...bars.map((b) => b.low)), close: bars[bars.length - 1].close, volume: bars.reduce((sum, b) => sum + b.volume, 0) });

/**
 * A stock's days on the scale of the last one before the week: `before` it, oldest first, and one for each day of the week
 * (null for a day without a row). Null when there is no day before the week.
 */
export function standing(days, week) {
  const first = days.findIndex((d) => d.date >= week[0].date), before = first < 0 ? days : days.slice(0, first), last = before[before.length - 1];
  if (!last) return null;
  const on = ({ scale, ...row }) => { const by = scale / last.scale; return { date: row.date, open: row.open * by, high: row.high * by, low: row.low * by, close: row.close * by, volume: row.volume / by / MILLION, by }; };
  return { before: before.map(on), days: week.map(({ date }) => { const row = days.find((d) => d.date === date); return row ? on(row) : null; }) };
}

/**
 * @param {Object} o
 * @param {Array} o.week                             its trading days (../week.js weekSessions), all of them full ones
 * @param {Map<string, Array>} o.days                every stock's days (answers.js readDays)
 * @param {Map<string, Array>|null} o.bars           every stock's bars (answers.js readBars); null until they are there, which the first bell has to wait for
 * @param {(symbol: string) => Object} o.stockOf     a stock or a fund, with its normal day
 */
export function marketOf({ week, days, bars, stockOf }) {
  const timeOf = (day, step) => week[day].openMs + step * HALF_HOUR, standOn = once((symbol) => standing(days.get(symbol), week));

  /**
   * A day's prices: `at` the fourteen moments, the opening price first and the official close last, and the thirteen half
   * hours between them. Null for a day without enough of them: then the stock has no price on it.
   */
  const dayOf = once((symbol, day) => {
    const row = standOn(symbol).days[day], { openMs, closeMs } = week[day], all = (bars.get(symbol) || []).filter((b) => b.at >= openMs && b.at < closeMs);
    if (!row || !all.length) return null;
    // the bars are counted in the shares of their own day, or in today's: the official close says which
    const raw = row.close / row.by, off = raw / all[all.length - 1].close, by = row.by * (off > SAME || off < 1 / SAME ? off : 1), slots = Array.from({ length: CLOSE }, () => []);
    all.forEach((b) => slots[Math.floor((b.at - openMs) / HALF_HOUR)].push(b));
    if (slots.filter((s) => s.length).length < ENOUGH) return null;
    let last = slots[0].length ? null : row.open;
    const halfHours = slots.map((slot, k) => {
      const bar = slot.length ? joined(slot) : null, b = bar ? { open: bar.open * by, high: bar.high * by, low: bar.low * by, close: bar.close * by, volume: bar.volume / by / MILLION } : { open: last, high: last, low: last, close: last, volume: 0 };
      last = b.close;
      return { at: timeOf(day, k), ...b };
    });
    return { at: [halfHours[0].open, ...halfHours.slice(0, -1).map((b) => b.close), row.close], halfHours };
  });

  /** The close of the day before `day`; before the first one it is that of the week before. A stock that did not trade keeps the close it had. */
  const closeBefore = once((symbol, day) => { const { before, days: own } = standOn(symbol); return (own.slice(0, day).filter(Boolean).pop() ?? before[before.length - 1]).close; });
  const pathOf = once((symbol, day) => { const last = closeBefore(symbol, day), found = dayOf(symbol, day); return found ? found.at.map((price) => moveOf(price, last)) : Array.from({ length: CLOSE + 1 }, (_, k) => (k === CLOSE ? moveOf(closeBefore(symbol, day + 1), last) : 0)); });
  const priceAt = (symbol, day, step) => dayOf(symbol, day)?.at[step] ?? null;

  /** What the rules read: the opening price by itself, then the half hours. */
  const ofStock = once((symbol, day) => {
    const found = dayOf(symbol, day);
    if (!found) return [];
    const [first, ...others] = found.halfHours, { at, open } = first;
    return [{ at, open, high: open, low: open, close: open, volume: 0 }, { ...first, at: at + PRINT }, ...others];
  });
  const barsOf = (symbol, day, step) => ofStock(symbol, day).slice(0, step + 1);
  /** The same for SPY or a fund, which plans only look back at: its first half hour counts once it is over, and its opening price is part of it. */
  const watchedBars = (fund, day, step) => barsOf(fund, day, step).slice(1);

  const candles = once((symbol) => standOn(symbol).before.map(({ date, open, high, low, close, volume }, k) => ({ n: k + 1, date, open, high, low, close, volume })));
  /** A day of the week in one candle, up to a moment. Once it has closed, it has the official close and the day's own volume. */
  const candleOn = once((symbol, day, step) => {
    const found = dayOf(symbol, day), row = standOn(symbol).days[day], of = { n: standOn(symbol).before.length + 1 + day, day, date: week[day].date };
    if (!found) { const last = closeBefore(symbol, day); return { ...of, open: last, high: last, low: last, close: last, volume: 0 }; }
    const open = found.at[0], past = found.halfHours.slice(0, step), close = found.at[step];
    return { ...of, open, close, high: Math.max(open, close, ...past.map((b) => b.high)), low: Math.min(open, close, ...past.map((b) => b.low)), volume: step === CLOSE ? row.volume : past.reduce((sum, b) => sum + b.volume, 0) };
  });
  const candlesOf = (symbol, upTo) => [...candles(symbol), ...(upTo ? Array.from({ length: upTo.day + 1 }, (_, day) => candleOn(symbol, day, day === upTo.day ? upTo.step : CLOSE)) : [])];
  /** The closes of the four weeks before, oldest first, with the one they started from. */
  const monthPrices = once((symbol) => standOn(symbol).before.slice(-MONTH - 1).map((d) => d.close));

  return {
    WEEK: week, CHECK, CLOSE, HALF_HOUR, PRINT, timeOf, weekly,
    pathOf, priceAt, barsOf, watchedBars, closeBefore, candlesOf, monthPrices,
    closedCandles: (symbol, closed) => candlesOf(symbol, closed ? { day: closed - 1, step: CLOSE } : null),
    /** What a stock did over the days of the week before `day`, two at most, in percent. */
    lastDays: (symbol, day) => Array.from({ length: Math.min(2, day) }, (_, k) => pathOf(symbol, day - 1 - k)[CLOSE]).reduce((sum, move) => sum + move, 0),
    chartOf: (symbol, closed) => {
      const closes = [...monthPrices(symbol), ...week.slice(0, closed).map((_, day) => closeBefore(symbol, day + 1))];
      return standOf({ closes: closes.slice(-MONTH - 1), normalDayPct: stockOf(symbol).normalDayPct, monthAgo: closes[closes.length - 1 - MONTH] });
    },
  };
}
