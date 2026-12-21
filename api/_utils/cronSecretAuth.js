// api/_utils/cronSecretAuth.js
//
// THE SCHEDULER GUARD (row F of the open-routes report, Dec 2026). One meaning for every scheduled job and for every
// internal call that carries the scheduler's secret: a request is admitted only when `CRON_SECRET` is set and not blank
// AND the request's whole `Authorization` value is exactly `Bearer <CRON_SECRET>`, the secret as stored (never trimmed:
// the trim only refuses a blank secret). Everything else is refused, on every method — the `x-vercel-cron` header alone,
// `Bearer undefined`, an empty or blank secret, a lower-case `bearer`, the `x-admin-secret` header, a `?secret=` or a
// `?testMode=true` in the URL. The guard reads no method, no query and no other header.
//
// Why the header admits nothing: Vercel's documentation names the secret as the way to verify a scheduled call —
// "Vercel sends `CRON_SECRET` as a bearer token in the `Authorization` header when it invokes the job."
// (https://vercel.com/docs/cron-jobs/manage-cron-jobs, page last updated 11 Dec 2026, read 21 Dec 2026) — and never
// mentions an `x-vercel-cron` header, nor says an outside caller's copy of one is removed. So that header is something
// anyone can send.
//
// The meaning is film-room-debrief's (Amendment F, DF-7, and the fix round's R-6: a secret of only spaces is no secret),
// which ran alone in this form from 23 Nov 2026; its guard test holds the two to the same answer on every case.
//
// Constant time (the founder's Q-4): both sides are hashed with SHA-256 over their UTF-16 code units — a lossless
// encoding, so two strings share a digest only if they are the same string — and compared with `timingSafeEqual`, so
// neither the secret nor its length shows in the timing.
//
// The secret is read when the request arrives, not when the module loads (tests stub it per row). Separate from
// `requireAdminSecret` on purpose: that one prefers ADMIN_SECRET whenever it is set, which would refuse the scheduler
// (it sends CRON_SECRET), and it also admits the `x-admin-secret` header.

import { createHash, timingSafeEqual } from 'node:crypto';

const digestOf = (text) => createHash('sha256').update(text, 'utf16le').digest();

/**
 * Does this request carry the scheduler's secret? A pure check: no response writes. Each handler keeps its own refusal
 * line, unchanged: `if (!isCronSecretValid(req)) { return res.status(401).json({ error: 'Unauthorized' }); }`.
 */
export function isCronSecretValid(req) {
  const secret = process.env.CRON_SECRET;
  if (typeof secret !== 'string' || secret.trim() === '') return false;
  const authorization = req?.headers?.authorization;
  if (typeof authorization !== 'string') return false;
  return timingSafeEqual(digestOf(authorization), digestOf(`Bearer ${secret}`));
}
