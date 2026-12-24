// api/_utils/practiceField/tradeSizing.properties.test.js
//
// Beta task 6.2, session 1: the sizing rule's four properties, over many made-up books and setups from a fixed seed.
//   1. a size never exceeds any limit;
//   2. removing a limit never reduces a size;
//   3. the answer does not depend on the order of its inputs;
//   4. rounding only ever goes down.
// Every expected figure is worked here by a second arithmetic (exact fractions of whole numbers, in the fixture file),
// from the inputs, and shares nothing with the rule's own decimals. NO PRICE HERE IS REAL.

import { describe, it, expect } from 'vitest';
import { MIN_LEG_USD } from './constants.js';
import { sizeTradeOf, LIMIT_ORDER, RISK_OPTIONS, MEASURES, FOLLOW_ONLY_REASONS } from './tradeSizing.js';
import {
  SIGNAL, ENTRY, DUE, SALE, DAY_AFTER_SALE, TIERS, sessionsBack, setupCase, sizingInput, FOLLOW_ONLY_CASES,
  ratio, whole, plus, less, times, against, smaller, notBelowZero, microWithin, centsDown, centsUp, nearestNumber,
} from './__fixtures__/tradeSizingCases.js';

const CASES = 600;
const SEED = 20261223;

/** A fixed sequence of numbers in [0, 1) from a seed (mulberry32): the same cases on every run. */
function sequenceOf(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const wholeOf = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const fourPlaces = (x) => Math.max(1, Math.floor(x * 10000)) / 10000;
const pick = (r, list) => list[wholeOf(r, 0, list.length - 1)];
const shuffled = (r, list) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) { const j = wholeOf(r, 0, i); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
};

/** One made-up setup on one made-up book: every input known, every check passed. */
function madeUp(r, n) {
  const closeCents = wholeOf(r, 250, 90_000);
  const close = closeCents / 100;
  const kind = r();
  const quiet = kind < 0.2; // a stock that hardly moves: a small loss of a share, so a large position
  // and one that never fell at all, with its stop just past 3%: the only place the 20% limit for one setup can bind
  // (the budget buys more than 20% of the book only when a share plans to lose under 3.33% of its price)
  const still = kind < 0.1;
  // and one whose average range is about its whole price: the allowance alone passes the price paid, so each new
  // share's stressed loss is capped at the price paid
  const wild = kind > 0.96;
  const stop = fourPlaces(close * (1 - (still ? 0.03 + r() * 0.0008 : 0.03 + r() * 0.05)));
  const atr = fourPlaces(close * (still ? 0.0001 : quiet ? 0.0002 + r() * 0.002 : wild ? 0.9 + r() * 0.6 : 0.005 + r() * 0.045));
  const dates = sessionsBack(SIGNAL, 61);
  const bars = [];
  // from a stock that hardly trades to one that trades 40 million shares a day; a still stock is a heavily traded one
  const usualVolume = still ? 2_000_000 * 20 ** r() : 2_000 * 20_000 ** r();
  let c = closeCents;
  for (let i = 0; i < 61; i += 1) {
    const reach = still ? 0 : quiet ? 0.001 : 0.04;
    const low = Math.max(1, c - wholeOf(r, 0, Math.floor(c * reach)));
    bars.push({ date: dates[i], open: c / 100, high: (c + wholeOf(r, 0, Math.floor(c * reach))) / 100, low: low / 100, close: c / 100, volume: Math.max(100, Math.floor(usualVolume * (0.5 + r()))) });
    // the session before: a quiet stock only ever rose into the next one, so its worst fall is small or nothing
    c = Math.max(100, quiet ? c - wholeOf(r, 0, Math.floor(c * 0.002)) : c + wholeOf(r, -Math.floor(c * 0.03), Math.floor(c * 0.03)));
  }
  const daily = bars.slice(0, 20).map((b) => b.close * b.volume);

  const equityCents = wholeOf(r, 500_000, 500_000_000);
  const heldPosition = (i) => {
    const price = wholeOf(r, 150, 80_000) / 100;
    const shape = r();
    const risen = shape < 0.4; // a position that rose a long way since it was admitted: far above its stop, a small planned loss
    // and one bought far higher: its allowance, fixed when it was bought, is more than a share is now worth, so each
    // share's stressed loss is capped at its price
    const fallen = shape > 0.9;
    const worth = (equityCents / 100) * r() * (fallen ? 0.02 : 0.15);
    // as a fill makes them: the planned loss of a share is its distance to the stop when bought plus its allowance
    const allowance = fourPlaces(price * (fallen ? 1.1 + r() : risen ? 0.001 + r() * 0.01 : 0.002 + r() * 0.06));
    const whenBought = fourPlaces(price * (fallen ? 0.2 + r() : risen ? 0.005 + r() * 0.02 : 0.02 + r() * 0.06));
    return {
      id: `P${n}_${i}`, symbol: `P${i}`, state: r() < 0.3 ? 'chosen' : 'open',
      shares: Math.max(1, Math.floor((worth / price) * 1e6)) / 1e6,
      price,
      stop: fourPlaces(price * (fallen ? 0.7 + r() * 2 : risen ? 0.5 + r() * 0.3 : 0.86 + r() * 0.17)), // above the price now and then: a position below its stop
      plannedLossPerShare: Math.round((whenBought + allowance) * 10000) / 10000,
      allowancePerShare: allowance,
    };
  };
  const bookKind = r();
  // a book one risen position has brought to within a tenth of its joint stressed limit: the limit with least room left
  const nearlyFull = bookKind < 0.08;
  // a new book: nothing held, all of its cash free (a still stock is more often met by one)
  const fresh = !nearlyFull && bookKind < (still ? 0.6 : 0.2);
  let positions = [];
  if (nearlyFull) {
    const price = wholeOf(r, 1_000, 80_000) / 100;
    const stop = fourPlaces(price * 0.5);
    const allowance = fourPlaces(price * 0.01);
    // each share's stressed loss is its distance to the stop plus its allowance: shares enough to use 90% to 99.9% of the 8%
    const shares = Math.max(1, Math.floor((((equityCents / 100) * 0.08 * (0.9 + r() * 0.099)) / (price - stop + allowance)) * 1e6)) / 1e6;
    positions = [{ id: `P${n}_0`, symbol: 'P0', state: 'open', shares, price, stop, plannedLossPerShare: Math.round((fourPlaces(price * 0.02) + allowance) * 10000) / 10000, allowancePerShare: allowance }];
  } else if (!fresh) positions = Array.from({ length: wholeOf(r, 1, 5) }, (_, i) => heldPosition(i));
  const freeShare = fresh ? 1 : nearlyFull ? 0.4 + r() * 0.4 : r() < 0.15 ? r() * 0.2 : r();
  const setup = setupCase();
  setup.id = `${SIGNAL}_M${n}_tf1`;
  setup.symbol = `M${n}`;
  setup.levels = { ...setup.levels, close, low: stop, atr, stop, target: fourPlaces(close * (1.1 + r() * 0.2)), risk: close - stop, reward: close * 0.1, ratio: 2 };
  setup.stopBand = { side: 'inside', distance: (close - stop) / close, min: 0.03, max: 0.08, tie: null };
  return {
    setup,
    option: pick(r, ['low', 'standard']),
    book: { equityCents, freeCashCents: Math.floor(equityCents * freeShare), marksSession: SIGNAL, positions },
    prices: {
      fallWindow: { ok: true, sessions: dates, bars, restated: [], window: { from: dates[60], to: dates[0], sessions: 61, required: 61 } },
      fallWindowTrusted: true,
      dollarVolume: { ok: true, value: daily.reduce((a, b) => a + b, 0) / 20, daily, window: { from: dates[19], to: dates[0], sessions: 20, required: 20 }, restated: [] },
    },
    cost: { tier: { ...pick(r, Object.values(TIERS)) }, known: true },
    health: { state: pick(r, ['not_checked', 'holding']), checkOwed: r() < 0.2 },
    report: r() < 0.5 ? { known: true, touches: DAY_AFTER_SALE } : { known: false },
  };
}

const sequence = sequenceOf(SEED);
const inputs = Array.from({ length: CASES }, (_, n) => madeUp(sequence, n));
const answers = inputs.map((x) => sizeTradeOf(x));
const sized = answers.map((a, i) => ({ a, x: inputs[i] })).filter(({ a }) => a.money.answer === 'sized');

const cents = (c) => ({ n: BigInt(c), d: 100n });
const microShares = (m) => ({ n: BigInt(m), d: 1_000_000n });

/** What each limit leaves in dollars and what one share takes of it, worked from the inputs by the second arithmetic. */
function roomsOf(x) {
  const fraction = (x.cost.tier.slippageBps + x.cost.tier.spreadProxyBps) / 10000;
  const paidNumber = x.setup.levels.close * (1 + fraction);
  let g = 0;
  const { bars } = x.prices.fallWindow;
  for (let i = 0; i < 60; i += 1) g = Math.max(g, 1 - bars[i].low / bars[i + 1].close);
  const overnight = paidNumber * g;
  const cost = paidNumber * fraction;
  const lossNumber = paidNumber - x.setup.levels.stop + x.setup.levels.atr + overnight + cost;
  const E = ratio(paidNumber);
  const toStop = less(E, ratio(x.setup.levels.stop));
  const allowance = plus(plus(ratio(x.setup.levels.atr), ratio(overnight)), ratio(cost));
  const L = ratio(lossNumber);
  let risk = whole(0);
  let distance = whole(0);
  let joint = whole(0);
  for (const p of x.book.positions) {
    const n = ratio(p.shares);
    const gap = notBelowZero(less(ratio(p.price), ratio(p.stop)));
    risk = plus(risk, times(n, ratio(p.plannedLossPerShare)));
    distance = plus(distance, times(n, gap));
    joint = plus(joint, times(n, smaller(plus(gap, ratio(p.allowancePerShare)), ratio(p.price))));
  }
  const equity = x.book.equityCents;
  const { num, den } = RISK_OPTIONS[x.option];
  return {
    numbers: { paid: paidNumber, loss: lossNumber, g, allowance, allowanceAsFloats: x.setup.levels.atr + overnight + cost },
    rooms: {
      budget: { room: times(cents(equity), whole(num, den)), per: L },
      cash_kept_free: { room: cents(BigInt(x.book.freeCashCents) - centsUp(equity, 10)), per: E },
      planned_risk: { room: less(cents(centsDown(equity, 3)), risk), per: L },
      stop_distance: { room: less(cents(centsDown(equity, 8)), distance), per: toStop },
      joint_stressed_loss: { room: less(cents(centsDown(equity, 8)), joint), per: smaller(plus(toStop, allowance), E) },
      single_position: { room: cents(centsDown(equity, 20)), per: E },
      daily_volume: { room: times(ratio(x.prices.dollarVolume.value), whole(1, 1000)), per: E },
    },
  };
}

const ceilingsOf = (a) => Object.fromEntries(a.limits.filter((l) => l.appliesAt === 'choice').map((l) => [l.id, l.microShares]));
const sizeOf = (a) => (a.money.answer === 'sized' ? a.size.microShares : 0);
const CHOICE_LIMITS = LIMIT_ORDER.filter((id) => id !== 'opening_volume');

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
    // on this seed, of 402 sized: budget 198, daily volume 157, joint stressed loss 17, cash 14, planned risk 9, one setup 7
    for (const id of CHOICE_LIMITS.filter((l) => !MEASURES.includes(l))) expect(binding[id] ?? 0, id).toBeGreaterThanOrEqual(5);
    expect(binding.stop_distance).toBeUndefined();
    expect(binding.opening_volume).toBeUndefined();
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
// ceiling moves, and never down, so the size (the least ceiling) never falls. The 20% for one setup reads equity alone,
// which every other money limit reads too, so no input loosens it by itself: the last row is the one that covers it.
describe('2. removing a limit never reduces a size', () => {
  const others = (before, after, except) => { for (const id of CHOICE_LIMITS.filter((l) => !except.includes(l))) expect(after[id], id).toBe(before[id]); };
  /**
   * Every case with one held position changed, one position at a time: only `lifted` ceilings may move, and only up.
   * Hands back how often a ceiling did move, and how often the size rose with it.
   */
  const withOnePositionChanged = (change, lifted) => {
    let raised = 0;
    let moved = 0;
    for (let i = 0; i < CASES; i += 1) {
      const x = inputs[i];
      const before = ceilingsOf(answers[i]);
      for (let k = 0; k < x.book.positions.length; k += 1) {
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

  it('one position fewer lifts only the three limits a position counts toward, or leaves them; the size never falls', () => {
    let lifted = 0;
    for (let i = 0; i < CASES; i += 1) {
      const x = inputs[i];
      const before = ceilingsOf(answers[i]);
      for (let k = 0; k < x.book.positions.length; k += 1) {
        const fewer = sizeTradeOf({ ...x, book: { ...x.book, positions: x.book.positions.filter((_, j) => j !== k) } });
        const after = ceilingsOf(fewer);
        others(before, after, ['planned_risk', 'stop_distance', 'joint_stressed_loss']);
        for (const id of ['planned_risk', 'stop_distance', 'joint_stressed_loss']) expect(after[id], id).toBeGreaterThanOrEqual(before[id]);
        expect(sizeOf(fewer)).toBeGreaterThanOrEqual(sizeOf(answers[i]));
        if (sizeOf(fewer) > sizeOf(answers[i])) lifted += 1;
      }
    }
    expect(lifted).toBeGreaterThan(20);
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
    // on this seed the ceiling rises for 1,121 positions and the size with it for 74
    expect(moved).toBeGreaterThan(1000);
    expect(raised).toBeGreaterThan(50);
  });

  it('a held position with a smaller allowance lifts the joint stressed loss alone', () => {
    const { raised, moved } = withOnePositionChanged((p) => ({ ...p, allowancePerShare: 0.0001 }), ['joint_stressed_loss']);
    // on this seed: 1,104 positions, and the size with it for 33
    expect(moved).toBeGreaterThan(1000);
    expect(raised).toBeGreaterThan(20);
  });

  it('a held position at its stop lifts the distance to stops and the joint stressed loss, and nothing else', () => {
    const { raised, moved } = withOnePositionChanged((p) => ({ ...p, stop: Math.max(p.stop, p.price) }), ['stop_distance', 'joint_stressed_loss']);
    // on this seed: 1,101 positions, and the size with it for 113. A row that lifted nothing would prove nothing
    expect(moved).toBeGreaterThan(1000);
    expect(raised).toBeGreaterThan(80);
  });

  it('the joint stressed loss is never looser than the distance to stops', () => {
    for (const a of answers) expect(ceilingsOf(a).joint_stressed_loss).toBeLessThanOrEqual(ceilingsOf(a).stop_distance);
  });

  it('a limit left out would change the size only where it was the one named, alone; and every limit is that somewhere, the 20% for one setup among them', () => {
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
    // the 20% for one setup among them; the measure never binds alone, the joint stressed loss being at least as tight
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
    // the two report fixtures both write the report)
    const mixable = FOLLOW_ONLY_CASES.filter((c) => !['no_room', 'no_levels', 'levels_unusable', 'planned_loss_unknown'].includes(c.reason))
      .map((c) => ({ ...c, input: c.reason.startsWith('report_') ? 'report' : codes([c])[0].input }));
    let mixed = 0;
    let outOfCodeOrder = 0;
    for (let n = 0; n < 80; n += 1) {
      const byInput = new Map();
      for (const c of shuffled(r, mixable)) if (!byInput.has(c.input) && r() < 0.6) byInput.set(c.input, c);
      const some = [...byInput.values()];
      if (some.length < 2) continue;
      const first = codes(some);
      expect(codes([...some].reverse())).toEqual(first);
      expect(codes(shuffled(r, some))).toEqual(first);
      expect(first.length).toBeGreaterThanOrEqual(2);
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
