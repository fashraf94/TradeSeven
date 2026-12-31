// src/components/Flagship/model/stageModel.js
//
// THE TOP OF THE GAME: the score, who is ahead, and the clock. The seam between
// the two sides leans toward whoever trails, so the lead is seen before it is
// read.

import { DAYS, SHORT, marketTime, score } from '../words';

const clamp = (v, far) => Math.max(-far, Math.min(far, v));
const shape = (points) => `polygon(${points.map(([x, y]) => `${x.toFixed(2)}% ${y}%`).join(', ')})`;

/** Who has the week, as the screens say it. A tie counts half for both. */
export function resultOf({ over, lead, chance, rival }) {
  if (!over) return `${chance}% to win`;
  return lead > 0 ? 'You won' : lead < 0 ? `${rival.manager} won` : 'A tie';
}

export function stageModel(facts, large) {
  const { week, lead, chance, over } = facts, far = large ? 14 : 8, slant = large ? 11 : 4, seam = 50 + clamp(lead / 9, far), half = 0.4;
  return {
    mine: score(week.mine), theirs: score(week.theirs),
    result: resultOf(facts), share: over && !lead ? 50 : chance, theirShare: over && !lead ? 'A tie' : `${100 - chance}%`,
    mineShape: shape([[0, 0], [seam + slant, 0], [seam - slant, 100], [0, 100]]),
    seamShape: shape([[seam - half + slant, 0], [seam + half + slant, 0], [seam + half - slant, 100], [seam - half - slant, 100]]),
    clock: clockModel(facts),
  };
}

/** The clock, and what a tap on it does: the sample week is played by its own clock. */
export function clockModel({ phase, day, now }) {
  const plays = {
    before: { icon: 'play', label: `Start ${DAYS[day]}`, next: day === 0 ? 'Start the day' : 'Play to Friday' },
    open: { icon: 'live', label: 'The clock', next: 'Live' },
    check: { icon: null, label: 'Open the Huddle', next: 'Waiting for you' },
    after: { icon: 'play', label: 'Go to Wednesday', next: 'On to Wednesday' },
    over: { icon: 'again', label: 'Play the week again', next: 'Play it again' },
  }[phase];
  return { ...plays, phase, text: `${SHORT[day]} ${phase === 'over' ? 'Final' : marketTime(now)}` };
}
