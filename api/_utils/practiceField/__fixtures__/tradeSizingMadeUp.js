// api/_utils/practiceField/__fixtures__/tradeSizingMadeUp.js
//
// Beta task 6.2: many made-up setups on made-up books, from a fixed seed, for the sizing rule's properties at the
// choice (tradeSizing.properties.test.js), at the fill (tradeSizingFill.test.js) and over a window of fills
// (tradeSizingBook.test.js). NO PRICE HERE IS REAL.
//
// Every kept setup is made by the scan's own functions (tradeSizingCases.js `setupOf` on `pullbackLevels`), so its
// stop is the one its rule works out from its low and its range, and its close check, its band and its three sessions
// are the scan's own answers. `roomsOf` is the second arithmetic: what each limit leaves and what one share takes of
// it, in exact fractions of whole numbers, sharing nothing with the rule's own decimals.

import {
  SIGNAL, ENTRY, DAY_AFTER_SALE, TIERS, WINDOW, sessionsBack, setupOf, pullbackLevels, lowFor, pricePaid,
  ratio, whole, plus, less, times, smaller, notBelowZero, centsDown, centsUp, claimOf,
} from './tradeSizingCases.js';

/** The session after the made-up setups' entry session: a chosen plan that fills then is in another window than theirs. */
const DAY_AFTER_ENTRY = '2026-06-12';

/** A fixed sequence of numbers in [0, 1) from a seed (mulberry32): the same cases on every run. */
export function sequenceOf(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const wholeOf = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
export const fourPlaces = (x) => Math.max(1, Math.floor(x * 10000)) / 10000;
export const pick = (r, list) => list[wholeOf(r, 0, list.length - 1)];
export const shuffled = (r, list) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) { const j = wholeOf(r, 0, i); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
};

/** One made-up setup on one made-up book: every input known, every check passed, the standard or the low option. */
export function madeUp(r, n) {
  const closeCents = wholeOf(r, 250, 90_000);
  const close = closeCents / 100;
  const tier = { ...pick(r, Object.values(TIERS)) };
  const paid = pricePaid(close, (tier.slippageBps + tier.spreadProxyBps) / 10000);
  const kind = r();
  const quiet = kind < 0.2; // a stock that hardly moves: a small loss of a share, so a large position
  // and one that never fell at all, with its stop just past 3%: the only place the 20% limit for one stock can bind on a
  // book that holds none of it (the budget buys more than 20% of the book only when a share plans to lose under 3.33%
  // of its price)
  const still = kind < 0.1;
  // and one whose average range is about its whole price: the allowance alone passes the price paid, so each new
  // share's stressed loss is capped at the price paid
  const wild = kind > 0.96;
  // The stop is placed against the PRICE PAID, where the money answer judges it: from just past 3% to just short of 8%
  // under it. Against the close that reaches under 3%: a stop the scan itself read as too close is among them.
  const stop = fourPlaces(paid * (1 - (still ? 0.0301 + r() * 0.0008 : 0.0301 + r() * 0.0498)));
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

  const symbol = `M${n}`;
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
    const made = {
      // now and then the book already holds the setup's own stock, under another setup: the 20% is for the stock
      id: `P${n}_${i}`, symbol: r() < 0.15 ? symbol : `P${i}`, state: r() < 0.3 ? 'chosen' : 'open',
      shares: Math.max(1, Math.floor((worth / price) * 1e6)) / 1e6,
      price,
      stop: fourPlaces(price * (fallen ? 0.7 + r() * 2 : risen ? 0.5 + r() * 0.3 : 0.86 + r() * 0.17)), // above the price now and then: a position below its stop
      plannedLossPerShare: Math.round((whenBought + allowance) * 10000) / 10000,
      allowancePerShare: allowance,
    };
    // A chosen plan says which window it fills in. Every other one fills on the setup's own entry session (and, where
    // it is in the setup's own stock, shares that stock's volume limits with it); the rest fill the session after. No
    // number is drawn for it, so every case is the one it was before a plan had to say. It says its claim on cash too:
    // its shares at its price, rounded up to the cent. AND ITS ID IS THE SCAN'S OWN, NAMING ITS STOCK (`{session}_
    // {symbol}_{family}`): the rule holds every chosen plan's record to the stock its id names. The last part tells
    // the book's plans apart; no number is drawn for it either. AND ITS ID NAMES THE NIGHT BEFORE ITS ENTRY SESSION
    // (Astra, 25 Dec 2026, question 25: the rule holds every chosen plan's entry session to the one its id gives): a
    // plan that fills on the setup's own entry session is of the setup's own night, and one that fills the session
    // after is of the night after, which is the setup's entry session. (Until Part 4 every one carried the setup's
    // own night, whatever session it filled on.)
    const fillsWithTheSetup = i % 2 === 0;
    return made.state === 'chosen'
      ? { ...made, id: `${fillsWithTheSetup ? SIGNAL : ENTRY}_${made.symbol}_p${i}`, entrySession: fillsWithTheSetup ? ENTRY : DAY_AFTER_ENTRY, window: WINDOW, reservedCents: claimOf(made) }
      : made;
  };
  const bookKind = r();
  // a book one risen position has brought to within a tenth of its joint stressed limit: the limit with least room left
  const nearlyFull = bookKind < 0.08;
  // a new book: nothing held, all of its cash free (a still stock is more often met by one)
  const fresh = !nearlyFull && bookKind < (still ? 0.6 : 0.2);
  let positions = [];
  if (nearlyFull) {
    const price = wholeOf(r, 1_000, 80_000) / 100;
    const heldStop = fourPlaces(price * 0.5);
    const allowance = fourPlaces(price * 0.01);
    // each share's stressed loss is its distance to the stop plus its allowance: shares enough to use 90% to 99.9% of the 8%
    const shares = Math.max(1, Math.floor((((equityCents / 100) * 0.08 * (0.9 + r() * 0.099)) / (price - heldStop + allowance)) * 1e6)) / 1e6;
    positions = [{ id: `P${n}_0`, symbol: 'P0', state: 'open', shares, price, stop: heldStop, plannedLossPerShare: Math.round((fourPlaces(price * 0.02) + allowance) * 10000) / 10000, allowancePerShare: allowance }];
  } else if (!fresh) positions = Array.from({ length: wholeOf(r, 1, 5) }, (_, i) => heldPosition(i));
  const freeShare = fresh ? 1 : nearlyFull ? 0.4 + r() * 0.4 : r() < 0.15 ? r() * 0.2 : r();
  return {
    setup: setupOf(pullbackLevels({ close, low: lowFor(stop, atr), atr, high: fourPlaces(close * (1.1 + r() * 0.2)) }), { symbol }),
    option: pick(r, ['low', 'standard']),
    book: { equityCents, freeCashCents: Math.floor(equityCents * freeShare), marksSession: SIGNAL, positions },
    prices: {
      fallWindow: { ok: true, sessions: dates, bars, restated: [], window: { from: dates[60], to: dates[0], sessions: 61, required: 61 } },
      fallWindowTrusted: true,
      dollarVolume: { ok: true, value: daily.reduce((a, b) => a + b, 0) / 20, daily, window: { from: dates[19], to: dates[0], sessions: 20, required: 20 }, restated: [] },
    },
    cost: { tier, known: true },
    health: { state: pick(r, ['not_checked', 'holding']), checkOwed: r() < 0.2 },
    report: r() < 0.5 ? { known: true, touches: DAY_AFTER_SALE } : { known: false },
  };
}

/** `count` made-up inputs from one seed. */
export function madeUpInputs(seed, count) {
  const sequence = sequenceOf(seed);
  return Array.from({ length: count }, (_, n) => madeUp(sequence, n));
}

export const cents = (c) => ({ n: BigInt(c), d: 100n });
export const microShares = (m) => ({ n: BigInt(m), d: 1_000_000n });

/**
 * What a list of positions uses of the book's limits, by the second arithmetic: each at its `price` (an open position's
 * mark, a chosen plan's planned price paid), its planned loss and its allowance of a share as recorded. `value` is by
 * stock; `claimCents` is the cash the list holds, each position's value rounded up to the cent.
 */
export function usesOf(positions) {
  let risk = whole(0);
  let distance = whole(0);
  let joint = whole(0);
  let claimCents = 0n;
  const value = new Map();
  for (const p of positions) {
    const n = ratio(p.shares);
    const gap = notBelowZero(less(ratio(p.price), ratio(p.stop)));
    const worth = times(n, ratio(p.price));
    risk = plus(risk, times(n, ratio(p.plannedLossPerShare)));
    distance = plus(distance, times(n, gap));
    joint = plus(joint, times(n, smaller(plus(gap, ratio(p.allowancePerShare)), ratio(p.price))));
    value.set(p.symbol, plus(value.get(p.symbol) ?? whole(0), worth));
    claimCents += (worth.n * 100n + worth.d - 1n) / worth.d;
  }
  return { risk, distance, joint, value, claimCents };
}

/** The share of marked equity each offered option plans to lose, written again here. */
const BUDGET_SHARE = Object.freeze({ low: whole(1, 300), standard: whole(2, 300) });

/**
 * What each limit of the choice leaves in dollars and what one share takes of it, worked from the inputs by the second
 * arithmetic. `mark` is the price the trade is worked on (the signal close unless another is given) and `leaveOut` the
 * id of a position to leave out of every sum (at a fill, the plan's own reservation).
 */
export function roomsOf(x, { mark = x.setup.levels.close, leaveOut = null } = {}) {
  const fraction = (x.cost.tier.slippageBps + x.cost.tier.spreadProxyBps) / 10000;
  const paidNumber = pricePaid(mark, fraction);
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
  let sameStock = whole(0);
  // the stock's other chosen plans in the setup's own window: their planned dollars are taken off its daily volume
  let sameWindow = whole(0);
  for (const p of x.book.positions) {
    if (p.id === leaveOut) continue;
    const n = ratio(p.shares);
    const gap = notBelowZero(less(ratio(p.price), ratio(p.stop)));
    risk = plus(risk, times(n, ratio(p.plannedLossPerShare)));
    distance = plus(distance, times(n, gap));
    joint = plus(joint, times(n, smaller(plus(gap, ratio(p.allowancePerShare)), ratio(p.price))));
    // one stock across the book: what is already in the setup's own stock, at each position's price
    if (p.symbol === x.setup.symbol) sameStock = plus(sameStock, times(n, ratio(p.price)));
    if (p.symbol === x.setup.symbol && p.state === 'chosen' && p.entrySession === x.setup.entrySession) sameWindow = plus(sameWindow, times(n, ratio(p.price)));
  }
  const equity = x.book.equityCents;
  return {
    numbers: { paid: paidNumber, loss: lossNumber, g, allowance, allowanceAsFloats: x.setup.levels.atr + overnight + cost },
    rooms: {
      budget: { room: times(cents(equity), BUDGET_SHARE[x.option]), per: L },
      cash_kept_free: { room: cents(BigInt(x.book.freeCashCents) - centsUp(equity, 10)), per: E },
      planned_risk: { room: less(cents(centsDown(equity, 3)), risk), per: L },
      stop_distance: { room: less(cents(centsDown(equity, 8)), distance), per: toStop },
      joint_stressed_loss: { room: less(cents(centsDown(equity, 8)), joint), per: smaller(plus(toStop, allowance), E) },
      single_position: { room: less(cents(centsDown(equity, 20)), sameStock), per: E },
      daily_volume: { room: less(times(ratio(x.prices.dollarVolume.value), whole(1, 1000)), sameWindow), per: E },
    },
  };
}
