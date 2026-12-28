// api/_utils/plainLines/tail.js
//
// Plain plan ideas, Part B: THE END OF THE MODEL'S OWN ANSWER, DROPPED BEFORE ANY CHECK (the go of 27 Dec 2026,
// section 3, "the shape, first", point 2). In the plan check the model wrote the ending of its own answer inside the
// last text field 18 times of 25: a closing quote mark and brace, a line break and a brace, a fence of backticks. A
// plain line gets the same treatment as the plan check's sentence (api/_utils/planChecks/paid.js withoutAnswersEnd):
// a tail made only of the plain closing marks ) ] } " ' , backticks and plain white space after the line's end is
// dropped, and counted with its category. Anything else after the line's end stays exactly as written, for the
// checks to refuse.
//
// THIS IS THE PLAN CHECK'S RULE, WRITTEN AGAIN HERE: its function is not exported, and the go allows its use only
// without an edit under api/_utils/planChecks/. The plan check finds where a whole sentence of prose ends, with a walk
// over abbreviations and quotations. A plain line is one clause with no end mark, or one question, so here the line's
// end is where the run of ending characters begins. The two agree on every line the checks then let through; on a
// line with a stray mark before its last word both leave the text as written.
//
// Never dropped, though it is made of nothing else (the plan check's own four):
//   - plain spaces alone: they are trimmed by the checks as they always are, and are no ending;
//   - a mark that closes something the line opened;
//   - a double quote mark right after a figure (65", inches) and an apostrophe right after a word (the farmers'): it
//     may be the word's own;
//   - an ending with no word in front of it, which is no line.
// Pure: reads its argument.

/**
 * What the answer's own ending is made of, and nothing else: the plain closing marks, a backtick, and four kinds of
 * white space (a space, a tab, a line feed, a carriage return). A curly quote mark is not one, nor is a no-break space.
 */
const ENDING_CHAR = /^[)\]}"'` \t\n\r]$/;
const WORD_CHAR = /[\p{L}\p{N}]/u;
/** Characters with no place anywhere in a plain line: with one in front of the ending, the ending is not the answer's alone. */
const NEVER_IN_ONE = /[`\\{}]/;
const OPENER_OF = Object.freeze({ ')': '(', ']': '[' });
/** What a quote mark may stand after when it opens: a space, an opening bracket, a hyphen, a slash, another quote mark. */
const BEFORE_OPENING = /[\s(["'/-]/;

/** The categories a dropped ending is counted in, as the plan check counts them. */
export const TAIL_CATEGORIES = Object.freeze(['closers', 'backticks', 'line_break_then_closers']);

/**
 * What stands open at the end of `head`, and whether a closing mark came with nothing to close: the brackets and the
 * quote marks, oldest first. An apostrophe inside or after a word opens and closes nothing.
 */
function openAtEndOf(head) {
  const chars = [...head];
  const open = [];
  let stray = false;
  const close = (mark) => { const at = open.lastIndexOf(mark); if (at < 0) return false; open.length = at; return true; };
  chars.forEach((c, i) => {
    if (c === '(' || c === '[') open.push(c);
    else if (Object.hasOwn(OPENER_OF, c)) { if (!close(OPENER_OF[c])) stray = true; }
    else if (c === '"') {
      if (close(c)) return;
      // inches: a 65" screen
      if (/\d/.test(chars[i - 1] ?? '')) return;
      open.push(c);
    } else if (c === '\'') {
      const opens = (i === 0 || BEFORE_OPENING.test(chars[i - 1])) && WORD_CHAR.test(chars[i + 1] ?? '');
      if (opens) open.push(c);
      else if (!WORD_CHAR.test(chars[i - 1] ?? '')) close(c);
    }
  });
  return { open, stray };
}

/**
 * The line without the end of the model's own answer.
 * @param {string} line  the field as the model wrote it
 * @returns {{ text: string, dropped: null|'closers'|'backticks'|'line_break_then_closers' }}
 */
export function withoutAnswersEnd(line) {
  const asWritten = { text: line, dropped: null };
  if (typeof line !== 'string') return asWritten;
  const chars = [...line];
  let at = chars.length;
  while (at > 0 && ENDING_CHAR.test(chars[at - 1])) at -= 1;
  const ending = chars.slice(at);
  if (ending.length === 0 || ending.every((c) => c === ' ')) return asWritten;
  const head = chars.slice(0, at).join('');
  if (!WORD_CHAR.test(head)) return asWritten;
  // something with no place in a plain line stands before the ending: the ending is not the answer's alone
  if (NEVER_IN_ONE.test(head)) return asWritten;
  const { open, stray } = openAtEndOf(head);
  if (stray) return asWritten;
  if (ending.some((c) => open.includes(OPENER_OF[c] ?? c))) return asWritten;
  if ((ending[0] === '"' && /\p{N}/u.test(chars[at - 1])) || (ending[0] === '\'' && WORD_CHAR.test(chars[at - 1]))) return asWritten;
  const text = ending.join('');
  return { text: head, dropped: /^[ \t]*[\n\r]/.test(text) ? 'line_break_then_closers' : text.includes('`') ? 'backticks' : 'closers' };
}
