// api/_utils/planWakes/gate.js
//
// Beta task 3.1 — THE SWITCH'S GATE (rule 4): PLAN_WAKE_ENABLED (src/config/planWakeFlags.js), read at CALL time, never
// cached. The dailyBars/gate.js pattern. Never throws: anything but a literal true is OFF. Beside it, the price-move wake's
// own switch (rule version plan-wake/2, ruling 7): PLAN_WAKE_MOVES_ENABLED, read the same way, by the job file alone.

import { PLAN_WAKE_ENABLED, PLAN_WAKE_MOVES_ENABLED } from '../../../src/config/planWakeFlags.js';

/** Is "what wakes research" on? */
export function planWakeFlagOn() {
  try {
    return PLAN_WAKE_ENABLED === true;
  } catch {
    return false;
  }
}

/** Is the price-move wake on? Asked only inside the job, whose own switch comes first: alone it runs nothing. */
export function planWakeMovesFlagOn() {
  try {
    return PLAN_WAKE_MOVES_ENABLED === true;
  } catch {
    return false;
  }
}
