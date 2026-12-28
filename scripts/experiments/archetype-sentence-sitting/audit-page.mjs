// scripts/experiments/archetype-sentence-sitting/audit-page.mjs
//
// Beta task 6.1, session 2: THE ENTRY of the founder's audit page. It reads a print and makes one page. It calls
// nothing and spends nothing.
//
//   node scripts/experiments/archetype-sentence-sitting/audit-page.mjs --print <a print's folder> --out <an empty folder> [--extra <a text file>]
//
// `--extra` is the exam owner's list of call ids, one a line (`a017.3`: the case's id, a full stop, which repeat). An id
// that is in no print is refused by name, and no page is written. Every path must be outside the repository.
//
// The page (`audit.md` in the `--out` folder) holds packets and sentences: it is never committed. The screen gets
// counts only. Exit codes: 0 written; 2 refused.
//
// No shebang, on purpose: run it with `node`.

import { auditMain } from './audit.mjs';
import { CHECKOUT } from './main.mjs';

process.exitCode = auditMain({ argv: process.argv.slice(2), say: (line) => process.stdout.write(`${line}\n`), checkout: CHECKOUT });
