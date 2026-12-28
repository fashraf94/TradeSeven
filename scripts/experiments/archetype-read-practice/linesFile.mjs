#!/usr/bin/env node
// scripts/experiments/archetype-read-practice/linesFile.mjs
//
// Beta task 6.5 — THE LINES, LETTER FOR LETTER. The founder's lines file was attached to the build prompt; a copy is kept
// in docs/, byte for byte but for one dated sentence of the plan thread's (linesFile.test.js holds both). This compares
// api/_utils/archetypeRead/lines.js with it in both directions and prints the file's SHA-256, which the build record
// keeps. It reads the two files and writes nothing.
//
//   node scripts/experiments/archetype-read-practice/linesFile.mjs <the lines file>
//
// FROM THE FILE TO THE CODE: every row of its tables. A read's row (sections 2 to 4, and the Contrarian's in 16) is its code
// and its line; a step's row (sections 7 to 9, and the Contrarian's in 16) is its number, heading, two lines and source. "as
// step N above" is section 7's step N.
//
// EACH TEXT OUTSIDE A TABLE, IN ITS OWN PLACE (the review's finding A-4: "somewhere in the file" let one text stand for
// another). The answers' words are section 1's four bullets, in order; the two labels are the two bold phrases of section 1's
// last paragraph, in order, and the second is section 16's label and Part 2's rules' too; the same-day breakout words
// are the two quoted phrases under section 2's table, and Part 2's the one in section 8's "Which trend pattern plays"; a
// pattern's title is its section's heading, but the two section 16 gives in its place; its line with no target is its
// section's "Step N with no target", N its last step, and a pattern with none has no such line; the shared lines are the
// bold quoted line of the three rules, of section 12's rulings 1 and 3, of section 14's bullet and of section 15's three, and
// "Not set." is the last step's cell of every pattern; the two tiles' four lines are section 15's bullets; the reasons {why}
// takes are section 5's numbered list, in order; a placeholder's format is the one sections 5, 11, 15 and 16 give it.
//
// VERSION 4'S WORDS (section 16) are one block of the code, VERSION_4. Each of its texts is held to section 16 alone: a text of
// the block that section does not have, or one of that section the block does not hold, is a difference.
//
// VERSION 5'S WORDS (section 17, drafts) are one block too, VERSION_5_DRAFTS, held to section 17 the same way. Its B1 is the line a
// player reads, so READ_LINES.B1 is held to section 17 and section 16's B1 to VERSION_4 alone, as the approved line it stands in place of.
//
// FROM THE CODE TO THE FILE: every text of lines.js is in the file as a table cell, a quoted or a bold phrase or a
// heading, but the texts lines.js itself lists as not in the file (NOT_APPROVED_YET) and its own notes on formats.

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import * as LINES from '../../../api/_utils/archetypeRead/lines.js';

/** The constants this compares, for a test that hands in a copy with one text changed. */
export const CONSTANTS = LINES;

/** The section of version 4's words. */
const VERSION_4_SECTION = 16;
/** The section of version 5's drafts. */
const VERSION_5_SECTION = 17;
/** The pattern each section with a table of steps is about: the Contrarian's (section 10's pattern) is in section 16. */
const SECTIONS = Object.freeze({ 7: 'pullback_resume', 8: 'breakout', 9: 'first_close_above_average', [VERSION_4_SECTION]: 'failed_breakdown_reclaim' });
/** The pattern each section's own heading is about. */
const HEADINGS = Object.freeze({ 7: 'pullback_resume', 8: 'breakout', 9: 'first_close_above_average', 10: 'failed_breakdown_reclaim' });
const namesIn = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
const quotedIn = (s) => [...s.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
const boldIn = (s) => [...s.matchAll(/\*\*([^*]+)\*\*/g)].map((m) => m[1].replace(/^"|"$/g, '').replace(/:$/, ''));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Section 15's bullets of version 3, each by the words it opens with: a shared line, or a tile's. */
const SECTION_15 = Object.freeze({
  shared: Object.freeze({
    notSetNoLevels: 'The last step for T9 and D8', coverNotKnown: 'The sector step when another plan\'s sector could not be read',
    levelsRuleNotKnown: 'The last step when the row was made by another levels rule',
  }),
  tiles: Object.freeze({ target: 'Under the Target tile', stop: 'Under the Stop tile', ratio: 'Beside the tiles', closer: 'Beside the tiles, when the stored ratio is under 1' }),
});

/** The lines file read once: its tables' rows, and each text outside a table by the place it stands in. */
function placesOf(text) {
  const file = {
    phrases: new Set(), rows: [], stepRows: [], answerWords: [], answers: {}, labels: null, sameDay: null, sameDayPart2: null,
    titles: {}, noTarget: {}, lastNot: {}, shared: {}, tiles: {}, formats: {}, reasons: [],
    // section 16's own: its two titles by pattern, its label, and its tables' texts; and the label Part 2's rules name
    version4: { titles: {}, label: null, lines: {}, steps: [], noTarget: null }, labelPart2: null,
    // section 17's own: B1, what stands in place of its gap on two nights, and how the found lines open by the row's trend.
    // `trendNotKnown`: the words its last row gives, which are section 16's own opening
    version5: { B1: null, gap: { inPlaceOf: null, atTheFloor: null, underATenth: null }, trend: { inPlaceOf: null, words: {} } }, trendNotKnown: null,
  };
  let section = null;
  let title = null;
  for (const line of text.replace(/\r\n/g, '\n').split('\n')) {
    const heading = /^##? (?:(\d+)\. )?(.+)$/.exec(line);
    if (heading) {
      section = heading[1] ? Number(heading[1]) : null;
      title = heading[2].trim();
      file.phrases.add(title);
      if (Object.hasOwn(HEADINGS, section)) file.titles[HEADINGS[section]] = title;
    }
    for (const q of quotedIn(line)) file.phrases.add(q);
    for (const b of boldIn(line)) file.phrases.add(b);

    if (section === VERSION_4_SECTION) {
      const titled = /^- The title of section (\d+)'s pattern, in place of its heading: \*\*"([^"]+)"\*\*$/.exec(line);
      if (titled && Object.hasOwn(HEADINGS, titled[1])) file.titles[HEADINGS[titled[1]]] = file.version4.titles[HEADINGS[titled[1]]] = titled[2];
      const label = /^- The label beside .+, in place of "[^"]+": \*\*"([^"]+)"\*\*$/.exec(line);
      if (label) file.version4.label = label[1];
      const price = /^\*\*Placeholders\.\*\* Prices with a dollar sign and two decimals, as in section 5: ([^.]+)\. /.exec(line);
      if (price) file.formats.price = [...(file.formats.price ?? []), ...namesIn(price[1])];
    }
    if (section === VERSION_5_SECTION) {
      const { gap, trend } = file.version5;
      const b1 = /^- B1's line: \*\*"([^"]+)"\*\*$/.exec(line);
      const at = /^- Two nights say other words in place of "([^"]+)"\. When the close is exactly the floor: \*\*"([^"]+)"\*\*$/.exec(line);
      const under = /^- When the close is above the floor and the percent, once cut, would print 0\.0: \*\*"([^"]+)"\*\*$/.exec(line);
      const opening = /^\*\*The trend a setup was found in \(R1, R2 and R9\)\.\*\* The words below stand in place of "([^"]+)"\. /.exec(line);
      const word = /^\| `(\w+)` \| ([^|]+) \|$/.exec(line);
      const none = /^\| not known, or a word that is none of the three \| ([^|]+) \|$/.exec(line);
      const cutPercent = /^\{(\w+)\} is a bare number with one decimal, cut and never rounded up, the line supplies the percent sign: /.exec(line);
      if (b1) file.version5.B1 = b1[1];
      if (at) [gap.inPlaceOf, gap.atTheFloor] = [at[1], at[2]];
      if (under) gap.underATenth = under[1];
      if (opening) trend.inPlaceOf = opening[1];
      if (word) trend.words[word[1]] = word[2];
      if (none) file.trendNotKnown = none[1];
      if (cutPercent) file.formats.cut_percent = [cutPercent[1]];
    }
    if (section === 1 && line.startsWith('- **')) file.answerWords.push(boldIn(line)[0]);
    if (section === 1 && line.startsWith('Every line is written by code.')) file.labels = boldIn(line);
    if (line.startsWith('- Look only, with ')) file.labelPart2 = quotedIn(line);
    if (section === 2 && line.startsWith('When both patterns hold on one night')) file.sameDay = quotedIn(line);
    if (section === 8 && line.startsWith('**Which trend pattern plays:**')) file.sameDayPart2 = quotedIn(line);
    const noTarget = Object.hasOwn(SECTIONS, section) ? /^Step (\d+) with no target: "(.+)"$/.exec(line) : null;
    if (noTarget) file.noTarget[SECTIONS[section]] = { step: Number(noTarget[1]), text: noTarget[2] };
    if (noTarget && section === VERSION_4_SECTION) file.version4.noTarget = noTarget[2];
    const after = /It shows one shared line: \*\*"([^"]+)"\*\*/.exec(line);
    if (after) file.shared.afterAStepThatFails = after[1];
    const followed = section === 12 ? /^1\. .*Its line then: \*\*"([^"]+)"\*\*$/.exec(line) : null;
    if (followed) file.shared.notKnownUntilFollowed = followed[1];
    const split = section === 12 ? /^3\. .*the step's line is: \*\*"([^"]+)"\*\*$/.exec(line) : null;
    if (split) file.shared.splitInWindow = split[1];
    const noRead = section === 14 ? /^ {2}- A stock with no read yet, .*: \*\*"([^"]+)"\*\*$/.exec(line) : null;
    if (noRead) file.shared.noReadYet = noRead[1];
    const bullet = section === 15 ? /^ {2}- ([^:]+): \*\*"([^"]+)"\*\*$/.exec(line) : null;
    if (bullet) for (const kind of ['shared', 'tiles']) for (const [k, opens] of Object.entries(SECTION_15[kind])) if (bullet[1] === opens) file[kind][k] = bullet[2];
    const listed = section === 5 ? /^\d+\. "([^"]+)"$/.exec(line) : null;
    if (listed) file.reasons.push(listed[1]);
    if (section === 5) {
      const price = /^Prices with a dollar sign and two decimals: ([^.]+)\. /.exec(line);
      const times = /Bare numbers with one decimal, the sentence supplies "times": ([^(]+)\(/.exec(line);
      const name = /\{(\w+)\} is the sector's display name\./.exec(line);
      const reason = /\{(\w+)\} is a short plain reason from a fixed list\./.exec(line);
      if (price) file.formats.price = namesIn(price[1]);
      if (times) file.formats.times = namesIn(times[1]);
      if (name) file.formats.name = [name[1]];
      if (reason) file.formats.reason = [reason[1]];
      const day = /Days as the page writes them, "Mon Dec 21": \{(\w+)\}, the night the line speaks of\./.exec(line);
      if (day) file.formats.day = [day[1]];
    }
    const days = section === 11 ? /Days written the same way as \{day\}: \{(\w+)\}, the session before it, and \{(\w+)\}\./.exec(line) : null;
    if (days) file.formats.day = [...(file.formats.day ?? []), days[1], days[2]];
    const size = section === 15 ? /\{(\w+)\} is a bare number with one decimal, the line supplies the percent sign\./.exec(line) : null;
    if (size) file.formats.size = [size[1]];
    const cut = section === 15 ? /\{(\w+)\} is a bare number with one decimal, cut and never rounded up\./.exec(line) : null;
    if (cut) file.formats.times = [...(file.formats.times ?? []), cut[1]];
    const percent = section === 11 ? /(\{\w+\}(?: and \{\w+\})*) \(percents with a sign\)/.exec(line) : null;
    if (percent) file.formats.percent = namesIn(percent[1]);

    if (!line.startsWith('|')) continue;
    const cells = line.split('|').slice(1, -1).map((c) => c.trim());
    for (const c of cells) file.phrases.add(c);
    if (/^[TDNRB]\d+$/.test(cells[0])) {
      file.rows.push({ code: cells[0], line: cells.at(-1) });
      if (section === VERSION_4_SECTION) file.version4.lines[cells[0]] = cells.at(-1);
      // sections 2, 3 and 16 give each line its answer; section 4's three are the answer its heading opens with
      file.answers[cells[0]] = cells.length === 4 ? cells[2] : title.split(',')[0];
    } else if (/^\d+$/.test(cells[0]) && Object.hasOwn(SECTIONS, section) && cells.length === 5) {
      const [heading2, holds, not, from] = cells.slice(1);
      file.stepRows.push({ name: SECTIONS[section], step: Number(cells[0]), heading: heading2, holds, not, from });
      if (section === VERSION_4_SECTION) file.version4.steps.push({ heading: heading2, holds, not, from });
      file.lastNot[SECTIONS[section]] = not;
    }
  }
  return file;
}

/**
 * Both directions. Returns what does not agree, each as one line of text; nothing when the two say the same.
 * @param {string} text   the lines file
 * @param {object} [lines]  the constants to hold to it: api/_utils/archetypeRead/lines.js, unless a test hands in a copy
 */
export function compareWith(text, lines = LINES) {
  const { ANSWER_WORDS, VERSION_4, VERSION_5_DRAFTS, FLOOR_GAP, LABELS, NOT_APPROVED_YET, NOT_JUDGED_WHY, PLACEHOLDER_FORMATS, PLAY_THE_PATTERN, READ_LINES, SAME_DAY_BREAKOUT, TILE_LINES, TREND_OPENING } = lines;
  const file = placesOf(text);
  const wrong = [];
  let places = 0;
  /** One text of the code against the place the file gives it. */
  const place = (what, mine, theirs) => {
    places += 1;
    if (!same(mine, theirs)) wrong.push(`${what}: the code holds ${JSON.stringify(mine)}, the file ${JSON.stringify(theirs ?? null)}`);
  };

  // ── from the file to the code: every row of its tables ──
  for (const row of file.rows) {
    // section 17's B1 is the one a player reads; section 16's is held to VERSION_4 below
    const line = row.code === 'B1' ? file.version5.B1 : row.line;
    if (READ_LINES[row.code] !== line) wrong.push(`${row.code}: the code holds ${JSON.stringify(READ_LINES[row.code])}, the file ${JSON.stringify(line)}`);
  }
  // "as step N above" is the file's own section 7, step N: the code's step is held to the file's words, never to itself
  const above = (cell, k) => { const m = /^as step (\d+) above$/.exec(cell); return m ? file.stepRows.find((r) => r.name === SECTIONS[7] && r.step === Number(m[1]))?.[k] : cell; };
  for (const row of file.stepRows) {
    const mine = PLAY_THE_PATTERN.patterns[row.name].steps[row.step - 1];
    const want = { heading: row.heading, holds: above(row.holds, 'holds'), not: above(row.not, 'not'), from: row.from };
    for (const k of Object.keys(want)) if (mine?.[k] !== want[k]) wrong.push(`${row.name} step ${row.step} ${k}: the code holds ${JSON.stringify(mine?.[k])}, the file ${JSON.stringify(want[k])}`);
  }
  // every read's code of the file is in the code, and the code holds no other but the ones it lists as its own
  const seen = { codes: file.rows.map((r) => r.code), steps: file.stepRows.map((r) => `${r.name}/${r.step}`) };
  const codes = Object.keys(READ_LINES).filter((c) => !NOT_APPROVED_YET.lines.includes(c));
  if (!same([...seen.codes].sort(), [...codes].sort())) wrong.push(`the codes differ: the file has ${seen.codes.join(' ')}, the code ${codes.join(' ')}`);
  const steps = Object.entries(PLAY_THE_PATTERN.patterns).flatMap(([name, p]) => p.steps.map((_, i) => `${name}/${i + 1}`));
  if (!same([...seen.steps].sort(), [...steps].sort())) wrong.push(`the steps differ: the file has ${seen.steps.length}, the code ${steps.length}`);

  // ── each text outside a table, in its own place ──
  place('the answers\' words, in section 1\'s order', [ANSWER_WORDS.found, ANSWER_WORDS.waiting, ANSWER_WORDS.nothing_yet, ANSWER_WORDS.not_judged], file.answerWords);
  if (!same(Object.keys(ANSWER_WORDS).sort(), ['found', 'not_judged', 'nothing_yet', 'waiting'])) wrong.push(`the answers with a word differ: the code has ${Object.keys(ANSWER_WORDS).join(' ')}`);
  for (const [code, word] of Object.entries(file.answers)) if (!Object.values(ANSWER_WORDS).includes(word)) wrong.push(`${code}: the file gives it the answer ${JSON.stringify(word)}, which is no word of the code`);
  place('the labels, in section 1\'s order', [LABELS.lookOnly, LABELS.results], file.labels);
  place('the second label, in Part 2\'s rules', [LABELS.results], file.labelPart2);
  if (Object.keys(LABELS).length !== 2) wrong.push(`the labels differ: the code has ${Object.keys(LABELS).join(' ')}`);
  // version 4's words, all of them and nothing else, are section 16's own
  for (const k of new Set([...Object.keys(file.version4), ...Object.keys(VERSION_4)])) place(`section 16's ${k}`, VERSION_4[k], file.version4[k]);
  // and version 5's are section 17's: the block, and the two exports a line is made with
  for (const k of new Set([...Object.keys(file.version5), ...Object.keys(VERSION_5_DRAFTS)])) place(`section 17's ${k}`, VERSION_5_DRAFTS[k], file.version5[k]);
  place('the words in place of B1\'s gap (section 17)', FLOOR_GAP, file.version5.gap);
  place('the words R1, R2 and R9 open with (section 17)', TREND_OPENING, file.version5.trend);
  place('the words with no trend (section 17)', TREND_OPENING.inPlaceOf, file.trendNotKnown);
  place('the same-day breakout words and the words they are added after (section 2)', [SAME_DAY_BREAKOUT.add, SAME_DAY_BREAKOUT.after], file.sameDay && [` ${file.sameDay[0]}`, ...file.sameDay.slice(1)]);
  place('the same-day breakout words, Part 2 (section 8)', [PLAY_THE_PATTERN.sameDayBreakout], file.sameDayPart2);
  for (const [name, p] of Object.entries(PLAY_THE_PATTERN.patterns)) {
    place(`${name}'s title`, p.title, file.titles[name]);
    place(`${name}'s line with no target`, p.noTarget === null ? null : { step: p.steps.length, text: p.noTarget }, file.noTarget[name] ?? null);
    place(`${name}'s last step, not set`, PLAY_THE_PATTERN.shared.notSet, file.lastNot[name]);
  }
  const shared = ['afterAStepThatFails', 'coverNotKnown', 'levelsRuleNotKnown', 'noReadYet', 'notKnownUntilFollowed', 'notSetNoLevels', 'splitInWindow'];
  for (const k of shared) place(`the shared line ${k}`, PLAY_THE_PATTERN.shared[k], file.shared[k]);
  if (!same(Object.keys(PLAY_THE_PATTERN.shared).sort(), [...shared, 'notSet'].sort())) wrong.push(`the shared lines differ: the code has ${Object.keys(PLAY_THE_PATTERN.shared).join(' ')}`);
  const tiles = Object.keys(SECTION_15.tiles);
  for (const k of tiles) place(`the tiles' line ${k}`, TILE_LINES[k], file.tiles[k]);
  if (!same(Object.keys(TILE_LINES).sort(), [...tiles].sort())) wrong.push(`the tiles' lines differ: the code has ${Object.keys(TILE_LINES).join(' ')}`);
  const reasons = Object.entries(NOT_JUDGED_WHY).filter(([k]) => !NOT_APPROVED_YET.why.includes(k));
  place('the reasons N3 gives, in section 5\'s order', reasons.map(([, v]) => v), file.reasons);
  // a placeholder's format: the one sections 5, 11, 15, 16 and 17 give it, and every placeholder a read's line uses has one there
  for (const format of ['price', 'times', 'name', 'reason', 'percent', 'day', 'size', 'cut_percent']) {
    if (!Array.isArray(file.formats[format]) || file.formats[format].length === 0) { wrong.push(`the file no longer says which placeholders are a ${format}`); continue; }
    for (const name of file.formats[format]) place(`{${name}}'s format`, PLACEHOLDER_FORMATS[name], format);
  }
  const given = Object.values(file.formats).flat();
  for (const name of new Set(Object.values(READ_LINES).flatMap(namesIn))) if (!given.includes(name)) wrong.push(`{${name}} is in a read's line and section 5 gives it no format`);

  // ── from the code to the file: every text is in the file ──
  const texts = [
    ...Object.entries(ANSWER_WORDS).map(([k, v]) => [`the word for ${k}`, v]),
    ...Object.entries(LABELS).map(([k, v]) => [`the label ${k}`, v]),
    ...codes.map((c) => [c, READ_LINES[c]]),
    ...reasons.map(([k, v]) => [`the reason ${k}`, v]),
    ['the opening words a same-day breakout is added after', SAME_DAY_BREAKOUT.after], ['the same-day breakout words', SAME_DAY_BREAKOUT.add.trim()],
    ['the same-day breakout words, Part 2', PLAY_THE_PATTERN.sameDayBreakout],
    ...Object.entries(PLAY_THE_PATTERN.shared).map(([k, v]) => [`the shared line ${k}`, v]),
    ...Object.entries(TILE_LINES).map(([k, v]) => [`the tiles' line ${k}`, v]),
    ...Object.entries(FLOOR_GAP).map(([k, v]) => [`B1's gap, ${k}`, v]),
    ['what a trend\'s words stand in place of', TREND_OPENING.inPlaceOf], ...Object.entries(TREND_OPENING.words).map(([k, v]) => [`the words for ${k}`, v]),
    ...Object.entries(PLAY_THE_PATTERN.patterns).flatMap(([name, p]) => [
      [`${name}'s title`, p.title], ...(p.noTarget === null ? [] : [[`${name}'s line with no target`, p.noTarget]]),
      ...p.steps.flatMap((s, i) => ['heading', 'holds', 'not', 'from'].map((k) => [`${name} step ${i + 1} ${k}`, s[k]])),
    ]),
  ];
  for (const [what, value] of texts) if (!file.phrases.has(value)) wrong.push(`${what} is not in the file: ${JSON.stringify(value)}`);
  return { wrong, compared: { codes: seen.codes.length, steps: seen.steps.length, texts: texts.length, places }, answers: file.answers };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replaceAll('\\', '/').split('/').at(-1))) {
  const file = process.argv[2];
  if (!file) { console.error('usage: linesFile.mjs <the lines file>'); process.exit(2); }
  const bytes = readFileSync(file);
  const { wrong, compared } = compareWith(bytes.toString('utf8'));
  console.log(`the lines file: ${bytes.length} bytes, SHA-256 ${createHash('sha256').update(bytes).digest('hex')}`);
  console.log(`compared: ${compared.codes} read lines and ${compared.steps} steps from the file; ${compared.places} texts in their own places; ${compared.texts} texts from the code`);
  for (const w of wrong) console.log(`DIFFERS  ${w}`);
  console.log(wrong.length === 0 ? 'the same, letter for letter' : `${wrong.length} differences`);
  process.exit(wrong.length === 0 ? 0 : 1);
}
