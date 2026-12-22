// api/_utils/setupScan/__fixtures__/scanBars.js
//
// Beta task 5.2, session 1 — kept bars for the setup scan's rows, built from arithmetic a reader can check by hand, in
// decimals that are not dyadic so a floating-point slip shows. Real sessions of the calendar; no price here is real.
//
// THE PULLBACK (`pullbackBars`), i = 0 the signal session: close 100.4 − 0.3·i, high and low 1.5 either side, volume
// 1,000,000. Bar 2's low is 97.51 and bar 15's high 108.4. By hand:
//   SMA20 = 100.4 − 0.3·9.5  = 97.55     (bar 2's low touches it)
//   SMA50 = 100.4 − 0.3·24.5 = 93.05     five sessions ago 91.55 (rising)
//   ATR   = (13 × 3 + (101.3 − 97.51)) ÷ 14 = 42.79 ÷ 14 = 3.0564
//   guard = 97.55 + 6.1128 = 103.6628    (100.4 is not extended)
//   stop  = 97.51 − 0.7641 = 96.7459     target 108.4 (the 20-session high)
//   risk 3.6541, reward 8.0, stop 3.64% under the close (inside 3% to 8%)
// THE BREAKOUT (`breakoutBars`): the same slope, no touch, bar 0 closing at 102.0 over the 20-session high 101.6 on twice
// the volume.

import { historyOf } from '../source.js';
import { tradingDates } from '../../setupEvaluator/__fixtures__/syntheticBars.js';
import { sessionAfter } from '../../practiceField/windows.js';

export const PULLBACK = Object.freeze({ close: 100.4, low: 97.51, atr: 3.0564, stop: 96.7459, target: 108.4 });
export const COMPUTED_AT = '2026-12-22T11:35:00.000Z';

const cents = (v) => Number(v.toFixed(2));

/** Kept bars newest first, ending at `session`; `patch(bars)` edits them in place. */
export function keptBars(session, { n = 90, closeAt = (i) => 100.4 - 0.3 * i, range = 1.5, volume = 1_000_000, fetchedAt = '2026-12-19T03:00:00.000Z', patch = null } = {}) {
  const bars = tradingDates(n, session).map((date, i) => {
    const close = cents(closeAt(i));
    return { date, open: close, high: cents(close + range), low: cents(close - range), close, volume, adjustedClose: close, fetchedAt, source: 'eodhd/eod-bulk-last-day/US' };
  });
  if (patch) patch(bars);
  return bars;
}

const touch = (b) => { b[2].low = 97.51; b[15].high = 108.4; };
export const pullbackBars = (session, { patch = null, ...rest } = {}) => keptBars(session, { ...rest, patch: (b) => { touch(b); if (patch) patch(b); } });
export const breakoutBars = (session, { patch = null, ...rest } = {}) => keptBars(session, { ...rest, patch: (b) => { Object.assign(b[0], { open: 101, close: 102, high: 102.4, low: 100.6, volume: 2_000_000 }); if (patch) patch(b); } });

/** Every session from 2 Jan 2026 to the end of the calendar, walked once: the calendar is slow to ask. */
const SESSIONS = [];
for (let d = '2026-01-02'; d !== null; d = sessionAfter(d, 1)) SESSIONS.push(d);

/** The `count` sessions after `session`, in order. */
export const sessionsAfter = (session, count) => SESSIONS.filter((d) => d > session).slice(0, count);

/** Bars for the sessions after `session`: each `[open, close]` or `{ open, close, ... }` in order; null leaves that session with no bar. */
export function barsAfter(session, list) {
  const days = sessionsAfter(session, list.length);
  return list.flatMap((b, i) => {
    if (b === null) return [];
    const { open, close, ...rest } = Array.isArray(b) ? { open: b[0], close: b[1] } : b;
    return [{ date: days[i], open, close, high: cents(Math.max(open, close) + 0.4), low: cents(Math.min(open, close) - 0.4), volume: 1_100_000, adjustedClose: close, fetchedAt: '2026-12-19T03:00:00.000Z', source: 'eodhd/eod-bulk-last-day/US', ...rest }];
  });
}

/** A history (5.1's own shape) from kept bars in any order and stored exact splits `{ date, ratio, split }`. */
export const historyFrom = (symbol, bars, splits = []) => historyOf({ symbol, bars, splits });

const HELD = Object.freeze({ held: true, rejected: [], splits: [] });
const STORED = Object.freeze({ status: 'complete' });
/**
 * The nights' documents: every session from 2 Jan to `to` with its splits file held and naming nothing, so each answer is
 * `none`, and its facts stored; `over` replaces some splits answers (null: a night with none, `unknown`).
 */
export function nightsTo(to, over = {}) {
  return new Map(SESSIONS.filter((d) => d <= to).map((d) => [d, Object.hasOwn(over, d) ? (over[d] === null ? null : { status: 'complete', splits: over[d], facts: STORED }) : { status: 'complete', splits: HELD, facts: STORED }]));
}
/** A night whose splits file held a row for `symbol` that could not be read: a split with no ratio. */
export const indicatedFor = (symbol) => ({ held: true, rejected: [symbol], splits: [] });

/** Facts as 5.1 gives them for a stock and night, small and whole. */
export function factsOf(session, { fund = 'XLK', from = '2026-06-01' } = {}) {
  const window = { from, to: session, sessions: 15, required: 15 };
  return {
    swing: { ok: true, value: 0.0304, window },
    swingRank: { ok: true, value: 61.3, of: 2400, swing: 0.0304, ties: 'highest_position', window, restated: [] },
    liquidityTier: { ok: true, tier: 'deep', dollarVolume: 912_345_678.9, window, restated: [] },
    sectorFund: { ok: true, fund, close: 233.59, priorClose: 232.11, move: 0.0063763, window, restated: [] },
  };
}

/** Every value in a stored shape is JSON: no undefined, no NaN, no Date, no Map. Returns the paths that are not. */
export function notStorable(value, path = '$') {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return [];
  if (typeof value === 'number') return Number.isFinite(value) ? [] : [path];
  if (Array.isArray(value)) return value.flatMap((v, i) => (Array.isArray(v) ? [`${path}[${i}] (nested array)`] : notStorable(v, `${path}[${i}]`)));
  if (typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) return Object.entries(value).flatMap(([k, v]) => notStorable(v, `${path}.${k}`));
  return [path];
}
