// src/components/Flagship/FlagshipPreview.jsx
//
// THE GAME ON ITS SAMPLE WEEK, for looking at it before there is a live one.
// Shown only for a web address that ends in ?flagship=1 (src/screens/
// LeagueScreen.jsx). It saves nothing, calls nothing and costs nothing.

import React, { useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { STARTS, createSampleGame } from '../../flagship/sample/sampleGame.js';
import FlagshipGame from './FlagshipGame';
import { Notice } from './parts/frame';

/** Stands on top of every page of it. */
const SAMPLE = 'Sample week. Prices and results are made up.';

/** ?flagship=1&at=wednesday opens the week on Wednesday morning; without it, on the page before the draft. */
const askedStart = () => {
  const at = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('at');
  return STARTS.includes(at) ? at : STARTS[0];
};

/** The app's floating bug button stands where the Huddle's own button is. The live game will ask App.jsx to withhold it, as the battle view does. */
const NO_BUG_BUTTON = 'button[aria-label="Report a bug"] { display: none !important; }';

/** @param {boolean} [o.isDesktop] the app shows its sidebar, and no bar at the bottom */
export default function FlagshipPreview({ startAt, isDesktop = false }) {
  const calm = !!useReducedMotion(), [game] = useState(() => createSampleGame({ startAt: startAt || askedStart(), calm }));
  return (
    <Notice.Provider value={SAMPLE}>
      <style>{NO_BUG_BUTTON}</style>
      <FlagshipGame game={game} calm={calm} bar={!isDesktop} more="What's moving, Ranks, Smart Money and Sector follow here, as today." />
    </Notice.Provider>
  );
}
