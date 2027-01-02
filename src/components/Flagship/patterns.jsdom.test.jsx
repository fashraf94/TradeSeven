// @vitest-environment jsdom
//
// src/components/Flagship/patterns.jsdom.test.jsx
//
// THE PATTERNS ON A SCREEN: why a plan is the way it is, "Play the pattern" on
// the two pages that have it, and the Record by pattern with its plans to play
// again. The player is the one of Ideas and has its own tests there; here the
// game puts it in its place, so what counts is when it starts, what it does
// with the keyboard and the view, and what it shows when. Its frames come one
// at a time, when a test lets them.

import { act, createElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PHONE, ROOMY, all, buttons, draw, has, isOn, loaded, onScreen, press, render, said, scrolls, show, showAs, sound, text } from './__fixtures__/onScreen.js';
import { answer, play as ahead, week } from './__fixtures__/moments.js';
import { USUAL } from '../../flagship/__fixtures__/weeks.js';
import PatternRecord from './huddle/PatternRecord';
import { recordModel } from './model/recordModel';
import { replayOf } from './model/replayModel';
import WhyPart from './page/WhyPart';
import PatternPlay from './parts/PatternPlay';

onScreen();

/** The browser's frames: the player asks for the next one only while it plays. */
const frames = { at: 0, next: null };
beforeEach(() => {
  Object.assign(frames, { at: 0, next: null });
  vi.stubGlobal('requestAnimationFrame', (run) => { frames.next = run; return 1; });
  vi.stubGlobal('cancelAnimationFrame', () => { frames.next = null; });
});
/** Lets so much time go by in frames; the player takes 80 ms of each at most. */
const run = (ms = 60_000) => act(() => { for (let left = ms; left > 0 && frames.next; left -= 80) { const go = frames.next; frames.next = null; go(frames.at += 80); } });
/** The bar's one button: what it says now, and whether the keyboard is on it. */
const bar = () => { const b = document.querySelector('[data-hub-plan-play]'); return b && [b.querySelector('span span').textContent, b === document.activeElement]; };
/** What a screen reader was told last about a step. */
const told = () => [...document.querySelectorAll('[role="status"]')].map((el) => el.textContent).filter((words) => words.startsWith('Step')).pop() ?? '';
/** The step over the chart, and whether the two prices are there instead. */
const over = () => [document.querySelector('[data-hub-plan-lit]')?.dataset.hubPlanLit ?? null, !!document.querySelector('[data-hub-plan-tiles]')];
const chartIs = () => !!document.querySelector('[data-hub-plan-price-chart]');
/** The two averages under the chart, with their prices once the whole of it is there. */
const averages = () => [...document.querySelectorAll('[data-hub-plan-average]')].map((el) => (el.style.visibility === 'hidden' ? '' : el.textContent));
const BAR = { rest: 'Play the pattern', pause: 'Pause', on: 'Keep playing', again: 'Play it again' };
/** Presses the bar's button. */
const tap = () => press(document.querySelector('[data-hub-plan-play]'));

/** The icons in a part of the screen, by their names in the app's set. */
const icons = (el) => [...el.querySelectorAll('svg.lucide')].map((svg) => [...svg.classList].find((name) => name.startsWith('lucide-')).slice(7));
/** Parts with nothing in them: a line of a reason that is not there leaves no gap. */
const gaps = (el) => [...el.querySelectorAll('div')].filter((d) => !d.childNodes.length || d.textContent === '').filter((d) => !d.querySelector('svg, i')).length;

/** Opens a stock of ours on its own page. */
function open(symbol, { width = PHONE, calm = false, startAt = 'monday', view } = {}) {
  const game = show(width, { startAt, calm });
  press(new RegExp(`^${symbol}, your `));
  press(new RegExp(`^See .*${symbol}|^See (the|how|its)`));
  if (view) press(view);
  return game;
}
const why = () => all('section').find((s) => s.getAttribute('aria-label') === 'Why this plan');

describe('why a plan is the way it is', () => {
  it('a bold plan on a new high: the pattern, a reason beside each price, and the way to the other patterns', () => {
    const game = open('GEV');
    expect(said(why())).toMatch(/^Why this plan: The pattern Coach's pick New High It closed over its old high \(\$572\.61\) on Friday\. Bold, because a new high can fall back to the old one before it runs on\. Get out \$570\.69 Just under the old high it broke through \(\$572\.61, Jan 15\)\. It fell this far on 1 of its last 20 days\. Bank \$636\.28 Nothing is in its way, so it goes for the biggest bomb, the TenBagger\. It rose this far on none of its last 20 days\. Play the pattern /);
    expect(said(why())).toMatch(/Its chart also shows Steady Climb and All Three Up\. See them all$/);
    expect(said(why())).not.toContain('What it watches');
    press('See them all');
    expect([isOn('Chart'), isOn(/^Patterns/), chartIs()]).toEqual([true, true, false]);
    sound(game);
  });

  it('a safe plan says what it watches, with the prices at which it leaves', () => {
    open('HOOD');
    expect(said(why())).toContain('What it watches It leaves as soon as one of them falls 0.7 of a normal day. SPY the market leaves at $679.88 XLF banks and money leaves at $53.88 Play the pattern');
    expect(why().querySelectorAll('svg path[stroke-dasharray]')).toHaveLength(2); // the price it leaves at, on the way of each fund
    expect([said(why()).includes('Its chart also shows'), gaps(why().lastElementChild.previousElementSibling), why().lastElementChild.textContent.length > 0]).toEqual([false, 0, true]); // it is the only one on its chart
  });

  it('a style of the player\'s own without a pattern for it says so, and leads to the ones that are there', () => {
    const game = open('HOOD');
    press(/^Bold, No pattern today: /);
    expect(said(why())).toMatch(/^Why this plan: Why this plan No bold pattern on its chart today It plays Bold because you said so\. Its chart does show All Three Up\. See its patterns Get out /);
    expect([bar(), said(why()).includes('What it watches')]).toEqual([null, false]);
    sound(game);
    press('See its patterns');
    expect([isOn('Chart'), isOn(/^Patterns/)]).toEqual([true, true]);
  });

  it.each([['a phone', PHONE], ['a desktop', ROOMY]])('the small card of a stock names the pattern where the plan is changed, and says when the chart has none of that kind, on %s', (_, width) => {
    show(width, { startAt: 'monday' });
    press(/^HOOD, your /);
    const safe = 'All Three Up\u221224+61', bold = 'No bold pattern today\u221274+187', says = () => [safe, bold].filter((words) => document.body.textContent.includes(words)); // the name right over the plan's own line
    expect(says()).toEqual([safe]);
    press(/^Bold$/);
    expect(says()).toEqual([bold]);
    press(/^Safe$/);
    expect(says()).toEqual([safe]);
  });

  it('one that is wider or closer than usual says so under its price, and a raised plan has no price to bank at', () => {
    const price = { price: '$95.00', line: 'Just under its 20-day average ($95.20).', width: 'closer than usual', seen: null }, part = { pattern: null, none: { title: 'No safe pattern on its chart today', line: 'It plays Safe because you said so.', others: '' }, also: '', watch: null };
    draw(WhyPart, { why: { ...part, out: price, bank: { price: null, line: 'We raised it, so it runs to the close.', width: '', seen: null } }, replay: null, bold: 0, symbol: 'GEV', name: 'GE Vernova', planDay: 0, calm: false, onAll: () => {} });
    expect(gaps(why())).toBe(0);
    expect(text()).toBe('Why this plan: Why this plan No safe pattern on its chart today It plays Safe because you said so. Get out $95.00 closer than usual Just under its 20-day average ($95.20). Bank The close We raised it, so it runs to the close.');
    expect(has()).toBe(false);
  });

  it('a fund that has turned is written in the color of a loss', () => {
    const fund = { symbol: 'SPY', name: 'the market', leaves: 'left at $679.88', now: '\u22120.9%', way: -1, turned: true, line: { path: 'M0 0L100 100', at: 80 } }, still = { ...fund, symbol: 'XLF', leaves: 'leaves at $53.88', now: '', way: 0, turned: false, line: { path: 'M0 0L100 0', at: null } };
    const bare = { price: '$95.00', line: 'It gets its usual room.', width: '', seen: null }, part = draw(WhyPart, { why: { pattern: null, none: { title: 'None', line: 'None.', others: '' }, also: '', out: bare, bank: bare, watch: { line: 'SPY turned down, so the plan left at 11:30 AM.', funds: [fund, still, { ...still, symbol: 'XLK', line: null }] } }, replay: null, bold: 0, symbol: 'GEV', name: '', planDay: 0, calm: false, onAll: () => {} });
    const [left, leaves] = ['left at', 'leaves at'].map((words) => [...part.querySelectorAll('div')].find((el) => !el.children.length && el.textContent.startsWith(words)).style.color), strokes = [...part.querySelectorAll('svg')].map((svg) => [...svg.querySelectorAll('path')].map((p) => [p.getAttribute('d'), p.style.stroke]));
    expect(left).not.toBe(leaves);
    expect(strokes).toEqual([[['M0 80H100', left], ['M0 0L100 100', left]], [['M0 0L100 0', expect.not.stringContaining(left)]]]); // one without closes has no way to draw
  });
});

describe('the pattern of a plan plays on the Analysis page', () => {
  it('at rest it is the bar alone; it plays step by step to the two prices, and plays again', () => {
    open('GEV');
    expect([bar(), chartIs(), told(), frames.next, has('Close the replay')]).toEqual([[BAR.rest, false], false, '', null, false]);
    tap();
    expect([bar(), chartIs(), frames.next !== null]).toEqual([[BAR.pause, true], true, true]);
    run(2000); // 50 candles to the old high at 45 ms each: the first step has not lit yet
    expect([told(), over(), averages()]).toEqual(['', [null, false], ['', '']]);
    run(800);
    expect([told(), over()]).toEqual(['Step 1. It had an old high. On Jan 15 it reached $572.61 and turned back.', ['1', false]]);
    run();
    expect([bar(), over(), frames.next, averages()]).toEqual([[BAR.again, true], [null, true], null, ['$556.66', '$510.31']]);
    expect(said(document.querySelector('[data-hub-plan-top]'))).toBe('Target $636.28 6.4% above the start Stop $570.69 4.6% below the start The target is 1.4 times as far as the stop.');
    tap();
    expect([bar(), over()]).toEqual([[BAR.pause, true], [null, false]]);
  });

  it('it stops where it is and goes on from there, and a step\'s own button goes to that step', () => {
    open('GEV');
    tap();
    run(4000);
    const before = told();
    tap();
    expect([bar()[0], frames.next, told()]).toEqual([BAR.on, null, before]);
    press('Step 4. It is still above it.');
    expect([told().slice(0, 7), bar()[0]]).toEqual(['Step 4.', BAR.on]); // it was still, so it stays still
    tap();
    run(3200);
    expect(told()).toBe('Step 5. That sets the two prices. A bold plan banks at $636.28, the target, and gets out at $570.69, the stop.');
  });

  it('it goes to the top of its view when it opens, and gives the keyboard back to its button when it is closed', () => {
    const game = open('GEV');
    scrolls.length = 0;
    tap();
    expect(scrolls.map(({ how, el, to }) => [how, el.hasAttribute('data-scroll'), to.behavior])).toEqual([['scrollTo', true, 'smooth']]);
    run(1000);
    expect(scrolls).toHaveLength(1); // once, not with every frame
    sound(game);
    press('Close the replay');
    expect([bar(), chartIs(), frames.next, told()]).toEqual([[BAR.rest, true], false, null, '']);
  });

  it('the top of its view is a little over the bar, and never over the start of the page', () => {
    const game = open('GEV'), view = why().closest('[data-scroll]'), box = document.querySelector('[data-hub-plan-bar]').parentElement, at = (el, top) => { el.getBoundingClientRect = () => ({ top }); };
    const goesTo = (scrolled, viewTop, boxTop) => { view.scrollTop = scrolled; at(view, viewTop); at(box, boxTop); scrolls.length = 0; tap(); press('Close the replay'); return scrolls[0].to.top; };
    expect([goesTo(500, 100, 400), goesTo(0, 100, 104)]).toEqual([792, 0]);
    sound(game);
  });

  it('for a player who wants nothing to move it opens on its end and goes on by a step at a time', () => {
    open('GEV', { calm: true });
    scrolls.length = 0;
    tap();
    expect([bar(), frames.next, over(), scrolls[0].to.behavior]).toEqual([[BAR.again, true], null, [null, true], 'auto']);
    const steps = [];
    for (let n = 0; n < 5; n += 1) { tap(); steps.push(told().slice(0, 7)); }
    expect(steps).toEqual(['Step 1.', 'Step 2.', 'Step 3.', 'Step 4.', 'Step 5.']);
  });

  it('a screen reader can read every step without playing it', () => {
    open('GEV');
    const list = document.querySelector('[data-hub-plan-steps]');
    expect([...list.querySelectorAll('li')].map((li) => said(li).split(' Holds ')[0])).toEqual(['It had an old high', 'It broke through', 'More was traded than usual', 'It is still above it', 'That sets the two prices']);
  });
});

describe('every pattern plays on the Chart page', () => {
  const row = (id) => document.querySelector(`[data-pattern="${id}"]`), rows = () => [...document.querySelectorAll('[data-pattern]')].map((el) => [el.dataset.pattern, el.getAttribute('aria-pressed')]);

  it('the ones on the chart first, then how far each other one got', async () => {
    const game = open('GEV', { view: 'Chart' });
    await loaded();
    expect(rows()).toEqual(['newHigh', 'threeUp', 'climb', 'pullback', 'reclaim', 'dip', 'bounce', 'knock'].map((id) => [id, 'false']));
    expect(said(row('newHigh'))).toBe('Play New High, Bold, the plan rests on it, 4 of 4 checks hold. It closed over its old high ($572.61) on Friday.');
    expect(said(row('pullback'))).toBe('Play Pullback and Resume, Balanced, 4 of 5 checks hold. The close ($598.00) is over the limit of $588.02, so it has run too far already.');
    expect(text()).toMatch(/On its chart today play any of them .* Not on its chart today how far each one got /);
    sound(game);
  });

  it('a chart with none of them says so, and each can still be played as far as it got', async () => {
    show(PHONE, { startAt: 'monday' });
    press("TSLA, Maya's Star");
    press(/^Look closer/);
    press('Chart');
    await loaded();
    expect([said(buttons(/^Patterns/)[0]), rows().length]).toEqual(['Patterns none today', 8]);
    expect(text()).toContain('Coach checks');
    expect(text()).toMatch(/ None of the eight is on its chart today\. Play one to see how far it got\. Not on its chart today how far each one got Play /);
    expect(text()).not.toContain('On its chart today play any of them');
    press(row('threeUp'));
    expect(bar()).toEqual([BAR.pause, true]);
  });

  it('a press plays one in the place of the candles, by itself and with the keyboard on its button', async () => {
    const game = open('GEV', { view: 'Chart' });
    await loaded();
    expect(document.querySelectorAll('[data-chart]')).toHaveLength(1);
    press(row('climb'));
    expect([document.querySelectorAll('[data-chart]').length, chartIs(), bar(), frames.next !== null]).toEqual([0, true, [BAR.pause, true], true]);
    expect([rows().filter(([, on]) => on === 'true'), text().includes('Steady Climb Balanced Back to the chart It is climbing, and its lows keep rising.')]).toEqual([[['climb', 'true']], true]);
    run();
    expect([bar(), over()]).toEqual([[BAR.again, true], [null, true]]);
    sound(game);
  });

  it('another one takes its place from its own start, and the candles come back with the keyboard on the one that played', async () => {
    open('GEV', { view: 'Chart' });
    await loaded();
    press(row('climb'));
    run();
    press(row('threeUp'));
    expect([bar(), told(), rows().filter(([, on]) => on === 'true').map(([id]) => id)]).toEqual([[BAR.pause, true], '', ['threeUp']]);
    for (const way of [0, 1]) { // over the replay, and under its steps
      const back = buttons('Back to the chart');
      expect(back).toHaveLength(2);
      press(back[way]);
      expect([chartIs(), document.querySelectorAll('[data-chart]').length, document.activeElement === row('threeUp'), frames.next]).toEqual([false, 1, true, null]);
      press(row('threeUp'));
    }
  });

  it('one that is not there plays up to the check that ended it, and has no prices', async () => {
    open('GEV', { view: 'Chart' });
    await loaded();
    press(row('pullback'));
    run();
    expect([bar()[0], over(), told()]).toEqual([BAR.again, ['5', false], 'Step 5. It is not stretched. The close ($598.00) is over the limit of $588.02, so it has run too far already.']);
    expect(has('Step 6. That sets the two prices.')).toBe(false);
    press(row('knock'));
    run();
    expect(told()).toMatch(/^Step 2\. It is right under it\. It closed at \$598\.00\. It is not under that high \(\$572\.61\) any more\.$/);
  });

  it('on the next morning there is another chart, so the candles come back', async () => {
    const game = open('GEV', { view: 'Chart', startAt: 'check', calm: true });
    await loaded();
    press(row('newHigh'));
    expect(chartIs()).toBe(true);
    act(() => { game.act.answer('coach'); });
    await loaded();
    expect([game.snapshot().phase, chartIs(), rows().some(([, on]) => on === 'true')]).toEqual(['after', false, false]);
  });

  it('the other two cards keep what plays', async () => {
    open('GEV', { view: 'Chart' });
    await loaded();
    press(row('newHigh'));
    press(/^Levels/);
    expect([chartIs(), rows(), text().includes('Reward against risk')]).toEqual([true, [], true]);
    press(/^Patterns/);
    expect(rows().filter(([, on]) => on === 'true')).toEqual([['newHigh', 'true']]);
  });
});

describe('the player by itself', () => {
  const facts = week('monday'), picture = (pattern, symbol = 'GEV') => replayOf(facts, { symbol, pattern, planDay: 0, start: facts.startOn(symbol, 0) });
  const give = (props) => render(createElement(PatternPlay, { symbol: 'GEV', name: 'GE Vernova', ...props }));

  it('a picture that is the same again leaves the play as it is, and another one waits until it is closed', () => {
    give({ picture: picture('newHigh') });
    tap();
    run(8000);
    const was = told();
    give({ picture: picture('newHigh') });
    expect([told(), bar()[0]]).toEqual([was, BAR.pause]);
    give({ picture: picture('climb') });
    expect([told(), bar()[0], said(document.querySelector('[data-hub-plan-steps] li'))]).toEqual([was, BAR.pause, expect.stringMatching(/^It had an old high/)]);
    press('Close the replay');
    expect([bar()[0], said(document.querySelector('[data-hub-plan-steps] li'))]).toEqual([BAR.rest, expect.stringMatching(/^The trend is up/)]);
    tap();
    run();
    expect(told()).toMatch(/^Step 4\. That sets the two prices\. A balanced plan banks at /);
  });

  it('one that started by itself waits for the next picture too', () => {
    give({ picture: picture('newHigh'), starts: true });
    give({ picture: picture('climb'), starts: true });
    run(4000);
    expect([bar()[0], told().slice(0, 25)]).toEqual([BAR.pause, 'Step 1. It had an old hig']);
  });

  it('one that changes while nothing plays is the new one at once', () => {
    give({ picture: picture('newHigh') });
    give({ picture: picture('climb') });
    expect(said(document.querySelector('[data-hub-plan-steps] li'))).toMatch(/^The trend is up/);
  });

  it('one that starts by itself has its head on top, the chart before the bar, and says when it is closed', () => {
    const shut = vi.fn();
    give({ picture: picture('newHigh'), starts: true, head: createElement('h3', null, 'New High'), close: 'Back to the list', onClose: shut });
    const place = (selector) => [...document.querySelectorAll('h3, [data-hub-plan-price-chart], [data-hub-plan-bar], [data-hub-plan-steps]')].indexOf(document.querySelector(selector));
    expect(['h3', '[data-hub-plan-price-chart]', '[data-hub-plan-bar]', '[data-hub-plan-steps]'].map(place)).toEqual([0, 1, 2, 3]);
    expect([bar(), shut.mock.calls.length]).toEqual([[BAR.pause, true], 0]);
    press('Back to the list');
    expect([shut.mock.calls.length, bar()]).toEqual([1, [BAR.rest, true]]);
    give({ picture: picture('newHigh') }); // without a start of its own the bar comes first
    tap();
    expect(['[data-hub-plan-bar]', '[data-hub-plan-price-chart]', '[data-hub-plan-steps]'].map(place)).toEqual([0, 1, 2]);
  });

  it('the chart goes by the company\'s name, or by its symbol where it has none', () => {
    give({ picture: picture('newHigh') });
    tap();
    const label = () => document.querySelector('[data-hub-plan-price-chart]').getAttribute('aria-label');
    expect(label()).toMatch(/^Price chart of GE Vernova, 60 market days to /);
    give({ picture: picture('newHigh'), name: '' });
    expect(label()).toMatch(/^Price chart of GEV, /);
  });

  it('when it goes away it asks for no frame any more', () => {
    give({ picture: picture('newHigh') });
    tap();
    expect(frames.next).not.toBeNull();
    render(null);
    expect(frames.next).toBeNull();
  });
});

describe('the Record by pattern', () => {
  const won = week('wednesday', USUAL.wednesday, ahead, answer('shadow'));
  const record = (facts = won, onSee = () => {}) => draw(PatternRecord, { facts, patterns: recordModel(facts).patterns, calm: false, onSee });
  const openOnes = () => buttons().filter((b) => b.getAttribute('aria-expanded') === 'true').map((b) => said(b).split(',')[0]), plans = () => [...document.querySelectorAll('[data-plan]')].map((el) => el.dataset.plan);

  it('each pattern says how its plans ended and what they made', () => {
    record();
    expect(buttons().map(said)).toEqual([
      'Steady Climb, Balanced. 13 ran to the close: +159', 'New High, Bold. 12 ran to the close: +260', 'Pullback and Resume, Balanced. 1 got out, 5 ran to the close: \u22124', 'All Three Up, Safe. 2 ran to the close: +48', 'No pattern. 1 banked, 1 ran to the close: +263',
    ]);
    expect([openOnes(), plans()]).toEqual([[], []]);
    expect(buttons().map((b) => [icons(b), [...b.querySelectorAll('span[aria-hidden]')].filter((el) => el.children.length === 3).length])).toEqual([1, 1, 1, 1, 0].map((marks) => [['chevron-right'], marks])); // no kind of plan belongs to having no pattern
  });

  it('opens on its plans, the newest first, one pattern at a time', () => {
    record();
    press(/^Pullback and Resume/);
    expect([openOnes(), plans()]).toEqual([['Pullback and Resume'], ['2:VST', '1:MU', '1:HOOD', '1:VST', '0:MU', '0:VST']]);
    expect(said(document.querySelector('[data-plan="1:VST"]'))).toBe('Play VST, Tue. Got out at $185.59: \u221244');
    expect([icons(buttons(/^Pullback/)[0]), icons(document.querySelector('[data-plan="1:VST"]'))]).toEqual([['chevron-down'], ['play']]);
    press(/^All Three Up/);
    expect([openOnes(), plans()]).toEqual([['All Three Up'], ['3:RCL', '0:HOOD']]);
    press(/^All Three Up/);
    expect([openOnes(), plans()]).toEqual([[], []]);
  });

  it('a plan plays again on the chart of its morning, with what it was and how it ended over it', () => {
    record();
    press(/^Pullback and Resume/);
    press('Play VST, Tue. Got out at $185.59: \u221244');
    expect([plans(), bar(), document.querySelector('h4').textContent, document.querySelector('h4').parentElement.nextElementSibling.textContent]).toEqual([[], [BAR.pause, true], 'VST on Tuesday', 'Balanced plan on Pullback and Resume. Got out at $185.59: \u221244']);
    run();
    expect(said(document.querySelector('[data-hub-plan-tiles]'))).toMatch(/ Stop \$185\.59 /); // the same price as the one it got out at
  });

  it('both ways back bring the list with the keyboard on the plan that played', () => {
    record();
    press(/^Pullback and Resume/);
    for (const way of [0, 1]) {
      press(/^Play VST, Mon\. /);
      const back = buttons('Back to the list');
      expect(back).toHaveLength(2);
      press(back[way]);
      expect([plans().length, document.activeElement.dataset.plan, frames.next]).toEqual([6, '0:VST', null]);
    }
  });

  it('opening another pattern ends the one that plays, and the keyboard stays where it was pressed', () => {
    record();
    press(/^Pullback and Resume/);
    press(/^Play VST, Mon\. /);
    press(/^New High/);
    expect([openOnes(), bar(), said(document.activeElement).split(',')[0]]).toEqual([['New High'], null, 'New High']);
    press(/^Pullback and Resume/);
    expect([bar(), plans().length]).toEqual([null, 6]); // it does not play on by itself
  });

  it('a plan without a pattern has nothing to play, so it leads to the page of its stock', () => {
    const seen = vi.fn();
    record(won, seen);
    press(/^No pattern/);
    expect(buttons(/^See /).map((b) => [said(b), icons(b)])).toEqual([['See NRG, Fri. Bold. Banked at $188.84: +239', ['chevron-right']], ['See NRG, Thu. Bold. Ran to the close: +24', ['chevron-right']]]);
    press(/^See NRG, Fri/);
    expect([seen.mock.calls, bar(), plans()]).toEqual([[['NRG']], null, ['4:NRG', '3:NRG']]);
  });

  it('a part of the score that was lost is written in the color of a loss', () => {
    const el = record(), ink = (words) => [...el.querySelectorAll('span')].find((s) => s.textContent === words).style.color;
    expect(ink('\u22124')).not.toBe(ink('+159'));
  });

  it.each([['a phone', PHONE], ['a desktop', ROOMY]])('stands in the Huddle\'s Record once plans are over, on %s', (_, width) => {
    const game = show(width, { startAt: 'monday', calm: true });
    if (width === PHONE) press(/^Huddle\. /);
    press('Record');
    expect(text()).not.toContain('By pattern');
    act(() => { game.act.play(); game.act.answer('coach'); });
    expect(text()).toContain('By pattern Open one to play its plans again, on the chart as it stood that morning.');
    press(/^New High, Bold\. 3 ran to the close: \+181$/);
    press('Play GEV, Mon. Ran to the close: +145');
    expect([bar(), frames.next]).toEqual([[BAR.again, true], null]); // nothing moves for a player who wants that
    sound(game);
  });
});

it('a coach that plays safe has its plans under All Three Up, and the ones that left when SPY turned say so', () => {
  const game = showAs(PHONE, 'guardian', 'measured', 'shop');
  act(() => { game.act.play(); game.act.answer('coach'); game.act.play(); game.act.play(); });
  press(/^Huddle\. /);
  press('Record');
  press(/^All Three Up, Safe\. /);
  expect(buttons(/^Play .*Left when SPY turned/).map(said).sort()).toEqual(['Play COST, Tue. Left when SPY turned: +10', 'Play ETN, Tue. Left when SPY turned: \u22127', 'Play ISRG, Tue. Left when SPY turned: 0', 'Play SHOP, Tue. Left when SPY turned: +2']);
});
