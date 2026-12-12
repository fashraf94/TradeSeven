// scripts/experiments/agent-evals/e2-research-exam/form-pooled.mjs
//
// The third repair round's pooled bars (the founder's ruling of 11 Dec 2026), read after form-a4-fresh4 and
// form-a4-fresh5 ran: each folder's modes.json is checked (its sitting, a real run, the bar set 4, the cases hash its
// rules pin), then each pack's own bars are added (formCounts.mjs formPooledReadOf) and printed beside the pooled figure,
// with a key seller read on each pack alone and the two added together with no bar (formReport.mjs formPooledMarkdown).
// Reads two folders, writes nothing, sends nothing.
//   node scripts/experiments/agent-evals/e2-research-exam/form-pooled.mjs <form-a4-fresh4 run folder> <form-a4-fresh5 run folder>
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { formPooledReadOf } from './formCounts.mjs';
import { formPooledMarkdown } from './formReport.mjs';

export const readSittingJson = (folder, file) => JSON.parse(readFileSync(path.join(folder, file), 'utf8'));

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  process.stdout.write(formPooledMarkdown(formPooledReadOf(process.argv.slice(2), { readJson: readSittingJson })));
}
