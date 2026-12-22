// api/_utils/planWakes/gate.js
//
// Beta task 3.1 — THE SWITCH'S GATE (rule 4): PLAN_WAKE_ENABLED (src/config/planWakeFlags.js), read at CALL time, never
// cached. The dailyBars/gate.js pattern. Never throws: anything but a literal true is OFF.

import { PLAN_WAKE_ENABLED } from '../../../src/config/planWakeFlags.js';

/** Is "what wakes research" on? */
export function planWakeFlagOn() {
  try {
    return PLAN_WAKE_ENABLED === true;
  } catch {
    return false;
  }
}
