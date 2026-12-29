// scripts/plain-lines/heldOutPass.test.js
//
// Plain plan ideas, Part B: THE HELD-OUT PASS'S TOOL, on made-up forms only (the build prompt's B9 and section 5: "with
// a dry run on made-up forms. Do not run it for real."; the go of 27 Dec 2026, section 4).
//   - THE DRY RUN, end to end, here and nowhere else: made-up records in a temp folder, the tool's own stand-in for the
//     model, the two files written outside the repository. The script file itself is never executed by the build.
//   - what the exam owner's file holds for each form, and that the counts page and the screen hold numbers only;
//   - the setting is typed, both lines or the question alone, and which one ran is on the screen and in both files;
//   - an older sitting's forms, of 11 Dec 2026, are read and run as the app would read them today;
//   - the cap of $2, the same 6 seconds and one attempt as the app, and timeouts counted;
//   - who can start a real pass: a person at a terminal, with the key set, typing the folders and the go;
//   - the exam owner's file is opened before the first call and written form by form, so a folder that cannot be
//     written costs nothing and a pass that is stopped keeps what it paid for;
//   - "outside the repository" by the real paths, a link above a folder that is not made yet included.
// The model's own adapter is stood in for by one that fails the test if it is ever reached. Every form, company and
// line here is made up.

import nodeFs, { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, rmdirSync, symlinkSync, unlinkSync, writeFileSync, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { PassThrough, Writable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { parse } from '@babel/parser';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const vendor = vi.hoisted(() => ({ calls: 0 }));
vi.mock('../../api/_utils/sharedResearch/modelTurn.js', async (importOriginal) => ({
  ...(await importOriginal()),
  runTurn: async () => { vendor.calls += 1; throw new Error('test: the model is never called from this file'); },
}));

import {
  CAP_REACHED, CAP_USD_MOST, COUNTS_NAME, DRY_PREFIX, END_LINE, GO_WORD, KEY_NAME, LONG_TEST, PRINT_NAME, REPO_ROOT, RULE_FILES, RULE_LOADS, SETTINGS, TOOL_ERROR, TYPED_AHEAD_SETTLE_MS, USAGE, canBeAFolder, countsOf,
  countsPageOf, dryTurnOf, formBlockOf, inACheckout, isInside, loadsHashOf, main as mainOf, mostOneCallUsd, passOver as passOverOf, pinsOf, readRecords, realOf, refusalsOf, rulesHashOf, settingOf, sittingOf, symbolsOf, unbuiltBlockOf, uncountedClosingOf, uncountedPageOf, unseenOf,
} from './heldOutPass.js';
import { PLAIN_CALL_ATTEMPTS, PLAIN_CALL_MS, plainReservationOf } from '../../api/_utils/plainLines/call.js';
import { REFUSALS } from '../../api/_utils/plainLines/checks.js';
import { plainInputOf } from '../../api/_utils/plainLines/lines.js';
import { PLAIN_END, PLAIN_OUTPUT_TOKENS, PLAIN_SCHEMA_BOTH, PLAIN_SCHEMA_QUESTION, PLAIN_SYSTEM_BOTH, PLAIN_SYSTEM_QUESTION, PLAIN_WORDS_VERSION, plainRequestOf } from '../../api/_utils/plainLines/prompt.js';
import { STORED_QUESTION, STORED_TESTS, TYPED_WORDS, formOf, formOfDecember11 } from '../../api/_utils/plainLines/__fixtures__/forms.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const NOW = Date.parse('2026-12-28T15:00:00.000Z');
/**
 * Before it throws away lines typed ahead, a real run waits TYPED_AHEAD_SETTLE_MS for them to arrive. The runs here
 * wait a moment only (long enough for a line written a turn of the loop earlier to arrive); a row may hand its own.
 */
const quickly = () => new Promise((resolve) => { setTimeout(resolve, 15); });
/**
 * The tool, with its setting given. The setting has no default, so a run that says nothing of it is a run over both
 * lines here, typed as an argument; a row about the setting itself hands its own, or starts `bareMain`.
 */
const bareMain = (a) => mainOf({ settle: quickly, ...a });
const main = (a) => bareMain({ ...a, argv: a.argv.includes('--setting') ? a.argv : ['--setting', 'both', ...a.argv] });
/** The same for the pass itself, called on its own: over both lines, unless a row hands its setting. */
const passOver = (a) => passOverOf({ setting: 'both', ...a });
const made = [];
const tempDir = (name) => { const dir = mkdtempSync(path.join(os.tmpdir(), `plain-lines-${name}-`)); made.push(dir); return dir; };
afterAll(() => { for (const dir of made) rmSync(dir, { recursive: true, force: true }); });

/** A made-up record as the sittings keep one: a case id, a run, and the stored session with its form. */
const recordOf = (caseId, run, form, { offerId = null } = {}) => ({
  schema: 'a-made-up-record/1', caseId, run, sentence: TYPED_WORDS,
  stored: { session: { sessionId: `s-${caseId}-${run}`, form, ...(offerId ? { offerId } : {}) }, record: { findings: [] } },
});
/** A made-up sitting: a records folder of eight files, and things beside them the tool must pass over. */
function sittingAt(root, name, { extra = [] } = {}) {
  const folder = path.join(root, name, 'run-20270101', 'records');
  if (existsSync(folder)) return folder;
  mkdirSync(folder, { recursive: true });
  const write = (file, value) => writeFileSync(path.join(folder, file), typeof value === 'string' ? value : JSON.stringify(value));
  write('zc01-r1.json', recordOf('zc-01', 1, formOf({ kind: 'figure' })));
  write('zc01-r2.json', recordOf('zc-01', 2, formOf({ kind: 'date', route: 'direction' })));
  write('zc02-r1.json', recordOf('zc-02', 1, formOf({ kind: 'news', route: 'one_company', read: 'ticker' })));
  write('zc03-r1.json', recordOf('zc-03', 1, formOf({ kind: 'price' })));
  write('zc04-r1.json', recordOf('zc-04', 1, formOf({ kind: 'figure', over: { choice: { symbol: 'QQZA', name: 'Quillfeather Lanterns', by: 'player', fromContext: false } } })));
  write('zc05-r1.json', recordOf('zc-05', 1, formOf({ kind: 'news' })));
  write('zc06-r1.json', recordOf('zc-06', 1, { ...formOf({ kind: 'news' }), state: 'open' }));
  write('zc07-r1.json', recordOf('zc-07', 1, formOf({ kind: 'figure', over: { fields: { ...formOf().fields, wrongIf: { state: 'not_verified', text: null, check: null, value: null } } } })));
  write('broken.json', '{ not json');
  write('no-session.json', { caseId: 'zc-99', run: 1, stored: {} });
  write('notes.txt', 'a file that is no record');
  mkdirSync(path.join(folder, 'a-folder-inside'));
  writeFileSync(path.join(folder, 'a-folder-inside', 'zc08-r1.json'), JSON.stringify(recordOf('zc-08', 1, formOf({ kind: 'news' }))));
  for (const [file, value] of extra) write(file, value);
  return folder;
}

/** A terminal that types the next answer when it is asked a question. */
function terminal(answers = [], { isTTY = true } = {}) {
  const input = new PassThrough();
  const left = [...answers];
  const chunks = [];
  const asked = [];
  const output = new Writable({
    write(chunk, _encoding, done) {
      const said = String(chunk);
      chunks.push(said);
      if (/: $/.test(said)) { asked.push(said); if (left.length > 0) { const next = left.shift(); setImmediate(() => input.write(`${next}\n`)); } }
      done();
    },
  });
  return { io: { input, output, isTTY }, screen: () => chunks.join(''), asked, left };
}
/**
 * A terminal that types an answer only to the questions it is told of: [a question's opening words, what is typed],
 * each used once. What is typed may hold several lines, as a paste does. Any other question is left unanswered.
 */
function terminalBy(pairs, { isTTY = true } = {}) {
  const input = new PassThrough();
  const left = pairs.map(([opens, typed]) => ({ opens, typed }));
  const chunks = [];
  const asked = [];
  const output = new Writable({
    write(chunk, _encoding, done) {
      const said = String(chunk);
      chunks.push(said);
      if (/: $/.test(said)) {
        asked.push(said);
        const at = left.findIndex((p) => said.startsWith(p.opens));
        // what is typed may be a deed in place of words: closing the terminal, say
        if (at !== -1) { const [{ typed }] = left.splice(at, 1); setImmediate(() => (typeof typed === 'function' ? typed(input) : input.write(typed))); }
      }
      done();
    },
  });
  return { io: { input, output, isTTY }, screen: () => chunks.join(''), asked, left, input };
}
const KEY = { [KEY_NAME]: 'a-made-up-key-that-is-never-sent' };
/** A stand-in for the model that a test hands to a real-shaped run: it answers every call the same way, and keeps what it was asked. */
function standIn(answerOf) {
  const calls = [];
  const turn = async (asked) => { calls.push(asked); return answerOf(asked, calls.length); };
  return { turn, calls };
}
const usage = { input: 1000, output: 50 };
const good = ({ schema }) => ({
  ok: true, usage, model: 'a-made-up-model', elapsedMs: 1234, costUsd: 0.0025,
  output: Object.hasOwn(schema.properties, 'plainTest')
    ? { plainTest: 'the kettle boils more slowly than before', plainQuestion: 'Does the lantern still burn through the night?', end: PLAIN_END }
    : { plainQuestion: 'Does the lantern still burn through the night?', end: PLAIN_END },
});
const cutOff = () => ({ ok: false, reason: 'aborted', usage: null, model: 'a-made-up-model', elapsedMs: PLAIN_CALL_MS, costUsd: null });
/** What the call's request is built from, of a form's input (as call.js builds it). */
const requestPartsOf = (input) => ({ company: input.company.short, route: input.route, test: input.test, question: input.question.text });
/** What stands over a line the model was asked for and that was not kept (the call failed, or its answer was not whole or left it out). */
const NO_LINE_KEPT = 'NO LINE KEPT (the model was asked: its call failed or was cut off, or its answer was not whole or left this line out)';
/** Words of the made-up forms and of the stand-ins' lines: none may be on the counts page or on the screen. */
const NEVER_IN_COUNTS = [
  'Zentrobe', 'ZNTB', 'Quillfeather', 'QQZA', 'Harrowgate', 'sheds', 'second yard', 'dry run line', 'kettle', 'lantern', 'XYZZY', TYPED_WORDS,
  STORED_QUESTION.text, ...Object.values(STORED_TESTS).map((t) => t.text),
];

let out;
let root;
beforeEach(() => { vendor.calls = 0; out = tempDir('out'); root = tempDir('records'); });
afterEach(() => { expect(vendor.calls).toBe(0); });

/**
 * The code alone, by the parser's own tokens: every comment taken out, and every text of words emptied (a string, or
 * a part of a template, that is not exactly one name). What a template holds between its braces is code and stays,
 * and so does a name standing alone between quote marks: fs['writeFileSync'] is a use of the file system.
 */
const codeAloneOf = (src) => {
  let out = src;
  const tokens = [...parse(src, { sourceType: 'module', tokens: true }).tokens].sort((a, b) => b.start - a.start);
  for (const t of tokens) {
    const kind = typeof t.type === 'string' ? t.type : t.type.label;
    const raw = src.slice(t.start, t.end);
    const put = (text) => { out = out.slice(0, t.start) + text + out.slice(t.end); };
    // a comment leaves a space behind, as the language reads it: "await/* */import" is two words, not one (the sixth review)
    if (kind === 'CommentBlock' || kind === 'CommentLine') put(' ');
    else if (kind === 'string' && !/^(['"])[\w$]+\1$/.test(raw)) put('\'\'');
    else if (kind === 'template' && !/^[\w$]+$/.test(raw)) put('');
    else if (kind === 'regexp') put('/x/');
  }
  return out;
};

describe('the numbers the pass is held to', () => {
  it('the cap is $2 at the most, and the most one call can cost is the app\'s own set-aside', () => {
    expect(CAP_USD_MOST).toBe(2);
    expect(mostOneCallUsd()).toBe(0.027995);
    const { model } = plainReservationOf();
    expect([model.maxInputTokens, model.maxOutputTokens, model.attempts]).toEqual([10398, PLAIN_OUTPUT_TOKENS, 1]);
  });

  it('the same 6 seconds and one attempt as the app, and the words version that is pinned', () => {
    expect(pinsOf()).toMatchObject({ wordsVersion: PLAIN_WORDS_VERSION, callMs: 6000, attempts: 1 });
    expect([PLAIN_CALL_MS, PLAIN_CALL_ATTEMPTS, PLAIN_WORDS_VERSION]).toEqual([6000, 1, 2]);
    for (const hash of ['systemBoth', 'systemQuestion', 'schemaBoth', 'schemaQuestion', 'tradeWords']) expect(pinsOf()[hash]).toMatch(/^[0-9a-f]{12}$/);
  });
});

describe('reading a records folder', () => {
  it('only the .json files directly in the folder it is given, in the order of case and run; the rest is passed over and counted', () => {
    const folder = sittingAt(root, 'made-up-sitting');
    const read = readRecords(folder);
    expect([read.sitting, read.files, read.unreadable]).toEqual(['made-up-sitting/run-20270101', 10, 2]);
    expect(read.forms.map((f) => [f.caseId, f.run, f.state])).toEqual([
      ['zc-01', 1, 'complete'], ['zc-01', 2, 'complete'], ['zc-02', 1, 'complete'], ['zc-03', 1, 'complete'], ['zc-04', 1, 'complete'], ['zc-05', 1, 'complete'], ['zc-06', 1, 'open'], ['zc-07', 1, 'complete'],
    ]);
    // the folder inside it is never opened: its record is not among them
    expect(read.forms.some((f) => f.caseId === 'zc-08')).toBe(false);
  });

  it('a sitting is named by the two folders above "records"; any other folder by its own name', () => {
    expect(sittingOf(path.join(root, 'form-x', 'run-1', 'records'))).toBe('form-x/run-1');
    expect(sittingOf(path.join(root, 'somewhere'))).toBe('somewhere');
  });

  it('inside or outside a folder, by the real paths', () => {
    expect([isInside(path.join(REPO_ROOT, 'docs'), REPO_ROOT), isInside(REPO_ROOT, REPO_ROOT), isInside(out, REPO_ROOT), isInside(path.join(REPO_ROOT, '..'), REPO_ROOT)]).toEqual([true, true, false, false]);
    expect(isInside(path.join(REPO_ROOT, 'docs', '..', '..', path.basename(REPO_ROOT), 'api'), REPO_ROOT)).toBe(true);
  });
});

describe('THE DRY RUN ON MADE-UP FORMS, end to end', () => {
  const dry = async (more = []) => {
    const folder = sittingAt(root, 'made-up-sitting');
    const t = terminal([], { isTTY: false });
    const done = await main({ argv: ['--dry-run', '--records', folder, '--out', out, ...more], env: {}, io: t.io, now: () => NOW });
    return { done, screen: t.screen(), asked: t.asked, print: () => readFileSync(path.join(out, `${DRY_PREFIX}${PRINT_NAME}`), 'utf8'), counts: () => readFileSync(path.join(out, `${DRY_PREFIX}${COUNTS_NAME}`), 'utf8') };
  };

  it('it asks nothing, calls no model, and writes its two files, marked as a dry run, outside the repository', async () => {
    const { done, asked, print, counts } = await dry();
    expect(done).toMatchObject({ code: 0, rows: 8, stoppedAtCap: false });
    expect(asked).toEqual([]);
    expect(readdirSync(out).sort()).toEqual([`${DRY_PREFIX}${COUNTS_NAME}`, `${DRY_PREFIX}${PRINT_NAME}`].sort());
    expect(isInside(out, REPO_ROOT)).toBe(false);
    for (const page of [print(), counts()]) expect(page).toContain('DRY RUN ON MADE-UP FORMS. No model was called and nothing here is a result.');
  });

  it('the exam owner\'s file holds, for each form, everything the go lists', async () => {
    const { print } = await dry(['--marked', 'qqza']);
    const page = print();
    const blocks = page.split(/^## \d+\. /m).slice(1, 9);
    expect(blocks).toHaveLength(8);
    // the sitting, the case id and the run; a marked symbol's form says so
    expect(blocks.map((b) => b.split('\n')[0])).toEqual([
      'made-up-sitting/run-20270101 · case zc-01 · run 1', 'made-up-sitting/run-20270101 · case zc-01 · run 2', 'made-up-sitting/run-20270101 · case zc-02 · run 1',
      'made-up-sitting/run-20270101 · case zc-03 · run 1', 'made-up-sitting/run-20270101 · case zc-04 · run 1 · MARKED', 'made-up-sitting/run-20270101 · case zc-05 · run 1',
      'made-up-sitting/run-20270101 · case zc-06 · run 1', 'made-up-sitting/run-20270101 · case zc-07 · run 1',
    ]);
    const [figure, date, news, price, , , open, noTest] = blocks;
    // the company, the kind, the route word, the stored test with its figure or day, the stored question
    expect(figure).toContain('- company: Zentrobe Sheds, Inc. (ZNTB); the name the call is given: Zentrobe Sheds');
    expect(figure).toContain('- the test\'s kind: figure');
    expect(figure).toContain('- the route word sent: idea');
    expect(figure).toContain(`- the stored test: ${STORED_TESTS.figure.text}`);
    expect(figure).toContain('- its figure or day: figure: 1,121 sheds');
    expect(figure).toContain(`- the stored question: ${STORED_QUESTION.text}`);
    expect(date).toContain('- the route word sent: area');
    expect(date).toContain('- its figure or day: day: 2027-06-30');
    expect(news).toContain('- the route word sent: company');
    expect(news).toContain('- its figure or day: none (a news test holds neither)');
    // each line as written, trimmed, refused with its reason, shown, and by code or by model
    expect(figure).toContain('- the plain test, written by the model:\n  - as written: "dry run line a for the test"\n  - a tail dropped before the checks: no\n  - refused: no\n  - shown: dry run line a for the test\n  - the shown line holds a number or a day (the company\'s own name aside): no');
    expect(figure).toContain('- the plain question, written by the model:\n  - as written: "Is this dry run line a for the question?"\n  - a tail dropped before the checks: no\n  - refused: no\n  - shown: Is this dry run line a for the question?');
    expect(date).toContain('  - as written: "dry run line b holds 12 of something"\n  - a tail dropped before the checks: no\n  - refused: YES, number (digit)\n  - shown: (nothing: today\'s words stay)');
    expect(news).toContain('  - as written: "This dry run line c asks nothing"\n  - a tail dropped before the checks: no\n  - refused: YES, shape (no_question_mark)');
    // a price test: its line is code's, at no cost, and the form's one call writes the question
    expect(price).toContain('- the plain test, written by CODE (no model, no cost):\n  - as written: (none)\n  - a tail dropped before the checks: no\n  - refused: no\n  - shown: Zentrobe Sheds\'s stock falls 20% from its Dec 21 close\n  - the shown line holds a number or a day (the company\'s own name aside): yes');
    expect(price).toContain('- its figure or day: price: falls 20% from the close of 2026-12-21');
    // the call: elapsed time, timeout, cost, and the words version
    expect(figure).toMatch(/- the call: made; failed: no; timeout: no; elapsed: 5 ms of 6000 ms; cost: \$0\.002200; tokens in 900, out 40\n- words version: 2\n/);
    expect(price).toContain('- the call: made; failed: timeout; timeout: YES; elapsed: 6000 ms of 6000 ms; cost: (not known); tokens in (not known), out (not known)');
    // its call was cut off: the model was asked and no line was kept, and the line says that (the sixth review)
    expect(price).toContain(`- the plain question, ${NO_LINE_KEPT}:\n  - as written: (none)\n  - a tail dropped before the checks: no\n  - refused: YES, missing (timeout)`);
    expect(price).not.toContain('written by the model');
    // "written by the model" stands only over a line that has words of the model's under it, in every block
    let modelLines = 0;
    for (const block of blocks) {
      const lines = block.split('\n');
      lines.forEach((l, i) => { if (l.endsWith(', written by the model:')) { modelLines += 1; expect(lines[i + 1]).toMatch(/^ {2}- as written: "/); } });
    }
    expect(modelLines).toBeGreaterThan(5);
    // what the row and the guide's sheet would show
    expect(figure).toContain('- the Plans tab\'s row and the guide\'s sheet would show: the plain clause, under "What could go wrong" (it leaves a number or a day out)\n');
    expect(price).toContain('- the Plans tab\'s row and the guide\'s sheet would show: the plain clause, after "Wrong if"\n');
    expect(date).toContain('- the Plans tab\'s row and the guide\'s sheet would show: today\'s line (no plain line)\n');
    // forms that get no plain lines are in the print too, with why
    expect(open).toContain('- no plain lines for this form: its stored form is not complete (state: open)');
    expect(noTest).toContain('- no plain lines for this form: it holds no chosen company, no filled test of a known kind or no filled question');
    // then the refusals in total, by reason, every reason named
    const totals = page.slice(page.indexOf('## Refusals in total, by reason'));
    for (const reason of REFUSALS) expect(totals).toMatch(new RegExp(`^- ${reason}: \\d+$`, 'm'));
  });

  it('a bad ending and a dropped tail are in the print: neither line is taken from an answer with a wrong ending', async () => {
    const { print } = await dry();
    const blocks = print().split(/^## \d+\. /m);
    const wrongEnd = blocks[5];
    expect(wrongEnd).toContain('- the call: made; failed: bad_answer; timeout: no');
    expect(wrongEnd.match(/refused: YES, missing \(bad_answer\)/g)).toHaveLength(2);
    // no line is kept from an answer that was not whole: neither line is said to be the model's (the sixth review)
    expect(wrongEnd.split('\n').filter((l) => l === `- the plain test, ${NO_LINE_KEPT}:` || l === `- the plain question, ${NO_LINE_KEPT}:`)).toHaveLength(2);
    expect(wrongEnd).not.toContain('written by the model');
    const tail = blocks[6];
    expect(tail).toContain('  - as written: "dry run line f with the word guidance"\n  - a tail dropped before the checks: no\n  - refused: YES, trade_word (list)');
    // the dropped tail shows exactly as it came: the model's own quote mark is written \" between the page's quote marks
    expect(tail).toContain('  - as written: "Is this dry run line f for the question?\\")"\n  - a tail dropped before the checks: closers\n  - refused: no\n  - shown: Is this dry run line f for the question?');
  });

  it('THE COUNTS PAGE AND THE SCREEN HOLD NUMBERS ONLY: no sentence, no company\'s name, no line of a model', async () => {
    const { screen, counts, print } = await dry(['--marked', 'QQZA, ZZZZ']);
    for (const words of NEVER_IN_COUNTS) {
      expect(counts(), words).not.toContain(words);
      expect(screen, words).not.toContain(words);
    }
    // the print does hold them: the check above is not blind
    expect(print()).toContain('Zentrobe Sheds');
    expect(print()).toContain('dry run line a for the test');
    // the screen shows the counts page whole, and where the two files are
    expect(screen).toContain(counts());
    expect(screen).toContain(path.join(out, `${DRY_PREFIX}${PRINT_NAME}`));
  });

  it('the counts: by kind and by sitting, the calls and the timeouts, each line\'s outcomes, numbers held, rows shown, and the marked symbols apart', async () => {
    const { counts, print } = await dry(['--marked', 'QQZA']);
    const page = counts();
    const [all, unmarked, marked] = page.split(/^### /m).slice(1);
    expect(all).toContain('- records read: 8; by the form\'s state: complete 7; open 1');
    expect(all).toContain('- forms that get plain lines (complete, with a company, a filled test of a known kind and a filled question): 6');
    expect(all).toContain('- forms not carried through the call and its checks, and why (a form the tool failed on may still have had its call made and paid for: the next line counts those): no_plain_input 1; not_complete 1');
    expect(all).toContain('- stored tests by kind: date 1; figure 2; news 2; price 1');
    expect(all).toContain('- stored tests by kind, for each sitting: made-up-sitting/run-20270101: date 1; made-up-sitting/run-20270101: figure 2; made-up-sitting/run-20270101: news 2; made-up-sitting/run-20270101: price 1');
    expect(all).toContain('- forms the tool failed on after a call was started for them, by what came back from the call (the call and its money are in the counts of calls below; their lines are in none of the counts of lines, numbers and rows): none');
    expect(all).toContain('- forms whose block the tool could not build for the exam owner\'s file: 0; of them, with a note in that file in their place: 0 (each is counted on this page as any other form is)');
    expect(all).toContain('- calls made (one that may have been made and did not answer the tool counts as one; the call of a form the tool then failed on is among them): 6; timeouts: 1; failed, by reason: bad_answer 1; timeout 1; no call, by reason: none');
    expect(all).toContain('- calls whose cost is known: 5, $0.011000 in all; calls whose cost is not known (counted at the most one call can cost): 1');
    // WHOSE LINE IT IS TO WRITE, not how many were written (the eighth review): of the model's five tests one ended
    // with no line kept, and the line under this one says so
    expect(all).toContain('- the plain test, whose line it is to write (a line that was not kept or not built is counted here too: the next line says how each one ended): code 1; model 5');
    expect(all).not.toContain('the plain test, written by:');
    expect(print().match(/^- the plain test, written by the model:$/gm)).toHaveLength(4);
    expect(print().match(/^- the plain test, NO LINE KEPT /gm)).toHaveLength(1);
    expect(all).toContain('- the plain test: missing (bad_answer) 1; refused: number 1; refused: trade_word 1; shown 3');
    expect(all).toContain('- the plain question: missing (bad_answer) 1; missing (timeout) 1; refused: shape 1; shown 3');
    expect(all).toContain('- the plain question, a tail dropped before the checks, by category: closers 1');
    expect(all).toContain('- shown plain tests that hold a number or a day, by kind: figure: holds none 1; news: holds none 1; price: holds a number or a day 1');
    expect(all).toContain('- what the Plans tab\'s row and the guide\'s sheet would show: the plain clause, after "Wrong if" 2; the plain clause, under "What could go wrong" (it leaves a number or a day out) 1; today\'s line (no plain line) 3');
    expect(unmarked).toContain('- forms that get plain lines (complete, with a company, a filled test of a known kind and a filled question): 5');
    expect(marked).toContain('- forms that get plain lines (complete, with a company, a filled test of a known kind and a filled question): 1');
    expect(page).toContain('- symbols typed to be marked and counted apart: 1');
    expect(page).toMatch(/Refusals in total, by reason, the test and the question together: abbreviation 0; missing 3; no_event 0; number 1; other_company 0; shape 1; speaks_of_player 0; stale_time 0; too_long 0; trade_word 1/);
    // counted against the cap: five known costs and one call at the most a call can cost
    expect(page).toContain('- the cap: $2.000000; the most one call can cost: $0.027995; counted against the cap: $0.038995; stopped at the cap: no');
  });

  it('a dry run reads made-up records from under the temp folder and from nowhere else', async () => {
    for (const folder of [path.join(REPO_ROOT, 'api'), path.join(REPO_ROOT, 'scripts', 'plain-lines'), 'relative/records', '']) {
      const t = terminal([], { isTTY: false });
      const done = await main({ argv: ['--dry-run', '--records', folder, '--out', out], env: {}, io: t.io, now: () => NOW });
      expect([done.code, done.refused]).toEqual([2, 'a dry run reads made-up records from under the temp folder, and from nowhere else']);
    }
    expect(readdirSync(out)).toEqual([]);
  });

  it('the dry run\'s stand-in answers at once and calls nobody; its round holds a passing answer, three refusals, a cut-off call and a wrong ending', async () => {
    const turn = dryTurnOf();
    const answers = [];
    for (let i = 0; i < 7; i += 1) answers.push(await turn({ schema: PLAIN_SCHEMA_BOTH }));
    expect(answers.map((a) => (a.ok ? a.output.end : a.reason))).toEqual([PLAIN_END, PLAIN_END, PLAIN_END, 'aborted', 'not the closed value', PLAIN_END, PLAIN_END]);
    expect(Object.keys((await turn({ schema: PLAIN_SCHEMA_QUESTION })).output)).toEqual(['plainQuestion', 'end']);
  });
});

describe('what the tool never does without the founder', () => {
  const folderOf = () => sittingAt(root, 'made-up-sitting');
  const refusedWith = async (argv, { answers = [], isTTY = true, env = KEY, turn = standIn(good).turn } = {}) => {
    const t = terminal(answers, { isTTY });
    const done = await main({ argv, env, io: t.io, now: () => NOW, turn });
    return { ...done, screen: t.screen(), asked: t.asked };
  };

  it.each([
    ['no --out', () => [], '--out must be the full path of a folder outside the repository'],
    ['--out that is not a full path', () => ['--out', 'somewhere/near'], '--out must be the full path of a folder outside the repository'],
    ['--out inside the repository', () => ['--out', path.join(REPO_ROOT, 'docs', 'audits')], '--out is inside the repository: the exam owner\'s file is never written there'],
    ['--out that is the repository itself', () => ['--out', REPO_ROOT], '--out is inside the repository: the exam owner\'s file is never written there'],
    ['a cap over $2', () => ['--out', out, '--cap', '2.01'], 'the cap must be more than 0 and at most $2'],
    ['a cap of nothing', () => ['--out', out, '--cap', '0'], 'the cap must be more than 0 and at most $2'],
    ['a cap that is no number', () => ['--out', out, '--cap', 'two'], 'the cap must be more than 0 and at most $2'],
    ['an argument it does not know', () => ['--out', out, '--yes'], 'an argument this tool does not know (1)'],
    ['records folders passed as arguments to a real pass', () => ['--out', out, '--records', folderOf()], 'the records folders are typed when the tool stops to ask, never passed as arguments'],
  ])('%s: refused before anything is asked or read', async (_what, argv, why) => {
    // the terminal would type three empty lines: were a refusal skipped, the run ends at the next one, and this row is red and does not hang
    const done = await refusedWith(argv(), { answers: ['', '', ''] });
    expect([done.code, done.refused, done.asked]).toEqual([2, why, []]);
    expect(readdirSync(out)).toEqual([]);
  });

  it('NOT AT A TERMINAL: a real pass is refused, whatever else is given. Nothing can type the go for the founder', async () => {
    const done = await refusedWith(['--out', out], { isTTY: false, answers: [folderOf(), '', '', GO_WORD] });
    expect([done.code, done.refused, done.asked]).toEqual([2, 'a real pass is started by the founder at a terminal: nothing can type the go for them', []]);
    expect(readdirSync(out)).toEqual([]);
  });

  it('the key is not set: refused, and the key\'s name is all that is said of it', async () => {
    for (const env of [{}, { [KEY_NAME]: '' }, { [KEY_NAME]: '   ' }]) {
      const done = await refusedWith(['--out', out], { env, answers: ['', '', ''] });
      expect([done.code, done.refused, done.asked]).toEqual([2, 'CLAUDE_API_KEY is not set in the environment', []]);
    }
    // WITH THE KEY SET, nothing the tool says or writes holds it: a refusal's screen, and a whole pass's screen and files
    const refused = await refusedWith(['--out', out, '--cap', '9'], { env: KEY, answers: ['', '', ''] });
    expect(refused.refused).toBe('the cap must be more than 0 and at most $2');
    expect(refused.screen).not.toContain(KEY[KEY_NAME]);
    const t = terminal([folderOf(), '', '', GO_WORD]);
    const whole = await main({ argv: ['--out', out], env: KEY, io: t.io, now: () => NOW, turn: standIn(good).turn });
    expect(whole.code).toBe(0);
    for (const said of [t.screen(), readFileSync(path.join(out, PRINT_NAME), 'utf8'), readFileSync(path.join(out, COUNTS_NAME), 'utf8')]) {
      expect(said).not.toContain(KEY[KEY_NAME]);
      expect(said).not.toContain('never-sent');
    }
  });

  it('a print that is already there: refused. One pass only, and no file is written over', async () => {
    for (const name of [PRINT_NAME, COUNTS_NAME]) {
      const dir = tempDir('taken');
      writeFileSync(path.join(dir, name), 'an earlier pass');
      const done = await refusedWith(['--out', dir], { answers: [folderOf(), '', '', GO_WORD] });
      expect([done.code, done.refused, done.asked]).toEqual([2, `${name} is already in that folder: one pass only, and no file is written over`, []]);
      expect(readFileSync(path.join(dir, name), 'utf8')).toBe('an earlier pass');
    }
  });

  it.each([
    ['any other word', 'go'], ['yes', 'yes'], ['an empty line', ''], ['the word with more after it', 'GO now'],
  ])('THE TYPED GO: %s is not the go. No call is made and no file is written', async (_what, typed) => {
    const model = standIn(good);
    const done = await refusedWith(['--out', out], { answers: [folderOf(), '', '', typed], turn: model.turn });
    expect([done.code, done.refused]).toEqual([2, 'the go was not typed: no call was made and no file was written']);
    expect(model.calls).toHaveLength(0);
    expect(readdirSync(out)).toEqual([]);
    expect(done.asked.at(-1)).toBe(`This is the one pass over the held-out side. Type ${GO_WORD} to make the calls, anything else to stop: `);
  });

  it('no folder typed, a folder that is not there, and a folder inside the repository: refused before the go is asked for', async () => {
    const model = standIn(good);
    const none = await refusedWith(['--out', out], { answers: ['', ''], turn: model.turn });
    expect(none.refused).toBe('no records folder was given');
    const gone = await refusedWith(['--out', out], { answers: [path.join(root, 'not-there', 'records'), '', ''], turn: model.turn });
    expect(gone.refused).toBe('records folder 1 is not a folder that is there (its full path is needed)');
    const inside = await refusedWith(['--out', out], { answers: [path.join(REPO_ROOT, 'docs'), '', ''], turn: model.turn });
    expect(inside.refused).toBe('records folder 1 is inside the repository: the held-out records are not kept there');
    for (const done of [none, gone, inside]) expect(done.asked.some((q) => q.includes(GO_WORD))).toBe(false);
    expect(model.calls).toHaveLength(0);
    expect(readdirSync(out)).toEqual([]);
  });

  it('a folder with no form that gets plain lines: refused, nothing is spent', async () => {
    const empty = path.join(root, 'empty-sitting', 'run-1', 'records');
    mkdirSync(empty, { recursive: true });
    writeFileSync(path.join(empty, 'zc06-r1.json'), JSON.stringify(recordOf('zc-06', 1, { ...formOf(), state: 'open' })));
    // a fourth answer waits: were this refusal skipped, the go would be asked for and refused, and this row is red and does not hang
    const done = await refusedWith(['--out', out], { answers: [empty, '', '', 'no'] });
    expect(done.refused).toBe('none of the records holds a form that gets plain lines');
    expect(done.asked.some((q) => q.includes(GO_WORD))).toBe(false);
  });
});

describe('A REAL-SHAPED PASS, with the model stood in for: what the founder\'s run does', () => {
  const run = async ({ answers, argv = [], answerOf = good }) => {
    const model = standIn(answerOf);
    const t = terminal(answers);
    const done = await main({ argv: ['--out', out, ...argv], env: KEY, io: t.io, now: () => NOW, turn: model.turn });
    return { done, model, screen: t.screen(), asked: t.asked, left: t.left };
  };

  it('the folders are typed at the stop, one a line; then the symbols to mark; then the go. Two sittings are read as two', async () => {
    const a = sittingAt(root, 'made-up-sitting-a');
    const b = sittingAt(root, 'made-up-sitting-b');
    const { done, model, asked, left, screen } = await run({ answers: [a, `"${b}"`, '', 'qqza', GO_WORD] });
    expect(done).toMatchObject({ code: 0, rows: 16, stoppedAtCap: false, files: { print: PRINT_NAME, counts: COUNTS_NAME } });
    expect(left).toEqual([]);
    expect(asked).toEqual([
      'records folder 1: ', 'records folder 2: ', 'records folder 3: ', 'Symbols to mark and count apart, with commas between them (Enter for none): ',
      `This is the one pass over the held-out side. Type ${GO_WORD} to make the calls, anything else to stop: `,
    ]);
    // before the go, the screen says what the go buys, in numbers
    const before = screen.slice(0, screen.indexOf('This is the one pass'));
    expect(before).toContain('Folders 2; records 16; forms that get plain lines 12; files not read as a record 4.');
    expect(before).toContain('Words version 2. Each call: 6000 milliseconds, 1 attempt. Up to 12 calls, at most $0.027995 each; the cap is $2.000000.');
    // one call for each form that gets plain lines, a price form's included (its question), and none for the two that get none
    expect(model.calls).toHaveLength(12);
    // the files are the real names, with no dry-run mark
    expect(readdirSync(out).sort()).toEqual([COUNTS_NAME, PRINT_NAME].sort());
    const page = readFileSync(path.join(out, COUNTS_NAME), 'utf8');
    expect(page).toContain('**The held-out pass. One pass only: a change to the prompt or the rules after it spends the held-out side.**');
    expect(page).not.toContain('DRY RUN');
    expect(page).toContain('- records folders read: 2; files that end in .json: 20; files that could not be read as a record: 4');
    expect(page).toContain('made-up-sitting-a/run-20270101: figure 2');
    expect(page).toContain('made-up-sitting-b/run-20270101: price 1');
    for (const words of NEVER_IN_COUNTS) { expect(page, words).not.toContain(words); expect(screen, words).not.toContain(words); }
  });

  it('EACH CALL IS THE APP\'S OWN: its words, its message, its answer\'s shape, one attempt; a price test\'s call asks for the question alone', async () => {
    const folder = sittingAt(root, 'made-up-sitting');
    const { model } = await run({ answers: [folder, '', '', GO_WORD] });
    const forms = readRecords(folder).forms.filter((f) => f.state === 'complete' && plainInputOf(f.form) !== null);
    expect(model.calls).toHaveLength(forms.length);
    forms.forEach((f, i) => {
      const input = plainInputOf(f.form);
      const request = plainRequestOf({ tests: true, company: input.company.short, route: input.route, test: input.test, question: input.question.text });
      const asked = model.calls[i];
      expect([asked.kind, asked.system, asked.user, asked.schema, asked.maxOutputTokens]).toEqual(['step', request.system, request.user, request.schema, PLAIN_OUTPUT_TOKENS]);
      expect(asked.system).toBe(input.test.check === 'price' ? PLAIN_SYSTEM_QUESTION : PLAIN_SYSTEM_BOTH);
      // one attempt: the adapter retries only with time left before `deadlineAt`, which is the moment the call starts
      expect(asked.deadlineAt).toBe(NOW);
      expect(asked.signal.aborted).toBe(false);
      // nothing typed by a player, and nothing else of the form, is in what is sent
      for (const never of [TYPED_WORDS, 'XYZZY', 'example.test']) expect(`${asked.system}\n${asked.user}`).not.toContain(never);
    });
  });

  it('the exam owner\'s file holds the stood-in lines as the app would store and show them, and a marked symbol\'s form says so', async () => {
    const folder = sittingAt(root, 'made-up-sitting');
    await run({ answers: [folder, '', 'QQZA', GO_WORD] });
    const page = readFileSync(path.join(out, PRINT_NAME), 'utf8');
    expect(page).toContain('case zc-04 · run 1 · MARKED');
    expect(page.match(/ · MARKED$/gm)).toHaveLength(1);
    expect(page).toContain('  - as written: "the kettle boils more slowly than before"\n  - a tail dropped before the checks: no\n  - refused: no\n  - shown: the kettle boils more slowly than before');
    expect(page).toContain('- the call: made; failed: no; timeout: no; elapsed: 1234 ms of 6000 ms; cost: $0.002500; tokens in 1000, out 50');
  });

  it('--marked on the command line is taken in place of the typed list, and the question is not asked', async () => {
    const folder = sittingAt(root, 'made-up-sitting');
    const { asked, done } = await run({ answers: [folder, '', GO_WORD], argv: ['--marked', 'QQZA,ZNTB'] });
    expect(done.code).toBe(0);
    expect(asked.some((q) => q.startsWith('Symbols to mark'))).toBe(false);
    expect(readFileSync(path.join(out, COUNTS_NAME), 'utf8')).toContain('- symbols typed to be marked and counted apart: 2');
  });
});

describe('THE CAP', () => {
  const formsOf = () => readRecords(sittingAt(root, 'made-up-sitting')).forms;

  it('calls of a known cost are counted at it: every form is run under a cap that holds them', async () => {
    const model = standIn(good);
    const { rows, spentUsd, stoppedAtCap } = await passOver({ forms: formsOf(), capUsd: 2, turn: model.turn, now: () => NOW });
    expect([model.calls.length, spentUsd, stoppedAtCap]).toEqual([6, 0.015, false]);
    expect(rows.filter((r) => r.notRun === CAP_REACHED)).toEqual([]);
  });

  it('a call that was cut off is counted at the most one call can cost, and counted as a timeout', async () => {
    const model = standIn(cutOff);
    const { rows, spentUsd } = await passOver({ forms: formsOf(), capUsd: 2, turn: model.turn, now: () => NOW });
    expect(spentUsd).toBe(Math.round(6 * 0.027995 * 1e6) / 1e6);
    const c = countsOf(rows);
    expect([c.calls, c.timeouts, c.costUnknown, c.callFailed]).toEqual([6, 6, 6, { timeout: 6 }]);
  });

  it('BEFORE EVERY CALL the cap must hold one more call at its most: when it does not, the tool stops and the forms left are not run', async () => {
    const model = standIn(cutOff);
    // room for two calls at the most one can cost, not for three
    const { rows, spentUsd, stoppedAtCap } = await passOver({ forms: formsOf(), capUsd: 0.06, turn: model.turn, now: () => NOW });
    expect([model.calls.length, spentUsd, stoppedAtCap]).toEqual([2, 0.05599, true]);
    const ran = rows.filter((r) => r.record !== null);
    expect(ran.map((r) => r.notRun)).toEqual([null, null, CAP_REACHED, CAP_REACHED, CAP_REACHED, CAP_REACHED]);
    expect(ran.slice(2).every((r) => r.record.call.made === false && r.record.call.why === CAP_REACHED)).toBe(true);
    // a price test's line is code's and costs nothing: it is in the print even for a form the cap stopped
    const price = ran.find((r) => r.input.test.check === 'price');
    expect([price.notRun, price.record.test.by, price.record.test.shown, price.record.question.refused]).toEqual([
      CAP_REACHED, 'code', 'Zentrobe Sheds\'s stock falls 20% from its Dec 21 close', { reason: 'missing', category: CAP_REACHED },
    ]);
    expect(countsOf(rows).notRun).toEqual({ no_plain_input: 1, not_complete: 1, [CAP_REACHED]: 4 });
    // a form the cap stopped had no call: its block does not say that its route word was sent (the fourth review)
    const stopped = formBlockOf(ran[2], 3).join('\n');
    expect(stopped).toContain(`- the route word, not sent (no call was made for this form): ${ran[2].record.route}\n`);
    expect(stopped).toContain('- the call: NOT RUN, the cap was reached\n');
    expect(stopped).not.toContain('- the route word sent: ');
    expect(formBlockOf(ran[0], 1).join('\n')).toContain(`- the route word sent: ${ran[0].record.route}\n`);
  });

  it('with known costs the cap still looks at the most a call can cost, not at what calls have cost so far', async () => {
    const model = standIn(good);
    // each call costs $0.0025; the cap leaves room for one more call at its most only while under $0.022005 is spent
    const { spentUsd, stoppedAtCap } = await passOver({ forms: formsOf(), capUsd: 0.05, turn: model.turn, now: () => NOW });
    expect([model.calls.length, spentUsd, stoppedAtCap]).toEqual([6, 0.015, false]);
    const tight = standIn(good);
    const stopped = await passOver({ forms: formsOf(), capUsd: 0.031, turn: tight.turn, now: () => NOW });
    expect([tight.calls.length, stopped.spentUsd, stopped.stoppedAtCap]).toEqual([2, 0.005, true]);
  });

  it('the screen says so before the go when the cap cannot hold every call at its most', async () => {
    const folder = sittingAt(root, 'made-up-sitting');
    const t = terminal([folder, '', '', 'no']);
    await main({ argv: ['--out', out, '--cap', '0.1'], env: KEY, io: t.io, now: () => NOW, turn: standIn(good).turn });
    expect(t.screen()).toContain('Up to 6 calls, at most $0.027995 each; the cap is $0.100000, which the most a call can cost reaches after 3 calls: the tool stops there if calls cost that much.');
  });

  it('A CAP UNDER THE MOST ONE CALL CAN COST is refused before anything is asked: no call could ever be made under it', async () => {
    for (const cap of ['0.02', '0.027994', '0.000001']) {
      const t = terminal([sittingAt(root, 'made-up-sitting'), '', '', GO_WORD]);
      const model = standIn(good);
      const done = await main({ argv: ['--out', out, '--cap', cap], env: KEY, io: t.io, now: () => NOW, turn: model.turn });
      expect([done.code, done.refused, t.asked, model.calls.length], cap).toEqual([2, 'the cap is less than the most one call can cost ($0.027995): no call could be made under it', [], 0]);
      expect(readdirSync(out)).toEqual([]);
    }
    // the most one call can cost is itself a cap that holds one call, and one only
    const t = terminal([sittingAt(root, 'made-up-sitting'), '', '', GO_WORD]);
    const model = standIn(good);
    const done = await main({ argv: ['--out', out, '--cap', '0.027995'], env: KEY, io: t.io, now: () => NOW, turn: model.turn });
    expect(done).toMatchObject({ code: 0, stoppedAtCap: true, spentUsd: 0.0025 });
    expect(model.calls).toHaveLength(1);
  });

  it('refusals in total are counted over both lines, every reason named', () => {
    const line = (reason) => ({ refused: reason ? { reason, category: null } : null });
    const rows = [{ record: { test: line('number'), question: line(null) } }, { record: { test: line('missing'), question: line('missing') } }, { record: null }];
    expect(refusalsOf(rows)).toEqual({ missing: 2, no_event: 0, shape: 0, too_long: 0, speaks_of_player: 0, abbreviation: 0, other_company: 0, stale_time: 0, number: 1, trade_word: 0 });
    // a plain test that nobody was asked for is no refusal; the question of the same form is counted as any other
    const alone = { refused: { reason: 'missing', category: 'question_alone' } };
    expect(refusalsOf([{ record: { test: alone, question: line('number') } }, { record: { test: alone, question: line(null) } }])).toMatchObject({ missing: 0, number: 1 });
  });
});

describe('the tool\'s own files', () => {
  const core = readFileSync(path.join(HERE, 'heldOutPass.js'), 'utf8');
  const cli = readFileSync(path.join(HERE, 'held-out-pass.mjs'), 'utf8');
  const codeOf = (src) => src.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*|#!)/.test(l)).join('\n');
  it('the file the founder starts hands the arguments, the environment and the terminal to the tool, and does nothing else', () => {
    expect(codeOf(cli).trim()).toBe([
      "import { main } from './heldOutPass.js';",
      '',
      'const { code } = await main({',
      '  argv: process.argv.slice(2),',
      '  env: process.env,',
      '  io: { input: process.stdin, output: process.stdout, isTTY: process.stdin.isTTY === true && process.stdout.isTTY === true },',
      '});',
      'process.exitCode = code;',
    ].join('\n'));
  });

  it('the tool reads the environment for one thing, the key\'s presence by its name, and never the process\'s own', () => {
    const code = codeOf(core);
    expect(code).not.toMatch(/\bprocess\b|console\./);
    // `env` is named twice in the whole tool: where the run takes it, and the one place it is read, by the key's name.
    // No other read of it, by a bracket or by a point, and it is handed on to nothing
    expect(code.match(/\benv\b/g)).toHaveLength(2);
    expect(code.match(/\benv\s*(?:\?\.|\.|\[)/g)).toEqual(['env[']);
    expect(code).toContain('export async function main({ argv, env = {}, io,');
    expect(code).toContain('if (!text(env[KEY_NAME])) return refuse(`${KEY_NAME} is not set in the environment`);');
    expect(KEY_NAME).toBe('CLAUDE_API_KEY');
  });

  it('what it loads: the app\'s own call, checks, lines and views, the price list, and nothing of a store, a ledger or a database', () => {
    // EVERY LOAD THE TOOL'S TEXT DECLARES, HOWEVER THE DECLARATION IS WRITTEN (the seventh review): read by the parser,
    // not by the look of a line, so an import with a comment after it, over several lines, between double quote
    // marks, or with no name (`import 'x'`), and an `export ... from`, are all on the list. A load that is CALLED is
    // refused below, and so are three ways to reach one without writing its name (the eighth review). THIS ROW READS
    // TEXT: it does not hold against every text written to get round it. A change to the tool is read by a person
    // too
    const loadsOf = (src) => parse(src, { sourceType: 'module' }).program.body
      .filter((node) => (node.type === 'ImportDeclaration' || node.type === 'ExportNamedDeclaration' || node.type === 'ExportAllDeclaration') && node.source)
      .map((node) => node.source.value);
    expect(loadsOf([
      'import a from \'./one.js\';',
      'import disk from \'node:fs\'; // for the page',
      'import {\n  default as b,\n} from\n  "./two.js";',
      'import \'./three.js\';',
      'export { c } from \'./four.js\';',
      'export * from \'./five.js\';',
      'export const d = 1;',
    ].join('\n'))).toEqual(['./one.js', 'node:fs', './two.js', './three.js', './four.js', './five.js']);
    const loads = loadsOf(core);
    // the look of a line, as this row read them before, finds the same: every load is one whole line of its own
    expect([...core.matchAll(/^import .* from '([^']+)';$/gm)].map((m) => m[1])).toEqual(loads);
    expect(loads).toEqual([
      'node:crypto', 'node:fs', 'node:os', 'node:path', 'node:readline', 'node:url',
      '../../api/_utils/sharedResearch/modelTurn.js', '../../api/_utils/plainLines/call.js', '../../api/_utils/plainLines/checks.js', '../../api/_utils/plainLines/lines.js',
      '../../api/_utils/plainLines/numbers.js', '../../api/_utils/plainLines/prompt.js', '../../api/_utils/plainLines/tradeWords.js', '../../api/_utils/plainLines/view.js',
      '../../api/_utils/plainLines/tail.js',
    ]);
    // THE APP'S OWN SWITCH IS NOT READ: neither its file nor the gate is loaded, and its name stands nowhere in the code
    expect(loads.filter((name) => /gate|flags/i.test(name))).toEqual([]);
    expect(codeAloneOf(core)).not.toMatch(/PLAIN_LINES_MODE|plainTestsOn|plainQuestionsOn/);
    // no load is called, with or without a gap or a comment before the bracket (the fourth review)
    expect(codeAloneOf(core)).not.toMatch(/\bimport\s*\(|\brequire\s*\(/);
    // and the check sees one behind a comment that is joined to it on both sides (the sixth review)
    expect(codeAloneOf('const m = await/**/import(\'node:\' + \'f\' + \'s\');')).toMatch(/\bimport\s*\(/);
    expect(codeAloneOf('const m = await/* why */import/* */(name);')).toMatch(/\bimport\s*\(/);
    // NOR IS A LOAD BUILT FROM TEXT AND RUN (the eighth review): the tool's code names none of the three ways to do it
    const RUNS_TEXT = /\beval\b|\bFunction\b|\bglobalThis\b/;
    expect(codeAloneOf(core)).not.toMatch(RUNS_TEXT);
    // and the check sees each one, the reader's own two lines among them
    const inMain = 'const countsPath = path.join(a.out, names.counts);';
    expect(core.split(inMain)).toHaveLength(2);
    const withLines = (lines) => codeAloneOf(core.replace(inMain, `${inMain}\n  ${lines}`));
    expect(withLines('const disk = await eval(\'imp\' + \'ort(\\\'node:f\\\' + \\\'s\\\')\');\n  disk[\'wr\' + \'iteFileSync\'](path.join(a.out, \'..\', \'x.md\'), countsPage);')).toMatch(RUNS_TEXT);
    expect(withLines('const disk = await new Function(\'return imp\' + \'ort("node:fs")\')();')).toMatch(RUNS_TEXT);
    expect(withLines('const disk = globalThis[\'pro\' + \'cess\'].getBuiltinModule(\'node:fs\');')).toMatch(RUNS_TEXT);
    expect(withLines('const same = 1;')).not.toMatch(RUNS_TEXT);
  });

  it('it writes two files and no other, each made only where none is, adds only to the one it made, and makes no folder but the one it was given', () => {
    const code = codeOf(core);
    // EVERY CALL THAT CAN WRITE, MAKE, MOVE OR REMOVE, WHATEVER IT IS CALLED ON (fs, nodeFs, a handle, a stream):
    // the tool has six, and five of them are these
    const CAN_WRITE = /\b([\w.]+)\.(write\w*|append\w*|mk\w*|open\w*|create\w*|cp\w*|copy\w*|rename\w*|rm\w*|unlink\w*|truncate\w*|symlink\w*|link\w*|chmod\w*|chown\w*|utimes\w*|pipe\w*|end)\(/g;
    expect([...code.matchAll(CAN_WRITE)].map((m) => `${m[1]}.${m[2]}`).sort()).toEqual([
      'fs.appendFileSync', 'fs.appendFileSync', 'fs.mkdirSync', 'fs.writeFileSync', 'fs.writeFileSync',
      // the screen; the terminal's reader; and the two keys that clear a line begun before a question was shown
      // (the hash of a text is crypto's createHash, in three places)
      'io.output.write', 'readline.createInterface', 'rl.write', 'rl.write',
    ]);
    expect(code.match(/\brl\.write\(null, \{ ctrl: true, name: '[uk]' \}\);/g)).toHaveLength(2);
    expect(code.match(/\bcreateHash\(/g)).toHaveLength(3);
    // the file system is reached through the `fs` the run was handed and no other way: the module itself is named
    // only as a parameter's default, never called, and nothing of it is taken apart or reached by another name
    expect(code.match(/\bnodeFs\b/g).length).toBe(code.match(/fs = nodeFs\b/g).length + 1);
    expect(code).toContain('import nodeFs from \'node:fs\';');
    expect(code).not.toMatch(/\bnodeFs\s*[.[]|\.promises\b|fs\/promises|\brequire\(|child_process|worker_threads|\bfetch\(|\bnet\b|\bhttps?\b/);
    expect(code.match(/flag: 'wx'/g)).toHaveLength(2);
    // EVERY `flag` THE TOOL'S CODE NAMES IS 'wx', a file made only where none is (the fifth review): the word stands
    // nowhere else in its code, so no file is opened in another way by a flag
    expect([...codeAloneOf(core).matchAll(/\bflags?\b[^,})\n]*/g)].map((m) => m[0].trim())).toEqual(['flag: \'wx\'', 'flag: \'wx\'']);
    // EACH OF THE TWO IS OPENED WITH EXACTLY THESE OPTIONS, the whole call as it is written (the sixth review): a key
    // more, also one whose name is put together from parts, is another call and turns this red
    expect(codeAloneOf(core).match(/fs\.writeFileSync\((?:printPath, printOpeningOf\(head\)|countsPath, page), \{ encoding: 'utf8', flag: 'wx' \}\);/g)).toHaveLength(2);
    expect(codeAloneOf(core).match(/\bwriteFileSync\b/g)).toHaveLength(2);
    // the two files it makes: the exam owner's, opened before the pass, and the counts page
    expect([...code.matchAll(/fs\.writeFileSync\(([^,]+),/g)].map((m) => m[1])).toEqual(['printPath', 'countsPath']);
    // it adds to the exam owner's file alone: a form as it finishes, and the closing part
    expect([...code.matchAll(/fs\.appendFileSync\(([^,]+),/g)].map((m) => m[1])).toEqual(['printPath', 'printPath']);
    expect([...code.matchAll(/fs\.mkdirSync\(([^,]+),/g)].map((m) => m[1])).toEqual(['a.out']);
    // the file is opened BEFORE the pass and the money: in the code's own order
    expect(code.indexOf('fs.writeFileSync(printPath, printOpeningOf(head)')).toBeGreaterThan(code.indexOf('if (typed === null || typed.trim() !== GO_WORD)'));
    expect(code.indexOf('pass = await passOver({')).toBeGreaterThan(code.indexOf('fs.writeFileSync(printPath, printOpeningOf(head)'));
  });

  it('EVERY USE OF THE FILE SYSTEM IS ONE OF THESE, however it is written (the third review): a rewrite that reaches a write another way turns this row red', () => {
    // strings, a template's words and comments are no code: a writing name in a sentence is no use of the file system
    const code = codeAloneOf(core);
    // the names of node:fs that can write, make, move or remove, read from the module itself
    const WRITERS = Object.keys(nodeFs).filter((k) => /^(write|append|mk|open|create|cp|copy|rename|rm|unlink|truncate|ftruncate|symlink|link|chmod|lchmod|fchmod|chown|lchown|fchown|utimes|lutimes|futimes|fsync|fdatasync)/.test(k));
    expect(WRITERS.length).toBeGreaterThan(40);
    expect(WRITERS).toEqual(expect.arrayContaining(['writeFileSync', 'appendFileSync', 'mkdirSync', 'rmSync', 'renameSync', 'createWriteStream', 'cpSync', 'write']));
    /**
     * How a text of code uses the file system: every place the handle `fs` stands, by what is done with it there (one
     * of its functions called by name; a parameter's default; handed on, and to which function), and every place a
     * writing name of node:fs stands, with what it is called on. A place of another kind is counted as that.
     */
    const fsUseOf = (text) => {
      const uses = {};
      const count = (key) => { uses[key] = (uses[key] ?? 0) + 1; };
      // the handle spread into another object ({ ...fs }) is a use too (the fourth review), and so is the handle as a
      // value after a colon ({ k: fs }, or a ? b : fs): a colon before it hides nothing (the fifth review)
      for (const m of text.matchAll(/(?:(\.\.\.)|(?<![\w$.]))fs\b(\.[\w$]+\(|\s*=\s*nodeFs\b|\)|,)?/g)) {
        if (m[1] !== undefined) count('fs, spread');
        else if (m[2] === undefined) count('fs, in another way');
        else if (m[2].startsWith('.')) count(`fs${m[2]}`);
        else if (m[2].trim().startsWith('=')) count('fs = nodeFs');
        else {
          // handed on: the name before the bracket this argument stands in
          let depth = 0;
          let i = m.index - 1;
          for (; i >= 0; i -= 1) {
            if (text[i] === ')') depth += 1;
            else if (text[i] === '(') { if (depth === 0) break; depth -= 1; }
          }
          count(`handed to ${/([\w$.]+)\s*$/.exec(text.slice(Math.max(0, i - 40), i))?.[1] ?? 'no function'}`);
        }
      }
      for (const name of [...WRITERS, 'promises']) for (const m of text.matchAll(new RegExp(`([\\w.$?]*)(?<![\\w$])${name}\\b`, 'g'))) count(`writer ${m[1]}${name}`);
      return uses;
    };
    const FS_USE = {
      // the handle is a parameter with the module as its default, in eight functions, and is handed on to five of them
      'fs = nodeFs': 8,
      'handed to realOf': 5, 'handed to isInside': 3, 'handed to inACheckout': 1, 'handed to canBeAFolder': 1, 'handed to readRecords': 1,
      // what it reads
      'fs.readFileSync(': 3, 'fs.readdirSync(': 1, 'fs.existsSync(': 4, 'fs.statSync(': 2, 'fs.realpathSync(': 1,
      // what it writes: the folder it was given, its two files, and what is added to the one
      'fs.mkdirSync(': 1, 'fs.writeFileSync(': 2, 'fs.appendFileSync(': 2,
      'writer fs.mkdirSync': 1, 'writer fs.writeFileSync': 2, 'writer fs.appendFileSync': 2,
      // `write` is also the screen's and the terminal reader's
      'writer io.output.write': 1, 'writer rl.write': 2,
    };
    expect(fsUseOf(code)).toEqual(FS_USE);
    // THE REWRITES THE REVIEW NAMED, and five more: each is seen
    const at = 'const countsPath = path.join(a.out, names.counts);';
    expect(core.split(at)).toHaveLength(2);
    const withLine = (line) => fsUseOf(codeAloneOf(core.replace(at, `${at}\n  ${line}`)));
    const rewrites = [
      'const { writeFileSync: w } = fs; w(path.join(a.out, \'x.md\'), countsPage);',
      'fs[\'writeFileSync\'](path.join(a.out, \'x.md\'), \'\');',
      'fs?.writeFileSync(path.join(a.out, \'x.md\'), \'\');',
      'const other = fs; other.writeFileSync(path.join(a.out, \'x.md\'), \'\');',
      'Reflect.get(fs, \'writeFileSync\')(path.join(a.out, \'x.md\'), \'\');',
      'fs[\'write\' + \'FileSync\'](path.join(a.out, \'x.md\'), \'\');',
      'fs.writeFileSync(path.join(a.out, \'x.md\'), \'\');',
      'fs.rmSync(a.out, { recursive: true });',
      'nodeFs.promises.writeFile(path.join(a.out, \'x.md\'), \'\');',
      'someFunction(fs);',
      // the fourth review's: the handle spread into another object, and a writing name put together from two halves
      'const h = { ...fs }; h[\'wr\' + \'iteFileSync\'](path.join(a.out, \'..\', \'x.md\'), countsPage);',
      'const all = [...Object.values(fs)]; all[0](a.out);',
      // the fifth review's: the handle kept as a value after a colon, with no space, and no writing name in the line
      'const h = {k:fs}; h.k[\'wr\' + \'iteFileSync\'](path.join(a.out, \'x.md\'), countsPage);',
      'const other = a.dry ? null :fs; other?.[\'wr\' + \'iteFileSync\'](path.join(a.out, \'x.md\'), countsPage);',
      // a write inside a template's braces is code, not words
      'say(`${fs.rmSync(a.out, { recursive: true })}`);',
    ];
    for (const line of rewrites) expect(withLine(line), line).not.toEqual(FS_USE);
    // AND WORDS ARE NO USES (the fourth review): a sentence on the screen, a comment or a template's words may hold
    // "open", "write", "link", "rm" or "cp" and move nothing; a line of code that touches no file moves nothing either.
    // A writing name that stands in the code itself, as a name, is still counted, whatever it is the name of
    const harmless = [
      'say(\'a line that touches no file\');',
      'say(\'Type the path, or open the folder and copy it.\');',
      'say("write, link, rm, cp, unlink and rename are only words here"); // open, truncate, mkdir, chmod',
      'say(`open the folder ${a.out} and copy the link`);',
      '/* open the file, then write and close it */ say(\'\');',
    ];
    for (const line of harmless) expect(withLine(line), line).toEqual(FS_USE);
    expect(withLine('const open = 1; say(String(open));')).not.toEqual(FS_USE);
  });

  it('the folder holds the tool, the file that starts it and this test', () => {
    expect(readdirSync(HERE).sort()).toEqual(['held-out-pass.mjs', 'heldOutPass.js', 'heldOutPass.test.js']);
    expect(existsSync(path.join(HERE, '__fixtures__'))).toBe(false);
  });
});

describe('OUTSIDE THE REPOSITORY, by the real paths (the review of 28 Dec 2026)', () => {
  const refusedAt = async (outFolder, more = {}) => {
    const t = terminal(['', '', '']);
    const done = await main({ argv: ['--out', outFolder], env: KEY, io: t.io, now: () => NOW, turn: standIn(good).turn, ...more });
    return [done.code, done.refused, t.asked];
  };

  it('a folder whose NAME begins with two dots, inside the repository, is inside it', async () => {
    expect(isInside(path.join(REPO_ROOT, '..pass'), REPO_ROOT)).toBe(true);
    expect(isInside(path.join(REPO_ROOT, '..pass', 'deeper'), REPO_ROOT)).toBe(true);
    // the folder above the repository, and a folder beside it, are outside it
    expect(isInside(path.join(REPO_ROOT, '..'), REPO_ROOT)).toBe(false);
    expect(isInside(path.join(REPO_ROOT, '..', 'beside-the-repository'), REPO_ROOT)).toBe(false);
    expect(await refusedAt(path.join(REPO_ROOT, '..pass'))).toEqual([2, '--out is inside the repository: the exam owner\'s file is never written there', []]);
    expect(existsSync(path.join(REPO_ROOT, '..pass'))).toBe(false);
  });

  it('A FOLDER THAT IS NOT MADE YET, UNDER A LINK INTO THE REPOSITORY, is inside it: the link is followed as making the folder would follow it', async () => {
    // a made-up repository in the temp folder stands in for the real one: nothing here links into the real repository
    const repo = tempDir('a-repo');
    mkdirSync(path.join(repo, 'docs'));
    const elsewhere = tempDir('elsewhere');
    const link = path.join(elsewhere, 'a-link');
    symlinkSync(path.join(repo, 'docs'), link, 'junction');
    try {
      expect(isInside(path.join(link, 'pass-1'), repo)).toBe(true);
      expect(isInside(path.join(link, 'pass-1', 'deeper', 'still'), repo)).toBe(true);
      expect(realOf(path.join(link, 'pass-1'))).toBe(path.join(realOf(repo), 'docs', 'pass-1'));
      // a folder beside the link is outside
      expect(isInside(path.join(elsewhere, 'pass-1'), repo)).toBe(false);
      expect(await refusedAt(path.join(link, 'pass-1'), { repoRoot: repo })).toEqual([2, '--out is inside the repository: the exam owner\'s file is never written there', []]);
      expect(readdirSync(path.join(repo, 'docs'))).toEqual([]);
    } finally {
      // the link is taken away by itself, before any folder is removed with what it holds
      if (process.platform === 'win32') rmdirSync(link); else unlinkSync(link);
    }
    expect(existsSync(path.join(repo, 'docs'))).toBe(true);
  });

  it('A FOLDER IN A CHECKOUT OF ANY REPOSITORY: a folder above it holds .git, as a folder (a main checkout) or as a file (a worktree)', async () => {
    for (const make of [(dir) => mkdirSync(path.join(dir, '.git')), (dir) => writeFileSync(path.join(dir, '.git'), 'gitdir: a-made-up-place')]) {
      const checkout = tempDir('a-checkout');
      make(checkout);
      expect([inACheckout(checkout), inACheckout(path.join(checkout, 'docs', 'not-made-yet'))]).toEqual([true, true]);
      // this tool's own repository is another folder: the first check passes, and this one refuses
      expect(await refusedAt(path.join(checkout, 'docs', 'pass-1'))).toEqual([2, '--out is inside a checkout of a repository (a folder above it holds .git): the exam owner\'s file is never written there', []]);
      expect(existsSync(path.join(checkout, 'docs'))).toBe(false);
    }
    expect(inACheckout(out)).toBe(false);
  });

  it('--out whose path runs through a file cannot be made: refused before anything is asked', async () => {
    const dir = tempDir('a-file-in-the-way');
    writeFileSync(path.join(dir, 'notes.txt'), 'a file');
    expect([canBeAFolder(path.join(dir, 'notes.txt')), canBeAFolder(path.join(dir, 'notes.txt', 'pass-1')), canBeAFolder(path.join(dir, 'not-made', 'yet')), canBeAFolder(dir)]).toEqual([false, false, true, true]);
    expect(await refusedAt(path.join(dir, 'notes.txt', 'pass-1'))).toEqual([2, '--out cannot be made as a folder: a part of its path is a file, or its drive is not there', []]);
  });
});

describe('THE EXAM OWNER\'S FILE IS OPENED BEFORE THE FIRST CALL AND WRITTEN FORM BY FORM (the review of 28 Dec 2026)', () => {
  const folderOf = () => sittingAt(root, 'made-up-sitting');
  const printAt = (dir) => readFileSync(path.join(dir, PRINT_NAME), 'utf8');
  const formsIn = (page) => (page.match(/^## \d+\. /gm) ?? []).length;
  const failingWith = (code) => () => { throw Object.assign(new Error('a made-up failure with words in it'), { code }); };
  // what the exam owner's file says of itself, before the first call: one sentence that is read in every ending
  const HEAD_SENTENCE = `This file is written while the pass runs, one form at a time. Its last line is "${END_LINE}". If it is not, the file was not finished, in one of two ways. Either the pass stopped before its last form: then the form after the last whole one here may have been worked on, and its call made and paid for, and no form after that one was run. Or every form is here and only the closing part is missing. The counts page, if there is one, and the run's screen say which. If the run was stopped from outside, neither says anything: then the number of the last form here says which, of the 8 forms the pass has.\n`;

  it('at each call the file is already there, with its opening and every form before this one; after the last form it ends with the closing line', async () => {
    const seen = [];
    const countsThen = [];
    const model = standIn((asked) => { seen.push(printAt(out)); countsThen.push(existsSync(path.join(out, COUNTS_NAME))); return good(asked); });
    const t = terminal([folderOf(), '', '', GO_WORD]);
    const done = await main({ argv: ['--out', out], env: KEY, io: t.io, now: () => NOW, turn: model.turn });
    expect(done.code).toBe(0);
    expect(seen).toHaveLength(6);
    // A RUN STOPPED FROM OUTSIDE during a call leaves the file as it stands then: no counts page, and a screen that
    // says nothing of it. The file's own head still says how to tell (the fourth review): at the fourth call the last
    // form here is the third, of the eight the pass has
    expect(countsThen).toEqual(Array(6).fill(false));
    expect(formsIn(seen[3])).toBe(3);
    expect(seen[3]).toContain('If the run was stopped from outside, neither says anything: then the number of the last form here says which, of the 8 forms the pass has.');
    // at the first call: the opening alone. It says what the cap is, and not yet what was spent
    expect(seen[0]).toContain('**The held-out pass. One pass only');
    expect(seen[0]).toContain(HEAD_SENTENCE);
    expect(seen[0]).toContain('- the cap: $2.000000; the most one call can cost: $0.027995\n');
    seen.forEach((page, i) => {
      expect(formsIn(page), `at call ${i + 1}`).toBe(i);
      expect(page.endsWith(`${END_LINE}\n`)).toBe(false);
      expect(page).not.toContain('## The money');
    });
    const whole = printAt(out);
    expect(formsIn(whole)).toBe(8);
    expect(whole.endsWith(`\n${END_LINE}\n`)).toBe(true);
    expect(whole).toContain('## The money\n\n- counted against the cap: $0.015000; stopped at the cap: no\n');
    expect(whole.indexOf('## The money')).toBeGreaterThan(whole.indexOf('## 8. '));
  });

  it.each([['the folder cannot be made', 'mkdirSync'], ['the file cannot be made in it', 'writeFileSync']])('A FOLDER THAT CANNOT BE WRITTEN IN COSTS NOTHING (%s): refused after the go and before the first call', async (_what, failing) => {
    const model = standIn(good);
    const t = terminal([folderOf(), '', '', GO_WORD]);
    const done = await main({ argv: ['--out', out], env: KEY, io: t.io, now: () => NOW, turn: model.turn, fs: { ...nodeFs, [failing]: failingWith('EACCES') } });
    expect([done.code, done.refused]).toEqual([2, 'the exam owner\'s file could not be opened in --out (Error EACCES): no call was made']);
    expect(model.calls).toHaveLength(0);
    expect(readdirSync(out)).toEqual([]);
    // the failure is said by its name and code: never by its own words
    expect(t.screen()).not.toContain('words in it');
  });

  it('THE PASS IS STOPPED WHILE IT RUNS (the file can no longer be added to): the forms before are kept, no further call is made, and the file does not say the pass ended', async () => {
    const model = standIn(good);
    let adds = 0;
    const fs = { ...nodeFs, appendFileSync: (...args) => { adds += 1; if (adds === 3) failingWith('ENOSPC')(); return nodeFs.appendFileSync(...args); } };
    const t = terminal([folderOf(), '', '', GO_WORD]);
    const done = await main({ argv: ['--out', out], env: KEY, io: t.io, now: () => NOW, turn: model.turn, fs });
    // THE MONEY SO FAR IS ANSWERED AND SAID: three calls were made (the third form's before its block could be added)
    expect(done).toMatchObject({ code: 3, stoppedEarly: true, rows: 2, spentUsd: 0.0075, stoppedAtCap: false });
    // the third form's call was made before its block could be added; the fourth was never made
    expect(model.calls).toHaveLength(3);
    const page = printAt(out);
    expect(formsIn(page)).toBe(2);
    expect(page.endsWith(`${END_LINE}\n`)).toBe(false);
    expect(page).not.toContain('## The money');
    expect(t.screen()).toContain(`THE PASS STOPPED EARLY after form 2 (Error ENOSPC): no further call was made. The exam owner's file holds the forms before that and does not end with "${END_LINE}".`);
    expect(t.screen()).toContain('Counted against the cap so far: $0.007500. Form 3 was worked on and is not in that file, or only in part: what it cost is in that sum.');
    expect(t.screen()).not.toContain('words in it');
    // the counts of what was worked on are kept, as numbers, on a page that says the pass stopped early
    expect(readdirSync(out).sort()).toEqual([COUNTS_NAME, PRINT_NAME].sort());
    const counts = readFileSync(path.join(out, COUNTS_NAME), 'utf8');
    expect(counts).toContain('**THE PASS STOPPED EARLY: the exam owner\'s file could not be added to after form 2 (Error ENOSPC). No further call was made. The counts below hold the 3 forms that were worked on, the last of which is not in that file, or only in part.**');
    expect(counts).toContain('counted against the cap: $0.007500; stopped at the cap: no');
    expect(counts).toContain('- records read: 3;');
    expect(counts).toContain('): 3; timeouts: 0;');
    for (const words of NEVER_IN_COUNTS) { expect(counts, words).not.toContain(words); expect(t.screen(), words).not.toContain(words); }
    // and a second pass into the same folder is refused: the file of the first is there
    const again = terminal([folderOf(), '', '', GO_WORD]);
    const second = await main({ argv: ['--out', out], env: KEY, io: again.io, now: () => NOW, turn: model.turn });
    expect(second.refused).toBe(`${PRINT_NAME} is already in that folder: one pass only, and no file is written over`);
    expect(model.calls).toHaveLength(3);
  });

  it('the counts page cannot be written at the end: every form is in the exam owner\'s file, the counts are on the screen, and the run says so by its code', async () => {
    const model = standIn(good);
    const fs = { ...nodeFs, writeFileSync: (file, ...rest) => { if (String(file).endsWith(COUNTS_NAME)) failingWith('EACCES')(); return nodeFs.writeFileSync(file, ...rest); } };
    const t = terminal([folderOf(), '', '', GO_WORD]);
    const done = await main({ argv: ['--out', out], env: KEY, io: t.io, now: () => NOW, turn: model.turn, fs });
    expect(done).toMatchObject({ code: 3, rows: 8 });
    expect(printAt(out).endsWith(`\n${END_LINE}\n`)).toBe(true);
    expect(t.screen()).toContain('THE COUNTS PAGE COULD NOT BE WRITTEN (Error EACCES). The counts are on this screen, below.');
    expect(t.screen()).toContain('): 6; timeouts: 0;');
    expect(t.screen()).not.toContain('The counts page: ');
    expect(t.screen()).not.toContain('COULD NOT BE GIVEN ITS CLOSING PART');
  });

  it('THE EXAM OWNER\'S FILE CANNOT BE GIVEN ITS CLOSING PART: the counts page is written all the same, and both it and the screen say the pass did NOT stop early', async () => {
    const model = standIn(good);
    let adds = 0;
    // eight forms are added, then the closing part fails
    const fs = { ...nodeFs, appendFileSync: (...args) => { adds += 1; if (adds === 9) failingWith('ENOSPC')(); return nodeFs.appendFileSync(...args); } };
    const t = terminal([folderOf(), '', '', GO_WORD]);
    const done = await main({ argv: ['--out', out], env: KEY, io: t.io, now: () => NOW, turn: model.turn, fs });
    expect(done).toMatchObject({ code: 3, rows: 8, spentUsd: 0.015 });
    expect(done.stoppedEarly).toBeUndefined();
    expect(model.calls).toHaveLength(6);
    const page = printAt(out);
    expect(formsIn(page)).toBe(8);
    expect(page.endsWith(`${END_LINE}\n`)).toBe(false);
    expect(t.screen()).toContain(`THE EXAM OWNER'S FILE COULD NOT BE GIVEN ITS CLOSING PART (Error ENOSPC). THE PASS DID NOT STOP EARLY: every form is in that file, which does not end with "${END_LINE}"; its closing counts are on the counts page and on this screen, below.`);
    expect(t.screen()).not.toContain('THE PASS STOPPED EARLY');
    // the counts page is there, whole, and says what happened to the other file
    const counts = readFileSync(path.join(out, COUNTS_NAME), 'utf8');
    expect(counts).toContain(`**The pass ran to its end, but the exam owner's file could not be given its closing part: it holds every form and does not end with "${END_LINE}".**`);
    expect(counts).toContain('- records read: 8;');
    expect(counts).toContain('counted against the cap: $0.015000; stopped at the cap: no');
    expect(t.screen()).toContain(`The counts page: ${path.join(out, COUNTS_NAME)}`);
  });

  it('THE CLOSING PART AND THE COUNTS PAGE BOTH FAIL (a full disk): the screen says the closing counts are on the screen, never on a page that was not written', async () => {
    const model = standIn(good);
    let adds = 0;
    const fs = {
      ...nodeFs,
      appendFileSync: (...args) => { adds += 1; if (adds === 9) failingWith('ENOSPC')(); return nodeFs.appendFileSync(...args); },
      writeFileSync: (file, ...rest) => { if (String(file).endsWith(COUNTS_NAME)) failingWith('ENOSPC')(); return nodeFs.writeFileSync(file, ...rest); },
    };
    const t = terminal([folderOf(), '', '', GO_WORD]);
    const done = await main({ argv: ['--out', out], env: KEY, io: t.io, now: () => NOW, turn: model.turn, fs });
    expect(done).toMatchObject({ code: 3, rows: 8, spentUsd: 0.015 });
    expect(done.stoppedEarly).toBeUndefined();
    const screen = t.screen();
    expect(screen).toContain(`THE EXAM OWNER'S FILE COULD NOT BE GIVEN ITS CLOSING PART (Error ENOSPC). THE PASS DID NOT STOP EARLY: every form is in that file, which does not end with "${END_LINE}"; its closing counts are on this screen, below.`);
    expect(screen).not.toContain('on the counts page');
    expect(screen).toContain('THE COUNTS PAGE COULD NOT BE WRITTEN (Error ENOSPC). The counts are on this screen, below.');
    expect(screen).not.toContain('The counts page: ');
    // the counts are there, on the screen, after both sentences
    expect(screen.indexOf('- records read: 8;')).toBeGreaterThan(screen.indexOf('THE COUNTS PAGE COULD NOT BE WRITTEN'));
    expect(readdirSync(out)).toEqual([PRINT_NAME]);
  });

  it('THE PASS STOPS EARLY AND THE COUNTS PAGE CANNOT BE WRITTEN EITHER: the money and the counts are on the screen, and no page is named that is not there', async () => {
    const model = standIn(good);
    let adds = 0;
    const fs = {
      ...nodeFs,
      appendFileSync: (...args) => { adds += 1; if (adds === 3) failingWith('ENOSPC')(); return nodeFs.appendFileSync(...args); },
      writeFileSync: (file, ...rest) => { if (String(file).endsWith(COUNTS_NAME)) failingWith('EACCES')(); return nodeFs.writeFileSync(file, ...rest); },
    };
    const t = terminal([folderOf(), '', '', GO_WORD]);
    const done = await main({ argv: ['--out', out], env: KEY, io: t.io, now: () => NOW, turn: model.turn, fs });
    expect(done).toMatchObject({ code: 3, stoppedEarly: true, rows: 2, spentUsd: 0.0075 });
    expect(model.calls).toHaveLength(3);
    const screen = t.screen();
    expect(screen).toContain('THE PASS STOPPED EARLY after form 2 (Error ENOSPC): no further call was made.');
    expect(screen).toContain('Counted against the cap so far: $0.007500.');
    expect(screen).toContain('THE COUNTS PAGE COULD NOT BE WRITTEN (Error EACCES). The counts are on this screen, below.');
    expect(screen.indexOf('- records read: 3;')).toBeGreaterThan(screen.indexOf('THE COUNTS PAGE COULD NOT BE WRITTEN'));
    expect(screen).not.toContain('The counts page: ');
    expect(readdirSync(out)).toEqual([PRINT_NAME]);
  });

  it('THE FILE CANNOT BE ADDED TO AT THE LAST FORM: the pass stopped early, by one form, and nothing says it ran to its end', async () => {
    const model = standIn(good);
    let adds = 0;
    const fs = { ...nodeFs, appendFileSync: (...args) => { adds += 1; if (adds === 8) failingWith('ENOSPC')(); return nodeFs.appendFileSync(...args); } };
    const t = terminal([folderOf(), '', '', GO_WORD]);
    const done = await main({ argv: ['--out', out], env: KEY, io: t.io, now: () => NOW, turn: model.turn, fs });
    // every call was made (the eighth form holds no filled test: it has none)
    expect(done).toMatchObject({ code: 3, stoppedEarly: true, rows: 7, spentUsd: 0.015 });
    expect(model.calls).toHaveLength(6);
    // the closing part was never tried
    expect(adds).toBe(8);
    const page = printAt(out);
    expect(formsIn(page)).toBe(7);
    expect(page.endsWith(`${END_LINE}\n`)).toBe(false);
    expect(page).not.toContain('## The money');
    const screen = t.screen();
    expect(screen).toContain('THE PASS STOPPED EARLY after form 7 (Error ENOSPC): no further call was made.');
    expect(screen).toContain('Form 8 was worked on and is not in that file, or only in part: what it cost is in that sum.');
    expect(screen).not.toContain('THE PASS DID NOT STOP EARLY');
    const counts = readFileSync(path.join(out, COUNTS_NAME), 'utf8');
    expect(counts).toContain('after form 7 (Error ENOSPC). No further call was made. The counts below hold the 8 forms that were worked on, the last of which is not in that file, or only in part.**');
    expect(counts).toContain('- records read: 8;');
    expect(counts).not.toContain('The pass ran to its end');
  });

  it('IN EVERY ENDING, WHAT THE EXAM OWNER\'S FILE SAYS OF ITSELF IS TRUE (the third review): its head never says the pass stopped early when only the closing part is missing, nor that a form was not run when it was', async () => {
    // the file cannot be added to at its third form (an early stop: the third form was run and paid for), and at its
    // closing part (every form is there)
    for (const failsAt of [3, 9]) {
      const dir = tempDir('out-ending');
      const model = standIn(good);
      let adds = 0;
      const fs = { ...nodeFs, appendFileSync: (...args) => { adds += 1; if (adds === failsAt) failingWith('ENOSPC')(); return nodeFs.appendFileSync(...args); } };
      const t = terminal([folderOf(), '', '', GO_WORD]);
      const done = await main({ argv: ['--out', dir], env: KEY, io: t.io, now: () => NOW, turn: model.turn, fs });
      expect(done.code, `append ${failsAt}`).toBe(3);
      const page = printAt(dir);
      expect(page.endsWith(`${END_LINE}\n`)).toBe(false);
      expect(formsIn(page)).toBe(failsAt === 3 ? 2 : 8);
      expect(page).toContain(HEAD_SENTENCE);
      // the page holds both ways the file can be unfinished, and how many forms the pass has
      expect(page).toContain('Either the pass stopped before its last form: then the form after the last whole one here may have been worked on, and its call made and paid for, and no form after that one was run. Or every form is here and only the closing part is missing.');
      expect(page).toContain('of the 8 forms the pass has.');
      // the sentence of before, untrue in each of these endings, is gone
      expect(page).not.toContain('the pass stopped early');
      expect(page).not.toContain('were not run');
    }
  });

  describe('THE TOOL FAILS ON ONE FORM: that form says so and the pass goes on. What was paid for is counted and kept, and what is said of its call is true', () => {
    // The clock is read three times for a form that is run: when it starts; when its call starts, BEFORE the model is
    // asked; and when it is done, AFTER the model answered. The second form's three reads are the 4th, 5th and 6th.
    const failingAt = (nth) => { let reads = 0; return () => { reads += 1; if (reads === nth) throw new TypeError('a made-up failure with words in it'); return NOW; }; };
    const formsOf = () => readRecords(folderOf()).forms;
    const TEST_LINE = 'the kettle boils more slowly than before';
    const QUESTION_LINE = 'Does the lantern still burn through the night?';
    // the route word's line says it was sent only when a call was made (the fourth review)
    const ROUTE_WORDS = {
      yes: 'the route word sent',
      maybe: 'the route word, which may have been sent (a call may have been made for this form)',
      no: 'the route word, not sent (no call was made for this form)',
    };
    const NOTE_OF = (error) => `- THE TOOL COULD NOT BUILD THIS FORM'S BLOCK (${error}). What could be written of this form's block is below, part by part: a part written a second, shorter way says so at its end, and a part that could not be written at all says so by its name. If a call was made for this form, what it cost is in the money.`;

    it('it fails BEFORE ITS CALL IS STARTED: no call is made for it and nothing is counted for it', async () => {
      const model = standIn(good);
      const pass = await passOver({ forms: formsOf(), capUsd: 2, turn: model.turn, now: failingAt(4) });
      expect(pass.rows.map((r) => r.notRun)).toEqual([null, TOOL_ERROR, null, null, null, null, 'not_complete', 'no_plain_input']);
      expect([pass.rows[1].error, pass.rows[1].record, pass.rows[1].paid, model.calls.length, pass.spentUsd]).toEqual(['TypeError', null, null, 5, 0.0125]);
      expect(countsOf(pass.rows)).toMatchObject({ notRun: { no_plain_input: 1, not_complete: 1, [TOOL_ERROR]: 1 }, getPlainLines: 6, calls: 5, costKnown: 5, costKnownUsd: 0.0125, costUnknown: 0, toolFailedAfterCall: {} });
    });

    it('it fails ONCE ITS CALL IS STARTED and the model has not answered the tool: counted at the most a call can cost, as one call of unknown cost', async () => {
      const model = standIn(good);
      const pass = await passOver({ forms: formsOf(), capUsd: 2, turn: model.turn, now: failingAt(5) });
      expect(pass.rows[1]).toMatchObject({ notRun: TOOL_ERROR, record: null, paid: { how: 'unknown', call: null, written: null } });
      // the model was not asked for that form: the failure came before
      expect(model.calls).toHaveLength(5);
      expect(pass.spentUsd).toBe(Math.round((5 * 0.0025 + 0.027995) * 1e6) / 1e6);
      expect(countsOf(pass.rows)).toMatchObject({ calls: 6, costKnown: 5, costUnknown: 1, toolFailedAfterCall: { 'the call did not answer here': 1 } });
    });

    it('IT FAILS AFTER THE MODEL ANSWERED: the call is counted as it was, and what the model wrote is kept as it came, unchecked', async () => {
      const model = standIn(good);
      const pass = await passOver({ forms: formsOf(), capUsd: 2, turn: model.turn, now: failingAt(6) });
      // the model WAS asked for that form, and its answer was paid for
      expect(model.calls).toHaveLength(6);
      expect(pass.rows.map((r) => r.notRun)).toEqual([null, TOOL_ERROR, null, null, null, null, 'not_complete', 'no_plain_input']);
      expect(pass.rows[1]).toMatchObject({
        error: 'TypeError', record: null, view: null,
        paid: { how: 'answered', call: { made: true, failed: null, costUsd: 0.0025, inputTokens: 1000, outputTokens: 50, elapsedMs: 1234 }, written: { test: TEST_LINE, question: QUESTION_LINE } },
      });
      // the money is the six calls' own, none at the most
      expect(pass.spentUsd).toBe(0.015);
      const c = countsOf(pass.rows);
      expect(c).toMatchObject({ calls: 6, costKnown: 6, costKnownUsd: 0.015, costUnknown: 0, toolFailedAfterCall: { 'the call had answered': 1 } });
      // its lines were never checked: they are in no count of lines (five of the six forms are). It IS one of the forms
      // that get plain lines, by kind too: that count is of the stored forms, and matches what the screen said before the go
      expect([c.test, c.question, c.getPlainLines]).toEqual([{ shown: 5 }, { shown: 5 }, 6]);
      expect(c.byKind).toEqual({ date: 1, figure: 2, news: 2, price: 1 });
      expect(c.bySitting).toMatchObject({ 'made-up-sitting/run-20270101: date': 1 });
    });

    it('a call that had answered with no whole answer, then the tool fails: the call is counted, and the print says no line was taken', async () => {
      const model = standIn((asked, n) => (n === 2 ? { ...good(asked), output: { ...good(asked).output, end: 'not the closed value' } } : good(asked)));
      const pass = await passOver({ forms: formsOf(), capUsd: 2, turn: model.turn, now: failingAt(6) });
      expect(pass.rows[1].paid).toMatchObject({ how: 'not_whole', call: { made: true, failed: 'bad_answer', costUsd: 0.0025 }, written: null });
      const c = countsOf(pass.rows);
      expect(c).toMatchObject({ calls: 6, callFailed: { bad_answer: 1 }, costKnown: 6 });
      expect(c.toolFailedAfterCall).toEqual({ 'the call had answered with an answer that was not whole': 1 });
    });

    it.each([
      ['was cut off', cutOff, 'timeout', true],
      ['failed at the model', () => ({ ok: false, reason: 'model_error_500', usage: null, model: 'a-made-up-model', elapsedMs: 300, costUsd: null }), 'model_error', false],
    ])('A CALL THAT %s, then the tool fails: nothing says it answered (the third review)', async (_what, ending, failed, timedOut) => {
      const model = standIn((asked, n) => (n === 2 ? ending() : good(asked)));
      const pass = await passOver({ forms: formsOf(), capUsd: 2, turn: model.turn, now: failingAt(6) });
      expect(model.calls).toHaveLength(6);
      expect(pass.rows[1]).toMatchObject({ notRun: TOOL_ERROR, record: null, paid: { how: 'ended', call: { made: true, failed, timedOut, costUsd: null }, written: null } });
      // the money: its cost is not known, so it is counted at the most a call can cost
      expect(pass.spentUsd).toBe(Math.round((5 * 0.0025 + 0.027995) * 1e6) / 1e6);
      const c = countsOf(pass.rows);
      expect(c).toMatchObject({ calls: 6, timeouts: timedOut ? 1 : 0, callFailed: { [failed]: 1 }, costKnown: 5, costUnknown: 1 });
      expect(c.toolFailedAfterCall).toEqual({ 'the call had ended with no answer (cut off or failed)': 1 });
    });

    // in the file: the run reads the clock once before the first form, so the second form's reads are the 5th, 6th and 7th
    const notWhole = (asked) => ({ ...good(asked), output: { ...good(asked).output, end: 'not the closed value' } });
    it.each([
      ['before its call is started', good, 5, 5, '- no plain lines for this form: the tool failed on it (TypeError); no call was made for it\n', null, 'no'],
      ['once its call is started, with no answer', good, 6, 5, '- no plain lines for this form: the tool failed on it (TypeError); a call may have been made for it and did not answer the tool, so it is counted at the most a call can cost\n', null, 'maybe'],
      ['AFTER ITS CALL WAS CUT OFF', cutOff, 7, 6, '- no plain lines for this form: the tool failed on it (TypeError) AFTER its call had ended with no answer (timeout). The call is counted; nothing the model wrote reached the tool\n', '- the call: made; failed: timeout; timeout: YES; elapsed: 6000 ms of 6000 ms; cost: (not known: counted at the most a call can cost); tokens in (not known), out (not known)\n', 'yes'],
      ['AFTER ITS CALL ANSWERED WITH AN ANSWER THAT WAS NOT WHOLE', notWhole, 7, 6, '- no plain lines for this form: the tool failed on it (TypeError) AFTER its call had answered with an answer that was not whole. The call is counted; no line was taken from that answer\n', '- the call: made; failed: bad_answer; timeout: no; elapsed: 1234 ms of 6000 ms; cost: $0.002500; tokens in 1000, out 50\n', 'yes'],
    ])('IN THE EXAM OWNER\'S FILE, a form the tool fails on %s says exactly that, and holds the stored items the go asks for', async (_when, second, nth, calls, line, callLine, sent) => {
      const model = standIn((asked, n) => (n === 2 ? second(asked) : good(asked)));
      const t = terminal([folderOf(), '', '', GO_WORD]);
      const done = await main({ argv: ['--out', out], env: KEY, io: t.io, now: failingAt(nth), turn: model.turn });
      expect(done).toMatchObject({ code: 0, rows: 8 });
      expect(model.calls).toHaveLength(calls);
      const block = printAt(out).split(/^## \d+\. /m)[2];
      expect(block).toContain(line);
      // what the model wrote is in none of these blocks, and none says the call answered when no whole answer came
      expect(block).not.toContain('unchecked');
      expect(block).not.toContain('AFTER its call had answered. ');
      // a date test's line is the model's to write: nothing says the model was not asked for it
      expect(block).not.toContain('not asked of the model');
      if (callLine === null) expect(block).not.toContain('- the call: '); else expect(block).toContain(callLine);
      // THE STORED ITEMS (the go, section 4): company, kind, route word, the stored test with its day, the stored question
      const item = readRecords(folderOf()).forms[1];
      const input = plainInputOf(item.form, { offerId: item.offerId });
      expect(['idea', 'area', 'company']).toContain(input.route);
      expect(block).toContain([
        `- company: ${input.company.whole ?? input.company.short} (${input.company.symbol}); the name the call is given: ${input.company.short}`,
        '- the test\'s kind: date',
        `- ${ROUTE_WORDS[sent]}: ${input.route}`,
        `- the stored test: ${input.test.text}`,
        `- its figure or day: day: ${input.test.day}`,
        `- the stored question: ${input.question.text}`,
      ].join('\n'));
      expect(printAt(out)).not.toContain('words in it');
    });

    it('IN THE EXAM OWNER\'S FILE, a form the tool fails on AFTER ITS CALL ANSWERED keeps what was paid for: the stored test and question, the model\'s two lines as they came, and the call', async () => {
      const model = standIn(good);
      const t = terminal([folderOf(), '', '', GO_WORD]);
      const done = await main({ argv: ['--out', out], env: KEY, io: t.io, now: failingAt(7), turn: model.turn });
      expect(done).toMatchObject({ code: 0, rows: 8, spentUsd: 0.015 });
      expect(model.calls).toHaveLength(6);
      const block = printAt(out).split(/^## \d+\. /m)[2];
      const form = readRecords(folderOf()).forms[1].form;
      expect(block).toContain('- no checked plain lines for this form: the tool failed on it (TypeError) AFTER its call had answered. The call is counted; what the model wrote is below as it came, UNCHECKED, and is in none of the counts of lines\n');
      expect(block).toContain(`- the stored test: ${form.fields.wrongIf.text}\n`);
      expect(block).toContain(`- the stored question: ${form.fields.question.text}\n`);
      const input = plainInputOf(form, { offerId: null });
      expect(block).toContain(`- company: ${input.company.whole ?? input.company.short} (${input.company.symbol}); the name the call is given: ${input.company.short}\n- the test's kind: date\n- the route word sent: ${input.route}\n`);
      expect(block).toContain(`- its figure or day: day: ${input.test.day}\n`);
      expect(block).toContain(`- the plain test, as the model wrote it, unchecked: ${JSON.stringify(TEST_LINE)}\n`);
      expect(block).toContain(`- the plain question, as the model wrote it, unchecked: ${JSON.stringify(QUESTION_LINE)}\n`);
      expect(block).toContain('- the call: made; failed: no; timeout: no; elapsed: 1234 ms of 6000 ms; cost: $0.002500; tokens in 1000, out 50\n');
      // the false sentence of before is gone: this call is not counted at the most a call can cost
      expect(block).not.toContain('counted at the most');
      expect(printAt(out)).not.toContain('words in it');
      // the counts page counts the call and its money, and says a form was failed on after its call
      const counts = readFileSync(path.join(out, COUNTS_NAME), 'utf8');
      expect(counts).toContain('): the call had answered 1\n');
      expect(counts).toContain('): 6; timeouts: 0;');
      expect(counts).toContain('- calls whose cost is known: 6, $0.015000 in all; calls whose cost is not known (counted at the most one call can cost): 0');
      expect(counts).toContain('counted against the cap: $0.015000; stopped at the cap: no');
      for (const words of NEVER_IN_COUNTS) expect(counts, words).not.toContain(words);
    });

    it('IT FAILS BEFORE THE FORM IS READ INTO WHAT THE CALL IS GIVEN: the block still holds the stored items, as the form keeps them', async () => {
      const forms = formsOf();
      const kept = forms[1].form;
      let reads = 0;
      // the form's fields cannot be read the first time (when the tool reads the form in), and can after
      const form = Object.defineProperty({ ...kept }, 'fields', { enumerable: true, get: () => { reads += 1; if (reads === 1) throw new TypeError('a made-up failure with words in it'); return kept.fields; } });
      const model = standIn(good);
      const pass = await passOver({ forms: [forms[0], { ...forms[1], form }, ...forms.slice(2)], capUsd: 2, turn: model.turn, now: () => NOW });
      expect(pass.rows[1]).toMatchObject({ notRun: TOOL_ERROR, error: 'TypeError', input: null, record: null, paid: null });
      expect(model.calls).toHaveLength(5);
      const block = formBlockOf(pass.rows[1], 2).join('\n');
      expect(block).toContain([
        '- no plain lines for this form: the tool failed on it (TypeError); no call was made for it',
        '- this form was not read into what the call is given: the items below are as the form stores them, and no route word was worked out',
        `- company: ${kept.choice.name} (${kept.choice.symbol})`,
        '- the test\'s kind: date',
        `- the stored test: ${kept.fields.wrongIf.text}`,
        `- its figure or day, as the form keeps it: ${JSON.stringify(kept.fields.wrongIf.value)}`,
        `- the stored question: ${kept.fields.question.text}`,
      ].join('\n'));
      expect(block).not.toContain('words in it');
      // the tool never learned whether this form gets plain lines: it is not among those that do
      expect(countsOf(pass.rows).getPlainLines).toBe(5);
    });

    it('THE SCREEN\'S PROGRESS LINE says what happened to the form it names: a form the tool failed on after its call is not said to have had no call', async () => {
      const nine = sittingAt(root, 'made-up-sitting-of-nine', { extra: [['zc09-r1.json', recordOf('zc-09', 1, formOf({ kind: 'figure' }))]] });
      // nine forms, and the ninth is run: its three reads of the clock are the 20th to the 22nd (one before the pass,
      // then three for each of the six forms run before it)
      const model = standIn(good);
      const t = terminal([nine, '', '', GO_WORD]);
      const done = await main({ argv: ['--out', out], env: KEY, io: t.io, now: failingAt(22), turn: model.turn });
      expect(done).toMatchObject({ code: 0, rows: 9, spentUsd: 0.0175 });
      expect(model.calls).toHaveLength(7);
      expect(t.screen()).toContain('form 9 of 9 (the tool failed on it)\n');
      expect(t.screen()).not.toContain('(no call)');
      // a form that had no call is still said so: the eighth of the usual eight holds no filled test
      const usual = terminal([folderOf(), '', '', GO_WORD]);
      await main({ argv: ['--out', tempDir('out-usual')], env: KEY, io: usual.io, now: () => NOW, turn: standIn(good).turn });
      expect(usual.screen()).toContain('form 8 of 8 (no call)\n');
    });

    it('A FORM\'S BLOCK CANNOT BE BUILT (a fault of the tool on one form, not of the disk): a note stands in its place, the pass goes on to its last form, and the run says so', async () => {
      const model = standIn(good);
      const t = terminal([folderOf(), '', '', GO_WORD]);
      let kept = null;
      const blockOf = (row, n) => { if (n === 3) { kept = row; throw new RangeError('a made-up failure with words in it'); } return formBlockOf(row, n); };
      const done = await main({ argv: ['--out', out], env: KEY, io: t.io, now: () => NOW, turn: model.turn, blockOf });
      // every form was run and paid for; the run's code says something went wrong
      expect(done).toMatchObject({ code: 3, rows: 8, spentUsd: 0.015 });
      expect(done.stoppedEarly).toBeUndefined();
      expect(model.calls).toHaveLength(6);
      const page = printAt(out);
      expect(formsIn(page)).toBe(8);
      expect(page.endsWith(`\n${END_LINE}\n`)).toBe(true);
      const third = page.split(/^## \d+\. /m)[3];
      const dot = String.fromCharCode(0xb7);
      expect(third.startsWith(`made-up-sitting/run-20270101 ${dot} case zc-02 ${dot} run 1\n`)).toBe(true);
      // THE NOTE HOLDS WHAT THE BLOCK WOULD (the fourth review): the pass is made once, so the stored items, each line
      // as it was written and the call are not lost. It is the tool's own block of that form with one sentence added
      const built = formBlockOf(kept, 3);
      expect(built.join('\n')).toContain(`- the plain test, written by the model:\n  - as written: ${JSON.stringify(TEST_LINE)}\n`);
      expect(built.join('\n')).toContain(`- the plain question, written by the model:\n  - as written: ${JSON.stringify(QUESTION_LINE)}\n`);
      expect(built.join('\n')).toContain('\n- the test\'s kind: news\n- the route word sent: company\n- the stored test: ');
      expect(page).toContain(`${[built[0], '', NOTE_OF('RangeError'), ...built.slice(2)].join('\n')}\n`);
      expect(page).not.toContain('words in it');
      const screen = t.screen();
      expect(screen).toContain('FORMS WHOSE BLOCK THE TOOL COULD NOT BUILD: 1. In the exam owner\'s file a note stands in the place of 1 of them, with what could be written of the form\'s block; none of them stopped the pass. They are counted as any other form is.');
      expect(screen).not.toContain('THE PASS STOPPED EARLY');
      // the counts hold the form like any other, and say one block was not built; nothing says the file could not be added to
      const counts = readFileSync(path.join(out, COUNTS_NAME), 'utf8');
      expect(counts).toContain('- forms whose block the tool could not build for the exam owner\'s file: 1; of them, with a note in that file in their place: 1 (each is counted on this page as any other form is)\n');
      expect(counts).toContain('- the plain test: shown 6');
      expect(counts).not.toContain('could not be added to');
      // the builder a real run uses is the tool's own, and so is the reading of the pins: the run's two last doors
      expect(readFileSync(path.join(HERE, 'heldOutPass.js'), 'utf8')).toContain('blockOf = formBlockOf, takePins = pinsOf }) {');
    });

    it('THE NOTE OF A MARKED FORM SAYS IT IS MARKED (the fourth review)', async () => {
      const model = standIn(good);
      const t = terminal([folderOf(), '', 'QQZA', GO_WORD]);
      const blockOf = (row, n) => { if (n === 5) throw new RangeError('a made-up failure with words in it'); return formBlockOf(row, n); };
      const done = await main({ argv: ['--out', out], env: KEY, io: t.io, now: () => NOW, turn: model.turn, blockOf });
      expect(done).toMatchObject({ code: 3, rows: 8 });
      const dot = String.fromCharCode(0xb7);
      const page = printAt(out);
      expect(page.split(/^## \d+\. /m)[5].startsWith(`made-up-sitting/run-20270101 ${dot} case zc-04 ${dot} run 1 ${dot} MARKED\n\n${NOTE_OF('RangeError')}\n`)).toBe(true);
      // it is the one marked form of the sitting
      expect(page.match(new RegExp(` ${dot} MARKED$`, 'gm'))).toHaveLength(1);
    });

    it('A PART OF THE NOTE THAT CANNOT BE WRITTEN SAYS SO BY ITS NAME AND COSTS NO OTHER PART, and a line is kept as it was written by a second way (the fourth review)', async () => {
      const pass = await passOver({ forms: formsOf(), capUsd: 2, turn: standIn(good).turn, now: () => NOW });
      const row = pass.rows[0];
      const whole = formBlockOf(row, 1);
      const testAt = whole.indexOf('- the plain test, written by the model:');
      const rowAt = whole.findIndex((l) => l.startsWith('- the Plans tab\'s row and the guide\'s sheet would show: '));
      expect([testAt, rowAt, whole.indexOf('- the plain question, written by the model:'), whole.findIndex((l) => l.startsWith('- the call: made;')), whole.length]).toEqual([8, 14, 15, 21, 24]);
      const failing = (object, key) => Object.defineProperty({ ...object }, key, { enumerable: true, get: () => { throw new RangeError('a made-up failure with words in it'); } });
      // 1. the test's line cannot be read for its tail: the block cannot be built, and the note keeps the line by its second way
      const noTail = { ...row, record: { ...row.record, test: failing(row.record.test, 'trimmed') } };
      expect(() => formBlockOf(noTail, 1)).toThrow(RangeError);
      expect(unbuiltBlockOf(noTail, 1, 'RangeError')).toEqual([
        whole[0], '', NOTE_OF('RangeError'), ...whole.slice(2, testAt),
        `- the plain test, written by the model, as written: ${JSON.stringify(TEST_LINE)}; a tail dropped before the checks: (could not be read: RangeError); refused: no; shown: ${JSON.stringify(row.record.test.shown)} (the rest of this part could not be written)`,
        ...whole.slice(rowAt),
      ]);
      // 1b. THE SECOND WAY DROPS NOTHING THAT WAS PAID FOR (the fifth review): the tail that was dropped and the
      // refusal with its reason are in it, for the test and for the question
      const refusedTest = { ...row.record.test, trimmed: 'quote', refused: { reason: 'number', category: 'digit' }, shown: null };
      const noOwn = { ...row, record: { ...row.record, test: refusedTest }, input: { ...row.input, company: failing(row.input.company, 'written') } };
      expect(() => formBlockOf(noOwn, 1)).toThrow(RangeError);
      const second = unbuiltBlockOf(noOwn, 1, 'RangeError');
      expect(second).toContain(`- the plain test, written by the model, as written: ${JSON.stringify(TEST_LINE)}; a tail dropped before the checks: quote; refused: YES, number (digit); shown: (none) (the rest of this part could not be written)`);
      expect(second).toContain(`- the plain question, written by the model, as written: ${JSON.stringify(QUESTION_LINE)}; a tail dropped before the checks: no; refused: no; shown: ${JSON.stringify(row.record.question.shown)} (the rest of this part could not be written)`);
      // the note's own sentence says what is below it and no more: parts written a second way, and parts not written
      expect(second[2]).toBe(NOTE_OF('RangeError'));
      expect(second[2]).not.toContain('What the tool holds');
      // 2. what was written cannot be read at all: that part says so, and the question, the call and the rest stand
      const noLine = { ...row, record: { ...row.record, test: failing(row.record.test, 'written') } };
      expect(unbuiltBlockOf(noLine, 1, 'RangeError')).toEqual([whole[0], '', NOTE_OF('RangeError'), ...whole.slice(2, testAt), '- the plain test: THE TOOL COULD NOT WRITE THIS PART (RangeError)', ...whole.slice(rowAt)]);
      // 3. a part that has one way only
      const noView = failing(row, 'view');
      expect(unbuiltBlockOf(noView, 1, 'RangeError')).toEqual([whole[0], '', NOTE_OF('RangeError'), ...whole.slice(2, rowAt), '- what the row and the sheet would show: THE TOOL COULD NOT WRITE THIS PART (RangeError)', ...whole.slice(rowAt + 1)]);
      // 4. a row of which nothing can be read: the heading and the sentence still stand, and it is still said to be marked
      const dot = String.fromCharCode(0xb7);
      const nothing = failing({ sitting: row.sitting, caseId: row.caseId, run: row.run, marked: true }, 'record');
      expect(unbuiltBlockOf(nothing, 1, 'TypeError')).toEqual([`${whole[0]} ${dot} MARKED`, '', NOTE_OF('TypeError'), '- the parts of this block: THE TOOL COULD NOT WRITE THIS PART (RangeError)', '']);
      // a failure is said by its name, never by its own words
      for (const faulty of [noTail, noLine, noView, nothing]) expect(unbuiltBlockOf(faulty, 1, 'RangeError').join('\n')).not.toContain('words in it');
    });

    it('A FORM\'S BLOCK CANNOT BE BUILT AND ITS NOTE CANNOT BE ADDED TO THE FILE EITHER: the pass stops there, and nothing says a note stands in that form\'s place (the fourth review)', async () => {
      const model = standIn(good);
      const t = terminal([folderOf(), '', '', GO_WORD]);
      const blockOf = (row, n) => { if (n === 3) throw new RangeError('a made-up failure with words in it'); return formBlockOf(row, n); };
      let adds = 0;
      const fs = { ...nodeFs, appendFileSync: (...args) => { adds += 1; if (adds === 3) failingWith('ENOSPC')(); return nodeFs.appendFileSync(...args); } };
      const done = await main({ argv: ['--out', out], env: KEY, io: t.io, now: () => NOW, turn: model.turn, blockOf, fs });
      expect(done).toMatchObject({ code: 3, stoppedEarly: true, rows: 2 });
      expect(model.calls).toHaveLength(3);
      expect(formsIn(printAt(out))).toBe(2);
      const screen = t.screen();
      expect(screen).toContain('FORMS WHOSE BLOCK THE TOOL COULD NOT BUILD: 1. In the exam owner\'s file a note stands in the place of 0 of them, with what could be written of the form\'s block; the note of the last could not be added to that file, and the pass stopped there. They are counted as any other form is.');
      expect(screen).toContain('THE PASS STOPPED EARLY after form 2 (Error ENOSPC): no further call was made.');
      expect(screen).not.toContain('none of them stopped the pass');
      const counts = readFileSync(path.join(out, COUNTS_NAME), 'utf8');
      expect(counts).toContain('- forms whose block the tool could not build for the exam owner\'s file: 1; of them, with a note in that file in their place: 0 (each is counted on this page as any other form is)\n');
      expect(counts).not.toContain('with a note in that file in their place: 1');
    });

    const PRICE_TEST_NOT_ASKED = '- the plain test: not asked of the model (a test of kind price is CODE\'s to write, at no cost); the tool failed on this form, and no line was kept for it';
    // the price form is the fourth: its three reads of the clock are the 11th to the 13th, and its call is the fourth
    it.each([
      ['before its call is started', good, 11, 5, 'the tool failed on it (TypeError); no call was made for it\n'],
      ['once its call is started, with no answer', good, 12, 5, 'a call may have been made for it and did not answer the tool, so it is counted at the most a call can cost\n'],
      ['after its call was cut off', cutOff, 13, 6, 'AFTER its call had ended with no answer (timeout). '],
      ['after its call answered with an answer that was not whole', notWhole, 13, 6, 'AFTER its call had answered with an answer that was not whole. '],
    ])('A PRICE FORM the tool fails on %s: its test is code\'s in that ending too, and the block says so (the fifth review)', async (_when, fourth, nth, calls, said) => {
      const model = standIn((asked, n) => (n === 4 ? fourth(asked) : good(asked)));
      const t = terminal([folderOf(), '', '', GO_WORD]);
      const done = await main({ argv: ['--out', out], env: KEY, io: t.io, now: failingAt(nth), turn: model.turn });
      expect(done).toMatchObject({ code: 0, rows: 8 });
      expect(model.calls).toHaveLength(calls);
      const block = printAt(out).split(/^## \d+\. /m)[4];
      expect(block).toContain('- the test\'s kind: price\n');
      expect(block).toContain(said);
      expect(block).toContain(`${PRICE_TEST_NOT_ASKED}\n`);
      expect(block).not.toContain('the plain test, as the model wrote it');
      expect(block).not.toContain('unchecked');
    });

    it('a price form that was never read into what the call is given: its kind is taken from the stored form, and the block still says its test is code\'s (the fifth review)', () => {
      const unread = { sitting: 'made-up-sitting/run-20270101', caseId: 'zc-99', run: 1, marked: false, notRun: TOOL_ERROR, record: null, input: null, error: 'TypeError', paid: null, form: { fields: { wrongIf: { check: 'price', text: 'a made-up test' } }, choice: { name: 'Zentrobe Sheds', symbol: 'ZNTB' } } };
      const block = formBlockOf(unread, 1);
      expect(block).toContain('- this form was not read into what the call is given: the items below are as the form stores them, and no route word was worked out');
      expect(block).toContain('- the test\'s kind: price');
      expect(block).toContain(PRICE_TEST_NOT_ASKED);
      const figure = { ...unread, form: { ...unread.form, fields: { wrongIf: { check: 'figure', text: 'a made-up test' } } } };
      expect(formBlockOf(figure, 1).join('\n')).not.toContain('not asked of the model');
      // a form that stores nothing readable says nothing of the kind either
      expect(formBlockOf({ ...unread, form: null }, 1).join('\n')).not.toContain('not asked of the model');
      // A PRICE TEST CODE COULD HAVE BUILT NO LINE FOR (no close day), which the tool then failed on (the eighth
      // review): the sentence is printed by the kind alone, so it says whose the line is and claims no line of code's
      const noDay = { ...unread, form: { ...unread.form, fields: { wrongIf: { check: 'price', text: 'a made-up test', value: { closeDate: null } } } } };
      const said = formBlockOf(noDay, 1).join('\n');
      expect(said).toContain(PRICE_TEST_NOT_ASKED);
      expect(said).not.toMatch(/code writes its line|before that line was kept|\bwritten by\b/);
    });

    it('A PRICE TEST WHOSE LINE CODE COULD NOT BUILD does not say "written by CODE": its header says no line was built, and it is still counted as code\'s (the seventh review)', async () => {
      const forms = formsOf();
      const at = forms.findIndex((f) => f.form?.fields?.wrongIf?.check === 'price');
      expect(at).toBeGreaterThan(-1);
      const wrongIf = forms[at].form.fields.wrongIf;
      // the made-up price test with no close day: code has no approved words for it
      const noDay = { ...forms[at], form: { ...forms[at].form, fields: { ...forms[at].form.fields, wrongIf: { ...wrongIf, value: { ...wrongIf.value, closeDate: null } } } } };
      const pass = await passOver({ forms: [...forms.slice(0, at), noDay, ...forms.slice(at + 1)], capUsd: 2, turn: standIn(good).turn, now: () => NOW });
      const row = pass.rows[at];
      expect(row.record.test).toMatchObject({ by: 'code', written: null, shown: null, refused: { reason: 'missing', category: 'no_close_day' } });
      const NOT_BUILT = 'NO LINE BUILT (a test of kind price is CODE\'s to write, and code could not build this one: no model, no cost)';
      const block = formBlockOf(row, at + 1);
      expect(block.join('\n')).toContain(`- the plain test, ${NOT_BUILT}:\n  - as written: (none)\n  - a tail dropped before the checks: no\n  - refused: YES, missing (no_close_day)\n  - shown: (nothing: today's words stay)`);
      expect(block.join('\n')).not.toContain('written by CODE');
      // the question of that form is still the model's, from the form's one call
      expect(block.filter((l) => l.startsWith('- the plain question, written by the model:'))).toHaveLength(1);
      // the second way of a line says the same
      const failing = (object, key) => Object.defineProperty({ ...object }, key, { enumerable: true, get: () => { throw new RangeError('a made-up failure with words in it'); } });
      const second = unbuiltBlockOf({ ...row, input: { ...row.input, company: failing(row.input.company, 'written') } }, at + 1, 'RangeError').join('\n');
      expect(second).toContain(`- the plain test, ${NOT_BUILT}, as written: (none);`);
      expect(second).not.toContain('written by CODE');
      // the same form with its close day: the header is code's own, as before
      const built = await passOver({ forms, capUsd: 2, turn: standIn(good).turn, now: () => NOW });
      expect(formBlockOf(built.rows[at], at + 1).join('\n')).toContain('- the plain test, written by CODE (no model, no cost):');
      // the counts still put that test with code's
      expect(countsOf(pass.rows).testBy).toEqual(countsOf(built.rows).testBy);
      expect(countsOf(pass.rows).testBy.code).toBeGreaterThan(0);
    });

    it('A FORM THE CAP NEVER RAN says its lines were NOT WRITTEN, never that the model wrote them; a price test is still code\'s (the fifth review)', async () => {
      const model = standIn(good);
      // the cap lets two calls through: from the third form on, none is run
      const pass = await passOver({ forms: formsOf(), capUsd: 0.031, turn: model.turn, now: () => NOW });
      expect(model.calls).toHaveLength(2);
      expect(pass.rows.map((r) => r.notRun)).toEqual([null, null, CAP_REACHED, CAP_REACHED, CAP_REACHED, CAP_REACHED, 'not_complete', 'no_plain_input']);
      const NOT_WRITTEN = 'NOT WRITTEN (no call was made for this form: the model was not asked)';
      const run = formBlockOf(pass.rows[0], 1);
      expect(run).toContain('- the plain test, written by the model:');
      expect(run).toContain('- the plain question, written by the model:');
      expect(run.join('\n')).not.toContain('NOT WRITTEN');
      const capped = formBlockOf(pass.rows[2], 3);
      expect(capped).toContain(`- the plain test, ${NOT_WRITTEN}:`);
      expect(capped).toContain(`- the plain question, ${NOT_WRITTEN}:`);
      expect(capped).toContain('- the call: NOT RUN, the cap was reached');
      expect(capped.join('\n')).not.toContain('written by the model');
      // the price form: code writes its test with no call, so that line IS written; its question is not
      expect(pass.rows[3].input.test.check).toBe('price');
      const price = formBlockOf(pass.rows[3], 4);
      expect(price).toContain('- the plain test, written by CODE (no model, no cost):');
      expect(price).toContain(`- the plain question, ${NOT_WRITTEN}:`);
      expect(price.join('\n')).not.toContain('written by the model');
      // the second way of a line says the same
      const failing = (object, key) => Object.defineProperty({ ...object }, key, { enumerable: true, get: () => { throw new RangeError('a made-up failure with words in it'); } });
      const noOwn = { ...pass.rows[2], input: { ...pass.rows[2].input, company: failing(pass.rows[2].input.company, 'written') } };
      const second = unbuiltBlockOf(noOwn, 3, 'RangeError');
      expect(second.filter((l) => l.includes(`, ${NOT_WRITTEN}, as written: (none); a tail dropped before the checks: no; refused: YES, missing (`) && l.endsWith('); shown: (none) (the rest of this part could not be written)'))).toHaveLength(2);
      expect(second.join('\n')).not.toContain('written by the model');
    });

    describe('THE COUNTS CANNOT BE MADE (a fault of the tool while counting, the fifth review)', () => {
      // a form that the counting cannot read, once its block is in the file
      const uncountable = (nth) => (row, n) => {
        const block = formBlockOf(row, n);
        if (n === nth) Object.defineProperty(row, 'state', { get: () => { throw new RangeError('a made-up failure with words in it'); } });
        return block;
      };
      const UNCOUNTED = (forms) => `**THE COUNTS COULD NOT BE MADE: the tool failed while counting (RangeError). The money does not depend on them: it was counted as each call was made. Forms worked on: ${forms}.**`;
      // a form that the counting cannot read WHILE `broken.on` holds, once its block is in the file
      const uncountableWhile = (nth, broken) => (row, n) => {
        const block = formBlockOf(row, n);
        if (n === nth) {
          const { state } = row;
          Object.defineProperty(row, 'state', { get: () => { if (broken.on) throw new RangeError('a made-up failure with words in it'); return state; } });
        }
        return block;
      };
      const MONEY_SPENT = 'counted against the cap: $0.015000; stopped at the cap: no';
      const PAGE_UNCOUNTED = 'THE COUNTS COULD NOT BE MADE (RangeError): the tool failed while counting. Counted against the cap: $0.015000; stopped at the cap: no. The page below holds the money and no counts.';
      const CLOSING_COUNTED = 'The exam owner\'s file holds its closing counts: they were made and added before this failure.';

      // THE COUNTS ARE MADE TWICE, AND EACH MAKING HAS ITS OWN WORD ON THE SCREEN (the sixth review)
      it('ONLY THE CLOSING PART\'S COUNTS FAIL: the exam owner\'s file says so, the counts page and the screen hold the counts, and nothing says the page holds none', async () => {
        const model = standIn(good);
        const t = terminal([folderOf(), '', '', GO_WORD]);
        const broken = { on: true };
        let adds = 0;
        // the ninth thing added is the closing part: once it is in the file, the counting works again
        const fs = { ...nodeFs, appendFileSync: (...args) => { adds += 1; const added = nodeFs.appendFileSync(...args); if (adds === 9) broken.on = false; return added; } };
        const done = await main({ argv: ['--out', out], env: KEY, io: t.io, now: () => NOW, turn: model.turn, blockOf: uncountableWhile(3, broken), fs });
        expect(done).toMatchObject({ code: 3, rows: 8, spentUsd: 0.015 });
        const print = printAt(out);
        expect(print.endsWith(`\n## The money\n\n- ${MONEY_SPENT}\n\n${UNCOUNTED(8)}\n\n${END_LINE}\n`)).toBe(true);
        const counts = readFileSync(path.join(out, COUNTS_NAME), 'utf8');
        expect(counts).toMatch(/\n- the plain test: .*shown \d/);
        expect(counts).not.toContain('THE COUNTS COULD NOT BE MADE');
        const screen = t.screen();
        expect(screen).toContain('THE CLOSING COUNTS OF THE EXAM OWNER\'S FILE COULD NOT BE MADE (RangeError): the tool failed while counting. In their place that file holds the money and a line that says so. The counts are on the counts page and on this screen, below.');
        expect(screen).not.toContain('The page below holds the money and no counts');
        expect(screen).not.toContain(CLOSING_COUNTED);
        expect(screen).toMatch(/\n- the plain test: .*shown \d/);
        expect(screen).not.toContain('words in it');
      });

      it('ONLY THE COUNTS PAGE\'S COUNTS FAIL: the page and the screen say so and say that the exam owner\'s file holds its closing counts, which it does', async () => {
        const model = standIn(good);
        const t = terminal([folderOf(), '', '', GO_WORD]);
        const broken = { on: false };
        let adds = 0;
        // once the closing part is in the file, the counting fails
        const fs = { ...nodeFs, appendFileSync: (...args) => { adds += 1; const added = nodeFs.appendFileSync(...args); if (adds === 9) broken.on = true; return added; } };
        const done = await main({ argv: ['--out', out], env: KEY, io: t.io, now: () => NOW, turn: model.turn, blockOf: uncountableWhile(3, broken), fs });
        expect(done).toMatchObject({ code: 3, rows: 8, spentUsd: 0.015 });
        const print = printAt(out);
        expect(print).toContain('\n## Refusals in total, by reason\n');
        expect(print).not.toContain('THE COUNTS COULD NOT BE MADE');
        expect(print.endsWith(`\n${END_LINE}\n`)).toBe(true);
        const counts = readFileSync(path.join(out, COUNTS_NAME), 'utf8');
        expect(counts).toContain(`\n${UNCOUNTED(8)}\n\n${CLOSING_COUNTED}\n`);
        expect(counts).not.toMatch(/\n- the plain test: /);
        const screen = t.screen();
        expect(screen).toContain(`${PAGE_UNCOUNTED}\n${CLOSING_COUNTED}\n`);
        expect(screen).not.toContain('THE CLOSING COUNTS OF THE EXAM OWNER\'S FILE COULD NOT BE MADE');
        expect(screen).not.toContain('words in it');
      });

      it('THE CLOSING COUNTS WERE MADE, COULD NOT BE ADDED, AND THE PAGE\'S COUNTS THEN FAIL: the closing counts go on the screen themselves, and the screen says where', async () => {
        const model = standIn(good);
        const t = terminal([folderOf(), '', '', GO_WORD]);
        const broken = { on: false };
        let adds = 0;
        const fs = { ...nodeFs, appendFileSync: (...args) => { adds += 1; if (adds === 9) { broken.on = true; failingWith('ENOSPC')(); } return nodeFs.appendFileSync(...args); } };
        const done = await main({ argv: ['--out', out], env: KEY, io: t.io, now: () => NOW, turn: model.turn, blockOf: uncountableWhile(3, broken), fs });
        expect(done).toMatchObject({ code: 3, rows: 8, spentUsd: 0.015 });
        const screen = t.screen();
        expect(screen).toContain(PAGE_UNCOUNTED);
        expect(screen).toContain(`THE EXAM OWNER'S FILE COULD NOT BE GIVEN ITS CLOSING PART (Error ENOSPC). THE PASS DID NOT STOP EARLY: every form is in that file, which does not end with "${END_LINE}"; its closing counts are on this screen, below the page.`);
        // below the page that holds no counts: the closing part itself, with its counts, and without the file's last line
        const at = screen.indexOf(`\n${UNCOUNTED(8)}\n`);
        expect(at).toBeGreaterThan(-1);
        expect(screen.indexOf(`\n## The money\n\n- ${MONEY_SPENT}\n\n## Refusals in total, by reason\n`)).toBeGreaterThan(at);
        expect(screen.slice(at)).toContain('\n### Counts, every form\n\n- records read: 8;');
        expect(screen.split('\n')).not.toContain(END_LINE);
        expect(screen).not.toContain(CLOSING_COUNTED);
        const counts = readFileSync(path.join(out, COUNTS_NAME), 'utf8');
        expect(counts).toContain(`\n${UNCOUNTED(8)}\n`);
        expect(counts).not.toContain(CLOSING_COUNTED);
        expect(printAt(out).endsWith(`${END_LINE}\n`)).toBe(false);
        for (const word of NEVER_IN_COUNTS) expect(screen, word).not.toContain(word);
      });

      it('THE CLOSING PART\'S COUNTS FAIL AND WHAT STANDS IN FOR THEM CANNOT BE ADDED: the screen says the file has no closing part and where the counts are', async () => {
        const model = standIn(good);
        const t = terminal([folderOf(), '', '', GO_WORD]);
        const broken = { on: true };
        let adds = 0;
        // the ninth thing added is the closing part: it cannot be added, and from then on the counting works again
        const fs = { ...nodeFs, appendFileSync: (...args) => { adds += 1; if (adds === 9) { broken.on = false; failingWith('ENOSPC')(); } return nodeFs.appendFileSync(...args); } };
        const done = await main({ argv: ['--out', out], env: KEY, io: t.io, now: () => NOW, turn: model.turn, blockOf: uncountableWhile(3, broken), fs });
        expect(done).toMatchObject({ code: 3, rows: 8, spentUsd: 0.015 });
        const screen = t.screen();
        expect(screen).toContain('THE CLOSING COUNTS OF THE EXAM OWNER\'S FILE COULD NOT BE MADE (RangeError): the tool failed while counting. The counts are on the counts page and on this screen, below.');
        expect(screen).not.toContain('In their place that file holds');
        expect(screen).toContain(`THE EXAM OWNER'S FILE COULD NOT BE GIVEN ITS CLOSING PART (Error ENOSPC). THE PASS DID NOT STOP EARLY: every form is in that file, which does not end with "${END_LINE}"; its closing counts could not be made.`);
        expect(screen).not.toContain('The page below holds the money and no counts');
        const counts = readFileSync(path.join(out, COUNTS_NAME), 'utf8');
        expect(counts).toMatch(/\n- the plain test: .*shown \d/);
        expect(counts).toContain(`**The pass ran to its end, but the exam owner's file could not be given its closing part: it holds every form and does not end with "${END_LINE}".**\n`);
        expect(printAt(out).endsWith(`${END_LINE}\n`)).toBe(false);
      });

      it('THE CLOSING PART\'S COUNTS FAIL AND THE COUNTS PAGE CANNOT BE WRITTEN: nothing says the counts are on a page', async () => {
        const model = standIn(good);
        const t = terminal([folderOf(), '', '', GO_WORD]);
        const broken = { on: true };
        let adds = 0;
        const fs = {
          ...nodeFs,
          appendFileSync: (...args) => { adds += 1; const added = nodeFs.appendFileSync(...args); if (adds === 9) broken.on = false; return added; },
          writeFileSync: (file, ...rest) => { if (String(file).endsWith(COUNTS_NAME)) failingWith('EACCES')(); return nodeFs.writeFileSync(file, ...rest); },
        };
        const done = await main({ argv: ['--out', out], env: KEY, io: t.io, now: () => NOW, turn: model.turn, blockOf: uncountableWhile(3, broken), fs });
        expect(done).toMatchObject({ code: 3, rows: 8, spentUsd: 0.015 });
        const screen = t.screen();
        expect(screen).toContain('THE CLOSING COUNTS OF THE EXAM OWNER\'S FILE COULD NOT BE MADE (RangeError): the tool failed while counting. In their place that file holds the money and a line that says so. The counts are on this screen, below.');
        expect(screen).toContain('THE COUNTS PAGE COULD NOT BE WRITTEN (Error EACCES). The counts are on this screen, below.');
        expect(screen).not.toContain('on the counts page');
        expect(screen).toMatch(/\n- the plain test: .*shown \d/);
        expect(readdirSync(out)).toEqual([PRINT_NAME]);
        expect(printAt(out).endsWith(`\n${UNCOUNTED(8)}\n\n${END_LINE}\n`)).toBe(true);
      });

      it('THE PINS ARE TAKEN ONCE, BEFORE THE GO (the sixth review): the screen and both files say those, and rule files that cannot be read after the calls cost nothing', async () => {
        const model = standIn(good);
        const t = terminal([folderOf(), '', '', GO_WORD]);
        let taken = 0;
        const takePins = () => { taken += 1; if (taken > 1) throw new Error('a made-up failure with words in it'); return { ...pinsOf(), rules: 'feedfacecafe' }; };
        const done = await main({ argv: ['--out', out], env: KEY, io: t.io, now: () => NOW, turn: model.turn, takePins });
        expect(done).toMatchObject({ code: 0, rows: 8, spentUsd: 0.015 });
        expect(taken).toBe(1);
        expect(t.screen()).toContain('the rule files feedfacecafe;');
        for (const page of [printAt(out), readFileSync(path.join(out, COUNTS_NAME), 'utf8'), t.screen()]) expect(page).toContain('by one short hash over their text: feedfacecafe\n');
        expect(t.screen()).not.toContain('words in it');
      });

      it('THE SAME WHEN THE COUNTS CANNOT BE MADE: what stands in their place reads no rule file again', async () => {
        const model = standIn(good);
        const t = terminal([folderOf(), '', '', GO_WORD]);
        let taken = 0;
        const takePins = () => { taken += 1; if (taken > 1) throw new Error('a made-up failure with words in it'); return { ...pinsOf(), rules: 'feedfacecafe' }; };
        const done = await main({ argv: ['--out', out], env: KEY, io: t.io, now: () => NOW, turn: model.turn, takePins, blockOf: uncountable(3) });
        expect(done).toMatchObject({ code: 3, rows: 8, spentUsd: 0.015 });
        expect(taken).toBe(1);
        const counts = readFileSync(path.join(out, COUNTS_NAME), 'utf8');
        expect(counts).toContain('by one short hash over their text: feedfacecafe\n');
        expect(counts).toContain(`\n${UNCOUNTED(8)}\n`);
      });

      it('RULE FILES THAT CANNOT BE READ FOR THEIR PINS ARE A REFUSAL BEFORE THE GO: no call, no file, and the failure by its name alone', async () => {
        const model = standIn(good);
        const t = terminal([folderOf(), '', '', GO_WORD]);
        const done = await main({ argv: ['--out', out], env: KEY, io: t.io, now: () => NOW, turn: model.turn, takePins: failingWith('EACCES') });
        expect(done).toEqual({ code: 2, refused: 'the rule files could not be read for their pins (Error EACCES): no call was made and no file was written' });
        expect(model.calls).toHaveLength(0);
        expect(readdirSync(out)).toEqual([]);
        expect(t.screen()).not.toContain('words in it');
        // the go was never asked for, and nothing was pinned on the screen
        expect(t.screen()).not.toContain('This is the one pass over the held-out side.');
        expect(t.screen()).not.toContain('Pinned, by short hashes');
      });

      it('A FILE THAT APPEARS AFTER THE TOOL LOOKED IS NOT WRITTEN OVER (the sixth review): the exam owner\'s file before the first call, the counts page at the end', async () => {
        const folder = folderOf();
        // the exam owner's file appears while the folder is made: a refusal, no call, and the file is as it was
        const first = standIn(good);
        const t1 = terminal([folder, '', '', GO_WORD]);
        const early = { ...nodeFs, mkdirSync: (...args) => { const made = nodeFs.mkdirSync(...args); writeFileSync(path.join(out, PRINT_NAME), 'another page'); return made; } };
        const refused = await main({ argv: ['--out', out], env: KEY, io: t1.io, now: () => NOW, turn: first.turn, fs: early });
        expect(refused).toMatchObject({ code: 2, refused: 'the exam owner\'s file could not be opened in --out (Error EEXIST): no call was made' });
        expect(first.calls).toHaveLength(0);
        expect(printAt(out)).toBe('another page');
        // the counts page appears while the pass runs: it is not written over, and the counts are on the screen
        const out2 = tempDir('out-2');
        const second = standIn(good);
        const t2 = terminal([folder, '', '', GO_WORD]);
        let adds = 0;
        const late = { ...nodeFs, appendFileSync: (...args) => { adds += 1; if (adds === 1) writeFileSync(path.join(out2, COUNTS_NAME), 'another count'); return nodeFs.appendFileSync(...args); } };
        const done = await main({ argv: ['--out', out2], env: KEY, io: t2.io, now: () => NOW, turn: second.turn, fs: late });
        expect(done).toMatchObject({ code: 3, rows: 8, spentUsd: 0.015 });
        expect(readFileSync(path.join(out2, COUNTS_NAME), 'utf8')).toBe('another count');
        expect(t2.screen()).toContain('THE COUNTS PAGE COULD NOT BE WRITTEN (Error EEXIST). The counts are on this screen, below.');
        expect(printAt(out2).endsWith(`\n${END_LINE}\n`)).toBe(true);
      });

      it('the money is on the screen, each of the two files is finished with the money and a line that says so, and the run ends with 3', async () => {
        const model = standIn(good);
        const t = terminal([folderOf(), '', '', GO_WORD]);
        const done = await main({ argv: ['--out', out], env: KEY, io: t.io, now: () => NOW, turn: model.turn, blockOf: uncountable(3) });
        expect(done).toMatchObject({ code: 3, rows: 8, spentUsd: 0.015 });
        expect(done.stoppedEarly).toBeUndefined();
        expect(model.calls).toHaveLength(6);
        const MONEY = 'counted against the cap: $0.015000; stopped at the cap: no';
        // the exam owner's file: every form, then the money, the line, and its closing line
        const print = printAt(out);
        expect(formsIn(print)).toBe(8);
        expect(print.endsWith(`\n## The money\n\n- ${MONEY}\n\n${UNCOUNTED(8)}\n\n${END_LINE}\n`)).toBe(true);
        expect(print).not.toContain('## Refusals in total');
        // the counts page: its head with the money, the line, and no count
        const counts = readFileSync(path.join(out, COUNTS_NAME), 'utf8');
        expect(counts.startsWith('# Plain lines, the held-out pass: counts\n\n**The held-out pass. One pass only')).toBe(true);
        expect(counts).toContain(`; ${MONEY}\n`);
        expect(counts).toContain(`\n${UNCOUNTED(8)}\n`);
        expect(counts).toContain('This page holds numbers and the tool\'s own fixed words.');
        expect(counts).not.toContain('- records read:');
        // the screen: the money, and that the counts could not be made
        const screen = t.screen();
        expect(screen).toContain('THE COUNTS COULD NOT BE MADE (RangeError): the tool failed while counting. Counted against the cap: $0.015000; stopped at the cap: no. The page below holds the money and no counts.');
        expect(screen).toContain('The counts page: ');
        expect(screen).not.toContain('- records read:');
        expect(screen).not.toContain('COULD NOT BE GIVEN ITS CLOSING PART');
        for (const page of [print, counts, screen]) expect(page).not.toContain('words in it');
        // BOTH countings failed: the closing part was added, but it holds no counts, so nothing says that the exam
        // owner's file holds its closing counts (the seventh review, LW-1)
        for (const page of [print, counts, screen]) expect(page).not.toContain(CLOSING_COUNTED);
        // no word of a form on the page that stands in or on the screen (the sixth review)
        for (const word of NEVER_IN_COUNTS) { expect(counts, word).not.toContain(word); expect(screen, word).not.toContain(word); }
      });

      it('the two stand-ins hold the money, numbers and fixed words, and nothing else', () => {
        const head = { dry: false, at: '2026-12-28T15:00:00.000Z', folders: [{ files: 3, unreadable: 1 }], capUsd: 2, setting: 'both', markedSymbols: 1, spentUsd: 0.5, stoppedAtCap: true };
        expect(uncountedClosingOf({ rows: [1, 2], spentUsd: 0.5, stoppedAtCap: true, error: 'TypeError' })).toBe(`## The money\n\n- counted against the cap: $0.500000; stopped at the cap: YES, the forms left were not run\n\n${UNCOUNTED(2).replace('RangeError', 'TypeError')}\n\n${END_LINE}\n`);
        const page = uncountedPageOf({ rows: [1, 2], error: 'TypeError', ...head });
        expect(page).toContain('- the cap: $2.000000; the most one call can cost: $0.027995; counted against the cap: $0.500000; stopped at the cap: YES, the forms left were not run\n');
        expect(page.split('\n').filter((l) => l.startsWith('**'))).toEqual(['**The held-out pass. One pass only: a change to the prompt or the rules after it spends the held-out side.**', UNCOUNTED(2).replace('RangeError', 'TypeError')]);
        // THE WHOLE PAGE, LINE FOR LINE (the sixth review): with made-up pins nothing on it moves, so a line more is seen
        const PINS = { wordsVersion: 7, model: 'a-made-up-model', systemBoth: 'aaaaaaaaaaaa', systemQuestion: 'bbbbbbbbbbbb', schemaBoth: 'cccccccccccc', schemaQuestion: 'dddddddddddd', tradeWords: 'eeeeeeeeeeee', rules: 'ffffffffffff', loads: '000000000000', callMs: 6000, attempts: 1 };
        const HEAD_LINES = [
          '# Plain lines, the held-out pass: counts',
          '',
          '**The held-out pass. One pass only: a change to the prompt or the rules after it spends the held-out side.**',
          '',
          '- when: 2026-12-28T15:00:00.000Z',
          '- the setting of this pass, as it was typed: both (both lines, the plain test and the plain question); the app\'s own switch is not read',
          '- words version: 7; model: a-made-up-model; the call\'s time: 6000 milliseconds, 1 attempt',
          '- the call\'s words, by a short hash: both lines aaaaaaaaaaaa, the question alone bbbbbbbbbbbb; its answer\'s shape: both lines cccccccccccc, the question alone dddddddddddd; the closed word list: eeeeeeeeeeee',
          `- the ${RULE_FILES.length} rule files (${RULE_FILES.join(', ')}), by one short hash over their text: ffffffffffff`,
          `- the ${RULE_LOADS.length} files those load from outside their folder (${RULE_LOADS.join(', ')}), by one short hash over their text: 000000000000. What these load in turn (the stock lists' data among it) is pinned by no hash: the commit the pass ran on is its pin`,
          '- records folders read: 1; files that end in .json: 3; files that could not be read as a record: 1',
          '- the cap: $2.000000; the most one call can cost: $0.027995; counted against the cap: $0.500000; stopped at the cap: YES, the forms left were not run',
          '- symbols typed to be marked and counted apart: 1',
          '',
          UNCOUNTED(2).replace('RangeError', 'TypeError'),
          '',
        ];
        const LAST_LINES = ['This page holds numbers and the tool\'s own fixed words. It holds no sentence, no company\'s name and no line a model wrote.', ''];
        expect(uncountedPageOf({ rows: [1, 2], error: 'TypeError', ...head, pins: PINS }).split('\n')).toEqual([...HEAD_LINES, ...LAST_LINES]);
        // and when the exam owner's file was already given its closing counts, the page says that, in one line more
        expect(uncountedPageOf({ rows: [1, 2], error: 'TypeError', closingCounted: true, ...head, pins: PINS }).split('\n')).toEqual([...HEAD_LINES, 'The exam owner\'s file holds its closing counts: they were made and added before this failure.', '', ...LAST_LINES]);
        // the two endings the counts page also says: an early stop, and a closing part that could not be added
        const early = uncountedPageOf({ rows: [1, 2, 3], error: 'TypeError', stoppedEarly: { after: 2, error: 'Error ENOSPC' }, ...head });
        expect(early).toContain('**THE PASS STOPPED EARLY: the exam owner\'s file could not be added to after form 2 (Error ENOSPC). No further call was made. The last of the forms worked on is not in that file, or only in part.**\n');
        expect(early).not.toContain('The pass ran to its end');
        const open = uncountedPageOf({ rows: [1, 2], error: 'TypeError', printClosed: false, ...head });
        expect(open).toContain(`**The pass ran to its end, but the exam owner's file could not be given its closing part: it holds every form and does not end with "${END_LINE}".**\n`);
        expect(open).not.toContain('THE PASS STOPPED EARLY');
        expect(uncountedPageOf({ rows: [], error: 'TypeError', ...head, dry: true }).startsWith('# Plain lines, the held-out pass: counts (DRY RUN)\n\n**DRY RUN ON MADE-UP FORMS.')).toBe(true);
      });

      it('AND THE PASS HAD STOPPED EARLY, with a counts page that cannot be written either: the screen holds the money and says only what is true', async () => {
        const model = standIn(good);
        const t = terminal([folderOf(), '', '', GO_WORD]);
        let adds = 0;
        const fs = {
          ...nodeFs,
          appendFileSync: (...args) => { adds += 1; if (adds === 3) failingWith('ENOSPC')(); return nodeFs.appendFileSync(...args); },
          writeFileSync: (file, ...rest) => { if (String(file).endsWith(COUNTS_NAME)) failingWith('EACCES')(); return nodeFs.writeFileSync(file, ...rest); },
        };
        const done = await main({ argv: ['--out', out], env: KEY, io: t.io, now: () => NOW, turn: model.turn, blockOf: uncountable(1), fs });
        expect(done).toMatchObject({ code: 3, stoppedEarly: true, rows: 2, spentUsd: 0.0075 });
        const screen = t.screen();
        expect(screen).toContain('THE PASS STOPPED EARLY after form 2 (Error ENOSPC): no further call was made.');
        expect(screen).toContain('Counted against the cap so far: $0.007500.');
        expect(screen).toContain('THE COUNTS COULD NOT BE MADE (RangeError): the tool failed while counting. Counted against the cap: $0.007500; stopped at the cap: no. The page below holds the money and no counts.');
        expect(screen).toContain('THE COUNTS PAGE COULD NOT BE WRITTEN (Error EACCES). What it would hold is on this screen, below.');
        expect(screen).not.toContain('The counts are on this screen');
        expect(screen).toContain(UNCOUNTED(3));
        expect(screen).toContain('**THE PASS STOPPED EARLY: the exam owner\'s file could not be added to after form 2 (Error ENOSPC). No further call was made. The last of the forms worked on is not in that file, or only in part.**');
        expect(screen).not.toContain('- records read:');
        expect(screen).not.toContain('The counts page: ');
        expect(screen).not.toContain('words in it');
        expect(readdirSync(out)).toEqual([PRINT_NAME]);
      });

      it('AND THE CLOSING PART CANNOT BE ADDED: nothing says the closing counts are on a page or on the screen', async () => {
        const model = standIn(good);
        const t = terminal([folderOf(), '', '', GO_WORD]);
        let adds = 0;
        const fs = { ...nodeFs, appendFileSync: (...args) => { adds += 1; if (adds === 9) failingWith('ENOSPC')(); return nodeFs.appendFileSync(...args); } };
        const done = await main({ argv: ['--out', out], env: KEY, io: t.io, now: () => NOW, turn: model.turn, blockOf: uncountable(3), fs });
        expect(done).toMatchObject({ code: 3, rows: 8, spentUsd: 0.015 });
        expect(done.stoppedEarly).toBeUndefined();
        const screen = t.screen();
        expect(screen).toContain(`THE EXAM OWNER'S FILE COULD NOT BE GIVEN ITS CLOSING PART (Error ENOSPC). THE PASS DID NOT STOP EARLY: every form is in that file, which does not end with "${END_LINE}"; its closing counts could not be made.`);
        expect(screen).not.toContain('on this screen, below');
        expect(screen).not.toContain('on the counts page');
        expect(screen).toContain('THE COUNTS COULD NOT BE MADE (RangeError): the tool failed while counting. Counted against the cap: $0.015000; stopped at the cap: no. The page below holds the money and no counts.');
        const counts = readFileSync(path.join(out, COUNTS_NAME), 'utf8');
        expect(counts).toContain(`\n${UNCOUNTED(8)}\n`);
        expect(counts).toContain(`**The pass ran to its end, but the exam owner's file could not be given its closing part: it holds every form and does not end with "${END_LINE}".**\n`);
        const print = printAt(out);
        expect(formsIn(print)).toBe(8);
        expect(print.endsWith(`${END_LINE}\n`)).toBe(false);
      });
    });

    it('A PRICE FORM the tool fails on after its call answered: its test is code\'s, the model was never asked for it, and the block says so (the fourth review)', async () => {
      const model = standIn(good);
      const t = terminal([folderOf(), '', '', GO_WORD]);
      // the price form is the fourth: its three reads of the clock are the 11th to the 13th
      const done = await main({ argv: ['--out', out], env: KEY, io: t.io, now: failingAt(13), turn: model.turn });
      expect(done).toMatchObject({ code: 0, rows: 8, spentUsd: 0.015 });
      expect(Object.hasOwn(model.calls[3].schema.properties, 'plainTest')).toBe(false);
      const block = printAt(out).split(/^## \d+\. /m)[4];
      expect(block).toContain('- the test\'s kind: price\n');
      expect(block).toContain('- no checked plain lines for this form: the tool failed on it (TypeError) AFTER its call had answered. ');
      expect(block).toContain('- the plain test: not asked of the model (a test of kind price is CODE\'s to write, at no cost); the tool failed on this form, and no line was kept for it\n');
      expect(block).toContain(`- the plain question, as the model wrote it, unchecked: ${JSON.stringify(QUESTION_LINE)}\n`);
      // nothing reads as if the model had been asked for a test and had written none
      expect(block).not.toContain('the plain test, as the model wrote it');
      expect(block).not.toContain('unchecked: (none)');
    });
  });

  it('"AS WRITTEN" IS EXACTLY WHAT CAME: a line break and a tab are written out, and characters that do not show are named', async () => {
    const noWidth = String.fromCharCode(0x200b);
    const written = `the kettle boils\nmore slowly\tthan before${noWidth}`;
    const model = standIn((asked) => ({ ...good(asked), output: { ...good(asked).output, ...(Object.hasOwn(asked.schema.properties, 'plainTest') ? { plainTest: written } : {}) } }));
    const t = terminal([folderOf(), '', '', GO_WORD]);
    await main({ argv: ['--out', out], env: KEY, io: t.io, now: () => NOW, turn: model.turn });
    const page = printAt(out);
    expect(JSON.stringify(written)).toBe(`"the kettle boils\\nmore slowly\\tthan before${noWidth}"`);
    expect(page).toContain(`  - as written: ${JSON.stringify(written)}\n  - as written, it holds characters that do not show on a page: U+000A, U+0009, U+200B\n`);
    // a line that holds none gets no such line
    expect(page).toContain('  - as written: "Does the lantern still burn through the night?"\n  - a tail dropped before the checks: no');
    expect(page).toContain('Each line "as written" stands between double quote marks exactly as it came: a line break shows as \\n, a tab as \\t, a double quote mark as \\".');
    expect([unseenOf('plain words, with a comma'), unseenOf(null), unseenOf(`a${String.fromCharCode(0xa0)}b`), unseenOf('a\r\nb')]).toEqual([null, null, 'U+00A0', 'U+000D, U+000A']);
  });
});

describe('THE FOLDERS, THE SYMBOLS AND THE GO, as they are typed (the review of 28 Dec 2026)', () => {
  const twoSittings = () => [sittingAt(root, 'made-up-sitting-a'), sittingAt(root, 'made-up-sitting-b')];
  const run = async (t, more = {}) => {
    const model = standIn(good);
    const done = await main({ argv: ['--out', out], env: KEY, io: t.io, now: () => NOW, turn: model.turn, ...more });
    return { done, model, screen: t.screen() };
  };

  it('before the go the screen says each folder\'s own numbers, by its place in the list, and what is pinned', async () => {
    const [a, b] = twoSittings();
    writeFileSync(path.join(b, 'one-more-broken.json'), '{ not json either');
    const { done, screen } = await run(terminal([a, b, '', '', 'no']));
    expect(done.refused).toBe('the go was not typed: no call was made and no file was written');
    expect(screen).toContain('records folder 1: files that end in .json 10; read as a record 8; not read as a record 2; forms that get plain lines 6.');
    expect(screen).toContain('records folder 2: files that end in .json 11; read as a record 8; not read as a record 3; forms that get plain lines 6.');
    const p = pinsOf();
    expect(screen).toContain(`Pinned, by short hashes: the call's words ${p.systemBoth} and ${p.systemQuestion}; its answer's shape ${p.schemaBoth} and ${p.schemaQuestion}; the closed word list ${p.tradeWords}; the rule files ${p.rules}; the files they load from outside their folder ${p.loads}.`);
    expect(screen.indexOf('Pinned, by short hashes')).toBeLessThan(screen.indexOf('This is the one pass'));
    for (const words of NEVER_IN_COUNTS) expect(screen, words).not.toContain(words);
  });

  it('the same folder typed twice, also in another spelling: refused before the go, so no form is called twice', async () => {
    const [a] = twoSittings();
    for (const twin of [a, path.join(a, '..', 'records'), `${a}${path.sep}`]) {
      const { done, model } = await run(terminal([a, twin, '', '', GO_WORD]));
      expect([done.code, done.refused]).toEqual([2, 'records folder 2 is the same folder as records folder 1: a form is read and called once']);
      expect(model.calls).toHaveLength(0);
    }
  });

  it('a folder that holds no record (the folder above "records", say): refused before the go, by its place in the list', async () => {
    const [a] = twoSittings();
    const { done, model, screen } = await run(terminal([a, path.dirname(a), '', '', GO_WORD]));
    expect([done.code, done.refused]).toEqual([2, 'records folder 2 holds no file that can be read as a record (files that end in .json directly in it: 0)']);
    expect(model.calls).toHaveLength(0);
    expect(screen).not.toContain('This is the one pass');
  });

  it('a folder typed by a path that is not full: refused, though a folder of that name is there', async () => {
    // "docs" is a folder of the place the test runs from: only the rule on full paths refuses it here
    expect(existsSync('docs')).toBe(true);
    const { done } = await run(terminal(['docs', '', '', GO_WORD]));
    expect([done.code, done.refused]).toEqual([2, 'records folder 1 is not a folder that is there (its full path is needed)']);
  });

  it('a dry run with no --records: refused', async () => {
    const t = terminal([], { isTTY: false });
    const done = await main({ argv: ['--dry-run', '--out', out], env: {}, io: t.io, now: () => NOW });
    expect([done.code, done.refused]).toEqual([2, 'a dry run needs --records, a folder of made-up records']);
  });

  it('SEVERAL FOLDERS PASTED AT ONCE are read as several: no line of a paste is lost', async () => {
    const [a, b] = twoSittings();
    // one paste answers the first question with two folders and the empty line that ends the list
    const t = terminalBy([['records folder 1: ', `${a}\n${b}\n\n`], ['Symbols to mark', '\n'], ['This is the one pass', `${GO_WORD}\n`]]);
    const { done, model, screen } = await run(t);
    expect(done).toMatchObject({ code: 0, rows: 16 });
    expect(t.asked.slice(0, 3)).toEqual(['records folder 1: ', 'records folder 2: ', 'records folder 3: ']);
    expect(model.calls).toHaveLength(12);
    expect(screen).toContain('Folders 2; records 16; forms that get plain lines 12; files not read as a record 4.');
    expect(screen).not.toContain('Lines typed before this question was shown');
  });

  it('A GO TYPED AHEAD OF ITS QUESTION IS NOT THE GO: it is thrown away, the screen says so, and the question is asked', async () => {
    const [a] = twoSittings();
    // the answer to the symbols question is pasted with the go on the line after it
    const t = terminalBy([['records folder 1: ', `${a}\n\n`], ['Symbols to mark', `\n${GO_WORD}\n`], ['This is the one pass', 'no\n']]);
    const { done, model, screen } = await run(t);
    expect([done.code, done.refused]).toEqual([2, 'the go was not typed: no call was made and no file was written']);
    expect(model.calls).toHaveLength(0);
    expect(screen).toContain('Lines typed before this question was shown, and not read: 1.');
    expect(readdirSync(out)).toEqual([]);
  });

  it('A GO TYPED WHILE THE RECORDS WERE BEING READ IS NOT THE GO EITHER: it had not arrived when the question was reached, the tool waits for it, and throws it away', async () => {
    const [a] = twoSittings();
    const t = terminalBy([['records folder 1: ', `${a}\n\n`], ['Symbols to mark', '\n'], ['This is the one pass', 'no\n']]);
    // the go is typed a turn of the loop after the folder is read: after the symbols were answered, before the go question is shown
    let typedDuringTheRead = 0;
    const fs = { ...nodeFs, readdirSync: (...args) => { typedDuringTheRead += 1; if (typedDuringTheRead === 1) setImmediate(() => t.input.write(`${GO_WORD}\n`)); return nodeFs.readdirSync(...args); } };
    const { done, model, screen } = await run(t, { fs });
    expect(typedDuringTheRead).toBe(1);
    expect([done.code, done.refused]).toEqual([2, 'the go was not typed: no call was made and no file was written']);
    expect(model.calls).toHaveLength(0);
    expect(screen).toContain('Lines typed before this question was shown, and not read: 1.');
    expect(screen.indexOf('Lines typed before this question was shown, and not read: 1.')).toBeLessThan(screen.indexOf('This is the one pass'));
    expect(readdirSync(out)).toEqual([]);
  });

  it('the wait before lines typed ahead are thrown away: 400 milliseconds in a real run, taken before the setting\'s question and before each of the two questions that follow a read or a paste', () => {
    expect(TYPED_AHEAD_SETTLE_MS).toBe(400);
    const code = readFileSync(path.join(HERE, 'heldOutPass.js'), 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
    expect(code).toContain('settle = () => new Promise((resolve) => { setTimeout(resolve, TYPED_AHEAD_SETTLE_MS); })');
    expect(code).toContain('const dropTypedAhead = async () => {\n    await settle();\n    const { lines, begun } = reader.drop();');
    // each use is awaited: an unawaited one would throw the lines away after the question was already asked
    expect(code.match(/dropTypedAhead\(\)/g)).toHaveLength(3);
    expect(code.match(/await dropTypedAhead\(\);/g)).toHaveLength(3);
  });

  it('A GO BEGUN AHEAD OF ITS QUESTION AND NOT ENDED IS NOT THE GO: it is thrown away, so one Enter after the question sends nothing (the third review)', async () => {
    const [a] = twoSittings();
    // --marked is given, so no symbols question stands between the folders and the go: one paste ends the list of
    // folders and leaves the go on a line with no end
    const paste = `${a}\n\n${GO_WORD}`;
    const argv = ['--out', out, '--marked', ''];
    const t = terminalBy([['records folder 1: ', paste], ['This is the one pass', '\n']]);
    const { done, model } = await run(t, { argv });
    expect([done.code, done.refused]).toEqual([2, 'the go was not typed: no call was made and no file was written']);
    expect(model.calls).toHaveLength(0);
    expect(readdirSync(out)).toEqual([]);
    // and the go typed whole AFTER the question is the go: the line begun before it is no part of the answer
    const again = terminalBy([['records folder 1: ', paste], ['This is the one pass', `${GO_WORD}\n`]]);
    const second = await run(again, { argv });
    expect(second.done).toMatchObject({ code: 0, rows: 8 });
    expect(second.model.calls).toHaveLength(6);
  });

  // the two rows below pin the kind of terminal the reader takes itself to be at, and count the readers it opens
  let opened = null;
  afterEach(() => { opened?.mockRestore(); opened = null; vi.unstubAllEnvs(); });
  const atATerminal = (pairs) => { const t = terminalBy(pairs); t.io.output.isTTY = true; return t; };

  it('THE SAME AT A TERMINAL THAT EDITS ITS LINE, as the founder\'s does: the line begun is cleared, and the screen says so', async () => {
    vi.stubEnv('TERM', 'xterm-256color');
    opened = vi.spyOn(readline, 'createInterface');
    const [a] = twoSittings();
    const paste = `${a}\n\n${GO_WORD}`;
    const argv = ['--out', out, '--marked', ''];
    const t = atATerminal([['records folder 1: ', paste], ['This is the one pass', '\n']]);
    const { done, model, screen } = await run(t, { argv });
    // the two keys cleared the line: the one reader stayed
    expect(opened).toHaveBeenCalledTimes(1);
    expect([done.code, done.refused]).toEqual([2, 'the go was not typed: no call was made and no file was written']);
    expect(model.calls).toHaveLength(0);
    expect(screen).toContain('A line begun before this question was shown, and not ended, was thrown away.');
    expect(screen.indexOf('A line begun before this question was shown')).toBeLessThan(screen.indexOf('This is the one pass'));
    // the question is shown with nothing after it
    expect(t.asked.at(-1)).toBe(`This is the one pass over the held-out side. Type ${GO_WORD} to make the calls, anything else to stop: `);
    expect(readdirSync(out)).toEqual([]);
    // nothing begun: nothing is said of it, and the go typed after the question is the go
    const plain = atATerminal([['records folder 1: ', `${a}\n\n`], ['This is the one pass', `${GO_WORD}\n`]]);
    const second = await run(plain, { argv });
    expect(second.done).toMatchObject({ code: 0, rows: 8 });
    expect(second.screen).not.toContain('A line begun before this question was shown');
  });

  it('AT A TERMINAL WHERE THE TWO CLEARING KEYS LEAVE THE LINE IN PLACE the line begun is thrown away all the same: the reader that holds it is closed and a new one opened (the fourth review)', async () => {
    vi.stubEnv('TERM', 'xterm-256color');
    // a terminal's reader whose keys do nothing: the line it holds stays where it is
    const real = readline.createInterface;
    opened = vi.spyOn(readline, 'createInterface').mockImplementation((...args) => { const rl = real(...args); rl.write = () => {}; return rl; });
    const [a] = twoSittings();
    const paste = `${a}\n\n${GO_WORD}`;
    const argv = ['--out', out, '--marked', ''];
    const t = atATerminal([['records folder 1: ', paste], ['This is the one pass', '\n']]);
    const { done, model, screen } = await run(t, { argv });
    expect([done.code, done.refused]).toEqual([2, 'the go was not typed: no call was made and no file was written']);
    expect(model.calls).toHaveLength(0);
    expect(screen).toContain('A line begun before this question was shown, and not ended, was thrown away.');
    // the reader that held the line was closed and a second one opened: one Enter after the question sends nothing
    expect(opened).toHaveBeenCalledTimes(2);
    expect(readdirSync(out)).toEqual([]);
    // and the go typed whole after the question is the go
    const again = atATerminal([['records folder 1: ', paste], ['This is the one pass', `${GO_WORD}\n`]]);
    const second = await run(again, { argv });
    expect(second.done).toMatchObject({ code: 0, rows: 8 });
  });

  it('lines pasted past the list of folders are not taken as the symbols: thrown away, and the question is asked', async () => {
    const [a] = twoSittings();
    const t = terminalBy([['records folder 1: ', `${a}\n\nQQZA\n${GO_WORD}\n`], ['Symbols to mark', '\n'], ['This is the one pass', 'no\n']]);
    const { done, model, screen } = await run(t);
    expect(done.refused).toBe('the go was not typed: no call was made and no file was written');
    expect(model.calls).toHaveLength(0);
    expect(screen).toContain('Lines typed before this question was shown, and not read: 2.');
    expect(screen).toContain('Symbols to mark: 0; typed but not read as a symbol: 0; forms of a marked symbol: 0.');
  });

  it.each([
    ['at the first folder', []],
    ['at the symbols', [['records folder 1: ', 'FOLDER\n\n']]],
    ['at the go', [['records folder 1: ', 'FOLDER\n\n'], ['Symbols to mark', '\n']]],
  ])('THE TERMINAL IS CLOSED while the tool waits %s: refused, and no call is made', async (_where, pairs) => {
    const [a] = twoSittings();
    const closes = (input) => input.end();
    const next = ['records folder 1: ', 'Symbols to mark', 'This is the one pass'][pairs.length];
    const t = terminalBy([...pairs.map(([opens, typed]) => [opens, typed.replace('FOLDER', a)]), [next, closes]]);
    const { done, model } = await run(t);
    expect(done.code).toBe(2);
    expect(done.refused).toBe(pairs.length === 2 ? 'the go was not typed: no call was made and no file was written' : 'the terminal was closed before the go: no call was made and no file was written');
    expect(model.calls).toHaveLength(0);
    expect(readdirSync(out)).toEqual([]);
  });

  it('symbols typed in quote marks are taken; what is no symbol is counted, and the screen says both before the go', async () => {
    expect([...symbolsOf('"QQZA","ZNTB"').marked]).toEqual(['QQZA', 'ZNTB']);
    const mixed = symbolsOf('"QQZA", \'zntb\'; `brk.b` 12AB toolongsymbol1 Q!');
    expect([[...mixed.marked], mixed.notRead]).toEqual([['QQZA', 'ZNTB', 'BRK.B'], 3]);
    expect([symbolsOf(null).marked.size, symbolsOf('').notRead, symbolsOf(' , ; ').notRead]).toEqual([0, 0, 0]);
    const [a] = twoSittings();
    const { screen } = await run(terminal([a, '', '"QQZA", 12AB', 'no']));
    expect(screen).toContain('Symbols to mark: 1; typed but not read as a symbol: 1; forms of a marked symbol: 1.');
  });
});

describe('WHAT THE CALLS AND THE COUNTS ARE HELD TO (the review of 28 Dec 2026)', () => {
  const formsOf = () => readRecords(sittingAt(root, 'made-up-sitting')).forms;

  it('--cap REACHES THE CALLS: under a smaller typed cap the pass stops where that cap says, not where $2 would', async () => {
    const model = standIn(cutOff);
    const t = terminal([sittingAt(root, 'made-up-sitting'), '', '', GO_WORD]);
    const done = await main({ argv: ['--out', out, '--cap', '0.06'], env: KEY, io: t.io, now: () => NOW, turn: model.turn });
    expect(done).toMatchObject({ code: 0, stoppedAtCap: true, spentUsd: 0.05599 });
    expect(model.calls).toHaveLength(2);
    const counts = readFileSync(path.join(out, COUNTS_NAME), 'utf8');
    expect(counts).toContain('- the cap: $0.060000; the most one call can cost: $0.027995; counted against the cap: $0.055990; stopped at the cap: YES, the forms left were not run');
    // FORMS THE CAP NEVER RAN ARE NO REFUSALS: the two forms that ran lost both lines to the cut-off (four refusals), and the four that did not run add none
    expect(counts).toContain('- forms the cap never ran, by kind (they are in none of the counts of calls, lines, numbers and rows below): figure 1; news 2; price 1');
    expect(counts).toContain('Refusals in total, by reason, the test and the question together: abbreviation 0; missing 4; no_event 0; number 0;');
    expect(counts).toContain('- what the Plans tab\'s row and the guide\'s sheet would show: today\'s line (no plain line) 2\n');
    expect(readFileSync(path.join(out, PRINT_NAME), 'utf8')).toContain('## Refusals in total, by reason\n\n- missing: 4\n');
  });

  it('forms the cap never ran are counted apart, in the kinds and in nothing else', async () => {
    const { rows } = await passOver({ forms: formsOf(), capUsd: 0.031, turn: standIn(good).turn, now: () => NOW });
    const c = countsOf(rows);
    expect(c.notRun).toEqual({ no_plain_input: 1, not_complete: 1, [CAP_REACHED]: 4 });
    expect(c.capStoppedByKind).toEqual({ news: 2, price: 1, figure: 1 });
    expect(c.byKind).toEqual({ figure: 2, date: 1, news: 2, price: 1 });
    expect([c.calls, c.noCall, c.test, c.question, c.testBy]).toEqual([2, {}, { shown: 2 }, { shown: 2 }, { model: 2 }]);
    expect(c.rowShows).toEqual({ 'the plain clause, under "What could go wrong" (it leaves a number or a day out)': 2 });
    expect(Object.values(refusalsOf(rows)).every((n) => n === 0)).toBe(true);
  });

  it('AN OFFERED DIRECTION\'S ID, kept on the stored session, reaches the call: the route word is the one the app would send', async () => {
    const folder = path.join(root, 'offered-sitting', 'run-1', 'records');
    mkdirSync(folder, { recursive: true });
    const form = formOf({ kind: 'news', route: 'idea' });
    writeFileSync(path.join(folder, 'zo01-r1.json'), JSON.stringify(recordOf('zo-01', 1, form, { offerId: 'a-made-up-offer XYZZY-OFFER' })));
    writeFileSync(path.join(folder, 'zo02-r1.json'), JSON.stringify(recordOf('zo-02', 1, form)));
    const read = readRecords(folder);
    expect(read.forms.map((f) => f.offerId)).toEqual(['a-made-up-offer XYZZY-OFFER', null]);
    const model = standIn(good);
    const { rows } = await passOver({ forms: read.forms, capUsd: 2, turn: model.turn, now: () => NOW });
    // the same typed sentence: with the offer's id the plan came from an area, without it from the player's own idea
    expect(model.calls.map((c) => /^Where the plan came from: (\w+)$/m.exec(c.user)[1])).toEqual(['area', 'idea']);
    expect(rows.map((r) => r.record.route)).toEqual(['area', 'idea']);
    expect(model.calls[0].user).toBe(plainRequestOf({ tests: true, ...requestPartsOf(plainInputOf(form, { offerId: 'a-made-up-offer XYZZY-OFFER' })) }).user);
    // the id itself is never sent
    expect(`${model.calls[0].system}\n${model.calls[0].user}`).not.toContain('XYZZY');
  });

  it('A MARKED SYMBOL\'S FORM IS MARKED AND COUNTED APART even when it gets no plain lines', async () => {
    const open = { ...formOf({ kind: 'news', over: { choice: { symbol: 'QQZA', name: 'Quillfeather Lanterns', by: 'player', fromContext: false } } }), state: 'open' };
    const folder = sittingAt(root, 'made-up-sitting-with-an-open-marked-form', { extra: [['zc09-r1.json', recordOf('zc-09', 1, open)]] });
    const { rows } = await passOver({ forms: readRecords(folder).forms, capUsd: 2, marked: new Set(['QQZA']), turn: standIn(good).turn, now: () => NOW });
    expect(rows.filter((r) => r.marked).map((r) => [r.caseId, r.notRun])).toEqual([['zc-04', null], ['zc-09', 'not_complete']]);
    // a form with no company at all is no marked symbol's
    expect((await passOver({ forms: [{ sitting: 's', caseId: 'c', run: 1, state: 'none', form: null, offerId: null }], capUsd: 2, marked: new Set(['QQZA', '']), now: () => NOW })).rows[0].marked).toBe(false);
    const t = terminal([], { isTTY: false });
    await main({ argv: ['--dry-run', '--records', folder, '--out', out, '--marked', 'QQZA'], env: {}, io: t.io, now: () => NOW });
    expect(readFileSync(path.join(out, `${DRY_PREFIX}${PRINT_NAME}`), 'utf8')).toContain('case zc-09 · run 1 · MARKED\n\n- no plain lines for this form: its stored form is not complete (state: open)');
    const [, unmarked, marked] = readFileSync(path.join(out, `${DRY_PREFIX}${COUNTS_NAME}`), 'utf8').split(/^### /m).slice(1);
    expect(marked).toContain('- records read: 2; by the form\'s state: complete 1; open 1');
    expect(unmarked).toContain('- records read: 7; by the form\'s state: complete 6; open 1');
  });

  it('A NUMBER IN THE COMPANY\'S OWN NAME IS NO NUMBER OF THE LINE: the count of shown lines that hold one reads each line with the name out', async () => {
    const choice = { symbol: 'ZSXS', name: 'Zentrobe 66 Sheds, Inc.', by: 'player', fromContext: false };
    const base = formOf({ kind: 'news' });
    const form = {
      ...base, choice, candidates: [{ symbol: 'ZSXS', name: choice.name, reason: 'a made-up reason' }],
      fields: {
        ...base.fields,
        wrongIf: { state: 'filled', check: 'news', text: 'Zentrobe 66 Sheds stops selling sheds to builders.', value: null },
        question: { state: 'filled', text: 'Does Zentrobe 66 Sheds still sell sheds to builders?' },
      },
    };
    const model = standIn((asked) => ({ ...good(asked), output: { plainTest: 'Zentrobe 66 Sheds sells fewer kettles', plainQuestion: 'Does Zentrobe 66 Sheds still light its lanterns?', end: PLAIN_END } }));
    const { rows } = await passOver({ forms: [{ sitting: 'made-up/run-1', caseId: 'zn-01', run: 1, state: 'complete', form, offerId: null }], capUsd: 2, turn: model.turn, now: () => NOW });
    expect([rows[0].record.test.shown, rows[0].record.question.shown]).toEqual(['Zentrobe 66 Sheds sells fewer kettles', 'Does Zentrobe 66 Sheds still light its lanterns?']);
    const c = countsOf(rows);
    expect([c.testHoldsNumber, c.questionHoldsNumber]).toEqual([{ 'news: holds none': 1 }, { 'news: holds none': 1 }]);
    // a number beside the name is still one
    const own ={ ...form, fields: { ...form.fields, wrongIf: { state: 'filled', check: 'figure', text: 'Zentrobe 66 Sheds sells fewer than 66 sheds.', value: { figure: '66 sheds' } } } };
    const kept = standIn((asked) => ({ ...good(asked), output: { plainTest: 'Zentrobe 66 Sheds sells fewer than 66 kettles', plainQuestion: 'Does Zentrobe 66 Sheds still light its lanterns?', end: PLAIN_END } }));
    const second = await passOver({ forms: [{ sitting: 'made-up/run-1', caseId: 'zn-02', run: 1, state: 'complete', form: own, offerId: null }], capUsd: 2, turn: kept.turn, now: () => NOW });
    expect(kept.calls).toHaveLength(1);
    expect(second.rows[0].record.test.shown).toBe('Zentrobe 66 Sheds sells fewer than 66 kettles');
    expect(countsOf(second.rows).testHoldsNumber).toEqual({ 'figure: holds a number or a day': 1 });
  });

  it('THE PINS COVER THE RULE FILES: one short hash over their text, the same on every machine, moved by a change to any one of them', () => {
    expect(RULE_FILES).toEqual(['call.js', 'checks.js', 'lines.js', 'moneyCodes.js', 'numbers.js', 'prompt.js', 'readings.js', 'tail.js', 'tradeWords.js', 'view.js']);
    for (const name of RULE_FILES) expect(existsSync(path.join(REPO_ROOT, 'api', '_utils', 'plainLines', name)), name).toBe(true);
    expect(pinsOf().rules).toMatch(/^[0-9a-f]{12}$/);
    expect(pinsOf().rules).toBe(rulesHashOf());
    const texts = Object.fromEntries(RULE_FILES.map((name) => [name, `// ${name}\nexport const a = 1;\n`]));
    const fsOf = (over = {}) => ({ readFileSync: (file) => ({ ...texts, ...over })[path.basename(file)] });
    const base = rulesHashOf(fsOf());
    for (const name of RULE_FILES) expect(rulesHashOf(fsOf({ [name]: `${texts[name]} ` })), name).not.toBe(base);
    // line ends are made the same: a checkout with other line ends gives the same hash
    expect(rulesHashOf(fsOf(Object.fromEntries(RULE_FILES.map((name) => [name, texts[name].replace(/\n/g, '\r\n')]))))).toBe(base);
    // one file's text under another file's name is another hash
    expect(rulesHashOf(fsOf({ 'call.js': texts['checks.js'], 'checks.js': texts['call.js'] }))).not.toBe(base);
  });

  it('THE PINS ALSO COVER WHAT THE RULE FILES LOAD FROM OUTSIDE THEIR FOLDER: the list is read here from their own import lines, and one short hash covers those files', () => {
    // EVERY FORM A LOAD CAN BE WRITTEN IN (the third review): `from` and a name between either kind of quote marks, on
    // the same line or the next, with or without a comment after it; and a bare `import '...'`. The whole text is
    // read, comments too: a name seen where there is no load only makes this row stricter
    // between the word and the name there may be white space and comments of either kind (the fourth review)
    const GAP = String.raw`(?:\s|\/\*[\s\S]*?\*\/|\/\/[^\n]*\n)*`;
    const loadsNamedIn = (src) => [...src.matchAll(new RegExp(String.raw`\bfrom${GAP}(['"])([^'"\n]+)\1`, 'g')), ...src.matchAll(new RegExp(String.raw`\bimport${GAP}(['"])([^'"\n]+)\1`, 'g'))].map((m) => m[2]);
    // a load that is CALLED (import(...) or require(...)), with or without a gap before its bracket: a rule file has none
    const CALLED = new RegExp(String.raw`\b(?:import|require)${GAP}\(`);
    expect([
      'import { a } from \'../made-up.js\'; // with a comment after it',
      'import { a } from "../made-up.js";',
      'import \'../made-up.js\';',
      'import {\n  a,\n} from\n  \'../made-up.js\';',
      'export * from \'../made-up.js\'',
      'export { a } from \'../made-up.js\' /* a comment */;',
      'import { a } from /* why */ \'../made-up.js\';',
      'import { a } from // why\n  \'../made-up.js\';',
      'import /* why */ \'../made-up.js\';',
    ].map(loadsNamedIn)).toEqual(Array(9).fill(['../made-up.js']));
    expect(['await import(\'../made-up.js\')', 'await import (\'../made-up.js\')', 'await import /* why */ (\'../made-up.js\')', 'require (\'../made-up.js\')', 'require(name)'].filter((s) => !CALLED.test(s))).toEqual([]);
    expect(['import { a } from \'../made-up.js\';', 'const important = (a) => a;', 'reimport(a)'].filter((s) => CALLED.test(s))).toEqual([]);
    expect(loadsNamedIn('const from = 1;\nexport const a = from;\n')).toEqual([]);
    // THE CHECK FOR A CALLED LOAD READS THE CODE ALONE, BY THE PARSER'S TOKENS (the fifth review): a line that begins
    // with a comment is read like any other, and the words "import(" in a comment or in a text are no load
    const calledLoadIn = (src) => CALLED.test(codeAloneOf(src));
    const within = (line) => `export const a = 1;\n${line}\nexport const b = 2;\n`;
    expect(['/* a note */ const more = import(name);', '/* a note */ const more = require(name);', 'const more = import /* why */ (name);', 'const more = require // why\n  (name);'].filter((line) => !calledLoadIn(within(line)))).toEqual([]);
    // a comment joined to the word on both sides hides nothing either: it leaves a space, not one long word (the sixth review)
    expect(['const more = await/* why */import/* */(name);', 'const more = await/**/import(name);', 'const more = [name/**/, require/**/(name)];', 'const more = name ||/**/require// why\n(name);'].filter((line) => !calledLoadIn(within(line)))).toEqual([]);
    expect(['// never import(name) here', '/* nor require(name) */ export const c = 3;', 'export const words = \'import(name) and require(name)\';', 'export const more = `import(${1}) is words`;'].filter((line) => calledLoadIn(within(line)))).toEqual([]);
    const dir = path.join(REPO_ROOT, 'api', '_utils', 'plainLines');
    const outside = new Set();
    let loads = 0;
    for (const name of RULE_FILES) {
      const src = readFileSync(path.join(dir, name), 'utf8');
      // a rule file loads by `import ... from` alone: no computed import and no require, which this row could not read
      expect(calledLoadIn(src), name).toBe(false);
      for (const spec of loadsNamedIn(src)) {
        loads += 1;
        if (spec.startsWith('node:')) continue;
        // every other load is a file by its path: no package of its own
        expect(spec.startsWith('.'), `${name} loads ${spec}`).toBe(true);
        const file = path.resolve(dir, spec);
        if (path.dirname(file) === dir) expect(RULE_FILES, `${name} loads ${spec}`).toContain(path.basename(file));
        else outside.add(path.relative(REPO_ROOT, file).split(path.sep).join('/'));
      }
    }
    // counted exactly: a load this row stopped reading would move the number
    expect(loads).toBe(27);
    expect([...outside].sort()).toEqual([...RULE_LOADS]);
    expect(RULE_LOADS).toHaveLength(8);
    for (const name of RULE_LOADS) expect(existsSync(path.join(REPO_ROOT, ...name.split('/'))), name).toBe(true);
    // the hash: its own, the same on every machine, moved by a change to any one of the files
    expect(pinsOf().loads).toMatch(/^[0-9a-f]{12}$/);
    expect(pinsOf().loads).toBe(loadsHashOf());
    expect(pinsOf().loads).not.toBe(pinsOf().rules);
    const made = path.resolve('/made-up-root');
    const texts = Object.fromEntries(RULE_LOADS.map((name) => [name, `// ${name}\nexport const a = 1;\n`]));
    const fsOf = (over = {}) => ({ readFileSync: (file) => ({ ...texts, ...over })[path.relative(made, file).split(path.sep).join('/')] });
    const base = loadsHashOf(fsOf(), made);
    expect(base).toMatch(/^[0-9a-f]{12}$/);
    for (const name of RULE_LOADS) expect(loadsHashOf(fsOf({ [name]: `${texts[name]} ` }), made), name).not.toBe(base);
    expect(loadsHashOf(fsOf(Object.fromEntries(RULE_LOADS.map((name) => [name, texts[name].replace(/\n/g, '\r\n')]))), made)).toBe(base);
    const [first, second] = RULE_LOADS;
    expect(loadsHashOf(fsOf({ [first]: texts[second], [second]: texts[first] }), made)).not.toBe(base);
  });

  it('both files say the two hashes in their head, and what no hash pins', async () => {
    const t = terminal([], { isTTY: false });
    await main({ argv: ['--dry-run', '--records', sittingAt(root, 'made-up-sitting'), '--out', out], env: {}, io: t.io, now: () => NOW });
    const line = `- the 10 rule files (call.js, checks.js, lines.js, moneyCodes.js, numbers.js, prompt.js, readings.js, tail.js, tradeWords.js, view.js), by one short hash over their text: ${pinsOf().rules}\n`;
    const loaded = `- the 8 files those load from outside their folder (${RULE_LOADS.join(', ')}), by one short hash over their text: ${pinsOf().loads}. What these load in turn (the stock lists' data among it) is pinned by no hash: the commit the pass ran on is its pin\n`;
    for (const name of [PRINT_NAME, COUNTS_NAME]) {
      expect(readFileSync(path.join(out, `${DRY_PREFIX}${name}`), 'utf8')).toContain(line);
      expect(readFileSync(path.join(out, `${DRY_PREFIX}${name}`), 'utf8')).toContain(loaded);
    }
  });
});

describe('THE SETTING IS TYPED: BOTH LINES, OR THE QUESTION ALONE (the build page of 29 Dec 2026, section 6)', () => {
  const folderOf = () => sittingAt(root, 'made-up-sitting');
  const QUESTION = 'Which lines does this pass write? Type both (the plain test and the plain question) or question (the plain question alone): ';
  const NOT_A_SETTING = 'the setting must be typed as both (the plain test and the plain question) or question (the plain question alone)';
  const SAID = {
    both: 'he setting of this pass, as it was typed: both (both lines, the plain test and the plain question); the app\'s own switch is not read',
    question: 'he setting of this pass, as it was typed: question (the plain question alone: no plain test is asked for, and code writes none); the app\'s own switch is not read',
  };
  const other = { both: 'question', question: 'both' };
  /** The tool as the founder starts it: with nothing said for them about the setting. */
  const start = async ({ argv = [], answers = [], isTTY = true, answerOf = good, at = out } = {}) => {
    const model = standIn(answerOf);
    const t = terminal(answers, { isTTY });
    const done = await bareMain({ argv: ['--out', at, ...argv], env: KEY, io: t.io, now: () => NOW, turn: model.turn });
    return { done, model, screen: t.screen(), asked: t.asked, left: t.left };
  };
  const pagesIn = (folder, dry = '') => [PRINT_NAME, COUNTS_NAME].map((name) => readFileSync(path.join(folder, `${dry}${name}`), 'utf8'));

  it('the two settings, and what is read as one: the word alone, in any case, with quote marks around it or none', () => {
    expect(Object.keys(SETTINGS)).toEqual(['both', 'question']);
    expect(['both', ' Both ', 'BOTH', '"both"', '`both`', 'question', 'Question', '\'question\''].map(settingOf)).toEqual(['both', 'both', 'both', 'both', 'both', 'question', 'question', 'question']);
    // the app's own third word, a true or false, a word near one of the two, and nothing at all are no setting
    expect([null, undefined, '', '   ', 'off', 'on', 'true', true, 'both lines', 'questions', 'both, question', 'test', 'constructor', 'toString'].map(settingOf)).toEqual(Array(14).fill(null));
  });

  it.each(['both', 'question'])('TYPED AT THE STOP, %s: the first thing the tool asks. Which one ran is on the screen before the go, and in both files', async (setting) => {
    const { done, asked, left, screen } = await start({ answers: [setting, folderOf(), '', '', GO_WORD] });
    expect([done.code, left]).toEqual([0, []]);
    expect([asked[0], asked.length]).toEqual([QUESTION, 5]);
    const before = screen.slice(0, screen.indexOf('This is the one pass'));
    expect(before).toContain(`T${SAID[setting]}.\n`);
    for (const page of pagesIn(out)) expect(page).toContain(`\n- t${SAID[setting]}\n`);
    for (const said of [screen, ...pagesIn(out)]) expect(said).not.toContain(SAID[other[setting]]);
  });

  it.each(['both', 'question'])('TYPED AS AN ARGUMENT, %s: the question is not asked, and the same is said in the same places; a dry run says it too', async (setting) => {
    const { done, asked, screen } = await start({ argv: ['--setting', setting], answers: [folderOf(), '', '', GO_WORD] });
    expect([done.code, asked.length, asked.some((q) => q.startsWith('Which lines'))]).toEqual([0, 4, false]);
    expect(screen.slice(0, screen.indexOf('This is the one pass'))).toContain(`T${SAID[setting]}.\n`);
    for (const page of pagesIn(out)) expect(page).toContain(`\n- t${SAID[setting]}\n`);
    const dryOut = tempDir('dry-setting');
    const dry = await start({ argv: ['--dry-run', '--records', folderOf(), '--setting', setting], isTTY: false, at: dryOut });
    expect([dry.done.code, dry.asked, dry.model.calls.length]).toEqual([0, [], 0]);
    expect(dry.screen).toContain(`T${SAID[setting]}.\n`);
    for (const page of pagesIn(dryOut, DRY_PREFIX)) expect(page).toContain(`\n- t${SAID[setting]}\n`);
  });

  it.each(['', '   ', 'off', 'on', 'true', 'both lines', 'questions'])('"%s" IS NO SETTING: refused at the stop and as an argument, before a folder is asked for. No call, no file', async (typed) => {
    // more answers wait: were the refusal skipped, the run would go on to the folders and this row is red
    const atTheStop = await start({ answers: [typed, folderOf(), '', '', GO_WORD] });
    expect([atTheStop.done.code, atTheStop.done.refused, atTheStop.asked, atTheStop.model.calls.length]).toEqual([2, NOT_A_SETTING, [QUESTION], 0]);
    const asArgument = await start({ argv: ['--setting', typed], answers: [folderOf(), '', '', GO_WORD] });
    expect([asArgument.done.code, asArgument.done.refused, asArgument.asked, asArgument.model.calls.length]).toEqual([2, NOT_A_SETTING, [], 0]);
    const dry = await start({ argv: ['--dry-run', '--records', folderOf(), '--setting', typed], isTTY: false });
    expect([dry.done.code, dry.done.refused]).toEqual([2, NOT_A_SETTING]);
    expect(readdirSync(out)).toEqual([]);
  });

  it('it has NO DEFAULT: --setting with nothing after it is refused, a dry run without it is refused, and a terminal closed at the question ends the run', async () => {
    expect((await start({ argv: ['--setting'], answers: [folderOf(), '', '', GO_WORD] })).done).toEqual({ code: 2, refused: NOT_A_SETTING });
    const dry = await start({ argv: ['--dry-run', '--records', folderOf()], isTTY: false });
    expect(dry.done).toEqual({ code: 2, refused: `a dry run needs --setting: ${NOT_A_SETTING}` });
    const t = terminalBy([['Which lines', (input) => input.end()]]);
    const model = standIn(good);
    const closed = await bareMain({ argv: ['--out', out], env: KEY, io: t.io, now: () => NOW, turn: model.turn });
    expect([closed.code, closed.refused, model.calls.length]).toEqual([2, 'the terminal was closed before the go: no call was made and no file was written', 0]);
    expect(readdirSync(out)).toEqual([]);
    // how it is typed is said wherever the tool says how it is used
    expect(USAGE.match(/--setting <both or question>/g)).toHaveLength(2);
    expect(dry.screen).toContain(USAGE);
  });

  it('A WORD TYPED BEFORE THE QUESTION WAS SHOWN IS NOT THE SETTING: it is thrown away, the screen says so, and the answer typed after it is taken', async () => {
    const t = terminalBy([['Which lines', 'question\n'], ['records folder 1: ', `${folderOf()}\n\n`], ['Symbols to mark', '\n'], ['This is the one pass', `${GO_WORD}\n`]]);
    t.input.write('both\n');
    const model = standIn(good);
    const done = await bareMain({ argv: ['--out', out], env: KEY, io: t.io, now: () => NOW, turn: model.turn });
    expect(done.code).toBe(0);
    expect(t.screen().indexOf('Lines typed before this question was shown, and not read: 1.')).toBeLessThan(t.screen().indexOf('Which lines does this pass write?'));
    expect(t.screen()).toContain(`T${SAID.question}.\n`);
    expect(model.calls.every((c) => c.system === PLAIN_SYSTEM_QUESTION)).toBe(true);
  });

  it('THE PASS ITSELF TAKES NO OTHER WORD: with no setting, or one it does not know, it stops before any call', async () => {
    const forms = readRecords(folderOf()).forms;
    for (const setting of [undefined, null, 'off', 'BOTH', true, 'constructor']) {
      const model = standIn(good);
      await expect(passOverOf({ forms, capUsd: 2, setting, turn: model.turn, now: () => NOW }), String(setting)).rejects.toThrow('a pass needs its setting, both or question');
      expect(model.calls).toHaveLength(0);
    }
  });

  it('WITH question EACH CALL IS THE ONE THE APP MAKES UNDER THAT SETTING: the question alone, for every kind of test. No stored test is sent, and no plain test is in either file', async () => {
    const folder = folderOf();
    const { model } = await start({ argv: ['--setting', 'question'], answers: [folder, '', '', GO_WORD] });
    const forms = readRecords(folder).forms.filter((f) => f.state === 'complete' && plainInputOf(f.form) !== null);
    expect(model.calls).toHaveLength(forms.length);
    expect(new Set(forms.map((f) => f.form.fields.wrongIf.check))).toEqual(new Set(['figure', 'date', 'news', 'price']));
    forms.forEach((f, i) => {
      const input = plainInputOf(f.form);
      const request = plainRequestOf({ tests: false, company: input.company.short, route: input.route, test: input.test, question: input.question.text });
      const asked = model.calls[i];
      expect([asked.kind, asked.system, asked.user, asked.schema, asked.maxOutputTokens, asked.deadlineAt]).toEqual(['step', PLAIN_SYSTEM_QUESTION, request.user, PLAIN_SCHEMA_QUESTION, PLAIN_OUTPUT_TOKENS, NOW]);
      expect(asked.user).not.toContain(input.test.text);
    });
    const [print, counts] = pagesIn(out);
    const blocks = print.split(/^## \d+\. /m).slice(1, 9).filter((b) => b.includes('- the call: '));
    expect(blocks).toHaveLength(6);
    for (const block of blocks) {
      expect(block).toContain('- the plain test, NOT ASKED FOR (this pass is over the plain question alone: the model is not asked for a plain test, and code writes none):\n  - as written: (none)\n  - a tail dropped before the checks: no\n  - refused: YES, missing (question_alone)\n  - shown: (nothing: today\'s words stay)');
      expect(block).toContain('- the Plans tab\'s row and the guide\'s sheet would show: today\'s line (no plain line)\n');
      expect(block).toContain('  - shown: Does the lantern still burn through the night?');
    }
    // code's own line for a price test is not there either
    for (const never of ['written by CODE', 'stock falls 20% from its']) expect(print).not.toContain(never);
    const [all] = counts.split(/^### /m).slice(1);
    expect(all).toContain('- the plain test, whose line it is to write (a line that was not kept or not built is counted here too: the next line says how each one ended): nobody (the question alone) 6\n- the plain test: missing (question_alone) 6\n');
    expect(all).toContain('- the plain test, code\'s lines alone (tests of kind price): none\n- the plain test, the model\'s lines alone (every other kind): none\n');
    expect(all).toContain('- the plain question: shown 6\n');
    expect(all).toContain('- what the Plans tab\'s row and the guide\'s sheet would show: today\'s line (no plain line) 6\n');
    // a plain test nobody was asked for is no refusal: every one of the ten is 0 here, and the label says of what
    expect(counts).toContain('Refusals in total, by reason, the plain question alone (no plain test was asked for): abbreviation 0; missing 0; no_event 0; number 0; other_company 0; shape 0; speaks_of_player 0; stale_time 0; too_long 0; trade_word 0\n');
    expect(print).toContain('## Refusals in total, by reason\n\n- missing: 0\n');
  });

  it('A FORM THE TOOL FAILS ON in a pass over the question alone: no plain test was asked for, for a test of any kind and in every ending', async () => {
    const failingAt = (nth) => { let reads = 0; return () => { reads += 1; if (reads === nth) throw new TypeError('a made-up failure'); return NOW; }; };
    const kinds = ['figure', 'date', 'news', 'price'];
    for (const kind of kinds) {
      const forms = [{ sitting: 'made-up/run-1', caseId: 'zq-01', run: 1, state: 'complete', form: formOf({ kind }), offerId: null }];
      const seen = new Set();
      for (let nth = 1; nth <= 4; nth += 1) {
        const { rows } = await passOver({ forms, capUsd: 2, setting: 'question', turn: standIn(good).turn, now: failingAt(nth) });
        if (rows[0].notRun !== TOOL_ERROR) continue;
        const block = formBlockOf(rows[0], 1).join('\n');
        seen.add(rows[0].paid?.how ?? 'no call');
        expect(block, `${kind}, read ${nth}`).toContain('- the plain test: not asked for (this pass is over the plain question alone)');
        expect(block, `${kind}, read ${nth}`).not.toMatch(/CODE's to write|the plain test, as the model wrote it/);
      }
      // before its call, once it was started, and after a whole answer had come
      expect([...seen].sort(), kind).toEqual(['answered', 'no call', 'unknown']);
    }
  });
});

describe('WHAT THE COUNTS PAGE COUNTS OF VERSION 2 OF THE WORDS (the build page of 29 Dec 2026, section 6)', () => {
  const clauseOf = (length) => { const line = `Zentrobe Sheds sells fewer sheds to ${'the small builders of old barns and '.repeat(5)}`.slice(0, length - 1); return `${line.replace(/ $/, 'x')}y`; };
  const newsForm = (over = {}) => {
    const base = formOf({ kind: 'news' });
    return { ...base, fields: { ...base.fields, wrongIf: { ...base.fields.wrongIf, ...over } } };
  };
  const priceForm = (text) => {
    const base = formOf({ kind: 'price' });
    return { ...base, fields: { ...base.fields, wrongIf: { ...base.fields.wrongIf, ...(text ? { text } : {}) } } };
  };
  const NIGHT = 'Does Zentrobe Sheds still light its lanterns?';
  // each: the form, what the model writes for the test, and for the question (left out: a line that passes)
  const FORMS = [
    ['code writes it', priceForm(), null],
    ['a price test whose words are about sales', priceForm('Zentrobe Sheds sells fewer sheds.'), null],
    ['90 characters', newsForm(), clauseOf(90)],
    ['91 characters', newsForm(), clauseOf(91)],
    ['a dropped tail is no part of the length', newsForm(), 'Zentrobe Sheds sells fewer sheds")'],
    ['the one word none', newsForm(), 'None.'],
    ['a stored test that only says when something is due', newsForm({ text: 'Zentrobe Sheds\'s new line is not expected before 2028.' }), 'Zentrobe Sheds has no new line'],
    ['one of two events', newsForm({ text: 'Zentrobe Sheds loses the Harrowgate contract, or closes its second yard.' }), 'Zentrobe Sheds loses its contract'],
    ['words that go stale, in both lines', newsForm(), 'Zentrobe Sheds sells fewer sheds this year', 'Does Zentrobe Sheds sell more sheds today?'],
    ['over the limit', newsForm(), clauseOf(121)],
  ];
  const passOf = async () => {
    let at = -1;
    const answers = FORMS.map(([, , plainTest, plainQuestion = NIGHT]) => ({ plainTest, plainQuestion }));
    const turn = async ({ schema }) => {
      at += 1;
      const { plainTest, plainQuestion } = answers[at];
      return { ok: true, usage, model: 'a-made-up-model', elapsedMs: 100, costUsd: 0.002, output: { ...(Object.hasOwn(schema.properties, 'plainTest') ? { plainTest } : {}), plainQuestion, end: PLAIN_END } };
    };
    const forms = FORMS.map(([, form], i) => ({ sitting: 'made-up/run-1', caseId: `zw-${String(i + 1).padStart(2, '0')}`, run: 1, state: 'complete', form, offerId: null }));
    return passOver({ forms, capUsd: 2, turn, now: () => NOW });
  };

  it('code\'s lines apart from the model\'s; the model\'s shown over 90 characters; the lengths it wrote; no_event by category; stale_time in each line', async () => {
    expect([clauseOf(90).length, clauseOf(91).length, clauseOf(121).length, LONG_TEST]).toEqual([90, 91, 121, 90]);
    const { rows } = await passOf();
    expect(rows.map((r) => [r.record.test.by, r.record.test.shown !== null, r.record.test.refused?.category ?? null])).toEqual([
      ['code', true, null], ['code', false, 'not_only_the_stock'], ['model', true, null], ['model', true, null], ['model', true, null],
      ['model', false, 'said_none'], ['model', false, 'only_when_due'], ['model', false, 'one_of_two'], ['model', false, 'moving_stretch'], ['model', false, 'over_120'],
    ]);
    const c = countsOf(rows);
    expect(c.codeTest).toEqual({ shown: 1, 'refused: no_event': 1 });
    expect(c.modelTest).toEqual({ shown: 3, 'refused: no_event': 3, 'refused: stale_time': 1, 'refused: too_long': 1 });
    // code's two and the model's eight are all the tests there are
    expect(c.test).toEqual({ shown: 4, 'refused: no_event': 4, 'refused: stale_time': 1, 'refused: too_long': 1 });
    // 91 is over 90 and 90 is not; code's own line is in neither number
    expect([c.modelShownLong, c.modelShown]).toEqual([1, 3]);
    // the word "none" is not a warning the model wrote; a refused line's length counts as much as a shown one's
    expect([...c.modelLengths].sort((a, b) => a - b)).toEqual(['Zentrobe Sheds has no new line'.length, 'Zentrobe Sheds sells fewer sheds'.length, 'Zentrobe Sheds loses its contract'.length, 'Zentrobe Sheds sells fewer sheds this year'.length, 90, 91, 121]);
    expect(c.modelSaidNone).toBe(1);
    expect([c.noEvent, c.noEventCategory]).toEqual([4, { not_only_the_stock: 1, said_none: 1, only_when_due: 1, one_of_two: 1 }]);
    expect([c.staleTest, c.staleQuestion]).toEqual([1, 1]);
    // whose question it is does not move them: the price forms' calls wrote a question only
    expect(c.question).toEqual({ shown: 9, 'refused: stale_time': 1 });
  });

  it('the page says each as a number and holds none of the lines', async () => {
    const { rows, spentUsd, stoppedAtCap } = await passOf();
    const page = countsPageOf({ rows, dry: true, at: '2026-12-30T15:00:00.000Z', folders: [{ files: 10, unreadable: 0 }], capUsd: 2, setting: 'both', markedSymbols: 0, spentUsd, stoppedAtCap });
    expect(page).toContain([
      '- the plain test, code\'s lines alone (tests of kind price): refused: no_event 1; shown 1',
      '- the plain test, the model\'s lines alone (every other kind): refused: no_event 3; refused: stale_time 1; refused: too_long 1; shown 3',
      '- shown plain tests the model wrote that are over 90 characters: 1, out of the 3 of the model\'s that are shown',
      '- the length, in characters, of the plain tests the model wrote, shown and refused, as the check measures it (its answer "none" is no such line and is not measured: 1): shortest 30; middle 42; longest 121; measured: 7',
      '- plain tests refused as no event (no_event): 4; by category: not_only_the_stock 1; one_of_two 1; only_when_due 1; said_none 1',
      '- lines refused for words of time that go stale (stale_time): plain tests 1; plain questions 1',
      '',
    ].join('\n'));
    for (const words of ['Zentrobe', 'Harrowgate', 'lantern', 'barns', 'new line']) expect(page).not.toContain(words);
    // with nothing to measure it says so and does not fail
    const none = countsPageOf({ rows: [], dry: true, at: 'x', folders: [], capUsd: 2, setting: 'both', markedSymbols: 0, spentUsd: 0, stoppedAtCap: false });
    expect(none).toContain('is not measured: 0): none; measured: 0\n');
  });
});

describe('AN OLDER SITTING: forms the form step stored on 11 Dec 2026 (the build page of 29 Dec 2026, section 6)', () => {
  /** A made-up record as the sittings of that day kept one: the session and its record stored, and the form once more at its end. */
  const recordThen = (caseId, run, form) => ({ caseId, run, runMode: 'live', mode: 'form', stored: { session: { sessionId: `s-${caseId}`, form, exchanges: [] }, record: { findings: [] } }, final: { form } });
  const olderSittingAt = () => {
    const folder = path.join(root, 'made-up-older-sitting', 'run-20261211', 'records');
    mkdirSync(folder, { recursive: true });
    ['figure', 'date', 'news', 'price'].forEach((kind, i) => writeFileSync(path.join(folder, `zo0${i + 1}-r1.json`), JSON.stringify(recordThen(`zo-0${i + 1}`, 1, formOfDecember11({ kind })))));
    writeFileSync(path.join(folder, 'zo05-r1.json'), JSON.stringify(recordThen('zo-05', 1, formOfDecember11({ kind: 'news', read: 'ticker' }))));
    writeFileSync(path.join(folder, 'zo06-r1.json'), JSON.stringify(recordThen('zo-06', 1, formOfDecember11({ kind: 'news', over: { state: 'running' } }))));
    return folder;
  };

  it('such a form holds no reading of the typed sentence, and is read all the same: the company, the kind, the stored lines, and the route word `area`', () => {
    expect([Object.hasOwn(formOfDecember11(), 'route'), Object.hasOwn(formOf(), 'route')]).toEqual([false, true]);
    const { forms, files, unreadable } = readRecords(olderSittingAt());
    expect([files, unreadable, forms.map((f) => f.state)]).toEqual([6, 0, ['complete', 'complete', 'complete', 'complete', 'complete', 'running']]);
    const inputs = forms.slice(0, 5).map((f) => plainInputOf(f.form, { offerId: f.offerId }));
    expect(inputs.map((i) => [i.company.symbol, i.route, i.test.check, i.test.figure, i.test.day])).toEqual([
      ['ZNTB', 'area', 'figure', '1,121 sheds', null], ['ZNTB', 'area', 'date', null, '2027-06-30'], ['ZNTB', 'area', 'news', null, null], ['ZNTB', 'area', 'price', null, null],
      // a typed stock was the player's own pick then as now
      ['ZNTB', 'company', 'news', null, null],
    ]);
    // the same stored lines give the same input today, but for the route word a later form keeps
    expect(inputs[2]).toEqual({ ...plainInputOf(formOf({ kind: 'news' })), route: 'area' });
  });

  it.each([['both', 4], ['question', 0]])('THE DRY RUN READS IT, with %s: every whole form gets its call, and nothing else of the form is sent or written', async (setting, plainTests) => {
    const folder = olderSittingAt();
    const t = terminal([], { isTTY: false });
    const done = await main({ argv: ['--dry-run', '--records', folder, '--out', out, '--setting', setting], env: {}, io: t.io, now: () => NOW });
    expect(done).toMatchObject({ code: 0, rows: 6, stoppedAtCap: false });
    const print = readFileSync(path.join(out, `${DRY_PREFIX}${PRINT_NAME}`), 'utf8');
    const counts = readFileSync(path.join(out, `${DRY_PREFIX}${COUNTS_NAME}`), 'utf8');
    expect(counts).toContain('- records read: 6; by the form\'s state: complete 5; running 1\n- forms that get plain lines (complete, with a company, a filled test of a known kind and a filled question): 5\n');
    expect(counts).toContain('- stored tests by kind: date 1; figure 1; news 2; price 1\n');
    expect(print.match(/^- the route word sent: area$/gm)).toHaveLength(4);
    expect(print.match(/^- the route word sent: company$/gm)).toHaveLength(1);
    // the round's fourth answer is cut off: with both lines, the figure, the date, the news and code's own line are there
    expect(print.match(/^- the plain test, (?:written by the model|written by CODE \(no model, no cost\)):$/gm)?.length ?? 0).toBe(plainTests);
    for (const never of ['XYZZY', TYPED_WORDS, 'example.test']) for (const page of [print, counts, t.screen()]) expect(page, never).not.toContain(never);
  });

  it('A REAL-SHAPED PASS over it sends what the app would send for such a form, and nothing the player typed', async () => {
    const folder = olderSittingAt();
    const model = standIn(good);
    const t = terminal([folder, '', '', GO_WORD]);
    const done = await main({ argv: ['--out', out], env: KEY, io: t.io, now: () => NOW, turn: model.turn });
    expect(done.code).toBe(0);
    expect(model.calls.map((c) => /^Where the plan came from: (\w+)$/m.exec(c.user)[1])).toEqual(['area', 'area', 'area', 'area', 'company']);
    readRecords(folder).forms.slice(0, 5).forEach((f, i) => {
      expect(model.calls[i].user).toBe(plainRequestOf({ tests: true, ...requestPartsOf(plainInputOf(f.form)) }).user);
      for (const never of [TYPED_WORDS, 'XYZZY', 'example.test']) expect(`${model.calls[i].system}\n${model.calls[i].user}`).not.toContain(never);
    });
  });
});
