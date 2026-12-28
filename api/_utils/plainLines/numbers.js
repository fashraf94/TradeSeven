// api/_utils/plainLines/numbers.js
//
// Plain plan ideas, Part B: THE NUMBERS AND THE DAYS OF A LINE (the go of 27 Dec 2026, section 3, answer (c), and
// section 1). Two rules read them, and both read them here:
//   - the refusal `number` (checks.js): a plain line may hold a number or a day ONLY when the stored line holds it;
//   - the row's rule (view.js rowCaseOf): the Plans tab's row and the guide's sheet show the plain clause only when it
//     drops no number and no day of the stored test.
// Both compare VALUES, never spelling: a stored 1.90 and a written $1.90 are the same number, 1,121 is 1121, and a stored
// day (2027-06-30) is the same day written as a month and a day (June 30).
//
// What counts, and how it is read:
//   a day              a date written year-month-day (2027-06-30), or a month's name WITH the day of the month beside it
//                      ("June 30", "Jun 30th", "30 June", "the 30th of June"), with its year when one follows
//                      ("June 30, 2027"). A DAY'S NUMBERS ARE NO FIGURES OF THEIR OWN, on either side: the 30 of
//                      "June 30" never answers for a 30 written anywhere else, and no figure answers for it.
//   a figure           a run of digits, with thousands commas and a decimal point: its value, and WHAT IS JOINED TO IT
//                      (a percent sign or the word "percent"; letters, as in "1.2bn", "5G", "Q3", "30th"). A money sign
//                      is no part of it (the go: a stored 1.90 and a written $1.90 are the same).
//   a numeral that is  a digit of another script, a fraction sign, a raised figure, a Roman numeral's own sign: each is
//   no plain digit     read as itself, and only the same sign answers for it.
//   a month            a month's name or its short form, WRITTEN WITH A CAPITAL: the verb "may" and the word "march" in
//                      small letters are no month;
//   a number in words  a word of the closed list NUMBER_WORDS, in any case, whole words only. The list is the go's, to
//                      the letter: "one", an ordinal ("third"), a plural ("millions") and a verb form ("doubled") are
//                      not on it;
//   a day of the week  its whole name, in any case (the build's addition, for the go's "a number or a day").
//
// THE COMPANY'S OWN NAME holds no number for either rule: the caller takes it out of the line AND out of the stored
// text first (withoutNames), so a figure in a name is neither a number a plain line may write nor one it must keep.
// Pure: reads its arguments.

/** The go's closed list of numbers written out: two to twelve, the tens, the large ones, and five more. */
export const NUMBER_WORDS = Object.freeze([
  'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety',
  'hundred', 'thousand', 'million', 'billion',
  'half', 'twice', 'double', 'triple', 'dozen',
]);

/** The days of the week, by their whole names. */
export const WEEKDAY_NAMES = Object.freeze(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']);

/** A month's names, by its number: the whole name, then its short forms. May has none. */
export const MONTH_NAMES = Object.freeze([
  ['January', 'Jan'], ['February', 'Feb'], ['March', 'Mar'], ['April', 'Apr'], ['May'], ['June', 'Jun'], ['July', 'Jul'],
  ['August', 'Aug'], ['September', 'Sep', 'Sept'], ['October', 'Oct'], ['November', 'Nov'], ['December', 'Dec'],
]);
const MONTH_OF = new Map(MONTH_NAMES.flatMap((names, i) => names.map((name) => [name, i + 1])));

/** What stands in a text where the company's own name stood: a plain word no rule reads. */
export const OWN_NAME_WORD = 'thiscompany';

const MONTH_ALT = [...MONTH_OF.keys()].sort((a, b) => b.length - a.length).join('|');
const YEAR = '(?:19|20)\\d\\d';
/** What may not follow a day's number or its year: more of a figure, a letter, a percent sign or word, a joined word. */
const NUMBER_ENDS = '(?![\\p{L}\\p{N}%]|[.,]\\d|-\\p{L}|\\s?per\\s?cent)';
const ISO_DAY = /(?<![\p{L}\p{N}-])(\d{4})-(\d{2})-(\d{2})(?![\p{L}\p{N}-])/gu;
/** "June 30", "Jun. 30th", "June 30, 2027". */
const MONTH_THEN_DAY = new RegExp(`(?<![\\p{L}\\p{N}])(${MONTH_ALT})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?${NUMBER_ENDS}(?:,?\\s+(${YEAR})${NUMBER_ENDS})?`, 'gu');
/** "30 June", "the 30th of June", "30 June 2027". */
const DAY_THEN_MONTH = new RegExp(`(?<![\\p{L}\\p{N}.,%\\p{Sc}-])(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${MONTH_ALT})(?![\\p{L}\\p{N}])(?:,?\\s+(${YEAR})${NUMBER_ENDS})?`, 'gu');
/** A figure with what is joined to it: letters before it, then a percent sign, the word "percent", or letters after it. */
const FIGURE = /(\p{L}*)(\d+(?:,\d{3})*(?:\.\d+)?)(?:(%)|\s?(percent|per cent)(?![\p{L}\p{N}])|(\p{L}+))?/giu;
/** A numeral that is no plain digit. */
const OTHER_NUMERAL = /[^\P{N}0-9]/gu;
const NUMBER_WORD = new RegExp(`(?<![\\p{L}\\p{N}])(?:${NUMBER_WORDS.join('|')})(?![\\p{L}\\p{N}])`, 'giu');
const WEEKDAY = new RegExp(`(?<![\\p{L}\\p{N}])(?:${WEEKDAY_NAMES.join('|')})(?![\\p{L}\\p{N}])`, 'giu');
const MONTH = new RegExp(`(?<![\\p{L}\\p{N}])(?:${MONTH_ALT})(?![\\p{L}\\p{N}])`, 'gu');

const textOf = (v) => (typeof v === 'string' ? v : '');
const isMonth = (m) => Number.isInteger(m) && m >= 1 && m <= 12;
const isDayOfMonth = (d) => Number.isInteger(d) && d >= 1 && d <= 31;
const once = (list) => [...new Set(list)];
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** A text with each of these names, as it is written, taken out: the company's own name holds no number and breaks no rule. */
export function withoutNames(text, names = []) {
  return names.reduce((s, name) => (typeof name === 'string' && name ? s.replace(new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(name)}(?![\\p{L}\\p{N}])`, 'gu'), OWN_NAME_WORD) : s), textOf(text));
}

/** A stored day (year-month-day) as its three numbers, or null for anything else. */
export function dayOf(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(textOf(value));
  if (!m) return null;
  const day = { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) };
  return isMonth(day.month) && isDayOfMonth(day.day) ? day : null;
}

/** One figure: its value, what is joined to it (in small letters; '' for nothing), and whether it is written as a year is. */
function figureOf(m) {
  const before = m[1] ?? '';
  const after = m[3] || m[4] ? '%' : m[5] ?? '';
  return {
    value: Number(m[2].replace(/,/g, '')),
    unit: before || after ? `${before}|${after}`.toLowerCase() : '',
    year: !before && !after && /^(?:19|20)\d\d$/.test(m[2]),
  };
}

/**
 * What a text holds.
 * @returns {{
 *   figures: { value: number, unit: string, year: boolean }[],  in the order written, a repeat kept
 *   days: { year: number|null, month: number, day: number }[],  in the order written
 *   months: number[],   every month named with a capital, a day's month among them
 *   words: string[],    its numbers in words, in small letters
 *   weekdays: string[], its days of the week, in small letters
 *   glyphs: string[],   its numerals that are no plain digit
 * }}
 */
export function numbersIn(text) {
  const s = textOf(text);
  const days = [];
  const dayMonths = [];
  const keep = (day, monthName = null) => {
    if (!isMonth(day.month) || !isDayOfMonth(day.day)) return false;
    days.push(day);
    if (monthName !== null) dayMonths.push(day.month);
    return true;
  };
  // a day is read as a day; its numbers are not figures of their own
  const rest = s
    .replace(ISO_DAY, (whole, y, m, d) => (keep({ year: Number(y), month: Number(m), day: Number(d) }) ? ' ' : whole))
    .replace(MONTH_THEN_DAY, (whole, name, d, y) => (keep({ year: y ? Number(y) : null, month: MONTH_OF.get(name), day: Number(d) }, name) ? ' ' : whole))
    .replace(DAY_THEN_MONTH, (whole, d, name, y) => (keep({ year: y ? Number(y) : null, month: MONTH_OF.get(name), day: Number(d) }, name) ? ' ' : whole));
  return {
    figures: [...rest.matchAll(FIGURE)].map(figureOf).filter((f) => Number.isFinite(f.value)),
    days,
    months: once([...[...rest.matchAll(MONTH)].map((m) => MONTH_OF.get(m[0])), ...dayMonths]),
    words: once([...rest.matchAll(NUMBER_WORD)].map((m) => m[0].toLowerCase())),
    weekdays: once([...rest.matchAll(WEEKDAY)].map((m) => m[0].toLowerCase())),
    glyphs: once([...rest.matchAll(OTHER_NUMERAL)].map((m) => m[0])),
  };
}

const sameFigure = (a, b) => a.value === b.value && a.unit === b.unit;
const sameDay = (a, b) => a.month === b.month && a.day === b.day && a.year === b.year;

/**
 * The numbers and days a stored line holds, for both rules.
 * @param {{ texts: string[], day?: string|null, percent?: number|null }} stored
 *   texts: the stored line's own words, the company's own name already taken out: FIRST the line's text (a figure it
 *     writes twice is held twice), then what repeats it (a test's figure field: only a figure the text does not hold is
 *     added)
 *   day: the stored test's own day, year-month-day (a date test's day; a price test's close day), or null
 *   percent: a price test's percent, or null
 */
export function storedHoldingsOf({ texts = [], day = null, percent = null } = {}) {
  const [first, ...others] = texts.map((t) => numbersIn(textOf(t)));
  const all = [first ?? numbersIn(''), ...others];
  const figures = [...all[0].figures];
  for (const h of others) for (const f of h.figures) if (!figures.some((g) => sameFigure(f, g))) figures.push(f);
  if (Number.isFinite(percent) && !figures.some((f) => f.value === percent && f.unit === '|%')) figures.push({ value: percent, unit: '|%', year: false });
  const days = [];
  const own = dayOf(day);
  for (const d of [...all.flatMap((h) => h.days), ...(own ? [own] : [])]) if (!days.some((e) => sameDay(d, e))) days.push(d);
  return {
    figures,
    days,
    months: once(all.flatMap((h) => h.months)),
    words: once(all.flatMap((h) => h.words)),
    weekdays: once(all.flatMap((h) => h.weekdays)),
    glyphs: once(all.flatMap((h) => h.glyphs)),
  };
}

/**
 * THE REFUSAL'S RULE: the first number or day of `line` that the stored line does not hold, or null.
 *   a figure passes when the stored line holds a figure of its value, and the plain one joins nothing to it that the
 *     stored one does not (a stored "19%" answers a plain "19%" and a plain "19"; a stored "19" answers no "19%"); and a
 *     figure written as a year is passes when it is the year of one of the stored line's days;
 *   a numeral that is no plain digit passes only when the stored line holds the same sign;
 *   a day passes when the stored line holds that month and day (and that year, when the plain line writes one);
 *   a month passes when the stored line names it or one of its days is in it;
 *   a number in words, and a day of the week, pass when the stored line holds the same word.
 * @returns {null | { category: 'digit'|'day'|'month'|'written_out'|'weekday', what: string }}
 */
export function strayNumberOf(line, stored) {
  const wrote = numbersIn(line);
  const years = new Set(stored.days.map((d) => d.year).filter((y) => y !== null));
  const held = (f) => stored.figures.some((s) => s.value === f.value && (f.unit === '' || f.unit === s.unit)) || (f.year && years.has(f.value));
  const figure = wrote.figures.find((f) => !held(f));
  if (figure !== undefined) return { category: 'digit', what: String(figure.value) };
  const glyph = wrote.glyphs.find((g) => !stored.glyphs.includes(g));
  if (glyph !== undefined) return { category: 'digit', what: glyph };
  const day = wrote.days.find((d) => !stored.days.some((s) => s.month === d.month && s.day === d.day && (d.year === null || d.year === s.year)));
  if (day !== undefined) return { category: 'day', what: `${MONTH_NAMES[day.month - 1][0]} ${day.day}` };
  const months = new Set([...stored.months, ...stored.days.map((d) => d.month)]);
  const month = wrote.months.find((m) => !months.has(m));
  if (month !== undefined) return { category: 'month', what: MONTH_NAMES[month - 1][0] };
  const word = wrote.words.find((w) => !stored.words.includes(w));
  if (word !== undefined) return { category: 'written_out', what: word };
  const weekday = wrote.weekdays.find((w) => !stored.weekdays.includes(w));
  if (weekday !== undefined) return { category: 'weekday', what: weekday };
  return null;
}

/**
 * THE ROW'S RULE: does `line` keep every number and every day of the stored test? True when the stored test holds none.
 *   every figure, ONE FOR ONE, by its value and what is joined to it (two stored figures of one value ask for two; a
 *     stored "19%" is not kept by a bare "19", nor a stored "1.2bn" by "1.2");
 *   every day by its month and its day of the month, WRITTEN AS A DAY (a month here and a figure there are no day). A
 *     day's year is not asked for: the same day written as a month and a day is the same day; a year that is written
 *     must be the stored one;
 *   every month it names; every number in words and every day of the week by the same word; every other numeral by the
 *     same sign.
 */
export function keepsEach(line, stored) {
  const wrote = numbersIn(line);
  const left = [...wrote.figures];
  for (const s of stored.figures) {
    const at = left.findIndex((f) => sameFigure(f, s));
    if (at === -1) return false;
    left.splice(at, 1);
  }
  const months = new Set([...wrote.months, ...wrote.days.map((d) => d.month)]);
  return stored.days.every((s) => wrote.days.some((d) => d.month === s.month && d.day === s.day && (d.year === null || s.year === null || d.year === s.year)))
    && stored.months.every((m) => months.has(m))
    && stored.words.every((w) => wrote.words.includes(w))
    && stored.weekdays.every((w) => wrote.weekdays.includes(w))
    && stored.glyphs.every((g) => wrote.glyphs.includes(g));
}

/** Does a line hold a number or a day, of any kind? The held-out pass counts the plain lines that hold one. */
export function holdsANumber(line) {
  const h = numbersIn(line);
  return h.figures.length + h.days.length + h.months.length + h.words.length + h.weekdays.length + h.glyphs.length > 0;
}
