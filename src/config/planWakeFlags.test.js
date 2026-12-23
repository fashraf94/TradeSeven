// src/config/planWakeFlags.test.js
//
// Beta task 3.1 — THE SWITCH'S PIN (BUILD_RULES §2; the dailyBarsFlags.test.js precedent): one pin, a Pinned-by pointer
// the flag-pin guard keeps honest, and a DARK_BY_DESIGN registration a deliberate flip drops in the same commit.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { PLAN_WAKE_ENABLED, PLAN_WAKE_MOVES_ENABLED } from './planWakeFlags.js';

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

describe('PLAN_WAKE_MOVES_ENABLED — the price-move wake\'s own switch, beside the job\'s (ruling 7 of 22 Dec 2026): the pin', () => {
  it('ships OFF: the line to wake on goes to Astra first, and the check a wake asks for is task 3.2\'s', () => {
    // THE ROW A FLIP MOVES, in the flip commit itself.
    expect(PLAN_WAKE_MOVES_ENABLED).toBe(false);
  });
  it('is a plain boolean export the flag-pin guard can scan, with a Pinned-by pointer naming this file', () => {
    const src = read('planWakeFlags.js');
    expect(src).toMatch(/^export const PLAN_WAKE_MOVES_ENABLED = (true|false);$/m);
    const idx = src.indexOf('export const PLAN_WAKE_MOVES_ENABLED = ');
    expect(src.slice(0, idx).split('\n').slice(-2).join('\n')).toMatch(/Pinned by: planWakeFlags\.test\.js/);
  });
  it('is registered as dark by design, and the module holds these two switches and no other export', async () => {
    expect(read('flagPinGuard.test.js')).toMatch(/^ {2}PLAN_WAKE_MOVES_ENABLED:$/m);
    expect(Object.keys(await import('./planWakeFlags.js')).sort()).toEqual(['PLAN_WAKE_ENABLED', 'PLAN_WAKE_MOVES_ENABLED']);
  });
  it('the gate reads it at call time, apart from the job\'s own switch: anything but a literal true is off', async () => {
    const { planWakeFlagOn, planWakeMovesFlagOn } = await import('../../api/_utils/planWakes/gate.js');
    expect([planWakeFlagOn(), planWakeMovesFlagOn()]).toEqual([PLAN_WAKE_ENABLED, PLAN_WAKE_MOVES_ENABLED]);
    const gate = readFileSync(path.join(HERE, '..', '..', 'api', '_utils', 'planWakes', 'gate.js'), 'utf8');
    expect(gate).toMatch(/return PLAN_WAKE_MOVES_ENABLED === true;/);
    expect(gate).toMatch(/return PLAN_WAKE_ENABLED === true;/);
  });
});
