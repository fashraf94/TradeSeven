// api/_utils/offeredDirections/words.test.js
//
// Pilot build S2 — THE REASON LINES (rule 2): each states a stored fact and nothing else, in percent only: no advice, no
// forecast, no price, no money, no company and no ticker. A line with a blank it cannot fill is no line (rule 9).

import { describe, it, expect } from 'vitest';
import { SECTOR_IDS } from './catalogue.js';
import { DAY_LINE, LINES_VERSION, PERCENT_LINE, SECTOR_NAMES, SIGNS, UNUSUAL_MOVE_FOOTNOTE, WHY_LINES } from './lines.js';
import { SECTOR_MOVE_DAYS, WHY_CODES } from './model.js';
import { whyLineProblemsOf } from './rule2.js';
import { FACT_WINDOWS, MARKET_FUNDS, SECTOR_FUNDS, UNUSUAL_LINE_RANK } from './source.js';
import { dayPartsOf, dayText, fill, percentText, whyLineOf } from './words.js';

const NIGHT = '2026-12-22';
const move = { sectorId: 'XLE', sectorTenths: 64, marketTenths: 11, night: NIGHT };
const count = { sectorId: 'XLE', count: 9, listed: 154, night: NIGHT };

describe('a move in percent', () => {
  it('signed, to one decimal; a move of zero as shown has no sign', () => {
    expect([64, -13, 0, 5, -5, 1234, -1000, 10].map(percentText)).toEqual(['+6.4%', '−1.3%', '0.0%', '+0.5%', '−0.5%', '+123.4%', '−100.0%', '+1.0%']);
  });
  it('the minus is the minus sign, not a hyphen', () => {
    expect([SIGNS.down.codePointAt(0), SIGNS.down.length, SIGNS.up, SIGNS.none]).toEqual([0x2212, 1, '+', '']);
  });
  it('anything but a whole number of tenths is no text', () => {
    expect([6.4, '64', null, undefined, NaN, Infinity].map(percentText)).toEqual([null, null, null, null, null, null]);
  });
});

describe('a market night in words', () => {
  it('a weekday, a month and the day of the month', () => {
    expect(['2026-12-22', '2026-12-21', '2026-01-02', '2027-03-31'].map(dayText)).toEqual(['Tuesday, December 22', 'Monday, December 21', 'Friday, January 2', 'Wednesday, March 31']);
  });
  it('what is not a day is no text', () => {
    expect(['2026-02-30', '2026-13-01', '22 Dec 2026', '', null, 20261222].map(dayText)).toEqual([null, null, null, null, null, null]);
    expect(dayPartsOf('2026-12-22')).toMatchObject({ year: 2026, month: 12, day: 22, weekday: 2 });
  });
});

describe('the two reason lines', () => {
  it('slot one states the sector fund\'s move and the market fund\'s, and nothing else', () => {
    expect(whyLineOf('sector_move', move)).toBe('The Energy sector fund moved +6.4% over the 20 market days to Tuesday, December 22. The market fund moved +1.1%.');
    expect(whyLineOf('sector_move', { ...move, sectorId: 'XLU', sectorTenths: -62 })).toBe('The Utilities sector fund moved −6.2% over the 20 market days to Tuesday, December 22. The market fund moved +1.1%.');
  });
  it('slot two states the count of the sector\'s listed stocks, and nothing else', () => {
    expect(whyLineOf('unusual_moves', count)).toBe('9 of the 154 Energy stocks we follow made an unusually large move on Tuesday, December 22.');
  });
  it('the lines are these two, by the codes the model names, and slot three has none', () => {
    expect(Object.keys(WHY_LINES).sort()).toEqual(Object.values(WHY_CODES).sort());
    expect([whyLineOf(null, move), whyLineOf('rotation', move), whyLineOf('__proto__', move), whyLineOf('sector_move', null)]).toEqual([null, null, null, null]);
    // a code that is no line's gets no line, whatever blanks come with it: never slot two's line by default
    expect(['rotation', '__proto__', 'constructor', 'toString', 'UNUSUAL_MOVES', ''].map((code) => whyLineOf(code, count))).toEqual(Array(6).fill(null));
  });
  it('filling a line: every blank must be there, be text and not be empty; only a blank named may be empty', () => {
    expect(fill('{a} and {b}.', { a: 'one', b: 'two' })).toBe('one and two.');
    expect([fill('{a} and {b}.', { a: 'one' }), fill('{a} and {b}.', { a: 'one', b: 2 }), fill('{a} and {b}.', { a: 'one', b: null }), fill('{a} and {b}.', { a: 'one', b: '' })]).toEqual([null, null, null, null]);
    expect([fill('{a}{b}.', { a: '', b: 'two' }, ['a']), fill('{a}{b}.', { a: '', b: 'two' }, ['b'])]).toEqual(['two.', null]);
    // a blank's name from the object's own keys only
    expect(fill('{toString}', {})).toBeNull();
  });
  it('a blank that is not there, or not what it must be, gives no line: never a line with a hole', () => {
    for (const key of Object.keys(move)) expect(whyLineOf('sector_move', { ...move, [key]: undefined }), key).toBeNull();
    for (const key of Object.keys(count)) expect(whyLineOf('unusual_moves', { ...count, [key]: undefined }), key).toBeNull();
    expect([
      whyLineOf('sector_move', { ...move, sectorTenths: 6.4 }), whyLineOf('sector_move', { ...move, sectorId: 'SPY' }), whyLineOf('sector_move', { ...move, night: '2026-02-30' }),
      whyLineOf('unusual_moves', { ...count, count: 0 }), whyLineOf('unusual_moves', { ...count, count: 155 }), whyLineOf('unusual_moves', { ...count, listed: '154' }),
    ]).toEqual([null, null, null, null, null, null]);
  });
  it('the days in slot one\'s line are the days the move is measured over', () => {
    expect(WHY_LINES.sector_move).toContain(`over the ${SECTOR_MOVE_DAYS} market days`);
  });
});

describe('rule 2: no advice, no forecast, no price, no money, no company and no ticker', () => {
  const everyLine = () => SECTOR_IDS.flatMap((sectorId) => [
    ...[-250, -13, 0, 7, 64, 1234].map((tenths) => whyLineOf('sector_move', { sectorId, sectorTenths: tenths, marketTenths: 11 - tenths, night: NIGHT })),
    ...[1, 5, 9, 81].map((n) => whyLineOf('unusual_moves', { sectorId, count: n, listed: 81, night: NIGHT })),
  ]);
  it('the fixed words pass, and so does every line filled for every sector', () => {
    for (const line of [...Object.values(WHY_LINES), UNUSUAL_MOVE_FOOTNOTE, DAY_LINE, PERCENT_LINE]) expect(whyLineProblemsOf(line), line).toEqual([]);
    const lines = everyLine();
    expect(lines).toHaveLength(11 * 10);
    for (const line of lines) expect(whyLineProblemsOf(line), line).toEqual([]);
  });
  it('no line names a fund or a stock by its symbol', () => {
    const symbols = new RegExp(`\\b(?:${[...SECTOR_FUNDS, ...MARKET_FUNDS].join('|')})\\b`);
    for (const line of [...everyLine(), UNUSUAL_MOVE_FOOTNOTE]) expect(symbols.test(line), line).toBe(false);
    expect(symbols.test('XLE moved')).toBe(true);
  });
  it('percent only: every figure in slot one\'s line is a percent, the 20 days or the day of the month', () => {
    for (const line of everyLine().filter((l) => l.startsWith('The '))) {
      const rest = line.replace(/[+−]?\d+\.\d%/g, '').replace(/over the 20 market days/, '').replace(/December 22\./, '');
      expect(/\d/.test(rest), line).toBe(false);
    }
  });
  it('every sector has a name, and no name is a symbol', () => {
    expect(Object.keys(SECTOR_NAMES).sort()).toEqual([...SECTOR_FUNDS].sort());
    for (const name of Object.values(SECTOR_NAMES)) expect(/^[A-Z][a-z]+(?: [A-Z][a-z]+)*$/.test(name), name).toBe(true);
  });
  it.each([
    ['advice', 'Energy stocks should be bought on Tuesday.', 'advice_word'],
    ['a forecast', 'The Energy sector fund will likely move further.', 'advice_word'],
    ['a price', 'The Energy sector fund has a price near its high.', 'advice_word'],
    ['money', 'The Energy sector fund moved $4 over the 20 market days.', 'money'],
    ['money in words', 'The Energy sector fund moved four dollars.', 'money'],
  ])('planted: a line with %s is caught', (_what, line, code) => {
    expect(whyLineProblemsOf(line)).toContain(code);
  });
});

describe('the footnote is the nightly prices\' own rule, in words', () => {
  it('"all but two" and "120 market days" are the stored fact\'s rank and window', () => {
    // the fact reads 122 daily prices: tonight's move and the 120 before it; marked means beyond the 3rd largest of those
    expect([FACT_WINDOWS.unusualMove - 2, UNUSUAL_LINE_RANK - 1]).toEqual([120, 2]);
    expect(UNUSUAL_MOVE_FOOTNOTE).toContain('all but two of that stock\'s daily moves over the 120 market days before');
    expect(UNUSUAL_MOVE_FOOTNOTE).toContain('up or down');
  });
  it('the footnote as it stands, under the wording\'s version: a reword changes both, here and in lines.js', () => {
    expect([LINES_VERSION, UNUSUAL_MOVE_FOOTNOTE]).toEqual([
      'offered-lines/1',
      'Unusually large means larger, up or down, than all but two of that stock\'s daily moves over the 120 market days before. A stock with less history is not counted.',
    ]);
  });
});
