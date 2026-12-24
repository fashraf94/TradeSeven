// scripts/experiments/setup-lab/__fixtures__/market.mjs
//
// A MADE-UP MARKET for the lab's tests, in the shape the lab reads: real symbols of the list and real sessions of 2026,
// invented prices in cents (a drift, a swing and a volume for each symbol, from a counter hashed with fmix32, so the same
// call gives the same bars). Histories and nights are built directly, as task 5.1's readers hand them over; no file and
// no store. Events are planted by name: a stored split, a split with no ratio, a night with no split answer, a missing bar.

import { historyOf, kindOf, rankSwings, rowOf, scheduleOf, sectorFundOf, symbolFactsOf } from '../source.mjs';
import { LAST_NIGHT } from '../constants.mjs';
import { inputOf } from '../input.mjs';

const fmix32 = (h) => {
  let x = h >>> 0;
  x ^= x >>> 16; x = Math.imul(x, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16;
  return x >>> 0;
};
/** A number from 0 to 1 for a symbol, a day and a use. */
const u = (k, day, use) => fmix32(Math.imul(k + 1, 0x9e3779b1) ^ Math.imul(day + 1, 0x85ebca77) ^ Math.imul(use + 1, 0xc2b2ae3d)) / 4294967296;
const cents = (v) => Math.max(0.01, Math.round(v * 100) / 100);
const FETCHED_AT = '2026-12-21T06:50:00.000Z';

/** The sessions of 2026 from the first night kept through the lab's last night, by the scan's own schedule. */
export const SESSIONS = (() => {
  const out = [];
  for (let d = '2026-01-02'; d <= LAST_NIGHT; d = scheduleOf(d).entrySession) out.push(d);
  return Object.freeze(out);
})();

/** The eleven sector funds and SPY. */
export const SECTOR_FUNDS = Object.freeze(['XLB', 'XLC', 'XLE', 'XLF', 'XLI', 'XLK', 'XLP', 'XLRE', 'XLU', 'XLV', 'XLY']);
export const SPY = 'SPY';
/** Stocks of the list across several sectors. HON and CMCSA each have a date on the "not trusted" list. */
export const STOCKS = Object.freeze(['AAPL', 'MSFT', 'NVDA', 'JPM', 'XOM', 'HON', 'CMCSA', 'UNH', 'HD', 'PG', 'NEE', 'LIN', 'PLD', 'AMD', 'BAC', 'CVX']);

/**
 * One symbol's bars, oldest first. `k`: its number, from which its drift, swing and volume follow. `mood` bends the drift
 * over the year (up, then down, then up) so trends, pullbacks and washouts all occur.
 */
export function barsOf(k, dates = SESSIONS) {
  const swing = 0.008 + 0.03 * u(k, 0, 9);
  const drift = 0.003 * u(k, 0, 8) - 0.0004;
  const phase = Math.floor(40 + 60 * u(k, 0, 10));
  let close = 15 + 200 * u(k, 0, 7);
  const base = 2e5 + 4e6 * u(k, 0, 6) ** 3;
  return dates.map((date, i) => {
    const mood = Math.floor(i / phase) % 3 === 1 ? -1.4 : 1;
    const open = close * (1 + swing * 0.5 * (u(k, i, 1) - 0.5));
    close = open * (1 + drift * mood + swing * 1.6 * (u(k, i, 2) - 0.5));
    const high = Math.max(open, close) * (1 + swing * 0.5 * u(k, i, 3));
    const low = Math.min(open, close) * (1 - swing * 0.5 * u(k, i, 4));
    const burst = u(k, i, 11) > 0.93 ? 2.2 : 1;
    return { date, open: cents(open), high: cents(high), low: cents(low), close: cents(close), volume: Math.round(base * burst * (0.5 + 1.2 * u(k, i, 5))), adjustedClose: cents(close), fetchedAt: FETCHED_AT, source: 'made-up' };
  });
}

/** A night whose splits file is held and names no split: every stock's answer that night is "none". */
const quietNight = () => ({ splits: { held: true, splits: [], rejected: [] } });

/**
 * A market: histories and nights, and the lab's input over them.
 * @param {object} [o]
 * @param {string[]} [o.stocks] stocks of the list
 * @param {string[]} [o.sessions] the nights held
 * @param {(bars: Map<string, object[]>) => void} [o.bars] edits the bars by symbol, in place, before the histories are made
 * @param {Record<string, Array<{ date: string, ratio: number }>>} [o.splits] stored splits by symbol
 * @param {(nights: Map<string, object|null>) => void} [o.nights] edits the nights in place
 */
export function marketOf({ stocks = STOCKS, sessions = SESSIONS, bars: editBars = null, splits = {}, nights: editNights = null } = {}) {
  const symbols = [...stocks, ...SECTOR_FUNDS, SPY];
  const strange = symbols.filter((s) => kindOf(s) === null);
  if (strange.length > 0) throw new Error(`fixture: ${strange.join(', ')} not on the list`);
  const all = [...STOCKS, ...SECTOR_FUNDS, SPY];
  const bars = new Map(symbols.map((s) => [s, barsOf(all.includes(s) ? all.indexOf(s) : all.length + symbols.indexOf(s), sessions)]));
  if (editBars) editBars(bars);
  const nights = new Map(sessions.map((d) => [d, quietNight()]));
  if (editNights) editNights(nights);
  const histories = new Map(symbols.map((s) => [s, historyOf({ symbol: s, bars: bars.get(s), splits: splits[s] ?? [] })]));
  return { sessions: [...sessions], stocks: [...stocks], histories, nights, bars, input: inputOf({ sessions, histories, nights, source: { file: 'made-up', bytes: 0, sha256: 'made-up-market', lastNight: LAST_NIGHT } }) };
}

/** A night's file that states a split for a symbol which the symbol's own document does not keep: a split with no ratio. */
export const statedSplit = (symbol, date) => ({ splits: { held: true, splits: [{ symbol, date }], rejected: [] } });

/**
 * The scan's own rows for a market, night by night: task 5.1's facts for the whole list (symbolFactsOf, then rankSwings, as
 * its nightly run composes them), then the scan's rowOf. Nothing of the lab's is used to make them.
 * @param {ReturnType<typeof marketOf>} m
 * @param {{ sessions?: string[] }} [o] the nights to make rows for (every night by default)
 */
export function scanRowsOf(m, { sessions = m.sessions } = {}) {
  const rows = [];
  for (const session of sessions) {
    const funds = [...SECTOR_FUNDS, SPY].map((f) => symbolFactsOf({ symbol: f, session, history: m.histories.get(f), nights: m.nights }));
    const stocks = m.stocks.map((s) => symbolFactsOf({ symbol: s, session, history: m.histories.get(s), nights: m.nights, fundHistory: m.histories.get(sectorFundOf(s)) ?? null }));
    rankSwings([...funds, ...stocks]);
    m.stocks.forEach((symbol, k) => rows.push(rowOf({
      session, symbol, history: m.histories.get(symbol), fundHistory: m.histories.get(sectorFundOf(symbol)) ?? null, nights: m.nights,
      facts: stocks[k].facts, factsSource: 'computed', computedAt: '2026-12-23T00:00:00.000Z', reconstruction: true,
    })));
  }
  return rows;
}

export { sectorFundOf };
