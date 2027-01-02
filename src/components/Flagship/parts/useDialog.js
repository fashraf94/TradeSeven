// src/components/Flagship/parts/useDialog.js
//
// What the game owes somebody on a keyboard or with a screen reader. A page or
// a sheet takes the focus when it opens, keeps the Tab key inside and closes on
// Escape. And the keyboard never loses its place: most of the game's buttons go
// away once they have done their work.

import { useEffect, useRef } from 'react';

const STOPS = 'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]';

/** A part of the screen the keyboard can stand on as a whole. */
const PART = '[tabindex="-1"]';
const isThere = (el) => !!el?.isConnected && !el.disabled && getComputedStyle(el).visibility !== 'hidden';

/**
 * For the game as a whole. When the button the keyboard was on goes away, the
 * part of the screen it stood in takes over. When that part went with it, as a
 * page or a sheet does, the keyboard goes back to where it was before.
 * @param {{ current: HTMLElement|null }} game the game's own box, for when nothing else is left
 */
export function useKeepPlace(game) {
  /** Where the keyboard has been, newest first: { el, part }. What is gone from the screen makes room, so a long walk through a page does not push out the place it was opened from. */
  const places = useRef([]);
  useEffect(() => {
    const note = ({ target }) => { if (target.closest('[data-flagship]')) places.current = [{ el: target, part: target.closest(PART) }, ...places.current.filter(({ el }) => el !== target && el.isConnected)]; };
    document.addEventListener('focusin', note);
    return () => document.removeEventListener('focusin', note);
  }, []);
  // after every change of the screen
  useEffect(() => {
    const [last, ...before] = places.current;
    if (!last || document.activeElement !== document.body || isThere(last.el)) return;
    [last.part, ...before.map(({ el }) => el), game.current].find(isThere)?.focus({ preventScroll: true });
  });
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
    const node = box.current;
    if (!node) return undefined;
    node.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); close.current?.(); return; }
      if (e.key !== 'Tab' || !modal) return;
      const stops = [...node.querySelectorAll('*')].filter((el) => el.matches(STOPS) && el.getClientRects().length > 0), first = stops[0], last = stops[stops.length - 1], at = document.activeElement;
      if (!first) { e.preventDefault(); return; }
      if (e.shiftKey && (at === first || at === node)) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
    };
    node.addEventListener('keydown', onKey);
    return () => node.removeEventListener('keydown', onKey);
  }, [box, modal]);
}
