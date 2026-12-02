// @vitest-environment jsdom
//
// Practice Field build B7 (ruling B7-2) — THE STORED VIEW GOES AT SIGN-OUT ITSELF. Through the real modules, with Firebase
// stubbed at its package edge:
//   - the app's sign-out path: App's two sign-out buttons call UserContext's `logout`, which calls firebase/authService.js
//     `signOut`, which removes the view after Firebase has signed out — or failed to (the `finally`);
//   - the identity source (services/authIdentity.js): whenever the identity becomes nobody — a sign-out here, in another tab,
//     or a session that ended on its own, which this tab learns of only there — the view goes; the owner's own sign-in keeps
//     it (the first paint reads it next);
//   - a book read still out at sign-out never writes the view back.
// (src/test/FirebaseTest.jsx also calls Firebase's signOut, but nothing imports it: it is not a path of the app.)

import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({ listeners: [], signOutFails: false, signOuts: 0, calls: [], release: null }));
vi.mock('firebase/auth', () => ({
  onAuthStateChanged: (_auth, cb) => { h.listeners.push(cb); return () => {}; },
  signOut: async () => {
    h.signOuts += 1;
    if (h.signOutFails) throw new Error('auth/network-request-failed');
    for (const cb of [...h.listeners]) cb(null);
  },
  createUserWithEmailAndPassword: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
  updateProfile: vi.fn(),
  GoogleAuthProvider: class GoogleAuthProvider {},
  signInWithPopup: vi.fn(),
}));
vi.mock('firebase/firestore', () => ({
  doc: vi.fn(() => ({})),
  setDoc: vi.fn(async () => {}),
  getDoc: vi.fn(async () => ({ exists: () => false, data: () => null })),
  updateDoc: vi.fn(async () => {}),
  serverTimestamp: vi.fn(() => null),
}));
vi.mock('../../firebase/config', () => ({ auth: {}, db: {}, default: {} }));
vi.mock('../../utils/fetchWithAuth', () => ({
  fetchWithAuth: (url) => {
    h.calls.push(url);
    return new Promise((r) => { h.release = (book) => r({ ok: true, status: 200, json: async () => ({ book }) }); });
  },
}));

import { UserProvider, useUser } from '../../contexts/UserContext';
import { signOut } from '../../firebase/authService';
import { resetAuthIdentityForTests, subscribeAuthIdentity, readAuthIdentity } from '../../services/authIdentity';
import useIdeaBook, { IDEA_BOOK_VIEW_VERSION } from './useIdeaBook';
import { IDEA_BOOK_STORE_KEY } from './ideaBookStore';
import { buildBookView } from '../../../api/_utils/practiceField/bookView.js';
import { sceneInput } from '../../../api/_utils/practiceField/__testsupport__/bookViewScenes.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const NOW = Date.UTC(2026, 11, 2, 15, 0);
const view = () => JSON.parse(JSON.stringify(buildBookView(sceneInput('sample'))));
const putRecord = (uid = 'owner-1') => localStorage.setItem(IDEA_BOOK_STORE_KEY, JSON.stringify({ uid, version: IDEA_BOOK_VIEW_VERSION, savedAt: NOW - 1000, view: view() }));
const storedUid = () => { const t = localStorage.getItem(IDEA_BOOK_STORE_KEY); return t === null ? null : JSON.parse(t).uid; };
/** Firebase answering the auth state, as onAuthStateChanged would, to every listener. */
const authAnswers = (user) => act(() => { for (const cb of [...h.listeners]) cb(user); });
const flush = async () => { await act(async () => { for (let i = 0; i < 6; i += 1) await Promise.resolve(); }); };

let roots = [];
let host;
beforeEach(() => {
  vi.spyOn(Date, 'now').mockImplementation(() => NOW);
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  resetAuthIdentityForTests();
  h.listeners = [];
  h.signOutFails = false;
  h.signOuts = 0;
  h.calls = [];
  h.release = null;
  localStorage.clear();
  host = document.createElement('div');
  document.body.appendChild(host);
});
afterEach(() => {
  for (const r of roots) act(() => r.unmount());
  roots = [];
  document.body.innerHTML = '';
  localStorage.clear();
  vi.restoreAllMocks();
});
function render(el) {
  const root = createRoot(host);
  act(() => root.render(el));
  roots.push(root);
}

describe('the app\'s sign-out path removes the stored view', () => {
  it('UserContext\'s logout (App\'s sign-out buttons) → authService.signOut: the view is gone, with no reader mounted', async () => {
    let logout = null;
    function Buttons() { logout = useUser().logout; return null; }
    render(<UserProvider><Buttons /></UserProvider>);
    putRecord();
    await act(async () => { await logout(); });
    expect(h.signOuts).toBe(1);
    expect(localStorage.getItem(IDEA_BOOK_STORE_KEY)).toBeNull();
  });

  it('a Firebase sign-out that fails still removes it (the clear sits in a finally)', async () => {
    putRecord();
    h.signOutFails = true;
    await expect(signOut()).rejects.toThrow('Failed to sign out');
    expect(localStorage.getItem(IDEA_BOOK_STORE_KEY)).toBeNull();
  });

  it('a book read still out at sign-out never writes the view back', async () => {
    const stop = subscribeAuthIdentity(() => {});
    authAnswers({ uid: 'owner-1' });
    let api = null;
    function Probe() { api = useIdeaBook({ enabled: true }); return null; }
    render(<Probe />);
    expect(h.calls).toEqual(['/api/practice-field/book']);
    await act(async () => { await signOut(); });
    h.release(view());
    await flush();
    expect(localStorage.getItem(IDEA_BOOK_STORE_KEY)).toBeNull();
    expect(api.read.status).toBe('idle');
    stop();
  });
});

describe('the identity source removes it whenever the identity becomes nobody', () => {
  it('a sign-out in another tab, or a session that ended on its own (Firebase answers null): gone, with no reader mounted', () => {
    const stop = subscribeAuthIdentity(() => {});
    authAnswers({ uid: 'owner-1' });
    putRecord();
    authAnswers(null);
    expect(readAuthIdentity()).toMatchObject({ resolved: true, uid: null });
    expect(localStorage.getItem(IDEA_BOOK_STORE_KEY)).toBeNull();
    stop();
  });

  it('a page opened signed out (the first answer is nobody): a view left by an ended session goes', () => {
    putRecord();
    const stop = subscribeAuthIdentity(() => {});
    authAnswers(null);
    expect(localStorage.getItem(IDEA_BOOK_STORE_KEY)).toBeNull();
    stop();
  });

  it('the owner signing in keeps it — the first paint reads it next', () => {
    putRecord('owner-1');
    const stop = subscribeAuthIdentity(() => {});
    authAnswers({ uid: 'owner-1' });
    expect(storedUid()).toBe('owner-1');
    stop();
  });

  it('review A2: another player signed in with no sign-out between (owner-1, then owner-2): gone, with no reader mounted', () => {
    putRecord('owner-1');
    const stop = subscribeAuthIdentity(() => {});
    authAnswers({ uid: 'owner-1' });
    expect(storedUid()).toBe('owner-1');
    authAnswers({ uid: 'owner-2' });
    expect(readAuthIdentity()).toMatchObject({ resolved: true, uid: 'owner-2' });
    expect(localStorage.getItem(IDEA_BOOK_STORE_KEY)).toBeNull();
    stop();
  });

  it('review A2: a page opened by another player (the first answer is owner-2) removes owner-1\'s record; an unreadable one goes too', () => {
    putRecord('owner-1');
    let stop = subscribeAuthIdentity(() => {});
    authAnswers({ uid: 'owner-2' });
    expect(localStorage.getItem(IDEA_BOOK_STORE_KEY)).toBeNull();
    stop();
    resetAuthIdentityForTests();
    h.listeners = [];
    localStorage.setItem(IDEA_BOOK_STORE_KEY, '{"uid":');
    stop = subscribeAuthIdentity(() => {});
    authAnswers({ uid: 'owner-1' });
    expect(localStorage.getItem(IDEA_BOOK_STORE_KEY)).toBeNull();
    stop();
  });

  it('review A2: the identity source never throws when storage does', () => {
    putRecord('owner-1');
    const get = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('SecurityError'); });
    const remove = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => { throw new Error('SecurityError'); });
    const stop = subscribeAuthIdentity(() => {});
    expect(() => authAnswers({ uid: 'owner-2' })).not.toThrow();
    expect(() => authAnswers(null)).not.toThrow();
    expect(readAuthIdentity()).toMatchObject({ resolved: true, uid: null });
    get.mockRestore();
    remove.mockRestore();
    stop();
  });
});
