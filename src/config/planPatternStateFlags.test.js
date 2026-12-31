// src/config/planPatternStateFlags.test.js
//
// The pattern's state on a followed plan's short row — THE SWITCH'S PIN (BUILD_RULES §2; the planWakeFlags.test.js
// precedent): one pin, a Pinned-by pointer the flag-pin guard keeps honest, and a DARK_BY_DESIGN registration a
// deliberate flip drops in the same commit. And who reads it: one gate on the server, one on the screen.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { PLAN_PATTERN_STATE_ENABLED } from './planPatternStateFlags.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..', '..');
const read = (f) => readFileSync(path.join(HERE, f), 'utf8').replace(/\r\n/g, '\n');
const src = (f) => readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');

describe('PLAN_PATTERN_STATE_ENABLED — the pin (BUILD_RULES §2)', () => {
  it('ships OFF: the founder reads the lines on the screen before it turns on', () => {
    // THE ROW A FLIP MOVES, in the flip commit itself.
    expect(PLAN_PATTERN_STATE_ENABLED).toBe(false);
  });
  it('is a plain boolean export the flag-pin guard can scan, with a Pinned-by pointer naming this file', () => {
    const text = read('planPatternStateFlags.js');
    expect(text).toMatch(/^export const PLAN_PATTERN_STATE_ENABLED = (true|false);$/m);
    const idx = text.indexOf('export const PLAN_PATTERN_STATE_ENABLED = ');
    expect(text.slice(0, idx).split('\n').slice(-2).join('\n')).toMatch(/Pinned by: planPatternStateFlags\.test\.js/);
  });
  it('its module is registered with the guard, and the flag is registered as dark by design', () => {
    const guard = read('flagPinGuard.test.js');
    expect(guard).toMatch(/'src\/config\/planPatternStateFlags\.js'/);
    expect(guard).toMatch(/^ {2}PLAN_PATTERN_STATE_ENABLED:$/m);
  });
  it('the module has no imports and this one export, and the flag is not a line in featureFlags.js', async () => {
    expect(read('planPatternStateFlags.js')).not.toMatch(/^import /m);
    expect(Object.keys(await import('./planPatternStateFlags.js'))).toEqual(['PLAN_PATTERN_STATE_ENABLED']);
    expect(read('featureFlags.js')).not.toMatch(/PLAN_PATTERN/);
  });
});

describe('who reads the switch: one gate on the server, one on the screen', () => {
  it('the server\'s gate reads it at call time: anything but a literal true is off', async () => {
    const { planPatternStateOn } = await import('../../api/_utils/directionPlans/rowPatterns.js');
    expect(planPatternStateOn()).toBe(PLAN_PATTERN_STATE_ENABLED);
    const gate = src('api/_utils/directionPlans/rowPatterns.js');
    expect(gate).toMatch(/import \{ PLAN_PATTERN_STATE_ENABLED \} from '\.\.\/\.\.\/\.\.\/src\/config\/planPatternStateFlags\.js';/);
    expect(gate).toMatch(/return PLAN_PATTERN_STATE_ENABLED === true;/);
  });
  it('the route asks the gate once, and hands the tab\'s read a pattern rule only while it is on', () => {
    const route = src('api/forge/shared-research.js');
    expect(route.split('planPatternStateOn').length - 1).toBe(2); // its import and its one use
    expect(route).toMatch(/patternOf: planPatternStateOn\(\) \? \(plan, \{ todayEt \}\) => readRowPattern\(db, \{ uid, plan, todayEt \}\) : null,/);
    // and the route does not name the flag itself: it reads the gate
    expect(route).not.toMatch(/PLAN_PATTERN_STATE_ENABLED/);
  });
  it('the screen\'s gate reads it the same way, and every screen part asks that gate: none reads the flag itself', () => {
    const screen = src('src/components/CommandCenter/hub/monitorModel.js');
    expect(screen).toMatch(/import \{ PLAN_PATTERN_STATE_ENABLED \} from '\.\.\/\.\.\/\.\.\/config\/planPatternStateFlags';/);
    expect(screen).toMatch(/export const patternIsOn = \(\) => PLAN_PATTERN_STATE_ENABLED === true;/);
    expect(screen.split('PLAN_PATTERN_STATE_ENABLED').length - 1).toBe(2); // its import and the gate
    for (const part of ['sections/FollowedRows.jsx', 'sections/FollowedShort.jsx', 'sections/PilotSections.jsx']) {
      expect(src(`src/components/CommandCenter/${part}`), part).not.toMatch(/PLAN_PATTERN_STATE_ENABLED|planPatternStateFlags/);
    }
  });
});
