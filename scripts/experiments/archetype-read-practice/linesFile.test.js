// scripts/experiments/archetype-read-practice/linesFile.test.js
//
// Beta task 6.5 — THE LINES, LETTER FOR LETTER (rule 5). The founder's lines file was attached to the build prompt on
// 22 Dec 2026; docs/ARCHETYPE_READ_FIXED_LINES_TF_AND_DIVERSIFIER_V1_DEC22_2026.md is the copy of record, at version 3
// since the approval of 23 Dec 2026, late evening (its sections 14 and 15 say what changed). This holds
// api/_utils/archetypeRead/lines.js to it in both directions on every run, and shows the comparison finds a changed
// letter, a missing row and an added one. When the founder approves a new line, the file and the constants change
// together, and this row is what says they did.
//
// A text outside a table is held to its own place in the file (the review's finding A-4): the rows at the end hand the
// comparison a copy of the constants with one text standing where another belongs.

import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONSTANTS, compareWith } from './linesFile.mjs';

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

/** A sentence of the plan thread's, under section 12, ruling 1. It changes no line's words. */
const ADDED = '\n   Changed by the plan thread on Dec 23, 2026: the step is judged on a finished form as on a followed plan, because the archetype\'s read makes the join with the player\'s other followed plans for both.';

describe('the lines in code against the founder\'s lines file', () => {
  it('the file kept in docs is version 3, byte for byte: the lines the founder approved on 23 Dec 2026, the plan thread\'s dated sentence, how the tiles\' two numbers are written, and nothing else', () => {
    expect(TEXT.split(ADDED)).toHaveLength(2);
    expect(TEXT.split(ADDED)[0].split('\n').at(-1)).toMatch(/^1\. Card 5 keeps the step .*\*\*"Not known until you follow this plan\."\*\*$/);
    expect([Buffer.byteLength(TEXT, 'utf8'), createHash('sha256').update(TEXT, 'utf8').digest('hex')]).toEqual([21251, '7be0e37b106389da35ab882e8f9bf149704ff15498231d63f669096b9e48839e']);
  });
  it('says the same, letter for letter, in both directions: 20 read lines and 21 steps of the file, 46 texts in their own places, 139 texts of the code', () => {
    const { wrong, compared } = compareWith(TEXT);
    expect({ wrong, compared }).toEqual({ wrong: [], compared: { codes: 20, steps: 21, texts: 139, places: 46 } });
  });
  it('reads each line\'s answer off the file: sections 2 and 3 give it in a column, section 4 in its heading', () => {
    expect(compareWith(TEXT).answers).toEqual({
      T1: 'Found', T2: 'Found', T3: 'Found', T4: 'Waiting', T5: 'Waiting', T6: 'Waiting', T7: 'Nothing yet', T8: 'Nothing yet', T9: 'Found',
      D1: 'Found', D2: 'Found', D3: 'Nothing yet', D4: 'Waiting', D5: 'Nothing yet', D6: 'Nothing yet', D7: 'Nothing yet', D8: 'Found',
      N1: 'Not judged', N2: 'Not judged', N3: 'Not judged',
    });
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
    expect(shared.filter((w) => / step 1 holds: the code holds /.test(w)).map((w) => w.split(' ')[0]).sort()).toEqual(['breakout', 'pullback_resume']);
    // and the code's own step of the pattern that takes it is held to the file's section 7, not to itself (the review's T-8)
    const P = CONSTANTS.PLAY_THE_PATTERN;
    const steps = P.patterns.breakout.steps.map((s, i) => (i === 0 ? { ...s, holds: `${s.holds} Still.` } : i === 4 ? { ...s, not: 'Not yet.' } : s));
    const own = compareWith(TEXT, { ...CONSTANTS, PLAY_THE_PATTERN: { ...P, patterns: { ...P.patterns, breakout: { ...P.patterns.breakout, steps } } } }).wrong;
    expect(own.filter((w) => /^breakout step \d (?:holds|not): the code holds /.test(w)).map((w) => w.split(':')[0])).toEqual(['breakout step 1 holds', 'breakout step 5 not']);
    // a section that points at a step section 7 does not have is a difference, never a pass
    expect(compareWith(TEXT.replace('| 5 | It is not stretched | as step 5 above | as step 5 above |', '| 5 | It is not stretched | as step 9 above | as step 5 above |')).wrong).toEqual(expect.arrayContaining([expect.stringMatching(/^breakout step 5 holds: the code holds ".*", the file undefined$/)]));
    expect(compareWith(withLine('| 6 |', () => null, 7)).wrong).toEqual(expect.arrayContaining([expect.stringMatching(/^the steps differ: the file has 20, the code 21$/)]));
  });
  it('a label or an answer\'s word the file no longer says', () => {
    expect(compareWith(TEXT.replaceAll('Look only', 'Look, only')).wrong).toEqual(expect.arrayContaining(['the label lookOnly is not in the file: "Look only"']));
    expect(compareWith(TEXT.replaceAll('No finished cases yet', 'No finished cases')).wrong).toEqual(expect.arrayContaining(['the label noFinishedCases is not in the file: "No finished cases yet"']));
  });
});

describe('each text outside a table is held to its own place in the file', () => {
  const P = CONSTANTS.PLAY_THE_PATTERN;
  const pattern = (name, change) => ({ ...CONSTANTS, PLAY_THE_PATTERN: { ...P, patterns: { ...P.patterns, [name]: { ...P.patterns[name], ...change } } } });
  const shared = (change) => ({ ...CONSTANTS, PLAY_THE_PATTERN: { ...P, shared: { ...P.shared, ...change } } });

  it('the constants as they are say the same (the rows below start from a copy that agrees)', () => {
    expect(compareWith(TEXT, { ...CONSTANTS }).wrong).toEqual([]);
  });
  // each copy holds only texts the file does say somewhere: before A-4's fix the comparison passed every one of them
  it.each([
    ['one answer\'s word standing for another', { ...CONSTANTS, ANSWER_WORDS: { ...CONSTANTS.ANSWER_WORDS, waiting: 'Nothing yet' } }, /^the answers' words, in section 1's order: /],
    ['the two labels changing places', { ...CONSTANTS, LABELS: { lookOnly: CONSTANTS.LABELS.noFinishedCases, noFinishedCases: CONSTANTS.LABELS.lookOnly } }, /^the labels, in section 1's order: /],
    ['a pattern\'s title standing for another\'s', pattern('breakout', { title: P.patterns.pullback_resume.title }), /^breakout's title: /],
    ['a line with no target dropped', pattern('first_close_above_average', { noTarget: null }), /^first_close_above_average's line with no target: the code holds null, /],
    ['a line with no target given to the pattern that has none', pattern('breakout', { noTarget: P.patterns.pullback_resume.noTarget }), /^breakout's line with no target: /],
    ['one pattern\'s line with no target standing for another\'s', pattern('first_close_above_average', { noTarget: P.patterns.pullback_resume.noTarget }), /^first_close_above_average's line with no target: /],
    ['one shared line standing for another', shared({ notSet: P.shared.afterAStepThatFails }), /^pullback_resume's last step, not set: /],
    ['the two rulings\' lines changing places', shared({ notKnownUntilFollowed: P.shared.splitInWindow, splitInWindow: P.shared.notKnownUntilFollowed }), /^the shared line notKnownUntilFollowed: /],
    ['a price written as a multiple', { ...CONSTANTS, PLACEHOLDER_FORMATS: { ...CONSTANTS.PLACEHOLDER_FORMATS, close: 'times' } }, /^\{close\}'s format: the code holds "times", the file "price"$/],
    ['a multiple written as a price', { ...CONSTANTS, PLACEHOLDER_FORMATS: { ...CONSTANTS.PLACEHOLDER_FORMATS, volume_floor: 'price' } }, /^\{volume_floor\}'s format: /],
    ['the same-day words without their space', { ...CONSTANTS, SAME_DAY_BREAKOUT: { ...CONSTANTS.SAME_DAY_BREAKOUT, add: CONSTANTS.SAME_DAY_BREAKOUT.add.trim() } }, /^the same-day breakout words and the words they are added after \(section 2\): /],
    ['a seventh shared line', shared({ extra: P.shared.notSet }), /^the shared lines differ: /],
    ['two of the shared lines of sections 14 and 15 changing places', shared({ noReadYet: P.shared.notSetNoLevels, notSetNoLevels: P.shared.noReadYet }), /^the shared line noReadYet: /],
    ['the two waiting lines of version 3 changing places', shared({ coverNotKnown: P.shared.levelsRuleNotKnown, levelsRuleNotKnown: P.shared.coverNotKnown }), /^the shared line coverNotKnown: /],
    ['the two tiles\' lines changing places', { ...CONSTANTS, TILE_LINES: { ...CONSTANTS.TILE_LINES, target: CONSTANTS.TILE_LINES.stop, stop: CONSTANTS.TILE_LINES.target } }, /^the tiles' line target: /],
    ['the two lines beside the tiles changing places', { ...CONSTANTS, TILE_LINES: { ...CONSTANTS.TILE_LINES, ratio: CONSTANTS.TILE_LINES.closer, closer: CONSTANTS.TILE_LINES.ratio } }, /^the tiles' line ratio: /],
    ['a fifth line of the tiles', { ...CONSTANTS, TILE_LINES: { ...CONSTANTS.TILE_LINES, extra: 'x' } }, /^the tiles' lines differ: /],
    ['a day written as a price', { ...CONSTANTS, PLACEHOLDER_FORMATS: { ...CONSTANTS.PLACEHOLDER_FORMATS, day: 'price' } }, /^\{day\}'s format: /],
    ['the session before written as something else', { ...CONSTANTS, PLACEHOLDER_FORMATS: { ...CONSTANTS.PLACEHOLDER_FORMATS, prev_day: 'name' } }, /^\{prev_day\}'s format: /],
    ['the size of a distance written with a sign', { ...CONSTANTS, PLACEHOLDER_FORMATS: { ...CONSTANTS.PLACEHOLDER_FORMATS, percent: 'percent' } }, /^\{percent\}'s format: /],
    ['the wording of version 2', { ...CONSTANTS, READ_LINES: { ...CONSTANTS.READ_LINES, N3: 'Not judged tonight. A reading is missing: {why}.' } }, /^N3: the code holds /],
    ['the joined words standing beside the steps', { ...CONSTANTS, PLAY_THE_PATTERN: { ...P, sameDayBreakout: 'and a breakout on the same day' } }, /^the same-day breakout words, Part 2 \(section 8\): /],
    ['two of the reasons changing places', { ...CONSTANTS, NOT_JUDGED_WHY: { ...CONSTANTS.NOT_JUDGED_WHY, a_split_ratio: CONSTANTS.NOT_JUDGED_WHY.a_split_check, a_split_check: CONSTANTS.NOT_JUDGED_WHY.a_split_ratio } }, /^the reasons N3 gives, in section 5's order: /],
    ['a reason dropped', { ...CONSTANTS, NOT_JUDGED_WHY: { a_session_price: CONSTANTS.NOT_JUDGED_WHY.a_session_price } }, /^the reasons N3 gives, in section 5's order: /],
    ['the wording of version 1', { ...CONSTANTS, READ_LINES: { ...CONSTANTS.READ_LINES, D5: CONSTANTS.READ_LINES.D5.replace('at or under', 'under') } }, /^D5: the code holds /],
  ])('planted: %s is found', (_what, constants, first) => {
    const { wrong } = compareWith(TEXT, constants);
    expect(wrong.length).toBeGreaterThan(0);
    expect(wrong.some((w) => first.test(w)), wrong.join(' | ')).toBe(true);
  });
  it('and a change in the file\'s own place is found too: a bullet, a heading, a ruling\'s line, a format', () => {
    expect(compareWith(TEXT.replace('- **Waiting:**', '- **Wait:**')).wrong).toEqual(expect.arrayContaining([expect.stringMatching(/^the answers' words, in section 1's order: /)]));
    expect(compareWith(TEXT.replace('## 8. Trend Follower, Breakout', '## 8. Trend Follower, the Breakout')).wrong).toEqual(expect.arrayContaining([expect.stringMatching(/^breakout's title: /)]));
    expect(compareWith(TEXT.replace('**"Not known until you follow this plan."**', '**"Not known until you follow it."**')).wrong).toEqual(expect.arrayContaining([expect.stringMatching(/^the shared line notKnownUntilFollowed: /)]));
    expect(compareWith(TEXT.replace('{close}, {sma20}, {sma50}, {high20}, {stop}', '{sma20}, {sma50}, {high20}, {stop}')).wrong).toEqual(expect.arrayContaining(['{close} is in a read\'s line and section 5 gives it no format']));
    expect(compareWith(TEXT.replace('Step 6 with no target:', 'Step 5 with no target:')).wrong).toEqual(expect.arrayContaining([expect.stringMatching(/^pullback_resume's line with no target: /)]));
  });
});
