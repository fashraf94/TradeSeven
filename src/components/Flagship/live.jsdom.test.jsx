// @vitest-environment jsdom
//
// src/components/Flagship/live.jsdom.test.jsx
//
// A LIVE WEEK ON THE SCREEN. The week of Presidents' Day has four days. Its two
// agents agree at 2:00 PM, or one of them has no answer, and a stock may not
// trade at all. None of that happens in the sample, so here it is pressed
// through on the three screens. What else can be missing is in
// missing.jsdom.test.jsx, and what the words have to be in model/live.test.js
// and model/holiday.test.js.

import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { gameWith, gameWithout, theySay } from './__fixtures__/live.js';
import { PHONE, SCREENS, around, buttons, dialog, has, loaded, onScreen, press, render, said, show, sound, text, until } from './__fixtures__/onScreen.js';
import { createSampleGame } from '../../flagship/sample/sampleGame.js';
import FlagshipGame from './FlagshipGame';

vi.mock('../../flagship/week.js', async (original) => { const real = await original(); return { ...real, weekSessions: () => real.weekSessions('2027-02-15') }; });

onScreen();

/** Starts the first day and looks on, with the Huddle open, until it says this. */
async function runUntil(words, width, game) {
  press(/^Tue 9:10 AM/);
  if (width === PHONE) press(/^Huddle\. /);
  await until(() => words.test(document.body.textContent)); // the time too, which a screen reader is not told while a day runs
  sound(game);
}
async function runToTheClose(width, game) { await until(() => game.snapshot().phase === 'after'); if (width === PHONE) press('Close the Huddle'); }
/** How strongly each agent's line to the player is lit, Shadow's first. */
const lines = () => [...document.querySelectorAll('svg[viewBox="0 0 42 12"]')].map((line) => Number(line.style.opacity));

describe.each(SCREENS)('on %s', (_, width) => {
  it('a week of four days is a whole week', async () => {
    const game = show(width, { startAt: 'check', calm: true });
    act(() => game.act.answer('coach'));
    expect([...document.querySelectorAll('thead th')].slice(1).map(said)).toEqual(['Tue', 'Wed', 'Thu', 'Fri']);
    expect(has('Tue 4:00 PM. Go to Thursday')).toBe(true); // Wednesday asks nothing of the player
    const words = await around(game, width);
    expect(words.Lineup).toMatch(/Tuesday's lineup .*Which day: Tue Wed /);
    expect(words.Plans).toMatch(/Wednesday's seven plans .*Tue 2:00 Plan check .*Thu 8:30 One free agent .*Fri 2:00 Plan check/);
    press(/^GEV, your /);
    press('See the plan, GEV');
    await loaded();
    press(/^How did we play it this week/);
    const days = [...dialog().querySelectorAll('div')].find((el) => el.style.gridTemplateColumns === 'repeat(4, minmax(0, 1fr))');
    expect([...days.children].map((day) => day.firstElementChild.textContent)).toEqual(['Tue', 'Wed', 'Thu', 'Fri']);
  });

  it('two who agree are both beside the player, and nobody asks anything', async () => {
    theySay(() => ({ shadow: 'bank', coach: 'bank' }));
    const game = show(width, { startAt: 'monday' });
    await runUntil(/They agreed: bank GEV/, width, game);
    expect([lines(), has(/^Side with/), /They need you/.test(text())]).toEqual([[1, 1], false, false]);
    await runToTheClose(width, game);
    const words = await around(game, width);
    expect(words.Match).toMatch(/GEV, your Star, \+58 points, \+2\.9%, Banked/);
    expect(words.Now).toMatch(/Tuesday is yours 132 to 112\. The call on GEV cost 83\. .*Tue 2:00 Banked GEV, both agreed \(Shadow, Coach\)/);
    expect(words.Record).toMatch(/Tue They agreed: bank GEV \u221283/);
    if (words.Analysis) expect(words.Analysis).toMatch(/They agreed, Tuesday \u221283/);
  });

  it('with one who has no answer the plan goes on, and that is nobody\'s call', async () => {
    theySay(() => ({ shadow: 'bank', coach: null }));
    const game = show(width, { startAt: 'monday' });
    await runUntil(/The plan goes on/, width, game);
    expect([lines(), has(/^Side with/)]).toEqual([[0.7, 0.7], false]);
    await runToTheClose(width, game);
    const words = await around(game, width);
    expect(words.Now).toMatch(/Tuesday is yours 215 to 112\. Shadow .*Tue 2:00 GEV's plan went on, they did not both answer Tue 8:00/);
    expect(words.Record).toMatch(/Tue They did not both answer, so GEV's plan went on \+83/);
  });

  it('a trade of two places that the bell was faster than puts the stock down, and nobody speaks of homework', () => {
    const game = createSampleGame({ startAt: 'monday' }), late = (symbol) => ({ ok: false, why: 'locked', symbol });
    window.innerWidth = width;
    render(<FlagshipGame game={{ ...game, act: { ...game.act, trade: late } }} />);
    ['Lineup', /^MU, Core/, /^GEV, Star/].forEach((name) => press(name));
    expect([has(/picked up|trade places with it/), has('See the plan, MU'), /homework/.test(text())]).toEqual([false, false, false]);
    sound(game);
  });

  it('two calls of one week that read the same are two rows of the record', () => {
    const one = { symbol: 'GEV', week: 'week 1', text: '', did: 'You sided with Coach: keep GEV\'s plan', right: 'coach' };
    window.innerWidth = width;
    render(<FlagshipGame game={gameWith(createSampleGame({ startAt: 'monday' }), (facts) => ({ ...facts, pastSplits: [{ ...one, day: 'Fri', worth: 24 }, { ...one, day: 'Mon', worth: 31 }] }))} />);
    if (width === PHONE) press(/^Huddle\. /);
    press('Record');
    expect(buttons(/^Wk 1/).map(said)).toEqual(['Wk 1 You sided with Coach: keep GEV\'s plan +24', 'Wk 1 You sided with Coach: keep GEV\'s plan +31']);
  });

  it('a stock that does not trade says so wherever it stands', async () => {
    const game = gameWithout(createSampleGame({ startAt: 'monday' }), 'GEV');
    window.innerWidth = width;
    render(<FlagshipGame game={game} />);
    await runUntil(/10:30 AM/, width, game);
    if (width === PHONE) press('Close the Huddle');
    const words = await around(game, width);
    expect(words.Match).toMatch(/GEV, your Star, No price yet/);
    expect(words.Lineup).toMatch(/GEV, Star, No price yet, \+141 if it works, \u221258 if it fails/);
    expect(words.Now).toMatch(/See the plan for GEV, No price .*It has no price yet\./);
    expect(words.Chart).toMatch(/GE Vernova (Fits|In) your direction \$598\.00 Close/); // the last close, and no move
    act(() => game.act.play()); // it runs on to 2:00 PM and past it, whoever is silent
    await until(() => game.snapshot().phase === 'check');
    sound(game);
  });
});
