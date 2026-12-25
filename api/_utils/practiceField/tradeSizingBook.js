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
// of distance to the stops, the 8% of joint stressed loss, and the 20% and the two volume limits for each stock a
// fill is in. (The budget is each plan's own and was kept when it was answered.) Each limit is checked twice:
//   WITHIN THE LIMIT     the book after the window keeps it: every position that is not one of this window's
//                        reservations, plus every fill at its own price paid, with the window's reservations of cash
//                        given back
//   NO FREED ROOM USED   "room freed that morning is not handed out again": what the fills take ABOVE what their own
//                        plans had reserved (a fill at a higher price than planned takes more) must fit in the room no
//                        plan had a claim on before the window. A plan that is cut, or refused, or handed in wrongly,
//                        stays counted at what it reserved: the room it leaves absorbs nothing of another fill.
// IF THE COMBINED FILLS BREAK A LIMIT EITHER WAY, NONE IS COMMITTED: each fill that had a size is answered Follow it
// only with `window_over_limit`, naming the limits. Nothing is reduced by a rule of this file's making, and nothing is
// sold.
//
// A SAFEGUARD SINCE ASTRA'S RULING OF 24 DEC 2026 (question 1). Every fill is now held, by its own check, to what its
// own plan reserved of cash, of exposure, of planned loss and of stressed loss (tradeSizing.js, the plan's own
// reservations). So no fill takes more of those than its plan had reserved, the fills together stay within what the
// plans together had reserved, and both checks of each of those limits are kept. The distance to the stops is not
// reserved plan by plan, and both of its checks are kept too: each share's stressed loss covers its distance to its
// stop, both limits are 8%, and a fill that uses more distance than it reserved passed its own stressed-loss check
// beside every other plan's whole reservation. (Before the ruling two fills at higher prices could pass a limit
// together: on a book full on a limit, by the millionths of a dollar that rounding had left over.) The combined check
// stays, and with it the last check of cash on the ledger's whole cents, which is the caller's: if an invariant ever
// fails, nothing is committed and the limit is named.
//
// THE TWO VOLUME LIMITS ARE THE STOCK'S IN THIS WINDOW (Astra, 24 Dec 2026, question 2), across families:
//   ONE READING A STOCK  the plans of one stock share one opening half hour and one day's volume. Where the readings
//                        handed in for one stock are not the same reading, none can be trusted for it, and each of
//                        the stock's plans is refused before any is sized (`readings_differ`): the opening volume
//                        unknown for readings of the opening half hour, the daily volume unknown for readings of the
//                        20-session dollar volume (Astra's review of session 2, question 19). Other stocks go on.
//                        A reading is held against every stock its plan is said to be of: by the setup handed in
//                        and by the stock the setup's id names.
//                        (Before that ruling each plan's own check used its own reading of the dollar volume, and
//                        the fills together were held to the smallest reading AMONG THE FILLS THAT WENT THROUGH: a
//                        plan refused on a smaller reading took that reading out of the check with it.)
//   SHARED OUT           each plan's own check gives it its part of the 1% (by the shares it was chosen with, among
//                        every plan the book held for the stock in this window) and holds its dollars to the 0.1%
//                        less what the stock's other plans claim. A plan that fails, is cut, or is not handed in keeps
//                        its part.
//   CHECKED AGAIN        the fills of each stock together, before any is committed: their shares against the 1%, and
//                        their dollars against the 0.1%, a row for each stock.
// WHICH PLANS ARE IN A STOCK'S WINDOW is read from the book as it stood before the window (each chosen plan's record
// names its entry session and its window), never from the fills that went through. So the book handed in must be that
// book: one in which a plan of this window is already an open position has lost that plan from its stock's group.
//   A RECORD THAT PUTS ITS PLAN IN ANOTHER ENTRY SESSION THAN ITS SETUP DOES  is refused by its own check
//                        (`plan_unusable`, naming `entrySession`). The record and the setup do not agree on the
//                        session it fills in, so whether it is a plan of this window cannot be told, and the stock's
//                        other plans may have been shared out without it. The stock's group cannot be named: none of the
//                        stock's other plans is filled, and each that had a size names the record
//                        (`book_position_unusable`, `GROUP_NOT_AS_RECORDED`).
//                        A plan that fails keeps its part of the stock's volume, and here its part cannot be worked.
//                        Such a plan is its stock's whatever symbol the setup handed in for it says: it is held
//                        against the stock its id names as well.
//   A RECORD WHOSE SYMBOL IS NOT THE STOCK ITS ID NAMES  is held by each plan's own check, before any plan is grouped
//                        with its stock (tradeSizing.js, the book): no plan of either stock is filled beside it,
//                        whether or not its own plan is handed in to this window.
//   A RECORD ON ANOTHER ENTRY SESSION THAN ITS ID GIVES  (Astra, 25 Dec 2026, question 25) is held the same way, by
//                        each plan's own check: the session after the id's night, a trading day of the market
//                        calendar. No plan of its stock is filled beside it, handed in or not. (So where the record
//                        is the one that is wrong, the stock's other plans are refused before this file looks. The
//                        protection two paragraphs up still answers where the SETUP handed in for a plan is not the
//                        one its id names, so that the rule reads another entry session from it than the plan's true
//                        record says: handed in under another stock's name, or with a signal session that is not
//                        its id's night. The record it names may then be the true one: which of the two is wrong
//                        cannot be told here, and the stock's other plans are not filled.)
//   A PLAN HANDED IN THAT THE BOOK HOLDS NO RECORD OF  (Astra, 25 Dec 2026, question 24) says so itself
//                        (`plan_not_chosen`), and goes on saying it. (The book holds no record of a plan IN A STOCK
//                        where no position carries the plan's id in that stock. So a plan handed in as one stock's
//                        under an id that only a position of ANOTHER stock carries has no record in the stock it is
//                        handed in as. It is held the same way against that stock. Its own check answers it against
//                        the position its id finds, in words of its own, and not with `plan_not_chosen`.) The book
//                        handed in is then not the book that
//                        stood before the window for that plan's stock: a plan said to fill this morning reserved
//                        nothing in it, so the stock's other plans were shared out without it. None of them is
//                        filled: each names the plan (`book_position_unusable`, `PLAN_HAS_NO_RECORD`), the ones
//                        that had no size for a reason of their own as well, beside that reason. (Two things apart:
//                        beside a position that cannot be read at all the plan is named and no why is said, as ever;
//                        and a plan whose option is locked is left as it is.) Whose such a
//                        plan is is told as a reading's stock is: by the setup handed in and by the stock its id
//                        names. Other stocks go on. A RESERVATION WHOSE PLAN IS NOT HANDED IN KEEPS ITS PART, as
//                        ever: the stock's other plan is shared out beside it.

import { roundUsd } from '../mandateRounding.js';
import { addDecimal, compareDecimal, multiplyDecimal, subtractDecimal, toDecimal, toNumber } from '../setupEvaluator/evidenceValues.js';
import { shareCeilCents, shareLimitCents } from './money.js';
import { DAILY_VOLUME_ONE_IN, FOLLOW_ONLY_REASONS, MONEY_ANSWERS, OPENING_VOLUME_ONE_IN, SIZING_SHARES, TRADE_SIZING_VERSION, isObject, positionUseOf, stockOfId } from './tradeSizing.js';
import { fillTradeOf } from './tradeSizingFill.js';

/** Why a window cannot be read at all: nothing is answered. */
export const WINDOW_UNREADABLE = Object.freeze(['plans_missing', 'plan_unnamed', 'plan_twice']);

/**
 * The limits the combined fills are checked against, in the order they are listed. The last three have one row for
 * each stock a fill is in: the 20%, and the stock's two volume limits in this window.
 */
export const COMBINED_LIMITS = Object.freeze(['cash_kept_free', 'planned_risk', 'stop_distance', 'joint_stressed_loss', 'single_position', 'daily_volume', 'opening_volume']);

/** Why a stock's opening volume, or its daily dollar volume, is unknown to every one of its plans: the readings handed in for it are not one reading. */
export const READINGS_DIFFER = 'readings_differ';

/**
 * Why a stock's other plans are not filled: a plan handed in for this window is, by its own record in the book, a plan
 * of another entry session, so the plans the stock's volume is shared among cannot be named.
 */
export const GROUP_NOT_AS_RECORDED = 'record_names_another_entry_session';

/**
 * Why a stock's other plans are not filled: a plan handed in for this window as a plan of the stock has no record in
 * the book in that stock, so the plans the stock's volume is shared among cannot be named (Astra, 25 Dec 2026,
 * question 24). (Its own answer says `plan_not_chosen` where the book holds nothing under its id at all. Where only a
 * position of another stock carries its id, its own check answers it against that position, in words of its own.)
 */
export const PLAN_HAS_NO_RECORD = 'plan_handed_in_has_no_record';

const ZERO = { m: 0n, e: 0 };
const D = toDecimal;
const times = (a, n) => multiplyDecimal(a, D(n));
const least = (list) => list.reduce((a, b) => (compareDecimal(a, b) <= 0 ? a : b));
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
    return { symbol: reserved.symbol, entrySession: reserved.entrySession, reserved: { ...reserved, cash: dollarsOfCents(reserved.claimCents) }, fill: fill === null ? null : { ...fill, cash: fill.value } };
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
  // THE STOCK'S TWO VOLUME LIMITS, CHECKED AGAIN FOR ITS FILLS TOGETHER (Astra, 24 Dec 2026, question 2). Every sized
  // fill was worked on this book valued on its own entry session, so the window's session is the book's.
  const session = book.marksSession;
  const fillsIn = (symbol) => sized.filter((a) => a.setup.symbol === symbol);
  // The 0.1%: the dollars of the stock's fills, beside what its plans of this window that were NOT HANDED IN still
  // claim, against one dollar in a thousand of its average daily dollar volume (one reading a stock: `fillWindowOf`
  // saw to that before any plan was sized, so the fills here all carry the one reading every plan of the stock was
  // handed). A plan that was handed in and takes no fill is not in `used`, as in every row above: its claim is counted
  // in the second check, where the room it leaves absorbs nothing. Judged both ways, like the limits above. Each side
  // is written thousand-fold, so no division is made.
  const dailyRow = (symbol) => {
    const inWindow = (use) => use.symbol === symbol && use.entrySession === session;
    const mine = plans.filter(inWindow);
    const filled = mine.filter((plan) => plan.fill !== null);
    const volume = least(fillsIn(symbol).map((a) => D(a.inputs.dollarVolume.value)));
    const held = sum(others.filter((use) => use.state === 'chosen' && inWindow(use)), 'value');
    const used = addDecimal(held, sum(filled.map((plan) => plan.fill), 'value'));
    const above = filled.reduce((total, plan) => addDecimal(total, neverBelowZero(subtractDecimal(plan.fill.value, plan.reserved.value))), ZERO);
    const claimed = addDecimal(held, sum(mine.map((plan) => plan.reserved), 'value'));
    const withinLimit = compareDecimal(times(used, DAILY_VOLUME_ONE_IN), volume) <= 0;
    const withinReserved = compareDecimal(times(above, DAILY_VOLUME_ONE_IN), neverBelowZero(subtractDecimal(volume, times(claimed, DAILY_VOLUME_ONE_IN)))) <= 0;
    const limitUsd = roundUsd(toNumber(volume) / DAILY_VOLUME_ONE_IN);
    return {
      id: 'daily_volume', symbol, kept: withinLimit && withinReserved, withinLimit, withinReserved,
      limitUsd, usedUsd: usdOf(used), roomUsd: roundUsd(toNumber(subtractDecimal(volume, times(used, DAILY_VOLUME_ONE_IN))) / DAILY_VOLUME_ONE_IN),
      aboveReservedUsd: usdOf(above), freeBeforeUsd: roundUsd(toNumber(neverBelowZero(subtractDecimal(volume, times(claimed, DAILY_VOLUME_ONE_IN)))) / DAILY_VOLUME_ONE_IN),
    };
  };
  // The 1%: the shares of the stock's fills against one share in a hundred of its opening half hour (one reading a
  // stock: `fillWindowOf` saw to that). A count of shares, not dollars.
  const openingRow = (symbol) => {
    const fills = fillsIn(symbol);
    const opening = least(fills.map((a) => D(a.inputs.fill.openingVolumeShares)));
    const used = fills.reduce((total, a) => addDecimal(total, { m: BigInt(a.size.microShares), e: -6 }), ZERO);
    const kept = compareDecimal(times(used, OPENING_VOLUME_ONE_IN), opening) <= 0;
    return {
      id: 'opening_volume', symbol, kept, withinLimit: kept, withinReserved: true,
      limitShares: toNumber(opening) / OPENING_VOLUME_ONE_IN, usedShares: toNumber(used), roomShares: toNumber(subtractDecimal(opening, times(used, OPENING_VOLUME_ONE_IN))) / OPENING_VOLUME_ONE_IN,
    };
  };
  const rows = [
    rowOf('cash_kept_free', null, cash, 'cash', []),
    rowOf('planned_risk', null, shareOf(SIZING_SHARES.plannedRisk), 'plannedRisk', others),
    rowOf('stop_distance', null, shareOf(SIZING_SHARES.stopDistance), 'stopDistance', others),
    rowOf('joint_stressed_loss', null, shareOf(SIZING_SHARES.jointStressedLoss), 'jointStressedLoss', others),
    ...stocks.map((symbol) => rowOf('single_position', symbol, shareOf(SIZING_SHARES.singlePosition), 'value', others)),
    ...stocks.map(dailyRow),
    ...stocks.map(openingRow),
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

  // ONE READING A STOCK (Astra, 24 Dec 2026, question 2): the plans of one stock share one opening half hour. Where the
  // readings handed in for a stock are not the same reading (one missing beside one given, two values, two sessions),
  // none is trusted for it: every plan of that stock is asked with the opening volume unknown, and says why.
  // (A reading is told from another by words made here, never by writing the caller's own values out: a value that
  // cannot be written out, a whole number of the big kind among them, is no reading, and each plan's own check says so.)
  const partOf = (x) => (x === undefined || x === null ? 'none' : ['number', 'string', 'boolean'].includes(typeof x) ? `${typeof x} ${String(x)}` : typeof x);
  const readingOf = (plan) => {
    const v = isObject(plan.fill) ? plan.fill.openingVolume : null;
    return JSON.stringify(isObject(v) ? [v.ok === true, partOf(v.value), partOf(v.session)] : null);
  };
  // THE SAME FOR THE STOCK'S DAILY DOLLAR VOLUME (Astra's review of session 2, question 19): one trusted reading a
  // stock in this window, across families. A reading is its answer, its value and the sessions it says it covers.
  // Where the readings handed in for a stock are not one reading, every plan of that stock is asked with the daily
  // volume unknown, before any is sized: no plan's fill is checked on a reading another plan of the stock contradicts.
  const dailyOf = (plan) => {
    const v = isObject(plan.prices) ? plan.prices.dollarVolume : null;
    const w = isObject(v) && isObject(v.window) ? v.window : null;
    return JSON.stringify(isObject(v) ? [v.ok === true, partOf(v.value), w === null ? null : [partOf(w.sessions), partOf(w.from), partOf(w.to)]] : null);
  };
  // WHOSE A READING IS (the fresh review of Part 3): every stock its plan is said to be of, by the setup handed in and
  // by the stock the setup's id names. They are one stock for every setup the rule can read. Where they are two, the
  // plan fails by its own check, and its reading still stands against both stocks': a plan of the stock handed in
  // under another stock's name does not take its reading out of the stock's readings with it. (A plan that names no
  // stock either way is nobody's: its reading stands against no other.)
  const stocksOf = (plan) => [plan.setup.symbol, stockOfId(plan.setup.id)].filter((stock) => typeof stock === 'string');
  const readings = new Map();
  const dailies = new Map();
  for (const plan of plans) {
    for (const stock of stocksOf(plan)) {
      readings.set(stock, (readings.get(stock) ?? new Set()).add(readingOf(plan)));
      dailies.set(stock, (dailies.get(stock) ?? new Set()).add(dailyOf(plan)));
    }
  }
  const oneIn = (sets, plan) => stocksOf(plan).every((stock) => sets.get(stock).size === 1);
  const withOpening = (plan) => (oneIn(readings, plan) ? plan : { ...plan, fill: { ...(isObject(plan.fill) ? plan.fill : {}), openingVolume: { ok: false, reason: READINGS_DIFFER } } });
  const withDaily = (plan) => (oneIn(dailies, plan) ? plan : { ...plan, prices: { ...(isObject(plan.prices) ? plan.prices : {}), dollarVolume: { ok: false, reason: READINGS_DIFFER } } });
  const asAsked = (plan) => withDaily(withOpening(plan));

  const each = plans.map((plan) => fillTradeOf({ ...asAsked(plan), book })).sort((a, b) => (a.setup.id < b.setup.id ? -1 : 1));
  // A PLAN HANDED IN HERE THAT ITS OWN RECORD PUTS IN ANOTHER ENTRY SESSION (the header): its own check has refused it,
  // naming `entrySession`. The stock's other plans were shared out without it, so none of them is filled: each says
  // which record, and keeps the rest of its answer for the record.
  const strays = each.filter((a) => a.money.reasons.some((r) => r.code === 'plan_unusable' && r.fields.includes('entrySession')));
  // WHOSE SUCH A PLAN IS (the fresh review's second look at Part 3) is told as a reading's stock is: by the setup
  // handed in and by the stock its id names. One handed in under another symbol is still its own stock's.
  const stocksById = new Map(plans.map((plan) => [plan.setup.id, stocksOf(plan)]));
  const ofOneStock = (a, b) => stocksById.get(a.setup.id).some((stock) => stocksById.get(b.setup.id).includes(stock));
  // A PLAN HANDED IN HERE THAT THE BOOK HOLDS NO RECORD OF (Astra, 25 Dec 2026, question 24; the header). The other
  // plans of every stock it is said to be of, by its setup's symbol or by its id, are not filled: each names it. A
  // plan of another stock is answered as ever. Its own answer stands: `plan_not_chosen` where the book holds nothing
  // under its id.
  // THE BOOK HOLDS NO RECORD OF A PLAN IN A STOCK where no position of the book carries the plan's id in that stock
  // (the second readers of Part 4). A plan with no record at all is so in every stock it is said to be of. A plan
  // handed in under one stock's symbol with the id of ANOTHER stock's position is so in the stock its symbol says:
  // its own check answers it against the position its id finds (refused, or its option locked), and says nothing of
  // a plan with no record, so it is asked of the book here. Which of its two fields is the wrong one cannot be told.
  // ANY POSITION OF THE STOCK UNDER THE PLAN'S ID COUNTS AS ITS RECORD HERE, whatever its state. Where that is the
  // plan's own record written as an open position, it is question 23's, which stays with task 7.1. Where the plan's
  // record is gone AND it is handed in under the id of another position of its own stock, it is taken for that
  // position's plan: two things wrong at once, which nothing handed in tells from that position's own plan handed
  // in with the wrong levels (the build record, section 21). A book whose positions cannot be listed is unknown to
  // every plan, and each says so.
  const listed = isObject(book) && Array.isArray(book.positions) ? book.positions.filter(isObject) : null;
  const noRecordIn = new Map(plans.map((plan) => [plan.setup.id, listed === null ? [] : stocksOf(plan).filter((stock) => !listed.some((p) => p.id === plan.setup.id && p.symbol === stock))]));
  // (named in the order of their ids, whatever order the plans were handed in: the second look at Part 4's fixes)
  const unrecordedBeside = (answer) => [...noRecordIn].filter(([id, stocks]) => id !== answer.setup.id && stocks.some((stock) => stocksById.get(answer.setup.id).includes(stock))).map(([id]) => id).sort();
  const besideOf = (list, answer) => list.filter((s) => s.setup.id !== answer.setup.id && ofOneStock(s, answer)).map((s) => s.setup.id);
  // why a plan's stock cannot be grouped, each with the plans named for it; `because` where there is one why, and
  // `causes` (the plans of each) where there are both. A plan named under the first why is not named again under the
  // second (one handed in under another stock's symbol, whose record is on another entry session, is both).
  const whyNot = (answer) => {
    const astray = besideOf(strays, answer);
    return [[GROUP_NOT_AS_RECORDED, astray], [PLAN_HAS_NO_RECORD, unrecordedBeside(answer).filter((id) => !astray.includes(id))]].filter(([, ids]) => ids.length > 0);
  };
  const ungrouped = (answer, found) => ({
    ...answer, size: null,
    money: {
      answer: MONEY_ANSWERS.followOnly,
      reasons: [{
        code: 'book_position_unusable', input: 'book.positions', ids: [...new Set(found.flatMap(([, ids]) => ids))].sort(), unnamed: 0,
        ...(found.length === 1 ? { because: found[0][0] } : { causes: Object.fromEntries(found) }),
      }],
    },
  });
  // A PLAN OF THE STOCK THAT HAD NO SIZE FOR A REASON OF ITS OWN NAMES THE PLAN WITH NO RECORD TOO (the fresh review of
  // Part 4; Astra: "Refuse the other plans of every stock identified by its setup symbol or ID, with the offending ID
  // named"). Its own reasons are kept, and this one stands among them in the fixed order. Where its own check has
  // already named records of the book that cannot be used, the plan is added to those, each under its own why; where
  // a position that cannot be read at all is among them no why is said, as ever. A plan its own check has named
  // already is not named a second time. (The older protection, the first of the two whys, is as it was: it is said
  // by the plans that had a size. An option that is locked is not a refusal of this rule's, and is left as it is.)
  const besideOwn = (answer) => {
    const held = answer.money.reasons.find((r) => r.code === 'book_position_unusable') ?? null;
    const more = unrecordedBeside(answer).filter((id) => held === null || !held.ids.includes(id));
    if (more.length === 0) return answer;
    const found = [[PLAN_HAS_NO_RECORD, more]];
    const whys = held === null ? found : held.because !== undefined ? [[held.because, [...held.ids]], ...found] : held.causes !== undefined ? [...Object.entries(held.causes), ...found] : null;
    const reason = {
      code: 'book_position_unusable', input: 'book.positions', ids: [...(held?.ids ?? []), ...more].sort(), unnamed: held?.unnamed ?? 0,
      ...(whys === null ? {} : whys.length === 1 ? { because: whys[0][0] } : { causes: Object.fromEntries(whys) }),
    };
    const placeOf = (r) => FOLLOW_ONLY_REASONS.indexOf(r.code);
    return { ...answer, money: { ...answer.money, reasons: [...answer.money.reasons.filter((r) => r !== held), reason].sort((a, b) => placeOf(a) - placeOf(b)) } };
  };
  const alone = each.map((answer) => {
    if (isSized(answer)) return whyNot(answer).length > 0 ? ungrouped(answer, whyNot(answer)) : answer;
    return answer.money.answer === MONEY_ANSWERS.followOnly ? besideOwn(answer) : answer;
  });
  const combined = combinedOf(book, alone);
  if (combined === null || combined.kept) return { ...out, usable: true, answers: alone, combined };
  // The combined fills break a limit: none is committed. Each that had a size keeps its limits, for the record, and
  // takes no money.
  const over = combined.limits.filter((row) => !row.kept);
  // the limits by name, each once, as `no_room` names them; beside them the stocks whose own limit it is, each once
  const reason = { code: 'window_over_limit', input: 'plans', limits: [...new Set(over.map((row) => row.id))], stocks: [...new Set(over.filter((row) => row.symbol !== null).map((row) => row.symbol))] };
  const refused = (answer) => ({ ...answer, size: null, money: { answer: MONEY_ANSWERS.followOnly, reasons: [{ ...reason, limits: [...reason.limits], stocks: [...reason.stocks] }] } });
  return { ...out, usable: true, answers: alone.map((answer) => (isSized(answer) ? refused(answer) : answer)), combined };
}
