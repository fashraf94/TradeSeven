// api/_utils/setupScan/__fixtures__/dv1World.js
//
// Beta task 5.2, session 4 — bars for the Diversifier's pattern (`dv1`), and a small kept world of them for the job's rows.
// Built from arithmetic a reader can check by hand, in decimals that are not dyadic. Real sessions of the calendar and real
// symbols of the list; no price here is real.
//
// THE FALL AND THE TURN (`turnBars`), i = 0 the signal session: close 90 + 0.2·i for every session before it, high and low
// 1.5 either side, and 97.3 on the session itself. By hand:
//   SMA50 today      = (97.3 + 49 × 90 + 0.2 × 1,225) ÷ 50 = 4,752.3 ÷ 50 = 95.046      97.3 is above it
//   SMA50 yesterday  = 90 + 0.2 × 25.5 = 95.1                                         90.2 is under it
//   ATR              = (13 × 3 + (98.8 − 90.2)) ÷ 14 = 47.6 ÷ 14 = 3.4
//   stop             = 95.046 − 3.4 = 91.646        risk 5.654, 5.81% under the close (inside 3% to 8%)
//   prior high       = bar 15's 104, put there      target 104, reward 6.7
//   without it       = bar 20's 94 + 1.5 = 95.5     under the close: no target
//   20 sessions ago  = 94: the stock's own move is 97.3 ÷ 94 − 1
//
// THE WORLD (session S and the thirteen after it):
//   CSCO  found on S with a target; stopped on its third session, sold on the fourth
//   AMD   found on S with a target; followed to its time limit
//   IBM   found on S with no target, so its case is never followed
//   ORCL  under its average, ahead of XLK             BAC   under its average, behind XLF
//   MSFT  above its average for weeks                 GS    the first close above, behind XLF
//   WFC   no bar on 2 Dec                             NVDA  a small stored split in its window

import { sectorFundOf } from '../source.js';
import { barsAfter, keptBars } from './scanBars.js';
import { S } from './scanWorld.js';

export const TURN = Object.freeze({ close: 97.3, prior: 90.2, average: 95.046, averagePrior: 95.1, atr: 3.4, stop: 91.646, risk: 5.654, high: 104, reward: 6.7, then: 94 });

/** The bars above, newest first. `today`: the session's close; `high`: bar 15's high (null: as the fall leaves it). */
export const turnBars = (session, { today = TURN.close, high = TURN.high, patch = null, n = 90 } = {}) => keptBars(session, {
  n, closeAt: (i) => (i === 0 ? today : 90 + 0.2 * i), patch: (b) => { if (high !== null) b[15].high = high; if (patch) patch(b); },
});
/** A fund's: flat at `then` until the session, which closes at `today`. */
export const fundBars = (session, { today = 50.1, then = 50, n = 90, patch = null } = {}) => keptBars(session, { n, closeAt: (i) => (i === 0 ? today : then), range: 0.4, patch });

const flat = (n, open, close) => Array.from({ length: n }, () => [open, close]);
const DAYS = 13;
const AFTER = {
  CSCO: [[97.5, 97.9], [97.8, 96.1], [96, 91], [90.5, 90.2], ...flat(9, 90.2, 90.4)],
  AMD: Array.from({ length: DAYS }, (_, i) => [97.6 + 0.01 * i, 97.9 + 0.01 * i]),
  IBM: flat(DAYS, 97.4, 97.5), ORCL: flat(DAYS, 94.8, 94.7), MSFT: flat(DAYS, 100.5, 100.6), BAC: flat(DAYS, 94.8, 94.7), GS: flat(DAYS, 97.4, 97.5), WFC: flat(DAYS, 97.4, 97.5), NVDA: flat(DAYS, 97.4, 97.5),
};
const onS = {
  CSCO: turnBars(S), AMD: turnBars(S), IBM: turnBars(S, { high: null }), ORCL: turnBars(S, { today: 94.9 }), MSFT: keptBars(S), BAC: turnBars(S, { today: 94.9 }),
  GS: turnBars(S), WFC: turnBars(S).filter((b) => b.date !== '2026-12-02'), NVDA: turnBars(S),
};
const FUNDS = {
  XLK: [...barsAfter(S, Array.from({ length: DAYS }, (_, i) => [50.2 + 0.03 * i, 50.3 + 0.03 * i])), ...fundBars(S)],
  XLF: [...barsAfter(S, flat(DAYS, 48.95, 48.9)), ...fundBars(S, { today: 48.9, then: 47 })],
};
export const DV1_STOCKS = Object.freeze(Object.keys(onS).sort());
if (!DV1_STOCKS.every((s) => Object.hasOwn(FUNDS, sectorFundOf(s)))) throw new Error('dv1World: a stock is of another sector');

/** The world as scanWorld.js keptThrough takes one. */
export const DV1_WORLD = Object.freeze({
  stocks: DV1_STOCKS,
  bars: Object.freeze({ ...Object.fromEntries(DV1_STOCKS.map((s) => [s, [...barsAfter(S, AFTER[s]), ...onS[s]]])), ...FUNDS }),
  splits: Object.freeze({ NVDA: [{ date: '2026-12-08', ratio: 1.05, split: '21.000000/20.000000' }] }),
});
