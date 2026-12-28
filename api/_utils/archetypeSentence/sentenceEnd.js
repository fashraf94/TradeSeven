// api/_utils/archetypeSentence/sentenceEnd.js
//
// Beta task 6.1, session 1 — WHERE A SENTENCE ENDS, and what stands after it.
//
// THESE ARE THE PLAN CHECK'S RULES, WRITTEN A SECOND TIME (api/_utils/planChecks/paid.js: its abbreviation list and its
// walk as merged in pull request 1246, and the rule of its trim round as merged in pull request 1249). They are written
// here and not imported because that file does not export the function that drops the ending, the plan check's own guard
// lists every shipped file outside its folder that loads it, and this task may not edit a file of that folder. The walk
// below is that file's walk, statement for statement; this folder's tests hold it on their own rows.
// THREE THINGS DIFFER, on purpose: the abbreviations are the 18 of pull request 1246, without the classes the trim round
// added; "a character nobody can see" is wider (UNSEEN_CHARACTER); and an ending of white space alone has a name of its own.
//
// The length limit lets a model write, inside its last text field, the characters that would close its answer: a quote
// mark and a brace, a bracket, three backticks. So:
//   1. A sentence ends at its end mark, with at most one closing quote mark or bracket that was opened inside it.
//      Anything after that is a TAIL.
//   2. THE ANSWER'S OWN ENDING IS DROPPED, AND ONLY THAT: a tail made only of the plain closing marks ) ] } " ', backticks
//      and plain white space is dropped before any rule reads the sentence, and what kind it was is noted. A closing mark
//      the sentence itself opened is not a tail.
//   3. A tail with anything else in it is refused, never cleaned: a curly quote mark, a word, a field of the answer.
//   4. A character nobody can see is refused wherever it stands in what is left.

/** A string of the characters at these code points. Written by number: this file holds no character an editor could change unseen. */
const at = (...points) => points.map((p) => String.fromCodePoint(p)).join('');

// ── the folding (the house rule of api/_utils/explore/matchRule.js underRule, written out) ──

const SINGLE_QUOTES = new RegExp(`[${at(0x2018, 0x2019, 0x201a, 0x201b)}]`, 'g');
const DOUBLE_QUOTES = new RegExp(`[${at(0x201c, 0x201d, 0x201e, 0x201f)}]`, 'g');
const DASHES = new RegExp(`[\\p{Pd}${at(0x2212)}]`, 'gu');
const SOFT_HYPHEN = new RegExp(at(0xad), 'g');
/** A text with its compatibility forms, quote marks, dashes and spaces folded to the plain ones, and its outer spaces cut. */
export function folded(value) {
  if (typeof value !== 'string') return '';
  return value.normalize('NFKC').replace(SINGLE_QUOTES, '\'').replace(DOUBLE_QUOTES, '"').replace(DASHES, '-').replace(SOFT_HYPHEN, '').replace(/\s+/gu, ' ').trim();
}
/** A sentence with only its brackets, quote marks and dashes folded to the plain ones: every other character stays as written. */
export const marksFolded = (s) => s.replace(/[\p{Ps}\p{Pe}\p{Pi}\p{Pf}\p{Pd}]/gu, (c) => folded(c));

// ── the lists ───────────────────────────────────────────────────────────────

/**
 * The abbreviations whose full stop ends no sentence: the plan check's list as pull request 1246 merged it, closed,
 * matched whole and by case. A full stop after a single capital letter ends nothing either.
 * The plan check's trim round added classes for the news it reads (months cut short, states, companies and offices,
 * titles, "approx."). They are not here: the go names the list of pull request 1246, and every entry widens the limit below.
 * WRITTEN LIMIT: a real second sentence that starts right after one of these, or right after a single capital letter, is
 * not caught by the one-sentence rule.
 */
export const ABBREVIATIONS = Object.freeze(['U.S.', 'U.K.', 'E.U.', 'Inc.', 'Corp.', 'Co.', 'Ltd.', 'vs.', 'No.', 'St.', 'Mr.', 'Ms.', 'Mrs.', 'Dr.', 'Jr.', 'Sr.', 'e.g.', 'i.e.']);
/** The endings of a site's name, the one place where a small letter may follow a full stop with no space. */
const SITE_ENDINGS = /^(?:com|org|net|ai|io|co|gov|edu|tv)(?![\p{L}\p{N}])/u;
/**
 * A character nobody can see: one that draws nothing of its own. Unicode's general categories C (control, format,
 * unassigned, private use, a lone half of a pair), Zl and Zp (the line and paragraph separators) and M (a mark that only
 * changes the letter before it: a variation selector, a joiner, an accent written apart). Tested on the sentence as the
 * model wrote it, before it is folded or its spaces are cut: the rule is to refuse, never to strip. The one thing taken
 * off before it is the answer's own ending, which may hold a tab or a line break and no other such character.
 *
 * WIDER THAN THE PLAN CHECK'S, on purpose (the reader's review, 27 Dec 2026): that one tests Cf and Cc alone, so a line
 * separator inside a sentence passes it, and a mark set inside a word hides the word from a list of words.
 */
export const UNSEEN_CHARACTER = /[\p{C}\p{Zl}\p{Zp}\p{M}]/u;
/**
 * What the answer's own ending is made of, and nothing else: the plain closing marks, a backtick, and four kinds of white
 * space (a space, a tab, a line feed, a carriage return). A curly quote mark is not one, nor is a no-break space.
 */
const ENDING_CHAR = /^[)\]}"'` \t\n\r]$/;
const END_MARK = new RegExp(`[.!?${at(0x2026, 0x3002)}]`);
const WORD_CHAR = /[\p{L}\p{N}]/u;
const IN_WORD = /[\p{L}\p{M}\p{N}&'-]/u;
const OPENER_OF = Object.freeze({ ')': '(', ']': '[' });
/** Characters with no place anywhere in a plain sentence: the first one starts the tail. */
const NEVER_IN_ONE = /[`\\{}]/;
/** What a quote mark may stand after when it opens: a space, an opening bracket, a hyphen, a slash, another quote mark. */
const BEFORE_OPENING = /[\s(["'/-]/;
/** A single capital letter that is a word of its own, or a chain of them: not the last letter of a longer name. */
const LONE_CAPITAL = /(?:^|[\s(["']|(?<=\p{Ll})-)(?:\p{Lu}\.)*\p{Lu}\.$/u;
/** What no plain sentence holds: a field's name in quote marks with its colon and a value, and a web address. */
const DATA_SHAPE = /(["'])[\p{L}\p{N}_-]+\1\s*:\s*(?:["'{[\d]|(?:null|true|false)\b)|[\p{L}\p{N}]+:\/\//u;
/** A year cut short (the '90s): its apostrophe opens no quotation. */
const SHORT_YEAR = /^\d\d(?:s|(?![\p{L}\p{N}-]))/u;
/** What may follow the last word of a sentence that has no end mark: a unit or a mark of the word itself. */
const AFTER_LAST_WORD = new RegExp(`[\\s%+${at(0xae, 0x2122, 0xb0)}\\p{Sc}\\p{M}]`, 'u');

// ── the walk ────────────────────────────────────────────────────────────────

/**
 * WHERE THE SENTENCE ENDS, and what comes after. One walk over the text, for the two rules that ask it:
 *   tail     what follows the sentence's end and is not another sentence, or null. It starts at the first of: whatever
 *            follows an end mark, past at most one closing quote mark or bracket that was opened inside; a closing mark
 *            nothing opened; a brace, a backtick or a backslash; in a sentence with no end mark, anything after its last
 *            word that is not a unit or a closing mark opened inside; and the first DATA_SHAPE, wherever it stands
 *   second   the word before the first end mark that has more words after it, or null: more than one sentence
 * An end mark that ends nothing: the full stop of ABBREVIATIONS and of a single capital letter; a point inside a number
 * ($102.00, 1.5 times); a full stop inside a site's name; and one right before a comma, a semicolon, a colon, a hyphen,
 * a slash or an apostrophe that goes on with a word, when the word before it starts with a capital or is one letter long.
 */
export function endOfSentence(text) {
  const { tail, second } = walkOf(text);
  const shape = tail === null ? text.search(DATA_SHAPE) : -1;
  return { tail: shape < 0 ? tail : text.slice(shape).trim(), second };
}

/** The walk itself. With a tail, `from` is where it starts and `open` the brackets and quote marks still open there. */
function walkOf(text) {
  const chars = [...text];
  const n = chars.length;
  const open = []; // the brackets and quote marks opened and not closed yet, oldest first
  let second = null;
  let passed = -1; // right after the last abbreviation's full stop that was passed over, with no end mark since
  const wordAt = (i) => i < n && WORD_CHAR.test(chars[i]);
  const wordsFrom = (i) => chars.slice(i).some((c) => WORD_CHAR.test(c));
  const pastSpaces = (i) => { let k = i; while (k < n && /\s/.test(chars[k])) k += 1; return k; };
  const wordBefore = (i) => { let k = i; while (k > 0 && IN_WORD.test(chars[k - 1])) k -= 1; return chars.slice(k, i).join(''); };
  const found = (from) => ({ tail: chars.slice(from).join('').trim(), second, from, open });
  const none = () => ({ tail: null, second, from: n, open });
  /** Close the newest open `mark`, and everything opened inside it. False when nothing opened it. */
  const close = (mark) => { const where = open.lastIndexOf(mark); if (where < 0) return false; open.length = where; return true; };
  /** Close with the character at `i`. False when it is no closing mark, or nothing inside the sentence opened it. */
  const closeAt = (i) => /[)\]"']/.test(chars[i] ?? '') && close(OPENER_OF[chars[i]] ?? chars[i]);
  /** Where the abbreviation that the full stop at `i` belongs to ends (one on the list, or a single capital letter); -1 for none. */
  const shortFormEnd = (i) => {
    for (const form of ABBREVIATIONS) {
      for (let k = form.indexOf('.'); k >= 0; k = form.indexOf('.', k + 1)) {
        // it stands whole around this full stop, and is not the end of a longer word
        const start = i - k;
        if (start >= 0 && chars.slice(start, start + form.length).join('') === form && !/[\p{L}\p{M}\p{N}&]/u.test(chars[start - 1] ?? '')) return start + form.length - 1;
      }
    }
    return LONE_CAPITAL.test(chars.slice(0, i + 1).join('')) ? i : -1;
  };
  /** A comma, a hyphen and the like at `i`, with a word right after it or after a space. */
  const goesOn = (i) => /[,;:/'-]/.test(chars[i] ?? '') && wordAt(pastSpaces(i + 1));

  for (let i = 0; i < n; i += 1) {
    const c = chars[i];
    if (NEVER_IN_ONE.test(c)) return found(i);
    if (c === '(' || c === '[') { open.push(c); continue; }
    if (Object.hasOwn(OPENER_OF, c)) { if (!closeAt(i)) return found(i); continue; }
    if (c === '"') {
      if (close(c)) continue;
      if ((i === 0 || BEFORE_OPENING.test(chars[i - 1])) && !/\s/.test(chars[i + 1] ?? ' ') && wordsFrom(i + 1)) { open.push(c); continue; }
      // inches: a figure, the mark, then a space or a hyphen and a word
      if (/\d/.test(chars[i - 1] ?? '') && /[\s-]/.test(chars[i + 1] ?? '') && wordAt(i + 2)) continue;
      return found(i);
    }
    if (c === '\'') {
      // before a word it opens, or it is inside a word, or it stands for the first half of a year
      if (wordAt(i + 1)) { if ((i === 0 || BEFORE_OPENING.test(chars[i - 1])) && !SHORT_YEAR.test(chars.slice(i + 1).join(''))) open.push(c); continue; }
      if (close(c)) continue;
      if (!wordsFrom(i + 1) && !END_MARK.test(chars[i + 1] ?? '')) return found(i); // a word's own: the plans' dates, the plans'.
      continue;
    }
    if (!END_MARK.test(c)) continue;

    let next = i + 1;
    while (next < n && END_MARK.test(chars[next])) next += 1;
    const oneStop = c === '.' && next === i + 1;
    const formEnd = oneStop ? shortFormEnd(i) : -1;
    if (formEnd > i) continue; // the first full stop of "U.S." or "e.g."
    if (formEnd === i && wordsFrom(next)) {
      // the sentence goes on: a space, a capital or a figure, a closing mark (the walk asks whether it was opened), or a
      // comma and the like with a word after it
      if (!/[\s\p{Lu}\p{N})\]"]/u.test(chars[next]) && !goesOn(next)) return found(next);
      passed = i + 1;
      continue;
    }
    if (oneStop && wordAt(next)) {
      const inNumber = /\d/.test(chars[next]) && (i === 0 || /[\d\s(+\p{Sc}-]/u.test(chars[i - 1]));
      const inName = /\p{Ll}/u.test(chars[next]) && (/^\p{Ll}$/u.test(wordBefore(i)) || SITE_ENDINGS.test(chars.slice(next).join('')));
      if (!inNumber && !inName) return found(next);
      continue;
    }
    const word = wordBefore(i);
    if (closeAt(next)) next += 1;
    if (!wordsFrom(next)) {
      const rest = found(next);
      return rest.tail === '' ? none() : rest;
    }
    if (/\s/.test(chars[next])) {
      second ??= word;
      passed = -1;
    } else {
      if (!(goesOn(next) && (/^\p{Lu}/u.test(word) || [...word].length === 1))) return found(next);
      passed = i + 1;
    }
    i = next - 1;
  }

  // no end mark at the end. An abbreviation was the last to have one: that was the end, and this is what follows it
  if (passed >= 0) return found(passed);
  // and none before: after the last word, only its own unit and the closing marks opened before it
  const last = chars.findLastIndex((c) => WORD_CHAR.test(c));
  const stray = chars.findIndex((c, i) => i > last && !AFTER_LAST_WORD.test(c) && !/[)\]}"']/.test(c));
  return stray < 0 ? none() : found(last + 1);
}

// ── the answer's own ending ─────────────────────────────────────────────────

/**
 * The sentence without the end of the model's own answer. What follows the sentence's end is dropped only when every
 * character of it is an ENDING_CHAR; else the text stays exactly as written, for the rules to refuse. Plain spaces alone
 * are no ending: they are cut as they always were.
 * Never dropped, though it is made of nothing else: a mark that closes something the sentence opened; a quote mark right
 * after a figure of any kind (inches) or right after a word (the plans') where no end mark stands between them, since
 * it may be the word's own; and an ending with no word in front of it, which is no sentence.
 * What was dropped is named: `white_space` when it held no mark at all (a tab or a line break after the end), else
 * `line_break_then_closers` when a line break came first, else `backticks` when it held one, else `closers`.
 * @returns {{ text: string, dropped: null|'closers'|'backticks'|'line_break_then_closers'|'white_space' }}
 */
export function withoutAnswersEnd(line) {
  const asWritten = { text: line, dropped: null };
  const chars = [...line];
  const plain = marksFolded(line);
  if ([...plain].length !== chars.length) return asWritten; // the walk's places are the text's own, or nothing is dropped
  const walk = walkOf(plain);
  // a tail starts right behind the last character a reader sees: white space before its first mark is part of it
  let from = walk.from;
  while (from > 0 && (/\s/.test(chars[from - 1]) || UNSEEN_CHARACTER.test(chars[from - 1]))) from -= 1;
  const ending = chars.slice(from);
  if (!ending.every((c) => ENDING_CHAR.test(c)) || ending.every((c) => c === ' ')) return asWritten;
  if (!chars.slice(0, from).some((c) => WORD_CHAR.test(c))) return asWritten;
  if (walk.tail !== null && ending.some((c) => walk.open.includes(OPENER_OF[c] ?? c))) return asWritten;
  if ((ending[0] === '"' && /\p{N}/u.test(chars[from - 1])) || (ending[0] === '\'' && WORD_CHAR.test(chars[from - 1]))) return asWritten;
  const text = ending.join('');
  const kind = !/\S/.test(text) ? 'white_space' : /^[ \t]*[\n\r]/.test(text) ? 'line_break_then_closers' : text.includes('`') ? 'backticks' : 'closers';
  return { text: chars.slice(0, from).join(''), dropped: kind };
}

// ── one word beside a reason ────────────────────────────────────────────────

/** The kind of the first character nobody can see: a line break, a tab, or any other. */
export function unseenKindOf(line) {
  const c = line.match(UNSEEN_CHARACTER)[0];
  if (c === '\t') return 'tab';
  return [0x0a, 0x0b, 0x0c, 0x0d, 0x85, 0x2028, 0x2029].includes(c.codePointAt(0)) ? 'line_break' : 'other';
}
/**
 * The word before the end mark of a first sentence: a capital and at most four letters (it may be an abbreviation that
 * is not on the list: "Dec. 21"), or any other.
 */
export const secondKindOf = (word) => (/^\p{Lu}/u.test(word) && (word.match(/\p{L}/gu) ?? []).length <= 4 ? 'after_abbreviation' : 'other');
