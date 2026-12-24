// api/_utils/planChecks/gate.js
//
// Beta task 3.2 — THE SWITCH'S GATE (rule 4): PLAN_CHECK_ENABLED (src/config/planCheckFlags.js), read at CALL time, never
// cached. The planWakes/gate.js pattern. Never throws: anything but a literal true is OFF. The job file reads it before it
// takes a database handle; nothing else does.

import { PLAN_CHECK_ENABLED } from '../../../src/config/planCheckFlags.js';

/** Is the check on a followed plan on? */
export function planCheckFlagOn() {
  try {
    return PLAN_CHECK_ENABLED === true;
  } catch {
    return false;
  }
}
