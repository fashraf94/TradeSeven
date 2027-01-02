// api/_utils/directionPlans/rowPatterns.js
//
// THE PATTERN'S STATE ON THE FOLLOWED PLANS' SHORT ROWS, THE TAB'S SIDE OF IT (the plan thread's page of 31 Dec 2026,
// part 1, and its answer of that day: "Part 1's reads go with a deadline, as the offered directions have"). The tab's
// read (tab.js) is handed a rule that reads one followed plan's piece; this begins that read for every followed plan,
// all together, and hands back what is there when the deadline passes:
//   - ONE DEADLINE FOR THE WHOLE SET, counted from the moment the reads begin: PLAN_PATTERN_DEADLINE_MS, a constant of
//     its own (the offers' deadline is another's, and the two may move apart).
//   - AT THE DEADLINE EACH ROW STANDS ON ITS OWN. A read that is back has its piece. One that is late, or threw, has
//     none: its row is sent as it is today, with nothing in the piece's place. One line in the log says how many.
//   - A LATE READ IS LEFT ALONE AND ITS ANSWER IS THROWN AWAY. The read writes nothing (the archetype's read through the
//     update panel's door only reads), so nothing is lost with it. Nothing that lands after the deadline is handed on,
//     however long the tab's other reads still take.
//   - IT NEVER REJECTS, so the tab can never fail because of the piece.
//   - A TAB THAT FAILS ON ITS OWN ACCOUNT CLOSES THE SET (`gone`, the tab's signal). No read begins from then on, reads
//     already out are left alone, the timer is cleared, and no line is written: a failed tab sends no row.
//   - No plan, no read and no timer: with nothing to read it answers at once. When every read is back before the
//     deadline it answers at once too, and leaves no timer behind.
// No cache. The switch is read here, at call time, by the route alone (planPatternStateOn): off, the route hands the
// tab no rule, and nothing of this file runs.
//
// THE TRACKED NUMBERS OF THE FOLLOWED ROWS WAIT THE SAME WAY ("Feel alive", part B, page 1): rowTracking.js calls
// beginRowPatterns with a deadline of its own and its own name for the piece in the log line (`what`). Not handed, the
// line is word for word what it was.

import { PLAN_PATTERN_STATE_ENABLED } from '../../../src/config/planPatternStateFlags.js';

/** How long the tab waits for the pattern reads of its followed rows, from the moment they begin. */
export const PLAN_PATTERN_DEADLINE_MS = 1500;

/** Whether the pattern's state is drawn on the rows: anything but a literal true is off. */
export function planPatternStateOn() {
  return PLAN_PATTERN_STATE_ENABLED === true;
}

const isPiece = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/**
 * Begin the pattern read of each plan, all at once, and answer with the pieces that are back when the deadline passes.
 * @param {object} a
 * @param {object[]} a.plans      the followed plans, each with its `planId`
 * @param {(plan: object) => Promise<object|null>|object|null} a.patternOf  one plan's piece, or null where it has none
 * @param {number} [a.deadlineMs]
 * @param {string} [a.what]       what the log line calls the piece
 * @param {AbortSignal|null} [a.gone]  the tab's own word that it has failed and sends no row. Once it is given, no read
 *   begins; reads already begun are left alone, their timer is cleared, and NO log line is written: the line says that
 *   rows are sent without their piece, and a failed tab sends none.
 * @returns {Promise<Map<string, object>>}  the pieces by plan id; a plan whose read was late, threw or answered no piece
 *   is not in it. It never rejects.
 */
export function beginRowPatterns({ plans, patternOf, deadlineMs = PLAN_PATTERN_DEADLINE_MS, gone = null, what = 'the pattern\'s state' }) {
  const kept = new Map();
  if (!Array.isArray(plans) || plans.length === 0 || gone?.aborted === true) return Promise.resolve(kept);
  return new Promise((resolve) => {
    let open = true; // false from the deadline on, and once the tab has failed: what lands later is thrown away
    let back = 0;
    let threw = 0;
    let timer = null;
    const close = (rowsAreSent) => {
      if (!open) return;
      open = false;
      clearTimeout(timer);
      gone?.removeEventListener('abort', drop);
      const late = plans.length - back;
      if (rowsAreSent && (late > 0 || threw > 0)) {
        console.warn(`[direction-plans] ${what} of ${late} of ${plans.length} followed rows was not read within ${deadlineMs} ms, and ${threw} could not be read: those rows are sent without it`);
      }
      // a copy: the tab holds what was there at this moment, and nothing a late read does can change it
      resolve(new Map(kept));
    };
    // the tab failed on its own account: closed at once and without a word
    const drop = () => close(false);
    gone?.addEventListener('abort', drop, { once: true });
    timer = setTimeout(() => close(true), deadlineMs);
    for (const plan of plans) {
      // the id is read before the read begins: a plan that is no object has none, and then its piece has no row to go to
      const planId = plan?.planId ?? null;
      let read;
      try {
        read = Promise.resolve(patternOf(plan));
      } catch (err) {
        read = Promise.reject(err);
      }
      read.then(
        (piece) => {
          if (!open) return;
          back += 1;
          if (isPiece(piece) && planId !== null) kept.set(planId, piece);
        },
        () => {
          if (!open) return;
          back += 1;
          threw += 1;
        },
      ).then(() => {
        if (open && back === plans.length) close(true);
      });
    }
  });
}
