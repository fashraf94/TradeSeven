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
// THEN THE COMBINED FILLS ARE CHECKED AGAINST EVERY LIMIT BEFORE ANY IS COMMITTED (A11): the cash floor, the 3%, the 8%
// of distance to the stops, the 8% of joint stressed loss, and the 20% for each stock a fill is in. (The budget and the
// two volume limits are each plan's own and were kept when it was answered.) Each limit is checked twice:
//   WITHIN THE LIMIT     the book after the window keeps it: every position that is not one of this window's
//                        reservations, plus every fill at its own price paid, with the window's reservations of cash
//                        given back
//   NO FREED ROOM USED   "room freed that morning is not handed out again": what the fills take ABOVE what their own
//                        plans had reserved (a fill at a higher price than planned takes more) must fit in the room no
//                        plan had a claim on before the window. A plan that is cut, or refused, or handed in wrongly,
//                        stays counted at what it reserved: the room it leaves absorbs nothing of another fill.
// IF THE COMBINED FILLS BREAK A LIMIT EITHER WAY, NONE IS COMMITTED: each fill that had a size is answered Follow it
// only with `window_over_limit`, naming the limits. Nothing is reduced by a rule of this file's making, and nothing is
// sold. It takes at least two fills of the window that EACH take more of one limit than their own plans had reserved:
// one such fill alone always fits in the room no plan had claimed, because its own check counted every other plan at
// what it reserved. A fill takes more than its plan reserved when a share costs more, or plans to lose more, that
// morning than the night before: at a higher price paid. A changed equity alone refuses nothing.
// KNOWN, AND A QUESTION FOR THE PLAN THREAD: on a book that is full on a limit, the room no plan had claimed is what
// rounding a plan's shares down left over, a few millionths of a dollar. Two fills at new prices round to other
// remainders and can pass the limit by less than that. Every fill of the window is then refused, and in dollars and
// cents the row shows the limit met exactly (`withinLimit` and `withinReserved` are judged on the exact figures).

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
const neverBelowZero = (a) => (a.m < 0n ? ZERO : a);
const sum = (uses, field) => uses.reduce((total, use) => addDecimal(total, use[field]), ZERO);
const dollarsOfCents = (cents) => ({ m: BigInt(cents), e: -2 });
const usdOf = (d) => roundUsd(toNumber(d));
const isSized = (answer) => answer.money.answer === MONEY_ANSWERS.sized;

/** A fill as the position it opens, at its own price paid: what it uses of each limit is what its own check counted. */
const fillAsPosition = (answer) => ({
  symbol: answer.setup.symbol, state: 'open', shares: answer.size.shares, stop: answer.stop.price, price: answer.entry.price,
  plannedLossPerShare: answer.perShare.usd, allowancePerShare: answer.perShare.allowance,
});

/**
 * The combined fills against every limit: one row a limit, and whether all are kept. Null when no plan has a size.
 * A row is `kept` when it is `withinLimit` (the book after the fills: `usedUsd` against `limitUsd`) and
 * `withinReserved` (no freed room used: `aboveReservedUsd`, what the fills take above their own plans' reservations,
 * against `freeBeforeUsd`, the room no plan had a claim on before the window).
 */
function combinedOf(book, answers) {
  const sized = answers.filter(isSized);
  if (sized.length === 0) return null;
  const ids = new Set(answers.map((a) => a.setup.id));
  // A sized answer was worked on a book the rule could read whole, so every position here can be read.
  const isReservation = (p) => p.state === 'chosen' && ids.has(p.id);
  const others = book.positions.filter((p) => !isReservation(p)).map(positionUseOf);
  // Every plan of the window as the book reserved it, and its fill beside it: none for a plan that takes no fill. In
  // dollars of cash a reservation is its claim (whole cents, rounded up) and a fill is its shares at its price paid.
  const fillOf = new Map(sized.map((a) => [a.setup.id, positionUseOf(fillAsPosition(a))]));
  const plans = book.positions.filter(isReservation).map((p) => {
    const reserved = positionUseOf(p);
    const fill = fillOf.get(p.id) ?? null;
    return { symbol: reserved.symbol, reserved: { ...reserved, cash: dollarsOfCents(reserved.claimCents) }, fill: fill === null ? null : { ...fill, cash: fill.value } };
  });
  const equity = book.equityCents;
  const shareOf = (share) => dollarsOfCents(shareLimitCents(equity, share));
  // One limit: `beside` is what the positions that are no plan of this window already use of it.
  const rowOf = (id, symbol, limit, field, beside) => {
    const inRow = (use) => symbol === null || use.symbol === symbol;
    const mine = plans.filter(inRow);
    const filled = mine.filter((plan) => plan.fill !== null);
    const held = sum(beside.filter(inRow), field);
    const used = addDecimal(held, sum(filled.map((plan) => plan.fill), field));
    const above = filled.reduce((total, plan) => addDecimal(total, neverBelowZero(subtractDecimal(plan.fill[field], plan.reserved[field]))), ZERO);
    const freeBefore = neverBelowZero(subtractDecimal(limit, addDecimal(held, sum(mine.map((plan) => plan.reserved), field))));
    const withinLimit = compareDecimal(used, limit) <= 0;
    const withinReserved = compareDecimal(above, freeBefore) <= 0;
    return {
      id, symbol, kept: withinLimit && withinReserved, withinLimit, withinReserved,
      limitUsd: usdOf(limit), usedUsd: usdOf(used), roomUsd: usdOf(subtractDecimal(limit, used)), aboveReservedUsd: usdOf(above), freeBeforeUsd: usdOf(freeBefore),
    };
  };
  // The cash the window's fills may spend: free cash with the window's own reservations given back, less the floor.
  // No other position is beside them in it: free cash already leaves every other claim out.
  const claims = sum(plans.map((plan) => plan.reserved), 'cash');
  const cash = subtractDecimal(addDecimal(dollarsOfCents(book.freeCashCents), claims), dollarsOfCents(shareCeilCents(equity, SIZING_SHARES.cashKeptFree)));
  const stocks = [...new Set(sized.map((a) => a.setup.symbol))].sort();
  const rows = [
    rowOf('cash_kept_free', null, cash, 'cash', []),
    rowOf('planned_risk', null, shareOf(SIZING_SHARES.plannedRisk), 'plannedRisk', others),
    rowOf('stop_distance', null, shareOf(SIZING_SHARES.stopDistance), 'stopDistance', others),
    rowOf('joint_stressed_loss', null, shareOf(SIZING_SHARES.jointStressedLoss), 'jointStressedLoss', others),
    ...stocks.map((symbol) => rowOf('single_position', symbol, shareOf(SIZING_SHARES.singlePosition), 'value', others)),
  ];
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
 *   `checked`), or null when none had a size. A fill refused by that check says `window_over_limit` with the limits'
 *   names in `limits` and, for the 20%, the stocks in `stocks`.
 */
export function fillWindowOf(asked) {
  const { book = null, plans = null } = isObject(asked) ? asked : {};
  const out = { version: TRADE_SIZING_VERSION, at: 'fill_window', usable: false, why: null, answers: [], combined: null };
  // A window is a list of plans, each a setup named once: the answers are told apart, and put in order, by that name.
  if (!Array.isArray(plans) || plans.length === 0) return { ...out, why: 'plans_missing' };
  // (`Array.from` reads a gap in the list as a plan with no name, where `map` would pass over it.)
  const ids = Array.from(plans, (plan) => (isObject(plan) && isObject(plan.setup) && typeof plan.setup.id === 'string' && plan.setup.id.length > 0 ? plan.setup.id : null));
  if (ids.includes(null)) return { ...out, why: 'plan_unnamed' };
  if (new Set(ids).size !== ids.length) return { ...out, why: 'plan_twice' };

  const alone = plans.map((plan) => fillTradeOf({ ...plan, book })).sort((a, b) => (a.setup.id < b.setup.id ? -1 : 1));
  const combined = combinedOf(book, alone);
  if (combined === null || combined.kept) return { ...out, usable: true, answers: alone, combined };
  // The combined fills break a limit: none is committed. Each that had a size keeps its limits, for the record, and
  // takes no money.
  const over = combined.limits.filter((row) => !row.kept);
  // the limits by name, each once, as `no_room` names them; the stocks whose 20% it is beside them
  const reason = { code: 'window_over_limit', input: 'plans', limits: [...new Set(over.map((row) => row.id))], stocks: over.filter((row) => row.symbol !== null).map((row) => row.symbol) };
  const refused = (answer) => ({ ...answer, size: null, money: { answer: MONEY_ANSWERS.followOnly, reasons: [{ ...reason, limits: [...reason.limits], stocks: [...reason.stocks] }] } });
  return { ...out, usable: true, answers: alone.map((answer) => (isSized(answer) ? refused(answer) : answer)), combined };
}
