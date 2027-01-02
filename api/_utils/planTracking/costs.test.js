// api/_utils/planTracking/costs.test.js
//
// DEFAULT 1, THE COST OF A TRADE, ASKED BY EVERY TRADE. defaults.js says of its costOf: "Every trade of model.js asks it".
// While the cost is nothing, a trade that stopped asking would change no number, and no row could say so. So here the one
// place answers a made-up cost, and every line must lose it once for each of its trades. This is not the shipped cost:
// defaults.test.js holds that it is 0, and that the lines are "before costs".

import { describe, it, expect, vi } from 'vitest';
import { EVENTS } from './constants.js';
import { trackedOf } from './model.js';
import { FUND, et, finishedNight, kaseOf, planOf, pricesOf, stopEnding } from './__fixtures__/tracking.js';

const COST = 0.1;
vi.mock('./defaults.js', async (original) => ({ ...(await original()), costOf: () => 0.1 }));

const near = (got, want) => { expect(typeof got).toBe('number'); expect(got).toBeCloseTo(want, 9); };
// one flat price for the stock and one for the fund: every move of a line is then a cost
const world = (cases) => ({
  plan: planOf(), asOfMs: et('2027-01-20', 9), through: '2027-01-19',
  prices: { stock: pricesOf('2027-01-05', '2027-01-19', 50.3), fund: pricesOf('2027-01-05', '2027-01-19', 200.7) }, breaks: { stock: {}, fund: {} },
  cases, casesNight: '2027-01-19', nights: finishedNight('2027-01-05'), health: [],
});

describe('every trade asks the one place what it costs', () => {
  it('the plan\'s four trades (the starter\'s buy, the addition\'s buy and sale, the last sale) cost it four times; each whole line\'s two, twice', () => {
    const out = trackedOf(world([kaseOf('2027-01-05', { ending: stopEnding('2027-01-08') })]));
    expect(out.events.map((e) => e.kind)).toEqual([EVENTS.starterBuy, EVENTS.additionBuy, EVENTS.additionSale, EVENTS.lastSale]);
    near(out.lines.plan.result, -4 * COST);
    near(out.lines.stock.result, -2 * COST);
    near(out.lines.fund.result, -2 * COST);
    expect(out.lines.fund.symbol).toBe(FUND.fund);
  });
  it('with no pattern: the starter\'s buy and the last sale, twice; and an addition still held at the last sale, three times', () => {
    const alone = trackedOf(world([]));
    expect(alone.events.map((e) => e.kind)).toEqual([EVENTS.starterBuy, EVENTS.lastSale]);
    near(alone.lines.plan.result, -2 * COST);
    const held = trackedOf(world([kaseOf('2027-01-05')]));
    expect(held.events.map((e) => e.kind)).toEqual([EVENTS.starterBuy, EVENTS.additionBuy, EVENTS.lastSale]);
    near(held.lines.plan.result, -3 * COST);
  });
});
