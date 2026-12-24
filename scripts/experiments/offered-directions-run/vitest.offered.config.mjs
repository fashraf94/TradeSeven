// scripts/experiments/offered-directions-run/vitest.offered.config.mjs
//
// Offered directions (pilot build S2), the run stop — the run's own config: only offered.run.mjs, which the default suite
// never picks up (no `.test.` in its name).
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { defineConfig } from 'vitest/config';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

export default defineConfig({
  root: ROOT,
  test: {
    include: ['scripts/experiments/offered-directions-run/offered.run.mjs'],
    testTimeout: 4 * 60 * 60 * 1000,
    hookTimeout: 5 * 60 * 1000,
    fileParallelism: false,
  },
});
