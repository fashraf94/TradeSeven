// @vitest-environment jsdom
//
// src/components/CommandCenter/CommandCenterHub.guideOff.jsdom.test.jsx
//
// The onboarding guide with its switch OFF, in the connected hub at both sites: the Plans tab is as it was. Nothing of the guide is drawn,
// nothing of it is read from the browser or kept there, and a start says nothing about a thought. That the off arms are the tab's own code to
// the letter is portfolioHub.flagOffBundle.test.js's; the tab itself is every other Plans suite's, which all run with the shipped switch.

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const f = vi.hoisted(() => ({ reads: null, route: null }));
vi.mock('../../config/onboardingGuideFlags', () => ({ ONBOARDING_GUIDE_ENABLED: false }));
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
import { forgetHubPlansForTests } from '../../hooks/useHubPlans';
import { forgetRunLoopForTests } from '../../hooks/hubPlansRun';
import { DONE_THREE, FIRST, afterFollow, planOf } from './__fixtures__/guideKit';
import { pictures as PICTURES } from './__fixtures__/planPageAnswers.json';
import { PLANS_ANSWERS as A, PLANS_PAGES as P } from './__fixtures__/plansFixtures';
import { NOW, SITES, good, openHub, panel, plansRoute, q, readsOf, refused, tap, type } from './__fixtures__/plansHubKit';
import { injectTokens, installFakeLayout, mountFakeBottomNav } from './__fixtures__/hubTestKit';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let layout;
let mounted;
let removeNav;
let removeTokens;
let kept;
beforeAll(() => { removeTokens = injectTokens(); f.route = plansRoute(); });
afterAll(() => removeTokens());
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  localStorage.clear();
  sessionStorage.clear();
  forgetHubPlansForTests();
  forgetRunLoopForTests();
  f.reads = readsOf();
  f.route.reset();
  layout = installFakeLayout();
  removeNav = mountFakeBottomNav();
  kept = [];
  for (const call of ['getItem', 'setItem']) {
    const real = Storage.prototype[call];
    vi.spyOn(Storage.prototype, call).mockImplementation(function touched(...args) { kept.push(args[0]); return real.apply(this, args); });
  }
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () => ({ ok: false, status: 404, json: async () => ({}) }));
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  mounted?.unmount();
  removeNav();
  layout.restore();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const open = async (site, view) => { f.route.on.list = good(view); mounted = await openHub(CommandCenterHub, site, layout); };

describe.each(SITES)('the switch off, at the %s site', (site) => {
  it('draws today\'s card, box and run, and nothing of the guide; no mark is read or kept', async () => {
    for (const [name, sel] of [['noticeDue', '[data-hub-plans-notice-card]'], ['empty', '[data-hub-plans-box]'], ['runFind', '[data-hub-plans-run]'], ['runDone', '[data-hub-plans-run]'], ['boardChoose', '[data-hub-plan-row]']]) {
      await open(site, A[name]);
      expect(q(sel), name).not.toBeNull();
      expect(panel().outerHTML, name).not.toContain('data-hub-guide');
      mounted.unmount();
      forgetHubPlansForTests();
      forgetRunLoopForTests();
    }
    mounted = null;
    expect(kept.length, 'the hub keeps other things, so the spy hears it').toBeGreaterThan(0);
    expect(kept.filter((key) => String(key).startsWith('cc.guide'))).toEqual([]);
  });

  it('a plan\'s page, its pattern and its Follow are the tab\'s own: no pointer, nothing over the page after the Follow, no mark', async () => {
    f.route.on.readSession = good(P.researched);
    f.route.on.readChart = good({ picture: PICTURES.D1, code: null });
    await open(site, DONE_THREE);
    const page = () => q('[data-hub-plan-page]')?.dataset.hubPlanPage;
    await tap(`[data-hub-plan-row="${FIRST}"]`);
    expect([page(), q('[data-hub-plan-price-chart]') !== null]).toEqual(['choose', true]);
    expect(panel().outerHTML).not.toContain('data-hub-guide');
    f.route.on.follow = planOf(FIRST);
    f.route.on.list = good(afterFollow(DONE_THREE));
    await tap('[data-hub-plan-action="follow"]');
    expect(page()).toBe('followed');
    expect(panel().outerHTML).not.toContain('data-hub-guide');
    expect(kept.filter((key) => String(key).startsWith('cc.guide'))).toEqual([]);
  });

  it('a start sends the words alone, as before', async () => {
    f.route.on.start = refused(500, { error: 'server_error', message: 'No.' });
    await open(site, A.empty);
    await type('power for data centers');
    await tap('[data-hub-plans-find]');
    const [{ body }] = f.route.named('start');
    expect(Object.hasOwn(body, 'startedFrom')).toBe(false);
  });
});
