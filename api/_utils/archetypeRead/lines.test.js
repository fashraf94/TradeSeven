// api/_utils/archetypeRead/lines.test.js
//
// Beta task 6.5 — THE LINES FILE'S OWN ROWS (rules 5 and 6): the words that appear nowhere, what no line mentions, the
// placeholders, and that the texts are still the ones compared letter for letter with the founder's lines file.

import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import * as LINES from './lines.js';

const { ANSWER_WORDS, VERSION_4, VERSION_5_DRAFTS, FLOOR_GAP, FORMATS, LABELS, LINES_VERSION, NOT_APPROVED_YET, NOT_JUDGED_WHY, PLACEHOLDER_FORMATS, PLAY_THE_PATTERN, READ_LINES, SAME_DAY_BREAKOUT, TILE_LINES, TREND_OPENING } = LINES;

/** Every text of a value, with where it is. */
function textsOf(value, at) {
  if (typeof value === 'string') return [[at, value]];
  if (value === null || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([k, v]) => textsOf(v, `${at}.${k}`));
}
/** Every text a player could be shown, of every export of the file but its version, its notes on formats and the blocks of versions 4 and 5, whose texts stand in the others (two rows below; version 4's B1 stands in none since version 5). */
const SHOWN = Object.entries(LINES).filter(([name]) => !['LINES_VERSION', 'FORMATS', 'PLACEHOLDER_FORMATS', 'NOT_APPROVED_YET', 'VERSION_4', 'VERSION_5_DRAFTS'].includes(name)).flatMap(([name, v]) => textsOf(v, name));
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
    expect(LABELS).toEqual({ lookOnly: 'Look only', results: VERSION_4.label });
    expect(ANSWER_WORDS).toEqual({ found: 'Found', waiting: 'Waiting', nothing_yet: 'Nothing yet', not_judged: 'Not judged' });
  });

  it('every placeholder a line names has its format, and no format is of a placeholder no line names', () => {
    const named = new Set(SHOWN.flatMap(([, text]) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1])));
    expect([...named].sort()).toEqual(Object.keys(PLACEHOLDER_FORMATS).sort());
    expect(Object.values(PLACEHOLDER_FORMATS).filter((f) => !Object.hasOwn(FORMATS, f))).toEqual([]);
    // Part 1's are the lines file's section 5, each in the format it gives
    const part1 = new Set(Object.values(READ_LINES).flatMap((text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1])));
    expect(Object.fromEntries([...part1].sort().map((p) => [p, PLACEHOLDER_FORMATS[p]]))).toEqual({
      average_20: 'price', close: 'price', day: 'day', extension_limit: 'price', floor: 'price', gap: 'cut_percent', high20: 'price', low: 'price', sector: 'name', sma20: 'price', sma50: 'price', stop: 'price', target: 'price', volume_floor: 'times', volume_multiple: 'times', why: 'reason',
    });
    // and every one by value, Part 2's too: section 11's, with the Contrarian's three of section 16 (the review's T-6)
    expect(PLACEHOLDER_FORMATS).toEqual({
      close: 'price', sma20: 'price', sma50: 'price', high20: 'price', stop: 'price', target: 'price', extension_limit: 'price',
      volume_multiple: 'times', volume_floor: 'times', sector: 'name', why: 'reason', day: 'day',
      sma50_5ago: 'price', low3: 'price', low3_day: 'day', close_prev: 'price', sma50_prev: 'price', stock_move_20: 'percent', sector_move_20: 'percent',
      low: 'price', floor: 'price', average_20: 'price',
      // version 3: the session before the night, and the tiles' two
      prev_day: 'day', percent: 'size', number: 'times',
      // version 5: how far a Contrarian's close is above its floor
      gap: 'cut_percent',
    });
    expect(FORMATS).toEqual({
      price: 'a dollar sign and two decimals', times: 'a bare number with one decimal; the sentence supplies "times"', percent: 'a percent with a sign',
      day: 'a session\'s date as the page writes it, "Mon Dec 21"', size: 'a bare number with one decimal, or two when one would read 0.0; the line supplies the percent sign', cut_percent: 'a bare number with one decimal, cut and never rounded up; the line supplies the percent sign', name: 'the sector\'s display name', reason: 'a short plain reason from a fixed list',
    });
  });

  it('the lines the same-day breakout is added to open with the words it is added after; beside the steps it is a sentence of its own', () => {
    expect(SAME_DAY_BREAKOUT).toEqual({ after: 'Setup on {day}', add: ' and a breakout on the same day' });
    expect(PLAY_THE_PATTERN.sameDayBreakout).toBe('It also broke out on the same day.');
    for (const code of ['T1', 'T2', 'T9']) expect(READ_LINES[code].startsWith('Setup on {day}. ')).toBe(true);
  });

  it('every text is in the lines file since version 2: the two lines with no stop and target and the reasons N3 gives, by value', () => {
    expect(NOT_APPROVED_YET).toEqual({ lines: [], why: [] });
    expect(NOT_JUDGED_WHY).toEqual({
      a_session_price: 'a session\'s price', a_price_or_volume: 'a price or a volume inside the window', a_split_ratio: 'the ratio of a possible stock split',
      a_split_check: 'the split check for a session', the_sector_fund: 'its sector fund\'s prices', the_price_window: 'the price window',
      another_plans_sector: 'the sector of another plan you follow',
    });
    // each reads on after N3's own words
    for (const why of Object.values(NOT_JUDGED_WHY)) expect(READ_LINES.N3.replace('{why}', why)).toMatch(/^Not judged on \{day\}\. A reading is missing: [a-z][a-z' ]+\.$/);
    expect(Object.keys(READ_LINES)).toEqual(['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'R1', 'R2', 'R9', 'B1', 'B2', 'B3', 'N1', 'N2', 'N3']);
    // each of the two is its family's found line with the last sentence replaced, word for word
    const head = (text, tail) => { expect(text.endsWith(tail)).toBe(true); return text.slice(0, -tail.length); };
    expect(head(READ_LINES.T9, 'The numbers of {day} give no stop and target.')).toBe(head(READ_LINES.T1, 'The stop would sit at {stop} and the target at {target}.'));
    expect(head(READ_LINES.D8, 'The numbers of {day} give no stop and target.')).toBe(head(READ_LINES.D1, 'The stop would sit at {stop} and the target at {target}.'));
  });

  // The texts were compared letter for letter, in both directions, with the copy of record in docs/, at version 5 (its bytes are
  // pinned in scripts/experiments/archetype-read-practice/linesFile.test.js). A wording change is made in both together, raises LINES_VERSION, and moves the hashes here with it.
  it('Part 1 and Part 2 are still the texts compared with the lines file, under the version they were compared at', () => {
    expect(LINES_VERSION).toBe('archetype-read-lines/5');
    expect(sha({ words: ANSWER_WORDS, labels: LABELS, lines: READ_LINES, sameDay: SAME_DAY_BREAKOUT, why: NOT_JUDGED_WHY, gap: FLOOR_GAP, trend: TREND_OPENING })).toBe('ff388398929a371d64333089c7d155c5c6d70bd4345e0e4afae03502643f9f60');
    expect(sha(PLAY_THE_PATTERN)).toBe('6c2dadc20bf9d77f89ec55f28076ba6e6410cda1a5e4ee59ddd8198b504d37bb');
  });

  // VERSION 4'S WORDS ARE ONE BLOCK (the build prompt of 27 Dec 2026, rule 2): this is the one row outside the copy of record that
  // spells them. When the founder changes a word it is changed in VERSION_4, here, in the copy of record's section 16 and in the hashes.
  it('version 4: every word the founder approved on 27 Dec 2026 is in VERSION_4, by value, and each stands where a player reads it', () => {
    expect(VERSION_4).toEqual({
      label: 'No results shown yet',
      titles: { first_close_above_average: 'Diversifier, Back Above Its Average', failed_breakdown_reclaim: 'Contrarian, Dip and Reclaim' },
      lines: {
        R1: 'Setup on {day}. It dipped under its 20-session floor ({floor}) to {low} and closed back above at {close}, on {volume_multiple} times its usual volume. The stop would sit at {stop} and the target at {target}.',
        R2: 'Setup on {day}. It dipped under its 20-session floor ({floor}) and closed back above at {close}, on {volume_multiple} times its usual volume. It already closed at or above its 20-day average ({average_20}), so there is no target.',
        R9: 'Setup on {day}. It dipped under its 20-session floor ({floor}) and closed back above at {close}, on {volume_multiple} times its usual volume. The numbers of {day} give no stop and target.',
        B1: 'Nothing yet. It closed at {close} on {day} and never dipped under its {floor} floor. I am looking for a dip under that floor that closes back above it on active volume.',
        B2: 'Nothing yet. It broke under its {floor} floor and closed at or under it at {close}. I do not act on a floor that is still broken.',
        B3: 'Nothing yet. It dipped under {floor} and closed back above, but on {volume_multiple} times its usual volume. My rule needs at least {volume_floor}.',
      },
      steps: [
        { heading: 'It dipped under its floor', holds: 'On {day} its low was {low}, under its 20-session floor ({floor}).', not: 'Not on {day}. Its low was {low}, at or above its 20-session floor ({floor}).', from: '`undercut`' },
        { heading: 'It closed back above', holds: 'It closed at {close}, above the floor ({floor}).', not: 'Not on {day}. It closed at {close}, at or under the floor ({floor}).', from: '`reclaim`' },
        { heading: 'On active volume', holds: 'Volume was {volume_multiple} times its usual. My rule needs at least {volume_floor}.', not: 'Not on {day}. Volume was {volume_multiple} times its usual. My rule needs at least {volume_floor}.', from: '`volume_floor`' },
        { heading: 'That sets the stop and the target', holds: 'Stop {stop}: just under that day\'s low. Target {target}: the 20-day average.', not: 'Not set.', from: 'levels' },
      ],
      noTarget: 'Stop {stop}: just under that day\'s low. No target: it already closed at or above its 20-day average ({average_20}).',
    });
    // taken from the block and written nowhere again; B1 is version 5's (the row below)
    for (const [code, text] of Object.entries(VERSION_4.lines)) if (code !== 'B1') expect(READ_LINES[code], code).toBe(text);
    const { patterns } = PLAY_THE_PATTERN;
    expect([patterns.failed_breakdown_reclaim.steps, patterns.failed_breakdown_reclaim.noTarget]).toEqual([VERSION_4.steps, VERSION_4.noTarget]);
    expect(Object.fromEntries(Object.keys(VERSION_4.titles).map((name) => [name, patterns[name].title]))).toEqual(VERSION_4.titles);
    // the Trend Follower's two titles are not of this version
    expect([patterns.pullback_resume.title, patterns.breakout.title]).toEqual(['Trend Follower, Pullback and Resume', 'Trend Follower, Breakout']);
    // no card number is left in a title
    expect(Object.values(patterns).filter((p) => /card|\d/i.test(p.title))).toEqual([]);
  });

  // VERSION 5'S WORDS ARE ONE BLOCK OF DRAFTS (the plan thread's round of 27 Dec 2026, section 2). When the founder changes one it is
  // changed in VERSION_5_DRAFTS and in the copy of record's section 17; in the tests that type it: here, as whole sentences in
  // read.test.js, and in the planted changes of linesFile.test.js; the hashes above and the copy's own move; and the plan page's example
  // answers (planPageAnswers.json) are written again.
  it('version 5: every draft of 27 Dec 2026 is in VERSION_5_DRAFTS, by value, and each stands where a player reads it', () => {
    expect(VERSION_5_DRAFTS).toEqual({
      B1: 'Nothing yet. It closed at {close} on {day}, {gap}% above its {floor} floor, and never dipped under it. I am looking for a dip under that floor that closes back above it on active volume.',
      gap: { inPlaceOf: '{gap}% above its {floor} floor', atTheFloor: 'at its {floor} floor', underATenth: 'less than 0.1% above its {floor} floor' },
      trend: {
        inPlaceOf: 'It dipped under',
        words: { uptrend: 'It is in an uptrend, dipped under', downtrend: 'It is in a downtrend, dipped under', no_trend: 'It is in no clear trend, dipped under' },
      },
    });
    // the block itself, not a copy of its words
    expect(READ_LINES.B1).toBe(VERSION_5_DRAFTS.B1);
    expect([FLOOR_GAP, TREND_OPENING].map((v, i) => v === [VERSION_5_DRAFTS.gap, VERSION_5_DRAFTS.trend][i])).toEqual([true, true]);
    // each part other words stand in for is in its lines once. B3 says "It dipped under" too: no trend is ever handed to it (read.test.js)
    const holding = (part) => Object.entries(READ_LINES).filter(([, text]) => text.includes(part)).map(([code, text]) => [code, text.split(part).length - 1]);
    expect(holding(FLOOR_GAP.inPlaceOf)).toEqual([['B1', 1]]);
    expect(holding(TREND_OPENING.inPlaceOf)).toEqual([['R1', 1], ['R2', 1], ['R9', 1], ['B3', 1]]);
    // B1's last sentence is version 4's, letter for letter
    const last = 'I am looking for a dip under that floor that closes back above it on active volume.';
    expect([VERSION_4.lines.B1.endsWith(` ${last}`), READ_LINES.B1.endsWith(` ${last}`)]).toEqual([true, true]);
  });
  it('the words for a trend state it and conclude nothing, and stand in no step, title or label', () => {
    // each is one plain clause: "It is in …, dipped under"
    for (const words of Object.values(TREND_OPENING.words)) expect(words).toMatch(/^It is in (?:an uptrend|a downtrend|no clear trend), dipped under$/);
    const { patterns, shared } = PLAY_THE_PATTERN;
    const beside = [...textsOf(patterns.failed_breakdown_reclaim, 'steps'), ...textsOf(shared, 'shared'), ...textsOf(LABELS, 'labels'), ...textsOf(ANSWER_WORDS, 'words'), ...textsOf(TILE_LINES, 'tiles')];
    expect(beside.length).toBeGreaterThan(25);
    expect(beside.filter(([, text]) => /trend|\bgap\b/i.test(text))).toEqual([]);
  });
  // the exam of task 6.1 is about the Trend Follower's and the Diversifier's lines: this round may not move a letter of them
  it('every line of the Trend Follower and of the Diversifier is what it was in version 4, letter for letter', () => {
    const theirs = Object.fromEntries(Object.entries(READ_LINES).filter(([code]) => /^[TD]\d$/.test(code)));
    expect(Object.keys(theirs)).toEqual(['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8']);
    // the hash of the same seventeen on main at b0b275397, before version 5; their finished sentences are typed in read.test.js
    expect(sha(theirs)).toBe('4443f1ed04a61507f291efe5f73fe97e123b41189cb9c78b7dbccd4e9efa0f37');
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
    // No text a player can be shown says a day word, the Contrarian's too since version 4. One kind still does and is none of
    // those: the source notes beside the Diversifier's steps, which no screen shows.
    const dayWords = SHOWN.filter(([, text]) => /\b(?:today|tonight|yesterday|tomorrow)\b/i.test(text)).map(([at]) => at);
    expect(dayWords).toEqual(['PLAY_THE_PATTERN.patterns.first_close_above_average.steps.0.from', 'PLAY_THE_PATTERN.patterns.first_close_above_average.steps.2.from']);
  });

  it('Part 2 holds every pattern\'s steps, and is frozen data all the way down', () => {
    expect(Object.fromEntries(Object.entries(PLAY_THE_PATTERN.patterns).map(([name, p]) => [name, p.steps.length]))).toEqual({ pullback_resume: 6, breakout: 6, first_close_above_average: 5, failed_breakdown_reclaim: 4 });
    const thawed = (v, at) => (v === null || typeof v !== 'object' ? [] : [...(Object.isFrozen(v) ? [] : [at]), ...Object.entries(v).flatMap(([k, x]) => thawed(x, `${at}.${k}`))]);
    expect(Object.entries(LINES).flatMap(([name, v]) => thawed(v, name))).toEqual([]);
  });
});
