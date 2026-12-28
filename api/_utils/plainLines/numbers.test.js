// api/_utils/plainLines/numbers.test.js
//
// Plain plan ideas, Part B: THE NUMBERS AND THE DAYS OF A LINE (numbers.js): what counts as one, the refusal's rule and
// the row's rule, each compared by VALUE (the go of 27 Dec 2026, section 1 and section 3, answer (c)). Every stored line
// here is made up; every other line is filler about kettles and lanterns.

import { describe, it, expect } from 'vitest';
import { NUMBER_WORDS, WEEKDAY_NAMES, MONTH_NAMES, OWN_NAME_WORD, withoutNames, dayOf, numbersIn, storedHoldingsOf, strayNumberOf, keepsEach, holdsANumber } from './numbers.js';

const valuesOf = (line) => numbersIn(line).figures.map((f) => f.value);
const figure = (value, unit = '', year = false) => ({ value, unit, year });

describe('the closed list of numbers in words', () => {
  it('is the go\'s, to the letter: two to twelve, the tens, hundred, thousand, million, billion, half, twice, double, triple, dozen', () => {
    expect(NUMBER_WORDS).toEqual([
      'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
      'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety',
      'hundred', 'thousand', 'million', 'billion',
      'half', 'twice', 'double', 'triple', 'dozen',
    ]);
    expect(new Set(NUMBER_WORDS).size).toBe(28);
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
      expect(numbersIn(`the kettle boils on ${name}s`).weekdays, name).toEqual([]);
    }
    // the short forms are words of their own: the sun, he sat, they wed
    expect(numbersIn('the sun sat where they wed').weekdays).toEqual([]);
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
    ['letters after it', 'the lantern cost 1.2bn coins', figure(1.2, '|bn')],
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
const NONE = { figures: [], days: [], months: [], words: [], weekdays: [], glyphs: [] };

describe('what a stored test holds', () => {
  it('its figures, its months, its numbers in words, and its own day', () => {
    expect(FIGURE_TEST).toEqual({ ...NONE, figures: [figure(1121), figure(2026, '', true)], months: [6], words: ['half'] });
    expect(DAY_TEST).toEqual({ ...NONE, days: [{ year: 2027, month: 6, day: 30 }] });
    expect(PRICE_TEST).toEqual({ ...NONE, figures: [figure(20, '|%')], days: [{ year: 2026, month: 12, day: 21 }] });
    expect(NO_NUMBER_TEST).toEqual(NONE);
  });
  it('a day the text writes in words and the test\'s own day are one day; its year is no figure', () => {
    expect(DAY_IN_WORDS_TEST).toEqual({ ...NONE, days: [{ year: 2027, month: 6, day: 30 }], months: [6] });
  });
  it('a day written with no year is held beside the test\'s own day', () => {
    expect(storedHoldingsOf({ texts: ['the yard opens by June 30.'], day: '2027-06-30' }).days).toEqual([{ year: null, month: 6, day: 30 }, { year: 2027, month: 6, day: 30 }]);
  });
  it('a figure the text writes twice is held twice; the figure field adds only what the text does not hold', () => {
    expect(storedHoldingsOf({ texts: ['fewer than 30 sheds in 30 yards', '30 sheds'] }).figures).toEqual([figure(30), figure(30)]);
    expect(storedHoldingsOf({ texts: ['fewer sheds than before', '1,121 sheds'] }).figures).toEqual([figure(1121)]);
    expect(BAR_AND_DAY_TEST).toEqual({ ...NONE, figures: [figure(30)], days: [{ year: null, month: 6, day: 30 }], months: [6] });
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
    ['a stored percent, written bare', 'the kettle falls by 19', storedHoldingsOf({ texts: ['the lantern is 19% lit'] })],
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
    ['a stored numeral that is no plain digit', 'the kettle is \u00BD full', storedHoldingsOf({ texts: ['the lantern is \u00BD lit'] })],
    ['the verb may and the word march pass', 'the lanterns may march past', NO_NUMBER_TEST],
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
    ['a numeral that is no plain digit', 'the kettle is \u00BD as loud as before', NO_NUMBER_TEST, 'digit', '\u00BD'],
    ['a digit of another script', 'the kettle holds \uFF13 cups', FIGURE_TEST, 'digit', '\uFF13'],
    ['a raised figure', 'the kettle covers more m\u00B2', NO_NUMBER_TEST, 'digit', '\u00B2'],
    ['a day the stored test does not hold', 'the lantern is lit by 2027-07-30', DAY_TEST, 'day', 'July 30'],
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
  ])('leaves one out: %s', (_name, line, stored) => {
    expect(keepsEach(line, stored)).toBe(false);
  });
});
