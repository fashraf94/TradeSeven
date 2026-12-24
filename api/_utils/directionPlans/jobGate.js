// api/_utils/directionPlans/jobGate.js
//
// Plans from a direction, session 3 — THE SWITCH'S GATE (the go of 23 Dec 2026, section 4, item 2):
// DIRECTION_PLANS_JOB_ENABLED (src/config/directionPlansFlags.js), read at CALL time, never cached. The
// planWakes/gate.js pattern. Never throws: anything but a literal true is OFF.
//
// Two readers, and no other: the job's handler (api/cron/direction-plans-job.js), which answers skipped with it off
// before it takes a database handle; and the run as the screens read it (run.js runViewOf), whose `finishesAlone` is
// true only with it on.

import { DIRECTION_PLANS_JOB_ENABLED } from '../../../src/config/directionPlansFlags.js';

/** Is the job that finishes a run by itself on? */
export function finishesAloneOn() {
  try {
    return DIRECTION_PLANS_JOB_ENABLED === true;
  } catch {
    return false;
  }
}
