// api/_utils/archetypeRead/__fixtures__/rows.js
//
// Beta task 6.5 — A STORED ROW FOR EVERY LINE, each made by the setup scan's own row builder (row.js rowOf) from the scan's
// own fixture bars, so no row here is written by hand: a fixture this folder can read is a row the nightly job can write.
// The arithmetic of the bars is in the scan's fixtures (setupScan/__fixtures__/scanBars.js and dv1World.js); every price
// is made up. S is a real session, Monday 21 Dec 2026.
//
// THE ONE DOOR OF THIS FOLDER'S TESTS TO THE SCAN: every row and every name of the scan a test here needs is passed on by
// this file, so the scan's import guard names one fixture file.
//
// THE TREND FOLLOWER'S (`tf1`; AAPL, a stock of Technology). The plain bars close 100.4 − 0.3·i, i = 0 the session, with
// the high and the low 1.5 either side and a volume of 1,000,000:
//   T1    the scan's pullback: bar 2's low 97.51 touches the 20-day average 97.55; stop 96.7459, target 108.4
//   T2    the same touch, and a close of 102 over the 20-session high 101.6 on plain volume: levels, and no target
//   T2b   T2 on twice the volume: both patterns hold on one night
//   T3    the scan's breakout: 102 over 101.6 on twice the volume, and no touch
//   T3at  T3 on exactly 1.5 times the volume: the least a breakout takes
//   T4    the plain bars: an uptrend, no touch, 100.4 under 101.6
//   T5    T3's close on 1.4 times the volume
//   T5a   on 1.46 times: cut to 1.4, never rounded up to the 1.5 it did not reach
//   T5b   on 1.499999 times: the same
//   T6    T3 with a close of 106: a breakout, above the limit
//   T6p   T1 with a close of 105: Pullback and Resume, above the limit
//   T7    flat at 100: no trend
//   T8    100 + 0.3·i: a downtrend
//   T9    a cheap stock with wide days: 3 − 0.01·i, lows 0.5 under, highs 10 over. Pullback and Resume is found, and a
//         stop under the low less a quarter of that range would be under zero: no levels at all
//
// THE DIVERSIFIER'S (`dv1`). The fall and the turn: 90 + 0.2·i before the session, 97.3 on it; average 95.046, yesterday
// 90.2 under 95.1; the fund flat at 50 and 50.1 on the session, or 47 and 48.9 for one the stock is behind:
//   D1    CSCO (Technology): the turn, ahead of its fund; stop 91.646, target 104
//   D2    the same with no high put above the close: levels, and no target
//   D4    a close of 94.9, under the average, ahead of its fund
//   D5    BAC (Financials): the same close, behind its fund
//   D6    MSFT: the plain bars, above the average for weeks
//   D6l   the same, behind a fund that ran from 47 to 55: two checks fail, and it is still "already above"
//   D7    GS (Financials): the turn, behind its fund
//   D8    a cheap stock with wide days: 2 + 0.02·i and 2.6 on the session, highs 3 over. The setup is found, and the
//         average less one day's range would be under zero: no levels at all
//   D3 is D1's row read with Technology covered: the row is the same, the join differs.
//
// THE CONTRARIAN'S (`ct1`; the arithmetic of its two worlds of bars is in setupScan/__fixtures__/ct1World.js). In the fall the
// floor, the lowest low of the 20 sessions before, is 49.8, and the plain volume 1,000,000:
//   R1    CSCO: a low of 48.3, a close of 50.1, 1.3 times the volume; stop 47.975, target 53.805
//   R1at  the same on exactly 1.2 times the volume: the least the pattern takes
//   R1c   a low of 49.796: under the floor, and both print as $49.80
//   R2    IBM, the same dip in a rise: the close of 49.5 is above its 20-day average 49.025, so there is no target
//   R1n   the dip in the rise with a close of 48.5: under its 20-day average 48.975, over its 50-day, so no clear trend
//   R2n   R1's fall with a close of 54.5: over its 20-day average 54.025, so no target, and no clear trend
//   (R1 is a downtrend and R2 an uptrend. No R1 can be in an uptrend, whose close is over the average that is R1's target; no
//   R2 in a downtrend. A judged row always has its trend: a price that cannot be used anywhere in the window is not judged)
//   R9    a cheap stock with wide days: 3 + 0.01·i, highs 10 over, a low of 2 and a close of 2.7 over the floor 2.51. The setup
//         is found, and a stop under the low less a quarter of that range would be under zero: no levels at all
//   B1    ORCL: a low of 49.9, over the floor             B1q   the same on 1.1 times the volume: two checks fail
//   B1f   a low and a close of 49.8, exactly at the floor: it is not under it, and it did not close above it
//   B1t   a close of 49.82, 0.04% above the floor         B1x   a close of 49.8498, 0.1% above it and not a hair more
//   B2    MSFT: a close of 49.7, under the floor          B2at  a close of 49.8, exactly at it     B2q  B2 on 1.1 times
//   B3    BAC: the dip and the close back on 1.1 times the volume     B3a   on 1.19 times: cut to 1.1, never rounded up to 1.2
//
// NOT JUDGED, the reasons the scan gives:
//   short           40 sessions of history
//   split           a small stored split inside the window        bigSplit   a 2-for-1 split: the adapter's own refusal
//   listed          CBSH, on the "not trusted" list for 1 Dec 2026
//   gap             no bar on 2 Dec                               zero       a high of zero inside the window
//   unverified      a split with no ratio on 8 Dec                unknown    no split answer for 8 Dec
//   fundNotHeld     dv1: the fund's bars are not at hand          fundGap    dv1: the fund has no bar on 2 Dec
//   fundSplit       dv1: a stored split of the fund in its window
//   ctVolume        ct1: the session's volume is 0, which no rule can use      ctShort, ctSplit, ctGap   as the first, second and fifth above

import { PATTERN_CHECKS, PATTERN_ORDER } from '../../setupEvaluator/tfSetupV1.js';
import { COMPUTED_AT, breakoutBars, historyFrom, indicatedFor, keptBars, nightsTo, pullbackBars } from '../../setupScan/__fixtures__/scanBars.js';
import { dipBars, riseBars } from '../../setupScan/__fixtures__/ct1World.js';
import { fundBars, turnBars } from '../../setupScan/__fixtures__/dv1World.js';
import { makeScanDb } from '../../setupScan/__fixtures__/scanDb.js';
import { S } from '../../setupScan/__fixtures__/scanWorld.js';
import { CT1, CT1_PATTERN, CT1_REASONS, ct1RuleSet } from '../../setupScan/ct1.js';
import { DV1, DV1_PATTERN, dv1RuleSet } from '../../setupScan/dv1.js';
import { FAMILIES as SCAN_FAMILIES } from '../../setupScan/families.js';
import { readRow } from '../../setupScan/reader.js';
import { rowOf, scanVersions } from '../../setupScan/row.js';
import { sectorFundOf } from '../../setupScan/source.js';

export { CT1_PATTERN, CT1_REASONS, DV1_PATTERN, PATTERN_CHECKS, PATTERN_ORDER, S, SCAN_FAMILIES, ct1RuleSet, dipBars, dv1RuleSet, makeScanDb, readRow, riseBars, scanVersions, sectorFundOf };

const SMALL_SPLIT = Object.freeze({ date: '2026-12-08', ratio: 1.05, split: '21.000000/20.000000' });
const TWO_FOR_ONE = Object.freeze({ date: '2026-12-08', ratio: 2, split: '2.000000/1.000000' });

/** A row of `tf1` for S, by the scan's own builder. */
export function tf1Row(symbol, bars, { splits = [], nights = nightsTo(S) } = {}) {
  return rowOf({ session: S, symbol, history: historyFrom(symbol, bars, splits), nights, computedAt: COMPUTED_AT, reconstruction: true });
}
/** A row of `dv1` for S; `fund` its sector fund's bars, or null when they are not at hand. */
export function dv1Row(symbol, bars, fund, { splits = [], fundSplits = [], nights = nightsTo(S) } = {}) {
  const fundHistory = fund === null ? null : historyFrom(sectorFundOf(symbol), fund, fundSplits);
  return rowOf({ session: S, symbol, history: historyFrom(symbol, bars, splits), fundHistory, nights, computedAt: COMPUTED_AT, reconstruction: true, rules: DV1 });
}

/** A template with each of its places holding the text typed for it: a test's own, so no row here asks the code how a line is filled. */
export const put = (template, texts) => Object.entries(texts).reduce((said, [name, text]) => said.split(`{${name}}`).join(text), template);

/** A row of `ct1` for S. */
export function ct1Row(symbol, bars, { splits = [], nights = nightsTo(S) } = {}) {
  return rowOf({ session: S, symbol, history: historyFrom(symbol, bars, splits), nights, computedAt: COMPUTED_AT, reconstruction: true, rules: CT1 });
}
/** R9's bars, `n` sessions of them. */
export const cheapDipBars = (n = 90) => keptBars(S, {
  n, closeAt: (i) => 3 + 0.01 * i, range: 0.5,
  patch: (b) => { for (const bar of b) bar.high = Number((bar.close + 10).toFixed(2)); Object.assign(b[0], { open: 2.7, close: 2.7, low: 2, volume: 1_300_000 }); },
});

const on = (bar) => (b) => { Object.assign(b[0], bar); };
const volume = (v) => on({ volume: v });
const cheap = (closeAt, over) => keptBars(S, { closeAt, range: 0.5, patch: (b) => { for (const bar of b) bar.high = Number((bar.close + over).toFixed(2)); } });

const AHEAD = () => fundBars(S);
const BEHIND = () => fundBars(S, { today: 48.9, then: 47 });
const RAN = () => fundBars(S, { today: 55, then: 47 });

/** Every fixture row, by the name its header gives it. Built once: a row is data, and no test changes one. */
export const ROWS = Object.freeze({
  T1: tf1Row('AAPL', pullbackBars(S)),
  T2: tf1Row('AAPL', keptBars(S, { patch: (b) => { b[2].low = 97.51; Object.assign(b[0], { open: 101, close: 102, high: 102.4, low: 100.6 }); } })),
  T2b: tf1Row('AAPL', keptBars(S, { patch: (b) => { b[2].low = 97.51; Object.assign(b[0], { open: 101, close: 102, high: 102.4, low: 100.6, volume: 2_000_000 }); } })),
  T3: tf1Row('AAPL', breakoutBars(S)),
  T3at: tf1Row('AAPL', breakoutBars(S, { patch: volume(1_500_000) })),
  T4: tf1Row('AAPL', keptBars(S)),
  T5: tf1Row('AAPL', breakoutBars(S, { patch: volume(1_400_000) })),
  T5a: tf1Row('AAPL', breakoutBars(S, { patch: volume(1_460_000) })),
  T5b: tf1Row('AAPL', breakoutBars(S, { patch: volume(1_499_999) })),
  T6: tf1Row('AAPL', breakoutBars(S, { patch: on({ close: 106, high: 106.4 }) })),
  T6p: tf1Row('AAPL', pullbackBars(S, { patch: on({ open: 101, close: 105, high: 105.4, low: 100.6 }) })),
  T7: tf1Row('AAPL', keptBars(S, { closeAt: () => 100 })),
  T8: tf1Row('AAPL', keptBars(S, { closeAt: (i) => 100 + 0.3 * i })),
  T9: tf1Row('AAPL', cheap((i) => 3 - 0.01 * i, 10)),

  D1: dv1Row('CSCO', turnBars(S), AHEAD()),
  D2: dv1Row('CSCO', turnBars(S, { high: null }), AHEAD()),
  D4: dv1Row('CSCO', turnBars(S, { today: 94.9 }), AHEAD()),
  D5: dv1Row('BAC', turnBars(S, { today: 94.9 }), BEHIND()),
  D6: dv1Row('MSFT', keptBars(S), AHEAD()),
  D6l: dv1Row('MSFT', keptBars(S), RAN()),
  D7: dv1Row('GS', turnBars(S), BEHIND()),
  D8: dv1Row('CSCO', cheap((i) => (i === 0 ? 2.6 : 2 + 0.02 * i), 3), AHEAD()),

  R1: ct1Row('CSCO', dipBars(S)),
  R1at: ct1Row('CSCO', dipBars(S, { today: { volume: 1_200_000 } })),
  R1c: ct1Row('CSCO', dipBars(S, { today: { low: 49.796 } })),
  R1n: ct1Row('IBM', riseBars(S, { today: { close: 48.5 } })),
  R2: ct1Row('IBM', riseBars(S)),
  R2n: ct1Row('CSCO', dipBars(S, { today: { close: 54.5, high: 55 } })),
  R9: ct1Row('CSCO', cheapDipBars()),
  B1: ct1Row('ORCL', dipBars(S, { today: { low: 49.9 } })),
  B1q: ct1Row('ORCL', dipBars(S, { today: { low: 49.9, volume: 1_100_000 } })),
  B1f: ct1Row('ORCL', dipBars(S, { today: { low: 49.8, close: 49.8 } })),
  B1t: ct1Row('ORCL', dipBars(S, { today: { low: 49.81, close: 49.82 } })),
  B1x: ct1Row('ORCL', dipBars(S, { today: { low: 49.81, close: 49.8498 } })),
  B2: ct1Row('MSFT', dipBars(S, { today: { close: 49.7 } })),
  B2at: ct1Row('MSFT', dipBars(S, { today: { close: 49.8 } })),
  B2q: ct1Row('MSFT', dipBars(S, { today: { close: 49.7, volume: 1_100_000 } })),
  B3: ct1Row('BAC', dipBars(S, { today: { volume: 1_100_000 } })),
  B3a: ct1Row('BAC', dipBars(S, { today: { volume: 1_190_000 } })),

  short: tf1Row('AAPL', keptBars(S, { n: 40 })),
  split: tf1Row('AAPL', pullbackBars(S), { splits: [SMALL_SPLIT] }),
  bigSplit: tf1Row('AAPL', pullbackBars(S), { splits: [TWO_FOR_ONE] }),
  listed: tf1Row('CBSH', pullbackBars(S)),
  gap: tf1Row('AAPL', pullbackBars(S).filter((b) => b.date !== '2026-12-02')),
  zero: tf1Row('AAPL', pullbackBars(S, { patch: (b) => { b[8].high = 0; } })),
  unverified: tf1Row('AAPL', pullbackBars(S), { nights: nightsTo(S, { '2026-12-08': indicatedFor('AAPL') }) }),
  unknown: tf1Row('AAPL', pullbackBars(S), { nights: nightsTo(S, { '2026-12-08': null }) }),
  fundNotHeld: dv1Row('CSCO', turnBars(S), null),
  fundGap: dv1Row('CSCO', turnBars(S), AHEAD().filter((b) => b.date !== '2026-12-02')),
  fundSplit: dv1Row('CSCO', turnBars(S), AHEAD(), { fundSplits: [SMALL_SPLIT] }),
  dvShort: dv1Row('CSCO', turnBars(S, { n: 40 }), AHEAD()),
  dvSplit: dv1Row('CSCO', turnBars(S), AHEAD(), { splits: [SMALL_SPLIT] }),
  ctShort: ct1Row('CSCO', dipBars(S, { n: 40 })),
  ctSplit: ct1Row('CSCO', dipBars(S), { splits: [SMALL_SPLIT] }),
  ctGap: ct1Row('WFC', dipBars(S).filter((b) => b.date !== '2026-12-02')),
  ctVolume: ct1Row('GS', dipBars(S, { today: { volume: 0 } })),
});

/** The read door's answer for a row, as setupScan/reader.js readRow gives it. */
export const doorOf = (row) => ({ state: 'computed', night: row.session, row });
/** The door's two answers with no row: no night finished yet, and a finished night that holds no row for the stock. */
export const NO_NIGHT = Object.freeze({ state: 'not_computed_yet', night: null, row: null });
export const NO_ROW = Object.freeze({ state: 'not_computed_yet', night: S, row: null });

/** A copy of a row with some fields replaced: for the rows the scan cannot make today, and for planted damage. */
export const altered = (row, patch) => ({ ...structuredClone(row), ...patch });
