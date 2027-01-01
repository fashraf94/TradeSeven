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

/** A phone with its browser's bars showing, or a small one. */
export const useLowScreen = () => useMedia('(max-height: 740px)');
/** A computer's window with little height left under the browser's own bars. */
export const useLowWindow = () => useMedia('(max-height: 799px)');

export const layoutFor = (width) => (width >= ROOM.roomy ? 'roomy' : width >= ROOM.docked ? 'docked' : 'phone');

/** Which layout fits into a box: 'phone', 'docked' or 'roomy'. Null until the box has been measured, before anything is drawn. */
export function useLayout(box) {
  const [layout, setLayout] = useState(null);
  useLayoutEffect(() => {
    const el = box.current, measure = () => setLayout(layoutFor(el.getBoundingClientRect().width || window.innerWidth));
    measure();
    if (typeof ResizeObserver !== 'function') return undefined;
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, [box]);
  return layout;
}
