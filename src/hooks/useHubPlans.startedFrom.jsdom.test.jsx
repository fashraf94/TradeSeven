// @vitest-environment jsdom
//
// src/hooks/useHubPlans.startedFrom.jsdom.test.jsx
//
// The Plans tab's start, for where a thought came from (the plan thread's go of 24 Dec 2026, Part 4, item 1: "The thought joins what makes
// two presses "the same press". Otherwise a changed thought could reuse an old request"). A cut start is the same press when it is sent
// again, with its id, so that it cannot be paid for twice; with another thought, or another place, it is a new one. The service is the one
// stand-in. Every other rule of a start is in useHubPlans.jsdom.test.jsx.

import React, { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';

const r = vi.hoisted(() => ({ starts: [], view: null }));
vi.mock('../services/authIdentity', () => ({ useAuthIdentity: () => IDENTITY }));
vi.mock('../services/directionPlansService', async (importOriginal) => ({
  ...(await importOriginal()),
  readDirectionPlans: async () => ({ ok: true, view: r.view }),
  startPlansRun: async (args) => { r.starts.push(args); return { ok: false, network: true }; },
}));
vi.mock('../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => { throw new Error('no request here'); } }));

import useHubPlans, { forgetHubPlansForTests } from './useHubPlans';
import { plansViewOf } from '../services/directionPlansService';
import { PLANS_ANSWERS } from '../components/CommandCenter/__fixtures__/plansFixtures';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const IDENTITY = { resolved: true, uid: 'uid-A', authEpoch: 1 };

let plans;
let root;
function Probe() { plans = useHubPlans({ noBook: null }); return null; }
const settle = () => act(async () => { for (let i = 0; i < 12; i += 1) await Promise.resolve(); });
/** Press "Find plans"; the connection is cut each time, so nothing says whether the press was taken. */
const press = async (p) => { act(() => { plans.start(p); }); await settle(); };

beforeEach(async () => {
  forgetHubPlansForTests();
  Object.assign(r, { starts: [], view: plansViewOf(PLANS_ANSWERS.empty) });
  root = createRoot(document.createElement('div'));
  act(() => { root.render(<Probe />); });
  await settle();
  expect(plans.read.status).toBe('ready');
});
afterEach(() => { act(() => { root.unmount(); }); });

const TEXT = 'Power for data centers';
const FROM = { place: 'x', thought: 'The grid is full' };
const ids = () => r.starts.map((s) => s.requestId);

describe('a start that says where the thought came from', () => {
  it('sends it with the words; without one, nothing about it is sent at all', async () => {
    await press({ text: TEXT, startedFrom: FROM });
    await press({ text: TEXT });
    expect(r.starts).toEqual([
      { requestId: expect.any(String), text: TEXT, offerId: null, startedFrom: FROM },
      { requestId: expect.any(String), text: TEXT, offerId: null },
    ]);
    expect(Object.hasOwn(r.starts[1], 'startedFrom')).toBe(false);
  });

  it('cut, and sent again just as it was: the same press, with its id', async () => {
    await press({ text: TEXT, startedFrom: FROM });
    await press({ text: TEXT, startedFrom: { ...FROM } });
    await press({ text: TEXT, startedFrom: FROM });
    expect([new Set(ids()).size, r.starts.length]).toEqual([1, 3]);
  });

  it.each([
    ['another thought', { text: TEXT, startedFrom: { ...FROM, thought: 'The grid is not full' } }],
    ['another place', { text: TEXT, startedFrom: { ...FROM, place: 'news' } }],
    ['no thought', { text: TEXT }],
    ['the same thought with other words', { text: 'Clean water', startedFrom: FROM }],
    ['the same thought with an offer', { text: TEXT, offerId: 'offer-grid', startedFrom: FROM }],
  ])('cut, and sent again with %s: a new press, with an id of its own', async (_what, next) => {
    await press({ text: TEXT, startedFrom: FROM });
    await press(next);
    await press(next);
    const [first, second, third] = ids();
    expect(second).not.toBe(first);
    expect(third).toBe(second);
  });

  it('the same place and thought in another order, or with something else beside them: the same press, and the two alone are sent', async () => {
    await press({ text: TEXT, startedFrom: FROM });
    await press({ text: TEXT, startedFrom: { thought: FROM.thought, place: FROM.place } });
    await press({ text: TEXT, startedFrom: { ...FROM, seen: true } });
    expect([new Set(ids()).size, r.starts.map((s) => s.startedFrom)]).toEqual([1, [FROM, FROM, FROM]]);
  });

  it('and one that comes to a press that had none is a new press too', async () => {
    await press({ text: TEXT });
    await press({ text: TEXT, startedFrom: FROM });
    expect(new Set(ids()).size).toBe(2);
  });
});
