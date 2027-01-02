// src/flagship/real/answers.js
//
// WHAT THE PRICE ROUTE ANSWERS, read into plain rows. The route is the one the
// app's own charts ask (api/stocks/historical.js); who asks it is prices.js.
//
// Nothing is guessed: an answer that is not what was asked for is no answer
// (null). The route sends daily rows when it has no bars, and that is one of
// those.

import { HALF_HOUR } from '../solo/moments.js';

/**
 * The two things a week needs to know about a stock: its days, asked the way the app's chart asks them, so that one answer
 * serves both, and its bars. Those are bars of five minutes, as in the app's Battle chart. The route can be asked for half
 * hours too, but the feed behind it names one, five and sixty minutes as all it has.
 */
export const ASKS = Object.freeze({
  days: Object.freeze({ timeframe: '1d', days: 400 }),
  bars: Object.freeze({ timeframe: '5m', days: 20 }),
});

/** From one day to the next the part of a close that is left after splits and dividends moves by this much only for a split. A dividend moves it by a few percent at most. */
const SPLIT = 1.2;

const isPrice = (n) => Number.isFinite(n) && n > 0;
const priced = (row) => !!row && [row.open, row.high, row.low, row.close].every(isPrice) && row.high >= Math.max(row.open, row.close) && row.low <= Math.min(row.open, row.close);
const rowsOf = (answer, { timeframe }) => (answer?.success === true && answer.timeframe === timeframe && Array.isArray(answer.data) ? answer.data.filter(priced) : []);
const shares = ({ volume }) => (Number.isFinite(volume) && volume > 0 ? volume : 0);

/**
 * A stock's days, oldest first: { date, open, high, low, close, volume, scale }. The prices are the ones of that day.
 * `scale` turns two days into the same kind of share: a price times its own day's scale and divided by another day's is a
 * price of that other day's shares. It changes on the day of a split and on no other; a day that does not say what is left
 * of its close counts like the one before it.
 */
export function readDays(answer) {
  const rows = rowsOf(answer, ASKS.days).filter(({ date }) => /^\d{4}-\d\d-\d\d$/.test(date)).sort((a, b) => (a.date < b.date ? -1 : 1));
  if (!rows.length) return null;
  let scale = 1, kept = null;
  return rows.map((row) => {
    const { date, open, high, low, close, adjusted_close: adjusted } = row, part = isPrice(adjusted) ? adjusted / close : kept, by = part / (kept ?? part);
    if (by > SPLIT || by < 1 / SPLIT) scale *= by;
    kept = part;
    return { date, open, high, low, close, volume: shares(row), scale };
  });
}

/**
 * A stock's half hours, oldest first: { at, open, high, low, close, volume }, `at` being the moment one starts in epoch ms.
 * Each is made of its bars, of those that are there. The hours before and after the session are among them.
 */
export function readBars(answer) {
  const bars = rowsOf(answer, ASKS.bars).map((row) => ({ at: /T/.test(row.date) ? Date.parse(row.date) : NaN, open: row.open, high: row.high, low: row.low, close: row.close, volume: shares(row) })).filter(({ at }) => Number.isFinite(at)).sort((a, b) => a.at - b.at), halfHours = [];
  for (const bar of bars) {
    const at = Math.floor(bar.at / HALF_HOUR) * HALF_HOUR, last = halfHours[halfHours.length - 1];
    if (last?.at !== at) halfHours.push({ ...bar, at });
    else Object.assign(last, { high: Math.max(last.high, bar.high), low: Math.min(last.low, bar.low), close: bar.close, volume: last.volume + bar.volume });
  }
  return halfHours.length ? halfHours : null;
}
