// @vitest-environment jsdom
//
// src/components/CommandCenter/CommandCenterHub.guidePlans.jsdom.test.jsx
//
// The onboarding guide with its switch on, in the connected hub at both sites: THE EXAMPLE, THE THOUGHT BESIDE THE PLAN, THE POINTERS, WHAT
// FOLLOWS THE FIRST FOLLOW, AND THE END (the go of Dec 24, 2026, session 2). What the words are is hub/guideCopy.test.js's; which part it is and
// which pointers there are is hub/guideModel.test.js's; that the example says what the app's own pattern reader says of its prices is held
// beside that reader, on the server's side. Here is what a player sees, where the focus goes, what is sent and what is kept.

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
// The real figure, with what it was given written beside it: whether it rests.
vi.mock('../AgentForm/AgentForm', async (importOriginal) => {
  const { default: Real } = await importOriginal();
  const { createElement } = await import('react');
  return { ...(await importOriginal()), default: (props) => createElement('span', { 'data-given-paused': String(props.paused === true) }, createElement(Real, props)) };
});

import CommandCenterHub from './CommandCenterHub';
import useIdeaBook from '../PracticeField/useIdeaBook';
import { forgetHubPlansForTests } from '../../hooks/useHubPlans';
import { forgetRunLoopForTests } from '../../hooks/hubPlansRun';
import { GUIDE_COPY as GUIDE, agentCalled } from './hub/guideCopy';
import { PLANS_HUB_COPY as PLANS } from './hub/hubCopy';
import { guideStorageKey } from './hub/useGuideMarks';
import { pictures as PICTURES, refusals as REFUSALS } from './__fixtures__/planPageAnswers.json';
import { PLANS_ANSWERS as A, PLANS_PAGES as P } from './__fixtures__/plansFixtures';
import { CUT, NEVER, NOW, SITES, UID, all, good, held, openFollowed, openHub, plansRoute, q, readsOf, refused, rowIds, settle, tap, textOf } from './__fixtures__/plansHubKit';
import { DONE_NONE, DONE_ONE, DONE_THREE, FIRST, OWNER_BOOK, RUNNING, WORDS, afterFollow, forgetBook, line, link, ownersOf, planOf, skip, strip } from './__fixtures__/guideKit';
import { injectTokens, installFakeLayout, mountFakeBottomNav, press } from './__fixtures__/hubTestKit';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
// The whole hub is mounted in every row, and more than once in some.
vi.setConfig({ testTimeout: 30_000 });

const ATLAS = agentCalled('Atlas');
const NAMES = { momentum_chaser: 'Trend Follower', diversifier: 'Diversifier' };
/** A day of the calendar as the hub writes one, which nothing made up may carry. */
const REAL_DAY = /From the close on|(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun) [A-Z][a-z]{2} \d/;

let layout;
let mounted;
let removeNav;
let removeTokens;
let errorSpy;
let scrolls;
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
  f.route.reset({ readSession: good(P.researched), readChart: good({ picture: PICTURES.D1, code: null }) });
  mounted = null;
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
/** Longer than any one part of the guide takes to come in, or a tick to light, on the clock of the computer the tests run on. */
const muchLater = () => act(() => new Promise((done) => { setTimeout(done, 700); }));
/** The browser is reloaded: what the page knew is gone, what the browser keeps is not. */
const reload = async (site, view) => {
  mounted.unmount();
  forgetHubPlansForTests();
  forgetRunLoopForTests();
  await open(site, view);
};
const wears = (archetype, over = {}) => { f.reads.agent = { ...f.reads.agent, agent: { ...f.reads.agent.agent, archetype, ...over } }; };
const calls = () => f.route.calls.map((c) => c.name);
const marks = () => JSON.parse(localStorage.getItem(guideStorageKey(UID)));
const tabTo = (name) => tap(all('[role="tab"]').find((t) => t.textContent.startsWith(name)));
/** Pressed as a keyboard does it: the button has the focus as it is pressed. */
const go = async (target) => {
  const el = typeof target === 'string' ? q(target) : target;
  act(() => el.focus());
  await tap(el);
};
const focusIn = (sel) => q(sel)?.contains(document.activeElement) === true;
const run = () => q('[data-hub-plans-run]');
const guideParts = () => all('[data-hub-guide-strip], [data-hub-guide-point], [data-hub-guide-followed], [data-hub-guide-example], [data-hub-guide-plan-sheet], [data-hub-guide-play-example]');

/** The hub opened on a run that goes; the answer that ends it, and the tab's next read, come when the test says. */
async function looksOn(site, going = RUNNING) {
  let land;
  const wait = new Promise((resolve) => { land = resolve; });
  f.route.on.advance = () => { f.route.on.advance = NEVER; return wait; };
  await open(site, going);
  return async (view) => {
    const ended = { ...view, run: { ...view.run, movedAt: '2026-12-22T15:03:00.000Z' } };
    f.route.on.list = good(ended);
    land(good({ run: ended.run }));
    await settle();
    await settle();
  };
}

/** The same plans, each company by its whole legal name, as the server sends one. */
const IN_FULL = { ...DONE_THREE, rows: DONE_THREE.rows.map((r) => ({ ...r, name: `The ${r.name} Company, Inc.` })) };
const example = () => q('[data-hub-guide-example="wait"]');
const playExample = () => q('[data-hub-guide-takes="example"]');
const says = () => textOf('[data-hub-guide-run-says]');
const companies = () => all('[data-hub-guide-run-company]').map((el) => [el.querySelector('strong').textContent, el.dataset.hubGuideRunCompany, el.querySelectorAll('[data-hub-plans-tick-fill]').length]);
const planSheet = () => q('[data-hub-guide-plan-sheet]');
const beside = (row) => { const el = q(`[data-hub-guide-beside="${row}"]`); return el && [el.querySelector(':scope > p').textContent, el.querySelector('h3').textContent, el.querySelector(':scope > div > p').textContent]; };
/** How many figures move in a part of the page. */
const moving = (sel) => all(`${sel} [data-given-paused="false"]`).length;

describe.each(SITES)('part 3, the wait, at the %s site', (site) => {
  it('says to watch the pattern; the example then stands in the run\'s place, says what it is, and asks nobody for anything', async () => {
    await looksOn(site);
    expect([strip(), line(), playExample().textContent]).toEqual(['3', GUIDE.strip.wait, GUIDE.example.play]);
    expect(run()).not.toBeNull();
    const before = calls();
    await go(playExample());
    expect([strip(), line(), playExample(), run()]).toEqual(['3', GUIDE.strip.wait, null, null]);
    expect(textOf('[data-hub-guide-head]')).toBe(`${GUIDE.example.tag} ${GUIDE.example.title('Diversifier')}`);
    for (const words of [GUIDE.example.lead.diversifier(50), GUIDE.example.stock, GUIDE.example.end]) expect(example().textContent).toContain(words);
    expect(example().textContent).not.toMatch(REAL_DAY);
    expect(all('[data-hub-guide-example] [data-hub-plan-candle]')).toHaveLength(60);
    expect(calls()).toEqual(before);
    expect(document.activeElement).toBe(q('[data-hub-guide-head]'));
  });

  it.each(Object.entries(NAMES))('the example is the archetype\'s own (%s), played to its last step on days with no date', async (codeId, name) => {
    wears(codeId);
    await looksOn(site);
    await go(playExample());
    expect(textOf('[data-hub-guide-head]')).toContain(GUIDE.example.title(name));
    expect(example().textContent).toContain(GUIDE.example.lead[codeId](50));
    const steps = all('[data-hub-guide-example-steps] [data-hub-plan-step]');
    expect(steps).toHaveLength(codeId === 'diversifier' ? 5 : 6);
    expect(q('[data-hub-plan-price-chart]').getAttribute('aria-label')).toContain('day 60');
    // What is lit is read aloud, and it is the last step the picture shows.
    expect(textOf('[data-hub-guide-example-said]')).toContain(PLANS.chart.step(steps.length, 'That sets the stop and the target'));
    // A step they go back to has its day on the chart, and it is one of the sixty, no date.
    await go('[data-hub-plan-go="1"]');
    expect(textOf('[data-hub-plan-head]')).toMatch(/^day \d{1,2}$/);
  });

  it('an archetype with no pattern, and an agent whose record is not there: no line and no example, and the run as it is', async () => {
    for (const none of [() => wears('degen'), () => { f.reads.agent = { ...f.reads.agent, agent: null, hasAgent: false }; }]) {
      f.reads = readsOf();
      none();
      await looksOn(site);
      expect([strip(), line(), playExample()]).toEqual(['3', '', null]);
      expect(run()).not.toBeNull();
      mounted.unmount();
      forgetHubPlansForTests();
      forgetRunLoopForTests();
    }
    mounted = null;
  });

  it('is said only while the agents are at work: not on a run that waits for tomorrow, nor with the connection cut', async () => {
    f.route.on.advance = good({ run: A.runPaused.run });
    await open(site, A.runPaused);
    expect([strip(), line(), playExample()]).toEqual(['3', '', null]);
    f.route.on.advance = CUT;
    await reload(site, RUNNING);
    expect([strip(), line(), playExample()]).toEqual(['3', '', null]);
    expect(textOf('[data-hub-plans-error] span')).toBe(PLANS.dropped);
  });

  it('through the minute\'s limit no step is running: the sentence rests with its place kept, and the button stays where it is', async () => {
    f.route.on.advance = refused(429, { error: 'rate_limited', retryAfter: 40 });
    await open(site, RUNNING);
    expect([strip(), line(), textOf('[data-hub-guide-line-kept]'), playExample() !== null]).toEqual(['3', '', GUIDE.strip.wait, true]);
    expect(textOf('[data-hub-plans-run-wait]')).toContain(PLANS.run.minutes);
  });

  it('"Close" goes back to the run and gives the button the focus; "Skip the guide" closes the example with the guide', async () => {
    await looksOn(site);
    await go(playExample());
    await go('[data-hub-guide-example-close]');
    expect([example(), run() !== null]).toEqual([null, true]);
    expect(document.activeElement).toBe(playExample());
    await go(playExample());
    await go(skip());
    expect([example(), strip(), run() !== null]).toEqual([null, null, true]);
    expect(marks()).toEqual({ over: true, pointers: false });
    expect(focusIn('[data-hub-book-panel]')).toBe(true);
  });

  it('the run is small over the example: its own words, and each company with its five ticks', async () => {
    const land = held(good({ run: { ...A.runUneven.run, movedAt: '2026-12-22T15:02:00.000Z' } }));
    f.route.on.advance = land;
    await open(site, { ...RUNNING, run: { ...RUNNING.run, forms: [], state: 'reading' } });
    f.route.on.advance = NEVER;
    await go(playExample());
    expect([says(), companies()]).toEqual([PLANS.run.stages.reading, []]);
    await land.land();
    expect(says()).toBe(PLANS.run.stages.filling);
    expect(companies()).toEqual([['NRTL', 'running', 4], ['CPVL', 'running', 1], ['HLDN', 'running', 2]]);
    expect(example()).not.toBeNull();
  });

  it('a run that ends while the example is open says so over it, and the player leaves it themselves', async () => {
    const ends = await looksOn(site);
    await go(playExample());
    await ends(DONE_THREE);
    expect([strip(), line(), example() !== null, planSheet()]).toEqual(['3', '', true, null]);
    expect(says()).toBe(PLANS.run.ready(3, DONE_THREE.run.direction));
    expect(companies().map(([, state, ticks]) => [state, ticks])).toEqual([['finished', 5], ['finished', 5], ['finished', 5]]);
    expect(textOf('[data-hub-guide-see]')).toBe(GUIDE.example.see);
    await go('[data-hub-guide-see]');
    expect([strip(), example(), planSheet() !== null]).toEqual(['4', null, true]);
    await go('[data-hub-sheet-close]');
    // Where the button was is the strip, which says what to do now.
    expect(document.activeElement).toBe(q('[data-hub-guide-strip]'));
  });

  it('with one plan it is "Close" that leads on, and one that was not finished is said so; with none it leads to the places', async () => {
    const ends = await looksOn(site);
    await go(playExample());
    await ends(DONE_ONE);
    expect([says(), q('[data-hub-guide-see]')]).toEqual([DONE_ONE.run.message, null]);
    expect(companies().map(([, state]) => state)).toEqual(['finished', 'not_finished']);
    expect(all('[data-hub-guide-run-company]')[1].textContent).toContain(PLANS.run.marks.failed);
    await go('[data-hub-guide-example-close]');
    expect([strip(), planSheet() !== null]).toEqual(['4', true]);

    mounted.unmount();
    forgetHubPlansForTests();
    forgetRunLoopForTests();
    const endsAgain = await looksOn(site);
    await go(playExample());
    await endsAgain(DONE_NONE);
    expect([says(), q('[data-hub-guide-see]')]).toEqual([DONE_NONE.run.message, null]);
    await go('[data-hub-guide-example-close]');
    expect([strip(), line(), q('[data-hub-guide-places]') !== null]).toEqual(['2', GUIDE.strip.nothing, true]);
    expect(document.activeElement).toBe(q('[data-hub-guide-strip]'));
  });

  it('the run\'s last tick lights before anything says that it has ended: the strip, the plan beside the thought, or the small run over the example', async () => {
    f.reduced = false;
    const [one, two, three] = DONE_THREE.run.forms.map((form) => ({ ...form, state: 'running' }));
    const nearly = { ...RUNNING, run: { ...RUNNING.run, forms: [one, two, { ...three, parts: [...three.parts.slice(0, -1), { ...three.parts.at(-1), state: 'not_verified' }] }] } };
    for (const small of [false, true]) {
      const ends = await looksOn(site, nearly);
      if (small) await go(playExample());
      frames.hold();
      await ends(DONE_THREE);
      await muchLater();
      expect([strip(), planSheet(), small ? says() : run() !== null, q('[data-hub-guide-see]')]).toEqual(['3', null, small ? PLANS.run.stages.filling : true, null]);
      frames.let();
      await vi.waitFor(async () => {
        await settle();
        expect(small ? [strip(), says(), q('[data-hub-guide-see]') !== null] : [strip(), planSheet() !== null]).toEqual(small ? ['3', PLANS.run.ready(3, DONE_THREE.run.direction), true] : ['4', true]);
      }, { timeout: 20_000, interval: 50 });
      // Nobody works on it any more, so its figure does not either.
      if (small) expect(moving('[data-hub-guide-run]')).toBe(0);
      mounted.unmount();
      forgetHubPlansForTests();
      forgetRunLoopForTests();
    }
    mounted = null;
  }, 45_000);

  it('the small run\'s figure rests while a sheet of the hub lies over the page', async () => {
    await looksOn(site);
    await go(playExample());
    expect(moving('[data-hub-guide-run]')).toBe(1);
    await tap('[data-hub-band-open="agent"]');
    expect([q('[data-hub-sheet-close]') !== null, moving('[data-hub-guide-run]')]).toEqual([true, 0]);
    await tap('[data-hub-sheet-close]');
    expect(moving('[data-hub-guide-run]')).toBe(1);
  });

  it('leaving for another of the hub\'s tabs closes the example: the run is there again, and nothing takes the focus on the way back', async () => {
    await looksOn(site);
    await go(playExample());
    await tabTo('Overview');
    expect(example()).toBeNull();
    await tabTo('Plans');
    expect([strip(), run() !== null, playExample() !== null]).toEqual(['3', true, true]);
    expect(document.activeElement).not.toBe(playExample());
  });
});

describe.each(SITES)('"You brought a thought. This is a plan.", at the %s site', (site) => {
  it('comes once, as the run this visit looked on at ends: the player\'s words beside the first plan\'s own', async () => {
    const ends = await looksOn(site);
    expect(planSheet()).toBeNull();
    await ends(DONE_THREE);
    const [first] = DONE_THREE.rows;
    expect(textOf('[role="dialog"] h2')).toBe(GUIDE.sheet.title);
    expect([textOf('[data-hub-guide-from]'), planSheet().textContent.includes(GUIDE.sheet.plan(first.name))]).toEqual([GUIDE.sheet.from.x, true]);
    expect(beside('idea')).toEqual([`"${WORDS}"`, GUIDE.sheet.reaches(first.name), first.idea]);
    expect(beside('wrong')).toEqual([GUIDE.sheet.neverSays, GUIDE.sheet.wrongFirst, `Wrong if ${first.test.line}.`]);
    expect(beside('watch')).toEqual([GUIDE.sheet.tomorrow, GUIDE.sheet.watches, GUIDE.sheet.checks(ATLAS, 'Wed Dec 30')]);
    expect(textOf('[data-hub-guide-plan-sheet-go]')).toBe('See my 3 plans');
    await go('[data-hub-guide-plan-sheet-go]');
    expect([planSheet(), strip(), line()]).toEqual([null, '4', GUIDE.strip.read(true, 'Diversifier')]);
    expect(document.activeElement).toBe(q('[data-hub-guide-strip]'));
    await tabTo('Overview');
    await tabTo('Plans');
    expect(planSheet()).toBeNull();
  });

  it('a thought typed in the player\'s own words, one plan, and a check day that has passed', async () => {
    const own = { place: 'own_words', thought: 'my power bill keeps going up' };
    const ends = await looksOn(site, { ...RUNNING, run: { ...RUNNING.run, startedFrom: own } });
    await ends({ ...DONE_ONE, run: { ...DONE_ONE.run, startedFrom: own }, rows: DONE_ONE.rows.map((r) => ({ ...r, startedFrom: own, checkDay: null, test: { ...r.test, line: 'the deal is cancelled.' } })) });
    expect(textOf('[data-hub-guide-from]')).toBe(GUIDE.sheet.from.own_words);
    expect(beside('idea')[0]).toBe(`"${own.thought}"`);
    // The sentence has one full stop, also with a test that was stored with its own.
    expect(beside('wrong')[2]).toBe('Wrong if the deal is cancelled.');
    expect(beside('watch')).toEqual([GUIDE.sheet.lookAgain, GUIDE.sheet.watches, 'Follow it, and Atlas keeps checking it.']);
    expect(textOf('[data-hub-guide-plan-sheet-go]')).toBe('See my plan');
    expect([strip(), line()]).toEqual(['4', GUIDE.strip.read(false, 'Diversifier')]);
  });

  it('the plan is named by the stock\'s short name, and the row about the company by its whole one', async () => {
    const ends = await looksOn(site);
    await ends(IN_FULL);
    expect(planSheet().textContent).toContain('The Northline Grid plan');
    expect(beside('idea')[1]).toBe(GUIDE.sheet.reaches('The Northline Grid Company, Inc.'));
  });

  it('a fact the plan does not have leaves its row out, never a line without it', async () => {
    const ends = await looksOn(site);
    await ends({ ...DONE_THREE, rows: DONE_THREE.rows.map((r) => ({ ...r, idea: null, test: null })) });
    expect([beside('idea'), beside('wrong'), beside('watch') !== null]).toEqual([null, null, true]);
    expect(planSheet().textContent).not.toMatch(/null|undefined|Wrong if/);
  });

  it('none for a run that had ended before, none without a thought, none for a run with no plan', async () => {
    await open(site, DONE_THREE);
    expect([strip(), planSheet()]).toEqual(['4', null]);
    const { startedFrom: _none, ...bare } = RUNNING.run;
    await reload(site, A.empty);
    mounted.unmount();
    forgetHubPlansForTests();
    const ends = await looksOn(site, { ...RUNNING, run: bare });
    await ends({ ...DONE_THREE, run: { ...DONE_THREE.run, startedFrom: undefined } });
    expect([strip(), planSheet()]).toEqual(['4', null]);
    mounted.unmount();
    forgetHubPlansForTests();
    forgetRunLoopForTests();
    const endsAgain = await looksOn(site);
    await endsAgain(DONE_NONE);
    expect([strip(), planSheet()]).toEqual(['2', null]);
  });

  it('waits while another of the tab\'s sheets is open, and comes as that is closed', async () => {
    const ends = await looksOn(site);
    await tap('[data-hub-band-open="agent"]');
    await ends(DONE_THREE);
    expect(planSheet()).toBeNull();
    await tap('[data-hub-sheet-close]');
    expect(planSheet()).not.toBeNull();
  });
});

const point = () => q('[data-hub-guide-point]')?.dataset.hubGuidePoint ?? null;
const pointSays = () => [textOf('[data-hub-guide-point] h3'), textOf('[data-hub-guide-point] p')];
const dots = () => all('[data-hub-guide-point-dot]').map((el) => el.dataset.hubGuidePointDot);
const next = () => go('[data-hub-guide-point-next]');
const closePoint = () => go('[data-hub-guide-point-close]');
const chart = (name) => good({ picture: PICTURES[name], code: null });
const page = () => q('[data-hub-plan-page]');
/** A plan of a run that had ended before: the guide is at part 4, and nothing stands in the way of its page. */
async function openPlan(site, { view = DONE_THREE, id = FIRST } = {}) {
  await open(site, view);
  await go(`[data-hub-plan-row="${id}"]`);
}
/** On to the pointer named. */
async function walkTo(at) { while (point() !== at) await next(); }

describe.each(SITES)('part 4, the pointers on a plan\'s page, at the %s site', (site) => {
  it('the line over the plans promises what the archetype sees on the chart only for one that has a pattern', async () => {
    for (const [codeId, name] of [['momentum_chaser', NAMES.momentum_chaser], ['degen', null]]) {
      for (const [view, several] of [[DONE_THREE, true], [DONE_ONE, false]]) {
        wears(codeId);
        await open(site, view);
        expect([strip(), line()]).toEqual(['4', GUIDE.strip.read(several, name)]);
        mounted.unmount();
        forgetHubPlansForTests();
        forgetRunLoopForTests();
      }
    }
    mounted = null;
  });

  it('one at a time, in their order, each at its own part; the last one closes them for good', async () => {
    await openPlan(site);
    const { points } = GUIDE;
    const seen = [
      ['idea', points.idea, points.ideaIs('Northline Grid', ATLAS, true)],
      ['wrong', points.wrong, points.wrongIs(ATLAS)],
      ['pattern', points.found('Diversifier'), points.foundIs(true)],
      ['follow', points.follow, points.followIs(true)],
    ];
    const at = { idea: DONE_THREE.rows[0].idea, wrong: P.free.form.fields.wrongIf.text, pattern: PLANS.chart.play, follow: PLANS.page.follow };
    for (const [i, [name, title, text]] of seen.entries()) {
      expect([point(), ...pointSays()]).toEqual([name, title, text]);
      expect(all('[data-hub-guide-point], [data-hub-guide-shade]')).toHaveLength(2);
      expect(textOf(`[data-hub-guide-place-of="${name}"][data-hub-guide-pointed]`)).toContain(at[name]);
      expect(dots()).toEqual(seen.map((_, n) => (n <= i ? 'on' : 'off')));
      const last = i === seen.length - 1;
      expect([q('[data-hub-guide-point-next]') === null, textOf('[data-hub-guide-point-close]')]).toEqual([last, last ? points.close : points.skip]);
      // The page had the focus as it opened; a card takes it only from the press that brought it.
      expect(focusIn('[data-hub-guide-point]')).toBe(i > 0);
      if (!last) await next();
    }
    await closePoint();
    expect([point(), q('[data-hub-guide-shade]'), marks()]).toEqual([null, null, { over: false, pointers: true }]);
    expect(document.activeElement).toBe(page());
    await go('[data-hub-plan-back]');
    await go('[data-hub-plan-row="run-form-2"]');
    expect([page() !== null, point()]).toEqual([true, null]);
    await reload(site, DONE_THREE);
    expect(strip()).toBe('4');
    await go(`[data-hub-plan-row="${FIRST}"]`);
    expect([page() !== null, point()]).toEqual([true, null]);
  });

  it('none stands under another sheet: it waits where it was, and comes back as that is closed', async () => {
    await openPlan(site);
    await next();
    await tap('[data-hub-band-open="agent"]');
    expect([q('[data-hub-sheet-close]') !== null, point(), q('[data-hub-guide-shade]')]).toEqual([true, null, null]);
    await tap('[data-hub-sheet-close]');
    expect([page() !== null, point()]).toEqual([true, 'wrong']);
  });

  it('"Skip" at the first ends them all, and Escape does too', async () => {
    await openPlan(site);
    await closePoint();
    expect([point(), marks()]).toEqual([null, { over: false, pointers: true }]);
    localStorage.clear();
    await reload(site, DONE_THREE);
    await go(`[data-hub-plan-row="${FIRST}"]`);
    await next();
    press(q('[data-hub-guide-point]'), 'Escape');
    await settle();
    expect([point(), marks()]).toEqual([null, { over: false, pointers: true }]);
    expect(document.activeElement).toBe(page());
    // The plan is still open: Escape closed the pointers and nothing else.
    expect(page()).not.toBeNull();
  });

  it('a part that is not there is passed over, and the last can always be closed', async () => {
    const names = async () => { const list = []; while (point()) { list.push(point()); if (!q('[data-hub-guide-point-next]')) break; await next(); } return list; };
    f.route.on.readChart = good(REFUSALS.form_not_finished);
    await openPlan(site);
    expect(await names()).toEqual(['idea', 'wrong', 'follow']);
    expect(dots()).toHaveLength(3);
    await reload(site, { ...DONE_THREE, rows: DONE_THREE.rows.map((r) => ({ ...r, idea: null })) });
    await go(`[data-hub-plan-row="${FIRST}"]`);
    expect(await names()).toEqual(['wrong', 'follow']);
    await closePoint();
    expect(point()).toBeNull();
  });

  it('an archetype with no pattern: no pointer at the chart, though it has one, and no way to an example', async () => {
    wears('degen');
    f.route.on.readChart = chart('D5');
    await openPlan(site);
    await walkTo('follow');
    expect([dots().length, q('[data-hub-guide-play-example]'), q('[data-hub-plan-line]') !== null]).toEqual([3, null, true]);
  });

  it('the walk does not wait for the chart: one that comes later has its pointer if the player has not gone past it', async () => {
    const late = held(chart('D1'));
    f.route.on.readChart = late;
    await openPlan(site);
    await next();
    expect([point(), dots().length]).toEqual(['wrong', 3]);
    await late.land();
    expect([point(), dots().length]).toEqual(['wrong', 4]);
    await next();
    expect(point()).toBe('pattern');
  });

  it('the chart draws its side of the page anew as it comes: the card there keeps the focus it had, and Escape still closes', async () => {
    const late = held(chart('D1'));
    f.route.on.readChart = late;
    await openPlan(site);
    await next();
    act(() => q('[data-hub-guide-point-next]').focus());
    await late.land();
    expect([point(), focusIn('[data-hub-guide-point]')]).toEqual(['wrong', true]);
    press(document.activeElement, 'Escape');
    await settle();
    expect([point(), document.activeElement === page()]).toEqual([null, true]);
  });

  it('a chart that comes while nobody is in the card takes the focus to nothing', async () => {
    const late = held(chart('D1'));
    f.route.on.readChart = late;
    await openPlan(site);
    await next();
    act(() => q('[data-hub-plan-back]').focus());
    await late.land();
    expect([point(), document.activeElement]).toEqual(['wrong', q('[data-hub-plan-back]')]);
  });

  it('a chart that comes after its place was passed is the next one all the same, and then the walk is over', async () => {
    const late = held(chart('D1'));
    f.route.on.readChart = late;
    await openPlan(site);
    await next();
    await next();
    expect([point(), dots(), textOf('[data-hub-guide-point-close]')]).toEqual(['follow', ['on', 'on', 'on'], GUIDE.points.close]);
    await late.land();
    expect([point(), dots(), textOf('[data-hub-guide-point-close]')]).toEqual(['follow', ['on', 'on', 'on', 'off'], GUIDE.points.skip]);
    await next();
    expect([point(), pointSays()[0], dots(), q('[data-hub-guide-point-next]')]).toEqual(['pattern', GUIDE.points.found('Diversifier'), ['on', 'on', 'on', 'on'], null]);
    await closePoint();
    expect(marks()).toEqual({ over: false, pointers: true });
  });

  it('when the last of them is the one that asks for the player, a press on Play ends the walk: none stands a second time, and the mark is kept', async () => {
    const late = held(chart('D1'));
    f.route.on.readChart = late;
    await openPlan(site);
    await next();
    await next();
    await late.land();
    await next();
    expect(point()).toBe('pattern');
    await go('[data-hub-plan-play]');
    expect(marks()).toBeNull();
    await go('[data-hub-plan-close]');
    expect([point(), marks()]).toEqual([null, { over: false, pointers: true }]);
  });

  it('a chart still on its way keeps the walk open, although all there is on the page is behind the player: no mark before its pointer was said', async () => {
    const late = held(chart('D1'));
    f.route.on.readChart = late;
    await openPlan(site);
    await next();
    await next();
    await late.land();
    await next();
    expect(point()).toBe('pattern');
    await go('[data-hub-plan-back]');
    const second = held(chart('D1'));
    f.route.on.readChart = second;
    await go('[data-hub-plan-row="run-form-2"]');
    expect([page() !== null, point(), marks()]).toEqual([true, null, null]);
    await second.land();
    expect([point(), q('[data-hub-guide-point-next]')]).toEqual(['pattern', null]);
  });

  it('nor does a plan with no chart end it, although all there is on that page is behind the player: the pointer they had not gone on from is said yet', async () => {
    const late = held(chart('D1'));
    f.route.on.readChart = late;
    await openPlan(site);
    await next();
    await next();
    await late.land();
    await next();
    expect(point()).toBe('pattern');
    await go('[data-hub-plan-back]');
    f.route.on.readChart = CUT;
    await go('[data-hub-plan-row="run-form-2"]');
    expect([page() !== null, point(), marks()]).toEqual([true, null, null]);
    await go('[data-hub-plan-back]');
    f.route.on.readChart = chart('D1');
    await go(`[data-hub-plan-row="${FIRST}"]`);
    expect(point()).toBe('pattern');
  });

  it('a page that opens with its chart on the way does not ask for the Follow first: the chart\'s own pointer comes with it, and takes no card\'s place; Escape before it comes ends nothing', async () => {
    f.route.on.readChart = chart('D5');
    await openPlan(site);
    await walkTo('follow');
    await go('[data-hub-plan-back]');
    // Another plan: there is nothing left to say but what its chart brings, and the Follow after it.
    const late = held(chart('D1'));
    f.route.on.readChart = late;
    await go('[data-hub-plan-row="run-form-2"]');
    expect([page() !== null, point(), marks()]).toEqual([true, null, null]);
    // Escape closes the card that stands, and there is none: it ends nothing.
    press(page(), 'Escape');
    await settle();
    expect(marks()).toBeNull();
    await late.land();
    expect([point(), pointSays()[0], dots()]).toEqual(['pattern', GUIDE.points.found('Diversifier'), ['on', 'on', 'on', 'off']]);
    await go('[data-hub-plan-back]');
    // The same page once more, at the pointer they had not gone on from.
    const again = held(chart('D1'));
    f.route.on.readChart = again;
    await go('[data-hub-plan-row="run-form-2"]');
    expect(point()).toBeNull();
    await again.land();
    expect(point()).toBe('pattern');
    await next();
    expect([point(), q('[data-hub-guide-point-next]')]).toEqual(['follow', null]);
  });

  it('with nothing new in the chart, or no chart at all, the Follow is asked for as that is known; asked for once more, the chart takes no card away', async () => {
    f.route.on.readChart = chart('D5');
    await openPlan(site);
    await walkTo('follow');
    await go('[data-hub-plan-back]');
    const none = held(chart('D5'));
    f.route.on.readChart = none;
    await go('[data-hub-plan-row="run-form-2"]');
    expect(point()).toBeNull();
    await none.land();
    expect([point(), q('[data-hub-guide-point-next]')]).toEqual(['follow', null]);
    await go('[data-hub-plan-back]');
    let drop;
    f.route.on.readChart = () => new Promise((_, reject) => { drop = () => reject(new TypeError('Failed to fetch')); });
    await go('[data-hub-plan-row="run-form-3"]');
    expect(point()).toBeNull();
    drop();
    await settle();
    expect(point()).toBe('follow');
    const late = held(chart('D1'));
    f.route.on.readChart = late;
    await go(link('Try again', page()));
    expect(f.route.named('readChart')).toHaveLength(4);
    expect([point(), textOf('[data-hub-guide-point-close]')]).toEqual(['follow', GUIDE.points.close]);
    await late.land();
    expect([point(), textOf('[data-hub-guide-point-close]')]).toEqual(['follow', GUIDE.points.skip]);
    await next();
    expect([point(), pointSays()[0]]).toEqual(['pattern', GUIDE.points.found('Diversifier')]);
  });

  it('with all of them behind the player, and the page left while its pattern plays, the next plan\'s chart is given its turn before the walk is over', async () => {
    const late = held(chart('D1'));
    f.route.on.readChart = late;
    await openPlan(site);
    await next();
    await next();
    await late.land();
    await next();
    await go('[data-hub-plan-play]');
    await go('[data-hub-plan-back]');
    expect([page(), marks()]).toEqual([null, null]);
    const none = held(chart('D5'));
    f.route.on.readChart = none;
    await go('[data-hub-plan-row="run-form-2"]');
    expect([page() !== null, point(), marks()]).toEqual([true, null, null]);
    await none.land();
    expect([point(), pointSays()[0], q('[data-hub-guide-point-next]')]).toEqual(['pattern', GUIDE.points.none, null]);
  });

  it('an archetype with no pattern waits for no chart', async () => {
    wears('degen');
    await openPlan(site);
    await walkTo('follow');
    await go('[data-hub-plan-back]');
    f.route.on.readChart = held(chart('D1'));
    await go('[data-hub-plan-row="run-form-2"]');
    expect(point()).toBe('follow');
  });

  it('that a plan has no pattern is said there too when one was found on another, which the player went past: a new plan starts at the first they have not seen', async () => {
    await openPlan(site);
    await walkTo('follow');
    await go('[data-hub-plan-back]');
    f.route.on.readChart = chart('D5');
    await go('[data-hub-plan-row="run-form-2"]');
    expect([point(), pointSays()[0], dots()]).toEqual(['pattern', GUIDE.points.none, ['on', 'on', 'on', 'off']]);
    await next();
    expect([point(), q('[data-hub-guide-point-next]')]).toEqual(['follow', null]);
  });

  it('the pointers go as the tab learns that another plan is followed: the page takes the focus the card had', async () => {
    await openPlan(site);
    const answer = held(planOf(FIRST));
    f.route.on.follow = answer;
    await go('[data-hub-plan-action="follow"]');
    await go('[data-hub-plan-back]');
    await go('[data-hub-plan-row="run-form-2"]');
    await next();
    expect([point(), focusIn('[data-hub-guide-point]')]).toEqual(['wrong', true]);
    f.route.on.list = good(afterFollow(DONE_THREE));
    await answer.land();
    await settle();
    expect([point(), document.activeElement === page()]).toEqual([null, true]);
  });

  it('a pattern played on one plan says nothing for another that has none: there the pointer still says so', async () => {
    await openPlan(site);
    await go('[data-hub-plan-play]');
    await go('[data-hub-plan-close]');
    await go('[data-hub-plan-back]');
    f.route.on.readChart = chart('D5');
    await go('[data-hub-plan-row="run-form-2"]');
    await walkTo('pattern');
    expect(pointSays()).toEqual([GUIDE.points.none, GUIDE.points.noneIs('Diversifier')]);
    await next();
    expect([point(), dots()]).toEqual(['follow', ['on', 'on', 'on', 'on']]);
  });

  it('F2 names the Evidence tab only when it has a source to show', async () => {
    f.route.on.readSession = good(P.free);
    await openPlan(site);
    expect(pointSays()[1]).toBe(GUIDE.points.ideaIs('Northline Grid', ATLAS, false));
  });

  it('with one plan to choose there is no other to go back for', async () => {
    await openPlan(site, { view: DONE_ONE });
    await walkTo('follow');
    expect(pointSays()[1]).toBe(GUIDE.points.followIs(false));
  });

  it('nor when the others left the board since: a plan of a run that stood still for a week', async () => {
    const run = { ...DONE_THREE.run, state: 'stopped', ending: 'week' };
    await openPlan(site, { view: { ...DONE_THREE, run, rows: DONE_THREE.rows.slice(0, 1), counts: { ...DONE_THREE.counts, toChoose: 1 } } });
    await walkTo('follow');
    expect(pointSays()[1]).toBe(GUIDE.points.followIs(false));
  });

  it('no name for the agent: the hub\'s own words for it', async () => {
    wears('diversifier', { name: null });
    await openPlan(site);
    expect(pointSays()[1]).toContain('Your agent wrote it');
  });

  it('while the pattern plays nothing stands over it, and Escape ends nothing; after it the walk goes on past the pointer that asked for it', async () => {
    await openPlan(site);
    await walkTo('pattern');
    await go('[data-hub-plan-play]');
    expect([q('[data-hub-plan-stage]').dataset.hubPlanStage, point(), q('[data-hub-guide-shade]')]).toEqual(['play', null, null]);
    // Escape closes the card that stands, and none does: the ones that are left are not lost by it.
    press(q('[data-hub-plan-stage]'), 'Escape');
    await settle();
    expect(marks()).toBeNull();
    await go('[data-hub-plan-close]');
    expect([point(), dots()]).toEqual(['follow', ['on', 'on', 'on', 'on']]);
    expect(focusIn('[data-hub-guide-point]')).toBe(true);
    // Opened before its pointer came: the same, and the ones before it are not lost.
    localStorage.clear();
    await reload(site, DONE_THREE);
    await go(`[data-hub-plan-row="${FIRST}"]`);
    expect(point()).toBe('idea');
    await go('[data-hub-plan-play]');
    expect(point()).toBeNull();
    await go('[data-hub-plan-close]');
    expect([point(), dots()]).toEqual(['idea', ['on', 'on', 'off', 'off']]);
  });

  it('nothing to play: the pointer says so, and the example opens over the page, asks nobody, and leaves the pointer where it was', async () => {
    f.route.on.readChart = chart('D5');
    await openPlan(site);
    await walkTo('pattern');
    const pointed = q('[data-hub-guide-place-of="pattern"][data-hub-guide-pointed]');
    // The card lies under both, so it never lies on the button.
    expect([pointed.contains(q('[data-hub-plan-line]')), pointed.contains(q('[data-hub-guide-play-example]'))]).toEqual([true, true]);
    const before = calls();
    await go('[data-hub-guide-play-example]');
    const sheet = q('[role="dialog"]');
    expect(sheet.querySelector('[data-hub-guide-example="sheet"]')).not.toBeNull();
    for (const words of [GUIDE.example.tag, GUIDE.example.title('Diversifier'), GUIDE.example.lead.diversifier(50), GUIDE.example.stock, GUIDE.example.end]) expect(sheet.textContent).toContain(words);
    expect(sheet.textContent).not.toMatch(REAL_DAY);
    expect([point(), calls()]).toEqual([null, before]);
    await go('[data-hub-sheet-close]');
    expect([q('[role="dialog"]'), point()]).toEqual([null, 'pattern']);
    expect(document.activeElement).toBe(q('[data-hub-guide-play-example]'));
  });

  it('the example closed after the guide came to an end under it: "Play the example" is gone, so the plan\'s page takes the focus', async () => {
    f.route.on.readChart = chart('D5');
    await openPlan(site);
    await go('[data-hub-guide-play-example]');
    // A plan was followed in another browser: the tab reads it as the player comes back to the app.
    f.route.on.list = good(afterFollow(DONE_THREE, 'run-form-3'));
    vi.setSystemTime(Date.now() + 3_600_000);
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    await settle();
    expect([q('[role="dialog"]') !== null, q('[data-hub-guide-play-example]')]).toEqual([true, null]);
    await go('[data-hub-sheet-close]');
    expect([q('[role="dialog"]'), document.activeElement === page()]).toEqual([null, true]);
  });

  it('Escape in the example closes the example, and the pointers stay', async () => {
    f.route.on.readChart = chart('D5');
    await openPlan(site);
    await go('[data-hub-guide-play-example]');
    press(q('[role="dialog"]'), 'Escape');
    await settle();
    expect([q('[role="dialog"]'), point()]).toEqual([null, 'idea']);
    expect(localStorage.getItem(guideStorageKey(UID))).toBeNull();
  });

  it('"Play the example" outlasts the pointers, and not the guide', async () => {
    f.route.on.readChart = chart('D5');
    await openPlan(site);
    await closePoint();
    expect(q('[data-hub-guide-play-example]')).not.toBeNull();
    localStorage.setItem(guideStorageKey(UID), JSON.stringify({ over: true, pointers: false }));
    await reload(site, DONE_THREE);
    await go(`[data-hub-plan-row="${FIRST}"]`);
    expect([page() !== null, guideParts()]).toEqual([true, []]);
  });

  it('two tabs of one browser: a guide skipped in the other one stays over when the pointers are closed here', async () => {
    await openPlan(site);
    localStorage.setItem(guideStorageKey(UID), JSON.stringify({ over: true, pointers: false }));
    await closePoint();
    expect(marks()).toEqual({ over: true, pointers: true });
    await reload(site, DONE_THREE);
    expect(guideParts()).toEqual([]);
  });
});

describe('what the pointer at the chart says, by what the chart shows', () => {
  const { points } = GUIDE;
  const [TF, DIV] = ['Trend Follower', 'Diversifier'];
  it.each([
    ['its pattern, with a stop and a target', 'momentum_chaser', 'T1', points.found(TF), points.foundIs(true)],
    ['its pattern, with a stop alone', 'momentum_chaser', 'T2', points.found(TF), points.foundIs(false)],
    ['its pattern, with neither', 'momentum_chaser', 'T3', points.found(TF), points.foundIs(false)],
    ['a part of it', 'momentum_chaser', 'T4', points.part(TF), points.partIs],
    ['nothing', 'momentum_chaser', 'T7', points.none, points.noneIs(TF)],
    ['its pattern, with a stop and a target', 'diversifier', 'D1', points.found(DIV), points.foundIs(true)],
    ['its pattern, with a stop alone', 'diversifier', 'D2', points.found(DIV), points.foundIs(false)],
    ['a part of it', 'diversifier', 'D4', points.part(DIV), points.partIs],
    ['nothing', 'diversifier', 'D5', points.none, points.noneIs(DIV)],
  ])('%s (%s, %s)', async (_what, archetype, name, title, text) => {
    wears(archetype);
    f.route.on.readChart = chart(name);
    await openPlan('desktop');
    await walkTo('pattern');
    expect(pointSays()).toEqual([title, text]);
    // "Press Play" is said only with something to press, and "Play the example" only with nothing.
    expect([q('[data-hub-plan-play]') !== null, q('[data-hub-guide-play-example]') !== null]).toEqual([text.includes('Press Play'), !text.includes('Press Play')]);
  });

  it.each([
    ['the server has none', () => good({ picture: PICTURES.none_too_little_history, code: null })],
    ['the server refuses it', () => good(REFUSALS.plan_unreadable)],
    ['it is switched off', () => good(REFUSALS.off)],
    ['it was not judged', () => chart('splitInside')],
    ['the connection was cut', () => CUT],
  ])('no word about a pattern when %s', async (_what, answer) => {
    wears('momentum_chaser');
    f.route.on.readChart = answer();
    await openPlan('desktop');
    await walkTo('follow');
    expect(dots()).toHaveLength(3);
  });
});

const followed = () => q('[data-hub-guide-followed]');
async function follow({ view = DONE_THREE, id = FIRST, date = '2026-12-30' } = {}) {
  f.route.on.follow = planOf(id, date);
  f.route.on.list = good(afterFollow(view, id, date));
  await go('[data-hub-plan-action="follow"]');
}

describe.each(SITES)('part 5, right after the first Follow, at the %s site', (site) => {
  it('stands in the page\'s place with the server\'s day; the mark is kept at once, so a reload is today\'s tab', async () => {
    await openPlan(site);
    await follow();
    expect([page(), textOf('[data-hub-guide-followed] h2')]).toEqual([null, GUIDE.followed.title('Northline Grid')]);
    expect(followed().textContent).toContain(GUIDE.followed.bought);
    expect(textOf('[data-hub-guide-nights]')).toBe(GUIDE.followed.nights('Diversifier'));
    expect(textOf('[data-hub-guide-check]')).toBe(`Wed Dec 30${GUIDE.followed.checks(ATLAS)}`);
    expect(all('[data-hub-guide-question]').map((el) => el.textContent)).toEqual(GUIDE.followed.questions.map(({ ask, how }, i) => `${i + 1}${ask}${how('Diversifier')}`));
    expect(textOf('[data-hub-guide-other]')).toBe(GUIDE.followed.openOther('Coppervale Cable'));
    expect(document.activeElement).toBe(q('[data-hub-guide-head]'));
    expect(marks()).toEqual({ over: true, pointers: false });
    await reload(site, afterFollow(DONE_THREE));
    expect([guideParts(), q('[data-hub-plans-box]') !== null]).toEqual([[], true]);
  });

  it('a check day that has passed is the next market night, never a day the screen counts', async () => {
    await openPlan(site);
    await follow({ date: null });
    expect(textOf('[data-hub-guide-check-day]')).toBe(GUIDE.followed.nextNight);
    expect(followed().textContent).not.toMatch(REAL_DAY);
  });

  it('left open until that day has passed, it says so too, from the tab\'s next read', async () => {
    await openPlan(site);
    await follow();
    expect(textOf('[data-hub-guide-check-day]')).toBe('Wed Dec 30');
    f.route.on.list = good(afterFollow(DONE_THREE, FIRST, null));
    vi.setSystemTime(Date.UTC(2026, 11, 31, 15));
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    await settle();
    expect(textOf('[data-hub-guide-check-day]')).toBe(GUIDE.followed.nextNight);
  });

  it('the stock is said by its short name, on the page, after its Follow, and on the way to the other plan', async () => {
    await openPlan(site, { view: IN_FULL });
    expect(pointSays()[1]).toBe(GUIDE.points.ideaIs('Northline Grid', ATLAS, true));
    await follow({ view: IN_FULL });
    expect(textOf('[data-hub-guide-followed] h2')).toBe('You follow Northline Grid. Now your agents watch it for you.');
    expect(textOf('[data-hub-guide-other]')).toBe('Open the Coppervale Cable plan');
  });

  it('a Follow that the server answers with a plan stopped already: nobody watches it, so nothing says so; its page does, and the guide is over', async () => {
    await openPlan(site);
    f.route.on.follow = good({ plan: { ...P.stopped.plan, planId: FIRST }, replay: true });
    f.route.on.list = good({ ...DONE_THREE, rows: afterFollow(DONE_THREE).rows.map((r) => (r.kind === 'followed' ? { ...r, ended: 'You stopped following it on Dec 23' } : r)), counts: { ...DONE_THREE.counts, toChoose: 2 } });
    await go('[data-hub-plan-action="follow"]');
    expect([followed(), page()?.dataset.hubPlanPage, guideParts(), marks()]).toEqual([null, 'followed', [], { over: true, pointers: false }]);
    expect(page().textContent).toContain(P.stopped.plan.story.at(-1).text);
    await go('[data-hub-plan-back]');
    expect([page(), guideParts()]).toEqual([null, []]);
  });

  it('an archetype with no pattern reads no chart here: no night of its own and two questions; without another plan, one way on', async () => {
    wears('degen', { name: null });
    await openPlan(site, { view: DONE_ONE });
    await follow({ view: DONE_ONE });
    expect([q('[data-hub-guide-nights]'), all('[data-hub-guide-question]').length, q('[data-hub-guide-other]')]).toEqual([null, 2, null]);
    expect(textOf('[data-hub-guide-check]')).toContain('Your agent checks the idea every five market days');
    expect(followed().textContent).not.toContain('Speculator');
  });

  it('its figure rests while a sheet of the hub lies over it', async () => {
    await openPlan(site);
    await follow();
    expect(moving('[data-hub-guide-followed]')).toBe(1);
    await tap('[data-hub-band-open="agent"]');
    expect([q('[data-hub-sheet-close]') !== null, moving('[data-hub-guide-followed]')]).toEqual([true, 0]);
    await tap('[data-hub-sheet-close]');
    expect(moving('[data-hub-guide-followed]')).toBe(1);
  });

  it('a Follow that did not go through changes nothing: the page, its line and its pointers are there, and no mark is kept', async () => {
    await openPlan(site);
    f.route.on.follow = refused(409, P.full);
    await go('[data-hub-plan-action="follow"]');
    expect([page() !== null, followed(), point()]).toEqual([true, null, 'idea']);
    expect(page().textContent).toContain(P.full.message);
    expect(localStorage.getItem(guideStorageKey(UID))).toBeNull();
  });

  it('a Follow whose answer comes after the player went back ends the guide too: the mark is kept as the tab shows the plan', async () => {
    await openPlan(site);
    const answer = held(planOf(FIRST));
    f.route.on.follow = answer;
    await go('[data-hub-plan-action="follow"]');
    await go(all('[data-hub-plan-page] button').find((b) => b.textContent === PLANS.page.back));
    expect([strip(), localStorage.getItem(guideStorageKey(UID))]).toEqual(['4', null]);
    f.route.on.list = good(afterFollow(DONE_THREE));
    await answer.land();
    await settle();
    expect([guideParts(), marks()]).toEqual([[], { over: true, pointers: false }]);
    // Stopped since, and gone from the tab.
    await reload(site, A.empty);
    expect(guideParts()).toEqual([]);
  });

  it('the owner of a book, who is asked for no note, has today\'s pages: no pointer, no example, and no mark for a plan they follow', async () => {
    f.route.on.book = OWNER_BOOK;
    f.route.on.readChart = chart('D5');
    for (const view of [DONE_THREE, afterFollow(DONE_THREE)]) {
      await open(site, ownersOf(view));
      await tabTo('Plans');
      expect([q('[data-hub-plans-box]') !== null, guideParts()]).toEqual([true, []]);
      await go('[data-hub-plan-row="run-form-2"]');
      expect([page() !== null, guideParts(), localStorage.getItem(guideStorageKey(UID))]).toEqual([true, [], null]);
      mounted.unmount();
      forgetHubPlansForTests();
      forgetRunLoopForTests();
    }
    mounted = null;
  });

  it('a plan followed before the guide came, or in another browser, ends it for good', async () => {
    await open(site, A.boardFollowing);
    expect([guideParts(), marks()]).toEqual([[], { over: true, pointers: false }]);
    await reload(site, A.empty);
    expect(guideParts()).toEqual([]);
  });

  it('a plan followed while the agents are still at work: the end shows them, and keeps how it ended', async () => {
    const [one, two] = DONE_THREE.rows;
    const [a, b, c] = DONE_THREE.run.forms;
    // The third one is not finished: today's tab keeps its box, and the words on how the run ended.
    const ended = { ...DONE_THREE.run, forms: [a, b, { ...c, state: 'not_finished', line: 'No dated fact was found for it.' }], finished: 2, message: '2 of 3 plans are finished. The other could not be finished.' };
    const land = held(good({ run: ended }));
    f.route.on.advance = land;
    const forms = [DONE_THREE.run.forms[0], ...RUNNING.run.forms.slice(1)];
    const view = { ...RUNNING, run: { ...RUNNING.run, forms, finished: 1 }, rows: [one], counts: { ...RUNNING.counts, toChoose: 1 } };
    await open(site, view);
    f.route.on.advance = NEVER;
    expect([strip(), rowIds()]).toEqual(['3', [FIRST]]);
    await go(`[data-hub-plan-row="${FIRST}"]`);
    await follow({ view });
    await go('[data-hub-guide-where]');
    expect([strip(), run() !== null, rowIds()]).toEqual(['5', true, [FIRST]]);
    f.route.on.list = good(afterFollow({ ...DONE_THREE, run: ended, rows: [one, two], counts: { ...DONE_THREE.counts, toChoose: 2 } }));
    await land.land();
    await settle();
    expect([strip(), textOf('[data-hub-plans-run-result]')]).toEqual(['5', ended.message]);
    await go('[data-hub-guide-finish]');
    expect([guideParts(), textOf('[data-hub-plans-run-result]')]).toEqual([[], ended.message]);
  });

  it('a run that ends while "You follow" stands is drawn at the end all the same: how it ended was not seen yet', async () => {
    const [one, two] = DONE_THREE.rows;
    const [a, b, c] = DONE_THREE.run.forms;
    const ended = { ...DONE_THREE.run, forms: [a, b, { ...c, state: 'not_finished', line: 'No dated fact was found for it.' }], finished: 2, message: '2 of 3 plans are finished. The other could not be finished.' };
    const land = held(good({ run: ended }));
    f.route.on.advance = land;
    const view = { ...RUNNING, run: { ...RUNNING.run, forms: [a, ...RUNNING.run.forms.slice(1)], finished: 1 }, rows: [one], counts: { ...RUNNING.counts, toChoose: 1 } };
    await open(site, view);
    f.route.on.advance = NEVER;
    await go(`[data-hub-plan-row="${FIRST}"]`);
    await follow({ view });
    f.route.on.list = good(afterFollow({ ...DONE_THREE, run: ended, rows: [one, two], counts: { ...DONE_THREE.counts, toChoose: 2 } }));
    await land.land();
    await settle();
    expect([followed() !== null, run()]).toEqual([true, null]);
    await go('[data-hub-guide-where]');
    expect([strip(), textOf('[data-hub-plans-run-result]')]).toEqual(['5', ended.message]);
  });

  it('a run begun elsewhere while "You follow" stands is at the end too, and stays there once it is over; the one that had nothing left to show is not', async () => {
    await openPlan(site);
    await follow();
    const other = { ...RUNNING.run, runId: 'run-2', direction: 'copper wire', forms: RUNNING.run.forms.map((form, i) => ({ ...form, sessionId: `other-${i}` })) };
    const over = { ...DONE_NONE.run, runId: 'run-2', direction: 'copper wire', forms: [] };
    const end = held(good({ run: over }));
    f.route.on.advance = end;
    f.route.on.list = good({ ...afterFollow(DONE_THREE), run: other });
    vi.setSystemTime(Date.now() + 3_600_000);
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    await settle();
    expect([followed() !== null, run()]).toEqual([true, null]);
    await go('[data-hub-guide-where]');
    expect([strip(), run()?.textContent.includes('copper wire')]).toEqual(['5', true]);
    f.route.on.list = good({ ...afterFollow(DONE_THREE), run: over });
    await end.land();
    await settle();
    expect([strip(), textOf('[data-hub-plans-run-result]')]).toEqual(['5', over.message]);
  });

  it('"Show me where I see it" is the half it lives in, with the strip\'s last part and one way out; then today\'s tab', async () => {
    await openPlan(site);
    await follow();
    await go('[data-hub-guide-where]');
    expect([strip(), line(), textOf('[data-hub-guide-finish]'), skip() ?? null]).toEqual(['5', 'This is where the plans you follow live.', GUIDE.end.finish, null]);
    expect([rowIds(), run(), q('[data-hub-plans-box]')]).toEqual([[FIRST], null, null]);
    expect(document.activeElement).toBe(q(`[data-hub-plan-row="${FIRST}"]`));
    // The row was brought to the middle, and then the strip over it on to the screen.
    expect(scrolls.at(-1)[0]).toBe(q('[data-hub-guide-strip]'));
    await go('[data-hub-guide-finish]');
    expect([guideParts(), q('[data-hub-plans-box]') !== null]).toEqual([[], true]);
    expect(focusIn('[data-hub-book-panel]')).toBe(true);
    // Its row opens in place; the plan's own page is one press further.
    await openFollowed(FIRST);
    expect([page()?.dataset.hubPlanPage, guideParts()]).toEqual(['followed', []]);
  });

  it('how a run ended that was over before the Follow steps aside there, and is said again once the guide is finished', async () => {
    const ended = DONE_ONE.run.message;
    await open(site, DONE_ONE);
    expect([strip(), textOf('[data-hub-plans-run-result]')]).toEqual(['4', ended]);
    await go(`[data-hub-plan-row="${FIRST}"]`);
    await follow({ view: DONE_ONE });
    await go('[data-hub-guide-where]');
    expect([strip(), rowIds(), run()]).toEqual(['5', [FIRST], null]);
    await go('[data-hub-guide-finish]');
    expect([guideParts(), textOf('[data-hub-plans-run-result]')]).toEqual([[], ended]);
  });

  it('the last sentence is said over the half it is about, and there only; the way out stays', async () => {
    await openPlan(site);
    await follow();
    await go('[data-hub-guide-where]');
    expect(line()).toBe(GUIDE.end.where);
    await tap('[data-hub-plans-choice="half:choose"]');
    expect([strip(), line(), textOf('[data-hub-guide-line-kept]'), q('[data-hub-guide-finish]') !== null]).toEqual(['5', '', GUIDE.end.where, true]);
    await tap('[data-hub-plans-choice="half:followed"]');
    expect(line()).toBe(GUIDE.end.where);
  });

  it('a run that ended while a plan of it was open has its last ticks still to light: the end draws it, and once they are lit no plan is held back', async () => {
    f.reduced = false;
    const [one] = DONE_THREE.rows;
    const land = held(good({ run: DONE_THREE.run }));
    f.route.on.advance = land;
    const forms = [DONE_THREE.run.forms[0], ...RUNNING.run.forms.slice(1)];
    await open(site, { ...RUNNING, run: { ...RUNNING.run, forms, finished: 1 }, rows: [one], counts: { ...RUNNING.counts, toChoose: 1 } });
    f.route.on.advance = NEVER;
    await go(`[data-hub-plan-row="${FIRST}"]`);
    f.route.on.list = good(DONE_THREE);
    await land.land();
    await settle();
    await follow();
    frames.hold();
    await go('[data-hub-guide-where]');
    expect([strip(), run() !== null]).toEqual(['5', true]);
    frames.let();
    // The run draws nothing once its last tick is lit and its plans are all on the board (sections/RunPanel.jsx).
    await vi.waitFor(async () => { await settle(); expect(run()).toBeNull(); }, { timeout: 20_000, interval: 100 });
    await tap('[data-hub-plans-choice="half:choose"]');
    expect(rowIds()).toEqual(['run-form-2', 'run-form-3']);
  });

  it('"Open the other plan" goes there, and the guide is over: no pointer, and a second Follow is today\'s', async () => {
    await openPlan(site);
    await follow();
    await go('[data-hub-guide-other]');
    expect([page()?.dataset.hubPlanPage, page()?.textContent.includes('Coppervale Cable'), guideParts()]).toEqual(['choose', true, []]);
    await follow({ view: afterFollow(DONE_THREE), id: 'run-form-2' });
    expect([page()?.dataset.hubPlanPage, followed()]).toEqual(['followed', null]);
  });

  it('is still there after another of the hub\'s tabs was open, and takes no focus on the way back', async () => {
    await openPlan(site);
    await follow();
    await tabTo('Overview');
    await tabTo('Plans');
    expect(followed()).not.toBeNull();
    expect(focusIn('[data-hub-guide-followed]')).toBe(false);
  });

  it('a player whose guide is over, or who followed a plan before, follows as today', async () => {
    localStorage.setItem(guideStorageKey(UID), JSON.stringify({ over: true, pointers: false }));
    await openPlan(site);
    await follow();
    expect([page()?.dataset.hubPlanPage, followed()]).toEqual(['followed', null]);
    localStorage.clear();
    const before = afterFollow(DONE_THREE, 'run-form-3');
    await reload(site, before);
    expect(guideParts()).toEqual([]);
    await tap('[data-hub-plans-choice="half:choose"]');
    await go(`[data-hub-plan-row="${FIRST}"]`);
    await follow({ view: before });
    expect([page()?.dataset.hubPlanPage, followed()]).toEqual(['followed', null]);
    // Kept as the tab showed the plan of before.
    expect(marks()).toEqual({ over: true, pointers: false });
  });
});

describe('what moves, and what does not with reduced motion', () => {
  const arrived = () => all('[data-hub-guide-arrives]').map((el) => el.dataset.hubGuideArrives);
  const drawnAt = (sel) => Number(q(sel).style.opacity);

  it('the example plays from its first days; with reduced motion it opens on its last', async () => {
    f.reduced = false;
    await looksOn('desktop');
    frames.hold();
    await go(playExample());
    expect(all('[data-hub-guide-example] [data-hub-plan-candle]').length).toBeLessThan(60);
    expect(q('[data-hub-guide-example] [data-hub-plan-tile]')).toBeNull();
    // And it plays: the next frame is asked for.
    expect(q('[data-hub-guide-example] [data-hub-plan-play]').dataset.hubPlanPlay).toBe('pause');
    f.reduced = true;
    mounted.unmount();
    frames.let();
    forgetHubPlansForTests();
    forgetRunLoopForTests();
    await looksOn('desktop');
    await go(playExample());
    expect(all('[data-hub-guide-example] [data-hub-plan-candle]')).toHaveLength(60);
    expect(all('[data-hub-guide-example] [data-hub-plan-tile]')).toHaveLength(2);
  });

  it('the plan beside the thought comes in row by row, and a tap brings all; with reduced motion they are there', async () => {
    for (const reduced of [false, true]) {
      f.reduced = reduced;
      const ends = await looksOn('desktop', { ...RUNNING, run: { ...RUNNING.run, forms: DONE_THREE.run.forms.map((form) => ({ ...form, state: 'running' })) } });
      frames.hold();
      await ends(DONE_THREE);
      expect(arrived()).toEqual(reduced ? ['here', 'here', 'here'] : ['here', 'waits', 'waits']);
      if (!reduced) await tap(planSheet());
      expect(arrived()).toEqual(['here', 'here', 'here']);
      mounted.unmount();
      frames.let();
      forgetHubPlansForTests();
      forgetRunLoopForTests();
    }
    mounted = null;
  });

  it('a pointer glides in and up to its part; with reduced motion it is there', async () => {
    for (const reduced of [false, true]) {
      f.reduced = reduced;
      frames.hold();
      await openPlan('desktop');
      // Before its first frame: still to come, or there.
      for (const sel of ['[data-hub-guide-point]', '[data-hub-guide-shade]']) expect(drawnAt(sel), sel).toBe(reduced ? 1 : 0);
      const [, how] = scrolls.filter(([el]) => el === q('[data-hub-guide-point]')).at(-1);
      expect(how).toEqual({ block: 'nearest', behavior: reduced ? 'instant' : 'smooth' });
      frames.let();
      await vi.waitFor(async () => { await settle(); for (const sel of ['[data-hub-guide-point]', '[data-hub-guide-shade]']) expect(drawnAt(sel), sel).toBe(1); }, { timeout: 20_000, interval: 50 });
      mounted.unmount();
      forgetHubPlansForTests();
      forgetRunLoopForTests();
    }
    mounted = null;
  });

  it('after the first Follow the parts come in one after another, and a tap brings all; with reduced motion they are there', async () => {
    for (const reduced of [false, true]) {
      f.reduced = reduced;
      localStorage.clear();
      await openPlan('desktop');
      frames.hold();
      await follow();
      expect(arrived()).toEqual(reduced ? Array(6).fill('here') : ['here', ...Array(5).fill('waits')]);
      // The way on is there from the start.
      expect(q('[data-hub-guide-where]').closest('[data-hub-guide-arrives]')).toBeNull();
      if (!reduced) await tap(followed());
      expect(arrived()).toEqual(Array(6).fill('here'));
      mounted.unmount();
      frames.let();
      forgetHubPlansForTests();
      forgetRunLoopForTests();
    }
    mounted = null;
  });
});
