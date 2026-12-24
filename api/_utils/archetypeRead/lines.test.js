// api/_utils/archetypeRead/lines.test.js
//
// Beta task 6.5 — THE LINES FILE'S OWN ROWS (rules 5 and 6): the words that appear nowhere, what no line mentions, the
// placeholders, and that the texts are still the ones compared letter for letter with the founder's lines file.

import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import * as LINES from './lines.js';

const { ANSWER_WORDS, FORMATS, LABELS, LINES_VERSION, NOT_APPROVED_YET, NOT_JUDGED_WHY, PLACEHOLDER_FORMATS, PLAY_THE_PATTERN, READ_LINES, SAME_DAY_BREAKOUT, TILE_LINES } = LINES;

/** Every text of a value, with where it is. */
function textsOf(value, at) {
  if (typeof value === 'string') return [[at, value]];
  if (value === null || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([k, v]) => textsOf(v, `${at}.${k}`));
}
/** Every text a player could be shown, of every export of the file but its version and its notes on formats. */
const SHOWN = Object.entries(LINES).filter(([name]) => !['LINES_VERSION', 'FORMATS', 'PLACEHOLDER_FORMATS', 'NOT_APPROVED_YET'].includes(name)).flatMap(([name, v]) => textsOf(v, name));
const sha = (v) => createHash('sha256').update(JSON.stringify(v)).digest('hex');

// rule 6, each word in the forms a sentence could carry it
const NOWHERE = /\b(?:buy(?:s|ing|er|ers)?|sell(?:s|ing|er|ers)?|enter(?:s|ed|ing)?|entry|entries|bought|sold|usually|tends? to|trad(?:e|es|ed|er|ers|ing)|positions?|portfolios?|menus?)\b/i;
// "no line mentions paper money, a size or the stop band"
const NOT_MENTIONED = /\bpaper\b|\bmoney\b|\bcash\b|\bsiz(?:e|es|ed|ing)\b|\bband\b|\bshares?\b|\bdollars?\b/i;

describe('the lines file', () => {
  it('reads every text of the file (the rows below are about something)', () => {
    expect(SHOWN.length).toBeGreaterThan(120);
    expect(SHOWN.map(([at]) => at)).toEqual(expect.arrayContaining(['READ_LINES.T1', 'READ_LINES.D8', 'READ_LINES.N3', 'NOT_JUDGED_WHY.the_sector_fund', 'LABELS.lookOnly', 'ANSWER_WORDS.waiting', 'SAME_DAY_BREAKOUT.add', 'PLAY_THE_PATTERN.shared.notSet', 'PLAY_THE_PATTERN.patterns.breakout.steps.3.not', 'PLAY_THE_PATTERN.patterns.failed_breakdown_reclaim.noTarget']));
  });

  it('the words that appear nowhere appear nowhere (rule 6), in Part 2 too', () => {
    expect(SHOWN.filter(([, text]) => NOWHERE.test(text))).toEqual([]);
  });
  it.each(['buy', 'sell', 'enter', 'bought', 'sold', 'usually', 'tends to', 'trade', 'position', 'portfolio', 'menu'])('planted: "%s" in a line is caught', (word) => {
    expect(NOWHERE.test(`Setup on Mon Dec 21. I would ${word} here.`)).toBe(true);
    expect(NOWHERE.test(`${word[0].toUpperCase()}${word.slice(1)} now.`)).toBe(true);
  });
  it('planted: the forms of those words are caught, and words that only hold their letters are not', () => {
    for (const planted of ['It tends to rise.', 'Two trades.', 'I am buying.', 'It entered an uptrend.', 'The entry night.', 'My positions.', 'A seller.']) expect(NOWHERE.test(planted), planted).toBe(true);
    for (const clean of ['the center of the range', 'It closed at $1.00', 'a stock split', 'it has beaten its sector fund', 'on active volume']) expect(NOWHERE.test(clean), clean).toBe(false);
  });

  it('no line mentions paper money, a size or the stop band (rule 6)', () => {
    expect(SHOWN.filter(([, text]) => NOT_MENTIONED.test(text))).toEqual([]);
    for (const planted of ['with paper money', 'a size of 10', 'inside the stop band', '100 shares', 'sized for you', '500 dollars']) expect(NOT_MENTIONED.test(planted), planted).toBe(true);
  });

  it('every read carries "Look only": the label is there, and each answer has its word', () => {
    expect(LABELS).toEqual({ lookOnly: 'Look only', noFinishedCases: 'No finished cases yet' });
    expect(ANSWER_WORDS).toEqual({ found: 'Found', waiting: 'Waiting', nothing_yet: 'Nothing yet', not_judged: 'Not judged' });
  });

  it('every placeholder a line names has its format, and no format is of a placeholder no line names', () => {
    const named = new Set(SHOWN.flatMap(([, text]) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1])));
    expect([...named].sort()).toEqual(Object.keys(PLACEHOLDER_FORMATS).sort());
    expect(Object.values(PLACEHOLDER_FORMATS).filter((f) => !Object.hasOwn(FORMATS, f))).toEqual([]);
    // Part 1's are the lines file's section 5, each in the format it gives
    const part1 = new Set(Object.values(READ_LINES).flatMap((text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1])));
    expect(Object.fromEntries([...part1].sort().map((p) => [p, PLACEHOLDER_FORMATS[p]]))).toEqual({
      close: 'price', day: 'day', extension_limit: 'price', high20: 'price', sector: 'name', sma20: 'price', sma50: 'price', stop: 'price', target: 'price', volume_floor: 'times', volume_multiple: 'times', why: 'reason',
    });
    // and every one by value, Part 2's too: section 11's, with the Contrarian's three of section 10 (the review's T-6)
    expect(PLACEHOLDER_FORMATS).toEqual({
      close: 'price', sma20: 'price', sma50: 'price', high20: 'price', stop: 'price', target: 'price', extension_limit: 'price',
      volume_multiple: 'times', volume_floor: 'times', sector: 'name', why: 'reason', day: 'day',
      sma50_5ago: 'price', low3: 'price', low3_day: 'day', close_prev: 'price', sma50_prev: 'price', stock_move_20: 'percent', sector_move_20: 'percent',
      low: 'price', floor: 'price', average_20: 'price',
      // version 3: the session before the night, and the tiles' two
      prev_day: 'day', percent: 'size', number: 'times',
    });
    expect(FORMATS).toEqual({
      price: 'a dollar sign and two decimals', times: 'a bare number with one decimal; the sentence supplies "times"', percent: 'a percent with a sign',
      day: 'a session\'s date as the page writes it, "Mon Dec 21"', size: 'a bare number with one decimal, or two when one would read 0.0; the line supplies the percent sign', name: 'the sector\'s display name', reason: 'a short plain reason from a fixed list',
    });
  });

  it('the lines the same-day breakout is added to open with the words it is added after; beside the steps it is a sentence of its own', () => {
    expect(SAME_DAY_BREAKOUT).toEqual({ after: 'Setup on {day}', add: ' and a breakout on the same day' });
    expect(PLAY_THE_PATTERN.sameDayBreakout).toBe('It also broke out on the same day.');
    for (const code of ['T1', 'T2', 'T9']) expect(READ_LINES[code].startsWith('Setup on {day}. ')).toBe(true);
  });

  it('nothing waits for the founder\'s approval since version 2: the two lines with no stop and target and the reasons N3 gives, by value', () => {
    expect(NOT_APPROVED_YET).toEqual({ lines: [], why: [] });
    expect(NOT_JUDGED_WHY).toEqual({
      a_session_price: 'a session\'s price', a_price_or_volume: 'a price or a volume inside the window', a_split_ratio: 'the ratio of a possible stock split',
      a_split_check: 'the split check for a session', the_sector_fund: 'its sector fund\'s prices', the_price_window: 'the price window',
      another_plans_sector: 'the sector of another plan you follow',
    });
    // each reads on after N3's own words
    for (const why of Object.values(NOT_JUDGED_WHY)) expect(READ_LINES.N3.replace('{why}', why)).toMatch(/^Not judged on \{day\}\. A reading is missing: [a-z][a-z' ]+\.$/);
    expect(Object.keys(READ_LINES)).toEqual(['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'N1', 'N2', 'N3']);
    // each of the two is its family's found line with the last sentence replaced, word for word
    const head = (text, tail) => { expect(text.endsWith(tail)).toBe(true); return text.slice(0, -tail.length); };
    expect(head(READ_LINES.T9, 'The numbers of {day} give no stop and target.')).toBe(head(READ_LINES.T1, 'The stop would sit at {stop} and the target at {target}.'));
    expect(head(READ_LINES.D8, 'The numbers of {day} give no stop and target.')).toBe(head(READ_LINES.D1, 'The stop would sit at {stop} and the target at {target}.'));
  });

  // The texts were compared letter for letter, in both directions, with the copy of record in docs/, at version 3 (its bytes are
  // pinned in scripts/experiments/archetype-read-practice/linesFile.test.js). A wording change is made in both together, raises LINES_VERSION, and moves the hashes here with it.
  it('Part 1 and Part 2 are still the texts compared with the lines file, under the version they were compared at', () => {
    expect(LINES_VERSION).toBe('archetype-read-lines/3');
    expect(sha({ words: ANSWER_WORDS, labels: LABELS, lines: READ_LINES, sameDay: SAME_DAY_BREAKOUT, why: NOT_JUDGED_WHY })).toBe('d038c85ca4fd6548c753c6f5c81bc09a719710f0ee12a421c29b12f27da01122');
    expect(sha(PLAY_THE_PATTERN)).toBe('770cbcdc33ad1a32ff7c126bb9210766b69ea3a8fca9a55d2b521a8f75c445ea');
  });

  it('version 2: "at or under" where the rule is at or under, and the two lines for the plan\'s page, by value', () => {
    expect(READ_LINES.D4).toBe('Waiting. It closed at {close}, at or under its 50-day average ({sma50}), and it has beaten its sector fund over the last 20 sessions. I am looking for the first close back above that average.');
    expect(READ_LINES.D5).toBe('Nothing yet. It is at or under its 50-day average ({sma50}) and has lagged its sector fund over the last 20 sessions.');
    expect(PLAY_THE_PATTERN.shared).toEqual({
      afterAStepThatFails: 'Comes after the step before it.', notSet: 'Not set.', notKnownUntilFollowed: 'Not known until you follow this plan.',
      splitInWindow: 'Not available: a stock split falls inside the price window.', noReadYet: 'No read yet for this stock.',
      notSetNoLevels: 'Not set. The numbers of {day} give no stop and target.', coverNotKnown: 'Not known for {day}. The sector of another plan you follow could not be read.',
      levelsRuleNotKnown: 'Not set. The stop and target cannot be shown for {day}.',
    });
    // no line says "under" of the 50-day average on its own: the check it stands on is "at or under"
    expect(Object.entries(READ_LINES).filter(([, text]) => /(?<!at or )under its 50-day/.test(text))).toEqual([]);
  });

  it('version 3: the day a line speaks of in place of "today", "yesterday" and "tonight", and the tiles\' four lines, by value', () => {
    // the lines the go names, letter for letter
    expect(READ_LINES.D3).toBe('The price setup was there on {day}, but your plans already cover {sector}. I add what is missing, so this one is not for me.');
    expect(READ_LINES.D7).toBe('Nothing yet. It closed back above its 50-day average ({sma50}) on {day}, but it has lagged its sector fund over the last 20 sessions.');
    expect(READ_LINES.N2).toBe('Not judged. A stock split falls inside the price window, so the numbers of {day} cannot be trusted.');
    expect(READ_LINES.N3).toBe('Not judged on {day}. A reading is missing: {why}.');
    for (const code of ['T1', 'T2', 'T9', 'D1', 'D2', 'D8']) expect(READ_LINES[code].startsWith('Setup on {day}. It '), code).toBe(true);
    expect(READ_LINES.T3.startsWith('Setup on {day}: a breakout. ')).toBe(true);
    const { steps } = PLAY_THE_PATTERN.patterns.first_close_above_average;
    expect([steps[0].holds, steps[0].not]).toEqual(['On {prev_day} it closed at {close_prev}, at or under the average ({sma50_prev}).', 'Not now. On {prev_day} it closed at {close_prev}, already above the average ({sma50_prev}).']);
    expect([steps[2].heading, steps[2].holds, steps[2].not]).toEqual(['It closed back above', 'On {day} it closed at {close}, above the average ({sma50}).', 'Not yet. On {day} it closed at {close}, at or under the average ({sma50}).']);
    expect(TILE_LINES).toEqual({ target: '{percent}% above the close', stop: '{percent}% below the close', ratio: 'The target is {number} times as far as the stop.', closer: 'The target is closer than the stop.' });
    // No text a player can be shown says a day word. Two places still do, and are none of those: the Contrarian's steps, whose
    // family is not on main, and the source notes beside the Diversifier's steps, which no screen shows.
    const dayWords = SHOWN.filter(([, text]) => /\b(?:today|tonight|yesterday|tomorrow)\b/i.test(text)).map(([at]) => at);
    expect(dayWords.filter((at) => !at.startsWith('PLAY_THE_PATTERN.patterns.failed_breakdown_reclaim.'))).toEqual(['PLAY_THE_PATTERN.patterns.first_close_above_average.steps.0.from', 'PLAY_THE_PATTERN.patterns.first_close_above_average.steps.2.from']);
    expect(dayWords.length).toBeGreaterThan(2);
  });

  it('Part 2 holds every pattern\'s steps, and is frozen data all the way down', () => {
    expect(Object.fromEntries(Object.entries(PLAY_THE_PATTERN.patterns).map(([name, p]) => [name, p.steps.length]))).toEqual({ pullback_resume: 6, breakout: 6, first_close_above_average: 5, failed_breakdown_reclaim: 4 });
    const thawed = (v, at) => (v === null || typeof v !== 'object' ? [] : [...(Object.isFrozen(v) ? [] : [at]), ...Object.entries(v).flatMap(([k, x]) => thawed(x, `${at}.${k}`))]);
    expect(Object.entries(LINES).flatMap(([name, v]) => thawed(v, name))).toEqual([]);
  });
});
