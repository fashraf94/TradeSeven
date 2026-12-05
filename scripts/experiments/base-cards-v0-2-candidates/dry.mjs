// scripts/experiments/base-cards-v0-2-candidates/dry.mjs
//
// Two v0.2 candidates for the base cards, tested on an earlier stretch — THE DRY RUN'S INVENTED DATA (prompt §7 step 2).
// Deterministic; nothing here is a market fact. The run's own guarded fetchers are called with these in place of the
// network, so the dry run exercises the counters, the locks and the cuts as the real run will.
//   daily      the first measurement's invented series (dryRun.mjs seriesFor, called unchanged) over every weekday from
//              the daily range's start to the end of 2025 (the calendar of record names no 2025 session, so plain
//              weekdays stand in for the lookback) and every 2026 session to a week PAST the data edge (rows the cut
//              must remove); one stock carries a 2-for-1 split inside the stretch
//   5-minute   bars starting 9:50, 9:55 and 10:00 on every 2026 session to a week past the edge, every symbol; one in
//              seven 9:55 bars left out, so the missing-price paths run
//   calendar   per stock, a report every 9 to 13 weeks with the three timings in turn, an AMC report on a non-US
//              listing every day (so every day has rows), and one window that fails (the "calendar unknown" path)

import { seriesFor } from '../base-cards-first-measurement/dryRun.mjs';
import { windowBarStart } from '../base-cards-first-measurement/prices.mjs';
import { sessionsFromTo } from './stretch.mjs';

const hash = (text) => { let x = 2166136261; for (const ch of text) { x ^= ch.charCodeAt(0); x = Math.imul(x, 16777619) >>> 0; } return x; };
const r2 = (v) => Math.round(v * 100) / 100;
const addDays = (d, n) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/** Plain weekdays from `from` through `to` (the lookback before the calendar of record begins). */
function weekdays(from, to) {
  const out = [];
  for (let d = from; d <= to; d = addDays(d, 1)) { const w = new Date(`${d}T12:00:00Z`).getUTCDay(); if (w !== 0 && w !== 6) out.push(d); }
  return out;
}

/** A closed-market instant for the dry run's fetch guards (a Saturday). */
export const DRY_NOW = Date.parse('2026-12-05T18:00:00Z');

export function inventedWorld({ nights, edge, from, list, funds, spy = 'SPY' }) {
  const past = addDays(edge, 7);
  const sessions = [...weekdays(from, '2025-12-31'), ...sessionsFromTo('2026-01-02', past)];
  const symbols = [spy, ...funds, ...list];
  const splitSymbol = list[7];
  const splitDay = sessions[sessions.indexOf(nights[Math.floor(nights.length / 2)]) + 1];
  const payloads = Object.fromEntries(symbols.map((s) => [s, seriesFor(s, sessions, { split: s === splitSymbol ? splitDay : null })]));
  const candles = {};
  const intradayDays = sessionsFromTo(nights[1], past);
  for (const s of symbols) {
    const byDate = Object.fromEntries(payloads[s].map((r) => [r.date, r]));
    const bars = [];
    for (const day of intradayDays) {
      const start = windowBarStart(day, 'open30');
      const r = byDate[day];
      if (!r || start === null) continue;
      for (const k of [-5, 0, 5]) {
        if (k === 0 && hash(`${s}${day}`) % 7 === 0) continue;
        const close = r2(r.open * (1 + (((hash(`c${s}${day}${k}`) % 80) - 40) / 10000)));
        bars.push({ datetime: new Date(start + k * 60_000).toISOString().replace('T', ' ').slice(0, 19), open: close, high: close, low: close, close, volume: 1000 });
      }
    }
    candles[s] = bars;
  }
  return { payloads, candles, splitSymbol };
}

/** The invented calendar's rows over [from, to] for the list (EODHD's 9-key shape; report_date is the report's day). */
export function inventedCalendarRows(list, from, to) {
  const rows = [];
  for (let d = from; d <= to; d = addDays(d, 1)) rows.push({ code: 'FILL.F', report_date: d, date: d, before_after_market: 'AfterMarket', currency: 'EUR', actual: null, estimate: null, difference: null, percent: null });
  const timings = ['BeforeMarket', 'AfterMarket', null];
  for (const s of list) {
    const h = hash(s);
    let d = addDays('2025-12-01', h % 60);
    let i = h % 3;
    while (d <= to) {
      if (d >= from) rows.push({ code: `${s.replace(/\./g, '-')}.US`, report_date: d, date: d, before_after_market: timings[i % 3], currency: 'USD', actual: 1, estimate: 1, difference: 0, percent: 0 });
      d = addDays(d, 63 + (h % 29));
      i += 1;
    }
  }
  return rows;
}

/**
 * The dry run's stand-ins for the three request functions. The daily stand-in answers a week past `to`, so the cut at
 * the edge has rows to remove. `failFrom`: the first day of the one calendar window that fails.
 */
export function dryRequests(world, list, { failFrom = null } = {}) {
  return {
    daily: async (symbol, { from, to }) => (world.payloads[symbol] || []).filter((r) => r.date >= from && r.date <= addDays(to, 7)),
    intraday: async (symbol) => world.candles[symbol] || [],
    calendar: async (url) => {
      const q = Object.fromEntries(new URL(url).searchParams);
      if (q.from === failFrom) return { ok: false, status: 500, json: async () => ({}) };
      return { ok: true, status: 200, json: async () => ({ type: 'Earnings', earnings: inventedCalendarRows(list, q.from, q.to) }) };
    },
  };
}
