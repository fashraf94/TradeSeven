// src/config/planTrackedNumbersFlags.test.js
//
// The tracked numbers of a followed plan ("Feel alive", part B, page 1) — THE SWITCH'S PIN (BUILD_RULES §2; the
// planPatternStateFlags.test.js precedent): one pin, a Pinned-by pointer the flag-pin guard keeps honest, and a
// DARK_BY_DESIGN registration a deliberate flip drops in the same commit. And who reads it: one gate on the server, which
// the route asks once. No screen reads it, and no file under src/components reads the piece: the screens are page 2.

import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { PLAN_TRACKED_NUMBERS_ENABLED } from './planTrackedNumbersFlags.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..', '..');
const read = (f) => readFileSync(path.join(HERE, f), 'utf8').replace(/\r\n/g, '\n');
const src = (f) => readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');

/** Every file under a folder of the repository, as a path from its root with forward slashes. */
function filesUnder(dir) {
  const out = [];
  for (const entry of readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const at = `${dir}/${entry.name}`;
    if (entry.isDirectory()) out.push(...filesUnder(at));
    else out.push(at);
  }
  return out;
}

describe('PLAN_TRACKED_NUMBERS_ENABLED — the pin (BUILD_RULES §2)', () => {
  it('ships OFF: no screen draws the piece yet, and the plan thread reads real plans\' numbers before it turns on', () => {
    // THE ROW A FLIP MOVES, in the flip commit itself.
    expect(PLAN_TRACKED_NUMBERS_ENABLED).toBe(false);
  });
  it('is a plain boolean export the flag-pin guard can scan, with a Pinned-by pointer naming this file', () => {
    const text = read('planTrackedNumbersFlags.js');
    expect(text).toMatch(/^export const PLAN_TRACKED_NUMBERS_ENABLED = (true|false);$/m);
    const idx = text.indexOf('export const PLAN_TRACKED_NUMBERS_ENABLED = ');
    expect(text.slice(0, idx).split('\n').slice(-2).join('\n')).toMatch(/Pinned by: planTrackedNumbersFlags\.test\.js/);
  });
  it('its module is registered with the guard, and the flag is registered as dark by design', () => {
    const guard = read('flagPinGuard.test.js');
    expect(guard).toMatch(/'src\/config\/planTrackedNumbersFlags\.js'/);
    expect(guard).toMatch(/^ {2}PLAN_TRACKED_NUMBERS_ENABLED:$/m);
  });
  it('the module has no imports and this one export, and the flag is not a line in featureFlags.js', async () => {
    expect(read('planTrackedNumbersFlags.js')).not.toMatch(/^import /m);
    expect(Object.keys(await import('./planTrackedNumbersFlags.js'))).toEqual(['PLAN_TRACKED_NUMBERS_ENABLED']);
    expect(read('featureFlags.js')).not.toMatch(/PLAN_TRACKED/);
  });
});

/** The rows that read every file under api/ and src/: a cold disk on a small runner needs more than the default five seconds. */
const WALK_MS = 30_000;

describe('who reads the switch: one gate on the server, and no screen', () => {
  // The dependency-surface guard for the one module rowTracking.js takes from src/ (this flag file; BUILD_RULES section
  // 4): the gate is loaded here as the server loads it, with the real flag, and is never mocked in this file.
  it('the server\'s gate reads it at call time: anything but a literal true is off', async () => {
    const { planTrackedNumbersOn } = await import('../../api/_utils/directionPlans/rowTracking.js');
    expect(planTrackedNumbersOn()).toBe(PLAN_TRACKED_NUMBERS_ENABLED);
    const gate = src('api/_utils/directionPlans/rowTracking.js');
    expect(gate).toMatch(/import \{ PLAN_TRACKED_NUMBERS_ENABLED \} from '\.\.\/\.\.\/\.\.\/src\/config\/planTrackedNumbersFlags\.js';/);
    expect(gate).toMatch(/return PLAN_TRACKED_NUMBERS_ENABLED === true;/);
  });
  it('the route asks the gate once, and hands the tab\'s read the tracked numbers\' rule only while it is on, and never for an invited player', () => {
    const route = src('api/forge/shared-research.js');
    expect(route.split('planTrackedNumbersOn').length - 1).toBe(2); // its import and its one use
    // the gate is asked first, so with the switch off nothing else of the line is looked at
    expect(route).toMatch(/trackedOf: planTrackedNumbersOn\(\) && invited !== true \? rowTrackingOf\(db, \{ uid, nowMs \}\) : null,/);
    expect(route.split('rowTrackingOf').length - 1).toBe(2); // its import and its one use
    // and the route does not name the flag itself: it reads the gate
    expect(route).not.toMatch(/PLAN_TRACKED_NUMBERS_ENABLED/);
  });
  it('under api/ and src/ only the gate, this pin and the flag-pin guard name the flag or its module', () => {
    const naming = [...filesUnder('api'), ...filesUnder('src')]
      .filter((f) => /\.(?:js|jsx|mjs|cjs|ts|tsx)$/.test(f))
      .filter((f) => /PLAN_TRACKED_NUMBERS_ENABLED|planTrackedNumbersFlags/.test(src(f)));
    expect(naming.sort()).toEqual([
      'api/_utils/directionPlans/rowTracking.js',
      // its own rows turn the switch in a mock, as the pattern state's rows do
      'api/_utils/directionPlans/rowTracking.test.js',
      'api/forge/shared-research.planTracking.route.test.js',
      'src/config/flagPinGuard.test.js',
      'src/config/planTrackedNumbersFlags.js',
      'src/config/planTrackedNumbersFlags.test.js',
    ]);
  }, WALK_MS);
  it('no file under src/components reads the piece: no screen draws it yet (page 2)', () => {
    const screens = filesUnder('src/components');
    expect(screens.length).toBeGreaterThan(300);
    expect(screens.filter((f) => /trackedNumbers|planTracking|plan-tracking/.test(src(f)))).toEqual([]);
    // planted: the rule finds a screen that reads the row's field
    expect(/trackedNumbers|planTracking|plan-tracking/.test('const n = row.trackedNumbers?.lines;')).toBe(true);
  }, WALK_MS);
  it('and nothing else under src/ reads it either: the tab\'s client and the hub\'s hook pass a row on as it came', () => {
    const client = filesUnder('src').filter((f) => /\.(?:js|jsx|mjs|ts|tsx)$/.test(f) && !f.startsWith('src/config/'));
    expect(client.filter((f) => /trackedNumbers|plan-tracking/.test(src(f)))).toEqual([]);
  }, WALK_MS);
});
