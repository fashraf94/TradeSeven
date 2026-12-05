// src/components/Research/Sheet/chartLevelsMode.js
//
// The setup's levels — THE FLAG'S CALL-TIME RESOLVER (build prompt of 3 Dec 2026, LV-1; build prompt of 4 Dec 2026, VW-1;
// spec docs/specs/CHART_READ_SPEC_V1.md V1.4). PURE and Node-clean (no React), the chartReadMode.js precedent: any value
// outside CHART_LEVELS_MODES reads 'off'; never read at module scope, and a test mock of researchModalFlags that omits
// the flag reads 'off' too (the catch).

import { CHART_LEVELS_MODE, CHART_LEVELS_MODES } from '../../../config/researchModalFlags.js';

const OFF = 'off';

/** The mode, when it is one of the walked states, else 'off'. Never throws. */
export function resolveChartLevelsMode() {
  try {
    const modes = CHART_LEVELS_MODES;
    const mode = CHART_LEVELS_MODE;
    return Array.isArray(modes) && modes.includes(mode) ? mode : OFF;
  } catch {
    return OFF;
  }
}

/**
 * Does the levels card show for this player? Pure. The read must be shown at all (the caller's ready read); then
 *   'off'        nobody;
 *   'allowlist'  the signed-in viewer is on the cockpit allowlist: the viewer's own verdict (sheet-viewer), true — on every
 *                mount, whatever the read's or the sheet's mode (VW-1, VW-3; founder Q-11, Q-12); else no (fail closed);
 *   'on'         everyone the read is shown to.
 * @param {string} mode  resolveChartLevelsMode()
 * @param {{ viewerAllowlisted?: boolean }} ctx  sheetViewerVerdict(), as the modal read it when it opened
 */
export function chartLevelsOn(mode, { viewerAllowlisted } = {}) {
  if (mode === 'on') return true;
  if (mode === 'allowlist') return viewerAllowlisted === true;
  return false;
}
