// src/firebase/authService.halfSignUp.test.js
//
// Pilot audit, item G: a sign-up that breaks halfway must not lock the player out for good.
//
// A sign-up makes the account, puts the chosen name on it, and writes the profile last. When that last write failed,
// the next sign-in failed too (an update of a missing document is an error), and signing up again said the e-mail was
// taken. Now a sign-in that finds no profile makes it.
//
// The REAL authService over a made-up Firebase: accounts and profiles in memory. An update of a missing document fails
// with "not-found", and a transaction whose document changed after it was read runs again, as the real database does.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const fb = vi.hoisted(() => ({ auth: { currentUser: null } }));
vi.mock('./config', () => ({ auth: fb.auth, db: {}, default: {} }));
vi.mock('firebase/auth', () => ({
  createUserWithEmailAndPassword: async (auth, email) => {
    if (fb.accounts.has(email)) throw Object.assign(new Error('in use'), { code: 'auth/email-already-in-use' });
    const user = { uid: `uid-${email.split('@')[0]}`, email, displayName: null };
    fb.accounts.set(email, user);
    auth.currentUser = user;
    return { user };
  },
  signInWithEmailAndPassword: async (auth, email) => { const user = fb.accounts.get(email); auth.currentUser = user; return { user }; },
  updateProfile: async (user, patch) => { if (fb.failNaming) throw Object.assign(new Error('network'), { code: 'auth/network-request-failed' }); Object.assign(user, patch); },
  onAuthStateChanged: vi.fn(), signOut: vi.fn(), sendPasswordResetEmail: vi.fn(), GoogleAuthProvider: class {}, signInWithPopup: vi.fn(),
}));
vi.mock('firebase/firestore', () => {
  const offline = () => Object.assign(new Error('Failed to get document because the client is offline.'), { code: 'unavailable' });
  const copy = (v) => (v === undefined ? undefined : structuredClone(v));
  const read = (ref) => { const d = copy(fb.users.get(ref.id)); return { exists: () => d !== undefined, data: () => d }; };
  const put = (ref, d) => { fb.writes.push(['set', ref.id]); fb.users.set(ref.id, copy(d)); };
  return {
    doc: (_db, col, id) => ({ col, id }),
    getDoc: async (ref) => {
      if (fb.failReads > 0) { fb.failReads -= 1; throw offline(); }
      const answer = read(ref);
      fb.afterRead?.(ref.id);
      return answer;
    },
    setDoc: async (ref, d) => { if (fb.failSets > 0) { fb.failSets -= 1; throw offline(); } put(ref, d); },
    updateDoc: async (ref, patch) => {
      if (!fb.users.has(ref.id)) throw Object.assign(new Error('No document to update'), { code: 'not-found' });
      fb.writes.push(['update', ref.id, Object.keys(patch).sort()]);
      const d = fb.users.get(ref.id);
      if ('auth.lastLoginAt' in patch) d.auth.lastLoginAt = patch['auth.lastLoginAt'];
      if ('updatedAt' in patch) d.updatedAt = patch.updatedAt;
    },
    runTransaction: async (_db, body) => {
      for (;;) {
        const seen = new Map();
        const sets = [];
        const out = await body({
          get: async (ref) => { const a = read(ref); seen.set(ref.id, JSON.stringify(a.data())); fb.insideTx?.(ref.id); return a; },
          set: (ref, d) => { sets.push([ref, d]); },
        });
        if ([...seen].some(([id, was]) => JSON.stringify(fb.users.get(id)) !== was)) continue; // changed since it was read
        for (const [ref, d] of sets) put(ref, d);
        return out;
      }
    },
    serverTimestamp: () => 'ts',
  };
});
vi.mock('../components/PracticeField/ideaBookStore', () => ({ clearStoredIdeaBook: () => {} }));

import * as authService from './authService';

const EMAIL = 'ada.half@example.com';
const UID = 'uid-ada.half';
const said = (promise) => promise.then(() => 'ok', (e) => e.message);
const fieldsOf = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? [`${p}${k}`, ...fieldsOf(v, `${p}${k}.`)] : [`${p}${k}`])).sort();

beforeEach(() => {
  Object.assign(fb, { accounts: new Map(), users: new Map(), writes: [], failSets: 0, failReads: 0, failNaming: false, afterRead: null, insideTx: null });
  fb.auth.currentUser = null;
  for (const m of ['error', 'warn', 'log']) vi.spyOn(console, m).mockImplementation(() => {});
});
afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

/** An account whose profile write failed. */
const halfSignUp = async () => {
  fb.failSets = 1;
  expect(await said(authService.signUp(EMAIL, 'secret1', 'Ada'))).not.toBe('ok');
  expect(fb.users.has(UID)).toBe(false);
  expect(fb.accounts.has(EMAIL)).toBe(true);
};

describe('the account was made, the profile was not', () => {
  it('G1 the next sign-in makes the profile, with every field a sign-up writes and the chosen name, and lets the player in', async () => {
    await authService.signUp('whole@example.com', 'secret1', 'Whole W');
    await halfSignUp();
    const { user, userData } = await authService.signIn(EMAIL, 'secret1');
    expect(user.uid).toBe(UID);
    expect(userData).toEqual(fb.users.get(UID));
    expect(userData.profile).toEqual({ username: 'Ada', displayName: 'Ada', avatarUrl: null, bio: null });
    expect(userData.auth).toMatchObject({ uid: UID, email: EMAIL });
    expect(fieldsOf(userData)).toEqual(fieldsOf(fb.users.get('uid-whole')));
    const starting = ({ _v, stats, settings, achievements, metadata, archived }) => ({ _v, stats, settings, achievements, metadata, archived });
    expect(starting(userData)).toEqual(starting(fb.users.get('uid-whole')));
  });

  it('G2 the name was never saved either: the profile says "Player", and nothing of the e-mail', async () => {
    fb.failNaming = true;
    expect(await said(authService.signUp(EMAIL, 'secret1', 'Ada'))).not.toBe('ok');
    const { userData } = await authService.signIn(EMAIL, 'secret1');
    expect(userData.profile).toEqual({ username: 'Player', displayName: 'Player', avatarUrl: null, bio: null });
  });

  it('G3 a name of blanks counts as no name', async () => {
    await halfSignUp();
    fb.accounts.get(EMAIL).displayName = '   ';
    expect((await authService.signIn(EMAIL, 'secret1')).userData.profile.displayName).toBe('Player');
  });

  it('G4 the read fails: the sign-in fails, and nothing is made', async () => {
    await halfSignUp();
    fb.failReads = 1;
    expect(await said(authService.signIn(EMAIL, 'secret1'))).toMatch(/offline/);
    expect(fb.writes).toEqual([]);
    expect(fb.users.has(UID)).toBe(false);
  });

  it('G5 a profile that appears after "there is none" is kept and handed back, not written over', async () => {
    await authService.signUp('whole@example.com', 'secret1', 'Whole W');
    await halfSignUp();
    const made = { ...structuredClone(fb.users.get('uid-whole')), auth: { uid: UID, email: EMAIL }, stats: { xp: 900 } };
    fb.afterRead = (id) => { if (id === UID) fb.users.set(UID, structuredClone(made)); };     // before the one step begins
    expect((await authService.signIn(EMAIL, 'secret1')).userData).toEqual(made);
    expect(fb.users.get(UID)).toEqual(made);
  });

  it('G6 the same when it appears in the middle of that step', async () => {
    await authService.signUp('whole@example.com', 'secret1', 'Whole W');
    await halfSignUp();
    const made = { ...structuredClone(fb.users.get('uid-whole')), auth: { uid: UID, email: EMAIL }, stats: { xp: 900 } };
    fb.insideTx = (id) => { fb.insideTx = null; fb.users.set(id, structuredClone(made)); };
    expect((await authService.signIn(EMAIL, 'secret1')).userData).toEqual(made);
    expect(fb.users.get(UID)).toEqual(made);
  });

  it('G7 once made, the next sign-in is an ordinary one', async () => {
    await halfSignUp();
    await authService.signIn(EMAIL, 'secret1');
    fb.writes.length = 0;
    expect((await authService.signIn(EMAIL, 'secret1')).userData.profile.username).toBe('Ada');
    expect(fb.writes).toEqual([['update', UID, ['auth.lastLoginAt', 'updatedAt']]]);
  });
});

describe('CONTROL: a player whose profile is there', () => {
  it('GC1 signs in with one small update, and gets the profile as stored, with this sign-in as the last one', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-28T15:00:00.000Z') });
    await authService.signUp('whole@example.com', 'secret1', 'Whole W');
    fb.users.get('uid-whole').stats.xp = 2000;
    fb.users.get('uid-whole').equipped = { kept: true };
    const before = structuredClone(fb.users.get('uid-whole'));
    fb.writes.length = 0;
    vi.setSystemTime(new Date('2026-12-29T09:30:00.000Z'));
    const { userData } = await authService.signIn('whole@example.com', 'secret1');
    expect(fb.writes).toEqual([['update', 'uid-whole', ['auth.lastLoginAt', 'updatedAt']]]);
    const now = '2026-12-29T09:30:00.000Z';
    expect(userData).toEqual({ ...before, auth: { ...before.auth, lastLoginAt: now }, updatedAt: now });
    expect(userData).toEqual(fb.users.get('uid-whole'));
  });

  it('GC2 a sign-up writes the profile it always wrote', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-28T15:00:00.000Z') });
    const now = '2026-12-28T15:00:00.000Z';
    const { userData } = await authService.signUp('whole@example.com', 'secret1', 'Whole W');
    expect(userData).toEqual({
      _v: 1,
      auth: { uid: 'uid-whole', email: 'whole@example.com', createdAt: now, lastLoginAt: now },
      profile: { username: 'Whole W', displayName: 'Whole W', avatarUrl: null, bio: null },
      stats: { xp: 0, level: 1, rank: 'Beginner', wins: 0, losses: 0, totalBattles: 0, winStreak: 0, longestWinStreak: 0, totalXPEarned: 0 },
      settings: {
        notifications: { battleStart: true, battleEnd: true, challengeAvailable: true },
        privacy: { showStats: true, allowChallenges: true },
      },
      achievements: [],
      metadata: { referralCode: null, premiumTier: null, flags: {} },
      archived: false,
      updatedAt: now,
    });
    expect(fb.users.get('uid-whole')).toEqual(userData);
  });

  it('GC3 signing up again with a taken e-mail still says so', async () => {
    await authService.signUp('whole@example.com', 'secret1', 'Whole W');
    expect(await said(authService.signUp('whole@example.com', 'secret1', 'Whole W'))).toMatch(/already registered/);
  });
});
