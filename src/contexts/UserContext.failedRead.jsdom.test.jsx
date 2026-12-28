// @vitest-environment jsdom
// src/contexts/UserContext.failedRead.jsdom.test.jsx
//
// Pilot audit, item H: a failed profile read must not send a signed-in player to the login page.
//
// Every error while the profile was read used to be reported as "nobody is signed in". One failed read at opening put a
// player whose session was fine on the login page, and left them there.
//
// The REAL authService and UserProvider over a made-up Firebase, on a made-up clock. `loginShown()` says whether the
// app was ever in the state that shows the login page: not loading, and nobody there.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';

const fb = vi.hoisted(() => ({ auth: { currentUser: null } }));
vi.mock('../firebase/config', () => ({ auth: fb.auth, db: {}, default: {} }));
vi.mock('firebase/auth', () => ({
  // Firebase tells its listeners when the account changes, not on a second sign-in of the same one
  onAuthStateChanged: (_auth, cb) => { fb.observers.push(cb); Promise.resolve().then(() => cb(fb.auth.currentUser)); return () => { fb.observers = fb.observers.filter((o) => o !== cb); }; },
  createUserWithEmailAndPassword: async (auth, email) => { const user = { uid: email.split('@')[0], email, displayName: null }; fb.changeTo(user); return { user }; },
  signInWithEmailAndPassword: async (auth, email) => { const user = { uid: email.split('@')[0], email, displayName: null }; fb.changeTo(user); return { user }; },
  updateProfile: async (user, patch) => { Object.assign(user, patch); },
  signOut: async () => { fb.changeTo(null); },
  sendPasswordResetEmail: vi.fn(), GoogleAuthProvider: class {}, signInWithPopup: vi.fn(),
}));
vi.mock('firebase/firestore', () => ({
  doc: (_db, _col, id) => ({ id }),
  getDoc: (ref) => { fb.reads.push([ref.id, Date.now()]); return fb.read(ref.id); },
  setDoc: async (ref, d) => { fb.users.set(ref.id, structuredClone(d)); },
  updateDoc: async () => {},
  runTransaction: vi.fn(), serverTimestamp: () => 'ts',
}));
vi.mock('../components/PracticeField/ideaBookStore', () => ({ clearStoredIdeaBook: () => {} }));

import { UserProvider, useUser } from './UserContext';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const START = Date.parse('2026-12-28T15:00:00Z');
const PAUSES = [500, 1000, 2000, 4000, 8000, 15000];

let root;
let ctx;
let seen;
function Probe() { ctx = useUser(); seen.push({ loading: ctx.authLoading, user: ctx.user?.uid ?? null }); return null; }

const profile = (uid, over = {}) => ({ auth: { uid, email: `${uid}@example.com` }, profile: { username: uid, displayName: uid }, stats: { xp: 100 }, ...over });
const answer = (d) => ({ exists: () => d !== undefined, data: () => d });
const stored = async (uid) => answer(fb.users.get(uid));
const failing = (code) => Object.assign(new Error(`made-up ${code}`), { code });
/** Fails the next `n` reads (of anybody) with `code`, then answers from the made-up database. */
const failNext = (n, code = 'unavailable') => { let left = n; fb.read = async (uid) => { if (left > 0) { left -= 1; throw failing(code); } return stored(uid); }; };
/** A read that answers only when the row says so. */
const held = () => { let land; const p = new Promise((r) => { land = r; }); return { p, land }; };

const pass = (ms) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const mount = async () => { await act(async () => { root.render(<UserProvider><Probe /></UserProvider>); }); await pass(0); };
const now = () => ({ loading: ctx.authLoading, user: ctx.user?.uid ?? null });
const loginShown = (from = 0) => seen.slice(from).some((s) => !s.loading && s.user === null);
const readsOf = (uid) => fb.reads.filter(([id]) => id === uid).length;

const LOADING = { loading: true, user: null };
const LOGIN_PAGE = { loading: false, user: null };
const IN = (uid) => ({ loading: false, user: uid });

beforeEach(() => {
  vi.useFakeTimers({ now: START });
  Object.assign(fb, {
    observers: [], reads: [], users: new Map([['ada', profile('ada')], ['ben', profile('ben')]]), read: stored,
    changeTo(user) { fb.auth.currentUser = user; for (const cb of [...fb.observers]) Promise.resolve().then(() => cb(user)); },
  });
  fb.auth.currentUser = { uid: 'ada', email: 'ada@example.com' };   // a saved session
  seen = [];
  for (const m of ['error', 'warn', 'log']) vi.spyOn(console, m).mockImplementation(() => {});
  root = createRoot(document.createElement('div'));
});
afterEach(async () => { await act(async () => root.unmount()); vi.useRealTimers(); vi.restoreAllMocks(); });

const switchTo = async (user) => { await act(async () => { fb.changeTo(user ? { uid: user, email: `${user}@example.com` } : null); }); await pass(0); };

describe('a saved session whose profile read fails', () => {
  it('H1 once: the loading screen stays up, never the login page, and half a second later the player is in', async () => {
    failNext(1);
    await mount();
    expect(now()).toEqual(LOADING);
    await pass(PAUSES[0]);
    expect(now()).toEqual(IN('ada'));
    expect(loginShown()).toBe(false);
  });

  it('H2 for two minutes on end: still the loading screen, with pauses that grow to fifteen seconds; then in', async () => {
    failNext(Infinity);
    await mount();
    await pass(120_000);
    expect(now()).toEqual(LOADING);
    expect(loginShown()).toBe(false);
    const gaps = fb.reads.slice(1).map(([, at], i) => at - fb.reads[i][1]);
    expect(gaps.slice(0, 6)).toEqual(PAUSES);
    expect(new Set(gaps.slice(5))).toEqual(new Set([15000]));
    fb.read = stored;
    await pass(15_000);
    expect(now()).toEqual(IN('ada'));
    expect(loginShown()).toBe(false);
  });

  it.each(['deadline-exceeded', 'resource-exhausted', 'aborted', 'cancelled', 'internal', 'unknown'])(
    'H2b %s passes as well: a minute later still the loading screen, and in as soon as it is over', async (code) => {
      failNext(Infinity, code);
      await mount();
      await pass(60_000);
      expect(now()).toEqual(LOADING);
      fb.read = stored;
      await pass(15_000);
      expect(now()).toEqual(IN('ada'));
      expect(loginShown()).toBe(false);
    });

  it('H3 the player signs out during the wait: the login page at once, and no further try', async () => {
    failNext(Infinity);
    await mount();
    await pass(PAUSES[0]);
    const before = fb.reads.length;
    await switchTo(null);
    expect(now()).toEqual(LOGIN_PAGE);
    fb.read = stored;
    await pass(60_000);
    expect(fb.reads).toHaveLength(before);
    expect(now()).toEqual(LOGIN_PAGE);
  });

  it('H3b a read that answers after the sign-out signs nobody in', async () => {
    const h = held();
    fb.read = () => h.p;
    await mount();
    await switchTo(null);
    await act(async () => { h.land(answer(profile('ada'))); });
    await pass(0);
    expect(now()).toEqual(LOGIN_PAGE);
  });

  it('H4 another account signs in during the wait: the first one’s answer is thrown away', async () => {
    const h = held();
    fb.read = (uid) => (uid === 'ada' ? h.p : stored(uid));
    await mount();
    await switchTo('ben');
    expect(now()).toEqual(IN('ben'));
    await act(async () => { h.land(answer(profile('ada'))); });
    await pass(60_000);
    expect(now()).toEqual(IN('ben'));
    expect(readsOf('ada')).toBe(1);
  });

  it('H5 the database answers that there is no profile: the login page, with no second try', async () => {
    fb.users.delete('ada');
    await mount();
    expect(now()).toEqual(LOGIN_PAGE);
    await pass(60_000);
    expect(fb.reads).toHaveLength(1);
  });

  it('H6 the database refuses the read: three more tries behind the loading screen, then the login page', async () => {
    failNext(Infinity, 'permission-denied');
    await mount();
    await pass(PAUSES[0] + PAUSES[1] + PAUSES[2] - 1);
    expect(now()).toEqual(LOADING);
    await pass(1);
    expect(now()).toEqual(LOGIN_PAGE);
    await pass(60_000);
    expect(fb.reads).toHaveLength(4);
  });

  it('H6b an error nobody foresaw ends the same way: there is always a way out', async () => {
    fb.read = async () => { throw new TypeError('made-up'); };
    await mount();
    expect(now()).toEqual(LOADING);
    await pass(60_000);
    expect(now()).toEqual(LOGIN_PAGE);
    expect(fb.reads).toHaveLength(4);
  });

  it('H6c refused twice and then allowed: in, and never the login page', async () => {
    failNext(2, 'permission-denied');
    await mount();
    await pass(PAUSES[0] + PAUSES[1]);
    expect(now()).toEqual(IN('ada'));
    expect(loginShown()).toBe(false);
  });

  it('H7 the app is closed during the wait: no further try', async () => {
    failNext(Infinity);
    await mount();
    const before = fb.reads.length;
    await act(async () => { root.render(null); });
    await pass(60_000);
    expect(fb.reads).toHaveLength(before);
  });
});

describe('two accounts on one device', () => {
  it('H8 Ada is on screen, Ben signs in in another tab, and his profile cannot be read: Ada’s session leaves the screen until Ben’s is there', async () => {
    await mount();
    expect(now()).toEqual(IN('ada'));
    failNext(1);
    const from = seen.length;
    await switchTo('ben');
    expect(now()).toEqual(LOADING);
    await pass(PAUSES[0]);
    expect(now()).toEqual(IN('ben'));
    expect(loginShown(from)).toBe(false);
  });

  // Nobody is signed in then, as before this change. The app is past its opening screen, so it stays on the screen it
  // was on, without a player: the login page is shown at opening and after a sign-out (App.jsx, `screen === 'home'`).
  const NOBODY = LOGIN_PAGE;

  it('H8b and when his read is refused for good: the loading screen ends, with nobody signed in', async () => {
    await mount();
    failNext(Infinity, 'permission-denied');
    await switchTo('ben');
    await pass(60_000);
    expect(now()).toEqual(NOBODY);
  });

  it('H8c and when he has no profile: nobody is signed in, not Ada under his account', async () => {
    fb.users.delete('ben');
    await mount();
    await switchTo('ben');
    expect(now()).toEqual(NOBODY);
  });
});

describe('the login page itself', () => {
  beforeEach(() => { fb.auth.currentUser = null; });

  it('H9 a sign-in whose profile read fails says so on the login page, which stays up; the player is let in when the database answers', async () => {
    await mount();
    expect(now()).toEqual(LOGIN_PAGE);
    failNext(2);                                   // the listener's read and the sign-in's own
    let said;
    await act(async () => { said = await ctx.login('ada@example.com', 'secret1').then(() => 'ok', (e) => e.message); });
    await pass(0);
    expect(said).toBe('made-up unavailable');
    expect(now()).toEqual(LOGIN_PAGE);
    await pass(PAUSES[0]);
    expect(now()).toEqual(IN('ada'));
  });

  it('H10 at sign-up the listener asks before the profile is written: its late "there is none" does not take the new player away', async () => {
    const h = held();
    fb.read = () => h.p;
    await mount();
    await act(async () => { await ctx.register('cleo@example.com', 'secret1', 'Cleo C'); });
    expect(now()).toEqual(IN('cleo'));
    await act(async () => { h.land(answer(undefined)); });
    await pass(0);
    expect(now()).toEqual(IN('cleo'));
    expect(ctx.user.username).toBe('Cleo C');
  });

  it('H11 the listener’s later try does not undo what the player did since signing in', async () => {
    let first = true;
    fb.read = async (uid) => { if (first) { first = false; throw failing('unavailable'); } return stored(uid); }; // only the listener's read
    await mount();
    await act(async () => { await ctx.login('ada@example.com', 'secret1'); });
    expect(now()).toEqual(IN('ada'));
    await act(async () => { ctx.updateUser({ username: 'Ada, renamed' }); });
    await pass(PAUSES[0]);
    expect(readsOf('ada')).toBe(3);                // the listener, the sign-in, the listener again
    expect(ctx.user.username).toBe('Ada, renamed');
  });
});

describe('a player who is already in', () => {
  it('H12 the sign-in let the player in, then the listener’s own read fails: they stay in, with no loading screen', async () => {
    fb.auth.currentUser = null;
    const h = held();
    let first = true;
    fb.read = (uid) => { if (first) { first = false; return h.p; } return stored(uid); };
    await mount();
    await act(async () => { await ctx.login('ada@example.com', 'secret1'); });
    expect(now()).toEqual(IN('ada'));
    const from = seen.length;
    await act(async () => { h.land(Promise.reject(failing('unavailable'))); });
    await pass(PAUSES[0]);
    expect(readsOf('ada')).toBe(3);
    expect(seen.slice(from).filter((s) => s.loading || s.user !== 'ada')).toEqual([]);
    expect(now()).toEqual(IN('ada'));
  });
});

describe('CONTROL: what was right stays right', () => {
  it('HC1 the read works: in, with one read', async () => {
    await mount();
    expect(now()).toEqual(IN('ada'));
    expect(loginShown()).toBe(false);
    expect(fb.reads).toHaveLength(1);
  });

  it('HC2 nobody is signed in: the login page, with no read', async () => {
    fb.auth.currentUser = null;
    await mount();
    expect(now()).toEqual(LOGIN_PAGE);
    expect(fb.reads).toHaveLength(0);
  });

  it('HC3 a sign-out: the login page', async () => {
    await mount();
    await act(async () => { await ctx.logout(); });
    await pass(0);
    expect(now()).toEqual(LOGIN_PAGE);
  });

  it('HC4 Ben signs in in another tab and his profile is read at once: no loading screen in between', async () => {
    await mount();
    const from = seen.length;
    await switchTo('ben');
    expect(now()).toEqual(IN('ben'));
    expect(seen.slice(from).some((s) => s.loading)).toBe(false);
  });

  it('HC5 an ordinary sign-in and sign-up', async () => {
    fb.auth.currentUser = null;
    await mount();
    await act(async () => { await ctx.login('ada@example.com', 'secret1'); });
    await pass(0);
    expect(now()).toEqual(IN('ada'));
    await act(async () => { await ctx.logout(); });
    await act(async () => { await ctx.register('cleo@example.com', 'secret1', 'Cleo C'); });
    await pass(0);
    expect(now()).toEqual(IN('cleo'));
  });
});
