// @vitest-environment jsdom
//
// src/components/Flagship/FlagshipGame.jsdom.test.jsx
//
// THE GAME, RENDERED AND CLICKED. The sample week is played on a phone and on
// two widths of a desktop, from the loadout to the record, by pressing buttons
// by the names a screen reader says. At every stop the screen has to hold
// together: every button has a name, every score is the week's own, nothing is
// broken. The agents' figures (WebGL) and the app's chart (canvas) are
// replaced by stand-ins; the clocks are vitest's.

import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const charts = vi.hoisted(() => []);
vi.mock('../AgentForm/AgentForm', () => ({ default: ({ archetype, allegiance, label }) => <i data-figure={archetype || 'shadow'} data-side={allegiance} role={label ? 'img' : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : true} /> }));
vi.mock('../Research/StockChart', () => ({ default: (props) => { charts.push(props); return <div data-chart />; } }));

import { createSampleGame } from '../../flagship/sample/sampleGame.js';
import FlagshipGame from './FlagshipGame';
import FlagshipPreview from './FlagshipPreview';
import { pageModel } from './model/pageModel';
import { START } from './uiState';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const PHONE = 390, DOCKED = 1000, ROOMY = 1440;
const MINUS = '\u2212';
const points = (n) => `${n < 0 ? MINUS : ''}${Math.abs(n).toLocaleString('en-US')}`;

// ── A screen reader, more or less ───────────────────────────────────────────

const unseen = (el) => { for (let n = el; n?.nodeType === 1; n = n.parentElement) if (n.style.visibility === 'hidden' || n.getAttribute('aria-hidden') === 'true') return true; return false; };
/** What it says: a button or a picture its label, else the words inside; any other part its label and then what is in it. */
function said(el) {
  const label = el.getAttribute('aria-label'), within = () => [...el.childNodes].map((n) => (n.nodeType === 3 ? n.data : n.nodeType !== 1 || n.tagName === 'STYLE' || unseen(n) ? '' : said(n))).join(' ').replace(/\s+/g, ' ').trim();
  return label !== null && (el.tagName === 'BUTTON' || el.getAttribute('role') === 'img') ? label : [label, within()].filter(Boolean).join(': ');
}
/** What can be reached: a page over everything takes the whole screen. */
const over = () => [...document.querySelectorAll('[aria-modal="true"]')].pop();
const scope = () => over() || document.body;
const all = (selector) => [...scope().querySelectorAll(selector)].filter((el) => !unseen(el));
const buttons = (name) => all('button').filter((b) => name === undefined || (typeof name === 'string' ? said(b) === name : name.test(said(b))));
const has = (name) => buttons(name).length > 0;
const text = () => said(scope());
const dialog = () => over() || all('[role="dialog"]').pop();

/** Presses a button the way a person does: it has the keyboard first. Whatever becomes of the button, the keyboard is somewhere in the game afterwards. */
function press(name) {
  const [button] = buttons(name);
  if (!button) throw new Error(`there is no button ${name}, only: ${buttons().map(said).join(' | ')}`);
  if (button.disabled) throw new Error(`${said(button)} cannot be pressed`);
  act(() => { button.focus(); button.click(); });
  expect(document.activeElement, `after ${name}`).not.toBe(document.body);
}
const key = (name, { shift = false } = {}) => act(() => { document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: name, shiftKey: shift, bubbles: true, cancelable: true })); });

// ── The game on a screen ────────────────────────────────────────────────────

let host, root, problems, asked;

function show(width, { startAt = 'loadout', calm = false, ...props } = {}) {
  window.innerWidth = width;
  const game = createSampleGame({ startAt, calm });
  act(() => { root.render(<FlagshipGame game={game} calm={calm} {...props} />); });
  return game;
}
const wait = (ms) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
async function until(done) { for (let n = 0; !done(); n += 1) { if (n > 600) throw new Error(`it never came; the screen says: ${text().slice(0, 400)}`); await wait(100); } }

/** What has to be true of every screen. */
function sound(game) {
  const facts = game.snapshot(), seen = text();
  for (const b of all('button')) {
    expect(said(b), b.outerHTML.slice(0, 200)).not.toBe('');
    expect(b.parentElement.closest('button')).toBeNull();
    expect(b.getAttribute('type')).toBe('button');
  }
  const ids = [...document.querySelectorAll('[id]')].map((el) => el.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(seen).not.toMatch(/undefined|NaN|\[object|null/);
  if (facts.stage === 'week' && !over()) {
    const [mine, theirs] = [facts.me.name, facts.rival.name].map((name) => all('div').find((el) => el.children.length === 0 && el.textContent === name)?.nextElementSibling.textContent);
    expect([mine, theirs]).toEqual([points(facts.week.mine), points(facts.week.theirs)]);
  }
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  charts.length = 0;
  problems = vi.spyOn(console, 'error').mockImplementation(() => {});
  asked = vi.fn(() => Promise.reject(new Error('the game asks nobody')));
  vi.stubGlobal('fetch', asked);
  vi.spyOn(Storage.prototype, 'setItem');
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  expect(problems.mock.calls).toEqual([]); // React has nothing to complain about
  expect(asked).not.toHaveBeenCalled();
  expect(Storage.prototype.setItem).not.toHaveBeenCalled();
  vi.advanceTimersByTime(0); // jsdom tells about a new focus a moment later
  expect(vi.getTimerCount()).toBe(0); // no clock runs on after the game has left the screen
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe.each([['a phone', PHONE], ['a small desktop', DOCKED], ['a desktop', ROOMY]])('the whole week, pressed through on %s', (_, width) => {
  const phone = width === PHONE;

  it('goes from the loadout to the record, 709 to 612', async () => {
    const game = show(width), facts = () => game.snapshot(), phase = (name) => until(() => facts().phase === name), stop = () => sound(game);
    const huddle = () => { if (phone) press(/^Huddle\. /); };
    stop();
    press('Enter the draft');
    for (let k = 0; k < 4; k += 1) {
      await until(() => !facts().state.draft.running);
      stop();
      press(/^Draft /);
      await wait(900);
      stop();
    }
    await until(() => has('Go to your match'));
    stop();
    press('Go to your match');
    stop();

    press(/9:10 AM/);
    await wait(2500);
    stop();
    await phase('check');
    stop();
    if (phone) press(/2:00 PM/);
    press(/^Side with Coach/);
    stop();
    await phase('after');
    stop();
    expect(facts().week).toEqual({ mine: 215, theirs: 112 });
    if (phone) press('Close the Huddle');
    for (const tab of ['Lineup', 'Free agents', 'Group', 'Match']) { press(tab); stop(); }
    press(/4:00 PM/);
    await phase('before');
    stop();

    huddle();
    stop();
    press('How can we catch up?');
    expect(text()).toContain(`Looking at ${facts().free().length} free agents`);
    await until(() => !facts().state.looking);
    stop();
    press(/^Sign NRG/);
    press('Dig deeper on NRG');
    stop();
    expect(facts().signed).toMatchObject({ symbol: 'NRG', drop: 'HOOD' });
    press('Match');
    press(/8:30 AM/);
    await phase('check');
    huddle();
    press(/^Side with Shadow/);
    await phase('over');
    stop();
    press('See what each of you added');
    stop();
    expect(facts().week).toEqual({ mine: 709, theirs: 612 });
    for (const words of ['709', '612', 'You won']) expect(text()).toContain(words);

    if (phone) press('Close the Huddle');
    press(/Final/); // and again from the start
    expect(facts().stage).toBe('loadout');
    stop();
  });
});

describe('a stock\'s own page', () => {
  it('covers a phone, takes the keyboard, and gives it back', () => {
    vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}]); // jsdom lays nothing out
    const game = show(PHONE, { startAt: 'monday' });
    press('GEV, your Star');
    press('Close'); // the sheet of the stock
    expect(said(document.activeElement)).toBe('GEV, your Star');
    press('GEV, your Star');
    press(/^See the plan/);
    expect(dialog().getAttribute('aria-label')).toBe('GEV, GE Vernova');
    expect(document.activeElement).toBe(dialog());
    expect(has('Match')).toBe(false); // nothing behind it can be reached
    key('Tab', { shift: true });
    expect(document.activeElement).toBe(buttons().pop());
    key('Tab');
    expect(document.activeElement).toBe(buttons()[0]);
    sound(game);
    key('Escape');
    expect(dialog()).toBeUndefined();
    expect(said(document.activeElement)).toBe('GEV, your Star'); // where the player was
  });

  it('opens beside the Huddle on a desktop, which then talks about it', () => {
    const game = show(ROOMY, { startAt: 'monday' });
    press('MU, your Core');
    press(/^See the plan for MU/);
    expect(dialog().getAttribute('aria-label')).toBe('MU, Micron');
    expect(dialog().hasAttribute('aria-modal')).toBe(false);
    expect(document.activeElement).toBe(dialog());
    expect(has('GEV, your Star')).toBe(false); // the tab is under the page
    expect(has('Plans')).toBe(true); // the Huddle is not
    expect(said(all('aside')[0])).toContain('MU');
    sound(game);
    key('Escape');
    expect(dialog()).toBeUndefined();
    expect(has('GEV, your Star')).toBe(true);
    expect(!!document.activeElement.closest('aside')).toBe(true); // the plan was opened from the Huddle
  });

  it('shows the plan\'s own prices on the chart, and a bolder plan everywhere at once', async () => {
    const game = show(PHONE, { startAt: 'monday' }), gev = () => pageModel(game.snapshot(), 'GEV', START).plan.prices;
    press('GEV, your Star');
    press(/^See the plan/);
    press(/^Bold: /);
    expect(game.snapshot().styleAt('GEV')).toBe('bold');
    press('Chart');
    await act(async () => { await vi.dynamicImportSettled(); });
    expect(document.querySelector('[data-chart]')).not.toBeNull();
    const { ruleMarks } = charts[charts.length - 1];
    expect(ruleMarks.plan).toMatchObject({ target: gev().bank, stop: gev().out });
    press('BaggerBomb');
    sound(game);
  });

  it('writes a plan for a stock that has none, while the player watches', async () => {
    const game = show(PHONE, { startAt: 'wednesday' });
    press('Free agents');
    press(/, no plan/);
    press('Make a plan');
    expect(text()).toContain('Coach is writing the trade');
    await wait(1100);
    expect(text()).toContain('Shadow is checking the reason');
    await wait(1200);
    expect(text()).not.toContain('Shadow is checking the reason');
    sound(game);
  });
});

describe('the lineup, by pressing two stocks', () => {
  it('trades their places, takes it back, and says why a stock nobody studied cannot be a Star', () => {
    const game = show(PHONE, { startAt: 'monday' }), stars = () => game.snapshot().lineup(0).slice(0, 2);
    press('Lineup');
    press(/^GEV, Star/);
    expect(has(/^GEV, Star.*picked up/)).toBe(true);
    press(/^MU, Core/);
    expect(stars()).toEqual(['MU', 'RCL']);
    press('Undo');
    expect(stars()).toEqual(['GEV', 'RCL']);
    press(/^GEV, Star/);
    press(/^HOOD, Support/);
    expect(stars()).toEqual(['GEV', 'RCL']);
    expect(text()).toMatch(/HOOD/);
    press(/^Dig deeper/);
    expect(game.snapshot().study).toHaveProperty('HOOD');
    sound(game);
  });
});

describe('the Huddle on a phone', () => {
  it('opens over the tab, closes back to it, and gives the keyboard back', () => {
    const game = show(PHONE, { startAt: 'check' });
    press('Lineup');
    press(/^Huddle\. .*They need you\.$/);
    expect(has(/^GEV, Star/)).toBe(false);
    for (const part of ['Plans', 'Record', 'Now']) { press(part); sound(game); }
    key('Escape');
    expect(has(/^GEV, Star/)).toBe(true);
    expect(said(document.activeElement)).toMatch(/^Huddle/);
  });

  it('keeps the seven plans as they are while the team waits for an answer, then lets the player change them', () => {
    const game = show(PHONE, { startAt: 'check', calm: true });
    press(/^Huddle/);
    press('Plans');
    expect(has('Bold')).toBe(false);
    press('Break the tie');
    press(/^Side with Shadow/);
    press('Plans');
    press('Bold');
    expect(new Set(game.snapshot().roster(1).map((s) => game.snapshot().styleAt(s, 1, 0)))).toEqual(new Set(['bold']));
    sound(game);
  });

  it('changes next week\'s loadout, and leaves this week\'s as it is', () => {
    const game = show(PHONE, { startAt: 'monday' });
    press(/^Huddle/);
    press('Plans');
    press(/^Coach for next week/);
    press('Contrarian');
    press('Use this coach');
    expect(game.snapshot().state.nextLoadout.coach).toBe('contrarian');
    expect(game.snapshot().coach.id).toBe('momentum_chaser');
    sound(game);
  });
});

describe('the loadout', () => {
  it.each([['a phone', PHONE], ['a desktop', ROOMY]])('changes the coach only when the player says so, on %s', (_, width) => {
    const game = show(width), coach = () => game.snapshot().coach.id;
    press(/^Coach: Trend Follower/);
    press('Contrarian');
    sound(game);
    press('Close');
    expect(coach()).toBe('momentum_chaser');
    press(/^Coach: Trend Follower/);
    press('Contrarian');
    press('Use this coach');
    expect(coach()).toBe('contrarian');
    expect(has(/^Coach: Contrarian/)).toBe(true);
  });
});

describe('the draft', () => {
  it('covers a phone until it is over, and Escape does not end it', () => {
    show(PHONE, { startAt: 'draft' });
    expect(dialog().getAttribute('aria-label')).toBe('The draft');
    key('Escape');
    expect(dialog().getAttribute('aria-label')).toBe('The draft');
  });

  it('closes the page the player was reading when the clock runs out, and says what the team took', async () => {
    const game = show(PHONE, { startAt: 'draft' });
    press('See the plan for GEV');
    expect(dialog().getAttribute('aria-label')).toBe('GEV, GE Vernova');
    await wait(46_200);
    const { late } = game.snapshot().state.draft;
    expect(late).not.toBeNull();
    expect(dialog().getAttribute('aria-label')).toBe('The draft');
    expect(text()).toContain(late);
    sound(game);
  });
});

describe('the preview', () => {
  afterEach(() => { window.history.replaceState(null, '', '/'); });
  const preview = (search, props) => { window.innerWidth = PHONE; window.history.replaceState(null, '', `/${search}`); act(() => { root.render(<FlagshipPreview {...props} />); }); };

  it('opens where the address says, or at the start', () => {
    preview('?flagship=1&at=wednesday');
    expect(has(/8:30 AM/)).toBe(true);
    act(() => root.unmount());
    root = createRoot(host);
    preview('?flagship=1&at=nowhere');
    expect(has('Enter the draft')).toBe(true);
  });

  it('leaves room for the app\'s bar only where there is one, and takes the bug button away while it is open', () => {
    preview('?flagship=1');
    const game = document.querySelector('[data-flagship]');
    expect(game.style.paddingBottom).toContain('64px');
    expect(document.querySelector('style').textContent).toContain('button[aria-label="Report a bug"]');
    act(() => { root.render(<FlagshipPreview isDesktop />); });
    expect(game.style.paddingBottom).toBe('0px');
  });
});
