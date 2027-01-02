// @vitest-environment jsdom
//
// src/components/CommandCenter/CommandCenterHub.oneTap.jsdom.test.jsx
//
// A double tap on "Start a new idea", or on "Open Plans", in Monitoring is one tap (the plan thread's page of Jan 1, 2027), in the connected hub at both
// sites, with the Connections tab there and with its switch off: where the second half comes down, nothing is picked, started, followed or opened, the
// words in the box stand, and the focus stays where one tap puts it. What is no second half goes through, and so does every press from the keyboard. The
// rule is hub/oneTap.js's; Connections' own double taps are CommandCenterHub.connections.jsdom.test.jsx's. What lies under the finger was measured in a
// browser.

import React, { act } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const f = vi.hoisted(() => ({ reads: null, route: null, connections: 'listed' }));
vi.mock('../../config/commandCenterPortfolioFlags', () => ({ COMMAND_CENTER_PORTFOLIO_HUB_ENABLED: true }));
vi.mock('../../config/practiceFieldScreenFlags', () => ({ PRACTICE_FIELD_SCREEN_ENABLED: true }));
vi.mock('../../config/sharedResearchFlags', () => ({ SHARED_RESEARCH_MODE: 'off', SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']), SHARED_RESEARCH_FORM_MODE: 'allowlist' }));
vi.mock('../../config/connectionsFlags', () => ({ get CONNECTIONS_MODE() { return f.connections; } }));
vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal()), useReducedMotion: () => true }));
vi.mock('../../contexts/UserContext', () => ({ useUser: () => ({ user: { displayName: 'Flash', username: 'flash' } }) }));
vi.mock('../../firebase/config', () => ({ db: {}, auth: {}, default: {} }));
vi.mock('firebase/auth', () => ({ getAuth: () => ({ currentUser: { getIdToken: async () => 'token' } }) }));
vi.mock('../../services/authIdentity', () => ({ useAuthIdentity: () => f.reads.identity }));
vi.mock('../../hooks/useAgent', () => ({ default: () => f.reads.agent }));
vi.mock('./hub/useHubCompletedBattles', () => ({ default: () => f.reads.window }));
vi.mock('../../utils/marketSchedule', () => ({ getMarketState: () => f.reads.market }));
vi.mock('../../services/forgeWatchlistService', () => ({ listWatchlists: async () => [] }));
vi.mock('../../services/leagueLockService', () => ({ subscribeLeagueLock: (uid, onLock) => { onLock({ locked: false, groupId: null, status: null, endsAtMs: null }); return () => {}; } }));
vi.mock('../../services/hypothesisVersionService', () => ({ listHypothesisVersions: async () => ({ watchlistId: 'wl-1', currentVersion: 0, versions: [], research: [] }) }));
vi.mock('../../hooks/useDailyRegimeBrief', () => ({ default: function useDailyRegimeBrief() { return { dailyBrief: null, keyEvents: [], themes: [], forDate: null, generatedAt: null, isStale: false, loading: true, error: null, refetch: () => {} }; } }));
vi.mock('../../utils/fetchWithAuth', () => ({ fetchWithAuth: (url, opts) => f.route.answer(url, opts) }));

import CommandCenterHub from './CommandCenterHub';
import { SAME_TAP_MS, forgetHubPlansForTests } from '../../hooks/useHubPlans';
import { forgetRunLoopForTests } from '../../hooks/hubPlansRun';
import { PLANS_ANSWERS as A, PLANS_PAGES as P, asOwner } from './__fixtures__/plansFixtures';
import { NOW, SITES, good, openHub, pickSection, plansRoute, q, readsOf, sectionOn, sections, settle, tap, type } from './__fixtures__/plansHubKit';
import { injectTokens, installFakeLayout, mountFakeBottomNav } from './__fixtures__/hubTestKit';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
// The whole hub is mounted in every row.
vi.setConfig({ testTimeout: 30_000 });

const WORDS = 'My own words about water pumps';
const OFFERS = [{ id: 'one', text: 'One offer', why: 'A made-up reason.' }, { id: 'two', text: 'Another offer', why: 'A made-up reason.' }];
const NEW_IDEA = '[data-hub-monitor-act="newIdea"]';
const OPEN_PLANS = '[data-hub-open-plans]';
const OFFER = '[data-hub-plans-offer]';
const FOLLOW = '[data-hub-plan-action="follow"]';

let layout;
let mounted;
let removeNav;
let removeTokens;
let errorSpy;
/** Far from any press of the row before. */
let start = 0;
beforeAll(() => { removeTokens = injectTokens(); f.route = plansRoute(); });
afterAll(() => removeTokens());
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  sessionStorage.clear();
  forgetHubPlansForTests();
  forgetRunLoopForTests();
  f.reads = readsOf();
  f.route.reset({ readSession: good(P.researched), follow: good(P.followed), start: good({ run: A.runFind.run }) });
  mounted = null;
  start += 60_000;
  layout = installFakeLayout();
  removeNav = mountFakeBottomNav();
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () => ({ ok: false, status: 404, json: async () => ({}) }));
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  const thrown = errorSpy.mock.calls.map((c) => String(c[0])).filter((m) => /TypeError|error occurred|Cannot read|same key/.test(m));
  mounted?.unmount();
  removeNav();
  layout.restore();
  vi.restoreAllMocks();
  vi.useRealTimers();
  expect(thrown).toEqual([]);
});

/** A press, so many milliseconds into the row and at a spot of the window. `detail` 0 is one from the keyboard, which is a click alone. */
async function press(target, ms, { x = 100, y = 100, detail = 1 } = {}) {
  const el = typeof target === 'string' ? q(target) : target;
  const send = (kind, at) => {
    const event = new MouseEvent(kind, { bubbles: true, cancelable: true, detail, clientX: x, clientY: y });
    Object.defineProperty(event, 'timeStamp', { value: start + at });
    act(() => { el.dispatchEvent(event); });
    return event;
  };
  // As a browser has it: the press that goes down gives the focus to what lies there, unless that is held back.
  if (detail !== 0 && !send('mousedown', ms - 60).defaultPrevented) act(() => { el.closest('button, a, textarea, [tabindex]')?.focus(); });
  send('click', ms);
  await settle();
}
/** The founder's test account, which has Connections where its switch says so: words in the box, then Monitoring. */
async function toMonitoring(site, body) {
  f.route.on.list = good(asOwner({ ...body, offers: OFFERS }));
  layout.state.followedWidth = site === 'mobile' ? 362 : 932;
  mounted = await openHub(CommandCenterHub, site, layout);
  expect(sections().some((el) => el.textContent.startsWith('Connections'))).toBe(f.connections === 'listed');
  await pickSection('Plans');
  await type(WORDS);
  await pickSection('Monitoring');
}
/** Monitoring again, at the last check of the plan that ended, where "Start a new idea" is; and a fresh start of the clock. */
async function toNewIdea() {
  start += 60_000;
  if (sectionOn() !== 'Monitoring') await pickSection('Monitoring');
  await tap('[data-hub-monitor-name="check"]');
}
const field = () => q('[data-hub-plans-words]');
/** What was sent, and not only read. */
const sent = () => f.route.calls.filter((call) => call.body !== null && call.body.op !== 'read').map((call) => call.name);
/** What the player has: the section, the words in the box, whether an offer is picked, a sheet over it all, whether the box has the focus, and what was sent. */
const now = () => [sectionOn(), field()?.value, q(`${OFFER}[aria-pressed="true"]`) !== null, q('[role="dialog"]') !== null, document.activeElement === field(), sent()];
const AS_ONE_TAP = ['Plans', WORDS, false, false, true, []];

describe.each(SITES.flatMap((site) => ['listed', 'off'].map((mode) => [site, mode])))('a double tap in Monitoring is one tap, %s, Connections %s', (site, mode) => {
  beforeEach(() => { f.connections = mode; });

  it('"Start a new idea": wherever its second half comes down, the words stand, nothing is picked, started or opened, and the box has the focus', async () => {
    await toMonitoring(site, A.boardEnded);
    for (const [target, ms, spot] of [
      // Each thing that was under the finger in a browser: an offer, "Find plans", the way back, a name in the row, a half of the band, and an empty place.
      [OFFER, 200], ['[data-hub-plans-find]', 200], ['[data-hub-open-monitoring]', 200], ['[data-hub-book-tab="setups"]', 200], ['[data-hub-band-open]', 200], ['[data-hub-book-panel]', 200],
      // The last moment, and a little beside the first spot.
      [OFFER, SAME_TAP_MS - 1, { x: 125, y: 125 }], ['[data-hub-plans-find]', SAME_TAP_MS - 1, { x: 75, y: 125 }],
    ]) {
      await toNewIdea();
      await press(NEW_IDEA, 0);
      expect(now()).toEqual(AS_ONE_TAP);
      await press(target, ms, spot);
      expect(now(), `${target} ${ms} ${JSON.stringify(spot)}`).toEqual(AS_ONE_TAP);
    }
  });

  it('a press that is one of its own goes through: later, at another spot, or from the keyboard, also right after a finger\'s', async () => {
    await toMonitoring(site, A.boardEnded);
    for (const [first, ms, second] of [
      [{}, SAME_TAP_MS, {}], [{}, 200, { y: 141 }], [{}, 200, { detail: 0 }], [{ detail: 0 }, 200, { detail: 0 }], [{ detail: 0 }, 200, {}],
    ]) {
      await toNewIdea();
      await press(NEW_IDEA, 0, first);
      expect(now()).toEqual(AS_ONE_TAP);
      await press(OFFER, ms, second);
      expect(now().slice(0, 3), JSON.stringify([first, ms, second])).toEqual(['Plans', OFFERS[0].text, true]);
      await type(WORDS);
    }
  });

  it('"Open Plans": its second half follows no plan that was left open there, and takes nothing of the box; from the keyboard both go through', async () => {
    await toMonitoring(site, A.boardChoose);
    for (const target of [OFFER, '[data-hub-plans-find]']) {
      start += 60_000;
      await press(OPEN_PLANS, 0);
      await press(target, 200);
      expect(now().filter((_, i) => i !== 4), target).toEqual(['Plans', WORDS, false, false, []]);
      await pickSection('Monitoring');
    }
    await pickSection('Plans');
    await tap('[data-hub-plan-row]');
    for (const [detail, expected] of [[1, []], [0, ['follow']]]) {
      start += 60_000;
      await pickSection('Monitoring');
      await press(OPEN_PLANS, 0, { detail });
      expect([sectionOn(), q(FOLLOW) !== null]).toEqual(['Plans', true]);
      await press(FOLLOW, 200, { detail });
      expect(sent()).toEqual(expected);
    }
  });

  it('no other button of Monitoring is held: right after "See why" a press at the same spot does what it does', async () => {
    await toMonitoring(site, A.boardEnded);
    f.route.on.readPlan = good(P.stopped);
    await toNewIdea();
    await press('[data-hub-monitor-act="why"]', 0);
    expect([sectionOn(), q('[data-hub-plan-page]') !== null]).toEqual(['Plans', true]);
    await press('[data-hub-plan-back]', 200);
    expect(sectionOn()).toBe('Monitoring');
  });
});
