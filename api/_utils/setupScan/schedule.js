// api/_utils/setupScan/schedule.js
//
// Beta task 5.2, session 1 — THE SESSIONS A SETUP IS FOLLOWED OVER, pure: the idea book's own functions and slot length
// (practiceField/windows.js sessionAfter and slotSessions), as December's ten-session replay used them, never restated.
//   entrySession       the session after the signal
//   dueSession         the slot's length after the entry session (10 for the short slot)
//   saleSessionIfDue   the session after the due one, where the settlement sale fills
// The schedule is the calendar's alone: it never knows how the setup ended. From a 20 Aug 2026 signal: entry 21 Aug, due
// 4 Sep, sale 8 Sep (Labor Day is 7 Sep).

import { sessionAfter, slotSessions } from '../practiceField/windows.js';
import { SLOT } from './constants.js';

/** The calendar answers a date the same way every time, and slowly: each signal session's schedule is kept. */
const CACHE = new Map();
const CACHE_MAX = 2_000;

/**
 * @returns {{ entrySession: string, dueSession: string, saleSessionIfDue: string, holding: string[] } | null} `holding`:
 *   the entry session to the due session, in order. Null when the calendar of record does not reach the sale session.
 */
export function scheduleOf(signalSession) {
  if (!CACHE.has(signalSession)) {
    if (CACHE.size >= CACHE_MAX) CACHE.clear();
    const holding = [];
    let cursor = signalSession;
    for (let i = 0; i <= slotSessions(SLOT) && cursor !== null; i += 1) {
      cursor = sessionAfter(cursor, 1);
      holding.push(cursor);
    }
    const sale = cursor === null ? null : sessionAfter(cursor, 1);
    CACHE.set(signalSession, sale === null ? null : Object.freeze({ entrySession: holding[0], dueSession: cursor, saleSessionIfDue: sale, holding: Object.freeze(holding) }));
  }
  return CACHE.get(signalSession);
}

/** Are the case's kept dates the ones the calendar gives its signal night today? A calendar corrected since would part them. */
export function onItsSchedule(kase) {
  const s = scheduleOf(kase.signalSession);
  return s !== null && s.entrySession === kase.entrySession && s.dueSession === kase.dueSession && s.saleSessionIfDue === kase.saleSessionIfDue;
}
