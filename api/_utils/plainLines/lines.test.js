// api/_utils/plainLines/lines.test.js
//
// Plain plan ideas, Part B: THE PLAIN LINES OF ONE PLAN (lines.js): what the call is given, the hashes, the price test's
// line by code, the stored record, the followed copy and what a screen is sent. Made-up forms only (__fixtures__/forms.js);
// the lines the "model" returns here are filler about kettles and lanterns, never a plan's test in plain words.

import { describe, it, expect } from 'vitest';
import {
  PLAIN_LINES_SCHEMA, ROW_CASES, routeWordOf, plainInputOf, testHashOf, questionHashOf, closeDayWordsOf, priceClauseOf,
  plainLinesOf, isPlainLines, writtenFor, rowCaseOf, plainViewOf, followedCopyOf,
} from './lines.js';
import { companyOf } from './checks.js';
import { ZENTROBE, STORED_TESTS, STORED_QUESTION, TYPED_WORDS, formOf } from './__fixtures__/forms.js';

const LINE = 'the kettle boils more slowly than before';
const ASKED = 'Does the lantern still burn through the night?';
const shown = (line) => ({ written: line, trimmed: null, refused: null, shown: line });
const refused = (line, reason, category) => ({ written: line, trimmed: null, refused: { reason, category }, shown: null });
const CALL = { made: true, why: null, failed: null, timedOut: false, model: 'claude-sonnet-5-5', inputTokens: 900, outputTokens: 40, costUsd: 0.0022, elapsedMs: 1800, budgetMs: 6000 };
const recordOf = (form, { test = shown(LINE), testBy = 'model', question = shown(ASKED), call = CALL } = {}) => plainLinesOf({
  form, input: plainInputOf(form), test, testBy, question, call, wordsVersion: 1, startedAt: '2026-12-27T20:00:01.000Z', at: '2026-12-27T20:00:03.000Z',
});

describe('where the plan came from, as the one word the call is told', () => {
  it.each([
    ['typed words the read step routed as an idea', formOf({ route: 'idea' }), null, 'idea'],
    ['typed words the read step routed as an area', formOf({ route: 'direction' }), null, 'area'],
    ['an offered direction: an area, the player stated nothing', formOf({ route: 'direction' }), 'offer-7', 'area'],
    ['an offered direction, whatever the route reads', formOf({ route: 'idea' }), 'offer-7', 'area'],
    ['typed words the read step routed to one company', formOf({ route: 'one_company' }), null, 'company'],
    ['a ticker', formOf({ read: 'ticker', route: 'one_company' }), null, 'company'],
    ['a company the research did not put forward', formOf({ route: 'idea', putForward: false }), null, 'company'],
    ['a company the research did not put forward, on an offered direction', formOf({ route: 'direction', putForward: false }), 'offer-7', 'company'],
  ])('%s', (_name, form, offerId, word) => {
    expect(routeWordOf(form, offerId)).toBe(word);
    expect(plainInputOf(form, { offerId }).route).toBe(word);
  });
});

describe('WHAT THE CALL IS GIVEN, and nothing else', () => {
  it.each([
    ['figure', { check: 'figure', text: STORED_TESTS.figure.text, value: { figure: '1,121 sheds' }, figure: '1,121 sheds', day: null }],
    ['date', { check: 'date', text: STORED_TESTS.date.text, value: { date: '2027-06-30' }, figure: null, day: '2027-06-30' }],
    ['news', { check: 'news', text: STORED_TESTS.news.text, value: null, figure: null, day: null }],
    ['price', { check: 'price', text: STORED_TESTS.price.text, value: { ...STORED_TESTS.price.value }, figure: null, day: null }],
  ])('a stored test of kind %s', (kind, test) => {
    const input = plainInputOf(formOf({ kind }));
    expect(input).toEqual({ company: companyOf(ZENTROBE), route: 'idea', test, question: { text: STORED_QUESTION.text } });
  });
  it('holds none of the player\'s typed words, the model\'s line on the route, a finding, a source, a peer or the next check', () => {
    for (const kind of ['figure', 'date', 'news', 'price']) {
      for (const route of ['idea', 'direction', 'one_company']) {
        const written = JSON.stringify(plainInputOf(formOf({ kind, route })), (_k, v) => (v instanceof Set ? [...v] : v));
        expect(written, `${kind}/${route}`).not.toContain('XYZZY');
        expect(written).not.toContain(TYPED_WORDS);
        expect(written).not.toContain('Quillfeather');
      }
    }
  });
  it.each([
    ['a form still running', formOf({ over: { state: 'running' } })],
    ['a form that ended without a plan', formOf({ over: { state: 'incomplete' } })],
    ['no chosen company', formOf({ over: { choice: null } })],
    ['a test that is not filled', formOf({ over: { fields: { ...formOf().fields, wrongIf: { state: 'not_verified', text: null, check: null, value: null } } } })],
    ['a test of no known kind', formOf({ over: { fields: { ...formOf().fields, wrongIf: { ...STORED_TESTS.news, check: 'hunch' } } } })],
    ['a question that is not filled', formOf({ over: { fields: { ...formOf().fields, question: { state: 'not_verified', text: null } } } })],
    ['no form', null],
  ])('no plain lines for %s', (_name, form) => {
    expect(plainInputOf(form)).toBeNull();
  });
});

describe('the hashes of the stored lines', () => {
  it('a stored test hashes by its kind, its text and its value, whatever order its keys were written in', () => {
    const a = { state: 'filled', check: 'price', text: 'shares fall', value: { percent: 20, direction: 'falls', close: 41.5, closeDate: '2026-12-21', level: 33.2 } };
    const b = { value: { level: 33.2, closeDate: '2026-12-21', close: 41.5, direction: 'falls', percent: 20 }, text: 'shares fall', check: 'price', reason: null, state: 'filled' };
    expect(testHashOf(a)).toMatch(/^[0-9a-f]{64}$/);
    expect(testHashOf(b)).toBe(testHashOf(a));
  });
  // each part of a stored test, changed alone
  it.each([
    ['its text', { text: 'shares fall further' }],
    ['its kind', { check: 'news' }],
    ['its percent', { value: { percent: 25, direction: 'falls', closeDate: '2026-12-21' } }],
    ['its direction', { value: { percent: 20, direction: 'rises', closeDate: '2026-12-21' } }],
    ['its close day', { value: { percent: 20, direction: 'falls', closeDate: '2026-12-22' } }],
    ['its value gone', { value: null }],
  ])('a stored test hashes differently when only %s changes', (_name, change) => {
    const stored = { check: 'price', text: 'shares fall', value: { percent: 20, direction: 'falls', closeDate: '2026-12-21' } };
    expect(testHashOf({ ...stored, ...change })).not.toBe(testHashOf(stored));
  });
  it('a figure and a day each move the hash', () => {
    expect(testHashOf({ check: 'figure', text: 't', value: { figure: '1,121' } })).not.toBe(testHashOf({ check: 'figure', text: 't', value: { figure: '1,122' } }));
    expect(testHashOf({ check: 'date', text: 't', value: { date: '2027-06-30' } })).not.toBe(testHashOf({ check: 'date', text: 't', value: { date: '2027-07-30' } }));
  });
  it('a stored question hashes by its text alone', () => {
    expect(questionHashOf({ state: 'filled', text: 'q' })).toBe(questionHashOf({ text: 'q', reason: null }));
    expect(questionHashOf({ text: 'q' })).not.toBe(questionHashOf({ text: 'q?' }));
    expect(questionHashOf({ text: 'q' })).not.toBe(testHashOf({ check: null, text: 'q', value: null }));
  });
  it('a missing line still hashes, and never as a stored one', () => {
    expect(testHashOf(undefined)).toMatch(/^[0-9a-f]{64}$/);
    expect(testHashOf(undefined)).not.toBe(testHashOf(STORED_TESTS.news));
    expect(questionHashOf(null)).not.toBe(questionHashOf(STORED_QUESTION));
  });
});

describe('THE PRICE TEST\'S LINE, by code: the approved words, as a clause', () => {
  const input = (value, company = ZENTROBE) => ({ company: companyOf(company), test: { check: 'price', text: 'The stock moves as far as the plan said.', value } });
  it('the day is the month and the day, with no weekday and no year', () => {
    expect(closeDayWordsOf('2026-12-21')).toBe('Dec 21');
    expect(closeDayWordsOf('2027-01-04')).toBe('Jan 4');
    expect(closeDayWordsOf('2027-09-30')).toBe('Sep 30');
    expect(closeDayWordsOf('2027-05-07')).toBe('May 7');
  });
  it('every month by its short name', () => {
    const months = Array.from({ length: 12 }, (_v, i) => closeDayWordsOf(`2027-${String(i + 1).padStart(2, '0')}-15`));
    expect(months).toEqual(['Jan 15', 'Feb 15', 'Mar 15', 'Apr 15', 'May 15', 'Jun 15', 'Jul 15', 'Aug 15', 'Sep 15', 'Oct 15', 'Nov 15', 'Dec 15']);
  });
  it.each([
    ['falls', 20, '2026-12-21', 'Zentrobe Sheds\'s stock falls 20% from its Dec 21 close'],
    ['rises', 20, '2026-12-21', 'Zentrobe Sheds\'s stock rises 20% from its Dec 21 close'],
    ['falls', 10, '2027-01-04', 'Zentrobe Sheds\'s stock falls 10% from its Jan 4 close'],
    ['rises', 15, '2027-03-09', 'Zentrobe Sheds\'s stock rises 15% from its Mar 9 close'],
    ['falls', 25, '2027-09-30', 'Zentrobe Sheds\'s stock falls 25% from its Sep 30 close'],
  ])('%s %s%% from %s', (direction, percent, closeDate, clause) => {
    expect(priceClauseOf(input({ percent, direction, close: 41.5, closeDate, level: 33.2 }))).toEqual({ clause });
  });
  it('is a clause: no full stop, no capital of its own, and it holds neither the close nor the level', () => {
    const { clause } = priceClauseOf(plainInputOf(formOf({ kind: 'price' })));
    expect(clause).toBe('Zentrobe Sheds\'s stock falls 20% from its Dec 21 close');
    expect(clause).not.toMatch(/[.!?]$/);
    expect(clause).not.toContain('41.5');
    expect(clause).not.toContain('33.2');
  });
  it('the company is called by its short name', () => {
    expect(priceClauseOf(input({ percent: 20, direction: 'falls', closeDate: '2026-12-21' }, { symbol: 'KTLC', name: 'Kettle.com, Inc.' })).clause).toBe('Kettle.com\'s stock falls 20% from its Dec 21 close');
  });
  it.each([
    ['a percent off the list', { percent: 12, direction: 'falls', closeDate: '2026-12-21' }, 'no_percent'],
    ['no percent', { direction: 'falls', closeDate: '2026-12-21' }, 'no_percent'],
    ['a direction off the list', { percent: 20, direction: 'drops', closeDate: '2026-12-21' }, 'no_direction'],
    ['no close day', { percent: 20, direction: 'falls', closeDate: null }, 'no_close_day'],
    ['a close day that is no day', { percent: 20, direction: 'falls', closeDate: 'Dec 21' }, 'no_close_day'],
    ['no value', null, 'no_percent'],
  ])('no line, with why: %s', (_name, value, why) => {
    expect(priceClauseOf(input(value))).toEqual({ why });
  });
  it('a name that already ends in an apostrophe and s has no approved form: no line', () => {
    for (const name of ['Kettle\'s', 'Lantern Maker\'s Inc.', `Kettle${String.fromCodePoint(0x2019)}s`]) {
      expect(priceClauseOf(input({ percent: 20, direction: 'falls', closeDate: '2026-12-21' }, { symbol: 'KTLS', name })), name).toEqual({ why: 'name_ends_in_s_mark' });
    }
  });
  it('a test of another kind is not code\'s to write', () => {
    expect(priceClauseOf({ company: companyOf(ZENTROBE), test: { check: 'figure', text: 't', value: { figure: '1' } } })).toEqual({ why: 'not_a_price_test' });
  });
});

describe('THE STORED RECORD: beside the form, never inside it', () => {
  it('its field names, for the test and for the question', () => {
    const form = formOf({ kind: 'figure', route: 'direction' });
    expect(recordOf(form, { test: { written: `${LINE}"}`, trimmed: 'closers', refused: null, shown: LINE }, question: refused('Does the lantern burn', 'shape', 'no_question_mark') })).toEqual({
      schema: 'plain-lines/1',
      wordsVersion: 1,
      state: 'done',
      startedAt: '2026-12-27T20:00:01.000Z',
      at: '2026-12-27T20:00:03.000Z',
      route: 'area',
      call: { made: true, why: null, failed: null, timedOut: false, model: 'claude-sonnet-5-5', inputTokens: 900, outputTokens: 40, costUsd: 0.0022, elapsedMs: 1800, budgetMs: 6000 },
      test: { by: 'model', written: `${LINE}"}`, trimmed: 'closers', refused: null, shown: LINE, hash: testHashOf(form.fields.wrongIf), keeps: false },
      question: { by: 'model', written: 'Does the lantern burn', trimmed: null, refused: { reason: 'shape', category: 'no_question_mark' }, shown: null, hash: questionHashOf(form.fields.question) },
    });
    expect(PLAIN_LINES_SCHEMA).toBe('plain-lines/1');
  });
  it('a price test: the line is code\'s, and nothing was written by a model', () => {
    const form = formOf({ kind: 'price' });
    const { clause } = priceClauseOf(plainInputOf(form));
    const record = recordOf(form, { test: { written: null, trimmed: null, refused: null, shown: clause }, testBy: 'code' });
    expect(record.test).toEqual({ by: 'code', written: null, trimmed: null, refused: null, shown: clause, hash: testHashOf(form.fields.wrongIf), keeps: true });
    expect(record.question.by).toBe('model');
  });
  it('a call that was not made says why, and holds no cost', () => {
    const missing = { written: null, trimmed: null, refused: { reason: 'missing', category: 'no_time' }, shown: null };
    const record = recordOf(formOf(), { test: missing, question: missing, call: { made: false, why: 'no_time', budgetMs: 0 } });
    expect(record.call).toEqual({ made: false, why: 'no_time', failed: null, timedOut: false, model: null, inputTokens: null, outputTokens: null, costUsd: null, elapsedMs: null, budgetMs: 0 });
    expect(record.test.refused).toEqual({ reason: 'missing', category: 'no_time' });
    expect(record.test.shown).toBeNull();
  });
  it('holds no word of the form but the two hashes: not the stored test, not the question, not the typed words', () => {
    const form = formOf({ kind: 'figure' });
    const written = JSON.stringify(recordOf(form));
    expect(written).not.toContain(form.fields.wrongIf.text);
    expect(written).not.toContain(form.fields.question.text);
    expect(written).not.toContain('XYZZY');
    expect(written).not.toContain(ZENTROBE.name);
  });
  it('leaves the form exactly as it was', () => {
    const form = formOf({ kind: 'date' });
    const before = structuredClone(form);
    recordOf(form);
    plainInputOf(form);
    expect(form).toEqual(before);
  });
  it('refuses a route word that is not one of the three', () => {
    const form = formOf();
    expect(() => plainLinesOf({ form, input: { ...plainInputOf(form), route: 'thought' }, test: shown(LINE), testBy: 'model', question: shown(ASKED), call: CALL, wordsVersion: 1, startedAt: 'a', at: 'b' })).toThrow(/route word/);
  });
  it('a cost is kept to a millionth of a dollar; a count that is no count is not kept', () => {
    const record = recordOf(formOf(), { call: { ...CALL, costUsd: 0.00224449999, inputTokens: -3, elapsedMs: 12.5 } });
    expect(record.call.costUsd).toBe(0.002244);
    expect(record.call.inputTokens).toBeNull();
    expect(record.call.elapsedMs).toBeNull();
  });
  it('knows a record by its shape, and whether it was written from the stored lines as they are now', () => {
    const form = formOf();
    const record = recordOf(form);
    expect(isPlainLines(record)).toBe(true);
    expect(isPlainLines(null)).toBe(false);
    expect(isPlainLines({ ...record, schema: 'plain-lines/0' })).toBe(false);
    expect(isPlainLines({ schema: PLAIN_LINES_SCHEMA })).toBe(false);
    expect(writtenFor(record, form)).toBe(true);
    expect(writtenFor(record, formOf({ kind: 'news' }))).toBe(false);
    expect(writtenFor(record, { ...form, fields: { ...form.fields, question: { state: 'filled', text: 'Another question?' } } })).toBe(false);
    expect(writtenFor(undefined, form)).toBe(false);
  });
});

describe('THE THREE CASES of the row and the guide\'s sheet', () => {
  it('are named', () => {
    expect(ROW_CASES).toEqual({ KEEPS_ALL: 'keeps_all', LEAVES_ONE_OUT: 'leaves_one_out', NO_PLAIN_LINE: 'no_plain_line' });
  });
  it.each([
    ['a stored test with no number: any clause keeps all', STORED_TESTS.news, LINE, 'keeps_all'],
    ['a figure test, and the clause holds none of its numbers', STORED_TESTS.figure, LINE, 'leaves_one_out'],
    ['a figure test, and the clause keeps each number, the month and the word', STORED_TESTS.figure, 'fewer than 1,121 kettles in the half year to June 2026', 'keeps_all'],
    ['by value, not spelling', STORED_TESTS.figure, 'fewer than 1121 kettles in the half year to Jun 2026', 'keeps_all'],
    ['one of the numbers is left out', STORED_TESTS.figure, 'fewer than 1,121 kettles in the half year to June', 'leaves_one_out'],
    ['a date test, and the clause holds no day', STORED_TESTS.date, LINE, 'leaves_one_out'],
    ['a date test, and the clause writes the day as a month and a day', STORED_TESTS.date, 'the lantern is not lit by June 30', 'keeps_all'],
    ['a date test, and the clause writes another day', STORED_TESTS.date, 'the lantern is not lit by June 29', 'leaves_one_out'],
    ['no clause', STORED_TESTS.news, null, 'no_plain_line'],
    ['an empty clause', STORED_TESTS.news, '  ', 'no_plain_line'],
  ])('%s', (_name, wrongIf, clause, expected) => {
    expect(rowCaseOf(clause, wrongIf)).toBe(expected);
  });
  it('a figure the stored test holds only in its figure field counts', () => {
    const wrongIf = { state: 'filled', check: 'figure', text: 'Zentrobe Sheds reports fewer sheds sold than a year before.', value: { figure: '1,121 sheds' } };
    expect(rowCaseOf(LINE, wrongIf)).toBe('leaves_one_out');
    expect(rowCaseOf('fewer than 1,121 kettles', wrongIf)).toBe('keeps_all');
  });
  it('a day the stored test holds only in its day field counts', () => {
    const wrongIf = { state: 'filled', check: 'date', text: 'Zentrobe Sheds has not opened its second yard by the day it named.', value: { date: '2027-06-30' } };
    expect(rowCaseOf(LINE, wrongIf)).toBe('leaves_one_out');
    expect(rowCaseOf('the lantern is not lit by June 30', wrongIf)).toBe('keeps_all');
    // only a date test has a day of its own: the same field on another kind is not read
    expect(rowCaseOf(LINE, { ...wrongIf, check: 'news' })).toBe('keeps_all');
  });
  it('the price test\'s own line keeps its percent and its close day: it is shown on the row', () => {
    const form = formOf({ kind: 'price' });
    const { clause } = priceClauseOf(plainInputOf(form));
    expect(rowCaseOf(clause, form.fields.wrongIf)).toBe('keeps_all');
  });
  it('a price test\'s line without its close day leaves one out', () => {
    expect(rowCaseOf('the kettle falls 20%', STORED_TESTS.price)).toBe('leaves_one_out');
  });
  it('A DAY\'S NUMBERS ANSWER FOR NO FIGURE: the bar and the day are two numbers, though both are 30', () => {
    const wrongIf = { state: 'filled', check: 'figure', text: 'Zentrobe Sheds sells fewer than 30 sheds by June 30.', value: { figure: '30 sheds' } };
    expect(rowCaseOf('the kettle sells fewer than 30 lanterns by June 30', wrongIf)).toBe('keeps_all');
    // the bar is dropped: the day's 30 does not stand in for it
    expect(rowCaseOf('the kettle sells fewer lanterns by June 30', wrongIf)).toBe('leaves_one_out');
    // the day is dropped
    expect(rowCaseOf('the kettle sells fewer than 30 lanterns', wrongIf)).toBe('leaves_one_out');
  });
  it('a day\'s month here and its number there are no day', () => {
    expect(rowCaseOf('the lantern sells 30 cups by June', STORED_TESTS.date)).toBe('leaves_one_out');
    expect(rowCaseOf('the lantern is 30% lit in June', STORED_TESTS.date)).toBe('leaves_one_out');
  });
  it('a day the stored text writes in words with its year is kept by the same day written as a month and a day', () => {
    const wrongIf = { state: 'filled', check: 'date', text: 'Zentrobe Sheds has not opened its second yard by June 30, 2027.', value: { date: '2027-06-30' } };
    expect(rowCaseOf('the lantern is not lit by June 30', wrongIf)).toBe('keeps_all');
    expect(rowCaseOf('the lantern is not lit by 30 June 2027', wrongIf)).toBe('keeps_all');
    expect(rowCaseOf('the lantern is not lit by June 30, 2028', wrongIf)).toBe('leaves_one_out');
    expect(rowCaseOf('the lantern is not lit in 2027', wrongIf)).toBe('leaves_one_out');
  });
  it('what is joined to a figure is part of it: a percent or a size written bare leaves one out', () => {
    const percent = { state: 'filled', check: 'figure', text: 'Zentrobe Sheds reports growth under 19%.', value: { figure: '19%' } };
    expect(rowCaseOf('the kettle grows by less than 19%', percent)).toBe('keeps_all');
    expect(rowCaseOf('the kettle grows by less than 19 percent', percent)).toBe('keeps_all');
    expect(rowCaseOf('the kettle grows by less than 19', percent)).toBe('leaves_one_out');
    const size = { state: 'filled', check: 'figure', text: 'Zentrobe Sheds reports sales below $1.2bn.', value: { figure: '$1.2bn' } };
    expect(rowCaseOf('the kettle brings in less than $1.2bn', size)).toBe('keeps_all');
    expect(rowCaseOf('the kettle brings in less than 1.2', size)).toBe('leaves_one_out');
  });
  // THE ROW HAS NO EXACT TEST BESIDE IT, so the clause there must say the test's own numbers: each row is a way a
  // number changed and the row still read "keeps all" (the review of 28 Dec 2026, LG-1 to LG-4, LG-7).
  const NO_BREAK = String.fromCharCode(0x2011);
  const TIMES_SIGN = String.fromCharCode(0xd7);
  const CENT_SIGN = String.fromCharCode(0xa2);
  const EURO_SIGN = String.fromCharCode(0x20ac);  const figureTest = (text, figure) => ({ state: 'filled', check: 'figure', text, value: { figure } });
  it.each([
    ['a stored bare 19, written "19 %"', figureTest('Zentrobe Sheds sells fewer than 19 sheds.', '19 sheds'), 'the kettle sells 19 % fewer lanterns', 'leaves_one_out'],
    ['a stored bare 19, written "19-percent"', figureTest('Zentrobe Sheds sells fewer than 19 sheds.', '19 sheds'), 'the kettle sells 19-percent fewer lanterns', 'leaves_one_out'],
    ['a stored "19-percent", written bare', figureTest('Zentrobe Sheds reports a 19-percent fall in sheds sold.', '19-percent'), 'the kettle falls by 19', 'leaves_one_out'],
    ['a stored "19-percent", written 19%', figureTest('Zentrobe Sheds reports a 19-percent fall in sheds sold.', '19-percent'), 'the kettle falls by 19%', 'keeps_all'],
    ['a stored "19 %", written bare', figureTest('Zentrobe Sheds reports sheds sold 19 % lower.', '19 %'), 'the kettle falls by 19', 'leaves_one_out'],
    ['a stored "$1.2 bn", written bare', figureTest('Zentrobe Sheds reports sales below $1.2 bn.', '$1.2 bn'), 'the kettle brings in below $1.2', 'leaves_one_out'],
    ['a stored "$1.2 trillion", written bare', figureTest('Zentrobe Sheds reports sales below $1.2 trillion.', '$1.2 trillion'), 'the kettle brings in below $1.2', 'leaves_one_out'],
    ['a stored "$1.2 trillion", written short', figureTest('Zentrobe Sheds reports sales below $1.2 trillion.', '$1.2 trillion'), 'the kettle brings in below $1.2tn', 'keeps_all'],
    ['a stored -5%, written 5%', figureTest('Zentrobe Sheds\' growth falls below -5%.', '-5%'), 'the kettle slows to below 5%', 'leaves_one_out'],
    ['a stored 5%, written -5%', figureTest('Zentrobe Sheds\' growth falls below 5%.', '5%'), 'the kettle slows to below -5%', 'leaves_one_out'],
    ['a stored -5%, written "minus 5%"', figureTest('Zentrobe Sheds\' growth falls below -5%.', '-5%'), 'the kettle slows to below minus 5%', 'keeps_all'],
    // NOTHING WRITTEN AGAINST A FIGURE IS LEFT UNREAD (the review of 28 Dec 2026, LJ-1 to LJ-7)
    ['a stored "2 pp", written bare (LJ-1)', figureTest('Zentrobe Sheds\' share falls by more than 2 pp.', '2 pp'), 'the kettle falls by more than 2', 'leaves_one_out'],
    ['a stored "2 pp", written as percentage points', figureTest('Zentrobe Sheds\' share falls by more than 2 pp.', '2 pp'), 'the kettle falls by more than 2 percentage points', 'keeps_all'],
    ['a stored "$3 M", written bare (LJ-1)', figureTest('Zentrobe Sheds reports sales below $3 M.', '$3 M'), 'the kettle brings in below $3', 'leaves_one_out'],
    ['a stored "$3 M", written short', figureTest('Zentrobe Sheds reports sales below $3 M.', '$3 M'), 'the kettle brings in below $3mn', 'keeps_all'],
    ['a stored "19-percent" with the hyphen that does not break, written bare (LJ-2)', figureTest(`Zentrobe Sheds reports a 19${NO_BREAK}percent fall in sheds sold.`, `19${NO_BREAK}percent`), 'the kettle falls by 19', 'leaves_one_out'],
    ['the same, written 19%', figureTest(`Zentrobe Sheds reports a 19${NO_BREAK}percent fall in sheds sold.`, `19${NO_BREAK}percent`), 'the kettle falls by 19%', 'keeps_all'],
    ['a stored minus written with the hyphen that does not break, written 5% (LJ-2)', figureTest(`Zentrobe Sheds' growth falls below ${NO_BREAK}5%.`, `${NO_BREAK}5%`), 'the kettle slows to below 5%', 'leaves_one_out'],
    ['the same, written "minus 5%"', figureTest(`Zentrobe Sheds' growth falls below ${NO_BREAK}5%.`, `${NO_BREAK}5%`), 'the kettle slows to below minus 5%', 'keeps_all'],
    ['a stored size word joined to its figure, written short (LJ-3)', figureTest('Zentrobe Sheds reports sales below $1.2billion.', '$1.2billion'), 'the kettle brings in below $1.2bn', 'keeps_all'],
    ['a stored times sign, written bare (LJ-4)', figureTest(`Zentrobe Sheds' debt passes 3${TIMES_SIGN} its sales.`, `3${TIMES_SIGN}`), 'the kettle debt passes 3 of its sales', 'leaves_one_out'],
    ['a stored times sign, written with an x', figureTest(`Zentrobe Sheds' debt passes 3${TIMES_SIGN} its sales.`, `3${TIMES_SIGN}`), 'the kettle debt passes 3x its sales', 'keeps_all'],
    ['two figures that may share a sign, the first written with it (LJ-5)', figureTest('Zentrobe Sheds sells 30 or 12% fewer sheds.', '30 or 12%'), 'the kettle sells 30% fewer or 12% fewer', 'leaves_one_out'],
    ['two figures that may share a sign, written the same way', figureTest('Zentrobe Sheds sells 30 or 12% fewer sheds.', '30 or 12%'), 'the kettle sells 30 or 12% fewer', 'keeps_all'],
    ['a figure and a size that only may be its own, written with it (LJ-5)', figureTest('Zentrobe Sheds sells fewer than 500 and 2 million sheds.', null), 'the kettle sells fewer than 500 million and 2 million', 'leaves_one_out'],
    ['a stored ".5%", written 5% (LJ-6)', figureTest('Zentrobe Sheds\' growth falls below .5%.', '.5%'), 'the kettle slows to below 5%', 'leaves_one_out'],
    ['a stored ".5%", written with its nought', figureTest('Zentrobe Sheds\' growth falls below .5%.', '.5%'), 'the kettle slows to below 0.5%', 'keeps_all'],
    ['stored cents, written as dollars (LJ-7)', figureTest('Zentrobe Sheds\' price falls below 50 cents.', '50 cents'), 'the kettle costs under $50', 'leaves_one_out'],
    ['stored cents, written with the cent sign', figureTest('Zentrobe Sheds\' price falls below 50 cents.', '50 cents'), `the kettle costs under 50${CENT_SIGN}`, 'keeps_all'],
    ['stored dollars, written as euros (LJ-7)', figureTest('Zentrobe Sheds\' price falls below $50.', '$50'), `the kettle costs under ${EURO_SIGN}50`, 'leaves_one_out'],
    ['stored euros, written bare', figureTest(`Zentrobe Sheds' price falls below ${EURO_SIGN}50.`, `${EURO_SIGN}50`), 'the kettle costs under 50', 'leaves_one_out'],
    ['a stored unit the code does not know, written bare', figureTest('Zentrobe Sheds\' load falls below 5 kg.', '5 kg'), 'the kettle weighs under 5', 'leaves_one_out'],
    ['a stored unit the code does not know, written the same', figureTest('Zentrobe Sheds\' load falls below 5 kg.', '5 kg'), 'the kettle weighs under 5kg', 'keeps_all'],    // one number, spelled two ways in the text and the figure field, is asked for once
    ['a size word in the text and its short form in the field, written with the word', figureTest('Zentrobe Sheds reports sales below $1.2 billion.', '$1.2bn'), 'the kettle brings in below $1.2 billion', 'keeps_all'],
    ['a size word in the text and its short form in the field, written short', figureTest('Zentrobe Sheds reports sales below $1.2 billion.', '$1.2bn'), 'the kettle brings in below $1.2bn', 'keeps_all'],
    ['a size word in the text and its short form in the field, written bare', figureTest('Zentrobe Sheds reports sales below $1.2 billion.', '$1.2bn'), 'the kettle brings in below $1.2', 'leaves_one_out'],
    // WHAT IS WRITTEN AGAINST A NUMBER IS READ TO ITS END (the review of 28 Dec 2026, fourth round, LM-1 to LM-9)
    ['stored euros after a size, written as dollars (LM-1)', figureTest('Zentrobe Sheds reports sales below 1.2 billion euros.', '1.2 billion euros'), 'the kettle brings in below $1.2bn', 'leaves_one_out'],
    ['stored euros after a size, written with the euro sign (LM-1)', figureTest('Zentrobe Sheds reports sales below 1.2 billion euros.', '1.2 billion euros'), `the kettle brings in below ${EURO_SIGN}1.2bn`, 'keeps_all'],
    ['stored dollars with a size, written as euros after it (LM-1)', figureTest('Zentrobe Sheds reports sales below $1.2 billion.', '$1.2 billion'), 'the kettle brings in below 1.2bn euros', 'leaves_one_out'],
    ['stored dollars, written with a euro sign and a space (LM-2)', figureTest('Zentrobe Sheds\' price falls below $50.', '$50'), `the kettle costs under ${EURO_SIGN} 50`, 'leaves_one_out'],
    ['a stored euro sign and a space, written as dollars (LM-2)', figureTest(`Zentrobe Sheds' price falls below ${EURO_SIGN} 50.`, `${EURO_SIGN} 50`), 'the kettle costs under $50', 'leaves_one_out'],
    ['a stored euro sign and a space, written joined (LM-2)', figureTest(`Zentrobe Sheds' price falls below ${EURO_SIGN} 50.`, `${EURO_SIGN} 50`), `the kettle costs under ${EURO_SIGN}50`, 'keeps_all'],
    ['a stored money code, written as dollars (LM-3)', figureTest('Zentrobe Sheds\' price falls below CHF 50.', 'CHF 50'), 'the kettle costs under $50', 'leaves_one_out'],
    ['a stored money code before, written after (LM-3)', figureTest('Zentrobe Sheds\' price falls below CHF 50.', 'CHF 50'), 'the kettle costs under 50 CHF', 'keeps_all'],
    ['a stored size with a slash, written bare (LM-4)', figureTest('Zentrobe Sheds reports sales below $3 bn/year.', '$3 bn/year'), 'the kettle brings in below $3', 'leaves_one_out'],
    ['a stored size with a slash, written the same way (LM-4)', figureTest('Zentrobe Sheds reports sales below $3 bn/year.', '$3 bn/year'), 'the kettle brings in below $3bn/year', 'keeps_all'],
    ['a stored number in words with a percent, written bare (LM-5)', figureTest('Zentrobe Sheds\' sales fall by two percent.', 'two percent'), 'the kettle falls by two', 'leaves_one_out'],
    ['a stored number in words with a percent, written with it (LM-5)', figureTest('Zentrobe Sheds\' sales fall by two percent.', 'two percent'), 'the kettle falls by two percent', 'keeps_all'],
    ['a stored bare number in words, written with a percent (LM-5)', figureTest('Zentrobe Sheds sells fewer than two sheds.', 'two sheds'), 'the kettle sells two percent fewer lanterns', 'leaves_one_out'],
    ['stored "US cents", written as dollars (LM-6)', figureTest('Zentrobe Sheds\' price falls below 50 US cents.', '50 US cents'), 'the kettle costs under $50', 'leaves_one_out'],
    ['stored "US cents", written as cents (LM-6)', figureTest('Zentrobe Sheds\' price falls below 50 US cents.', '50 US cents'), 'the kettle costs under 50 cents', 'keeps_all'],
    ['stored "euro cents", written as euros (LM-6)', figureTest('Zentrobe Sheds\' price falls below 50 euro cents.', '50 euro cents'), `the kettle costs under ${EURO_SIGN}50`, 'leaves_one_out'],
    ['stored yuan, written as dollars (LM-7)', figureTest('Zentrobe Sheds\' price falls below 50 yuan.', '50 yuan'), 'the kettle costs under $50', 'leaves_one_out'],
    ['a stored size in the plural, written bare (LM-7)', figureTest('Zentrobe Sheds sells fewer than 5 millions of sheds.', '5 millions'), 'the kettle sells fewer than 5 lanterns', 'leaves_one_out'],
    ['a stored -5% written "minus-5%", written 5% (LM-8)', figureTest('Zentrobe Sheds\' growth falls below minus-5%.', 'minus-5%'), 'the kettle slows to below 5%', 'leaves_one_out'],
    ['a stored -5% written "minus-5%", written -5% (LM-8)', figureTest('Zentrobe Sheds\' growth falls below minus-5%.', 'minus-5%'), 'the kettle slows to below -5%', 'keeps_all'],
    ['a stored day, written with a size after its number (LM-9)', { state: 'filled', check: 'date', text: 'Zentrobe Sheds has not opened its second yard by June 30.', value: { date: '2027-06-30' } }, 'the kettle sold in June 30 m lanterns', 'leaves_one_out'],
    ['a stored day, written as the day (LM-9)', { state: 'filled', check: 'date', text: 'Zentrobe Sheds has not opened its second yard by June 30.', value: { date: '2027-06-30' } }, 'the kettle is not lit by June 30', 'keeps_all'],
    ['money after two stored figures of one size, the first written as dollars', figureTest('Zentrobe Sheds reports sales between 1.2 billion and 1.5 billion euros.', null), 'the kettle brings in between $1.2 billion and $1.5 billion', 'leaves_one_out'],
    ['money after two stored figures of one size, written the same way', figureTest('Zentrobe Sheds reports sales between 1.2 billion and 1.5 billion euros.', null), 'the kettle brings in between 1.2 billion and 1.5 billion euros', 'keeps_all'],
    // THE READING GOES ON TO THE END OF WHAT IS WRITTEN AGAINST A NUMBER (the fifth review, LO-1 to LO-5, LP-1 to LP-3)
    ['stored Canadian cents, written as dollars (LO-1)', figureTest('Zentrobe Sheds\' price falls below 50 Canadian cents.', '50 Canadian cents'), 'the kettle costs under $50', 'leaves_one_out'],
    ['stored Canadian cents, written the same way (LO-1)', figureTest('Zentrobe Sheds\' price falls below 50 Canadian cents.', '50 Canadian cents'), 'the kettle costs under 50 Canadian cents', 'keeps_all'],
    ['a stored "10+ percent", written "10+" (LO-2)', figureTest('Zentrobe Sheds grows by 10+ percent.', '10+ percent'), 'the kettle sells 10+ lanterns', 'leaves_one_out'],
    ['a stored "10+ percent", written "10+%" (LO-2)', figureTest('Zentrobe Sheds grows by 10+ percent.', '10+ percent'), 'the kettle grows by 10+%', 'keeps_all'],
    ['stored euros after "5bn+", written as dollars (LO-2)', figureTest('Zentrobe Sheds reports sales above 5bn+ euros.', '5bn+ euros'), 'the kettle brings in above $5bn+ of sheds', 'leaves_one_out'],
    ['stored pounds sterling, written as dollars (LO-3)', figureTest('Zentrobe Sheds reports sales below 1.2 billion pounds sterling.', '1.2 billion pounds sterling'), 'the kettle brings in below $1.2bn', 'leaves_one_out'],
    ['stored pounds sterling, written with the pound sign (LO-3)', figureTest('Zentrobe Sheds reports sales below 1.2 billion pounds sterling.', '1.2 billion pounds sterling'), `the kettle brings in below ${String.fromCharCode(0xa3)}1.2bn`, 'keeps_all'],
    ['stored British pounds, written as dollars (LO-3)', figureTest('Zentrobe Sheds\' price falls below 50 British pounds.', '50 British pounds'), 'the kettle costs under $50', 'leaves_one_out'],
    ['a stored "5 hundred", written "5" (LO-4)', figureTest('Zentrobe Sheds sells fewer than 5 hundred sheds.', '5 hundred sheds'), 'the kettle sells fewer than 5 lanterns', 'leaves_one_out'],
    ['a stored "5 hundred", written "5 hundred" (LO-4)', figureTest('Zentrobe Sheds sells fewer than 5 hundred sheds.', '5 hundred sheds'), 'the kettle sells fewer than 5 hundred lanterns', 'keeps_all'],
    ['a stored "two-thirds", written "two" (LO-5)', figureTest('Zentrobe Sheds\' sales fall by two-thirds.', 'two-thirds'), 'the kettle falls by two', 'leaves_one_out'],
    ['a stored "two-thirds", written "two-fifths" (LO-5)', figureTest('Zentrobe Sheds\' sales fall by two-thirds.', 'two-thirds'), 'the kettle falls by two-fifths', 'leaves_one_out'],
    ['a stored "two-thirds", written "two thirds" (LO-5)', figureTest('Zentrobe Sheds\' sales fall by two-thirds.', 'two-thirds'), 'the kettle falls by two thirds', 'keeps_all'],
    ['a stored "1.2 EUR bn", written without its size (LP-1)', figureTest('Zentrobe Sheds reports sales below 1.2 EUR bn.', '1.2 EUR bn'), `the kettle brings in below ${EURO_SIGN}1.2`, 'leaves_one_out'],
    ['a stored "1.2 EUR bn", written with its size (LP-1)', figureTest('Zentrobe Sheds reports sales below 1.2 EUR bn.', '1.2 EUR bn'), `the kettle brings in below ${EURO_SIGN}1.2bn`, 'keeps_all'],
    ['a stored "50 USD million", written "$50" (LP-1)', figureTest('Zentrobe Sheds reports sales below 50 USD million.', '50 USD million'), 'the kettle brings in below $50', 'leaves_one_out'],
    ['a stored "50 USD million", written "$50 million" (LP-1)', figureTest('Zentrobe Sheds reports sales below 50 USD million.', '50 USD million'), 'the kettle brings in below $50 million', 'keeps_all'],
    ['a stored euro sign and a space, written with a minus joined to the sign (LP-3)', figureTest(`Zentrobe Sheds' price falls below ${EURO_SIGN} 50.`, `${EURO_SIGN} 50`), `the kettle costs under -${EURO_SIGN} 50`, 'leaves_one_out'],
    ['an ordinal still answers for itself before another short word', figureTest('Zentrobe Sheds closes its 30th yard.', null), 'the kettle maker shuts its 30th hut', 'keeps_all'],
    // NO WORD IN THE PLACE OF A UNIT OR OF MONEY IS DROPPED BECAUSE MORE IS WRITTEN AGAINST IT (the sixth review, LR-1 to LR-5, LS-1 to LS-4)
    ['stored euros/year after a size, written as dollars (LR-1)', figureTest('Zentrobe Sheds sells below 1.2 billion euros/year.', '1.2 billion euros/year'), 'the kettle brings in less than $1.2 billion a year', 'leaves_one_out'],
    ['stored euros/year after a size, written the same way (LR-1)', figureTest('Zentrobe Sheds sells below 1.2 billion euros/year.', '1.2 billion euros/year'), 'the kettle brings in less than 1.2 billion euros/year', 'keeps_all'],
    ['stored US cents/pound, written as dollars (LR-1)', figureTest('Zentrobe Sheds\' price falls below 50 US cents/pound.', '50 US cents/pound'), 'the kettle costs under $50', 'leaves_one_out'],
    ['a stored "1.2 EUR bn/year", written without its size (LR-2)', figureTest('Zentrobe Sheds sells below 1.2 EUR bn/year.', '1.2 EUR bn/year'), `the kettle brings in less than ${EURO_SIGN}1.2 a year`, 'leaves_one_out'],
    ['a stored "1.2 EUR mio", written without it (LR-2)', figureTest('Zentrobe Sheds sells below 1.2 EUR mio.', '1.2 EUR mio'), `the kettle brings in less than ${EURO_SIGN}1.2`, 'leaves_one_out'],
    ['a stored "1.2 EUR mio", written with it (LR-2)', figureTest('Zentrobe Sheds sells below 1.2 EUR mio.', '1.2 EUR mio'), `the kettle brings in less than ${EURO_SIGN}1.2 mio`, 'keeps_all'],
    ['a stored "1.2 bn. euros", written as dollars (LR-4)', figureTest('Zentrobe Sheds sells below 1.2 bn. euros.', '1.2 bn. euros'), 'the kettle brings in less than $1.2bn', 'leaves_one_out'],
    ['a stored "1.2 bn. euros", written as euros (LR-4)', figureTest('Zentrobe Sheds sells below 1.2 bn. euros.', '1.2 bn. euros'), `the kettle brings in less than ${EURO_SIGN}1.2bn`, 'keeps_all'],
    ['a stored "between 10 and 12 mio", written the same way (LR-5)', figureTest('Zentrobe Sheds sells between 10 and 12 mio sheds.', null), 'the kettle sells between 10 and 12 mio lanterns', 'keeps_all'],
    ['a stored "19 per cent/year", written "19" (LS-1)', figureTest('Zentrobe Sheds grows under 19 per cent/year.', '19 per cent/year'), 'the kettle slows by 19', 'leaves_one_out'],
    ['stored pounds sterling/year, written as dollars (LS-1)', figureTest('Zentrobe Sheds reports sales below 1.2 billion pounds sterling/year.', null), 'the kettle brings in below $1.2bn', 'leaves_one_out'],
    ['stored "British Pounds", written as dollars (LS-2)', figureTest('Zentrobe Sheds\' price falls below 50 British Pounds by then.', '50 British Pounds'), 'the kettle costs under $50', 'leaves_one_out'],
    ['stored "British Pounds", written as British pounds (LS-2)', figureTest('Zentrobe Sheds\' price falls below 50 British Pounds by then.', '50 British Pounds'), 'the kettle costs under 50 British pounds', 'keeps_all'],
    ['a stored "1.2 billion in euros", written as dollars (LS-3)', figureTest('Zentrobe Sheds reports sales below 1.2 billion in euros.', '1.2 billion in euros'), 'the kettle brings in below $1.2bn', 'leaves_one_out'],
    ['a stored "1.2 billion in euros", written as euros (LS-3)', figureTest('Zentrobe Sheds reports sales below 1.2 billion in euros.', '1.2 billion in euros'), `the kettle brings in below ${EURO_SIGN}1.2bn`, 'keeps_all'],
    ['a stored "half" before a long dash, written "half" (LS-4)', figureTest(`Zentrobe Sheds' sales fall by half${String.fromCharCode(0x2014)}a record.`, null), 'the kettle falls by half', 'keeps_all'],
    // LR-6, a stated limit until the exam owner's ruling of 28 Dec 2026 (point 5): whose dollar it is, before its sign
    ['a stored "Hong Kong $50", written "$50": today\'s line (LR-6)', figureTest('Zentrobe Sheds\' price falls below Hong Kong $50.', null), 'the kettle costs under $50', 'leaves_one_out'],
    ['a stored "Hong Kong $50", written with its words', figureTest('Zentrobe Sheds\' price falls below Hong Kong $50.', null), 'the kettle costs under Hong Kong $50', 'keeps_all'],
    ['the same with a bare "$50" in the field, written "$50": today\'s line (MF-3; the check refuses it before)', figureTest('Zentrobe Sheds\' price falls below Hong Kong $50.', '$50'), 'the kettle costs under $50', 'leaves_one_out'],
    ['a stored "$5 billion CDN", written "$5 billion": today\'s line (MF-1, the exam owner\'s answer)', figureTest('Zentrobe Sheds sells below $5 billion CDN.', null), 'the kettle brings in less than $5 billion', 'leaves_one_out'],
    ['a stored "$5 billion CAN", written "$5 billion": today\'s line', figureTest('Zentrobe Sheds sells below $5 billion CAN.', null), 'the kettle brings in less than $5 billion', 'leaves_one_out'],
    ['the verb "can" after the amount: the row shows it', figureTest('Zentrobe Sheds\' shares at $50 can not hold.', null), 'the kettle costs $50', 'keeps_all'],
    // WHAT IS READ AFTER A FIGURE, PLACE BY PLACE (the seventh review, LU-1 to LU-4, LV-1 to LV-4, LV-6)
    ['a stored "half a percent/year", written "half" (LU-1)', figureTest('Zentrobe Sheds grows by less than half a percent/year.', null), 'the kettle grows by less than half', 'leaves_one_out'],
    ['a stored "half a percent/year", written the same way (LU-1)', figureTest('Zentrobe Sheds grows by less than half a percent/year.', null), 'the kettle grows by less than half a percent/year', 'keeps_all'],
    ['a stored "half a kg", written "half" (LU-1)', figureTest('Zentrobe Sheds ships less than half a kg.', null), 'the kettle ships less than half', 'leaves_one_out'],
    ['stored euro cents after a size, written as euros (LU-2)', figureTest('Zentrobe Sheds sells below 1.2 billion euro cents.', '1.2 billion euro cents'), `the kettle brings in less than ${EURO_SIGN}1.2bn`, 'leaves_one_out'],
    ['stored euro cents after a size, written the same way (LU-2)', figureTest('Zentrobe Sheds sells below 1.2 billion euro cents.', '1.2 billion euro cents'), 'the kettle brings in less than 1.2 billion euro cents', 'keeps_all'],
    ['a stored "5 mio euro cents/share", written as euros (LU-2)', figureTest('Zentrobe Sheds sells below 5 mio euro cents/share.', null), `the kettle brings in less than ${EURO_SIGN}5 mio`, 'leaves_one_out'],
    ['a stored "1.2 billion euros /year", written without the rate (LU-2)', figureTest('Zentrobe Sheds sells below 1.2 billion euros /year.', null), `the kettle brings in less than ${EURO_SIGN}1.2bn`, 'leaves_one_out'],
    ['a stored "1.2 billion euros p.a.", written without the rate (LV-6)', figureTest('Zentrobe Sheds sells below 1.2 billion euros p.a.', null), `the kettle brings in less than ${EURO_SIGN}1.2bn`, 'leaves_one_out'],
    ['a stored "1.2 EUR MIO", written as euros (LU-3)', figureTest('Zentrobe Sheds sells below 1.2 EUR MIO.', '1.2 EUR MIO'), `the kettle brings in less than ${EURO_SIGN}1.2`, 'leaves_one_out'],
    ['a stored "1.2 EUR MIO", written the same way (LU-3)', figureTest('Zentrobe Sheds sells below 1.2 EUR MIO.', '1.2 EUR MIO'), 'the kettle brings in less than 1.2 EUR MIO', 'keeps_all'],
    ['a stored "1.2 bn. CHF", written as dollars (LU-4)', figureTest('Zentrobe Sheds sells below 1.2 bn. CHF.', '1.2 bn. CHF'), 'the kettle brings in less than $1.2bn', 'leaves_one_out'],
    ['a stored "1.2 bn. CHF", written as francs: the point makes it unsure, so today\'s line stays (LU-4)', figureTest('Zentrobe Sheds sells below 1.2 bn. CHF.', '1.2 bn. CHF'), 'the kettle brings in less than CHF 1.2bn', 'leaves_one_out'],
    ['a stored "1.2bn. CHF", the size joined, written as dollars (LU-4)', figureTest('Zentrobe Sheds sells below 1.2bn. CHF.', null), 'the kettle brings in less than $1.2bn', 'leaves_one_out'],
    ['a stored "1.2 bn. Swiss francs", written as dollars (LU-4)', figureTest('Zentrobe Sheds sells below 1.2 bn. Swiss francs.', null), 'the kettle brings in less than $1.2bn', 'leaves_one_out'],
    ['a stored euro sign after "mio." and a point, written as dollars (LV-3)', figureTest(`Zentrobe Sheds sells below 5 mio. ${EURO_SIGN}.`, null), 'the kettle brings in less than $5 mio', 'leaves_one_out'],
    ['a stored "1.2 bn. USD": the dollar adds nothing, a bare size keeps it (LV-3)', figureTest('Zentrobe Sheds sells below 1.2 bn. USD.', null), 'the kettle brings in less than $1.2bn', 'keeps_all'],
    ['two sentences, the second begins with money: unsure, so today\'s line stays (the cost)', figureTest('Zentrobe Sheds sells below $1.2bn. The yen fell.', null), 'the kettle brings in less than $1.2bn', 'leaves_one_out'],
    ['a stored "between 2000 and 2500 mio", written "2000" (LV-1)', figureTest('Zentrobe Sheds sells between 2000 and 2500 mio sheds.', null), 'the kettle sells fewer than 2000 lanterns', 'leaves_one_out'],
    ['a stored "between 2000 and 2500 mio", written the same way (LV-1)', figureTest('Zentrobe Sheds sells between 2000 and 2500 mio sheds.', null), 'the kettle sells between 2000 and 2500 mio lanterns', 'keeps_all'],
    ['a stored "between 2000 and 2500 euros", the first written as dollars and the range kept (LV-1)', figureTest('Zentrobe Sheds sells between 2000 and 2500 euros.', null), 'the kettle costs between $2000 and 2500 euros', 'leaves_one_out'],
    ['a stored "between 2000 and 2500 euros", written the same way (LV-1)', figureTest('Zentrobe Sheds sells between 2000 and 2500 euros.', null), 'the kettle costs between 2000 and 2500 euros', 'keeps_all'],
    ['a stored "1.2 mio and 1.5 mio euros", both written, the first as dollars (LV-2)', figureTest('Zentrobe Sheds sells between 1.2 mio and 1.5 mio euros.', null), `the kettle sells between $1.2 mio and ${EURO_SIGN}1.5 mio`, 'leaves_one_out'],
    ['a stored "1.2 mio and 1.5 mio euros", written the same way (LV-2)', figureTest('Zentrobe Sheds sells between 1.2 mio and 1.5 mio euros.', null), 'the kettle sells between 1.2 mio and 1.5 mio euros', 'keeps_all'],
    ['a stored "1 billion and 1.5 billion euros/year", the first as dollars and the second kept (LV-2)', figureTest('Zentrobe Sheds sells between 1 billion and 1.5 billion euros/year.', null), 'the kettle sells between $1 billion and 1.5 billion euros/year', 'leaves_one_out'],
    ['a stored "1 billion and 1.5 billion euros/year", written the same way (LV-2)', figureTest('Zentrobe Sheds sells between 1 billion and 1.5 billion euros/year.', null), 'the kettle sells between 1 billion and 1.5 billion euros/year', 'keeps_all'],
    // LV-4: the sixth review's LR-3, LS-5 and LR-5 at the row: each is kept without that fix and is not with it
    ['a stored euro sign and slash before another figure, both figures written, the first as dollars (LV-4)', figureTest(`Zentrobe Sheds' price rises above 50 ${EURO_SIGN}/100 kg.`, null), `the kettle costs above $50 and ${EURO_SIGN}/100 kg`, 'leaves_one_out'],
    ['a stored "between 10 and 12 mio", both written, the first apart from its unit (LV-4)', figureTest('Zentrobe Sheds sells between 10 and 12 mio sheds.', null), 'the kettle sells 10 lanterns and, apart, 12 mio', 'leaves_one_out'],
    ['stored "1.2 billion cents", written as dollars', figureTest('Zentrobe Sheds sells below 1.2 billion cents.', null), 'the kettle brings in less than $1.2 billion', 'leaves_one_out'],
    // the exam owner's ruling of 28 Dec 2026, point 3, at the row
    ['a stored "fifteen", written with it (the ruling, point 3)', figureTest('Zentrobe Sheds opens fewer than fifteen sheds.', null), 'the kettle opens fewer than fifteen lanterns', 'keeps_all'],
    ['a stored "fifteen", left out: today\'s line (the ruling, point 3)', figureTest('Zentrobe Sheds opens fewer than fifteen sheds.', null), 'the kettle opens fewer lanterns', 'leaves_one_out'],
    // WHAT IS NOT READ, on purpose: stated limits
    ['a stored "5 million kg", written "5 million" (a stated limit: a short word after a size is not read)', figureTest('Zentrobe Sheds ships below 5 million kg.', null), 'the kettle ships less than 5 million', 'keeps_all'],
    ['a stored "5% p.a.", written "5%" (a stated limit: nothing is read after a share)', figureTest('Zentrobe Sheds grows below 5% p.a.', null), 'the kettle grows less than 5%', 'keeps_all'],
    // the field says the text's number again with no unit: ONE number, asked for as the text writes it (LG-3's second input, LY-5)
    ['a percent in the text and the bare figure in the field, written with the percent', figureTest('Zentrobe Sheds reports growth under 19%.', '19'), 'the kettle grows under 19%', 'keeps_all'],
    ['a percent in the text and the bare figure in the field, written bare: the row asks for the text\'s percent', figureTest('Zentrobe Sheds reports growth under 19%.', '19'), 'the kettle grows under 19', 'leaves_one_out'],
    ['a number the field holds and the text does not is asked for too', figureTest('Zentrobe Sheds reports growth under 19%.', '21'), 'the kettle grows under 19%', 'leaves_one_out'],
    ['a stored "between 2000 and 2050 euros" with "2000 euros" in the field, written the same way (LY-5)', figureTest('Zentrobe Sheds sells between 2000 and 2050 euros.', '2000 euros'), 'the kettle sells between 2000 and 2050 euros', 'keeps_all'],
    ['the same with a bare "2000" in the field (LY-5)', figureTest('Zentrobe Sheds sells between 2000 and 2050 euros.', '2000'), 'the kettle sells between 2000 and 2050 euros', 'keeps_all'],
    ['a stored euro amount a year with a bare size in the field, written the same way: asked for once (the exam owner\'s answer to MF-3)', figureTest(`Zentrobe Sheds sells below ${EURO_SIGN}7 billion/year.`, '7 billion'), `the kettle brings in less than ${EURO_SIGN}7 billion/year`, 'keeps_all'],
    ['the field holds the same number in another measure than the text\'s euros: the row asks for both, as before (MG-2)', figureTest(`Zentrobe Sheds sells below ${EURO_SIGN}50.`, '50 kg'), `the kettle costs less than ${EURO_SIGN}50`, 'leaves_one_out'],
    // the eighth review, at the row
    ['a stored "between 800 million and 1.2 billion euros", the first as dollars and the second kept (LX-1)', figureTest('Zentrobe Sheds sells between 800 million and 1.2 billion euros.', null), `the kettle sells between $800 million and ${EURO_SIGN}1.2 billion`, 'leaves_one_out'],
    ['a stored "between 800 million and 1.2 billion euros", written the same way (LX-1)', figureTest('Zentrobe Sheds sells between 800 million and 1.2 billion euros.', null), 'the kettle sells between 800 million and 1.2 billion euros', 'keeps_all'],
    ['a stored "from 5 billion to about 6 billion euros", the first as dollars and the second kept (LX-1)', figureTest('Zentrobe Sheds grows from 5 billion to about 6 billion euros.', null), `the kettle grows from $5 billion to ${EURO_SIGN}6 billion`, 'leaves_one_out'],
    ['a stored "1.2 Mio and 1.5 Mio Euro", the first as dollars and the second kept (LX-2)', figureTest('Zentrobe Sheds sells between 1.2 Mio and 1.5 Mio Euro.', null), 'the kettle sells between $1.2 Mio and 1.5 Mio Euro', 'leaves_one_out'],
    ['a stored "5 Mio Euro", written in small letters (LX-2)', figureTest('Zentrobe Sheds sells below 5 Mio Euro.', null), 'the kettle brings in less than 5 mio euro', 'keeps_all'],
    ['a stored "two thirds of a percent", written "two thirds" (LX-3)', figureTest('Zentrobe Sheds grows by less than two thirds of a percent.', null), 'the kettle grows by less than two thirds', 'leaves_one_out'],
    ['a stored "0.5 of a percent", written "0.5" (LX-3)', figureTest('Zentrobe Sheds grows by less than 0.5 of a percent.', null), 'the kettle grows by less than 0.5', 'leaves_one_out'],
    ['a stored "0.5 of a percent", written "0.5%" (LX-3)', figureTest('Zentrobe Sheds grows by less than 0.5 of a percent.', null), 'the kettle grows by less than 0.5%', 'keeps_all'],
    ['a stored "between about 2000 and 2500 euros", the first as dollars and the second kept (LX-4)', figureTest('Zentrobe Sheds sells between about 2000 and 2500 euros.', null), `the kettle costs $2000 and, apart, ${EURO_SIGN}2500`, 'leaves_one_out'],
    ['stored euros and "1.5 billion euros/year", both written, the first without the size (LX-5)', figureTest(`Zentrobe Sheds sells between ${EURO_SIGN}1.2 and 1.5 billion euros/year.`, null), `the kettle brings in ${EURO_SIGN}1.2 and, apart, 1.5 billion euros/year`, 'leaves_one_out'],
    ['a stored "half the oil", written "half of its oil" (LX-7)', figureTest('Zentrobe Sheds pumps more than half the oil.', null), 'the kettle pumps more than half of its oil', 'keeps_all'],
    ['a stored "by half", written "half of the gas" (LY-2)', figureTest('Zentrobe Sheds\' output falls by half.', null), 'the kettle makes under half of the gas it did', 'keeps_all'],
    ['a stored "half a kg", written "half": a measure after "a" is read, as before (LU-1)', figureTest('Zentrobe Sheds ships less than half a kg.', null), 'the kettle ships less than half', 'leaves_one_out'],
    ['a stored "$50", a contraction after it in the line (LY-1)', figureTest('Zentrobe Sheds\' price falls below $50.', null), 'the kettle at $50 doesn\'t sell', 'keeps_all'],
    ['a stored "$1.2 and $1.5 billion", the size written twice (LY-3)', figureTest('Zentrobe Sheds sells between $1.2 and $1.5 billion.', null), 'the kettle brings in $1.2 billion to $1.5 billion', 'keeps_all'],
    ['a stored "$1.2 and $1.5 billion", the first written without the size (LY-3)', figureTest('Zentrobe Sheds sells between $1.2 and $1.5 billion.', null), 'the kettle brings in $1.2 and, apart, $1.5 billion', 'leaves_one_out'],
    ['a stored "between 2000 and 2500 euros", the money written on each (LY-4)', figureTest('Zentrobe Sheds sells between 2000 and 2500 euros.', null), `the kettle costs between ${EURO_SIGN}2000 and ${EURO_SIGN}2500`, 'keeps_all'],
    ['a stored "50 cents EPS", written "50 cents a share" (LY-6)', figureTest('Zentrobe Sheds earns under 50 cents EPS.', null), 'the kettle earns less than 50 cents a share', 'keeps_all'],
    // the ninth review, at the row
    ['a stored "from 800 million to more than 1.2 billion euros", the first as dollars and the second kept (MA-1)', figureTest('Zentrobe Sheds grows from 800 million to more than 1.2 billion euros.', null), `the kettle grows from $800 million to more than ${EURO_SIGN}1.2 billion`, 'leaves_one_out'],
    ['a stored "from 800 million to more than 1.2 billion euros", written the same way (MA-1)', figureTest('Zentrobe Sheds grows from 800 million to more than 1.2 billion euros.', null), 'the kettle grows from 800 million to more than 1.2 billion euros', 'keeps_all'],
    ['a stored "between EUR 1.2 and EUR 1.5 billion", the sign on each (MA-2)', figureTest('Zentrobe Sheds sells between EUR 1.2 and EUR 1.5 billion.', null), `the kettle brings in between ${EURO_SIGN}1.2 and ${EURO_SIGN}1.5 billion`, 'keeps_all'],
    ['a stored "between EUR 1.2 and EUR 1.5 billion", the first without the size, apart (MA-2)', figureTest('Zentrobe Sheds sells between EUR 1.2 and EUR 1.5 billion.', null), `the kettle brings in under ${EURO_SIGN}1.2, or over ${EURO_SIGN}1.5 billion`, 'leaves_one_out'],
    ['a stored "5 billion Abu Dhabi dirhams", written as dollars (MB-1)', figureTest('Zentrobe Sheds sells above 5 billion Abu Dhabi dirhams.', null), 'the kettle brings in more than $5 billion', 'leaves_one_out'],
    ['a bare number in the text and euros in the field, written as dollars: today\'s line (MB-2)', figureTest('Zentrobe Sheds\' sales stay below 1.2 billion.', `${EURO_SIGN}1.2 billion`), 'the kettle brings in under $1.2bn', 'leaves_one_out'],
    ['a bare number in the text and euros in the field, written as the field has it: today\'s line (MB-2)', figureTest('Zentrobe Sheds\' sales stay below 1.2 billion.', `${EURO_SIGN}1.2 billion`), `the kettle brings in under ${EURO_SIGN}1.2bn`, 'leaves_one_out'],
    ['a percent in the text and "$5 billion" in the field: today\'s line (MB-2)', figureTest('Zentrobe Sheds grows below 5%.', '$5 billion'), 'the kettle grows under 5%', 'leaves_one_out'],
    ['a stored "$1.2 billion ARR", written without the letters: they are no money code (the exam owner\'s ruling, point 1)', figureTest('Zentrobe Sheds sells below $1.2 billion ARR.', null), 'the kettle brings in less than $1.2 billion', 'keeps_all'],
    ['a stored euro sign and "50 million FCF", written without the letters (MB-3)', figureTest(`Zentrobe Sheds sells below ${EURO_SIGN}50 million FCF.`, null), `the kettle brings in less than ${EURO_SIGN}50 million`, 'keeps_all'],
    // the tenth review, at the row
    ['a stored "$5 billion HKD", written "$5 billion": today\'s line (MD-1)', figureTest('Zentrobe Sheds sells below $5 billion HKD.', null), 'the kettle brings in less than $5 billion', 'leaves_one_out'],
    ['a stored "$5bn CAD", written "$5bn": today\'s line (MD-1)', figureTest('Zentrobe Sheds sells below $5bn CAD.', null), 'the kettle brings in less than $5bn', 'leaves_one_out'],
    ['a stored "5 billion dollars HKD", written "$5 billion": today\'s line (MD-1)', figureTest('Zentrobe Sheds sells below 5 billion dollars HKD.', null), 'the kettle brings in less than $5 billion', 'leaves_one_out'],
    ['a stored "50 OK\'d sheds", written "50" (MD-4)', figureTest('Zentrobe Sheds keeps 50 OK\'d sheds.', null), 'the kettle keeps 50 lanterns', 'keeps_all'],
    // the eleventh review, at the row
    ['a stored "$5 billion in HKD", written "$5 billion": today\'s line (ME-1)', figureTest('Zentrobe Sheds sells below $5 billion in HKD.', null), 'the kettle brings in less than $5 billion', 'leaves_one_out'],
    ['a stored "$1.2 billion of ARR", written "$1.2 billion" (the ruling, point 1)', figureTest('Zentrobe Sheds sells below $1.2 billion of ARR.', null), 'the kettle brings in less than $1.2 billion', 'keeps_all'],
    ['a stored euro sign and "1.2 billion of ARR", written the same without the letters, as before (ME-1)', figureTest(`Zentrobe Sheds sells below ${EURO_SIGN}1.2 billion of ARR.`, null), `the kettle brings in less than ${EURO_SIGN}1.2 billion`, 'keeps_all'],
    ['the measure in words in the text, "$1.2bn ARR" in the field (the ruling, point 1)', figureTest('Zentrobe Sheds\' yearly sales stay below $1.2 billion.', '$1.2bn ARR'), 'the kettle brings in less than $1.2 billion', 'keeps_all'],
    ['the same with a money code in the field: today\'s line', figureTest('Zentrobe Sheds\' yearly sales stay below $1.2 billion.', '$1.2bn HKD'), 'the kettle brings in less than $1.2 billion', 'leaves_one_out'],
    ['a stored "$5 billion. CEO stays.", written "$5 billion" (the ruling, point 1)', figureTest('Zentrobe Sheds sells below $5 billion. CEO stays.', null), 'the kettle brings in less than $5 billion', 'keeps_all'],
    ['a stated limit: "$5 a share" in the text and "$5/share" in the field, the text said word for word: today\'s line (MD-2)', figureTest('Zentrobe Sheds pays less than $5 a share.', '$5/share'), 'the kettle pays less than $5 a share', 'leaves_one_out'],
    ['a stated limit: a stored year and "to more than" an amount, the year written alone: today\'s line (MD-3)', figureTest('Zentrobe Sheds grows from 2025 to more than 5 billion euros.', null), 'the kettle sells more than 5 billion euros of lanterns after 2025', 'leaves_one_out'],
    ['a stored "450 CHF\'m", written "$450" (MB-4)', figureTest('Zentrobe Sheds sells below 450 CHF\'m.', null), 'the kettle brings in less than $450', 'leaves_one_out'],
    ['a stored "half the oil & gas", written "half the oil and gas" (MB-5)', figureTest('Zentrobe Sheds pumps more than half the oil & gas.', null), 'the kettle pumps more than half the oil and gas', 'keeps_all'],
    ['a stated limit: "two" in the text and "2 sheds" in the field, the text said word for word (MB-6)', figureTest('Zentrobe Sheds sells fewer than two sheds.', '2 sheds'), 'the kettle sells fewer than two lanterns', 'leaves_one_out'],
    // one for one, for words too
    ['a word the test writes twice, written once', figureTest('Zentrobe Sheds sells fewer than two sheds in two months.', 'two sheds'), 'the kettle sells fewer than two lanterns', 'leaves_one_out'],
    ['a word the test writes twice, written twice', figureTest('Zentrobe Sheds sells fewer than two sheds in two months.', 'two sheds'), 'the kettle sells fewer than two lanterns in two months', 'keeps_all'],
    // two figures that share one unit
    ['two stored percents, written with one sign between them', figureTest('Zentrobe Sheds reports growth between 10% and 12%.', '10% and 12%'), 'the kettle grows between 10 and 12%', 'keeps_all'],
    ['two stored percents, one written bare with other words between', figureTest('Zentrobe Sheds reports growth between 10% and 12%.', '10% and 12%'), 'the kettle grows from 10 lanterns up to 12%', 'leaves_one_out'],
  ])('the row\'s case: %s', (_name, wrongIf, clause, expected) => {
    expect(rowCaseOf(clause, wrongIf)).toBe(expected);
  });
  it('ONE DAY OF THE MONTH IN TWO YEARS IS TWO DAYS (LJ-8): one day written with no year keeps one of them, not both', () => {
    const wrongIf = { state: 'filled', check: 'date', text: 'Zentrobe Sheds has fewer yards by June 30, 2027 than by June 30, 2026.', value: { date: '2027-06-30' } };
    expect(rowCaseOf('the kettle count shrinks by June 30', wrongIf)).toBe('leaves_one_out');
    expect(rowCaseOf('the kettle count shrinks by June 30, 2027', wrongIf)).toBe('leaves_one_out');
    expect(rowCaseOf('fewer kettles by June 30, 2027 than by June 30, 2027', wrongIf)).toBe('leaves_one_out');
    expect(rowCaseOf('fewer kettles by June 30, 2027 than by June 30, 2026', wrongIf)).toBe('keeps_all');
    expect(rowCaseOf('fewer kettles by June 30 than by the June 30 before', wrongIf)).toBe('keeps_all');
    // a day the text writes with no year and the test's own day are one day: one written day keeps it
    const one = { state: 'filled', check: 'date', text: 'Zentrobe Sheds has not opened its second yard by June 30.', value: { date: '2027-06-30' } };
    expect(rowCaseOf('the lantern is not lit by June 30', one)).toBe('keeps_all');
    expect(rowCaseOf('the lantern is not lit by June 30, 2027', one)).toBe('keeps_all');
    expect(rowCaseOf('the lantern is not lit by June 30, 2028', one)).toBe('leaves_one_out');
  });  it('A FIGURE IN THE COMPANY\'S OWN NAME IS NO NUMBER OF THE TEST: the clause need not keep it, and it keeps nothing', () => {
    const names = companyOf({ symbol: 'ZSXS', name: 'Zentrobe 66 Sheds, Inc.' }).written;
    const news = { state: 'filled', check: 'news', text: 'Zentrobe 66 Sheds stops selling sheds to builders.', value: null };
    expect(rowCaseOf(LINE, news, names)).toBe('keeps_all');
    // without the name, the 66 reads as a number of the test that the clause dropped
    expect(rowCaseOf(LINE, news)).toBe('leaves_one_out');
    // the name's 66 in the clause does not stand in for the test's own 66
    const own = { state: 'filled', check: 'figure', text: 'Zentrobe 66 Sheds sells fewer than 66 sheds.', value: { figure: '66 sheds' } };
    expect(rowCaseOf('Zentrobe 66 Sheds sells fewer kettles', own, names)).toBe('leaves_one_out');
    expect(rowCaseOf('Zentrobe 66 Sheds sells fewer than 66 kettles', own, names)).toBe('keeps_all');
  });
});

describe('THE ROW\'S CASE IS STORED WITH THE LINE, worked out where the company\'s own name is known', () => {
  it('true when the shown clause keeps every number and day; false when it leaves one out; null when no line is shown', () => {
    const news = formOf({ kind: 'news' });
    const figure = formOf({ kind: 'figure' });
    expect(recordOf(news).test.keeps).toBe(true);
    expect(recordOf(figure).test.keeps).toBe(false);
    expect(recordOf(figure, { test: shown('fewer than 1,121 kettles in the half year to June 2026') }).test.keeps).toBe(true);
    expect(recordOf(news, { test: refused('x.', 'shape', 'end_mark') }).test.keeps).toBeNull();
    expect(Object.hasOwn(recordOf(news).question, 'keeps')).toBe(false);
  });
  it('a figure in the company\'s own name is not asked of the clause', () => {
    const form = formOf({ kind: 'news', over: { choice: { symbol: 'ZSXS', name: 'Zentrobe 66 Sheds, Inc.', by: 'player', fromContext: false } } });
    form.fields.wrongIf.text = 'Zentrobe 66 Sheds stops selling sheds to builders.';
    expect(recordOf(form).test.keeps).toBe(true);
  });
  it('a screen is sent the stored case, and "keeps all" only for a line that says so itself', () => {
    const form = formOf({ kind: 'news' });
    const record = recordOf(form);
    const view = (plainLines) => plainViewOf({ plainLines, wrongIf: form.fields.wrongIf, question: form.fields.question, tests: true }).test.case;
    expect(view(record)).toBe('keeps_all');
    for (const keeps of [false, null, undefined, 'true', 1, {}]) expect(view({ ...record, test: { ...record.test, keeps } }), JSON.stringify(keeps)).toBe('leaves_one_out');
    const { keeps: _keeps, ...older } = record.test;
    expect(view({ ...record, test: older })).toBe('leaves_one_out');
  });
  it('a followed plan keeps the case with the line, and its page is sent the same', () => {
    const news = formOf({ kind: 'news' });
    const figure = formOf({ kind: 'figure' });
    const viewOf = (form) => plainViewOf({ plainLines: followedCopyOf(recordOf(form), form, { tests: true }), wrongIf: form.fields.wrongIf, question: form.fields.question, tests: true });
    expect(followedCopyOf(recordOf(news), news, { tests: true }).test.keeps).toBe(true);
    expect(followedCopyOf(recordOf(figure), figure, { tests: true }).test.keeps).toBe(false);
    expect(viewOf(news).test).toEqual({ clause: LINE, case: 'keeps_all' });
    expect(viewOf(figure).test).toEqual({ clause: LINE, case: 'leaves_one_out' });
  });
});

describe('WHAT A SCREEN IS SENT: a line only while the hash it was written from is the stored line\'s', () => {
  const form = formOf({ kind: 'news' });
  const record = recordOf(form);
  const view = (plainLines, f = form) => plainViewOf({ plainLines, wrongIf: f.fields.wrongIf, question: f.fields.question, tests: true });
  it('both lines shown', () => {
    expect(view(record)).toEqual({ test: { clause: LINE, case: 'keeps_all' }, question: { line: ASKED } });
  });
  it('the clause\'s case goes with it', () => {
    const f = formOf({ kind: 'figure' });
    expect(view(recordOf(f), f).test).toEqual({ clause: LINE, case: 'leaves_one_out' });
  });
  it('a refused test: the question alone; a refused question: the test alone; both refused: nothing', () => {
    const noTest = recordOf(form, { test: refused('x.', 'shape', 'end_mark') });
    const noQuestion = recordOf(form, { question: refused('x', 'shape', 'no_question_mark') });
    expect(view(noTest)).toEqual({ test: null, question: { line: ASKED } });
    expect(view(noQuestion)).toEqual({ test: { clause: LINE, case: 'keeps_all' }, question: null });
    expect(view(recordOf(form, { test: refused('x.', 'shape', 'end_mark'), question: refused('x', 'shape', 'no_question_mark') }))).toBeNull();
  });
  it('a stored test that changed since: its plain line is not sent; the question\'s still is', () => {
    const changed = { ...form, fields: { ...form.fields, wrongIf: { ...form.fields.wrongIf, text: 'Zentrobe Sheds stops selling sheds to anyone.' } } };
    expect(view(record, changed)).toEqual({ test: null, question: { line: ASKED } });
  });
  it('a stored question that changed since: its plain line is not sent; the test\'s still is', () => {
    const changed = { ...form, fields: { ...form.fields, question: { state: 'filled', text: 'Another question?' } } };
    expect(view(record, changed)).toEqual({ test: { clause: LINE, case: 'keeps_all' }, question: null });
  });
  it.each([
    ['no record: an older plan', undefined],
    ['null', null],
    ['a record with no lines', { schema: PLAIN_LINES_SCHEMA }],
    ['a list', []],
    ['a text', 'plain'],
  ])('nothing for %s', (_name, plainLines) => {
    expect(view(plainLines)).toBeNull();
  });
  it('NOTHING FOR A RECORD OF ANOTHER SHAPE, whatever its lines and hashes say: a later shape is read by a later build', () => {
    expect(view({ ...record, schema: 'plain-lines/2' })).toBeNull();
    const { schema: _schema, ...unnamed } = record;
    expect(view(unnamed)).toBeNull();
    expect(view({ ...followedCopyOf(record, form, { tests: true }), schema: 'plain-lines/2' })).toBeNull();
    // the shape this build writes is sent
    expect(view(followedCopyOf(record, form, { tests: true }))).toEqual({ test: { clause: LINE, case: 'keeps_all' }, question: { line: ASKED } });
  });
  it('nothing for a stored line that is not filled, whatever the record says', () => {
    const empty = { ...form, fields: { ...form.fields, wrongIf: { state: 'not_verified', text: null, check: null, value: null }, question: { state: 'not_verified', text: null } } };
    expect(view(recordOf(empty.fields.wrongIf.text === null ? form : empty), empty)).toBeNull();
  });
  it('A LINE MARKED REFUSED IS NEVER SENT, even one that still holds shown words and the right hash (a record the checks never write)', () => {
    const marked = (line) => ({ ...line, refused: { reason: 'number', category: 'digit' } });
    expect(view({ ...record, test: marked(record.test) })).toEqual({ test: null, question: { line: ASKED } });
    expect(view({ ...record, question: marked(record.question) })).toEqual({ test: { clause: LINE, case: 'keeps_all' }, question: null });
    expect(view({ ...record, test: marked(record.test), question: marked(record.question) })).toBeNull();
    // and a followed plan is handed neither
    expect(followedCopyOf({ ...record, test: marked(record.test), question: marked(record.question) }, form, { tests: true })).toBeNull();
    expect(followedCopyOf({ ...record, test: marked(record.test) }, form, { tests: true })).toMatchObject({ test: { shown: null, hash: null }, question: { shown: ASKED } });
    // any mark at all counts, not only a whole one
    for (const refused of [{}, 'number', true, 0, '']) expect(view({ ...record, test: { ...record.test, refused } }).test, JSON.stringify(refused)).toBeNull();
  });
  it('a shown line with no hash, or a hash with no shown line, is not sent', () => {
    expect(view({ ...record, test: { ...record.test, hash: null }, question: { ...record.question, shown: null } })).toBeNull();
    expect(view({ ...record, test: { ...record.test, shown: '   ' }, question: { ...record.question, hash: undefined } })).toBeNull();
  });
});

describe('WHAT A FOLLOWED PLAN KEEPS: the two shown lines with their hashes', () => {
  const form = formOf({ kind: 'news' });
  it('both shown', () => {
    const record = recordOf(form);
    expect(followedCopyOf(record, form, { tests: true })).toEqual({
      schema: 'plain-lines/1', wordsVersion: 1,
      test: { shown: LINE, hash: testHashOf(form.fields.wrongIf), keeps: true },
      question: { shown: ASKED, hash: questionHashOf(form.fields.question) },
    });
  });
  it('keeps no line as written, no reason, no cost and no route word', () => {
    const copy = followedCopyOf(recordOf(form, { test: { written: `${LINE}"}`, trimmed: 'closers', refused: null, shown: LINE } }), form, { tests: true });
    expect(Object.keys(copy).sort()).toEqual(['question', 'schema', 'test', 'wordsVersion']);
    expect(Object.keys(copy.test).sort()).toEqual(['hash', 'keeps', 'shown']);
    expect(Object.keys(copy.question).sort()).toEqual(['hash', 'shown']);
    expect(JSON.stringify(copy)).not.toMatch(/closers|written|refused|costUsd|route/);
  });
  it('a refused line is kept as none; both refused: no copy at all', () => {
    const one = followedCopyOf(recordOf(form, { test: refused('x.', 'shape', 'end_mark') }), form, { tests: true });
    expect(one.test).toEqual({ shown: null, hash: null, keeps: null });
    expect(one.question.shown).toBe(ASKED);
    expect(followedCopyOf(recordOf(form, { test: refused('x.', 'shape', 'end_mark'), question: refused('x', 'shape', 'no_question_mark') }), form, { tests: true })).toBeNull();
  });
  it('a line whose stored line changed since is not copied', () => {
    const changed = { ...form, fields: { ...form.fields, wrongIf: { ...form.fields.wrongIf, text: 'Zentrobe Sheds stops selling sheds to anyone.' } } };
    expect(followedCopyOf(recordOf(form), changed, { tests: true }).test).toEqual({ shown: null, hash: null, keeps: null });
  });
  it('no record, no copy', () => {
    expect(followedCopyOf(undefined, form, { tests: true })).toBeNull();
    expect(followedCopyOf({ schema: 'other' }, form, { tests: true })).toBeNull();
  });
  it('the copy is read by a screen as the record is', () => {
    const copy = followedCopyOf(recordOf(form), form, { tests: true });
    expect(plainViewOf({ plainLines: copy, wrongIf: form.fields.wrongIf, question: form.fields.question, tests: true })).toEqual({ test: { clause: LINE, case: 'keeps_all' }, question: { line: ASKED } });
  });
});
