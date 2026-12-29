// api/_utils/plainLines/tail.test.js
//
// Plain plan ideas, Part B: THE END OF THE MODEL'S OWN ANSWER (tail.js), the plan check's trim rule written again in
// this folder with its own rows (the go's section 3). Every line here is filler about kettles and lanterns: none is a
// plain line of a plan (the exam stays blind).

import { describe, it, expect } from 'vitest';
import { withoutAnswersEnd, TAIL_CATEGORIES } from './tail.js';

const LINE = 'the kettle boils more slowly than before';
const ASKED = 'Does the lantern still burn through the night?';

describe('withoutAnswersEnd: a tail made only of plain closing marks, backticks and plain white space is dropped', () => {
  it.each([
    ['a quote mark and a brace', `${LINE}"}`, 'closers'],
    ['a quote mark alone', `${LINE}"`, 'closers'],
    ['a brace alone', `${LINE}}`, 'closers'],
    ['a bracket nothing opened', `${LINE})`, 'closers'],
    ['a square bracket nothing opened', `${LINE}]`, 'closers'],
    ['spaces, then the marks', `${LINE}  " }`, 'closers'],
    ['marks, then spaces', `${LINE}"}   `, 'closers'],
    ['a tab among the marks', `${LINE}"\t}`, 'closers'],
    ['a fence of backticks', `${LINE}\`\`\``, 'backticks'],
    ['a quote mark, then backticks', `${LINE}"\`\`\``, 'backticks'],
    ['a line break, then a brace', `${LINE}\n}`, 'line_break_then_closers'],
    ['a line break alone', `${LINE}\n`, 'line_break_then_closers'],
    ['spaces, a line break, then marks', `${LINE}  \r\n"}`, 'line_break_then_closers'],
    ['a line break, then backticks', `${LINE}\n\`\`\``, 'line_break_then_closers'],
    ['after a question mark', `${ASKED}"}`, 'closers'],
    ['after a question mark, a line break', `${ASKED}\n"}`, 'line_break_then_closers'],
    ['after a figure with a unit', 'the kettle holds 40%"}', 'closers'],
  ])('%s', (_name, written, category) => {
    const out = withoutAnswersEnd(written);
    expect(out.dropped).toBe(category);
    expect(TAIL_CATEGORIES).toContain(category);
    expect(written.startsWith(out.text)).toBe(true);
    // what is left ends where the line's own last character stands
    expect(out.text).toBe(written.includes('?') ? ASKED : out.text.trimEnd());
    expect(out.text).not.toMatch(/["`}\])\s]$/);
  });

  it('the text that is left is the line exactly, not a character more or less', () => {
    expect(withoutAnswersEnd(`${LINE}"}`).text).toBe(LINE);
    expect(withoutAnswersEnd(`${ASKED}\n}`).text).toBe(ASKED);
  });
});

describe('withoutAnswersEnd: what is never dropped', () => {
  it.each([
    ['nothing after the line', LINE],
    ['plain spaces alone: they are trimmed by the checks, and are no ending', `${LINE}   `],
    ['a mark that closes a bracket the line opened', 'the kettle (the old one) boils (again)'],
    ['a mark that closes a quote mark the line opened', 'the kettle is called "old faithful"'],
    ['a line wrapped whole in quote marks', `"${LINE}"`],
    ['an apostrophe right after a word: it may be the word\'s own', 'the lantern is the farmers\''],
    ['a double quote mark right after a figure: inches', 'the kettle is 12"'],
    ['an ending with no word in front of it', '"}'],
    ['an ending with no word in front of it, with spaces', '   "}'],
    ['words after the marks: the marks are not at the end', `${LINE}", "end": "done`],
    ['a curly quote mark is no plain closing mark', `${LINE}\u201D`],
    ['a no-break space is no plain white space', `${LINE}\u00A0`],
    ['a full stop after the marks', `${LINE}".`],
    ['a brace opened inside the line', 'the kettle {old} boils}'],
    ['a backtick inside the line', 'the `kettle` boils"}'],
    ['a backslash inside the line', 'the kettle\\n boils"}'],
    ['a closing mark nothing opened, before the last word', 'the kettle) boils"}'],
    ['not a text at all', null],
    ['an empty field', ''],
  ])('%s', (_name, written) => {
    const out = withoutAnswersEnd(written);
    expect(out.dropped).toBeNull();
    expect(out.text).toBe(written);
  });
});

describe('withoutAnswersEnd: the categories', () => {
  it('are the plan check\'s three', () => {
    expect(TAIL_CATEGORIES).toEqual(['closers', 'backticks', 'line_break_then_closers']);
  });
  it('a line break counts before a backtick, a backtick before a closing mark', () => {
    expect(withoutAnswersEnd(`${LINE}\n\`"}`).dropped).toBe('line_break_then_closers');
    expect(withoutAnswersEnd(`${LINE}"\`}`).dropped).toBe('backticks');
    // a line break that comes after a closing mark is part of a tail that began with the mark
    expect(withoutAnswersEnd(`${LINE}"\n}`).dropped).toBe('closers');
  });
});
