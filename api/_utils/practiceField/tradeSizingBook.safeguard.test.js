// api/_utils/practiceField/tradeSizingBook.safeguard.test.js
//
// Beta task 6.2: THE COMBINED CHECK, KEPT AS A SAFEGUARD (Astra, 24 Dec 2026, question 1: "Keep `window_over_limit` as
// a safeguard if a combined invariant still fails"). Since each fill is held to what its own plan reserved, no window
// of the rule's own fills is refused together (tradeSizingBook.test.js and tradeSizingBook.grid.test.js hold that). So
// that the check stays tested, THIS FILE HANDS THE WINDOW FILLS THE RULE WOULD NOT GIVE, through a double of
// tradeSizingFill.js that gives the fill's own answer at another size:
//   `unheld`  the least of its ceilings with the plan's four reservations left out: the fill v0.3 gave
//   `chosen`  the size the plan was chosen with, whatever the morning allows: for the stock's two volume limits
// Everything else of each answer is the rule's own. The window (tradeSizingBook.js) is the file under test, whole and
// as it is. NO PRICE HERE IS REAL.

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TRADE_SIZING_VERSION, FOLLOW_ONLY_REASONS, FILL_REASONS } from './tradeSizing.js';
import { fillTradeOf, filledPositionOf } from './tradeSizingFill.js';
import { fillWindowOf, COMBINED_LIMITS } from './tradeSizingBook.js';
import { ENTRY, DUE, sizingInput, roundInput, onLevels, bookBeside, position } from './__fixtures__/tradeSizingCases.js';
import { inStock, averageIn, atWindow, chosenOn, byHand, combinedByHand, madeUpWindows, tightWindows, STRESSED } from './__fixtures__/tradeSizingWindows.js';

// Hundreds of made-up windows are answered, in exact arithmetic: seconds of work on a busy machine, over the default 5.
vi.setConfig({ testTimeout: 30_000 });

/** How the double sizes a fill: `held` (as the rule gives it), `unheld` or `chosen`. */
const fills = vi.hoisted(() => ({ as: 'unheld' }));

vi.mock('./tradeSizingFill.js', async (importOriginal) => {
  const real = await importOriginal();
  const RESERVED = ['reserved_cash', 'reserved_exposure', 'reserved_planned_loss', 'reserved_stressed_loss'];
  const toCents = (x) => Math.round(x * 100) / 100;
  // The answer at the least of some of its ceilings. One refused before any ceiling was worked out stays as it is, and
  // so does one whose size would be under the smallest order (one dollar).
  const resized = (answer, among) => {
    if (!Array.isArray(answer.limits)) return answer;
    const live = answer.limits.filter((l) => among(l) && l.microShares !== null);
    const micro = Math.min(...live.map((l) => l.microShares));
    const shares = micro / 1e6;
    if (shares * answer.entry.price < 1) return answer;
    const tied = live.filter((l) => l.microShares === micro);
    return {
      ...answer,
      binding: (tied.find((l) => l.role === 'limit') ?? tied[0]).id,
      bindingAll: tied.map((l) => l.id),
      size: { shares, microShares: micro, usd: toCents(shares * answer.entry.price), plannedLossUsd: toCents(shares * answer.perShare.usd) },
      money: { answer: 'sized', reasons: [] },
    };
  };
  const SIZED = {
    held: (answer) => answer,
    unheld: (answer) => resized(answer, (l) => !RESERVED.includes(l.id)),
    chosen: (answer) => resized(answer, (l) => l.id === 'chosen_size'),
  };
  return { ...real, fillTradeOf: (asked) => SIZED[fills.as](real.fillTradeOf(asked)) };
});

beforeEach(() => { fills.as = 'unheld'; });

const SEED = 20261223;
const limitOf = (answer, id) => answer.limits.find((l) => l.id === id);
const rowOf = (combined, id, symbol = null) => combined.limits.find((l) => l.id === id && l.symbol === symbol);
const codesOf = (answer) => answer.money.reasons.map((r) => r.code);
const sharesOf = (window) => window.answers.map((a) => a.size?.shares ?? null);
const overOf = (window) => window.combined.limits.filter((l) => !l.kept).map(({ id, symbol }) => (symbol === null ? { id } : { id, symbol }));
/** The reason a fill refused by the combined check carries: the limits by name, each once, and the stocks whose own limit it is, each once. */
const togetherReason = (limits, stocks = []) => ({ code: 'window_over_limit', input: 'plans', limits, stocks });
const reasonOfRows = (over) => togetherReason([...new Set(over.map((row) => row.id))], [...new Set(over.filter((row) => row.symbol !== undefined).map((row) => row.symbol))]);
/** The pullback with its target at 120: room above a morning's higher price. */
const usual = () => onLevels(sizingInput(), { target: 120 });
const windowOf = ({ freeCashCents = 6_000_000, others = [], made, price = 103.4, opening = 5_000_000, handIn = made, amend = (plan) => plan }) => {
  const book = { equityCents: 10_000_000, freeCashCents, marksSession: ENTRY, positions: [...others, ...made.map((m) => m.record)] };
  const plans = handIn.map((m, i) => amend(atWindow(m.input, { price, openingShares: opening }), i));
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

describe('fills that were not held to their own reservations: the combined check refuses the window, and names the limits', () => {
  // TWO THIN STOCKS beside three positions planning to lose 1,999.98 of the 3,000. Each plan is held to 50.47343 shares
  // by its daily volume and plans to lose 450.29: 99.43 of the planned risk is left over.
  const thin = () => {
    const a = inStock('FIXT', sizingInput({ volume: 52_000 }));
    const b = inStock('OTHR', sizingInput({ volume: 52_000 }));
    return { a, b, ...chosenOn(bookBeside({ standard: 3 }), [a, b]) };
  };

  it('the double is the rule\'s own fill but for its size: handed the fills as the rule gives them, the same window is kept', () => {
    const { a, b, book } = thin();
    const plans = [atWindow(a, { price: 102.4 }), atWindow(b, { price: 102.4 })];
    fills.as = 'held';
    const held = fillWindowOf({ book, plans });
    expect(sharesOf(held)).toEqual([41.064804, 41.064804]);
    expect(held.combined.kept).toBe(true);
    fills.as = 'unheld';
    const unheld = plans.map((plan) => fillTradeOf({ ...plan, book }));
    // the least of the other ceilings: the stock's daily volume, as v0.3 filled
    expect(unheld.map((x) => [x.money.answer, x.size.shares, x.size.plannedLossUsd, x.binding, x.bindingAll])).toEqual([['sized', 49.487621, 542.65, 'daily_volume', ['daily_volume']], ['sized', 49.487621, 542.65, 'daily_volume', ['daily_volume']]]);
    // and everything but the size, the limit named and the money answer is the rule's own answer
    const same = (answer) => Object.fromEntries(Object.entries(answer).filter(([key]) => !['size', 'binding', 'bindingAll', 'money'].includes(key)));
    expect(unheld.map(same)).toEqual(held.answers.map(same));
  });

  it('each fill passes alone and together they pass the 3%: no fill of the window is committed, and the limit is named', () => {
    const { a, b, book } = thin();
    // both open at 102.40: a share now plans to lose 10.965 and not 8.921. Each fill, counted beside the OTHER'S PLANNED
    // 450.29, has 549.73 of room and takes 542.65. Together: 1,999.98 + 542.65 + 542.65 = 3,085.28
    const plans = [atWindow(a, { price: 102.4 }), atWindow(b, { price: 102.4 })];
    const alone = plans.map((plan) => fillTradeOf({ ...plan, book }));
    for (const answer of alone) expect(limitOf(answer, 'planned_risk')).toMatchObject({ usedUsd: 2450.27, roomUsd: 549.73 });
    const window = fillWindowOf({ book, plans });
    expect(window).toMatchObject({ version: TRADE_SIZING_VERSION, at: 'fill_window', usable: true, why: null });
    expect(window.combined.kept).toBe(false);
    // the book after the window is 85.29 over; and the two fills take 184.72 more than their plans reserved, where
    // 99.43 was free of every claim
    expect(rowOf(window.combined, 'planned_risk')).toEqual(passedRow('planned_risk', null, 3000, 3085.29, -85.29, 184.72, 99.43));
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
  });

  it('a plan with no size is in no sum, and is answered as it was: only the fills are refused together', () => {
    const { a, b, book } = thin();
    const plans = [atWindow(a, { price: 102.4 }), atWindow(b, { price: 102.4 }), atWindow(inStock('THRD'))];
    const window = fillWindowOf({ book, plans });
    expect(window.answers.map(codesOf)).toEqual([['window_over_limit'], ['window_over_limit'], ['plan_not_chosen']]);
    expect(window.answers[2]).toEqual(fillTradeOf({ ...plans[2], book }));
    expect(window.combined.checked).toHaveLength(2);
  });

  it('the cash kept free: two plans of 49 shares in a book 100 above its floor', () => {
    // each reserved 4,924.52; alone, each may spend 100 + its own 4,924.52 = 5,024.52. Together 10,049.04 against
    // 100 + 9,849.04: 200 more than the two reserved, where 100 was free
    const { alone, window } = windowOf({ freeCashCents: 1_010_000, made: [byHand(inStock('ONE', usual()), 49), byHand(inStock('TWO', usual()), 49)] });
    for (const answer of alone) expect(answer).toMatchObject({ money: { answer: 'sized' }, binding: 'cash_kept_free', size: { usd: 5024.52 } });
    expect(rowOf(window.combined, 'cash_kept_free')).toEqual(passedRow('cash_kept_free', null, 9949.04, 10049.04, -100, 200, 100));
    refusedTogether(window, ['cash_kept_free']);
    // 300 above its floor, each fills its whole 49 shares for 5,071.67, and the two are kept: 10,143.33 against
    // 300 + 9,849.04, the 294.29 they take above their plans within the 300 that was free
    const kept = windowOf({ freeCashCents: 1_030_000, made: [byHand(inStock('ONE', usual()), 49), byHand(inStock('TWO', usual()), 49)] }).window;
    expect(rowOf(kept.combined, 'cash_kept_free')).toEqual({
      id: 'cash_kept_free', symbol: null, kept: true, withinLimit: true, withinReserved: true, limitUsd: 10149.04, usedUsd: 10143.33, roomUsd: 5.71, aboveReservedUsd: 294.29, freeBeforeUsd: 300,
    });
    expect(kept.combined.kept).toBe(true);
    expect(sharesOf(kept)).toEqual([49, 49]);
    // EXACTLY the room that was free: two plans of 50 shares each reserved 5,025.02 and fill for 5,175.17, 150.15 more.
    // With 300.30 free of every claim the two are kept, the limit met to the cent; with one cent less they are refused
    const fifty = () => [byHand(inStock('ONE', usual()), 50), byHand(inStock('TWO', usual()), 50)];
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

  it('a book full on the 3%, and two stocks that both open a cent or two higher: the unheld fills pass the limit by millionths of a dollar and none is committed', () => {
    // OTHR was cut by the 3% at the choice, to 37.36555 shares: what is left of the 3% is what rounding its shares down
    // left over. At a new price each unheld fill's shares round down to another remainder, and the two together pass
    // 3,000 by 0.0000047 of a dollar. In dollars and cents the row shows the limit met exactly; the two checks are exact.
    const inputs = [inStock('FIXT'), inStock('OTHR')];
    const { choices, book } = chosenOn(bookBeside({ standard: 3 }), inputs);
    expect(choices.map((choice) => [choice.size.shares, choice.binding])).toEqual([[74.726616, 'budget'], [37.36555, 'planned_risk']]);
    const windowAt = (first, second) => {
      const plans = [atWindow(inputs[0], { price: first }), atWindow(inputs[1], { price: second })];
      return { alone: plans.map((plan) => fillTradeOf({ ...plan, book })), window: fillWindowOf({ book, plans }) };
    };
    const over = windowAt(100.41, 100.42);
    // one micro-share more of each than the rule's own fills (74.641108 and 37.280135)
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
    const second = (symbol) => byHand(averageIn(symbol, usual(), { high: 120 }), 49);
    const { alone, window } = windowOf({ others: [held], made: [byHand(inStock('FIXT', usual()), 49), second('FIXT')] });
    for (const answer of alone) expect(answer).toMatchObject({ money: { answer: 'sized' }, size: { shares: 49, usd: 5071.67 }, binding: 'chosen_size' });
    // (294.29 above the two plans' 9,849.04, where 20,000 − 9,926.40 − 9,849.04 = 224.56 was free)
    expect(rowOf(window.combined, 'single_position', 'FIXT')).toEqual(passedRow('single_position', 'FIXT', 20000, 20069.73, -69.73, 294.29, 224.56));
    refusedTogether(window, ['single_position'], ['FIXT']);
    // the same two plans in two stocks: each stock is under its own 20%, and the window is kept
    const apart = windowOf({ others: [held], made: [byHand(inStock('FIXT', usual()), 49), byHand(inStock('OTHR', usual()), 49)] }).window;
    expect(apart.combined.limits.filter((l) => l.id === 'single_position').map((l) => [l.symbol, l.kept, l.usedUsd])).toEqual([['FIXT', true, 14998.07], ['OTHR', true, 5071.67]]);
    expect(apart.combined.kept).toBe(true);
    // two stocks over their 20% in one window: the limit is named once, and each stock whose 20% it is. (The two held
    // positions plan to lose little here, so that four fills beside them stay inside the 3%: the 20% alone is passed.)
    const light = (id, symbol) => position(id, { symbol, shares: 96, price: 103.4, plannedLossPerShare: 2, allowancePerShare: 1 });
    const both = windowOf({ others: [light('HELD', 'FIXT'), light('HEL2', 'OTHR')], made: [byHand(inStock('FIXT', usual()), 49), second('FIXT'), byHand(inStock('OTHR', usual()), 49), second('OTHR')] });
    for (const answer of both.alone) expect(answer).toMatchObject({ money: { answer: 'sized' }, size: { shares: 49 } });
    expect(both.window.combined.limits.filter((l) => !l.kept).map((l) => [l.id, l.symbol])).toEqual([['single_position', 'FIXT'], ['single_position', 'OTHR']]);
    refusedTogether(both.window, ['single_position'], ['FIXT', 'OTHR']);
  });

  it('the joint stressed loss: two plans of 30 shares beside a position that leaves 650 of the 8%', () => {
    // the other position: 100 shares at 200, stop 127.50, 1.00 of allowance: (72.50 + 1) × 100 = 7,350 of the 8,000.
    // Each plan planned 267.64 and, alone, has 650 − 267.64 = 382.36; at 103.40 its 30 shares stress 359.62. Together 719.25
    const big = position('BIGS', { shares: 100, price: 200, stop: 127.5, plannedLossPerShare: 2, allowancePerShare: 1 });
    const { alone, window } = windowOf({ others: [big], made: [byHand(inStock('ONE', usual()), 30), byHand(inStock('TWO', usual()), 30)] });
    for (const answer of alone) expect(answer).toMatchObject({ money: { answer: 'sized' }, size: { shares: 30 }, binding: 'chosen_size' });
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
    const { alone, window } = windowOf({ others: [big], made: [byHand(inStock('ONE', quiet()), 50), byHand(inStock('TWO', quiet()), 50)], price: 102 });
    // alone: 600 of distance is left, less the other's planned 250: 350, which is 50 shares × 7.00; the joint loss leaves 49.71
    for (const answer of alone) expect(answer).toMatchObject({ money: { answer: 'sized' }, binding: 'joint_stressed_loss' });
    expect(rowOf(window.combined, 'stop_distance')).toMatchObject({ kept: false, limitUsd: 8000 });
    expect(rowOf(window.combined, 'joint_stressed_loss')).toMatchObject({ kept: false, limitUsd: 8000 });
    refusedTogether(window, ['stop_distance', 'joint_stressed_loss']);
  });

  // ROOM FREED THAT MORNING IS NOT HANDED OUT AGAIN (A11). A plan that is refused, or cut, or handed in wrongly, or not
  // handed in at all, stays counted at what it reserved: two fills that open higher cannot take what it gave up.
  const three = () => [byHand(inStock('ONE', usual()), 49), byHand(inStock('TWO', usual()), 49), byHand(inStock('THR', usual()), 49)];
  // what the morning can do to the third plan (its name sorts second of the three)
  const THIRD = {
    'its plan is found broken': (plan) => ({ ...plan, health: { state: 'broken' } }),
    'its opening volume is not known': (plan) => ({ ...plan, fill: { ...plan.fill, openingVolume: { ok: false, reason: 'halted' } } }),
    'it is handed in for another window': (plan) => ({ ...plan, fill: { ...plan.fill, window: '1200_central' } }),
    'it is handed in for another session': (plan) => ({ ...plan, fill: { ...plan.fill, session: DUE } }),
    'a report is now known inside its hold': (plan) => ({ ...plan, report: { known: true, touches: ENTRY } }),
  };
  const third = (how) => (plan, i) => (i === 2 ? THIRD[how](plan) : plan);

  it.each(Object.keys(THIRD))('the cash kept free, two unheld fills opening higher beside a third plan when %s: what it reserved stays claimed, and neither fill is committed', (how) => {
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

  it('the 3% the same way: two unheld fills opening higher beside a third plan that takes no fill', () => {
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

describe('fills at the size chosen, whatever the morning allows: the stock\'s two volume limits are checked again for its fills together', () => {
  const trading = (input, dollarVolume) => { input.prices = { ...input.prices, dollarVolume: { ...input.prices.dollarVolume, value: dollarVolume } }; return input; };
  beforeEach(() => { fills.as = 'chosen'; });

  it('the opening half hour: plans of 60 and 40 shares filled whole where 5,000 shares traded: 100 against the 50 allowed, and neither is committed', () => {
    const made = [byHand(inStock('FIXT'), 60), byHand(averageIn('FIXT'), 40)];
    const { alone, window } = windowOf({ made, price: 100.4, opening: 5000 });
    expect(alone.map((a) => [a.size.shares, a.binding])).toEqual([[60, 'chosen_size'], [40, 'chosen_size']]);
    expect(rowOf(window.combined, 'opening_volume', 'FIXT')).toEqual({ id: 'opening_volume', symbol: 'FIXT', kept: false, withinLimit: false, withinReserved: true, limitShares: 50, usedShares: 100, roomShares: -50 });
    refusedTogether(window, ['opening_volume'], ['FIXT']);
    // exactly the 50 allowed is kept; a millionth of a share more is not
    const fifty = windowOf({ made: [byHand(inStock('FIXT'), 30), byHand(averageIn('FIXT'), 20)], price: 100.4, opening: 5000 }).window;
    expect(rowOf(fifty.combined, 'opening_volume', 'FIXT')).toMatchObject({ kept: true, limitShares: 50, usedShares: 50, roomShares: 0 });
    expect(fifty.combined.kept).toBe(true);
    const more = windowOf({ made: [byHand(inStock('FIXT'), 30.000001), byHand(averageIn('FIXT'), 20)], price: 100.4, opening: 5000 }).window;
    expect(rowOf(more.combined, 'opening_volume', 'FIXT')).toMatchObject({ kept: false, usedShares: 50.000001 });
    refusedTogether(more, ['opening_volume'], ['FIXT']);
    // the same two plans in two stocks have an opening half hour each
    const apart = windowOf({ made: [byHand(inStock('FIXT'), 40), byHand(averageIn('OTHR'), 40)], price: 100.4, opening: 5000 }).window;
    expect(apart.combined.kept).toBe(true);
  });

  it('the day\'s volume: two fills of 5,000 against the one allowance of 5,000, and neither is committed; the stock is named once though two of its limits are passed', () => {
    const made = () => [byHand(trading(inStock('FIXT'), 5_000_000), 49.751045), byHand(trading(averageIn('FIXT'), 5_000_000), 49.751045)];
    const { alone, window } = windowOf({ made: made(), price: 100.4 });
    expect(alone.map((a) => [a.size.shares, a.size.usd])).toEqual([[49.751045, 5000], [49.751045, 5000]]);
    // 10,000 of the stock bought where 5,000 was the allowance; the two plans had claimed it twice over, so nothing was free
    expect(rowOf(window.combined, 'daily_volume', 'FIXT')).toEqual({ id: 'daily_volume', symbol: 'FIXT', kept: false, withinLimit: false, withinReserved: true, limitUsd: 5000, usedUsd: 10000, roomUsd: -5000, aboveReservedUsd: 0, freeBeforeUsd: 0 });
    refusedTogether(window, ['daily_volume'], ['FIXT']);
    // and where only 60 shares traded in the opening half hour, the stock's two volume limits are both passed: each is named, the stock once
    const thin = windowOf({ made: made(), price: 100.4, opening: 60 }).window;
    expect(overOf(thin)).toEqual([{ id: 'daily_volume', symbol: 'FIXT' }, { id: 'opening_volume', symbol: 'FIXT' }]);
    refusedTogether(thin, ['daily_volume', 'opening_volume'], ['FIXT']);
    expect(COMBINED_LIMITS.slice(-2)).toEqual(['daily_volume', 'opening_volume']);
  });

  it('the day\'s volume, far within the allowance and refused all the same: a fill that takes more dollars than its plan claimed, out of room another plan claims', () => {
    // 8,000 a day is the stock's allowance. The pullback's plan claims 3,015.01 of it (30 shares) and the second
    // family's 4,924.52 (49 shares): 60.47 is free of every claim. The second fails this morning. The first, filled
    // whole at 103.40, costs 3,105.10, which is 90.09 more than it claimed: the stock is 4,894.90 within its
    // allowance, and 29.62 of the fill would come out of the claim of a plan that took no fill
    // (the pullback with its target at 120, so that the higher price still leaves it room to its target)
    const made = [byHand(trading(inStock('FIXT', usual()), 8_000_000), 30), byHand(trading(averageIn('FIXT'), 8_000_000), 49)];
    const { alone, window } = windowOf({ made, amend: (plan, i) => (i === 1 ? { ...plan, health: { state: 'broken' } } : plan) });
    expect(alone.map((a) => [a.setup.family, a.money.answer, a.size?.shares ?? null, a.size?.usd ?? null])).toEqual([['tf1', 'sized', 30, 3105.1], ['dv1', 'follow_only', null, null]]);
    expect(rowOf(window.combined, 'daily_volume', 'FIXT')).toEqual({ id: 'daily_volume', symbol: 'FIXT', kept: false, withinLimit: true, withinReserved: false, limitUsd: 8000, usedUsd: 3105.1, roomUsd: 4894.9, aboveReservedUsd: 90.09, freeBeforeUsd: 60.47 });
    // it is the only limit not kept: the stock's 20% has the same 90.09 above its plan, and room for it
    expect(overOf(window)).toEqual([{ id: 'daily_volume', symbol: 'FIXT' }]);
    expect(rowOf(window.combined, 'single_position', 'FIXT')).toMatchObject({ kept: true, withinReserved: true, aboveReservedUsd: 90.09 });
    // the fill is refused by the check of the fills together; the plan that failed keeps its own reasons
    expect(window.answers.map((a) => [a.setup.family, a.size, codesOf(a).includes('plan_broken'), codesOf(a).includes('window_over_limit')])).toEqual([['dv1', null, true, false], ['tf1', null, false, true]]);
    expect(window.answers[1].money.reasons).toEqual([togetherReason(['daily_volume'], ['FIXT'])]);
    // with 100 of room no plan claims, the same fill is kept: 90.09 against 100
    const roomy = windowOf({ made: [byHand(trading(inStock('FIXT', usual()), 8_039_530), 30), byHand(trading(averageIn('FIXT'), 8_039_530), 49)], amend: (plan, i) => (i === 1 ? { ...plan, health: { state: 'broken' } } : plan) }).window;
    expect(rowOf(roomy.combined, 'daily_volume', 'FIXT')).toMatchObject({ kept: true, withinLimit: true, withinReserved: true, aboveReservedUsd: 90.09, freeBeforeUsd: 100 });
    expect(roomy.combined.kept).toBe(true);
  });
});

describe('fills at the size chosen, where two readings of one stock\'s daily dollar volume are handed in', () => {
  const trading = (input, dollarVolume) => { input.prices = { ...input.prices, dollarVolume: { ...input.prices.dollarVolume, value: dollarVolume } }; return input; };
  beforeEach(() => { fills.as = 'chosen'; });

  it('two readings never reach the check of the fills together: every plan of the stock is refused before any is sized, whatever the double would fill', () => {
    // UNTIL v0.5 each fill's own check was on its own reading, and the fills together were held to the smallest
    // reading AMONG THE FILLS. This row forced both plans' chosen quantities through and saw 7,035.03 against 5,000,
    // and the build record cited it as the safeguard. It held only where both plans took a fill: where the plan with
    // the smaller reading failed alone, the real rule kept the other on the larger reading (Astra's review of session
    // 2, question 19; her case is in tradeSizingBook.test.js, on the real fill rule). NOW THE WINDOW REFUSES BOTH
    // PLANS BEFORE EITHER IS SIZED, so the double has nothing to fill: 30 shares read on 5,000,000 a day and 40 read
    // on 8,000,000
    const unknown = { answer: 'follow_only', reasons: [{ code: 'daily_volume_unknown', input: 'prices.dollarVolume', because: 'readings_differ' }] };
    const made = [byHand(trading(inStock('FIXT'), 5_000_000), 30), byHand(trading(averageIn('FIXT'), 8_000_000), 40)];
    const { window } = windowOf({ made, price: 100.4 });
    expect(window.answers.map((a) => [a.money, a.size, a.limits])).toEqual([[unknown, null, null], [unknown, null, null]]);
    expect(window.combined).toBeNull();
    // whichever plan has the smaller reading
    const turned = windowOf({ made: [byHand(trading(inStock('FIXT'), 8_000_000), 30), byHand(trading(averageIn('FIXT'), 5_000_000), 40)], price: 100.4 }).window;
    expect(turned.answers.map((a) => a.money)).toEqual([unknown, unknown]);
    expect(turned.combined).toBeNull();
    // ONE READING FOR BOTH, the larger: the same two fills are kept
    const wide = windowOf({ made: [byHand(trading(inStock('FIXT'), 8_000_000), 30), byHand(trading(averageIn('FIXT'), 8_000_000), 40)], price: 100.4 }).window;
    expect(rowOf(wide.combined, 'daily_volume', 'FIXT')).toMatchObject({ kept: true, limitUsd: 8000, usedUsd: 7035.03, roomUsd: 964.97 });
    expect(wide.combined.kept).toBe(true);
    // ONE READING FOR BOTH, the smaller: the two fills at the size chosen are 7,035.03 against 5,000, and neither is committed
    const narrow = windowOf({ made: [byHand(trading(inStock('FIXT'), 5_000_000), 30), byHand(trading(averageIn('FIXT'), 5_000_000), 40)], price: 100.4 }).window;
    expect(rowOf(narrow.combined, 'daily_volume', 'FIXT')).toMatchObject({ kept: false, withinLimit: false, limitUsd: 5000, usedUsd: 7035.03, roomUsd: -2035.03 });
    refusedTogether(narrow, ['daily_volume'], ['FIXT']);
  });
});

describe('over made-up windows of unheld fills: the combined check worked a second way', () => {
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
    // on this seed, of 435 windows: 312 kept, 103 refused together and 20 with no fill (the rule's own fills: 415, 0 and
    // 20). Passed: the joint stressed loss in 49, the planned risk in 28, the distance in 26, a stock's 20% in 15, the cash
    // in 11; 11 windows are refused though the book after them is within every limit
    expect(answered.length).toBeGreaterThan(420);
    expect(seen.kept).toBeGreaterThan(150);
    expect(seen.over).toBeGreaterThan(60);
    expect(seen.none).toBeGreaterThan(10);
    expect(seen.oneStock).toBeGreaterThan(80);
    for (const n of [1, 2, 3]) expect(seen.plans[n] ?? 0, String(n)).toBeGreaterThan(10);
    // each of the four limits a window can pass alone is passed somewhere, and so is the distance to the stops
    for (const id of STRESSED) expect(seen.overBy[id] ?? 0, id).toBeGreaterThan(10);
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

  it('the combined check agrees, row by row, with the same sums worked a second way', () => {
    let rows = 0;
    let notKept = 0;
    for (const { book, plans, alone, window } of answered) {
      const expected = combinedByHand(book, plans, alone);
      if (expected === null) { expect(window.combined).toBeNull(); continue; }
      const verdicts = ({ id, symbol, kept, withinLimit, withinReserved }) => ({ id, symbol, kept, withinLimit, withinReserved });
      expect(window.combined.limits.map(verdicts)).toEqual(expected.map(verdicts));
      expect(window.combined.kept).toBe(expected.every((row) => row.kept));
      window.combined.limits.forEach((row, i) => {
        const want = expected[i];
        if (!row.kept) notKept += 1;
        if (row.id === 'opening_volume') {
          expect(Math.abs(row.usedShares - want.usedShares), 'shares used').toBeLessThan(0.00000051);
          expect(Math.abs(row.limitShares - want.limitShares), 'shares allowed').toBeLessThan(0.00000051);
        } else {
          expect(Math.abs(row.usedUsd - want.usedUsd), `${row.id} used`).toBeLessThan(0.0051);
          expect(Math.abs(row.limitUsd - want.limitUsd), `${row.id} limit`).toBeLessThan(0.0051);
          expect(Math.abs(row.roomUsd - (want.limitUsd - want.usedUsd)), `${row.id} room`).toBeLessThan(0.0051);
        }
        rows += 1;
      });
      // what was checked is every fill that had a size, and nothing else
      expect(window.combined.checked.map((f) => f.id)).toEqual(alone.filter((a) => a.money.answer === 'sized').sort(byId).map((a) => a.setup.id));
    }
    expect(rows).toBeGreaterThan(3500);
    expect(notKept).toBeGreaterThan(100);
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
        if (row.id !== 'opening_volume') {
          expect(row.aboveReservedUsd).toBeGreaterThanOrEqual(0);
          expect(row.freeBeforeUsd).toBeGreaterThanOrEqual(0);
        }
        seen.rows += 1;
        seen[row.kept ? 'both' : row.withinLimit ? 'freedOnly' : 'neither'] += 1;
      }
    }
    expect(seen.rows).toBeGreaterThan(3500);
    expect(seen.both).toBeGreaterThan(3000);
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
    // on this seed: 421 compared; without the first plan 332 are kept and 30 refused together
    expect(kept).toBeGreaterThan(150);
    expect(refused).toBeGreaterThan(20);
  });
});
