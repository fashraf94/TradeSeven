// @vitest-environment jsdom
//
// src/components/CommandCenter/CommandCenterHub.bookHeader.jsdom.test.jsx
//
// The portfolio hub's slice 5 — THE HEADER IN THE BOOK LAYOUT (spec docs/specs/20261126_COMMAND_CENTER_PORTFOLIO_HUB_BUILD_SPEC_V1.md
// PH-16; Amendment D PH-49). In the book layout the header keeps today's date as today's header draws it and puts the market state where
// the account's name is today: "Market open" during the session and "Market closed" at every other time (Amendment F PH-65, replacing
// PH-49's three words). On the phone the date is the design's short one, "Fri 27 Nov" (PH-61, the round before the flip); the wide layouts
// keep today's. The state is the one the hub already reads at render (hub/useHubReaders.js, the games' own getMarketState() read), so it is
// as of the last render: no tick. A player with no book keeps today's header, name and all. The phone's account circle keeps the account's
// initial.

import React, { act } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const f = vi.hoisted(() => ({ portfolio: true }));
vi.mock('../../config/commandCenterPortfolioFlags', () => ({ get COMMAND_CENTER_PORTFOLIO_HUB_ENABLED() { return f.portfolio; } }));
vi.mock('../../config/practiceFieldScreenFlags', () => ({ PRACTICE_FIELD_SCREEN_ENABLED: true }));
vi.mock('../../config/sharedResearchFlags', () => ({ SHARED_RESEARCH_MODE: 'off', SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']), SHARED_RESEARCH_FORM_MODE: 'off' }));
vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal()), useReducedMotion: () => true }));
vi.mock('../../contexts/UserContext', () => ({ useUser: () => ({ user: { displayName: 'Flash', username: 'flash' } }) }));
vi.mock('../../firebase/config', () => ({ db: {}, auth: {}, default: {} }));
vi.mock('firebase/auth', () => ({ getAuth: () => ({ currentUser: { getIdToken: async () => 'token' } }) }));
const r = vi.hoisted(() => ({ agent: null, window: null, market: null, reads: 0, readerRenders: 0 }));
vi.mock('../../services/authIdentity', () => ({ useAuthIdentity: () => ({ resolved: true, uid: 'uid-A', authEpoch: 2 }) }));
// The readers call useAgent once per render (hub/useHubReaders.js): its calls count the readers' renders.
vi.mock('../../hooks/useAgent', () => ({ default: () => { r.readerRenders += 1; return r.agent; } }));
vi.mock('./hub/useHubCompletedBattles', () => ({ default: () => r.window }));
vi.mock('../../utils/marketSchedule', () => ({ getMarketState: () => { r.reads += 1; return r.market; } }));
vi.mock('../../services/forgeWatchlistService', () => ({ listWatchlists: async () => [] }));
vi.mock('../../services/leagueLockService', () => ({ subscribeLeagueLock: (uid, onLock) => { onLock({ locked: false, groupId: null, status: null, endsAtMs: null }); return () => {}; } }));
vi.mock('../../services/hypothesisVersionService', () => ({ listHypothesisVersions: vi.fn(async () => ({ watchlistId: 'wl-1', currentVersion: 0, versions: [], research: [] })) }));
vi.mock('../../hooks/useDailyRegimeBrief', () => ({ default: function useDailyRegimeBrief() { return { dailyBrief: null, keyEvents: [], themes: [], forDate: null, generatedAt: null, isStale: false, loading: true, error: null, refetch: () => {} }; } }));
const net = vi.hoisted(() => ({ answer: null }));
vi.mock('../../utils/fetchWithAuth', () => ({
  fetchWithAuth: async (url) => {
    if (String(url) !== '/api/practice-field/book') return { ok: false, status: 404, json: async () => ({ error: 'not_found' }) };
    const a = typeof net.answer === 'function' ? await net.answer() : net.answer;
    return { ok: a.status >= 200 && a.status < 300, status: a.status, json: async () => a.body };
  },
}));

import CommandCenterHub from './CommandCenterHub';
import { HUB_COPY as COPY, PORTFOLIO_HUB_COPY as BOOK } from './hub/hubCopy';
import { formatHubDate, formatHubShortDate } from './hub/hubDate';
import { buildBookView } from '../../../api/_utils/practiceField/bookView.js';
import { hubSceneInput } from '../../../api/_utils/practiceField/__testsupport__/bookViewScenesHub.js';
import { injectTokens, installFakeLayout, mount, mountFakeBottomNav } from './__fixtures__/hubTestKit';
import useIdeaBook from '../PracticeField/useIdeaBook';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const NOW = Date.UTC(2026, 10, 27, 15, 0);
const UID = 'uid-A';
const DATE = 'Friday, November 27';
/** PH-61: the phone's book header takes the design's short date; the wide layouts keep today's. */
const SHORT = 'Fri 27 Nov';
const dateAt = (where) => (where === 'mobile' ? SHORT : DATE);
const view = () => JSON.parse(JSON.stringify(buildBookView(hubSceneInput('full'))));
const agentReady = () => ({ status: 'ready', agent: { id: 'agent-a', ownerId: UID, name: 'Atlas', archetype: 'degen', stats: { gamesPlayed: 3 } }, ownerUid: UID, ownerEpoch: 2, readError: null, retry: vi.fn() });
const windowOf = () => ({ battles: [], status: 'ready', error: null, ownerUid: UID, ownerEpoch: 2, lastSuccessfulAt: NOW - 60000, generation: 1, reviews: {}, checking: false, refreshing: false, nextAttemptAt: null, carried: false, refresh: vi.fn() });
const hubOf = () => ({ activeBattles: [], activePoll: { epoch: 2, status: 'ready', ownerUid: UID, ownerEpoch: 2, lastSuccessfulAt: NOW - 30000, error: null, refreshing: false }, refreshActiveBattles: vi.fn(), openGame: vi.fn(), openFilmRoom: vi.fn(), setScreen: vi.fn(), setSidebarOpen: vi.fn() });

let layout;
let removeTokens;
let removeNav;
let mounted = [];
let errorSpy;
beforeAll(() => { removeTokens = injectTokens(); });
afterAll(() => { removeTokens(); });
function ClearLastGood() { useIdeaBook({ enabled: true }); return null; }
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  sessionStorage.clear();
  f.portfolio = true;
  r.agent = agentReady();
  r.window = windowOf();
  r.market = { state: 'OPEN', isOpen: true };
  r.reads = 0;
  r.readerRenders = 0;
  net.answer = { status: 404, body: { error: 'not_found' } };
  const x = mount(<ClearLastGood />);
  await flush();
  x.unmount();
  net.answer = { status: 200, body: { book: view() } };
  layout = installFakeLayout();
  removeNav = mountFakeBottomNav();
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  for (const x of mounted) x.unmount();
  mounted = [];
  sessionStorage.clear();
  removeNav();
  layout.restore();
  errorSpy.mockRestore();
  vi.useRealTimers();
});

const flush = () => act(async () => { for (let i = 0; i < 8; i += 1) await Promise.resolve(); });
const SITE_WIDTH = Object.freeze({ mobile: 390, desktop: 1216, tablet: 900, stacked: 600 });
async function render(where, hub = hubOf()) {
  layout.state.hubWidth = SITE_WIDTH[where];
  const x = mount(<CommandCenterHub site={where === 'mobile' ? 'mobile' : 'desktop'} hub={hub} />);
  mounted.push(x);
  await flush();
  return x;
}
const header = () => document.querySelector('[data-hub="shell"] header');
/** The eyebrow: the header's first line, today's date and its second part. */
const eyebrow = () => header().querySelector('h1').previousElementSibling;
const layoutNow = () => document.querySelector('[data-hub-layout]')?.getAttribute('data-hub-layout') ?? null;

describe('the header in the book layout: today\'s date, then the market state where the account\'s name is today (PH-49)', () => {
  // Every state the built source gives (utils/marketSchedule.js getMarketState; hub/bookHeader.test.js holds the census), and its word.
  // PH-65: "Market open" during the session, "Market closed" at every other time.
  const STATES = [
    ['OPEN', 'Market open'],
    ['CLOSED_AFTERHOURS', 'Market closed'],
    ['PRE_MARKET', 'Market closed'],
    ['CLOSED_WEEKEND', 'Market closed'],
    ['CLOSED_HOLIDAY', 'Market closed'],
  ];
  for (const [state, word] of STATES) {
    it.each(['mobile', 'desktop', 'tablet', 'stacked'])(`%s, ${state}: the date, then "${word}", and the title unchanged`, async (where) => {
      r.market = { state, isOpen: state === 'OPEN' };
      await render(where);
      expect(layoutNow()).toBe('book');
      expect(eyebrow().textContent).toBe(`${dateAt(where)} · ${word}`);
      expect(eyebrow().textContent).toBe(COPY.header.eyebrow(where === 'mobile' ? formatHubShortDate(new Date(NOW)) : formatHubDate(new Date(NOW)), word));
      expect(header().querySelector('h1').textContent).toBe(COPY.header.title);
      // The account's name is nowhere in the header now; on the phone its circle keeps the account's initial.
      expect(header().textContent).not.toContain('Flash');
      if (where === 'mobile') expect(header().querySelector('[data-hub-profile]').textContent).toBe('F');
    });
  }

  it.each(['mobile', 'desktop'])('%s: a state the built source does not give shows today\'s date alone, never a guessed word or the name', async (where) => {
    r.market = { state: 'SOMETHING_NEW', isOpen: false };
    await render(where);
    expect(layoutNow()).toBe('book');
    expect(eyebrow().textContent).toBe(dateAt(where));
  });

  it.each(['mobile', 'desktop'])('%s: the words are the hub\'s own pinned copy, and only those two', async (where) => {
    for (const [state, key] of [['OPEN', 'marketOpen'], ['CLOSED_AFTERHOURS', 'marketClosed'], ['PRE_MARKET', 'marketClosed'], ['CLOSED_HOLIDAY', 'marketClosed']]) {
      r.market = { state, isOpen: false };
      await render(where);
      expect(eyebrow().textContent).toBe(`${dateAt(where)} · ${BOOK.header[key]}`);
      expect(eyebrow().textContent).not.toMatch(/After hours/);
      for (const x of mounted) x.unmount();
      mounted = [];
    }
  });
});

describe('a player with no book keeps today\'s header', () => {
  it.each(['mobile', 'desktop', 'tablet', 'stacked'])('%s: no book (404) — the date and the account\'s name, as today', async (where) => {
    net.answer = { status: 404, body: { error: 'not_found' } };
    await render(where);
    expect(layoutNow()).toBe('today');
    expect(eyebrow().textContent).toBe(`${DATE} · Flash`);
    expect(eyebrow().textContent).toBe(COPY.header.eyebrow(DATE, 'Flash'));
  });

  it.each(['mobile', 'desktop'])('%s: the read still out, then failed — today\'s header throughout', async (where) => {
    let answer;
    net.answer = () => new Promise((resolve) => { answer = resolve; });
    await render(where);
    expect(eyebrow().textContent).toBe(`${DATE} · Flash`);
    await act(async () => { answer({ status: 500, body: { error: 'internal' } }); });
    await flush();
    expect(layoutNow()).not.toBe('book');
    expect(eyebrow().textContent).toBe(`${DATE} · Flash`);
  });

  it.each(['mobile', 'desktop'])('%s: the switch off — today\'s header, whatever the book', async (where) => {
    f.portfolio = false;
    await render(where);
    expect(document.querySelector('[data-hub-layout]')).toBeNull();
    expect(eyebrow().textContent).toBe(`${DATE} · Flash`);
  });
});

describe('the book arriving changes the words, never the header', () => {
  it.each([
    ['mobile', '[data-hub-menu]'],
    ['desktop', '[data-hub-report-bug] button'],
  ])('%s: the same header element across today\'s hub and the book layout, and a focused header control keeps its focus', async (where, control) => {
    let answer;
    net.answer = () => new Promise((resolve) => { answer = resolve; });
    await render(where);
    expect(layoutNow()).not.toBe('book');
    const before = header();
    const button = before.querySelector(control);
    expect(button, control).not.toBeNull();
    act(() => { button.focus(); });
    expect(document.activeElement).toBe(button);
    expect(eyebrow().textContent).toBe(`${DATE} · Flash`);
    await act(async () => { answer({ status: 200, body: { book: view() } }); });
    await flush();
    expect(layoutNow()).toBe('book');
    expect(header()).toBe(before);
    expect(header().querySelector(control)).toBe(button);
    expect(document.activeElement).toBe(button);
    expect(eyebrow().textContent).toBe(`${dateAt(where)} · Market open`);
  });
});

describe('the date and the word are of one render (review S5W-1)', () => {
  // The round before the flip: the phone's short date is of the same read as the word (`sections.market.at`), as the wide date is. Both
  // words are "Market closed" either side of midnight now (PH-65), so the date carries the proof: a resize after midnight keeps Friday.
  // Friday 23:59 ET, then Saturday 00:01 ET (EST: UTC−5).
  const FRI_2359 = Date.UTC(2026, 10, 28, 4, 59);
  const SAT_0001 = Date.UTC(2026, 10, 28, 5, 1);
  it.each(['mobile', 'desktop'])('%s: a render of the shell alone (a resize) after midnight keeps the date and the word it read together; the readers\' next render brings both', async (where) => {
    vi.setSystemTime(FRI_2359);
    r.market = { state: 'CLOSED_AFTERHOURS', isOpen: false };
    const hub = hubOf();
    const x = await render(where, hub);
    const fri = where === 'mobile' ? 'Fri 27 Nov' : 'Friday, November 27';
    const sat = where === 'mobile' ? 'Sat 28 Nov' : 'Saturday, November 28';
    expect(eyebrow().textContent).toBe(`${fri} · Market closed`);
    // Midnight passes; the built state would now say a weekend, but nothing has read it.
    vi.setSystemTime(SAT_0001);
    r.market = { state: 'CLOSED_WEEKEND', isOpen: false };
    const reads = r.readerRenders;
    layout.resize({ hubWidth: where === 'mobile' ? 375 : 1180 });
    await flush();
    expect(r.readerRenders, 'the resize re-rendered the shell, not the readers').toBe(reads);
    // Never Saturday's date beside Friday's read: the date is the read's instant, not the clock's.
    expect(eyebrow().textContent).toBe(`${fri} · Market closed`);
    // The readers' next render reads both again.
    x.rerender(<CommandCenterHub site={where === 'mobile' ? 'mobile' : 'desktop'} hub={{ ...hub }} />);
    await flush();
    expect(r.readerRenders).toBeGreaterThan(reads);
    expect(eyebrow().textContent).toBe(`${sat} · Market closed`);
  });
});

describe("the state is the hub's one read at render: no new read, no tick", () => {
  // Review S5T-1: this row proves one read per render and that a clock change alone is no render. It cannot see a timer (only Date is
  // faked here, and no timer fires inside the row): "no timer in any hub file" is the mount guard's activity scan
  // (commandCenterHub.mount.guard.test.js, "S1 hub side — nothing reads, waits, listens…"), which a planted 5 ms tick in the readers fails.
  it.each(['mobile', 'desktop'])('%s: one market read per render of the readers, as before this slice, and a clock change alone reads nothing', async (where) => {
    await render(where);
    expect(layoutNow()).toBe('book');
    expect(r.readerRenders).toBeGreaterThan(0);
    expect(r.reads).toBe(r.readerRenders);
    // The clock moving on is no event: no tick re-renders the hub to read it again (the state is as of the last render).
    const reads = r.reads;
    await act(async () => { vi.setSystemTime(NOW + 10 * 60 * 1000); });
    await flush();
    expect(r.reads).toBe(reads);
  });
});
