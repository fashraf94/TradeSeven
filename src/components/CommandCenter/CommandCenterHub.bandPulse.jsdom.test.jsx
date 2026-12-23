// @vitest-environment jsdom
//
// src/components/CommandCenter/CommandCenterHub.bandPulse.jsdom.test.jsx
//
// The portfolio hub's pulse slice (Amendment H, docs/specs/20261202_COMMAND_CENTER_PORTFOLIO_HUB_SPEC_V1_AMENDMENT_H.md), on the real hub
// in the book layout, with the band suite's seams (CommandCenterHub.bookBand.jsdom.test.jsx): the figures seen through a probe of the
// AgentForm wrapper, the book the server's own view of the B5 scenes, the market state the readers' one render-time read.
//   - PH-87: the pulse — its sheet, the two filaments and their ticks — while the market is open, the fainter beat otherwise, nothing under
//     reduced motion, held behind any sheet and wherever the figures pause, covering nothing a player reads (the pixels are checked in
//     headless Edge: the build report §7);
//   - PH-89: the archetype's phone mode, one setting: 'half' and 'live' draw its figure moving on the phone ('live' as shipped since
//     Amendment I PH-96), 'still' its still;
//   - PH-91: both chevrons, for every catalogue name, at every composition;
//   - PH-90: on the desktop a long name takes a smaller size, by its length; ST-4: the desktop's figures step down on a narrow desktop hub.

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
// The switch, mocked on with a getter (a row about the switch's on arm must survive the documented rollback: the build report §6).
vi.mock('../../config/commandCenterPortfolioFlags', () => ({ get COMMAND_CENTER_PORTFOLIO_HUB_ENABLED() { return true; } }));
vi.mock('../../config/practiceFieldScreenFlags', () => ({ PRACTICE_FIELD_SCREEN_ENABLED: true }));
vi.mock('../../config/sharedResearchFlags', () => ({ SHARED_RESEARCH_MODE: 'off', SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']), SHARED_RESEARCH_FORM_MODE: 'off' }));
const motion = vi.hoisted(() => ({ reduced: false }));
vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal()), useReducedMotion: () => motion.reduced }));
/** PH-89's one setting, as a row sets it (undefined: the shipped value). */
const phone = vi.hoisted(() => ({ mode: undefined }));
vi.mock('./hub/hubFlags', async (importOriginal) => {
  const real = await importOriginal();
  return { ...real, get BAND_ARCHETYPE_PHONE() { return phone.mode === undefined ? real.BAND_ARCHETYPE_PHONE : phone.mode; } };
});
vi.mock('../../contexts/UserContext', () => ({ useUser: () => ({ user: { displayName: 'Flash', username: 'flash' } }) }));
vi.mock('../../firebase/config', () => ({ db: {}, auth: {}, default: {} }));
vi.mock('firebase/auth', () => ({ getAuth: () => ({ currentUser: { getIdToken: async () => 'token' } }) }));
const r = vi.hoisted(() => ({ agent: null, window: null }));
vi.mock('../../services/authIdentity', () => ({ useAuthIdentity: () => ({ resolved: true, uid: 'uid-A', authEpoch: 2 }) }));
vi.mock('../../hooks/useAgent', () => ({ default: () => r.agent }));
vi.mock('./hub/useHubCompletedBattles', () => ({ default: () => r.window }));
/** The readers' one render-time market read (hub/useHubReaders.js), as a row sets it. */
const market = vi.hoisted(() => ({ read: { state: 'OPEN', isOpen: true } }));
vi.mock('../../utils/marketSchedule', () => ({ getMarketState: () => market.read }));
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
import { PORTFOLIO_HUB_COPY as BOOK_COPY, ARMORY_COPY, HUB_COPY as COPY } from './hub/hubCopy';
import { LOADOUT_COPY } from '../../constants/loadoutCopy';
import { buildBookView } from '../../../api/_utils/practiceField/bookView.js';
import { hubSceneInput } from '../../../api/_utils/practiceField/__testsupport__/bookViewScenesHub.js';
import { byRole, click, injectTokens, installFakeLayout, mount, mountFakeBottomNav, press } from './__fixtures__/hubTestKit';
import useIdeaBook from '../PracticeField/useIdeaBook';
import { BAND_PULSE_KEYFRAMES } from './BandPulse';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const NOW = Date.UTC(2026, 10, 27, 15, 0);
const UID = 'uid-A';
const agentReady = (name = 'Atlas') => ({ status: 'ready', agent: { id: 'agent-a', ownerId: UID, name, archetype: 'degen', stats: { gamesPlayed: 3 } }, ownerUid: UID, ownerEpoch: 2, readError: null, retry: vi.fn() });
const viewOf = (scene, opts) => JSON.parse(JSON.stringify(buildBookView(hubSceneInput(scene, opts))));
/** The sample day's view with the archetype the band names given another catalogue name (its figure stays momentum_chaser). */
const viewNamed = (name, opts) => { const v = viewOf('sample', opts); v.archetype.name = name; return v; };
const hubOf = () => ({ activeBattles: [], activePoll: { epoch: 2, status: 'ready', ownerUid: UID, ownerEpoch: 2, lastSuccessfulAt: NOW - 30000, error: null, refreshing: false }, refreshActiveBattles: vi.fn(), openGame: vi.fn(), openFilmRoom: vi.fn() });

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
  forms.live.clear();
  motion.reduced = false;
  phone.mode = undefined;
  market.read = { state: 'OPEN', isOpen: true };
  r.agent = agentReady();
  net.answer = { status: 404, body: { error: 'not_found' } };
  const clear = mount(<ClearLastGood />);
  await act(async () => { for (let i = 0; i < 8; i += 1) await Promise.resolve(); });
  clear.unmount();
  net.answer = { status: 200, body: { book: viewOf('sample') } };
  r.window = { battles: [], status: 'ready', error: null, ownerUid: UID, ownerEpoch: 2, lastSuccessfulAt: NOW - 60000, generation: 1, reviews: {}, checking: false, refreshing: false, nextAttemptAt: null, carried: false, refresh: vi.fn() };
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
/** The hub's own widths, as the band suite's: the phone at 390 (320 for its narrow shape); the desktop site's compositions. */
const WIDTH = Object.freeze({ mobile: 390, mobile320: 320, desktop: 1216, tablet: 900, stacked: 600 });
const ALL_SITES = ['mobile', 'mobile320', 'desktop', 'tablet', 'stacked'];
async function render(where, hubWidth = WIDTH[where]) {
  layout.state.hubWidth = hubWidth;
  const x = mount(<CommandCenterHub site={where.startsWith('mobile') ? 'mobile' : 'desktop'} hub={hubOf()} />);
  mounted.push(x);
  await flush();
  return x;
}
const book = () => document.querySelector('[data-hub-layout]')?.getAttribute('data-hub-layout');
const band = () => document.querySelector('[data-hub-stage]');
const sheet = () => band().querySelector('style[data-hub-band-pulse]');
const css = () => sheet().textContent;
const all = () => [...forms.live.values()];
const propsOf = (form) => form.history.at(-1);
const archetypeFigure = () => all().find((f) => !('responsePart' in propsOf(f)) && propsOf(f).label && propsOf(f).label.includes(' in its armor')) ?? null;
const nameBlock = (who) => band().querySelector(`[data-hub-band-name="${who}"]`);
const dialogNamed = (name) => [...document.querySelectorAll('[role="dialog"]')].find((d) => d.getAttribute('aria-label') === name) ?? null;
const PULSE_PARTS = '[data-hub-band-rail], [data-hub-band-tick]';
/** The properties a keyframes block sets, across all its offsets. */
function keyframeProperties(text, name) {
  const start = text.indexOf(`@keyframes ${name} {`);
  if (start < 0) return null;
  let depth = 0;
  let end = start;
  for (let i = text.indexOf('{', start); i < text.length; i += 1) {
    if (text[i] === '{') depth += 1;
    if (text[i] === '}') { depth -= 1; if (depth === 0) { end = i; break; } }
  }
  const body = text.slice(text.indexOf('{', start) + 1, end);
  return [...new Set([...body.matchAll(/([a-z-]+)\s*:/g)].map((m) => m[1]))].sort();
}

// ── PH-87: the pulse ─────────────────────────────────────────────────────────────────────────────────────────────────────────

describe('the pulse (Amendment H PH-87): the design\'s two side filaments, a beat from both agents, a halo behind each figure', () => {
  it.each(ALL_SITES)('%s: with the market open, the plain beat — its sheet, both filaments with their lights, and their ticks', async (where) => {
    await render(where);
    expect(book()).toBe('book');
    expect(sheet()).not.toBeNull();
    expect(sheet().getAttribute('data-hub-band-pulse')).toBe('open');
    // A beat from both agents: a halo behind each figure, a filament from each side, each with its light.
    expect([...band().querySelectorAll('[data-hub-band-rail]')].map((el) => el.getAttribute('data-hub-band-rail'))).toEqual(['agent', 'archetype']);
    for (const rail of band().querySelectorAll('[data-hub-band-rail]')) expect(rail.querySelectorAll('i')).toHaveLength(1);
    // The ticks join each filament to its figure, and off the desktop to the split bar too (the design's barTicks; the desktop's none).
    const ticks = [...band().querySelectorAll('[data-hub-band-tick]')].map((el) => el.getAttribute('data-hub-band-tick'));
    expect(ticks).toEqual(where === 'desktop' ? ['agent', 'archetype'] : ['agent', 'archetype', 'bar-agent', 'bar-archetype']);
    expect(css()).toContain(`::before, [data-hub-stage] [data-hub-band-figure-state]::before {`);
    // The design's plain beat, from both sides: the halo's light at the neutral strength (P3.neutral), the filament's at full paint.
    expect(css()).toContain('radial-gradient(circle, rgba(var(--ft-scrim-rgb), 0.6) 0%, rgba(var(--ft-scrim-rgb), 0) 68%)');
    expect(css()).toContain('rgba(var(--ft-scrim-rgb), 1) 45px');
    // One beat every 10 seconds, the first 0.9 s in; the light 0.2 s after the halo (the design's P3).
    expect(css()).toContain('animation: hubBandHalo 10000ms linear 900ms infinite; animation-play-state: running;');
    expect(css()).toContain('animation: hubBandLight 10000ms linear 1100ms infinite; animation-play-state: running;');
    // The filaments' place: 9 px past the band's edge off the desktop (5 px from the screen's edge), 14 px on it (the design's insets).
    expect(css()).toContain(where === 'desktop' ? 'left: calc(anchor(--hub-band left) - 15px)' : 'left: calc(anchor(--hub-band left) - 10px)');
    // Their foot: the page's on the desktop; on the phone shapes 10 px above the tab panel's foot (the review's B4: the phone's root scrolls).
    expect(css()).toContain(where === 'desktop' ? 'bottom: 0px;' : 'bottom: calc(anchor(--hub-band-foot bottom, 0px) + 10px);');
    expect(css().includes('[data-hub-book-panel] { anchor-name: --hub-band-foot; }')).toBe(where !== 'desktop');
  });

  it.each([
    ['closed', { state: 'CLOSED', isOpen: false }],
    ['after hours', { state: 'AFTER_HOURS', isOpen: false }],
    ['before the open', { state: 'PRE_MARKET', isOpen: false }],
    ['a holiday', { state: 'HOLIDAY', isOpen: false }],
    ['no read', null],
  ])('with the market %s, the fainter beat: the same beats, drawn at 0.3 of their strength', async (_, read) => {
    market.read = read;
    await render('mobile');
    expect(sheet().getAttribute('data-hub-band-pulse')).toBe('quiet');
    expect(css()).toContain('radial-gradient(circle, rgba(var(--ft-scrim-rgb), 0.18) 0%, rgba(var(--ft-scrim-rgb), 0) 68%)');
    expect(css()).toContain('rgba(var(--ft-scrim-rgb), 0.3) 45px');
    expect(css()).not.toContain('rgba(var(--ft-scrim-rgb), 0.6) 0%');
    // Still a beat every 10 seconds: only its strength changes.
    expect(css()).toContain('animation: hubBandHalo 10000ms linear 900ms infinite;');
  });

  it('the beat follows the market read of each render: open, then closed', async () => {
    await render('desktop');
    expect(sheet().getAttribute('data-hub-band-pulse')).toBe('open');
    market.read = { state: 'CLOSED', isOpen: false };
    // A render reads the market again (the hub's render-time read; the hub holds no clock tick): here, the renders of a sheet's open
    // and close.
    click(band().querySelector('[data-hub-band-open="agent"]'));
    await flush();
    press(document.querySelector('[role="dialog"]'), 'Escape');
    await flush();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(sheet().getAttribute('data-hub-band-pulse')).toBe('quiet');
  });

  it.each(ALL_SITES)('%s: no pulse at all for a player who asks for reduced motion — no sheet, no filament, no tick', async (where) => {
    motion.reduced = true;
    await render(where);
    expect(book()).toBe('book');
    expect(band().querySelector('style[data-hub-band-pulse]')).toBeNull();
    expect(band().querySelectorAll(PULSE_PARTS)).toHaveLength(0);
    // The band is otherwise the band.
    expect(nameBlock('agent')).not.toBeNull();
    expect(band().querySelector('style[data-hub-band-sheet]')).not.toBeNull();
  });

  it('the sheet stops itself too where the device asks for reduced motion (the media query, a second check)', async () => {
    await render('mobile');
    const media = css().slice(css().indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(media).toContain('[data-hub-band-rail] > i { animation: none; opacity: 0; }');
    expect(media).toContain('[data-hub-band-figure-state]::before');
  });

  it.each(['mobile', 'desktop'])('%s: held behind any sheet — the agent\'s, the archetype\'s — and running again once it closes', async (where) => {
    await render(where);
    for (const half of ['agent', 'archetype']) {
      expect(sheet().getAttribute('data-hub-band-pulse'), half).toBe('open');
      click(band().querySelector(`[data-hub-band-open="${half}"]`));
      await flush();
      const dialog = document.querySelector('[role="dialog"]');
      expect(dialog, half).not.toBeNull();
      expect(sheet().getAttribute('data-hub-band-pulse'), half).toBe('paused');
      expect(css(), half).toContain('animation-play-state: paused;');
      expect(css(), half).not.toContain('animation-play-state: running;');
      press(dialog, 'Escape');
      await flush();
      expect(document.querySelector('[role="dialog"]'), half).toBeNull();
      expect(sheet().getAttribute('data-hub-band-pulse'), half).toBe('open');
    }
  });

  it('mobile: held behind the armory\'s sheet too, where the figures pause (the state the figures already pause on)', async () => {
    await render('mobile');
    click(byRole(document.querySelector('[data-hub-strip]'), 'button', /Open loadout$/)[0]);
    await flush();
    expect(sheet().getAttribute('data-hub-band-pulse')).toBe('paused');
    click(byRole(dialogNamed(BOOK_COPY.loadoutSheet), 'button', LOADOUT_COPY.changeArmor(LOADOUT_COPY.games.baggerbomb))[0]);
    await flush();
    expect(dialogNamed(ARMORY_COPY.title)).not.toBeNull();
    expect(sheet().getAttribute('data-hub-band-pulse')).toBe('paused');
    expect(propsOf(archetypeFigure()).paused).toBe(true);
  });

  it.each(ALL_SITES)('%s: covers nothing a player reads — every part hidden from screen readers and the pointer, the halos under everything the band draws', async (where) => {
    await render(where);
    for (const el of band().querySelectorAll(PULSE_PARTS)) {
      expect(el.getAttribute('aria-hidden')).toBe('true');
      expect(el.textContent).toBe('');
      expect(el.querySelectorAll('button, a, input, [tabindex]')).toHaveLength(0);
    }
    // The rails and ticks take no pointer; the halos sit under the band's words and figures (the band is its own stacking context).
    expect(css()).toMatch(/\[data-hub-band-rail\] \{\s*display: block; position: absolute; width: 3px; bottom: [^;]+; overflow: hidden; pointer-events: none;/);
    expect(css()).toContain('[data-hub-band-tick] { display: block; position: absolute; height: 1px; pointer-events: none;');
    expect(css()).toContain('content: ""; position: absolute; inset: -16%; border-radius: 50%; pointer-events: none; z-index: -1; opacity: 0;');
    expect(band().style.isolation).toBe('isolate');
    // The band is no positioned box (so the filaments, placed against the hub's root, run past its edge), and it still clips its parts.
    expect(band().style.position).toBe('');
    expect(band().style.overflow).toBe('clip');
    const row = [...band().children].find((el) => el.style.gridTemplateAreas);
    if (row && row !== band()) expect(row.style.position).toBe('');
    // Each halo's box is its figure's own positioned box.
    expect(band().querySelector('[data-hub-agent-form]').parentElement.style.position).toBe('relative');
    expect(band().querySelector('[data-hub-band-figure="archetype"]').style.position).toBe('relative');
  });

  it('the keyframes are the two PH-88 names, and animate only opacity and transform', async () => {
    await render('mobile');
    expect(BAND_PULSE_KEYFRAMES).toEqual(['hubBandHalo', 'hubBandLight']);
    expect([...css().matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1])).toEqual(['hubBandHalo', 'hubBandLight']);
    expect(keyframeProperties(css(), 'hubBandHalo')).toEqual(['opacity']);
    // The halo's curve is the design's ease-out over its whole 1.3 s (the review's B6): its peak 181 ms in (1.81 % of the period), gone by
    // 1.3 s (13 %).
    expect(css()).toContain('0.91% { opacity: 0.294; } 1.81% { opacity: 0.57; } 2.86% { opacity: 0.485; }');
    expect(css()).toContain('11.7% { opacity: 0.012; } 13% { opacity: 0; } 100% { opacity: 0; } }');
    expect(keyframeProperties(css(), 'hubBandLight')).toEqual(['opacity', 'transform']);
    // The reader bites: a planted filter is seen.
    expect(keyframeProperties('@keyframes x { 0% { filter: brightness(1); } }', 'x')).toEqual(['filter']);
  });

  it('a player with no book draws no pulse: today\'s hero, unchanged', async () => {
    net.answer = { status: 404, body: { error: 'not_found' } };
    await render('mobile');
    expect(book()).toBe('today');
    expect(document.querySelector('style[data-hub-band-pulse]')).toBeNull();
    expect(document.querySelectorAll(PULSE_PARTS)).toHaveLength(0);
    expect(document.querySelector('style[data-hub-band-sheet]')).toBeNull();
  });
});

// ── PH-89: the archetype's phone mode ───────────────────────────────────────────────────────────────────────────────────────

describe('the archetype\'s phone mode (Amendment H PH-89): one setting, \'live\' since the founder\'s timing (Amendment I PH-96)', () => {
  it('shipped: the phone draws the archetype\'s figure moving, every frame', async () => {
    await render('mobile');
    expect(propsOf(archetypeFigure()).rate).toBe('live');
    expect(band().querySelector('[data-hub-band-figure="archetype"]').getAttribute('data-hub-band-figure-state')).toBe('ambient');
    expect(propsOf(archetypeFigure()).label).toBe(BOOK_COPY.band.archetypeFigure('Trend Follower', COPY.shadow.states.ambient));
  });

  it.each(['mobile', 'mobile320'])('%s: set to \'still\', the phone still draws the archetype\'s figure as a still (the way back is this one value)', async (where) => {
    phone.mode = 'still';
    await render(where);
    expect(propsOf(archetypeFigure()).rate).toBe('still');
    expect(band().querySelector('[data-hub-band-figure="archetype"]').getAttribute('data-hub-band-figure-state')).toBe('still');
    expect(propsOf(archetypeFigure()).label).toBe(BOOK_COPY.band.archetypeFigure('Trend Follower', COPY.shadow.states.still));
  });

  it.each(['half', 'live'])('set to \'%s\': the phone draws the archetype\'s figure moving at that rate', async (mode) => {
    phone.mode = mode;
    await render('mobile');
    expect(propsOf(archetypeFigure()).rate).toBe(mode);
    expect(band().querySelector('[data-hub-band-figure="archetype"]').getAttribute('data-hub-band-figure-state')).toBe('ambient');
    expect(propsOf(archetypeFigure()).label).toBe(BOOK_COPY.band.archetypeFigure('Trend Follower', COPY.shadow.states.ambient));
  });

  it.each(['still', 'half'])('set to \'%s\': the wide compositions draw it live, as before', async (mode) => {
    phone.mode = mode;
    for (const where of ['desktop', 'tablet', 'stacked']) {
      await render(where);
      expect(propsOf(archetypeFigure()).rate, where).toBe('live');
      for (const x of mounted) x.unmount();
      mounted = [];
      forms.live.clear();
    }
  });
});

// ── PH-91: both chevrons; PH-90: a long name's size; ST-4: the desktop's figure step ─────────────────────────────────────────

const CATALOGUE = ['Trend Follower', 'Speculator', 'Contrarian', 'Fundamental Investor', 'Capital Preserver', 'Diversifier'];

describe('both halves draw their chevron, for every name, at every width (Amendment H PH-91)', () => {
  it.each(ALL_SITES)('%s: every catalogue name', async (where) => {
    for (const name of CATALOGUE) {
      net.answer = { status: 200, body: { book: viewNamed(name) } };
      await render(where);
      expect(nameBlock('archetype').children[0].textContent, name).toBe(name);
      expect([...band().querySelectorAll('[data-hub-band-chevron]')].map((el) => el.getAttribute('data-hub-band-chevron')), `${where} ${name}`).toEqual(['agent', 'archetype']);
      for (const x of mounted) x.unmount();
      mounted = [];
    }
  });
});

describe('a long name\'s size on the desktop, chosen by its length (Amendment H PH-90)', () => {
  it.each([
    ['Fundamental Investor', '18px'], ['Capital Preserver', '22px'], ['Trend Follower', '22px'], ['Diversifier', '22px'],
  ])('desktop: "%s" is drawn at %s', async (name, size) => {
    net.answer = { status: 200, body: { book: viewNamed(name) } };
    await render('desktop');
    expect(nameBlock('archetype').children[0].style.fontSize).toBe(size);
    // Its lines keep the shape's heights, so the two blocks' rows stay shared.
    expect(nameBlock('archetype').children[0].style.lineHeight).toBe(nameBlock('agent').children[0].style.lineHeight);
  });

  it('a long agent name takes it too; off the desktop the shape\'s own size stays', async () => {
    // The view names the agent (Amendment J PH-107: the view's agent.name comes first); the hub's own agent has another name, so the
    // size is the view's name's.
    r.agent = agentReady('Atlas');
    net.answer = { status: 200, body: { book: viewNamed('Fundamental Investor', { agentName: 'Mary-Kate Washington' }) } };
    await render('desktop');
    expect(nameBlock('agent').children[0].style.fontSize).toBe('18px');
    for (const x of mounted) x.unmount();
    mounted = [];
    for (const [where, size] of [['mobile', '16px'], ['mobile320', '13.5px'], ['tablet', '16px']]) {
      await render(where);
      expect([nameBlock('agent').children[0].style.fontSize, nameBlock('archetype').children[0].style.fontSize], where).toEqual([size, size]);
      for (const x of mounted) x.unmount();
      mounted = [];
    }
  });
});

describe('the desktop\'s figures on a narrow desktop hub (the build prompt\'s ST-4)', () => {
  it.each([[1080, 144], [1100, 144], [1146, 148], [1170, 160], [1190, 172], [1216, 172]])('a %i px desktop hub: %i px figures', async (hubWidth, figure) => {
    await render('desktop', hubWidth);
    const row = [...band().children].find((el) => el.style.gridTemplateAreas);
    expect(row.style.gridTemplateColumns).toBe(`${figure}px minmax(0, 1fr) 400px minmax(0, 1fr) ${figure}px`);
    expect(band().querySelector('[data-hub-band-figure="archetype"]').style.width).toBe(`${figure}px`);
    expect(band().querySelector('[data-hub-agent-form]').parentElement.style.width).toBe(`${figure}px`);
    expect(propsOf(archetypeFigure()).size).toBe(figure);
  });
});
