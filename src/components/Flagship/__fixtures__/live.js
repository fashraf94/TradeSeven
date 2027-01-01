// src/components/Flagship/__fixtures__/live.js
//
// WHAT ONLY A LIVE WEEK BRINGS, for the tests. In the sample the two agents
// always split at 2:00 PM and every stock always has a price. In a live game
// they can agree, one of them can have no answer, and a stock can stand still
// all day. A test that imports this file before anything else of the game can
// say so.

import { afterEach, vi } from 'vitest';

const live = vi.hoisted(() => ({ views: null, still: [] }));
vi.mock('../../../flagship/sample/opinions.js', async (original) => { const real = await original(); return { ...real, viewsAtCheck: (check, ...rest) => live.views?.(check) ?? real.viewsAtCheck(check, ...rest) }; });
vi.mock('../../../flagship/sample/market.js', async (original) => { const real = await original(); return { ...real, barsOf: (symbol, ...when) => (live.still.includes(symbol) ? [] : real.barsOf(symbol, ...when)) }; });
afterEach(() => { live.views = null; live.still = []; });

/**
 * What the two say at every check of this test, instead of what the sample's would.
 * @param {(check: Object) => { shadow: string|null, coach: string|null }} views null = no answer
 */
export const theySay = (views) => { live.views = views; };
/** These stocks have no price at all during any day of this test. */
export const noPriceFor = (...symbols) => { live.still = symbols; };

/** What a live market tells about a stock that has not traded today: its last close, and no move. */
export const withoutPrice = (facts, symbol) => ({
  ...facts, track: (s) => (s === symbol ? [] : facts.track(s)), price: (s) => (s === symbol ? facts.closeBefore(s, facts.day) : facts.price(s)), dayMove: (s) => (s === symbol ? null : facts.dayMove(s)),
});
/** The same as a game that a screen can show. */
export function gameWithout(game, symbol) {
  let from = null, told = null;
  noPriceFor(symbol);
  return { ...game, snapshot: () => { const facts = game.snapshot(); if (facts !== from) { from = facts; told = withoutPrice(facts, symbol); } return told; } };
}
