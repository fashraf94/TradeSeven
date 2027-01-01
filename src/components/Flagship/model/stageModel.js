// src/components/Flagship/model/stageModel.js
//
// THE TOP OF THE GAME: the score, who is ahead, and the clock. The seam between
// the two sides leans toward whoever trails, so the lead is seen before it is
// read.

import { dayName, marketTime, score, shortDay } from '../words';

const clamp = (v, far) => Math.max(-far, Math.min(far, v));
const shape = (points) => `polygon(${points.map(([x, y]) => `${x.toFixed(2)}% ${y}%`).join(', ')})`;
/** The player's side and the bright seam beside it. The seam crosses the middle at `seam` percent and leans by `slant`; `half` is half its width. */
export const splitAt = (seam, slant, half) => ({
  mineShape: shape([[0, 0], [seam + slant, 0], [seam - slant, 100], [0, 100]]),
  seamShape: shape([[seam - half + slant, 0], [seam + half + slant, 0], [seam + half - slant, 100], [seam - half - slant, 100]]),
});

/** Who has the week, as the screens say it. A tie counts half for both. */
export function resultOf({ over, lead, chance, rival }) {
  if (!over) return Number.isFinite(chance) ? `${chance}% to win` : ''; // nobody has worked it out yet
  return lead > 0 ? 'You won' : lead < 0 ? `${rival.manager} won` : 'A tie';
}

/** How far the seam leans on the large stage and on the small one, and half its width, in percent of the stage. */
const LEAN = Object.freeze({ phone: { large: 11, small: 4, half: 0.4 }, wide: { large: 7, small: 3, half: 0.14 } });

export function stageModel(facts, large, screen = 'phone') {
  const { week, lead, chance, over } = facts, lean = LEAN[screen];
  return {
    mine: score(week.mine), theirs: score(week.theirs),
    result: resultOf(facts), share: over && !lead ? 50 : chance ?? 50, theirShare: over && !lead ? 'A tie' : Number.isFinite(chance) ? `${100 - chance}%` : '',
    ...splitAt(50 + clamp(lead / 9, large ? 14 : 8), large ? lean.large : lean.small, lean.half), clock: clockModel(facts),
  };
}

/** The day the sample week stops at after its first one (src/flagship/sample/sampleGame.js). */
const NEXT_STOP = 2;
/** The clock, and what a tap on it does: the sample week is played by its own clock. */
function clockModel(facts) {
  const { phase, day, now } = facts, plays = {
    before: { icon: 'play', label: `Start ${dayName(facts, day)}` },
    open: { icon: 'live', label: `${dayName(facts, day)} is on` },
    check: { icon: null, label: 'Open the Huddle' },
    after: { icon: 'play', label: `Go to ${dayName(facts, NEXT_STOP)}` },
    over: { icon: 'again', label: 'Play the week again' },
  }[phase];
  return { ...plays, phase, text: `${shortDay(facts, day)} ${phase === 'over' ? 'Final' : marketTime(now)}` };
}
