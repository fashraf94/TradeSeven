// src/components/Flagship/parts/useOnePress.js
//
// ONE PRESS DOES ONE THING. Most of the game's buttons make way for another one
// in the same place once they have done their work, and some of those cannot be
// taken back: a pick, a call, a signing. So the second half of a double tap
// does nothing, whatever has come up under the finger by then, and it may be
// the app's own bar, once the page that lay over it is gone. Nor does it move
// the keyboard, and a key that is held down presses once.

import { useEffect } from 'react';

/** How soon after the last press, and how near to it, another one still belongs to it: ms and px. */
const SOON = 400, NEAR = 24;
const inGame = (el) => !!el.closest?.('[data-flagship]'), onButton = (el) => !!el.closest?.('button');

/** For the game as a whole, while it is on the screen. It listens on the document, so it hears a press before whatever is pressed does, inside the game and beside it. */
export function useOnePress() {
  useEffect(() => {
    let last = null;
    /** Does this press still belong to the last one in the game. */
    const again = ({ target, timeStamp, clientX, clientY }) => !!last && timeStamp - last.at < SOON && Math.hypot(clientX - last.x, clientY - last.y) < NEAR && (onButton(target) || !inGame(target));
    const click = (e) => {
      if (e.detail === 0) return; // a key or a screen reader, and neither has a second half
      const second = again(e);
      if (second) { e.preventDefault(); e.stopPropagation(); }
      if (second || (onButton(e.target) && inGame(e.target))) last = { at: e.timeStamp, x: e.clientX, y: e.clientY };
    };
    const mousedown = (e) => { if (again(e)) e.preventDefault(); };
    const keydown = (e) => { if (e.repeat && e.key === 'Enter' && onButton(e.target) && inGame(e.target)) e.preventDefault(); };
    const heard = Object.entries({ click, mousedown, keydown });
    heard.forEach(([what, does]) => document.addEventListener(what, does, true));
    return () => heard.forEach(([what, does]) => document.removeEventListener(what, does, true));
  }, []);
}
