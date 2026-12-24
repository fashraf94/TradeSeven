// src/config/directionPlansFlags.test.js
//
// Plans from a direction, session 3 — THE SWITCH'S PIN (BUILD_RULES §2; the planWakeFlags.test.js precedent): one pin, a
// Pinned-by pointer the flag-pin guard keeps honest, and a DARK_BY_DESIGN registration a deliberate flip drops in the
// same commit.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { DIRECTION_PLANS_JOB_ENABLED } from './directionPlansFlags.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => readFileSync(path.join(HERE, f), 'utf8').replace(/\r\n/g, '\n');

describe('DIRECTION_PLANS_JOB_ENABLED — the pin (BUILD_RULES §2)', () => {
  it('ships OFF: the job takes paid steps with nobody watching, and the founder turns it on in a change of its own', () => {
    // THE ROW A FLIP MOVES, in the flip commit itself.
    expect(DIRECTION_PLANS_JOB_ENABLED).toBe(false);
  });
  it('is a plain boolean export the flag-pin guard can scan, with a Pinned-by pointer naming this file', () => {
    const src = read('directionPlansFlags.js');
    expect(src).toMatch(/^export const DIRECTION_PLANS_JOB_ENABLED = (true|false);$/m);
    const idx = src.indexOf('export const DIRECTION_PLANS_JOB_ENABLED = ');
    expect(src.slice(0, idx).split('\n').slice(-2).join('\n')).toMatch(/Pinned by: directionPlansFlags\.test\.js/);
  });
  it('its module is registered with the guard, and the flag is registered as dark by design', () => {
    const guard = read('flagPinGuard.test.js');
    expect(guard).toMatch(/'src\/config\/directionPlansFlags\.js'/);
    expect(guard).toMatch(/^ {2}DIRECTION_PLANS_JOB_ENABLED:$/m);
  });
  it('the module has no imports (nothing on the client reads it), and the flag is not a line in featureFlags.js', () => {
    expect(read('directionPlansFlags.js')).not.toMatch(/^import /m);
    expect(read('featureFlags.js')).not.toMatch(/DIRECTION_PLANS/);
  });
  it('has two readers and no other: the gate reads the flag, and only the job\'s handler and the run read the gate', () => {
    const root = path.join(HERE, '..', '..');
    const src = (f) => readFileSync(path.join(root, f), 'utf8');
    expect(src('api/_utils/directionPlans/jobGate.js')).toMatch(/import \{ DIRECTION_PLANS_JOB_ENABLED \} from '\.\.\/\.\.\/\.\.\/src\/config\/directionPlansFlags\.js';/);
    expect(src('api/cron/direction-plans-job.js')).toMatch(/if \(!finishesAloneOn\(\)\) return res\.status\(200\)\.json\(\{ skipped: true \}\);/);
    expect(src('api/_utils/directionPlans/run.js')).toMatch(/finishesAlone: finishesAloneOn\(\) && !jobGaveUp\(run\),/);
  });
});
