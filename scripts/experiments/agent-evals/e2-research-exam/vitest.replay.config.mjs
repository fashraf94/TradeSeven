// scripts/experiments/agent-evals/e2-research-exam/vitest.replay.config.mjs
//
// The replay's own config (formReplay.run.mjs): a saved form sitting through the route again, no model call, no search.
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { defineConfig } from 'vitest/config';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');

export default defineConfig({
  root: ROOT,
  test: {
    include: ['scripts/experiments/agent-evals/e2-research-exam/formReplay.run.mjs'],
    testTimeout: 60 * 60 * 1000,
    hookTimeout: 5 * 60 * 1000,
    fileParallelism: false,
  },
});
