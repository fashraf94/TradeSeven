// src/components/Research/Sheet/chartLevelsMode.test.js
//
// The setup's levels — the flag's call-time resolver (build prompt of 3 Dec 2026, LV-1): any value outside the walked
// states reads 'off'; 'allowlist' is the cockpit allowlist — the viewer's own verdict only, whatever CHART_READ_MODE
// reads (VW-1, build prompt of 4 Dec 2026), else no; the module is pure and reads the flag at call time, never at module
// scope.

import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const flag = vi.hoisted(() => ({ mode: 'off', modes: ['off', 'allowlist', 'on'] }));
vi.mock('../../../config/researchModalFlags.js', () => ({
  get CHART_LEVELS_MODE() { return flag.mode; },
  get CHART_LEVELS_MODES() { return flag.modes; },
}));

const { resolveChartLevelsMode, chartLevelsOn } = await import('./chartLevelsMode.js');
const SRC = readFileSync(fileURLToPath(new URL('./chartLevelsMode.js', import.meta.url)), 'utf8');

describe('resolveChartLevelsMode', () => {
  it('returns a walked state as it is, read at call time', () => {
    for (const mode of ['off', 'allowlist', 'on']) {
      flag.mode = mode;
      expect(resolveChartLevelsMode()).toBe(mode);
    }
  });
  it("reads any other value as 'off', and never throws", () => {
    for (const mode of ['ON', 'Allowlist', '', null, undefined, true, 1, {}]) {
      flag.mode = mode;
      expect(resolveChartLevelsMode()).toBe('off');
    }
    flag.mode = 'on';
    flag.modes = undefined;
    expect(resolveChartLevelsMode()).toBe('off');
    flag.modes = ['off', 'allowlist', 'on'];
  });
});

describe('chartLevelsOn', () => {
  it("'on' shows everyone the read is shown to; 'off' no one", () => {
    expect(chartLevelsOn('on')).toBe(true);
    expect(chartLevelsOn('on', { readMode: 'on', viewerAllowlisted: false })).toBe(true);
    expect(chartLevelsOn('off', { readMode: 'allowlist', viewerAllowlisted: true })).toBe(false);
    expect(chartLevelsOn(undefined, { readMode: 'allowlist', viewerAllowlisted: true })).toBe(false);
  });
  it("'allowlist' (VW-1, build prompt of 4 Dec 2026): the viewer's own verdict only — no other flag's mode answers it; else no (fail closed)", () => {
    for (const readMode of ['off', 'allowlist', 'on', undefined]) {
      expect(chartLevelsOn('allowlist', { readMode, viewerAllowlisted: true }), String(readMode)).toBe(true);
      expect(chartLevelsOn('allowlist', { readMode, viewerAllowlisted: false }), String(readMode)).toBe(false);
      expect(chartLevelsOn('allowlist', { readMode }), String(readMode)).toBe(false);
    }
    for (const viewerAllowlisted of [false, undefined, 'true', 1, {}]) expect(chartLevelsOn('allowlist', { viewerAllowlisted })).toBe(false);
    expect(chartLevelsOn('allowlist')).toBe(false);
  });
});

describe('the module', () => {
  it('imports only the flag module, and reads it inside functions only', () => {
    const imports = [...SRC.matchAll(/from\s+'([^']+)'/g)].map((m) => m[1]);
    expect(imports).toEqual(['../../../config/researchModalFlags.js']);
    const topLevel = SRC.replace(/\/\/.*$/gm, '').split(/\nexport function /)[0];
    expect(topLevel).not.toMatch(/=\s*CHART_LEVELS_MODE\b/);
  });
});
