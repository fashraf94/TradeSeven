// scripts/experiments/setup-scan-2026/worker.mjs
//
// One job of compute.mjs in its own process: `node worker.mjs <job file>`. It reads the job and the local files it names.

import { readFileSync } from 'node:fs';
import process from 'node:process';
import { runJob } from './compute.mjs';
import { reuseFormatters } from './formatters.mjs';

try {
  reuseFormatters();
  await runJob(JSON.parse(readFileSync(process.argv[2], 'utf8')));
} catch (err) {
  process.stderr.write(`${err?.stack ?? err}\n`);
  process.exitCode = 1;
}
process.disconnect?.();
