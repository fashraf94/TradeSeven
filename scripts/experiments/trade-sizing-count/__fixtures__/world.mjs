// scripts/experiments/trade-sizing-count/__fixtures__/world.mjs
//
// Beta task 6.2, session 2, the offline count's made-up prices (count.test.js). NO PRICE HERE IS REAL: the symbols are
// real names of the list of record, because the scan judges only those, and every bar is arithmetic.
//
// THE CALENDAR is real: every session from 2 Jan 2026 to 31 Jul 2026, numbered from 0, the oldest.
//
// A STOCK is a straight line: session k closes at `close` less `slope` × (`at` less k), its high and low `range` either
// side, on `volume` shares. A TOUCH on signal night s is the scan's own made-up pullback (its fixture's header works it by
// hand): two sessions before s the low is 2.89 under the close of s, and fifteen before it the high is 8.00 over it. On
// the line 100.40 at s, 0.30 a session, 1.50 either side:
//   20-session average 97.55 (the low 97.51 touches it); range (13 × 3 + 3.79) ÷ 14 = 3.0564;
//   stop 97.51 less 0.7641 = 96.7459; target 108.40; risk 3.6541, 3.64% under the close.
//   The worst fall from a close to the next low over 60 sessions is the touch's: 1 less 97.51 ÷ 99.50 = 2.00%.
//
// A TURN on signal night s is the scan's own made-up fall and turn, for the Diversifier's family (its fixture's header works
// it by hand): every session before s closes 0.20 lower than the one before it, reaching 90.20 the night before s; s
// closes at 97.30, back above its 50-session average (95.046); fifteen sessions before s the high is 104.00.
//   stop 95.046 less the range 3.40 = 91.646; target 104.00; risk 5.654, 5.81% under the close.
//
// A DIP on signal night s is made up here for the Contrarian's family, `ct1` (the scan's third, on main since 24 Dec 2026):
// a line that falls 0.60 a session to 100.00 the night before s, 1.50 either side, so the lowest low of the 20 sessions
// before s is the last one's, 98.50. On s the low is 97.00 (under that floor), the close 99.40 (back above it), on one and
// a half times the usual volume (the family asks for 1.2 times the 20-session average). After s the line goes on falling
// from 99.40, on the usual volume. By hand:
//   20-session average of closes, s included: (99.40 + 19 × 100.00 + 0.60 × 171) ÷ 20 = 105.10, above the close: the target;
//   range (13 × 3.00 + 3.90) ÷ 14 = 3.0643 (on s the high 100.90 less the low 97.00);
//   stop 97.00 less a quarter of the range, 0.766075 = 96.233925; risk 3.166075, 3.19% under the close; reward 5.70.
//   The worst fall from a close to the next low over 60 sessions is the dip's: 1 less 97.00 ÷ 100.00 = 3.00%.
// A falling line is no setup of the other two families, and on every other night its volume is the usual one.

import { historyOf, sectorFundOf, sessionsBack } from '../source.mjs';

export const LAST = '2026-07-31';
/** Every session of the made-up calendar, oldest first. */
export const SESSIONS = Object.freeze(sessionsBack(LAST, 400).reverse());
export const at = (k) => SESSIONS[k];

const HELD = Object.freeze({ held: true, rejected: [], splits: [] });
/** The nights' answers: every night complete, its splits file held and naming nothing. `over`: session → another answer. */
export const nightsOf = (over = {}) => new Map(SESSIONS.map((d) => [d, Object.hasOwn(over, d) ? over[d] : { status: 'complete', splits: HELD }]));

const cents = (v) => Number(v.toFixed(2));
const FETCHED = '2026-08-01T03:00:00.000Z';

/**
 * A stock's kept bars, oldest first (see the header).
 * @param {object} a
 * @param {number} [a.close]  the close on session `on`
 * @param {number} [a.on]     the session the line is fixed at
 * @param {number} [a.slope]  a session's rise
 * @param {number} [a.range]  the high over, and the low under, each close
 * @param {number} [a.volume]
 * @param {number} [a.first]  the first session with a bar
 * @param {Array<{ on: number, under?: number, over?: number }>} [a.touches] signal nights: the low two sessions before is
 *   `under` below that night's close, the high fifteen before `over` above it
 */
export function lineBars({ close = 100.4, on = 100, slope = 0.3, range = 1.5, volume = 1_000_000, first = 0, touches = [] } = {}) {
  const closeAt = (k) => cents(close - slope * (on - k));
  const bars = SESSIONS.map((date, k) => ({ date, open: closeAt(k), high: cents(closeAt(k) + range), low: cents(closeAt(k) - range), close: closeAt(k), volume, adjustedClose: closeAt(k), fetchedAt: FETCHED, source: 'made-up' }));
  for (const touch of touches) {
    bars[touch.on - 2].low = cents(closeAt(touch.on) - (touch.under ?? 2.89));
    bars[touch.on - 15].high = cents(closeAt(touch.on) + (touch.over ?? 8));
  }
  return bars.slice(first);
}

/** A stock's kept bars for a fall and a turn on session `on` (see the header), 97.50 on every session after it. */
export function turnBars({ on = 100, range = 1.5, volume = 1_000_000 } = {}) {
  const closeAt = (k) => (k < on ? cents(90 + 0.2 * (on - k)) : k === on ? 97.3 : 97.5);
  const bars = SESSIONS.map((date, k) => ({ date, open: closeAt(k), high: cents(closeAt(k) + range), low: cents(closeAt(k) - range), close: closeAt(k), volume, adjustedClose: closeAt(k), fetchedAt: FETCHED, source: 'made-up' }));
  bars[on - 15].high = 104;
  return bars;
}

/** A stock's kept bars for a dip under its 20-session floor and a close back above it on session `on` (see the header). */
export function dipBars({ on = 100, low = 97, close = 99.4, fall = 0.6, range = 1.5, volume = 1_000_000, busy = 1.5 } = {}) {
  const closeAt = (k) => (k < on ? cents(100 + fall * (on - 1 - k)) : cents(close - fall * (k - on)));
  const bars = SESSIONS.map((date, k) => ({ date, open: closeAt(k), high: cents(closeAt(k) + range), low: cents(closeAt(k) - range), close: closeAt(k), volume, adjustedClose: closeAt(k), fetchedAt: FETCHED, source: 'made-up' }));
  bars[on].low = low;
  bars[on].volume = volume * busy;
  return bars;
}

/** The made-up stocks. Each is one thing the count must tell apart. */
export const STOCKS = Object.freeze({
  // the scan's own pullback on session 100: sized
  AAPL: () => lineBars({ touches: [{ on: 100 }] }),
  // the same on 40 shares a day: one part in 1,000 of its dollar volume is under four dollars
  MSFT: () => lineBars({ touches: [{ on: 100 }], volume: 40 }),
  // the same on session 57: the scan has its 55 bars, the worst fall lacks its 61
  JPM: () => lineBars({ on: 57, touches: [{ on: 57 }] }),
  // the same on session 60, in a stock whose 5 Jan 2026 is on the "not trusted" list: outside the scan's 55 bars, inside the 61
  CMCSA: () => lineBars({ on: 60, touches: [{ on: 60 }] }),
  // a deep touch under a far target: the stop is over 8% away, and the target is still further
  KO: () => lineBars({ touches: [{ on: 100, under: 8.4, over: 10 }] }),
  // the first bar on session 30: the touch on session 100 is judged, the one on session 80 is not
  NVDA: () => lineBars({ first: 30, touches: [{ on: 80 }, { on: 100 }] }),
  // the Diversifier's fall and turn on session 100
  CSCO: () => turnBars({ on: 100 }),
  // the Contrarian's dip and close back on session 100
  INTC: () => dipBars({ on: 100 }),
});
export const SYMBOLS = Object.freeze(Object.keys(STOCKS));
export const FUNDS = Object.freeze([...new Set(SYMBOLS.map(sectorFundOf))]);
/** A sector fund's quiet line: 200.00 on session 100, a dime a session. */
export const fundBars = () => lineBars({ close: 200, slope: 0.1, range: 1 });

/** The bars of every made-up symbol: the stocks', and a quiet line for each sector fund. `over`: symbol → its bars. */
export function barsOf(over = {}) {
  return new Map([
    ...SYMBOLS.map((symbol) => [symbol, over[symbol] ?? STOCKS[symbol]()]),
    ...FUNDS.map((fund) => [fund, over[fund] ?? fundBars()]),
  ]);
}

/**
 * The made-up prices as a saved file of the measurement's form (its loader's header says what that is): a first line that
 * names the last night and counts the documents, one line for each document, and an end line with the same count. Every
 * night is complete with a splits file that names nothing; each symbol's bars are its one document of 2026.
 * `extra`: more document lines, as objects. `partial`: nights that are not complete.
 */
export function savedFileOf(bars = barsOf(), { lastNight = '2026-12-18', extra = [], partial = [] } = {}) {
  const docs = [
    ...SESSIONS.map((id) => ({ c: 'dailyBarNights', id, data: { status: partial.includes(id) ? 'partial' : 'complete' } })),
    ...SESSIONS.map((id) => ({ c: 'dailySplitFiles', id, data: { rejected: [], splits: [] } })),
    ...[...bars].map(([symbol, list]) => ({ c: 'dailyBars', id: `${symbol}_2026`, data: { symbol, bars: Object.fromEntries(list.map(({ date, ...bar }) => [date, bar])), splits: {} } })),
    ...extra,
  ];
  const plan = [
    { collection: 'dailyBarNights', fields: ['status', 'splits'] },
    { collection: 'dailySplitFiles', fields: ['rejected', 'splits'] },
    { collection: 'dailyBars', fields: ['symbol', 'bars', 'splits'] },
  ];
  const lines = [{ kind: 'snapshot', project: 'made-up', lastNight, documents: docs.length, plan }, ...docs, { kind: 'end', documents: docs.length }];
  return lines.map((line) => `${JSON.stringify(line)}\n`).join('');
}

/** Histories as task 5.1's reader makes them, from bars. */
export const historiesOf = (bars = barsOf()) => new Map([...bars].map(([symbol, list]) => [symbol, historyOf({ symbol, bars: list, splits: [] })]));
