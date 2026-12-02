// @vitest-environment jsdom
//
// Practice Field build B7 — THE FIRST PAINT (rulings B7-1 and B7-2). The reader keeps the last good view of the player's own
// book on the device (ideaBookStore.js) and starts from it at the first render once the identity is known, then reads at
// once. These rows pin: the seed at the very first render (the reader, the entry card and the hub's book scope), the answer
// replacing it, every removal case with the storage checked after, the cases that touch nothing (the identity not known yet,
// the switch off), storage that fails behaving as before B7, a failed refresh after a seed, and the record itself.
// The sign-out paths (the app's real sign-out, the identity source) are pinned in ideaBookStore.signOut.jsdom.test.jsx.

import React, { useLayoutEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ on: true, identity: { resolved: true, uid: 'owner-1', authEpoch: 1 }, calls: [], answer: null }));
vi.mock('../../config/practiceFieldScreenFlags', () => ({ get PRACTICE_FIELD_SCREEN_ENABLED() { return state.on; } }));
vi.mock('../../config/commandCenterPortfolioFlags', () => ({ get COMMAND_CENTER_PORTFOLIO_HUB_ENABLED() { return true; } }));
vi.mock('../../services/authIdentity', () => ({ useAuthIdentity: () => state.identity }));
vi.mock('../../utils/fetchWithAuth', () => ({
  fetchWithAuth: async (url, opts) => {
    state.calls.push({ url, method: opts?.method, uid: state.identity.uid });
    const a = typeof state.answer === 'function' ? await state.answer() : state.answer;
    return { ok: a.status >= 200 && a.status < 300, status: a.status, json: async () => a.body };
  },
}));

import useIdeaBook, { IDEA_BOOK_VIEW_VERSION } from './useIdeaBook';
import IdeaBookEntry from './IdeaBookEntry';
import HubBookScope from '../CommandCenter/HubBookScope';
import { IDEA_BOOK_STORE_KEY, IDEA_BOOK_STORE_MAX_AGE_MS, IDEA_BOOK_STORE_FIELDS, clearStoredIdeaBook } from './ideaBookStore';
import { buildBookView } from '../../../api/_utils/practiceField/bookView.js';
import { sceneInput } from '../../../api/_utils/practiceField/__testsupport__/bookViewScenes.js';
import { hubSceneInput } from '../../../api/_utils/practiceField/__testsupport__/bookViewScenesHub.js';
import { BOOK_VIEW_VERSION } from '../../../api/_utils/practiceField/bookView.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const NOW = Date.UTC(2026, 11, 2, 15, 0);
const viewOf = (scene) => JSON.parse(JSON.stringify(buildBookView(sceneInput(scene))));
const recordOf = (over = {}) => ({ uid: 'owner-1', version: IDEA_BOOK_VIEW_VERSION, savedAt: NOW - 60 * 60 * 1000, view: viewOf('sample'), ...over });
const putRecord = (rec) => localStorage.setItem(IDEA_BOOK_STORE_KEY, typeof rec === 'string' ? rec : JSON.stringify(rec));
const stored = () => {
  const t = localStorage.getItem(IDEA_BOOK_STORE_KEY);
  return t === null ? null : JSON.parse(t);
};
/** An answer held until released: rows look at the reader before the route answers. */
function held(answer) {
  const h = { release: null };
  state.answer = () => new Promise((r) => { h.release = () => r(typeof answer === 'function' ? answer() : answer); });
  return h;
}

let mounted = [];
let appRoot;
beforeEach(() => {
  vi.spyOn(Date, 'now').mockImplementation(() => NOW);
  localStorage.clear();
  clearStoredIdeaBook();
  state.on = true;
  state.identity = { resolved: true, uid: 'owner-1', authEpoch: 1 };
  state.calls = [];
  state.answer = { status: 200, body: { book: viewOf('sample') } };
  appRoot = document.createElement('div');
  appRoot.id = 'root';
  document.body.appendChild(appRoot);
});
afterEach(async () => {
  // Every row ends with an answer of 404 for its owner: the reader's in-memory last good answer (a module Map) is emptied the
  // way the hook empties it, so no row draws another row's answer.
  for (const m of mounted) act(() => m.root.unmount());
  mounted = [];
  state.on = true;
  state.answer = { status: 404, body: { error: 'disabled' } };
  for (const uid of ['owner-1', 'owner-2']) {
    state.identity = { resolved: true, uid, authEpoch: 99 };
    const root = createRoot(appRoot);
    act(() => root.render(<Probe />));
    await flush();
    act(() => root.unmount());
  }
  document.body.innerHTML = '';
  localStorage.clear();
  vi.restoreAllMocks();
});
const flush = async () => { await act(async () => { for (let i = 0; i < 6; i += 1) await Promise.resolve(); }); };

let api = null;
let renders = [];
let commits = [];
/** The reader, recording every render's read and every committed read. */
function Probe({ enabled = true }) {
  api = useIdeaBook({ enabled });
  renders.push(api.read);
  useLayoutEffect(() => { commits.push(api.read); });
  return null;
}
function mountSync(el) {
  renders = [];
  commits = [];
  const root = createRoot(appRoot);
  act(() => root.render(el));
  const m = { root, render: (next) => act(() => root.render(next)) };
  mounted.push(m);
  return m;
}

describe('B7-1: a stored view of the player\'s own book is the first render, then the read replaces it', () => {
  it('the reader\'s very first render is the stored view — ready, seeded, the book — and one read follows at once', () => {
    const rec = recordOf();
    putRecord(rec);
    held({ status: 200, body: { book: viewOf('full') } });
    mountSync(<Probe />);
    expect(renders[0]).toEqual({ key: 'owner-1:1', status: 'ready', book: rec.view, error: null, seeded: true });
    expect(commits[0]).toBe(renders[0]);
    expect(state.calls).toEqual([{ url: '/api/practice-field/book', method: 'GET', uid: 'owner-1' }]);
  });

  it('the answer replaces it and the mark goes; the record now holds the answer, saved now', async () => {
    putRecord(recordOf({ savedAt: NOW - 3 * 24 * 60 * 60 * 1000 }));
    const h = held({ status: 200, body: { book: viewOf('full') } });
    mountSync(<Probe />);
    expect(api.read.seeded).toBe(true);
    h.release();
    await flush();
    expect(api.read).toEqual({ key: 'owner-1:1', status: 'ready', book: viewOf('full'), error: null });
    expect(Object.hasOwn(api.read, 'seeded')).toBe(false);
    expect(stored()).toEqual({ uid: 'owner-1', version: 3, savedAt: NOW, view: viewOf('full') });
  });

  it('the entry card is drawn at its first render from the stored view, before the read answers', () => {
    putRecord(recordOf());
    held({ status: 200, body: { book: viewOf('sample') } });
    mountSync(<IdeaBookEntry />);
    const card = appRoot.querySelector('[data-ib="entry-card"]');
    expect(card).not.toBeNull();
    expect(card.textContent).toContain(viewOf('sample').line.value);
  });

  it('the hub\'s book scope decides "book" at its first render; with nothing stored it is "today" until the answer, as before', async () => {
    putRecord(recordOf());
    held({ status: 200, body: { book: viewOf('sample') } });
    mountSync(<HubBookScope><span /></HubBookScope>);
    expect(appRoot.querySelector('[data-hub-layout]').getAttribute('data-hub-layout')).toBe('book');
    act(() => mounted.pop().root.unmount());
    localStorage.clear();
    state.identity = { resolved: true, uid: 'owner-2', authEpoch: 2 };
    const h = held({ status: 200, body: { book: viewOf('sample') } });
    mountSync(<HubBookScope><span /></HubBookScope>);
    expect(appRoot.querySelector('[data-hub-layout]').getAttribute('data-hub-layout')).toBe('today');
    h.release();
    await flush();
    expect(appRoot.querySelector('[data-hub-layout]').getAttribute('data-hub-layout')).toBe('book');
  });

  it('an identity known only after mount: the seed is the first COMMITTED read for it — never an idle or loading frame first', async () => {
    putRecord(recordOf());
    state.identity = { resolved: false, uid: null, authEpoch: 0 };
    const m = mountSync(<Probe />);
    expect(commits.map((r) => r.status)).toEqual(['idle']);
    expect(state.calls).toEqual([]);
    held({ status: 200, body: { book: viewOf('sample') } });
    state.identity = { resolved: true, uid: 'owner-1', authEpoch: 1 };
    const before = commits.length;
    m.render(<Probe />);
    expect(commits[before]).toMatchObject({ key: 'owner-1:1', status: 'ready', seeded: true });
    expect(commits.slice(before).every((r) => r.status === 'ready')).toBe(true);
    expect(state.calls).toHaveLength(1);
  });

  it('exactly 7 days old is still drawn; one millisecond more is not (and is removed)', async () => {
    // The limit as the ruling says it, not as the module says it (battery X06): 7 days, to the millisecond.
    const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
    expect(IDEA_BOOK_STORE_MAX_AGE_MS).toBe(SEVEN_DAYS_MS);
    putRecord(recordOf({ savedAt: NOW - SEVEN_DAYS_MS }));
    held({ status: 200, body: { book: viewOf('sample') } });
    mountSync(<Probe />);
    expect(renders[0]).toMatchObject({ status: 'ready', seeded: true });
    act(() => mounted.pop().root.unmount());
    putRecord(recordOf({ savedAt: NOW - SEVEN_DAYS_MS - 1 }));
    held({ status: 200, body: { book: viewOf('sample') } });
    mountSync(<Probe />);
    expect(renders.every((r) => r.book === null)).toBe(true);
    expect(stored()).toBeNull();
  });
});

describe('B7-2: every removal case, one row each, with the storage checked after', () => {
  it('the route answers { book: null }: removed, and nothing is drawn after the answer', async () => {
    putRecord(recordOf());
    state.answer = { status: 200, body: { book: null } };
    mountSync(<Probe />);
    await flush();
    expect(api.read).toEqual({ key: 'owner-1:1', status: 'ready', book: null, error: null });
    expect(stored()).toBeNull();
  });

  it('the route answers 404 ("not for you"): removed, the read is off', async () => {
    putRecord(recordOf());
    state.answer = { status: 404, body: { error: 'disabled' } };
    mountSync(<Probe />);
    await flush();
    expect(api.read).toMatchObject({ status: 'off', book: null });
    expect(stored()).toBeNull();
  });

  it('another uid never sees the stored view, in any render, and it is removed', async () => {
    putRecord(recordOf({ uid: 'owner-1' }));
    state.identity = { resolved: true, uid: 'owner-2', authEpoch: 2 };
    const h = held({ status: 200, body: { book: null } });
    mountSync(<Probe />);
    expect(stored()).toBeNull(); // removed by the effect, before any answer
    h.release();
    await flush();
    expect(renders.length).toBeGreaterThan(1);
    expect(renders.every((r) => r.book === null)).toBe(true);
    expect(state.calls.map((c) => c.uid)).toEqual(['owner-2']);
  });

  it('another uid in place (owner-1 drawn, then owner-2 signed in on the same reader): never drawn for owner-2, removed', async () => {
    mountSync(<Probe />);
    await flush();
    expect(stored().uid).toBe('owner-1');
    const m = mounted.at(-1);
    const h = held({ status: 200, body: { book: null } });
    state.identity = { resolved: true, uid: 'owner-2', authEpoch: 2 };
    const before = renders.length;
    m.render(<Probe />);
    expect(stored()).toBeNull();
    h.release();
    await flush();
    expect(renders.slice(before).every((r) => r.book === null)).toBe(true);
  });

  it('the identity resolves to nobody (signed out): removed, and nothing is read', async () => {
    putRecord(recordOf());
    state.identity = { resolved: true, uid: null, authEpoch: 2 };
    mountSync(<Probe />);
    await flush();
    expect(stored()).toBeNull();
    expect(state.calls).toEqual([]);
    expect(renders.every((r) => r.status === 'idle')).toBe(true);
  });

  it.each([
    ['the record is another version', () => ({ ...recordOf(), version: 2, view: { ...viewOf('sample'), version: 2 } })],
    ['the view inside is another version', () => ({ ...recordOf(), view: { ...viewOf('sample'), version: 2 } })],
    ['the record says another version while its view says 3 (battery X02)', () => ({ ...recordOf(), version: 2 })],
    ['the text is not JSON', () => '{"uid":"owner-1",'],
    ['the record carries a field more (a token)', () => ({ ...recordOf(), token: 'x' })],
    ['the record lacks the time', () => { const r = recordOf(); delete r.savedAt; return r; }],
    ['the view has no groups', () => { const r = recordOf(); delete r.view.groups; return r; }],
    ['the view has no book line', () => ({ ...recordOf(), view: { ...viewOf('sample'), line: null } })],
    ['the record is an array', () => [recordOf()]],
    ['the uid is empty', () => recordOf({ uid: '' })],
    ['it was saved more than 7 days ago', () => recordOf({ savedAt: NOW - IDEA_BOOK_STORE_MAX_AGE_MS - 60_000 })],
    ['it was saved in the future (a clock set back)', () => recordOf({ savedAt: NOW + 1 })],
    ['its time is not a number', () => recordOf({ savedAt: String(NOW) })],
  ])('%s: never drawn, removed at once', async (_case, make) => {
    putRecord(make());
    const h = held({ status: 200, body: { book: null } });
    mountSync(<Probe />);
    expect(renders.every((r) => r.book === null)).toBe(true);
    expect(localStorage.getItem(IDEA_BOOK_STORE_KEY)).toBeNull();
    h.release();
    await flush();
  });

  it('the route refuses the view as another version: the stored view goes; the one on screen stays this page life with its error', async () => {
    putRecord(recordOf());
    state.answer = { status: 200, body: { book: { ...viewOf('full'), version: 4 } } };
    mountSync(<Probe />);
    await flush();
    expect(api.read).toMatchObject({ status: 'ready', book: viewOf('sample'), error: 'view_version', seeded: true });
    expect(stored()).toBeNull();
  });
});

describe('what B7 never touches', () => {
  it('the identity not known yet: nothing is read, nothing removed, the storage not even looked at', async () => {
    putRecord(recordOf());
    const get = vi.spyOn(Storage.prototype, 'getItem');
    const remove = vi.spyOn(Storage.prototype, 'removeItem');
    state.identity = { resolved: false, uid: null, authEpoch: 0 };
    mountSync(<Probe />);
    await flush();
    expect(state.calls).toEqual([]);
    expect(get).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
    get.mockRestore();
    expect(stored()).toEqual(recordOf());
  });

  it.each([
    ['a book owner', { resolved: true, uid: 'owner-1', authEpoch: 1 }],
    ['another uid', { resolved: true, uid: 'owner-2', authEpoch: 2 }],
    ['nobody', { resolved: true, uid: null, authEpoch: 2 }],
  ])('the switch off (%s): no storage call of any kind, the record as it was, no read', async (_who, identity) => {
    putRecord(recordOf());
    state.on = false;
    state.identity = identity;
    const spies = ['getItem', 'setItem', 'removeItem', 'clear', 'key'].map((name) => vi.spyOn(Storage.prototype, name));
    mountSync(<><Probe enabled={false} /><IdeaBookEntry /></>);
    act(() => { window.dispatchEvent(new Event('focus')); });
    await flush();
    for (const s of spies) expect(s, s.getMockName()).not.toHaveBeenCalled();
    for (const s of spies) s.mockRestore();
    expect(state.calls).toEqual([]);
    expect(stored()).toEqual(recordOf());
    expect(renders.length).toBeGreaterThan(0);
    expect(renders.every((r) => r.status === 'idle')).toBe(true);
  });

  it('no book and 404 store nothing; an error stores and removes nothing', async () => {
    for (const answer of [{ status: 200, body: { book: null } }, { status: 404, body: { error: 'disabled' } }]) {
      state.answer = answer;
      mountSync(<Probe />);
      await flush();
      expect(localStorage.getItem(IDEA_BOOK_STORE_KEY), JSON.stringify(answer)).toBeNull();
      act(() => mounted.pop().root.unmount());
    }
    putRecord(recordOf());
    state.identity = { resolved: true, uid: 'owner-1', authEpoch: 7 };
    state.answer = { status: 500, body: { error: 'internal_error' } };
    mountSync(<Probe />);
    await flush();
    expect(stored()).toEqual(recordOf());
  });
});

describe('storage that is missing, full or throws: the reader behaves exactly as before B7', () => {
  /** The reads before B7: loading, then the answer, never seeded. */
  async function readsAsBefore() {
    state.identity = { resolved: true, uid: 'owner-1', authEpoch: 11 };
    state.answer = { status: 200, body: { book: viewOf('sample') } };
    mountSync(<Probe />);
    expect(commits.slice(0, 2)).toEqual([{ key: null, status: 'idle', book: null, error: null }, { key: 'owner-1:11', status: 'loading', book: null, error: null }]);
    await flush();
    expect(api.read).toEqual({ key: 'owner-1:11', status: 'ready', book: viewOf('sample'), error: null });
    act(() => mounted.pop().root.unmount());
    state.identity = { resolved: true, uid: 'owner-1', authEpoch: 12 };
    state.answer = { status: 404, body: { error: 'disabled' } };
    mountSync(<Probe />);
    await flush();
    expect(api.read).toMatchObject({ status: 'off', book: null, error: null });
    act(() => mounted.pop().root.unmount());
    state.identity = { resolved: true, uid: null, authEpoch: 13 };
    mountSync(<Probe />);
    await flush();
    expect(api.read.status).toBe('idle');
  }

  // With reading allowed, only a record of another uid sits there: nothing seeds, so the reads are those before B7 in each case.
  it.each(['getItem', 'setItem', 'removeItem'])('%s throws: no error reaches the player; the reads are the same', async (name) => {
    putRecord(recordOf({ uid: 'owner-x' }));
    vi.spyOn(Storage.prototype, name).mockImplementation(() => { throw new Error('SecurityError'); });
    await readsAsBefore();
  });

  it('the storage property itself throws (a privacy mode): the reads are the same', async () => {
    const desc = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    expect(desc?.configurable, 'the row needs to replace the global storage property').toBe(true);
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('SecurityError'); } });
    try {
      expect(() => globalThis.localStorage).toThrow('SecurityError');
      await readsAsBefore();
    } finally {
      Object.defineProperty(globalThis, 'localStorage', desc);
    }
  });

  it('the storage is full: the answer is drawn, and nothing older is left behind', async () => {
    putRecord(recordOf({ savedAt: NOW - 1000 }));
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('QuotaExceededError'); });
    state.answer = { status: 200, body: { book: viewOf('full') } };
    mountSync(<Probe />);
    await flush();
    expect(api.read).toEqual({ key: 'owner-1:1', status: 'ready', book: viewOf('full'), error: null });
    expect(localStorage.getItem(IDEA_BOOK_STORE_KEY)).toBeNull();
  });
});

describe('a read that fails after a seed keeps the view with its error (the reader\'s existing rule); the record stays', () => {
  it.each([
    ['a failed read (500)', { status: 500, body: { error: 'internal_error' } }, 'internal_error'],
    ['the server\'s "try again" (503)', { status: 503, body: { error: 'try_again' } }, 'try_again'],
  ])('%s', async (_case, answer, error) => {
    const rec = recordOf();
    putRecord(rec);
    state.answer = answer;
    mountSync(<Probe />);
    await flush();
    expect(api.read).toEqual({ key: 'owner-1:1', status: 'ready', book: rec.view, error, seeded: true });
    expect(stored()).toEqual(rec);
  });
});

describe("B7-6: the version stays 3, and a client on 3 draws B7's view", () => {
  it("the reader's version is the server's, 3; a view with B7's two new fields is read, drawn and stored", async () => {
    expect(IDEA_BOOK_VIEW_VERSION).toBe(3);
    expect(IDEA_BOOK_VIEW_VERSION).toBe(BOOK_VIEW_VERSION);
    const v = JSON.parse(JSON.stringify(buildBookView(hubSceneInput('sample'))));
    expect(v.agent).toEqual({ name: 'Atlas' });
    expect(v.split.parts.find((x) => x.key === 'agent').use.text).toMatch(/ in use$/);
    state.answer = { status: 200, body: { book: v } };
    mountSync(<><Probe /><IdeaBookEntry /></>);
    await flush();
    expect(api.read).toEqual({ key: 'owner-1:1', status: 'ready', book: v, error: null });
    expect(appRoot.querySelector('[data-ib="entry-card"]').textContent).toContain(v.line.value);
    expect(stored().view).toEqual(v);
  });
});

describe('the record: written only for the identity that asked, and only while no removal has come since the read began', () => {
  it('holds the uid, the version, the time and the view, and nothing else', async () => {
    const answer = viewOf('full');
    state.answer = { status: 200, body: { book: answer } };
    mountSync(<Probe />);
    await flush();
    const rec = stored();
    expect(Object.keys(rec)).toEqual([...IDEA_BOOK_STORE_FIELDS]);
    expect(Object.keys(rec)).toEqual(['uid', 'version', 'savedAt', 'view']);
    expect(rec).toEqual({ uid: 'owner-1', version: 3, savedAt: NOW, view: answer });
    expect(localStorage.length).toBe(1);
  });

  it('an answer that lands after the identity moved on is never stored (the stale-answer drop comes first)', async () => {
    const h = held({ status: 200, body: { book: viewOf('full') } });
    const m = mountSync(<Probe />);
    state.answer = { status: 200, body: { book: null } };
    state.identity = { resolved: true, uid: 'owner-2', authEpoch: 2 };
    m.render(<Probe />);
    await flush();
    h.release();
    await flush();
    expect(localStorage.getItem(IDEA_BOOK_STORE_KEY)).toBeNull();
  });

  it('a read still out when the view is removed (a sign-out) never writes it back', async () => {
    const h = held({ status: 200, body: { book: viewOf('full') } });
    mountSync(<Probe />);
    clearStoredIdeaBook();
    h.release();
    await flush();
    expect(api.read.status).toBe('ready');
    expect(localStorage.getItem(IDEA_BOOK_STORE_KEY)).toBeNull();
    // The next read, begun after the removal, stores again.
    state.answer = { status: 200, body: { book: viewOf('full') } };
    act(() => { api.refresh(); });
    await flush();
    expect(stored().uid).toBe('owner-1');
  });

  it('review A1: an answer the page cannot draw (its render throws, nothing commits) is never kept; the next load reads afresh', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    class Boundary extends React.Component {
      constructor(p) { super(p); this.state = { failed: false }; }
      static getDerivedStateFromError() { return { failed: true }; }
      render() { return this.state.failed ? <span data-failed="" /> : this.props.children; }
    }
    function Drawer() {
      const { read } = useIdeaBook({ enabled: true });
      if (read.book?.poison) throw new Error('cannot draw this view');
      return read.book ? <span data-drawn={read.book.line.value} /> : null;
    }
    const good = recordOf();
    putRecord(good);
    state.answer = { status: 200, body: { book: { ...viewOf('full'), poison: true } } };
    mountSync(<Boundary><Drawer /></Boundary>);
    await flush();
    expect(appRoot.querySelector('[data-failed]')).not.toBeNull();
    // The answer that could not be drawn was never kept: the record is still the earlier, drawable one.
    expect(stored()).toEqual(good);
    act(() => mounted.pop().root.unmount());
    // The next load (a new page: a new epoch, nothing in memory) draws the kept view and asks again.
    state.identity = { resolved: true, uid: 'owner-1', authEpoch: 2 };
    state.answer = { status: 200, body: { book: viewOf('full') } };
    state.calls = [];
    mountSync(<Boundary><Drawer /></Boundary>);
    expect(appRoot.querySelector('[data-drawn]').getAttribute('data-drawn')).toBe(good.view.line.value);
    await flush();
    expect(state.calls).toHaveLength(1);
    expect(appRoot.querySelector('[data-drawn]').getAttribute('data-drawn')).toBe(viewOf('full').line.value);
    expect(stored().view).toEqual(viewOf('full'));
  });

  it('review A1: with nothing kept before, an answer that cannot be drawn leaves nothing behind', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    class Boundary extends React.Component {
      constructor(p) { super(p); this.state = { failed: false }; }
      static getDerivedStateFromError() { return { failed: true }; }
      render() { return this.state.failed ? null : this.props.children; }
    }
    function Drawer() { const { read } = useIdeaBook({ enabled: true }); if (read.book?.poison) throw new Error('cannot draw'); return null; }
    state.answer = { status: 200, body: { book: { ...viewOf('sample'), poison: true } } };
    mountSync(<Boundary><Drawer /></Boundary>);
    await flush();
    expect(localStorage.getItem(IDEA_BOOK_STORE_KEY)).toBeNull();
  });

  it('review A1: an answer that lands after the reader unmounted is never kept', async () => {
    const h = held({ status: 200, body: { book: viewOf('full') } });
    const m = mountSync(<Probe />);
    act(() => m.root.unmount());
    mounted.pop();
    h.release();
    await flush();
    expect(localStorage.getItem(IDEA_BOOK_STORE_KEY)).toBeNull();
  });

  it('one record at most, whoever reads: owner-2\'s answer replaces owner-1\'s', async () => {
    mountSync(<Probe />);
    await flush();
    expect(stored().uid).toBe('owner-1');
    act(() => mounted.pop().root.unmount());
    state.identity = { resolved: true, uid: 'owner-2', authEpoch: 2 };
    mountSync(<Probe />);
    await flush();
    expect(stored().uid).toBe('owner-2');
    expect(localStorage.length).toBe(1);
  });
});
