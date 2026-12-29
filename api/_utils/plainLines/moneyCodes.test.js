// api/_utils/plainLines/moneyCodes.test.js
//
// Plain plan ideas, Part B: THE CLOSED LIST OF MONEY CODES (moneyCodes.js; the exam owner's ruling of 28 Dec 2026,
// section B, point 1: "The list is one file. A test holds its size and its hash."; and its answer of that evening, which
// adds CDN and CAN). A code comes or goes only with a change here, and that change is read by the exam's owner. What the
// list decides is held in numbers.test.js, checks.test.js and lines.test.js.

import { createHash } from 'node:crypto';
import { describe, it, expect } from 'vitest';
import { ISO_4217_CODES, MORE_MONEY_CODES, MONEY_CODES, isMoneyCode } from './moneyCodes.js';

/** The whole list, hashed: its codes in the order of the alphabet, joined by commas. */
const LIST_HASH = '8a68f0448a6da660782efc0ed26245628e7387875b13bdbc9cec39f1b8989468';

describe('the closed list of money codes', () => {
  it('is ISO 4217\'s List One and the five the exam\'s owner added: 178 codes and 5, no code twice', () => {
    expect([ISO_4217_CODES.length, MORE_MONEY_CODES.length, MONEY_CODES.length]).toEqual([178, 5, 183]);
    expect(MORE_MONEY_CODES).toEqual(['RMB', 'CNH', 'NTD', 'CDN', 'CAN']);
    expect(MONEY_CODES).toEqual([...ISO_4217_CODES, ...MORE_MONEY_CODES]);
    expect(new Set(MONEY_CODES).size).toBe(183);
  });
  it('THE PIN: the whole list, by its hash. A change here changes what the refusal and the row read', () => {
    expect(createHash('sha256').update([...MONEY_CODES].sort().join(','), 'utf8').digest('hex')).toBe(LIST_HASH);
  });
  it('every code is three capital letters, and List One stands in the order of the alphabet', () => {
    for (const code of MONEY_CODES) expect(code, code).toMatch(/^[A-Z]{3}$/);
    expect(ISO_4217_CODES).toEqual([...ISO_4217_CODES].sort());
  });
  it('is frozen, part by part', () => {
    for (const part of [ISO_4217_CODES, MORE_MONEY_CODES, MONEY_CODES]) expect(Object.isFrozen(part)).toBe(true);
  });
  // the platform's own table names most of them: a code misspelled here would not be in it. The rest are named here one
  // by one: List One's funds, metals and codes with a purpose of their own, and codes a platform's table may be too old for
  it('every code is one this platform knows as money, or one of these by name', () => {
    const known = new Set(Intl.supportedValuesOf('currency'));
    const others = new Set([
      'BOV', 'CHE', 'CHW', 'CLF', 'COU', 'MXV', 'USN', 'UYI', 'UYW', 'XAG', 'XAU', 'XBA', 'XBB', 'XBC', 'XBD', 'XPD', 'XPT', 'XTS', 'XUA', 'XXX',
      'VED', 'XAD', 'XCG', 'ZWG', 'SLE', 'XSU',
    ]);
    expect(ISO_4217_CODES.filter((code) => !known.has(code) && !others.has(code))).toEqual([]);
  });
});

describe('isMoneyCode: three capitals as they are written', () => {
  it('every code of the list is one', () => {
    for (const code of MONEY_CODES) expect(isMoneyCode(code), code).toBe(true);
  });
  it.each([
    ['what is measured', ['ARR', 'FCF', 'EPS', 'AWS', 'AUM', 'EBT', 'GMV', 'RPO', 'NII', 'TCV']],
    ['a post or an agency', ['CEO', 'CFO', 'FDA', 'SEC']],
    ['a withdrawn code', ['BGN', 'HRK', 'ANG', 'ZWL', 'SLL', 'CUC', 'DEM', 'FRF']],
    ['a size', ['MRD', 'MLN', 'MIO', 'BLN']],
    ['a code in small letters, or with one capital', ['hkd', 'Hkd', 'usd', 'can', 'Can', 'cdn']],
    ['fewer letters, more letters, or none', ['HK', 'HKDS', '', ' HKD']],
    ['a name every object has', ['constructor', 'toString']],
    ['no text at all', [null, undefined, 1]],
  ])('is not one: %s', (_name, words) => {
    for (const word of words) expect(isMoneyCode(word), String(word)).toBe(false);
  });
});
