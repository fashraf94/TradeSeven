// api/_utils/practiceField/__fixtures__/tradeSizingCases.js
//
// Beta task 6.2, session 1: the sizing rule's fixtures (tradeSizing.test.js, tradeSizing.properties.test.js).
//
// NO PRICE HERE IS REAL. The setup is the scan's own made-up pullback (api/_utils/setupScan/__fixtures__/scanBars.js),
// written again here by the same arithmetic, because a file outside the scan's folder may not import it until the
// scan's guard names the importer (session 2 adds that line and binds the two):
//   bar i, i = 0 the signal night: close 100.40 less 0.30 × i, high and low 1.50 either side, volume 1,000,000;
//   bar 2's low is 97.51 and bar 15's high 108.40.
// By hand, as that fixture's header works it: ATR 3.0564; stop 97.51 less 0.7641 = 96.7459; target 108.40; risk 3.6541;
// reward 8.00; the stop 3.64% under the close (inside 3% to 8%).
// And for the sizing: the worst fall from a close to the next low is bar 2's, 1 less 97.51 ÷ 99.50 = 2.00%; the
// 20-session average dollar volume is 97.55 × 1,000,000 = 97,550,000.
//
// THE KEPT SETUP is written by hand to the shape api/_utils/setupScan/case.js `caseOf` gives. Its entry, due and sale
// sessions are the ones the scan's own schedule gives for that signal night (19 Jun 2026 is a market holiday). The bars'
// dates are weekdays counted back from the signal night, holidays not left out: the sizing reads order and dates,
// never a calendar.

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
export function pullbackBars({ n = 61, scale = 1, volume = 1_000_000 } = {}) {
  const bars = sessionsBack(SIGNAL, n).map((date, i) => {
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

/** The scan's kept setup for the pullback. */
export function setupCase({ scale = 1 } = {}) {
  const close = 100.4 * scale;
  return {
    schemaVersion: 1,
    id: `${SIGNAL}_${SYMBOL}_tf1`,
    symbol: SYMBOL,
    signalSession: SIGNAL,
    group: SIGNAL,
    pattern: 'pullback_resume',
    levels: { rule: 'pullback-resume-levels/v0.1', close, low: 97.51 * scale, atr: 3.0564 * scale, stop: 96.7459 * scale, target: 108.4 * scale, risk: 3.6541 * scale, reward: 8 * scale, ratio: 8 / 3.6541 },
    levelsWhy: null,
    entrySession: ENTRY,
    dueSession: DUE,
    saleSessionIfDue: SALE,
    closeCheck: { passed: true, failed: [], tie: null },
    stopBand: { side: 'inside', distance: 3.6541 / 100.4, min: 0.03, max: 0.08, tie: null },
    earnings: { scheduled_as_of: null, scheduled_why: 'not_read_and_lost_for_good', actual_release: null, actual_why: 'not_read' },
    followed: null,
    notFollowedWhy: null,
    fillCheck: null,
    ending: null,
  };
}

/** An empty book of $100,000, valued on the signal night. */
export const emptyBook = (equityCents = 10_000_000) => ({ equityCents, freeCashCents: equityCents, marksSession: SIGNAL, positions: [] });

/** One position of a book. */
export const position = (id, fields = {}) => ({ id, symbol: id, state: 'open', shares: 75, stop: 96, price: 100, plannedLossPerShare: 8.8888, allowancePerShare: 4.8888, ...fields });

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

/** Every input of one sizing, each call a fresh copy: the pullback, the standard option, an empty book, the mid tier. */
export function sizingInput({ scale = 1, volume = 1_000_000 } = {}) {
  const bars = pullbackBars({ scale, volume });
  return {
    setup: setupCase({ scale }),
    option: 'standard',
    book: emptyBook(),
    prices: { fallWindow: fallWindow(bars), fallWindowTrusted: true, dollarVolume: dollarVolume(bars) },
    cost: { tier: { ...TIERS.mid }, known: true },
    health: { state: 'not_checked', checkOwed: false },
    report: { known: true, touches: DAY_AFTER_SALE },
  };
}

/** The pullback at a price so small, in a book so large, that the size is more whole micro-shares than a double holds. */
export function outOfRangeInput(largestEquityCents) {
  const input = sizingInput({ scale: 0.000002, volume: 100_000_000_000_000 });
  input.book = emptyBook(largestEquityCents);
  return input;
}

/**
 * The same at five times the price: 6,730,775,269.369661 shares, a count a double does hold, but one the book's own
 * conversion of a share count (money.js `toMicroShares`) hands back as one micro-share more.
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
  input.setup.levels = { ...input.setup.levels, close: 100, low: 96, atr: 5, stop: 95, target: 120, risk: 5, reward: 20, ratio: 4 };
  input.setup.stopBand = { side: 'inside', distance: 0.05, min: 0.03, max: 0.08, tie: null };
  input.cost = { tier: { capTier: 'mid', slippageBps: 0, spreadProxyBps: 0 }, known: true };
  return input;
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

/**
 * ONE FIXTURE FOR EVERY "FOLLOW IT ONLY" REASON: the smallest change to the worked example that gives that reason and no
 * other. `change` edits a fresh input in place.
 */
export const FOLLOW_ONLY_CASES = Object.freeze([
  { reason: 'setup_unreadable', name: 'a setup with no id', change: (a) => { delete a.setup.id; } },
  { reason: 'option_unknown', name: 'an option nobody ruled', change: (a) => { a.option = 'medium'; } },
  { reason: 'no_levels', name: 'a breakout alone, which has no levels', change: (a) => { a.setup.levels = null; a.setup.levelsWhy = 'breakout'; a.setup.closeCheck = { passed: null, failed: ['no_levels'], tie: null }; a.setup.stopBand = null; } },
  { reason: 'levels_unusable', name: 'levels whose average range is not a price', change: (a) => { a.setup.levels.atr = null; } },
  { reason: 'close_check_unknown', name: 'a setup with no close check', change: (a) => { delete a.setup.closeCheck; } },
  { reason: 'price_at_or_below_stop', name: 'a close at or below the stop', change: (a) => { a.setup.closeCheck = { passed: false, failed: ['at_or_below_stop'], tie: null }; } },
  { reason: 'no_target', name: 'no target: the 20-session high is already reached', change: (a) => { a.setup.levels.target = null; a.setup.closeCheck = { passed: false, failed: ['no_target'], tie: null }; } },
  { reason: 'price_at_or_above_target', name: 'a close at or above the target', change: (a) => { a.setup.closeCheck = { passed: false, failed: ['at_or_above_target'], tie: null }; } },
  { reason: 'target_nearer_than_stop', name: 'a target nearer than the stop', change: (a) => { a.setup.closeCheck = { passed: false, failed: ['under_1_to_1'], tie: null }; } },
  { reason: 'close_check_failed', name: 'a close check that failed on something this rule has no word for', change: (a) => { a.setup.closeCheck = { passed: false, failed: ['a_later_check'], tie: null }; } },
  { reason: 'stop_band_unknown', name: 'levels with no band reading', change: (a) => { a.setup.stopBand = null; } },
  { reason: 'stop_too_close', name: 'a stop nearer than 3%', change: (a) => { a.setup.stopBand = { side: 'below', distance: 0.0247, min: 0.03, max: 0.08, tie: null }; } },
  { reason: 'stop_too_far', name: 'a stop farther than 8%', change: (a) => { a.setup.stopBand = { side: 'above', distance: 0.0804, min: 0.03, max: 0.08, tie: null }; } },
  { reason: 'schedule_unknown', name: 'a night the calendar gives no entry session for', change: (a) => { a.setup.entrySession = null; a.setup.dueSession = null; a.setup.saleSessionIfDue = null; } },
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
  { reason: 'book_holds_this_setup', name: 'a book that already holds this setup\'s own plan', change: (a) => { a.book.positions = [position(`${SIGNAL}_${SYMBOL}_tf1`, { state: 'chosen' })]; } },
  {
    reason: 'planned_loss_unknown',
    name: 'prices so large that the loss of a share is past what a number holds',
    change: (a) => {
      a.setup.levels = { ...a.setup.levels, close: 1e308, low: 9.7e307, atr: 1.75e308, stop: 9.6e307, target: 1.2e308 };
      a.setup.stopBand = { ...a.setup.stopBand, distance: (1e308 - 9.6e307) / 1e308 };
    },
  },
  { reason: 'no_room', name: 'a book three cents short of its planned-risk limit', change: (a) => { a.book = bookBeside({ standard: 4, low: 1 }); } },
]);
