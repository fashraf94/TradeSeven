// scripts/experiments/plan-check-sitting/run.mjs
//
// Beta task 3.2, session 3: THE GATE B SITTING'S ENTRY. It costs money only with `--founder-said-go`, and only after
// the run stop's two keys (the plan thread has read this runner; then the founder's typed "go" with the cases file's
// path). One go covers one sitting. If a pass fails part way it stops and says so: it is not started again without a
// new go.
//
//   node scripts/experiments/plan-check-sitting/run.mjs --facts
//       prints what a run would do and the most it can cost. Reads no file and spends nothing.
//   node scripts/experiments/plan-check-sitting/run.mjs <cases file> --print <folder>
//       checks the file's size and hash, loads every case, prints one line a case, looks at the key's line in the
//       keys file (and says only whether it can be read), and stops. Spends nothing, writes nothing.
//   node scripts/experiments/plan-check-sitting/run.mjs <cases file> --print <folder> --founder-said-go
//       the same, and then the three passes.
//
// <cases file> and <folder> must be outside the repository. The folder must be empty or not there yet. `--keys <file>`
// names the keys file (default: the main checkout's .env.local); one variable is read from it, by name.
//
// What it writes:
//   committed later by the builder   docs/audits/<day>_PLAN_CHECK_GATE_B_SITTING_COUNTS.md: numbers only
//   never committed, in <folder>     started.json (before the first call), print.jsonl (one line a case and pass, for
//                                    the exam owner: added to as the sitting goes; at the end, written again only
//                                    if it does not hold every line, into a new file that then takes its name),
//                                    load.txt, counts.md, counts.json, sitting.json, and for-chat.md (the quotes and
//                                    the model-written lines as code stored them, for the founder's chat report and
//                                    nowhere else)
//   only if <folder> fails           the files that could not be written there go to this machine's temporary folder
//                                    (plan-check-sitting-print-<start time>); the run says so. Never the repository.
//
// Exit codes: 0 finished (or loaded, with nothing spent); 2 refused or failed before anything was spent; 3 stopped
// part way, or finished with a file that could not be written.
//
// Everything it does is main.mjs's sittingMain, handed this process's own arguments and nothing else: the pack's pin,
// the passes, the prices and the cap are sitting.mjs's own and no argument changes them.
//
// No shebang, on purpose: run it with `node`.

import { keepPrinting, sittingMain } from './main.mjs';

// if this output is piped and its reader goes away, the sitting goes on: its files say what happened
keepPrinting(process.stdout);
keepPrinting(process.stderr);
process.exitCode = await sittingMain({ argv: process.argv.slice(2), env: process.env, say: (line) => process.stdout.write(`${line}\n`) });
