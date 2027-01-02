// src/flagship/__fixtures__/feed.js
//
// A MADE-UP PRICE FEED, for the tests: answers of the shape the app's price
// route gives (api/stocks/historical.js), for the forty stocks and the ten
// funds. Every number in them is thrown by dice. Nothing of the real feed is
// here, and no test ever asks it.
//
// Its stocks do what real ones do and the sample's never did: they open
// somewhere else than they closed, trade before the bell and after the close,
// split, pay dividends, and lack a bar now and then.

import { getSessionForDate } from '../../utils/marketCalendar.js';
import { COMPANIES, FUND_NAMES } from '../solo/companies.js';
import { dice } from './dice.js';

const DAY = 86_400_000, HALF_HOUR = 30 * 60_000;
const seedOf = (text) => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const round = (n) => Math.round(n * 1e4) / 1e4;
/** One number around 0, mostly within 1 of it. */
const swing = (random) => (random() + random() + random() + random() - 2) * 1.7;

/** The trading days of some calendar days before a moment, oldest first. The app's calendar starts with 2026; a weekday before it counts as one. */
function tradingDays(now, back) {
  const list = [];
  for (let k = back; k >= 0; k -= 1) {
    const date = new Date(now - k * DAY).toISOString().slice(0, 10), weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
    const session = date < '2026' ? { isTradingDay: weekday % 6 > 0, openMs: Date.parse(`${date}T14:30:00Z`), closeMs: Date.parse(`${date}T21:00:00Z`) } : getSessionForDate(date);
    if (session?.isTradingDay) list.push({ date, openMs: session.openMs, closeMs: session.closeMs });
  }
  return list;
}

/** How a stock drifts on a day, in its usual moves, `ago` days before the last one. Longer ago than that nobody went anywhere. */
const SINCE = 70, DRIFTS = { up: () => 0.2, falling: () => -0.2, flat: () => 0, turning: (ago) => (ago > 34 ? 0.15 : ago > 14 ? -0.4 : 0.3) };

/**
 * @param {Object} o
 * @param {number} o.now                 the moment it is asked at, in epoch ms
 * @param {number} [o.seed]
 * @param {Object<string, string>} [o.drift]   how some stocks went: up, falling, flat or turning; the dice say it for the others
 * @param {Object<string, Object<string, number>>} [o.opens]   by stock and date: how far it opens from the last close, in percent
 * @param {Object<string, { date: string, by: number }>} [o.split]   a split in the morning of a date: `by` new shares for one
 * @param {Object<string, { date: string, pays: number }>} [o.dividend]   a dividend, as a part of the price
 * @param {Object<string, (bar: { date: string, slot: number }) => boolean>} [o.lacks]   which half hours of a stock the feed does not have
 * @param {number} [o.minutes]           how long a bar is: 30, or a part of it
 * @param {boolean} [o.todaysShares]     bars from before a split are counted in the shares of after it
 */
export function madeUpFeed({ now, seed = 1, drift = {}, opens = {}, split = {}, dividend = {}, lacks = {}, minutes = 30, todaysShares = false }) {
  const symbols = [...COMPANIES, ...FUND_NAMES].map((c) => c.symbol), days = tradingDays(now, 400).filter((d) => d.closeMs + 3 * 3_600_000 < now), from = now - 20 * DAY, asked = [];

  const made = new Map();
  /** Everything about one stock: its days as they were traded, and the bars of the last twenty days. */
  function madeFor(symbol) {
    if (made.has(symbol)) return made.get(symbol);
    const random = dice(seedOf(`${symbol}${seed}`)), isFund = FUND_NAMES.some((f) => f.symbol === symbol), usual = isFund ? 0.7 + random() * 0.5 : 0.9 + random() * 2.6, way = DRIFTS[drift[symbol] ?? ['up', 'flat', 'falling', 'turning'][Math.floor(random() * 4)]];
    const rows = [], bars = [], cut = split[symbol], paid = dividend[symbol];
    let last = 40 + random() * 400;
    days.forEach(({ date, openMs, closeMs }, k) => {
      const ago = days.length - 1 - k, drifts = ago < SINCE ? way(ago) * usual : 0, raw = cut && date < cut.date ? cut.by : 1, kept = (cut && date < cut.date ? 1 / cut.by : 1) * (paid && date < paid.date ? 1 - paid.pays : 1);
      const open = last * (1 + (opens[symbol]?.[date] ?? swing(random) * usual * 0.45) / 100), slots = Math.round((closeMs - openMs) / HALF_HOUR), steps = 30 / minutes;
      let price = open, high = open, low = open;
      for (let slot = 0; slot < slots; slot += 1) for (let part = 0; part < steps; part += 1) {
        const was = price, size = (usual * 0.8) / Math.sqrt(slots * steps);
        price *= 1 + (swing(random) * size + drifts / (slots * steps)) / 100;
        const top = Math.max(was, price) * (1 + (random() * size * 0.5) / 100), bottom = Math.min(was, price) * (1 - (random() * size * 0.5) / 100), volume = Math.round(1e5 + random() * 9e5);
        high = Math.max(high, top); low = Math.min(low, bottom);
        const at = openMs + slot * HALF_HOUR + part * minutes * 60_000, shares = todaysShares ? 1 : raw;
        if (at >= from && !lacks[symbol]?.({ date, slot })) bars.push({ date: new Date(at).toISOString(), open: round(was * shares), high: round(Math.max(was * shares, top * shares)), low: round(Math.min(was * shares, bottom * shares)), close: round(price * shares), adjusted_close: round(price * shares), volume: Math.round(volume / shares) });
      }
      // before the bell and after the close a few shares change hands, sometimes far away from the day's prices
      for (const at of [openMs - 2 * HALF_HOUR, openMs - HALF_HOUR, closeMs, closeMs + HALF_HOUR]) if (at >= from) { const p = price * (1 + swing(random) * 0.03) * (todaysShares ? 1 : raw); bars.push({ date: new Date(at).toISOString(), open: round(p), high: round(p * 1.01), low: round(p * 0.99), close: round(p), adjusted_close: round(p), volume: 900 }); }
      const close = price * (1 + (random() - 0.5) * 0.0008);
      rows.push({ date, open: round(open * raw), high: round(Math.max(high, close) * raw), low: round(Math.min(low, close) * raw), close: round(close * raw), adjusted_close: round(close * raw * kept), volume: Math.round((2e6 + random() * 8e6) / raw) });
      last = close;
    });
    made.set(symbol, { rows: rows.reverse(), bars: bars.sort((a, b) => (a.date < b.date ? 1 : -1)) });
    return made.get(symbol);
  }

  const wrap = (symbol, timeframe, requested, data) => ({ success: true, symbol, timeframe, requestedTimeframe: requested, description: timeframe === '1d' ? 'Daily' : '30-minute', fallbackMessage: timeframe === requested ? null : 'Hourly data not available, showing daily', count: data.length, data });
  /** The route's answer to one address of the app's own charts. */
  function answerTo(address) {
    const url = new URL(address, 'https://app.test'), symbol = url.searchParams.get('symbol'), timeframe = url.searchParams.get('timeframe'), back = Number(url.searchParams.get('days'));
    asked.push(`${url.pathname}${url.search}`);
    if (!symbols.includes(symbol)) return { status: 404, body: { success: false, error: `No historical data found for ${symbol}` } };
    const { rows, bars } = madeFor(symbol), start = now - back * DAY, since = new Date(start).toISOString();
    return { status: 200, body: timeframe === '1d' ? wrap(symbol, '1d', '1d', rows.filter((r) => r.date >= since.slice(0, 10))) : wrap(symbol, '30m', '30m', bars.filter((b) => b.date >= since)) };
  }
  return { symbols, days, asked, answerTo, rows: (symbol) => madeFor(symbol).rows, bars: (symbol) => madeFor(symbol).bars };
}

/** The daily rows the route sends when it has no half hour bars. */
export const daysInstead = (answer, rows) => ({ ...answer, body: { ...answer.body, timeframe: '1d', requestedTimeframe: '30m', fallbackMessage: 'Hourly data not available, showing daily', data: rows } });
