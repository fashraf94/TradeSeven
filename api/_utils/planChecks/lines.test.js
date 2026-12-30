// api/_utils/planChecks/lines.test.js
//
// The lines a player can read (lines.js, beta task 3.2): each one word for word as the plan thread approved it on
// 22 Dec 2026 (section 4 of the go). The text on the right of every row below is copied from that page, with its
// blanks filled in by hand. A changed word here is a changed approved line: it needs the founder's yes.
// The second table is the plan thread's rulings on session 1 (22 Dec 2026, section 3), copied the same way.

import { describe, it, expect } from 'vitest';
import {
  LINES, LINE_CODES, LINES_PROMISING_NEXT_DAY, LINE_WITHOUT_PROMISE, MOVED_LINES, CHECK_RAN_LINE, KNOWN_ENTRY_ADDED_LINE, PLAN_CHECK_WORDS_VERSION,
  codeLineOf, fallbackLineCodeOf, movedLineCodeOf, storyEndedLineOf, percentWordsOf, dollarsOf, dayWordsOf, periodWordsOf, DATE_NOT_STATED_WORDS,
} from './lines.js';
import { CALM_CHECKS_TO_HOLDING } from './model.js';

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

  // the rulings on session 1, section 3: the fifteen lines of its table, and the three shorter "moved" lines followed
  // by "We found no public cause." under the same rule as the long one
  const report = { symbol: 'CNH', day: '2027-02-10', night };
  it.each([
    ['gap_news_short', { symbol: 'DE' }, 'We could not read the news on DE for this check.'],
    ['gap_prices_short', { symbol: 'DE' }, 'The latest prices for DE are not in yet.'],
    ['gap_reading_short', {}, 'This check could not finish its reading.'],
    ['price_test_stopped', { symbol: 'DE' }, 'We can no longer test your price wrong-if on DE. A change to its shares means we cannot restate your level exactly.'],
    ['price_test_not_run', { symbol: 'DE' }, 'We could not test your price wrong-if on DE at this check.'],
    ['quiet_moved_no_reading_market', moved, 'DE moved -9.4% on Thursday, February 11. The market moved +0.4%.'],
    ['quiet_moved_no_reading_fund', moved, 'DE moved -9.4% on Thursday, February 11. Its sector fund moved -1.2%.'],
    ['quiet_moved_no_reading_alone', moved, 'DE moved -9.4% on Thursday, February 11.'],
    ['quiet_moved_nothing_found_market', moved, 'DE moved -9.4% on Thursday, February 11. The market moved +0.4%. We found no public cause.'],
    ['quiet_moved_nothing_found_fund', moved, 'DE moved -9.4% on Thursday, February 11. Its sector fund moved -1.2%. We found no public cause.'],
    ['quiet_moved_nothing_found_alone', moved, 'DE moved -9.4% on Thursday, February 11. We found no public cause.'],
    ['read_through_report', report, 'A new report may relate to your reason: CNH\'s earnings per share, reported Wednesday, February 10.'],
    ['strained_report', report, 'A new report may go against your reason: CNH\'s earnings per share, reported Wednesday, February 10.'],
    ['strained_wrong_if_report', report, 'A new report may match your wrong-if. It is not confirmed: CNH\'s earnings per share, reported Wednesday, February 10.'],
    ['read_through_move', moved, 'A price move may relate to your reason: DE moved -9.4% on Thursday, February 11.'],
    ['strained_move', moved, 'A price move may go against your reason: DE moved -9.4% on Thursday, February 11.'],
    ['strained_wrong_if_move', moved, 'A price move may match your wrong-if. It is not confirmed: DE moved -9.4% on Thursday, February 11.'],
    ['back_to_holding', { symbol: 'DE' }, 'Nothing new has gone against your reason on DE for five checks in a row.'],
  ])('the rulings on session 1: %s', (code, facts, text) => {
    expect(codeLineOf(code, facts)).toEqual({ text, by: 'code', code });
  });

  it('the "back to holding" line says five, and five is the count that returns a strained plan to holding', () => {
    expect(CALM_CHECKS_TO_HOLDING).toBe(5);
    expect(codeLineOf('back_to_holding', { symbol: 'DE' }).text).toContain('for five checks in a row');
  });

  it('a gap\'s line without its last sentence is the same line, less "We will check again on the next market day."; a late report has none', () => {
    expect(LINE_WITHOUT_PROMISE).toEqual({ gap_news: 'gap_news_short', gap_prices: 'gap_prices_short', gap_reading: 'gap_reading_short' });
    for (const [long, short] of Object.entries(LINE_WITHOUT_PROMISE)) {
      expect(`${LINES[short]({ symbol: 'DE' })} We will check again on the next market day.`, long).toBe(LINES[long]({ symbol: 'DE' }));
    }
  });

  it('the "moved" line by the parts that are stored, and a finding\'s fallback line by its thing: each key written by hand', () => {
    const movedKeys = [
      [true, true, true, 'quiet_moved_nothing_found'], [true, false, true, 'quiet_moved_nothing_found_market'], [true, true, false, 'quiet_moved_nothing_found_fund'], [true, false, false, 'quiet_moved_nothing_found_alone'],
      [false, true, true, 'quiet_moved_no_reading'], [false, false, true, 'quiet_moved_no_reading_market'], [false, true, false, 'quiet_moved_no_reading_fund'], [false, false, false, 'quiet_moved_no_reading_alone'],
    ];
    for (const [found, fundStored, marketStored, code] of movedKeys) expect(movedLineCodeOf({ found, fundStored, marketStored }), code).toBe(code);
    expect([...MOVED_LINES].sort()).toEqual(movedKeys.map((k) => k[3]).sort());
    const fallbackKeys = [
      ['read_through', 'headline', 'read_through_item'], ['read_through', 'found', 'read_through_item'], ['read_through', 'report', 'read_through_report'], ['read_through', 'move', 'read_through_move'],
      ['strained', 'headline', 'strained_item'], ['strained', 'found', 'strained_item'], ['strained', 'report', 'strained_report'], ['strained', 'move', 'strained_move'],
      ['wrong_if_claim', 'headline', 'strained_wrong_if_item'], ['wrong_if_claim', 'found', 'strained_wrong_if_item'], ['wrong_if_claim', 'report', 'strained_wrong_if_report'], ['wrong_if_claim', 'move', 'strained_wrong_if_move'],
    ];
    for (const [verdict, kind, code] of fallbackKeys) expect(fallbackLineCodeOf({ verdict, kind }), `${verdict} ${kind}`).toBe(code);
    // every key these two can give is a line
    for (const code of [...movedKeys.map((k) => k[3]), ...fallbackKeys.map((k) => k[2])]) expect(Object.hasOwn(LINES, code), code).toBe(true);
  });

  // approved as written by the founder on 23 Dec 2026: a page the one search found may state no date
  it.each([null, undefined, ''])('a found page that states no date (%o): the item\'s line says so in the date\'s place, and never ends ", ."', (publishedDate) => {
    expect(DATE_NOT_STATED_WORDS).toBe('date not stated');
    for (const [code, start] of [['read_through_item', 'A new item may relate to your reason: '], ['strained_item', 'A new item may go against your reason: '], ['strained_wrong_if_item', 'A new item may match your wrong-if. It is not confirmed: ']]) {
      const text = codeLineOf(code, { item: { ...item, publishedDate }, night }).text;
      expect(text, code).toBe(`${start}Deere dealers report cancelled spring orders, finance.example.com, date not stated.`);
      expect(text, code).not.toMatch(/, \.$/);
    }
    // planted: a stated date is said as before
    expect(codeLineOf('read_through_item', { item, night }).text).toMatch(/finance\.example\.com, Thursday, February 11\.$/);
  });

  it('no filler words: a report\'s line and a move\'s line hold no title and no publication', () => {
    for (const code of ['read_through_report', 'strained_report', 'strained_wrong_if_report', 'read_through_move', 'strained_move', 'strained_wrong_if_move']) {
      const text = LINES[code]({ ...moved, item: { title: 'TITLE-WORDS', source: 'PUBLICATION-WORDS', publishedDate: '2027-02-11' } });
      expect(text, code).not.toMatch(/TITLE-WORDS|PUBLICATION-WORDS|earnings calendar|stored prices|price move,/);
    }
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
    expect(LINE_CODES).toHaveLength(33);
    expect(new Set(LINE_CODES).size).toBe(33);
    expect(() => codeLineOf('quiet_maybe', {})).toThrow(TypeError);
    expect(() => codeLineOf('toString', {})).toThrow(TypeError);
    // raised to 2 with the rulings on session 1, to 3 when "date not stated" was approved (23 Dec 2026), and to 4 with
    // the round after the Gate B sitting (25 Dec 2026): no line changed a word, but which sentences may stand did. The
    // same is so of 5 (27 Dec 2026) and of 6, the word round (29 Dec 2026)
    expect(PLAN_CHECK_WORDS_VERSION).toBe(6);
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
