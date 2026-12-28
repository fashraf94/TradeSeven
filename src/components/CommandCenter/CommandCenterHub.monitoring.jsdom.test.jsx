// @vitest-environment jsdom
//
// src/components/CommandCenter/CommandCenterHub.monitoring.jsdom.test.jsx
//
// Monitoring in tabs, in the connected hub at both sites (the go of Dec 27, 2026): the plans followed, a row each, in the three places they stand in
// (the Plans tab, a pilot player's Overview, the book layout's Overview), and what a tap on one asks for, opens and leads to. What an open row
// draws is Monitoring.jsdom.test.jsx's and Monitoring.examples.jsdom.test.jsx's, what a row says is FollowedRows.jsdom.test.jsx's, and what the hook
// makes of each answer is useHubPlans.monitoring.jsdom.test.jsx's. Where the screen lands after a press was measured in a browser.

import React, { act } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const f = vi.hoisted(() => ({ reads: null, route: null, form: 'allowlist' }));
vi.mock('../../config/commandCenterPortfolioFlags', () => ({ COMMAND_CENTER_PORTFOLIO_HUB_ENABLED: true }));
vi.mock('../../config/practiceFieldScreenFlags', () => ({ PRACTICE_FIELD_SCREEN_ENABLED: true }));
vi.mock('../../config/sharedResearchFlags', () => ({ SHARED_RESEARCH_MODE: 'off', SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']), get SHARED_RESEARCH_FORM_MODE() { return f.form; } }));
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
import { PLANS_HUB_COPY as PLANS } from './hub/hubCopy';
import { MONITOR_COPY as M, MONITOR_DRAFTS as DRAFTS } from './hub/monitorCopy';
import { forgetHubPlansForTests } from '../../hooks/useHubPlans';
import { forgetRunLoopForTests } from '../../hooks/hubPlansRun';
import useIdeaBook from '../PracticeField/useIdeaBook';
import { buildBookView } from '../../../api/_utils/practiceField/bookView.js';
import { sceneInput } from '../../../api/_utils/practiceField/__testsupport__/bookViewScenes.js';
import { answers as ANSWERS } from './__fixtures__/monitoringAnswers.json';
import { PLANS_ANSWERS as A, PLANS_PAGES as P, asOwner } from './__fixtures__/plansFixtures';
import { NOW, SITES, all, good, held, openHub, panelOf, plansRoute, q, readsOf, refused, rowIds, settle, tap, textOf } from './__fixtures__/plansHubKit';
import { byRole, injectTokens, installFakeLayout, mount, mountFakeBottomNav } from './__fixtures__/hubTestKit';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
// The whole hub is mounted in every row.
vi.setConfig({ testTimeout: 30_000 });

const BOOK = JSON.parse(JSON.stringify(buildBookView(sceneInput('sample'))));
const [TIDEWATER, ALDER] = A.boardFollowing.rows;
const [ENDED] = A.boardEnded.rows;

/** The idea book's hook keeps the last book it was given: a read that finds none makes it forget. */
function NoBook() { useIdeaBook({ enabled: true }); return null; }
async function forgetBook() { const { book } = f.route.on; f.route.on.book = undefined; const x = mount(<NoBook />); await settle(); x.unmount(); f.route.on.book = book; }

let layout;
let mounted;
let removeNav;
let removeTokens;
let errorSpy;
beforeAll(() => { removeTokens = injectTokens(); f.route = plansRoute(); });
afterAll(() => removeTokens());
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  sessionStorage.clear();
  forgetHubPlansForTests();
  forgetRunLoopForTests();
  Object.assign(f, { reads: readsOf(), form: 'allowlist' });
  f.route.reset({ readPlan: (body) => good({ plan: { ...P.followed.plan, planId: body.planId } }) });
  mounted = null;
  layout = installFakeLayout();
  removeNav = mountFakeBottomNav();
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () => ({ ok: false, status: 404, json: async () => ({}) }));
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  await forgetBook();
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

const open = async (site, view) => {
  f.route.on.list = good(view);
  layout.state.followedWidth = site === 'mobile' ? 362 : 932;
  mounted = await openHub(CommandCenterHub, site, layout);
};
/** The hub of a player who has an idea book, as the founder has: it opens on the Overview. */
const openOwner = async (site, view) => { f.route.on.book = { book: BOOK }; await open(site, asOwner(view)); };
const tabs = () => all('[data-hub-book-tabs] [role="tab"]');
const tabOn = () => all('[data-hub-book-tabs] [role="tab"][aria-selected="true"]').map((el) => el.textContent.replace(/\d+$/, ''))[0];
const pick = (name) => tap(tabs().find((el) => el.textContent.startsWith(name)));
const row = (id) => q(`[data-hub-plan-row="${id}"]`);
/** The rows that are open, by their plan. */
const opened = () => all('[data-hub-plan-row][aria-expanded="true"]').map((el) => el.dataset.hubPlanRow);
const region = () => q('[data-hub-monitor]');
const count = () => textOf('[data-hub-followed-count]');
const go = (slide) => tap(`[data-hub-monitor-name="${slide}"]`);
const button = (name) => q(`[data-hub-monitor-act="${name}"]`);
const page = () => q('[data-hub-plan-page]');
const asked = () => f.route.named('readPanel').map((call) => new URLSearchParams(call.url.split('?')[1]).get('panel'));
/** What was sent, not only read. */
const sent = () => f.route.calls.filter((call) => call.body !== null && call.name !== 'readPlan').map((call) => call.name);

/** Each place the list stands in: how a player gets there, and what it is called when the place is a tab. */
const PLACES = [
  ['the Plans tab', async (site, view) => { await open(site, view); }, 'Plans'],
  ['a pilot player\'s Overview', async (site, view) => { await open(site, view); await pick('Overview'); }, 'Overview'],
  ['the Overview over a book', async (site, view) => { await openOwner(site, view); }, 'Overview'],
];

describe.each(SITES)('the plans followed, in the hub, %s', (site) => {
  describe.each(PLACES)('%s', (_, enter, name) => {
    it('has a row for each under the server\'s count, and asks for no plan until one is tapped', async () => {
      await enter(site, A.boardFollowing);
      expect([tabOn(), count(), rowIds(), opened(), region()]).toEqual([name, 'Following 2 of 5', [TIDEWATER.planId, ALDER.planId], [], null]);
      expect([all('[data-hub-followed]').length, asked(), sent()]).toEqual([1, [], []]);
    });

    it('a tap opens the row in place: it asks for that plan once, and sends nothing', async () => {
      const ask = held(good({ panel: panelOf(ALDER) }));
      await enter(site, A.boardFollowing);
      f.route.on.readPanel = ask;
      await tap(row(ALDER.planId));
      expect([opened(), region().dataset.hubMonitor, region().textContent.includes(PLANS.page.loading)]).toEqual([[ALDER.planId], 'loading', true]);
      await ask.land();
      expect([region().dataset.hubMonitor, textOf('[data-hub-monitor] h3')]).toEqual(['ready', M.head.title]);
      expect(region().closest('[data-hub-followed-plan]').dataset.hubFollowedPlan).toBe(ALDER.planId);
      expect([asked(), sent(), page()]).toEqual([[ALDER.planId], [], null]);
    });

    it('one row at a time: another one closes it, and a tap on the open one closes that', async () => {
      await enter(site, A.boardFollowing);
      await tap(row(TIDEWATER.planId));
      expect([opened(), all('[data-hub-monitor]').length]).toEqual([[TIDEWATER.planId], 1]);
      await tap(row(ALDER.planId));
      expect([opened(), all('[data-hub-monitor]').length, asked()]).toEqual([[ALDER.planId], 1, [TIDEWATER.planId, ALDER.planId]]);
      await tap(row(ALDER.planId));
      expect([opened(), region(), asked().length]).toEqual([[], null, 2]);
    });

    it('it is still open after another tab, and is not asked for again', async () => {
      await enter(site, A.boardFollowing);
      await tap(row(TIDEWATER.planId));
      await go('price');
      await pick('Ideas');
      expect(region()).toBeNull();
      await pick(name);
      expect([opened(), region().dataset.hubMonitor, asked()]).toEqual([[TIDEWATER.planId], 'ready', [TIDEWATER.planId]]);
    });

    it('"Open the plan" leads to its own page on the Plans tab, which has the focus; Back, to its row', async () => {
      await enter(site, A.boardFollowing);
      await tap(row(ALDER.planId));
      await go('idea');
      await tap(button('open'));
      expect([tabOn(), page()?.dataset.hubPlanPage, document.activeElement === page()]).toEqual(['Plans', 'followed', true]);
      expect(f.route.named('readPlan').map((call) => call.body.planId)).toEqual([ALDER.planId]);
      await tap('[data-hub-plan-back]');
      expect([page(), tabOn(), document.activeElement === row(ALDER.planId), opened()]).toEqual([null, 'Plans', true, [ALDER.planId]]);
    });

    it('a plan that ended stays in the list; "See why" opens its page, and "Start a new idea" the box', async () => {
      await enter(site, A.boardEnded);
      expect([rowIds(), textOf('[data-hub-followed-state]')]).toEqual([[ENDED.planId], ENDED.ended]);
      await tap(row(ENDED.planId));
      await go('check');
      expect(['keep', 'again', 'stop', 'why', 'newIdea'].filter((name_) => button(name_) !== null)).toEqual(['why', 'newIdea']);
      await tap(button('newIdea'));
      expect([tabOn(), document.activeElement === q('[data-hub-plans-words]'), page()]).toEqual(['Plans', true, null]);
      await pick(name);
      if (opened().length === 0) await tap(row(ENDED.planId));
      await go('check');
      await tap(button('why'));
      expect([tabOn(), page()?.dataset.hubPlanPage, document.activeElement === page()]).toEqual(['Plans', 'followed', true]);
    });

    it('"Start a new idea" while the box is off: the tab whose line says why has the focus, not a box that cannot take it', async () => {
      const { runs } = A.boardEnded;
      await enter(site, { ...A.boardEnded, runs: { ...runs, usedToday: runs.perDay } });
      await tap(row(ENDED.planId));
      await go('check');
      await tap(button('newIdea'));
      expect([tabOn(), q('[data-hub-plans-words]').disabled, textOf('[data-hub-plans-closed]')]).toEqual(['Plans', true, PLANS.direction.bothUsed]);
      expect(document.activeElement).toBe(q('[data-hub-plans-words]').closest('[data-hub-book-panel]'));
    });

    it('a stop asks first, is sent for the plan as it was read just before, and the tab is read again', async () => {
      await enter(site, A.boardFollowing);
      await tap(row(TIDEWATER.planId));
      await go('check');
      await tap(button('stop'));
      expect([region().textContent.includes(PLANS.page.stopAsks), sent()]).toEqual([true, []]);
      // The plan has moved on since the row was opened: a check raised its revision. The one that is stopped is that one.
      f.route.on.readPanel = good({ panel: { ...panelOf(TIDEWATER), rev: 7 } });
      const { panel: over, done } = ANSWERS.stopped;
      const line = 'You stopped following it on Dec 22';
      f.route.on.panel = () => {
        f.route.on.list = good({ ...f.route.on.list.body, rows: [{ ...TIDEWATER, rev: 8, check: over.check, ended: line }, ALDER], counts: { toChoose: 0, following: 1, max: 5 } });
        return good({ panel: { ...over, planId: TIDEWATER.planId, symbol: TIDEWATER.symbol, name: TIDEWATER.name, rev: 8 }, done });
      };
      const lists = f.route.named('list').length;
      await tap(button('stops'));
      expect(f.route.named('panel').map(({ body }) => [body.action, body.op, body.planId, body.rev])).toEqual([['panel', 'stop', TIDEWATER.planId, 7]]);
      expect([f.route.named('list').length - lists, count(), opened(), button('newIdea') !== null]).toEqual([1, 'Following 1 of 5', [TIDEWATER.planId], true]);
      const states = () => all('[data-hub-followed-state]').map((el) => el.textContent);
      // On a phone an open row says it in the head right under it.
      const other = 'Not checked yet · first check Jan 5';
      expect(states()).toEqual(site === 'desktop' ? [line, other] : [other]);
      await tap(row(TIDEWATER.planId));
      expect([opened(), states()]).toEqual([[], [line, other]]);
    });

    it('a plan that could not be read says so in its own row, with a way to ask again; the rest stays', async () => {
      await enter(site, A.boardFollowing);
      f.route.on.readPanel = refused(500, { error: 'server_error' });
      await tap(row(TIDEWATER.planId));
      expect([region().dataset.hubMonitor, region().textContent.includes(DRAFTS.notLoaded), rowIds().length, count()]).toEqual(['error', true, 2, 'Following 2 of 5']);
      f.route.on.readPanel = good({ panel: panelOf(TIDEWATER) });
      await tap(button('retry'));
      expect([region().dataset.hubMonitor, asked().length]).toEqual(['ready', 2]);
    });

    it('with none followed there is no list', async () => {
      await enter(site, A.boardChoose);
      expect([q('[data-hub-followed]'), asked()]).toEqual([null, []]);
    });
  });

  it('one row in all the places: opened on the Overview, it is open on the Plans tab too', async () => {
    await open(site, A.boardFollowing);
    await pick('Overview');
    await tap(row(ALDER.planId));
    await pick('Plans');
    expect([opened(), asked()]).toEqual([[ALDER.planId], [ALDER.planId]]);
    await tap(row(TIDEWATER.planId));
    await pick('Overview');
    expect([opened(), asked()]).toEqual([[TIDEWATER.planId], [ALDER.planId, TIDEWATER.planId]]);
  });

  it('a plan\'s page left open on the Plans tab gives way to the box, for a new idea asked for on the Overview', async () => {
    const both = { ...A.boardFollowing, rows: [TIDEWATER, ENDED], counts: { toChoose: 0, following: 1, max: 5 } };
    await open(site, both);
    await tap(row(TIDEWATER.planId));
    await go('idea');
    await tap(button('open'));
    expect(page()).not.toBeNull();
    await pick('Overview');
    await tap(row(ENDED.planId));
    await go('check');
    await tap(button('newIdea'));
    expect([page(), document.activeElement === q('[data-hub-plans-words]')]).toEqual([null, true]);
  });

  it('what was asked for on the Overview takes the focus once: coming back to the tab later moves nothing', async () => {
    await open(site, A.boardFollowing);
    await pick('Overview');
    await tap(row(TIDEWATER.planId));
    await go('idea');
    await tap(button('open'));
    expect(document.activeElement).toBe(page());
    await pick('Ideas');
    act(() => tabs()[2].focus());
    await pick('Plans');
    expect([page() !== null, document.activeElement]).toEqual([true, tabs()[2]]);
  });

  it('the pilot\'s Overview keeps its door beside the count, and with none followed today\'s line', async () => {
    await open(site, A.boardFollowing);
    await pick('Overview');
    const place = q('[data-hub-pilot-followed]');
    expect([byRole(place, 'button', PLANS.pilot.openPlans).length, place.textContent.includes(PLANS.pilot.noneFollowed)]).toEqual([1, false]);
    mounted.unmount();
    forgetHubPlansForTests();
    await open(site, A.boardChoose);
    await pick('Overview');
    expect([byRole(q('[data-hub-pilot-followed]'), 'button', PLANS.pilot.openPlans).length, q('[data-hub-pilot-followed]').textContent.includes(PLANS.pilot.noneFollowed)]).toEqual([1, true]);
  });

  it('over a book the list stands after the positions and before the games', async () => {
    await openOwner(site, A.boardFollowing);
    const [table, list, under] = ['[data-ib="pos-table"], [data-ib="positions"]', '[data-hub-followed]', '[data-hub-book-under]'].map((sel) => q(`[data-hub-book-overview] :is(${sel})`));
    expect([table, list, under].every(Boolean)).toBe(true);
    expect([table.compareDocumentPosition(list), list.compareDocumentPosition(under)].map((at) => Boolean(at & Node.DOCUMENT_POSITION_FOLLOWING))).toEqual([true, true]);
  });

  it('someone the Plans tab is not for, and the switch off: the Overview over a book as it was, and nothing asked', async () => {
    f.route.on.book = { book: BOOK };
    f.route.on.list = refused(404, { error: 'not_found' });
    mounted = await openHub(CommandCenterHub, site, layout);
    const drawn = () => { const clone = q('[data-hub-book-overview]').cloneNode(true); return clone.innerHTML.replace(/_r_\w+_|«r\w+»/g, '#'); };
    expect(q('[data-hub-followed]')).toBeNull();
    const notFor = drawn();
    mounted.unmount();
    forgetHubPlansForTests();
    await forgetBook();
    f.form = 'off';
    const before = f.route.calls.length;
    mounted = await openHub(CommandCenterHub, site, layout);
    await settle();
    expect([q('[data-hub-followed]'), f.route.calls.length - before, drawn() === notFor]).toEqual([null, 0, true]);
  });
});
