// @vitest-environment jsdom
//
// src/components/Flagship/realWeek.jsdom.test.jsx
//
// A WHOLE REAL WEEK AT EVERY STOP, against computer teams: every tab, every
// part of the Huddle and a stock's own pages, on each of the three screens. The
// prices are made up (src/flagship/__fixtures__/feed.js) and come in by hand.

import { act, createElement } from 'react';
import { expect, it } from 'vitest';
import { PHONE, SCREENS, around, buttons, has, onScreen, press, render, sound, text, until, wait } from './__fixtures__/onScreen.js';
import { madeUpFeed } from '../../flagship/__fixtures__/feed.js';
import { WEEK, byHand } from '../../flagship/__fixtures__/real.js';
import { NOW } from '../../flagship/__fixtures__/route.js';
import { createRealGame } from '../../flagship/real/realGame.js';
import { weekSessions } from '../../flagship/week.js';
import FlagshipGame from './FlagshipGame';

onScreen({ now: NOW });

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], SHORT = weekSessions('2026-12-28');
/** Each stop of a week: its phase, its day, and what the clock says it does there. */
const STOPS = (last) => [
  ['before', 0, 'Mon 9:10 AM. Start Monday'], ['check', 0, 'Mon 2:00 PM. Open the Huddle'], ['after', 0, 'Mon 4:00 PM. Start Tuesday'],
  ['after', 1, 'Tue 4:00 PM. Go to Wednesday'], ['before', 2, 'Wed 8:30 AM. Start Wednesday'],
  ...Array.from({ length: last - 2 }, (_, k) => ['after', 2 + k, `${DAYS[2 + k].slice(0, 3)} 4:00 PM. Start ${DAYS[3 + k]}`]),
  ['check', last, `${DAYS[last].slice(0, 3)} 2:00 PM. Open the Huddle`], ['over', last, `${DAYS[last].slice(0, 3)} Final. Play the week again`],
];

it.each([...SCREENS.map(([name, width], k) => [name, width, WEEK, k + 1]), ['a phone, in a week of four days', PHONE, SHORT, 4]])('every word and every number is there, on %s', async (_, width, week, seed) => {
  const prices = byHand({ feed: madeUpFeed({ now: NOW, seed }) }), game = createRealGame({ week, prices }), facts = () => game.snapshot(), phone = width === PHONE, stops = [];
  const comes = (what) => act(() => { prices[what](); game.catchUp(); }), clock = () => buttons(/^(Mon|Tue|Wed|Thu|Fri) /)[0];
  window.innerWidth = width;
  render(createElement(FlagshipGame, { game }));
  sound(game);
  expect(has('Enter the draft')).toBe(false);
  comes('days');
  sound(game);
  press('Enter the draft');
  for (let round = 1; round <= 7; round += 2) { await until(() => !facts().state.draft.running); sound(game); press(/^Draft /); await wait(900); }
  await until(() => has('Go to your match'));
  press('Go to your match');
  await around(game, width, facts().lineup(0)[0]); // the half hours are still coming in
  comes('bars');
  for (;;) {
    const { phase, day } = facts();
    stops.push([phase, day, clock().getAttribute('aria-label') ?? clock().textContent]);
    await around(game, width, facts().lineup(day)[stops.length % 7]);
    if (phase === 'over') break;
    if (phase !== 'check' || phone) press(clock());
    if (phase === 'check') { press(/^Side with/); if (phone) press('Close the Huddle'); press('Match'); }
    await until(() => facts().phase !== 'open' && (facts().phase !== phase || facts().day !== day));
  }
  expect(stops).toEqual(STOPS(week.length - 1));
  expect(text()).not.toMatch(/Maya|Theo|Sam\b/); // nobody of the sample's plays here
});
