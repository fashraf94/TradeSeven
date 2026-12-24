// api/_utils/practiceField/tradeSizingBook.js
//
// Beta task 6.2, session 2: SEVERAL PLANS IN ONE FILL WINDOW (A11). PURE: no clock, no store, no network, no chance.
// It moves no money. Nothing the app runs imports it (tradeSizingBook.test.js holds that); task 7.1 calls it.
//
// ONE BOOK, AS IT STOOD BEFORE THE WINDOW. Each plan is answered alone on that one book by the check at the fill
// (tradeSizingFill.js): its own reservation is replaced, and EVERY OTHER CHOSEN PLAN IS RESERVED IN FULL, at the
// shares and the prices it was chosen with, whatever its own fill does this morning. So:
//   no fill is raised above its chosen size
//   room a plan does not use, or frees by being refused, is not handed to another
//   the answers do not depend on the order the plans are handed in: each is worked on the same book, and the list
//   comes back in the order of the setups' ids
//
// THEN THE COMBINED FILLS ARE CHECKED AGAINST EVERY LIMIT BEFORE ANY IS COMMITTED (A11). The book after the window is
// every position that is not one of this window's reservations, plus every fill at its own price paid, with the
// window's reservations of cash given back. It must keep the cash floor, the 3%, the 8% of distance to the stops, the
// 8% of joint stressed loss, and the 20% for each stock a fill is in. The budget and the two volume limits are each
// plan's own and were kept when it was answered. IF THE COMBINED FILLS BREAK A LIMIT, NONE IS COMMITTED: each fill
// that had a size is answered Follow it only with `window_over_limit`, naming the limits. Nothing is reduced by a
// rule of this file's making, and nothing is sold. (It can happen only when a plan that was not held down by its
// budget fills at a higher price than planned, or the book's equity rose overnight: each plan counted the others at
// their planned figures.)

import { roundUsd } from '../mandateRounding.js';
import { addDecimal, compareDecimal, subtractDecimal, toNumber } from '../setupEvaluator/evidenceValues.js';
import { shareCeilCents, shareLimitCents } from './money.js';
import { MONEY_ANSWERS, SIZING_SHARES, TRADE_SIZING_VERSION, isObject, positionUseOf } from './tradeSizing.js';
import { fillTradeOf } from './tradeSizingFill.js';

/** Why a window cannot be read at all: nothing is answered. */
export const WINDOW_UNREADABLE = Object.freeze(['plans_missing', 'plan_unnamed', 'plan_twice']);

/** The limits the combined fills are checked against, in the order they are listed. One `single_position` row for each stock. */
export const COMBINED_LIMITS = Object.freeze(['cash_kept_free', 'planned_risk', 'stop_distance', 'joint_stressed_loss', 'single_position']);

const ZERO = { m: 0n, e: 0 };
const dollarsOfCents = (cents) => ({ m: BigInt(cents), e: -2 });
const usdOf = (d) => roundUsd(toNumber(d));
const isSized = (answer) => answer.money.answer === MONEY_ANSWERS.sized;

/** A fill as the position it opens, at its own price paid: what it uses of each limit is what its own check counted. */
const fillAsPosition = (answer) => ({
  symbol: answer.setup.symbol, state: 'open', shares: answer.size.shares, stop: answer.stop.price, price: answer.entry.price,
  plannedLossPerShare: answer.perShare.usd, allowancePerShare: answer.perShare.allowance,
});

/** The combined fills against every limit: one row a limit, and whether all are kept. Null when no plan has a size. */
function combinedOf(book, answers) {
  const sized = answers.filter(isSized);
  if (sized.length === 0) return null;
  const ids = new Set(answers.map((a) => a.setup.id));
  // A sized answer was worked on a book the rule could read whole, so every position here can be read.
  const isReservation = (p) => p.state === 'chosen' && ids.has(p.id);
  const others = book.positions.filter((p) => !isReservation(p)).map(positionUseOf);
  const released = book.positions.filter(isReservation).map(positionUseOf).reduce((sum, use) => sum + use.claimCents, 0n);
  const fills = sized.map((a) => positionUseOf(fillAsPosition(a)));
  const after = [...others, ...fills];
  const total = (field, of = after) => of.reduce((sum, use) => addDecimal(sum, use[field]), ZERO);
  const equity = book.equityCents;
  const shareOf = (share) => dollarsOfCents(shareLimitCents(equity, share));
  // The cash the window's fills may spend: free cash with the window's own reservations given back, less the floor.
  const cash = dollarsOfCents(BigInt(book.freeCashCents) + released - BigInt(shareCeilCents(equity, SIZING_SHARES.cashKeptFree)));
  const stocks = [...new Set(sized.map((a) => a.setup.symbol))].sort();
  const rows = [
    { id: 'cash_kept_free', symbol: null, limit: cash, used: total('value', fills) },
    { id: 'planned_risk', symbol: null, limit: shareOf(SIZING_SHARES.plannedRisk), used: total('plannedRisk') },
    { id: 'stop_distance', symbol: null, limit: shareOf(SIZING_SHARES.stopDistance), used: total('stopDistance') },
    { id: 'joint_stressed_loss', symbol: null, limit: shareOf(SIZING_SHARES.jointStressedLoss), used: total('jointStressedLoss') },
    ...stocks.map((symbol) => ({ id: 'single_position', symbol, limit: shareOf(SIZING_SHARES.singlePosition), used: total('value', after.filter((use) => use.symbol === symbol)) })),
  ].map(({ id, symbol, limit, used }) => ({ id, symbol, kept: compareDecimal(used, limit) <= 0, limitUsd: usdOf(limit), usedUsd: usdOf(used), roomUsd: usdOf(subtractDecimal(limit, used)) }));
  return {
    kept: rows.every((row) => row.kept),
    limits: rows,
    // the fills that were checked together: committed by the caller only when every limit is kept
    checked: sized.map((a) => ({ id: a.setup.id, symbol: a.setup.symbol, shares: a.size.shares, microShares: a.size.microShares })),
  };
}

/**
 * Every chosen plan of one fill window, answered on one book.
 *
 * @param {object} a
 * @param {object} a.book    the book as it stood before the window, valued at the window's prices, holding every
 *   open position and every chosen plan (tradeSizingFill.js `fillTradeOf`)
 * @param {object[]} a.plans one for each chosen plan filling in this window: `{ setup, fill, prices, cost, health,
 *   report }`, as `fillTradeOf` takes them, without the book
 * @returns {{ version: string, at: 'fill_window', usable: boolean, why: string|null, answers: object[], combined: object|null }}
 *   `answers`: one fill answer a plan, in the order of the setups' ids. A caller commits exactly those that are
 *   `sized`. `combined`: the check of the fills together (`kept`, one row a limit in `limits`, and the fills that were
 *   `checked`), or null when none had a size.
 */
export function fillWindowOf(asked) {
  const { book = null, plans = null } = isObject(asked) ? asked : {};
  const out = { version: TRADE_SIZING_VERSION, at: 'fill_window', usable: false, why: null, answers: [], combined: null };
  // A window is a list of plans, each a setup named once: the answers are told apart, and put in order, by that name.
  if (!Array.isArray(plans) || plans.length === 0) return { ...out, why: 'plans_missing' };
  const ids = plans.map((plan) => (isObject(plan) && isObject(plan.setup) && typeof plan.setup.id === 'string' && plan.setup.id.length > 0 ? plan.setup.id : null));
  if (ids.includes(null)) return { ...out, why: 'plan_unnamed' };
  if (new Set(ids).size !== ids.length) return { ...out, why: 'plan_twice' };

  const alone = plans.map((plan) => fillTradeOf({ ...plan, book })).sort((a, b) => (a.setup.id < b.setup.id ? -1 : 1));
  const combined = combinedOf(book, alone);
  if (combined === null || combined.kept) return { ...out, usable: true, answers: alone, combined };
  // The combined fills break a limit: none is committed. Each that had a size keeps its limits, for the record, and
  // takes no money.
  const over = combined.limits.filter((row) => !row.kept).map(({ id, symbol }) => (symbol === null ? { id } : { id, symbol }));
  const refused = (answer) => ({ ...answer, size: null, money: { answer: MONEY_ANSWERS.followOnly, reasons: [{ code: 'window_over_limit', input: 'plans', limits: over }] } });
  return { ...out, usable: true, answers: alone.map((answer) => (isSized(answer) ? refused(answer) : answer)), combined };
}
