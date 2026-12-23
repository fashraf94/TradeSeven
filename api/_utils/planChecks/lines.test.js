// api/_utils/planChecks/lines.test.js
//
// The lines a player can read (lines.js, beta task 3.2): each one word for word as the plan thread approved it on
// 22 Dec 2026 (section 4 of the go). The text on the right of every row below is copied from that page, with its
// blanks filled in by hand. A changed word here is a changed approved line: it needs the founder's yes.

import { describe, it, expect } from 'vitest';
import { LINES, LINE_CODES, LINES_PROMISING_NEXT_DAY, CHECK_RAN_LINE, KNOWN_ENTRY_ADDED_LINE, PLAN_CHECK_WORDS_VERSION, codeLineOf, storyEndedLineOf, percentWordsOf, dollarsOf, dayWordsOf, periodWordsOf } from './lines.js';

const night = '2027-02-12';
const item = { title: 'Deere dealers report cancelled spring orders', source: 'finance.example.com', publishedDate: '2027-02-11' };
const moved = { symbol: 'DE', move: -0.094, fundMove: -0.012, marketMove: 0.004, day: '2027-02-11', night };

describe('the approved lines, word for word', () => {
  it.each([
    ['quiet', { symbol: 'DE', lastCheckDay: '2027-02-05', night }, 'Nothing new on DE since the last check on Friday, February 5.'],
    ['quiet_first', { symbol: 'DE' }, 'Nothing new on DE since you followed it.'],
    ['quiet_moved_nothing_found', moved, 'DE moved -9.4% on Thursday, February 11. Its sector fund moved -1.2% and the market +0.4%. We found no public cause.'],
    ['quiet_moved_no_reading', moved, 'DE moved -9.4% on Thursday, February 11. Its sector fund moved -1.2% and the market +0.4%.'],
    ['read_through_item', { item, night }, 'A new item may relate to your reason: Deere dealers report cancelled spring orders, finance.example.com, Thursday, February 11.'],
    ['strained_item', { item, night }, 'A new item may go against your reason: Deere dealers report cancelled spring orders, finance.example.com, Thursday, February 11.'],
    ['strained_wrong_if_item', { item, night }, 'A new item may match your wrong-if. It is not confirmed: Deere dealers report cancelled spring orders, finance.example.com, Thursday, February 11.'],
    ['strained_date_passed', { day: '2027-02-12', night }, 'The date in your wrong-if, Friday, February 12, has passed. We could not confirm whether it happened.'],
    ['gap_news', { symbol: 'DE' }, 'We could not read the news on DE for this check. We will check again on the next market day.'],
    ['gap_figures', { symbol: 'DE', period: '2027-01-31', day: '2027-02-11', night }, 'DE\'s report for the period ending Sunday, January 31 was due Thursday, February 11. Its figures are not out yet. We will check again on the next market day.'],
    ['gap_prices', { symbol: 'DE' }, 'The latest prices for DE are not in yet. We will check again on the next market day.'],
    ['gap_budget', {}, 'This month\'s research budget is used up. This check read prices and dates only.'],
    ['gap_paused', {}, 'Checks that read the news are paused. This check read prices and dates only.'],
    ['gap_reading', {}, 'This check could not finish its reading. We will check again on the next market day.'],
  ])('%s', (code, facts, text) => {
    expect(codeLineOf(code, facts)).toEqual({ text, by: 'code', code });
  });

  it('the price wrong-if\'s line says below, above or at, with both amounts to the cent', () => {
    const facts = { symbol: 'DE', close: 435.54, day: '2027-02-11', level: 435.54, night };
    expect(codeLineOf('wrong_if_price', { ...facts, side: 'at' }).text).toBe('DE closed at $435.54 on Thursday, February 11, at your wrong-if level of $435.54. This plan has ended.');
    expect(codeLineOf('wrong_if_price', { ...facts, close: 430.1, side: 'below' }).text).toBe('DE closed at $430.10 on Thursday, February 11, below your wrong-if level of $435.54. This plan has ended.');
    expect(codeLineOf('wrong_if_price', { ...facts, close: 106, level: 105.84, side: 'above' }).text).toBe('DE closed at $106.00 on Thursday, February 11, above your wrong-if level of $105.84. This plan has ended.');
  });

  it('the story line of a plan code ended, and the event record\'s two fixed lines', () => {
    expect(storyEndedLineOf({ day: '2027-02-11', night })).toBe('Ended by its wrong-if on Thursday, February 11.');
    expect(CHECK_RAN_LINE).toBe('A check ran.');
    expect(KNOWN_ENTRY_ADDED_LINE).toBe('A new item was added to what we know.');
  });

  it('the list holds every line once, and a key that is not on it is refused', () => {
    expect([...LINE_CODES].sort()).toEqual(Object.keys(LINES).sort());
    expect(LINE_CODES).toHaveLength(15);
    expect(() => codeLineOf('quiet_maybe', {})).toThrow(TypeError);
    expect(() => codeLineOf('toString', {})).toThrow(TypeError);
    expect(PLAN_CHECK_WORDS_VERSION).toBe(1);
  });

  it('"session" and "tonight" are not player words: no line holds either', () => {
    const facts = { symbol: 'DE', lastCheckDay: '2027-02-05', night, item, day: '2027-02-11', period: '2027-01-31', move: 0.01, fundMove: 0.01, marketMove: 0.01, close: 1, level: 1, side: 'at' };
    for (const code of LINE_CODES) expect(LINES[code](facts), code).not.toMatch(/\bsessions?\b|\btonight\b/i);
    expect(storyEndedLineOf({ day: '2027-02-11', night })).not.toMatch(/\bsessions?\b|\btonight\b/i);
  });

  it('the lines that promise a check on the next market day are named, each and no other', () => {
    const facts = { symbol: 'DE', lastCheckDay: '2027-02-05', night, item, day: '2027-02-11', period: '2027-01-31', move: 0.01, fundMove: 0.01, marketMove: 0.01, close: 1, level: 1, side: 'at' };
    const promising = LINE_CODES.filter((code) => /next market day/.test(LINES[code](facts)));
    expect(promising.sort()).toEqual(['gap_figures', 'gap_news', 'gap_prices', 'gap_reading']);
    expect([...LINES_PROMISING_NEXT_DAY].sort()).toEqual(promising);
  });
});

describe('the blanks', () => {
  it('a move is a signed percent to one decimal; a move of nothing has no sign', () => {
    expect([0.031, -0.094, 0.004, -0.012, 0, 0.0004, -0.0004, 0.2, -1].map(percentWordsOf)).toEqual(['+3.1', '-9.4', '+0.4', '-1.2', '0.0', '0.0', '0.0', '+20.0', '-100.0']);
  });
  it('dollars to the cent', () => {
    expect([435.54, 106, 0.5, 217.7].map(dollarsOf)).toEqual(['435.54', '106.00', '0.50', '217.70']);
  });
  it('a day in another year than the check\'s says its year; a day that is none is never an empty blank', () => {
    expect(dayWordsOf('2027-02-11', '2027-02-12')).toBe('Thursday, February 11');
    expect(dayWordsOf('2026-12-31', '2027-01-04')).toBe('Thursday, December 31, 2026');
    expect(dayWordsOf('soon', '2027-01-04')).toBe('soon');
    expect(dayWordsOf(null, '2027-01-04')).toBe('');
  });
  it('a report with no stated period is "its latest period"', () => {
    expect(periodWordsOf('2027-01-31', night)).toBe('the period ending Sunday, January 31');
    expect(periodWordsOf(null, night)).toBe('its latest period');
    expect(codeLineOf('gap_figures', { symbol: 'DE', period: null, day: '2027-02-11', night }).text).toBe('DE\'s report for its latest period was due Thursday, February 11. Its figures are not out yet. We will check again on the next market day.');
  });
});
