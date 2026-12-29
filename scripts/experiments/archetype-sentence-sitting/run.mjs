// scripts/experiments/archetype-sentence-sitting/run.mjs
//
// Beta task 6.1, session 2: THE ENTRY of the exam runner of the archetype's own sentence. It costs money only with
// `--founder-said-go <value>`, and the value names the one thing the command spends. One go covers one run. A run that
// stops part way says so and is not started again.
//
//   node scripts/experiments/archetype-sentence-sitting/run.mjs facts
//       prints the pin table and the settings. Reads no file and spends nothing.
//   node scripts/experiments/archetype-sentence-sitting/run.mjs check-pack <pack file>
//       loads a pack with no pin and no go: its name, size and SHA-256, its cases and calls by line code and by kind,
//       and each case that does not load by its place and a code. Nothing of a case. No request, no key read.
//   node --max-old-space-size=4096 scripts/experiments/archetype-sentence-sitting/run.mjs practice --snapshot <file> --print <folder> [--round <1, 2 or 3>]
//       checks all it can for one practice round with no write and no adapter loaded, prints the most it can cost,
//       says whether each key is present, and spends nothing. (Two checks wait for the go, and both come before the
//       first call: that each folder can be written, and that the form's step model is the pinned one.) With
//       `--founder-said-go practice-1` (or `practice-2`, or `practice-3`): the round. A round is run once.
//   node scripts/experiments/archetype-sentence-sitting/run.mjs sitting <pack file> --print <folder>
//       the same for one sitting on one pinned pack. With `--founder-said-go sitting-tf1-a` (the pack's own value): the
//       sitting.
//   node scripts/experiments/archetype-sentence-sitting/run.mjs finish <pack file> --print <the stopped sitting's folder>
//       what a stopped sitting never asked. With `--founder-said-go finish-sitting-tf1-a`, given only on the exam
//       owner's word: those calls, and no call that has any line in the print's ledgers. Refused while a run is still
//       at work on the print (its running.json names a process that is alive).
//
// Every file and folder named must be outside the repository, and on one of this machine's own drives (a network path
// is refused). A print's folder must be empty or not there yet, except when finishing. `--keys <file>` names the keys
// file (default: the main checkout's .env.local); two variables are read from it, by name.
//
// What it writes:
//   committed later by the builder   docs/audits/<day>_ARCHETYPE_SENTENCE_<run>_COUNTS.md: numbers and code's names only
//   never committed, in <folder>     started.json (before the first call), calls.jsonl and judge.jsonl (the ledgers:
//                                    one line before a request leaves, one when anything comes back), load.txt,
//                                    counts.md, counts.json, end.json; a practice round also trial.json; while the run
//                                    is at work, running.json; a finishing adds end.part2.json and the like, and
//                                    writes over nothing
//   never committed, beside a pack   <pack file>.spent, made before a sitting's first paid call and never written over
//
// Exit codes: 0 finished (or checked, with nothing spent); 2 refused before anything was spent; 3 stopped part way.
//
// Everything it does is main.mjs's runnerMain, handed this process's own arguments and nothing else: the pins, the
// judges, the prices and the caps are pins.mjs's and money.mjs's own, and no argument changes them.
//
// No shebang, on purpose: run it with `node`.

import { keepPrinting, runnerMain } from './main.mjs';

// if this output is piped and its reader goes away, the run goes on: its files say what happened
keepPrinting(process.stdout);
keepPrinting(process.stderr);
process.exitCode = await runnerMain({ argv: process.argv.slice(2), env: process.env, say: (line) => process.stdout.write(`${line}\n`) });
