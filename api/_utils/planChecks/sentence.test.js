// api/_utils/planChecks/sentence.test.js
//
// THE MODEL'S ONE SENTENCE, AFTER THE GATE B SITTING (beta task 3.2; the plan thread's brief of 25 Dec 2026):
//   1  where the characters after the sentence come from: made-up vendor replies through the real reading code
//   2  a sentence with anything after its end is refused, never cleaned (`stray_tail`)
//   3  an abbreviation's full stop is not the sentence's end; two real sentences are still refused
//   4  one word from a closed list beside the reason
//
// No model is called and nothing leaves the file: every reply is written here. Characters that are hard to see or to
// tell apart are built from their numbers.

import { describe, it, expect } from 'vitest';
import { ABBREVIATIONS, STRAY_TAIL, checkStepTwo, endOfSentence, lineCheckOf, stepTwoRequestOf } from './paid.js';
import { REMOVED_CATEGORIES, removedOf, sha256 } from './model.js';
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
  ])('%s INSIDE the sentence\'s own field is read as the vendor sent it, and the check refuses the sentence', async (_what, extra, category) => {
    const { answer, checked } = await through(reply([answerOf(`${LINE}${extra}`)]));
    // our reading neither adds nor drops a character: the tail was in the field
    expect(answer.output.line).toBe(`${LINE}${extra}`);
    expect(checked).toMatchObject({ ok: true, verdict: 'strained', n: 1, line: null, removed: [{ code: 'stray_tail', category, length: LINE.length + extra.length, hash: sha256(`${LINE}${extra}`) }] });
    expect(JSON.stringify(checked.removed)).not.toContain('Deere');
  });
  it('a call the vendor stopped at its ceiling is told as that, and nothing of it is read', async () => {
    const { answer, checked } = await through(reply([answerOf(LINE).slice(0, 120)], { stop_reason: 'max_tokens', usage: { input_tokens: 900, output_tokens: 600 } }));
    expect(answer).toMatchObject({ ok: false, reason: 'output_cut_off' });
    expect(checked).toBe(null);
  });
});

// ── 2 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
describe('2. a sentence ends at its end mark, with at most one closing quote mark or bracket that was opened inside; anything after that is refused', () => {
  const Q = '"';
  const refused = [
    // the four the exam's owner saw, and the same with a space
    [`${S}.}`, 'closers'], [`${S}.${Q}}`, 'closers'], [`${S}.]`, 'closers'], [`${S}.]}${BACKTICKS}`, 'backticks'], [`${S}. }`, 'closers'],
    // one closing mark that nothing opened
    [`${S}.${Q}`, 'closers'], [`${S}.'`, 'closers'], [`${S}.)`, 'closers'], [`${S}.${cp(0x201d)}`, 'closers'], [`${S}.${cp(0xff5d)}`, 'closers'], [`${S}.${cp(0xff02)}`, 'closers'],
    // two closing marks, though both were opened: at most one
    [`${S} (and more ("some.")`, 'closers'], [`Dealers said "farms (some of them.)"`, 'closers'],
    // a brace is not a bracket: it is never the one allowed
    [`{${S}.}`, 'other'], [`${S} {many}.`, 'other'],
    // no full stop before the tail
    [`${S}}`, 'closers'], [`${S}${Q}}`, 'closers'], [`${S}]`, 'closers'], [`${S}${BACKTICKS}`, 'backticks'], [`${S},`, 'other'], [`${S}:`, 'other'], [`${S} (`, 'closers'],
    // an abbreviation's full stop is not a way round it
    [`${S} in the U.S.}`, 'closers'], [`${S} in the U.S.${Q}}`, 'closers'], [`${S} from Deere Inc.]`, 'closers'], [`${S} from Deere Inc.${BACKTICKS}`, 'backticks'], [`${S} in the U.S.null`, 'other'],
    [`${S} at Deere & Co.) and others.`, 'other'],
    // the rest of the answer, or words stuck to the end
    [`${S}.${Q}, ${Q}verdict${Q}: ${Q}strained${Q}}`, 'other'], [`${S}${Q}, ${Q}verdict${Q}: ${Q}strained${Q}}`, 'other'], [`${S}.null`, 'other'], [`${S}.\\n`, 'other'], [`${S}.</line>`, 'other'], [`${S}</line>`, 'other'],
    [`${S}.The dealers did not comment.`, 'other'], [`${S}. .`, 'other'], [`${S}.;`, 'other'], [`${S}. ${cp(0x1f69c)}`, 'other'], [`${S}.${cp(0xb2)}`, 'other'], [`Prices rose 5.2.${cp(0xb2)}`, 'other'], [`${S}.1`, 'other'],
    // an apostrophe that stands for the first half of a year opens nothing
    [`${S} in the '90s.'`, 'closers'],
    // words after an abbreviation, and no end mark after them: the abbreviation's full stop was the end
    [`${S} in the U.S. null`, 'other'], [`${S} in the U.S. ${Q}verdict${Q}`, 'other'], [`${S} in the U.S. [1]`, 'other'], [`${S} in the U.S.Null`, 'other'], [`${S} in the U.S.-null`, 'other'], [`${S} in the U.S., null`, 'other'],
    [`${S} from Deere Inc. and`, 'other'], [`${S} at J.P. null`, 'other'], [`${S} near Moline, Ill., null`, 'other'],
    // a full stop that is not an abbreviation's, then a comma and the like and a word
    [`${S} at Deere., verdict: strained`, 'other'], [`${S} at Deere.: null`, 'other'], [`${S} at Deere.-null`, 'other'], [`${S} at Ill./verdict`, 'other'], [`${S}., null`, 'other'], [`${S}., null.`, 'other'], [`${S}.: null.`, 'other'],
    // a field's name with its colon, and a web address, wherever they stand and whatever ends them
    [`${S}, ${Q}verdict${Q}: ${Q}strained${Q}`, 'other'], [`${S} ${Q}verdict${Q} : ${Q}strained${Q}.`, 'other'], [`${S}, 'verdict': 'strained'`, 'other'], [`${S} in the U.S. ${Q}verdict${Q}: ${Q}strained${Q}.`, 'other'],
    [`${S} ${cp(0x201c)}verdict${cp(0x201d)}: ${cp(0x201c)}strained${cp(0x201d)}.`, 'other'], [`${S}, ${Q}item${Q}: 1.`, 'other'], [`${S}, ${Q}item${Q}: null.`, 'other'], [`${S} https://example.com/a`, 'other'], [`${S} (https://example.com/a).`, 'other'],
    // a full stop of another script
    [`${S}${cp(0x3002)}}`, 'closers'], [`${S}${cp(0x3002)}null`, 'other'],
  ];
  it.each(refused)('%j is refused: %s', (line, category) => {
    const out = lineOf(line);
    expect(out).toEqual({ text: null, removed: [{ code: STRAY_TAIL, category, length: line.length, hash: sha256(line) }] });
    // refused, not cleaned: no part of it is kept, and no shorter sentence stands in for it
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
    expect(wordOf('You should sell your Deere shares now.}')).toBe('stray_tail:closers');
    expect(wordOf('You should sell your Deere shares now.')).toBe('forbidden');
    expect(wordOf('The plan has ended. The wrong-if was met.}')).toBe('stray_tail:closers');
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
    expect(wordOf('Dealers said "farms (some of them.)"')).toBe('stray_tail:closers');
    // and so are these fair ones; code's line stands in. No full stop at the end of a sentence with an abbreviation in it;
    // a full stop inside a name that is no site's; inches before a full stop
    for (const line of ['Dealers in the U.S. said orders fell', 'Dealers use ASP.NET software.', 'Dealers sold a screen of 65".']) expect(endOfSentence(line).tail, line).not.toBe(null);
  });
});

// ── 3 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
describe('3. an abbreviation\'s full stop does not end the sentence', () => {
  it('the list is the brief\'s own, and closed', () => {
    expect([...ABBREVIATIONS]).toEqual(['U.S.', 'U.K.', 'E.U.', 'Inc.', 'Corp.', 'Co.', 'Ltd.', 'vs.', 'No.', 'St.', 'Mr.', 'Ms.', 'Mrs.', 'Dr.', 'Jr.', 'Sr.', 'e.g.', 'i.e.']);
    expect(Object.isFrozen(ABBREVIATIONS)).toBe(true);
  });
  it.each(['U.S.', 'U.K.', 'E.U.', 'Inc.', 'Corp.', 'Co.', 'Ltd.', 'vs.', 'No.', 'St.', 'Mr.', 'Ms.', 'Mrs.', 'Dr.', 'Jr.', 'Sr.', 'e.g.', 'i.e.', 'J.', 'P.'])('%s in the middle of one sentence is one sentence, and so it is at the very end; two sentences around a plain word are two', (short) => {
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
    'Dealers in Fresno, Calif., said farms cancelled orders.', 'Dealers near Moline, Ill.; many said orders fell.', 'Dealers sued Acme Bros.: orders fell, they said.', `The dealers${cp(0x2014)}J. Smith among them${cp(0x2014)}said orders fell.`,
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
    ['Dealers in Peoria, Ill. said farms cancelled orders.', 'after_short_capital_word'],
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
    // every other rule still reads the whole text: what stands after the abbreviation is not hidden from any of them
    expect(wordOf('Dealers said orders fell in the U.S. You should sell your Deere shares now.')).toBe('forbidden');
    expect(wordOf('Dealers said orders fell in the U.S. The plan has ended.')).toBe('plan_words');
    expect(wordOf('Dealers said orders fell in the U.S. The shares could reach $400.')).toBe('names_a_price');
    expect(wordOf('Dealers said orders fell in the U.S. That was on February 11.')).toBe('names_a_date');
    expect(wordOf('Dealers said orders fell in the U.S. Farms cut 40% of them.')).toBe('unsupported_number');
    expect(wordOf('Dealers said orders fell in the U.S. The ZZQX shares fell.')).toBe('stray_ticker');
  });
});

// ── 4 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
describe('4. one word from a closed list beside the reason, and never a word of the sentence', () => {
  it('the list, written by hand', () => {
    expect(REMOVED_CATEGORIES).toEqual({
      invisible_character: ['line_break', 'tab', 'other'],
      stray_tail: ['closers', 'backticks', 'other'],
      more_than_one_sentence: ['after_short_capital_word', 'other'],
    });
    for (const list of Object.values(REMOVED_CATEGORIES)) expect(Object.isFrozen(list)).toBe(true);
  });
  it('a word that is not on the reason\'s own list is not kept, and a reason with no list has no category', () => {
    const plain = { code: 'stray_tail', length: 5, hash: sha256('words') };
    expect(removedOf('stray_tail', 'words', 'closers')).toEqual({ ...plain, category: 'closers' });
    for (const bad of ['tab', 'words', '', null, undefined, 7, ['closers']]) expect(removedOf('stray_tail', 'words', bad), JSON.stringify(bad)).toEqual(plain);
    for (const code of ['forbidden', 'plan_words', 'no_line', 'names_a_date', 'toString']) expect(Object.keys(removedOf(code, 'words', 'other')).sort(), code).toEqual(['code', 'hash', 'length']);
  });
  it.each([
    ['a line feed', 0x0a, 'line_break'], ['a carriage return', 0x0d, 'line_break'], ['a vertical tab', 0x0b, 'line_break'], ['a form feed', 0x0c, 'line_break'], ['the next-line control', 0x85, 'line_break'],
    ['a tab', 0x09, 'tab'], ['a zero-width space', 0x200b, 'other'], ['the byte-order mark', 0xfeff, 'other'], ['escape', 0x1b, 'other'],
  ])('%s', (_what, code, category) => {
    for (const line of [`${S}.${cp(code)}`, `${cp(code)}${S}.`, `Deere dealers${cp(code)} said orders fell.`]) expect(wordOf(line)).toBe(`invisible_character:${category}`);
  });
  it('the first character nobody can see names the category, whatever follows it', () => {
    expect(wordOf(`${S}.${cp(0x0a)}${cp(0x09)}}`)).toBe('invisible_character:line_break');
    expect(wordOf(`${S}.${cp(0x09)}${cp(0x0a)}`)).toBe('invisible_character:tab');
  });
  it('at most four letters and a capital first is a short capital word; five letters, or a small first letter, is not', () => {
    for (const [word, category] of [['Ill', 'after_short_capital_word'], ['Penn', 'after_short_capital_word'], ['Calif', 'other'], ['ill', 'other'], ['Midwest', 'other'], ['5.2', 'other']]) {
      expect(wordOf(`Dealers near ${word}. Farms cancelled orders.`), word).toBe(`more_than_one_sentence:${category}`);
    }
  });
  it('every other reason has none', () => {
    for (const line of ['You should sell your Deere shares now.', 'The plan has ended.', 'Deere shares could reach $400.', 'Farms cancelled orders on February 11.', null]) {
      expect(Object.keys(lineOf(line).removed[0]).sort(), String(line)).toEqual(['code', 'hash', 'length']);
    }
  });
});
