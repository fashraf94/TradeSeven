// api/_utils/setupScan/families.js
//
// Beta task 5.2, session 3 — THE FAMILIES THE NIGHTLY JOB RUNS, the one list. Each is its own series: its own first night,
// its own last finished night, its own rows and cases beside the others'. A new family is one more entry here, over its own
// rules (row.js says what those are), and nothing else changes: not the store, the rules or the job. Pure.
//   tf1   the Trend Follower's patterns (row.js TF1), session 3
//   dv1   the Diversifier's: the first close back above the 50-day average, ahead of its sector fund (dv1.js), session 4
//   ct1   the Contrarian's: a dip under the 20-session floor, a close back above it, on active volume (ct1.js), session 5
//
// AN ENTRY:
//   family           the suffix of every id of the series; no underscore in it (series.js)
//   firstNight       the floor (ruling R-12): the first night the job ever computes, a session of the calendar
//   outcomes         true: the held cases are followed too. Only for nights after 18 Dec 2026 (fence.js)
//   facts            the names of task 5.1's stored facts its rows copy
//   barsFrom         night → the first calendar date of the bars its plan reads
//   casesFrom        night → the oldest signal night whose case its plan reads whether or not it is still to be followed
//   calendarReaches  night → does the market calendar reach the end of a setup found on it? Its plan refuses one it does not
//   plan             every decision about a night: night.js planNight's contract
//   versions         what its rows and cases were made by

import { CT1_FAMILY, DV1_FAMILY, FAMILY } from './constants.js';
import { CT1 } from './ct1.js';
import { DV1 } from './dv1.js';
import { planNight } from './night.js';
import { ROW_FACTS, scanVersions } from './row.js';
import { lookbackFrom } from './rows.js';
import { scheduleOf } from './schedule.js';
import { sessionsBack } from './source.js';

/** The first live night of the nightly prices, and so the first night of `tf1` (ruling 5 of 22 Dec 2026). */
export const TF1_FIRST_NIGHT = '2026-12-21';
/** `dv1` starts on the same night (the prompt of 22 Dec 2026, rule 6): the job catches the family up by itself. */
export const DV1_FIRST_NIGHT = TF1_FIRST_NIGHT;
/** `ct1` too (the prompt of 23 Dec 2026, rule 6). */
export const CT1_FIRST_NIGHT = TF1_FIRST_NIGHT;

/** More sessions than any case's life: the walk back below ends long before. */
const FAR_BACK = 60;

/**
 * The oldest signal night whose case can still matter to `night` by its schedule: the one whose settlement sale is due on
 * it. A case found before that covers no setup of `night` (case.js) and has ended, unless it is still to be followed, and
 * those are read whatever their age (store.js).
 */
export function casesFrom(night) {
  let from = night;
  for (const d of sessionsBack(night, FAR_BACK)) {
    if (scheduleOf(d)?.saleSessionIfDue < night) break; // no schedule: the calendar ends there, and the night is not planned
    from = d;
  }
  return from;
}

export const FAMILIES = Object.freeze([
  Object.freeze({
    family: FAMILY, firstNight: TF1_FIRST_NIGHT, outcomes: true, facts: ROW_FACTS,
    barsFrom: lookbackFrom, casesFrom, calendarReaches: (night) => scheduleOf(night) !== null, plan: planNight, versions: scanVersions,
  }),
  Object.freeze({
    family: DV1_FAMILY, firstNight: DV1_FIRST_NIGHT, outcomes: true, facts: ROW_FACTS,
    barsFrom: lookbackFrom, casesFrom, calendarReaches: (night) => scheduleOf(night) !== null, plan: (a) => planNight({ ...a, rules: DV1 }), versions: DV1.versions,
  }),
  Object.freeze({
    family: CT1_FAMILY, firstNight: CT1_FIRST_NIGHT, outcomes: true, facts: ROW_FACTS,
    barsFrom: lookbackFrom, casesFrom, calendarReaches: (night) => scheduleOf(night) !== null, plan: (a) => planNight({ ...a, rules: CT1 }), versions: CT1.versions,
  }),
]);
