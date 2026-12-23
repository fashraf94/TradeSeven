// scripts/experiments/archetype-read-practice/linesFile.test.js
//
// Beta task 6.5 — THE LINES, LETTER FOR LETTER (rule 5). The founder's lines file, as attached to the build prompt on
// 22 Dec 2026, is kept at docs/ARCHETYPE_READ_FIXED_LINES_TF_AND_DIVERSIFIER_V1_DEC22_2026.md, byte for byte. This holds
// api/_utils/archetypeRead/lines.js to it in both directions on every run, and shows the comparison finds a changed
// letter, a missing row and an added one. When the founder approves a new line, the file and the constants change
// together, and this row is what says they did.

import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compareWith } from './linesFile.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
// a checkout may write the file's line ends as CR LF: the attached file has none, and it is compared as it was attached
const TEXT = readFileSync(join(HERE, '..', '..', '..', 'docs', 'ARCHETYPE_READ_FIXED_LINES_TF_AND_DIVERSIFIER_V1_DEC22_2026.md'), 'utf8').replace(/\r\n/g, '\n');

/** The file with one of its lines changed: the first line of `section` (null: any) that `starts` so. */
function withLine(starts, change, section = null) {
  let at = null;
  let found = false;
  const lines = TEXT.split('\n').map((line) => {
    const heading = /^##? (?:(\d+)\. )?/.exec(line);
    if (heading) at = heading[1] ? Number(heading[1]) : null;
    if (found || !line.startsWith(starts) || (section !== null && at !== section)) return line;
    found = true;
    return change(line);
  });
  if (!found) throw new Error(`no line starts with ${starts}`);
  return lines.filter((l) => l !== null).join('\n');
}

describe('the lines in code against the founder\'s lines file', () => {
  it('the file kept in docs is the one attached to the build prompt', () => {
    expect([Buffer.byteLength(TEXT, 'utf8'), createHash('sha256').update(TEXT, 'utf8').digest('hex')]).toEqual([17170, '92b975c65c2129dd74d14e0b1fc353373a0270ebda8ccba0c42e9127d3881650']);
  });
  it('says the same, letter for letter, in both directions: 18 read lines and 21 steps of the file, 122 texts of the code', () => {
    expect(compareWith(TEXT)).toEqual({ wrong: [], compared: { codes: 18, steps: 21, texts: 122 } });
  });
  it('the same with the line ends a Windows checkout writes', () => {
    expect(compareWith(TEXT.replace(/\n/g, '\r\n')).wrong).toEqual([]);
  });
});

describe('the comparison finds what differs', () => {
  it('one letter of a read line', () => {
    const { wrong } = compareWith(withLine('| T6 |', (l) => l.replace('I do not chase.', 'I do not chase it.')));
    expect(wrong).toHaveLength(2); // the file's line is not the code's, and the code's line is not in the file
    expect(wrong[0]).toMatch(/^T6: the code holds ".*I do not chase\. .*", the file ".*I do not chase it\. .*"$/);
    expect(wrong[1]).toMatch(/^T6 is not in the file: /);
  });
  it('a full stop, a capital, a space', () => {
    for (const change of [(l) => l.replace('strength.', 'strength'), (l) => l.replace('Nothing yet. It', 'Nothing yet. it'), (l) => l.replace('I only', 'I  only')]) {
      expect(compareWith(withLine('| T8 |', change)).wrong[0]).toMatch(/^T8: the code holds /);
    }
  });
  it('a row the file no longer has, and one it has that the code does not', () => {
    expect(compareWith(withLine('| D7 |', () => null)).wrong).toEqual(expect.arrayContaining([expect.stringMatching(/^the codes differ: /), expect.stringMatching(/^D7 is not in the file: /)]));
    const added = compareWith(withLine('| T8 |', (l) => `${l}\n| T10 | nothing yet | A line the code does not hold. |`)).wrong;
    expect(added).toEqual(expect.arrayContaining([expect.stringMatching(/^T10: the code holds undefined, the file "A line the code does not hold\."$/), expect.stringMatching(/^the codes differ: /)]));
  });
  it('one letter of a step of "Play the pattern", in any of its four texts', () => {
    const cell = (n, change) => (l) => { const cells = l.split('|'); cells[n] = change(cells[n]); return cells.join('|'); };
    const longer = (s) => s.replace(/(\S)(\s*)$/, '$1x$2');
    expect(compareWith(withLine('| 4 |', cell(2, longer), 8)).wrong[0]).toMatch(/^breakout step 4 heading: the code holds /);
    expect(compareWith(withLine('| 4 |', cell(3, longer), 8)).wrong[0]).toMatch(/^breakout step 4 holds: the code holds /);
    expect(compareWith(withLine('| 3 |', cell(4, longer), 7)).wrong[0]).toMatch(/^pullback_resume step 3 not: the code holds /);
    expect(compareWith(withLine('| 2 |', cell(5, longer), 9)).wrong[0]).toMatch(/^first_close_above_average step 2 from: the code holds /);
    // a step taken "as step N above" is section 7's: a change there is a change in every pattern that takes it
    const shared = compareWith(withLine('| 1 |', cell(3, longer), 7)).wrong;
    expect(shared.filter((w) => / step 1 holds: the code holds /.test(w)).map((w) => w.split(' ')[0]).sort()).toEqual(expect.arrayContaining(['pullback_resume']));
    expect(compareWith(withLine('| 6 |', () => null, 7)).wrong).toEqual(expect.arrayContaining([expect.stringMatching(/^the steps differ: the file has 20, the code 21$/)]));
  });
  it('a label or an answer\'s word the file no longer says', () => {
    expect(compareWith(TEXT.replaceAll('Look only', 'Look, only')).wrong).toEqual(expect.arrayContaining(['the label lookOnly is not in the file: "Look only"']));
    expect(compareWith(TEXT.replaceAll('No finished cases yet', 'No finished cases')).wrong).toEqual(expect.arrayContaining(['the label noFinishedCases is not in the file: "No finished cases yet"']));
  });
});
