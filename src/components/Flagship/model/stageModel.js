// src/components/Flagship/model/stageModel.js
//
// THE TOP OF THE GAME: the score, who is ahead, and the clock. The seam between
// the two sides leans toward whoever trails, so the lead is seen before it is
// read.

import { dayName, inAbout, marketTime, score, shortDay } from '../words';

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

/**
 * The clock, and what a tap on it does: a week against the computer is played by its own clock. `off` is a clock there is
 * nothing to press on: a day that runs by itself, or a first bell that waits for the prices, and `wait` says how long.
 */
function clockModel(facts) {
  const { phase, day, now, next, coming, canPause, paused = false } = facts, today = dayName(facts, day), wait = phase === 'before' && coming ? `${today} can start ${inAbout(coming.left)}` : '', plays = {
    before: wait ? { icon: null, label: `${wait}, once the prices are in`, off: true } : { icon: 'play', label: `Start ${today}` },
    open: !canPause ? { icon: 'live', label: `${today} is on`, off: true } : paused ? { icon: 'play', label: `Go on with ${today}` } : { icon: 'pause', label: `Pause ${today}` },
    check: { icon: null, label: 'Open the Huddle' },
    after: next && { icon: 'play', label: `${next.starts ? 'Start' : 'Go to'} ${dayName(facts, next.day)}` },
    over: { icon: 'again', label: 'Play the week again' },
  }[phase];
  return { off: false, ...plays, phase, paused, wait, text: `${shortDay(facts, day)} ${phase === 'over' ? 'Final' : marketTime(now)}` };
}
/** What stands under the clock: how long the first bell still waits, or the first line of help. Null for neither. `press` is what one does on this screen: Tap or Click. */
export const clockHelp = (clock, tab, hint, press) => (clock.wait && tab === 'match' ? { text: clock.wait } : hint ? { text: `${press} the clock to play the day`, moves: true } : null);
