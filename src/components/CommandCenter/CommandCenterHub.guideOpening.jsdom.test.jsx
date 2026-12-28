// @vitest-environment jsdom
//
// src/components/CommandCenter/CommandCenterHub.guideOpening.jsdom.test.jsx
//
// PLAIN PLAN IDEAS, PART A, IN THE ONBOARDING GUIDE (the plan thread's go of 27 Dec 2026), with the guide's switch on, in the connected hub at
// both sites. The guide says two things about a plan's idea, and each follows the plan's opening sentence:
//   - THE POINTER on the plan's page (D3): "with an opening AND a sells line, the approved new line whole. With an opening and NO sells line,
//     only that line's first sentence: "What has to happen, and who gains if it does." Today's guide line stays only for a plan with no opening
//     (a company or ticker alone)."
//   - THE SHEET "You brought a thought. This is a plan.": beside the player's own thought stands how the idea reaches the company: the half of
//     the opening from "If" on. The thought is on the left already, so it is not quoted a second time.
// What the words are is hub/guideCopy.test.js's and hub/planOpenings.test.js's; which line the pointer has is hub/guideModel.test.js's. Here is
// what a player sees. The harness is CommandCenterHub.guidePlans.jsdom.test.jsx's. Every row and typed word is made up.

import React, { act } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

// `sent`: every request the app's own sender is handed, to any address, before the route's stand-in answers or refuses it (review PY-1).
const f = vi.hoisted(() => ({ reduced: true, reads: null, route: null, sent: [] }));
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
vi.mock('../../utils/fetchWithAuth', () => ({ fetchWithAuth: (url, opts) => { f.sent.push([String(url), opts ?? null]); return f.route.answer(url, opts); } }));

import CommandCenterHub from './CommandCenterHub';
import useIdeaBook from '../PracticeField/useIdeaBook';
import { forgetHubPlansForTests } from '../../hooks/useHubPlans';
import { forgetRunLoopForTests } from '../../hooks/hubPlansRun';
import { GUIDE_COPY as GUIDE, agentCalled } from './hub/guideCopy';
import { pictures as PICTURES } from './__fixtures__/planPageAnswers.json';
import { PLANS_PAGES as P } from './__fixtures__/plansFixtures';
import { NEVER, NOW, SITES, all, good, openHub, plansRoute, q, settle, tap, textOf, readsOf } from './__fixtures__/plansHubKit';
import { DONE_THREE, FIRST, RUNNING, WORDS, afterFollow, forgetBook, planOf, strip } from './__fixtures__/guideKit';
import { injectTokens, installFakeLayout, mountFakeBottomNav } from './__fixtures__/hubTestKit';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
// The whole hub is mounted in every row.
vi.setConfig({ testTimeout: 30_000 });

const ATLAS = agentCalled('Atlas');
const SELLS = 'It sells switchgear to the firms that build data centers.';
const [NORTHLINE] = DONE_THREE.rows;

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
  await forgetBook(f.route, useIdeaBook);
  sessionStorage.clear();
  localStorage.clear();
  forgetHubPlansForTests();
  forgetRunLoopForTests();
  Object.assign(f, { reduced: true, reads: readsOf(), sent: [] });
  f.route.reset({ readSession: good(P.researched), readChart: good({ picture: PICTURES.D1, code: null }) });
  mounted = null;
  Element.prototype.scrollIntoView = function scrollIntoView() {};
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
const go = async (target) => { const el = typeof target === 'string' ? q(target) : target; act(() => el.focus()); await tap(el); };
/** The same answer, each row with what the server sends of where the plan came from. */
const sending = (view, over) => ({ ...view, rows: view.rows.map((r) => ({ ...r, ...over })) });
const THOUGHT = { direction: WORDS, cameFrom: { kind: 'thought', offerId: null }, sells: SELLS };
const AREA = { direction: 'Power for data centers', cameFrom: { kind: 'area', offerId: null }, sells: SELLS };
const OFFERED = { direction: 'Electric grid equipment', cameFrom: { kind: 'offered', offerId: 'electric-grid-equipment' }, sells: SELLS };
const COMPANY = { direction: null, cameFrom: { kind: 'company', offerId: null }, sells: null };
/** An older plan with typed words: the server reads it as an area, and sends no line on what the company sells (none was kept). */
const OLDER = { ...AREA, sells: null };
const SAID = {
  thought: `You said "${WORDS}." If you are right, Northline Grid does more business.`,
  thoughtThen: 'If you are right, Northline Grid does more business.',
  area: 'You asked about "Power for data centers." If demand goes up, Northline Grid does more business.',
  areaThen: 'If demand goes up, Northline Grid does more business.',
  offered: 'If more power lines get built and repaired, Northline Grid sells more.',
};
/** Words that stand in every sentence a plan can open with: none of them may be in anything the hub sends. */
const NO_WORD_OF = ['You said', 'You asked about', 'If you are right', 'If demand goes up', 'does more business', 'sells more', 'If more power lines'];
/** The pointer's line, as approved: whole over a "sells" line, and its first sentence alone with none (D3). */
const POINTS_AT = { both: 'What has to happen, and who gains if it does. Under it is what Northline Grid sells.', one: 'What has to happen, and who gains if it does.' };

/** The hub opened on a run that goes; the answer that ends it, and the tab's next read, come when the test says. */
async function looksOn(site) {
  let land;
  const wait = new Promise((resolve) => { land = resolve; });
  f.route.on.advance = () => { f.route.on.advance = NEVER; return wait; };
  await open(site, RUNNING);
  return async (view) => {
    const ended = { ...view, run: { ...view.run, movedAt: '2026-12-22T15:03:00.000Z' } };
    f.route.on.list = good(ended);
    land(good({ run: ended.run }));
    await settle();
    await settle();
  };
}
const beside = (row) => { const el = q(`[data-hub-guide-beside="${row}"]`); return el && [el.querySelector(':scope > p').textContent, el.querySelector('h3').textContent, el.querySelector(':scope > div > p').textContent]; };
const pointSays = () => [q('[data-hub-guide-point]')?.dataset.hubGuidePoint ?? null, textOf('[data-hub-guide-point] h3'), textOf('[data-hub-guide-point] p')];
const pointed = () => textOf('[data-hub-guide-place-of="idea"][data-hub-guide-pointed]');
/** A plan of a run that had ended before: the guide is at part 4, and nothing stands in the way of its page. */
async function openPlan(site, view) {
  await open(site, view);
  expect(strip()).toBe('4');
  await go(`[data-hub-plan-row="${FIRST}"]`);
}

describe.each(SITES)('"You brought a thought. This is a plan.", at the %s site', (site) => {
  it.each([
    ['a typed thought', THOUGHT, SAID.thoughtThen],
    ['a typed area', AREA, SAID.areaThen],
    ['an offered direction', OFFERED, SAID.offered],
    ['an older plan with typed words', OLDER, SAID.areaThen],
  ])('%s: beside the thought stands the half of the plan\'s opening from "If" on, and the thought is quoted once', async (_name, sent, then) => {
    const ends = await looksOn(site);
    await ends(sending(DONE_THREE, sent));
    expect(beside('idea')).toEqual([`"${WORDS}"`, GUIDE.sheet.reaches(NORTHLINE.name), then]);
    const sheet = q('[data-hub-guide-plan-sheet]').textContent;
    expect(sheet.split(WORDS)).toHaveLength(2);
    for (const words of ['You said', 'You asked about', SELLS]) expect(sheet, words).not.toContain(words);
  });

  it('a plan with an opening and no line of its own still has the row: the opening is what there is to say', async () => {
    const ends = await looksOn(site);
    await ends(sending(DONE_THREE, { ...THOUGHT, sells: null, idea: null }));
    expect(beside('idea')).toEqual([`"${WORDS}"`, GUIDE.sheet.reaches(NORTHLINE.name), SAID.thoughtThen]);
  });

  it('a plan from a company alone, and a row that does not say where it came from: the plan\'s line, as before', async () => {
    const ends = await looksOn(site);
    await ends(sending(DONE_THREE, COMPANY));
    expect(beside('idea')).toEqual([`"${WORDS}"`, GUIDE.sheet.reaches(NORTHLINE.name), NORTHLINE.idea]);
    mounted.unmount();
    forgetHubPlansForTests();
    forgetRunLoopForTests();
    const again = await looksOn(site);
    await again(DONE_THREE);
    expect(beside('idea')).toEqual([`"${WORDS}"`, GUIDE.sheet.reaches(NORTHLINE.name), NORTHLINE.idea]);
  });
});

describe.each(SITES)('the first pointer on a plan\'s page, at the %s site', (site) => {
  it('a plan that opens with its idea over the line on what the company sells: the approved new line, whole, and it points at both', async () => {
    await openPlan(site, sending(DONE_THREE, THOUGHT));
    expect(pointSays()).toEqual(['idea', GUIDE.points.idea, 'What has to happen, and who gains if it does. Under it is what Northline Grid sells.']);
    expect([textOf('[data-hub-plan-page] [data-hub-plan-opening]'), textOf('[data-hub-plan-sells]')]).toEqual([SAID.thought, SELLS]);
    // the place holds the sentence, then the line under it, then the pointer's own card
    expect(pointed().startsWith(`${SAID.thought}${SELLS}${GUIDE.points.idea}`)).toBe(true);
  });

  it('an opening with no line on what the company sells: only the first sentence, and nothing is said to be under it', async () => {
    await openPlan(site, sending(DONE_THREE, { ...OFFERED, sells: null }));
    expect(pointSays()).toEqual(['idea', GUIDE.points.idea, 'What has to happen, and who gains if it does.']);
    expect([textOf('[data-hub-plan-page] [data-hub-plan-opening]'), q('[data-hub-plan-sells]')]).toEqual([SAID.offered, null]);
    expect(pointed().startsWith(`${SAID.offered}${GUIDE.points.idea}`)).toBe(true);
  });

  // The review's table of places by kinds: the pointer drawn for every kind of plan the guide can meet, not for a thought alone.
  it.each([
    ['a typed area', AREA, SAID.area, SELLS, POINTS_AT.both],
    ['an offered direction', OFFERED, SAID.offered, SELLS, POINTS_AT.both],
    ['an older plan with typed words: no line on what its company sells was kept', OLDER, SAID.area, null, POINTS_AT.one],
    ['a typed thought whose company has no such line', { ...THOUGHT, sells: null }, SAID.thought, null, POINTS_AT.one],
  ])('%s', async (_name, sent, opening, under, line) => {
    await openPlan(site, sending(DONE_THREE, sent));
    expect(pointSays()).toEqual(['idea', GUIDE.points.idea, line]);
    expect([textOf('[data-hub-plan-page] [data-hub-plan-opening]'), textOf('[data-hub-plan-sells]')]).toEqual([opening, under]);
    expect(pointed().startsWith(`${opening}${under ?? ''}${GUIDE.points.idea}`)).toBe(true);
  });

  it.each([
    ['', COMPANY],
    [', and so does one whose row keeps the line on what its company sells: that line is no under-line, for no sentence stands over it', { ...COMPANY, sells: SELLS }],
  ])('a plan from a company alone keeps today\'s line, over today\'s line of the plan%s', async (_name, sent) => {
    await openPlan(site, sending(DONE_THREE, sent));
    expect(pointSays()).toEqual(['idea', GUIDE.points.idea, GUIDE.points.ideaIs('Northline Grid', ATLAS, true)]);
    expect([q('[data-hub-plan-page] [data-hub-plan-opening]'), q('[data-hub-plan-sells]'), pointed().startsWith(`${NORTHLINE.idea}${GUIDE.points.idea}`)]).toEqual([null, null, true]);
  });

  // Rule 5 of the build, at the screen: the sentence is drawn, and never sent back. Every request the hub makes while a player reads a plan
  // that opens with one, and while the guide's sheet shows it, is read: none holds a word of the sentence.
  it('nothing the hub sends holds a word of the sentence', async () => {
    const ends = await looksOn(site);
    await ends(sending(DONE_THREE, THOUGHT));
    expect(beside('idea')[2]).toBe(SAID.thoughtThen);
    mounted.unmount();
    forgetHubPlansForTests();
    forgetRunLoopForTests();
    await openPlan(site, sending(DONE_THREE, OFFERED));
    expect(textOf('[data-hub-plan-page] [data-hub-plan-opening]')).toBe(SAID.offered);
    await go('[data-hub-guide-point-next]');
    // and Follow is pressed on a plan whose page shows the sentence: what that sends is read too
    f.route.on.follow = planOf(FIRST);
    f.route.on.list = good(afterFollow(sending(DONE_THREE, OFFERED)));
    await go('[data-hub-plan-action="follow"]');
    expect(f.route.named('follow').map((c) => c.body)).toEqual([{ action: 'plan', op: 'save', sessionId: FIRST }]);
    expect(f.route.calls.length).toBeGreaterThan(4);
    // every request, to any address (the app's own sender, and the plain one), as sent and with a percent-written address read back
    expect(f.sent.length).toBeGreaterThanOrEqual(f.route.calls.length);
    const sent = JSON.stringify([f.sent, globalThis.fetch.mock.calls]);
    const read = (text) => text.replace(/\+/g, ' ').replace(/(?:%[0-9A-Fa-f]{2})+/g, (run) => { try { return decodeURIComponent(run); } catch { return run; } });
    for (const text of [sent, read(sent)]) for (const words of NO_WORD_OF) expect(text, words).not.toContain(words);
    // the control: each way the sentence could leave is seen by that reading
    for (const leak of [
      ['/api/forge/shared-research', { method: 'POST', body: JSON.stringify({ action: 'plan', op: 'save', sessionId: FIRST, opening: SAID.offered }) }],
      ['/api/telemetry', { method: 'POST', body: JSON.stringify({ line: SAID.thought }) }],
      [`/api/forge/shared-research?said=${encodeURIComponent(SAID.area)}`, null],
      [`/api/elsewhere?q=${encodeURIComponent(SAID.thoughtThen).replace(/%20/g, '+')}`, null],
    ]) {
      const leaked = JSON.stringify([leak]);
      expect([leaked, read(leaked)].some((text) => NO_WORD_OF.some((words) => text.includes(words))), leak[0]).toBe(true);
    }
  });

  it('the pointers after it are as they were: four in all, and the next is what could go wrong', async () => {
    await openPlan(site, sending(DONE_THREE, THOUGHT));
    expect(all('[data-hub-guide-point-dot]')).toHaveLength(4);
    await go('[data-hub-guide-point-next]');
    expect(pointSays()).toEqual(['wrong', GUIDE.points.wrong, GUIDE.points.wrongIs(ATLAS)]);
  });
});
