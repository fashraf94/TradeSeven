// api/_utils/plainLines/numbers.js
//
// Plain plan ideas, Part B: THE NUMBERS AND THE DAYS OF A LINE (the go of 27 Dec 2026, section 3, answer (c), and
// section 1). Two rules read them, and both read them here:
//   - the refusal `number` (checks.js): a plain line may hold a number or a day ONLY when the stored line holds it;
//   - the row's rule (lines.js): the Plans tab's row and the guide's sheet show the plain clause only when it drops no
//     number and no day of the stored test.
// Both compare VALUES, never spelling: a stored 1.90 and a written $1.90 are the same number, 1,121 is 1121, and a stored
// day (2027-06-30) is the same day written as a month and a day (June 30).
//
// What counts:
//   a figure           a run of digits, with thousands commas and a decimal point: its value;
//   a day              a date written year-month-day: its year, its month and its day of the month;
//   a month            a month's name or its short form, WRITTEN WITH A CAPITAL: the verb "may" and the word "march" in
//                      small letters are no month;
//   a number in words  a word of the closed list NUMBER_WORDS, in any case, whole words only. The list is the go's, to
//                      the letter: "one", an ordinal ("third"), a plural ("millions") and a verb form ("doubled") are
//                      not on it.
// Pure: reads its arguments.

/** The go's closed list of numbers written out: two to twelve, the tens, the large ones, and five more. */
export const NUMBER_WORDS = Object.freeze([
  'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety',
  'hundred', 'thousand', 'million', 'billion',
  'half', 'twice', 'double', 'triple', 'dozen',
]);

/** A month's names, by its number: the whole name, then its short forms. May has none. */
export const MONTH_NAMES = Object.freeze([
  ['January', 'Jan'], ['February', 'Feb'], ['March', 'Mar'], ['April', 'Apr'], ['May'], ['June', 'Jun'], ['July', 'Jul'],
  ['August', 'Aug'], ['September', 'Sep', 'Sept'], ['October', 'Oct'], ['November', 'Nov'], ['December', 'Dec'],
]);
const MONTH_OF = new Map(MONTH_NAMES.flatMap((names, i) => names.map((name) => [name, i + 1])));

const ISO_DAY = /(?<![\p{L}\p{N}-])(\d{4})-(\d{2})-(\d{2})(?![\p{L}\p{N}-])/gu;
const FIGURE = /\d+(?:,\d{3})*(?:\.\d+)?/g;
const NUMBER_WORD = new RegExp(`(?<![\\p{L}\\p{N}])(?:${NUMBER_WORDS.join('|')})(?![\\p{L}\\p{N}])`, 'giu');
const MONTH = new RegExp(`(?<![\\p{L}\\p{N}])(?:${[...MONTH_OF.keys()].sort((a, b) => b.length - a.length).join('|')})(?![\\p{L}\\p{N}])`, 'gu');

const textOf = (v) => (typeof v === 'string' ? v : '');
const isMonth = (m) => Number.isInteger(m) && m >= 1 && m <= 12;
const isDayOfMonth = (d) => Number.isInteger(d) && d >= 1 && d <= 31;

/** A stored day (year-month-day) as its three numbers, or null for anything else. */
export function dayOf(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(textOf(value));
  if (!m) return null;
  const day = { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) };
  return isMonth(day.month) && isDayOfMonth(day.day) ? day : null;
}

/**
 * What a text holds: its figures (by value), its days written year-month-day, the months it names with a capital, and
 * its numbers in words (small letters).
 * @returns {{ values: number[], days: { year: number, month: number, day: number }[], months: number[], words: string[] }}
 */
export function numbersIn(text) {
  const s = textOf(text);
  const days = [];
  // a day written year-month-day is read as a day; its three numbers are not three figures of their own
  const rest = s.replace(ISO_DAY, (whole, y, m, d) => {
    const day = dayOf(`${y}-${m}-${d}`);
    if (!day) return whole;
    days.push(day);
    return ' ';
  });
  const values = [...rest.matchAll(FIGURE)].map((m) => Number(m[0].replace(/,/g, ''))).filter(Number.isFinite);
  const months = [...s.matchAll(MONTH)].map((m) => MONTH_OF.get(m[0]));
  const words = [...s.matchAll(NUMBER_WORD)].map((m) => m[0].toLowerCase());
  const once = (list) => [...new Set(list)];
  return { values: once(values), days, months: once(months), words: once(words) };
}

/** Several texts' holdings as one. */
function holdingsOf(texts) {
  const all = texts.map(numbersIn);
  return {
    values: [...new Set(all.flatMap((h) => h.values))],
    days: all.flatMap((h) => h.days),
    months: [...new Set(all.flatMap((h) => h.months))],
    words: [...new Set(all.flatMap((h) => h.words))],
  };
}

/**
 * The numbers and days a stored line holds, for both rules.
 * @param {{ texts: string[], day?: string|null, percent?: number|null }} stored
 *   texts: the stored line's own words (the test's text and its figure; the question's text)
 *   day: the stored test's own day, year-month-day (a date test's day; a price test's close day), or null
 *   percent: a price test's percent, or null
 */
export function storedHoldingsOf({ texts = [], day = null, percent = null } = {}) {
  const held = holdingsOf(texts.map(textOf));
  const own = dayOf(day);
  return {
    values: Number.isFinite(percent) ? [...new Set([...held.values, percent])] : held.values,
    days: own ? [...held.days, own] : held.days,
    months: held.months,
    words: held.words,
  };
}

/**
 * THE REFUSAL'S RULE: the first number, month or number in words of `line` that the stored line does not hold, or null.
 * A figure passes when the stored line holds its value: as a figure, or as a part of one of its days (the year, the
 * month's number, the day of the month). A month passes when the stored line names it or one of its days is in it. A
 * number in words passes when the stored line holds the same word.
 * @returns {null | { category: 'digit'|'month'|'written_out', what: string }}
 */
export function strayNumberOf(line, stored) {
  const wrote = numbersIn(line);
  const dayParts = stored.days.flatMap((d) => [d.year, d.month, d.day]);
  const values = new Set([...stored.values, ...dayParts]);
  const months = new Set([...stored.months, ...stored.days.map((d) => d.month)]);
  const figures = [...wrote.values, ...wrote.days.flatMap((d) => [d.year, d.month, d.day])];
  const figure = figures.find((v) => !values.has(v));
  if (figure !== undefined) return { category: 'digit', what: String(figure) };
  const month = wrote.months.find((m) => !months.has(m));
  if (month !== undefined) return { category: 'month', what: MONTH_NAMES[month - 1][0] };
  const word = wrote.words.find((w) => !stored.words.includes(w));
  if (word !== undefined) return { category: 'written_out', what: word };
  return null;
}

/**
 * THE ROW'S RULE: does `line` keep every number and every day of the stored test? True when the stored test holds none.
 * Every figure by its value; every number in words by the same word; every month it names; and every day by its month
 * (named, or in a day written year-month-day) and its day of the month. A day's year is not asked for: the same day
 * written as a month and a day is the same day.
 */
export function keepsEach(line, stored) {
  const wrote = numbersIn(line);
  const values = new Set([...wrote.values, ...wrote.days.flatMap((d) => [d.year, d.month, d.day])]);
  const months = new Set([...wrote.months, ...wrote.days.map((d) => d.month)]);
  return stored.values.every((v) => values.has(v))
    && stored.words.every((w) => wrote.words.includes(w))
    && stored.months.every((m) => months.has(m))
    && stored.days.every((d) => months.has(d.month) && values.has(d.day));
}

/** How many numbers and days a line holds, of any kind: the held-out pass counts the plain lines that hold one. */
export function holdsANumber(line) {
  const h = numbersIn(line);
  return h.values.length + h.days.length + h.months.length + h.words.length > 0;
}
