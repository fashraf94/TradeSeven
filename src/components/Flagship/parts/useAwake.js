// src/components/Flagship/parts/useAwake.js
//
// Keeps a phone from going dark by itself while the player waits for
// something: dark, it hides the page, and then nothing goes on there. A phone
// that cannot do that, or will not now, goes dark as always.

import { useEffect } from 'react';

export function useAwake(on) {
  useEffect(() => {
    if (!on || !navigator.wakeLock) return undefined;
    const given = [], ask = () => { if (!document.hidden) given.push(navigator.wakeLock.request('screen').catch(() => null)); };
    ask();
    document.addEventListener('visibilitychange', ask); // the phone takes it back whenever the page is hidden
    return () => { document.removeEventListener('visibilitychange', ask); given.forEach((one) => one.then((lock) => lock?.release())); };
  }, [on]);
}
