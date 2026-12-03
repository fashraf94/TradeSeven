// src/components/Research/ChartRead/setupLevels.js
//
// The Chart view's read — THE SETUP'S LEVELS (build prompt of 3 Dec 2026, §5 and LV-2, LV-3, LV-6, LV-7). The
// archetype chat's rule `pullback-resume-levels/v0.1`, in code, the same for every archetype:
//
//   Close  = facts.C                    the record's close
//   L3     = the lowest of pullbackLows  the three lows the touch read (mark 4)
//   ATR14  = facts.ATR
//   H20    = facts.swingHigh             the 20-session high (mark 5)
//   Stop   = L3 − 0.25 × ATR14           Target = H20
//   Risk   = Close − Stop                Reward = Target − Close           Ratio = Reward ÷ Risk
//
//   H20 ≤ Close                                       → no target and no ratio (LV-6)
//   an input missing, not a number or not positive,
//   Stop ≥ Close, or Stop ≤ 0                         → no levels at all (LV-7)
//
// Every comparison is made on the record's own numbers at full precision; only the card rounds, for display (the card's
// lines from today's price compare printed values, levelsCard.js, BUILD_RULES §9). The levels are the shape of the bet as
// of the record's close — not a recommendation.
//
// PURE and Node-clean: no React, no UI module, no clock, no I/O (BUILD_RULES §4) — so a later server reader can import
// it the way api/_utils/setupRead/projection.js imports Sheet/setupReadContract.js.

/** The rule's name and version, printed in the card's footer. */
export const LEVELS_RULE = 'pullback-resume-levels/v0.1';
/** Stop = L3 − STOP_ATR_FRACTION × ATR14. */
export const STOP_ATR_FRACTION = 0.25;

const positive = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;

/** LV-2: the card exists only where the record's verdict is valid and Pullback and Resume is among its patterns. */
export function levelsApply(read) {
  return !!read && read.verdict === 'valid' && Array.isArray(read.patternsSatisfied) && read.patternsSatisfied.includes('pullback_resume');
}

/** L3: the lowest of the three lows the touch read — or null when any of them is not a positive number. */
export function lowestPullbackLow(read) {
  const lows = Array.isArray(read?.pullbackLows) ? read.pullbackLows : null;
  if (!lows || lows.length === 0) return null;
  let min = null;
  for (const p of lows) {
    const low = p && typeof p === 'object' ? p.low : undefined;
    if (!positive(low)) return null;
    if (min === null || low < min) min = low;
  }
  return min;
}

/**
 * §5 on one record. Null where the rule makes no levels (LV-7); `target`, `reward` and `ratio` null where the 20-session
 * high is already at or under the close (LV-6). Numbers unrounded.
 * @returns {{ rule: string, close: number, low: number, atr: number, high: number, stop: number, risk: number,
 *   target: number|null, reward: number|null, ratio: number|null } | null}
 */
export function setupLevelsOf(read) {
  if (!read || typeof read !== 'object') return null;
  const f = read.facts && typeof read.facts === 'object' ? read.facts : {};
  const close = f.C;
  const atr = f.ATR;
  const high = f.swingHigh;
  const low = lowestPullbackLow(read);
  if (!positive(close) || !positive(atr) || !positive(high) || low === null) return null;
  const stop = low - STOP_ATR_FRACTION * atr;
  if (!(stop > 0) || stop >= close) return null;
  const risk = close - stop;
  if (high <= close) return { rule: LEVELS_RULE, close, low, atr, high, stop, risk, target: null, reward: null, ratio: null };
  const reward = high - close;
  return { rule: LEVELS_RULE, close, low, atr, high, stop, risk, target: high, reward, ratio: reward / risk };
}
