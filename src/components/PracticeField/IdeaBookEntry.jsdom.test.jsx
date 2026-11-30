// @vitest-environment jsdom
//
// Practice Field build B3 — THE ENTRY CARD AND ITS READ (B3 §4; ruling B3-7). The switch is read through a getter so one
// file can hold both states: OFF (the shipped value) — no request, no card, and the hub's one render site
// (sections/ActivitySection.jsx) draws exactly what it drew before; ON — the card only with a book, the page as a layer
// over the app (the app inert behind it, Escape closes it, focus returns), one read shared by the card and the page,
// refreshed on open and on the window regaining focus, keyed by the owner and their auth epoch.

import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ on: false, identity: { resolved: true, uid: 'owner-1', authEpoch: 1 }, calls: [], answer: null }));
vi.mock('../../config/practiceFieldScreenFlags', () => ({ get PRACTICE_FIELD_SCREEN_ENABLED() { return state.on; } }));
// The portfolio switch, pinned on here (the cleanup's review A1): the hub's site rows below are about the switch's on arm, and must stay
// green when the switch is rolled back (its literal and value row set to false), as the rest of this file does.
vi.mock('../../config/commandCenterPortfolioFlags', () => ({ get COMMAND_CENTER_PORTFOLIO_HUB_ENABLED() { return true; } }));
vi.mock('../../services/authIdentity', () => ({ useAuthIdentity: () => state.identity }));
vi.mock('../../utils/fetchWithAuth', () => ({
  fetchWithAuth: async (url, opts) => {
    state.calls.push({ url, opts, uid: state.identity.uid });
    const a = typeof state.answer === 'function' ? await state.answer() : state.answer;
    return { ok: a.status >= 200 && a.status < 300, status: a.status, json: async () => a.body };
  },
}));

import IdeaBookEntry, { IDEA_BOOK_SCREEN_ON } from './IdeaBookEntry';
import * as ENTRY_MODULE from './IdeaBookEntry';
import { HubBookReadContext } from '../CommandCenter/hub/hubBookRead';
import { entryTodayOf } from './ideaBookCopy';
import ActivitySection from '../CommandCenter/sections/ActivitySection';
import useIdeaBook, { REFOCUS_QUIET_MS } from './useIdeaBook';
import { buildBookView } from '../../../api/_utils/practiceField/bookView.js';
import { sceneInput } from '../../../api/_utils/practiceField/__testsupport__/bookViewScenes.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const viewOf = (scene) => JSON.parse(JSON.stringify(buildBookView(sceneInput(scene))));
let mounted = [];
let appRoot;
beforeEach(() => {
  state.on = false;
  state.identity = { resolved: true, uid: 'owner-1', authEpoch: 1 };
  state.calls = [];
  state.answer = { status: 200, body: { book: viewOf('sample') } };
  appRoot = document.createElement('div');
  appRoot.id = 'root';
  document.body.appendChild(appRoot);
});
afterEach(() => {
  for (const m of mounted) act(() => m.root.unmount());
  mounted = [];
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});
const flush = async () => { await act(async () => { for (let i = 0; i < 5; i += 1) await Promise.resolve(); }); };
async function mount(el) {
  const root = createRoot(appRoot);
  act(() => root.render(el));
  const m = { root, host: appRoot, render: (next) => act(() => root.render(next)) };
  mounted.push(m);
  await flush();
  return m;
}
const click = (el) => act(() => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
const ACTIVITY = { status: 'ready', items: [], rows: [] };

describe('the switch off (the shipped value): no request, no card, the hub\'s site as it was', () => {
  // (The shipped literal itself is pinned by practiceFieldScreenFlags.test.js; this file reads the switch through a getter.)
  it('the hub reads the switch through the card module re-export', () => {
    expect(IDEA_BOOK_SCREEN_ON).toBe(state.on);
  });
  it('the card renders nothing and asks nothing', async () => {
    const m = await mount(<IdeaBookEntry />);
    expect(m.host.innerHTML).toBe('');
    expect(state.calls).toEqual([]);
    act(() => { window.dispatchEvent(new Event('focus')); });
    await flush();
    expect(state.calls).toEqual([]);
  });
  it('the hub\'s one render site draws the activity section exactly as without the card', async () => {
    const m = await mount(<ActivitySection activity={ACTIVITY} limit={3} />);
    expect(m.host.querySelector('[data-ib]')).toBeNull();
    expect(m.host.firstElementChild.getAttribute('data-hub-section')).toBe('activity');
    expect(state.calls).toEqual([]);
  });
});

// The cleanup after the flip (Amendment G PH-82; the Fable cumulative review's CF-11): the card has one copy, the default export,
// which reads for itself. Slice 1's second copy (the drawing part the hub's site handed the shell's read to) is deleted, and with
// it the second run of every row below.
describe('the switch on: the card, its read and the page', () => {
  const Entry = IdeaBookEntry;
  beforeEach(() => { state.on = true; });

  it('one read on mount, of the one endpoint; the card shows the value and today\'s change', async () => {
    const v = viewOf('sample');
    const m = await mount(<Entry />);
    expect(state.calls.map((c) => [c.url, c.opts.method])).toEqual([['/api/practice-field/book', 'GET']]);
    const card = m.host.querySelector('[data-ib="entry-card"]');
    expect(card.textContent).toContain(v.line.value);
    expect(card.textContent).toContain(`${v.line.today.text} (${v.line.today.pct}) today`);
    expect(card.getAttribute('aria-label')).toBe(`Idea book, ${v.line.value}, ${v.line.today.text} (${v.line.today.pct}) today. Open`);
  });

  it('no card without a book: { book: null }, a 404, a failed read', async () => {
    for (const answer of [{ status: 200, body: { book: null } }, { status: 404, body: { error: 'disabled' } }, { status: 500, body: { error: 'internal_error' } }]) {
      state.answer = answer;
      const m = await mount(<Entry />);
      expect(m.host.querySelector('[data-ib="entry-card"]'), JSON.stringify(answer)).toBeNull();
      act(() => m.root.unmount());
      mounted = [];
    }
  });

  it('a tap opens the page as a layer over the app: read again, the app inert, Escape closes, focus returns', async () => {
    const m = await mount(<Entry />);
    const card = m.host.querySelector('[data-ib="entry-card"]');
    card.focus();
    click(card);
    await flush();
    expect(state.calls).toHaveLength(2); // the page's open reads again
    const layer = document.querySelector('[data-ib="layer"]');
    expect(layer).not.toBeNull();
    expect(layer.parentElement).toBe(document.body);
    expect(layer.getAttribute('role')).toBe('dialog');
    expect(appRoot.hasAttribute('inert')).toBe(true);
    expect(layer.textContent).toContain('Positions');
    act(() => { layer.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
    expect(document.querySelector('[data-ib="layer"]')).toBeNull();
    expect(appRoot.hasAttribute('inert')).toBe(false);
    expect(document.activeElement).toBe(m.host.querySelector('[data-ib="entry-card"]'));
  });

  it('reads again when the window regains focus — once, however many signals arrive together — and never on a timer', async () => {
    let now = 1_000_000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    await mount(<Entry />);
    expect(state.calls).toHaveLength(1);
    act(() => { window.dispatchEvent(new Event('focus')); });
    await flush();
    expect(state.calls).toHaveLength(1); // inside the quiet window after the mount's read
    now += REFOCUS_QUIET_MS;
    act(() => { window.dispatchEvent(new Event('focus')); document.dispatchEvent(new Event('visibilitychange')); });
    await flush();
    expect(state.calls).toHaveLength(2);
  });

  it('keyed by the owner and their epoch: a new identity drops the old view and reads for itself', async () => {
    const m = await mount(<Entry />);
    expect(m.host.querySelector('[data-ib="entry-card"]')).not.toBeNull();
    state.identity = { resolved: true, uid: 'owner-2', authEpoch: 2 };
    state.answer = () => ({ status: 200, body: { book: null } });
    m.render(<Entry key="same" />);
    await flush();
    expect(state.calls.map((c) => c.uid)).toEqual(['owner-1', 'owner-2']);
    expect(m.host.querySelector('[data-ib="entry-card"]')).toBeNull();
  });

  it('an identity changed IN PLACE never shows the earlier owner\x27s book — not at once, not when its answer lands last (review C10)', async () => {
    // owner-1 has a book on screen; the identity becomes owner-2 without a remount: the card goes at that very render.
    const m = await mount(<Entry />);
    expect(m.host.querySelector('[data-ib="entry-card"]')).not.toBeNull();
    let releaseTwo;
    state.answer = () => new Promise((r) => { releaseTwo = () => r({ status: 200, body: { book: null } }); });
    state.identity = { resolved: true, uid: 'owner-2', authEpoch: 2 };
    m.render(<Entry />);
    expect(m.host.querySelector('[data-ib="entry-card"]')).toBeNull();
    releaseTwo();
    await flush();
    // owner-3 asks while owner-2's slow read is still out; owner-2's answer (a book) lands last and is never shown.
    let releaseLate;
    state.answer = () => new Promise((r) => { releaseLate = () => r({ status: 200, body: { book: viewOf('full') } }); });
    state.identity = { resolved: true, uid: 'owner-2', authEpoch: 3 };
    m.render(<Entry />);
    await flush();
    const lateForEpoch3 = releaseLate;
    state.answer = () => ({ status: 200, body: { book: null } });
    state.identity = { resolved: true, uid: 'owner-3', authEpoch: 4 };
    m.render(<Entry />);
    await flush();
    lateForEpoch3();
    await flush();
    expect(state.calls.map((c) => c.uid)).toEqual(['owner-1', 'owner-2', 'owner-2', 'owner-3']);
    expect(m.host.querySelector('[data-ib="entry-card"]')).toBeNull();
  });

  it('never reads on a timer: hours pass with no read', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'setInterval'] });
    try {
      await mount(<Entry />);
      const before = state.calls.length;
      act(() => { vi.advanceTimersByTime(6 * 60 * 60 * 1000); });
      await flush();
      expect(state.calls.length).toBe(before);
    } finally {
      vi.useRealTimers();
    }
  });

  it('after a 404 the window regaining focus does not ask again for that owner (review A5)', async () => {
    let now = 5_000_000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    state.answer = { status: 404, body: { error: 'disabled' } };
    await mount(<Entry />);
    expect(state.calls).toHaveLength(1);
    now += 60_000;
    act(() => { window.dispatchEvent(new Event('focus')); });
    await flush();
    expect(state.calls).toHaveLength(1);
  });

  it('B3-11 (B3-A02): the card draws the waiting headline and its reason, and says so to a screen reader — no figure', async () => {
    const v = viewOf('waiting');
    state.answer = { status: 200, body: { book: v } };
    const m = await mount(<Entry />);
    const card = m.host.querySelector('[data-ib="entry-card"]');
    expect(card.textContent).toContain('Waiting on data');
    expect(card.textContent).toContain(v.line.waiting.reason);
    expect(card.textContent).not.toMatch(/\$/);
    expect(card.getAttribute('aria-label')).toBe(`Idea book, Waiting on data, ${v.line.waiting.reason}. Open`);
  });

  it('B3-A09, refuter R4: an answer of no book while the page is open closes it the same way', async () => {
    let now = 8_000_000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    const m = await mount(<div><Entry /><button type="button" data-next="">Recent activity</button></div>);
    click(m.host.querySelector('[data-ib="entry-card"]'));
    await flush();
    expect(document.querySelector('[data-ib="layer"]')).not.toBeNull();
    state.answer = { status: 200, body: { book: null } };
    now += 60_000;
    act(() => { window.dispatchEvent(new Event('focus')); });
    await flush();
    expect(document.querySelector('[data-ib="layer"]')).toBeNull();
    expect(appRoot.hasAttribute('inert')).toBe(false);
    expect(document.activeElement).toBe(m.host.querySelector('[data-next]'));
  });

  it('B3-A09: a refresh that answers 404 while the page is open closes the page, lifts inert, and puts focus beside the card', async () => {
    let now = 7_000_000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    const m = await mount(<div><Entry /><button type="button" data-next="">Recent activity</button></div>);
    const card = m.host.querySelector('[data-ib="entry-card"]');
    card.focus();
    click(card);
    await flush();
    expect(document.querySelector('[data-ib="layer"]')).not.toBeNull();
    expect(appRoot.hasAttribute('inert')).toBe(true);
    // The gate closes while the page is open: the next read answers 404.
    state.answer = { status: 404, body: { error: 'disabled' } };
    now += 60_000;
    act(() => { window.dispatchEvent(new Event('focus')); });
    await flush();
    expect(document.querySelector('[data-ib="layer"]')).toBeNull();
    expect(appRoot.hasAttribute('inert')).toBe(false);
    expect(m.host.querySelector('[data-ib="entry-card"]')).toBeNull();
    expect(document.activeElement).toBe(m.host.querySelector('[data-next]'));
  });

  it('a card that remounts (the phone Overview coming back) draws its last answer at once, then reads again (review C8)', async () => {
    const first = await mount(<Entry />);
    expect(first.host.querySelector('[data-ib="entry-card"]')).not.toBeNull();
    act(() => first.root.unmount());
    mounted = [];
    let release;
    state.answer = () => new Promise((r) => { release = () => r({ status: 200, body: { book: viewOf('sample') } }); });
    const root = createRoot(appRoot);
    act(() => root.render(<Entry />));
    mounted.push({ root });
    expect(appRoot.querySelector('[data-ib="entry-card"]')).not.toBeNull(); // before its answer
    release();
    await flush();
    expect(state.calls).toHaveLength(2);
  });

  it('a signed-out or unresolved identity asks nothing', async () => {
    state.identity = { resolved: false, uid: null, authEpoch: 0 };
    await mount(<Entry />);
    expect(state.calls).toEqual([]);
  });

  it('B5-4: the server\'s "try again" (503) is the existing error state — no card; a page already drawn keeps its last answer', async () => {
    state.identity = { resolved: true, uid: 'owner-b5-try-again', authEpoch: 1 }; // (its own key: no last good answer cached)
    state.answer = { status: 503, body: { error: 'try_again' } };
    let api = null;
    function Probe() { api = useIdeaBook({ enabled: true }); return null; }
    await mount(<Probe />);
    expect(api.read).toMatchObject({ status: 'error', book: null, error: 'try_again' });
    act(() => mounted.pop().root.unmount());
    const card = await mount(<Entry />);
    expect(card.host.querySelector('[data-ib="entry-card"]')).toBeNull();
    // A good answer, then a "try again" on the next read: the last good answer stays (the hook's existing rule).
    act(() => mounted.pop().root.unmount());
    state.answer = { status: 200, body: { book: viewOf('sample') } };
    await mount(<Probe />);
    expect(api.read.status).toBe('ready');
    state.answer = { status: 503, body: { error: 'try_again' } };
    act(() => { api.refresh(); });
    await flush();
    expect(api.read).toMatchObject({ status: 'ready', error: 'try_again' });
    expect(api.read.book.version).toBe(3);
  });
});

// The rows that never mount the card: its words, the hook's own probes, and the hub's site outside the connected shell, which
// draws today's default card (review P1T-7). The hub's site inside the shell is the last block below.
describe('the switch on: the card\'s words, the read itself and the hub\'s site', () => {
  beforeEach(() => { state.on = true; });

  it('the card\'s second line: paused, a new book\'s opening day', () => {
    expect(entryTodayOf(viewOf('paused').line)).toEqual({ text: 'Paused', dir: 0 });
    expect(entryTodayOf(viewOf('newBook').line)).toEqual({ text: 'Opens 23 Nov', dir: 0 });
  });

  it('the read is keyed: no render ever hands one owner the other\x27s answer (the hook\x27s return filter)', async () => {
    const seen = [];
    function Probe() { const { read } = useIdeaBook({ enabled: true }); seen.push({ uid: state.identity.uid, key: read.key, book: read.book !== null }); return null; }
    const root = createRoot(appRoot);
    act(() => root.render(<Probe />));
    mounted.push({ root });
    await flush();
    expect(seen.at(-1)).toMatchObject({ uid: 'owner-1', book: true });
    let release;
    state.answer = () => new Promise((r) => { release = () => r({ status: 200, body: { book: null } }); });
    state.identity = { resolved: true, uid: 'owner-2', authEpoch: 2 };
    act(() => root.render(<Probe />));
    release();
    await flush();
    for (const r of seen) if (r.book) expect(r.key.startsWith(`${r.uid}:`), JSON.stringify(r)).toBe(true);
  });

  it('an older answer for the same owner never replaces a newer one (the stale-answer drop)', async () => {
    const resolvers = [];
    state.answer = () => new Promise((r) => { resolvers.push(r); });
    let api;
    function Probe() { api = useIdeaBook({ enabled: true }); return api.read.book ? <span data-value={api.read.book.line.value} /> : null; }
    const root = createRoot(appRoot);
    act(() => root.render(<Probe />));
    mounted.push({ root });
    await flush();
    act(() => { api.refresh(); });
    await flush();
    expect(resolvers).toHaveLength(2);
    const older = viewOf('full');
    const newer = viewOf('sample');
    resolvers[1]({ status: 200, body: { book: newer } });
    await flush();
    resolvers[0]({ status: 200, body: { book: older } });
    await flush();
    expect(appRoot.querySelector('[data-value]').getAttribute('data-value')).toBe(newer.line.value);
  });

  it('B3-11, refuter R3: a paused book whose last close waits still says why on the card', () => {
    const v = viewOf('waiting');
    expect(entryTodayOf({ ...v.line, paused: true })).toEqual({ text: `Paused · ${v.line.waiting.reason}`, dir: 0 });
    expect(entryTodayOf(v.line)).toEqual({ text: v.line.waiting.reason, dir: 0 });
  });

  it('B5-5: the view\'s version 3 is drawn; a version-2 answer is refused as an error, never drawn', async () => {
    expect(viewOf('sample').version).toBe(3);
    state.identity = { resolved: true, uid: 'owner-b5-version', authEpoch: 1 }; // (its own key: no last good answer cached)
    const v2 = { ...viewOf('sample'), version: 2 };
    state.answer = { status: 200, body: { book: v2 } };
    let api = null;
    function Probe() { api = useIdeaBook({ enabled: true }); return null; }
    await mount(<Probe />);
    expect(api.read).toMatchObject({ status: 'error', book: null, error: 'view_version' });
    state.answer = { status: 200, body: { book: viewOf('sample') } };
    act(() => { api.refresh(); });
    await flush();
    expect(api.read).toMatchObject({ status: 'ready', error: null });
    expect(api.read.book.version).toBe(3);
  });

  it('the hub\'s site with the switch on: the card above the activity section', async () => {
    const m = await mount(<ActivitySection activity={ACTIVITY} limit={3} />);
    const card = m.host.querySelector('[data-ib="entry-card"]');
    const section = m.host.querySelector('[data-hub-section="activity"]');
    expect(card).not.toBeNull();
    expect(card.compareDocumentPosition(section) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

// The cleanup after the flip (Amendment G PH-82; the Fable cumulative review's CF-11): the card has one copy. Inside the connected
// shell's scope the hub's site draws nothing and reads nothing, whatever the scope holds: a read with a book is the book layout's,
// and any other read has no book, so the second copy could never draw. Outside a scope (a hub with no App object) it is today's
// card, reading for itself.
describe("the hub's site, the switch on: one copy of the card (Amendment G PH-82; review CF-11)", () => {
  beforeEach(() => { state.on = true; });

  it('the module exports no second copy: the card, its default site, the screen switch and the read for the shell', () => {
    expect(Object.keys(ENTRY_MODULE).sort()).toEqual(['IDEA_BOOK_SCREEN_ON', 'IdeaBookCard', 'default', 'useIdeaBook']);
  });

  it.each([
    ['the book layout, a read with a book', 'book', { status: 'ready', book: 'sample' }],
    ["today's layout, a read with no book", 'today', { status: 'ready', book: null }],
    ["today's layout, a read still loading", 'today', { status: 'loading', book: null }],
    ["today's layout handed a book (a scope the decision never makes)", 'today', { status: 'ready', book: 'sample' }],
  ])('inside the scope, %s: no card, no page, no read of its own; the activity section as it is', async (_case, layout, read) => {
    const scope = { layout, read: { ...read, book: read.book ? viewOf(read.book) : null }, refresh: () => {} };
    const m = await mount(<HubBookReadContext.Provider value={scope}><ActivitySection activity={ACTIVITY} limit={3} /></HubBookReadContext.Provider>);
    expect(m.host.querySelector('[data-ib]')).toBeNull();
    expect(state.calls).toEqual([]);
    // The section, alone in the site's column (the screen switch on draws the column).
    const section = m.host.querySelector('[data-hub-section="activity"]');
    expect(section).not.toBeNull();
    expect([...section.parentElement.children]).toEqual([section]);
  });

  it("outside a scope: today's card, reading for itself, above the activity section", async () => {
    const m = await mount(<ActivitySection activity={ACTIVITY} limit={3} />);
    expect(m.host.querySelector('[data-ib="entry-card"]')).not.toBeNull();
    expect(state.calls.map((c) => c.url)).toEqual(['/api/practice-field/book']);
  });
});
