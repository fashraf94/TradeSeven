// api/_utils/directionPlans/rowTracking.js
//
// THE TRACKED NUMBERS ON THE FOLLOWED PLANS' ROWS, THE TAB'S SIDE OF IT ("Feel alive", part B, page 1; the plan thread's
// page of 1 Jan 2027, section 4 point 5: "beside the Plans tab's own reads, all plans together, with one deadline of its
// own, as rowPatterns.js does it"). The tab's read (tab.js) is handed a rule that reads one followed plan's tracked
// numbers; this begins that read for every followed row, all together, and hands back what is there when the deadline
// passes. THE WAITING ITSELF IS rowPatterns.js's beginRowPatterns, called as it is with this file's own deadline and its
// own name for the log line, so what holds there holds here:
//   - ONE DEADLINE FOR THE WHOLE SET, counted from the moment the reads begin: PLAN_TRACKING_DEADLINE_MS, a constant of
//     its own (the pattern state's deadline is another's, and the two may move apart). Its timer is its own too.
//   - A read that is back has its piece. One that is late, or threw, has none: its row is sent as it is today. One line
//     in the log says how many.
//   - A late read is left alone and its answer is thrown away. The read writes nothing (planTracking/reader.js only reads).
//   - It never rejects, and it waits on no read past the deadline. What it adds besides is its own work before its reads
//     go out (the calendar's days for each plan: a few milliseconds, some tens the first time a process walks them).
//     The tab begins the pattern's reads first (tab.js), so that work never comes off the pattern's deadline.
//   - A tab that fails on its own account closes the set (`gone`).
// NO MORE READS THAN PLAN_TRACKING_ROWS_MAX ever begin: the plans the player follows now (five at most) and the ones
// that ended in the last seven days, which are still rows. A row past that count is sent as it is today.
// No cache. The switch is read here, at call time, by the route alone (planTrackedNumbersOn): off, the route hands the
// tab no rule, and nothing of this file runs.

import { PLAN_TRACKED_NUMBERS_ENABLED } from '../../../src/config/planTrackedNumbersFlags.js';
import { PLAN_FOLLOW_MAX } from '../ideaPlans/model.js';
import { beginRowPatterns } from './rowPatterns.js';

/** How long the tab waits for the tracked numbers of its followed rows, from the moment their reads begin. */
export const PLAN_TRACKING_DEADLINE_MS = 1500;

/** The most rows whose tracked numbers are read for one tab: the followed plans, and as many again that ended lately. */
export const PLAN_TRACKING_ROWS_MAX = 2 * PLAN_FOLLOW_MAX;

/** What the log line calls the piece. */
const WHAT = 'the tracked numbers\' piece';

/** Whether the tracked numbers are sent on the rows: anything but a literal true is off. */
export function planTrackedNumbersOn() {
  return PLAN_TRACKED_NUMBERS_ENABLED === true;
}

/**
 * Begin the read of each row's tracked numbers, all at once, and answer with the pieces that are back when the deadline
 * passes.
 * @param {object} a
 * @param {object[]} a.plans      the plans of the followed rows, each with its `planId`; the first PLAN_TRACKING_ROWS_MAX are read
 * @param {(plan: object) => Promise<object|null>|object|null} a.trackedOf  one plan's piece
 * @param {number} [a.deadlineMs]
 * @param {AbortSignal|null} [a.gone]  the tab's own word that it has failed and sends no row
 * @returns {Promise<Map<string, object>>}  the pieces by plan id. It never rejects.
 */
export function beginRowTracking({ plans, trackedOf, deadlineMs = PLAN_TRACKING_DEADLINE_MS, gone = null }) {
  return beginRowPatterns({ plans: Array.isArray(plans) ? plans.slice(0, PLAN_TRACKING_ROWS_MAX) : plans, patternOf: trackedOf, deadlineMs, gone, what: WHAT });
}
