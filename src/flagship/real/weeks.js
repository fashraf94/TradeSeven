// src/flagship/real/weeks.js
//
// WHICH REAL WEEKS CAN BE PLAYED NOW: those that are over, and whose half hours
// the price route still has.

import { CLOSE, HALF_HOUR } from '../solo/moments.js';
import { weekSessions } from '../week.js';
import { ASKS } from './answers.js';

const HOUR = 3_600_000, DAY = 24 * HOUR;
/** The route's half hours go back this far from the moment they are asked for. Asking for all of them takes a while, so a week that is about to drop out is left out already. */
const REACH = ASKS.bars.days * DAY - HOUR;
/** By the next morning the last day's prices are all there. */
const SETTLED = 14 * HOUR;
/** A day that closes early has no 2:00 PM like the others. */
const isFull = ({ openMs, closeMs }) => closeMs - openMs === CLOSE * HALF_HOUR;

/** @param {number} now @returns {Array<Array>} their trading days (../week.js weekSessions), the oldest week first */
export function weeksToPlay(now) {
  const first = Math.floor((now - REACH) / DAY), monday = first - ((first + 3) % 7); // the 1st of January 1970 was a Thursday
  return [0, 7, 14, 21].map((k) => weekSessions(new Date((monday + k) * DAY).toISOString().slice(0, 10)))
    .filter((week) => week && week.length > 3 && week.every(isFull) && week[0].openMs >= now - REACH && week[week.length - 1].closeMs <= now - SETTLED);
}
