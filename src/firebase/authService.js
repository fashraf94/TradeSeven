// src/firebase/authService.js
// Firebase Authentication service for FantasyTrades

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup
} from 'firebase/auth';
import { doc, setDoc, getDoc, updateDoc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './config';
// Practice Field build B7 (ruling B7-2): the idea book's view kept on the device is removed at sign-out itself.
import { clearStoredIdeaBook } from '../components/PracticeField/ideaBookStore';
import { USERNAME_GIVES_EMAIL_AWAY, nameGivesEmailAway, nameOthersMaySee } from '../constants/leagueTournament';

/**
 * A new profile, users/{uid}, as a sign-up writes it. One place, so that a profile made later for an account that has
 * none (makeMissingProfile below) carries the same fields.
 */
function newProfile(user, username) {
  return {
    _v: 1,

    auth: {
      uid: user.uid,
      email: user.email,
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString()
    },

    profile: {
      username: username,
      displayName: username,
      avatarUrl: null,
      bio: null
    },

    stats: {
      xp: 0,
      level: 1,
      rank: 'Beginner',
      wins: 0,
      losses: 0,
      totalBattles: 0,
      winStreak: 0,
      longestWinStreak: 0,
      totalXPEarned: 0
    },

    settings: {
      notifications: {
        battleStart: true,
        battleEnd: true,
        challengeAvailable: true
      },
      privacy: {
        showStats: true,
        allowChallenges: true
      }
    },

    achievements: [],

    metadata: {
      referralCode: null,
      premiumTier: null,
      flags: {}
    },

    archived: false,
    updatedAt: new Date().toISOString()
  };
}

/**
 * Pilot audit, item G: the profile of an account that has none. A sign-up makes the account first and the profile
 * last; when it broke in between, the player could neither sign in (an update of a missing document fails) nor sign up
 * again (the e-mail is taken).
 *
 * One transaction: it reads the profile from the server, and one that turns out to be there is returned and never
 * written over. The name chosen at sign-up is kept on the account; an account that has none is "Player", never the
 * first half of the e-mail.
 */
async function makeMissingProfile(user) {
  const userRef = doc(db, 'users', user.uid);
  return runTransaction(db, async (tx) => {
    const found = await tx.get(userRef);
    if (found.exists()) return found.data();
    const userData = newProfile(user, user.displayName?.trim() || 'Player');
    tx.set(userRef, userData);
    return userData;
  });
}

/**
 * Sign up a new user
 *
 * @param {string} email - User's email
 * @param {string} password - User's password
 * @param {string} username - User's chosen username
 * @returns {Promise<{user, userData}>} - Firebase user and Firestore user data
 */
export async function signUp(email, password, username) {
  try {
    // Validate inputs
    if (!email || !password || !username) {
      throw new Error('Email, password, and username are required');
    }

    if (username.length < 3 || username.length > 20) {
      throw new Error('Username must be between 3 and 20 characters');
    }

    if (nameGivesEmailAway(username, [email])) {
      throw new Error(USERNAME_GIVES_EMAIL_AWAY);
    }

    if (password.length < 6) {
      throw new Error('Password must be at least 6 characters');
    }

    // TODO: Check username uniqueness (add this in Phase 2)
    // const usernameExists = await checkUsernameExists(username);
    // if (usernameExists) throw new Error('Username already taken');

    // Create Firebase Auth user
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // Update display name
    await updateProfile(user, { displayName: username });

    // Create Firestore user document
    const userData = newProfile(user, username);

    // Save to Firestore
    await setDoc(doc(db, 'users', user.uid), userData);

    console.log('✅ User signed up successfully:', username);

    return { user, userData };
  } catch (error) {
    console.error('❌ Sign up error:', error);

    // Parse Firebase error messages to user-friendly format
    const errorMessage = parseAuthError(error);
    throw new Error(errorMessage);
  }
}

/**
 * Sign in an existing user
 *
 * @param {string} email - User's email
 * @param {string} password - User's password
 * @returns {Promise<{user, userData}>} - Firebase user and Firestore user data
 */
export async function signIn(email, password) {
  try {
    // Validate inputs
    if (!email || !password) {
      throw new Error('Email and password are required');
    }

    // Sign in with Firebase Auth
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // Read the profile first: only a database that answers "there is none" has one made (item G). A read that fails
    // makes nothing.
    const userRef = doc(db, 'users', user.uid);
    const userDoc = await getDoc(userRef);

    if (!userDoc.exists()) {
      const userData = await makeMissingProfile(user);
      console.log('✅ User signed in, missing profile made:', userData.profile.username);
      return { user, userData };
    }

    // Update last login time
    const now = new Date().toISOString();
    await updateDoc(userRef, {
      'auth.lastLoginAt': now,
      updatedAt: now
    });

    const stored = userDoc.data();
    const userData = { ...stored, auth: { ...stored.auth, lastLoginAt: now }, updatedAt: now };

    console.log('✅ User signed in successfully:', userData.profile.username);

    return { user, userData };
  } catch (error) {
    console.error('❌ Sign in error:', error);

    // Parse Firebase error messages
    const errorMessage = parseAuthError(error);
    throw new Error(errorMessage);
  }
}

/**
 * Sign out the current user
 *
 * @returns {Promise<void>}
 */
export async function signOut() {
  try {
    await firebaseSignOut(auth);
    console.log('✅ User signed out successfully');
  } catch (error) {
    console.error('❌ Sign out error:', error);
    throw new Error('Failed to sign out. Please try again.');
  } finally {
    // B7-2: after Firebase has signed out (or failed to), so a book read still out at sign-out can never write it back.
    clearStoredIdeaBook();
  }
}

/**
 * Send password reset email
 *
 * @param {string} email - User's email
 * @returns {Promise<void>}
 */
export async function resetPassword(email) {
  try {
    if (!email) {
      throw new Error('Email is required');
    }

    await sendPasswordResetEmail(auth, email);
    console.log('✅ Password reset email sent to:', email);
  } catch (error) {
    console.error('❌ Password reset error:', error);
    const errorMessage = parseAuthError(error);
    throw new Error(errorMessage);
  }
}

// getUserData's own code for "the database answered: there is no such profile"
const PROFILE_MISSING = 'profile/missing';

/**
 * Get current user data from Firestore
 *
 * @param {string} userId - Firebase Auth UID
 * @returns {Promise<Object>} - User data
 */
export async function getUserData(userId) {
  try {
    const userDoc = await getDoc(doc(db, 'users', userId));

    if (!userDoc.exists()) {
      throw Object.assign(new Error('User not found'), { code: PROFILE_MISSING });
    }

    return userDoc.data();
  } catch (error) {
    console.error('❌ Error fetching user data:', error);
    throw error;
  }
}

/**
 * Update user stats (XP, wins, losses, etc.)
 *
 * @param {string} userId - Firebase Auth UID
 * @param {Object} stats - Stats to update
 * @returns {Promise<void>}
 */
export async function updateUserStats(userId, stats) {
  try {
    const userRef = doc(db, 'users', userId);

    const updates = {
      updatedAt: new Date().toISOString()
    };

    // Build update object with dot notation for nested fields
    Object.keys(stats).forEach(key => {
      updates[`stats.${key}`] = stats[key];
    });

    await updateDoc(userRef, updates);

    console.log('✅ User stats updated:', stats);
  } catch (error) {
    console.error('❌ Error updating user stats:', error);
    throw error;
  }
}

// Pilot audit, item H: how a failed profile read is tried again. The pauses grow, and the last one repeats.
const PROFILE_RETRY_MS = [500, 1000, 2000, 4000, 8000, 15000];
// These failures pass on their own (the database was not reached, or could not answer just then): tried until it answers.
const PASSING_FAILURES = new Set(['unavailable', 'deadline-exceeded', 'resource-exhausted', 'aborted', 'cancelled', 'internal', 'unknown']);
// Any other failure, a read the database REFUSES above all, is tried again this many times and then given up. Without
// an end, a mistake in the published rules would hold every player on the loading screen with no way out.
const REFUSED_RETRIES = 3;

/**
 * Listen to who is signed in. The callback gets one of:
 *
 *   null                                    nobody is signed in
 *   { user, userData, retried }             signed in, with the profile; `retried` when it took more than one try
 *   { user, userData: null, waiting: true } signed in, the profile could not be read yet; more tries follow
 *   { user, userData: null }                signed in, and there is no profile to show: the account has none, or the
 *                                           database refuses the read
 *
 * Every error used to be reported as "nobody is signed in", so one failed read put a signed-in player on the login
 * page (pilot audit, item H). An answer that arrives after a sign-out or a change of account is dropped.
 *
 * @param {Function} callback
 * @returns {Function} - Unsubscribe function
 */
export function onAuthChange(callback) {
  // Goes up with every answer from Firebase, and when the listener stops: what was asked before then is out of date.
  let turn = 0;
  let nextTry = null;

  const readProfile = async (user, asked, tries) => {
    let userData = null;
    let failure = null;
    try {
      userData = await getUserData(user.uid);
    } catch (error) {
      failure = error;
    }
    if (asked !== turn) return;

    if (!failure) {
      callback({ user, userData, retried: tries > 0 });
      return;
    }
    const refused = !PASSING_FAILURES.has(failure.code) && tries >= REFUSED_RETRIES;
    if (failure.code === PROFILE_MISSING || refused) {
      callback({ user, userData: null });
      return;
    }
    if (tries === 0) callback({ user, userData: null, waiting: true });
    nextTry = setTimeout(() => readProfile(user, asked, tries + 1), PROFILE_RETRY_MS[Math.min(tries, PROFILE_RETRY_MS.length - 1)]);
  };

  const stop = onAuthStateChanged(auth, (user) => {
    turn += 1;
    clearTimeout(nextTry);
    if (user) readProfile(user, turn, 0);
    else callback(null);
  });
  return () => {
    turn += 1;
    clearTimeout(nextTry);
    stop();
  };
}

/**
 * Sign in with Google
 *
 * @returns {Promise<{user, userData}>} - Firebase user and Firestore user data
 */
export async function signInWithGoogle() {
  try {
    const provider = new GoogleAuthProvider();
    const credential = await signInWithPopup(auth, provider);
    const user = credential.user;

    // Check if user doc exists
    const userRef = doc(db, 'users', user.uid);
    const userDoc = await getDoc(userRef);

    if (!userDoc.exists()) {
      // First-time Google user — create profile doc. An account without a name, or whose name is an e-mail address or
      // half of its own, is "Player": other players see this name.
      const username = nameOthersMaySee(user.displayName, [user.email], user.uid);
      const userData = {
        _v: 1,
        auth: {
          uid: user.uid,
          email: user.email,
          createdAt: new Date().toISOString(),
          lastLoginAt: new Date().toISOString(),
        },
        profile: {
          username,
          displayName: username,
          avatarUrl: user.photoURL || null,
          bio: null,
        },
        stats: {
          xp: 0, level: 1, rank: 'Beginner',
          wins: 0, losses: 0, totalBattles: 0,
          winStreak: 0, longestWinStreak: 0, totalXPEarned: 0,
        },
        settings: {
          notifications: { battleStart: true, battleEnd: true, challengeAvailable: true },
          privacy: { showStats: true, allowChallenges: true },
        },
        achievements: [],
        metadata: { referralCode: null, premiumTier: null, flags: {} },
        archived: false,
        updatedAt: new Date().toISOString(),
      };

      await setDoc(userRef, userData);
      return { user, userData };
    }

    // Existing Google user — update last login
    await updateDoc(userRef, {
      'auth.lastLoginAt': new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    return { user, userData: userDoc.data() };
  } catch (error) {
    console.error('Google sign-in error:', error);
    const errorMessage = parseAuthError(error);
    throw new Error(errorMessage);
  }
}

/**
 * Get current authenticated user
 *
 * @returns {Object|null} - Current Firebase Auth user
 */
export function getCurrentUser() {
  return auth.currentUser;
}

/**
 * Get the current user's Firebase ID token for API authentication.
 * Returns null if not logged in (does not throw).
 * Token is auto-refreshed by Firebase SDK if expired.
 *
 * @returns {Promise<string|null>} - Firebase ID token or null
 */
export async function getIdToken() {
  const user = auth.currentUser;
  if (!user) return null;
  try {
    return await user.getIdToken();
  } catch (err) {
    console.error('[Auth] Failed to get ID token:', err);
    return null;
  }
}

/**
 * Parse Firebase Auth error codes to user-friendly messages
 *
 * @param {Error} error - Firebase error
 * @returns {string} - User-friendly error message
 */
function parseAuthError(error) {
  // If it's already a custom error message, return it
  if (!error.code) {
    return error.message || 'An unknown error occurred';
  }

  // Parse Firebase error codes
  switch (error.code) {
    case 'auth/email-already-in-use':
      return 'This email is already registered. Please sign in or use a different email.';

    case 'auth/invalid-email':
      return 'Invalid email address. Please check and try again.';

    case 'auth/operation-not-allowed':
      return 'Email/password sign-in is not enabled. Please contact support.';

    case 'auth/weak-password':
      return 'Password is too weak. Please use at least 6 characters.';

    case 'auth/user-disabled':
      return 'This account has been disabled. Please contact support.';

    case 'auth/user-not-found':
      return 'No account found with this email. Please sign up first.';

    case 'auth/wrong-password':
      return 'Incorrect password. Please try again.';

    case 'auth/invalid-credential':
      return 'Invalid email or password. Please check your credentials.';

    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please try again later.';

    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection.';

    case 'auth/popup-closed-by-user':
      return 'Sign-in was cancelled.';

    default:
      return error.message || 'Authentication failed. Please try again.';
  }
}

/**
 * Export all auth functions
 */
export default {
  signUp,
  signIn,
  signOut,
  signInWithGoogle,
  resetPassword,
  getUserData,
  updateUserStats,
  onAuthChange,
  getCurrentUser,
  getIdToken
};
