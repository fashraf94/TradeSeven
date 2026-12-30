// @vitest-environment jsdom
//
// src/components/CommandCenter/CommandCenterHub.plansNamed.jsdom.test.jsx
//
// The Plans tab, a direction that came to no plan: THE COMPANIES ITS RESEARCH FOUND (the build page and the go of Dec 29, 2026), in the connected hub
// at both sites. The line and the companies are the server's; here is what a player reads and hears, what a tap does and what it must never do:
// "It starts nothing and costs nothing. The player presses the box's own button." With the onboarding guide on: CommandCenterHub.guideNamed.jsdom.test.jsx.
// The kit answers as the server does (plansFixtures.js, held to the server's own function in plansFixtures.test.js).

import React, { act } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const f = vi.hoisted(() => ({ reduced: true, reads: null, route: null }));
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
import { PLANS_HUB_COPY as PLANS } from './hub/hubCopy';
import { SAME_TAP_MS, forgetHubPlansForTests } from '../../hooks/useHubPlans';
import { forgetRunLoopForTests } from '../../hooks/hubPlansRun';
import { PLANS_ANSWERS as A } from './__fixtures__/plansFixtures';
import { CUT, NEVER, NOW, SITES, all, good, holesIn, openHub, panel, pickSection, plansRoute, q, readsOf, refused, settle, tap, textOf, type } from './__fixtures__/plansHubKit';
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
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  sessionStorage.clear();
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
  removeNav();
  layout.restore();
  delete Element.prototype.scrollIntoView;
  vi.restoreAllMocks();
  vi.useRealTimers();
  expect(thrown).toEqual([]);
});

const open = async (site, view) => { if (view) f.route.on.list = good(view); mounted = await openHub(CommandCenterHub, site, layout); };
/** The app opened again, from nothing. */
const openAnew = async (site, view) => {
  mounted.unmount();
  forgetHubPlansForTests();
  forgetRunLoopForTests();
  await open(site, view);
};
const field = () => q('[data-hub-plans-words]');
const find = () => q('[data-hub-plans-find]');
const run = () => q('[data-hub-plans-run]');
const names = () => all('[data-hub-plans-name]');
const name = (symbol) => q(`[data-hub-plans-name="${symbol}"]`);
const calls = () => f.route.calls.map((c) => c.name);
const starts = () => f.route.named('start').map((c) => c.body);
/** Pressed as a keyboard or a mouse does it: the button has the focus as it is pressed. */
const go = async (el) => { act(() => el.focus()); await tap(el); };
/** The tab is read again, as on a return to the app, and says `view` now. */
const readsNow = async (view) => {
  f.route.on.list = good(view);
  vi.setSystemTime(Date.now() + 60_000);
  act(() => { window.dispatchEvent(new Event('focus')); });
  await settle();
};
const SEVERAL = 'The research found companies in this direction, but did not make a plan for any of them.';
const ONE = 'The research found a company in this direction, but did not make a plan for it.';
const PICK = 'Pick one to make it your next direction.';
const PICK_ONE = 'You can make it your next direction.';

describe.each(SITES)('the companies a direction\'s research found, %s', (site) => {
  it('several: the line, the line over the buttons, and each company as the plan rows say it, in the server\'s order; nothing else', async () => {
    await open(site, A.runFound);
    expect([textOf('[data-hub-plans-run-result]'), names().map((el) => el.textContent), names().map((el) => el.disabled)]).toEqual([SEVERAL, ['DAL Delta Air Lines', 'KO Coca-Cola', 'LUV Southwest Airlines'], [false, false, false]]);
    expect(run().textContent).toBe(`${SEVERAL}${PICK}DAL Delta Air LinesKO Coca-ColaLUV Southwest Airlines`);
    // a finger's height, as the offered directions have it
    expect(names().map((el) => [el.type, el.tabIndex, el.style.minHeight])).toEqual(Array(3).fill(['button', 0, '44px']));
  });

  it('for a screen reader: a group named by the line over the buttons, each button by what stands on it and the whole listed name; what is read out as it comes is the line alone', async () => {
    await open(site, A.runFound);
    const group = q('[role="group"][data-hub-plans-named="buttons"]');
    expect(document.getElementById(group.getAttribute('aria-labelledby') ?? 'none')?.textContent).toBe(PICK);
    expect(names().map((el) => el.getAttribute('aria-label'))).toEqual(['DAL Delta Air Lines Inc', 'KO Coca-Cola, The Coca-Cola Company', 'LUV Southwest Airlines Company']);
    // spoken to by its words, a button answers: they are in what it is called
    for (const el of names()) expect(el.getAttribute('aria-label')).toContain(el.textContent);
    expect(all('[role="status"]').filter((el) => el.contains(names()[0]))).toEqual([]);
    expect(q('[data-hub-plans-run-result]').getAttribute('role')).toBe('status');
  });

  it('a company whose short name is its ticker is said once, and one that begins with an article is found by the words on it', async () => {
    const named = [{ symbol: 'CSX', name: 'CSX Corporation', write: 'CSX Corporation' }, { symbol: 'HD', name: 'The Home Depot Inc', write: 'The Home Depot Inc' }];
    await open(site, { ...A.runFound, run: { ...A.runFound.run, named } });
    expect(names().map((el) => [el.textContent, el.getAttribute('aria-label')])).toEqual([['CSX', 'CSX Corporation'], ['HD Home Depot', 'HD Home Depot, The Home Depot Inc']]);
  });

  it('one: its own two lines', async () => {
    await open(site, A.runFoundOne);
    expect(run().textContent).toBe(`${ONE}${PICK_ONE}DAL Delta Air Lines`);
    expect(names()).toHaveLength(1);
  });

  it('they come after the box, in their order, and nothing stands between them for the Tab key', async () => {
    await open(site, A.runFound);
    const stops = [...panel().querySelectorAll('textarea, button, a[href], input, [tabindex="0"]')].filter((el) => !el.disabled);
    const at = names().map((el) => stops.indexOf(el));
    expect(stops.indexOf(field())).toBeGreaterThanOrEqual(0);
    expect([at[0] > stops.indexOf(field()), at]).toEqual([true, [at[0], at[0] + 1, at[0] + 2]]);
  });

  // The page's section 3, point 4: "When no start is possible now, the names are plain text and no buttons: the box says why, as today."
  it.each([
    ['both of today\'s used', A.bothUsed, PLANS.direction.bothUsed],
    ['the month used up', A.monthUsed, A.monthUsed.blocked.message],
    ['research paused', A.paused, A.paused.blocked.message],
  ])('%s: the same line and the same companies as plain text, with no word that asks for a pick', async (_what, { runs, blocked }, why) => {
    await open(site, { ...A.runFound, runs, blocked });
    expect([names(), textOf('[data-hub-plans-closed]')]).toEqual([[], why]);
    expect(run().textContent).toBe(`${SEVERAL}DAL Delta Air LinesKO Coca-ColaLUV Southwest Airlines`);
    expect([run().querySelectorAll('button, a, [role="button"], [tabindex]').length, all('[data-hub-plans-named="text"] li').length]).toEqual([0, 3]);
    await openAnew(site, { ...A.runFoundOne, runs, blocked });
    expect(run().textContent).toBe(`${ONE}DAL Delta Air Lines`);
  });

  it.each([['DAL', 'Delta Air Lines Inc'], ['KO', 'KO'], ['LUV', 'Southwest Airlines Company']])('a tap on %s: "%s" is in the box, the focus with it, and nothing is asked of the server', async (symbol, text) => {
    await open(site, A.runFound);
    const before = calls();
    await go(name(symbol));
    expect([field().value, document.activeElement === field(), find().disabled]).toEqual([text, true, false]);
    // the box is brought into sight, once, and the page is not moved by the focus itself
    expect(scrolls.map(([el, how]) => [el === field(), how])).toEqual([[true, { block: 'center' }]]);
    clock += 60_000;
    await settle();
    expect(calls()).toEqual(before);
    // the companies stay: another one can be picked instead
    await go(name('KO'));
    expect([field().value, names().length]).toEqual(['KO', 3]);
  });

  it('the player then presses the box\'s own button: one start, with the text alone', async () => {
    f.route.on.start = NEVER;
    await open(site, A.runFound);
    await go(name('KO'));
    clock += SAME_TAP_MS;
    await tap(find());
    expect(starts()).toEqual([{ action: 'run', op: 'start', requestId: expect.any(String), text: 'KO' }]);
  });

  it('a double press on a company, whose second half lands on the button: nothing is sent', async () => {
    f.route.on.start = NEVER;
    await open(site, A.runFound);
    await go(name('DAL'));
    await tap(find());
    await tap(name('DAL'));
    await tap(find());
    expect([starts(), field().value]).toEqual([[], 'Delta Air Lines Inc']);
  });

  it('Enter still held down from the tap sends nothing in the box, however long it is held; pressed anew it sends', async () => {
    f.route.on.start = NEVER;
    await open(site, A.runFound);
    await go(name('DAL'));
    for (let i = 0; i < 40; i += 1) {
      clock += 50;
      press(field(), 'Enter', { repeat: true });
    }
    await settle();
    expect([starts(), field().value]).toEqual([[], 'Delta Air Lines Inc']);
    press(field(), 'Enter');
    await settle();
    expect(starts().map((s) => s.text)).toEqual(['Delta Air Lines Inc']);
  });

  it('what stood in the box goes: the player\'s own words, and an offered direction with its line; the start is then the company\'s', async () => {
    f.route.on.start = NEVER;
    await open(site, { ...A.runFound, offers: A.offers.offers });
    await type('Something else');
    await go(name('DAL'));
    expect(field().value).toBe('Delta Air Lines Inc');
    await tap(all('[data-hub-plans-offer]')[0]);
    expect([field().value, textOf('[data-hub-plans-why]')]).toEqual([A.offers.offers[0].text, A.offers.offers[0].why]);
    await go(name('LUV'));
    expect([field().value, all('[data-hub-plans-offer][aria-pressed="true"]'), q('[data-hub-plans-why]')]).toEqual(['Southwest Airlines Company', [], null]);
    clock += SAME_TAP_MS;
    await tap(find());
    expect(starts().map((s) => [s.text, 'offerId' in s])).toEqual([['Southwest Airlines Company', false]]);
  });

  it('while a start is out they rest with everything else; refused, they are there again', async () => {
    let land;
    f.route.on.start = () => new Promise((resolve) => { land = () => resolve(refused(409, { error: 'busy_elsewhere', message: 'Not right now.' })); });
    await open(site, A.runFound);
    await go(name('KO'));
    clock += SAME_TAP_MS;
    await tap(find());
    expect(names().map((el) => el.disabled)).toEqual([true, true, true]);
    land();
    await settle();
    expect([names().map((el) => el.disabled), field().value, textOf('[data-hub-plans-start-error]')]).toEqual([[false, false, false], 'KO', 'Not right now.']);
  });

  it.each([
    ['a company', () => go(name('DAL')), { text: 'Delta Air Lines Inc' }],
    ['an offered direction', () => go(q('[data-hub-plans-offer="offer-water"]')), { offerId: 'offer-water' }],
  ])('after a start that did not go through, %s in the box: what was said of it stays, and "Try again" is a press of its own', async (_what, pick, sends) => {
    await open(site, { ...A.runFound, offers: A.offers.offers });
    f.route.on.start = CUT;
    await type('Something else');
    await tap(find());
    const said = textOf('[data-hub-plans-start-error]');
    expect(said).toContain(PLANS.dropped);
    await pick();
    expect(textOf('[data-hub-plans-start-error]')).toBe(said);
    clock += SAME_TAP_MS;
    await tap(all('[data-hub-plans-start-error] button').find((b) => b.textContent === PLANS.retry));
    const [first, again] = starts();
    expect(again).toMatchObject(sends);
    expect(again.requestId).not.toBe(first.requestId);
  });

  it('a new run takes their place, and one that goes on names none; the focus that was on one is the panel\'s then', async () => {
    await open(site, A.runFound);
    act(() => name('KO').focus());
    await readsNow({ ...A.runFind, run: { ...A.runFind.run, runId: 'run-2', named: A.runFound.run.named } });
    expect([q('[data-hub-plans-named]'), run().textContent.includes('Coca-Cola'), document.activeElement === panel()]).toEqual([null, false, true]);
  });

  it('one of them is there no more at the next read: the focus that was on it is the panel\'s, and on another one it stays', async () => {
    await open(site, A.runFound);
    const left = (...symbols) => ({ ...A.runFound, run: { ...A.runFound.run, named: A.runFound.run.named.filter((c) => symbols.includes(c.symbol)) } });
    act(() => name('KO').focus());
    await readsNow(left('KO', 'LUV'));
    expect([names().length, document.activeElement === name('KO')]).toEqual([2, true]);
    await readsNow(left('LUV'));
    expect([names().length, document.activeElement === panel()]).toEqual([1, true]);
  });

  it('a day whose directions were used meanwhile: the names become text, and the focus that was on one is the panel\'s', async () => {
    await open(site, A.runFound);
    act(() => name('LUV').focus());
    await readsNow({ ...A.runFound, runs: { usedToday: 2, perDay: 2 } });
    expect([names(), all('[data-hub-plans-named="text"] li').length, document.activeElement === panel()]).toEqual([[], 3, true]);
  });

  it('they stay as long as the ended run is shown: after another of the hub\'s tabs, and when the app is opened again', async () => {
    await open(site, A.runFound);
    const said = run().textContent;
    await pickSection('Setups');
    expect(run()).toBeNull();
    await pickSection('Plans');
    expect(run().textContent).toBe(said);
    await openAnew(site, A.runFound);
    expect(run().textContent).toBe(said);
  });

  it('a company that comes without its ticker, its name or its text is not drawn, and leaves no hole; without any, the line stands alone, as it always did', async () => {
    const [delta, coke] = A.runFound.run.named;
    await open(site, A.runNoneFound);
    for (const key of ['symbol', 'name', 'write']) {
      await openAnew(site, { ...A.runFound, run: { ...A.runFound.run, named: [{ ...delta, [key]: null }, coke] } });
      expect([key, names().map((el) => el.dataset.hubPlansName), holesIn(panel())]).toEqual([key, ['KO'], []]);
    }
    await openAnew(site, A.runNoneFound);
    expect([run().textContent, q('[data-hub-plans-named]')]).toEqual([A.runNoneFound.run.message, null]);
  });
});
