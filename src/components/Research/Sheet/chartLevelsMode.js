// src/components/Research/Sheet/chartLevelsMode.js
//
// The setup's levels — THE FLAG'S CALL-TIME RESOLVER (build prompt of 3 Dec 2026, LV-1; spec
// docs/specs/CHART_READ_SPEC_V1.md V1.3). PURE and Node-clean (no React), the chartReadMode.js precedent: any value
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
 *   'allowlist'  the cockpit allowlist: the read itself proves it while CHART_READ_MODE is 'allowlist' (the route answers
 *                only that list), else the viewer's own verdict (sheet-viewer, the same list); neither → no (fail closed);
 *   'on'         everyone the read is shown to.
 * @param {string} mode  resolveChartLevelsMode()
 * @param {{ readMode?: string, viewerAllowlisted?: boolean }} ctx  resolveChartReadMode(), and sheetViewerVerdict()
 */
export function chartLevelsOn(mode, { readMode, viewerAllowlisted } = {}) {
  if (mode === 'on') return true;
  if (mode === 'allowlist') return readMode === 'allowlist' || viewerAllowlisted === true;
  return false;
}
