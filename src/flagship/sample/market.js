// src/flagship/sample/market.js
//
// THE SAMPLE WEEK'S MARKET: a made-up price path for every stock and day, the
// same every time, cut into the half hour bars the rules read (../plan.js).
//
// A day is fourteen moments, 9:30 AM to 4:00 PM ET, half an hour apart. There
// are no opening gaps: a day's first bar starts at the last close.

import { weekSessions } from '../week.js';
import { stockOf } from './slate.js';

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

/** Three days drawn by hand, because the week's story turns on them. */
const BY_HAND = {
  GEV0: [0.6, 1.1, 1, 1.5, 1.9, 1.7, 2.1, 2.4, 2.6, 2.9, 3.3, 3.9, 4.6, 5],
  NRG4: [0.9, 1.4, 2.2, 2.6, 3.4, 3.8, 4.1, 4.9, 5.2, 5.6, 6.1, 6.7, 7.1, 7.4],
  COIN0: [1.1, 1.9, 2.6, 3.1, 3.4, 3.9, 4.2, 4, 4.3, 4.4, 4.1, 3.8, 3.5, 3.2],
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
const SHAPES = {
  up: (x) => 0.1 + 0.78 * x + wave(x, 0.05, 15),
  turning: (x) => (x < 0.55 ? 0.1 + 1.35 * x : x < 0.84 ? 0.84 - 1.25 * (x - 0.55) : 0.48 + 1.5 * (x - 0.84)),
  breakout: (x) => (x < 0.78 ? 0.36 + wave(x, 0.07, 21) : 0.42 + 2.2 * (x - 0.78)),
  sideways: (x) => 0.5 + wave(x, 0.09, 17),
  falling: (x) => 0.9 - 0.7 * x + wave(x, 0.05, 13),
};
const MONTH = 28;

/** The four weeks before the game as 29 heights from 0 to 1, oldest first, true to the stock's setup. */
function monthOf(symbol) {
  const random = seeded(`shape${symbol}`), shape = SHAPES[stockOf(symbol).setup];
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

/** The weekdays before the week, oldest first. (A holiday among them would not matter: the prices are made up.) */
const DAYS_BEFORE = (() => {
  const day = new Date(`${WEEK[0].date}T12:00:00Z`), list = [];
  while (list.length < MONTH) { day.setUTCDate(day.getUTCDate() - 1); if (day.getUTCDay() % 6) list.unshift(day.toISOString().slice(0, 10)); }
  return list;
})();

/**
 * Daily candles for the chart: the weeks before, then this week up to the
 * moment given. `n` counts days from 1; this week's days also carry `day`.
 * @param {{ day: number, step: number }|null} upTo null = before the week
 */
export function candlesOf(symbol, upTo) {
  const { close, normalDayPct } = stockOf(symbol), random = seeded(`wick${symbol}`), prices = monthPrices(symbol), usual = (close * normalDayPct) / 100;
  const before = prices.slice(1).map((c, k) => {
    const open = prices[k] + (random() - 0.5) * usual * 0.34, up = (0.12 + random() * 0.42) * usual, down = (0.14 + random() * 0.4) * usual;
    return { n: k + 1, date: DAYS_BEFORE[k], open, close: c, high: Math.max(open, c) + up, low: Math.min(open, c) - down, volume: 0.42 + random() * 0.3 + Math.min(0.28, Math.abs(c - open) / usual / 5) };
  });
  if (!upTo) return before;
  const now = Array.from({ length: upTo.day + 1 }, (_, day) => {
    const last = closeBefore(symbol, day), moves = pathOf(symbol, day).slice(0, day === upTo.day ? upTo.step + 1 : CLOSE + 1), seen = moves.map((m) => last * (1 + m / 100)), ran = Math.abs(moves[moves.length - 1]) / normalDayPct;
    const open = last * (1 + moves[0] / 200), end = seen[seen.length - 1], share = day === upTo.day ? (upTo.step + 2) / (CLOSE + 2) : 1;
    return { n: MONTH + 1 + day, day, date: WEEK[day].date, open, close: end, high: Math.max(open, ...seen) + usual * 0.08, low: Math.min(open, ...seen) - usual * 0.08, volume: share * (0.5 + Math.min(0.45, ran / 4)) }; // a day that is still on shows what it has traded so far, no more
  });
  return [...before, ...now];
}

/** Five days in one candle, dated by its first day. */
export function weekly(candles) {
  const weeks = [];
  for (const c of candles) {
    const w = Math.floor((c.n - 4) / 5), last = weeks[weeks.length - 1];
    if (last?.w !== w) weeks.push({ ...c, w, from: c.n, to: c.n });
    else Object.assign(last, { close: c.close, high: Math.max(last.high, c.high), low: Math.min(last.low, c.low), volume: last.volume + c.volume, to: c.n });
  }
  const most = Math.max(...weeks.map((c) => c.volume));
  return weeks.map((c) => ({ ...c, n: (c.from + c.to) / 2, wide: true, volume: c.volume / most }));
}
