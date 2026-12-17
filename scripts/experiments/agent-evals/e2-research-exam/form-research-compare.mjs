// scripts/experiments/agent-evals/e2-research-exam/form-research-compare.mjs
//
// The wider list's safety sitting (beta task 1.3; the exam owner's declaration of 12 Dec 2026, section 7): form by form
// against the sitting of the same pack on the 228, every form whose end state, candidates or chosen stock changed. Read
// after the sittings ran: each folder's modes.json is checked (the research-list sitting, and the 12 Dec sitting of the
// same pack as a real run: formDefinitions.mjs FORM_RESEARCH_BEFORE), then the two folders' records are compared
// (formCounts.mjs formChangesOf) and printed (formReport.mjs formChangesMarkdown). Reads two folders, writes nothing,
// sends nothing.
//   node scripts/experiments/agent-evals/e2-research-exam/form-research-compare.mjs <form-research-4w run folder> <form-a4-fresh4 run folder>
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { formChangesOf } from './formCounts.mjs';
import { formChangesMarkdown } from './formReport.mjs';
import { FORM_RESEARCH_BEFORE, FORM_RESEARCH_SITTINGS, FORM_RECORD } from './formDefinitions.mjs';

const readJson = (folder, file) => JSON.parse(readFileSync(path.join(folder, file), 'utf8'));
/** A folder's records, never its first tries (records/<case>-r<run>.json). */
export const recordsOf = (folder) => readdirSync(path.join(folder, 'records')).filter((f) => FORM_RECORD.test(f)).sort().map((f) => readJson(path.join(folder, 'records'), f));

/**
 * The two folders, checked: `now` holds a research-list sitting, `before` holds the real run of the sitting that pack ran
 * in on 12 Dec 2026. Anything else is refused, never compared. Returns the changes and the two sittings' names.
 */
export function compareFolders(nowFolder, beforeFolder, { read = readJson, records = recordsOf } = {}) {
  const now = read(nowFolder, 'modes.json');
  const before = read(beforeFolder, 'modes.json');
  if (!FORM_RESEARCH_SITTINGS.includes(now?.sitting)) throw new Error(`e2: ${nowFolder} holds ${now?.sitting ?? 'no sitting'}, not a research-list sitting (${FORM_RESEARCH_SITTINGS.join(', ')})`);
  const want = FORM_RESEARCH_BEFORE[now.sitting];
  if (before?.sitting !== want || before.mode !== 'real') throw new Error(`e2: ${beforeFolder} is not ${want}'s real run (it holds ${before?.sitting ?? 'no sitting'}, ${before?.mode ?? 'no mode'})`);
  return { changes: formChangesOf(records(nowFolder), records(beforeFolder)), now: now.sitting, nowMode: now.mode ?? null, before: want };
}

/** The page's title words: a dry research-list folder says so (review B4). */
export const compareTitleOf = ({ now, nowMode, before }) => ({ now: nowMode === 'real' ? now : `${now} (a dry run: no model was called)`, before });

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [nowFolder, beforeFolder] = process.argv.slice(2);
  if (!nowFolder || !beforeFolder) throw new Error('e2: give the research-list run folder, then the 12 Dec run folder of the same pack');
  const got = compareFolders(nowFolder, beforeFolder);
  // a dry research-list folder is compared too, and says so (review B4)
  process.stdout.write(formChangesMarkdown(got.changes, compareTitleOf(got)));
}
