// src/components/Flagship/__fixtures__/onScreen.js
//
// THE GAME ON A SCREEN, for its tests. It is put into jsdom, as wide as a phone
// or a desktop, pressed by the names a screen reader says, and read back: what
// is written, how every button stands, who is drawn, and whether a number has
// the color of a gain or of a loss. The agents' figures (WebGL) and the app's
// chart (canvas) are stand-ins that note what they were asked to draw. The
// clocks are vitest's.

import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, vi } from 'vitest';

const drawn = vi.hoisted(() => ({ charts: [], figures: [], broken: false }));
vi.mock('../../AgentForm/AgentForm', () => ({
  default: (props) => {
    const { archetype, allegiance, size, mood, rate, paused, reducedMotion, label } = props;
    drawn.figures.push(props);
    return createElement('i', {
      'data-figure': archetype || 'shadow', 'data-side': allegiance, 'data-mood': mood, 'data-size': size, 'data-rate': rate, 'data-paused': paused || undefined, 'data-calm': reducedMotion || undefined,
      role: label ? 'img' : undefined, 'aria-label': label || undefined, 'aria-hidden': label ? undefined : true,
    });
  },
}));
vi.mock('../../Research/StockChart', () => ({ default: (props) => { if (drawn.broken) throw new Error('this chart cannot be drawn'); drawn.charts.push(props); return createElement('div', { 'data-chart': true }); } }));

import { coachOf } from '../../../flagship/coaches.js';
import { createSampleGame } from '../../../flagship/sample/sampleGame.js';
import FlagshipGame from '../FlagshipGame';
import { C } from '../gameStyle';
import { strangeColors } from './colors.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

/** What the chart, or an agent's figure, was asked to draw last. */
export const lastChart = () => drawn.charts[drawn.charts.length - 1];
export const lastFigure = () => drawn.figures[drawn.figures.length - 1];
/** From now on the chart cannot be drawn, or it can again. */
export const breakChart = (broken = true) => { drawn.broken = broken; };
/** Where the game scrolled by itself, as { how, el, to }. jsdom lays nothing out and cannot scroll, so that is only noted. */
export const scrolls = [];
const SCROLLS = ['scrollTo', 'scrollBy', 'scrollIntoView'];

// ── The three screens ───────────────────────────────────────────────────────

export const PHONE = 390, DOCKED = 1000, ROOMY = 1440;
export const SCREENS = [['a phone', PHONE], ['a small desktop', DOCKED], ['a desktop', ROOMY]];

/** What the game caught itself so that it goes on. React would write it into the console, where a test takes it for a complaint; here a test takes it out of the list, or fails. */
export const caught = [];
const rootOn = (el) => createRoot(el, { onCaughtError: ({ message }) => { caught.push(message); } });

let host, root;
export const render = (element) => act(() => { root.render(element); });
/** One part of the screen drawn alone, from numbers written by hand. */
export const draw = (part, props) => { render(createElement(part, props)); return host.firstElementChild; };
/** The player leaves, and somebody opens the game afresh. */
export const reopen = () => { act(() => root.unmount()); root = rootOn(host); };

/** Every test of a file starts with an empty screen and leaves nothing behind: no call, nothing saved, no clock, no complaint of React's. With `now` the day is the test's too, and goes on with its clocks. */
export function onScreen({ now } = {}) {
  let problems, calls;
  vi.setConfig({ testTimeout: 60_000 }); // a whole week takes a few seconds, and many more on a busy machine
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', ...(now ? ['Date'] : [])], now });
    host = document.createElement('div');
    document.body.append(host);
    root = rootOn(host);
    [drawn.charts, drawn.figures, scrolls, caught].forEach((list) => { list.length = 0; });
    drawn.broken = false;
    SCROLLS.forEach((how) => { Element.prototype[how] = function note(to) { scrolls.push({ how, el: this, to }); }; });
    problems = vi.spyOn(console, 'error').mockImplementation(() => {});
    calls = vi.fn(() => Promise.reject(new Error('the game asks nobody')));
    vi.stubGlobal('fetch', calls);
    vi.spyOn(Storage.prototype, 'setItem');
  });
  afterEach(() => {
    act(() => root.unmount());
    host.remove();
    vi.advanceTimersByTime(0); // jsdom tells about a new focus a moment later
    const left = { complaints: problems.mock.calls, caught: [...caught], calls: calls.mock.calls, saved: Storage.prototype.setItem.mock.calls, clocks: vi.getTimerCount() };
    SCROLLS.forEach((how) => { delete Element.prototype[how]; });
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.clearAllTimers();
    vi.useRealTimers();
    expect(left).toEqual({ complaints: [], caught: [], calls: [], saved: [], clocks: 0 });
  });
}

/** Opens the game on a screen so wide, where the sample week starts. */
export function show(width, { startAt = 'loadout', calm = false, ...props } = {}) {
  window.innerWidth = width;
  const game = createSampleGame({ startAt, calm });
  render(createElement(FlagshipGame, { game, calm, ...props }));
  return game;
}
/** The same on Monday morning with another loadout, its draft left to that team. Nothing ticks. */
export function showAs(width, coach, push, direction) {
  const game = show(width, { calm: true });
  act(() => { game.act.setLoadout({ coach, push, direction, habits: coachOf(coach).starts }); game.act.enterDraft(); game.act.leaveDraftToTeam(); game.act.toWeek(); });
  return game;
}
/** The chart comes from a file of its own, the first time somebody opens it. */
export const loaded = () => act(async () => { await vi.dynamicImportSettled(); });
export const wait = (ms) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
export async function until(done) { for (let n = 0; !done(); n += 1) { if (n > 600) throw new Error(`it never came; the screen says: ${text().slice(0, 400)}`); await wait(100); } }

// ── A screen reader, more or less ───────────────────────────────────────────

const unseen = (el) => { for (let n = el; n?.nodeType === 1; n = n.parentElement) if (n.hidden || n.style.visibility === 'hidden' || n.style.display === 'none' || n.getAttribute('aria-hidden') === 'true') return true; return false; };
/** What it says: a button or a picture its label, else the words inside; any other part its label and then what is in it. */
export function said(el) {
  const label = el.getAttribute('aria-label'), within = () => [...el.childNodes].map((n) => (n.nodeType === 3 ? n.data : n.nodeType !== 1 || n.tagName === 'STYLE' || unseen(n) ? '' : said(n))).join(' ').replace(/\s+/g, ' ').trim();
  return label !== null && (el.tagName === 'BUTTON' || el.getAttribute('role') === 'img') ? label : [label, within()].filter(Boolean).join(': ');
}
/** What can be reached: a page over everything takes the whole screen. */
export const over = () => [...document.querySelectorAll('[aria-modal="true"]')].pop();
const scope = () => over() || document.body;
export const all = (selector) => [...scope().querySelectorAll(selector)].filter((el) => !unseen(el));
/** One of the fourteen stocks on Match, by whose it is: "GEV, your Star". What it says after that changes with the day. */
const FACE = /^[A-Z]+, .+ (Star|Core|Support)$/;
/** The buttons of a name; some are found by a word of it. */
export const buttons = (name) => all('button').filter((b) => name === undefined || (typeof name === 'string' ? said(b) === name || (FACE.test(name) && said(b).startsWith(`${name}, `)) : name.test(said(b))));
export const has = (name) => buttons(name).length > 0;
export const text = () => said(scope());
export const dialog = () => over() || all('[role="dialog"]').pop();
/** Whether a button is the one that is on. */
export const isOn = (name) => buttons(name)[0]?.getAttribute('aria-pressed') === 'true';

/**
 * Presses a button the way a person does: it has the keyboard first. Whatever becomes of the button, the keyboard is somewhere in the game afterwards.
 * @param {string|RegExp|HTMLElement} name what it says; the first one of that name is pressed
 */
export function press(name) {
  const button = name instanceof Element ? name : name && buttons(name)[0];
  if (!button) throw new Error(`there is no button ${name}, only: ${buttons().map(said).join(' | ')}`);
  if (button.disabled || button.getAttribute('aria-disabled')) throw new Error(`${said(button)} cannot be pressed`);
  act(() => { button.focus(); button.click(); });
  expect(document.activeElement, `after ${name}`).not.toBe(document.body);
}
/** A finger or a mouse, at a place and a moment (px and ms): a click, or the `mousedown` before it, with which a button takes the keyboard. To the game a press by name is a key's, which has neither. True when the game kept it. */
export function touch(name, { at, x = 200, y = 600, type = 'click' }) {
  const el = name instanceof Element ? name : buttons(name)[0], event = new MouseEvent(type, { bubbles: true, cancelable: true, detail: 1, clientX: x, clientY: y });
  if (!el) throw new Error(`there is no button ${name}, only: ${buttons().map(said).join(' | ')}`);
  Object.defineProperty(event, 'timeStamp', { value: at });
  act(() => { el.dispatchEvent(event); });
  return event.defaultPrevented;
}
/** Presses a key where the keyboard is, or holds it down, which the browser tells as the same press again and again. True when the game kept it, so that the browser does nothing with it. */
export function key(name, { shift = false, repeat = false } = {}) {
  const event = new KeyboardEvent('keydown', { key: name, shiftKey: shift, repeat, bubbles: true, cancelable: true });
  act(() => { document.activeElement.dispatchEvent(event); });
  return event.defaultPrevented;
}

// ── Everything that is there to see ─────────────────────────────────────────

const inkOf = (el) => { for (let n = el; n?.nodeType === 1; n = n.parentElement) if (n.style.color) return n.style.color; return ''; };
const GAIN = [C.up, C.bank], LOSS = [C.down, C.out];
/** A number that says which way it goes, with the color it is written in. */
const signed = (node) => { const words = node.data.trim(), ink = /^[+\u2212]\d/.test(words) && inkOf(node.parentElement); return ink ? { words, up: words[0] === '+', gain: GAIN.includes(ink), loss: LOSS.includes(ink) } : null; };
const HOW = ['role', 'aria-label', 'aria-pressed', 'aria-expanded', 'aria-current', 'aria-modal'];

/**
 * The whole screen as a list of words, in its order: every text, how every button stands, every icon and every figure,
 * and how a number is colored. It leaves out what is only design: sizes, places and the other colors.
 */
export function seen(el = scope(), found = []) {
  if (el.tagName === 'STYLE' || el.style.visibility === 'hidden') return found;
  const how = HOW.filter((name) => el.hasAttribute(name)).map((name) => `${name} ${el.getAttribute(name)}`);
  if (el.disabled) how.push('off');
  if (el.dataset.figure) how.push(el.dataset.figure, el.dataset.side, el.dataset.mood);
  if (el.tagName === 'svg' && el.classList.contains('lucide')) how.push([...el.classList].find((name) => name.startsWith('lucide-')));
  if (how.length) found.push(`{${how.join(', ')}}`);
  for (const node of el.childNodes) {
    if (node.nodeType === 1) seen(node, found);
    else if (node.nodeType === 3 && node.data.trim()) { const n = signed(node); found.push(n ? `${n.words}${n.gain ? ' (gain)' : n.loss ? ' (loss)' : ''}` : node.data.trim()); }
  }
  return found;
}

const points = (n) => `${n < 0 ? '\u2212' : ''}${Math.abs(n).toLocaleString('en-US')}`;

/** The points, moves and prices on a button that its name leaves out. The one that went quiet, the end a plan did not get to, may stay out. */
function unsaid(button) {
  const words = [...button.querySelectorAll('*')].filter((el) => inkOf(el) !== C.ink3).flatMap((el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data)).join(' ');
  return (words.match(/[+\u2212]\d[\d,]*(\.\d+)?%?|\d+\.\d%|\$[\d,]+(\.\d+)?/g) || []).filter((number) => !said(button).includes(number));
}

/** What each way of drawing an element has in it that is no color of the app's. Most elements are drawn alike, so each way is looked at once. */
const strange = new Map();
const looked = (css) => { if (!strange.has(css)) strange.set(css, strangeColors(css)); return strange.get(css); };
const paints = (el) => [el.getAttribute('style'), ...['fill', 'stroke'].map((name) => el.hasAttribute(name) && `${name}: ${el.getAttribute(name)}`)].filter(Boolean);

/** What has to be true of every screen: each button has a name that says every number on it, nothing is broken, no gain is written in red, every color is the app's, and the score is the week's own. */
export function sound(game) {
  const facts = game.snapshot();
  for (const b of all('button')) {
    expect(said(b), b.outerHTML.slice(0, 200)).toMatch(/[^\s,]$/);
    expect(said(b)).not.toMatch(/, *,/); // a name has no empty piece in it
    expect(unsaid(b), said(b)).toEqual([]);
    expect(b.parentElement.closest('button')).toBeNull();
    expect(b.getAttribute('type')).toBe('button');
  }
  const ids = [...document.querySelectorAll('[id]')].map((el) => el.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(text()).not.toMatch(/undefined|NaN|\[object|null|\( *\)| (?:with|or|and) ?[.,?]/);
  const wrong = [], look = (el) => el.childNodes.forEach((node) => { if (node.nodeType === 1) look(node); else if (node.nodeType === 3) { const n = signed(node); if (n && (n.up ? n.loss : n.gain)) wrong.push(n.words); } });
  look(scope());
  expect(wrong).toEqual([]);
  expect([...new Set([...document.body.querySelectorAll('*')].flatMap(paints).flatMap(looked))]).toEqual([]);
  if (facts.stage === 'week' && !over()) {
    const [mine, theirs] = [facts.me.name, facts.rival.name].map((name) => all('div').find((el) => el.children.length === 0 && el.textContent === name)?.nextElementSibling.textContent);
    expect([mine, theirs]).toEqual([points(facts.week.mine), points(facts.week.theirs)]);
  }
}

/** Everything there is to open before the week, from the loadout's first page on, each part as sound as the next, and what it says. */
export async function before(game, symbol = 'GEV') {
  const words = {}, look = (name) => { sound(game); words[name] = text(); };
  look('Loadout');
  for (const what of ['Coach', 'Direction']) { press(new RegExp(`^${what}: `)); look(what); press('Close'); }
  press('Enter the draft');
  look('Draft');
  press(new RegExp(`^${symbol}, `));
  look('tapped');
  const see = buttons(new RegExp(`^See .*${symbol}`)).pop();
  if (!see) return words; // on a desktop a stock of the board has no page before it has a plan
  press(see);
  for (const view of ['Chart', 'BaggerBomb', 'Analysis']) { if (has(view)) press(view); await loaded(); look(view); }
  press(/^Close/);
  return words;
}

/** Everything there is to open in the week, each part as sound as the next, and what it says. */
export async function around(game, width, symbol = 'GEV') {
  const words = {}, look = (name) => { sound(game); words[name] = text(); };
  for (const tab of ['Lineup', 'Free agents', 'Group', 'Match']) { press(tab); look(tab); }
  if (width === PHONE) press(/^Huddle\. /);
  for (const part of ['Plans', 'Record', 'Now']) { press(part); look(part); }
  if (width === PHONE) press('Close the Huddle');
  press(new RegExp(`^${symbol}, your `));
  look('tapped');
  press(new RegExp(`^See .*${symbol}|^See (the|how|its)`));
  for (const view of ['Chart', 'BaggerBomb', ...(has('Analysis') ? ['Analysis'] : [])]) { press(view); await loaded(); look(view); }
  press(/^Close/);
  return words;
}
