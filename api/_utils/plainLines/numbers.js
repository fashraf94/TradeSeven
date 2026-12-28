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
//                      ("June 30", "Jun 30th", "June the 30th", "30 June", "the 30th of June"), with its year when one
//                      follows ("June 30, 2027"). A DAY'S NUMBERS ARE NO FIGURES OF THEIR OWN, on either side: the 30 of
//                      "June 30" never answers for a 30 written anywhere else, and no figure answers for it.
//   a figure           a run of digits, with thousands commas and a decimal point. It is ONE NUMBER WITH EVERYTHING THAT
//                      MAKES IT THAT NUMBER, and two figures are the same only when all of it is the same:
//                        its value;
//                        its sign: a minus (the sign, or the word "minus" or "negative") right before it makes it
//                          another number. A hyphen between two figures is a range, not a minus;
//                        what is joined to it, named the same however it is spelled (UNIT NAMES below): a percent
//                          ("19%", "19 %", "19 percent", "19-percent", "19 per cent", "19 pct"); a size ("1.2bn",
//                          "1.2 bn", "1.2 billion", "1.2B"; thousand, million and trillion the same); percentage points;
//                          basis points; times ("3x", "3 times"); and any other letters written against it, before or
//                          after, as they are ("Q3", "5G", "30th").
//                      Two figures that share one unit share it: "10 to 12%" is 10% and 12%.
//                      A money sign is no part of a figure (the go: a stored 1.90 and a written $1.90 are the same).
//   a numeral that is  a digit of another script, a fraction sign, a raised figure, a Roman numeral's own sign: each is
//   no plain digit     read as itself, and only the same sign answers for it.
//   a month            a month's name or its short form, WRITTEN WITH A CAPITAL: the verb "may" and the word "march" in
//                      small letters are no month;
//   a number in words  a word of the closed list NUMBER_WORDS, in any case, whole words only. The list is the go's, to
//                      the letter: "one", an ordinal ("third"), a plural ("millions") and a verb form ("doubled") are
//                      not on it. A size word written after a figure ("1.2 billion") is that figure's size AND a word of
//                      the line: the refusal reads it as a word (the go: "refused unless the stored text holds the same
//                      word"); the row's rule reads it as the figure's size, so "1.2bn" keeps a stored "1.2 billion";
//   a day of the week  its whole name, in any case, with or without a plural s (the build's addition, for the go's "a
//                      number or a day").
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

/**
 * UNIT NAMES: what a unit written against a figure is called, however it is spelled. The four sizes, the percent,
 * percentage points, basis points and times. Letters that are none of these are a figure's unit as they are written.
 * A lone "t" is not read as a trillion: "trillion" is on no list of words, so nothing else would stop a plain
 * "5 trillion" answering a stored "5t" of another meaning.
 */
export const UNIT_NAMES = Object.freeze({
  thousand: 'k', k: 'k',
  million: 'm', mn: 'm', mm: 'm', m: 'm',
  billion: 'bn', bn: 'bn', b: 'bn',
  trillion: 'tn', tn: 'tn',
  percent: '%', pct: '%',
  pp: 'pp', ppt: 'pp', ppts: 'pp',
  bp: 'bp', bps: 'bp',
  x: 'x', times: 'x',
});
/** The units two figures can share ("10 to 12%", "$1.2 to $1.5 billion"). */
const SHARED_UNITS = new Set(['%', 'pp', 'bp', 'k', 'm', 'bn', 'tn', 'x']);

const MONTH_ALT = [...MONTH_OF.keys()].sort((a, b) => b.length - a.length).join('|');
const YEAR = '(?:19|20)\\d\\d';
/** The signs a minus is written with, for the inside of a pattern's set: the hyphen, the minus sign, the en dash. */
const MINUS = `\\-${String.fromCharCode(0x2212)}${String.fromCharCode(0x2013)}`;
const EM_DASH = String.fromCharCode(0x2014);
/** A unit written apart from its figure, after spaces or a hyphen: every one UNITS_AFTER reads. */
const UNIT_APART = '(?:percentage[\\s-]*points?|ppts?|percent|per[\\s-]?cent|pct|basis[\\s-]*points?|bps|thousand|million|billion|trillion|mn|bn|tn|times)(?![\\p{L}\\p{N}])';
/** What may not follow a day's number or its year: more of a figure, a letter, a joined word, a percent sign, a unit written apart. */
const NUMBER_ENDS = `(?![\\p{L}\\p{N}%]|[.,]\\d|-\\p{L}|\\s*%|[\\s-]+${UNIT_APART})`;
const ISO_DAY = /(?<![\p{L}\p{N}-])(\d{4})-(\d{2})-(\d{2})(?![\p{L}\p{N}-])/gu;
/** "June 30", "Jun. 30th", "June the 30th", "June 30, 2027". */
const MONTH_THEN_DAY = new RegExp(`(?<![\\p{L}\\p{N}])(${MONTH_ALT})\\.?\\s+(?:the\\s+)?(\\d{1,2})(?:st|nd|rd|th)?${NUMBER_ENDS}(?:,?\\s+(${YEAR})${NUMBER_ENDS})?`, 'gu');
/** "30 June", "the 30th of June", "30 June 2027". */
const DAY_THEN_MONTH = new RegExp(`(?<![\\p{L}\\p{N}.,%\\p{Sc}${MINUS}])(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${MONTH_ALT})(?![\\p{L}\\p{N}])(?:,?\\s+(${YEAR})${NUMBER_ENDS})?`, 'gu');
/** The digits of a figure: thousands commas and a decimal point. */
const DIGITS = /\d+(?:,\d{3})*(?:\.\d+)?/gu;
/** Letters written against a figure's front ("Q3", "FY26"). */
const LETTERS_BEFORE = /\p{L}+$/u;
/** A minus right before a figure: the sign (not one that follows a figure or a word: that is a range or a hyphen), or the word; a money sign may stand between. */
const MINUS_BEFORE = new RegExp(`(?:(?<![\\p{L}\\p{N}.,%)])[${MINUS}]\\p{Sc}?|(?<![\\p{L}\\p{N}])(?:minus|negative)\\s+\\p{Sc}?)$`, 'iu');
/** What may be written against a figure's end, in the order it is tried: [how it is written, its name]. */
const UNITS_AFTER = [
  [/^\s*%/u, () => '%'],
  [/^\p{L}+/u, (m) => UNIT_NAMES[m[0].toLowerCase()] ?? m[0].toLowerCase()],
  [/^[\s-]+(?:percentage[\s-]*points?|ppts?)(?![\p{L}\p{N}])/iu, () => 'pp'],
  [/^[\s-]+(?:percent|per[\s-]?cent|pct)(?![\p{L}\p{N}])/iu, () => '%'],
  [/^[\s-]+(?:basis[\s-]*points?|bps)(?![\p{L}\p{N}])/iu, () => 'bp'],
  [/^[\s-]+(thousand|million|billion|trillion|mn|bn|tn)(?![\p{L}\p{N}])/iu, (m) => UNIT_NAMES[m[1].toLowerCase()]],
  [/^[\s-]+times(?![\p{L}\p{N}])/iu, () => 'x'],
];
/** What stands between two figures that share one unit: a range's dash or a joining word, then the second one's own sign or money sign. */
const SHARES_BETWEEN = new RegExp(`^\\s*(?:[${MINUS}${EM_DASH}]|to|and|or|through)\\s*[${MINUS}\\p{Sc}]{0,2}$`, 'iu');
const YEAR_DIGITS = /^(?:19|20)\d\d$/;
/** A numeral that is no plain digit. */
const OTHER_NUMERAL = /[^\P{N}0-9]/gu;
const NUMBER_WORD = new RegExp(`(?<![\\p{L}\\p{N}])(?:${NUMBER_WORDS.join('|')})(?![\\p{L}\\p{N}])`, 'giu');
const WEEKDAY = new RegExp(`(?<![\\p{L}\\p{N}])(${WEEKDAY_NAMES.join('|')})s?(?![\\p{L}\\p{N}])`, 'giu');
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

/**
 * The figures of a text whose days are already taken out, in the order written, and the text with every unit that was
 * written after a figure blanked (so a size word that is a figure's size is not read again as a word of its own).
 * @returns {{ figures: { value: number, unit: string, year: boolean }[], sizeWords: string[], rest: string }}
 */
function figuresIn(s) {
  const found = [];
  const sizeWords = [];
  let rest = s;
  for (const m of s.matchAll(DIGITS)) {
    const start = m.index;
    const end = start + m[0].length;
    const ahead = s.slice(0, start);
    const behind = s.slice(end);
    const before = (LETTERS_BEFORE.exec(ahead)?.[0] ?? '').toLowerCase();
    let after = '';
    for (const [written, nameOf] of UNITS_AFTER) {
      const unit = written.exec(behind);
      if (!unit) continue;
      after = nameOf(unit);
      const word = (unit[1] ?? '').toLowerCase();
      if (NUMBER_WORDS.includes(word)) sizeWords.push(word);
      rest = rest.slice(0, end) + ' '.repeat(unit[0].length) + rest.slice(end + unit[0].length);
      break;
    }
    found.push({ start, end, digits: m[0], before, after, negative: before === '' && MINUS_BEFORE.test(ahead) });
  }
  // two figures that share one unit: the first takes the second's ("10 to 12%"), from the last pair back
  for (let i = found.length - 2; i >= 0; i -= 1) {
    const a = found[i];
    const b = found[i + 1];
    if (a.before || a.after || b.before || !SHARED_UNITS.has(b.after) || YEAR_DIGITS.test(a.digits)) continue;
    if (SHARES_BETWEEN.test(s.slice(a.end, b.start))) a.after = b.after;
  }
  const figures = found
    .map((f) => ({
      value: Number(f.digits.replace(/,/g, '')) * (f.negative ? -1 : 1),
      unit: f.before || f.after ? `${f.before}|${f.after}` : '',
      year: !f.before && !f.after && !f.negative && YEAR_DIGITS.test(f.digits),
    }))
    .filter((f) => Number.isFinite(f.value));
  return { figures, sizeWords, rest };
}

/**
 * What a text holds.
 * @returns {{
 *   figures: { value: number, unit: string, year: boolean }[],  in the order written, a repeat kept
 *   days: { year: number|null, month: number, day: number }[],  in the order written
 *   months: number[],     every month named with a capital, a day's month among them
 *   words: string[],      its numbers in words, in small letters, each once: a figure's size word among them
 *   freeWords: string[],  its numbers in words that are no figure's size, in the order written, a repeat kept
 *   weekdays: string[],   its days of the week, in small letters, a repeat kept
 *   glyphs: string[],     its numerals that are no plain digit, a repeat kept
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
  const noDays = s
    .replace(ISO_DAY, (whole, y, m, d) => (keep({ year: Number(y), month: Number(m), day: Number(d) }) ? ' ' : whole))
    .replace(MONTH_THEN_DAY, (whole, name, d, y) => (keep({ year: y ? Number(y) : null, month: MONTH_OF.get(name), day: Number(d) }, name) ? ' ' : whole))
    .replace(DAY_THEN_MONTH, (whole, d, name, y) => (keep({ year: y ? Number(y) : null, month: MONTH_OF.get(name), day: Number(d) }, name) ? ' ' : whole));
  const { figures, sizeWords, rest } = figuresIn(noDays);
  const freeWords = [...rest.matchAll(NUMBER_WORD)].map((m) => m[0].toLowerCase());
  return {
    figures,
    days,
    months: once([...[...rest.matchAll(MONTH)].map((m) => MONTH_OF.get(m[0])), ...dayMonths]),
    words: once([...freeWords, ...sizeWords]),
    freeWords,
    weekdays: [...rest.matchAll(WEEKDAY)].map((m) => m[1].toLowerCase()),
    glyphs: [...rest.matchAll(OTHER_NUMERAL)].map((m) => m[0]),
  };
}

/** The same figure: the same value (its sign in it) and the same unit. */
const sameFigure = (a, b) => a.value === b.value && a.unit === b.unit;
const sameDay = (a, b) => a.month === b.month && a.day === b.day && a.year === b.year;
const same = (a, b) => a === b;
/** Add to a list what it does not hold yet. */
function addNew(list, items, alike = same) {
  for (const item of items) if (!list.some((held) => alike(item, held))) list.push(item);
  return list;
}

/**
 * The numbers and days a stored line holds, for both rules.
 * @param {{ texts: string[], day?: string|null, percent?: number|null }} stored
 *   texts: the stored line's own words, the company's own name already taken out: FIRST the line's text (a figure or a
 *     word it writes twice is held twice), then what repeats it (a test's figure field: only what the text does not
 *     hold is added)
 *   day: the stored test's own day, year-month-day (a date test's day; a price test's close day), or null
 *   percent: a price test's percent, or null
 */
export function storedHoldingsOf({ texts = [], day = null, percent = null } = {}) {
  const [first = numbersIn(''), ...others] = texts.map((t) => numbersIn(textOf(t)));
  const all = [first, ...others];
  const figures = [...first.figures];
  const freeWords = [...first.freeWords];
  const weekdays = [...first.weekdays];
  const glyphs = [...first.glyphs];
  for (const h of others) {
    addNew(figures, h.figures, sameFigure);
    addNew(freeWords, h.freeWords);
    addNew(weekdays, h.weekdays);
    addNew(glyphs, h.glyphs);
  }
  if (Number.isFinite(percent)) addNew(figures, [{ value: percent, unit: '|%', year: false }], sameFigure);
  const days = [];
  const own = dayOf(day);
  addNew(days, [...all.flatMap((h) => h.days), ...(own ? [own] : [])], sameDay);
  return {
    figures,
    days,
    months: once(all.flatMap((h) => h.months)),
    words: once(all.flatMap((h) => h.words)),
    freeWords,
    weekdays,
    glyphs,
  };
}

/**
 * THE REFUSAL'S RULE: the first number or day of `line` that the stored line does not hold, or null.
 *   a figure passes when the stored line holds the same figure: its value, its sign and its unit (a stored "19%"
 *     answers a plain "19%" and "19 percent", and no bare "19"; a stored "Q3" answers no "3"); and a figure written
 *     as a year is passes when it is the year of one of the stored line's days;
 *   a numeral that is no plain digit passes only when the stored line holds the same sign;
 *   a day passes when the stored line holds that month and day (and that year, when the plain line writes one);
 *   a month passes when the stored line names it or one of its days is in it;
 *   a number in words, and a day of the week, pass when the stored line holds the same word.
 * @returns {null | { category: 'digit'|'day'|'month'|'written_out'|'weekday', what: string }}
 */
export function strayNumberOf(line, stored) {
  const wrote = numbersIn(line);
  const years = new Set(stored.days.map((d) => d.year).filter((y) => y !== null));
  const held = (f) => stored.figures.some((s) => sameFigure(s, f)) || (f.year && years.has(f.value));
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

/** Does `wrote` hold each of `stored`, ONE FOR ONE? Two of a kind in the stored line ask for two in the plain one. */
function oneForOne(wrote, stored, alike = same) {
  const left = [...wrote];
  for (const s of stored) {
    const at = left.findIndex((w) => alike(w, s));
    if (at === -1) return false;
    left.splice(at, 1);
  }
  return true;
}

/**
 * THE ROW'S RULE: does `line` keep every number and every day of the stored test? True when the stored test holds none.
 *   every figure, ONE FOR ONE, by its value, its sign and its unit (two stored figures of one value ask for two; a
 *     stored "19%" is not kept by a bare "19", nor a stored "1.2bn" by "1.2", nor a stored "-5%" by "5%");
 *   every day by its month and its day of the month, WRITTEN AS A DAY (a month here and a figure there are no day). A
 *     day's year is not asked for: the same day written as a month and a day is the same day; a year that is written
 *     must be the stored one;
 *   every month it names;
 *   every number in words that is no figure's size, every day of the week and every other numeral, ONE FOR ONE, by
 *     the same word or sign.
 */
export function keepsEach(line, stored) {
  const wrote = numbersIn(line);
  const months = new Set([...wrote.months, ...wrote.days.map((d) => d.month)]);
  return oneForOne(wrote.figures, stored.figures, sameFigure)
    && stored.days.every((s) => wrote.days.some((d) => d.month === s.month && d.day === s.day && (d.year === null || s.year === null || d.year === s.year)))
    && stored.months.every((m) => months.has(m))
    && oneForOne(wrote.freeWords, stored.freeWords)
    && oneForOne(wrote.weekdays, stored.weekdays)
    && oneForOne(wrote.glyphs, stored.glyphs);
}

/** Does a line hold a number or a day, of any kind? The held-out pass counts the plain lines that hold one. */
export function holdsANumber(line) {
  const h = numbersIn(line);
  return h.figures.length + h.days.length + h.months.length + h.words.length + h.weekdays.length + h.glyphs.length > 0;
}
