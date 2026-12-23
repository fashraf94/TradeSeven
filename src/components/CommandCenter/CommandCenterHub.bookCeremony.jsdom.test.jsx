// @vitest-environment jsdom
//
// src/components/CommandCenter/CommandCenterHub.bookCeremony.jsdom.test.jsx
//
// The portfolio hub's slice 2, connected: in the book layout both of the band's figures pause while App's deploy ceremony covers
// the page, as today's hero does (R-S7-5). Amendment C's PH-40 adds the armory's sheet to that pause; it never takes the ceremony's
// place. The hub sits inside App's deploy provider and a real hub-started deployment runs by the hold, the way
// CommandCenterHub.s7.jsdom.test.jsx drives it (review S2T: a band whose pause left the ceremony out passed every other row).

import React, { Component, act } from 'react';
import { MotionGlobalConfig } from 'framer-motion';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({ authListeners: [], deploy: null, posts: [], ceremony: true, verify: null, forms: new Map(), next: 0, book: null }));

vi.mock('../../config/commandCenterPortfolioFlags', () => ({ COMMAND_CENTER_PORTFOLIO_HUB_ENABLED: true }));
vi.mock('../../config/practiceFieldScreenFlags', () => ({ PRACTICE_FIELD_SCREEN_ENABLED: true }));
vi.mock('../../config/sharedResearchFlags', () => ({ SHARED_RESEARCH_MODE: 'off', SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']), SHARED_RESEARCH_FORM_MODE: 'off' }));
vi.mock('../../services/hypothesisVersionService', () => ({ listHypothesisVersions: async () => ({ watchlistId: 'wl-1', currentVersion: 0, versions: [], research: [] }) }));
vi.mock('../../utils/fetchWithAuth', () => ({
  fetchWithAuth: async (url) => {
    if (String(url) !== '/api/practice-field/book') return { ok: false, status: 404, json: async () => ({ error: 'not_found' }) };
    return { ok: true, status: 200, json: async () => ({ book: h.book }) };
  },
}));
vi.mock('../../services/leagueLockService', () => ({ subscribeLeagueLock: (uid, onLock) => { onLock({ locked: false, groupId: null, status: null, endsAtMs: null }); return () => {}; } }));
vi.mock('firebase/auth', () => ({ onAuthStateChanged: (_auth, cb) => { h.authListeners.push(cb); return () => {}; } }));
vi.mock('../../firebase/config', () => ({ db: {}, auth: {}, default: {} }));
vi.mock('../../hooks/useDailyRegimeBrief', () => ({
  default: function useDailyRegimeBrief() {
    return { dailyBrief: null, forDate: null, generatedAt: null, isStale: false, loading: true, error: null, refetch: () => {} };
  },
}));
vi.mock('../../contexts/UserContext', () => ({ useUser: () => ({ user: { displayName: 'Flash', username: 'flash' } }) }));
vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal()), useReducedMotion: () => false }));
// Each figure is a probe that records its props and reports itself live, as the real form does once its engine runs.
vi.mock('../AgentForm/AgentForm', () => ({
  default: class AgentFormProbe extends Component {
    constructor(props) { super(props); this.id = ++h.next; }
    componentDidMount() { h.forms.set(this.id, this); this.props.onStatus?.('live'); }
    componentWillUnmount() { h.forms.delete(this.id); }
    render() { return null; }
  },
}));
vi.mock('../../hooks/useAgent', () => ({
  default: (uid, options) => ({
    status: uid ? 'ready' : 'loading',
    agent: uid ? { id: `agent-${uid}`, ownerId: uid, name: 'Atlas', archetype: 'degen', stats: { gamesPlayed: 3, wins: 1, losses: 0 } } : null,
    ownerUid: uid ?? null,
    ownerEpoch: options?.ownerEpoch ?? null,
    readError: null,
    retry: () => {},
    activeDirectives: [],
  }),
}));
vi.mock('./hub/useHubCompletedBattles', async () => {
  const { readAuthIdentity } = await import('../../services/authIdentity');
  return {
    default: () => {
      const id = readAuthIdentity();
      return {
        battles: [], status: 'ready', error: null, ownerUid: id.uid, ownerEpoch: id.authEpoch, lastSuccessfulAt: Date.now(), generation: 1,
        reviews: {}, checking: false, refreshing: false, nextAttemptAt: null, refresh: () => {},
      };
    },
  };
});
vi.mock('../../utils/marketSchedule', () => ({ getMarketState: () => ({ state: 'OPEN', isOpen: true }) }));
vi.mock('../../services/forgeWatchlistService', () => ({ listWatchlists: async () => [] }));
vi.mock('../../services/agentDeploy', () => ({ deployAgent: (...args) => h.deploy(...args) }));
vi.mock('../../services/dueIdeaCheck', () => ({ checkDueIdea: async () => null }));
vi.mock('../../services/agentBattleVerify', () => ({ findActiveBattleForAgent: (...args) => h.verify(...args) }));
vi.mock('../../services/ownedBattleRead', () => ({ readOwnedBattle: async () => null }));
vi.mock('../../hooks/useDeployTargetProgress', () => ({ default: () => ({ deployProgress: null, lastDeployedAt: null, lastDecision: null, targetKnown: false }) }));
// The ceremony as the real one mounts it (DeployCeremony.jsx): a portal on <body> with the class the provider finds it by
// (DeployAttemptContext.jsx OVERLAY_ROOT_CLASS), so the page goes inert under it and a sheet's owed focus is handed back when it closes.
vi.mock('../Dashboard/deployCeremony/DeployCeremony', async () => {
  const { createPortal } = await import('react-dom');
  return { default: (props) => createPortal(<div className="deploy-ceremony-overlay" data-ceremony={props.attemptId} />, document.body) };
});
// Slice 4 (review S4W-1): the shipped Scouting Board as a stub with its own Deploy, which is the hub's tap through the provider's
// admission (CommandCenterHub.jsx ScoutingBoard), closing on success as the real sheet does.
vi.mock('../Dashboard/ScoutingBoardSheet', () => ({
  default: (p) => (p.open ? <div data-board="" role="dialog" aria-label="Scouting Board"><button type="button" data-board-deploy="" disabled={p.deployDisabled || p.deploying} onClick={async () => { const r = await p.onDeploy?.(); if (r?.success) p.onClose?.(); }}>Deploy</button><button type="button" data-board-close="" onClick={() => p.onClose?.()}>Close</button></div> : null),
}));
vi.mock('../../config/featureFlags', async (importOriginal) => ({
  ...(await importOriginal()),
  isDeploySkyCouplingOn: () => true,
  isDeployCeremonyOn: () => h.ceremony,
}));

import CommandCenterHub from './CommandCenterHub';
import { DeployAttemptProvider, useDeployAttempt } from '../../contexts/DeployAttemptContext';
import { resetAuthIdentityForTests } from '../../services/authIdentity';
import { __resetHoldClaim } from '../../hooks/holdClaim';
import { HUB_COPY as COPY } from './hub/hubCopy';
import { LOADOUT_COPY } from '../../constants/loadoutCopy';
import { buildBookView } from '../../../api/_utils/practiceField/bookView.js';
import { hubSceneInput } from '../../../api/_utils/practiceField/__testsupport__/bookViewScenesHub.js';
import { byRole, injectTokens, installFakeLayout, mount, mountFakeBottomNav, press } from './__fixtures__/hubTestKit';
import { installFakeCanvas } from './__fixtures__/shadowCanvasKit';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const T0 = Date.UTC(2026, 10, 27, 15, 0);
let layout;
let removeTokens;
let removeNav;
let kit;
let mounted = [];

beforeAll(() => { removeTokens = injectTokens(); });
afterAll(() => { removeTokens(); });
beforeEach(() => {
  resetAuthIdentityForTests();
  __resetHoldClaim();
  h.authListeners = [];
  h.posts = [];
  h.ceremony = true;
  h.forms.clear();
  h.book = JSON.parse(JSON.stringify(buildBookView(hubSceneInput('sample'))));
  h.verify = vi.fn(async () => ({ found: false, battle: null }));
  h.deploy = vi.fn((agentId, onCreate, onTarget) => {
    let answer;
    const promise = new Promise((resolve) => { answer = resolve; });
    h.posts.push({ agentId, answer });
    onTarget?.(agentId);
    return promise;
  });
  layout = installFakeLayout();
  removeNav = mountFakeBottomNav();
  kit = installFakeCanvas();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  for (const m of mounted) m.unmount();
  mounted = [];
  removeNav();
  layout.restore();
  kit.restore();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const probe = { current: null };
function Probe() { probe.current = useDeployAttempt(); return null; }
const hubOf = () => ({
  activeBattles: [],
  activePoll: { epoch: 1, status: 'ready', ownerUid: 'uid-A', ownerEpoch: 1, lastSuccessfulAt: T0 - 30000, error: null, refreshing: false },
  refreshActiveBattles: vi.fn(async () => true),
  openGame: vi.fn(),
  openFilmRoom: vi.fn(),
  setScreen: vi.fn(),
  onOpenForge: vi.fn(),
});
const flush = async () => { await act(async () => { for (let i = 0; i < 8; i += 1) await Promise.resolve(); }); };
const advance = async (ms) => { await act(async () => { vi.advanceTimersByTime(ms); }); };
const signIn = (uid) => act(() => { for (const cb of [...h.authListeners]) cb(uid ? { uid } : null); });

function renderConnected(site) {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
  vi.setSystemTime(T0);
  vi.spyOn(performance, 'now').mockImplementation(() => kit.state.now);
  layout.state.hubWidth = site === 'mobile' ? 390 : 1216;
  const hub = hubOf();
  const m = mount(
    <DeployAttemptProvider hubEnabled userName="flash" onCreateAgentBattle={vi.fn()} onEnterBattle={vi.fn()} onOpenBattle={vi.fn()} refreshActiveBattles={hub.refreshActiveBattles} clearCeremonyStash={vi.fn()}>
      <CommandCenterHub site={site} hub={hub} />
      <Probe />
    </DeployAttemptProvider>,
  );
  mounted.push(m);
  signIn('uid-A');
}
const card = () => document.querySelector('[data-hub-deploy]:not([data-hub-deploy-card="phone"])');
const strip = () => document.querySelector('[data-hub-strip]');
const pointer = (el, type) => { const e = new Event(type, { bubbles: true, cancelable: true }); Object.defineProperty(e, 'pointerId', { value: 1 }); el.dispatchEvent(e); };
const holdIn = (scope) => byRole(scope, 'button', COPY.deploy.holdLabel)[0] ?? scope.querySelector('button[aria-label]');
/** A real hub-started deployment, by the hold the player uses: press, the 1.3 s charge, the locked beat, the request out. */
async function deployViaHold(scope) {
  act(() => { pointer(holdIn(scope()), 'pointerdown'); });
  kit.tick(650);
  kit.tick(650);
  await advance(450);
  await flush();
}
const closeCeremony = () => act(() => { probe.current.api.dismiss(); });

const forms = () => [...h.forms.values()];
/** The agent's figure: today's hero figure (HubAgentForm), the one probe with a response part. */
const agentFigure = () => forms().find((f) => 'responsePart' in f.props) ?? null;
/** The archetype's figure: the band's other figure, wearing the book's archetype. */
const archetypeFigure = () => forms().find((f) => !('responsePart' in f.props) && f.props.archetype === 'momentum_chaser') ?? null;
const pausedNow = () => [agentFigure().props.paused, archetypeFigure().props.paused];

describe('the hold in the book layout: its phases in the band\'s live region, and no percentage there (review S2W-3)', () => {
  it.each([['mobile', strip], ['desktop', card]])('%s: mid-charge the band\'s live region says the hold\'s phase and holds no percentage', async (site, from) => {
    h.ceremony = false;
    renderConnected(site);
    for (let i = 0; i < 6; i += 1) await flush();
    expect(document.querySelector('[data-hub-layout]').getAttribute('data-hub-layout')).toBe('book');
    act(() => { pointer(holdIn(from()), 'pointerdown'); });
    kit.tick(650);
    await flush();
    // Half the 1.3 s charge: the phase is in the one live region, off screen in the band; its percentage is drawn beside a visible
    // line only, and the band has none (the hold control draws its own fill).
    const live = document.querySelector('[data-hub-band-live]');
    expect(live.textContent).toContain(COPY.shadow.statusHolding);
    expect(live.querySelector('[data-hub-hold-percent]')).toBeNull();
  });
});

// The portfolio hub's slice 4 (the Fable review's S3F-10): the phone's Loadout sheet holds the Deploy card (the Loadout tab drew it first),
// and the deploy selector admits a Retry with a sheet open, by design (hub/selectors/deployState.js: Retry lives in the ceremony's
// overlay). Without a fix, the Retry's new attempt raised the ceremony over the still-open Loadout sheet, and the sheet was still there,
// open, once the ceremony closed (found by this row with BookLayout.jsx's retryClosing taken out). So the sheet closes as the Retry starts.
describe('S3F-10: a Retry started from the Deploy card inside the phone\'s Loadout sheet', () => {
  const IN_PROGRESS = { outcome: 'refused', success: false, postIssued: true, httpStatus: 429, status: 429, error: 'Deploy already in progress', reason: 'in_progress' };
  const loadoutSheet = () => [...document.querySelectorAll('[role="dialog"]')].find((d) => d.getAttribute('aria-label') === 'Loadout') ?? null;
  it('mobile: the sheet closes as the Retry starts, the deploy starts again under the ceremony, and no sheet is left once the ceremony closes', async () => {
    renderConnected('mobile');
    for (let i = 0; i < 6; i += 1) await flush();
    expect(document.querySelector('[data-hub-layout]').getAttribute('data-hub-layout')).toBe('book');
    // A refusal the ceremony does not show (the first deploy runs with the ceremony off): the strip and the phone's Deploy card offer
    // Retry. The Retry's own attempt then runs with the ceremony on.
    h.ceremony = false;
    await deployViaHold(strip);
    h.posts[0].answer(IN_PROGRESS);
    await flush();
    expect(strip().getAttribute('data-hub-strip')).toBe('failed');
    h.ceremony = true;
    act(() => { byRole(strip(), 'button', /Open loadout$/)[0].click(); });
    await flush();
    const sheet = loadoutSheet();
    expect(sheet).not.toBeNull();
    const retry = byRole(sheet, 'button', COPY.deploy.retry)[0];
    expect(retry, 'the sheet\'s Deploy card offers Retry').toBeTruthy();
    act(() => { retry.click(); });
    await flush();
    expect(h.deploy).toHaveBeenCalledTimes(2);
    expect(probe.current.snapshot.overlayOpen).toBe(true);
    expect(loadoutSheet(), 'the Loadout sheet closed as the Retry started').toBeNull();
    closeCeremony();
    await flush();
    expect(loadoutSheet()).toBeNull();
  });

  // Review S4W-1: the board, opened from the phone Loadout sheet's Deploy card, takes the sheet's place (its Deploy is admitted only while
  // it is the hub's one overlay), so its Deploy deploys; and no Loadout sheet is left under the ceremony (S3F-10).
  it('mobile: the Scouting Board, opened from the Loadout sheet, takes its place, and its Deploy deploys with no Loadout sheet left under the ceremony', async () => {
    renderConnected('mobile');
    for (let i = 0; i < 6; i += 1) await flush();
    act(() => { byRole(strip(), 'button', /Open loadout$/)[0].click(); });
    await flush();
    act(() => { byRole(loadoutSheet(), 'button', COPY.deploy.scoutingBoard)[0].click(); });
    await flush();
    expect(loadoutSheet(), 'the board takes the Loadout sheet\'s place').toBeNull();
    const deployButton = document.querySelector('[data-board-deploy]');
    expect(deployButton.disabled).toBe(false);
    await act(async () => { deployButton.click(); });
    await flush();
    expect(h.deploy).toHaveBeenCalledTimes(1);
    expect(loadoutSheet()).toBeNull();
  });

  // Review S4R-3 (the battery's M36, refuted as equivalent once the board replaced the Loadout): after a sheet opened over the Loadout
  // closes back onto it, the hub's opener is the Loadout's own again, so the board that then takes the Loadout's place, and its deploy
  // under the ceremony, give focus back to the strip's button that opened the Loadout.
  async function overAndBack(kind) {
    const loadout = loadoutSheet();
    const control = kind === 'armory'
      ? byRole(loadout, 'button', LOADOUT_COPY.changeArmor(LOADOUT_COPY.games.baggerbomb))[0]
      : [...loadout.querySelectorAll('button')].find((b) => b.textContent === COPY.loadout.openRecord);
    act(() => { control.click(); });
    await flush();
    const top = [...document.querySelectorAll('[role="dialog"]')].filter((d) => d !== loadout);
    expect(top.length, `the ${kind} over the Loadout`).toBeGreaterThan(0);
    if (kind === 'armory') press(top[top.length - 1], 'Escape');
    else act(() => { top.flatMap((d) => [...d.querySelectorAll('button')]).find((b) => /close/i.test(b.getAttribute('aria-label') ?? b.textContent)).click(); });
    await flush();
    expect(loadoutSheet(), 'back on the Loadout sheet').toBe(loadout);
  }
  it.each(['armory', 'record'])('mobile: after the %s over the Loadout closes, the board\'s deploy and the ceremony give focus back to the strip\'s Loadout button', async (kind) => {
    // The board's own exit and the ceremony's entrance run to their end at once, as a browser's do before the owed focus is handed back.
    MotionGlobalConfig.skipAnimations = true;
    renderConnected('mobile');
    for (let i = 0; i < 6; i += 1) await flush();
    const opener = () => byRole(strip(), 'button', /Open loadout$/)[0];
    act(() => { opener().focus(); opener().click(); });
    await flush();
    await overAndBack(kind);
    act(() => { byRole(loadoutSheet(), 'button', COPY.deploy.scoutingBoard)[0].click(); });
    await flush();
    expect(loadoutSheet()).toBeNull();
    const deployButton = document.querySelector('[data-board-deploy]');
    await act(async () => { deployButton.focus(); deployButton.click(); });
    await flush();
    act(() => { kit.tick(16); });
    await act(async () => { h.posts[0].answer({ outcome: 'created', success: true, agentBattleId: 'battle-new' }); });
    await flush();
    await flush();
    closeCeremony();
    await flush();
    await flush();
    MotionGlobalConfig.skipAnimations = false;
    expect(h.deploy).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(opener());
  });

  // The board taking the Loadout's place (review S4W-1) means its close does not return to the Loadout (PH-52's letter; report Q-2).
  it('mobile: the board closed without deploying gives focus back to the strip\'s Loadout button; the Loadout sheet does not come back', async () => {
    renderConnected('mobile');
    for (let i = 0; i < 6; i += 1) await flush();
    const opener = () => byRole(strip(), 'button', /Open loadout$/)[0];
    act(() => { opener().click(); });
    await flush();
    act(() => { byRole(loadoutSheet(), 'button', COPY.deploy.scoutingBoard)[0].click(); });
    await flush();
    act(() => { document.querySelector('[data-board-close]').click(); });
    await flush();
    expect(loadoutSheet()).toBeNull();
    expect(document.activeElement).toBe(opener());
  });

  it('the control: the sheet\'s other actions leave it open (Dismiss acknowledges the refusal, and nothing deploys)', async () => {
    renderConnected('mobile');
    for (let i = 0; i < 6; i += 1) await flush();
    h.ceremony = false;
    await deployViaHold(strip);
    h.posts[0].answer(IN_PROGRESS);
    await flush();
    expect(strip().getAttribute('data-hub-strip')).toBe('failed');
    act(() => { byRole(strip(), 'button', /Open loadout$/)[0].click(); });
    await flush();
    act(() => { byRole(loadoutSheet(), 'button', COPY.deploy.dismiss)[0].click(); });
    await flush();
    expect(loadoutSheet()).not.toBeNull();
    expect(h.deploy).toHaveBeenCalledTimes(1);
  });
});

describe('the book layout behind the deploy ceremony: both band figures pause (R-S7-5, PH-40)', () => {
  it.each([['mobile', strip], ['desktop', card]])('%s: both figures run at rest, pause while the ceremony covers the page, and run again once it closes', async (site, from) => {
    renderConnected(site);
    for (let i = 0; i < 6; i += 1) await flush();
    expect(document.querySelector('[data-hub-layout]').getAttribute('data-hub-layout')).toBe('book');
    expect(document.querySelector('[data-hub-band-name="archetype"]')).not.toBeNull();
    expect(agentFigure()).not.toBeNull();
    expect(archetypeFigure()).not.toBeNull();
    expect(pausedNow()).toEqual([false, false]);
    // Amendment H PH-87: the pulse holds where the figures do — here, behind the ceremony — and runs again after it.
    const pulse = () => document.querySelector('style[data-hub-band-pulse]');
    expect(pulse().getAttribute('data-hub-band-pulse')).not.toBe('paused');
    expect(pulse().textContent).not.toContain('animation-play-state: paused');
    await deployViaHold(from);
    expect(h.deploy).toHaveBeenCalledTimes(1);
    expect(probe.current.snapshot.overlayOpen).toBe(true);
    expect(pausedNow()).toEqual([true, true]);
    expect(pulse().getAttribute('data-hub-band-pulse')).toBe('paused');
    expect(pulse().textContent).not.toContain('animation-play-state: running');
    closeCeremony();
    await flush();
    expect(probe.current.snapshot.overlayOpen).toBe(false);
    expect(pausedNow()).toEqual([false, false]);
    expect(pulse().getAttribute('data-hub-band-pulse')).not.toBe('paused');
  });
});

// Amendment I PH-96: the Scouting Board is a sheet too, so both band figures pause behind it, as behind every other sheet the book layout
// opens (CommandCenterHub.bandPauseSheets.jsdom.test.jsx; the board's rows are here, since it needs the deploy provider this suite mounts).
describe('the book layout behind the Scouting Board: both band figures pause, and run again once it closes (Amendment I PH-96)', () => {
  it.each(['mobile', 'desktop'])('%s: both figures run at rest, pause while the board is open, and run again once it closes', async (site) => {
    renderConnected(site);
    for (let i = 0; i < 6; i += 1) await flush();
    expect(document.querySelector('[data-hub-layout]').getAttribute('data-hub-layout')).toBe('book');
    const [a, x] = [agentFigure(), archetypeFigure()];
    expect(pausedNow()).toEqual([false, false]);
    if (site === 'mobile') {
      // On the phone the board is opened from the Loadout sheet's Deploy card, and takes the sheet's place (review S4W-1).
      act(() => { byRole(strip(), 'button', /Open loadout$/)[0].click(); });
      await flush();
      const loadout = [...document.querySelectorAll('[role="dialog"]')].find((d) => d.getAttribute('aria-label') === 'Loadout');
      act(() => { byRole(loadout, 'button', COPY.deploy.scoutingBoard)[0].click(); });
    } else {
      act(() => { byRole(card(), 'button', COPY.deploy.scoutingBoard)[0].click(); });
    }
    await flush();
    expect(document.querySelector('[data-board]')).not.toBeNull();
    expect([agentFigure(), archetypeFigure()]).toEqual([a, x]);
    expect(pausedNow()).toEqual([true, true]);
    act(() => { document.querySelector('[data-board-close]').click(); });
    await flush();
    expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(0);
    expect(pausedNow()).toEqual([false, false]);
  });
});
