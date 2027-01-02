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

const DAY = 86_400_000, HALF_HOUR = 30 * 60_000, PARTS = 6;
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
 * @param {Object<string, (bar: { date: string, slot: number, part: number }) => boolean>} [o.lacks]   which bars of a stock the feed does not have: the six `part`s of a day's thirteen half hours, both from 0
 * @param {boolean} [o.todaysShares]     bars from before a split are counted in the shares of after it
 */
export function madeUpFeed({ now, seed = 1, drift = {}, opens = {}, split = {}, dividend = {}, lacks = {}, todaysShares = false }) {
  const symbols = [...COMPANIES, ...FUND_NAMES].map((c) => c.symbol), days = tradingDays(now, 400).filter((d) => d.closeMs + 3 * 3_600_000 < now), from = now - 20 * DAY, asked = [];

  /** A half hour as its six bars: each opens where the one before it closed, one of them touches the half hour's high, and one its low. */
  function inParts({ at, open, high, low, close, volume }, random) {
    const walk = [open, ...Array.from({ length: PARTS - 1 }, () => round(low + random() * (high - low))), close], top = Math.floor(random() * PARTS), bottom = Math.floor(random() * PARTS), share = Math.floor(volume / (PARTS + 1));
    return walk.slice(1).map((to, k) => ({ at: at + k * (HALF_HOUR / PARTS), open: walk[k], high: k === top ? high : Math.max(walk[k], to), low: k === bottom ? low : Math.min(walk[k], to), close: to, volume: k ? share : volume - share * (PARTS - 1) }));
  }
  /** A bar the way the route sends it. */
  const row = ({ at, open, high, low, close, volume }) => ({ date: new Date(at).toISOString(), open, high, low, close, adjusted_close: close, volume });

  const made = new Map();
  /** Everything about one stock: its days as they were traded, and the last twenty of them in bars, and in the half hours those make. */
  function madeFor(symbol) {
    if (made.has(symbol)) return made.get(symbol);
    const random = dice(seedOf(`${symbol}${seed}`)), inside = dice(seedOf(`${symbol}${seed} inside`)), isFund = FUND_NAMES.some((f) => f.symbol === symbol), usual = isFund ? 0.7 + random() * 0.5 : 0.9 + random() * 2.6, way = DRIFTS[drift[symbol] ?? ['up', 'flat', 'falling', 'turning'][Math.floor(random() * 4)]];
    const rows = [], bars = [], halfHours = [], cut = split[symbol], paid = dividend[symbol];
    let last = 40 + random() * 400;
    days.forEach(({ date, openMs, closeMs }, k) => {
      const ago = days.length - 1 - k, drifts = ago < SINCE ? way(ago) * usual : 0, raw = cut && date < cut.date ? cut.by : 1, kept = (cut && date < cut.date ? 1 / cut.by : 1) * (paid && date < paid.date ? 1 - paid.pays : 1);
      const open = last * (1 + (opens[symbol]?.[date] ?? swing(random) * usual * 0.45) / 100), slots = Math.round((closeMs - openMs) / HALF_HOUR);
      let price = open, high = open, low = open;
      for (let slot = 0; slot < slots; slot += 1) {
        const was = price, size = (usual * 0.8) / Math.sqrt(slots);
        price *= 1 + (swing(random) * size + drifts / slots) / 100;
        const top = Math.max(was, price) * (1 + (random() * size * 0.5) / 100), bottom = Math.min(was, price) * (1 - (random() * size * 0.5) / 100), volume = Math.round(1e5 + random() * 9e5);
        high = Math.max(high, top); low = Math.min(low, bottom);
        const at = openMs + slot * HALF_HOUR, shares = todaysShares ? 1 : raw;
        if (at < from) continue;
        const halfHour = { at, open: round(was * shares), high: round(Math.max(was * shares, top * shares)), low: round(Math.min(was * shares, bottom * shares)), close: round(price * shares), volume: Math.round(volume / shares) };
        halfHours.push(halfHour);
        bars.push(...inParts(halfHour, inside).filter((_, part) => !lacks[symbol]?.({ date, slot, part })).map(row));
      }
      // before the bell and after the close a few shares change hands, sometimes far away from the day's prices
      for (const at of [openMs - 2 * HALF_HOUR, openMs - HALF_HOUR, closeMs, closeMs + HALF_HOUR]) if (at >= from) { const p = price * (1 + swing(random) * 0.03) * (todaysShares ? 1 : raw); bars.push(row({ at, open: round(p), high: round(p * 1.01), low: round(p * 0.99), close: round(p), volume: 900 })); }
      const close = price * (1 + (random() - 0.5) * 0.0008);
      rows.push({ date, open: round(open * raw), high: round(Math.max(high, close) * raw), low: round(Math.min(low, close) * raw), close: round(close * raw), adjusted_close: round(close * raw * kept), volume: Math.round((2e6 + random() * 8e6) / raw) });
      last = close;
    });
    made.set(symbol, { rows: rows.reverse(), bars: bars.sort((a, b) => (a.date < b.date ? 1 : -1)), halfHours });
    return made.get(symbol);
  }

  const wrap = (symbol, timeframe, requested, data) => ({ success: true, symbol, timeframe, requestedTimeframe: requested, description: timeframe === '1d' ? '6-month daily' : '5-day 5-minute', fallbackMessage: timeframe === requested ? null : 'Hourly data not available, showing daily', count: data.length, data });
  /** The route's answer to one address: days, or bars of five minutes. Of any other bars this feed has none, and then the route sends days. */
  function answerTo(address) {
    const url = new URL(address, 'https://app.test'), symbol = url.searchParams.get('symbol'), timeframe = url.searchParams.get('timeframe'), back = Number(url.searchParams.get('days'));
    asked.push(`${url.pathname}${url.search}`);
    if (!symbols.includes(symbol)) return { status: 404, body: { success: false, error: `No historical data found for ${symbol}` } };
    const { rows, bars } = madeFor(symbol), start = now - back * DAY, since = new Date(start).toISOString();
    return { status: 200, body: timeframe === '5m' ? wrap(symbol, '5m', '5m', bars.filter((b) => b.date >= since)) : wrap(symbol, '1d', timeframe, rows.filter((r) => r.date >= since.slice(0, 10))) };
  }
  return { symbols, days, asked, answerTo, rows: (symbol) => madeFor(symbol).rows, bars: (symbol) => madeFor(symbol).bars, halfHours: (symbol) => madeFor(symbol).halfHours };
}

/** The days the route sends when it has no bars of a stock. */
export const daysInstead = (answer, rows) => ({ ...answer, body: { ...answer.body, timeframe: '1d', requestedTimeframe: '5m', fallbackMessage: 'Hourly data not available, showing daily', data: rows } });
