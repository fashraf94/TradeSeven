// src/components/Flagship/parts/frame.js
//
// WHAT EVERY PART OF THE GAME HAS TO KNOW about the frame around it, however
// deep it stands and also on a page that covers everything (./Over.jsx).

import { createContext } from 'react';

/** What stands on top of every page, or null. A week that is not a live one says there where its prices come from (../useWeeks.js); a live game has nothing to say. */
export const Notice = createContext(null);

/** How a tab takes the keyboard. Group is only read, so the keyboard stands on it as a whole and scrolls it; the others have a button wherever there is something to see. */
export const asPart = (tab) => (tab === 'group' ? { tabIndex: 0, role: 'region', 'aria-label': 'Group' } : { tabIndex: -1 });

/** Whether a page lies over this part, so that nobody sees it: the figures on it stop moving. */
export const Covered = createContext(false);
