// scripts/experiments/archetype-sentence-sitting/dry-run.mjs
//
// Beta task 6.1, session 2: THE DRY RUN of the exam runner of the archetype's own sentence. It costs nothing: no model
// is called, no vendor is called, no key is read, and it takes no go. It builds a made-up pack for each family from the
// sentence folder's own made-up rows, and runs the very function a paid run runs, with a made-up model turn and a
// made-up judge in their places.
//
//   node scripts/experiments/archetype-sentence-sitting/dry-run.mjs --out <an empty folder outside the repository>
//
// It prints each proof as `held` or `FAILED`, under eleven parts (dryProofs.mjs lists them), and every line the runner
// itself printed, behind a bar. Every made-up file and every made-up print stays in `--out`.
//
// Exit codes: 0 every proof held; 1 a proof failed; 2 refused before anything ran.
//
// No shebang, on purpose: run it with `node`.

import { dryMain } from './dryProofs.mjs';
import { keepPrinting } from './main.mjs';

keepPrinting(process.stdout);
keepPrinting(process.stderr);
process.exitCode = await dryMain({ argv: process.argv.slice(2), say: (line) => process.stdout.write(`${line}\n`) });
