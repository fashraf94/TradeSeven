// scripts/experiments/trade-sizing-count/worker.mjs
//
// Beta task 6.2, session 2, the offline count: one share of the stocks, in a process of its own (run.mjs starts it). It
// reads its job, counts, and writes its tally where the job says. Nothing else is read or written.

import { readFileSync, writeFileSync } from 'node:fs';
import { tallyOfShard } from './file.mjs';

const { file, sessions, stocks, out } = JSON.parse(readFileSync(process.argv[2], 'utf8'));
writeFileSync(out, JSON.stringify(await tallyOfShard({ file, sessions, stocks })), { flag: 'wx' });
