// @vitest-environment jsdom
//
// src/hooks/useHubPlans.named.jsdom.test.jsx
//
// The Plans tab's box, filled by a tap on a company the last run found (the build page of 29 Dec 2026, section 3, point 4: "It starts nothing and
// costs nothing. The player presses the box's own button"). The service is the one stand-in: every request it would make is counted.
// Every other rule of the box's words and of a start is in useHubPlans.jsdom.test.jsx.

import React, { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';

const r = vi.hoisted(() => ({ asked: [], view: null, start: null }));
vi.mock('../services/authIdentity', () => ({ useAuthIdentity: () => IDENTITY }));
vi.mock('../services/directionPlansService', async (importOriginal) => {
  const real = await importOriginal();
  const counted = Object.fromEntries(Object.keys(real).filter((name) => /^(accept|start|advance|read|follow|stop)/.test(name)).map((name) => [name, async (args) => { r.asked.push([name, args]); return { ok: false, network: true }; }]));
  return {
    ...real, ...counted,
    readDirectionPlans: async () => { r.asked.push(['readDirectionPlans']); return { ok: true, view: r.view }; },
    startPlansRun: async (args) => { r.asked.push(['startPlansRun', args]); return r.start; },
  };
});
vi.mock('../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => { throw new Error('no request here'); } }));

import useHubPlans, { SAME_TAP_MS, forgetHubPlansForTests } from './useHubPlans';
import { plansViewOf } from '../services/directionPlansService';
import { PLANS_ANSWERS } from '../components/CommandCenter/__fixtures__/plansFixtures';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const IDENTITY = { resolved: true, uid: 'uid-A', authEpoch: 1 };

let plans;
let root;
/** What the browser's own clock says, in milliseconds since the page was opened: it has just been opened. */
let clock;
function Probe() { plans = useHubPlans({ noBook: null }); return null; }
const settle = () => act(async () => { for (let i = 0; i < 12; i += 1) await Promise.resolve(); });
const fill = (text) => act(() => { plans.fill(text); });
/** Press the box's own button, and say whether the hook took it for a start. */
const press = async (p) => { let taken; await act(async () => { taken = await plans.start(p); }); await settle(); return taken; };
const starts = () => r.asked.filter(([name]) => name === 'startPlansRun').map(([, args]) => args);

beforeEach(async () => {
  forgetHubPlansForTests();
  clock = 20;
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
  Object.assign(r, { asked: [], view: plansViewOf(PLANS_ANSWERS.runFound), start: { ok: false, network: true } });
  root = createRoot(document.createElement('div'));
  act(() => { root.render(<Probe />); });
  await settle();
  expect(plans.read.view.run.named).toHaveLength(3);
  r.asked = [];
});
afterEach(() => { act(() => { root.unmount(); }); vi.restoreAllMocks(); });

describe('a tap on a company the last run found', () => {
  it('puts its text in the box, in place of what stood there and of the offer it came from; it says that it did, and asks nothing of the server', async () => {
    plans.draft.current = { text: 'Clean water', offer: { id: 'offer-water', text: 'Clean water', why: null }, from: { place: 'x', thought: 'Rivers are low' } };
    const [filled, cleared] = [plans.filled, plans.cleared];
    fill('Delta Air Lines Inc');
    expect(plans.draft.current).toMatchObject({ text: 'Delta Air Lines Inc', offer: null });
    expect(plans.draft.current.from ?? null).toBeNull();
    // the count that says the server took the words stays: nothing was taken
    expect([plans.filled, plans.cleared, plans.starting.busy]).toEqual([filled + 1, cleared, false]);
    fill('KO');
    expect([plans.draft.current.text, plans.filled]).toEqual(['KO', filled + 2]);
    clock += 60_000;
    await settle();
    expect(r.asked).toEqual([]);
  });

  it('the second press of a double one, on the button that has just come on, is no start; a press after it is the player\'s own', async () => {
    fill('KO');
    expect(await press({ text: 'KO' })).toBe(false);
    // half a second in all, whatever the hook calls it
    clock += 499;
    expect(await press({ text: 'KO' })).toBe(false);
    expect([starts(), plans.starting.error, plans.draft.current.text]).toEqual([[], null, 'KO']);
    clock += 1;
    await press({ text: 'KO' });
    expect(starts()).toEqual([{ requestId: expect.any(String), text: 'KO', offerId: null }]);
  });

  it('leaves the last start as it was: what was said of it stays, and the same words again are the same press', async () => {
    await press({ text: 'Airlines' });
    const said = plans.starting;
    expect(said.error).toMatchObject({ network: true, unanswered: true });
    fill('KO');
    expect(plans.starting).toBe(said);
    clock += SAME_TAP_MS;
    await press({ text: 'Airlines' });
    const [first, again] = starts();
    expect(again).toEqual(first);
  });
  it('a start says that it goes out; one that is held back says nothing', async () => {
    const onOut = vi.fn();
    const said = () => [starts().length, onOut.mock.calls.length];
    fill('KO');
    expect([await press({ text: 'KO', onOut }), ...said()]).toEqual([false, 0, 0]);
    clock += SAME_TAP_MS;
    await press({ text: 'KO', onOut });
    expect(said()).toEqual([1, 1]);
    r.start = new Promise(() => {});
    act(() => { plans.start({ text: 'KO' }); });
    expect([await press({ text: 'KO', onOut }), ...said()]).toEqual([false, 2, 1]);
  });

  it('with no such tap a press is a start at once, however new the page is', async () => {
    await press({ text: 'Airlines' });
    expect(starts().map((s) => s.text)).toEqual(['Airlines']);
  });
});
