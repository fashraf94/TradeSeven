// src/components/Flagship/parts/useOnePress.js
//
// ONE PRESS DOES ONE THING. Most of the game's buttons make way for another one
// in the same place once they have done their work, and some of those cannot be
// taken back: a pick, a call, a signing. So the second half of a double tap
// does nothing, whatever has come up under the finger by then.

import { useCallback, useRef } from 'react';

/** How soon after the last press, and how near to it, another one still belongs to it: ms and px. */
const SOON = 400, NEAR = 24;

/** @returns {(e: MouseEvent) => void} for the game's own box, as onClickCapture. It also sees what is pressed on a page over everything. */
export function useOnePress() {
  const last = useRef(null);
  return useCallback((e) => {
    if (!e.target.closest('button') || e.detail === 0) return; // detail 0 is a key or a screen reader, and neither has a second half
    const was = last.current, now = { at: e.timeStamp, x: e.clientX, y: e.clientY };
    last.current = now;
    if (was === null || now.at - was.at >= SOON || Math.hypot(now.x - was.x, now.y - was.y) >= NEAR) return;
    e.preventDefault();
    e.stopPropagation();
  }, []);
}
