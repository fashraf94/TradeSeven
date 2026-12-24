// src/config/planCheckFlags.test.js
//
// Beta task 3.2 — THE SWITCH'S PIN (BUILD_RULES §2; the planWakeFlags.test.js precedent): one pin, a Pinned-by pointer
// the flag-pin guard keeps honest, and a DARK_BY_DESIGN registration a deliberate flip drops in the same commit.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { PLAN_CHECK_ENABLED } from './planCheckFlags.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => readFileSync(path.join(HERE, f), 'utf8').replace(/\r\n/g, '\n');

describe('PLAN_CHECK_ENABLED — the pin (BUILD_RULES §2)', () => {
  it('ships OFF: a check spends a player\'s money and changes a plan, and Gate B has not been read', () => {
    // THE ROW A FLIP MOVES, in the flip commit itself.
    expect(PLAN_CHECK_ENABLED).toBe(false);
  });
  it('is a plain boolean export the flag-pin guard can scan, with a Pinned-by pointer naming this file', () => {
    const src = read('planCheckFlags.js');
    expect(src).toMatch(/^export const PLAN_CHECK_ENABLED = (true|false);$/m);
    const idx = src.indexOf('export const PLAN_CHECK_ENABLED = ');
    expect(src.slice(0, idx).split('\n').slice(-2).join('\n')).toMatch(/Pinned by: planCheckFlags\.test\.js, plan-check\.dark\.test\.js/);
  });
  it('its module is registered with the guard, and the flag is registered as dark by design', () => {
    const guard = read('flagPinGuard.test.js');
    expect(guard).toMatch(/'src\/config\/planCheckFlags\.js'/);
    expect(guard).toMatch(/^ {2}PLAN_CHECK_ENABLED:$/m);
  });
  it('the module has no imports and this one export, and the flag is not a line in featureFlags.js', async () => {
    expect(read('planCheckFlags.js')).not.toMatch(/^import /m);
    expect(read('featureFlags.js')).not.toMatch(/PLAN_CHECK/);
    expect(Object.keys(await import('./planCheckFlags.js'))).toEqual(['PLAN_CHECK_ENABLED']);
  });
  it('the gate reads it at call time: anything but a literal true is off', async () => {
    const { planCheckFlagOn } = await import('../../api/_utils/planChecks/gate.js');
    expect(planCheckFlagOn()).toBe(PLAN_CHECK_ENABLED);
    const gate = readFileSync(path.join(HERE, '..', '..', 'api', '_utils', 'planChecks', 'gate.js'), 'utf8');
    expect(gate).toMatch(/return PLAN_CHECK_ENABLED === true;/);
  });
});
