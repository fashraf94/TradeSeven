// src/components/SharedResearch/frameContext.js
//
// Shared Research — what the five questions' frame asks of TODAY'S controls (B7b build prompt K-7, K-9; Amendment C
// §C4.6). The frame draws today's controls — FreeChoices, NamesPick, KeepReasons, PriceLines, Change and its confirm,
// the part panel, the why, the findings — inside it, with two differences that are the frame's alone:
//   - no button carries a cost label ("free", "1 step"): CostLabels is false inside the frame;
//   - body text draws at 15 px or more (the phone rows): TextFloor is 15 inside the frame.
// Outside the frame both contexts hold their defaults, and every control draws exactly as it does today: a size is
// its own number (useTextSize returns it unchanged), and every cost label is drawn. Pinned by
// SharedResearchSheetBody.questionsOff.golden.jsdom.test.jsx (today's screens, byte for byte).

import { createContext, useContext } from 'react';

/** Does a control carry its cost label? Today's screens: yes. The five questions' frame: no. */
export const CostLabels = createContext(true);
/** The least size body text draws at, in px: 0 (each size as written) on today's screens; 15 in the frame. */
export const TextFloor = createContext(0);

export const useCostLabels = () => useContext(CostLabels);
/** Is this control drawn inside the five questions' frame (where every tap target is 44 px or more)? */
export const useInFrame = () => useContext(TextFloor) > 0;
const asWritten = (n) => n;
/** A text's size: as written — or, inside the frame, never below its floor. */
export function useTextSize() {
  const floor = useContext(TextFloor);
  return floor > 0 ? (n) => Math.max(n, floor) : asWritten;
}
