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
 * The combined check worked a second way (the fixtures' exact fractions): for each limit, what the book holds after
 * the window (every position that is not one of the window's reservations, and every fill at its own price paid)
 * against what the limit allows. One row a limit, and one for each stock a fill is in.
 */
function combinedByHand(book, plans) {
  const sized = plans.map((plan) => fillTradeOf({ ...plan, book })).filter((a) => a.money.answer === 'sized');
  if (sized.length === 0) return null;
  const ids = new Set(plans.map((plan) => plan.setup.id));
  const ofTheWindow = (p) => p.state === 'chosen' && ids.has(p.id);
  const fills = sized.map((a) => ({ symbol: a.setup.symbol, shares: a.size.shares, price: a.entry.price, stop: a.stop.price, plannedLossPerShare: a.perShare.usd, allowancePerShare: a.perShare.allowance }));
  const after = usesOf([...book.positions.filter((p) => !ofTheWindow(p)), ...fills]);
  const spent = [...usesOf(fills).value.values()].reduce(plus, whole(0));
  const givenBack = usesOf(book.positions.filter(ofTheWindow)).claimCents;
  const equity = book.equityCents;
  return [
    ['cash_kept_free', null, spent, cents(BigInt(book.freeCashCents) + givenBack - centsUp(equity, 10))],
    ['planned_risk', null, after.risk, cents(centsDown(equity, 3))],
    ['stop_distance', null, after.distance, cents(centsDown(equity, 8))],
    ['joint_stressed_loss', null, after.joint, cents(centsDown(equity, 8))],
    ...[...new Set(fills.map((f) => f.symbol))].sort().map((symbol) => ['single_position', symbol, after.value.get(symbol), cents(centsDown(equity, 20))]),
  ].map(([id, symbol, used, limit]) => ({ id, symbol, kept: against(used, limit) <= 0, usedUsd: Number(used.n) / Number(used.d), limitUsd: Number(limit.n) / Number(limit.d) }));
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
    const row = (id, symbol, limitUsd, usedUsd, roomUsd) => ({ id, symbol, kept: true, limitUsd, usedUsd, roomUsd });
    expect(window.combined).toEqual({
      kept: true,
      limits: [
        row('cash_kept_free', null, 90000, 15020.11, 74979.89), // both reservations given back, less the 10,000 kept; two fills of 7,510.05
        row('planned_risk', null, 3000, 1333.33, 1666.67),
        row('stop_distance', null, 8000, 561.12, 7438.88), // 149.453232 shares, each 3.7545 above its stop
        row('joint_stressed_loss', null, 8000, 1333.33, 6666.67),
        row('single_position', 'FIXT', 20000, 7510.05, 12489.95),
        row('single_position', 'OTHR', 20000, 7510.05, 12489.95),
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
  });

  it('the book and the plans are left as they were', () => {
    const { a, b, book } = twoStocks();
    const asked = { book, plans: [atWindow(a), atWindow(b)] };
    const before = JSON.stringify(asked);
    const first = fillWindowOf(asked);
    expect(JSON.stringify(asked)).toBe(before);
    expect(fillWindowOf(asked)).toEqual(first);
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
    expect(rowOf(both.combined, 'planned_risk')).toEqual({ id: 'planned_risk', symbol: null, kept: true, limitUsd: 3000, usedUsd: 3000, roomUsd: 0 });
    // A's plan is found broken: it takes no money. B is still counted beside A's whole 666.67
    const refused = fillWindowOf({ book, plans: [{ ...atWindow(a), health: { state: 'broken' } }, atWindow(b)] });
    expect(codesOf(refused.answers[0])).toEqual(['plan_broken']);
    expect(refused.answers[1]).toEqual(both.answers[1]);
    expect(limitOf(refused.answers[1], 'planned_risk')).toMatchObject({ usedUsd: 2666.65, roomUsd: 333.35 });
    expect(refused.answers[1]).toMatchObject({ size: { shares: 37.36555 }, binding: 'planned_risk', bindingAll: ['planned_risk', 'chosen_size'] });
    // the 666.67 A did not use is left unused
    expect(rowOf(refused.combined, 'planned_risk')).toMatchObject({ kept: true, usedUsd: 2333.33, roomUsd: 666.67 });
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
    expect(window.combined.limits.filter((l) => l.id === 'single_position')).toEqual([{ id: 'single_position', symbol: 'FIXT', kept: true, limitUsd: 20000, usedUsd: 20000, roomUsd: 0 }]);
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
    // together: 10,100 + 7,074.41 + 2,411.88
    expect(rowOf(window.combined, 'single_position', 'FIXT')).toEqual({ id: 'single_position', symbol: 'FIXT', kept: true, limitUsd: 20020, usedUsd: 19586.29, roomUsd: 433.71 });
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
    expect(rowOf(window.combined, 'single_position', 'FIXT')).toEqual({ id: 'single_position', symbol: 'FIXT', kept: true, limitUsd: 19000, usedUsd: 17900, roomUsd: 1100 });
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
    expect(rowOf(window.combined, 'planned_risk')).toEqual({ id: 'planned_risk', symbol: null, kept: false, limitUsd: 3000, usedUsd: 3085.29, roomUsd: -85.29 });
    expect(overOf(window)).toEqual([{ id: 'planned_risk' }]);
    window.answers.forEach((answer, i) => {
      expect(answer.money).toEqual({ answer: 'follow_only', reasons: [{ code: 'window_over_limit', input: 'plans', limits: [{ id: 'planned_risk' }] }] });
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
    expect(rowOf(window.combined, 'planned_risk')).toEqual({ id: 'planned_risk', symbol: null, kept: true, limitUsd: 3000, usedUsd: 2992.93, roomUsd: 7.07 });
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
  const windowOf = ({ freeCashCents = 6_000_000, others = [], made, price = 103.4 }) => {
    const book = { equityCents: 10_000_000, freeCashCents, marksSession: ENTRY, positions: [...others, ...made.map((m) => m.record)] };
    const plans = made.map((m) => atWindow(m.input, { price }));
    return { book, plans, alone: plans.map((plan) => fillTradeOf({ ...plan, book })), window: fillWindowOf({ book, plans }) };
  };
  const refusedTogether = (window, over) => {
    expect(window.combined.kept).toBe(false);
    expect(overOf(window)).toEqual(over);
    for (const answer of window.answers) expect(answer.money).toEqual({ answer: 'follow_only', reasons: [{ code: 'window_over_limit', input: 'plans', limits: over }] });
  };

  it('the cash kept free: two plans of 49 shares in a book 100 above its floor', () => {
    // each reserved 4,924.52; alone, each may spend 100 + its own 4,924.52 = 5,024.52. Together 10,049.04 against 100 + 9,849.04
    const { alone, window } = windowOf({ freeCashCents: 1_010_000, made: [byHand('ONE', 'tf1', 49), byHand('TWO', 'tf1', 49)] });
    for (const answer of alone) expect(answer).toMatchObject({ money: { answer: 'sized' }, binding: 'cash_kept_free', size: { usd: 5024.52 } });
    expect(rowOf(window.combined, 'cash_kept_free')).toEqual({ id: 'cash_kept_free', symbol: null, kept: false, limitUsd: 9949.04, usedUsd: 10049.04, roomUsd: -100 });
    refusedTogether(window, [{ id: 'cash_kept_free' }]);
    // 300 above its floor, each fills its whole 49 shares for 5,071.67, and the two are kept: 10,143.33 against 300 + 9,849.04
    const kept = windowOf({ freeCashCents: 1_030_000, made: [byHand('ONE', 'tf1', 49), byHand('TWO', 'tf1', 49)] }).window;
    expect(kept.combined.kept).toBe(true);
    expect(sharesOf(kept)).toEqual([49, 49]);
  });

  it('the 20% for one stock: two plans of 49 shares in a stock the book holds 96 shares of', () => {
    // the 96 held are worth 9,926.40 at 103.40. Alone, each has 20,000 − 9,926.40 − the other's 4,924.52 = 5,149.08 and
    // fills its 49 shares for 5,071.67. Together: 9,926.40 + 10,143.33 = 20,069.73
    const held = position('HELD', { symbol: 'FIXT', shares: 96, price: 103.4 });
    const { alone, window } = windowOf({ others: [held], made: [byHand('FIXT', 'tf1', 49), byHand('FIXT', 'dv1', 49)] });
    for (const answer of alone) expect(answer).toMatchObject({ money: { answer: 'sized' }, size: { shares: 49, usd: 5071.67 }, binding: 'chosen_size' });
    expect(rowOf(window.combined, 'single_position', 'FIXT')).toEqual({ id: 'single_position', symbol: 'FIXT', kept: false, limitUsd: 20000, usedUsd: 20069.73, roomUsd: -69.73 });
    refusedTogether(window, [{ id: 'single_position', symbol: 'FIXT' }]);
    // the same two plans in two stocks: each stock is under its own 20%, and the window is kept
    const apart = windowOf({ others: [held], made: [byHand('FIXT', 'tf1', 49), byHand('OTHR', 'tf1', 49)] }).window;
    expect(apart.combined.limits.filter((l) => l.id === 'single_position').map((l) => [l.symbol, l.kept, l.usedUsd])).toEqual([['FIXT', true, 14998.07], ['OTHR', true, 5071.67]]);
    expect(apart.combined.kept).toBe(true);
  });

  it('the joint stressed loss: two plans of 30 shares beside a position that leaves 650 of the 8%', () => {
    // the other position: 100 shares at 200, stop 127.50, 1.00 of allowance: (72.50 + 1) × 100 = 7,350 of the 8,000.
    // Each plan planned 267.64 and, alone, has 650 − 267.64 = 382.36; at 103.40 its 30 shares stress 359.62. Together 719.25
    const big = position('BIGS', { shares: 100, price: 200, stop: 127.5, plannedLossPerShare: 2, allowancePerShare: 1 });
    const { alone, window } = windowOf({ others: [big], made: [byHand('ONE', 'tf1', 30), byHand('TWO', 'tf1', 30)] });
    for (const answer of alone) expect(answer).toMatchObject({ money: { answer: 'sized' }, size: { shares: 30, stressedLossUsd: 359.62 }, binding: 'chosen_size' });
    expect(rowOf(window.combined, 'joint_stressed_loss')).toEqual({ id: 'joint_stressed_loss', symbol: null, kept: false, limitUsd: 8000, usedUsd: 8069.25, roomUsd: -69.25 });
    // the distance to the stops alone is kept: 7,250 + 60 shares × 6.7575
    expect(rowOf(window.combined, 'stop_distance')).toMatchObject({ kept: true, usedUsd: 7655.45 });
    refusedTogether(window, [{ id: 'joint_stressed_loss' }]);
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
    refusedTogether(window, [{ id: 'stop_distance' }, { id: 'joint_stressed_loss' }]);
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
  });

  it('a window that can be read but has no fill: every plan is answered with its reasons, and there is nothing to check together', () => {
    const plans = [atWindow(sizingInput()), { setup: { id: 'b named', symbol: 'lower' } }, { setup: { id: 'a named', symbol: 'ANY' } }];
    const window = fillWindowOf({ book, plans });
    expect(window).toMatchObject({ usable: true, why: null, combined: null });
    expect(window.answers.map((a) => a.setup.id)).toEqual([`${SIGNAL}_FIXT_tf1`, 'a named', 'b named']);
    expect(window.answers.map((a) => a.money.answer)).toEqual(['follow_only', 'follow_only', 'follow_only']);
    expect(codesOf(window.answers[0])).toEqual(['plan_not_chosen']);
    expect(codesOf(window.answers[2])).toContain('setup_unreadable'); // its stock is not written the one way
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
      const morning = { equityCents, freeCashCents: Math.min(equityCents, book.freeCashCents), marksSession: ENTRY, positions };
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
    const as = plannedPositionOf(sizeTradeOf(onLevels(sizingInput(), { target: 120 })));
    const dollars = (f) => Number(f.n) / Number(f.d);
    const out = [];
    for (let n = 0; n < count; n += 1) {
      const stress = pick(r, ['cash_kept_free', 'planned_risk', 'joint_stressed_loss', 'single_position']);
      const howMany = wholeOf(r, 2, 3);
      const together = stress === 'single_position' || r() < 0.25; // two of them in one stock
      const price = wholeOf(r, 10_040, 10_340) / 100;
      const made = Array.from({ length: howMany }, (_, i) => {
        const input = inStock(together && i < 2 ? 'TGHT' : `T${i}`, together && i === 1 ? 'dv1' : 'tf1', onLevels(sizingInput(), { target: 120 }));
        const record = { ...as, id: input.setup.id, symbol: input.setup.symbol, shares: wholeOf(r, 20_000_000, 60_000_000) / 1e6 };
        return { input, record: { ...record, reservedCents: Number(usesOf([record]).claimCents) } };
      });
      const planned = usesOf(made.map((m) => m.record));
      // What the stressed limit leaves the window, against what its plans planned to use. A share's value rises with
      // its price by 3% at most here, and its planned loss by a third: the room is drawn to straddle each.
      const left = stress === 'cash_kept_free' || stress === 'single_position' ? 0.99 + r() * 0.05 : 0.97 + r() * 0.35;
      const others = [];
      let freeCashCents = 6_000_000;
      if (stress === 'cash_kept_free') freeCashCents = 1_000_000 + Math.round(Number(planned.claimCents) * (left - 1));
      if (stress === 'planned_risk') others.push(position('BIGS', { shares: 100, price: 50, stop: 49, plannedLossPerShare: Math.round((3000 - dollars(planned.risk) * left) * 100) / 10000, allowancePerShare: 0.5 }));
      if (stress === 'joint_stressed_loss') others.push(position('BIGS', { shares: 100, price: 200, stop: Math.round((201 - (8000 - dollars(planned.joint) * left) / 100) * 10000) / 10000, plannedLossPerShare: 2, allowancePerShare: 1 }));
      if (stress === 'single_position') others.push(position('HELD', { symbol: 'TGHT', shares: Math.round(((20000 - dollars(planned.value.get('TGHT')) * left) / price) * 1e6) / 1e6, price, stop: 96, plannedLossPerShare: 2, allowancePerShare: 1 }));
      const book = { equityCents: 10_000_000, freeCashCents, marksSession: ENTRY, positions: [...others, ...made.map((m) => m.record)] };
      out.push({ stress, book, plans: made.map((m) => atWindow(m.input, { price, openingShares: 1e9 })), chosen: made.map((m) => ({ size: { microShares: Math.round(m.record.shares * 1e6) } })) });
    }
    return out;
  }

  const windows = [...madeUpWindows(SEED, 200), ...tightWindows(SEED + 3, 240)];
  const answered = windows.map((w) => ({ ...w, alone: w.plans.map((plan) => fillTradeOf({ ...plan, book: w.book })), window: fillWindowOf({ book: w.book, plans: w.plans }) }));
  const byId = (a, b) => (a.setup.id < b.setup.id ? -1 : 1);

  it('there are windows of every kind: kept and passed, of one, two and three plans, with two plans in one stock', () => {
    const seen = { kept: 0, over: 0, none: 0, plans: {}, oneStock: 0, overBy: {} };
    for (const { plans, window } of answered) {
      seen.plans[plans.length] = (seen.plans[plans.length] ?? 0) + 1;
      if (new Set(plans.map((p) => p.setup.symbol)).size < plans.length) seen.oneStock += 1;
      if (window.combined === null) seen.none += 1;
      else if (window.combined.kept) seen.kept += 1;
      else { seen.over += 1; for (const { id } of overOf(window)) seen.overBy[id] = (seen.overBy[id] ?? 0) + 1; }
    }
    // on this seed, of 375 windows: 262 kept, 94 over a limit (the planned risk 30, the joint stressed loss 25, one
    // stock's 20% 22, the cash kept free 17), 19 with no fill; 14 of one plan, 140 of two, 221 of three; 145 with two
    // plans in one stock
    expect(answered.length).toBeGreaterThan(350);
    expect(seen.kept).toBeGreaterThan(150);
    expect(seen.over).toBeGreaterThan(40);
    expect(seen.none).toBeGreaterThan(10);
    expect(seen.oneStock).toBeGreaterThan(80);
    for (const n of [1, 2, 3]) expect(seen.plans[n] ?? 0, String(n)).toBeGreaterThan(10);
    // each of the four limits a window can pass alone is passed somewhere
    for (const id of ['cash_kept_free', 'planned_risk', 'joint_stressed_loss', 'single_position']) expect(seen.overBy[id] ?? 0, id).toBeGreaterThan(10);
  });

  it('each answer is the fill\'s own, alone on the one book; a window over a limit refuses every size and changes nothing else', () => {
    for (const { alone, window } of answered) {
      const expected = [...alone].sort(byId);
      expect(window.usable).toBe(true);
      if (window.combined === null || window.combined.kept) { expect(window.answers).toEqual(expected); continue; }
      const over = overOf(window);
      window.answers.forEach((answer, i) => {
        if (expected[i].money.answer !== 'sized') { expect(answer).toEqual(expected[i]); return; }
        expect(answer.money).toEqual({ answer: 'follow_only', reasons: [{ code: 'window_over_limit', input: 'plans', limits: over }] });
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
      expect(window.combined.limits.map(({ id, symbol, kept }) => ({ id, symbol, kept }))).toEqual(expected.map(({ id, symbol, kept }) => ({ id, symbol, kept })));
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

  it('the distance to the stops is never passed alone: a window over it is over the joint stressed loss too', () => {
    for (const { window } of answered) {
      if (window.combined === null) continue;
      if (!rowOf(window.combined, 'stop_distance').kept) expect(rowOf(window.combined, 'joint_stressed_loss').kept).toBe(false);
    }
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
