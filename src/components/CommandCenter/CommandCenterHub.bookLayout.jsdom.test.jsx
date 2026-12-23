// @vitest-environment jsdom
//
// src/components/CommandCenter/CommandCenterHub.bookLayout.jsdom.test.jsx
//
// The portfolio hub's slice 3 — THE FOUR TABS AND THE OVERVIEW (spec docs/specs/20261126_COMMAND_CENTER_PORTFOLIO_HUB_BUILD_SPEC_V1.md
// §2, §4 slice 3, PH-10, PH-12, PH-17, PH-19; Amendment A PH-25 to PH-28), in the connected hub at both sites, switch on, for a book
// owner (the decision 'book'). The fall-through cases of §3 are CommandCenterHub.portfolioSwitch.jsdom.test.jsx's parity rows.
//   1. the tab row: order, labels, one tab stop, the arrow keys, on the phone and on the three wide compositions;
//   2. the Overview's order: book line · Needs you · desk rows · table · marks stamp · today's list under the table;
//   3. the table: no Cash row in the hub, the same table as the Idea book's own screen otherwise, in every state it draws;
//      a row or a slot header opens its detail in place, at every width (PH-27);
//   5. the entry card and its full-window screen are not drawn;
//   6. the loadout: reachable from the game strip (phone) and the Deploy card (wide), in a sheet on the overlay stack that gives
//      focus back; the phone armory's sheet, the same;
//   7. no "Shadow" anywhere in what the book layout draws, with every desk row and an open slot filled;
// and the layout arriving after today's hub (PH-9). The views are the server's own (buildBookView over the B5 scenes, whose agent is
// "Atlas"), never hand-written JSON.

import React, { act } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const f = vi.hoisted(() => ({ portfolio: true, screen: true }));
vi.mock('../../config/commandCenterPortfolioFlags', () => ({ get COMMAND_CENTER_PORTFOLIO_HUB_ENABLED() { return f.portfolio; } }));
vi.mock('../../config/practiceFieldScreenFlags', () => ({ get PRACTICE_FIELD_SCREEN_ENABLED() { return f.screen; } }));
vi.mock('../../config/sharedResearchFlags', () => ({ SHARED_RESEARCH_MODE: 'off', SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']), SHARED_RESEARCH_FORM_MODE: 'off' }));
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
vi.mock('../../hooks/useDailyRegimeBrief', () => ({ default: function useDailyRegimeBrief() { return { dailyBrief: null, keyEvents: [], themes: [], forDate: null, generatedAt: null, isStale: false, loading: true, error: null, refetch: () => {} }; } }));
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
import { LOADOUT_COPY } from '../../constants/loadoutCopy';
import useIdeaBook, { REFOCUS_QUIET_MS } from '../PracticeField/useIdeaBook';
import IdeaBookScreen from '../PracticeField/IdeaBookScreen';
import { formatHubDay } from './hub/hubDate';
import { C } from './hub/hubStyle';
import { NEEDS_YOU_ROW_BELOW, NeedsYouStrip, needsYouRowBelow } from './sections/BookOverview';
import { BookPhoneBody, BookWidePanel } from './BookLayout';
import { HubBookReadContext } from './hub/hubBookRead';
import { DESKTOP_ACTIVITY_LIMIT, PHONE_ACTIVITY_LIMIT } from './hub/hubModel';
import { deriveNextAction } from './hub/nextAction';
import { huddleCandidateOf } from './hub/huddleView';
import { liveGameRows } from './hub/gamesDisplay';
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
const READY = Object.freeze({ ready: true, target: 'filmRoom', availability: 'ready' });
const done = (n) => {
  const completed = Date.UTC(2026, 10, 26 - n, 20, 5);
  return {
    id: `done_${String(n).padStart(2, '0')}`, ownerId: UID, agentId: `casual-agent-${UID}`, status: 'completed',
    activatedAt: iso(completed - 6 * HOUR), completedAt: iso(completed),
    scoreState: { currentScore: 10 + n, opponentScore: 5, lastScoredAt: iso(completed - 120000) }, statusFeed: [{ action: 'battle_complete' }],
  };
};
const THREE = [done(1), done(2), done(3)];
const agentReady = (stats = { gamesPlayed: 3 }) => ({ status: 'ready', agent: { id: 'agent-a', ownerId: UID, name: 'Atlas', archetype: 'degen', stats }, ownerUid: UID, ownerEpoch: 2, readError: null, retry: vi.fn() });
const windowOf = (battles = [], over = {}) => ({
  battles, status: 'ready', error: null, ownerUid: UID, ownerEpoch: 2, lastSuccessfulAt: NOW - 60000, generation: 1,
  reviews: Object.fromEntries(battles.map((b) => [b.id, { state: 'ready', result: READY, nextAt: null }])), checking: false, refreshing: false,
  nextAttemptAt: null, carried: false, refresh: vi.fn(), ...over,
});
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
  f.portfolio = true;
  f.screen = true;
  r.identity = { resolved: true, uid: UID, authEpoch: 2 };
  r.agent = agentReady();
  r.window = windowOf();
  r.market = { state: 'OPEN', isOpen: true };
  await clearLastGood();
  net.calls = [];
  net.answer = { status: 200, body: { book: viewOf('sample') } };
  fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => ({ ok: false, status: 404, json: async () => ({}) }));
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
  fetchSpy.mockRestore();
  errorSpy.mockRestore();
  vi.useRealTimers();
});

const flush = () => act(async () => { for (let i = 0; i < 8; i += 1) await Promise.resolve(); });
/** The hub's own widths: the phone at 390 (or `width`); the desktop site's three compositions at 1216, 900 and 600. */
const SITE_WIDTH = Object.freeze({ mobile: 390, desktop: 1216, tablet: 900, stacked: 600 });
async function render(where, { hub = hubOf(), width } = {}) {
  layout.state.hubWidth = width ?? SITE_WIDTH[where];
  const site = where === 'mobile' ? 'mobile' : 'desktop';
  const x = mount(<CommandCenterHub site={site} hub={hub} />);
  mounted.push(x);
  await flush();
  return x;
}
const shell = () => document.querySelector('[data-hub="shell"]');
const tabRow = () => document.querySelector('[data-hub-book-tabs]');
const tabs = () => [...tabRow().querySelectorAll('[role="tab"]')];
const tabNamed = (label) => tabs().find((t) => t.textContent === label);
const selected = () => tabs().filter((t) => t.getAttribute('aria-selected') === 'true').map((t) => t.getAttribute('data-hub-book-tab'));
const panel = () => document.querySelector('[data-hub-book-panel]');
const part = (sel) => panel().querySelector(sel);
const precedes = (a, b) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
/** The text node inside `root` whose text is `text`. */
const textNodeOf = (root, text) => {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) if (n.textContent === text) return n;
  return null;
};
const dialogs = () => [...document.querySelectorAll('[role="dialog"]')];
const dialogNamed = (name) => dialogs().find((d) => d.getAttribute('aria-label') === name) ?? null;
/** React's useId tokens renumbered by first appearance (the counter is global across roots). */
function normalized(html) {
  const ids = new Map();
  return html.replace(/_r_[0-9a-z]+_/g, (id) => {
    if (!ids.has(id)) ids.set(id, `_id${ids.size}_`);
    return ids.get(id);
  });
}

// ── 1. The tab row ───────────────────────────────────────────────────────────────────────────────────────────────────────

describe('the tab row: Overview · Ideas · Setups · Partnership, on the phone and the three wide compositions', () => {
  it.each(['mobile', 'desktop', 'tablet', 'stacked'])('%s: the four tabs in order and words, one tab stop, the Overview first; today\'s tab row and area list are gone', async (where) => {
    await render(where);
    expect(document.querySelector('[data-hub-layout]').getAttribute('data-hub-layout')).toBe('book');
    expect(tabRow().getAttribute('role')).toBe('tablist');
    expect(tabRow().getAttribute('aria-label')).toBe('Command Center sections');
    expect(tabs().map((t) => t.textContent)).toEqual(['Overview', 'Ideas', 'Setups', 'Partnership']);
    expect(byRole(document, 'tab', 'Loadout')).toEqual([]);
    expect(selected()).toEqual(['overview']);
    expect(tabs().map((t) => t.tabIndex)).toEqual([0, -1, -1, -1]);
    // Today's phone tab row and the wide three-area list (with its connector) are not drawn.
    expect(document.querySelector('[data-hub-phone-tabs]')).toBeNull();
    expect(document.querySelectorAll('[data-hub-area]')).toHaveLength(0);
    expect(document.querySelector('[aria-label="Relationship areas"]')).toBeNull();
    expect(document.querySelector('[data-hub-connector]')).toBeNull();
    // The panel is the selected tab's, and every tab controls it.
    expect(panel().getAttribute('role')).toBe('tabpanel');
    expect(panel().getAttribute('aria-labelledby')).toBe(tabNamed('Overview').id);
    for (const t of tabs()) expect(t.getAttribute('aria-controls')).toBe(panel().id);
    expect(tabRow().getAttribute('data-hub-book-tabs')).toBe(where === 'mobile' ? 'phone' : 'wide');
    // Review S3W-5: off the desktop the wide tabs take 12 px a side, so the four fit the tablet's narrowest column (332 px).
    expect(tabNamed('Overview').style.padding).toBe({ mobile: '0px', desktop: '0px 16px', tablet: '0px 12px', stacked: '0px 12px' }[where]);
  });

  it.each(['mobile', 'desktop', 'stacked'])('%s: the arrow keys, Home and End move the selection and the focus together, wrapping; a modified arrow and Up/Down do nothing', async (where) => {
    await render(where);
    act(() => { tabNamed('Overview').focus(); });
    const step = (key, init) => { press(document.activeElement, key, init); return [selected()[0], document.activeElement.getAttribute('data-hub-book-tab')]; };
    expect(step('ArrowRight')).toEqual(['ideas', 'ideas']);
    expect(step('ArrowRight')).toEqual(['setups', 'setups']);
    expect(step('ArrowRight')).toEqual(['partnership', 'partnership']);
    expect(step('ArrowRight')).toEqual(['overview', 'overview']);
    expect(step('ArrowLeft')).toEqual(['partnership', 'partnership']);
    expect(step('Home')).toEqual(['overview', 'overview']);
    expect(step('End')).toEqual(['partnership', 'partnership']);
    expect(step('ArrowLeft', { altKey: true })).toEqual(['partnership', 'partnership']);
    expect(step('ArrowLeft', { metaKey: true })).toEqual(['partnership', 'partnership']);
    expect(step('ArrowLeft', { ctrlKey: true })).toEqual(['partnership', 'partnership']);
    expect(step('ArrowDown')).toEqual(['partnership', 'partnership']);
    expect(tabs().filter((t) => t.tabIndex === 0).map((t) => t.getAttribute('data-hub-book-tab'))).toEqual(['partnership']);
    expect(panel().getAttribute('aria-labelledby')).toBe(tabNamed('Partnership').id);
  });

  // Slice 4 replaced PH-25's stand-ins for Ideas and Partnership (CommandCenterHub.bookSheets.jsdom.test.jsx pins them); slice 5 the
  // Setups tab's, with the archetype desk's own panel (CommandCenterHub.bookSetups.jsdom.test.jsx pins it).
  it.each(['mobile', 'desktop'])('%s: each tab draws its panel — the Overview, slice 4\'s Ideas, the archetype desk\'s Setups panel (slice 5), slice 4\'s Partnership', async (where) => {
    await render(where);
    expect(part('[data-hub-book-overview]')).not.toBeNull();
    click(tabNamed('Ideas'));
    await flush();
    expect(panel().getAttribute('data-hub-book-panel')).toBe('ideas');
    expect(part('[data-hub-book-ideas]')).not.toBeNull();
    expect(part('[data-hub-panel="research"]')).toBeNull();
    expect(part('[data-ib="positions"]')).toBeNull();
    click(tabNamed('Setups'));
    await flush();
    // Slice 5: the Setups tab is the archetype desk's own panel (CommandCenterHub.bookSetups.jsdom.test.jsx pins it whole).
    expect(part('[data-hub-book-setups] [data-hub-setups="idea"]')).not.toBeNull();
    expect(part('[data-ib-desk="shadow"]')).toBeNull();
    expect(panel().textContent).toContain('Trend Follower’s desk');
    click(tabNamed('Partnership'));
    await flush();
    expect(part('[data-hub-book-partnership]')).not.toBeNull();
    // The round before the flip (Amendment F PH-64): the book owner's Partnership tab draws no reserved line.
    expect(panel().textContent).not.toContain(COPY.partnership.reserved);
  });
});

// ── 2. The Overview, top to bottom ───────────────────────────────────────────────────────────────────────────────────────

describe('the Overview, top to bottom, for a book owner', () => {
  // Slice 4 (spec §4 slice 4): the daily brief left this list for the agent's sheet (CommandCenterHub.bookSheets.jsdom.test.jsx).
  it.each(['mobile', 'desktop'])('%s: book line · Needs you · desk rows · table · marks stamp · reviews · Game history · Recent activity (the brief is the agent\'s sheet\'s)', async (where) => {
    r.window = windowOf(THREE);
    await render(where);
    const order = [
      part('[data-ib="book-line"]'),
      part('[data-hub-needs-you]'),
      part('[data-ib="strip"]'),
      part('[data-ib="positions"]'),
      part('[data-ib="stamp"]'),
      part(`[aria-label="${COPY.games.reviewsAvailable}"]`),
      byRole(panel(), 'button', COPY.history.rowLabel(3))[0],
      part('[data-hub-section="activity"]'),
    ];
    expect(part('[data-hub-section="brief"]')).toBeNull();
    order.forEach((el, i) => expect(el, `part ${i}`).toBeTruthy());
    for (let i = 1; i < order.length; i += 1) expect(precedes(order[i - 1], order[i]), `part ${i - 1} before part ${i}`).toBe(true);
    // The stamp is the table's own last line.
    expect(part('[data-ib="positions"]').lastElementChild).toBe(part('[data-ib="stamp"]'));
    // Needs you is today's next action: the newest ready review, its own title, its action and Later. No card anywhere.
    const strip = part('[data-hub-needs-you]');
    expect(strip.getAttribute('data-hub-needs-you')).toBe('review');
    expect(strip.getAttribute('aria-label')).toBe(BOOK_COPY.needsYou);
    expect(strip.textContent).toContain(COPY.nextAction.reviewTitle(formatHubDay(Date.parse(THREE[0].completedAt))));
    expect(byRole(strip, 'button', COPY.nextAction.openReview)).toHaveLength(1);
    expect(byRole(strip, 'button', COPY.nextAction.later)).toHaveLength(1);
    expect(document.querySelector('[data-hub-next-action]')).toBeNull();
    // The next action's own game is not listed again under the table (today's rule).
    const listed = [...panel().querySelectorAll('[data-hub-game]')].map((el) => el.getAttribute('data-hub-game'));
    expect(listed).not.toContain('done_01');
    expect(listed).toEqual(expect.arrayContaining(['done_02', 'done_03']));
  });

  it('desktop: the side column holds Deploy alone, and the next-action slot is hidden and empty; the band, then the tabs and the panel (slice 2: the band across, PH-35)', async () => {
    r.window = windowOf(THREE);
    await render('desktop');
    const side = document.querySelector('[data-hub-slot="side"]');
    expect(side.querySelector('[data-hub-section="deploy"]')).not.toBeNull();
    expect(side.querySelector('[data-hub-section="activity"]')).toBeNull();
    expect(side.querySelectorAll('section[aria-label]').length).toBe(1);
    // Today's next-action slot stays in the tree (so nothing around it remounts), hidden and empty: Needs you has the next action.
    const next = document.querySelector('[data-hub-slot="next"]');
    expect(next.style.display).toBe('none');
    expect(next.children).toHaveLength(0);
    const main = document.querySelector('[data-hub-slot="main"]');
    expect(main.contains(tabRow())).toBe(true);
    expect(main.contains(panel())).toBe(true);
    expect(precedes(document.querySelector('[data-hub-stage]'), tabRow())).toBe(true);
    // Slice 2 (Amendment C PH-35): the main column's wrapper gives way, so the band (the stage slot) runs across both columns.
    expect(main.style.display).toBe('contents');
    expect(document.querySelector('[data-hub-slot="stage"]').style.gridArea).toBe('stage');
  });

  it('mobile: the band takes the hero\'s place above the tabs — its two names and split bar, none of the hero\'s summary lines; the strip is the game strip, outside the panel', async () => {
    await render('mobile');
    expect(precedes(document.querySelector('[data-hub-stage]'), tabRow())).toBe(true);
    expect(document.querySelectorAll('[data-hub-summary]')).toHaveLength(0);
    expect(document.querySelectorAll('[data-hub-stage] [data-hub-band-name]')).toHaveLength(2);
    expect(document.querySelector('[data-hub-stage] [data-hub-band-bar]')).not.toBeNull();
    expect(document.querySelector('[data-hub-strip]')).not.toBeNull();
    expect(panel().contains(document.querySelector('[data-hub-strip]'))).toBe(false);
  });

  it.each(['mobile', 'desktop'])('%s: Needs you is absent when the selector returns nothing', async (where) => {
    await render(where);
    expect(part('[data-hub-needs-you]')).toBeNull();
    expect(part('[data-ib="book-line"]')).not.toBeNull();
  });

  it('Needs you\'s action and Later are today\'s: the review opens the Film Room; Later sets it aside for the next', async () => {
    r.window = windowOf(THREE);
    const hub = hubOf();
    await render('mobile', { hub });
    click(byRole(part('[data-hub-needs-you]'), 'button', COPY.nextAction.openReview)[0]);
    expect(hub.openFilmRoom).toHaveBeenCalledTimes(1);
    expect(hub.openFilmRoom.mock.calls[0][0]).toBe(THREE[0]);
    click(byRole(part('[data-hub-needs-you]'), 'button', COPY.nextAction.later)[0]);
    await flush();
    expect(part('[data-hub-needs-you]').textContent).toContain(COPY.nextAction.reviewTitle(formatHubDay(Date.parse(THREE[1].completedAt))));
  });

  it('a live game is the next action: Needs you opens it, and its row is not listed again under the table', async () => {
    const live = { id: 'bb_live', ownerId: UID, agentId: `casual-agent-${UID}`, status: 'active', activatedAt: iso(NOW - 2 * HOUR), expiresAt: iso(NOW + 3 * HOUR), scoreState: { currentScore: 3.1, tradeCount: 1, evaluationCount: 4 } };
    const hub = hubOf({ activeBattles: [live] });
    await render('mobile', { hub });
    const strip = part('[data-hub-needs-you]');
    expect(strip.getAttribute('data-hub-needs-you')).toBe('openGame');
    click(byRole(strip, 'button', COPY.nextAction.openGame)[0]);
    expect(hub.openGame).toHaveBeenCalledTimes(1);
    expect(panel().querySelector('[data-hub-game="bb_live"]')).toBeNull();
    expect(document.querySelector('[data-hub-next-action]')).toBeNull();
  });

  it('the first deployment is the next action: its action is the deploy hold, inert without the deploy provider, as on the card', async () => {
    r.agent = agentReady({ gamesPlayed: 0 });
    await render('mobile');
    const strip = part('[data-hub-needs-you]');
    expect(strip.getAttribute('data-hub-needs-you')).toBe('deploy');
    expect(strip.textContent).toContain(COPY.nextAction.firstTitle);
    const [hold] = byRole(strip, 'button', COPY.deploy.holdLabel);
    expect(hold.disabled).toBe(true);
    expect(byRole(strip, 'button', COPY.nextAction.later)).toHaveLength(1);
  });
});

describe('Needs you draws every kind the selector returns, with its action and Later (PH-26)', () => {
  const deploy = { displayState: 'ready', canStart: true, gateBlocked: false, freshness: { asOf: NOW, stale: false, refreshing: false }, retryAction: null, reason: null, action: null, recovered: false, battleId: null, cooldownUntil: null, holdControlId: null, retryBlock: null };
  it.each([
    ['openGame', 'Open your live game', 'Open game'],
    ['review', 'Review your Nov 26 game in the Film Room', 'Open Film Room'],
    ['huddle', 'Huddle ready', 'Open huddle'],
  ])('%s: the title, its own action and Later, each wired', (key, title, cta) => {
    const onAct = vi.fn();
    const onLater = vi.fn();
    const m = mount(<NeedsYouStrip nextAction={{ status: 'ready', candidate: { key, title, why: 'W', cta } }} deploy={deploy} onAct={onAct} onLater={onLater} />);
    mounted.push(m);
    const strip = m.host.querySelector('[data-hub-needs-you]');
    expect(strip.getAttribute('data-hub-needs-you')).toBe(key);
    expect(strip.querySelector('[data-hub-needs-you-title]').textContent).toBe(title);
    expect(strip.textContent).not.toContain('W');
    click(byRole(strip, 'button', cta)[0]);
    click(byRole(strip, 'button', COPY.nextAction.later)[0]);
    expect(onAct).toHaveBeenCalledTimes(1);
    expect(onLater).toHaveBeenCalledTimes(1);
  });

  // Amendment G PH-76 (the founder's live check; review S3F-8; replaces PH-71): the design's slim strip (ccp4-table.jsx NeedStrip4). For
  // the open-game, review and Huddle kinds the action is a text action in the design's teal with a chevron after its words, beside
  // "Later": no fill, no border of its own, no glow, no leading icon. The first deployment keeps its hold button. The action's spoken
  // name, its handler and "Later" are today's (the every-kind row below pins the names word for word).
  it.each([
    ['openGame', 'Open your live game', 'Open game'],
    ['review', 'Review your Nov 26 game in the Film Room', 'Open Film Room'],
    ['huddle', 'Huddle ready', 'Open huddle'],
  ])('%s: a text action with a chevron in the design\'s teal, beside Later; no filled button, no glow (PH-76)', (key, title, cta) => {
    const onAct = vi.fn();
    const m = mount(<NeedsYouStrip nextAction={{ status: 'ready', candidate: { key, title, why: 'W', cta } }} deploy={deploy} onAct={onAct} onLater={() => {}} />);
    mounted.push(m);
    const strip = m.host.querySelector('[data-hub-needs-you]');
    const [action, later] = strip.querySelectorAll('button');
    expect(action.hasAttribute('data-hub-needs-you-action')).toBe(true);
    expect(later.textContent).toBe(COPY.nextAction.later);
    // Beside Later: the two share one row of the strip, the action first.
    expect(action.parentElement).toBe(later.parentElement);
    // The design's teal, set as the hub's token; no fill, no border colour, no glow.
    const teal = document.createElement('span');
    teal.style.color = C.teal;
    expect(action.style.color).toBe(teal.style.color);
    expect(action.style.background).toBe('transparent');
    expect(action.style.boxShadow).toBe('');
    expect(action.style.border).toBe('1px solid transparent');
    // Its words, then the chevron (drawn, never read), and no icon before the words.
    const chevron = action.querySelector('[data-hub-needs-you-chevron]');
    expect(chevron).not.toBeNull();
    expect(chevron.getAttribute('aria-hidden')).toBe('true');
    expect(action.querySelectorAll('svg')).toHaveLength(1);
    expect(chevron.contains(action.querySelector('svg'))).toBe(true);
    expect(action.textContent).toBe(cta);
    expect(precedes(textNodeOf(action, cta), chevron)).toBe(true);
    // The design's words: 12.5 px, bold, in the button's own teal (the review's C7: no colour of their own).
    const words = textNodeOf(action, cta).parentElement;
    expect([words.style.fontSize, words.style.fontWeight, words.style.color]).toEqual(['12.5px', '700', '']);
    // The title gives way to the slim action (one row at 390, measured in Edge: the build report).
    expect(strip.querySelector('[data-hub-needs-you-title]').style.flex).toBe('1 1 120px');
    click(action);
    expect(onAct).toHaveBeenCalledTimes(1);
  });

  it('a text action with no handler is today\'s disabled button: not teal, not pressable (PH-76; the review\'s C7)', () => {
    const m = mount(<NeedsYouStrip nextAction={{ status: 'ready', candidate: { key: 'review', title: 'T', why: 'W', cta: 'Open Film Room' } }} deploy={deploy} onLater={() => {}} />);
    mounted.push(m);
    const action = m.host.querySelector('[data-hub-needs-you-action]');
    expect(action.disabled).toBe(true);
    const teal = document.createElement('span');
    teal.style.color = C.teal;
    expect(action.style.color).not.toBe(teal.style.color);
    expect(action.style.color).not.toBe('');
  });

  it('the first deployment keeps its hold button: no text action (PH-76)', () => {
    const candidate = { status: 'ready', candidate: { key: 'deploy', title: COPY.nextAction.firstTitle, why: 'W', cta: COPY.deploy.holdShort } };
    const m = mount(<NeedsYouStrip nextAction={candidate} deploy={deploy} onAct={() => {}} onLater={() => {}} holdWiring={{ controlId: 'hub-next-action', onComplete: vi.fn() }} />);
    mounted.push(m);
    expect(m.host.querySelector('[data-hub-needs-you-action]')).toBeNull();
    expect(m.host.querySelector('[data-hub-needs-you-chevron]')).toBeNull();
    // Its title keeps today's basis (the review's B3): beside the wider hold, a 120 px title would be squeezed to three lines at 390.
    expect(m.host.querySelector('[data-hub-needs-you-title]').style.flex).toBe('1 1 150px');
    const [hold, later] = m.host.querySelectorAll('[data-hub-needs-you] button');
    expect(hold.getAttribute('aria-label')).toBe(COPY.deploy.holdLabel);
    expect(later.textContent).toBe(COPY.nextAction.later);
  });

  // Amendment H PH-92 (the cleanup's Q-4): below 390 the strip's action and "Later" take their own row under the title, at every kind —
  // the title takes the strip's whole first row (a basis of 100 % in a wrapping row), and the actions' group wraps under it, at its end.
  it.each([
    ['review', { key: 'review', title: 'Review the game of 25 Nov', why: 'W', cta: 'Open Film Room' }],
    ['deploy', { key: 'deploy', title: COPY.nextAction.firstTitle, why: 'W', cta: COPY.deploy.holdShort }],
  ])('%s: below 390 the title takes the first row; the action and Later their own row under it (PH-92)', (_, candidate) => {
    const m = mount(<NeedsYouStrip nextAction={{ status: 'ready', candidate }} deploy={deploy} onAct={() => {}} onLater={() => {}} rowBelow />);
    mounted.push(m);
    const strip = m.host.querySelector('[data-hub-needs-you]');
    const title = strip.querySelector('[data-hub-needs-you-title]');
    expect(title.style.flex).toBe('1 1 100%');
    expect(strip.style.flexWrap).toBe('wrap');
    // The action and Later stay together in one group after the title, at the row's end.
    const group = title.nextElementSibling;
    expect(group.querySelectorAll('button')).toHaveLength(2);
    expect([group.style.flexShrink, group.style.marginLeft]).toEqual(['0', 'auto']);
    expect(group.lastElementChild.textContent).toBe(COPY.nextAction.later);
  });

  it('the strip\'s row rule reads the hub\'s width: below 390 only, a width not known yet reading as not (PH-92)', () => {
    expect(NEEDS_YOU_ROW_BELOW).toBe(390);
    expect([320, 359, 375, 389].map(needsYouRowBelow)).toEqual([true, true, true, true]);
    expect([390, 393, 430, 1216, null, undefined, 0, NaN].map(needsYouRowBelow)).toEqual([false, false, false, false, false, false, false, false]);
  });

  it.each([[320, '1 1 100%'], [375, '1 1 100%'], [389, '1 1 100%'], [390, '1 1 120px'], [430, '1 1 120px']])('mobile at %i: the review strip\'s title basis is %s (PH-92)', async (width, flex) => {
    r.window = windowOf(THREE);
    await render('mobile', { width });
    const strip = document.querySelector('[data-hub-needs-you]');
    expect(strip.getAttribute('data-hub-needs-you')).toBe('review');
    expect(strip.querySelector('[data-hub-needs-you-title]').style.flex).toBe(flex);
  });

  it('deploy: the provider\'s hold is its action — disabled with no wiring, armed by it; never the act handler', () => {
    const candidate = { status: 'ready', candidate: { key: 'deploy', title: COPY.nextAction.firstTitle, why: 'W', cta: COPY.deploy.holdShort } };
    const onAct = vi.fn();
    const m = mount(<NeedsYouStrip nextAction={candidate} deploy={deploy} onAct={onAct} onLater={() => {}} />);
    mounted.push(m);
    expect(byRole(m.host, 'button', COPY.deploy.holdLabel)[0].disabled).toBe(true);
    m.rerender(<NeedsYouStrip nextAction={candidate} deploy={deploy} onAct={onAct} onLater={() => {}} holdWiring={{ controlId: 'hub-next-action', onComplete: vi.fn() }} />);
    expect(byRole(m.host, 'button', COPY.deploy.holdLabel)[0].disabled).toBe(false);
  });

  it.each([null, { status: 'loading' }, { status: 'ready', candidate: null }])('nothing to say (%j): nothing drawn', (nextAction) => {
    const m = mount(<NeedsYouStrip nextAction={nextAction} deploy={deploy} />);
    mounted.push(m);
    expect(m.host.innerHTML).toBe('');
  });

  // Review S3F-5 (and S3F-3's label): the rows above hand the strip stand-in titles. This one takes every kind from the hub's own
  // selector (hub/nextAction.js deriveNextAction; the Huddle's candidate from hub/huddleView.js huddleCandidateOf; the live rows
  // from hub/gamesDisplay.js liveGameRows) and the real copy, and pins what a player sees and hears, word for word, as the Fable
  // review's section C.1 lists it with S3F-3's "Hold to deploy". None may say "Shadow" (PH-29) or use a word spec §5 bars
  // (docs/specs/20261126_COMMAND_CENTER_PORTFOLIO_HUB_BUILD_SPEC_V1.md §5: "stop", "target", "progress mark", "plan", "setup",
  // "strategy", "tests", and the Partnership row's "remembers"; PH-31 puts the Huddle's "game plan" and the tab's "Setups" outside it,
  // and the strip draws neither).
  it('every kind, from the real selector and the real copy: the exact title, action and screen-reader names; no "Shadow", no barred word', () => {
    const BARRED = /\b(?:stops?|targets?|progress marks?|plans?|setups?|strateg(?:y|ies)|tests?|remembers?)\b/i;
    const liveBattle = (id, over = {}) => ({ id, ownerId: UID, agentId: `casual-agent-${UID}`, status: 'active', activatedAt: iso(NOW - 2 * HOUR), expiresAt: iso(NOW + 3 * HOUR), scoreState: { currentScore: 3.1, tradeCount: 1 }, ...over });
    const none = { liveRows: [], battles: [], rowsById: new Map(), firstDeployment: false, liveResolved: true, nowMs: NOW };
    const reviewOf = (doc) => ({ ...none, battles: [doc], rowsById: new Map([[doc.id, { review: true, opponent: 'CPU', outcome: { text: 'Won' } }]]) });
    const huddleRead = { status: 'ready', huddle: { status: 'ready', etDate: '2026-11-27', plan: { status: 'proposed', current: { stances: [{ symbol: 'XOM' }], lines: [] } }, session: { closeMs: NOW + HOUR } } };
    const huddle = huddleCandidateOf(huddleRead, NOW);
    expect(huddle).not.toBeNull();
    const KINDS = [
      // [the case, the selector's answer, its kind, title, action label, action's screen-reader name]
      ['a live game, open', deriveNextAction({ ...none, liveRows: liveGameRows([liveBattle('g_live', { scoreState: { currentScore: 3.1, tradeCount: 1, evaluationCount: 4 } })], { nowMs: NOW, marketState: { state: 'OPEN', isOpen: true } }) }),
        'openGame', 'Open your live game', 'Open game', 'Open game'],
      ['a game deployed, waiting for the open', deriveNextAction({ ...none, liveRows: liveGameRows([liveBattle('g_wait')], { nowMs: NOW, marketState: { state: 'CLOSED', isOpen: false } }) }),
        'openGame', 'Your game is deployed', 'Open game', 'Open game'],
      ['a review, with its day', deriveNextAction(reviewOf(done(0))), 'review', 'Review your Nov 26 game in the Film Room', 'Open Film Room', 'Open Film Room'],
      ['a review whose day cannot be read', deriveNextAction(reviewOf({ ...done(0), completedAt: null })), 'review', 'Review your game in the Film Room', 'Open Film Room', 'Open Film Room'],
      ['the Huddle', deriveNextAction({ ...none, huddle }), 'huddle', 'Huddle ready', 'Open huddle', 'Open huddle'],
      ['the first deployment', deriveNextAction({ ...none, firstDeployment: true }), 'deploy', 'Play your first BaggerBomb game against a CPU', 'Hold to deploy',
        'Hold to deploy. Press and hold, or press Enter or Space to deploy now.'],
    ];
    const nameOf = (button) => button.getAttribute('aria-label') ?? button.textContent.trim();
    for (const [label, nextAction, kind, title, action, actionName] of KINDS) {
      expect(nextAction.status, label).toBe('ready');
      const m = mount(<NeedsYouStrip nextAction={nextAction} deploy={deploy} onAct={() => {}} onLater={() => {}} />);
      mounted.push(m);
      const strip = m.host.querySelector('[data-hub-needs-you]');
      expect(strip.getAttribute('data-hub-needs-you'), label).toBe(kind);
      expect(strip.getAttribute('aria-label'), label).toBe('Needs you');
      expect(strip.querySelector('[data-hub-needs-you-title]').textContent, label).toBe(title);
      const buttons = [...strip.querySelectorAll('button')];
      expect(buttons.map((b) => b.textContent.trim()), `${label}: the visible labels`).toEqual([action, 'Later']);
      expect(buttons.map(nameOf), `${label}: the screen-reader names`).toEqual([actionName, 'Later']);
      // Nothing else is drawn: the candidate's why and detail are the card's, not the strip's.
      expect(strip.textContent, label).toBe(`${title}${action}Later`);
      const NAMED = ['aria-label', 'aria-roledescription', 'aria-description', 'aria-valuetext', 'title', 'alt', 'placeholder'];
      const words = [strip.textContent, ...[strip, ...strip.querySelectorAll('*')].flatMap((el) => NAMED.map((a) => el.getAttribute(a)).filter(Boolean))].join('\n');
      expect(words.match(/shadow/gi), `${label}: "Shadow"`).toBeNull();
      expect(words.match(BARRED), `${label}: a word spec §5 bars`).toBeNull();
    }
    // The scans bite: the first deployment's why (which the strip does not draw) says "Shadow"; a barred word is seen.
    expect(/shadow/i.test(COPY.nextAction.firstWhy)).toBe(true);
    expect('Open your game plan'.match(BARRED)).not.toBeNull();
    // "Locked in" is unchanged: the committed hold's own word, with the label it offered still naming the hold (S3F-3).
    const first = KINDS[5][1];
    const m = mount(<NeedsYouStrip nextAction={first} deploy={deploy} onAct={() => {}} onLater={() => {}} holdWiring={{ controlId: 'hub-next-action', onComplete: () => {} }} holding="locked" />);
    mounted.push(m);
    const [hold] = m.host.querySelectorAll('[data-hub-needs-you] button');
    expect(hold.textContent.trim()).toBe('Locked in');
    expect(hold.getAttribute('aria-label')).toBe('Hold to deploy. Press and hold, or press Enter or Space to deploy now.');
  });
});

// ── S3F-4: a press on the book's rows ────────────────────────────────────────────────────────────────────────────────────

describe('a press on the Idea book\'s rows shows at once in the hub (review S3F-4; Amendment B PH-33, R12)', () => {
  /**
   * The book layout's one pressed state, as written: a background on :active, from a token, with no motion, in its three scopes. The round
   * before the flip (the Fable cumulative review's CF-5): the third is the Idea book's History, the Finished rows on Ideas and Partnership.
   */
  const PRESS_CSS = '[data-hub-book-overview] .ib-tap:active, [data-hub-book-setups] .ib-tap:active, [data-hub-book-history] .ib-tap:active { background-image: linear-gradient(rgba(var(--ft-scrim-rgb), 0.08), rgba(var(--ft-scrim-rgb), 0.08)) !important; }';
  it.each(['mobile', 'desktop'])('%s: one style of its own beside the panel, scoped to the Overview, Setups and History, reaching every desk row, slot header and name row; no motion', async (where) => {
    net.answer = { status: 200, body: { book: viewOf('desksAdmit') } };
    await render(where);
    const styles = [...document.querySelectorAll('style[data-hub-book-press]')];
    expect(styles).toHaveLength(1);
    const css = styles[0].textContent;
    expect(css).toBe(PRESS_CSS);
    // For every medium, always on: the element carries its marker and nothing else (no media, no disabled).
    expect([...styles[0].attributes].map((a) => a.name)).toEqual(['data-hub-book-press']);
    // Its own element, outside the panel (so the panel's words are the book's) and never the hub's shared style string.
    expect(panel().contains(styles[0])).toBe(false);
    expect(styles[0].hasAttribute('data-hub-css')).toBe(false);
    expect([...document.querySelectorAll('style[data-hub-css]')].map((s) => s.textContent).join('\n')).not.toMatch(/ib-tap|data-hub-book/);
    // A background, from a colour token, over the row's own inline style; nothing that moves.
    expect(css).toMatch(/:active\s*\{\s*background-image:[^}]*var\(--ft-scrim-rgb\)[^}]*!important;\s*\}$/);
    expect(css).not.toMatch(/transition|animation|transform|scale|translate|will-change|#[0-9a-f]{3,8}\b/i);
    // Every selector is scoped to the Overview, the Setups body or the Idea book's History (the Finished rows).
    const selectors = css.slice(0, css.indexOf('{')).split(',').map((s) => s.trim());
    expect(selectors).toEqual(['[data-hub-book-overview] .ib-tap:active', '[data-hub-book-setups] .ib-tap:active', '[data-hub-book-history] .ib-tap:active']);
    // It reaches the parts' tappable rows: both desk rows, every slot header and every name row (jsdom matches the scope, not :active).
    const scope = '[data-hub-book-overview] .ib-tap';
    const rows = { desks: part('[data-ib="strip"]').querySelectorAll('button'), headers: part('[data-ib="positions"]').querySelectorAll('[data-ib-group] > button'), names: part('[data-ib="positions"]').querySelectorAll('[data-ib-name]') };
    expect(rows.desks.length).toBe(2);
    expect(rows.headers.length).toBeGreaterThan(0);
    expect(rows.names.length).toBeGreaterThan(0);
    for (const [kind, list] of Object.entries(rows)) for (const el of list) expect(el.matches(scope), `${kind}: ${el.getAttribute('aria-label')}`).toBe(true);
    // The style stays across a tab change (one element, never one per tab). Setups is in its scope, but its body (the Desks content)
    // draws no tappable row (refuter, fix round; slice 5's panel draws no control either), so this asserts only that the scope is there.
    click(tabNamed('Setups'));
    await flush();
    expect(document.querySelectorAll('style[data-hub-book-press]')).toHaveLength(1);
    expect(part('[data-hub-book-setups]')).not.toBeNull();
  });

  // The round before the flip (CF-5): the Finished rows on Ideas and Partnership take the same instant press as the Overview's and Setups'
  // rows — the one style above, no transition, no scale — and only in the book layout's History.
  it.each([
    ['mobile', 'Ideas'],
    ['mobile', 'Partnership'],
    ['desktop', 'Ideas'],
    ['desktop', 'Partnership'],
  ])('%s, %s: every Finished row is reached by the press, and nothing on it moves', async (where, tab) => {
    const view = viewOf('history');
    expect(view.history.items.length).toBeGreaterThan(0);
    net.answer = { status: 200, body: { book: view } };
    await render(where);
    click(tabNamed(tab));
    await flush();
    const rows = [...panel().querySelectorAll('[data-hub-book-history] button')];
    expect(rows).toHaveLength(view.history.items.length);
    const css = document.querySelector('style[data-hub-book-press]').textContent;
    const scopes = css.slice(0, css.indexOf('{')).split(',').map((s) => s.trim().replace(/:active$/, ''));
    for (const row of rows) {
      expect(row.classList.contains('ib-tap'), row.getAttribute('aria-label')).toBe(true);
      expect(scopes.some((s) => row.matches(s)), row.getAttribute('aria-label')).toBe(true);
    }
    // The book layout loads no style of the Idea book's own (IB_CSS, whose press scales and transitions).
    expect([...document.querySelectorAll('style')].map((s) => s.textContent).join('\n')).not.toMatch(/\.ib-tap\s*\{[^}]*transition|scale\(/);
  });

  it.each(['mobile', 'desktop'])('%s: today\'s hub (no book) carries none of it', async (where) => {
    net.answer = { status: 404, body: { error: 'not_found' } };
    await render(where);
    expect(document.querySelector('[data-hub-layout]')?.getAttribute('data-hub-layout')).not.toBe('book');
    expect(document.querySelector('style[data-hub-book-press]')).toBeNull();
  });
});

// ── 3. The table ─────────────────────────────────────────────────────────────────────────────────────────────────────────

/** The Idea book's own screen, at a width, drawing a view: its positions table, the Cash row removed. */
function screenTable(view, width) {
  const m = mount(<IdeaBookScreen read={{ status: 'ready', book: view }} onClose={() => {}} width={width} />);
  const table = m.host.querySelector('[data-ib="positions"]').cloneNode(true);
  const hadCash = Boolean(table.querySelector('[data-ib="cash"]'));
  table.querySelector('[data-ib="cash"]')?.remove();
  m.unmount();
  return { html: normalized(table.outerHTML), hadCash };
}

describe('the table: the Idea book\'s own, every state it draws, with no Cash row (PH-10)', () => {
  it.each(['mobile', 'desktop'])('%s: no Cash row in the hub, the marks stamp is there; the Idea book\'s own screen still draws its Cash row', async (where) => {
    const view = viewOf('sample');
    await render(where);
    expect(part('[data-ib="positions"]')).not.toBeNull();
    expect(document.querySelector('[data-ib="cash"]')).toBeNull();
    expect(part('[data-ib="stamp"]').textContent).toBe(view.asOf.text);
    expect(screenTable(view, 390).hadCash).toBe(true);
  });

  const SCENES = ['full', 'newBook', 'nearLine', 'lineHit', 'lineRecognised', 'exitCalled', 'waiting', 'boughtToday', 'unobserved', 'desksAdmit', 'settledToday', 'failed', 'paused', 'history'];
  for (const [where, width, screenWidth] of [['mobile', 390, 390], ['mobile', 320, 320], ['desktop', 1216, 1216]]) {
    it.each(SCENES)(`${where} at ${width}: %s — the hub's table is the screen's at the same layout, less its Cash row`, async (scene) => {
      const view = viewOf(scene);
      net.answer = { status: 200, body: { book: view } };
      await render(where, { width });
      const hub = normalized(part('[data-ib="positions"]').outerHTML);
      const own = screenTable(view, screenWidth);
      expect(own.hadCash).toBe(true);
      expect(hub).toBe(own.html);
    });
  }

  it.each(['mobile', 'desktop'])('%s: a name row and a slot header each open their built detail in place, under them; one at a time (PH-27)', async (where) => {
    await render(where);
    const table = part('[data-ib="positions"]');
    const group = table.querySelector('[data-ib-group="medium"]');
    const name = group.querySelector('[data-ib-name]');
    const symbol = name.getAttribute('data-ib-name');
    click(name);
    await flush();
    const namePanel = byRole(table, 'region', `${symbol} detail`)[0];
    expect(namePanel).toBeTruthy();
    expect(name.getAttribute('aria-expanded')).toBe('true');
    expect(name.nextElementSibling.contains(namePanel)).toBe(true);
    const header = group.querySelector('button[aria-expanded]');
    click(header);
    await flush();
    expect(byRole(table, 'region', `${symbol} detail`)).toEqual([]);
    const ideaPanel = byRole(group, 'region', 'Medium-term idea detail')[0];
    expect(ideaPanel).toBeTruthy();
    expect(group.contains(ideaPanel)).toBe(true);
    expect(precedes(header, ideaPanel)).toBe(true);
    click(header);
    await flush();
    expect(byRole(table, 'region', 'Medium-term idea detail')).toEqual([]);
  });

  it.each(['mobile', 'desktop'])('%s: a desk row opens Setups for the archetype\'s desk and Ideas for the agent\'s, and focus moves to that tab (review S3W-1)', async (where) => {
    await render(where);
    const rows = [...part('[data-ib="strip"]').querySelectorAll('button')];
    expect(rows.map((b) => b.textContent)).toEqual([expect.stringContaining('Trend Follower’s desk'), expect.stringContaining('Atlas’s desk')]);
    act(() => { rows[0].focus(); });
    click(rows[0]);
    await flush();
    expect(selected()).toEqual(['setups']);
    // Slice 5: the archetype desk's own Setups panel (its idea is drawn whatever the desk wrote).
    expect(part('[data-hub-book-setups] [data-hub-setups="idea"]')).not.toBeNull();
    // The row went away with the Overview; focus is on the tab it opened, never on <body>.
    expect(document.activeElement).toBe(tabNamed('Setups'));
    click(tabNamed('Overview'));
    await flush();
    const agentRow = part('[data-ib="strip"]').querySelectorAll('button')[1];
    act(() => { agentRow.focus(); });
    click(agentRow);
    await flush();
    expect(selected()).toEqual(['ideas']);
    expect(document.activeElement).toBe(tabNamed('Ideas'));
  });

  it.each(['mobile', 'desktop'])('%s: each desk row is named for the tab it opens here; the Idea book\'s own screen keeps "Open Desks" (review S3W-4)', async (where) => {
    const view = viewOf('sample');
    await render(where);
    const names = [...part('[data-ib="strip"]').querySelectorAll('button')].map((b) => b.getAttribute('aria-label'));
    expect(names).toEqual([
      BOOK_COPY.deskRowLabel(view.strip[0].deskName, view.strip[0].text, BOOK_COPY.tabs.setups),
      BOOK_COPY.deskRowLabel(view.strip[1].deskName, view.strip[1].text, BOOK_COPY.tabs.ideas),
    ]);
    expect(names[0]).toBe(`Trend Follower’s desk · ${view.strip[0].text}. Open Setups`);
    const m = mount(<IdeaBookScreen read={{ status: 'ready', book: view }} onClose={() => {}} width={390} />);
    mounted.push(m);
    expect([...m.host.querySelectorAll('[data-ib="strip"] button')].map((b) => b.getAttribute('aria-label'))).toEqual(view.strip.map((it) => `${it.deskName} · ${it.text}. Open Desks`));
  });
});

// ── 5. The card ──────────────────────────────────────────────────────────────────────────────────────────────────────────

describe('the Idea book\'s entry card and its full-window screen are not drawn in the book layout (PH-19)', () => {
  it.each(['mobile', 'desktop'])('%s: no card on any tab, no layer; Recent activity is drawn under the table without it', async (where) => {
    await render(where);
    expect(part('[data-hub-section="activity"]')).not.toBeNull();
    for (const label of ['Overview', 'Ideas', 'Setups', 'Partnership', 'Overview']) {
      click(tabNamed(label));
      await flush();
      expect(document.querySelector('[data-ib="entry-card"]')).toBeNull();
      expect(document.querySelector('[data-ib="layer"]')).toBeNull();
    }
  });
});

// ── 6. The loadout ───────────────────────────────────────────────────────────────────────────────────────────────────────

const stripOpener = () => byRole(document.querySelector('[data-hub-strip]'), 'button', /Open loadout$/)[0];
const hostOf = () => mounted[mounted.length - 1].host;

describe('the loadout: no tab, a sheet, from the game strip on the phone and the Deploy card on the wide compositions (PH-17)', () => {
  it('mobile: the strip\'s status button opens today\'s Loadout area in a sheet on the overlay stack; Escape closes it and focus returns to the button', async () => {
    await render('mobile');
    const opener = stripOpener();
    expect(opener).toBeTruthy();
    // No pre-focus: a tap focuses nothing on Safari, so the sheet must be handed its opener (review S3T-3).
    click(opener);
    await flush();
    const sheet = dialogNamed(BOOK_COPY.loadoutSheet);
    expect(sheet).not.toBeNull();
    expect(sheet.getAttribute('data-hub-sheet')).toBe('bottom');
    expect(sheet.querySelector('[data-hub-book-loadout="phone"]')).not.toBeNull();
    // Today's Loadout tab, whole: the phone's Deploy card first, then the loadout cards.
    expect(sheet.querySelector('[data-hub-deploy-card="phone"]')).not.toBeNull();
    expect(byRole(sheet, 'button', LOADOUT_COPY.changeArmor(LOADOUT_COPY.games.baggerbomb))).toHaveLength(1);
    expect(precedes(sheet.querySelector('[data-hub-deploy-card="phone"]'), byRole(sheet, 'button', LOADOUT_COPY.changeArmor(LOADOUT_COPY.games.baggerbomb))[0])).toBe(true);
    // The overlay stack: the page behind is inert while it is open.
    expect(hostOf().hasAttribute('inert')).toBe(true);
    press(sheet, 'Escape');
    await flush();
    expect(dialogNamed(BOOK_COPY.loadoutSheet)).toBeNull();
    expect(hostOf().hasAttribute('inert')).toBe(false);
    expect(document.activeElement).toBe(stripOpener());
  });

  it.each(['desktop', 'tablet', 'stacked'])('%s: the Deploy card\'s loadout line opens the same area in a dialog; Close returns focus to it', async (where) => {
    await render(where);
    const opener = byRole(document.querySelector('[data-hub-slot="deploy"]'), 'button', LOADOUT_COPY.openCard)[0];
    expect(opener).toBeTruthy();
    click(opener);
    await flush();
    const sheet = dialogNamed(BOOK_COPY.loadoutSheet);
    expect(sheet).not.toBeNull();
    expect(sheet.getAttribute('data-hub-sheet')).toBe('dialog');
    expect(sheet.querySelector('[data-hub-book-loadout="wide"]')).not.toBeNull();
    expect(byRole(sheet, 'button', LOADOUT_COPY.changeArmor(LOADOUT_COPY.games.baggerbomb))).toHaveLength(1);
    expect(hostOf().hasAttribute('inert')).toBe(true);
    click(byRole(sheet, 'button', COPY.sheet.close)[0]);
    await flush();
    expect(dialogNamed(BOOK_COPY.loadoutSheet)).toBeNull();
    expect(hostOf().hasAttribute('inert')).toBe(false);
    expect(document.activeElement).toBe(opener);
  });

  // Slice 4 (Amendment D PH-52; the Fable review's S3F-7): the armory opens OVER the loadout's sheet, which stays, and its close lands back
  // on the loadout's armor row; the loadout's own close then gives focus to what opened it.
  it('mobile: the armor row opens the armory in its own sheet (the hero\'s box stays closed), over the loadout\'s; it joins the overlay stack, and closing it returns to the loadout', async () => {
    await render('mobile');
    const opener = stripOpener();
    click(opener);
    await flush();
    const row = byRole(dialogNamed(BOOK_COPY.loadoutSheet), 'button', LOADOUT_COPY.changeArmor(LOADOUT_COPY.games.baggerbomb))[0];
    click(row);
    await flush();
    // The armory opens over the loadout's sheet, which stays (PH-52).
    expect(dialogNamed(BOOK_COPY.loadoutSheet)).not.toBeNull();
    const armory = dialogNamed(ARMORY_COPY.title);
    expect(armory).not.toBeNull();
    expect(armory.getAttribute('data-hub-sheet')).toBe('bottom');
    expect(armory.querySelector('[data-armory="sheet"]')).not.toBeNull();
    expect(armory.querySelectorAll('[role="option"]')).toHaveLength(6);
    // The sheet's own title and Close stand for the ring's: one Close, the sheet's.
    expect(armory.querySelector('[data-armory-close]')).toBeNull();
    expect(byRole(armory, 'button', COPY.sheet.close)).toHaveLength(1);
    // ...and one "Armory": the sheet's own title, not the ring's mark as well (review S3T-12).
    const armoryWords = [];
    const walker = document.createTreeWalker(armory, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) if (node.nodeValue.trim() === ARMORY_COPY.title) armoryWords.push(node);
    expect(armoryWords).toHaveLength(1);
    expect(document.querySelector('[data-hub-armory="open"]')).toBeNull();
    expect(hostOf().hasAttribute('inert')).toBe(true);
    press(armory, 'Escape');
    await flush();
    expect(dialogNamed(ARMORY_COPY.title)).toBeNull();
    expect(dialogNamed(BOOK_COPY.loadoutSheet)).not.toBeNull();
    expect(document.activeElement).toBe(row);
    press(dialogNamed(BOOK_COPY.loadoutSheet), 'Escape');
    await flush();
    expect(hostOf().hasAttribute('inert')).toBe(false);
    expect(document.activeElement).toBe(stripOpener());
  });

  it('desktop: the armor row opens today\'s armory dialog over the loadout\'s, on the stack; Escape returns to the loadout\'s row, then to the Deploy card\'s opener', async () => {
    await render('desktop');
    const opener = byRole(document.querySelector('[data-hub-slot="deploy"]'), 'button', LOADOUT_COPY.openCard)[0];
    click(opener);
    await flush();
    const row = byRole(dialogNamed(BOOK_COPY.loadoutSheet), 'button', LOADOUT_COPY.changeArmor(LOADOUT_COPY.games.baggerbomb))[0];
    click(row);
    await flush();
    const armory = dialogNamed(ARMORY_COPY.title);
    expect(armory).not.toBeNull();
    expect(armory.querySelector('[data-armory="dialog"]')).not.toBeNull();
    expect(hostOf().hasAttribute('inert')).toBe(true);
    press(armory, 'Escape');
    await flush();
    expect(dialogNamed(ARMORY_COPY.title)).toBeNull();
    expect(document.activeElement).toBe(row);
    press(dialogNamed(BOOK_COPY.loadoutSheet), 'Escape');
    await flush();
    expect(hostOf().hasAttribute('inert')).toBe(false);
    expect(document.activeElement).toBe(opener);
  });

  // Review S3W-2, S3W-3: each layout's armory has its own home and key, so a layout change closes the other's and opens nothing.
  it('mobile: the armory\'s sheet open when a read takes the book away closes; today\'s hero box does not open in its place', async () => {
    await render('mobile');
    const opener = stripOpener();
    click(opener);
    await flush();
    click(byRole(dialogNamed(BOOK_COPY.loadoutSheet), 'button', LOADOUT_COPY.changeArmor(LOADOUT_COPY.games.baggerbomb))[0]);
    await flush();
    expect(dialogNamed(ARMORY_COPY.title)).not.toBeNull();
    net.answer = { status: 200, body: { book: null } };
    vi.setSystemTime(NOW + REFOCUS_QUIET_MS + 1);
    act(() => { window.dispatchEvent(new Event('focus')); });
    await flush();
    expect(document.querySelector('[data-hub-layout]').getAttribute('data-hub-layout')).toBe('today');
    expect(dialogNamed(ARMORY_COPY.title)).toBeNull();
    expect(document.querySelector('[data-hub-armory="open"]')).toBeNull();
    expect(shell().hasAttribute('data-hub-modal-open')).toBe(false);
    expect(hostOf().hasAttribute('inert')).toBe(false);
    expect(document.activeElement).toBe(stripOpener());
  });

  it('mobile: today\'s armory open in the hero\'s box when the book arrives closes; no sheet opens without a tap (PH-9)', async () => {
    let answer;
    const pending = new Promise((resolve) => { answer = resolve; });
    net.answer = () => pending;
    await render('mobile');
    click(byRole(document, 'tab', COPY.phoneTabs.loadout)[0]);
    await flush();
    click(byRole(document.querySelector('[data-hub-phone-panel]'), 'button', LOADOUT_COPY.changeArmor(LOADOUT_COPY.games.baggerbomb))[0]);
    await flush();
    expect(document.querySelector('[data-hub-armory="open"]')).not.toBeNull();
    answer({ status: 200, body: { book: viewOf('sample') } });
    await flush();
    expect(document.querySelector('[data-hub-layout]').getAttribute('data-hub-layout')).toBe('book');
    expect(document.querySelector('[data-hub-armory="open"]')).toBeNull();
    expect(dialogs()).toEqual([]);
    expect(shell().hasAttribute('data-hub-modal-open')).toBe(false);
    expect(hostOf().hasAttribute('inert')).toBe(false);
    // The slot was freed, not just hidden: a read that takes the book away again does not reopen today's armory without a tap.
    net.answer = { status: 200, body: { book: null } };
    vi.setSystemTime(NOW + REFOCUS_QUIET_MS + 1);
    act(() => { window.dispatchEvent(new Event('focus')); });
    await flush();
    expect(document.querySelector('[data-hub-layout]').getAttribute('data-hub-layout')).toBe('today');
    expect(document.querySelector('[data-hub-armory="open"]')).toBeNull();
  });

  it.each(['mobile', 'desktop'])('%s: the loadout\'s sheet belongs to the book layout: a read that takes the book away closes it and frees the slot, so the book coming back opens nothing (review S3T-1)', async (where) => {
    await render(where);
    click(where === 'mobile' ? stripOpener() : byRole(document.querySelector('[data-hub-slot="deploy"]'), 'button', LOADOUT_COPY.openCard)[0]);
    await flush();
    expect(dialogNamed(BOOK_COPY.loadoutSheet)).not.toBeNull();
    const refocus = async (answer, step) => {
      net.answer = answer;
      vi.setSystemTime(NOW + step * (REFOCUS_QUIET_MS + 1));
      act(() => { window.dispatchEvent(new Event('focus')); });
      await flush();
    };
    await refocus({ status: 200, body: { book: null } }, 1);
    expect(document.querySelector('[data-hub-layout]').getAttribute('data-hub-layout')).toBe('today');
    expect(dialogNamed(BOOK_COPY.loadoutSheet)).toBeNull();
    expect(shell().hasAttribute('data-hub-modal-open')).toBe(false);
    expect(hostOf().hasAttribute('inert')).toBe(false);
    await refocus({ status: 200, body: { book: viewOf('sample') } }, 2);
    expect(document.querySelector('[data-hub-layout]').getAttribute('data-hub-layout')).toBe('book');
    expect(dialogs()).toEqual([]);
  });
});

// ── 7. No "Shadow" ───────────────────────────────────────────────────────────────────────────────────────────────────────

/** Every word the book layout draws, seen and named: the tab row and the panel's text, and every label and title in them. */
function wordsOf(...roots) {
  const out = [];
  for (const root of roots) {
    out.push(root.textContent);
    for (const el of [root, ...root.querySelectorAll('*')]) {
      for (const attr of ['aria-label', 'title', 'alt', 'placeholder']) if (el.hasAttribute(attr)) out.push(el.getAttribute(attr));
    }
  }
  return out.join('\n');
}

describe('no player-facing "Shadow" in anything the book layout draws (spec PH-5; B5\'s names)', () => {
  it.each(['mobile', 'desktop'])('%s: the layout\'s own words — every desk row and an open slot filled (the desksAdmit scene), every tab, every row and slot opened', async (where) => {
    const view = viewOf('desksAdmit');
    expect(view.strip.map((s) => s.desk)).toEqual(['archetype', 'shadow']);
    expect(view.groups.some((g) => g.state === 'open')).toBe(true);
    expect(view.groups.some((g) => g.state === 'entering')).toBe(true);
    net.answer = { status: 200, body: { book: view } };
    await render(where);
    const seen = [];
    const look = () => seen.push(wordsOf(tabRow(), panel()));
    look();
    // Every slot header and every name row opened in turn, so each detail panel is drawn once.
    const table = () => part('[data-ib="positions"]');
    const toggles = () => [...table().querySelectorAll('button[aria-expanded]')];
    const count = toggles().length;
    expect(count).toBeGreaterThan(3);
    for (let i = 0; i < count; i += 1) {
      click(toggles()[i]);
      await flush();
      look();
      if (toggles()[i].getAttribute('aria-expanded') === 'true') { click(toggles()[i]); await flush(); }
    }
    for (const label of ['Ideas', 'Setups', 'Partnership']) {
      click(tabNamed(label));
      await flush();
      look();
    }
    const words = seen.join('\n');
    expect(words).toContain('Atlas’s desk');
    expect(words).toContain('Trend Follower’s desk');
    expect(words).toContain('Atlas’s desk looks tonight');
    expect(words.match(/shadow/gi)).toBeNull();
  });

  // Review S3G-1, S3R-1: the rows above scan the layout's own words. Around them, today's hub still names "Shadow" in strings the prompt
  // keeps — report §7 R1 and Q-1. This row scans the WHOLE page, and the loadout's and the armory's sheets the layout opens, and pins
  // every occurrence: each is one of today's named strings, and their count per place is exact, so a new one (even of a kept string) is
  // a decision, not a drift. Inside the layout's own region and its two new sheets there is none. The inventory of today's kept strings
  // (report R1; Amendment B PH-29): the Deploy card's title, the armory dialog's centre and intro, the first deployment's why (not drawn
  // by Needs you), and the Huddle sheet's eyebrow (no Huddle member in this suite). Slice 2: the hero's three — its name line, its
  // stage's label and its image label — left with the band, which carries none (CommandCenterHub.bookBand.jsdom.test.jsx). Slice 4
  // (Amendment D PH-50): the Deploy card's title and the armory dialog's centre label name the agent in the book layout, so the page and
  // every sheet now carry none at all (the Huddle sheet's eyebrow: CommandCenterHub.bookLayoutHuddle.jsdom.test.jsx).
  const KEPT = () => new Set([]);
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
  it.each(['mobile', 'desktop'])('%s: the whole page and every sheet the layout opens name "Shadow" nowhere (slice 4, PH-50), the layout\'s own region and new sheets included', async (where) => {
    net.answer = { status: 200, body: { book: viewOf('desksAdmit') } };
    await render(where);
    // Every occurrence, counted: none, anywhere, at every step. The band (the stage) carries none (slice 2); the Deploy card's title and
    // the armory dialog's centre label name the agent (slice 4).
    const expected = (extra = []) => [...extra].sort();
    const check = (label, extra) => {
      const hits = shadowHits(document.body);
      for (const s of hits) expect(KEPT().has(s), `${label}: "${s}"`).toBe(true);
      expect(hits.sort(), `${label}: every occurrence`).toEqual(expected(extra));
      expect(shadowHits(tabRow()).concat(shadowHits(panel())), `${label}: the layout's own region`).toEqual([]);
      expect(shadowHits(document.querySelector('[data-hub-stage]')), `${label}: the band`).toEqual([]);
    };
    check('the page');
    // The loadout's sheet, then the armory from it.
    click(where === 'mobile' ? stripOpener() : byRole(document.querySelector('[data-hub-slot="deploy"]'), 'button', LOADOUT_COPY.openCard)[0]);
    await flush();
    expect(shadowHits(dialogNamed(BOOK_COPY.loadoutSheet)), 'the loadout\'s sheet').toEqual([]);
    check('the loadout open');
    click(byRole(dialogNamed(BOOK_COPY.loadoutSheet), 'button', LOADOUT_COPY.changeArmor(LOADOUT_COPY.games.baggerbomb))[0]);
    await flush();
    const armory = dialogNamed(ARMORY_COPY.title);
    expect(armory).not.toBeNull();
    if (where === 'mobile') expect(shadowHits(armory), 'the phone armory\'s new sheet').toEqual([]);
    check('the armory open', []);
    if (where !== 'mobile') expect(armory.textContent).toContain(BOOK_COPY.named.armoryCentre('Atlas'));
  });

  it('the scan sees a "Shadow" the view would carry (a planted desk name), so the row above is not vacuous', async () => {
    const view = viewOf('desksAdmit');
    view.strip[1].deskName = 'Shadow desk';
    net.answer = { status: 200, body: { book: view } };
    await render('mobile');
    expect(wordsOf(tabRow(), panel()).match(/shadow/gi)).not.toBeNull();
  });
});

// ── PH-9: the layout arrives after today's hub ───────────────────────────────────────────────────────────────────────────

describe('the book layout arrives after today\'s hub has drawn (PH-9), and opens on what today\'s selection becomes', () => {
  /** The book's first read, answered when the row says so: until then the read is loading and the hub is today's. */
  function lateRead() {
    let answer;
    const pending = new Promise((resolve) => { answer = resolve; });
    net.answer = () => pending;
    return async () => { answer({ status: 200, body: { book: viewOf('sample') } }); await flush(); };
  }

  it('mobile: a player on today\'s Research tab when the book arrives lands on Ideas', async () => {
    const arrive = lateRead();
    await render('mobile');
    expect(document.querySelector('[data-hub-layout]').getAttribute('data-hub-layout')).toBe('today');
    expect(tabRow()).toBeNull();
    click(byRole(document, 'tab', COPY.phoneTabs.research)[0]);
    await flush();
    await arrive();
    expect(document.querySelector('[data-hub-layout]').getAttribute('data-hub-layout')).toBe('book');
    expect(selected()).toEqual(['ideas']);
    expect(document.querySelector('[data-hub-phone-tabs]')).toBeNull();
  });

  it('desktop: today\'s default area (Equipped Archetype) becomes the Overview', async () => {
    const arrive = lateRead();
    await render('desktop');
    expect(document.querySelectorAll('[data-hub-area]')).toHaveLength(3);
    await arrive();
    expect(selected()).toEqual(['overview']);
    expect(document.querySelectorAll('[data-hub-area]')).toHaveLength(0);
  });

  // Slice 2: the hero's "selects no area" sites went with the hero's own parts. Its figure is the band's agent figure now, named for the
  // agent alone (BookBand.jsx; HubAgentForm.jsx), so no area can show in its name; and the band draws no summary line.
  it('desktop: a player on today\'s Shared Research area when the book arrives lands on Ideas, and the band\'s agent figure names no area (review S3T-2, S3T-5)', async () => {
    const arrive = lateRead();
    await render('desktop');
    click(document.querySelector('[data-hub-area="1"]'));
    await flush();
    const imageLabels = () => [...document.querySelectorAll('[data-hub-stage] [data-hub-agent-form] [aria-label]')].map((el) => el.getAttribute('aria-label'));
    // Today's: the hero names its selected area. The book layout's: the agent's name and state alone.
    expect(imageLabels()).toEqual([expect.stringContaining('selected')]);
    await arrive();
    expect(selected()).toEqual(['ideas']);
    // The round before the flip (the slice 4 report's R-7): in the book layout the figure is decorative while the band's halves are
    // buttons, so it gives no name at all; the agent half's button names the agent, and no area.
    expect(imageLabels()).toEqual([]);
    expect(document.querySelector('[data-hub-stage] [data-hub-agent-form] [aria-hidden="true"]')).not.toBeNull();
    const half = document.querySelector('[data-hub-band-open="agent"]').getAttribute('aria-label');
    expect(half).toMatch(/^Atlas, /);
    expect(half).not.toMatch(/selected/);
  });

  it('mobile: after a book arrives on today\'s Research tab, the hero\'s three summary lines are gone with it: the band draws none (review S3T-5)', async () => {
    const arrive = lateRead();
    await render('mobile');
    click(byRole(document, 'tab', COPY.phoneTabs.research)[0]);
    await flush();
    const colours = () => new Set([...document.querySelectorAll('[data-hub-summary]')].map((el) => el.style.color));
    expect(colours().size).toBe(2);
    await arrive();
    expect(selected()).toEqual(['ideas']);
    expect(document.querySelectorAll('[data-hub-summary]')).toHaveLength(0);
    expect(document.querySelectorAll('[data-hub-stage] [data-hub-band-name]')).toHaveLength(2);
  });

  // Review S3W-6: the book layout keeps today's tree, so the stage (the band, from slice 2) and the Deploy card stay the same nodes as
  // the layout arrives. The band's agent figure staying the same instance is CommandCenterHub.bookBand.jsdom.test.jsx's row.
  it.each(['mobile', 'desktop', 'tablet', 'stacked'])('%s: the stage, now the band, and the Deploy card (the strip, on the phone) are not remounted when the book arrives', async (where) => {
    const arrive = lateRead();
    await render(where);
    const stage = document.querySelector('[data-hub-stage]');
    const deployPart = where === 'mobile' ? document.querySelector('[data-hub-strip]') : document.querySelector('[data-hub-slot="deploy"] [data-hub-section="deploy"]');
    expect(stage).not.toBeNull();
    expect(deployPart).not.toBeNull();
    await arrive();
    expect(document.querySelector('[data-hub-layout]').getAttribute('data-hub-layout')).toBe('book');
    expect(tabRow()).not.toBeNull();
    expect(document.querySelector('[data-hub-stage]')).toBe(stage);
    expect(where === 'mobile' ? document.querySelector('[data-hub-strip]') : document.querySelector('[data-hub-slot="deploy"] [data-hub-section="deploy"]')).toBe(deployPart);
    expect(stage.isConnected && deployPart.isConnected).toBe(true);
  });
});

// ── The review's battery (lens S3T): rows for what its survivors showed unpinned ─────────────────────────────────────────────

describe('the wide body, the wide words and the tab change (review S3T-6, S3T-8, S3T-10)', () => {
  // Slice 2 (Amendment C PH-35, PH-36; review S3F-6, S3F-11): the desktop's band runs across both columns, with the tabs and the panel
  // under it beside Deploy; the stacked composition keeps Deploy above the tabs.
  it.each([
    ['desktop', '"stage stage" "panel side"'],
    ['tablet', '"stage stage" "panel side"'],
    ['stacked', '"stage" "deploy" "panel"'],
  ])('%s: the book layout\'s grid is %s (the stacked composition puts Deploy above the tabs)', async (where, areas) => {
    await render(where);
    expect(document.querySelector('[data-hub-body]').style.gridTemplateAreas).toBe(areas);
    expect(document.querySelector('[data-hub-slot="main"]').style.display).toBe('contents');
  });

  it('desktop: the design\'s columns and steps — the panel beside a 360 px Deploy column, 28 px apart, 18 px under the band (Desktop6)', async () => {
    await render('desktop');
    const body = document.querySelector('[data-hub-body]');
    expect(body.style.gridTemplateColumns).toBe('minmax(0, 1fr) 360px');
    expect([body.style.columnGap, body.style.rowGap]).toEqual(['28px', '18px']);
  });

  it.each([
    ['mobile', 'emptySubPhone'],
    ['desktop', 'emptySub'],
  ])('%s: with no games and no next action, the Overview\'s empty note takes the %s words', async (where, key) => {
    await render(where);
    expect(panel().textContent).toContain(COPY.games[key]);
    expect(panel().textContent.includes(COPY.games.emptySubPhone)).toBe(where === 'mobile');
  });

  it.each([
    ['mobile', PHONE_ACTIVITY_LIMIT],
    ['desktop', DESKTOP_ACTIVITY_LIMIT],
  ])('%s: Recent activity under the table shows %i rows (the phone\'s limit, or the side column\'s)', async (where, limit) => {
    r.window = windowOf(THREE);
    await render(where);
    const rows = part('[data-hub-section="activity"]').querySelectorAll('[data-hub-activity-row]');
    expect(rows.length).toBe(limit);
  });

  /** A book layout body mounted alone, in the scope, with a spy for the tab change the shell hands it. */
  function mountBody(Body, props) {
    const onTabChange = vi.fn();
    const scope = { read: { status: 'ready', book: viewOf('sample') }, refresh: () => {}, layout: 'book' };
    const m = mount(<HubBookReadContext.Provider value={scope}><Body idBase="t" sections={{}} actions={{}} lists={{ status: 'ready', committed: [] }} sheet={{ sheet: null, open: () => () => {} }} onCloseSheet={() => {}} onTabChange={onTabChange} reducedMotion {...props} /></HubBookReadContext.Provider>);
    mounted.push(m);
    return { m, onTabChange };
  }
  it.each([
    ['the phone', BookPhoneBody, { initialTab: 'overview', width: 390, agent: null }],
    ['the wide compositions', BookWidePanel, { initialArea: 2, composition: 'desktop' }],
  ])('%s: each tab change, by a tab or a desk row, is handed to the shell (which cancels an uncommitted hold)', (_, Body, props) => {
    const { m, onTabChange } = mountBody(Body, props);
    const tab = (key) => m.host.querySelector(`[data-hub-book-tab="${key}"]`);
    click(tab('ideas'));
    expect(onTabChange).toHaveBeenCalledTimes(1);
    click(tab('overview'));
    expect(onTabChange).toHaveBeenCalledTimes(2);
    click(m.host.querySelector('[data-ib="strip"] button'));
    expect(onTabChange).toHaveBeenCalledTimes(3);
    expect(m.host.querySelector('[aria-selected="true"]').getAttribute('data-hub-book-tab')).toBe('setups');
  });
});
