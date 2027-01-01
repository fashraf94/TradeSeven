// @vitest-environment jsdom
//
// src/components/Flagship/missing.jsdom.test.jsx
//
// WITH SOMETHING MISSING, ON THE SCREEN. A stock without any price, a rival with
// three stocks, a coach that has not answered: a live game can lack a good deal
// that the sample always has (__fixtures__/live.js). Whatever it is, every part
// of the game still opens on the three screens, and none of them tells what
// nobody knows then. What is said instead is in model/live.test.js.

import { describe, expect, it } from 'vitest';
import { MISSING, gameWith, noPriceFor } from './__fixtures__/live.js';
import { SCREENS, all, around, before, buttons, loaded, onScreen, press, render, said, sound, text } from './__fixtures__/onScreen.js';
import { createSampleGame } from '../../flagship/sample/sampleGame.js';
import FlagshipGame from './FlagshipGame';

onScreen();

const showing = (when) => Object.keys(MISSING).filter((name) => [when, 'both'].includes(MISSING[name].shows ?? 'week'));
const startOf = (name) => (name.includes('at the check') ? 'check' : 'wednesday');
/** A game without it, on a screen so wide; without a name one that has everything. */
function open(width, startAt, name) {
  const { change = (facts) => facts, still = [] } = MISSING[name] ?? {};
  noPriceFor(...still);
  window.innerWidth = width;
  const game = gameWith(createSampleGame({ startAt, calm: true }), change);
  render(null);
  render(<FlagshipGame game={game} />);
  return game;
}
/** Every part of the week, then the first of theirs and some free agents, each tapped and on its own page, and what all of it says. */
async function week(game, width, free) {
  const words = await around(game, width), facts = game.snapshot(), theirs = facts.rivalLineup(facts.day)[0];
  for (const symbol of [theirs, ...free].filter(Boolean)) {
    const look = (how) => { sound(game); words[`${symbol}, ${how}`] = text(); };
    press(symbol === theirs ? 'Match' : 'Free agents');
    press(all('button').find((b) => said(b).startsWith(`${symbol}, `)) ?? new RegExp(`\\b${symbol}\\b`));
    look('tapped');
    const see = buttons(new RegExp(`^(See|Look).*\\b${symbol}$`)).pop();
    if (!see) continue; // a free agent without a plan has "Make a plan" there
    press(see);
    await loaded();
    look('on its page');
    press(/^Close/);
  }
  return words;
}
/** Where it is said, and what. */
const tells = (words, what) => Object.entries(words).filter(([, says]) => what.test(says)).map(([part, says]) => `${part}: ${says.match(what)[0]}`);

describe.each(SCREENS)('before the week, on %s', (_, width) => {
  it.each(showing('before'))('everything opens, has its name and its words, and tells nothing nobody knows, when %s', async (name) => {
    const { never, symbol } = MISSING[name];
    expect(tells(await before(open(width, 'loadout', name), symbol), never)).toEqual([]);
  });
});

describe.each(SCREENS)('on %s', (_, width) => {
  it.each(showing('week'))('everything opens, has its name and its words, and tells nothing nobody knows, when %s', async (name) => {
    const { never, still = [], symbol } = MISSING[name], game = open(width, startOf(name), name);
    expect(tells(await week(game, width, [symbol ?? still.find((s) => game.snapshot().sideOf(s) === 'free')]), never)).toEqual([]);
  });
});

it('all that is said as long as nothing is missing', async () => {
  const words = { before: [], wednesday: [], check: [] };
  for (const [, width] of SCREENS) {
    for (const symbol of ['GEV', 'PWR']) words.before.push(await before(open(width, 'loadout'), symbol));
    words.wednesday.push(await week(open(width, 'wednesday'), width, ['NRG', 'PWR']));
    words.check.push(await week(open(width, 'check'), width, []));
  }
  const unsaid = (names, when) => names.filter((name) => !words[when(name)].some((said) => tells(said, MISSING[name].never).length));
  expect([unsaid(showing('before'), () => 'before'), unsaid(showing('week'), startOf)]).toEqual([[], []]);
});
