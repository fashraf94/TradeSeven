// @vitest-environment jsdom
//
// THE VIEWER'S OWN VERDICT ACROSS A CHANGE OF ACCOUNT (the follow-up build of 2 Dec 2026, OB-4; review L1-3): the REAL
// UserContext (authService.onAuthChange → getUserData → setUser), the real auth fetch (fetchWithAuth → getIdToken) and
// the real SheetViewerAsk + sheetViewer.js. Mocked: Firebase's auth listener and the users/{uid} read (each held until
// the row lands it), and the route (global fetch), which answers — as the route does — for the uid in the Bearer token
// only.
//
// UserContext sets a player only after their user document is read, while the auth fetch sends the token of whoever
// Firebase holds NOW. Another tab signing in during that read made the ask "for X" carry Y's token and keep Y's answer
// under X. The ask now goes out only when the token is the asked uid's, and a kept yes holds only while that uid is the
// signed-in Firebase user.
//
// Since the pilot audit (item H, Dec 2026) onAuthChange itself drops an answer that arrives after the account changed,
// so X's late document no longer puts X on screen under Y's session. What still can: X is on screen, another tab signs
// in as Y, and Y's document is still being read (the fifth row).

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';

const FLAGS = vi.hoisted(() => ({ RESEARCH_MODAL_SHEET_MODE: 'allowlist', RESEARCH_MODAL_SHEET_MODES: Object.freeze(['off', 'allowlist', 'on']) }));
vi.mock('../../../config/researchModalFlags', () => FLAGS);
vi.mock('../../../config/researchModalFlags.js', () => FLAGS);
const H = vi.hoisted(() => ({ listener: null, docs: new Map(), pend: new Map(), allow: [], asked: [] }));
vi.mock('../../../firebase/config');
vi.mock('firebase/auth', () => ({
  onAuthStateChanged: (_a, cb) => { H.listener = cb; return () => {}; },
  createUserWithEmailAndPassword: vi.fn(), signInWithEmailAndPassword: vi.fn(), signOut: vi.fn(), sendPasswordResetEmail: vi.fn(),
  updateProfile: vi.fn(), GoogleAuthProvider: class {}, signInWithPopup: vi.fn(),
}));
vi.mock('firebase/firestore', () => ({
  doc: (_db, _c, uid) => ({ uid }), setDoc: vi.fn(), updateDoc: vi.fn(), serverTimestamp: () => 0,
  getDoc: (ref) => new Promise((resolve) => { H.pend.set(ref.uid, () => { const d = H.docs.get(ref.uid); resolve({ exists: () => d != null, data: () => d }); }); }),
}));

import { auth } from '../../../firebase/config';
import { UserProvider, useUser } from '../../../contexts/UserContext';
import SheetViewerAsk from './SheetViewerAsk';
import { sheetViewerVerdict, resetSheetViewerVerdict } from './sheetViewer.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const fbUser = (uid) => ({ uid, getIdToken: async () => `tok-${uid}` });
let seen = null;
function Probe() { const { user } = useUser(); seen = user?.uid ?? null; return null; }
let root, container;
beforeEach(() => {
  H.docs.clear(); H.pend.clear(); H.allow = []; H.asked = []; auth.currentUser = null; resetSheetViewerVerdict();
  vi.spyOn(console, 'error').mockImplementation(() => {}); vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.stubGlobal('fetch', async (url, o) => {
    const uid = String(o?.headers?.Authorization ?? '').replace('Bearer tok-', '') || null;
    H.asked.push(uid);
    if (!uid) return { ok: false, status: 401, json: async () => ({}) };
    return { ok: true, status: 200, json: async () => ({ allowlisted: H.allow.includes(uid) }) };
  });
  container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container);
  act(() => root.render(<UserProvider><SheetViewerAsk /><Probe /></UserProvider>));
});
afterEach(() => { act(() => root.unmount()); container.remove(); vi.unstubAllGlobals(); vi.restoreAllMocks(); resetSheetViewerVerdict(); });
const settle = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
/** Firebase's auth changes (another tab, or a restore): `auth.currentUser` first, then the listener. */
const fire = async (uid) => { auth.currentUser = uid ? fbUser(uid) : null; await act(async () => { H.listener(auth.currentUser); }); };
/** The users/{uid} read lands. */
const land = async (uid) => { await act(async () => { H.pend.get(uid)(); }); await settle(); };

describe('the viewer\'s verdict across a change of account (the real UserContext and auth fetch)', () => {
  it('X signs in: one ask, with X\'s token; a missing user document for Y clears the context and the answer', async () => {
    H.docs.set('X', { auth: { uid: 'X' } }); H.allow = ['X'];
    await fire('X'); await land('X');
    expect(seen).toBe('X');
    expect(sheetViewerVerdict()).toBe(true);
    await fire('Y'); await land('Y'); // no users/Y document: onAuthChange answers null
    expect(seen).toBe(null);
    expect(sheetViewerVerdict()).toBe(false);
    expect(H.asked).toEqual(['X']);
  });
  it('Y signs in (another tab) while X\'s user document is still being read: nothing is asked with Y\'s token for X; Y\'s own ask follows', async () => {
    H.docs.set('X', { auth: { uid: 'X' } }); H.docs.set('Y', { auth: { uid: 'Y' } }); H.allow = ['Y'];
    await fire('X'); await fire('Y'); // Firebase holds Y; both reads are out
    await land('X'); // too late: the account is Y's now, so X's document is dropped
    expect(seen).toBe(null);
    expect(H.asked).toEqual([]);
    expect(sheetViewerVerdict()).toBe(false);
    await land('Y');
    expect(seen).toBe('Y');
    expect(H.asked).toEqual(['Y']);
    expect(sheetViewerVerdict()).toBe(true);
  });
  it('Y\'s document lands first, X\'s after it: X\'s is dropped, and the kept answer is Y\'s own', async () => {
    H.docs.set('X', { auth: { uid: 'X' } }); H.docs.set('Y', { auth: { uid: 'Y' } }); H.allow = ['Y'];
    await fire('X'); await fire('Y');
    await land('Y'); await land('X');
    expect(seen).toBe('Y');
    expect(auth.currentUser.uid).toBe('Y');
    expect(H.asked).toEqual(['Y']);
    expect(sheetViewerVerdict()).toBe(true);
  });
  it('X is on screen with a yes, and Y signs in (another tab): while Y\'s document is still being read the yes is not read as X\'s, and nothing is asked for X with Y\'s token', async () => {
    H.docs.set('X', { auth: { uid: 'X' } }); H.docs.set('Y', { auth: { uid: 'Y' } }); H.allow = ['X'];
    await fire('X'); await land('X');
    expect(sheetViewerVerdict()).toBe(true);
    await fire('Y'); await settle(); // the context still says X, the token is Y's
    expect(seen).toBe('X');
    expect(auth.currentUser.uid).toBe('Y');
    expect(sheetViewerVerdict()).toBe(false);
    expect(H.asked).toEqual(['X']);
    await land('Y');
    expect(seen).toBe('Y');
    expect(sheetViewerVerdict()).toBe(false); // Y asked, and the answer was no
    expect(H.asked).toEqual(['X', 'Y']);
  });
  it('sign-out, then another player (X → nobody → Y): the yes is dropped at the sign-out, Y asks with Y\'s token', async () => {
    H.docs.set('X', { auth: { uid: 'X' } }); H.docs.set('Y', { auth: { uid: 'Y' } }); H.allow = ['X'];
    await fire('X'); await land('X');
    expect(sheetViewerVerdict()).toBe(true);
    await fire(null); await settle();
    expect(seen).toBe(null);
    expect(sheetViewerVerdict()).toBe(false);
    await fire('Y'); await land('Y');
    expect(seen).toBe('Y');
    expect(sheetViewerVerdict()).toBe(false);
    expect(H.asked).toEqual(['X', 'Y']);
  });
});
