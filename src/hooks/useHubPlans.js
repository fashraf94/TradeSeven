// src/hooks/useHubPlans.js
//
// The Plans tab — ITS ONE READ, for the connected hub's scope (src/components/CommandCenter/HubPlansScope.jsx, its one caller).
// The read says who the player is (may they use the tab; are they a pilot player) and holds everything the tab draws. Keyed by
// the signed-in owner and their auth epoch (src/services/authIdentity.js), so an answer asked for one identity is never drawn
// for the next: the read is judged against the current key in render, before any effect runs.
//
// IT READS ON THESE TRIGGERS ONLY: mount and a change of owner; `refresh()` (Try again); the app coming back to the front (one
// focus and one visibility listener, removed on unmount; one read for the two together; none while the app is hidden); and
// after the notice is accepted. There is no timer and no poll here.
//   - A 404 is "not for you", settled: that player is not asked again until the app is loaded again, whatever they open or
//     close. It is remembered outside the component, by uid, because the hub is unmounted and mounted again as a player
//     moves about the app.
//   - A failed read keeps the last good answer and says so (`error`). With no good answer yet the status is `error`, and the
//     next return to the app asks again.
//   - The last good answer is kept outside the component too, for the current owner only, so a hub that is opened again draws
//     the same layout at once and reads behind it.
//
// ACCEPTING THE NOTICE (`accept`) sends the version the player was shown, one request at a time. When the server takes it, the
// answer is put on the read at once, so a failed read afterwards never shows the note a second time, and then the tab is read
// again. It starts nothing: no run, no direction.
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

/** Tests only: what a fresh load of the app starts with. */
export function forgetHubPlansForTests() {
  NOT_ADMITTED.clear();
  LAST_GOOD.clear();
}

/** What a failed request says: the server's own line when it sent one, and whether the connection was cut. */
const errorOf = (out) => ({ network: out.network === true, message: out.message ?? null });

function startOf(uid, key) {
  if (!key) return IDLE;
  if (NOT_ADMITTED.has(uid)) return { key, status: 'off', view: null, error: null };
  return LAST_GOOD.get(key) ?? { key, status: 'loading', view: null, error: null };
}

/**
 * @returns {{
 *   read: { status: 'idle'|'loading'|'ready'|'off'|'error', view: object|null, error: { network: boolean, message: string|null }|null },
 *   refresh: () => Promise<void>,
 *   accept: (version: number) => Promise<boolean>,
 *   accepting: { busy: boolean, error: { network: boolean, message: string|null }|null },
 * }}
 */
export default function useHubPlans() {
  const identity = useAuthIdentity();
  const uid = identity?.resolved === true && typeof identity.uid === 'string' ? identity.uid : null;
  const key = uid ? `${uid}:${identity.authEpoch ?? ''}` : null;
  const [read, setRead] = useState(() => startOf(uid, key));
  const [accepting, setAccepting] = useState(NOT_ACCEPTING);
  const keyRef = useRef(key);
  keyRef.current = key;
  // Each read is numbered: an older one landing after a newer one, or after the notice was accepted, is dropped.
  const seqRef = useRef(0);
  const lastRef = useRef(0);
  const acceptRef = useRef(null);

  const settle = useCallback((next) => {
    LAST_GOOD.clear();
    if (next.status === 'ready') LAST_GOOD.set(next.key, next);
    if (next.status === 'off') NOT_ADMITTED.add(next.key.slice(0, next.key.lastIndexOf(':')));
    setRead(next);
  }, []);

  const load = useCallback(async () => {
    if (!key || NOT_ADMITTED.has(uid)) return;
    const seq = ++seqRef.current;
    lastRef.current = Date.now();
    const out = await readDirectionPlans();
    if (keyRef.current !== key || seq !== seqRef.current) return;
    if (out.ok) settle({ key, status: 'ready', view: out.view, error: null });
    else if (out.off) settle({ key, status: 'off', view: null, error: null });
    else setRead((prev) => (prev.key === key && prev.status === 'ready' ? { ...prev, error: errorOf(out) } : { key, status: 'error', view: null, error: errorOf(out) }));
  }, [key, uid, settle]);

  useEffect(() => {
    setRead(startOf(uid, key));
    if (!key || NOT_ADMITTED.has(uid)) return undefined;
    load();
    const again = () => {
      if (document.visibilityState === 'hidden' || Date.now() - lastRef.current < PLANS_REFOCUS_QUIET_MS) return;
      load();
    };
    window.addEventListener('focus', again);
    document.addEventListener('visibilitychange', again);
    return () => {
      window.removeEventListener('focus', again);
      document.removeEventListener('visibilitychange', again);
    };
  }, [key, uid, load]);

  const accept = useCallback(async (version) => {
    if (!key || acceptRef.current === key) return false;
    acceptRef.current = key;
    setAccepting({ key, busy: true, error: null });
    const out = await acceptPlansNotice({ version });
    if (acceptRef.current === key) acceptRef.current = null;
    if (keyRef.current !== key) return false;
    if (!out.ok) {
      setAccepting({ key, busy: false, error: errorOf(out) });
      // The version may be the reason (a new note since this read), so the read is asked again behind the line.
      if (!out.network) load();
      return false;
    }
    setAccepting(NOT_ACCEPTING);
    const kept = LAST_GOOD.get(key);
    if (kept?.view.notice?.version === out.notice.version) {
      settle({ ...kept, view: { ...kept.view, notice: { ...kept.view.notice, accepted: true } } });
    }
    // Asked for now, so a read asked for before the acceptance, which would still say "not accepted", is the older one and is dropped.
    load();
    return true;
  }, [key, load, settle]);

  const mine = accepting.key === key ? accepting : NOT_ACCEPTING;
  // A read of another key is never drawn, not even for the one frame before the effect runs.
  return { read: read.key === key ? read : startOf(uid, key), refresh: load, accept, accepting: mine };
}
