// api/_utils/practiceField/tradeSizingBook.test.js
//
// Beta task 6.2, session 2: several plans in one fill window (tradeSizingBook.js, A11), as Astra ruled it on
// 24 December 2026 (rule v0.4) and in her review of that session (v0.5). One book as it stood before the window; every other chosen plan reserved in full; no
// fill above its chosen size, NOR ABOVE WHAT ITS OWN PLAN RESERVED of cash, of exposure, of planned loss and of
// stressed loss; room one plan does not use is not handed to another; the two volume limits are the stock's in this
// window, across families; the answer does not depend on the order the plans are handed in; and the combined fills are
// checked against every limit before any is committed. Astra's cases are here, to the digit. Her two grids of marks
// are in tradeSizingBook.grid.test.js. The combined check's refusal, which no window reaches any more, is held in
// tradeSizingBook.safeguard.test.js. NO PRICE HERE IS REAL.

import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { importSpecifiersOf, memberNamesOf, opaqueImportsOf, stripComments } from '../filmRoom/__fixtures__/jsSource.js';
import { sizeTradeOf, plannedPositionOf, TRADE_SIZING_VERSION, RESERVATION_LIMITS, RECORD_NAMES_ANOTHER_STOCK, RECORD_OFF_ITS_ENTRY_SESSION } from './tradeSizing.js';
import { fillTradeOf, filledPositionOf, FILL_WINDOW } from './tradeSizingFill.js';
import { fillWindowOf, WINDOW_UNREADABLE, COMBINED_LIMITS, READINGS_DIFFER, GROUP_NOT_AS_RECORDED, PLAN_HAS_NO_RECORD } from './tradeSizingBook.js';
import { SIGNAL, ENTRY, WINDOW, sizingInput, onLevels, emptyBook, bookBeside, position, setupOf, averageLevels, whole, against, microWithin } from './__fixtures__/tradeSizingCases.js';
import { sequenceOf, shuffled, usesOf } from './__fixtures__/tradeSizingMadeUp.js';
import {
  inStock, averageIn, breakdownIn, atWindow, everyOrderOf, frozen, dollarsOf, chosenOn, byHand, fillAsPosition, combinedByHand, madeUpWindows, tightWindows,
} from './__fixtures__/tradeSizingWindows.js';

// Hundreds of made-up windows are answered, in exact arithmetic: seconds of work on a busy machine, over the default 5.
vi.setConfig({ testTimeout: 30_000 });

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SEED = 20261223;

const limitOf = (answer, id) => answer.limits.find((l) => l.id === id);
const rowOf = (combined, id, symbol = null) => combined.limits.find((l) => l.id === id && l.symbol === symbol);
const codesOf = (answer) => answer.money.reasons.map((r) => r.code);
const sharesOf = (window) => window.answers.map((a) => a.size?.shares ?? null);
/** A row of the combined check that is kept both ways: `above` is what the fills take above what their plans reserved. */
const keptRow = (id, symbol, limitUsd, usedUsd, roomUsd, freeBeforeUsd, above = 0) => ({ id, symbol, kept: true, withinLimit: true, withinReserved: true, limitUsd, usedUsd, roomUsd, aboveReservedUsd: above, freeBeforeUsd });
/** The stock's opening half hour, for its fills together: a count of shares. */
const openingRow = (symbol, limitShares, usedShares, roomShares) => ({ id: 'opening_volume', symbol, kept: true, withinLimit: true, withinReserved: true, limitShares, usedShares, roomShares });
/** At an unchanged price a fill of the chosen size is all its plan reserved of exposure, of planned loss and of stressed loss. */
const AT_THE_CHOSEN_SIZE = ['chosen_size', 'reserved_exposure', 'reserved_planned_loss', 'reserved_stressed_loss'];
/** A fill at a higher price than planned: the planned loss its plan reserved buys fewer shares, and so does the stressed loss. */
const CUT_BY_ITS_OWN_LOSS = { binding: 'reserved_planned_loss', bindingAll: ['reserved_planned_loss', 'reserved_stressed_loss'] };
const noRoom = (limit, limits = [limit]) => ({ answer: 'follow_only', reasons: [{ code: 'no_room', limit, limits }] });
/** The pullback with its target at 120: room above a morning's higher price. */
const usual = () => onLevels(sizingInput(), { target: 120 });
/**
 * A window on a book written by hand. `made`: the plans' records the book holds; `handIn`: the plans handed to the
 * window, where they are not every plan the book holds; `amend`: what the morning changes of one of them.
 */
const windowOf = ({ equityCents = 10_000_000, freeCashCents = 6_000_000, others = [], made, price = 103.4, opening = 5_000_000, handIn = made, amend = (plan) => plan }) => {
  const book = { equityCents, freeCashCents, marksSession: ENTRY, positions: [...others, ...made.map((m) => m.record)] };
  const plans = handIn.map((m, i) => amend(atWindow(m.input, { price, openingShares: opening }), i));
  return { book, plans, alone: plans.map((plan) => fillTradeOf({ ...plan, book })), window: fillWindowOf({ book, plans }) };
};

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
    expect([FILL_WINDOW, WINDOW]).toEqual(['0900_central', '0900_central']);
    // one answer a plan, in the order of the setups' names, whatever order they were handed in
    expect(window.answers.map((x) => x.setup.id)).toEqual([`${SIGNAL}_FIXT_tf1`, `${SIGNAL}_OTHR_tf1`]);
    for (const answer of window.answers) {
      expect(answer).toMatchObject({ at: 'fill', money: { answer: 'sized', reasons: [] }, size: { shares: 74.726616 }, binding: 'budget', bindingAll: ['budget', ...AT_THE_CHOSEN_SIZE] });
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
        // each stock's two volume limits, for its fills together: one dollar in a thousand of the 97,550,000 it trades
        // a day, and one share in a hundred of the 5,000,000 of its opening half hour
        keptRow('daily_volume', 'FIXT', 97550, 7510.05, 90039.95, 90039.95),
        keptRow('daily_volume', 'OTHR', 97550, 7510.05, 90039.95, 90039.95),
        openingRow('FIXT', 50000, 74.726616, 49925.273384),
        openingRow('OTHR', 50000, 74.726616, 49925.273384),
      ],
      checked: [
        { id: `${SIGNAL}_FIXT_tf1`, symbol: 'FIXT', shares: 74.726616, microShares: 74_726_616 },
        { id: `${SIGNAL}_OTHR_tf1`, symbol: 'OTHR', shares: 74.726616, microShares: 74_726_616 },
      ],
    });
    expect(COMBINED_LIMITS).toEqual(['cash_kept_free', 'planned_risk', 'stop_distance', 'joint_stressed_loss', 'single_position', 'daily_volume', 'opening_volume']);
    expect([...new Set(window.combined.limits.map((l) => l.id))]).toEqual(COMBINED_LIMITS);
  });

  it('each answer is the check at the fill, asked alone on that one book', () => {
    const { a, b, book } = twoStocks();
    const plans = [atWindow(a, { price: 100.9 }), atWindow(b, { price: 99.9, openingShares: 4000 })];
    const window = fillWindowOf({ book, plans });
    expect(window.answers).toEqual(plans.map((plan) => fillTradeOf({ ...plan, book })));
    // A's planned loss as it reserved it at the higher price (666.666657… ÷ 9.4324189); B's opening half hour
    expect(sharesOf(window)).toEqual([70.678228, 40]);
    expect(window.answers.map((x) => x.binding)).toEqual(['reserved_planned_loss', 'opening_volume']);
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
    // a row for each stock a FILL is in: its 20% and its two volume limits
    expect(window.combined.limits.map((l) => [l.id, l.symbol])).toEqual([
      ['cash_kept_free', null], ['planned_risk', null], ['stop_distance', null], ['joint_stressed_loss', null], ['single_position', 'FIXT'], ['daily_volume', 'FIXT'], ['opening_volume', 'FIXT'],
    ]);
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
    expect(sharesOf(first)).toEqual([73.052854, 37.36555, null]);
    expect(codesOf(first.answers[2])).toEqual(['plan_not_chosen']); // a plan the book never held is answered, and takes nothing
    for (const order of everyOrderOf(plans)) {
      const again = fillWindowOf({ book, plans: order });
      expect(again).toEqual(first);
      expect(JSON.stringify(again)).toBe(JSON.stringify(first));
    }
    // nor on the order of the book's positions
    expect(fillWindowOf({ book: { ...book, positions: [...book.positions].reverse() }, plans })).toEqual(first);
  });

  it('two plans of one stock, sharing its opening half hour and its day\'s volume: both orders, and the book\'s positions the other way round, give the same window', () => {
    const made = [byHand(inStock('FIXT'), 60), byHand(averageIn('FIXT'), 40)];
    const { book, plans, window } = windowOf({ made, price: 100.9, opening: 5000 });
    expect(sharesOf(window)).toEqual([20, 30]);
    expect(fillWindowOf({ book, plans: [...plans].reverse() })).toEqual(window);
    expect(fillWindowOf({ book: { ...book, positions: [...book.positions].reverse() }, plans })).toEqual(window);
    expect(JSON.stringify(fillWindowOf({ book: frozen({ ...book, positions: [...book.positions].reverse().map((p) => ({ ...p })) }), plans: [...plans].reverse() }))).toBe(JSON.stringify(window));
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
    expect(refused.answers[1]).toMatchObject({ size: { shares: 37.36555 }, binding: 'planned_risk', bindingAll: ['planned_risk', ...AT_THE_CHOSEN_SIZE] });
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
    expect(rowOf(window.combined, 'planned_risk')).toEqual(keptRow('planned_risk', null, 3000, 2422.55, 577.45, 0));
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

  it('changed equity: a book worth more buys no more than each plan reserved; one worth less is cut by the book\'s own limits, each plan still counted beside the other\'s whole reservation', () => {
    const { a, b, book } = crowded();
    const plansAt = (price) => [atWindow(a, { price }), atWindow(b, { price })];
    // WORTH MORE, 110,000, and both stocks open at 100.90, where a share plans to lose 9.4324189. The morning's budget
    // (733.33) would buy 77.746052 shares and the 3,300 has room for 102.483432 and 67.146439 (v0.3 filled the 74.726616
    // and the 37.36555 chosen). Each is held to the planned loss it reserved: 666.666657… and 333.353325…
    const richer = { ...book, equityCents: 11_000_000, freeCashCents: book.freeCashCents + 1_000_000 };
    const rich = fillWindowOf({ book: richer, plans: plansAt(100.9) });
    expect(rich.answers.map((x) => limitOf(x, 'budget').shares)).toEqual([77.746052, 77.746052]);
    expect(rich.answers.map((x) => limitOf(x, 'planned_risk').shares)).toEqual([102.483432, 67.146439]);
    expect(rich.answers.map((x) => [x.size.shares, x.size.plannedLossUsd, x.binding])).toEqual([[70.678228, 666.67, 'reserved_planned_loss'], [35.341234, 333.35, 'reserved_planned_loss']]);
    // the 300 the richer book added is taken by neither
    expect(rowOf(rich.combined, 'planned_risk')).toEqual(keptRow('planned_risk', null, 3300, 3000, 300, 300));
    // WORTH LESS, 90,000: 3% is 2,700, and the held 1,999.98 with the two reservations is 3,000.02. A has the 2,700 less
    // the held and B's whole 333.35: 366.67. B has it less the held and A's whole 666.67: 33.35
    const poorer = { ...book, equityCents: 9_000_000 };
    const poor = fillWindowOf({ book: poorer, plans: plansAt(100.4) });
    expect(poor.answers.map((x) => [x.size.shares, x.size.plannedLossUsd, x.binding, x.bindingAll])).toEqual([[41.099639, 366.67, 'planned_risk', ['planned_risk']], [3.738573, 33.35, 'planned_risk', ['planned_risk']]]);
    // 1,999.98 + 366.67 + 33.35: the 300 between that and the 2,700 is handed to neither
    expect(rowOf(poor.combined, 'planned_risk')).toEqual(keptRow('planned_risk', null, 2700, 2400, 300, 0));
    expect(poor.combined.kept).toBe(true);
    // worth less, and both higher: the same 366.67 and 33.35 buy fewer shares
    expect(sharesOf(fillWindowOf({ book: poorer, plans: plansAt(100.9) }))).toEqual([38.873026, 3.536032]);
  });
});

describe('one stock\'s exposure is shared across plans in the same window (Astra\'s ruling 3)', () => {
  // A 100,000 book holds 100 shares of the stock at 100: 10,000 of the 20,000 one stock may take. Two of the scan's
  // setups in that stock are chosen the same night: the second family's first (74.707356 shares, 7,508.12), then the
  // pullback, which gets the 2,491.88 that is left: 24.794735 shares.
  const shared = () => {
    const pullback = inStock('FIXT');
    const average = averageIn('FIXT');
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
    expect(second).toMatchObject({ binding: 'single_position', bindingAll: ['single_position', ...AT_THE_CHOSEN_SIZE] });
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
    // the first: 20,020 − 10,100 − the pullback's 2,491.88 = 7,428.12 of the stock's 20%, 73.472262 shares; the planned
    // loss it reserved buys fewer at the higher price
    expect(stockRow(first)).toEqual({ limitUsd: 20020, usedUsd: 12591.88, roomUsd: 7428.12, shares: 73.472262 });
    expect(first).toMatchObject({ size: { shares: 69.903762, usd: 7067.34 }, ...CUT_BY_ITS_OWN_LOSS });
    // the second: 20,020 − 10,100 − the other's whole 7,508.12 = 2,411.88, 23.856152 shares. The 440.78 the first left
    // is not handed to it; and its own planned loss, as reserved, buys 23.200078
    expect(stockRow(second)).toEqual({ limitUsd: 20020, usedUsd: 17608.12, roomUsd: 2411.88, shares: 23.856152 });
    expect(second).toMatchObject({ size: { shares: 23.200078, usd: 2345.55 }, ...CUT_BY_ITS_OWN_LOSS });
    // together: 10,100 + 7,067.34 + 2,345.55. Before the window the held shares and the two plans were 80 over the
    // 20,020: no room was free, and neither fill takes more than its plan reserved
    expect(rowOf(window.combined, 'single_position', 'FIXT')).toEqual(keptRow('single_position', 'FIXT', 20020, 19512.89, 507.11, 0));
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
      expect(answer.money).toEqual(noRoom('single_position'));
      expect(limitOf(answer, 'single_position').shares).toBe(0);
    }
    expect(none.combined).toBeNull();
    expect(JSON.stringify(none)).not.toMatch(/sell|sale|reduce/i);
  });
});

describe('each fill is held to what its own plan reserved (Astra, 24 Dec 2026, question 1)', () => {
  // THE COLLISION FIXTURE: two thin stocks beside three positions planning to lose 1,999.98 of the 3,000. Each plan is
  // held to 50.47343 shares by its daily volume and plans to lose 450.29: 99.43 of the planned risk is left over.
  const thin = () => {
    const a = inStock('FIXT', sizingInput({ volume: 52_000 }));
    const b = inStock('OTHR', sizingInput({ volume: 52_000 }));
    return { a, b, ...chosenOn(bookBeside({ standard: 3 }), [a, b]) };
  };
  const heldRisk = (book) => dollarsOf(usesOf(book.positions.filter((p) => p.state === 'open')).risk);

  it('both volume-limited plans open at 102.40: each fills 41.064804 shares, cut by the planned loss it reserved, and both are committed (v0.3: 49.487621 each, and neither committed)', () => {
    const { a, b, choices, book } = thin();
    expect(choices.map((c) => [c.size.shares, c.size.plannedLossUsd, c.binding])).toEqual([[50.47343, 450.29, 'daily_volume'], [50.47343, 450.29, 'daily_volume']]);
    // WHAT THE PLAN RESERVED, in the exact amounts: 50.47343 shares at 100.5004, each 3.7545 above the 96.7459 stop and
    // planning to lose 8.9214084
    const record = book.positions.find((p) => p.id === a.setup.id);
    expect(record).toMatchObject({ state: 'chosen', shares: 50.47343, price: 100.5004, stop: 96.7459, reservedCents: 507_260 });
    const own = usesOf([record]);
    expect(dollarsOf(own.distance)).toBeCloseTo(189.502492935, 9);
    expect(dollarsOf(own.risk)).toBeCloseTo(450.294082379, 8);
    // both open at 102.40: a share costs 102.5024, is 5.7565 above its stop and plans to lose 10.9654504
    const plans = [atWindow(a, { price: 102.4 }), atWindow(b, { price: 102.4 })];
    const window = fillWindowOf({ book, plans });
    for (const answer of window.answers) {
      expect(answer).toMatchObject({ money: { answer: 'sized', reasons: [] }, entry: { price: 102.5024 }, size: { shares: 41.064804, microShares: 41_064_804, plannedLossUsd: 450.29 }, ...CUT_BY_ITS_OWN_LOSS });
      // THE ANSWER SAYS WHICH RESERVATION CUT THE FILL: its planned loss, 450.294082… ÷ 10.9654504
      expect(limitOf(answer, 'reserved_planned_loss')).toMatchObject({ appliesAt: 'fill', shares: 41.064804, limitUsd: 450.29 });
      expect(limitOf(answer, 'reserved_planned_loss').perShareUsd).toBeCloseTo(10.9654504, 9);
      expect(limitOf(answer, 'reserved_stressed_loss')).toMatchObject({ shares: 41.064804, limitUsd: 450.29 });
      // its cash and its exposure would have let it buy 49.48762, and so would the stock's daily volume: all v0.3 held it to
      expect(limitOf(answer, 'reserved_cash')).toMatchObject({ shares: 49.487621, limitUsd: 5072.6, perShareUsd: 102.5024 });
      expect(limitOf(answer, 'reserved_exposure')).toMatchObject({ shares: 49.48762, limitUsd: 5072.6 });
      expect(limitOf(answer, 'daily_volume')).toMatchObject({ shares: 49.487621 });
      expect(limitOf(answer, 'chosen_size')).toMatchObject({ shares: 50.47343 });
      expect(filledPositionOf(answer)).toMatchObject({ state: 'open', shares: 41.064804, pricePaid: 102.5024 });
    }
    // THE 8% OF DISTANCE TO THE STOPS IS NOT RESERVED PLAN BY PLAN: it stays a measure of the whole book. Held to the
    // distance its plan reserved (189.502492935 ÷ 5.7565) the fill would be 32.919741 shares
    expect(microWithin(own.distance, whole(57_565, 10_000))).toBe(32_919_741n);
    for (const answer of window.answers) {
      expect(limitOf(answer, 'stop_distance')).toMatchObject({ role: 'measure', shares: 1200.468601, limitUsd: 8000 });
      expect(answer.limits.map((l) => l.microShares)).not.toContain(32_919_741);
    }
    // TOGETHER: 2,900.57 of planned loss, of which the three held positions are 1,999.98 and each fill the 450.29 its
    // plan reserved. (v0.3's two fills of 542.65 came to 3,085.29, and neither was committed.)
    expect(heldRisk(book)).toBeCloseTo(1999.98, 9);
    expect(window.combined.kept).toBe(true);
    expect(rowOf(window.combined, 'planned_risk')).toEqual(keptRow('planned_risk', null, 3000, 2900.57, 99.43, 99.43));
    // each fill is 46.89 further from its stop than its plan reserved (41.064804 × 5.7565 against 189.50): that is taken
    // of the 6,721 of distance no plan had a claim on
    expect(rowOf(window.combined, 'stop_distance')).toEqual(keptRow('stop_distance', null, 8000, 1372.78, 6627.22, 6721, 93.77));
    expect(window.combined.limits.filter((row) => row.aboveReservedUsd > 0).map((row) => row.id)).toEqual(['stop_distance']);
    expect(window.answers.map(codesOf)).toEqual([[], []]);
    // the cut is the plan's own, whatever stands beside it: alone on an empty book the fill is the same 41.064804
    const alone = chosenOn(emptyBook(), [a]);
    expect(alone.choices[0]).toMatchObject({ size: { shares: 50.47343 }, binding: 'daily_volume' });
    expect(fillTradeOf({ ...plans[0], book: alone.book })).toMatchObject({ size: { shares: 41.064804 }, ...CUT_BY_ITS_OWN_LOSS });
  });

  it('only one of them opens higher: 41.064804 for it and the whole 50.47343 for the other; the book plans to lose 2,900.57 either way', () => {
    const { a, b, book } = thin();
    const window = fillWindowOf({ book, plans: [atWindow(a, { price: 102.4 }), atWindow(b)] });
    expect(sharesOf(window)).toEqual([41.064804, 50.47343]);
    // the one at its planned price is all its plan reserved, of each
    expect(window.answers[1]).toMatchObject({ binding: 'daily_volume', bindingAll: ['daily_volume', 'chosen_size', ...RESERVATION_LIMITS] });
    expect(rowOf(window.combined, 'planned_risk')).toEqual(keptRow('planned_risk', null, 3000, 2900.57, 99.43, 99.43));
    // and with neither moved
    const still = fillWindowOf({ book, plans: [atWindow(a), atWindow(b)] });
    expect(sharesOf(still)).toEqual([50.47343, 50.47343]);
    expect(rowOf(still.combined, 'planned_risk')).toEqual(keptRow('planned_risk', null, 3000, 2900.57, 99.43, 99.43));
  });

  it('the same plan held by its budget, alone on an empty book: 60.797015 shares at 102.40 (v0.3: 60.797016, the morning\'s budget)', () => {
    const input = sizingInput();
    const { choices, book } = chosenOn(emptyBook(), [input]);
    expect(choices[0]).toMatchObject({ size: { shares: 74.726616 }, binding: 'budget' });
    const fill = fillTradeOf({ ...atWindow(input, { price: 102.4 }), book });
    // the budget is two thirds of 1% of the book, 666.67 to the cent. The plan reserved 74.726616 × 8.9214084 =
    // 666.666657…, what its whole micro-shares came to. At 10.9654504 a share the first buys 60.797016, the second 60.797015
    expect(limitOf(fill, 'budget')).toMatchObject({ shares: 60.797016, limitUsd: 666.67 });
    expect(limitOf(fill, 'reserved_planned_loss')).toMatchObject({ shares: 60.797015, limitUsd: 666.67 });
    expect(fill).toMatchObject({ money: { answer: 'sized', reasons: [] }, size: { shares: 60.797015, microShares: 60_797_015 }, ...CUT_BY_ITS_OWN_LOSS });
    // (held to the distance its plan reserved as well, it would be 48.738135)
    expect(microWithin(usesOf([book.positions[0]]).distance, whole(57_565, 10_000))).toBe(48_738_135n);
  });

  it('a book full on the 3%, two stocks a cent or two higher: 74.641108 and 37.280135 shares, both committed (v0.3: 74.641109 and 37.280136, refused together for 0.0000047 of a dollar)', () => {
    // OTHR was cut by the 3% at the choice, to 37.36555 shares: what is left of the 3% is what rounding its shares down
    // left over
    const inputs = [inStock('FIXT'), inStock('OTHR')];
    const { choices, book } = chosenOn(bookBeside({ standard: 3 }), inputs);
    expect(choices.map((choice) => [choice.size.shares, choice.binding])).toEqual([[74.726616, 'budget'], [37.36555, 'planned_risk']]);
    const windowAt = (first, second) => fillWindowOf({ book, plans: [atWindow(inputs[0], { price: first }), atWindow(inputs[1], { price: second })] });
    const window = windowAt(100.41, 100.42);
    expect(sharesOf(window)).toEqual([74.641108, 37.280135]);
    for (const answer of window.answers) expect(answer).toMatchObject({ money: { answer: 'sized', reasons: [] }, ...CUT_BY_ITS_OWN_LOSS });
    expect(window.combined.kept).toBe(true);
    // in dollars and cents the limit is met; exactly, the book after the window is under it, as it was before
    expect(rowOf(window.combined, 'planned_risk')).toEqual(keptRow('planned_risk', null, 3000, 3000, 0, 0));
    const held = book.positions.filter((p) => p.state === 'open');
    expect(against(usesOf([...held, ...window.answers.map(fillAsPosition)]).risk, whole(3000))).toBe(-1);
    // each fill is the most its plan's reservation buys: one micro-share more would plan to lose more than was reserved
    for (const answer of window.answers) {
      const reserved = usesOf([book.positions.find((p) => p.id === answer.setup.id)]).risk;
      const fill = fillAsPosition(answer);
      expect(against(usesOf([fill]).risk, reserved)).toBe(-1);
      expect(against(usesOf([{ ...fill, shares: (answer.size.microShares + 1) / 1e6 }]).risk, reserved)).toBe(1);
    }
    // one of the two at the price it was planned on takes its whole reservation
    expect(sharesOf(windowAt(100.4, 100.42))).toEqual([74.726616, 37.280135]);
  });

  it('a refusal, a smaller fill or a plan not handed in gives no room to another plan that morning: the other is answered the same, to the letter', () => {
    const { a, b, book } = thin();
    const up = atWindow(a, { price: 102.4 });
    const peer = atWindow(b, { price: 102.4 });
    const mine = fillWindowOf({ book, plans: [up, peer] }).answers[0];
    expect(mine.size.shares).toBe(41.064804);
    const PEER = {
      'its plan is found broken': { ...peer, health: { state: 'broken' } },
      'its opening volume is not known': { ...peer, fill: { ...peer.fill, openingVolume: { ok: false, reason: 'halted' } } },
      'it is handed in for another window': { ...peer, fill: { ...peer.fill, window: '1200_central' } },
      'a report is now known inside its hold': { ...peer, report: { known: true, touches: ENTRY } },
      'it is cut to one share by a thin open': { ...peer, fill: { ...peer.fill, openingVolume: { ...peer.fill.openingVolume, value: 100 } } },
      'it opens lower and fills whole': atWindow(b, { price: 100.2 }),
    };
    for (const [how, changed] of Object.entries(PEER)) {
      const window = fillWindowOf({ book, plans: [up, changed] });
      expect(window.answers[0], how).toEqual(mine);
      expect(window.combined.kept, how).toBe(true);
      // before the window 99.43 of the 3% was free of every claim, the peer's included: that is unchanged
      expect(rowOf(window.combined, 'planned_risk'), how).toMatchObject({ kept: true, aboveReservedUsd: 0, freeBeforeUsd: 99.43 });
    }
    // the peer refused: the book after the window plans to lose 1,999.98 + 450.29, and the 450.29 the peer gave up is nobody's
    const refused = fillWindowOf({ book, plans: [up, PEER['its plan is found broken']] });
    expect(rowOf(refused.combined, 'planned_risk')).toEqual(keptRow('planned_risk', null, 3000, 2450.27, 549.73, 99.43));
    // NOT HANDED IN: the peer's reservation is one of the book's other claims
    const leftOut = fillWindowOf({ book, plans: [up] });
    expect(leftOut.answers).toEqual([mine]);
    expect(rowOf(leftOut.combined, 'planned_risk')).toEqual(keptRow('planned_risk', null, 3000, 2900.57, 99.43, 99.43));
  });

  it('an order under the smallest order after the cut takes no money, and names the reservation that cut it', () => {
    // a plan of one hundredth of a share, 1.01 at its planned price. At 102.40 the planned loss it reserved (0.089214…)
    // buys 0.008135 of a share: 83 cents
    const small = byHand(inStock('ONE', usual()), 0.01);
    const beside = byHand(inStock('TWO', usual()), 49);
    expect(small.record).toMatchObject({ shares: 0.01, reservedCents: 101 });
    const { window } = windowOf({ made: [small, beside], price: 102.4 });
    const [refused, filled] = window.answers;
    expect(refused.money).toEqual(noRoom('reserved_planned_loss', ['reserved_planned_loss', 'reserved_stressed_loss']));
    expect(limitOf(refused, 'reserved_planned_loss')).toMatchObject({ shares: 0.008135, usd: 0.83 });
    expect(limitOf(refused, 'chosen_size')).toMatchObject({ shares: 0.01, usd: 1.03 });
    expect([refused.size, filledPositionOf(refused)]).toEqual([null, null]);
    // the plan beside it is filled, cut the same way: 49 × 8.9214084 ÷ 10.9654504
    expect(filled).toMatchObject({ size: { shares: 39.866033 }, ...CUT_BY_ITS_OWN_LOSS });
    expect(window.combined.checked.map((f) => f.symbol)).toEqual(['TWO']);
    // at its planned price the small plan is the order it was chosen as
    expect(windowOf({ made: [small, beside], price: 100.4 }).window.answers[0]).toMatchObject({ money: { answer: 'sized' }, size: { shares: 0.01 }, binding: 'chosen_size' });
  });

  it('settlement on whole cents: what a fill costs, rounded up to the cent, is never more than the cents its plan claimed', () => {
    // Two plans of 49 shares in a book 100 above its floor. Each claimed 4,924.52: 49 × 100.5004 = 4,924.5196, up to the
    // cent. (v0.3, at 103.40: each fill cost 5,024.52, 100 more than its plan claimed, and both were refused together.)
    for (const [price, shares, costCents] of [[100, 49, 490_490], [100.4, 49, 492_452], [100.41, 48.94393, 491_938], [101, 45.848598, 463_534], [103.4, 36.467157, 377_448]]) {
      const made = [byHand(inStock('ONE', usual()), 49), byHand(inStock('TWO', usual()), 49)];
      expect(made.map((m) => m.record.reservedCents)).toEqual([492_452, 492_452]);
      const { window } = windowOf({ freeCashCents: 1_010_000, made, price });
      for (const answer of window.answers) {
        expect(answer.size.shares, String(price)).toBe(shares);
        expect(usesOf([fillAsPosition(answer)]).claimCents, String(price)).toBe(BigInt(costCents));
        expect(costCents).toBeLessThanOrEqual(492_452);
        expect(limitOf(answer, 'reserved_cash')).toMatchObject({ limitUsd: 4924.52, perShareUsd: answer.entry.price });
      }
      // the last check of cash, on the two fills together: the free 100 and the two claims given back, and nothing taken above the claims
      expect(rowOf(window.combined, 'cash_kept_free'), String(price)).toMatchObject({ kept: true, limitUsd: 9949.04, aboveReservedUsd: 0, freeBeforeUsd: 100 });
    }
  });

  it('a record that says another claim than its shares at its price work out to cannot be read: its own fill is refused naming the field, and no other plan is filled beside it', () => {
    const oneCentMore = (record) => ({ ...record, reservedCents: record.reservedCents + 1 });
    const oneCentLess = (record) => ({ ...record, reservedCents: record.reservedCents - 1 });
    const saysNone = (record) => { const copy = { ...record }; delete copy.reservedCents; return copy; };
    // its shares changed and its claim left as it was: the record of 49 shares now says one
    const otherShares = (record) => ({ ...record, shares: 1 });
    for (const said of [oneCentMore, oneCentLess, saysNone, otherShares]) {
      const made = [byHand(inStock('ONE', usual()), 49), byHand(inStock('TWO', usual()), 49)];
      made[1].record = said(made[1].record);
      const { alone, window } = windowOf({ freeCashCents: 1_030_000, made });
      expect(alone[1].money).toEqual({ answer: 'follow_only', reasons: [{ code: 'plan_unusable', input: 'book.positions', id: made[1].record.id, fields: ['reservedCents'] }] });
      // THE OTHER PLAN IS IN ANOTHER STOCK, and is not filled either: a book is never read with a position skipped,
      // and this one's shares are no more to be trusted than its claim. (v0.4 as first built checked the claim of the
      // plan being filled alone, and filled ONE beside it: 36.467157 shares.)
      expect(alone[0].money).toEqual({ answer: 'follow_only', reasons: [{ code: 'book_position_unusable', input: 'book.positions', ids: [made[1].record.id], unnamed: 0 }] });
      expect([alone[0].size, alone[0].limits]).toEqual([null, null]);
      expect(window.answers.map((a) => a.money)).toEqual([alone[0].money, alone[1].money]);
      expect(window.combined).toBeNull();
      // and with the changed plan not handed in at all, the same
      const without = windowOf({ freeCashCents: 1_030_000, made, handIn: [made[0]] }).window;
      expect(without.answers.map(codesOf)).toEqual([['book_position_unusable']]);
    }
    // the same two records as the rule made them: both fill, 36.467157 shares each
    const made = [byHand(inStock('ONE', usual()), 49), byHand(inStock('TWO', usual()), 49)];
    expect(sharesOf(windowOf({ freeCashCents: 1_030_000, made }).window)).toEqual([36.467157, 36.467157]);
  });
});

describe('the two volume limits are the stock\'s in this window, across families (Astra, 24 Dec 2026, question 2)', () => {
  /** A stock that trades this many dollars a day on its 20-session average: one in a thousand of it is the window's allowance. */
  const trading = (input, dollarVolume) => { input.prices = { ...input.prices, dollarVolume: { ...input.prices.dollarVolume, value: dollarVolume } }; return input; };
  const dailyOf = (answer) => { const { limitUsd, usedUsd, roomUsd } = limitOf(answer, 'daily_volume'); return { limitUsd, usedUsd, roomUsd }; };

  it('two $5,000 orders against one $5,000 daily allowance: the second is held to what is left (v0.3 gave each the whole allowance)', () => {
    const pullback = () => trading(inStock('FIXT'), 5_000_000);
    const average = () => trading(averageIn('FIXT'), 5_000_000);
    // alone, each family's setup is a $5,000 order: 49.751045 shares at 100.5004, held by the stock's daily volume
    for (const input of [pullback(), average()]) expect(sizeTradeOf(input)).toMatchObject({ size: { shares: 49.751045, usd: 5000 }, binding: 'daily_volume' });
    // chosen one after the other, the first takes the allowance. What is left for the second is a few millionths of a dollar: no order
    const { choices } = chosenOn(emptyBook(), [pullback(), average()]);
    expect(choices[0]).toMatchObject({ size: { shares: 49.751045, usd: 5000 }, binding: 'daily_volume' });
    expect(dailyOf(choices[0])).toEqual({ limitUsd: 5000, usedUsd: 0, roomUsd: 5000 });
    expect(choices[1].money).toEqual(noRoom('daily_volume'));
    expect(dailyOf(choices[1])).toEqual({ limitUsd: 5000, usedUsd: 5000, roomUsd: 0 });
    // whichever family is chosen first
    expect(chosenOn(emptyBook(), [average(), pullback()]).choices.map((c) => [c.setup.family, c.money.answer])).toEqual([['dv1', 'sized'], ['tf1', 'follow_only']]);
    // AN ALLOWANCE OF 8,000: the first takes its whole 7,510.05 and the second is held to the 489.95 left
    const wide = chosenOn(emptyBook(), [trading(inStock('FIXT'), 8_000_000), trading(averageIn('FIXT'), 8_000_000)]);
    expect(wide.choices.map((c) => [c.size.shares, c.size.usd, c.binding])).toEqual([[74.726616, 7510.05, 'budget'], [4.875057, 489.95, 'daily_volume']]);
    expect(dailyOf(wide.choices[1])).toEqual({ limitUsd: 8000, usedUsd: 7510.05, roomUsd: 489.95 });
    // the same two setups in two stocks: each has its own stock's allowance
    const apart = chosenOn(emptyBook(), [trading(inStock('FIXT'), 5_000_000), trading(averageIn('OTHR'), 5_000_000)]);
    expect(apart.choices.map((c) => [c.size.shares, c.binding])).toEqual([[49.751045, 'daily_volume'], [49.751045, 'daily_volume']]);
  });

  it('at the fill the actual dollars are checked against the same pool, and a higher price cannot widen a plan\'s claim on it', () => {
    const t = trading(inStock('FIXT'), 8_000_000);
    const d = trading(averageIn('FIXT'), 8_000_000);
    const { book } = chosenOn(emptyBook(), [t, d]);
    // nothing changed: each fill counts the other's planned dollars against the 8,000, and together they fill it
    const same = fillWindowOf({ book, plans: [atWindow(t), atWindow(d)] });
    expect(same.answers.map((x) => [x.setup.family, x.size.shares])).toEqual([['dv1', 4.875057], ['tf1', 74.726616]]);
    expect(same.answers.map(dailyOf)).toEqual([{ limitUsd: 8000, usedUsd: 7510.05, roomUsd: 489.95 }, { limitUsd: 8000, usedUsd: 489.95, roomUsd: 7510.05 }]);
    expect(rowOf(same.combined, 'daily_volume', 'FIXT')).toEqual(keptRow('daily_volume', 'FIXT', 8000, 8000, 0, 0));
    // the stock opens at 101: each fill is held to what its plan reserved, so it spends fewer dollars than planned, not more
    const up = fillWindowOf({ book, plans: [atWindow(t, { price: 101 }), atWindow(d, { price: 101 })] });
    expect(up.answers.map((x) => [x.size.shares, x.size.usd])).toEqual([[4.561596, 461.18], [69.920625, 7069.05]]);
    expect(up.answers.map((x) => limitOf(x, 'reserved_exposure').usd)).toEqual([489.95, 7510.05]);
    expect(rowOf(up.combined, 'daily_volume', 'FIXT')).toEqual(keptRow('daily_volume', 'FIXT', 8000, 7530.23, 469.77, 0));
    // TWO RECORDS NO CHOICE COULD HAVE MADE, each claiming the whole of a 5,000 allowance: neither fill is given the other's claim
    const twice = [byHand(trading(inStock('FIXT'), 5_000_000), 49.751045), byHand(trading(averageIn('FIXT'), 5_000_000), 49.751045)];
    const over = windowOf({ made: twice, price: 100.4 }).window;
    for (const answer of over.answers) {
      expect(answer.money).toEqual(noRoom('daily_volume'));
      expect(dailyOf(answer)).toEqual({ limitUsd: 5000, usedUsd: 5000, roomUsd: 0 });
    }
    expect(over.combined).toBeNull();
    // and two that fit, 30 and 19 shares (3,015.01 and 1,909.51 of the 5,000): each fills whole, and 75.48 is left
    const fit = windowOf({ made: [byHand(trading(inStock('FIXT'), 5_000_000), 30), byHand(trading(averageIn('FIXT'), 5_000_000), 19)], price: 100.4 }).window;
    expect(sharesOf(fit)).toEqual([19, 30]);
    expect(rowOf(fit.combined, 'daily_volume', 'FIXT')).toEqual(keptRow('daily_volume', 'FIXT', 5000, 4924.52, 75.48, 75.48));
  });

  it('shares already held count toward the stock\'s 20% and take none of the window\'s volume; nor does a plan that enters on another session', () => {
    // 100 held shares of the stock (10,000), then the second family's plan (7,508.12) and the pullback's (2,491.88)
    const pullback = inStock('FIXT');
    const average = averageIn('FIXT');
    const start = { equityCents: 10_000_000, freeCashCents: 9_000_000, marksSession: SIGNAL, positions: [position('HELD', { symbol: 'FIXT', shares: 100 })] };
    const { choices, book } = chosenOn(start, [average, pullback]);
    // at the choice: the first is charged nothing for the held shares, the second the first's planned 7,508.12
    expect(choices.map(dailyOf)).toEqual([{ limitUsd: 97550, usedUsd: 0, roomUsd: 97550 }, { limitUsd: 97550, usedUsd: 7508.12, roomUsd: 90041.88 }]);
    const window = fillWindowOf({ book, plans: [atWindow(pullback), atWindow(average)] });
    // at the fill: 10,000 of volume for the two fills, where the stock's 20% holds 20,000 with the held shares
    expect(rowOf(window.combined, 'daily_volume', 'FIXT')).toEqual(keptRow('daily_volume', 'FIXT', 97550, 10000, 87550, 87550));
    expect(rowOf(window.combined, 'single_position', 'FIXT')).toEqual(keptRow('single_position', 'FIXT', 20000, 20000, 0, 0));
    // A PLAN OF THE SAME STOCK FOR THE SESSION AFTER is in another window: it takes none of this one's allowance, at the
    // choice or at the fill. The same record for this entry session takes all of it
    const claim = byHand(trading(averageIn('FIXT'), 5_000_000), 49.751045).record;
    const first = byHand(trading(inStock('FIXT'), 5_000_000), 49.751045);
    const beside = (other) => ({ equityCents: 10_000_000, freeCashCents: 6_000_000, marksSession: SIGNAL, positions: [other] });
    // (a plan that fills the session after is of the night after: its id names this window's entry session as its
    // night. Question 25: with the first night's id and the later session, the rule refuses the record.)
    const later = { ...claim, id: `${ENTRY}_FIXT_dv1`, entrySession: '2026-06-12' };
    expect(sizeTradeOf({ ...first.input, book: beside(later) })).toMatchObject({ size: { shares: 49.751045 }, binding: 'daily_volume' });
    expect(sizeTradeOf({ ...first.input, book: beside(claim) }).money).toEqual(noRoom('daily_volume'));
    const atFill = (other) => fillTradeOf({ ...atWindow(first.input), book: { ...beside(other), marksSession: ENTRY, positions: [other, first.record] } });
    expect(atFill(later)).toMatchObject({ size: { shares: 49.751045 }, binding: 'daily_volume' });
    expect(dailyOf(atFill(later))).toEqual({ limitUsd: 5000, usedUsd: 0, roomUsd: 5000 });
    expect(limitOf(atFill(later), 'opening_volume').shares).toBe(50000); // nor any of this window's opening half hour
    expect(atFill(claim).money).toEqual(noRoom('daily_volume'));
    // AND IN THE WINDOW'S OWN CHECK OF THE STOCK'S VOLUME: the later session's plan sits in the book, not handed in. It
    // is in the stock's 20% and no part of this window's volume: the fill's 5,000 against the allowance of 5,000
    const one = fillWindowOf({ book: { ...beside(later), marksSession: ENTRY, positions: [later, first.record] }, plans: [atWindow(first.input)] });
    expect(sharesOf(one)).toEqual([49.751045]);
    expect(rowOf(one.combined, 'daily_volume', 'FIXT')).toEqual(keptRow('daily_volume', 'FIXT', 5000, 5000, 0, 0));
    expect(rowOf(one.combined, 'single_position', 'FIXT')).toMatchObject({ kept: true, usedUsd: 10000 });
    // the same record for this window's own session, not handed in, stays claimed: the fill has no room
    const full = fillWindowOf({ book: { ...beside(claim), marksSession: ENTRY, positions: [claim, first.record] }, plans: [atWindow(first.input)] });
    expect(full.answers[0].money).toEqual(noRoom('daily_volume'));
    expect(full.combined).toBeNull();
  });

  // One stock, two families, by hand: the pullback's plan of 60 shares and the second family's of 40.
  const sixty = () => byHand(inStock('FIXT'), 60);
  const forty = () => byHand(averageIn('FIXT'), 40);

  it('an opening half hour of 5,000 shares, plans of 60 and 40: 30 and 20; if the first fails, or is not handed in, the second still gets at most 20', () => {
    // 1% of 5,000 is 50 shares, shared by the shares each plan was chosen with: 60 of 100 and 40 of 100
    const both = windowOf({ made: [sixty(), forty()], price: 100.4, opening: 5000 }).window;
    expect(both.answers.map((x) => [x.setup.family, x.size.shares, x.binding, x.bindingAll])).toEqual([['dv1', 20, 'opening_volume', ['opening_volume']], ['tf1', 30, 'opening_volume', ['opening_volume']]]);
    expect(rowOf(both.combined, 'opening_volume', 'FIXT')).toEqual(openingRow('FIXT', 50, 50, 0));
    // THE FIRST FAILS, each way it can: the 30 it does not take stay unused
    const FAILS = [
      (plan) => ({ ...plan, health: { state: 'broken' } }),
      (plan) => ({ ...plan, report: { known: true, touches: ENTRY } }),
      (plan) => ({ ...plan, fill: { ...plan.fill, window: '1200_central' } }),
      (plan) => ({ ...plan, cost: { ...plan.cost, known: false } }),
    ];
    for (const fail of FAILS) {
      const window = windowOf({ made: [sixty(), forty()], price: 100.4, opening: 5000, amend: (plan, i) => (i === 0 ? fail(plan) : plan) }).window;
      expect(window.answers.map((x) => [x.setup.family, x.size?.shares ?? null])).toEqual([['dv1', 20], ['tf1', null]]);
      expect(rowOf(window.combined, 'opening_volume', 'FIXT')).toEqual(openingRow('FIXT', 50, 20, 30));
    }
    // NOT HANDED IN: the group is named from the book as it stood before the window, never from the fills that went through
    const leftOut = windowOf({ made: [sixty(), forty()], handIn: [forty()], price: 100.4, opening: 5000 }).window;
    expect(sharesOf(leftOut)).toEqual([20]);
    expect(rowOf(leftOut.combined, 'opening_volume', 'FIXT')).toEqual(openingRow('FIXT', 50, 20, 30));
    // a book that never held the first plan: the 50 are the second's, and it fills the 40 it chose
    expect(windowOf({ made: [forty()], price: 100.4, opening: 5000 }).window.answers[0]).toMatchObject({ size: { shares: 40 }, binding: 'chosen_size' });
    // TWO PLANS OF 50 SHARES AGAINST THE ONE ALLOWANCE OF 50: 25 and 25 (v0.3: 50 and 50)
    const fifty = windowOf({ made: [byHand(inStock('FIXT'), 50), byHand(averageIn('FIXT'), 50)], price: 100.4, opening: 5000 }).window;
    expect(sharesOf(fifty)).toEqual([25, 25]);
    expect(rowOf(fifty.combined, 'opening_volume', 'FIXT')).toEqual(openingRow('FIXT', 50, 50, 0));
    // each plan is held to its own chosen quantity as well: of 20,000 shares the parts are 120 and 80, and the fills 60 and 40
    const busy = windowOf({ made: [sixty(), forty()], price: 100.4, opening: 20_000 }).window;
    expect(busy.answers.map((x) => [limitOf(x, 'opening_volume').shares, x.size.shares, x.binding])).toEqual([[80, 40, 'chosen_size'], [120, 60, 'chosen_size']]);
  });

  it('a plan whose record is changed keeps its part of the opening half hour from the other: shares changed, or the entry session (v0.4 as first built gave the second 40)', () => {
    // THE CONTROL: 30 and 20, as above
    expect(windowOf({ made: [sixty(), forty()], price: 100.4, opening: 5000 }).window.answers.map((x) => [x.setup.family, x.size.shares])).toEqual([['dv1', 20], ['tf1', 30]]);
    const changed = (fields) => { const first = sixty(); return { ...first, record: { ...first.record, ...fields } }; };
    const stockOf = (first, more = {}) => windowOf({ made: [first, forty(), byHand(inStock('OTHR'), 30)], price: 100.4, opening: 5000, ...more });

    // ITS SHARES SAY 1 AND ITS CLAIM IS STILL THE 60 SHARES': the record cannot be read, so no plan of the book is
    // filled, in this stock or in another. (Believed, the 1 share would have left the second 40 of the 41 chosen.)
    const lying = changed({ shares: 1 });
    expect(lying.record.reservedCents).toBe(603_003);
    const one = stockOf(lying).window;
    expect(one.answers.map((x) => [x.setup.symbol, x.setup.family, codesOf(x)])).toEqual([['FIXT', 'dv1', ['book_position_unusable']], ['FIXT', 'tf1', ['plan_unusable']], ['OTHR', 'tf1', ['book_position_unusable']]]);
    expect(one.answers[1].money.reasons).toEqual([{ code: 'plan_unusable', input: 'book.positions', id: lying.record.id, fields: ['reservedCents'] }]);
    expect(one.combined).toBeNull();

    // ITS RECORD IS ON ANOTHER ENTRY SESSION THAN ITS ID GIVES (Astra, 25 Dec 2026, question 25): the next session, a
    // Saturday, the signal night. The id names the night of the 10th, and the session after it is the 11th. Its own
    // fill is refused, naming `entrySession`. The stock's other plan is refused BY ITS OWN CHECK, before any plan is
    // grouped with its stock, naming the record and why; the other stock fills. (Until v0.6 the second plan's own
    // check gave it all 40, and only the window, seeing the first plan handed in, took them back.)
    const offSession = (...ids) => ({ answer: 'follow_only', reasons: [{ code: 'book_position_unusable', input: 'book.positions', ids, unnamed: 0, because: RECORD_OFF_ITS_ENTRY_SESSION }] });
    expect(RECORD_OFF_ITS_ENTRY_SESSION).toBe('record_entry_session_not_its_ids');
    for (const session of ['2026-06-12', '2026-06-13', SIGNAL]) {
      const stray = changed({ entrySession: session });
      const { alone, window } = stockOf(stray);
      // each answered alone, and in the window: the same answers
      expect(alone.map((x) => [x.setup.family, x.size?.shares ?? null]), session).toEqual([['tf1', null], ['dv1', null], ['tf1', 30]]);
      expect(window.answers.map((x) => [x.setup.symbol, x.setup.family, x.size?.shares ?? null]), session).toEqual([['FIXT', 'dv1', null], ['FIXT', 'tf1', null], ['OTHR', 'tf1', 30]]);
      expect(window.answers[1].money.reasons, session).toEqual([{ code: 'plan_unusable', input: 'book.positions', id: stray.record.id, fields: ['entrySession'] }]);
      expect(window.answers[0].money, session).toEqual(offSession(stray.record.id));
      expect(window.answers.map((x) => x.money), session).toEqual([alone[1].money, alone[0].money, alone[2].money]);
      // refused before any limit was worked out: no share of the opening half hour at all, not 40 and not 20
      expect([window.answers[0].size, window.answers[0].limits], session).toEqual([null, null]);
      expect(filledPositionOf(window.answers[0])).toBeNull();
      // only the other stock's fill is checked, and committed
      expect(window.combined.checked.map((f) => [f.symbol, f.shares])).toEqual([['OTHR', 30]]);
      expect(window.combined.kept).toBe(true);
      expect(rowOf(window.combined, 'opening_volume', 'FIXT')).toBeUndefined();
    }
    expect(GROUP_NOT_AS_RECORDED).toBe('record_names_another_entry_session');

    // A PLAN REFUSED FOR ANOTHER FIELD OF ITS RECORD (its stop, its target, the rule that chose it) is still the plan
    // of this window the book says it is: it keeps its part of the 50, and the second gets its 20 as ever
    for (const fields of [{ stop: 96 }, { target: 121 }, { version: undefined }]) {
      const window = windowOf({ made: [changed(fields), forty()], price: 100.4, opening: 5000 }).window;
      expect(window.answers.map((x) => [x.setup.family, x.size?.shares ?? null, codesOf(x)]), JSON.stringify(fields)).toEqual([['dv1', 20, []], ['tf1', null, ['plan_unusable']]]);
      expect(rowOf(window.combined, 'opening_volume', 'FIXT')).toEqual(openingRow('FIXT', 50, 20, 30));
    }

    // A STRAY IN ANOTHER STOCK takes nothing from this one: the two share their 50 as ever
    const elsewhere = byHand(inStock('OTHR'), 30);
    elsewhere.record = { ...elsewhere.record, entrySession: '2026-06-12' };
    const apart = windowOf({ made: [sixty(), forty(), elsewhere], price: 100.4, opening: 5000 }).window;
    expect(apart.answers.map((x) => [x.setup.symbol, x.setup.family, x.size?.shares ?? null, codesOf(x)])).toEqual([['FIXT', 'dv1', 20, []], ['FIXT', 'tf1', 30, []], ['OTHR', 'tf1', null, ['plan_unusable']]]);
    // TWO STRAYS IN ONE STOCK: each is refused by its own check, for its own record and for the other's, which it names
    const both = windowOf({ made: [changed({ entrySession: '2026-06-12' }), { ...forty(), record: { ...forty().record, entrySession: '2026-06-12' } }], price: 100.4, opening: 5000 }).window;
    expect(both.answers.map(codesOf)).toEqual([['book_position_unusable', 'plan_unusable'], ['book_position_unusable', 'plan_unusable']]);
    expect(both.answers.map((x) => x.money.reasons[0])).toEqual([offSession(both.answers[1].setup.id).reasons[0], offSession(both.answers[0].setup.id).reasons[0]]);
    // EVERY OTHER PLAN OF THE STOCK IS REFUSED, WHEREVER IT STANDS AMONG THE ANSWERS, not the first alone. The stray is the
    // plan whose answer comes first:
    const strayForty = () => { const second = forty(); return { ...second, record: { ...second.record, entrySession: '2026-06-12' } }; };
    const turned = windowOf({ made: [sixty(), strayForty()], price: 100.4, opening: 5000 }).window;
    expect(turned.answers.map((x) => [x.setup.family, x.size?.shares ?? null, codesOf(x)])).toEqual([['dv1', null, ['plan_unusable']], ['tf1', null, ['book_position_unusable']]]);
    expect(turned.answers[1].money).toEqual(offSession(turned.answers[0].setup.id));
    // and a stock of three plans, of 60, 40 and 25 shares. The control: the 50 are shared 24, 16 and 10
    const third = () => byHand(breakdownIn('FIXT'), 25);
    expect(windowOf({ made: [sixty(), forty(), third()], price: 100.4, opening: 5000 }).window.answers.map((x) => [x.setup.family, x.size.shares])).toEqual([['ct1', 10], ['dv1', 16], ['tf1', 24]]);
    const three = windowOf({ made: [changed({ entrySession: '2026-06-12' }), forty(), third()], price: 100.4, opening: 5000 }).window;
    expect(three.answers.map((x) => [x.setup.family, x.size?.shares ?? null, codesOf(x)])).toEqual([['ct1', null, ['book_position_unusable']], ['dv1', null, ['book_position_unusable']], ['tf1', null, ['plan_unusable']]]);
    for (const other of three.answers.slice(0, 2)) expect(other.money).toEqual(offSession(three.answers[2].setup.id));
    expect(three.combined).toBeNull();
    // THE STRAY HANDED IN UNDER ANOTHER NAME (the fresh review's second look at Part 3): its record puts it in another
    // entry session AND the setup handed in for it says another symbol. It is still its stock's stray, by the stock
    // its id names: the second plan is not given the stock's whole 50 (before: 40 shares, where the control gives 20)
    const unnamedStray = (symbol, more = []) => windowOf({ made: [changed({ entrySession: '2026-06-12' }), forty(), ...more], price: 100.4, opening: 5000, amend: (plan, i) => (i === 0 ? { ...plan, setup: { ...plan.setup, symbol } } : plan) }).window;
    const strayId = changed({}).record.id;
    for (const symbol of ['ELSE', 'fixt', 'FIXT ', '', undefined, null, 7]) {
      const w = unnamedStray(symbol);
      expect([w.answers[0].setup.family, w.answers[0].size, w.answers[0].money], String(symbol)).toEqual(['dv1', null, offSession(strayId)]);
      expect([w.answers[1].setup.id, w.answers[1].size, w.answers[1].money.reasons.filter((r) => r.code === 'plan_unusable').map((r) => r.fields)], String(symbol)).toEqual([strayId, null, [['symbol', 'entrySession']]]);
      expect(w.combined, String(symbol)).toBeNull();
    }
    // under the name of another stock of the window, neither stock's plan is filled beside it (which of its two names
    // is the wrong one is not for the window to say): the stricter reading. A plan of a third stock fills as ever.
    // The plan of the stock its id names is refused by its own check (question 25). THE PLAN OF THE STOCK IT WAS
    // HANDED IN UNDER IS HELD BY THE WINDOW, as before: by the book the record is no plan of that stock's
    const under = unnamedStray('OTHR', [byHand(inStock('OTHR'), 30), byHand(inStock('THRD'), 10)]);
    expect(under.answers.map((x) => [x.setup.id.split('_').slice(1).join(' '), x.size?.shares ?? null, codesOf(x).filter((code) => code !== 'setup_unreadable')])).toEqual([['FIXT dv1', null, ['book_position_unusable']], ['FIXT tf1', null, ['plan_unusable']], ['OTHR tf1', null, ['book_position_unusable']], ['THRD tf1', 10, []]]);
    expect(under.answers[0].money).toEqual(offSession(strayId));
    expect(under.answers[2].money.reasons).toEqual([{ code: 'book_position_unusable', input: 'book.positions', ids: [strayId], unnamed: 0, because: GROUP_NOT_AS_RECORDED }]);
    // (that plan's own check had sized it: the window took its 30 back, and kept the rest of its answer for the record)
    expect(under.answers[2].limits).not.toBeNull();
    expect(under.combined.checked.map((f) => [f.symbol, f.shares])).toEqual([['THRD', 10]]);
    // (the control: the same two more plans beside a stray under its own name fill, 30 and 10)
    expect(sharesOf(windowOf({ made: [changed({ entrySession: '2026-06-12' }), forty(), byHand(inStock('OTHR'), 30), byHand(inStock('THRD'), 10)], price: 100.4, opening: 5000 }).window)).toEqual([null, null, 30, 10]);
    // THE SAME RECORD NOT HANDED IN (question 25. Until v0.6 the second was given its 40 here, and the build record
    // said so): the changed record stays in the book and its plan is left out of the window. The second plan's own
    // check holds every chosen record to its id, handed in or not: no fill, and the record is named
    const leftOut = windowOf({ made: [changed({ entrySession: '2026-06-12' }), forty()], handIn: [forty()], price: 100.4, opening: 5000 }).window;
    expect(sharesOf(leftOut)).toEqual([null]);
    expect(leftOut.answers[0].money).toEqual(offSession(strayId));
    expect(leftOut.combined).toBeNull();
  });

  // ASTRA'S REVIEW OF SESSION 2: "A changed reservation symbol can still redistribute opening volume ... Validate every
  // chosen reservation's symbol against its setup ID before grouping, including omitted plans." The id is the scan's
  // own, `{session}_{symbol}_{family}`: the stock it names is the stock the record must be filed under.
  it('a reservation whose symbol is not the stock its id names: its own fill is refused and no plan of either stock is filled beside it, handed in or not (v0.4 gave the second plan 40 shares, not 20)', () => {
    const FIRST = `${SIGNAL}_FIXT_tf1`;
    const answersOf = (window) => window.answers.map((x) => [x.setup.symbol, x.setup.family, x.size?.shares ?? null, codesOf(x)]);
    const beside = (...ids) => ({ answer: 'follow_only', reasons: [{ code: 'book_position_unusable', input: 'book.positions', ids, unnamed: 0, because: RECORD_NAMES_ANOTHER_STOCK }] });
    // HER CASE: the plans of 60 and 40 shares of one stock, on an opening half hour of 5,000 shares, and a plan in
    // another stock. THE CONTROL, nothing changed: 30 and 20, and the other stock's 30
    const others = () => [forty(), byHand(inStock('OTHR'), 30)];
    expect(answersOf(windowOf({ made: [sixty(), ...others()], price: 100.4, opening: 5000 }).window)).toEqual([['FIXT', 'dv1', 20, []], ['FIXT', 'tf1', 30, []], ['OTHR', 'tf1', 30, []]]);
    // ONLY THE FIRST RESERVATION'S SYMBOL IS CHANGED; its id is left as it was
    const moved = (symbol = 'ELSE') => { const first = sixty(); return { ...first, record: { ...first.record, symbol } }; };
    expect(moved().record).toMatchObject({ id: FIRST, symbol: 'ELSE', state: 'chosen', shares: 60 });
    const { alone, window } = windowOf({ made: [moved(), ...others()], price: 100.4, opening: 5000 });
    // WHAT THE WINDOW ANSWERS, PLAN BY PLAN:
    //   the first (FIXT, tf1)   its own record is not its setup's: `plan_unusable`, naming `symbol`. No fill
    //   the second (FIXT, dv1)  no fill: a chosen plan whose id names this stock is filed under another, so the plans the
    //                           stock's opening half hour is shared among cannot be named. It names that record
    //   the third (OTHR)        fills its 30 shares as ever, and alone is checked and committed
    expect(answersOf(window)).toEqual([['FIXT', 'dv1', null, ['book_position_unusable']], ['FIXT', 'tf1', null, ['plan_unusable']], ['OTHR', 'tf1', 30, []]]);
    expect(window.answers[1].money).toEqual({ answer: 'follow_only', reasons: [{ code: 'plan_unusable', input: 'book.positions', id: FIRST, fields: ['symbol'] }] });
    expect(RECORD_NAMES_ANOTHER_STOCK).toBe('record_names_another_stock');
    expect(window.answers[0].money).toEqual(beside(FIRST));
    // refused before any limit was worked out: the second has no share of the opening half hour at all, not 40 and not 20
    expect([window.answers[0].size, window.answers[0].limits]).toEqual([null, null]);
    expect(filledPositionOf(window.answers[0])).toBeNull();
    expect(window.combined.checked.map((f) => [f.symbol, f.shares])).toEqual([['OTHR', 30]]);
    expect(window.combined.kept).toBe(true);
    expect(rowOf(window.combined, 'opening_volume', 'FIXT')).toBeUndefined();
    // IT IS EACH PLAN'S OWN CHECK, made before any plan is grouped with its stock: asked alone on that book, each answers the same
    expect(window.answers.map((x) => x.money)).toEqual([alone[1].money, alone[0].money, alone[2].money]);

    // THE PLAN NOT HANDED IN: the changed record stays in the book and its plan is left out of the window. The second
    // is refused all the same (the entry session's protection cannot see a plan that is not handed in; this one can)
    const leftOut = windowOf({ made: [moved(), ...others()], handIn: others(), price: 100.4, opening: 5000 }).window;
    expect(answersOf(leftOut)).toEqual([['FIXT', 'dv1', null, ['book_position_unusable']], ['OTHR', 'tf1', 30, []]]);
    expect(leftOut.answers[0].money).toEqual(beside(FIRST));

    // THE STOCK THE RECORD NOW NAMES is refused too: which of the two the record belongs to cannot be told. Changed to
    // the other plan's stock, every plan of both stocks is refused, and a plan in a third stock fills
    const third = () => byHand(inStock('THRD'), 10);
    const into = windowOf({ made: [moved('OTHR'), ...others(), third()], price: 100.4, opening: 5000 }).window;
    expect(answersOf(into)).toEqual([['FIXT', 'dv1', null, ['book_position_unusable']], ['FIXT', 'tf1', null, ['plan_unusable']], ['OTHR', 'tf1', null, ['book_position_unusable']], ['THRD', 'tf1', 10, []]]);
    expect([into.answers[0].money, into.answers[2].money]).toEqual([beside(FIRST), beside(FIRST)]);
    expect(into.combined.checked.map((f) => f.symbol)).toEqual(['THRD']);

    // AN ID THAT IS NO SETUP'S (not the scan's form) names no stock. The record cannot be held to its id, and which
    // stock's plans it stood among cannot be told at all: it is a position that cannot be read, and no plan of the book
    // is filled beside it, in whatever stock, whether or not its symbol was changed as well. (As v0.5 was first built
    // only the plans of the stock the record was filed under were refused: with the symbol changed too, the stock it
    // had left got the whole opening allowance again, 40 shares and not 20. The fresh review of Part 3.)
    const unread = (...ids) => ({ answer: 'follow_only', reasons: [{ code: 'book_position_unusable', input: 'book.positions', ids, unnamed: 0 }] });
    for (const id of ['A_PLAN', `${SIGNAL}_FIXT`, `${SIGNAL}_FIXT_`, `${SIGNAL}_fixt_tf1`, `${SIGNAL}_FIXT_tf1_x`, `x${SIGNAL}_FIXT_tf1`, '2026-06-31_FIXT_tf1']) {
      for (const symbol of ['FIXT', 'ELSE']) {
        const renamed = { ...sixty(), record: { ...sixty().record, id, symbol } };
        // its plan not handed in: by that id no setup handed in has a plan in the book
        const w = windowOf({ made: [renamed, ...others()], handIn: others(), price: 100.4, opening: 5000 }).window;
        expect(answersOf(w), `${id} ${symbol}`).toEqual([['FIXT', 'dv1', null, ['book_position_unusable']], ['OTHR', 'tf1', null, ['book_position_unusable']]]);
        expect(w.answers.map((x) => x.money), `${id} ${symbol}`).toEqual([unread(id), unread(id)]);
        expect(w.combined, `${id} ${symbol}`).toBeNull();
        // and its setup handed in: no plan of the three is filled
        const handed = windowOf({ made: [renamed, ...others()], price: 100.4, opening: 5000 }).window;
        expect(handed.answers.map((x) => x.size), `${id} ${symbol}`).toEqual([null, null, null]);
      }
    }
    // a symbol with a share class is a stock an id names: the two plans of BRK-B are shared out as any stock's are
    expect(answersOf(windowOf({ made: [byHand(inStock('BRK-B'), 60), byHand(averageIn('BRK-B'), 40)], price: 100.4, opening: 5000 }).window)).toEqual([['BRK-B', 'dv1', 20, []], ['BRK-B', 'tf1', 30, []]]);
    // and an id that names another stock than the record is filed under, with the symbol left as it was: both stocks
    const named = { ...sixty(), record: { ...sixty().record, id: `${SIGNAL}_OTHR_dv1` } };
    expect(answersOf(windowOf({ made: [named, ...others(), third()], handIn: [...others(), third()], price: 100.4, opening: 5000 }).window))
      .toEqual([['FIXT', 'dv1', null, ['book_position_unusable']], ['OTHR', 'tf1', null, ['book_position_unusable']], ['THRD', 'tf1', 10, []]]);

    // TWO SUCH RECORDS are both named, in order; one beside a position that cannot be read at all is named with it, and
    // no one cause is given for the two
    const second = { ...forty(), record: { ...forty().record, symbol: 'ELSE' } };
    const ct = () => byHand(breakdownIn('FIXT'), 25);
    const two = windowOf({ made: [moved(), second, ct()], handIn: [ct()], price: 100.4, opening: 5000 }).window;
    expect(two.answers[0].money).toEqual(beside(`${SIGNAL}_FIXT_dv1`, FIRST));
    const mixed = windowOf({ made: [moved(), ct()], others: [position('HELD', { shares: -1 })], handIn: [ct()], price: 100.4, opening: 5000 }).window;
    expect(mixed.answers[0].money.reasons).toEqual([{ code: 'book_position_unusable', input: 'book.positions', ids: [FIRST, 'HELD'].sort(), unnamed: 0 }]);
    // the same record written twice in the book is named once (it was named twice), and beside a name used twice no
    // one cause is given
    const twice = windowOf({ made: [moved(), ct()], others: [moved().record], handIn: [ct()], price: 100.4, opening: 5000 }).window;
    expect(twice.answers[0].money).toEqual(unread(FIRST));

    // AT THE CHOICE TOO: a setup of the stock is not sized beside that record, where it would have been held to what
    // the 60 shares leave of the stock's limits; a setup in a third stock is sized as ever
    const bookAt = (record) => ({ equityCents: 10_000_000, freeCashCents: 6_000_000, marksSession: SIGNAL, positions: [record] });
    const choose = (input, record) => sizeTradeOf({ ...input, book: bookAt(record) });
    expect(choose(breakdownIn('FIXT'), sixty().record)).toMatchObject({ money: { answer: 'sized' } });
    expect(choose(breakdownIn('FIXT'), moved().record).money).toEqual(beside(FIRST));
    expect(choose(breakdownIn('ELSE'), moved().record).money).toEqual(beside(FIRST));
    expect(choose(breakdownIn('THRD'), moved().record)).toMatchObject({ money: { answer: 'sized' }, size: { shares: 74.726616 } });
    // and the book is not used at all beside such a record: the answer shows no book and no budget, as beside any
    // position that cannot be read (with the record as the rule made it, both are there)
    const shown = (record) => { const a = choose(breakdownIn('FIXT'), record); return [a.inputs.book === null, typeof a.option.budgetUsd]; };
    expect(shown(sixty().record)).toEqual([false, 'number']);
    expect(shown(moved().record)[0]).toBe(true);
    expect(shown(moved().record)[1]).not.toBe('number');
    // and beside a chosen record whose id is no setup's, no setup of any stock is sized
    expect(choose(breakdownIn('THRD'), { ...sixty().record, id: 'A_PLAN' }).money).toEqual(unread('A_PLAN'));
    expect(choose(breakdownIn('THRD'), { ...sixty().record, id: `${SIGNAL}_fixt_tf1`, symbol: 'ELSE' }).money).toEqual(unread(`${SIGNAL}_fixt_tf1`));

    // AN OPEN POSITION IS NOT A RESERVATION: it has traded already and takes none of the window's volume, and its id is
    // not held to the scan's form (the book's own positions are named as the book names them)
    const held = position('HELD', { symbol: 'FIXT', shares: 10 });
    expect(answersOf(windowOf({ made: [sixty(), forty()], others: [held], price: 100.4, opening: 5000 }).window)).toEqual([['FIXT', 'dv1', 20, []], ['FIXT', 'tf1', 30, []]]);
  });

  // ASTRA'S REVIEW OF PART 3 (25 Dec 2026), QUESTION 25: "Use the already imported getSessionForDate and require both
  // conditions. day?.isTradingDay === true && day.previousEtDate === signalFromId. Apply this when choosing a setup,
  // validating its own fill and checking every chosen reservation before grouping, including omitted plans. A
  // contradiction blocks the affected stock. Calendar uncertainty takes no money."
  const answersIn = (window) => window.answers.map((x) => [x.setup.symbol, x.setup.family, x.size?.shares ?? null, codesOf(x)]);
  /** No plan of the stock is sized beside these records: each is on another entry session than its id gives. */
  const offItsSession = (...ids) => ({ answer: 'follow_only', reasons: [{ code: 'book_position_unusable', input: 'book.positions', ids, unnamed: 0, because: RECORD_OFF_ITS_ENTRY_SESSION }] });
  /**
   * ANOTHER NIGHT'S TWO PLANS OF ONE STOCK, of 60 and 40 shares (the pullback's and the second family's), and the
   * window of the session after that night: an opening half hour of 5,000 shares, so 50 to share out. The setups are
   * the scan's own for that night (its id, its entry session); the records are what the choice makes of them.
   */
  const nightOf = (signal, entry) => {
    const inputOf = (family) => {
      const made = sizingInput({ signal });
      if (family === 'dv1') made.setup = setupOf(averageLevels({ close: 100.4, average: 99.8, atr: 3.0564, high: 108.4 }), { symbol: 'FIXT', family: 'dv1', signal });
      return made;
    };
    const planOf = (family, shares) => {
      const input = inputOf(family);
      const record = { ...plannedPositionOf(sizeTradeOf({ ...input, book: { ...emptyBook(), marksSession: signal } })), shares };
      return { input, record: { ...record, reservedCents: Number(usesOf([record]).claimCents) } };
    };
    const sixtyOn = () => planOf('tf1', 60);
    const fortyOn = () => planOf('dv1', 40);
    const movedTo = (entrySession) => { const first = sixtyOn(); return { ...first, record: { ...first.record, entrySession } }; };
    const windowOn = ({ made, handIn = made, session = entry }) => {
      const book = { equityCents: 10_000_000, freeCashCents: 6_000_000, marksSession: session, positions: made.map((m) => m.record) };
      return fillWindowOf({ book, plans: handIn.map((m) => atWindow(m.input, { price: 100.4, openingShares: 5000, session })) });
    };
    return { sixtyOn, fortyOn, movedTo, windowOn, first: sixtyOn().record.id };
  };
  /** The first reservation moved to each of these dates: the stock's other plan is not filled, the plan left out or handed in. */
  const refusedOnEach = (night, dates) => {
    for (const date of dates) {
      // ITS PLAN LEFT OUT of the window: the record stays in the book, and the other plan's own check holds it to its id
      const leftOut = night.windowOn({ made: [night.movedTo(date), night.fortyOn()], handIn: [night.fortyOn()] });
      expect(answersIn(leftOut), date).toEqual([['FIXT', 'dv1', null, ['book_position_unusable']]]);
      expect(leftOut.answers[0].money, date).toEqual(offItsSession(night.first));
      expect([leftOut.answers[0].limits, leftOut.combined], date).toEqual([null, null]);
      // ITS PLAN HANDED IN: its own fill is refused naming the field, and the other plan is refused the same way
      const handedIn = night.windowOn({ made: [night.movedTo(date), night.fortyOn()] });
      expect(answersIn(handedIn), date).toEqual([['FIXT', 'dv1', null, ['book_position_unusable']], ['FIXT', 'tf1', null, ['plan_unusable']]]);
      expect(handedIn.answers[0].money, date).toEqual(offItsSession(night.first));
      expect(handedIn.answers[1].money.reasons, date).toEqual([{ code: 'plan_unusable', input: 'book.positions', id: night.first, fields: ['entrySession'] }]);
    }
  };

  it('question 25, a weekend: a reservation moved from Monday the 15th to Saturday the 13th still gave the other plan 40 shares under a check of the session before alone; no plan of the stock is filled beside it', () => {
    const FRIDAY = '2026-06-12';
    const MONDAY = '2026-06-15';
    const night = nightOf(FRIDAY, MONDAY);
    expect(night.sixtyOn().input.setup).toMatchObject({ id: `${FRIDAY}_FIXT_tf1`, signalSession: FRIDAY, entrySession: MONDAY });
    expect(night.sixtyOn().record).toMatchObject({ id: `${FRIDAY}_FIXT_tf1`, symbol: 'FIXT', state: 'chosen', shares: 60, entrySession: MONDAY });
    // THE CONTROL: Monday's window, nothing changed. 30 and 20
    expect(answersIn(night.windowOn({ made: [night.sixtyOn(), night.fortyOn()] }))).toEqual([['FIXT', 'dv1', 20, []], ['FIXT', 'tf1', 30, []]]);
    // A VALID RESERVATION WHOSE PLAN IS LEFT OUT KEEPS ITS PART: the other gets 20 (Astra, question 24)
    expect(answersIn(night.windowOn({ made: [night.sixtyOn(), night.fortyOn()], handIn: [night.fortyOn()] }))).toEqual([['FIXT', 'dv1', 20, []]]);
    // HER CASE: Saturday the 13th and Monday the 15th both have Friday the 12th as the session before them. A Saturday
    // is no trading day: the first of her two conditions. And a Sunday; Tuesday the 16th (a trading day, the session
    // before it Monday); the night itself; a day before the night; a date in a year the calendar does not hold
    refusedOnEach(night, ['2026-06-13', '2026-06-14', '2026-06-16', FRIDAY, '2026-06-11', '2028-01-03']);
    // a book whose marks are Saturday's, and a fill handed in for Saturday: still no fill beside the moved record
    const saturday = night.windowOn({ made: [night.movedTo('2026-06-13'), night.fortyOn()], handIn: [night.fortyOn()], session: '2026-06-13' });
    expect(saturday.answers[0].size).toBeNull();
    expect(saturday.answers[0].money.reasons.find((r) => r.code === 'book_position_unusable')).toEqual(offItsSession(night.first).reasons[0]);
  });

  it('question 25, a market holiday and an early close: the day after Thanksgiving closes early, is a trading day, and fills as the right one; the holiday, and the early close as the wrong one, do not', () => {
    const TUESDAY = '2026-11-24';
    const WEDNESDAY = '2026-11-25';
    const THANKSGIVING = '2026-11-26';
    const EARLY_CLOSE = '2026-11-27';
    // Wednesday night's plans enter on Friday the 27th: Thursday is the holiday. The scan's own schedule says so
    const night = nightOf(WEDNESDAY, EARLY_CLOSE);
    expect(night.sixtyOn().input.setup).toMatchObject({ id: `${WEDNESDAY}_FIXT_tf1`, signalSession: WEDNESDAY, entrySession: EARLY_CLOSE });
    expect(night.sixtyOn().record.entrySession).toBe(EARLY_CLOSE);
    // AN EARLY-CLOSE DAY IS A TRADING DAY, AND HERE THE RIGHT ONE: 30 and 20, and 20 with the first plan left out
    expect(answersIn(night.windowOn({ made: [night.sixtyOn(), night.fortyOn()] }))).toEqual([['FIXT', 'dv1', 20, []], ['FIXT', 'tf1', 30, []]]);
    expect(answersIn(night.windowOn({ made: [night.sixtyOn(), night.fortyOn()], handIn: [night.fortyOn()] }))).toEqual([['FIXT', 'dv1', 20, []]]);
    // moved to the holiday, to the weekend after, to Monday the 30th (a trading day, the session before it the 27th)
    refusedOnEach(night, [THANKSGIVING, '2026-11-28', '2026-11-29', '2026-11-30']);
    // THE EARLY CLOSE AS THE WRONG DAY: Tuesday night's plans enter on Wednesday the 25th. Moved to Friday the 27th, a
    // trading day whose session before is Wednesday and not Tuesday: the second of her two conditions
    const before = nightOf(TUESDAY, WEDNESDAY);
    expect(answersIn(before.windowOn({ made: [before.sixtyOn(), before.fortyOn()] }))).toEqual([['FIXT', 'dv1', 20, []], ['FIXT', 'tf1', 30, []]]);
    refusedOnEach(before, [EARLY_CLOSE, THANKSGIVING]);
    // Christmas Eve closes early too: the plans of the night of the 23rd fill on it, and the next night's on Monday the 28th
    for (const [signal, entry] of [['2026-12-23', '2026-12-24'], ['2026-12-24', '2026-12-28']]) {
      const eve = nightOf(signal, entry);
      expect(answersIn(eve.windowOn({ made: [eve.sixtyOn(), eve.fortyOn()] })), signal).toEqual([['FIXT', 'dv1', 20, []], ['FIXT', 'tf1', 30, []]]);
    }
    refusedOnEach(nightOf('2026-12-24', '2026-12-28'), ['2026-12-25', '2026-12-26', '2026-12-27', '2026-12-29']);
  });

  it('question 25 at the choice, her second figure: with the first reservation on another entry session the second plan was sized at $7,508.12 against the same $8,000 daily allowance, where $489.95 was left', () => {
    const first = () => trading(inStock('FIXT'), 8_000_000);
    const second = () => trading(averageIn('FIXT'), 8_000_000);
    const { choices } = chosenOn(emptyBook(), [first(), second()]);
    const reservation = plannedPositionOf(choices[0]);
    expect(reservation).toMatchObject({ id: `${SIGNAL}_FIXT_tf1`, shares: 74.726616, entrySession: ENTRY, reservedCents: 751_006 });
    const beside = (record) => ({ ...emptyBook(), freeCashCents: 10_000_000 - record.reservedCents, positions: [record] });
    // THE CONTROL: the first plan's 7,510.05 is taken off the stock's 8,000, and the second is held to the 489.95 left
    const control = sizeTradeOf({ ...second(), book: beside(reservation) });
    expect([control.size.usd, control.binding, dailyOf(control)]).toEqual([489.95, 'daily_volume', { limitUsd: 8000, usedUsd: 7510.05, roomUsd: 489.95 }]);
    // alone on an empty book the second plan is a 7,508.12 order: what v0.5 gave it beside the changed record
    expect(sizeTradeOf(second()).size.usd).toBe(7508.12);
    // THE FIRST RESERVATION'S ENTRY SESSION ALONE IS CHANGED: no size for a setup of that stock, and the record is named
    for (const entrySession of ['2026-06-12', '2026-06-13', '2026-06-14', '2026-06-15', SIGNAL, '2026-06-19', '2028-01-03']) {
      const a = sizeTradeOf({ ...second(), book: beside({ ...reservation, entrySession }) });
      expect(a.money, entrySession).toEqual(offItsSession(reservation.id));
      expect([a.size, a.limits], entrySession).toEqual([null, null]);
      // and the book is not used at all beside such a record: the answer shows no book and no budget, as beside any
      // position that cannot be read (the control shows both)
      expect([a.inputs.book, typeof a.option.budgetUsd === 'number'], entrySession).toEqual([null, false]);
    }
    expect([control.inputs.book === null, typeof control.option.budgetUsd]).toEqual([false, 'number']);
    // A RECORD THAT JOINED THE WINDOW (the fresh review of Part 4): its entry session is this setup's own, and its id
    // names another night than the one before that session. It is refused as the records that left the window are: at
    // the choice, at another plan's fill, and with its own plan left out of the window
    for (const night of ['2026-06-09', '2026-06-03', '2026-06-11']) {
      const joined = { ...reservation, id: `${night}_FIXT_tf1` };
      const a = sizeTradeOf({ ...second(), book: beside(joined) });
      expect([a.money, a.size], night).toEqual([offItsSession(joined.id), null]);
      const first = sixty();
      const w = windowOf({ made: [{ ...first, record: { ...first.record, id: joined.id } }, forty()], handIn: [forty()], price: 100.4, opening: 5000 });
      expect(w.window.answers.map((x) => [x.size, x.money]), night).toEqual([[null, offItsSession(joined.id)]]);
      expect(w.alone.map((x) => [x.size, x.money]), night).toEqual([[null, offItsSession(joined.id)]]);
    }
    // A SETUP OF ANOTHER STOCK is sized beside the changed record as ever: the contradiction blocks the stock it is of
    const elsewhere = () => trading(inStock('OTHR'), 8_000_000);
    const unchanged = sizeTradeOf({ ...elsewhere(), book: beside(reservation) });
    expect(unchanged.money.answer).toBe('sized');
    expect(sizeTradeOf({ ...elsewhere(), book: beside({ ...reservation, entrySession: '2026-06-13' }) })).toEqual(unchanged);
    // BOTH WAYS A RECORD CAN CONTRADICT ITS ID, in one book: one plan filed under another stock, one on another entry
    // session. Each is named under its own why. With a position that cannot be read at all beside them, neither is said
    const renamed = { ...plannedPositionOf(sizeTradeOf(trading(breakdownIn('FIXT'), 8_000_000))), symbol: 'ELSE' };
    const moved = { ...reservation, entrySession: '2026-06-13' };
    const bothIn = (more = []) => sizeTradeOf({ ...second(), book: { ...emptyBook(), freeCashCents: 5_000_000, positions: [moved, renamed, ...more] } });
    expect(bothIn().money).toEqual({
      answer: 'follow_only',
      reasons: [{
        code: 'book_position_unusable', input: 'book.positions', ids: [renamed.id, reservation.id].sort(), unnamed: 0,
        causes: { [RECORD_NAMES_ANOTHER_STOCK]: [renamed.id], [RECORD_OFF_ITS_ENTRY_SESSION]: [reservation.id] },
      }],
    });
    expect(bothIn([position('BROKEN', { stop: null })]).money.reasons).toEqual([{ code: 'book_position_unusable', input: 'book.positions', ids: ['BROKEN', renamed.id, reservation.id].sort(), unnamed: 0 }]);
    // one record that contradicts its id both ways is named under both
    const twice = { ...reservation, symbol: 'ELSE', entrySession: '2026-06-13' };
    expect(sizeTradeOf({ ...second(), book: beside(twice) }).money.reasons).toEqual([{
      code: 'book_position_unusable', input: 'book.positions', ids: [reservation.id], unnamed: 0,
      causes: { [RECORD_NAMES_ANOTHER_STOCK]: [reservation.id], [RECORD_OFF_ITS_ENTRY_SESSION]: [reservation.id] },
    }]);
  });

  // ASTRA'S REVIEW OF PART 3, QUESTION 24: "Keep plan_not_chosen for the submitted plan. Refuse the other plans of every
  // stock identified by its setup symbol or ID, with the offending ID named. Unrelated stocks proceed." And: "A valid
  // reservation whose plan is omitted must still retain its share. The other plan gets 20. A missing reservation whose
  // plan is submitted gives the other plan no fill."
  it('question 24: a plan handed in that the book holds no record of says so, and the other plans of its stock are not filled, each naming it (v0.5 gave the other plan all 40 shares)', () => {
    const FIRST = `${SIGNAL}_FIXT_tf1`;
    const noRecord = (...ids) => ({ answer: 'follow_only', reasons: [{ code: 'book_position_unusable', input: 'book.positions', ids, unnamed: 0, because: PLAN_HAS_NO_RECORD }] });
    expect(PLAN_HAS_NO_RECORD).toBe('plan_handed_in_has_no_record');
    const others = () => [forty(), byHand(inStock('OTHR'), 30)];
    // A VALID RESERVATION WHOSE PLAN IS LEFT OUT KEEPS ITS PART: the other plan gets 20, and the other stock its 30
    expect(answersIn(windowOf({ made: [sixty(), ...others()], handIn: others(), price: 100.4, opening: 5000 }).window)).toEqual([['FIXT', 'dv1', 20, []], ['OTHR', 'tf1', 30, []]]);
    // A MISSING RESERVATION WHOSE PLAN IS HANDED IN: the book never held the first plan's record
    const { alone, window } = windowOf({ made: others(), handIn: [sixty(), ...others()], price: 100.4, opening: 5000 });
    // asked alone, the second plan's own check cannot know of a plan the book does not hold: it is given all 40
    expect(alone.map((x) => [x.setup.symbol, x.setup.family, x.size?.shares ?? null])).toEqual([['FIXT', 'tf1', null], ['FIXT', 'dv1', 40], ['OTHR', 'tf1', 30]]);
    // IN THE WINDOW: the plan with no record keeps its own answer; the stock's other plan is not filled and names it;
    // the other stock fills, and alone is checked and committed
    expect(answersIn(window)).toEqual([['FIXT', 'dv1', null, ['book_position_unusable']], ['FIXT', 'tf1', null, ['plan_not_chosen']], ['OTHR', 'tf1', 30, []]]);
    expect(window.answers[1].money).toEqual({ answer: 'follow_only', reasons: [{ code: 'plan_not_chosen', input: 'book.positions', id: FIRST }] });
    expect(window.answers[1]).toEqual(alone[0]);
    expect(window.answers[0].money).toEqual(noRecord(FIRST));
    // the rest of its answer is kept, for the record; it opens no position
    expect({ ...window.answers[0], size: alone[1].size, money: alone[1].money }).toEqual(alone[1]);
    expect(filledPositionOf(window.answers[0])).toBeNull();
    expect(window.combined.checked.map((f) => [f.symbol, f.shares])).toEqual([['OTHR', 30]]);
    expect(window.combined.kept).toBe(true);
    expect(rowOf(window.combined, 'opening_volume', 'FIXT')).toBeUndefined();
    // in every order the plans are handed in
    for (const order of everyOrderOf([sixty(), ...others()])) expect(windowOf({ made: others(), handIn: order, price: 100.4, opening: 5000 }).window).toEqual(window);

    // EVERY OTHER PLAN OF THE STOCK, wherever it stands among the answers: three plans of the stock, the third family's
    // with no record (its answer comes first), then the pullback's with no record (its answer comes last)
    const third = () => byHand(breakdownIn('FIXT'), 25);
    expect(answersIn(windowOf({ made: [sixty(), forty()], handIn: [sixty(), forty(), third()], price: 100.4, opening: 5000 }).window)).toEqual([['FIXT', 'ct1', null, ['plan_not_chosen']], ['FIXT', 'dv1', null, ['book_position_unusable']], ['FIXT', 'tf1', null, ['book_position_unusable']]]);
    const last = windowOf({ made: [forty(), third()], handIn: [sixty(), forty(), third()], price: 100.4, opening: 5000 }).window;
    expect(answersIn(last)).toEqual([['FIXT', 'ct1', null, ['book_position_unusable']], ['FIXT', 'dv1', null, ['book_position_unusable']], ['FIXT', 'tf1', null, ['plan_not_chosen']]]);
    expect(last.answers.slice(0, 2).map((x) => x.money)).toEqual([noRecord(FIRST), noRecord(FIRST)]);
    expect(last.combined).toBeNull();
    // two plans with no record beside one with: it names both, in the order of their ids. EACH OF THE TWO IS AN OTHER
    // PLAN OF THE STOCK TO THE OTHER: it keeps its own `plan_not_chosen`, and names the other beside it
    const two = windowOf({ made: [forty()], handIn: [sixty(), forty(), third()], price: 100.4, opening: 5000 }).window;
    expect(answersIn(two)).toEqual([['FIXT', 'ct1', null, ['book_position_unusable', 'plan_not_chosen']], ['FIXT', 'dv1', null, ['book_position_unusable']], ['FIXT', 'tf1', null, ['book_position_unusable', 'plan_not_chosen']]]);
    expect(two.answers[1].money).toEqual(noRecord(`${SIGNAL}_FIXT_ct1`, FIRST));
    expect(two.answers[0].money).toEqual({ answer: 'follow_only', reasons: [...noRecord(FIRST).reasons, { code: 'plan_not_chosen', input: 'book.positions', id: `${SIGNAL}_FIXT_ct1` }] });
    expect(two.answers[2].money).toEqual({ answer: 'follow_only', reasons: [...noRecord(`${SIGNAL}_FIXT_ct1`).reasons, { code: 'plan_not_chosen', input: 'book.positions', id: FIRST }] });
    expect(two.combined).toBeNull();

    // AN OTHER PLAN THAT HAD NO SIZE FOR A REASON OF ITS OWN NAMES IT TOO (the fresh review of Part 4): "with the
    // offending ID named". The second family's plan is broken, the third family's is sound, the pullback's has no record
    const broken = windowOf({ made: [forty(), third()], handIn: [sixty(), forty(), third()], price: 100.4, opening: 5000, amend: (plan, i) => (i === 1 ? { ...plan, health: { state: 'broken' } } : plan) }).window;
    expect(answersIn(broken)).toEqual([['FIXT', 'ct1', null, ['book_position_unusable']], ['FIXT', 'dv1', null, ['plan_broken', 'book_position_unusable']], ['FIXT', 'tf1', null, ['plan_not_chosen']]]);
    expect(broken.answers[1].money).toEqual({ answer: 'follow_only', reasons: [{ code: 'plan_broken', input: 'health.state' }, ...noRecord(FIRST).reasons] });
    // left out of the window, the plan with no record is nothing the window can see: the broken plan says its own reason alone
    const brokenAlone = windowOf({ made: [forty(), third()], price: 100.4, opening: 5000, amend: (plan, i) => (i === 0 ? { ...plan, health: { state: 'broken' } } : plan) }).window;
    expect(brokenAlone.answers.map((x) => codesOf(x))).toEqual([[], ['plan_broken']]);
    // a plan of ANOTHER stock that had no size of its own says its own reason alone: unrelated stocks proceed
    const apartBroken = windowOf({ made: [forty(), byHand(inStock('OTHR'), 30)], handIn: [sixty(), forty(), byHand(inStock('OTHR'), 30)], price: 100.4, opening: 5000, amend: (plan, i) => (i === 2 ? { ...plan, health: { state: 'broken' } } : plan) }).window;
    expect(answersIn(apartBroken)).toEqual([['FIXT', 'dv1', null, ['book_position_unusable']], ['FIXT', 'tf1', null, ['plan_not_chosen']], ['OTHR', 'tf1', null, ['plan_broken']]]);
    // WHERE ITS OWN CHECK HAS ALREADY NAMED A RECORD OF THE BOOK (the third family's, on another entry session than its
    // id gives; its plan is left out), the plan with no record is added, each under its own why
    const offSession = { ...third(), record: { ...third().record, entrySession: '2026-06-13' } };
    const both24 = windowOf({ made: [forty(), offSession], handIn: [sixty(), forty()], price: 100.4, opening: 5000 }).window;
    expect(both24.answers.map((x) => [x.setup.family, x.size])).toEqual([['dv1', null], ['tf1', null]]);
    expect(both24.answers[0].money).toEqual({
      answer: 'follow_only',
      reasons: [{
        code: 'book_position_unusable', input: 'book.positions', ids: [`${SIGNAL}_FIXT_ct1`, FIRST], unnamed: 0,
        causes: { [RECORD_OFF_ITS_ENTRY_SESSION]: [`${SIGNAL}_FIXT_ct1`], [PLAN_HAS_NO_RECORD]: [FIRST] },
      }],
    });
    // and beside a position that cannot be read at all, the plan is named and no why is said, as ever
    const unread24 = windowOf({ made: [forty()], handIn: [sixty(), forty()], price: 100.4, opening: 5000, others: [position('BROKEN', { stop: null })] }).window;
    expect(unread24.answers[0].money.reasons).toEqual([{ code: 'book_position_unusable', input: 'book.positions', ids: ['BROKEN', FIRST].sort(), unnamed: 0 }]);
    // nor beside a position with no name, which is still counted
    const unnamed24 = windowOf({ made: [forty()], handIn: [sixty(), forty()], price: 100.4, opening: 5000, others: [{ ...position('X'), id: undefined }] }).window;
    expect(unnamed24.answers[0].money.reasons).toEqual([{ code: 'book_position_unusable', input: 'book.positions', ids: [FIRST], unnamed: 1 }]);
    // AN OPTION THAT IS NOT OFFERED is locked, and that is no refusal of this rule's: its answer is left as it is
    const high = { ...forty(), record: { ...forty().record, option: 'high' } };
    const locked = windowOf({ made: [high], handIn: [sixty(), high], price: 100.4, opening: 5000 });
    expect(locked.window.answers[0].money).toEqual({ answer: 'locked', reasons: [{ code: 'option_locked', option: 'high', because: 'not_offered_in_this_release' }] });
    expect(locked.window.answers[0]).toEqual(locked.alone[1]);
    // A BOOK WHOSE POSITIONS CANNOT BE LISTED is unknown to every plan: each says that, and names no other
    const unlisted = fillWindowOf({ book: { equityCents: 10_000_000, freeCashCents: 6_000_000, marksSession: ENTRY, positions: null }, plans: [sixty(), forty()].map((m) => atWindow(m.input, { price: 100.4, openingShares: 5000 })) });
    expect(unlisted.answers.map((x) => codesOf(x).filter((code) => code.startsWith('book') || code.startsWith('plan')))).toEqual([['book_unknown'], ['book_unknown']]);
    // nor positions that are no list; and a position that is no object is counted, with no why said, and nothing throws
    const noList = fillWindowOf({ book: { equityCents: 10_000_000, freeCashCents: 6_000_000, marksSession: ENTRY, positions: {} }, plans: [sixty(), forty()].map((m) => atWindow(m.input, { price: 100.4, openingShares: 5000 })) });
    expect(noList.answers.map((x) => codesOf(x).filter((code) => code.startsWith('book') || code.startsWith('plan')))).toEqual([['book_unknown'], ['book_unknown']]);
    const withNull = windowOf({ made: [forty()], handIn: [sixty(), forty()], price: 100.4, opening: 5000, others: [null] }).window;
    expect(withNull.answers.map((x) => x.money.reasons.filter((r) => r.code === 'book_position_unusable'))).toEqual([
      [{ code: 'book_position_unusable', input: 'book.positions', ids: [FIRST], unnamed: 1 }],
      [{ code: 'book_position_unusable', input: 'book.positions', ids: [], unnamed: 1 }],
    ]);

    // THE ANSWERS DO NOT DEPEND ON THE ORDER THE PLANS ARE HANDED IN (the second look at Part 4's fixes: the plans with
    // no record were named in the order they were handed in). Four plans of one stock: the first true; the second's
    // setup handed in with another signal and entry session than its id's, which the older protection names; the third
    // family's plan and a copy of it under a name that is no setup's, neither with a record in the book
    const copy = { ...third(), input: { ...third().input, setup: { ...third().input.setup, id: 'A_PLAN' } } };
    const SECOND = `${SIGNAL}_FIXT_dv1`;
    const THIRD = `${SIGNAL}_FIXT_ct1`;
    const stale = (plan) => (plan.setup.id === SECOND ? { ...plan, setup: { ...plan.setup, signalSession: '2026-06-09', entrySession: SIGNAL } } : plan);
    const four = [sixty(), forty(), third(), copy];
    const handedIn = (order) => windowOf({ made: [sixty(), forty()], handIn: order.map((i) => four[i]), price: 100.4, opening: 5000, amend: stale }).window;
    const orders = (rest) => (rest.length < 2 ? [rest] : rest.flatMap((i) => orders(rest.filter((j) => j !== i)).map((tail) => [i, ...tail])));
    const asGiven = handedIn([0, 1, 2, 3]);
    expect(asGiven.answers.find((x) => x.setup.id === FIRST).money).toEqual({
      answer: 'follow_only',
      reasons: [{ code: 'book_position_unusable', input: 'book.positions', ids: [THIRD, SECOND, 'A_PLAN'], unnamed: 0, causes: { [GROUP_NOT_AS_RECORDED]: [SECOND], [PLAN_HAS_NO_RECORD]: [THIRD, 'A_PLAN'] } }],
    });
    expect(orders([0, 1, 2, 3])).toHaveLength(24);
    for (const order of orders([0, 1, 2, 3])) expect(handedIn(order), order.join('')).toEqual(asGiven);
    // beside a plan whose own check has named a record already, two plans with no record: in the order of their ids,
    // handed in either way round
    const twoMore = (handIn) => windowOf({ made: [forty(), offSession], handIn, price: 100.4, opening: 5000 }).window.answers.find((x) => x.setup.id === SECOND).money;
    for (const handIn of [[sixty(), copy, forty()], [copy, sixty(), forty()], [forty(), copy, sixty()]]) {
      expect(twoMore(handIn)).toEqual({
        answer: 'follow_only',
        reasons: [{ code: 'book_position_unusable', input: 'book.positions', ids: [THIRD, FIRST, 'A_PLAN'], unnamed: 0, causes: { [RECORD_OFF_ITS_ENTRY_SESSION]: [THIRD], [PLAN_HAS_NO_RECORD]: [FIRST, 'A_PLAN'] } }],
      });
    }
    // and beside a plan whose own check has found BOTH contradictions of a record (one of another stock than its id
    // names, one on another entry session than its id gives): the plan with no record is a third why, and none is lost
    const elseStock = { ...sixty(), record: { ...sixty().record, symbol: 'ELSE' } };
    const three24 = windowOf({ made: [forty(), offSession, elseStock], handIn: [copy, forty()], price: 100.4, opening: 5000 }).window;
    expect(three24.answers.find((x) => x.setup.id === SECOND).money).toEqual({
      answer: 'follow_only',
      reasons: [{
        code: 'book_position_unusable', input: 'book.positions', ids: [THIRD, FIRST, 'A_PLAN'], unnamed: 0,
        causes: { [RECORD_NAMES_ANOTHER_STOCK]: [FIRST], [RECORD_OFF_ITS_ENTRY_SESSION]: [THIRD], [PLAN_HAS_NO_RECORD]: ['A_PLAN'] },
      }],
    });

    // A PLAN HANDED IN UNDER THE STOCK'S SYMBOL WITH THE ID OF ANOTHER STOCK'S RECORD (the second readers of Part 4): the
    // book holds no record of it IN THIS STOCK. Its own check refuses it against the record its id finds; the stock's
    // other plan was given all 40. It is not filled, and names the plan. The other stock's own plans go on: its
    // record is there, and keeps its part
    const elsewhere = byHand(inStock('OTHR'), 30);
    const borrowed = (id, more = [], others = []) => windowOf({ made: [forty(), ...more], handIn: [sixty(), forty(), ...more], price: 100.4, opening: 5000, others, amend: (plan, i) => (i === 0 ? { ...plan, setup: { ...plan.setup, id } } : plan) }).window;
    const asOthers = borrowed(elsewhere.record.id, [], [elsewhere.record]);
    expect(asOthers.answers.map((x) => [x.setup.id, x.setup.symbol, x.size?.shares ?? null])).toEqual([[`${SIGNAL}_FIXT_dv1`, 'FIXT', null], [elsewhere.record.id, 'FIXT', null]]);
    expect(asOthers.answers[0].money).toEqual(noRecord(elsewhere.record.id));
    expect(codesOf(asOthers.answers[1])).not.toContain('plan_not_chosen');
    // under the id of an open position of another stock, whether or not that id is a setup's
    for (const id of ['HELD', '2026-06-01_HELD_tf1']) {
      const w = borrowed(id, [], [position(id, { symbol: 'HELD', shares: 10, price: 50, stop: 48, plannedLossPerShare: 2, allowancePerShare: 1 })]);
      expect(w.answers.map((x) => [x.setup.id, x.size?.shares ?? null]).sort(), id).toEqual([[`${SIGNAL}_FIXT_dv1`, null], [id, null]].sort());
      expect(w.answers.find((x) => x.setup.id === `${SIGNAL}_FIXT_dv1`).money, id).toEqual(noRecord(id));
    }

    // UNRELATED STOCKS PROCEED: a plan of another stock with no record leaves this stock's two plans their 30 and 20
    const apart = windowOf({ made: [sixty(), forty()], handIn: [sixty(), forty(), byHand(inStock('OTHR'), 30)], price: 100.4, opening: 5000 }).window;
    expect(answersIn(apart)).toEqual([['FIXT', 'dv1', 20, []], ['FIXT', 'tf1', 30, []], ['OTHR', 'tf1', null, ['plan_not_chosen']]]);

    // THE STOCK IS IDENTIFIED BY THE SETUP'S SYMBOL OR BY ITS ID. The plan with no record handed in under another
    // symbol, or none: it is still the plan of the stock its id names, and that stock's other plan is not filled
    const under = (symbol, made = others(), more = []) => windowOf({ made, handIn: [sixty(), ...made, ...more], price: 100.4, opening: 5000, amend: (plan, i) => (i === 0 ? { ...plan, setup: { ...plan.setup, symbol } } : plan) }).window;
    for (const symbol of ['ELSE', 'fixt', 'FIXT ', '', undefined, null, 7]) {
      const w = under(symbol);
      expect(w.answers.map((x) => [x.setup.id.split('_').slice(1).join(' '), x.size?.shares ?? null]), String(symbol)).toEqual([['FIXT dv1', null], ['FIXT tf1', null], ['OTHR tf1', 30]]);
      expect(w.answers[0].money, String(symbol)).toEqual(noRecord(FIRST));
      expect(codesOf(w.answers[1]), String(symbol)).toContain('plan_not_chosen');
    }
    // under the symbol of another stock of the window: the plans of BOTH stocks are refused, and a third stock's fills
    const both = under('OTHR', [...others(), byHand(inStock('THRD'), 10)]);
    expect(both.answers.map((x) => [x.setup.id.split('_').slice(1).join(' '), x.size?.shares ?? null])).toEqual([['FIXT dv1', null], ['FIXT tf1', null], ['OTHR tf1', null], ['THRD tf1', 10]]);
    expect([both.answers[0].money, both.answers[2].money]).toEqual([noRecord(FIRST), noRecord(FIRST)]);
    expect(both.combined.checked.map((f) => [f.symbol, f.shares])).toEqual([['THRD', 10]]);

    // A RECORD THE BOOK HOLDS AS AN OPEN POSITION is not this question: the plan handed in says the book holds it
    // already, and the other plan is answered as the book stands (question 23, which stays with task 7.1)
    const opened = () => { const first = sixty(); return { ...first, record: { ...first.record, state: 'open' } }; };
    const held = windowOf({ made: [opened(), forty()], price: 100.4, opening: 5000 }).window;
    expect(answersIn(held)).toEqual([['FIXT', 'dv1', 40, []], ['FIXT', 'tf1', null, ['book_holds_this_setup']]]);

    // BOTH OF THE WINDOW'S OWN PROTECTIONS AT ONCE: a plan of another stock is sized beside (a) a plan handed in under
    // its stock's name whose record is on another entry session and (b) a plan of its stock with no record. Each is
    // named under its own why
    const stray = { ...sixty(), record: { ...sixty().record, entrySession: '2026-06-12' } };
    const missing = byHand(averageIn('OTHR'), 40);
    const sized = byHand(inStock('OTHR'), 30);
    const mixed = windowOf({ made: [stray, sized], handIn: [stray, sized, missing], price: 100.4, opening: 5000, amend: (plan, i) => (i === 0 ? { ...plan, setup: { ...plan.setup, symbol: 'OTHR' } } : plan) }).window;
    expect(mixed.answers.map((x) => [x.setup.id.split('_').slice(1).join(' '), x.size?.shares ?? null])).toEqual([['FIXT tf1', null], ['OTHR dv1', null], ['OTHR tf1', null]]);
    expect(mixed.answers[2].money).toEqual({
      answer: 'follow_only',
      reasons: [{
        code: 'book_position_unusable', input: 'book.positions', ids: [FIRST, `${SIGNAL}_OTHR_dv1`], unnamed: 0,
        causes: { [GROUP_NOT_AS_RECORDED]: [FIRST], [PLAN_HAS_NO_RECORD]: [`${SIGNAL}_OTHR_dv1`] },
      }],
    });
  });

  it('across the three families in one stock: the 1% is shared by the shares each plan was chosen with, rounded down, and what rounding leaves is used by nobody', () => {
    const three = [inStock('FIXT'), averageIn('FIXT'), breakdownIn('FIXT')];
    const { choices, book } = chosenOn(emptyBook(), three);
    // the pullback and the second family's setup take their budgets; the Contrarian's gets what is left of the stock's 20%
    expect(choices.map((c) => [c.setup.family, c.size.shares, c.binding])).toEqual([['tf1', 74.726616, 'budget'], ['dv1', 74.707356, 'budget'], ['ct1', 49.570211, 'single_position']]);
    const windowAt = (openingShares) => fillWindowOf({ book, plans: three.map((x) => atWindow(x, { openingShares })) });
    // 5,000 shares in the opening half hour: 50 to share among the 199.004183 chosen
    const window = windowAt(5000);
    expect(window.answers.map((x) => [x.setup.family, x.size.shares, x.binding])).toEqual([['ct1', 12.454565, 'opening_volume'], ['dv1', 18.770297, 'opening_volume'], ['tf1', 18.775137, 'opening_volume']]);
    // by the second arithmetic: 50 times its chosen shares over the three plans' chosen shares, whole micro-shares down
    const chosenMicro = new Map(choices.map((c) => [c.setup.id, BigInt(c.size.microShares)]));
    const all = [...chosenMicro.values()].reduce((sum, n) => sum + n, 0n);
    expect(all).toBe(199_004_183n);
    for (const answer of window.answers) expect(BigInt(limitOf(answer, 'opening_volume').microShares)).toBe((50_000_000n * chosenMicro.get(answer.setup.id)) / all);
    // 12.454565 + 18.770297 + 18.775137 = 49.999999: the millionth of a share that rounding down left is nobody's
    expect(rowOf(window.combined, 'opening_volume', 'FIXT')).toMatchObject({ kept: true, limitShares: 50, usedShares: 49.999999 });
    // a busy open: each fills the size it chose
    expect(sharesOf(windowAt(5_000_000))).toEqual([49.570211, 74.707356, 74.726616]);
  });

  it('a part of the opening half hour worth under the smallest order is no order: the plan takes no money, and names the limit', () => {
    // two shares traded: 0.02 of a share to split, 0.012 and 0.008. At 100.5004 the second is 80 cents
    const two = windowOf({ made: [sixty(), forty()], price: 100.4, opening: 2 }).window;
    expect(two.answers.map((x) => [x.setup.family, x.money.answer, x.size?.shares ?? null, limitOf(x, 'opening_volume').shares])).toEqual([['dv1', 'follow_only', null, 0.008], ['tf1', 'sized', 0.012, 0.012]]);
    expect(two.answers[0].money).toEqual(noRoom('opening_volume'));
    // one share traded: 0.006 and 0.004, neither an order; and the room neither took is no fill's
    const one = windowOf({ made: [sixty(), forty()], price: 100.4, opening: 1 }).window;
    for (const answer of one.answers) expect(answer.money).toEqual(noRoom('opening_volume'));
    expect(one.combined).toBeNull();
  });

  it('one trusted reading for the stock: where the readings handed in for it are not one reading, none is used, and each of its plans says so', () => {
    expect(READINGS_DIFFER).toBe('readings_differ');
    const unknown = { answer: 'follow_only', reasons: [{ code: 'opening_volume_unknown', input: 'fill.openingVolume', because: 'readings_differ' }] };
    const READINGS = {
      'two share counts': (plan) => ({ ...plan, fill: { ...plan.fill, openingVolume: { ...plan.fill.openingVolume, value: 6000 } } }),
      'one not known beside one given': (plan) => ({ ...plan, fill: { ...plan.fill, openingVolume: { ok: false, reason: 'halted' } } }),
      'two sessions': (plan) => ({ ...plan, fill: { ...plan.fill, openingVolume: { ...plan.fill.openingVolume, session: SIGNAL } } }),
      'one with no reading at all': (plan) => ({ ...plan, fill: { window: plan.fill.window, session: plan.fill.session, price: plan.fill.price } }),
      // the same count and the same session, said not to be known: whether it is known is part of the reading
      'one said not known, with the same count beside it': (plan) => ({ ...plan, fill: { ...plan.fill, openingVolume: { ...plan.fill.openingVolume, ok: false } } }),
      'the same count as text': (plan) => ({ ...plan, fill: { ...plan.fill, openingVolume: { ...plan.fill.openingVolume, value: '5000' } } }),
      // values that cannot be written out: the window answers, and does not throw
      'a count of the big kind': (plan) => ({ ...plan, fill: { ...plan.fill, openingVolume: { ...plan.fill.openingVolume, value: 5000n } } }),
      'a count that holds itself': (plan) => { const loop = { ok: true, session: plan.fill.openingVolume.session }; loop.value = loop; return { ...plan, fill: { ...plan.fill, openingVolume: loop } }; },
    };
    for (const [how, second] of Object.entries(READINGS)) {
      // the stock's two plans, and a plan in another stock: the second family's plan (handed in second) has the other reading
      const window = windowOf({ made: [sixty(), forty(), byHand(inStock('OTHR'), 30)], price: 100.4, opening: 5000, amend: (plan, i) => (i === 1 ? second(plan) : plan) }).window;
      expect(window.answers.map((x) => x.setup.symbol)).toEqual(['FIXT', 'FIXT', 'OTHR']);
      expect(window.answers[0].money, how).toEqual(unknown);
      expect(window.answers[1].money, how).toEqual(unknown);
      // the other stock has its own reading, and fills
      expect(window.answers[2], how).toMatchObject({ money: { answer: 'sized' }, size: { shares: 30 } });
      expect(window.combined.checked.map((f) => f.symbol)).toEqual(['OTHR']);
    }
    // A PLAN OF THE STOCK HANDED IN UNDER ANOTHER NAME (the fresh review of Part 3): the second plan's setup says
    // another symbol, and its id still names FIXT. It fails alone, as it must, and its reading still stands against
    // the stock's: the first plan, handed a busier half hour (100,000 shares, on which it would fill all its 60), is
    // not filled. A reading is held against every stock its plan is said to be of
    const busier = (plan) => ({ ...plan, fill: { ...plan.fill, openingVolume: { ...plan.fill.openingVolume, value: 100_000 } } });
    const firstOf = (w) => w.answers.find((x) => x.setup.id === `${SIGNAL}_FIXT_tf1`);
    for (const symbol of ['ELSE', 'fixt', undefined]) {
      const renamed = windowOf({ made: [sixty(), forty(), byHand(inStock('OTHR'), 30)], price: 100.4, opening: 5000, amend: (plan, i) => (i === 0 ? busier(plan) : i === 1 ? { ...plan, setup: { ...plan.setup, symbol } } : plan) }).window;
      expect([firstOf(renamed).money, firstOf(renamed).size], String(symbol)).toEqual([unknown, null]); // as first built: sized, 60 shares
      // and the plan under two names is itself told that its stock's readings differ, beside what is wrong with its setup
      expect(renamed.answers.find((x) => x.setup.id === `${SIGNAL}_FIXT_dv1`).money.reasons.filter((r) => r.because === 'readings_differ').map((r) => r.code), String(symbol)).toEqual(['opening_volume_unknown']);
      expect(renamed.answers.filter((x) => x.money.answer === 'sized').map((x) => [x.setup.symbol, x.size.shares]), String(symbol)).toEqual([['OTHR', 30]]);
    }
    // the control: the busier reading for both plans of the stock, each under its own name, fills both whole
    const busy = windowOf({ made: [sixty(), forty()], price: 100.4, opening: 5000, amend: busier }).window;
    expect(busy.answers.map((x) => [x.setup.family, x.size.shares])).toEqual([['dv1', 40], ['tf1', 60]]);
    // ONE READING FOR BOTH THAT DOES NOT SAY IT IS THE ENTRY SESSION'S is no reading (the second confirmation)
    const stale = windowOf({ made: [sixty(), forty()], price: 100.4, amend: (plan) => ({ ...plan, fill: { ...plan.fill, openingVolume: { ok: true, value: 5000, session: SIGNAL } } }) }).window;
    for (const answer of stale.answers) expect(answer.money).toEqual({ answer: 'follow_only', reasons: [{ code: 'opening_volume_unknown', input: 'fill.openingVolume', because: 'another_session' }] });
    // and one reading that says nothing of its session
    const unsaid = windowOf({ made: [sixty(), forty()], price: 100.4, amend: (plan) => ({ ...plan, fill: { ...plan.fill, openingVolume: { ok: true, value: 5000 } } }) }).window;
    for (const answer of unsaid.answers) expect(codesOf(answer)).toEqual(['opening_volume_unknown']);
    // ONE READING FOR BOTH THAT CANNOT BE WRITTEN OUT is one reading, and no count: each plan's own check says so
    // (the window once wrote every reading out to compare it, and threw on this one where the single fill answered)
    const big = windowOf({ made: [sixty(), forty()], price: 100.4, amend: (plan) => ({ ...plan, fill: { ...plan.fill, openingVolume: { ok: true, value: 5000n, session: ENTRY } } }) });
    for (const answer of big.window.answers) expect(answer.money).toEqual({ answer: 'follow_only', reasons: [{ code: 'opening_volume_unknown', input: 'fill.openingVolume', because: 'volume_missing' }] });
    expect(big.window.answers.map((x) => x.money)).toEqual([big.alone[1].money, big.alone[0].money]);
  });

  // ASTRA'S REVIEW OF SESSION 2, QUESTION 19: "Require one trusted daily dollar-volume reading per stock, entry session
  // and window, across families. Disagreement gives daily_volume_unknown with readings_differ. Other stocks proceed
  // normally." HER CASE, WITH THE REAL FILL RULE (the row of tradeSizingBook.safeguard.test.js that the build record
  // cited for this forced the chosen quantities through a double of the fill).
  it('one trusted reading of the stock\'s daily dollar volume: two plans chosen on $8 million a day and handed $8 million and $5 million at the fill are both refused before either is sized (v0.4 filled the first: $7,510.05 beside the other reading\'s $5,000)', () => {
    const unknown = { answer: 'follow_only', reasons: [{ code: 'daily_volume_unknown', input: 'prices.dollarVolume', because: 'readings_differ' }] };
    const answersOf = (window) => window.answers.map((x) => [x.setup.symbol, x.setup.family, x.size?.shares ?? null, x.size?.usd ?? null]);
    // CHOSEN ON ONE READING, $8 million a day: the stock's allowance is 8,000. The pullback takes its budget, 74.726616
    // shares (7,510.05), and the second family's is held to the 489.95 left. A third plan is in another stock
    const three = (second = 8_000_000) => [trading(inStock('FIXT'), 8_000_000), trading(averageIn('FIXT'), second), inStock('OTHR')];
    const { choices, book } = chosenOn(emptyBook(), three());
    expect(choices.map((c) => [c.setup.symbol, c.setup.family, c.size.shares, c.size.usd, c.binding])).toEqual([['FIXT', 'tf1', 74.726616, 7510.05, 'budget'], ['FIXT', 'dv1', 4.875057, 489.95, 'daily_volume'], ['OTHR', 'tf1', 74.726616, 7510.05, 'budget']]);
    const plansAt = (second) => three(second).map((x) => atWindow(x));
    // THE CONTROL: the same morning on the one reading: each fills the size it chose, and the stock's 8,000 is kept
    const same = fillWindowOf({ book, plans: plansAt(8_000_000) });
    expect(answersOf(same)).toEqual([['FIXT', 'dv1', 4.875057, 489.95], ['FIXT', 'tf1', 74.726616, 7510.05], ['OTHR', 'tf1', 74.726616, 7510.05]]);
    expect(rowOf(same.combined, 'daily_volume', 'FIXT')).toMatchObject({ kept: true, limitUsd: 8000, usedUsd: 8000 });

    // $8 MILLION FOR THE FIRST AND $5 MILLION FOR THE SECOND. Each asked alone, on its own reading: the second has no
    // room (the first plan's 7,510.05 is over its 5,000) and the first fills whole. That is what v0.4's window kept:
    // the second failed alone and took its reading out of the check of the fills together with it
    const plans = plansAt(5_000_000);
    const alone = plans.map((plan) => fillTradeOf({ ...plan, book }));
    expect(alone.map((x) => [x.setup.family, x.money.answer, x.size?.usd ?? null])).toEqual([['tf1', 'sized', 7510.05], ['dv1', 'follow_only', null], ['tf1', 'sized', 7510.05]]);
    expect(alone[1].money).toEqual(noRoom('daily_volume'));
    // THE WINDOW: neither reading is trusted for the stock, and neither of its plans is sized
    const window = fillWindowOf({ book, plans });
    expect(answersOf(window)).toEqual([['FIXT', 'dv1', null, null], ['FIXT', 'tf1', null, null], ['OTHR', 'tf1', 74.726616, 7510.05]]);
    expect(window.answers[0].money).toEqual(unknown);
    expect(window.answers[1].money).toEqual(unknown);
    // refused before any limit was worked out, so nothing of the stock reaches the check of the fills together
    expect(window.answers.slice(0, 2).map((x) => [x.size, x.limits])).toEqual([[null, null], [null, null]]);
    expect(window.answers.slice(0, 2).map(filledPositionOf)).toEqual([null, null]);
    // THE OTHER STOCK GOES ON AS USUAL: its fill alone is checked, and committed
    expect(window.answers[2]).toEqual(alone[2]);
    expect(window.combined.checked.map((f) => [f.symbol, f.shares])).toEqual([['OTHR', 74.726616]]);
    expect(window.combined.kept).toBe(true);
    expect(rowOf(window.combined, 'daily_volume', 'FIXT')).toBeUndefined();
    // whichever order the plans are handed in, and whichever of the two has the smaller reading
    for (const order of everyOrderOf(plans)) expect(fillWindowOf({ book, plans: order })).toEqual(window);
    const turned = fillWindowOf({ book, plans: [atWindow(trading(inStock('FIXT'), 5_000_000)), atWindow(trading(averageIn('FIXT'), 8_000_000)), atWindow(inStock('OTHR'))] });
    expect(turned.answers.map((x) => x.money)).toEqual([unknown, unknown, alone[2].money]);

    // EVERY WAY TWO READINGS ARE NOT ONE READING. A reading is whether it is known, its value, and the sessions it
    // says it covers (how many, from which, to which)
    const READINGS = {
      'two values': (v) => ({ ...v, value: v.value + 1 }),
      'one not known beside one given': () => ({ ok: false, reason: 'thin_history' }),
      'one said not known, with the same value beside it': (v) => ({ ...v, ok: false }),
      'the same value as text': (v) => ({ ...v, value: String(v.value) }),
      'another last session': (v) => ({ ...v, window: { ...v.window, to: '2026-06-09' } }),
      'another first session': (v) => ({ ...v, window: { ...v.window, from: '2026-05-01' } }),
      'another count of sessions': (v) => ({ ...v, window: { ...v.window, sessions: 19 } }),
      'no sessions said': ({ window: _window, ...v }) => v,
      'no reading at all': () => undefined,
      // values that cannot be written out: the window answers, and does not throw
      'a value of the big kind': (v) => ({ ...v, value: 8_000_000n }),
      'a value that holds itself': (v) => { const loop = { ...v }; loop.value = loop; return loop; },
    };
    for (const [how, other] of Object.entries(READINGS)) {
      const handed = plansAt(8_000_000).map((plan, i) => (i === 1 ? { ...plan, prices: { ...plan.prices, dollarVolume: other(plan.prices.dollarVolume) } } : plan));
      const w = fillWindowOf({ book, plans: handed });
      expect(w.answers.map((x) => x.money), how).toEqual([unknown, unknown, alone[2].money]);
      expect(w.combined.checked.map((f) => f.symbol), how).toEqual(['OTHR']);
    }
    // one plan handed no prices at all beside one that is: the same
    const bare = plansAt(8_000_000).map((plan, i) => (i === 1 ? { ...plan, prices: undefined } : plan));
    expect(fillWindowOf({ book, plans: bare }).answers.slice(0, 2).map((x) => x.money.reasons.find((r) => r.code === 'daily_volume_unknown'))).toEqual([unknown.reasons[0], unknown.reasons[0]]);
    // what is NOT part of the reading changes nothing: the twenty days it was worked from, written out again
    const again = plansAt(8_000_000).map((plan, i) => (i === 1 ? { ...plan, prices: { ...plan.prices, dollarVolume: { ...plan.prices.dollarVolume, daily: [...plan.prices.dollarVolume.daily], restated: ['x'] } } } : plan));
    expect(fillWindowOf({ book, plans: again })).toEqual(same);

    // ONE READING FOR BOTH THAT IS ITSELF NO READING is one reading: each plan's own check says what is wrong with it
    const both = (change) => fillWindowOf({ book, plans: plansAt(8_000_000).map((plan, i) => (i < 2 ? { ...plan, prices: { ...plan.prices, dollarVolume: change(plan.prices.dollarVolume) } } : plan)) });
    const because = (window_) => window_.answers.slice(0, 2).map((x) => x.money.reasons.map((r) => [r.code, r.because ?? null]));
    expect(because(both(() => ({ ok: false, reason: 'thin_history' })))).toEqual([[['daily_volume_unknown', 'thin_history']], [['daily_volume_unknown', 'thin_history']]]);
    expect(because(both((v) => ({ ...v, window: { ...v.window, sessions: 19 } })))).toEqual([[['daily_volume_unknown', 'not_twenty_sessions']], [['daily_volume_unknown', 'not_twenty_sessions']]]);
    expect(because(both((v) => ({ ...v, value: 8_000_000n })))).toEqual([[['daily_volume_unknown', 'fact_missing']], [['daily_volume_unknown', 'fact_missing']]]);
    // TWO READINGS IN TWO STOCKS are each stock's own: nothing is compared across stocks
    const apart = chosenOn(emptyBook(), [trading(inStock('FIXT'), 8_000_000), trading(averageIn('OTHR'), 5_000_000)]);
    const across = fillWindowOf({ book: apart.book, plans: [atWindow(trading(inStock('FIXT'), 8_000_000)), atWindow(trading(averageIn('OTHR'), 5_000_000))] });
    expect(across.answers.map((x) => [x.setup.symbol, x.money.answer])).toEqual([['FIXT', 'sized'], ['OTHR', 'sized']]);

    // A PLAN OF THE STOCK HANDED IN UNDER ANOTHER NAME (the fresh review of Part 3). Her case once more, the $8 million
    // and the $5 million, and the second plan's SETUP now says another symbol; its id still names FIXT, and so does its
    // record in the book. That plan fails alone, as it must. As v0.5 was first built it took its reading out of the
    // stock's readings with it, and the first plan filled its 7,510.05 again. A reading is held against every stock
    // its plan is said to be of: by the setup handed in, and by the stock the setup's id names
    const firstOf = (w) => w.answers.find((x) => x.setup.id === plans[0].setup.id);
    const otherOf = (w) => w.answers.find((x) => x.setup.id === plans[2].setup.id);
    const secondAs = (change) => fillWindowOf({ book, plans: plans.map((plan, i) => (i === 1 ? { ...plan, setup: change(plan.setup) } : plan)) });
    for (const symbol of ['ELSE', 'fixt', 'FIXT ', '', undefined, null, 7]) {
      const w = secondAs((setup) => ({ ...setup, symbol }));
      expect([firstOf(w).money, firstOf(w).size], String(symbol)).toEqual([unknown, null]); // as first built: sized, 7,510.05
      // and the plan under two names is itself told that its stock's readings differ, beside what is wrong with its setup
      expect(w.answers.find((x) => x.setup.id === plans[1].setup.id).money.reasons.filter((r) => r.because === 'readings_differ').map((r) => r.code), String(symbol)).toEqual(['daily_volume_unknown']);
      expect(w.answers.filter((x) => x.money.answer === 'sized').map((x) => x.setup.symbol), String(symbol)).toEqual(['OTHR']);
      expect(otherOf(w), String(symbol)).toEqual(alone[2]);
    }
    // said to be the third plan's stock: its reading stands against that stock's too, and neither stock's plan is filled.
    // (Since Part 4 that stock's plan also names it: the book holds no record of it in the stock it is handed in as.)
    const beside = (money, ...ids) => ({ ...money, reasons: [...money.reasons, { code: 'book_position_unusable', input: 'book.positions', ids, unnamed: 0, because: PLAN_HAS_NO_RECORD }] });
    const intoOther = secondAs((setup) => ({ ...setup, symbol: 'OTHR' }));
    expect([firstOf(intoOther).money, otherOf(intoOther).money]).toEqual([unknown, beside(unknown, plans[1].setup.id)]);
    expect(intoOther.combined).toBeNull();
    // the id changed and the symbol left: by its symbol it is still handed in as the stock's plan, and its reading the
    // stock's. (Since Part 4 the stock's other plan also names it: the book holds no record under that id.)
    for (const id of [`${SIGNAL}_ELSE_dv1`, 'A_PLAN', `${SIGNAL}_FIXT_dv1_x`]) {
      const w = secondAs((setup) => ({ ...setup, id }));
      expect([firstOf(w).money, firstOf(w).size], id).toEqual([beside(unknown, id), null]);
    }
    // WHAT CANNOT BE TOLD: the id and the symbol changed alike to another stock's. Nothing handed in says that plan is
    // this stock's, so its reading is the other stock's; the first plan fills, beside the second's record still
    // reserved in full in the book
    const alike = secondAs((setup) => ({ ...setup, id: `${SIGNAL}_ELSE_dv1`, symbol: 'ELSE' }));
    expect([firstOf(alike).money.answer, firstOf(alike).size.usd]).toEqual(['sized', 7510.05]);
    // and plans that name no stock either way (no symbol, an id that is no setup's) are nobody's: their readings, which
    // differ, stand against no other plan's and against each other's not at all
    const nameless = fillWindowOf({ book, plans: plans.map((plan, i) => (i === 0 ? plan : { ...plan, setup: { ...plan.setup, id: `PLAN_${i}`, symbol: undefined } })) });
    expect([firstOf(nameless).money.answer, firstOf(nameless).size.usd]).toEqual(['sized', 7510.05]);
    expect(nameless.answers.flatMap((x) => x.money.reasons).filter((r) => r.because === 'readings_differ')).toEqual([]);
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
  // 200 windows of made-up setups chosen in turn on made-up books, and 300 of plans written by hand on a book where one
  // limit is left about as much room as the plans planned to use, the stock higher that morning
  const windows = [...madeUpWindows(SEED, 200), ...tightWindows(SEED + 3, 300)];
  const answered = windows.map((w) => ({ ...w, alone: w.plans.map((plan) => fillTradeOf({ ...plan, book: w.book })), window: fillWindowOf({ book: w.book, plans: w.plans }) }));
  const byId = (a, b) => (a.setup.id < b.setup.id ? -1 : 1);
  const isSized = (a) => a.money.answer === 'sized';

  it('there are windows of every kind: of one, two and three plans, with two fills in one stock, with plans that take no fill; and none is refused together', () => {
    const seen = { kept: 0, over: 0, none: 0, plans: {}, oneStock: 0, twoFillsOneStock: 0, fills: 0, refusedAlone: 0, binding: {}, peers: 0 };
    for (const { book, plans, alone, window } of answered) {
      seen.plans[plans.length] = (seen.plans[plans.length] ?? 0) + 1;
      if (new Set(plans.map((p) => p.setup.symbol)).size < plans.length) seen.oneStock += 1;
      for (const answer of alone) {
        if (!isSized(answer)) { seen.refusedAlone += 1; continue; }
        seen.fills += 1;
        seen.binding[answer.binding] = (seen.binding[answer.binding] ?? 0) + 1;
      }
      // a plan with another chosen plan of its stock in its window, handed in or not: they share the stock's volume
      for (const plan of plans) if (book.positions.some((p) => p.id !== plan.setup.id && p.state === 'chosen' && p.symbol === plan.setup.symbol && p.entrySession === ENTRY)) seen.peers += 1;
      if (window.combined === null) { seen.none += 1; continue; }
      seen[window.combined.kept ? 'kept' : 'over'] += 1;
      const stocks = window.combined.checked.map((f) => f.symbol);
      if (new Set(stocks).size < stocks.length) seen.twoFillsOneStock += 1;
    }
    // on this seed, of 435 windows: 415 kept and 20 with no fill; 14 of one plan, 174 of two, 247 of three; 135 with two
    // plans in one stock (in 114 both fill); 903 fills: 785 cut by the planned loss their plan reserved, 50 at the chosen
    // size, 23 cut by the opening half hour, 18 by the joint stressed loss, 9 by the planned risk, 9 by the budget, 5 by
    // the cash kept free, 2 by the daily volume, one each by the cash and the exposure the plan reserved
    expect(answered.length).toBeGreaterThan(420);
    expect(seen.over).toBe(0);
    expect(seen.kept).toBeGreaterThan(380);
    expect(seen.none).toBeGreaterThan(10);
    expect(seen.oneStock).toBeGreaterThan(100);
    expect(seen.twoFillsOneStock).toBeGreaterThan(80);
    expect(seen.peers).toBeGreaterThan(200);
    expect(seen.fills).toBeGreaterThan(800);
    expect(seen.refusedAlone).toBeGreaterThan(100);
    for (const n of [1, 2, 3]) expect(seen.plans[n] ?? 0, String(n)).toBeGreaterThan(10);
    expect(seen.binding.reserved_planned_loss).toBeGreaterThan(500);
    for (const id of ['chosen_size', 'opening_volume', 'joint_stressed_loss']) expect(seen.binding[id] ?? 0, id).toBeGreaterThan(10);
    for (const id of ['budget', 'planned_risk', 'cash_kept_free']) expect(seen.binding[id] ?? 0, id).toBeGreaterThan(3);
  });

  it('each answer is the fill\'s own, alone on the one book; and every window is kept: since each fill is held to its own reservations the combined check refuses none', () => {
    for (const { alone, window } of answered) {
      expect(window.usable).toBe(true);
      expect(window.answers).toEqual([...alone].sort(byId));
      expect(window.answers.flatMap(codesOf)).not.toContain('window_over_limit');
      if (window.combined === null) { expect(alone.some(isSized)).toBe(false); continue; }
      expect(window.combined.kept).toBe(true);
      for (const row of window.combined.limits) expect([row.kept, row.withinLimit, row.withinReserved], row.id).toEqual([true, true, true]);
    }
  });

  it('no fill is above its chosen size, nor above what its own plan reserved of cash, of exposure, of planned loss and of stressed loss (by the second arithmetic)', () => {
    let fills = 0;
    let further = 0;
    let fewerShares = 0;
    for (const { book, plans, chosen, alone } of answered) {
      plans.forEach((plan, i) => {
        if (!isSized(alone[i])) return;
        const record = book.positions.find((p) => p.id === plan.setup.id);
        const reserved = usesOf([record]);
        const used = usesOf([fillAsPosition(alone[i])]);
        expect(alone[i].size.microShares).toBeLessThanOrEqual(chosen[i].size.microShares);
        expect(against(used.risk, reserved.risk), 'planned loss').toBeLessThanOrEqual(0);
        expect(against(used.joint, reserved.joint), 'stressed loss').toBeLessThanOrEqual(0);
        expect(against(used.value.get(record.symbol), reserved.value.get(record.symbol)), 'exposure').toBeLessThanOrEqual(0);
        // settlement on whole cents: the fill's cost, up to the cent, within the cents the plan claimed
        expect(used.claimCents <= BigInt(record.reservedCents), 'cash').toBe(true);
        // the distance to the stop is not reserved plan by plan: a fill at a higher price is further from its stop
        if (against(used.distance, reserved.distance) > 0) further += 1;
        if (alone[i].size.microShares < chosen[i].size.microShares) fewerShares += 1;
        fills += 1;
      });
    }
    expect(fills).toBeGreaterThan(800);
    expect(fewerShares).toBeGreaterThan(700);
    expect(further).toBeGreaterThan(300);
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

  it('the combined check agrees, row by row, with the same sums worked a second way: the five limits, and each stock\'s two volume limits', () => {
    let rows = 0;
    const seenIds = new Set();
    for (const { book, plans, alone, window } of answered) {
      const expected = combinedByHand(book, plans, alone);
      if (expected === null) { expect(window.combined).toBeNull(); continue; }
      const verdicts = ({ id, symbol, kept, withinLimit, withinReserved }) => ({ id, symbol, kept, withinLimit, withinReserved });
      expect(window.combined.limits.map(verdicts)).toEqual(expected.map(verdicts));
      expect(window.combined.kept).toBe(expected.every((row) => row.kept));
      window.combined.limits.forEach((row, i) => {
        const want = expected[i];
        seenIds.add(row.id);
        if (row.id === 'opening_volume') {
          // a count of shares, to the millionth
          expect(Math.abs(row.usedShares - want.usedShares), 'shares used').toBeLessThan(0.00000051);
          expect(Math.abs(row.limitShares - want.limitShares), 'shares allowed').toBeLessThan(0.00000051);
          expect(Math.abs(row.roomShares - (want.limitShares - want.usedShares)), 'shares left').toBeLessThan(0.00000051);
        } else {
          expect(Math.abs(row.usedUsd - want.usedUsd), `${row.id} used`).toBeLessThan(0.0051);
          expect(Math.abs(row.limitUsd - want.limitUsd), `${row.id} limit`).toBeLessThan(0.0051);
          expect(Math.abs(row.roomUsd - (want.limitUsd - want.usedUsd)), `${row.id} room`).toBeLessThan(0.0051);
        }
        rows += 1;
      });
      // what was checked is every fill that had a size, and nothing else
      expect(window.combined.checked.map((f) => f.id)).toEqual(alone.filter(isSized).sort(byId).map((a) => a.setup.id));
    }
    expect(rows).toBeGreaterThan(3500);
    expect([...seenIds].sort()).toEqual([...COMBINED_LIMITS].sort());
  });

  it('no fill takes more than its plan reserved of any limit but the distance to the stops; and what it takes above its plan there is room no plan had a claim on', () => {
    const seen = { rows: 0, further: 0, opening: 0 };
    for (const { window } of answered) {
      if (window.combined === null) continue;
      for (const row of window.combined.limits) {
        seen.rows += 1;
        if (row.id === 'opening_volume') { expect(row.usedShares).toBeLessThanOrEqual(row.limitShares); seen.opening += 1; continue; }
        expect(row.freeBeforeUsd).toBeGreaterThanOrEqual(0);
        if (row.id !== 'stop_distance') { expect(row.aboveReservedUsd, row.id).toBe(0); continue; }
        expect(row.aboveReservedUsd).toBeLessThanOrEqual(row.freeBeforeUsd);
        if (row.aboveReservedUsd > 0) seen.further += 1;
      }
    }
    expect(seen.rows).toBeGreaterThan(3500);
    expect(seen.opening).toBeGreaterThan(400);
    expect(seen.further).toBeGreaterThan(300);
  });

  it('whether the others fill does not hang on a plan that takes no fill: found broken that morning, or not handed in at all, they are answered the same', () => {
    let compared = 0;
    let withFills = 0;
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
      if (absent.combined !== null) withFills += 1;
    }
    expect(compared).toBeGreaterThan(400);
    expect(withFills).toBeGreaterThan(300);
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
    // Every place a row is kept or not: the five limits' two judgments, the daily volume's two (each side written
    // thousand-fold, so nothing is divided), and the opening half hour's one
    const DECIDED = [
      'const withinLimit = compareDecimal(used, limit) <= 0;',
      'const withinReserved = compareDecimal(above, freeBefore) <= 0;',
      'const withinLimit = compareDecimal(times(used, DAILY_VOLUME_ONE_IN), volume) <= 0;',
      'const withinReserved = compareDecimal(times(above, DAILY_VOLUME_ONE_IN), neverBelowZero(subtractDecimal(volume, times(claimed, DAILY_VOLUME_ONE_IN)))) <= 0;',
      'const kept = compareDecimal(times(used, OPENING_VOLUME_ONE_IN), opening) <= 0;',
    ];
    for (const line of DECIDED) expect(code.split(line), line).toHaveLength(2);
    // and no other line decides one: each `within…` and each `kept` that is worked out is one of those, or the two joined
    expect(code.match(/\b(?:withinLimit|withinReserved|kept) = /g)).toHaveLength(DECIDED.length);
    expect(code.match(/kept: withinLimit && withinReserved\b/g)).toHaveLength(2);
    expect(code.match(/kept: rows\.every\(\(row\) => row\.kept\)/g)).toHaveLength(1);
    // no shown figure is compared: a number of dollars or of shares is for reading only
    expect(code).not.toMatch(/(?:used|limit|room|aboveReserved|freeBefore)(?:Usd|Shares)\s*[<>]=?/);
  });
});
