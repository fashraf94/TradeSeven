// src/hooks/useHubPlans.js
//
// The Plans tab — ITS ONE READ, for the connected hub's scope (src/components/CommandCenter/HubPlansScope.jsx, its one caller).
// The read says who the player is (may they use the tab; are they a pilot player) and holds everything the tab draws. Keyed by
// the signed-in owner and their auth epoch (src/services/authIdentity.js), so an answer asked for one identity is never drawn
// for the next: the read is judged against the current key in render, before any effect runs.
//
// IT READS ON THESE TRIGGERS ONLY: mount and a change of owner; `refresh()` (Try again); the app coming back to the front (one
// focus and one visibility listener, removed on unmount; one read for the two together); and after the notice is accepted,
// or refused by the server. There is no timer and no poll here. Nothing is asked for while the app is hidden: a read that falls
// then is owed, and made on the return.
//   - A 404 is "not for you", settled: that player is not asked again until the app is loaded again, whatever they open or
//     close. It is remembered outside the component, by uid, because the hub is unmounted and mounted again as a player
//     moves about the app; so a 404 counts even when the hub that asked has gone, and an open one takes it at
//     its next step (a return, Try again, accepting) instead of asking.
//   - A failed read keeps the last good answer and says so (`error`). With no good answer yet the status is `error`, and the
//     next return to the app asks again. Try again takes the line away while it asks, so a second failure is seen and heard.
//   - The last good answer is kept outside the component too, for the current owner only, so a hub that is opened again draws
//     the same layout at once and reads behind it. With it is kept that this owner had no book (`noBook`, from the book's own read,
//     which is not kept when it is a 404), so a pilot player's hub does not start as today's each time it is opened.
//   - An answer asked for by a hub that has gone, or for another owner, changes nothing but the 404s above and, for a yes
//     to the notice, that owner's kept answer.
//
// ACCEPTING THE NOTICE (`accept`) sends the version the player was shown, one request at a time for that sign-in: a hub opened
// again while it is out follows the same request and never sends a second. When the server takes it, the answer is put on the last
// good read at once, so a failed read afterwards never shows the note a second time, and then the tab is read again. It starts
// nothing: no run, no direction.
//
// It is mounted only behind the form switch's literal (SHARED_RESEARCH_FORM_MODE), so with the switch off no request is made.

import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuthIdentity } from '../services/authIdentity';
import { acceptPlansNotice, readDirectionPlans } from '../services/directionPlansService';

/** A focus and a visibility change arrive together on a return: one read for both. */
export const PLANS_REFOCUS_QUIET_MS = 2000;

const IDLE = Object.freeze({ key: null, status: 'idle', view: null, error: null });
const NOT_ACCEPTING = Object.freeze({ key: null, busy: false, error: null });

/** The players the server answered 404 to since the app was loaded, by uid. */
const NOT_ADMITTED = /* @__PURE__ */ new Set();
/** The current owner's last good answer, by key; another owner's clears it. */
const LAST_GOOD = /* @__PURE__ */ new Map();

/** The current owner, by key, when their book read last said there is no book. */
const NO_BOOK = /* @__PURE__ */ new Set();
/** The acceptance in flight, by key: the request outlives the hub that sent it. */
const ACCEPTING = /* @__PURE__ */ new Map();

/** Tests only: what a fresh load of the app starts with. */
export function forgetHubPlansForTests() {
  for (const kept of [NOT_ADMITTED, LAST_GOOD, NO_BOOK, ACCEPTING]) kept.clear();
}

/** The server's yes, put on the last good answer; never on a note of another version, nor on another owner's. */
function markAccepted(key, version) {
  const kept = LAST_GOOD.get(key);
  if (kept?.view.notice?.version !== version) return;
  LAST_GOOD.set(key, { ...kept, view: { ...kept.view, notice: { ...kept.view.notice, accepted: true } } });
}

/** What a failed request says: the server's own line when it sent one, and whether the connection was cut. */
const errorOf = (out) => ({ network: out.network === true, message: out.message ?? null });

function startOf(uid, key) {
  if (!key) return IDLE;
  if (NOT_ADMITTED.has(uid)) return { key, status: 'off', view: null, error: null };
  return LAST_GOOD.get(key) ?? { key, status: 'loading', view: null, error: null };
}

/**
 * @param {{ noBook?: boolean|null }} p   what the book's read says now: no book (true), a book (false), or not known (null)
 * @returns {{
 *   read: { status: 'idle'|'loading'|'ready'|'off'|'error', view: object|null, error: { network: boolean, message: string|null }|null },
 *   hadNoBook: boolean,
 *   refresh: () => Promise<void>,
 *   accept: (version: number) => void,
 *   accepting: { busy: boolean, error: { network: boolean, message: string|null }|null },
 * }}
 */
export default function useHubPlans({ noBook = null } = {}) {
  const identity = useAuthIdentity();
  const uid = identity?.resolved === true && typeof identity.uid === 'string' ? identity.uid : null;
  const key = uid ? `${uid}:${identity.authEpoch ?? ''}` : null;
  const [read, setRead] = useState(() => startOf(uid, key));
  const [accepting, setAccepting] = useState(NOT_ACCEPTING);
  const keyRef = useRef(key);
  keyRef.current = key;
  // Whether this hub is still there, and its reads by number: how many it asked for, and the newest whose answer stands.
  const hereRef = useRef(false);
  const seqRef = useRef(0);
  const landedRef = useRef(0);
  const lastRef = useRef(0);
  const owedRef = useRef(false);

  const refused = useCallback(() => {
    landedRef.current = seqRef.current;
    LAST_GOOD.clear();
    setRead((prev) => (prev.key === key && prev.status === 'off' ? prev : { key, status: 'off', view: null, error: null }));
  }, [key]);

  const load = useCallback(async () => {
    if (!key) return;
    if (NOT_ADMITTED.has(uid)) {
      refused();
      return;
    }
    owedRef.current = document.visibilityState === 'hidden';
    if (owedRef.current) return;
    const seq = ++seqRef.current;
    lastRef.current = Date.now();
    const out = await readDirectionPlans();
    const mine = hereRef.current && keyRef.current === key;
    if (mine && seq <= landedRef.current) return;
    if (out.off) NOT_ADMITTED.add(uid);
    if (!mine) return;
    if (out.off) {
      refused();
    } else if (out.ok) {
      landedRef.current = seq;
      const next = { key, status: 'ready', view: out.view, error: null };
      LAST_GOOD.clear();
      LAST_GOOD.set(key, next);
      setRead(next);
    } else if (seq === seqRef.current) {
      setRead((prev) => (prev.key === key && prev.status === 'ready' ? { ...prev, error: errorOf(out) } : { key, status: 'error', view: null, error: errorOf(out) }));
    }
  }, [key, uid, refused]);

  const refresh = useCallback(() => {
    setRead((prev) => (prev.key === key && prev.status === 'ready' && prev.error ? { ...prev, error: null } : prev));
    return load();
  }, [key, load]);

  const follow = useCallback(async (request) => {
    setAccepting({ key, busy: true, error: null });
    const out = await request;
    if (!hereRef.current || keyRef.current !== key) return;
    setAccepting(out.ok || out.off ? NOT_ACCEPTING : { key, busy: false, error: errorOf(out) });
    if (out.off) {
      refused();
      return;
    }
    if (out.ok) {
      // A read asked for before the acceptance would still say "not accepted": none of those out now counts.
      landedRef.current = seqRef.current;
      setRead((prev) => LAST_GOOD.get(key) ?? prev);
    }
    // After a refusal too: the version may be the reason (a new note since this read). A cut connection says nothing about it.
    if (!out.network) load();
  }, [key, load, refused]);

  const accept = useCallback((version) => {
    if (!key || ACCEPTING.has(key)) return;
    if (NOT_ADMITTED.has(uid)) {
      refused();
      return;
    }
    const request = acceptPlansNotice({ version }).then((out) => {
      ACCEPTING.delete(key);
      if (out.off) NOT_ADMITTED.add(uid);
      if (out.ok) markAccepted(key, out.notice.version);
      return out;
    });
    ACCEPTING.set(key, request);
    follow(request);
  }, [key, uid, follow, refused]);

  useEffect(() => {
    hereRef.current = true;
    const gone = () => { hereRef.current = false; };
    setRead(startOf(uid, key));
    if (!key || NOT_ADMITTED.has(uid)) return gone;
    load();
    if (ACCEPTING.has(key)) follow(ACCEPTING.get(key));
    const again = () => {
      if (!owedRef.current && Date.now() - lastRef.current < PLANS_REFOCUS_QUIET_MS) return;
      load();
    };
    window.addEventListener('focus', again);
    document.addEventListener('visibilitychange', again);
    return () => {
      gone();
      window.removeEventListener('focus', again);
      document.removeEventListener('visibilitychange', again);
    };
  }, [key, uid, load, follow]);

  useEffect(() => {
    if (!key || noBook === null) return;
    NO_BOOK.clear();
    if (noBook) NO_BOOK.add(key);
  }, [key, noBook]);

  return {
    // A read of another key is never drawn, not even for the one frame before the effect runs.
    read: read.key === key ? read : startOf(uid, key),
    hadNoBook: key !== null && NO_BOOK.has(key),
    refresh,
    accept,
    accepting: accepting.key === key ? accepting : NOT_ACCEPTING,
  };
}
