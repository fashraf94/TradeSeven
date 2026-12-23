// @vitest-environment jsdom
//
// src/components/CommandCenter/CommandCenterHub.bookBand.jsdom.test.jsx
//
// The portfolio hub's slice 2 (spec docs/specs/20261126_COMMAND_CENTER_PORTFOLIO_HUB_BUILD_SPEC_V1.md §4 slice 2, §5; Amendment C
// docs/specs/20261127_COMMAND_CENTER_PORTFOLIO_HUB_SPEC_V1_AMENDMENT_C.md PH-35 to PH-41): in the book layout the two-agent band and its
// split bar take today's hero's place. The figures are seen through a probe of the AgentForm wrapper (as the hero suite and
// CommandCenterHub.armory.jsdom.test.jsx see them): its props are what each figure draws — the archetype, the size, the rate, the pause,
// the accessible name. The book is the server's own view (buildBookView over the B5 scenes), so every word in the band is the server's.

import React, { Component, act } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

/** `report`: whether a probe reports itself live once mounted, as the real form does once its engine runs (a row may hold it back). */
const forms = vi.hoisted(() => ({ next: 0, live: new Map(), report: true }));
vi.mock('../AgentForm/AgentForm', () => ({
  default: class AgentFormProbe extends Component {
    constructor(props) { super(props); this.id = ++forms.next; this.history = []; }
    componentDidMount() { forms.live.set(this.id, this); if (forms.report) this.props.onStatus?.('live'); }
    componentWillUnmount() { forms.live.delete(this.id); }
    render() { this.history.push(this.props); return null; }
  },
}));
vi.mock('../../config/commandCenterPortfolioFlags', () => ({ COMMAND_CENTER_PORTFOLIO_HUB_ENABLED: true }));
vi.mock('../../config/practiceFieldScreenFlags', () => ({ PRACTICE_FIELD_SCREEN_ENABLED: true }));
vi.mock('../../config/sharedResearchFlags', () => ({ SHARED_RESEARCH_MODE: 'off', SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']), SHARED_RESEARCH_FORM_MODE: 'off' }));
const motion = vi.hoisted(() => ({ reduced: false }));
vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal()), useReducedMotion: () => motion.reduced }));
vi.mock('../../contexts/UserContext', () => ({ useUser: () => ({ user: { displayName: 'Flash', username: 'flash' } }) }));
vi.mock('../../firebase/config', () => ({ db: {}, auth: {}, default: {} }));
vi.mock('firebase/auth', () => ({ getAuth: () => ({ currentUser: { getIdToken: async () => 'token' } }) }));
const r = vi.hoisted(() => ({ agent: null, window: null }));
vi.mock('../../services/authIdentity', () => ({ useAuthIdentity: () => ({ resolved: true, uid: 'uid-A', authEpoch: 2 }) }));
vi.mock('../../hooks/useAgent', () => ({ default: () => r.agent }));
vi.mock('./hub/useHubCompletedBattles', () => ({ default: () => r.window }));
vi.mock('../../utils/marketSchedule', () => ({ getMarketState: () => ({ state: 'OPEN', isOpen: true }) }));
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
import { HUB_COPY as COPY, PORTFOLIO_HUB_COPY as BOOK_COPY, ARMORY_COPY } from './hub/hubCopy';
import { LOADOUT_COPY } from '../../constants/loadoutCopy';
import { buildBookView } from '../../../api/_utils/practiceField/bookView.js';
import { hubSceneInput } from '../../../api/_utils/practiceField/__testsupport__/bookViewScenesHub.js';
import { byRole, click, injectTokens, installFakeLayout, mount, mountFakeBottomNav, press } from './__fixtures__/hubTestKit';
import useIdeaBook, { REFOCUS_QUIET_MS } from '../PracticeField/useIdeaBook';
import HubAgentForm, { HubAgentFormContext } from './HubAgentForm';
import { BandRest, bandSheetCss } from './BookBand';
import { BookBandOpenContext, HubBookReadContext } from './hub/hubBookRead';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const NOW = Date.UTC(2026, 10, 27, 15, 0);
const UID = 'uid-A';
/** The hub's own agent: its battle archetype is NOT the book's (the view's is momentum_chaser, "Trend Follower"). */
const agentReady = (name = 'Atlas') => ({ status: 'ready', agent: { id: 'agent-a', ownerId: UID, name, archetype: 'degen', stats: { gamesPlayed: 3 } }, ownerUid: UID, ownerEpoch: 2, readError: null, retry: vi.fn() });
const viewOf = (scene, opts) => JSON.parse(JSON.stringify(buildBookView(hubSceneInput(scene, opts))));
const hubOf = () => ({ activeBattles: [], activePoll: { epoch: 2, status: 'ready', ownerUid: UID, ownerEpoch: 2, lastSuccessfulAt: NOW - 30000, error: null, refreshing: false }, refreshActiveBattles: vi.fn(), openGame: vi.fn(), openFilmRoom: vi.fn() });

let layout;
let removeTokens;
let removeNav;
let mounted = [];
let errorSpy;
beforeAll(() => { removeTokens = injectTokens(); });
afterAll(() => { removeTokens(); });
/** The idea book's hook keeps its last good answer for the owner across mounts: each row starts from none (as the book layout suite does). */
function ClearLastGood() { useIdeaBook({ enabled: true }); return null; }
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  sessionStorage.clear();
  forms.live.clear();
  forms.report = true;
  motion.reduced = false;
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
/** The hub's own widths: the phone at 390 (320 for its narrow shape); the desktop site's three compositions at 1216, 900 and 600. */
const WIDTH = Object.freeze({ mobile: 390, mobile320: 320, desktop: 1216, tablet: 900, stacked: 600 });
async function render(where) {
  layout.state.hubWidth = WIDTH[where];
  const x = mount(<CommandCenterHub site={where.startsWith('mobile') ? 'mobile' : 'desktop'} hub={hubOf()} />);
  mounted.push(x);
  await flush();
  return x;
}
const book = () => document.querySelector('[data-hub-layout]')?.getAttribute('data-hub-layout');
/** The band: today's stage section, in the book layout. */
const band = () => document.querySelector('[data-hub-stage]');
const precedes = (a, b) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
const propsOf = (form) => form.history.at(-1);
const all = () => [...forms.live.values()];
/** The agent's figure: today's hero figure (HubAgentForm), the one probe with a response part. */
const agentFigure = () => all().find((f) => 'responsePart' in propsOf(f)) ?? null;
/** The archetype's figure: the band's other figure, wearing the book's archetype. */
const archetypeFigure = () => all().find((f) => !('responsePart' in propsOf(f)) && propsOf(f).label && propsOf(f).label.includes(' in its armor')) ?? null;
const nameBlock = (who) => band().querySelector(`[data-hub-band-name="${who}"]`);
/** A name block as it reads: its lines, each a block, joined by a space. */
const said = (who) => [...nameBlock(who).children].map((el) => el.textContent).join(' ');
const statusOf = (who) => band().querySelector(`[data-hub-band-status="${who}"]`);
const bar = () => band().querySelector('[data-hub-band-bar]');
const partText = (key) => bar().querySelector(`[data-hub-band-part="${key}"]`).textContent;
const dialogNamed = (name) => [...document.querySelectorAll('[role="dialog"]')].find((d) => d.getAttribute('aria-label') === name) ?? null;
/** Every word the band draws and every name it gives: its text and every label and title in it. */
function wordsOf(root) {
  const out = [root.textContent];
  for (const el of [root, ...root.querySelectorAll('*')]) for (const attr of ['aria-label', 'title', 'alt']) if (el.hasAttribute(attr)) out.push(el.getAttribute(attr));
  return out.join('\n');
}
const ALL_SITES = ['mobile', 'mobile320', 'desktop', 'tablet', 'stacked'];

// ── 1. The band: both names and both figures, in the design's order ─────────────────────────────────────────────────────────

describe('the band: the agent at the left, the archetype at the right, each with its figure, name and status (spec §4 slice 2, PH-38)', () => {
  it.each(ALL_SITES)('%s: the two halves in the design\'s order, named for the hub\'s agent and the book\'s archetype, never the battle archetype', async (where) => {
    await render(where);
    expect(book()).toBe('book');
    const agent = nameBlock('agent');
    const archetype = nameBlock('archetype');
    expect(agent).not.toBeNull();
    expect(archetype).not.toBeNull();
    expect(precedes(agent, archetype)).toBe(true);
    // The agent's name is the hub's own agent's; the archetype's the view's archetype.name — "Trend Follower", not degen's name.
    expect(said('agent')).toContain('Atlas');
    expect(said('archetype')).toContain('Trend Follower');
    expect(wordsOf(band())).not.toMatch(/Degen|degen/);
    // The figures: the agent's is today's hero figure, bare (N1); the archetype's wears the book's archetype, momentum_chaser.
    const a = agentFigure();
    const x = archetypeFigure();
    expect(a).not.toBeNull();
    expect(x).not.toBeNull();
    expect(propsOf(a).archetype).toBeUndefined();
    expect(propsOf(x).archetype).toBe('momentum_chaser');
    const agentBox = band().querySelector('[data-hub-agent-form]');
    const archetypeBox = band().querySelector('[data-hub-band-figure="archetype"]');
    expect(precedes(agentBox, archetypeBox)).toBe(true);
    // Each figure's box is the shape's (Amendment H PH-86, the founder's live check of 2 Dec): 76 under 360 px on the phone, 116 on the
    // phone and the narrower wide compositions (the tablet and stacked take the 390 shape), 172 on the desktop (this 1216 px hub is past
    // ST-4's step). The agent's form is drawn larger than its box — by the book's archetype's fill, momentum_chaser's 1.75 — so its bare
    // drawing fills the box as the armoured one fills its own; the archetype's is drawn at its box.
    const size = where === 'mobile320' ? 76 : where === 'desktop' ? 172 : 116;
    const drawn = Math.round(size * 1.75);
    expect([propsOf(a).size, propsOf(x).size]).toEqual([drawn, size]);
    // Each figure's box is the figure's size, so the halves leave it its room: the agent's is the cell its drawing is centred on.
    const agentCell = agentBox.parentElement;
    expect([agentCell.style.width, agentCell.style.height, archetypeBox.style.width, archetypeBox.style.height]).toEqual([`${size}px`, `${size}px`, `${size}px`, `${size}px`]);
    expect([agentBox.style.width, agentBox.style.height]).toEqual([`${drawn}px`, `${drawn}px`]);
    expect([agentCell.style.display, agentCell.style.alignItems, agentCell.style.justifyContent]).toEqual(['flex', 'center', 'center']);
    // ...and kept to that box by the band's own sheet: it fades out to nothing at the box's edge, and the box clips what is past it.
    expect(band().querySelector('style[data-hub-band-sheet]').textContent).toBe(bandSheetCss(size));
    expect(bandSheetCss(size)).toContain(`clip-path: inset(calc(50% - ${size / 2}px));`);
    expect(bandSheetCss(size)).toContain(`mask-image: radial-gradient(circle at center, rgba(var(--ft-scrim-rgb), 1) ${Math.round(size * 0.42)}px, rgba(var(--ft-scrim-rgb), 0) ${size / 2}px);`);
    expect(bandSheetCss(size)).toContain('-webkit-mask-image: radial-gradient(');
    // The status lines: each desk's own strip text, matched by its desk id.
    expect(statusOf('agent').textContent).toBe('held 3 · passed on 3 drafts');
    expect(statusOf('archetype').textContent).toBe('held 2');
  });

  // Amendment G PH-75 (the founder's live check; fix round Q-1): on the phone, and at the stacked and tablet compositions, each half puts
  // its name and role above its figure, across the half's full width, the status line under the figure. One grid holds both halves, so
  // the two names share the first row and the two figures the second whatever the names' lengths. The desktop keeps them beside the
  // figure. The agent's figure is placed by the grid (its cell's area), never moved in the tree (PH-9; the arrival row below).
  it.each(ALL_SITES)('%s: the band\'s grid puts the agent at the left and the archetype at the right; off the desktop, names, then figures, then statuses, then the bar (PH-75)', async (where) => {
    await render(where);
    // The phone's grid is the section itself; the wide compositions' is the section's row (today's stage keeps its tree).
    const grids = [band(), ...band().children].filter((el) => el.style.gridTemplateAreas);
    expect(grids).toHaveLength(1);
    const [grid] = grids;
    const ABOVE = '"atext xtext" "afig xfig" "astat xstat" "bar bar"';
    const AREAS = { mobile: ABOVE, mobile320: ABOVE, desktop: '"afig atext bar xtext xfig"', tablet: ABOVE, stacked: ABOVE };
    expect(grid.style.gridTemplateAreas).toBe(AREAS[where]);
    // The review's C3: it is a grid (areas on a block draw nothing).
    expect(grid.style.display).toBe('grid');
    expect(grid === band()).toBe(where.startsWith('mobile'));
    // Off the desktop the two halves are two equal columns, each a half's full width.
    if (where !== 'desktop') expect(grid.style.gridTemplateColumns).toBe('minmax(0, 1fr) minmax(0, 1fr)');
    // Each part in its own area, read from the part itself (a wrapper that is no box of its own passes its children to the grid).
    const areaOf = (el) => el.style.gridArea;
    const agentCell = band().querySelector('[data-hub-agent-form]').parentElement;
    const archetypeFigure = band().querySelector('[data-hub-band-figure="archetype"]');
    const parts = [nameBlock('agent'), agentCell, statusOf('agent'), nameBlock('archetype'), archetypeFigure, statusOf('archetype'), bar()];
    if (where === 'desktop') {
      expect(parts.map(areaOf)).toEqual(['atext', 'afig', '', 'xtext', 'xfig', '', 'bar']);
      // The desktop's status lines sit inside the name blocks, beside the figures, as before.
      expect(nameBlock('agent').contains(statusOf('agent'))).toBe(true);
      // Amendment H PH-85 leaves the desktop as it was: the agent's words at the left of their column, the archetype's at the right.
      expect([nameBlock('agent').style.alignItems, nameBlock('agent').style.textAlign]).toEqual(['flex-start', 'left']);
      expect([nameBlock('archetype').style.alignItems, nameBlock('archetype').style.textAlign]).toEqual(['flex-end', 'right']);
      expect([statusOf('agent').style.justifyContent, statusOf('archetype').style.justifyContent]).toEqual(['flex-start', 'flex-start']);
    } else {
      expect(parts.map(areaOf)).toEqual(['atext', 'afig', 'astat', 'xtext', 'xfig', 'xstat', 'bar']);
      // Every part is a box of the one grid: its parent is the grid, or a wrapper that draws no box of its own.
      for (const el of parts) {
        for (let p = el.parentElement; p !== grid; p = p.parentElement) expect(p.style.display, el.outerHTML.slice(0, 60)).toBe('contents');
        // ...and each part is a box itself (the review's C3): a part that drew no box would place nothing in its area.
        expect(['contents', 'none'], el.outerHTML.slice(0, 60)).not.toContain(el.style.display);
      }
      // Amendment H PH-85 (the founder's live check, 2 Dec): each half centres its name, role, figure and status down the middle of its
      // own half — each figure's box placed at the middle of its column, each name block and status line drawn centred across it.
      expect([agentCell.style.justifySelf, archetypeFigure.style.justifySelf]).toEqual(['center', 'center']);
      for (const who of ['agent', 'archetype']) {
        expect([nameBlock(who).style.alignItems, nameBlock(who).style.textAlign], who).toEqual(['center', 'center']);
        // One centred run of text with the dot inline beside its words (the review's B5): before the first word on the agent's half,
        // after the last on the archetype's, so a wrapped line keeps its dot.
        expect([statusOf(who).style.display, statusOf(who).style.textAlign], who).toEqual(['block', 'center']);
        const dot = statusOf(who).querySelector('[data-hub-band-dot]');
        expect([dot.style.display, dot.style.verticalAlign, dot.getAttribute('aria-hidden')], who).toEqual(['inline-block', 'middle', 'true']);
        expect(dot === (who === 'agent' ? statusOf(who).firstElementChild : statusOf(who).lastElementChild), who).toBe(true);
      }
    }
  });

  it.each(ALL_SITES)('%s: each half\'s button covers its name, figure and status, never the bar (PH-75)', async (where) => {
    await render(where);
    const [agent, archetype] = [...band().querySelectorAll('[data-hub-band-open]')];
    const SPANS = {
      above: ['1 / 1 / 4 / 2', '1 / 2 / 4 / 3'],
      desktop: ['1 / 1 / 2 / 3', '1 / 4 / 2 / 6'],
    };
    expect([agent.style.gridArea, archetype.style.gridArea]).toEqual(SPANS[where === 'desktop' ? 'desktop' : 'above']);
    // The lines the spans name: the text row, the figure row and the status row (rows 1 to 3) of the column the half is; the bar is row 4.
    if (where !== 'desktop') {
      const rows = (grid) => grid.style.gridTemplateAreas.match(/"[^"]+"/g).map((r) => r.slice(1, -1).split(' '));
      const grid = [band(), ...band().children].find((el) => el.style.gridTemplateAreas);
      expect(rows(grid).slice(0, 3).map((r) => r[0])).toEqual(['atext', 'afig', 'astat']);
      expect(rows(grid).slice(0, 3).map((r) => r[1])).toEqual(['xtext', 'xfig', 'xstat']);
      expect(rows(grid)[3]).toEqual(['bar', 'bar']);
    }
  });

  // Amendment J PH-107 (the B7 fields build) replaces PH-38's "the hub's own agent's name": the view's `agent.name` comes first, so the
  // band's name and the desks' names the server wrote ("Atlas’s desk") always agree.
  it('the agent\'s name is the view\'s agent.name first (PH-107): a book the server named for "Atlas" reads "Atlas" over the hub\'s agent "Orion"', async () => {
    r.agent = agentReady('Orion');
    await render('mobile');
    const view = viewOf('sample');
    expect(view.agent).toEqual({ name: 'Atlas' });
    expect(view.split.parts[0].name).toBe('Atlas’s desk');
    expect(nameBlock('agent').firstElementChild.textContent).toBe('Atlas');
    expect(nameBlock('agent').textContent).not.toContain('Orion');
    // The round before the flip (the slice 4 report's R-7): the half is a button, which carries the name; the figure is decorative.
    expect(propsOf(agentFigure()).label).toBeNull();
    expect(band().querySelector('[data-hub-band-open="agent"]').getAttribute('aria-label')).toBe(BOOK_COPY.band.openHalf('Atlas', BOOK_COPY.band.agentRole, statusOf('agent').textContent));
    expect(band().getAttribute('aria-label')).toBe('Atlas and Trend Follower');
  });

  // PH-75: each half draws its name, then its role, at every composition: a two-word name is no longer split over the two lines with its
  // role off screen. Both lines are drawn, and the role is read where it is drawn.
  it.each(ALL_SITES)('%s: each half draws its whole name on the first line and its role on the second (PH-75)', async (where) => {
    await render(where);
    for (const [who, name, role] of [['agent', 'Atlas', BOOK_COPY.band.agentRole], ['archetype', 'Trend Follower', BOOK_COPY.band.archetypeRole]]) {
      const [first, second] = nameBlock(who).children;
      expect(first.textContent, who).toBe(name);
      expect(second.textContent.replace(String.fromCharCode(0x200b), ''), who).toBe(role);
      // The review's C9: the role line starts with the zero-width strut in the name's size, so the two halves' role lines share a baseline.
      const strut = second.firstElementChild;
      expect([strut.textContent, strut.getAttribute('aria-hidden'), strut.style.fontSize], who).toEqual([String.fromCharCode(0x200b), 'true', first.style.fontSize]);
      // Nothing in the block is placed off screen.
      for (const el of nameBlock(who).querySelectorAll('*')) expect(el.style.position, who).not.toBe('absolute');
    }
  });

  // The round before the flip (PH-69), and PH-75: the two text blocks keep shared baselines. jsdom has no layout, so this pins what they are
  // made of: both name blocks start at the same top padding, with the same two line heights. Off the desktop the blocks share the grid's
  // first row and the figures its second; on the desktop they sit beside the figures, at the top of their row. The pixels are checked in
  // headless Edge (the build report).
  it.each(ALL_SITES)('%s: the two text blocks keep their shared baselines', async (where) => {
    await render(where);
    const lines = (who) => [...nameBlock(who).children].slice(0, 2).map((el) => el.style.lineHeight);
    expect(nameBlock('agent').style.paddingTop).toBe(nameBlock('archetype').style.paddingTop);
    expect(nameBlock('agent').style.paddingBottom).toBe(nameBlock('archetype').style.paddingBottom);
    expect(lines('agent')).toEqual(lines('archetype'));
    expect(lines('agent').every((h) => /^\d+px$/.test(h))).toBe(true);
    if (where === 'desktop') {
      expect(band().querySelector('[data-hub-agent-form]').parentElement.parentElement.style.alignItems).toBe('start');
    } else {
      // Above the figure there is no top padding to meet a figure's top; a gap of the shape's own under the name block.
      expect(nameBlock('agent').style.paddingTop).toBe('0px');
      expect(nameBlock('agent').style.paddingBottom).toBe(where === 'mobile320' ? '4px' : '6px');
    }
  });

  // PH-75: no name or role is hyphenated or broken inside a word, and "short-term slot" never splits across lines. A word breaks only when it
  // alone is wider than its half (the last resort, which no catalogue name reaches: the browser rows), never to fill a line.
  it.each(ALL_SITES)('%s: a name or role wraps only between words; never hyphenated; "short-term slot" kept whole (PH-75)', async (where) => {
    await render(where);
    for (const who of ['agent', 'archetype']) {
      const [first, second] = nameBlock(who).children;
      for (const line of [first, second]) {
        expect(line.style.whiteSpace, who).not.toBe('nowrap');
        expect(line.style.textOverflow, who).toBe('');
        expect(line.style.hyphens, who).toBe('none');
        expect(line.style.overflowWrap, who).toBe('break-word');
      }
      expect(first.style.fontSize).toBe(where === 'desktop' ? '22px' : where === 'mobile320' ? '13.5px' : '16px');
    }
    const kept = [...nameBlock('archetype').querySelectorAll('[data-hub-band-keep]')];
    expect(kept.map((el) => el.textContent)).toEqual(['short-term slot']);
    // An inline block: moved whole to the next line when it does not fit the rest of this one, and wrapped inside only when it alone is
    // wider than the half. Never "no wrap", which would let a long hyphenated agent name run out of its half (the review's B1).
    expect(kept[0].style.display).toBe('inline-block');
    expect(kept[0].style.whiteSpace).toBe('');
    // The hub's own pinned copy is unchanged: the phrase is kept whole in the drawing, not by a changed word (PH-68's guard).
    expect(BOOK_COPY.band.archetypeRole).toBe('runs your short-term slot');
  });

  it.each(['mobile320', 'mobile', 'desktop'])('%s: a hyphenated agent name is one inline block that can still wrap between its words, never held on one line (review B1)', async (where) => {
    // The view names the agent (Amendment J PH-107: the view's agent.name comes first); the hub's own agent has another name.
    r.agent = agentReady('Atlas');
    net.answer = { status: 200, body: { book: viewOf('sample', { agentName: 'Mary-Kate Washington' }) } };
    await render(where);
    const kept = [...nameBlock('agent').children[0].querySelectorAll('[data-hub-band-keep]')];
    expect(kept.map((el) => el.textContent)).toEqual(['Mary-Kate Washington']);
    expect(kept[0].style.display).toBe('inline-block');
    expect(kept[0].style.whiteSpace).toBe('');
    // Never wider than its line: a block sized to its widest word would run past a narrow desktop column (121 px "Washington" in a
    // 113 px column, measured in Edge at 1300); capped, that word breaks inside the block as the last resort.
    expect(kept[0].style.maxWidth).toBe('100%');
    // The refuter's R4: a wrapped block fills its line, so a chevron after it would fall onto a line of its own; the chevron rides inside
    // the block, after the last word. (Since Amendment H PH-91 the half draws it at 320 too.)
    const chevron = nameBlock('agent').querySelector('[data-hub-band-chevron]');
    expect(kept[0].contains(chevron)).toBe(true);
    // Inside the block the line's own rules hold: no hyphens, a word broken only when it alone is wider than the half.
    const first = nameBlock('agent').children[0];
    expect([first.style.hyphens, first.style.overflowWrap]).toEqual(['none', 'break-word']);
  });
});

// ── The round before the flip: each half's name heard once (the slice 4 report's R-7; the Fable cumulative review §J) ──────────

describe('each band half\'s name is heard once: while the halves are buttons the two figures\' image names are hidden', () => {
  it.each(ALL_SITES)('%s: the buttons carry the names; the agent\'s figure is decorative and the archetype\'s figure is hidden', async (where) => {
    await render(where);
    expect(book()).toBe('book');
    const halves = [...band().querySelectorAll('[data-hub-band-open]')];
    expect(halves.map((b) => b.getAttribute('data-hub-band-open'))).toEqual(['agent', 'archetype']);
    expect(halves[0].getAttribute('aria-label').startsWith('Atlas, ')).toBe(true);
    expect(halves[1].getAttribute('aria-label').startsWith('Trend Follower, ')).toBe(true);
    // The agent's figure: AgentForm's decorative rule (`label={null}`).
    expect(propsOf(agentFigure()).label).toBeNull();
    // The archetype's figure: its box is hidden from screen readers, whatever its form names itself.
    expect(band().querySelector('[data-hub-band-figure="archetype"]').getAttribute('aria-hidden')).toBe('true');
    // Each half's name, once: in its button, and in no other name the band exposes (the region's own name joins the two).
    const exposed = [...band().querySelectorAll('[aria-label]')].filter((el) => !el.closest('[aria-hidden="true"]') && el !== band());
    expect(exposed.filter((el) => el.getAttribute('aria-label').includes('Atlas')).map((el) => el.getAttribute('data-hub-band-open'))).toEqual(['agent']);
    expect(exposed.filter((el) => el.getAttribute('aria-label').includes('Trend Follower')).map((el) => el.getAttribute('data-hub-band-open'))).toEqual(['archetype']);
  });

  it('outside a shell (no open handlers, so no buttons) both figures keep their image names', () => {
    const scope = { layout: 'book', read: { status: 'ready', book: viewOf('sample') } };
    const read = agentReady('Atlas');
    const tree = (open) => (
      <HubBookReadContext.Provider value={scope}>
        <HubAgentFormContext.Provider value={read}>
          <BookBandOpenContext.Provider value={open}>
            <div data-probe="">
              <HubAgentForm size={96} />
              <BandRest shape="p390" phone />
            </div>
          </BookBandOpenContext.Provider>
        </HubAgentFormContext.Provider>
      </HubBookReadContext.Provider>
    );
    const plain = mount(tree(null));
    mounted.push(plain);
    expect(propsOf(agentFigure()).label).toBe(BOOK_COPY.band.agentFigure('Atlas', COPY.shadow.states.ambient));
    expect(plain.host.querySelector('[data-hub-band-figure="archetype"]').hasAttribute('aria-hidden')).toBe(false);
    expect(plain.host.querySelectorAll('[data-hub-band-open]')).toHaveLength(0);
    plain.unmount();
    mounted = mounted.filter((m) => m !== plain);
    // The same tree with both handlers: the names go to the buttons.
    const opened = mount(tree({ agent: () => {}, archetype: () => {} }));
    mounted.push(opened);
    expect(propsOf(agentFigure()).label).toBeNull();
    expect(opened.host.querySelector('[data-hub-band-figure="archetype"]').getAttribute('aria-hidden')).toBe('true');
    expect(opened.host.querySelectorAll('[data-hub-band-open]')).toHaveLength(2);
    opened.unmount();
    mounted = mounted.filter((m) => m !== opened);
    // Review (test lens T3): outside a shell the figure's name still carries its state — a still under reduced motion.
    const still = mount(
      <HubBookReadContext.Provider value={scope}>
        <HubAgentFormContext.Provider value={read}>
          <HubAgentForm size={96} reducedMotion />
        </HubAgentFormContext.Provider>
      </HubBookReadContext.Provider>,
    );
    mounted.push(still);
    expect(propsOf(agentFigure()).label).toBe(BOOK_COPY.band.agentFigure('Atlas', COPY.shadow.states.still));
  });
});

// ── 2. The fallbacks ────────────────────────────────────────────────────────────────────────────────────────────────────────

describe('the fallbacks (PH-38): no usable agent name, no archetype, an archetype with no name', () => {
  it.each([
    ['no name', undefined],
    ['an empty name', '   '],
    ['a name with a bidi override', `Atl${String.fromCodePoint(0x202e)}as`],
    ['a name over 20 code points', 'A'.repeat(21)],
  ])('%s, and no name in the view (Amendment J PH-107): the agent reads "Your agent", in the band and in its half\'s spoken name', async (_, name) => {
    r.agent = agentReady(name);
    if (name === undefined) delete r.agent.agent.name;
    // PH-107: the view's own name comes first, so these rows hand a book the server built with no usable agent name.
    net.answer = { status: 200, body: { book: viewOf('sample', { agentName: null }) } };
    await render('mobile');
    expect(said('agent')).toContain(BOOK_COPY.band.agentFallback);
    // The round before the flip (R-7): the half's button says it; the figure is decorative.
    expect(propsOf(agentFigure()).label).toBeNull();
    expect(band().querySelector('[data-hub-band-open="agent"]').getAttribute('aria-label').startsWith(`${BOOK_COPY.band.agentFallback}, `)).toBe(true);
  });

  it('the agent\'s read not ready yet, and no name in the view (PH-107): "Your agent" until it is', async () => {
    r.agent = { status: 'loading', agent: null, ownerUid: UID, ownerEpoch: 2, readError: null, retry: vi.fn() };
    net.answer = { status: 200, body: { book: viewOf('sample', { agentName: null }) } };
    await render('desktop');
    expect(said('agent')).toContain(BOOK_COPY.band.agentFallback);
  });

  it.each(['mobile', 'desktop'])('%s: a null archetype — "Your archetype", and its figure\'s box stays empty (no figure has a source)', async (where) => {
    const view = viewOf('sample');
    view.archetype = null;
    net.answer = { status: 200, body: { book: view } };
    await render(where);
    expect(said('archetype')).toContain(BOOK_COPY.band.archetypeFallback);
    expect(archetypeFigure()).toBeNull();
    const box = band().querySelector('[data-hub-band-figure="archetype"]');
    expect(box).not.toBeNull();
    expect(box.getAttribute('aria-hidden')).toBe('true');
    expect(box.children).toHaveLength(0);
    expect(band().getAttribute('aria-label')).toBe(`Atlas and ${BOOK_COPY.band.archetypeFallbackMid}`);
  });

  it('an archetype the registry no longer names ({ codeId, name: null }): "Your archetype", and no figure for an id the form does not know', async () => {
    // The engine builds no epoch for an id it does not know, so the scene's view takes B5's documented shape for it.
    const view = viewOf('sample');
    view.archetype = { codeId: 'retired_archetype', name: null };
    net.answer = { status: 200, body: { book: view } };
    await render('mobile');
    expect(band().getAttribute('aria-label')).toBe('Atlas and your archetype');
    expect(said('archetype')).toContain(BOOK_COPY.band.archetypeFallback);
    expect(archetypeFigure()).toBeNull();
  });

  it('an archetype with a code the form knows and no name: its figure wears it, named "Your archetype"', async () => {
    const view = viewOf('sample');
    view.archetype = { codeId: 'contrarian', name: null };
    net.answer = { status: 200, body: { book: view } };
    await render('desktop');
    const x = archetypeFigure();
    expect(propsOf(x).archetype).toBe('contrarian');
    expect(propsOf(x).label).toBe(BOOK_COPY.band.archetypeFigure(BOOK_COPY.band.archetypeFallback, COPY.shadow.states.ambient));
  });

  it('the archetype\'s figure is named a still until its form reports itself live (review S2T)', async () => {
    forms.report = false;
    await render('desktop');
    const x = archetypeFigure();
    expect(propsOf(x).label).toBe(BOOK_COPY.band.archetypeFigure('Trend Follower', COPY.shadow.states.still));
    act(() => { propsOf(x).onStatus('live'); });
    expect(propsOf(archetypeFigure()).label).toBe(BOOK_COPY.band.archetypeFigure('Trend Follower', COPY.shadow.states.ambient));
  });

  it('a new archetype after a refresh is a new figure, a still until it reports, never the old figure\'s live (review S2T)', async () => {
    await render('desktop');
    const x = archetypeFigure();
    expect(propsOf(x).label).toBe(BOOK_COPY.band.archetypeFigure('Trend Follower', COPY.shadow.states.ambient));
    forms.report = false;
    const view = viewOf('sample');
    view.archetype = { codeId: 'contrarian', name: 'Contrarian' };
    net.answer = { status: 200, body: { book: view } };
    vi.setSystemTime(NOW + REFOCUS_QUIET_MS + 1);
    act(() => { window.dispatchEvent(new Event('focus')); });
    await flush();
    const y = archetypeFigure();
    expect(propsOf(y).archetype).toBe('contrarian');
    expect(y).not.toBe(x);
    expect(propsOf(y).label).toBe(BOOK_COPY.band.archetypeFigure('Contrarian', COPY.shadow.states.still));
  });
});

// ── 3. The split bar ────────────────────────────────────────────────────────────────────────────────────────────────────────

describe('the split bar (PH-39): widths from share.number, fills from use.bar, every word and figure the server\'s, matched by key', () => {
  const segments = () => [...bar().querySelectorAll('[data-hub-band-segment]')];
  /** A segment's grow factor: its share.number. (Never write the CSS property's hyphenated name here: Tailwind scans test files too.) */
  const grow = (key) => bar().querySelector(`[data-hub-band-segment="${key}"]`).style.flexGrow;
  const fill = (key) => bar().querySelector(`[data-hub-band-fill="${key}"]`);

  it.each(['mobile', 'desktop'])('%s: the B5 sample day — three segments in the design\'s order, the text word for word', async (where) => {
    await render(where);
    const view = viewOf('sample');
    expect(segments().map((s) => s.getAttribute('data-hub-band-segment'))).toEqual(['agent', 'cash', 'archetype']);
    expect([grow('agent'), grow('cash'), grow('archetype')]).toEqual(['0.7', '0.1', '0.2']);
    expect(fill('agent').style.width).toBe(`${view.split.parts[0].use.bar * 100}%`);
    expect(partText('agent')).toBe('Atlas’s desk 70%35% in use');
    expect(partText('cash')).toBe('Cash 10%');
    // Amendment J PH-106: each desk's second line is its `use.text`, as the server wrote it ("All in use" at or over its share).
    expect(partText('archetype')).toBe('Trend Follower’s desk 20%All in use');
    // The labels under the bar in the same order as its segments (review S2T).
    expect([...bar().querySelectorAll('[data-hub-band-part]')].map((el) => el.getAttribute('data-hub-band-part'))).toEqual(['agent', 'cash', 'archetype']);
    // The design's colours: the agent's desk teal, the archetype's gold, each status dot its own desk's.
    const seg = (key) => bar().querySelector(`[data-hub-band-segment="${key}"]`).style.background;
    expect([seg('agent'), fill('agent').style.background, seg('archetype'), fill('archetype').style.background]).toEqual(['rgba(var(--ft-teal-rgb), 0.28)', 'var(--ft-teal)', 'rgba(var(--ft-gold-rgb), 0.28)', 'var(--ft-gold)']);
    const dot = (who) => statusOf(who).querySelector('[data-hub-band-dot]');
    expect([dot('agent').style.background, dot('archetype').style.background]).toEqual(['var(--ft-teal)', 'var(--ft-gold)']);
    // The bar sits in the band; on the phone shapes under the halves, on the desktop between them.
    expect(precedes(nameBlock('agent'), bar())).toBe(true);
    expect(precedes(bar(), where === 'desktop' ? nameBlock('archetype') : document.querySelector('[data-hub-book-tabs]'))).toBe(true);
  });

  it('a desk above 100%: the server\'s "All in use" as given (Amendment J PH-106), and a full bar that stops at its segment\'s edge', async () => {
    await render('mobile');
    expect(viewOf('sample').split.parts.find((p) => p.key === 'archetype').use).toMatchObject({ pct: '124%', bar: 1, text: 'All in use' });
    expect(partText('archetype')).toBe('Trend Follower’s desk 20%All in use');
    expect(bar().textContent).not.toContain('124%');
    const f = fill('archetype');
    expect(f.style.width).toBe('100%');
    expect(f.style.maxWidth).toBe('100%');
    expect(f.parentElement.style.overflow).toBe('hidden');
  });

  it('a new book at 0%: each desk reads "0% in use", with an empty fill', async () => {
    net.answer = { status: 200, body: { book: viewOf('newBook') } };
    await render('mobile');
    expect(partText('agent')).toBe('Atlas’s desk 70%0% in use');
    expect(partText('archetype')).toBe('Trend Follower’s desk 20%0% in use');
    expect(fill('agent').style.width).toBe('0%');
    // A desk with no strip line today: its status line draws nothing, not even its dot.
    expect(statusOf('archetype').textContent).toBe('');
    expect(statusOf('archetype').children).toHaveLength(0);
  });

  it('use: null (a waiting book line): the shares alone — no fill, no "in use"', async () => {
    const view = viewOf('waiting');
    expect(view.split.parts[0].use).toBeNull();
    net.answer = { status: 200, body: { book: view } };
    await render('mobile');
    expect(segments()).toHaveLength(3);
    expect(bar().querySelector('[data-hub-band-fill]')).toBeNull();
    expect(partText('agent')).toBe('Atlas’s desk 70%');
    expect(partText('archetype')).toBe('Trend Follower’s desk 20%');
    expect(bar().textContent).not.toMatch(/in use/);
  });

  it.each(['mobile', 'desktop'])('%s: split: null — no bar; the halves stay', async (where) => {
    const view = viewOf('sample');
    view.split = null;
    net.answer = { status: 200, body: { book: view } };
    await render(where);
    expect(bar()).toBeNull();
    expect(nameBlock('agent')).not.toBeNull();
    expect(nameBlock('archetype')).not.toBeNull();
  });

  it('the parts matched by key, never by position: a view that lists them cash, archetype, agent draws the same bar', async () => {
    const view = viewOf('sample');
    view.split.parts = [view.split.parts[2], view.split.parts[1], view.split.parts[0]];
    net.answer = { status: 200, body: { book: view } };
    await render('mobile');
    expect(segments().map((s) => s.getAttribute('data-hub-band-segment'))).toEqual(['agent', 'cash', 'archetype']);
    expect([grow('agent'), grow('cash'), grow('archetype')]).toEqual(['0.7', '0.1', '0.2']);
    expect(partText('agent')).toBe('Atlas’s desk 70%35% in use');
  });

  it('a split with a part missing is no split: nothing drawn rather than a bar that misdraws the book', async () => {
    const view = viewOf('sample');
    view.split.parts = view.split.parts.filter((p) => p.key !== 'cash');
    net.answer = { status: 200, body: { book: view } };
    await render('mobile');
    expect(bar()).toBeNull();
  });
});

// ── 4. Not controls ─────────────────────────────────────────────────────────────────────────────────────────────────────────

// Slice 4 (spec §4 slice 4; the design's Band6): each half became one button, opening its sheet (CommandCenterHub.bookSheets.jsdom.test.jsx).
// What stays a slice 2 rule: the figures themselves and the split bar are no control — the halves' buttons are siblings laid over the
// halves' cells, so the band holds exactly those two buttons and their two handlers, and nothing else is focusable or handled (PH-39).
describe('the figures and the bar are not controls (PH-37, PH-39); since slice 4 each half is one button beside them', () => {
  /**
   * Every element in `root` that React handed a pointer, click or key handler (its props on the node), but the phone stage's own
   * Escape handler for the hero-box armory, which never opens in the book layout (review S2W-5: `[onclick]` cannot see React's).
   */
  const HANDLERS = ['onClick', 'onPointerDown', 'onPointerUp', 'onMouseDown', 'onMouseUp', 'onTouchStart', 'onTouchEnd', 'onKeyDown', 'onKeyUp'];
  function handled(root) {
    return [root, ...root.querySelectorAll('*')].flatMap((el) => {
      const key = Object.keys(el).find((k) => k.startsWith('__reactProps$'));
      const props = key ? el[key] : {};
      return HANDLERS.filter((h) => typeof props[h] === 'function' && !(el === root && h === 'onKeyDown' && el.getAttribute('data-hub-stage') === 'phone')).map((h) => `${el.tagName}.${h}`);
    });
  }
  it.each(ALL_SITES)('%s: the band\'s only controls are the two halves\' buttons; no figure or bar is a control, focusable or handled', async (where) => {
    await render(where);
    const controls = [...band().querySelectorAll('button, a, input, select, textarea, [role="button"], [tabindex]')];
    expect(controls.map((el) => `${el.tagName}:${el.getAttribute('data-hub-band-open')}`)).toEqual(['BUTTON:agent', 'BUTTON:archetype']);
    for (const el of [band().querySelector('[data-hub-agent-form]'), band().querySelector('[data-hub-band-figure="archetype"]'), bar()]) {
      expect(el.tabIndex).toBe(-1);
      expect(el.getAttribute('role')).not.toBe('button');
      expect(controls.some((c) => c.contains(el)), 'no button wraps a figure or the bar').toBe(false);
    }
    // The bar holds no control and no handler of its own (PH-39: no sheet, no presets).
    expect(bar().querySelectorAll('button, a, [tabindex], [role="button"]')).toHaveLength(0);
    expect(handled(bar())).toEqual([]);
    expect(handled(band())).toEqual(['BUTTON.onClick', 'BUTTON.onClick']);
  });

  it('the handler scan sees a React handler (so the row above is not vacuous)', async () => {
    const x = mount(<div data-probe=""><span onClick={() => {}}>x</span><b onKeyDown={() => {}}>y</b></div>);
    mounted.push(x);
    expect(handled(x.host.firstElementChild)).toEqual(['SPAN.onClick', 'B.onKeyDown']);
  });
});

// ── 5. No "Shadow" ──────────────────────────────────────────────────────────────────────────────────────────────────────────

describe('no "Shadow" in the band or the bar: no word, region name or figure label (PH-29)', () => {
  it.each(ALL_SITES)('%s: every word, label and figure name in the band', async (where) => {
    await render(where);
    const words = `${wordsOf(band())}\n${propsOf(agentFigure()).label}\n${propsOf(archetypeFigure()).label}`;
    expect(words).toContain('Atlas');
    expect(words).toContain('Trend Follower’s desk');
    expect(words.match(/shadow/gi)).toBeNull();
    // The hero's name line, its region name and its figure label are not drawn in the book layout.
    expect(band().getAttribute('aria-label')).not.toBe(COPY.shadow.stageLabel);
    expect(document.querySelectorAll('[data-hub-summary]')).toHaveLength(0);
    expect(document.querySelectorAll('[data-hub-area]')).toHaveLength(0);
  });

  // PH-4: the agent's name may sit beside counts and states of the book's ideas (its desk's strip text), and no sentence may say the
  // agent reads, learns from or uses ideas. With the hub's real agent name, across the scenes the server builds.
  it.each(['sample', 'failed', 'newBook', 'desksAdmit', 'waiting', 'history', 'boughtToday'])('the %s scene: no "Shadow" in the band\'s words, and nothing beside the agent\'s name says it reads, learns from or uses ideas (PH-4)', async (scene) => {
    net.answer = { status: 200, body: { book: viewOf(scene) } };
    await render('mobile');
    const words = wordsOf(band());
    expect(words).toContain('Atlas');
    expect(words.match(/shadow/gi)).toBeNull();
    expect(words.match(/\b(?:learn(?:s|ed|ing)?|reads?|studies|remembers?)\b|\buses?\b[^.\n]*\bideas?\b/gi)).toBeNull();
  });

  it('the scan sees a "Shadow" the view would carry (a planted strip text), so the rows above are not vacuous', async () => {
    const view = viewOf('sample');
    view.strip[1].text = 'Shadow desk held 3';
    net.answer = { status: 200, body: { book: view } };
    await render('mobile');
    expect(wordsOf(band()).match(/shadow/gi)).not.toBeNull();
  });

  // Every site (the refuter: the tablet and stacked stages draw the band's rest in their own branch, which only these sites reach).
  it.each(ALL_SITES)('%s: today\'s status line stays the hub\'s one live region, off screen in the band, with no "Shadow" in its words', async (where) => {
    await render(where);
    const live = [...document.querySelectorAll('[aria-live]')].filter((el) => el.closest('[data-hub="shell"]'));
    expect(live).toHaveLength(1);
    const [region] = live;
    expect(region.getAttribute('role')).toBe('status');
    expect(band().contains(region)).toBe(true);
    const wrap = region.closest('[data-hub-band-live]');
    expect(wrap.style.position).toBe('absolute');
    expect(wrap.style.width).toBe('1px');
    expect(region.textContent.length).toBeGreaterThan(0);
    expect(region.textContent).not.toMatch(/shadow/i);
    // Review S2W-6: the band's last part, so a screen reader meets both names, both desks' lines and the bar first.
    for (const part of [nameBlock('agent'), statusOf('agent'), nameBlock('archetype'), statusOf('archetype'), bar()]) expect(precedes(part, wrap)).toBe(true);
    const all = [...band().querySelectorAll('*')];
    expect(all.indexOf(wrap)).toBe(all.length - [...wrap.querySelectorAll('*')].length - 1);
  });
});

// ── 6. Behind the armory ────────────────────────────────────────────────────────────────────────────────────────────────────

describe('behind the armory, both band figures pause (PH-40); the phone\'s archetype figure moves (Amendment I PH-96)', () => {
  it('mobile: both figures live at rest (Amendment I PH-96); both paused while the armory\'s sheet is open and on the Loadout sheet it closes back onto; neither once that closes', async () => {
    await render('mobile');
    const a = agentFigure();
    const x = archetypeFigure();
    expect(propsOf(x).rate).toBe('live');
    expect(propsOf(x).label).toBe(BOOK_COPY.band.archetypeFigure('Trend Follower', COPY.shadow.states.ambient));
    expect([propsOf(a).paused, propsOf(x).paused]).toEqual([false, false]);
    click(byRole(document.querySelector('[data-hub-strip]'), 'button', /Open loadout$/)[0]);
    await flush();
    click(byRole(dialogNamed(BOOK_COPY.loadoutSheet), 'button', LOADOUT_COPY.changeArmor(LOADOUT_COPY.games.baggerbomb))[0]);
    await flush();
    const armory = dialogNamed(ARMORY_COPY.title);
    expect(armory).not.toBeNull();
    expect(agentFigure()).toBe(a);
    expect(archetypeFigure()).toBe(x);
    expect([propsOf(a).paused, propsOf(x).paused]).toEqual([true, true]);
    // One live figure on the phone: the sheet's centre.
    const live = all().filter((f) => propsOf(f).rate !== 'still' && !propsOf(f).paused);
    expect(live).toHaveLength(1);
    expect(live[0]).not.toBe(a);
    press(armory, 'Escape');
    await flush();
    expect(dialogNamed(ARMORY_COPY.title)).toBeNull();
    // The armory closes back onto the Loadout sheet (PH-52), a sheet too: both stay paused until it closes (Amendment I PH-96).
    const loadout = dialogNamed(BOOK_COPY.loadoutSheet);
    expect(loadout).not.toBeNull();
    expect([propsOf(a).paused, propsOf(x).paused]).toEqual([true, true]);
    press(loadout, 'Escape');
    await flush();
    expect(dialogNamed(BOOK_COPY.loadoutSheet)).toBeNull();
    expect([propsOf(a).paused, propsOf(x).paused]).toEqual([false, false]);
  });

  it('desktop: both figures live at rest, both paused behind the armory dialog and the Loadout sheet it closes back onto, live again once that closes', async () => {
    await render('desktop');
    const a = agentFigure();
    const x = archetypeFigure();
    expect([propsOf(a).rate, propsOf(x).rate]).toEqual(['live', 'live']);
    expect([propsOf(a).paused, propsOf(x).paused]).toEqual([false, false]);
    click(byRole(document.querySelector('[data-hub-slot="deploy"]'), 'button', LOADOUT_COPY.openCard)[0]);
    await flush();
    click(byRole(dialogNamed(BOOK_COPY.loadoutSheet), 'button', LOADOUT_COPY.changeArmor(LOADOUT_COPY.games.baggerbomb))[0]);
    await flush();
    const armory = dialogNamed(ARMORY_COPY.title);
    expect(armory).not.toBeNull();
    expect([propsOf(a).paused, propsOf(x).paused]).toEqual([true, true]);
    press(armory, 'Escape');
    await flush();
    expect(dialogNamed(ARMORY_COPY.title)).toBeNull();
    const loadout = dialogNamed(BOOK_COPY.loadoutSheet);
    expect(loadout).not.toBeNull();
    expect([propsOf(a).paused, propsOf(x).paused]).toEqual([true, true]);
    press(loadout, 'Escape');
    await flush();
    expect(dialogNamed(BOOK_COPY.loadoutSheet)).toBeNull();
    expect([propsOf(a).paused, propsOf(x).paused]).toEqual([false, false]);
  });

  it.each(['mobile', 'desktop'])('%s: under reduced motion both figures are stills (their boxes say so; while the halves are buttons no image name is read)', async (where) => {
    motion.reduced = true;
    await render(where);
    // The round before the flip (R-7): the agent's figure is decorative while its half is a button; its state is the box's.
    expect(propsOf(agentFigure()).label).toBeNull();
    expect(band().querySelector('[data-hub-agent-form]').getAttribute('data-shadow-status')).toBe(COPY.shadow.states.still);
    expect(band().querySelector('[data-hub-band-figure="archetype"]').getAttribute('data-hub-band-figure-state')).toBe('still');
    expect(propsOf(archetypeFigure()).label).toBe(BOOK_COPY.band.archetypeFigure('Trend Follower', COPY.shadow.states.still));
    expect(propsOf(archetypeFigure()).reducedMotion).toBe(true);
  });
});

// ── 8. The figure stays the same element when the book arrives (spec §6.5; review S3W-6) ──────────────────────────────────────

describe('the agent\'s figure is today\'s hero figure: the same element before and after the book arrives (PH-9\'s one switch is the words)', () => {
  it.each(['mobile', 'desktop', 'tablet', 'stacked'])('%s: the hero\'s figure becomes the band\'s agent figure without a remount; the stage stays the same node', async (where) => {
    let answer;
    const pending = new Promise((resolve) => { answer = resolve; });
    net.answer = () => pending;
    await render(where);
    expect(book()).toBe('today');
    const hero = agentFigure();
    const stage = band();
    // Amendment G PH-75: the figure's box and the cell around it are the same nodes too; the grid places the cell, the tree never moves it.
    const box = band().querySelector('[data-hub-agent-form]');
    const cell = box.parentElement;
    expect(hero).not.toBeNull();
    expect(propsOf(hero).label).toMatch(/^Shadow/);
    answer({ status: 200, body: { book: viewOf('sample') } });
    await flush();
    expect(book()).toBe('book');
    expect(agentFigure()).toBe(hero);
    expect(band()).toBe(stage);
    expect(band().querySelector('[data-hub-agent-form]')).toBe(box);
    expect(box.parentElement).toBe(cell);
    expect(cell.style.gridArea).toBe('afig');
    // Off the desktop the name is placed above it by the grid: the name block comes after the figure in the tree on the phone, and its
    // area is the first row's.
    if (where !== 'desktop') expect(nameBlock('agent').style.gridArea).toBe('atext');
    // The round before the flip (R-7): in the band the figure is decorative; the agent half's button carries its name.
    expect(propsOf(hero).label).toBeNull();
    // PH-86: the band's size, larger than before — the agent's form drawn at its box times the book's archetype's fill (1.75 for
    // momentum_chaser), clipped to the box; the element is still the hero's.
    expect(propsOf(hero).size).toBe(Math.round((where === 'desktop' ? 172 : 116) * 1.75));
    expect([cell.style.width, cell.style.justifySelf]).toEqual([`${where === 'desktop' ? 172 : 116}px`, 'center']);
    expect(nameBlock('archetype')).not.toBeNull();
  });
});

// ── 9. Fall-through: a player with no book gets today's hero ────────────────────────────────────────────────────────────────

describe('a player with no book gets today\'s hero, and no band', () => {
  it.each(['mobile', 'desktop'])('%s: no book — today\'s name line, its region name and figure label, and none of the band\'s parts', async (where) => {
    net.answer = { status: 200, body: { book: null } };
    await render(where);
    expect(book()).toBe('today');
    expect(band().getAttribute('aria-label')).toBe(COPY.shadow.stageLabel);
    expect(band().textContent).toContain(COPY.shadow.name);
    expect(propsOf(agentFigure()).label).toMatch(/^Shadow/);
    expect(document.querySelector('[data-hub-band-name], [data-hub-band-bar], [data-hub-band-status], [data-hub-band-figure], [data-hub-band-live]')).toBeNull();
    expect(archetypeFigure()).toBeNull();
    if (where === 'mobile') expect(document.querySelectorAll('[data-hub-summary]')).toHaveLength(3);
    else expect(document.querySelectorAll('[data-hub-area]')).toHaveLength(3);
  });
});

// ── Today's connector leaves with the hero's area list (review S2G-1) ─────────────────────────────────────────────────────────

describe('today\'s dotted connector leaves the moment the band takes the stage (review S2G-1)', () => {
  // jsdom gives every element a zero box, so the connector never draws in the other rows. Here the stage, the figure's box and the
  // area rings get boxes (CommandCenterHub.testIntegrity.jsdom.test.jsx's stub), so today's stage draws its connector.
  const rect = (left, top, width, height) => ({ x: left, y: top, left, top, width, height, right: left + width, bottom: top + height, toJSON() { return this; } });
  let kitRect;
  beforeEach(() => {
    kitRect = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function getBoundingClientRect() {
      if (this.matches('[data-hub-stage="desktop"], [data-hub-stage="tablet"], [data-hub-stage="stacked"]')) return rect(0, 0, 900, 420);
      if (this.matches('[data-shadow-box]')) return rect(26, 60, 340, 340);
      const button = this.parentElement;
      if (button?.matches('button[data-hub-area]') && button.firstElementChild === this) return rect(500, 100 + Number(button.getAttribute('data-hub-area')) * 84, 22, 22);
      return kitRect.call(this);
    };
  });
  afterEach(() => { Element.prototype.getBoundingClientRect = kitRect; });

  it.each(['desktop', 'tablet', 'stacked'])('%s: drawn before the book arrives, gone in the same render the band arrives (no resize needed), back when the book leaves', async (where) => {
    let answer;
    const pending = new Promise((resolve) => { answer = resolve; });
    net.answer = () => pending;
    await render(where);
    expect(book()).toBe('today');
    expect(document.querySelector('[data-hub-connector]')).not.toBeNull();
    answer({ status: 200, body: { book: viewOf('sample') } });
    await flush();
    expect(book()).toBe('book');
    expect(document.querySelector('[data-hub-connector]')).toBeNull();
    // The book leaves (a refocus read answers no book): today's stage, its area list and its connector come back.
    net.answer = { status: 200, body: { book: null } };
    vi.setSystemTime(NOW + REFOCUS_QUIET_MS + 1);
    act(() => { window.dispatchEvent(new Event('focus')); });
    await flush();
    expect(book()).toBe('today');
    expect(document.querySelectorAll('[data-hub-area]')).toHaveLength(3);
    expect(document.querySelector('[data-hub-connector]')).not.toBeNull();
  });
});

// ── Amendment J (the B7 fields build): the bar draws `use.text` (PH-106); the agent's name is the view's first (PH-107) ────────────────

describe('Amendment J PH-106: each desk\'s second line under the bar is its use.text, word for word; the hub adds no words', () => {
  const lineOf = (key) => bar().querySelector(`[data-hub-band-use="${key}"]`);
  const fillOf = (key) => bar().querySelector(`[data-hub-band-fill="${key}"]`);
  const partOf = (view, key) => view.split.parts.find((p) => p.key === key);
  const inUseCount = (s) => (String(s).match(/in use/g) ?? []).length;

  it.each(['mobile', 'desktop'].flatMap((w) => ['sample', 'full', 'settledToday', 'history', 'desksAdmit', 'newBook'].map((s) => [w, s])))('%s, the %s scene: each desk\'s line is its use.text exactly, and "in use" appears only as often as the server wrote it', async (where, scene) => {
    const view = viewOf(scene);
    net.answer = { status: 200, body: { book: view } };
    await render(where);
    for (const key of ['agent', 'archetype']) {
      const p = partOf(view, key);
      expect(typeof p.use.text, key).toBe('string');
      expect(lineOf(key)?.textContent, key).toBe(p.use.text);
      expect(partText(key), key).toBe(`${p.name} ${p.share.text}${p.use.text}`);
    }
    expect(inUseCount(bar().textContent)).toBe(inUseCount(`${partOf(view, 'agent').use.text} ${partOf(view, 'archetype').use.text}`));
  });

  it.each([['null', null], ['absent', undefined], ['empty', '']])('a desk whose use has no text (%s): its second line is drawn empty, its fill still from use.bar', async (_, text) => {
    const view = viewOf('sample');
    const agent = partOf(view, 'agent');
    if (text === undefined) delete agent.use.text;
    else agent.use.text = text;
    net.answer = { status: 200, body: { book: view } };
    await render('mobile');
    expect(lineOf('agent')).not.toBeNull();
    expect(lineOf('agent').textContent).toBe('');
    expect(partText('agent')).toBe('Atlas’s desk 70%');
    expect(fillOf('agent').style.width).toBe(`${agent.use.bar * 100}%`);
    // The other desk keeps its own words.
    expect(lineOf('archetype').textContent).toBe('All in use');
  });

  it('the hub reads no percent of its own: a use whose pct says otherwise still draws its use.text, and the pct is nowhere', async () => {
    const view = viewOf('sample');
    partOf(view, 'agent').use.pct = '99%';
    partOf(view, 'archetype').use.pct = '7%';
    net.answer = { status: 200, body: { book: view } };
    await render('desktop');
    expect(lineOf('agent').textContent).toBe('35% in use');
    expect(lineOf('archetype').textContent).toBe('All in use');
    expect(bar().textContent).not.toMatch(/99%|7%/);
  });

  it('a book worth nothing (pct and text null, bar 0): each desk draws an empty fill and an empty second line', async () => {
    const view = viewOf('newBook');
    for (const key of ['agent', 'archetype']) partOf(view, key).use = { ...partOf(view, key).use, pct: null, bar: 0, text: null };
    net.answer = { status: 200, body: { book: view } };
    await render('mobile');
    for (const key of ['agent', 'archetype']) {
      expect(fillOf(key)?.style.width, key).toBe('0%');
      expect(lineOf(key)?.textContent, key).toBe('');
    }
    expect(bar().textContent).not.toMatch(/in use|%.*%.*%.*%/);
  });
});

describe('Amendment J PH-107: the band names the agent by the view\'s agent.name, then the hub\'s own agent\'s name, then "Your agent"', () => {
  /** The rule's cases, in order: the view's name, the view's unusable name, no name in the view, an older view with no `agent`. */
  const CASES = [
    ['the view\'s name over the hub\'s', (v) => v, 'Atlas', 'Nova', { agentName: 'Nova' }],
    ['the view\'s name unusable by the rule: the hub\'s', (v) => ({ ...v, agent: { name: 'A'.repeat(21) } }), 'Atlas', 'Atlas', {}],
    ['no name in the view: the hub\'s', (v) => v, 'Atlas', 'Atlas', { agentName: null }],
    ['no agent field in the view: the hub\'s', (v) => { const { agent: _a, ...rest } = v; return rest; }, 'Atlas', 'Atlas', {}],
    ['neither usable: "Your agent"', (v) => v, '   ', BOOK_COPY.band.agentFallback, { agentName: null }],
  ];
  async function renderCase(where, [, shape, hubName, , opts]) {
    for (const x of mounted) x.unmount();
    mounted = [];
    localStorage.clear();
    r.agent = agentReady(hubName);
    net.answer = { status: 200, body: { book: shape(viewOf('sample', opts)) } };
    await render(where);
  }

  it.each(ALL_SITES)('%s: the name line, the half\'s spoken name and the band region\'s name, in each case of the rule', async (where) => {
    for (const c of CASES) {
      await renderCase(where, c);
      const [label, , , expected] = c;
      expect(nameBlock('agent').firstElementChild.textContent, label).toBe(expected);
      expect(band().querySelector('[data-hub-band-open="agent"]').getAttribute('aria-label').startsWith(`${expected}, `), label).toBe(true);
      expect(band().getAttribute('aria-label'), label).toBe(BOOK_COPY.band.label(expected, 'Trend Follower'));
    }
  });

  it('outside a shell (no buttons), the agent figure\'s own name follows the rule: the view\'s name, then the hub\'s, then "Your agent"', () => {
    for (const [label, shape, hubName, expected, opts] of CASES) {
      const scope = { layout: 'book', read: { status: 'ready', book: shape(viewOf('sample', opts)) } };
      const x = mount(
        <HubBookReadContext.Provider value={scope}>
          <HubAgentFormContext.Provider value={agentReady(hubName)}>
            <HubAgentForm size={96} />
          </HubAgentFormContext.Provider>
        </HubBookReadContext.Provider>,
      );
      expect(propsOf(agentFigure()).label, label).toBe(BOOK_COPY.band.agentFigure(expected, COPY.shadow.states.ambient));
      x.unmount();
    }
  });
});
