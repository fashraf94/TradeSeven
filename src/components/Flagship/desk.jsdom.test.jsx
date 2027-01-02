// @vitest-environment jsdom
//
// src/components/Flagship/desk.jsdom.test.jsx
//
// THE DESKTOP, THE LOADOUT AND THE DRAFT, LINE BY LINE. Somebody who had not
// built the game wrote down how these could go wrong without any test noticing.
// Each of those mistakes has its answer here: which number stands where, what a
// press does, what is said to somebody who cannot see, what a screen says, who
// is who, what can be seen and reached, and what is left behind. The phone's
// own screens are in phone.jsdom.test.jsx.

import { act, createElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { MISSING, gameWith } from './__fixtures__/live.js';
import { PHONE, ROOMY, SCREENS, all, breakChart, buttons, caught, dialog, draw, has, key, loaded, onScreen, over, press, render, reopen, said, scrolls, show, text, until, wait } from './__fixtures__/onScreen.js';
import { createSampleGame } from '../../flagship/sample/sampleGame.js';
import FlagshipGame from './FlagshipGame';
import { Figure } from './parts/Figure';

onScreen();

const HUDDLE = /^Huddle\. /, TEAL = 'var(--ft-teal)', GOLD = 'var(--ft-gold)', VIOLET = /--ft-purple\b/;
/** Opens the game on a screen so wide where a test begins, and presses the way there. */
function go(width, start, ...names) { const game = show(width, typeof start === 'string' ? { startAt: start } : start); names.forEach((name) => press(name)); return game; }
/** The same with a game that can be without something (__fixtures__/live.js). */
function live(width, startAt, change, ...names) { window.innerWidth = width; render(createElement(FlagshipGame, { game: gameWith(createSampleGame({ startAt }), change) })); names.forEach((name) => press(name)); }

const inside = (el, selector = '*') => [...el.querySelectorAll(selector)];
/** The element whose whole text this is. */
const word = (words, el = document.body) => inside(el).find((x) => !x.children.length && x.textContent === words);
const group = (name) => all(`[role="group"][aria-label="${name}"]`).pop();
/** The Huddle beside the screen, and the part of it that scrolls. */
const huddle = () => document.querySelector('aside'), scroller = () => huddle().querySelector('[data-scroll]');
/** The stocks on the draft's board. */
const board = () => buttons().filter((b) => b.closest('ul'));
/** Whose figures stand in a part of the screen, and how they feel. */
const who = (box) => inside(box, '[data-figure]').map(({ dataset }) => `${dataset.figure}, ${dataset.side}, ${dataset.mood}`);
/** The player leaves the rest of the draft to the team, as soon as it is their turn again. */
const finish = async () => { await until(() => has(/^Let the team/)); press(/^Let the team/); await until(() => has('Go to your match')); };
/** This part of the screen has another size than the window. */
function sized(is, size) {
  const box = Element.prototype.getBoundingClientRect;
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function measured() { return is(this) ? { ...box.call(this), ...size } : box.call(this); });
}

// ── Which number stands where ───────────────────────────────────────────────

describe('which number stands where', () => {
  it('a stock\'s page has the price of now at its top, not the one its plan started at', () => {
    go(ROOMY, 'check', 'GEV, your Star', /^See /);
    expect(said(dialog().querySelector('header'))).toBe('GEV GE Vernova In your direction $615.34 up 2.9% Close GEV');
  });

  it('each head of the board stands over its own column', () => {
    go(ROOMY, 'draft');
    const [, ...heads] = word('The board').parentElement.children, [, , ...cells] = buttons(/^GEV, GE Vernova/)[0].children;
    expect(heads.slice(0, 4).map((head, n) => [head.textContent, cells[n].textContent])).toEqual([['Lately', 'Uptrend holding'], ['Normal day', '3.2%'], ['', ''], ['Plan as a Star', '\u2212101+223']]);
  });

  it('beside the draft the Huddle shows what the plan of the clicked stock costs and pays', () => {
    go(ROOMY, 'draft', /^RCL, /);
    expect(said(huddle())).toContain('My kind of stock. \u221272 +207 Your note, week 1');
  });

  it('the board has eighteen stocks on a desktop and fourteen on a phone', () => {
    expect(SCREENS.map(([, width]) => { go(width, 'draft'); const many = board().length; reopen(); return many; })).toEqual([14, 18, 18]);
  });

  it('the match says which week it is, and of how many', () => {
    go(ROOMY, 'monday');
    expect(said(document.querySelector('header'))).toContain('Harbor Group Week 2 of 3');
  });

  it('the clock of a pick counts down', async () => {
    go(PHONE, 'draft');
    const clock = () => all('[role="timer"]')[0].textContent;
    expect(clock()).toBe('45s');
    await wait(3_000);
    expect(clock()).toBe('42s');
  });

  it('the layout goes by the room beside the app\'s own bar, not by the window', () => {
    sized((el) => el.hasAttribute('data-flagship'), { width: 1200, height: 800 });
    go(1264, 'monday'); // the bar takes 64 of them
    expect(document.querySelector('[data-flagship]').dataset.layout).toBe('docked');
  });
});

// ── What a press does ───────────────────────────────────────────────────────

describe('what a press does', () => {
  it.each(SCREENS)('the cross of the loadout\'s two sheets changes nothing, whatever was picked on them, on %s', (_, width) => {
    const game = go(width, 'loadout'), before = game.snapshot().loadout;
    for (const [sheet, pick] of [[/^Direction: /, /^Shoppers/], [/^Coach: /, 'Contrarian']]) {
      [sheet, pick, 'Close'].forEach((name) => press(name));
      expect([dialog(), game.snapshot().loadout]).toEqual([undefined, before]);
    }
  });

  it.each(SCREENS)('the stock that both agents want has one card, and its name opens its own page, on %s', (_, width) => {
    live(width, 'draft', (facts) => ({ ...facts, draftBoard: () => { const left = facts.draftBoard(); return { ...left, coach: left.shadow }; } }), 'See the plan for GEV');
    expect(dialog().getAttribute('aria-label')).toBe('GEV, GE Vernova');
  });
});

// ── What is said to somebody who cannot see ─────────────────────────────────

describe('what is said to somebody who cannot see', () => {
  it('has one place for its words, which is there also while there are none, and is out of sight but not switched off', () => {
    const place = () => document.querySelector('[data-flagship] > [role="status"]');
    go(ROOMY, 'monday', 'GEV, your Star');
    const first = place(), { style } = first;
    expect(first.textContent).toMatch(/^GE Vernova\. Shadow: /);
    expect([style.display, style.visibility, style.position, style.width, style.overflow]).toEqual(['', '', 'absolute', '1px', 'hidden']);
    press('GEV, your Star'); // puts it back
    expect(first.textContent).toBe('');
    expect(place()).toBe(first); // a screen reader tells what changes in a place it knows already
    press('MU, your Core');
    expect(place()).toBe(first);
    expect(first.textContent).toMatch(/^Micron\. Shadow: /);
  });

  it('a stock played bolder: what its plan would be, and then what it was before', () => {
    go(ROOMY, 'wednesday', 'Plans');
    expect(has('Shadow would play MU, Core, Knocking at Its High: +212 if it works, \u221292 if it fails. Before: +133 if it works, \u221255 if it fails. See the plan')).toBe(true);
  });

  it('a direction, as soon as it is picked', () => {
    go(ROOMY, 'loadout', /^Direction: /, /^Shoppers/);
    expect(all('[role="status"]').map(said)).toContain('Shoppers People still spend on trips and small treats.');
  });

  it('a page is called by the symbol alone where nobody knows the company\'s name', () => {
    live(ROOMY, 'monday', MISSING['the stocks have no company names and no facts'].change, 'GEV, your Star', /^See the plan/);
    expect(dialog().getAttribute('aria-label')).toBe('GEV');
  });
});

// ── What a screen says ──────────────────────────────────────────────────────

describe('what a screen says', () => {
  it.each(SCREENS)('the dots of the board: each agent\'s own, under its own figure, on %s', (_, width) => {
    go(width, 'draft');
    const heads = inside(word('The board').parentElement, '[role="img"]').map(said), dots = (symbol) => [...buttons(new RegExp(`^${symbol}, `))[0].children].slice(-2).map((column) => column.firstElementChild.style.background);
    const likes = (symbol) => dots(symbol).map((color, n) => (color === TEAL || color === GOLD ? `${heads[n]} ${color}` : null)).filter(Boolean);
    expect(['GEV', 'ETN', 'RCL', 'COST'].map(likes)).toEqual([[`Shadow ${TEAL}`, `Your coach ${GOLD}`], [`Shadow ${TEAL}`], [`Your coach ${GOLD}`], []]);
  });

  it.each(SCREENS)('only a stock of the board that fits the direction has its mark, on %s', (_, width) => {
    go(width, 'draft');
    const fits = board().map((row) => said(row).includes('fits your direction'));
    expect(new Set(fits).size).toBe(2);
    expect(board().map((row) => row.querySelectorAll('svg').length)).toEqual(fits.map(Number));
  });

  it('an open row of a phone\'s board: each agent in its own words', () => {
    go(PHONE, 'draft', /^ETN, /);
    expect(text()).toContain('Shadow Makes the gear that feeds a data center. I studied it once. Coach Climbing for weeks. My kind of stock. See the plan for ETN');
  });

  it.each(SCREENS)('a coach: what it drafts, and what it does on a close call, on %s', (_, width) => {
    go(width, 'loadout', /^Coach: /);
    expect(text()).toContain('Drafts Stocks already climbing On a close call Lets the plan run until the last day');
  });

  it('of a few choices on one line the one that counts is lit', () => {
    const lit = () => inside(group('How hard it pushes'), 'button').filter((b) => b.style.background !== 'transparent').map(said);
    go(ROOMY, 'loadout', /^Coach: /);
    expect(lit()).toEqual(['Standard']);
    press('Aggressive');
    expect(lit()).toEqual(['Aggressive']);
  });

  it('a safe plan has one bar, a bold one three', () => {
    go(ROOMY, 'wednesday', 'Plans');
    expect(inside(group('How bold all seven plans are'), 'button').map((b) => [said(b), inside(b, '[aria-hidden] > span').filter((bar) => !/transparent/.test(bar.style.background)).length])).toEqual([['Safe', 1], ['Balanced', 2], ['Bold', 3]]);
  });

  it.each(SCREENS)('a sheet says for which week it is, on %s', (_, width) => {
    const when = (sheet) => { press(sheet); const [words] = /For (this|next) week/.exec(text()); press('Close'); return words; };
    go(width, 'loadout');
    expect([when(/^Coach: /), when(/^Direction: /)]).toEqual(['For this week', 'For this week']);
    reopen();
    go(width, 'monday', ...(width === PHONE ? [HUDDLE] : []), 'Plans');
    expect([when(/^Coach for next week/), when(/^Direction for next week/)]).toEqual(['For next week', 'For next week']);
  });

  it.each(SCREENS)('what the player brings, each under its own name, and the stocks studied for each direction, on %s', (_, width) => {
    go(width, 'loadout');
    expect(buttons(/Change it$/).map(said)).toEqual(['Coach: Trend Follower. Change it', 'Direction: Data center power. Change it']);
    press(/^Direction: /);
    expect(inside(group('Your directions'), 'button').map((b) => said(b).split(' Studied '))).toEqual([
      ['Data center power Guides 2 of your plans Data centers need more power than the grid can give them.', 'GEV VST ETN MU CAT'],
      ['Shoppers Guides 1 of your plans People still spend on trips and small treats.', 'AMZN COST RCL'],
      ['Steady Guides 1 of your plans When the market gets jumpy, money hides in calm companies.', 'COST CAT'],
    ]);
  });

  it.each(SCREENS)('what the app itself knows about a stock follows under its plan, in the week and in the draft, on %s', async (_, width) => {
    for (const [startAt, ...way] of [['monday', 'GEV, your Star', /^See the plan/], ['draft', 'See the plan for GEV']]) {
      go(width, { startAt, more: 'More from the app.' }, ...way);
      await loaded();
      expect([startAt, said(dialog()).includes('More from the app.')]).toEqual([startAt, true]);
      reopen();
    }
  });
});

// ── Who is who ──────────────────────────────────────────────────────────────

describe('who is who', () => {
  it.each(SCREENS)('before the draft the rival\'s coach stands on the rival\'s side and the player\'s own on theirs, on %s', (_, width) => {
    go(width, 'loadout');
    const poster = width === PHONE ? all('section').find((el) => / against /.test(el.getAttribute('aria-label') ?? '')) : document.querySelector('main');
    expect(who(poster)).toEqual(['contrarian, opponent, idle', 'momentum_chaser, player, idle']);
  });

  it('in the draft the one that takes the stock is sure of it and the other waits, and both celebrate once the seven are in', async () => {
    const game = go(ROOMY, 'draft', 'Draft GEV'), talk = () => game.snapshot().state.draft.talk;
    await until(() => talk()?.said === 'who');
    const { by } = talk();
    expect(['shadow', 'coach']).toContain(by);
    expect(who(huddle())).toEqual([`shadow, player, ${by === 'shadow' ? 'confident' : 'waiting'}`, `momentum_chaser, player, ${by === 'coach' ? 'confident' : 'waiting'}`]);
    await finish();
    expect(who(huddle())).toEqual(['shadow, player, celebrating', 'momentum_chaser, player, celebrating']);
    expect(who(document.querySelector('main'))).toEqual(['momentum_chaser, player, celebrating', 'contrarian, opponent, idle']);
  });

  it.each(SCREENS)('in the list of the seven the player\'s own pick is violet and the team\'s are teal, on %s', async (_, width) => {
    go(width, { startAt: 'draft', calm: true }, 'Draft GEV');
    await finish();
    expect([word('Your pick').style.color, word('Team pick').style.color]).toEqual([expect.stringMatching(VIOLET), TEAL]);
  });

  it('Shadow is teal and the coach is gold, where they speak and where they are named', () => {
    go(ROOMY, 'wednesday', 'Free agents');
    const speaks = (name) => inside(huddle(), 'span').find((el) => el.textContent === `${name}: `).style.color;
    expect([speaks('Shadow'), speaks('Coach')]).toEqual([TEAL, GOLD]);
    expect(['Shadow\'s choice', 'Coach\'s choice'].map((words) => word(words).style.color)).toEqual([TEAL, GOLD]);
  });

  it('the two teams of a match stand in their own colors', () => {
    go(ROOMY, 'monday');
    expect(['Gap & Go', 'Dip Society'].map((name) => /--ft-(teal|copper)\b/.exec(word(name).style.color)[1])).toEqual(['teal', 'copper']);
  });

  it('a button has the color of whoever answers with it', () => {
    go(PHONE, 'check', 'GEV, your Star', /^See /);
    expect(['Bank it now', 'Keep the plan'].map((name) => buttons(name)[0].style.background)).toEqual([TEAL, GOLD]);
    reopen();
    go(ROOMY, 'draft', /^RCL, /);
    expect(buttons('Draft RCL')[0].style.background).toMatch(VIOLET);
  });
});

// ── What can be seen and reached ────────────────────────────────────────────
// A test lays nothing out, so each of these asks the style for what makes the difference on a real screen.

describe('what can be seen and reached', () => {
  it('a page that covers a phone lies over the app\'s own bar too', () => {
    const over50 = () => Number(over().style.zIndex) > 50; // what the app gives its bar, which comes later in the page
    go(PHONE, 'draft');
    expect(over50()).toBe(true);
    press('See the plan for GEV');
    expect(over50()).toBe(true);
  });

  it('what lies under a page or a sheet is gone from sight with its figures, whose pictures say of themselves that they are visible', () => {
    const away = () => inside(document.body).filter((el) => el.style.visibility === 'hidden').map((el) => [el.style.opacity, el.querySelectorAll('[data-figure]').length > 0]);
    go(ROOMY, 'monday', 'Lineup', /^GEV, Star/, /^See /);
    expect(away()).toEqual([['0', true]]);
    reopen();
    go(ROOMY, 'loadout', /^Coach: /);
    expect(away()).toEqual([['0', true]]);
  });

  it('whoever uses the keyboard sees where they are', () => {
    go(ROOMY, 'loadout');
    expect(/ :focus-visible \{([^}]*)\}/.exec(document.querySelector('[data-flagship] > style').textContent)[1]).toMatch(/outline: \d+px solid var\(--ft-/);
  });

  it('on a stock\'s page each column scrolls by itself, however long it is', () => {
    go(ROOMY, 'monday', 'GEV, your Star', /^See the plan/);
    const [plan, proof] = dialog().lastElementChild.children;
    expect([plan, proof].map((el) => el.style.minHeight)).toEqual(['0px', '0px']);
    expect([plan, proof.lastElementChild].map(({ style }) => [style.minHeight, style.overflowY])).toEqual([['0px', 'auto'], ['0px', 'auto']]);
  });

  it('the Huddle is at its top again for another stock, and for another question about the same one', () => {
    const starts = (from, name) => { go(ROOMY, ...from); scroller().scrollTop = 40; press(name); const { scrollTop } = scroller(); reopen(); return scrollTop; };
    expect(starts(['draft', /^RCL, /], /^ETN, /)).toBe(0);
    expect(starts(['monday', 'GEV, your Star'], /^See the plan/)).toBe(0);
  });

  it('a button that goes away leaves the keyboard in the Huddle', () => {
    go(ROOMY, 'check', /^Side with Coach/);
    expect(document.activeElement).toBe(huddle());
  });

  it('on a page over everything Tab goes round also from a last part that only scrolls', () => {
    vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}]); // jsdom lays nothing out
    go(PHONE, 'monday', 'TSLA, Maya\'s Star', 'Look closer, TSLA', 'BaggerBomb');
    act(() => dialog().querySelector('[role="region"]').focus());
    expect(key('Tab')).toBe(true);
    expect(document.activeElement).toBe(inside(dialog(), 'button')[0]);
  });

  it.each(SCREENS)('the tick and the gold frame are on what is picked, and nowhere else, on %s', (_, width) => {
    const ticked = () => inside(group('Your directions'), 'button').filter((b) => b.querySelector('.lucide-check')).map((b) => said(b).split(' Guides')[0]), framed = () => inside(group('Which coach'), 'button').filter((b) => b.style.border.includes('--ft-gold')).map(said);
    go(width, 'loadout', /^Direction: /);
    expect(ticked()).toEqual(['Data center power']);
    press(/^Shoppers/);
    expect(ticked()).toEqual(['Shoppers']);
    ['Close', /^Coach: /].forEach((name) => press(name));
    expect(framed()).toEqual(['Trend Follower']);
    press('Diversifier');
    expect(framed()).toEqual(['Diversifier']);
  });

  it('in a wide and low window the large agents are no higher than the window', () => {
    sized((el) => el.tagName === 'MAIN', { width: 1500, height: 500 });
    const highest = (box) => Math.max(...[...box.children].filter((el) => el.style.transform.startsWith('scale')).map(({ style }) => parseFloat(style.height) * parseFloat(style.transform.slice(6))));
    go(ROOMY, 'loadout');
    expect(highest(document.querySelector('main'))).toBe(340);
    press(/^Coach: /);
    expect(highest(dialog().querySelector('main'))).toBe(400);
  });

  it('in a match each number stands beside the stock it faces, and so do the words under each fuse', () => {
    go(ROOMY, 'check');
    const made = (name, points) => [word(points, buttons(name)[0]), inside(buttons(name)[0], 'span').find((el) => / to (BaggerBomb|Bust)$/.test(el.textContent) && !el.children.length)].map((el) => el.style.textAlign);
    expect([made('GEV, your Star', '+58'), made('TSLA, Maya\'s Star', '\u221230')]).toEqual([['right', 'right'], ['left', 'left']]);
  });

  it('a browser that draws no 3D shows every agent at once, as a plain picture', () => {
    expect(draw(Figure, { size: 40 }).style.visibility).toBe('');
  });

  it.each(SCREENS)('a game with nothing to say on top has no empty line there, on %s', (_, width) => {
    go(width, 'monday', 'GEV, your Star', /^See the plan/);
    expect(document.querySelectorAll('[role="note"]')).toHaveLength(0);
  });
});

// ── What is left behind, and what moves ─────────────────────────────────────

describe('what is left behind, and what moves', () => {
  it('a chart that failed stays with its stock: the next one has its own', async () => {
    const failed = () => all('[role="status"]').some((el) => el.textContent === 'The chart did not load');
    breakChart();
    go(ROOMY, 'monday', 'Plans', /^GEV, 2x/);
    await loaded();
    expect([new Set(caught.splice(0)), failed()]).toEqual([new Set(['this chart cannot be drawn']), true]);
    breakChart(false);
    press(/^RCL, 2x/);
    await loaded();
    expect([dialog().getAttribute('aria-label'), failed(), document.querySelectorAll('[data-chart]').length]).toEqual(['RCL, Royal Caribbean', false, 1]);
  });

  it.each(SCREENS)('the large coach of its sheet moves: nothing lies over it, on %s', (_, width) => {
    go(width, 'loadout', /^Coach: /);
    const [{ dataset }] = inside(dialog(), '[data-figure]');
    expect([dataset.figure, dataset.rate, dataset.paused]).toEqual(['momentum_chaser', 'half', undefined]);
  });

  it.each(SCREENS)('for somebody who wants less motion no agent moves before the week, and the free agents\' card is there at once, on %s', async (_, width) => {
    const moving = () => document.querySelectorAll('[data-figure][data-rate="half"]').length > 0;
    for (const calm of [true, false]) {
      const moves = [];
      go(width, { startAt: 'loadout', calm });
      moves.push(moving());
      for (const sheet of [/^Coach: /, /^Direction: /]) { press(sheet); moves.push(moving()); press('Close'); }
      press('Enter the draft');
      moves.push(moving());
      await finish();
      moves.push(moving());
      expect([calm, moves]).toEqual([calm, Array(5).fill(!calm)]);
      reopen();
      go(width, { startAt: 'wednesday', calm }, 'Free agents', /^SHOP, /);
      expect([calm, scrolls[scrolls.length - 1].to.behavior]).toEqual([calm, calm ? 'auto' : 'smooth']);
      reopen();
    }
  });
});
