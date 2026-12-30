// api/_utils/planChecks/__fixtures__/judgeBeforeWordRound.js
//
// THE JUDGE OF THE CHECK'S SENTENCE AS IT WAS BEFORE THE WORD ROUND: paid.js of main e647a25ae (29 Dec 2026), from the rule
// on the plan's words to lineCheckOf, letter for letter. Frozen: never edited, and loaded by no shipped file.
// sentenceClasses.test.js runs it beside today's over every sentence of the folder's tests, because the round's promise is
// that it only refuses more: no sentence this judge refuses may be kept by today's. The shared rules it calls are the live
// ones: that round changed none of them.

import { keptLinesOf, wordsFailOf } from '../../sharedResearch/form.js';
import { RESEARCH_SESSION_UNIVERSE } from '../../sharedResearch/sessionUniverse.js';
import { strayTickersOf } from '../../sharedResearch/stepSchema.js';
import { underRule } from '../../explore/matchRule.js';
import { LINE_MAX_CHARS, droppedOf, hasText, removedOf } from '../model.js';

/**
 * What the model's sentence may not speak of: the plan, its wrong-if and the player. Whether a plan has ended, and
 * whether a wrong-if was met, are code's alone to say (rule 7); the sentence is about the item.
 */
const PLAN_WORDS = /\bwrong[\s-]?ifs?\b|\byou(?:rs?)?\b|\b(?:this|the|that) plan\b|\bplan (?:has|is|was|will)\b/i;
/**
 * The abbreviations whose full stop does not end a sentence (a full stop after a single capital letter does not either).
 * Matched whole and by case: "PepsiCo." and "said no." are not on it. None that also ends ordinary sentences is added.
 * WRITTEN LIMIT: a real second sentence that starts right after one of these, or right after a single capital letter, is
 * not caught by the one-sentence rule. Every other word rule still reads the whole text: some of them stop at a full
 * stop, so they read the sentence once more without the full stops that end nothing (lineCheckOf).
 */
export const ABBREVIATIONS_BY_CLASS = Object.freeze({
  // the brief of 25 Dec 2026
  first: Object.freeze(['U.S.', 'U.K.', 'E.U.', 'Inc.', 'Corp.', 'Co.', 'Ltd.', 'vs.', 'No.', 'St.', 'Mr.', 'Ms.', 'Mrs.', 'Dr.', 'Jr.', 'Sr.', 'e.g.', 'i.e.']),
  // the brief of 27 Dec 2026, class by class. May has no short form
  months: Object.freeze(['Jan.', 'Feb.', 'Mar.', 'Apr.', 'Jun.', 'Jul.', 'Aug.', 'Sep.', 'Sept.', 'Oct.', 'Nov.', 'Dec.']),
  // as news desks write them; a chain of capitals ("N.Y.", "D.C.") needs no entry, and the states never cut short have none
  states: Object.freeze(['Ala.', 'Ariz.', 'Ark.', 'Calif.', 'Colo.', 'Conn.', 'Del.', 'Fla.', 'Ga.', 'Ill.', 'Ind.', 'Kan.', 'Ky.', 'La.', 'Md.', 'Mass.', 'Mich.', 'Minn.', 'Miss.', 'Mo.', 'Mont.',
    'Neb.', 'Nev.', 'Okla.', 'Ore.', 'Pa.', 'Tenn.', 'Tex.', 'Vt.', 'Va.', 'Wash.', 'Wis.', 'Wyo.']),
  companiesAndOffices: Object.freeze(['Bros.', 'Cos.', 'Hldgs.', 'Grp.', 'Intl.', 'Mfg.', 'Assn.', 'Assoc.', 'Dept.', 'Div.', 'Govt.', 'Natl.', 'Univ.']),
  titles: Object.freeze(['Gov.', 'Sen.', 'Rep.', 'Prof.', 'Sens.', 'Reps.', 'Gen.', 'Lt.', 'Rev.', 'Hon.', 'Messrs.']),
  amounts: Object.freeze(['approx.', 'Approx.']),
});
export const ABBREVIATIONS = Object.freeze(Object.values(ABBREVIATIONS_BY_CLASS).flat());
/** The endings of a site's name, the one place where a small letter may follow a full stop with no space ("Booking.com"). */
const SITE_ENDINGS = /^(?:com|org|net|ai|io|co|gov|edu|tv)(?![\p{L}\p{N}])/u;
/**
 * A character nobody can see: Unicode's general categories Cf (format) and Cc (control), and no other. Tested on the
 * sentence as the model wrote it, before it is folded or its spaces are trimmed: that would drop a byte-order mark at
 * either end, and the rule is to refuse, never to strip. The one thing taken off before it is the answer's own ending
 * (withoutAnswersEnd), which may hold a tab or a line break and no other such character.
 */
const UNSEEN_CHARACTER = /[\p{Cf}\p{Cc}]/u;
/** Why a sentence that holds one is not kept. Counted with the other reasons a sentence is replaced by code's line. */
export const INVISIBLE_CHARACTER = 'invisible_character';
/** Why a sentence with anything but the answer's own ending after its end is not kept. */
export const STRAY_TAIL = 'stray_tail';
/** Why no sentence of the model's is judged on a report: the line is code's (not a refusal: it is counted apart). */
export const REPORT_LINE_IS_CODES = 'report_line_is_codes';

/**
 * What the answer's own ending is made of, and nothing else: the plain closing marks, a backtick, and four kinds of white
 * space (a space, a tab, a line feed, a carriage return). A curly quote mark is not one, nor is a no-break space.
 */
const ENDING_CHAR = /^[)\]}"'` \t\n\r]$/;
const END_MARK = /[.!?\u2026\u3002]/;
const WORD_CHAR = /[\p{L}\p{N}]/u;
const IN_WORD = /[\p{L}\p{M}\p{N}&'-]/u;
const OPENER_OF = Object.freeze({ ')': '(', ']': '[' });
/** Characters with no place anywhere in a plain sentence: the first one starts the tail. */
const NEVER_IN_ONE = /[`\\{}]/;
/** What a quote mark may stand after when it opens: a space, an opening bracket, a hyphen, a slash, another quote mark. */
const BEFORE_OPENING = /[\s(["'/-]/;
/**
 * A single capital letter that is a word of its own, or a chain of them ("J.P.", "U.S.A.", "the chief-J. Smith" where a
 * long dash stood): not the last letter of "10-K." or "P/E.".
 */
const LONE_CAPITAL = /(?:^|[\s(["']|(?<=\p{Ll})-)(?:\p{Lu}\.)*\p{Lu}\.$/u;
/** What no plain sentence holds: a field's name in quote marks with its colon and a value ("verdict": "strained"), and a web address. */
const DATA_SHAPE = /(["'])[\p{L}\p{N}_-]+\1\s*:\s*(?:["'{[\d]|(?:null|true|false)\b)|[\p{L}\p{N}]+:\/\//u;
/** A year cut short (the '90s, fiscal '27): its apostrophe opens no quotation. */
const SHORT_YEAR = /^\d\d(?:s|(?![\p{L}\p{N}-]))/u;
/** What may follow the last word of a sentence that has no end mark: a unit or a mark of the word itself. */
const AFTER_LAST_WORD = /[\s%+\u00ae\u2122\u00b0\p{Sc}\p{M}]/u;

/**
 * WHERE THE SENTENCE ENDS, and what comes after. One walk over the text, for the two rules that ask it:
 *   tail     what follows the sentence's end and is not another sentence, or null. It starts at the first of: whatever
 *            follows an end mark, past at most one closing quote mark or bracket that was opened inside; a closing mark
 *            nothing opened; a brace, a backtick or a backslash (none has a place in a plain sentence, so a brace is
 *            never the one closing mark allowed); in a sentence with no end mark, anything after its last word that is not
 *            a unit or a closing mark opened inside; and the first DATA_SHAPE, wherever it stands
 *   second   the word before the first end mark that has more words after it, or null: more than one sentence
 * An end mark that ends nothing: the full stop of ABBREVIATIONS and of a single capital letter; a point inside a number;
 * a full stop inside a site's name; and one right before a comma, a semicolon, a colon, a hyphen, a slash or an
 * apostrophe that goes on with a word, when the word before it starts with a capital or is one letter long (an
 * abbreviation that is not on the list: "Fresno, Calif., plant", "9 a.m., they said"). A sentence that passed an
 * abbreviation has to reach an end mark of its own: with none, the abbreviation's full stop was the end, and what
 * follows it is a tail.
 * WRITTEN LIMITS: words after the last word of a sentence with no end mark at all; words that end in an end mark of their
 * own, after an abbreviation or after a capital word's full stop and a comma ("at Ford., null."); a site's ending glued
 * to the full stop ("tractors.com").
 */
export function endOfSentence(text) {
  const { tail, second } = walkOf(text);
  const at = tail === null ? text.search(DATA_SHAPE) : -1;
  return { tail: at < 0 ? tail : text.slice(at).trim(), second };
}
/**
 * The sentence without the full stops that end nothing: "in the U_S_ could fall". Only for the rules that stop at a full
 * stop. A figure keeps its point: "$1.5 billion" read as "$1_5 billion" would name a price.
 */
function withoutInnerStops(text) {
  const inner = new Set(walkOf(text).inner);
  return [...text].map((c, i) => (inner.has(i) ? '_' : c)).join('');
}
/**
 * The walk itself. `inner`: where the full stops of abbreviations and of sites' names stand (not the points of figures).
 * With a tail, `at` is where it starts and `open` the brackets and quote marks still open there.
 */
function walkOf(text) {
  const chars = [...text];
  const n = chars.length;
  const open = []; // the brackets and quote marks opened and not closed yet, oldest first
  const inner = [];
  let second = null;
  let passed = -1; // right after the last abbreviation's full stop that was passed over, with no end mark since
  const wordAt = (i) => i < n && WORD_CHAR.test(chars[i]);
  const wordsFrom = (i) => chars.slice(i).some((c) => WORD_CHAR.test(c));
  const pastSpaces = (i) => { let k = i; while (k < n && /\s/.test(chars[k])) k += 1; return k; };
  const wordBefore = (i) => { let k = i; while (k > 0 && IN_WORD.test(chars[k - 1])) k -= 1; return chars.slice(k, i).join(''); };
  const found = (from) => ({ tail: chars.slice(from).join('').trim(), second, inner, at: from, open });
  /** Close the newest open `mark`, and everything opened inside it. False when nothing opened it. */
  const close = (mark) => { const at = open.lastIndexOf(mark); if (at < 0) return false; open.length = at; return true; };
  /** Close with the character at `i`. False when it is no closing mark, or nothing inside the sentence opened it. */
  const closeAt = (i) => /[)\]"']/.test(chars[i] ?? '') && close(OPENER_OF[chars[i]] ?? chars[i]);
  /** Where the abbreviation that the full stop at `i` belongs to ends (one on the list, or a single capital letter); -1 for none. */
  const shortFormEnd = (i) => {
    for (const form of ABBREVIATIONS) {
      for (let k = form.indexOf('.'); k >= 0; k = form.indexOf('.', k + 1)) {
        // it stands whole around this full stop, and is not the end of a longer word
        const at = i - k;
        if (at >= 0 && chars.slice(at, at + form.length).join('') === form && !/[\p{L}\p{M}\p{N}&]/u.test(chars[at - 1] ?? '')) return at + form.length - 1;
      }
    }
    return LONE_CAPITAL.test(chars.slice(0, i + 1).join('')) ? i : -1;
  };
  /** A comma, a hyphen and the like at `i`, with a word right after it or after a space. */
  const goesOn = (i) => /[,;:/'-]/.test(chars[i] ?? '') && wordAt(pastSpaces(i + 1));
  /** Pass over the full stop at `i`, which ends nothing. */
  const passOver = (i) => { inner.push(i); passed = i + 1; };

  for (let i = 0; i < n; i += 1) {
    const c = chars[i];
    if (NEVER_IN_ONE.test(c)) return found(i);
    if (c === '(' || c === '[') { open.push(c); continue; }
    if (Object.hasOwn(OPENER_OF, c)) { if (!closeAt(i)) return found(i); continue; }
    if (c === '"') {
      if (close(c)) continue;
      if ((i === 0 || BEFORE_OPENING.test(chars[i - 1])) && !/\s/.test(chars[i + 1] ?? ' ') && wordsFrom(i + 1)) { open.push(c); continue; }
      // inches: a 65" screen, a 65"-wide one
      if (/\d/.test(chars[i - 1] ?? '') && /[\s-]/.test(chars[i + 1] ?? '') && wordAt(i + 2)) continue;
      return found(i);
    }
    if (c === '\'') {
      // before a word it opens, or it is inside a word, or it stands for the first half of a year
      if (wordAt(i + 1)) { if ((i === 0 || BEFORE_OPENING.test(chars[i - 1])) && !SHORT_YEAR.test(chars.slice(i + 1).join(''))) open.push(c); continue; }
      if (close(c)) continue;
      if (!wordsFrom(i + 1) && !END_MARK.test(chars[i + 1] ?? '')) return found(i); // the farmers' orders, the farmers'. are a word's own
      continue;
    }
    if (!END_MARK.test(c)) continue;

    let next = i + 1;
    while (next < n && END_MARK.test(chars[next])) next += 1;
    const oneStop = c === '.' && next === i + 1;
    const formEnd = oneStop ? shortFormEnd(i) : -1;
    if (formEnd > i) { inner.push(i); continue; } // the first full stop of "U.S." or "e.g."
    if (formEnd === i && wordsFrom(next)) {
      // the sentence goes on: a space, a capital or a figure ("J.P.Morgan", "No.1"), a closing mark (the walk asks whether
      // it was opened), or a comma and the like with a word after it
      if (!/[\s\p{Lu}\p{N})\]"]/u.test(chars[next]) && !goesOn(next)) return found(next);
      passOver(i);
      continue;
    }
    if (oneStop && wordAt(next)) {
      const inNumber = /\d/.test(chars[next]) && (i === 0 || /[\d\s(+\p{Sc}-]/u.test(chars[i - 1]));
      const inName = /\p{Ll}/u.test(chars[next]) && (/^\p{Ll}$/u.test(wordBefore(i)) || SITE_ENDINGS.test(chars.slice(next).join('')));
      if (!inNumber && !inName) return found(next);
      if (inName) inner.push(i);
      continue;
    }
    const word = wordBefore(i);
    if (closeAt(next)) next += 1;
    if (!wordsFrom(next)) {
      const rest = found(next);
      return rest.tail === '' ? { tail: null, second, inner } : rest;
    }
    if (/\s/.test(chars[next])) {
      second ??= word;
      passed = -1;
    } else {
      if (!(goesOn(next) && (/^\p{Lu}/u.test(word) || [...word].length === 1))) return found(next);
      passOver(i);
    }
    i = next - 1;
  }

  // no end mark at the end. An abbreviation was the last to have one: that was the end, and this is what follows it
  if (passed >= 0) return found(passed);
  // and none before: after the last word, only its own unit and the closing marks opened before it
  const last = chars.findLastIndex((c) => WORD_CHAR.test(c));
  const stray = chars.findIndex((c, i) => i > last && !AFTER_LAST_WORD.test(c) && !/[)\]}"']/.test(c));
  return stray < 0 ? { tail: null, second, inner } : found(last + 1);
}

/** A sentence with only its brackets, quote marks and dashes folded to the plain ones: every other character stays as written. */
const marksFolded = (s) => s.replace(/[\p{Ps}\p{Pe}\p{Pi}\p{Pf}\p{Pd}]/gu, (c) => underRule(c));

/**
 * The sentence without the end of the model's own answer (the ruling of 27 Dec 2026). What follows the sentence's end is
 * dropped only when every character of it is an ENDING_CHAR; else the text stays exactly as written, for the rules below
 * to refuse. Plain spaces alone are no ending: they are trimmed as they always were.
 * Never dropped, though it is made of nothing else: a mark that closes something the sentence opened; a quote mark right
 * after a figure of any kind (65", inches) or after a word (the farmers') where no end mark stands between them, since it may be the
 * word's own; and an ending with no word in front of it, which is no sentence.
 * @returns {{ text: string, dropped: null|'closers'|'backticks'|'line_break_then_closers' }}
 */
function withoutAnswersEnd(line) {
  const asWritten = { text: line, dropped: null };
  const chars = [...line];
  const folded = marksFolded(line);
  if ([...folded].length !== chars.length) return asWritten; // the walk's places are the text's own, or nothing is dropped
  const walk = walkOf(folded);
  // a tail starts right behind the last character a reader sees: white space before its first mark is part of it
  let at = walk.tail === null ? chars.length : walk.at;
  while (at > 0 && (/\s/.test(chars[at - 1]) || UNSEEN_CHARACTER.test(chars[at - 1]))) at -= 1;
  const ending = chars.slice(at);
  if (!ending.every((c) => ENDING_CHAR.test(c)) || ending.every((c) => c === ' ')) return asWritten;
  if (!chars.slice(0, at).some((c) => WORD_CHAR.test(c))) return asWritten;
  if (walk.tail !== null && ending.some((c) => walk.open.includes(OPENER_OF[c] ?? c))) return asWritten;
  if ((ending[0] === '"' && /\p{N}/u.test(chars[at - 1])) || (ending[0] === '\'' && WORD_CHAR.test(chars[at - 1]))) return asWritten;
  const text = ending.join('');
  return { text: chars.slice(0, at).join(''), dropped: /^[ \t]*[\n\r]/.test(text) ? 'line_break_then_closers' : text.includes('`') ? 'backticks' : 'closers' };
}

/** The kind of the first character nobody can see: a tab, a line break by what comes after it (white space passed over), or any other. */
function unseenKindOf(line) {
  const m = line.match(UNSEEN_CHARACTER);
  if (m[0] === '\t') return 'tab';
  if (!/[\n\v\f\r\u0085]/.test(m[0])) return 'other';
  const [after = ''] = line.slice(m.index).replace(/^[\s\u0085]+/u, '');
  return WORD_CHAR.test(after) ? 'line_break_then_word' : 'line_break_then_other';
}
/** The word before the end mark: a capital and at most four letters (it may be an abbreviation that is not on the list), or any other. */
const secondKindOf = (word) => (/^\p{Lu}/u.test(word) && (word.match(/\p{L}/gu) ?? []).length <= 4 ? 'after_short_capital_word' : 'other');

/** The letters a share class is written with ("BRK-B"). */
const SHARE_CLASSES = Object.freeze([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']);
/** No symbol at all: handed this, the shared rule gives back every ticker-shaped word of a text. */
const NO_SYMBOL = Object.freeze({ has: () => false });
/**
 * The universe the ticker rule is handed: the check's own, and a word in capitals that stands in the handed item's own
 * text and is no symbol on the research directory ("the FAA", "BMW", "NASA": the ruling of 27 Dec 2026). A word that IS a
 * symbol there and not on the check's list is another stock's ticker, and is refused as before, item or no item. So is a
 * word whose share classes alone are symbols: of "MOG/B" the ticker rule reads "MOG", and the list holds "MOG-A" and "MOG-B".
 */
function withItemWords(universe, itemText) {
  const inItem = new Set(strayTickersOf(itemText, NO_SYMBOL));
  const isSymbol = (s) => universe.has(s) || RESEARCH_SESSION_UNIVERSE.has(s);
  const isAStocks = (s) => isSymbol(s) || SHARE_CLASSES.some((c) => isSymbol(`${s}-${c}`));
  return {
    has: (s) => universe.has(s),
    allowsWord: (w) => universe.allowsWord?.(w) === true || (inItem.has(w) && !isAStocks(w.replace('.', '-'))),
  };
}

/**
 * What stands after a company's name on a list of stocks and is no part of what the company is called: its legal form and
 * its kind of share ("HP Inc", "Deere & Company", "CoreWeave, Inc. Class A Common Stock").
 */
const LEGAL_FORM = /(?:,?\s+(?:&\s*|and\s+)?(?:Inc|Incorporated|Corp|Corporation|Co|Company|Ltd|Limited|plc|p\.l\.c|N\.?V|S\.?A|AG|SE|L\.?P|LLC|LLP|Class [A-Z]|(?:Common|Ordinary|American Depositary) (?:Stock|Shares?)|ADS|ADR)\.?)+$/i;
/** A name stands whole: no letter, figure or mark of a longer word or of an amount beside it ("3M" is not in "$3M" or "13M"). */
const RIGHT_BEFORE_A_NAME = /[\p{L}\p{M}\p{N}\p{Sc}&.-]$/u;
const RIGHT_AFTER_A_NAME = /^(?:[\p{L}\p{M}\p{N}&%]|[.,-]\p{N}|[.-]\p{Lu})/u;
/**
 * The sentence with the plan's own company name set aside (the ruling of 27 Dec 2026: the name always passes, whatever
 * marks it holds). The name as the plan writes it, and the same without its legal form, each become one plain word of the
 * same length that stands nowhere else in the sentence; `back` puts the name back, letter for letter, and `backUnstopped` without
 * the end marks it holds, which end nothing. Null when the plan has no name or the sentence does not hold it.
 */
function withNameAside(line, name) {
  if (!hasText(name) || UNSEEN_CHARACTER.test(name.trim())) return null;
  const whole = name.trim();
  const put = [];
  let text = line;
  for (const form of new Set([whole, whole.replace(LEGAL_FORM, '')])) {
    const first = ['Q', 'X', 'Z', 'J'].find((c) => !text.includes(`${c}z`));
    if (form.length < 2 || first === undefined) continue;
    const word = first.padEnd(form.length, 'z');
    let out = '';
    let from = 0;
    for (let at = text.indexOf(form); at >= 0; at = text.indexOf(form, from)) {
      const end = at + form.length;
      const stands = !RIGHT_BEFORE_A_NAME.test(text.slice(0, at)) && !RIGHT_AFTER_A_NAME.test(text.slice(end));
      out += text.slice(from, at) + (stands ? word : form);
      from = end;
    }
    if (from === 0) continue;
    text = out + text.slice(from);
    put.unshift([word, form]);
  }
  const putBack = (t, written) => put.reduce((s, [word, form]) => s.split(word).join(written(form)), t);
  return text === line ? null : {
    text, names: put.map(([, form]) => form), back: (t) => putBack(t, (form) => form), backUnstopped: (t) => putBack(t, (form) => form.replace(/[.!?]/g, ' ')),
  };
}

/**
 * The model's one sentence, held to this task's own rules and then to the form's word rules. Kept only when it holds
 * no character nobody can see, has nothing after its end, is one sentence, speaks of the item and not of the plan, and
 * every unit of it passes the form's rules; else `{ text: null, removed }` with why (and, for three of the reasons, one
 * word from a closed list: model.js REMOVED_CATEGORIES), the length and a hash, never its words.
 * The answer's own ending is dropped before any of that, and `dropped` says so (model.js droppedOf), whether the sentence
 * is then kept or refused: a refusal is never hidden by it. A removed sentence's length and hash are those of the
 * sentence that was judged, without that ending.
 * A sentence that is refused and holds the plan's own company name is read once more with the name set aside, and that
 * reading stands: the name's capitals, figure or marks refuse nothing, and nothing else is let by. A sentence that is
 * kept without this is never read twice.
 * @param {string} line
 * @param {{ universe: { has: Function }, itemText: string, itemDate?: string|null, planName?: string|null }} p
 */
export function lineCheckOf(line, p) {
  if (!hasText(line)) return { text: null, removed: [removedOf('no_line', '')] };
  const asWritten = trimmedAndJudged(line, p);
  const aside = asWritten.text === null ? withNameAside(line, p.planName) : null;
  return aside === null ? asWritten : trimmedAndJudged(aside.text, { ...p, aside });
}
function trimmedAndJudged(line, p) {
  const { text, dropped } = withoutAnswersEnd(line);
  return { ...judgedOf(text, p), ...(dropped === null ? {} : { dropped: droppedOf(dropped) }) };
}
const AS_IT_IS = (text) => text;
/** The form's own date rule, asked of a text and of nothing else in it. */
const namesADate = (text) => keptLinesOf(text, { scan: { universe: { has: () => true } }, noDates: true }).removed.includes('names_a_date');
/**
 * The rules themselves, on the sentence without the answer's own ending. `aside`: withNameAside's, when the plan's name was
 * set aside. What is kept, a removed sentence's length and hash, and the last reading of every word rule and of the date
 * rule are of the sentence with the name in it: neither is blind to the words beside the name. (A name that itself holds a
 * date word is a name, and passes.)
 */
function judgedOf(line, { universe, itemText, itemDate = null, aside = null }) {
  const back = aside === null ? AS_IT_IS : aside.back;
  // first of all, and before it is trimmed or folded: the length and the hash are those of the string that is read here
  if (UNSEEN_CHARACTER.test(line)) return { text: null, removed: [removedOf(INVISIBLE_CHARACTER, back(line), unseenKindOf(line))] };
  // then its end, on the sentence folded and on the sentence with only its marks folded (a small raised figure after the
  // full stop reads as a plain digit once folded)
  const read = [underRule(line).trim(), marksFolded(line.trim())];
  const walks = read.map(endOfSentence);
  if (walks.some((w) => w.tail !== null)) return { text: null, removed: [removedOf(STRAY_TAIL, back(line), 'other')] };
  const held = [{ fact: itemText, ...(itemDate ? { at: `${itemDate}T12:00:00.000Z` } : {}) }];
  const kept = keptLinesOf(line, { scan: { universe: withItemWords(universe, itemText) }, held, max: LINE_MAX_CHARS, noDates: true });
  if (!(kept.removed.length === 0 && hasText(kept.text))) return { text: null, removed: kept.removedText.map((r) => removedOf(r.code, back(r.text))) };
  // the form's rules passed; now this task's own two, on the sentence AS IT WILL BE STORED, folded (dashes of every
  // kind to a hyphen, every kind of space to one space): an unusual hyphen or a doubled space hides nothing. The
  // length and the hash kept for a removed sentence stay those of the sentence as it was judged, before it is folded.
  const own = back(line.trim());
  const folded = underRule(kept.text);
  if (PLAN_WORDS.test(back(folded)) || PLAN_WORDS.test(own)) return { text: null, removed: [removedOf('plan_words', own)] };
  const second = [endOfSentence(folded), ...walks].find((w) => w.second !== null);
  if (second) return { text: null, removed: [removedOf('more_than_one_sentence', own, secondKindOf(second.second))] };
  // Some of the form's rules look from one word to another and stop at a full stop: a forecast with an abbreviation in
  // the middle ("shares in the U.S. could fall") passed them. So its word rules read the sentence once more, folded and
  // without the full stops that end nothing
  const unstopped = withoutInnerStops(read[0]);
  const why = wordsFailOf(unstopped) || (aside === null ? null : wordsFailOf(back(read[0])) || wordsFailOf(aside.backUnstopped(unstopped))
    || (namesADate(back(read[0])) && !aside.names.some(namesADate) ? 'names_a_date' : null));
  if (why) return { text: null, removed: [removedOf(why, own)] };
  return { text: back(kept.text), removed: [] };
}
