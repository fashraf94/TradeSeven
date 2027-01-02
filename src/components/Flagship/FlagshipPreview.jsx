// src/components/Flagship/FlagshipPreview.jsx
//
// THE GAME BEFORE THERE IS A LIVE ONE: its made-up sample week, or a real week
// that is over (useWeeks.js). Shown only for a web address that ends in
// ?flagship=1 (src/screens/LeagueScreen.jsx). It saves nothing.

import React from 'react';
import { useReducedMotion } from 'framer-motion';
import { STARTS } from '../../flagship/solo/game.js';
import FlagshipGame from './FlagshipGame';
import { HIDDEN } from './gameStyle';
import { Notice } from './parts/frame';
import { useWeeks } from './useWeeks';

/** ?flagship=1&at=wednesday opens the sample week on Wednesday morning; without it, on the page before the draft. */
const askedStart = () => {
  const at = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('at');
  return STARTS.includes(at) ? at : STARTS[0];
};

/** The app's floating bug button stands where the Huddle's own button is. The live game will ask App.jsx to withhold it, as the battle view does. */
const NO_BUG_BUTTON = 'button[aria-label="Report a bug"] { display: none !important; }';

/** @param {boolean} [o.isDesktop] the app shows its sidebar, and no bar at the bottom */
export default function FlagshipPreview({ startAt, isDesktop = false }) {
  const calm = !!useReducedMotion(), { game, line, said, weeks } = useWeeks({ startAt: startAt || askedStart(), calm });
  return (
    <Notice.Provider value={line}>
      <style>{NO_BUG_BUTTON}</style>
      <span role="status" style={HIDDEN}>{said}</span>
      <FlagshipGame game={game} calm={calm} bar={!isDesktop} weeks={weeks} more="What's moving, Ranks, Smart Money and Sector follow here, as today." />
    </Notice.Provider>
  );
}
