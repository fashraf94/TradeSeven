// src/components/PracticeField/useIdeaBook.js
//
// Practice Field build B3 — THE SCREEN'S ONE READ (ruling B3-7). `GET /api/practice-field/book`, keyed by the signed-in
// owner and their auth epoch (src/services/authIdentity.js, the hub readers' one identity source), so an answer asked
// for one identity is never shown to the next. The entry card and the page share it.
//
// NO POLL, NO LISTENER ON A STORE, NO TICKING: marks are as of the last close. It reads on these triggers only:
//   - mount, and a change of owner or auth epoch;
//   - `refresh()` — the page's open;
//   - the window regaining focus, or the page becoming visible again (two listeners, removed on unmount; one read for a
//     focus and a visibility change together; none after a 404 for the same owner).
// With `enabled` false (the screen switch off) it reads nothing, registers nothing, touches no storage and stays `idle`. A
// 404 is the server's "off for you" (the mode, the switch or the mode's gate): a settled `off`, never retried as an error. A
// read that fails keeps the last good answer.
//
// BUILD B7 — THE FIRST PAINT (rulings B7-1 and B7-2, approved by the founder on 29 Nov 2026; they amend B3-7, where the view
// lived in memory only). The last good view of the player's OWN book is kept on the device (ideaBookStore.js: one record at
// most, under one fixed key, holding exactly the uid, the view's version, when it was saved and the view), so the hub can
// draw the book at its first paint and then refresh as before:
//   - WRITTEN after a read that answers `ready` with a book, for the identity that asked, once the stale-answer drop has let
//     it through, and never when a removal came after the read began. Never for { book: null }, a 404 or an error. Review
//     A1: written only once the render that draws that answer has COMMITTED (an effect), so an answer the page cannot draw —
//     its render throws, nothing commits — is never kept to be seeded again on every load; nor is one that lands after the
//     reader has unmounted.
//   - SEEDED only once the identity is known: when its uid is the stored uid, the version is this reader's
//     (IDEA_BOOK_VIEW_VERSION) and it was saved at most 7 days ago. The read starts `ready` with that view, marked
//     `seeded: true`, and reads at once; the answer replaces it and the mark goes. The seed is put in state during the
//     render that first knows the key (at mount, or when the identity resolves later), so no frame draws today's layout
//     first. A read that fails after a seed keeps the view with its error, by the rule above, and the mark stays (the view
//     on screen is still the stored one). The record stays too.
//   - REMOVED (B7-2) when the route answers { book: null } or 404; when the identity resolves to nobody; when the stored
//     record is another uid's, another version's, not JSON, not the record's shape, saved more than 7 days ago or in the
//     future; and when the route refuses the view as another version (`view_version`: it could never be refreshed). Also at
//     sign-out itself, by the app's sign-out path, and whenever the identity source sees the identity become nobody or
//     another player (review A2).
//   - While the identity is not known yet, nothing is read and nothing is removed. Storage that is missing, full or throws
//     leaves this reader exactly as it was before B7.

import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuthIdentity } from '../../services/authIdentity';
import { fetchWithAuth } from '../../utils/fetchWithAuth';
import { clearStoredIdeaBook, readStoredIdeaBook, storedIdeaBookGeneration, storeIdeaBook } from './ideaBookStore';

/** The view version this screen draws (api/_utils/practiceField/bookView.js BOOK_VIEW_VERSION; 3: B5's archetype, split and desk names). */
export const IDEA_BOOK_VIEW_VERSION = 3;
export const IDEA_BOOK_PATH = '/api/practice-field/book';

/** A focus and a visibility change arrive together on a return: one read for both. */
export const REFOCUS_QUIET_MS = 2000;

const IDLE = Object.freeze({ key: null, status: 'idle', book: null, error: null });
/**
 * The last good answer, for the current owner and epoch only (another key never reads it, and a new key clears it): a card
 * that remounts — the phone Overview tab coming back — draws at once and reads again behind it, instead of popping in.
 */
const LAST_GOOD = /* @__PURE__ */ new Map();

/** One read of the endpoint: `{ status: 'ready', book }`, `{ status: 'off' }`, or a thrown error. */
export async function fetchIdeaBook() {
  const response = await fetchWithAuth(IDEA_BOOK_PATH, { method: 'GET' });
  if (response.status === 404) return { status: 'off', book: null };
  let body = null;
  try { body = await response.json(); } catch { body = null; }
  if (!response.ok || !body || typeof body !== 'object') {
    const err = new Error(body?.error || `status_${response.status}`);
    err.status = response.status;
    throw err;
  }
  const book = body.book ?? null;
  if (book !== null && book.version !== IDEA_BOOK_VIEW_VERSION) {
    const err = new Error('view_version');
    err.status = 200;
    throw err;
  }
  return { status: 'ready', book };
}

/** B7-1: the read a key starts from — its last good answer in memory, else the stored view (`ready`, seeded), else IDLE. */
function startOf(uid, key) {
  if (!key) return IDLE;
  const kept = LAST_GOOD.get(key);
  if (kept) return kept;
  const { view } = readStoredIdeaBook({ uid, version: IDEA_BOOK_VIEW_VERSION, now: Date.now() });
  return view ? { key, status: 'ready', book: view, error: null, seeded: true } : IDLE;
}

/**
 * @param {{ enabled: boolean, fetcher?: () => Promise<object> }} p
 * @returns {{ read: { status: 'idle'|'loading'|'ready'|'off'|'error', book: object|null, seeded?: true }, refresh: () => void }}
 */
export default function useIdeaBook({ enabled, fetcher = fetchIdeaBook }) {
  const identity = useAuthIdentity();
  const known = Boolean(enabled) && identity?.resolved === true;
  const uid = known && typeof identity.uid === 'string' ? identity.uid : null;
  // B7-2: signed out — the identity known, and nobody. Not the same as not known yet, which reads and removes nothing.
  const nobody = known && uid === null;
  const key = uid ? `${uid}:${identity.authEpoch ?? ''}` : null;
  const [read, setRead] = useState(() => startOf(uid, key));
  // B7-1: a key known only after mount (the identity resolving late) starts from its own start in this very render, so no
  // committed frame draws IDLE before a stored view (React's adjust-state-while-rendering pattern; it settles in one pass).
  if (key !== null && read.key !== key) {
    const start = startOf(uid, key);
    if (start !== IDLE) setRead(start);
  }
  const keyRef = useRef(key);
  keyRef.current = key;
  const seqRef = useRef(0);
  const lastRef = useRef(0);
  // A 404 is settled for this owner and epoch: the window regaining focus does not ask again (review A5).
  const offRef = useRef(null);
  // B7 review A1: the answer to keep, once the render that draws it has committed (the effect below).
  const keepRef = useRef(null);

  const load = useCallback(async () => {
    if (!key) return;
    const seq = ++seqRef.current;
    // B7: a removal after this point (a sign-out, a 404 answered to another read) refuses this read's write.
    const since = storedIdeaBookGeneration();
    lastRef.current = Date.now();
    setRead((prev) => (prev.key === key ? prev : { ...IDLE, key, status: 'loading' }));
    try {
      const out = await fetcher();
      if (keyRef.current !== key || seq !== seqRef.current) return;
      const next = { key, status: out.status, book: out.book ?? null, error: null };
      if (out.status === 'off') offRef.current = key;
      LAST_GOOD.clear();
      if (out.status === 'ready') LAST_GOOD.set(key, next);
      // B7-1, B7-2: a book is kept for the uid that asked, once drawn (review A1); any other answer ({ book: null }, "not for
      // you") removes it now.
      if (next.status === 'ready' && next.book !== null) {
        keepRef.current = { read: next, uid, since };
      } else {
        keepRef.current = null;
        clearStoredIdeaBook();
      }
      setRead(next);
    } catch (err) {
      if (keyRef.current !== key || seq !== seqRef.current) return;
      // B7-2: a view the route refuses as another version can never be refreshed by this reader: the stored one goes.
      if (err?.message === 'view_version') clearStoredIdeaBook();
      setRead((prev) => (prev.key === key && prev.status === 'ready'
        ? { ...prev, error: err?.message || 'read_failed' }
        : { ...IDLE, key, status: 'error', error: err?.message || 'read_failed' }));
    }
  }, [key, uid, fetcher]);

  // B7 review A1: the answer is kept only after the render that draws it has committed. If that render throws (an answer the
  // page cannot draw), nothing commits and this never runs, so the next load reads afresh, as before B7; an answer that lands
  // after the reader unmounted is never kept either. The generation the read began at still refuses a write after a removal.
  useEffect(() => {
    const keep = keepRef.current;
    if (!keep || keep.read !== read) return;
    keepRef.current = null;
    storeIdeaBook({ uid: keep.uid, version: IDEA_BOOK_VIEW_VERSION, view: keep.read.book, since: keep.since, now: Date.now() });
  }, [read]);

  useEffect(() => {
    if (!key) {
      // B7-2: signed out, the stored view goes. Not known yet, or the switch off: nothing is read or removed.
      if (nobody) clearStoredIdeaBook();
      setRead(IDLE);
      return undefined;
    }
    // B7-2: a stored record this identity may not draw (another uid's, another version's, unreadable, too old) goes now.
    if (readStoredIdeaBook({ uid, version: IDEA_BOOK_VIEW_VERSION, now: Date.now() }).drop) clearStoredIdeaBook();
    load();
    const again = () => { if (offRef.current !== key && Date.now() - lastRef.current >= REFOCUS_QUIET_MS) load(); };
    const onFocus = () => again();
    const onVisible = () => { if (document.visibilityState === 'visible') again(); };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [key, uid, nobody, load]);

  return { read: read.key === key ? read : IDLE, refresh: load };
}
