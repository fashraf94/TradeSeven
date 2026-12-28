// @vitest-environment jsdom
//
// src/components/CommandCenter/CommandCenterHub.planChart.jsdom.test.jsx
//
// The plan page, session 2 (the go of 23 Dec 2026, 3.5) — THE CHART'S ONE REQUEST, IN THE CONNECTED HUB at both sites: a row pressed on the
// board, the real page, the real service, and what is on screen for each answer of the server's. What the chart draws from an answer is
// PlanPage.chart.jsdom.test.jsx's; how the hook keeps it is useHubPlans.jsdom.test.jsx's.

import { act } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const f = vi.hoisted(() => ({ reads: null, route: null }));
vi.mock('../../config/commandCenterPortfolioFlags', () => ({ COMMAND_CENTER_PORTFOLIO_HUB_ENABLED: true }));
vi.mock('../../config/practiceFieldScreenFlags', () => ({ PRACTICE_FIELD_SCREEN_ENABLED: true }));
vi.mock('../../config/sharedResearchFlags', () => ({ SHARED_RESEARCH_MODE: 'off', SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']), SHARED_RESEARCH_FORM_MODE: 'allowlist' }));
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
import { forgetHubPlansForTests } from '../../hooks/useHubPlans';
import { forgetRunLoopForTests } from '../../hooks/hubPlansRun';
import { pictures as PICTURES, refusals as REFUSALS } from './__fixtures__/planPageAnswers.json';
import { PLANS_ANSWERS as A, PLANS_PAGES as P } from './__fixtures__/plansFixtures';
import { CUT, NOW, SITES, all, good, held, openFollowed, openHub, plansRoute, q, readsOf, refused, settle, tap, textOf } from './__fixtures__/plansHubKit';
import { injectTokens, installFakeLayout, mountFakeBottomNav } from './__fixtures__/hubTestKit';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const WORDS = PLANS.chart;

let layout;
let mounted;
let removeNav;
let removeTokens;
let errorSpy;
beforeAll(() => { removeTokens = injectTokens(); f.route = plansRoute(); });
afterAll(() => removeTokens());
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  sessionStorage.clear();
  forgetHubPlansForTests();
  forgetRunLoopForTests();
  f.reads = readsOf();
  f.route.reset({ list: good(A.boardBoth), readSession: good(P.free), readPlan: (body) => good({ plan: { ...P.followed.plan, planId: body.planId } }) });
  mounted = null;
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

const open = async (site) => { mounted = await openHub(CommandCenterHub, site, layout); };
const openRow = (id) => tap(`[data-hub-plan-row="${id}"]`);
const half = (name) => tap(`[data-hub-plans-choice="half:${name}"]`);
const asked = () => f.route.named('readChart').map((call) => call.url);
const urlOf = (id) => `/api/forge/shared-research?picture=${id}`;
const stage = () => q('[data-hub-plan-stage]').dataset.hubPlanStage;
const line = () => textOf('[data-hub-plan-card] [data-hub-plan-line]');
const words = () => q('[data-hub-plan-page]').textContent;
const T1 = good({ picture: PICTURES.T1, code: null });
/** The page is whole: the plan's own facts and its control are there whatever became of the chart. */
const whole = () => { expect([q('[data-hub-plan-part="wrongIf"]') !== null, q('[data-hub-plan-action]').disabled, textOf('[data-hub-plan-page] [data-hub-plans-nothing-bought]')]).toEqual([true, false, PLANS.nothingBought]); };

// The whole hub is mounted in every row, and more than once in some.
vi.setConfig({ testTimeout: 30_000 });

describe.each(SITES)('a plan\'s chart in the hub, %s', (site) => {
  it('none is asked for on the board; one is as a page opens, by that plan\'s id, for a plan to choose and for one that is followed', async () => {
    f.route.on.readChart = T1;
    await open(site);
    expect(asked()).toEqual([]);
    await openRow('form-northline');
    expect([asked(), stage(), textOf('[data-hub-plan-tile="target"]')]).toEqual([[urlOf('form-northline')], 'rest', expect.stringContaining(PICTURES.T1.levels.target.text)]);
    whole();
    await tap('[data-hub-plan-back]');
    await half('followed');
    await openFollowed('plan-tidewater');
    expect([asked(), stage()]).toEqual([[urlOf('form-northline'), urlOf('plan-tidewater')], 'rest']);
    whole();
  });

  it('while it is on its way the page is whole beside its line; then the chart comes, and the pattern plays', async () => {
    const chart = held(T1);
    f.route.on.readChart = chart;
    await open(site);
    await openRow('form-northline');
    expect([stage(), textOf('[data-hub-plan-card]')]).toEqual(['loading', WORDS.loading]);
    whole();
    await chart.land();
    expect(stage()).toBe('rest');
    await tap('[data-hub-plan-play]');
    expect([stage(), all('[data-hub-plan-candle]').length]).toEqual(['play', 60]);
  });

  it('it failed: its line and "Try again", which asks for the chart alone', async () => {
    f.route.on.readChart = CUT;
    await open(site);
    await openRow('form-northline');
    expect([stage(), textOf('[data-hub-plan-card]')]).toEqual(['error', `${WORDS.failed}${PLANS.retry}`]);
    whole();
    // A broken answer is a failure too, never half a chart.
    f.route.on.readChart = good({ picture: { ...PICTURES.T1, averages: [] }, code: null });
    await tap('[data-hub-plan-card] button');
    expect(stage()).toBe('error');
    f.route.on.readChart = T1;
    await tap('[data-hub-plan-card] button');
    expect([stage(), asked().length, f.route.named('readSession').length]).toEqual(['rest', 3, 1]);
  });

  it.each(Object.keys(REFUSALS).filter((code) => code !== 'off'))('the server refuses it (%s): the approved line, no code, and the page as it is', async (code) => {
    f.route.on.readChart = good(REFUSALS[code]);
    await open(site);
    await openRow('form-northline');
    expect([stage(), line()]).toEqual(['words', WORDS.none[code]]);
    expect(words()).not.toContain(code);
    whole();
  });

  it('there is none for this plan: the reason\'s own line', async () => {
    const name = Object.keys(PICTURES).find((key) => PICTURES[key].reason === 'too_little_history');
    f.route.on.readChart = good({ picture: PICTURES[name], code: null });
    await open(site);
    await openRow('form-northline');
    expect([stage(), line()]).toEqual(['words', WORDS.none.too_little_history]);
    whole();
  });

  it('switched off: not a word about a chart, and no page asks again', async () => {
    await open(site);
    await openRow('form-northline');
    expect([stage(), q('[data-hub-plan-card]'), asked().length]).toEqual(['none', null, 1]);
    whole();
    await tap('[data-hub-plan-back]');
    await openRow('form-coppervale');
    expect([stage(), asked().length]).toEqual(['none', 1]);
    expect(words()).not.toMatch(/chart/i);
  });

  it('Follow keeps the chart that is there, and asks for none', async () => {
    Object.assign(f.route.on, { readChart: T1, follow: good({ plan: { ...P.followed.plan, planId: 'form-northline' } }) });
    await open(site);
    await openRow('form-northline');
    const drawn = q('[data-hub-plan-price-chart]');
    await tap('[data-hub-plan-action="follow"]');
    expect([q('[data-hub-plan-page]').dataset.hubPlanPage, q('[data-hub-plan-price-chart]') === drawn, asked().length]).toEqual(['followed', true, 1]);
  });

  it('a plan that has ended has no chart and asks for none', async () => {
    f.route.on.list = good(A.boardEnded);
    f.route.on.readChart = T1;
    await open(site);
    await openFollowed('plan-alder');
    expect([textOf('[data-hub-plan-ended]'), stage(), asked()]).toEqual(['You stopped following it on Dec 20', 'none', []]);
  });

  it('an answer for the page before never fills the one that is open; and one that lands after Back opens nothing', async () => {
    const [first, second] = [held(T1), held(good({ picture: PICTURES.D1, code: null }))];
    f.route.on.readChart = (body, { url }) => (url === urlOf('form-northline') ? first() : second());
    await open(site);
    await openRow('form-northline');
    await tap('[data-hub-plan-back]');
    await openRow('form-coppervale');
    await first.land();
    expect(stage()).toBe('loading');
    await tap('[data-hub-plan-back]');
    await second.land();
    expect([q('[data-hub-plan-page]'), q('[data-hub-plans-board]') !== null]).toEqual([null, true]);
  });

  it('a return to the app reads the tab again and leaves the chart alone', async () => {
    f.route.on.readChart = T1;
    await open(site);
    await openRow('form-northline');
    act(() => { vi.setSystemTime(NOW + 3_600_000); window.dispatchEvent(new Event('focus')); });
    await settle();
    expect([f.route.named('list').length, asked().length, stage()]).toEqual([2, 1, 'rest']);
  });

  it('the gate shuts while a page is open: the tab goes with it', async () => {
    f.route.on.readChart = refused(404, { error: 'disabled' });
    await open(site);
    await openRow('form-northline');
    expect([q('[data-hub-plan-page]'), q('[data-hub-plans-board]')]).toEqual([null, null]);
  });
});
