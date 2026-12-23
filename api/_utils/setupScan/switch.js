// api/_utils/setupScan/switch.js
//
// Beta task 5.2, session 3 — THE NIGHTLY JOB'S SWITCH: SETUP_SCAN_ENABLED (src/config/setupScanFlags.js), read at CALL
// time, never cached. The planWakes/gate.js pattern, under this name because gate.js here is the row's. Never throws:
// anything but a literal true is OFF.

import { SETUP_SCAN_ENABLED } from '../../../src/config/setupScanFlags.js';

/** Is the setup scan's nightly job on? */
export function setupScanOn() {
  try {
    return SETUP_SCAN_ENABLED === true;
  } catch {
    return false;
  }
}
