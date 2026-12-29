// api/_utils/planChecks/sentence.test.js
//
// THE MODEL'S ONE SENTENCE, AFTER THE GATE B SITTING (beta task 3.2; the plan thread's brief of 25 Dec 2026):
//   1  where the characters after the sentence come from: made-up vendor replies through the real reading code
//   2  a sentence with anything after its end is refused (`stray_tail`), but for the end of the model's own answer: closing
//      marks, backticks and white space are dropped and counted (`tail_dropped`; the plan thread's brief of 27 Dec 2026)
//   3  an abbreviation's full stop is not the sentence's end; two real sentences are still refused
//   4  one word from a closed list beside the reason
//   5  a capital word of the handed item's own, and the plan's own company name, are no stray ticker (27 Dec 2026)
//
// No model is called and nothing leaves the file: every reply is written here. Characters that are hard to see or to
// tell apart are built from their numbers.

import { describe, it, expect } from 'vitest';
import { ABBREVIATIONS, ABBREVIATIONS_BY_CLASS, STRAY_TAIL, checkStepTwo, endOfSentence, lineCheckOf, stepTwoRequestOf } from './paid.js';
import { DROPPED_CATEGORIES, REMOVED_CATEGORIES, TAIL_DROPPED, droppedOf, removedOf, sha256 } from './model.js';
import { stepAnswerOf } from './spend.js';
import { runTurn } from '../sharedResearch/modelTurn.js';

const cp = (code) => String.fromCodePoint(code);
const BACKTICKS = '`'.repeat(3);
const S = 'Deere dealers said farms cancelled orders for large tractors';
const universe = { has: (s) => ['DE', 'CNH'].includes(s) };
const BODY = '(made up) Several large Deere dealers in the Midwest said farms had cancelled about one in ten spring orders for large tractors after crop prices fell. '
  + 'Prices rose 5.2% in the \'90s.';
const lineOf = (line) => lineCheckOf(line, { universe, itemText: `Deere (DE) dealers report cancelled spring tractor orders\n${BODY}`, itemDate: '2027-02-11' });
/** What became of a sentence, in one word: kept, or the reason with its category. */
const wordOf = (line) => { const r = lineOf(line); return r.text === null ? [r.removed[0].code, r.removed[0].category].filter(Boolean).join(':') : 'kept'; };

// ── 1 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
describe('1. the trace: from the vendor\'s reply to the check on the sentence, with made-up replies', () => {
  const thing = { kind: 'headline', id: 'a', title: 'Deere (DE) dealers report cancelled spring tractor orders', url: 'https://finance.example.com/a', source: 'finance.example.com', publishedDate: '2027-02-11', body: BODY };
  const request = stepTwoRequestOf({ block: 'PLAN', things: [thing], symbol: 'DE' });
  const LINE = `${S}.`;
  const answerOf = (line) => JSON.stringify({ verdict: 'strained', item: 1, quote: 'farms had cancelled about one in ten spring orders', line });
  const reply = (texts, o = {}) => ({ content: texts.map((text) => ({ type: 'text', text })), stop_reason: 'end_turn', usage: { input_tokens: 900, output_tokens: 90 }, ...o });
  /** The whole way: the form's own turn on a handed-in reply, the step's answer, the check. */
  const through = async (vendorReply) => {
    const turn = await runTurn({ kind: 'step', system: request.system, user: request.user, schema: request.schema, maxOutputTokens: request.maxOutputTokens, create: async () => vendorReply });
    const answer = stepAnswerOf({ turn });
    return { answer, checked: answer.ok ? checkStepTwo(answer.output, { handed: request.handed, wrongIfKind: 'news', universe }) : null };
  };

  it('a clean reply comes through letter for letter, whole or in two blocks of text: our reading adds nothing', async () => {
    const json = answerOf(LINE);
    for (const texts of [[json], [json.slice(0, 60), json.slice(60)], [json.slice(0, -2), json.slice(-2)]]) {
      const { answer, checked } = await through(reply(texts));
      expect(answer.output.line).toBe(LINE);
      expect(checked).toMatchObject({ ok: true, line: LINE, removed: [] });
    }
  });
  it.each([['a brace', '}'], ['a quote mark and a brace', '"}'], ['a square bracket', ']'], ['three backticks', BACKTICKS]])('%s AFTER the answer never reaches the sentence: the whole answer is unreadable', async (_what, extra) => {
    const { answer } = await through(reply([`${answerOf(LINE)}${extra}`]));
    expect(answer).toMatchObject({ ok: false, reason: 'unparseable_output' });
  });
  it.each([
    ['a brace', '}', 'closers'], ['a quote mark and a brace', '"}', 'closers'], ['a square bracket', ']', 'closers'],
    ['a bracket, a brace and three backticks', `]}${BACKTICKS}`, 'backticks'],
  ])('%s INSIDE the sentence\'s own field is read as the vendor sent it, and the check drops it and says so', async (_what, extra, category) => {
    const { answer, checked } = await through(reply([answerOf(`${LINE}${extra}`)]));
    // our reading neither adds nor drops a character: the tail was in the field, and it is the check that drops it
    expect(answer.output.line).toBe(`${LINE}${extra}`);
    expect(checked).toMatchObject({ ok: true, verdict: 'strained', n: 1, line: LINE, removed: [], dropped: { code: 'tail_dropped', category } });
  });
  it('the rest of the answer INSIDE the sentence\'s own field is refused, and nothing of it is kept', async () => {
    const extra = '", "item": 1}';
    const { answer, checked } = await through(reply([answerOf(`${LINE}${extra}`)]));
    expect(answer.output.line).toBe(`${LINE}${extra}`);
    expect(checked).toMatchObject({ ok: true, line: null, removed: [{ code: 'stray_tail', category: 'other', length: LINE.length + extra.length, hash: sha256(`${LINE}${extra}`) }] });
    expect(checked).not.toHaveProperty('dropped');
    expect(JSON.stringify(checked.removed)).not.toContain('Deere');
  });
  it('a call the vendor stopped at its ceiling is told as that, and nothing of it is read', async () => {
    const { answer, checked } = await through(reply([answerOf(LINE).slice(0, 120)], { stop_reason: 'max_tokens', usage: { input_tokens: 900, output_tokens: 600 } }));
    expect(answer).toMatchObject({ ok: false, reason: 'output_cut_off' });
    expect(checked).toBe(null);
  });
});

// ── 2 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
describe('2. a sentence ends at its end mark, with at most one closing quote mark or bracket that was opened inside; anything after that but the answer\'s own ending is refused', () => {
  const Q = '"';
  const refused = [
    // a closing mark that is not a plain one, alone or among plain ones
    [`${S}.${cp(0x201d)}`, 'other'], [`${S}.${cp(0xff5d)}`, 'other'], [`${S}.${cp(0xff02)}`, 'other'], [`${S}.${cp(0x201d)}}`, 'other'], [`${S}.}${cp(0x2019)}`, 'other'],
    // white space that is not one of the four kinds, among closing marks: a no-break space, an em space
    [`${S}.}${cp(0xa0)}`, 'other'], [`${S}.${cp(0xa0)}}`, 'other'], [`${S}.${Q}${cp(0x2003)}}`, 'other'],
    // one letter, one figure or one other mark among the closing marks, wherever it stands
    [`${S}.${Q}}x`, 'other'], [`${S}.${Q}x}`, 'other'], [`${S}.x${Q}}`, 'other'], [`${S}.}1`, 'other'], [`${S}.},`, 'other'], [`${S}.${Q}}.`, 'other'], [`${S}.${BACKTICKS}json`, 'other'], [`${S}.{}`, 'other'], [`${S}.()`, 'other'],
    // two closing marks, though both were opened: at most one
    [`${S} (and more ("some.")`, 'other'], [`Dealers said "farms (some of them.)"`, 'other'],
    // and so with the answer's ending behind them: what closes something the sentence opened is not dropped
    [`Dealers said "farms (some of them.)"}`, 'other'],
    // a brace is not a bracket: it is never the one allowed
    [`{${S}.}`, 'other'], [`${S} {many}.`, 'other'],
    // no full stop before the tail
    [`${S},`, 'other'], [`${S}:`, 'other'], [`${S} (`, 'other'],
    // no end mark, and a quote mark that may be the word's or the figure's own: inches, and the mark of a plural's owner
    ['Dealers cut the deck to 65"', 'other'], ['Dealers cut the deck to 6\u00bd"', 'other'], ['Dealers cut the deck to 6\u00bd"}', 'other'], ['Dealers cut the deck to \uff16\uff15"', 'other'], ['Dealers cut the deck to 65"}', 'other'], [`${S}'}`, 'other'], ['Orders fell in the \'90s\'}', 'other'],
    // an ending with no word before it
    ['"}', 'other'], ['...}', 'other'],
    // an abbreviation's full stop is not a way round it
    [`${S} in the U.S.null`, 'other'],
    [`${S} at Deere & Co.) and others.`, 'other'],
    // the rest of the answer, or words stuck to the end
    [`${S}.${Q}, ${Q}verdict${Q}: ${Q}strained${Q}}`, 'other'], [`${S}${Q}, ${Q}verdict${Q}: ${Q}strained${Q}}`, 'other'], [`${S}.null`, 'other'], [`${S}.\\n`, 'other'], [`${S}.</line>`, 'other'], [`${S}</line>`, 'other'],
    [`${S}.The dealers did not comment.`, 'other'], [`${S}. .`, 'other'], [`${S}.;`, 'other'], [`${S}. ${cp(0x1f69c)}`, 'other'], [`${S}.${cp(0xb2)}`, 'other'], [`Prices rose 5.2.${cp(0xb2)}`, 'other'], [`${S}.1`, 'other'],
    // words after an abbreviation, and no end mark after them: the abbreviation's full stop was the end
    [`${S} in the U.S. null`, 'other'], [`${S} in the U.S. ${Q}verdict${Q}`, 'other'], [`${S} in the U.S. [1]`, 'other'], [`${S} in the U.S.Null`, 'other'], [`${S} in the U.S.-null`, 'other'], [`${S} in the U.S., null`, 'other'],
    [`${S} from Deere Inc. and`, 'other'], [`${S} at J.P. null`, 'other'], [`${S} near Moline, Ill., null`, 'other'],
    // a full stop that is not an abbreviation's, then a comma and the like and a word
    [`${S} at Deere., verdict: strained`, 'other'], [`${S} at Deere.: null`, 'other'], [`${S} at Deere.-null`, 'other'], [`${S} at Ill./verdict`, 'other'], [`${S}., null`, 'other'], [`${S}., null.`, 'other'], [`${S}.: null.`, 'other'],
    // a field's name with its colon, and a web address, wherever they stand and whatever ends them
    [`${S}, ${Q}verdict${Q}: ${Q}strained${Q}`, 'other'], [`${S} ${Q}verdict${Q} : ${Q}strained${Q}.`, 'other'], [`${S}, 'verdict': 'strained'`, 'other'], [`${S} in the U.S. ${Q}verdict${Q}: ${Q}strained${Q}.`, 'other'],
    [`${S} ${cp(0x201c)}verdict${cp(0x201d)}: ${cp(0x201c)}strained${cp(0x201d)}.`, 'other'], [`${S}, ${Q}item${Q}: 1.`, 'other'], [`${S}, ${Q}item${Q}: null.`, 'other'], [`${S} https://example.com/a`, 'other'], [`${S} (https://example.com/a).`, 'other'],
    // a full stop of another script
    [`${S}${cp(0x3002)}null`, 'other'],
  ];
  it.each(refused)('%j is refused: %s', (line, category) => {
    const out = lineOf(line);
    expect(out).toEqual({ text: null, removed: [{ code: STRAY_TAIL, category, length: line.length, hash: sha256(line) }] });
    // refused, not cleaned: no part of it is kept, no shorter sentence stands in for it, and nothing is said to be dropped
    expect(JSON.stringify(out)).not.toMatch(/dealers|farms/i);
  });

  const kept = [
    `${S}.`, S, `${S}!`, `${S}...`, `${S}${cp(0x2026)}`,
    `${S} (and more).`, `${S} (and more.)`, `${S} [and more.]`, `Dealers said "farms cancelled orders."`, `Dealers said "farms cancelled orders".`, `Dealers said 'farms cancelled orders.'`,
    `Dealers said ${cp(0x201c)}farms cancelled orders.${cp(0x201d)}`, `Dealers said ${cp(0x2018)}farms cancelled orders.${cp(0x2019)}`, `Dealers said "farms cancelled orders"`, `${S} (many of them)`,
    'Prices rose 5.2%', 'Prices rose 5.2%.', 'Prices rose to 5.2.', 'The farmers\' orders fell, and so did the dealers\'.', `Deere${cp(0x2019)}s dealers said orders fell.`,
    'Booking.com said orders fell.', 'Dealers in Peoria, Ill., said farms cancelled orders.',
    `${S} ${cp(0x1f69c)}.`,
  ];
  it.each(kept)('%j has nothing after its end and is kept', (line) => {
    const out = lineOf(line);
    expect(out.removed).toEqual([]);
    expect(out.text).not.toBe(null);
  });

  it('a year cut short, a time of day and a size in inches are read as part of the sentence', () => {
    for (const line of ['Prices rose in the \'90s, dealers said.', 'Dealers cut orders by 9 a.m., they said.', 'Dealers sold a 65" screen and a 65"-wide one.']) expect(endOfSentence(line), line).toEqual({ tail: null, second: null });
  });
  it('it is read right after the invisible characters and before every other rule', () => {
    const ZWSP = cp(0x200b);
    expect(wordOf(`You should sell your Deere shares now.${ZWSP}}`)).toBe('invisible_character:other');
    expect(wordOf('You should sell your Deere shares now.}x')).toBe('stray_tail:other');
    expect(wordOf('You should sell your Deere shares now.')).toBe('forbidden');
    expect(wordOf('The plan has ended. The wrong-if was met.}x')).toBe('stray_tail:other');
  });
  it('WRITTEN LIMITS, held here so that nobody reads more into the rule than it does', () => {
    // a sentence with no full stop that ends in a word is kept, as before: nothing shows where it should have ended
    expect(wordOf(S)).toBe('kept');
    // a sentence wrapped whole in quote marks: its last one was opened inside, by the first
    expect(wordOf(`"${S}."`)).toBe('kept');
    expect(wordOf(`${S} null`)).toBe('kept');
    // so are words that end in an end mark of their own after an abbreviation, and a site's ending stuck to the full stop
    expect(wordOf(`${S} in the U.S. null.`)).toBe('kept');
    expect(wordOf(`${S}.com`)).toBe('kept');
    // and words after a capital word's full stop and a comma, when they have an end mark of their own
    expect(wordOf(`${S} at Ford., null.`)).toBe('kept');
    // two closing marks that were both opened are refused though the sentence is a fair one: at most one is allowed
    expect(wordOf('Dealers said "farms (some of them.)"')).toBe('stray_tail:other');
    // and so are these fair ones; code's line stands in. No full stop at the end of a sentence with an abbreviation in it;
    // a full stop inside a name that is no site's; inches before a full stop
    for (const line of ['Dealers in the U.S. said orders fell', 'Dealers use ASP.NET software.', 'Dealers sold a screen of 65".']) expect(endOfSentence(line).tail, line).not.toBe(null);
  });
});

// ── 2b ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
describe('2b. the end of the model\'s own answer is dropped from the sentence, and only that; then every rule reads what is left', () => {
  const LF = cp(0x0a);
  const CR = cp(0x0d);
  const TAB = cp(0x09);
  const Q = '"';
  /** One tail, what of the sentence stays, and the kind that is recorded. */
  const dropped = [
    // the ones the exam's owner saw, and the same with a space
    [`${S}.`, '}', 'closers'], [`${S}.`, `${Q}}`, 'closers'], [`${S}.`, ']', 'closers'], [`${S}.`, `]}${BACKTICKS}`, 'backticks'], [`${S}.`, ' }', 'closers'], [`${S}.`, `${Q} } `, 'closers'],
    // each closing mark, a backtick, and each kind of white space
    [`${S}.`, Q, 'closers'], [`${S}.`, '\'', 'closers'], [`${S}.`, ')', 'closers'], [`${S}.`, '`', 'backticks'], [`${S}.`, BACKTICKS, 'backticks'], [`${S}.`, `${Q}${TAB}}`, 'closers'], [`${S}.`, TAB, 'closers'], [`${S}.`, `${Q}${LF}}`, 'closers'],
    // a line break before the first mark, whatever the marks; and a line break with nothing behind it
    [`${S}.`, `${LF}}`, 'line_break_then_closers'], [`${S}.`, `${LF}${Q}}`, 'line_break_then_closers'], [`${S}.`, `${CR}${LF}}${CR}${LF}`, 'line_break_then_closers'], [`${S}.`, ` ${LF}  }`, 'line_break_then_closers'],
    [`${S}.`, `${LF}${BACKTICKS}`, 'line_break_then_closers'], [`${S}.`, LF, 'line_break_then_closers'], [`${S}.`, CR, 'line_break_then_closers'],
    // no end mark before it, and other end marks
    [S, '}', 'closers'], [S, `${Q}}`, 'closers'], [S, ']', 'closers'], [S, BACKTICKS, 'backticks'], [S, `${LF}}`, 'line_break_then_closers'], [S, `${CR}${LF}${Q}}`, 'line_break_then_closers'], [S, ' }', 'closers'], [S, `${TAB}${Q}}`, 'closers'], [S, LF, 'line_break_then_closers'], [`${S} (many)`, `${LF}}`, 'line_break_then_closers'],
    ['Prices rose to 5.2', `${LF}${Q}}`, 'line_break_then_closers'], ['Prices rose to 5.2', '}', 'closers'], [`${S}!`, `${Q}}`, 'closers'], [`${S}...`, `${Q}}`, 'closers'], [`${S}${cp(0x3002)}`, '}', 'closers'],
    // after an abbreviation, a year cut short, a per cent sign
    [`${S} in the U.S.`, '}', 'closers'], [`${S} in the U.S.`, `${Q}}`, 'closers'], [`${S} from Deere Inc.`, ']', 'closers'], [`${S} from Deere Inc.`, BACKTICKS, 'backticks'], [`${S} in the '90s.`, '\'', 'closers'], ['Prices rose 5.2%', `${Q}}`, 'closers'],
    // a mark that closes what the sentence opened stays, and only what stands behind it goes
    ['Dealers said "farms cancelled orders."', '}', 'closers'], ['Dealers said "farms cancelled orders."', `${Q}}`, 'closers'], ['Dealers said "farms cancelled orders"', '}', 'closers'], ['Dealers said \'farms cancelled orders.\'', '}', 'closers'],
    [`${S} (many of them)`, `${Q}}`, 'closers'], [`${S} (many of them)`, ')', 'closers'], [`${S} (many of them.)`, `${Q}}`, 'closers'], [`(${S}.)`, `${Q}}`, 'closers'], [`${S} [many]`, ']}', 'closers'],
    [`Dealers said ${cp(0x201c)}farms cancelled orders.${cp(0x201d)}`, `${Q}}`, 'closers'], [`${Q}${S}.${Q}`, '}', 'closers'],
  ];
  it.each(dropped)('%j then %j: the ending is dropped, as %s, and the sentence is kept whole', (sentence, tail, category) => {
    // the sentence is one the rules keep on its own, with nothing to say of it: so what is told below is the ending's doing
    expect(lineOf(sentence)).toEqual({ text: sentence, removed: [] });
    expect(lineOf(`${sentence}${tail}`)).toEqual({ text: sentence, removed: [], dropped: { code: 'tail_dropped', category } });
  });
  it('the same tails behind a sentence with no end mark: white space the rule does not know is refused there too', () => {
    for (const odd of [cp(0xa0), cp(0x2003), cp(0x200b), cp(0x0b), cp(0x85)]) for (const line of [`${S}${odd}}`, `${S}}${odd}`, `${S}${LF}${odd}}`, `${S}${odd}${LF}}`]) {
      expect(lineOf(line).text, JSON.stringify(line)).toBe(null);
      expect(lineOf(line), JSON.stringify(line)).not.toHaveProperty('dropped');
    }
  });
  it('plain spaces at the end are no ending: they are trimmed as before, and nothing is told', () => {
    expect(lineOf(`${S}.  `)).toEqual({ text: `${S}.`, removed: [] });
    expect(lineOf(`  ${S}. ${Q}}  `)).toEqual({ text: `${S}.`, removed: [], dropped: { code: 'tail_dropped', category: 'closers' } });
  });
  it('every tail of up to three marks: it is dropped when each of its characters is one of the ten, and never otherwise', () => {
    const own = [')', ']', '}', Q, '\'', '`', ' ', TAB, LF, CR];
    const foreign = ['x', 'I', '7', ',', ';', '-', '(', '[', '{', '\\', '/', cp(0x201c), cp(0x201d), cp(0x2019), cp(0xa0), cp(0x2003), cp(0x2028), cp(0x200b), cp(0x0b), cp(0x85)];
    const longer = (tails, marks) => tails.flatMap((t) => marks.map((m) => `${t}${m}`));
    const two = longer(own, own);
    for (const tail of [...own, ...two, ...longer(two, own)]) {
      const out = lineOf(`${S}.${tail}`);
      expect([out.text, out.removed], JSON.stringify(tail)).toEqual([`${S}.`, []]);
      expect(out.dropped === undefined, JSON.stringify(tail)).toBe(/^ +$/.test(tail));
    }
    let tried = 0;
    for (const bad of foreign) for (const [a, b] of [['', '}'], ['}', ''], ['}', '}'], [Q, '}'], [LF, '}'], ['', `${LF}}`], ['`', '`']]) {
      const out = lineOf(`${S}.${a}${bad}${b}`);
      expect(out.text, JSON.stringify(a + bad + b)).toBe(null);
      // a word after a line break is a second sentence, and the mark behind it is that one's ending: both are told
      if (a === LF && /[\p{L}\p{N}]/u.test(bad)) expect([out.removed[0].category, out.dropped.category]).toEqual(['line_break_then_word', 'closers']);
      else expect(out, JSON.stringify(a + bad + b)).not.toHaveProperty('dropped');
      tried += 1;
    }
    expect(tried).toBe(foreign.length * 7);
  }, 60_000);
  /** One sentence that fails each rule, and the reason it fails for. */
  const ZWSP = cp(0x200b);
  const failing = [
    ['a character nobody can see', `Deere${ZWSP} dealers said orders fell.`, 'invisible_character:other'], ['a line break inside it', `Deere dealers said${LF}orders fell.`, 'invisible_character:line_break_then_word'],
    ['another tail before the ending', `${S}.null`, null], ['a field of the answer', `${S}, "item": 1.`, 'stray_tail:other'],
    ['its length', `Deere dealers said farms ${'really '.repeat(40)}cancelled orders.`, 'too_long'], ['a word rule', 'You should sell your Deere shares now.', 'forbidden'], ['a forecast', 'Deere shares will fall.', 'forecast'],
    ['the plan\'s words', 'The plan has ended.', 'plan_words'], ['a number', 'Farms cut 40% of their orders.', 'unsupported_number'], ['a price', 'Deere shares could reach $400.', 'names_a_price'],
    ['a date', 'Farms cancelled orders on February 11.', 'names_a_date'], ['a ticker', 'The ZZQX dealers said orders fell.', 'stray_ticker'], ['a second sentence', `${S}. Deere did not comment.`, 'more_than_one_sentence:other'],
  ];
  it.each(failing)('a sentence that fails for %s fails for it with the ending dropped, and both are told', (_what, sentence, reason) => {
    if (reason === null) { // letters stuck to the end are no ending: the closing marks behind them are not dropped either
      expect(lineOf(`${sentence}${Q}}`)).toEqual({ text: null, removed: [{ code: STRAY_TAIL, category: 'other', length: sentence.length + 2, hash: sha256(`${sentence}${Q}}`) }] });
      return;
    }
    const alone = lineOf(sentence);
    expect([wordOf(sentence), alone.text]).toEqual([reason, null]);
    expect(alone).not.toHaveProperty('dropped');
    // the same reason, category, length and hash: the sentence that was judged is the one without the ending
    for (const [tail, category] of [[`${Q}}`, 'closers'], [`}${BACKTICKS}`, 'backticks'], [`${LF}}`, 'line_break_then_closers']]) {
      expect(lineOf(`${sentence}${tail}`), JSON.stringify(tail)).toEqual({ ...alone, dropped: { code: TAIL_DROPPED, category } });
    }
  });
  it('a sentence just as long as is allowed is kept with an ending behind it: the ending is not counted', () => {
    const long = `Deere dealers said farms ${'really '.repeat(28)}cancelled orders.`.padEnd(240, '.');
    expect(long).toHaveLength(240);
    expect(lineOf(long).text).toBe(long);
    expect(lineOf(`${long}${Q}}`)).toEqual({ text: long, removed: [], dropped: { code: TAIL_DROPPED, category: 'closers' } });
    expect(wordOf(`${long}.${Q}}`)).toBe('too_long');
  });
  it('a line break with anything but closing marks behind it is refused, and the category says what stood behind it', () => {
    for (const [after, category] of [['More of it.', 'line_break_then_word'], ['more', 'line_break_then_word'], ['7', 'line_break_then_word'], ['  }  more', 'line_break_then_other'], [`${Q}item${Q}: 1`, 'line_break_then_other'], [cp(0x201d), 'line_break_then_other'], ['{}', 'line_break_then_other'], [',', 'line_break_then_other']]) {
      for (const br of [LF, CR, `${CR}${LF}`, `${LF}${LF}`]) {
        const line = `${S}.${br}${after}`;
        expect(lineOf(line), JSON.stringify(line)).toEqual({ text: null, removed: [{ code: 'invisible_character', category, length: line.length, hash: sha256(line) }] });
      }
    }
  });
  it('the note itself: one code and one of three words, and never a character of what was dropped', () => {
    expect([...DROPPED_CATEGORIES]).toEqual(['closers', 'backticks', 'line_break_then_closers']);
    expect(Object.isFrozen(DROPPED_CATEGORIES)).toBe(true);
    for (const c of DROPPED_CATEGORIES) expect(droppedOf(c)).toEqual({ code: 'tail_dropped', category: c });
    for (const bad of ['words', '"}', '', null, undefined, 7]) expect(droppedOf(bad), String(bad)).toEqual({ code: 'tail_dropped', category: 'closers' });
  });
  it('no line, and white space alone, are no line: nothing is told of an ending', () => {
    for (const line of [null, undefined, '', '  ', LF, `${TAB}${CR}`]) expect(lineOf(line), JSON.stringify(line)).toEqual({ text: null, removed: [{ code: 'no_line', length: 0, hash: sha256('') }] });
  });
  it('WRITTEN LIMITS: what the rule leaves refused, and one white space it never sees', () => {
    // a sentence with no end mark that ends in a figure or a word, then a quote mark: the mark may be the word's own
    expect(wordOf('Dealers cut orders in 2026"}')).toBe('stray_tail:other');
    // with an end mark, or with no quote mark right behind the figure, there is no doubt
    expect(lineOf('Prices rose to 5.2."}').text).toBe('Prices rose to 5.2.');
    expect(lineOf('Prices rose to 5.2}').text).toBe('Prices rose to 5.2');
    // a no-break space with nothing else behind the sentence is trimmed like any space, as before
    expect(lineOf(`${S}.${cp(0xa0)}`)).toEqual({ text: `${S}.`, removed: [] });
  });
});

// ── 3 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
describe('3. an abbreviation\'s full stop does not end the sentence', () => {
  /** Written out here and not read from the rule: the first brief's 18, and the second's five classes. */
  const FORMS = {
    first: ['U.S.', 'U.K.', 'E.U.', 'Inc.', 'Corp.', 'Co.', 'Ltd.', 'vs.', 'No.', 'St.', 'Mr.', 'Ms.', 'Mrs.', 'Dr.', 'Jr.', 'Sr.', 'e.g.', 'i.e.'],
    months: ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'Jun.', 'Jul.', 'Aug.', 'Sep.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'],
    states: ['Ala.', 'Ariz.', 'Ark.', 'Calif.', 'Colo.', 'Conn.', 'Del.', 'Fla.', 'Ga.', 'Ill.', 'Ind.', 'Kan.', 'Ky.', 'La.', 'Md.', 'Mass.', 'Mich.', 'Minn.', 'Miss.', 'Mo.', 'Mont.', 'Neb.', 'Nev.', 'Okla.', 'Ore.', 'Pa.', 'Tenn.', 'Tex.', 'Vt.', 'Va.', 'Wash.', 'Wis.', 'Wyo.'],
    companiesAndOffices: ['Bros.', 'Cos.', 'Hldgs.', 'Grp.', 'Intl.', 'Mfg.', 'Assn.', 'Assoc.', 'Dept.', 'Div.', 'Govt.', 'Natl.', 'Univ.'],
    titles: ['Gov.', 'Sen.', 'Rep.', 'Prof.', 'Sens.', 'Reps.', 'Gen.', 'Lt.', 'Rev.', 'Hon.', 'Messrs.'],
    amounts: ['approx.', 'Approx.'],
  };
  const ALL_FORMS = Object.values(FORMS).flat();
  it('the list is the two briefs\' own, class by class, and closed', () => {
    expect(ABBREVIATIONS_BY_CLASS).toEqual(FORMS);
    expect([...ABBREVIATIONS]).toEqual(ALL_FORMS);
    for (const list of [ABBREVIATIONS, ABBREVIATIONS_BY_CLASS, ...Object.values(ABBREVIATIONS_BY_CLASS)]) expect(Object.isFrozen(list)).toBe(true);
    expect(new Set(ALL_FORMS).size).toBe(ALL_FORMS.length);
    // no form that is also a word of its own with a small letter, but the first brief's; and none for May
    for (const f of ALL_FORMS) expect(f, f).toMatch(/\.$/);
    expect(ALL_FORMS).not.toContain('May.');
  });
  it('with a form of any class in it a sentence is kept, in the middle and at the end, and its ending is dropped as behind any word', () => {
    for (const f of ALL_FORMS) {
      for (const line of [`Dealers near ${f} farms cut orders, they said.`, `Dealers cut orders near ${f}`]) {
        expect(lineOf(line), line).toEqual({ text: line, removed: [] });
        expect(lineOf(`${line}"}`), line).toEqual({ text: line, removed: [], dropped: { code: TAIL_DROPPED, category: 'closers' } });
      }
    }
  });
  it('no word rule stops at a form of any class: each answers as it does for a plain word in its place', () => {
    const rules = [[(w) => `Deere shares near ${w} could fall.`, 'forecast'], [(w) => `Dealers near ${w} cut 40% of their orders.`, 'unsupported_number'], [(w) => `Farms near ${w} said you should sell your Deere shares now.`, 'forbidden'],
      [(w) => `Dealers near ${w} said ZZQX cut orders.`, 'stray_ticker'], [(w) => `Dealers near ${w} said the plan has ended.`, 'plan_words'], [(w) => `Deere shares near ${w} could reach $400.`, null], [(w) => `Dealers near ${w} cut orders. Deere did not comment.`, 'more_than_one_sentence']];
    for (const [make, code] of rules) {
      const plain = lineOf(make('Moline')).removed.map((x) => x.code);
      expect(plain, make('Moline')).toHaveLength(1);
      if (code !== null) expect(plain).toEqual([code]);
      for (const f of ALL_FORMS) expect(lineOf(make(f)).removed.map((x) => x.code), make(f)).toEqual(plain);
    }
  });
  it('a month cut short still names a date, and a count after "approx." is still held against the item', () => {
    for (const m of FORMS.months) for (const line of [`Farms cancelled orders on ${m} 5.`, `Farms cancelled orders on ${m} 5, 2027.`]) expect(wordOf(line), line).toBe('names_a_date');
    expect(wordOf('Dealers said approx. 40 farms cut orders.')).toBe('unsupported_number');
    expect(wordOf('Prices rose approx. 5.2% this spring.')).toBe('kept');
  });
  it('a form is matched as it is written: a longer word that ends in one, and the same letters in small, end a sentence', () => {
    for (const line of ['Dealers near Alabama. Farms cut orders.', 'The dealers sold ore. Farms cut orders.', 'Dealers saw the wash. Farms cut orders.', 'Orders came from a rep. Farms cut orders.', 'Dealers met at McDept. Farms cut orders.']) expect(wordOf(line), line).toMatch(/^more_than_one_sentence/);
  });
  it.each(['U.S.', 'U.K.', 'E.U.', 'Inc.', 'Corp.', 'Co.', 'Ltd.', 'vs.', 'No.', 'St.', 'Mr.', 'Ms.', 'Mrs.', 'Dr.', 'Jr.', 'Sr.', 'e.g.', 'i.e.', 'J.', 'P.', ...ALL_FORMS.slice(18)])('%s in the middle of one sentence is one sentence, and so it is at the very end; two sentences around a plain word are two', (short) => {
    expect(endOfSentence(`Dealers near ${short} farms said orders fell.`)).toEqual({ tail: null, second: null });
    expect(endOfSentence(`Dealers near (${short}) farms said orders fell.`)).toEqual({ tail: null, second: null });
    expect(endOfSentence(`Orders fell near ${short}`)).toEqual({ tail: null, second: null });
    // the abbreviation is there, and a real second sentence is still a second one
    expect(endOfSentence(`Dealers near ${short} farms said orders fell. Deere did not comment.`)).toEqual({ tail: null, second: 'fell' });
    // the end mark it owed was the first sentence's: the second one, with none, is a second sentence and not a tail
    expect(endOfSentence(`Dealers near ${short} farms said orders fell. Deere did not comment`)).toEqual({ tail: null, second: 'fell' });
    // and a tail after it is still a tail
    expect(endOfSentence(`Orders fell near ${short}}`)).toEqual({ tail: '}', second: null });
    expect(endOfSentence(`Orders fell near ${short}"}`)).toEqual({ tail: '"}', second: null });
  });
  it.each([
    'Farm orders in the U.S. fell, dealers said.', 'U.S. dealers said farms cancelled orders.', 'The U.S.-based dealers said orders fell.', 'Orders in the U.S., dealers said, fell.', 'Dealers (Deere & Co. among them) said orders fell.',
    'J.P. Morgan said farms cancelled orders.', 'Dealers said orders fell in the U.S.', 'Dealers said orders fell vs. last year.', 'Non-U.S. farms cancelled orders, dealers said.', 'Dealers in the U.K./U.S. said orders fell.',
    'Farms, e.g. in Iowa, cancelled orders, dealers said.', 'Deere Inc.\'s dealers said farms cancelled orders.', 'The dealers (J. Smith among them) said orders fell.', 'Dealers in the U.S.A. said orders fell.',
    // an abbreviation that is not on the list, before a mark that goes on with the sentence; an initial after a long dash
    'Dealers in Erie, Penn., said farms cancelled orders.', 'Dealers near Erie, Penn.; many said orders fell.', 'Dealers sued Acme Labs.: orders fell, they said.',
    // the second brief's own: a state, a company's form, a title, an office, a month
    'Dealers in Peoria, Ill. said farms cancelled orders.', 'Dealers in Fresno, Calif. and Tampa, Fla. said orders fell.', 'Dealers sued Acme Bros. over the orders.', 'Gov. Smith said farms cancelled orders.', 'The Agriculture Dept. said farms cancelled orders.', 'Orders fell in Sept. and Oct., dealers said.', `The dealers${cp(0x2014)}J. Smith among them${cp(0x2014)}said orders fell.`,
    // a word in quote marks before a colon is no field's name
    'The dealers called the season "slow": farms cancelled orders.',
    // the company's own plan, as reported: "it will" is not the agent's, with or without the abbreviation
    'The U.S. maker said it will buy fewer parts.',
  ])('%j passes every rule', (line) => {
    expect(wordOf(line)).toBe('kept');
  });
  it('a dash of any kind right after an abbreviation goes on with the sentence, and a dash with nothing after it is a tail', () => {
    for (const dash of [0x2d, 0x2010, 0x2011, 0x2013, 0x2014].map(cp)) {
      expect(wordOf(`Dealers said the U.S.${dash}based farms cancelled orders.`), dash).toBe('kept');
      expect(wordOf(`Dealers said orders fell in the U.S.${dash}`), dash).toBe('stray_tail:other');
      expect(wordOf(`${S}.${dash}`), dash).toBe('stray_tail:other');
    }
  });
  it('a decimal still does not split a sentence', () => {
    for (const line of ['Prices rose 5.2% this spring.', 'Prices rose by 5.2 this spring.']) expect(endOfSentence(line)).toEqual({ tail: null, second: null });
    expect(endOfSentence('Prices rose 5. Orders fell.')).toEqual({ tail: null, second: '5' });
  });
  it.each([
    [`${S}. Deere did not comment.`, 'other'],
    [`${S}! Deere did not comment.`, 'other'], [`${S}${cp(0x3002)} Deere did not comment.`, 'other'],
    [`Dealers said "farms cancelled orders." Deere did not comment.`, 'other'],
    [`${S}.  Deere did not comment.`, 'other'],
    // not on the list, so the full stop is read as an end mark: refused, as before, and the category says what it may be
    ['Dealers near Mt. Vernon said farms cancelled orders.', 'after_short_capital_word'],
    // a word that only ends in a listed one is not it, and neither is one in other letters
    ['Dealers at PepsiCo. Farms cancelled orders.', 'other'], ['The dealers said no. Farms cancelled orders.', 'other'], ['Dealers said Dealer inc. cut orders.', 'other'],
    // an exclamation or a question mark is an end, whatever stands before it
    ['Orders fell in the U.S.! Dealers cut more.', 'after_short_capital_word'],
  ])('%j is more than one sentence: %s', (line, category) => {
    expect(lineOf(line)).toEqual({ text: null, removed: [{ code: 'more_than_one_sentence', category, length: line.length, hash: sha256(line) }] });
  });
  it('the last letter of a longer name is not a single capital letter', () => {
    for (const name of ['AT&T', 'BHP', 'A4B', 'R&D', '10-K', '8-K', 'Q-A']) expect(endOfSentence(`Dealers near ${name}. Farms cancelled orders.`), name).toEqual({ tail: null, second: name });
    for (const name of ['P/E', `40${cp(0xb0)}F`]) expect(endOfSentence(`Dealers near ${name}. Farms cancelled orders.`).second, name).not.toBe(null);
  });
  // the second reading of the word rules leaves a figure's point alone: without it "$1_5 billion" would read as a price of $1
  // (review S4E-1). A forecast across a figure's point is not seen, as before this round: the form's own rule
  it.each(['The deal is worth $1.5 billion.', 'Deere said the award is worth $12.5 million.', 'Dealers said the deal in the U.S. is worth $1.5 billion.', 'Deere shares rose 3.2% after it agreed to double its buyback.'])('%j is kept', (line) => {
    expect(lineCheckOf(line, { universe: { has: () => false }, itemText: 'worth $1.5 billion, $12.5 million, 3.2%' })).toEqual({ text: line, removed: [] });
  });
  // Some of the form's rules look from one word to another and stop at a full stop. Each of these was kept with the
  // abbreviation in it and refused with a plain word in its place (review S4B-1): now both are refused, for one reason
  it.each([
    ['Deere shares in the U.S. could fall.', 'Deere shares in Europe could fall.', 'forecast'],
    ['Deere stock vs. peers will rise.', 'Deere stock against peers will rise.', 'forecast'],
    ['Deere shares, e.g. in Europe, will climb.', 'Deere shares, say in Europe, will climb.', 'forecast'],
    ['The stock of Deere & Co. will likely fall.', 'The stock of Deere will likely fall.', 'forecast'],
    ['Shares of Deere Inc. may rise further.', 'Shares of Deere may rise further.', 'forecast'],
    ['The shares of J. Deere will soar.', 'The shares of John Deere will soar.', 'forecast'],
    ['Deere shares near Moline, Ill., could fall.', 'Deere shares near Moline could fall.', 'forecast'],
    ['Shares of Booking.com will fall.', 'Shares of Booking will fall.', 'forecast'],
    ['Confidence in the U.S. is 40%.', 'Confidence in Ohio is 40%.', 'forbidden'],
    [`Deere shares in the U.S.${cp(0x2014)}based group could fall.`, 'Deere shares in the group could fall.', 'forecast'],
    // read folded: a wide letter hides nothing beside an abbreviation
    [`Deere shares in the U.S. could f${cp(0xff41)}ll.`, 'Deere shares in Europe could fall.', 'forecast'],
  ])('%j is refused as %j is: %s', (line, plain, code) => {
    const ask = (l) => lineCheckOf(l, { universe: { has: () => false }, itemText: 'Confidence is 40%, up 2.5%' });
    expect(ask(plain).removed.map((r) => r.code)).toEqual([code]);
    expect(ask(line)).toEqual({ text: null, removed: [{ code, length: line.length, hash: sha256(line) }] });
  });
  it('WRITTEN LIMIT: a real second sentence that starts right after a listed abbreviation, or after a single capital letter, is not caught by this rule', () => {
    expect(wordOf('Dealers said orders fell in the U.S. Deere did not comment.')).toBe('kept');
    expect(wordOf('Farms cancelled orders for grade A. Deere did not comment.')).toBe('kept');
    // so it is with a form of the second brief's
    expect(wordOf('Dealers said orders fell in Dec. Deere did not comment.')).toBe('kept');
    // every other rule still reads the whole text: what stands after the abbreviation is not hidden from any of them
    expect(wordOf('Dealers said orders fell in the U.S. You should sell your Deere shares now.')).toBe('forbidden');
    expect(wordOf('Dealers said orders fell in the U.S. The plan has ended.')).toBe('plan_words');
    expect(wordOf('Dealers said orders fell in the U.S. The shares could reach $400.')).toBe('names_a_price');
    expect(wordOf('Dealers said orders fell in the U.S. That was on February 11.')).toBe('names_a_date');
    expect(wordOf('Dealers said orders fell in the U.S. Farms cut 40% of them.')).toBe('unsupported_number');
    expect(wordOf('Dealers said orders fell in the U.S. The ZZQX shares fell.')).toBe('stray_ticker');
  });
});

// ── 5 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
describe('5. a capital word of the handed item\'s own, and the plan\'s own company name, are no stray ticker', () => {
  const ITEM = 'BMW and the FAA met NASA in Bonn. AT&T, KLA and HP cut orders with GE and SMCI, and BRK.B rose. The UAW said so.';
  const ask = (line, o = {}) => lineCheckOf(line, { universe: { has: (s) => ['HPQ', 'DE'].includes(s) }, itemText: ITEM, ...o });
  const why = (line, o) => { const out = ask(line, o); return out.text === null ? out.removed.map((x) => x.code).join() : 'kept'; };

  it('(a) a word in capitals that stands in the item and is no symbol on the research directory is kept; the same word is refused when the item does not hold it', () => {
    for (const w of ['BMW', 'The FAA', 'NASA', 'AT&T', 'KLA', 'The UAW']) {
      const line = `${w} cut its orders, dealers said.`;
      expect(ask(line), w).toEqual({ text: line, removed: [] });
      expect(why(line, { itemText: 'Dealers said orders fell.' }), w).toBe('stray_ticker');
    }
  });
  it('(a) a word that is another stock\'s symbol there is refused, item or no item, with a class letter too; and a word of neither is refused', () => {
    for (const w of ['HP', 'GE', 'SMCI', 'BRK-B']) expect(why(`Dealers said ${w} cut orders.`, { itemText: `${ITEM} BRK-B` }), w).toBe('stray_ticker');
    for (const w of ['ZZQX', 'FCC', 'BRK']) expect(why(`Dealers said ${w} cut orders.`), w).toBe('stray_ticker');
    // planted: the check's own list lets a symbol by, as before
    expect(why('Dealers said GE cut orders.', { universe: { has: (s) => s === 'GE' } })).toBe('kept');
  });
  it('(a) another stock\'s share class is refused however its letter is joined on, item or no item', () => {
    // (a full stop with a letter stuck to it is a stray tail before the ticker rule is asked, as before)
    for (const [w, code] of [['MOG-B', 'stray_ticker'], ['MOG/B', 'stray_ticker'], ['BF/A', 'stray_ticker'], ['BF-B', 'stray_ticker'], ['MOG', 'stray_ticker'], ['MOG.B', 'stray_tail']]) {
      for (const itemText of [`${w} fell.`, 'orders fell']) expect(why(`Dealers said ${w} cut orders.`, { itemText }), w).toBe(code);
    }
  });
  it('(a) the word has to stand whole in the item: a part of a longer word, or the same letters in small, is not it', () => {
    for (const itemText of ['The FAAST programme met.', 'The faa met.', 'Faa met.', 'XFAA met.']) expect(why('Dealers said the FAA met.', { itemText }), itemText).toBe('stray_ticker');
    for (const itemText of ['The FAA\'s rule.', '(FAA)', 'FAA, NASA', 'the FAA.']) expect(why('Dealers said the FAA met.', { itemText }), itemText).toBe('kept');
  });
  it('(a) every other rule still reads the word\'s sentence', () => {
    expect(why('BMW shares will fall.')).toBe('forecast');
    expect(why('BMW cut 40% of its orders.')).toBe('unsupported_number');
    expect(why('BMW cut orders. The FAA met.')).toBe('more_than_one_sentence');
  });

  // (b) the name as a plan writes it, and the same without its legal form
  const named = [
    ['HP Inc', ['HP', 'HP Inc']], ['KLA Corporation', ['KLA', 'KLA Corporation']], ['AT&T Inc.', ['AT&T', 'AT&T Inc.']], ['Yum! Brands Inc', ['Yum! Brands', 'Yum! Brands Inc']], ['Guess? Inc', ['Guess?', 'Guess? Inc']],
    ['3M Company', ['3M', '3M Company']], ['Phillips 66', ['Phillips 66']], ['First BanCorp.', ['First BanCorp.', 'First BanCorp']], ['U.S. Bancorp', ['U.S. Bancorp']], ['Deere & Company', ['Deere', 'Deere & Company']],
    ['CoreWeave, Inc. Class A Common Stock', ['CoreWeave', 'CoreWeave, Inc. Class A Common Stock']], ['Eaton Corporation PLC', ['Eaton', 'Eaton Corporation PLC']], ['ADEIA CORP', ['ADEIA', 'ADEIA CORP']],
  ];
  it.each(named)('(b) on a plan on %s the name passes, whatever it holds: %j', (planName, forms) => {
    const itemText = 'Dealers said orders fell this spring.';
    for (const n of forms) {
      for (const line of [`${n} cut its orders this spring.`, `Dealers said ${n} cut its orders.`, `Dealers cut orders with ${n}`, `${n}'s orders fell this spring.`, `Dealers said orders at ${n}, a rival, fell.`]) {
        expect(ask(line, { itemText, planName }), line).toEqual({ text: line, removed: [] });
        // with the answer's own ending behind it
        expect(ask(`${line}"}`, { itemText, planName }), line).toEqual({ text: line, removed: [], dropped: { code: TAIL_DROPPED, category: 'closers' } });
      }
    }
  });
  it('(b) planted: without the plan\'s name, or on another company\'s plan, the same sentences are refused as before', () => {
    const itemText = 'Dealers said orders fell.';
    for (const [line, code] of [['Dealers said HP cut its orders.', 'stray_ticker'], ['Dealers said Yum! Brands cut its orders.', 'more_than_one_sentence'], ['Dealers said 3M cut its orders.', 'unsupported_number'], ['Dealers said orders at U.S. Bancorp fell', 'stray_tail']]) {
      for (const planName of [undefined, null, '', '  ', 'Deere & Company', 'HP\u200b Inc']) expect(why(line, { itemText, planName }), `${line} ${planName}`).toBe(code);
    }
  });
  it('(b) the name lets nothing else by: each rule refuses the sentence it stands in, with that sentence\'s own length and hash', () => {
    const o = { itemText: 'Dealers said orders fell.' };
    const rows = [
      ['shares will fall.', 'forecast'], ['cut 40% of its orders.', 'unsupported_number'], ['and ZZQX cut orders.', 'stray_ticker'], ['cut its orders on February 11.', 'names_a_date'], ['cut orders. Dealers did too.', 'more_than_one_sentence'],
      ['cut orders."} more', 'stray_tail'], [`cut${cp(0x200b)} orders.`, 'invisible_character'], ['says your plan has ended.', 'plan_words'], [`cut ${'really '.repeat(40)}orders.`, 'too_long'],
    ];
    for (const [planName, n] of [['HP Inc', 'HP'], ['Yum! Brands Inc', 'Yum! Brands'], ['3M Company', '3M'], ['U.S. Bancorp', 'U.S. Bancorp']]) {
      for (const [rest, code] of rows) {
        const line = `${n} ${rest}`;
        const out = ask(line, { ...o, planName });
        expect([out.text, out.removed[0].code], line).toEqual([null, code]);
        // a second sentence's reason is told of the whole sentence, and so is every other one here but the shared rule's units
        expect(out.removed.at(-1).hash, line).toMatch(/^[0-9a-f]{64}$/);
        if (out.removed.length === 1 && out.removed[0].length === line.length) expect(out.removed[0].hash, line).toBe(sha256(line));
      }
      expect(why(`You should sell ${n} now.`, { ...o, planName })).toBe('forbidden');
    }
  });
  it('(b) a word rule reads the words of the name too: a name that makes a refused phrase with the words beside it is refused', () => {
    const o = { itemText: 'Dealers said orders fell.', planName: 'ACME Target Corporation' };
    // the name alone is no phrase of advice, and passes; the words beside it are read together with it
    expect(why('Dealers said ACME Target cut its orders.', o)).toBe('kept');
    expect(why('Analysts cut the ACME Target price.', o)).toBe('forbidden');
  });
  it('(b) an abbreviation, or an end mark in the name itself, hides no forecast that the words of the name make', () => {
    const o = { itemText: 'Dealers said orders fell.' };
    for (const [planName, n] of [['Arm Holdings plc American Depositary Shares', 'Arm Holdings plc American Depositary Shares'], ['ACME Common Stock', 'ACME Common Stock'], ['Shares! Works Inc', 'Shares! Works'], ['ACME Shares p.q.r.', 'ACME Shares p.q.r.']]) {
      expect(why(`Dealers said ${n} cut its orders.`, { ...o, planName }), n).toBe('kept');
      for (const line of [`${n} will fall.`, `${n} in the U.S. will fall.`, `${n} vs. peers will fall.`, `${n} in Fresno, Calif., will fall.`]) expect(why(line, { ...o, planName }), line).toBe('forecast');
    }
  });
  it('(b) advice right after a name that ends in an end mark of its own is refused: the second sentence is not seen as one, its words are read', () => {
    for (const [planName, n] of [['First BanCorp.', 'First BanCorp.'], ['Yahoo! Inc', 'Yahoo!']]) {
      expect(why(`Dealers cut orders at ${n} said dealers.`, { planName }), n).toBe('kept');
      for (const advice of ['Sell Deere now.', 'Buy shares now.', 'Investors should sell.']) expect(why(`Dealers cut orders at ${n} ${advice}`, { planName }), `${n} ${advice}`).toBe('forbidden');
    }
  });
  it('(b) the date rule reads the words of the name too: a name that makes a date with the words beside it is refused; a name that holds a date word is a name', () => {
    const next = { itemText: 'x', planName: 'NEXT plc' };
    expect(why('Dealers said NEXT cut its orders.', next)).toBe('kept');
    expect(why('Dealers said NEXT week orders will be read.', next)).toBe('names_a_date');
    expect(why('Dealers of NEXT said orders fell on February 11.', next)).toBe('names_a_date');
    expect(why('Dealers said USA TODAY cut its orders.', { itemText: 'x', planName: 'USA TODAY Co., Inc.' })).toBe('kept');
  });
  it('(b) an amount or a longer word that holds the name\'s letters is not the name', () => {
    const o = { itemText: 'Dealers said orders fell.', planName: '3M Company' };
    for (const line of ['Dealers paid $3M for it.', 'Dealers sold 13M of them.', 'Dealers sold 3M% of them.', 'Dealers sold 5.3M of them.']) expect(why(line, o), line).not.toBe('kept');
    expect(why('Dealers said XHP cut orders.', { itemText: 'x', planName: 'HP Inc' })).toBe('stray_ticker');
    expect(why('Dealers said HP-B cut orders.', { itemText: 'x', planName: 'HP Inc' })).toBe('stray_ticker');
  });
  it('(b) a sentence that is kept without the name\'s help is kept as it is, and one name in it twice is put back twice', () => {
    expect(ask('Deere dealers cut orders.', { planName: 'Deere & Company' })).toEqual({ text: 'Deere dealers cut orders.', removed: [] });
    const twice = 'HP Inc dealers said HP cut orders at HP.';
    expect(ask(twice, { itemText: 'x', planName: 'HP Inc' })).toEqual({ text: twice, removed: [] });
    // letters like the ones that stand in for a name, in the sentence itself, change nothing
    const odd = 'Dealers in Qzar and Xzar said HP cut orders.';
    expect(ask(odd, { itemText: 'x', planName: 'HP Inc' })).toEqual({ text: odd, removed: [] });
  });
  it('WRITTEN LIMITS: what (a) and (b) let by, held here', () => {
    // an off-list ticker that the item itself prints is a word of the item's own
    expect(why('Dealers said SFTBY cut orders.', { itemText: 'SoftBank (SFTBY) fell.' })).toBe('kept');
    // on a plan on 3M, the figure and the name are the same letters
    expect(why('Dealers sold 3M units.', { itemText: 'x', planName: '3M Company' })).toBe('kept');
    // a short name that is not how the plan writes it, and is another stock's symbol, is refused as before
    expect(why('Dealers said HP cut orders.', { planName: 'Hewlett-Packard Company' })).toBe('stray_ticker');
    // a real second sentence right after a name that ends in a full stop
    expect(why('Dealers cut orders at First BanCorp. Deere did not comment.', { planName: 'First BanCorp.' })).toBe('kept');
  });
});

// ── 4 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
describe('4. one word from a closed list beside the reason, and never a word of the sentence', () => {
  it('the list, written by hand', () => {
    expect(REMOVED_CATEGORIES).toEqual({
      invisible_character: ['line_break_then_word', 'line_break_then_other', 'tab', 'line_separator', 'mark_in_word', 'other'],
      stray_tail: ['other'],
      more_than_one_sentence: ['after_short_capital_word', 'other'],
    });
    for (const list of Object.values(REMOVED_CATEGORIES)) expect(Object.isFrozen(list)).toBe(true);
  });
  it('a word that is not on the reason\'s own list is not kept, and a reason with no list has no category', () => {
    const plain = { code: 'stray_tail', length: 5, hash: sha256('words') };
    expect(removedOf('stray_tail', 'words', 'other')).toEqual({ ...plain, category: 'other' });
    for (const bad of ['tab', 'closers', 'words', '', null, undefined, 7, ['other']]) expect(removedOf('stray_tail', 'words', bad), JSON.stringify(bad)).toEqual(plain);
    for (const code of ['forbidden', 'plan_words', 'no_line', 'names_a_date', 'toString']) expect(Object.keys(removedOf(code, 'words', 'other')).sort(), code).toEqual(['code', 'hash', 'length']);
  });
  it.each([
    ['a line feed', 0x0a, 'line_break_then_word'], ['a carriage return', 0x0d, 'line_break_then_word'], ['a vertical tab', 0x0b, 'line_break_then_word'], ['a form feed', 0x0c, 'line_break_then_word'], ['the next-line control', 0x85, 'line_break_then_word'],
    ['a tab', 0x09, 'tab'], ['a zero-width space', 0x200b, 'other'], ['the byte-order mark', 0xfeff, 'other'], ['escape', 0x1b, 'other'],
  ])('%s', (_what, code, category) => {
    for (const line of [`${S}.${cp(code)}More.`, `${cp(code)}${S}.`, `Deere dealers${cp(code)} said orders fell.`]) expect(wordOf(line)).toBe(`invisible_character:${category}`);
  });
  it('three breaks that are no plain white space are never dropped, alone or before closing marks: what stands behind them is no word', () => {
    for (const code of [0x0b, 0x0c, 0x85]) for (const after of ['', '}', '"}']) expect(wordOf(`${S}.${cp(code)}${after}`), `${code}${after}`).toBe('invisible_character:line_break_then_other');
  });
  it('the first character nobody can see names the category, whatever follows it', () => {
    expect(wordOf(`${S}.${cp(0x0a)}${cp(0x09)}}x`)).toBe('invisible_character:line_break_then_other');
    expect(wordOf(`${S}.${cp(0x0a)}${cp(0x09)}x`)).toBe('invisible_character:line_break_then_word');
    expect(wordOf(`${S}.${cp(0x09)}${cp(0x0a)}x`)).toBe('invisible_character:tab');
    expect(wordOf(`${S}.${cp(0x200b)}${cp(0x0a)}x`)).toBe('invisible_character:other');
  });
  it('at most four letters and a capital first is a short capital word; five letters, or a small first letter, is not', () => {
    for (const [word, category] of [['Mt', 'after_short_capital_word'], ['Penn', 'after_short_capital_word'], ['Thurs', 'other'], ['ill', 'other'], ['Midwest', 'other'], ['5.2', 'other']]) {
      expect(wordOf(`Dealers near ${word}. Farms cancelled orders.`), word).toBe(`more_than_one_sentence:${category}`);
    }
  });
  it('every other reason has none', () => {
    for (const line of ['You should sell your Deere shares now.', 'The plan has ended.', 'Deere shares could reach $400.', 'Farms cancelled orders on February 11.', null]) {
      expect(Object.keys(lineOf(line).removed[0]).sort(), String(line)).toEqual(['code', 'hash', 'length']);
    }
  });
});
