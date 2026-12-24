// src/config/directionPlansFlags.test.js
//
// Plans from a direction, session 3 — THE SWITCH'S PIN (BUILD_RULES §2; the planWakeFlags.test.js precedent): one pin, a
// Pinned-by pointer the flag-pin guard keeps honest, and a DARK_BY_DESIGN registration a deliberate flip drops in the
// same commit.

import { readdirSync, readFileSync, statSync } from 'node:fs';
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
  it('among the source files that name them, the flag has one reader (the gate) and the gate two (the job\'s handler and the run), each reading it once', () => {
    const root = path.join(HERE, '..', '..');
    const src = (f) => readFileSync(path.join(root, f), 'utf8');
    // THE WALK (review JD-6, JA-10, KB-5): every source file of the repository that is not a test, in every folder (a
    // new top-level folder too, and the files at the root), with every script ending (.js .jsx .ts .tsx and their
    // .mjs .cjs .mts .cts forms). One that names the flag's module, or the gate's, is a reader: a comment that names
    // one counts too, so a new reader cannot come in quietly.
    // OUT OF THIS ROW'S REACH, by design: a test file (tests read the gate to prove it); a name put together at run
    // time (no search of the text can see it); and the gate's ANSWER handed on. The run's view carries it as
    // `finishesAlone`, and whoever reads the view reads the answer without naming the gate: the route's answers carry
    // it to the screens, as they are meant to, and a new function that hands the view's answer on would not be seen
    // here (review LA-10).
    const NEVER = new Set(['node_modules', '.git']);
    const NOT_AT_THE_ROOT = new Set(['dist', 'coverage', '.vercel', '.claude']); // build output and tools' own folders
    const sourcesUnder = (dir, top, out = []) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (NEVER.has(entry.name) || (top && NOT_AT_THE_ROOT.has(entry.name))) continue;
        const full = path.join(dir, entry.name);
        // a link is not followed (a worktree's node_modules is one)
        if (entry.isSymbolicLink()) continue;
        if (entry.isDirectory() || (!entry.isFile() && statSync(full).isDirectory())) sourcesUnder(full, false, out);
        else if (/\.[cm]?[jt]sx?$/.test(entry.name) && !/\.test\.[cm]?[jt]sx?$/.test(entry.name)) out.push(full);
      }
      return out;
    };
    const files = sourcesUnder(root, true);
    expect(files.length).toBeGreaterThan(1000);
    // the walk reaches the top-level folders beside api/ and src/, and the root's own files. (A folder named like
    // build output is skipped at the root only: one under src/ is walked.)
    const reached = new Set(files.map((f) => path.relative(root, f).split(path.sep)[0]));
    for (const top of ['api', 'src', 'scripts', 'test', 'tracer', 'research', 'vite.config.js']) expect(reached.has(top), top).toBe(true);
    const naming = (word, but) => files
      .map((f) => path.relative(root, f).split(path.sep).join('/'))
      .filter((f) => f !== but && readFileSync(path.join(root, f), 'utf8').includes(word))
      .sort();
    expect(naming('directionPlansFlags', 'src/config/directionPlansFlags.js')).toEqual(['api/_utils/directionPlans/jobGate.js']);
    expect(naming('DIRECTION_PLANS_JOB_ENABLED', 'src/config/directionPlansFlags.js')).toEqual(['api/_utils/directionPlans/jobGate.js', 'api/cron/direction-plans-job.js']);
    // (the flag's own header names the gate as its reader)
    expect(naming('jobGate', 'api/_utils/directionPlans/jobGate.js')).toEqual(['api/_utils/directionPlans/run.js', 'api/cron/direction-plans-job.js', 'src/config/directionPlansFlags.js']);
    expect(naming('finishesAloneOn', 'api/_utils/directionPlans/jobGate.js')).toEqual(['api/_utils/directionPlans/run.js', 'api/cron/direction-plans-job.js']);
    // the handler names the flag in its header only: it reads the gate
    expect(src('api/cron/direction-plans-job.js')).not.toMatch(/import[^;]*DIRECTION_PLANS_JOB_ENABLED/);
    expect(src('api/_utils/directionPlans/jobGate.js')).toMatch(/import \{ DIRECTION_PLANS_JOB_ENABLED \} from '\.\.\/\.\.\/\.\.\/src\/config\/directionPlansFlags\.js';/);
    expect(src('api/cron/direction-plans-job.js')).toMatch(/if \(!finishesAloneOn\(\)\) return res\.status\(200\)\.json\(\{ skipped: true \}\);/);
    expect(src('api/_utils/directionPlans/run.js')).toMatch(/finishesAlone: finishesAloneOn\(\) && !jobGaveUp\(run\),/);
    // each reader names the gate twice: its import and its one use. A second use, or the gate handed on under another
    // name (`export { finishesAloneOn as … }`), is a third naming (review KB-5)
    const namings = (f) => src(f).split('finishesAloneOn').length - 1;
    expect([namings('api/_utils/directionPlans/run.js'), namings('api/cron/direction-plans-job.js')]).toEqual([2, 2]);
    // and neither hands on what it read under another name: no export of the gate's answer but the run's own view
    expect(src('api/_utils/directionPlans/run.js')).not.toMatch(/export[^;\n]*jobGate|export \* from/);
  }, 120_000); // a walk of every source file: seconds on a cold or busy disk
});
