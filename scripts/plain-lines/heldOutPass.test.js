// scripts/plain-lines/heldOutPass.test.js
//
// Plain plan ideas, Part B: THE HELD-OUT PASS'S TOOL, on made-up forms only (the build prompt's B9 and section 5: "with
// a dry run on made-up forms. Do not run it for real."; the go of 27 Dec 2026, section 4).
//   - THE DRY RUN, end to end, here and nowhere else: made-up records in a temp folder, the tool's own stand-in for the
//     model, the two files written outside the repository. The script file itself is never executed by the build.
//   - what the exam owner's file holds for each form, and that the counts page and the screen hold numbers only;
//   - the cap of $2, the same 6 seconds and one attempt as the app, and timeouts counted;
//   - who can start a real pass: a person at a terminal, with the key set, typing the folders and the go.
// The model's own adapter is stood in for by one that fails the test if it is ever reached. Every form, company and
// line here is made up.

import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PassThrough, Writable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const vendor = vi.hoisted(() => ({ calls: 0 }));
vi.mock('../../api/_utils/sharedResearch/modelTurn.js', async (importOriginal) => ({
  ...(await importOriginal()),
  runTurn: async () => { vendor.calls += 1; throw new Error('test: the model is never called from this file'); },
}));

import {
  CAP_REACHED, CAP_USD_MOST, COUNTS_NAME, DRY_PREFIX, GO_WORD, KEY_NAME, PRINT_NAME, REPO_ROOT, countsOf, dryTurnOf, isInside, main, mostOneCallUsd, passOver,
  pinsOf, readRecords, refusalsOf, sittingOf,
} from './heldOutPass.js';
import { PLAIN_CALL_ATTEMPTS, PLAIN_CALL_MS, plainReservationOf } from '../../api/_utils/plainLines/call.js';
import { REFUSALS } from '../../api/_utils/plainLines/checks.js';
import { plainInputOf } from '../../api/_utils/plainLines/lines.js';
import { PLAIN_END, PLAIN_OUTPUT_TOKENS, PLAIN_SCHEMA_BOTH, PLAIN_SCHEMA_QUESTION, PLAIN_SYSTEM_BOTH, PLAIN_SYSTEM_QUESTION, PLAIN_WORDS_VERSION, plainRequestOf } from '../../api/_utils/plainLines/prompt.js';
import { STORED_QUESTION, STORED_TESTS, TYPED_WORDS, formOf } from '../../api/_utils/plainLines/__fixtures__/forms.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const NOW = Date.parse('2026-12-28T15:00:00.000Z');
const made = [];
const tempDir = (name) => { const dir = mkdtempSync(path.join(os.tmpdir(), `plain-lines-${name}-`)); made.push(dir); return dir; };
afterAll(() => { for (const dir of made) rmSync(dir, { recursive: true, force: true }); });

/** A made-up record as the sittings keep one: a case id, a run, and the stored session with its form. */
const recordOf = (caseId, run, form) => ({ schema: 'a-made-up-record/1', caseId, run, sentence: TYPED_WORDS, stored: { session: { sessionId: `s-${caseId}-${run}`, form }, record: { findings: [] } } });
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
/** Words of the made-up forms and of the stand-ins' lines: none may be on the counts page or on the screen. */
const NEVER_IN_COUNTS = [
  'Zentrobe', 'ZNTB', 'Quillfeather', 'QQZA', 'Harrowgate', 'sheds', 'second yard', 'dry run line', 'kettle', 'lantern', 'XYZZY', TYPED_WORDS,
  STORED_QUESTION.text, ...Object.values(STORED_TESTS).map((t) => t.text),
];

let out;
let root;
beforeEach(() => { vendor.calls = 0; out = tempDir('out'); root = tempDir('records'); });
afterEach(() => { expect(vendor.calls).toBe(0); });

describe('the numbers the pass is held to', () => {
  it('the cap is $2 at the most, and the most one call can cost is the app\'s own set-aside', () => {
    expect(CAP_USD_MOST).toBe(2);
    expect(mostOneCallUsd()).toBe(0.02676);
    const { model } = plainReservationOf();
    expect([model.maxInputTokens, model.maxOutputTokens, model.attempts]).toEqual([9904, PLAIN_OUTPUT_TOKENS, 1]);
  });

  it('the same 6 seconds and one attempt as the app, and the words version that is pinned', () => {
    expect(pinsOf()).toMatchObject({ wordsVersion: PLAIN_WORDS_VERSION, callMs: 6000, attempts: 1 });
    expect([PLAIN_CALL_MS, PLAIN_CALL_ATTEMPTS, PLAIN_WORDS_VERSION]).toEqual([6000, 1, 1]);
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
    expect(figure).toContain('- the plain test, written by the model:\n  - as written: dry run line a for the test\n  - a tail dropped before the checks: no\n  - refused: no\n  - shown: dry run line a for the test\n  - the shown line holds a number or a day: no');
    expect(figure).toContain('- the plain question, written by the model:\n  - as written: Is this dry run line a for the question?\n  - a tail dropped before the checks: no\n  - refused: no\n  - shown: Is this dry run line a for the question?');
    expect(date).toContain('  - as written: dry run line b holds 12 of something\n  - a tail dropped before the checks: no\n  - refused: YES, number (digit)\n  - shown: (nothing: today\'s words stay)');
    expect(news).toContain('  - as written: This dry run line c asks nothing\n  - a tail dropped before the checks: no\n  - refused: YES, shape (no_question_mark)');
    // a price test: its line is code's, at no cost, and the form's one call writes the question
    expect(price).toContain('- the plain test, written by CODE (no model, no cost):\n  - as written: (none)\n  - a tail dropped before the checks: no\n  - refused: no\n  - shown: Zentrobe Sheds\'s stock falls 20% from its Dec 21 close\n  - the shown line holds a number or a day: yes');
    expect(price).toContain('- its figure or day: price: falls 20% from the close of 2026-12-21');
    // the call: elapsed time, timeout, cost, and the words version
    expect(figure).toMatch(/- the call: made; failed: no; timeout: no; elapsed: 5 ms of 6000 ms; cost: \$0\.002200; tokens in 900, out 40\n- words version: 1\n/);
    expect(price).toContain('- the call: made; failed: timeout; timeout: YES; elapsed: 6000 ms of 6000 ms; cost: (not known); tokens in (not known), out (not known)');
    expect(price).toContain('- the plain question, written by the model:\n  - as written: (none)\n  - a tail dropped before the checks: no\n  - refused: YES, missing (timeout)');
    // what the row and the guide's sheet would show
    expect(figure).toContain('- the Plans tab\'s row and the guide\'s sheet would show: today\'s line (the plain clause leaves a number or a day out)');
    expect(price).toContain('- the Plans tab\'s row and the guide\'s sheet would show: the plain clause');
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
    const tail = blocks[6];
    expect(tail).toContain('  - as written: dry run line f with the word guidance\n  - a tail dropped before the checks: no\n  - refused: YES, trade_word (list)');
    expect(tail).toContain('  - as written: Is this dry run line f for the question?")\n  - a tail dropped before the checks: closers\n  - refused: no\n  - shown: Is this dry run line f for the question?');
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
    const { counts } = await dry(['--marked', 'QQZA']);
    const page = counts();
    const [all, unmarked, marked] = page.split(/^### /m).slice(1);
    expect(all).toContain('- records read: 8; by the form\'s state: complete 7; open 1');
    expect(all).toContain('- forms that get plain lines (complete, with a company, a filled test of a known kind and a filled question): 6');
    expect(all).toContain('- not run, and why: no_plain_input 1; not_complete 1');
    expect(all).toContain('- stored tests by kind: date 1; figure 2; news 2; price 1');
    expect(all).toContain('- stored tests by kind, for each sitting: made-up-sitting/run-20270101: date 1; made-up-sitting/run-20270101: figure 2; made-up-sitting/run-20270101: news 2; made-up-sitting/run-20270101: price 1');
    expect(all).toContain('- calls made: 6; timeouts: 1; failed, by reason: bad_answer 1; timeout 1; no call, by reason: none');
    expect(all).toContain('- calls whose cost is known: 5, $0.011000 in all; calls whose cost is not known (counted at the most one call can cost): 1');
    expect(all).toContain('- the plain test, written by: code 1; model 5');
    expect(all).toContain('- the plain test: missing (bad_answer) 1; refused: number 1; refused: trade_word 1; shown 3');
    expect(all).toContain('- the plain question: missing (bad_answer) 1; missing (timeout) 1; refused: shape 1; shown 3');
    expect(all).toContain('- the plain question, a tail dropped before the checks, by category: closers 1');
    expect(all).toContain('- shown plain tests that hold a number or a day, by kind: figure: holds none 1; news: holds none 1; price: holds a number or a day 1');
    expect(all).toContain('- what the Plans tab\'s row and the guide\'s sheet would show: the plain clause 2; today\'s line (no plain line) 3; today\'s line (the plain clause leaves a number or a day out) 1');
    expect(unmarked).toContain('- forms that get plain lines (complete, with a company, a filled test of a known kind and a filled question): 5');
    expect(marked).toContain('- forms that get plain lines (complete, with a company, a filled test of a known kind and a filled question): 1');
    expect(page).toContain('- symbols typed to be marked and counted apart: 1');
    expect(page).toMatch(/Refusals in total, by reason, the test and the question together: abbreviation 0; missing 3; number 1; other_company 0; shape 1; speaks_of_player 0; too_long 0; trade_word 1/);
    // counted against the cap: five known costs and one call at the most a call can cost
    expect(page).toContain('- the cap: $2.000000; the most one call can cost: $0.026760; counted against the cap: $0.037760; stopped at the cap: no');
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
    const said = (await refusedWith(['--out', out], { env: {}, answers: ['', '', ''] })).screen;
    expect(said).not.toContain(KEY[KEY_NAME]);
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
    const done = await refusedWith(['--out', out], { answers: [empty, '', ''] });
    expect(done.refused).toBe('none of the records holds a form that gets plain lines');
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
    expect(before).toContain('Words version 1. Each call: 6000 milliseconds, 1 attempt. Up to 12 calls, at most $0.026760 each; the cap is $2.000000.');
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
      const request = plainRequestOf({ company: input.company.short, route: input.route, test: input.test, question: input.question.text });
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
    expect(page).toContain('  - as written: the kettle boils more slowly than before\n  - a tail dropped before the checks: no\n  - refused: no\n  - shown: the kettle boils more slowly than before');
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
    expect(spentUsd).toBe(Math.round(6 * 0.02676 * 1e6) / 1e6);
    const c = countsOf(rows);
    expect([c.calls, c.timeouts, c.costUnknown, c.callFailed]).toEqual([6, 6, 6, { timeout: 6 }]);
  });

  it('BEFORE EVERY CALL the cap must hold one more call at its most: when it does not, the tool stops and the forms left are not run', async () => {
    const model = standIn(cutOff);
    // room for two calls at the most one can cost, not for three
    const { rows, spentUsd, stoppedAtCap } = await passOver({ forms: formsOf(), capUsd: 0.06, turn: model.turn, now: () => NOW });
    expect([model.calls.length, spentUsd, stoppedAtCap]).toEqual([2, 0.05352, true]);
    const ran = rows.filter((r) => r.record !== null);
    expect(ran.map((r) => r.notRun)).toEqual([null, null, CAP_REACHED, CAP_REACHED, CAP_REACHED, CAP_REACHED]);
    expect(ran.slice(2).every((r) => r.record.call.made === false && r.record.call.why === CAP_REACHED)).toBe(true);
    // a price test's line is code's and costs nothing: it is in the print even for a form the cap stopped
    const price = ran.find((r) => r.input.test.check === 'price');
    expect([price.notRun, price.record.test.by, price.record.test.shown, price.record.question.refused]).toEqual([
      CAP_REACHED, 'code', 'Zentrobe Sheds\'s stock falls 20% from its Dec 21 close', { reason: 'missing', category: CAP_REACHED },
    ]);
    expect(countsOf(rows).notRun).toEqual({ no_plain_input: 1, not_complete: 1, [CAP_REACHED]: 4 });
  });

  it('with known costs the cap still looks at the most a call can cost, not at what calls have cost so far', async () => {
    const model = standIn(good);
    // each call costs $0.0025; the cap leaves room for one more call at its most only while under $0.02324 is spent
    const { spentUsd, stoppedAtCap } = await passOver({ forms: formsOf(), capUsd: 0.05, turn: model.turn, now: () => NOW });
    expect([model.calls.length, spentUsd, stoppedAtCap]).toEqual([6, 0.015, false]);
    const tight = standIn(good);
    const stopped = await passOver({ forms: formsOf(), capUsd: 0.03, turn: tight.turn, now: () => NOW });
    expect([tight.calls.length, stopped.spentUsd, stopped.stoppedAtCap]).toEqual([2, 0.005, true]);
  });

  it('the screen says so before the go when the cap cannot hold every call at its most', async () => {
    const folder = sittingAt(root, 'made-up-sitting');
    const t = terminal([folder, '', '', 'no']);
    await main({ argv: ['--out', out, '--cap', '0.1'], env: KEY, io: t.io, now: () => NOW, turn: standIn(good).turn });
    expect(t.screen()).toContain('Up to 6 calls, at most $0.026760 each; the cap is $0.100000, which the most a call can cost reaches after 3 calls: the tool stops there if calls cost that much.');
  });

  it('refusals in total are counted over both lines, every reason named', () => {
    const line = (reason) => ({ refused: reason ? { reason, category: null } : null });
    const rows = [{ record: { test: line('number'), question: line(null) } }, { record: { test: line('missing'), question: line('missing') } }, { record: null }];
    expect(refusalsOf(rows)).toEqual({ missing: 2, shape: 0, too_long: 0, speaks_of_player: 0, abbreviation: 0, other_company: 0, number: 1, trade_word: 0 });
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
    expect(code).not.toMatch(/process\.env|process\.argv|process\.stdin|process\.stdout|console\./);
    expect(code.match(/env\[/g)).toHaveLength(1);
    expect(code).toContain('if (!text(env[KEY_NAME])) return refuse(`${KEY_NAME} is not set in the environment`);');
    expect(KEY_NAME).toBe('CLAUDE_API_KEY');
  });

  it('what it loads: the app\'s own call, checks, lines and views, the price list, and nothing of a store, a ledger or a database', () => {
    const loads = [...core.matchAll(/^import .* from '([^']+)';$/gm)].map((m) => m[1]);
    expect(loads).toEqual([
      'node:crypto', 'node:fs', 'node:os', 'node:path', 'node:readline/promises', 'node:url',
      '../../api/_utils/sharedResearch/modelTurn.js', '../../api/_utils/plainLines/call.js', '../../api/_utils/plainLines/checks.js', '../../api/_utils/plainLines/lines.js',
      '../../api/_utils/plainLines/numbers.js', '../../api/_utils/plainLines/prompt.js', '../../api/_utils/plainLines/tradeWords.js', '../../api/_utils/plainLines/view.js',
    ]);
    expect(core).not.toMatch(/import\(/);
  });

  it('it writes two files and no other, each only where none is, and makes no folder but the one it was given', () => {
    const code = codeOf(core);
    expect(code.match(/fs\.writeFileSync\(/g)).toHaveLength(2);
    expect(code.match(/flag: 'wx'/g)).toHaveLength(2);
    expect(code.match(/fs\.mkdirSync\(/g)).toHaveLength(1);
    expect(code).not.toMatch(/rmSync|unlinkSync|renameSync|appendFileSync|copyFileSync|child_process|fetch\(/);
  });

  it('the folder holds the tool, the file that starts it and this test', () => {
    expect(readdirSync(HERE).sort()).toEqual(['held-out-pass.mjs', 'heldOutPass.js', 'heldOutPass.test.js']);
    expect(existsSync(path.join(HERE, '__fixtures__'))).toBe(false);
  });
});
