// api/_utils/practiceField/tradeSizing.properties.test.js
//
// Beta task 6.2: the sizing rule's four properties at the choice, over many made-up books and setups from a fixed seed.
//   1. a size never exceeds any limit;
//   2. removing a limit never reduces a size;
//   3. the answer does not depend on the order of its inputs;
//   4. rounding only ever goes down.
// Every expected figure is worked by a second arithmetic (exact fractions of whole numbers, in the fixture files),
// from the inputs, and shares nothing with the rule's own decimals. NO PRICE HERE IS REAL. Every made-up setup is the
// scan's own record on levels that agree, with its stop placed against the price paid (Astra's ruling 1); now and then
// the book already holds the setup's own stock (her ruling 3).

import { describe, it, expect, vi } from 'vitest';
import { MIN_LEG_USD } from './constants.js';
import { sizeTradeOf, LIMIT_ORDER, FILL_ONLY_LIMITS, MEASURES, FOLLOW_ONLY_REASONS } from './tradeSizing.js';
import {
  ENTRY, DUE, SALE, sizingInput, FOLLOW_ONLY_CASES,
  ratio, whole, against, times, microWithin, centsDown, centsUp, nearestNumber,
} from './__fixtures__/tradeSizingCases.js';
import { sequenceOf, shuffled, madeUpInputs, roomsOf, microShares } from './__fixtures__/tradeSizingMadeUp.js';

const CASES = 600;
// Over a thousand made-up cases are sized, in exact arithmetic: seconds of work on a busy machine, over the default 5.
vi.setConfig({ testTimeout: 30_000 });

const SEED = 20261223;

const inputs = madeUpInputs(SEED, CASES);
const answers = inputs.map((x) => sizeTradeOf(x));
const sized = answers.map((a, i) => ({ a, x: inputs[i] })).filter(({ a }) => a.money.answer === 'sized');

const CHOICE_LIMITS = LIMIT_ORDER.filter((id) => !FILL_ONLY_LIMITS.includes(id));
const ceilingsOf = (a) => Object.fromEntries(a.limits.filter((l) => l.appliesAt === 'choice_and_fill').map((l) => [l.id, l.microShares]));
const sizeOf = (a) => (a.money.answer === 'sized' ? a.size.microShares : 0);

describe('the made-up cases are worth the name', () => {
  it('every one is sized or has no room, and none is refused for anything else', () => {
    const answersSeen = {};
    for (const a of answers) {
      const key = a.money.answer === 'sized' ? 'sized' : a.money.reasons.map((r) => r.code).join('+');
      answersSeen[key] = (answersSeen[key] ?? 0) + 1;
    }
    expect(Object.keys(answersSeen).sort()).toEqual(['no_room', 'sized']);
    expect(answersSeen.sized).toBeGreaterThan(300);
    expect(answersSeen.no_room).toBeGreaterThan(30);
  });

  it('every limit is the binding one somewhere, and the measure never is', () => {
    const binding = {};
    for (const { a } of sized) binding[a.binding] = (binding[a.binding] ?? 0) + 1;
    // on this seed, of 412 sized: budget 183, daily volume 157, joint stressed loss 22, one stock 17, planned risk 17, cash 16
    for (const id of CHOICE_LIMITS.filter((l) => !MEASURES.includes(l))) expect(binding[id] ?? 0, id).toBeGreaterThanOrEqual(5);
    expect(binding.stop_distance).toBeUndefined();
    for (const id of FILL_ONLY_LIMITS) expect(binding[id], id).toBeUndefined();
  });

  it('the rule worked on the numbers the second arithmetic gets from the inputs: the price paid, the loss of a share, the allowance', () => {
    let apart = 0;
    for (const { a, x } of sized) {
      const { numbers } = roomsOf(x);
      expect(a.entry.price).toBe(numbers.paid);
      expect(a.perShare.usd).toBe(numbers.loss);
      expect(a.perShare.fall.value).toBe(numbers.g);
      // the allowance shown is the number nearest the exact sum of its three parts, not their floating-point sum
      expect(a.perShare.allowance, x.setup.id).toBe(nearestNumber(numbers.allowance));
      if (numbers.allowanceAsFloats !== a.perShare.allowance) apart += 1;
    }
    expect(apart).toBeGreaterThan(20);
  });

  it('the shapes a limit turns on are all there: a held share and a new share capped at its price, a position below its stop', () => {
    let heldCapped = 0;
    let belowStop = 0;
    for (const x of inputs) {
      for (const p of x.book.positions) {
        if (Math.max(0, p.price - p.stop) + p.allowancePerShare > p.price) heldCapped += 1;
        if (p.price < p.stop) belowStop += 1;
      }
    }
    const newCapped = answers.filter((a) => a.limits.find((l) => l.id === 'joint_stressed_loss').perShareUsd === a.entry.price).length;
    expect(heldCapped).toBeGreaterThan(50);
    expect(belowStop).toBeGreaterThan(50);
    expect(newCapped).toBeGreaterThan(10);
  });

  it('Astra\'s rulings are reached: a stop the scan read as too close on the close and the price paid puts inside; a book that already holds the stock', () => {
    // ruling 1: the scan's own side on the close is reported and is no reason by itself
    const tooCloseOnTheClose = answers.filter((a) => a.stop.scan.side === 'below');
    expect(tooCloseOnTheClose.length).toBeGreaterThan(10);
    for (const a of tooCloseOnTheClose) expect(a.stop.side).toBe('inside');
    for (const a of answers) expect([a.stop.basis, a.target.basis, a.target.check, a.target.scan]).toEqual(['price_paid', 'price_paid', 'passed', 'passed']);
    // ruling 3: one stock across the book
    const holding = inputs.map((x, i) => ({ x, a: answers[i] })).filter(({ x }) => x.book.positions.some((p) => p.symbol === x.setup.symbol));
    expect(holding.length).toBeGreaterThan(60);
    for (const { a } of holding) expect(a.limits.find((l) => l.id === 'single_position').usedUsd).toBeGreaterThan(0);
    for (const { x, a } of inputs.map((y, i) => ({ x: y, a: answers[i] })).filter(({ x: y }) => !holding.some((h) => h.x === y))) expect(a.limits.find((l) => l.id === 'single_position').usedUsd, x.setup.id).toBe(0);
    // and somewhere the stock is already past its 20%: the room is shown below zero and the ceiling is nothing
    const over = holding.filter(({ a }) => a.limits.find((l) => l.id === 'single_position').roomUsd < 0);
    expect(over.length).toBeGreaterThan(3);
    for (const { a } of over) expect(a.limits.find((l) => l.id === 'single_position').microShares).toBe(0);
  });
});

describe('1. a size never exceeds any limit', () => {
  it('at the size given, what each limit counts stays within what it leaves, exactly', () => {
    let checked = 0;
    for (const { a, x } of sized) {
      const { rooms } = roomsOf(x);
      const shares = microShares(a.size.microShares);
      for (const id of CHOICE_LIMITS) {
        expect(against(times(shares, rooms[id].per), rooms[id].room) <= 0, `${x.setup.id} ${id}`).toBe(true);
        checked += 1;
      }
      // and the shares shown are the whole micro-shares, six decimals
      expect(a.size.shares).toBe(Number(`${a.size.microShares}e-6`));
    }
    expect(checked).toBe(sized.length * 7);
  });

  it('the size is the smallest ceiling, never above the budget\'s, and never raised to use a limit', () => {
    for (const { a } of sized) {
      const ceilings = ceilingsOf(a);
      expect(a.size.microShares).toBe(Math.min(...Object.values(ceilings)));
      expect(a.size.microShares).toBeLessThanOrEqual(ceilings.budget);
      expect(a.bindingAll).toEqual(CHOICE_LIMITS.filter((id) => ceilings[id] === a.size.microShares));
      expect(a.bindingAll).toContain(a.binding);
    }
  });

  it('a trade with no room is under the book\'s smallest leg at its smallest ceiling; a sized one is never under it', () => {
    const leg = whole(MIN_LEG_USD);
    let none = 0;
    for (let i = 0; i < CASES; i += 1) {
      const a = answers[i];
      const paid = ratio(a.entry.price);
      if (a.money.answer === 'sized') { expect(against(times(microShares(a.size.microShares), paid), leg) >= 0).toBe(true); continue; }
      const smallest = Math.min(...Object.values(ceilingsOf(a)));
      expect(against(times(microShares(smallest), paid), leg) < 0, inputs[i].setup.id).toBe(true);
      expect(a.size).toBeNull();
      none += 1;
    }
    expect(none).toBeGreaterThan(30);
  });
});

// A limit has no switch to turn it off. Each row loosens the inputs one limit reads, and shows that only that limit's
// ceiling moves, and never down, so the size (the least ceiling) never falls. The 20% for one stock reads equity and
// what the book already has in that stock: a held position moved to another stock loosens it alone.
describe('2. removing a limit never reduces a size', () => {
  const others = (before, after, except) => { for (const id of CHOICE_LIMITS.filter((l) => !except.includes(l))) expect(after[id], id).toBe(before[id]); };
  /**
   * Is this position of the book one of the stock's other plans in the setup's own window: a chosen plan in the
   * setup's stock that fills on the setup's entry session? Its planned dollars are taken off the stock's daily volume
   * (Astra, 24 Dec 2026, question 2); no other position's are.
   */
  const inTheWindow = (p, x) => p.state === 'chosen' && p.symbol === x.setup.symbol && p.entrySession === x.setup.entrySession;
  /**
   * Every case with one held position changed, one position at a time: only `lifted` ceilings may move, and only up.
   * (`lifted` is a list, or what gives the list for one position of one case.) Hands back how often a ceiling did
   * move, and how often the size rose with it.
   */
  const withOnePositionChanged = (change, liftedFor) => {
    let raised = 0;
    let moved = 0;
    for (let i = 0; i < CASES; i += 1) {
      const x = inputs[i];
      const before = ceilingsOf(answers[i]);
      for (let k = 0; k < x.book.positions.length; k += 1) {
        const lifted = typeof liftedFor === 'function' ? liftedFor(x.book.positions[k], x) : liftedFor;
        const changed = sizeTradeOf({ ...x, book: { ...x.book, positions: x.book.positions.map((p, j) => (j === k ? change(p) : p)) } });
        const after = ceilingsOf(changed);
        others(before, after, lifted);
        for (const id of lifted) expect(after[id], id).toBeGreaterThanOrEqual(before[id]);
        if (lifted.some((id) => after[id] > before[id])) moved += 1;
        expect(sizeOf(changed)).toBeGreaterThanOrEqual(sizeOf(answers[i]));
        if (sizeOf(changed) > sizeOf(answers[i])) raised += 1;
      }
    }
    return { raised, moved };
  };

  it('more free cash lifts the cash ceiling alone; the size never falls', () => {
    let lifted = 0;
    for (let i = 0; i < CASES; i += 1) {
      // all of it: a book's free cash is never more than the book is worth
      const all = inputs[i].book.equityCents;
      const more = sizeTradeOf({ ...inputs[i], book: { ...inputs[i].book, freeCashCents: all } });
      others(ceilingsOf(answers[i]), ceilingsOf(more), ['cash_kept_free']);
      if (inputs[i].book.freeCashCents < all) { expect(ceilingsOf(more).cash_kept_free).toBeGreaterThan(ceilingsOf(answers[i]).cash_kept_free); lifted += 1; }
      expect(sizeOf(more)).toBeGreaterThanOrEqual(sizeOf(answers[i]));
    }
    expect(lifted).toBeGreaterThan(400);
  });

  it('more daily volume lifts the volume ceiling alone; the size never falls', () => {
    for (let i = 0; i < CASES; i += 1) {
      const x = inputs[i];
      const more = sizeTradeOf({ ...x, prices: { ...x.prices, dollarVolume: { ...x.prices.dollarVolume, value: x.prices.dollarVolume.value * 1000 } } });
      others(ceilingsOf(answers[i]), ceilingsOf(more), ['daily_volume']);
      expect(ceilingsOf(more).daily_volume).toBeGreaterThan(ceilingsOf(answers[i]).daily_volume);
      expect(sizeOf(more)).toBeGreaterThanOrEqual(sizeOf(answers[i]));
    }
  });

  it('one position fewer lifts only the limits a position counts toward (the stock\'s 20% only when it was in that stock, its daily volume only when it was a plan of that stock in the same window), or leaves them; the size never falls', () => {
    let lifted = 0;
    let windows = 0;
    for (let i = 0; i < CASES; i += 1) {
      const x = inputs[i];
      const before = ceilingsOf(answers[i]);
      for (let k = 0; k < x.book.positions.length; k += 1) {
        const fewer = sizeTradeOf({ ...x, book: { ...x.book, positions: x.book.positions.filter((_, j) => j !== k) } });
        const after = ceilingsOf(fewer);
        const sameStock = x.book.positions[k].symbol === x.setup.symbol;
        const sameWindow = inTheWindow(x.book.positions[k], x);
        const counted = ['planned_risk', 'stop_distance', 'joint_stressed_loss', ...(sameStock ? ['single_position'] : []), ...(sameWindow ? ['daily_volume'] : [])];
        others(before, after, counted);
        for (const id of counted) expect(after[id], id).toBeGreaterThanOrEqual(before[id]);
        // a plan of the stock in the same window had claimed dollars of its daily volume: without it there is more
        if (sameWindow) { expect(after.daily_volume).toBeGreaterThan(before.daily_volume); windows += 1; }
        expect(sizeOf(fewer)).toBeGreaterThanOrEqual(sizeOf(answers[i]));
        if (sizeOf(fewer) > sizeOf(answers[i])) lifted += 1;
      }
    }
    expect(lifted).toBeGreaterThan(20);
    // a row that met no plan of the same stock and window would prove nothing of the daily volume
    expect(windows).toBeGreaterThan(15);
  });

  it('the standard option lifts the budget ceiling alone; its size is never below the low option\'s', () => {
    for (let i = 0; i < CASES; i += 1) {
      const low = sizeTradeOf({ ...inputs[i], option: 'low' });
      const standard = sizeTradeOf({ ...inputs[i], option: 'standard' });
      others(ceilingsOf(low), ceilingsOf(standard), ['budget']);
      expect(ceilingsOf(standard).budget).toBeGreaterThanOrEqual(ceilingsOf(low).budget * 2);
      expect(ceilingsOf(standard).budget).toBeLessThanOrEqual(ceilingsOf(low).budget * 2 + 1);
      expect(sizeOf(standard)).toBeGreaterThanOrEqual(sizeOf(low));
    }
  });

  it('a held position that planned to lose less lifts the planned-risk ceiling alone', () => {
    // down to a ten-thousandth above its allowance: the least a fill could have made it
    const { raised, moved } = withOnePositionChanged((p) => ({ ...p, plannedLossPerShare: Math.round((p.allowancePerShare + 0.0001) * 10000) / 10000 }), ['planned_risk']);
    // on this seed the ceiling rises for 1,198 positions and the size with it for 107
    expect(moved).toBeGreaterThan(1000);
    expect(raised).toBeGreaterThan(50);
  });

  it('a held position with a smaller allowance lifts the joint stressed loss alone', () => {
    const { raised, moved } = withOnePositionChanged((p) => ({ ...p, allowancePerShare: 0.0001 }), ['joint_stressed_loss']);
    // on this seed: 1,220 positions, and the size with it for 41
    expect(moved).toBeGreaterThan(1000);
    expect(raised).toBeGreaterThan(20);
  });

  it('a held position at its stop lifts the distance to stops and the joint stressed loss, and nothing else', () => {
    const { raised, moved } = withOnePositionChanged((p) => ({ ...p, stop: Math.max(p.stop, p.price) }), ['stop_distance', 'joint_stressed_loss']);
    // on this seed: 1,154 positions, and the size with it for 108. A row that lifted nothing would prove nothing
    expect(moved).toBeGreaterThan(1000);
    expect(raised).toBeGreaterThan(80);
  });

  it('a held position moved to another stock lifts the 20% for one stock alone; a plan of that stock in the same window lifts its daily volume with it', () => {
    const { raised, moved } = withOnePositionChanged((p) => ({ ...p, symbol: 'ELSE', id: p.state === 'chosen' ? p.id.replace(`_${p.symbol}_`, '_ELSE_') : p.id }), (p, x) => (inTheWindow(p, x) ? ['single_position', 'daily_volume'] : ['single_position']));
    // every position that was in the setup's own stock lifts it, but for one in a book still past its 20% without it;
    // a row that lifted nothing would prove nothing. On this seed: 204 of the 205, and the size with it for 8
    const inTheStock = inputs.reduce((n, x) => n + x.book.positions.filter((p) => p.symbol === x.setup.symbol).length, 0);
    expect(moved).toBeLessThanOrEqual(inTheStock);
    expect(inTheStock - moved).toBeLessThan(5);
    expect(moved).toBeGreaterThan(150);
    expect(raised).toBeGreaterThan(5);
  });

  it('the joint stressed loss is never looser than the distance to stops', () => {
    for (const a of answers) expect(ceilingsOf(a).joint_stressed_loss).toBeLessThanOrEqual(ceilingsOf(a).stop_distance);
  });

  it('a limit left out would change the size only where it was the one named, alone; and every limit is that somewhere, the 20% for one stock among them', () => {
    // The least of fewer ceilings is never under the size: that much is arithmetic and proves nothing. What this row
    // holds is the two things after it: where leaving a limit out would give more, that limit was named and named
    // alone; and each limit is in that place in at least five of the cases.
    const boundAlone = {};
    for (const { a } of sized) {
      const ceilings = ceilingsOf(a);
      for (const id of CHOICE_LIMITS) {
        const without = Math.min(...CHOICE_LIMITS.filter((l) => l !== id).map((l) => ceilings[l]));
        expect(without, id).toBeGreaterThanOrEqual(a.size.microShares);
        if (without > a.size.microShares) { expect(a.bindingAll).toEqual([id]); boundAlone[id] = (boundAlone[id] ?? 0) + 1; }
      }
    }
    // the 20% for one stock among them; the measure never binds alone, the joint stressed loss being at least as tight
    for (const id of CHOICE_LIMITS.filter((l) => !MEASURES.includes(l))) expect(boundAlone[id] ?? 0, id).toBeGreaterThanOrEqual(5);
    expect(boundAlone.stop_distance).toBeUndefined();
  });
});

describe('3. the answer does not depend on the order of its inputs', () => {
  it('the book\'s positions in any order give the same answer, field for field', () => {
    const r = sequenceOf(SEED + 1);
    let reordered = 0;
    for (let i = 0; i < CASES; i += 1) {
      const x = inputs[i];
      if (x.book.positions.length < 2) continue;
      for (const positions of [[...x.book.positions].reverse(), shuffled(r, x.book.positions)]) {
        expect(sizeTradeOf({ ...x, book: { ...x.book, positions } })).toEqual(answers[i]);
      }
      reordered += 1;
    }
    expect(reordered).toBeGreaterThan(200);
  });

  it('the fields of each input in any order give the same answer', () => {
    const backwards = (v) => (Array.isArray(v) ? v.map(backwards) : v !== null && typeof v === 'object' ? Object.fromEntries(Object.entries(v).reverse().map(([k, w]) => [k, backwards(w)])) : v);
    for (let i = 0; i < CASES; i += 40) expect(sizeTradeOf(backwards(inputs[i]))).toEqual(answers[i]);
  });

  it('the same inputs give the same answer again, and the inputs are left as they were', () => {
    for (let i = 0; i < CASES; i += 25) {
      const before = JSON.stringify(inputs[i]);
      expect(sizeTradeOf(inputs[i])).toEqual(answers[i]);
      expect(JSON.stringify(inputs[i])).toBe(before);
    }
  });

  it('the reasons of a refusal come in the rule\'s order whatever order the refusals are met in', () => {
    const r = sequenceOf(SEED + 2);
    const codes = (changes) => { const x = sizingInput(); for (const c of changes) c.change(x); return sizeTradeOf(x).money.reasons; };
    // one refusal for each input a reason names, so no change undoes another (the levels feed several checks: left out;
    // the two report fixtures both write the report). A fixture that makes the whole setup again would undo one that
    // edits the setup by hand, so a mix holds one or the other. And a reason of the price-paid check needs a price
    // paid: it is not mixed with an unknown cost. Four more pairs where one refusal leaves the other nothing to be
    // asked of: a setup with no name, or one under another family's name, and the book that holds the first name; a
    // window that is not there and one that is not trusted; a setup with no schedule and a report to place in it.
    const mixable = FOLLOW_ONLY_CASES.filter((c) => !['no_room', 'no_levels', 'levels_unusable', 'planned_loss_unknown'].includes(c.reason))
      .map((c) => ({ ...c, onPaid: codes([c])[0].basis === 'price_paid', input: c.remakes ? 'setup, made again' : c.reason.startsWith('report_') ? 'report' : codes([c])[0].input }));
    const apart = [
      ['cost_unknown', 'stop_too_close'], ['cost_unknown', 'stop_too_far'], ['setup_unreadable', 'book_holds_this_setup'], ['family_not_supported', 'book_holds_this_setup'],
      ['fall_unknown', 'fall_window_not_trusted'], ['schedule_unknown', 'report_inside_hold'],
    ];
    const clashes = (c, held) => held.some((h) => (c.remakes && h.input.startsWith('setup')) || (h.remakes && c.input.startsWith('setup'))
      || apart.some((pair) => pair.includes(c.reason) && pair.includes(h.reason) && c.reason !== h.reason));
    expect(mixable.filter((c) => c.onPaid).map((c) => c.reason)).toEqual(['stop_too_close', 'stop_too_far']);
    let mixed = 0;
    let outOfCodeOrder = 0;
    for (let n = 0; n < 80; n += 1) {
      const byInput = new Map();
      for (const c of shuffled(r, mixable)) if (!byInput.has(c.input) && !clashes(c, [...byInput.values()]) && r() < 0.6) byInput.set(c.input, c);
      const some = [...byInput.values()];
      if (some.length < 2) continue;
      const first = codes(some);
      expect(codes([...some].reverse())).toEqual(first);
      expect(codes(shuffled(r, some))).toEqual(first);
      // every refusal mixed in is said, each once
      expect(first.map((reason) => reason.code).sort(), some.map((c) => c.reason).join(' ')).toEqual(some.map((c) => c.reason).sort());
      // and that order is the rule's own list, not the order its checks happen to run in
      const said = first.map((reason) => reason.code);
      expect(said).toEqual(FOLLOW_ONLY_REASONS.filter((code) => said.includes(code)));
      if (said.includes('fall_window_not_trusted') && said.some((code) => ['fall_unknown', 'fall_window_stale'].includes(code))) outOfCodeOrder += 1;
      if (said.includes('book_holds_this_setup') && said.some((code) => ['book_unknown', 'book_marks_stale', 'book_position_unusable'].includes(code))) outOfCodeOrder += 1;
      mixed += 1;
    }
    expect(mixed).toBeGreaterThan(60);
    // the mixes reach refusals the rule finds in another order than it lists them
    expect(outOfCodeOrder).toBeGreaterThan(3);
    // the scan's failed checks, in either order
    const failedIn = (failed) => { const x = sizingInput(); x.setup.closeCheck = { passed: false, failed, tie: null }; return sizeTradeOf(x); };
    expect(failedIn(['under_1_to_1', 'at_or_below_stop', 'x'])).toEqual(failedIn(['x', 'at_or_below_stop', 'under_1_to_1']));
  });
});

describe('4. rounding only ever goes down', () => {
  it('every ceiling is the most whole micro-shares its limit allows: that many fit, one more does not', () => {
    let checked = 0;
    for (let i = 0; i < CASES; i += 1) {
      const { rooms } = roomsOf(inputs[i]);
      const ceilings = ceilingsOf(answers[i]);
      for (const id of CHOICE_LIMITS) {
        const { room, per } = rooms[id];
        expect(BigInt(ceilings[id]), `${inputs[i].setup.id} ${id}`).toBe(microWithin(room, per));
        if (room.n > 0n) {
          expect(against(times(microShares(ceilings[id]), per), room) <= 0).toBe(true);
          expect(against(times(microShares(ceilings[id] + 1), per), room) > 0).toBe(true);
        } else expect(ceilings[id]).toBe(0);
        checked += 1;
      }
    }
    expect(checked).toBe(CASES * 7);
  });

  it('a size is tight: one micro-share more would break the limit named as binding', () => {
    for (const { a, x } of sized) {
      const { room, per } = roomsOf(x).rooms[a.binding];
      expect(against(times(microShares(a.size.microShares + 1), per), room) > 0, x.setup.id).toBe(true);
    }
  });

  it('the plain division, rounded to the nearest, would have gone over somewhere: the cases reach the difference', () => {
    let over = 0;
    for (const { a, x } of sized) {
      const { room, per } = roomsOf(x).rooms[a.binding];
      const nearest = Math.round((Number(room.n) / Number(room.d) / (Number(per.n) / Number(per.d))) * 1e6);
      if (nearest > a.size.microShares) over += 1;
      expect(nearest - a.size.microShares).toBeLessThanOrEqual(1);
      expect(nearest - a.size.microShares).toBeGreaterThanOrEqual(0);
    }
    expect(over).toBeGreaterThan(100);
  });

  it('the money limits are rounded against the trade: each share of equity down to the cent, the cash kept up', () => {
    for (let i = 0; i < CASES; i += 1) {
      const a = answers[i];
      const equity = inputs[i].book.equityCents;
      const limitCents = (id) => Math.round(a.limits.find((l) => l.id === id).limitUsd * 100);
      expect(BigInt(limitCents('planned_risk'))).toBe(centsDown(equity, 3));
      expect(BigInt(limitCents('stop_distance'))).toBe(centsDown(equity, 8));
      expect(BigInt(limitCents('joint_stressed_loss'))).toBe(centsDown(equity, 8));
      expect(BigInt(limitCents('single_position'))).toBe(centsDown(equity, 20));
      expect(BigInt(limitCents('cash_kept_free'))).toBe(BigInt(inputs[i].book.freeCashCents) - centsUp(equity, 10));
    }
  });

  it('the sessions the made-up setups keep are the fixture\'s', () => {
    expect([inputs[0].setup.entrySession, inputs[0].setup.dueSession, inputs[0].setup.saleSessionIfDue]).toEqual([ENTRY, DUE, SALE]);
  });
});
