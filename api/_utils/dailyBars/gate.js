// api/_utils/dailyBars/gate.js
//
// Beta task 5.1 — THE SWITCH'S GATE (rule 4): DAILY_BARS_ENABLED (src/config/dailyBarsFlags.js), read at CALL time,
// never cached. The setupEvidenceSweep/gate.js pattern. Never throws: anything but a literal true is OFF.

import { DAILY_BARS_ENABLED } from '../../../src/config/dailyBarsFlags.js';

/** Is the nightly job on? */
export function dailyBarsFlagOn() {
  try {
    return DAILY_BARS_ENABLED === true;
  } catch {
    return false;
  }
}
