// @vitest-environment jsdom
//
// src/components/Flagship/phone.jsdom.test.jsx
//
// THE PHONE, LINE BY LINE. Somebody who had not built the game wrote down how
// its phone screens could go wrong without any test noticing. Each of those
// mistakes has its answer here: what stays where the player has it, which
// number stands where, who says what, what a press leads to, what can be
// reached, and what a color means. What is true of every screen is in
// screens.jsdom.test.jsx, every kind of press in presses.jsdom.test.jsx.

import { act, createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MISSING, gameWith } from './__fixtures__/live.js';
import { PHONE, all, buttons, dialog, draw, has, isOn, lastChart, loaded, onScreen, press, render, reopen, said, scrolls, show, text, until, wait } from './__fixtures__/onScreen.js';
import { answer, during, play, week } from './__fixtures__/moments.js';
import { createSampleGame } from '../../flagship/sample/sampleGame.js';
import FlagshipGame from './FlagshipGame';
import FlagshipPreview from './FlagshipPreview';
import AnalysisView from './page/AnalysisView';
import BombView from './page/BombView';
import { pageModel } from './model/pageModel';
import { START } from './uiState';

/** Whether the device asks for less motion. */
const device = vi.hoisted(() => ({ calm: false }));
vi.mock('framer-motion', async (original) => ({ ...await original(), useReducedMotion: () => device.calm }));

onScreen();
afterEach(() => { device.calm = false; });

const HUDDLE = /^Huddle\. /;
/** Opens the game on a phone where a test begins, and presses the way there. */
function go(start, ...names) { const game = show(PHONE, typeof start === 'string' ? { startAt: start } : start); names.forEach((name) => press(name)); return game; }
/** The same with a game that can be without something (__fixtures__/live.js). */
function live(startAt, change, ...names) { window.innerWidth = PHONE; render(createElement(FlagshipGame, { game: gameWith(createSampleGame({ startAt }), change) })); names.forEach((name) => press(name)); }
/** Plays on by the game's own clock, until this moment of the week. */
const playTo = (game, day, step) => until(() => { const now = game.snapshot(); return now.day === day && now.step >= step; });

const inside = (el, selector = '*') => [...el.querySelectorAll(selector)];
/** The tab under the match, the sheet of the tapped stock, and the part of a stock's page that scrolls. */
const tab = () => document.querySelector('main > [data-scroll]'), sheet = () => all('section').find((el) => /^[A-Z]+$/.test(el.getAttribute('aria-label') ?? '')), view = () => dialog().querySelector('[role="region"]');
/** The element whose whole text this is. */
const word = (words, el = document.body) => inside(el).find((x) => !x.children.length && x.textContent === words);

// ── What stays where the player has it ──────────────────────────────────────

describe('what stays where the player has it', () => {
  it('the week, when the app draws the game anew', () => {
    window.innerWidth = PHONE;
    const draft = () => render(createElement(FlagshipPreview, { startAt: 'draft' }));
    draft();
    press('Draft GEV');
    const words = text();
    draft();
    expect([text(), has('Draft GEV')]).toEqual([words, false]);
  });

  it('a tapped stock and the tab it is on, while the day runs', async () => {
    const game = go('monday', /^Mon 9:10 AM/);
    await playTo(game, 0, 1);
    press(/^GEV, your Star/);
    const open = sheet();
    tab().scrollTop = 40;
    await playTo(game, 0, 4);
    expect(sheet()).toBe(open);
    expect(tab().scrollTop).toBe(40);
  });

  it('but not into the next day, which has other plans', async () => {
    const game = go('wednesday', /^Wed 8:30 AM/);
    await playTo(game, 2, 3);
    press(/^GEV, your Star/);
    expect(sheet()).toBeDefined();
    await playTo(game, 3, 0);
    expect([game.snapshot().phase, sheet()]).toEqual(['open', undefined]);
  });

  it('a page read in the draft, while the clock of the pick ticks', async () => {
    go('draft', 'See the plan for GEV');
    view().scrollTop = 40;
    await wait(2_100);
    expect(view().scrollTop).toBe(40);
  });

  it('until that clock has run out: then the page closes, every time', async () => {
    const game = go('draft'), late = () => game.snapshot().state.draft.late, taken = [];
    for (const time of ['once', 'twice']) {
      await until(() => has(/^Draft /));
      press(buttons(/^See the plan for /)[0]);
      expect([time, dialog().getAttribute('aria-label')]).not.toEqual([time, 'The draft']);
      const before = late();
      await until(() => late() !== before);
      taken.push(late());
      expect([time, dialog().getAttribute('aria-label')]).toEqual([time, 'The draft']);
    }
    expect(new Set(taken).size).toBe(2);
  });

  it('what is new starts at its top: another stock\'s page in the same view, another stock\'s sheet, another part of the Huddle', () => {
    go('check', /^GEV, your Star/);
    sheet().scrollTop = 40;
    press(/^MU, your Core/);
    expect([sheet().getAttribute('aria-label'), sheet().scrollTop]).toEqual(['MU', 0]);
    press('See the plan, MU');
    press(/^How big is this/);
    expect(all('[aria-expanded="true"]')).toHaveLength(1);
    view().scrollTop = 40;
    press('They split on GEV. You decide.');
    expect([dialog().getAttribute('aria-label'), isOn('Analysis'), view().scrollTop]).toEqual(['GEV, GE Vernova', true, 0]);
    expect(all('[aria-expanded="true"]')).toEqual([]); // and with no question open
    ['Close', HUDDLE].forEach((name) => press(name));
    const part = () => document.querySelector('[aria-label="Huddle"] > [data-scroll]');
    part().scrollTop = 40;
    press('Plans');
    expect(part().scrollTop).toBe(0);
  });
});

// ── Which number stands where ───────────────────────────────────────────────

describe('which number stands where', () => {
  it('on Match a stock has the plan of the day that runs, also after a look at tomorrow', () => {
    go('check', 'Lineup', 'Tue', /^MU, /);
    expect(said(sheet())).toContain('Tuesday');
    ['Match', /^MU, your Core/].forEach((name) => press(name));
    expect(said(sheet())).not.toContain('Tuesday');
  });

  it('the plan\'s two prices, on its page and under its chart', async () => {
    go('monday', 'GEV, your Star', 'See the plan, GEV');
    expect(text()).toContain('Get out $570.69 Start $598.00 Bank $636.28 \u2212101 if it fails +223 if it works');
    ['Chart', /^Levels/].forEach((name) => press(name));
    await loaded();
    expect(text()).toContain('Get out $570.69 risk $27.31 \u00b7 4.6% Bank $636.28 reward $38.28 \u00b7 6.4%');
    expect(lastChart()).toMatchObject({ recentBars: true, readPath: true }); // the chart opens on its last days, with buttons for a finger
  });

  it('the scale of the bombs: the price beside the bead, the way to the next one, every level once more in a list from the top down', () => {
    go('check', 'GEV, your Star', /^See /, 'BaggerBomb');
    const [, , scale] = all('[role="img"]').find((el) => /30-minute closes/.test(el.getAttribute('aria-label'))).children;
    expect(scale.textContent).toMatch(/\$615\.34\+2\.9% \u00b7 now$/);
    expect(inside(dialog(), 'div').find((el) => el.textContent.startsWith('\u2191')).textContent).toBe('\u2191 0.3% to +15\u2193 6.1% to Bust \u221210');
    const list = [];
    for (let el = word('All levels').nextElementSibling; el; el = el.nextElementSibling) list.push(said(el));
    expect(list).toEqual([
      'TenBagger +6.4% \u00b7 $636.28 +50 the plan banks here', 'Double Bagger +4.8% \u00b7 $626.71 +30', 'BaggerBomb +3.2% \u00b7 $617.14 +15 next',
      'Now $615.34 \u00b7 +2.9%', 'Start $598.00 \u00b7 the opening price', 'Bust \u22123.2% \u00b7 $578.86 \u221210 next',
      'The plan gets out \u22124.6% \u00b7 $570.69 \u2212101', 'Crash \u22124.8% \u00b7 $569.29 \u221220', 'Meltdown \u22126.4% \u00b7 $559.72 \u221235',
    ]);
  });

  it('the scale lying down: the losses on the left, each number under its own mark, the plan\'s two prices between them', () => {
    go('check', 'GEV, your Star', /^See /, 'BaggerBomb');
    const [line, numbers] = inside(dialog(), '[aria-hidden]').find((el) => el.firstElementChild?.style.height === '26px').children, at = (el) => parseFloat(el.style.left), marks = inside(line, 'span');
    const plan = marks.filter((el) => el.style.height === '24px').map((el) => [el.style.background.includes('--ft-neg') ? 'get out' : 'bank', at(el)]), start = marks.filter((el) => el.style.width === '3px').map((el) => ['start', at(el)]), dots = marks.filter((el) => el.style.width === '15px').map(at);
    expect([...numbers.children].map(at)).toEqual(dots);
    expect([...[...numbers.children].map((el) => [el.textContent, at(el)]), ...plan, ...start].toSorted((a, b) => a[1] - b[1]).map(([name]) => name)).toEqual(['\u221235', '\u221220', 'get out', '\u221210', 'start', '+15', '+30', '+50', 'bank']);
  });

  it('a day that closes at 1:00 PM ends there, and has its check at 11:00', () => {
    const facts = createSampleGame({ startAt: 'check' }).snapshot(), { session } = facts, HOUR = 3_600_000;
    const axis = (times) => { draw(BombView, { facts: { ...facts, session: { ...session, ...times } }, page: pageModel(facts, 'GEV', START) }); return [...document.querySelector('[role="img"]').lastElementChild.children].map((el) => el.textContent); };
    expect(axis({})).toEqual(['9:30', '2:00', '4:00 PM']);
    expect(axis({ checkMs: session.openMs + 1.5 * HOUR, closeMs: session.openMs + 3.5 * HOUR })).toEqual(['9:30', '11:00', '1:00 PM']);
  });

  it('the chance of both, each on its own end of the bar', () => {
    go('check');
    expect(text()).toContain('64% to win 36%');
  });

  it('a bomb that goes off says what it pays, not all that the stock has made', async () => {
    const game = go('check', HUDDLE, /^Side with Coach/, 'Close the Huddle');
    await playTo(game, 0, 10);
    const marks = inside(buttons(/^GEV, your Star/)[0], 'span').filter((el) => el.style.background === 'var(--ft-gold)').map((el) => el.textContent);
    expect(marks).toEqual(['+15']);
  });

  it('a free agent\'s move says over which days', () => {
    go('wednesday', 'Free agents');
    expect(text()).toContain('NRG Energy +3.5% in two days');
  });

  it('a plan raised past the last bomb banks at the close', () => {
    const kept = week('check', answer('coach'), play, play, answer('shadow')), { calls } = kept.state, raised = during(kept, 10, { calls: { ...calls, 4: { ...calls[4], how: 'raise', raiseTo: null } } });
    draw(AnalysisView, { facts: raised, page: pageModel(raised, calls[4].symbol, START), on: {} });
    expect(text()).toMatch(/Start \$[\d.]+ Bank The close/);
  });

  it('a plan that is over says what it made and no longer what it could, in the Huddle, on its card, and on its page', () => {
    go('check', HUDDLE, /^Side with Shadow/, 'Plans');
    expect(has('GEV, 2x, Bold, New High: Banked +58. See the plan')).toBe(true);
    ['Close the Huddle', 'Lineup'].forEach((name) => press(name));
    expect(has('GEV, Star, +58 points, banked. Shadow\'s Star')).toBe(true);
    [/^GEV, Star/, /^See /].forEach((name) => press(name));
    expect(text()).toContain('\u2212101 not reached +223 not reached');
  });
});

// ── Who says what ───────────────────────────────────────────────────────────

describe('who says what', () => {
  it('at 2:00 PM: each agent\'s button has its own answer on it', () => {
    go('check', HUDDLE);
    expect(buttons(/^Side with /).map(said)).toEqual([
      'Side with Shadow : Bank it now . Keep +58 . My notes do not explain a move like this. Take the points.',
      'Side with Coach : Keep the plan . +223 at $636.28 . The trend is strong. I let winners run.',
    ]);
  });

  it('on a free agent\'s card and on its page', () => {
    go('wednesday', 'Free agents');
    expect(text()).toContain('Shadow Sign it . Sells power in Texas, where the data centers are going. I have not studied it yet. Your coach I like it . It just broke out. I want in early.');
    press('See the plan for NRG');
    expect(text()).toContain('Shadow \u00b7 why now not studied yet Sign it \u201c Sells power in Texas, where the data centers are going. \u201d Could break it Not known yet. One night would tell us. Dig deeper on NRG Coach \u00b7 the trade Trend Follower I like it \u201c It just broke out. I want in early.');
  });

  it('under the lineup, and in each one\'s vote for how bold a stock plays', () => {
    go('monday', 'Lineup');
    expect(text()).toContain('Shadow GEV is my Star . Makes the turbines data centers wait for. I studied it 3 times. Your coach RCL is my Star . Climbing for weeks.');
    const votes = (symbol, place) => { [new RegExp(`^${symbol}, ${place}`), `See the plan, ${symbol}`].forEach((name) => press(name)); return buttons(/^(Safe|Balanced|Bold), .*: /).map(said); };
    expect(votes('GEV', 'Star')).toEqual(['Safe, All Three Up: +79 if it works, \u221232 if it fails', 'Balanced, Steady Climb: +141 if it works, \u221258 if it fails. Shadow says this one', 'Bold, New High: +223 if it works, \u2212101 if it fails. Coach says this one']);
    press('Close');
    expect(votes('HOOD', 'Support')).toEqual(['Safe, All Three Up: +61 if it works, \u221224 if it fails. Both agents say this one', 'Balanced, No pattern today: +114 if it works, \u221242 if it fails', 'Bold, No pattern today: +187 if it works, \u221274 if it fails']);
  });

  it('in the record, to somebody who cannot see the figures', () => {
    go('check', HUDDLE, 'Record');
    expect(text()).toContain('What each of you added Shadow The Star it named +58 Your coach The Star it named +18');
  });

  it('about the group: both teams of a match, and a line of the Huddle\'s that is about it', () => {
    go('check', 'Group');
    expect(text()).toContain('Gap & Go 124 \u2013 59 Dip Society Late Tape 73 \u2013 44 Steady Hands');
    reopen();
    go('monday', 'Group');
    expect(has('Huddle. Coach: Win this week and the cup is close.')).toBe(true);
  });

  it('an agent that has no free agent yet is named too', () => {
    live('wednesday', MISSING['only Coach has named one'].change, 'Free agents');
    expect(text()).toContain('Shadow : Still looking Coach says SHOP');
  });
});

// ── What a press leads to ───────────────────────────────────────────────────

describe('what a press leads to', () => {
  const card = () => all('section').find((el) => /^[A-Z]+, /.test(el.getAttribute('aria-label') ?? '')).getAttribute('aria-label');

  it('the free agent both agents say, from another one back to theirs', () => {
    live('wednesday', (facts) => ({ ...facts, answer: () => ({ ...facts.answer(), shadow: 'NRG', coach: 'NRG' }) }), 'Free agents');
    expect([card(), isOn('Both say NRG')]).toEqual(['NRG, NRG Energy', true]);
    press(/^SHOP, /);
    expect([card(), isOn('Both say NRG')]).toEqual(['SHOP, Shopify', false]);
    press('Both say NRG');
    expect([card(), isOn('Both say NRG')]).toEqual(['NRG, NRG Energy', true]);
  });

  it('"Not yet" is about the stock nobody has studied, not about the Star it would replace', () => {
    go('monday', 'Lineup', /^HOOD, Support/, /^GEV, Star/);
    expect([sheet().getAttribute('aria-label'), said(sheet())]).toEqual(['HOOD', expect.stringContaining('Not yet . A Star needs my homework first.')]);
  });

  it('nobody can side with an agent that has not answered', () => {
    live('check', MISSING['an answer at the check is still on its way, after the time for it'].change, HUDDLE);
    expect(buttons(/^Side with /).map((button) => said(button).slice(0, 16))).toEqual(['Side with Shadow']);
  });

  it('a stock picked up is put down by Undo, and by a look at the other day', () => {
    go('monday', 'Lineup', /^HOOD, Support/, /^MU, Core/, /^GEV, Star/);
    expect(has(/^GEV, .*picked up/)).toBe(true);
    press('Undo');
    expect([has(/picked up|trade places/), sheet(), has(/^MU, Core/)]).toEqual([false, undefined, true]);
    reopen();
    go('check', 'Lineup', 'Tue', /^MU, /);
    expect(has(/^MU, .*picked up/)).toBe(true);
    press('Mon');
    expect([isOn(/^MU, /), sheet()]).toEqual([false, undefined]);
  });

  it('the first line of help is gone with the first tap, while the day runs, and on any day but the first', () => {
    const help = () => text().includes('Tap the clock to play the day');
    go('monday');
    expect(help()).toBe(true);
    press('GEV, your Star');
    expect(help()).toBe(false);
    press('Close');
    expect(help()).toBe(false);
    reopen();
    go('monday', /^Mon 9:10 AM/);
    expect(help()).toBe(false);
    reopen();
    go('wednesday');
    expect(help()).toBe(false);
  });
});

// ── For somebody who wants less motion ──────────────────────────────────────

describe('less motion, when the device asks for it', () => {
  it.each([[true, 'check', 'true'], [false, 'open', undefined]])('reaches the preview: %s', (calm, phase, mark) => {
    device.calm = calm;
    window.innerWidth = PHONE;
    render(createElement(FlagshipPreview, { startAt: 'monday' }));
    expect(document.querySelector('[data-flagship]').dataset.calm).toBe(mark);
    press(/^Mon 9:10 AM/); // then the week jumps to the question, and does not run there
    expect(has(/^Mon 2:00 PM/)).toBe(phase === 'check');
  });

  it('reaches the free agents\' card and the sheets of the loadout', () => {
    for (const [calm, behavior, mark] of [[true, 'auto', 'true'], [false, 'smooth', undefined]]) {
      go({ startAt: 'wednesday', calm }, 'Free agents', /^SHOP, /);
      expect(scrolls[scrolls.length - 1].to.behavior).toBe(behavior);
      reopen();
      go({ calm }, /^Coach: /);
      expect([dialog().dataset.calm, inside(dialog(), '[data-figure][data-rate="half"]').length > 0]).toEqual([mark, !calm]);
      reopen();
    }
  });
});

// ── What can be reached ─────────────────────────────────────────────────────
// A test lays nothing out, so each of these asks the style for what makes the difference on a real phone.

describe('what can be reached', () => {
  it('every part that is longer than the screen scrolls, and the foot of a tab stays clear of the Huddle\'s button', () => {
    go('monday');
    const scrolled = ({ style }) => [style.overflowY, style.overflowX];
    expect(scrolled(tab())).toEqual(['auto', 'hidden']);
    expect(tab().firstElementChild.style.paddingBottom).toBe('92px');
    const fade = [...document.querySelector('main').children].find((el) => el.style.height === '112px');
    expect([fade.style.position, fade.style.pointerEvents]).toEqual(['absolute', 'none']); // it lies over the foot, and lets every tap through
    press('GEV, your Star');
    expect(sheet().style.overflowY).toBe('auto');
    press('See the plan, GEV');
    expect(view().style.overflowY).toBe('auto');
    ['BaggerBomb', 'Close', HUDDLE].forEach((name, n) => {
      press(name);
      if (n === 0) expect(all('[role="img"]').find((el) => /30-minute/.test(el.getAttribute('aria-label'))).children[1].style.touchAction).toBe('pan-y'); // a finger on the plot still moves the page
    });
    expect(scrolled(document.querySelector('[aria-label="Huddle"] > [data-scroll]'))).toEqual(['auto', 'hidden']);
  });

  it('the game is as high as the part of the screen that shows, no wider than a phone\'s page, and nothing in it grows past its foot', () => {
    for (const start of ['loadout', 'draft', 'monday']) {
      go(start);
      const game = document.querySelector('[data-flagship]'), fill = game.lastElementChild, page = fill.firstElementChild;
      expect([start, game.style.height, game.style.overflow]).toEqual([start, '100dvh', 'hidden']);
      expect([start, ...[fill, page].map(({ style }) => [style.display, style.minHeight])]).toEqual([start, ['flex', '0px'], ['flex', '0px']]);
      expect([page.style.maxWidth, page.style.margin]).toEqual(['560px', '0px auto']);
      reopen();
    }
  });

  it('the match lies over the tab, so what hangs out of it is not covered', () => {
    go('monday');
    const { position, zIndex } = document.querySelector('main').previousElementSibling.style;
    expect([position, Number(zIndex) > 0]).toEqual(['relative', true]);
  });

  it('what a page lets the player do stands clear of the phone\'s own bar', () => {
    const foot = vi.spyOn(Object.getPrototypeOf(document.body.style), 'padding', 'set'); // a test's browser does not know env(), so this notes what it was told
    go('wednesday', 'Free agents', 'See the plan for NRG');
    expect(has('Sign NRG, drop HOOD')).toBe(true);
    expect(foot.mock.calls.flat().filter((padding) => /safe-area-inset-bottom/.test(padding))).toEqual(['10px 14px calc(16px + env(safe-area-inset-bottom, 0px))']);
  });
});

// ── What a color means ──────────────────────────────────────────────────────
// Asked from the app's own tokens, not from the game's names for them.

describe('what a color means', () => {
  const GAIN = /--ft-pos\b/, LOSS = /--ft-neg\b/, GOLD = 'var(--ft-gold)', TEAL = 'var(--ft-teal)', RIVAL = 'var(--ft-copper)', FAINT = 'color-mix(in srgb, var(--ft-ink-3) 86%, var(--ft-white))';
  const clock = () => inside(document.querySelector('header')).find((el) => el.tagName === 'SPAN' && /^(Mon|Wed) \d/.test(el.textContent) && el.style.background);

  it('"Who is moving?": a gain is green, a loss is red', () => {
    go('wednesday', 'Free agents', 'Who is moving?');
    const moves = buttons(/ Mon and Tue, /).map((row) => word(/([+\u2212][\d.]+% Mon and Tue)/.exec(said(row))[1], row)), signs = moves.map((el) => el.textContent[0]);
    expect(new Set(signs)).toEqual(new Set(['+', '\u2212']));
    moves.forEach((el, n) => expect([el.textContent, (signs[n] === '+' ? GAIN : LOSS).test(el.style.color)]).toEqual([el.textContent, true]));
  });

  it('the clock is gold while the team waits for the player, and the button of the Huddle with it', () => {
    const edge = () => buttons(HUDDLE)[0].style.border;
    go('monday', 'Group');
    expect([clock().style.background === GOLD, edge().includes('--ft-gold')]).toEqual([false, false]);
    reopen();
    go('check');
    expect([clock().style.background, edge()]).toEqual([GOLD, `1.5px solid ${GOLD}`]);
  });

  it('a clock that nobody can press shows no sign to play it', () => {
    const sign = () => document.querySelectorAll('.lucide-fast-forward').length, sample = createSampleGame({ startAt: 'monday' });
    go('monday');
    expect(sign()).toBe(1);
    render(createElement(FlagshipGame, { game: { ...sample, act: { ...sample.act, play: undefined } } }));
    expect(sign()).toBe(0);
  });

  it('the tab the player is on has the teal line', () => {
    go('monday', 'Free agents');
    expect(inside(document.querySelector('nav'), 'button').map((b) => [said(b), b.getAttribute('aria-current'), b.lastElementChild.style.background])).toEqual([['Match', null, 'transparent'], ['Lineup', null, 'transparent'], ['Free agents', 'page', TEAL], ['Group', null, 'transparent']]);
  });

  it('one stock picked up is bright, the six it can trade places with are the player\'s violet', () => {
    go('monday', 'Lineup', /^HOOD, Support/);
    const edge = (name) => buttons(name).map((b) => b.style.border);
    expect(edge(/picked up/)).toEqual(['2px solid var(--ft-ink)']);
    expect(edge(/trade places with it/)).toEqual(Array(6).fill(expect.stringMatching(/^2px solid .*--ft-purple/)));
  });

  it('the end a plan did not come to is faint, the one it can still come to is not', () => {
    const ends = () => ['\u2212101', '+223'].map((points) => word(points, view()).style.color);
    go('monday', 'GEV, your Star', 'See the plan, GEV');
    expect([LOSS.test(ends()[0]), ends()[1]]).toEqual([true, 'var(--ft-pos)']);
    reopen();
    go('check', HUDDLE, /^Side with Shadow/, 'See the plan for GEV, +2.9%');
    expect(ends()).toEqual([FAINT, FAINT]);
  });

  it('a team whose coach nobody knows has no figure in the group, and the switch over the cup says Cup', () => {
    live('monday', MISSING['the rival has no coach, and another team has none'].change, 'Group');
    expect(inside(document.querySelector('tbody'), 'tr').map((row) => [row.querySelectorAll('[data-figure]').length, row.querySelector('[data-figure]')?.dataset.side])).toEqual([[1, 'player'], [0, undefined], [0, undefined], [1, 'unlit']]);
    const lit = () => all('[role="group"][aria-label="Your group"] [aria-pressed="true"]').map(said);
    expect(lit()).toEqual(['Group']);
    press('Cup');
    expect(lit()).toEqual(['Cup']);
  });

  it('a lost week is the rival\'s color on the road to the cup, and nobody celebrates it', () => {
    for (const [study, who, words, color, mood] of [[false, 'coach', 'Lost 582\u2013590', RIVAL, 'idle'], [true, 'shadow', 'Won 726\u2013590', TEAL, 'celebrating']]) {
      const game = go({ startAt: 'wednesday', calm: true });
      act(() => { game.act.sign('NRG', 'HOOD', 'bold'); if (study) game.act.study('NRG'); game.act.play(); game.act.answer(who); });
      press('Group');
      const now = all('li').find((el) => said(el).startsWith('Week 2')), line = now.children[2];
      expect([line.textContent, line.style.color, now.firstElementChild.style.background]).toEqual([words, color, color]);
      [HUDDLE, 'Now'].forEach((name) => press(name));
      expect(all('[aria-label="Huddle"] [role="img"][data-figure]').map((el) => el.dataset.mood)).toEqual([mood, mood]);
      reopen();
    }
  });

  it('next week\'s coach stands in its own armor', () => {
    go('monday', HUDDLE, 'Plans', /^Coach for next week: /, 'Contrarian', 'Use this coach');
    expect(inside(buttons('Coach for next week: Contrarian. Change it')[0], '[data-figure]').map((el) => el.dataset.figure)).toEqual(['contrarian']);
  });
});
