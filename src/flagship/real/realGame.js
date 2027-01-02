// src/flagship/real/realGame.js
//
// A REAL WEEK WHILE ITS PRICES COME IN. The player can change what they bring
// from the first moment on. The draft opens once every stock's days are there,
// and the first bell can ring once the half hours are.

import { createGame } from '../solo/game.js';
import { realWeek } from './realWeek.js';

/** What the week waits for now: how many series of the half that is coming in are there, and how long the rest takes at most, in ms. Null once it waits for nothing. */
const comingOf = ({ done, of, days, bars, left }) => (bars ? null : { done: days ? done - of / 2 : done, of: of / 2, left });

/**
 * @param {Object} o
 * @param {Array} o.week       its trading days (weeks.js)
 * @param {Object} o.prices    where they come from (prices.js)
 * @param {Object} [o.loadout] what the player brings
 * @param {boolean} [o.calm]
 * @returns {Object|null} a game like ../solo/game.js, with `catchUp`, which takes in what has come since and returns false
 *   when this week cannot be played after all: the prices stopped, or some of them are not there. Null when that is known already.
 */
export function createRealGame({ week, prices, loadout, calm = false }) {
  const worldOf = (now) => (now.stoppedAt ? null : realWeek({ week, days: now.days, bars: now.bars, coming: comingOf(now) }));
  let at = prices.snapshot(), world = worldOf(at);
  if (!world) return null;
  const game = createGame({ world, loadout, calm });
  const catchUp = () => {
    const now = prices.snapshot();
    if (now === at) return true;
    world = now.stoppedAt || now.days !== at.days || now.bars !== at.bars ? worldOf(now) : { ...world, COMING: comingOf(now) }; // its market is only made again when there is more of it
    at = now;
    if (world) game.bring(world);
    return !!world;
  };
  return { ...game, catchUp };
}
