// @vitest-environment jsdom
//
// src/components/CommandCenter/CommandCenterHub.plansBox.jsdom.test.jsx
//
// The Plans tab, session 2, in the connected hub at both sites: THE DIRECTION BOX (the go of 23 Dec 2026, section 4). A row for every state
// of the accepted table it owns (its states 5 to 14, 35, 36 and 38), every way a start is refused, a retry that keeps its request's id, and
// that a player's words are only ever text, sent only in a request's body. The run it starts is drawn in CommandCenterHub.plansRun.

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
import { forgetHubPlansForTests } from '../../hooks/useHubPlans';
import { forgetRunLoopForTests } from '../../hooks/hubPlansRun';
import { PLANS_ANSWERS as A } from './__fixtures__/plansFixtures';
import SERVER from './__fixtures__/plansRunAnswers.json';
import { CUT, NEVER, NOW, SITES, all, good, held, openHub, panel, plansRoute, q, readsOf, refused, rowIds, settle, tap, textOf, type } from './__fixtures__/plansHubKit';
import { injectTokens, installFakeLayout, mountFakeBottomNav, press } from './__fixtures__/hubTestKit';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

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
  Object.assign(f, { reduced: true, reads: readsOf() });
  f.route.reset();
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

const open = async (site, view) => { if (view) f.route.on.list = good(view); mounted = await openHub(CommandCenterHub, site, layout); };
const field = () => q('[data-hub-plans-words]');
const find = () => q('[data-hub-plans-find]');
const box = () => q('[data-hub-plans-box]').dataset.hubPlansBox;
const chips = () => all('[data-hub-plans-offer]');
const stage = () => textOf('[data-hub-plans-stage]');
/** The start's error line alone, without the retry beside it. */
const startError = () => q('[data-hub-plans-start-error] > span')?.textContent ?? null;
const server = (n) => SERVER.find((x) => x.n === n);
const DIRECTION = 'Power for data centers';

const runOf = (over = {}) => ({ ...A.runTwo[0].run, ...over });

describe.each(SITES)('the direction box, %s', (site) => {
  it('state 5 and 11, idle with nothing offered: its example, the button off, the server\'s count, and no offers', async () => {
    await open(site, A.empty);
    expect([box(), field().value, field().placeholder, field().disabled, find().disabled]).toEqual(['open', '', 'For example: power for data centers', false, true]);
    expect([textOf('[data-hub-plans-used]'), q('[data-hub-plans-offers]')]).toEqual(['0 of 2 today', null]);
    expect(field().labels[0].textContent).toBe(PLANS.direction.title);
    expect(textOf('[data-hub-plans-empty]')).toBe(PLANS.noPlansYet);
    // Nothing is filled in, no capital letter is put in by the phone (the go of 24 Dec 2026, Part 4, item 4), and its return key sends.
    expect(['autocomplete', 'autocapitalize', 'enterkeyhint'].map((name) => field().getAttribute(name))).toEqual(['off', 'none', 'go']);
  });

  it('state 6, typing: the button comes on with words, and not for spaces; nothing is asked by typing', async () => {
    await open(site, A.empty);
    await type('   ');
    expect(find().disabled).toBe(true);
    await type(DIRECTION);
    expect([find().disabled, field().value, textOf('[data-hub-plans-used]')]).toEqual([false, DIRECTION, '0 of 2 today']);
    expect(f.route.calls.map((c) => c.name)).toEqual(['list']);
  });

  it('state 7, too long: the field stops at the server\'s limit, and has none when the server sends none', async () => {
    await open(site, A.empty);
    expect(field().maxLength).toBe(500);
    mounted.unmount();
    forgetHubPlansForTests();
    await open(site, { ...A.empty, directionMax: 120 });
    expect(field().maxLength).toBe(120);
    mounted.unmount();
    forgetHubPlansForTests();
    await open(site, { ...A.empty, directionMax: null });
    expect(field().hasAttribute('maxlength')).toBe(false);
  });

  it('state 8, one used: "1 of 2 today", and the box is on', async () => {
    await open(site, A.oneUsed);
    expect([textOf('[data-hub-plans-used]'), field().disabled]).toEqual(['1 of 2 today', false]);
  });

  it.each([
    ['state 9, both used', A.bothUsed, PLANS.direction.bothUsed, 0],
    ['state 35, the month used up', A.monthUsed, A.monthUsed.blocked.message, 3],
    ['state 36, research paused', A.paused, A.paused.blocked.message, 3],
    ['both used and closed: the server\'s line, once', { ...A.bothUsed, blocked: A.monthUsed.blocked }, A.monthUsed.blocked.message, 0],
  ])('%s: the box is off with one line, and the board still works', async (_what, view, line, rows) => {
    await open(site, { ...view, offers: A.offers.offers });
    expect([box(), field().disabled, find().disabled, q('[data-hub-plans-offers]')]).toEqual(['closed', true, true, null]);
    expect([all('[data-hub-plans-closed]').map((el) => el.textContent), rowIds().length]).toEqual([[line], rows]);
  });

  it('state 10, offered: a tap only fills the box and says why under the offers; typing takes the line away', async () => {
    await open(site, A.offers);
    expect(chips().map((c) => [c.textContent, c.getAttribute('aria-pressed')])).toEqual(A.offers.offers.map((o) => [o.text, 'false']));
    // The reason is never on the chip.
    for (const o of A.offers.offers) expect(panel().textContent).not.toContain(o.why);
    await tap(chips()[1]);
    expect([field().value, chips().map((c) => c.getAttribute('aria-pressed')), textOf('[data-hub-plans-why]')]).toEqual([A.offers.offers[1].text, ['false', 'true', 'false'], A.offers.offers[1].why]);
    await tap(chips()[0]);
    expect([field().value, textOf('[data-hub-plans-why]')]).toEqual([A.offers.offers[0].text, A.offers.offers[0].why]);
    await type(`${A.offers.offers[0].text} in Texas`);
    expect([q('[data-hub-plans-why]'), chips().map((c) => c.getAttribute('aria-pressed'))]).toEqual([null, ['false', 'false', 'false']]);
    expect(f.route.calls.map((c) => c.name)).toEqual(['list']);
  });

  // The offered directions' mount (the build prompt of 28 Dec 2026, ruling 9): the footnote "is shown, small, under the quiet line, only
  // when that line is the 'unusually large move' one". The server sends it on that one offer; the words here are made up.
  it('a reason that comes with a footnote has it under the line once picked, and only then; typing takes both away, and nothing of it is sent', async () => {
    const [one, two, three] = A.offers.offers;
    const footnote = 'A made-up footnote to that reason.';
    f.route.on.start = refused(400, { error: 'x', message: 'No.' });
    await open(site, { ...A.offers, offers: [one, { ...two, footnote }, three] });
    const under = () => [q('[data-hub-plans-why]')?.textContent ?? null, q('[data-hub-plans-footnote]')?.textContent ?? null];
    expect([under(), panel().textContent.includes(footnote)]).toEqual([[null, null], false]);
    await tap(chips()[0]);
    expect(under()).toEqual([one.why, null]);
    await tap(chips()[1]);
    expect(under()).toEqual([two.why, footnote]);
    // under the quiet line, and in smaller type
    const [why, note] = [q('[data-hub-plans-why]'), q('[data-hub-plans-footnote]')];
    expect([why.nextElementSibling === note, parseFloat(note.style.fontSize) < parseFloat(why.style.fontSize), field().value]).toEqual([true, true, two.text]);
    await tap(chips()[2]);
    expect(under()).toEqual([null, null]);
    await tap(chips()[1]);
    await tap(find());
    expect(f.route.named('start').map((c) => Object.keys(c.body).sort())).toEqual([['action', 'offerId', 'op', 'requestId']]);
    await type(`${two.text} in Texas`);
    expect(under()).toEqual([null, null]);
  });

  it('an offer as picked is sent by its id; its words once changed are sent as the player\'s own', async () => {
    f.route.on.start = refused(400, { error: 'x', message: 'No.' });
    await open(site, A.offers);
    await tap(chips()[0]);
    await tap(find());
    await type('Power lines');
    await tap(find());
    expect(f.route.named('start').map((c) => [c.body.offerId, c.body.text])).toEqual([[A.offers.offers[0].id, undefined], [undefined, 'Power lines']]);
  });

  it('state 12, between the tap and the answer: everything off at once, the words stay, and a second press sends nothing', async () => {
    f.route.on.start = NEVER;
    await open(site, A.offers);
    await type(DIRECTION);
    find().focus();
    await tap(find());
    expect([box(), field().readOnly, find().getAttribute('aria-disabled'), chips().map((c) => c.disabled), field().value]).toEqual(['busy', true, 'true', [true, true, true], DIRECTION]);
    // Still a button that can hold the focus: an element that is off would drop it.
    expect([find().disabled, document.activeElement === find()]).toEqual([false, true]);
    await tap(find());
    press(field(), 'Enter');
    await settle();
    expect(f.route.named('start')).toHaveLength(1);
  });

  it('Enter sends, as the button does; Shift and Enter, and a word still being composed, do not', async () => {
    f.route.on.start = NEVER;
    await open(site, A.empty);
    await type(DIRECTION);
    press(field(), 'Enter', { shiftKey: true });
    press(field(), 'Enter', { isComposing: true });
    expect(f.route.named('start')).toHaveLength(0);
    press(field(), 'Enter');
    await settle();
    expect(f.route.named('start').map((c) => c.body.text)).toEqual([DIRECTION]);
  });

  it('state 13, any run in flight: the box and the offers are off until it ends', async () => {
    await open(site, { ...A.runTwo[2], offers: A.offers.offers });
    expect([box(), field().disabled, find().disabled, chips().map((c) => c.disabled), q('[data-hub-plans-closed]')]).toEqual(['run', true, true, [true, true, true], null]);
  });

  it('a start taken: its run is drawn, the box is empty, the whole tab is read once more, and the focus is on the panel', async () => {
    f.route.on.start = good({ run: runOf({ state: 'reading', forms: [] }) });
    await open(site, A.empty);
    await type(DIRECTION);
    f.route.on.list = good(A.runRead);
    find().focus();
    await tap(find());
    expect([stage(), field().value, textOf('[data-hub-plans-used]')]).toEqual([PLANS.run.stages.reading, '', '1 of 2 today']);
    expect(f.route.calls.map((c) => c.name)).toEqual(['list', 'start', 'advance', 'list']);
    expect(document.activeElement).toBe(panel());
  });

  it('a start taken from a tap that left the focus nowhere, as on an iPhone: it is on the panel too', async () => {
    f.route.on.start = good({ run: runOf({ state: 'reading', forms: [] }) });
    await open(site, A.empty);
    await type(DIRECTION);
    f.route.on.list = good(A.runRead);
    document.activeElement.blur();
    await tap(find());
    expect(document.activeElement).toBe(panel());
  });

  it('state 14, a second start from another tab: the server\'s line, and the run it sends is followed', async () => {
    const { status, body } = server(3);
    f.route.on.start = refused(status, body);
    await open(site, A.empty);
    await type(DIRECTION);
    f.route.on.list = good({ ...A.runRead, run: body.run });
    await tap(find());
    expect([startError(), stage(), field().disabled]).toEqual([body.message, PLANS.run.stages.reading, true]);
    expect(f.route.named('advance').map((c) => c.body.runId)).toEqual([body.run.runId]);
  });

  it.each([20, 21, 22, 23, 24, 25])('refused, the server\'s answer %i: its line, once, with the words kept and no "Try again"', async (n) => {
    const { status, body } = server(n);
    f.route.on.start = refused(status, body);
    await open(site, A.empty);
    await type(DIRECTION);
    await tap(find());
    expect([startError(), q('[data-hub-plans-start-error] button'), field().value, stage()]).toEqual([body.message, null, DIRECTION, null]);
    expect(find().disabled).toBe(false);
  });

  it('state 38, the connection cut while starting: the words stay, and "Try again" sends the same request', async () => {
    f.route.on.start = CUT;
    await open(site, A.empty);
    await type(DIRECTION);
    await tap(find());
    expect([startError(), field().value]).toEqual([PLANS.dropped, DIRECTION]);
    q('[data-hub-plans-start-error] button').focus();
    await tap(q('[data-hub-plans-start-error] button'));
    // The link went as it was pressed: the button beside it has the focus.
    expect(document.activeElement).toBe(find());
    const [first, second] = f.route.named('start').map((c) => c.body);
    expect(second).toEqual(first);
    // Other words are another press, with an id of its own.
    await type('Busier ports');
    await tap(find());
    const third = f.route.named('start')[2].body;
    expect([third.text, third.requestId === first.requestId]).toEqual(['Busier ports', false]);
  });

  it('an answer with no line of its own: the screen\'s, with "Try again" beside it', async () => {
    f.route.on.start = refused(500, {});
    await open(site, A.empty);
    await type(DIRECTION);
    await tap(find());
    expect([startError(), textOf('[data-hub-plans-start-error] button')]).toEqual(['Something went wrong with the research.', PLANS.retry]);
  });

  it('what a player types is only ever text: never markup, and never in an address', async () => {
    const words = '<img src=x onerror=alert(1)> & "power"';
    f.route.on.start = good({ run: runOf({ state: 'finding', forms: [], direction: words }) });
    await open(site, A.empty);
    await type(words);
    f.route.on.list = good({ ...A.runFind, run: runOf({ state: 'finding', forms: [], direction: words }) });
    await tap(find());
    expect(textOf('[data-hub-plans-run-direction]')).toBe(`"${words}"`);
    expect(panel().querySelector('img')).toBeNull();
    expect(f.route.named('start')[0].body.text).toBe(words);
    for (const c of f.route.calls) expect(c.url).toMatch(/^\/api\/forge\/shared-research(\?(list=plans|runId=[\w-]+))?$/);
  });

  it('a start answered while the player was on another tab and back: the words it took are gone', async () => {
    const ask = held(good({ run: runOf({ state: 'reading', forms: [] }) }));
    f.route.on.start = ask;
    await open(site, A.empty);
    await type(DIRECTION);
    await tap(find());
    const tabs = () => all('[data-hub-book-tabs] [role="tab"]');
    await tap(tabs()[0]);
    await tap(tabs()[2]);
    expect([box(), field().value]).toEqual(['busy', DIRECTION]);
    f.route.on.list = good(A.runRead);
    await ask.land();
    expect([box(), field().value, stage()]).toEqual(['run', '', PLANS.run.stages.reading]);
  });

  it('an offered direction, cut, then another tab and back: still picked, and "Try again" sends the same press', async () => {
    f.route.on.start = CUT;
    await open(site, A.offers);
    await tap(chips()[0]);
    await tap(find());
    const tabs = () => all('[data-hub-book-tabs] [role="tab"]');
    await tap(tabs()[0]);
    await tap(tabs()[2]);
    expect([chips()[0].getAttribute('aria-pressed'), textOf('[data-hub-plans-why]')]).toEqual(['true', A.offers.offers[0].why]);
    await tap(q('[data-hub-plans-start-error] button'));
    const [first, second] = f.route.named('start').map((c) => c.body);
    expect([first.offerId, second]).toEqual([A.offers.offers[0].id, first]);
  });

  it('a cut start that the server had taken and finished: found on the return, the words are gone, and the same words are a new press', async () => {
    f.route.on.start = CUT;
    await open(site, A.empty);
    await type(DIRECTION);
    await tap(find());
    f.route.on.list = good({ ...A.runDone, runs: { usedToday: 1, perDay: 2 } });
    act(() => { vi.setSystemTime(NOW + 3_600_000); window.dispatchEvent(new Event('focus')); });
    await settle();
    expect([startError(), field().value, field().disabled]).toEqual([null, '', false]);
    await type(DIRECTION);
    await tap(find());
    const ids = f.route.named('start').map((c) => c.body.requestId);
    expect(ids[1]).not.toBe(ids[0]);
  });

  it.each([
    ['a run is there already', { error: 'run_in_flight', message: 'Your agents are still working on your last direction.', run: A.runTwo[1].run }, A.empty],
    ['the month is used', { error: 'month_limit', message: A.monthUsed.blocked.message }, { ...A.empty, blocked: A.monthUsed.blocked }],
  ])('refused because %s, from the keyboard: the box is off, and the focus is on the panel, not lost', async (_what, body, after) => {
    f.route.on.start = refused(409, body);
    await open(site, A.empty);
    await type(DIRECTION);
    field().focus();
    f.route.on.list = good(body.run ? { ...after, run: body.run } : after);
    await press(field(), 'Enter');
    await settle();
    expect([field().disabled, document.activeElement === panel()]).toEqual([true, true]);
  });

  it('a box that is off as the tab opens takes no focus from where it was', async () => {
    await open(site, A.monthUsed);
    expect([field().disabled, document.activeElement === panel()]).toEqual([true, false]);
  });

  it('refused because the month is used, and the tab then says so: one line, not two', async () => {
    f.route.on.start = refused(429, { error: 'month_limit', message: A.monthUsed.blocked.message });
    await open(site, A.empty);
    await type(DIRECTION);
    f.route.on.list = good({ ...A.empty, blocked: A.monthUsed.blocked });
    await tap(find());
    expect([panel().textContent.split(A.monthUsed.blocked.message).length - 1, startError(), box()]).toEqual([1, null, 'closed']);
  });

  it('refused because the note is due again: the tab is read, and shows its card', async () => {
    f.route.on.start = refused(409, { error: 'notice_needed', message: 'Read the note first.' });
    await open(site, A.empty);
    await type(DIRECTION);
    f.route.on.list = good(A.noticeDue);
    await tap(find());
    expect([f.route.named('list').length, q('[data-hub-plans-notice-card]') !== null, q('[data-hub-plans-box]')]).toEqual([2, true, null]);
  });

  it('a start that failed, and its words then taken out: nothing is left to try again', async () => {
    f.route.on.start = refused(500, { error: 'server_error', message: 'Something went wrong with the research. Try again.' });
    await open(site, A.empty);
    await type(DIRECTION);
    await tap(find());
    expect(q('[data-hub-plans-start-error] button')).not.toBeNull();
    await type('');
    expect(q('[data-hub-plans-start-error] button')).toBeNull();
  });

  it('the words wait through another tab of the hub and back', async () => {
    await open(site, A.empty);
    await type(DIRECTION);
    const tabs = () => all('[data-hub-book-tabs] [role="tab"]');
    await tap(tabs()[0]);
    expect(field()).toBeNull();
    await tap(tabs()[2]);
    expect([field().value, find().disabled]).toEqual([DIRECTION, false]);
  });
});
