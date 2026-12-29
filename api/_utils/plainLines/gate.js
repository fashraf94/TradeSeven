// api/_utils/plainLines/gate.js
//
// Plain plan ideas, Part B: THE SWITCH'S GATE (the build prompt's rule 6). PLAIN_LINES_ENABLED
// (src/config/plainLinesFlags.js), read at CALL time, never cached. The planChecks/gate.js pattern. Never throws:
// anything but a literal true is OFF. Every reader of the switch on the server reads it here: the step that makes the
// call, and the answers that would carry a plain line.

import { PLAIN_LINES_ENABLED } from '../../../src/config/plainLinesFlags.js';

/** Are the plain lines on? */
export function plainLinesFlagOn() {
  try {
    return PLAIN_LINES_ENABLED === true;
  } catch {
    return false;
  }
}
