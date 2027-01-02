// src/flagship/sample/market.js
//
// THE SAMPLE WEEK'S MARKET: a made-up price path for every stock and day, the
// same every time, cut into the half hour bars the rules read (../plan.js).
//
// A day is fourteen moments, 9:30 AM to 4:00 PM ET, half an hour apart. There
// are no opening gaps: a day's first bar starts at the last close.

import { weekSessions } from '../week.js';
import { shapeOf, stockOf } from './slate.js';

/** How long a bar lasts. */
export const HALF_HOUR = 30 * 60_000;

/** The last moment of a day (the close), and the moment of the plan check. */
export const CLOSE = 13;
export const CHECK = 9;
/** Any week of five full days would do. Only the chart shows its dates. */
export const WEEK = weekSessions('2027-02-01');

/** When a moment of a day is, in epoch ms. */
export const timeOf = (day, step) => WEEK[day].openMs + step * HALF_HOUR;

const hash = (text) => { let h = 2166136261; for (const c of text) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
/** Numbers that look random and are the same on every run: 0 to 1. */
const seeded = (text) => { let seed = hash(text) || 1; return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }; };
const tenth = (v) => Math.round(v * 10) / 10;

/** Days drawn by hand, because the week's story turns on them: three of stocks, and the Tuesday on which the market turns around noon. */
const BY_HAND = {
  GEV0: [0.6, 1.1, 1, 1.5, 1.9, 1.7, 2.1, 2.4, 2.6, 2.9, 3.3, 3.9, 4.6, 5],
  NRG4: [0.9, 1.4, 2.2, 2.6, 3.4, 3.8, 4.1, 4.9, 5.2, 5.6, 6.1, 6.7, 7.1, 7.4],
  COIN0: [1.1, 1.9, 2.6, 3.1, 3.4, 3.9, 4.2, 4, 4.3, 4.4, 4.1, 3.8, 3.5, 3.2],
  SPY1: [0.1, 0, -0.2, -0.3, -0.5, -0.7, -0.8, -0.7, -0.6, -0.6, -0.5, -0.4, -0.4, -0.5],
};
const paths = new Map(Object.entries(BY_HAND));

/** A stock's day: how far it has moved from the last close at each moment, in percent. It never crosses a bomb the close does not keep. */
export function pathOf(symbol, day) {
  const key = symbol + day;
  if (paths.has(key)) return paths.get(key);
  const { normalDayPct, week } = stockOf(symbol), end = week[day], days = Math.abs(end) / normalDayPct;
  const cap = ([1, 1.5, 2].find((k) => days < k) ?? 9) * normalDayPct - 0.1, random = seeded(key);
  let drift = 0;
  const path = Array.from({ length: CLOSE }, (_, step) => {
    const x = step / CLOSE;
    drift = drift * 0.72 + (random() - 0.5) * normalDayPct * 0.34;
    const move = end * (0.12 + 0.88 * x ** 0.85) + drift * Math.sin(Math.PI * Math.min(1, x + 0.08));
    return tenth(Math.max(-cap, Math.min(cap, move)));
  });
  paths.set(key, [...path, end]);
  return paths.get(key);
}

/** The close of the day before `day`; before Monday it is last Friday's. */
export const closeBefore = (symbol, day) => stockOf(symbol).week.slice(0, day).reduce((price, move) => price * (1 + move / 100), stockOf(symbol).close);

/** The stock's price at a moment. */
export const priceAt = (symbol, day, step) => closeBefore(symbol, day) * (1 + pathOf(symbol, day)[step] / 100);

/** The bars of a day up to a moment. At the opening bell there is one: from the last close to the first price. */
export function barsOf(symbol, day, step) {
  const path = pathOf(symbol, day), last = closeBefore(symbol, day), price = (move) => last * (1 + move / 100);
  const bar = (k, moves) => ({ at: timeOf(day, k), open: price(moves[0]), high: price(Math.max(...moves)), low: price(Math.min(...moves)), close: price(moves[moves.length - 1]) });
  if (step === 0) return [bar(0, [0, path[0]])];
  return Array.from({ length: Math.min(step, CLOSE) }, (_, k) => bar(k, k === 0 ? [0, path[0], path[1]] : [path[k], path[k + 1]]));
}

/** What a stock did over the days before `day`, two at most, in percent. */
export const lastDays = (symbol, day) => stockOf(symbol).week.slice(Math.max(0, day - 2), day).reduce((sum, move) => sum + move, 0);

const wave = (x, size, speed) => size * Math.sin(x * speed);
/** Four weeks drawn from 0 to 1 across and 0 to 1 up. The first five are the setups, the others what the last days did to one (slate.js LATELY). */
const SHAPES = {
  up: (x) => 0.1 + 0.78 * x + wave(x, 0.05, 15),
  turning: (x) => (x < 0.55 ? 0.1 + 1.35 * x : x < 0.84 ? 0.84 - 1.25 * (x - 0.55) : 0.48 + 1.5 * (x - 0.84)),
  breakout: (x) => (x < 1 ? 0.36 + wave(x, 0.07, 21) : 0.66),
  sideways: (x) => 0.5 + wave(x, 0.09, 17),
  falling: (x) => 0.9 - 0.7 * x + wave(x, 0.05, 13),
  rested: (x) => (x < 0.64 ? 0.1 + 1.05 * x : 0.77 - 0.13 * Math.sin((Math.PI * (x - 0.64)) / 0.36)),
  fresh: (x) => (x < 1 ? SHAPES.rested(x) : 0.99),
  recovered: (x) => (x < 0.28 ? 0.72 - 0.9 * x : x < 0.46 ? 0.47 + 1.5 * (x - 0.28) : x < 0.62 ? 0.74 - 2.05 * (x - 0.46) : x < 1 ? 0.41 + wave(x, 0.02, 30) : 0.62),
  washed: (x) => (x < 0.8 ? 0.9 - 0.6 * x : x < 0.94 ? 0.42 - 2.3 * (x - 0.8) : 0.1 + 2.6 * (x - 0.94)),
  shaken: (x) => 0.9 - 0.7 * x + wave(x, 0.04, 13),
};
const MONTH = 28;

/** The four weeks before the game as 29 heights from 0 to 1, oldest first, true to the stock's setup. */
function monthOf(symbol) {
  const random = seeded(`shape${symbol}`), shape = SHAPES[shapeOf(symbol)];
  let drift = 0;
  return Array.from({ length: MONTH + 1 }, (_, k) => {
    drift = drift * 0.6 + (random() - 0.5) * 0.08;
    return Math.max(0, Math.min(1, shape(k / MONTH) + (k === MONTH ? 0 : drift)));
  });
}
/** The same four weeks as prices, ending at last Friday's close. */
export function monthPrices(symbol) {
  const heights = monthOf(symbol), { close, normalDayPct } = stockOf(symbol), size = normalDayPct * 6.5;
  return heights.map((h) => close * (1 + ((h - heights[MONTH]) * size) / 100));
}

/**
 * What a stock's chart says after some days of the week have closed, worked out from the closes the chart draws: the four
 * weeks before and the days since. Distances are in its normal days.
 */
export function chartOf(symbol, closed) {
  const closes = [...monthPrices(symbol).slice(1), ...WEEK.slice(0, closed).map((_, day) => closeBefore(symbol, day + 1))], last = closes[closes.length - 1], recent = closes.slice(-20);
  const days = (from, to) => ((to / from - 1) * 100) / stockOf(symbol).normalDayPct, high = Math.max(...closes), week = closes.slice(-6), low = Math.min(...week);
  const dropped = recent.some((c, k) => days(Math.max(...recent.slice(0, k + 1)), c) <= -1.5);
  return {
    above: last > recent.reduce((a, b) => a + b, 0) / recent.length, higher: last > closes[closes.length - MONTH], // than its 20 day average, and than four weeks ago
    near: days(high, last) >= -0.5, far: days(high, last) <= -2, // from its high
    dropped, turned: dropped && days(low, last) >= 0.75 && last > week[week.length - 3], // a real dip in the last four weeks, and up from it now
    climbs: days(week[0], last) >= 0.5, // over the last five days
  };
}

/** How the months before those four weeks went, for each setup and for one that came back over its average: 0 is where the four weeks start, `x` runs from 0 (the oldest day) to 1. */
const EARLIER = {
  up: (x) => -0.95 * (1 - x) + wave(x, 0.13, 14),
  turning: (x) => -0.85 * (1 - x) + wave(x, 0.15, 11),
  breakout: (x) => -0.3 * (1 - x) + wave(x, 0.1, 19) * (1 - x),
  sideways: (x) => wave(1 - x, 0.16, 12),
  falling: (x) => 0.1 * (1 - x) + 0.3 * Math.sin(Math.PI * x),
  recovered: (x) => wave(1 - x, 0.12, 12) - 0.45 * Math.sin(Math.PI * x),
};
/** The days before the four weeks, so that an average of 50 days can be drawn over the last 60. */
const EARLY = 84, DAYS = EARLY + MONTH;
/** Every close before the week, oldest first, one more than there are candles: the first candle needs a close before it. */
function pricesBefore(symbol) {
  const random = seeded(`early${symbol}`), { close, normalDayPct, setup } = stockOf(symbol), came = EARLIER[shapeOf(symbol)] ?? EARLIER[setup], month = monthPrices(symbol), size = normalDayPct * 6.5;
  let drift = 0;
  const early = Array.from({ length: EARLY }, (_, k) => { const x = k / EARLY; drift = drift * 0.82 + (random() - 0.5) * 0.15; return month[0] + (close * (came(x) + drift * (1 - x ** 8)) * size) / 100; });
  return [...early, ...month];
}

/** The weekdays before the week, oldest first. (A holiday among them would not matter: the prices are made up.) */
const DAYS_BEFORE = (() => {
  const day = new Date(`${WEEK[0].date}T12:00:00Z`), list = [];
  while (list.length < DAYS) { day.setUTCDate(day.getUTCDate() - 1); if (day.getUTCDay() % 6) list.unshift(day.toISOString().slice(0, 10)); }
  return list;
})();

const history = new Map();
/** The daily candles before the week. Most days stay close to their open and their close, and one in five goes a good deal further and comes back. */
function candlesBefore(symbol) {
  if (history.has(symbol)) return history.get(symbol);
  const { close, normalDayPct } = stockOf(symbol), random = seeded(`wick${symbol}`), prices = pricesBefore(symbol), usual = (close * normalDayPct) / 100;
  const reach = () => { const far = random(), size = random(); return (far > 0.8 ? 0.45 + size * 0.85 : 0.08 + size * 0.4) * usual; };
  history.set(symbol, prices.slice(1).map((c, k) => {
    const shape = shapeOf(symbol), shaken = k === DAYS - 1 && shape === 'shaken', rests = k > DAYS - 11 && (shape === 'rested' || shape === 'fresh'); // one went under its old low on the last day, and a lot was traded; the others keep under their old high
    const open = prices[k] + (random() - 0.5) * usual * 0.34, far = reach(), deep = reach(), up = rests ? Math.min(far, (k === DAYS - 1 && shape === 'rested' ? 0.1 : 0.16) * usual) : far, down = shaken ? usual : k === DAYS - 1 ? Math.min(deep, 0.3 * usual) : deep;
    return { n: k + 1, date: DAYS_BEFORE[k], open, close: c, high: Math.max(open, c) + up, low: Math.min(open, c) - down, volume: shaken ? 1 : 0.42 + random() * 0.26 + Math.min(0.32, Math.abs(c - open) / usual / 3.5) };
  }));
  return history.get(symbol);
}

/** A day of the week in one candle, up to a moment: its highest and lowest price are those of its half hour bars. */
function candleOn(symbol, day, step) {
  const { normalDayPct } = stockOf(symbol), last = closeBefore(symbol, day), moves = pathOf(symbol, day).slice(0, step + 1), end = moves[moves.length - 1], price = (move) => last * (1 + move / 100);
  const share = step === CLOSE ? 1 : (step + 2) / (CLOSE + 2); // a day that is still on shows what it has traded so far, no more
  return { n: DAYS + 1 + day, day, date: WEEK[day].date, open: price(moves[0] / 2), close: price(end), high: price(Math.max(0, ...moves)), low: price(Math.min(0, ...moves)), volume: share * (0.5 + Math.min(0.45, Math.abs(end) / normalDayPct / 4)) };
}

/**
 * Daily candles: the months before, then this week up to the moment given. `n`
 * counts days from 1; this week's days also carry `day`.
 * @param {{ day: number, step: number }|null} upTo null = before the week
 */
export const candlesOf = (symbol, upTo) => [...candlesBefore(symbol), ...(upTo ? Array.from({ length: upTo.day + 1 }, (_, day) => candleOn(symbol, day, day === upTo.day ? upTo.step : CLOSE)) : [])];
/** The daily candles of the days that have closed, `closed` of them in the week: what a morning's chart is read from. */
export const closedCandles = (symbol, closed) => candlesOf(symbol, closed ? { day: closed - 1, step: CLOSE } : null);

/** Five days in one candle, dated by its first day. */
export function weekly(candles) {
  const weeks = [];
  for (const c of candles) {
    const w = Math.floor((c.n - 3) / 5), last = weeks[weeks.length - 1];
    if (last?.w !== w) weeks.push({ ...c, w, from: c.n, to: c.n });
    else Object.assign(last, { close: c.close, high: Math.max(last.high, c.high), low: Math.min(last.low, c.low), volume: last.volume + c.volume, to: c.n });
  }
  const most = Math.max(...weeks.map((c) => c.volume));
  return weeks.map((c) => ({ ...c, n: (c.from + c.to) / 2, wide: true, volume: c.volume / most }));
}
