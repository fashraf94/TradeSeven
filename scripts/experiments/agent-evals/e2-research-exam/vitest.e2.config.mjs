// scripts/experiments/agent-evals/e2-research-exam/vitest.e2.config.mjs
//
// E2's own config, the vitest.eval.config.mjs pattern: it includes only this exam's `*.eval.mjs`, which the default
// suite never matches (its glob needs `.test.` or `.spec.`). The run makes real model calls and real searches only with
// E2_MODE=real and the founder's "run"; see e2.eval.mjs.
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { defineConfig } from 'vitest/config';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');

export default defineConfig({
  root: ROOT,
  test: {
    include: ['scripts/experiments/agent-evals/e2-research-exam/**/*.eval.mjs'],
    // 48 investigations one at a time, with waits for the window: a generous ceiling.
    testTimeout: 6 * 60 * 60 * 1000,
    hookTimeout: 5 * 60 * 1000,
    fileParallelism: false,
  },
});
