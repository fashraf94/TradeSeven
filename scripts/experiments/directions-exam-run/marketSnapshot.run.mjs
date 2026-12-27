// scripts/experiments/directions-exam-run/marketSnapshot.run.mjs
//
// The directions-3 exam — THE MARKET SNAPSHOT'S COMMAND. Run just before the sitting, on the same day, ONLY after the
// founder's own typed "go". Two read-only requests to the market vendor; one file in the sitting's folder, outside the
// repository; its SHA-256 printed. Everything it does is market.mjs's snapshotCommand, whose rows run on stubs: this
// file is never run to check it.
//
// In PowerShell, from the repository's root (NODE_USE_SYSTEM_CA: reach.mjs says why):
//     $env:NODE_USE_SYSTEM_CA = '1'; $env:D3_FOUNDER_SAID_GO = 'yes'; node scripts/experiments/directions-exam-run/marketSnapshot.run.mjs; $env:D3_FOUNDER_SAID_GO = $null

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { snapshotCommand } from './market.mjs';

// as a command only, never on import
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    await snapshotCommand({ env: process.env });
  } catch (err) {
    console.error(String(err?.message ?? err));
    process.exitCode = 1;
  }
}
