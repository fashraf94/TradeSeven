// scripts/experiments/agent-evals/e2-research-exam/vitest.form.config.mjs
//
// The research form's exam's own config (beta task 1.2): only form.run.mjs, which neither the default suite nor
// vitest.e2.config.mjs (its `*.eval.mjs`) ever picks up: each mocks the flags its own way.
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { defineConfig } from 'vitest/config';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');

export default defineConfig({
  root: ROOT,
  test: {
    include: ['scripts/experiments/agent-evals/e2-research-exam/form.run.mjs'],
    testTimeout: 8 * 60 * 60 * 1000,
    hookTimeout: 5 * 60 * 1000,
    fileParallelism: false,
  },
});
