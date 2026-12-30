// @vitest-environment jsdom
//
// src/components/CommandCenter/CommandCenterHub.guideNamed.jsdom.test.jsx
//
// The onboarding guide with its switch on, for a direction that came to no plan: THE COMPANIES ITS RESEARCH FOUND (the go of Dec 29, 2026, its
// section 1, point 2: "the guide's own direction screen, the company in its box, the focus there, and beside it the thought the last run began with. A run
// without such a thought shows the names as plain text"), in the connected hub at both sites. Which line the strip says is worked out in
// hub/guideModel.test.js; here it is read off the page. With the guide off: CommandCenterHub.plansNamed.jsdom.test.jsx.

import React, { act } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const f = vi.hoisted(() => ({ reduced: true, reads: null, route: null }));
/**
 * Every frame of the page, held while a row looks at a movement that is not over. It stands there before anything is loaded: framer-motion takes
 * the browser's function as it is loaded, so a spy that came later would not hold its frames.
 */
const frames = vi.hoisted(() => {
  const [next, cancel] = [globalThis.requestAnimationFrame, globalThis.cancelAnimationFrame];
  const real = new Map();
  const gate = { kept: null, n: 0 };
  gate.hold = () => { gate.kept ??= new Map(); };
  gate.let = () => { const kept = gate.kept ?? []; gate.kept = null; for (const [id, run] of kept) real.set(id, next(run)); };
  globalThis.requestAnimationFrame = (run) => { if (gate.kept === null) return next(run); gate.n -= 1; gate.kept.set(gate.n, run); return gate.n; };
  globalThis.cancelAnimationFrame = (id) => { if (gate.kept?.delete(id) !== true) cancel(real.get(id) ?? id); };
  return gate;
});
vi.mock('../../config/onboardingGuideFlags', () => ({ ONBOARDING_GUIDE_ENABLED: true }));
vi.mock('../../config/commandCenterPortfolioFlags', () => ({ COMMAND_CENTER_PORTFOLIO_HUB_ENABLED: true }));
vi.mock('../../config/practiceFieldScreenFlags', () => ({ PRACTICE_FIELD_SCREEN_ENABLED: true }));
vi.mock('../../config/sharedResearchFlags', () => ({ SHARED_RESEARCH_MODE: 'off', SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']), SHARED_RESEARCH_FORM_MODE: 'allowlist' }));
vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal()), useReducedMotion: () => f.reduced }));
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
import useIdeaBook from '../PracticeField/useIdeaBook';
import { SAME_TAP_MS, forgetHubPlansForTests } from '../../hooks/useHubPlans';
import { forgetRunLoopForTests } from '../../hooks/hubPlansRun';
import { PLANS_ANSWERS as A } from './__fixtures__/plansFixtures';
import { NEVER, NOW, SITES, all, good, openHub, plansRoute, q, readsOf, refused, settle, tap, textOf } from './__fixtures__/plansHubKit';
import { DONE_FOUND, FROM_X, RUNNING, WORDS, forgetBook, line, link, place, skip, strip, typeIn } from './__fixtures__/guideKit';
import { injectTokens, installFakeLayout, mountFakeBottomNav, press } from './__fixtures__/hubTestKit';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
// The whole hub is mounted in every row, and more than once in some.
vi.setConfig({ testTimeout: 30_000 });

let layout;
let mounted;
let removeNav;
let removeTokens;
let errorSpy;
let scrolls;
/** What the browser's own clock says. It moves only when a row moves it, so on a busy machine too a press right after a tap is the second half of a double one. */
let clock;
beforeAll(() => { removeTokens = injectTokens(); f.route = plansRoute(); });
afterAll(() => removeTokens());
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  await forgetBook(f.route, useIdeaBook);
  sessionStorage.clear();
  localStorage.clear();
  forgetHubPlansForTests();
  forgetRunLoopForTests();
  Object.assign(f, { reduced: true, reads: readsOf() });
  f.route.reset();
  mounted = null;
  clock = 1_000;
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
  scrolls = [];
  Element.prototype.scrollIntoView = function scrollIntoView(how) { scrolls.push([this, how]); };
  layout = installFakeLayout();
  removeNav = mountFakeBottomNav();
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () => ({ ok: false, status: 404, json: async () => ({}) }));
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  const thrown = errorSpy.mock.calls.map((c) => String(c[0])).filter((m) => /TypeError|error occurred|Cannot read|same key|Cannot update a component/.test(m));
  mounted?.unmount();
  frames.let();
  removeNav();
  layout.restore();
  delete Element.prototype.scrollIntoView;
  vi.restoreAllMocks();
  vi.useRealTimers();
  expect(thrown).toEqual([]);
});

const open = async (site, view) => { if (view) f.route.on.list = good(view); mounted = await openHub(CommandCenterHub, site, layout); };
const names = () => all('[data-hub-plans-name]').map((el) => el.dataset.hubPlansName);
const asText = () => all('[data-hub-plans-named="text"] li').map((el) => el.textContent);
const name = (symbol) => q(`[data-hub-plans-name="${symbol}"]`);
const run = () => q('[data-hub-plans-run]');
const box = () => q('[data-hub-guide-direction-words]');
const thought = () => textOf('[data-hub-guide-said]');
const starts = () => f.route.named('start').map((c) => c.body);
/** Pressed as a keyboard or a mouse does it: the button has the focus as it is pressed. */
const go = async (el) => { act(() => el.focus()); await tap(el); };
const SEVERAL = A.runFound.run.message;
const TEXTS = ['DAL Delta Air Lines', 'KO Coca-Cola', 'LUV Southwest Airlines'];
// The founder's yes of Dec 29, 2026, letter for letter.
const TRY_ONE = 'No plan this time. That happens, and it is better than a weak plan. Try a company the research found, or another direction.';
const TRY_ANOTHER = 'No plan this time. That happens, and it is better than a weak plan. Try another direction.';
const TOMORROW = 'No plan this time. That happens, and it is better than a weak plan. You can give another direction tomorrow.';
const found = (over = {}, more = {}) => ({ ...DONE_FOUND, ...more, run: { ...DONE_FOUND.run, ...over } });

describe.each(SITES)('no plan, and companies found, in the guide at the %s site', (site) => {
  it.each([
    ['the run began with a thought', found(), TRY_ONE, true],
    ['the run began without one', found({ startedFrom: null }), TRY_ANOTHER, false],
    ['both of today\'s used', found({}, { runs: { usedToday: 2, perDay: 2 } }), TOMORROW, false],
    ['the month used up', found({}, { blocked: A.monthUsed.blocked }), '', false],
    ['a first look that was not trusted', found({ ending: 'first_look_failed' }), '', true],
  ])('%s: the strip sends the player to the companies only where they are buttons', async (_what, view, says, buttons) => {
    await open(site, view);
    expect([strip(), line()]).toEqual(['2', says]);
    expect([names(), asText()]).toEqual(buttons ? [['DAL', 'KO', 'LUV'], []] : [[], TEXTS]);
    expect(textOf('[data-hub-plans-run-result]')).toBe(SEVERAL);
  });

  it('older plans to choose from: the plans are what the strip speaks of, and the companies are plain text', async () => {
    await open(site, found({}, { rows: A.boardChoose.rows, counts: A.boardChoose.counts }));
    expect([strip(), names(), asText()]).toEqual(['4', [], TEXTS]);
    expect(line()).not.toContain('No plan this time.');
  });

  it.each([['DAL', 'Delta Air Lines Inc'], ['KO', 'KO']])('a tap on %s: the direction\'s own screen, "%s" in its box, the focus there, and the thought the run began with beside it; nothing is sent', async (symbol, text) => {
    await open(site, found());
    const before = f.route.calls.length;
    await go(name(symbol));
    expect([thought(), box().value, document.activeElement === box(), run()]).toEqual([WORDS, text, true, null]);
    // what is typed next goes after the company, not before its first letter
    expect([box().selectionStart, box().selectionEnd]).toEqual([text.length, text.length]);
    // the box itself is brought into sight, on a phone too, where it stands under the thought and the agent
    expect(scrolls.map(([el, how]) => [el === box(), how])).toEqual([[true, { block: 'center' }]]);
    clock += 60_000;
    await settle();
    expect(f.route.calls).toHaveLength(before);
  });

  it('then "Find plans": one start, with the company\'s text and the thought beside it', async () => {
    f.route.on.start = NEVER;
    await open(site, found());
    await go(name('KO'));
    clock += SAME_TAP_MS;
    await tap('[data-hub-guide-find]');
    expect(starts()).toEqual([{ action: 'run', op: 'start', requestId: expect.any(String), text: 'KO', startedFrom: FROM_X }]);
  });

  it('a double press, whose second half lands on "Find plans", and Enter still held down from the tap: nothing is sent; Enter pressed anew sends', async () => {
    f.route.on.start = NEVER;
    await open(site, found());
    await go(name('DAL'));
    await tap('[data-hub-guide-find]');
    expect(starts()).toEqual([]);
    for (let i = 0; i < 40; i += 1) {
      clock += 50;
      press(box(), 'Enter', { repeat: true });
    }
    await settle();
    expect([starts(), box().value]).toEqual([[], 'Delta Air Lines Inc']);
    press(box(), 'Enter');
    await settle();
    expect(starts().map((s) => s.text)).toEqual(['Delta Air Lines Inc']);
  });

  it('the second half of a double press brings back nothing that was said of an earlier start, made with another thought', async () => {
    f.route.on.start = refused(409, { error: 'busy_elsewhere', message: 'Not right now.' });
    await open(site, found());
    await tap(place('news'));
    await typeIn('[data-hub-guide-words]', 'Fares are rising');
    await tap('[data-hub-guide-words-go]');
    await typeIn('[data-hub-guide-direction-words]', 'Airlines');
    await tap('[data-hub-guide-find]');
    const said = () => q('[data-hub-plans-start-error]')?.textContent ?? null;
    expect([starts().length, said()]).toEqual([1, 'Not right now.']);
    await tap(link('Back'));
    await tap(link('Back'));
    // over the places too, where every way back leads
    expect(said()).toBe('Not right now.');
    await go(name('KO'));
    expect([box().value, said()]).toEqual(['KO', null]);
    await tap('[data-hub-guide-find]');
    expect([starts().length, said()]).toEqual([1, null]);
    await tap(link('Back'));
    await tap(link('Back'));
    expect(said()).toBe('Not right now.');
    // a press of its own is a start, and what comes of that one is said here
    await go(name('KO'));
    clock += SAME_TAP_MS;
    await tap('[data-hub-guide-find]');
    expect([starts().map((s) => s.text), said()]).toEqual([['Airlines', 'KO'], 'Not right now.']);
  });

  it('with motion on, the box is there at once and never waits its turn: the focus is in it', async () => {
    f.reduced = false;
    await open(site, found());
    frames.hold();
    await go(name('DAL'));
    expect(all('[data-hub-guide-arrives]').map((el) => el.dataset.hubGuideArrives)).toEqual(['here', 'here', 'here']);
    expect(document.activeElement).toBe(box());
  });

  it('"Back" is the thought, as it was, and then the places, where the companies are buttons still', async () => {
    await open(site, found());
    await go(name('DAL'));
    await tap(link('Back'));
    expect([q('[data-hub-guide-words]').value, box()]).toEqual([WORDS, null]);
    await tap(link('Back'));
    expect([names(), line(), document.activeElement === place('x')]).toEqual([['DAL', 'KO', 'LUV'], TRY_ONE, true]);
    // another company takes the first one's place in the box
    await go(name('LUV'));
    expect([thought(), box().value]).toEqual([WORDS, 'Southwest Airlines Company']);
  });

  it('a thought in the player\'s own words comes back beside the box the same way, and "Back" is the places', async () => {
    const own = { place: 'own_words', thought: 'Planes are full again' };
    await open(site, found({ startedFrom: own }));
    await go(name('KO'));
    expect([thought(), box().value, document.activeElement === box()]).toEqual([own.thought, 'KO', true]);
    await tap(link('Back'));
    expect([names(), q('[data-hub-guide-screen]')]).toEqual([['DAL', 'KO', 'LUV'], null]);
    clock += SAME_TAP_MS;
    f.route.on.start = NEVER;
    await go(name('KO'));
    clock += SAME_TAP_MS;
    await tap('[data-hub-guide-find]');
    expect(starts().map((s) => s.startedFrom)).toEqual([own]);
  });

  it('what was typed about another place stays; at the run\'s own place, the thought the run began with is there again', async () => {
    await open(site, found());
    for (const [code, words] of [['news', 'Fares are rising'], ['x', 'Something newer']]) {
      await tap(place(code));
      await typeIn('[data-hub-guide-words]', words);
      await tap(link('Back'));
    }
    await go(name('DAL'));
    expect(thought()).toBe(WORDS);
    await tap(link('Back'));
    await tap(link('Back'));
    await tap(place('news'));
    expect(q('[data-hub-guide-words]').value).toBe('Fares are rising');
  });

  it('a run that ends so while the example is open: the small run says the line and names nobody; back at the places they are buttons', async () => {
    f.reads.agent.agent.archetype = 'momentum_chaser';
    let land;
    f.route.on.advance = () => { f.route.on.advance = NEVER; return new Promise((resolve) => { land = resolve; }); };
    await open(site, RUNNING);
    await go(q('[data-hub-guide-takes="example"]'));
    expect(q('[data-hub-guide-example="wait"]')).not.toBeNull();
    const ended = found({ movedAt: '2026-12-22T15:03:00.000Z' });
    f.route.on.list = good(ended);
    land(good({ run: ended.run }));
    await settle();
    await settle();
    expect([textOf('[data-hub-guide-run-says]'), names(), asText(), q('[data-hub-guide-run]').textContent.includes('Coca-Cola')]).toEqual([SEVERAL, [], [], false]);
    await tap('[data-hub-guide-example-close]');
    expect([strip(), line(), names()]).toEqual(['2', TRY_ONE, ['DAL', 'KO', 'LUV']]);
  });

  it('the guide skipped: today\'s box and today\'s buttons, and a start from there says nothing of a thought', async () => {
    f.route.on.start = NEVER;
    await open(site, found());
    await tap(skip());
    expect([strip(), names()]).toEqual([null, ['DAL', 'KO', 'LUV']]);
    await go(name('DAL'));
    expect([q('[data-hub-plans-words]').value, document.activeElement === q('[data-hub-plans-words]')]).toEqual(['Delta Air Lines Inc', true]);
    clock += SAME_TAP_MS;
    await tap('[data-hub-plans-find]');
    expect(starts().map((s) => [s.text, 'startedFrom' in s])).toEqual([['Delta Air Lines Inc', false]]);
  });
});
