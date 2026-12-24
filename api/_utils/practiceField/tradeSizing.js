// api/_utils/practiceField/tradeSizing.js
//
// Beta task 6.2: HOW MUCH PAPER MONEY A SETUP MAY TAKE, for one setup on a given book. PURE: no clock, no store, no
// network, no chance. It shows nothing to a player and moves no money. Nothing the app runs imports it yet
// (tradeSizing.test.js holds that); tasks 6.4 (the choice screen) and 7.1 (the players' books) call it.
//
// ONE RULE, ASKED AT TWO MOMENTS (`sizeAt`):
//   the choice   the night before the entry: `sizeTradeOf`, here. The price is the signal close.
//   the fill     the one window of the entry session, 9:00 AM Central: `fillTradeOf` (tradeSizingFill.js); several
//                plans in one window are tradeSizingBook.js. The price is the fill's own, the book is valued again,
//                every question of the choice is asked again, and the chosen size may only be reduced.
//
// TWO ANSWERS, NEVER ONE (ruling 7): `setup` says whether there is a setup; `money` says whether it fits paper money.
//   money.answer   'sized'        a size is given: the size to choose, or at the fill the size to fill
//                  'follow_only'  no size; `reasons` names every reason found, each once, in a fixed order, with the
//                                 input it speaks of. A check that needs an input another check found unusable is
//                                 not made: a window with no bars is not also called stale. A refused fill is this
//                                 answer too: the setup stays followed with no money.
//                  'locked'       the option is not offered in this release (high)
//                  'not_asked'    the scan found no setup (`setup` is null)
//
// THE RULE (the founder's rulings of 22 Dec 2026; Astra's of 23 Dec 2026 on points A1 to A12, and her three rulings
// on session 1 of the same night):
//   price paid E   the price × (1 + the cost), as the book prices a buy (A2), worked EXACTLY and read as the nearest
//                  number: the signal close at the choice, the fill's price at the fill. (The engine's own floating
//                  product can sit a last digit from it: a caller never tests the two for equality.)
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
//   single_position      20% of equity for ONE STOCK ACROSS THE BOOK (Astra's ruling 3): what the book already has in
//                        the stock is taken off first, open positions at their marks and chosen plans at their planned
//                        prices paid; what is left, never below zero, is divided by the price paid. (A6; the engine's
//                        own 35% cap is the book's.)
//   daily_volume         0.1% of the 20-session average dollar volume, the signal night included (A10), for one order
//   opening_volume       1% of the shares traded in the opening half hour: it cannot be known the night before, so it
//                        is listed at the choice and applied at the fill only (ruling 5), where it may only reduce
//   chosen_size          the size the plan was chosen with: at the fill only. A fill is never raised above it.
// The limit named as binding is the first in that order among those that give the smallest size; `bindingAll` lists
// every one that ties. When rising prices alone take the book over a limit, more risk is refused; nothing is sold.
// The sector cap, the position count and one idea per slot are the calling book's (A7), not this rule's.
//
// UNKNOWN IS FOLLOW IT ONLY (ruling 10): an input that is missing, stale or not trusted gives no size and is named.
// Nothing is filled in. Two things are STATED and never block: a plan check that is owed (ruling 9) and a report date
// that is not known (A8).
//
// A COMPANY REPORT, BY THE SESSION IT AFFECTS (Astra's ruling 2). `report.touches` is that session: a report released
// after a close affects the next session, and that is the caller's to hand in correctly.
//   the signal night or before it                        stated as `report_date_unknown`: the next one is not known
//   between the signal night and the entry session       Follow it only (`report_unreadable`): no trading session
//   the entry session through the scheduled sale, both   Follow it only
//   after the scheduled sale                             sized, nothing stated
//   said to be known, with no date that can be read      Follow it only (`report_unreadable`)
// NO TRADING SESSION (the plan thread's answer of 24 Dec 2026 to question 8; Astra may overrule). The entry session is
// the first session after the signal night, so a date strictly between the two is a day the market is closed: a
// Saturday, a Sunday, a market holiday. A report affects a session, so such a date was not handed in correctly: it is
// not read as "before the entry", where the session it does affect, the entry session, would refuse. This file reads
// no calendar: the setup's own two sessions are what tell it. A closed day handed in anywhere else is placed like the
// next session after it, which gets the same answer: before the signal night, inside the hold, or after the sale.
//
// THE MONEY ANSWER IS JUDGED ON THE PRICE PAID (Astra's ruling 1), at the choice and at the fill. The scan's own
// answers on the signal close stay what they are, whether there is a setup: its close check must still pass, and its
// band side is REPORTED (`stop.scan`), never a reason by itself. The money answer has its own check, with E the price
// paid, S the setup's own stop and T its own target:
//   order    S < E < T
//   target   T less E is at least E less S (the planned-loss allowance is no part of it)
//   band     0.03 ≤ (E less S) ÷ E ≤ 0.08
// S and T are never moved to fit. Each comparison is the scan's own, in exact decimals (api/_utils/setupScan/levels.js):
// `checkAt` at E for the order and the target, and `stopBandOf` for the band, handed E in the place of the close. Both
// work the stop out again from what the levels' rule makes it of (the low and the range, or the average and the
// range), so exactly 3%, exactly 8% and a target exactly as far as the stop all pass. A reason from this check says its
// basis (`price_paid`), the price, the distance and the bound. `stop.forBook` is the distance to hand a book whose own
// check compares a raw number: the bound itself at a tie. An unchanged price and cost give the same answers at the
// choice and at the fill, because both are this one check. The `reward` and the `risk` an answer shows are for show:
// the verdict is `target.check` with its `tie`, and at a tie the two are shown as the one number they exactly are.
//
// A RECORD IS BELIEVED ONLY WHERE THE SCAN'S OWN FUNCTIONS GIVE IT AGAIN. The stored stop must be the one its rule
// works out from the stored low (or average) and range; a close check that says it passed must pass when asked again
// on the stored levels; the stored band side must be the side `stopBandOf` gives. The scan's id names the setup's
// night, its stock and its family (`{session}_{symbol}_{family}`): one that names another night or stock leaves which
// stock the 20% is for untold. The family is held to the scan's form only (a word with no underscore in it): WHICH
// families the scan has is not asked, and a family the scan does not know is sized like any other (a question for the
// plan thread). A record that contradicts itself in one of those ways has no size.
//
// EXACT ARITHMETIC (ruling 11; A12). L is taken from plannedLoss.js as written, floating point, unrounded. Every
// number after it is read as the shortest decimal of its double and worked in whole numbers (evidenceValues.js);
// money limits come from the book's own functions in whole cents (money.js). No floating-point comparison decides a
// limit. The dollars an answer SHOWS are rounded by the engine's own rounder and are never compared again.
//
// THE BOOK IS AN INPUT, valued by the caller at one set of prices: the signal night's at the choice, the fill
// window's at the fill (`marksSession` is then the entry session).
//   { equityCents, freeCashCents, marksSession, positions: [{ id, symbol, state: 'open' | 'chosen', shares, stop,
//     price, plannedLossPerShare, allowancePerShare, option? }] }
// `freeCashCents` is cash no open position and no chosen plan has a claim on, never more than the equity. A chosen
// plan's claim is its shares at its planned price paid, rounded UP to the cent (`reservedCents` of its record).
// `price` is the current mark of an open position and the planned price paid of a chosen plan. `shares` is whole
// micro-shares (six decimals), as the book holds a count; the allowance is above zero and under the planned loss, as
// a fill makes them. Every position carries its stock's `symbol`, written the one way the research list writes it
// (capital letters, a hyphen before a share class). A position that cannot be read is never skipped: the book has no
// size.
//   AT THE CHOICE the list must not hold this setup's own plan: the budget would be handed out a second time.
//   AT THE FILL it must hold it, chosen and not filled, AS `plannedPositionOf` MADE IT: with the `option` it was
//   chosen with, the setup's own `stop` and `target` (a plan is never filled on a stop or a target other than the
//   ones it was chosen on), and a `reservedCents` that is its shares at its planned price paid. A record that says
//   otherwise is not this setup's plan: the book has no size. THE PLAN'S OWN RESERVATION IS REPLACED, NEVER COUNTED
//   TWICE: it is left out of every sum, its claim on cash is given back (free cash and that claim together are never
//   more than the equity), and its chosen size is the ceiling `chosen_size`. Every other chosen plan stays counted
//   in full (A11).

import { PRACTICE_FIELD_SLOTS } from '../../../src/data/practiceFieldSlots.js';
import { roundUsd } from '../mandateRounding.js';
import { addDecimal, compareDecimal, multiplyDecimal, subtractDecimal, toDecimal, toNumber } from '../setupEvaluator/evidenceValues.js';
import { AVERAGE_LEVELS_RULE, checkAt, ofAKnownRule, ofThisRule, stopBandOf } from '../setupScan/levels.js';
import { MIN_LEG_USD } from './constants.js';
import { costFractionOf, isCostTier } from './fills.js';
import { shareCeilCents, shareLimitCents, toMicroShares } from './money.js';
import { PLANNED_LOSS_VERSION, plannedLossOf, worstFallOf } from './plannedLoss.js';

/**
 * The rule's name and version. Provisional: the joint stressed loss is a stress rule until an independent check.
 * v0.3 (24 Dec 2026): a known report date between the signal night and the entry session is no trading session, and
 * refuses as `report_unreadable`; under v0.2 it was read as before the entry, stated and sized.
 */
export const TRADE_SIZING_VERSION = 'trade-sizing/v0.3-provisional';

/** The two moments the rule is asked at. */
export const MOMENTS = Object.freeze({ choice: 'choice', fill: 'fill' });
const CHOICE = Object.freeze({ at: MOMENTS.choice });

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
/** At the fill the order may take one share in this many of those traded in the opening half hour (1%). */
export const OPENING_VOLUME_ONE_IN = 100;

/** g's basis, always the stand-in (ruling 2): the worst fall from a close to the next session's low. */
export const FALL_BASIS = 'close_to_low';

/** The limits, in the order that names the binding one. */
export const LIMIT_ORDER = Object.freeze([
  'budget', 'cash_kept_free', 'planned_risk', 'stop_distance', 'joint_stressed_loss', 'single_position', 'daily_volume', 'opening_volume', 'chosen_size',
]);
/** The limit that is a measure: reported and checked, named as binding only if no limit ties with it. */
export const MEASURES = Object.freeze(['stop_distance']);
/** The limits that are applied at the fill only. */
export const FILL_ONLY_LIMITS = Object.freeze(['opening_volume', 'chosen_size']);
/** Where a limit applies, as an answer says it. */
export const APPLIES_AT = Object.freeze({ both: 'choice_and_fill', fill: 'fill' });

export const MONEY_ANSWERS = Object.freeze({ sized: 'sized', followOnly: 'follow_only', locked: 'locked', notAsked: 'not_asked' });

/** Why an option is locked. */
export const LOCKED_REASON = 'option_locked';

/** Every reason for Follow it only, in the order an answer lists them. The fill's own are marked. */
export const FOLLOW_ONLY_REASONS = Object.freeze([
  'setup_unreadable',
  'fill_unreadable', // at the fill: its window, its session or its price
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
  'opening_volume_unknown', // at the fill
  'book_unknown', 'book_marks_stale', 'book_position_unusable', 'book_holds_this_setup',
  'plan_not_chosen', // at the fill: the book holds no chosen plan of this setup
  'planned_loss_unknown',
  'no_room', 'size_out_of_range',
  'window_over_limit', // several plans in one window (tradeSizingBook.js): the combined fills break a limit
]);

/** The reasons only a fill, or a window of fills, can give. Every other reason can be given at the choice. */
export const FILL_REASONS = Object.freeze(['fill_unreadable', 'opening_volume_unknown', 'plan_not_chosen', 'window_over_limit']);

/** What an answer states without refusing. */
export const STATED = Object.freeze(['plan_check_owed', 'report_date_unknown']);

/** A plan's health, as the plan check names it (api/_utils/planChecks/model.js; tradeSizing.test.js binds the two). */
export const PLAN_HEALTH = Object.freeze(['not_checked', 'holding', 'strained', 'broken']);
const HEALTH_REFUSALS = Object.freeze({ strained: 'plan_strained', broken: 'plan_broken' });

/** The two bases a reason of the price checks speaks on. */
export const PRICE_BASES = Object.freeze({ close: 'signal_close', paid: 'price_paid' });
/** What the price a fill is worked on is: the signal close at the choice, the fill's own price at the fill. */
export const MARK_BASES = Object.freeze({ choice: 'signal_close', fill: 'fill_price' });

/** The scan's check at a price, in this rule's words. */
const CHECK_REASONS = Object.freeze({
  no_levels: 'no_levels',
  at_or_below_stop: 'price_at_or_below_stop',
  no_target: 'no_target',
  at_or_above_target: 'price_at_or_above_target',
  under_1_to_1: 'target_nearer_than_stop',
});
const BAND_REASONS = Object.freeze({ below: 'stop_too_close', above: 'stop_too_far' });
const BAND_SIDES = Object.freeze(['inside', 'below', 'above']);

export const POSITION_STATES = Object.freeze(['open', 'chosen']);

/** Where a company report's session falls against the exposure. */
export const REPORT_PLACES = Object.freeze({ before: 'before_entry', inside: 'inside_hold', after: 'after_hold' });

/** The largest equity, in cents, for which the book's cent limits (money.js) are exact: its product with a million stays a whole number a double holds. */
export const EXACT_EQUITY_CENTS = 9_007_199_254;

const SESSION_FORM = /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/;
const MONTH_DAYS = Object.freeze([31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]);
const isLeapYear = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
/** The last day its month has in its year, worked from the digits: this file reads no clock and no calendar. */
const lastDayOf = (v) => (v.slice(5, 7) === '02' && !isLeapYear(Number(v.slice(0, 4))) ? 28 : MONTH_DAYS[Number(v.slice(5, 7)) - 1]);
/** A session is a date the calendar has, written YYYY-MM-DD. Whether the market was open that day is the caller's to know. */
export const isSession = (v) => typeof v === 'string' && SESSION_FORM.test(v) && Number(v.slice(8)) <= lastDayOf(v);
/**
 * A stock's symbol, WRITTEN ONE WAY (Astra's ruling 3): the way the research list writes it, capital letters and
 * digits with a hyphen before a share class (BRK-B). Another writing of the same stock (brk-b, BRK.B) would be counted
 * as another stock, so it is not read at all.
 */
const SYMBOL_FORM = /^[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)?$/;
export const isSymbol = (v) => typeof v === 'string' && SYMBOL_FORM.test(v);
const isWord = (v) => typeof v === 'string' && v.length > 0;
export const isPrice = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;
export const isAmount = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0;
export const isObject = (v) => v !== null && typeof v === 'object';
/**
 * How far the stored stop may sit from the one its rule works out and still be taken for it: one part in a billion.
 * That is far wider than the last digits of a double and far narrower than any step a price takes. It decides only
 * whether a stored stop is believed, never a limit.
 */
const HAIR = 1e-9;

// ── exact decimals ───────────────────────────────────────────────────────────────────────────────────────────────
const D = toDecimal;
const ZERO = D(0);
const ONE = D(1);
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

/**
 * The price paid for a share at `mark`: the mark × (1 + the cost), worked exactly and read as the nearest number, so
 * a close of 100 at a cost of 0.20% is 100.2 and nothing beside it. Every comparison on the price paid reads this one
 * number, as the scan reads a price.
 */
const pricePaidOf = (mark, fraction) => toNumber(multiplyDecimal(D(mark), addDecimal(ONE, D(fraction))));

/**
 * A chosen plan's claim on cash, in whole cents: its whole micro-shares at its planned price paid, rounded UP to the
 * cent. Shares × price ÷ a million is dollars; × 100 is cents.
 */
function claimCentsOf(micro, price) {
  const k = price.e - 4;
  if (k >= 0) return micro * price.m * tenTo(k);
  const bottom = tenTo(-k);
  return (micro * price.m + bottom - 1n) / bottom;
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
const blankAnswer = (at) => ({
  version: TRADE_SIZING_VERSION,
  plannedLossVersion: PLANNED_LOSS_VERSION,
  at,
  setup: { found: false, id: null, symbol: null, session: null, family: null },
  money: { answer: MONEY_ANSWERS.notAsked, reasons: [] },
  option: null,
  plan: null,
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
  if (!setup.id.startsWith(prefix)) return null;
  // The scan reads a family as what follows the id's LAST underscore (series.js), so a family holds none: with one more
  // in it, the scan's own reading of this id would name another stock.
  const family = setup.id.slice(prefix.length);
  return family.length > 0 && !family.includes('_') ? family : null;
}

/** What the levels' rule works its stop out from, beside the range: the names are the scan's own (levels.js). */
const stopInputOf = (levels) => (ofThisRule(levels, AVERAGE_LEVELS_RULE) ? 'average' : 'low');

/** Is `price` above the stop the scan works out from these levels? Its own exact comparison, asked at that price. */
const aboveTheStop = (price, levels) => !checkAt(price, levels).failed.includes('at_or_below_stop');

/**
 * The setup's levels, or null with why they cannot be used. They can be used when the scan's own functions can read
 * them and give the stored record again: each figure is a price, the rule is one the scan works a stop out by, the
 * stored stop is that stop to a hair, and a close check that says it passed passes when asked again.
 */
function levelsOf(setup, reasons) {
  if (!isObject(setup.levels)) { reasons.add('no_levels', { input: 'setup.levels' }); return null; }
  const levels = setup.levels;
  const fields = ['close', 'stop', 'atr'].filter((name) => !isPrice(levels[name]));
  // No target is said with null, as the scan says it. Anything else that is not a price is not a target.
  if (levels.target !== null && !isPrice(levels.target)) fields.push('target');
  if (typeof levels.rule !== 'string' || !ofAKnownRule(levels)) fields.push('rule');
  else if (!isPrice(levels[stopInputOf(levels)])) fields.push(stopInputOf(levels));
  if (fields.length === 0) {
    // The scan works the stop out again from the low (or the average) and the range, and every answer below is made
    // on that one. A stored stop that is another number would be sized on one stop and judged on another.
    if (!(aboveTheStop(levels.stop * (1 + HAIR), levels) && !aboveTheStop(levels.stop * (1 - HAIR), levels))) fields.push('stop');
    // A check that says it passed is believed only when the scan's own check passes these levels at their close.
    else if (setup.closeCheck?.passed === true) {
      const again = checkAt(levels.close, levels).failed;
      if (again.includes('at_or_below_stop')) fields.push('stop');
      if (again.some((code) => code !== 'at_or_below_stop')) fields.push('target');
    }
  }
  if (fields.length > 0) { reasons.add('levels_unusable', { input: 'setup.levels', fields }); return null; }
  return levels;
}

/** Ruling 8, by the scan's own close check, as stored: it must still pass. 'passed', 'failed' or 'unknown'. */
function closeCheckOf(setup, reasons) {
  const check = setup.closeCheck;
  const said = { input: 'setup.closeCheck', basis: PRICE_BASES.close };
  if (!isObject(check) || !Array.isArray(check.failed) || (check.passed !== true && check.passed !== false && check.passed !== null)) {
    reasons.add('close_check_unknown', { input: 'setup.closeCheck' });
    return 'unknown';
  }
  if (check.passed === true && check.failed.length === 0) return 'passed';
  const known = check.failed.filter((code) => typeof code === 'string' && Object.hasOwn(CHECK_REASONS, code));
  for (const code of known) reasons.add(CHECK_REASONS[code], said);
  if (known.length < check.failed.length || check.failed.length === 0) {
    reasons.add('close_check_failed', { ...said, failed: check.failed.map((code) => (typeof code === 'string' ? code : 'not_a_word')).sort() });
  }
  return 'failed';
}

/**
 * The scan's own band reading on the signal close: REPORTED, never a reason by itself (Astra's ruling 1). It is read
 * for its side alone, and reported with the figures the scan's own function gives on these levels. A record with
 * levels and no side, or a side that function does not give, is not the scan's: no size.
 */
function scanBandOf(setup, levels, reasons) {
  // A setup with no levels has no band to read: that is said once, as no levels.
  if (!isObject(setup.levels)) return null;
  const band = setup.stopBand;
  const side = isObject(band) && typeof band.side === 'string' && BAND_SIDES.includes(band.side) ? band.side : null;
  if (side === null) { reasons.add('stop_band_unknown', { input: 'setup.stopBand', because: 'side_missing' }); return null; }
  if (levels === null) return null;
  const again = stopBandOf(levels);
  if (again.side !== side) { reasons.add('stop_band_unknown', { input: 'setup.stopBand', because: 'not_the_scans_own' }); return null; }
  return { side, distance: again.distance, tie: again.tie === null ? null : { at: [...again.tie.at], agrees: again.tie.agrees } };
}

/**
 * ASTRA'S RULING 1: the money answer's own check, on the price paid. The order and the target are the scan's `checkAt`
 * at that price; the band is the scan's `stopBandOf` with that price in the place of the close. Both are exact, on
 * the stop the levels' rule works out. Every reason says its basis, the price, the distance and the bound.
 */
function paidCheckOf(levels, paid, reasons) {
  const { min, max } = PRACTICE_FIELD_SLOTS.B5_LINE_DISTANCE[SLOT];
  const check = checkAt(paid, levels);
  const band = stopBandOf({ ...levels, close: paid, risk: paid - levels.stop });
  const ties = check.tie === null ? [] : check.tie.at;
  // For show: the reward and the risk in dollars a share, each the exact difference of two stored numbers. The stored
  // stop can sit a last digit from the one the exact check works out, so at a tie the risk is shown as what it exactly
  // is: nothing when the price paid is the stop, the reward when the target is exactly as far as the stop.
  const reward = toNumber(subtractDecimal(D(levels.target), D(paid)));
  const risk = ties.includes('stop') ? 0 : ties.includes('one_to_one') ? reward : toNumber(subtractDecimal(D(paid), D(levels.stop)));
  // A distance past what a number holds (a price next to nothing) is shown as unknown, not as an infinity. And a price
  // paid that IS the stop is no distance from it: the last digit between the stored stop and the exact one is not shown.
  const distance = ties.includes('stop') ? 0 : Number.isFinite(band.distance) ? band.distance : null;
  const said = (far, bound) => ({ input: 'entry.price', basis: PRICE_BASES.paid, price: paid, distance: far, bound });
  const unnamed = [];
  for (const code of check.failed) {
    if (code === 'at_or_below_stop') reasons.add(CHECK_REASONS[code], said(risk, 0));
    else if (code === 'at_or_above_target') reasons.add(CHECK_REASONS[code], said(reward, 0));
    else if (code === 'under_1_to_1') reasons.add(CHECK_REASONS[code], said(reward, risk));
    else unnamed.push(code);
  }
  // A check the scan adds later fails here by its own name, and takes no money.
  if (unnamed.length > 0) reasons.add('close_check_failed', { input: 'entry.price', basis: PRICE_BASES.paid, price: paid, failed: [...unnamed].sort() });
  if (band.side !== 'inside') reasons.add(BAND_REASONS[band.side], said(distance, band.side === 'below' ? min : max));
  const at = band.tie === null ? [] : band.tie.at;
  // What a book that compares a raw number is handed: the bound itself at a tie, and never a figure the last digit
  // put on the wrong side of a band the exact answer placed it inside.
  const forBook = band.side !== 'inside' ? null : at.includes('band_min') || band.distance < min ? min : at.includes('band_max') || band.distance > max ? max : band.distance;
  const tieOf = (tie) => (tie === null ? null : { at: [...tie.at], agrees: tie.agrees });
  return {
    check: check.passed ? 'passed' : 'failed', checkTie: tieOf(check.tie), reward, risk, side: band.side, distance, forBook, bandTie: tieOf(band.tie),
    aboveStop: !check.failed.includes('at_or_below_stop'),
  };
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
 * ASTRA'S RULING 2 (and A8): a company report, by the session it affects. Unknown is said by leaving the report out
 * or by `known: false`, and is stated. A report said to be known whose date cannot be read, or one that does not say
 * whether it is known, is not taken for unknown: no size. A known one on the signal night or before it is a report
 * already out, so the next one's date is not known: stated. One strictly between the signal night and the entry
 * session is no trading session (the header says why): no size, as unreadable. One from the entry session through the
 * scheduled sale refuses. Hands back what was read, for the answer's `inputs`.
 */
function reportOf(report, schedule, reasons, stated) {
  if (report === null || report === undefined || (isObject(report) && report.known === false)) { stated.push('report_date_unknown'); return { known: false, touches: null, place: null }; }
  if (!isObject(report) || report.known !== true || !isSession(report.touches)) { reasons.add('report_unreadable', { input: 'report' }); return null; }
  // With no schedule the date cannot be placed: the schedule is the reason said.
  if (schedule === null) return { known: true, touches: report.touches, place: null };
  // No session lies between the signal night and the entry session: a date there is not the session a report affects.
  if (report.touches > schedule.signal && report.touches < schedule.entry) {
    reasons.add('report_unreadable', { input: 'report', because: 'not_a_trading_session', touches: report.touches, after: schedule.signal, before: schedule.entry });
    return null;
  }
  if (report.touches < schedule.entry) { stated.push('report_date_unknown'); return { known: true, touches: report.touches, place: REPORT_PLACES.before }; }
  if (report.touches > schedule.sale) return { known: true, touches: report.touches, place: REPORT_PLACES.after };
  reasons.add('report_inside_hold', { input: 'report.touches', touches: report.touches, from: schedule.entry, through: schedule.sale });
  return { known: true, touches: report.touches, place: REPORT_PLACES.inside };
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
  // What the fact says of its own window is handed on only where it is a date: an answer holds nothing it cannot say.
  if (session === null || v.window.to !== session) { reasons.add('daily_volume_stale', { input: 'prices.dollarVolume', to: isSession(v.window.to) ? v.window.to : null }); return null; }
  return { value: v.value, from: isSession(v.window.from) ? v.window.from : null, to: v.window.to };
}

/** One position of the book as exact decimals, or null when any field cannot be used. */
function positionOf(p) {
  if (!isObject(p) || !POSITION_STATES.includes(p.state) || !isSymbol(p.symbol)) return null;
  if (!isPrice(p.shares) || !isPrice(p.stop) || !isPrice(p.price) || !isPrice(p.plannedLossPerShare) || !isPrice(p.allowancePerShare)) return null;
  const micro = toMicroShares(p.shares);
  // A share count is whole micro-shares, as the book holds it. One with more decimals, a count under one micro-share
  // among them, is not rounded to fit: unusable.
  if (!Number.isSafeInteger(micro) || sharesNumberOf(micro) !== p.shares) return null;
  const exact = { symbol: p.symbol, state: p.state, micro: BigInt(micro), stop: D(p.stop), price: D(p.price), plannedLoss: D(p.plannedLossPerShare), allowance: D(p.allowancePerShare) };
  // The planned loss of a share is its distance to the stop when bought, which is above zero, plus its allowance. A
  // record whose allowance is not under its planned loss is not one this rule or a fill made: unusable.
  return compareDecimal(exact.allowance, exact.plannedLoss) < 0 ? exact : null;
}

/** What one read position uses of each joint limit and of its stock's 20%, in exact dollars. */
function takenBy(exact) {
  const times = (perShare) => ({ m: exact.micro * perShare.m, e: perShare.e - 6 });
  const distance = neverBelowZero(subtractDecimal(exact.price, exact.stop));
  return {
    plannedRisk: times(exact.plannedLoss),
    stopDistance: times(distance),
    // Each share's stressed loss is capped at its price; a position below its stop keeps its allowance.
    jointStressedLoss: times(least(addDecimal(distance, exact.allowance), exact.price)),
    value: times(exact.price),
  };
}

/**
 * One position of a book, read as the rule reads it: its stock, its state, what it uses of each joint limit and of
 * its stock's 20% (exact decimals, `{ m, e }`), and its claim on cash in whole cents. Null when it cannot be read.
 * For tradeSizingBook.js, which checks the combined fills of a window against every limit.
 */
export function positionUseOf(p) {
  const exact = positionOf(p);
  return exact === null ? null : { symbol: exact.symbol, state: exact.state, ...takenBy(exact), claimCents: claimCentsOf(exact.micro, exact.price) };
}

/**
 * The book, with what its positions already use of each joint limit and of this stock's 20%, or null. A position is
 * never skipped. `marks` is the session the book must be valued on. At the fill the setup's own chosen plan is taken
 * out of every sum and handed back as `own`.
 */
function bookOf(book, marks, setup, at, reasons) {
  if (!isObject(book)) { reasons.add('book_unknown', { input: 'book', because: 'book_missing' }); return null; }
  const atFill = at === MOMENTS.fill;
  const wrong = [];
  if (!Number.isSafeInteger(book.equityCents) || book.equityCents < 0 || book.equityCents > EXACT_EQUITY_CENTS) wrong.push('equityCents');
  // Free cash is part of equity: more of it than the whole book is worth is not a book this rule can read.
  if (!Number.isSafeInteger(book.freeCashCents) || (Number.isSafeInteger(book.equityCents) && book.freeCashCents > book.equityCents)) wrong.push('freeCashCents');
  if (!Array.isArray(book.positions)) wrong.push('positions');
  const mine = Array.isArray(book.positions) && setup.id !== null ? book.positions.filter((p) => isObject(p) && p.id === setup.id) : [];
  // AT THE CHOICE the budget is worked for a setup the book does not hold yet: a book that already holds this setup's
  // own plan would be handed it a second time. AT THE FILL the book holds that plan, chosen: one that holds it as an
  // open position has filled it already. Either way: no size, said.
  if (mine.length > 0 && (!atFill || mine.some((p) => p.state !== 'chosen'))) reasons.add('book_holds_this_setup', { input: 'book.positions', id: setup.id });
  if (atFill && mine.length === 0 && Array.isArray(book.positions) && setup.id !== null) reasons.add('plan_not_chosen', { input: 'book.positions', id: setup.id });
  if (marks === null || book.marksSession !== marks) reasons.add('book_marks_stale', { input: 'book.marksSession', marksSession: isSession(book.marksSession) ? book.marksSession : null });

  // The positions are read whatever else is wrong with the book, so each thing wrong is named.
  const used = { plannedRisk: ZERO, stopDistance: ZERO, jointStressedLoss: ZERO, sameStock: ZERO };
  const seen = new Set();
  const unusable = new Set();
  let unnamed = 0;
  let own = null;
  for (const p of Array.isArray(book.positions) ? book.positions : []) {
    const id = isObject(p) && typeof p.id === 'string' && p.id.length > 0 ? p.id : null;
    const exact = positionOf(p);
    if (id === null) { unnamed += 1; continue; }
    if (exact === null || seen.has(id)) { unusable.add(id); continue; }
    seen.add(id);
    if (atFill && id === setup.id && exact.state === 'chosen') {
      // THE PLAN'S OWN RESERVATION IS REPLACED, NEVER COUNTED TWICE (Astra's ruling 3): it is in no sum, its claim on
      // cash is given back, and its chosen size is the fill's ceiling. It is the record `plannedPositionOf` made of this
      // setup: one in another stock, one on another stop or target than the setup's own (a plan is never filled on
      // levels it was not chosen on), or one whose claim is not its shares at its planned price paid, is not it.
      const claimCents = claimCentsOf(exact.micro, exact.price);
      const asChosen = exact.symbol === setup.symbol && (setup.levels === null || (p.stop === setup.levels.stop && p.target === setup.levels.target))
        && Number.isSafeInteger(p.reservedCents) && BigInt(p.reservedCents) === claimCents;
      if (!asChosen) { unusable.add(id); continue; }
      own = { micro: exact.micro, claimCents };
      continue;
    }
    const use = takenBy(exact);
    used.plannedRisk = addDecimal(used.plannedRisk, use.plannedRisk);
    used.stopDistance = addDecimal(used.stopDistance, use.stopDistance);
    used.jointStressedLoss = addDecimal(used.jointStressedLoss, use.jointStressedLoss);
    // One stock across the book: an open position at its mark, a chosen plan at its planned price paid.
    if (exact.symbol === setup.symbol) used.sameStock = addDecimal(used.sameStock, use.value);
  }
  if (unnamed > 0 || unusable.size > 0) reasons.add('book_position_unusable', { input: 'book.positions', ids: [...unusable].sort(), unnamed });
  // The cash a fill works with is free cash plus the plan's own claim given back: together they are part of equity too.
  if (own !== null && !wrong.includes('equityCents') && !wrong.includes('freeCashCents') && BigInt(book.freeCashCents) + own.claimCents > BigInt(book.equityCents)) wrong.push('freeCashCents');
  if (wrong.length > 0) reasons.add('book_unknown', { input: 'book', because: 'fields', fields: wrong });
  if (wrong.length > 0 || unnamed > 0 || unusable.size > 0) return null;
  return { equityCents: book.equityCents, freeCashCents: book.freeCashCents, marksSession: isSession(book.marksSession) ? book.marksSession : null, positions: book.positions.length, used, own };
}

/**
 * Every limit's ceiling, in the fixed order. `room` is what the limit leaves in dollars and `perShare` what one share
 * takes of it; the ceiling is room ÷ perShare in whole micro-shares, rounded down. A limit with nothing left gives
 * none: its room is shown as it is, below zero when the book is already over. `fill` is null at the choice.
 */
function limitsOf({ option, book, paid, stop, lossPerShare, allowance, dollarVolume, fill }) {
  const equity = book.equityCents;
  const toStop = subtractDecimal(paid, stop);
  const stressed = least(addDecimal(toStop, allowance), paid);
  const shareOf = (share) => dollarsOfCents(shareLimitCents(equity, share));
  // At the fill the plan's own claim on cash is given back before the floor is taken off: it is the cash this fill spends.
  const ownClaim = fill === null ? 0n : fill.claimCents;
  const rows = {
    budget: { limit: dollarsOfCents(equity), used: ZERO, perShare: lossPerShare, num: BigInt(option.num), den: BigInt(option.den) },
    cash_kept_free: { limit: dollarsOfCents(BigInt(book.freeCashCents) + ownClaim - BigInt(shareCeilCents(equity, SIZING_SHARES.cashKeptFree))), used: ZERO, perShare: paid },
    planned_risk: { limit: shareOf(SIZING_SHARES.plannedRisk), used: book.used.plannedRisk, perShare: lossPerShare },
    stop_distance: { limit: shareOf(SIZING_SHARES.stopDistance), used: book.used.stopDistance, perShare: toStop },
    joint_stressed_loss: { limit: shareOf(SIZING_SHARES.jointStressedLoss), used: book.used.jointStressedLoss, perShare: stressed },
    single_position: { limit: shareOf(SIZING_SHARES.singlePosition), used: book.used.sameStock, perShare: paid },
    daily_volume: { limit: D(dollarVolume), used: ZERO, perShare: paid, den: BigInt(DAILY_VOLUME_ONE_IN) },
  };
  return LIMIT_ORDER.map((id) => {
    const role = MEASURES.includes(id) ? 'measure' : 'limit';
    const fillOnly = FILL_ONLY_LIMITS.includes(id);
    const none = { id, role, appliesAt: fillOnly ? APPLIES_AT.fill : APPLIES_AT.both, micro: null, shares: null, usd: null, limitUsd: null, usedUsd: null, roomUsd: null, perShareUsd: null };
    const position = (micro) => usdOf(multiplyDecimal(sharesOfMicro(micro), paid));
    if (fillOnly) {
      if (fill === null) return none;
      // Two ceilings that are a count of shares, not dollars: the size chosen, and one share in a hundred of the opening half hour.
      const micro = id === 'chosen_size' ? fill.chosenMicro : microSharesWithin(D(fill.openingShares), ONE, 1n, BigInt(OPENING_VOLUME_ONE_IN));
      // A ceiling past what a number holds exactly shows no dollars: it holds nothing down.
      return { ...none, micro, shares: sharesNumberOf(micro), usd: micro <= BigInt(Number.MAX_SAFE_INTEGER) ? position(micro) : null };
    }
    const { limit, used, perShare, num = 1n, den = 1n } = rows[id];
    const room = subtractDecimal(limit, used);
    const micro = microSharesWithin(room, perShare, num, den);
    // The budget's and the daily volume's dollars are a fraction of their base: shown as the engine's rounder gives them.
    const scale = (d) => roundUsd((toNumber(d) * Number(num)) / Number(den));
    // `usd` is the position the ceiling allows, at the price paid; the three after it are in the limit's own dollars
    // (dollars of loss for the budget and the three joint limits, dollars of position for the others).
    return { ...none, micro, shares: sharesNumberOf(micro), usd: position(micro), limitUsd: scale(limit), usedUsd: usdOf(used), roomUsd: scale(room), perShareUsd: toNumber(perShare) };
  });
}

/** The answer's own form of a limit: the whole micro-shares as a number where a double holds them. */
const shownLimit = ({ micro, ...rest }) => ({ ...rest, microShares: micro !== null && micro <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(micro) : null });

/** The fill's own inputs that could not be read, in this order. */
const FILL_FIELDS = Object.freeze(['window', 'session', 'price']);

/**
 * THE RULE AT A MOMENT. `sizeTradeOf` asks it at the choice. tradeSizingFill.js asks it at the fill, with the fill's
 * own facts read into `moment`: `{ at: 'fill', window, session, mark, unreadable, opening: { shares, because, session } }`,
 * where `mark` is the fill's price or null, `unreadable` lists which of the window, the session and the price could not
 * be read, and `opening.shares` is the opening half hour's share volume or null with why, `opening.session` the session
 * that reading says it is of. Nothing else calls it.
 */
export function sizeAt(asked, moment = CHOICE) {
  if (moment !== CHOICE && moment?.at !== MOMENTS.fill) throw new TypeError('tradeSizing: a moment is the choice or a fill');
  const atFill = moment.at === MOMENTS.fill;
  const { setup = null, option = null, book = null, prices = null, cost = null, health = null, report = null } = isObject(asked) ? asked : {};
  const answer = blankAnswer(moment.at);
  // No setup is said with null (or by leaving it out). Anything else that is not the scan's kept setup is a setup this
  // rule cannot read: there is one, and it takes no money.
  if (setup === null) return answer;
  if (!isObject(setup)) {
    answer.setup = { ...answer.setup, found: true };
    answer.money = { answer: MONEY_ANSWERS.followOnly, reasons: [reasonOf('setup_unreadable', { input: 'setup', fields: ['setup'] })] };
    return answer;
  }
  const session = isSession(setup.signalSession) ? setup.signalSession : null;
  const named = { id: isWord(setup.id) ? setup.id : null, symbol: isSymbol(setup.symbol) ? setup.symbol : null };
  const family = familyOf(setup);
  answer.setup = { found: true, ...named, session, family };

  // THE OPTION is the one asked for at the choice. At the fill it is the one the plan was chosen with, read from the
  // book's own record of that plan: a fill is never worked on another budget than the one chosen.
  const reserved = atFill && isObject(book) && Array.isArray(book.positions) && named.id !== null
    ? book.positions.find((p) => isObject(p) && p.id === named.id && p.state === 'chosen') ?? null
    : null;
  const word = atFill ? reserved?.option ?? null : option;
  const chosen = typeof word === 'string' && Object.hasOwn(RISK_OPTIONS, word) ? RISK_OPTIONS[word] : null;
  if (chosen !== null) answer.option = { id: word, share: { num: chosen.num, den: chosen.den }, budgetUsd: null };
  if (chosen !== null && !chosen.offered) {
    answer.money = { answer: MONEY_ANSWERS.locked, reasons: [reasonOf(LOCKED_REASON, { option: word, because: 'not_offered_in_this_release' })] };
    return answer;
  }

  const reasons = reasonList();
  const stated = [];
  // A setup with no name cannot be told from another in the book, and its record could not be read back.
  const nameless = Object.keys(named).filter((field) => named[field] === null);
  // The scan's id names the night, the stock and the family. One that names another night or stock contradicts the
  // record it sits in: which stock this setup is in, for the 20%, cannot be told.
  if (nameless.length === 0 && session !== null && family === null) nameless.push('id');
  if (nameless.length > 0) reasons.add('setup_unreadable', { input: 'setup', fields: nameless });
  // At the fill a book with no chosen plan of this setup says that, once; its option is not also called unknown.
  if (chosen === null && (!atFill || reserved !== null)) reasons.add('option_unknown', { input: atFill ? 'book.positions' : 'option' });
  const levels = levelsOf(setup, reasons);
  const scanCheck = closeCheckOf(setup, reasons);
  const scanBand = scanBandOf(setup, levels, reasons);
  const schedule = scheduleOf(setup, reasons);
  healthOf(health, reasons, stated);
  const reported = reportOf(report, schedule, reasons, stated);
  const fraction = costOf(cost, reasons);
  const fallen = fallOf(prices, session, reasons);
  const volume = dollarVolumeOf(prices, session, reasons);
  let opening = null;
  if (atFill) {
    // ONE WINDOW, on the entry session. A fill on another session is not this plan's fill.
    const unreadable = new Set(moment.unreadable);
    if (schedule !== null && moment.session !== null && moment.session !== schedule.entry) unreadable.add('session');
    if (unreadable.size > 0) reasons.add('fill_unreadable', { input: 'fill', fields: FILL_FIELDS.filter((field) => unreadable.has(field)) });
    // Opening volume unknown at the fill: no fill (ruling 5). A reading is of ONE session's opening half hour: one of
    // another session than the plan's entry session, or one that does not say whose it is, is not this fill's (ruling
    // 10: a stale input is no size). With no schedule to hold it against, the schedule is the reason said.
    const another = moment.opening.shares !== null && schedule !== null && moment.opening.session !== schedule.entry;
    opening = another ? { shares: null, because: 'another_session' } : { shares: moment.opening.shares, because: moment.opening.because };
    if (opening.shares === null) reasons.add('opening_volume_unknown', { input: 'fill.openingVolume', because: opening.because });
  }
  // The book is valued on the signal night at the choice, and again at the fill's own prices on the entry session (A1).
  const held = bookOf(book, atFill ? schedule?.entry ?? null : session, { ...named, levels }, moment.at, reasons);
  answer.stated = STATED.filter((s) => stated.includes(s));
  answer.inputs = {
    book: held === null ? null : { equityUsd: usdOf(dollarsOfCents(held.equityCents)), freeCashUsd: usdOf(dollarsOfCents(held.freeCashCents)), marksSession: held.marksSession, positions: held.positions },
    dollarVolume: volume,
    bars: fallen?.window ?? null,
    report: reported,
    fill: atFill ? { window: moment.window, session: moment.session, price: moment.mark, openingVolumeShares: opening.shares } : null,
  };
  if (chosen !== null && held !== null) answer.option.budgetUsd = roundUsd((toNumber(dollarsOfCents(held.equityCents)) * chosen.num) / chosen.den);
  if (atFill && held !== null && held.own !== null) {
    answer.plan = { option: typeof word === 'string' ? word : null, shares: sharesNumberOf(held.own.micro), microShares: Number(held.own.micro), reservedUsd: usdOf(dollarsOfCents(held.own.claimCents)) };
  }

  // The price paid is the book's own price for a buy: the mark × (1 + the cost). The mark is the signal close at the
  // choice and the fill's own price at the fill.
  const mark = atFill ? moment.mark : levels?.close ?? null;
  let paidNumber = mark !== null && levels !== null && fraction !== null ? pricePaidOf(mark, fraction) : null;
  // A price too large for a double to hold its price paid, or its loss of a share, has no size.
  if (paidNumber !== null && !isPrice(paidNumber)) { reasons.add('planned_loss_unknown', { input: atFill ? 'fill.price' : 'setup.levels', because: 'price_paid_not_a_number' }); paidNumber = null; }
  if (paidNumber !== null) answer.entry = { price: paidNumber, mark, basis: atFill ? MARK_BASES.fill : MARK_BASES.choice, session: schedule?.entry ?? null, costFraction: fraction };

  // The money answer's own check, on the price paid, for a setup whose close check passed.
  const judged = paidNumber !== null && scanCheck === 'passed' ? paidCheckOf(levels, paidNumber, reasons) : null;
  answer.stop = {
    price: levels?.stop ?? null, basis: judged === null ? null : PRICE_BASES.paid,
    distance: judged?.distance ?? null, side: judged?.side ?? null, forBook: judged?.forBook ?? null, tie: judged?.bandTie ?? null,
    scan: scanBand,
  };
  answer.target = {
    price: levels?.target ?? null, basis: judged === null ? null : PRICE_BASES.paid,
    check: judged === null ? 'unknown' : judged.check, reward: judged?.reward ?? null, risk: judged?.risk ?? null, tie: judged?.checkTie ?? null,
    scan: scanCheck,
  };

  let plan = null;
  // A price paid at or below the stop has been said, by the check above: no loss of a share is worked out for it, and
  // that is not said a second time.
  if (paidNumber !== null && fallen !== null && judged?.aboveStop !== false) {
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
  const fill = atFill ? { chosenMicro: held.own.micro, claimCents: held.own.claimCents, openingShares: opening.shares } : null;
  const limits = limitsOf({ option: chosen, book: held, paid, stop, lossPerShare, allowance: D(allowanceNumber), dollarVolume: volume.value, fill });
  const live = limits.filter((l) => l.micro !== null);
  const micro = live.reduce((min, l) => (l.micro < min ? l.micro : min), live[0].micro);
  const tied = live.filter((l) => l.micro === micro);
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
 * @param {{ known: boolean, touches?: string }} [a.report]  the session the next company report affects, when known
 * @returns {object} the answer: see `blankAnswer` for its fields, the header for their meaning
 */
export function sizeTradeOf(asked) {
  return sizeAt(asked, CHOICE);
}

/**
 * A sized answer of the choice as the book's record of a plan chosen and not filled yet: what the next sizing on the
 * same book counts in full, and what the fill reads its option and its chosen size from. `reservedCents` is the plan's
 * claim on cash, to take off the book's free cash. `stop` and `target` are the setup's own: the fill refuses a setup
 * that has others. `version` is the rule that made the record. Null for an answer with no size, or one that is not
 * the choice's.
 */
export function plannedPositionOf(answer) {
  if (!isObject(answer) || answer.at !== MOMENTS.choice || answer.money?.answer !== MONEY_ANSWERS.sized || !isObject(answer.size)) return null;
  return {
    id: answer.setup.id,
    symbol: answer.setup.symbol,
    state: 'chosen',
    option: answer.option.id,
    shares: answer.size.shares,
    stop: answer.stop.price,
    target: answer.target.price,
    price: answer.entry.price,
    plannedLossPerShare: answer.perShare.usd,
    allowancePerShare: answer.perShare.allowance,
    reservedCents: Number(claimCentsOf(BigInt(answer.size.microShares), D(answer.entry.price))),
    version: answer.version,
  };
}
