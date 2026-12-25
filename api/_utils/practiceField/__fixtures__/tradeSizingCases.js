// api/_utils/practiceField/__fixtures__/tradeSizingCases.js
//
// Beta task 6.2: the sizing rule's fixtures (tradeSizing.test.js, tradeSizing.properties.test.js, tradeSizingFill.test.js,
// tradeSizingBook.test.js).
//
// NO PRICE HERE IS REAL. The setup is the scan's own made-up pullback (api/_utils/setupScan/__fixtures__/scanBars.js),
// its bars written again here by the same arithmetic:
//   bar i, i = 0 the signal night: close 100.40 less 0.30 × i, high and low 1.50 either side, volume 1,000,000;
//   bar 2's low is 97.51 and bar 15's high 108.40.
// By hand, as that fixture's header works it: ATR 3.0564; stop 97.51 less 0.7641 = 96.7459; target 108.40; risk 3.6541;
// reward 8.00; the stop 3.64% under the close (inside 3% to 8%).
// And for the sizing: the worst fall from a close to the next low is bar 2's, 1 less 97.51 ÷ 99.50 = 2.00%; the
// 20-session average dollar volume is 97.55 × 1,000,000 = 97,550,000.
//
// EVERY KEPT SETUP HERE IS MADE BY THE SCAN'S OWN FUNCTIONS, so its inputs agree with one another (Astra, 23 Dec 2026):
// the levels are the Chart view's own rule (`setupLevelsOf`) on a read of four figures, the close, the low, the range
// and the 20-session high, so the stored stop IS the low less a quarter of the range; and the kept setup is the scan's
// own `caseOf` of a row with those levels, so its close check, its band and its three sessions are the scan's answers on
// them (19 Jun 2026 is a market holiday). A case asks for a stop by asking for the low that gives it (`lowFor`). The
// few records the scan could never make (a check that failed beside levels it passes on, say) are edited by hand, and
// say so.
//
// WHAT IS NOT DERIVED: the bars. The rule reads the range from the levels and the worst fall and the dollar volume
// from the bars, and never compares the two. A case that changes the levels keeps the pullback's bars, with the signal
// night's close set to the levels' close. The bars' dates are weekdays counted back from the signal night, holidays
// not left out: the sizing reads order and dates, never a calendar.

import { LEVELS_RULE, setupLevelsOf } from '../../../../src/components/Research/ChartRead/setupLevels.js';
import { caseOf } from '../../setupScan/case.js';
import { CT1_FAMILY, DV1_FAMILY, FAMILY } from '../../setupScan/constants.js';
import { FAMILIES } from '../../setupScan/families.js';
import { AVERAGE_LEVELS_RULE, BREAKDOWN_LEVELS_RULE, averageLevelsFor, breakdownLevelsFor } from '../../setupScan/levels.js';

export const SIGNAL = '2026-06-10';
export const NIGHT_BEFORE = '2026-06-09';
export const ENTRY = '2026-06-11';
export const DUE = '2026-06-26';
export const SALE = '2026-06-29';
export const DAY_AFTER_SALE = '2026-06-30';
export const SYMBOL = 'FIXT';

/** The cost tiers as a holding stores them (mandateConfig.js MANDATE_FRICTION_TIERS; a test binds the figures). */
export const TIERS = Object.freeze({
  mega: Object.freeze({ capTier: 'mega', slippageBps: 1, spreadProxyBps: 2 }),
  large: Object.freeze({ capTier: 'large', slippageBps: 2, spreadProxyBps: 3 }),
  mid: Object.freeze({ capTier: 'mid', slippageBps: 3, spreadProxyBps: 7 }),
  small: Object.freeze({ capTier: 'small', slippageBps: 5, spreadProxyBps: 15 }),
});

/**
 * ANOTHER SIGNAL NIGHT (`signal`, on the helpers below): the same made-up pullback found on another night, its bars dated
 * back from that night and its book valued on it, so the scan's own schedule places its entry session after a weekend
 * or a market holiday. Left out, every helper is on `SIGNAL`.
 */

/** `n` weekdays, newest first, ending on `from`. */
export function sessionsBack(from, n) {
  const out = [];
  let t = Date.parse(`${from}T00:00:00Z`);
  while (out.length < n) {
    const d = new Date(t);
    if (d.getUTCDay() !== 0 && d.getUTCDay() !== 6) out.push(d.toISOString().slice(0, 10));
    t -= 86_400_000;
  }
  return out;
}

/** The pullback's bars, newest first. `scale` multiplies every price (and nothing else). */
export function pullbackBars({ n = 61, scale = 1, volume = 1_000_000, signal = SIGNAL } = {}) {
  const bars = sessionsBack(signal, n).map((date, i) => {
    const c = 10040 - 30 * i; // whole cents, so each price is the double of its two-decimal figure
    return { date, open: (c / 100) * scale, high: ((c + 150) / 100) * scale, low: ((c - 150) / 100) * scale, close: (c / 100) * scale, volume };
  });
  bars[2].low = 97.51 * scale;
  bars[15].high = 108.4 * scale;
  return bars;
}

/** The 61-bar window g is read from, as api/_utils/dailyBars/facts.js `windowOf` answers it. */
export function fallWindow(bars = pullbackBars()) {
  return { ok: true, sessions: bars.map((b) => b.date), bars, restated: [], window: { from: bars[bars.length - 1].date, to: bars[0].date, sessions: bars.length, required: bars.length } };
}

/** The 20-session dollar volume, as `dollarVolumeOf` answers it: the mean of close × volume, the signal night included. */
export function dollarVolume(bars = pullbackBars()) {
  const daily = bars.slice(0, 20).map((b) => b.close * b.volume);
  return { ok: true, value: daily.reduce((a, b) => a + b, 0) / daily.length, daily, window: { from: bars[19].date, to: bars[0].date, sessions: 20, required: 20 }, restated: [] };
}

// ── A SECOND ARITHMETIC, FOR THE TESTS' OWN EXPECTED FIGURES ─────────────────────────────────────────────────────
// Exact fractions of whole numbers, written here, so a test can work out what an answer should be instead of asking
// the rule again. It reads a number the way the rule's decimals do, as the shortest decimal JavaScript prints for it;
// every sum, product, comparison and division after that is its own.
const FORM = /^(-?)(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/;
/** A finite number as an exact fraction: its shortest decimal, digit by digit. */
export function ratio(x) {
  const [, sign, int, frac = '', exp = '0'] = FORM.exec(String(x));
  const e = Number(exp);
  return { n: BigInt(`${sign}${int}${frac}`) * (e > 0 ? 10n ** BigInt(e) : 1n), d: 10n ** BigInt(frac.length) * (e < 0 ? 10n ** BigInt(-e) : 1n) };
}
export const whole = (n, d = 1) => ({ n: BigInt(n), d: BigInt(d) });
export const plus = (a, b) => ({ n: a.n * b.d + b.n * a.d, d: a.d * b.d });
export const less = (a, b) => ({ n: a.n * b.d - b.n * a.d, d: a.d * b.d });
export const times = (a, b) => ({ n: a.n * b.n, d: a.d * b.d });
/** −1, 0 or 1 as a is below, equal to or above b. */
export const against = (a, b) => { const x = a.n * b.d - b.n * a.d; return x < 0n ? -1 : x > 0n ? 1 : 0; };
export const smaller = (a, b) => (against(a, b) <= 0 ? a : b);
export const notBelowZero = (a) => (a.n < 0n ? whole(0) : a);
/** The most whole micro-shares within `room` at `perShare` a share; zero when there is no room. */
export const microWithin = (room, perShare) => (room.n <= 0n ? 0n : (room.n * perShare.d * 1_000_000n) / (room.d * perShare.n));
/** The number nearest a fraction whose bottom is a power of ten (every fraction `ratio`, `plus`, `less` and `times` make). */
export const nearestNumber = (a) => Number(`${a.n}e-${String(a.d).length - 1}`);
/** Whole cents rounded down, and up, of `pct` hundredths of `cents`. */
export const centsDown = (cents, pct) => (BigInt(cents) * BigInt(pct)) / 100n;
export const centsUp = (cents, pct) => (BigInt(cents) * BigInt(pct) + 99n) / 100n;
/** The price paid at a mark: the mark × (1 + the cost), exactly, as the nearest number. */
export const pricePaid = (mark, fraction) => nearestNumber(times(ratio(mark), plus(whole(1), ratio(fraction))));

// ── THE KEPT SETUP, THROUGH THE SCAN'S OWN FUNCTIONS ─────────────────────────────────────────────────────────────
/** The low whose stop, under the pullback's rule, is exactly `stop`: the stop plus a quarter of the range. */
export const lowFor = (stop, atr) => nearestNumber(plus(ratio(stop), times(ratio(0.25), ratio(atr))));

/** The Chart view's own levels on a read of four figures. The three lows the touch read are each the low: the rule takes their lowest. */
export function pullbackLevels({ close, low, atr, high }) {
  return setupLevelsOf({
    session: SIGNAL,
    facts: { C: close, ATR: atr, swingHigh: high },
    pullbackLows: [{ date: SIGNAL, low }, { date: NIGHT_BEFORE, low }, { date: '2026-06-08', low }],
    checks: [{ id: 'pullback_touch', lhs: low }],
  });
}

/** The second family's levels, by the scan's own rule for it: the stop is the average less one range. */
export const averageLevels = ({ close, average, atr, high }) => averageLevelsFor({ answer: 'setup', entry: { facts: { C: close, SMA_slow: average, ATR: atr, swingHigh: high } } }).levels;

/**
 * The third family's levels (`ct1`, the Contrarian's failed breakdown), by the scan's own rule for it: the stop is the
 * signal night's low less a quarter of the range, and the target the 20-session average of closes when it is above the
 * close, else none.
 */
export const breakdownLevels = ({ close, low, atr, average }) => breakdownLevelsFor({ answer: 'setup', entry: { facts: { C: close, low, ATR: atr, SMA_fast: average } } }).levels;

/**
 * What made a family's rows, as the scan's own list of families says it today (`versions()`: its rule set with its
 * setup version, its levels rule): what a row of that family carries as `scan`. A family the scan does not have
 * carries a made-up record of none of them.
 */
export const scanOf = (family) => FAMILIES.find((f) => f.family === family)?.versions() ?? { version: 'fixture' };

/**
 * The scan's own names, as the scan's own files give them today: its families' ids in the order it lists them, the
 * levels rule each works its stop out by, and every family it has. For the row that compares the three reviewed
 * pairs the rule writes out with the scan's own of today. (Handed on from here: this file is one the scan's import guard
 * names; the rule's test files are not.)
 */
export const SCAN_NAMES = Object.freeze({
  ids: Object.freeze([FAMILY, DV1_FAMILY, CT1_FAMILY]),
  levelsRules: Object.freeze([LEVELS_RULE, AVERAGE_LEVELS_RULE, BREAKDOWN_LEVELS_RULE]),
  families: Object.freeze(FAMILIES.map((f) => f.family)),
});

/**
 * The scan's kept setup for a row with these levels (or with none, said by `levelsWhy`): its own `caseOf`. The row
 * says what made it as a row of its family does. THE LEVELS ARE THE CALLER'S: a test that hands one family's id
 * another family's levels makes a record the scan could not, and says so.
 */
export function setupOf(levels, { symbol = SYMBOL, family = 'tf1', levelsWhy = null, pattern = 'pullback_resume', signal = SIGNAL } = {}) {
  return caseOf({
    prior: null,
    row: {
      answer: 'setup', id: `${signal}_${symbol}_${family}`, symbol, session: signal, sectorId: null, sectorFund: null, scan: scanOf(family),
      pattern, patternsSatisfied: [pattern], entry: { checks: [] }, levels, levelsWhy, computedAt: null, reconstruction: true,
    },
  });
}

/** The scan's kept setup for the pullback. */
export function setupCase({ scale = 1, signal = SIGNAL } = {}) {
  return setupOf(pullbackLevels({ close: 100.4 * scale, low: 97.51 * scale, atr: 3.0564 * scale, high: 108.4 * scale }), { signal });
}

/**
 * A sizing input's setup made again on other figures, each left out staying the pullback's; the signal night's bar takes
 * the close, and the dollar volume is the bars' own again (where it was the bars' own before: a case that made it
 * something else keeps what it made).
 */
export function onLevels(input, { close = 100.4, stop = null, low = 97.51, atr = 3.0564, target = 108.4 } = {}) {
  input.setup = setupOf(pullbackLevels({ close, low: stop === null ? low : lowFor(stop, atr), atr, high: target }));
  const bars = input.prices?.fallWindow?.bars;
  const newest = bars?.[0];
  if (newest) { // a window with no bars has none to take it
    const wasTheBars = JSON.stringify(input.prices.dollarVolume) === JSON.stringify(dollarVolume(bars));
    Object.assign(newest, { open: close, close });
    if (wasTheBars) input.prices.dollarVolume = dollarVolume(bars);
  }
  return input;
}

/** An empty book of $100,000, valued on the signal night. */
export const emptyBook = (equityCents = 10_000_000) => ({ equityCents, freeCashCents: equityCents, marksSession: SIGNAL, positions: [] });

/** The one fill window, as a chosen plan's record names it (tradeSizing.js `FILL_WINDOW`; tradeSizingFill.test.js binds the two). */
export const WINDOW = '0900_central';

/**
 * A chosen plan's claim on cash in whole cents, by this file's own fractions: its shares at its planned price paid,
 * rounded up to the cent. Every chosen plan of a book says it (`reservedCents`), and the rule holds each one to it.
 */
export const claimOf = ({ shares, price }) => { const worth = times(ratio(shares), ratio(price)); return Number((worth.n * 100n + worth.d - 1n) / worth.d); };

const isCount = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;
/**
 * One position of a book, in a stock of its own (its id is its symbol) unless a symbol is given. A chosen plan says
 * which window it fills in (the worked example's entry session and the one window, unless others are given) and its
 * claim on cash (its shares at its price, unless another is given, or its shares or its price are no numbers).
 */
export const position = (id, fields = {}) => {
  const made = {
    id, symbol: id, state: 'open', shares: 75, stop: 96, price: 100, plannedLossPerShare: 8.8888, allowancePerShare: 4.8888,
    ...(fields.state === 'chosen' ? { entrySession: ENTRY, window: WINDOW } : {}),
    ...fields,
  };
  const claims = made.state === 'chosen' && !Object.hasOwn(fields, 'reservedCents') && isCount(made.shares) && isCount(made.price);
  return claims ? { ...made, reservedCents: claimOf(made) } : made;
};

/**
 * A book beside which a standard trade is cut by the planned-risk limit: `standard` positions of 75 shares bought at 100,
 * stop 96, each planning to lose 75 × 8.8888 = 666.66, and `low` of 37.5 shares each planning 333.33. Equity stays
 * 100,000: every position is marked at its cost.
 */
export function bookBeside({ standard = 0, low = 0 } = {}) {
  const positions = [
    ...Array.from({ length: standard }, (_, i) => position(`STD${i + 1}`)),
    ...Array.from({ length: low }, (_, i) => position(`LOW${i + 1}`, { shares: 37.5 })),
  ];
  const spentCents = standard * 750_000 + low * 375_000;
  return { equityCents: 10_000_000, freeCashCents: 10_000_000 - spentCents, marksSession: SIGNAL, positions };
}

/**
 * ASTRA'S EXAMPLE (23 Dec 2026, held as a test): four positions of 75 shares, bought at 100, stop 95, 3.80 of allowance
 * a share, now at 119. Marked equity 105,700: 70,000 of cash and 300 shares at 119.
 *   planned risk         300 × 8.80 = 2,640 against 3,171
 *   distance to stops    300 × 24 = 7,200 against 8,456
 *   joint stressed loss  300 × 27.80 = 8,340 against 8,456, so 116 is left for the next trade
 */
export function astraBook() {
  return {
    equityCents: 10_570_000,
    freeCashCents: 7_000_000,
    marksSession: SIGNAL,
    positions: ['A', 'B', 'C', 'D'].map((id) => position(id, { stop: 95, price: 119, plannedLossPerShare: 8.8, allowancePerShare: 3.8 })),
  };
}

/**
 * ASTRA'S EXAMPLE FOR ONE STOCK ACROSS THE BOOK (ruling 3, 23 Dec 2026): a $100,000 book with $10,000 held and $7,500
 * chosen in the setup's own stock. 20% is $20,000, so $2,500 is left, which at $100.5004 is 24.875522 shares.
 */
export function sameStockBook() {
  return {
    equityCents: 10_000_000,
    freeCashCents: 8_250_000,
    marksSession: SIGNAL,
    positions: [
      position('HELD', { symbol: SYMBOL, shares: 100 }),
      // a chosen plan's record is of the stock its id names (the scan's own id) and on the entry session its id gives
      // (question 25): another plan of the same night, which fills on the same entry session. Its last part tells it
      // from the setups the tests size beside this book. (Until Part 4 the id named the night before, with this entry
      // session: a record the rule now refuses.)
      position(`${SIGNAL}_${SYMBOL}_p1`, { symbol: SYMBOL, state: 'chosen', shares: 75 }),
    ],
  };
}

/**
 * Every input of one sizing, each call a fresh copy: the pullback, the standard option, an empty book, the mid tier.
 * On `SIGNAL` the next report is known, the day after the scheduled sale. On another signal night (see the top of the
 * file) no report date is known: a test that wants one hands it in.
 */
export function sizingInput({ scale = 1, volume = 1_000_000, signal = SIGNAL } = {}) {
  const bars = pullbackBars({ scale, volume, signal });
  return {
    setup: setupCase({ scale, signal }),
    option: 'standard',
    book: { ...emptyBook(), marksSession: signal },
    prices: { fallWindow: fallWindow(bars), fallWindowTrusted: true, dollarVolume: dollarVolume(bars) },
    cost: { tier: { ...TIERS.mid }, known: true },
    health: { state: 'not_checked', checkOwed: false },
    report: signal === SIGNAL ? { known: true, touches: DAY_AFTER_SALE } : { known: false },
  };
}

/** The pullback at a price so small, in a book so large, that the size is more whole micro-shares than a double holds. */
export function outOfRangeInput(largestEquityCents) {
  const input = sizingInput({ scale: 0.000002, volume: 100_000_000_000_000 });
  input.book = emptyBook(largestEquityCents);
  return input;
}

/**
 * The same at five times the price: a count a double does hold, but one the book's own conversion of a share count
 * (money.js `toMicroShares`) hands back as one micro-share more.
 */
export function notHandedBackInput(largestEquityCents) {
  const input = sizingInput({ scale: 0.00001, volume: 100_000_000_000_000 });
  input.book = emptyBook(largestEquityCents);
  return input;
}

/** The example with no cost and no fall, on round figures: close 100, stop 95, range 5, so a share plans to lose 10. */
export function roundInput() {
  const input = sizingInput();
  for (const bar of input.prices.fallWindow.bars) Object.assign(bar, { open: 100, high: 100, low: 100, close: 100 });
  input.prices.dollarVolume = dollarVolume(input.prices.fallWindow.bars);
  onLevels(input, { close: 100, stop: 95, atr: 5, target: 120 });
  input.cost = { tier: { capTier: 'mid', slippageBps: 0, spreadProxyBps: 0 }, known: true };
  return input;
}

/**
 * ASTRA'S THREE CASES ON THE PRICE PAID (23 Dec 2026): a small company, cost 0.20%, close $100, so the price paid is
 * $100.20; the pullback's range and bars. `stop` and `target` are the setup's own, made by the scan's rule. `atr` is
 * given where the pullback's range would put the low the stop is worked out from above the close: a stop a few cents
 * under the close needs a range to match, as the scan would have it.
 */
export function paidEdgeInput({ stop, target, atr }) {
  const input = onLevels(sizingInput(), { close: 100, stop, target, ...(atr === undefined ? {} : { atr }) });
  input.cost = { tier: { ...TIERS.small }, known: true };
  return input;
}

// ── THE FILL ─────────────────────────────────────────────────────────────────────────────────────────────────────
/**
 * The book the morning after a plan was chosen: the plan's own record in it (as `plannedPositionOf` made it), its claim
 * taken off free cash, and everything valued again on the entry session. Other fields of the book are as they were.
 */
export function reserved(book, plan, { marksSession = ENTRY } = {}) {
  return { ...book, marksSession, freeCashCents: book.freeCashCents - plan.reservedCents, positions: [...book.positions.map((p) => ({ ...p })), { ...plan }] };
}

/** One plan's fill at the one window, without its book: the choice's inputs again, and the fill's own. */
export function planAtFill(input, { window, price = input.setup.levels.close, openingShares = 5_000_000, session = ENTRY } = {}) {
  return {
    setup: input.setup,
    fill: { window, session, price, openingVolume: { ok: true, value: openingShares, session } },
    prices: input.prices, cost: input.cost, health: input.health, report: input.report,
  };
}

/**
 * ONE FIXTURE FOR EVERY "FOLLOW IT ONLY" REASON OF THE CHOICE: the smallest change to the worked example that gives
 * that reason and no other. `change` edits a fresh input in place. `byHand` marks a record the scan could not make;
 * `remakes` one whose change makes the whole setup again by the scan's functions (so it would undo an edit by hand).
 */
export const FOLLOW_ONLY_CASES = Object.freeze([
  { reason: 'setup_unreadable', name: 'a setup with no id', byHand: true, change: (a) => { delete a.setup.id; } },
  // the id of the scan's third family on the first family's record: its scan metadata and its levels rule are not that family's
  { reason: 'family_not_supported', name: 'a ct1 id on Trend Follower levels', byHand: true, change: (a) => { a.setup.id = `${SIGNAL}_${SYMBOL}_ct1`; } },
  { reason: 'option_unknown', name: 'an option nobody ruled', change: (a) => { a.option = 'medium'; } },
  { reason: 'no_levels', name: 'a breakout alone, which has no levels', remakes: true, change: (a) => { a.setup = setupOf(null, { levelsWhy: 'no_levels_rule_for_breakout' }); } },
  { reason: 'levels_unusable', name: 'levels whose average range is not a price', byHand: true, change: (a) => { a.setup.levels.atr = null; } },
  { reason: 'close_check_unknown', name: 'a setup with no close check', byHand: true, change: (a) => { delete a.setup.closeCheck; } },
  { reason: 'price_at_or_below_stop', name: 'a close check that failed at or below the stop', byHand: true, change: (a) => { a.setup.closeCheck = { passed: false, failed: ['at_or_below_stop'], tie: null }; } },
  { reason: 'no_target', name: 'no target: the 20-session high is already reached', remakes: true, change: (a) => { onLevels(a, { target: 100.4 }); } },
  { reason: 'price_at_or_above_target', name: 'a close check that failed at or above the target', byHand: true, change: (a) => { a.setup.closeCheck = { passed: false, failed: ['at_or_above_target'], tie: null }; } },
  { reason: 'target_nearer_than_stop', name: 'a target nearer the close than the stop', remakes: true, change: (a) => { onLevels(a, { target: 103.4 }); } },
  { reason: 'close_check_failed', name: 'a close check that failed on something this rule has no word for', byHand: true, change: (a) => { a.setup.closeCheck = { passed: false, failed: ['a_later_check'], tie: null }; } },
  { reason: 'stop_band_unknown', name: 'levels with no band reading', byHand: true, change: (a) => { a.setup.stopBand = null; } },
  { reason: 'stop_too_close', name: 'a stop 2.49% under the price paid', remakes: true, change: (a) => { onLevels(a, { stop: 98 }); } },
  { reason: 'stop_too_far', name: 'a stop 8.46% under the price paid', remakes: true, change: (a) => { onLevels(a, { stop: 92, target: 120 }); } },
  { reason: 'schedule_unknown', name: 'a night the calendar gives no entry session for', byHand: true, change: (a) => { a.setup.entrySession = null; a.setup.dueSession = null; a.setup.saleSessionIfDue = null; } },
  { reason: 'plan_health_unknown', name: 'a plan whose health nobody gave', change: (a) => { a.health = null; } },
  { reason: 'plan_strained', name: 'a plan a check found strained', change: (a) => { a.health = { state: 'strained', checkOwed: false }; } },
  { reason: 'plan_broken', name: 'a plan that ended as broken', change: (a) => { a.health = { state: 'broken', checkOwed: false }; } },
  { reason: 'report_unreadable', name: 'a report said to be known, with no date', change: (a) => { a.report = { known: true }; } },
  { reason: 'report_inside_hold', name: 'a company report on the due session, before the scheduled sale', change: (a) => { a.report = { known: true, touches: DUE }; } },
  { reason: 'cost_unknown', name: 'a stock with no company size, so no cost tier', change: (a) => { a.cost = { tier: { capTier: 'unknown', slippageBps: 5, spreadProxyBps: 15 }, known: false }; } },
  { reason: 'fall_unknown', name: 'a stock before its 61st kept session', change: (a) => { a.prices.fallWindow = { ok: false, reason: 'too_few_sessions', required: 61, available: 40, since: '2026-01-02' }; } },
  { reason: 'fall_window_stale', name: 'a 61-bar window that ends the night before', change: (a) => { a.prices.fallWindow.window.to = NIGHT_BEFORE; } },
  { reason: 'fall_window_not_trusted', name: 'a session of the 61 bars on the not-trusted list', change: (a) => { a.prices.fallWindowTrusted = false; } },
  { reason: 'daily_volume_unknown', name: 'a session with no usable volume', change: (a) => { a.prices.dollarVolume = { ok: false, reason: 'unusable_volume', dates: ['2026-06-03'], volumeReasons: ['zero'] }; } },
  { reason: 'daily_volume_stale', name: 'a dollar volume that ends the night before', change: (a) => { a.prices.dollarVolume.window.to = NIGHT_BEFORE; } },
  { reason: 'book_unknown', name: 'a book whose equity is not whole cents', change: (a) => { a.book.equityCents = 10_000_000.5; } },
  { reason: 'book_marks_stale', name: 'a book valued on the night before', change: (a) => { a.book.marksSession = NIGHT_BEFORE; } },
  { reason: 'book_position_unusable', name: 'a position with no stop', change: (a) => { a.book.positions = [position('NOSTOP', { stop: null })]; } },
  { reason: 'book_holds_this_setup', name: 'a book that already holds this setup\'s own plan', change: (a) => { a.book.positions = [position(`${SIGNAL}_${SYMBOL}_tf1`, { symbol: SYMBOL, state: 'chosen' })]; } },
  {
    reason: 'planned_loss_unknown',
    name: 'prices so large that the loss of a share is past what a number holds',
    remakes: true,
    // close 1e308, range 1.76e308, stop 1.4e308 less a quarter of it = 9.6e307: 4% under the close, target twice as far
    change: (a) => { a.setup = setupOf(pullbackLevels({ close: 1e308, low: 1.4e308, atr: 1.76e308, high: 1.2e308 })); },
  },
  { reason: 'no_room', name: 'a book three cents short of its planned-risk limit', change: (a) => { a.book = bookBeside({ standard: 4, low: 1 }); } },
]);
