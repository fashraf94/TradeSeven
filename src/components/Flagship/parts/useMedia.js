// src/components/Flagship/parts/useMedia.js
//
// What the screen is like, where a style alone cannot follow it: an agent's
// figure is drawn at a size, so a low screen has to ask for a smaller one.

import { useCallback, useSyncExternalStore } from 'react';

const ask = (query) => (typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(query) : null);

export function useMedia(query) {
  const listen = useCallback((tell) => { const list = ask(query); list?.addEventListener?.('change', tell); return () => list?.removeEventListener?.('change', tell); }, [query]);
  return useSyncExternalStore(listen, () => !!ask(query)?.matches, () => false);
}

/** A phone with its browser's bars showing, or a small one. */
export const useLowScreen = () => useMedia('(max-height: 740px)');
