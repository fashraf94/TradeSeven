// @vitest-environment jsdom
//
// src/components/CommandCenter/CommandCenterHub.monitoring.jsdom.test.jsx
//
// Monitoring in tabs, in the connected hub at both sites (the go of Dec 27, 2026): the plans followed, a row each, in the section of their own (the
// founder's decision of Dec 28, 2026), for a pilot player and for the owner of a book; what a tap on one asks for, opens and leads to; and the short
// rows on both Overviews, which lead there. What an open row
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
import { MONITOR_COPY as M } from './hub/monitorCopy';
import { forgetHubPlansForTests } from '../../hooks/useHubPlans';
import { forgetRunLoopForTests } from '../../hooks/hubPlansRun';
import useIdeaBook from '../PracticeField/useIdeaBook';
import { buildBookView } from '../../../api/_utils/practiceField/bookView.js';
import { sceneInput } from '../../../api/_utils/practiceField/__testsupport__/bookViewScenes.js';
import { answers as ANSWERS, worlds as WORLDS } from './__fixtures__/monitoringAnswers.json';
import { PLANS_ANSWERS as A, PLANS_PAGES as P, asOwner } from './__fixtures__/plansFixtures';
import { NOW, SITES, all, good, held, openHub, panelOf, plansRoute, q, readsOf, refused, rowIds, settle, tap, textOf, wordsOf } from './__fixtures__/plansHubKit';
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
/** The player comes back to the window a minute later, and the tab is read again: `list` is what the server says then. */
const comeBack = async (list) => { f.route.on.list = list; vi.setSystemTime(Date.now() + 60_000); act(() => { window.dispatchEvent(new Event('focus')); }); await settle(); };
/** What was sent, not only read. */
const sent = () => f.route.calls.filter((call) => call.body !== null && call.name !== 'readPlan').map((call) => call.name);

/** The row that opened as the player arrived is closed again, and what it asked for is forgotten: a list with every row closed. */
const shut = async () => { const [id] = opened(); if (id) await tap(row(id)); f.route.calls.length = 0; };
/** The two kinds of player, each in Monitoring with every row closed. A pilot player's hub opens on Plans, a book owner's on the Overview. */
const PLAYERS = [
  ['a pilot player', async (site, view) => { await open(site, view); await pick('Monitoring'); await shut(); }],
  ['the owner of a book', async (site, view) => { await openOwner(site, view); await pick('Monitoring'); await shut(); }],
];
/** Where each of them has the short rows. */
const OVERVIEWS = [
  ['a pilot player\'s Overview', async (site, view) => { await open(site, view); await pick('Overview'); }],
  ['the Overview over a book', async (site, view) => { await openOwner(site, view); }],
];
const short = (id) => q(`[data-hub-short="${id}"]`);
const shortIds = () => all('[data-hub-short]').map((el) => el.dataset.hubShort);
/** What a short row says, its parts apart: the company, the last check, the next one. */
const shortSays = (id) => [...short(id).closest('[data-hub-short-row]').children].map((el) => el.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean);

describe.each(SITES)('Monitoring, in the hub, %s', (site) => {
  describe.each(PLAYERS)('%s', (_, enter) => {
    it('has a row for each under the server\'s count, and with every row closed asks for no plan until one is tapped', async () => {
      await enter(site, A.boardFollowing);
      expect([tabOn(), count(), rowIds(), opened(), region()]).toEqual(['Monitoring', 'Following 2 of 5', [TIDEWATER.planId, ALDER.planId], [], null]);
      expect([all('[data-hub-followed]').length, asked(), sent()]).toEqual([1, [], []]);
    });

    it('the player who closed the open row finds the list closed again, until the hub is left', async () => {
      await enter(site, A.boardFollowing);
      for (const name of ['Setups', 'Monitoring', 'Overview', 'Monitoring']) await pick(name);
      expect([tabOn(), opened(), asked()]).toEqual(['Monitoring', [], []]);
      mounted.unmount();
      forgetHubPlansForTests();
      await open(site, A.boardFollowing);
      await pick('Monitoring');
      expect(opened()).toEqual([TIDEWATER.planId]);
    });

    it('a tap opens the row in place: it asks for that plan once, and sends nothing', async () => {
      const ask = held(good({ panel: panelOf(ALDER) }));
      await enter(site, A.boardFollowing);
      f.route.on.readPanel = ask;
      await tap(row(ALDER.planId));
      expect([opened(), region().dataset.hubMonitor, region().textContent.includes(PLANS.page.loading)]).toEqual([[ALDER.planId], 'loading', true]);
      await ask.land();
      expect([region().dataset.hubMonitor, textOf('[data-hub-monitor] h3')]).toEqual(['ready', M.section.name]);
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
      await pick('Setups');
      expect(region()).toBeNull();
      await pick('Monitoring');
      expect([opened(), region().dataset.hubMonitor, asked()]).toEqual([[TIDEWATER.planId], 'ready', [TIDEWATER.planId]]);
    });

    it('"Open the plan" leads to its own page on the Plans tab, which has the focus; Back, to its row', async () => {
      await enter(site, A.boardFollowing);
      await tap(row(ALDER.planId));
      await go('idea');
      await tap(button('open'));
      expect([tabOn(), page()?.dataset.hubPlanPage, document.activeElement === page()]).toEqual(['Plans', 'followed', true]);
      expect(f.route.named('readPlan').map((call) => call.body.planId)).toEqual([ALDER.planId]);
      expect(textOf('[data-hub-plan-back]')).toBe('Back to Monitoring');
      await tap('[data-hub-plan-back]');
      expect([page(), tabOn(), document.activeElement === row(ALDER.planId), opened(), asked()]).toEqual([null, 'Monitoring', true, [ALDER.planId], [ALDER.planId]]);
    });

    it('a plan that ended stays in the list; "See why" opens its page, and "Start a new idea" the box', async () => {
      await enter(site, A.boardEnded);
      expect([rowIds(), textOf('[data-hub-followed-state]')]).toEqual([[ENDED.planId], ENDED.ended]);
      await tap(row(ENDED.planId));
      await go('check');
      expect(['keep', 'again', 'stop', 'why', 'newIdea'].filter((name_) => button(name_) !== null)).toEqual(['why', 'newIdea']);
      await tap(button('newIdea'));
      expect([tabOn(), document.activeElement === q('[data-hub-plans-words]'), page()]).toEqual(['Plans', true, null]);
      await pick('Monitoring');
      expect(opened()).toEqual([ENDED.planId]);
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
      const states = () => all('[data-hub-followed-state]').map(wordsOf);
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
      expect([region().dataset.hubMonitor, region().textContent.includes(M.notLoaded), rowIds().length, count()]).toEqual(['error', true, 2, 'Following 2 of 5']);
      f.route.on.readPanel = good({ panel: panelOf(TIDEWATER) });
      await tap(button('retry'));
      expect([region().dataset.hubMonitor, asked().length]).toEqual(['ready', 2]);
    });

    it('with none followed there is no list: it says so, and nothing is asked', async () => {
      await enter(site, A.boardChoose);
      expect([q('[data-hub-followed]'), textOf('[data-hub-monitoring-none] > span'), asked()]).toEqual([null, PLANS.pilot.noneFollowed, []]);
    });
  });

  describe.each(OVERVIEWS)('%s', (_, enter) => {
    it('has a short row a plan under the server\'s count: the company, the last check and the next one, and no more; nothing opens there', async () => {
      await enter(site, A.boardFollowing);
      expect([tabOn(), count(), shortIds(), rowIds(), region()]).toEqual(['Overview', 'Following 2 of 5', [TIDEWATER.planId, ALDER.planId], [], null]);
      const last = 'Not checked yet · first check Jan 5';
      // On a phone there is no next check.
      expect(shortSays(TIDEWATER.planId)).toEqual(site === 'desktop' ? ['TDWR Tidewater Pumps', last, 'Next check Tue Jan 5'] : ['TDWR Tidewater Pumps', last]);
      expect([short(TIDEWATER.planId).getAttribute('aria-label'), short(TIDEWATER.planId).hasAttribute('aria-expanded'), all('[data-hub-followed-columns], [data-hub-followed-test], [data-hub-followed-short] [data-hub-plan-evidence]').length]).toEqual(['Open monitoring for Tidewater Pumps', false, 0]);
      expect([asked(), sent()]).toEqual([[], []]);
    });

    it('a press leads to that plan in Monitoring, open, and its row has the focus; pressed again later, it is not asked for a second time', async () => {
      await enter(site, A.boardFollowing);
      await tap(short(ALDER.planId));
      expect([tabOn(), opened(), document.activeElement === row(ALDER.planId), region().dataset.hubMonitor, asked(), sent()]).toEqual(['Monitoring', [ALDER.planId], true, 'ready', [ALDER.planId], []]);
      await pick('Overview');
      await tap(short(ALDER.planId));
      expect([tabOn(), opened(), document.activeElement === row(ALDER.planId), asked()]).toEqual(['Monitoring', [ALDER.planId], true, [ALDER.planId]]);
      await pick('Overview');
      await tap(short(TIDEWATER.planId));
      expect([opened(), document.activeElement === row(TIDEWATER.planId), asked()]).toEqual([[TIDEWATER.planId], true, [ALDER.planId, TIDEWATER.planId]]);
      // Once: coming back to the section later moves the focus nowhere.
      await pick('Overview');
      act(() => tabs()[1].focus());
      await pick('Monitoring');
      expect([opened(), document.activeElement === tabs()[1]]).toEqual([[TIDEWATER.planId], true]);
    });

    it('"Open Monitoring" beside the count leads there, with the focus on its name', async () => {
      await enter(site, A.boardFollowing);
      expect(byRole(q('[data-hub-followed-short]'), 'button', PLANS.pilot.openPlans)).toHaveLength(0);
      await tap(byRole(q('[data-hub-followed-short]'), 'button', M.section.open)[0]);
      expect([tabOn(), document.activeElement === tabs()[1]]).toEqual(['Monitoring', true]);
    });

    it('a short row says the check of the open plan as it was read, as its row in Monitoring does', async () => {
      f.route.on.readPanel = good({ panel: { ...panelOf(ALDER), check: WORLDS.quiet.panel.check } });
      await enter(site, A.boardFollowing);
      expect(shortSays(ALDER.planId)[1]).toBe('Not checked yet · first check Jan 5');
      await tap(short(ALDER.planId));
      // On a phone an open row leaves it to the head right under it: there it is read from the wide list.
      act(() => layout.resize({ followedWidth: 932 }));
      const inList = textOf(`[data-hub-followed-plan="${ALDER.planId}"] [data-hub-followed-state]`);
      await pick('Overview');
      expect([inList, shortSays(ALDER.planId)[1]]).toEqual(['Checked Dec 30 · quiet', 'Checked Dec 30 · quiet']);
    });

    it('a plan that ended keeps its short row, with the server\'s line and no next check', async () => {
      await enter(site, { ...A.boardEnded, counts: { ...A.boardEnded.counts, following: 0 } });
      expect([count(), shortIds(), shortSays(ENDED.planId).slice(1)]).toEqual(['Following 0 of 5', [ENDED.planId], [ENDED.ended]]);
    });
  });

  // The design's wish of Dec 28, 2026: the section shows a plan, and not a closed list.
  describe('one plan is open when the player arrives with none open', () => {
    const stands = (one, code) => ({ ...one, check: { ...one.check, code, day: 'Dec 20' } });

    it('the first in the list, read once; the press that led there keeps the focus, and coming back asks for nothing more', async () => {
      await open(site, A.boardFollowing);
      act(() => tabs()[1].focus());
      await pick('Monitoring');
      expect([opened(), region().dataset.hubMonitor, asked(), document.activeElement === tabs()[1]]).toEqual([[TIDEWATER.planId], 'ready', [TIDEWATER.planId], true]);
      await pick('Plans');
      await pick('Monitoring');
      expect([opened(), asked()]).toEqual([[TIDEWATER.planId], [TIDEWATER.planId]]);
    });

    it('a strained one before the first', async () => {
      await open(site, { ...A.boardFollowing, rows: [stands(TIDEWATER, 'quiet'), stands(ALDER, 'strained'), stands({ ...TIDEWATER, planId: 'plan-third' }, 'strained')] });
      await pick('Monitoring');
      expect([opened(), asked()]).toEqual([[ALDER.planId], [ALDER.planId]]);
    });

    it('through "Open Monitoring" too; and a plan that was asked for is the one that opens', async () => {
      await open(site, A.boardFollowing);
      await pick('Overview');
      await tap(byRole(q('[data-hub-followed-short]'), 'button', M.section.open)[0]);
      expect(opened()).toEqual([TIDEWATER.planId]);
      mounted.unmount();
      forgetHubPlansForTests();
      f.route.calls.length = 0;
      await open(site, { ...A.boardFollowing, rows: [stands(TIDEWATER, 'strained'), ALDER] });
      await pick('Overview');
      await tap(short(ALDER.planId));
      expect([opened(), asked()]).toEqual([[ALDER.planId], [ALDER.planId]]);
    });

    it('none while the section says there is nothing to follow, or still reads', async () => {
      await open(site, A.boardChoose);
      await pick('Monitoring');
      expect([region(), asked()]).toEqual([null, []]);
    });
  });

  it.each([['a pilot player', false], ['the owner of a book', true]])('%s: plans that are read after the Overview was drawn stand in it by the width it has, with their next check on a wide one', async (_, isOwner) => {
    await (isOwner ? openOwner : open)(site, A.empty);
    await pick('Overview');
    layout.state.followedWidth = 932;
    expect([tabOn(), shortIds()]).toEqual(['Overview', []]);
    await comeBack(good(isOwner ? asOwner(A.boardFollowing) : A.boardFollowing));
    expect([shortIds(), all('[data-hub-short-next]').map(wordsOf)]).toEqual([[TIDEWATER.planId, ALDER.planId], ['Next check Tue Jan 5', 'Next check Tue Jan 5']]);
  });

  it('a pilot player who follows none, with a plan that ended: its short row, and the way to Plans under it; that none is followed "yet" is not said', async () => {
    await open(site, { ...A.boardEnded, counts: { ...A.boardEnded.counts, following: 0 } });
    await pick('Overview');
    const doors = () => byRole(q('[data-hub-pilot-followed]'), 'button', PLANS.pilot.openPlans);
    expect([shortIds(), doors().length, textOf('[data-hub-pilot-followed]').includes(PLANS.pilot.noneFollowed)]).toEqual([[ENDED.planId], 1, false]);
    await tap(doors()[0]);
    expect(tabOn()).toBe('Plans');
    // One that is followed has its row, and the way to Monitoring beside the count.
    await comeBack(good(A.boardFollowing));
    await pick('Overview');
    expect([shortIds().length, doors().length]).toEqual([2, 0]);
  });

  it('with none followed the Overviews are as they were: today\'s line and "Open Plans" for a pilot player, nothing over a book', async () => {
    await open(site, A.boardChoose);
    await pick('Overview');
    const place = q('[data-hub-pilot-followed]');
    expect([byRole(place, 'button', PLANS.pilot.openPlans).length, place.textContent.includes(PLANS.pilot.noneFollowed), q('[data-hub-followed-short]')]).toEqual([1, true, null]);
    mounted.unmount();
    forgetHubPlansForTests();
    await openOwner(site, A.boardChoose);
    expect([q('[data-hub-book-overview]') !== null, q('[data-hub-followed-short]')]).toEqual([true, null]);
  });

  it('a plan\'s page left open on Plans gives way to the box, for a new idea asked for in Monitoring', async () => {
    const both = { ...A.boardFollowing, rows: [TIDEWATER, ENDED], counts: { toChoose: 0, following: 1, max: 5 } };
    await open(site, both);
    await pick('Monitoring');
    await shut();
    await tap(row(TIDEWATER.planId));
    await go('idea');
    await tap(button('open'));
    expect(page()).not.toBeNull();
    await pick('Monitoring');
    await tap(row(ENDED.planId));
    await go('check');
    await tap(button('newIdea'));
    expect([page(), document.activeElement === q('[data-hub-plans-words]')]).toEqual([null, true]);
  });

  it('so does the page of a plan to choose, which is still open there', async () => {
    f.route.on.readSession = good(P.free);
    await open(site, { ...A.boardChoose, rows: [...A.boardChoose.rows, ENDED] });
    await tap(row('form-northline'));
    await pick('Monitoring');
    expect(opened()).toEqual([ENDED.planId]);
    await go('check');
    await tap(button('newIdea'));
    expect([page(), document.activeElement === q('[data-hub-plans-words]')]).toEqual([null, true]);
  });

  it('a followed plan\'s page that was left open on Plans is closed as the player comes to Monitoring, where its row is; Plans is for the others again', async () => {
    await open(site, A.boardFollowing);
    await pick('Monitoring');
    await go('idea');
    await tap(button('open'));
    expect([tabOn(), page()?.dataset.hubPlanPage]).toEqual(['Plans', 'followed']);
    // By another section it stays: only its own row takes its place.
    await pick('Setups');
    await pick('Plans');
    expect(page()?.dataset.hubPlanPage).toBe('followed');
    await pick('Monitoring');
    expect(opened()).toEqual([TIDEWATER.planId]);
    await pick('Plans');
    expect([page(), q('[data-hub-plans-words]') !== null]).toEqual([null, true]);
  });

  it('the page of a plan to choose stays open on Plans, and its way back is to the plans', async () => {
    f.route.on.readSession = good(P.free);
    await open(site, { ...A.boardChoose, rows: [...A.boardChoose.rows, TIDEWATER], counts: { ...A.boardChoose.counts, following: 1 } });
    await tap(row('form-northline'));
    expect(page()?.dataset.hubPlanPage).toBe('choose');
    await pick('Monitoring');
    // The list is there, with a plan open in it: this is where a followed plan's page closes.
    expect(opened()).toEqual([TIDEWATER.planId]);
    await pick('Plans');
    expect([page()?.dataset.hubPlanPage, textOf('[data-hub-plan-back]')]).toEqual(['choose', 'Back to plans']);
    await tap('[data-hub-plan-back]');
    expect([page(), tabOn().split(',')[0], document.activeElement === row('form-northline')]).toEqual([null, 'Plans', true]);
  });

  it('the open plan has left the list: as the player comes back another one opens in its place; after the player closed one, none does', async () => {
    const alone = good({ ...A.boardFollowing, rows: [TIDEWATER], counts: { toChoose: 0, following: 1, max: 5 } });
    await open(site, A.boardFollowing);
    await pick('Monitoring');
    await tap(row(ALDER.planId));
    await pick('Setups');
    await comeBack(alone);
    await pick('Monitoring');
    expect([rowIds(), opened(), region()?.dataset.hubMonitor]).toEqual([[TIDEWATER.planId], [TIDEWATER.planId], 'ready']);
    await tap(row(TIDEWATER.planId));
    await pick('Setups');
    await pick('Monitoring');
    expect([rowIds(), opened()]).toEqual([[TIDEWATER.planId], []]);
  });

  describe('a plan followed on Plans a moment ago', () => {
    const NEW = 'form-northline';
    const NEWS = { ...A.boardFollowing, rows: [{ ...TIDEWATER, planId: NEW }], counts: { toChoose: 0, following: 1, max: 5 } };
    const FAILED = refused(500, { error: 'server_error', message: 'Something went wrong with the research. Try again.' });
    /** It is followed from its page, `list` is what the read after that brings, and the player goes to Monitoring, by its name or by Back, or to the Overview. */
    const follow = async (list, leave = () => pick('Monitoring'), to = 'Monitoring') => {
      Object.assign(f.route.on, { readSession: good(P.free), follow: good({ plan: { ...P.followed.plan, planId: NEW } }) });
      await open(site, A.boardChoose);
      await tap(row(NEW));
      f.route.on.list = list;
      await tap('[data-hub-plan-action="follow"]');
      expect(f.route.named('follow')).toHaveLength(1);
      await leave();
      expect(tabOn()).toBe(to);
    };
    const says = () => [q('[data-hub-monitoring-none]'), q('[data-hub-plans-loading]') !== null, q('[data-hub-plans-error]') !== null, rowIds()];

    it('while the list is read again it is loading, and never says that none is followed; then the plan is there, open, and its page is no longer on Plans', async () => {
      const list = held(good(NEWS));
      await follow(list);
      expect(says()).toEqual([null, true, false, []]);
      await list.land();
      expect([says(), opened()]).toEqual([[null, false, false, [NEW]], [NEW]]);
      await pick('Plans');
      expect(page()).toBeNull();
    });

    it('by Back from its page it is the same; then its row is open and has the focus', async () => {
      const list = held(good(NEWS));
      // Its page led to the plans until it was followed, and leads to Monitoring from then on, also before the list is read again.
      await follow(list, async () => { expect(textOf('[data-hub-plan-back]')).toBe('Back to Monitoring'); await tap('[data-hub-plan-back]'); });
      expect(says()).toEqual([null, true, false, []]);
      await list.land();
      expect([says(), opened(), document.activeElement === row(NEW)]).toEqual([[null, false, false, [NEW]], [NEW], true]);
    });

    // Its row is not there yet in the second case: the focus stays on the section's name then, and the row opens as it comes.
    it.each([
      ['after the tab was read again', false],
      ['before the tab was read again', true],
    ])('by Back from its page it is the one that is open, also beside a plan that stands before it: %s', async (_, isEarly) => {
      const two = { ...NEWS, rows: [TIDEWATER, ...NEWS.rows], counts: { toChoose: 0, following: 2, max: 5 } };
      const list = held(good(two));
      Object.assign(f.route.on, { readSession: good(P.free), follow: good({ plan: { ...P.followed.plan, planId: NEW } }) });
      await open(site, { ...A.boardChoose, rows: [...A.boardChoose.rows, TIDEWATER], counts: { ...A.boardChoose.counts, following: 1 } });
      await tap(row(NEW));
      f.route.on.list = list;
      await tap('[data-hub-plan-action="follow"]');
      if (!isEarly) await list.land();
      await tap('[data-hub-plan-back]');
      if (isEarly) await list.land();
      expect([tabOn(), rowIds(), opened(), document.activeElement === row(NEW)]).toEqual(['Monitoring', [TIDEWATER.planId, NEW], [NEW], !isEarly]);
    });

    it('when that read fails, the line that says so stands there alone', async () => {
      await follow(FAILED);
      expect(says()).toEqual([null, false, true, []]);
    });

    it('also when they left its page before the answer to Follow was there; until then it is not followed', async () => {
      const [saved, list] = [held(good({ plan: { ...P.followed.plan, planId: NEW } })), held(good(NEWS))];
      Object.assign(f.route.on, { readSession: good(P.free), follow: saved });
      await open(site, A.boardChoose);
      await tap(row(NEW));
      await tap('[data-hub-plan-action="follow"]');
      await tap('[data-hub-plan-back]');
      await pick('Monitoring');
      expect([q('[data-hub-monitoring-none]') !== null, page()]).toEqual([true, null]);
      f.route.on.list = list;
      await saved.land();
      expect(says()).toEqual([null, true, false, []]);
      await list.land();
      expect([says(), opened()]).toEqual([[null, false, false, [NEW]], [NEW]]);
    });

    it('a read that was on its way when it was followed is without it: it is loading until the next one', async () => {
      const [before, after] = [held(good(A.boardChoose)), held(good(NEWS))];
      Object.assign(f.route.on, { readSession: good(P.free), follow: good({ plan: { ...P.followed.plan, planId: NEW } }) });
      await open(site, A.boardChoose);
      await tap(row(NEW));
      await comeBack(before);
      f.route.on.list = after;
      await tap('[data-hub-plan-action="follow"]');
      await pick('Monitoring');
      await before.land();
      expect(says()).toEqual([null, true, false, []]);
      await after.land();
      expect(says()).toEqual([null, false, false, [NEW]]);
    });

    it('a pilot player\'s Overview has the way to Plans alone until its row is there: never that none is followed', async () => {
      const place = () => [textOf('[data-hub-pilot-followed]'), shortIds()];
      const list = held(good(NEWS));
      await follow(list, () => pick('Overview'), 'Overview');
      expect(place()).toEqual([PLANS.pilot.openPlans, []]);
      await list.land();
      expect([shortIds(), place()[0].includes(PLANS.pilot.openPlans)]).toEqual([[NEW], false]);
    });

    it('it has the same when the read of that row failed', async () => {
      await follow(FAILED, () => pick('Overview'), 'Overview');
      expect([textOf('[data-hub-pilot-followed]'), shortIds()]).toEqual([PLANS.pilot.openPlans, []]);
    });

    it('a plan that was only looked at is none', async () => {
      f.route.on.readSession = good(P.free);
      await open(site, A.boardChoose);
      await tap(row(NEW));
      await pick('Monitoring');
      expect([q('[data-hub-monitoring-none]') !== null, q('[data-hub-plans-loading]')]).toEqual([true, null]);
    });
  });

  it('what was asked for in Monitoring takes the focus once: coming back to Plans later moves nothing', async () => {
    await open(site, A.boardFollowing);
    await pick('Monitoring');
    await shut();
    await tap(row(TIDEWATER.planId));
    await go('idea');
    await tap(button('open'));
    expect(document.activeElement).toBe(page());
    await pick('Setups');
    act(() => tabs()[2].focus());
    await pick('Plans');
    expect([page() !== null, document.activeElement]).toEqual([true, tabs()[2]]);
  });

  it('over a book the short rows stand after the positions and before the games', async () => {
    await openOwner(site, A.boardFollowing);
    const [table, list, under] = ['[data-ib="pos-table"], [data-ib="positions"]', '[data-hub-followed-short]', '[data-hub-book-under]'].map((sel) => q(`[data-hub-book-overview] :is(${sel})`));
    expect([table, list, under].every(Boolean)).toBe(true);
    expect([table.compareDocumentPosition(list), list.compareDocumentPosition(under)].map((at) => Boolean(at & Node.DOCUMENT_POSITION_FOLLOWING))).toEqual([true, true]);
  });

  it('someone the five are not for, and the switch off: the Overview over a book as it was, and nothing asked', async () => {
    f.route.on.book = { book: BOOK };
    f.route.on.list = refused(404, { error: 'not_found' });
    mounted = await openHub(CommandCenterHub, site, layout);
    const drawn = () => { const clone = q('[data-hub-book-overview]').cloneNode(true); return clone.innerHTML.replace(/_r_\w+_|«r\w+»/g, '#'); };
    expect(q('[data-hub-followed-short]')).toBeNull();
    const notFor = drawn();
    mounted.unmount();
    forgetHubPlansForTests();
    await forgetBook();
    f.form = 'off';
    const before = f.route.calls.length;
    mounted = await openHub(CommandCenterHub, site, layout);
    await settle();
    expect([q('[data-hub-followed-short]'), f.route.calls.length - before, drawn() === notFor]).toEqual([null, 0, true]);
  });
});
