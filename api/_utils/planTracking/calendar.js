// api/_utils/planTracking/calendar.js
//
// "Feel alive", part B, page 1 — THE DAYS AND THE OPENS, pure, on the calendar of record (src/utils/marketCalendar.js
// getSessionForDate, through this folder's one door). "The first official open strictly after a moment" is asked here and
// nowhere else in the folder. No clock is read: every moment is handed in.
//
// A walk that leaves the calendar's maintained years answers null, and the caller says the plan is not tracked: a day the
// calendar does not hold is never guessed.

import { etDateOf, getSessionForDate } from './source.js';

const DAY_MS = 86_400_000;
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
/** More calendar days than any closure: a walk for the next market day never runs longer. */
const WALK_DAYS = 15;

export const isDay = (d) => typeof d === 'string' && ISO_DAY.test(d);
const nextDay = (d) => new Date(Date.parse(`${d}T12:00:00.000Z`) + DAY_MS).toISOString().slice(0, 10);

/**
 * The calendar answers a day the same way every time, and slowly (it asks the time zone's rules): a day's answer is kept.
 * Nothing of a player's or of a request is in it.
 */
const KEPT = new Map();
const KEPT_MAX = 2_000;
function sessionOf(day) {
  if (!KEPT.has(day)) {
    if (KEPT.size >= KEPT_MAX) KEPT.clear();
    KEPT.set(day, getSessionForDate(day));
  }
  return KEPT.get(day);
}

/** Whether the calendar of record holds a day at all (a market day or a closed one). */
export const holdsDay = (day) => isDay(day) && sessionOf(day) !== null;

/** The New York day of a moment, or null. */
export const etDayOfMs = (ms) => (Number.isFinite(ms) ? etDateOf(new Date(ms).toISOString()) : null);

/** A market day's official open as a moment; null for a day the market is closed, or one the calendar does not hold. */
export function openMsOf(day) {
  const s = isDay(day) ? sessionOf(day) : null;
  return s?.isTradingDay === true && Number.isFinite(s.openMs) ? s.openMs : null;
}

/** A market day's official close as a moment; null likewise. */
export function closeMsOf(day) {
  const s = isDay(day) ? sessionOf(day) : null;
  return s?.isTradingDay === true && Number.isFinite(s.closeMs) ? s.closeMs : null;
}

/** The first market day from `day` on whose open passes `test`, as `{ day, openMs }`, or null when the calendar ends. */
function firstFrom(day, test) {
  let d = day;
  for (let i = 0; i < WALK_DAYS && isDay(d); i += 1) {
    const s = sessionOf(d);
    if (s === null) return null;
    if (s.isTradingDay === true && Number.isFinite(s.openMs) && test(d, s.openMs)) return { day: d, openMs: s.openMs };
    d = nextDay(d);
  }
  return null;
}

/**
 * The first official open STRICTLY after a moment: an open at that very moment is not after it.
 * @returns {{ day: string, openMs: number }|null}
 */
export function firstOpenAfter(ms) {
  return firstFrom(etDayOfMs(ms), (_day, openMs) => openMs > ms);
}

/**
 * The first official open after the END of a calendar day: the first market day strictly later than it.
 * @returns {{ day: string, openMs: number }|null}
 */
export function firstOpenAfterDay(day) {
  return isDay(day) ? firstFrom(nextDay(day), () => true) : null;
}

/** The market days from `from` to `to`, both included, oldest first; null when the calendar does not hold one of the days between. */
export function sessionsBetween(from, to) {
  if (!isDay(from) || !isDay(to)) return null;
  const out = [];
  for (let d = from; d <= to; d = nextDay(d)) {
    const s = sessionOf(d);
    if (s === null) return null;
    if (s.isTradingDay === true) out.push(d);
  }
  return out;
}
