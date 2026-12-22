// api/_utils/practiceField/plannedLoss.js
//
// Beta task 5.4: THE PLANNED LOSS OF ONE SHARE, with room below the stop. PURE: no clock, no file, no network, no
// rounding, no import. Nothing the app runs imports it yet; task 6.2 decides whether and how (plannedLoss.test.js
// holds that). It sizes nothing and judges no distance: the founder has not chosen the sizing rule or the band.
//
// ASTRA'S WRITTEN RULE (21 Dec 2026), as given:
//   planned loss a share = (entry less stop) + ATR14 + entry × g + cost
//   g = the worst fall from a close to the NEXT session's first window over the last 60 completed sessions, or the
//       stand-in: the worst fall from a close to the next session's LOW over the same 60. Never below zero.
//   ATR14 and g overlap on purpose, as a guard against execution risk (Astra, 21 Dec, answer 2). The room it gives is a
//   provisional stress allowance until an independent check; it is not a measured fact.
// THE STOP is a plan on closing prices: a close strictly below it, then a sale at the next session's first window (the
// close of the 5-minute bar ending 9:00 am Central). So a stopped trade can lose more than (entry less stop).
//
// MISSING IS SAID, NEVER GUESSED: every answer is `{ ok: true, ... }` or `{ ok: false, reason, ... }`. No input is
// filled in, no window is shortened, and a missing price is never read as "no fall".

/** The rule's name and version. Every answer carries it, so a stored plan can say which rule made it. */
export const PLANNED_LOSS_VERSION = 'planned-loss/v0.1-provisional';

/** The completed sessions g looks back over: 60 falls, so 61 bars. */
export const FALL_SESSIONS = 60;

/** What the next session's price is, by basis: the field of the bar it is read from. */
export const FALL_BASES = Object.freeze({ first_window: 'firstWindow', close_to_low: 'low' });

const isPrice = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;
const isShare = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v < 1;
const missing = (reason, detail = {}) => ({ ok: false, version: PLANNED_LOSS_VERSION, reason, ...detail });

/**
 * g: the worst fall from a session's close to the next session's price, over the last 60 completed sessions.
 *
 * @param {object} a
 * @param {'first_window'|'close_to_low'} a.basis
 * @param {Array<{ date: string, close: number, low?: number, firstWindow?: number|null }>} a.bars  NEWEST FIRST: the
 *   last completed session before the entry, then the 60 before it, on ONE price basis (raw prices, splits restated by
 *   the caller: api/_utils/dailyBars/facts.js windowOf gives this window). Only the first 61 are read.
 * @returns {{ ok: true, version, basis, value: number, date: string|null, sessions: number }}  `value` is a share of the
 *   earlier close, zero when no session fell; `date` is the session it fell on (the newest on a tie), or null.
 */
export function worstFallOf({ basis, bars } = {}) {
  const field = Object.hasOwn(FALL_BASES, basis) ? FALL_BASES[basis] : null;
  if (field === null) return missing('unknown_basis', { basis: basis ?? null });
  const list = Array.isArray(bars) ? bars : [];
  if (list.length < FALL_SESSIONS + 1) return missing('too_few_sessions', { basis, required: FALL_SESSIONS + 1, available: list.length });
  const window = list.slice(0, FALL_SESSIONS + 1);
  for (let i = 0; i + 1 < window.length; i += 1) {
    if (!(typeof window[i]?.date === 'string' && window[i].date > window[i + 1]?.date)) return missing('bars_out_of_order', { basis });
  }
  // The newest bar's close starts no fall in the window; the oldest bar gives a close only.
  const closeless = window.slice(1).filter((b) => !isPrice(b.close)).map((b) => b.date);
  if (closeless.length > 0) return missing('close_missing', { basis, dates: closeless });
  const priceless = window.slice(0, FALL_SESSIONS).filter((b) => !isPrice(b[field])).map((b) => b.date);
  if (priceless.length > 0) return missing('price_missing', { basis, dates: priceless });
  let value = 0;
  let date = null;
  for (let i = 0; i < FALL_SESSIONS; i += 1) {
    const fall = 1 - window[i][field] / window[i + 1].close;
    if (fall > value) { value = fall; date = window[i].date; }
  }
  return { ok: true, version: PLANNED_LOSS_VERSION, basis, value, date, sessions: FALL_SESSIONS };
}

/**
 * The planned loss of one share, in dollars, with its four parts.
 *
 * @param {object} a
 * @param {number} a.entry         the price a share is bought at
 * @param {number} a.stop          the stop line, below the entry
 * @param {number} a.atr14         the signal day's 14-session average true range, in dollars, on the entry's price basis
 * @param {object} a.fall          g, as worstFallOf answers it (a missing one is passed on with its own reason)
 * @param {number} a.costFraction  the modelled cost of the sale as a share of the price (fills.js: slippage + spread,
 *   over 10,000), charged on the entry price. A known zero is a number; an unknown cost is missing.
 */
export function plannedLossOf({ entry, stop, atr14, fall, costFraction } = {}) {
  if (!isPrice(entry)) return missing('entry_missing');
  if (!isPrice(stop)) return missing('stop_missing');
  if (!(stop < entry)) return missing('stop_not_below_entry');
  if (!isPrice(atr14)) return missing('atr14_missing');
  if (fall?.ok !== true) return missing('fall_missing', { because: fall?.reason ?? null });
  // Only the rule's own two bases: another number (the stored worst open, say) is never answered under this version.
  if (!isShare(fall.value) || typeof fall.basis !== 'string' || !Object.hasOwn(FALL_BASES, fall.basis)) return missing('fall_unusable');
  if (!isShare(costFraction)) return missing('cost_missing');
  const parts = { toStop: entry - stop, atr14, overnight: entry * fall.value, cost: entry * costFraction };
  return { ok: true, version: PLANNED_LOSS_VERSION, basis: fall.basis, perShare: parts.toStop + parts.atr14 + parts.overnight + parts.cost, parts };
}
