// api/_utils/practiceField/tradeSizingBook.grid.test.js
//
// Beta task 6.2: ASTRA'S TWO GRIDS OF MARKS (her rulings of 24 December 2026, question 1). Two plans in two stocks,
// chosen one after the other on a book the second fills to a limit; then every one-cent mark from 100.41 to 102.00 for
// each stock: 160 × 160 = 25,600 windows a book. Under v0.3 the fills of 6,564 of those windows were refused together
// on the book full on the 3% of planned loss, and of 5,578 on the book full on the 8% of joint stressed loss, each for
// millionths of a dollar. Held to what its own plan reserved, no fill of any window is refused. In its own file because
// it answers tens of thousands of windows: the window's other rows are in tradeSizingBook.test.js. NO PRICE HERE IS REAL.

import { describe, it, expect, vi } from 'vitest';
import { fillTradeOf } from './tradeSizingFill.js';
import { fillWindowOf } from './tradeSizingBook.js';
import { SIGNAL, bookBeside, position, whole, plus, against, centsDown } from './__fixtures__/tradeSizingCases.js';
import { usesOf, cents } from './__fixtures__/tradeSizingMadeUp.js';
import { inStock, atWindow, chosenOn, fillAsPosition } from './__fixtures__/tradeSizingWindows.js';

// 25,600 windows in exact arithmetic are tens of seconds of work on a busy machine.
vi.setConfig({ testTimeout: 600_000 });

/** Every one-cent mark from 100.41 to 102.00: each above the 100.40 the plans were chosen at. */
const MARKS = Array.from({ length: 160 }, (_, i) => (10_041 + i) / 100);
/** One position of 100 shares at 200 with 1.00 of allowance: with its stop at 134 it stresses 6,700 of the 8,000. */
const beside = (stop) => ({ equityCents: 10_000_000, freeCashCents: 6_000_000, marksSession: SIGNAL, positions: [position('BIGS', { shares: 100, price: 200, stop, plannedLossPerShare: 2, allowancePerShare: 1 })] });

/**
 * Every pair of marks of a list, as one window each. What is counted: the windows, those with a fill refused together,
 * those where a plan took no fill at all, and the fills that are not the same fill at every mark of the other stock.
 */
function sweep(start, marks = MARKS) {
  const inputs = [inStock('FIXT'), inStock('OTHR')];
  const { choices, book } = chosenOn(start, inputs);
  const plansAt = inputs.map((input) => marks.map((price) => atWindow(input, { price })));
  const seen = { windows: 0, refusedTogether: 0, noFill: 0, notKept: 0, moved: 0, firstRefused: null };
  // each stock's fill at each of its marks, as the first window gave it
  const fillAt = [new Map(), new Map()];
  marks.forEach((p, i) => marks.forEach((q, j) => {
    const window = fillWindowOf({ book, plans: [plansAt[0][i], plansAt[1][j]] });
    seen.windows += 1;
    const refused = window.answers.some((a) => a.money.reasons.some((r) => r.code === 'window_over_limit'));
    if (refused) { seen.refusedTogether += 1; seen.firstRefused ??= [p, q]; }
    if (window.answers.some((a) => a.money.answer !== 'sized')) seen.noFill += 1;
    if (window.combined === null || !window.combined.kept) seen.notKept += 1;
    window.answers.forEach((a, stock) => {
      const mark = stock === 0 ? p : q;
      const micro = a.size?.microShares ?? null;
      if (!fillAt[stock].has(mark)) fillAt[stock].set(mark, micro); else if (fillAt[stock].get(mark) !== micro) seen.moved += 1;
    });
  }));
  return { inputs, choices, book, seen, fillAt };
}

/**
 * The same grid by the second arithmetic: each stock's fill at each mark, alone on the book (160 fills a stock), then
 * every pair of them added to what the book's other positions use of the limit, in exact fractions.
 */
function pairsOver(book, inputs, measure, share) {
  const held = measure(usesOf(book.positions.filter((p) => p.state === 'open')));
  const limit = cents(centsDown(book.equityCents, share));
  const used = inputs.map((input) => MARKS.map((price) => measure(usesOf([fillAsPosition(fillTradeOf({ ...atWindow(input, { price }), book }))]))));
  let over = 0;
  for (const a of used[0]) { const first = plus(held, a); for (const b of used[1]) if (against(plus(first, b), limit) > 0) over += 1; }
  return { over, pairs: used[0].length * used[1].length };
}

describe('Astra\'s two grids: 25,600 windows on a book full on a limit, and no fill refused together', () => {
  it('the book full on the 3% of planned loss: every pair of marks from 100.41 to 102.00 is kept (v0.3 refused 6,564 of the 25,600)', () => {
    const { inputs, choices, book, seen, fillAt } = sweep(bookBeside({ standard: 3 }));
    // three positions planning to lose 1,999.98; the first plan takes its budget and the second the 333.35 that is left
    expect(choices.map((c) => [c.size.shares, c.binding])).toEqual([[74.726616, 'budget'], [37.36555, 'planned_risk']]);
    expect(seen).toEqual({ windows: 25_600, refusedTogether: 0, noFill: 0, notKept: 0, moved: 0, firstRefused: null });
    // the marks Astra names, 100.41 and 100.42: 74.641108 and 37.280135 shares (v0.3: 74.641109 and 37.280136, refused)
    expect([fillAt[0].get(100.41), fillAt[1].get(100.42)]).toEqual([74_641_108, 37_280_135]);
    // every fill is under the size its plan chose, and fewer shares the higher the mark
    for (const [stock, chosen] of [[0, 74_726_616], [1, 37_365_550]]) {
      const fills = MARKS.map((mark) => fillAt[stock].get(mark));
      expect(fills).toHaveLength(160);
      expect(fills[0]).toBeLessThan(chosen);
      for (let i = 1; i < fills.length; i += 1) expect(fills[i]).toBeLessThan(fills[i - 1]);
    }
    // and by the second arithmetic no pair of the 25,600 plans to lose more than the 3,000, exactly
    expect(pairsOver(book, inputs, (uses) => uses.risk, 3)).toEqual({ over: 0, pairs: 25_600 });
  });

  it('the book full on the 8% of joint stressed loss (100 shares at 200, stop 134, 1.00 of allowance): every pair is kept (v0.3 refused 5,578 of the 25,600)', () => {
    const { inputs, choices, book, seen, fillAt } = sweep(beside(134));
    // the held position stresses 6,700: the first plan takes its 666.67 and the second the 633.33 that is left
    expect(choices.map((c) => [c.size.shares, c.binding])).toEqual([[74.726616, 'budget'], [70.990286, 'joint_stressed_loss']]);
    expect(seen).toEqual({ windows: 25_600, refusedTogether: 0, noFill: 0, notKept: 0, moved: 0, firstRefused: null });
    expect([fillAt[0].get(100.41), fillAt[1].get(100.42)]).toEqual([74_641_108, 70_828_007]);
    expect(pairsOver(book, inputs, (uses) => uses.joint, 8)).toEqual({ over: 0, pairs: 25_600 });
    expect(against(usesOf(book.positions.filter((p) => p.state === 'open')).joint, whole(6700))).toBe(0);
  });

  it('the same holding with its stop at 135 or 136 leaves room to spare: none refused, as before (every fifth mark: 1,024 windows each)', () => {
    const fifth = MARKS.filter((_, i) => i % 5 === 0);
    for (const stop of [135, 136]) {
      const { choices, seen } = sweep(beside(stop), fifth);
      expect(choices.map((c) => [c.size.shares, c.binding]), String(stop)).toEqual([[74.726616, 'budget'], [74.726616, 'budget']]);
      expect(seen, String(stop)).toEqual({ windows: 1024, refusedTogether: 0, noFill: 0, notKept: 0, moved: 0, firstRefused: null });
    }
  });
});
