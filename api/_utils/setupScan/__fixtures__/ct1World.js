// api/_utils/setupScan/__fixtures__/ct1World.js
//
// Beta task 5.2, session 5 — bars for the Contrarian's pattern (`ct1`), and a small kept world of them for the job's rows.
// Built from arithmetic a reader can check by hand, in decimals that are not dyadic. Real sessions of the calendar and real
// symbols of the list; no price here is real.
//
// THE DIP AND THE CLOSE BACK, IN A FALL (`dipBars`), i = 0 the signal session: close 50 + 0.4·i for every session before it,
// high and low 0.6 either side, volume 1,000,000. The session itself: low 48.3, high 50.9, close 50.1, volume 1,300,000.
//   floor     = bar 1's low, 50.4 − 0.6 = 49.8 (the lows rise with i)      48.3 is under it by 1.5; 50.1 is above it by 0.3
//   volume    = 1,300,000 against 1.2 × 1,000,000 = 1,200,000
//   ATR       = (13 × 1.2 + (50.9 − 48.3)) ÷ 14 = 18.2 ÷ 14 = 1.3
//   stop      = 48.3 − 1.3 ÷ 4 = 47.975       risk 2.125, 4.24% under the close (inside 3% to 8%)
//   SMA20     = (50.1 + 19 × 50 + 0.4 × 190) ÷ 20 = 1,076.1 ÷ 20 = 53.805       target 53.805, reward 3.705
//   trend     = downtrend: 50.1 < 53.805 < SMA50 59.802, which stood at 61.8 five sessions ago
//
// THE SAME, IN A RISE (`riseBars`): close 50 − 0.1·i before the session. The session: low 47.3, high 49.9, close 49.5.
//   floor     = bar 20's low, 48 − 0.6 = 47.4, the oldest of the twenty      47.3 is under it by 0.1; 49.5 is above it by 2.1
//   ATR       = (13 × 1.2 + (49.9 − 47.3)) ÷ 14 = 1.3       stop 47.3 − 0.325 = 46.975, risk 2.525
//   SMA20     = (49.5 + 19 × 50 − 0.1 × 190) ÷ 20 = 980.5 ÷ 20 = 49.025: under the close, so no target
//   trend     = uptrend: 49.5 > 49.025 > SMA50 47.54, which stood at 47.05 five sessions ago
//
// THE WORLD (session S and the thirteen after it):
//   CSCO  found on S with a target; stopped on its third session, sold on the fourth
//   AMD   found on S with a target; followed to its time limit
//   IBM   found on S in a rise, with no target, so its case is never followed
//   ORCL  no new low (no_undercut)             MSFT  closed under the floor (no_reclaim)
//   BAC   on quiet volume (quiet_volume)       GS    its volume of S is 0: could not be judged
//   WFC   no bar on 2 Dec                      NVDA  a small stored split in its window

import { sectorFundOf } from '../source.js';
import { barsAfter, keptBars } from './scanBars.js';
import { S } from './scanWorld.js';

export const DIP = Object.freeze({ close: 50.1, low: 48.3, high: 50.9, floor: 49.8, volume: 1_300_000, average: 1_000_000, volumeFloor: 1_200_000, atr: 1.3, stop: 47.975, risk: 2.125, sma: 53.805, reward: 3.705 });
export const RISE = Object.freeze({ close: 49.5, low: 47.3, high: 49.9, floor: 47.4, atr: 1.3, stop: 46.975, risk: 2.525, sma: 49.025 });

const sessionOf = (base, today) => ({ open: today.close ?? base.close, ...base, ...today });
/** The fall's bars, newest first. `today`: what the session's own bar says instead; `patch(bars)` edits them in place. */
export const dipBars = (session, { today = {}, patch = null, n = 90 } = {}) => keptBars(session, {
  n, closeAt: (i) => 50 + 0.4 * i, range: 0.6,
  patch: (b) => { Object.assign(b[0], sessionOf({ close: DIP.close, low: DIP.low, high: DIP.high, volume: DIP.volume }, today)); if (patch) patch(b); },
});
/** The rise's. */
export const riseBars = (session, { today = {}, patch = null, n = 90 } = {}) => keptBars(session, {
  n, closeAt: (i) => 50 - 0.1 * i, range: 0.6,
  patch: (b) => { Object.assign(b[0], sessionOf({ close: RISE.close, low: RISE.low, high: RISE.high, volume: DIP.volume }, today)); if (patch) patch(b); },
});

const flat = (n, open, close) => Array.from({ length: n }, () => [open, close]);
const DAYS = 13;
const AFTER = {
  CSCO: [[50.3, 50.6], [50.5, 49.2], [49, 47.5], [47.2, 47], ...flat(9, 47, 47.1)],
  AMD: Array.from({ length: DAYS }, (_, i) => [50.4 + 0.01 * i, 50.6 + 0.01 * i]),
  IBM: flat(DAYS, 49.6, 49.7), ORCL: flat(DAYS, 50.2, 50.3), MSFT: flat(DAYS, 49.8, 49.9), BAC: flat(DAYS, 50.2, 50.3), GS: flat(DAYS, 50.2, 50.3), WFC: flat(DAYS, 50.2, 50.3), NVDA: flat(DAYS, 50.2, 50.3),
};
const onS = {
  CSCO: dipBars(S), AMD: dipBars(S), IBM: riseBars(S), ORCL: dipBars(S, { today: { low: 49.9 } }), MSFT: dipBars(S, { today: { close: 49.7 } }), BAC: dipBars(S, { today: { volume: 1_100_000 } }),
  GS: dipBars(S, { today: { volume: 0 } }), WFC: dipBars(S).filter((b) => b.date !== '2026-12-02'), NVDA: dipBars(S),
};
const fundOf = (today, then) => keptBars(S, { closeAt: (i) => (i === 0 ? today : then), range: 0.4 });
const FUNDS = {
  XLK: [...barsAfter(S, Array.from({ length: DAYS }, (_, i) => [50.2 + 0.03 * i, 50.3 + 0.03 * i])), ...fundOf(50.1, 50)],
  XLF: [...barsAfter(S, flat(DAYS, 48.95, 48.9)), ...fundOf(48.9, 47)],
};
export const CT1_STOCKS = Object.freeze(Object.keys(onS).sort());
if (!CT1_STOCKS.every((s) => Object.hasOwn(FUNDS, sectorFundOf(s)))) throw new Error('ct1World: a stock is of another sector');

/** The world as scanWorld.js keptThrough takes one. */
export const CT1_WORLD = Object.freeze({
  stocks: CT1_STOCKS,
  bars: Object.freeze({ ...Object.fromEntries(CT1_STOCKS.map((s) => [s, [...barsAfter(S, AFTER[s]), ...onS[s]]])), ...FUNDS }),
  splits: Object.freeze({ NVDA: [{ date: '2026-12-08', ratio: 1.05, split: '21.000000/20.000000' }] }),
});
