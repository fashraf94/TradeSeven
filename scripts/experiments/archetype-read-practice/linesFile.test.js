// scripts/experiments/archetype-read-practice/linesFile.test.js
//
// Beta task 6.5 — THE LINES, LETTER FOR LETTER (rule 5). The founder's lines file was attached to the build prompt on
// 22 Dec 2026; docs/ARCHETYPE_READ_FIXED_LINES_TF_AND_DIVERSIFIER_V1_DEC22_2026.md is the copy of record. Its version 3 was
// approved on 23 Dec 2026, late evening (its sections 14 and 15 say what changed), and version 4 on 27 Dec 2026 (all of it in
// its section 16). Version 5 (its section 17, 27 Dec 2026) is drafts, not approved. This holds api/_utils/archetypeRead/lines.js to it in both directions on every run, and shows
// the comparison finds a changed letter, a missing row and an added one. When a line changes, the file and the constants change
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

/** Section 10 as version 3 had it, from the end of its first paragraph on: the words this build replaced. */
const V3_SECTION_10 = [
  '',
  '',
  '| # | Heading | Holds | Does not hold yet | From |',
  '|---|---|---|---|---|',
  '| 1 | It dipped under its floor | Today\'s low was {low}, under its 20-session floor ({floor}). | Not today. Its low was {low}, at or above its 20-session floor ({floor}). | `undercut` |',
  '| 2 | It closed back above | It closed at {close}, above the floor ({floor}). | Not today. It closed at {close}, at or under the floor ({floor}). | `reclaim` |',
  '| 3 | On active volume | Volume was {volume_multiple} times its usual. My rule needs at least {volume_floor}. | Not today. Volume was {volume_multiple} times its usual. My rule needs at least {volume_floor}. | `volume_floor` |',
  '| 4 | That sets the stop and the target | Stop {stop}: just under today\'s low. Target {target}: the 20-session average. | Not set. | levels |',
  '',
  'Step 4 with no target: "Stop {stop}: just under today\'s low. No target: it already closed at or above its 20-session average ({average_20})."',
  'This pattern has no waiting state. A night that stops at step 2 or 3 plays that far and then shows line B2 or B3 of the Contrarian\'s lines.',
].join('\n');

describe('the lines in code against the founder\'s lines file', () => {
  it('the file kept in docs is version 5, byte for byte: version 4 as the founder approved it on 27 Dec 2026, not a letter of it moved, and section 17\'s drafts after it', () => {
    const [approved, drafts, ...more] = TEXT.split('\n## 17. Version 5: DRAFTS, not approved (27 Dec 2026)\n');
    expect(more).toEqual([]);
    expect([Buffer.byteLength(approved, 'utf8'), createHash('sha256').update(approved, 'utf8').digest('hex')]).toEqual([24698, 'b05705b56aa2fd9f6032002480adf46f5e6dfc2812b3a0d47cc00d3dc182cea0']);
    expect(drafts).toContain('\nFlash has not approved these words yet. ');
  });
  it('and the whole of it: the lines the founder approved on 23 Dec 2026, the plan thread\'s dated sentence, how the tiles\' two numbers are written, versions 4 and 5, and nothing else', () => {
    expect(TEXT.split(ADDED)).toHaveLength(2);
    expect(TEXT.split(ADDED)[0].split('\n').at(-1)).toMatch(/^1\. Card 5 keeps the step .*\*\*"Not known until you follow this plan\."\*\*$/);
    expect([Buffer.byteLength(TEXT, 'utf8'), createHash('sha256').update(TEXT, 'utf8').digest('hex')]).toEqual([26683, 'b330a7dfadb67b02565a4b99f61e9ce5e5dbfa404efcae237441dfcd37e5696e']);
  });
  it('says the same, letter for letter, in both directions: 26 read lines and 21 steps of the file, 62 texts in their own places, 152 texts of the code', () => {
    const { wrong, compared } = compareWith(TEXT);
    expect({ wrong, compared }).toEqual({ wrong: [], compared: { codes: 26, steps: 21, texts: 152, places: 62 } });
  });
  it('version 3\'s part is what it was, but for the places version 4 moved: section 10\'s table and its line with no target went to section 16, its last sentence is the plan thread\'s of 27 Dec 2026, section 15 points there, and the second label has its new words in section 1 and in Part 2\'s rules', () => {
    expect(TEXT).toContain('This pattern has no waiting state. A night that stops at step 2 or 3 plays that far. The plan page shows the steps; line B2 or B3 is read in the Monitoring panel.\n');
    const [before, version4, ...more] = TEXT.split('\n## 16. Version 4 (approved by Flash as written, 27 Dec 2026)\n');
    expect(more).toEqual([]);
    expect(version4).toContain('\nFlash approved these words after seeing them on the build\'s local page. ');
    const was = before.replace(' The four steps and the line with no target are in section 16.\n\nThis pattern has no waiting state. A night that stops at step 2 or 3 plays that far. The plan page shows the steps; line B2 or B3 is read in the Monitoring panel.', V3_SECTION_10)
      .replace(' (Version 4 gives them this form: section 16.)', '')
      .replace('setups also carry **No results shown yet**.', 'setups also carry **No finished cases yet**.')
      .replace('- Look only, with "No results shown yet" beside', '- Look only, with "No finished cases yet" beside');
    expect([Buffer.byteLength(was, 'utf8'), createHash('sha256').update(was, 'utf8').digest('hex')]).toEqual([21251, '7be0e37b106389da35ab882e8f9bf149704ff15498231d63f669096b9e48839e']);
  });
  it('no text of version 4 but the label stands outside section 16, so a changed word is one edit in the file; the label stands in three places, and the one before it only where section 16 names it', () => {
    const [before] = TEXT.split('\n## 16. ');
    const { VERSION_4 } = CONSTANTS;
    const texts = [...Object.values(VERSION_4.titles), ...Object.values(VERSION_4.lines), VERSION_4.noTarget, ...VERSION_4.steps.slice(0, 3).flatMap((s) => [s.holds, s.not]), VERSION_4.steps[3].holds];
    expect(texts).toHaveLength(16);
    expect(texts.filter((text) => before.includes(text))).toEqual([]);
    // once each; the third step's words when it holds are also the end of its words when it does not
    expect(texts.filter((text) => TEXT.split(text).length - 1 !== texts.filter((other) => other.includes(text)).length)).toEqual([]);
    expect([before.split(VERSION_4.label).length - 1, TEXT.split(VERSION_4.label).length - 1]).toEqual([2, 3]);
    expect([before.split('No finished cases yet').length - 1, TEXT.split('No finished cases yet').length - 1]).toEqual([0, 1]);
  });
  it('no draft of version 5 stands outside section 17 but the opening it replaces, and each stands there once', () => {
    const [before, drafts] = TEXT.split('\n## 17. ');
    const { B1, gap, trend } = CONSTANTS.VERSION_5_DRAFTS;
    const texts = [B1, gap.atTheFloor, gap.underATenth, ...Object.values(trend.words)];
    expect(texts.filter((text) => before.includes(text))).toEqual([]);
    expect(texts.map((text) => drafts.split(text).length - 1)).toEqual([1, 1, 1, 1, 1, 1]);
  });
  it('reads each line\'s answer off the file: sections 2, 3 and 16 give it in a column, section 4 in its heading', () => {
    expect(compareWith(TEXT).answers).toEqual({
      T1: 'Found', T2: 'Found', T3: 'Found', T4: 'Waiting', T5: 'Waiting', T6: 'Waiting', T7: 'Nothing yet', T8: 'Nothing yet', T9: 'Found',
      D1: 'Found', D2: 'Found', D3: 'Nothing yet', D4: 'Waiting', D5: 'Nothing yet', D6: 'Nothing yet', D7: 'Nothing yet', D8: 'Found',
      R1: 'Found', R2: 'Found', R9: 'Found', B1: 'Nothing yet', B2: 'Nothing yet', B3: 'Nothing yet',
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
    const { label } = CONSTANTS.VERSION_4;
    expect(compareWith(TEXT.replaceAll(label, `${label}.`)).wrong).toEqual(expect.arrayContaining([`the label results is not in the file: ${JSON.stringify(label)}`]));
    // the old words back in any one of its three places
    const old = 'No finished cases yet';
    expect(compareWith(TEXT.replace(`carry **${label}**`, `carry **${old}**`)).wrong).toEqual([`the labels, in section 1's order: the code holds ["Look only","${label}"], the file ["Look only","${old}"]`]);
    expect(compareWith(TEXT.replace(`with "${label}" beside`, `with "${old}" beside`)).wrong).toEqual([`the second label, in Part 2's rules: the code holds ["${label}"], the file ["${old}"]`]);
    expect(compareWith(TEXT.replace(`**"${label}"**`, `**"${old}"**`)).wrong).toEqual([`section 16's label: the code holds "${label}", the file "${old}"`]);
  });
  it('one letter of version 4\'s words, in the file\'s section 16 or in the code\'s block, and a text the other does not have', () => {
    const { VERSION_4 } = CONSTANTS;
    const block = (change) => compareWith(TEXT, { ...CONSTANTS, VERSION_4: { ...VERSION_4, ...change } }).wrong;
    expect(block({})).toEqual([]);
    expect(block({ label: 'No results yet' })[0]).toMatch(/^section 16's label: the code holds "No results yet", the file /);
    expect(block({ titles: { ...VERSION_4.titles, failed_breakdown_reclaim: 'Contrarian, Dip and Recover' } })[0]).toMatch(/^section 16's titles: /);
    expect(block({ lines: { ...VERSION_4.lines, B1: VERSION_4.lines.B1.replace('never dipped', 'did not dip') } })[0]).toMatch(/^section 16's lines: /);
    expect(block({ steps: VERSION_4.steps.slice(0, 3) })[0]).toMatch(/^section 16's steps: /);
    expect(block({ noTarget: VERSION_4.steps[3].holds })[0]).toMatch(/^section 16's noTarget: /);
    expect(block({ more: 'A text the file does not have.' })[0]).toMatch(/^section 16's more: the code holds "A text the file does not have\.", the file null$/);
    // in the file: the constants a player reads and the block both say so
    const title = compareWith(TEXT.replace(VERSION_4.titles.first_close_above_average, 'Diversifier, Above Its Average')).wrong;
    expect(title).toEqual(expect.arrayContaining([expect.stringMatching(/^section 16's titles: /), expect.stringMatching(/^first_close_above_average's title: /)]));
    expect(compareWith(withLine('| B2 |', (l) => l.replace('still broken', 'broken'), 16)).wrong).toEqual(expect.arrayContaining([expect.stringMatching(/^B2: the code holds /), expect.stringMatching(/^section 16's lines: /)]));
    expect(compareWith(withLine('| 3 |', (l) => l.replace('Not on {day}.', 'Not today.'), 16)).wrong).toEqual(expect.arrayContaining([expect.stringMatching(/^failed_breakdown_reclaim step 3 not: the code holds /), expect.stringMatching(/^section 16's steps: /)]));
    expect(compareWith(TEXT.replace('as in section 5: {low}, {floor}, {average_20}.', 'as in section 5: {low}, {floor}.')).wrong).toEqual(['{average_20} is in a read\'s line and section 5 gives it no format']);
  });
});

describe('version 5\'s drafts are held to section 17, in both directions', () => {
  const { VERSION_5_DRAFTS: V5 } = CONSTANTS;
  const block = (change) => compareWith(TEXT, { ...CONSTANTS, VERSION_5_DRAFTS: { ...V5, ...change } }).wrong;
  it('one letter of the block, a text the file does not have, and one the block has lost', () => {
    expect(block({})).toEqual([]);
    expect(block({ B1: V5.B1.replace('never dipped', 'did not dip') })).toEqual([expect.stringMatching(/^section 17's B1: the code holds /)]);
    expect(block({ gap: { ...V5.gap, atTheFloor: 'on its {floor} floor' } })).toEqual([expect.stringMatching(/^section 17's gap: /)]);
    expect(block({ trend: { ...V5.trend, words: { ...V5.trend.words, no_trend: 'It is in no trend, dipped under' } } })).toEqual([expect.stringMatching(/^section 17's trend: /)]);
    expect(block({ more: 'A text the file does not have.' })).toEqual([expect.stringMatching(/^section 17's more: the code holds "A text the file does not have\.", the file null$/)]);
    expect(block({ gap: undefined })).toEqual([expect.stringMatching(/^section 17's gap: /)]);
  });
  it('the words a line is made with, when they are not the block\'s: two trends changing places, version 4\'s B1 back in the read', () => {
    const { uptrend, downtrend } = V5.trend.words;
    const swapped = compareWith(TEXT, { ...CONSTANTS, TREND_OPENING: { ...V5.trend, words: { ...V5.trend.words, uptrend: downtrend, downtrend: uptrend } } }).wrong;
    expect(swapped).toEqual([expect.stringMatching(/^the words R1, R2 and R9 open with \(section 17\): /)]);
    const gap = compareWith(TEXT, { ...CONSTANTS, FLOOR_GAP: { ...V5.gap, atTheFloor: V5.gap.underATenth, underATenth: V5.gap.atTheFloor } }).wrong;
    expect(gap).toEqual([expect.stringMatching(/^the words in place of B1's gap \(section 17\): /)]);
    const old = compareWith(TEXT, { ...CONSTANTS, READ_LINES: { ...CONSTANTS.READ_LINES, B1: CONSTANTS.VERSION_4.lines.B1 } }).wrong;
    expect(old).toEqual([expect.stringMatching(/^B1: the code holds /)]);
  });
  it('one letter of the file: the line, each of its other words, each trend, the opening, the format', () => {
    const changed = (was, now) => { expect(TEXT.split(was)).toHaveLength(2); return compareWith(TEXT.replace(was, now)).wrong; };
    expect(changed('**"at its {floor} floor"**', '**"on its {floor} floor"**')).toEqual(expect.arrayContaining([expect.stringMatching(/^section 17's gap: /), expect.stringMatching(/^B1's gap, atTheFloor is not in the file: /)]));
    expect(changed('**"less than 0.1% above', '**"under 0.1% above')).toEqual(expect.arrayContaining([expect.stringMatching(/^section 17's gap: /)]));
    expect(changed('| `no_trend` | It is in no clear trend,', '| `no_trend` | It is in no trend,')).toEqual(expect.arrayContaining([expect.stringMatching(/^section 17's trend: /), expect.stringMatching(/^the words for no_trend is not in the file: /)]));
    expect(changed('not known, or a word that is none of the three | It dipped under |', 'not known, or a word that is none of the three | It fell under |')).toEqual([expect.stringMatching(/^the words with no trend \(section 17\): /)]);
    expect(changed('- B1\'s line: **"Nothing yet. It closed', '- B1\'s line: **"Nothing yet. It ended')).toEqual(expect.arrayContaining([expect.stringMatching(/^B1: the code holds /), expect.stringMatching(/^section 17's B1: /), expect.stringMatching(/^B1 is not in the file: /)]));
    expect(changed('cut and never rounded up, the line supplies the percent sign: ', 'rounded, the line supplies the percent sign: ')).toEqual(['the file no longer says which placeholders are a cut_percent', '{gap} is in a read\'s line and section 5 gives it no format']);
    // section 16's B1 is held to version 4's block and to nothing a player reads
    expect(compareWith(withLine('| B1 |', (l) => l.replace('never dipped', 'did not dip'), 16)).wrong).toEqual([expect.stringMatching(/^section 16's lines: /)]);
    expect(compareWith(TEXT.split('\n## 17. ')[0]).wrong.length).toBeGreaterThan(5);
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
    ['the two labels changing places', { ...CONSTANTS, LABELS: { lookOnly: CONSTANTS.LABELS.results, results: CONSTANTS.LABELS.lookOnly } }, /^the labels, in section 1's order: /],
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
