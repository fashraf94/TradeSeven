// api/_utils/plainLines/oldAndNew.test.js
//
// Plain plan ideas, words version 2: WHAT PASSED BEFORE STILL PASSES, BUT FOR THE NEW REFUSALS (the build page of 29 Dec
// 2026, the end of its section 7). The rules as they stood before this build run beside the rules as they stand now: over
// every line of the folder's tests, and over the tables of readings.test.js. EVERY LINE OF THE FOLDER'S TESTS WHOSE ANSWER
// CHANGED STANDS BELOW, with the page's letter that changed it: a line that is not listed fails the test, and so does a
// listed line that no longer changes.
//
// THE OLD RULES are main's own checks.js and tradeWords.js (commit fbe228f51, where this branch began), kept as
// __fixtures__/checksBefore.js and tradeWordsBefore.js: the same text but for the paths they load by, held by their hashes.
// They load what this build left alone (numbers.js, tail.js, the form's honesty rules, the two stock lists).
// THE LINES are __fixtures__/recordedLines.json: `onMain`, every different line main's tests of this folder gave the checks,
// each with the answer MAIN'S OWN CODE gave when it was recorded; `since`, the lines this build added to those tests, with
// the old rules' answer. Every one is made up.
//
// A later change of the rules moves the lists here, line by line; or this file goes, once nobody asks what version 2 moved.

import { describe, it, expect, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as now from './checks.js';
import * as before from './__fixtures__/checksBefore.js';
import { closeDayWordsOf, plainInputOf, priceClauseOf } from './lines.js';
import { FORM_PRICE_DIRECTIONS, FORM_PRICE_MOVE_PERCENTS } from '../../../src/constants/sharedResearch.js';
import { STORED_QUESTION, STORED_TESTS, formOf } from './__fixtures__/forms.js';
import { COMPANIES, PAGE_PRICE_ROW, PAGE_ROWS, PRICE_VALUE, ROWS, TAIL_PRICE_ROWS, TAIL_ROWS } from './__fixtures__/lineRows.js';

// Each recorded line goes through both sets of rules, about 3 seconds alone: near the default 5 seconds on a busy machine.
vi.setConfig({ testTimeout: 30_000 });

const HERE = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__');
const read = (name) => readFileSync(path.join(HERE, name), 'utf8').replace(/\r\n/g, '\n');
const recorded = JSON.parse(read('recordedLines.json'));

const saidOf = ({ refused }) => (refused === null ? 'shown' : `${refused.reason}/${refused.category}`);
/** One recorded line through one set of rules. */
function checked(rules, [kind, company, route, stored, field, , , names]) {
  const [symbol, name] = recorded.companies[company];
  const [text, figure, day] = recorded.stored[stored];
  const leftOut = field !== null && typeof field === 'object' && field.left === 'out';
  return rules.checkPlainLine(kind, leftOut ? undefined : field, { company: rules.companyOf({ symbol, name }), route, stored: { text, figure, day }, ...(names === undefined ? {} : { names: recorded.names[names] }) });
}
/** One row of the tables through one set of rules. */
const rowThrough = (rules, [who, stored, plain, , more = {}]) => saidOf(rules.checkPlainLine(more.kind ?? 'test', plain, {
  company: rules.companyOf(COMPANIES[who]), route: 'idea', stored: { text: stored, figure: more.figure ?? null, day: more.day ?? null },
}));
const ofModel = Object.keys(ROWS).filter((rule) => rule !== 'h');

/** The refusals this build brings, by the page's letter: b and i, g, f and j (h is the price test's own, below). */
const NEW_REFUSALS = ['no_event/said_none', 'no_event/only_when_due', 'no_event/one_of_two', 'stale_time/moving_stretch', 'stale_time/today', 'number/part_in_words', 'number/deadline_without_day'];
/** What an old refusal may turn into a shown line, and the page's letter that lets it by. */
const LET_BY = {
  'too_long/over_90': 'a', 'abbreviation/capitals': 'c, d', 'abbreviation/capital_and_figure': 'c', 'shape/begins_with': 'c', 'shape/end_mark': 'd', 'shape/more_than_one_sentence': 'd', 'other_company/listed': 'd', 'number/written_out': 'e, g',
};

describe('the old rules are main\'s', () => {
  const PATHS = [['\'../../../../src/', '\'../../../src/'], ['\'../../sharedResearch/', '\'../sharedResearch/'], ['\'../tail.js\'', '\'./tail.js\''], ['\'../numbers.js\'', '\'./numbers.js\''], ['\'./tradeWordsBefore.js\'', '\'./tradeWords.js\'']];
  it.each([
    ['checksBefore.js', '040f6078f40f0a114b7cb4b72945e8701a35ce7232a77cd4c25e5db3e12dfb1b', 8],
    ['tradeWordsBefore.js', '8931048e607688b2252840710d9af00b012de7d3c4efcf26cf18b558227e7554', 0],
  ])('%s is the file of that commit, byte for byte, once the paths it loads by are put back', (name, hash, loads) => {
    let moved = 0;
    const text = read(name).split('\n').map((line) => {
      const swap = /^import .* from '/.test(line) ? PATHS.find(([here]) => line.includes(here)) : undefined;
      if (swap === undefined) return line;
      moved += 1;
      return line.replace(swap[0], swap[1]);
    }).join('\n');
    expect(moved).toBe(loads);
    expect(createHash('sha256').update(text, 'utf8').digest('hex')).toBe(hash);
  });
  it('and they answer as main answered: every recorded line, with its reason, its category and what was dropped from its end', () => {
    expect([recorded.onMain.length, recorded.since.length]).toEqual([764, 34]);
    for (const line of [...recorded.onMain, ...recorded.since]) {
      const answer = checked(before, line);
      expect([saidOf(answer), answer.trimmed], JSON.stringify(line)).toEqual([line[5], line[6]]);
    }
    // the lines are of every kind: some were shown, and each old reason but the caller's own is among them
    const reasons = new Set(recorded.onMain.map((line) => line[5].split('/')[0]));
    expect([...reasons].sort()).toEqual(['abbreviation', 'missing', 'number', 'other_company', 'shape', 'shown', 'speaks_of_player', 'too_long', 'trade_word']);
    expect(recorded.onMain.filter((line) => line[5] === 'shown').length).toBeGreaterThan(200);
  });
});

/** A line as the lists below name it: whole up to 80 characters, else its first 46; with its length in characters. */
const named = (line) => { const letters = [...line]; return [letters.length > 80 ? letters.slice(0, 46).join('') : line, letters.length]; };
const FIGURE = STORED_TESTS.figure.text;
const DATE = STORED_TESTS.date.text;
const ALL_KINDS = 'the kettle boils and less revenue with 40 cups';

/**
 * EVERY LINE OF THE FOLDER'S TESTS WHOSE ANSWER CHANGED: the page's letter, the stored line, the plain line, its length,
 * the old answer and the new one. First the lines main's tests held, then the ones this build added to them.
 */
const CHANGED = {
  onMain: [
    // (a) refused above 120 now, not above 90; the category says so
    ['a', FIGURE, 'the kettle boils more slowly than before xxxxx', 1541, 'too_long/over_90', 'too_long/over_120'],
    ['a', FIGURE, `the kettle boils more slowly than ${'x'.repeat(12)}`, 91, 'too_long/over_90', 'shown'],
    ['a', FIGURE, `the kettle ${'\u{1D41A}'.repeat(35)}`, 91, 'too_long/over_90', 'shown'],
    ['a', FIGURE, `Zentrobe Sheds keeps its kettle ${'x'.repeat(14)}`, 91, 'too_long/over_90', 'shown'],
    ['a', FIGURE, `the kettle boils ${'x'.repeat(29)}`, 158, 'too_long/over_90', 'too_long/over_120'],
    ['a', FIGURE, ALL_KINDS, 221, 'too_long/over_90', 'too_long/over_120'],
    // (c) "IT" in capitals is a word for the rule of abbreviations, not the "It" a clause may not begin with
    ['c', FIGURE, 'IT boils more slowly than before', 32, 'shape/begins_with', 'abbreviation/capitals'],
    // (c) a capital word the stored line writes the same way passes, and the word list still refuses its own
    ['c', 'Zentrobe Sheds sells below $1.2 billion ARR.', 'the kettle brings in less than $1.2 billion ARR', 47, 'abbreviation/capitals', 'trade_word/list'],
    ['c', 'Zentrobe Sheds sells below $5 billion HKD.', 'the kettle brings in less than $5 billion HKD', 45, 'abbreviation/capitals', 'shown'],
    ['c', 'Zentrobe Sheds sells below CAD $50 million.', 'the kettle brings in less than CAD $50 million', 46, 'abbreviation/capitals', 'shown'],
    // (j) a month or a year is not the day: "has not opened its second yard by 2027-06-30"
    ['j', DATE, 'the lantern is not lit by June', 30, 'shown', 'number/deadline_without_day'],
    ['j', DATE, 'the lantern is not lit in 2027', 30, 'shown', 'number/deadline_without_day'],
  ],
  since: [
    ['a', FIGURE, `the kettle boils more slowly than ${'x'.repeat(12)}`, 120, 'too_long/over_90', 'shown'],
    ['a', FIGURE, `the kettle boils more slowly than ${'x'.repeat(12)}`, 121, 'too_long/over_90', 'too_long/over_120'],
    ['a', FIGURE, `the kettle ${'\u{1D41A}'.repeat(35)}`, 120, 'too_long/over_90', 'shown'],
    ['a', FIGURE, `the kettle ${'\u{1D41A}'.repeat(35)}`, 121, 'too_long/over_90', 'too_long/over_120'],
    ['a', FIGURE, `Zentrobe Sheds keeps its kettle ${'x'.repeat(14)}`, 120, 'too_long/over_90', 'shown'],
    ['a', FIGURE, `Zentrobe Sheds keeps its kettle ${'x'.repeat(14)}`, 121, 'too_long/over_90', 'too_long/over_120'],
    ['a', FIGURE, `the kettle boils ${'x'.repeat(29)}`, 120, 'too_long/over_90', 'shown'],
    ['a', FIGURE, ALL_KINDS, 231, 'too_long/over_90', 'too_long/over_120'],
    // (g) also where a number stood in the line: the reason that comes first is the one that counts
    ['g', FIGURE, 'the kettle boils this year', 26, 'shown', 'stale_time/moving_stretch'],
    ['g', FIGURE, `${ALL_KINDS} this year`, 56, 'number/digit', 'stale_time/moving_stretch'],
    ['g', STORED_QUESTION.text, 'Does the lantern still burn through the night today?', 52, 'shown', 'stale_time/today'],
    ['g', STORED_QUESTION.text, 'Does the lantern still burn through the night as a sure thing twice today?', 74, 'number/written_out', 'stale_time/today'],
    // (b) and (i), before the shape
    ['b', STORED_TESTS.news.text, 'none', 4, 'shape/no_words', 'no_event/said_none'],
    ['b', 'Zentrobe Sheds\' second yard is not expected before 2028.', ALL_KINDS, 232, 'shape/semicolon', 'no_event/only_when_due'],
    ['i', 'Zentrobe Sheds loses its yard, or stops selling sheds.', ALL_KINDS, 232, 'shape/semicolon', 'no_event/one_of_two'],
  ],
};

describe('every line of the folder\'s tests, by the old rules and by the new ones', () => {
  it.each(['onMain', 'since'])('%s: the lines whose answer changed are the ones listed, and no other', (part) => {
    const changed = recorded[part].flatMap((line) => {
      const [was, is] = [saidOf(checked(before, line)), saidOf(checked(now, line))];
      return was === is ? [] : [[recorded.stored[line[3]][0], ...named(line[4]), was, is]];
    });
    const sorted = (rows) => rows.map((row) => JSON.stringify(row)).sort();
    expect(sorted(changed)).toEqual(sorted(CHANGED[part].map(([, ...row]) => row)));
    expect(changed).toHaveLength({ onMain: 12, since: 15 }[part]);
  });
  it('a line whose answer did not change is shown word for word as before, with the same end dropped', () => {
    for (const line of [...recorded.onMain, ...recorded.since]) {
      const [was, is] = [checked(before, line), checked(now, line)];
      if (saidOf(was) === saidOf(is)) expect(is, JSON.stringify(line)).toEqual(was);
    }
  });
});

describe('WHAT PASSED BEFORE STILL PASSES, but for the new refusals', () => {
  /** Every line there is: the recorded ones, the tables of the rules, and the plan thread's own rows. */
  const all = [
    ...[...recorded.onMain, ...recorded.since].map((line) => [JSON.stringify(line), saidOf(checked(before, line)), saidOf(checked(now, line))]),
    ...ofModel.flatMap((rule) => [...ROWS[rule].refused, ...ROWS[rule].passes]).map((row) => [row.slice(0, 3).join(' | '), rowThrough(before, row), rowThrough(now, row)]),
    ...[...PAGE_ROWS, ...TAIL_ROWS].map(([stored, plain]) => [`${stored} | ${plain}`, rowThrough(before, ['washers', stored, plain]), rowThrough(now, ['washers', stored, plain])]),
  ];
  it('a line that was shown is shown, or refused by a rule of b, f, g, i or j; and by the letter of e, "three months" beside a three the stored line counts with', () => {
    const stopped = all.filter(([, was, is]) => was === 'shown' && is !== 'shown');
    // e's own letter: "it does not pass when the stored line counts quarters". The old rules let these by, because "three straight quarters" holds a three
    const byLetterE = stopped.filter(([, , is]) => !NEW_REFUSALS.includes(is));
    expect(byLetterE).toEqual([
      ['Quillon ships fewer boats for three straight quarters.', 'Quillon Boats sells fewer boats for three months'], ['Quillon\'s sales fall in each of its next three quarterly reports.', 'Quillon Boats sells less for three months'],
      ['Quillon\'s sales fall in each of its next three reports.', 'Quillon Boats sells less for three months'], ['Quillon\'s boat sales fall for another quarter, after three poor ones.', 'Quillon Boats sells fewer boats for three months'],
    ].map(([stored, plain]) => [`boats | ${stored} | ${plain}`, 'shown', 'number/written_out']));
    // each new refusal but the model's own "none" stops lines the old rules showed
    expect([...new Set(stopped.map(([, , is]) => is))].sort()).toEqual([...NEW_REFUSALS.filter((r) => r !== 'no_event/said_none'), 'number/written_out'].sort());
    expect(all.filter(([, was]) => was === 'shown').length).toBeGreaterThan(300);
  });
  it('a line that was refused is shown only by a, c, d, e or g', () => {
    const opened = all.filter(([, was, is]) => was !== 'shown' && is === 'shown');
    expect([...new Set(opened.map(([, was]) => was))].sort()).toEqual(Object.keys(LET_BY).sort());
  });
  it('and what each rule\'s own table holds: how many of its refused lines the old rules showed, how many of its near misses they refused', () => {
    const count = Object.fromEntries(ofModel.map((rule) => [rule, [
      ROWS[rule].refused.filter((row) => rowThrough(before, row) === 'shown').length,
      ROWS[rule].passes.filter((row) => rowThrough(before, row) !== 'shown').length,
    ]]));
    expect(count).toEqual({ a: [0, 7], b: [21, 0], c: [0, 9], d: [0, 10], e: [4, 50], f: [20, 0], g: [10, 2], i: [51, 0], j: [118, 0] });
  });
});

describe('h: a price test, whose line is code\'s', () => {
  /** priceClauseOf as main had it (lines.js of that commit, letter for letter). */
  function priceClauseBefore({ company, test }) {
    if (test.check !== 'price') return { why: 'not_a_price_test' };
    const v = test.value ?? {};
    if (!FORM_PRICE_MOVE_PERCENTS.includes(v.percent)) return { why: 'no_percent' };
    if (!FORM_PRICE_DIRECTIONS.includes(v.direction)) return { why: 'no_direction' };
    const day = closeDayWordsOf(v.closeDate);
    if (day === null) return { why: 'no_close_day' };
    // the approved words are "{company}'s stock ...": a name that already ends in "'s" has no approved form (the build's report)
    if (!company.short || /['\u2019]s$/i.test(company.short)) return { why: 'name_ends_in_s_mark' };
    return { clause: `${company.short}'s stock ${v.direction} ${v.percent}% from its ${day} close` };
  }
  it('the folder\'s price test, at every percent and in both directions: the same words as before', () => {
    const input = plainInputOf(formOf({ kind: 'price' }));
    for (const percent of FORM_PRICE_MOVE_PERCENTS) {
      for (const direction of FORM_PRICE_DIRECTIONS) {
        const test = { ...input.test, value: { ...input.test.value, percent, direction } };
        const answer = priceClauseOf({ company: input.company, test });
        expect(answer).toEqual(priceClauseBefore({ company: input.company, test }));
        expect(answer.clause).toMatch(/^Zentrobe Sheds's stock (?:falls|rises) \d+% from its /);
      }
    }
  });
  it('the old rule wrote its line whatever the text said; the new one writes the same line, or none', () => {
    const texts = [...ROWS.h.refused, ...ROWS.h.passes, ...[PAGE_PRICE_ROW, ...TAIL_PRICE_ROWS].map((row) => ['washers', ...row])];
    for (const [who, text, answer] of texts) {
      const about = { company: now.companyOf(COMPANIES[who]), test: { check: 'price', text, value: PRICE_VALUE } };
      const was = priceClauseBefore(about);
      expect(was.clause, text).toMatch(/'s stock falls 15% from its Dec 9 close$/);
      expect(priceClauseOf(about), text).toEqual(answer === 'shown' ? was : { reason: 'no_event', why: 'not_only_the_stock' });
    }
    expect(texts.length).toBeGreaterThan(24);
  });
});
