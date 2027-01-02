// @vitest-environment jsdom
//
// src/components/Flagship/weeks.jsdom.test.jsx
//
// THE CHOICE OF A WEEK, in the preview as League shows it: the sample, which
// asks nobody, and the real weeks, whose prices come in while the player goes
// on. When they stop, the sample is back and says so. The prices are made up,
// and the route they come from is played by the test
// (src/flagship/__fixtures__/route.js): nothing leaves it.

import { act, createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PHONE, ROOMY, SCREENS, all, buttons, has, onScreen, press, render, reopen, said, text, touch, until, wait } from './__fixtures__/onScreen.js';
import { daysInstead, madeUpFeed } from '../../flagship/__fixtures__/feed.js';
import { NOW, playedRoute } from '../../flagship/__fixtures__/route.js';

onScreen({ now: NOW });

/** How long after the one before it a request goes out, in ms, and how long all of them take. */
const APART = 2600, HALF = 50 * APART, MINUTE = 60_000;
const SAMPLE = 'Sample week. Prices and results are made up.', REAL = "Real prices. The agents' notes are samples.";

/** The preview on a page that was just opened, with a route that answers as the test says. `come` is the player who leaves League and comes back. */
async function open(width, o) {
  const route = playedRoute(o);
  vi.stubGlobal('fetch', route.fetch);
  vi.resetModules(); // the page keeps its prices for as long as it is open, so each test opens a new one
  const { default: Preview } = await import('./FlagshipPreview'), come = () => { window.innerWidth = width; render(createElement(Preview, { isDesktop: width !== PHONE })); };
  come();
  return { ...route, come };
}
/** The line on top of every page, and what a screen reader has been told by itself. */
const line = () => all('[role="note"]').map((el) => el.textContent).join(' | '), told = () => document.querySelector('[role="status"]').textContent;
const offered = () => all('[aria-label="Which week"] button').map((b) => `${said(b)}${b.getAttribute('aria-pressed') === 'true' ? ', on' : ''}`);
/** What the week's clock says, and nothing while the sample's day runs: there it is no button. */
const CLOCK = /^(Mon|Tue|Wed|Thu|Fri) /, clock = () => buttons(CLOCK).map(said)[0] ?? '';
const takeCoach = (name) => [/^Coach: /, name, 'Use this coach'].forEach((what) => press(what));
/** From the first page to the first morning, with the draft left to the team. */
async function toMonday() { press('Enter the draft'); press('Let the team finish my draft'); await until(() => has('Go to your match')); press('Go to your match'); }
/** On from there to the last bell, by pressing what the clock offers and siding with Shadow. */
async function toTheEnd() {
  for (let n = 0; n < 500 && !/Final/.test(clock()); n += 1) {
    if (/Open the Huddle/.test(clock())) ['2:00 PM', 'Side with Shadow', 'Close the Huddle'].forEach((what) => press(new RegExp(what)));
    else if (/\. (Start|Go to) /.test(clock())) press(CLOCK);
    await wait(600);
  }
}

describe('the choice on the first page', () => {
  it.each(SCREENS)('is the sample or a real week that is over, and the sample is on, on %s', async (_, width) => {
    const { sent } = await open(width);
    expect(offered()).toEqual(['Sample week Made up, on', 'Dec 14 to 18 Real prices', 'Dec 28 to 31 Real prices']);
    expect([line(), told(), has('Enter the draft')]).toEqual([SAMPLE, '', true]);
    await wait(10 * MINUTE);
    expect(sent).toEqual([]);
  });

  it('leaves the sample as it always was: from the first page to the last bell, and into the next week, nobody is asked', async () => {
    const { sent } = await open(PHONE);
    await toMonday();
    await toTheEnd();
    expect([clock(), line()]).toEqual(['Fri Final. Play the week again', SAMPLE]);
    press(CLOCK);
    expect([offered()[0], sent]).toEqual(['Sample week Made up, on', []]);
  });
});

describe('a real week', () => {
  it.each([['a phone', PHONE], ['a desktop', ROOMY]])('brings its prices in while the player goes on with it, on %s', async (_, width) => {
    const { sent, addresses } = await open(width), log = vi.spyOn(console, 'log'), page = Object.keys(window);
    press('Dec 14 to 18 Real prices');
    expect(offered()).toEqual(['Sample week Made up', 'Dec 14 to 18 Real prices, on', 'Dec 28 to 31 Real prices']);
    expect([line(), told()]).toEqual(['Real prices are coming in: 0 of 100.', 'Real prices are coming in.']);
    expect(buttons('The draft opens in about 2 minutes')[0].disabled).toBe(true);
    takeCoach('Contrarian'); // what the player brings can be changed meanwhile, and stays
    await wait(MINUTE);
    expect([line(), has('The draft opens in about a minute')]).toEqual(['Real prices are coming in: 24 of 100.', true]);
    await wait(HALF - MINUTE);
    expect([line(), told(), has('Enter the draft'), has(/^Coach: Contrarian/)]).toEqual(['Real prices are coming in: 50 of 100.', 'The draft is open.', true, true]);
    await toMonday();
    touch(CLOCK, { at: 0 }); // nobody can ring the bell before the prices are there
    expect([clock(), buttons(CLOCK)[0].getAttribute('aria-disabled')]).toEqual(['Mon 9:10 AM. Monday can start in about 2 minutes, once the prices are in', 'true']);
    expect(text()).toContain('Monday can start in about 2 minutes');
    await wait(HALF);
    expect([line(), told(), clock()]).toEqual([REAL, 'All the prices are in.', 'Mon 9:10 AM. Start Monday']);
    await wait(10 * MINUTE);
    expect([sent.length, new Set(addresses()).size]).toEqual([100, 100]);
    // nothing of it is written down anywhere, or within reach of the rest of the page (what is saved, onScreen looks at)
    expect([log.mock.calls, document.cookie, Object.keys(window)]).toEqual([[], '', page]);
  });

  it('is played to its last bell, and the other one after it costs nothing more', async () => {
    const { sent } = await open(PHONE);
    press('Dec 14 to 18 Real prices');
    takeCoach('Contrarian');
    await wait(2 * HALF);
    await toMonday();
    await toTheEnd();
    expect([clock(), line()]).toEqual(['Fri Final. Play the week again', REAL]);
    press(CLOCK);
    expect(offered()).toEqual(['Sample week Made up', 'Dec 14 to 18 Real prices, on', 'Dec 28 to 31 Real prices']);
    press('Dec 28 to 31 Real prices');
    expect([line(), has('Enter the draft'), has(/^Coach: Contrarian/)]).toEqual([REAL, true, true]);
    await toMonday();
    await toTheEnd();
    expect([clock(), sent.length]).toEqual(['Thu Final. Play the week again', 100]);
  });

  it('asks for nothing more once the player is back on the sample, and goes on where it was when they choose it again', async () => {
    const { sent, addresses } = await open(PHONE);
    press('Dec 14 to 18 Real prices');
    await wait(10 * APART);
    takeCoach('Contrarian');
    press('Sample week Made up');
    const so = sent.length;
    expect([line(), told(), has(/^Coach: Contrarian/), so]).toEqual([SAMPLE, '', true, 11]);
    await wait(10 * MINUTE);
    expect([line(), sent.length]).toEqual([SAMPLE, so]);
    press('Dec 28 to 31 Real prices'); // any of them goes on with the same prices
    expect(line()).toBe('Real prices are coming in: 11 of 100.');
    await wait(2 * HALF);
    expect([line(), sent.length, new Set(addresses()).size]).toEqual([REAL, 100, 100]);
  });

  it('asks for nothing more once the player has left, and goes on where it was when they come back to it', async () => {
    const { sent, addresses, come } = await open(PHONE);
    press('Dec 14 to 18 Real prices');
    await wait(20 * APART);
    reopen(); // the player leaves League
    await wait(10 * MINUTE);
    expect(sent).toHaveLength(21);
    come();
    expect([line(), offered()[0]]).toEqual([SAMPLE, 'Sample week Made up, on']);
    await wait(10 * MINUTE);
    expect(sent).toHaveLength(21); // not before they choose it
    press('Dec 14 to 18 Real prices');
    await wait(2 * HALF);
    expect([line(), sent.length, new Set(addresses()).size]).toEqual([REAL, 100, 100]);
  });
});

describe('a page that is not on the screen', () => {
  let hidden;
  afterEach(() => { delete navigator.wakeLock; });
  /** A device that can keep its screen on for a page: how often it was asked, and how many such promises hold. */
  const canStayOn = (willing = true) => {
    const held = new Set(), asked = [], give = () => { const lock = { release: async () => { held.delete(lock); } }; held.add(lock); return lock; };
    Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async (what) => { asked.push(what); if (!willing) throw new Error('low battery'); return give(); } } });
    return { held, asked };
  };
  const look = (seen) => act(() => { hidden = !seen; document.dispatchEvent(new Event('visibilitychange')); });
  /** The preview on a phone, which has no mouse, or on a computer, with a real week whose prices are coming in. */
  async function begin(phone) {
    hidden = false;
    vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden);
    vi.stubGlobal('matchMedia', (query) => ({ matches: phone && query === '(pointer: coarse)', addEventListener: () => {}, removeEventListener: () => {} }));
    const route = await open(phone ? PHONE : ROOMY);
    press('Dec 14 to 18 Real prices');
    await wait(10 * APART);
    expect(route.sent).toHaveLength(11);
    return route;
  }

  it('asks for nothing on a phone, which would cut it off, and goes on where it was once the player is back', async () => {
    const { sent, addresses } = await begin(true);
    look(false);
    await wait(10 * MINUTE);
    look(false);
    expect([sent.length, line()]).toEqual([11, 'Real prices are coming in: 11 of 100.']);
    look(true); look(true);
    await wait(2 * HALF);
    expect([line(), sent.length, new Set(addresses()).size]).toEqual([REAL, 100, 100]);
  });

  it('is not waited for by somebody who has gone back to the sample meanwhile', async () => {
    const { sent } = await begin(true);
    look(false);
    press('Sample week Made up');
    look(true);
    await wait(10 * MINUTE);
    expect([line(), sent.length]).toEqual([SAMPLE, 11]);
  });

  it('does not come about by itself on a phone: the screen stays on until all the prices are in, and no longer', async () => {
    const { held, asked } = canStayOn();
    await begin(true);
    expect([asked, held.size]).toEqual([['screen'], 1]);
    look(false);
    held.clear(); // the phone takes it back
    await wait(MINUTE);
    expect(asked).toHaveLength(1);
    look(true);
    await wait(0);
    expect([asked.length, held.size]).toEqual([2, 1]);
    await wait(2 * HALF);
    expect([line(), asked.length, held.size]).toEqual([REAL, 2, 0]);
  });

  it('goes dark as always in the sample, on a computer, and on a phone that will not stay on', async () => {
    const { held, asked } = canStayOn();
    await begin(true);
    press('Sample week Made up');
    await wait(0);
    expect([asked.length, held.size]).toEqual([1, 0]);
    look(true);
    expect(asked).toHaveLength(1);
    const computer = canStayOn();
    await begin(false);
    expect(computer.asked).toEqual([]);
    const tired = canStayOn(false);
    await begin(true);
    await wait(2 * HALF);
    expect([tired.asked, line()]).toEqual([['screen'], REAL]);
  });

  it('goes on behind another tab of a computer', async () => {
    const { sent } = await begin(false);
    look(false);
    await wait(2 * HALF);
    expect([line(), sent.length]).toEqual([REAL, 100]);
  });
});

describe('a real week that cannot be played', () => {
  const ways = [
    ['the route refuses it', { status: 429, body: { error: 'Rate limit exceeded' } }], ['the route has nothing', { status: 404, body: {} }], ['the feed fails', { status: 502, body: {} }],
    ['nobody answers', { fails: true }], ['an answer never comes', { silent: true }], ['an answer is no list of prices', { body: '<!doctype html>' }], ['an answer is empty', { body: { data: [] } }],
  ];
  it.each(ways)('gives way to the sample with the same loadout when %s, and nothing is asked again', async (_, says) => {
    const { sent } = await open(PHONE, { says: (n) => (n === 12 ? says : undefined) });
    press('Dec 14 to 18 Real prices');
    takeCoach('Contrarian');
    await wait(MINUTE + 30_000);
    const symbol = new URLSearchParams(sent[11].address.split('?')[1]).get('symbol'), says12 = `Real prices stopped at ${symbol}. This is the sample week.`;
    expect([line(), told(), sent.length, has(/^Coach: Contrarian/), has('Enter the draft')]).toEqual([says12, says12, 12, true, true]);
    expect(offered()).toEqual([]); // there is no other week to choose any more
    await wait(10 * MINUTE);
    await toMonday();
    expect([sent.length, line(), text().includes('Dip Society')]).toEqual([12, says12, true]);
  });

  it.each([['a phone', PHONE], ['a desktop', ROOMY]])('takes the player back to the first page when the half hours stop on the first morning, on %s', async (_, width) => {
    const feed = madeUpFeed({ now: NOW }), { sent } = await open(width, { feed, says: (n, address) => (n === 70 ? daysInstead(feed.answerTo(address), feed.answerTo(address.replace('5m', '1d')).body.data) : undefined) }); // the route gives days in their place
    press('Dec 14 to 18 Real prices');
    await wait(HALF);
    await toMonday();
    press('Lineup');
    await wait(HALF);
    expect(line()).toMatch(/^Real prices stopped at [A-Z]+\. This is the sample week\.$/);
    expect([sent.length, has('Enter the draft'), has('Lineup')]).toEqual([70, true, false]);
  });

  it('is only the one whose prices are missing: the other can still be chosen', async () => {
    const all14 = ({ date }) => date >= '2026-12-14' && date <= '2026-12-18', { sent } = await open(PHONE, { feed: madeUpFeed({ now: NOW, lacks: { SPY: all14, QQQ: all14 } }) });
    press('Dec 14 to 18 Real prices');
    await wait(2 * HALF);
    expect([line(), told()]).toEqual(Array(2).fill('Prices are missing for Dec 14 to 18. This is the sample week.'));
    expect(offered()).toEqual(['Sample week Made up, on', 'Dec 28 to 31 Real prices']);
    press('Dec 28 to 31 Real prices');
    expect([line(), has('Enter the draft'), sent.length]).toEqual([REAL, true, 100]);
  });
});
