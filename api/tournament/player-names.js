// api/tournament/player-names.js
//
// GET /api/tournament/player-names?ids=a,b,c — the names of League players, and nothing else about them.
//
// A player's profile (users/{uid}) holds their e-mail, so firestore.rules lets a signed-in account read its own and no
// other (pilot audit, item A). The League shows other players' names; this is where it gets them
// (src/services/tournamentGroupService.js fetchDisplayNames).
//
// THE ORDER: the shared checks with the per-address limiter; GET only (405); the uid from the VERIFIED token (401); the
// ids (400); the per-player limiter, before any read (429); one read per id; 200 { names: { [id]: name } }.
//
// WHAT A NAME CAN BE: the League's one chain (leagueTournament.js profileDisplayName), or "Player" for an id with no
// profile or no usable name. "Player" too where the stored name is an e-mail address, or the part of that account's
// own e-mail before the @: a Google sign-in without a name stores that half (src/firebase/authService.js), and
// answering it would hand out what the rule closes. Nothing stored is changed.
//
// An id whose profile could not be READ is left out of the answer: the League shows "Player" for it and asks again next
// time. A CPU seat has no profile, and an odd id is no player's: neither is looked up.

import { getFirebaseAdmin } from '../_utils/firebaseAdmin.js';
import { applySecurityMiddleware } from '../_utils/security.js';
import { requireAuth } from '../_utils/authMiddleware.js';
import { isValidForgeId } from '../_utils/idValidation.js';
import {
  NEUTRAL_PLAYER_NAME, PLAYER_NAMES_MAX_IDS, isCpuUserId, profileDisplayName,
} from '../../src/constants/leagueTournament.js';

export const config = { maxDuration: 10 };

/** The per-address window (the shared middleware's limiter). */
export const PLAYER_NAMES_IP_RATE_LIMIT = Object.freeze({ limit: 60, windowMs: 60_000 });
/** The per-player window, kept in this process (cockpit-status's precedent). */
export const PLAYER_NAMES_USER_RATE_LIMIT = Object.freeze({ limit: 30, windowMs: 60_000 });

const windows = new Map();
/** Record one request against the player's own window; true when it is already full. */
function userRateLimited(uid, nowMs = Date.now()) {
  const { limit, windowMs } = PLAYER_NAMES_USER_RATE_LIMIT;
  const kept = (windows.get(uid) || []).filter((t) => nowMs - t < windowMs);
  const full = kept.length >= limit;
  if (!full) kept.push(nowMs);
  windows.set(uid, kept);
  return full;
}
/** Tests only. */
export function resetPlayerNamesRateLimit() { windows.clear(); }

const EMAIL_SHAPE = /\S@\S+\.\S/;
const beforeTheAt = (email) => (typeof email === 'string' ? email.split('@')[0].trim().toLowerCase() : '');

/** The name OTHER players may see for a profile: the League's name for it, or "Player" (the header's rule). Pure. */
export function publicPlayerName(userDoc, uid) {
  const name = profileDisplayName(userDoc, uid);
  if (name == null || EMAIL_SHAPE.test(name)) return NEUTRAL_PLAYER_NAME;
  const halves = [userDoc.auth?.email, userDoc.email].map(beforeTheAt);
  return halves.includes(name.toLowerCase()) ? NEUTRAL_PLAYER_NAME : name;
}

export default async function handler(req, res) {
  if (applySecurityMiddleware(req, res, { rateLimit: { ...PLAYER_NAMES_IP_RATE_LIMIT } })) return;
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed. Use GET.' });
  }
  const user = await requireAuth(req, res);
  if (!user) return;

  const ids = [...new Set(String(req.query?.ids ?? '').split(',').map((id) => id.trim()).filter(Boolean))];
  if (ids.length === 0 || ids.length > PLAYER_NAMES_MAX_IDS) {
    return res.status(400).json({ error: 'invalid_request', message: `ids: 1 to ${PLAYER_NAMES_MAX_IDS} player ids, separated by commas` });
  }
  if (userRateLimited(user.uid)) {
    return res.status(429).json({ error: 'rate_limited' });
  }

  try {
    const users = getFirebaseAdmin().collection('users');
    const answers = await Promise.all(ids.map(async (id) => {
      if (isCpuUserId(id) || !isValidForgeId(id)) return [id, NEUTRAL_PLAYER_NAME];
      try {
        const snap = await users.doc(id).get();
        return [id, snap.exists ? publicPlayerName(snap.data(), id) : NEUTRAL_PLAYER_NAME];
      } catch (error) {
        console.warn('[PlayerNames] a profile could not be read:', error?.message || error);
        return null;
      }
    }));
    const names = Object.fromEntries(answers.filter(Boolean));
    if (Object.keys(names).length === 0) return res.status(500).json({ error: 'Could not read the names.' });
    return res.status(200).json({ names });
  } catch (error) {
    console.error('[PlayerNames] Error:', error?.message || error);
    return res.status(500).json({ error: 'Could not read the names.' });
  }
}
