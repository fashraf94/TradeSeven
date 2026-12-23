// src/components/CommandCenter/hub/useRunTicks.js
//
// The Plans tab, session 2 — THE TICKS LIGHTING ONE AFTER ANOTHER (the go of 23 Dec 2026, section 4, the run's point 8). The server can
// fill several parts in one step, so several arrive in one answer. This keeps which are lit on screen; hub/planRunModel.js says which wait.
//   - No timer: the tick that is lighting tells `lit` when its own movement has ended (framer-motion's onAnimationComplete, on a motion
//     token of about a quarter of a second), and the next begins.
//   - Lit at once, with nothing played: a run seen for the first time (the tab opened on it), and a return to the app (`jump` changes). The
//     player sees where it is, not what they missed.
//   - With reduced motion nothing waits: every part lights as the answer lands.
// The state is set while it renders, the hub's own pattern: no effect.

import { useCallback, useState } from 'react';
import { filledIn, litQueueOf } from './planRunModel';

const NONE = /* @__PURE__ */ Object.freeze([]);

/** @returns {{ queue: string[], lit: (tick: string) => void }}  the ticks still to light, the first of them lighting now */
export default function useRunTicks(run, { jump = 0, reducedMotion = false } = {}) {
  const runId = run?.runId ?? null;
  const [kept, setKept] = useState(() => ({ runId, jump, lit: filledIn(run), first: null }));
  const lit = useCallback((tick) => setKept((prev) => (prev.lit.includes(tick) ? prev : { ...prev, lit: [...prev.lit, tick] })), []);
  let now = kept;
  if (kept.runId !== runId || kept.jump !== jump) now = { runId, jump, lit: filledIn(run), first: null };
  const waiting = reducedMotion ? NONE : litQueueOf(run, now.lit);
  // The one lighting stays first: a newer answer may fill a part that comes before it, and a tick once drawn never goes dark.
  const first = waiting.includes(now.first) ? now.first : waiting[0] ?? null;
  if (first !== now.first) now = { ...now, first };
  if (now !== kept) setKept(now);
  return { queue: first === waiting[0] || first === null ? waiting : [first, ...waiting.filter((tick) => tick !== first)], lit };
}
