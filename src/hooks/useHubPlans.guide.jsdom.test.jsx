// @vitest-environment jsdom
//
// src/hooks/useHubPlans.guide.jsdom.test.jsx
//
// The Plans tab's start with the onboarding guide's switch on (the go of Dec 24, 2026; the groundwork's review, finding 13): a press whose
// answer never came is known again by its run. With the guide a press can carry a thought, so its run is the one with the same words FROM
// THE SAME THOUGHT; one from another thought is another press, and this one can still be sent again, with its id. The service is the one stand-in.

import React, { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';

const r = vi.hoisted(() => ({ starts: [], view: null }));
vi.mock('../config/onboardingGuideFlags', () => ({ ONBOARDING_GUIDE_ENABLED: true }));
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

beforeEach(async () => {
  forgetHubPlansForTests();
  Object.assign(r, { starts: [], view: plansViewOf(PLANS_ANSWERS.empty) });
  root = createRoot(document.createElement('div'));
  act(() => { root.render(<Probe />); });
  await settle();
  expect(plans.read.status).toBe('ready');
});
afterEach(() => { act(() => { root.unmount(); }); });

const TEXT = PLANS_ANSWERS.runDone.run.direction;
const FROM = { place: 'x', thought: 'The grid is full' };
/** A press that was cut, and then a read that finds an ended run of these words, from `startedFrom`. */
async function cutThenRead(press, startedFrom) {
  plans.draft.current = { text: press.text, offer: null, from: press.startedFrom ?? null };
  act(() => { plans.start(press); });
  await settle();
  expect(plans.starting.error).toMatchObject({ network: true });
  r.view = plansViewOf({ ...PLANS_ANSWERS.runDone, run: { ...PLANS_ANSWERS.runDone.run, startedFrom } });
  act(() => { plans.refresh(); });
  await settle();
  expect(plans.read.view.run.direction).toBe(TEXT);
}

describe('a cut start, and a run that is there afterwards', () => {
  it.each([
    ['the same words from the same thought', { text: TEXT, startedFrom: FROM }, FROM],
    ['the same thought as the server keeps it (its marks and spaces gone)', { text: TEXT, startedFrom: { ...FROM, thought: 'The  grid <is> full' } }, FROM],
    ['the same words, and no thought on either side', { text: TEXT }, null],
  ])('%s: it was taken, so its words are gone and the next press is a new one', async (_what, press, startedFrom) => {
    await cutThenRead(press, startedFrom);
    expect(plans.starting.error).toBeNull();
    expect(plans.draft.current.text).toBe('');
    act(() => { plans.start(press); });
    await settle();
    expect(r.starts[1].requestId).not.toBe(r.starts[0].requestId);
  });

  it.each([
    ['another thought', { text: TEXT, startedFrom: FROM }, { place: 'x', thought: 'The grid is old' }],
    ['another place', { text: TEXT, startedFrom: FROM }, { place: 'news', thought: 'The grid is full' }],
    ['no thought', { text: TEXT, startedFrom: FROM }, null],
    ['a thought where this press had none', { text: TEXT }, FROM],
  ])('the same words from %s: this press was not taken, and "Try again" is still the same press', async (_what, press, startedFrom) => {
    await cutThenRead(press, startedFrom);
    expect(plans.starting.error).toMatchObject({ network: true });
    expect(plans.draft.current.text).toBe(TEXT);
    act(() => { plans.start(press); });
    await settle();
    expect(r.starts[1]).toEqual(r.starts[0]);
  });
});
