// scripts/experiments/agent-evals/e1-desk-audit/__fixtures__/synthetic.mjs
//
// E1's test world: invented daily bars for a handful of universe stocks, SPY and their sector funds, on the calendar of
// record's 2026 sessions, and a stage-1 record built from them by stage 1's own code (stage1.mjs buildNight). No file,
// no network. One stock is shaped as a valid pullback-and-resume on the night; one carries an adjusted close that differs
// from its raw close (a dividend after the night); one has no bar on the night.

import { createHash } from 'node:crypto';
import { getSessionForDate } from '../../../../../api/_utils/marketSchedule.js';
import { TICKER_TO_SECTOR } from '../../../../../api/_utils/rankingConfig.js';
import { classificationOf } from '../../../../../api/_utils/practiceField/symbols.js';
import { buildNight } from '../../../base-cards-first-measurement/stage1.mjs';

export const NIGHT = '2026-07-15';
export const STOCKS = Object.freeze(['AAPL', 'MSFT', 'JPM', 'XOM', 'JNJ', 'NVDA']);
export const FUNDS = Object.freeze(['XLK', 'XLF', 'XLE', 'XLV']);
/** NVDA has no bar on the night. */
export const NO_BAR_ON_NIGHT = 'NVDA';
/** MSFT's adjusted close is 2% under its raw close up to the night (a dividend paid after it). */
export const ADJUSTED_DIFFERS = 'MSFT';

const nextDate = (d) => new Date(Date.parse(`${d}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

/** The calendar of record's sessions from `from` to `to`, oldest first. */
export function sessionsBetween(from, to) {
  const out = [];
  for (let d = from; d <= to; d = nextDate(d)) if (getSessionForDate(d)?.isTradingDay) out.push(d);
  return out;
}

const rngOf = (text) => {
  let k = 0;
  return () => { k += 1; return createHash('sha256').update(`${text}#${k}`).digest().readUInt32BE(0) / 4294967296; };
};

/**
 * One symbol's daily rows, newest first (as EODHD answers `order: 'd'`). `shape` 'pullback' rises steadily with wide
 * ranges, then its last three bars before the night dip to touch the 20-day average and close back above it.
 */
export function payloadOf(symbol, { from = '2026-01-02', to = '2026-08-31', night = NIGHT, drift = 0.001, shape = 'walk' } = {}) {
  const dates = sessionsBetween(from, to);
  const rnd = rngOf(symbol);
  const rows = [];
  let close = 100 + Math.floor(rnd() * 100);
  for (const date of dates) {
    const prev = close;
    const step = shape === 'pullback' ? 0.004 : drift + 0.02 * (rnd() - 0.5);
    close = Number((prev * (1 + step)).toFixed(2));
    const open = Number((prev * (1 + 0.004 * (rnd() - 0.5))).toFixed(2));
    let high = Number((Math.max(open, close) * (shape === 'pullback' ? 1.02 : 1.006)).toFixed(2));
    let low = Number((Math.min(open, close) * (shape === 'pullback' ? 0.98 : 0.994)).toFixed(2));
    const nightIdx = dates.indexOf(night);
    const i = dates.indexOf(date);
    if (shape === 'pullback' && i <= nightIdx && i >= nightIdx - 2) low = Number((close * 0.93).toFixed(2));
    if (high < close) high = close;
    const adjusted = symbol === ADJUSTED_DIFFERS && date <= night ? Number((close * 0.98).toFixed(4)) : close;
    const volume = Math.round(1_000_000 * (1 + rnd()));
    if (symbol === NO_BAR_ON_NIGHT && date === night) continue;
    rows.push({ date, open, high, low, close, adjusted_close: adjusted, volume });
  }
  return rows.reverse();
}

/** Every payload of the test world. */
export function worldPayloads() {
  const out = {};
  for (const s of [...STOCKS, ...FUNDS, 'SPY']) out[s] = payloadOf(s, { shape: s === 'JPM' ? 'pullback' : 'walk' });
  return out;
}

/** Stage 1's record for the night, built by stage 1's own code from the world's payloads. */
export function stage1Of(payloads, night = NIGHT) {
  return buildNight({ night, list: [...STOCKS].sort(), listSource: 'today', payloads, storedRecords: {}, fundOf: (s) => TICKER_TO_SECTOR[s] ?? null, sectorOf: classificationOf, books: [], spy: 'SPY' });
}
