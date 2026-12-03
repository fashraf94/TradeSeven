// api/research/sheet-viewer.js
//
// GET /api/research/sheet-viewer — IS THE CALLER ON THE ALLOWLIST? The research
// modal's viewer-level verdict (the follow-up build of 2 Dec 2026, OB-3; spec
// docs/specs/CHART_READ_SPEC_V1.md V1.2): under RESEARCH_MODAL_SHEET_MODE
// 'allowlist', a stock opened OUTSIDE an agent battle shows the new modal to an
// allowlisted player. The per-battle verdict (cockpit-status) needs a battle the
// caller owns; a browse mount has none, so the client asks this once per page
// life (src/components/Research/Sheet/sheetViewer.js) and renders the answer.
//
// THE ANSWER is `{ allowlisted: boolean }` for the caller's OWN verified uid —
// isCockpitOwnerAllowlisted, the same list read the same way as cockpit-status's
// `allowlisted` and the server's Ask gate (researchAsk.js). Nothing about the
// list, the flag or anyone else leaves.
//
// THE ORDER, the same rungs as cockpit-status:
//   1  security middleware + the per-IP rate limit
//   2  `Cache-Control: private, no-store` on every answer from here on
//   3  method — GET only (405)
//   4  auth — the uid from the VERIFIED token; nothing is read from the request (401)
//   5  the per-user rate limit (429)
//   6  200 { allowlisted }
//
// It reads nothing and writes nothing: no Firestore, no provider, no model. The
// allowlist is the environment variable read at call time (callRecords/allowlist.js).

import { applySecurityMiddleware } from '../_utils/security.js';
import { requireAuth } from '../_utils/authMiddleware.js';
import { isCockpitOwnerAllowlisted } from '../_utils/callRecords/mode.js';

export const config = { maxDuration: 5 };

/** The per-IP window (the shared middleware's limiter) — cockpit-status's. */
export const SHEET_VIEWER_IP_RATE_LIMIT = Object.freeze({ limit: 60, windowMs: 60_000 });
/** The per-user window, kept in this process — cockpit-status's. */
export const SHEET_VIEWER_USER_RATE_LIMIT = Object.freeze({ limit: 30, windowMs: 60_000 });

const windows = new Map();
/** Record one request against the caller's own window; true when the window is already full. */
export function sheetViewerRateLimited(uid, nowMs = Date.now()) {
  const { limit, windowMs } = SHEET_VIEWER_USER_RATE_LIMIT;
  const kept = (windows.get(uid) || []).filter((t) => nowMs - t < windowMs);
  if (kept.length >= limit) { windows.set(uid, kept); return true; }
  kept.push(nowMs);
  windows.set(uid, kept);
  return false;
}
/** Tests only. */
export function resetSheetViewerRateLimit() { windows.clear(); }

export default async function handler(req, res) {
  // 1. The middleware's own answers (preflight, its 429) carry its no-store header.
  if (applySecurityMiddleware(req, res, { rateLimit: { limit: SHEET_VIEWER_IP_RATE_LIMIT.limit, windowMs: SHEET_VIEWER_IP_RATE_LIMIT.windowMs } })) {
    return;
  }
  // 2. Every answer from here on — errors included — is private and never stored.
  res.setHeader('Cache-Control', 'private, no-store');
  // 3. Method.
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed. Use GET.' });
  // 4. Auth — the ONLY identity this route answers for.
  const user = await requireAuth(req, res);
  if (!user) return;
  // 5. The caller's own window.
  if (sheetViewerRateLimited(user.uid)) return res.status(429).json({ error: 'rate_limited' });
  // 6. The verdict, read at call time, for this uid alone.
  return res.status(200).json({ allowlisted: isCockpitOwnerAllowlisted(user.uid) === true });
}
