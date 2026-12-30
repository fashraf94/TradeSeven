// src/components/CommandCenter/__fixtures__/guideKit.js
//
// The onboarding guide — THE TESTS' OWN PARTS, over the Plans tab's kit (plansHubKit.jsx): the guide's marks in the page, a field typed into the
// way a keyboard does it, and the answers a new player's first plan goes through. Made-up answers only; nothing here reaches a network.

import { act, createElement } from 'react';
import { buildBookView } from '../../../../api/_utils/practiceField/bookView.js';
import { sceneInput } from '../../../../api/_utils/practiceField/__testsupport__/bookViewScenes.js';
import { mount } from './hubTestKit';
import { all, good, q, settle, textOf } from './plansHubKit';
import { PLANS_ANSWERS as A, PLANS_PAGES as P, asOwner } from './plansFixtures';

/** The founder's own account: a book of ideas, so the tab beside today's four, and the server asks for no note. */
export const OWNER_BOOK = { book: JSON.parse(JSON.stringify(buildBookView(sceneInput('sample')))) };
export const ownersOf = ({ notice: _none, ...view }) => asOwner(view);
/** The app keeps the last book it read. After a row with one, a read that finds none forgets it, as in the hub's own tests; the test hands over the reader. */
export async function forgetBook(route, useBook) {
  if (!route.on.book) return;
  route.on.book = null;
  function Reads() { useBook({ enabled: true }); return null; }
  const reader = mount(createElement(Reads));
  await settle();
  reader.unmount();
}

/** Words into any field of the guide, the way React hears a keyboard. */
export async function typeIn(selector, words) {
  const field = q(selector);
  const proto = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  act(() => {
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(field, words);
    field.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await settle();
}

export const strip = () => q('[data-hub-guide-strip]')?.dataset.hubGuideStrip ?? null;
/** What the strip says. A line whose place is only kept says nothing. */
export const line = () => (q('[data-hub-guide-line-kept]') ? '' : textOf('[data-hub-guide-line]'));
export const skip = () => all('[data-hub-guide-strip] button').find((b) => b.textContent === 'Skip the guide');
export const link = (words, root = document) => [...root.querySelectorAll('button')].find((b) => b.textContent === words) ?? null;
export const place = (code) => q(`[data-hub-guide-place="${code}"]`);

export const WORDS = 'Every new data center needs more power than a town';
export const FROM_X = { place: 'x', thought: WORDS };
const more = (view, over) => ({ ...view, ...over });
/** The run of the first plan, with the thought it started from: at work, and ended with three plans, one, or none. */
export const RUNNING = more(A.runThree[1], { run: { ...A.runThree[1].run, startedFrom: FROM_X } });
export const DONE_THREE = more(A.runDone, { run: { ...A.runDone.run, startedFrom: FROM_X, ending: 'all_finished' }, rows: A.runDone.rows.map((r) => ({ ...r, startedFrom: FROM_X, checkDay: '2026-12-30' })) });
export const DONE_ONE = more(A.runOneFails, { run: { ...A.runOneFails.run, startedFrom: FROM_X, ending: 'some_finished' }, rows: A.runOneFails.rows.map((r) => ({ ...r, startedFrom: FROM_X, checkDay: '2026-12-30' })) });
export const DONE_NONE = more(A.runNoneFound, { run: { ...A.runNoneFound.run, startedFrom: FROM_X, ending: 'no_company' } });
/** And one that came to no plan and found companies all the same. */
export const DONE_FOUND = more(A.runFound, { run: { ...A.runFound.run, startedFrom: FROM_X } });

/** The board's first plan, and the board after its Follow: the plan followed is in the other half. */
export const FIRST = 'run-form-1';
export const afterFollow = (view, id = FIRST, checkDay = '2026-12-30') => ({
  ...view,
  rows: view.rows.map((r) => (r.sessionId === id ? { ...r, kind: 'followed', planId: id, rev: 1, checkDay, isNew: false, health: { state: 'not_checked', words: 'Not checked yet' } } : r)),
  counts: { ...view.counts, toChoose: view.counts.toChoose - 1, following: 1 },
});
/** The server's answer to a Follow, with the day of the first check (null: it has passed). */
export const planOf = (id, date = '2026-12-30') => good({ plan: { ...P.followed.plan, planId: id, nextCheck: { ...P.followed.plan.nextCheck, date }, research: { ...P.followed.plan.research, fields: { ...P.followed.plan.research.fields, nextCheck: { ...P.followed.plan.research.fields.nextCheck, date } } } } });
