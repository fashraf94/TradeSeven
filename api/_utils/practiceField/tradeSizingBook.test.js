// api/_utils/practiceField/tradeSizingBook.test.js
//
// Beta task 6.2, session 2: several plans in one fill window (tradeSizingBook.js, A11). One book as it stood before the
// window; every other chosen plan reserved in full; no fill above its chosen size; room one plan does not use is not
// handed to another; the answer does not depend on the order the plans are handed in; and the combined fills are
// checked against every limit before any is committed. The test Astra asked for by name is here: one stock's exposure
// shared across plans in the same window. NO PRICE HERE IS REAL.

import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { importSpecifiersOf, memberNamesOf, opaqueImportsOf, stripComments } from '../filmRoom/__fixtures__/jsSource.js';
import { sizeTradeOf, plannedPositionOf, TRADE_SIZING_VERSION, FOLLOW_ONLY_REASONS, FILL_REASONS } from './tradeSizing.js';
import { fillTradeOf, filledPositionOf, FILL_WINDOW } from './tradeSizingFill.js';
import { fillWindowOf, WINDOW_UNREADABLE, COMBINED_LIMITS } from './tradeSizingBook.js';
import {
  SIGNAL, ENTRY, DUE, sizingInput, roundInput, onLevels, emptyBook, bookBeside, position, setupOf, averageLevels, planAtFill,
  whole, plus, against, centsDown, centsUp,
} from './__fixtures__/tradeSizingCases.js';
import { sequenceOf, wholeOf, pick, shuffled, madeUpInputs, usesOf, cents } from './__fixtures__/tradeSizingMadeUp.js';

// Hundreds of made-up windows are answered, in exact arithmetic: seconds of work on a busy machine, over the default 5.
vi.setConfig({ testTimeout: 30_000 });

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SEED = 20261223;

const limitOf = (answer, id) => answer.limits.find((l) => l.id === id);
const rowOf = (combined, id, symbol = null) => combined.limits.find((l) => l.id === id && l.symbol === symbol);
const codesOf = (answer) => answer.money.reasons.map((r) => r.code);
const sharesOf = (window) => window.answers.map((a) => a.size?.shares ?? null);
const overOf = (window) => window.combined.limits.filter((l) => !l.kept).map(({ id, symbol }) => (symbol === null ? { id } : { id, symbol }));
/** The reason a fill refused by the combined check carries: the limits by name, each once, and the stocks whose 20% it is. */
const togetherReason = (limits, stocks = []) => ({ code: 'window_over_limit', input: 'plans', limits, stocks });
const reasonOfRows = (over) => togetherReason([...new Set(over.map((row) => row.id))], over.filter((row) => row.symbol !== undefined).map((row) => row.symbol));
/** A row of the combined check that is kept both ways, no fill taking more than its plan had reserved. */
const keptRow = (id, symbol, limitUsd, usedUsd, roomUsd, freeBeforeUsd) => ({ id, symbol, kept: true, withinLimit: true, withinReserved: true, limitUsd, usedUsd, roomUsd, aboveReservedUsd: 0, freeBeforeUsd });
/** Frozen all the way down: a book and plans that cannot be written to. */
const frozen = (x) => { if (x !== null && typeof x === 'object' && !Object.isFrozen(x)) { Object.freeze(x); Object.values(x).forEach(frozen); } return x; };
/** A sizing input's setup, in another stock or of another family: the same levels, another name. */
const inStock = (symbol, family = 'tf1', made = sizingInput()) => { made.setup = setupOf(made.setup.levels, { symbol, family }); return made; };
const atWindow = (input, at = {}) => planAtFill(input, { window: FILL_WINDOW, ...at });
const everyOrderOf = (list) => (list.length < 2 ? [list] : list.flatMap((first, i) => everyOrderOf([...list.slice(0, i), ...list.slice(i + 1)]).map((rest) => [first, ...rest])));

/** Each input chosen in turn on one book, every earlier plan reserved; then that book as it stands the next morning. */
function chosenOn(book, inputs) {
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
 * The combined check worked a second way (the fixtures' exact fractions). One row a limit, and one for each stock a
 * fill is in, each judged twice:
 *   within the limit     the book after the window (every position that is not one of the window's reservations, and
 *                        every fill at its own price paid) against what the limit allows
 *   no freed room used   every plan of the window counted at the LARGER of its fill and what it reserved, one with no
 *                        fill at what it reserved, against the larger of the limit and the book as it stood before the
 *                        window. (The file under test words it another way: what the fills take above their own
 *                        reservations, against the room no plan had a claim on. The two are one inequality.)
 */
function combinedByHand(book, plans) {
  const sized = plans.map((plan) => fillTradeOf({ ...plan, book })).filter((a) => a.money.answer === 'sized');
  if (sized.length === 0) return null;
  const ids = new Set(plans.map((plan) => plan.setup.id));
  const ofTheWindow = (p) => p.state === 'chosen' && ids.has(p.id);
  const fillOf = new Map(sized.map((a) => [a.setup.id, { symbol: a.setup.symbol, shares: a.size.shares, price: a.entry.price, stop: a.stop.price, plannedLossPerShare: a.perShare.usd, allowancePerShare: a.perShare.allowance }]));
  const fills = [...fillOf.values()];
  const beside = book.positions.filter((p) => !ofTheWindow(p));
  const reservations = book.positions.filter(ofTheWindow);
  const larger = (a, b) => (against(a, b) >= 0 ? a : b);
  const equity = book.equityCents;
  const worth = (p) => usesOf([p]).value.get(p.symbol);
  const claim = (p) => cents(usesOf([p]).claimCents);
  const share = (pct) => cents(centsDown(equity, pct));
  // `of` measures a position or a fill; `reservedOf` what a plan reserved of it (in cash, its claim in whole cents)
  const row = (id, symbol, limit, of, reservedOf = of, others = beside) => {
    const total = (list, measure) => list.filter((p) => symbol === null || p.symbol === symbol).map(measure).reduce(plus, whole(0));
    const held = total(others, of);
    const before = plus(held, total(reservations, reservedOf));
    const after = plus(held, total(fills, of));
    const atTheLarger = plus(held, total(reservations, (p) => (fillOf.has(p.id) ? larger(of(fillOf.get(p.id)), reservedOf(p)) : reservedOf(p))));
    const withinLimit = against(after, limit) <= 0;
    const withinReserved = against(atTheLarger, larger(limit, before)) <= 0;
    return { id, symbol, kept: withinLimit && withinReserved, withinLimit, withinReserved, usedUsd: Number(after.n) / Number(after.d), limitUsd: Number(limit.n) / Number(limit.d) };
  };
  const givenBack = usesOf(reservations).claimCents;
  return [
    row('cash_kept_free', null, cents(BigInt(book.freeCashCents) + givenBack - centsUp(equity, 10)), worth, claim, []),
    row('planned_risk', null, share(3), (p) => usesOf([p]).risk),
    row('stop_distance', null, share(8), (p) => usesOf([p]).distance),
    row('joint_stressed_loss', null, share(8), (p) => usesOf([p]).joint),
    ...[...new Set(fills.map((f) => f.symbol))].sort().map((symbol) => row('single_position', symbol, share(20), worth)),
  ];
}

describe('several plans in one fill window, on one book', () => {
  const twoStocks = () => {
    const a = inStock('FIXT');
    const b = inStock('OTHR');
    return { a, b, ...chosenOn(emptyBook(), [a, b]) };
  };

  it('two plans in two stocks, nothing changed overnight: each fills at its chosen size, and the fills together keep every limit', () => {
    const { a, b, choices, book } = twoStocks();
    expect(choices.map((c) => c.size.shares)).toEqual([74.726616, 74.726616]);
    expect(book.freeCashCents).toBe(8_497_988); // 100,000 less two reservations of 7,510.06
    const window = fillWindowOf({ book, plans: [atWindow(b), atWindow(a)] });
    expect(Object.keys(window)).toEqual(['version', 'at', 'usable', 'why', 'answers', 'combined']);
    expect(window).toMatchObject({ version: TRADE_SIZING_VERSION, at: 'fill_window', usable: true, why: null });
    // one answer a plan, in the order of the setups' names, whatever order they were handed in
    expect(window.answers.map((x) => x.setup.id)).toEqual([`${SIGNAL}_FIXT_tf1`, `${SIGNAL}_OTHR_tf1`]);
    for (const answer of window.answers) {
      expect(answer).toMatchObject({ at: 'fill', money: { answer: 'sized', reasons: [] }, size: { shares: 74.726616 }, binding: 'budget', bindingAll: ['budget', 'chosen_size'] });
      // each counted the other's plan in full: 666.67 of the planned risk, and its 7,510.06 of cash stays claimed
      expect(limitOf(answer, 'planned_risk')).toMatchObject({ usedUsd: 666.67, roomUsd: 2333.33 });
      expect(limitOf(answer, 'cash_kept_free')).toMatchObject({ limitUsd: 82489.94 });
    }
    // each row: the limit, what the book uses of it after the window, the room left, and the room no plan had a claim
    // on before the window. No fill takes more than its plan reserved, so nothing is taken of that last
    expect(window.combined).toEqual({
      kept: true,
      limits: [
        // both reservations given back, less the 10,000 kept; two fills of 7,510.05, each a cent under the 7,510.06 claimed
        keptRow('cash_kept_free', null, 90000, 15020.11, 74979.89, 74979.88),
        keptRow('planned_risk', null, 3000, 1333.33, 1666.67, 1666.67),
        keptRow('stop_distance', null, 8000, 561.12, 7438.88, 7438.88), // 149.453232 shares, each 3.7545 above its stop
        keptRow('joint_stressed_loss', null, 8000, 1333.33, 6666.67, 6666.67),
        keptRow('single_position', 'FIXT', 20000, 7510.05, 12489.95, 12489.95),
        keptRow('single_position', 'OTHR', 20000, 7510.05, 12489.95, 12489.95),
      ],
      checked: [
        { id: `${SIGNAL}_FIXT_tf1`, symbol: 'FIXT', shares: 74.726616, microShares: 74_726_616 },
        { id: `${SIGNAL}_OTHR_tf1`, symbol: 'OTHR', shares: 74.726616, microShares: 74_726_616 },
      ],
    });
    expect(COMBINED_LIMITS).toEqual(['cash_kept_free', 'planned_risk', 'stop_distance', 'joint_stressed_loss', 'single_position']);
    expect([...new Set(window.combined.limits.map((l) => l.id))]).toEqual(COMBINED_LIMITS);
  });

  it('each answer is the check at the fill, asked alone on that one book', () => {
    const { a, b, book } = twoStocks();
    const plans = [atWindow(a, { price: 100.9 }), atWindow(b, { price: 99.9, openingShares: 4000 })];
    const window = fillWindowOf({ book, plans });
    expect(window.answers).toEqual(plans.map((plan) => fillTradeOf({ ...plan, book })));
    expect(sharesOf(window)).toEqual([70.678229, 40]); // A's budget at the higher price (666.67 ÷ 9.4324189); B's opening half hour
    expect(window.combined.kept).toBe(true);
    // one plan in a window is the fill's own answer too
    expect(fillWindowOf({ book, plans: [plans[0]] }).answers).toEqual([window.answers[0]]);
    // a plan cannot bring a book of its own: the window's one book is the one each is answered on
    expect(fillWindowOf({ book, plans: [plans[0], { ...plans[1], book: emptyBook() }] })).toEqual(window);
  });

  it('the book and the plans are left as they were', () => {
    const { a, b, book } = twoStocks();
    const asked = { book, plans: [atWindow(a), atWindow(b)] };
    const before = JSON.stringify(asked);
    const first = fillWindowOf(asked);
    expect(JSON.stringify(asked)).toBe(before);
    expect(fillWindowOf(asked)).toEqual(first);
    // nor could they be changed: the same window from a book and plans that cannot be written to, its positions and its
    // plans the other way round
    const hard = frozen({ book: { ...book, positions: [...book.positions].reverse().map((p) => ({ ...p })) }, plans: [atWindow(b), atWindow(a)] });
    expect(fillWindowOf(hard)).toEqual(first);
  });

  it('only a CHOSEN plan of the window is replaced by its fill: a position already open under a plan\'s name stays in every sum', () => {
    const { a, b, book } = twoStocks();
    const held = { ...book, positions: book.positions.map((p) => (p.symbol === 'OTHR' ? { ...p, state: 'open' } : p)) };
    const window = fillWindowOf({ book: held, plans: [atWindow(a), atWindow(b)] });
    expect(window.answers.map(codesOf)).toEqual([[], ['book_holds_this_setup']]);
    // the open 74.726616 shares of OTHR plan to lose 666.67: they are still the book's, beside the one fill
    expect(rowOf(window.combined, 'planned_risk')).toEqual(keptRow('planned_risk', null, 3000, 1333.33, 1666.67, 1666.67));
    // and no cash is given back for them: the one plan's 7,510.06 on the free 84,979.88, less the 10,000 kept
    expect(rowOf(window.combined, 'cash_kept_free')).toEqual(keptRow('cash_kept_free', null, 82489.94, 7510.05, 74979.89, 74979.88));
    expect(window.combined.limits.map((l) => l.symbol)).toEqual([null, null, null, null, 'FIXT']);
    expect(window.combined.checked.map((f) => f.symbol)).toEqual(['FIXT']);
  });
});

describe('the answer does not depend on the order the plans are handed in', () => {
  it('three plans beside three positions, two of them cut: every one of the six orders gives the same window, to the letter', () => {
    const inputs = [inStock('FIXT'), inStock('OTHR'), inStock('THRD')];
    const { choices, book } = chosenOn(bookBeside({ standard: 3 }), inputs);
    // 1,000.02 of planned risk is left: the first takes its 666.67, the second the 333.35 that remains, the third nothing
    expect(choices.map((c) => [c.money.answer, c.size?.shares ?? null])).toEqual([['sized', 74.726616], ['sized', 37.36555], ['follow_only', null]]);
    const plans = [atWindow(inputs[0], { price: 100.6 }), atWindow(inputs[1], { price: 100.1 }), atWindow(inputs[2])];
    const first = fillWindowOf({ book, plans });
    expect(sharesOf(first)).toEqual([73.052855, 37.36555, null]);
    expect(codesOf(first.answers[2])).toEqual(['plan_not_chosen']); // a plan the book never held is answered, and takes nothing
    for (const order of everyOrderOf(plans)) {
      const again = fillWindowOf({ book, plans: order });
      expect(again).toEqual(first);
      expect(JSON.stringify(again)).toBe(JSON.stringify(first));
    }
    // nor on the order of the book's positions
    expect(fillWindowOf({ book: { ...book, positions: [...book.positions].reverse() }, plans })).toEqual(first);
  });
});

describe('every other chosen plan is reserved in full: room one plan does not use is not handed to another', () => {
  // three positions planning to lose 1,999.98 of the 3,000: A is chosen whole (666.67), B is cut to the 333.35 left
  const crowded = () => {
    const a = inStock('FIXT');
    const b = inStock('OTHR');
    return { a, b, ...chosenOn(bookBeside({ standard: 3 }), [a, b]) };
  };

  it('a plan refused that morning frees nothing for the other: B stays at the 37.36555 shares it was cut to', () => {
    const { a, b, choices, book } = crowded();
    expect(choices.map((c) => [c.size.shares, c.binding])).toEqual([[74.726616, 'budget'], [37.36555, 'planned_risk']]);
    const both = fillWindowOf({ book, plans: [atWindow(a), atWindow(b)] });
    expect(sharesOf(both)).toEqual([74.726616, 37.36555]);
    expect(rowOf(both.combined, 'planned_risk')).toEqual(keptRow('planned_risk', null, 3000, 3000, 0, 0));
    // A's plan is found broken: it takes no money. B is still counted beside A's whole 666.67
    const refused = fillWindowOf({ book, plans: [{ ...atWindow(a), health: { state: 'broken' } }, atWindow(b)] });
    expect(codesOf(refused.answers[0])).toEqual(['plan_broken']);
    expect(refused.answers[1]).toEqual(both.answers[1]);
    expect(limitOf(refused.answers[1], 'planned_risk')).toMatchObject({ usedUsd: 2666.65, roomUsd: 333.35 });
    expect(refused.answers[1]).toMatchObject({ size: { shares: 37.36555 }, binding: 'planned_risk', bindingAll: ['planned_risk', 'chosen_size'] });
    // the 666.67 A did not use is left unused: the book after the window plans to lose 2,333.33, and before it no room
    // was free of a claim (A's included), of which B takes none
    expect(rowOf(refused.combined, 'planned_risk')).toEqual(keptRow('planned_risk', null, 3000, 2333.33, 666.67, 0));
    expect(refused.combined.checked.map((f) => f.id)).toEqual([`${SIGNAL}_OTHR_tf1`]);
  });

  it('a plan cut that morning frees nothing either: A fills 10 shares on a thin open, and B stays where it was', () => {
    const { a, b, book } = crowded();
    const window = fillWindowOf({ book, plans: [atWindow(a, { openingShares: 1000 }), atWindow(b)] });
    expect(window.answers[0]).toMatchObject({ size: { shares: 10 }, binding: 'opening_volume' });
    expect(window.answers[1]).toMatchObject({ size: { shares: 37.36555 }, binding: 'planned_risk' });
    // 1,999.98 held + 89.21 + 333.35: 577.45 of the planned risk is left, and nobody is given it
    expect(rowOf(window.combined, 'planned_risk')).toMatchObject({ kept: true, usedUsd: 2422.55, roomUsd: 577.45 });
  });

  it('no fill is above its chosen size, on a book worth more that morning and at a lower price', () => {
    const { a, b, book } = crowded();
    const richer = { ...book, equityCents: 11_000_000, freeCashCents: book.freeCashCents + 1_000_000 };
    const window = fillWindowOf({ book: richer, plans: [atWindow(a, { price: 99.9 }), atWindow(b, { price: 99.9 })] });
    // 3% is 3,300 now and a share plans to lose less: both would have room for more
    expect(limitOf(window.answers[1], 'planned_risk').shares).toBeGreaterThan(70);
    expect(sharesOf(window)).toEqual([74.726616, 37.36555]);
    for (const answer of window.answers) expect([answer.binding, answer.bindingAll]).toEqual(['chosen_size', ['chosen_size']]);
  });
});

describe('one stock\'s exposure is shared across plans in the same window (Astra\'s ruling 3)', () => {
  // A 100,000 book holds 100 shares of the stock at 100: 10,000 of the 20,000 one stock may take. Two of the scan's
  // setups in that stock are chosen the same night: the second family's first (74.707356 shares, 7,508.12), then the
  // pullback, which gets the 2,491.88 that is left: 24.794735 shares.
  const shared = () => {
    const pullback = inStock('FIXT', 'tf1');
    const average = sizingInput();
    average.setup = setupOf(averageLevels({ close: 100.4, average: 99.8, atr: 3.0564, high: 108.4 }), { family: 'dv1' });
    const start = { equityCents: 10_000_000, freeCashCents: 9_000_000, marksSession: SIGNAL, positions: [position('HELD', { symbol: 'FIXT', shares: 100 })] };
    return { pullback, average, ...chosenOn(start, [average, pullback]) };
  };
  const stockRow = (answer) => { const { limitUsd, usedUsd, roomUsd, shares } = limitOf(answer, 'single_position'); return { limitUsd, usedUsd, roomUsd, shares }; };

  it('at the choice the second plan gets what the first left of the stock\'s 20%', () => {
    const { choices } = shared();
    expect(choices.map((c) => [c.setup.id, c.size.shares, c.size.usd, c.binding])).toEqual([
      [`${SIGNAL}_FIXT_dv1`, 74.707356, 7508.12, 'budget'],
      [`${SIGNAL}_FIXT_tf1`, 24.794735, 2491.88, 'single_position'],
    ]);
    expect(stockRow(choices[1])).toEqual({ limitUsd: 20000, usedUsd: 17508.12, roomUsd: 2491.88, shares: 24.794735 });
  });

  it('nothing changed: each counts the held shares and the other\'s plan, its own reservation replaced; together they fill the 20% and no more', () => {
    const { pullback, average, book } = shared();
    const window = fillWindowOf({ book, plans: [atWindow(pullback), atWindow(average)] });
    const [first, second] = window.answers; // the second family's name sorts first
    expect(first.setup.id).toBe(`${SIGNAL}_FIXT_dv1`);
    // 10,000 held + the pullback's 2,491.88 planned; its own 7,508.12 is not counted twice
    expect(stockRow(first)).toEqual({ limitUsd: 20000, usedUsd: 12491.88, roomUsd: 7508.12, shares: 74.707356 });
    // 10,000 held + the other's 7,508.12 planned
    expect(stockRow(second)).toEqual({ limitUsd: 20000, usedUsd: 17508.12, roomUsd: 2491.88, shares: 24.794735 });
    expect(sharesOf(window)).toEqual([74.707356, 24.794735]);
    expect(second).toMatchObject({ binding: 'single_position', bindingAll: ['single_position', 'chosen_size'] });
    // together: one row for the one stock, 10,000 + 7,508.12 + 2,491.88
    expect(window.combined.limits.filter((l) => l.id === 'single_position')).toEqual([keptRow('single_position', 'FIXT', 20000, 20000, 0, 0)]);
    expect(window.combined.kept).toBe(true);
  });

  it('the stock opens higher: the held shares are worth more, each plan counts them and the other\'s whole plan, and what one does not use is not the other\'s', () => {
    const { pullback, average, book } = shared();
    // the stock opens at 101: the held 100 shares are worth 10,100 and the book 100,100, so 20% is 20,020. A share costs 101.101
    const morning = { ...book, equityCents: 10_010_000, positions: book.positions.map((p) => (p.id === 'HELD' ? { ...p, price: 101 } : p)) };
    const window = fillWindowOf({ book: morning, plans: [atWindow(pullback, { price: 101 }), atWindow(average, { price: 101 })] });
    const [first, second] = window.answers;
    // the first: 20,020 − 10,100 − the pullback's 2,491.88 = 7,428.12, but its budget buys less at the higher price
    expect(stockRow(first)).toEqual({ limitUsd: 20020, usedUsd: 12591.88, roomUsd: 7428.12, shares: 73.472262 });
    expect(first).toMatchObject({ size: { shares: 69.973666, usd: 7074.41 }, binding: 'budget' });
    // the second: 20,020 − 10,100 − the other's whole 7,508.12 = 2,411.88. The 433.71 the first left is not handed to it
    expect(stockRow(second)).toEqual({ limitUsd: 20020, usedUsd: 17608.12, roomUsd: 2411.88, shares: 23.856152 });
    expect(second).toMatchObject({ size: { shares: 23.856152, usd: 2411.88 }, binding: 'single_position', bindingAll: ['single_position'] });
    // together: 10,100 + 7,074.41 + 2,411.88. Before the window the held shares and the two plans were 80 over the
    // 20,020: no room was free, and neither fill takes more than its plan reserved
    expect(rowOf(window.combined, 'single_position', 'FIXT')).toEqual(keptRow('single_position', 'FIXT', 20020, 19586.29, 433.71, 0));
    expect(window.combined.kept).toBe(true);
  });

  it('a book worth less that morning: both plans are cut by the stock\'s 20%, each leaving room for the other\'s whole plan', () => {
    const { pullback, average, book } = shared();
    // the stock at 101 in a book now worth 95,000: 20% is 19,000, and the held shares are 10,100 of it
    const morning = { ...book, equityCents: 9_500_000, positions: book.positions.map((p) => (p.id === 'HELD' ? { ...p, price: 101 } : p)) };
    const window = fillWindowOf({ book: morning, plans: [atWindow(pullback, { price: 101 }), atWindow(average, { price: 101 })] });
    const [first, second] = window.answers;
    expect(stockRow(first)).toEqual({ limitUsd: 19000, usedUsd: 12591.88, roomUsd: 6408.12, shares: 63.383341 });
    expect(stockRow(second)).toEqual({ limitUsd: 19000, usedUsd: 17608.12, roomUsd: 1391.88, shares: 13.767231 });
    expect(window.answers.map((a) => [a.size.shares, a.binding, a.bindingAll])).toEqual([[63.383341, 'single_position', ['single_position']], [13.767231, 'single_position', ['single_position']]]);
    // together 10,100 + 6,408.12 + 1,391.88 = 17,900: the 1,100 between that and the 19,000 is handed to neither
    expect(rowOf(window.combined, 'single_position', 'FIXT')).toEqual(keptRow('single_position', 'FIXT', 19000, 17900, 1100, 0));
  });

  it('the held shares alone fill the 20%: neither plan fills, each naming the limit, and nothing is sold', () => {
    const { pullback, average, book } = shared();
    // 200 held shares at 100 are the whole 20,000
    const full = { ...book, positions: book.positions.map((p) => (p.id === 'HELD' ? { ...p, shares: 200 } : p)) };
    const none = fillWindowOf({ book: full, plans: [atWindow(pullback), atWindow(average)] });
    for (const answer of none.answers) {
      expect(answer.money).toEqual({ answer: 'follow_only', reasons: [{ code: 'no_room', limit: 'single_position', limits: ['single_position'] }] });
      expect(limitOf(answer, 'single_position').shares).toBe(0);
    }
    expect(none.combined).toBeNull();
    expect(JSON.stringify(none)).not.toMatch(/sell|sale|reduce/i);
  });
});

describe('the combined fills are checked against every limit before any is committed', () => {
  // TWO THIN STOCKS beside three positions planning to lose 1,999.98 of the 3,000. Each plan is held to 50.47343 shares
  // by its daily volume and plans to lose 450.29: 99.43 of the planned risk is left over.
  const thin = () => {
    const a = inStock('FIXT', 'tf1', sizingInput({ volume: 52_000 }));
    const b = inStock('OTHR', 'tf1', sizingInput({ volume: 52_000 }));
    return { a, b, ...chosenOn(bookBeside({ standard: 3 }), [a, b]) };
  };

  it('each plan passes alone and together they pass the 3%: no fill of the window is committed, and the limit is named', () => {
    const { a, b, choices, book } = thin();
    expect(choices.map((c) => [c.size.shares, c.size.plannedLossUsd, c.binding])).toEqual([[50.47343, 450.29, 'daily_volume'], [50.47343, 450.29, 'daily_volume']]);
    // both open at 102.40: a share now plans to lose 10.965 and not 8.921. Each plan, counted beside the OTHER'S PLANNED
    // 450.29, has 549.73 of room and takes 542.65. Together: 1,999.98 + 542.65 + 542.65 = 3,085.28
    const plans = [atWindow(a, { price: 102.4 }), atWindow(b, { price: 102.4 })];
    const alone = plans.map((plan) => fillTradeOf({ ...plan, book }));
    expect(alone.map((x) => [x.money.answer, x.size.shares, x.size.plannedLossUsd, x.binding])).toEqual([['sized', 49.487621, 542.65, 'daily_volume'], ['sized', 49.487621, 542.65, 'daily_volume']]);
    for (const answer of alone) expect(limitOf(answer, 'planned_risk')).toMatchObject({ usedUsd: 2450.27, roomUsd: 549.73 });
    const window = fillWindowOf({ book, plans });
    expect(window.usable).toBe(true);
    expect(window.combined.kept).toBe(false);
    // the book after the window is 85.29 over; and the two fills take 184.72 more than their plans reserved, where
    // 99.43 was free of every claim
    expect(rowOf(window.combined, 'planned_risk')).toEqual({
      id: 'planned_risk', symbol: null, kept: false, withinLimit: false, withinReserved: false, limitUsd: 3000, usedUsd: 3085.29, roomUsd: -85.29, aboveReservedUsd: 184.72, freeBeforeUsd: 99.43,
    });
    expect(overOf(window)).toEqual([{ id: 'planned_risk' }]);
    window.answers.forEach((answer, i) => {
      expect(answer.money).toEqual({ answer: 'follow_only', reasons: [{ code: 'window_over_limit', input: 'plans', limits: ['planned_risk'], stocks: [] }] });
      expect(answer.size).toBeNull();
      expect(filledPositionOf(answer)).toBeNull();
      // everything else of its own answer is kept, for the record
      expect({ ...answer, size: alone[i].size, money: alone[i].money }).toEqual(alone[i]);
    });
    // what was checked together is listed, and none of it is a fill
    expect(window.combined.checked.map((f) => f.shares)).toEqual([49.487621, 49.487621]);
    expect(FILL_REASONS).toContain('window_over_limit');
    expect(FOLLOW_ONLY_REASONS).toContain('window_over_limit');
    // nothing is sold, and no fill is cut by a rule of the window's own making
    expect(JSON.stringify(window)).not.toMatch(/sell|sale|reduce/i);
  });

  it('with one of the two at its planned price the same window keeps the 3%, by 7.07', () => {
    const { a, b, book } = thin();
    const window = fillWindowOf({ book, plans: [atWindow(a, { price: 102.4 }), atWindow(b)] });
    expect(sharesOf(window)).toEqual([49.487621, 50.47343]);
    // the one fill takes 92.36 more than its plan reserved, of the 99.43 that was free of every claim
    expect(rowOf(window.combined, 'planned_risk')).toEqual({
      id: 'planned_risk', symbol: null, kept: true, withinLimit: true, withinReserved: true, limitUsd: 3000, usedUsd: 2992.93, roomUsd: 7.07, aboveReservedUsd: 92.36, freeBeforeUsd: 99.43,
    });
    expect(window.combined.kept).toBe(true);
    // and with neither moved, by 99.43
    expect(rowOf(fillWindowOf({ book, plans: [atWindow(a), atWindow(b)] }).combined, 'planned_risk')).toMatchObject({ kept: true, usedUsd: 2900.57, roomUsd: 99.43 });
  });

  it('a plan with no size is in no sum, and is answered as it was: only the fills are refused together', () => {
    const { a, b, book } = thin();
    const c = inStock('THRD');
    const plans = [atWindow(a, { price: 102.4 }), atWindow(b, { price: 102.4 }), atWindow(c)];
    const window = fillWindowOf({ book, plans });
    expect(window.answers.map(codesOf)).toEqual([['window_over_limit'], ['window_over_limit'], ['plan_not_chosen']]);
    expect(window.answers[2]).toEqual(fillTradeOf({ ...plans[2], book }));
    expect(window.combined.checked).toHaveLength(2);
  });

  // RECORDS WRITTEN BY HAND, for the limits a plan made by the rule seldom strains: the pullback with its target at 120,
  // chosen at 100.5004 a share, so it plans to lose 8.9214084 a share, 5.1669084 of it the allowance. At 103.40 a share
  // costs 103.5034 and plans to lose 11.9874748.
  const byHand = (symbol, family, shares, made = onLevels(sizingInput(), { target: 120 })) => {
    const input = inStock(symbol, family, made);
    const as = plannedPositionOf(sizeTradeOf({ ...input, book: emptyBook() }));
    const record = { ...as, shares };
    return { input, record: { ...record, reservedCents: Number(usesOf([record]).claimCents) } };
  };
  // `handIn`: the plans handed to the window, where they are not every plan the book holds. `amend`: what the morning
  // changes of one of them.
  const windowOf = ({ freeCashCents = 6_000_000, others = [], made, price = 103.4, handIn = made, amend = (plan) => plan }) => {
    const book = { equityCents: 10_000_000, freeCashCents, marksSession: ENTRY, positions: [...others, ...made.map((m) => m.record)] };
    const plans = handIn.map((m, i) => amend(atWindow(m.input, { price }), i));
    return { book, plans, alone: plans.map((plan) => fillTradeOf({ ...plan, book })), window: fillWindowOf({ book, plans }) };
  };
  /** Every answer of the window is a fill refused together, for these limits (in the limits' order) and these stocks. */
  const refusedTogether = (window, limits, stocks = []) => {
    expect(window.combined.kept).toBe(false);
    expect(reasonOfRows(overOf(window))).toEqual(togetherReason(limits, stocks));
    for (const answer of window.answers) expect(answer.money).toEqual({ answer: 'follow_only', reasons: [togetherReason(limits, stocks)] });
    // each answer's reason is its own, and so are its lists: a caller that changes one answer changes no other
    const said = window.answers.map((answer) => answer.money.reasons[0]);
    for (const part of [(reason) => reason, (reason) => reason.limits, (reason) => reason.stocks]) expect(new Set(said.map(part)).size).toBe(said.length);
  };
  /** A row the combined fills pass both ways: the book after the window is over the limit, and more is taken than was free. */
  const passedRow = (id, symbol, limitUsd, usedUsd, roomUsd, aboveReservedUsd, freeBeforeUsd) => ({ id, symbol, kept: false, withinLimit: false, withinReserved: false, limitUsd, usedUsd, roomUsd, aboveReservedUsd, freeBeforeUsd });

  it('the cash kept free: two plans of 49 shares in a book 100 above its floor', () => {
    // each reserved 4,924.52; alone, each may spend 100 + its own 4,924.52 = 5,024.52. Together 10,049.04 against
    // 100 + 9,849.04: 200 more than the two reserved, where 100 was free
    const { alone, window } = windowOf({ freeCashCents: 1_010_000, made: [byHand('ONE', 'tf1', 49), byHand('TWO', 'tf1', 49)] });
    for (const answer of alone) expect(answer).toMatchObject({ money: { answer: 'sized' }, binding: 'cash_kept_free', size: { usd: 5024.52 } });
    expect(rowOf(window.combined, 'cash_kept_free')).toEqual(passedRow('cash_kept_free', null, 9949.04, 10049.04, -100, 200, 100));
    refusedTogether(window, ['cash_kept_free']);
    // 300 above its floor, each fills its whole 49 shares for 5,071.67, and the two are kept: 10,143.33 against
    // 300 + 9,849.04, the 294.29 they take above their plans within the 300 that was free
    const kept = windowOf({ freeCashCents: 1_030_000, made: [byHand('ONE', 'tf1', 49), byHand('TWO', 'tf1', 49)] }).window;
    expect(rowOf(kept.combined, 'cash_kept_free')).toEqual({
      id: 'cash_kept_free', symbol: null, kept: true, withinLimit: true, withinReserved: true, limitUsd: 10149.04, usedUsd: 10143.33, roomUsd: 5.71, aboveReservedUsd: 294.29, freeBeforeUsd: 300,
    });
    expect(kept.combined.kept).toBe(true);
    expect(sharesOf(kept)).toEqual([49, 49]);
    // EXACTLY the room that was free: two plans of 50 shares each reserved 5,025.02 and fill for 5,175.17, 150.15 more.
    // With 300.30 free of every claim the two are kept, the limit met to the cent; with one cent less they are refused
    const fifty = () => [byHand('ONE', 'tf1', 50), byHand('TWO', 'tf1', 50)];
    const exact = windowOf({ freeCashCents: 1_030_030, made: fifty() }).window;
    expect(rowOf(exact.combined, 'cash_kept_free')).toEqual({
      id: 'cash_kept_free', symbol: null, kept: true, withinLimit: true, withinReserved: true, limitUsd: 10350.34, usedUsd: 10350.34, roomUsd: 0, aboveReservedUsd: 300.3, freeBeforeUsd: 300.3,
    });
    expect(sharesOf(exact)).toEqual([50, 50]);
    const short = windowOf({ freeCashCents: 1_030_029, made: fifty() });
    for (const answer of short.alone) expect(answer).toMatchObject({ money: { answer: 'sized' }, size: { shares: 50 } });
    expect(rowOf(short.window.combined, 'cash_kept_free')).toEqual(passedRow('cash_kept_free', null, 10350.33, 10350.34, -0.01, 300.3, 300.29));
    refusedTogether(short.window, ['cash_kept_free']);
  });

  it('a record that says another claim than its shares at its price work out to: its own fill is refused, and the window gives back what the rule works out, not what the record says', () => {
    const oneCentMore = (record) => ({ ...record, reservedCents: record.reservedCents + 1 });
    const saysNone = (record) => { const copy = { ...record }; delete copy.reservedCents; return copy; };
    for (const said of [oneCentMore, saysNone]) {
      const made = [byHand('ONE', 'tf1', 49), byHand('TWO', 'tf1', 49)];
      made[1].record = said(made[1].record);
      const { alone, window } = windowOf({ freeCashCents: 1_030_000, made });
      expect(alone.map((a) => a.money.answer)).toEqual(['sized', 'follow_only']);
      expect(alone[1].money.reasons).toEqual([{ code: 'book_position_unusable', input: 'book.positions', ids: [made[1].record.id], unnamed: 0 }]);
      // ONE fills beside it. Both claims are given back as the rule works them out, 4,924.52 each: 300 + 9,849.04
      expect(rowOf(window.combined, 'cash_kept_free')).toEqual({
        id: 'cash_kept_free', symbol: null, kept: true, withinLimit: true, withinReserved: true, limitUsd: 10149.04, usedUsd: 5071.67, roomUsd: 5077.37, aboveReservedUsd: 147.15, freeBeforeUsd: 300,
      });
    }
  });

  it('a book full on the 3%, and two stocks that both open a cent or two higher: the fills pass the limit by millionths of a dollar and none is committed (as built: a question for the plan thread)', () => {
    // OTHR was cut by the 3% at the choice, to 37.36555 shares: what is left of the 3% is what rounding its shares down
    // left over. At a new price each fill's shares round down to another remainder, and the two together pass 3,000 by
    // 0.0000047 of a dollar. In dollars and cents the row shows the limit met exactly; the two checks are exact.
    const inputs = [inStock('FIXT'), inStock('OTHR')];
    const { choices, book } = chosenOn(bookBeside({ standard: 3 }), inputs);
    expect(choices.map((choice) => [choice.size.shares, choice.binding])).toEqual([[74.726616, 'budget'], [37.36555, 'planned_risk']]);
    const windowAt = (first, second) => {
      const plans = [atWindow(inputs[0], { price: first }), atWindow(inputs[1], { price: second })];
      return { alone: plans.map((plan) => fillTradeOf({ ...plan, book })), window: fillWindowOf({ book, plans }) };
    };
    const over = windowAt(100.41, 100.42);
    expect(over.alone.map((a) => [a.money.answer, a.size.shares])).toEqual([['sized', 74.641109], ['sized', 37.280136]]);
    expect(rowOf(over.window.combined, 'planned_risk')).toMatchObject({ kept: false, withinLimit: false, withinReserved: false, limitUsd: 3000, usedUsd: 3000, aboveReservedUsd: 0, freeBeforeUsd: 0 });
    refusedTogether(over.window, ['planned_risk']);
    // one of the two at the price it was planned on: it takes what it reserved, and both fill
    const kept = windowAt(100.4, 100.42).window;
    expect(kept.combined.kept).toBe(true);
    expect(sharesOf(kept)).toEqual([74.726616, 37.280136]);
  });

  it('the 20% for one stock: two plans of 49 shares in a stock the book holds 96 shares of', () => {
    // the 96 held are worth 9,926.40 at 103.40. Alone, each has 20,000 − 9,926.40 − the other's 4,924.52 = 5,149.08 and
    // fills its 49 shares for 5,071.67. Together: 9,926.40 + 10,143.33 = 20,069.73
    const held = position('HELD', { symbol: 'FIXT', shares: 96, price: 103.4 });
    const { alone, window } = windowOf({ others: [held], made: [byHand('FIXT', 'tf1', 49), byHand('FIXT', 'dv1', 49)] });
    for (const answer of alone) expect(answer).toMatchObject({ money: { answer: 'sized' }, size: { shares: 49, usd: 5071.67 }, binding: 'chosen_size' });
    // (294.29 above the two plans' 9,849.04, where 20,000 − 9,926.40 − 9,849.04 = 224.56 was free)
    expect(rowOf(window.combined, 'single_position', 'FIXT')).toEqual(passedRow('single_position', 'FIXT', 20000, 20069.73, -69.73, 294.29, 224.56));
    refusedTogether(window, ['single_position'], ['FIXT']);
    // the same two plans in two stocks: each stock is under its own 20%, and the window is kept
    const apart = windowOf({ others: [held], made: [byHand('FIXT', 'tf1', 49), byHand('OTHR', 'tf1', 49)] }).window;
    expect(apart.combined.limits.filter((l) => l.id === 'single_position').map((l) => [l.symbol, l.kept, l.usedUsd])).toEqual([['FIXT', true, 14998.07], ['OTHR', true, 5071.67]]);
    expect(apart.combined.kept).toBe(true);
    // two stocks over their 20% in one window: the limit is named once, and each stock whose 20% it is. (The two held
    // positions plan to lose little here, so that four fills beside them stay inside the 3%: the 20% alone is passed.)
    const light = (id, symbol) => position(id, { symbol, shares: 96, price: 103.4, plannedLossPerShare: 2, allowancePerShare: 1 });
    const both = windowOf({ others: [light('HELD', 'FIXT'), light('HEL2', 'OTHR')], made: [byHand('FIXT', 'tf1', 49), byHand('FIXT', 'dv1', 49), byHand('OTHR', 'tf1', 49), byHand('OTHR', 'dv1', 49)] });
    for (const answer of both.alone) expect(answer).toMatchObject({ money: { answer: 'sized' }, size: { shares: 49 } });
    expect(both.window.combined.limits.filter((l) => !l.kept).map((l) => [l.id, l.symbol])).toEqual([['single_position', 'FIXT'], ['single_position', 'OTHR']]);
    refusedTogether(both.window, ['single_position'], ['FIXT', 'OTHR']);
  });

  it('the joint stressed loss: two plans of 30 shares beside a position that leaves 650 of the 8%', () => {
    // the other position: 100 shares at 200, stop 127.50, 1.00 of allowance: (72.50 + 1) × 100 = 7,350 of the 8,000.
    // Each plan planned 267.64 and, alone, has 650 − 267.64 = 382.36; at 103.40 its 30 shares stress 359.62. Together 719.25
    const big = position('BIGS', { shares: 100, price: 200, stop: 127.5, plannedLossPerShare: 2, allowancePerShare: 1 });
    const { alone, window } = windowOf({ others: [big], made: [byHand('ONE', 'tf1', 30), byHand('TWO', 'tf1', 30)] });
    for (const answer of alone) expect(answer).toMatchObject({ money: { answer: 'sized' }, size: { shares: 30, stressedLossUsd: 359.62 }, binding: 'chosen_size' });
    // (183.96 above the two plans' 535.28, where 8,000 − 7,350 − 535.28 = 114.72 was free)
    expect(rowOf(window.combined, 'joint_stressed_loss')).toEqual(passedRow('joint_stressed_loss', null, 8000, 8069.25, -69.25, 183.96, 114.72));
    // the distance to the stops alone is kept: 7,250 + 60 shares × 6.7575
    expect(rowOf(window.combined, 'stop_distance')).toMatchObject({ kept: true, usedUsd: 7655.45 });
    refusedTogether(window, ['joint_stressed_loss']);
  });

  it('the distance to the stops, with the joint stressed loss: every limit that is passed is named, in the limits\' order', () => {
    // a stock with next to no range, no cost and no fall: close 100, stop 95, so a share's allowance is its 0.01 of range.
    // At 102 each of the 50 shares is 7.00 above its stop where 5.00 was planned.
    const quiet = () => onLevels(roundInput(), { close: 100, stop: 95, atr: 0.01, target: 120 });
    // the other position: 100 shares at 200, stop 126, 0.01 of allowance: 7,400 to its stop and 7,401 stressed
    const big = position('BIGS', { shares: 100, price: 200, stop: 126, plannedLossPerShare: 2, allowancePerShare: 0.01 });
    const { alone, window } = windowOf({ others: [big], made: [byHand('ONE', 'tf1', 50, quiet()), byHand('TWO', 'tf1', 50, quiet())], price: 102 });
    // alone: 600 of distance is left, less the other's planned 250: 350, which is 50 shares × 7.00; the joint loss leaves 49.71
    for (const answer of alone) expect(answer).toMatchObject({ money: { answer: 'sized' }, binding: 'joint_stressed_loss' });
    expect(rowOf(window.combined, 'stop_distance')).toMatchObject({ kept: false, limitUsd: 8000 });
    expect(rowOf(window.combined, 'joint_stressed_loss')).toMatchObject({ kept: false, limitUsd: 8000 });
    refusedTogether(window, ['stop_distance', 'joint_stressed_loss']);
  });

  // ROOM FREED THAT MORNING IS NOT HANDED OUT AGAIN (A11). A plan that is refused, or cut, or handed in wrongly, or not
  // handed in at all, stays counted at what it reserved: two fills that open higher cannot take what it gave up.
  const three = () => [byHand('ONE', 'tf1', 49), byHand('TWO', 'tf1', 49), byHand('THR', 'tf1', 49)];
  // what the morning can do to the third plan (its name sorts second of the three)
  const THIRD = {
    'its plan is found broken': (plan) => ({ ...plan, health: { state: 'broken' } }),
    'its opening volume is not known': (plan) => ({ ...plan, fill: { ...plan.fill, openingVolume: { ok: false, reason: 'halted' } } }),
    'it is handed in for another window': (plan) => ({ ...plan, fill: { ...plan.fill, window: '1200_central' } }),
    'it is handed in for another session': (plan) => ({ ...plan, fill: { ...plan.fill, session: DUE } }),
    'a report is now known inside its hold': (plan) => ({ ...plan, report: { known: true, touches: ENTRY } }),
  };
  const third = (how) => (plan, i) => (i === 2 ? THIRD[how](plan) : plan);

  it.each(Object.keys(THIRD))('the cash kept free, two fills opening higher beside a third plan when %s: what it reserved stays claimed, and neither fill is committed', (how) => {
    // each of the three reserved 4,924.52, in a book 100 above its floor. At 103.40 a fill of 49 shares costs 5,071.67
    // and, alone, may spend the free 100 and its own 4,924.52: 5,024.52. Two such fills take 200 more than they
    // reserved, and only 100 was free of every claim before the window.
    const { alone, window } = windowOf({ freeCashCents: 1_010_000, made: three(), amend: third(how) });
    expect(alone.map((a) => [a.money.answer, a.size?.usd ?? null])).toEqual([['sized', 5024.52], ['sized', 5024.52], ['follow_only', null]]);
    // the book after the two fills is within the limit, by the 4,824.52 the third plan gave up: that room is not theirs
    expect(rowOf(window.combined, 'cash_kept_free')).toEqual({
      id: 'cash_kept_free', symbol: null, kept: false, withinLimit: true, withinReserved: false, limitUsd: 14873.56, usedUsd: 10049.04, roomUsd: 4824.52, aboveReservedUsd: 200, freeBeforeUsd: 100,
    });
    expect(window.combined.kept).toBe(false);
    expect(window.answers.map((a) => a.setup.symbol)).toEqual(['ONE', 'THR', 'TWO']);
    expect(window.answers[0].money).toEqual({ answer: 'follow_only', reasons: [togetherReason(['cash_kept_free'])] });
    expect(window.answers[2].money).toEqual(window.answers[0].money);
    expect(window.answers[1]).toEqual(alone[2]); // the third's own answer, as it was
    expect(window.combined.checked.map((f) => f.symbol)).toEqual(['ONE', 'TWO']);
  });

  it('a fill at the price it was planned on is refused with the two that open higher: none of a window that passes a limit is committed', () => {
    // the third opens at its planned 100.40 and takes the 4,924.52 it reserved, no more. The two others take 200 more
    // than they reserved, where 100 was free: the three are answered alike
    const { alone, window } = windowOf({ freeCashCents: 1_010_000, made: three(), amend: (plan, i) => (i === 2 ? { ...plan, fill: { ...plan.fill, price: 100.4 } } : plan) });
    expect(alone.map((a) => [a.money.answer, a.size.usd])).toEqual([['sized', 5024.52], ['sized', 5024.52], ['sized', 4924.52]]);
    expect(alone[2].size.shares).toBe(49);
    expect(rowOf(window.combined, 'cash_kept_free')).toEqual(passedRow('cash_kept_free', null, 14873.56, 14973.56, -100, 200, 100));
    refusedTogether(window, ['cash_kept_free']);
    expect(window.answers.map((a) => a.setup.symbol)).toEqual(['ONE', 'THR', 'TWO']);
  });

  it('the third left out of the window, or cut to one share by a thin open: the same two fills are refused the same', () => {
    // NOT HANDED IN: its reservation is one of the book's other claims. The two fills' own reservations given back
    // leave 9,949.04, and they take 10,049.04
    const leftOut = windowOf({ freeCashCents: 1_010_000, made: three(), handIn: three().slice(0, 2) });
    expect(rowOf(leftOut.window.combined, 'cash_kept_free')).toEqual(passedRow('cash_kept_free', null, 9949.04, 10049.04, -100, 200, 100));
    refusedTogether(leftOut.window, ['cash_kept_free']);
    // CUT: 100 shares traded in the opening half hour, so the third fills 1 share for 103.50 where it reserved 4,924.52.
    // What it did not use is nobody's: the three fills are refused together, the one that used less than it reserved too
    const cut = windowOf({ freeCashCents: 1_010_000, made: three(), amend: (plan, i) => (i === 2 ? { ...plan, fill: { ...plan.fill, openingVolume: { ...plan.fill.openingVolume, value: 100 } } } : plan) });
    expect(cut.alone.map((a) => [a.size.shares, a.binding])).toEqual([[48.544492, 'cash_kept_free'], [48.544492, 'cash_kept_free'], [1, 'opening_volume']]);
    expect(rowOf(cut.window.combined, 'cash_kept_free')).toEqual({
      id: 'cash_kept_free', symbol: null, kept: false, withinLimit: true, withinReserved: false, limitUsd: 14873.56, usedUsd: 10152.54, roomUsd: 4721.02, aboveReservedUsd: 200, freeBeforeUsd: 100,
    });
    refusedTogether(cut.window, ['cash_kept_free']);
  });

  it('room that was free of every claim before the window is the fills\' to use: with 300 free the same two are kept, whatever the third does', () => {
    // 300 above the floor: each fills its whole 49 shares for 5,071.67, 147.15 more than it reserved, 294.29 together
    for (const how of Object.keys(THIRD)) {
      const { window } = windowOf({ freeCashCents: 1_030_000, made: three(), amend: third(how) });
      expect(rowOf(window.combined, 'cash_kept_free'), how).toMatchObject({ kept: true, withinLimit: true, withinReserved: true, aboveReservedUsd: 294.29, freeBeforeUsd: 300 });
      expect(sharesOf(window), how).toEqual([49, null, 49]);
    }
    // and on a morning when nothing moved, no fill takes more than its plan reserved: the third changes nothing, in a
    // book with no cash free at all
    for (const how of Object.keys(THIRD)) {
      const { window } = windowOf({ freeCashCents: 1_000_000, made: three(), price: 100.4, amend: third(how) });
      expect(rowOf(window.combined, 'cash_kept_free'), how).toMatchObject({ kept: true, withinLimit: true, withinReserved: true, aboveReservedUsd: 0, freeBeforeUsd: 0 });
      expect(sharesOf(window), how).toEqual([49, null, 49]);
    }
  });

  it('the 3% the same way: two fills opening higher beside a third plan that takes no fill', () => {
    // a position planning to lose 1,476.63 and three plans of 49 shares planning 437.15 each: 211.92 of the 3,000 is
    // free of every claim. At 103.40 each fill plans to lose 587.39, 150.24 more than its plan: 300.47 together
    const big = position('BIGS', { shares: 100, price: 50, stop: 49, plannedLossPerShare: 14.7663, allowancePerShare: 0.5 });
    const row = (fields) => ({ id: 'planned_risk', symbol: null, limitUsd: 3000, aboveReservedUsd: 300.47, ...fields });
    const refused = windowOf({ others: [big], made: three(), amend: third('its plan is found broken') });
    for (const answer of refused.alone.slice(0, 2)) expect(answer).toMatchObject({ money: { answer: 'sized' }, size: { shares: 49, plannedLossUsd: 587.39 }, binding: 'chosen_size' });
    // the book after the two fills plans to lose 2,651.40: within the 3,000, by room the third plan gave up
    expect(rowOf(refused.window.combined, 'planned_risk')).toEqual(row({ kept: false, withinLimit: true, withinReserved: false, usedUsd: 2651.4, roomUsd: 348.6, freeBeforeUsd: 211.92 }));
    expect(refused.window.answers.map(codesOf)).toEqual([['window_over_limit'], ['plan_broken'], ['window_over_limit']]);
    expect(refused.window.answers[0].money.reasons).toEqual([togetherReason(['planned_risk'])]);
    // not handed in, the third's 437.15 is one of the book's own: 3,088.55
    const leftOut = windowOf({ others: [big], made: three(), handIn: three().slice(0, 2) });
    expect(rowOf(leftOut.window.combined, 'planned_risk')).toEqual(row({ kept: false, withinLimit: false, withinReserved: false, usedUsd: 3088.55, roomUsd: -88.55, freeBeforeUsd: 211.92 }));
    refusedTogether(leftOut.window, ['planned_risk']);
    // a book that never held the third plan has its 437.15 free too, 649.07 in all: the same two fills are kept
    const never = windowOf({ others: [big], made: three().slice(0, 2) });
    expect(rowOf(never.window.combined, 'planned_risk')).toEqual(row({ kept: true, withinLimit: true, withinReserved: true, usedUsd: 2651.4, roomUsd: 348.6, freeBeforeUsd: 649.07 }));
    expect(sharesOf(never.window)).toEqual([49, 49]);
  });
});

describe('a window that cannot be read answers nothing', () => {
  const blank = (why) => ({ version: TRADE_SIZING_VERSION, at: 'fill_window', usable: false, why, answers: [], combined: null });
  const book = { ...emptyBook(), marksSession: ENTRY };

  it('no list of plans, a plan with no name, or one setup named twice: each is said, and no plan is answered', () => {
    expect(WINDOW_UNREADABLE).toEqual(['plans_missing', 'plan_unnamed', 'plan_twice']);
    for (const plans of [undefined, null, [], 'plans', 7, {}, { 0: atWindow(sizingInput()) }]) expect(fillWindowOf({ book, plans }), JSON.stringify(plans)).toEqual(blank('plans_missing'));
    for (const asked of [undefined, null, 'a window', 7, {}]) expect(fillWindowOf(asked), String(asked)).toEqual(blank('plans_missing'));
    const good = atWindow(sizingInput());
    for (const bad of [null, undefined, {}, 'plan', { setup: null }, { setup: 'a setup' }, { setup: {} }, { setup: { id: '' } }, { setup: { id: 7 } }, { setup: [] }]) {
      expect(fillWindowOf({ book, plans: [good, bad] }), JSON.stringify(bad)).toEqual(blank('plan_unnamed'));
      expect(fillWindowOf({ book, plans: [bad] })).toEqual(blank('plan_unnamed'));
    }
    // the same setup twice would be filled twice
    expect(fillWindowOf({ book, plans: [good, atWindow(sizingInput())] })).toEqual(blank('plan_twice'));
    expect(fillWindowOf({ book, plans: [good, atWindow(inStock('OTHR')), good] })).toEqual(blank('plan_twice'));
    // an unnamed plan is said before a name used twice
    expect(fillWindowOf({ book, plans: [good, good, {}] })).toEqual(blank('plan_unnamed'));
    // a gap in the list is a plan with no name
    const gap = new Array(2);
    gap[1] = good;
    expect(fillWindowOf({ book, plans: gap })).toEqual(blank('plan_unnamed'));
  });

  it('a window that can be read but has no fill: every plan is answered with its reasons, and there is nothing to check together', () => {
    const plans = [atWindow(sizingInput()), { setup: { id: 'b named', symbol: 'lower' } }, { setup: { id: 'a named', symbol: 'ANY' } }];
    const window = fillWindowOf({ book, plans });
    expect(window).toMatchObject({ usable: true, why: null, combined: null });
    expect(window.answers.map((a) => a.setup.id)).toEqual([`${SIGNAL}_FIXT_tf1`, 'a named', 'b named']);
    expect(window.answers.map((a) => a.money.answer)).toEqual(['follow_only', 'follow_only', 'follow_only']);
    expect(codesOf(window.answers[0])).toEqual(['plan_not_chosen']);
    expect(codesOf(window.answers[2])).toContain('setup_unreadable'); // its stock is not written the one way
    // names are told apart to the letter: two that differ only by a capital are two plans, not one named twice
    const cased = fillWindowOf({ book, plans: [{ setup: { id: 'a named', symbol: 'ANY' } }, { setup: { id: 'A named', symbol: 'ANY' } }] });
    expect(cased).toMatchObject({ usable: true, why: null, combined: null });
    expect(cased.answers.map((a) => a.setup.id)).toEqual(['A named', 'a named']);
    // no book at all: each plan says so
    const noBook = fillWindowOf({ plans: [atWindow(sizingInput()), atWindow(inStock('OTHR'))] });
    expect(noBook).toMatchObject({ usable: true, combined: null });
    for (const answer of noBook.answers) expect(answer.money.reasons).toEqual([{ code: 'book_unknown', input: 'book', because: 'book_missing' }]);
  });
});

describe('over made-up windows: the same properties, the combined check worked a second way', () => {
  const toCents = (x) => Math.max(1, Math.round(x * 100)) / 100;

  /** Up to three made-up setups chosen in turn on one made-up book, then a made-up morning. */
  function madeUpWindows(seed, count) {
    const inputs = madeUpInputs(seed, count * 3);
    const r = sequenceOf(seed + 11);
    const out = [];
    for (let w = 0; w < count; w += 1) {
      const three = inputs.slice(3 * w, 3 * w + 3);
      // now and then two of the three are setups in one stock: the second family's, on the first's stock and figures
      if (r() < 0.3) three[1] = { ...three[0], setup: setupOf(three[0].setup.levels, { symbol: three[0].setup.symbol, family: 'dv1' }), option: three[1].option };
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
      const plans = chosen.map(({ x }) => atWindow(x, { price: priceOf.get(x.setup.symbol), openingShares: r() < 0.1 ? Math.floor(r() * 2000) : 1e9 }));
      out.push({ book: morning, plans, chosen: chosen.map((c) => c.choice) });
    }
    return out;
  }

  /**
   * Two or three plans written by hand on a book where ONE limit is left about as much room as the plans planned to
   * use, on a morning when the stock is higher: the windows where the fills together may pass a limit each kept alone.
   */
  function tightWindows(seed, count) {
    const r = sequenceOf(seed);
    // The pullback with its target at 120. And, for the distance to the stops, a stock with next to no range, no cost
    // and no fall (close 100, stop 95): the distance to its stop is nearly all a share of it can lose.
    const usual = () => onLevels(sizingInput(), { target: 120 });
    const quiet = () => onLevels(roundInput(), { close: 100, stop: 95, atr: 0.01, target: 120 });
    const asUsual = plannedPositionOf(sizeTradeOf(usual()));
    const asQuiet = plannedPositionOf(sizeTradeOf(quiet()));
    const dollars = (f) => Number(f.n) / Number(f.d);
    const out = [];
    for (let n = 0; n < count; n += 1) {
      const stress = pick(r, ['cash_kept_free', 'planned_risk', 'stop_distance', 'joint_stressed_loss', 'single_position']);
      const [inputOf, as] = stress === 'stop_distance' ? [quiet, asQuiet] : [usual, asUsual];
      const howMany = wholeOf(r, 2, 3);
      const together = stress === 'single_position' || r() < 0.25; // two of them in one stock
      // (the quiet stock's stop is 8% under 103.26: it opens no higher than 103)
      const price = Math.min(wholeOf(r, 10_040, 10_340), stress === 'stop_distance' ? 10_300 : 10_340) / 100;
      const made = Array.from({ length: howMany }, (_, i) => {
        const input = inStock(together && i < 2 ? 'TGHT' : `T${i}`, together && i === 1 ? 'dv1' : 'tf1', inputOf());
        const record = { ...as, id: input.setup.id, symbol: input.setup.symbol, shares: wholeOf(r, 20_000_000, 60_000_000) / 1e6 };
        return { input, record: { ...record, reservedCents: Number(usesOf([record]).claimCents) } };
      });
      const planned = usesOf(made.map((m) => m.record));
      // What the stressed limit leaves the window, against what its plans planned to use. A share's value rises with
      // its price by 3% at most here, its planned loss by a third, and a quiet share's distance to its stop by six
      // tenths: the room is drawn to straddle each.
      const left = stress === 'cash_kept_free' || stress === 'single_position' ? 0.99 + r() * 0.05 : 0.97 + r() * (stress === 'stop_distance' ? 0.7 : 0.35);
      const others = [];
      let freeCashCents = 6_000_000;
      if (stress === 'cash_kept_free') freeCashCents = 1_000_000 + Math.round(Number(planned.claimCents) * (left - 1));
      if (stress === 'planned_risk') others.push(position('BIGS', { shares: 100, price: 50, stop: 49, plannedLossPerShare: Math.round((3000 - dollars(planned.risk) * left) * 100) / 10000, allowancePerShare: 0.5 }));
      if (stress === 'stop_distance') others.push(position('BIGS', { shares: 100, price: 200, stop: Math.round((200 - (8000 - dollars(planned.distance) * left) / 100) * 10000) / 10000, plannedLossPerShare: 2, allowancePerShare: 0.01 }));
      if (stress === 'joint_stressed_loss') others.push(position('BIGS', { shares: 100, price: 200, stop: Math.round((201 - (8000 - dollars(planned.joint) * left) / 100) * 10000) / 10000, plannedLossPerShare: 2, allowancePerShare: 1 }));
      if (stress === 'single_position') others.push(position('HELD', { symbol: 'TGHT', shares: Math.round(((20000 - dollars(planned.value.get('TGHT')) * left) / price) * 1e6) / 1e6, price, stop: 96, plannedLossPerShare: 2, allowancePerShare: 1 }));
      // now and then the last plan is found broken that morning: it takes no fill, and what it reserved stays its own
      const broken = r() < 0.35 ? howMany - 1 : -1;
      const book = { equityCents: 10_000_000, freeCashCents, marksSession: ENTRY, positions: [...others, ...made.map((m) => m.record)] };
      const plans = made.map((m, i) => ({ ...atWindow(m.input, { price, openingShares: 1e9 }), ...(i === broken ? { health: { state: 'broken' } } : {}) }));
      out.push({ stress, book, plans, chosen: made.map((m) => ({ size: { microShares: Math.round(m.record.shares * 1e6) } })) });
    }
    return out;
  }

  const windows = [...madeUpWindows(SEED, 200), ...tightWindows(SEED + 3, 300)];
  const answered = windows.map((w) => ({ ...w, alone: w.plans.map((plan) => fillTradeOf({ ...plan, book: w.book })), window: fillWindowOf({ book: w.book, plans: w.plans }) }));
  const byId = (a, b) => (a.setup.id < b.setup.id ? -1 : 1);

  it('there are windows of every kind: kept and passed, of one, two and three plans, with two plans in one stock', () => {
    const seen = { kept: 0, over: 0, none: 0, plans: {}, oneStock: 0, overBy: {}, freedOnly: 0, aboveKept: 0 };
    for (const { plans, window } of answered) {
      seen.plans[plans.length] = (seen.plans[plans.length] ?? 0) + 1;
      if (new Set(plans.map((p) => p.setup.symbol)).size < plans.length) seen.oneStock += 1;
      if (window.combined === null) { seen.none += 1; continue; }
      if (window.combined.kept) {
        seen.kept += 1;
        if (window.combined.limits.some((l) => l.aboveReservedUsd > 0)) seen.aboveKept += 1;
        continue;
      }
      seen.over += 1;
      for (const { id } of overOf(window)) seen.overBy[id] = (seen.overBy[id] ?? 0) + 1;
      if (window.combined.limits.every((l) => l.withinLimit)) seen.freedOnly += 1;
    }
    // on this seed, of 435 windows: 312 kept (in 280 of them a fill takes more than its plan reserved), 104 refused
    // together (rows passed: the joint stressed loss 49, the planned risk 29, the distance to the stops 26, one stock's
    // 20% 15, the cash kept free 11), 11 of those with the book after the window inside every limit; 19 with no fill;
    // 14 of one plan, 154 of two, 267 of three; 153 with two plans in one stock
    expect(answered.length).toBeGreaterThan(420);
    expect(seen.kept).toBeGreaterThan(150);
    expect(seen.over).toBeGreaterThan(60);
    expect(seen.none).toBeGreaterThan(10);
    expect(seen.oneStock).toBeGreaterThan(80);
    for (const n of [1, 2, 3]) expect(seen.plans[n] ?? 0, String(n)).toBeGreaterThan(10);
    // each of the four limits a window can pass alone is passed somewhere, and so is the distance to the stops
    for (const id of ['cash_kept_free', 'planned_risk', 'stop_distance', 'joint_stressed_loss', 'single_position']) expect(seen.overBy[id] ?? 0, id).toBeGreaterThan(10);
    // there are windows refused though the book after them is within every limit (room a plan gave up was used), and
    // windows kept whose fills took more than their plans reserved (room that was free)
    expect(seen.freedOnly).toBeGreaterThan(10);
    expect(seen.aboveKept).toBeGreaterThan(40);
  });

  it('each answer is the fill\'s own, alone on the one book; a window over a limit refuses every size and changes nothing else', () => {
    for (const { alone, window } of answered) {
      const expected = [...alone].sort(byId);
      expect(window.usable).toBe(true);
      if (window.combined === null || window.combined.kept) { expect(window.answers).toEqual(expected); continue; }
      const reason = reasonOfRows(overOf(window));
      window.answers.forEach((answer, i) => {
        if (expected[i].money.answer !== 'sized') { expect(answer).toEqual(expected[i]); return; }
        expect(answer.money).toEqual({ answer: 'follow_only', reasons: [reason] });
        expect(answer.size).toBeNull();
        expect({ ...answer, size: expected[i].size, money: expected[i].money }).toEqual(expected[i]);
      });
    }
  });

  it('no fill is above its chosen size', () => {
    let fills = 0;
    for (const { plans, chosen, alone } of answered) {
      plans.forEach((_, i) => {
        if (alone[i].money.answer !== 'sized') return;
        expect(alone[i].size.microShares).toBeLessThanOrEqual(chosen[i].size.microShares);
        fills += 1;
      });
    }
    expect(fills).toBeGreaterThan(600);
  });

  it('every order of the plans gives the same window', () => {
    const r = sequenceOf(SEED + 5);
    let reordered = 0;
    let sixWays = 0;
    for (const { book, plans, window } of answered) {
      if (plans.length < 2) continue;
      // every order of the first 60 windows of three plans; the reverse of every other; and one drawn order of each, on a
      // book whose positions are drawn in another order too
      const all = plans.length === 3 && sixWays < 60;
      if (all) sixWays += 1;
      for (const order of all ? everyOrderOf(plans) : [[...plans].reverse()]) expect(fillWindowOf({ book, plans: order })).toEqual(window);
      expect(fillWindowOf({ book: { ...book, positions: shuffled(r, book.positions) }, plans: shuffled(r, plans) })).toEqual(window);
      reordered += 1;
    }
    expect(reordered).toBeGreaterThan(300);
    expect(sixWays).toBe(60);
  });

  it('the combined check agrees, row by row, with the same sums worked a second way', () => {
    let rows = 0;
    for (const { book, plans, window } of answered) {
      const expected = combinedByHand(book, plans);
      if (expected === null) { expect(window.combined).toBeNull(); continue; }
      const verdicts = ({ id, symbol, kept, withinLimit, withinReserved }) => ({ id, symbol, kept, withinLimit, withinReserved });
      expect(window.combined.limits.map(verdicts)).toEqual(expected.map(verdicts));
      expect(window.combined.kept).toBe(expected.every((row) => row.kept));
      window.combined.limits.forEach((row, i) => {
        expect(Math.abs(row.usedUsd - expected[i].usedUsd), `${row.id} used`).toBeLessThan(0.0051);
        expect(Math.abs(row.limitUsd - expected[i].limitUsd), `${row.id} limit`).toBeLessThan(0.0051);
        expect(Math.abs(row.roomUsd - (expected[i].limitUsd - expected[i].usedUsd)), `${row.id} room`).toBeLessThan(0.0051);
        rows += 1;
      });
      // what was checked is every fill that had a size, and nothing else
      expect(window.combined.checked.map((f) => f.id)).toEqual(plans.map((plan) => fillTradeOf({ ...plan, book })).filter((a) => a.money.answer === 'sized').sort(byId).map((a) => a.setup.id));
    }
    expect(rows).toBeGreaterThan(1800);
  });

  it('the distance to the stops is never passed alone: a book over it after the window is over the joint stressed loss too', () => {
    let over = 0;
    for (const { window } of answered) {
      if (window.combined === null || rowOf(window.combined, 'stop_distance').withinLimit) continue;
      expect(rowOf(window.combined, 'joint_stressed_loss').withinLimit).toBe(false);
      over += 1;
    }
    expect(over).toBeGreaterThan(10);
  });

  it('a row is kept when it is within its limit and uses no freed room; and one that uses no freed room is within its limit', () => {
    // Each fill passed its own check with every other plan reserved in full, so fills that together take no more than
    // their own reservations and the room that was free cannot leave the book over the limit. The first check is the
    // book after the window, stated beside the second.
    const seen = { rows: 0, both: 0, freedOnly: 0, neither: 0 };
    for (const { window } of answered) {
      if (window.combined === null) continue;
      for (const row of window.combined.limits) {
        expect(row.kept).toBe(row.withinLimit && row.withinReserved);
        if (row.withinReserved) expect(row.withinLimit, row.id).toBe(true);
        expect(row.aboveReservedUsd).toBeGreaterThanOrEqual(0);
        expect(row.freeBeforeUsd).toBeGreaterThanOrEqual(0);
        seen.rows += 1;
        seen[row.kept ? 'both' : row.withinLimit ? 'freedOnly' : 'neither'] += 1;
      }
    }
    expect(seen.rows).toBeGreaterThan(2000);
    expect(seen.both).toBeGreaterThan(1500);
    expect(seen.freedOnly).toBeGreaterThan(10);
    expect(seen.neither).toBeGreaterThan(60);
  });

  it('whether the others fill does not hang on a plan that takes no fill: found broken that morning, or not handed in at all, they are answered the same', () => {
    let compared = 0;
    let refused = 0;
    let kept = 0;
    for (const { book, plans } of answered) {
      if (plans.length < 2) continue;
      const [first, ...rest] = plans;
      const broken = fillWindowOf({ book, plans: [{ ...first, health: { state: 'broken' } }, ...rest] });
      const absent = fillWindowOf({ book, plans: rest });
      expect(broken.answers.filter((a) => a.setup.id !== first.setup.id)).toEqual(absent.answers);
      expect(broken.combined?.kept ?? null).toBe(absent.combined?.kept ?? null);
      // and what the fills take above their plans, and what was free, are the same figures either way
      const figures = (window) => (window.combined === null ? null : window.combined.limits.map(({ id, symbol, aboveReservedUsd, freeBeforeUsd, withinReserved }) => ({ id, symbol, aboveReservedUsd, freeBeforeUsd, withinReserved })));
      expect(figures(broken)).toEqual(figures(absent));
      compared += 1;
      if (absent.combined !== null) { if (absent.combined.kept) kept += 1; else refused += 1; }
    }
    expect(compared).toBeGreaterThan(400);
    expect(kept).toBeGreaterThan(150);
    expect(refused).toBeGreaterThan(30);
  });
});

describe('the window\'s file reaches nothing', () => {
  const text = readFileSync(path.join(HERE, 'tradeSizingBook.js'), 'utf8');
  const code = stripComments(text, 'tradeSizingBook.js');

  it('it imports these five files and nothing else, and its code names no clock, chance, process or network', () => {
    expect(importSpecifiersOf(text, 'tradeSizingBook.js')).toEqual(['../mandateRounding.js', '../setupEvaluator/evidenceValues.js', './money.js', './tradeSizing.js', './tradeSizingFill.js']);
    expect(opaqueImportsOf(text, 'tradeSizingBook.js')).toEqual([]);
    const LOADS = /\bimport\s*\(|\bimport\s*\.\s*meta\b/;
    const REACH = /\b(?:Date|random|randomUUID|getRandomValues|performance|process|globalThis|navigator|document|fetch|XMLHttpRequest|WebSocket|console|setTimeout|setInterval|setImmediate|queueMicrotask|require|Intl|Temporal|crypto|localStorage)\b/;
    expect(code).not.toMatch(REACH);
    expect(code).not.toMatch(LOADS);
    // planted, where the window begins
    const WHERE = '  const { book = null, plans = null } = isObject(asked) ? asked : {};';
    expect(text.split(WHERE)).toHaveLength(2);
    const planted = (line) => stripComments(text.split(WHERE).join(`  ${line}\n${WHERE}`), 'tradeSizingBook.js');
    expect(planted('if (Date.now() < 0) return null;')).toMatch(REACH);
    expect(planted('const first = plans[Math.floor(Math.random() * 2)];')).toMatch(REACH);
    expect(planted('const more = import(asked.path);')).toMatch(LOADS);
    expect(planted('// Date.now() is never read here')).not.toMatch(REACH);
  });

  it('it has no rounding call of its own: dollars are shown by the engine\'s rounder and cents come from the book\'s own money file', () => {
    const ROUNDERS = ['round', 'floor', 'ceil', 'trunc', 'fround', 'toFixed', 'toPrecision'];
    expect(memberNamesOf(text, 'tradeSizingBook.js').map((m) => m.name).filter((name) => ROUNDERS.includes(name))).toEqual([]);
    expect(code).not.toMatch(/~~|[^|]\|\s*0\b|>>>?\s*0\b|\bparseInt\s*\(|\bMath\b/);
    expect(code).not.toMatch(/\b(?:executedPriceFor|executeIdeaFill|computeExecution)\b/);
    expect(memberNamesOf(`${text}\nconst n = Math.floor(1.5);`, 'tradeSizingBook.js').map((m) => m.name)).toContain('floor'); // planted
  });

  it('no limit is decided by a comparison of two floating-point numbers: every row compares exact decimals', () => {
    // the one place a row is kept or not
    expect(code.match(/compareDecimal\(used, limit\) <= 0/g)).toHaveLength(1);
    expect(code).not.toMatch(/usedUsd\s*[<>]=?|limitUsd\s*[<>]=?|roomUsd\s*[<>]=?/);
  });
});
