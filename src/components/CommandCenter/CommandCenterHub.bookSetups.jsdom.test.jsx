// @vitest-environment jsdom
//
// src/components/CommandCenter/CommandCenterHub.bookSetups.jsdom.test.jsx
//
// The portfolio hub's slice 5 — THE SETUPS TAB (spec docs/specs/20261126_COMMAND_CENTER_PORTFOLIO_HUB_BUILD_SPEC_V1.md §4 slice 5, §5,
// PH-7, PH-11; Amendment D PH-45). In the book layout the Setups tab is the archetype desk's own panel, drawn from the view alone, top to
// bottom: the heading line; who runs the short-term slot; the short-term slot's idea (its names, its day and its call, in the view's words — an open
// slot as the built open-slot sentence); then the desk's note with its date and what it considered, which are the Idea book's own Desks
// content (DesksTab), with its head and its calls turned off through the parts' options (the panel draws those itself, in its own order).
//   1. the sections in order, at every site, on a held short-term slot, an entering one and an open one;
//   2. the open slot: the built sentence, word for word, with the desk's name; and the idea in each state, in the view's words;
//   3. a failed check and a paused desk: the view's own words, nothing invented;
//   4. no word spec §5 bars and no "Shadow" in the panel, over every scene;
//   5. not drawn: no "Change", no strategy card, no control at all;
// and the parts' option: the Idea book's own screen still draws its Desks tab whole. The views are the server's own (buildBookView over the
// B5 scenes, whose agent is "Atlas" and whose book runs under "Trend Follower"), never hand-written JSON.

import React, { act } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../config/commandCenterPortfolioFlags', () => ({ COMMAND_CENTER_PORTFOLIO_HUB_ENABLED: true }));
vi.mock('../../config/practiceFieldScreenFlags', () => ({ PRACTICE_FIELD_SCREEN_ENABLED: true }));
vi.mock('../../config/sharedResearchFlags', () => ({ SHARED_RESEARCH_MODE: 'off', SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']), SHARED_RESEARCH_FORM_MODE: 'off' }));
vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal()), useReducedMotion: () => true }));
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
import BookSetups from './sections/BookSetups';
import IdeaBookScreen, { DesksTab } from '../PracticeField/IdeaBookScreen';
import { IdeaBookPartsOptions } from '../PracticeField/ideaBookPartsOptions';
import { IDEA_BOOK_COPY } from '../PracticeField/ideaBookCopy';
import { CallWord } from '../PracticeField/IdeaBookParts';
import { PORTFOLIO_HUB_COPY as BOOK } from './hub/hubCopy';
import { buildBookView } from '../../../api/_utils/practiceField/bookView.js';
import { BUYS_NEXT_WINDOW, DESK_NAMES, FAILED_CHECK, OPEN_SLOT } from '../../../api/_utils/practiceField/bookViewCopy.js';
import { hubSceneInput } from '../../../api/_utils/practiceField/__testsupport__/bookViewScenesHub.js';
import { SCENE_NAMES } from '../../../api/_utils/practiceField/__testsupport__/bookViewScenes.js';
import { click, injectTokens, installFakeLayout, mount, mountFakeBottomNav } from './__fixtures__/hubTestKit';
import useIdeaBook from '../PracticeField/useIdeaBook';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const NOW = Date.UTC(2026, 10, 27, 15, 0);
const UID = 'uid-A';
const ARCHETYPE = 'Trend Follower';
const DESK = 'Trend Follower’s desk';
const VIEWS = new Map();
/** The server-built view of a B5 scene, cached as JSON; `opts` reach hubSceneInput, `over` the view's input (agentOn). */
const viewOf = (scene, opts = {}, over = {}) => {
  const key = JSON.stringify([scene, opts, over]);
  if (!VIEWS.has(key)) VIEWS.set(key, JSON.stringify(buildBookView({ ...hubSceneInput(scene, opts), ...over })));
  return JSON.parse(VIEWS.get(key));
};
const deskOf = (view) => view.desks.find((d) => d.desk === 'archetype');
const shortCallOf = (view) => deskOf(view).calls.find((c) => c.slot === 'short');
const shortGroupOf = (view) => view.groups.find((g) => g.slot === 'short');
const agentReady = () => ({ status: 'ready', agent: { id: 'agent-a', ownerId: UID, name: 'Atlas', archetype: 'degen', stats: { gamesPlayed: 3 } }, ownerUid: UID, ownerEpoch: 2, readError: null, retry: vi.fn() });
const windowOf = () => ({ battles: [], status: 'ready', error: null, ownerUid: UID, ownerEpoch: 2, lastSuccessfulAt: NOW - 60000, generation: 1, reviews: {}, checking: false, refreshing: false, nextAttemptAt: null, carried: false, refresh: vi.fn() });
const hubOf = () => ({ activeBattles: [], activePoll: { epoch: 2, status: 'ready', ownerUid: UID, ownerEpoch: 2, lastSuccessfulAt: NOW - 30000, error: null, refreshing: false }, refreshActiveBattles: vi.fn(), openGame: vi.fn(), openFilmRoom: vi.fn() });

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
  r.agent = agentReady();
  r.window = windowOf();
  net.answer = { status: 404, body: { error: 'not_found' } };
  const x = mount(<ClearLastGood />);
  await flush();
  x.unmount();
  net.answer = { status: 200, body: { book: viewOf('full') } };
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
async function renderHub(where) {
  layout.state.hubWidth = SITE_WIDTH[where];
  const x = mount(<CommandCenterHub site={where === 'mobile' ? 'mobile' : 'desktop'} hub={hubOf()} />);
  mounted.push(x);
  await flush();
  return x;
}
const tabNamed = (label) => [...document.querySelectorAll('[data-hub-book-tabs] [role="tab"]')].find((t) => t.textContent === label);
/** The Setups panel as the hub draws it, after a tap on its tab. */
async function openSetups(where) {
  await renderHub(where);
  click(tabNamed(BOOK.tabs.setups));
  await flush();
  const panel = document.querySelector('[data-hub-book-panel="setups"]');
  expect(panel, `${where}: the Setups tab's panel`).not.toBeNull();
  return panel;
}
/** The panel on its own, as BookPanel hands it the view and the parts' layout. */
function renderPanel(view, partsLayout = 'p390') {
  const x = mount(<BookSetups view={view} layout={partsLayout} />);
  mounted.push(x);
  return x.host.querySelector('[data-hub-book-setups]');
}
const sections = (panel) => [...panel.querySelectorAll('[data-hub-setups]')].map((el) => el.getAttribute('data-hub-setups'));
const one = (panel, sel) => {
  const all = panel.querySelectorAll(sel);
  expect(all.length, sel).toBe(1);
  return all[0];
};
const textOf = (panel, sel) => panel.querySelector(sel)?.textContent ?? null;
const precedes = (a, b) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
const HEADING = `${DESK}: what it holds, what it wrote and what it considered.`;
const RUNS = `Runs your short-term slot · ${ARCHETYPE}`;

// ── 1. The sections, top to bottom ──────────────────────────────────────────────────────────────────────────────────────────────────

describe('the Setups panel, top to bottom, at every site (spec §4 slice 5)', () => {
  // [scene, the short-term slot's state, whether the desk wrote a note, whether it considered drafts]
  const SCENES = [
    ['full', 'call', true, false],
    ['desksAdmit', 'entering', true, true],
    ['newBook', 'open', false, false],
  ];
  for (const [scene, state, note, drafts] of SCENES) {
    it.each(['mobile', 'desktop', 'tablet', 'stacked'])(`%s, ${scene} (${state}): heading · who runs it · its idea · its note · what it considered`, async (where) => {
      net.answer = { status: 200, body: { book: viewOf(scene) } };
      const panel = await openSetups(where);
      const root = one(panel, '[data-hub-book-setups]');
      expect(sections(root)).toEqual(['heading', 'runs', 'idea', ...(note || drafts ? ['desk'] : [])]);
      expect(textOf(root, '[data-hub-setups="heading"]')).toBe(HEADING);
      expect(textOf(root, '[data-hub-setups="runs"]')).toBe(RUNS);
      expect(one(root, '[data-hub-setups="idea"]').getAttribute('data-hub-setups-state')).toBe(state);
      // The Desks content is the archetype's desk alone, with neither its own head (mark, name, lane) nor its calls.
      expect(root.querySelector('[data-ib-desk="shadow"]')).toBeNull();
      const desk = root.querySelector('[data-hub-setups="desk"]');
      if (!note && !drafts) {
        expect(desk).toBeNull();
        return;
      }
      const section = one(desk, '[data-ib-desk="archetype"]');
      expect(section.querySelector('[data-ib-desk-mark]')).toBeNull();
      expect(section.textContent).not.toContain(IDEA_BOOK_COPY.itsCalls);
      expect(section.textContent).not.toContain(deskOf(viewOf(scene)).lane);
      const view = viewOf(scene);
      const noteAt = section.textContent.indexOf(deskOf(view).note.text);
      expect(noteAt, 'the note').toBeGreaterThanOrEqual(0);
      expect(section.textContent).toContain(IDEA_BOOK_COPY.writtenAfter(deskOf(view).note.date));
      if (drafts) {
        const draftEls = [...section.querySelectorAll('[data-ib-draft]')];
        expect(draftEls.map((el) => el.getAttribute('data-ib-draft'))).toEqual(deskOf(view).passed.drafts.map((d) => d.outcome));
        expect(section.textContent.indexOf(IDEA_BOOK_COPY.passedOn)).toBeGreaterThan(noteAt);
      } else {
        expect(section.querySelector('[data-ib-draft]')).toBeNull();
      }
      // The idea sits before the desk's own words, the heading and the runs line before both.
      expect(precedes(one(root, '[data-hub-setups="runs"]'), one(root, '[data-hub-setups="idea"]'))).toBe(true);
      expect(precedes(one(root, '[data-hub-setups="idea"]'), section)).toBe(true);
    });
  }

  it.each(['p320', 'p390', 'desk'])('%s: the same sections in the same order, from the panel alone; the desktop caps its width, the phone does not', (partsLayout) => {
    const root = renderPanel(viewOf('desksAdmit'), partsLayout);
    expect(sections(root)).toEqual(['heading', 'runs', 'idea', 'desk']);
    expect(root.getAttribute('data-hub-setups-layout')).toBe(partsLayout);
    // Review S5T-5: 560 px on the desktop (the Idea book's own Desks tab's), none on the phone layouts.
    expect(root.style.maxWidth).toBe(partsLayout === 'desk' ? '560px' : 'none');
  });

  // Review S5T-5: in the hub, the panel takes the parts' layout of its site (hub/bookTabs.js bookPartsLayoutOf, PH-28).
  it.each([['mobile', 'p390'], ['desktop', 'desk'], ['tablet', 'p390'], ['stacked', 'p390']])('%s: the panel takes the parts\' layout of its site (%s)', async (where, partsLayout) => {
    const panel = await openSetups(where);
    const root = one(panel, '[data-hub-book-setups]');
    expect(root.getAttribute('data-hub-setups-layout')).toBe(partsLayout);
    expect(root.style.maxWidth).toBe(partsLayout === 'desk' ? '560px' : 'none');
  });

  // Review S5T-4: the server builds the drafts whatever the note (bookView.js desksOf), so a desk may have drafts and no note.
  it('a desk that considered drafts but wrote no note: the drafts are drawn, with no note above them', () => {
    const view = viewOf('desksAdmit');
    deskOf(view).note = null;
    const root = renderPanel(view);
    expect(sections(root)).toEqual(['heading', 'runs', 'idea', 'desk']);
    const section = one(root, '[data-hub-setups="desk"] [data-ib-desk="archetype"]');
    expect([...section.querySelectorAll('[data-ib-draft]')].map((el) => el.getAttribute('data-ib-draft'))).toEqual(deskOf(view).passed.drafts.map((d) => d.outcome));
    expect(section.textContent).not.toContain('written after the close');
    expect(section.textContent.startsWith(IDEA_BOOK_COPY.passedOn)).toBe(true);
  });

  it('each draft with its outcome and its reason, as the view says them (the Desks content\'s own drawing)', () => {
    const view = viewOf('desksAdmit');
    const root = renderPanel(view);
    const drafts = [...root.querySelectorAll('[data-ib-draft]')];
    expect(drafts).toHaveLength(deskOf(view).passed.drafts.length);
    deskOf(view).passed.drafts.forEach((d, i) => {
      expect(drafts[i].textContent).toContain(d.names);
      expect(drafts[i].textContent).toContain(`${d.outcome}${d.why ? `: ${d.why}` : ''}`);
    });
    expect(root.textContent).toContain(deskOf(view).passed.tally);
    // A refused draft carries its reason (B3-5).
    expect(deskOf(view).passed.drafts.some((d) => d.outcome === 'Refused' && d.why)).toBe(true);
  });
});

// ── 2. The short-term slot's idea, in the view's words ────────────────────────────────────────────────────────────────────────────────────

describe('the short-term slot\'s idea: its names, its day and its call, in the view\'s words', () => {
  it('an open short-term slot reads as the built open-slot sentence, word for word, with the desk\'s name', () => {
    const view = viewOf('newBook');
    const root = renderPanel(view);
    const idea = one(root, '[data-hub-setups="idea"]');
    expect(idea.getAttribute('data-hub-setups-state')).toBe('open');
    expect(textOf(idea, '[data-hub-setups-said]')).toBe(OPEN_SLOT.desks(DESK_NAMES.archetype(ARCHETYPE).name, true));
    expect(textOf(idea, '[data-hub-setups-said]')).toBe('Open. Trend Follower’s desk looks for an idea at tonight’s close.');
    expect(textOf(idea, '[data-hub-setups-said]')).toBe(shortCallOf(view).text);
    // An open slot has no names, no day and no call.
    for (const sel of ['[data-hub-setups-names]', '[data-hub-setups-day]', '[data-hub-setups-kind]', '[data-hub-setups-call]']) expect(idea.querySelector(sel), sel).toBeNull();
    expect(textOf(idea, '[data-hub-setups-slot]')).toBe('Short-term');
    expect(idea.textContent).toBe(`Short-term${OPEN_SLOT.desks(DESK, true)}`);
  });

  it('an open slot no desk looks at tonight (the agent off) reads the built "Open." alone', () => {
    const view = viewOf('newBook', {}, { agentOn: false });
    const root = renderPanel(view);
    expect(textOf(root, '[data-hub-setups-said]')).toBe(OPEN_SLOT.desks(DESK, false));
    expect(textOf(root, '[data-hub-setups-said]')).toBe('Open.');
  });

  it('a book with no archetype name: the band\'s fallback in the heading and the runs line, the server\'s in its sentence', () => {
    const view = viewOf('newBook', { epoch: null });
    expect(view.archetype).toBeNull();
    const root = renderPanel(view);
    expect(textOf(root, '[data-hub-setups="heading"]')).toBe('Your archetype’s desk: what it holds, what it wrote and what it considered.');
    expect(textOf(root, '[data-hub-setups="heading"]')).toBe(BOOK.setups.heading(BOOK.band.archetypeFallback));
    expect(textOf(root, '[data-hub-setups="runs"]')).toBe('Runs your short-term slot · Your archetype');
    expect(textOf(root, '[data-hub-setups-said]')).toBe(OPEN_SLOT.desks(DESK_NAMES.archetype(null).name, true));
    // The heading's desk name is the server's own desk name, both with a name and without (display agreement, BUILD_RULES §9).
    expect(textOf(root, '[data-hub-setups="heading"]').startsWith(`${deskOf(view).deskName}:`)).toBe(true);
    expect(textOf(renderPanel(viewOf('full')), '[data-hub-setups="heading"]').startsWith(`${deskOf(viewOf('full')).deskName}:`)).toBe(true);
  });

  it('a held idea: its slot, its names, its day, its call\'s word, the call itself and who wrote it when', () => {
    const view = viewOf('full');
    const call = shortCallOf(view).call;
    const idea = one(renderPanel(view), '[data-hub-setups="idea"]');
    expect(idea.getAttribute('data-hub-setups-state')).toBe('call');
    expect(textOf(idea, '[data-hub-setups-slot]')).toBe('Short-term');
    expect(textOf(idea, '[data-hub-setups-names]')).toBe('XOM · CVX');
    expect(textOf(idea, '[data-hub-setups-day]')).toBe(shortGroupOf(view).line);
    expect(textOf(idea, '[data-hub-setups-day]')).toBe('Day 2 of 10');
    expect(textOf(idea, '[data-hub-setups-kind]')).toBe('Hold');
    expect(textOf(idea, '[data-hub-setups-call]')).toBe(call.text);
    expect(textOf(idea, '[data-hub-setups-cap]')).toBe(IDEA_BOOK_COPY.afterClose(call.deskName, call.date));
    expect(textOf(idea, '[data-hub-setups-cap]')).toBe('Trend Follower’s desk · after the close, 27 Nov');
    expect(idea.querySelector('[data-hub-setups-said]')).toBeNull();
    expect(idea.querySelector('[data-hub-setups-selling]')).toBeNull();
    // Review S5W-3: the call and its caption are one figure, so who wrote it and when is tied to its words.
    const figure = one(idea, 'figure');
    expect(figure.querySelector('blockquote')).toBe(one(idea, '[data-hub-setups-call]'));
    expect(figure.querySelector('figcaption')).toBe(one(idea, '[data-hub-setups-cap]'));
  });

  it('an entering idea: its names, "Entering" and the built sentence for when it buys, a sentence as the Idea book draws it; no call', () => {
    const view = viewOf('desksAdmit');
    const idea = one(renderPanel(view), '[data-hub-setups="idea"]');
    expect(idea.getAttribute('data-hub-setups-state')).toBe('entering');
    expect(textOf(idea, '[data-hub-setups-names]')).toBe('XOM · CVX');
    expect(textOf(idea, '[data-hub-setups-day]')).toBe('Entering');
    // Review S5W-4: with its full stop, as the Idea book's Desks content draws the same row (`${c.text}.`).
    expect(textOf(idea, '[data-hub-setups-said]')).toBe(`${BUYS_NEXT_WINDOW}.`);
    expect(textOf(idea, '[data-hub-setups-said]')).toBe(`${shortCallOf(view).text}.`);
    expect(textOf(idea, '[data-hub-setups-said]')).toBe('Buys at the next session’s first window.');
    expect(idea.querySelector('[data-hub-setups-kind]')).toBeNull();
    expect(idea.querySelector('[data-hub-setups-call]')).toBeNull();
  });

  it.each([
    ['exitCalled', 'Exit'],
    ['reviewDate', 'Hold'],
  ])('%s: the call\'s word and its sale, in the sentence the Idea book\'s Desks content draws for the same row (review S5G-1)', (scene, kind) => {
    const view = viewOf(scene);
    const c = shortCallOf(view);
    const idea = one(renderPanel(view), '[data-hub-setups="idea"]');
    expect(textOf(idea, '[data-hub-setups-kind]')).toBe(kind);
    expect(textOf(idea, '[data-hub-setups-call]')).toBe(c.call.text);
    expect(textOf(idea, '[data-hub-setups-selling]')).toBe('Sells at the next session’s first window.');
    // The same words as the built Desks content's own drawing of this row.
    const desks = mount(<DesksTab view={{ ...view, desks: [deskOf(view)] }} focus="archetype" />);
    mounted.push(desks);
    expect(desks.host.textContent).toContain(textOf(idea, '[data-hub-setups-selling]'));
  });

  // Review S5R-1: the view gives the sale whatever the call (a review date's sale needs no desk). The panel draws it whenever the view
  // has it, as the Idea book's table row and its idea detail do; the Desks content's calls block draws it only beside a call that did not
  // fail. Pinned: with the agent off (no call) the sale is still said.
  it('a sale with no call (a review date with the agent off): the sale is still said, and no call is drawn', () => {
    const view = viewOf('reviewDate', {}, { agentOn: false, closeRow: null });
    const c = shortCallOf(view);
    expect(c.call).toBeNull();
    expect(c.selling).toEqual({ word: 'Review date', rest: 'sells at the next session’s first window' });
    const idea = one(renderPanel(view), '[data-hub-setups="idea"]');
    expect(textOf(idea, '[data-hub-setups-selling]')).toBe('Sells at the next session’s first window.');
    for (const sel of ['[data-hub-setups-kind]', '[data-hub-setups-call]', '[data-hub-setups-said]']) expect(idea.querySelector(sel), sel).toBeNull();
  });

  it('an Exit code did not carry out says so beside the call, in the view\'s words', () => {
    const view = viewOf('exitCalled');
    const c = shortCallOf(view);
    c.call.notCarriedOut = 'Code did not carry it out; the idea is unchanged.';
    const idea = one(renderPanel(view), '[data-hub-setups="idea"]');
    expect(textOf(idea, '[data-hub-setups-not-carried]')).toBe('Code did not carry it out; the idea is unchanged.');
    expect(precedes(one(idea, '[data-hub-setups-call]'), one(idea, '[data-hub-setups-not-carried]'))).toBe(true);
  });

  it.each([
    ['boughtToday', 'Bought today'],
    ['newToday', 'Entered today · 10 sessions'],
  ])('%s: its day is the view\'s line ("%s")', (scene, line) => {
    const view = viewOf(scene);
    const idea = one(renderPanel(view), '[data-hub-setups="idea"]');
    expect(textOf(idea, '[data-hub-setups-day]')).toBe(line);
    expect(textOf(idea, '[data-hub-setups-day]')).toBe(shortGroupOf(view).line);
    if (shortCallOf(view).call) expect(textOf(idea, '[data-hub-setups-call]')).toBe(shortCallOf(view).call.text);
    else expect(idea.querySelector('[data-hub-setups-call]')).toBeNull();
  });
});

// ── 3. A failed check and a paused desk ─────────────────────────────────────────────────────────────────────────────────────────────

describe('a failed check and a paused desk: the view\'s own words, nothing invented', () => {
  it('a failed check: the built failed-check sentence as the call (no word, no quote, no caption) and as the note, and nothing else', () => {
    const view = viewOf('failed');
    const sentence = FAILED_CHECK.sentence(DESK);
    expect(shortCallOf(view).call).toEqual({ failed: true, text: sentence, deskName: DESK });
    expect(deskOf(view).note).toEqual({ failed: true, text: sentence, date: '27 Nov' });
    const root = renderPanel(view);
    const idea = one(root, '[data-hub-setups="idea"]');
    expect(textOf(idea, '[data-hub-setups-said]')).toBe(sentence);
    for (const sel of ['[data-hub-setups-kind]', '[data-hub-setups-call]', '[data-hub-setups-cap]']) expect(idea.querySelector(sel), sel).toBeNull();
    // Every word the panel draws, in order: nothing beyond the view's and the panel's own.
    expect(root.textContent).toBe([HEADING, RUNS, 'Short-term', 'XOM · CVX', 'Day 2 of 10', sentence, sentence].join(''));
  });

  it.each(['paused', 'agentOff'])('%s: the desk wrote nothing at the close, so the panel shows its idea\'s names and day alone', (scene) => {
    const view = viewOf(scene);
    expect(shortCallOf(view).call).toBeNull();
    expect(deskOf(view).note).toBeNull();
    expect(deskOf(view).passed).toBeNull();
    const root = renderPanel(view);
    expect(sections(root)).toEqual(['heading', 'runs', 'idea']);
    expect(root.textContent).toBe([HEADING, RUNS, 'Short-term', 'XOM · CVX', 'Day 2 of 10'].join(''));
  });
});

// ── 4. No barred word, no "Shadow" ──────────────────────────────────────────────────────────────────────────────────────────────────

// Spec §5's words ("stop", "target", "progress mark", "plan", "setup" as a row's label, "strategy", "tests"), and the Partnership
// row's "remembers", as slice 3's rows bar them. "Setups" is the tab's name only (PH-31): the panel never says it.
const BARRED = /\b(?:stops?|targets?|progress marks?|plans?|setups?|strateg(?:y|ies)|tests?|remembers?)\b/i;
const NAMED = ['aria-label', 'aria-roledescription', 'aria-description', 'aria-valuetext', 'title', 'alt', 'placeholder'];
/**
 * The desk's own words in a view: its note and its call (the model's, unless the check failed, when they are code's fixed sentence) and
 * each draft's thesis. They are the server's and drawn as written (PH-45; B6-3 already takes the old desk names out of them), so the
 * barred-word scan reads around them and a row below proves each is drawn verbatim. "Shadow" is scanned in them too.
 */
function ownWordsOf(view) {
  const desk = deskOf(view);
  const call = shortCallOf(view)?.call;
  return [
    desk.note && !desk.note.failed ? desk.note.text : null,
    call && !call.failed ? call.text : null,
    ...(desk.passed?.drafts ?? []).map((d) => d.thesis),
  ].filter(Boolean);
}
/** Every word in the panel: each text node, and each named attribute, as drawn. */
function wordsIn(root) {
  const nodes = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) if (n.nodeValue.trim()) nodes.push(n);
  const labels = [root, ...root.querySelectorAll('*')].flatMap((el) => NAMED.map((a) => el.getAttribute(a)).filter(Boolean));
  return { nodes, labels };
}

describe('no word spec §5 bars and no "Shadow" in the panel, over every scene', () => {
  it.each(SCENE_NAMES)('%s, at every layout', (scene) => {
    for (const partsLayout of ['p320', 'p390', 'desk']) {
      const view = viewOf(scene);
      const own = ownWordsOf(view);
      const root = renderPanel(view, partsLayout);
      const { nodes, labels } = wordsIn(root);
      const hub = nodes.filter((n) => !own.includes(n.nodeValue)).map((n) => n.nodeValue);
      // The words read around are the desk's own, each where a desk's own words are drawn: the call, or a quote of the Desks content.
      for (const n of nodes.filter((x) => own.includes(x.nodeValue))) {
        expect(n.parentElement.matches('[data-hub-setups-call], blockquote'), `${scene}: "${n.nodeValue.slice(0, 40)}" sits in the desk's words`).toBe(true);
      }
      const all = [...hub, ...labels];
      expect(all.filter((s) => BARRED.test(s)), `${scene} ${partsLayout}: a word spec §5 bars`).toEqual([]);
      expect([...all, ...own].filter((s) => /shadow/i.test(s)), `${scene} ${partsLayout}: "Shadow"`).toEqual([]);
    }
  });

  it('the desk\'s own words are drawn exactly as the view gives them, each once', () => {
    for (const scene of SCENE_NAMES) {
      const view = viewOf(scene);
      const { nodes } = wordsIn(renderPanel(view));
      for (const words of ownWordsOf(view)) expect(nodes.filter((n) => n.nodeValue === words).length, `${scene}: "${words.slice(0, 40)}"`).toBe(1);
    }
  });

  it('the scan is not vacuous: it reads around the desk\'s words only, and a barred word anywhere else is caught', () => {
    // The scenes' own words do use a barred word ("One day against us is inside the plan."): the read-around is what keeps it out.
    const view = viewOf('full');
    expect(ownWordsOf(view).some((s) => BARRED.test(s))).toBe(true);
    // A barred word in the panel's own words, or in a label, is caught.
    expect(['Runs your short-term slot · Trend Follower', 'Its setup', 'Sold at its stop', 'Testing now'].filter((s) => BARRED.test(s))).toEqual(['Its setup', 'Sold at its stop']);
    const root = renderPanel(view);
    const planted = document.createElement('span');
    planted.textContent = 'Up next: a new plan';
    root.appendChild(planted);
    const { nodes } = wordsIn(root);
    expect(nodes.filter((n) => !ownWordsOf(view).includes(n.nodeValue)).map((n) => n.nodeValue).filter((s) => BARRED.test(s))).toEqual(['Up next: a new plan']);
  });
});

// ── 5. Not drawn ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** React's own handlers on an element (its props key), so a control that does nothing is seen even without a button. */
const handlersOf = (el) => {
  const key = Object.keys(el).find((k) => k.startsWith('__reactProps$'));
  return key ? Object.keys(el[key]).filter((p) => /^on[A-Z]/.test(p) && typeof el[key][p] === 'function') : [];
};
const CONTROL = 'button, a, input, select, textarea, summary, [role="button"], [role="link"], [role="tab"], [role="switch"], [role="checkbox"], [tabindex]';
const NOT_THIS_BUILD = /\b(?:Change|Up next|Testing now|playbook|strateg(?:y|ies)|Checked by code|tests?)\b/;

describe('not drawn: no "Change", no strategy card, no control at all (PH-7, PH-11)', () => {
  it.each(SCENE_NAMES)('%s: nothing in the panel is a control, has a handler, or says what this build does not have', (scene) => {
    const view = viewOf(scene);
    const root = renderPanel(view, 'desk');
    expect(root.querySelectorAll(CONTROL)).toHaveLength(0);
    expect([root, ...root.querySelectorAll('*')].flatMap((el) => handlersOf(el).map((h) => `${el.tagName}.${h}`))).toEqual([]);
    const { nodes, labels } = wordsIn(root);
    const own = ownWordsOf(view);
    expect([...nodes.map((n) => n.nodeValue).filter((s) => !own.includes(s)), ...labels].filter((s) => NOT_THIS_BUILD.test(s))).toEqual([]);
  });

  it('at every site, inside the hub too: the panel holds no control (the tab row is outside it)', async () => {
    for (const where of ['mobile', 'desktop']) {
      net.answer = { status: 200, body: { book: viewOf('desksAdmit') } };
      const panel = await openSetups(where);
      const root = one(panel, '[data-hub-book-setups]');
      expect(root.querySelectorAll(CONTROL), where).toHaveLength(0);
      expect([root, ...root.querySelectorAll('*')].flatMap(handlersOf), where).toEqual([]);
      for (const x of mounted) x.unmount();
      mounted = [];
    }
  });

  it('the handler scan bites: a planted handler is seen', () => {
    const x = mount(<div data-probe=""><span onClick={() => {}}>x</span></div>);
    mounted.push(x);
    expect(handlersOf(x.host.querySelector('[data-probe] span'))).toEqual(['onClick']);
    expect('Change'.match(NOT_THIS_BUILD)).not.toBeNull();
    expect('nothing changed.'.match(NOT_THIS_BUILD)).toBeNull();
  });
});

// ── The parts' option: the Idea book's own screen is unchanged ──────────────────────────────────────────────────────────────────────

describe('the parts\' option: only a host that sets it loses the Desks content\'s head and calls', () => {
  it('the Idea book\'s own screen still draws its Desks tab whole: the mark, the name, the lane and the calls', () => {
    const view = viewOf('desksAdmit');
    const x = mount(<IdeaBookScreen read={{ status: 'ready', book: view }} width={390} initial={{ tab: 'desks', desk: 'archetype' }} />);
    mounted.push(x);
    const section = x.host.querySelector('[data-ib-desk="archetype"]');
    expect(section.querySelector('[data-ib-desk-mark="archetype"]')).not.toBeNull();
    expect(section.textContent).toContain(deskOf(view).lane);
    expect(section.textContent).toContain(IDEA_BOOK_COPY.itsCalls);
    expect(section.textContent).toContain(`${BUYS_NEXT_WINDOW}.`);
    expect(x.host.querySelector('[data-ib-desk="shadow"]')).not.toBeNull();
  });

  it('with the option set, the Desks content is the note and the drafts alone, drawn exactly as without it', () => {
    const view = viewOf('desksAdmit');
    const desks = [deskOf(view)];
    const whole = mount(<DesksTab view={{ ...view, desks }} focus="archetype" />);
    const part = mount(<IdeaBookPartsOptions.Provider value={{ deskHeadAndCalls: false }}><DesksTab view={{ ...view, desks }} focus="archetype" /></IdeaBookPartsOptions.Provider>);
    mounted.push(whole, part);
    const [a, b] = [whole.host.querySelector('[data-ib-desk]'), part.host.querySelector('[data-ib-desk]')];
    // Without the option: head, note, calls, drafts. With it: note and drafts, the same elements.
    expect(a.children).toHaveLength(4);
    expect(b.children).toHaveLength(2);
    expect(b.children[0].outerHTML).toBe(a.children[1].outerHTML);
    expect(b.children[1].outerHTML).toBe(a.children[3].outerHTML);
    // Any other value of the option, or none, draws the whole: only `false` turns them off.
    for (const value of [{}, { deskHeadAndCalls: true }, { cash: false }, null]) {
      const y = mount(<IdeaBookPartsOptions.Provider value={value}><DesksTab view={{ ...view, desks }} focus="archetype" /></IdeaBookPartsOptions.Provider>);
      mounted.push(y);
      expect(y.host.querySelector('[data-ib-desk]').children, JSON.stringify(value)).toHaveLength(4);
    }
  });
});

// ── The round before the flip: the Idea book's own parts (the integration report's Q-1; the Fable cumulative review §G) ─────────

describe('the round before the flip: Setups draws the Idea book\'s own parts — the call\'s word, its caption and the desk\'s mark', () => {
  it.each([
    ['exitCalled', 'Exit'],
    ['reviewDate', 'Hold'],
    ['full', 'Hold'],
  ])('%s: the call\'s word is the built CallWord, drawn exactly as the Idea book draws it (%s)', (scene, kind) => {
    const view = viewOf(scene);
    const idea = one(renderPanel(view), '[data-hub-setups="idea"]');
    const word = one(idea, '[data-hub-setups-kind]');
    const built = mount(<CallWord kind={kind} />);
    mounted.push(built);
    expect(word.innerHTML).toBe(built.host.innerHTML);
    expect(word.textContent).toBe(kind);
  });

  it('Exit is drawn solid and Hold is not, as the Idea book draws them (the review: "Exit drawn like Hold")', () => {
    const fill = (scene) => one(one(renderPanel(viewOf(scene)), '[data-hub-setups="idea"]'), '[data-hub-setups-kind]').firstElementChild.style.background;
    expect(fill('exitCalled')).not.toBe(fill('reviewDate'));
    expect(fill('reviewDate')).toBe('transparent');
  });

  it('the call\'s caption is IDEA_BOOK_COPY.afterClose itself: the hub\'s copy holds no caption of its own', () => {
    expect(Object.hasOwn(BOOK.setups, 'callCap')).toBe(false);
    expect(Object.keys(BOOK.setups).sort()).toEqual(['heading', 'runsLabel', 'runsSep']);
    for (const scene of ['full', 'exitCalled', 'reviewDate']) {
      const view = viewOf(scene);
      const call = shortCallOf(view).call;
      const idea = one(renderPanel(view), '[data-hub-setups="idea"]');
      expect(textOf(idea, '[data-hub-setups-cap]'), scene).toBe(IDEA_BOOK_COPY.afterClose(call.deskName, call.date));
    }
  });

  // Amendment G PH-81 (the cleanup after the flip; fix round Q-5): the desk mark is hidden from screen readers everywhere in the hub, as
  // the band sheets hide theirs, because the desk's name is written beside it. The hidden node is the mark's own wrapper, never the line,
  // whose words must still be read.
  it.each(SCENE_NAMES)('%s: "Runs your short-term slot" draws the built DeskMark in a wrapper hidden from screen readers; the line itself is read', (scene) => {
    // Review (test lens T4): no early return — every scene builds a view with desks.
    const view = viewOf(scene);
    expect(Array.isArray(view.desks)).toBe(true);
    const runs = one(renderPanel(view), '[data-hub-setups="runs"]');
    const desk = deskOf(view);
    const marks = runs.querySelectorAll('[data-ib-desk-mark]');
    if (!desk) { expect(marks).toHaveLength(0); return; }
    expect(marks).toHaveLength(1);
    expect(marks[0].getAttribute('data-ib-desk-mark')).toBe('archetype');
    const hidden = marks[0].closest('[aria-hidden="true"]');
    expect(hidden).not.toBeNull();
    expect(hidden.hasAttribute('data-hub-setups-desk-mark')).toBe(true);
    expect(runs.closest('[aria-hidden="true"]')).toBeNull();
    // Every word of the line sits outside the hidden wrapper. (Its text nodes: since Amendment J PH-108 the line's parts are each kept
    // whole, a part holding the kept "short-term slot" beside its own words.)
    const words = [];
    const walker = document.createTreeWalker(runs, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) if (!n.parentElement.closest('[data-hub-setups-desk-mark]') && n.nodeValue) words.push(n);
    expect(words.map((n) => n.nodeValue).join('')).toBe(runs.textContent);
    for (const n of words) expect(n.parentElement.closest('[aria-hidden="true"]')).toBeNull();
    // The line's words are unchanged: the mark carries no text.
    expect(runs.textContent).toBe(`${BOOK.setups.runsLabel}${BOOK.setups.runsSep}${view.archetype?.name ?? BOOK.band.archetypeFallback}`);
  });
});
