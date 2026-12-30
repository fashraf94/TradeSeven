// @vitest-environment jsdom
//
// src/components/CommandCenter/CommandCenterHub.guideStart.jsdom.test.jsx
//
// The onboarding guide with its switch on, in the connected hub at both sites: MEET, THE STRIP, THE PLACES AND THE THOUGHT (the go of Dec 24,
// 2026, session 1). What the words are is hub/guideCopy.test.js's, which part it is hub/guideModel.test.js's; here is what a player sees and
// what a press sends.

import React, { act } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const f = vi.hoisted(() => ({ reduced: true, reads: null, route: null, lock: null, hidden: false, changes: [], change: null }));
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
vi.mock('../../config/featureFlags', async (importOriginal) => ({ ...(await importOriginal()), get LEAGUE_HIDE_ENABLED() { return f.hidden; } }));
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
vi.mock('../../services/leagueLockService', () => ({ subscribeLeagueLock: (uid, onLock, onFail) => { f.lock?.(onLock, onFail); return () => {}; } }));
vi.mock('../../services/hypothesisVersionService', () => ({ listHypothesisVersions: async () => ({ watchlistId: 'wl-1', currentVersion: 0, versions: [], research: [] }) }));
vi.mock('../../hooks/useDailyRegimeBrief', () => ({ default: function useDailyRegimeBrief() { return { dailyBrief: null, keyEvents: [], themes: [], forDate: null, generatedAt: null, isStale: false, loading: true, error: null, refetch: () => {} }; } }));
vi.mock('../../utils/fetchWithAuth', () => ({
  fetchWithAuth: async (url, opts) => {
    if (url !== '/api/agent/change-archetype') return f.route.answer(url, opts);
    const body = JSON.parse(opts.body);
    f.changes.push(body);
    const a = await f.change(body);
    return { ok: a.status === 200, status: a.status, json: async () => a.body };
  },
}));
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
import { GUIDE_COPY as GUIDE } from './hub/guideCopy';
import { guideStorageKey } from './hub/useGuideMarks';
import { STARTED_FROM_PLACES, STARTED_FROM_MAX } from '../../../api/_utils/directionPlans/startedFrom.js';
import { OWN_WORDS, THOUGHT_MAX } from './sections/GuideThought';
import { PLANS_ANSWERS as A } from './__fixtures__/plansFixtures';
import { CUT, NEVER, NOW, SITES, UID, all, good, held, openHub, panel, plansRoute, q, readsOf, refused, settle, tap, textOf } from './__fixtures__/plansHubKit';
import { DONE_NONE, DONE_ONE, FROM_X, OWNER_BOOK, RUNNING, WORDS, forgetBook, line, link, ownersOf, place, skip, strip, typeIn } from './__fixtures__/guideKit';
import { injectTokens, installFakeLayout, mountFakeBottomNav } from './__fixtures__/hubTestKit';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let layout;
let mounted;
let removeNav;
let removeTokens;
let errorSpy;
const free = (onLock) => onLock({ locked: false, groupId: null, status: null, endsAtMs: null });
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
  Object.assign(f, { reduced: true, reads: readsOf(), lock: free, hidden: false, changes: [], change: async (body) => ({ status: 200, body: { ...body, idempotent: false } }) });
  f.route.reset();
  mounted = null;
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
  vi.restoreAllMocks();
  vi.useRealTimers();
  expect(thrown).toEqual([]);
});

const open = async (site, view) => { if (view) f.route.on.list = good(view); mounted = await openHub(CommandCenterHub, site, layout); };
/** Longer than any one part of the guide takes to come in, or a tick to light, on the clock of the computer the tests run on. */
const muchLater = () => act(() => new Promise((done) => { setTimeout(done, 700); }));

const goMeet = () => q('[data-hub-guide-meet-go]');
const pickOf = (code) => q(`[data-hub-guide-pick="${code}"]`);
const chosen = () => all('[data-hub-guide-pick][aria-pressed="true"]').map((el) => el.dataset.hubGuidePick);
const note = () => q('[data-hub-plans-notice]');
const wears = (archetype, over = {}) => { f.reads.agent = { ...f.reads.agent, agent: { ...f.reads.agent.agent, archetype, ...over } }; };
const today = () => q('[data-hub-plans-box]');
const ENDS = Date.UTC(2026, 11, 30, 21);
const inWeek = (onLock) => onLock({ locked: true, groupId: 'g1', status: 'registered', endsAtMs: ENDS });
/** How many figures move in a part of the page. */
const moving = (sel) => all(`${sel} [data-given-paused="false"]`).length;

describe.each(SITES)('part 1, Meet, at the %s site', (site) => {
  it('stands in the place of the card, and the archetype they have is chosen already: Continue opens the note and sends nothing', async () => {
    await open(site, A.noticeDue);
    expect(q('[data-hub-plans-notice-card]')).toBeNull();
    expect(strip()).toBeNull();
    expect(chosen()).toEqual(['diversifier']);
    expect(textOf('[data-hub-guide-meet-line]')).toBe(GUIDE.meet.later);
    expect(q('[data-hub-guide-traits]')).toBeNull();
    await tap(goMeet());
    expect(note()).not.toBeNull();
    expect(f.changes).toEqual([]);
    await tap('[data-hub-plans-notice-accept]');
    expect(f.route.named('notice')).toHaveLength(1);
  });

  it('offers the two and no other. With another archetype nobody goes on without a pick, and the pick says what it replaces', async () => {
    wears('degen');
    await open(site, A.noticeDue);
    expect(all('[data-hub-guide-pick]').map((el) => el.dataset.hubGuidePick)).toEqual(['momentum_chaser', 'diversifier']);
    expect(chosen()).toEqual([]);
    expect(textOf('[data-hub-guide-meet-name="gold"]')).toBe(GUIDE.meet.pick);
    expect(textOf('[data-hub-guide-meet-line]')).toBe(GUIDE.meet.pickFirst);
    expect(goMeet().disabled).toBe(true);
    await tap(pickOf('momentum_chaser'));
    expect(chosen()).toEqual(['momentum_chaser']);
    expect(textOf('[data-hub-guide-traits]')).toBe('This also replaces your agent\'s traits with Trend Follower\'s starter set.');
    expect(textOf('[data-hub-guide-meet-line]')).toBe(GUIDE.meet.later);
    expect(f.changes).toEqual([]);
    await tap(goMeet());
    // The League loadout is the ranked agent, the one the plan page reads: named, never left to the route's own default.
    expect(f.changes).toEqual([{ agentId: 'agent-a', archetype: 'momentum_chaser', loadout: 'league' }]);
    expect(note()).not.toBeNull();
  });

  it('a pick that could not be saved keeps the player on Meet, and Continue sends it again', async () => {
    f.change = async () => ({ status: 500, body: { error: 'server_error' } });
    await open(site, A.noticeDue);
    await tap(pickOf('momentum_chaser'));
    await tap(goMeet());
    expect(textOf('[data-hub-guide-meet-line]')).toBe(GUIDE.meet.notSaved);
    expect(note()).toBeNull();
    expect(chosen()).toEqual(['momentum_chaser']);
    f.change = async () => { throw new TypeError('Failed to fetch'); };
    await tap(goMeet());
    expect(textOf('[data-hub-guide-meet-line]')).toBe(GUIDE.meet.notSaved);
    f.change = async (body) => ({ status: 200, body });
    await tap(goMeet());
    expect(f.changes).toHaveLength(3);
    expect(note()).not.toBeNull();
  });

  it('while a pick is being saved the two cards rest; one that was not saved is said so, and another pick is not that one', async () => {
    const answer = held({ status: 500, body: { error: 'server_error' } });
    f.change = answer;
    wears('degen');
    await open(site, A.noticeDue);
    await tap(pickOf('momentum_chaser'));
    await tap(goMeet());
    await tap(pickOf('diversifier'));
    expect([chosen(), all('[data-hub-guide-pick]').map((el) => el.disabled)]).toEqual([['momentum_chaser'], [true, true]]);
    await answer.land();
    expect(textOf('[data-hub-guide-meet-line]')).toBe(GUIDE.meet.notSaved);
    await tap(pickOf('diversifier'));
    expect([chosen(), textOf('[data-hub-guide-meet-line]')]).toEqual([['diversifier'], GUIDE.meet.later]);
  });

  it('the pick that was saved is the one they have, before the hub\'s own record says so: Continue does not send it twice', async () => {
    await open(site, A.noticeDue);
    await tap(pickOf('momentum_chaser'));
    await tap(goMeet());
    await tap(all('[data-hub-sheet-overlay] button').find((b) => /close/i.test(b.getAttribute('aria-label') ?? b.textContent)));
    expect(note()).toBeNull();
    expect(chosen()).toEqual(['momentum_chaser']);
    expect(q('[data-hub-guide-traits]')).toBeNull();
    await tap(goMeet());
    expect(f.changes).toHaveLength(1);
    expect(note()).not.toBeNull();
  });

  it('once the hub\'s record has said the saved pick, the record alone is asked: put back in the Loadout, it is a pick to make again', async () => {
    wears('degen');
    await open(site, A.noticeDue);
    await tap(pickOf('momentum_chaser'));
    await tap(goMeet());
    await tap(all('[data-hub-sheet-overlay] button').find((b) => /close/i.test(b.getAttribute('aria-label') ?? b.textContent)));
    // Still the record of before: the pick that was saved stands.
    await mounted.again();
    expect(chosen()).toEqual(['momentum_chaser']);
    wears('momentum_chaser');
    await mounted.again();
    expect(chosen()).toEqual(['momentum_chaser']);
    wears('degen');
    await mounted.again();
    expect([chosen(), goMeet().disabled]).toEqual([[], true]);
    await tap(pickOf('momentum_chaser'));
    expect(q('[data-hub-guide-traits]')).not.toBeNull();
    await tap(goMeet());
    expect(f.changes).toHaveLength(2);
  });

  it('a save that fails while another of the hub\'s tabs is open is said on the way back; one still on its way is not sent twice', async () => {
    const answer = held({ status: 500, body: { error: 'server_error' } });
    f.change = answer;
    await open(site, A.noticeDue);
    const tabTo = (name) => tap(all('[role="tab"]').find((t) => t.textContent.startsWith(name)));
    await tap(pickOf('momentum_chaser'));
    await tap(goMeet());
    await tabTo('Overview');
    await tabTo('Plans');
    await tap(goMeet());
    expect([f.changes.length, note()]).toEqual([1, null]);
    await tabTo('Overview');
    await answer.land();
    await tabTo('Plans');
    expect([textOf('[data-hub-guide-meet-line]'), chosen()]).toEqual([GUIDE.meet.notSaved, ['momentum_chaser']]);
    f.change = async (body) => ({ status: 200, body });
    await tap(goMeet());
    expect(note()).not.toBeNull();
  });

  it('a lock the server names while another of the hub\'s tabs is open is said on the way back; when the record was read again since, that the pick was not saved', async () => {
    const tabTo = (name) => tap(all('[role="tab"]').find((t) => t.textContent.startsWith(name)));
    for (const again of [false, true]) {
      const answer = held({ status: 409, body: { error: 'battle_active' } });
      Object.assign(f, { change: answer, changes: [], reads: readsOf() });
      await open(site, A.noticeDue);
      await tap(pickOf('momentum_chaser'));
      await tap(goMeet());
      await tabTo('Overview');
      if (again) {
        // Read anew while Meet is not on the page: this record knows nothing of the game, and the one the answer is newer than is gone.
        wears('diversifier');
        await mounted.again();
      }
      await answer.land();
      await tabTo('Plans');
      expect([textOf('[data-hub-guide-meet-lock]'), textOf('[data-hub-guide-meet-line]')], String(again)).toEqual(again ? [null, GUIDE.meet.notSaved] : [GUIDE.meet.lockedGame('Diversifier'), '']);
      expect(chosen()).toEqual([again ? 'momentum_chaser' : 'diversifier']);
      if (again) {
        await tap(goMeet());
        expect([f.changes.length, textOf('[data-hub-guide-meet-lock]')]).toEqual([2, GUIDE.meet.lockedGame('Diversifier')]);
      }
      mounted.unmount();
      forgetHubPlansForTests();
    }
    mounted = null;
  });

  it('"Your pick was not saved" goes once the hub\'s record holds the pick: it was the answer that was lost', async () => {
    f.change = async () => ({ status: 500, body: { error: 'server_error' } });
    await open(site, A.noticeDue);
    await tap(pickOf('momentum_chaser'));
    await tap(goMeet());
    expect(textOf('[data-hub-guide-meet-line]')).toBe(GUIDE.meet.notSaved);
    wears('momentum_chaser');
    await mounted.again();
    expect([textOf('[data-hub-guide-meet-line]'), chosen(), q('[data-hub-guide-traits]')]).toEqual([GUIDE.meet.later, ['momentum_chaser'], null]);
    await tap(goMeet());
    expect([f.changes.length, note() !== null]).toEqual([1, true]);
  });

  it('the server\'s answer stands beside the record as it is when it comes, not as it was at the press', async () => {
    let answer = held({ status: 409, body: { error: 'battle_active' } });
    f.change = answer;
    await open(site, A.noticeDue);
    await tap(pickOf('momentum_chaser'));
    await tap(goMeet());
    // The record is read anew meanwhile, and knows nothing of the game yet.
    wears('diversifier');
    await mounted.again();
    await answer.land();
    expect(textOf('[data-hub-guide-meet-lock]')).toBe(GUIDE.meet.lockedGame('Diversifier'));
    wears('diversifier');
    await mounted.again();
    expect(q('[data-hub-guide-meet-lock]')).toBeNull();
    answer = held({ status: 200, body: {} });
    f.change = answer;
    await tap(pickOf('momentum_chaser'));
    await tap(goMeet());
    wears('diversifier');
    await mounted.again();
    await answer.land();
    expect([note() !== null, chosen(), q('[data-hub-guide-traits]')]).toEqual([true, ['momentum_chaser'], null]);
  });

  it('an answer that comes after the account changed is not the one\'s who is here now: their archetype stays their own', async () => {
    const answer = held({ status: 200, body: {} });
    f.change = answer;
    await open(site, A.noticeDue);
    await tap(pickOf('momentum_chaser'));
    await tap(goMeet());
    f.reads.identity = { resolved: true, uid: 'u2', authEpoch: 3 };
    f.reads.agent = { ...f.reads.agent, agent: { ...f.reads.agent.agent, ownerId: 'u2' }, ownerUid: 'u2', ownerEpoch: 3 };
    f.reads.window = { ...f.reads.window, ownerUid: 'u2', ownerEpoch: 3 };
    await mounted.again();
    const theirs = [['diversifier'], GUIDE.meet.later, false, null];
    expect([chosen(), textOf('[data-hub-guide-meet-line]'), goMeet()?.disabled, note()]).toEqual(theirs);
    await answer.land();
    expect([chosen(), textOf('[data-hub-guide-meet-line]'), goMeet()?.disabled, note()]).toEqual(theirs);
  });

  it('a League week is said before any press, with its day; the cards rest, and Continue goes on without a request', async () => {
    f.lock = inWeek;
    await open(site, A.noticeDue);
    expect(textOf('[data-hub-guide-meet-lock]')).toBe('Your archetype stays Diversifier until your League week is scored, after the close on Wed Dec 30. You can go on with Diversifier, and change it then.');
    expect(all('[data-hub-guide-pick]').every((el) => el.disabled)).toBe(true);
    expect(textOf('[data-hub-guide-meet-line]')).toBe('');
    await tap(goMeet());
    expect(f.changes).toEqual([]);
    expect(note()).not.toBeNull();
  });

  it('locked on an archetype with no pattern: it says so, leaves out that it waits for a pattern, and does not hold them', async () => {
    wears('degen');
    f.lock = inWeek;
    await open(site, A.noticeDue);
    expect(textOf('[data-hub-guide-meet-lock]')).toContain('and Speculator has no pattern in this pilot. Your research agent can start.');
    expect(panel().textContent).not.toContain(GUIDE.meet.archetypeDoes);
    expect(chosen()).toEqual([]);
    await tap(goMeet());
    expect(note()).not.toBeNull();
    expect(f.changes).toEqual([]);
  });

  it('a game on the ranked agent itself holds it too', async () => {
    wears('diversifier', { activeBattleId: 'b1' });
    await open(site, A.noticeDue);
    expect(textOf('[data-hub-guide-meet-lock]')).toBe(GUIDE.meet.lockedGame('Diversifier'));
    await tap(goMeet());
    expect(note()).not.toBeNull();
    // With an archetype that has no pattern its own line, and nothing about a chart that it would read.
    mounted.unmount();
    forgetHubPlansForTests();
    wears('degen', { activeBattleId: 'b1' });
    await open(site, A.noticeDue);
    expect(textOf('[data-hub-guide-meet-lock]')).toBe(GUIDE.meet.lockedGameNoPattern('Speculator'));
    expect(panel().textContent).not.toContain(GUIDE.meet.archetypeDoes);
  });

  it('a lock only the server knew of is said when it refuses, with its day; Continue then goes on, and asks nothing again', async () => {
    f.lock = (onLock, onFail) => onFail(new Error('cut'));
    f.change = async () => ({ status: 409, body: { error: 'league_locked', lock: { endsAt: '2026-12-30T21:00:00.000Z' } } });
    await open(site, A.noticeDue);
    expect(q('[data-hub-guide-meet-lock]')).toBeNull();
    await tap(pickOf('momentum_chaser'));
    await tap(goMeet());
    expect(note()).toBeNull();
    expect(textOf('[data-hub-guide-meet-lock]')).toBe(GUIDE.meet.lockedWeek('Diversifier', 'Wed Dec 30'));
    expect(textOf('[data-hub-guide-meet-line]')).toBe('');
    await tap(goMeet());
    expect(f.changes).toHaveLength(1);
    expect(note()).not.toBeNull();
  });

  it('a game only the server knew of is said until the record of the agent knows of it too, and is over when the record says so', async () => {
    f.change = async () => ({ status: 409, body: { error: 'battle_active' } });
    await open(site, A.noticeDue);
    await tap(pickOf('momentum_chaser'));
    await tap(goMeet());
    expect(textOf('[data-hub-guide-meet-lock]')).toBe(GUIDE.meet.lockedGame('Diversifier'));
    await mounted.again();
    expect(q('[data-hub-guide-meet-lock]')).not.toBeNull();
    wears('diversifier', { activeBattleId: 'b1' });
    await mounted.again();
    expect(textOf('[data-hub-guide-meet-lock]')).toBe(GUIDE.meet.lockedGame('Diversifier'));
    wears('diversifier', { activeBattleId: null });
    await mounted.again();
    expect([q('[data-hub-guide-meet-lock]'), pickOf('momentum_chaser').disabled]).toEqual([null, false]);
  });

  it('while the week is not known the cards wait, in the Loadout\'s own words; one who keeps what they have is not held up', async () => {
    f.lock = () => {};
    await open(site, A.noticeDue);
    expect(panel().textContent).toContain('Checking your League week');
    expect(all('[data-hub-guide-pick]').every((el) => el.disabled)).toBe(true);
    await tap(goMeet());
    expect(note()).not.toBeNull();
    mounted.unmount();
    forgetHubPlansForTests();
    wears('degen');
    await open(site, A.noticeDue);
    expect(goMeet().disabled).toBe(true);
  });

  it('with the League hidden nobody asks about a week, so nobody waits for one: a pick goes out at the first press', async () => {
    let asked = 0;
    Object.assign(f, { hidden: true, lock: () => { asked += 1; } });
    await open(site, A.noticeDue);
    expect(panel().textContent).not.toContain('Checking your League week');
    await tap(pickOf('momentum_chaser'));
    await tap(goMeet());
    expect(f.changes.map((body) => body.archetype)).toEqual(['momentum_chaser']);
    expect(note()).not.toBeNull();
    expect(asked).toBe(0);
  });

  it('without a name the agent is "Your agent", and nobody is told that they named it', async () => {
    await open(site, A.noticeDue);
    expect(textOf('[data-hub-guide-named]')).toBe(GUIDE.meet.named);
    mounted.unmount();
    forgetHubPlansForTests();
    wears('diversifier', { name: null });
    await open(site, A.noticeDue);
    expect(textOf('[data-hub-guide-meet-name="teal"]')).toBe('Your agent');
    expect(q('[data-hub-guide-named]')).toBeNull();
  });

  it('without a record of the agent nobody is held on Meet: the tab\'s own line while it loads, today\'s card when there is none', async () => {
    f.reads.agent = { ...f.reads.agent, status: 'loading', agent: null };
    await open(site, A.noticeDue);
    expect(q('[data-hub-guide-meet]')).toBeNull();
    expect(q('[data-hub-plans-loading]')).not.toBeNull();
    for (const status of ['error', 'ready']) {
      mounted.unmount();
      forgetHubPlansForTests();
      f.reads.agent = { ...f.reads.agent, status, agent: null };
      await open(site, A.noticeDue);
      expect(q('[data-hub-guide-meet]'), status).toBeNull();
      expect(q('[data-hub-plans-notice-card]'), status).not.toBeNull();
    }
  });

  it('a pick is kept while another of the hub\'s tabs is open, and one saved after they left opens no note over that tab', async () => {
    const answer = held({ status: 200, body: {} });
    f.change = answer;
    await open(site, A.noticeDue);
    await tap(pickOf('momentum_chaser'));
    const tabs = () => all('[role="tab"]');
    const plansTab = () => tabs().find((t) => t.textContent.startsWith('Plans'));
    const other = () => tabs().find((t) => t.textContent.startsWith('Overview'));
    await tap(other());
    await tap(plansTab());
    expect(chosen()).toEqual(['momentum_chaser']);
    await tap(goMeet());
    await tap(other());
    await answer.land();
    expect(note()).toBeNull();
    await tap(plansTab());
    expect(chosen()).toEqual(['momentum_chaser']);
    expect(q('[data-hub-guide-traits]')).toBeNull();
  });
});

describe.each(SITES)('a sheet of the hub over the guide, at the %s site', (site) => {
  it.each([
    ['Meet', 2, '[data-hub-guide-meet]', A.noticeDue, async () => {}],
    ['the direction', 1, '[data-hub-guide-thought="shape"]', A.empty, async () => { await tap(place('x')); await typeIn('[data-hub-guide-words]', WORDS); await tap('[data-hub-guide-words-go]'); }],
  ])('%s: the figures that move rest under it, and go on as it is closed', async (_where, count, part, view, on) => {
    await open(site, view);
    await on();
    expect(moving(part)).toBe(count);
    await tap('[data-hub-band-open="agent"]');
    expect([q('[data-hub-sheet-close]') !== null, moving(part)]).toEqual([true, 0]);
    await tap('[data-hub-sheet-close]');
    expect(moving(part)).toBe(count);
  });
});

describe.each(SITES)('the strip, at the %s site', (site) => {
  it('marks part 2 of the five, and says what to do in the agent\'s name', async () => {
    await open(site, A.empty);
    expect(strip()).toBe('2');
    expect(q('[data-hub-guide-strip]').getAttribute('aria-label')).toBe('Step 2 of 5');
    expect(all('[data-hub-guide-part]').map((el) => el.dataset.hubGuidePart)).toEqual(['done', 'here', 'ahead', 'ahead', 'ahead']);
    expect(all('[aria-current="step"]').map((el) => el.querySelector('[data-hub-guide-part-name]').textContent)).toEqual(['Start with a thought']);
    expect(line()).toBe(GUIDE.strip.start({ first: 'Atlas' }));
    // The two that today's tab would draw here are the guide's now.
    expect(today()).toBeNull();
    expect(q('[data-hub-plans-empty]')).toBeNull();
  });

  it('says where the player is in words at every width: the five names, and where they do not fit "Step n of 5"', async () => {
    await open(site, A.empty);
    const css = q('[data-hub-guide-strip] style').textContent;
    // From which width, or up to which, a rule holds; the rest of it is what it does.
    const [names, step] = ['[data-hub-guide-part-name] { position: absolute;', '[data-hub-guide-step] { display: none; }']
      .map((rule) => css.split('\n').filter((block) => block.includes(rule)).map((block) => /\((m(?:in|ax)-width: \d+px)\)/.exec(block)[1]));
    expect([names, step]).toEqual([['max-width: 879px'], ['min-width: 880px']]);
  });

  it('"Skip the guide" brings today\'s tab back at once and for good, and keeps the focus in the tab', async () => {
    await open(site, A.empty);
    // As a browser has it: what is pressed has the focus.
    act(() => skip().focus());
    await tap(skip());
    expect(strip()).toBeNull();
    expect(today()).not.toBeNull();
    expect(q('[data-hub-plans-empty]')).not.toBeNull();
    expect(document.activeElement).toBe(panel());
    expect(JSON.parse(localStorage.getItem(guideStorageKey(UID)))).toEqual({ over: true, pointers: false });
    mounted.unmount();
    forgetHubPlansForTests();
    await open(site, A.empty);
    expect(strip()).toBeNull();
    expect(today()).not.toBeNull();
    // It is over before the note too: today's card.
    mounted.unmount();
    forgetHubPlansForTests();
    await open(site, A.noticeDue);
    expect(q('[data-hub-guide-meet]')).toBeNull();
    expect(q('[data-hub-plans-notice-card]')).not.toBeNull();
  });

  it('the mark is the account\'s own: another player in the same browser still gets the guide', async () => {
    localStorage.setItem(guideStorageKey('someone-else'), JSON.stringify({ over: true, pointers: true }));
    await open(site, A.empty);
    expect(strip()).toBe('2');
    expect(localStorage.getItem(guideStorageKey(UID))).toBeNull();
  });

  it('with the browser\'s store blocked the guide still opens, and a skip holds for the visit', async () => {
    const blocked = () => { throw new DOMException('blocked', 'SecurityError'); };
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
    await open(site, A.empty);
    expect(strip()).toBe('2');
    await tap(skip());
    expect(strip()).toBeNull();
    expect(today()).not.toBeNull();
  });

  it('keeps nothing in the browser before a skip: no part, no thought, no pick', async () => {
    await open(site, A.empty);
    await tap(place('x'));
    await typeIn('[data-hub-guide-words]', WORDS);
    await tap('[data-hub-guide-words-go]');
    await typeIn('[data-hub-guide-direction-words]', 'power for data centers');
    expect(Object.keys(localStorage).filter((k) => k.startsWith('cc.guide'))).toEqual([]);
    expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain(WORDS);
  });

  it('is not drawn for a plan followed before, a note that is not ready, or no answer', async () => {
    for (const view of [A.boardFollowing, A.boardEnded, A.noticeNotReady]) {
      await open(site, view);
      expect([q('[data-hub-plans]') !== null, strip()]).toEqual([true, null]);
      expect(q('[data-hub-guide-meet]')).toBeNull();
      mounted.unmount();
      forgetHubPlansForTests();
    }
    f.route.on.list = () => new Promise(() => {});
    await open(site);
    expect(strip()).toBeNull();
  });

  it('nor for the owner of a book, who is asked for no note: the tab is today\'s', async () => {
    f.route.on.book = OWNER_BOOK;
    for (const view of [A.empty, RUNNING, DONE_ONE]) {
      await open(site, ownersOf(view));
      // They open on the Overview.
      await tap(all('[role="tab"]').find((t) => t.textContent.startsWith('Plans')));
      expect([today() !== null, strip(), all('[data-hub-guide-places], [data-hub-guide-meet]')]).toEqual([true, null, []]);
      mounted.unmount();
      forgetHubPlansForTests();
      forgetRunLoopForTests();
    }
    mounted = null;
    expect(localStorage.getItem(guideStorageKey(UID))).toBeNull();
  });

  it('nor for an account on the server\'s own list with no book (the founder\'s answer of Dec 29, 2026): an invited player\'s hub, and no note asked, so no guide', async () => {
    const marks = () => all('*').flatMap((el) => el.getAttributeNames().filter((name) => name.startsWith('data-hub-guide')));
    for (const view of [A.empty, RUNNING, DONE_ONE]) {
      await open(site, ownersOf(view));
      expect([q('[data-hub-state]').dataset.hubState, all('[role="tab"][aria-selected="true"]').map((t) => t.textContent.replace(/,.*$/, ''))]).toEqual(['pilot', ['Plans']]);
      expect([today() !== null, strip(), marks()]).toEqual([true, null, []]);
      mounted.unmount();
      forgetHubPlansForTests();
      forgetRunLoopForTests();
    }
    mounted = null;
    expect(localStorage.getItem(guideStorageKey(UID))).toBeNull();
  });
});

describe.each(SITES)('part 2, a thought and its direction, at the %s site', (site) => {
  const direction = () => q('[data-hub-guide-direction-words]');
  const find = () => q('[data-hub-guide-find]');
  const starts = () => f.route.named('start').map((c) => c.body);
  /** From a place to the direction, with the words of FROM_X. */
  const toDirection = async (code = 'x', words = WORDS) => {
    await tap(place(code));
    await typeIn('[data-hub-guide-words]', words);
    await tap('[data-hub-guide-words-go]');
  };

  it('the five places are the server\'s own, and the box takes what the server keeps', () => {
    expect([...Object.keys(GUIDE.places.names), OWN_WORDS]).toEqual([...STARTED_FROM_PLACES]);
    expect(THOUGHT_MAX).toBe(STARTED_FROM_MAX);
  });

  it('each place asks its own question, with its own example in an empty box; an empty one goes nowhere', async () => {
    await open(site, A.empty);
    for (const code of Object.keys(GUIDE.places.names)) {
      await tap(place(code));
      expect(textOf('[data-hub-guide-head]'), code).toBe(GUIDE.thought.saw[code]);
      expect(q('[data-hub-guide-words]').placeholder, code).toBe(GUIDE.thought.example[code]);
      expect(q('[data-hub-guide-words]').maxLength, code).toBe(STARTED_FROM_MAX);
      expect(document.activeElement, code).toBe(q('[data-hub-guide-words]'));
      expect(q('[data-hub-guide-words-go]').disabled, code).toBe(true);
      expect(strip(), code).toBeNull();
      await tap(link('Back'));
      expect(document.activeElement, code).toBe(place(code));
    }
  });

  it('the thought is shown as they said it, beside what the agent asks; the direction\'s box is empty, with one fixed hint', async () => {
    await open(site, { ...A.empty, directionMax: 120 });
    expect(place(OWN_WORDS).maxLength).toBe(STARTED_FROM_MAX);
    await toDirection('news', '  The grid is <b>old</b>  ');
    expect(textOf('[data-hub-guide-said]')).toBe('The grid is <b>old</b>');
    expect(q('[data-hub-guide-said] b')).toBeNull();
    expect(panel().textContent).toContain('What you saw in the news');
    expect(panel().textContent).toContain('What Atlas asks');
    expect(direction().value).toBe('');
    expect(direction().placeholder).toBe('For example: electricity for data centers');
    expect(direction().maxLength).toBe(120);
    // A capital of the phone's own can turn an area into another kind of direction.
    expect(direction().getAttribute('autocapitalize')).toBe('none');
    expect(document.activeElement).toBe(q('[data-hub-guide-head]'));
  });

  it('an empty box starts nothing: neither the thought nor the hint is ever the direction', async () => {
    await open(site, A.empty);
    await toDirection();
    await tap(find());
    expect(textOf('[data-hub-guide-direction-empty]')).toBe(GUIDE.direction.empty);
    await typeIn('[data-hub-guide-direction-words]', '   ');
    await tap(find());
    expect(starts()).toEqual([]);
    await typeIn('[data-hub-guide-direction-words]', 'p');
    expect(q('[data-hub-guide-direction-empty]')).toBeNull();
  });

  it('Enter goes on, and sends; with Shift it is a new line, and while a word is still being put together it belongs to that word', async () => {
    const enter = async (el, how) => {
      const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, ...how });
      act(() => { el.dispatchEvent(event); });
      await settle();
      return event.defaultPrevented;
    };
    const step = () => q('[data-hub-guide-thought]').dataset.hubGuideThought;
    f.route.on.start = refused(429, { error: 'busy', message: 'No.' });
    await open(site, A.empty);
    await tap(place('x'));
    await typeIn('[data-hub-guide-words]', WORDS);
    for (const how of [{ shiftKey: true }, { isComposing: true }]) expect([await enter(q('[data-hub-guide-words]'), how), step()], JSON.stringify(how)).toEqual([false, 'say']);
    expect([await enter(q('[data-hub-guide-words]')), step()]).toEqual([true, 'shape']);
    await typeIn('[data-hub-guide-direction-words]', 'power');
    for (const how of [{ shiftKey: true }, { isComposing: true }]) expect([await enter(direction(), how), starts().length], JSON.stringify(how)).toEqual([false, 0]);
    expect([await enter(direction()), starts().length]).toEqual([true, 1]);
    // The server said no, and why. That is not a start whose answer is missing, so there is nothing to send once more as it was.
    expect([textOf('[data-hub-plans-start-error]'), link('Try again')]).toEqual(['No.', null]);
  });

  it('while a start is out its words stay as they were sent, and another press sends nothing: not with the thought put in other words meanwhile either', async () => {
    const answer = held(refused(500, { error: 'server_error', message: 'No.' }));
    f.route.on.start = answer;
    await open(site, A.empty);
    await toDirection();
    await typeIn('[data-hub-guide-direction-words]', 'power');
    await tap(find());
    expect([direction().readOnly, find().getAttribute('aria-busy')]).toEqual([true, 'true']);
    await tap(find());
    await tap(link('Back'));
    await typeIn('[data-hub-guide-words]', 'Everyone at my gym is on the shot');
    await tap('[data-hub-guide-words-go]');
    await tap(find());
    expect(starts()).toHaveLength(1);
    await answer.land();
    // It was made with the thought as it was, and why it failed is said over that one alone.
    expect([q('[data-hub-plans-start-error]'), direction().readOnly]).toEqual([null, false]);
  });

  it('"Find plans" sends the direction with the place and the thought beside it; the run is there, and the thought\'s screen is not', async () => {
    f.route.on.start = good({ run: RUNNING.run });
    await open(site, A.empty);
    await toDirection();
    await typeIn('[data-hub-guide-direction-words]', 'power for data centers');
    f.route.on.list = good(RUNNING);
    await tap(find());
    const [body] = starts();
    expect(body).toMatchObject({ action: 'run', op: 'start', startedFrom: FROM_X });
    expect(JSON.stringify(body)).toContain('power for data centers');
    expect(JSON.stringify({ ...body, startedFrom: null })).not.toContain(WORDS);
    expect(strip()).toBe('3');
    expect(q('[data-hub-guide-thought]')).toBeNull();
    expect(q('[data-hub-plans-run]')).not.toBeNull();
    // Its screen went by itself, with the focus in it: the panel has it now.
    expect(document.activeElement).toBe(panel());
  });

  it('every place is one the server takes', async () => {
    for (const code of Object.keys(GUIDE.places.names)) {
      f.route.reset({ start: refused(500, { error: 'server_error', message: 'No.' }) });
      forgetHubPlansForTests();
      await open(site, A.empty);
      await toDirection(code);
      await typeIn('[data-hub-guide-direction-words]', 'power');
      await tap(find());
      expect(starts()[0].startedFrom, code).toEqual({ place: code, thought: WORDS });
      mounted.unmount();
    }
    mounted = null;
  });

  it('their own words go straight to the direction; an empty box says so, and "Back" finds the words still there', async () => {
    await open(site, A.empty);
    await tap('[data-hub-guide-own-go]');
    expect(textOf('[data-hub-guide-own-empty]')).toBe(GUIDE.places.empty);
    expect(q('[data-hub-guide-thought]')).toBeNull();
    await typeIn('[data-hub-guide-place="own_words"]', 'my power bill keeps going up');
    expect(q('[data-hub-guide-own-empty]')).toBeNull();
    await tap('[data-hub-guide-own-go]');
    expect(q('[data-hub-guide-thought]').dataset.hubGuideThought).toBe('shape');
    expect(panel().textContent).toContain('What you said');
    await tap(link('Back'));
    expect(place(OWN_WORDS).value).toBe('my power bill keeps going up');
    expect(document.activeElement).toBe(place(OWN_WORDS));
    f.route.on.start = refused(500, { error: 'server_error', message: 'No.' });
    await tap('[data-hub-guide-own-go]');
    await typeIn('[data-hub-guide-direction-words]', 'power');
    await tap(find());
    expect(starts()[0].startedFrom).toEqual({ place: 'own_words', thought: 'my power bill keeps going up' });
  });

  it('"Back" from the direction is the thought again, and what was typed for it stays; a thought from another place starts with an empty box', async () => {
    await open(site, A.empty);
    await toDirection();
    await typeIn('[data-hub-guide-direction-words]', 'power for data centers');
    await tap(link('Back'));
    expect(q('[data-hub-guide-words]').value).toBe(WORDS);
    await typeIn('[data-hub-guide-words]', `${WORDS}, still`);
    await tap('[data-hub-guide-words-go]');
    expect(direction().value).toBe('power for data centers');
    await tap(link('Back'));
    await tap(link('Back'));
    await toDirection('news');
    expect(direction().value).toBe('');
  });

  it('what was typed about a place stays with that place: the thought, and the direction for it', async () => {
    await open(site, A.empty);
    await toDirection();
    await typeIn('[data-hub-guide-direction-words]', 'power');
    await tap(link('Back'));
    await tap(link('Back'));
    expect(q('[data-hub-guide-places]')).not.toBeNull();
    await tap(place('reddit'));
    expect(q('[data-hub-guide-words]').value).toBe('');
    await tap(link('Back'));
    await toDirection('news', 'The grid is old');
    expect(direction().value).toBe('');
    await typeIn('[data-hub-guide-direction-words]', 'new power lines');
    await tap(link('Back'));
    await tap(link('Back'));
    for (const [from, words, power] of [['x', WORDS, 'power'], ['news', 'The grid is old', 'new power lines']]) {
      await tap(place(from));
      expect(q('[data-hub-guide-words]').value).toBe(words);
      await tap('[data-hub-guide-words-go]');
      expect(direction().value).toBe(power);
      await tap(link('Back'));
      await tap(link('Back'));
    }
  });

  it('a start that failed is said over the thought it was made with, and over no other: not another place\'s, nor the same place\'s once its words are others', async () => {
    f.route.on.start = CUT;
    await open(site, A.empty);
    await toDirection();
    await typeIn('[data-hub-guide-direction-words]', 'power');
    await tap(find());
    expect(q('[data-hub-plans-start-error]')).not.toBeNull();
    // The same thought, looked at again: still its line, still its words.
    await tap(link('Back'));
    await tap('[data-hub-guide-words-go]');
    expect([q('[data-hub-plans-start-error]') !== null, direction().value]).toEqual([true, 'power']);
    await tap(link('Back'));
    await typeIn('[data-hub-guide-words]', 'Everyone at my gym is on the shot');
    await tap('[data-hub-guide-words-go]');
    expect([q('[data-hub-plans-start-error]'), direction().value]).toEqual([null, 'power']);
    await tap(link('Back'));
    await tap(link('Back'));
    // The very same words about another place are another thought.
    await toDirection('news', 'Everyone at my gym is on the shot');
    expect([q('[data-hub-plans-start-error]'), direction().value]).toEqual([null, '']);
    await tap(link('Back'));
    await typeIn('[data-hub-guide-words]', WORDS);
    await tap('[data-hub-guide-words-go]');
    expect(q('[data-hub-plans-start-error]')).toBeNull();
    await tap(link('Back'));
    await tap(link('Back'));
    await toDirection('news', 'The grid is old');
    expect([q('[data-hub-plans-start-error]'), direction().value]).toEqual([null, '']);
    await typeIn('[data-hub-guide-direction-words]', 'new power lines');
    await tap(link('Back'));
    await tap('[data-hub-guide-words-go]');
    expect([q('[data-hub-plans-start-error]'), direction().value]).toEqual([null, 'new power lines']);
    await tap(find());
    expect(q('[data-hub-plans-start-error]')).not.toBeNull();
    expect(starts().at(-1)).toMatchObject({ startedFrom: { place: 'news', thought: 'The grid is old' } });
    // The line is about the last start. The one before it is not made again by looking at its thought.
    await tap(link('Back'));
    await tap(link('Back'));
    await toDirection('x', WORDS);
    expect(q('[data-hub-plans-start-error]')).toBeNull();
  });

  it('their own words typed anew have no start behind them', async () => {
    f.route.on.start = CUT;
    await open(site, A.empty);
    await typeIn(`[data-hub-guide-place="${OWN_WORDS}"]`, 'my power bill keeps going up');
    await tap('[data-hub-guide-own-go]');
    await typeIn('[data-hub-guide-direction-words]', 'power');
    await tap(find());
    expect(q('[data-hub-plans-start-error]')).not.toBeNull();
    await tap(link('Back'));
    await typeIn(`[data-hub-guide-place="${OWN_WORDS}"]`, 'my knee hurts');
    await tap('[data-hub-guide-own-go]');
    expect([panel().textContent.includes('my knee hurts'), q('[data-hub-plans-start-error]')]).toEqual([true, null]);
  });

  it('a start that fails once the player has gone back is said over the places, and over its own thought again; sent again, it is the same press', async () => {
    let drop;
    f.route.on.start = () => new Promise((_, reject) => { drop = () => reject(new TypeError('Failed to fetch')); });
    await open(site, A.empty);
    expect(q('[data-hub-plans-start-error]')).toBeNull();
    await toDirection();
    await typeIn('[data-hub-guide-direction-words]', 'power');
    await tap(find());
    await tap(link('Back'));
    await tap(link('Back'));
    await tap(place('news'));
    drop();
    await settle();
    expect(q('[data-hub-plans-start-error]')).toBeNull();
    await tap(link('Back'));
    const said = q('[data-hub-guide-places] [data-hub-plans-start-error]');
    expect([said?.textContent, said?.getAttribute('role')]).toEqual(['The connection dropped. This is the last update we have.', 'status']);
    await toDirection('x', WORDS);
    expect(textOf('[data-hub-plans-start-error]')).toContain('The connection dropped.');
    await tap(link('Try again', q('[data-hub-guide-thought]')));
    expect(starts()).toHaveLength(2);
    expect(starts()[1]).toEqual(starts()[0]);
  });

  it('what a press costs is the server\'s count: one of two, or the last', async () => {
    await open(site, A.empty);
    await toDirection();
    expect(textOf('[data-hub-guide-uses]')).toBe(GUIDE.direction.usesOneOfTwo);
    mounted.unmount();
    forgetHubPlansForTests();
    await open(site, A.oneUsed);
    await toDirection();
    expect(textOf('[data-hub-guide-uses]')).toBe(GUIDE.direction.usesLast);
    expect(textOf('[data-hub-plans-used]')).toBe('1 of 2 today');
    // Both lines are about two a day. With another number the server's count stands alone.
    mounted.unmount();
    forgetHubPlansForTests();
    await open(site, { ...A.empty, runs: { usedToday: 1, perDay: 3 } });
    await toDirection();
    expect([textOf('[data-hub-guide-uses]'), textOf('[data-hub-plans-used]')]).toEqual(['', '1 of 3 today']);
  });

  it('"Try again" after a cut connection is the same press, whole; a changed thought is a new one', async () => {
    f.route.on.start = CUT;
    await open(site, A.empty);
    await toDirection();
    await typeIn('[data-hub-guide-direction-words]', 'power');
    await tap(find());
    expect(textOf('[data-hub-plans-start-error]')).toContain('The connection dropped.');
    await tap(link('Try again', q('[data-hub-guide-thought]')));
    expect(starts()).toHaveLength(2);
    expect(starts()[1]).toEqual(starts()[0]);
    expect(starts()[0].startedFrom).toEqual(FROM_X);
    await tap(link('Back'));
    await typeIn('[data-hub-guide-words]', 'Another thought');
    await tap('[data-hub-guide-words-go]');
    await tap(find());
    expect(starts()[2].startedFrom.thought).toBe('Another thought');
    expect(starts()[2].requestId).not.toBe(starts()[0].requestId);
  });

  it('a start that failed goes along to today\'s box when the guide is skipped, with its thought; a picked offer has none', async () => {
    f.route.on.start = CUT;
    await open(site, A.empty);
    await toDirection();
    await typeIn('[data-hub-guide-direction-words]', 'power');
    await tap(find());
    await tap(link('Back'));
    await tap(link('Back'));
    f.route.on.list = good(A.offers);
    await tap(skip());
    expect(q('[data-hub-plans-words]').value).toBe('power');
    await tap(link('Try again', today()));
    expect(starts()[1]).toEqual(starts()[0]);
  });

  it.each([
    ['its words were taken out', async () => typeIn('[data-hub-plans-words]', '')],
    ['an offered direction was picked', async () => tap(all('[data-hub-plans-offer]')[0])],
  ])('today\'s box lets go of the thought once %s: what is sent from there after that did not start from it', async (_how, lets) => {
    f.route.on.start = CUT;
    await open(site, A.offers);
    await toDirection();
    await typeIn('[data-hub-guide-direction-words]', 'power');
    await tap(link('Back'));
    await tap(link('Back'));
    await tap(skip());
    const words = () => q('[data-hub-plans-words]').value;
    expect(words()).toBe('power');
    await lets();
    const picked = words();
    if (picked) await tap('[data-hub-plans-find]');
    await typeIn('[data-hub-plans-words]', 'Power lines');
    await tap('[data-hub-plans-find]');
    const sent = starts().map(({ requestId: _id, action: _action, op: _op, ...rest }) => rest);
    expect(sent).toEqual([...(picked ? [{ offerId: A.offers.offers[0].id }] : []), { text: 'Power lines' }]);
  });

  it('with the thought as it reads now, when it was put in other words after the start failed: that is a new press', async () => {
    f.route.on.start = CUT;
    await open(site, A.empty);
    await toDirection();
    await typeIn('[data-hub-guide-direction-words]', 'power');
    await tap(find());
    await tap(link('Back'));
    await typeIn('[data-hub-guide-words]', 'The grid is old');
    await tap(link('Back'));
    await tap(skip());
    expect(q('[data-hub-plans-words]').value).toBe('power');
    await tap(link('Try again', today()));
    expect(starts().map((b) => [b.text, b.startedFrom])).toEqual([['power', FROM_X], ['power', { place: 'x', thought: 'The grid is old' }]]);
    expect(starts()[1].requestId).not.toBe(starts()[0].requestId);
  });

  it('a thought put in other words once its direction was typed goes along as it reads now, from today\'s box too; with none of it left, the direction goes alone', async () => {
    await open(site, A.empty);
    await toDirection();
    await typeIn('[data-hub-guide-direction-words]', 'power');
    await tap(link('Back'));
    await typeIn('[data-hub-guide-words]', ' The grid is old ');
    await tap(link('Back'));
    await tap(skip());
    expect(q('[data-hub-plans-words]').value).toBe('power');
    await tap('[data-hub-plans-find]');
    expect(starts()[0]).toMatchObject({ text: 'power', startedFrom: { place: 'x', thought: 'The grid is old' } });
    mounted.unmount();
    forgetHubPlansForTests();
    localStorage.clear();
    f.route.reset();
    await open(site, A.empty);
    const own = `[data-hub-guide-place="${OWN_WORDS}"]`;
    await typeIn(own, 'my power bill');
    await tap('[data-hub-guide-own-go]');
    await typeIn('[data-hub-guide-direction-words]', 'power');
    await tap(link('Back'));
    await typeIn(own, ' ');
    await tap(skip());
    expect(q('[data-hub-plans-words]').value).toBe('power');
    await tap('[data-hub-plans-find]');
    expect(starts().map(({ text, startedFrom }) => [text, startedFrom])).toEqual([['power', undefined]]);
  });

  it.each([
    ['was cut', CUT],
    ['came too soon after others', refused(429, { error: 'rate_limited', message: 'Too many tries. Wait a minute.' })],
  ])('a start that %s is nobody\'s any more once a run was seen going, whoever began it: not said over the places after it', async (_why, answer) => {
    f.route.on.start = answer;
    await open(site, A.empty);
    await toDirection();
    await typeIn('[data-hub-guide-direction-words]', 'power');
    await tap(find());
    expect(q('[data-hub-plans-start-error]')).not.toBeNull();
    const elsewhere = { ...RUNNING.run, startedFrom: { place: 'news', thought: 'Begun in another browser' } };
    const end = held(good({ run: { ...DONE_NONE.run, startedFrom: elsewhere.startedFrom } }));
    f.route.on.advance = end;
    f.route.on.list = good({ ...RUNNING, run: elsewhere });
    vi.setSystemTime(Date.now() + 3_600_000);
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    await settle();
    expect(strip()).toBe('3');
    f.route.on.list = good({ ...DONE_NONE, run: { ...DONE_NONE.run, startedFrom: elsewhere.startedFrom } });
    await end.land();
    await settle();
    expect([strip(), q('[data-hub-guide-places]') !== null, q('[data-hub-plans-start-error]')]).toEqual(['2', true, null]);
  });

  it('a start refused because their agents are at work already, on another browser\'s direction: the server says so over that run, and their words are there when it has ended', async () => {
    const theirs = { direction: 'copper wire', startedFrom: { place: 'news', thought: 'Begun in another browser' } };
    const message = 'Your agents are still working on your last direction. You can start another when they finish.';
    const over = { ...DONE_NONE, run: { ...DONE_NONE.run, ...theirs } };
    const end = held(good({ run: over.run }));
    f.route.on.advance = end;
    f.route.on.start = refused(409, { error: 'run_in_flight', message, run: { ...RUNNING.run, ...theirs } });
    await open(site, A.empty);
    await toDirection();
    await typeIn('[data-hub-guide-direction-words]', 'power');
    f.route.on.list = good({ ...RUNNING, run: { ...RUNNING.run, ...theirs } });
    // The line is heard: the element that says it stood in the page before it had anything to say.
    const stood = all('[role="status"]');
    await tap(find());
    expect([strip(), all('[data-hub-plans-start-error]').map((el) => el.textContent)]).toEqual(['3', [message]]);
    expect(stood).toContain(q('[data-hub-plans-start-error]'));
    f.route.on.list = good(over);
    await end.land();
    await settle();
    expect([strip(), q('[data-hub-guide-places]') !== null, q('[data-hub-plans-start-error]')]).toEqual(['2', true, null]);
    await tap(place('x'));
    expect(q('[data-hub-guide-words]').value).toBe(WORDS);
    await tap('[data-hub-guide-words-go]');
    expect([direction().value, q('[data-hub-plans-start-error]')]).toEqual(['power', null]);
  });

  it('refused because of a run that was seen before the answer came: once that run has ended nothing is left of the start, and today\'s box has the direction typed since', async () => {
    const theirs = { direction: 'copper wire', startedFrom: null };
    const over = { ...DONE_NONE, run: { ...DONE_NONE.run, ...theirs } };
    const end = held(good({ run: over.run }));
    const answer = held(refused(409, { error: 'run_in_flight', message: 'They are at work.', run: { ...RUNNING.run, ...theirs } }));
    Object.assign(f.route.on, { start: answer, advance: end });
    await open(site, A.empty);
    await toDirection();
    await typeIn('[data-hub-guide-direction-words]', 'power');
    await tap(find());
    f.route.on.list = good({ ...RUNNING, run: { ...RUNNING.run, ...theirs } });
    vi.setSystemTime(NOW + 10 * 60_000);
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    await settle();
    expect(strip()).toBe('3');
    await answer.land();
    expect(textOf('[data-hub-plans-start-error]')).toBe('They are at work.');
    f.route.on.list = good(over);
    await end.land();
    await settle();
    expect([strip(), q('[data-hub-plans-start-error]')]).toEqual(['2', null]);
    await toDirection('news', 'The grid is old');
    await typeIn('[data-hub-guide-direction-words]', 'new power lines');
    await tap(link('Back'));
    await tap(link('Back'));
    await tap(skip());
    expect([q('[data-hub-plans-words]').value, q('[data-hub-plans-start-error]')]).toEqual(['new power lines', null]);
  });

  it('a direction that was given is done with, with its thought; what was typed about another place is still there', async () => {
    const answer = held(good({ run: { ...RUNNING.run, direction: 'power' } }));
    const end = held(good({ run: { ...DONE_NONE.run, direction: 'power' } }));
    Object.assign(f.route.on, { start: answer, advance: end });
    await open(site, A.empty);
    await toDirection('news', 'The grid is old');
    await typeIn('[data-hub-guide-direction-words]', 'new power lines');
    await tap(link('Back'));
    await tap(link('Back'));
    await toDirection();
    await typeIn('[data-hub-guide-direction-words]', 'power');
    await tap(find());
    f.route.on.list = good({ ...RUNNING, run: { ...RUNNING.run, direction: 'power' } });
    await answer.land();
    expect(strip()).toBe('3');
    f.route.on.list = good({ ...DONE_NONE, run: { ...DONE_NONE.run, direction: 'power' } });
    await end.land();
    await settle();
    expect([strip(), q('[data-hub-guide-places]') !== null]).toEqual(['2', true]);
    await tap(place('x'));
    expect(q('[data-hub-guide-words]').value).toBe('');
    await tap(link('Back'));
    await tap(place('news'));
    expect(q('[data-hub-guide-words]').value).toBe('The grid is old');
    await tap('[data-hub-guide-words-go]');
    expect(direction().value).toBe('new power lines');
    await tap(link('Back'));
    await tap(link('Back'));
    await tap(skip());
    expect(q('[data-hub-plans-words]').value).toBe('new power lines');
  });

  it('its run can be seen before the start is answered: the direction is done with all the same', async () => {
    const answer = held(good({ run: { ...RUNNING.run, direction: 'power' } }));
    const end = held(good({ run: { ...DONE_NONE.run, direction: 'power' } }));
    Object.assign(f.route.on, { start: answer, advance: end });
    await open(site, A.empty);
    await toDirection();
    await typeIn('[data-hub-guide-direction-words]', 'power');
    await tap(find());
    f.route.on.list = good({ ...RUNNING, run: { ...RUNNING.run, direction: 'power' } });
    vi.setSystemTime(Date.now() + 3_600_000);
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    await settle();
    expect(strip()).toBe('3');
    await answer.land();
    f.route.on.list = good({ ...DONE_NONE, run: { ...DONE_NONE.run, direction: 'power' } });
    await end.land();
    await settle();
    expect([strip(), q('[data-hub-guide-places]') !== null]).toEqual(['2', true]);
    await tap(place('x'));
    expect(q('[data-hub-guide-words]').value).toBe('');
  });

  it('refused because of a run that took the last direction of the day: the line of today\'s box, not that another can be started', async () => {
    const theirs = { ...RUNNING.run, direction: 'copper wire', startedFrom: null };
    f.route.on.start = refused(409, { error: 'run_in_flight', message: 'You can start another when they finish.', run: theirs });
    await open(site, A.oneUsed);
    await toDirection();
    await typeIn('[data-hub-guide-direction-words]', 'power');
    f.route.on.list = good({ ...RUNNING, run: theirs, runs: { usedToday: 2, perDay: 2 } });
    await tap(find());
    expect([strip(), all('[data-hub-plans-start-error]').map((el) => el.textContent)]).toEqual(['3', ['You used both directions today. You can give another tomorrow.']]);
  });

  it('a start whose answer was lost, and whose run is over by the time the tab is read: the words it took are out of the box, and the places stand over how it ended', async () => {
    f.route.on.start = CUT;
    await open(site, A.empty);
    await toDirection();
    await typeIn('[data-hub-guide-direction-words]', 'power');
    await tap(find());
    expect(q('[data-hub-plans-start-error]')).not.toBeNull();
    f.route.on.list = good({ ...DONE_NONE, run: { ...DONE_NONE.run, direction: 'power' } });
    vi.setSystemTime(Date.now() + 3_600_000);
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    await settle();
    expect([strip(), q('[data-hub-guide-places]') !== null, q('[data-hub-plans-start-error]')]).toEqual(['2', true, null]);
    expect(textOf('[data-hub-plans-run-result]')).toBe(DONE_NONE.run.message);
    await tap(place('x'));
    expect(q('[data-hub-guide-words]').value).toBe('');
  });

  it('a thought that was emptied and typed again still goes with its direction, from today\'s box too: it is the same press', async () => {
    const own = `[data-hub-guide-place="${OWN_WORDS}"]`;
    for (const code of ['x', OWN_WORDS]) {
      f.route.reset({ start: CUT });
      const retype = async (field) => { await typeIn(field, ''); await typeIn(field, WORDS); };
      await open(site, A.empty);
      if (code === 'x') await toDirection();
      else {
        await typeIn(own, WORDS);
        await tap('[data-hub-guide-own-go]');
      }
      await typeIn('[data-hub-guide-direction-words]', 'power');
      await tap(find());
      await tap(link('Back'));
      if (code === 'x') {
        await retype('[data-hub-guide-words]');
        await tap(link('Back'));
      } else await retype(own);
      await tap(skip());
      expect(q('[data-hub-plans-words]').value, code).toBe('power');
      await tap(link('Try again', today()));
      expect(starts()[1], code).toEqual(starts()[0]);
      expect(starts()[0].startedFrom, code).toEqual({ place: code, thought: WORDS });
      mounted.unmount();
      forgetHubPlansForTests();
      localStorage.clear();
    }
    mounted = null;
  });

  it('today\'s box, once the guide is skipped, has the words of the start that failed: its line and "Try again" are about these, not about others typed since', async () => {
    f.route.on.start = CUT;
    await open(site, A.empty);
    await toDirection();
    await typeIn('[data-hub-guide-direction-words]', 'power');
    await tap(link('Back'));
    await tap(link('Back'));
    await toDirection('news', 'The grid is old');
    await typeIn('[data-hub-guide-direction-words]', 'new power lines');
    await tap(link('Back'));
    await tap(link('Back'));
    // Typed first, and the one that is sent.
    await tap(place('x'));
    await tap('[data-hub-guide-words-go]');
    await tap(find());
    await tap(link('Back'));
    await tap(link('Back'));
    await tap(place('news'));
    await tap('[data-hub-guide-words-go]');
    await typeIn('[data-hub-guide-direction-words]', 'new power lines in Ohio');
    await tap(link('Back'));
    await tap(link('Back'));
    await tap(skip());
    expect([q('[data-hub-plans-words]').value, q('[data-hub-plans-start-error]') !== null]).toEqual(['power', true]);
    await tap(link('Try again', today()));
    expect([starts().length, starts()[0].startedFrom]).toEqual([2, FROM_X]);
    expect(starts()[1]).toEqual(starts()[0]);
  });

  it('a direction that is sent is the one they worked on last: refused, it is in today\'s box, with the line about it, and not the one that was typed after it', async () => {
    const theirs = { ...RUNNING.run, direction: 'copper wire', startedFrom: null };
    Object.assign(f.route.on, { start: refused(409, { error: 'run_in_flight', message: 'They are at work.', run: theirs }), advance: NEVER });
    await open(site, A.empty);
    await toDirection();
    await typeIn('[data-hub-guide-direction-words]', 'power');
    await tap(link('Back'));
    await tap(link('Back'));
    await toDirection('news', 'The grid is old');
    await typeIn('[data-hub-guide-direction-words]', 'new power lines');
    await tap(link('Back'));
    await tap(link('Back'));
    await tap(place('x'));
    await tap('[data-hub-guide-words-go]');
    f.route.on.list = good({ ...RUNNING, run: theirs });
    await tap(find());
    expect(strip()).toBe('3');
    await tap(skip());
    expect([q('[data-hub-plans-words]').value, q('[data-hub-plans-start-error]').textContent]).toEqual(['power', 'They are at work.']);
  });

  it('what was typed about another place and never sent is in today\'s box once the guide is over, with its thought, however it came to an end', async () => {
    const run = { ...RUNNING.run, direction: 'power' };
    const end = held(good({ run: { ...DONE_NONE.run, direction: 'power' } }));
    Object.assign(f.route.on, { start: good({ run }), advance: end });
    await open(site, A.empty);
    await toDirection('news', 'The grid is old');
    await typeIn('[data-hub-guide-direction-words]', 'new power lines');
    await tap(link('Back'));
    await tap(link('Back'));
    await toDirection();
    await typeIn('[data-hub-guide-direction-words]', 'power');
    f.route.on.list = good({ ...RUNNING, run });
    await tap(find());
    expect(strip()).toBe('3');
    // A plan was followed in another browser meanwhile.
    f.route.on.list = good(A.boardFollowing);
    await end.land();
    await settle();
    expect([strip(), q('[data-hub-plans-words]').value]).toEqual([null, 'new power lines']);
    await tap('[data-hub-plans-find]');
    expect(starts()[1]).toMatchObject({ text: 'new power lines', startedFrom: { place: 'news', thought: 'The grid is old' } });
  });

  it('the same with no start behind it: a thought put in other words since goes along as it reads now', async () => {
    await open(site, A.empty);
    await toDirection();
    await typeIn('[data-hub-guide-direction-words]', 'power');
    await tap(link('Back'));
    await typeIn('[data-hub-guide-words]', 'The grid is old');
    // A plan was followed in another browser, and the player comes back to the app.
    f.route.on.list = good(A.boardFollowing);
    vi.setSystemTime(NOW + 10 * 60_000);
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    await settle();
    expect([strip(), q('[data-hub-plans-words]')?.value]).toEqual([null, 'power']);
    await tap('[data-hub-plans-find]');
    expect(starts()[0]).toMatchObject({ text: 'power', startedFrom: { place: 'x', thought: 'The grid is old' } });
  });

  it.each([
    ['"Skip the guide"', DONE_NONE, async () => { expect(strip()).toBe('2'); await tap(skip()); }],
    ['a plan followed in another browser', A.boardFollowing, async () => {}],
  ])('a start that was cut, and is nobody\'s any more after another browser\'s run: once %s has ended the guide, today\'s box has the direction typed since', async (_what, view, leave) => {
    const theirs = { direction: 'copper wire', startedFrom: null };
    const end = held(good({ run: { ...DONE_NONE.run, ...theirs } }));
    Object.assign(f.route.on, { start: CUT, advance: end });
    await open(site, A.empty);
    await toDirection();
    await typeIn('[data-hub-guide-direction-words]', 'power');
    await tap(find());
    await tap(link('Back'));
    await tap(link('Back'));
    await toDirection('news', 'The grid is old');
    await typeIn('[data-hub-guide-direction-words]', 'new power lines');
    f.route.on.list = good({ ...RUNNING, run: { ...RUNNING.run, ...theirs } });
    vi.setSystemTime(NOW + 10 * 60_000);
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    await settle();
    expect(strip()).toBe('3');
    f.route.on.list = good({ ...view, run: view.run && { ...view.run, ...theirs } });
    await end.land();
    await settle();
    await leave();
    expect([strip(), q('[data-hub-plans-words]').value, q('[data-hub-plans-start-error]')]).toEqual([null, 'new power lines', null]);
    f.route.on.start = NEVER;
    await tap('[data-hub-plans-find]');
    expect(starts()[1]).toMatchObject({ text: 'new power lines', startedFrom: { place: 'news', thought: 'The grid is old' } });
  });

  it('one read finds that the lost start was taken, and that a plan was followed in another browser: what was typed about another place is in today\'s box', async () => {
    f.route.on.start = CUT;
    await open(site, A.empty);
    await toDirection();
    await typeIn('[data-hub-guide-direction-words]', 'power');
    await tap(find());
    await tap(link('Back'));
    await tap(link('Back'));
    await toDirection('news', 'The grid is old');
    await typeIn('[data-hub-guide-direction-words]', 'new power lines');
    f.route.on.list = good({ ...A.boardFollowing, run: { ...DONE_NONE.run, direction: 'power' } });
    vi.setSystemTime(NOW + 10 * 60_000);
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    await settle();
    expect([strip(), q('[data-hub-plans-words]')?.value, q('[data-hub-plans-start-error]')]).toEqual([null, 'new power lines', null]);
  });

  it('with no start behind them, today\'s box has the direction that was typed last, with its thought', async () => {
    await open(site, A.empty);
    await toDirection();
    await typeIn('[data-hub-guide-direction-words]', 'power');
    await tap(link('Back'));
    await tap(link('Back'));
    await toDirection('news', 'The grid is old');
    await typeIn('[data-hub-guide-direction-words]', 'new power lines');
    await tap(link('Back'));
    await tap(link('Back'));
    // A thought alone is no direction: it changes nothing of it.
    await tap(place('reddit'));
    await typeIn('[data-hub-guide-words]', 'My electric bill doubled');
    await tap(link('Back'));
    await tap(skip());
    expect(q('[data-hub-plans-words]').value).toBe('new power lines');
    await tap('[data-hub-plans-find]');
    expect(starts()[0]).toMatchObject({ text: 'new power lines', startedFrom: { place: 'news', thought: 'The grid is old' } });
  });

  it('is kept while another of the hub\'s tabs is open', async () => {
    await open(site, A.empty);
    await toDirection();
    await typeIn('[data-hub-guide-direction-words]', 'power');
    const tabs = () => all('[role="tab"]');
    await tap(tabs().find((t) => t.textContent.startsWith('Overview')));
    await tap(tabs().find((t) => t.textContent.startsWith('Plans')));
    expect(textOf('[data-hub-guide-said]')).toBe(WORDS);
    expect(direction().value).toBe('power');
    // Only a press moves the focus into a screen, never a return to it.
    expect(document.activeElement).not.toBe(q('[data-hub-guide-head]'));
  });

  it('when no direction can be given it is today\'s box, which says why: no places, and no word to start', async () => {
    const closed = { ...A.empty, blocked: { code: 'research_paused', message: 'Your agents cannot take a new direction right now.' } };
    for (const [view, says] of [[A.bothUsed, 'You used both directions today. You can give another tomorrow.'], [closed, closed.blocked.message]]) {
      await open(site, view);
      expect(strip()).toBe('2');
      expect(line()).toBe('');
      expect(q('[data-hub-guide-places]')).toBeNull();
      expect(textOf('[data-hub-plans-closed]')).toBe(says);
      mounted.unmount();
      forgetHubPlansForTests();
    }
    mounted = null;
  });

  it('a run that stood still for a week, whose plan has left the board since: the places again, never "Open it" over nothing', async () => {
    const run = { ...DONE_ONE.run, state: 'stopped', ending: 'week', message: 'It stood still for seven days, so it was stopped.' };
    await open(site, { ...DONE_ONE, run, rows: [], counts: { ...DONE_ONE.counts, toChoose: 0 } });
    expect([strip(), line(), q('[data-hub-guide-places]') !== null]).toEqual(['2', '', true]);
    expect(panel().textContent).toContain(run.message);
  });

  it('a run that ended with nothing: its own line, then the comfort, and the places again', async () => {
    await open(site, DONE_NONE);
    expect(strip()).toBe('2');
    expect(line()).toBe(GUIDE.strip.nothing);
    expect(textOf('[data-hub-plans-run-result]')).toBe(DONE_NONE.run.message);
    expect(q('[data-hub-guide-places]')).not.toBeNull();
  });
});

describe('the thought\'s three parts come in one after another', () => {
  const arrived = () => all('[data-hub-guide-arrives]').map((el) => el.dataset.hubGuideArrives);
  it('the first is there, the others wait; a tap brings them all', async () => {
    f.reduced = false;
    await open('desktop', A.empty);
    await tap(place('x'));
    await typeIn('[data-hub-guide-words]', WORDS);
    frames.hold();
    await tap('[data-hub-guide-words-go]');
    expect(arrived()).toEqual(['here', 'waits', 'waits']);
    // Its box can be used before it is drawn.
    await typeIn('[data-hub-guide-direction-words]', 'power');
    act(() => { q('[data-hub-guide-thought]').dispatchEvent(new MouseEvent('pointerdown', { bubbles: true })); });
    await settle();
    expect(arrived()).toEqual(['here', 'here', 'here']);
  });

  it('nobody has to tap: each comes by itself as the one before it has come to rest', async () => {
    f.reduced = false;
    await open('desktop', A.empty);
    await tap(place('x'));
    await typeIn('[data-hub-guide-words]', WORDS);
    frames.hold();
    await tap('[data-hub-guide-words-go]');
    await muchLater();
    expect(arrived()).toEqual(['here', 'waits', 'waits']);
    frames.let();
    await vi.waitFor(async () => { await settle(); expect(arrived()).toEqual(['here', 'here', 'here']); }, { timeout: 20_000, interval: 50 });
  }, 30_000);

  it('with reduced motion all are there at once', async () => {
    await open('desktop', A.empty);
    await tap(place('x'));
    await typeIn('[data-hub-guide-words]', WORDS);
    await tap('[data-hub-guide-words-go]');
    expect(arrived()).toEqual(['here', 'here', 'here']);
  });
});
