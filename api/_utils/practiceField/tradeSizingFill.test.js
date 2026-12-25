// api/_utils/practiceField/tradeSizingFill.test.js
//
// Beta task 6.2, session 2: the check at the fill (tradeSizingFill.js), for one chosen plan on a given book, at the one
// window. The tests Astra asked for by name are here: an unchanged price gives the choice's answers; the exact
// boundaries on the price paid (exactly 3%, exactly 8%, the target exactly as far as the stop); a report checked again.
// Then: a size is only ever reduced; the book valued again with the plan's own reservation replaced; one worked
// example step by step; and the same properties over the made-up cases on a changed morning, each expected figure
// worked by the second arithmetic of the fixture files. With Astra's rulings of 24 Dec 2026: a fill never takes more
// of anything than its own plan reserved; a stock's plans of one window share its two volume limits; only a reviewed
// family is filled; a report date is a calendar session; and the version that chose and the version that fills are
// kept apart. NO PRICE HERE IS REAL.

import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { importSpecifiersOf, memberNamesOf, opaqueImportsOf, stripComments } from '../filmRoom/__fixtures__/jsSource.js';
import {
  sizeAt, sizeTradeOf, plannedPositionOf, LIMIT_ORDER, FILL_ONLY_LIMITS, RESERVATION_LIMITS, PLAN_FIELDS, FILL_REASONS, FOLLOW_ONLY_REASONS, MONEY_ANSWERS,
  TRADE_SIZING_VERSION, FILL_WINDOW as RULE_WINDOW,
} from './tradeSizing.js';
import { fillTradeOf, filledPositionOf, FILL_WINDOW } from './tradeSizingFill.js';
import {
  SIGNAL, NIGHT_BEFORE, ENTRY, DUE, SALE, DAY_AFTER_SALE, SYMBOL, TIERS, WINDOW,
  sizingInput, paidEdgeInput, roundInput, onLevels, emptyBook, bookBeside, sameStockBook, position, setupOf, averageLevels, breakdownLevels, reserved, planAtFill,
  ratio, whole, plus, times, against, microWithin,
} from './__fixtures__/tradeSizingCases.js';
import { sequenceOf, shuffled, madeUpInputs, roomsOf, usesOf, cents, microShares } from './__fixtures__/tradeSizingMadeUp.js';

// Hundreds of made-up plans are filled, in exact arithmetic: seconds of work on a busy machine, over the default 5.
vi.setConfig({ testTimeout: 30_000 });

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CASES = 600;
const SEED = 20261223;

const limitOf = (answer, id) => answer.limits.find((l) => l.id === id);
const codesOf = (answer) => answer.money.reasons.map((r) => r.code);
const both = (l) => l.appliesAt === 'choice_and_fill';

/**
 * A choice, the plan it makes, the book the next morning (the plan reserved in it, everything valued on the entry
 * session) and the fill. Left as they are unless said: the fill's price is the signal close, the opening half hour
 * traded 5,000,000 shares, and nothing else changed overnight. `change` edits the ask before it is answered.
 */
function morning(input = sizingInput(), { price, openingShares, session, window = FILL_WINDOW, book, plan: given, change } = {}) {
  const choice = sizeTradeOf(input);
  const plan = given ?? plannedPositionOf(choice);
  const asked = { ...planAtFill(input, { window, price, openingShares, session }), book: book ?? reserved(input.book, plan) };
  if (change) change(asked);
  return { choice, plan, asked, fill: fillTradeOf(asked) };
}

/** A reservation written by hand, for a setup the choice refused: the fill can then be asked the same question. */
const planByHand = (input, fields = {}) => ({
  id: input.setup.id, symbol: input.setup.symbol, state: 'chosen', option: 'standard', shares: 10, stop: input.setup.levels.stop, target: input.setup.levels.target, price: 100.2,
  plannedLossPerShare: 12, allowancePerShare: 5, reservedCents: 100_200, entrySession: input.setup.entrySession, window: WINDOW, version: TRADE_SIZING_VERSION, ...fields,
});

/** The four ceilings a plan's own reservations give its fill, with the chosen size before them: at an unchanged price every one but the cash's is the chosen size itself. */
const AT_THE_CHOSEN_SIZE = ['chosen_size', 'reserved_exposure', 'reserved_planned_loss', 'reserved_stressed_loss'];

describe('an unchanged price and cost give the same answers at the choice and at the fill', () => {
  it('the worked example: chosen at 74.726616 shares, filled at 74.726616 shares, on the same figures', () => {
    const { choice, fill } = morning();
    expect(fill.at).toBe('fill');
    expect(fill.money).toEqual({ answer: 'sized', reasons: [] });
    expect(fill.size).toEqual(choice.size);
    expect(fill.size).toMatchObject({ shares: 74.726616, microShares: 74_726_616, usd: 7510.05 });
    // the price paid is worked on the fill's own price, which here is the signal close
    expect(fill.entry).toEqual({ price: 100.5004, mark: 100.4, basis: 'fill_price', session: ENTRY, costFraction: 0.001 });
    expect(choice.entry).toEqual({ ...fill.entry, basis: 'signal_close' });
    expect(fill.stop).toEqual(choice.stop);
    expect(fill.target).toEqual(choice.target);
    expect(fill.perShare).toEqual(choice.perShare);
    expect(fill.option).toEqual(choice.option);
    expect(fill.stated).toEqual(choice.stated);
    // every limit of the choice gives the same ceiling: the cash the plan reserved is given back before the floor
    expect(fill.limits.filter(both)).toEqual(choice.limits.filter(both));
    // and the fill's own: one share in a hundred of the opening half hour, the size chosen, and what the plan reserved
    const fillOnly = (id, shares, usd, microShares, more = {}) => ({ id, role: 'limit', appliesAt: 'fill', shares, usd, limitUsd: null, usedUsd: null, roomUsd: null, perShareUsd: null, microShares, ...more });
    expect(limitOf(fill, 'opening_volume')).toEqual(fillOnly('opening_volume', 50000, 5025020, 50_000_000_000)); // 5,000,000 ÷ 100, at 100.5004
    expect(limitOf(fill, 'chosen_size')).toEqual(fillOnly('chosen_size', 74.726616, 7510.05, 74_726_616));
    // THE PLAN'S OWN RESERVATIONS, each over what a share takes of it this morning, which is what it took last night.
    // The cash: 7,510.06 was claimed (the shares at 100.5004, rounded UP to the cent), so it alone would buy a hair more
    expect(limitOf(fill, 'reserved_cash')).toEqual(fillOnly('reserved_cash', 74.726667, 7510.06, 74_726_667, { limitUsd: 7510.06, perShareUsd: 100.5004 }));
    // the exposure, the planned loss and the stressed loss: each is the chosen shares times what a share took, so each gives the chosen shares back
    expect(limitOf(fill, 'reserved_exposure')).toEqual(fillOnly('reserved_exposure', 74.726616, 7510.05, 74_726_616, { limitUsd: 7510.05, perShareUsd: 100.5004 }));
    expect(limitOf(fill, 'reserved_planned_loss')).toEqual(fillOnly('reserved_planned_loss', 74.726616, 7510.05, 74_726_616, { limitUsd: 666.67, perShareUsd: fill.perShare.usd }));
    expect(limitOf(fill, 'reserved_stressed_loss')).toMatchObject({ shares: 74.726616, microShares: 74_726_616, limitUsd: 666.67 });
    expect(fill.limits.map((l) => l.id)).toEqual(LIMIT_ORDER);
    // the limit named is the one the choice named; the chosen size ties with it, and so do the three reservations
    // that give the chosen shares back: all are listed
    expect([choice.binding, choice.bindingAll]).toEqual(['budget', ['budget']]);
    expect([fill.binding, fill.bindingAll]).toEqual(['budget', ['budget', ...AT_THE_CHOSEN_SIZE]]);
    // what the fill read: the plan as chosen (its window, and the version of the rule that chose it), and the book as valued that morning
    expect(fill.plan).toEqual({ option: 'standard', shares: 74.726616, microShares: 74_726_616, reservedUsd: 7510.06, entrySession: ENTRY, window: '0900_central', version: 'trade-sizing/v0.6-provisional' });
    expect(choice.plan).toBeNull();
    expect(fill.inputs.fill).toEqual({ window: '0900_central', session: ENTRY, price: 100.4, openingVolumeShares: 5_000_000 });
    expect(choice.inputs.fill).toBeNull();
    expect(fill.inputs.book).toEqual({ equityUsd: 100000, freeCashUsd: 92489.94, marksSession: ENTRY, positions: 1 });
    expect(Object.keys(fill)).toEqual(Object.keys(choice));
  });

  // Astra's cases and boundaries, each on a price paid of 100.20 (close 100, cost 0.20%)
  it.each([
    ['a stop 8.1337% under the price paid (Follow it only)', 92.05, 120, 'follow_only'],
    ['a stop 3.0938% under it, too close on the close (sized)', 97.1, 120, 'sized'],
    ['a target 4.80 away against 5.20 of risk (Follow it only)', 95, 105, 'follow_only'],
    ['a stop exactly 8% under it (sized)', 92.184, 120, 'sized'],
    ['a stop exactly 3% under it (sized)', 97.194, 120, 'sized'],
    ['a target exactly as far as the stop (sized)', 95, 105.4, 'sized'],
    // (a range of 0.10, so that the low this stop is worked out from sits under the close, as the scan would have it)
    ['a target the cost carries the price past (Follow it only)', 99.95, 100.1, 'follow_only', 0.1],
  ])('%s: the band and the target answer the same at the fill', (_name, stop, target, answer, atr) => {
    const input = paidEdgeInput({ stop, target, atr });
    const choice = sizeTradeOf(input);
    expect(choice.money.answer).toBe(answer);
    // a setup the choice refused has no plan: a record is written by hand so the fill can be asked the same question
    const { fill } = morning(input, { plan: plannedPositionOf(choice) ?? planByHand(input) });
    expect(fill.entry).toEqual({ ...choice.entry, basis: 'fill_price' });
    expect(fill.entry.price).toBe(100.2);
    expect(fill.stop).toEqual(choice.stop);
    expect(fill.target).toEqual(choice.target);
    expect(fill.money).toEqual(choice.money);
    if (answer === 'sized') expect(fill.size).toEqual(choice.size);
    else expect(fill.size).toBeNull();
  });

  it('over the made-up cases: every plan chosen fills at its chosen size when nothing changed overnight', () => {
    let filled = 0;
    let toTheCent = 0;
    for (const x of madeUpInputs(SEED, CASES)) {
      const choice = sizeTradeOf(x);
      if (choice.money.answer !== 'sized') continue;
      const plan = plannedPositionOf(choice);
      // (an opening half hour so busy that the plan's part of its 1% holds nothing down, whoever shares it)
      const fill = fillTradeOf({ ...planAtFill(x, { window: FILL_WINDOW, openingShares: 1e9 }), book: reserved(x.book, plan) });
      expect(fill.money, x.setup.id).toEqual({ answer: 'sized', reasons: [] });
      expect(fill.size).toEqual(choice.size);
      expect([fill.stop, fill.target, fill.perShare, fill.stated]).toEqual([choice.stop, choice.target, choice.perShare, choice.stated]);
      expect(fill.limits.filter(both)).toEqual(choice.limits.filter(both));
      expect(fill.binding).toBe(choice.binding);
      // The chosen size ties with the choice's limit, and so does each reservation that gives the chosen shares back.
      // The cash's does only where the claim, rounded up to the cent, buys not one micro-share more.
      const cashTies = limitOf(fill, 'reserved_cash').microShares === choice.size.microShares;
      expect(limitOf(fill, 'reserved_cash').microShares).toBeGreaterThanOrEqual(choice.size.microShares);
      expect(fill.bindingAll, x.setup.id).toEqual([...choice.bindingAll, 'chosen_size', ...(cashTies ? ['reserved_cash'] : []), ...AT_THE_CHOSEN_SIZE.slice(1)]);
      if (cashTies) toTheCent += 1;
      filled += 1;
    }
    // 402 of the 600 are sized at the choice (412 before the stock's other plans of the same window were taken off its
    // daily volume: ten made-up books hold such a plan larger than the stock's whole 0.1%)
    expect(filled).toBe(402);
    expect(toTheCent).toBeGreaterThan(20);
  });
});

describe('the exact boundaries on the price paid, at the fill', () => {
  // close 100 and cost 0.20%, so the choice pays 100.20; the fill's own price then moves the price paid
  const at = (stop, target, price) => morning(paidEdgeInput({ stop, target }), { price });

  it('exactly 8%: a fill at 100.50 pays 100.701, and a stop of 92.64492 is exactly 8% under it: it fills, and the book is handed 0.08', () => {
    const { choice, fill } = at(92.64492, 120, 100.5);
    expect(choice).toMatchObject({ money: { answer: 'sized' }, stop: { side: 'inside', tie: null } }); // 7.54% under 100.20 the night before
    expect(fill.entry).toEqual({ price: 100.701, mark: 100.5, basis: 'fill_price', session: ENTRY, costFraction: 0.002 });
    expect(fill.money).toEqual({ answer: 'sized', reasons: [] });
    expect(fill.stop).toMatchObject({ basis: 'price_paid', side: 'inside', forBook: 0.08, tie: { at: ['band_max'] } });
    expect(fill.stop.distance).toBeCloseTo(0.08, 12);
    // the record it opens carries the setup's own stop to the digit, never one worked back from the distance handed to
    // the book. Astra's case: a fill at 100.00 pays 100.20 and the stop is 92.184; 100.20 × 0.92 in floating point is
    // 92.18400000000001
    const astra = at(92.184, 120, 100).fill;
    expect(astra.stop).toMatchObject({ forBook: 0.08, tie: { at: ['band_max'] } });
    expect(filledPositionOf(astra).stop).toBe(92.184);
    // one cent more on the fill's price pays 100.71102, and the stop is 8.0092% under it
    const past = at(92.64492, 120, 100.51).fill;
    expect(past.money.reasons).toHaveLength(1);
    expect(past.money.reasons[0]).toMatchObject({ code: 'stop_too_far', input: 'entry.price', basis: 'price_paid', price: 100.71102, bound: 0.08 });
    expect(past.money.reasons[0].distance).toBeCloseTo(0.080092, 6);
    expect(past.size).toBeNull();
  });

  it('exactly 3%: a fill at 99.50 pays 99.699, and a stop of 96.70803 is exactly 3% under it: it fills, and the book is handed 0.03', () => {
    const { choice, fill } = at(96.70803, 120, 99.5);
    expect(choice.money.answer).toBe('sized'); // 3.485% under 100.20 the night before
    expect(fill.entry.price).toBe(99.699);
    expect(fill.money).toEqual({ answer: 'sized', reasons: [] });
    expect(fill.stop).toMatchObject({ side: 'inside', forBook: 0.03, tie: { at: ['band_min'] } });
    expect(fill.stop.distance).toBeCloseTo(0.03, 12);
    // one cent less pays 99.68898, and the stop is 2.9903% under it
    const past = at(96.70803, 120, 99.49).fill;
    expect(past.money.reasons).toHaveLength(1);
    expect(past.money.reasons[0]).toMatchObject({ code: 'stop_too_close', input: 'entry.price', basis: 'price_paid', price: 99.68898, bound: 0.03 });
    expect(past.money.reasons[0].distance).toBeCloseTo(0.029903, 6);
  });

  it('the target exactly as far as the stop: a fill at 100.50 pays 100.701, 5.701 above a stop of 95 and 5.701 under a target of 106.402: it fills', () => {
    const { fill } = at(95, 106.402, 100.5);
    expect(fill.target).toEqual({ price: 106.402, basis: 'price_paid', check: 'passed', reward: 5.701, risk: 5.701, tie: { at: ['one_to_one'], agrees: true }, scan: 'passed' });
    expect(fill.money).toEqual({ answer: 'sized', reasons: [] });
    // one cent more: 5.69098 of reward against 5.71102 of risk
    expect(at(95, 106.402, 100.51).fill.money.reasons).toEqual([{ code: 'target_nearer_than_stop', input: 'entry.price', basis: 'price_paid', price: 100.71102, distance: 5.69098, bound: 5.71102 }]);
  });

  it('the order: a price paid at or above the target, or at or under the stop, takes no money, and each is said once', () => {
    // a fill at 106.20 pays 106.4124, a cent past the target of 106.402 (and 10.7% above the stop)
    const above = at(95, 106.402, 106.2).fill;
    expect(above.money.reasons).toEqual([
      { code: 'price_at_or_above_target', input: 'entry.price', basis: 'price_paid', price: 106.4124, distance: -0.0104, bound: 0 },
      { code: 'stop_too_far', input: 'entry.price', basis: 'price_paid', price: 106.4124, distance: (106.4124 - 95) / 106.4124, bound: 0.08 },
    ]);
    // a fill at 94.80 pays 94.9896, a cent under the stop of 95: no loss of a share is worked out for it
    const under = at(95, 106.402, 94.8).fill;
    expect(codesOf(under)).toEqual(['price_at_or_below_stop', 'stop_too_close']);
    expect(under.money.reasons[0]).toEqual({ code: 'price_at_or_below_stop', input: 'entry.price', basis: 'price_paid', price: 94.9896, distance: -0.0104, bound: 0 });
    expect(under.perShare).toBeNull();
    expect(under.target).toMatchObject({ check: 'failed', scan: 'passed' });
    // the scan's own answers on the signal close stay what they were
    for (const fill of [above, under]) expect(fill.stop.scan).toEqual({ side: 'inside', distance: 0.05, tie: null });
  });
});

describe('a size is only ever reduced at the fill, never raised', () => {
  it('a lower price: the budget alone would buy more shares, and the fill stays at the chosen size', () => {
    const { choice, fill } = morning(sizingInput(), { price: 99.9 });
    expect(fill.entry.price).toBe(99.9999);
    expect(limitOf(fill, 'budget').microShares).toBeGreaterThan(choice.size.microShares); // a share now plans to lose 8.41, not 8.92
    expect(fill.size).toMatchObject({ shares: 74.726616, microShares: 74_726_616 });
    expect([fill.binding, fill.bindingAll]).toEqual(['chosen_size', ['chosen_size']]);
  });

  it('a higher price: a share plans to lose more, so the planned loss the plan reserved buys fewer: 64.398313 shares at a fill of 101.80 (the budget alone: 64.398314)', () => {
    const { fill, plan } = morning(sizingInput(), { price: 101.8 });
    expect(fill.entry.price).toBe(101.9018);
    // 5.1559 to the stop + 3.0564 of range + 2.038036 for the worst fall + 0.1019018 to sell
    expect(fill.perShare.usd).toBeCloseTo(10.3522378, 10);
    // THE BUDGET, 666.666… to lose, would buy 64.398314 shares, and v0.3 filled that. But the plan did not reserve the
    // whole budget: its 74.726616 shares, rounded down, planned to lose 666.666657…, and the fill is held to THAT
    // (Astra, 24 Dec 2026, question 1): one micro-share fewer
    expect(limitOf(fill, 'budget').microShares).toBe(64_398_314);
    expect(BigInt(limitOf(fill, 'budget').microShares)).toBe(microWithin(times(whole(100_000), whole(2, 300)), ratio(fill.perShare.usd)));
    expect(fill.size).toMatchObject({ shares: 64.398313, microShares: 64_398_313, plannedLossUsd: 666.67 });
    expect(BigInt(fill.size.microShares)).toBe(microWithin(times(ratio(plan.shares), ratio(plan.plannedLossPerShare)), ratio(fill.perShare.usd)));
    // the answer says which reservation cut the fill; the stressed loss, the same dollars a share here, ties with it
    expect([fill.binding, fill.bindingAll]).toEqual(['reserved_planned_loss', ['reserved_planned_loss', 'reserved_stressed_loss']]);
  });

  it('a fill exactly at the stop is at it: no money, and the risk is shown as the nothing it is', () => {
    // no cost, close 100, stop 95, target 120: a fill at 95.00 pays 95.00
    const { fill } = morning(roundInput(), { price: 95 });
    expect(fill.money.reasons).toEqual([
      { code: 'price_at_or_below_stop', input: 'entry.price', basis: 'price_paid', price: 95, distance: 0, bound: 0 },
      { code: 'stop_too_close', input: 'entry.price', basis: 'price_paid', price: 95, distance: 0, bound: 0.03 },
    ]);
    expect(fill.target).toEqual({ price: 120, basis: 'price_paid', check: 'failed', reward: 25, risk: 0, tie: { at: ['stop'], agrees: true }, scan: 'passed' });
    // a cent under it is under it; and a target exactly as far above the price paid as the stop is below it is a tie
    // that check passes (the band, 11.6% away, is what refuses that fill)
    expect(morning(roundInput(), { price: 94.99 }).fill.target).toMatchObject({ check: 'failed', reward: 25.01, risk: -0.01, tie: null });
    const level = morning(roundInput(), { price: 107.5 }).fill;
    expect(level.target).toMatchObject({ check: 'passed', reward: 12.5, risk: 12.5, tie: { at: ['one_to_one'], agrees: true } });
    expect(codesOf(level)).toEqual(['stop_too_far']);
    // A STOP STORED A LAST DIGIT FROM THE EXACT ONE. The pullback's rule works this stop out as 10.198933505 less a
    // quarter of 0.1411, which is 10.163658505 exactly, and stores the nearest number under it. A fill that pays
    // 10.163658505 is AT the stop by the exact check, though the two stored numbers differ: the risk and the distance
    // shown are the nothing they exactly are, not the last digit between the two (which no reason may show as a risk).
    const digit = onLevels(sizingInput(), { close: 10.6879, low: 10.198933505, atr: 0.1411, target: 11.233517295 });
    digit.cost = roundInput().cost;
    expect(digit.setup.levels.stop).toBe(10.163658504999999);
    expect(10.163658505 - digit.setup.levels.stop).toBeGreaterThan(0);
    const atIt = morning(digit, { price: 10.163658505 });
    expect(atIt.choice.money.answer).toBe('sized');
    expect(atIt.fill.money.reasons).toEqual([
      { code: 'price_at_or_below_stop', input: 'entry.price', basis: 'price_paid', price: 10.163658505, distance: 0, bound: 0 },
      { code: 'stop_too_close', input: 'entry.price', basis: 'price_paid', price: 10.163658505, distance: 0, bound: 0.03 },
    ]);
    expect(atIt.fill.target).toEqual({ price: 11.233517295, basis: 'price_paid', check: 'failed', reward: 1.06985879, risk: 0, tie: { at: ['stop'], agrees: false }, scan: 'passed' });
    expect(atIt.fill.stop).toMatchObject({ price: 10.163658504999999, distance: 0, side: 'below', forBook: null });
  });

  it('the price paid is the actual one, to its last digit: a fill at 100.4567 pays 100.5571567, not a price cut to the cent', () => {
    const { fill } = morning(sizingInput(), { price: 100.4567 });
    expect(fill.entry).toEqual({ price: 100.5571567, mark: 100.4567, basis: 'fill_price', session: ENTRY, costFraction: 0.001 });
    expect(fill.inputs.fill.price).toBe(100.4567);
    // 3.8112567 to the stop + 3.0564 + 2.011143134 for the worst fall + 0.1005571567 to sell
    expect(fill.perShare.parts.toStop).toBeCloseTo(3.8112567, 10);
    expect(fill.perShare.usd).toBeCloseTo(8.9793569907, 10);
    expect(filledPositionOf(fill)).toMatchObject({ price: 100.4567, pricePaid: 100.5571567 });
  });

  it('A1: the budget is a share of equity as marked at the fill: a book worth less buys less, a book worth more buys no more than was chosen', () => {
    const marked = (equityCents) => morning(sizingInput(), { change: (asked) => { asked.book.equityCents = equityCents; asked.book.freeCashCents = equityCents - 751_006; } }).fill;
    const less = marked(9_000_000);
    expect(less.option.budgetUsd).toBe(600);
    expect(less.size.shares).toBe(67.253955); // 600 ÷ 8.9214084
    expect(less.binding).toBe('budget');
    const more = marked(11_000_000);
    expect(more.option.budgetUsd).toBe(733.33);
    expect(limitOf(more, 'budget').shares).toBeGreaterThan(82);
    expect(more.size.shares).toBe(74.726616);
    expect(more.binding).toBe('chosen_size');
  });

  it('room freed that morning is not handed out again: a plan cut by the planned-risk limit stays cut when a position has gone', () => {
    const input = sizingInput();
    input.book = bookBeside({ standard: 4 });
    const { choice, plan, fill } = morning(input);
    expect(choice).toMatchObject({ binding: 'planned_risk', size: { shares: 37.366297 } });
    expect(fill.size.shares).toBe(37.366297);
    // one of the four positions was closed overnight: 666.66 of planned risk is free again
    const freed = morning(input, { book: (() => { const book = reserved(input.book, plan); book.positions.shift(); book.freeCashCents += 750_000; return book; })() }).fill;
    expect(limitOf(freed, 'planned_risk')).toMatchObject({ usedUsd: 1999.98, roomUsd: 1000.02 });
    expect(limitOf(freed, 'budget').shares).toBe(74.726616); // the budget would allow the whole standard size now
    expect(freed.size.shares).toBe(37.366297);
    expect([freed.binding, freed.bindingAll]).toEqual(['chosen_size', AT_THE_CHOSEN_SIZE]);
  });

  it('the opening half hour: the fill takes at most one share in a hundred of those traded, and that may only reduce', () => {
    const withOpening = (openingShares) => morning(sizingInput(), { openingShares }).fill;
    // 7,472 shares traded: 74.72 may be taken, under the 74.726616 chosen; 7,473: 74.73, over it
    expect(withOpening(7472)).toMatchObject({ money: { answer: 'sized' }, size: { shares: 74.72 }, binding: 'opening_volume', bindingAll: ['opening_volume'] });
    expect(withOpening(7473)).toMatchObject({ size: { shares: 74.726616 }, binding: 'budget', bindingAll: ['budget', ...AT_THE_CHOSEN_SIZE] });
    expect(limitOf(withOpening(7473), 'opening_volume')).toMatchObject({ shares: 74.73, microShares: 74_730_000 });
    // a count of shares with a fraction is taken as it is, and rounded down once: 123.456 ÷ 100 = 1.23456
    expect(withOpening(123.456).size).toMatchObject({ shares: 1.23456, microShares: 1_234_560 });
    expect(withOpening(123.45678912).size.microShares).toBe(1_234_567);
    // however much traded, the fill is never above the chosen size
    for (const openingShares of [1e7, 1e9, 1e12]) expect(withOpening(openingShares).size.shares, String(openingShares)).toBe(74.726616);
    // the ceiling is shown in dollars at the price paid (74.73 × 100.5004); one past what a number holds exactly (ten
    // thousand million shares, and a count no price could ever reach) holds nothing down, and shows no dollars and no count
    expect(limitOf(withOpening(7473), 'opening_volume').usd).toBe(7510.39);
    expect(limitOf(withOpening(1e12), 'opening_volume')).toMatchObject({ shares: 1e10, usd: null, microShares: null });
    expect(limitOf(withOpening(1e308), 'opening_volume')).toMatchObject({ shares: 1e306, usd: null, microShares: null });
    expect(withOpening(1e308)).toMatchObject({ money: { answer: 'sized' }, size: { shares: 74.726616 } });
    // nothing traded, or too little for the book's smallest leg: no room, naming the limit
    for (const openingShares of [0, 0.00004, 0.9]) {
      expect(withOpening(openingShares).money, String(openingShares)).toEqual({ answer: 'follow_only', reasons: [{ code: 'no_room', limit: 'opening_volume', limits: ['opening_volume'] }] });
    }
    expect(withOpening(1).size).toMatchObject({ shares: 0.01, usd: 1.01 }); // one cent over the smallest leg
  });

  it('ruling 5: opening volume unknown at the fill is no fill, said with why', () => {
    const withVolume = (openingVolume) => morning(sizingInput(), { change: (asked) => { asked.fill.openingVolume = openingVolume; } }).fill;
    const unknown = (because) => ({ answer: 'follow_only', reasons: [{ code: 'opening_volume_unknown', input: 'fill.openingVolume', because }] });
    expect(withVolume({ ok: false, reason: 'no_trades_before_0930' }).money).toEqual(unknown('no_trades_before_0930'));
    for (const volume of [undefined, null, {}, 7, 'plenty', { ok: true }, { ok: true, value: NaN }, { ok: true, value: -1 }, { ok: true, value: '5000' }, { ok: true, value: Infinity }, { ok: 'yes', value: 5000 }, { value: 5000 }, { ok: false }, { ok: false, reason: '' }, { ok: false, reason: 7 }]) {
      const fill = withVolume(volume);
      expect(fill.money, JSON.stringify(volume)).toEqual(unknown('volume_missing'));
      expect([fill.size, fill.limits, fill.inputs.fill.openingVolumeShares]).toEqual([null, null, null]);
    }
    // the caller's own word for why is passed on whenever the reading is not known, whatever else it says
    expect(withVolume({ ok: true, value: NaN, reason: 'halted' }).money).toEqual(unknown('halted'));
  });

  it('a reading of the opening half hour says whose it is: one of another session, or one that does not say, is not this morning\'s', () => {
    const withVolume = (openingVolume, change = () => {}) => morning(sizingInput(), { change: (asked) => { asked.fill.openingVolume = openingVolume; change(asked); } }).fill;
    for (const session of [undefined, null, SIGNAL, NIGHT_BEFORE, DUE, '2026-06-12', '2026-06-31', 20260611, 'this morning']) {
      const fill = withVolume({ ok: true, value: 5000, session });
      expect(fill.money, String(session)).toEqual({ answer: 'follow_only', reasons: [{ code: 'opening_volume_unknown', input: 'fill.openingVolume', because: 'another_session' }] });
      expect([fill.size, fill.limits, fill.inputs.fill.openingVolumeShares]).toEqual([null, null, null]);
    }
    // the entry session's own reading is taken: 5,000 shares traded, 50 may be filled
    expect(withVolume({ ok: true, value: 5000, session: ENTRY })).toMatchObject({ money: { answer: 'sized' }, size: { shares: 50 }, inputs: { fill: { openingVolumeShares: 5000 } } });
    // it is held against the PLAN'S entry session, not against whatever session the fill says: a fill on another session
    // is refused for that, and a reading of the entry session is not also called another's
    expect(codesOf(withVolume({ ok: true, value: 5000, session: ENTRY }, (asked) => { asked.fill.session = DUE; }))).toEqual(['fill_unreadable']);
    expect(codesOf(withVolume({ ok: true, value: 5000, session: DUE }, (asked) => { asked.fill.session = DUE; }))).toEqual(['fill_unreadable', 'opening_volume_unknown']);
    // with no schedule to hold it against, the schedule is the reason said
    expect(codesOf(withVolume({ ok: true, value: 5000, session: DUE }, (asked) => { asked.setup = { ...asked.setup, entrySession: null }; }))).toEqual(['schedule_unknown', 'book_marks_stale']);
  });
});

describe('the book at the fill: valued again, the plan\'s own reservation replaced and never counted twice', () => {
  it('the plan\'s own record is in no sum: beside two other positions, only theirs are counted, and its cash is given back', () => {
    const input = sizingInput();
    input.book = bookBeside({ standard: 2 });
    const { choice, plan, fill } = morning(input);
    expect(fill.inputs.book).toEqual({ equityUsd: 100000, freeCashUsd: 77489.94, marksSession: ENTRY, positions: 3 }); // 85,000 less the 7,510.06 reserved
    expect(limitOf(fill, 'planned_risk')).toMatchObject({ usedUsd: 1333.32, roomUsd: 1666.68 });
    expect(limitOf(fill, 'stop_distance')).toMatchObject({ usedUsd: 600 });
    expect(limitOf(fill, 'joint_stressed_loss')).toMatchObject({ usedUsd: 1333.32 });
    expect(limitOf(fill, 'single_position')).toMatchObject({ usedUsd: 0, roomUsd: 20000 });
    expect(limitOf(fill, 'cash_kept_free')).toMatchObject({ limitUsd: 75000 }); // 77,489.94 + 7,510.06 less the 10,000 kept
    expect(fill.limits.filter(both)).toEqual(choice.limits.filter(both));
    expect(fill.size).toEqual(choice.size);
    // counted twice, the same record under another name would use 666.67 more of the planned risk and 7,510.05 of the stock's 20%
    const twice = morning(input, { book: (() => { const book = reserved(input.book, plan); book.positions.push({ ...plan, id: `${SIGNAL}_FIXT_dv1` }); return book; })() }).fill;
    expect(limitOf(twice, 'planned_risk')).toMatchObject({ usedUsd: 1999.99 });
    expect(limitOf(twice, 'single_position')).toMatchObject({ usedUsd: 7510.05 });
  });

  it('every other chosen plan stays reserved in full: its planned figures are counted whatever its own fill does this morning', () => {
    const first = sizingInput();
    const other = sizingInput();
    other.setup = setupOf(other.setup.levels, { symbol: 'OTHR' });
    const planA = plannedPositionOf(sizeTradeOf(first));
    other.book = { ...emptyBook(), freeCashCents: 10_000_000 - planA.reservedCents, positions: [planA] };
    const planB = plannedPositionOf(sizeTradeOf(other));
    const book = { equityCents: 10_000_000, freeCashCents: 10_000_000 - planA.reservedCents - planB.reservedCents, marksSession: ENTRY, positions: [planA, planB] };
    const fillA = fillTradeOf({ ...planAtFill(first, { window: FILL_WINDOW }), book });
    // B is counted at the 74.726616 shares and the 8.9214084 a share it was chosen with: 666.67 of planned risk
    expect(limitOf(fillA, 'planned_risk')).toMatchObject({ usedUsd: 666.67, roomUsd: 2333.33 });
    expect(limitOf(fillA, 'joint_stressed_loss')).toMatchObject({ usedUsd: 666.67 });
    expect(limitOf(fillA, 'cash_kept_free')).toMatchObject({ limitUsd: 82489.94 }); // B's 7,510.06 stays claimed; A's own is given back
    expect(fillA.inputs.book.positions).toBe(2);
    expect(fillA.size.shares).toBe(74.726616);
    // and nothing of B's fill is an input of A's answer: there is nowhere to hand it in
    expect(Object.keys(planAtFill(first, { window: FILL_WINDOW })).sort()).toEqual(['cost', 'fill', 'health', 'prices', 'report', 'setup']);
  });

  it('Astra\'s ruling 3 at the fill: the 20% is for the stock across the book, with the plan\'s own reservation replaced', () => {
    const input = sizingInput();
    input.book = sameStockBook();
    const { choice, plan, fill } = morning(input);
    expect(choice.size.shares).toBe(24.875522);
    // unchanged: 10,000 held and 7,500 chosen by another plan are counted, the plan's own 2,500 is not
    expect(limitOf(fill, 'single_position')).toMatchObject({ limitUsd: 20000, usedUsd: 17500, roomUsd: 2500, shares: 24.875522 });
    expect(fill.size.shares).toBe(24.875522);
    // (the 2,500 the 20% left is whole cents, so the cash claimed buys the chosen shares and not a micro-share more: it ties too)
    expect([fill.binding, fill.bindingAll]).toEqual(['single_position', ['single_position', 'chosen_size', ...RESERVATION_LIMITS]]);
    // the held 100 shares marked again, with the book's equity: an open position counts at its current mark
    const markedAt = (mark) => morning(input, {
      book: (() => {
        const book = reserved(input.book, plan);
        book.positions[0].price = mark;
        book.equityCents += Math.round((mark - 100) * 100) * 100;
        return book;
      })(),
    }).fill;
    // at 110: 20% of 101,000 is 20,200; 11,000 + 7,500 are in the stock; 1,700 is left: 16.915355 shares
    expect(limitOf(markedAt(110), 'single_position')).toMatchObject({ limitUsd: 20200, usedUsd: 18500, roomUsd: 1700, shares: 16.915355 });
    expect(markedAt(110)).toMatchObject({ size: { shares: 16.915355 }, binding: 'single_position' });
    // at 95: 20% of 99,500 is 19,900; 9,500 + 7,500; 2,900 is left, and the fill stays at the size chosen
    expect(limitOf(markedAt(95), 'single_position')).toMatchObject({ limitUsd: 19900, usedUsd: 17000, roomUsd: 2900 });
    expect(markedAt(95)).toMatchObject({ size: { shares: 24.875522 }, binding: 'chosen_size' });
    // at 140 the stock is already past its 20% (14,000 + 7,500 against 20,800): no fill, naming the limit. Nothing is sold.
    const over = markedAt(140);
    expect(limitOf(over, 'single_position')).toMatchObject({ limitUsd: 20800, usedUsd: 21500, roomUsd: -700, shares: 0 });
    expect(over.money).toEqual({ answer: 'follow_only', reasons: [{ code: 'no_room', limit: 'single_position', limits: ['single_position'] }] });
    expect(JSON.stringify(over)).not.toMatch(/sell|sale|reduce/i);
  });

  it('the book is valued on the entry session: one still valued on the signal night is stale', () => {
    for (const marksSession of [SIGNAL, NIGHT_BEFORE, DUE, null, undefined, 20260611]) {
      const { fill } = morning(sizingInput(), { change: (asked) => { asked.book.marksSession = marksSession; } });
      expect(fill.money.reasons, String(marksSession)).toEqual([{ code: 'book_marks_stale', input: 'book.marksSession', marksSession: typeof marksSession === 'string' ? marksSession : null }]);
    }
    // and at the choice the same book, valued on the entry session, is stale the other way
    expect(codesOf(sizeTradeOf({ ...sizingInput(), book: { ...emptyBook(), marksSession: ENTRY } }))).toEqual(['book_marks_stale']);
  });

  it('the book must hold the plan, chosen and not filled, under the setup\'s own name and stock', () => {
    const input = sizingInput();
    const id = input.setup.id;
    const plan = plannedPositionOf(sizeTradeOf(input));
    const withPositions = (positions) => fillTradeOf({ ...planAtFill(input, { window: FILL_WINDOW }), book: { ...emptyBook(), freeCashCents: 10_000_000 - plan.reservedCents, marksSession: ENTRY, positions } });
    // no record of it: the plan was not chosen. Its option is not also called unknown
    for (const positions of [[], [position('OTHR')], [{ ...plan, id: `${id}0` }]]) {
      expect(withPositions(positions).money).toEqual({ answer: 'follow_only', reasons: [{ code: 'plan_not_chosen', input: 'book.positions', id }] });
    }
    // held as an open position, it has been filled already: the refusal of a book that holds this setup's own plan stays
    expect(withPositions([{ ...plan, state: 'open' }]).money).toEqual({ answer: 'follow_only', reasons: [{ code: 'book_holds_this_setup', input: 'book.positions', id }] });
    // both at once: a name used twice is a book that cannot be read, and it is said that the setup is held
    expect(codesOf(withPositions([plan, { ...plan, state: 'open' }]))).toEqual(['book_position_unusable', 'book_holds_this_setup']);
    // a record under the setup's name in another stock is not its plan: the fill is refused, and what cannot be used is named
    expect(withPositions([{ ...plan, symbol: 'OTHR' }]).money.reasons).toEqual([{ code: 'plan_unusable', input: 'book.positions', id, fields: ['symbol'] }]);
    // a record that cannot be read is never skipped: the plan's own by its own reason, another position's as ever
    expect(withPositions([{ ...plan, shares: 0 }]).money.reasons).toEqual([{ code: 'plan_unusable', input: 'book.positions', id, fields: ['shares'] }]);
    expect(withPositions([plan, position('NOSTOP', { stop: null })]).money.reasons).toEqual([{ code: 'book_position_unusable', input: 'book.positions', ids: ['NOSTOP'], unnamed: 0 }]);
    // both at once: each is said, the book's other position first, as the rule lists them
    expect(withPositions([{ ...plan, symbol: 'OTHR' }, position('NOSTOP', { stop: null })]).money.reasons).toEqual([
      { code: 'book_position_unusable', input: 'book.positions', ids: ['NOSTOP'], unnamed: 0 },
      { code: 'plan_unusable', input: 'book.positions', id, fields: ['symbol'] },
    ]);
    expect(withPositions([plan]).money.answer).toBe('sized');
    // held as an open position under an option that is not offered, it is still a setup the book holds: the option of a
    // record that is not the chosen plan is not read
    expect(withPositions([{ ...plan, state: 'open', option: 'high' }]).money).toEqual({ answer: 'follow_only', reasons: [{ code: 'book_holds_this_setup', input: 'book.positions', id }] });
  });

  it('the record must be the one the choice made: a plan is never filled on a stop or a target it was not chosen on', () => {
    const input = sizingInput();
    const id = input.setup.id;
    const plan = plannedPositionOf(sizeTradeOf(input));
    expect(plan).toMatchObject({ stop: 96.7459, target: 108.4, reservedCents: 751_006 });
    // refused by the plan's own reason, with the fields of the record the rule cannot use (Astra, 24 Dec 2026, the
    // fourth confirmation); v0.3 said `book_position_unusable` and named no field
    const notThePlanFor = (...fields) => ({ answer: 'follow_only', reasons: [{ code: 'plan_unusable', input: 'book.positions', id, fields }] });
    // THE SETUP WAS STORED AGAIN ON OTHER LEVELS, under the same name. At a fill of 99.00 the price paid is 99.099: the
    // stop the plan was chosen on is 2.37% under it, too close. A stop moved down to 93.50 would be 5.65% under it and
    // would fill. It does not: the record says which stop the plan was chosen on.
    const filledAt = (setup, price = 99) => fillTradeOf({ ...planAtFill({ ...input, setup }, { window: FILL_WINDOW, price }), book: reserved(input.book, plan) });
    expect(codesOf(filledAt(input.setup))).toEqual(['stop_too_close']);
    const moved = onLevels(sizingInput(), { stop: 93.5, target: 130 }).setup;
    expect(moved.id).toBe(id);
    expect(filledAt(moved).money).toEqual(notThePlanFor('stop', 'target'));
    expect(filledAt(moved).size).toBeNull();
    // the stop alone, or the target alone
    expect(filledAt(onLevels(sizingInput(), { stop: 93.5 }).setup).money).toEqual(notThePlanFor('stop'));
    expect(filledAt(onLevels(sizingInput(), { target: 130 }).setup, 100.4).money).toEqual(notThePlanFor('target'));
    expect(filledAt(input.setup, 100.4).money.answer).toBe('sized');
    // THE RECORD WAS CHANGED. One with no target or no claim, another stop, a claim that is not its shares at its planned
    // price paid: none is the plan the choice made, and each names what is wrong with it
    const withRecord = (fields) => morning(sizingInput(), { change: (asked) => { asked.book.positions[0] = { ...asked.book.positions[0], ...fields }; } }).fill;
    for (const target of [undefined, null, 108.41]) expect(withRecord({ target }).money, String(target)).toEqual(notThePlanFor('target'));
    expect(withRecord({ stop: 96.74 }).money).toEqual(notThePlanFor('stop'));
    for (const reservedCents of [undefined, 751_005, 751_007, 7510.06, '751006']) expect(withRecord({ reservedCents }).money, String(reservedCents)).toEqual(notThePlanFor('reservedCents'));
    // a low plan's record edited to the standard option and twice the shares would fill twice the size chosen: the claim
    // it still carries is not that of twice the shares
    const low = sizingInput();
    low.option = 'low';
    const edited = (fields) => morning(low, { change: (asked) => { asked.book.positions[0] = { ...asked.book.positions[0], ...fields }; } }).fill;
    expect(edited({}).size.shares).toBe(37.363308);
    expect(edited({ option: 'standard' }).size.shares).toBe(37.363308); // the budget is larger, the chosen size is not
    expect(edited({ option: 'standard', shares: 74.726616 }).money).toEqual(notThePlanFor('reservedCents'));
    expect(edited({ shares: 74.726616 }).money).toEqual(notThePlanFor('reservedCents'));
    // and a planned price paid ten times the real one would give back ten times the cash
    expect(edited({ price: 1005.004 }).money).toEqual(notThePlanFor('reservedCents'));
    expect(withRecord({}).money.answer).toBe('sized');
    // every field wrong at once is every field named, in the record's own order; nothing is sized on any of it
    const all = withRecord({ symbol: 'OTHR', shares: 1.2345678, stop: 96.74, target: 108.41, price: null, plannedLossPerShare: 0, allowancePerShare: null, reservedCents: 1.5, entrySession: DUE, window: 'later', version: null });
    expect(all.money).toEqual(notThePlanFor(...PLAN_FIELDS));
    expect(PLAN_FIELDS).toEqual(['symbol', 'shares', 'stop', 'target', 'price', 'plannedLossPerShare', 'allowancePerShare', 'reservedCents', 'entrySession', 'window', 'version']);
    expect([all.size, all.limits, all.plan]).toEqual([null, null, null]);
  });

  it('free cash is part of equity, and so is free cash with the plan\'s own claim given back', () => {
    const withCash = (freeOf) => morning(sizingInput(), { change: (asked) => { asked.book.freeCashCents = freeOf(asked.book); } }).fill;
    const unknown = { answer: 'follow_only', reasons: [{ code: 'book_unknown', input: 'book', because: 'fields', fields: ['freeCashCents'] }] };
    expect(withCash((book) => book.equityCents + 1).money).toEqual(unknown);
    // the plan's 7,510.06 is still reserved: free cash of the whole equity, or of one cent more than the rest, cannot be
    expect(withCash((book) => book.equityCents).money).toEqual(unknown);
    expect(withCash((book) => book.equityCents - 751_006 + 1).money).toEqual(unknown);
    expect(withCash((book) => book.equityCents - 751_006).money.answer).toBe('sized');
    // A book that does not hold the plan gives no claim back, and is held to the same: free cash above the equity is
    // named beside the missing plan.
    const stray = morning(sizingInput(), { change: (asked) => { asked.book.positions = []; asked.book.freeCashCents = asked.book.equityCents + 1; } }).fill;
    expect(codesOf(stray).sort()).toEqual(['book_unknown', 'plan_not_chosen']);
    expect(stray.money.reasons.find((reason) => reason.code === 'book_unknown')).toEqual(unknown.reasons[0]);
  });

  it('the option is the one the plan was chosen with, read from the book\'s record: a fill is never worked on another budget', () => {
    const low = sizingInput();
    low.option = 'low';
    const { choice, fill, asked } = morning(low);
    expect(choice.size.shares).toBe(37.363308);
    expect(fill).toMatchObject({ option: { id: 'low', share: { num: 1, den: 300 }, budgetUsd: 333.33 }, plan: { option: 'low' }, size: { shares: 37.363308 } });
    // an option handed in with the ask is not read
    expect(fillTradeOf({ ...asked, option: 'standard' })).toEqual(fill);
    // a record with no option, or one nobody ruled, is not guessed at
    // (the ask carries an option each time: it is not the one read, even where the record has none)
    const withOption = (option) => morning(sizingInput(), { change: (a) => { a.book.positions[0] = { ...a.book.positions[0], option }; a.option = 'standard'; } }).fill;
    for (const option of [undefined, null, '', 'medium', 'Standard', 'toString', 2]) {
      expect(withOption(option).money, String(option)).toEqual({ answer: 'follow_only', reasons: [{ code: 'option_unknown', input: 'book.positions' }] });
    }
    // and one chosen with an option that is not offered answers as the choice would: locked
    expect(withOption('high').money).toEqual({ answer: 'locked', reasons: [{ code: 'option_locked', option: 'high', because: 'not_offered_in_this_release' }] });
  });
});

describe('asked again at the fill, with what is known then', () => {
  const withChange = (change) => morning(sizingInput(), { change }).fill;

  it('A8 and Astra\'s ruling 2: the report is checked again: one now known inside the exposure refuses the fill', () => {
    const withReport = (report) => withChange((asked) => { asked.report = report; });
    for (const inside of [ENTRY, DUE, SALE]) {
      expect(withReport({ known: true, touches: inside }).money, inside).toEqual({ answer: 'follow_only', reasons: [{ code: 'report_inside_hold', input: 'report.touches', touches: inside, from: ENTRY, through: SALE }] });
    }
    // a stale date (a report already out) and no date at all are stated, and the fill goes on
    for (const report of [{ known: true, touches: NIGHT_BEFORE }, { known: true, touches: SIGNAL }, { known: false }, null]) {
      expect(withReport(report), JSON.stringify(report)).toMatchObject({ money: { answer: 'sized' }, stated: ['report_date_unknown'], size: { shares: 74.726616 } });
    }
    expect(withReport({ known: true, touches: DAY_AFTER_SALE })).toMatchObject({ money: { answer: 'sized' }, stated: [] });
    expect(withReport({ known: true, touches: 'this week' }).money.reasons).toEqual([{ code: 'report_unreadable', input: 'report' }]);
  });

  it('question 8 at the fill: a report date known by the morning must be a trading session too: a Saturday, a Sunday or a holiday refuses the fill as unreadable, wherever it lies', () => {
    // The scan's own schedule: the pullback found on Friday 12 June 2026 enters on Monday the 15th. Nothing was known of
    // a report at the choice; by the morning a date is known
    const input = sizingInput({ signal: '2026-06-12' });
    const entry = input.setup.entrySession;
    expect([input.setup.signalSession, entry, input.setup.saleSessionIfDue]).toEqual(['2026-06-12', '2026-06-15', '2026-07-01']);
    const plan = plannedPositionOf(sizeTradeOf(input));
    expect(plan.entrySession).toBe(entry);
    const at = (report) => morning(input, { plan, session: entry, book: reserved(input.book, plan, { marksSession: entry }), change: (asked) => { asked.report = report; } }).fill;
    const noSession = (touches) => ({ answer: 'follow_only', reasons: [{ code: 'report_unreadable', input: 'report', because: 'not_a_trading_session', touches }] });
    expect(at({ known: false })).toMatchObject({ at: 'fill', money: { answer: 'sized', reasons: [] }, stated: ['report_date_unknown'], size: { shares: 74.726616 } });
    // Saturday the 13th and Sunday the 14th, between the signal night and the entry; Saturday the 20th and the holiday
    // of Friday the 19th, inside the hold (v0.3: `report_inside_hold`); Saturday 4 July, after the sale (v0.3: filled)
    for (const closed of ['2026-06-13', '2026-06-14', '2026-06-19', '2026-06-20', '2026-07-04']) {
      const fill = at({ known: true, touches: closed });
      expect(fill.money, closed).toEqual(noSession(closed));
      expect([fill.at, fill.size, fill.inputs.report, fill.stated], closed).toEqual(['fill', null, null, []]);
    }
    // a date in a year the calendar does not hold cannot be confirmed as a session either
    expect(at({ known: true, touches: '2028-01-03' }).money.reasons).toEqual([{ code: 'report_unreadable', input: 'report', because: 'calendar_does_not_reach', touches: '2028-01-03' }]);
    // the sessions themselves, as ever: the signal night is a report already out, the entry session is inside the
    // hold, the session after the sale is clear
    expect(at({ known: true, touches: '2026-06-12' })).toMatchObject({ money: { answer: 'sized' }, stated: ['report_date_unknown'], size: { shares: 74.726616 } });
    expect(codesOf(at({ known: true, touches: entry }))).toEqual(['report_inside_hold']);
    expect(at({ known: true, touches: '2026-07-02' })).toMatchObject({ money: { answer: 'sized' }, stated: [] });
  });

  it('ct1 takes paper money under the same rule: a chosen plan of the third family is filled like any other, and refused on the price paid at the fill', () => {
    // the scan's own levels for the Contrarian's family: the stop is the low less a quarter of the range, the target the 20-session average
    const input = sizingInput();
    input.setup = setupOf(breakdownLevels({ close: 100.4, low: 97.51, atr: 3.0564, average: 108.4 }), { family: 'ct1', pattern: 'failed_breakdown_reclaim' });
    expect(input.setup.levels).toMatchObject({ rule: 'failed-breakdown-levels/v0.1', stop: 96.7459, target: 108.4 });
    // an unchanged price: the chosen size, on the choice's figures
    const same = morning(input);
    expect(same.fill).toMatchObject({ at: 'fill', money: { answer: 'sized', reasons: [] }, setup: { id: `${SIGNAL}_FIXT_ct1`, family: 'ct1' }, size: { shares: 74.726616 } });
    expect(same.fill.size).toEqual(same.choice.size);
    expect(filledPositionOf(same.fill)).toMatchObject({ id: `${SIGNAL}_FIXT_ct1`, state: 'open', shares: 74.726616, stop: 96.7459, target: 108.4, price: 100.4, pricePaid: 100.5004 });
    // the morning's price is 104.60: the price paid 104.7046 is 3.6954 under the target and 7.9587 over the stop
    const up = morning(input, { price: 104.6 });
    expect(up.fill.money).toEqual({ answer: 'follow_only', reasons: [{ code: 'target_nearer_than_stop', input: 'entry.price', basis: 'price_paid', price: 104.7046, distance: 3.6954, bound: 7.9587 }] });
    expect(up.fill).toMatchObject({ at: 'fill', size: null, entry: { price: 104.7046, mark: 104.6, basis: 'fill_price' }, stop: { side: 'inside' } });
    expect(filledPositionOf(up.fill)).toBeNull();
    // a lower morning: 99.00, the price paid 99.099, 2.3531 over the stop, 2.37% of it: too close
    const down = morning(input, { price: 99 });
    expect(down.fill.money.reasons).toMatchObject([{ code: 'stop_too_close', input: 'entry.price', basis: 'price_paid', price: 99.099, bound: 0.03 }]);
  });

  it('only a reviewed family is filled, on the setup version and the levels rule it was reviewed on: asked again at the fill, whatever the choice answered', () => {
    // A plan chosen and reserved for a setup that, by the morning, is not one of the three as reviewed: v0.3 filled each
    const base = sizingInput();
    const plan = plannedPositionOf(sizeTradeOf(base));
    const filledAs = (setup, record = plan) => fillTradeOf({ ...planAtFill({ ...base, setup }, { window: FILL_WINDOW }), book: reserved(base.book, record) });
    expect(filledAs(base.setup)).toMatchObject({ money: { answer: 'sized' }, size: { shares: 74.726616 } });
    // the scan's record of what made it now names another setup version, or another levels rule
    const scan = base.setup.scan;
    const notAs = (...fields) => [{ code: 'family_not_supported', input: 'setup', family: 'tf1', because: 'not_as_reviewed', fields, setupVersion: 'tf-setup-v1', levelsRule: 'pullback-resume-levels/v0.1' }];
    expect(filledAs({ ...base.setup, scan: { ...scan, ruleSet: { ...scan.ruleSet, setupVersion: 'tf-setup-v2' } } }).money.reasons).toEqual(notAs('scan.ruleSet.setupVersion'));
    expect(filledAs({ ...base.setup, scan: { ...scan, levelsRule: 'pullback-resume-levels/v0.2' } }).money.reasons).toEqual(notAs('scan.levelsRule'));
    expect(filledAs({ ...base.setup, scan: null }).money.reasons).toEqual(notAs('scan.ruleSet.setupVersion', 'scan.levelsRule'));
    // A MADE-UP FAMILY, and A CT1 ID ON TREND FOLLOWER LEVELS, each with a plan in the book under its own name
    for (const [family, reason] of [
      ['zzz', { code: 'family_not_supported', input: 'setup.id', family: 'zzz', because: 'family_not_reviewed' }],
      ['ct1', { code: 'family_not_supported', input: 'setup', family: 'ct1', because: 'not_as_reviewed', fields: ['scan.ruleSet.setupVersion', 'scan.levelsRule', 'levels.rule'], setupVersion: 'ct-setup-v1', levelsRule: 'failed-breakdown-levels/v0.1' }],
    ]) {
      const id = `${SIGNAL}_FIXT_${family}`;
      const fill = filledAs({ ...base.setup, id }, { ...plan, id });
      expect(fill.money, family).toEqual({ answer: 'follow_only', reasons: [reason] });
      expect([fill.at, fill.size, fill.limits], family).toEqual(['fill', null, null]);
      expect(filledPositionOf(fill)).toBeNull();
    }
    // A $125 TARGET BESIDE A $108.40 AVERAGE: a ct1 record whose target is not its rule's, with a plan chosen on that target
    const ct1 = sizingInput();
    ct1.setup = setupOf(breakdownLevels({ close: 100.4, low: 97.51, atr: 3.0564, average: 108.4 }), { family: 'ct1', pattern: 'failed_breakdown_reclaim' });
    const ct1Plan = plannedPositionOf(sizeTradeOf(ct1));
    const far = { ...ct1.setup, levels: { ...ct1.setup.levels, target: 125 } };
    const crossed = fillTradeOf({ ...planAtFill({ ...ct1, setup: far }, { window: FILL_WINDOW }), book: reserved(ct1.book, { ...ct1Plan, target: 125 }) });
    expect(crossed.money).toEqual({ answer: 'follow_only', reasons: [{ code: 'levels_unusable', input: 'setup.levels', fields: ['target'] }] });
    expect(crossed.size).toBeNull();
    // the second family, made by the scan's own function, is filled as the first is
    const dv1 = sizingInput();
    dv1.setup = setupOf(averageLevels({ close: 100.4, average: 99.8, atr: 3.0564, high: 108.4 }), { family: 'dv1' });
    expect(morning(dv1).fill).toMatchObject({ money: { answer: 'sized', reasons: [] }, setup: { family: 'dv1' } });
  });

  it('a plan chosen under an earlier version is filled by the rule of today, and the two versions are kept apart (Astra, 24 Dec 2026, the fourth confirmation)', () => {
    // "A version change alone never cancels a choice. Preserve the choice version and the fill version separately."
    const base = sizingInput();
    const plan = plannedPositionOf(sizeTradeOf(base));
    expect(plan.version).toBe(TRADE_SIZING_VERSION);
    const filledFrom = (record, at = {}) => fillTradeOf({ ...planAtFill(base, { window: FILL_WINDOW, ...at }), book: reserved(base.book, record) });
    const today = filledFrom(plan, { price: 101.8 });
    expect(today).toMatchObject({ money: { answer: 'sized' }, size: { shares: 64.398313 }, plan: { version: TRADE_SIZING_VERSION } });
    for (const earlier of ['trade-sizing/v0.3-provisional', 'trade-sizing/v0.2-provisional', 'a-rule-of-another-name/v9']) {
      const fill = filledFrom({ ...plan, version: earlier }, { price: 101.8 });
      // filled, and the same fill as the plan of today's version: the option, the stop, the target, the shares and the
      // claims it was chosen with are the record's own, whatever rule wrote it
      expect(fill.money, earlier).toEqual({ answer: 'sized', reasons: [] });
      expect(fill.size).toEqual(today.size);
      expect([fill.binding, fill.bindingAll, fill.limits]).toEqual([today.binding, today.bindingAll, today.limits]);
      // the answer is the fill's, by the rule of today; the plan it shows says which rule chose it
      expect(fill.version).toBe(TRADE_SIZING_VERSION);
      expect(fill.plan).toEqual({ ...today.plan, version: earlier });
      expect(fill.plan.version).not.toBe(fill.version);
      // and the position it opens keeps both, each under its own name
      expect(filledPositionOf(fill)).toEqual({ ...filledPositionOf(today), choiceVersion: earlier, fillVersion: TRADE_SIZING_VERSION });
    }
    // a record that does not say which rule chose it cannot be read faithfully: refused, with the field named
    for (const version of [undefined, null, '', 4, {}]) {
      const fill = filledFrom({ ...plan, version });
      expect(fill.money, String(version)).toEqual({ answer: 'follow_only', reasons: [{ code: 'plan_unusable', input: 'book.positions', id: plan.id, fields: ['version'] }] });
      expect([fill.size, filledPositionOf(fill)]).toEqual([null, null]);
    }
  });

  it('A9: an unknown cost refuses the fill; nothing is filled in', () => {
    const fill = withChange((asked) => { asked.cost = { tier: { capTier: 'unknown', slippageBps: 5, spreadProxyBps: 15 }, known: false }; });
    expect(fill.money).toEqual({ answer: 'follow_only', reasons: [{ code: 'cost_unknown', input: 'cost' }] });
    expect([fill.entry, fill.perShare, fill.size]).toEqual([null, null, null]);
    // a cost tier that changed overnight is the one the price paid is worked on
    expect(withChange((asked) => { asked.cost = { tier: { ...TIERS.small }, known: true }; }).entry).toMatchObject({ price: 100.6008, costFraction: 0.002 });
  });

  it('ruling 9: a plan found strained or broken since the choice takes no money at the fill; a check that is owed is stated', () => {
    expect(codesOf(withChange((asked) => { asked.health = { state: 'strained' }; }))).toEqual(['plan_strained']);
    expect(codesOf(withChange((asked) => { asked.health = { state: 'broken' }; }))).toEqual(['plan_broken']);
    expect(codesOf(withChange((asked) => { asked.health = null; }))).toEqual(['plan_health_unknown']);
    expect(withChange((asked) => { asked.health = { state: 'holding', checkOwed: true }; })).toMatchObject({ money: { answer: 'sized' }, stated: ['plan_check_owed'] });
  });

  it('the setup, the 61 bars and the dollar volume are read again as the choice read them', () => {
    expect(codesOf(withChange((asked) => { asked.prices = { ...asked.prices, fallWindowTrusted: false }; }))).toEqual(['fall_window_not_trusted']);
    expect(codesOf(withChange((asked) => { asked.prices = { ...asked.prices, dollarVolume: null }; }))).toEqual(['daily_volume_unknown']);
    expect(codesOf(withChange((asked) => { asked.prices = null; }))).toEqual(['fall_unknown', 'daily_volume_unknown']);
    expect(withChange((asked) => { asked.setup = { ...asked.setup, closeCheck: { passed: false, failed: ['no_target'], tie: null } }; }).money.reasons).toEqual([{ code: 'no_target', input: 'setup.closeCheck', basis: 'signal_close' }]);
    expect(withChange((asked) => { asked.setup = null; }).money).toEqual({ answer: 'not_asked', reasons: [] });
    expect(withChange((asked) => { asked.setup = 'a setup'; }).money.reasons).toEqual([{ code: 'setup_unreadable', input: 'setup', fields: ['setup'] }]);
  });

  // ASTRA'S REVIEW OF PART 3 (25 Dec 2026), QUESTION 25, "validating its own fill": the setup handed in and the plan's
  // own record are each held to the entry session the id gives, a trading day whose session before is the id's night.
  it('question 25 at its own fill: a record and a setup moved together to a Saturday were filled whole on a book marked for that day (v0.5); now the setup is refused for its schedule and the record by name', () => {
    const FRIDAY = '2026-06-12';
    const SATURDAY = '2026-06-13';
    const MONDAY = '2026-06-15';
    const input = sizingInput({ signal: FRIDAY });
    const plan = plannedPositionOf(sizeTradeOf(input));
    expect(plan).toMatchObject({ id: `${FRIDAY}_FIXT_tf1`, shares: 74.726616, entrySession: MONDAY });
    const fillOn = (session, { setup = input.setup, record = plan } = {}) => fillTradeOf({ ...planAtFill({ ...input, setup }, { window: WINDOW, session }), book: reserved(input.book, record, { marksSession: session }) });
    // THE CONTROL: Friday night's plan fills on Monday the 15th, whole
    expect(fillOn(MONDAY)).toMatchObject({ money: { answer: 'sized', reasons: [] }, size: { shares: 74.726616 }, plan: { entrySession: MONDAY } });
    // THE RECORD ALONE MOVED: it is not the setup's, and not its id's
    for (const date of [SATURDAY, '2026-06-14', '2026-06-16', FRIDAY, '2028-01-03']) {
      expect(fillOn(MONDAY, { record: { ...plan, entrySession: date } }).money.reasons, date).toEqual([{ code: 'plan_unusable', input: 'book.positions', id: plan.id, fields: ['entrySession'] }]);
    }
    // THE RECORD AND THE SETUP MOVED TOGETHER, the book marked for that day and the fill handed in for it. The setup's
    // schedule is refused (so the book has no session to be valued on), AND THE RECORD IS REFUSED BY NAME, held to its id
    for (const [date, because] of [[SATURDAY, 'not_a_trading_session'], ['2026-06-14', 'not_a_trading_session'], ['2026-06-16', 'not_the_session_after_the_ids_night']]) {
      const both = fillOn(date, { setup: { ...input.setup, entrySession: date }, record: { ...plan, entrySession: date } });
      expect([both.size, both.plan], date).toEqual([null, null]);
      expect(both.money.reasons, date).toEqual([
        { code: 'schedule_unknown', input: 'setup.entrySession', because, entrySession: date, night: FRIDAY },
        { code: 'book_marks_stale', input: 'book.marksSession', marksSession: date },
        { code: 'plan_unusable', input: 'book.positions', id: plan.id, fields: ['entrySession'] },
      ]);
    }
    // THE SETUP ALONE MOVED: its schedule is refused; the record, which is on its id's session, is not named
    const setupOnly = fillOn(MONDAY, { setup: { ...input.setup, entrySession: SATURDAY } });
    expect(codesOf(setupOnly)).toEqual(['schedule_unknown', 'book_marks_stale']);
    expect(setupOnly.size).toBeNull();
    // AN EARLY-CLOSE DAY FILLS: Wednesday the 25th of November's plan, on the day after Thanksgiving; and not on the holiday
    const wednesday = sizingInput({ signal: '2026-11-25' });
    const early = plannedPositionOf(sizeTradeOf(wednesday));
    expect(early.entrySession).toBe('2026-11-27');
    const onEarly = (session, record = early) => fillTradeOf({ ...planAtFill(wednesday, { window: WINDOW, session }), book: reserved(wednesday.book, record, { marksSession: session }) });
    expect(onEarly('2026-11-27')).toMatchObject({ money: { answer: 'sized', reasons: [] }, size: { shares: early.shares } });
    expect(onEarly('2026-11-27', { ...early, entrySession: '2026-11-26' }).money.reasons).toEqual([{ code: 'plan_unusable', input: 'book.positions', id: early.id, fields: ['entrySession'] }]);
  });

  it('P1: one window, 9:00 AM Central on the entry session: any other window, session or price is refused, and named', () => {
    const unreadable = (...fields) => ({ answer: 'follow_only', reasons: [{ code: 'fill_unreadable', input: 'fill', fields }] });
    expect(FILL_WINDOW).toBe('0900_central');
    for (const window of ['1015_central', '1130_central', '0900_eastern', '', null, 9]) expect(morning(sizingInput(), { window }).fill.money, String(window)).toEqual(unreadable('window'));
    expect(withChange((asked) => { delete asked.fill.window; }).money).toEqual(unreadable('window'));
    // the session is the plan's entry session, and no other
    for (const session of [SIGNAL, DUE, '2026-06-12', '2026-06-31', '11 Jun 2026', null, 20260611]) {
      expect(withChange((asked) => { asked.fill.session = session; }).money, String(session)).toEqual(unreadable('session'));
    }
    for (const price of [0, -1, NaN, Infinity, null, undefined, '100.4']) {
      const fill = withChange((asked) => { asked.fill.price = price; });
      expect(fill.money, String(price)).toEqual(unreadable('price'));
      expect([fill.entry, fill.size]).toEqual([null, null]);
    }
    // no fill handed in at all: each of the three is named, and the opening half hour with them
    for (const fill of [undefined, null, {}, 'at the open', 7]) {
      expect(withChange((asked) => { asked.fill = fill; }).money.reasons, String(fill)).toEqual([
        { code: 'fill_unreadable', input: 'fill', fields: ['window', 'session', 'price'] },
        { code: 'opening_volume_unknown', input: 'fill.openingVolume', because: 'volume_missing' },
      ]);
    }
    // what was read is shown as read, and what was not as nothing
    expect(withChange((asked) => { asked.fill = { ...asked.fill, window: 'later', price: '100' }; }).inputs.fill).toEqual({ window: null, session: ENTRY, price: null, openingVolumeShares: 5_000_000 });
    // a session that is a date and not the entry session was read, and is shown; one that is no date is shown as nothing
    expect(withChange((asked) => { asked.fill.session = DUE; }).inputs.fill).toMatchObject({ window: '0900_central', session: DUE });
    expect(withChange((asked) => { asked.fill.session = '2026-06-31'; }).inputs.fill).toMatchObject({ window: '0900_central', session: null });
    // a price next to nothing: refused, and the distance it would show is past what a number holds, so none is shown
    const tiny = withChange((asked) => { asked.fill.price = 1e-310; });
    expect(codesOf(tiny)).toEqual(['price_at_or_below_stop', 'stop_too_close']);
    expect(tiny.money.reasons[1]).toMatchObject({ code: 'stop_too_close', distance: null, bound: 0.03 });
    expect(tiny.stop.distance).toBeNull();
    expect(JSON.parse(JSON.stringify(tiny))).toEqual(tiny);
  });

  it('every refusal is listed, not only the first, in the rule\'s own order', () => {
    const fill = withChange((asked) => {
      asked.fill = { ...asked.fill, window: 'later', openingVolume: { ok: false, reason: 'halted' } };
      asked.health = { state: 'broken' };
      asked.report = { known: true, touches: DUE };
      asked.book.marksSession = SIGNAL;
    });
    expect(codesOf(fill)).toEqual(['fill_unreadable', 'plan_broken', 'report_inside_hold', 'opening_volume_unknown', 'book_marks_stale']);
    expect(codesOf(fill)).toEqual(FOLLOW_ONLY_REASONS.filter((code) => codesOf(fill).includes(code)));
    expect(codesOf(fill).filter((code) => FILL_REASONS.includes(code))).toEqual(['fill_unreadable', 'opening_volume_unknown']);
  });

  it('a refused fill stays followed with no money: there is a setup, there is no size, and its reason is named', () => {
    const refusals = [
      morning(sizingInput(), { price: 99.1 }).fill, // the stop is 2.47% under the price paid
      morning(sizingInput(), { price: 104.5 }).fill, // the target is nearer than the stop
      morning(sizingInput(), { openingShares: 0 }).fill,
      withChange((asked) => { asked.report = { known: true, touches: DUE }; }),
      withChange((asked) => { asked.cost = { tier: TIERS.mid }; }),
      withChange((asked) => { asked.book.positions = []; }),
    ];
    expect(refusals.map((fill) => codesOf(fill))).toEqual([['stop_too_close'], ['target_nearer_than_stop'], ['no_room'], ['report_inside_hold'], ['cost_unknown'], ['plan_not_chosen']]);
    // a refused fill still shows the plan it read from the book, where the book holds it
    for (const fill of refusals.slice(0, 5)) expect(fill.plan).toEqual({ option: 'standard', shares: 74.726616, microShares: 74_726_616, reservedUsd: 7510.06, entrySession: ENTRY, window: '0900_central', version: 'trade-sizing/v0.6-provisional' });
    expect(refusals[5].plan).toBeNull();
    for (const fill of refusals) {
      expect(fill.setup).toMatchObject({ found: true, id: `${SIGNAL}_${SYMBOL}_tf1` });
      expect(fill.money.answer).toBe(MONEY_ANSWERS.followOnly);
      expect(fill.size).toBeNull();
      expect(filledPositionOf(fill)).toBeNull();
      // nothing is sold to make room: no answer has a word for it
      expect(JSON.stringify(fill)).not.toMatch(/sell|sale|reduce/i);
    }
  });
  // ASTRA'S REVIEW OF SESSION 2, QUESTION 18: "Check both remaining targets at choice and fill."
  it('question 18 at the fill: a setup handed in with a target that is not its 20-session high is refused there too, for either of the first two families', () => {
    const dv1Made = () => { const x = sizingInput(); x.setup = setupOf(averageLevels({ close: 100.4, average: 99.8, atr: 3.0564, high: 108.4 }), { family: 'dv1' }); return x; };
    for (const [family, made, shares] of [['tf1', () => sizingInput(), 74.726616], ['dv1', dv1Made, 74.707356]]) {
      // the morning as it was chosen fills at the chosen size
      const kept = morning(made());
      expect([kept.choice.setup.family, kept.choice.size.shares, kept.fill.money.answer, kept.fill.size.shares], family).toEqual([family, shares, 'sized', shares]);
      // A PLAN CHOSEN ON THE $125 TARGET, as v0.4 chose it, and the same setup handed in at the fill: v0.4 filled it whole
      const asChosen = { ...plannedPositionOf(sizeTradeOf(made())), target: 125 };
      const whole = morning(made(), { plan: asChosen, change: (asked) => { asked.setup = { ...asked.setup, levels: { ...asked.setup.levels, target: 125 } }; } }).fill;
      expect([whole.money.answer, whole.size?.shares ?? null], family).toEqual(['follow_only', null]); // v0.4: sized, at the chosen size
      expect(whole.money.reasons, family).toEqual([{ code: 'levels_unusable', input: 'setup.levels', fields: ['target'] }]);
      // HER CASE AT THE FILL, on a plan chosen as the rule chooses it now: the setup handed in that morning says $125
      // beside the same $108.40 high. (v0.4 refused this one as the plan's own: a target that is not the plan's.)
      const { fill } = morning(made(), { change: (asked) => { asked.setup = { ...asked.setup, levels: { ...asked.setup.levels, target: 125 } }; } });
      expect([fill.at, fill.money.answer, fill.size, fill.limits], family).toEqual(['fill', 'follow_only', null, null]);
      expect(fill.money.reasons, family).toEqual([{ code: 'levels_unusable', input: 'setup.levels', fields: ['target'] }]);
      // and a target left out beside that high
      const none = morning(made(), { change: (asked) => { asked.setup = { ...asked.setup, levels: { ...asked.setup.levels, target: null } }; } }).fill;
      expect(none.money.reasons[0], family).toEqual({ code: 'levels_unusable', input: 'setup.levels', fields: ['target'] });
      expect(none.size, family).toBeNull();
      // the high moved under the stored target
      const moved = morning(made(), { change: (asked) => { asked.setup = { ...asked.setup, levels: { ...asked.setup.levels, high: 110 } }; } }).fill;
      expect(moved.money.reasons, family).toEqual([{ code: 'levels_unusable', input: 'setup.levels', fields: ['target'] }]);
    }
  });
});

describe('the fill\'s arithmetic, step by step, on one worked example', () => {
  // THE NIGHT BEFORE: the scan's pullback (close 100.40, stop 96.7459, target 108.40, range 3.0564, worst fall 2%), a
  // mid-size company (cost 0.10%), the standard option, a book of 100,000 holding 100 shares of another stock bought at
  // 100 with a stop of 96. Chosen: 74.726616 shares, reserving 7,510.06.
  // THE MORNING: the stock opens at 101.80. The held shares are marked at 103, so the book is worth 100,300. The opening
  // half hour trades 5,200 shares.
  const input = sizingInput();
  input.book = { equityCents: 10_000_000, freeCashCents: 9_000_000, marksSession: SIGNAL, positions: [position('HELD', { shares: 100 })] };
  const choice = sizeTradeOf(input);
  const plan = plannedPositionOf(choice);
  const book = { equityCents: 10_030_000, freeCashCents: 9_000_000 - plan.reservedCents, marksSession: ENTRY, positions: [position('HELD', { shares: 100, price: 103 }), plan] };
  const fill = fillTradeOf({ ...planAtFill(input, { window: FILL_WINDOW, price: 101.8, openingShares: 5200 }), book });
  const row = (id) => { const { shares, limitUsd, usedUsd, roomUsd, perShareUsd } = limitOf(fill, id); return { shares, limitUsd, usedUsd, roomUsd, perShareUsd }; };

  it('the night before: 74.726616 shares chosen, 7,510.06 reserved', () => {
    expect(choice.size.shares).toBe(74.726616);
    expect(plan).toMatchObject({ shares: 74.726616, option: 'standard', reservedCents: 751_006, price: 100.5004 });
    expect(book.freeCashCents).toBe(8_248_994);
  });

  it('step 1, the price paid: 101.80 × 1.001 = 101.9018', () => {
    expect(fill.entry).toEqual({ price: 101.9018, mark: 101.8, basis: 'fill_price', session: ENTRY, costFraction: 0.001 });
  });

  it('step 2, the checks on the price paid: 5.1559 above the stop and 6.4982 under the target; the stop 5.0597% under it', () => {
    expect(fill.target).toEqual({ price: 108.4, basis: 'price_paid', check: 'passed', reward: 6.4982, risk: 5.1559, tie: null, scan: 'passed' });
    expect(fill.stop).toMatchObject({ price: 96.7459, basis: 'price_paid', side: 'inside', tie: null });
    expect(fill.stop.distance).toBeCloseTo(0.050597, 6);
    expect(fill.stop.forBook).toBe(fill.stop.distance);
  });

  it('step 3, the loss of a share, final at the fill: 5.1559 + 3.0564 + 2.038036 + 0.1019018 = 10.3522378; the allowance below the stop is 5.1963378', () => {
    expect(fill.perShare.parts.toStop).toBeCloseTo(5.1559, 10);
    expect(fill.perShare.parts.atr14).toBe(3.0564);
    expect(fill.perShare.parts.overnight).toBeCloseTo(2.038036, 10); // 101.9018 × 2%
    expect(fill.perShare.parts.cost).toBeCloseTo(0.1019018, 10); // 101.9018 × 0.10%
    expect(fill.perShare.usd).toBeCloseTo(10.3522378, 10);
    expect(fill.perShare.allowance).toBeCloseTo(5.1963378, 10);
  });

  it('step 4, every limit on the book as marked that morning (100,300), the plan\'s own reservation replaced', () => {
    expect(fill.inputs.book).toEqual({ equityUsd: 100300, freeCashUsd: 82489.94, marksSession: ENTRY, positions: 2 });
    const L = fill.perShare.usd;
    // the budget: 100,300 × 2 ÷ 300 = 668.67 to lose; ÷ 10.3522378
    expect(fill.option.budgetUsd).toBe(668.67);
    expect(row('budget')).toEqual({ shares: 64.591509, limitUsd: 668.67, usedUsd: 0, roomUsd: 668.67, perShareUsd: L });
    // cash kept free: 82,489.94 + the 7,510.06 given back, less 10% of 100,300; ÷ 101.9018
    expect(row('cash_kept_free')).toEqual({ shares: 784.775146, limitUsd: 79970, usedUsd: 0, roomUsd: 79970, perShareUsd: 101.9018 });
    // planned risk: 3% is 3,009; the held 100 shares planned to lose 8.8888 each; ÷ 10.3522378
    expect(row('planned_risk')).toEqual({ shares: 204.798232, limitUsd: 3009, usedUsd: 888.88, roomUsd: 2120.12, perShareUsd: L });
    // distance to stops: 8% is 8,024; the held shares are 7.00 above their stop; ÷ 5.1559
    expect(row('stop_distance')).toEqual({ shares: 1420.508543, limitUsd: 8024, usedUsd: 700, roomUsd: 7324, perShareUsd: 5.1559 });
    // joint stressed loss: the held shares 7.00 + 4.8888 of allowance each; ÷ (5.1559 + 5.1963378)
    expect(row('joint_stressed_loss')).toMatchObject({ shares: 660.255312, limitUsd: 8024, usedUsd: 1188.88, roomUsd: 6835.12 });
    // one stock: 20% is 20,060, and the book has none of it; ÷ 101.9018
    expect(row('single_position')).toEqual({ shares: 196.856188, limitUsd: 20060, usedUsd: 0, roomUsd: 20060, perShareUsd: 101.9018 });
    // daily volume: 0.1% of 97,550,000; ÷ 101.9018
    expect(row('daily_volume')).toEqual({ shares: 957.294179, limitUsd: 97550, usedUsd: 0, roomUsd: 97550, perShareUsd: 101.9018 });
    // the opening half hour: 5,200 ÷ 100 (no other plan of the stock is in this window, so the whole 1% is this plan's); and the size chosen
    expect(limitOf(fill, 'opening_volume')).toMatchObject({ shares: 52, usd: 5298.89 });
    expect(limitOf(fill, 'chosen_size')).toMatchObject({ shares: 74.726616, usd: 7614.78 });
    // WHAT THE PLAN RESERVED THE NIGHT BEFORE, each over what a share takes of it this morning:
    // its cash, 7,510.06 claimed; ÷ 101.9018
    expect(limitOf(fill, 'reserved_cash')).toMatchObject({ shares: 73.698992, limitUsd: 7510.06, perShareUsd: 101.9018 });
    // its exposure, 74.726616 × 100.5004 = 7,510.0548… before any rounding to the cent; ÷ 101.9018
    expect(limitOf(fill, 'reserved_exposure')).toMatchObject({ shares: 73.698941, limitUsd: 7510.05, perShareUsd: 101.9018 });
    // its planned loss, 74.726616 × 8.9214084 = 666.666657…; ÷ 10.3522378
    expect(limitOf(fill, 'reserved_planned_loss')).toMatchObject({ shares: 64.398313, limitUsd: 666.67, perShareUsd: L });
    // its stressed loss, the same 8.9214084 a share the night before (3.7545 to the stop + 5.1669084 of allowance); ÷ 10.3522378
    expect(limitOf(fill, 'reserved_stressed_loss')).toMatchObject({ shares: 64.398313, limitUsd: 666.67 });
    // each of the choice's limits, worked a second way
    const { rooms } = roomsOf({ ...input, book }, { mark: 101.8, leaveOut: plan.id });
    for (const id of LIMIT_ORDER.filter((l) => !FILL_ONLY_LIMITS.includes(l))) {
      const room = id === 'cash_kept_free' ? plus(rooms[id].room, cents(plan.reservedCents)) : rooms[id].room;
      expect(BigInt(limitOf(fill, id).microShares), id).toBe(microWithin(room, rooms[id].per));
    }
    // and the four reservations, by the same second arithmetic: what the plan's record uses, over what a share takes now
    const own = usesOf([plan]);
    const second = {
      reserved_cash: [cents(plan.reservedCents), rooms.cash_kept_free.per], reserved_exposure: [own.value.get('FIXT'), rooms.single_position.per],
      reserved_planned_loss: [own.risk, rooms.planned_risk.per], reserved_stressed_loss: [own.joint, rooms.joint_stressed_loss.per],
    };
    expect(Object.keys(second)).toEqual(RESERVATION_LIMITS);
    for (const id of RESERVATION_LIMITS) expect(BigInt(limitOf(fill, id).microShares), id).toBe(microWithin(...second[id]));
  });

  it('step 5, the fill: the smallest ceiling is the opening half hour\'s: 52 shares, 5,298.89, planning to lose 538.32', () => {
    expect(fill.money).toEqual({ answer: 'sized', reasons: [] });
    expect([fill.binding, fill.bindingAll]).toEqual(['opening_volume', ['opening_volume']]);
    expect(fill.size).toEqual({ shares: 52, microShares: 52_000_000, usd: 5298.89, plannedLossUsd: 538.32, toStopUsd: 268.11, stressedLossUsd: 538.32 });
    // With a busier open the fill is 64.398313: fewer than the 74.726616 chosen, because a share plans to lose more.
    // What holds it is the planned loss the plan reserved the night before (666.666657…, on a book of 100,000), not the
    // morning's larger budget (668.67 on 100,300, which would buy 64.591509): a book worth more buys no more than was reserved
    const busy = fillTradeOf({ ...planAtFill(input, { window: FILL_WINDOW, price: 101.8 }), book });
    expect(busy).toMatchObject({ size: { shares: 64.398313 }, binding: 'reserved_planned_loss', bindingAll: ['reserved_planned_loss', 'reserved_stressed_loss'] });
  });

  it('step 6, the record of the position it opens: the planned loss and the allowance of a share are final, at the actual price paid', () => {
    expect(filledPositionOf(fill)).toEqual({
      id: `${SIGNAL}_FIXT_tf1`, symbol: 'FIXT', state: 'open', option: 'standard', shares: 52, stop: 96.7459, target: 108.4, price: 101.8, pricePaid: 101.9018,
      plannedLossPerShare: fill.perShare.usd, allowancePerShare: fill.perShare.allowance,
      // the two versions, kept apart: the rule that chose, read from the plan's own record, and the rule that filled
      choiceVersion: 'trade-sizing/v0.6-provisional', fillVersion: 'trade-sizing/v0.6-provisional',
    });
    expect([filledPositionOf(fill).choiceVersion, filledPositionOf(fill).fillVersion]).toEqual([plan.version, fill.version]);
  });
});

describe('the record a fill hands back', () => {
  it('is what the next sizing on that book counts: the position at its mark, the loss and the allowance as made final', () => {
    const { fill, choice } = morning(sizingInput(), { price: 101.8 });
    const opened = filledPositionOf(fill);
    expect(opened).toMatchObject({ state: 'open', shares: 64.398313, price: 101.8, pricePaid: 101.9018 });
    // that evening the book holds it; another stock's setup is sized beside it
    const next = sizingInput();
    next.setup = setupOf(next.setup.levels, { symbol: 'OTHR' });
    next.book = { equityCents: 10_000_000, freeCashCents: 10_000_000 - 656_231, marksSession: SIGNAL, positions: [opened] };
    const beside = sizeTradeOf(next);
    expect(beside.money.answer).toBe('sized');
    expect(limitOf(beside, 'planned_risk').usedUsd).toBe(fill.size.plannedLossUsd); // 64.398313 × 10.3522378
    // marked at 101.80, the shares are 5.0541 above their stop: a little less than the 5.1559 from the price paid
    expect(limitOf(beside, 'stop_distance').usedUsd).toBe(325.48);
    // no record comes from an answer with no size, or from the other moment's answer
    expect(filledPositionOf(choice)).toBeNull();
    expect(plannedPositionOf(fill)).toBeNull();
    for (const none of [null, undefined, {}, 'filled', morning(sizingInput(), { openingShares: 0 }).fill]) expect(filledPositionOf(none)).toBeNull();
    // an answer that does not say it is sized gives no record, whatever else it still carries (a window's refusal, a hand-made one)
    for (const said of ['follow_only', 'locked', 'not_asked', null]) {
      expect(filledPositionOf({ ...fill, money: { answer: said, reasons: [] } }), String(said)).toBeNull();
      expect(plannedPositionOf({ ...choice, money: { answer: said, reasons: [] } }), String(said)).toBeNull();
    }
    expect(filledPositionOf({ ...fill, money: undefined })).toBeNull();
    expect(filledPositionOf({ ...fill, size: null })).toBeNull();
  });

  it('a size the fill gives reads back as the same count through the book\'s own conversion', () => {
    for (const fill of [morning().fill, morning(sizingInput(), { price: 101.8 }).fill, morning(sizingInput(), { openingShares: 123.456 }).fill]) {
      expect(Math.round(filledPositionOf(fill).shares * 1e6)).toBe(fill.size.microShares);
    }
  });
});

describe('over the made-up cases, on a changed morning: the fill keeps every limit and never passes the chosen size', () => {
  const r = sequenceOf(SEED + 7);
  const toCents = (x) => Math.max(1, Math.round(x * 100)) / 100;
  const mornings = [];
  for (const x of madeUpInputs(SEED, CASES)) {
    const choice = sizeTradeOf(x);
    if (choice.money.answer !== 'sized') continue;
    const plan = plannedPositionOf(choice);
    // the fill's price within 4% of the close; every open position marked again within 5%; the book's equity within 3%;
    // the opening half hour from nothing to a hundred million shares
    const price = toCents(x.setup.levels.close * (0.96 + r() * 0.08));
    const positions = x.book.positions.map((p) => (p.state === 'open' ? { ...p, price: toCents(p.price * (0.95 + r() * 0.1)) } : { ...p }));
    const equityCents = Math.round(x.book.equityCents * (0.97 + r() * 0.06));
    const openingShares = r() < 0.15 ? Math.floor(r() * 2000) : Math.floor(10 ** (2 + r() * 6));
    // (free cash is never more than the equity, the plan's own claim counted with it)
    const book = { equityCents, freeCashCents: Math.min(equityCents, x.book.freeCashCents) - plan.reservedCents, marksSession: ENTRY, positions: [...positions, plan] };
    const asked = { ...planAtFill(x, { window: FILL_WINDOW, price, openingShares }), book };
    mornings.push({ x, choice, plan, price, openingShares, book, asked, fill: fillTradeOf(asked) });
  }
  /** The stock's other chosen plans in the plan's own window, as the book held them before the window. */
  const peersOf = ({ x, plan, book }) => book.positions.filter((p) => p.id !== plan.id && p.state === 'chosen' && p.symbol === x.setup.symbol && p.entrySession === ENTRY);
  /** What each of the thirteen limits leaves and what a share takes of it, at the fill, by the second arithmetic. */
  const roomsAtFill = (each) => {
    const { x, choice, plan, price, openingShares, book } = each;
    const { rooms } = roomsOf({ ...x, book }, { mark: price, leaveOut: plan.id });
    // the plan's part of the opening half hour's 1%: by the shares it was chosen with, among every plan of the stock in the window
    const chosen = microShares(choice.size.microShares);
    const group = peersOf(each).reduce((total, p) => plus(total, ratio(p.shares)), chosen);
    const own = usesOf([plan]);
    return {
      ...rooms,
      // the plan's own claim on cash is given back before the floor is taken off
      cash_kept_free: { room: plus(rooms.cash_kept_free.room, cents(plan.reservedCents)), per: rooms.cash_kept_free.per },
      opening_volume: { room: times(times(ratio(openingShares), whole(1, 100)), chosen), per: group },
      chosen_size: { room: chosen, per: whole(1) },
      // what the plan reserved the night before, each over what a share takes of it this morning
      reserved_cash: { room: cents(plan.reservedCents), per: rooms.cash_kept_free.per },
      reserved_exposure: { room: own.value.get(plan.symbol), per: rooms.single_position.per },
      reserved_planned_loss: { room: own.risk, per: rooms.planned_risk.per },
      reserved_stressed_loss: { room: own.joint, per: rooms.joint_stressed_loss.per },
    };
  };
  const ceilingsOf = (fill) => Object.fromEntries(fill.limits.map((l) => [l.id, l.microShares]));

  it('every answer is a size, or a refusal the changed morning explains', () => {
    const allowed = ['price_at_or_below_stop', 'price_at_or_above_target', 'target_nearer_than_stop', 'stop_too_close', 'stop_too_far', 'no_room'];
    const seen = { sized: 0, reduced: 0 };
    for (const { fill, choice, x } of mornings) {
      for (const code of codesOf(fill)) { expect(allowed, `${x.setup.id} ${code}`).toContain(code); seen[code] = (seen[code] ?? 0) + 1; }
      if (fill.money.answer !== 'sized') continue;
      seen.sized += 1;
      if (fill.size.microShares < choice.size.microShares) seen.reduced += 1;
    }
    expect(mornings).toHaveLength(402);
    // on this seed, of the 402 plans: 223 fill (162 of them at a smaller size, 61 at the size chosen); the stop is too
    // close for 94 and too far for 73; the target is the nearer for 12; the price is at or under the stop for 6; and 9
    // have no room left (the joint stressed loss, on a book that a marked-up position has filled)
    expect(seen.sized).toBeGreaterThan(150);
    expect(seen.reduced).toBeGreaterThan(80);
    for (const code of ['stop_too_close', 'stop_too_far']) expect(seen[code] ?? 0, code).toBeGreaterThan(40);
    for (const code of ['price_at_or_below_stop', 'target_nearer_than_stop', 'no_room']) expect(seen[code] ?? 0, code).toBeGreaterThan(2);
  });

  it('no fill is above its chosen size, and none is raised: where the morning left more room, the chosen size is the limit named', () => {
    let held = 0;
    for (const { fill, choice } of mornings) {
      if (fill.money.answer !== 'sized') continue;
      expect(fill.size.microShares).toBeLessThanOrEqual(choice.size.microShares);
      if (fill.size.microShares === choice.size.microShares) { expect(fill.bindingAll).toContain('chosen_size'); held += 1; }
    }
    expect(held).toBeGreaterThan(40);
  });

  it('every ceiling is the most whole micro-shares its limit allows, and the size is the least of the thirteen', () => {
    let checked = 0;
    const named = {};
    for (const each of mornings) {
      const { fill, x } = each;
      if (fill.limits === null) continue;
      const rooms = roomsAtFill(each);
      const ceilings = ceilingsOf(fill);
      for (const id of LIMIT_ORDER) {
        expect(BigInt(ceilings[id]), `${x.setup.id} ${id}`).toBe(microWithin(rooms[id].room, rooms[id].per));
        checked += 1;
      }
      const least = Math.min(...Object.values(ceilings));
      expect(fill.bindingAll).toEqual(LIMIT_ORDER.filter((id) => ceilings[id] === least));
      if (fill.money.answer !== 'sized') continue;
      expect(fill.size.microShares).toBe(least);
      named[fill.binding] = (named[fill.binding] ?? 0) + 1;
      // at the size given, what each limit counts stays within what it leaves, exactly; and one micro-share more breaks the one named
      const shares = microShares(fill.size.microShares);
      for (const id of LIMIT_ORDER) expect(against(times(shares, rooms[id].per), rooms[id].room) <= 0, `${x.setup.id} ${id}`).toBe(true);
      expect(against(times(microShares(fill.size.microShares + 1), rooms[fill.binding].per), rooms[fill.binding].room) > 0, x.setup.id).toBe(true);
    }
    expect(checked).toBeGreaterThan(13 * 200);
    // The opening half hour, the chosen size and the planned loss the plan reserved are each the one named in many
    // mornings (on this seed 86, 61 and 45). The exposure it reserved is named in two: it is the smallest only for a
    // share whose allowance is more than its price. The cash and the stressed loss it reserved are never the smallest
    // alone (the cash claimed is the exposure rounded UP; the stressed loss of a share is its planned loss, or its
    // price): each has its own row above, and the window's rows hold what each is for.
    for (const id of ['opening_volume', 'chosen_size', 'reserved_planned_loss']) expect(named[id] ?? 0, id).toBeGreaterThan(10);
    expect(named.reserved_exposure ?? 0).toBeGreaterThan(0);
    expect(named.stop_distance).toBeUndefined(); // the measure is never the one named
    // some of these mornings had another plan of the stock in the same window: its part of the opening half hour was not this plan's
    expect(mornings.filter((each) => peersOf(each).length > 0).length).toBeGreaterThan(5);
  });

  it('the answer does not depend on the order of the book\'s positions or of any input\'s fields', () => {
    const order = sequenceOf(SEED + 8);
    const backwards = (v) => (Array.isArray(v) ? v.map(backwards) : v !== null && typeof v === 'object' ? Object.fromEntries(Object.entries(v).reverse().map(([k, w]) => [k, backwards(w)])) : v);
    let reordered = 0;
    for (const { asked, fill } of mornings) {
      if (asked.book.positions.length < 2) continue;
      for (const positions of [[...asked.book.positions].reverse(), shuffled(order, asked.book.positions)]) {
        expect(fillTradeOf({ ...asked, book: { ...asked.book, positions } })).toEqual(fill);
      }
      reordered += 1;
    }
    expect(reordered).toBeGreaterThan(200);
    for (let i = 0; i < mornings.length; i += 20) expect(fillTradeOf(backwards(mornings[i].asked))).toEqual(mornings[i].fill);
  });

  it('the inputs are left as they were, and the same inputs give the same answer again', () => {
    for (let i = 0; i < mornings.length; i += 15) {
      const before = JSON.stringify(mornings[i].asked);
      expect(fillTradeOf(mornings[i].asked)).toEqual(mornings[i].fill);
      expect(JSON.stringify(mornings[i].asked)).toBe(before);
    }
  });
});

describe('the fill\'s answer has the choice\'s shape, and the file reaches nothing', () => {
  const text = readFileSync(path.join(HERE, 'tradeSizingFill.js'), 'utf8');
  const code = stripComments(text, 'tradeSizingFill.js');

  it('asked with nothing, or with something that is no ask, it answers and does not throw', () => {
    for (const asked of [undefined, null, 'a fill', 7, {}, { fill: {} }]) expect(fillTradeOf(asked).money, String(asked)).toEqual({ answer: 'not_asked', reasons: [] });
    expect(fillTradeOf({ setup: 'a setup' }).money.reasons).toEqual([{ code: 'setup_unreadable', input: 'setup', fields: ['setup'] }]);
    // with a setup and nothing else, every missing input is named, the fill's own among them
    const bare = fillTradeOf({ setup: sizingInput().setup });
    expect(bare.at).toBe('fill');
    expect(codesOf(bare)).toEqual(['fill_unreadable', 'plan_health_unknown', 'cost_unknown', 'fall_unknown', 'daily_volume_unknown', 'opening_volume_unknown', 'book_unknown']);
    expect(() => JSON.stringify(bare)).not.toThrow();
  });

  it('the rule is asked at the choice or at a fill, and at no other moment', () => {
    expect(sizeAt(sizingInput())).toEqual(sizeTradeOf(sizingInput()));
    for (const moment of [null, {}, { at: 'later' }, { at: 'choice' }, 'fill', 7]) expect(() => sizeAt(sizingInput(), moment), String(moment)).toThrow(TypeError);
  });

  it('it imports the rule and nothing else, and its code names no clock, chance, process or network', () => {
    expect(importSpecifiersOf(text, 'tradeSizingFill.js')).toEqual(['./tradeSizing.js']);
    expect(opaqueImportsOf(text, 'tradeSizingFill.js')).toEqual([]);
    const LOADS = /\bimport\s*\(|\bimport\s*\.\s*meta\b/;
    const REACH = /\b(?:Date|random|randomUUID|getRandomValues|performance|process|globalThis|navigator|document|fetch|XMLHttpRequest|WebSocket|console|setTimeout|setInterval|setImmediate|queueMicrotask|require|Intl|Temporal|crypto|localStorage)\b/;
    expect(code).not.toMatch(REACH);
    expect(code).not.toMatch(LOADS);
    // planted, where the fill begins
    const WHERE = '  const { fill = null, ...rest } = isObject(asked) ? asked : {};';
    expect(text.split(WHERE)).toHaveLength(2);
    const planted = (line) => stripComments(text.split(WHERE).join(`  ${line}\n${WHERE}`), 'tradeSizingFill.js');
    expect(planted('if (Date.now() < 0) return null;')).toMatch(REACH);
    expect(planted('const now = new Intl.DateTimeFormat().format();')).toMatch(REACH);
    expect(planted('const more = import(asked.path);')).toMatch(LOADS);
    expect(planted('// Date.now() is never read here')).not.toMatch(REACH);
  });

  it('it has no rounding call of its own, and never names the engine\'s price function or calls a fill', () => {
    const ROUNDERS = ['round', 'floor', 'ceil', 'trunc', 'fround', 'toFixed', 'toPrecision'];
    expect(memberNamesOf(text, 'tradeSizingFill.js').map((m) => m.name).filter((name) => ROUNDERS.includes(name))).toEqual([]);
    expect(code).not.toMatch(/~~|[^|]\|\s*0\b|>>>?\s*0\b|\bparseInt\s*\(|\bMath\b/);
    expect(code).not.toMatch(/\b(?:executedPriceFor|executeIdeaFill|computeExecution)\b/);
    expect(memberNamesOf(`${text}\nconst n = Math.floor(1.5);`, 'tradeSizingFill.js').map((m) => m.name)).toContain('floor'); // planted
  });
});
