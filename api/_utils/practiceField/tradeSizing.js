// api/_utils/practiceField/tradeSizing.js
//
// Beta task 6.2, session 1: HOW MUCH PAPER MONEY A SETUP MAY TAKE, at the choice (the night before the entry), for one
// setup on a given book. PURE: no clock, no store, no network, no chance. It shows nothing to a player and moves no money.
// Nothing the app runs imports it yet (tradeSizing.test.js holds that); tasks 6.4 (the choice screen) and 7.1 (the
// players' books) call it. The check at the fill and several plans in one window are session 2.
//
// TWO ANSWERS, NEVER ONE (ruling 7): `setup` says whether there is a setup; `money` says whether it fits paper money.
//   money.answer   'sized'        a size is given
//                  'follow_only'  no size; `reasons` names every reason found, each once, in a fixed order, with the
//                                 input it speaks of. A check that needs an input another check found unusable is
//                                 not made: a window with no bars is not also called stale.
//                  'locked'       the option is not offered in this release (high)
//                  'not_asked'    the scan found no setup (`setup` is null)
//
// THE RULE (the founder's rulings of 22 Dec 2026; Astra's of 23 Dec 2026 on points A1 to A12):
//   entry E        the price paid: the signal close × (1 + the cost), the book's own price for a buy (A2)
//   loss a share L plannedLoss.js, as written: (E less stop) + ATR14 + E × g + the selling cost; g on the stand-in basis
//   budget         a share of MARKED EQUITY (A1): low 1/300, standard 2/300; high 3/300 is locked. Kept as a fraction (A12)
//   shares         the budget ÷ L, then reduced by every limit below, then rounded DOWN to six decimals, once.
//                  A size is only ever reduced, never raised to use a limit.
// THE LIMITS, each a ceiling in shares, in the fixed order `LIMIT_ORDER`:
//   budget               the option's planned loss
//   cash_kept_free       free cash less 10% of equity (the cash floor, rounded UP to the cent), at the price paid
//   planned_risk         3% of equity: Σ shares × the planned loss of a share fixed at admission, over every open
//                        position and every chosen plan, plus this trade (A3)
//   stop_distance        8% of equity: Σ shares × (price less stop, never below zero), plus this trade (A4). A MEASURE:
//                        reported and checked, never the limit named (the joint stressed loss is always at least as tight)
//   joint_stressed_loss  8% of equity: Σ shares × (distance to the stop + the allowance of a share), each share capped
//                        at its price; allowance = ATR14 + price paid × g + the selling cost (A5). PROVISIONAL: a stress
//                        rule, not a measured largest loss. No credit for spreading across stocks.
//   single_position      20% of equity for one setup, at the price paid (A6; the engine's own 35% cap is the book's)
//   daily_volume         0.1% of the 20-session average dollar volume, the signal night included (A10)
//   opening_volume       1% of the opening half hour: it cannot be known the night before, so it is listed and applied
//                        at the fill only (ruling 5), where it may only reduce
// The limit named as binding is the first in that order among those that give the smallest size; `bindingAll` lists
// every one that ties. When rising prices alone take the book over a limit, more risk is refused; nothing is sold.
// The sector cap, the position count and one idea per slot are the calling book's (A7), not this rule's.
//
// UNKNOWN IS FOLLOW IT ONLY (ruling 10): an input that is missing, stale or not trusted gives no size and is named.
// Nothing is filled in. Two things are STATED and never block: a plan check that is owed (ruling 9) and an unknown
// report date (A8). A known report inside the exposure, entry session through the scheduled sale, is Follow it only.
//
// THE BAND AND THE TARGET, AT THE CHOICE, ARE THE SCAN'S OWN ANSWERS on the signal close (ruling 6; exact at a tie):
// `setup.stopBand.side` and `setup.closeCheck`. A stop is never widened or moved to fit. `stop.forBook` is the distance
// to hand a book whose own check compares a raw number: the bound itself at a tie. Neither answer is worked out again
// here, and neither is judged on the price paid (the check at the fill is session 2). Each is believed only beside
// figures it could have been given on: a passed check has a close above the stop and under a target that is not
// plainly nearer than the stop; an "inside" band has the book's two bounds, this stop's own distance between them, and
// a tie only at a bound. A record that contradicts itself in one of those ways has no size.
//
// EXACT ARITHMETIC (ruling 11; A12). L is taken from plannedLoss.js as written, floating point, unrounded. Every
// number after it is read as the shortest decimal of its double and worked in whole numbers (evidenceValues.js);
// money limits come from the book's own functions in whole cents (money.js). No floating-point comparison decides a
// limit. The dollars an answer SHOWS are rounded by the engine's own rounder and are never compared again.
//
// THE BOOK IS AN INPUT, valued by the caller at one set of prices dated the signal night:
//   { equityCents, freeCashCents, marksSession, positions: [{ id, state: 'open' | 'chosen', shares, stop, price,
//     plannedLossPerShare, allowancePerShare }] }
// `freeCashCents` is cash no open position and no chosen plan has a claim on, never more than the equity. `price` is
// the current mark of an open position and the planned price paid of a chosen plan. `shares` is whole micro-shares
// (six decimals), as the book holds a count; the allowance is above zero and under the planned loss, as a fill makes
// them. A position that cannot be read is never skipped: the book has no size. The list must not hold this setup's own
// plan: the budget and the 20% for one setup would be handed out a second time, so that book has no size either.

import { PRACTICE_FIELD_SLOTS } from '../../../src/data/practiceFieldSlots.js';
import { roundUsd } from '../mandateRounding.js';
import { addDecimal, compareDecimal, multiplyDecimal, subtractDecimal, toDecimal, toNumber } from '../setupEvaluator/evidenceValues.js';
import { MIN_LEG_USD } from './constants.js';
import { costFractionOf, isCostTier } from './fills.js';
import { shareCeilCents, shareLimitCents, toMicroShares } from './money.js';
import { PLANNED_LOSS_VERSION, plannedLossOf, worstFallOf } from './plannedLoss.js';

/** The rule's name and version. Provisional: the joint stressed loss is a stress rule until an independent check. */
export const TRADE_SIZING_VERSION = 'trade-sizing/v0.1-provisional';

/** The three options: the share of marked equity a trade plans to lose, as an exact fraction. High is never offered. */
export const RISK_OPTIONS = Object.freeze({
  low: Object.freeze({ num: 1, den: 300, offered: true }),
  standard: Object.freeze({ num: 2, den: 300, offered: true }),
  high: Object.freeze({ num: 3, den: 300, offered: false }),
});

/** The idea book's slot a scan setup takes: its cap and its stop band are the short slot's. */
const SLOT = 'short';

/** The numbers of record, each a share of marked equity. The first three are the idea book's own slots. */
export const SIZING_SHARES = Object.freeze({
  cashKeptFree: PRACTICE_FIELD_SLOTS.B2_CASH_FLOOR_SHARE,
  singlePosition: PRACTICE_FIELD_SLOTS.B1_SLOT_CAP_SHARE[SLOT],
  stopDistance: PRACTICE_FIELD_SLOTS.B7_RISK_BUDGET_SHARE,
  plannedRisk: 0.03,
  jointStressedLoss: 0.08,
});

/** The order may take one dollar in this many of the stock's average daily dollar volume (0.1%), over this many sessions. */
export const DAILY_VOLUME_ONE_IN = 1000;
export const DAILY_VOLUME_SESSIONS = 20;

/** g's basis, always the stand-in (ruling 2): the worst fall from a close to the next session's low. */
export const FALL_BASIS = 'close_to_low';

/** The limits, in the order that names the binding one. */
export const LIMIT_ORDER = Object.freeze([
  'budget', 'cash_kept_free', 'planned_risk', 'stop_distance', 'joint_stressed_loss', 'single_position', 'daily_volume', 'opening_volume',
]);
/** The limit that is a measure: reported and checked, named as binding only if no limit ties with it. */
export const MEASURES = Object.freeze(['stop_distance']);
/** The limit that is applied at the fill only. */
export const FILL_ONLY_LIMITS = Object.freeze(['opening_volume']);

export const MONEY_ANSWERS = Object.freeze({ sized: 'sized', followOnly: 'follow_only', locked: 'locked', notAsked: 'not_asked' });

/** Why an option is locked. */
export const LOCKED_REASON = 'option_locked';

/** Every reason for Follow it only, in the order an answer lists them. */
export const FOLLOW_ONLY_REASONS = Object.freeze([
  'setup_unreadable',
  'option_unknown',
  'no_levels', 'levels_unusable',
  'close_check_unknown', 'price_at_or_below_stop', 'no_target', 'price_at_or_above_target', 'target_nearer_than_stop', 'close_check_failed',
  'stop_band_unknown', 'stop_too_close', 'stop_too_far',
  'schedule_unknown',
  'plan_health_unknown', 'plan_strained', 'plan_broken',
  'report_unreadable', 'report_inside_hold',
  'cost_unknown',
  'fall_unknown', 'fall_window_stale', 'fall_window_not_trusted',
  'daily_volume_unknown', 'daily_volume_stale',
  'book_unknown', 'book_marks_stale', 'book_position_unusable', 'book_holds_this_setup',
  'planned_loss_unknown',
  'no_room', 'size_out_of_range',
]);

/** What an answer states without refusing. */
export const STATED = Object.freeze(['plan_check_owed', 'report_date_unknown']);

/** A plan's health, as the plan check names it (api/_utils/planChecks/model.js; tradeSizing.test.js binds the two). */
export const PLAN_HEALTH = Object.freeze(['not_checked', 'holding', 'strained', 'broken']);
const HEALTH_REFUSALS = Object.freeze({ strained: 'plan_strained', broken: 'plan_broken' });

/** The scan's close check, in this rule's words. */
const CLOSE_CHECK_REASONS = Object.freeze({
  no_levels: 'no_levels',
  at_or_below_stop: 'price_at_or_below_stop',
  no_target: 'no_target',
  at_or_above_target: 'price_at_or_above_target',
  under_1_to_1: 'target_nearer_than_stop',
});
const BAND_REASONS = Object.freeze({ below: 'stop_too_close', above: 'stop_too_far' });

export const POSITION_STATES = Object.freeze(['open', 'chosen']);

/** The largest equity, in cents, for which the book's cent limits (money.js) are exact: its product with a million stays a whole number a double holds. */
export const EXACT_EQUITY_CENTS = 9_007_199_254;

const SESSION_FORM = /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/;
const MONTH_DAYS = Object.freeze([31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]);
const isLeapYear = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
/** The last day its month has in its year, worked from the digits: this file reads no clock and no calendar. */
const lastDayOf = (v) => (v.slice(5, 7) === '02' && !isLeapYear(Number(v.slice(0, 4))) ? 28 : MONTH_DAYS[Number(v.slice(5, 7)) - 1]);
/** A session is a date the calendar has, written YYYY-MM-DD. Whether the market was open that day is the caller's to know. */
const isSession = (v) => typeof v === 'string' && SESSION_FORM.test(v) && Number(v.slice(8)) <= lastDayOf(v);
const isWord = (v) => typeof v === 'string' && v.length > 0;
const isPrice = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;
const isAmount = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const isObject = (v) => v !== null && typeof v === 'object';
/**
 * How far two readings of one figure may sit apart and still be taken for one number: one part in a billion. That is
 * far wider than the last digits of a double and far narrower than any step a price or a band takes. It decides only
 * whether a stored figure is believed, never a limit.
 */
const HAIR = 1e-9;
const near = (a, b) => Math.abs(a - b) <= HAIR;

// ── exact decimals ───────────────────────────────────────────────────────────────────────────────────────────────
const D = toDecimal;
const ZERO = D(0);
const dollarsOfCents = (cents) => ({ m: BigInt(cents), e: -2 });
const sharesOfMicro = (micro) => ({ m: BigInt(micro), e: -6 });
const least = (a, b) => (compareDecimal(a, b) <= 0 ? a : b);
const neverBelowZero = (a) => (a.m < 0n ? ZERO : a);
const tenTo = (k) => 10n ** BigInt(k);
/** Dollars to show: the engine's own rounder on the nearest double. Never compared again. */
const usdOf = (d) => roundUsd(toNumber(d));
/** A share count to show: the six-decimal value of whole micro-shares. */
const sharesNumberOf = (micro) => Number(`${micro}e-6`);

/**
 * THE ONE ROUNDING OF A SHARE COUNT, AND IT IS DOWN: the most whole micro-shares whose cost, at `perShare` dollars a
 * share, stays within `room` × num ÷ den dollars. Whole-number division of non-negative numbers drops the remainder.
 */
function microSharesWithin(room, perShare, num = 1n, den = 1n) {
  if (room.m <= 0n) return 0n;
  const k = room.e - perShare.e + 6;
  const top = room.m * num * (k >= 0 ? tenTo(k) : 1n);
  const bottom = perShare.m * den * (k < 0 ? tenTo(-k) : 1n);
  return top / bottom;
}

const reasonOf = (code, detail = {}) => ({ code, ...detail });

/** A reason list that holds each code once and hands it back in the fixed order. */
function reasonList() {
  const held = new Map();
  return {
    add(code, detail) { if (!held.has(code)) held.set(code, reasonOf(code, detail)); },
    get size() { return held.size; },
    inOrder: () => FOLLOW_ONLY_REASONS.filter((code) => held.has(code)).map((code) => held.get(code)),
  };
}

/** The answer's fields, every one present in every answer; null where it is not known or not worked out. */
const blankAnswer = () => ({
  version: TRADE_SIZING_VERSION,
  plannedLossVersion: PLANNED_LOSS_VERSION,
  at: 'choice',
  setup: { found: false, id: null, symbol: null, session: null, family: null },
  money: { answer: MONEY_ANSWERS.notAsked, reasons: [] },
  option: null,
  entry: null,
  stop: null,
  target: null,
  perShare: null,
  size: null,
  limits: null,
  binding: null,
  bindingAll: [],
  stated: [],
  inputs: null,
});

/** The family is the suffix of the scan's id: `{session}_{symbol}_{family}`. */
function familyOf(setup) {
  if (!isWord(setup.id) || !isWord(setup.symbol) || !isSession(setup.signalSession)) return null;
  const prefix = `${setup.signalSession}_${setup.symbol}_`;
  return setup.id.startsWith(prefix) && setup.id.length > prefix.length ? setup.id.slice(prefix.length) : null;
}

/** The setup's levels, or null with why they cannot be used. */
function levelsOf(setup, reasons) {
  if (!isObject(setup.levels)) { reasons.add('no_levels', { input: 'setup.levels' }); return null; }
  const { close, stop, atr, target } = setup.levels;
  // Only that each is a price. Where the close stands against the stop and the target is the scan's own exact check
  // (closeCheckOf). A check that says it passed is believed only beside levels it could have passed on: the scan
  // passes a close that is above the stop and under a target, and the order of two doubles is exact.
  const fields = [['close', close], ['stop', stop], ['atr', atr]].filter(([, v]) => !isPrice(v)).map(([name]) => name);
  const passed = setup.closeCheck?.passed === true;
  if (passed && isPrice(stop) && isPrice(close) && !(stop < close)) fields.push('stop');
  if (passed && (!isPrice(target) || (isPrice(close) && !(close < target)))) fields.push('target');
  // Nor does the scan pass a target nearer than the stop (ruling 8). Its own check is exact on the stop its rule works
  // out; this one reads the stop as stored, so it allows a hair of the close and refuses a target plainly nearer.
  if (passed && fields.length === 0 && target - close < close - stop - HAIR * close) fields.push('target');
  if (fields.length > 0) { reasons.add('levels_unusable', { input: 'setup.levels', fields }); return null; }
  return setup.levels;
}

/** Ruling 8, by the scan's own close check: no target, or a target nearer than the stop, takes no money. */
function closeCheckOf(setup, reasons) {
  const check = setup.closeCheck;
  if (!isObject(check) || !Array.isArray(check.failed) || (check.passed !== true && check.passed !== false && check.passed !== null)) {
    reasons.add('close_check_unknown', { input: 'setup.closeCheck' });
    return 'unknown';
  }
  if (check.passed === true && check.failed.length === 0) return 'passed';
  const known = check.failed.filter((code) => typeof code === 'string' && Object.hasOwn(CLOSE_CHECK_REASONS, code));
  for (const code of known) reasons.add(CLOSE_CHECK_REASONS[code], { input: 'setup.closeCheck' });
  if (known.length < check.failed.length || check.failed.length === 0) {
    reasons.add('close_check_failed', { input: 'setup.closeCheck', failed: check.failed.map((code) => (typeof code === 'string' ? code : 'not_a_word')).sort() });
  }
  return 'failed';
}

/** Ruling 6, by the scan's own side: outside the band is Follow it only, saying which side. */
function bandOf(setup, levels, reasons) {
  const band = setup.stopBand;
  const said = isObject(band) && typeof band.side === 'string' ? band.side : null;
  const side = said === 'inside' || Object.hasOwn(BAND_REASONS, said ?? '') ? said : null;
  // A setup with no levels has no band to read: that is said once, as no levels.
  if (side === null && isObject(setup.levels)) reasons.add('stop_band_unknown', { input: 'setup.stopBand', because: 'side_missing' });
  if (side !== null && side !== 'inside') reasons.add(BAND_REASONS[side], { input: 'setup.stopBand', min: band.min ?? null, max: band.max ?? null });
  if (levels === null && side === null) return null;
  const at = isObject(band?.tie) && Array.isArray(band.tie.at) ? band.tie.at.filter((word) => typeof word === 'string') : [];
  const { min, max } = PRACTICE_FIELD_SLOTS.B5_LINE_DISTANCE[SLOT];
  const shown = isObject(band) && isAmount(band.distance) ? band.distance : null;
  // What a book that compares a raw number is handed: the bound itself at a tie, and never a figure the last digit
  // put on the wrong side of a band the scan's exact answer placed it inside.
  let forBook = null;
  if (side === 'inside') {
    // An answer of "inside" is believed only with its own figures beside it: the band's two bounds are the book's, and
    // the distance is this stop's distance from this close, inside those bounds. A hair is the last digits of a double.
    const because = band.min !== min || band.max !== max ? 'bounds_differ'
      : shown === null ? 'distance_missing'
        : shown < min - HAIR || shown > max + HAIR ? 'distance_outside'
          : levels !== null && !near(shown, (levels.close - levels.stop) / levels.close) ? 'distance_not_this_stop'
            // A tie is said of a distance at that bound. The word beside any other distance is not believed.
            : (at.includes('band_min') && !near(shown, min)) || (at.includes('band_max') && !near(shown, max)) ? 'tie_not_at_bound' : null;
    if (because !== null) reasons.add('stop_band_unknown', { input: 'setup.stopBand', because });
    // A book is handed a distance only when it was compared with this stop's own: with no usable levels, none.
    else if (levels !== null) forBook = at.includes('band_min') || shown < min ? min : at.includes('band_max') || shown > max ? max : shown;
  }
  return { price: levels?.stop ?? null, distance: shown, side, forBook, tie: isObject(band?.tie) ? { at: [...at], agrees: band.tie.agrees ?? null } : null };
}

/** The setup's three sessions, each after the one before (the scan sells on a session after the entry), or null. */
function scheduleOf(setup, reasons) {
  const { signalSession: signal, entrySession: entry, saleSessionIfDue: sale } = setup;
  if (isSession(signal) && isSession(entry) && isSession(sale) && signal < entry && entry < sale) return { signal, entry, sale };
  reasons.add('schedule_unknown', { input: 'setup.entrySession' });
  return null;
}

/** Ruling 9: strained or broken takes no new money; not checked yet passes; a check that is owed is stated. */
function healthOf(health, reasons, stated) {
  const state = isObject(health) && typeof health.state === 'string' && PLAN_HEALTH.includes(health.state) ? health.state : null;
  if (state === null) reasons.add('plan_health_unknown', { input: 'health.state' });
  else if (Object.hasOwn(HEALTH_REFUSALS, state)) reasons.add(HEALTH_REFUSALS[state], { input: 'health.state' });
  // Whether a check is owed is said with true or false, or not said at all. Any other word is not read as "not owed".
  const owed = isObject(health) ? health.checkOwed : undefined;
  if (owed === true) stated.push('plan_check_owed');
  else if (owed !== false && owed !== undefined) reasons.add('plan_health_unknown', { input: 'health.checkOwed' });
}

/**
 * A8: an unknown report date is stated; a known one inside the exposure, entry through the scheduled sale, refuses.
 * Unknown is said by leaving the report out or by `known: false`. A report said to be known whose date cannot be read,
 * or one that does not say whether it is known, is not taken for unknown: no size.
 */
function reportOf(report, schedule, reasons, stated) {
  if (report === null || report === undefined || (isObject(report) && report.known === false)) { stated.push('report_date_unknown'); return; }
  if (!isObject(report) || report.known !== true || !isSession(report.touches)) { reasons.add('report_unreadable', { input: 'report' }); return; }
  if (schedule !== null && schedule.entry <= report.touches && report.touches <= schedule.sale) {
    reasons.add('report_inside_hold', { input: 'report.touches', touches: report.touches, from: schedule.entry, through: schedule.sale });
  }
}

/** The cost as a share of the price, by the book's own function, or null. An unknown tier is never the widest. */
function costOf(cost, reasons) {
  const fraction = isObject(cost) && cost.known === true && isCostTier(cost.tier) ? costFractionOf(cost.tier) : null;
  if (fraction !== null && isAmount(fraction) && fraction < 1) return fraction;
  reasons.add('cost_unknown', { input: 'cost' });
  return null;
}

/** g over the last 60 completed sessions, on the stand-in basis, from the 61 bars ending on the signal night. */
function fallOf(prices, session, reasons) {
  const w = prices?.fallWindow;
  if (!isObject(w) || w.ok !== true || !Array.isArray(w.bars)) {
    reasons.add('fall_unknown', { input: 'prices.fallWindow', because: typeof w?.reason === 'string' ? w.reason : 'window_missing' });
    return null;
  }
  // The caller says whether a session of the window is on the nights' not-trusted list. Saying nothing is not "trusted".
  if (prices.fallWindowTrusted !== true) reasons.add('fall_window_not_trusted', { input: 'prices.fallWindowTrusted', because: prices.fallWindowTrusted === false ? 'said_not_trusted' : 'not_said' });
  // Every bar is one dated session, newest first, none twice: a window that repeats a session is a shorter window.
  if (![...w.bars].every((bar, i) => isObject(bar) && isSession(bar.date) && (i === 0 || bar.date < w.bars[i - 1].date))) {
    reasons.add('fall_unknown', { input: 'prices.fallWindow', because: 'sessions_not_in_order' });
    return null;
  }
  if (session === null || w.window?.to !== session || w.bars[0]?.date !== session) {
    reasons.add('fall_window_stale', { input: 'prices.fallWindow', to: isSession(w.window?.to) ? w.window.to : null, newest: w.bars[0]?.date ?? null });
    return null;
  }
  const fall = worstFallOf({ basis: FALL_BASIS, bars: w.bars });
  if (fall.ok) return { fall, window: { from: w.bars[fall.sessions].date, to: w.bars[0].date } };
  reasons.add('fall_unknown', { input: 'prices.fallWindow', because: fall.reason });
  return null;
}

/** The 20-session average dollar volume, the signal night included, as task 5.1's fact answers it. */
function dollarVolumeOf(prices, session, reasons) {
  const v = prices?.dollarVolume;
  if (!isObject(v) || v.ok !== true || !isPrice(v.value) || v.window?.sessions !== DAILY_VOLUME_SESSIONS) {
    const because = typeof v?.reason === 'string' ? v.reason : v?.ok === true && isPrice(v.value) ? 'not_twenty_sessions' : 'fact_missing';
    reasons.add('daily_volume_unknown', { input: 'prices.dollarVolume', because });
    return null;
  }
  if (session === null || v.window.to !== session) { reasons.add('daily_volume_stale', { input: 'prices.dollarVolume', to: v.window.to ?? null }); return null; }
  return { value: v.value, from: v.window.from ?? null, to: v.window.to };
}

/** One position of the book as exact decimals, or null when any field cannot be used. */
function positionOf(p) {
  if (!isObject(p) || !POSITION_STATES.includes(p.state)) return null;
  if (!isPrice(p.shares) || !isPrice(p.stop) || !isPrice(p.price) || !isPrice(p.plannedLossPerShare) || !isPrice(p.allowancePerShare)) return null;
  const micro = toMicroShares(p.shares);
  // A share count is whole micro-shares, as the book holds it. One with more decimals, a count under one micro-share
  // among them, is not rounded to fit: unusable.
  if (!Number.isSafeInteger(micro) || sharesNumberOf(micro) !== p.shares) return null;
  const exact = { micro: BigInt(micro), stop: D(p.stop), price: D(p.price), plannedLoss: D(p.plannedLossPerShare), allowance: D(p.allowancePerShare) };
  // The planned loss of a share is its distance to the stop when bought, which is above zero, plus its allowance. A
  // record whose allowance is not under its planned loss is not one this rule or a fill made: unusable.
  return compareDecimal(exact.allowance, exact.plannedLoss) < 0 ? exact : null;
}

/** The book, with what its positions already use of each joint limit, or null. A position is never skipped. */
function bookOf(book, session, setupId, reasons) {
  if (!isObject(book)) { reasons.add('book_unknown', { input: 'book', because: 'book_missing' }); return null; }
  const wrong = [];
  if (!Number.isSafeInteger(book.equityCents) || book.equityCents < 0 || book.equityCents > EXACT_EQUITY_CENTS) wrong.push('equityCents');
  // Free cash is part of equity: more of it than the whole book is worth is not a book this rule can read.
  if (!Number.isSafeInteger(book.freeCashCents) || (Number.isSafeInteger(book.equityCents) && book.freeCashCents > book.equityCents)) wrong.push('freeCashCents');
  if (!Array.isArray(book.positions)) wrong.push('positions');
  // The budget and the 20% for one setup are worked for a setup the book does not hold yet. A book that already holds
  // this setup's own plan would be handed both a second time: no size, said.
  if (Array.isArray(book.positions) && typeof setupId === 'string' && book.positions.some((p) => isObject(p) && p.id === setupId)) {
    reasons.add('book_holds_this_setup', { input: 'book.positions', id: setupId });
  }
  if (wrong.length > 0) reasons.add('book_unknown', { input: 'book', because: 'fields', fields: wrong });
  if (session === null || book.marksSession !== session) reasons.add('book_marks_stale', { input: 'book.marksSession', marksSession: isSession(book.marksSession) ? book.marksSession : null });

  // The positions are read whatever else is wrong with the book, so each thing wrong is named.
  const used = { plannedRisk: ZERO, stopDistance: ZERO, jointStressedLoss: ZERO };
  const seen = new Set();
  const unusable = new Set();
  let unnamed = 0;
  for (const p of Array.isArray(book.positions) ? book.positions : []) {
    const id = isObject(p) && typeof p.id === 'string' && p.id.length > 0 ? p.id : null;
    const exact = positionOf(p);
    if (id === null) { unnamed += 1; continue; }
    if (exact === null || seen.has(id)) { unusable.add(id); continue; }
    seen.add(id);
    const times = (perShare) => ({ m: exact.micro * perShare.m, e: perShare.e - 6 });
    const distance = neverBelowZero(subtractDecimal(exact.price, exact.stop));
    used.plannedRisk = addDecimal(used.plannedRisk, times(exact.plannedLoss));
    used.stopDistance = addDecimal(used.stopDistance, times(distance));
    // Each share's stressed loss is capped at its price; a position below its stop keeps its allowance.
    used.jointStressedLoss = addDecimal(used.jointStressedLoss, times(least(addDecimal(distance, exact.allowance), exact.price)));
  }
  if (unnamed > 0 || unusable.size > 0) reasons.add('book_position_unusable', { input: 'book.positions', ids: [...unusable].sort(), unnamed });
  if (wrong.length > 0 || unnamed > 0 || unusable.size > 0) return null;
  return { equityCents: book.equityCents, freeCashCents: book.freeCashCents, marksSession: isSession(book.marksSession) ? book.marksSession : null, positions: book.positions.length, used };
}

/**
 * Every limit's ceiling, in the fixed order. `room` is what the limit leaves in dollars and `perShare` what one share
 * takes of it; the ceiling is room ÷ perShare in whole micro-shares, rounded down.
 */
function limitsOf({ option, book, paid, stop, lossPerShare, allowance, dollarVolume }) {
  const equity = book.equityCents;
  const toStop = subtractDecimal(paid, stop);
  const stressed = least(addDecimal(toStop, allowance), paid);
  const shareOf = (share) => dollarsOfCents(shareLimitCents(equity, share));
  const rows = {
    budget: { limit: dollarsOfCents(equity), used: ZERO, perShare: lossPerShare, num: BigInt(option.num), den: BigInt(option.den) },
    cash_kept_free: { limit: dollarsOfCents(book.freeCashCents - shareCeilCents(equity, SIZING_SHARES.cashKeptFree)), used: ZERO, perShare: paid },
    planned_risk: { limit: shareOf(SIZING_SHARES.plannedRisk), used: book.used.plannedRisk, perShare: lossPerShare },
    stop_distance: { limit: shareOf(SIZING_SHARES.stopDistance), used: book.used.stopDistance, perShare: toStop },
    joint_stressed_loss: { limit: shareOf(SIZING_SHARES.jointStressedLoss), used: book.used.jointStressedLoss, perShare: stressed },
    single_position: { limit: shareOf(SIZING_SHARES.singlePosition), used: ZERO, perShare: paid },
    daily_volume: { limit: D(dollarVolume), used: ZERO, perShare: paid, den: BigInt(DAILY_VOLUME_ONE_IN) },
  };
  return LIMIT_ORDER.map((id) => {
    const role = MEASURES.includes(id) ? 'measure' : 'limit';
    if (FILL_ONLY_LIMITS.includes(id)) return { id, role, appliesAt: 'fill', micro: null, shares: null, usd: null, limitUsd: null, usedUsd: null, roomUsd: null, perShareUsd: null };
    const { limit, used, perShare, num = 1n, den = 1n } = rows[id];
    const room = subtractDecimal(limit, used);
    const micro = microSharesWithin(room, perShare, num, den);
    // The budget's and the daily volume's dollars are a fraction of their base: shown as the engine's rounder gives them.
    const scale = (d) => roundUsd((toNumber(d) * Number(num)) / Number(den));
    // `usd` is the position the ceiling allows, at the price paid; the three after it are in the limit's own dollars
    // (dollars of loss for the budget and the three joint limits, dollars of position for the others).
    return {
      id, role, appliesAt: 'choice', micro, shares: sharesNumberOf(micro), usd: usdOf(multiplyDecimal(sharesOfMicro(micro), paid)),
      limitUsd: scale(limit), usedUsd: usdOf(used), roomUsd: scale(room), perShareUsd: toNumber(perShare),
    };
  });
}

/** The answer's own form of a limit: the whole micro-shares as a number where a double holds them. */
const shownLimit = ({ micro, ...rest }) => ({ ...rest, microShares: micro !== null && micro <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(micro) : null });

/**
 * How much paper money one setup may take on a given book, at the choice.
 *
 * @param {object} a
 * @param {object|null} a.setup   the scan's kept setup (api/_utils/setupScan/case.js `caseOf`), or null when it found none
 * @param {'low'|'standard'|'high'} a.option
 * @param {object} a.book         see the header: equity and free cash in whole cents, the marks' session, every position
 * @param {object} a.prices
 * @param {object} a.prices.fallWindow         api/_utils/dailyBars/facts.js `windowOf(history, signalNight, 61, nights)`
 * @param {boolean} a.prices.fallWindowTrusted true when no session of that window is on the nights' not-trusted list
 * @param {object} a.prices.dollarVolume       api/_utils/dailyBars/facts.js `dollarVolumeOf(history, signalNight, nights)`
 * @param {{ tier: object, known: boolean }} a.cost  fills.js `resolvedCostTier(symbol, snapshot)`
 * @param {{ state: string, checkOwed?: boolean }} a.health  the plan's health (the plan check's four states)
 * @param {{ known: boolean, touches?: string }} [a.report]  the session the next company report touches, when known
 * @returns {object} the answer: see `blankAnswer` for its fields, the header for their meaning
 */
export function sizeTradeOf(asked) {
  const { setup = null, option = null, book = null, prices = null, cost = null, health = null, report = null } = isObject(asked) ? asked : {};
  const answer = blankAnswer();
  // No setup is said with null (or by leaving it out). Anything else that is not the scan's kept setup is a setup this
  // rule cannot read: there is one, and it takes no money.
  if (setup === null) return answer;
  if (!isObject(setup)) {
    answer.setup = { ...answer.setup, found: true };
    answer.money = { answer: MONEY_ANSWERS.followOnly, reasons: [reasonOf('setup_unreadable', { input: 'setup', fields: ['setup'] })] };
    return answer;
  }
  const session = isSession(setup.signalSession) ? setup.signalSession : null;
  const named = { id: isWord(setup.id) ? setup.id : null, symbol: isWord(setup.symbol) ? setup.symbol : null };
  answer.setup = { found: true, ...named, session, family: familyOf(setup) };

  const chosen = typeof option === 'string' && Object.hasOwn(RISK_OPTIONS, option) ? RISK_OPTIONS[option] : null;
  if (chosen !== null) answer.option = { id: option, share: { num: chosen.num, den: chosen.den }, budgetUsd: null };
  if (chosen !== null && !chosen.offered) {
    answer.money = { answer: MONEY_ANSWERS.locked, reasons: [reasonOf(LOCKED_REASON, { option, because: 'not_offered_in_this_release' })] };
    return answer;
  }

  const reasons = reasonList();
  const stated = [];
  // A setup with no name cannot be told from another in the book, and its record could not be read back.
  const nameless = Object.keys(named).filter((field) => named[field] === null);
  if (nameless.length > 0) reasons.add('setup_unreadable', { input: 'setup', fields: nameless });
  if (chosen === null) reasons.add('option_unknown', { input: 'option' });
  const levels = levelsOf(setup, reasons);
  const check = closeCheckOf(setup, reasons);
  answer.stop = bandOf(setup, levels, reasons);
  answer.target = { price: levels?.target ?? null, check };
  const schedule = scheduleOf(setup, reasons);
  healthOf(health, reasons, stated);
  reportOf(report, schedule, reasons, stated);
  const fraction = costOf(cost, reasons);
  const fallen = fallOf(prices, session, reasons);
  const volume = dollarVolumeOf(prices, session, reasons);
  const held = bookOf(book, session, named.id, reasons);
  answer.stated = STATED.filter((s) => stated.includes(s));
  answer.inputs = {
    book: held === null ? null : { equityUsd: usdOf(dollarsOfCents(held.equityCents)), freeCashUsd: usdOf(dollarsOfCents(held.freeCashCents)), marksSession: held.marksSession, positions: held.positions },
    dollarVolume: volume,
    bars: fallen?.window ?? null,
  };
  if (chosen !== null && held !== null) answer.option.budgetUsd = roundUsd((toNumber(dollarsOfCents(held.equityCents)) * chosen.num) / chosen.den);

  // The price paid is the book's own price for a buy: the mark × (1 + the cost).
  let paidNumber = levels !== null && fraction !== null ? levels.close * (1 + fraction) : null;
  // A price too large for a double to hold its price paid, or its loss of a share, has no size.
  if (paidNumber !== null && !isPrice(paidNumber)) { reasons.add('planned_loss_unknown', { input: 'setup.levels', because: 'price_paid_not_a_number' }); paidNumber = null; }
  if (paidNumber !== null) answer.entry = { price: paidNumber, mark: levels.close, basis: 'signal_close', session: schedule?.entry ?? null, costFraction: fraction };
  let plan = null;
  if (paidNumber !== null && fallen !== null) {
    plan = plannedLossOf({ entry: paidNumber, stop: levels.stop, atr14: levels.atr, fall: fallen.fall, costFraction: fraction });
    // The loss of a share is the sum of its parts, so it is a number only when each part is.
    const because = !plan.ok ? plan.reason : !Number.isFinite(plan.perShare) ? 'loss_not_a_number' : null;
    if (because !== null) { reasons.add('planned_loss_unknown', { input: 'setup.levels', because }); plan = null; }
  }
  // The allowance below the stop, from the rule's own three parts as written. Its shown number is the one worked with,
  // so a book that stores it gets the same figure back.
  const allowanceNumber = plan === null ? null : toNumber(addDecimal(addDecimal(D(plan.parts.atr14), D(plan.parts.overnight)), D(plan.parts.cost)));
  if (plan !== null) {
    answer.perShare = {
      usd: plan.perShare, parts: { ...plan.parts }, allowance: allowanceNumber,
      fall: { basis: fallen.fall.basis, value: fallen.fall.value, date: fallen.fall.date, sessions: fallen.fall.sessions },
      costTier: cost.tier.capTier, costFraction: fraction,
    };
  }

  const refuse = () => { answer.money = { answer: MONEY_ANSWERS.followOnly, reasons: reasons.inOrder() }; return answer; };
  // No ceiling is worked out for a setup any check refused, or with any input unknown: no size is ever given there.
  if (reasons.size > 0) return refuse();

  const paid = D(paidNumber);
  const lossPerShare = D(plan.perShare);
  const stop = D(levels.stop);
  const limits = limitsOf({ option: chosen, book: held, paid, stop, lossPerShare, allowance: D(allowanceNumber), dollarVolume: volume.value });
  const atChoice = limits.filter((l) => l.micro !== null);
  const micro = atChoice.reduce((min, l) => (l.micro < min ? l.micro : min), atChoice[0].micro);
  const tied = atChoice.filter((l) => l.micro === micro);
  answer.limits = limits.map(shownLimit);
  answer.bindingAll = tied.map((l) => l.id);
  answer.binding = (tied.find((l) => l.role === 'limit') ?? tied[0]).id;

  const shares = sharesOfMicro(micro);
  const usd = multiplyDecimal(shares, paid);
  if (compareDecimal(usd, D(MIN_LEG_USD)) < 0) { reasons.add('no_room', { limit: answer.binding, limits: [...answer.bindingAll] }); return refuse(); }
  // The size of record is whole micro-shares, and the book reads a share count back through its own conversion. A
  // count that a number cannot hold, or that the conversion would not hand back exactly, is not given.
  if (micro > BigInt(Number.MAX_SAFE_INTEGER) || toMicroShares(sharesNumberOf(micro)) !== Number(micro)) {
    reasons.add('size_out_of_range', { limit: answer.binding });
    return refuse();
  }
  const toStop = subtractDecimal(paid, stop);
  answer.size = {
    shares: sharesNumberOf(micro),
    microShares: Number(micro),
    usd: usdOf(usd),
    plannedLossUsd: usdOf(multiplyDecimal(shares, lossPerShare)),
    toStopUsd: usdOf(multiplyDecimal(shares, toStop)),
    stressedLossUsd: usdOf(multiplyDecimal(shares, least(addDecimal(toStop, D(allowanceNumber)), paid))),
  };
  answer.money = { answer: MONEY_ANSWERS.sized, reasons: [] };
  return answer;
}

/**
 * A sized answer as the book's record of a plan chosen and not filled yet: what the next sizing on the same book counts
 * in full. Null for an answer with no size.
 */
export function plannedPositionOf(answer) {
  if (!isObject(answer) || answer.money?.answer !== MONEY_ANSWERS.sized || !isObject(answer.size)) return null;
  return {
    id: answer.setup.id,
    symbol: answer.setup.symbol,
    state: 'chosen',
    shares: answer.size.shares,
    stop: answer.stop.price,
    price: answer.entry.price,
    plannedLossPerShare: answer.perShare.usd,
    allowancePerShare: answer.perShare.allowance,
  };
}
