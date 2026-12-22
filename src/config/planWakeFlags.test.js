// src/config/planWakeFlags.test.js
//
// Beta task 3.1 — THE SWITCH'S PIN (BUILD_RULES §2; the dailyBarsFlags.test.js precedent): one pin, a Pinned-by pointer
// the flag-pin guard keeps honest, and a DARK_BY_DESIGN registration a deliberate flip drops in the same commit.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { PLAN_WAKE_ENABLED } from './planWakeFlags.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => readFileSync(path.join(HERE, f), 'utf8').replace(/\r\n/g, '\n');

describe('PLAN_WAKE_ENABLED — the pin (BUILD_RULES §2)', () => {
  it('ships OFF: the check a wake asks for is task 3.2\'s', () => {
    // THE ROW A FLIP MOVES, in the flip commit itself.
    expect(PLAN_WAKE_ENABLED).toBe(false);
  });
  it('is a plain boolean export the flag-pin guard can scan, with a Pinned-by pointer naming this file', () => {
    const src = read('planWakeFlags.js');
    expect(src).toMatch(/^export const PLAN_WAKE_ENABLED = (true|false);$/m);
    const idx = src.indexOf('export const PLAN_WAKE_ENABLED = ');
    expect(src.slice(0, idx).split('\n').slice(-2).join('\n')).toMatch(/Pinned by: planWakeFlags\.test\.js/);
  });
  it('its module is registered with the guard, and the flag is registered as dark by design', () => {
    const guard = read('flagPinGuard.test.js');
    expect(guard).toMatch(/'src\/config\/planWakeFlags\.js'/);
    expect(guard).toMatch(/^ {2}PLAN_WAKE_ENABLED:$/m);
  });
  it('the module has no imports (nothing on the client reads it), and the flag is not a line in featureFlags.js', () => {
    expect(read('planWakeFlags.js')).not.toMatch(/^import /m);
    expect(read('featureFlags.js')).not.toMatch(/PLAN_WAKE/);
  });
});
