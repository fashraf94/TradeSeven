// @vitest-environment jsdom
//
// src/components/CommandCenter/CommandCenterHub.bandPauseSheets.jsdom.test.jsx
//
// The portfolio hub, Amendment I PH-96 (docs/specs/20261202_COMMAND_CENTER_PORTFOLIO_HUB_SPEC_V1_AMENDMENT_I.md): in the book layout
// both band figures pause behind any sheet, as the band's pulse does, and move again once the last sheet closes. One row per sheet the
// book layout can open (the Loadout sheet's own four included: the armory, the record, the book picker, the traits), on the phone and
// on the desktop; the Scouting Board's rows are CommandCenterHub.bookCeremony.jsdom.test.jsx's, which mounts the deploy provider the
// board needs. Behind the armory the sheet's own centre figure stays live. A player with no book keeps today's pause. The figures are seen through a probe of the AgentForm wrapper, as CommandCenterHub.bookBand.jsdom.test.jsx sees
// them: its props are what each figure draws, the pause included.

import React, { Component, act } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const forms = vi.hoisted(() => ({ next: 0, live: new Map() }));
vi.mock('../AgentForm/AgentForm', () => ({
  default: class AgentFormProbe extends Component {
    constructor(props) { super(props); this.id = ++forms.next; this.history = []; }
    componentDidMount() { forms.live.set(this.id, this); this.props.onStatus?.('live'); }
    componentWillUnmount() { forms.live.delete(this.id); }
    render() { this.history.push(this.props); return null; }
  },
}));
vi.mock('../../config/commandCenterPortfolioFlags', () => ({ COMMAND_CENTER_PORTFOLIO_HUB_ENABLED: true }));
vi.mock('../../config/practiceFieldScreenFlags', () => ({ PRACTICE_FIELD_SCREEN_ENABLED: true }));
// "Work an idea" is drawn for any player at "on" (CommandCenterHub.bookSheets.jsdom.test.jsx).
vi.mock('../../config/sharedResearchFlags', () => ({ SHARED_RESEARCH_MODE: 'on', SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']), SHARED_RESEARCH_FORM_MODE: 'off' }));
vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal()), useReducedMotion: () => false }));
vi.mock('../../contexts/UserContext', () => ({ useUser: () => ({ user: { displayName: 'Flash', username: 'flash' } }) }));
vi.mock('../../firebase/config', () => ({ db: {}, auth: {}, default: {} }));
vi.mock('firebase/auth', () => ({ getAuth: () => ({ currentUser: { getIdToken: async () => 'token' } }) }));
const r = vi.hoisted(() => ({ agent: null, window: null }));
vi.mock('../../services/authIdentity', () => ({ useAuthIdentity: () => ({ resolved: true, uid: 'uid-A', authEpoch: 2 }) }));
vi.mock('../../hooks/useAgent', () => ({ default: () => r.agent }));
vi.mock('./hub/useHubCompletedBattles', () => ({ default: () => r.window }));
vi.mock('../../utils/marketSchedule', () => ({ getMarketState: () => ({ state: 'CLOSED_PREMARKET', isOpen: false }) }));
vi.mock('../../services/forgeWatchlistService', () => ({ listWatchlists: async () => [] }));
vi.mock('../../services/leagueLockService', () => ({ subscribeLeagueLock: (uid, onLock) => { onLock({ locked: false, groupId: null, status: null, endsAtMs: null }); return () => {}; } }));
vi.mock('../../services/hypothesisVersionService', () => ({ listHypothesisVersions: vi.fn(async () => ({ watchlistId: 'wl-1', currentVersion: 0, versions: [], research: [] })) }));
vi.mock('../../hooks/useDailyRegimeBrief', () => ({ default: function useDailyRegimeBrief() { return { dailyBrief: null, keyEvents: [], themes: [], forDate: null, generatedAt: null, isStale: false, loading: true, error: null, refetch: () => {} }; } }));
// The Loadout sheet's own sheets (the record, the book, the traits): a traits slot draws the adjustments card, and the record's and the
// traits sheet's data hooks stand still on their loading state, as CommandCenterHub.realSheets.jsdom.test.jsx stands them.
vi.mock('../../utils/equipSlots', async (importOriginal) => ({ ...(await importOriginal()), getEquipSlots: () => [{ id: 'archetype', filled: true }, { id: 'watchlist', filled: true }, { id: 'traits', filled: false }] }));
vi.mock('../../hooks/useMasteryProfile', () => ({ default: () => null }));
vi.mock('../../hooks/useForge', () => ({ useForge: () => ({ loading: true }) }));
vi.mock('../../hooks/useTraits', () => ({
  BATTLE_LOCK_MSG: 'locked',
  useTraits: () => ({ equippedTraits: [], equipTrait: vi.fn(), unequipTrait: vi.fn(), getGroupSlotUsage: () => ({}), canEquip: () => false, loading: true }),
}));
const svc = vi.hoisted(() => ({ fetchFeed: vi.fn(), fetchSharedResearchRecords: vi.fn(), load: vi.fn() }));
vi.mock('../../services/fantasyTimesClient', () => ({ fetchFeed: svc.fetchFeed }));
vi.mock('../../services/sharedResearchRecords', () => ({ fetchSharedResearchRecords: svc.fetchSharedResearchRecords }));
vi.mock('./hub/loadSharedResearch', () => ({ loadSharedResearch: svc.load }));
const huddle = vi.hoisted(() => ({
  fetchHuddleToday: vi.fn(), confirmHuddlePlan: vi.fn(), skipHuddlePlan: vi.fn(),
  issueHuddlePlayback: vi.fn(), sendHuddleEvent: vi.fn(async () => ({ ok: true })), fetchHuddleHistory: vi.fn(async () => []),
}));
vi.mock('../../services/huddleService', () => huddle);
const net = vi.hoisted(() => ({ answer: null }));
vi.mock('../../utils/fetchWithAuth', () => ({
  fetchWithAuth: async (url) => {
    if (String(url) !== '/api/practice-field/book') return { ok: false, status: 404, json: async () => ({ error: 'not_found' }) };
    return { ok: net.answer.status >= 200 && net.answer.status < 300, status: net.answer.status, json: async () => net.answer.body };
  },
}));

import CommandCenterHub from './CommandCenterHub';
import { HUB_COPY as COPY, PORTFOLIO_HUB_COPY as BOOK_COPY, ARMORY_COPY } from './hub/hubCopy';
import { LOADOUT_COPY } from '../../constants/loadoutCopy';
import { buildBookView } from '../../../api/_utils/practiceField/bookView.js';
import { hubSceneInput } from '../../../api/_utils/practiceField/__testsupport__/bookViewScenesHub.js';
import { byRole, click, injectTokens, installFakeLayout, mount, mountFakeBottomNav, press } from './__fixtures__/hubTestKit';
import useIdeaBook from '../PracticeField/useIdeaBook';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// Fri Nov 27 2026, 9:00 AM ET: before the open, the day's Huddle ready (CommandCenterHub.bookLayoutHuddle.jsdom.test.jsx).
const NOW = Date.UTC(2026, 10, 27, 14, 0);
const UID = 'uid-A';
const HOUR = 3600 * 1000;
const iso = (ms) => new Date(ms).toISOString();
const viewOf = (scene) => JSON.parse(JSON.stringify(buildBookView(hubSceneInput(scene))));
const HUDDLE = {
  etDate: '2026-11-27', status: 'ready', session: { etDate: '2026-11-27', openMs: Date.UTC(2026, 10, 27, 14, 30), closeMs: Date.UTC(2026, 10, 27, 21, 0) },
  audio: null, script: { beats: [{ id: 'tape', text: 'The tape was firm.', source: 'model' }] }, cards: [], evidence: [], names: [],
  plan: { status: 'proposed', revision: 'r1', current: { stances: [{ kind: 'HOLD', ticker: 'AAA' }], lines: [] }, confirmations: [], battles: [], eventLabels: {} },
};
const STORIES = [{ id: 'st_1', type: 'market_mover', headline: 'Switchgear makers jump', subheadline: 'Lead times set the pace.', reporterName: 'Alex', reporterBeat: 'Stock Spotlight', publishedAt: iso(NOW - HOUR), expiresAt: iso(NOW + 5 * HOUR), status: 'published' }];
const READY = Object.freeze({ ready: true, target: 'filmRoom', availability: 'ready' });
const done = (n) => {
  const completed = Date.UTC(2026, 10, 26 - n, 20, 5);
  return {
    id: `done_${String(n).padStart(2, '0')}`, ownerId: UID, agentId: `casual-agent-${UID}`, status: 'completed',
    activatedAt: iso(completed - 6 * HOUR), completedAt: iso(completed),
    scoreState: { currentScore: 10 + n, opponentScore: 5, lastScoredAt: iso(completed - 120000) }, statusFeed: [{ action: 'battle_complete' }],
  };
};
/** Eight finished games: more than either shell's activity limit (3 and 5), so "All activity" is drawn, and a Game history row. */
const EIGHT = [1, 2, 3, 4, 5, 6, 7, 8].map(done);
const windowOf = (battles = []) => ({
  battles, status: 'ready', error: null, ownerUid: UID, ownerEpoch: 2, lastSuccessfulAt: NOW - 60000, generation: 1,
  reviews: Object.fromEntries(battles.map((b) => [b.id, { state: 'ready', result: READY, nextAt: null }])), checking: false, refreshing: false,
  nextAttemptAt: null, carried: false, refresh: vi.fn(),
});
const hubOf = () => ({ activeBattles: [], activePoll: { epoch: 2, status: 'ready', ownerUid: UID, ownerEpoch: 2, lastSuccessfulAt: NOW - 30000, error: null, refreshing: false }, refreshActiveBattles: vi.fn(), openGame: vi.fn(), openFilmRoom: vi.fn(), onOpenForge: vi.fn(), setScreen: vi.fn() });

let layout;
let removeTokens;
let removeNav;
let mounted = [];
let errorSpy;
beforeAll(() => { removeTokens = injectTokens(); });
afterAll(() => { removeTokens(); });
/** The idea book's hook keeps its last good answer for the owner across mounts: each row starts from none. */
function ClearLastGood() { useIdeaBook({ enabled: true }); return null; }
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  sessionStorage.clear();
  forms.live.clear();
  r.agent = { status: 'ready', agent: { id: 'agent-a', ownerId: UID, name: 'Atlas', archetype: 'degen', stats: { gamesPlayed: 3 } }, ownerUid: UID, ownerEpoch: 2, readError: null, retry: vi.fn() };
  r.window = windowOf(EIGHT);
  svc.fetchFeed.mockReset().mockResolvedValue(STORIES);
  svc.fetchSharedResearchRecords.mockReset().mockResolvedValue([]);
  svc.load.mockReset().mockResolvedValue({ default: () => <div data-stub-research-body=""><button type="button">inside</button></div> });
  huddle.fetchHuddleToday.mockResolvedValue({ asOf: iso(NOW), huddle: HUDDLE });
  huddle.fetchHuddleHistory.mockResolvedValue([]);
  net.answer = { status: 404, body: { error: 'not_found' } };
  const clear = mount(<ClearLastGood />);
  await act(async () => { for (let i = 0; i < 8; i += 1) await Promise.resolve(); });
  clear.unmount();
  net.answer = { status: 200, body: { book: viewOf('history') } };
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
  vi.clearAllMocks();
  vi.useRealTimers();
});

const flush = () => act(async () => { for (let i = 0; i < 8; i += 1) await Promise.resolve(); });
async function render(where) {
  layout.state.hubWidth = where === 'mobile' ? 390 : 1216;
  const x = mount(<CommandCenterHub site={where} hub={hubOf()} />);
  mounted.push(x);
  await flush();
  await flush();
  return x;
}
const propsOf = (form) => form.history.at(-1);
const all = () => [...forms.live.values()];
/** The agent's figure: today's hero figure (HubAgentForm), the one probe with a response part. */
const agentFigure = () => all().find((f) => 'responsePart' in propsOf(f)) ?? null;
/** The archetype's figure: the band's other figure, wearing the book's archetype. */
const archetypeFigure = () => all().find((f) => !('responsePart' in propsOf(f)) && propsOf(f).label && propsOf(f).label.includes(' in its armor')) ?? null;
const paused = () => [propsOf(agentFigure()).paused, propsOf(archetypeFigure()).paused];
const dialogs = () => [...document.querySelectorAll('[role="dialog"]')];
const dialogNamed = (name) => dialogs().find((d) => d.getAttribute('aria-label') === name) ?? null;
/** A sheet named by its title (the Loadout's own sheets take their name from aria-labelledby). */
const dialogTitled = (title) => dialogs().find((d) => document.getElementById(d.getAttribute('aria-labelledby'))?.textContent === title) ?? null;
const panel = () => document.querySelector('[data-hub-book-panel]');
const ideas = () => panel().querySelector('[data-hub-book-ideas]');
async function tap(el) {
  expect(el).toBeTruthy();
  click(el);
  await flush();
}
async function openTab(label) {
  await tap([...document.querySelectorAll('[data-hub-book-tabs] [role="tab"]')].find((t) => t.textContent === label));
}
const loadoutOpener = (where) => (where === 'mobile'
  ? byRole(document.querySelector('[data-hub-strip]'), 'button', /Open loadout$/)[0]
  : byRole(document.querySelector('[data-hub-slot="deploy"]'), 'button', LOADOUT_COPY.openCard)[0]);

/** Open the Loadout sheet, then one of its own sheets by its control's name. */
const fromLoadout = (name) => async (where) => {
  await tap(loadoutOpener(where));
  await tap(byRole(dialogNamed(BOOK_COPY.loadoutSheet), 'button', name)[0]);
};

/**
 * Every sheet the book layout opens (the Scouting Board's rows are the ceremony suite's): how a player opens it on either shell, and
 * the sheet that is then open. The armory, the record, the book and the traits sheet open from the Loadout sheet and close back onto
 * it (PH-52).
 */
const SHEETS = {
  'the agent\'s sheet': { open: () => tap(document.querySelector('[data-hub-band-open="agent"]')), sheet: () => dialogNamed(BOOK_COPY.agentSheet.title) },
  'the archetype\'s sheet': { open: () => tap(document.querySelector('[data-hub-band-open="archetype"]')), sheet: () => dialogNamed(BOOK_COPY.archetypeSheet.title) },
  'the Loadout sheet': { open: (where) => tap(loadoutOpener(where)), sheet: () => dialogNamed(BOOK_COPY.loadoutSheet) },
  'the armory': { open: fromLoadout(LOADOUT_COPY.changeArmor(LOADOUT_COPY.games.baggerbomb)), sheet: () => dialogNamed(ARMORY_COPY.title), overLoadout: true },
  'the agent\'s record': { open: fromLoadout(COPY.loadout.recordLabel('Atlas')), sheet: () => dialogTitled('Atlas'), overLoadout: true },
  'the book picker': { open: fromLoadout(LOADOUT_COPY.changeBook(LOADOUT_COPY.games.baggerbomb)), sheet: () => dialogTitled(LOADOUT_COPY.bookTitle(LOADOUT_COPY.games.baggerbomb)), overLoadout: true },
  'the traits sheet': { open: fromLoadout(COPY.loadout.changeAdjustments), sheet: () => dialogTitled('Traits'), overLoadout: true },
  'a finished idea\'s result': {
    open: async () => {
      await openTab('Ideas');
      await tap([...ideas().querySelectorAll('[data-hub-book-history] button')][1]);
    },
    sheet: () => dialogNamed(BOOK_COPY.result.label),
  },
  'Game history': { open: () => tap(byRole(panel(), 'button', COPY.history.rowLabel(EIGHT.length))[0]), sheet: () => dialogNamed(COPY.history.label) },
  'All activity': { open: () => tap(byRole(panel(), 'button', /^All activity/)[0]), sheet: () => dialogNamed(COPY.activity.sheetLabel) },
  'the research sheet': {
    open: async () => {
      await openTab('Ideas');
      await tap(byRole(ideas(), 'button', COPY.research.door.work)[0]);
    },
    sheet: () => dialogNamed(COPY.research.workLabel),
  },
  'the Huddle sheet': { open: () => tap(document.querySelector('[data-hub-huddle-chip] button')), sheet: () => dialogs().find((d) => d.textContent.includes('The tape was firm.')) ?? null },
};
const ROWS = ['mobile', 'desktop'].flatMap((where) => Object.keys(SHEETS).map((name) => [where, name]));

describe('in the book layout both band figures pause behind any sheet, and move again once it closes (Amendment I PH-96)', () => {
  it.each(ROWS)('%s: behind %s both figures pause; they move again once the last sheet closes', async (where, name) => {
    await render(where);
    expect(document.querySelector('[data-hub-layout]')?.getAttribute('data-hub-layout')).toBe('book');
    const a = agentFigure();
    const x = archetypeFigure();
    expect([propsOf(a).rate, propsOf(x).rate]).toEqual(['live', 'live']);
    expect(dialogs()).toHaveLength(0);
    expect(paused()).toEqual([false, false]);
    await SHEETS[name].open(where);
    const opened = SHEETS[name].sheet();
    expect(opened).toBeTruthy();
    // The same two figures, held: neither remounts behind the sheet.
    expect([agentFigure(), archetypeFigure()]).toEqual([a, x]);
    expect(paused()).toEqual([true, true]);
    if (name === 'the armory') {
      // The armory's own centre figure stays live: behind it, one live figure, and it is neither of the band's.
      const live = all().filter((f) => propsOf(f).rate !== 'still' && !propsOf(f).paused);
      expect(live).toHaveLength(1);
      expect([a, x]).not.toContain(live[0]);
    }
    // Close the sheet. One opened over the Loadout sheet closes back onto it (PH-52), and the figures stay paused until that closes too.
    press(opened, 'Escape');
    await flush();
    if (SHEETS[name].overLoadout) {
      const loadout = dialogNamed(BOOK_COPY.loadoutSheet);
      expect(loadout).toBeTruthy();
      expect(loadout.closest('[inert]')).toBeNull();
      expect(paused()).toEqual([true, true]);
      press(loadout, 'Escape');
      await flush();
    }
    // No sheet is left open. The one just closed may still be in its exit, which jsdom never finishes (it runs no animation frame).
    expect(dialogs().filter((d) => d !== opened)).toHaveLength(0);
    expect(paused()).toEqual([false, false]);
  });
});

describe('a player with no book keeps today\'s pause: the hero moves behind Game history (slice 1\'s parity)', () => {
  it.each(['mobile', 'desktop'])('%s: no book; Game history open over today\'s hub, the hero is not paused', async (where) => {
    net.answer = { status: 404, body: { error: 'not_found' } };
    await render(where);
    expect(document.querySelector('[data-hub-layout]')?.getAttribute('data-hub-layout') ?? null).not.toBe('book');
    expect(propsOf(agentFigure()).paused).toBe(false);
    await tap(where === 'mobile' ? byRole(document.querySelector('[data-hub="shell"]'), 'button', COPY.history.rowLabel(EIGHT.length))[0] : byRole(document.querySelector('[data-hub-slot="games"]'), 'button', COPY.games.history)[0]);
    expect(dialogNamed(COPY.history.label)).toBeTruthy();
    expect(propsOf(agentFigure()).paused).toBe(false);
  });
});
