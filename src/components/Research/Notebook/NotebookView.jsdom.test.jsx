// @vitest-environment jsdom
// src/components/Research/Notebook/NotebookView.jsdom.test.jsx
//
// The notebook as a player uses it: its shelves, its pins, an opened note, the year played again, a note of their own, and both of its forms.
// jsdom lays nothing out, so a room has the size these tests give it; where things stand in it is notebookGeometry.test.js's.

import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import NotebookView from './NotebookView.jsx';
import { APPLE, FIRST_LOOK, FIRST_NOTES } from './__fixtures__/appleNotebook.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let host;
let root;
let room;
let warned;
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
  expect(said).toEqual([]);
});

/** A clock the test steps itself. */
function clockOf() {
  let waiting = null;
  let now = 0;
  return {
    next: (run) => { waiting = run; return 1; },
    cancel: () => { waiting = null; },
    get asked() { return waiting !== null; },
    /** One frame, `ms` after the last one. */
    frame(ms = 50) { const run = waiting; waiting = null; now += ms; act(() => run(now)); },
    /** Frames until `done` says so, or until nothing asks for one any more. */
    until(done) { while (waiting && !done()) this.frame(); },
  };
}

const show = (props = {}) => act(() => root.render(<NotebookView notebook={APPLE} reducedMotion {...props} />));
const asked = (mark) => (mark.includes('[') ? mark : `[data-notebook-${mark}]`);
const one = (mark) => host.querySelector(asked(mark));
const all = (mark) => [...host.querySelectorAll(asked(mark))];
const text = (mark) => one(mark)?.textContent.replace(/\u00a0/g, ' ') ?? null;
const press = (el, at = {}) => act(() => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...at })); });
const key = (name, el = document.activeElement) => act(() => { el.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true })); });
const pin = (id) => one(`[data-notebook-pin="${id}"]`);
const shelf = (id) => one(`button[data-notebook-shelf="${id}"]`);
const step = (by) => one(`[data-notebook-step="${by}"]`);
const pinned = () => all('pin').map((el) => el.dataset.notebookPin);
const card = () => one('card').dataset.notebookCard;
const write = (words) => act(() => {
  const box = host.querySelector('textarea');
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(box, words);
  box.dispatchEvent(new Event('input', { bubbles: true }));
});
const submit = async () => { await act(async () => { host.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); }); };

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
  it('a swipe goes on to the next one; a drag down, a short one and a mouse do not', () => {
    show();
    const drag = (dx, dy, pointerType = 'touch') => [['pointerdown', 200, 300], ['pointerup', 200 + dx, 300 + dy]].forEach(([name, x, y]) => {
      const event = new MouseEvent(name, { bubbles: true, clientX: x, clientY: y });
      Object.defineProperty(event, 'pointerType', { value: pointerType });
      act(() => { one('card').dispatchEvent(event); });
    });
    drag(-80, 10);
    expect(card()).toBe('reports');
    for (const none of [[-30, 0], [-60, 60], [-80, 0, 'mouse']]) drag(...none);
    expect(card()).toBe('reports');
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
    expect([card(), text('line'), text('key'), one('fill').textContent]).toEqual(['weekend', '11 notes by Jan 2', 'Jan 2', 'Next note']);
    expect(pinned()).toHaveLength(11);
  });
  it('without its prices the notes are still there, in words', () => {
    show({ notebook: { ...APPLE, prices: { dates: [], closes: [] } } });
    expect([one('year'), one('fill'), text('key'), card()]).toEqual([null, null, 'Its price is not in right now.', 'average']);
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
});

describe('a note, opened', () => {
  const open = (id) => { press(pin(id)); act(() => one('open').focus()); press(one('open')); };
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
  it('another picture of the same habit has its own line, and its parts are buttons', () => {
    show();
    open('reports');
    press(one('page').querySelector('[data-notebook-part-tab="moves"]'));
    expect(one('page').textContent).toContain('A month later it was higher 6 of the 8 times.');
    const parts = [...one('page').querySelectorAll('[data-notebook-part]')];
    expect(parts.map((part) => [part.tagName, part.getAttribute('aria-label')])[0]).toEqual(['BUTTON', 'Jan 30, 2025: +1.8%']);
    press(parts[1]);
    expect(one('page').querySelector('[data-notebook-foot]').textContent).toContain('−5.8%');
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
    expect(page.querySelector('[data-notebook-proof="plan"]').getAttribute('aria-label')).toBe('Mar 23: In $251.49; Apr 28: Out $270.71; Apr 30: Its report');
    expect(page.querySelectorAll('li')).toHaveLength(5);
  });
  it('two things on one day are two lines of its story', () => {
    const story = [{ day: '2026-05-28', text: 'Apple rose.' }, { day: '2026-05-28', text: 'The Film Room wrote this down.' }];
    show({ notebook: { ...APPLE, notes: APPLE.notes.map((note) => (note.id === 'sold' ? { ...note, story } : note)) } });
    open('sold');
    expect([...one('page').querySelectorAll('li')].map((line) => line.textContent)).toEqual(['May 28Apple rose.', 'May 28The Film Room wrote this down.']);
  });
  it('the parts of its sales have their names under them, or in a row where one is too long for that', () => {
    const parts = (name) => { const [phone] = APPLE.notes; show({ notebook: { ...APPLE, notes: [{ ...phone, proof: { ...phone.proof, parts: [{ name, pct: 53, own: true }, { name: 'The rest', pct: 47 }] } }] } }); return one('card').textContent; };
    expect(parts('iPhone')).toContain('$53$47iPhoneThe rest');
    expect(parts('Phones, tablets and watches')).toContain('$53$47Phones, tablets and watches $53The rest $47');
  });
  it('a number and the one before it are two bars, as long as they are large', () => {
    show();
    press(pin('sales'));
    expect([...one('card').querySelectorAll('[aria-hidden=true]')].map((bar) => bar.style.width).filter((wide) => wide.endsWith('%') && wide !== '100%').map(parseFloat)).toEqual([expect.closeTo(86.8, 1)]);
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
    clock.until(() => text('chip') === 'Stopped');
    expect([text('says'), text('key')]).toEqual(['It no longer moves with Microsoft.', 'May 13']);
    expect(pinned().sort()).toEqual(['average', 'microsoft', 'phone']);
    clock.until(() => false);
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
    expect([clock.asked, card(), text('key')]).toEqual([false, 'phone', 'Each pin is a note. Violet is when we were in.']);
    press(one('fill'));
    clock.frame();
    press(pin('average'));
    expect([clock.asked, card()]).toEqual([false, 'average']);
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
  it('a note that comes in while it plays ends it', () => {
    const clock = clockOf();
    show({ reducedMotion: false, clock });
    press(one('fill'));
    clock.frame();
    show({ reducedMotion: false, clock, notebook: { ...APPLE, notes: APPLE.notes.slice(1) } });
    expect([clock.asked, one('fill').textContent]).toEqual([false, 'Watch it fill']);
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
    expect(save.disabled).toBe(true);
    write('   ');
    expect(save.disabled).toBe(true);
    await submit();
    expect(onAddNote).not.toHaveBeenCalled();
    write(' Wait a week. ');
    await submit();
    expect(onAddNote).toHaveBeenCalledWith('Wait a week.');
    expect([one('own'), document.activeElement]).toEqual([null, one('add')]);
    show({ onAddNote, notebook: { ...APPLE, notes: [...APPLE.notes, mine] } });
    expect([card(), text('says'), text('place')]).toEqual(['mine', '“Wait a week.”', '5 of 5']);
    // Words alone have no picture beside them.
    expect(one('card').querySelector('[data-notebook-proof]')).toBeNull();
  });
  it('a save that fails keeps the words and says so, and the next try goes through', async () => {
    const onAddNote = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce('mine');
    start(onAddNote);
    write('Wait a week.');
    await submit();
    expect(one('own').textContent).toContain('It was not saved. Your words are still here. Try again.');
    expect(host.querySelector('textarea').value).toBe('Wait a week.');
    await submit();
    expect([onAddNote.mock.calls.length, one('own')]).toEqual([2, null]);
  });
  it('is sent once, however often it is pressed', async () => {
    let done;
    const onAddNote = vi.fn(() => new Promise((resolve) => { done = resolve; }));
    start(onAddNote);
    write('Wait a week.');
    await submit();
    await submit();
    expect(onAddNote).toHaveBeenCalledTimes(1);
    expect(host.querySelector('button[type=submit]').textContent).toBe('Adding it');
    await act(async () => done('mine'));
    expect(one('own')).toBeNull();
  });
  it('closes without saving, on its button, beside it and on Escape', () => {
    const onAddNote = vi.fn();
    start(onAddNote);
    press(host.querySelector('[aria-label="Close"]'));
    expect([one('own'), document.activeElement]).toEqual([null, one('add')]);
    press(one('add'));
    press(host.querySelector('[aria-label="Close without saving"]'));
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
    expect([text('line'), text('key'), pinned(), one('fill')]).toEqual(['Your first look, Mar 20', 'Apple before your first look. No notes yet.', [], null]);
    expect(one('year').textContent).toContain('Your first look');
    expect(card()).toBe('ask');
    expect(one('unknown').textContent).toContain('How does Apple behave?');
    press(one('act'));
    expect(onChart).toHaveBeenCalledTimes(1);
    press(shelf('company'));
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
    const watching = new Set();
    vi.stubGlobal('ResizeObserver', class { constructor(run) { this.run = run; } observe() { watching.add(this.run); } disconnect() { watching.delete(this.run); } });
    const resize = (...size) => { room = size; act(() => { for (const run of watching) run(); }); };
    show();
    press(pin('sold'));
    press(one('open'));
    expect(one('page')).not.toBeNull();
    resize(900, 700);
    expect([one('page'), one('note').dataset.notebookNote, host.querySelector('[inert]')]).toEqual([null, 'sold', null]);
    resize(390, 700);
    expect(one('page')).not.toBeNull();
    act(() => root.render(null));
    expect(watching.size).toBe(0);
    vi.unstubAllGlobals();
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
