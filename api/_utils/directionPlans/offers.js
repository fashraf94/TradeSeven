// api/_utils/directionPlans/offers.js
//
// TONIGHT'S OFFERED DIRECTIONS, FOR THE PLANS TAB (the offered directions' mount; the plan thread's go of 28 Dec 2026,
// section 4). The one file of this folder that loads the offered directions' reader (api/_utils/offeredDirections/), called
// and never copied. The route begins this read beside the tab's own reads and hands the tab its answer (tab.js `offers`).
//
// OFF: while the offered directions' switch is off the reader answers before it looks at the database. No offer, nothing
// read, nothing written, no line in the log.
//
// IT NEVER FAILS THE TAB AND NEVER HOLDS IT UP. The answer here never rejects. A read that fails, or that has not answered
// OFFERS_DEADLINE_MS after it began, gives no offers: the tab is then what it is with nothing offered, and one line in the
// log says why. (On most reads it is one document. A market night's first read after the night's facts are in is some
// sixty and more, and stores the night's three.)
//
// A READ THAT RAN PAST THE DEADLINE GOES ON, because it can end in the night's one write: cut off, it would start over at
// every request, and the offers might never show. It is handed to `keepAlive`, the route's own way of keeping the function
// alive after the answer. When it ends, one more line says how, and how many milliseconds it took: that is how the real
// time is learned on the first live nights. Its failure is caught as an early one is.
//
// NOTHING OF A PLAYER'S IS HERE: none is asked for, and no line names a player, a company or an offered direction's words.

import { UNUSUAL_MOVE_FOOTNOTE } from '../offeredDirections/lines.js';
import { WHY_CODES } from '../offeredDirections/model.js';
import { offeredDirectionsFor } from '../offeredDirections/reader.js';

/** How long the tab waits for the offered directions, counted from the moment their read begins. */
export const OFFERS_DEADLINE_MS = 1500;

/** What a store error may leave in the log: its code or its kind, never its message (a message can carry a path). */
const errorKindOf = (err) => (typeof err?.code === 'number' || typeof err?.code === 'string' ? `code ${err.code}` : typeof err?.name === 'string' ? err.name : 'unknown');

/**
 * An offer as the tab sends it: its id, its words and its reason line. The reason that counts unusually large moves comes
 * with that line's own footnote, word for word; no other offer has the field.
 */
const offerOf = ({ id, text, why, whyCode }) => ({ id, text, why, ...(whyCode === WHY_CODES.unusualMoves ? { footnote: UNUSUAL_MOVE_FOOTNOTE } : {}) });

/**
 * Tonight's offers, in their order: `[{ id, text, why, footnote? }]`, or an empty list when there are none to show.
 *   nowMs       the time of the request: it names the night
 *   keepAlive   takes the promise of a read that ran past the deadline; it never rejects. Without it nothing waits for one
 */
export async function readTabOffers(db, { nowMs, keepAlive = null, deadlineMs = OFFERS_DEADLINE_MS }) {
  const began = performance.now();
  const read = (async () => {
    try {
      const { offered, state } = await offeredDirectionsFor({ db, now: new Date(nowMs) });
      return { offers: offered.map(offerOf), how: `it ended as ${state}` };
    } catch (err) {
      return { offers: null, how: `it failed (${errorKindOf(err)})` };
    }
  })();
  let timer = null;
  const slow = new Promise((resolve) => { timer = setTimeout(() => resolve(null), deadlineMs); });
  const out = await Promise.race([read, slow]);
  clearTimeout(timer);
  if (out === null) {
    console.warn(`[direction-plans] the offered directions were not read within ${deadlineMs} ms, so the tab has none`);
    const late = read.then(({ how }) => { console.warn(`[direction-plans] the late read of the offered directions: ${how}, after ${Math.round(performance.now() - began)} ms`); });
    keepAlive?.(late);
    return [];
  }
  if (out.offers === null) {
    console.warn(`[direction-plans] the offered directions were not read, so the tab has none: ${out.how}`);
    return [];
  }
  return out.offers;
}
