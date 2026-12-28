// api/_utils/plainLines/numbers.test.js
//
// Plain plan ideas, Part B: THE NUMBERS AND THE DAYS OF A LINE (numbers.js): what counts as one, the refusal's rule and
// the row's rule, each compared by VALUE (the go of 27 Dec 2026, section 1 and section 3, answer (c)). Every stored line
// here is made up; every other line is filler about kettles and lanterns.

import { describe, it, expect } from 'vitest';
import { NUMBER_WORDS, MONTH_NAMES, dayOf, numbersIn, storedHoldingsOf, strayNumberOf, keepsEach, holdsANumber } from './numbers.js';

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

describe('months', () => {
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
});

describe('figures and days', () => {
  it.each([
    ['a whole number', 'the kettle holds 40 cups', [40]],
    ['thousands commas', 'the lantern cost 1,121 coins', [1121]],
    ['a decimal', 'the kettle holds 1.90 cups', [1.9]],
    ['money and percent signs are no part of the value', 'the kettle cost $1.90, or 20% less', [1.9, 20]],
    ['a range', 'between 5.10-5.60 cups', [5.1, 5.6]],
    ['a list with a comma and a space', 'on the 30, 2026 shelf', [30, 2026]],
    ['a figure joined to letters', 'the Q3 kettle and the 5G lantern', [3, 5]],
    ['the same value twice is held once', 'the kettle holds 40 cups, yes 40.0', [40]],
    ['no figure', 'the kettle boils over', []],
  ])('%s', (_name, line, values) => {
    expect(numbersIn(line).values).toEqual(values);
  });
  it('a day written year-month-day is read as a day, and its three numbers are not three figures', () => {
    const h = numbersIn('the lantern is lit by 2027-09-30, not later');
    expect(h.days).toEqual([{ year: 2027, month: 9, day: 30 }]);
    expect(h.values).toEqual([]);
  });
  it('a run that only looks like a day is read as figures', () => {
    expect(numbersIn('part 2027-13-30').days).toEqual([]);
    expect(numbersIn('part 2027-13-30').values).toEqual([2027, 13, 30]);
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
    ['none', 'the kettle boils over in the spring', false],
  ])('holdsANumber: %s', (_name, line, held) => {
    expect(holdsANumber(line)).toBe(held);
  });
});

// A made-up stored test: its text, its figure, and (a date test) its day.
const FIGURE_TEST = storedHoldingsOf({ texts: ['Zentrobe reports fewer than the 1,121 sheds it sold in the half year to June 2026.', '1,121 sheds'] });
const DAY_TEST = storedHoldingsOf({ texts: ['Zentrobe has not opened its Harrowgate yard by 2027-06-30.'], day: '2027-06-30' });
const PRICE_TEST = storedHoldingsOf({ texts: ['Zentrobe\'s shares fall 20% from the latest close.'], day: '2026-12-21', percent: 20 });
const NO_NUMBER_TEST = storedHoldingsOf({ texts: ['Zentrobe stops selling sheds to builders.'] });

describe('what a stored test holds', () => {
  it('its figures by value, its months, its numbers in words, and its own day', () => {
    expect(FIGURE_TEST).toEqual({ values: [1121, 2026], days: [], months: [6], words: ['half'] });
    expect(DAY_TEST).toEqual({ values: [], days: [{ year: 2027, month: 6, day: 30 }, { year: 2027, month: 6, day: 30 }], months: [], words: [] });
    expect(PRICE_TEST).toEqual({ values: [20], days: [{ year: 2026, month: 12, day: 21 }], months: [], words: [] });
    expect(NO_NUMBER_TEST).toEqual({ values: [], days: [], months: [], words: [] });
  });
  it('a percent the text does not state is held all the same, and a day that is no day is not', () => {
    expect(storedHoldingsOf({ texts: ['the shares fall'], percent: 15, day: 'soon' })).toEqual({ values: [15], days: [], months: [], words: [] });
  });
});

describe('THE REFUSAL\'S RULE: a number or a day only when the stored line holds it', () => {
  it.each([
    ['no number at all', 'the kettle boils more slowly than before', FIGURE_TEST],
    ['a figure the stored test holds', 'the kettle holds fewer than 1,121 cups', FIGURE_TEST],
    ['the same value in another spelling', 'the kettle holds fewer than 1121.0 cups', FIGURE_TEST],
    ['a stored 1.90 and a written $1.90', 'the kettle costs $1.90', storedHoldingsOf({ texts: ['the lantern costs 1.90'] })],
    ['a stored month, named with a capital', 'the lantern is lit by June', FIGURE_TEST],
    ['a stored month in its short form', 'the lantern is lit by Jun', FIGURE_TEST],
    ['a stored number in words', 'the kettle is half full', FIGURE_TEST],
    ['a stored number in words, with a capital', 'Half the kettle is full', FIGURE_TEST],
    ['the stored day, written as a month and a day', 'the lantern is not lit by June 30', DAY_TEST],
    ['the stored day, written year-month-day', 'the lantern is not lit by 2027-06-30', DAY_TEST],
    ['the stored day\'s year alone', 'the lantern is not lit in 2027', DAY_TEST],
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
    ['a day whose parts the stored test does not hold', 'the lantern is lit by 2027-07-30', DAY_TEST, 'digit', '7'],
    ['a month the stored test does not hold', 'the lantern is lit by March', FIGURE_TEST, 'month', 'March'],
    ['a month in its short form', 'the lantern is lit by Sept', FIGURE_TEST, 'month', 'September'],
    ['a month, where the stored day is in another', 'the lantern is not lit by July', DAY_TEST, 'month', 'July'],
    ['a number in words', 'the kettle holds twelve cups', FIGURE_TEST, 'written_out', 'twelve'],
    ['a number in words with a capital', 'Twice the kettle boiled', FIGURE_TEST, 'written_out', 'twice'],
    ['a number in words where the stored test holds a figure of the same size', 'the kettle holds twenty cups', PRICE_TEST, 'written_out', 'twenty'],
  ])('refused: %s', (_name, line, stored, category, what) => {
    expect(strayNumberOf(line, stored)).toEqual({ category, what });
  });
  it('a figure is named before a month, and a month before a number in words', () => {
    expect(strayNumberOf('by March the twelve kettles hold 9 cups', NO_NUMBER_TEST).category).toBe('digit');
    expect(strayNumberOf('by March the twelve kettles boil', NO_NUMBER_TEST).category).toBe('month');
    expect(strayNumberOf('the twelve kettles boil', NO_NUMBER_TEST).category).toBe('written_out');
  });
});

describe('THE ROW\'S RULE: the plain clause drops no number and no day of the stored test', () => {
  it.each([
    ['the stored test holds none', 'the kettle boils more slowly than before', NO_NUMBER_TEST],
    ['the stored test holds none, and the clause holds none', 'the lanterns go out', NO_NUMBER_TEST],
    ['every figure, month and word is kept', 'fewer than 1,121 kettles in the half year to June 2026', FIGURE_TEST],
    ['by value, not spelling: 1121.0 for 1,121', 'fewer than 1121.0 kettles in the half year to Jun 2026', FIGURE_TEST],
    ['a stored 1.90 and a written $1.90', 'the kettle costs $1.90', storedHoldingsOf({ texts: ['the lantern costs 1.90'] })],
    ['the stored day written as a month and a day, with no year', 'the lantern is not lit by June 30', DAY_TEST],
    ['the stored day written as a short month and a day', 'the lantern is not lit by Jun 30', DAY_TEST],
    ['the stored day written year-month-day', 'the lantern is not lit by 2027-06-30', DAY_TEST],
    ['a price test: its percent and its close day', 'the kettle falls 20% from its Dec 21 mark', PRICE_TEST],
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
    ['another day of the same month', 'the lantern is not lit by June 29', DAY_TEST],
    ['the same day of another month', 'the lantern is not lit by July 30', DAY_TEST],
    ['a price test without its close day', 'the kettle falls 20%', PRICE_TEST],
    ['a price test without its percent', 'the kettle falls from its Dec 21 mark', PRICE_TEST],
  ])('leaves one out: %s', (_name, line, stored) => {
    expect(keepsEach(line, stored)).toBe(false);
  });
});
