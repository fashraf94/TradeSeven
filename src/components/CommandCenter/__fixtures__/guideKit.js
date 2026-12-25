// src/components/CommandCenter/__fixtures__/guideKit.js
//
// The onboarding guide — THE TESTS' OWN PARTS, over the Plans tab's kit (plansHubKit.jsx): the guide's marks in the page, a field typed into the
// way a keyboard does it, and the answers a new player's first plan goes through. Made-up answers only; nothing here reaches a network.

import { act } from 'react';
import { all, q, settle, textOf } from './plansHubKit';
import { PLANS_ANSWERS as A } from './plansFixtures';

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
export const line = () => textOf('[data-hub-guide-line]');
export const skip = () => all('[data-hub-guide-strip] button').find((b) => b.textContent === 'Skip the guide');
export const link = (words, root = document) => [...root.querySelectorAll('button')].find((b) => b.textContent === words) ?? null;
export const place = (code) => q(`[data-hub-guide-place="${code}"]`);

export const WORDS = 'Every new data center needs more power than a town';
export const FROM_X = { place: 'x', thought: WORDS };
const more = (view, over) => ({ ...view, ...over });
/** The run of the first plan, with the thought it started from: at work, and ended with three plans, one, or none. */
export const RUNNING = more(A.runThree[1], { run: { ...A.runThree[1].run, startedFrom: FROM_X } });
export const DONE_THREE = more(A.runDone, { run: { ...A.runDone.run, startedFrom: FROM_X, ending: 'all_finished' }, rows: A.runDone.rows.map((r) => ({ ...r, startedFrom: FROM_X, checkDay: 'Wed Dec 30' })) });
export const DONE_ONE = more(A.runOneFails, { run: { ...A.runOneFails.run, startedFrom: FROM_X, ending: 'some_finished' }, rows: A.runOneFails.rows.map((r) => ({ ...r, startedFrom: FROM_X, checkDay: 'Wed Dec 30' })) });
export const DONE_NONE = more(A.runNoneFound, { run: { ...A.runNoneFound.run, startedFrom: FROM_X, ending: 'no_company' } });
