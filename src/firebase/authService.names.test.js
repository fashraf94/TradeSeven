// src/firebase/authService.names.test.js
//
// The name a new account stores: never an e-mail address, nor the part before its @. Other players read this name.
//
// The REAL authService over a made-up Firebase: accounts and profiles in memory. The Google account is `fb.google`.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const fb = vi.hoisted(() => ({ auth: { currentUser: null }, google: null, accounts: null, users: null }));
vi.mock('./config', () => ({ auth: fb.auth, db: {}, default: {} }));
vi.mock('firebase/auth', () => ({
  createUserWithEmailAndPassword: async (auth, email) => {
    const user = { uid: `uid-${fb.accounts.size + 1}`, email, displayName: null };
    fb.accounts.set(email, user);
    auth.currentUser = user;
    return { user };
  },
  updateProfile: async (user, patch) => { Object.assign(user, patch); },
  signInWithPopup: async () => ({ user: fb.google }),
  GoogleAuthProvider: class { setCustomParameters() {} addScope() {} },
  signInWithEmailAndPassword: vi.fn(), onAuthStateChanged: vi.fn(), signOut: vi.fn(), sendPasswordResetEmail: vi.fn(),
}));
vi.mock('firebase/firestore', () => {
  const read = (ref) => ({ exists: () => fb.users.has(ref.id), data: () => structuredClone(fb.users.get(ref.id)) });
  const put = (ref, d) => { fb.users.set(ref.id, structuredClone(d)); };
  return {
    doc: (_db, col, id) => ({ col, id }),
    getDoc: async (ref) => read(ref),
    setDoc: async (ref, d) => put(ref, d),
    updateDoc: async (ref) => { if (!fb.users.has(ref.id)) throw Object.assign(new Error('none'), { code: 'not-found' }); },
    runTransaction: async (_db, body) => body({ get: async (ref) => read(ref), set: put }),
    serverTimestamp: () => 'ts',
  };
});
vi.mock('../components/PracticeField/ideaBookStore', () => ({ clearStoredIdeaBook: () => {} }));

import * as authService from './authService';
import { USERNAME_GIVES_EMAIL_AWAY } from '../constants/leagueTournament';

const EMAIL = 'ada.half@example.com';

beforeEach(() => {
  Object.assign(fb, { accounts: new Map(), users: new Map(), google: null });
  fb.auth.currentUser = null;
  for (const m of ['error', 'warn', 'log']) vi.spyOn(console, m).mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

describe('sign-up with an e-mail', () => {
  it.each([
    ['the part before the @', 'ada.half'], ['the same in other letters', 'ADA.Half'], ['with spaces at the ends', '  ada.half '],
    ['the whole address', EMAIL], ['another address', 'bo@else.org'],
  ])('%s is refused with the sentence, and no account is made', async (_what, username) => {
    await expect(authService.signUp(EMAIL, 'secret1', username)).rejects.toThrow(new Error(USERNAME_GIVES_EMAIL_AWAY));
    expect(fb.accounts.size + fb.users.size).toBe(0);
  });

  it('an ordinary name goes through as typed, on the account and in the profile', async () => {
    for (const [i, username] of ['Ada L', 'ada', 'ada.half2'].entries()) {
      const email = EMAIL.replace('half', `half${'x'.repeat(i)}`);
      await authService.signUp(email, 'secret1', username);
      const { uid, displayName } = fb.accounts.get(email);
      expect(displayName).toBe(username);
      expect(fb.users.get(uid).profile).toMatchObject({ username, displayName: username });
    }
  });

  it('the length checks still come first', async () => {
    await expect(authService.signUp('ab@example.com', 'secret1', 'ab')).rejects.toThrow(/between 3 and 20/);
  });
});

describe('the first sign-in with Google', () => {
  it.each([
    ['no name on the Google account', null, 'Player'], ['an empty name', '  ', 'Player'],
    ['a name that is the half', 'Ada.Half', 'Player'], ['a name that is an address', EMAIL, 'Player'],
    ['a name that is the account id', 'g-1', 'Player'], ['an ordinary name', 'Ada Lovelace', 'Ada Lovelace'],
  ])('%s', async (_what, displayName, stored) => {
    fb.google = { uid: 'g-1', email: EMAIL, displayName, photoURL: null };
    await authService.signInWithGoogle();
    expect(fb.users.get('g-1').profile).toMatchObject({ username: stored, displayName: stored });
    expect(JSON.stringify(fb.users.get('g-1').profile)).not.toMatch(/ada\.half/i);
  });

  it('a profile that is there already keeps its name: this build repairs nothing stored', async () => {
    fb.google = { uid: 'g-1', email: EMAIL, displayName: null, photoURL: null };
    fb.users.set('g-1', { auth: { uid: 'g-1', email: EMAIL }, profile: { username: 'ada.half', displayName: 'ada.half' } });
    await authService.signInWithGoogle();
    expect(fb.users.get('g-1').profile).toEqual({ username: 'ada.half', displayName: 'ada.half' });
  });
});
