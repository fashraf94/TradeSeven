// @vitest-environment jsdom
// src/components/Research/Notebook/NotebookView.jsdom.test.jsx
//
// The notebook as a player uses it: its shelves, its pins, an opened note, the year played again, a note of their own, and both of its forms.
// jsdom lays nothing out, so a room has the size these tests give it; where things stand in it is notebookGeometry.test.js's.

import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import NotebookView from './NotebookView.jsx';
import { APPLE, FIRST_LOOK, FIRST_NOTES } from './__fixtures__/appleNotebook.js';
import { NB } from './notebookTheme.js';
import { useSettle } from './notebookHooks.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let host;
let root;
let room;
let warned;
let time = 0;
const sizes = ['clientWidth', 'clientHeight'].map((side) => [side, Object.getOwnPropertyDescriptor(Element.prototype, side)]);

beforeEach(() => {
  room = null;
  warned = vi.spyOn(console, 'error');
  // The notebook has the room of the test; whatever else measures itself keeps its usual size.
  const size = (side) => function read() { return room && this.hasAttribute('data-notebook') ? room[side] : 0; };
  Object.defineProperty(Element.prototype, 'clientWidth', { configurable: true, get: size(0) });
  Object.defineProperty(Element.prototype, 'clientHeight', { configurable: true, get: size(1) });
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  for (const [side, was] of sizes) Object.defineProperty(Element.prototype, side, was);
  // React says here when a style, a key or a prop is wrong.
  const said = warned.mock.calls.map(([line]) => line);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  expect(said).toEqual([]);
});

/** A clock the test steps itself. */
function clockOf() {
  let waiting = null;
  let now = 0;
  return {
    now: () => now,
    wait(ms) { now += ms; },
    next: (run) => { waiting = run; return 1; },
    cancel: () => { waiting = null; },
    get asked() { return waiting !== null; },
    /** One frame, `ms` after the last one. */
    frame(ms = 50) { const run = waiting; waiting = null; now += ms; act(() => run(now)); },
    /** Frames until `done` says so; it has to, before the year ends. */
    until(done) { while (!done()) { if (!waiting) throw new Error('the year ended first'); this.frame(); } },
    /** To its end, and a second on. */
    toEnd() { while (waiting) this.frame(); this.wait(1000); },
  };
}

/** A room that changes under the notebook. */
function roomOf() {
  const watching = new Set();
  vi.stubGlobal('ResizeObserver', class { constructor(run) { this.run = run; } observe() { watching.add(this.run); } disconnect() { watching.delete(this.run); } });
  return { watching, resize: (...size) => { room = size; act(() => { for (const run of watching) run(); }); } };
}

/** A device whose wish for less motion the test can change. */
function deviceOf() {
  const told = new Set();
  const wish = { matches: false, addEventListener: (_, run) => told.add(run), removeEventListener: (_, run) => told.delete(run) };
  vi.stubGlobal('matchMedia', (query) => (query === '(prefers-reduced-motion: reduce)' ? wish : { matches: false, addEventListener() {}, removeEventListener() {} }));
  return { told, turn: (matches) => { wish.matches = matches; act(() => { for (const run of told) run(); }); } };
}

const show = (props = {}) => act(() => root.render(<NotebookView notebook={APPLE} reducedMotion {...props} />));
const asked = (mark) => (mark.includes('[') ? mark : `[data-notebook-${mark}]`);
const one = (mark) => host.querySelector(asked(mark));
const all = (mark) => [...host.querySelectorAll(asked(mark))];
const text = (mark) => one(mark)?.textContent.replace(/\u00a0/g, ' ') ?? null;
const send = (el, event, after = 1000) => { time += after; Object.defineProperty(event, 'timeStamp', { value: time }); act(() => { el.dispatchEvent(event); }); };
/** A finger, or another pointer, on the card. */
const point = (name, x, y, its = {}, after = 1000) => {
  const event = new MouseEvent(name, { bubbles: true, clientX: x, clientY: y });
  for (const [what, value] of Object.entries({ pointerType: 'touch', isPrimary: true, ...its })) Object.defineProperty(event, what, { value });
  send(one('card'), event, after);
};
const drag = (dx, dy = 0, pointerType = 'touch', after = 1000) => { point('pointerdown', 200, 300, { pointerType }, after); point('pointerup', 200 + dx, 300 + dy, { pointerType }, 60); };
/** A press, a second after whatever came before it; `soon`, the second tap of a double one, or as many milliseconds as it says. */
const press = (el, { soon = false, ...at } = {}) => send(el, new MouseEvent('click', { bubbles: true, cancelable: true, ...at }), soon === true ? 150 : soon || 1000);
/** The same as a browser sends it, in two: the mouse goes down with its pointer, and a finger's mouse only as it lifts, together with its click. */
const mouse = (kind, el, after) => send(el, new MouseEvent(kind, { bubbles: true, cancelable: true, detail: kind === 'pointerdown' ? 0 : 1 }), after);
const lay = (el, after, finger = false) => { mouse('pointerdown', el, after); if (!finger) mouse('mousedown', el, 0); };
const lift = (el, after, finger = false) => { if (finger) mouse('mousedown', el, after); mouse('click', el, finger ? 0 : after); };
const key = (name, el = document.activeElement, its = {}) => send(el, new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...its }));
const pin = (id) => one(`[data-notebook-pin="${id}"]`);
const shelf = (id) => one(`button[data-notebook-shelf="${id}"]`);
const step = (by) => one(`[data-notebook-step="${by}"]`);
const pinned = () => all('pin').map((el) => el.dataset.notebookPin);
const card = () => one('card').dataset.notebookCard;
const without = (...ids) => ({ ...APPLE, notes: APPLE.notes.filter((note) => !ids.includes(note.id)) });
const close = () => one('own').querySelector('[aria-label="Close"]');
const write = (words) => act(() => {
  const box = host.querySelector('textarea');
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(box, words);
  box.dispatchEvent(new Event('input', { bubbles: true }));
});
const submit = async () => {
  const event = new MouseEvent('click', { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'timeStamp', { value: time += 1000 });
  await act(async () => { host.querySelector('form [type="submit"]').dispatchEvent(event); });
};

describe('the phone: one note at a time', () => {
  it('opens on its first habit, with every note pinned to the year', () => {
    show();
    expect(one('[data-notebook]').dataset.notebook).toBe('single');
    expect(host.querySelector('h3').textContent).toBe('Your Apple notebook');
    expect(text('line')).toBe('10 notes and 3 plans since Mar 20');
    expect(card()).toBe('average');
    expect(text('says')).toBe('It held its 200-day average 7 of the 11 times it came back.');
    expect(text('chip')).toBe('Still holds');
    expect(text('foot')).toBe('Right now  The price is 8% above it.');
    expect(text('place')).toBe('1 of 3');
    expect(pinned().sort()).toEqual(APPLE.notes.map((note) => note.id).sort());
    expect(all('pin').filter((el) => el.getAttribute('aria-pressed') === 'true').map((el) => el.dataset.notebookPin)).toEqual(['average']);
    expect(pin('microsoft').querySelector('[data-notebook-shape]').dataset.notebookShape).toBe('diamond hollow');
    expect(pin('sold').getAttribute('aria-label')).toBe('May 28: We sold two days before its report');
  });
  it('a name too long for the room beside the buttons gives way to the symbol', () => {
    show({ notebook: { ...APPLE, symbol: 'BMY', name: 'Bristol Myers' } });
    expect(host.querySelector('h3').textContent).toBe('Your BMY notebook');
  });
  it('a symbol too long for it as well leaves the title without one', () => {
    show({ notebook: { ...APPLE, name: 'International Business Machines', symbol: 'LONGEST-SYMBOL-X' } });
    expect(one('[data-notebook] h3').textContent).toBe('Your notebook');
  });
  it('steps through a shelf and on to what is still unknown, around in both directions', () => {
    show();
    press(step(1));
    expect([card(), text('place')]).toEqual(['reports', '2 of 3']);
    press(step(1));
    press(step(1));
    expect(card()).toBe('ask');
    expect(one('unknown').textContent).toContain('What does it do after your Trend Follower’s pattern?');
    expect([one('place'), one('open')]).toEqual([null, null]);
    press(step(1));
    expect(card()).toBe('average');
    press(step(-1));
    expect(card()).toBe('ask');
  });
  it('a swipe goes on to the next one; a drag down, a short one, a mouse and a pinch do not', () => {
    show();
    drag(-80, 10);
    expect(card()).toBe('reports');
    for (const none of [[-30, 0], [-60, 60], [-80, 0, 'mouse']]) drag(...none);
    // Two fingers: whatever the first one does after the second came down is no swipe.
    point('pointerdown', 200, 300);
    point('pointerdown', 260, 300, { isPrimary: false });
    point('pointerup', 340, 300, { isPrimary: false });
    point('pointerup', 120, 300);
    expect(card()).toBe('reports');
    expect(one('card').style.touchAction).toBe('pan-y pinch-zoom');
    drag(80, -10);
    expect(card()).toBe('average');
  });
  it('comes back to the note it left on a shelf', () => {
    show();
    press(step(1));
    press(shelf('company'));
    expect([card(), text('says')]).toEqual(['phone', 'About half of what Apple sells is the iPhone.']);
    press(shelf('habits'));
    expect(card()).toBe('reports');
  });
  it('a note that is gone leaves the shelf on its first one', () => {
    show();
    press(step(1));
    show({ notebook: { ...APPLE, notes: APPLE.notes.filter((note) => note.id !== 'reports') } });
    expect([card(), text('place')]).toEqual(['average', '1 of 2']);
  });
  it('the note that shows stays, though nobody chose it: one that comes in before it, or a habit that stops, moves nobody', () => {
    const before = { ...APPLE.notes.find((note) => note.id === 'reports'), id: 'before', day: '2026-03-20' };
    show();
    show({ notebook: { ...APPLE, notes: [before, ...APPLE.notes] } });
    expect([card(), text('place')]).toEqual(['average', '2 of 4']);
    show({ notebook: { ...APPLE, notes: [before, ...APPLE.notes.map((note) => (note.id === 'average' ? { ...note, state: 'stopped' } : note))] } });
    expect([card(), text('place'), text('chip')]).toEqual(['average', '3 of 4', 'Stopped']);
  });
  it('the open question stays for someone who went to it, and gives way to the first note for someone who did not', () => {
    const empty = { ...APPLE, notes: APPLE.notes.filter((note) => note.shelf !== 'plays') };
    for (const goes of [true, false]) {
      act(() => root.render(null));
      show({ notebook: empty });
      press(shelf('plays'));
      if (goes) { room = [900, 700]; act(() => root.render(null)); show({ notebook: empty }); press(shelf('plays')); press(one('[data-notebook-row="ask"]')); }
      show({ notebook: APPLE });
      expect(one('note')?.dataset.notebookNote ?? one('card')?.dataset.notebookCard ?? 'ask').toBe(goes ? 'ask' : 'sold');
      room = null;
    }
  });
  it('its tabs say what is on them, and the arrow keys move along them', () => {
    show();
    expect(all('shelf').map((el) => el.getAttribute('aria-label'))).toEqual(['The company: 3 notes', 'Its habits: 3 notes, 1 stopped', 'Our plays: 4 notes']);
    expect(all('shelf').map((el) => el.tabIndex)).toEqual([-1, 0, -1]);
    shelf('habits').focus();
    key('ArrowRight');
    expect([document.activeElement, card()]).toEqual([shelf('plays'), 'sold']);
    key('ArrowRight');
    expect([document.activeElement, card()]).toEqual([shelf('company'), 'phone']);
    key('ArrowLeft');
    expect(shelf('plays').getAttribute('aria-selected')).toBe('true');
  });
  it('a note of a weekend is there, and the year ends on it', () => {
    // Saturday: the last price is Wednesday’s.
    const own = { ...APPLE.notes.find((note) => note.id === 'own'), id: 'weekend', day: '2027-01-02', proof: null, story: [{ day: '2027-01-02', text: 'You wrote it.' }] };
    show({ notebook: { ...APPLE, today: '2027-01-02', notes: [...APPLE.notes, own] } });
    press(pin('weekend'));
    expect([card(), text('place')]).toEqual(['weekend', '5 of 5']);
    for (let i = 0; i < 12; i += 1) press(one('fill'));
    expect([card(), text('line'), text('key'), one('fill').textContent]).toEqual(['weekend', '11 notes by Jan 2', 'Jan 2', 'Back to today']);
    expect(pinned()).toHaveLength(11);
  });
  it('a note of a weekend is not there on the Friday before it, though its pin stands on that day', () => {
    const own = { ...APPLE.notes.find((note) => note.id === 'own'), id: 'weekend', day: '2026-06-13' };
    const friday = { ...own, id: 'friday', day: '2026-06-12' };
    show({ notebook: { ...APPLE, notes: [...APPLE.notes, own, friday] } });
    const seen = [];
    for (let i = 0; i < 13; i += 1) { press(one('fill')); seen.push([card(), text('line'), text('key'), pinned().length]); }
    expect(seen.filter(([id]) => ['friday', 'weekend', 'reports'].includes(id))).toEqual([['friday', '7 notes by Jun 12', 'Jun 12', 7], ['weekend', '8 notes by Jun 13', 'Jun 13', 8], ['reports', '9 notes by Jul 27', 'Jul 27', 9]]);
  });
  it('without its prices the notes are still there, in words', () => {
    show({ notebook: { ...APPLE, prices: { dates: [], closes: [] } } });
    expect([one('year'), one('fill'), text('key'), card()]).toEqual([null, null, 'We do not have its price right now.', 'average']);
    press(shelf('plays'));
    expect(text('says')).toBe('We sold two days before its report. A month later it was 15% higher.');
    expect(one('card').querySelector('[data-notebook-proof]')).toBeNull();
    press(one('open'));
    expect(one('page').querySelectorAll('li')).toHaveLength(5);
  });
  it('a tab counts a full shelf out as far as it has room', () => {
    const many = Array.from({ length: 9 }, (_, i) => ({ ...APPLE.notes[1], id: `n${i}` }));
    show({ notebook: { ...APPLE, notes: [...APPLE.notes, ...many] } });
    // Three of the twelve, how many more there are, and the open question.
    expect(shelf('company').querySelectorAll('[data-notebook-shape]')).toHaveLength(4);
    expect(shelf('company').textContent).toBe('The company+9');
    expect(shelf('plays').querySelectorAll('[data-notebook-shape]')).toHaveLength(5);
  });
  it('a pin goes to its note; on crowded days to the one that was pressed, whatever lies over it', () => {
    show();
    press(pin('held'));
    expect([card(), shelf('plays').getAttribute('aria-selected')]).toEqual(['held', 'true']);
    // `sales` and `chips` were found a day apart. The press lands on the button of one, over the other's own place.
    const at = (id) => ({ detail: 1, clientX: parseFloat(pin(id).style.left) + 14, clientY: parseFloat(pin(id).style.top) + 12 });
    press(pin('sales'), at('chips'));
    expect(card()).toBe('chips');
    press(pin('sales'));
    expect(card()).toBe('sales');
  });
  it('a part of a picture says its own day and number where the pointer is, and not on the next note', () => {
    show();
    act(() => { all('part')[4].dispatchEvent(new MouseEvent('pointerover', { bubbles: true })); });
    expect(text('foot')).toBe('May 5, 2022  fell, −3.0%');
    expect(one('part').tagName).toBe('SPAN');
    act(() => { one('proof').dispatchEvent(new MouseEvent('pointerout', { bubbles: true, relatedTarget: document.body })); });
    expect(text('foot')).toBe('Right now  The price is 8% above it.');
    press(all('part')[4]);
    expect(text('foot')).toBe('May 5, 2022  fell, −3.0%');
    press(step(1));
    expect(text('foot')).toBe('Next report  Expected in late January');
  });
  it('what a part said is gone once the year is played, on a note that reads the same as well', () => {
    const clock = clockOf();
    const notes = APPLE.notes.map((note) => (note.id === 'average' ? { ...note, earlier: undefined } : note));
    for (const size of [null, [900, 700]]) {
      room = size;
      act(() => root.render(null));
      show({ reducedMotion: false, clock, notebook: { ...APPLE, notes } });
      press(all('part')[4]);
      expect(text('foot')).toBe('May 5, 2022  fell, −3.0%');
      press(one('fill'));
      clock.frame();
      expect([one('note')?.dataset.notebookNote ?? card(), text('foot')]).toEqual(['average', '']);
      press(one('fill'));
      // Back to today, and it is still gone.
      expect(text('foot')).toBe('Right now  The price is 8% above it.');
    }
  });
  it('a reader hears the note that shows: each time it is another one, and never while the year runs by itself', () => {
    const clock = clockOf();
    show({ reducedMotion: false, clock });
    expect([one('aloud').getAttribute('aria-live'), one('aloud').closest('[inert]'), text('aloud')]).toEqual(['polite', null, 'It held its 200-day average 7 of the 11 times it came back.']);
    press(step(1));
    expect(text('aloud')).toBe('It fell the day after 6 of its last 8 reports.');
    press(step(1));
    press(step(1));
    expect(text('aloud')).toBe('What does it do after your Trend Follower’s pattern?');
    press(one('fill'));
    clock.frame();
    expect(text('aloud')).toBe('');
    press(one('fill'));
    expect(text('aloud')).toBe('It held its 200-day average 7 of the 11 times it came back.');
    // The only other line that is said aloud is about a note of their own that was not saved.
    expect(all('[aria-live]')).toEqual([one('aloud'), one('unsaved')]);
    expect(text('unsaved')).toBe('');
    // Note by note it is the player who goes on, so each one is said, with its day.
    show({ clock });
    press(one('fill'));
    press(one('fill'));
    expect(text('aloud')).toBe('Mar 23: About half of what Apple sells is the iPhone.');
  });
  it('what scrolls takes the keys, and the notebook as a whole takes no focus of its own', () => {
    for (const size of [null, [900, 700], [1240, 700]]) {
      room = size;
      act(() => root.render(null));
      show();
      expect(one('[data-notebook]').hasAttribute('tabindex')).toBe(false);
      const scrolls = all('[tabindex="-1"]').filter((el) => el.style.overflowY === 'auto');
      expect(scrolls).toHaveLength(size ? 2 : 1);
    }
  });
});

describe('where the keys are', () => {
  it('the focus stays in the notebook when what held it goes: with the next note on two pages, and on the opened page', () => {
    room = [900, 700];
    show();
    press(pin('reports'));
    press(one('[data-notebook-part-tab="story"]'));
    act(() => one('[data-notebook-part-tab="story"]').focus());
    show({ notebook: without('reports') });
    expect([one('note').dataset.notebookNote, document.activeElement]).toEqual(['average', one('right')]);
    // It has a story as well, and opens at its first part all the same.
    expect(one('note').querySelector('[aria-selected=true]').dataset.notebookPartTab).toBe('proof');
    // On the phone: a part of the opened note goes, with the focus on its tab.
    room = null;
    act(() => root.render(null));
    show();
    press(pin('reports'));
    press(one('open'));
    act(() => one('[data-notebook-part-tab="moves"]').focus());
    show({ notebook: { ...APPLE, notes: APPLE.notes.map((note) => (note.id === 'reports' ? { ...note, more: [] } : note)) } });
    expect(document.activeElement).toBe(one('page'));
    key('Escape');
    expect([one('page'), document.activeElement]).toEqual([null, one('open')]);
    // And a button of the card itself.
    act(() => step(1).focus());
    show({ notebook: { ...without('reports', 'microsoft'), unknown: null } });
    expect([step(1), document.activeElement]).toEqual([null, one('[data-shell-scroll]')]);
  });
  it('it stays where it is while the year goes on from shelf to shelf, also to one with a single note', () => {
    for (const its of [() => one('open'), () => step(1), () => step(-1)]) {
      const clock = clockOf();
      act(() => root.render(null));
      show({ reducedMotion: false, clock });
      press(one('fill'));
      clock.frame();
      act(() => its().focus());
      for (const id of ['phone', 'microsoft', 'sold', 'climb']) {
        clock.until(() => card() === id);
        expect([its() !== null, document.activeElement], id).toEqual([true, its()]);
      }
    }
  });
  it('it is taken from nobody who is somewhere else when a form or a note closes by itself', async () => {
    const box = document.body.appendChild(document.createElement('input'));
    for (const at of [box, document.body]) {
      let done;
      act(() => root.render(null));
      show({ onAddNote: () => new Promise((resolve) => { done = resolve; }) });
      press(one('add'));
      write('Wait a week.');
      await submit();
      act(() => { document.activeElement.blur(); if (at === box) box.focus(); });
      await act(async () => done('mine'));
      expect([one('own'), document.activeElement]).toEqual([null, at]);
    }
    press(pin('average'));
    press(one('open'));
    act(() => box.focus());
    show({ notebook: without('average') });
    expect([one('page'), document.activeElement]).toEqual([null, box]);
    box.remove();
  });
  it('nor is it when the room turns back and a note lies open again; what somebody opens takes it from wherever it was', () => {
    const box = document.body.appendChild(document.createElement('input'));
    const { resize } = roomOf();
    show({ onAddNote: vi.fn() });
    press(one('open'));
    resize(1080, 740);
    act(() => box.focus());
    resize(390, 735);
    expect([one('page') !== null, document.activeElement]).toEqual([true, box]);
    press(one('back'));
    expect(document.activeElement).toBe(box);
    // A screen reader presses a button without moving the focus to it.
    press(one('open'));
    expect(document.activeElement).toBe(one('back'));
    press(one('back'));
    act(() => box.focus());
    press(one('add'));
    expect(document.activeElement).toBe(host.querySelector('textarea'));
    // Nor does a layer that somebody shuts from elsewhere leave the notebook with a claim to it.
    act(() => box.focus());
    press(close());
    act(() => box.blur());
    resize(1080, 740);
    expect(document.activeElement).toBe(document.body);
    box.remove();
  });
  it('a row that goes with its shelf leaves it on the page it was on, and so does a room that turns: the year goes on', () => {
    const { resize } = roomOf();
    const clock = clockOf();
    resize(900, 700);
    show({ reducedMotion: false, clock });
    press(one('fill'));
    clock.frame();
    // Where it was before that does not count.
    for (const last of ['[data-notebook-part-tab="proof"]', '[data-notebook-row="average"]']) act(() => one(last).focus());
    for (const id of ['phone', 'sold', 'reports']) {
      clock.until(() => one('note').dataset.notebookNote === id);
      expect(document.activeElement, id).toBe(one('right').previousElementSibling);
    }
    clock.toEnd();
    expect(one('note').dataset.notebookNote).toBe('chips');
    resize(390, 735);
    act(() => one('fill').focus());
    press(one('fill'));
    clock.frame();
    resize(900, 700);
    expect([clock.asked, document.activeElement]).toEqual([true, one('right').previousElementSibling]);
  });
  it('a window that is left and comes back finds it where it was', () => {
    show();
    press(pin('reports'));
    act(() => step(1).focus());
    // The window goes: a blur, though the button is still the one that is active.
    act(() => { step(1).dispatchEvent(new FocusEvent('focusout', { bubbles: true })); });
    show({ notebook: { ...without('average', 'microsoft'), unknown: null } });
    expect(document.activeElement).toBe(one('[data-shell-scroll]'));
  });
  it('in Safari, which gives a button that is pressed no focus, a note that is shut hands it back, and no other press moves it', () => {
    show();
    press(step(1));
    expect(document.activeElement).toBe(document.body);
    press(one('open'));
    act(() => document.activeElement.blur());
    press(one('[data-notebook-part-tab="story"]'));
    expect(document.activeElement).toBe(document.body);
    press(one('back'));
    expect(document.activeElement).toBe(one('open'));
  });
  it('an arrow key with another key held is the browser’s', () => {
    show();
    for (const its of [{ altKey: true }, { ctrlKey: true }, { metaKey: true }, { shiftKey: true }]) {
      const event = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true, ...its });
      send(shelf('habits'), event);
      expect([event.defaultPrevented, card()]).toEqual([false, 'average']);
    }
    key('ArrowRight', shelf('habits'));
    expect(card()).toBe('sold');
  });
});

describe('a note, opened', () => {
  const open = (id) => { press(pin(id)); act(() => one('open').focus()); press(one('open')); };
  it('a notebook that comes takes the focus from nobody', () => {
    const beside = document.body.appendChild(document.createElement('button'));
    for (const size of [null, [900, 700]]) {
      room = size;
      act(() => root.render(null));
      beside.focus();
      show({ onAddNote: vi.fn() });
      expect(document.activeElement).toBe(beside);
    }
    beside.remove();
  });
  it('lies over the notebook, which rests under it, and hands the focus back when it closes', () => {
    show();
    open('average');
    expect(one('page')).not.toBeNull();
    expect(document.activeElement).toBe(one('back'));
    expect(one('card').closest('[inert]')).not.toBeNull();
    press(one('back'));
    expect(one('page')).toBeNull();
    expect(one('card').closest('[inert]')).toBeNull();
    expect(document.activeElement).toBe(one('open'));
  });
  it('a swipe right behind a layer that has shut is heard: it is no second tap', () => {
    for (const pointerType of ['touch', 'pen']) {
      act(() => root.render(null));
      show();
      press(pin('phone'));
      press(one('open'));
      press(one('back'));
      const was = card();
      drag(-80, 0, pointerType, 150);
      expect(card()).not.toBe(was);
    }
  });
  it('the second tap of a double one does nothing, neither on what has just opened nor on what was under it', () => {
    const onTake = vi.fn();
    show({ onTake, onAddNote: vi.fn() });
    press(pin('average'));
    press(one('open'));
    press(one('[data-notebook-take="doubt"]'), { soon: true });
    press(one('back'), { soon: true });
    expect([onTake.mock.calls.length, one('page') !== null]).toEqual([0, true]);
    press(one('[data-notebook-take="doubt"]'));
    expect(onTake).toHaveBeenCalledTimes(1);
    press(one('back'));
    press(one('open'), { soon: true });
    expect(one('page')).toBeNull();
    press(one('add'));
    const beside = one('beside');
    const start = (after) => { const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true }); send(beside, event, after); return event.defaultPrevented; };
    expect(start(150)).toBe(true);
    press(beside, { soon: true });
    expect(one('own')).not.toBeNull();
    expect(start(1000)).toBe(false);
    press(close());
    press(one('open'), { soon: true });
    expect([one('own'), one('page')]).toEqual([null, null]);
    // A finger counts from where it touches, and not from where it lifts.
    onTake.mockClear();
    for (const finger of [false, true]) {
      lay(one('open'), 1000, finger);
      lift(one('open'), 130, finger);
      const doubt = one('[data-notebook-take="doubt"]');
      lay(doubt, 265, finger);
      lift(doubt, 190, finger);
      expect(onTake, `${finger}`).not.toHaveBeenCalled();
      lay(one('back'), 1000, finger);
      lift(one('back'), 90, finger);
      expect(one('page')).toBeNull();
    }
  });
  it('has a name and a role of its own', () => {
    show();
    open('average');
    expect([one('page').getAttribute('role'), one('page').getAttribute('aria-label')]).toEqual(['dialog', 'It held its 200-day average']);
  });
  it('closes when its note is gone, and does not open again on another one or when it comes back', () => {
    show();
    open('reports');
    show({ notebook: { ...APPLE, notes: APPLE.notes.filter((note) => note.id !== 'reports') } });
    expect([one('page'), card(), document.activeElement]).toEqual([null, 'average', one('open')]);
    show();
    press(step(1));
    expect([card(), one('page')]).toEqual(['reports', null]);
    // With nothing left to open, the focus goes to the notebook itself.
    press(shelf('company'));
    open('phone');
    show({ notebook: { ...APPLE, notes: APPLE.notes.filter((note) => note.shelf !== 'company') } });
    expect([one('page'), one('open'), document.activeElement]).toEqual([null, null, one('[data-shell-scroll]')]);
    show();
    expect([card(), one('page')]).toEqual(['phone', null]);
  });
  it('opened while the year is played, it ends the year, and lies there in today’s words', () => {
    const clock = clockOf();
    show({ reducedMotion: false, clock });
    press(one('fill'));
    clock.until(() => card() === 'microsoft');
    expect(text('says')).toBe('It moves with Microsoft.');
    press(one('open'));
    expect([clock.asked, one('fill').textContent, one('page').querySelector('[data-notebook-says]').textContent]).toEqual([false, 'Watch it fill', 'It no longer moves with Microsoft.']);
    press(one('back'));
    expect(card()).toBe('microsoft');
  });
  it('closes on Escape, which stays with it; with nothing open the page around it hears the key', () => {
    const heard = vi.fn();
    document.addEventListener('keydown', heard);
    show();
    open('average');
    key('Escape');
    expect(one('page')).toBeNull();
    expect(heard).not.toHaveBeenCalled();
    key('Escape');
    expect(heard).toHaveBeenCalledTimes(1);
    document.removeEventListener('keydown', heard);
  });
  it('a habit’s count stands beside others, with its own row counted from the same visits', () => {
    show();
    open('average');
    const page = one('page');
    expect(page.querySelector('[data-notebook-part-tab="proof"]').getAttribute('aria-selected')).toBe('true');
    press(page.querySelector('[data-notebook-part-tab="compared"]'));
    expect(page.textContent).toContain('Is 7 of 11 a lot?');
    expect(page.textContent).toContain('Apple at its 200-day average7 of 11');
    expect(page.textContent).toContain('Apple on any day at all654 of 1,495');
    expect([...page.querySelectorAll('tbody tr')].map((row) => [...row.children].map((cell) => cell.textContent).join(' '))).toEqual(['20-day 20 19 9 48', '50-day 11 14 5 30', '100-day 8 10 4 22', '200-day 7 3 1 11']);
    press(page.querySelector('[data-notebook-part-tab="story"]'));
    expect([...page.querySelectorAll('li')].map((line) => line.textContent)).toEqual([
      'Mar 20Found in the chart. It had held 6 of 10 times.', 'Mar 23Came back beside your first plan.', 'Apr 1The 11th time. It held again.', 'Last nightChecked again. Still holds.',
    ]);
  });
  it('a habit that is not counted in visits can be compared as well, with the numbers its own row was given', () => {
    const [compared] = APPLE.notes.find((note) => note.id === 'average').more;
    const sales = APPLE.notes.find((note) => note.id === 'sales');
    const own = (row) => ({ ...compared, rows: [{ name: 'Apple', own: true, ...row }, { name: 'The others', n: 30, of: 90 }], others: { title: 'Its other averages', rows: [{ name: '20-day', held: 1, fell: 2, neither: 3 }, { name: '200-day', own: true }] } });
    const look = (note) => {
      act(() => root.render(null));
      show({ notebook: { ...APPLE, notes: [{ ...sales, shelf: 'habits', ...note }] } });
      press(one('open'));
      const tabs = [...one('page').querySelectorAll('[role=tab]')].map((tab) => tab.textContent);
      press(one('[data-notebook-part-tab="compared"]'));
      return [tabs, one('page').querySelector('h4').textContent, one('page').textContent.match(/(Apple|The others)[\d,]+ of \d+/g), [...one('page').querySelectorAll('tbody th')].map((cell) => cell.textContent)];
    };
    expect(look({ more: [own({ n: 40, of: 60 })] })).toEqual([['Then and now', 'Compared', 'Its story'], 'Is +15% a lot?', ['Apple40 of 60', 'The others30 of 90'], ['20-day']]);
    expect(look({ more: [own()], proof: { kind: 'quote', text: '“Up.”', by: 'Apple' } })).toEqual([['In their words', 'Compared', 'Its story'], 'Compared', ['The others30 of 90'], ['20-day']]);
    // One that is drawn in years is compared by its last one.
    expect(look({ more: [own()], proof: APPLE.notes.find((note) => note.id === 'microsoft').proof })[2]).toEqual(['Apple56 of 100', 'The others30 of 90']);
  });
  it('the part that is open stays open when another one comes in before it', () => {
    const reports = APPLE.notes.find((note) => note.id === 'reports');
    const given = (more) => show({ notebook: { ...APPLE, notes: [{ ...reports, more }] } });
    given(reports.more);
    press(one('open'));
    press(one('[data-notebook-part-tab="moves"]'));
    expect(one('page').textContent).toContain('A month later it was higher');
    given([{ ...reports.more[0], title: 'A week later', line: 'A week later it was higher 5 of the 8 times.' }, ...reports.more]);
    expect([one('page').textContent.includes('A month later it was higher'), one('page').querySelector('[aria-selected=true]').textContent]).toEqual([true, 'A month later']);
    // Four parts do not fit a narrow phone side by side: the last ones go on to a second row.
    expect([one('page').querySelectorAll('[role=tab]').length, one('page').querySelector('[role=tablist]').style.flexWrap]).toEqual([4, 'wrap']);
  });
  it('the part that is open stays open when the phone is turned, and a note that is opened again starts at its first', () => {
    const { resize } = roomOf();
    const part = () => host.querySelector('[data-notebook-note] [aria-selected=true]').textContent;
    show();
    open('average');
    press(one('[data-notebook-part-tab="compared"]'));
    resize(900, 700);
    expect([one('page'), part()]).toEqual([null, 'Compared']);
    press(one('[data-notebook-part-tab="story"]'));
    resize(390, 700);
    expect([one('page') !== null, part()]).toEqual([true, 'Its story']);
    press(one('back'));
    press(one('open'));
    expect(part()).toBe('The count');
    // On two pages as well: another note, and back.
    press(one('[data-notebook-part-tab="story"]'));
    resize(900, 700);
    press(pin('reports'));
    expect(part()).toBe('The next day');
    press(pin('average'));
    expect(part()).toBe('The count');
  });
  it('words alone keep what stands under a picture', () => {
    show({ notebook: { ...APPLE, notes: [{ ...APPLE.notes.find((note) => note.id === 'chips'), proof: null }] } });
    press(one('open'));
    expect(one('page').querySelector('[data-notebook-proof]')).toBeNull();
    expect(one('page').textContent).toMatch(/Apple’s call with investors, Nov 2After the cost of making what it sells/);
  });
  it('a count of more times than its picture holds says so, on it and to a reader', () => {
    const average = APPLE.notes.find((note) => note.id === 'average');
    const many = (n) => Array.from({ length: n }, (_, i) => ({ ...average.proof.visits[i % 11], day: `20${10 + i}-03-05` }));
    const look = (n) => { show({ notebook: { ...APPLE, notes: [{ ...average, proof: { ...average.proof, visits: many(n) } }] } }); return [one('proof').textContent.match(/The last \d+ of \d+ times/)?.[0], one('proof').getAttribute('aria-label').split(':')[0]]; };
    expect(look(18)).toEqual(['The last 16 of 18 times', '200-day average. The last 16 of 18 times. Mar 5, 2012']);
    expect(look(16)).toEqual([undefined, '200-day average. Mar 5, 2010']);
  });
  it('the spoken words of a picture have one stop after each part, and its even line', () => {
    const microsoft = APPLE.notes.find((note) => note.id === 'microsoft');
    for (const caption of ['Days out of 100, the same way', 'Days out of 100, the same way.']) {
      show({ notebook: { ...APPLE, notes: [{ ...microsoft, proof: { ...microsoft.proof, caption } }] } });
      expect(one('proof').getAttribute('aria-label')).toBe('Days out of 100, the same way. 2021: 78 of 100; 2022: 81 of 100; 2023: 74 of 100; 2024: 64 of 100; 2025: 62 of 100; 2026: 56 of 100; a coin flip: 50 of 100');
    }
  });
  it('what a picture is of comes first in its spoken words', () => {
    const words = () => one('proof').getAttribute('aria-label').split('. ')[0];
    show();
    press(pin('reports'));
    expect(words()).toBe('The next day');
    press(one('open'));
    press(one('[data-notebook-part-tab="moves"]'));
    expect(one('page').querySelector('[data-notebook-proof]').getAttribute('aria-label')).toMatch(/^A month later\. Jan 30, 2025: \+1\.8%; /);
  });
  it('the prices of a plan have the decimals of the stock’s own last price, whatever each of them is', () => {
    const sold = APPLE.notes.find((note) => note.id === 'sold');
    const look = (last) => {
      const closes = APPLE.prices.closes.map(() => last);
      show({ notebook: { ...APPLE, prices: { ...APPLE.prices, closes }, plans: [{ ...APPLE.plans[0], entry: 0.9812, exit: 1.05 }], notes: [{ ...sold, proof: { kind: 'plan', planId: 'first' } }] } });
      return [[...one('proof').querySelectorAll('span')].map((word) => word.textContent).filter((word) => word.includes('$')), one('proof').getAttribute('aria-label')];
    };
    expect(look(0.97)).toEqual([['In $0.9812', 'Out $1.0500'], 'The plan. Mar 23: In $0.9812; Apr 28: Out $1.0500']);
    expect(look(1.2)).toEqual([['In $0.98', 'Out $1.05'], 'The plan. Mar 23: In $0.98; Apr 28: Out $1.05']);
  });
  it('a report that is still to come is not in the picture of a plan; a day of another year has its year in words, and none in the picture', () => {
    const sold = APPLE.notes.find((note) => note.id === 'sold');
    show({ notebook: { ...APPLE, notes: [{ ...sold, proof: { ...sold.proof, report: '2027-01-28' } }] } });
    expect([one('proof').getAttribute('aria-label'), one('proof').textContent.includes('Its report')]).toEqual(['The plan. Mar 23: In $251.49; Apr 28: Out $270.71; May 28: $312.51', false]);
    show({ notebook: { ...APPLE, today: '2027-01-04', notes: [sold] } });
    expect(all('proof').map((proof) => [...proof.querySelectorAll('span')].map((word) => word.textContent).filter((word) => word.includes('$')))).toEqual([['In $251.49', 'Out $270.71', '$312.51 on May 28']]);
    expect([one('proof').getAttribute('aria-label').endsWith('; May 28, 2026: $312.51'), pin('sold').title]).toEqual([true, 'May 28, 2026: We sold two days before its report']);
  });
  it('a plan of one day, in and out at one price, is drawn without a word from React', () => {
    const sold = APPLE.notes.find((note) => note.id === 'sold');
    const plans = [{ ...APPLE.plans[0], to: '2026-03-23', entry: 250, exit: 250, movePct: 0 }];
    show({ notebook: { ...APPLE, plans, notes: [{ ...sold, proof: { kind: 'plan', planId: 'first' } }] } });
    expect(one('proof').getAttribute('aria-label')).toBe('The plan. Mar 23: In $250.00; Mar 23: Out $250.00');
    expect(text('chip')).toBe('0.0%');
  });
  it('a day it came back beside a plan has a shape of its own in the story, on every shelf', () => {
    show();
    for (const [id, shapes] of [['phone', ['dot', 'square', 'dot']], ['held', ['dot', 'dot', 'dot', 'dot', 'square']]]) {
      open(id);
      expect([...one('page').querySelectorAll('li [data-notebook-shape]')].map((shape) => shape.dataset.notebookShape)).toEqual(shapes);
      press(one('back'));
    }
  });
  it('another picture of the same habit has its own line, and its parts are buttons', () => {
    show();
    open('reports');
    press(one('page').querySelector('[data-notebook-part-tab="moves"]'));
    expect(one('page').textContent).toContain('A month later it was higher 6 of the 8 times.');
    const parts = [...one('page').querySelectorAll('[data-notebook-part]')];
    expect(parts.map((part) => [part.tagName, part.getAttribute('aria-label')])[0]).toEqual(['BUTTON', 'Jan 30, 2025: +1.8%']);
    press(parts[1]);
    expect(one('page').querySelector('[data-notebook-foot]').textContent).toContain('−5.8%');
    // And what it said stays with it.
    press(one('page').querySelector('[data-notebook-part-tab="proof"]'));
    expect(one('page').querySelector('[data-notebook-foot]').textContent).not.toContain('−5.8%');
  });
  it('a year has two digits where its column has no room for four, and all of them in words', () => {
    const years = Array.from({ length: 12 }, (_, i) => ({ year: 2015 + i, value: 44 + i }));
    show({ notebook: { ...APPLE, notes: APPLE.notes.map((note) => (note.id === 'microsoft' ? { ...note, proof: { ...note.proof, years } } : note)) } });
    press(pin('microsoft'));
    expect(one('proof').textContent).toContain('’15');
    expect(one('proof').textContent).not.toContain('2015');
    expect(one('proof').getAttribute('aria-label')).toContain('2015: 44 of 100; 2016: 45 of 100');
  });
  it('a name stands in the middle of its column, also where it is wider than that', () => {
    show();
    press(pin('microsoft'));
    const names = all('part').flatMap((part) => [...part.children]).filter((said) => /^(’|20)\d\d$/.test(said.textContent));
    expect(names).toHaveLength(APPLE.notes.find((note) => note.id === 'microsoft').proof.years.length);
    for (const { style } of names) expect([style.left, style.right, style.transform]).toEqual(['50%', '', 'translateX(-50%)']);
  });
  it('a day the price did not move is neither up nor down', () => {
    const still = { ...APPLE.notes.find((note) => note.id === 'reports') };
    still.proof = { ...still.proof, moves: [{ day: '2026-01-29', pct: 1 }, { day: '2026-04-30', pct: 0 }, { day: '2026-07-30', pct: -1 }] };
    show({ notebook: { ...APPLE, notes: [still] } });
    const inks = all('part').map((part) => part.firstChild.style.background);
    expect(new Set(inks).size).toBe(3);
  });
  it('a fact or a play is one page: its picture, and its story under it', () => {
    show();
    open('sold');
    const page = one('page');
    expect(page.querySelectorAll('[role=tab]')).toHaveLength(0);
    expect(page.querySelector('[data-notebook-proof="plan"]').getAttribute('aria-label')).toBe('The plan. Mar 23: In $251.49; Apr 28: Out $270.71; Apr 30: Its report; May 28: $312.51');
    expect(page.querySelectorAll('li')).toHaveLength(5);
  });
  it('two things on one day are two lines of its story', () => {
    const story = [{ day: '2026-05-28', text: 'Apple rose.' }, { day: '2026-05-28', text: 'The Film Room wrote this down.' }, { day: '2026-05-28', text: 'Apple rose.' }];
    show({ notebook: { ...APPLE, notes: APPLE.notes.map((note) => (note.id === 'sold' ? { ...note, story } : note)) } });
    open('sold');
    expect([...one('page').querySelectorAll('li')].map((line) => line.textContent)).toEqual(['May 28Apple rose.', 'May 28The Film Room wrote this down.', 'May 28Apple rose.']);
  });
  it('the parts of its sales have their names under them, or in a row where one is too long for that', () => {
    const parts = (name) => { const [phone] = APPLE.notes; show({ notebook: { ...APPLE, notes: [{ ...phone, proof: { ...phone.proof, parts: [{ name, pct: 53, own: true }, { name: 'The rest', pct: 47 }] } }] } }); return one('card').textContent; };
    expect(parts('iPhone')).toContain('$53$47iPhoneThe rest');
    expect(parts('Phones, tablets and watches')).toContain('$53$47Phones, tablets and watches $53The rest $47');
  });
  it('a share whose number has no room on its part has it beside its name, and is never cut to another number', () => {
    const [phone] = APPLE.notes;
    const look = (...pcts) => { show({ notebook: { ...APPLE, notes: [{ ...phone, proof: { ...phone.proof, parts: pcts.map((pct, i) => ({ name: ['iPhone', 'Mac', 'Else'][i], pct, own: !i })) } }] } }); return all('share').map((part) => part.textContent); };
    expect(look(50.4, 15.5, 34.1)).toEqual(['$50.4', '', '$34.1']);
    expect(one('card').textContent).toContain('iPhone $50.4Mac $15.5Else $34.1');
    // Two digits have room where two and a decimal have none.
    expect(look(50, 16, 34)).toEqual(['$50', '$16', '$34']);
    expect(one('card').textContent).toContain('iPhoneMacElse');
  });
  it('a part of its sales is as wide as its share, however small', () => {
    const [phone] = APPLE.notes;
    const shares = [90, 8, 2];
    show({ notebook: { ...APPLE, notes: [{ ...phone, proof: { ...phone.proof, parts: shares.map((pct, i) => ({ name: `part ${i}`, pct, own: !i })) } }] } });
    const wide = all('share').map((part) => parseFloat(part.style.width));
    shares.forEach((pct, i) => expect(wide[i] / wide[0]).toBeCloseTo(pct / 90, 6));
    expect(wide.reduce((sum, one) => sum + one, 4)).toBeCloseTo(326, 6);
    // Its number stands over it: nothing in it can push it wider.
    expect(all('share').map((part) => [part.style.padding, part.firstChild?.style.position])).toEqual([['', 'absolute'], ['', undefined], ['', undefined]]);
  });
  it('a number and the one before it are two bars, as long as they are large', () => {
    show();
    press(pin('sales'));
    expect(all('pair').map((bar) => parseFloat(bar.style.width))).toEqual([expect.closeTo(86.8, 1), 100]);
  });
  it('a loss has no bar, and no percent: its number says it', () => {
    const sales = APPLE.notes.find((note) => note.id === 'sales');
    const look = (was, is) => { show({ notebook: { ...APPLE, notes: [{ ...sales, proof: { kind: 'pair', rows: [{ name: '2025', value: was, text: `${was}` }, { name: '2026', value: is, text: `${is}`, own: true }] } }] } }); return all('pair').map((bar) => bar.style.width); };
    expect([look(-3, 2), look(-3, -1), look(0, 0)]).toEqual([['0%', '100%'], ['0%', '0%'], ['0%', '0%']]);
  });
  it('the player says what they make of it, and takes that back; their own words are not asked about', () => {
    const onTake = vi.fn();
    show({ onTake });
    open('average');
    press(one('[data-notebook-take="trust"]'));
    expect(onTake).toHaveBeenLastCalledWith('average', 'trust');
    show({ onTake, notebook: { ...APPLE, notes: APPLE.notes.map((note) => (note.id === 'average' ? { ...note, take: 'trust' } : note)) } });
    expect(one('[data-notebook-take="trust"]').getAttribute('aria-pressed')).toBe('true');
    expect(one('page').textContent).toContain('You trust this note.');
    press(one('[data-notebook-take="trust"]'));
    expect(onTake).toHaveBeenLastCalledWith('average', null);
    press(one('[data-notebook-take="doubt"]'));
    expect(onTake).toHaveBeenLastCalledWith('average', 'doubt');
    press(one('back'));
    open('own');
    expect(one('take')).toBeNull();
    show();
    press(one('back'));
    open('average');
    expect(one('take')).toBeNull();
  });
});

describe('the year, played again', () => {
  it('fills up day by day: only what had been found stands there, as it read then', () => {
    const clock = clockOf();
    show({ reducedMotion: false, clock, onAddNote: vi.fn() });
    expect([one('fill').textContent, one('add') !== null]).toEqual(['Watch it fill', true]);
    press(one('fill'));
    clock.frame();
    expect(one('fill').textContent).toBe('Stop');
    expect([pinned(), text('line'), text('key'), text('chip')]).toEqual([['average'], '1 note by Mar 20', 'Mar 20', 'Still holds']);
    expect(text('says')).toBe('It held its 200-day average 6 of the 10 times it came back.');
    expect([one('add'), one('unknown')]).toEqual([null, null]);
    // On to the Microsoft note, found April 8 and stopped May 13.
    clock.until(() => card() === 'microsoft');
    expect([text('says'), text('chip'), text('key')]).toEqual(['It moves with Microsoft.', 'Still holds', 'Apr 8']);
    // The days go by under a note as well.
    clock.until(() => text('key') !== 'Apr 8');
    expect([card(), text('chip'), text('key').slice(0, 3)]).toEqual(['microsoft', 'Still holds', 'Apr']);
    clock.until(() => text('chip') === 'Stopped');
    expect([text('says'), text('key')]).toEqual(['It no longer moves with Microsoft.', 'May 13']);
    expect(pinned().sort()).toEqual(['average', 'microsoft', 'phone']);
    clock.toEnd();
    expect([one('fill').textContent, text('line'), card()]).toEqual(['Watch it fill', '10 notes and 3 plans since Mar 20', 'chips']);
    expect(clock.asked).toBe(false);
  });
  it('stops where it is, and a tab or a pin stops it as well', () => {
    const clock = clockOf();
    show({ reducedMotion: false, clock });
    press(one('fill'));
    clock.until(() => card() === 'sold');
    press(one('fill'));
    expect([clock.asked, card(), pinned().length]).toEqual([false, 'sold', 10]);
    press(one('fill'));
    clock.frame();
    press(shelf('company'));
    expect([clock.asked, card(), text('key')]).toEqual([false, 'phone', 'Pins are notes. The thick line is when we owned it.']);
    press(one('fill'));
    clock.frame();
    press(pin('average'));
    expect([clock.asked, card()]).toEqual([false, 'average']);
  });
  it('the second tap of a double one neither stops it as it starts nor starts it again as it stops', () => {
    const clock = clockOf();
    show({ reducedMotion: false, clock });
    press(one('fill'));
    press(one('fill'), { soon: true });
    expect([clock.asked, one('fill').textContent]).toEqual([true, 'Stop']);
    clock.until(() => card() === 'phone');
    press(one('fill'));
    press(one('fill'), { soon: true });
    expect([clock.asked, one('fill').textContent, card()]).toEqual([false, 'Watch it fill', 'phone']);
    // Nor is it for a pin that stands there now. It makes the rest no longer: a press after it is heard.
    press(one('fill'));
    clock.until(() => card() === 'microsoft');
    press(pin('average'));
    press(pin('sold'), { soon: true });
    expect([clock.asked, card()]).toEqual([false, 'average']);
    press(pin('sold'), { soon: 300 });
    expect(card()).toBe('sold');
    // Note by note each press counts, but for the one behind the first and the one behind the last.
    show({ clock });
    press(one('fill'));
    press(one('fill'), { soon: true });
    expect(card()).toBe('average');
    press(one('fill'));
    press(one('fill'), { soon: true });
    expect(card()).toBe('microsoft');
    while (one('fill').textContent === 'Next note') press(one('fill'));
    press(one('fill'));
    press(one('fill'), { soon: true });
    expect([one('fill').textContent, card()]).toEqual(['Watch it fill', 'chips']);
  });
  it('asks nothing while it is played: what was unknown on those days is not kept', () => {
    for (const size of [null, [900, 700], [1240, 700]]) {
      room = size;
      act(() => root.render(null));
      show();
      // A hollow shape on its tab, and on two pages a row under its notes.
      const asks = () => all('[data-notebook-shape="dot hollow"]').length + all('[data-notebook-row="ask"]').length;
      const before = asks();
      press(one('fill'));
      expect([before > 0, asks(), one('unknown')], `${size}`).toEqual([true, 0, null]);
      // The one note of that day is the only place on its shelf: one dot, between two buttons that stay as long as the year is played.
      if (!size) expect(step(1).previousElementSibling.childElementCount).toBe(1);
    }
  });
  it('a press that ends nothing holds no other one back: “Stop” is heard right behind it', () => {
    const clock = clockOf();
    show({ reducedMotion: false, clock });
    press(one('fill'));
    clock.frame();
    press(one('key'));
    press(one('fill'), { soon: true });
    expect([clock.asked, one('fill').textContent]).toEqual([false, 'Watch it fill']);
  });
  it('a step or a swipe from a day of the year goes on along today’s shelf, also where one note stood alone', () => {
    for (const goOn of [() => press(step(1)), () => drag(-80)]) {
      const clock = clockOf();
      act(() => root.render(null));
      show({ reducedMotion: false, clock });
      press(one('fill'));
      clock.until(() => card() === 'phone');
      expect(text('place')).toBe('1 of 1');
      goOn();
      expect([clock.asked, card(), text('place')]).toEqual([false, 'sales', '2 of 3']);
    }
  });
  it('goes on from where it was after the tab was away, and asks for nothing once the page is gone', () => {
    const clock = clockOf();
    show({ reducedMotion: false, clock });
    press(one('fill'));
    clock.frame();
    clock.frame(600000);
    expect([card(), one('fill').textContent]).toEqual(['average', 'Stop']);
    act(() => root.render(null));
    expect(clock.asked).toBe(false);
  });
  it('with reduced motion each press goes on by one note, and no frame is asked for', () => {
    const clock = clockOf();
    show({ clock });
    press(one('fill'));
    expect([one('fill').textContent, card(), text('line')]).toEqual(['Next note', 'average', '1 note by Mar 20']);
    const open = () => all('shelf').find((tab) => tab.getAttribute('aria-selected') === 'true').dataset.notebookShelf;
    const seen = [`${open()} ${card()}`];
    for (let i = 0; i < 10; i += 1) { press(one('fill')); seen.push(`${open()} ${card()}`); }
    expect(seen).toEqual([
      'habits average', 'company phone', 'habits microsoft', 'habits microsoft', 'plays sold', 'plays climb', 'plays own', 'habits reports', 'plays held', 'company sales', 'company chips',
    ]);
    press(one('fill'));
    expect([one('fill').textContent, card(), pinned().length]).toEqual(['Watch it fill', 'chips', 10]);
    expect(clock.asked).toBe(false);
  });
  it('a notebook that changes while it plays ends it, on the note it was on', () => {
    const clock = clockOf();
    show({ reducedMotion: false, clock });
    press(one('fill'));
    clock.until(() => card() === 'sold');
    show({ reducedMotion: false, clock, notebook: { ...APPLE, notes: APPLE.notes.slice(1) } });
    expect([clock.asked, one('fill').textContent, card(), shelf('plays').getAttribute('aria-selected')]).toEqual([false, 'Watch it fill', 'sold', 'true']);
    // And where that very note is gone, on the one the player was on before.
    press(pin('held'));
    press(one('fill'));
    clock.until(() => card() === 'sold');
    show({ reducedMotion: false, clock, notebook: without('sold') });
    expect([clock.asked, one('fill').textContent, card()]).toEqual([false, 'Watch it fill', 'held']);
    // Where that one is gone, and not the one the year is on, it ends there all the same.
    show({ reducedMotion: false, clock });
    press(one('fill'));
    clock.until(() => card() === 'own');
    show({ reducedMotion: false, clock, notebook: without('held') });
    expect([clock.asked, card()]).toEqual([false, 'own']);
    // Or where nothing is left to play at all.
    press(one('fill'));
    clock.until(() => card() === 'climb');
    show({ reducedMotion: false, clock, notebook: { ...APPLE, notes: APPLE.notes.filter((note) => note.id === 'phone') } });
    expect([clock.asked, one('fill'), pinned()]).toEqual([false, null, ['phone']]);
  });
  it('asked for less motion in the middle, it stops its frames where it is and goes on note by note', () => {
    const clock = clockOf();
    show({ reducedMotion: false, clock });
    press(one('fill'));
    clock.until(() => card() === 'sold');
    show({ clock });
    expect([clock.asked, card(), one('fill').textContent]).toEqual([false, 'sold', 'Next note']);
    press(one('fill'));
    expect([clock.asked, card()]).toEqual([false, 'climb']);
    // And no longer: it runs on from there.
    show({ reducedMotion: false, clock });
    expect([clock.asked, one('fill').textContent]).toEqual([true, 'Stop']);
    clock.frame();
    expect(card()).toBe('climb');
    clock.until(() => card() === 'own');
  });
  it('without the page’s own answer it follows the device, also when that changes while the year is played', () => {
    const [clock, device] = [clockOf(), deviceOf()];
    show({ reducedMotion: undefined, clock });
    press(one('fill'));
    clock.until(() => card() === 'sold');
    device.turn(true);
    expect([clock.asked, card(), one('fill').textContent]).toEqual([false, 'sold', 'Next note']);
    device.turn(false);
    expect([clock.asked, one('fill').textContent]).toEqual([true, 'Stop']);
    // The page's own answer goes before it.
    show({ reducedMotion: false, clock });
    device.turn(true);
    expect([clock.asked, one('fill').textContent]).toEqual([true, 'Stop']);
    act(() => root.render(null));
    expect(device.told.size).toBe(0);
  });
  it('a plan that had not ended yet has no end: not beside its note, not in its picture, not in words', () => {
    const early = { ...APPLE.notes.find((note) => note.id === 'climb'), day: '2026-06-04' };
    const notes = [APPLE.notes.find((note) => note.id === 'average'), early, APPLE.notes.find((note) => note.id === 'chips')];
    show({ notebook: { ...APPLE, notes } });
    press(one('fill'));
    press(one('fill'));
    expect([card(), text('key'), text('chip'), one('proof').getAttribute('aria-label'), one('proof').textContent.includes('Out')]).toEqual(['climb', 'Jun 4', null, 'The plan. Jun 2: In $315.20', false]);
    press(shelf('plays'));
    expect([text('chip'), one('proof').getAttribute('aria-label')]).toEqual(['−7.8%', 'The plan. Jun 2: In $315.20; Jun 9: Out $290.55']);
    // Nor at the end of its row, on either wide form.
    for (const size of [[900, 700], [1240, 700]]) {
      room = size;
      act(() => root.render(null));
      show({ notebook: { ...APPLE, notes } });
      const row = () => one('[data-notebook-row="climb"]').lastChild.textContent;
      press(one('fill'));
      press(one('fill'));
      expect([one('note').dataset.notebookNote, row()]).toEqual(['climb', '']);
      press(one('fill'));
      press(one('fill'));
      press(pin('climb'));
      expect([one('fill').textContent, row()]).toEqual(['Watch it fill', '−7.8%']);
    }
  });
  it('a reader is told of the pins that are there, and not of those to come', () => {
    show();
    expect(one('year').getAttribute('aria-label')).toBe('Apple’s price since Feb 18, with 10 notes pinned to their days');
    press(one('fill'));
    expect(one('year').getAttribute('aria-label')).toBe('Apple’s price since Feb 18, with 1 note pinned to its day');
  });
  it('words of a day whose plan is gone are told in words alone, and the year plays through them', () => {
    const notes = APPLE.notes.map((note) => (note.id === 'microsoft' ? { ...note, earlier: [{ ...note.earlier[0], proof: { kind: 'plan', planId: 'gone' } }] } : note));
    show({ notebook: { ...APPLE, notes } });
    for (let i = 0; i < 3; i += 1) press(one('fill'));
    expect([card(), text('says'), one('proof')]).toEqual(['microsoft', 'It moves with Microsoft.', null]);
    press(one('fill'));
    expect([card(), one('proof').dataset.notebookProof]).toEqual(['microsoft', 'years']);
  });
});

describe('a note of the player’s own', () => {
  const start = (onAddNote, more = {}) => { show({ onAddNote, ...more }); act(() => one('add').focus()); press(one('add')); };
  it('is saved in their words, and its card is the one that shows', async () => {
    const mine = { id: 'mine', shelf: 'plays', day: APPLE.today, by: 'player', source: 'own', state: 'own', line: '“Wait a week.”', short: '“Wait a week.”', proof: null, story: [{ day: APPLE.today, text: 'You wrote it.' }] };
    const onAddNote = vi.fn(async () => 'mine');
    start(onAddNote);
    expect(document.activeElement).toBe(host.querySelector('textarea'));
    expect(one('card').closest('[inert]')).not.toBeNull();
    const save = host.querySelector('button[type=submit]');
    const ready = () => save.getAttribute('aria-disabled') === 'false';
    expect(ready()).toBe(false);
    write('   ');
    expect(ready()).toBe(false);
    await submit();
    expect(onAddNote).not.toHaveBeenCalled();
    write(' Wait a week. ');
    expect(ready()).toBe(true);
    await submit();
    expect(onAddNote).toHaveBeenCalledWith('Wait a week.');
    expect([one('own'), document.activeElement]).toEqual([null, one('add')]);
    show({ onAddNote, notebook: { ...APPLE, notes: [...APPLE.notes, mine] } });
    expect([card(), text('says'), text('place')]).toEqual(['mine', '“Wait a week.”', '5 of 5']);
    // Words alone have no picture beside them.
    expect(one('card').querySelector('[data-notebook-proof]')).toBeNull();
    // It showed once, as it came: whoever goes on from there is not brought back to it.
    press(step(-1));
    show({ onAddNote, notebook: { ...APPLE, notes: [...APPLE.notes, mine, { ...mine, id: 'next' }] } });
    expect([card(), text('place')]).toEqual(['held', '4 of 6']);
  });
  it('a saved note that is gone and comes back does not take anybody to it again', async () => {
    const mine = { ...APPLE.notes.find((note) => note.id === 'own'), id: 'mine' };
    const onAddNote = vi.fn(async () => 'mine');
    start(onAddNote);
    write('Wait a week.');
    await submit();
    const given = (notes) => { show({ onAddNote, notebook: { ...APPLE, notes } }); return card(); };
    expect([given([...APPLE.notes, mine]), given(APPLE.notes), given([...APPLE.notes, mine])]).toEqual(['mine', 'sold', 'sold']);
  });
  it('whoever goes somewhere else before a saved note has come in stays there', async () => {
    const mine = { ...APPLE.notes.find((note) => note.id === 'own'), id: 'mine' };
    const onAddNote = vi.fn(async () => 'mine');
    // A swipe makes no click.
    for (const [goes, stays] of [[() => press(step(1)), 'climb'], [() => drag(-80), 'climb'], [() => press(shelf('company')), 'phone'], [() => press(pin('held')), 'held']]) {
      act(() => root.render(null));
      start(onAddNote);
      write('Wait a week.');
      await submit();
      expect(card()).toBe('sold');
      goes();
      show({ onAddNote, notebook: { ...APPLE, notes: [...APPLE.notes, mine] } });
      expect(card()).toBe(stays);
    }
  });
  it('whoever presses anything before a saved note has come in has gone on: it shuts no page and takes nobody away', async () => {
    const mine = { ...APPLE.notes.find((note) => note.id === 'own'), id: 'mine' };
    const onAddNote = vi.fn(async () => 'mine');
    const comes = () => show({ onAddNote, notebook: { ...APPLE, notes: [...APPLE.notes, mine] } });
    const save = async () => { act(() => root.render(null)); start(onAddNote); write('Wait a week.'); await submit(); };
    await save();
    press(one('open'));
    comes();
    expect(one('page').getAttribute('aria-label')).toBe('We sold two days before its report');
    press(one('back'));
    expect(card()).toBe('sold');
    // On two pages: the page that is read stays, after a press on it or a key.
    room = [900, 700];
    for (const [reads, stays] of [[() => press(one('note')), 'sold'], [() => key('ArrowDown', one('right')), 'sold'], [() => {}, 'mine']]) {
      await save();
      expect(one('note').dataset.notebookNote).toBe('sold');
      reads();
      comes();
      expect(one('note').dataset.notebookNote).toBe(stays);
    }
  });
  it('the second tap on “Add it” opens nothing under the form that has closed', async () => {
    start(vi.fn(async () => 'mine'));
    write('Wait a week.');
    await submit();
    press(one('open'), { soon: true });
    expect([one('own'), one('page')]).toEqual([null, null]);
    press(one('open'));
    expect(one('page')).not.toBeNull();
  });
  it('and it is no sign that the player has gone on: the saved note still shows as it comes', async () => {
    const onAddNote = vi.fn(async () => 'mine');
    start(onAddNote);
    write('Wait a week.');
    await submit();
    press(one('open'), { soon: true });
    show({ onAddNote, notebook: { ...APPLE, notes: [...APPLE.notes, { ...APPLE.notes.find((note) => note.id === 'own'), id: 'mine' }] } });
    expect(card()).toBe('mine');
  });
  it('stays when the page takes away what saves it: the notebook is not left asleep under nothing, and the words are kept', async () => {
    const onAddNote = vi.fn(async () => 'mine');
    start(onAddNote);
    write('Wait a week.');
    show();
    expect(host.querySelector('textarea').value).toBe('Wait a week.');
    await submit();
    expect([one('own').textContent.includes('It was not saved.'), onAddNote.mock.calls.length]).toEqual([true, 0]);
    key('Escape');
    expect([one('own'), one('add'), host.querySelector('[inert]'), text('unsaved')]).toEqual([null, null, null, '']);
    press(shelf('company'));
    expect(card()).toBe('phone');
    show({ onAddNote });
    expect(one('add').textContent).toBe('Not saved');
    press(one('add'));
    await submit();
    expect(onAddNote).toHaveBeenCalledWith('Wait a week.');
  });
  it('a save that fails keeps the words and says so, and the next try goes through', async () => {
    const onAddNote = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce('mine');
    start(onAddNote);
    write('Wait a week.');
    const alert = () => one('own').querySelector('[role="alert"]')?.textContent ?? null;
    expect(alert()).toBeNull();
    await submit();
    expect(alert()).toBe('It was not saved. Your words are still here. Try again.');
    expect(host.querySelector('textarea').value).toBe('Wait a week.');
    await submit();
    expect([onAddNote.mock.calls.length, one('own')]).toEqual([2, null]);
  });
  it('is sent once, however often it is pressed; its box is still and the button keeps the focus', async () => {
    let done;
    const onAddNote = vi.fn(() => new Promise((resolve) => { done = resolve; }));
    start(onAddNote);
    write('Wait a week.');
    const button = host.querySelector('button[type=submit]');
    act(() => button.focus());
    await submit();
    await submit();
    expect(onAddNote).toHaveBeenCalledTimes(1);
    expect([button.textContent, button.disabled, document.activeElement === button, host.querySelector('textarea').readOnly]).toEqual(['Adding it', false, true, true]);
    await act(async () => done('mine'));
    expect(one('own')).toBeNull();
  });
  it('gone under a press as the answer comes, it does not hand the next press to what was under it', async () => {
    let done;
    start(() => new Promise((resolve) => { done = resolve; }));
    write('Wait a week.');
    await submit();
    // A browser sends no click for a press whose button is gone.
    lay(one('own'), 3000);
    await act(async () => done('climb'));
    expect(one('own')).toBeNull();
    press(one('open'), { soon: 250 });
    expect(one('page')).toBeNull();
    press(one('open'));
    expect(one('page')).not.toBeNull();
  });
  it('closed while it is being saved, it is saved all the same, and nobody is moved when the answer comes', async () => {
    let done;
    const onAddNote = vi.fn(() => new Promise((resolve) => { done = resolve; }));
    start(onAddNote);
    write('Wait a week.');
    await submit();
    press(close());
    press(shelf('company'));
    await act(async () => done('climb'));
    expect([one('own'), card(), one('add').textContent]).toEqual([null, 'phone', 'Note']);
    press(shelf('plays'));
    expect(card()).toBe('sold');
    press(one('add'));
    expect(host.querySelector('textarea').value).toBe('');
  });
  it('a save that fails after its form was closed says so on the button, and the words are behind it', async () => {
    let fail;
    const onAddNote = vi.fn(() => new Promise((_, reject) => { fail = reject; }));
    start(onAddNote);
    write('Wait a week.');
    await submit();
    key('Escape');
    // Opened again on the way, it is the same note, and it is still being saved.
    press(one('add'));
    expect([host.querySelector('textarea').value, host.querySelector('textarea').readOnly]).toEqual(['Wait a week.', true]);
    key('Escape');
    expect(text('unsaved')).toBe('');
    await act(async () => fail(new Error('offline')));
    expect([one('own'), one('add').textContent, one('add').getAttribute('aria-label')]).toEqual([null, 'Not saved', 'Your own note was not saved. Open it again']);
    // A reader hears it too; while the form is open, that says it.
    expect([one('unsaved').getAttribute('aria-live'), text('unsaved')]).toEqual(['polite', 'Your own note was not saved. Open it again']);
    press(one('add'));
    expect([host.querySelector('textarea').value, one('own').textContent.includes('It was not saved.'), text('unsaved')]).toEqual(['Wait a week.', true, '']);
    onAddNote.mockResolvedValueOnce('mine');
    await submit();
    expect([one('own'), one('add').textContent]).toEqual([null, 'Note']);
  });
  it('words that could not be saved can be given up: an empty box has nothing to say about them', async () => {
    start(vi.fn().mockRejectedValueOnce(new Error('offline')));
    write('Wait a week.');
    await submit();
    write('Wait two weeks.');
    expect(one('add').textContent).toBe('Not saved');
    write('');
    expect([one('add').textContent, one('own').textContent.includes('It was not saved.')]).toEqual(['Note', false]);
  });
  it('words that were not sent are there when it opens again, with the cursor behind them', () => {
    start(vi.fn());
    write('I buy it when');
    press(one('beside'));
    press(one('add'));
    const box = host.querySelector('textarea');
    expect([box.value, document.activeElement === box, box.selectionStart]).toEqual(['I buy it when', true, 13]);
    expect(host.querySelector(`label[for="${box.id}"]`).textContent).toBe('What did you learn about Apple?');
  });
  it('closes without saving, on its button, beside it and on Escape', () => {
    const onAddNote = vi.fn();
    start(onAddNote);
    press(close());
    expect([one('own'), document.activeElement]).toEqual([null, one('add')]);
    press(one('add'));
    expect(one('beside').getAttribute('aria-label')).toBe('Close');
    press(one('beside'));
    expect(one('own')).toBeNull();
    press(one('add'));
    key('Escape');
    expect(one('own')).toBeNull();
    expect(onAddNote).not.toHaveBeenCalled();
  });
  it('is not offered where it cannot be kept, or in an empty notebook', () => {
    show();
    expect(one('add')).toBeNull();
    show({ notebook: FIRST_LOOK, onAddNote: vi.fn() });
    expect(one('add')).toBeNull();
  });
});

describe('the first look', () => {
  it('asks what the player can find out, and opens what finds it', () => {
    const [onChart, onDig] = [vi.fn(), vi.fn()];
    show({ notebook: FIRST_LOOK, onChart, onDig });
    expect([text('line'), text('key'), pinned(), one('fill')]).toEqual(['Your first look, Mar 20', 'Its price before your first look. No notes yet.', [], null]);
    expect(one('year').textContent).toContain('Your first look');
    expect(card()).toBe('ask');
    expect(one('unknown').textContent).toContain('How does Apple behave?');
    press(one('act'));
    expect(onChart).toHaveBeenCalledTimes(1);
    const was = one('unknown');
    press(shelf('company'));
    // Another question comes in as a note does, and is not the last one with other words.
    expect(one('unknown') === was).toBe(false);
    press(one('act'));
    expect(onDig).toHaveBeenCalledTimes(1);
    press(shelf('plays'));
    expect(one('act')).toBeNull();
  });
  it('has no button for what this page cannot open', () => {
    show({ notebook: FIRST_LOOK });
    expect([one('unknown') !== null, one('act')]).toEqual([true, null]);
  });
  it('the first note takes the card, marked new', () => {
    show({ notebook: FIRST_LOOK });
    show({ notebook: { ...FIRST_LOOK, notes: [FIRST_NOTES.average] } });
    expect([card(), text('chip'), text('line'), pinned()]).toEqual(['average', 'New', '1 note, found today', ['average']]);
  });
  it('another stock’s notebook starts from its own beginning', () => {
    show();
    press(shelf('plays'));
    press(one('open'));
    show({ notebook: { ...FIRST_LOOK, symbol: 'MSFT', name: 'Microsoft' } });
    expect([one('page'), card(), shelf('habits').getAttribute('aria-selected')]).toEqual([null, 'ask', 'true']);
  });
  it('a shelf with nothing on it and nothing to ask says so', () => {
    show({ notebook: { ...APPLE, notes: [APPLE.notes[0]], unknown: null } });
    press(shelf('plays'));
    expect(one('card').textContent).toBe('Nothing here yet.');
    expect(step(1)).toBeNull();
  });
});

describe('words longer than the sample’s', () => {
  // What a record says can be 200 letters.
  const LONG = 'The company said that orders for its largest machines rose for the second quarter in a row, and that its dealers had sold what they had left from last year. It expects to build more of them this year.';
  const looks = (el) => [el.style.fontSize, el.style.webkitLineClamp ?? el.style.WebkitLineClamp].filter(Boolean);
  /** The parts that measure themselves get this height; jsdom gives them none. */
  const inside = (h) => { for (const [side, px] of [['clientWidth', 300], ['clientHeight', h]]) Object.defineProperty(Element.prototype, side, { configurable: true, get: () => px }); };
  const only = (over) => ({ ...APPLE, notes: [{ ...APPLE.notes[0], proof: null, more: [], earlier: [], ...over }], unknown: null });
  const asking = (question, act = null) => ({ ...APPLE, notes: [], unknown: { company: { question, how: 'Your plan asks this.', act }, habits: null, plays: null } });

  it('a note told in words alone: a long one is set smaller, and each has the lines its card holds', () => {
    show({ notebook: only({ line: LONG }) });
    expect(looks(one('says'))).toEqual(['17.5px', '7']);
    show({ notebook: only({ line: 'It pays a dividend.' }) });
    expect(looks(one('says'))).toEqual(['21px', '6']);
    act(() => root.render(null));
    inside(100);
    show({ notebook: only({ line: LONG }) });
    expect(looks(one('says'))).toEqual(['17.5px', '4']);
  });
  it('an open question: a long one is set smaller and has the figure’s room, and the figure is there only where it fits', () => {
    const figure = () => one('unknown').querySelector('[data-notebook-figure]') !== null;
    const at = (h, notebook) => { act(() => root.render(null)); inside(h); show({ notebook, onDig: () => {} }); return [figure(), ...looks(one('asks'))]; };
    expect([at(260, asking('How does it behave?')), at(260, asking('How does it behave?', 'dig'))]).toEqual([[true, '19px'], [true, '19px']]);
    expect([at(200, asking('How does it behave?')), at(200, asking('How does it behave?', 'dig'))]).toEqual([[true, '19px'], [false, '19px']]);
    expect([at(260, asking(LONG)), at(260, asking(LONG, 'dig')), at(180, asking(LONG))]).toEqual([[false, '16px', '8'], [false, '16px', '5'], [false, '16px', '4']]);
  });
});

describe('the line under the picture', () => {
  it('says what the thick line is where there is one and no note yet, and nothing of one that the prices do not reach back to', () => {
    show({ notebook: { ...APPLE, notes: [] } });
    expect(text('key')).toBe('The thick line is when we owned it. No notes yet.');
    const n = APPLE.prices.dates.indexOf('2026-04-29');
    show({ notebook: { ...APPLE, plans: [APPLE.plans[0]], prices: { dates: APPLE.prices.dates.slice(n), closes: APPLE.prices.closes.slice(n) } } });
    expect(text('key')).toBe('Each pin is a note, on the day it was found.');
    // Nor of one that was over before the part of them it shows.
    show({ notebook: { ...APPLE, plans: [{ ...APPLE.plans[0], from: '2025-12-01', to: '2025-12-19' }] } });
    expect(text('key')).toBe('Each pin is a note, on the day it was found.');
  });
});

describe('the desktop: two pages', () => {
  it('has every note as a row, and the chosen one open beside them', () => {
    room = [900, 700];
    show({ onTake: vi.fn() });
    expect(one('[data-notebook]').dataset.notebook).toBe('spread');
    expect([one('card'), one('open'), all('rows').length]).toEqual([null, null, 1]);
    expect(all('row').map((row) => row.textContent)).toEqual(['It held its 200-day average7 of 11', 'It fell the day after its reports6 of 8', 'It no longer moves with MicrosoftStopped', 'What does it do after your Trend Follower’s pattern?']);
    expect(one('note').dataset.notebookNote).toBe('average');
    press(all('row')[1]);
    expect([one('note').dataset.notebookNote, all('row')[1].getAttribute('aria-pressed')]).toEqual(['reports', 'true']);
    press(pin('climb'));
    expect([one('note').dataset.notebookNote, one('rows').dataset.notebookRows]).toEqual(['climb', 'plays']);
  });
  it('a page starts at its top for each note, and a list of rows for each shelf', () => {
    room = [900, 700];
    show();
    const [page, rows] = [one('right'), one('rows')];
    press(all('row')[1]);
    expect([one('right') === page, one('rows') === rows]).toEqual([false, true]);
    press(shelf('plays'));
    expect(one('rows') === rows).toBe(false);
    // The same note, in a notebook that changed, is where it was read.
    const same = one('right');
    show({ notebook: { ...APPLE, notes: APPLE.notes.slice(1) } });
    expect(one('right') === same).toBe(true);
  });
  it('a press on the page that is being read stops the year on it, and no verdict is asked for while it goes on', () => {
    room = [900, 700];
    const [clock, onTake] = [clockOf(), vi.fn()];
    show({ reducedMotion: false, clock, onTake });
    expect(all('take')).toHaveLength(2);
    press(one('fill'));
    clock.until(() => one('note').dataset.notebookNote === 'reports');
    expect(all('take')).toHaveLength(0);
    press(one('[data-notebook-part-tab="story"]'));
    expect([clock.asked, one('fill').textContent, one('note').dataset.notebookNote, one('note').querySelector('[aria-selected=true]').textContent, all('take').length]).toEqual([false, 'Watch it fill', 'reports', 'Its story', 2]);
    // The verdict has just come: the second tap of a double one is not for it.
    press(all('take')[0], { soon: true });
    expect(onTake).not.toHaveBeenCalled();
    press(all('take')[0]);
    expect(onTake).toHaveBeenCalledWith('reports', 'trust');
    // Played again, the year comes to that note as to any other one: at its first part.
    press(one('fill'));
    clock.until(() => one('note').dataset.notebookNote === 'reports');
    expect(one('note').querySelector('[aria-selected=true]').dataset.notebookPartTab).toBe('proof');
    // While nothing is played each press on that page counts, however soon it comes.
    press(one('fill'));
    press(one('[data-notebook-part-tab="story"]'));
    press(one('[data-notebook-part-tab="proof"]'), { soon: true });
    expect(one('note').querySelector('[aria-selected=true]').dataset.notebookPartTab).toBe('proof');
  });
  it('a key on that page stops the year on it as well', () => {
    room = [900, 700];
    const clock = clockOf();
    show({ reducedMotion: false, clock });
    press(one('fill'));
    clock.until(() => one('note').dataset.notebookNote === 'reports');
    const tab = one('note').querySelector('[aria-selected=true]');
    act(() => tab.focus());
    key('ArrowRight', tab);
    const on = one('note').querySelector('[aria-selected=true]');
    expect([clock.asked, one('note').dataset.notebookNote, on.textContent, document.activeElement]).toEqual([false, 'reports', 'A month later', on]);
    // The press that Enter makes of itself, right behind the key, is not the second one of a double tap.
    press(one('fill'));
    clock.until(() => one('note').dataset.notebookNote === 'reports');
    const story = one('[data-notebook-part-tab="story"]');
    key('Enter', story);
    press(story, { soon: true });
    expect([clock.asked, story.getAttribute('aria-selected')]).toEqual([false, 'true']);
  });
  it('the year takes a note from nobody who has gone to its page: it ends there, and does not go on to the next one', () => {
    room = [900, 700];
    const clock = clockOf();
    show({ reducedMotion: false, clock });
    press(one('fill'));
    clock.frame();
    const tab = one('[data-notebook-part-tab="proof"]');
    act(() => tab.focus());
    clock.toEnd();
    expect([one('note').dataset.notebookNote, document.activeElement, one('fill').textContent, pinned().length]).toEqual(['average', tab, 'Watch it fill', 10]);
    // To another day of the same note it does go on.
    act(() => tab.blur());
    press(one('fill'));
    clock.until(() => one('note').dataset.notebookNote === 'microsoft');
    act(() => one('[data-notebook-part-tab="proof"]').focus());
    clock.until(() => text('chip') === 'Stopped');
    expect(clock.asked).toBe(true);
    clock.toEnd();
    expect([one('note').dataset.notebookNote, document.activeElement]).toEqual(['microsoft', one('[data-notebook-part-tab="proof"]')]);
  });
  it('a press is taken or held as a whole: the year may end while it is down, and the second one does nothing', () => {
    room = [900, 700];
    const onTake = vi.fn();
    for (const [at, held, finger] of [['story', 90, false], ['proof', 450, false], ['story', 120, true], ['proof', 450, true]]) {
      const clock = clockOf();
      act(() => root.render(null));
      show({ reducedMotion: false, clock, onTake });
      press(one('fill'));
      clock.frame();
      const tab = one(`[data-notebook-part-tab="${at}"]`);
      lay(tab, 1000, finger);
      // The next note is due while it is down: a mouse has brought the focus there, which ends the year, and so does a notebook that is another one.
      if (finger) show({ notebook: { ...APPLE }, reducedMotion: false, clock, onTake });
      else { act(() => tab.focus()); clock.toEnd(); }
      expect([one('fill').textContent, one('note').dataset.notebookNote]).toEqual(['Watch it fill', 'average']);
      lift(tab, held, finger);
      expect(tab.getAttribute('aria-selected'), `${at} ${held} ${finger}`).toBe('true');
      // "I doubt it" has come as the year ended. The rest goes on from the end of that press, however long it was down.
      const [doubt] = all('take');
      lay(doubt, 90, finger);
      lift(doubt, 330, finger);
      expect(onTake).not.toHaveBeenCalled();
      lay(doubt, 200, finger);
      lift(doubt, 90, finger);
      expect(onTake).toHaveBeenCalledTimes(1);
      onTake.mockClear();
    }
  });
  it('whoever presses right behind the end of the year meant to stop it: for a moment no other one begins', () => {
    for (const [size, reads] of [[null, false], [[900, 700], false], [[900, 700], true]]) {
      room = size;
      const clock = clockOf();
      act(() => root.render(null));
      show({ reducedMotion: false, clock });
      press(one('fill'));
      clock.frame();
      // It also ends by itself where somebody is on the page beside it.
      if (reads) act(() => one('[data-notebook-part-tab="story"]').focus());
      while (clock.asked) clock.frame();
      for (const after of [60, 300]) {
        clock.wait(after);
        press(one('fill'));
        expect([clock.asked, one('fill').textContent], `${size} ${reads}, ${after} on`).toEqual([false, 'Watch it fill']);
      }
      clock.wait(40);
      press(one('fill'));
      expect([clock.asked, one('fill').textContent]).toEqual([true, 'Stop']);
      // One that was stopped begins again at once.
      press(one('fill'));
      press(one('fill'));
      expect(clock.asked).toBe(true);
    }
  });
  it('the second tap of a double one is not for the row that has come to stand there as the year stopped', () => {
    for (const size of [[1240, 700], [900, 700]]) for (const reducedMotion of [false, true]) {
      room = size;
      const clock = clockOf();
      act(() => root.render(null));
      show({ reducedMotion, clock });
      press(one('fill'));
      while (one('note').dataset.notebookNote !== 'microsoft') { if (reducedMotion) press(one('fill')); else clock.frame(); }
      const rows = () => [...one('[data-notebook-rows="habits"]').querySelectorAll('button')];
      expect(rows().map((row) => row.dataset.notebookRow)).toEqual(['average', 'microsoft']);
      press(rows()[1]);
      // Of today's notes another one stands there.
      expect([one('fill').textContent, rows()[1].dataset.notebookRow]).toEqual(['Watch it fill', 'reports']);
      press(rows()[1], { soon: true });
      expect(one('note').dataset.notebookNote, `${size}`).toBe('microsoft');
      press(rows()[1]);
      expect(one('note').dataset.notebookNote).toBe('reports');
    }
  });
  it('a plan that ended today has its result today, and not on the last day that has a price', () => {
    room = [900, 700];
    const plans = [{ id: 'last', from: '2026-12-15', to: '2026-12-31', entry: 332.67, exit: 350, movePct: 5.2 }];
    const notes = ['2026-12-01', '2026-12-30'].map((day, i) => ({ ...APPLE.notes.find((note) => note.id === 'chips'), id: `n${i}`, day }));
    show({ notebook: { ...APPLE, today: '2026-12-31', plans, notes } });
    const came = () => one('[data-notebook-came="last"]');
    expect([came().textContent, came().getAttribute('role'), came().getAttribute('aria-label')]).toEqual(['+5.2%', 'img', 'Our plan of Dec 15: +5.2%']);
    press(one('fill'));
    press(one('fill'));
    expect([text('key'), came()]).toEqual(['Dec 30', null]);
    press(one('fill'));
    expect(came()).not.toBeNull();
    // One of another year has its year.
    show({ notebook: { ...APPLE, since: '2025-12-01', plans: [{ id: 'last', from: '2025-12-01', to: '2026-03-02', entry: 283.1, exit: 294.42, movePct: 4 }] } });
    expect(came().getAttribute('aria-label')).toBe('Our plan of Dec 1, 2025: +4.0%');
  });
  it('as long as we own it the dot of the day has the color of the thick line, which is no longer than that dot at first', () => {
    const dot = () => [...one('year').querySelectorAll('span')].find((el) => el.style.boxShadow.includes('12px')).style.background;
    const plans = [{ ...APPLE.plans[0], from: FIRST_LOOK.today, to: null, exit: null, movePct: null }];
    show({ notebook: { ...FIRST_LOOK, plans } });
    expect([text('key'), dot()]).toEqual(['The thick line is when we owned it. No notes yet.', NB.violet]);
    // Also on the day it ended, when that is the day it began: the line is no longer than the dot then.
    show({ notebook: { ...FIRST_LOOK, plans: [{ ...plans[0], to: FIRST_LOOK.today, exit: 248, movePct: 0.4 }] } });
    expect([text('key'), dot()]).toEqual(['The thick line is when we owned it. No notes yet.', NB.violet]);
    show({ notebook: FIRST_LOOK });
    expect(dot()).toBe(NB.ink);
    // In the year as it was: we were in from March 23 to April 28, and again on July 27.
    show();
    expect(dot()).toBe(NB.ink);
    for (const [day, ink] of [['Mar 20', NB.ink], ['Mar 23', NB.violet], ['Apr 8', NB.violet], ['May 13', NB.ink], ['May 28', NB.ink], ['Jun 10', NB.ink], ['Jun 10', NB.ink], ['Jul 27', NB.violet], ['Aug 5', NB.ink]]) {
      press(one('fill'));
      expect([text('key'), dot()]).toEqual([day, ink]);
    }
  });
  it('a plan that began today is in the picture today, and not on the last day that has a price', () => {
    const plans = [{ id: 'new', from: '2026-12-31', to: null, entry: 341, exit: null, movePct: null }];
    const notes = ['2026-12-01', '2026-12-30', '2026-12-31'].map((day, i) => ({ ...APPLE.notes.find((note) => note.id === 'chips'), id: `n${i}`, day }));
    show({ notebook: { ...APPLE, today: '2026-12-31', plans, notes } });
    const owned = () => one('year').querySelector('path[stroke-width="4"]') !== null;
    expect(owned()).toBe(true);
    press(one('fill'));
    press(one('fill'));
    expect([text('key'), owned()]).toEqual(['Dec 30', false]);
    press(one('fill'));
    expect([text('key'), owned()]).toEqual(['Dec 31', true]);
  });
  it('words that lose their picture on an earlier day are drawn without a word from React', () => {
    room = [900, 700];
    const average = { ...APPLE.notes.find((note) => note.id === 'average'), proof: null, more: null, earlier: null };
    show({ notebook: { ...APPLE, notes: [average, APPLE.notes.find((note) => note.id === 'chips')] } });
    press(one('fill'));
    expect(one('note').textContent).toContain('The 200-day average is the average price');
  });
  it('a plan’s result stands in the picture from the day it ended', () => {
    room = [900, 700];
    const clock = clockOf();
    show({ reducedMotion: false, clock });
    expect(one('year').textContent).toContain('+7.6%');
    press(one('fill'));
    clock.frame();
    const on = (id) => () => one('note').dataset.notebookNote === id;
    clock.until(on('microsoft'));
    expect(one('year').textContent).not.toContain('%');
    clock.until(on('sold'));
    expect(one('year').textContent).toContain('+7.6%');
    expect(one('year').textContent).not.toContain('−7.8%');
  });
  it('a result has the color of its sign, beside its plan and at the end of its row; a habit that stopped has its own', () => {
    room = [1240, 700];
    show();
    const ink = (el) => el.getAttribute('style').match(/(?:^|[; ])color: ([^;]+)/)[1];
    const beside = (says) => ink([...one('year').querySelectorAll('span')].find((el) => el.textContent === says));
    const ends = (id) => ink(one(`[data-notebook-row="${id}"]`).lastChild);
    expect([beside('+7.6%'), beside('−7.8%')]).toEqual([NB.up, NB.downWords]);
    expect(['sold', 'climb', 'microsoft', 'average', 'phone'].map(ends)).toEqual([NB.up, NB.downWords, NB.stopped, NB.gold, NB.teal]);
  });
  it('with more room its three shelves stand side by side', () => {
    room = [1240, 640];
    const onDig = vi.fn();
    show({ onDig });
    expect(all('rows').map((rows) => rows.dataset.notebookRows)).toEqual(['company', 'habits', 'plays']);
    expect(all('row')).toHaveLength(13);
    expect(host.textContent).toContain('Trend Follower');
    press(one('[data-notebook-rows="company"] [data-notebook-row="ask"]'));
    expect(one('note')).toBeNull();
    expect(one('unknown').textContent).toContain('How much of it rides on China?');
    press(one('act'));
    expect(onDig).toHaveBeenCalledTimes(1);
    // The chosen row is lit on its own shelf alone.
    expect(all('row').filter((row) => row.getAttribute('aria-pressed') === 'true')).toHaveLength(1);
  });
  it('a note opened on the phone is the right page when the room gets wider, and the notebook is awake', () => {
    const { watching, resize } = roomOf();
    show();
    press(pin('sold'));
    press(one('open'));
    expect(one('page')).not.toBeNull();
    resize(900, 700);
    expect([one('page'), one('note').dataset.notebookNote, host.querySelector('[inert]')]).toEqual([null, 'sold', null]);
    // The focus was in the page that is gone: it goes to the one where its note is now.
    expect(document.activeElement).toBe(one('right'));
    resize(390, 700);
    expect(one('page')).not.toBeNull();
    // Another note chosen on the wide form: it does not lie open when the room is narrow again.
    resize(900, 700);
    press(pin('held'));
    resize(390, 700);
    expect([one('page'), card()]).toEqual([null, 'held']);
    act(() => root.render(null));
    expect(watching.size).toBe(0);
  });
  it('and it does not open again under a form or a year that was begun on the wide one', () => {
    const { resize } = roomOf();
    const onAddNote = vi.fn();
    for (const [begins, there] of [[() => press(one('add')), 'own'], [() => press(one('fill')), 'fill']]) {
      act(() => root.render(null));
      resize(390, 700);
      show({ onAddNote });
      press(one('open'));
      resize(900, 700);
      begins();
      resize(390, 700);
      expect([one('page'), one(there) !== null], there).toEqual([null, true]);
    }
  });
});

describe('without a browser', () => {
  it('draws itself whole, as the app’s own tests draw a page', () => {
    const page = renderToStaticMarkup(<NotebookView notebook={APPLE} />);
    expect(page).toContain('Your Apple notebook');
    expect(page).toContain('It held its 200-day average 7 of the 11 times it came back.');
    // Nothing in it waits for a motion that never comes.
    expect(page).not.toMatch(/[^-]opacity:0[;"]/);
  });
});

describe('who wrote it', () => {
  it('wears the app’s own figures where they are handed in, and marks of its own without them', () => {
    show({ figures: { archetype: (size) => <i data-given={size} /> } });
    expect(one('figure').querySelector('[data-given]').dataset.given).toBe('34');
    press(shelf('company'));
    expect(one('figure').tagName.toLowerCase()).toBe('svg');
    press(shelf('plays'));
    expect([one('figure').dataset.notebookFigure, one('figure').querySelectorAll('path').length]).toEqual(['filmRoom', 1]);
    press(pin('own'));
    expect([one('figure').dataset.notebookFigure, one('figure').textContent]).toEqual(['player', 'You']);
  });
});

describe('the moment of rest', () => {
  it('holds every press that begins in it, as a whole, and no other one: 400 rows of presses', () => {
    let hook;
    const heard = [];
    const Box = () => {
      hook = useSettle();
      return <div onPointerDownCapture={hook.still} onMouseDownCapture={hook.still} onClickCapture={hook.still}><button type="button" onMouseDown={() => heard.push('down')} onClick={() => heard.push('click')} /></div>;
    };
    act(() => root.render(<Box />));
    const button = host.querySelector('button');
    let seed = 7;
    const any = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
    const wrong = [];
    let gone = false;                      // the last one was let go elsewhere
    for (let row = 0; row < 400; row += 1) {
      const ends = [];                     // of the presses at which, or under which, something came or went
      time += 5000;
      for (let n = 0; n < 6; n += 1) {
        // A screen reader may send a press of a mouse that has no pointer.
        const [by, gap, long, away, turns] = [['mouse', 'finger', 'key', 'reader'][Math.floor(any() * (gone ? 3 : 4))], 20 + Math.floor(any() * 500), 20 + Math.floor(any() * 480), any() < 0.15, any() < 0.5];
        gone = false;
        const begins = time + gap;
        const held = ends.some((end) => begins - end < 400);
        heard.length = 0;
        if (by === 'key') press(button, { soon: gap });
        else if (by === 'reader') { mouse('mousedown', button, gap); mouse('click', button, 0); }
        else {
          lay(button, gap, by === 'finger');
          const under = turns && !held && any() < 0.5;
          if (under) hook.settle();
          // One that is let go elsewhere is not heard again: the rest counts from its start.
          if (away) { if (under) ends.push(time); time += long; gone = true; continue; }
          lift(button, long, by === 'finger');
        }
        const all = by === 'key' ? 'click' : 'down click';
        if (heard.join(' ') !== (held ? '' : all)) wrong.push([row, n, by, held, heard.join(' ')]);
        if (turns && !held) { hook.settle(); ends.push(time); }
      }
    }
    expect(wrong).toEqual([]);
  });
});
