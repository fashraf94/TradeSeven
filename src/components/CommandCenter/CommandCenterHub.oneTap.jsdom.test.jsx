// @vitest-environment jsdom
//
// src/components/CommandCenter/CommandCenterHub.oneTap.jsdom.test.jsx
//
// A double tap on "Start a new idea", or on "Open Plans", in Monitoring is one tap (the plan thread's page of Jan 1, 2027), in the connected hub at both
// sites, whatever CONNECTIONS_MODE says: where the second half comes down, nothing is picked, started, followed or opened, the box stands as it was, and
// the focus stays where one tap puts it. What is no second half goes through, and so does every press from the keyboard. The rule is sections/MonitorParts.jsx's;
// Connections' own double taps are CommandCenterHub.connections.jsdom.test.jsx's. What lies under the finger was measured in a browser.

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
const FIND = '[data-hub-plans-find]';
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

/** An event of a press, so many milliseconds into the row; whether it was held back. */
function send(el, kind, ms, detail, { x = 100, y = 100 } = {}) {
  const event = new MouseEvent(kind, { bubbles: true, cancelable: true, detail, clientX: x, clientY: y });
  Object.defineProperty(event, 'timeStamp', { value: start + ms });
  act(() => { el.dispatchEvent(event); });
  return event.defaultPrevented;
}
const at = (target) => (typeof target === 'string' ? q(target) : target);
/**
 * A press by a finger or a mouse, as a browser sends it: the pointer goes down, then the mouse, and the click comes as it is let go (`up` null: it never
 * does). A button that is off hears of the pointer alone. The focus goes to what lies there, or to what holds that, unless all that went down is held back.
 */
async function press(target, down, { up = down + 60, ...spot } = {}) {
  const el = at(target);
  const button = el.closest('button');
  const isOff = button?.disabled === true;
  const held = [send(el, 'pointerdown', down, 0, spot), isOff || send(el, 'mousedown', down, 1, spot)];
  if (held.includes(false)) act(() => { (isOff ? button.parentElement : el).closest('button, a, textarea, [tabindex]')?.focus(); });
  if (!isOff && up !== null) send(el, 'click', up, 1, spot);
  await settle();
}
/** A press from the keyboard: a click alone, which counts no press. */
async function key(target, ms) {
  send(at(target), 'click', ms, 0);
  await settle();
}
/** The founder's test account, which has Connections where its switch says so: words in the box, then Monitoring. */
async function toMonitoring(site, body) {
  f.route.on.list = good(asOwner({ ...body, offers: OFFERS }));
  layout.state.followedWidth = site === 'mobile' ? 362 : 932;
  mounted = await openHub(CommandCenterHub, site, layout);
  expect(sections().some((el) => el.textContent.startsWith('Connections'))).toBe(f.connections !== 'off');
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
/** What has the focus: the box, or a section's name, or another thing by its tag. */
function focused() {
  const on = document.activeElement;
  return on === field() ? 'the box' : on.dataset.hubBookTab ?? on.tagName;
}
/** What the player has: the section, the words in the box, whether an offer is picked, a sheet over it all, the focus, and what was sent. */
const now = () => [sectionOn(), field()?.value, q(`${OFFER}[aria-pressed="true"]`) !== null, q('[role="dialog"]') !== null, focused(), sent()];
const asOneTap = (words, focus = 'the box') => ['Plans', words, false, false, focus, []];

describe.each(SITES.flatMap((site) => ['listed', 'off', 'everyone'].map((mode) => [site, mode])))('a double tap in Monitoring is one tap, %s, Connections %s', (site, mode) => {
  beforeEach(() => { f.connections = mode; });

  it('"Start a new idea": wherever its second half comes down, the box stands as it was and has the focus, and nothing is picked, started or opened', async () => {
    await toMonitoring(site, A.boardEnded);
    const last = SAME_TAP_MS - 1;
    for (const [words, seconds] of [
      // Each thing that was under the finger in a browser: an offer, "Find plans", the way back, a name in the row, a half of the band, and an empty place.
      // Then the last moment, a little beside the first spot; and a press that goes down in time and is let go late.
      [WORDS, [
        [OFFER, 200], [FIND, 200], ['[data-hub-open-monitoring]', 200], ['[data-hub-book-tab="setups"]', 200], ['[data-hub-band-open]', 200], ['[data-hub-book-panel]', 200],
        [OFFER, last, { x: 125, y: 125 }], [FIND, last, { x: 75, y: 125 }], [OFFER, last, { up: 2 * SAME_TAP_MS }],
      ]],
      // Nothing typed yet: "Find plans" is off.
      ['', [[FIND, 200], [OFFER, 200]]],
    ]) {
      await pickSection('Plans');
      await type(words);
      for (const [target, down, how] of seconds) {
        await toNewIdea();
        await press(NEW_IDEA, -60);
        expect([now(), q(FIND).disabled]).toEqual([asOneTap(words), words === '']);
        await press(target, down, how);
        expect(now(), `"${words}" ${target} ${down} ${JSON.stringify(how)}`).toEqual(asOneTap(words));
      }
    }
  });

  it('a press that is one of its own goes through: later, at another spot, or from the keyboard, also right after a finger\'s', async () => {
    await toMonitoring(site, A.boardEnded);
    const finger = (down, how) => (target) => press(target, down, how);
    const enter = (ms) => (target) => key(target, ms);
    for (const [says, first, second] of [
      ['half a second later', finger(-60), finger(SAME_TAP_MS)], ['41 px below', finger(-60), finger(200, { y: 141 })], ['41 px beside', finger(-60), finger(200, { x: 141 })],
      ['a key after a finger', finger(-60), enter(200)], ['a key twice', enter(0), enter(200)], ['a finger after a key', enter(0), finger(200)],
    ]) {
      await toNewIdea();
      await first(NEW_IDEA);
      expect(now(), says).toEqual(asOneTap(WORDS));
      await second(OFFER);
      expect(now().slice(0, 3), says).toEqual(['Plans', OFFERS[0].text, true]);
      await type(WORDS);
    }
  });

  it('"Open Plans": its second half follows no plan that was left open there, takes nothing of the box and moves no focus; from the keyboard both go through', async () => {
    await toMonitoring(site, A.boardChoose);
    for (const target of [OFFER, FIND]) {
      start += 60_000;
      await press(OPEN_PLANS, -60);
      // One tap here gives the focus to the section's name, not to the box.
      expect(now()).toEqual(asOneTap(WORDS, 'plans'));
      await press(target, 200);
      expect(now(), target).toEqual(asOneTap(WORDS, 'plans'));
      await pickSection('Monitoring');
    }
    await pickSection('Plans');
    await tap('[data-hub-plan-row]');
    for (const [first, second, expected] of [[(el) => press(el, -60), (el) => press(el, 200), []], [(el) => key(el, 0), (el) => key(el, 200), ['follow']]]) {
      start += 60_000;
      await pickSection('Monitoring');
      await first(OPEN_PLANS);
      expect([sectionOn(), q(FOLLOW) !== null]).toEqual(['Plans', true]);
      await second(FOLLOW);
      expect(sent()).toEqual(expected);
    }
  });
});

describe.each(SITES)('what the guard leaves as it was, %s', (site) => {
  beforeEach(() => { f.connections = 'listed'; });

  it.each([['"See why"', A.boardEnded, P.stopped, 'check', 'why'], ['"Open the plan"', A.boardFollowing, P.followed, 'idea', 'open']])(
    'Monitoring\'s other way %s is not held: a press right after it, at the same spot, does what it does', async (_, board, page, slide, act_) => {
      await toMonitoring(site, board);
      f.route.on.readPlan = good(page);
      start += 60_000;
      await tap(`[data-hub-monitor-name="${slide}"]`);
      await press(`[data-hub-monitor-act="${act_}"]`, -60);
      expect([sectionOn(), q('[data-hub-plan-page]') !== null]).toEqual(['Plans', true]);
      await press('[data-hub-plan-back]', 200);
      expect(sectionOn()).toBe('Monitoring');
    },
  );

  it('what only went down on "Start a new idea", a scroll or a press let go beside it, is no first half: the next press there does what it does', async () => {
    await toMonitoring(site, A.boardEnded);
    f.route.on.readPlan = good(P.stopped);
    await toNewIdea();
    await press(NEW_IDEA, 0, { up: null });
    expect(sectionOn()).toBe('Monitoring');
    await press('[data-hub-monitor-act="why"]', 100);
    expect([sectionOn(), q('[data-hub-plan-page]') !== null]).toEqual(['Plans', true]);
  });

  it('a press that was held holds nothing after it: the next one goes through, also a screen reader\'s, which can click with no pointer going down', async () => {
    await toMonitoring(site, A.boardEnded);
    await toNewIdea();
    await press(NEW_IDEA, -60);
    // A third press this soon after the first is held as the second is.
    for (const down of [200, 400]) {
      await press(OFFER, down);
      expect(now(), `${down}`).toEqual(asOneTap(WORDS));
    }
    send(q(OFFER), 'click', SAME_TAP_MS, 1);
    await settle();
    expect(now().slice(0, 3)).toEqual(['Plans', OFFERS[0].text, true]);
  });
});
