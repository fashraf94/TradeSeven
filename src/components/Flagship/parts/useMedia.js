// src/components/Flagship/parts/useMedia.js
//
// What the screen is like, where a style alone cannot follow it: an agent's
// figure is drawn at a size, so a low screen has to ask for a smaller one, and
// the game's layout goes by the room the app leaves it, not by the window.

import { useCallback, useLayoutEffect, useState, useSyncExternalStore } from 'react';
import { ROOM } from '../gameStyle';

const ask = (query) => (typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(query) : null);

export function useMedia(query) {
  const listen = useCallback((tell) => { const list = ask(query); list?.addEventListener?.('change', tell); return () => list?.removeEventListener?.('change', tell); }, [query]);
  return useSyncExternalStore(listen, () => !!ask(query)?.matches, () => false);
}

/** The narrowest phones, or another one with everything on it made larger. */
export const useNarrowScreen = () => useMedia('(max-width: 359px)');
/** A phone with its browser's bars showing, or a small one. */
export const useLowScreen = () => useMedia('(max-height: 740px)');
/** A phone on its side. */
export const useShortScreen = () => useMedia('(max-height: 480px)');
/** A computer's window with little height left under the browser's own bars. */
export const useLowWindow = () => useMedia('(max-height: 799px)');

const layoutFor = (width) => (width >= ROOM.roomy ? 'roomy' : width >= ROOM.docked ? 'docked' : 'phone');

/** Measures a box, now and whenever its size changes. @returns what ends that */
export function watchSize(el, measure) {
  measure();
  if (typeof ResizeObserver !== 'function') return undefined;
  const watch = new ResizeObserver(measure);
  watch.observe(el);
  return () => watch.disconnect();
}

/**
 * Something that follows from how large a box is: a layout, the size of a
 * figure. Null until the box has been measured, before anything is drawn.
 * @param {(width: number, height: number) => (string|number)} workOut the same function every time
 */
export function useRoom(box, workOut) {
  const [room, setRoom] = useState(null);
  useLayoutEffect(() => {
    const el = box.current;
    return watchSize(el, () => { const { width, height } = el.getBoundingClientRect(); setRoom(workOut(width || window.innerWidth, height || window.innerHeight)); });
  }, [box, workOut]);
  return room;
}

/** Which layout fits into a box: 'phone', 'docked' or 'roomy'. */
export const useLayout = (box) => useRoom(box, layoutFor);
