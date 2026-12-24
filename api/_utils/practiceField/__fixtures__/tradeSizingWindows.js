// api/_utils/practiceField/__fixtures__/tradeSizingWindows.js
//
// Beta task 6.2: what the test files of the fill window share (tradeSizingBook.js): tradeSizingBook.test.js on the rule
// as it is, tradeSizingBook.grid.test.js on Astra's two grids of marks, and tradeSizingBook.safeguard.test.js on fills
// that were not held to their own reservations. Plans chosen in turn on one book, plans written by hand, made-up
// windows from a fixed seed, and the combined check worked a second way (the fixtures' exact fractions, sharing
// nothing with the rule's own decimals). NO PRICE HERE IS REAL.

import { sizeTradeOf, plannedPositionOf } from '../tradeSizing.js';
import {
  ENTRY, WINDOW, sizingInput, roundInput, onLevels, emptyBook, setupOf, averageLevels, breakdownLevels, position, planAtFill,
  ratio, whole, plus, times, against, centsDown, centsUp,
} from './tradeSizingCases.js';
import { sequenceOf, wholeOf, pick, fourPlaces, madeUpInputs, usesOf, cents } from './tradeSizingMadeUp.js';

/** A sizing input's setup in another stock: the pullback's levels (`tf1`) under another name. */
export const inStock = (symbol, made = sizingInput()) => { made.setup = setupOf(made.setup.levels, { symbol }); return made; };

/**
 * The second family's setup (`dv1`) in a stock, by the scan's own rule for it: the stop is the average less one range,
 * 96.7436 on the figures left as they are (the pullback's is 96.7459), and the target the high.
 */
export const averageIn = (symbol, made = sizingInput(), { close = 100.4, average = 99.8, atr = 3.0564, high = 108.4 } = {}) => {
  made.setup = setupOf(averageLevels({ close, average, atr, high }), { symbol, family: 'dv1' });
  return made;
};

/** The third family's setup (`ct1`) in a stock, by the scan's own rule for it: the pullback's stop, the average as its target. */
export const breakdownIn = (symbol, made = sizingInput(), { close = 100.4, low = 97.51, atr = 3.0564, average = 108.4 } = {}) => {
  made.setup = setupOf(breakdownLevels({ close, low, atr, average }), { symbol, family: 'ct1', pattern: 'failed_breakdown_reclaim' });
  return made;
};

/** One plan handed to the one window, without its book. */
export const atWindow = (input, at = {}) => planAtFill(input, { window: WINDOW, ...at });

export const everyOrderOf = (list) => (list.length < 2 ? [list] : list.flatMap((first, i) => everyOrderOf([...list.slice(0, i), ...list.slice(i + 1)]).map((rest) => [first, ...rest])));

/** Frozen all the way down: a book and plans that cannot be written to. */
export const frozen = (x) => { if (x !== null && typeof x === 'object' && !Object.isFrozen(x)) { Object.freeze(x); Object.values(x).forEach(frozen); } return x; };

/** A fraction of whole numbers as a number of dollars (or of shares), for showing beside the rule's own rounded figure. */
export const dollarsOf = (f) => Number(f.n) / Number(f.d);

/** Each input chosen in turn on one book, every earlier plan reserved; then that book as it stands the next morning. */
export function chosenOn(book, inputs) {
  let now = { ...book, positions: book.positions.map((p) => ({ ...p })) };
  const choices = [];
  for (const input of inputs) {
    const choice = sizeTradeOf({ ...input, book: now });
    const plan = plannedPositionOf(choice);
    choices.push(choice);
    if (plan !== null) now = { ...now, freeCashCents: now.freeCashCents - plan.reservedCents, positions: [...now.positions, plan] };
  }
  return { choices, book: { ...now, marksSession: ENTRY } };
}

/**
 * A PLAN'S RECORD WRITTEN BY HAND, for the books a choice seldom leaves: the record the choice makes for this setup on
 * an empty book, at another number of shares, claiming what those shares cost at the planned price (whole cents, up).
 */
export function byHand(input, shares) {
  const as = plannedPositionOf(sizeTradeOf({ ...input, book: emptyBook() }));
  const record = { ...as, shares };
  return { input, record: { ...record, reservedCents: Number(usesOf([record]).claimCents) } };
}

/** A fill as the position it opens, at its own price paid: what the second arithmetic measures of it. */
export const fillAsPosition = (a) => ({ id: a.setup.id, symbol: a.setup.symbol, shares: a.size.shares, price: a.entry.price, stop: a.stop.price, plannedLossPerShare: a.perShare.usd, allowancePerShare: a.perShare.allowance });

/**
 * THE COMBINED CHECK WORKED A SECOND WAY. `alone` is each plan's own answer on the one book. One row a limit, and one
 * for each stock a fill is in, each judged twice:
 *   within the limit     the book after the window (every position that is not one of the window's reservations, and
 *                        every fill at its own price paid) against what the limit allows
 *   no freed room used   every plan of the window counted at the LARGER of its fill and what it reserved, one with no
 *                        fill at what it reserved, against the larger of the limit and the book as it stood before the
 *                        window. (The file under test words it another way: what the fills take above their own
 *                        reservations, against the room no plan had a claim on. The two are one inequality.)
 * THE STOCK'S TWO VOLUME LIMITS, for its fills together: their dollars, beside what the stock's chosen plans of this
 * window that are not handed in still claim, against one dollar in a thousand of its average daily dollar volume
 * (judged both ways, as above); and their shares against one in a hundred of the opening half hour. Both readings are
 * taken from the plans as they were handed in, not from the answers.
 */
export function combinedByHand(book, plans, alone) {
  const sized = alone.filter((a) => a.money.answer === 'sized');
  if (sized.length === 0) return null;
  const planOf = new Map(plans.map((plan) => [plan.setup.id, plan]));
  const ofTheWindow = (p) => p.state === 'chosen' && planOf.has(p.id);
  const fillOf = new Map(sized.map((a) => [a.setup.id, fillAsPosition(a)]));
  const fills = [...fillOf.values()];
  const beside = book.positions.filter((p) => !ofTheWindow(p));
  const reservations = book.positions.filter(ofTheWindow);
  const larger = (a, b) => (against(a, b) >= 0 ? a : b);
  const smallest = (list) => list.reduce((a, b) => (against(a, b) <= 0 ? a : b));
  const equity = book.equityCents;
  const worth = (p) => usesOf([p]).value.get(p.symbol);
  const claim = (p) => cents(usesOf([p]).claimCents);
  const share = (pct) => cents(centsDown(equity, pct));
  const stocks = [...new Set(fills.map((f) => f.symbol))].sort();
  // `of` measures a position or a fill; `reservedOf` what a plan reserved of it (in cash, its claim in whole cents);
  // `others` the positions beside the window's plans that count in the row; `mine` the window's plans that do
  const row = (id, symbol, limit, of, { reservedOf = of, others = beside, mine = reservations } = {}) => {
    const total = (list, measure) => list.filter((p) => symbol === null || p.symbol === symbol).map(measure).reduce(plus, whole(0));
    const held = total(others, of);
    const before = plus(held, total(mine, reservedOf));
    const after = plus(held, total(fills, of));
    const atTheLarger = plus(held, total(mine, (p) => (fillOf.has(p.id) ? larger(of(fillOf.get(p.id)), reservedOf(p)) : reservedOf(p))));
    const withinLimit = against(after, limit) <= 0;
    const withinReserved = against(atTheLarger, larger(limit, before)) <= 0;
    return { id, symbol, kept: withinLimit && withinReserved, withinLimit, withinReserved, usedUsd: dollarsOf(after), limitUsd: dollarsOf(limit) };
  };
  const givenBack = usesOf(reservations).claimCents;
  // the stock's window: the plans the book held for this entry session, whichever of them were handed in
  const inTheWindow = (p) => p.state === 'chosen' && p.entrySession === book.marksSession;
  const fillsIn = (symbol) => fills.filter((f) => f.symbol === symbol);
  const daily = (symbol) => {
    const allowance = smallest(fillsIn(symbol).map((f) => times(ratio(planOf.get(f.id).prices.dollarVolume.value), whole(1, 1000))));
    return row('daily_volume', symbol, allowance, worth, { others: beside.filter(inTheWindow), mine: reservations.filter(inTheWindow) });
  };
  const opening = (symbol) => {
    const allowance = smallest(fillsIn(symbol).map((f) => times(ratio(planOf.get(f.id).fill.openingVolume.value), whole(1, 100))));
    const used = fillsIn(symbol).map((f) => ratio(f.shares)).reduce(plus, whole(0));
    const kept = against(used, allowance) <= 0;
    return { id: 'opening_volume', symbol, kept, withinLimit: kept, withinReserved: true, usedShares: dollarsOf(used), limitShares: dollarsOf(allowance) };
  };
  return [
    row('cash_kept_free', null, cents(BigInt(book.freeCashCents) + givenBack - centsUp(equity, 10)), worth, { reservedOf: claim, others: [] }),
    row('planned_risk', null, share(3), (p) => usesOf([p]).risk),
    row('stop_distance', null, share(8), (p) => usesOf([p]).distance),
    row('joint_stressed_loss', null, share(8), (p) => usesOf([p]).joint),
    ...stocks.map((symbol) => row('single_position', symbol, share(20), worth)),
    ...stocks.map(daily),
    ...stocks.map(opening),
  ];
}

const toCents = (x) => Math.max(1, Math.round(x * 100)) / 100;

/**
 * UP TO THREE MADE-UP SETUPS CHOSEN IN TURN ON ONE MADE-UP BOOK, THEN A MADE-UP MORNING: one price and one reading of
 * the opening half hour for each stock, the book marked again. Now and then two of the three are in one stock (the
 * second family's setup on the first's stock, its stop the first's).
 */
export function madeUpWindows(seed, count) {
  const inputs = madeUpInputs(seed, count * 3);
  const r = sequenceOf(seed + 11);
  const out = [];
  for (let w = 0; w < count; w += 1) {
    const three = inputs.slice(3 * w, 3 * w + 3);
    if (r() < 0.3) {
      const { symbol, levels } = three[0].setup;
      // the average that puts the second family's stop (the average less one range) where the pullback's is
      const average = fourPlaces(levels.stop + levels.atr);
      three[1] = { ...three[0], setup: setupOf(averageLevels({ close: levels.close, average, atr: levels.atr, high: levels.target }), { symbol, family: 'dv1' }), option: three[1].option };
    }
    let book = three[0].book;
    const chosen = [];
    for (const x of three) {
      const choice = sizeTradeOf({ ...x, book });
      const plan = plannedPositionOf(choice);
      if (plan === null) continue;
      chosen.push({ x, choice, plan });
      book = { ...book, freeCashCents: book.freeCashCents - plan.reservedCents, positions: [...book.positions, plan] };
    }
    if (chosen.length === 0) continue;
    const rising = r() < 0.5; // a morning on which every stock opened higher and the book is worth more
    const priceOf = new Map(); // one price a stock
    for (const { x } of chosen) if (!priceOf.has(x.setup.symbol)) priceOf.set(x.setup.symbol, toCents(x.setup.levels.close * (rising ? 1 + r() * 0.03 : 0.98 + r() * 0.04)));
    const equityCents = Math.round(book.equityCents * (rising ? 1 + r() * 0.05 : 0.97 + r() * 0.06));
    const positions = book.positions.map((p) => (p.state === 'open' ? { ...p, price: toCents(p.price * (0.95 + r() * 0.1)) } : { ...p }));
    // (free cash and the plans' claims on it are never more than the equity)
    const claimed = chosen.reduce((total, c) => total + c.plan.reservedCents, 0);
    const morning = { equityCents, freeCashCents: Math.min(equityCents - claimed, book.freeCashCents), marksSession: ENTRY, positions };
    const openingOf = new Map(); // one reading of the opening half hour a stock
    for (const { x } of chosen) if (!openingOf.has(x.setup.symbol)) openingOf.set(x.setup.symbol, r() < 0.15 ? wholeOf(r, 0, 2000) : 1e9);
    const plans = chosen.map(({ x }) => atWindow(x, { price: priceOf.get(x.setup.symbol), openingShares: openingOf.get(x.setup.symbol) }));
    out.push({ book: morning, plans, chosen: chosen.map((c) => c.choice) });
  }
  return out;
}

/** The limits a window of fills can strain together, as `tightWindows` names the one each of its books is tight on. */
export const STRESSED = Object.freeze(['cash_kept_free', 'planned_risk', 'stop_distance', 'joint_stressed_loss', 'single_position']);

/**
 * TWO OR THREE PLANS WRITTEN BY HAND on a book where ONE limit is left about as much room as the plans planned to use,
 * on a morning when the stock is higher: the windows where fills that were not held to their own reservations pass,
 * together, a limit each kept alone.
 */
export function tightWindows(seed, count) {
  const r = sequenceOf(seed);
  // The pullback with its target at 120. And, for the distance to the stops, a stock with next to no range, no cost
  // and no fall (close 100, stop 95): the distance to its stop is nearly all a share of it can lose. Beside each, the
  // second family's setup on the same figures, for two plans in one stock.
  const usual = () => onLevels(sizingInput(), { target: 120 });
  const quiet = () => onLevels(roundInput(), { close: 100, stop: 95, atr: 0.01, target: 120 });
  const KINDS = {
    usual: { first: (symbol) => inStock(symbol, usual()), second: (symbol) => averageIn(symbol, usual(), { high: 120 }) },
    quiet: { first: (symbol) => inStock(symbol, quiet()), second: (symbol) => averageIn(symbol, quiet(), { close: 100, average: 95.01, atr: 0.01, high: 120 }) },
  };
  const out = [];
  for (let n = 0; n < count; n += 1) {
    const stress = pick(r, STRESSED);
    const kind = KINDS[stress === 'stop_distance' ? 'quiet' : 'usual'];
    const howMany = wholeOf(r, 2, 3);
    const together = stress === 'single_position' || r() < 0.25; // two of them in one stock
    // (the quiet stock's stop is 8% under 103.26: it opens no higher than 103)
    const price = Math.min(wholeOf(r, 10_040, 10_340), stress === 'stop_distance' ? 10_300 : 10_340) / 100;
    const made = Array.from({ length: howMany }, (_, i) => {
      const symbol = together && i < 2 ? 'TGHT' : `T${i}`;
      return byHand(together && i === 1 ? kind.second(symbol) : kind.first(symbol), wholeOf(r, 20_000_000, 60_000_000) / 1e6);
    });
    const planned = usesOf(made.map((m) => m.record));
    // What the stressed limit leaves the window, against what its plans planned to use. A share's value rises with
    // its price by 3% at most here, its planned loss by a third, and a quiet share's distance to its stop by six
    // tenths: the room is drawn to straddle each.
    const left = stress === 'cash_kept_free' || stress === 'single_position' ? 0.99 + r() * 0.05 : 0.97 + r() * (stress === 'stop_distance' ? 0.7 : 0.35);
    const others = [];
    let freeCashCents = 6_000_000;
    if (stress === 'cash_kept_free') freeCashCents = 1_000_000 + Math.round(Number(planned.claimCents) * (left - 1));
    if (stress === 'planned_risk') others.push(position('BIGS', { shares: 100, price: 50, stop: 49, plannedLossPerShare: Math.round((3000 - dollarsOf(planned.risk) * left) * 100) / 10000, allowancePerShare: 0.5 }));
    if (stress === 'stop_distance') others.push(position('BIGS', { shares: 100, price: 200, stop: Math.round((200 - (8000 - dollarsOf(planned.distance) * left) / 100) * 10000) / 10000, plannedLossPerShare: 2, allowancePerShare: 0.01 }));
    if (stress === 'joint_stressed_loss') others.push(position('BIGS', { shares: 100, price: 200, stop: Math.round((201 - (8000 - dollarsOf(planned.joint) * left) / 100) * 10000) / 10000, plannedLossPerShare: 2, allowancePerShare: 1 }));
    if (stress === 'single_position') others.push(position('HELD', { symbol: 'TGHT', shares: Math.round(((20000 - dollarsOf(planned.value.get('TGHT')) * left) / price) * 1e6) / 1e6, price, stop: 96, plannedLossPerShare: 2, allowancePerShare: 1 }));
    // now and then the last plan is found broken that morning: it takes no fill, and what it reserved stays its own
    const broken = r() < 0.35 ? howMany - 1 : -1;
    const book = { equityCents: 10_000_000, freeCashCents, marksSession: ENTRY, positions: [...others, ...made.map((m) => m.record)] };
    const plans = made.map((m, i) => ({ ...atWindow(m.input, { price, openingShares: 1e9 }), ...(i === broken ? { health: { state: 'broken' } } : {}) }));
    out.push({ stress, book, plans, chosen: made.map((m) => ({ size: { microShares: Math.round(m.record.shares * 1e6) } })) });
  }
  return out;
}
