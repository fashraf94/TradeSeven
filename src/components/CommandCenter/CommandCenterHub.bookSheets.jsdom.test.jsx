// @vitest-environment jsdom
//
// src/components/CommandCenter/CommandCenterHub.bookSheets.jsdom.test.jsx
//
// The portfolio hub's slice 4 — IDEAS, PARTNERSHIP AND THE SHEETS (spec docs/specs/20261126_COMMAND_CENTER_PORTFOLIO_HUB_BUILD_SPEC_V1.md
// §2, §4 slice 4, §5; Amendment D PH-50 to PH-52; Amendment B PH-30), in the connected hub at every composition, switch on, for a book
// owner (the decision 'book'):
//   1. the Ideas tab: the five sections in order; each door only where its surface is open (PH-51);
//   2. the Partnership tab: the built panel, then the Idea book's History, with no record counts;
//   3. the result sheet: from a Finished row and a History row, on the overlay stack, above the strip, the page inert, focus back to the
//      row; its words are the Idea book's own ResultSheet's, for every finished idea of the B5 scenes;
//   4. the agent's sheet and the archetype's sheet: their contents, their doors landing on the right tab, focus back to the band's half;
//   5. "Worth exploring" for a research-admitted player only; 6. the brief in the agent's sheet and not under the table;
//   7. the band: two buttons with their names; the split bar still no control;
//   8. no "Shadow" anywhere a book owner can reach in the hub (the Huddle sheet's in CommandCenterHub.bookLayoutHuddle.jsdom.test.jsx);
//      a player with no book still sees today's strings;
//   9. PH-52 (a sheet opened from the Loadout sheet returns to it, focus on its control) and PH-30 (the League door's intent);
//  10. where slices 4 and 5 meet, on the merged code (Amendment E PH-63): the archetype's sheet and a desk row open slice 5's Setups
//      panel; no "Shadow" in that panel or the header; the parts' options stay where they are set; the header with the band; the brief;
//      the book leaving and returning.
// S3F-10 (a Retry from the phone Loadout sheet) is in CommandCenterHub.bookCeremony.jsdom.test.jsx, beside App's deploy provider.
// The views are the server's own (buildBookView over the B5 scenes, whose agent is "Atlas"), never hand-written JSON.

import React, { act } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const f = vi.hoisted(() => ({ portfolio: true, screen: true, research: 'off', explore: 'off' }));
vi.mock('../../config/commandCenterPortfolioFlags', () => ({ get COMMAND_CENTER_PORTFOLIO_HUB_ENABLED() { return f.portfolio; } }));
vi.mock('../../config/practiceFieldScreenFlags', () => ({ get PRACTICE_FIELD_SCREEN_ENABLED() { return f.screen; } }));
vi.mock('../../config/sharedResearchFlags', () => ({ get SHARED_RESEARCH_MODE() { return f.research; }, SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']), SHARED_RESEARCH_FORM_MODE: 'off' }));
vi.mock('../../config/exploreFlags', () => ({
  EXPLORE_MODES: Object.freeze(['off', 'allowlist', 'on']),
  get EXPLORE_MODE() { return f.explore; },
  exploreMode: () => f.explore,
  EXPLORE_COMPARE_ROUTE: false,
}));
vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal()), useReducedMotion: () => true }));
const { userState } = vi.hoisted(() => ({ userState: { user: { displayName: 'Flash', username: 'flash' } } }));
vi.mock('../../contexts/UserContext', () => ({ useUser: () => userState }));
vi.mock('../../firebase/config', () => ({ db: {}, auth: {}, default: {} }));
vi.mock('firebase/auth', () => ({ getAuth: () => ({ currentUser: { getIdToken: async () => 'token' } }) }));
const r = vi.hoisted(() => ({ identity: null, agent: null, window: null, market: null }));
vi.mock('../../services/authIdentity', () => ({ useAuthIdentity: () => r.identity }));
vi.mock('../../hooks/useAgent', () => ({ default: () => r.agent }));
vi.mock('./hub/useHubCompletedBattles', () => ({ default: () => r.window }));
vi.mock('../../utils/marketSchedule', () => ({ getMarketState: () => r.market }));
vi.mock('../../services/forgeWatchlistService', () => ({ listWatchlists: async () => [] }));
vi.mock('../../services/leagueLockService', () => ({ subscribeLeagueLock: (uid, onLock) => { onLock({ locked: false, groupId: null, status: null, endsAtMs: null }); return () => {}; } }));
vi.mock('../../services/hypothesisVersionService', () => ({ listHypothesisVersions: vi.fn(async () => ({ watchlistId: 'wl-1', currentVersion: 0, versions: [], research: [] })) }));
// The brief: loading, unless a row sets an error (review S4T-H: the agent's sheet keeps the brief's own Retry).
const bm = vi.hoisted(() => ({ error: null, refetch: null }));
vi.mock('../../hooks/useDailyRegimeBrief', () => ({ default: function useDailyRegimeBrief() { return { dailyBrief: null, keyEvents: [], themes: [], forDate: null, generatedAt: null, isStale: false, loading: !bm.error, error: bm.error, refetch: bm.refetch ?? (() => {}) }; } }));
const svc = vi.hoisted(() => ({ fetchFeed: vi.fn(), fetchSharedResearchRecords: vi.fn(), load: vi.fn() }));
vi.mock('../../services/fantasyTimesClient', () => ({ fetchFeed: svc.fetchFeed }));
vi.mock('../../services/sharedResearchRecords', () => ({ fetchSharedResearchRecords: svc.fetchSharedResearchRecords }));
vi.mock('./hub/loadSharedResearch', () => ({ loadSharedResearch: svc.load }));
const net = vi.hoisted(() => ({ calls: [], answer: null }));
vi.mock('../../utils/fetchWithAuth', () => ({
  fetchWithAuth: async (url, opts) => {
    net.calls.push({ url: String(url), method: opts?.method ?? 'GET' });
    if (String(url) !== '/api/practice-field/book') return { ok: false, status: 404, json: async () => ({ error: 'not_found' }) };
    const a = typeof net.answer === 'function' ? await net.answer() : net.answer;
    return { ok: a.status >= 200 && a.status < 300, status: a.status, json: async () => a.body };
  },
}));

import CommandCenterHub from './CommandCenterHub';
import { HUB_COPY as COPY, PORTFOLIO_HUB_COPY as BOOK_COPY, ARMORY_COPY } from './hub/hubCopy';
import { HUB_LAYERS } from './hub/hubStyle';
import { LOADOUT_COPY } from '../../constants/loadoutCopy';
import useIdeaBook, { REFOCUS_QUIET_MS } from '../PracticeField/useIdeaBook';
import { DesksTab, ResultSheet } from '../PracticeField/IdeaBookScreen';
import { IDEA_BOOK_COPY } from '../PracticeField/ideaBookCopy';
import { BookResultSheet } from './BookSheets';
import { BookPanel } from './BookLayout';
import BookIdeas from './sections/BookIdeas';
import { SCENE_NAMES } from '../../../api/_utils/practiceField/__testsupport__/bookViewScenes.js';
import { openCommandCenterOnLoadout, takeLoadoutEntry } from '../../utils/hubEntryIntent';
import { formatHubDate, formatHubShortDate, headerName } from './hub/hubDate';
import { buildBookView } from '../../../api/_utils/practiceField/bookView.js';
import { hubSceneInput } from '../../../api/_utils/practiceField/__testsupport__/bookViewScenesHub.js';
import { byRole, click, injectTokens, installFakeLayout, mount, mountFakeBottomNav, press } from './__fixtures__/hubTestKit';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const NOW = Date.UTC(2026, 10, 27, 15, 0);
const UID = 'uid-A';
const HOUR = 3600 * 1000;
const iso = (ms) => new Date(ms).toISOString();
const VIEWS = new Map();
/** The server-built view of a B5 scene (Atlas's desk and Trend Follower's desk), cached as JSON. */
const viewOf = (scene) => {
  if (!VIEWS.has(scene)) VIEWS.set(scene, JSON.stringify(buildBookView(hubSceneInput(scene))));
  return JSON.parse(VIEWS.get(scene));
};
const STORIES = [
  { id: 'st_1', type: 'market_mover', headline: 'Switchgear makers jump', subheadline: 'Lead times set the pace.', reporterName: 'Alex', reporterBeat: 'Stock Spotlight', publishedAt: iso(NOW - HOUR), expiresAt: iso(NOW + 5 * HOUR), status: 'published' },
  { id: 'st_2', type: 'macro_alert', headline: 'Rates hold, curve steepens', reporterName: 'Kai', reporterBeat: 'Macro', publishedAt: iso(NOW - 2 * HOUR), expiresAt: iso(NOW + 5 * HOUR), status: 'published' },
];
const recordOf = (sessionId) => ({
  id: `sr_${sessionId}`, origin: 'shared_research', state: 'open', host: { collection: 'sharedResearchSessions', id: sessionId },
  question: 'Who earns from the switchgear backlog?', createdAt: iso(NOW - 3 * HOUR), endedAt: null, terminalReason: null,
  findings: [{}, {}, {}], telemetry: { lastTurnAt: iso(NOW - 20 * 60000) },
});
const agentReady = () => ({ status: 'ready', agent: { id: 'agent-a', ownerId: UID, name: 'Atlas', archetype: 'degen', stats: { gamesPlayed: 3 } }, ownerUid: UID, ownerEpoch: 2, readError: null, retry: vi.fn() });
const windowOf = () => ({ battles: [], status: 'ready', error: null, ownerUid: UID, ownerEpoch: 2, lastSuccessfulAt: NOW - 60000, generation: 1, reviews: {}, checking: false, refreshing: false, nextAttemptAt: null, carried: false, refresh: vi.fn() });
const pollMeta = () => ({ epoch: 2, status: 'ready', ownerUid: UID, ownerEpoch: 2, lastSuccessfulAt: NOW - 30000, error: null, refreshing: false });
const hubOf = (over = {}) => ({ activeBattles: [], activePoll: pollMeta(), refreshActiveBattles: vi.fn(), openGame: vi.fn(), openFilmRoom: vi.fn(), onOpenForge: vi.fn(), setScreen: vi.fn(), ...over });

let layout;
let removeTokens;
let removeNav;
let mounted = [];
let fetchSpy;
let errorSpy;
beforeAll(() => { removeTokens = injectTokens(); });
afterAll(() => { removeTokens(); });

function ClearLastGood() { useIdeaBook({ enabled: true }); return null; }
async function clearLastGood() {
  net.answer = { status: 404, body: { error: 'not_found' } };
  const x = mount(<ClearLastGood />);
  await flush();
  x.unmount();
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  sessionStorage.clear();
  takeLoadoutEntry();
  bm.error = null;
  bm.refetch = null;
  f.portfolio = true;
  f.screen = true;
  f.research = 'off';
  f.explore = 'off';
  r.identity = { resolved: true, uid: UID, authEpoch: 2 };
  r.agent = agentReady();
  r.window = windowOf();
  r.market = { state: 'OPEN', isOpen: true };
  svc.fetchFeed.mockReset().mockResolvedValue(STORIES);
  svc.fetchSharedResearchRecords.mockReset().mockResolvedValue([]);
  svc.load.mockReset().mockResolvedValue({ default: () => <div data-stub-research-body=""><button type="button">inside</button></div> });
  await clearLastGood();
  net.calls = [];
  net.answer = { status: 200, body: { book: viewOf('settledToday') } };
  fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => ({ ok: false, status: 404, json: async () => ({}) }));
  layout = installFakeLayout();
  removeNav = mountFakeBottomNav();
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  for (const x of mounted) x.unmount();
  mounted = [];
  sessionStorage.clear();
  takeLoadoutEntry();
  removeNav();
  layout.restore();
  fetchSpy.mockRestore();
  errorSpy.mockRestore();
  vi.useRealTimers();
});

const flush = () => act(async () => { for (let i = 0; i < 8; i += 1) await Promise.resolve(); });
/** The hub's own widths: the phone at 390 (or `width`); the desktop site's three compositions at 1216, 900 and 600. */
const SITE_WIDTH = Object.freeze({ mobile: 390, mobile320: 320, desktop: 1216, tablet: 900, stacked: 600 });
async function render(where, { hub = hubOf() } = {}) {
  layout.state.hubWidth = SITE_WIDTH[where];
  const site = where.startsWith('mobile') ? 'mobile' : 'desktop';
  const x = mount(<CommandCenterHub site={site} hub={hub} />);
  mounted.push(x);
  await flush();
  await flush();
  return x;
}
const shell = () => document.querySelector('[data-hub="shell"]');
const hostOf = () => mounted[mounted.length - 1].host;
const tabRow = () => document.querySelector('[data-hub-book-tabs]');
const tabs = () => [...tabRow().querySelectorAll('[role="tab"]')];
const tabNamed = (label) => tabs().find((t) => t.textContent === label);
const selected = () => tabs().filter((t) => t.getAttribute('aria-selected') === 'true').map((t) => t.getAttribute('data-hub-book-tab'));
const panel = () => document.querySelector('[data-hub-book-panel]');
const dialogs = () => [...document.querySelectorAll('[role="dialog"]')];
const dialogNamed = (name) => dialogs().find((d) => d.getAttribute('aria-label') === name) ?? null;
const precedes = (a, b) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
const half = (who) => document.querySelector(`[data-hub-band-open="${who}"]`);
const stripOpener = () => byRole(document.querySelector('[data-hub-strip]'), 'button', /Open loadout$/)[0];
const deployOpener = () => byRole(document.querySelector('[data-hub-slot="deploy"]'), 'button', LOADOUT_COPY.openCard)[0];
const loadoutOpener = (where) => (where.startsWith('mobile') ? stripOpener() : deployOpener());
async function openTab(label) {
  click(tabNamed(label));
  await flush();
}
const ideas = () => panel().querySelector('[data-hub-book-ideas]');
const sectionsOf = (root) => [...root.querySelectorAll(':scope > [data-hub-book-ideas-section]')].map((el) => el.getAttribute('data-hub-book-ideas-section'));
const historyRows = (root) => [...root.querySelectorAll('[data-hub-book-history] button')];
const textOf = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : null);

// ── The round before the flip: an idea that settled today, listed once (Amendment F PH-73; the Fable cumulative review's CF-6) ──────

describe('the round before the flip: an idea that settled today is listed once, under "Finished ideas" (PH-73)', () => {
  it.each(['mobile', 'desktop'])('%s, settledToday: the settled idea is not "In the portfolio"; it is one Finished row', async (where) => {
    const view = viewOf('settledToday');
    const settled = view.groups.filter((g) => g.state === 'settled_today');
    expect(settled.length).toBeGreaterThan(0);
    await render(where);
    await openTab('Ideas');
    const portfolio = ideas().querySelector('[data-hub-book-ideas-section="portfolio"]');
    const finished = ideas().querySelector('[data-hub-book-ideas-section="finished"]');
    for (const g of settled) {
      expect(portfolio.querySelector(`[data-hub-book-idea="${g.slot}"]`), g.slot).toBeNull();
      expect(portfolio.textContent, g.slot).not.toContain(BOOK_COPY.ideas.ideaHeading(g.slotName, g.namesText));
      expect(historyRows(finished).filter((b) => b.getAttribute('aria-label').startsWith(`${g.namesText}, `)), g.slot).toHaveLength(1);
    }
    expect([...portfolio.querySelectorAll('[data-hub-book-idea-state]')].map((el) => el.getAttribute('data-hub-book-idea-state')).filter((s) => !['entering', 'holding', 'selling'].includes(s))).toEqual([]);
  });

  it.each(SCENE_NAMES)('%s: "In the portfolio" lists held and entering ideas only, so no idea settled today is both there and under Finished', (scene) => {
    // Review (test lens T4): no early return — every scene builds a view with groups, and a scene that stops doing so fails here.
    const view = viewOf(scene);
    expect(Array.isArray(view.groups)).toBe(true);
    const m = mount(<BookIdeas view={view} onOpenResult={() => {}} />);
    mounted.push(m);
    const portfolio = m.host.querySelector('[data-hub-book-ideas-section="portfolio"]');
    const states = [...portfolio.querySelectorAll('[data-hub-book-idea-state]')].map((el) => el.getAttribute('data-hub-book-idea-state'));
    expect(states.filter((s) => !['entering', 'holding', 'selling'].includes(s))).toEqual([]);
    expect(states).toEqual(view.groups.filter((g) => ['entering', 'holding', 'selling'].includes(g.state)).map((g) => g.state));
  });
});

// ── 1. The Ideas tab ─────────────────────────────────────────────────────────────────────────────────────────────────────

describe('the Ideas tab: the two doors, being worked, in the portfolio, finished, what each desk considered (spec §4 slice 4)', () => {
  it.each(['mobile', 'desktop', 'tablet', 'stacked'])('%s: an admitted player with an open investigation sees the five sections in order, and slice 3\'s stand-in is gone', async (where) => {
    f.research = 'on';
    f.explore = 'on';
    svc.fetchSharedResearchRecords.mockResolvedValue([recordOf('s1')]);
    await render(where);
    await openTab('Ideas');
    await flush();
    expect(panel().getAttribute('data-hub-book-panel')).toBe('ideas');
    expect(sectionsOf(ideas())).toEqual(['doors', 'worked', 'portfolio', 'finished', 'considered']);
    // Today's Research panel (slice 3's stand-in, PH-25) is not drawn.
    expect(panel().querySelector('[data-hub-panel="research"]')).toBeNull();
    const doors = ideas().querySelector('[data-hub-book-ideas-section="doors"]');
    expect([...doors.querySelectorAll('button')].map((b) => b.textContent)).toEqual([COPY.research.door.work, BOOK_COPY.ideas.explore]);
    // Being worked: today's research door's line and its Continue.
    const worked = ideas().querySelector('[data-hub-book-ideas-section="worked"]');
    expect(worked.getAttribute('aria-label')).toBe(BOOK_COPY.ideas.beingWorked);
    expect(worked.querySelector('[data-hub-research-progress="s1"]')).not.toBeNull();
    expect(byRole(worked, 'button', COPY.research.door.continue)).toHaveLength(1);
    expect(byRole(worked, 'button', COPY.research.door.work)).toHaveLength(0);
    // In the portfolio: every slot holding or entering an idea, in the view's order, each its built detail under its heading. The round
    // before the flip (PH-73): a slot that settled today is not one of them; its idea is under "Finished ideas" alone.
    const view = viewOf('settledToday');
    const held = view.groups.filter((g) => ['entering', 'holding', 'selling'].includes(g.state));
    const portfolio = ideas().querySelector('[data-hub-book-ideas-section="portfolio"]');
    expect([...portfolio.querySelectorAll('[data-hub-book-idea]')].map((el) => el.getAttribute('data-hub-book-idea'))).toEqual(held.map((g) => g.slot));
    for (const g of held) {
      const el = portfolio.querySelector(`[data-hub-book-idea="${g.slot}"]`);
      expect(el.querySelector(`[role="region"][aria-label="${g.slotName} idea detail"]`), g.slot).not.toBeNull();
      expect(el.textContent.startsWith(BOOK_COPY.ideas.ideaHeading(g.slotName, g.namesText)), g.slot).toBe(true);
    }
    // Finished: the Idea book's History, every finished idea a row that opens the result.
    const finished = ideas().querySelector('[data-hub-book-ideas-section="finished"]');
    expect(historyRows(finished)).toHaveLength(view.history.items.length);
    expect(historyRows(finished).map((b) => b.getAttribute('aria-label'))).toEqual(view.history.items.map((x) => IDEA_BOOK_COPY.openResult(x.namesText, x.ended)));
    // What each desk considered: folded.
    const considered = ideas().querySelector('[data-hub-book-ideas-section="considered"]');
    expect(considered.querySelector('[data-hub-book-considered-toggle]').getAttribute('aria-expanded')).toBe('false');
    expect(considered.querySelector('[data-hub-book-considered]')).toBeNull();
    // The saved-observation line of the design is not drawn (spec §5).
    expect(panel().textContent).not.toMatch(/may draft from it/i);
  });

  // Amendment G PH-81 (the cleanup after the flip; its review B2): the desk mark is hidden from screen readers everywhere in the hub, and
  // "What each desk considered" draws one beside each desk's written name. The hidden node is the mark's own wrapper, never the name.
  it.each(['mobile', 'desktop'])('%s: "What each desk considered" hides each desk\'s mark from screen readers; the desk\'s name is still read (PH-81)', async (where) => {
    net.answer = { status: 200, body: { book: viewOf('desksAdmit') } };
    await render(where);
    await openTab('Ideas');
    click(ideas().querySelector('[data-hub-book-considered-toggle]'));
    await flush();
    const desks = [...ideas().querySelectorAll('[data-hub-book-considered]')];
    expect(desks.length).toBeGreaterThan(0);
    for (const desk of desks) {
      const mark = desk.querySelector('[data-ib-desk-mark]');
      const hidden = mark.closest('[aria-hidden="true"]');
      expect(hidden, desk.getAttribute('data-hub-book-considered')).not.toBeNull();
      expect(hidden.hasAttribute('data-hub-book-considered-mark')).toBe(true);
      const name = [...desk.querySelectorAll('span')].find((s) => s.children.length === 0 && /’s desk$/.test(s.textContent));
      expect(name, 'the desk\'s written name').toBeTruthy();
      expect(name.closest('[aria-hidden="true"]')).toBeNull();
    }
  });

  it.each(['mobile', 'desktop'])('%s: a player not admitted to research sees no "Work an idea" and nothing being worked; with Explore off, no doors at all', async (where) => {
    svc.fetchSharedResearchRecords.mockResolvedValue([recordOf('s1')]);
    await render(where);
    await openTab('Ideas');
    expect(sectionsOf(ideas())).toEqual(['portfolio', 'finished', 'considered']);
    expect(byRole(ideas(), 'button', COPY.research.door.work)).toHaveLength(0);
    expect(byRole(ideas(), 'button', BOOK_COPY.ideas.explore)).toHaveLength(0);
  });

  it('the Explore door: drawn only at EXPLORE_MODE "on" (for any player), never at "allowlist" (Explore\'s own read admits there); it opens the Search page', async () => {
    f.explore = 'on';
    const hub = hubOf();
    await render('mobile', { hub });
    await openTab('Ideas');
    expect([...ideas().querySelectorAll('[data-hub-book-ideas-section="doors"] button')].map((b) => b.textContent)).toEqual([BOOK_COPY.ideas.explore]);
    click(byRole(ideas(), 'button', BOOK_COPY.ideas.explore)[0]);
    expect(hub.setScreen).toHaveBeenCalledWith('search');
    for (const x of mounted) x.unmount();
    mounted = [];
    f.explore = 'allowlist';
    f.research = 'on';
    await render('mobile');
    await openTab('Ideas');
    expect([...ideas().querySelectorAll('[data-hub-book-ideas-section="doors"] button')].map((b) => b.textContent)).toEqual([COPY.research.door.work]);
  });

  it('"Work an idea" opens today\'s research sheet on its start view; closing it gives focus back to the door', async () => {
    f.research = 'on';
    await render('desktop');
    await openTab('Ideas');
    const work = byRole(ideas(), 'button', COPY.research.door.work)[0];
    click(work);
    await flush();
    const sheet = dialogNamed(COPY.research.workLabel);
    expect(sheet).not.toBeNull();
    press(sheet, 'Escape');
    await flush();
    expect(dialogNamed(COPY.research.workLabel)).toBeNull();
    expect(document.activeElement).toBe(work);
  });

  it('what each desk considered, opened: each desk\'s drafts, word for word the Idea book\'s own Desks content', async () => {
    const view = viewOf('settledToday');
    await render('mobile');
    await openTab('Ideas');
    const toggle = ideas().querySelector('[data-hub-book-considered-toggle]');
    click(toggle);
    await flush();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    const desks = view.desks.filter((d) => d.passed);
    expect(desks.length).toBeGreaterThan(0);
    const screen = mount(<DesksTab view={view} focus="archetype" />);
    for (const d of desks) {
      const ours = ideas().querySelector(`[data-hub-book-passed="${d.desk}"]`);
      const built = screen.host.querySelector(`[data-ib-desk="${d.desk}"]`).lastElementChild;
      expect(textOf(ours), d.desk).toBe(textOf(built));
      expect(ours.querySelectorAll('[data-ib-draft]')).toHaveLength(d.passed.drafts.length);
    }
    screen.unmount();
    click(toggle);
    await flush();
    expect(ideas().querySelector('[data-hub-book-considered]')).toBeNull();
  });

  it('a book with no idea held or entering: "In the portfolio" says so; with no draft considered, that section is not drawn', async () => {
    const view = viewOf('history');
    view.groups = view.groups.map((g) => (g.state === 'open' ? g : { ...viewOf('newBook').groups.find((x) => x.state === 'open'), slot: g.slot, slotName: g.slotName }));
    net.answer = { status: 200, body: { book: view } };
    await render('mobile');
    await openTab('Ideas');
    expect(sectionsOf(ideas())).toEqual(['portfolio', 'finished']);
    // Amendment G PH-79: the words themselves, not only the table's entry.
    expect(textOf(ideas().querySelector('[data-hub-book-ideas-empty]'))).toBe('Nothing held right now.');
    expect(BOOK_COPY.ideas.inPortfolioEmpty).toBe('Nothing held right now.');
  });
});

// Review S4T (the battery's survivors M05 to M09, M57): Being worked's error line, Retry and wait; nothing being worked; Continue; the
// desktop's Explore door.
describe('the Ideas tab, further (review S4T): Being worked\'s states, Continue, and the desktop\'s Explore door', () => {
  const work = () => byRole(ideas(), 'button', COPY.research.door.work)[0];
  it.each(['mobile', 'desktop'])('%s: the read\'s error line and Retry; a Retry that reads moves focus to "Work an idea"; a press inside the wait says when', async (where) => {
    f.research = 'on';
    svc.fetchSharedResearchRecords.mockRejectedValue(new Error('offline'));
    await render(where);
    await openTab('Ideas');
    await flush();
    const error = () => ideas().querySelector('[data-hub-research-door-error]');
    expect(error()).not.toBeNull();
    expect(error().textContent).toContain(COPY.research.door.error);
    click(byRole(error(), 'button', COPY.research.retry)[0]);
    await flush();
    expect(document.activeElement).toBe(work());
    expect(error()).not.toBeNull();
    vi.setSystemTime(NOW + 10_000);
    click(byRole(error(), 'button', COPY.research.retry)[0]);
    await flush();
    expect(ideas().querySelector('[data-hub-research-door-wait]')).not.toBeNull();
  });

  it('an admitted player with nothing open and no error: no "Being worked" section', async () => {
    f.research = 'on';
    await render('mobile');
    await openTab('Ideas');
    await flush();
    expect(sectionsOf(ideas())).toEqual(['doors', 'portfolio', 'finished', 'considered']);
  });

  it('desktop: Continue opens its investigation in today\'s research sheet', async () => {
    f.research = 'on';
    svc.fetchSharedResearchRecords.mockResolvedValue([recordOf('s1')]);
    await render('desktop');
    await openTab('Ideas');
    await flush();
    click(byRole(ideas(), 'button', COPY.research.door.continue)[0]);
    await flush();
    expect(dialogs()).toHaveLength(1);
    expect(dialogNamed(COPY.research.workLabel)).not.toBeNull();
  });

  it('desktop: the Explore door opens the Search page', async () => {
    f.explore = 'on';
    const hub = hubOf();
    await render('desktop', { hub });
    await openTab('Ideas');
    click(byRole(ideas(), 'button', BOOK_COPY.ideas.explore)[0]);
    expect(hub.setScreen).toHaveBeenCalledWith('search');
  });
});

// ── 2. The Partnership tab ───────────────────────────────────────────────────────────────────────────────────────────────

describe('the Partnership tab: History with the Ideas filter (PH-6), and no record counts', () => {
  // The round before the flip (Amendment F PH-64; the Fable cumulative review's CF-7, slice 4 R-8): for a book owner the tab draws no
  // reserved line ("Partnership isn't part of this release…") and no visible "History": the Idea book's "Finished ideas" is its one visible
  // heading, and the section keeps its spoken name.
  it.each(['mobile', 'desktop'])('%s: no reserved line, no visible "History"; "Finished ideas" is the one visible heading, and the section keeps a spoken name', async (where) => {
    const view = viewOf('history');
    net.answer = { status: 200, body: { book: view } };
    await render(where);
    await openTab('Partnership');
    const body = panel().querySelector('[data-hub-book-partnership]');
    expect(body).not.toBeNull();
    expect(body.querySelector('[data-hub-panel="partnership"]')).toBeNull();
    expect(body.textContent).not.toContain(COPY.partnership.reserved);
    expect(body.textContent).not.toMatch(/isn.t part of this release/);
    const history = body.querySelector('[data-hub-book-partnership-section="history"]');
    expect(history.tagName).toBe('SECTION');
    expect(history.getAttribute('aria-label')).toBe(BOOK_COPY.partnership.history);
    // No visible "History": no heading element, and the word is drawn nowhere in the tab.
    expect(body.querySelectorAll('h1, h2, h3, h4, [role="heading"]')).toHaveLength(0);
    expect(body.textContent).not.toContain(BOOK_COPY.partnership.history);
    // One visible heading: the Idea book's own "Finished ideas", once.
    expect(body.textContent.split(IDEA_BOOK_COPY.finished)).toHaveLength(2);
    expect(body.firstElementChild).toBe(history);
    expect(historyRows(history).map((b) => b.getAttribute('aria-label'))).toEqual(view.history.items.map((x) => IDEA_BOOK_COPY.openResult(x.namesText, x.ended)));
    // No record counts (they wait for the view's `record`, slice 0b): no tally of finished ideas, ahead or behind.
    expect(body.textContent).not.toMatch(/\bahead\b|\bbehind\b|\d+\s+finished/i);
  });

  // The letter of PH-64 (the review's refuter, D1): "Finished ideas" is the tab's ONLY visible heading, so a Huddle member's game plan
  // ("Game plan", "Recent plans") is not drawn here either; today's plan stays on the Huddle chip. The round's report asks whether
  // "Recent plans" should come back (the restore is `{sections.huddlePartnership ? <AreaBody …/> : null}` in PartnershipBody, and it
  // flips this row).
  it.each([
    ['ready, with recent plans', { status: 'ready', today: null, history: [{ etDate: '2026-11-26', text: 'Thu 26 Nov · Hold the energy names' }], asOf: null }],
    ['loading', { status: 'loading', today: null, history: [], asOf: null }],
    ['error', { status: 'error', today: null, history: [], asOf: null }],
  ])('a Huddle member\'s game plan (%s) is not drawn on the book\'s Partnership tab; "Finished ideas" stays its one visible heading', (_, huddle) => {
    const view = viewOf('history');
    const m = mount(<BookPanel idBase="t" tab="partnership" view={view} layout="p390" sections={{ huddlePartnership: huddle }} actions={{}} onSelectTab={() => {}} onOpenResult={() => {}} reducedMotion />);
    mounted.push(m);
    const body = m.host.querySelector('[data-hub-book-partnership]');
    expect(body.querySelector('[data-hub-panel="partnership"]')).toBeNull();
    for (const word of [COPY.huddle.partnershipHeading, COPY.huddle.recentPlans, COPY.huddle.partnershipNote, COPY.partnership.reserved, BOOK_COPY.partnership.history]) expect(body.textContent).not.toContain(word);
    expect(body.textContent.split(IDEA_BOOK_COPY.finished)).toHaveLength(2);
    expect(body.firstElementChild).toBe(body.querySelector('[data-hub-book-partnership-section="history"]'));
    expect(body.children).toHaveLength(1);
  });
});

// ── 3. The result sheet ──────────────────────────────────────────────────────────────────────────────────────────────────

describe('the result sheet: a hub sheet hosting the finished idea\'s result (Phase 0 §4 B4)', () => {
  async function openFrom(where, tab) {
    net.answer = { status: 200, body: { book: viewOf('history') } };
    await render(where);
    await openTab(tab);
    const root = tab === 'Ideas' ? ideas() : panel().querySelector('[data-hub-book-partnership]');
    const row = historyRows(root)[1];
    // No pre-focus: a tap focuses nothing on Safari, so the sheet must be handed its row.
    click(row);
    await flush();
    return row;
  }
  it.each([['mobile', 'Ideas'], ['mobile', 'Partnership'], ['desktop', 'Ideas'], ['desktop', 'Partnership'], ['stacked', 'Partnership']])('%s, from %s: on the overlay stack, above the strip and the nav, the page inert; Escape gives focus back to the row', async (where, tab) => {
    const row = await openFrom(where, tab);
    const sheet = dialogNamed(BOOK_COPY.result.label);
    expect(sheet).not.toBeNull();
    expect(sheet.getAttribute('data-hub-sheet')).toBe(where === 'mobile' ? 'bottom' : 'dialog');
    const item = viewOf('history').history.items[1];
    expect(sheet.textContent).toContain(item.namesText);
    expect(sheet.textContent).toContain(BOOK_COPY.result.eyebrow(item.slotLabel));
    // The overlay stack: the hub knows a modal is open, and the page behind (App's root, the strip and the nav) is inert.
    expect(shell().hasAttribute('data-hub-modal-open')).toBe(true);
    expect(hostOf().hasAttribute('inert')).toBe(true);
    // Above the strip (40) and BottomNav (50): the hub's sheet layer.
    const overlay = sheet.closest('[data-hub-sheet-overlay]');
    expect(Number(overlay.style.zIndex)).toBe(HUB_LAYERS.sheet);
    expect(HUB_LAYERS.sheet).toBeGreaterThan(HUB_LAYERS.strip);
    expect(HUB_LAYERS.sheet).toBeGreaterThan(50);
    press(sheet, 'Escape');
    await flush();
    expect(dialogNamed(BOOK_COPY.result.label)).toBeNull();
    expect(hostOf().hasAttribute('inert')).toBe(false);
    expect(document.activeElement).toBe(row);
  });

  it.each([['mobile', 'Ideas'], ['desktop', 'Partnership']])('%s, from %s: Close gives focus back to the row too', async (where, tab) => {
    const row = await openFrom(where, tab);
    click(byRole(dialogNamed(BOOK_COPY.result.label), 'button', COPY.sheet.close)[0]);
    await flush();
    expect(dialogNamed(BOOK_COPY.result.label)).toBeNull();
    expect(document.activeElement).toBe(row);
  });

  it('its words are the Idea book\'s own ResultSheet\'s, for every finished idea of the B5 scenes', () => {
    const items = [...viewOf('history').history.items, ...viewOf('settledToday').history.items];
    expect(items.length).toBeGreaterThan(5);
    // Review S4G-7: no B5 item lacks its thesis or its end date, which the view allows; trimmed copies of a scene's item cover both.
    items.push({ ...items[0], thesis: null }, { ...items[1], endedOn: null }, { ...items[2], thesis: null, endedOn: null, lastCall: null });
    for (const item of items) {
      const theirs = mount(<ResultSheet f={item} layout="p390" onClose={() => {}} />);
      const expected = textOf(theirs.host.querySelector('[role="dialog"]'));
      theirs.unmount();
      const ours = mount(<BookResultSheet f={item} phone onClose={() => {}} />);
      const got = textOf(document.querySelector(`[role="dialog"][aria-label="${BOOK_COPY.result.label}"]`));
      ours.unmount();
      expect(got, item.namesText).toBe(expected);
    }
  });
});

// ── 4–6. The agent's sheet and the archetype's sheet ─────────────────────────────────────────────────────────────────────

describe('the agent\'s sheet (the band\'s agent half): today\'s brief, worth exploring, its desk; the archetype\'s sheet: who runs the short-term slot, its desk', () => {
  it.each(['mobile', 'desktop', 'tablet', 'stacked'])('%s: the agent\'s sheet holds the brief, "Worth exploring" for a research-admitted player and its desk; Open Ideas lands on Ideas', async (where) => {
    f.research = 'on';
    await render(where);
    const opener = half('agent');
    click(opener);
    await flush();
    const sheet = dialogNamed(BOOK_COPY.agentSheet.title);
    expect(sheet).not.toBeNull();
    expect(sheet.textContent.startsWith(`Atlas${BOOK_COPY.agentSheet.title}`)).toBe(true);
    const parts = [...sheet.querySelectorAll('[data-hub-book-sheet-section]')].map((el) => el.getAttribute('data-hub-book-sheet-section'));
    expect(parts).toEqual(['brief', 'explore', 'desk']);
    // Today's brief: today's BriefSection, here and not under the Overview's table.
    expect(sheet.querySelector('[data-hub-book-sheet-section="brief"] [data-hub-section="brief"]')).not.toBeNull();
    // Worth exploring: the story selector's stories, with today's "Work an idea".
    const explore = sheet.querySelector('[data-hub-book-sheet-section="explore"]');
    expect(explore.textContent).toContain(STORIES[0].headline);
    expect(byRole(explore, 'button', COPY.research.door.work)).toHaveLength(1);
    // Its desk in one line, the view's words: the desk's name and lane.
    const desk = viewOf('settledToday').desks.find((d) => d.desk === 'shadow');
    expect(textOf(sheet.querySelector('[data-hub-book-desk-line="shadow"]'))).toBe(`${desk.deskName}${COPY.sep}${desk.lane}`.replace(/\s+/g, ' ').trim());
    // The round before the flip (the slice 4 report's R-7): the desk's mark is hidden from screen readers, so its name is heard once.
    // Review (test lens T1): the hidden node is the mark's own wrapper, never the line, whose name must still be read.
    expect(sheet.querySelector('[data-hub-book-desk-line="shadow"] [data-ib-desk-mark]').closest('[aria-hidden="true"]')?.hasAttribute('data-hub-book-desk-mark')).toBe(true);
    expect(sheet.querySelector('[data-hub-book-desk-line="shadow"]').closest('[aria-hidden="true"]')).toBeNull();
    click(byRole(sheet, 'button', BOOK_COPY.agentSheet.openIdeas)[0]);
    await flush();
    expect(dialogNamed(BOOK_COPY.agentSheet.title)).toBeNull();
    expect(selected()).toEqual(['ideas']);
    expect(panel().getAttribute('data-hub-book-panel')).toBe('ideas');
    expect(document.activeElement).toBe(half('agent'));
  });

  it.each(['mobile', 'desktop'])('%s: Escape closes the agent\'s sheet and gives focus back to the band\'s agent half', async (where) => {
    await render(where);
    const opener = half('agent');
    click(opener);
    await flush();
    const sheet = dialogNamed(BOOK_COPY.agentSheet.title);
    expect(hostOf().hasAttribute('inert')).toBe(true);
    press(sheet, 'Escape');
    await flush();
    expect(dialogNamed(BOOK_COPY.agentSheet.title)).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it.each(['mobile', 'desktop'])('%s: "Worth exploring" is absent for a player not admitted to research', async (where) => {
    await render(where);
    click(half('agent'));
    await flush();
    const sheet = dialogNamed(BOOK_COPY.agentSheet.title);
    expect([...sheet.querySelectorAll('[data-hub-book-sheet-section]')].map((el) => el.getAttribute('data-hub-book-sheet-section'))).toEqual(['brief', 'desk']);
    expect(sheet.textContent).not.toContain(BOOK_COPY.agentSheet.worthExploring);
    expect(byRole(sheet, 'button', COPY.research.door.work)).toHaveLength(0);
  });

  // Review S4T-G (M17, M18): the selector's first three stories, each with its reporter.
  it('"Worth exploring" lists the selector\'s first three stories, each with its reporter', async () => {
    f.research = 'on';
    const more = [3, 4].map((n) => ({ ...STORIES[1], id: `st_${n}`, headline: `Story ${n}`, reporterName: `R${n}`, publishedAt: iso(NOW - (n + 1) * HOUR) }));
    svc.fetchFeed.mockResolvedValue([...STORIES, ...more]);
    await render('mobile');
    click(half('agent'));
    await flush();
    const items = [...dialogNamed(BOOK_COPY.agentSheet.title).querySelectorAll('[data-hub-book-sheet-section="explore"] li')];
    expect(items).toHaveLength(3);
    expect(items[0].textContent).toBe(`${STORIES[0].headline}${STORIES[0].reporterName}`);
  });

  // Review S4T-H (M16): the brief in the agent's sheet keeps its own Retry.
  it('the brief in the agent\'s sheet keeps its own Retry', async () => {
    bm.error = new Error('offline');
    bm.refetch = vi.fn();
    await render('mobile');
    click(half('agent'));
    await flush();
    const brief = dialogNamed(BOOK_COPY.agentSheet.title).querySelector('[data-hub-book-sheet-section="brief"]');
    click(byRole(brief, 'button', COPY.brief.retry)[0]);
    await flush();
    expect(bm.refetch).toHaveBeenCalledTimes(1);
  });

  it.each(['mobile', 'desktop'])('%s: an admitted player with no story to offer gets no "Worth exploring" either', async (where) => {
    f.research = 'on';
    svc.fetchFeed.mockResolvedValue([]);
    await render(where);
    click(half('agent'));
    await flush();
    expect(dialogNamed(BOOK_COPY.agentSheet.title).querySelector('[data-hub-book-sheet-section="explore"]')).toBeNull();
  });

  it.each(['mobile', 'desktop'])('%s: the daily brief is no longer drawn under the Overview\'s table', async (where) => {
    await render(where);
    expect(panel().getAttribute('data-hub-book-panel')).toBe('overview');
    expect(panel().querySelector('[data-hub-book-under]')).not.toBeNull();
    expect(document.querySelectorAll('[data-hub-section="brief"]')).toHaveLength(0);
  });

  it.each(['mobile', 'desktop', 'tablet', 'stacked'])('%s: the archetype\'s sheet: who runs the short-term slot and its desk, nothing else; Open Setups lands on Setups, Escape gives focus back', async (where) => {
    await render(where);
    const opener = half('archetype');
    click(opener);
    await flush();
    const sheet = dialogNamed(BOOK_COPY.archetypeSheet.title);
    expect(sheet).not.toBeNull();
    // The round before the flip (Amendment F PH-74; the Fable cumulative review's CF-8): under the title the archetype's name alone — no
    // role line repeating "Who runs your short-term slot" — and the desk line is the desk's name without the server's lane (whose
    // "{archetype} · Short-term" doubled the name: "Trend Follower's desk · Trend Follower · Short-term").
    expect(textOf(sheet.querySelector('[data-hub-book-runs]'))).toBe('Trend Follower');
    // The role is said once: in the title.
    expect(sheet.textContent.split(BOOK_COPY.band.archetypeRole)).toHaveLength(2);
    expect(sheet.textContent.split(BOOK_COPY.archetypeSheet.title)).toHaveLength(2);
    const desk = viewOf('settledToday').desks.find((d) => d.desk === 'archetype');
    expect(desk.lane).toBe('Trend Follower · Short-term');
    expect(textOf(sheet.querySelector('[data-hub-book-desk-line="archetype"]'))).toBe(desk.deskName);
    expect(textOf(sheet.querySelector('[data-hub-book-desk-line="archetype"]'))).toBe('Trend Follower’s desk');
    // R-7: the desk's mark is hidden from screen readers here too.
    expect(sheet.querySelector('[data-hub-book-desk-line="archetype"] [data-ib-desk-mark]').closest('[aria-hidden="true"]')?.hasAttribute('data-hub-book-desk-mark')).toBe(true);
    expect(sheet.querySelector('[data-hub-book-desk-line="archetype"]').closest('[aria-hidden="true"]')).toBeNull();
    // The name is drawn twice in the sheet at most: once alone, once in its desk's name.
    expect(sheet.textContent.split('Trend Follower').length - 1).toBe(2);
    // Nothing else: the close, the one door; no list of archetypes, no "Change".
    expect([...sheet.querySelectorAll('button')].map((b) => b.getAttribute('aria-label') || b.textContent)).toEqual([COPY.sheet.close, BOOK_COPY.archetypeSheet.openSetups]);
    press(sheet, 'Escape');
    await flush();
    expect(document.activeElement).toBe(opener);
    click(opener);
    await flush();
    click(byRole(dialogNamed(BOOK_COPY.archetypeSheet.title), 'button', BOOK_COPY.archetypeSheet.openSetups)[0]);
    await flush();
    expect(dialogNamed(BOOK_COPY.archetypeSheet.title)).toBeNull();
    expect(selected()).toEqual(['setups']);
    expect(document.activeElement).toBe(half('archetype'));
  });
});

// ── 7. The band's halves ─────────────────────────────────────────────────────────────────────────────────────────────────

describe('the band: each half one button named as the design names it; the split bar no control (PH-39)', () => {
  it.each(['mobile', 'mobile320', 'desktop', 'tablet', 'stacked'])('%s: two buttons, the agent\'s and the archetype\'s, ending "Open"; their drawn words read once; the bar holds nothing focusable', async (where) => {
    await render(where);
    const view = viewOf('settledToday');
    const status = (desk) => view.strip.find((s) => s.desk === desk)?.text ?? null;
    const buttons = [...document.querySelectorAll('[data-hub-stage] button')];
    expect(buttons.map((b) => b.getAttribute('data-hub-band-open'))).toEqual(['agent', 'archetype']);
    expect(half('agent').getAttribute('aria-label')).toBe(BOOK_COPY.band.openHalf('Atlas', BOOK_COPY.band.agentRole, status('shadow')));
    expect(half('archetype').getAttribute('aria-label')).toBe(BOOK_COPY.band.openHalf('Trend Follower', BOOK_COPY.band.archetypeRole, status('archetype')));
    for (const b of buttons) expect(b.getAttribute('aria-label').endsWith('. Open')).toBe(true);
    for (const b of buttons) expect(b.getAttribute('aria-haspopup')).toBe('dialog');
    // Each button is stretched over its half's cells, whatever the band's row aligns its items to: the desktop's aligns them to the
    // start, where an empty button is 44 px tall (headless Edge at 1440: the figure and the words were not under it). jsdom draws no
    // layout, so this pins the style the real-browser pass proved.
    for (const b of buttons) expect([b.style.alignSelf, b.style.justifySelf]).toEqual(['stretch', 'stretch']);
    // The drawn names and status lines are read once, in the buttons' names.
    for (const el of document.querySelectorAll('[data-hub-band-name], [data-hub-band-status]')) expect(el.getAttribute('aria-hidden')).toBe('true');
    // The split bar: still no control, no focusable, no handler (PH-39).
    const bar = document.querySelector('[data-hub-band-bar]');
    expect(bar.querySelectorAll('button, a, [tabindex], [role="button"]')).toHaveLength(0);
    expect(Object.keys(bar).filter((k) => k.startsWith('__reactProps$')).flatMap((k) => Object.keys(bar[k]).filter((p) => /^on[A-Z]/.test(p)))).toEqual([]);
    // The live region stays outside both buttons, the band's last part.
    const live = document.querySelector('[data-hub-band-live]');
    for (const b of buttons) expect(b.contains(live)).toBe(false);
    // The design's chevron, one per half (Amendment H PH-91: both halves, for every name, at every width — 320 included).
    const chevrons = document.querySelectorAll('[data-hub-band-chevron]').length;
    expect(chevrons).toBe(2);
  });

  it('a one-word archetype name: both chevrons all the same, on the phone and the desktop (Amendment H PH-91; the cleanup\'s Q-3)', async () => {
    const view = viewOf('settledToday');
    view.archetype = { ...view.archetype, name: 'Speculator' };
    net.answer = { status: 200, body: { book: view } };
    for (const where of ['mobile', 'mobile320', 'desktop']) {
      await render(where);
      expect([...document.querySelectorAll('[data-hub-band-chevron]')].map((el) => el.getAttribute('data-hub-band-chevron')), where).toEqual(['agent', 'archetype']);
      for (const x of mounted) x.unmount();
      mounted = [];
    }
  });

  it('a player with no book: today\'s hero, and no band button', async () => {
    net.answer = { status: 404, body: { error: 'not_found' } };
    await render('mobile');
    expect(document.querySelector('[data-hub-layout]').getAttribute('data-hub-layout')).toBe('today');
    expect(document.querySelectorAll('[data-hub-band-open]')).toHaveLength(0);
  });
});

// ── 8. No "Shadow" for a book owner (PH-50) ──────────────────────────────────────────────────────────────────────────────

/** Every visible text node and every label in `root` that names Shadow, each as drawn. */
function shadowHits(root) {
  const hits = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) if (/shadow/i.test(node.nodeValue)) hits.push(node.nodeValue.trim());
  for (const el of [root, ...root.querySelectorAll('*')]) {
    for (const attr of ['aria-label', 'title', 'alt', 'placeholder']) if (el.hasAttribute?.(attr) && /shadow/i.test(el.getAttribute(attr))) hits.push(el.getAttribute(attr));
  }
  return hits;
}

describe('no "Shadow" anywhere a book owner can reach in the hub (Amendment D PH-50)', () => {
  it.each(['mobile', 'desktop', 'tablet', 'stacked'])('%s: the page, every tab, the loadout, the armory, the result, the agent\'s and the archetype\'s sheets', async (where) => {
    f.research = 'on';
    f.explore = 'on';
    await render(where);
    const seen = [];
    const look = (label) => { for (const s of shadowHits(document.body)) seen.push(`${label}: ${s}`); };
    look('the page');
    for (const label of ['Ideas', 'Setups', 'Partnership', 'Overview']) { await openTab(label); look(label); }
    // The Deploy card's title names the agent (the wide compositions).
    if (where !== 'mobile') expect(document.querySelector('[data-hub-slot="deploy"]').textContent).toContain(BOOK_COPY.named.deployTitle('Atlas'));
    click(loadoutOpener(where));
    await flush();
    look('the loadout');
    click(byRole(dialogNamed(BOOK_COPY.loadoutSheet), 'button', LOADOUT_COPY.changeArmor(LOADOUT_COPY.games.baggerbomb))[0]);
    await flush();
    look('the armory');
    const armory = dialogNamed(ARMORY_COPY.title);
    expect(armory).not.toBeNull();
    if (where !== 'mobile') expect(armory.textContent).toContain(BOOK_COPY.named.armoryCentre('Atlas'));
    press(armory, 'Escape');
    await flush();
    press(dialogNamed(BOOK_COPY.loadoutSheet), 'Escape');
    await flush();
    for (const who of ['agent', 'archetype']) {
      click(half(who));
      await flush();
      look(`the ${who}'s sheet`);
      press(dialogs()[0], 'Escape');
      await flush();
    }
    await openTab('Ideas');
    click(historyRows(ideas())[0]);
    await flush();
    expect(dialogNamed(BOOK_COPY.result.label)).not.toBeNull();
    look('the result');
    expect(seen).toEqual([]);
  });

  it.each(['desktop', 'stacked'])('%s: a player with no book still sees today\'s strings — the Deploy card\'s title and the armory dialog\'s centre say "Shadow"', async (where) => {
    net.answer = { status: 404, body: { error: 'not_found' } };
    await render(where);
    expect(document.querySelector('[data-hub-layout]').getAttribute('data-hub-layout')).toBe('today');
    expect(document.querySelector('[data-hub-slot="deploy"]').textContent).toContain(COPY.deploy.title);
    click(byRole(document, 'button', LOADOUT_COPY.changeArmor(LOADOUT_COPY.games.baggerbomb))[0]);
    await flush();
    expect(dialogNamed(ARMORY_COPY.title).textContent).toContain(ARMORY_COPY.centre);
  });

  // Since Amendment J PH-107 the view's agent.name comes first, so here the view names none either.
  it('with no usable agent name, the view\'s or the hub\'s, the lines say "your agent" (the band\'s rule and fallback)', async () => {
    r.agent = { ...agentReady(), agent: { ...agentReady().agent, name: '   ' } };
    net.answer = { status: 200, body: { book: JSON.parse(JSON.stringify(buildBookView(hubSceneInput('settledToday', { agentName: null })))) } };
    await render('desktop');
    expect(document.querySelector('[data-hub-slot="deploy"]').textContent).toContain(BOOK_COPY.named.deployTitle(BOOK_COPY.named.agentFallback));
    click(deployOpener());
    await flush();
    click(byRole(dialogNamed(BOOK_COPY.loadoutSheet), 'button', LOADOUT_COPY.changeArmor(LOADOUT_COPY.games.baggerbomb))[0]);
    await flush();
    expect(dialogNamed(ARMORY_COPY.title).textContent).toContain(BOOK_COPY.named.armoryCentre(BOOK_COPY.band.agentFallback));
    expect(shadowHits(document.body)).toEqual([]);
  });
});

// ── 9. PH-52 and PH-30 ───────────────────────────────────────────────────────────────────────────────────────────────────

describe('PH-52: a sheet opened from the Loadout sheet opens over it, and its close returns to the Loadout sheet with focus on its control', () => {
  it.each(['mobile', 'desktop', 'tablet'])('%s: the armory, opened from the Loadout sheet — Escape lands back on the Loadout sheet\'s armor row; the Loadout\'s own close then gives focus to its opener', async (where) => {
    await render(where);
    const opener = loadoutOpener(where);
    click(opener);
    await flush();
    const loadout = dialogNamed(BOOK_COPY.loadoutSheet);
    const row = byRole(loadout, 'button', LOADOUT_COPY.changeArmor(LOADOUT_COPY.games.baggerbomb))[0];
    click(row);
    await flush();
    const armory = dialogNamed(ARMORY_COPY.title);
    expect(armory).not.toBeNull();
    // The Loadout sheet stays, under the armory, inert while the armory is on top.
    expect(dialogNamed(BOOK_COPY.loadoutSheet)).toBe(loadout);
    expect(loadout.closest('[data-hub-sheet-overlay]').hasAttribute('inert')).toBe(true);
    press(armory, 'Escape');
    await flush();
    expect(dialogNamed(ARMORY_COPY.title)).toBeNull();
    expect(dialogNamed(BOOK_COPY.loadoutSheet)).toBe(loadout);
    expect(loadout.closest('[data-hub-sheet-overlay]').hasAttribute('inert')).toBe(false);
    expect(document.activeElement).toBe(row);
    expect(hostOf().hasAttribute('inert')).toBe(true);
    press(loadout, 'Escape');
    await flush();
    expect(dialogNamed(BOOK_COPY.loadoutSheet)).toBeNull();
    expect(hostOf().hasAttribute('inert')).toBe(false);
    expect(document.activeElement).toBe(loadoutOpener(where));
  });

  it.each(['mobile', 'desktop'])('%s: the armory\'s Close does the same', async (where) => {
    await render(where);
    click(loadoutOpener(where));
    await flush();
    const row = byRole(dialogNamed(BOOK_COPY.loadoutSheet), 'button', LOADOUT_COPY.changeArmor(LOADOUT_COPY.games.baggerbomb))[0];
    click(row);
    await flush();
    click(byRole(dialogNamed(ARMORY_COPY.title), 'button', COPY.sheet.close)[0]);
    await flush();
    expect(dialogNamed(ARMORY_COPY.title)).toBeNull();
    expect(dialogNamed(BOOK_COPY.loadoutSheet)).not.toBeNull();
    expect(document.activeElement).toBe(row);
  });

  it.each(['mobile', 'desktop'])('%s: a shipped sheet (the agent record), opened from the Loadout sheet, opens over it; its close lands back on the record\'s button', async (where) => {
    await render(where);
    click(loadoutOpener(where));
    await flush();
    const loadout = dialogNamed(BOOK_COPY.loadoutSheet);
    const record = [...loadout.querySelectorAll('button')].find((b) => b.textContent === COPY.loadout.openRecord);
    expect(record, 'the Loadout sheet\'s record button').toBeTruthy();
    click(record);
    await flush();
    // The record is a shipped sheet the hub registers `within` its root; the Loadout sheet, a HubSheet under it, stays and goes inert.
    expect(dialogNamed(BOOK_COPY.loadoutSheet)).toBe(loadout);
    expect(loadout.closest('[data-hub-sheet-overlay]').hasAttribute('inert')).toBe(true);
    const shipped = dialogs().filter((d) => d !== loadout);
    expect(shipped.length).toBeGreaterThan(0);
    const close = shipped.flatMap((d) => [...d.querySelectorAll('button')]).find((b) => /close/i.test(b.getAttribute('aria-label') ?? b.textContent));
    expect(close, 'the record sheet\'s close').toBeTruthy();
    click(close);
    await flush();
    expect(dialogNamed(BOOK_COPY.loadoutSheet)).toBe(loadout);
    expect(loadout.closest('[data-hub-sheet-overlay]').hasAttribute('inert')).toBe(false);
    expect(document.activeElement).toBe(record);
  });

  it('a sheet opened from anywhere else replaces the open one, as today (one slot): the agent\'s sheet\'s "Work an idea" replaces it, focus back to the band\'s half', async () => {
    f.research = 'on';
    await render('mobile');
    const opener = half('agent');
    click(opener);
    await flush();
    click(byRole(dialogNamed(BOOK_COPY.agentSheet.title), 'button', COPY.research.door.work)[0]);
    await flush();
    expect(dialogNamed(BOOK_COPY.agentSheet.title)).toBeNull();
    const research = dialogNamed(COPY.research.workLabel);
    expect(research).not.toBeNull();
    press(research, 'Escape');
    await flush();
    expect(dialogs()).toEqual([]);
    expect(document.activeElement).toBe(opener);
  });
});

// Review S4W-2, S4W-3 (the HU-4 / S3W-2 rule: no sheet opens without a tap): the book layout's own sheets close when the layout leaves
// the book, and a result closes when the view no longer holds its idea, so none reopens on its own when the book or the idea comes back.
describe('the book layout\'s new sheets never reopen without a tap (review S4W-2, S4W-3)', () => {
  let clock = NOW;
  async function refocus(answer) {
    net.answer = answer;
    clock += REFOCUS_QUIET_MS + 1000;
    vi.setSystemTime(clock);
    await act(async () => { window.dispatchEvent(new Event('focus')); });
    await flush();
    await flush();
  }
  it.each([['mobile', 'agent'], ['desktop', 'agent'], ['mobile', 'archetype'], ['desktop', 'archetype']])('%s: the %s\'s sheet, open when a read takes the book away, is gone when the book comes back', async (where, who) => {
    clock = NOW;
    await render(where);
    click(half(who));
    await flush();
    const title = who === 'agent' ? BOOK_COPY.agentSheet.title : BOOK_COPY.archetypeSheet.title;
    expect(dialogNamed(title)).not.toBeNull();
    await refocus({ status: 200, body: { book: null } });
    expect(document.querySelector('[data-hub-layout]').getAttribute('data-hub-layout')).toBe('today');
    expect(dialogNamed(title)).toBeNull();
    expect(shell().hasAttribute('data-hub-modal-open')).toBe(false);
    await refocus({ status: 200, body: { book: viewOf('settledToday') } });
    expect(document.querySelector('[data-hub-layout]').getAttribute('data-hub-layout')).toBe('book');
    expect(dialogNamed(title)).toBeNull();
    expect(hostOf().hasAttribute('inert')).toBe(false);
  });

  it.each(['mobile', 'desktop'])('%s: the result sheet, open when a read takes the book away, is gone when the book comes back', async (where) => {
    clock = NOW;
    net.answer = { status: 200, body: { book: viewOf('history') } };
    await render(where);
    await openTab('Ideas');
    click(historyRows(ideas())[1]);
    await flush();
    expect(dialogNamed(BOOK_COPY.result.label)).not.toBeNull();
    await refocus({ status: 200, body: { book: null } });
    await refocus({ status: 200, body: { book: viewOf('history') } });
    expect(dialogNamed(BOOK_COPY.result.label)).toBeNull();
    expect(hostOf().hasAttribute('inert')).toBe(false);
  });

  // Review S4R-1: a shipped sheet opened over the Loadout sheet (PH-52) is today's key, but its entry names the Loadout to go back to;
  // when the book leaves, it closes, then the Loadout under it, and neither reopens when the book comes back.
  it.each(['mobile', 'desktop'])('%s: the agent record over the Loadout sheet, open when a read takes the book away: nothing reopens when the book comes back', async (where) => {
    clock = NOW;
    await render(where);
    click(loadoutOpener(where));
    await flush();
    const record = [...dialogNamed(BOOK_COPY.loadoutSheet).querySelectorAll('button')].find((b) => b.textContent === COPY.loadout.openRecord);
    click(record);
    await flush();
    expect(dialogs().length).toBeGreaterThan(1);
    await refocus({ status: 200, body: { book: null } });
    expect(document.querySelector('[data-hub-layout]').getAttribute('data-hub-layout')).toBe('today');
    expect(dialogNamed(BOOK_COPY.loadoutSheet)).toBeNull();
    await refocus({ status: 200, body: { book: viewOf('settledToday') } });
    expect(document.querySelector('[data-hub-layout]').getAttribute('data-hub-layout')).toBe('book');
    expect(dialogNamed(BOOK_COPY.loadoutSheet), 'the Loadout sheet reappeared without a tap').toBeNull();
    expect(shell().hasAttribute('data-hub-modal-open')).toBe(false);
  });

  // Review S4R-2: the armory over the Loadout sheet (the phone's book key; the desktop's today's ARCHETYPE key with the entry's `back`).
  it.each(['mobile', 'desktop'])('%s: the armory over the Loadout sheet, open when a read takes the book away: nothing reopens when the book comes back', async (where) => {
    clock = NOW;
    await render(where);
    click(loadoutOpener(where));
    await flush();
    click(byRole(dialogNamed(BOOK_COPY.loadoutSheet), 'button', LOADOUT_COPY.changeArmor(LOADOUT_COPY.games.baggerbomb))[0]);
    await flush();
    expect(dialogNamed(ARMORY_COPY.title)).not.toBeNull();
    await refocus({ status: 200, body: { book: null } });
    expect(shell().hasAttribute('data-hub-modal-open')).toBe(false);
    expect(hostOf().hasAttribute('inert')).toBe(false);
    await refocus({ status: 200, body: { book: viewOf('settledToday') } });
    expect(dialogNamed(ARMORY_COPY.title)).toBeNull();
    expect(dialogNamed(BOOK_COPY.loadoutSheet)).toBeNull();
  });

  // The shells close these sheets in their own render: React reports no cross-component update while they do.
  it('every lapse here is the shell\'s own state, set in its own render: no "Cannot update a component" warning', async () => {
    clock = NOW;
    await render('mobile');
    click(half('agent'));
    await flush();
    await refocus({ status: 200, body: { book: null } });
    await refocus({ status: 200, body: { book: viewOf('settledToday') } });
    click(loadoutOpener('mobile'));
    await flush();
    click(byRole(dialogNamed(BOOK_COPY.loadoutSheet), 'button', LOADOUT_COPY.changeArmor(LOADOUT_COPY.games.baggerbomb))[0]);
    await flush();
    await refocus({ status: 200, body: { book: null } });
    expect(errorSpy.mock.calls.map((c) => String(c[0])).filter((m) => /Cannot update a component|while rendering a different component/.test(m))).toEqual([]);
  });

  it.each(['mobile', 'desktop'])('%s: a result whose idea leaves the view closes, and does not reopen when the idea comes back', async (where) => {
    clock = NOW;
    net.answer = { status: 200, body: { book: viewOf('history') } };
    await render(where);
    await openTab('Ideas');
    click(historyRows(ideas())[1]);
    await flush();
    expect(dialogNamed(BOOK_COPY.result.label)).not.toBeNull();
    const fewer = viewOf('history');
    fewer.history.items.splice(1, 1);
    await refocus({ status: 200, body: { book: fewer } });
    expect(dialogNamed(BOOK_COPY.result.label)).toBeNull();
    expect(shell().hasAttribute('data-hub-modal-open')).toBe(false);
    await refocus({ status: 200, body: { book: viewOf('history') } });
    expect(dialogNamed(BOOK_COPY.result.label)).toBeNull();
    expect(hostOf().hasAttribute('inert')).toBe(false);
  });
});

describe('PH-30: the League door\'s loadout intent opens the Loadout sheet for a book owner, once, carried until the layout settles', () => {
  /** The book's first read, answered when the row says so: until then the read is loading and the hub is today's. */
  function lateRead(answer) {
    let settle;
    const pending = new Promise((resolve) => { settle = resolve; });
    net.answer = () => pending;
    return async () => { settle(answer); await flush(); await flush(); };
  }

  it.each(['mobile', 'desktop'])('%s: the intent is taken before the book arrives; when it arrives the Loadout sheet opens, with the hub\'s root as its opener, and only once', async (where) => {
    openCommandCenterOnLoadout(vi.fn());
    const arrive = lateRead({ status: 200, body: { book: viewOf('settledToday') } });
    await render(where);
    expect(document.querySelector('[data-hub-layout]').getAttribute('data-hub-layout')).toBe('today');
    if (where === 'mobile') expect(document.querySelector('[data-hub-phone-tabs] [aria-selected="true"]').textContent).toBe(COPY.phoneTabs.loadout);
    expect(dialogNamed(BOOK_COPY.loadoutSheet)).toBeNull();
    await arrive();
    expect(document.querySelector('[data-hub-layout]').getAttribute('data-hub-layout')).toBe('book');
    const sheet = dialogNamed(BOOK_COPY.loadoutSheet);
    expect(sheet).not.toBeNull();
    expect(selected()).toEqual(['overview']);
    press(sheet, 'Escape');
    await flush();
    expect(dialogNamed(BOOK_COPY.loadoutSheet)).toBeNull();
    expect(document.activeElement).toBe(shell());
    // Once: renders that follow open nothing.
    click(tabNamed('Ideas'));
    await flush();
    expect(dialogNamed(BOOK_COPY.loadoutSheet)).toBeNull();
  });

  // Review S4T-B (the battery's M26): the read's last good answer warm, so the first render is already the book's. The sheet waits for the
  // hub's root, its opener: its close then gives focus to the root, never to <body>.
  it('the book already read when the hub renders (the last good read): the sheet opens once the hub\'s root is in the page, which its close gives focus to', async () => {
    const warm = mount(<ClearLastGood />);
    await flush();
    warm.unmount();
    openCommandCenterOnLoadout(vi.fn());
    await render('mobile');
    expect(document.querySelector('[data-hub-layout]').getAttribute('data-hub-layout')).toBe('book');
    const sheet = dialogNamed(BOOK_COPY.loadoutSheet);
    expect(sheet).not.toBeNull();
    press(sheet, 'Escape');
    await flush();
    expect(document.activeElement).toBe(shell());
  });

  // Review S4T-A (M25): a sheet the player opened before the book arrived is theirs; the intent does not open the Loadout over it.
  it('desktop: a sheet open when the book arrives stays, and no Loadout sheet opens over it', async () => {
    openCommandCenterOnLoadout(vi.fn());
    const arrive = lateRead({ status: 200, body: { book: viewOf('settledToday') } });
    await render('desktop');
    expect(document.querySelector('[data-hub-layout]').getAttribute('data-hub-layout')).toBe('today');
    const record = [...document.querySelectorAll('button')].find((b) => b.textContent === COPY.loadout.openRecord);
    expect(record, 'today\'s record button').toBeTruthy();
    click(record);
    await flush();
    const before = dialogs().map((d) => d.getAttribute('aria-label'));
    expect(before.length).toBeGreaterThan(0);
    await arrive();
    expect(document.querySelector('[data-hub-layout]').getAttribute('data-hub-layout')).toBe('book');
    expect(dialogNamed(BOOK_COPY.loadoutSheet)).toBeNull();
    expect(dialogs().map((d) => d.getAttribute('aria-label'))).toEqual(before);
  });

  it.each(['mobile', 'desktop'])('%s: no intent, no sheet', async (where) => {
    await render(where);
    expect(dialogNamed(BOOK_COPY.loadoutSheet)).toBeNull();
  });

  it('a first read with no book settles the intent in today\'s layout (its Loadout tab); a later read that brings a book opens nothing', async () => {
    openCommandCenterOnLoadout(vi.fn());
    // An admitted player with no book yet (a 404 is not admitted, and is never read again: useIdeaBook.js).
    net.answer = { status: 200, body: { book: null } };
    await render('mobile');
    expect(document.querySelector('[data-hub-layout]').getAttribute('data-hub-layout')).toBe('today');
    expect(document.querySelector('[data-hub-phone-tabs] [aria-selected="true"]').textContent).toBe(COPY.phoneTabs.loadout);
    // The read comes back with a book on a window refocus after the quiet span.
    net.answer = { status: 200, body: { book: viewOf('settledToday') } };
    vi.setSystemTime(NOW + REFOCUS_QUIET_MS + 1000);
    await act(async () => { window.dispatchEvent(new Event('focus')); });
    await flush();
    await flush();
    expect(document.querySelector('[data-hub-layout]').getAttribute('data-hub-layout')).toBe('book');
    expect(dialogNamed(BOOK_COPY.loadoutSheet)).toBeNull();
  });
});

// ── 10. Where slices 4 and 5 meet ────────────────────────────────────────────────────────────────────────────────────────

// The merged code (Amendment E PH-63): slice 4's sheets, band and brief beside slice 5's Setups panel (sections/BookSetups.jsx) and
// header (PH-49). One row per meeting point the integration checked; each was shown failing against a planted defect.
describe('where slices 4 and 5 meet: the sheets, the band and the brief beside the Setups panel and the header (Amendment E PH-63)', () => {
  const COMPOSITIONS = ['mobile', 'mobile320', 'desktop', 'tablet', 'stacked'];
  const setups = () => panel().querySelector('[data-hub-book-setups]');
  const header = () => document.querySelector('[data-hub="shell"] header');
  const eyebrow = () => header().querySelector('h1').previousElementSibling;
  const layoutNow = () => document.querySelector('[data-hub-layout]').getAttribute('data-hub-layout');
  // The round before the flip (PH-61): the phone shell's book header (the one with the account circle) takes the short date.
  const bookEyebrow = () => COPY.header.eyebrow(header().querySelector('[data-hub-profile]') ? formatHubShortDate(new Date(Date.now())) : formatHubDate(new Date(Date.now())), BOOK_COPY.header.marketOpen);
  const todayEyebrow = () => COPY.header.eyebrow(formatHubDate(new Date(Date.now())), headerName(userState.user));
  /** Slice 5's panel is the one drawn: its heading for the archetype's desk, who runs the short-term slot, and the short-term slot's idea. */
  const expectSetupsPanel = () => {
    expect(panel().getAttribute('data-hub-book-panel')).toBe('setups');
    expect(textOf(setups().querySelector('[data-hub-setups="heading"]'))).toBe(BOOK_COPY.setups.heading('Trend Follower'));
    expect(textOf(setups().querySelector('[data-hub-setups="runs"]'))).toBe(`${BOOK_COPY.setups.runsLabel}${BOOK_COPY.setups.runsSep}Trend Follower`);
    expect(setups().querySelector('[data-hub-setups="idea"]')).not.toBeNull();
  };
  let clock = NOW;
  async function refocus(answer) {
    net.answer = answer;
    clock += REFOCUS_QUIET_MS + 1000;
    vi.setSystemTime(clock);
    await act(async () => { window.dispatchEvent(new Event('focus')); });
    await flush();
    await flush();
  }

  it.each(['mobile', 'desktop', 'tablet', 'stacked'])('%s: 1. the archetype\'s sheet\'s "Open Setups" closes the sheet, selects Setups and draws slice 5\'s panel; focus goes back to the band\'s half', async (where) => {
    net.answer = { status: 200, body: { book: viewOf('desksAdmit') } };
    await render(where);
    click(half('archetype'));
    await flush();
    click(byRole(dialogNamed(BOOK_COPY.archetypeSheet.title), 'button', BOOK_COPY.archetypeSheet.openSetups)[0]);
    await flush();
    expect(dialogNamed(BOOK_COPY.archetypeSheet.title)).toBeNull();
    expect(shell().hasAttribute('data-hub-modal-open')).toBe(false);
    expect(selected()).toEqual(['setups']);
    expectSetupsPanel();
    // The desk's note and drafts, through the Idea book's own Desks content inside the panel.
    expect(setups().querySelector('[data-hub-setups="desk"] [data-ib-desk="archetype"]')).not.toBeNull();
    expect(document.activeElement).toBe(half('archetype'));
  });

  it.each(['mobile', 'desktop', 'tablet', 'stacked'])('%s: 2. the Overview\'s archetype desk row lands on slice 5\'s panel, with focus on the Setups tab', async (where) => {
    net.answer = { status: 200, body: { book: viewOf('desksAdmit') } };
    await render(where);
    const row = [...panel().querySelectorAll('[data-ib="strip"] button')].find((b) => b.getAttribute('aria-label').endsWith(`. Open ${BOOK_COPY.tabs.setups}`));
    expect(row).toBeTruthy();
    act(() => { row.focus(); });
    click(row);
    await flush();
    expect(selected()).toEqual(['setups']);
    expectSetupsPanel();
    expect(document.activeElement).toBe(tabNamed('Setups'));
  });

  it.each(COMPOSITIONS.flatMap((w) => [[w, 'settledToday'], [w, 'desksAdmit']]))('%s, %s: 3. no "Shadow" in slice 5\'s Setups panel or the header, nor with the band\'s sheets open over it', async (where, scene) => {
    f.research = 'on';
    net.answer = { status: 200, body: { book: viewOf(scene) } };
    await render(where);
    await openTab('Setups');
    // What the scan covers is drawn: slice 5's panel, the header's market word, and the desk's note and drafts where it wrote them.
    expectSetupsPanel();
    expect(eyebrow().textContent).toBe(bookEyebrow());
    if (scene === 'desksAdmit') {
      const desk = setups().querySelector('[data-ib-desk="archetype"]');
      expect(desk).not.toBeNull();
      expect(desk.querySelectorAll('[data-ib-draft]').length).toBeGreaterThan(0);
    }
    const seen = shadowHits(document.body).map((s) => `Setups: ${s}`);
    for (const who of ['archetype', 'agent']) {
      click(half(who));
      await flush();
      expect(dialogs()).toHaveLength(1);
      seen.push(...shadowHits(document.body).map((s) => `the ${who}'s sheet over Setups: ${s}`));
      press(dialogs()[0], 'Escape');
      await flush();
    }
    expect(seen).toEqual([]);
  });

  it.each(['mobile', 'desktop'])('%s: 4. the parts\' options stay where they are set: Setups alone turns the Desks content\'s head and calls off; the Ideas tab\'s considered drafts and the Idea book\'s own screen keep theirs; the Overview keeps its Cash row off', async (where) => {
    const view = viewOf('desksAdmit');
    net.answer = { status: 200, body: { book: view } };
    await render(where);
    // The Overview: the table without its Cash row (slice 3's option).
    expect(panel().querySelector('[data-ib="positions"]')).not.toBeNull();
    expect(panel().querySelector('[data-ib="cash"]')).toBeNull();
    const d = view.desks.find((x) => x.desk === 'archetype');
    /** The elements whose whole text is the desk's name: the Desks content's head draws one. */
    const named = (root) => [...root.querySelectorAll('*')].filter((el) => el.children.length === 0 && textOf(el) === d.deskName).length;
    // The Idea book's own screen draws the Desks content with no host and no option: its head and its calls are there.
    const screen = mount(<DesksTab view={view} focus="archetype" />);
    const built = screen.host.querySelector('[data-ib-desk="archetype"]');
    expect(named(built)).toBe(1);
    expect(built.textContent.includes(IDEA_BOOK_COPY.itsCalls)).toBe(true);
    // Setups: the same content without its head and its calls; the note and the drafts as the screen draws them.
    await openTab('Setups');
    const ours = setups().querySelector('[data-ib-desk="archetype"]');
    expect(named(ours)).toBe(0);
    expect(ours.textContent.includes(IDEA_BOOK_COPY.itsCalls)).toBe(false);
    expect(textOf(ours.lastElementChild)).toBe(textOf(built.lastElementChild));
    // Ideas: "What each desk considered" draws the desk's name over its drafts, as slice 4 draws it, and no calls.
    await openTab('Ideas');
    click(ideas().querySelector('[data-hub-book-considered-toggle]'));
    await flush();
    const considered = ideas().querySelector('[data-hub-book-considered="archetype"]');
    expect(named(considered)).toBe(1);
    expect(considered.textContent.includes(IDEA_BOOK_COPY.itsCalls)).toBe(false);
    expect(textOf(considered.querySelector('[data-hub-book-passed="archetype"]'))).toBe(textOf(built.lastElementChild));
    screen.unmount();
  });

  it.each(COMPOSITIONS)('%s: 5. the header shows the date and the market word, the band\'s halves are buttons, and the keyboard runs header, band, tabs', async (where) => {
    await render(where, { hub: hubOf({ setSidebarOpen: vi.fn() }) });
    expect(eyebrow().textContent).toBe(bookEyebrow());
    expect([...document.querySelectorAll('[data-hub-stage] button')].map((b) => b.getAttribute('data-hub-band-open'))).toEqual(['agent', 'archetype']);
    const root = shell();
    expect([...root.querySelectorAll('[tabindex]')].filter((el) => Number(el.getAttribute('tabindex')) > 0)).toEqual([]);
    const order = [...root.querySelectorAll('*')].filter((el) => el.tabIndex >= 0 && !el.disabled && !el.closest('[inert]'));
    const inHeader = order.filter((el) => header().contains(el)).map((el) => order.indexOf(el));
    const band = ['agent', 'archetype'].map((who) => order.indexOf(half(who)));
    const tab = order.indexOf(tabs().find((t) => t.tabIndex === 0));
    expect(inHeader.length).toBeGreaterThan(0);
    expect([...band, tab].every((i) => i >= 0)).toBe(true);
    expect(Math.max(...inHeader)).toBeLessThan(band[0]);
    expect(band[0]).toBeLessThan(band[1]);
    expect(band[1]).toBeLessThan(tab);
  });

  it.each(['mobile', 'desktop', 'tablet', 'stacked'])('%s: 6. the brief is the agent\'s sheet\'s alone: on no tab and not in the header, with the header\'s market word drawn', async (where) => {
    await render(where);
    const briefs = () => [...document.querySelectorAll('[data-hub-section="brief"]')];
    expect(eyebrow().textContent).toBe(bookEyebrow());
    expect(briefs()).toEqual([]);
    for (const label of ['Ideas', 'Setups', 'Partnership', 'Overview']) {
      await openTab(label);
      expect(briefs(), label).toEqual([]);
    }
    click(half('agent'));
    await flush();
    expect(briefs()).toHaveLength(1);
    expect(dialogNamed(BOOK_COPY.agentSheet.title).contains(briefs()[0])).toBe(true);
  });

  it.each([['mobile', 'archetype'], ['desktop', 'archetype'], ['mobile', 'agent'], ['desktop', 'agent']])('%s: 7. with the %s\'s sheet open over Setups, the book leaves and returns: nothing reopens without a tap; the header turns to today\'s and back, the same element', async (where, who) => {
    clock = NOW;
    await render(where);
    await openTab('Setups');
    click(half(who));
    await flush();
    const title = who === 'agent' ? BOOK_COPY.agentSheet.title : BOOK_COPY.archetypeSheet.title;
    expect(dialogNamed(title)).not.toBeNull();
    const head = header();
    expect(eyebrow().textContent).toBe(bookEyebrow());
    await refocus({ status: 200, body: { book: null } });
    expect(layoutNow()).toBe('today');
    expect(dialogNamed(title)).toBeNull();
    expect(eyebrow().textContent).toBe(todayEyebrow());
    expect(header()).toBe(head);
    await refocus({ status: 200, body: { book: viewOf('settledToday') } });
    expect(layoutNow()).toBe('book');
    expect(dialogNamed(title), 'the sheet reopened without a tap').toBeNull();
    expect(shell().hasAttribute('data-hub-modal-open')).toBe(false);
    expect(hostOf().hasAttribute('inert')).toBe(false);
    expect(eyebrow().textContent).toBe(bookEyebrow());
    expect(header()).toBe(head);
  });
});
