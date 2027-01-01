// api/_utils/directionPlans/followUntil.js
//
// THE "FOLLOW UNTIL" DAY A PLAN KEEPS FROM THE MOMENT IT IS FOLLOWED (the plan thread's page of 31 Dec 2026, part 2, and
// its ruling 5 of that day). A finished form's stored row holds how long to follow the plan: `span.end`, the day, and
// `span.from`, where that day comes from (row.js spanOf). The board and the plan's page read the pair by one rule
// (row.js spanEndOf, which that file keeps to itself). This reads a stored row BY THE SAME RULE and hands back the pair,
// so the plan can keep, as two plain facts, the day the player was shown when they chose to follow:
//   an end on the calendar, with one of the three sources   stands as stored
//   a row stored before every plan had an end, or one       three months from the row's own day, with that source:
//   whose end cannot be read                                what the screen shows for such a row today
//   no row this build can read                              null (a form finished before rows were stored, or one
//                                                           whose row was never stored): nothing is made up for it
// followUntil.test.js holds this to the row's own line: for every row of its table, the line the screen draws is the
// line of the pair read here.
//
// WHY A FILE OF ITS OWN. The rule belongs beside spanEndOf, in row.js. That file is one a held-out pass of the plain
// lines pins by a hash (scripts/plain-lines/heldOutPass.js RULE_LOADS), so it is not edited here. Once that pass is
// over, this function can move there and spanEndOf can read through it.
//
// Pure: no clock, no store, no network. It never throws: what cannot be read is null.

import { SPAN_FROMS, SPAN_MEDIUM_MONTHS, ahead, isPlanRow, monthsAfter } from './row.js';
import { ROW } from './lines.js';

/** A day the board can say (row.js onCalendar): a date by the row's own rule for one (`ahead` holds it), and on the calendar. */
const onCalendar = (d) => typeof d === 'string' && ahead(d, d) === d && ROW.dayOf(d, d) !== null;

/**
 * The "Follow until" day of a stored row, and where it comes from.
 * @param {object|null} row  a form session's stored row (`planRow`), or whatever the session holds there
 * @returns {{ day: string, from: 'wrong_if_date'|'next_report'|'three_months' }|null}
 */
export function followUntilOf(row) {
  try {
    if (!isPlanRow(row)) return null;
    const s = row.span;
    if (onCalendar(s?.end) && SPAN_FROMS.includes(s.from)) return { day: s.end, from: s.from };
    return { day: monthsAfter(row.day, SPAN_MEDIUM_MONTHS), from: 'three_months' };
  } catch {
    return null;
  }
}
