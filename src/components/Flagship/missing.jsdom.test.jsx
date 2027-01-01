// @vitest-environment jsdom
//
// src/components/Flagship/missing.jsdom.test.jsx
//
// WITH SOMETHING MISSING, ON THE SCREEN. A stock without any price, a rival with
// three stocks, a coach that has not answered: a live game can lack a good deal
// that the sample always has (__fixtures__/live.js). Whatever it is, every part
// of the game still opens on the three screens. What is said then is in
// model/live.test.js.

import { describe, it } from 'vitest';
import { MISSING, gameWith, noPriceFor } from './__fixtures__/live.js';
import { SCREENS, all, around, before, onScreen, press, render, said, sound } from './__fixtures__/onScreen.js';
import { createSampleGame } from '../../flagship/sample/sampleGame.js';
import FlagshipGame from './FlagshipGame';

onScreen();

const showing = (when) => Object.keys(MISSING).filter((name) => [when, 'both'].includes(MISSING[name].shows ?? 'week'));
/** A game without it, on a screen so wide. */
function open(name, width, startAt) {
  const { change, still = [] } = MISSING[name];
  noPriceFor(...still);
  window.innerWidth = width;
  const game = gameWith(createSampleGame({ startAt, calm: true }), change);
  render(<FlagshipGame game={game} />);
  return game;
}

describe.each(SCREENS)('before the week, on %s', (_, width) => {
  it.each(showing('before'))('everything opens, and has its name and its words, when %s', async (name) => { await before(open(name, width, 'loadout'), MISSING[name].symbol); });
});

describe.each(SCREENS)('on %s', (_, width) => {
  it.each(showing('week'))('everything opens, and has its name and its words, when %s', async (name) => {
    const game = open(name, width, name.includes('at the check') ? 'check' : 'wednesday'), facts = game.snapshot(), { still = [], symbol: other } = MISSING[name], theirs = facts.rivalLineup(facts.day)[0];
    await around(game, width);
    for (const symbol of [theirs, other ?? still.find((s) => facts.sideOf(s) === 'free')].filter(Boolean)) {
      if (symbol !== theirs) press('Free agents');
      press(all('button').find((b) => said(b).startsWith(`${symbol}, `)) ?? new RegExp(`\\b${symbol}\\b`));
      sound(game);
    }
  });
});
