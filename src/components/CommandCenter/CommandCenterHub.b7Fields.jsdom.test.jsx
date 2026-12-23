// @vitest-environment jsdom
//
// src/components/CommandCenter/CommandCenterHub.b7Fields.jsdom.test.jsx
//
// The portfolio hub drawing Practice Field B7's fields (Amendment J, docs/specs/20261203_COMMAND_CENTER_PORTFOLIO_HUB_SPEC_V1_AMENDMENT_J.md),
// in the connected hub, switch on, for a book owner (the decision 'book'):
//   - PH-107: the agent's name is the view's `agent.name`, then the hub's own agent's name, then the fallback, in the places outside the
//     band that use the band's rule: the agent's sheet, the Deploy card's title, the armory's centre label and the Huddle sheet's eyebrow
//     (the band, its spoken names and the agent figure's name are in CommandCenterHub.bookBand.jsdom.test.jsx); and, since Amendment K
//     PH-113, the Loadout sheet's identity row where it opens from the book layout (today's Loadout, with no book, draws as before);
//   - PH-108: at 320 with a 20-letter agent name, every slot word ("Short-term", "Medium-term", "Long-term", and the hub's own
//     "short-term slot") starts a box of its own on every surface a book owner reaches, so the only place a line can break before it is
//     the box's edge, and the browser never breaks it at its hyphen while it fits its line. jsdom lays nothing out: this row pins the
//     structure; the real browser's census is slotWords.browser.test.js. The structural rule's limits (the review's B7F-L3-4): it reads
//     inline styles only; it takes a flex or grid item as a box that fits its line, though a shrunk item narrower than its word could
//     still break it at the hyphen; and it does not model the pretty or balanced wrapping a style may ask for (its property is not
//     written here: Tailwind reads test files, and would mint it into the app's CSS). Those are the browser census's to see, at the
//     widths it measures.
// The Huddle reader is mocked here (the flag on, the service stubbed, as CommandCenterHub.bookLayoutHuddle.jsdom.test.jsx does).
// The views are the server's own (buildBookView over the B5 scenes), never hand-written JSON.

import React, { act } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../config/commandCenterPortfolioFlags', () => ({ COMMAND_CENTER_PORTFOLIO_HUB_ENABLED: true }));
vi.mock('../../config/practiceFieldScreenFlags', () => ({ PRACTICE_FIELD_SCREEN_ENABLED: true }));
vi.mock('../../config/sharedResearchFlags', () => ({ SHARED_RESEARCH_MODE: 'off', SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']), SHARED_RESEARCH_FORM_MODE: 'off' }));
vi.mock('../../config/huddleFlags', () => ({ DRB_HUDDLE_ENABLED: true }));
vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal()), useReducedMotion: () => true }));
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
const service = vi.hoisted(() => ({
  fetchHuddleToday: vi.fn(), confirmHuddlePlan: vi.fn(), skipHuddlePlan: vi.fn(),
  issueHuddlePlayback: vi.fn(), sendHuddleEvent: vi.fn(async () => ({ ok: true })), fetchHuddleHistory: vi.fn(async () => []),
}));
vi.mock('../../services/huddleService', () => service);
const net = vi.hoisted(() => ({ book: null }));
vi.mock('../../utils/fetchWithAuth', () => ({
  fetchWithAuth: async (url) => (String(url) === '/api/practice-field/book'
    ? { ok: true, status: 200, json: async () => ({ book: net.book }) }
    : { ok: false, status: 404, json: async () => ({ error: 'not_found' }) }),
}));

import CommandCenterHub from './CommandCenterHub';
import { ARMORY_COPY, HUB_COPY, PORTFOLIO_HUB_COPY as BOOK_COPY } from './hub/hubCopy';
import { LOADOUT_COPY } from '../../constants/loadoutCopy';
import { buildBookView } from '../../../api/_utils/practiceField/bookView.js';
import { hubSceneInput } from '../../../api/_utils/practiceField/__testsupport__/bookViewScenesHub.js';
import { byRole, click, injectTokens, installFakeLayout, mount, mountFakeBottomNav, press } from './__fixtures__/hubTestKit';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// Fri Nov 27 2026, 9:00 AM ET: before the open, the day's Huddle ready.
const NOW = Date.UTC(2026, 10, 27, 14, 0);
const iso = (ms) => new Date(ms).toISOString();
const HUDDLE = {
  etDate: '2026-11-27', status: 'ready', session: { etDate: '2026-11-27', openMs: Date.UTC(2026, 10, 27, 14, 30), closeMs: Date.UTC(2026, 10, 27, 21, 0) },
  audio: null, script: { beats: [{ id: 'tape', text: 'The tape was firm.', source: 'model' }] }, cards: [], evidence: [], names: [],
  plan: { status: 'proposed', revision: 'r1', current: { stances: [{ kind: 'HOLD', ticker: 'AAA' }], lines: [] }, confirmations: [], battles: [], eventLabels: {} },
};
const viewOf = (scene, opts) => JSON.parse(JSON.stringify(buildBookView(hubSceneInput(scene, opts))));
const agentReady = (name) => ({ status: 'ready', agent: { id: 'agent-a', ownerId: 'uid-A', name, archetype: 'degen', stats: { gamesPlayed: 3 } }, ownerUid: 'uid-A', ownerEpoch: 2, readError: null, retry: vi.fn() });

let layout;
let removeTokens;
let removeNav;
let mounted = [];
let errorSpy;
beforeAll(() => { removeTokens = injectTokens(); });
afterAll(() => { removeTokens(); });
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  sessionStorage.clear();
  localStorage.clear();
  net.book = viewOf('sample');
  r.agent = agentReady('Atlas');
  r.window = { battles: [], status: 'ready', error: null, ownerUid: 'uid-A', ownerEpoch: 2, lastSuccessfulAt: NOW - 60000, generation: 1, reviews: {}, checking: false, refreshing: false, nextAttemptAt: null, carried: false, refresh: vi.fn() };
  service.fetchHuddleToday.mockResolvedValue({ asOf: iso(NOW), huddle: HUDDLE });
  service.fetchHuddleHistory.mockResolvedValue([]);
  layout = installFakeLayout();
  removeNav = mountFakeBottomNav();
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  for (const x of mounted) x.unmount();
  mounted = [];
  sessionStorage.clear();
  localStorage.clear();
  removeNav();
  layout.restore();
  errorSpy.mockRestore();
  vi.clearAllMocks();
  vi.useRealTimers();
});

const flush = () => act(async () => { for (let i = 0; i < 8; i += 1) await Promise.resolve(); });
const SITE_WIDTH = Object.freeze({ mobile: 390, mobile320: 320, desktop: 1216 });
async function render(where) {
  layout.state.hubWidth = SITE_WIDTH[where];
  const site = where.startsWith('mobile') ? 'mobile' : 'desktop';
  const x = mount(<CommandCenterHub site={site} hub={{ activeBattles: [], activePoll: { epoch: 2, status: 'ready', ownerUid: 'uid-A', ownerEpoch: 2, lastSuccessfulAt: NOW - 30000, error: null, refreshing: false }, refreshActiveBattles: vi.fn(), openGame: vi.fn(), openFilmRoom: vi.fn(), onOpenForge: vi.fn(), setScreen: vi.fn() }} />);
  mounted.push(x);
  await flush();
  await flush();
  return x;
}
/** One render after another in a row: the last one's view stored by the Idea book's reader seeds the next mount, so it is cleared. */
async function rerender(where) {
  for (const x of mounted) x.unmount();
  mounted = [];
  sessionStorage.clear();
  localStorage.clear();
  return render(where);
}
const dialogs = () => [...document.querySelectorAll('[role="dialog"]')];
const dialogNamed = (name) => dialogs().find((d) => d.getAttribute('aria-label') === name) ?? null;
const half = (who) => document.querySelector(`[data-hub-band-open="${who}"]`);
const deployOpener = () => byRole(document.querySelector('[data-hub-slot="deploy"]'), 'button', LOADOUT_COPY.openCard)[0];
const huddleDialog = () => dialogs().find((d) => d.textContent.includes('The tape was firm.')) ?? null;
async function closeAll() {
  for (let i = 0; i < 4 && dialogs().length; i += 1) {
    press(dialogs()[dialogs().length - 1], 'Escape');
    await flush();
  }
}

// ── PH-107: the name rule, everywhere the band's rule is used outside the band ──────────────────────────────────────────────────

describe('Amendment J PH-107: the agent\'s sheet, the Deploy card, the armory and the Huddle sheet name the agent by the view\'s agent.name first', () => {
  /** The rule's cases, in order (the band's own rows have the same five): the view's name over the hub's, the view's unusable, none in the view, an older view with no `agent`, neither usable. */
  const CASES = [
    ['the view\'s name over the hub\'s', (v) => v, 'Atlas', 'Nova', { agentName: 'Nova' }],
    ['the view\'s name unusable by the rule: the hub\'s', (v) => ({ ...v, agent: { name: 'A'.repeat(21) } }), 'Atlas', 'Atlas', {}],
    ['no name in the view: the hub\'s', (v) => v, 'Atlas', 'Atlas', { agentName: null }],
    ['no agent field in the view: the hub\'s', (v) => { const { agent: _a, ...rest } = v; return rest; }, 'Atlas', 'Atlas', {}],
    ['neither usable: the fallback', (v) => v, '   ', null, { agentName: null }],
  ];
  async function renderCase(where, [, shape, hubName, , opts]) {
    r.agent = agentReady(hubName);
    net.book = shape(viewOf('sample', opts));
    await rerender(where);
    expect(document.querySelector('[data-hub-layout]').getAttribute('data-hub-layout')).toBe('book');
  }

  // One row per site and case: each row mounts the whole hub once, so a row stays well inside the default row timeout under load.
  const ROWS = (sites) => sites.flatMap((where) => CASES.map((c) => [where, c[0], c]));

  it.each(ROWS(['mobile', 'desktop']))('%s: the agent\'s sheet\'s eyebrow, %s ("Your agent" with neither)', async (where, label, c) => {
    await renderCase(where, c);
    const [, , , expected] = c;
    click(half('agent'));
    await flush();
    const sheet = dialogNamed(BOOK_COPY.agentSheet.title);
    expect(sheet, label).not.toBeNull();
    expect(sheet.textContent.startsWith(`${expected ?? BOOK_COPY.band.agentFallback}${BOOK_COPY.agentSheet.title}`), label).toBe(true);
  });

  it.each(ROWS(['desktop']))('%s: the Deploy card\'s title and the armory\'s centre label, %s ("your agent", "Your agent" with neither)', async (where, label, c) => {
    await renderCase(where, c);
    const [, , , expected] = c;
    expect(document.querySelector('[data-hub-slot="deploy"]').textContent, label).toContain(BOOK_COPY.named.deployTitle(expected ?? BOOK_COPY.named.agentFallback));
    click(deployOpener());
    await flush();
    click(byRole(dialogNamed(BOOK_COPY.loadoutSheet), 'button', LOADOUT_COPY.changeArmor(LOADOUT_COPY.games.baggerbomb))[0]);
    await flush();
    const armory = dialogNamed(ARMORY_COPY.title);
    expect(armory, label).not.toBeNull();
    expect(armory.textContent, label).toContain(BOOK_COPY.named.armoryCentre(expected ?? BOOK_COPY.band.agentFallback));
    await closeAll();
  });

  it.each(ROWS(['mobile', 'desktop']))('%s: the Huddle sheet\'s eyebrow, %s ("your agent" with neither)', async (where, label, c) => {
    await renderCase(where, c);
    const [, , , expected] = c;
    await act(async () => { click(document.querySelector('[data-hub-huddle-chip] button')); await Promise.resolve(); });
    const dialog = huddleDialog();
    expect(dialog, label).toBeTruthy();
    expect(dialog.textContent, label).toContain(BOOK_COPY.named.huddleEyebrow(expected ?? BOOK_COPY.named.agentFallback));
  });
});

// ── Amendment K PH-113: the Loadout sheet's identity row ──────────────────────────────────────────────────────────────────────

describe('Amendment K PH-113: the Loadout sheet\'s identity row names the agent by PH-107\'s rule from the book layout, and as before without a book', () => {
  // The hub's own agent's name is given with spaces round it, so a row that draws the hub's name as stored (main's row) and one that takes
  // it by the band's rule (trimmed) draw different words: each case below tells the two apart. The fallback is the row's own, with its
  // own case ("Your agent", HUB_COPY.loadout.agentFallback), not the band's.
  const HUB_NAME = '  Atlas  ';
  const CASES = [
    ['the view\'s name over the hub\'s', (v) => v, HUB_NAME, 'Nova', { agentName: 'Nova' }],
    ['the view\'s name unusable by the rule: the hub\'s', (v) => ({ ...v, agent: { name: 'A'.repeat(21) } }), HUB_NAME, 'Atlas', {}],
    ['no name in the view: the hub\'s', (v) => v, HUB_NAME, 'Atlas', { agentName: null }],
    ['no agent field in the view: the hub\'s', (v) => { const { agent: _a, ...rest } = v; return rest; }, HUB_NAME, 'Atlas', {}],
    ['neither usable (the hub\'s past 20 code points): the row\'s own fallback', (v) => v, 'B'.repeat(21), null, { agentName: null }],
  ];
  /** The Loadout sheet's opener: the strip's status button on the phone, the Deploy card's loadout line on the desktop (PH-17). */
  const loadoutOpener = (where) => (where === 'mobile' ? byRole(document.querySelector('[data-hub-strip]'), 'button', /Open loadout$/)[0] : deployOpener());
  /** The identity row's drawn name, and the names of its record buttons. */
  const identityOf = (root) => {
    const rows = [...root.querySelectorAll('[data-hub-loadout-identity]')];
    expect(rows).toHaveLength(1);
    return { name: rows[0].firstElementChild.textContent, buttons: byRole(rows[0], 'button').map((b) => b.getAttribute('aria-label')) };
  };

  it.each(['mobile', 'desktop'].flatMap((where) => CASES.map((c) => [where, c[0], c])))('%s, from the book layout: %s', async (where, label, [, shape, hubName, expected, opts]) => {
    r.agent = agentReady(hubName);
    net.book = shape(viewOf('sample', opts));
    await rerender(where);
    expect(document.querySelector('[data-hub-layout]').getAttribute('data-hub-layout')).toBe('book');
    click(loadoutOpener(where));
    await flush();
    const sheet = dialogNamed(BOOK_COPY.loadoutSheet);
    expect(sheet, label).not.toBeNull();
    const name = expected ?? HUB_COPY.loadout.agentFallback;
    expect(identityOf(sheet), label).toEqual({ name, buttons: [HUB_COPY.loadout.recordLabel(name)] });
  });

  // Without a book (the switch on, the read answered with none), today's Loadout tab and area draw the row as main does: the hub's name
  // as stored, spaces and all, even past the band's 20 code points; "Your agent" only when it holds nothing.
  const TODAY = [
    ['a plain name', 'Atlas', 'Atlas'],
    ['a name with spaces round it, as stored', HUB_NAME, HUB_NAME],
    ['a name past 20 code points, as stored', 'B'.repeat(21), 'B'.repeat(21)],
    ['a blank name: "Your agent"', '   ', null],
  ];
  it.each(['mobile', 'desktop'].flatMap((where) => TODAY.map((c) => [where, c[0], c])))('%s, no book: today\'s Loadout draws %s', async (where, label, [, hubName, expected]) => {
    r.agent = agentReady(hubName);
    net.book = null;
    await rerender(where);
    expect(document.querySelector('[data-hub-layout]').getAttribute('data-hub-layout')).toBe('today');
    if (where === 'mobile') {
      click(byRole(document, 'tab', HUB_COPY.phoneTabs.loadout)[0]);
      await flush();
    }
    const panel = document.querySelector('[data-hub-panel="loadout"]');
    expect(panel, label).not.toBeNull();
    const name = expected ?? HUB_COPY.loadout.agentFallback;
    expect(identityOf(panel), label).toEqual({ name, buttons: [HUB_COPY.loadout.recordLabel(name)] });
  });
});

// ── PH-108: no slot word breaks inside itself ─────────────────────────────────────────────────────────────────────────────

/** A slot word: the server's three slot names, and the hub's own role words. The desks' own prose ("short-term leader") is not one. */
const SLOT_WORD = /\b(?:Short|Medium|Long)-term\b|\bshort-term slot\b/g;
const BLOCK_TAGS = new Set(['DIV', 'P', 'LI', 'UL', 'OL', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'FIGURE', 'FIGCAPTION', 'BLOCKQUOTE', 'BUTTON', 'SECTION', 'HEADER', 'FOOTER', 'NAV', 'ARTICLE', 'TABLE', 'TR', 'TD', 'TH', 'DL', 'DT', 'DD']);
// The display values the hub and the Idea book draw inline (every one of them, by a search of both folders): each but `contents` makes a
// box. (No other display word is written here: Tailwind reads test files too, and a new display word would mint a class into the app's
// CSS, so the build would differ from main's.)
const BOX_DISPLAYS = new Set(['block', 'flex', 'grid', 'inline-block', 'inline-flex', '-webkit-box']);
const FLEX_DISPLAYS = new Set(['flex', 'grid', 'inline-flex']);
const NO_BOX = 'contents';
/** The element a child is laid out in: its parent, or past a parent drawn as no box of its own, that parent's. */
const layoutParent = (el) => {
  let p = el.parentElement;
  while (p && p.style.display === NO_BOX) p = p.parentElement;
  return p;
};

/** The box a text node is laid out in: its nearest block element, an element drawn as a box by its own style, or a flex or grid item. */
function boxOf(node) {
  for (let el = node.parentElement; el; el = el.parentElement) {
    if (el.style.display === NO_BOX) continue;
    if (BLOCK_TAGS.has(el.tagName) || BOX_DISPLAYS.has(el.style.display)) return el;
    const parent = layoutParent(el);
    if (parent && FLEX_DISPLAYS.has(parent.style.display)) return el;
  }
  return document.body;
}
/** Block-level displays: the line box a word sits in ends at the nearest element drawn with one (or a block tag drawn as itself). */
const BLOCK_LEVEL = new Set(['block', 'flex', 'grid', '-webkit-box']);
/** Every inline block between a text node and its line's block is capped at its line (max-width 100%), or one could run past it. */
function cappedUp(node) {
  for (let el = node.parentElement; el; el = el.parentElement) {
    if (el.style.display === 'inline-block' && el.style.maxWidth !== '100%') return false;
    if (BLOCK_LEVEL.has(el.style.display) || (BLOCK_TAGS.has(el.tagName) && !el.style.display)) return true;
  }
  return true;
}
const hidden = (el) => {
  for (let n = el; n; n = n.parentElement) if (n.style?.display === 'none' || n.hidden) return true;
  return false;
};
const where = (el) => {
  for (let n = el; n; n = n.parentElement) {
    for (const a of n.getAttributeNames()) if (a.startsWith('data-hub') || a.startsWith('data-ib')) return `${a}=${n.getAttribute(a)}`;
    if (n.getAttribute('role') === 'dialog') return `dialog ${n.getAttribute('aria-label') ?? ''}`;
  }
  return '?';
};
/**
 * Every visible slot word under `root`: where it sits, and whether it starts its box (nothing but white space before it there). A box
 * drawn inline-block must be capped at its line (max-width 100%), or a box wider than its line would run past it instead of breaking.
 */
function slotWords(root) {
  const out = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (hidden(n.parentElement)) continue;
    for (const m of n.nodeValue.matchAll(SLOT_WORD)) {
      const box = boxOf(n);
      let before = '';
      const inBox = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
      for (let t = inBox.nextNode(); t && t !== n; t = inBox.nextNode()) before += t.nodeValue;
      before += n.nodeValue.slice(0, m.index);
      const capped = cappedUp(n);
      out.push({ word: m[0], where: where(n.parentElement), starts: /^\s*$/.test(before), capped, line: box.textContent.replace(/\s+/g, ' ').trim().slice(0, 80) });
    }
  }
  return out;
}

describe('Amendment J PH-108: at 320 with a 20-letter agent name, every slot word starts a box of its own, wherever the hub draws it', () => {
  const NAMES = ['Constantinopolitanus', 'Mary-Kate Washington'];
  const SCENES = ['sample', 'full', 'settledToday', 'history', 'desksAdmit'];

  // Each surface is read under its own root (the band, the open tab's panel, the sheet opened by name), so a slot word the band always
  // draws ("runs your short-term slot") cannot stand in for a tab or a sheet that drew none (the review's B7F-L3-1 and L3-2). What the
  // scene's view holds says what must be reached: its slot groups, its considered drafts and its finished ideas (L3-3).
  it.each(NAMES.flatMap((name) => SCENES.map((scene) => [name, scene])))('%s, %s: the page, each slot opened, every tab, the result, the agent\'s and the archetype\'s sheets', async (name, scene) => {
    expect([...name]).toHaveLength(20);
    // The hub's own agent has another name: the view's comes first (PH-107), so the 20-letter name is the one drawn.
    r.agent = agentReady('Atlas');
    net.book = viewOf(scene, { agentName: name });
    const view = net.book;
    await render('mobile320');
    expect(document.querySelector('[data-hub-layout]').getAttribute('data-hub-layout')).toBe('book');
    const seen = [];
    const look = (state, root) => {
      expect(root, state).toBeTruthy();
      for (const w of slotWords(root)) seen.push({ state, ...w });
    };
    const panel = (id) => document.querySelector(`[data-hub-book-panel="${id}"]`);
    const tab = async (id) => { click(document.querySelector(`[data-hub-book-tabs] [data-hub-book-tab="${id}"]`)); await flush(); };
    look('the band', document.querySelector('[data-hub-stage]'));
    look('overview', panel('overview'));
    const groups = () => [...document.querySelectorAll('[data-hub-book-panel="overview"] [data-ib="positions"] [data-ib-group] > button[aria-expanded]')];
    // The slot headers: at least one per slot group the view holds (a group's own rows open too).
    expect(groups().length, 'the slot headers').toBeGreaterThanOrEqual(view.groups.length);
    for (let i = 0; i < groups().length; i += 1) {
      click(groups()[i]);
      await flush();
      look(`overview, slot ${i} open`, panel('overview'));
      click(groups()[i]);
      await flush();
    }
    await tab('ideas');
    look('ideas', panel('ideas'));
    const considered = document.querySelector('[data-hub-book-considered-toggle]');
    expect(Boolean(considered), 'the considered drafts').toBe(view.desks.some((d) => (d.passed?.drafts ?? []).length > 0));
    if (considered) { click(considered); await flush(); look('ideas, considered open', panel('ideas')); }
    const finished = document.querySelector('[data-hub-book-ideas-section="finished"] button');
    expect(Boolean(finished), 'a finished idea').toBe(view.history.items.length > 0);
    if (finished) {
      click(finished);
      await flush();
      look('the result sheet', dialogNamed(BOOK_COPY.result.label));
      await closeAll();
    }
    await tab('setups');
    look('setups', panel('setups'));
    await tab('partnership');
    look('partnership', panel('partnership'));
    for (const [who, title] of [['agent', BOOK_COPY.agentSheet.title], ['archetype', BOOK_COPY.archetypeSheet.title]]) {
      click(half(who));
      await flush();
      look(`the ${who}'s sheet`, dialogNamed(title));
      await closeAll();
    }
    // Reached: every surface Fix 3 names draws a slot word in this scene, under its own root (a census that finds none proves nothing).
    const states = new Set(seen.map((s) => s.state));
    for (const state of ['the band', 'overview', 'ideas', 'setups', 'the agent\'s sheet', 'the archetype\'s sheet', ...(finished ? ['the result sheet'] : [])]) expect(states.has(state), state).toBe(true);
    const bad = seen.filter((s) => !s.starts || !s.capped).map((s) => `${s.state} | ${s.where} | ${s.word} | ${s.starts ? '' : 'not at its box\'s start '}${s.capped ? '' : 'uncapped '}| ${s.line}`);
    expect(bad).toEqual([]);
  }, 15_000);

  // The census bites: a slot word mid-line in a block, one after other words in an uncapped inline block, and one in a kept part are
  // told apart.
  it('the census tells a slot word mid-line from one that starts its own capped box', () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    host.innerHTML = [
      '<div id="a">Finished · Short-term · 10 sessions</div>',
      '<div id="b"><span style="display: inline-block; max-width: 100%;">Finished</span> · <span style="display: inline-block; max-width: 100%;">Short-term</span></div>',
      '<div id="c"><span style="display: inline-block;">Medium-term</span></div>',
      '<div id="d" style="display: flex;"><span>Long-term</span><span>XOM</span></div>',
      '<h2 id="e">Who runs your short-term slot</h2>',
      '<div id="f" style="display: none;">Short-term</div>',
      // A box of no box of its own: its child is the flex row's item; and a div drawn as no box is not the word's box.
      '<div id="g" style="display: flex;"><div style="display: contents;"><span>Medium-term</span></div><span>XOM</span></div>',
      '<div id="h"><span>Finished · </span><div style="display: contents;">Long-term</div></div>',
      // A capped box inside an uncapped one: the outer could still run past its line.
      '<div id="i"><span style="display: inline-block;"><span style="display: inline-block; max-width: 100%;">Short-term</span> · 10 sessions</span></div>',
    ].join('');
    const at = (id) => slotWords(host.querySelector(`#${id}`)).map((w) => [w.word, w.starts, w.capped]);
    expect(at('a')).toEqual([['Short-term', false, true]]);
    expect(at('b')).toEqual([['Short-term', true, true]]);
    expect(at('c')).toEqual([['Medium-term', true, false]]);
    expect(at('d')).toEqual([['Long-term', true, true]]);
    expect(at('e')).toEqual([['short-term slot', false, true]]);
    expect(at('f')).toEqual([]);
    expect(at('g')).toEqual([['Medium-term', true, true]]);
    expect(at('h')).toEqual([['Long-term', false, true]]);
    expect(at('i')).toEqual([['Short-term', true, false]]);
    host.remove();
  });
});
