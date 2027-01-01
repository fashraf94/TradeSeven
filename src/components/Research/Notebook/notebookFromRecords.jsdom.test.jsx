// @vitest-environment jsdom
// src/components/Research/Notebook/notebookFromRecords.jsdom.test.jsx
//
// The notebook that the reader makes of a player's own records (api/_utils/stockNotebook/reader.js), on the screens that show it: the two hold to the
// one contract at the top of notebookModel.js, and a plan that was followed never reads as one that was bought.

import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import NotebookView from './NotebookView.jsx';
import { APPLE } from './__fixtures__/appleNotebook.js';
import { chipOf, notebookOn, readable, rowEndOf } from './notebookModel.js';
import { deereRecords, endedByItsPrice } from '../../../../api/_utils/stockNotebook/__fixtures__/deereRecords.js';
import { notebookOf } from '../../../../api/_utils/stockNotebook/reader.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let records;
let DEERE;
let ENDED;
beforeAll(async () => { [records, ENDED] = [await deereRecords(), notebookOf(await endedByItsPrice())]; DEERE = notebookOf(records); });

let host;
let root;
let warned;
let time = 0;
beforeEach(() => { warned = vi.spyOn(console, 'error'); host = document.body.appendChild(document.createElement('div')); root = createRoot(host); });
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  const said = warned.mock.calls.map(([line]) => line);
  vi.restoreAllMocks();
  expect(said).toEqual([]);
});

const show = (notebook) => act(() => root.render(<NotebookView notebook={notebook} onTake={() => {}} />));
const one = (part) => host.querySelector(`[data-notebook-${part}]`);
const text = (part) => one(part)?.textContent.replace(/\u00a0/g, ' ');
/** A press, a second after the last one: two in a moment are a double tap, and the screens take it as one. */
const press = (el) => { const event = new MouseEvent('click', { bubbles: true }); Object.defineProperty(event, 'timeStamp', { value: time += 1000 }); act(() => { el.dispatchEvent(event); }); };
const shelf = (id) => press(host.querySelector(`button[data-notebook-shelf="${id}"]`));
const said = () => host.textContent.replace(/\s+/g, ' ');

describe('the notebook made of a player’s own records', () => {
  it('has every field its screens ask for, and nothing they have to leave out', () => {
    const fields = ['id', 'shelf', 'day', 'by', 'byName', 'source', 'planId', 'line', 'short', 'state', 'proof', 'tally', 'foot', 'how', 'more', 'story', 'earlier', 'take', 'isNew'].sort();
    for (const notebook of [DEERE, ENDED]) {
      expect(readable(notebook)).toEqual(notebook);
      expect(Object.keys(notebook).sort()).toEqual(Object.keys(APPLE).sort());
      for (const note of notebook.notes) expect(Object.keys(note).sort(), note.id).toEqual(fields);
    }
  });
  it('the company: a fact in words alone, then one with the words it rests on', () => {
    show(DEERE);
    expect([text('line'), text('key')]).toEqual(['4 notes and 2 plans since Dec 11, 2026', 'Pins are notes. The thick lines are your plans.']);
    expect([text('says'), text('foot'), one('chip'), one('proof')]).toEqual(['The company reported higher orders.', 'Source  news1.example.com, Dec 1, 2026', null, null]);
    expect(said()).toContain('Found in your research, Dec 11, 2026');
    press(one('step="1"'));
    expect([text('says'), text('foot')]).toEqual(['Deere said orders for large farm equipment rose again.', 'Source  Reuters, Dec 18, 2026']);
    expect(said()).toContain('“orders for large farm equipment rose again this quarter”');
    expect(one('card').querySelector('footer')).toBeNull();
    expect(said()).toContain('Found by a nightly check, Dec 18, 2026');
  });
  it('our plays: the plan that was stopped, then the one that runs, each around its own price', () => {
    show(DEERE);
    shelf('plays');
    expect([text('says'), text('chip'), text('foot')]).toEqual(['You stopped following it, down 0.4%. A month later it was 0.6% lower.', '−0.4%', 'The question  Will the new orders hold up?']);
    for (const words of ['Your first plan, Dec 11, 2026', 'Start $472.75', 'End $470.91', '$467.85 on Jan 25']) expect(said()).toContain(words);
    press(one('open'));
    expect([...one('story').querySelectorAll('li')].map((line) => line.textContent.replace(/\s+/g, ' ').trim())).toHaveLength(5);
    expect(said()).toContain('Your reason: The company reported higher orders.');
    press(one('back'));
    press(one('step="1"'));
    expect([text('says'), text('chip')]).toEqual(['You are following it. So far it is up 0.1%.', 'Following']);
    for (const words of ['Your second plan, Jan 20', 'Start $475.80']) expect(said()).toContain(words);
    expect(DEERE.notes.map((note) => rowEndOf(note, DEERE.plans)?.text)).toEqual(['', '−0.4%', '', 'Following']);
  });
  it('nothing on it says that a plan was bought, sold or owned; the sample’s plans, which were, still do', () => {
    for (const notebook of [DEERE, ENDED]) {
      show(notebook);
      shelf('plays');
      expect(said()).not.toMatch(/owned|\bIn \$|\bOut \$/);
    }
    expect(text('key')).toBe('Pins are notes. The thick line is your plan.');
    act(() => root.render(null));
    show(APPLE);
    shelf('plays');
    for (const words of ['The thick line is when we owned it.', 'In $251.49', 'Out $270.71']) expect(said()).toContain(words);
  });
  it('played again, no day knows what came after it', () => {
    const on = (day, notebook = DEERE) => { const then = notebookOn(notebook, day); const play = then.notes.find((note) => note.source === 'plan'); return [play.line, chipOf(play, then.plans)?.text, play.story.at(-1).day]; };
    expect(['2026-12-11', '2026-12-22', '2026-12-23', '2027-01-22', '2027-01-25'].map((day) => on(day))).toEqual([
      ['You are following it.', 'Following', '2026-12-11'],
      ['You are following it.', 'Following', '2026-12-19'],
      ['You stopped following it, down 0.4%.', '−0.4%', '2026-12-23'],
      ['You stopped following it, down 0.4%.', '−0.4%', '2026-12-23'],
      ['You stopped following it, down 0.4%. A month later it was 0.6% lower.', '−0.4%', '2027-01-25'],
    ]);
    expect([on('2026-12-11', ENDED)[0], on('2026-12-14', ENDED)[0]]).toEqual(['You are following it.', 'Your wrong-if ended the plan, up 0.6%.']);
    const last = notebookOn(DEERE, '2027-01-26').notes.at(-1);
    expect([last.line, last.state]).toEqual(['You are following it.', 'following']);
  });
  it('on a stock with no record yet, each shelf asks the first thing there is to find', () => {
    show(notebookOf({ ...records, plans: [], updates: [], events: [], acts: ['dig'] }));
    expect([text('line'), text('key')]).toEqual(['Your first look, Jan 27', 'Its price before your first look. No notes yet.']);
    expect(text('unknown')).toContain('What does Deere & Company sell, and who buys it?');
    shelf('plays');
    expect(text('unknown')).toContain('How do your plans on it turn out?');
  });
});
