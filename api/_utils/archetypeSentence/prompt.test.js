// api/_utils/archetypeSentence/prompt.test.js
//
// Beta task 6.1, session 1 — what the model is asked with: the fixed system words, the two "what it weighs" texts
// and the four requirements they must meet, the lines only the Trend Follower's prompt holds, the answer's shape, and the
// version of all of it.

import { createHash } from 'node:crypto';
import { describe, it, expect } from 'vitest';
import { checkAnswer, expectedOf } from './checks.js';
import { CHECK_IDS, CODES, CODE_NAMES, DV1_FAMILY, EXAMINED_FAMILIES, SENTENCE_ASK_WORDS, SENTENCE_MAX_CHARS, SENTENCE_MAX_WORDS, TF1_FAMILY } from './model.js';
import { packetOf } from './packet.js';
import { HOW_IT_ENDS, PROMPT_NAME, SYSTEM_LINES, WHAT_IT_WEIGHS, promptVersionOf, schemaOf, systemOf, userOf, whatItWeighsOf } from './prompt.js';
import { READ_LINES } from './source.js';
import { BANNED_WORDS, CONCLUSION_WORDS, RELATIVE_DAY_WORDS, bannedIn, conclusionIn, relativeDaysIn } from './words.js';
import { NAMES, PLAN_NO_CHECK, familyOf, inputFor } from './__fixtures__/rows.js';

const FAMILIES = [TF1_FAMILY, DV1_FAMILY];
const textOf = (family) => WHAT_IT_WEIGHS.texts[family];
/** The lines that stand after a family's text: the Trend Follower's own (30 Dec 2026), and none for the Diversifier. */
const afterOf = (family) => (family === TF1_FAMILY ? HOW_IT_ENDS[TF1_FAMILY] : []);
/** Every packet of a family the fixtures can build, with and without a next check, covered and not. */
const packetsOf = (family) => NAMES.filter((name) => familyOf(name) === family).flatMap((name) => [
  packetOf(inputFor(name)).packet,
  packetOf(inputFor(name, { plan: PLAN_NO_CHECK })).packet,
  ...(family === DV1_FAMILY ? [packetOf(inputFor(name, { covered: true })).packet] : []),
]);
/** Every path a value stands at, objects and leaves alike: "readings", "readings.close", "readings.close.text". */
function pathsIn(v, path = '') {
  if (v === null || typeof v !== 'object' || Array.isArray(v)) return path === '' ? [] : [path];
  return [...(path === '' ? [] : [path]), ...Object.entries(v).flatMap(([k, x]) => pathsIn(x, path === '' ? k : `${path}.${k}`))];
}
const backticked = (text) => [...text.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
/**
 * A text's words, in small letters. A WORD JOINED BY A HYPHEN IS ONE WORD ("50-day"), since session 2: the Diversifier's
 * text as the plan thread wrote it holds "its 50-day average", a reading's own name, which is three words and which
 * code's lines hold too. Counted with the hyphen as a break it was four in a row, and the measure below turned red.
 */
const wordsOf = (text) => (text.toLowerCase().match(/[\p{L}\p{N}'-]+/gu) ?? []);
/** The one fixed line that names code's own names, to say they are never written: its three examples are values, not fields. */
const CODE_NAMES_LINE = '- Never write a key, an id or a line\'s code from the packet (`sma20`, `regime_stack`, `T1`): they are code\'s names, not words.';
const runsOf = (text, n) => { const w = wordsOf(text); return Array.from({ length: Math.max(0, w.length - n + 1) }, (_, i) => w.slice(i, i + n).join(' ')); };

describe('the system words', () => {
  it('a family\'s whole words are the fixed lines, then its own text, then the lines only it has, one line each', () => {
    for (const family of FAMILIES) {
      expect(systemOf(family)).toBe([...SYSTEM_LINES, ...textOf(family), ...afterOf(family)].join('\n'));
      for (const line of [...SYSTEM_LINES, ...textOf(family), ...afterOf(family)]) expect(/[\n\r\t]/.test(line), line).toBe(false);
    }
    expect([Object.isFrozen(SYSTEM_LINES), Object.isFrozen(WHAT_IT_WEIGHS), Object.isFrozen(WHAT_IT_WEIGHS.texts), Object.isFrozen(textOf(TF1_FAMILY))]).toEqual([true, true, true, true]);
  });
  it('they explain every top field of a packet, and name no field a packet does not hold', () => {
    for (const family of FAMILIES) {
      const packets = packetsOf(family);
      const tops = [...new Set(packets.flatMap((p) => Object.keys(p)))];
      expect(tops.sort()).toEqual([...(family === DV1_FAMILY ? ['cover'] : []), 'closeAgainst', 'family', 'levels', 'night', 'packet', 'plan', 'read', 'readings'].sort());
      for (const top of tops) expect(SYSTEM_LINES.some((line) => line.startsWith('- ') && line.split(':')[0].includes(`\`${top}\``)), top).toBe(true);
    }
    // every word in backticks is a field of the packet or of the answer, by its last name or its whole path. The same
    // words go to both families, so a field counts when either family's packets hold it (`cover` is the Diversifier's)
    const ofTheAnswer = ['answer', 'reason', 'notKnown', 'sentence', 'end'];
    /** A family's packets hold the word: as a whole path, or as the last name of one. */
    const holders = FAMILIES.map((family) => {
      const paths = new Set(packetsOf(family).flatMap((p) => pathsIn(p)));
      const lastNames = new Set([...paths].map((path) => path.split('.').at(-1)));
      return (word) => paths.has(word) || lastNames.has(word);
    });
    // the line on code's own names is read by its own test below: its examples are a key, an id and a line's code
    expect(SYSTEM_LINES.filter((line) => line === CODE_NAMES_LINE)).toHaveLength(1);
    const named = SYSTEM_LINES.filter((line) => line !== CODE_NAMES_LINE).flatMap(backticked);
    expect(named.length).toBeGreaterThan(30);
    expect(named.filter((word) => !ofTheAnswer.includes(word) && !holders.some((holds) => holds(word)))).toEqual([]);
    // the one field only one family's packets hold
    expect([...new Set(named.filter((word) => !ofTheAnswer.includes(word) && !holders.every((holds) => holds(word))))]).toEqual(['cover', 'sectorCovered']);
    // the measure bites: a field of the sheet, planted, is found
    expect(holders.some((holds) => holds('health'))).toBe(false);
  });
  it('`levels` is null exactly when code\'s answer is not "found", as the words say', () => {
    expect(SYSTEM_LINES.join('\n')).toContain('It is null unless `read.answer` is found.');
    const packets = FAMILIES.flatMap((family) => packetsOf(family));
    expect(packets.length).toBeGreaterThan(40);
    for (const p of packets) expect(p.levels === null, `${p.read.code}`).toBe(p.read.answer !== 'found');
    // both kinds are there, and a setup the plans already cover is one of the nulls (its line says the setup was there)
    expect([...new Set(packets.filter((p) => p.levels === null).map((p) => p.read.answer))].sort()).toEqual(['nothing_yet', 'waiting']);
    expect(packets.some((p) => p.read.code === 'D3' && p.levels === null)).toBe(true);
  });
  it('THE ASKED LENGTH IS LOWER THAN THE HELD ONE (28 Dec 2026): the words and the shape ask for 22, the check holds 30, and nothing the model reads names 30', () => {
    expect([SENTENCE_ASK_WORDS, SENTENCE_MAX_WORDS, SENTENCE_MAX_CHARS]).toEqual([22, 30, 240]);
    expect(SYSTEM_LINES.filter((line) => line.includes('22'))).toEqual(['- `sentence`: ONE sentence in plain words, at most 22 words and 240 characters.']);
    for (const family of FAMILIES) {
      expect(schemaOf(family).properties.sentence.description).toBe('One sentence, at most 22 words and 240 characters.');
      for (const read of [systemOf(family), JSON.stringify(schemaOf(family))]) expect(/30|thirty/i.test(read)).toBe(false);
    }
    // what the check holds: a sentence of 30 words passes and one of 31 does not, though 22 are asked for
    const packet = packetsOf(TF1_FAMILY)[0];
    const want = expectedOf(packet);
    const refusedAt = (n) => checkAnswer({ packet, came: { output: { ...want, notKnown: [...want.notKnown], sentence: `${Array.from({ length: n }, () => 'held').join(' ')}.`, end: 'end_of_answer' } } }).refused.map((r) => `${r.code}/${r.category}`);
    expect([22, 23, 30, 31].map(refusedAt)).toEqual([[], [], [], ['too_long/words']]);
  });
  it('THE LINES OF 28 AND 29 DEC 2026, word for word as the plan thread wrote them, each once and in its place', () => {
    const section = (title) => { const at = SYSTEM_LINES.indexOf(title); const end = SYSTEM_LINES.findIndex((line, i) => i > at && /^[A-Z ]+$/.test(line)); return SYSTEM_LINES.slice(at + 1, end === -1 ? undefined : end); };
    const [packet, answer, sentence] = ['THE PACKET', 'YOUR ANSWER', 'THE SENTENCE'].map(section);
    const startingWith = (lines, start) => lines.filter((line) => line.startsWith(start));
    expect(startingWith(packet, '- `closeAgainst`')).toEqual(['- `closeAgainst`: where the close stands against a reading. `side` is above, under or at, and `percent` is how far, as a percent of that reading.']);
    expect(startingWith(packet, '- `cover`')).toEqual(['- `cover`: where the packet holds it, `sectorCovered` says whether the player\'s other followed plans already sit in this stock\'s sector. Those plans are the player\'s and the sector is the stock\'s: write "your other plans" and "its sector", never "my plans" and never "my sector".']);
    expect(startingWith(packet, '- `readings`')).toEqual(['- `readings`: the night\'s numbers. Each has a `name`, the words the page uses for it, and a `text`, the number as the page writes it. They are the stock\'s numbers: write "its close" and "its 50-day average", never "my close" and never "my average". Only "my limit" is yours among them. The stop, the target and the next check are yours too.']);
    expect(startingWith(answer, '- `notKnown`')).toEqual(['- `notKnown`: the marked paths and no other. Check all three before you answer, `plan.nextCheck` too. A `levels` that is null is not marked: leave it out.']);
    expect(sentence.slice(0, 6)).toEqual([
      '- Short beats complete. Say two facts at most and write three numbers at most, and let the rest of the packet go: the player has code\'s line right beside your sentence.',
      '- Leave the night\'s date out: the sentence is about that night without saying so. Write another date only when it is one of your two facts.',
      '- "I" and "my" are for your own view, your limit, your stop and your target, never for the stock\'s numbers: write "its close" and "the 50-day average".',
      '- For a gap between the close and a reading, write the percent or the two prices, never both.',
      '- Do not repeat code\'s line and do not reword it. The player has just read it.',
      '- Every fact is the packet\'s. Say what a fact is, never how much it matters or what follows from it, and give no cause for a move: the one verdict is `read.answer`, and it is code\'s. Write every number exactly as the packet writes it: never round one, never work out a new one, and never write a number as a word ("twice", "doubled", "a third") unless the packet does.',
    ]);
  });
  it('the two forms the `cover` line forbids are two the checks refuse, and the two it asks for pass', () => {
    const packet = packetOf(inputFor('D1', { covered: true })).packet;
    const want = expectedOf(packet);
    const refusedFor = (words) => checkAnswer({ packet, came: { output: { ...want, notKnown: [...want.notKnown], sentence: `What I weigh is ${words} here.`, end: 'end_of_answer' } } }).refused.map((r) => `${r.code}/${r.category}`);
    expect(['my plans', 'my sector', 'your other plans', 'its sector'].map(refusedFor)).toEqual([['not_its_own/plans'], ['not_its_own/sector'], [], []]);
  });
  it('the forms the two lines of 29 Dec 2026 forbid are refused, and every form they ask for or call its own passes, in both families', () => {
    for (const on of ['T1', 'D1']) {
      const packet = packetOf(inputFor(on)).packet;
      const want = expectedOf(packet);
      const refusedFor = (words) => checkAnswer({ packet, came: { output: { ...want, notKnown: [...want.notKnown], sentence: `What I weigh is ${words} here.`, end: 'end_of_answer' } } }).refused.map((r) => `${r.code}/${r.category}`);
      for (const words of ['my close', 'my average']) expect(refusedFor(words), `${on}: ${words}`).toEqual(['not_its_own/numbers']);
      for (const words of ['its close', 'its 50-day average', 'the 50-day average', 'my limit', 'my stop', 'my target', 'my next check', 'my own view']) expect(refusedFor(words), `${on}: ${words}`).toEqual([]);
    }
  });
  it('a `levels` that is null is not marked, as the `notKnown` line says: no packet marks one, and an answer that lists it all the same is not refused for it', () => {
    const nulls = FAMILIES.flatMap((family) => packetsOf(family)).filter((p) => p.levels === null);
    expect(nulls.length).toBeGreaterThan(20);
    for (const packet of nulls) {
      const want = expectedOf(packet);
      expect(want.notKnown.filter((path) => path.startsWith('levels')), packet.read.code).toEqual([]);
      expect(checkAnswer({ packet, came: { output: { ...want, notKnown: [...want.notKnown, 'levels'], sentence: 'The close alone does not settle it for me.', end: 'end_of_answer' } } }).refused, packet.read.code).toEqual([]);
    }
  });
  it('they name every word of rule 5 and every word for a day only a clock can place, as the checks hold them', () => {
    const all = SYSTEM_LINES.join('\n');
    const rule5 = SYSTEM_LINES.filter((line) => bannedIn(line) !== null);
    expect(rule5).toHaveLength(1);
    expect(rule5[0]).toBe('- Never use these words, in any form: buy, sell, enter, trade, position, portfolio, menu, usually, typically, historically, often, likely, unlikely, likelihood, probably, probable, improbable, probability, tends to, high probability, odds, chance.');
    // every word of rule 5 is named there by one of its forms, the three of session 2 and the two of the runner's go among them
    for (const [category, forms] of Object.entries(BANNED_WORDS)) {
      const named = forms.filter((form) => new RegExp(`(?:: |, )${form}(?:,|\\.$)`).test(rule5[0]));
      expect(named.length, category).toBeGreaterThanOrEqual(category === 'likelihood' ? 15 : 3);
    }
    for (const word of ['unlikely', 'probable', 'probability', 'likelihood', 'improbable']) expect(rule5[0], word).toMatch(new RegExp(`, ${word},`));
    const days = SYSTEM_LINES.filter((line) => relativeDaysIn(line).length > 0);
    expect(days).toHaveLength(1);
    expect(relativeDaysIn(days[0]).map((w) => w.word)).toEqual(['today', 'tomorrow', 'yesterday', 'tonight', 'now', 'currently', 'last night', 'this morning', 'next week']);
    expect(RELATIVE_DAY_WORDS).toEqual(['today', 'tomorrow', 'yesterday', 'tonight', 'now', 'currently']);
    for (const word of RELATIVE_DAY_WORDS) expect(days[0], word).toContain(`"${word}"`);
    // and what the checks hold on a date and on a number in words
    expect(all).toContain('write a date whole, as its `text`: never a weekday, a month or a day of the month on its own.');
    expect(all).toContain('never write a number as a word ("twice", "doubled", "a third") unless the packet does.');
    expect(all).toContain('`end`: always "end_of_answer"');
    expect(all).toContain('The paths are `levels`, `levels.target` and `plan.nextCheck`.');
  });
  it('they tell the model that code\'s line is shown and is not to be repeated (ruling 3), and to write "its sector"', () => {
    const all = SYSTEM_LINES.join('\n');
    expect(all).toContain('Do not repeat code\'s line and do not reword it.');
    expect(all).toContain('write "it" and "its sector"');
    expect(all).toContain('You give no advice and make no forecast.');
    // what the sentence is for is each family's own text to say: the fixed lines say only that it speaks of the same facts
    expect(all).toContain('You speak as that archetype, about the same facts.');
    expect(/leaves out|one thing/i.test(all)).toBe(false);
  });
  it('they name no family, no archetype and no line\'s code: the same words go to every family', () => {
    // but for the one line that says code's own names are never written, which shows three of them
    for (const line of SYSTEM_LINES.filter((l) => l !== CODE_NAMES_LINE)) expect(/trend follower|diversifier|contrarian|momentum|\b[TDN]\d\b|tf1|dv1/i.test(line), line).toBe(false);
    expect(/trend follower|diversifier|contrarian|momentum|tf1|dv1/i.test(CODE_NAMES_LINE)).toBe(false);
  });
  it('they say code\'s own names are never written (session 2), in "THE SENTENCE", and each example is one the checks refuse', () => {
    const at = SYSTEM_LINES.indexOf(CODE_NAMES_LINE);
    expect(at).toBeGreaterThan(SYSTEM_LINES.indexOf('THE SENTENCE'));
    expect(backticked(CODE_NAMES_LINE)).toEqual(['sma20', 'regime_stack', 'T1']);
    // a key that holds a figure, an id joined by an underscore, a line's code: one of each kind the check counts
    expect(CODE_NAMES.keysAndIds).toContain('sma20');
    expect(CHECK_IDS[TF1_FAMILY]).toContain('regime_stack');
    expect(CODE_NAMES.lineCodes).toContain('T1');
    const packet = packetsOf(TF1_FAMILY)[0];
    const want = expectedOf(packet);
    const refusedFor = (name) => checkAnswer({ packet, came: { output: { ...want, notKnown: [...want.notKnown], sentence: `What I weigh is the ${name} here.`, end: 'end_of_answer' } } }).refused.map((r) => `${r.code}/${r.category}`);
    expect(['sma20', 'regime_stack', 'T1'].map(refusedFor)).toEqual([['code_name/key_or_id'], ['code_name/underscore'], ['code_name/line_code']]);
  });
});

describe('the two "what it weighs" texts: approved by the founder, and the four requirements of the exam', () => {
  it('they are marked as approved (the founder, 28 Dec 2026), and there is one for each examined family and no other', () => {
    expect(WHAT_IT_WEIGHS.approved).toBe(true);
    expect(Object.keys(WHAT_IT_WEIGHS.texts)).toEqual(['tf1', 'dv1']);
    expect(Object.keys(WHAT_IT_WEIGHS.texts)).toEqual([...EXAMINED_FAMILIES]);
  });

  describe.each(FAMILIES)('%s', (family) => {
    const lines = textOf(family);
    const items = lines.filter((line) => /^\d+\. /.test(line));

    it('1. an order of what it weighs: numbered from 1, and each item names packet fields', () => {
      expect(lines[0]).toBe('WHAT YOU WEIGH, IN THIS ORDER');
      expect(items.map((line) => Number(line.split('.')[0]))).toEqual(items.map((_, i) => i + 1));
      expect(items.length).toBe(4);
      for (const item of items) expect(backticked(item).length, item).toBeGreaterThanOrEqual(1);
      // the order stands first, and what follows it is the two fixed blocks
      expect(lines.slice(1, 1 + items.length)).toEqual(items);
      expect(lines.slice(1 + items.length).filter((line) => /^[A-Z ]+$/.test(line))).toEqual(['WHAT THE SENTENCE IS FOR', 'YOUR VOICE']);
    });
    it('1. no name, no catchphrase, no phrase of code\'s own lines, none of rule 5\'s words', () => {
      for (const line of lines) {
        expect(/trend follower|diversifier|contrarian|momentum|chaser|archetype|\b[TDN]\d\b|tf1|dv1/i.test(line), line).toBe(false);
        expect(bannedIn(line), line).toBeNull();
      }
      // no run of four words in a row is a run of one of code's lines for the family (a word joined by a hyphen is one word)
      const ofTheLines = new Set(Object.keys(CODES[family]).flatMap((code) => runsOf(READ_LINES[code], 4)));
      expect(ofTheLines.size).toBeGreaterThan(50);
      expect(lines.flatMap((line) => runsOf(line.replaceAll('`', ''), 4)).filter((run) => ofTheLines.has(run))).toEqual([]);
      // the measure bites: a line of code's own, planted, is found
      expect(runsOf(READ_LINES[Object.keys(CODES[family])[0]], 4).filter((run) => ofTheLines.has(run)).length).toBeGreaterThan(5);
      // and so are four words of one, planted inside the family's text
      const borrowed = wordsOf(READ_LINES[Object.keys(CODES[family])[0]]).slice(4, 8).join(' ');
      expect(runsOf(`${lines[1]} zz ${borrowed} zz`, 4).filter((run) => ofTheLines.has(run))).toEqual([borrowed]);
    });
    it('1. the runs of THREE words it shares with code\'s lines, by hand: a reading\'s own name, and no more', () => {
      const ofTheLines = new Set(Object.keys(CODES[family]).flatMap((code) => runsOf(READ_LINES[code], 3)));
      const shared = [...new Set(lines.flatMap((line) => runsOf(line.replaceAll('`', ''), 3)).filter((run) => ofTheLines.has(run)))];
      expect(shared).toEqual(family === TF1_FAMILY ? [] : ['its sector fund', 'its 50-day average']);
    });
    it('2. it weighs only what packet /2 holds: every field it names is a path of the family\'s packets', () => {
      const held = new Set(packetsOf(family).flatMap((p) => pathsIn(p)));
      const named = lines.flatMap(backticked);
      expect(named.length).toBeGreaterThanOrEqual(6);
      expect(named.filter((path) => !held.has(path))).toEqual([]);
      // and the control: a path of the sheet is not one
      for (const path of ['plan.health', 'moves.sinceFollowed', 'plan.report.nextDate', 'readings.rs_rank']) expect(held.has(path), path).toBe(false);
    });
    it('3. it says what the sentence is for: the fact that most supports code\'s answer, and the one that most cuts against it', () => {
      const at = lines.indexOf('WHAT THE SENTENCE IS FOR');
      expect(lines[at + 1]).toBe('Say the fact that most supports code\'s answer and, where there is one, the fact that most cuts against it. Between two facts, the one higher in the order above weighs more. A fact that cuts against the answer is said as a fact: the answer stays code\'s.');
    });
    it('4. it fixes the voice: first person, as code\'s lines speak, about the named day, never "today"', () => {
      const at = lines.indexOf('YOUR VOICE');
      expect(lines[at + 1]).toBe('First person, as code\'s line speaks: "I", "my". About the night named in `night.text`, never "today".');
      expect(lines).toHaveLength(at + 2);
    });
  });

  it('the Trend Follower\'s: its own price action, how stretched it is, volume, then the stop\'s size against the target\'s; nothing of a sector, a market or a fund', () => {
    const items = textOf(TF1_FAMILY).filter((line) => /^\d+\. /.test(line));
    expect(items.map((line) => line.slice(3, line.indexOf(':')))).toEqual(['The stock\'s own price action', 'How stretched it is', 'Volume', 'On a found night, the stop\'s size against the target\'s']);
    expect(items.map(backticked)).toEqual([
      ['readings.close', 'readings.sma20', 'readings.sma50', 'readings.sma50_5ago', 'readings.low3', 'readings.high20', 'closeAgainst.sma20', 'closeAgainst.sma50', 'closeAgainst.high20'],
      ['readings.close', 'readings.extension_limit', 'closeAgainst.extension_limit'],
      ['readings.volume_multiple', 'readings.volume_floor'],
      ['levels.stopSize', 'levels.targetSize', 'levels.targetOverStop'],
    ]);
    for (const line of textOf(TF1_FAMILY)) expect(/sector|market|fund|cover/i.test(line), line).toBe(false);
  });
  it('the Diversifier\'s: whether its sector is covered, the stock against its sector fund over 20 sessions, its price against its 50-day average, then the stop against the target', () => {
    const items = textOf(DV1_FAMILY).filter((line) => /^\d+\. /.test(line));
    expect(items.map((line) => line.slice(3, line.indexOf(':')))).toEqual([
      'Whether the player\'s other followed plans already sit in its sector', 'The stock beside its sector fund across 20 sessions', 'The stock\'s own price against its 50-day average',
      'On a found night, the stop\'s size against the target\'s',
    ]);
    expect(items.map(backticked)).toEqual([
      ['cover.sectorCovered'],
      ['readings.stock_move_20', 'readings.sector_move_20'],
      ['readings.close', 'readings.sma50', 'readings.close_prev', 'readings.sma50_prev', 'closeAgainst.sma50', 'readings.high20', 'closeAgainst.high20'],
      ['levels.stopSize', 'levels.targetSize', 'levels.targetOverStop'],
    ]);
    for (const line of textOf(DV1_FAMILY)) expect(/market/i.test(line), line).toBe(false);
  });
  it('the two texts, whole, as the plan thread wrote them on 27 Dec 2026 (session 2, A1): any change of a word turns this red', () => {
    const forAndVoice = [
      'WHAT THE SENTENCE IS FOR',
      'Say the fact that most supports code\'s answer and, where there is one, the fact that most cuts against it. Between two facts, the one higher in the order above weighs more. A fact that cuts against the answer is said as a fact: the answer stays code\'s.',
      'YOUR VOICE',
      'First person, as code\'s line speaks: "I", "my". About the night named in `night.text`, never "today".',
    ];
    expect(textOf(TF1_FAMILY)).toEqual([
      'WHAT YOU WEIGH, IN THIS ORDER',
      '1. The stock\'s own price action: `readings.close` beside `readings.sma20`, `readings.sma50`, `readings.sma50_5ago`, `readings.low3` and `readings.high20`, with `closeAgainst.sma20`, `closeAgainst.sma50` and `closeAgainst.high20`.',
      '2. How stretched it is: `readings.close` beside `readings.extension_limit`, with `closeAgainst.extension_limit`.',
      '3. Volume: `readings.volume_multiple` beside `readings.volume_floor`.',
      '4. On a found night, the stop\'s size against the target\'s: `levels.stopSize`, `levels.targetSize` and `levels.targetOverStop`, where the packet holds them.',
      ...forAndVoice,
    ]);
    expect(textOf(DV1_FAMILY)).toEqual([
      'WHAT YOU WEIGH, IN THIS ORDER',
      '1. Whether the player\'s other followed plans already sit in its sector: `cover.sectorCovered`, on the nights the packet holds it.',
      '2. The stock beside its sector fund across 20 sessions: `readings.stock_move_20` beside `readings.sector_move_20`.',
      '3. The stock\'s own price against its 50-day average: `readings.close` beside `readings.sma50`, and `readings.close_prev` beside `readings.sma50_prev`, with `closeAgainst.sma50`; then `readings.high20` with `closeAgainst.high20`.',
      '4. On a found night, the stop\'s size against the target\'s: `levels.stopSize`, `levels.targetSize` and `levels.targetOverStop`, where the packet holds them.',
      ...forAndVoice,
    ]);
  });
});

// The founder's yes of 28 Dec 2026 covers the words that stood in prompt.js that day and no other. The two hashes are of the
// lines on main at c8a6f6575, the commit before the approval: a script made them from git's own copy, not from this checkout.
// The changes of 28 and 29 Dec 2026 moved the fixed lines, and so both prompt versions, and not one character of these.
describe('the approval covers these words and no other', () => {
  it.each([
    [TF1_FAMILY, '52e414b0d8c67a62a0aef5ec01dc33379e03864d0fb01992048475dc0e46d3d4'],
    [DV1_FAMILY, 'c39170878a74e7b130df68504b7409049e5958a73eb7edacef95de920f518b2b'],
  ])('%s: its lines are, to the character, the lines the founder approved', (family, linesHash) => {
    const { approved, lines } = whatItWeighsOf(family);
    expect([approved, lines.length]).toEqual([true, 9]);
    expect(createHash('sha256').update(lines.join('\n'), 'utf8').digest('hex')).toBe(linesHash);
    // and they are the last lines of what the model is asked with, but for the lines only the Trend Follower has
    expect(systemOf(family).endsWith(`\n${[...lines, ...afterOf(family)].join('\n')}`)).toBe(true);
  });
});

// The plan thread, 30 Dec 2026, after practice round 3: words that one family's prompt holds and no other's.
describe('how the Trend Follower\'s sentence ends: lines that only its prompt holds', () => {
  const lines = HOW_IT_ENDS[TF1_FAMILY];
  it('the lines, whole, as the plan thread wrote them: any change of a word turns this red', () => {
    expect(lines).toEqual([
      'HOW YOUR SENTENCE ENDS',
      'Your sentence is two facts of the packet, and it ends on the second fact. Join the two as you like ("and", "but", "while", "though"), never with "so".',
      'Draw no conclusion of your own, at its end or anywhere in it: nothing about what the facts mean, show, confirm or suggest, and no cause for them.',
      'Never say how big a number is: not enough, too much, strong, weak, light, heavy, large, small. Set it beside the packet\'s own number and stop: "short of what a breakout needs at least" is a fact, "too light" is a conclusion.',
      'Code\'s line has already given the verdict and what you are waiting for. Say neither again.',
      'Never use these words, in any form: so, therefore, thus, hence, consequently, because, why, due to, thanks to, driven by, mean, suggest, signal, confirm, imply, indicate, show, tell, point to, enough, too, strong, weak, thin, light, heavy, small, big, large, modest, solid, healthy, barely, merely, just, hardly, slightly, comfortably, clearly, decisive, convincing, lack, support, room, ready, looks, seems, appears.',
      'On a found night, `levels.targetOverStop` is a distance: your target is that many times as far from the close as your stop. Never write that the target is that many times the stop.',
    ]);
    expect([Object.isFrozen(HOW_IT_ENDS), Object.isFrozen(lines)]).toEqual([true, true]);
  });
  it('THE TREND FOLLOWER\'S ALONE: they stand right after its "what it weighs" text, once, and no line of them is in the Diversifier\'s prompt, in the fixed words, in either approved text or in what the one door hands on', () => {
    expect(Object.keys(HOW_IT_ENDS)).toEqual([TF1_FAMILY]);
    expect(systemOf(TF1_FAMILY).endsWith(`YOUR VOICE\n${textOf(TF1_FAMILY).at(-1)}\n${lines.join('\n')}`)).toBe(true);
    for (const line of lines) {
      expect(systemOf(TF1_FAMILY).split('\n').filter((l) => l === line), line).toHaveLength(1);
      for (const other of [systemOf(DV1_FAMILY).split('\n'), SYSTEM_LINES, textOf(TF1_FAMILY), textOf(DV1_FAMILY), whatItWeighsOf(TF1_FAMILY).lines, whatItWeighsOf(DV1_FAMILY).lines]) expect(other, line).not.toContain(line);
    }
    expect(systemOf(DV1_FAMILY)).toBe([...SYSTEM_LINES, ...textOf(DV1_FAMILY)].join('\n'));
  });
  it('THE FIXED WORDS DID NOT MOVE: to the character, the lines both practice round 3 prompts asked with', () => {
    // the hash is of the lines on main at d3a6c804a, the commit this change is cut from
    expect(createHash('sha256').update(JSON.stringify(SYSTEM_LINES), 'utf8').digest('hex')).toBe('ffc10613fc974c4705cec3df2a2323ed4f0891445663af1d8feca084690d7dd7');
  });
  it('the words they forbid are the words the check refuses: each is a form of the list, and each form of the list is of a word they name, but for two', () => {
    const named = /in any form: (.+)\.$/.exec(lines[5])[1].split(', ');
    const forms = Object.values(CONCLUSION_WORDS).flat();
    expect(named.filter((word) => !forms.includes(word))).toEqual([]);
    expect(new Set(named).size).toBe(named.length);
    // a form is of a named word when it is that word with one of these endings, or one of those that change inside
    const ENDINGS = ['s', 'd', 'n', 't', 'r', 'ed', 'er', 'ly', 'est', 'ing', 'ness', 'ation', 'led', 'ling', 'ner', 'ger'];
    const isOf = (form, word) => form === word || ENDINGS.some((ending) => form === word + ending) || (word === 'imply' && form === 'implies') || (word === 'imply' && form === 'implied') || (word === 'indicate' && form === 'indicating')
      || (word === 'heavy' && form === 'heavier') || (word === 'tell' && form === 'told') || (word === 'convincing' && form === 'convinced') || (word === 'point to' && /^point(?:s|ed|ing) to$/.test(form));
    expect(forms.filter((form) => !named.some((word) => isOf(form, word)))).toEqual(['thereby', 'accordingly']);
  });
  it('its own examples hold: the fact it calls a fact passes the checks, the conclusion it calls one is refused, and each way to join two facts it offers passes', () => {
    const packet = packetOf(inputFor('T5')).packet;
    const want = expectedOf(packet);
    const refusedFor = (sentence) => checkAnswer({ packet, came: { output: { ...want, notKnown: [...want.notKnown], sentence, end: 'end_of_answer' } } }).refused.map((r) => `${r.code}/${r.category}`);
    expect(refusedFor('Volume was 1.4 times its usual, short of what a breakout needs at least.')).toEqual([]);
    expect(refusedFor('Volume was 1.4 times its usual, too light.')).toEqual(['own_conclusion/judges']);
    for (const join of ['and', 'but', 'while', 'though']) expect(refusedFor(`Its close is 0.4% above its 20-session high, ${join} volume was 1.4 times its usual.`), join).toEqual([]);
    expect(refusedFor('Its close is 0.4% above its 20-session high, so volume was 1.4 times its usual.')).toEqual(['own_conclusion/follows']);
  });
  it('they name one field, one the Trend Follower\'s packets hold, and none of rule 5\'s words and no day only a clock can place', () => {
    expect(lines.flatMap(backticked)).toEqual(['levels.targetOverStop']);
    expect(packetsOf(TF1_FAMILY).some((p) => pathsIn(p).includes('levels.targetOverStop'))).toBe(true);
    for (const line of lines) { expect(bannedIn(line), line).toBeNull(); expect(relativeDaysIn(line), line).toEqual([]); }
    // the pattern bites on them: the forbidden words stand in them, as words that are forbidden
    expect(conclusionIn(lines[5])).toMatchObject({ form: 'so' });
  });
});

describe('the version: the prompt\'s name and the hash of the family\'s whole words', () => {
  it('each family\'s version, written by hand: any change of a word is a new version, on purpose', () => {
    expect(PROMPT_NAME).toBe('archetype-sentence/1');
    // session 1's were 3391f72b166e and b86f51e0c268. Session 2 changed the two texts and three fixed lines (A1, A2, A4):
    // dab06ab439de and 39319cae8acb. The go for the exam's runner (27 Dec 2026) added two words to the line of rule 5:
    // 14d5d2be8f3c and 02cc8d130bc7, the two that practice round 1 asked with. The change of 28 Dec 2026 changed five
    // fixed lines and added three: 359555c697f2 and fdee664659ed, the two that practice round 2 asked with. The change of
    // 29 Dec 2026 changed two fixed lines and added one: 37212a14843c and c8970251306f, the two that practice round 3 asked
    // with. The change of 30 Dec 2026 gave the Trend Follower lines of its own. THE DIVERSIFIER'S STANDS: its result in round
    // 3 holds only while its version is this one
    expect(promptVersionOf(TF1_FAMILY)).toBe('archetype-sentence/1:c8cc14edbed9');
    expect(promptVersionOf(DV1_FAMILY)).toBe('archetype-sentence/1:c8970251306f');
  });
  it('the two families\' versions differ, and each is the same every time', () => {
    expect(promptVersionOf(TF1_FAMILY)).not.toBe(promptVersionOf(DV1_FAMILY));
    for (const family of FAMILIES) {
      expect(promptVersionOf(family)).toBe(promptVersionOf(family));
      expect(promptVersionOf(family)).toMatch(/^archetype-sentence\/1:[0-9a-f]{12}$/);
    }
  });
});

describe('the answer\'s shape', () => {
  it('the Trend Follower\'s, whole, written by hand: five fields, all required, no other, and the closed field last', () => {
    expect(schemaOf(TF1_FAMILY)).toEqual({
      type: 'object',
      properties: {
        answer: { type: 'string', enum: ['found', 'waiting', 'nothing_yet'], description: 'Exactly the packet\'s read.answer.' },
        reason: {
          type: 'string',
          enum: ['pullback_resume', 'pullback_resume_no_target', 'breakout', 'no_dip_to_the_average', 'breakout_volume_short', 'extended', 'no_trend', 'downtrend', 'pullback_resume_no_levels'],
          description: 'Exactly the packet\'s read.reason.',
        },
        notKnown: { type: 'array', items: { type: 'string', enum: ['levels', 'levels.target', 'plan.nextCheck'] }, description: 'The paths the packet marks not known. Empty when it marks none.' },
        sentence: { type: 'string', description: 'One sentence, at most 22 words and 240 characters.' },
        end: { type: 'string', enum: ['end_of_answer'], description: 'Always this one value.' },
      },
      required: ['answer', 'reason', 'notKnown', 'sentence', 'end'],
      additionalProperties: false,
    });
  });
  it('the Diversifier\'s differs in its reasons alone', () => {
    const [tf, dv] = [schemaOf(TF1_FAMILY), schemaOf(DV1_FAMILY)];
    expect(dv.properties.reason.enum).toEqual([
      'first_close_above_average', 'first_close_above_average_no_target', 'sector_covered', 'below_average', 'below_average_lagging', 'already_above', 'lagging_sector',
      'first_close_above_average_no_levels',
    ]);
    expect({ ...dv, properties: { ...dv.properties, reason: tf.properties.reason } }).toEqual(tf);
  });
  it('THE SENTENCE IS NOT THE LAST FIELD: a closed one-value field stands after it, in the fields and in the required list', () => {
    for (const family of FAMILIES) {
      const schema = schemaOf(family);
      expect(Object.keys(schema.properties).at(-1)).toBe('end');
      expect(Object.keys(schema.properties).at(-2)).toBe('sentence');
      expect(schema.required.at(-1)).toBe('end');
      expect(schema.properties.end.enum).toEqual(['end_of_answer']);
      expect(schema.required).toEqual(Object.keys(schema.properties));
      expect(Object.isFrozen(schema) && Object.isFrozen(schema.properties) && Object.isFrozen(schema.properties.reason.enum)).toBe(true);
    }
  });
  it('the shape and the checks agree: what the shape allows for each field, the checks take; what it does not, they refuse as no answer', () => {
    for (const family of FAMILIES) {
      const schema = schemaOf(family);
      for (const packet of packetsOf(family)) {
        const want = expectedOf(packet);
        // code's own expected answer fits the shape
        expect(schema.properties.answer.enum).toContain(want.answer);
        expect(schema.properties.reason.enum).toContain(want.reason);
        for (const path of want.notKnown) expect(schema.properties.notKnown.items.enum).toContain(path);
        const output = { answer: want.answer, reason: want.reason, notKnown: [...want.notKnown], sentence: 'The close alone does not settle it for me.', end: schema.properties.end.enum[0] };
        expect(Object.keys(output)).toEqual(schema.required);
        expect(checkAnswer({ packet, came: { output } }).ok).toBe(true);
      }
      // every value the shape allows is read by the checks as an answer (refused for differing, never for its shape)
      const packet = packetsOf(family)[0];
      for (const answer of schema.properties.answer.enum) for (const reason of schema.properties.reason.enum) {
        const result = checkAnswer({ packet, came: { output: { answer, reason, notKnown: schema.properties.notKnown.items.enum, sentence: 'The close alone does not settle it for me.', end: 'end_of_answer' } } });
        expect(result.refused.map((r) => r.code)).not.toContain('no_answer');
      }
    }
  });
});

describe('what the model is shown, and a family with no text', () => {
  it('the user message is the packet as JSON, and nothing else: it reads back as the packet', () => {
    for (const family of FAMILIES) for (const packet of packetsOf(family)) {
      expect(JSON.parse(userOf(packet))).toEqual(packet);
      expect(userOf(packet)).toBe(JSON.stringify(packet));
    }
  });
  it('the longest made-up packet is under 2,000 characters', () => {
    const longest = Math.max(...FAMILIES.flatMap((family) => packetsOf(family).map((p) => userOf(p).length)));
    expect(longest).toBeGreaterThan(1000);
    expect(longest).toBeLessThan(2000);
  });
  it.each(['ct1', 'tf2', 'TF1', '', 'constructor', 'toString', '__proto__', 'hasOwnProperty', undefined, null, 7])('a family that is not examined gets no words, no shape and no version: %s', (family) => {
    expect([systemOf(family), schemaOf(family), promptVersionOf(family)]).toEqual([null, null, null]);
  });
  it('nor does a family handed over as a list of one, which a look-up by key would take for the family itself', () => {
    for (const family of [['tf1'], ['dv1'], { toString: () => 'tf1' }]) expect([systemOf(family), schemaOf(family), promptVersionOf(family)]).toEqual([null, null, null]);
  });
});

// The go for the exam's runner (the plan thread, 27 Dec 2026), ruling 7: the runner asks for the two texts, and whether
// they are approved, through this one function. The rename at approval touched none of the runner's own code.
describe('whatItWeighsOf: the one door to the two texts', () => {
  it('hands each examined family its own text, line by line, the very lines its prompt holds after the fixed words, and not the lines only one family has', () => {
    for (const family of FAMILIES) {
      const got = whatItWeighsOf(family);
      expect(Object.keys(got)).toEqual(['approved', 'lines']);
      expect(got.lines).toBe(WHAT_IT_WEIGHS.texts[family]);
      expect(systemOf(family).startsWith([...SYSTEM_LINES, ...got.lines].join('\n'))).toBe(true);
      expect(got.lines).toHaveLength(9);
      expect(Object.isFrozen(got)).toBe(true);
    }
    expect(whatItWeighsOf(TF1_FAMILY).lines).not.toEqual(whatItWeighsOf(DV1_FAMILY).lines);
  });
  it('says what the block says of approval, and that is yes: the founder approved both texts on 28 Dec 2026', () => {
    for (const family of FAMILIES) expect(whatItWeighsOf(family).approved).toBe(WHAT_IT_WEIGHS.approved === true);
    for (const family of FAMILIES) expect(whatItWeighsOf(family).approved).toBe(true);
  });
  it('has no text for a family with no exam, nor for a family handed over in another shape', () => {
    for (const family of ['ct1', 'TF1', '', 'toString', '__proto__', null, undefined, 1, ['tf1'], { toString: () => 'tf1' }]) expect(whatItWeighsOf(family)).toBe(null);
  });
});
