#!/usr/bin/env node
// scripts/experiments/archetype-read-practice/linesFile.mjs
//
// Beta task 6.5 — THE LINES, LETTER FOR LETTER. The founder's lines file is not in the repository: it was attached to the
// build prompt. This compares api/_utils/archetypeRead/lines.js with it in both directions and prints the file's SHA-256,
// which the build record keeps. It reads the two files and writes nothing.
//
//   node scripts/experiments/archetype-read-practice/linesFile.mjs <the lines file>
//
// FROM THE FILE TO THE CODE: every row of its tables. A read's row (sections 2 to 4) is its code and its line; a step's
// row (sections 7 to 10) is its number, heading, two lines and source. "as step N above" is section 7's step N.
// FROM THE CODE TO THE FILE: every text of lines.js is in the file as a table cell, a quoted or a bold phrase or a
// heading, but the texts lines.js itself lists as not in the file (NOT_APPROVED_YET) and its own notes on formats.

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { ANSWER_WORDS, LABELS, NOT_APPROVED_YET, PLAY_THE_PATTERN, READ_LINES, SAME_DAY_BREAKOUT } from '../../../api/_utils/archetypeRead/lines.js';

/** The pattern each step section of the lines file is about. */
const SECTIONS = Object.freeze({ 7: 'pullback_resume', 8: 'breakout', 9: 'first_close_above_average', 10: 'failed_breakdown_reclaim' });

/** Both directions. Returns what does not agree, each as one line of text; nothing when the two say the same. */
export function compareWith(text) {
  const wrong = [];
  const phrases = new Set();
  const seen = { codes: [], steps: [] };
  let section = null;
  for (const line of text.replace(/\r\n/g, '\n').split('\n')) {
    const heading = /^##? (?:(\d+)\. )?(.+)$/.exec(line);
    if (heading) { section = heading[1] ? Number(heading[1]) : null; phrases.add(heading[2].trim()); }
    for (const m of line.matchAll(/"([^"]+)"/g)) phrases.add(m[1]);
    for (const m of line.matchAll(/\*\*([^*]+)\*\*/g)) phrases.add(m[1].replace(/^"|"$/g, '').replace(/:$/, ''));
    if (!line.startsWith('|')) continue;
    const cells = line.split('|').slice(1, -1).map((c) => c.trim());
    for (const c of cells) phrases.add(c);
    if (/^[TDN]\d+$/.test(cells[0])) {
      seen.codes.push(cells[0]);
      if (READ_LINES[cells[0]] !== cells.at(-1)) wrong.push(`${cells[0]}: the code holds ${JSON.stringify(READ_LINES[cells[0]])}, the file ${JSON.stringify(cells.at(-1))}`);
    } else if (/^\d+$/.test(cells[0]) && Object.hasOwn(SECTIONS, section) && cells.length === 5) {
      const name = SECTIONS[section];
      const mine = PLAY_THE_PATTERN.patterns[name].steps[Number(cells[0]) - 1];
      const [heading2, holds, not, from] = cells.slice(1);
      const above = (cell) => { const m = /^as step (\d+) above$/.exec(cell); return m ? PLAY_THE_PATTERN.patterns.pullback_resume.steps[Number(m[1]) - 1] : null; };
      const want = { heading: heading2, holds: above(holds)?.holds ?? holds, not: above(not)?.not ?? not, from };
      seen.steps.push(`${name}/${cells[0]}`);
      for (const k of Object.keys(want)) if (mine?.[k] !== want[k]) wrong.push(`${name} step ${cells[0]} ${k}: the code holds ${JSON.stringify(mine?.[k])}, the file ${JSON.stringify(want[k])}`);
    }
  }
  // every read's code of the file is in the code, and the code holds no other but the ones it lists as its own
  const codes = Object.keys(READ_LINES).filter((c) => !NOT_APPROVED_YET.lines.includes(c));
  if (JSON.stringify([...seen.codes].sort()) !== JSON.stringify([...codes].sort())) wrong.push(`the codes differ: the file has ${seen.codes.join(' ')}, the code ${codes.join(' ')}`);
  const steps = Object.entries(PLAY_THE_PATTERN.patterns).flatMap(([name, p]) => p.steps.map((_, i) => `${name}/${i + 1}`));
  if (JSON.stringify([...seen.steps].sort()) !== JSON.stringify([...steps].sort())) wrong.push(`the steps differ: the file has ${seen.steps.length}, the code ${steps.length}`);

  const texts = [
    ...Object.entries(ANSWER_WORDS).map(([k, v]) => [`the word for ${k}`, v]),
    ...Object.entries(LABELS).map(([k, v]) => [`the label ${k}`, v]),
    ...codes.map((c) => [c, READ_LINES[c]]),
    ['the opening words a same-day breakout is added after', SAME_DAY_BREAKOUT.after], ['the same-day breakout words', SAME_DAY_BREAKOUT.add.trim()],
    ['the same-day breakout words, Part 2', PLAY_THE_PATTERN.sameDayBreakout],
    ...Object.entries(PLAY_THE_PATTERN.shared).map(([k, v]) => [`the shared line ${k}`, v]),
    ...Object.entries(PLAY_THE_PATTERN.patterns).flatMap(([name, p]) => [
      [`${name}'s title`, p.title], ...(p.noTarget === null ? [] : [[`${name}'s line with no target`, p.noTarget]]),
      ...p.steps.flatMap((s, i) => ['heading', 'holds', 'not', 'from'].map((k) => [`${name} step ${i + 1} ${k}`, s[k]])),
    ]),
  ];
  for (const [what, value] of texts) if (!phrases.has(value)) wrong.push(`${what} is not in the file: ${JSON.stringify(value)}`);
  return { wrong, compared: { codes: seen.codes.length, steps: seen.steps.length, texts: texts.length } };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replaceAll('\\', '/').split('/').at(-1))) {
  const file = process.argv[2];
  if (!file) { console.error('usage: linesFile.mjs <the lines file>'); process.exit(2); }
  const bytes = readFileSync(file);
  const { wrong, compared } = compareWith(bytes.toString('utf8'));
  console.log(`the lines file: ${bytes.length} bytes, SHA-256 ${createHash('sha256').update(bytes).digest('hex')}`);
  console.log(`compared: ${compared.codes} read lines and ${compared.steps} steps from the file; ${compared.texts} texts from the code`);
  for (const w of wrong) console.log(`DIFFERS  ${w}`);
  console.log(wrong.length === 0 ? 'the same, letter for letter' : `${wrong.length} differences`);
  process.exit(wrong.length === 0 ? 0 : 1);
}
