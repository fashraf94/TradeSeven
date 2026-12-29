// api/_utils/plainLines/numbers.test.js
//
// Plain plan ideas, Part B: THE NUMBERS AND THE DAYS OF A LINE (numbers.js): what counts as one, the refusal's rule and
// the row's rule, each compared by VALUE (the go of 27 Dec 2026, section 1 and section 3, answer (c)). Every stored line
// here is made up; every other line is filler about kettles and lanterns.

import { describe, it, expect } from 'vitest';
import { MONEY_CODES } from './moneyCodes.js';
import { NUMBER_WORDS, WEEKDAY_NAMES, MONTH_NAMES, OWN_NAME_WORD, WHOSE_DOLLAR, UNIT_NAMES, MONEY_WORDS, NO_UNIT_WORDS, PART_WORDS, withoutNames, dayOf, numbersIn, storedHoldingsOf, strayNumberOf, keepsEach, holdsANumber } from './numbers.js';

const valuesOf = (line) => numbersIn(line).figures.map((f) => f.value);
// A figure as numbers.js holds it, from a short way of writing it: 'q|' is what is joined to its front, '|%' its unit
// at its end. `more` gives the rest: { maybe: true } for a unit it MAY share with the next figure, { money } for money
// that is no dollar.
const figure = (value, joined = '', year = false, more = {}) => {
  const [before = '', unit = ''] = joined.split('|');
  return { value, before, unit, maybe: false, money: '', year, ...more };
};
const maybe = (value, unit) => figure(value, `|${unit}`, false, { maybe: true });
const ch = (code) => String.fromCharCode(code);
// every hyphen and dash, and the minus sign
const DASHES = [
  ['the plain hyphen', '-'], ['the hyphen U+2010', ch(0x2010)], ['the hyphen that does not break, U+2011', ch(0x2011)],
  ['the figure dash, U+2012', ch(0x2012)], ['the en dash', ch(0x2013)], ['the em dash', ch(0x2014)], ['the minus sign', ch(0x2212)],
];
const TIMES = ch(0xd7);
const CENT = ch(0xa2);
const EURO = ch(0x20ac);
const POUND = ch(0xa3);
const YEN = ch(0xa5);
const HALF_SIGN = ch(0xbd);
// A number in words, or a numeral that is no plain digit, as numbers.js holds it with what is written against it.
const mark = (token, more = {}) => ({ token, negative: false, before: '', unit: '', money: '', ...more });
const money = (value, held, joined = '') => figure(value, joined, false, { money: held });
const stored = (...texts) => storedHoldingsOf({ texts });
describe('the closed list of numbers in words', () => {
  it('is the go\'s, two to twelve, the tens, hundred, thousand, million, billion, half, twice, double, triple, dozen; and thirteen to nineteen, by the exam owner\'s ruling', () => {
    expect(NUMBER_WORDS).toEqual([
      'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
      'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen',
      'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety',
      'hundred', 'thousand', 'million', 'billion',
      'half', 'twice', 'double', 'triple', 'dozen',
    ]);
    expect(new Set(NUMBER_WORDS).size).toBe(35);
  });
  it('every word of it is read, in any case, as a whole word', () => {
    for (const word of NUMBER_WORDS) {
      expect(numbersIn(`the kettle holds ${word} cups`).words, word).toEqual([word]);
      expect(numbersIn(`the kettle holds ${word.toUpperCase()} cups`).words, word).toEqual([word]);
      expect(numbersIn(`the kettle holds x${word}x cups`).words, word).toEqual([]);
    }
  });
  it.each([
    ['one', 'the kettle holds one cup'],
    ['an ordinal', 'the third kettle boils first'],
    ['a plural', 'the kettles come in millions and dozens and halves'],
    ['a verb form', 'the kettle doubled and tripled and halved'],
    ['a longer word that holds one', 'the tenth kettle is often heavier than a fivefold lantern'],
    ['an ordinal, a plural and a fraction of the seven the ruling adds', 'the fifteenth kettle, the lanterns in their nineteens and a sixteenth more'],
    ['trillion', 'a trillion kettles'],
  ])('not on the list, so not read: %s', (_name, line) => {
    expect(numbersIn(line).words).toEqual([]);
  });
  it('the words of a hyphened number are each read', () => {
    expect(numbersIn('the kettle holds twenty-five cups').words).toEqual(['twenty', 'five']);
  });
});

describe('months and days of the week', () => {
  it('twelve months, each with its short forms; May has none', () => {
    expect(MONTH_NAMES).toHaveLength(12);
    expect(MONTH_NAMES[4]).toEqual(['May']);
    expect(MONTH_NAMES[8]).toEqual(['September', 'Sep', 'Sept']);
  });
  it('every name and short form is read as its month when written with a capital', () => {
    MONTH_NAMES.forEach((names, i) => {
      for (const name of names) expect(numbersIn(`the lantern is lit in ${name} again`).months, name).toEqual([i + 1]);
    });
  });
  it.each([
    ['the verb may', 'the kettle may boil over'],
    ['the word march in small letters', 'the lanterns march past the kettle'],
    ['a month in small letters', 'the lantern is lit in june and july'],
    ['a word that begins like one', 'the Marchers and the Junebugs and the Decade'],
    ['a short form inside a word', 'the Janitor and the Octet'],
  ])('no month: %s', (_name, line) => {
    expect(numbersIn(line).months).toEqual([]);
  });
  it('the seven days of the week, by their whole names, in any case, as whole words', () => {
    expect(WEEKDAY_NAMES).toEqual(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']);
    for (const name of WEEKDAY_NAMES) {
      expect(numbersIn(`the kettle boils on ${name}`).weekdays, name).toEqual([name]);
      expect(numbersIn(`the kettle boils on ${name[0].toUpperCase()}${name.slice(1)}`).weekdays, name).toEqual([name]);
      // with a plural s it is the same day
      expect(numbersIn(`the kettle boils on ${name}s`).weekdays, name).toEqual([name]);
      expect(numbersIn(`the kettle boils on ${name}sx`).weekdays, name).toEqual([]);
    }
    // the short forms are words of their own: the sun, he sat, they wed
    expect(numbersIn('the sun sat where they wed').weekdays).toEqual([]);
    // one named twice is held twice
    expect(numbersIn('the kettle boils on Friday and again on fridays').weekdays).toEqual(['friday', 'friday']);
  });
});

describe('figures', () => {
  it.each([
    ['a whole number', 'the kettle holds 40 cups', [40]],
    ['thousands commas', 'the lantern cost 1,121 coins', [1121]],
    ['a decimal', 'the kettle holds 1.90 cups', [1.9]],
    ['a range', 'between 5.10-5.60 cups', [5.1, 5.6]],
    ['a list with a comma and a space', 'on the 30, 2026 shelf', [30, 2026]],
    ['the same value twice is held twice', 'the kettle holds 40 cups, yes 40.0', [40, 40]],
    ['no figure', 'the kettle boils over', []],
  ])('%s', (_name, line, values) => {
    expect(valuesOf(line)).toEqual(values);
  });
  it.each([
    ['nothing joined', 'the kettle holds 40 cups', figure(40)],
    ['a money sign is no part of it', 'the kettle cost $1.90', figure(1.9)],
    ['a percent sign', 'the kettle is 20% full', figure(20, '|%')],
    ['the word percent', 'the kettle is 20 percent full', figure(20, '|%')],
    ['the words per cent', 'the kettle is 20 per cent full', figure(20, '|%')],
    ['the word percent with a capital', 'the kettle is 20 Percent full', figure(20, '|%')],
    ['a longer word that begins with percent joins nothing', 'the kettle gains 20 percentage steps', figure(20)],
    ['letters after it', 'the lantern cost 1.2bn coins', figure(1.2, '|BN')],
    ['a capital letter after it', 'the 5G lantern', figure(5, '|g')],
    ['letters before it', 'the Q3 kettle', figure(3, 'q|')],
    ['an ordinal\'s ending', 'the 30th kettle', figure(30, '|th')],
    ['written as a year is', 'the lantern is lit in 2027', figure(2027, '', true)],
    ['four digits that are no year', 'the kettle holds 3027 cups', figure(3027)],
    ['a year\'s digits with a comma are no year', 'the kettle holds 2,027 cups', figure(2027)],
    ['a year\'s digits with a percent sign are no year', 'the kettle is 2027% full', figure(2027, '|%')],
  ])('what is joined to a figure: %s', (_name, line, held) => {
    expect(numbersIn(line).figures).toEqual([held]);
  });
  // THE SAME UNIT HOWEVER IT IS SPELLED (the review of 28 Dec 2026, LG-1): a percent, a size, percentage points, basis
  // points and times are each named one way, joined to the figure or written after a space or a hyphen.
  it.each([
    ['a percent sign after a space', 'the kettle is 20 % full', figure(20, '|%')],
    ['the word percent after two spaces', 'the kettle is 20  percent full', figure(20, '|%')],
    ['the word percent after a hyphen', 'a 20-percent kettle', figure(20, '|%')],
    ['the word percent joined', 'the kettle is 20percent full', figure(20, '|%')],
    ['per-cent', 'the kettle is 20 per-cent full', figure(20, '|%')],
    ['percent as one word after a hyphen and a space', 'the kettle is 20 - percent full', figure(20, '|%')],
    ['pct', 'the kettle is 20 pct full', figure(20, '|%')],
    ['pct joined', 'the kettle is 20pct full', figure(20, '|%')],
    ['percentage points', 'the kettle gains 20 percentage points', figure(20, '|PP')],
    ['a percentage point, hyphened', 'a 20-percentage-point kettle', figure(20, '|PP')],
    ['basis points', 'the kettle gains 20 basis points', figure(20, '|BP')],
    ['bps joined', 'the kettle gains 20bps', figure(20, '|BP')],
    ['a size word after a space', 'the lantern cost 1.2 billion coins', figure(1.2, '|BN')],
    ['a size word after a hyphen', 'a 1.2-billion-coin lantern', figure(1.2, '|BN')],
    ['a size word joined', 'the lantern cost 1.2billion coins', figure(1.2, '|BN')],
    ['a short size after a space', 'the lantern cost 1.2 bn coins', figure(1.2, '|BN')],
    ['a short size with a capital', 'the lantern cost $1.2B', figure(1.2, '|BN')],
    ['million', 'the lantern cost 3 million coins', figure(3, '|M')],
    ['mn', 'the lantern cost 3mn coins', figure(3, '|M')],
    ['M', 'the lantern cost $3M', figure(3, '|M')],
    ['MM', 'the lantern cost $3MM', figure(3, '|M')],
    ['thousand', 'the lantern cost 3 thousand coins', figure(3, '|K')],
    ['k', 'the lantern cost 3k coins', figure(3, '|K')],
    ['trillion, which is on no list of words', 'the lantern cost 1.2 trillion coins', figure(1.2, '|TN')],
    ['tn', 'the lantern cost 1.2tn coins', figure(1.2, '|TN')],
    ['a lone t is no trillion', 'the lantern weighs 1.2t', figure(1.2, '|t')],
    ['times', 'the kettle boils 3 times faster', figure(3, '|X')],
    ['x', 'the kettle boils 3x faster', figure(3, '|X')],
    ['a single letter after a space is the size too (LJ-1)', 'the kettle holds 3 m of rope', figure(3, '|M')],
    ['another word after a space joins nothing', 'the kettle holds 19 sheds', figure(19)],
    ['a size word that is the start of a longer word joins nothing', 'the kettle holds 3 millionaires', figure(3)],
  ])('the same unit however it is spelled: %s', (_name, line, held) => {
    expect(numbersIn(line).figures).toEqual([held]);
  });
  // A MINUS MAKES ANOTHER NUMBER (LG-2). A hyphen after a figure or a word is a range or a hyphen, not a minus, and
  // the word before it is no part of the figure.
  it.each([
    ['a hyphen right before it', 'the kettle slows to below -5%', [figure(-5, '|%')]],
    ['the minus sign', `the kettle slows to below ${String.fromCharCode(0x2212)}5%`, [figure(-5, '|%')]],
    ['the en dash, after a space', `the kettle slows to below ${String.fromCharCode(0x2013)}5%`, [figure(-5, '|%')]],
    ['the word minus', 'the kettle slows to minus 5%', [figure(-5, '|%')]],
    ['the word negative, with a capital', 'Negative 5 cups', [figure(-5)]],
    ['a minus before a money sign', 'the kettle lost -$1.90', [figure(-1.9)]],
    ['a minus after a money sign', 'the kettle lost $-1.90', [figure(-1.9)]],
    ['a minus in brackets', 'the kettle (-5%) slows', [figure(-5, '|%')]],
    ['at the line\'s start', '-5 cups', [figure(-5)]],
    ['a range\'s hyphen is no minus', 'between 5-10 cups', [figure(5), figure(10)]],
    ['a range\'s en dash is no minus', `between 5${String.fromCharCode(0x2013)}10 cups`, [figure(5), figure(10)]],
    ['a hyphen after a word is no minus', 'the mid-5 kettle and the COVID-19 lantern', [figure(5), figure(19)]],
    ['a hyphen with a space after it is no minus', 'the kettle - 5 cups', [figure(5)]],
    ['a hyphen after a percent sign is no minus', 'from 5%-10% full', [figure(5, '|%'), figure(10, '|%')]],
    ['a hyphen after a closing bracket is no minus', '(the kettle)-5 cups', [figure(5)]],
    ['a word that ends in minus is no minus', 'the terminus 5 kettle', [figure(5)]],
    ['a minus is no year', 'the kettle slows to -2027', [figure(-2027)]],
  ])('a minus: %s', (_name, line, held) => {
    expect(numbersIn(line).figures).toEqual(held);
  });
  // TWO FIGURES THAT SHARE ONE UNIT (LG-7): "10 to 12%" is 10% and 12%.
  it.each([
    ['a percent, with and', 'between 10 and 12% full', [figure(10, '|%'), figure(12, '|%')]],
    ['a percent, with to', 'from 10 to 12 percent full', [figure(10, '|%'), figure(12, '|%')]],
    ['a percent, with a hyphen', 'the kettle is 10-12% full', [figure(10, '|%'), figure(12, '|%')]],
    ['a percent, with an en dash', `the kettle is 10${String.fromCharCode(0x2013)}12% full`, [figure(10, '|%'), figure(12, '|%')]],
    // with "or", the first figure only MAY share the unit: it is held as that (LJ-5, below)
    ['a percent, with or', 'the kettle is 10 or 12% full', [maybe(10, '%'), figure(12, '|%')]],
    // a size, the smaller one first: the size is the first one's too (LY-3, below)
    ['a size, with money signs', 'the lantern cost $1.2 to $1.5 billion', [figure(1.2, '|BN'), figure(1.5, '|BN')]],
    ['a minus on each', 'between -5 and -3%', [figure(-5, '|%'), figure(-3, '|%')]],
    ['three in a row share it from the last back', 'the kettle is 8 to 10 to 12% full', [figure(8, '|%'), figure(10, '|%'), figure(12, '|%')]],
    ['a figure with its own unit keeps it', 'from 10bp to 12% full', [figure(10, '|BP'), figure(12, '|%')]],
    ['other words between them: nothing is shared', 'the kettle sold 5 lanterns and 12% more cups', [figure(5), figure(12, '|%')]],
    ['a comma between them: nothing is shared', 'the kettle is 10, 12% full', [figure(10), figure(12, '|%')]],
    ['a year shares nothing', 'in 2026 and 12% more', [figure(2026, '', true), figure(12, '|%')]],
    ['letters joined to the second: nothing is shared', 'between 3 and Q4', [figure(3), figure(4, 'q|')]],
    // LR-5 (the sixth review): the code cannot tell what a unit kept as written says, so the first MAY share it
    ['letters that are no unit the code knows: the first may share them, and is held as unsure', 'the 3 to 5G kettles', [maybe(3, 'g'), figure(5, '|g')]],
  ])('two figures that share one unit: %s', (_name, line, held) => {
    expect(numbersIn(line).figures).toEqual(held);
  });
  // A SIZE WORD AFTER A FIGURE IS THE FIGURE'S SIZE: a word of the line for the refusal, no word of its own for the row.
  it.each([
    ['a size word after a figure', 'the lantern cost 1.2 billion coins', ['billion'], []],
    ['a size word on its own', 'the lantern cost a billion coins', ['billion'], ['billion']],
    ['both', 'the lantern cost 1.2 billion and then a billion more', ['billion'], ['billion']],
    ['two figures with one size each', 'from 1.2 billion to 1.5 billion coins', ['billion'], []],
    ['a size word after a number in words', 'the lantern cost two million coins', ['two', 'million'], ['two', 'million']],
    ['a word the text writes twice is held twice', 'two kettles in two huts', ['two'], ['two', 'two']],
    ['a short size is no word', 'the lantern cost 1.2bn coins', [], []],
    ['trillion is no word of the list', 'the lantern cost 1.2 trillion coins', [], []],
    ['hundred after a figure is its size (LO-4), and a word of the line as a size word is', 'the lantern cost 5 hundred coins', ['hundred'], []],
    ['dozen after a figure is its size (LO-4)', 'the lantern cost 2 dozen coins', ['dozen'], []],
    ['a size word after a figure\'s money is its size (LP-1)', 'the lantern cost 50 USD million', ['million'], []],
  ])('numbers in words beside figures: %s', (_name, line, words, freeWords) => {
    const h = numbersIn(line);
    expect(h.words).toEqual(words);
    expect(h.freeWords).toEqual(freeWords);
  });
  it.each([
    ['a digit of another script', 'the kettle holds \uFF13\uFF10 cups', ['\uFF13', '\uFF10']],
    ['a fraction sign', 'the kettle is \u00BD as loud', ['\u00BD']],
    ['a raised figure', 'the kettle covers 4 m\u00B2', ['\u00B2']],
    ['a Roman numeral\'s own sign', 'the lantern \u216B is lit', ['\u216B']],
    ['none', 'the kettle holds 40 cups', []],
  ])('a numeral that is no plain digit: %s', (_name, line, glyphs) => {
    expect(numbersIn(line).glyphs).toEqual(glyphs);
  });
});

// NOTHING WRITTEN AGAINST A FIGURE IS LEFT UNREAD (the review of 28 Dec 2026, LJ-1 to LJ-7). What the code knows it
// names one way; what it does not know it keeps as written, so a spelling nobody thought of is the same only as itself.
describe('NOTHING WRITTEN AGAINST A FIGURE IS LEFT UNREAD', () => {
  it('a unit\'s name is in capitals and what is kept as written is in small letters: the two never meet', () => {
    for (const [spelling, name] of Object.entries(UNIT_NAMES)) {
      expect(/^(?:[A-Z]+|%)$/.test(name), spelling).toBe(true);
      expect(spelling, spelling).toBe(spelling.toLowerCase());
    }
    expect([...new Set(Object.values(UNIT_NAMES))].sort()).toEqual(['%', 'BN', 'BP', 'CENT', 'CRORE', 'DOZEN', 'HUNDRED', 'K', 'LAKH', 'M', 'PENCE', 'PP', 'PT', 'TN', 'X']);
    // a lone t is no trillion; a joined c is no cent; the pound is no unit
    for (const spelling of ['t', 'c', 'pound', 'pounds']) expect(Object.hasOwn(UNIT_NAMES, spelling), spelling).toBe(false);
  });
  it('EVERY SPELLING OF A UNIT, entry by entry: one taken out or renamed turns this row red (LP-4)', () => {
    expect(UNIT_NAMES).toEqual({
      hundred: 'HUNDRED', hundreds: 'HUNDRED', dozen: 'DOZEN', dozens: 'DOZEN',
      thousand: 'K', thousands: 'K', k: 'K', grand: 'K',
      million: 'M', millions: 'M', mn: 'M', mm: 'M', m: 'M', mln: 'M',
      billion: 'BN', billions: 'BN', bn: 'BN', b: 'BN', bln: 'BN',
      trillion: 'TN', trillions: 'TN', tn: 'TN', trn: 'TN',
      lakh: 'LAKH', lakhs: 'LAKH', crore: 'CRORE', crores: 'CRORE',
      '%': '%', percent: '%', percents: '%', pct: '%',
      pp: 'PP', ppt: 'PP', ppts: 'PP',
      bp: 'BP', bps: 'BP', bip: 'BP', bips: 'BP',
      x: 'X', times: 'X', fold: 'X', [TIMES]: 'X',
      cent: 'CENT', cents: 'CENT', [CENT]: 'CENT',
      penny: 'PENCE', pennies: 'PENCE', pence: 'PENCE',
      point: 'PT', points: 'PT', pt: 'PT', pts: 'PT',
    });
    // and each is read by that name after a figure
    for (const [spelling, name] of Object.entries(UNIT_NAMES)) expect(numbersIn(`the kettle holds 5 ${spelling} of them`).figures, spelling).toEqual([figure(5, `|${name}`)]);
  });
  it('EVERY MONEY WORD, entry by entry, and what each is held as (LP-4)', () => {
    expect(MONEY_WORDS).toEqual({
      dollar: '', dollars: '', usd: '', buck: '', bucks: '',
      euro: EURO, euros: EURO, eur: EURO,
      gbp: POUND, sterling: POUND, quid: POUND,
      yen: YEN, jpy: YEN,
      yuan: 'yuan', renminbi: 'yuan', rmb: 'yuan', cny: 'yuan',
      franc: 'franc', francs: 'franc', rupee: 'rupee', rupees: 'rupee', peso: 'peso', pesos: 'peso',
      krona: 'krona', kronor: 'krona', krone: 'krone', kroner: 'krone',
      ruble: 'ruble', rubles: 'ruble', rouble: 'ruble', roubles: 'ruble',
      lira: 'lira', shekel: 'shekel', shekels: 'shekel', dirham: 'dirham', dirhams: 'dirham', riyal: 'riyal', riyals: 'riyal',
      dinar: 'dinar', dinars: 'dinar', shilling: 'shilling', shillings: 'shilling',
      baht: 'baht', ringgit: 'ringgit', rupiah: 'rupiah', zloty: 'zloty', forint: 'forint',
    });
    for (const [word, held] of Object.entries(MONEY_WORDS)) expect(numbersIn(`the kettle cost 50 ${word} more`).figures, word).toEqual([money(50, held)]);
  });
  it('EVERY PART OF A WHOLE, entry by entry: a closed list, each name in capitals (LO-5)', () => {
    expect(PART_WORDS).toEqual({
      halves: 'HALF', third: 'THIRD', thirds: 'THIRD', quarter: 'QUARTER', quarters: 'QUARTER', fourth: 'QUARTER', fourths: 'QUARTER',
      fifth: 'FIFTH', fifths: 'FIFTH', sixth: 'SIXTH', sixths: 'SIXTH', seventh: 'SEVENTH', sevenths: 'SEVENTH',
      eighth: 'EIGHTH', eighths: 'EIGHTH', ninth: 'NINTH', ninths: 'NINTH', tenth: 'TENTH', tenths: 'TENTH',
      hundredth: 'HUNDREDTH', hundredths: 'HUNDREDTH', thousandth: 'THOUSANDTH', thousandths: 'THOUSANDTH',
    });
    for (const [word, name] of Object.entries(PART_WORDS)) {
      expect(numbersIn(`the kettle fell by two ${word} of it`).wordFigures, word).toEqual([mark('two', { unit: name })]);
      // after a FIGURE it is a longer word like any other: the thing counted (a stated limit)
      expect(numbersIn(`the kettle fell by 2 ${word} of it`).figures, word).toEqual([figure(2)]);
    }
  });
  it('the short words that say nothing after a figure: a closed list of 93, each of one to three small letters, none a unit or a number in words', () => {
    expect(NO_UNIT_WORDS).toHaveLength(93);
    expect(new Set(NO_UNIT_WORDS).size).toBe(93);
    for (const word of NO_UNIT_WORDS) {
      expect(/^[a-z]{1,3}$/.test(word), word).toBe(true);
      expect(Object.hasOwn(UNIT_NAMES, word), word).toBe(false);
      expect(NUMBER_WORDS.includes(word), word).toBe(false);
      expect(numbersIn(`the kettle holds 5 ${word} cups`).figures, word).toEqual([figure(5)]);
      // in capitals too, but "CAN": the exam's owner added it to the list of money codes by name
      expect(numbersIn(`the kettle holds 5 ${word.toUpperCase()} cups`).figures, word).toEqual(word === 'can' ? [money(5, 'can')] : [figure(5)]);
    }
    // a word of time or of measure is not among them
    for (const word of ['am', 'pm', 'kg', 'lb', 'oz', 'yr', 'mo', 'ft', 'km', 'mw']) expect(NO_UNIT_WORDS.includes(word), word).toBe(false);
  });
  // LJ-1: a unit after a space, whichever it is
  it.each([
    ['pp', 'the kettle gains 2 pp', figure(2, '|PP')],
    ['ppts', 'the kettle gains 2 ppts', figure(2, '|PP')],
    ['bp', 'the kettle gains 20 bp', figure(20, '|BP')],
    ['bps', 'the kettle gains 20 bps', figure(20, '|BP')],
    ['mm', 'the lantern cost $3 mm', figure(3, '|M')],
    ['mn', 'the lantern cost $3 mn', figure(3, '|M')],
    ['a capital M', 'the lantern cost $3 M', figure(3, '|M')],
    ['a small m', 'the lantern cost $3 m in all', figure(3, '|M')],
    ['a capital B', 'the lantern cost $1.2 B', figure(1.2, '|BN')],
    ['a small k', 'the lantern cost 3 k coins', figure(3, '|K')],
    ['x', 'the kettle boils 3 x faster', figure(3, '|X')],
    ['pts', 'the kettle gains 5 pts', figure(5, '|PT')],
    ['points', 'the kettle gains 5 points', figure(5, '|PT')],
    ['mln', 'the lantern cost 3 mln coins', figure(3, '|M')],
    ['bln, joined', 'the lantern cost 3bln coins', figure(3, '|BN')],
    ['trn', 'the lantern cost 3 trn coins', figure(3, '|TN')],
    ['before a full stop', 'the kettle gains 2 pp.', figure(2, '|PP')],
    ['before a comma', 'the kettle gains 2 pp, then stops', figure(2, '|PP')],
    ['before a closing bracket', 'the kettle (up 2 pp) boils', figure(2, '|PP')],
  ])('a unit after a space (LJ-1): %s', (_name, line, held) => {
    expect(numbersIn(line).figures).toEqual([held]);
  });
  // LJ-2: every hyphen and dash, and the minus sign, is read alike
  it.each(DASHES)('a unit written after %s', (_name, dash) => {
    expect(numbersIn(`a 19${dash}percent kettle`).figures).toEqual([figure(19, '|%')]);
    expect(numbersIn(`a 1.2${dash}billion${dash}coin lantern`).figures).toEqual([figure(1.2, '|BN')]);
    expect(numbersIn(`a 20${dash}percentage${dash}point kettle`).figures).toEqual([figure(20, '|PP')]);
    expect(numbersIn(`the kettle is 20 per${dash}cent full`).figures).toEqual([figure(20, '|%')]);
  });
  it.each(DASHES)('%s right before a figure is a minus', (_name, dash) => {
    expect(numbersIn(`the kettle slows to below ${dash}5%`).figures).toEqual([figure(-5, '|%')]);
    expect(numbersIn(`the kettle lost ${dash}$1.90`).figures).toEqual([figure(-1.9)]);
    expect(numbersIn(`the kettle lost $${dash}1.90`).figures).toEqual([figure(-1.9)]);
    expect(numbersIn(`the kettle (${dash}5%) slows`).figures).toEqual([figure(-5, '|%')]);
  });
  it.each(DASHES)('%s between two figures is a range, and after a word a hyphen: no minus', (_name, dash) => {
    expect(numbersIn(`between 5${dash}10 cups`).figures).toEqual([figure(5), figure(10)]);
    expect(numbersIn(`the kettle is 10${dash}12% full`).figures).toEqual([figure(10, '|%'), figure(12, '|%')]);
    expect(numbersIn(`from 5%${dash}10% full`).figures).toEqual([figure(5, '|%'), figure(10, '|%')]);
    expect(numbersIn(`the mid${dash}5 kettle`).figures).toEqual([figure(5)]);
    expect(numbersIn(`the kettle ${dash} 5 cups`).figures).toEqual([figure(5)]);
  });
  it.each(DASHES)('a day\'s number with a unit after %s is no day', (_name, dash) => {
    const h = numbersIn(`the kettle grew in June 30${dash}percent faster`);
    expect(h.days).toEqual([]);
    expect(h.figures).toEqual([figure(30, '|%')]);
  });
  // LJ-3: a size word written against a figure is that figure's size AND a word of the line, joined or not
  it.each([
    ['joined', 'the lantern cost $1.2billion', ['billion'], []],
    ['joined, with a capital', 'the lantern cost 3Million coins', ['million'], []],
    ['after a hyphen', 'a 1.2-billion-coin lantern', ['billion'], []],
    ['after a space', 'the lantern cost 3 thousand coins', ['thousand'], []],
    ['a short size is no word', 'the lantern cost $1.2 bn', [], []],
  ])('a size word written against a figure is a word of the line (LJ-3): %s', (_name, line, words, freeWords) => {
    const h = numbersIn(line);
    expect(h.words).toEqual(words);
    expect(h.freeWords).toEqual(freeWords);
  });
  // LJ-4
  it('the times sign is times, joined or after a space (LJ-4)', () => {
    expect(numbersIn(`debt passes 3${TIMES} its sales`).figures).toEqual([figure(3, '|X')]);
    expect(numbersIn(`debt passes 3 ${TIMES} its sales`).figures).toEqual([figure(3, '|X')]);
  });
  // LJ-5: two figures that share one unit, and two that only may
  it.each([
    ['a percent, with to', 'from 10 to 12% full', [figure(10, '|%'), figure(12, '|%')]],
    ['a percent, with through', 'from 10 through 12% full', [figure(10, '|%'), figure(12, '|%')]],
    ['a percent, with a hyphen', 'the kettle is 10-12% full', [figure(10, '|%'), figure(12, '|%')]],
    ['percentage points, with to', 'the kettle gains 2 to 3 pp', [figure(2, '|PP'), figure(3, '|PP')]],
    ['basis points, with to', 'the kettle gains 20 to 30 bps', [figure(20, '|BP'), figure(30, '|BP')]],
    ['a percent, with and, after between', 'between 10 and 12% full', [figure(10, '|%'), figure(12, '|%')]],
    ['a minus on each, after between', 'between -5 and -3%', [figure(-5, '|%'), figure(-3, '|%')]],
    ['three in a row', 'the kettle is 8 to 10 to 12% full', [figure(8, '|%'), figure(10, '|%'), figure(12, '|%')]],
    // LY-3: EVERY unit two figures can share is surely shared WHEN THE SMALLER ONE STANDS FIRST and a dash, "to",
    // "through" or "between ... and" joins them: writing the size twice is then the same number
    ['a size, with money signs', 'the lantern cost $1.2 to $1.5 billion', [figure(1.2, '|BN'), figure(1.5, '|BN')]],
    ['a size, with and, after between', 'between $1.2 and $1.5 billion', [figure(1.2, '|BN'), figure(1.5, '|BN')]],
    ['a size, with a hyphen', 'the lantern cost 1.2-1.5bn', [figure(1.2, '|BN'), figure(1.5, '|BN')]],
    ['a size, with through', 'from 10 through 12 million sheds', [figure(10, '|M'), figure(12, '|M')]],
    ['times, with to', 'the kettle boils 3 to 5x faster', [figure(3, '|X'), figure(5, '|X')]],
    ['cents, with to', 'the kettle cost 40 to 50 cents', [figure(40, '|CENT'), figure(50, '|CENT')]],
    ['points, with and, after between', 'between 3 and 5 points', [figure(3, '|PT'), figure(5, '|PT')]],
    // LX-1: a word that says "about" before the second figure, and "up to", join them all the same
    ['a word that says "about" before the second', 'from 5 to about 6% full', [figure(5, '|%'), figure(6, '|%')]],
    ['"up to"', 'from 5 up to 6% full', [figure(5, '|%'), figure(6, '|%')]],
    ['"to over", with a size', 'from 5 to over 6 billion', [figure(5, '|BN'), figure(6, '|BN')]],
    // MA-1: a phrase of the closed list that says "more than" or "at least" before the second figure joins them all the same
    ['"to more than"', 'from 5 to more than 6% full', [figure(5, '|%'), figure(6, '|%')]],
    ['"to at least", with a size', 'from 5 to at least 6 billion', [figure(5, '|BN'), figure(6, '|BN')]],
    ['"to as much as"', 'from 5 to as much as 6% full', [figure(5, '|%'), figure(6, '|%')]],
    ['"to just over"', 'from 5 to just over 6% full', [figure(5, '|%'), figure(6, '|%')]],
    ['"and up to", after between', 'between 5 and up to 6% full', [figure(5, '|%'), figure(6, '|%')]],
  ])('two figures surely share one unit: %s', (_name, line, held) => {
    expect(numbersIn(line).figures).toEqual(held);
  });
  it.each([
    ['a percent, with or', 'the kettle sells 30 or 12% fewer', [maybe(30, '%'), figure(12, '|%')]],
    ['a percent, with and, and no between', 'the kettle sold 30 and 12% more', [maybe(30, '%'), figure(12, '|%')]],
    ['a size, with to', 'from 500 to 2 million coins', [maybe(500, 'M'), figure(2, '|M')]],
    ['a size, with and', 'fewer than 500 and 2 million coins', [maybe(500, 'M'), figure(2, '|M')]],
    // a unit that is no share of something is only MAYBE the first one's where the join is not sure, where the larger
    // one stands first, where the two are the same, and for a coin after a figure with money of its own
    ['a size, with or', 'the lantern cost $1.2 or $1.5 billion', [maybe(1.2, 'BN'), figure(1.5, '|BN')]],
    ['a size, with a hyphen, the larger one first', 'the lantern cost 1.5-1.2bn', [maybe(1.5, 'BN'), figure(1.2, '|BN')]],
    ['times, with to, the larger one first', 'the kettle boils 5 to 3x faster', [maybe(5, 'X'), figure(3, '|X')]],
    ['cents, after a figure with a dollar sign of its own', 'the kettle cost $1 to 50 cents', [maybe(1, 'CENT'), figure(50, '|CENT')]],
    ['a size, the same number twice', 'from 5 to 5 million coins', [maybe(5, 'M'), figure(5, '|M')]],
    // MC-1: a minus on either one, whichever digits are the smaller
    ['a size, with a minus on the first, the larger digits first', 'from -5 to 3 million coins', [maybe(-5, 'M'), figure(3, '|M')]],
    ['a size, with a minus on the first, the smaller digits first', 'from -3 to 5 million coins', [maybe(-3, 'M'), figure(5, '|M')]],
    ['a size, with a minus on the second', 'from 3 to -5 million coins', [maybe(3, 'M'), figure(-5, '|M')]],
    ['another word after the joining word joins nothing', 'from 5 to maybe 6% full', [figure(5), figure(6, '|%')]],
    ['a phrase that is not on the closed list joins nothing (a stated limit)', 'from 5 to a little over 6% full', [figure(5), figure(6, '|%')]],
    ['three letters before the second that it does not read as its money join nothing', 'from 5 to the 6 million coins', [figure(5), figure(6, '|M')]],
    ['three capitals there that say nothing neither', 'from 5 to THE 6 million coins', [figure(5), figure(6, '|M')]],
    ['a doubt is handed back down the row', 'the kettle is 8 to 10 or 12% full', [maybe(8, '%'), maybe(10, '%'), figure(12, '|%')]],
  ])('two figures MAY share one unit, and the first is held as that (LJ-5): %s', (_name, line, held) => {
    expect(numbersIn(line).figures).toEqual(held);
  });
  it.each([
    ['an amount of money and a percent, with or', 'under $40 or 10% lower', [figure(40), figure(10, '|%')]],
    ['an amount of money and a percent, with to', 'from $40 to 10% lower', [figure(40), figure(10, '|%')]],
    ['an amount of money and times', 'from $40 to 3x', [figure(40), figure(3, '|X')]],
    ['a comma between them', 'the kettle is 10, 12% full', [figure(10), figure(12, '|%')]],
    ['other words between them', 'the kettle sold 5 lanterns and 12% more cups', [figure(5), figure(12, '|%')]],
    ['a year', 'in 2026 and 12% more', [figure(2026, '', true), figure(12, '|%')]],
    ['a unit that is kept as written, after other words', 'the kettle sold 3 lanterns and 5G cups', [figure(3), figure(5, '|g')]],
  ])('nothing is shared: %s', (_name, line, held) => {
    expect(numbersIn(line).figures).toEqual(held);
  });
  // LJ-6
  it.each([
    ['a percent', 'growth falls below .5%', figure(0.5, '|%')],
    ['after a money sign', 'the kettle cost $.50', figure(0.5)],
    ['after a minus', 'the kettle slows to -.5%', figure(-0.5, '|%')],
    ['in brackets', 'the kettle (.5%) slows', figure(0.5, '|%')],
    ['at the line\'s start', '.5 cups', figure(0.5)],
    ['the same number written with its nought', 'growth falls below 0.5%', figure(0.5, '|%')],
  ])('a figure that begins with its decimal point (LJ-6): %s', (_name, line, held) => {
    expect(numbersIn(line).figures).toEqual([held]);
  });
  it('a point after a letter or after another figure is no decimal point: it is kept as written', () => {
    expect(numbersIn('the kettle boils.5 cups').figures).toEqual([figure(5, 'boils.|')]);
    expect(numbersIn('part 1.5.2').figures).toEqual([figure(1.5, '|.'), figure(2, '.|')]);
  });
  it('a comma with more or fewer than three figures after it is no thousands comma', () => {
    expect(numbersIn('the kettle holds 1,5 cups').figures).toEqual([figure(1, '|,'), figure(5, ',|')]);
    expect(numbersIn('the kettle holds 12,3456 cups').figures).toEqual([figure(12, '|,'), figure(3456, ',|')]);
    expect(valuesOf('the kettle holds 1,234,567 cups')).toEqual([1234567]);
  });
  // LJ-7: money that is no dollar is part of a figure, and cents are a unit of their own
  it.each([
    ['a dollar sign is no part of a figure', 'the kettle cost $50', figure(50)],
    ['US$ is the dollar', 'the kettle cost US$50', figure(50)],
    ['the word dollars', 'the kettle cost 50 dollars', figure(50)],
    ['USD before it', 'the kettle cost USD 50', figure(50)],
    ['USD after it', 'the kettle cost 50 USD', figure(50)],
    ['a euro sign', `the kettle cost ${EURO}50`, figure(50, '', false, { money: EURO })],
    ['a euro sign after it', `the kettle cost 50${EURO}`, figure(50, '', false, { money: EURO })],
    ['the word euros', 'the kettle cost 50 euros', figure(50, '', false, { money: EURO })],
    ['EUR before it', 'the kettle cost EUR 50', figure(50, '', false, { money: EURO })],
    ['a pound sign', `the kettle cost ${POUND}50`, figure(50, '', false, { money: POUND })],
    ['GBP after it', 'the kettle cost 50 GBP', figure(50, '', false, { money: POUND })],
    ['the word pounds is a weight as well: no money', 'the kettle weighs 50 pounds', figure(50)],
    ['a money sign with letters before it', 'the kettle cost C$50', figure(50, '', false, { money: 'c$' })],
    ['money and a size', `the lantern cost ${EURO}1.2bn`, figure(1.2, '|BN', false, { money: EURO })],
    ['money that is no dollar is no year', `the lantern cost ${EURO}2026`, figure(2026, '', false, { money: EURO })],
    ['cents', 'the kettle cost 50 cents', figure(50, '|CENT')],
    ['a cent', 'the kettle cost 1 cent', figure(1, '|CENT')],
    ['the cent sign', `the kettle cost 50${CENT}`, figure(50, '|CENT')],
    ['a joined c is kept as written', 'the kettle cost 50c', figure(50, '|c')],
  ])('money and cents (LJ-7): %s', (_name, line, held) => {
    expect(numbersIn(line).figures).toEqual([held]);
  });
  // what the code does not know
  it.each([
    ['a letter joined to its end', 'the 5G lantern', [figure(5, '|g')]],
    ['an ordinal\'s ending', 'the 30th kettle', [figure(30, '|th')]],
    ['a plus joined to its end', 'the kettle holds 5+ cups', [figure(5, '|+')]],
    ['a slash between two figures', 'the kettle is 1/2 full', [figure(1, '|/'), figure(2, '/|')]],
    ['a colon between two figures', 'the kettle wins 3:1', [figure(3, '|:'), figure(1, ':|')]],
    ['a letter between two figures', 'a 3x5 lantern', [figure(3, '|x'), figure(5, 'x|')]],
    ['a sign joined to its front', 'the kettle holds ~5 cups', [figure(5, '~|')]],
    ['a less-than sign', 'the kettle holds <5 cups', [figure(5, '<|')]],
    ['letters joined to its front', 'the FY26 kettle', [figure(26, 'fy|')]],
    ['a single letter after a hyphen, with its hyphen', 'the 10-K lantern', [figure(10, '|-k')]],
    ['a short word after it that says something', 'the kettle weighs 5 kg', [figure(5, '|kg')]],
    ['the same word with capitals', 'the kettle weighs 5 KG', [figure(5, '|kg')]],
    ['the same word, joined', 'the kettle weighs 5kg', [figure(5, '|kg')]],
    ['the same word after a hyphen', 'a 5-kg kettle', [figure(5, '|kg')]],
    ['a lone t after a space', 'the kettle weighs 1.2 t', [figure(1.2, '|t')]],
    ['a short word nobody thought of', 'the lantern cost 3 mio coins', [figure(3, '|mio')]],
    ['a time of day', 'the kettle boils at 5 pm', [figure(5, '|pm')]],
  ])('what the code does not know is kept as written: %s', (_name, line, held) => {
    expect(numbersIn(line).figures).toEqual(held);
  });
  it.each([
    ['a longer word', 'the kettle holds 19 sheds'],
    ['a short word that says nothing', 'the kettle holds 19 for now'],
    ['a short word that says nothing, after a hyphen', 'a 19-day kettle'],
    ['a number in words', 'the kettle holds 19 ten times over'],
    ['a word in brackets', 'the kettle holds 19 (b) the lantern'],
    ['a word after a comma', 'the kettle holds 19, kg for kg'],
    ['a word and its hyphen before it', 'the COVID-19 lantern'],
    ['brackets around it', 'the kettle (19) boils'],
    ['quote marks around it', 'the kettle "19" boils'],
    ['a possessive', 'the kettle of 19\'s lantern'],
    ['a plus before it', 'the kettle holds +19 cups'],
  ])('no unit and nothing joined: %s', (_name, line) => {
    expect(numbersIn(line).figures).toEqual([figure(19)]);
  });
  it('a month\'s short name after a figure is a month, not a unit', () => {
    const h = numbersIn('the kettle sold 45 Mar lanterns');
    expect(h.figures).toEqual([figure(45)]);
    expect(h.months).toEqual([3]);
  });
  // THE DOORS: a spelling the code reads one way on the stored side it reads the same way on the plain side
  it.each(DASHES)('the refusal and the row, with %s', (_name, dash) => {
    // a unit after it, where the stored figure has none
    expect(strayNumberOf(`the kettle sells 19${dash}percent fewer lanterns`, stored('fewer than 19 sheds'))).toEqual({ category: 'digit', what: '19' });
    expect(keepsEach(`the kettle sells 19${dash}percent fewer lanterns`, stored('fewer than 19 sheds'))).toBe(false);
    // a stored unit after it, written bare and written with the sign
    expect(strayNumberOf('the kettle falls by 19', stored(`a 19${dash}percent lantern`))).toEqual({ category: 'digit', what: '19' });
    expect(keepsEach('the kettle falls by 19', stored(`a 19${dash}percent lantern`))).toBe(false);
    expect(strayNumberOf('the kettle falls by 19%', stored(`a 19${dash}percent lantern`))).toBeNull();
    expect(keepsEach('the kettle falls by 19%', stored(`a 19${dash}percent lantern`))).toBe(true);
    // a minus the stored figure has not, and a stored minus left off
    expect(strayNumberOf(`the kettle slows to below ${dash}5%`, stored('the lantern dims below 5%'))).toEqual({ category: 'digit', what: '-5' });
    expect(keepsEach(`the kettle slows to below ${dash}5%`, stored('the lantern dims below 5%'))).toBe(false);
    expect(strayNumberOf('the kettle slows to below 5%', stored(`the lantern dims below ${dash}5%`))).toEqual({ category: 'digit', what: '5' });
    expect(keepsEach('the kettle slows to below 5%', stored(`the lantern dims below ${dash}5%`))).toBe(false);
    expect(keepsEach('the kettle slows to below minus 5%', stored(`the lantern dims below ${dash}5%`))).toBe(true);
  });
});
// The review of 28 Dec 2026, fourth round (LM-1 to LM-9). The reading of a figure took one word after it and stopped,
// and saw only what touched its front: money after a size, a money sign or code standing apart, a unit with a slash, a
// coin after its money and a size in the plural were left unread, and a number in words had no unit at all.
describe('WHAT IS WRITTEN AGAINST A NUMBER IS READ TO ITS END (LM)', () => {
  it('money by its word: a closed list, each word in small letters; the dollar is the empty sign; four words that are other words too are not on it', () => {
    for (const [word, held] of Object.entries(MONEY_WORDS)) {
      expect(word, word).toBe(word.toLowerCase());
      expect(/^[a-z]+$/.test(word), word).toBe(true);
      expect(Object.hasOwn(UNIT_NAMES, word), word).toBe(false);
      expect(typeof held, word).toBe('string');
    }
    for (const word of ['dollar', 'dollars', 'usd', 'buck', 'bucks']) expect(MONEY_WORDS[word], word).toBe('');
    for (const word of ['euro', 'euros', 'eur']) expect(MONEY_WORDS[word], word).toBe(EURO);
    for (const word of ['gbp', 'sterling', 'quid']) expect(MONEY_WORDS[word], word).toBe(POUND);
    for (const word of ['yen', 'jpy']) expect(MONEY_WORDS[word], word).toBe(YEN);
    for (const word of ['pound', 'pounds', 'won', 'real', 'rand']) expect(Object.hasOwn(MONEY_WORDS, word), word).toBe(false);
    expect(Object.keys(MONEY_WORDS)).toHaveLength(47);
  });
  it.each([
    // LM-1: money written after a size
    ['a money word after a size word', 'below 1.2 billion euros.', [money(1.2, EURO, '|BN')]],
    ['a money word after a short size', 'below 1.2bn euros', [money(1.2, EURO, '|BN')]],
    ['a money code after a size', 'below 3 million GBP', [money(3, POUND, '|M')]],
    ['yen after a size', 'below 1.2 billion yen', [money(1.2, YEN, '|BN')]],
    ['a money sign after a size', `below 500 million ${YEN}`, [money(500, YEN, '|M')]],
    ['the dollar after a size is no part of it', 'below 1.2 billion dollars', [figure(1.2, '|BN')]],
    ['"US dollars" after a size', 'below 1.2 billion US dollars', [figure(1.2, '|BN')]],
    ['whose dollars, after a size', 'below 1.2 billion Canadian dollars', [money(1.2, 'canadian $', '|BN')]],
    ['a word in small letters between a size and money: the money is not read', 'below 1.2 billion more euros', [figure(1.2, '|BN')]],
    ['a thing counted after a size', 'below 1.2 billion sheds', [figure(1.2, '|BN')]],
    ['money after a percent is not read: a percent is no amount', 'below 19% euros', [figure(19, '|%')]],
    // LM-2: a money sign that stands apart
    ['a money sign and a space before', `under ${EURO} 50`, [money(50, EURO)]],
    ['a money sign after a space', `under 50 ${EURO}`, [money(50, EURO)]],
    ['a pound sign and a space before', `under ${POUND} 50`, [money(50, POUND)]],
    ['a dollar sign and a space before is still no part of it', 'under $ 50', [figure(50)]],
    ['"US$" and a space before', 'under US$ 50', [figure(50)]],
    ['a money sign, a space and a minus', `under ${EURO} -50`, [money(-50, EURO)]],
    ['the word minus, a money sign and a space', `under minus ${EURO} 50`, [money(-50, EURO)]],
    ['a money sign that ends another word is not read', `the kettle${EURO} 50`, [figure(50)]],
    // LM-3: a money code
    ['three capitals before', 'below CHF 50', [money(50, 'chf')]],
    ['three capitals after', 'below 50 CHF', [money(50, 'chf')]],
    ['three capitals before a figure with a size', 'below CAD 1.2 billion', [money(1.2, 'cad', '|BN')]],
    ['three capitals before a figure in a bracket', 'below CHF (50)', [money(50, 'chf')]],
    ['a code the list knows, in capitals', 'below EUR 50', [money(50, EURO)]],
    ['a code the list knows, in small letters', 'below eur 50', [money(50, EURO)]],
    ['a code for a money word', 'below RMB 50', [money(50, 'yuan')]],
    ['three capitals that are no money are read the same way', 'EPS 5', [money(5, 'eps')]],
    ['three capitals that are a short word that says nothing, before', 'the TOP 50 kettles', [figure(50)]],
    ['three capitals that are a short word that says nothing, after', 'the 50 NEW kettles', [figure(50)]],
    ['three capitals that are a month\'s short name', 'by JAN 50 kettles', [figure(50)]],
    ['two capitals before are no code', 'below FY 50', [figure(50)]],
    ['four capitals before are no code', 'below GAAP 50', [figure(50)]],
    ['three small letters before are no code', 'below chf 50', [figure(50)]],
    ['three capitals joined to a figure are its unit, as written', 'a 5MWH kettle', [figure(5, '|mwh')]],
    // LM-4: a next word that is not all letters
    ['a unit with a slash after it, apart', 'below $3 bn/year.', [figure(3, '|bn/year')]],
    ['the same, joined', 'below $3bn/year', [figure(3, '|bn/year')]],
    ['percent with a slash, apart', 'falls 19 percent/year', [figure(19, '|percent/year')]],
    ['cents with a slash, apart', 'earns 50 cents/share', [figure(50, '|cents/share')]],
    ['basis points with a slash, apart', 'by 20 bp/yr', [figure(20, '|bp/yr')]],
    ['a size with a plus, apart', 'above 3 bn+', [figure(3, '|bn+')]],
    ['a percent sign with a plus, apart', 'above 19 %+', [figure(19, '|%+')]],
    ['a percent sign alone, apart, is still the percent', 'above 19 %', [figure(19, '|%')]],
    ['a word with points in it', 'by 5 p.m. today', [figure(5, '|p.m')]],
    ['a word with a possessive is its word', 'the 19 shed\'s doors', [figure(19)]],
    // LM-6: the coin of the money named before it
    ['"US cents"', 'below 50 US cents.', [figure(50, '|CENT')]],
    ['"U.S. cents"', 'below 50 U.S. cents', [figure(50, '|CENT')]],
    ['"us cents" in small letters', 'below 50 us cents', [figure(50, '|CENT')]],
    ['"euro cents"', 'below 50 euro cents', [money(50, EURO, '|CENT')]],
    ['"US dollars"', 'below 50 US dollars', [figure(50)]],
    ['"U.S. dollars"', 'below 50 U.S. dollars', [figure(50)]],
    // from the planted bugs' run on the final code: the points of "U.S." close nothing, also before a word with a capital
    ['"U.S. Cents", the coin written with a capital', 'below 50 U.S. Cents', [figure(50, '|CENT')]],
    ['"US" with no money after it says nothing', 'in 50 US stores', [figure(50)]],
    ['whose dollars', 'below 50 Canadian dollars', [money(50, 'canadian $')]],
    ['whose dollars, in two words', 'below 50 Hong Kong dollars', [money(50, 'hong kong $')]],
    ['whose francs', 'below 50 Swiss francs', [money(50, 'swiss franc')]],
    ['words with capitals and no money after them', 'in 50 Harrowgate Road yards', [figure(50)]],
    // LM-7: money and sizes named by a longer word
    ['yuan', 'below 50 yuan', [money(50, 'yuan')]],
    ['francs', 'below 50 francs', [money(50, 'franc')]],
    ['rupees', 'below 50 rupees', [money(50, 'rupee')]],
    ['pesos', 'below 50 pesos', [money(50, 'peso')]],
    ['dinars', 'below 50 dinars', [money(50, 'dinar')]],
    ['pence', 'below 50 pence', [figure(50, '|PENCE')]],
    ['a size word in the plural', 'sells 5 millions of lanterns', [figure(5, '|M')]],
    ['thousands', 'sells 5 thousands of them', [figure(5, '|K')]],
    ['bips', 'by 20 bips', [figure(20, '|BP')]],
    ['grand', 'under 5 grand', [figure(5, '|K')]],
    ['fold, after a hyphen', 'a 5-fold rise', [figure(5, '|X')]],
    ['lakh', 'above 5 lakh', [figure(5, '|LAKH')]],
    ['crore', 'above 5 crore', [figure(5, '|CRORE')]],
    ['"basis pts"', 'by 20 basis pts', [figure(20, '|BP')]],
    ['"pounds" is a weight as well: it is not read as money', 'below 50 pounds', [figure(50)]],
    // LM-8: the word minus with a hyphen
    ['the word minus and a hyphen', 'below minus-5%', [figure(-5, '|%')]],
    ['the word negative and a hyphen', 'below negative-5%', [figure(-5, '|%')]],
    ['the word minus, a hyphen and a money sign', 'below minus-$5', [figure(-5)]],
    ['another word and a hyphen is no minus', 'a mid-5% rise', [figure(5, '|%')]],
    // money written in two places
    ['money before and other money after: both, as written', 'under $50 euros', [money(50, `|${EURO}`)]],
    ['the same money before and after', `under ${EURO}50 euros`, [money(50, EURO)]],
    ['a money sign joined after, then its coin', `under 50${EURO} cents`, [money(50, EURO, '|CENT')]],
    ['a money sign joined after, then a size', `under 50${EURO} million`, [money(50, EURO, '|M')]],
  ])('a figure: %s', (_name, line, expected) => {
    expect(numbersIn(line).figures).toEqual(expected);
  });
  it.each(DASHES)('the word minus joined by %s is a minus', (_name, dash) => {
    expect(numbersIn(`below minus${dash}5%`).figures).toEqual([figure(-5, '|%')]);
    expect(numbersIn(`a mid${dash}5% rise`).figures).toEqual([figure(5, '|%')]);
  });
  // money that is no dollar, written once for two figures
  it.each([
    ['after two figures of one size, joined as a range', 'between 1.2 billion and 1.5 billion euros', [money(1.2, EURO, '|BN'), money(1.5, EURO, '|BN')]],
    ['after two figures that share a size, the smaller one first', 'from 1.2 to 1.5 billion euros', [money(1.2, EURO, '|BN'), money(1.5, EURO, '|BN')]],
    ['before two figures that share a size, the smaller one first', `from ${EURO}1.2 to 1.5 billion`, [money(1.2, EURO, '|BN'), money(1.5, EURO, '|BN')]],
    ['after two figures that only MAY share a size (the larger one first)', 'from 1.5 to 1.2 billion euros', [figure(1.5, '|BN', false, { maybe: true, money: EURO }), money(1.2, EURO, '|BN')]],
    ['before two figures that only MAY share a size (the larger one first)', `from ${EURO}1.5 to 1.2 billion`, [figure(1.5, '|BN', false, { maybe: true, money: EURO }), money(1.2, EURO, '|BN')]],
    ['before two figures of one size', `from ${EURO}1.2 billion to 1.5 billion`, [money(1.2, EURO, '|BN'), money(1.5, EURO, '|BN')]],
    ['after two bare figures joined by "or": the first only MAY have it', 'under 50 or 60 euros', [figure(50, '', false, { maybe: true, money: EURO }), money(60, EURO)]],
    ['before two bare figures joined by "and": the second only MAY have it', `${EURO}5 and 10 kettles`, [money(5, EURO), figure(10, '', false, { maybe: true, money: EURO })]],
    ['before three figures in a row', `from ${EURO}1 to 2 to 3`, [money(1, EURO), money(2, EURO), money(3, EURO)]],
    ['a year takes no money from the figure after it, where no range is written out', 'by 2026 or 50 euros', [figure(2026, '', true), money(50, EURO)]],
    ['a year takes no money from the figure before it, where no range is written out', `${EURO}50 to 2027`, [money(50, EURO), figure(2027, '', true)]],
    // the seventh review, LV-1: in a range that is written out as one, a figure that could be a year MAY be an amount
    ['in a range written out, what could be a year MAY have the money written after the two', 'from 2026 to 50 euros', [figure(2026, '', false, { maybe: true, money: EURO }), money(50, EURO)]],
    ['in a range written out, what could be a year MAY have the money written before the two', `from ${EURO}50 to 2027`, [money(50, EURO), figure(2027, '', false, { maybe: true, money: EURO })]],
    ['a figure of another unit takes none', `from ${EURO}50 to 10%`, [money(50, EURO), figure(10, '|%')]],
    ['other words between them: no money is shared', 'in 19 sheds and 60 euros', [figure(19), money(60, EURO)]],
    ['a dollar amount and a percent stay two things', 'under $40 or 10%', [figure(40), figure(10, '|%')]],
    ['the dollar is shared by nothing: no figure becomes unsure', 'under $40 or 50', [figure(40), figure(50)]],
  ])('money written once for two figures: %s', (_name, line, expected) => {
    expect(numbersIn(line).figures).toEqual(expected);
  });
  // LM-9: a day's number has nothing written against it
  it.each([
    ['a single letter that is a size', 'sold in June 30 m lanterns', [figure(30, '|M')]],
    ['the letter for times', 'by June 30 x', [figure(30, '|X')]],
    ['a short word kept as written', 'by June 30 kg', [figure(30, '|kg')]],
    ['a money word', 'by June 30 euros', [money(30, EURO)]],
    ['a money sign', `by June 30 ${EURO}`, [money(30, EURO)]],
    ['a money code before the day\'s number', 'by CHF 30 June', [money(30, 'chf')]],
    ['the word minus before the day\'s number', 'by minus 30 June', [figure(-30)]],
  ])('a day\'s number with something written against it is a figure, not a day: %s', (_name, line, expected) => {
    const h = numbersIn(line);
    expect(h.days).toEqual([]);
    expect(h.figures).toEqual(expected);
    expect(h.months).toEqual([6]);
  });
  it('a day with nothing written against it is a day as before; a year with something against it is left a figure and the day stands', () => {
    expect(numbersIn('from June 30 to July 2').days).toEqual([{ year: null, month: 6, day: 30 }, { year: null, month: 7, day: 2 }]);
    expect(numbersIn('by June 30 in the yard').days).toEqual([{ year: null, month: 6, day: 30 }]);
    expect(numbersIn('by June 30, 2027').days).toEqual([{ year: 2027, month: 6, day: 30 }]);
    expect(numbersIn('by June 30, 2027').figures).toEqual([]);
    expect(numbersIn('on 30 June 2027').days).toEqual([{ year: 2027, month: 6, day: 30 }]);
    const withMoney = numbersIn('by June 30, 2027 euros');
    expect(withMoney.days).toEqual([{ year: null, month: 6, day: 30 }]);
    expect(withMoney.figures).toEqual([money(2027, EURO)]);
    const before = numbersIn('on 30 June 2027 kg');
    expect(before.days).toEqual([{ year: null, month: 6, day: 30 }]);
    expect(before.figures).toEqual([figure(2027, '|kg')]);
  });
  // LM-5: a number in words, and a numeral that is no plain digit, with what is written against it
  it.each([
    ['a percent', 'falls by two percent.', [mark('two', { unit: '%' })]],
    ['nothing', 'falls by two', [mark('two')]],
    ['a thing counted', 'fewer than two sheds', [mark('two')]],
    ['the word minus', 'falls to minus two', [mark('two', { negative: true })]],
    ['the word minus and a hyphen', 'falls to minus-two', [mark('two', { negative: true })]],
    ['money', 'costs two euros', [mark('two', { money: EURO })]],
    ['a money sign before', `costs ${EURO}two`, [mark('two', { money: EURO })]],
    ['percentage points', 'by two percentage points', [mark('two', { unit: 'PP' })]],
    ['a percent sign joined', 'by two% more', [mark('two', { unit: '%' })]],
    ['a unit after an article', 'by half a percent', [mark('half', { unit: '%' })]],
    ['a unit after "of one"', 'by half of one percent', [mark('half', { unit: '%' })]],
    ['money after an article', 'for half a euro', [mark('half', { money: EURO })]],
    ['an article with no unit after it', 'half the sheds', [mark('half')]],
    // the seventh review, LU-1: past the article the reading is the one after a figure, so a unit kept as written is read too
    ['an article and a short word that is no unit the code knows: kept as written', 'half a kg', [mark('half', { unit: 'kg' })]],
    ['each word of a hyphened number, the unit on the last', 'twenty-two percent', [mark('twenty'), mark('two', { unit: '%' })]],
    ['a size and money: each word with what follows it', 'two million euros', [mark('two', { unit: 'M', money: EURO }), mark('million', { money: EURO })]],
    ['a size word that is a figure\'s size is no word of its own', 'below 1.2 billion sheds', []],
  ])('a number in words is read with what is written against it: %s', (_name, line, expected) => {
    expect(numbersIn(line).wordFigures).toEqual(expected);
  });
  it.each([
    ['a percent', `${HALF_SIGN} percent`, [mark(HALF_SIGN, { unit: '%' })]],
    ['nothing', `${HALF_SIGN} full`, [mark(HALF_SIGN)]],
    ['the word minus', `minus ${HALF_SIGN}`, [mark(HALF_SIGN, { negative: true })]],
    ['money', `${EURO}${HALF_SIGN}`, [mark(HALF_SIGN, { money: EURO })]],
    ['a run of two is one', `${HALF_SIGN}${HALF_SIGN} percent`, [mark(`${HALF_SIGN}${HALF_SIGN}`, { unit: '%' })]],
  ])('a numeral that is no plain digit is read with what is written against it: %s', (_name, line, expected) => {
    expect(numbersIn(line).glyphFigures).toEqual(expected);
  });
  // the two rules, on the reader's own inputs and their kin: [the stored text, the plain clause, what the refusal names, does the row keep it]
  it.each([
    ['LM-1: stored euros after a size, written as dollars', 'reports sales below 1.2 billion euros.', 'the kettle brings in below $1.2bn', 'digit', false],
    ['LM-1: stored dollars with a size, written as euros after it', 'reports sales below $1.2 billion.', 'the kettle brings in below 1.2 billion euros', 'digit', false],
    ['LM-1: stored euros after a size, written with the euro sign', 'reports sales below 1.2 billion euros.', `the kettle brings in below ${EURO}1.2bn`, null, true],
    ['LM-1: stored yen after a short size, written as dollars', 'reports sales below 1.2bn yen.', 'the kettle brings in below $1.2bn', 'digit', false],
    ['LM-1: stored pounds by their code after a size, written bare', 'raises 3 million GBP.', 'the kettle raises 3 million', 'digit', false],
    ['LM-2: stored dollars, written with a euro sign and a space', 'price falls below $50.', `the kettle costs under ${EURO} 50`, 'digit', false],
    ['LM-2: a stored euro sign and a space, written as dollars', `price falls below ${EURO} 50.`, 'the kettle costs under $50', 'digit', false],
    ['LM-2: a stored euro sign after a space, written as dollars', `price falls below 50 ${EURO}.`, 'the kettle costs under $50', 'digit', false],
    ['LM-2: a stored euro sign and a space, written joined', `price falls below ${EURO} 50.`, `the kettle costs under ${EURO}50`, null, true],
    ['LM-3: a stored code before, written as dollars', 'price falls below CHF 50.', 'the kettle costs under $50', 'digit', false],
    ['LM-3: a stored code before, written after', 'price falls below CHF 50.', 'the kettle costs under 50 CHF', null, true],
    ['LM-3: a stored code before, written as another code', 'price falls below CHF 50.', 'the kettle costs under CAD 50', 'digit', false],
    ['LM-4: a stored size with a slash, written bare', 'reports sales below $3 bn/year.', 'the kettle brings in below $3', 'digit', false],
    ['LM-4: a stored size with a slash, written the same way', 'reports sales below $3 bn/year.', 'the kettle brings in below $3bn/year', null, true],
    ['LM-4: a stored bare 19, written with a percent and a slash', 'sells fewer than 19 sheds.', 'the kettle sells 19 percent/year fewer lanterns', 'digit', false],
    ['LM-4: stored cents with a slash, written as dollars', 'earns under 50 cents/share.', 'the kettle earns under $50', 'digit', false],
    ['LM-5: a stored number in words with a percent, written bare: the refusal is the go\'s letter (the same word), the row is not', 'sales fall by two percent.', 'the kettle falls by two', null, false],
    ['LM-5: a stored bare number in words, written with a percent: the same', 'sells fewer than two sheds.', 'the kettle sells two percent fewer lanterns', null, false],
    ['LM-5: a stored "minus two", written bare', 'growth falls to minus two.', 'the kettle slows to two', null, false],
    ['LM-5: stored "two euros", written bare', 'price falls below two euros.', 'the kettle costs under two', null, false],
    ['LM-5: a stored number in words with a percent, written the same', 'sales fall by two percent.', 'the kettle falls by two percent', null, true],
    ['LM-5: a stored number in words with a percent, written with the sign', 'sales fall by two percent.', 'the kettle falls by two %', null, true],
    ['LM-5: stored "half a percent", written bare', 'growth falls by half a percent.', 'the kettle slows by half', null, false],
    ['LM-5: a stored fraction sign, written with a percent', `sells ${HALF_SIGN} of its sheds.`, `the kettle sells ${HALF_SIGN} percent of its lanterns`, 'digit', false],
    ['LM-5: a stored fraction sign with a percent, written bare', `growth falls by ${HALF_SIGN} percent.`, `the kettle slows by ${HALF_SIGN}`, 'digit', false],
    ['LM-6: stored "US cents", written as dollars', 'price falls below 50 US cents.', 'the kettle costs under $50', 'digit', false],
    ['LM-6: stored "US cents", written as cents', 'price falls below 50 US cents.', 'the kettle costs under 50 cents', null, true],
    ['LM-6: stored "euro cents", written as euros', 'price falls below 50 euro cents.', `the kettle costs under ${EURO}50`, 'digit', false],
    ['LM-7: stored yuan, written as dollars', 'price falls below 50 yuan.', 'the kettle costs under $50', 'digit', false],
    ['LM-7: stored francs, written as dollars', 'price falls below 50 francs.', 'the kettle costs under $50', 'digit', false],
    ['LM-7: stored Canadian dollars, written as dollars', 'price falls below 50 Canadian dollars.', 'the kettle costs under $50', 'digit', false],
    ['LM-7: stored US dollars, written as dollars', 'price falls below 50 US dollars.', 'the kettle costs under $50', null, true],
    ['LM-7: a stored bare 5, written with a size in the plural', 'sells fewer than 5 sheds.', 'the kettle sells 5 millions of lanterns', 'digit', false],
    ['LM-7: a stored size, written in the plural', 'sells fewer than 5 million sheds.', 'the kettle sells under 5 millions of lanterns', null, true],
    ['LM-7: a stored bare 20, written in bips', 'cuts 20 jobs.', 'the kettle cuts by 20 bips', 'digit', false],
    ['LM-8: a stored 5%, written "minus-5%"', 'growth falls below 5%.', 'the kettle slows to below minus-5%', 'digit', false],
    ['LM-8: a stored -5%, written "minus-5%"', 'growth falls below -5%.', 'the kettle slows to below minus-5%', null, true],
    ['LM-9: a stored day, written with a size after its number', 'opens by June 30.', 'the kettle sold in June 30 m lanterns', 'digit', false],
    ['kin: money after two stored figures of one size, the first written as dollars', 'sales between 1.2 billion and 1.5 billion euros.', 'the kettle brings in above $1.2 billion', 'digit', false],
    ['kin: money before two stored figures, the second written as dollars', `sales between ${EURO}1.2 and 1.5 billion.`, 'the kettle brings in below $1.5 billion', 'digit', false],
    ['the go\'s own pair still holds: a stored 1.90 and a written $1.90', 'earns under 1.90 a share.', 'the kettle earns under $1.90 a share', null, true],
    ['and the other way round', 'earns under $1.90 a share.', 'the kettle earns under 1.90 a share', null, true],
  ])('the refusal and the row: %s', (_name, storedText, line, named, keeps) => {
    const held = stored(storedText);
    expect(strayNumberOf(line, held)?.category ?? null).toBe(named);
    expect(keepsEach(line, held)).toBe(keeps);
    // a stored text always reads clean against itself and keeps each of its own
    expect(strayNumberOf(storedText, held)).toBe(null);
    expect(keepsEach(storedText, held)).toBe(true);
  });
});

// WHAT THE FIFTH REVIEW FOUND STILL UNREAD (28 Dec 2026, LO-1 to LO-5, LP-1 to LP-3, LP-6): a coin or a pound with
// whose it is, "pounds sterling", a unit or money after a sign joined to the figure, a size after its money, a next
// word with another figure in it, a minus joined to money that stands apart, "hundred" and "dozen" after a figure, and
// a part of a whole after a number in words.
describe('THE READING GOES ON TO THE END OF WHAT IS WRITTEN AGAINST A NUMBER (the fifth review)', () => {
  it.each([
    // LO-1: the coin of the money whose it is
    ['"Canadian cents"', 'below 50 Canadian cents.', [money(50, 'canadian', '|CENT')]],
    ['"Hong Kong cents"', 'below 50 Hong Kong cents', [money(50, 'hong kong', '|CENT')]],
    ['"British pence"', 'below 50 British pence', [money(50, 'british', '|PENCE')]],
    ['"US cents" are the dollar\'s still', 'below 50 US cents', [figure(50, '|CENT')]],
    // LO-3: the pound
    ['"pounds sterling" after a size', 'below 1.2 billion pounds sterling.', [money(1.2, POUND, '|BN')]],
    ['"pounds sterling"', 'below 50 pounds sterling', [money(50, POUND)]],
    ['"pound sterling"', 'below 50 pound sterling', [money(50, POUND)]],
    ['"pounds" alone is a weight as well: no money', 'weighs 50 pounds', [figure(50)]],
    ['"British pounds": the pound with whose it is, as written', 'below 50 British pounds', [money(50, 'british pound')]],
    ['"Egyptian pounds" are other pounds', 'below 50 Egyptian pounds.', [money(50, 'egyptian pound')]],
    ['"US pounds" are a weight', 'weighs 50 US pounds', [figure(50)]],
    // LO-2: past what is joined to it and is not letters alone, the reading goes on
    ['a percent after a plus joined to the figure', 'grows by 10+ percent.', [figure(10, '|+%')]],
    ['the same, all joined', 'grows by 10+%', [figure(10, '|+%')]],
    ['basis points after a plus', 'cut by 20+ bps', [figure(20, '|+BP')]],
    ['a size after a plus', 'above $3+ bn', [figure(3, '|+BN')]],
    ['money after a size with a plus, joined', 'above 5bn+ euros.', [money(5, EURO, '|bn+')]],
    ['money after a size with a plus, apart', 'above 3 bn+ euros', [money(3, EURO, '|bn+')]],
    ['a longer word after a plus is the thing counted', 'holds 5+ cups', [figure(5, '|+')]],
    ['a short word after a plus is added to it', 'holds 5+ kg', [figure(5, '|+kg')]],
    ['letters alone end the reading: an ordinal and a short word', 'the 30th hut', [figure(30, '|th')]],
    ['letters alone end the reading: an ordinal and three capitals', 'its 3rd FDA nod', [figure(3, '|rd')]],
    ['money after a short unit kept as written', 'above 5 mio euros.', [money(5, EURO, '|mio')]],
    ['a short unit kept as written, with no money', 'above 5 mio', [figure(5, '|mio')]],
    // LP-1: a size after its money
    ['a size after a money code', 'below 1.2 EUR bn.', [money(1.2, EURO, '|BN')]],
    ['a size after the dollar\'s code', 'below 1.2 USD bn', [figure(1.2, '|BN')]],
    ['a size after a money sign that stands apart', `below 50 ${EURO} m`, [money(50, EURO, '|M')]],
    ['a size after three capitals', 'below 50 CHF mn', [money(50, 'chf', '|M')]],
    ['a size in a word after its money', 'below 50 USD million', [figure(50, '|M')]],
    ['no size after its money', 'below 50 euros a year', [money(50, EURO)]],
    // no size still; from the seventh review on it is kept as written, with its hyphen, as it is right after a figure
    ['a single letter after a hyphen is no size: it is kept as written', 'below 50 EUR-m', [money(50, EURO, '|-m')]],
    // LP-2: another figure stands in the next word
    ['a unit and a slash before another figure', 'below $3 bn/FY27.', [figure(3, '|bn/fy'), figure(27, 'bn/fy|')]],
    ['a percent and a slash before another figure', 'falls 19 percent/Q3', [figure(19, '|percent/q'), figure(3, 'percent/q|')]],
    ['letters alone before another figure are that figure\'s own', 'sold 5 Q3 kettles', [figure(5), figure(3, 'q|')]],
    ['and a year\'s letters', 'sold 5 FY27 kettles', [figure(5), figure(27, 'fy|')]],
    ['a money sign before another figure is that figure\'s own', 'sold 5 US$10 kettles', [figure(5), figure(10)]],
    ['a sign before another figure is that figure\'s own', 'sold 5 ~10 kettles', [figure(5), figure(10, '~|')]],
    // LP-3: a minus joined to the money that stands before it
    ['a minus joined to a money sign that stands apart', `under -${EURO} 50`, [money(-50, EURO)]],
    ['a minus joined to a money code', 'under -CHF 50', [money(-50, 'chf')]],
    ['a minus joined to the dollar\'s code', 'under -USD 50', [figure(-50)]],
    ['a plus joined to a money sign', `under +${EURO} 50`, [money(50, EURO)]],
    ['a word and its hyphen before a money sign are no minus', `a mid-${EURO} 50 kettle`, [money(50, EURO)]],
    ['a word and its hyphen before a money code are no minus', 'a mid-CHF 50 kettle', [money(50, 'chf')]],
    // LO-4: "hundred" and "dozen" are sizes
    ['"hundred" after a figure is its size', 'fewer than 5 hundred sheds.', [figure(5, '|HUNDRED')]],
    ['"dozen" after a figure is its size', 'fewer than 2 dozen sheds', [figure(2, '|DOZEN')]],
    ['money after "hundred"', 'below 5 hundred euros', [money(5, EURO, '|HUNDRED')]],
    ['two figures share "hundred"', 'from 5 to 6 hundred sheds', [figure(5, '|HUNDRED'), figure(6, '|HUNDRED')]],
    ['two figures only MAY share "hundred" with "or"', '5 or 6 hundred sheds', [maybe(5, 'HUNDRED'), figure(6, '|HUNDRED')]],
    // LP-4: the units no row reached
    ['two figures share "crore"', 'between 5 and 6 crore', [figure(5, '|CRORE'), figure(6, '|CRORE')]],
    ['two figures only MAY share "crore" with "or"', '5 or 6 crore', [maybe(5, 'CRORE'), figure(6, '|CRORE')]],
    ['two figures share "pence"', 'from 50 to 60 pence', [figure(50, '|PENCE'), figure(60, '|PENCE')]],
    ['two figures only MAY share "pence" with "or"', '50 or 60 pence', [maybe(50, 'PENCE'), figure(60, '|PENCE')]],
    ['money after "lakh"', 'below 5 lakh rupees', [money(5, 'rupee', '|LAKH')]],
    // LP-6: three capitals that are no money code are then a short word like any other
    ['a month\'s short name in three capitals, after a figure, is a short word kept as written', 'the 19 JAN lanterns', [figure(19, '|jan')]],
    ['the same in small letters', 'the 19 jan lanterns', [figure(19, '|jan')]],
  ])('a figure: %s', (_name, line, expected) => {
    expect(numbersIn(line).figures).toEqual(expected);
  });
  it.each([
    ['a part of a whole, joined by a hyphen (LO-5)', 'fall by two-thirds.', [mark('two', { unit: 'THIRD' })]],
    ['a part of a whole, apart', 'fall by two thirds', [mark('two', { unit: 'THIRD' })]],
    ['quarters', 'by three-quarters', [mark('three', { unit: 'QUARTER' })]],
    ['fourths are quarters', 'by three fourths', [mark('three', { unit: 'QUARTER' })]],
    ['another part is another number', 'by two-fifths', [mark('two', { unit: 'FIFTH' })]],
    ['any other word joined by a hyphen, as written', 'a two-year low', [mark('two', { unit: '-year' })]],
    ['the same word apart is the thing counted', 'for two years', [mark('two')]],
    ['a hyphen with spaces around it joins nothing', 'two - year', [mark('two')]],
    ['a number in words joined to it is a number of its own', 'twenty-two sheds', [mark('twenty'), mark('two')]],
    ['"hundred" after a number in words is its size (LO-4)', 'two hundred sheds', [mark('two', { unit: 'HUNDRED' }), mark('hundred')]],
    ['"dozen" after an article (LO-4)', 'half a dozen sheds', [mark('half', { unit: 'DOZEN' }), mark('dozen')]],
  ])('a number in words: %s', (_name, line, expected) => {
    expect(numbersIn(line).wordFigures).toEqual(expected);
  });
  // the two rules, on the readers' own inputs and their kin: [the stored text, the plain clause, what the refusal names, does the row keep it]
  it.each([
    ['LO-1: stored Canadian cents, written as dollars', 'price falls below 50 Canadian cents.', 'the kettle costs under $50', 'digit', false],
    ['LO-1: written as cents with no word of whose', 'price falls below 50 Canadian cents.', 'the kettle costs under 50 cents', 'digit', false],
    ['LO-1: written the same way', 'price falls below 50 Canadian cents.', 'the kettle costs under 50 Canadian cents', null, true],
    ['LO-2: a stored "10+ percent", written "10+"', 'grows by 10+ percent.', 'the kettle sells 10+ lanterns', 'digit', false],
    ['LO-2: written with its percent', 'grows by 10+ percent.', 'the kettle grows by 10+%', null, true],
    ['LO-2: stored euros after "5bn+", written as dollars', 'sales above 5bn+ euros.', 'the kettle brings in above $5bn+ of sheds', 'digit', false],
    ['LO-2: a stored "20+ bps", written "20+"', 'cuts rates by 20+ bps.', 'the kettle cools by 20+ at once', 'digit', false],
    ['LO-2, its kin: stored "5 mio euros", written as dollars', 'sales above 5 mio euros.', 'the kettle brings in above $5 mio', 'digit', false],
    ['LO-3: stored pounds sterling, written as dollars', 'sales below 1.2 billion pounds sterling.', 'the kettle brings in below $1.2bn', 'digit', false],
    ['LO-3: written with the pound sign', 'sales below 1.2 billion pounds sterling.', `the kettle brings in below ${POUND}1.2bn`, null, true],
    ['LO-3: stored British pounds, written as dollars', 'price falls below 50 British pounds.', 'the kettle costs under $50', 'digit', false],
    ['LO-4: a stored "5 hundred", written "5"', 'sells fewer than 5 hundred sheds.', 'the kettle sells fewer than 5 lanterns', 'digit', false],
    ['LO-4: written "5 hundred"', 'sells fewer than 5 hundred sheds.', 'the kettle sells fewer than 5 hundred lanterns', null, true],
    // the refusal asks for a number in words by its word alone (the go's letter); the row asks for the same number
    ['LO-5: stored "two-thirds", written "two"', 'sales fall by two-thirds.', 'the kettle falls by two', null, false],
    ['LO-5: written "two-fifths"', 'sales fall by two-thirds.', 'the kettle falls by two-fifths', null, false],
    ['LO-5: written "two thirds"', 'sales fall by two-thirds.', 'the kettle falls by two thirds', null, true],
    ['LP-1: stored "1.2 EUR bn", written without its size', 'sales below 1.2 EUR bn.', `the kettle brings in below ${EURO}1.2`, 'digit', false],
    ['LP-1: written with its size', 'sales below 1.2 EUR bn.', `the kettle brings in below ${EURO}1.2bn`, null, true],
    ['LP-1: stored "50 USD million", written "$50"', 'sales below 50 USD million.', 'the kettle brings in below $50', 'digit', false],
    ['LP-1: written "$50 million"', 'sales below 50 USD million.', 'the kettle brings in below $50 million', null, true],
    ['LP-2: stored "$3 bn/FY27", written "$3"', 'sales below $3 bn/FY27.', 'the kettle brings in below $3', 'digit', false],
    ['LP-3: a stored euro sign and a space, written with a minus joined to the sign', `falls below ${EURO} 50.`, `the kettle costs under -${EURO} 50`, 'digit', false],
    ['an ordinal still answers for itself before another short word', 'closes its 30th yard.', 'the kettle maker shuts its 30th hut', null, true],
  ])('the refusal and the row: %s', (_name, storedText, line, named, keeps) => {
    const held = stored(storedText);
    expect(strayNumberOf(line, held)?.category ?? null).toBe(named);
    expect(keepsEach(line, held)).toBe(keeps);
  });
});

describe('NO WORD IN THE PLACE OF A UNIT OR OF MONEY IS DROPPED BECAUSE MORE IS WRITTEN AGAINST IT (the sixth review)', () => {
  const EM_DASH = ch(0x2014);
  const EN_DASH = ch(0x2013);
  it.each([
    // LR-1: in the place of the money stands a word that is not all letters
    ['a money word with more against it, after a size', 'below 1.2 billion euros/year.', [figure(1.2, '|BN euros/year')]],
    ['a money sign with more against it, after a size', `below 1.2 billion ${EURO}/year`, [figure(1.2, `|BN ${EURO}/year`)]],
    ['a money word with more against it, after a unit kept as written', 'above 5 mio euros/year', [figure(5, '|mio euros/year')]],
    ['"US cents" with more against them', 'below 50 US cents/pound.', [figure(50, '|us cents/pound')]],
    ['whose coin it is, with more against it', 'below 50 Canadian cents/share', [figure(50, '|canadian cents/share')]],
    ['whose dollars they are, with more against them', 'below 50 Canadian dollars/share', [figure(50, '|canadian dollars/share')]],
    ['whose dollars they are, and a plus', 'below 50 Canadian dollars+', [figure(50, '|canadian dollars+')]],
    ['whose pence they are, with more against them', 'below 50 British pence/share', [figure(50, '|british pence/share')]],
    ['"pounds sterling" with more against it', 'below 50 pounds sterling/share', [figure(50, '|pounds sterling/share')]],
    ['whose pounds sterling, with more against it', 'below 50 British pounds sterling/share', [figure(50, '|british pounds sterling/share')]],
    ['a longer word after whose it is, all letters, is the thing counted still', 'below 50 Canadian stores', [figure(50)]],
    ['a money word alone after a size is read as before', 'below 1.2 billion euros a year', [money(1.2, EURO, '|BN')]],
    // LR-2: after its money the next word is read as the first word after a figure is
    ['a size with more against it, after its money', 'below 1.2 EUR bn/year.', [money(1.2, EURO, '|bn/year')]],
    ['a short unit kept as written, after its money', 'below 1.2 EUR mio', [money(1.2, EURO, '|mio')]],
    ['a coin with more against it, after its money', 'below 50 euro cents/share', [money(50, EURO, '|cents/share')]],
    ['a unit and a slash before another figure, after its money', 'below 3 USD bn/FY27', [figure(3, '|bn/fy'), figure(27, 'bn/fy|')]],
    ['another unit the code knows, after its money', 'below 5 EUR pts', [money(5, EURO, '|PT')]],
    ['a short word of the list says nothing after its money', 'below 50 euros per kg', [money(50, EURO)]],
    ['a longer word after its money is no unit', 'below 50 euros each', [money(50, EURO)]],
    // LR-3, LS-5: a money sign and a slash before another figure in the next word
    ['a money sign and a slash before another figure are this figure\'s too', `above 50 ${EURO}/100 kg.`, [figure(50, `|${EURO}/`), figure(100, `${EURO}/|kg`)]],
    ['the same before a year', `below 50 ${EURO}/2027`, [figure(50, `|${EURO}/`), figure(2027, `${EURO}/|`)]],
    ['a percent and a slash before another figure (LS-6)', 'falls 19 %/2027', [figure(19, '|%/'), figure(2027, '%/|')]],
    ['a sign alone before another figure is not this figure\'s', 'sold 5 /10 kettles', [figure(5), figure(10, '/|')]],
    ['a money sign with whose it is, before another figure, is that figure\'s own', 'sold 5 C$10 kettles', [figure(5), money(10, 'c$')]],
    // LR-4: an abbreviation's point
    ['an abbreviation\'s point after a size, apart', 'below 1.2 bn. euros.', [money(1.2, EURO, '|BN')]],
    ['an abbreviation\'s point after a size, joined', 'below 1.2bn. euros', [money(1.2, EURO, '|BN')]],
    ['an abbreviation\'s point after a unit kept as written', 'above 5 mio. euros', [money(5, EURO, '|mio')]],
    // the seventh review, LU-4 and LV-3: a point and a capital may be an abbreviation's point or a sentence's end. The
    // code cannot tell, so money read after it is kept WITH ITS POINT: no bare "1.2 bn" and no "1.2 bn euros" answers it
    ['a point after a size and a capital: the money after it is kept with its point', 'below 1.2 bn. Euros were weak', [money(1.2, `.${EURO}`, '|BN')]],
    ['the same, joined, with whose money it is', 'below $1.2bn. The yen fell', [money(1.2, `|.the ${YEN}`, '|BN')]],
    ['a longer word after such a point says nothing', 'below 1.2 bn. Margins fell', [figure(1.2, '|BN')]],
    ['a point after a bare figure is no abbreviation\'s', 'below 5. euros rose', [figure(5)]],
    ['the company\'s own name after a sentence\'s end says nothing', `below $1.2bn. ${OWN_NAME_WORD} then shuts its sheds`, [figure(1.2, '|BN')]],
    // LR-5: a unit kept as written, written once after two figures
    ['two figures may share a unit kept as written', 'between 10 and 12 mio sheds.', [maybe(10, 'mio'), figure(12, '|mio')]],
    ['whatever joins them', 'from 10 to 12 kg', [maybe(10, 'kg'), figure(12, '|kg')]],
    ['a unit with a plus', 'from 5 to 6 bn+', [maybe(5, 'bn+'), figure(6, '|bn+')]],
    ['a unit the code knows is shared', 'from 10 to 12 million sheds', [figure(10, '|M'), figure(12, '|M')]],
    ['a unit the code knows is only MAYBE shared with "or", as before', '10 or 12 million sheds', [maybe(10, 'M'), figure(12, '|M')]],
    ['no unit after the second: nothing to share', 'from 10 to 12 sheds', [figure(10), figure(12)]],
    // LR-6, a stated limit until the exam owner's ruling of 28 Dec 2026 (point 5): whose dollar it is, before its sign
    ['whose dollar it is, in words before its sign, is read with it', 'below Hong Kong $50.', [money(50, 'hong kong $')]],
    ['joined to the sign it is read', 'below HK$50', [money(50, 'hk$')]],
    // LS-1: a unit or money in two words, the second with more against it
    ['"per cent" with more against it', 'under 19 per cent/year.', [figure(19, '|per cent/year')]],
    ['"percentage points" with more against them', 'under 20 percentage points/year.', [figure(20, '|percentage points/year')]],
    ['"basis points" with more against them', 'by 50 basis points/quarter', [figure(50, '|basis points/quarter')]],
    ['"pounds sterling" with more against it, after a size', 'below 1.2 billion pounds sterling/year.', [figure(1.2, '|BN pounds sterling/year')]],
    ['"per cent" with nothing against it is a percent as before', 'under 19 per cent a year', [figure(19, '|%')]],
    ['"per" before any other word is no unit', 'under 19 per shed/year', [figure(19)]],
    // LS-2: the pound's own word with a capital
    ['"British Pounds" with more words after', 'below 50 British Pounds by then.', [money(50, 'british pound')]],
    ['"Egyptian Pounds"', 'below 50 Egyptian Pounds a share', [money(50, 'egyptian pound')]],
    ['"British Pounds" at the end', 'below 50 British Pounds', [money(50, 'british pound')]],
    ['"British pound", one of them (LS-6)', 'below 50 British pound', [money(50, 'british pound')]],
    ['"US Pounds" are a weight still', 'weighs 50 US Pounds of nails', [figure(50)]],
    ['"Pounds" alone, with a capital, is a weight still', 'weighs 50 Pounds of nails', [figure(50)]],
    // LS-3: money after "in" or "of"
    ['money after "in", after a size', 'below 1.2 billion in euros.', [money(1.2, EURO, '|BN')]],
    ['money after "of"', 'below 50 of euros', [money(50, EURO)]],
    ['money after "of", after a size', 'below 1.2 billion of yen', [money(1.2, YEN, '|BN')]],
    ['whose money it is, after "in"', 'below 5 million in Canadian dollars', [money(5, 'canadian $', '|M')]],
    ['the dollar after "in" is the dollar', 'below 5 million in US dollars', [figure(5, '|M')]],
    ['money with more against it, after "in"', 'below 1.2 billion in euros/year', [figure(1.2, '|BN in euros/year')]],
    ['a coin with more against it, after "in"', 'below 50 in cents/share', [figure(50, '|in cents/share')]],
    ['a money sign with more against it, after "in"', `below 1.2 billion in ${EURO}/year`, [figure(1.2, `|BN in ${EURO}/year`)]],
    ['"pounds sterling" with more against it, after "in"', 'below 1.2 billion in pounds sterling/year', [figure(1.2, '|BN in pounds sterling/year')]],
    ['"In" with a capital is no link: it is read as whose the money is, as written', 'below 1.2 billion In euros', [money(1.2, `in ${EURO}`, '|BN')]],
    ['anything else after "in" is not the figure\'s', 'won 3 in A/B tests', [figure(3)]],
    ['nor after "of"', 'sold 5 of its/their sheds', [figure(5)]],
    ['another figure after "in" is a figure of its own', 'sold 5 in 2027', [figure(5), figure(2027, '', true)]],
    ['money after any other word in small letters is not read (a stated limit)', 'below 5 more euros', [figure(5)]],
    // LS-6: the entries no row reached
    ['money after "dozen"', 'below 5 dozen euros', [money(5, EURO, '|DOZEN')]],
    ['two figures share "dozen"', 'from 2 to 3 dozen sheds', [figure(2, '|DOZEN'), figure(3, '|DOZEN')]],
    ['two figures only MAY share "dozen" with "or"', '2 or 3 dozen sheds', [maybe(2, 'DOZEN'), figure(3, '|DOZEN')]],
  ])('a figure: %s', (_name, line, expected) => {
    expect(numbersIn(line).figures).toEqual(expected);
  });
  it.each([
    // LS-4: a hyphen joins a word to a number in words; a longer dash is punctuation
    ['a long dash joins nothing', `fall by half${EM_DASH}a record.`, [mark('half')]],
    ['a shorter dash joins nothing', `a two${EN_DASH}year low`, [mark('two')]],
    ['the plain hyphen joins', 'a two-year low', [mark('two', { unit: '-year' })]],
    ['the hyphen U+2010 joins', `a two${ch(0x2010)}year low`, [mark('two', { unit: '-year' })]],
    ['the hyphen that does not break joins', `a two${ch(0x2011)}year low`, [mark('two', { unit: '-year' })]],
    ['a part of a whole after a long dash is a part of it still', `by two${EM_DASH}thirds`, [mark('two', { unit: 'THIRD' })]],
    ['the numerals that are no plain digit: "of" between two of them says nothing', `${HALF_SIGN} of ${HALF_SIGN}`, [mark(HALF_SIGN), mark(HALF_SIGN)], 'glyphFigures'],
  ])('a number in words: %s', (_name, line, expected, list = 'wordFigures') => {
    expect(numbersIn(line)[list]).toEqual(expected);
  });
  // the two rules, on the readers' own inputs and their kin: [the stored text, the plain clause, what the refusal names, does the row keep it]
  it.each([
    ['LR-1: stored euros/year after a size, written as dollars', 'sells below 1.2 billion euros/year.', 'the kettle brings in less than $1.2 billion a year', 'digit', false],
    ['LR-1: written the same way', 'sells below 1.2 billion euros/year.', 'the kettle brings in less than 1.2 billion euros/year', null, true],
    ['LR-1: stored US cents/pound, written as dollars', 'price falls below 50 US cents/pound.', 'the kettle costs under $50', 'digit', false],
    ['LR-1: stored Canadian dollars/share, written as dollars', 'price falls below 50 Canadian dollars/share.', 'the kettle costs under $50', 'digit', false],
    ['LR-2: stored "1.2 EUR bn/year", written without its size', 'sells below 1.2 EUR bn/year.', `the kettle brings in less than ${EURO}1.2 a year`, 'digit', false],
    ['LR-2: stored "1.2 EUR mio", written without it', 'sells below 1.2 EUR mio.', `the kettle brings in less than ${EURO}1.2`, 'digit', false],
    ['LR-2: written with it', 'sells below 1.2 EUR mio.', `the kettle brings in less than ${EURO}1.2 mio`, null, true],
    ['LR-2: stored euro cents/share, written as euros', 'price falls below 50 euro cents/share.', `the kettle costs under ${EURO}50`, 'digit', false],
    ['LR-3: a stored euro sign and slash before another figure, written as dollars', `price rises above 50 ${EURO}/100 kg.`, 'the kettle costs above $50', 'digit', false],
    ['LR-4: stored "1.2 bn. euros", written as dollars', 'sells below 1.2 bn. euros.', 'the kettle brings in less than $1.2bn', 'digit', false],
    ['LR-4: written as euros', 'sells below 1.2 bn. euros.', `the kettle brings in less than ${EURO}1.2bn`, null, true],
    ['LR-5: stored "between 10 and 12 mio", written "10"', 'sells between 10 and 12 mio sheds.', 'the kettle sells fewer than 10 lanterns', 'digit', false],
    ['LR-5: written the same way', 'sells between 10 and 12 mio sheds.', 'the kettle sells between 10 and 12 mio lanterns', null, true],
    ['LR-6: stored "Hong Kong $50", written "$50" (the ruling, point 5)', 'price falls below Hong Kong $50.', 'the kettle costs under $50', 'digit', false],
    ['LS-1: stored "19 per cent/year", written "19"', 'grows under 19 per cent/year.', 'the kettle slows by 19', 'digit', false],
    ['LS-1: stored "20 percentage points/year", written "20"', 'grows under 20 percentage points/year.', 'the kettle slows by 20', 'digit', false],
    ['LS-1: stored pounds sterling/year, written as dollars', 'sales below 1.2 billion pounds sterling/year.', 'the kettle brings in below $1.2bn', 'digit', false],
    ['LS-2: stored "British Pounds", written as dollars', 'price falls below 50 British Pounds by then.', 'the kettle costs under $50', 'digit', false],
    ['LS-2: written as British pounds', 'price falls below 50 British Pounds by then.', 'the kettle costs under 50 British pounds', null, true],
    ['LS-3: stored "1.2 billion in euros", written as dollars', 'sales below 1.2 billion in euros.', 'the kettle brings in below $1.2bn', 'digit', false],
    ['LS-3: written as euros', 'sales below 1.2 billion in euros.', `the kettle brings in below ${EURO}1.2bn`, null, true],
    ['LS-4: a stored "half" before a long dash, written "half"', `sales fall by half${EM_DASH}a record.`, 'the kettle falls by half', null, true],
  ])('the refusal and the row: %s', (_name, storedText, line, named, keeps) => {
    const held = stored(storedText);
    expect(strayNumberOf(line, held)?.category ?? null).toBe(named);
    expect(keepsEach(line, held)).toBe(keeps);
  });
});

describe('WHAT IS READ AFTER A FIGURE, PLACE BY PLACE (the seventh review)', () => {
  it.each([
    // LU-2, LV-6: after its money the reading goes on, whether or not a unit was read before the money
    ['a coin after a size and its money', 'below 1.2 billion euro cents.', [money(1.2, EURO, '|BN CENT')]],
    ['a coin with more against it, after a unit kept as written and its money', 'below 5 mio euro cents/share', [money(5, EURO, '|mio cents/share')]],
    ['a rate that stands apart, after a size and its money', 'below 1.2 billion euros /year', [money(1.2, EURO, '|BN /year')]],
    ['a rate written with points, after a size and its money', 'below 1.2 billion euros p.a.', [money(1.2, EURO, '|BN p.a')]],
    ['the same after whose money it is', 'below 1.2 billion Swiss francs p.a.', [money(1.2, 'swiss franc', '|BN p.a')]],
    ['a rate after a size that follows its money', 'below 1.2 EUR bn /year', [money(1.2, EURO, '|BN /year')]],
    ['a rate after money alone is read as before', 'below 50 euros /year', [money(50, EURO, '|/year')]],
    ['a short word after money alone is its unit as before', 'below 50 euros tax', [money(50, EURO, '|tax')]],
    ['a short word after a size and its money is not read (a stated limit)', 'below 1.2 billion yen tax', [money(1.2, YEN, '|BN')]],
    ['a word that is not all letters is read after one that is not', 'below 5 kg/t CHF', [money(5, 'chf', '|kg/t')]],
    // LU-3: a second money right after the first: both, as written
    ['three capitals after its money are a second money', 'below 1.2 EUR MIO.', [money(1.2, `${EURO}|mio`)]],
    ['the same as when the first stands before the figure', `below ${EURO}1.2 MIO`, [money(1.2, `${EURO}|mio`)]],
    ['a second money code', 'below 50 EUR CAD', [money(50, `${EURO}|cad`)]],
    ['a second money in words, with whose it is', 'below 50 euros Swiss francs', [money(50, `${EURO}|swiss franc`)]],
    ['the same money twice is that money', 'below 50 EUR euros', [money(50, EURO)]],
    // LU-4, LV-3: a point after a size or after a unit kept as written, and no word in small letters after it
    ['a money code after a size and a point', 'below 1.2 bn. CHF.', [money(1.2, '.chf', '|BN')]],
    ['the same, the size joined', 'below 1.2bn. CHF', [money(1.2, '.chf', '|BN')]],
    ['whose money it is, in words', 'below 1.2 bn. Swiss francs', [money(1.2, '.swiss franc', '|BN')]],
    ['a money sign after a unit kept as written and a point', `below 5 mio. ${EURO}`, [money(5, `.${EURO}`, '|mio')]],
    ['a money code after a unit kept as written and a point', 'below 5 mio. EUR', [money(5, `.${EURO}`, '|mio')]],
    ['a money code with more against it', 'below 1.2 bn. EUR/t', [figure(1.2, '|BN .eur/t')]],
    ['a rate after such a point', 'below 1.2 bn. /year', [figure(1.2, '|BN ./year')]],
    ['a coin, with whose it is', 'below 5 mio. US cents', [figure(5, '|mio .CENT')]],
    ['the dollar after such a point adds nothing, whichever the point is', 'below 1.2 bn. USD is fine', [figure(1.2, '|BN')]],
    ['the dollar in words too', 'below 1.2 bn. US dollars', [figure(1.2, '|BN')]],
    ['a short word after such a point is not read', 'below 5 mio. Tax fell', [figure(5, '|mio')]],
    ['a word in small letters after the point: the point is an abbreviation\'s, as before', 'below 1.2 bn. euros/t', [figure(1.2, '|BN euros/t')]],
    ['after a share and a point nothing is read', 'below 5 pct. EUR bonds', [figure(5, '|%')]],
    ['after money and a point nothing is read: a word of money written out is no abbreviation', 'below 50 euros. Yen fell', [money(50, EURO)]],
    ['after a size, its money and a point nothing is read', 'below 1.2 billion euros. CHF bonds fell', [money(1.2, EURO, '|BN')]],
    // LV-1: a first figure that could be a year, in a range that is written out as one
    ['"between ... and" with a unit kept as written after the two', 'between 2000 and 2500 mio sheds.', [maybe(2000, 'mio'), figure(2500, '|mio')]],
    ['"between ... and" with money after the two, the second the larger and no year: two amounts (LY-4)', 'between 2000 and 2500 euros', [money(2000, EURO), money(2500, EURO)]],
    ['"between ... and", the second could be a year too: the first MAY have the money', 'between 2000 and 2050 euros', [figure(2000, '', false, { maybe: true, money: EURO }), money(2050, EURO)]],
    ['"between ... and", the larger one first: the first MAY have the money (MC-2)', 'between 2000 and 500 euros', [figure(2000, '', false, { maybe: true, money: EURO }), money(500, EURO)]],
    ['"from ... to"', 'from 2000 to 2500 euros', [figure(2000, '', false, { maybe: true, money: EURO }), money(2500, EURO)]],
    ['a dash', '2000-2500 euros', [figure(2000, '', false, { maybe: true, money: EURO }), money(2500, EURO)]],
    ['a percent after the two, after "between": two amounts (LY-4)', 'between 2000 and 2500%', [figure(2000, '|%'), figure(2500, '|%')]],
    ['a percent after the two, after "from": the first MAY share it', 'from 2000 to 2500%', [maybe(2000, '%'), figure(2500, '|%')]],
    ['written with its comma it is no year, and the range is sure', 'between 2,000 and 2,500 euros', [money(2000, EURO), money(2500, EURO)]],
    ['two years stay two years', 'between 2026 and 2027', [figure(2026, '', true), figure(2027, '', true)]],
    ['two years and a percent far behind them', 'from 2026 to 2027 sales fell 5%', [figure(2026, '', true), figure(2027, '', true), figure(5, '|%')]],
    ['"to" with no "from" right before the year: the year stays a year', 'growth of 15% in 2026 to 12%', [figure(15, '|%'), figure(2026, '', true), figure(12, '|%')]],
    // LV-2: money written once after two figures that each have a unit kept as written, or inside a kept unit
    ['money after two figures of one unit kept as written', 'between 1.2 mio and 1.5 mio euros.', [money(1.2, EURO, '|mio'), money(1.5, EURO, '|mio')]],
    ['joined by "or": the first only MAY have it', '1.2 mio or 1.5 mio euros', [figure(1.2, '|mio', false, { maybe: true, money: EURO }), money(1.5, EURO, '|mio')]],
    ['the second has the first one\'s size and more, kept as written: the first MAY share the rest', 'between 1 billion and 1.5 billion euros/year.', [maybe(1, 'BN euros/year'), figure(1.5, '|BN euros/year')]],
    ['two kept units that differ share nothing', 'between 5 kg and 6 mio euros', [figure(5, '|kg'), money(6, EURO, '|mio')]],
    ['two figures of one kept unit and nothing after them', 'between 10 kg and 12 kg', [figure(10, '|kg'), figure(12, '|kg')]],
    // a coin is money's: read after a size, and one word of money or a rate after it
    ['a coin after a size', 'below 1.2 billion cents', [figure(1.2, '|BN CENT')]],
    ['whose coin it is, after a size', 'below 5 million US cents', [figure(5, '|M CENT')]],
    ['one word of money the code knows, after a coin', 'below 50 cents euro', [money(50, EURO, '|CENT')]],
    ['three capitals after a coin are not read (LY-6; a stated limit: "50 cents CAD" is read as 50 cents)', 'below 50 cents CAD', [figure(50, '|CENT')]],
    ['the pound\'s code after pence', 'below 50 pence GBP', [money(50, POUND, '|PENCE')]],
    ['a rate after a coin and its money', 'below 50 euro cents /year', [money(50, EURO, '|CENT /year')]],
    // WHAT IS NOT READ, on purpose
    ['a short word after a size is not read', 'below 5 million kg', [figure(5, '|M')]],
    ['a unit the code knows, after a size, is not read: "2 million times" is 2 million', 'below 2 million times', [figure(2, '|M')]],
    ['nothing is read after a share: a rate', 'above 5% p.a.', [figure(5, '|%')]],
    ['nothing is read after a share: what is measured', 'above 10% EPS growth', [figure(10, '|%')]],
    ['nothing is read after a multiple', 'above 30x P/E', [figure(30, '|X')]],
    ['money after a share is the next figure\'s', 'below 20% of EUR 5 billion', [figure(20, '|%'), money(5, EURO, '|BN')]],
    ['letters joined to a figure that the code does not know end the reading', 'below 50mio euros', [figure(50, '|mio')]],
    ['"to" with no "from" before what could be a year: a year and an amount', 'sells 2000 to 2500 mio sheds', [figure(2000, '', true), figure(2500, '|mio')]],
    ['"and" with no "between" before what could be a year: a year and an amount', 'in 2026 and 5 mio more', [figure(2026, '', true), figure(5, '|mio')]],
    ['a goal for a year, raised to an amount: the year stays a year', 'raises its goal for 2026 to 5 billion euros', [figure(2026, '', true), money(5, EURO, '|BN')]],
  ])('a figure: %s', (_name, line, expected) => {
    expect(numbersIn(line).figures).toEqual(expected);
  });
  it.each([
    // LU-1: past an article the reading is the one after a figure
    ['a percent with more against it, after an article', 'less than half a percent/year.', [mark('half', { unit: 'percent/year' })]],
    ['"per cent" with more against it', 'less than half a per cent/year', [mark('half', { unit: 'per cent/year' })]],
    ['after "of one"', 'less than half of one percent/year', [mark('half', { unit: 'percent/year' })]],
    ['a percent and a plus', 'less than half a percent+', [mark('half', { unit: 'percent+' })]],
    ['money with more against it', 'less than half a euro/share', [mark('half', { unit: 'euro/share' })]],
    ['a short unit kept as written', 'half a mio', [mark('half', { unit: 'mio' })]],
    ['a size, its money and a rate', 'two billion euros p.a.', [mark('two', { unit: 'BN p.a', money: EURO }), mark('billion', { unit: 'p.a', money: EURO })]],
    ['a size and a point before a money code, after an article', 'half a bn. EUR', [mark('half', { unit: 'BN', money: `.${EURO}` })]],
    ['a rate after a share is not read, after an article either', 'half a percent p.a.', [mark('half', { unit: '%' })]],
    ['an article and a longer word: the thing counted', 'half a year', [mark('half')]],
    ['an article and one of the short words that say nothing', 'twice a day', [mark('twice')]],
    ['no article: nothing is read past another word', 'half of its sheds', [mark('half')]],
    ['an article and another figure', 'double the 2026 level', [mark('double')]],
  ])('a number in words: %s', (_name, line, expected) => {
    expect(numbersIn(line).wordFigures).toEqual(expected);
  });

  // A TABLE OF THE CLASS. Each place a figure's reading can stand in (what was read last, and whether a unit and money
  // are read), crossed with a list of next things: one or more for each way the code reads a next word (the branches
  // of wordAfter, partAfter and moneyPhraseAt, and backOf's own). THE LIST IS WRITTEN BY HAND: it holds the ways its
  // writer and nine reviews found, and nothing proves it complete (MC-3). A cell is READ when THE FIGURE of the text
  // differs with the next thing written; it is NOT READ when it is the same (the figure alone: a next thing may hold a
  // figure of its own, "/FY27"). Which cells are read is stated here once more, apart from the code, so a place where
  // the reading stops short, or goes further, turns a row red.
  // THE TABLE ASKS ONLY WHETHER the next thing is read: what it is read AS is pinned by the rows above. It cannot see
  // the dollar ("50 US dollars" holds what "50" holds): the rows above pin that too (LY-9).
  // The states use the yen and the followers the euro and the franc: a second money never repeats the first.
  const PLACES = [
    // [what stands against the number, what was read last, is a unit read, is money read after the figure]
    ['50', 'none', false, false],
    ['50+', 'none', false, false],
    [`${YEN}50`, 'none', false, false],
    ['50 billion', 'size', true, false],
    ['50bn', 'size', true, false],
    ['50 dozen', 'size', true, false],
    ['50 mio', 'written', true, false],
    ['50 kg/t', 'written', true, false],
    ['50 percent', 'share', true, false],
    ['50%', 'share', true, false],
    ['50 pp', 'share', true, false],
    ['50 bps', 'share', true, false],
    ['50x', 'share', true, false],
    ['50 points', 'share', true, false],
    ['50 cents', 'coin', true, false],
    ['50 pence', 'coin', true, false],
    ['50 yen', 'money', false, true],
    ['50 JPY', 'money', false, true],
    [`50${YEN}`, 'money', false, true],
    ['50 billion yen', 'money', true, true],
    ['50 mio yen', 'money', true, true],
    ['50 yen cents', 'coin', true, true],
    ['50 JPY bn', 'size', true, true],
    // money, then a unit kept as written (LY-9)
    ['50 yen tax', 'written', true, true],
    ['50 yen /year', 'written', true, true],
    ['50mio', 'end', true, false],
    ['50kg', 'end', true, false],
    ['50th', 'end', true, false],
  ];
  const NEXT = [
    // [what is written next, its kind]
    ['percent', 'unit'], ['pp', 'unit'], ['bn', 'unit'], ['million', 'unit'], ['times', 'unit'], ['percentage points', 'unit'], ['per cent', 'unit'],
    ['cents', 'coin'], ['pence', 'coin'],
    ['euros', 'money'], ['EUR', 'money'], [EURO, 'money'], ['francs', 'money'], ['pounds sterling', 'money'],
    // three capitals the code does not know: read as a money code
    ['CHF', 'code'], ['CAD', 'code'],
    ['Swiss francs', 'phrase'], ['in euros', 'phrase'], ['of EUR', 'phrase'], ['Canadian dollars', 'phrase'],
    // whose it is and then its coin or the pound, and after "in" a word that is not all letters and begins with money (MC-3)
    ['US cents', 'phrase'], ['Canadian cents', 'phrase'], ['British pounds', 'phrase'], ['in euros/year', 'phrase'],
    ['kg', 'short'], ['mio', 'short'], ['oz', 'short'], ['t', 'short'], ['MW', 'short'], ['Mio', 'short'],
    ['kg/day', 'written'], ['p.a.', 'written'], ['/year', 'written'], ['euros/year', 'written'], ['EUR/t', 'written'], ['bn/year', 'written'], ['per cent/year', 'written'], ['d\'or', 'written'],
    // another figure stands in the next word, and what is before it there holds a letter or a money sign: this one's, as written (MC-3)
    ['/FY27', 'written'], [`${EURO}/100 kg`, 'written'],
    // a single letter joined by a hyphen ("10-K"): written with no space before it
    ['-K', 'single'],
    // "of a" and a unit the code knows ("0.5 of a percent")
    ['of a percent', 'ofone'], ['of one percentage point', 'ofone'],
    ['sheds', 'none'], ['in kg', 'none'], ['a year', 'none'], ['US sheds', 'none'], ['doesn\'t sell', 'none'], ['can\'t', 'none'], ['of the percent', 'none'], ['of a kind', 'none'],
    // after "in" a word that is not all letters and begins with no money; another figure in the next word with letters alone, or with signs alone, before it (MC-3)
    ['in A/B tests', 'none'], ['FY27 sheds', 'none'], ['/100 kg', 'none'], ['I\'m told', 'none'],
  ];
  // the states with nothing written against the figure after it
  const BARE = new Set(['50', `${YEN}50`]);
  const isRead = (state, place, unitRead, moneyRead, kind) => {
    // nothing is read after a share, or after letters joined to the figure that the code does not know
    if (place === 'end' || place === 'share' || kind === 'none') return false;
    // "of a" and a unit the code knows: only right after a figure with nothing against it
    if (kind === 'ofone') return BARE.has(state);
    // a word that is not all letters: at every other place
    if (kind === 'written') return true;
    // a short word, a unit the code knows and a single letter after a hyphen: only where no unit is read yet
    if (kind === 'short' || kind === 'unit' || kind === 'single') return !unitRead;
    // a coin: there too, and right after a size, a unit kept as written or money
    if (kind === 'coin') return !unitRead || place === 'size' || place === 'written' || place === 'money';
    // money. After a coin: one word of money the code knows, when none is read; three capitals are not read there
    if (place === 'coin') return kind === 'money' && !moneyRead;
    // three capitals: the first money, or a second one right after the first where no unit is read
    if (kind === 'code') return !moneyRead || (place === 'money' && !unitRead);
    // any other money: the first, or a second one right after the first
    return !moneyRead || place === 'money';
  };
  const withNext = (state, next) => `below ${state}${next.startsWith('-') ? '' : ' '}${next} only`;
  it.each(PLACES)('THE CLASS, after "%s" (last read: %s): each next thing is read or not as the table says', (state, place, unitRead, moneyRead) => {
    const without = numbersIn(`below ${state} only`).figures;
    const wrong = [];
    for (const [next, kind] of NEXT) {
      const got = numbersIn(withNext(state, next)).figures;
      const read = JSON.stringify(got[0]) !== JSON.stringify(without[0]);
      if (read !== isRead(state, place, unitRead, moneyRead, kind)) wrong.push(`"${next}" (${kind}) is ${read ? 'read' : 'not read'}`);
    }
    expect(wrong).toEqual([]);
  });
  // THE SAME TABLE WITH ONE POINT after what stands against the number (LY-9). A next thing that begins with a small
  // letter makes the point an abbreviation's: it is read as with no point. Before anything else the point may be a
  // sentence's end: ONE thing is read past it, and only after a size or after a unit kept as written. Nothing is read
  // past a point that stands right after the bare figure.
  const SMALL_FIRST = /^\p{Ll}/u;
  const isReadPastAPoint = (state, place, unitRead, moneyRead, next, kind) => {
    if (BARE.has(state)) return false;
    if (SMALL_FIRST.test(next)) return isRead(state, place, unitRead, moneyRead, kind);
    return (place === 'size' || place === 'written') && isRead(state, place, unitRead, moneyRead, kind);
  };
  it.each(PLACES)('THE CLASS, after "%s" AND A POINT (last read: %s): each next thing is read or not as the table says', (state, place, unitRead, moneyRead) => {
    const without = numbersIn(`below ${state}. only`).figures;
    const wrong = [];
    for (const [next, kind] of NEXT) {
      const got = numbersIn(`below ${state}. ${next} only`).figures;
      const read = JSON.stringify(got[0]) !== JSON.stringify(without[0]);
      if (read !== isReadPastAPoint(state, place, unitRead, moneyRead, next, kind)) wrong.push(`"${next}" (${kind}) is ${read ? 'read' : 'not read'}`);
    }
    expect(wrong).toEqual([]);
  });
  it('THE CLASS: the table has every place and every kind, and both answers, with a point and without', () => {
    expect([...new Set(PLACES.map((p) => p[1]))].sort()).toEqual(['coin', 'end', 'money', 'none', 'share', 'size', 'written']);
    expect([...new Set(NEXT.map((n) => n[1]))].sort()).toEqual(['code', 'coin', 'money', 'none', 'ofone', 'phrase', 'short', 'single', 'unit', 'written']);
    const cells = PLACES.flatMap(([state, place, unitRead, moneyRead]) => NEXT.map(([, kind]) => isRead(state, place, unitRead, moneyRead, kind)));
    expect(cells).toHaveLength(PLACES.length * NEXT.length);
    expect(cells.filter(Boolean).length).toBeGreaterThan(250);
    expect(cells.filter((c) => !c).length).toBeGreaterThan(250);
    const pointed = PLACES.flatMap(([state, place, unitRead, moneyRead]) => NEXT.map(([next, kind]) => isReadPastAPoint(state, place, unitRead, moneyRead, next, kind)));
    expect(pointed.filter(Boolean).length).toBeGreaterThan(100);
    expect(pointed.filter((c) => !c).length).toBeGreaterThan(250);
    // the point changes the answer somewhere: the two tables are not one
    expect(pointed.filter((c, i) => c !== cells[i]).length).toBeGreaterThan(50);
  });

  // the two rules, on the readers' own inputs and their kin: [the stored text, the plain clause, what the refusal names, does the row keep it]
  it.each([
    ['LU-1: stored "half a percent/year", written "half"', 'grows by less than half a percent/year.', 'the kettle grows by less than half', null, false],
    ['LU-1: written the same way', 'grows by less than half a percent/year.', 'the kettle grows by less than half a percent/year', null, true],
    ['LU-1: stored "half a kg", written "half"', 'ships less than half a kg.', 'the kettle ships less than half', null, false],
    ['LU-2: stored euro cents after a size, written as euros', 'sells below 1.2 billion euro cents.', `the kettle brings in less than ${EURO}1.2bn`, 'digit', false],
    ['LU-2: written the same way', 'sells below 1.2 billion euro cents.', 'the kettle brings in less than 1.2 billion euro cents', null, true],
    ['LU-2: stored "5 mio euro cents/share", written as euros', 'sells below 5 mio euro cents/share.', `the kettle brings in less than ${EURO}5 mio`, 'digit', false],
    ['LU-2: stored "1.2 billion euros /year", written without the rate', 'sells below 1.2 billion euros /year.', `the kettle brings in less than ${EURO}1.2bn`, 'digit', false],
    ['LV-6: stored "1.2 billion euros p.a.", written without the rate', 'sells below 1.2 billion euros p.a.', `the kettle brings in less than ${EURO}1.2bn`, 'digit', false],
    ['LU-3: stored "1.2 EUR MIO", written as euros', 'sells below 1.2 EUR MIO.', `the kettle brings in less than ${EURO}1.2`, 'digit', false],
    ['LU-3: written the same way', 'sells below 1.2 EUR MIO.', 'the kettle brings in less than 1.2 EUR MIO', null, true],
    ['LU-4: stored "1.2 bn. CHF", written as dollars', 'sells below 1.2 bn. CHF.', 'the kettle brings in less than $1.2bn', 'digit', false],
    ['LU-4: written as francs: the point makes it unsure, so it is not answered either', 'sells below 1.2 bn. CHF.', 'the kettle brings in less than CHF 1.2bn', 'digit', false],
    ['LU-4: the size joined', 'sells below 1.2bn. CHF.', 'the kettle brings in less than $1.2bn', 'digit', false],
    ['LU-4: whose money it is, in words', 'sells below 1.2 bn. Swiss francs.', 'the kettle brings in less than $1.2bn', 'digit', false],
    ['LV-3: a money sign after a unit kept as written and a point', `sells below 5 mio. ${EURO}.`, 'the kettle brings in less than $5 mio', 'digit', false],
    ['LV-3: the dollar after the point: a bare size answers it', 'sells below 1.2 bn. USD.', 'the kettle brings in less than $1.2bn', null, true],
    ['two sentences, the second begins with money: unsure, so today\'s words stay (the cost)', 'sells below $1.2bn. The yen fell.', 'the kettle brings in less than $1.2bn', 'digit', false],
    ['LV-1: stored "between 2000 and 2500 mio", written "2000"', 'sells between 2000 and 2500 mio sheds.', 'the kettle sells fewer than 2000 lanterns', 'digit', false],
    ['LV-1: written the same way', 'sells between 2000 and 2500 mio sheds.', 'the kettle sells between 2000 and 2500 mio lanterns', null, true],
    ['LV-1: stored "between 2000 and 2500 euros", written as dollars', 'sells between 2000 and 2500 euros.', 'the kettle costs below $2000', 'digit', false],
    ['LV-1: the first written as dollars, the range kept', 'sells between 2000 and 2500 euros.', 'the kettle costs between $2000 and 2500 euros', 'digit', false],
    ['LV-1: written the same way', 'sells between 2000 and 2500 euros.', 'the kettle costs between 2000 and 2500 euros', null, true],
    ['LV-1: two years and a dollar figure are read as before', 'reports revenue between 2026 and 2027 below $4.2 billion.', 'the kettle brings in less than $4.2 billion', null, false],
    ['LV-2: stored "1.2 mio and 1.5 mio euros", the first written as dollars', 'sells between 1.2 mio and 1.5 mio euros.', 'the kettle sells fewer than $1.2 mio lanterns', 'digit', false],
    ['LV-2: both written, the first as dollars', 'sells between 1.2 mio and 1.5 mio euros.', `the kettle sells between $1.2 mio and ${EURO}1.5 mio`, 'digit', false],
    ['LV-2: written the same way', 'sells between 1.2 mio and 1.5 mio euros.', 'the kettle sells between 1.2 mio and 1.5 mio euros', null, true],
    ['LV-2: stored "1 billion and 1.5 billion euros/year", the first written as dollars', 'sells between 1 billion and 1.5 billion euros/year.', 'the kettle sells fewer than $1 billion', 'digit', false],
    ['LV-2: the first as dollars, the second kept', 'sells between 1 billion and 1.5 billion euros/year.', 'the kettle sells between $1 billion and 1.5 billion euros/year', 'digit', false],
    // LV-4: the sixth review's LR-3, LS-5 and LR-5 at the row: each is kept without that fix and is not with it
    ['LV-4: a stored euro sign and slash before another figure, both figures written, the first as dollars', `price rises above 50 ${EURO}/100 kg.`, `the kettle costs above $50 and ${EURO}/100 kg`, 'digit', false],
    ['LV-4: stored "between 10 and 12 mio", both written, the first apart from its unit', 'sells between 10 and 12 mio sheds.', 'the kettle sells 10 lanterns and, apart, 12 mio', 'digit', false],
    // a coin after a size
    ['stored "1.2 billion cents", written as dollars', 'sells below 1.2 billion cents.', 'the kettle brings in less than $1.2 billion', 'digit', false],
    // WHAT IS NOT READ, on purpose: stated limits
    ['a stated limit: a short word after a size is not read', 'ships below 5 million kg.', 'the kettle ships less than 5 million', null, true],
    ['a stated limit: a rate after a share is not read', 'grows below 5% p.a.', 'the kettle grows less than 5%', null, true],
    ['a stated limit: a range with no "from" or "between" before what could be a year', 'sells 2000 to 2500 mio sheds.', 'the kettle sells 2000 lanterns and under 2500 mio', null, true],
    ['a stated limit: letters joined to a figure that the code does not know end the reading', 'sells below 50mio euros.', 'the kettle brings in less than $50mio', null, true],
  ])('the refusal and the row: %s', (_name, storedText, line, named, keeps) => {
    const held = stored(storedText);
    expect(strayNumberOf(line, held)?.category ?? null).toBe(named);
    expect(keepsEach(line, held)).toBe(keeps);
  });
});

describe('LINES WRONGLY PASSED AND GOOD LINES WRONGLY REFUSED, both closed (the eighth review)', () => {
  it.each([
    // LX-1: money written once for two figures of TWO SIZES is the money of both
    ['money once after two figures of two sizes', 'between 800 million and 1.2 billion euros', [money(800, EURO, '|M'), money(1.2, EURO, '|BN')]],
    ['the same with "to"', 'from 800 thousand to 1.2 million yen', [money(800, YEN, '|K'), money(1.2, YEN, '|M')]],
    ['the same with "or": the first only MAY have it', '800 million or 1.2 billion euros', [figure(800, '|M', false, { maybe: true, money: EURO }), money(1.2, EURO, '|BN')]],
    ['money once before two figures of two sizes', `${EURO}800 million to 1.2 billion`, [money(800, EURO, '|M'), money(1.2, EURO, '|BN')]],
    ['a size and a unit kept as written share no money', 'between 800 million and 5 mio euros', [figure(800, '|M'), money(5, EURO, '|mio')]],
    ['a unit kept as written and a size share no money', 'between 5 kg and 1.2 billion euros', [figure(5, '|kg'), money(1.2, EURO, '|BN')]],
    ['a word that says "about" before the second figure', 'from 5 billion to about 6 billion euros', [money(5, EURO, '|BN'), money(6, EURO, '|BN')]],
    ['"up to" between the two', 'from 800 million up to 900 million euros', [money(800, EURO, '|M'), money(900, EURO, '|M')]],
    ['a word that says "about", after "to": the percent is shared', '5 to about 6%', [figure(5, '|%'), figure(6, '|%')]],
    ['a word that says "about", after "or": the first only MAY share', '5 or about 6%', [maybe(5, '%'), figure(6, '|%')]],
    ['after a coin, money of more than one word is not read (a stated limit)', 'below 50 cents Swiss francs', [figure(50, '|CENT')]],
    ['nothing is read past a point after the bare figure', 'below 50. EUR rises', [figure(50)]],
    // from the planted bugs' run on the final code: past a point that may end a sentence ONE thing is read, and no more
    ['past a point after a size one thing is read and no more: the coin after that money is not', 'below 5 billion. Euro cents', [money(5, `.${EURO}`, '|BN')]],
    // LX-2: a short word that says something, written with one capital, says nothing of whose the money is
    ['"Mio" with one capital before money is the short word', 'below 5 Mio Euro', [money(5, EURO, '|mio')]],
    ['the same in small letters', 'below 5 mio euro', [money(5, EURO, '|mio')]],
    ['two of them share the money written once', 'between 1.2 Mio and 1.5 Mio Euro', [money(1.2, EURO, '|mio'), money(1.5, EURO, '|mio')]],
    ['"Mrd" likewise', 'below 5 Mrd Euro', [money(5, EURO, '|mrd')]],
    ['all in capitals a short word may say whose the money is', 'below 50 HK dollars', [money(50, 'hk $')]],
    ['a longer word with a capital says whose, as before', 'below 50 Swiss francs', [money(50, 'swiss franc')]],
    ['a short word that says nothing, with a capital, says whose as before', 'below 50 New Zealand dollars', [money(50, 'new zealand $')]],
    ['three capitals stay a money code, as before', 'below 5 MIO Euro', [money(5, `mio|${EURO}`)]],
    // LX-3: "of a" and a unit or money the code knows, right after a figure
    ['"of a percent" after a figure', 'below 0.5 of a percent', [figure(0.5, '|%')]],
    ['"of one percentage point"', 'below 0.3 of one percentage point', [figure(0.3, '|PP')]],
    ['"of a" and money the code knows', 'below 0.5 of a euro', [money(0.5, EURO)]],
    ['"of an" and a money code the code knows', 'below 0.5 of an EUR', [money(0.5, EURO)]],
    ['"of a" and a size, then its money', 'below 0.5 of a billion euros', [money(0.5, EURO, '|BN')]],
    ['"of a" and a coin', 'below 0.5 of a cent', [figure(0.5, '|CENT')]],
    ['"of the" is not read', 'below 0.5 of the percent', [figure(0.5)]],
    ['"of a" and any other word', 'below 3 of a kind', [figure(3)]],
    ['"of a" and a short word', 'below 3 of a kg', [figure(3)]],
    ['"of a" and three capitals the code does not know', 'below 3 of a CHF', [figure(3)]],
    ['not after what is joined to the figure', 'below 5+ of a percent', [figure(5, '|+')]],
    // LX-4: "between" and "from" are looked for before the first figure's own front, and a word that says "about" may follow them
    ['a money code between "between" and the first figure', 'between CHF 2000 and 2500 mio sheds', [figure(2000, '|mio', false, { maybe: true, money: 'chf' }), money(2500, 'chf', '|mio')]],
    ['a word that says "about" between "between" and the first figure', 'between about 2000 and 2500 euros', [money(2000, EURO), money(2500, EURO)]],
    ['"from ... up to"', 'from 2000 up to 2500 euros', [figure(2000, '', false, { maybe: true, money: EURO }), money(2500, EURO)]],
    ['a word that says "about" after "from"', 'from about 2000 to 2500 euros', [figure(2000, '', false, { maybe: true, money: EURO }), money(2500, EURO)]],
    ['a money sign that stands apart, after "between"', `between ${EURO} 2000 and 2500`, [money(2000, EURO), money(2500, EURO)]],
    ['three capitals with no "between" before them: what could be a year with its code, and an amount', 'sells ABC 2000 and 2500 euros', [money(2000, 'abc'), money(2500, EURO)]],
    ['another word between "between" and the first figure: no range', 'between maybe 2000 and 2500 euros', [figure(2000, '', true), money(2500, EURO)]],
    // LX-5: a figure with money of its own shares what stands BEFORE the money in a kept unit
    ['the size before the money is shared', `between ${EURO}1.2 and 1.5 billion euros/year`, [figure(1.2, '|BN', false, { maybe: true, money: EURO }), figure(1.5, '|BN euros/year')]],
    ['the same with a dollar sign and a unit kept as written', 'between $1.2 and 1.5 mio euros/year', [maybe(1.2, 'mio'), figure(1.5, '|mio euros/year')]],
    ['nothing stands before the money: nothing is shared, as before', `between ${EURO}1.2 and 1.5 euros/year`, [money(1.2, EURO), figure(1.5, '|euros/year')]],
    ['the first has the size already: it shares nothing from the money on, as before (LV-2)', '$1 billion and 1.5 billion euros/year', [figure(1, '|BN'), figure(1.5, '|BN euros/year')]],
    ['more stands between the size and the money: that much is shared', `between ${EURO}1 billion and 1.5 billion kg/day euros/year`, [figure(1, '|BN kg/day', false, { maybe: true, money: EURO }), figure(1.5, '|BN kg/day euros/year')]],
    ['a figure with no money of its own shares the whole, as before', 'between 1 billion and 1.5 billion euros/year', [maybe(1, 'BN euros/year'), figure(1.5, '|BN euros/year')]],
    // LX-6, a stated limit: a point after what is joined to a figure and is not letters alone
    ['nothing is read past a point after what is joined to a figure and is not letters alone (a stated limit)', 'below 5bn+. CHF', [figure(5, '|bn+')]],
    ['with a word in small letters after it the point is an abbreviation\'s, as before', 'below 5bn+. euros', [money(5, EURO, '|bn+')]],
    // LY-1: a contraction says nothing about the figure before it (the go: "An apostrophe is fine")
    ['a contraction after a figure', 'at $50 doesn\'t sell', [figure(50)]],
    ['a contraction after a coin', '50 cents doesn\'t come', [figure(50, '|CENT')]],
    ['a contraction after a size and its money', '1.2 billion euros can\'t grow', [money(1.2, EURO, '|BN')]],
    ['with a curly apostrophe', `with 50 isn${ch(0x2019)}t enough`, [figure(50)]],
    ['"they\'re"', 'the 50 they\'re selling', [figure(50)]],
    ['"we\'ll"', 'the 50 we\'ll ship', [figure(50)]],
    ['"they\'ve"', 'the 50 they\'ve sold', [figure(50)]],
    ['"he\'d"', 'the 50 he\'d sold', [figure(50)]],
    ['"I\'m"', 'the 50 I\'m told of', [figure(50)]],
    ['after a point that may end a sentence: "It isn\'t" is no money', 'below 5 billion. It isn\'t so', [figure(5, '|BN')]],
    ['any other word with an apostrophe inside it is kept as written, as before', 'below 50 d\'or', [figure(50, '|d\'or')]],
    // LY-6: three capitals the code does not know are no second money after a unit and its money, and none after a coin
    ['three capitals after a unit and its money are not read', 'below 1.2 billion euros FCF', [money(1.2, EURO, '|BN')]],
    ['three capitals after a coin are not read', 'below 50 cents EPS', [figure(50, '|CENT')]],
    ['whose money it is and three capitals, after a unit and its money: not read', 'below 1.2 billion euros Swiss CHF', [money(1.2, EURO, '|BN')]],
    ['money the code knows after a unit and its money is a second money, as before', 'below 50 billion yen euros', [money(50, `${YEN}|${EURO}`, '|BN')]],
    ['three capitals after money alone are a second money, as before (LU-3)', 'below 1.2 EUR MIO.', [money(1.2, `${EURO}|mio`)]],
    ['three capitals after a size are its money, as before', 'below 1.2 billion CHF', [money(1.2, 'chf', '|BN')]],
    ['money the code knows after a coin, as before', 'below 50 pence GBP', [money(50, POUND, '|PENCE')]],
  ])('a figure: %s', (_name, line, expected) => {
    expect(numbersIn(line).figures).toEqual(expected);
  });
  it.each([
    // LX-3: a part of a whole, and past an article what it is a part of
    ['a part of a percent', 'less than two thirds of a percent', [mark('two', { unit: 'THIRD %' })]],
    ['joined by a hyphen', 'two-thirds of one percent', [mark('two', { unit: 'THIRD %' })]],
    ['a part of a size and its money', 'three quarters of a billion euros', [mark('three', { unit: 'QUARTER BN', money: EURO }), mark('billion', { money: EURO })]],
    ['a part of a percent with more against it', 'two thirds of a percent/year', [mark('two', { unit: 'THIRD percent/year' })]],
    ['a part of a short measure, after "a"', 'two thirds of a kg', [mark('two', { unit: 'THIRD kg' })]],
    ['a part of the thing counted', 'two thirds of the vote', [mark('two', { unit: 'THIRD' })]],
    ['a part of a short word after "the": not read', 'two thirds of the oil', [mark('two', { unit: 'THIRD' })]],
    ['a part and a point: nothing is read past it', 'two thirds. Of a percent', [mark('two', { unit: 'THIRD' })]],
    ['a part alone, as before', 'two thirds', [mark('two', { unit: 'THIRD' })]],
    // LX-7, LY-2: after "the" a short word alone is as often the thing counted as a measure
    ['"half the oil"', 'half the oil', [mark('half')]],
    ['"half of the gas"', 'half of the gas it did', [mark('half')]],
    ['"double the AI spending"', 'double the AI spending', [mark('double')]],
    ['"twice the EU\'s rate"', 'twice the EU\'s rate', [mark('twice')]],
    ['"half the e-bike sales"', 'half the e-bike sales', [mark('half')]],
    ['"half the kg"', 'half the kg', [mark('half')]],
    ['after "the", a short word and its money are read', 'half the mio euros', [mark('half', { unit: 'mio', money: EURO })]],
    ['after "the", a word that is not all letters is read', 'half the percent/year', [mark('half', { unit: 'percent/year' })]],
    ['after "the", a unit the code knows is read', 'half the percent', [mark('half', { unit: '%' })]],
    // after "a", "an" or "one" a short word is a measure, as before (LU-1)
    ['"half a kg"', 'half a kg', [mark('half', { unit: 'kg' })]],
    ['"half an oz"', 'half an oz', [mark('half', { unit: 'oz' })]],
    ['"half of one kg"', 'half of one kg', [mark('half', { unit: 'kg' })]],
    ['"half a mio"', 'half a mio', [mark('half', { unit: 'mio' })]],
  ])('a number in words: %s', (_name, line, expected) => {
    expect(numbersIn(line).wordFigures).toEqual(expected);
  });

  const TWO_SIZES = 'sells between 800 million and 1.2 billion euros.';
  const TWO_MIO = 'sells between 1.2 Mio and 1.5 Mio Euro.';
  const TWO_THIRDS = 'grows by less than two thirds of a percent.';
  const OF_A_PERCENT = 'grows by less than 0.5 of a percent.';
  const KEPT_AFTER_EUROS = `sells between ${EURO}1.2 and 1.5 billion euros/year.`;
  const TWO_DOLLAR_SIZES = 'sells between $1.2 and $1.5 billion.';
  const YEAR_LIKE = 'sells between 2000 and 2500 euros.';
  // the two rules, on the readers' own inputs and their kin: [the stored text, the plain clause, what the refusal names, does the row keep it]
  it.each([
    ['LX-1: stored "between 800 million and 1.2 billion euros", the first written as dollars', TWO_SIZES, 'the kettle sells fewer than $800 million lanterns', 'digit', false],
    ['LX-1: both written, the first as dollars', TWO_SIZES, `the kettle sells between $800 million and ${EURO}1.2 billion`, 'digit', false],
    ['LX-1: written the same way', TWO_SIZES, 'the kettle sells between 800 million and 1.2 billion euros', null, true],
    ['LX-1: the money written on each', TWO_SIZES, `the kettle sells between ${EURO}800 million and ${EURO}1.2 billion`, null, true],
    ['LX-1: money once before two sizes, the second written as dollars', `sells ${EURO}800 million to 1.2 billion.`, 'the kettle brings in $1.2 billion', 'digit', false],
    ['LX-1: "to about", the first written as dollars', 'grows from 5 billion to about 6 billion euros.', 'the kettle brings in $5 billion', 'digit', false],
    ['LX-1: "up to", the first written as dollars', 'grows from 800 million up to 900 million euros.', 'the kettle brings in $800 million', 'digit', false],
    ['LX-2: stored "1.2 Mio and 1.5 Mio Euro", the first written as dollars', TWO_MIO, 'the kettle sells fewer than $1.2 Mio lanterns', 'digit', false],
    ['LX-2: both written, the first as dollars', TWO_MIO, 'the kettle sells between $1.2 Mio and 1.5 Mio Euro', 'digit', false],
    ['LX-2: written the same way', TWO_MIO, 'the kettle sells between 1.2 Mio and 1.5 Mio Euro', null, true],
    ['LX-2: stored "5 Mio Euro", written in small letters', 'sells below 5 Mio Euro.', 'the kettle brings in less than 5 mio euro', null, true],
    ['LX-3: stored "two thirds of a percent", written "two thirds"', TWO_THIRDS, 'the kettle grows by less than two thirds', null, false],
    ['LX-3: written the same way', TWO_THIRDS, 'the kettle grows by less than two thirds of a percent', null, true],
    ['LX-3: stored "0.5 of a percent", written "0.5"', OF_A_PERCENT, 'the kettle grows by less than 0.5', 'digit', false],
    ['LX-3: written the same way', OF_A_PERCENT, 'the kettle grows by less than 0.5 of a percent', null, true],
    ['LX-3: written as "0.5%"', OF_A_PERCENT, 'the kettle grows by less than 0.5%', null, true],
    ['LX-4: a word that says "about" after "between", the first written as dollars', 'sells between about 2000 and 2500 euros.', 'the kettle costs below $2000', 'digit', false],
    ['LX-4: "from ... up to", the first written as dollars', 'sells from 2000 up to 2500 euros.', 'the kettle costs below $2000', 'digit', false],
    ['LX-4: a money code after "between", the first written without its unit', 'sells between CHF 2000 and 2500 mio sheds.', 'the kettle costs below CHF 2000', 'digit', false],
    ['LX-5: stored euros and "1.5 billion euros/year", the first written without the size', KEPT_AFTER_EUROS, `the kettle brings in more than ${EURO}1.2`, 'digit', false],
    ['LX-5: both written, the first without the size', KEPT_AFTER_EUROS, `the kettle brings in ${EURO}1.2 and, apart, 1.5 billion euros/year`, 'digit', false],
    ['LX-5: written the same way', KEPT_AFTER_EUROS, `the kettle brings in between ${EURO}1.2 and 1.5 billion euros/year`, null, true],
    ['LX-7: stored "half the oil", written "half of its oil"', 'pumps more than half the oil.', 'the kettle pumps more than half of its oil', null, true],
    ['LY-2: stored "by half", written "half of the gas"', 'output falls by half.', 'the kettle makes under half of the gas it did', null, true],
    ['LY-2: stored "double", written "double the AI spending"', 'spending is double.', 'the kettle sees double the AI spending', null, true],
    ['LY-1: a contraction after a stored dollar figure', 'price falls below $50.', 'the kettle at $50 doesn\'t sell', null, true],
    ['LY-1: after a coin', 'pays under 50 cents.', 'a payout of 50 cents doesn\'t come', null, true],
    ['LY-1: after a size and its money', 'sells below 1.2 billion euros.', 'the kettle with 1.2 billion euros can\'t grow', null, true],
    ['LY-1: the stored text holds the contraction, the line does not', 'price of $50 doesn\'t hold.', 'the kettle falls below $50', null, true],
    ['LY-3: stored "$1.2 and $1.5 billion", the size written twice', TWO_DOLLAR_SIZES, 'the kettle brings in $1.2 billion to $1.5 billion', null, true],
    ['LY-3: the size written twice in the stored text, once in the line', 'sells $1.2 billion to $1.5 billion.', 'the kettle brings in between $1.2 and $1.5 billion', null, true],
    ['LY-3: the first written without the size is refused', TWO_DOLLAR_SIZES, 'the kettle brings in more than $1.2', 'digit', false],
    ['LY-3: with "or" the first only MAY share the size: written twice it is not answered (the cost)', 'sells $1.2 or $1.5 billion.', 'the kettle brings in $1.2 billion or $1.5 billion', 'digit', false],
    ['LY-3: the larger one first, the size written twice: not answered (the cost)', 'falls from 500 to 2 million.', 'the kettle falls from 500 million to 2 million', 'digit', false],
    ['LY-4: stored "between 2000 and 2500 euros", the money written on each', YEAR_LIKE, `the kettle costs between ${EURO}2000 and ${EURO}2500`, null, true],
    ['LY-4: the money written after each', YEAR_LIKE, 'the kettle costs between 2000 euros and 2500 euros', null, true],
    ['LY-4: written as a year, it is refused', YEAR_LIKE, 'the kettle costs less by 2000', 'digit', false],
    ['LY-6: stored "50 cents EPS", written "50 cents a share"', 'earns under 50 cents EPS.', 'the kettle earns less than 50 cents a share', null, true],
    ['LY-6: stored "1.2 billion euros FCF", written without the letters', 'makes under 1.2 billion euros FCF.', 'the kettle makes less than 1.2 billion euros', null, true],
    // stated limits
    ['a stated limit: three capitals after a coin are not read', 'pays under 50 cents CAD.', 'a payout of less than 50 cents', null, true],
    ['a stated limit: nothing is read past a point after what is joined to a figure and is not letters alone', 'sells below 5bn+. CHF.', 'the kettle brings in less than $5bn+', null, true],
  ])('the refusal and the row: %s', (_name, storedText, line, named, keeps) => {
    const held = stored(storedText);
    expect(strayNumberOf(line, held)?.category ?? null).toBe(named);
    expect(keepsEach(line, held)).toBe(keeps);
  });
  // LY-5, and LG-3's second input: the test's own figure field says a number of the text again
  const RANGE_AND_EUROS = ['sells between 2000 and 2050 euros.', '2000 euros'];
  const PERCENT_AND_BARE = ['growth under 19%', '19'];
  const HALF_AND_PERCENT = [`the lantern is ${HALF_SIGN} spent`, `${HALF_SIGN} percent`];
  it.each([
    ['LY-5: the field says the first number of a range again, as euros: the text said word for word keeps each', RANGE_AND_EUROS, 'the kettle sells between 2000 and 2050 euros', null, true],
    ['LY-5: the line writes the money on each: the refusal allows the field\'s reading, the row asks for the text\'s', RANGE_AND_EUROS, 'the kettle sells between 2000 euros and 2050 euros', null, false],
    ['LY-5: the field says it again bare', ['sells between 2000 and 2050 euros.', '2000'], 'the kettle sells between 2000 and 2050 euros', null, true],
    ['LG-3, its second input: a percent in the text, the bare figure in the field, written as the text writes it', PERCENT_AND_BARE, 'the kettle grows under 19%', null, true],
    ['the same, written bare: the refusal allows it (the field holds it), the row asks for the text\'s percent', PERCENT_AND_BARE, 'the kettle grows under 19', null, false],
    ['a reading neither holds is refused', PERCENT_AND_BARE, 'the kettle grows under 19 pp', 'digit', false],
    ['a number the field holds and the text does not is asked for too, as before', ['fewer sheds than before', '1,121 sheds'], 'the kettle sells fewer lanterns', null, false],
    ['the same, written', ['fewer sheds than before', '1,121 sheds'], 'the kettle sells fewer than 1,121 lanterns', null, true],
    // MB-2: said again WITH A UNIT OF ITS OWN, the field holds something the text does not: the row asks for it too
    ['a numeral of the text that the field says again with a unit of its own: the row asks for both (MB-2)', HALF_AND_PERCENT, `the kettle is ${HALF_SIGN} full`, null, false],
    ['a numeral of the text that the field says again bare: asked for as the text writes it', [`the lantern is ${HALF_SIGN} percent spent`, HALF_SIGN], `the kettle is ${HALF_SIGN} percent full`, null, true],
    ['the same, written bare: the refusal allows it, the row asks for the text\'s percent', [`the lantern is ${HALF_SIGN} percent spent`, HALF_SIGN], `the kettle is ${HALF_SIGN} full`, null, false],
    ['the field\'s reading of that numeral is allowed, and the row asks for the text\'s', HALF_AND_PERCENT, `the kettle is ${HALF_SIGN} percent full`, null, false],
    ['a word of the text that the field says again with a unit of its own: the row asks for both (MB-2)', ['fewer than two sheds', 'two percent'], 'the kettle sells fewer than two lanterns', null, false],
    ['a word of the text that the field says again bare: asked for as the text writes it', ['grows by two percent', 'two'], 'the kettle grows by two percent', null, true],
    // MB-2: the field gives the text's number other money, or another unit
    ['the field gives the text\'s number other money: the row asks for both, and keeps today\'s line (MB-2)', ['sales stay below 1.2 billion', `${EURO}1.2 billion`], 'the kettle brings in under $1.2bn', null, false],
    ['the same, written as the field has it', ['sales stay below 1.2 billion', `${EURO}1.2 billion`], `the kettle brings in under ${EURO}1.2bn`, null, false],
    ['the field gives the text\'s number another unit (MB-2)', ['grows below 5%', '$5 billion'], 'the kettle grows under 5%', null, false],
    ['the field gives a percent basis points (MB-2)', ['growth under 19%', '19 bps'], 'the kettle grows under 19%', null, false],
    // MC-4: what is joined to its front is part of the number
    ['a "3" in the field is no "Q3" of the text said again: the row asks for both (MC-4)', ['fewer sheds in Q3', '3'], 'the kettle sells fewer lanterns in Q3', null, false],
    // MB-6, two stated limits: the row keeps today's line
    ['a stated limit: the field writes the text\'s number in words as a digit, and the row asks for both (MB-6)', ['sells fewer than two sheds', '2 sheds'], 'the kettle sells fewer than two lanterns', null, false],
    ['a stated limit: the field gives the text\'s number a minus, and the row asks for both (MB-6)', ['falls more than 5%', '-5%'], 'the kettle falls more than 5%', null, false],
    // from the planted bugs' run on the final code: the same for a number in words and for a numeral that is no plain digit
    ['the same limit: the field gives the text\'s number in words a minus', ['sales stay above two points', 'minus two points'], 'the kettle stays above two points', null, false],
    ['the same limit: the field gives the text\'s numeral a minus', [`the lantern is above ${HALF_SIGN} point`, `-${HALF_SIGN}`], `the kettle is above ${HALF_SIGN} point`, null, false],
    // MD-2 of the tenth review, a stated limit: the field writes the number with MORE AGAINST IT than the text does,
    // also where that only says in fewer letters what the text says in words the code does not read. The code cannot
    // tell another spelling from another unit, so the row asks for both and keeps today's line
    ['a stated limit: "$5 a share" in the text and "$5/share" in the field, the text said word for word (MD-2)', ['pays less than $5 a share', '$5/share'], 'the kettle pays less than $5 a share', null, false],
    ['the same: "2 gigawatts" and "2 GW" (MD-2)', ['makes more than 2 gigawatts', '2 GW'], 'the kettle makes more than 2 gigawatts', null, false],
    ['the same: "10 or more" and "10+" (MD-2)', ['builds 10 or more sheds', '10+'], 'the kettle builds 10 or more lanterns', null, false],
    ['the same: "$1.20" and "$1.20 EPS" (MD-2)', ['earnings per share of $1.20', '$1.20 EPS'], 'the kettle earns $1.20 a share', null, false],
    // the exam owner's ruling of 28 Dec 2026 (point 1): three capitals that are no money code are no part of the field's number
    ['the measure in words in the text, in three capitals after the dollar and a size in the field: said again', ['yearly sales stay below $1.2 billion', '$1.2bn ARR'], 'the kettle brings in less than $1.2 billion', null, true],
    ['a money code there is: the field says another dollar, and the row asks for both', ['yearly sales stay below $1.2 billion', '$1.2bn HKD'], 'the kettle brings in less than $1.2 billion', null, false],
  ])('the refusal and the row, with the test\'s own figure field: %s', (_name, texts, line, named, keeps) => {
    const held = storedHoldingsOf({ texts });
    expect(strayNumberOf(line, held)?.category ?? null).toBe(named);
    expect(keepsEach(line, held)).toBe(keeps);
  });
});

describe('WHAT THE EIGHTH ROUND\'S FIXES LOST, AND THEIR NEAR KIN (the ninth review)', () => {
  it.each([
    // MB-1: once a unit is read, a short word with one capital before money says whose the money is
    ['a short word with one capital after a size says whose the money is', 'above 5 billion Abu Dhabi dirhams', [money(5, 'abu dhabi dirham', '|BN')]],
    ['the same, three letters and one more word', 'above 1.2 billion Sri Lankan rupees', [money(1.2, 'sri lankan rupee', '|BN')]],
    ['the same, after "in"', 'above 1.2 billion in Abu Dhabi dirhams', [money(1.2, 'abu dhabi dirham', '|BN')]],
    ['the same, after a unit kept as written', 'above 5 mio Abu Dhabi dirhams', [money(5, 'abu dhabi dirham', '|mio')]],
    ['where no unit is read yet it is the figure\'s short word, as before (LX-2)', 'below 5 Mio Euro', [money(5, EURO, '|mio')]],
    ['and so it is before whose-words: the same only as one written the same way (a stated limit)', 'above 50 Sri Lankan rupees', [money(50, 'lankan rupee', '|sri')]],
    // MB-3: three capitals after a unit, the money written BEFORE the figure. THE TENTH REVIEW (MD-1): only after money
    // that is NO DOLLAR are they left unread; after the dollar they may say which dollar, and are read as written
    ['three capitals after a size are not read when a euro sign stands before the figure', `under ${EURO}50 million FCF`, [money(50, EURO, '|M')]],
    ['the same, a money code before it', 'under EUR 50 million FCF', [money(50, EURO, '|M')]],
    ['the same, a money code the code does not know before it', 'under CHF 50 million FCF', [money(50, 'chf', '|M')]],
    ['after a dollar sign a code of the closed list is read: it says which dollar (MD-1)', 'below $5 billion HKD', [money(5, '|hkd', '|BN')]],
    ['the same, the size joined to the figure', 'below $5bn CAD', [money(5, '|cad', '|BN')]],
    ['the same, "US$"', 'below US$500 million MXN', [money(500, '|mxn', '|M')]],
    ['the same, the dollar by its code', 'below USD 3 billion AUD', [money(3, '|aud', '|BN')]],
    ['the same, the dollar by its word after the size', 'below 5 billion dollars HKD', [money(5, '|hkd', '|BN')]],
    ['the same, "US dollars"', 'below 5 billion US dollars HKD', [money(5, '|hkd', '|BN')]],
    // the exam owner's ruling of 28 Dec 2026 (point 1): off the list they are what is measured, no part of the figure
    ['three capitals that are on no list of money codes are what is measured, and are not read', 'below $1.2 billion ARR', [figure(1.2, '|BN')]],
    ['the same, the dollar by its word', 'below 1.2 billion dollars ARR', [figure(1.2, '|BN')]],
    ['money the code knows is read after the dollar, as before', 'below $5 billion EUR', [money(5, `|${EURO}`, '|BN')]],
    ['whose dollar it is, said before the sign, is no dollar of the code\'s: three capitals after it are not read', 'below HK$5 billion HKD', [money(5, 'hk$', '|BN')]],
    // THE ELEVENTH REVIEW (ME-1, ME-2, ME-3): after the dollar the list is asked as far as the reading of money goes:
    // behind "in" or "of", behind words with a capital, past a point
    ['which dollar, behind "in": read (ME-1)', 'below $5 billion in HKD', [money(5, '|hkd', '|BN')]],
    ['what is measured, behind "of": not read', 'below $1.2 billion of ARR', [figure(1.2, '|BN')]],
    ['the same, behind "in"', 'below $500 million in FCF', [figure(500, '|M')]],
    ['the same, the dollar by its word', 'below 1.2 billion dollars of ARR', [figure(1.2, '|BN')]],
    ['which dollar, behind a word with a capital: read with that word', 'below $5 billion Canadian CAD', [money(5, '|canadian cad', '|BN')]],
    ['what is measured, behind a word with a capital: neither is read', 'below $5 billion Adjusted EBT', [figure(5, '|BN')]],
    // the twelfth review. MF-2: that word may be a country, and the code cannot tell where it is earned from whose dollar it is
    ['a stated limit: that word is a country\'s, and neither is read (MF-2)', 'below $5 billion Canadian ARR', [figure(5, '|BN')]],
    ['the same, a name of two words (MF-2)', 'below $5 billion Hong Kong GMV', [figure(5, '|BN')]],
    ['so it was, and is, with the measure in words (MF-2)', 'below $5 billion Canadian revenue', [figure(5, '|BN')]],
    // MF-1, the exam owner's answer of the evening of 28 Dec 2026: "CDN: YES, on the list, and CAN with it." Canada's two
    // everyday codes are in no standard. "CAN" is read wherever "CDN" is, though "can" is a short word that says nothing
    ['which dollar, by Canada\'s everyday code (MF-1)', 'below $5 billion CDN', [money(5, '|cdn', '|BN')]],
    ['the same, "CAN"', 'below $5 billion CAN', [money(5, '|can', '|BN')]],
    ['the same, behind "in"', 'below $5 billion in CDN and $6 billion in CAN', [money(5, '|cdn', '|BN'), money(6, '|can', '|BN')]],
    ['the same, the dollar by its word', 'below 5 billion dollars CDN and 6 billion dollars CAN', [money(5, '|cdn', '|BN'), money(6, '|can', '|BN')]],
    ['the same, right after an amount with no size', 'below $50 CDN and $60 CAN', [money(50, '|cdn'), money(60, '|can')]],
    ['before the sign they say whose dollar it is', 'below CDN $5 billion and CAN $6 billion', [money(5, 'cdn $', '|BN'), money(6, 'can $', '|BN')]],
    ['before a bare figure, as any money code', 'below CDN 5 billion and CAN 6 billion', [money(5, 'cdn', '|BN'), money(6, 'can', '|BN')]],
    ['with "dollars" after it, "CAN" is held as "CAD" is', 'below 50 CAN dollars and 60 CAD dollars', [money(50, 'can|'), money(60, 'cad|')]],
    ['"can" and "Can" are words, after an amount', 'at $5 billion can not pay it, nor at $6 billion Can it', [figure(5, '|BN'), figure(6, '|BN')]],
    ['and after an amount with no size', 'at $50 can not pay it, nor at $60 Can it', [figure(50), figure(60)]],
    ['and before the sign', 'what a shed can $50 million pay, and Can $60 million pay it', [figure(50, '|M'), figure(60, '|M')]],
    ['the cost: where the letters are no money the amount is held with them all the same (a company that delivers content)', 'below $5 billion CDN revenue', [money(5, '|cdn', '|BN')]],
    ['the same cost, "CAN" as the name of a kind of chip', 'below $5 billion CAN bus chips', [money(5, '|can', '|BN')]],
    ['the same cost with no money read, as for any three capitals', 'below 5 million CAN chips', [money(5, 'can', '|M')]],
    ['which dollar, a month between: a stated limit, the month is taken with it (ME-2)', 'above $5 billion in December CAD', [money(5, '|december cad', '|BN')]],
    ['what is measured, a month between: neither is read', 'above $5 billion in December ARR', [figure(5, '|BN')]],
    ['which dollar, past a point after the size: read, with its point (ME-3)', 'below $5 billion. HKD falls', [money(5, '|.hkd', '|BN')]],
    ['what stands past a point after the size and is no money code: not read', 'below $5 billion. CEO stays', [figure(5, '|BN')]],
    ['after a euro sign none of these is read, as before: behind "of"', `below ${EURO}1.2 billion of ARR`, [money(1.2, EURO, '|BN')]],
    ['after a euro sign none of these is read, as before: past a point', `below ${EURO}5 billion. CEO stays`, [money(5, EURO, '|BN')]],
    ['the dollar before and other money after: the money after counts, so three capitals after that are not read', 'below $5 billion euros FCF', [money(5, `|${EURO}`, '|BN')]],
    ['with no unit read they are read, its money before it or not: they may be its size', `${EURO}1.2 MIO`, [money(1.2, `${EURO}|mio`)]],
    ['a stated limit: three capitals right after a bare figure with its money are a money code as written', 'under $2.50 EPS', [money(2.5, '|eps')]],
    // MB-4: only an ordinary word is a contraction
    ['capitals, an apostrophe and "m" are no contraction: kept as written', 'below 450 CHF\'m', [figure(450, '|chf\'m')]],
    ['small letters, an apostrophe and "m" neither', 'below 450 eur\'m', [figure(450, '|eur\'m')]],
    // THE TENTH REVIEW (MD-4): only the ending 'm is as often a size. Every other ending makes a contraction of
    // letters in any case, as before the ninth round
    ['capitals and "\'d" are one: only "\'m" is as often a size (MD-4)', 'below 450 EUR\'d', [figure(450)]],
    ['letters all in capitals and "\'ll" (MD-4)', 'at $50 AI\'ll pay', [figure(50)]],
    ['a capital inside the word (MD-4)', 'at $50 iPhone\'ll cost', [figure(50)]],
    ['the whole word in capitals (MD-4)', 'at $50 DOESN\'T move', [figure(50)]],
    ['"OK\'d" (MD-4)', 'keeps 50 OK\'d sheds', [figure(50)]],
    ['"I\'M" in capitals', 'at $50 I\'M told it sells', [figure(50)]],
    ['any other letters and "\'M" in capitals are no contraction', 'below 450 CHF\'M', [figure(450, '|chf\'m')]],
    ['"I\'m" is one', 'at $50 I\'m told it sells', [figure(50)]],
    ['"doesn\'t" is one, as before (LY-1)', 'at $50 doesn\'t sell', [figure(50)]],
    ['with one capital first', 'at $50 Doesn\'t sell', [figure(50)]],
    ['with a curly apostrophe', `at $50 doesn${ch(0x2019)}t sell`, [figure(50)]],
    // MA-2: the second figure's own front may stand between the two
    ['a money code before each of two figures, after "between"', 'between EUR 1.2 and EUR 1.5 billion', [money(1.2, EURO, '|BN'), money(1.5, EURO, '|BN')]],
    ['a money sign apart before each', `${EURO} 1.2 to ${EURO} 1.5 billion`, [money(1.2, EURO, '|BN'), money(1.5, EURO, '|BN')]],
    ['the dollar\'s code before each', 'USD 1.2 to USD 1.5 billion', [figure(1.2, '|BN'), figure(1.5, '|BN')]],
    ['a code the code does not know before each', 'CHF 1.2 to CHF 1.5 billion', [money(1.2, 'chf', '|BN'), money(1.5, 'chf', '|BN')]],
    ['a known code in small letters before the first, after "between" (MC-5)', 'between eur 2000 and 2500 mio', [figure(2000, '|mio', false, { maybe: true, money: EURO }), money(2500, EURO, '|mio')]],
    // MA-3, a stated choice: money before the first of two sizes MAY be the second's, a count too
    ['money before the first of two sizes, with "or": the second MAY have it', `below ${EURO}2 billion or 40 million users`, [money(2, EURO, '|BN'), figure(40, '|M', false, { maybe: true, money: EURO })]],
    ['the same in a range that is written out: the second has it', `from ${EURO}2 billion to over 40 million users`, [money(2, EURO, '|BN'), money(40, EURO, '|M')]],
  ])('a figure: %s', (_name, line, expected) => {
    expect(numbersIn(line).figures).toEqual(expected);
  });

  // MC-5, MA-1: EVERY word and phrase of the closed list, in each of its three places
  const ABOUT_PHRASES = [
    'about', 'around', 'roughly', 'nearly', 'almost', 'approximately', 'some', 'over', 'under', 'above', 'below',
    'just over', 'well under', 'slightly above', 'only about',
    'more than', 'less than', 'fewer than', 'greater than', 'higher than', 'lower than', 'no more than', 'not less than', 'no fewer than',
    'as much as', 'as many as', 'as little as', 'as few as', 'as high as', 'as low as', 'at least', 'at most', 'up to', 'close to',
  ];
  it.each(ABOUT_PHRASES)('"%s" may stand before the second figure of a range, after "between" and after the word that opens a range', (phrase) => {
    // before the second figure: the two are joined, and the first takes the second's unit
    expect(numbersIn(`grows 5 to ${phrase} 6 million coins`).figures).toEqual([figure(5, '|M'), figure(6, '|M')]);
    // after "between": a first figure that could be a year is an amount
    expect(numbersIn(`between ${phrase} 2000 and 2500 euros`).figures).toEqual([money(2000, EURO), money(2500, EURO)]);
    // after the word that opens a range written out: a first figure that could be a year MAY share the unit
    expect(numbersIn(`from ${phrase} 2000 to 2500 mio`).figures).toEqual([maybe(2000, 'mio'), figure(2500, '|mio')]);
  });

  it.each([
    // MB-5: after "the", what begins with a short word is not read
    ['after "the", a short word with more written against it is not read', 'more than half the oil & gas', [mark('half')]],
    ['the same, joined', 'double the R&D spend', [mark('double')]],
    ['a short word alone, as before (LX-7)', 'more than half the oil', [mark('half')]],
    ['a unit the code knows after "the" is read, as before', 'half the percent', [mark('half', { unit: '%' })]],
    ['a longer word that is not all letters after "the" is read, as written', 'half the sales/year', [mark('half', { unit: 'sales/year' })]],
    ['a short word and money after "the" are read, as before', 'half the mio euros', [mark('half', { unit: 'mio', money: EURO })]],
    ['after "a" a short word with more against it is read, as before (LU-1)', 'half a kg/day', [mark('half', { unit: 'kg/day' })]],
  ])('a number in words: %s', (_name, line, expected) => {
    expect(numbersIn(line).wordFigures).toEqual(expected);
  });

  // the two rules, on the readers' own inputs: [the stored text, the plain clause, what the refusal names, does the row keep it]
  const TO_MORE_THAN = 'grows from 800 million to more than 1.2 billion euros.';
  const CODE_BEFORE_EACH = 'sells between EUR 1.2 and EUR 1.5 billion.';
  const OR_A_COUNT = `sales fall below ${EURO}2 billion or 40 million users.`;
  const ABU_DHABI = 'sells above 5 billion Abu Dhabi dirhams.';
  it.each([
    ['MA-1: stored "from 800 million to more than 1.2 billion euros", the first written as dollars', TO_MORE_THAN, 'the kettle sells fewer than $800 million lanterns', 'digit', false],
    ['MA-1: the first written as euros', TO_MORE_THAN, `the kettle sells fewer than ${EURO}800 million lanterns`, null, false],
    ['MA-1: written the same way', TO_MORE_THAN, 'the kettle grows from 800 million to more than 1.2 billion euros', null, true],
    ['MA-1: stored "from 5 to more than 6%", written "5"', 'grows from 5 to more than 6%.', 'the kettle grows by 5', 'digit', false],
    ['MA-1: written "5%"', 'grows from 5 to more than 6%.', 'the kettle grows by 5%', null, false],
    ['MA-1: stored "between just over 2000 and 2500 euros", written as dollars', 'sells between just over 2000 and 2500 euros.', 'the kettle costs below $2000', 'digit', false],
    ['MA-1: written as euros', 'sells between just over 2000 and 2500 euros.', `the kettle costs below ${EURO}2000`, null, false],
    ['MA-2: stored "between EUR 1.2 and EUR 1.5 billion", the first written without the size', CODE_BEFORE_EACH, `the kettle brings in less than ${EURO}1.2`, 'digit', false],
    ['MA-2: the first written with the size', CODE_BEFORE_EACH, `the kettle brings in less than ${EURO}1.2 billion`, null, false],
    ['MA-2: both written, the sign on each', CODE_BEFORE_EACH, `the kettle brings in between ${EURO}1.2 and ${EURO}1.5 billion`, null, true],
    ['MA-2: stored "USD 1.2 to USD 1.5 billion", written "$1.2"', 'sells USD 1.2 to USD 1.5 billion.', 'the kettle brings in less than $1.2', 'digit', false],
    ['MA-3, a stated choice: stored euros "or 40 million users", the count written alone is refused', OR_A_COUNT, 'the kettle keeps fewer than 40 million lanterns', 'digit', false],
    ['MA-3: written the same uncertain way', OR_A_COUNT, `the kettle falls below ${EURO}2 billion or 40 million lanterns`, null, true],
    ['MB-1: stored "5 billion Abu Dhabi dirhams", written as dollars', ABU_DHABI, 'the kettle brings in more than $5 billion', 'digit', false],
    ['MB-1: written the same way', ABU_DHABI, 'the kettle brings in more than 5 billion Abu Dhabi dirhams', null, true],
    ['the ruling, point 1: stored "$1.2 billion ARR", written without the letters', 'sells below $1.2 billion ARR.', 'the kettle brings in less than $1.2 billion', null, true],
    ['the ruling, point 1: another number is still refused', 'sells below $1.2 billion ARR.', 'the kettle brings in less than $1.3 billion', 'digit', false],
    ['MF-1, the exam owner\'s answer: stored "$5 billion CDN", written "$5 billion"', 'sells below $5 billion CDN.', 'the kettle brings in less than $5 billion', 'digit', false],
    ['the same: stored "$5 billion CAN", written "$5 billion"', 'sells below $5 billion CAN.', 'the kettle brings in less than $5 billion', 'digit', false],
    ['the same: stored "$50 CAN", written "$50"', 'sells below $50 CAN.', 'the kettle costs less than $50', 'digit', false],
    ['the same: stored "CAN $50 million", written "$50 million"', 'sells below CAN $50 million.', 'the kettle brings in less than $50 million', 'digit', false],
    ['the same: stored "50 CAN dollars", written "$50"', 'sells below 50 CAN dollars.', 'the kettle costs less than $50', 'digit', false],
    ['the other way round: stored "$5 billion", written "$5 billion CAN"', 'sells below $5 billion.', 'the kettle brings in less than $5 billion CAN', 'digit', false],
    ['written the same way, the rule holds it (the door refuses the capitals: checks.test.js)', 'sells below $5 billion CAN.', 'the kettle brings in less than $5 billion CAN', null, true],
    ['the verb "can" after the amount: it is the bare one', 'sells at $5 billion can not cover its debt.', 'the kettle brings in $5 billion', null, true],
    ['the cost: stored "$5 billion CDN revenue", where the letters are no money, written "$5 billion": today\'s words', 'sells below $5 billion CDN revenue.', 'the kettle brings in less than $5 billion', 'digit', false],
    ['the same cost: stored "5 million CAN chips", written "5 million"', 'sells below 5 million CAN chips.', 'the kettle sells fewer than 5 million lanterns', 'digit', false],
    ['the ruling, point 1: and so is the number without its size', 'sells below $1.2 billion ARR.', 'the kettle brings in less than $1.2', 'digit', false],
    ['MB-3: stored a euro sign and "50 million FCF", written without the letters', `sells below ${EURO}50 million FCF.`, `the kettle brings in less than ${EURO}50 million`, null, true],
    ['MD-1: stored "$5 billion HKD", written "$5 billion"', 'sells below $5 billion HKD.', 'the kettle brings in less than $5 billion', 'digit', false],
    ['MD-1: stored "$5bn CAD", written "$5bn"', 'sells below $5bn CAD.', 'the kettle brings in less than $5bn', 'digit', false],
    ['MD-1: stored "US$500 million MXN", written "$500 million"', 'sells below US$500 million MXN.', 'the kettle brings in less than $500 million', 'digit', false],
    ['MD-1: stored "5 billion dollars HKD", written "$5 billion"', 'sells below 5 billion dollars HKD.', 'the kettle brings in less than $5 billion', 'digit', false],
    ['MD-1: written the same way, the rule holds it (the door refuses the capitals: checks.test.js)', 'sells below $5 billion HKD.', 'the kettle brings in less than $5 billion HKD', null, true],
    ['ME-1: stored "$5 billion in HKD", written "$5 billion"', 'sells below $5 billion in HKD.', 'the kettle brings in less than $5 billion', 'digit', false],
    ['the ruling, point 1: stored "$1.2 billion of ARR", written "$1.2 billion"', 'sells below $1.2 billion of ARR.', 'the kettle brings in less than $1.2 billion', null, true],
    ['the ruling, point 1: stored "$500 million in FCF", written "$500 million"', 'sells below $500 million in FCF.', 'the kettle brings in less than $500 million', null, true],
    ['with no money read the list is not asked: stored "1.2 billion ARR", written "$1.2 billion" (a stated limit)', 'sells below 1.2 billion ARR.', 'the kettle brings in less than $1.2 billion', 'digit', false],
    ['ME-1: a line with no number passes, and the row keeps today\'s line', 'sells below $1.2 billion of ARR.', 'the kettle brings in less than before', null, false],
    ['ME-1: after a euro sign the same line passes and keeps each, as before', `sells below ${EURO}1.2 billion of ARR.`, `the kettle brings in less than ${EURO}1.2 billion`, null, true],
    ['the ruling, point 1: stored "$5 billion in December ARR", the month written: it is a month of the text', 'sells above $5 billion in December ARR.', 'the kettle boils less in December', null, false],
    ['the same, both written', 'sells above $5 billion in December ARR.', 'the kettle brings in more than $5 billion in December', null, true],
    ['ME-2, a stated limit: before a money code the month is taken with it', 'sells above $5 billion in December CAD.', 'the kettle boils less in December', 'month', false],
    ['the ruling, point 1: stored "$5 billion. CEO stays.", written "$5 billion"', 'sells below $5 billion. CEO stays.', 'the kettle brings in less than $5 billion', null, true],
    ['ME-3: stored "$5 billion. HKD falls.", written "$5 billion"', 'sells below $5 billion. HKD falls.', 'the kettle brings in less than $5 billion', 'digit', false],
    ['ME-3: after a euro sign the same passes and keeps each, as before', `sells below ${EURO}5 billion. CEO stays.`, `the kettle brings in less than ${EURO}5 billion`, null, true],
    ['MD-4: stored "$50 AI\'ll pay", written "$50"', 'keeps the price at $50 AI\'ll pay.', 'the kettle stays at $50', null, true],
    ['MD-4: stored "50 OK\'d sheds", written "50"', 'keeps 50 OK\'d sheds.', 'the kettle keeps 50 lanterns', null, true],
    ['MD-3, a stated limit: stored a year and "to more than" an amount, the year written alone', 'grows from 2025 to more than 5 billion euros.', 'the kettle sells more than 5 billion euros of lanterns after 2025', 'digit', false],
    ['MD-3: so it was without the phrase, before the tenth review and now', 'grows from 2025 to 5 billion euros.', 'the kettle sells 5 billion euros of lanterns after 2025', 'digit', false],
    ['MD-3: written the same way', 'grows from 2025 to more than 5 billion euros.', 'the kettle grows from 2025 to more than 5 billion euros', null, true],
    ['MB-3, a stated limit: stored "$2.50 EPS", written "$2.50 a share"', 'earns under $2.50 EPS.', 'the kettle earns less than $2.50 a share', 'digit', false],
    ['MB-4: stored "450 CHF\'m", written "$450"', 'sells below 450 CHF\'m.', 'the kettle brings in less than $450', 'digit', false],
    ['MB-5: stored "half the oil & gas", written "half the oil and gas"', 'pumps more than half the oil & gas.', 'the kettle pumps more than half the oil and gas', null, true],
    ['MB-5: stored "double the R&D spend", written "double its R&D spend"', 'spends more than double the R&D spend.', 'the kettle spends more than double its R&D budget', null, true],
  ])('the refusal and the row: %s', (_name, storedText, line, named, keeps) => {
    const held = stored(storedText);
    expect(strayNumberOf(line, held)?.category ?? null).toBe(named);
    expect(keepsEach(line, held)).toBe(keeps);
  });
});

// THE CLOSED LIST OF MONEY CODES (the exam owner's ruling of 28 Dec 2026, point 1): after a dollar figure whose size or
// unit is read, three capitals are money when they are on the list, and what is measured when they are not
describe('THREE CAPITALS AFTER A DOLLAR FIGURE AND ITS SIZE: the closed list decides (the ruling, point 1)', () => {
  const read = (line) => numbersIn(line).figures;
  /** What each code is held as after "$5 billion": itself, in small letters; or as the code reads it everywhere. */
  const HELD = { USD: '', EUR: `|${EURO}`, GBP: `|${POUND}`, JPY: `|${YEN}`, CNY: '|yuan', RMB: '|yuan' };
  // two codes of List One are short words that say nothing ("all", "top"): they are read nowhere, after a dollar neither,
  // as before. "CAN" is a short word too, and is read: the exam's owner added it by name
  const NOT_READ = ['ALL', 'TOP'];
  it('EVERY code of the list, one by one: it stays apart from the bare amount, the dollar sign before or the word after', () => {
    for (const code of MONEY_CODES) {
      const held = NOT_READ.includes(code) ? '' : HELD[code] ?? `|${code.toLowerCase()}`;
      expect(read(`below $5 billion ${code} a year`), code).toEqual([money(5, held, '|BN')]);
      expect(read(`below 5 billion dollars in ${code} a year`), code).toEqual([money(5, held, '|BN')]);
      const same = strayNumberOf('the kettle brings in less than $5 billion', stored(`sells below $5 billion ${code}.`)) === null;
      expect(same, code).toBe(held === '');
    }
    expect(MONEY_CODES.filter((code) => HELD[code] === '' || NOT_READ.includes(code))).toEqual(['ALL', 'TOP', 'USD']);
  });
  it('NO OTHER three capitals: every one of them, from AAA to ZZZ, leaves the bare amount', () => {
    const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const listed = new Set(MONEY_CODES);
    // one of them is a word of money the code knows, in capitals: the yen's own
    const readAs = [];
    let asked = 0;
    for (const a of A) for (const b of A) for (const c of A) {
      const word = `${a}${b}${c}`;
      if (listed.has(word)) continue;
      asked += 1;
      const [f, ...more] = read(`below $5 billion ${word}`);
      if (more.length > 0 || f.value !== 5 || f.unit !== 'BN' || f.money !== '' || f.before !== '') readAs.push(word);
    }
    expect([asked, readAs]).toEqual([26 ** 3 - MONEY_CODES.length, ['YEN']]);
  });
  it.each([
    ['a size as a unit kept as written: a code is read', 'below $5 mio HKD', [money(5, '|hkd', '|mio')]],
    ['a size as a unit kept as written: a measure is not', 'below $5 mio ARR', [figure(5, '|mio')]],
    ['the size joined to the figure', 'below $1.2bn ARR', [figure(1.2, '|BN')]],
    ['"US$"', 'below US$500 million FCF', [figure(500, '|M')]],
    ['the dollar by its code', 'below USD 3 billion ARR', [figure(3, '|BN')]],
    ['the dollar by its code, after the size', 'below 3 billion USD ARR', [figure(3, '|BN')]],
    ['two capitals or four are no code, as before', 'below $5 billion AI and $6 billion ARPU', [figure(5, '|BN'), figure(6, '|BN')]],
    ['a code in small letters is a word, as before', 'below $5 billion hkd', [figure(5, '|BN')]],
    ['a code with more letters joined to it is no code', 'below $5 billion HKDs', [figure(5, '|BN')]],
    // what stands past the measure is read no further, as past any other word: a stated limit
    ['a stated limit: which dollar, said past the measure, is not read', 'below $5 billion ARR in HKD', [figure(5, '|BN')]],
    ['so it is past a measure in words, as before', 'below $5 billion revenue in HKD', [figure(5, '|BN')]],
    ['two figures, each with its size and its measure', 'between $1.2 billion ARR and $1.5 billion ARR', [figure(1.2, '|BN'), figure(1.5, '|BN')]],
    ['two figures, the size and the measure after the second', 'between $1.2 and $1.5 billion ARR', [figure(1.2, '|BN'), figure(1.5, '|BN')]],
    ['a stated limit, as before: the code after the second figure is the second\'s alone, for the first has its own sign', 'between $1.2 and $1.5 billion HKD', [figure(1.2, '|BN'), money(1.5, '|hkd', '|BN')]],
    // the list is not asked here, and nothing is read otherwise than before
    ['no size and no unit: read, they may be its size ("$5 MRD")', 'below $5 MRD', [money(5, '|mrd')]],
    ['no size and no unit: read, a stated limit ("$2.50 EPS")', 'under $2.50 EPS', [money(2.5, '|eps')]],
    ['no money at all: read, a stated limit ("1.2 billion ARR")', 'below 1.2 billion ARR', [money(1.2, 'arr', '|BN')]],
    ['three capitals before the figure: read as money, as before', 'at ARR 5 billion', [money(5, 'arr', '|BN')]],
    ['money that is no dollar: not read, on the list or off it, as before', `below ${EURO}5 billion HKD and ${EURO}6 billion ARR`, [money(5, EURO, '|BN'), money(6, EURO, '|BN')]],
    ['after a coin: not read, on the list or off it, as before', 'below 50 cents HKD and 60 cents EPS', [figure(50, '|CENT'), figure(60, '|CENT')]],
  ])('%s', (_name, line, expected) => {
    expect(read(line)).toEqual(expected);
  });
  it('a number in words before a size: the same list ("two billion dollars HKD" and "ARR")', () => {
    const [hkd] = numbersIn('below two billion dollars HKD').wordFigures;
    const [arr] = numbersIn('below two billion dollars ARR').wordFigures;
    expect([hkd.money, arr.money, arr.unit]).toEqual(['|hkd', '', 'BN']);
  });
});

// WHOSE DOLLAR IT IS, IN WORDS BEFORE ITS SIGN (the exam owner's ruling of 28 Dec 2026, point 5): a closed list of words,
// read as part of the figure, as written. A line that wrote the bare dollar for it passed, and the row counted it as kept
describe('WHOSE DOLLAR IT IS, IN WORDS RIGHT BEFORE A DOLLAR SIGN (the ruling, point 5)', () => {
  const read = (line) => numbersIn(line).figures;
  const capital = (words) => words.split(' ').map((w) => `${w[0].toUpperCase()}${w.slice(1)}`).join(' ');
  it('the closed list: the ruling\'s seven, then the build\'s four; no single letter ("A $50 fund", "Series C $50 million")', () => {
    expect(WHOSE_DOLLAR).toEqual([
      'hong kong', 'canadian', 'australian', 'new zealand', 'singapore', 'taiwan', 'new taiwan',
      'hk', 'nz', 'nt', 'cdn',
    ]);
    expect(Object.isFrozen(WHOSE_DOLLAR)).toBe(true);
  });
  it.each(WHOSE_DOLLAR)('"%s": no US dollar, in both directions; the same as itself, and as those words before "dollars"', (words) => {
    const held = [money(50, `${words} $`, '|BN')];
    const Words = capital(words);
    for (const written of [`${Words} $50 billion`, `${Words} $ 50 billion`, `${Words}  $50 billion`, `${Words.replace(' ', '  ')} $50 billion`, `${words.toUpperCase()} $50 billion`, `${words} $50bn`]) {
      expect(read(`below ${written} a year`), written).toEqual(held);
    }
    const theirs = stored(`sells below ${Words} $50 billion.`);
    const bare = stored('sells below $50 billion.');
    // the wrong line the ruling is about: the bare dollar written for theirs. And the other way round
    expect(strayNumberOf('the kettle brings in less than $50 billion', theirs)).toEqual({ category: 'digit', what: '50' });
    expect(keepsEach('the kettle brings in less than $50 billion', theirs)).toBe(false);
    expect(strayNumberOf(`the kettle brings in less than ${Words} $50 billion`, bare)?.category).toBe('digit');
    expect(keepsEach(`the kettle brings in less than ${Words} $50 billion`, bare)).toBe(false);
    // written the same way it passes, and the row keeps it
    expect(strayNumberOf(`the kettle brings in less than ${Words} $50 billion`, theirs)).toBe(null);
    expect(keepsEach(`the kettle brings in less than ${Words} $50 billion`, theirs)).toBe(true);
    // another of the list is another dollar
    const other = capital(WHOSE_DOLLAR[(WHOSE_DOLLAR.indexOf(words) + 1) % WHOSE_DOLLAR.length]);
    expect(strayNumberOf(`the kettle brings in less than ${other} $50 billion`, theirs)?.category).toBe('digit');
  });
  it('EVERY code of the list of money codes there says whose dollar it is, "CAN" too; the US dollar\'s own, and List One\'s two that are short words, say nothing', () => {
    const bare = [];
    for (const code of MONEY_CODES) {
      const [f, ...more] = read(`below ${code} $50 million`);
      expect([f.value, f.unit, more], code).toEqual([50, 'M', []]);
      if (f.money === '') bare.push(code);
      else expect(f.money, code).toBe(`${code.toLowerCase()} $`);
    }
    expect(bare).toEqual(['ALL', 'TOP', 'USD']);
  });
  it('NO OTHER three capitals there: every one of them, from AAA to ZZZ, leaves the bare dollar ("EPS $2.50")', () => {
    const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const listed = new Set(MONEY_CODES);
    const readAs = [];
    for (const a of A) for (const b of A) for (const c of A) {
      const word = `${a}${b}${c}`;
      if (!listed.has(word) && read(`below ${word} $50 million`)[0].money !== '') readAs.push(word);
    }
    expect(readAs).toEqual([]);
  });
  it.each([
    ['the US dollar by its code', 'below USD $50'], ['"US"', 'below US $50'], ['"U.S."', 'below U.S. $50'], ['"American"', 'an American $50'],
    ['three capitals that are no money code', 'EPS $50'], ['an article', 'A $50 fund'], ['a letter of a series', 'its Series C $50 round'],
    ['words on no list: a stated limit', 'below Mexican $50'], ['a country on no list: a stated limit', 'below Canada $50'],
    ['half of a name of two words', 'below Kong $50'], ['the other half', 'below New $50'],
    ['a longer word that ends with one', 'below Nonsingapore $50'], ['a code in small letters, which is a word: a stated limit', 'below cad $50'],
    ['the place, with a possessive between', 'Hong Kong\'s $50 fund'], ['a comma between', 'in Hong Kong, $50'], ['a bracket between', 'in Hong Kong ($50)'],
    ['a quote mark between', 'in Hong Kong "$50"'], ['a dash with spaces between', 'in Hong Kong - $50'], ['a word between', 'Hong Kong raised $50'],
    ['the sign says itself that it is the US dollar', 'in Hong Kong US$50'],
  ])('says nothing of whose dollar it is: %s', (_name, line) => {
    expect(read(line)).toEqual([figure(50)]);
  });
  it.each([
    ['"New Taiwan" is no "Taiwan"', 'below New Taiwan $50', [money(50, 'new taiwan $')]],
    ['another money sign is that money, as before', `in Hong Kong ${EURO}50`, [money(50, EURO)]],
    ['the same, the sign apart', `in Hong Kong ${EURO} 50`, [money(50, EURO)]],
    ['"US$" apart is the US dollar, as before', 'in Hong Kong US$ 50', [figure(50)]],
    ['no money sign: nothing is read before the figure, as before', 'in Hong Kong 50 sheds', [figure(50)]],
    ['the word minus before the words', 'minus Hong Kong $50', [money(-50, 'hong kong $')]],
    ['a minus before the sign', 'Hong Kong -$50', [money(-50, 'hong kong $')]],
    ['a minus before the sign, which stands apart', 'Hong Kong -$ 50', [money(-50, 'hong kong $')]],
    ['a minus joined to the words', 'at -Hong Kong $50', [money(-50, 'hong kong $')]],
    ['a minus joined to the code, as before a figure ("-CHF 50")', 'at -CAD $50', [money(-50, 'cad $')]],
    ['the same, the sign apart', 'at -CAD $ 50', [money(-50, 'cad $')]],
    ['a plus is no minus', 'at +CAD $50', [money(50, 'cad $')]],
    ['a hyphen after a word is no minus', 'the non-Canadian $50', [money(50, 'canadian $')]],
    // after a size the dollar is not the code's own any more, so three capitals are not read, as after "HK$5 billion"
    ['three capitals after it, on the list or off it, are not read', 'below Hong Kong $5 billion HKD and Hong Kong $6 billion ARR', [money(5, 'hong kong $', '|BN'), money(6, 'hong kong $', '|BN')]],
    // ranges: stated limits, as built
    ['a stated limit: a range that says it twice is read apart, the first without the size', 'from Hong Kong $1.2 to Hong Kong $1.5 billion', [money(1.2, 'hong kong $'), money(1.5, 'hong kong $', '|BN')]],
    ['a stated limit: a bare sign before the second is the dollar', 'from Hong Kong $1.2 billion to $1.5 billion', [money(1.2, 'hong kong $', '|BN'), figure(1.5, '|BN')]],
    ['so it is after "HK$", as before', 'from HK$1.2 billion to $1.5 billion', [money(1.2, 'hk$', '|BN'), figure(1.5, '|BN')]],
  ])('%s', (_name, line, expected) => {
    expect(read(line)).toEqual(expected);
  });

  // the two rules, on the readers' own inputs: [the stored text and the figure field, the plain clause, what the refusal names, does the row keep it]
  const THEIRS = 'sells below Hong Kong $50 billion.';
  it.each([
    ['written as "50 billion Hong Kong dollars": the same', [THEIRS], 'the kettle brings in less than 50 billion Hong Kong dollars', null, true],
    ['written without the number: passes, and the row keeps today\'s line', [THEIRS], 'the kettle brings in less than before', null, false],
    ['written "HK$50 billion": another spelling, refused (it costs today\'s words)', [THEIRS], 'the kettle brings in less than HK$50 billion', 'digit', false],
    ['a stored "HK$50 billion", written "$50 billion": refused, as before', ['sells below HK$50 billion.'], 'the kettle brings in less than $50 billion', 'digit', false],
    ['the field says the same words: the bare dollar is refused', [THEIRS, 'Hong Kong $50 billion'], 'the kettle brings in less than $50 billion', 'digit', false],
    ['the field says the same words: written the same way', [THEIRS, 'Hong Kong $50 billion'], 'the kettle brings in less than Hong Kong $50 billion', null, true],
    // THE FIELD IS A STORED TEXT TOO (the go: "text, figure or day"), but where the text's own words give the amount
    // another money, what the field says bare lets nothing through (the exam owner's answer to MF-3, of the evening of 28
    // Dec 2026: the describe below)
    ['the field says it bare: the bare dollar is refused, as it is with the text alone (MF-3)', [THEIRS, '$50 billion'], 'the kettle brings in less than $50 billion', 'digit', false],
    ['the same for "HK$"', ['sells below HK$50 billion.', '$50 billion'], 'the kettle brings in less than $50 billion', 'digit', false],
    ['the same for a euro amount, written as dollars (MF-3)', [`sells below ${EURO}50 billion.`, '50 billion'], 'the kettle brings in less than $50 billion', 'digit', false],
    ['the same, written with no money at all', [`sells below ${EURO}50 billion.`, '50 billion'], 'the kettle sells fewer than 50 billion lanterns', 'digit', false],
    ['the same for a code of the list after the size (MF-3)', ['sells below $50 billion HKD.', '$50 billion'], 'the kettle brings in less than $50 billion', 'digit', false],
    ['the field says it bare, written with the words: kept', [THEIRS, '$50 billion'], 'the kettle brings in less than Hong Kong $50 billion', null, true],
    ['a stored "CAD $50 million", written "$50 million"', ['sells below CAD $50 million.'], 'the kettle brings in less than $50 million', 'digit', false],
    ['a stored "CAD $50 million", written the same way', ['sells below CAD $50 million.'], 'the kettle brings in less than CAD $50 million', null, true],
    ['a stored "USD $50 million", written "$50 million"', ['sells below USD $50 million.'], 'the kettle brings in less than $50 million', null, true],
  ])('the refusal and the row: %s', (_name, texts, line, named, keeps) => {
    const held = storedHoldingsOf({ texts });
    expect(strayNumberOf(line, held)?.category ?? null).toBe(named);
    expect(keepsEach(line, held)).toBe(keeps);
  });
});

// The exam owner's answer to MF-3, of the evening of 28 Dec 2026: "Where the test's own words give an amount another money,
// the figure field's bare amount lets nothing through that the text's reading would not."
describe('WHERE THE TEXT GIVES AN AMOUNT ANOTHER MONEY, A BARE FIGURE FIELD LETS NOTHING THROUGH (the exam owner\'s answer to MF-3)', () => {
  const T = (amount) => `sells below ${amount} now.`;
  const K = (amount) => `the kettle brings in less than ${amount} now`;
  // what the two rules read, without the refusal's list of the number words: that one keeps the field's (the last row below)
  const heldBy = (...texts) => ({ ...storedHoldingsOf({ texts }), words: [] });
  const named = (amount, ...texts) => strayNumberOf(K(amount), storedHoldingsOf({ texts }))?.category ?? null;
  it.each([
    // held as its money
    ['whose dollar it is, in words', 'Hong Kong $7 billion', '$7 billion'],
    ['the same, the field with no sign', 'Hong Kong $7 billion', '7 billion'],
    ['euros in words', '7 billion euros', '7 billion'],
    ['euros in words, the field as dollars', '7 billion euros', '$7 billion'],
    ['a euro sign', `${EURO}7 billion`, '$7 billion'],
    ['the field without the size', `${EURO}7 billion`, '$7'],
    ['the field in short', `${EURO}7 billion`, '7bn'],
    ['the field with "US$"', `${EURO}7 billion`, 'US$7 billion'],
    ['the field with the dollar in words that are kept', `${EURO}7 billion`, '7 billion American dollars'],
    ['letters and the sign', 'HK$7 billion', '$7 billion'],
    // joined to the figure's front (the reader of these commits, MG-1)
    ['a code joined to the figure', 'EUR7bn', '7bn'],
    ['the same, the field as dollars', 'RMB7 billion', '$7 billion'],
    ['the same, not all in capitals', 'Rmb7 billion', '7 billion'],
    ['the same, the field without the size', 'CHF7 billion', '$7'],
    ['the same, one of the evening\'s two', 'CAN7 billion', '$7 billion'],
    ['the same, and a rate', 'HKD7 billion/year', '$7 billion'],
    ['the same before a numeral that is no plain digit', `EUR${HALF_SIGN} billion`, `${HALF_SIGN} billion`],
    ['a mark before the money sign', `~${EURO}7 billion`, '$7 billion'],
    ['"about" in short before it', `c.${EURO}7bn`, '7bn'],
    ['a mark before letters and the dollar sign', '~HK$7 billion', '$7 billion'],
    ['a mark before a code', '~EUR7bn', '7bn'],
    // a mark at either front does not make it another number
    ['a mark in the text, the money behind the size', '<7 billion euros', '7 billion'],
    ['the same, the field as dollars', '~7 billion HKD', '$7 billion'],
    ['"about" in short in the text, the money behind the size', 'c.7 billion euros', '7 billion'],
    ['a mark in the field alone', `${EURO}7 billion`, '<7 billion'],
    ['a mark and a dollar sign in the field alone', '7 billion euros', '~$7 billion'],
    ['"about" in short in the field alone', '7 billion euros', 'c.7 billion'],
    ['a mark in both', `~${EURO}7 billion`, '~7 billion'],
    ['the US dollar\'s own code joined in the field', 'Hong Kong $7 billion', 'USD7 billion'],
    ['letters that name the number, in both', 'Q7 EUR revenue', 'Q7'],
    ['a mark before a numeral that is no plain digit', `<${HALF_SIGN} billion euros`, `${HALF_SIGN} billion`],
    ['a code after the size', '$7 billion HKD', '$7 billion'],
    ['a code after the size, of the evening\'s two', '$7 billion CDN', '$7 billion'],
    ['the other of the two', '$7 billion CAN', '$7 billion'],
    ['the other of the two, before a bare figure', 'CAN 7 billion', '7 billion'],
    ['a code before the figure', 'CHF 7 billion', '$7 billion'],
    ['yen', '7 billion yen', '7bn'],
    ['pounds sterling', '7 billion pounds sterling', '$7 billion'],
    ['British pounds', '7 billion British pounds', '7 billion'],
    ['Canadian cents', '50 Canadian cents', '50 cents'],
    ['euro cents', '50 euro cents', '50 cents'],
    ['pence', '50 pence', '50'],
    ['behind "in"', '7 billion in euros', '7 billion'],
    ['two moneys, as written', '7 billion yen euros', '7 billion'],
    ['past an abbreviation\'s point', '7 bn. Euros', '$7bn'],
    ['a code past such a point, with no dollar', '7 bn. CHF', '$7bn'],
    ['a plus joined to the figure', `${EURO}7+ billion`, '7 billion'],
    ['the first of two in a range', 'between 7 and 9 billion euros', '7 billion'],
    ['the first of two that only may share the money', '7 or 9 billion euros', '7 billion'],
    ['a numeral that is no plain digit', `${HALF_SIGN} billion euros`, `${HALF_SIGN} billion`],
    // inside a unit that is kept as it is written
    ['a rate joined to the size', `${EURO}7 billion/year`, '7 billion'],
    ['a rate joined to the money', '7 billion euros/year', '7 billion'],
    ['a rate joined to the money, no size', '50 euros/share', '$50'],
    ['the same, the field with the rate', '50 euros/share', '$50/share'],
    ['the same, the field in dollars by the word', '50 Canadian dollars/share', '50 dollars/share'],
    ['the same behind "in"', '7 billion in euros/year', '7 billion'],
    ['a code and a rate', '7 billion CHF/year', '$7 billion'],
    ['a sign and a rate', `50 ${EURO}/100 kg`, '$50'],
    ['a sign joined to a size', `7 ${EURO}bn`, '7 bn'],
    ['a size the code does not know, in both', `${EURO}7 mio`, '7 mio'],
    ['the same, joined to a rate in the text', '7 mio euros/year', '7 mio'],
    ['a code and its millions', '450 CHF\'m', '$450'],
    ['pounds sterling and a rate', '7 billion pounds sterling/year', '7 billion'],
    ['pence and a rate', '50 pence/share', '$50'],
    // what the rule costs: a number that is no money, or that is a dollar amount as well
    ['the cost: a count that only may share the euros', `${EURO}2 billion or 40 million users`, '40 million'],
    ['the cost: a code of the list that is no money there', '5 million AMD chips', '5 million'],
    ['the cost: a word with a capital before "dollars" that is no country', '7 billion Medicare dollars', '$7 billion'],
    ['the cost: one number in two moneys, the field without what tells them apart', `${EURO}7 billion, or $7 million`, '$7'],
  ])('what is held is what the text alone holds, and the field\'s amount is refused: %s ("%s" and "%s")', (_name, amount, field) => {
    expect(heldBy(T(amount), field)).toEqual(heldBy(T(amount)));
    expect(named(field, T(amount), field)).toBe('digit');
    // it is the text's money that refuses it: beside a text with no number the field answers
    expect(named(field, 'sells fewer sheds now.', field)).toBe(null);
  });
  it.each([
    ['US dollars, the field without the size', '$7 billion', '$7'],
    ['"American dollars"', '7 billion American dollars', '$7 billion'],
    ['"United States cents"', '50 United States cents', '50 cents'],
    ['more words before "US"', '7 billion Current US dollars', '$7 billion'],
    ['the same with its points', '7 billion Current U.S. dollars', '$7 billion'],
    ['dollars and a rate', '7 billion dollars/year', '$7 billion'],
    ['the same behind "in"', '7 billion in dollars/year', '$7 billion'],
    ['the sign and a rate', '$50/share', '$50'],
    ['US cents and a rate', '50 US cents/pound', '50 cents'],
    ['three capitals that are no money code', '$2.50 EPS', '$2.50'],
    ['the same with no dollar', '7 billion ARR', '7 billion'],
    ['the same past a point', '7 bn. ARR', '7 bn'],
    ['a money that begins the next sentence', '$1.2bn. The yen fell', '$1.2bn'],
    ['three small letters that are a code in capitals', 'its $5 cup of tea', '$5'],
    ['a weight', '50 pounds/year', '50'],
    ['the US dollar\'s own code, joined to the figure', 'USD7 billion', '$7 billion'],
    ['a mark before the dollar sign', '~$7 billion', '$7 billion'],
    ['a mark before "US$"', '~US$7 billion', '$7 billion'],
    ['a short word that is a code of the list too, joined to it', 'Top7', '7'],
    ['letters that are no code, joined to it', 'Q7', '7'],
    ['"about" in short, joined to it', 'c.7 billion', '7 billion'],
    ['letters that name the number in the text, and a money after it', 'Q7 EUR revenue', '7'],
    // a number the text does not give at all, and only the field holds
    ['a measure the code does not know, beside euros of the same number (MG-2)', `${EURO}7`, '7 kg'],
    ['the same with a rate', `${EURO}7`, '7 mwh/day'],
    ['a size the code does not know', `${EURO}7`, '7 mio'],
    ['letters that name the number in the field alone', 'EUR7', 'Q7'],
    ['a price for one, beside a size', `${EURO}7 billion`, '$7/share'],
    ['another size than the text\'s euros', `${EURO}5 billion`, '5 million'],
    ['a percent beside euros of the same number', `${EURO}5`, '5%'],
    ['another number', `${EURO}7 billion`, '40'],
    // the field says a money of its own
    ['the text\'s euros without the size', `${EURO}7 billion`, `${EURO}7`],
    ['the text\'s own code without the size', 'EUR7bn', 'EUR7'],
    ['pence without the rate', '50 pence/share', '50 pence'],
  ])('read as before, so the field\'s amount is let through and the text alone would not let it: %s ("%s" and "%s")', (_name, amount, field) => {
    expect(named(field, T(amount), field)).toBe(null);
    expect(named(field, T(amount))).toBe('digit');
  });
  it.each([
    [`${EURO}7`, '7 kg'], [`${EURO}7`, '7 mwh/day'], [`${EURO}7`, '7 mio'], [`${EURO}7 billion`, '7 million'], ['seven billion euros', 'five billion'],
  ])('what only the field holds is asked for by the row, as before, though the text gives euros: "%s" and "%s" (MG-2)', (amount, field) => {
    const held = storedHoldingsOf({ texts: [T(amount), field] });
    expect(keepsEach(K(amount), held)).toBe(false);
    expect(keepsEach(`${K(amount)} and ${field}`, held)).toBe(true);
  });
  it.each([['<$7 billion', '$7 billion'], ['~7 billion', '7 billion'], ['$7 billion', '~$7 billion']])('a mark the one has and the other not are two for the row where the money is the US dollar or none, as before: "%s" and "%s"', (amount, field) => {
    const held = storedHoldingsOf({ texts: [T(amount), field] });
    expect(keepsEach(K(amount), held)).toBe(false);
    expect(keepsEach(`${K(amount)} and ${field}`, held)).toBe(true);
  });
  // STATED LIMITS: the bare amount still passes the refusal; the row asks for the text's own amount and keeps today's line
  it.each([
    ['the text in words, the field in digits', 'seven billion euros', '7 billion', '$7 billion', false],
    ['the text in digits, the field in words: the refusal asks for a number in words by its word alone', '7 billion euros', 'seven billion', 'seven billion', false],
    ['another scale', `${EURO}1.2 billion`, '1,200 million', '$1,200 million', false],
    ['another sign', `-${EURO}5 billion`, '5 billion', '$5 billion', false],
    ['a money past a point after the dollar', '$5 bn. HKD', '$5 bn', '$5bn', false],
    ['a money past a point, with more joined to it (MG-4)', '7 bn. EUR/year', '7bn', '$7bn', false],
    ['a code joined to the figure\'s end, where letters are as often a thing, "a $5 cup" (MG-3)', '50CHF', '50', '$50', false],
    ['a money that is on no list, in the unit as written', '50p', '50', '$50', false],
    ['the same, joined to the figure', 'Rs50', '50', '$50', false],
    ['the same in three capitals (MG-3)', '50 GBX', '50', '$50', false],
    // and one of the reading itself, with a field or without: "in" and a code with more joined to it is not read
    ['"in" and a code with a rate: the text\'s own reading holds no other money, and the row shows it', '$7 billion in HKD/year', '$7 billion', '$7 billion', true],
  ])('a stated limit: %s ("%s" and "%s")', (_name, amount, field, written, keeps) => {
    expect(named(written, T(amount), field)).toBe(null);
    expect(keepsEach(K(written), storedHoldingsOf({ texts: [T(amount), field] }))).toBe(keeps);
  });
  it.each([
    ['a rate on the size, a bare size in the field: the text said word for word keeps each (before, the row asked for both)', `${EURO}7 billion/year`, '7 billion', `${EURO}7 billion/year`],
    ['the same in words', 'seven billion euros/year', 'seven billion', 'seven billion euros/year'],
    ['the size short in the text and in words in the field: "billion" may stand in the plain line', `${EURO}7bn`, '7 billion', `${EURO}7 billion`],
  ])('a line that says the money passes, and the row shows it: %s', (_name, amount, field, written) => {
    const held = storedHoldingsOf({ texts: [T(amount), field] });
    expect(strayNumberOf(K(written), held)).toBe(null);
    expect(keepsEach(K(written), held)).toBe(true);
  });
});

describe('days', () => {
  it('a day written year-month-day is read as a day, and its three numbers are not three figures', () => {
    const h = numbersIn('the lantern is lit by 2027-09-30, not later');
    expect(h.days).toEqual([{ year: 2027, month: 9, day: 30 }]);
    expect(h.figures).toEqual([]);
    expect(h.months).toEqual([]);
  });
  it('a run that only looks like a day is read as figures', () => {
    expect(numbersIn('part 2027-13-30').days).toEqual([]);
    expect(valuesOf('part 2027-13-30')).toEqual([2027, 13, 30]);
  });
  it.each([
    ['a month and a day', 'the lantern is lit by June 30', { year: null, month: 6, day: 30 }],
    ['a short month and a day', 'the lantern is lit by Jun 30', { year: null, month: 6, day: 30 }],
    ['a short month with its point', 'the lantern is lit by Dec. 21', { year: null, month: 12, day: 21 }],
    ['an ordinal', 'the lantern is lit by June 30th', { year: null, month: 6, day: 30 }],
    ['an ordinal after "the"', 'the lantern is lit by June the 30th', { year: null, month: 6, day: 30 }],
    ['with its year after a comma', 'the lantern is lit by June 30, 2027', { year: 2027, month: 6, day: 30 }],
    ['with its year and no comma', 'the lantern is lit by June 30 2027', { year: 2027, month: 6, day: 30 }],
    ['the day first', 'the lantern is lit by 30 June', { year: null, month: 6, day: 30 }],
    ['the day first, with its year', 'the lantern is lit by 30 June 2027', { year: 2027, month: 6, day: 30 }],
    ['the day first, as an ordinal', 'the lantern is lit by the 30th of June', { year: null, month: 6, day: 30 }],
    ['a one-figure day', 'the lantern is lit by May 5', { year: null, month: 5, day: 5 }],
  ])('a day in words is one day, and none of its numbers is a figure: %s', (_name, line, day) => {
    const h = numbersIn(line);
    expect(h.days).toEqual([day]);
    expect(h.figures).toEqual([]);
    expect(h.months).toEqual([day.month]);
  });
  it.each([
    ['a month and a year', 'the lantern is lit in June 2026', [6], [2026]],
    ['a month and a figure too large for a day', 'the kettle sold in June 45 lanterns', [6], [45]],
    ['a month and a percent', 'the kettle grew in June 30% faster', [6], [30]],
    ['a month and the word percent', 'the kettle grew in June 30 percent faster', [6], [30]],
    ['a month and a percent sign after a space', 'the kettle grew in June 30 % faster', [6], [30]],
    ['a month and the word percent after a hyphen', 'the kettle grew in June 30-percent faster', [6], [30]],
    ['a month and a figure with its size word', 'the kettle sold in June 30 million lanterns', [6], [30]],
    ['a month and a figure with its short size', 'the kettle sold in June 30 bn lanterns', [6], [30]],
    ['a month and a figure in percentage points', 'the kettle grew in June 30 percentage points', [6], [30]],
    ['a month and a figure of times', 'the kettle boiled in June 30 times', [6], [30]],
    ['a month and a figure with thousands', 'the kettle sold in June 1,121 lanterns', [6], [1121]],
    ['a month and a figure with a decimal', 'the kettle sold in June 3.5 lanterns', [6], [3.5]],
    ['a month and a figure joined to letters', 'the kettle grew in June 30x faster', [6], [30]],
    ['a month in small letters', 'the kettle sold 30 june lanterns', [], [30]],
    ['a figure and a month apart', 'the lantern sells 30 cups by June', [6], [30]],
    ['the tail of a larger figure before a month', 'the kettle sold 1,121 June lanterns', [6], [1121]],
    ['an amount of money before a month', 'the kettle cost $30 June after June', [6], [30]],
  ])('no day: %s', (_name, line, months, values) => {
    const h = numbersIn(line);
    expect(h.days).toEqual([]);
    expect(h.months).toEqual(months);
    expect(valuesOf(line)).toEqual(values);
  });
  it.each([
    ['2027-06-30', { year: 2027, month: 6, day: 30 }],
    ['2027-6-30', null], ['June 30', null], ['2027-00-10', null], ['2027-01-32', null], [null, null], [20270630, null],
  ])('dayOf(%s)', (value, day) => {
    expect(dayOf(value)).toEqual(day);
  });
  it.each([
    ['a figure', 'the kettle holds 40 cups', true],
    ['a number in words', 'the kettle holds twelve cups', true],
    ['a month', 'the lantern is lit in June', true],
    ['a day', 'by 2027-06-30', true],
    ['a day in words', 'by June 30', true],
    ['a day of the week', 'by friday', true],
    ['a numeral that is no plain digit', 'the kettle is \u00BD full', true],
    ['none', 'the kettle boils over in the spring', false],
  ])('holdsANumber: %s', (_name, line, held) => {
    expect(holdsANumber(line)).toBe(held);
  });
});

describe('the company\'s own name is taken out before a text is read', () => {
  const NAMES = ['Zentrobe 66 Sheds, Inc.', 'Zentrobe 66 Sheds'];
  it('each way the name is written, as a whole word, wherever it stands', () => {
    expect(withoutNames('Zentrobe 66 Sheds, Inc. sells fewer sheds than Zentrobe 66 Sheds did', NAMES)).toBe(`${OWN_NAME_WORD} sells fewer sheds than ${OWN_NAME_WORD} did`);
    expect(withoutNames('NotZentrobe 66 Shedsful', NAMES)).toBe('NotZentrobe 66 Shedsful');
    expect(withoutNames('the kettle boils', NAMES)).toBe('the kettle boils');
    expect(withoutNames('the kettle boils')).toBe('the kettle boils');
    expect(withoutNames(null, NAMES)).toBe('');
  });
  it('so a figure in the name is no figure of the text', () => {
    expect(numbersIn(withoutNames('Zentrobe 66 Sheds sells fewer than 1,121 sheds', NAMES)).figures).toEqual([figure(1121)]);
  });
});

// A made-up stored test: its text, its figure, and (a date test) its day.
const FIGURE_TEST = storedHoldingsOf({ texts: ['Zentrobe reports fewer than the 1,121 sheds it sold in the half year to June 2026.', '1,121 sheds'] });
const DAY_TEST = storedHoldingsOf({ texts: ['Zentrobe has not opened its Harrowgate yard by 2027-06-30.'], day: '2027-06-30' });
const DAY_IN_WORDS_TEST = storedHoldingsOf({ texts: ['Zentrobe has not opened its Harrowgate yard by June 30, 2027.'], day: '2027-06-30' });
const PRICE_TEST = storedHoldingsOf({ texts: ['Zentrobe\'s shares fall 20% from the latest close.'], day: '2026-12-21', percent: 20 });
const NO_NUMBER_TEST = storedHoldingsOf({ texts: ['Zentrobe stops selling sheds to builders.'] });
// the day of the month is also the test's own bar: two numbers, one a day and one a figure
const BAR_AND_DAY_TEST = storedHoldingsOf({ texts: ['Zentrobe sells fewer than 30 sheds by June 30.', '30 sheds'] });
// one day of the month in two years
const TWO_YEARS_TEST = storedHoldingsOf({ texts: ['Zentrobe has fewer yards by June 30, 2027 than by June 30, 2026.'] });
// what a stored line's holdings are made of: the lists the two rules read, and no other (LP-7)
const NONE = { figures: [], figuresAgain: [], days: [], months: [], words: [], wordFigures: [], weekdays: [], glyphFigures: [], glyphsAgain: [] };

describe('what a stored test holds', () => {
  it('its figures, its months, its numbers in words, and its own day', () => {
    expect(FIGURE_TEST).toEqual({ ...NONE, figures: [figure(1121), figure(2026, '', true)], months: [6], words: ['half'], wordFigures: [mark('half')] });
    expect(DAY_TEST).toEqual({ ...NONE, days: [{ year: 2027, month: 6, day: 30 }] });
    expect(PRICE_TEST).toEqual({ ...NONE, figures: [figure(20, '|%')], days: [{ year: 2026, month: 12, day: 21 }] });
    expect(NO_NUMBER_TEST).toEqual(NONE);
  });
  it('a day the text writes in words and the test\'s own day are one day; its year is no figure', () => {
    expect(DAY_IN_WORDS_TEST).toEqual({ ...NONE, days: [{ year: 2027, month: 6, day: 30 }], months: [6] });
  });
  it('a day written with no year and the test\'s own day are one day, and it keeps the year (LJ-8)', () => {
    expect(storedHoldingsOf({ texts: ['the yard opens by June 30.'], day: '2027-06-30' }).days).toEqual([{ year: 2027, month: 6, day: 30 }]);
    expect(storedHoldingsOf({ texts: ['the yard opens by June 30, 2027.', 'by June 30'] }).days).toEqual([{ year: 2027, month: 6, day: 30 }]);
    // the same day written twice is one day
    expect(storedHoldingsOf({ texts: ['the yard opens by June 30, not after June 30.'] }).days).toEqual([{ year: null, month: 6, day: 30 }]);
  });
  it('one day of the month in two years is two days; another day is another day (LJ-8)', () => {
    expect(TWO_YEARS_TEST).toEqual({ ...NONE, days: [{ year: 2027, month: 6, day: 30 }, { year: 2026, month: 6, day: 30 }], months: [6] });
    expect(storedHoldingsOf({ texts: ['the yard opens by June 30.'], day: '2026-12-31' }).days).toEqual([{ year: null, month: 6, day: 30 }, { year: 2026, month: 12, day: 31 }]);
    // a day with no year stands for one of them, not for a third
    expect(storedHoldingsOf({ texts: ['by June 30, 2027 than by June 30, 2026.', 'June 30'] }).days).toEqual([{ year: 2027, month: 6, day: 30 }, { year: 2026, month: 6, day: 30 }]);
  });
  it('a figure the text writes twice is held twice; the figure field adds only what the text does not hold', () => {
    expect(storedHoldingsOf({ texts: ['fewer than 30 sheds in 30 yards', '30 sheds'] }).figures).toEqual([figure(30), figure(30)]);
    expect(storedHoldingsOf({ texts: ['fewer sheds than before', '1,121 sheds'] }).figures).toEqual([figure(1121)]);
    expect(BAR_AND_DAY_TEST).toEqual({ ...NONE, figures: [figure(30)], days: [{ year: null, month: 6, day: 30 }], months: [6] });
  });
  it('ONE NUMBER SPELLED TWO WAYS in the text and the figure field is held once (LG-3): a size word and its short form', () => {
    expect(storedHoldingsOf({ texts: ['sales below $1.2 billion', '$1.2bn'] })).toEqual({ ...NONE, figures: [figure(1.2, '|BN')], words: ['billion'] });
    expect(storedHoldingsOf({ texts: ['sales below $1.2bn', '$1.2 billion'] })).toEqual({ ...NONE, figures: [figure(1.2, '|BN')], words: ['billion'] });
    expect(storedHoldingsOf({ texts: ['growth under 19 percent', '19%'] }).figures).toEqual([figure(19, '|%')]);
  });
  it('A NUMBER OF THE TEXT SAID AGAIN in another reading by the figure field is ONE number (LG-3\'s second input, LY-5): the row asks for it as the text writes it, the refusal allows either reading', () => {
    const percentAndBare = storedHoldingsOf({ texts: ['growth under 19%', '19'] });
    expect(percentAndBare.figures).toEqual([figure(19, '|%')]);
    expect(percentAndBare.figuresAgain).toEqual([figure(19)]);
    // the text is unsure of its first figure, the field is not
    const unsureAndSure = storedHoldingsOf({ texts: ['between 2000 and 2050 euros', '2000 euros'] });
    expect(unsureAndSure.figures).toEqual([figure(2000, '', false, { maybe: true, money: EURO }), money(2050, EURO)]);
    expect(unsureAndSure.figuresAgain).toEqual([money(2000, EURO)]);
    // but not bare, where the text gives it euros (the exam owner's answer to MF-3)
    expect(storedHoldingsOf({ texts: ['between 2000 and 2050 euros', '2000'] })).toEqual({ ...NONE, figures: unsureAndSure.figures });
    expect(storedHoldingsOf({ texts: ['$1.2 or $1.5 billion', '$1.2 billion'] }).figuresAgain).toEqual([figure(1.2, '|BN')]);
    // SAID AGAIN means the field's reading holds nothing the text's does not (MB-2): with other money, or with another
    // unit, it is a number the text does not hold, and the row asks for it too
    expect(storedHoldingsOf({ texts: ['sales stay below 1.2 billion', `${EURO}1.2 billion`] })).toEqual({ ...NONE, figures: [figure(1.2, '|BN'), money(1.2, EURO, '|BN')], words: ['billion'] });
    expect(storedHoldingsOf({ texts: ['growth below 5%', '$5 billion'] })).toEqual({ ...NONE, figures: [figure(5, '|%'), figure(5, '|BN')], words: ['billion'] });
    expect(storedHoldingsOf({ texts: ['growth under 19%', '19 bps'] })).toEqual({ ...NONE, figures: [figure(19, '|%'), figure(19, '|BP')] });
    // the text's money and no unit of its own: said again
    expect(storedHoldingsOf({ texts: [`sales below ${EURO}1.2 billion`, `${EURO}1.2`] })).toEqual({ ...NONE, figures: [money(1.2, EURO, '|BN')], figuresAgain: [money(1.2, EURO)], words: ['billion'] });
    // what is joined to its front is part of the number (MC-4): a "3" is no "Q3" said again
    expect(storedHoldingsOf({ texts: ['fewer sheds in Q3', '3'] })).toEqual({ ...NONE, figures: [figure(3, 'q|'), figure(3)] });
    // a number the text does not hold at all is another figure, as before: the row asks for it too
    expect(storedHoldingsOf({ texts: ['growth under 19%', '19 and 21'] })).toEqual({ ...NONE, figures: [figure(19, '|%'), figure(21)], figuresAgain: [figure(19)] });
    // a figure the text holds in both readings is held in both, and the field adds nothing
    expect(storedHoldingsOf({ texts: ['under 19% of 19 yards', '19'] })).toEqual({ ...NONE, figures: [figure(19, '|%'), figure(19)] });
    // said again in the same reading: nothing is added anywhere
    expect(storedHoldingsOf({ texts: ['growth under 19%', '19 percent'] })).toEqual({ ...NONE, figures: [figure(19, '|%')] });
  });
  it('a word, a day of the week or another numeral the text writes twice is held twice; the figure field adds only what the text does not hold', () => {
    expect(storedHoldingsOf({ texts: ['fewer sheds', 'two sheds'] }).wordFigures).toEqual([mark('two')]);
    expect(storedHoldingsOf({ texts: ['on Friday and on Friday', 'by Friday'] }).weekdays).toEqual(['friday', 'friday']);
    expect(storedHoldingsOf({ texts: [`${HALF_SIGN} of ${HALF_SIGN}`, HALF_SIGN] }).glyphFigures).toEqual([mark(HALF_SIGN), mark(HALF_SIGN)]);
    // and each with what is written against it: the field adds one only when the text holds none written the same way
    expect(storedHoldingsOf({ texts: ['fewer than two sheds in two months', 'two sheds'] }).wordFigures).toEqual([mark('two'), mark('two')]);
    // a word or a numeral of the text that the field says again BARE is that one, said again
    expect(storedHoldingsOf({ texts: ['grows by two percent', 'two'] }).wordFigures).toEqual([mark('two', { unit: '%' })]);
    const halves = storedHoldingsOf({ texts: [`${HALF_SIGN} percent of ${HALF_SIGN} percent`, HALF_SIGN] });
    expect(halves.glyphFigures).toEqual([mark(HALF_SIGN, { unit: '%' }), mark(HALF_SIGN, { unit: '%' })]);
    expect(halves.glyphsAgain).toEqual([mark(HALF_SIGN)]);
    // said again WITH A UNIT OF ITS OWN it holds something the text does not: the row asks for it too (MB-2)
    expect(storedHoldingsOf({ texts: ['fewer than two sheds', 'two percent'] }).wordFigures).toEqual([mark('two'), mark('two', { unit: '%' })]);
    const fuller = storedHoldingsOf({ texts: [`${HALF_SIGN} of ${HALF_SIGN}`, `${HALF_SIGN} percent`] });
    expect(fuller.glyphFigures).toEqual([mark(HALF_SIGN), mark(HALF_SIGN), mark(HALF_SIGN, { unit: '%' })]);
    expect(fuller.glyphsAgain).toEqual([]);
    // what is joined to its front is part of a number in words too (MC-4)
    expect(storedHoldingsOf({ texts: ['sells ~half of them', 'half'] }).wordFigures).toEqual([mark('half', { before: '~' }), mark('half')]);
    // one the text does not hold is added, as before
    expect(storedHoldingsOf({ texts: ['fewer than two sheds', 'three percent'] }).wordFigures).toEqual([mark('two'), mark('three', { unit: '%' })]);
  });
  it('a percent the text does not state is held all the same, and a day that is no day is not', () => {
    expect(storedHoldingsOf({ texts: ['the shares fall'], percent: 15, day: 'soon' })).toEqual({ ...NONE, figures: [figure(15, '|%')] });
  });
  it('nothing at all', () => {
    expect(storedHoldingsOf()).toEqual(NONE);
    expect(storedHoldingsOf({ texts: [null, undefined] })).toEqual(NONE);
  });
});

describe('THE REFUSAL\'S RULE: a number or a day only when the stored line holds it', () => {
  it.each([
    ['no number at all', 'the kettle boils more slowly than before', FIGURE_TEST],
    ['a figure the stored test holds', 'the kettle holds fewer than 1,121 cups', FIGURE_TEST],
    ['the same value in another spelling', 'the kettle holds fewer than 1121.0 cups', FIGURE_TEST],
    ['a stored 1.90 and a written $1.90', 'the kettle costs $1.90', storedHoldingsOf({ texts: ['the lantern costs 1.90'] })],
    ['a stored percent, written as a percent', 'the kettle is 19% full', storedHoldingsOf({ texts: ['the lantern is 19% lit'] })],
    ['a stored percent, written with the word', 'the kettle is 19 percent full', storedHoldingsOf({ texts: ['the lantern is 19% lit'] })],
    ['a stored percent, written with a space before the sign', 'the kettle is 19 % full', storedHoldingsOf({ texts: ['the lantern is 19% lit'] })],
    ['a stored "19-percent", written with the sign', 'the kettle is 19% full', storedHoldingsOf({ texts: ['a 19-percent lantern'] })],
    ['a stored size word, written short', 'the kettle cost $1.2bn', storedHoldingsOf({ texts: ['the lantern cost $1.2 billion'] })],
    ['a stored size word, written the same', 'the kettle cost 1.2 billion', storedHoldingsOf({ texts: ['the lantern cost $1.2 billion'] })],
    ['a stored trillion, written short', 'the kettle cost 1.2tn', storedHoldingsOf({ texts: ['the lantern cost $1.2 trillion'] })],
    ['a stored minus, written as a minus', 'the kettle slows to below -5%', storedHoldingsOf({ texts: ['the lantern dims below -5%'] })],
    ['a stored minus, written with the word', 'the kettle slows to below minus 5%', storedHoldingsOf({ texts: ['the lantern dims below -5%'] })],
    ['two stored percents, written with one sign between them', 'the kettle is between 10 and 12% full', storedHoldingsOf({ texts: ['the lantern is between 10% and 12% lit'] })],
    ['a stored figure with letters before it, written the same', 'the Q3 kettle', storedHoldingsOf({ texts: ['the Q3 lantern'] })],
    ['a stored month, named with a capital', 'the lantern is lit by June', FIGURE_TEST],
    ['a stored month in its short form', 'the lantern is lit by Jun', FIGURE_TEST],
    ['a stored month with its stored year', 'the lantern is lit by June 2026', FIGURE_TEST],
    ['a stored number in words', 'the kettle is half full', FIGURE_TEST],
    ['a stored number in words, with a capital', 'Half the kettle is full', FIGURE_TEST],
    ['the stored day, written as a month and a day', 'the lantern is not lit by June 30', DAY_TEST],
    ['the stored day, written the day first', 'the lantern is not lit by 30 June', DAY_TEST],
    ['the stored day, written with its year', 'the lantern is not lit by June 30, 2027', DAY_TEST],
    ['the stored day, written year-month-day', 'the lantern is not lit by 2027-06-30', DAY_TEST],
    ['the stored day\'s year alone', 'the lantern is not lit in 2027', DAY_TEST],
    ['the stored day\'s month alone', 'the lantern is not lit by June', DAY_TEST],
    ['the stored day\'s month and year', 'the lantern is not lit by June 2027', DAY_TEST],
    ['a day the stored text writes in words', 'the lantern is not lit by June 30', DAY_IN_WORDS_TEST],
    ['the bar and the day, each as itself', 'fewer than 30 kettles by June 30', BAR_AND_DAY_TEST],
    ['a stored day of the week', 'the kettle boils by friday', storedHoldingsOf({ texts: ['the lantern is lit by Friday'] })],
    ['a stored numeral that is no plain digit', 'the kettle is \u00BD full', storedHoldingsOf({ texts: ['the lantern is \u00BD spent'] })],
    // the review of 28 Dec 2026, LJ: the same number in another spelling the code knows
    ['a stored "2 pp", written as percentage points (LJ-1)', 'the kettle falls by more than 2 percentage points', stored('the share falls by more than 2 pp')],
    ['a stored "$3 M", written short (LJ-1)', 'the kettle brings in below $3mn', stored('sales below $3 M')],
    ['a stored size word joined to its figure, written apart (LJ-3)', 'the kettle brings in below $1.2 billion', stored('sales below $1.2billion')],
    ['a stored times sign, written with an x (LJ-4)', 'the kettle debt passes 3x its sales', stored(`debt passes 3${TIMES} its sales`)],
    ['a stored times sign, written with the word (LJ-4)', 'the kettle debt passes 3 times its sales', stored(`debt passes 3${TIMES} its sales`)],
    ['two stored figures that may share a sign, written the same way (LJ-5)', 'the kettle sells 30 or 12% fewer', stored('fewer than 30 or 12% fewer sheds')],
    ['a stored ".5%", written with its nought (LJ-6)', 'the kettle slows to below 0.5%', stored('growth falls below .5%')],
    ['stored cents, written with the cent sign (LJ-7)', `the kettle costs under 50${CENT}`, stored('the price falls below 50 cents')],
    ['stored euros, written with the word (LJ-7)', 'the kettle costs under 50 euros', stored(`the price falls below ${EURO}50`)],
    ['a stored unit the code does not know, written the same', 'the kettle weighs under 5 kg', stored('the load falls below 5kg')],    ['the verb may and the word march pass', 'the lanterns may march past', NO_NUMBER_TEST],
    ['one, an ordinal, a plural: not on the list', 'one kettle, the third, among millions', NO_NUMBER_TEST],
  ])('passes: %s', (_name, line, stored) => {
    expect(strayNumberOf(line, stored)).toBeNull();
  });
  it.each([
    ['a figure the stored test does not hold', 'the kettle holds 40 cups', FIGURE_TEST, 'digit', '40'],
    ['a figure where the stored test holds none', 'the kettle holds 3 cups', NO_NUMBER_TEST, 'digit', '3'],
    ['a percent', 'the kettle is 5% full', FIGURE_TEST, 'digit', '5'],
    ['an amount of money', 'the kettle costs $7', FIGURE_TEST, 'digit', '7'],
    ['a figure joined to a letter', 'the Q3 kettle', NO_NUMBER_TEST, 'digit', '3'],
    // a day's numbers answer for no figure: the day of the month, the month's number, the year
    ['the stored day\'s day of the month, as a percent', 'the kettle boils 30% more slowly than before', DAY_TEST, 'digit', '30'],
    ['the stored day\'s day of the month, as an amount', 'the kettle costs $30 more', DAY_TEST, 'digit', '30'],
    ['the stored day\'s day of the month, as a count', 'the lantern sells 30 cups by June', DAY_TEST, 'digit', '30'],
    ['the stored day\'s month number, as a count', 'the kettle sells 6 lanterns', DAY_TEST, 'digit', '6'],
    ['the stored day\'s year, as a percent', 'the kettle is 2027% full', DAY_TEST, 'digit', '2027'],
    ['the stored day\'s year, with a comma', 'the kettle holds 2,027 cups', DAY_TEST, 'digit', '2027'],
    ['a day\'s number in the stored words, as a count', 'the kettle sells 30 lanterns', DAY_IN_WORDS_TEST, 'digit', '30'],
    // what is joined to a figure: a plain line joins nothing the stored figure does not
    ['a percent sign the stored figure has not', 'the kettle is 1,121% full', FIGURE_TEST, 'digit', '1121'],
    ['letters the stored figure has not', 'the kettle cost 1,121bn', FIGURE_TEST, 'digit', '1121'],
    ['other letters than the stored figure\'s', 'the kettle cost 1.2m', storedHoldingsOf({ texts: ['the lantern cost 1.2bn'] }), 'digit', '1.2'],
    // A FIGURE IS ITS VALUE, ITS SIGN AND ITS UNIT (the review of 28 Dec 2026, LG-1, LG-2, LG-5): a plain line may not
    // add one to a stored figure, take one off it, or turn it into another
    ['a percent sign after a space, where the stored figure has none', 'the kettle sells 19 % fewer lanterns', storedHoldingsOf({ texts: ['fewer than 19 sheds', '19 sheds'] }), 'digit', '19'],
    ['the word percent after a hyphen, where the stored figure has none', 'the kettle sells 19-percent fewer lanterns', storedHoldingsOf({ texts: ['fewer than 19 sheds'] }), 'digit', '19'],
    ['the word percent after two spaces, where the stored figure has none', 'the kettle sells 19  percent fewer lanterns', storedHoldingsOf({ texts: ['fewer than 19 sheds'] }), 'digit', '19'],
    ['a stored percent, written bare', 'the kettle falls by 19', storedHoldingsOf({ texts: ['the lantern is 19% lit'] }), 'digit', '19'],
    ['a stored "19-percent", written bare', 'the kettle falls by 19', storedHoldingsOf({ texts: ['a 19-percent lantern'] }), 'digit', '19'],
    ['a stored "19 %", written bare', 'the kettle falls by 19', storedHoldingsOf({ texts: ['the lantern is 19 % lit'] }), 'digit', '19'],
    ['a stored size, written bare', 'the kettle brings in below $1.2', storedHoldingsOf({ texts: ['the lantern cost $1.2bn'] }), 'digit', '1.2'],
    ['a stored size word after a space, written bare', 'the kettle brings in below $1.2', storedHoldingsOf({ texts: ['the lantern cost $1.2 bn'] }), 'digit', '1.2'],
    ['a stored trillion, written bare', 'the kettle brings in below $1.2', storedHoldingsOf({ texts: ['the lantern cost $1.2 trillion'] }), 'digit', '1.2'],
    ['a stored billion, written as a trillion', 'the kettle cost 1.2 trillion', storedHoldingsOf({ texts: ['the lantern cost $1.2 billion'] }), 'digit', '1.2'],
    ['a stored figure with letters before it, written bare', 'the kettle sells 3 lanterns', storedHoldingsOf({ texts: ['fewer sheds in Q3', 'Q3 sheds'] }), 'digit', '3'],
    ['a stored ordinal, written bare', 'the kettle sells 30 lanterns', storedHoldingsOf({ texts: ['the 30th shed'] }), 'digit', '30'],
    ['a stored minus, written with no minus', 'the kettle slows to below 5%', storedHoldingsOf({ texts: ['the lantern dims below -5%'] }), 'digit', '5'],
    ['a minus the stored figure has not', 'the kettle slows to below -5%', storedHoldingsOf({ texts: ['the lantern dims below 5%'] }), 'digit', '-5'],
    ['the word minus the stored figure has not', 'the kettle slows to minus 5%', storedHoldingsOf({ texts: ['the lantern dims below 5%'] }), 'digit', '-5'],
    ['a stored short size, written with the size word the stored text does not hold', 'the kettle cost 1.2 billion', storedHoldingsOf({ texts: ['the lantern cost $1.2bn'] }), 'written_out', 'billion'],
    ['a size word on its own, where the stored one is a figure\'s size', 'the kettle cost a million', storedHoldingsOf({ texts: ['the lantern cost $1.2 billion'] }), 'written_out', 'million'],
    ['a numeral that is no plain digit', 'the kettle is \u00BD as loud as before', NO_NUMBER_TEST, 'digit', '\u00BD'],
    ['a digit of another script', 'the kettle holds \uFF13 cups', FIGURE_TEST, 'digit', '\uFF13'],
    ['a raised figure', 'the kettle covers more m\u00B2', NO_NUMBER_TEST, 'digit', '\u00B2'],
    // NOTHING WRITTEN AGAINST A FIGURE IS LEFT UNREAD (the review of 28 Dec 2026, LJ-1 to LJ-7)
    ['a "pp" after a space, where the stored figure has none (LJ-1)', 'the kettle sells 20 pp fewer lanterns', stored('fewer than 20 sheds', '20 sheds'), 'digit', '20'],
    ['a "bp" after a space, where the stored figure has none (LJ-1)', 'the kettle sells 20 bp fewer lanterns', stored('fewer than 20 sheds', '20 sheds'), 'digit', '20'],
    ['a stored "2 pp", written bare (LJ-1)', 'the kettle falls by more than 2', stored('the share falls by more than 2 pp'), 'digit', '2'],
    ['a stored "$3 mm", written bare (LJ-1)', 'the kettle brings in below $3', stored('sales below $3 mm'), 'digit', '3'],
    ['a stored "$3 M", written bare (LJ-1)', 'the kettle brings in below $3', stored('sales below $3 M'), 'digit', '3'],
    ['a size word joined to its figure, where the stored text holds only the short size (LJ-3)', 'the kettle brings in below $1.2billion', stored('sales below $1.2bn', '$1.2bn'), 'written_out', 'billion'],
    ['a stored times sign, written bare (LJ-4)', 'the kettle debt passes 3 of its sales', stored(`debt passes 3${TIMES} its sales`), 'digit', '3'],
    ['a percent on a figure that only MAY share one (LJ-5)', 'the kettle sells 30% fewer or 12% fewer', stored('fewer than 30 or 12% fewer sheds'), 'digit', '30'],
    ['a percent on a stored amount of money (LJ-5)', 'the kettle goes under 40% or 10% lower', stored('trades under $40 or 10% lower'), 'digit', '40'],
    ['a size on a figure that only MAY share one (LJ-5)', 'the kettle sells fewer than 500 million and 2 million', stored('fewer than 500 and 2 million sheds'), 'digit', '500'],
    ['a stored ".5%", written as 5% (LJ-6)', 'the kettle slows to below 5%', stored('growth falls below .5%'), 'digit', '5'],
    ['stored cents, written as dollars (LJ-7)', 'the kettle costs under $50', stored('the price falls below 50 cents'), 'digit', '50'],
    ['stored dollars, written as cents (LJ-7)', `the kettle costs under 50${CENT}`, stored('the price falls below $50'), 'digit', '50'],
    ['stored dollars, written as euros (LJ-7)', `the kettle costs under ${EURO}50`, stored('the price falls below $50'), 'digit', '50'],
    ['stored euros, written as dollars (LJ-7)', 'the kettle costs under $50', stored(`the price falls below ${EURO}50`), 'digit', '50'],
    ['stored euros, written bare (LJ-7)', 'the kettle costs under 50', stored(`the price falls below ${EURO}50`), 'digit', '50'],
    ['a stored unit the code does not know, written bare', 'the kettle weighs under 5', stored('the load falls below 5 kg'), 'digit', '5'],
    ['a stored unit the code does not know, written as another', 'the kettle weighs under 5 lb', stored('the load falls below 5 kg'), 'digit', '5'],
    ['a unit the code does not know, where the stored figure has none', 'the kettle sells 20 mio lanterns', stored('fewer than 20 sheds'), 'digit', '20'],
    ['the stored day in a year the stored text does not write (LJ-8)', 'the kettle count shrinks by June 30, 2028', TWO_YEARS_TEST, 'day', 'June 30'],    ['a day the stored test does not hold', 'the lantern is lit by 2027-07-30', DAY_TEST, 'day', 'July 30'],
    ['another day of the stored month', 'the lantern is not lit by June 29', DAY_TEST, 'day', 'June 29'],
    ['the stored day in another year', 'the lantern is not lit by June 30, 2028', DAY_TEST, 'day', 'June 30'],
    ['a year on a day the stored text writes with none', 'the lantern is lit by June 30, 2027', BAR_AND_DAY_TEST, 'day', 'June 30'],
    ['a day where the stored test holds only the month', 'the lantern is lit by June 30', FIGURE_TEST, 'day', 'June 30'],
    ['a month the stored test does not hold', 'the lantern is lit by March', FIGURE_TEST, 'month', 'March'],
    ['a month in its short form', 'the lantern is lit by Sept', FIGURE_TEST, 'month', 'September'],
    ['a month, where the stored day is in another', 'the lantern is not lit by July', DAY_TEST, 'month', 'July'],
    ['a number in words', 'the kettle holds twelve cups', FIGURE_TEST, 'written_out', 'twelve'],
    ['a number in words with a capital', 'Twice the kettle boiled', FIGURE_TEST, 'written_out', 'twice'],
    ['a number in words where the stored test holds a figure of the same size', 'the kettle holds twenty cups', PRICE_TEST, 'written_out', 'twenty'],
    ['a day of the week', 'the kettle stops boiling by friday', NO_NUMBER_TEST, 'weekday', 'friday'],
    ['a day of the week with a capital', 'the kettle stops boiling by Friday', FIGURE_TEST, 'weekday', 'friday'],
    ['a day of the week with a plural s', 'the kettle boils less on fridays', NO_NUMBER_TEST, 'weekday', 'friday'],
    ['another day of the week than the stored one', 'the kettle boils by monday', storedHoldingsOf({ texts: ['the lantern is lit by Friday'] }), 'weekday', 'monday'],
  ])('refused: %s', (_name, line, stored, category, what) => {
    expect(strayNumberOf(line, stored)).toEqual({ category, what });
  });
  it('a figure is named first, then a day, a month, a number in words, a day of the week', () => {
    expect(strayNumberOf('on friday, by March 3, the twelve kettles hold 9 cups', NO_NUMBER_TEST).category).toBe('digit');
    expect(strayNumberOf('on friday, by March 3, the twelve kettles boil', NO_NUMBER_TEST).category).toBe('day');
    expect(strayNumberOf('on friday, by March, the twelve kettles boil', NO_NUMBER_TEST).category).toBe('month');
    expect(strayNumberOf('on friday the twelve kettles boil', NO_NUMBER_TEST).category).toBe('written_out');
    expect(strayNumberOf('on friday the kettles boil', NO_NUMBER_TEST).category).toBe('weekday');
  });
});

// THIRTEEN TO NINETEEN (the exam owner's ruling of 28 Dec 2026, point 3): the seven words were an omission of the list,
// so a line that wrote one passed where "twelve" was refused
describe('THIRTEEN TO NINETEEN: refused unless the stored text holds the same word, and asked for when it does (the ruling, point 3)', () => {
  const TEENS = ['thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  it.each(TEENS)('"%s"', (word) => {
    const line = `the kettle sells fewer than ${word} lanterns`;
    const digits = 13 + TEENS.indexOf(word);
    const other = TEENS[(TEENS.indexOf(word) + 1) % TEENS.length];
    // refused: against another number, against no number, against another of the seven
    expect(strayNumberOf(line, stored('sells fewer than 12 sheds'))).toEqual({ category: 'written_out', what: word });
    expect(strayNumberOf(line, NO_NUMBER_TEST)).toEqual({ category: 'written_out', what: word });
    expect(strayNumberOf(line, stored(`sells fewer than ${other} sheds`))).toEqual({ category: 'written_out', what: word });
    // against the same number in digits too: the go asks for the same WORD, as for "twelve" and 12
    expect(strayNumberOf(line, stored(`sells fewer than ${digits} sheds`))).toEqual({ category: 'written_out', what: word });
    // the other direction: the stored text holds the word, so the line may, and the row asks for it
    const held = stored(`sells fewer than ${word} sheds`);
    expect(strayNumberOf(line, held)).toBe(null);
    expect(keepsEach(line, held)).toBe(true);
    expect(strayNumberOf('the kettle sells fewer lanterns', held)).toBe(null);
    expect(keepsEach('the kettle sells fewer lanterns', held)).toBe(false);
    expect(holdsANumber(line)).toBe(true);
  });
  it.each([
    ['with a percent: kept with it', 'grows by fifteen percent', 'the kettle grows by fifteen percent', null, true],
    ['with a percent: not kept without it', 'grows by fifteen percent', 'the kettle grows by fifteen', null, false],
    ['with a size', 'sells below fifteen million sheds', 'the kettle sells below fifteen million lanterns', null, true],
    ['joined to another word by a hyphen', 'an eighteen-month wait', 'the kettle keeps an eighteen-month wait', null, true],
    ['the word alone is another number than the joined one', 'an eighteen-month wait', 'the kettle waits eighteen lanterns', null, false],
    ['with a capital', 'Sixteen sheds close', 'the kettle closes sixteen lanterns', null, true],
  ])('read as every other word of the list is: %s', (_name, storedText, line, named, keeps) => {
    const held = stored(storedText);
    expect(strayNumberOf(line, held)?.category ?? null).toBe(named);
    expect(keepsEach(line, held)).toBe(keeps);
  });
  it('"one", "third" and the other fraction words stay off the list, by the same ruling', () => {
    for (const word of ['one', 'once', 'third', 'quarter', 'fifth', 'thirteenth', 'nineteenth']) expect(NUMBER_WORDS, word).not.toContain(word);
  });
});

describe('THE ROW\'S RULE: the plain clause drops no number and no day of the stored test', () => {
  it.each([
    ['the stored test holds none', 'the kettle boils more slowly than before', NO_NUMBER_TEST],
    ['the stored test holds none, and the clause holds none', 'the lanterns go out', NO_NUMBER_TEST],
    ['every figure, month and word is kept', 'fewer than 1,121 kettles in the half year to June 2026', FIGURE_TEST],
    ['by value, not spelling: 1121.0 for 1,121', 'fewer than 1121.0 kettles in the half year to Jun 2026', FIGURE_TEST],
    ['a stored 1.90 and a written $1.90', 'the kettle costs $1.90', storedHoldingsOf({ texts: ['the lantern costs 1.90'] })],
    ['a stored $1.90 and a written 1.90', 'the kettle costs 1.90', storedHoldingsOf({ texts: ['the lantern costs $1.90'] })],
    ['a stored percent sign and the word percent', 'the kettle is 19 percent full', storedHoldingsOf({ texts: ['the lantern is 19% lit'] })],
    ['the stored day written as a month and a day, with no year', 'the lantern is not lit by June 30', DAY_TEST],
    ['the stored day written as a short month and a day', 'the lantern is not lit by Jun 30', DAY_TEST],
    ['the stored day written the day first', 'the lantern is not lit by 30 June', DAY_TEST],
    ['the stored day written with its year', 'the lantern is not lit by June 30, 2027', DAY_TEST],
    ['the stored day written year-month-day', 'the lantern is not lit by 2027-06-30', DAY_TEST],
    ['a day the stored text writes in words with its year, written as a month and a day', 'the lantern is not lit by June 30', DAY_IN_WORDS_TEST],
    ['a day the stored text writes in words, written year-month-day', 'the lantern is not lit by 2027-06-30', DAY_IN_WORDS_TEST],
    ['the bar and the day, each kept', 'fewer than 30 kettles by June 30', BAR_AND_DAY_TEST],
    ['a figure the stored text writes twice, kept twice', 'fewer than 30 kettles in 30 huts', storedHoldingsOf({ texts: ['fewer than 30 sheds in 30 yards'] })],
    ['a price test: its percent and its close day', 'the kettle falls 20% from its Dec 21 mark', PRICE_TEST],
    ['a stored day of the week', 'the kettle boils by friday', storedHoldingsOf({ texts: ['the lantern is lit by Friday'] })],
    // by value, not spelling: the same unit however it is spelled
    ['a stored "19-percent" and a written 19%', 'the kettle is 19% full', storedHoldingsOf({ texts: ['a 19-percent lantern'] })],
    ['a stored 19% and a written "19 %"', 'the kettle is 19 % full', storedHoldingsOf({ texts: ['the lantern is 19% lit'] })],
    ['a stored size word and its short form', 'the kettle cost $1.2bn', storedHoldingsOf({ texts: ['the lantern cost $1.2 billion'] })],
    ['a stored short size and the size word', 'the kettle cost 1.2 billion', storedHoldingsOf({ texts: ['the lantern cost $1.2bn'] })],
    ['a size word in the text and its short form in the figure field, written either way (LG-3)', 'the kettle cost $1.2bn', storedHoldingsOf({ texts: ['the lantern cost $1.2 billion', '$1.2bn'] })],
    ['the same, written with the size word', 'the kettle cost 1.2 billion', storedHoldingsOf({ texts: ['the lantern cost $1.2 billion', '$1.2bn'] })],
    ['two stored figures with one size word each', 'the kettle cost 1.2bn to 1.5bn', storedHoldingsOf({ texts: ['from $1.2 billion to $1.5 billion'] })],
    ['a stored trillion', 'the kettle cost 1.2 trillion', storedHoldingsOf({ texts: ['the lantern cost $1.2tn'] })],
    ['a stored minus, kept', 'the kettle slows to below minus 5%', storedHoldingsOf({ texts: ['the lantern dims below -5%'] })],
    ['two stored percents, written with one sign between them (LG-7)', 'the kettle is between 10 and 12% full', storedHoldingsOf({ texts: ['the lantern is between 10% and 12% lit'] })],
    ['two stored percents that share one sign, written with two', 'the kettle is between 10% and 12% full', storedHoldingsOf({ texts: ['the lantern is between 10 and 12% lit'] })],
    ['a word the stored text writes twice, kept twice (LG-4)', 'fewer than two kettles in two huts', storedHoldingsOf({ texts: ['fewer than two sheds in two months'] })],
    // the review of 28 Dec 2026, LJ
    ['a stored "2 pp", written as percentage points (LJ-1)', 'the kettle falls by more than 2 percentage points', stored('the share falls by more than 2 pp')],
    ['a stored times sign, written with an x (LJ-4)', 'the kettle debt passes 3x its sales', stored(`debt passes 3${TIMES} its sales`)],
    ['two stored figures that may share a sign, written the same way (LJ-5)', 'the kettle sells 30 or 12% fewer', stored('fewer than 30 or 12% fewer sheds')],
    ['a stored ".5%", written with its nought (LJ-6)', 'the kettle slows to below 0.5%', stored('growth falls below .5%')],
    ['stored cents, written with the cent sign (LJ-7)', `the kettle costs under 50${CENT}`, stored('the price falls below 50 cents')],
    ['one day of the month in two years, each written with its year (LJ-8)', 'fewer kettles by June 30, 2027 than by June 30, 2026', TWO_YEARS_TEST],
    ['the same, written year-month-day', 'fewer kettles by 2027-06-30 than by 2026-06-30', TWO_YEARS_TEST],
    ['the same, one written with its year and one with none', 'fewer kettles by June 30 than by June 30, 2026', TWO_YEARS_TEST],
    ['the same, both written with no year', 'fewer kettles by June 30 than by the June 30 before', TWO_YEARS_TEST],    ['the stored day written with "the"', 'the lantern is not lit by June the 30th', DAY_TEST],
  ])('keeps each: %s', (_name, line, stored) => {
    expect(keepsEach(line, stored)).toBe(true);
  });
  it.each([
    ['no number, where the stored test holds some', 'the kettle boils more slowly than before', FIGURE_TEST],
    ['one figure of two is left out', 'fewer than 1,121 kettles in the half year to June', FIGURE_TEST],
    ['the month is left out', 'fewer than 1,121 kettles in the half year of 2026', FIGURE_TEST],
    ['the number in words is left out', 'fewer than 1,121 kettles in the year to June 2026', FIGURE_TEST],
    ['the day is left out', 'the lantern is not lit in time', DAY_TEST],
    ['the day\'s month alone', 'the lantern is not lit by June', DAY_TEST],
    ['the day of the month alone', 'the lantern is not lit by the 30th', DAY_TEST],
    ['the day\'s month here and its number there are no day', 'the lantern sells 30 cups by June', DAY_TEST],
    ['the day\'s number as a percent, beside its month', 'the lantern is 30% lit in June', DAY_TEST],
    ['another day of the same month', 'the lantern is not lit by June 29', DAY_TEST],
    ['the same day of another month', 'the lantern is not lit by July 30', DAY_TEST],
    ['the stored day in another year', 'the lantern is not lit by June 30, 2028', DAY_TEST],
    // the day's 30 does not answer for the bar's 30
    ['the bar is left out and the day kept', 'fewer kettles by June 30', BAR_AND_DAY_TEST],
    ['the day is left out and the bar kept', 'fewer than 30 kettles by then', BAR_AND_DAY_TEST],
    ['a figure the stored text writes twice, kept once', 'fewer than 30 kettles in the huts', storedHoldingsOf({ texts: ['fewer than 30 sheds in 30 yards'] })],
    ['a stored percent, written bare', 'the kettle falls by 19', storedHoldingsOf({ texts: ['the lantern is 19% lit'] })],
    ['a stored figure with letters joined, written bare', 'the kettle costs less than 1.2', storedHoldingsOf({ texts: ['the lantern cost $1.2bn'] })],
    ['a stored bare figure, written as a percent', 'the kettle is 1,121% full in the half year to June 2026', FIGURE_TEST],
    ['a stored day of the week is left out', 'the kettle boils in time', storedHoldingsOf({ texts: ['the lantern is lit by Friday'] })],
    ['a stored numeral that is no plain digit is left out', 'the kettle is partly full', storedHoldingsOf({ texts: ['the lantern is \u00BD lit'] })],
    ['a price test without its close day', 'the kettle falls 20%', PRICE_TEST],
    ['a price test without its percent', 'the kettle falls from its Dec 21 mark', PRICE_TEST],
    ['a price test with its percent written bare', 'the kettle falls 20 from its Dec 21 mark', PRICE_TEST],
    // a figure is its value, its sign and its unit (LG-1, LG-2)
    ['a stored "19-percent", written bare', 'the kettle falls by 19', storedHoldingsOf({ texts: ['a 19-percent lantern'] })],
    ['a stored "19 %", written bare', 'the kettle falls by 19', storedHoldingsOf({ texts: ['the lantern is 19 % lit'] })],
    ['a stored bare figure, written with a percent sign after a space', 'the kettle sells 19 % fewer lanterns', storedHoldingsOf({ texts: ['fewer than 19 sheds'] })],
    ['a stored size word after a space, written bare', 'the kettle brings in below $1.2', storedHoldingsOf({ texts: ['the lantern cost $1.2 bn'] })],
    ['a stored trillion, written bare', 'the kettle brings in below $1.2', storedHoldingsOf({ texts: ['the lantern cost $1.2 trillion'] })],
    ['a stored billion, written as a million', 'the kettle cost 1.2 million', storedHoldingsOf({ texts: ['the lantern cost $1.2 billion'] })],
    ['a stored minus, written with no minus', 'the kettle slows to below 5%', storedHoldingsOf({ texts: ['the lantern dims below -5%'] })],
    ['a stored figure with no minus, written with one', 'the kettle slows to below -5%', storedHoldingsOf({ texts: ['the lantern dims below 5%'] })],
    ['a stored figure with letters before it, written bare', 'the kettle sells 3 lanterns', storedHoldingsOf({ texts: ['fewer sheds in Q3'] })],
    // the review of 28 Dec 2026, LJ
    ['a stored "2 pp", written bare (LJ-1)', 'the kettle falls by more than 2', stored('the share falls by more than 2 pp')],
    ['a stored "$3 M", written bare (LJ-1)', 'the kettle brings in below $3', stored('sales below $3 M')],
    ['a stored times sign, written bare (LJ-4)', 'the kettle debt passes 3 of its sales', stored(`debt passes 3${TIMES} its sales`)],
    ['a figure that only MAY share a sign, written with it (LJ-5)', 'the kettle sells 30% fewer or 12% fewer', stored('fewer than 30 or 12% fewer sheds')],
    ['a stored ".5%", written as 5% (LJ-6)', 'the kettle slows to below 5%', stored('growth falls below .5%')],
    ['stored cents, written as dollars (LJ-7)', 'the kettle costs under $50', stored('the price falls below 50 cents')],
    ['stored dollars, written as euros (LJ-7)', `the kettle costs under ${EURO}50`, stored('the price falls below $50')],
    ['a stored unit the code does not know, written bare', 'the kettle weighs under 5', stored('the load falls below 5 kg')],
    ['one day of the month in two years, written once with no year (LJ-8)', 'the kettle count shrinks by June 30', TWO_YEARS_TEST],
    ['the same, written once with a year', 'the kettle count shrinks by June 30, 2027', TWO_YEARS_TEST],
    ['the same, written twice with one year', 'fewer kettles by June 30, 2027 than by June 30, 2027', TWO_YEARS_TEST],
    // one for one, for words too (LG-4)
    ['a word the stored text writes twice, kept once', 'the kettle sells fewer than two lanterns', storedHoldingsOf({ texts: ['fewer than two sheds in two months', 'two sheds'] })],
    ['a day of the week the stored text names twice, kept once', 'the kettle boils on friday', storedHoldingsOf({ texts: ['on Friday and again on Friday'] })],
    ['a size word on its own is not a figure\'s size', 'the kettle cost 1 billion', storedHoldingsOf({ texts: ['the lantern cost a billion'] })],
    // the figure field says the text's number again with no unit: one number, asked for as the text writes it
    ['a percent in the text and the bare figure in the field, written bare', 'the kettle grows under 19', storedHoldingsOf({ texts: ['growth under 19%', '19'] })],
  ])('leaves one out: %s', (_name, line, stored) => {
    expect(keepsEach(line, stored)).toBe(false);
  });
});
