// src/components/Flagship/parts/useDialog.js
//
// What a page or a sheet over the game owes somebody on a keyboard or with a
// screen reader: it takes the focus when it opens, keeps the Tab key inside,
// closes on Escape, and gives the focus back to where it came from.

import { useEffect, useRef } from 'react';

const STOPS = 'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]';

/**
 * A button that did its work may be gone with its question. If the keyboard was on it, it goes to the box it stood in.
 * @param {string} topic what the box is about; only a new one counts
 */
export function useKeepFocus(box, topic) {
  const was = useRef(topic);
  useEffect(() => {
    if (was.current === topic) return;
    was.current = topic;
    if (document.activeElement === document.body) box.current?.focus({ preventScroll: true });
  }, [box, topic]);
}

/**
 * @param {{ current: HTMLElement|null }} box an element with tabIndex -1
 * @param {(() => void)|null} onClose what Escape does
 * @param {boolean} [modal] false for a sheet that leaves the rest of the screen in use: the Tab key may leave it
 */
export function useDialog(box, onClose, modal = true) {
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  useEffect(() => {
    const node = box.current, before = document.activeElement;
    if (!node) return undefined;
    node.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); close.current?.(); return; }
      if (e.key !== 'Tab' || !modal) return;
      const stops = [...node.querySelectorAll(STOPS)].filter((el) => el.getClientRects().length > 0), first = stops[0], last = stops[stops.length - 1], at = document.activeElement;
      if (!first) { e.preventDefault(); return; }
      if (e.shiftKey && (at === first || at === node)) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
    };
    node.addEventListener('keydown', onKey);
    return () => { node.removeEventListener('keydown', onKey); if (before?.isConnected) before.focus?.({ preventScroll: true }); };
  }, [box, modal]);
}
