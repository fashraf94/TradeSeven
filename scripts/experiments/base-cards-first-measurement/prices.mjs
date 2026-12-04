// scripts/experiments/base-cards-first-measurement/prices.mjs
//
// The two base cards, first measurement — THE NEXT SESSION'S PRICES (prompt §5), read only by stage 2. PURE.
//
//   the first window   the raw close of the completed 5-minute bar ending at 10:00 am Eastern on the next session.
//                      EODHD stamps a bar by its START (filmTape/bars.js:16), so that is the bar starting 9:55, found
//                      by its exact start instant: the calendar of record's open (marketSchedule getSessionForDate
//                      openMs, 9:30 Eastern) plus 25 minutes. If that exact bar is missing, the price is missing: no
//                      neighbouring bar stands in. Called a RECONSTRUCTED price everywhere.
//   the official open  the next session's daily row's raw `open` (mapDailyRows keeps EODHD's `open` unadjusted).
//   price basis        a split between the night and the next session, by the store's own split heuristic: the
//                      store's chain replayed at the next session (setup-frequency/storeReplay.mjs replayOne) refuses
//                      with basis_discontinuity dated the next session itself (the adapter checks the newest pair
//                      first, dailyBarsAdapter.js:236–253).

import { getSessionForDate } from '../../../api/_utils/marketSchedule.js';
import { resolveSessionSlots } from '../../../api/_utils/mandateSessionSlots.js';
import { barStartMs } from '../../../api/_utils/filmTape/bars.js';
import { mapDailyRows } from '../../../api/_utils/marketDataCache.js';
import { replayOne } from '../setup-frequency/storeReplay.mjs';

const BAR_MS = 5 * 60_000;

/**
 * The start instant of the 5-minute bar that ENDS at a book window on `session` (the engine's own slot geometry,
 * api/_utils/mandateSessionSlots.js resolveSessionSlots: open30 = open + 30 min = 10:00 Eastern; midday; preClose),
 * or null off the calendar. The first window is open30: the bar starting 9:55.
 */
export function windowBarStart(session, slot = 'open30') {
  const day = getSessionForDate(session);
  const geo = resolveSessionSlots(session);
  const s = geo?.trading ? geo.slots.find((x) => x.name === slot) : null;
  return day?.isTradingDay && s ? day.openMs + (s.atMin - geo.openMin) * 60_000 - BAR_MS : null;
}

/** The reconstructed price at a window: the exact bar's close, or null (`candles` oldest first, as fetched). */
export function windowPrice(candles, session, slot = 'open30') {
  const start = windowBarStart(session, slot);
  if (start === null || !Array.isArray(candles)) return null;
  const bar = candles.find((c) => barStartMs(c.datetime) === start);
  return bar && Number.isFinite(bar.close) && bar.close > 0 ? bar.close : null;
}

/** The reconstructed first-window price (open30). */
export const firstWindowPrice = (candles, session) => windowPrice(candles, session, 'open30');

/** The next session's official open from the daily payload (raw, as mapDailyRows maps it), or null. */
export function officialOpen(payload, session) {
  const row = mapDailyRows((payload || []).filter((r) => r.date === session)).rows[0];
  return row && Number.isFinite(row.open) && row.open > 0 ? row.open : null;
}

/**
 * Whether the price basis stepped between the night and the next session, by the store's split heuristic:
 *   true    the replay at the next session refuses with basis_discontinuity dated the next session itself
 *   false   the heuristic ran over the newest pair and did not trip there (it ran clean, or tripped on an older pair:
 *           the adapter checks the newest pair first, dailyBarsAdapter.js:236–253)
 *   null    the heuristic could not be run: no series, a refusal before it (a missing bar or fact in the window), or
 *           split metadata absent (splitCheck not_available). Unknown is never read as "no split" (review finding 5).
 */
export function priceBasisChanged({ payload, symbol, next }) {
  if (!Array.isArray(payload) || payload.length === 0) return null;
  const { evidence, entry } = replayOne({ series: payload, symbol, session: next, fetchedAt: 'stage2' });
  if (entry?.refusal?.reason === 'basis_discontinuity') return entry.refusal.detail?.date === next;
  return evidence?.checks?.splitCheck === 'heuristic_ok' ? false : null;
}
