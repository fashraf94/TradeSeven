// src/components/Flagship/parts/frame.js
//
// WHAT EVERY PART OF THE GAME HAS TO KNOW about the frame around it, however
// deep it stands and also on a page that covers everything (./Over.jsx).

import { createContext } from 'react';

/** What stands on top of every page, or null. The sample week says there that it is one (../FlagshipPreview.jsx); a live game has nothing to say. */
export const Notice = createContext(null);

/** Whether a page lies over this part, so that nobody sees it: the figures on it stop moving. */
export const Covered = createContext(false);
