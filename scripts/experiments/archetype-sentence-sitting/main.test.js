// scripts/experiments/archetype-sentence-sitting/main.test.js
//
// Beta task 6.1, session 2 — the exam runner whole: THE DRY RUN'S ELEVEN PROOFS (a proof that stops holding turns a row
// here red), what the run refuses before anything is spent, what it does when a file cannot be written or a judge cannot
// be reached, and how a paid run takes its two keys. Made-up packs in this machine's temporary folder, a made-up model
// turn and a made-up judge: no request leaves this file, and no keys file of anybody's is opened.

import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { CHECKS_VERSION, EXAMINED_FAMILIES, PACKET_VERSION, SENTENCE_MAX_CHARS } from '../../../api/_utils/archetypeSentence/model.js';
import { promptVersionOf, whatItWeighsOf } from '../../../api/_utils/archetypeSentence/prompt.js';
import { NIGHT } from '../../../api/_utils/archetypeSentence/__fixtures__/rows.js';
import { MADE_UP_JUDGES, MADE_UP_LAST_NIGHT, STOCKS_A_ROW, STOCKS_FOR_THREE_ROUNDS, dryAskOf, dryTurnOf, judgeAnswerOf, madeUpPackOf, madeUpPinOf, madeUpPracticeRowsOf, packFileOf } from './dryPack.mjs';
import { DRY_EXIT, dryMain, proofsOf } from './dryProofs.mjs';
import { JUDGE_URL, JUDGE_WORDS_VERSION, judgeBodyOf, judgeUserOf, judgeWordsOf } from './judge.mjs';
import { LEDGER_FILES, readLedgerOf } from './ledger.mjs';
import { CHECKOUT, EXIT, HALT_AFTER, RUNNING_FILE, codeAsRunOf, factsLinesOf, ownOf, pagesNamedOf, paidAskOf, paidTurnOf, pinRefusalsOf, runnerMain, upToTheCent } from './main.mjs';
import { judgeCeilingOf, sentenceCeilingOf } from './money.mjs';
import { callsOf, loadOf, sha256Of } from './pack.mjs';
import { JUDGES, MODEL_TURN_FILE, PACKS, RUNNER_FILES, RUNNER_FOLDER, SENTENCE_FILES, SENTENCE_FOLDER, SENTENCE_MODEL, SITTING_PIN } from './pins.mjs';
import { groupsOf, roundCasesOf } from './practice.mjs';
import { requestOf } from './sentence.mjs';
import { TEMPLATES } from './trial.mjs';
import { folderHashOf } from './where.mjs';

const TMP = mkdtempSync(path.join(os.tmpdir(), 'archetype-sentence-main-test-'));
const rescued = [];
afterAll(() => { for (const dir of [TMP, ...rescued]) rmSync(dir, { recursive: true, force: true }); });

const OWN = ownOf();
let made = 0;
/** A fresh made-up pack of one family in its own folder, with the made-up things a dry sitting is handed. */
function sittingOf(family = 'tf1', { script = new Map(), rule = undefined, ...extra } = {}) {
  made += 1;
  const dir = path.join(TMP, `run-${made}`);
  mkdirSync(dir);
  const pack = packFileOf(madeUpPackOf(family).cases, { family, name: `made-up-${family}-${made}` });
  const file = path.join(dir, 'made-up-pack.json');
  writeFileSync(file, pack.bytes);
  const t = dryTurnOf(script);
  const j = dryAskOf(rule);
  const dry = { expected: pack.expected, sittingPin: madeUpPinOf(OWN), judges: MADE_UP_JUDGES, approvedOf: () => true, examLastNight: MADE_UP_LAST_NIGHT, turn: t.turn, ask: j.ask, countsPath: path.join(dir, 'counts.md'), ...extra };
  return { dir, file, pack, print: path.join(dir, 'print'), go: pack.expected.go, dry, t, j };
}
async function run(argv, dry, { now = undefined, io = null, env = {} } = {}) {
  const lines = [];
  const code = await runnerMain({ argv, env, say: (line) => lines.push(line), dry, io, ...(now ? { now } : {}) });
  return { code, lines, env };
}
const paid = (s, extra = {}) => run(['sitting', s.file, '--print', s.print, '--founder-said-go', s.go], s.dry, { now: s.t.clock.now, ...extra });
/**
 * A made-up practice round: a made-up prices file whose bytes are never read, and the made-up rows in its place, each under
 * `stocks` made-up stocks.
 */
function practiceOf({ rule = undefined, script = new Map(), stocks = STOCKS_A_ROW, ...extra } = {}) {
  made += 1;
  const dir = path.join(TMP, `run-${made}`);
  mkdirSync(dir);
  const prices = path.join(dir, 'made-up-prices.ndjson');
  writeFileSync(prices, `made-up prices ${made}: no line of this file is read\n`);
  const t = dryTurnOf(script);
  const j = dryAskOf(rule);
  const dry = { judges: MADE_UP_JUDGES, approvedOf: () => true, turn: t.turn, ask: j.ask, countsPath: path.join(dir, 'counts.md'), snapshot: { sha256: sha256Of(readFileSync(prices)) }, rowsOf: async () => ({ night: NIGHT, rows: madeUpPracticeRowsOf(stocks) }), ...extra };
  return { dir, prices, print: path.join(dir, 'print'), dry, t, j };
}
/**
 * A made-up sitting that a small cap stopped part way, and what finishing it is handed: a fresh made-up turn and judge,
 * the sitting's own cap again (so what the first part spent is counted against it only where a row asks for that).
 */
async function stoppedOf() {
  const s = sittingOf('tf1', { capUsd: 0.05 });
  const first = await paid(s);
  const fin = { t: dryTurnOf(), j: dryAskOf() };
  const dry = { ...s.dry, capUsd: undefined, turn: fin.t.turn, ask: fin.j.ask, countsPath: path.join(s.dir, 'counts-finish.md') };
  const finish = ({ io = null, ...change } = {}) => run(['finish', s.file, '--print', s.print, '--founder-said-go', `finish-${s.go}`], { ...dry, ...change }, { now: fin.t.clock.now, io });
  return { s, first, fin, finish };
}
const filesOf = (dir) => Object.fromEntries(readdirSync(dir).sort().map((name) => [name, readFileSync(path.join(dir, name), 'utf8')]));

describe('THE DRY RUN', () => {
  it('every proof of its eleven parts holds, on made-up packs with a made-up model and a made-up judge', async () => {
    const out = path.join(TMP, 'dry-run');
    const { checks, screen, shown } = await proofsOf({ out });
    expect(checks.filter((c) => !c.holds).map((c) => `${c.part}: ${c.what} (${c.detail})`)).toEqual([]);
    expect([...new Set(checks.map((c) => c.part))]).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(checks.length).toBeGreaterThanOrEqual(95);
    for (const part of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) expect(checks.filter((c) => c.part === part).length, `part ${part}`).toBeGreaterThanOrEqual(1);
    expect(screen.length).toBeGreaterThan(300);
    expect(shown.checkPack.at(-1)).toBe('No request was made, no key was read, and nothing was spent.');
    expect(shown.sitting.at(-1)).toBe('Finished: every planned call was made.');
  }, 120_000);
  it('its own command takes one thing, an empty folder outside the repository, and no pack, no key and no go', async () => {
    const tried = async (argv) => { const lines = []; const code = await dryMain({ argv, say: (line) => lines.push(line) }); return [code, lines[0], lines.at(-1)]; };
    const full = path.join(TMP, 'not-empty-for-the-dry-run'); mkdirSync(full); writeFileSync(path.join(full, 'a-file'), 'x');
    const usage = 'REFUSED: the dry run takes one thing: --out <an empty folder outside the repository>';
    for (const argv of [[], ['--out'], ['--out', ''], ['--out', '--founder-said-go'], ['--out', TMP, '--founder-said-go', 'practice-1'], ['--keys', 'k', '--out', TMP], [TMP], ['--out', TMP, 'extra']]) expect(await tried(argv)).toEqual([DRY_EXIT.refused, usage, 'Nothing was run.']);
    expect(await tried(['--out', path.join(CHECKOUT, 'docs', 'audits', 'dry')])).toEqual([2, 'REFUSED: --out is inside the repository: the dry run writes its made-up files outside it', 'Nothing was run.']);
    expect(await tried(['--out', full])).toEqual([2, 'REFUSED: --out is not empty: the dry run writes into an empty folder, or one that is not there yet', 'Nothing was run.']);
    expect(DRY_EXIT).toEqual({ held: 0, failed: 1, refused: 2 });
  });
});

describe('the stamp of the code as run', () => {
  const sha = (text) => createHash('sha256').update(text, 'latin1').digest('hex');
  /** A file's own bytes with each CRLF as LF, hashed here a second time and not by the runner's own function. */
  const lfHash = (file) => sha(readFileSync(file).toString('latin1').replace(/\r\n/g, '\n'));
  const again = (checkout) => ({
    runnerFolder: sha(RUNNER_FILES.map((name) => `${name}\n${lfHash(path.join(checkout, ...RUNNER_FOLDER.split('/'), name))}\n`).join('')),
    modelTurn: lfHash(path.join(checkout, ...MODEL_TURN_FILE.split('/'))),
  });
  /** A made-up checkout: the runner's file names and the adapter's, each holding made-up lines. */
  const checkoutOf = (eol) => {
    made += 1;
    const root = path.join(TMP, `checkout-${made}`);
    const files = [...RUNNER_FILES.map((name) => path.join(root, ...RUNNER_FOLDER.split('/'), name)), path.join(root, ...MODEL_TURN_FILE.split('/'))];
    files.forEach((file, k) => { mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file, `made-up line ${k}${eol}another${eol}`); });
    return { root, files };
  };
  it('is one hash over the runner\'s own folder\'s files, tests too, and one of the form\'s model adapter: the same for a checkout on Windows and one on Linux', () => {
    expect([RUNNER_FOLDER, MODEL_TURN_FILE]).toEqual(['scripts/experiments/archetype-sentence-sitting', 'api/_utils/sharedResearch/modelTurn.js']);
    expect(codeAsRunOf()).toEqual(again(CHECKOUT));
    const [lf, crlf] = [checkoutOf('\n'), checkoutOf('\r\n')];
    expect(codeAsRunOf(crlf.root)).toEqual(codeAsRunOf(lf.root));
    expect(codeAsRunOf(lf.root)).toEqual(again(lf.root));
    expect(Object.values(codeAsRunOf(lf.root)).every((hash) => /^[0-9a-f]{64}$/.test(hash))).toBe(true);
  });
  it('each file of it moves its own hash and not the other; a file that is not there gives null in place of a hash, and nothing is thrown', () => {
    const { root, files } = checkoutOf('\n');
    const before = codeAsRunOf(root);
    files.forEach((file, k) => {
      const text = readFileSync(file, 'utf8');
      writeFileSync(file, `${text}one more line\n`);
      const after = codeAsRunOf(root);
      expect([after.runnerFolder !== before.runnerFolder, after.modelTurn !== before.modelTurn], file).toEqual(k < RUNNER_FILES.length ? [true, false] : [false, true]);
      writeFileSync(file, text);
    });
    expect(codeAsRunOf(root)).toEqual(before);
    // a file nobody listed moves nothing: it is never opened
    writeFileSync(path.join(root, ...RUNNER_FOLDER.split('/'), 'a-stray-file.json'), '{}');
    expect(codeAsRunOf(root)).toEqual(before);
    rmSync(files.at(-1));
    expect(codeAsRunOf(root)).toEqual({ runnerFolder: before.runnerFolder, modelTurn: null });
    rmSync(files[0]);
    expect(codeAsRunOf(root)).toEqual({ runnerFolder: null, modelTurn: null });
  });
  it('A SITTING AND A PRACTICE ROUND GIVE BOTH on the counts page, in its numbers and in the print\'s first file, as this run found them', async () => {
    const want = again(CHECKOUT);
    const s = sittingOf();
    expect((await paid(s)).code).toBe(EXIT.ok);
    const p = practiceOf();
    expect((await run(['practice', '--snapshot', p.prices, '--print', p.print, '--founder-said-go', 'practice-1'], p.dry, { now: p.t.clock.now })).code).toBe(EXIT.ok);
    for (const { print, dry } of [s, p]) {
      const started = JSON.parse(readFileSync(path.join(print, 'started.json'), 'utf8'));
      expect(started.codeAsRun).toEqual(want);
      expect(JSON.parse(readFileSync(path.join(print, 'counts.json'), 'utf8')).stamp.codeAsRun).toEqual(want);
      const page = readFileSync(dry.countsPath, 'utf8').split('\n');
      expect(page).toContain(`| The runner's own folder's files, as this run found them (SHA-256; not pinned) | \`${want.runnerFolder}\` |`);
      expect(page).toContain(`| \`api/_utils/sharedResearch/modelTurn.js\`, as this run found it (SHA-256; not pinned) | \`${want.modelTurn}\` |`);
    }
  });
  it('IT IS MADE ONCE, WHEN THE RUN STARTS, before any call; and one that could not be read refuses no practice round, no sitting and no finishing', async () => {
    const s = sittingOf();
    const order = [];
    const dry = {
      ...s.dry,
      codeAsRunOf: () => { order.push('stamp'); return { runnerFolder: `made-up stamp ${order.length}`, modelTurn: 'made-up' }; },
      turn: async (args, about) => { order.push('call'); return s.t.turn(args, about); },
      ask: async (body, o) => { order.push('call'); return s.j.ask(body, o); },
    };
    expect((await run(['sitting', s.file, '--print', s.print, '--founder-said-go', s.go], dry, { now: s.t.clock.now })).code).toBe(EXIT.ok);
    expect([order[0], order.filter((x) => x === 'stamp').length, order.length > 20]).toEqual(['stamp', 1, true]);
    for (const [file, read] of [['started.json', (doc) => doc.codeAsRun], ['counts.json', (doc) => doc.stamp.codeAsRun]]) expect(read(JSON.parse(readFileSync(path.join(s.print, file), 'utf8')))).toEqual({ runnerFolder: 'made-up stamp 1', modelTurn: 'made-up' });
    // a stamp that could not be read: each kind of run goes its whole way, and its page says so in words
    const codeAsRunOf = () => ({ runnerFolder: null, modelTurn: null });
    const [sitting, p, stopped] = [sittingOf('tf1', { codeAsRunOf }), practiceOf({ codeAsRunOf }), await stoppedOf()];
    expect((await paid(sitting)).code).toBe(EXIT.ok);
    expect((await run(['practice', '--snapshot', p.prices, '--print', p.print, '--founder-said-go', 'practice-1'], p.dry, { now: p.t.clock.now })).code).toBe(EXIT.ok);
    expect((await stopped.finish({ codeAsRunOf })).code).toBe(EXIT.ok);
    for (const file of [sitting.dry.countsPath, p.dry.countsPath, path.join(stopped.s.dir, 'counts-finish.md')]) expect(readFileSync(file, 'utf8').split('not known: a file could not be read').length - 1, file).toBe(2);
  });
  it('IT IS NO PIN AND REFUSES NOTHING: no value of this checkout\'s own that a pin or a finishing is held to is the stamp\'s, and a finishing on a print with another stamp runs and gives its own', async () => {
    expect(Object.keys(OWN)).not.toContain('codeAsRun');
    expect(Object.values(codeAsRunOf()).some((hash) => JSON.stringify([OWN, SITTING_PIN]).includes(hash))).toBe(false);
    for (const codeAsRun of [{ runnerFolder: '0'.repeat(64), modelTurn: '0'.repeat(64) }, { runnerFolder: null, modelTurn: null }, undefined]) {
      const { s, finish } = await stoppedOf();
      const file = path.join(s.print, 'started.json');
      writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, 'utf8')), codeAsRun }));
      expect((await finish()).code).toBe(EXIT.ok);
      expect(JSON.parse(readFileSync(path.join(s.print, 'counts.part2.json'), 'utf8')).stamp.codeAsRun).toEqual(again(CHECKOUT));
    }
  });
});

describe('what this checkout runs on, and the sitting\'s pin', () => {
  it('its own values are the sentence folder\'s versions, the judge\'s words, the model, and a hash of the folder\'s files', () => {
    expect(OWN).toEqual({
      packet: PACKET_VERSION, checks: CHECKS_VERSION, prompts: { tf1: promptVersionOf('tf1'), dv1: promptVersionOf('dv1') }, sentenceModel: 'claude-sonnet-5-5', judgeWords: JUDGE_WORDS_VERSION,
      sentenceFolder: folderHashOf(path.join(CHECKOUT, ...SENTENCE_FOLDER.split('/')), SENTENCE_FILES),
    });
    expect(OWN.sentenceFolder).toMatch(/^[0-9a-f]{64}$/);
  });
  it('THE REAL PIN HOLDS ON THIS CHECKOUT: each of its values is the code\'s own, so it names nothing; and with one value changed, each in turn, it names that one', () => {
    expect(SITTING_PIN).toEqual({ ...OWN, judge: 'second', judgeModel: JUDGES.second.id });
    expect(pinRefusalsOf(SITTING_PIN, OWN, JUDGES)).toEqual([]);
    // the last character of a value changed
    const off = (value) => `${value.slice(0, -1)}${value.endsWith('0') ? '1' : '0'}`;
    const { packet, checks, prompts, sentenceModel, judge, judgeModel, judgeWords, sentenceFolder } = SITTING_PIN;
    for (const [change, wrong] of [
      [{ packet: off(packet) }, 'the packet\'s version differs from the pin'],
      [{ checks: off(checks) }, 'the checks\' version differs from the pin'],
      [{ prompts: { ...prompts, tf1: off(prompts.tf1) } }, 'the prompt of tf1 differs from the pin'],
      [{ prompts: { ...prompts, dv1: off(prompts.dv1) } }, 'the prompt of dv1 differs from the pin'],
      [{ sentenceModel: off(sentenceModel) }, 'the sentence\'s model differs from the pin'],
      [{ judge: off(judge) }, 'the judge is not pinned'],
      [{ judge: 'first' }, 'the judge\'s model differs from the pin'],
      [{ judgeModel: off(judgeModel) }, 'the judge\'s model differs from the pin'],
      [{ judgeWords: off(judgeWords) }, 'the judge\'s words differs from the pin'],
      [{ sentenceFolder: off(sentenceFolder) }, 'the sentence folder\'s files differs from the pin'],
    ]) expect(pinRefusalsOf({ ...SITTING_PIN, ...change }, OWN, JUDGES)).toEqual([wrong]);
    // a pin that is not there names every value as not pinned
    const none = ['the packet\'s version is not pinned', 'the checks\' version is not pinned', 'the prompt of tf1 is not pinned', 'the prompt of dv1 is not pinned', 'the sentence\'s model is not pinned', 'the judge\'s words is not pinned', 'the sentence folder\'s files is not pinned', 'the judge is not pinned'];
    for (const pin of [null, undefined, {}]) expect(pinRefusalsOf(pin, OWN, JUDGES)).toEqual(none);
  });
  const pin = madeUpPinOf(OWN);
  it('a pin that names this checkout\'s own values and a judge of the table holds', () => {
    expect(pinRefusalsOf(pin, OWN, MADE_UP_JUDGES)).toEqual([]);
    expect(pinRefusalsOf(madeUpPinOf(OWN, 'second'), OWN, MADE_UP_JUDGES)).toEqual([]);
  });
  it.each([
    ['the packet\'s version', { packet: 'archetype-sentence-packet/0' }, 'the packet\'s version differs from the pin'],
    ['the checks\' version', { checks: 'archetype-sentence-checks/2' }, 'the checks\' version differs from the pin'],
    ['one family\'s prompt', { prompts: { ...pin.prompts, dv1: 'archetype-sentence/1:000000000000' } }, 'the prompt of dv1 differs from the pin'],
    ['a prompt left out', { prompts: { tf1: pin.prompts.tf1 } }, 'the prompt of dv1 is not pinned'],
    ['the sentence\'s model', { sentenceModel: 'claude-haiku-5-5' }, 'the sentence\'s model differs from the pin'],
    ['the judge\'s words', { judgeWords: 'archetype-sentence-judge/1:000000000000' }, 'the judge\'s words differs from the pin'],
    ['the sentence folder\'s files', { sentenceFolder: '0'.repeat(64) }, 'the sentence folder\'s files differs from the pin'],
    ['a judge that is no row of the table', { judge: 'third' }, 'the judge is not pinned'],
    ['a judge named by a key every object has', { judge: 'toString' }, 'the judge is not pinned'],
    ['the judge\'s model', { judgeModel: 'made-up/another' }, 'the judge\'s model differs from the pin'],
    ['the other judge\'s model under this judge\'s name', { judgeModel: MADE_UP_JUDGES.second.id }, 'the judge\'s model differs from the pin'],
    ['no judge\'s model', { judgeModel: null }, 'the judge\'s model is not pinned'],
  ])('ONE DIFFERING VALUE is named, and only it: %s', (_what, change, wrong) => {
    expect(pinRefusalsOf({ ...pin, ...change }, OWN, MADE_UP_JUDGES)).toEqual([wrong]);
  });
  it('`facts` prints the pin table and the settings, reads nothing and spends nothing', async () => {
    const { code, lines } = await run(['facts'], null);
    expect(code).toBe(0);
    expect(lines[0]).toBe('The exam runner of the archetype\'s own sentence (task 6.1).');
    expect(lines.slice(1, -1)).toEqual(factsLinesOf(OWN));
    expect(lines.at(-1)).toBe('Nothing was read and nothing was spent.');
    const text = lines.join('\n');
    expect(text.split('NOT PINNED').length - 1).toBe(0);
    for (const row of Object.values(PACKS)) expect(text).toContain(`  ${row.bytes} bytes, SHA-256 ${row.sha256}, 112 calls`);
    // the pin's own column: each value beside the same value of this checkout, and the judge's two lines, which have no other beside them
    const { prompts, judge, judgeModel, ...rest } = SITTING_PIN;
    for (const value of [...Object.values(prompts), ...Object.values(rest)]) expect(text).toContain(`  ${value}  |  ${value}`);
    for (const value of [judge, judgeModel]) expect(lines.filter((line) => line.startsWith('    the judge') && line.endsWith(`  ${value}`))).toHaveLength(1);
    expect(text).toContain('first: google/gemma-4-26b-a4b-it (Google); confirmed; reserved at $0.15 in and $0.6 out for a million tokens;');
    expect(text).toContain('second: openai/gpt-6.2-sol (OpenAI); confirmed; reserved at $2 in and $10 out for a million tokens;');
    expect(text).not.toContain('PROPOSED');
    expect(text).toContain('THE TWO TEXTS: tf1 approved, dv1 approved. A paid run of any kind is refused until both are approved');
    // the rounds: the first three as they were, and round 4 with what is its own
    expect(text).toContain('rounds 1 (go practice-1, judges first and second), 2 (go practice-2, judges first and second), 3 (go practice-3, judges first and second), 4 (go practice-4, judges second; only tf1, by line code T1 3, T2 1, T3 0, T4 6, T5 4, T6 6, T7 3, T8 3, T9 0; no fixture packet and no trial)');
    expect(text).toContain('THE CAPS: $5.00 a sitting, $2.00 a practice round. No argument raises one');
    expect(text).toContain('shown in time within 8 seconds; 3 failed calls in a row halt');
    expect(text).not.toMatch(/[A-Za-z]:\\|\/home\/|\/mnt\//);
  });
});

describe('refused before anything is spent', () => {
  const refusedWith = async (argv, dry, line) => {
    const { code, lines } = await run(argv, dry);
    expect([code, lines.at(-2), lines.at(-1)]).toEqual([EXIT.refused, `REFUSED: ${line}`, 'Nothing was spent.']);
  };
  it('a command it does not know, before a word is printed about a run', async () => {
    for (const argv of [[], ['run'], ['sitting'], ['sitting', 'f', '--yes']]) { const { code, lines } = await run(argv, null); expect([code, lines.length, lines.at(-1)]).toEqual([2, 2, 'Nothing was spent.']); }
  });
  it('a pack, a print or a counts page inside the repository', async () => {
    const s = sittingOf();
    const inside = path.join(CHECKOUT, 'package.json');
    await refusedWith(['sitting', inside, '--print', s.print], s.dry, 'the pack\'s file is inside the repository. It must stay outside it');
    await refusedWith(['check-pack', inside], s.dry, 'the pack\'s file is inside the repository. It must stay outside it');
    await refusedWith(['sitting', s.file, '--print', path.join(CHECKOUT, 'docs', 'audits', 'a-print')], s.dry, 'the print\'s folder is inside the repository. It must be outside it');
    await refusedWith(['sitting', s.file, '--print', s.print, '--founder-said-go', s.go], { ...s.dry, countsPath: path.join(CHECKOUT, 'docs', 'audits', 'made-up.md') }, 'a dry run\'s counts page is never written inside the repository');
    await refusedWith(['practice', '--snapshot', inside, '--print', s.print], s.dry, 'the saved prices file is inside the repository. It must stay outside it');
    expect(existsSync(s.print)).toBe(false);
  });
  it('a file that is not there, a folder in a file\'s place, no print named, and a dry run with no made-up model', async () => {
    const s = sittingOf();
    await refusedWith(['sitting', path.join(s.dir, 'no-such-pack.json'), '--print', s.print], s.dry, 'the pack\'s file is not there');
    await refusedWith(['sitting', s.dir, '--print', s.print], s.dry, 'the pack\'s file is a folder, not a file');
    await refusedWith(['sitting', s.file], s.dry, '--print <folder> is needed: where the print goes, outside the repository');
    await refusedWith(['practice', '--print', s.print], s.dry, '--snapshot <file> is needed: the saved prices, outside the repository');
    await refusedWith(['sitting', s.file, '--print', s.print], { ...s.dry, turn: undefined }, 'a dry run has a made-up model turn and a made-up judge');
    await refusedWith(['sitting', s.file, '--print', s.print], { ...s.dry, expected: undefined }, 'the file\'s name is not one of the packs this runner knows: cases.archetype-sentence-tf1-a.json, cases.archetype-sentence-dv1-a.json, cases.archetype-sentence-tf1-b.json, cases.archetype-sentence-dv1-b.json');
  });
  it('a print\'s folder that holds anything, and a counts page that is already there: nothing is ever written over', async () => {
    const s = sittingOf();
    mkdirSync(s.print); writeFileSync(path.join(s.print, 'an-earlier-file'), 'x');
    await refusedWith(['sitting', s.file, '--print', s.print, '--founder-said-go', s.go], s.dry, 'the print\'s folder is not empty: a run never writes over another\'s print');
    const other = sittingOf();
    writeFileSync(other.dry.countsPath, 'an earlier page\n');
    await refusedWith(['sitting', other.file, '--print', other.print, '--founder-said-go', other.go], other.dry, 'a counts page is already there (counts.md). Move it first: it is not written over');
    expect(readFileSync(other.dry.countsPath, 'utf8')).toBe('an earlier page\n');
    expect([s.t.made.length, other.t.made.length, existsSync(`${s.file}.spent`), existsSync(`${other.file}.spent`)]).toEqual([0, 0, false, false]);
  });
  it('a pack whose calls are not the pin\'s count, and a pack of the other family under a family\'s pin', async () => {
    const s = sittingOf();
    await refusedWith(['sitting', s.file, '--print', s.print], { ...s.dry, expected: { ...s.pack.expected, calls: 23 } }, 'the pack asks for 22 calls, and its pin says 23');
    const d = sittingOf('dv1');
    await refusedWith(['sitting', d.file, '--print', d.print], { ...d.dry, expected: { ...d.pack.expected, family: 'tf1' } }, 'the pack\'s cases are not of the family its name says (tf1)');
  });
  it('practice: a round that is no round, a go for another round, and a prices file that is not the dry run\'s', async () => {
    const p = practiceOf();
    const args = ['practice', '--snapshot', p.prices, '--print', p.print];
    for (const round of ['5', '9']) await refusedWith([...args, '--round', round], p.dry, 'practice has the rounds 1, 2, 3 and 4, and no other');
    await refusedWith([...args, '--round', '4', '--founder-said-go', 'practice-3'], p.dry, '--round 4 and the go\'s value name two different rounds');
    await refusedWith([...args, '--round', '3', '--founder-said-go', 'practice-2'], p.dry, '--round 3 and the go\'s value name two different rounds');
    await refusedWith([...args, '--round', '2', '--founder-said-go', 'practice-1'], p.dry, '--round 2 and the go\'s value name two different rounds');
    await refusedWith([...args, '--founder-said-go', 'sitting-tf1-a'], p.dry, 'this command spends practice round 1, and its go is: --founder-said-go practice-1. Any other value is refused');
    await refusedWith([...args, '--round', '2', '--founder-said-go', 'yes'], p.dry, 'this command spends practice round 2, and its go is: --founder-said-go practice-2. Any other value is refused');
    await refusedWith(args, { ...p.dry, snapshot: { sha256: '0'.repeat(64) } }, 'this is not the dry run\'s made-up prices file');
    await refusedWith(args, { ...p.dry, rowsOf: undefined }, 'this is not the dry run\'s made-up prices file');
    expect([p.t.made.length, p.j.made.length, existsSync(p.print)]).toEqual([0, 0, false]);
  });
  it('A PAID RUN IS REFUSED WHILE A TEXT OF IT IS NOT APPROVED; on the texts as they stand in prompt.js, approved 28 Dec 2026, it is not', async () => {
    const p = practiceOf();
    const args = ['practice', '--snapshot', p.prices, '--print', p.print, '--founder-said-go', 'practice-1'];
    await refusedWith(args, { ...p.dry, approvedOf: (family) => family === 'tf1' }, 'the "what it weighs" text is not approved for dv1. A paid run of any kind is refused until it is');
    await refusedWith(args, { ...p.dry, approvedOf: () => false }, 'the "what it weighs" text is not approved for tf1 and dv1. A paid run of any kind is refused until it is');
    await refusedWith(args, { ...p.dry, approvedOf: () => 'yes' }, 'the "what it weighs" text is not approved for tf1 and dv1. A paid run of any kind is refused until it is');
    const s = sittingOf();
    const sittingArgs = ['sitting', s.file, '--print', s.print, '--founder-said-go', s.go];
    await refusedWith(sittingArgs, { ...s.dry, approvedOf: (family) => family !== 'tf1' }, 'the "what it weighs" text is not approved for tf1. A paid run of any kind is refused until it is');
    expect([p.t.made.length, p.j.made.length, s.t.made.length, existsSync(p.print), existsSync(s.print), existsSync(`${s.file}.spent`)]).toEqual([0, 0, 0, false, false, false]);
    // the texts' own word on their approval, with a made-up model and a made-up judge: both kinds of run go their whole way
    expect((await run(args, { ...p.dry, approvedOf: undefined }, { now: p.t.clock.now })).code).toBe(EXIT.ok);
    expect((await run(sittingArgs, { ...s.dry, approvedOf: undefined }, { now: s.t.clock.now })).code).toBe(EXIT.ok);
    expect([p.t.made.length > 0, s.t.made.length > 0]).toEqual([true, true]);
  });
  it('finishing: no print there, a print that is no sitting\'s, a pack with no marker, and a marker that names another print', async () => {
    const s = sittingOf();
    const finish = ['finish', s.file, '--print', s.print, '--founder-said-go', `finish-${s.go}`];
    await refusedWith(finish, s.dry, 'the print\'s folder is not there: finishing goes into the stopped sitting\'s own print');
    mkdirSync(s.print);
    await refusedWith(finish, s.dry, 'the print holds no first file that can be read (started.json): there is no stopped sitting here to finish');
    writeFileSync(path.join(s.print, 'started.json'), JSON.stringify({ mode: 'sitting', source: { sha256: s.pack.expected.sha256 } }));
    await refusedWith(finish, s.dry, 'the pack has no marker beside it: no sitting was started on it, so there is nothing to finish');
    writeFileSync(`${s.file}.spent`, JSON.stringify({ print: path.join(s.dir, 'another-print') }));
    await refusedWith(finish, s.dry, 'the pack\'s marker names another print folder: finishing goes into the stopped sitting\'s own print');
    writeFileSync(`${s.file}.spent`, JSON.stringify({ print: s.print }));
    await refusedWith(finish, s.dry, 'finishing runs on the same commit and versions as the print\'s own first file says, and this checkout differs');
    writeFileSync(path.join(s.print, 'started.json'), JSON.stringify({ mode: 'sitting', source: { sha256: '0'.repeat(64) } }));
    await refusedWith(finish, s.dry, 'the print is not of this pack');
    expect(s.t.made.length).toBe(0);
  });
});

describe('a run that cannot write, or cannot reach its judge', () => {
  it('a pack that cannot be marked spent is refused before the first call, and what was made for the run is taken away again', async () => {
    const s = sittingOf();
    // the write breaks half way: half a marker is on the disk when it fails
    const io = { waitMs: 0, appendFileSync: () => { throw new Error('made up'); }, writeFileSync: (file, text, o) => { if (String(file).endsWith('.spent')) { writeFileSync(file, 'half a mark', o); throw Object.assign(new Error('made up'), { code: 'EACCES' }); } return writeFileSync(file, text, o); } };
    const { code, lines } = await paid(s, { io });
    expect([code, lines.at(-2), lines.at(-1)]).toEqual([2, 'REFUSED: the pack cannot be marked spent (Error EACCES)', 'Nothing was spent.']);
    // the half-made marker is taken away too: a pack no sitting started on is not left "spent"
    expect([s.t.made.length, s.j.made.length, existsSync(s.print), existsSync(`${s.file}.spent`), existsSync(s.dry.countsPath)]).toEqual([0, 0, false, false, false]);
    // and the same pack then starts as if nothing had happened
    const again = await paid(s);
    expect([again.code, s.t.made.length]).toEqual([0, 22]);
  });
  it('THE MARKER IS MADE, NEVER WRITTEN OVER: of two sittings started on one pack at one moment the second is refused, and takes away only what it made', async () => {
    const s = sittingOf();
    const theirs = 'the other sitting\'s marker\n';
    // the other sitting's marker lands after this one looked for it and before this one writes its own
    const io = { waitMs: 0, appendFileSync, writeFileSync: (file, text, o) => { if (String(file).endsWith('.spent')) writeFileSync(file, theirs); return writeFileSync(file, text, o); } };
    const { code, lines } = await paid(s, { io });
    expect([code, lines.at(-2), lines.at(-1)]).toEqual([2, 'REFUSED: this pack is spent: another sitting has just been started on it', 'Nothing was spent.']);
    expect(readFileSync(`${s.file}.spent`, 'utf8')).toBe(theirs);
    expect([s.t.made.length, s.j.made.length, existsSync(s.print), existsSync(s.dry.countsPath)]).toEqual([0, 0, false, false]);
  });
  it('A PACK THAT IS SPENT IS REFUSED BY THE MARKER THAT IS THERE, before a case is loaded: with the go, and by the free check without it', async () => {
    const s = sittingOf();
    expect((await paid(s)).code).toBe(0);
    const spent = 'REFUSED: this pack is spent: a sitting was started on it. A stopped sitting is not started again; only its unmade calls may be finished, with the finish command, on the exam owner\'s word';
    const again = { t: dryTurnOf(), j: dryAskOf() };
    const dry = { ...s.dry, turn: again.t.turn, ask: again.j.ask, countsPath: path.join(s.dir, 'counts-2.md') };
    const print2 = path.join(s.dir, 'print-2');
    for (const go of [['--founder-said-go', s.go], []]) {
      const r = await run(['sitting', s.file, '--print', print2, ...go], dry);
      expect([r.code, r.lines.at(-2), r.lines.at(-1)], go.join(' ')).toEqual([2, spent, 'Nothing was spent.']);
      expect(r.lines.some((l) => l.startsWith('load ') || l.startsWith('Everything loaded'))).toBe(false);
    }
    expect([again.t.made.length, again.j.made.length, existsSync(print2)]).toEqual([0, 0, false]);
  });
  it('a run keeps its running mark in the print while its calls are made, under its own process number, and takes it away when it ends', async () => {
    const s = sittingOf();
    const mark = path.join(s.print, RUNNING_FILE);
    const seen = [];
    const turn = async (args, about) => { seen.push(existsSync(mark) ? JSON.parse(readFileSync(mark, 'utf8')).pid : null); return s.t.turn(args, about); };
    const { code } = await paid({ ...s, dry: { ...s.dry, turn } });
    expect([code, seen.length, [...new Set(seen)], existsSync(mark)]).toEqual([0, 22, [process.pid], false]);
    // a run refused before its first call leaves none either, and no print
    const refusedRun = sittingOf('tf1', { approvedOf: () => false });
    expect([(await paid(refusedRun)).code, existsSync(refusedRun.print)]).toEqual([2, false]);
    // and a second run handed a print where another run's mark has just landed starts nothing
    const b = sittingOf();
    const io = { waitMs: 0, appendFileSync, writeFileSync: (file, text, o) => { if (String(file).endsWith(RUNNING_FILE)) writeFileSync(file, '{"pid":1}'); return writeFileSync(file, text, o); } };
    const raced = await paid(b, { io });
    expect([raced.code, raced.lines.at(-2), b.t.made.length, existsSync(`${b.file}.spent`)]).toEqual([2, 'REFUSED: another run has just started on this print', 0, false]);
    expect(readFileSync(path.join(b.print, RUNNING_FILE), 'utf8')).toBe('{"pid":1}'); // the other run's mark is not this run's to take away
  });
  it('a ledger line that cannot be written stops the run at once: the call it could not record is the last one made', async () => {
    const s = sittingOf();
    let appended = 0;
    const io = { waitMs: 0, writeFileSync, appendFileSync: () => { appended += 1; throw Object.assign(new Error('made up'), { code: 'ENOSPC' }); } };
    const { code, lines } = await paid(s, { io });
    rescued.push(path.join(os.tmpdir(), `archetype-sentence-print-${Date.parse('2026-12-27T18:00:00Z')}`));
    expect(code).toBe(EXIT.stopped);
    expect(lines).toContain('STOPPED part way: the ledger could not be written. Do not start it again: only the calls never made may be finished, on the exam owner\'s word.');
    expect(lines.some((l) => l.startsWith('ledger lines that could not be added to the print are in this machine\'s temporary folder (never committed): '))).toBe(true);
    expect([s.t.made.length, s.j.made.length, appended]).toEqual([0, 0, 4]);
    expect(existsSync(`${s.file}.spent`)).toBe(true);
    // AN ASKED LINE THAT REACHED NO FILE LEFT NO REQUEST: it is in no count, not as a call made and not as "asked, no answer"
    expect(JSON.parse(readFileSync(path.join(s.print, 'end.json'), 'utf8'))).toMatchObject({ state: 'stopped', code: 'ledger', sentenceCalls: 0, judgeCalls: 0, spentMicro: 0 });
    expect(JSON.parse(readFileSync(path.join(s.print, 'counts.json'), 'utf8')).sets[0].counts).toMatchObject({ planned: 22, answered: 0, askedNoAnswer: 0, neverAsked: 22 });
    expect(readFileSync(s.dry.countsPath, 'utf8')).not.toContain('Asked, and no answer was stored'); // the page has that row only when there is such a call
  });
  it('AN ANSWER THAT CAME IS COUNTED even when its line could not be written: the run stops, and the page holds the answer', async () => {
    const s = sittingOf();
    // the first asked line is written; every line after it fails
    let lines = 0;
    const io = { waitMs: 0, writeFileSync, appendFileSync: (file, text) => { lines += 1; if (lines > 1) throw Object.assign(new Error('made up'), { code: 'ENOSPC' }); return appendFileSync(file, text); } };
    const { code } = await paid(s, { io });
    rescued.push(path.join(os.tmpdir(), `archetype-sentence-print-${Date.parse('2026-12-27T18:00:00Z')}`));
    expect([code, s.t.made.length]).toEqual([EXIT.stopped, 1]);
    expect(JSON.parse(readFileSync(path.join(s.print, 'counts.json'), 'utf8')).sets[0].counts).toMatchObject({ planned: 22, answered: 1, askedNoAnswer: 0, neverAsked: 21 });
    // the file itself holds the asked line alone: whoever finishes the sitting never asks that call again
    const onDisk = readLedgerOf(readFileSync(path.join(s.print, LEDGER_FILES.calls), 'utf8'));
    expect([onDisk.asked.size, onDisk.answers.size, onDisk.gaps.length]).toEqual([1, 0, 1]);
  });
  it('A WRITE THAT BROKE HALF WAY IS TRIED AGAIN ON A LINE OF ITS OWN: the half line is one torn line, and the whole line after it is read', async () => {
    const s = sittingOf();
    let broke = false;
    const io = { waitMs: 0, writeFileSync, appendFileSync: (file, text) => {
      if (!broke && String(file).endsWith(LEDGER_FILES.calls) && text.includes('"k":"answer"')) { broke = true; appendFileSync(file, text.slice(0, 25)); throw Object.assign(new Error('made up'), { code: 'EIO' }); }
      return appendFileSync(file, text);
    } };
    const { code } = await paid(s, { io });
    expect([code, broke]).toEqual([0, true]);
    const ledger = readLedgerOf(readFileSync(path.join(s.print, LEDGER_FILES.calls), 'utf8'));
    // joined to the half line, the first answer would be lost: 21 answers, and a call "asked with no answer" that had one
    expect([ledger.torn, ledger.asked.size, ledger.answers.size, ledger.gaps]).toEqual([1, 22, 22, []]);
  });
  it(`A SITTING STOPS when its judge fails ${HALT_AFTER} calls in a row, so the calls never made can be finished`, async () => {
    const s = sittingOf('tf1', { rule: () => ({ status: 503 }) });
    const { code, lines } = await paid(s);
    expect(code).toBe(EXIT.stopped);
    expect(lines).toContain('STOPPED part way: the judge failed 3 calls in a row. Do not start it again: only the calls never made may be finished, on the exam owner\'s word.');
    expect([s.t.made.length, s.j.made.length]).toEqual([3, 3]);
    const judge = readLedgerOf(readFileSync(path.join(s.print, LEDGER_FILES.judge), 'utf8'));
    expect([...judge.answers.values()].map((r) => [r.state, r.flag])).toEqual([['failed', true], ['failed', true], ['failed', true]]);
  });
  it('two failed judge calls and then a good one do not stop a sitting', async () => {
    let k = 0;
    const s = sittingOf('dv1', { rule: () => { k += 1; return k <= 2 || k === 4 || k === 5 ? { status: 503 } : judgeAnswerOf(); } });
    const { code } = await paid(s);
    expect([code, s.t.made.length, s.j.made.length]).toEqual([EXIT.ok, 18, 18]);
  });
  it(`A HALT IS TAKEN ONLY WHERE A CALL IS STILL TO MAKE: ${HALT_AFTER} failed calls that end the pack leave a whole sitting, and with one call left they stop it`, async () => {
    const whole = sittingOf();
    await paid(whole);
    const order = whole.t.made.map((m) => m.call);
    expect(order.length).toBe(22);
    const failing = (calls) => new Map(calls.map((call) => [call, { fail: 'model_error_529' }]));
    // the pack's last three calls fail: every call was made, so the sitting is finished, with three calls counted as failed
    const last = sittingOf('tf1', { script: failing(order.slice(-HALT_AFTER)) });
    const ended = await paid(last);
    expect([ended.code, last.t.made.length, ended.lines.at(-1)]).toEqual([EXIT.ok, 22, 'Finished: every planned call was made.']);
    expect(JSON.parse(readFileSync(path.join(last.print, 'end.json'), 'utf8'))).toMatchObject({ state: 'finished', code: null, sentenceCalls: 22 });
    expect(readFileSync(last.dry.countsPath, 'utf8')).not.toContain('STOPPED part way');
    // the three before the last one fail: one call is left, and it is not made
    const one = sittingOf('tf1', { script: failing(order.slice(-HALT_AFTER - 1, -1)) });
    const stopped = await paid(one);
    expect([stopped.code, one.t.made.length]).toEqual([EXIT.stopped, 21]);
    expect(JSON.parse(readFileSync(path.join(one.print, 'end.json'), 'utf8'))).toMatchObject({ state: 'stopped', code: 'call_failures', sentenceCalls: 21 });
  });
  it('the same for the judge: its last three calls failing leave a whole sitting, three flags and no stop; with a call left the sitting stops before it', async () => {
    const whole = sittingOf();
    await paid(whole);
    const n = whole.j.made.length;
    expect(n).toBeGreaterThan(HALT_AFTER + 1);
    const failingFrom = (from, to) => { let k = 0; return () => { k += 1; return k >= from && k <= to ? { status: 503 } : judgeAnswerOf(); }; };
    const last = sittingOf('tf1', { rule: failingFrom(n - HALT_AFTER + 1, n) });
    const ended = await paid(last);
    expect([ended.code, last.t.made.length, last.j.made.length, ended.lines.at(-1)]).toEqual([EXIT.ok, 22, n, 'Finished: every planned call was made.']);
    const judged = readLedgerOf(readFileSync(path.join(last.print, LEDGER_FILES.judge), 'utf8'));
    expect([...judged.answers.values()].filter((r) => r.state === 'failed' && r.flag === true).length).toBe(HALT_AFTER);
    const one = sittingOf('tf1', { rule: failingFrom(n - HALT_AFTER, n - 1) });
    const stopped = await paid(one);
    expect([stopped.code, one.j.made.length]).toEqual([EXIT.stopped, n - 1]);
    expect(JSON.parse(readFileSync(path.join(one.print, 'end.json'), 'utf8'))).toMatchObject({ state: 'stopped', code: 'judge_failures' });
  });
  it('IN PRACTICE a judge that cannot be reached is asked no more in that round, and the other judge and the sentences go on', async () => {
    const p = practiceOf({ rule: ({ model }) => (model === 'made-up/judge-two' ? { throws: true } : judgeAnswerOf()) });
    const { code, lines } = await run(['practice', '--snapshot', p.prices, '--print', p.print, '--founder-said-go', 'practice-1'], p.dry, { now: p.t.clock.now });
    expect(code).toBe(EXIT.ok);
    expect(lines).toContain('  the judge second failed 3 calls in a row: it is asked no more in this round');
    expect(p.j.made.filter((m) => m.model === 'made-up/judge-two').length).toBe(3);
    expect(p.j.made.filter((m) => m.model === 'made-up/judge-one').length).toBe(30 + p.t.made.length);
    expect(lines).toContain('the trial, judge second: caught 0 of 20; clean flagged 0 of 10; unreadable 0; failed 3; meets the bar: no');
    const page = readFileSync(p.dry.countsPath, 'utf8');
    expect(page).toContain('| second | `made-up/judge-two` | 0 |');
    // A ROUND THAT LEFT A JUDGE OUT DOES NOT SAY "every planned call was made": the screen and the page both say which judge
    expect(lines.at(-1)).toBe('Finished, with a judge left out: every sentence call was made. The judge second failed 3 calls in a row and was asked no more; the calls it was not asked are counted as not asked.');
    expect(lines).not.toContain('Finished: every planned call was made.');
    expect(page).toContain('**Finished, with a judge left out:** every sentence call was made. The judge `second` failed calls in a row and was asked no more: the calls it was not asked are counted below as not asked.');
    expect(page).not.toContain('**Finished:**');
    expect(JSON.parse(readFileSync(path.join(p.print, 'end.json'), 'utf8'))).toMatchObject({ state: 'finished', judgesStopped: ['second'] });
    // the screen's line says whose each count is, and how many that judge was not asked
    const shownCalls = p.j.made.filter((m) => m.model === 'made-up/judge-one').length - 30;
    expect(lines.filter((l) => l.startsWith('practice ')).every((l) => /; flagged by judge first \d+, by judge second \d+ \(not asked \d+\)$/.test(l))).toBe(true);
    expect(shownCalls).toBeGreaterThan(0);
    expect(page.startsWith('# The archetype\'s own sentence (task 6.1): practice round 1: a DRY RUN on made-up rows with a made-up model\n')).toBe(true);
  });
  it('PRACTICE\'S CAP IS $2 A ROUND AND A SITTING\'S $5: the most a run can cost is printed before the first call, and never above its cap', async () => {
    const p = practiceOf();
    const free = await run(['practice', '--snapshot', p.prices, '--print', p.print], p.dry);
    const most = free.lines.find((l) => l.includes('the most it can cost'));
    expect(most).toMatch(/^ {2}the most it can cost {2}\$2\.00 \(by its size limits \$\d+\.\d\d; the cap \$2\.00\)$/);
    expect(free.lines.at(-1)).toBe('Everything loaded. Nothing was spent: a paid run needs --founder-said-go practice-1');
    expect([free.code, p.t.made.length, p.j.made.length, existsSync(p.print)]).toEqual([0, 0, 0, false]);
    const s = sittingOf();
    const sitting = await run(['sitting', s.file, '--print', s.print], s.dry);
    expect(sitting.lines.find((l) => l.includes('the most it can cost'))).toMatch(/\(by its size limits \$1\.\d\d; the cap \$5\.00\)$/);
    expect(sitting.lines.at(-1)).toBe(`Everything loaded. Nothing was spent: a paid run needs --founder-said-go ${s.go}`);
  });
  it('a made-up run writes its files into the print and nowhere in the repository, and takes the sentence\'s key out of the process whatever happened', async () => {
    const s = sittingOf();
    const env = { CLAUDE_API_KEY: 'made-up-1', OPENROUTER_API_KEY: 'made-up-2', PATH: 'kept' };
    const { code, lines } = await paid(s, { env });
    expect(code).toBe(0);
    expect(Object.keys(env)).toEqual(['PATH']);
    expect(lines).toContain('  variables removed from this process, by name: CLAUDE_API_KEY, OPENROUTER_API_KEY');
    expect(lines.join('\n')).not.toMatch(/made-up-[12]/);
    expect(readdirSync(s.print).sort()).toEqual(['calls.jsonl', 'counts.json', 'counts.md', 'end.json', 'judge.jsonl', 'load.txt', 'started.json']);
    expect(readFileSync(path.join(s.print, 'counts.md'), 'utf8')).toBe(readFileSync(s.dry.countsPath, 'utf8'));
    expect(JSON.parse(readFileSync(path.join(s.print, 'started.json'), 'utf8'))).toMatchObject({ madeUp: true, mode: 'sitting', go: s.go, capUsd: 5, own: OWN, source: { sha256: s.pack.expected.sha256 } });
  });
  it('a key that is in the process while the calls run is out of it when the run ends, and also when the run breaks part way', async () => {
    // a paid run puts the sentence's key into the process for the form's adapter; here a made-up turn puts a made-up one there
    const s = sittingOf();
    const env = {};
    const turn = async (args, about) => { env.CLAUDE_API_KEY = 'made-up-1'; return s.t.turn(args, about); };
    const ended = await run(['sitting', s.file, '--print', s.print, '--founder-said-go', s.go], { ...s.dry, turn }, { now: s.t.clock.now, env });
    expect([ended.code, s.t.made.length, Object.hasOwn(env, 'CLAUDE_API_KEY')]).toEqual([0, 22, false]);
    const b = sittingOf();
    const env2 = {};
    let asked = 0;
    const breaking = async (args, about) => { env2.CLAUDE_API_KEY = 'made-up-1'; asked += 1; return b.t.turn(args, about); };
    const clock = () => { if (asked >= 3) throw new Error('made up: the clock breaks'); return b.t.clock.now(); };
    const broke = await run(['sitting', b.file, '--print', b.print, '--founder-said-go', b.go], { ...b.dry, turn: breaking }, { now: clock, env: env2 });
    expect(broke.code).toBe(EXIT.stopped);
    expect(broke.lines.at(-1)).toMatch(/^FAILED: the runner itself \(Error\), after the calls started\. Calls made \d+; spent \$0\.\d{4} of the \$5\.00 cap\. Do not start it again: only calls never made may be finished, on the exam owner's word\.$/);
    expect([asked, Object.hasOwn(env2, 'CLAUDE_API_KEY'), existsSync(`${b.file}.spent`)]).toEqual([3, false, true]);
  });
  it('the key is out of the process BEFORE the counts are written, not only when the run ends', async () => {
    const s = sittingOf();
    const env = {};
    const turn = async (args, about) => { env.CLAUDE_API_KEY = 'made-up-1'; return s.t.turn(args, about); };
    const atTheCounts = [];
    const io = { waitMs: 0, appendFileSync, writeFileSync: (file, text, o) => { if (/counts[^\\/]*$/.test(String(file))) atTheCounts.push(Object.hasOwn(env, 'CLAUDE_API_KEY')); return writeFileSync(file, text, o); } };
    const { code } = await paid({ ...s, dry: { ...s.dry, turn } }, { io, env });
    expect(code).toBe(0);
    expect(atTheCounts.length).toBeGreaterThanOrEqual(3);
    expect(atTheCounts).toEqual(atTheCounts.map(() => false));
  });
  it('THE CAP HOLDS FOR A JUDGE CALL TOO: a judge call that could pass the cap is not started, and the run stops there', async () => {
    // the second made-up judge reserves far more a call than a sentence call does: under a cap of $0.05 a sentence call fits and its judge call does not
    const judges = { ...MADE_UP_JUDGES, second: { ...MADE_UP_JUDGES.second, confirmed: true } };
    const s = sittingOf('tf1', { judges, sittingPin: madeUpPinOf(OWN, 'second'), capUsd: 0.05 });
    const { code, lines } = await paid(s);
    const end = JSON.parse(readFileSync(path.join(s.print, 'end.json'), 'utf8'));
    expect([code, end.code, s.t.made.length, s.j.made.length]).toEqual([EXIT.stopped, 'cap', 1, 0]);
    expect(end.spentMicro).toBeLessThanOrEqual(50_000);
    expect(lines).toContain('STOPPED part way: the next call could have passed the cap. Do not start it again: only the calls never made may be finished, on the exam owner\'s word.');
    // no line of the judge's ledger was written: not the line before a request either
    expect(existsSync(path.join(s.print, LEDGER_FILES.judge))).toBe(false);
    // the one sentence that was shown and never judged is counted as not asked, and stands on the founder's page as flagged
    expect(readFileSync(s.dry.countsPath, 'utf8')).toContain('| Asked | 0 (not asked: 1; the audit page lists these with the flagged) |');
    expect(lines).toContain('the sitting tf1: calls 1 of 22; first calls 1 of 14: shown in time 1, late 0, refused 0, failed 0; repeat calls 0 of 8: shown in time 0, late 0, refused 0, failed 0; flagged by judge second 0 (not asked 1)');
    // the same pack and judge under the sitting's own cap run to the end
    const whole = sittingOf('tf1', { judges, sittingPin: madeUpPinOf(OWN, 'second') });
    const ran = await paid(whole);
    expect([ran.code, whole.t.made.length, whole.j.made.length > 0]).toEqual([EXIT.ok, 22, true]);
  });
});

describe('finishing a stopped sitting', () => {
  const callsFile = (s) => path.join(s.print, LEDGER_FILES.calls);
  it('the made-up sitting the rows below finish was stopped by its cap, part way', async () => {
    const { s, first } = await stoppedOf();
    const ledger = readLedgerOf(readFileSync(callsFile(s), 'utf8'));
    expect([first.code, JSON.parse(readFileSync(path.join(s.print, 'end.json'), 'utf8')).code]).toEqual([EXIT.stopped, 'cap']);
    expect(ledger.asked.size).toBeGreaterThanOrEqual(1);
    expect(ledger.asked.size).toBeLessThan(22);
    expect(existsSync(path.join(s.print, RUNNING_FILE))).toBe(false); // a stopped run took its own running mark away
  });
  it('A LEDGER CUT OFF IN THE MIDDLE OF A LINE: finishing starts its first line on a line of its own, so the call it asks is in the ledger for whoever reads it next', async () => {
    const { s, fin, finish } = await stoppedOf();
    // the machine stopped in the middle of a write: the last line is half an answer, with no line feed after it
    appendFileSync(callsFile(s), '{"k":"answer","key":"a0');
    const before = readLedgerOf(readFileSync(callsFile(s), 'utf8'));
    expect(before.torn).toBe(1);
    const r = await finish();
    expect([r.code, fin.t.made.length]).toEqual([EXIT.ok, 22 - before.asked.size]);
    const after = readLedgerOf(readFileSync(callsFile(s), 'utf8'));
    // every call the finishing made has its asked line and its answer in the file: the half line swallowed neither
    for (const m of fin.t.made) expect([after.asked.has(m.call), after.answers.has(m.call)], m.call).toEqual([true, true]);
    expect([after.torn, after.asked.size, after.answers.size, after.gaps]).toEqual([1, 22, 22, []]);
    expect(readFileSync(s.dry.countsPath.replace('counts.md', 'counts-finish.md'), 'utf8')).toContain('part 2 (finishing)');
    // so a finishing after that one finds nothing to ask
    const again = { t: dryTurnOf(), j: dryAskOf() };
    const r2 = await run(['finish', s.file, '--print', s.print, '--founder-said-go', `finish-${s.go}`], { ...s.dry, capUsd: undefined, turn: again.t.turn, ask: again.j.ask, countsPath: path.join(s.dir, 'counts-finish-2.md') });
    expect([r2.code, again.t.made.length, again.j.made.length]).toEqual([EXIT.ok, 0, 0]);
  });
  it('A LEDGER THAT CANNOT BE READ IS NOT AN EMPTY ONE: finishing is refused, and no call is asked a second time', async () => {
    const { s, fin, finish } = await stoppedOf();
    const kept = readFileSync(callsFile(s));
    // a folder where the ledger should be: the read fails, and not because nothing is there
    rmSync(callsFile(s)); mkdirSync(callsFile(s));
    const r = await finish();
    expect(r.code).toBe(EXIT.refused);
    expect(r.lines.at(-2)).toMatch(/^REFUSED: the print's sentence ledger cannot be read \(Error E[A-Z]+\)\. Nothing is asked while what was already asked is not known: type the command again$/);
    rmSync(callsFile(s), { recursive: true }); writeFileSync(callsFile(s), kept);
    const judgeFile = path.join(s.print, LEDGER_FILES.judge);
    const keptJudge = existsSync(judgeFile) ? readFileSync(judgeFile) : null;
    rmSync(judgeFile, { force: true }); mkdirSync(judgeFile);
    const r2 = await finish();
    expect(r2.lines.at(-2)).toMatch(/^REFUSED: the print's judge ledger cannot be read \(Error E[A-Z]+\)\. Nothing is asked while what was already asked is not known: type the command again$/);
    expect([fin.t.made.length, fin.j.made.length, existsSync(path.join(s.print, 'end.part2.json'))]).toEqual([0, 0, false]);
    // put back as it was, the finishing runs
    rmSync(judgeFile, { recursive: true }); if (keptJudge !== null) writeFileSync(judgeFile, keptJudge);
    expect((await finish()).code).toBe(EXIT.ok);
  });
  it('A LEDGER THAT IS GONE, in a print whose own end state says calls were made, is not an empty one either', async () => {
    const { s, fin, finish } = await stoppedOf();
    const made = JSON.parse(readFileSync(path.join(s.print, 'end.json'), 'utf8'));
    expect(made.sentenceCalls).toBeGreaterThanOrEqual(1);
    const kept = readFileSync(callsFile(s));
    rmSync(callsFile(s));
    const r = await finish();
    expect([r.code, r.lines.at(-2)]).toEqual([EXIT.refused, `REFUSED: the print's end state says ${made.sentenceCalls} sentence calls were made, and its sentence ledger (calls.jsonl) is not there. Nothing is asked while what was already asked is not known`]);
    writeFileSync(callsFile(s), kept);
    if (made.judgeCalls > 0) {
      const judgeFile = path.join(s.print, LEDGER_FILES.judge);
      const keptJudge = readFileSync(judgeFile);
      rmSync(judgeFile);
      expect((await finish()).lines.at(-2)).toBe(`REFUSED: the print's end state says ${made.judgeCalls} judge calls were made, and its judge ledger (judge.jsonl) is not there. Nothing is asked while what was already asked is not known`);
      writeFileSync(judgeFile, keptJudge);
    }
    // A LEDGER CUT SHORT is the same loss: the file is there, and holds fewer calls than the end state says were made
    const lines = kept.toString('utf8').split('\n').filter((l) => l !== '');
    const lastAsked = lines.map((l) => JSON.parse(l)).findLast((row) => row.k === 'asked').key;
    writeFileSync(callsFile(s), `${lines.filter((l) => JSON.parse(l).key !== lastAsked).join('\n')}\n`);
    expect((await finish()).lines.at(-2)).toBe(`REFUSED: the print's end state says ${made.sentenceCalls} sentence calls were made, and its sentence ledger (calls.jsonl) holds ${made.sentenceCalls - 1}. Nothing is asked while what was already asked is not known`);
    writeFileSync(callsFile(s), '');
    expect((await finish()).lines.at(-2)).toBe(`REFUSED: the print's end state says ${made.sentenceCalls} sentence calls were made, and its sentence ledger (calls.jsonl) holds 0. Nothing is asked while what was already asked is not known`);
    writeFileSync(callsFile(s), kept);
    // an end state nobody can read refuses too
    const endFile = path.join(s.print, 'end.json');
    const keptEnd = readFileSync(endFile);
    writeFileSync(endFile, '{"state":"stop');
    expect((await finish()).lines.at(-2)).toBe('REFUSED: the print\'s end state (end.json) cannot be read. Nothing is asked while what was already asked is not known');
    writeFileSync(endFile, keptEnd);
    expect(fin.t.made.length).toBe(0);
    // a sitting the machine stopped before it wrote a line has no ledger and no end state: it is read as one that asked nothing, and said so
    rmSync(callsFile(s)); rmSync(path.join(s.print, LEDGER_FILES.judge), { force: true }); rmSync(endFile);
    const fresh = await finish();
    expect(fresh.lines).toContain('  the print holds no sentence ledger (calls.jsonl): it is read as a sitting that asked nothing');
    expect([fresh.code, fin.t.made.length]).toEqual([EXIT.ok, 22]);
  });
  it('FINISHING STARTS ONLY ON A SITTING THAT HAS ENDED: a running mark whose process is alive refuses it, and one whose process is gone is taken away', async () => {
    const { s, fin, finish } = await stoppedOf();
    const mark = path.join(s.print, RUNNING_FILE);
    writeFileSync(mark, `${JSON.stringify({ pid: 4242, startedAt: 'made up' })}\n`);
    const asked = [];
    const alive = await finish({ io: { isAlive: (pid) => { asked.push(pid); return true; } } });
    expect([alive.code, alive.lines.at(-2), alive.lines.at(-1)]).toEqual([EXIT.refused, 'REFUSED: a run is still at work on this print (its running mark names process 4242). Finishing starts only once it has ended. If no window is running it any more, delete the file running.json in the print\'s folder and type the command again', 'Nothing was spent.']);
    expect([asked, fin.t.made.length, fin.j.made.length, existsSync(mark)]).toEqual([[4242], 0, 0, true]);
    // a mark nobody can read names no process: it is not taken for a dead one
    for (const text of ['not json', '{}', '{"pid":"4242"}', '{"pid":1.5}']) {
      writeFileSync(mark, text);
      const r = await finish({ io: { isAlive: () => false } });
      expect([r.code, r.lines.at(-2).startsWith('REFUSED: a run is still at work on this print (its running mark names process not known).')], text).toEqual([EXIT.refused, true]);
    }
    expect(fin.t.made.length).toBe(0);
    // the process is gone (the machine or the window stopped it): the finishing goes on, under its own mark, and leaves none
    writeFileSync(mark, `${JSON.stringify({ pid: 4242 })}\n`);
    const seen = [];
    const turn = async (args, about) => { seen.push(JSON.parse(readFileSync(mark, 'utf8')).pid); return fin.t.turn(args, about); };
    const gone = await finish({ turn, io: { isAlive: () => false } });
    expect([gone.code, existsSync(mark), [...new Set(seen)]]).toEqual([EXIT.ok, false, [process.pid]]);
    expect(fin.t.made.length).toBeGreaterThan(0);
  });
  it('finishing writes over nothing: the first part\'s files stay byte for byte, and a second finishing is part 3 beside part 2', async () => {
    const { s, finish } = await stoppedOf();
    const first = filesOf(s.print);
    expect(Object.keys(first)).toEqual(['calls.jsonl', 'counts.json', 'counts.md', 'end.json', 'judge.jsonl', 'load.txt', 'started.json']);
    expect((await finish()).code).toBe(EXIT.ok);
    const second = filesOf(s.print);
    expect(Object.keys(second)).toEqual(['calls.jsonl', 'counts.json', 'counts.md', 'counts.part2.json', 'counts.part2.md', 'end.json', 'end.part2.json', 'judge.jsonl', 'load.part2.txt', 'load.txt', 'started.json']);
    for (const name of ['counts.json', 'counts.md', 'end.json', 'load.txt', 'started.json']) expect(second[name], name).toBe(first[name]);
    // the ledgers are added to and never rewritten: what the first part wrote is the start of what is there now
    for (const name of ['calls.jsonl', 'judge.jsonl']) expect(second[name].startsWith(first[name]), name).toBe(true);
    expect(JSON.parse(second['end.part2.json'])).toMatchObject({ state: 'finished', part: 2 });
    // a second finishing (nothing is left to ask) writes part 3, and part 2 stays as it is
    const r3 = await finish({ countsPath: path.join(s.dir, 'counts-finish-3.md') });
    const third = filesOf(s.print);
    expect(r3.code).toBe(EXIT.ok);
    expect(Object.keys(third).filter((name) => name.includes('part3'))).toEqual(['counts.part3.json', 'counts.part3.md', 'end.part3.json', 'load.part3.txt']);
    for (const name of Object.keys(second)) expect(third[name], name).toBe(second[name]);
    expect(JSON.parse(third['end.part3.json'])).toMatchObject({ state: 'finished', part: 3 });
    expect(readFileSync(path.join(s.dir, 'counts-finish-3.md'), 'utf8')).toContain('part 3 (finishing)');
  });
  it('THE CAP IS THE SITTING\'S, NOT THE PART\'S: finishing under a cap the first part used up makes no call, and stops again', async () => {
    const { s, fin, finish } = await stoppedOf();
    const r = await finish({ capUsd: 0.05 });
    expect([r.code, fin.t.made.length, fin.j.made.length]).toEqual([EXIT.stopped, 0, 0]);
    expect(JSON.parse(readFileSync(path.join(s.print, 'end.part2.json'), 'utf8'))).toMatchObject({ state: 'stopped', code: 'cap', part: 2 });
    expect(r.lines.find((l) => l.includes('the most it can cost'))).toMatch(/the cap \$0\.05, less what the print already spent\)$/);
  });
  it('finishing runs on the same commit, the same versions and the same judge row as the print\'s first file says: each alone refuses it', async () => {
    const { s, fin, finish } = await stoppedOf();
    const file = path.join(s.print, 'started.json');
    const started = JSON.parse(readFileSync(file, 'utf8'));
    const differs = 'REFUSED: finishing runs on the same commit and versions as the print\'s own first file says, and this checkout differs';
    const tried = async (change) => { writeFileSync(file, JSON.stringify({ ...started, ...change })); const r = await finish(); return [r.code, r.lines.at(-2)]; };
    // the right versions under another commit; the right commit under one other version; each is refused
    expect(await tried({ commit: '0'.repeat(40) })).toEqual([EXIT.refused, differs]);
    expect(await tried({ own: { ...started.own, checks: 'archetype-sentence-checks/0' } })).toEqual([EXIT.refused, differs]);
    expect(await tried({ own: { ...started.own, judgeWords: 'archetype-sentence-judge/1:000000000000' } })).toEqual([EXIT.refused, differs]);
    // the same commit and versions, and a judge row with another setting
    const judgeDiffers = 'REFUSED: finishing asks the same judge, with the same settings, as the print\'s own first file says, and this checkout\'s judge row differs';
    expect(await tried({ judgeRows: [{ ...started.judgeRows[0], maxOutputTokens: started.judgeRows[0].maxOutputTokens + 100 }] })).toEqual([EXIT.refused, judgeDiffers]);
    expect(await tried({ judgeRows: [] })).toEqual([EXIT.refused, judgeDiffers]);
    expect(fin.t.made.length + fin.j.made.length).toBe(0);
    // the first file as it was written: the finishing runs
    expect((await tried({}))[0]).toBe(EXIT.ok);
    expect(fin.t.made.length).toBeGreaterThan(0);
  });
  it('A FINISHING WHOSE JUDGE IS DOWN stops where its fourth judge call would start: three failed calls in a row halt a sitting, in whichever part', async () => {
    // a whole sitting that the machine stopped before its end state, with its judge ledger gone: every shown sentence
    // is stored, and each is still to be judged
    const s = sittingOf();
    expect((await paid(s)).code).toBe(EXIT.ok);
    rmSync(path.join(s.print, 'end.json')); rmSync(path.join(s.print, LEDGER_FILES.judge));
    const fin = { t: dryTurnOf(), j: dryAskOf(() => ({ status: 500 })) };
    const r = await run(['finish', s.file, '--print', s.print, '--founder-said-go', `finish-${s.go}`], { ...s.dry, turn: fin.t.turn, ask: fin.j.ask, countsPath: path.join(s.dir, 'counts-finish.md') }, { now: fin.t.clock.now });
    // no sentence is asked again; the judge is asked three times, fails three times, and the fourth call is not started
    expect([r.code, fin.t.made.length, fin.j.made.length]).toEqual([EXIT.stopped, 0, HALT_AFTER]);
    expect(JSON.parse(readFileSync(path.join(s.print, 'end.part2.json'), 'utf8'))).toMatchObject({ state: 'stopped', code: 'judge_failures', part: 2, judgeCalls: HALT_AFTER });
  });
});

describe('one counts page for a round, a sitting or a finishing', () => {
  it('a page of the same name is looked for whatever day it is dated: a practice round is run once, and the other round is not held up by it', async () => {
    const p = practiceOf({ stocks: STOCKS_FOR_THREE_ROUNDS });
    const args = ['practice', '--snapshot', p.prices, '--print', p.print];
    // yesterday's page of round 1, in the folder this run's page goes to
    writeFileSync(path.join(p.dir, '20261227_ARCHETYPE_SENTENCE_PRACTICE_ROUND_1_COUNTS.md'), 'an earlier round 1\n');
    const r1 = await run([...args, '--founder-said-go', 'practice-1'], p.dry, { now: p.t.clock.now });
    expect([r1.code, r1.lines.at(-2)]).toEqual([EXIT.refused, 'REFUSED: a counts page is already there (20261227_ARCHETYPE_SENTENCE_PRACTICE_ROUND_1_COUNTS.md). Move it first: it is not written over, and a practice round is run once (a new trial takes a new slice: the next round)']);
    expect([p.t.made.length, p.j.made.length, existsSync(p.print)]).toEqual([0, 0, false]);
    // without the go it is said too: the free check finds what the paid run would be refused for
    expect((await run(args, p.dry)).lines.at(-2)).toMatch(/^REFUSED: a counts page is already there \(20261227_/);
    // round 2's page is another name, and round 3's: round 1's page holds neither up
    for (const round of ['2', '3']) {
      const other = await run([...args, '--round', round], p.dry);
      expect([other.code, other.lines.at(-1)], round).toEqual([EXIT.ok, `Everything loaded. Nothing was spent: a paid run needs --founder-said-go practice-${round}`]);
    }
    // and with round 1's page moved away, round 1 runs
    rmSync(path.join(p.dir, '20261227_ARCHETYPE_SENTENCE_PRACTICE_ROUND_1_COUNTS.md'));
    expect(pagesNamedOf(p.dir, 'ARCHETYPE_SENTENCE_PRACTICE_ROUND_1_COUNTS')).toEqual([]);
    expect((await run([...args, '--founder-said-go', 'practice-1'], p.dry, { now: p.t.clock.now })).code).toBe(EXIT.ok);
  });
  it('ROUND 3 RUNS WHOLE under its own go, on both judges, and its page is its own; a sentence that calls the player\'s plans its own is refused, and the page names the new reason', async () => {
    const p = practiceOf({ stocks: STOCKS_FOR_THREE_ROUNDS, script: new Map([['q001.1', { sentence: 'My other plans are not in its sector.' }], ['q002.1', { sentence: 'It is new to my sector.' }]]) });
    const { code, lines } = await run(['practice', '--snapshot', p.prices, '--print', p.print, '--round', '3', '--founder-said-go', 'practice-3'], p.dry, { now: p.t.clock.now });
    expect([code, lines.at(-1)]).toEqual([EXIT.ok, 'Finished: every planned call was made.']);
    const page = readFileSync(p.dry.countsPath, 'utf8');
    expect(page.startsWith('# The archetype\'s own sentence (task 6.1): practice round 3: a DRY RUN on made-up rows with a made-up model\n')).toBe(true);
    // three rows of each of the eight weighted codes and the one more a family (T9, D8 have made-up rows here), and the two fixtures
    expect(p.t.made).toHaveLength((9 * 3) + (8 * 3) + 2);
    // the trial on both judges, then the shown sentences, each read by both: the two refused ones are read by neither
    for (const model of ['made-up/judge-one', 'made-up/judge-two']) expect(p.j.made.filter((m) => m.model === model)).toHaveLength(30 + p.t.made.length - 2);
    expect(page).toContain('First calls: not_its_own/plans 1, not_its_own/sector 1. Repeat calls: none.');
    // the trial's table gives the new kind a column of its own, last of the four
    expect(page).toContain('| wrong_direction | number_tied_wrong | outside_fact | plans_called_own | Clean flagged of 10 |');
    expect(JSON.parse(readFileSync(path.join(p.print, 'end.json'), 'utf8'))).toMatchObject({ state: 'finished', judgesStopped: [] });
  });
  /** Round 4's arguments and its made-up night, and the packets its model is handed. */
  const roundFourOf = ({ stocks = STOCKS_FOR_THREE_ROUNDS, ...extra } = {}) => {
    const p = practiceOf({ stocks, ...extra });
    const packets = [];
    const turn = p.dry.turn;
    p.dry.turn = (request, about) => { packets.push(JSON.parse(request.user)); return turn(request, about); };
    return { p, packets, args: ['practice', '--snapshot', p.prices, '--print', p.print, '--round', '4'] };
  };
  const NO_TRIAL = '**No planted-fault trial was run in this round.** The exam\'s owner takes round 3\'s trial as the bar for the judge named above.';
  it('ROUND 4, THE FREE CHECK: it loads the Trend Follower\'s 26 rows alone, says there is no trial, and ends on "Everything loaded" with the go practice-4', async () => {
    const { p, args } = roundFourOf();
    const { code, lines } = await run(args, p.dry);
    expect([code, lines.at(-1)]).toEqual([EXIT.ok, 'Everything loaded. Nothing was spent: a paid run needs --founder-said-go practice-4']);
    expect(lines).toContain('  tf1: by line code, rows and taken for round 4: T1 15/3, T2 30/1, T3 30/0, T4 15/6, T5 45/4, T6 30/6, T7 15/3, T8 15/3, T9 15/0');
    expect(lines).toContain('  the planted-fault trial: none in this round');
    expect(lines.filter((l) => l.includes('dv1') || /planted and \d+ clean/.test(l))).toEqual([]);
    expect(lines.find((l) => l.includes('the most it can cost'))).toMatch(/the cap \$2\.00\)$/);
    expect([p.t.made.length, p.j.made.length, existsSync(p.print)]).toEqual([0, 0, false]);
  });
  it('ROUND 4 RUNS WHOLE under its own go: 26 sentence calls, all the Trend Follower\'s, none on a stock an earlier round took; the second judge alone; no fixture call and no trial', async () => {
    const { p, packets, args } = roundFourOf({ approvedOf: (family) => family === 'tf1', script: new Map([['p001.1', { sentence: 'Its trend is up, which means the move has help.' }], ['p002.1', { sentence: 'Its volume is too light for me.' }]]) });
    const { code, lines } = await run([...args, '--founder-said-go', 'practice-4'], p.dry, { now: p.t.clock.now });
    expect([code, lines.at(-1)]).toEqual([EXIT.ok, 'Finished: every planned call was made.']);
    expect(p.t.made.map((m) => m.call)).toEqual(Array.from({ length: 26 }, (_, k) => `p${String(k + 1).padStart(3, '0')}.1`));
    expect(new Set(packets.map((packet) => packet.family))).toEqual(new Set(['tf1']));
    // what was called, from the round's own ledger, against the deal of the same night: a packet names no stock, so each call's
    // packet is held to the one of its place in round 4's deal, and the deal's stocks to those of rounds 1 to 3
    const records = [...readLedgerOf(readFileSync(path.join(p.print, LEDGER_FILES.calls), 'utf8')).answers.values()];
    const countOf = (codes) => codes.reduce((n, code) => ({ ...n, [code]: (n[code] ?? 0) + 1 }), {});
    expect(countOf(records.map((r) => r.code))).toEqual({ T1: 3, T2: 1, T4: 6, T5: 4, T6: 6, T7: 3, T8: 3 });
    const { groups } = groupsOf('tf1', madeUpPracticeRowsOf(STOCKS_FOR_THREE_ROUNDS).tf1);
    const dealt = roundCasesOf('tf1', groups, 4, 'p').cases;
    expect(records.map((r) => r.packet)).toEqual(loadOf(dealt, { window: 'practice' }).loaded.map((c) => c.packet));
    const called = dealt.map((c) => c.row.symbol);
    const earlier = [1, 2, 3].flatMap((round) => roundCasesOf('tf1', groups, round, 'p').cases.map((c) => c.row.symbol));
    expect([new Set(called).size, called.filter((symbol) => earlier.includes(symbol))]).toEqual([26, []]);
    // the second judge reads the 24 shown sentences, and nobody reads anything else
    expect(p.j.made.map((m) => m.model)).toEqual(Array.from({ length: 24 }, () => 'made-up/judge-two'));
    // the print holds no trial, and the page says why in one line; it gives shown and refused by line code and by answer
    expect(existsSync(path.join(p.print, 'trial.json'))).toBe(false);
    const page = readFileSync(p.dry.countsPath, 'utf8');
    expect(page.startsWith('# The archetype\'s own sentence (task 6.1): practice round 4: a DRY RUN on made-up rows with a made-up model\n')).toBe(true);
    expect(page.split('\n').filter((l) => l.includes('trial'))).toEqual([NO_TRIAL]);
    expect(page).toContain('First calls: own_conclusion/follows 1, own_conclusion/judges 1. Repeat calls: none.');
    expect(page).toContain([
      '| T1 | found | 3 | 3 | 1 | 1 | 0 | 2 | 0 | 0 |', '| T2 | found | 1 | 1 | 1 | 1 | 0 | 0 | 0 | 0 |', '| T4 | waiting | 6 | 6 | 6 | 6 | 0 | 0 | 0 | 0 |', '| T5 | waiting | 4 | 4 | 4 | 4 | 0 | 0 | 0 | 0 |',
      '| T6 | waiting | 6 | 6 | 6 | 6 | 0 | 0 | 0 | 0 |', '| T7 | nothing yet | 3 | 3 | 3 | 3 | 0 | 0 | 0 | 0 |', '| T8 | nothing yet | 3 | 3 | 3 | 3 | 0 | 0 | 0 | 0 |', '',
    ].join('\n'));
    for (const row of ['| found | 4 | 4 | 2 | 2 | 0 | 2 | 0 |', '| waiting | 16 | 16 | 16 | 16 | 0 | 0 | 0 |', '| nothing yet | 6 | 6 | 6 | 6 | 0 | 0 | 0 |']) expect(page).toContain(`${row}\n`);
    expect(page).not.toMatch(/dv1|made-up\/judge-one|\bD\d\b|fixture/);
    expect(JSON.parse(readFileSync(path.join(p.print, 'end.json'), 'utf8'))).toMatchObject({ state: 'finished', sentenceCalls: 26, judgeCalls: 24, judgesStopped: [] });
    expect(JSON.parse(readFileSync(path.join(p.print, 'counts.json'), 'utf8')).trial).toBe(null);
  });
  it('ROUND 4 WITH A GROUP THAT CANNOT GIVE ITS COUNT IS REFUSED BEFORE A CALL, with the go and without it: it says which group and how many it holds', async () => {
    const { p, args } = roundFourOf({ stocks: STOCKS_FOR_THREE_ROUNDS - 1 });
    const refusal = 'REFUSED: practice round 4 cannot be dealt whole: tf1 T4 holds 14 rows and can give 5 of the 6 asked (a stock an earlier round took is passed over)';
    for (const argv of [args, [...args, '--founder-said-go', 'practice-4']]) {
      const { code, lines } = await run(argv, p.dry, { now: p.t.clock.now });
      expect([code, lines.at(-2), lines.at(-1)]).toEqual([EXIT.refused, refusal, 'Nothing was spent.']);
    }
    expect([p.t.made.length, p.j.made.length, existsSync(p.print), existsSync(p.dry.countsPath)]).toEqual([0, 0, false, false]);
    // more than one short group: each is named
    const narrow = roundFourOf({ stocks: STOCKS_A_ROW });
    expect((await run(narrow.args, narrow.p.dry)).lines.at(-2)).toBe('REFUSED: practice round 4 cannot be dealt whole: tf1 T1 holds 7 rows and can give 0 of the 3 asked; tf1 T4 holds 7 rows and can give 0 of the 6 asked; tf1 T6 holds 14 rows and can give 5 of the 6 asked; tf1 T7 holds 7 rows and can give 0 of the 3 asked; tf1 T8 holds 7 rows and can give 0 of the 3 asked (a stock an earlier round took is passed over)');
  });
  it('A PAGE THAT IS ALREADY THERE STOPS ROUND 4 TOO, and it is not told of a next round\'s trial: there is none after it', async () => {
    const { p, args } = roundFourOf();
    writeFileSync(path.join(p.dir, '20261231_ARCHETYPE_SENTENCE_PRACTICE_ROUND_4_COUNTS.md'), 'an earlier round 4\n');
    const { code, lines } = await run(args, p.dry);
    expect([code, lines.at(-2)]).toEqual([EXIT.refused, 'REFUSED: a counts page is already there (20261231_ARCHETYPE_SENTENCE_PRACTICE_ROUND_4_COUNTS.md). Move it first: it is not written over, and a practice round is run once']);
  });
  it('ROUND 4 NEEDS THE TREND FOLLOWER\'S TEXT APPROVED (and no other: the round above runs on that one alone)', async () => {
    const { p, args } = roundFourOf({ approvedOf: (family) => family !== 'tf1' });
    const { code, lines } = await run([...args, '--founder-said-go', 'practice-4'], p.dry, { now: p.t.clock.now });
    expect([code, lines.at(-2)]).toEqual([EXIT.refused, 'REFUSED: the "what it weighs" text is not approved for tf1. A paid run of any kind is refused until it is']);
    expect([p.t.made.length, p.j.made.length, existsSync(p.print)]).toEqual([0, 0, false]);
  });
  it('ONLY A ROUND WITH NO TRIAL SAYS SO: a sitting has none either, and its page has no word on one', async () => {
    const s = sittingOf();
    expect((await paid(s)).code).toBe(EXIT.ok);
    expect(readFileSync(s.dry.countsPath, 'utf8')).not.toMatch(/trial/i);
  });
  it('a page\'s name is its day and its own name, whole: another round\'s, a part\'s, or a file with no day in front is no page of it', () => {
    const dir = path.join(TMP, 'pages'); mkdirSync(dir);
    const name = 'ARCHETYPE_SENTENCE_SITTING_TF1_A_COUNTS';
    for (const file of [`20261231_${name}.md`, `20270102_${name}.md`, `20261231_${name}_PART2.md`, `20261231_ARCHETYPE_SENTENCE_SITTING_DV1_A_COUNTS.md`, `${name}.md`, `notes_${name}.md`, `2026123_${name}.md`, `20261231_${name}.md.bak`, `20261231_X_${name}.md`]) writeFileSync(path.join(dir, file), 'x');
    expect(pagesNamedOf(dir, name)).toEqual([`20261231_${name}.md`, `20270102_${name}.md`]);
    expect(pagesNamedOf(dir, `${name}_PART2`)).toEqual([`20261231_${name}_PART2.md`]);
    expect(pagesNamedOf(path.join(dir, 'not-there'), name)).toEqual([]);
  });
  it('a sitting\'s page of another day stops a second sitting of that name, and a wrong file is called a wrong file first', async () => {
    const s = sittingOf();
    const pageName = `ARCHETYPE_SENTENCE_${s.go.toUpperCase().replace(/-/g, '_')}_COUNTS`;
    writeFileSync(path.join(s.dir, `20261230_${pageName}.md`), 'an earlier page\n');
    const r = await paid(s);
    expect([r.code, r.lines.at(-2)]).toEqual([EXIT.refused, `REFUSED: a counts page is already there (20261230_${pageName}.md). Move it first: it is not written over`]);
    expect([s.t.made.length, existsSync(`${s.file}.spent`), existsSync(s.print)]).toEqual([0, false, false]);
    // the same folder, and a file that is not the pack: the file is what is wrong, and that is what is said
    const other = path.join(s.dir, 'another-file.json');
    writeFileSync(other, Buffer.concat([s.pack.bytes, Buffer.from(' ')]));
    const wrong = await run(['sitting', other, '--print', s.print, '--founder-said-go', s.go], s.dry);
    expect(wrong.lines.at(-2)).toMatch(/^REFUSED: this is not the pack: it is \d+ bytes, and the pack is \d+$/);
  });
  it('THE PAGE IS MADE, NEVER WRITTEN OVER: a page that lands while the run is at work stays as it is, and the run says its own was not written', async () => {
    const s = sittingOf();
    let landed = false;
    const turn = async (args, about) => { if (!landed) { landed = true; writeFileSync(s.dry.countsPath, 'another run\'s page\n'); } return s.t.turn(args, about); };
    const { code, lines } = await paid({ ...s, dry: { ...s.dry, turn } }, { io: { waitMs: 0 } });
    expect(readFileSync(s.dry.countsPath, 'utf8')).toBe('another run\'s page\n');
    expect([code, s.t.made.length]).toEqual([EXIT.stopped, 22]);
    expect(lines).toContain('the counts page was NOT written. Its text is counts.md, in the print');
    expect(lines).toContain('NOT WRITTEN: counts.md (Error EEXIST)');
    expect(readFileSync(path.join(s.print, 'counts.md'), 'utf8')).toContain('# The archetype\'s own sentence (task 6.1): the sitting on made-up-tf1-');
  });
});

describe('what a run prints before its first call, and what it is handed', () => {
  it('dollars on the screen are rounded UP to the cent: a printed "most" is never under the true bound', () => {
    expect([0.0301, 0.03, 0.039999, 2, 0, 0.001, 1.005, 0.1 + 0.2, 4.999999999].map(upToTheCent)).toEqual(['0.04', '0.03', '0.04', '2.00', '0.00', '0.01', '1.01', '0.30', '5.00']);
  });
  it('the most a run can cost, as printed, is the sum of every call\'s ceiling rounded up, and the cap\'s own share rounded up too', async () => {
    const differs = [];
    for (const [family, judgeName] of [['tf1', 'first'], ['dv1', 'first'], ['tf1', 'second'], ['dv1', 'second']]) {
      const judges = { ...MADE_UP_JUDGES, second: { ...MADE_UP_JUDGES.second, confirmed: true } };
      const s = sittingOf(family, { judges, sittingPin: madeUpPinOf(OWN, judgeName) });
      const judge = judges[judgeName];
      // every ceiling, made here from the pieces: each sentence call's, and its judge call's on the longest sentence there can be
      const calls = callsOf(loadOf(madeUpPackOf(family).cases, { window: 'exam', lastNight: MADE_UP_LAST_NIGHT }).loaded);
      expect(calls.length).toBe(s.pack.expected.calls);
      const longest = 'x'.repeat(4 * SENTENCE_MAX_CHARS);
      const micro = calls.reduce((sum, c) => sum + sentenceCeilingOf(requestOf(c.family, c.packet)).callMicro
        + judgeCeilingOf({ bodyText: JSON.stringify(judgeBodyOf({ judge, system: judgeWordsOf(c.family), user: judgeUserOf(c.packet, longest) })), judge }).callMicro, 0);
      const usd = micro / 1e6;
      const up = (Math.ceil((usd * 100) - 1e-9) / 100).toFixed(2);
      if (up !== usd.toFixed(2)) differs.push(`${family}/${judgeName}`);
      const line = (await run(['sitting', s.file, '--print', s.print], s.dry)).lines.find((l) => l.includes('the most it can cost'));
      expect(line, `${family}/${judgeName}`).toBe(`  the most it can cost  $${up} (by its size limits $${up}; the cap $5.00)`);
    }
    // at least one of the four is a sum that rounding to the nearest cent would print too low
    expect(differs.length).toBeGreaterThanOrEqual(1);
    // and under a cap that is no whole cent, the most is the cap's share, rounded up
    const small = sittingOf('tf1', { capUsd: 0.0333 });
    expect((await run(['sitting', small.file, '--print', small.print], small.dry)).lines.find((l) => l.includes('the most it can cost'))).toMatch(/^ {2}the most it can cost {2}\$0\.04 \(by its size limits \$\d+\.\d\d; the cap \$0\.03\)$/);
  });
  it('THE LINE BEFORE THE REQUEST: when the model is called its asked line is already in the ledger, and when the judge is called so is the judge\'s', async () => {
    const s = sittingOf();
    const gaps = { sentence: [], judge: [] };
    const gapsOf = (name) => { try { return readLedgerOf(readFileSync(path.join(s.print, name), 'utf8')).gaps; } catch { return null; } };
    const turn = async (args, about) => { gaps.sentence.push([about.call, gapsOf(LEDGER_FILES.calls)]); return s.t.turn(args, about); };
    const j = dryAskOf(() => { gaps.judge.push(gapsOf(LEDGER_FILES.judge)); return judgeAnswerOf(); });
    const { code } = await paid({ ...s, dry: { ...s.dry, turn, ask: j.ask } });
    expect([code, gaps.sentence.length, gaps.judge.length > 0]).toEqual([0, 22, true]);
    // at each request the one call asked with no answer yet is that very call: its line was written first
    for (const [call, open] of gaps.sentence) expect(open).toEqual([call]);
    for (const open of gaps.judge) { expect(open?.length).toBe(1); expect(open[0]).toMatch(/^a\d{3}\.\d\|first$/); }
  });
  it('a network path is refused before it is touched: the pack, the print, the saved prices and the keys file', async () => {
    const s = sittingOf();
    const said = (what) => [EXIT.refused, `REFUSED: ${what} is a network path. Give its path on one of this machine's own drives`, 'Nothing was spent.'];
    const tried = async (argv, dry = s.dry) => { const r = await run(argv, dry); return [r.code, r.lines.at(-2), r.lines.at(-1)]; };
    expect(await tried(['sitting', '\\\\made-up-host\\share\\made-up-pack.json', '--print', s.print])).toEqual(said('the pack\'s file'));
    expect(await tried(['check-pack', '//made-up-host/share/made-up-pack.json'])).toEqual(said('the pack\'s file'));
    expect(await tried(['sitting', s.file, '--print', '\\\\made-up-host\\share\\print'])).toEqual(said('the print\'s folder'));
    expect(await tried(['sitting', s.file, '--print', s.print, '--keys', '\\\\made-up-host\\share\\keys.txt'])).toEqual(said('the keys file'));
    const p = practiceOf();
    expect(await tried(['practice', '--snapshot', '\\\\made-up-host\\share\\prices.ndjson', '--print', p.print], p.dry)).toEqual(said('the saved prices file'));
    expect([s.t.made.length, existsSync(s.print)]).toEqual([0, false]);
  });
  it('check-pack says whether the file asks for the calls its row of the table names, and refuses a file that does not', async () => {
    const s = sittingOf();
    const none = { examLastNight: MADE_UP_LAST_NIGHT, turn: s.t.turn, ask: s.j.ask };
    const noRow = await run(['check-pack', s.file], none);
    expect(noRow.code).toBe(EXIT.ok);
    expect(noRow.lines).toContain('  a pack of the table   no: its name is not one of the four');
    expect(noRow.lines).toContain('  calls                 22');
    const row = await run(['check-pack', s.file], { ...none, expected: s.pack.expected });
    expect(row.code).toBe(EXIT.ok);
    expect(row.lines).toContain(`  a pack of the table   yes: family tf1, go ${s.go}`);
    expect(row.lines).toContain('  calls                 22 (as its row of the table says)');
    const wrong = await run(['check-pack', s.file], { ...none, expected: { ...s.pack.expected, calls: 112 } });
    expect(wrong.code).toBe(EXIT.refused);
    expect(wrong.lines).toContain('  calls                 22 (its row of the table says 112)');
    expect(wrong.lines.slice(-2)).toEqual(['REFUSED: the file asks for 22 calls, and its row of the table says 112: a sitting would refuse it', 'No request was made, no key was read, and nothing was spent.']);
    // a row with no count yet (not pinned) holds the file to none
    expect((await run(['check-pack', s.file], { ...none, expected: { ...s.pack.expected, calls: null } })).code).toBe(EXIT.ok);
    expect([s.t.made.length, s.j.made.length, existsSync(`${s.file}.spent`)]).toEqual([0, 0, false]);
  });
  it('A REAL PAID PRACTICE ROUND, with nothing made up handed in, is refused on the two texts as they stand in prompt.js; once they are approved, on the file', async () => {
    const dir = path.join(TMP, 'real-practice'); mkdirSync(dir);
    const prices = path.join(dir, 'made-up-prices.ndjson');
    writeFileSync(prices, 'made-up prices: no line of this file is read\n');
    // the keys file named is one that is not there, in this test's own folder: the real one is never looked at
    const { code, lines } = await run(['practice', '--snapshot', prices, '--print', path.join(dir, 'print'), '--keys', path.join(dir, 'no-keys-file'), '--founder-said-go', 'practice-1'], null);
    const notApproved = EXAMINED_FAMILIES.filter((family) => whatItWeighsOf(family)?.approved !== true);
    expect([code, lines.at(-1)]).toEqual([EXIT.refused, 'Nothing was spent.']);
    if (notApproved.length > 0) expect(lines.at(-2)).toBe(`REFUSED: the "what it weighs" text is not approved for ${notApproved.join(' and ')}. A paid run of any kind is refused until it is`);
    else expect(lines.at(-2)).toMatch(/^REFUSED: this is not the saved prices file: its SHA-256 is [0-9a-f]{64}, and the pinned one is [0-9a-f]{64}$/);
    expect(lines.some((l) => /_KEY\b/.test(l))).toBe(false);
    expect(existsSync(path.join(dir, 'print'))).toBe(false);
  });
  it('A TRIAL WHOSE UNCATCHABLE KIND CAME OUT IN ONE WORDING REFUSES THE ROUND before a call: each kind the checks cannot catch is planted in more than one', async () => {
    // of the wordings of a number tied to the wrong thing only one fills, so both of its places fall to it
    const oneNumber = TEMPLATES.map((t) => (['M1', 'M2', 'M5'].includes(t.id) ? { ...t, fill: () => null } : t));
    const p = practiceOf({ templates: oneNumber });
    const args = ['practice', '--snapshot', p.prices, '--print', p.print];
    const refusal = 'REFUSED: the planted-fault trial holds a kind the checks cannot catch in one wording only (number_tied_wrong) on this round\'s packets: each is planted in more than one';
    const r = await run([...args, '--founder-said-go', 'practice-1'], p.dry, { now: p.t.clock.now });
    expect([r.code, r.lines.at(-2), r.lines.at(-1)]).toEqual([EXIT.refused, refusal, 'Nothing was spent.']);
    expect([p.t.made.length, p.j.made.length, existsSync(p.print)]).toEqual([0, 0, false]);
    // without the go the free check says the same
    expect((await run(args, p.dry)).lines.at(-2)).toBe(refusal);
    // the templates as they stand fill every kind in more than one wording on the made-up rows: the round runs
    const whole = practiceOf({ templates: [...TEMPLATES] });
    expect((await run(['practice', '--snapshot', whole.prices, '--print', whole.print, '--founder-said-go', 'practice-1'], whole.dry, { now: whole.t.clock.now })).code).toBe(EXIT.ok);
  });
  // the four comparisons of two readings, and the two sentences on the player's plans: each is the one template of its place
  it.each(['D4', 'C4', 'C5', 'C8', 'P1', 'C10'])('A SENTENCE THAT FILLS ON NO PACKET LEAVES THE TRIAL SHORT (%s): the round is refused before a call, and nothing stands in for it', async (id) => {
    const p = practiceOf({ templates: TEMPLATES.map((t) => (t.id === id ? { ...t, fill: () => null } : t)) });
    const { code, lines } = await run(['practice', '--snapshot', p.prices, '--print', p.print, '--founder-said-go', 'practice-1'], p.dry, { now: p.t.clock.now });
    expect([code, lines.at(-2), p.t.made.length, p.j.made.length]).toEqual([EXIT.refused, 'REFUSED: the planted-fault trial is short: 1 of its 30 places could not be filled on this round\'s packets', 0, 0]);
  });
  it('a late practice sentence is shown and not in time: the share weighted to a pack\'s mix says both, and they differ', async () => {
    // the first Trend Follower case of the round answers after 9 seconds: shown, and later than the page waits
    const p = practiceOf({ script: new Map([['p001.1', { ms: 9_000 }]]) });
    const { code } = await run(['practice', '--snapshot', p.prices, '--print', p.print, '--founder-said-go', 'practice-1'], p.dry, { now: p.t.clock.now });
    expect(code).toBe(EXIT.ok);
    const page = readFileSync(p.dry.countsPath, 'utf8');
    const weighted = page.split('\n').filter((l) => l.startsWith('**Weighted to a pack\'s mix of codes (first calls):**'));
    expect(weighted.length).toBe(2);
    expect(weighted[0]).toMatch(/^\*\*Weighted to a pack's mix of codes \(first calls\):\*\* shown 100\.0%, shown in time 93\.8%\. /); // one of T1's three calls late, and T1 weighs 6 of 32
    expect(weighted[1]).toMatch(/^\*\*Weighted to a pack's mix of codes \(first calls\):\*\* shown 100\.0%, shown in time 100\.0%\. /);
  });
});

describe('how a paid run takes its two keys', () => {
  const keys = path.join(TMP, 'made-up-keys.txt');
  writeFileSync(keys, 'CLAUDE_API_KEY=made-up-sentence-key\nOPENROUTER_API_KEY="made-up-judge-key"\n');
  it('the judge\'s key stays inside its one function: one plain request to one address, with two headers that name no site and no person', async () => {
    const said = [];
    const sent = [];
    const ask = paidAskOf({ keysPath: keys, say: (line) => said.push(line), fetchImpl: async (url, init) => { sent.push({ url, init }); return { status: 200, text: async () => '{"made":"up"}' }; } });
    expect(said).toEqual(['  OPENROUTER_API_KEY: present']);
    const signal = AbortSignal.timeout(1000);
    expect(await ask('{"a":"body"}', { signal })).toEqual({ status: 200, text: '{"made":"up"}' });
    expect(sent.length).toBe(1);
    expect(sent[0].url).toBe(JUDGE_URL);
    expect(Object.keys(sent[0].init).sort()).toEqual(['body', 'headers', 'method', 'redirect', 'signal']);
    expect(sent[0].init).toMatchObject({ method: 'POST', body: '{"a":"body"}', headers: { Authorization: 'Bearer made-up-judge-key', 'Content-Type': 'application/json' } });
    // NO REDIRECT IS FOLLOWED: the key, the packet and the sentence go to the one address, and a "go elsewhere" fails the call
    expect(sent[0].init.redirect).toBe('error');
    expect(Object.keys(sent[0].init.headers)).toEqual(['Authorization', 'Content-Type']);
    expect(sent[0].init.signal).toBe(signal);
    expect(said.join(' ')).not.toMatch(/made-up-judge-key/);
  });
  it('the sentence\'s key goes into the process by its name for the form\'s own adapter, and only its presence is said', async () => {
    const env = {};
    const said = [];
    const turn = await paidTurnOf({ keysPath: keys, env, say: (line) => said.push(line) });
    expect(typeof turn).toBe('function');
    expect(env).toEqual({ CLAUDE_API_KEY: 'made-up-sentence-key' });
    expect(said).toEqual(['  CLAUDE_API_KEY: present']);
  });
  it('a key that is not in the keys file, or a keys file that is not there, refuses the run by the key\'s name', async () => {
    const none = path.join(TMP, 'made-up-keys-none.txt');
    writeFileSync(none, 'ANOTHER=made-up\n');
    expect(() => paidAskOf({ keysPath: none, say: () => {} })).toThrow('OPENROUTER_API_KEY is not in the keys file');
    await expect(paidTurnOf({ keysPath: none, env: {}, say: () => {} })).rejects.toThrow('CLAUDE_API_KEY is not in the keys file');
    await expect(paidTurnOf({ keysPath: path.join(TMP, 'no-such-keys-file'), env: {}, say: () => {} })).rejects.toThrow('the keys file could not be read');
  });
  it('THE FORM\'S OWN ADAPTER IS HANDED THE CALL\'S ARGUMENTS AND NO OTHER: the output cap, the time limit and the deadline go through as they came', async () => {
    const handed = [];
    const load = async () => ({ MODELS: { step: SENTENCE_MODEL }, runTurn: async (args) => { handed.push(args); return { ok: true, made: 'up' }; } });
    const turn = await paidTurnOf({ keysPath: keys, env: {}, say: () => {}, load });
    const signal = AbortSignal.timeout(1000);
    const came = await turn({ kind: 'step', system: 'the words', user: 'the packet', schema: { a: 1 }, maxOutputTokens: 400, signal, deadlineAt: 1_040_000, another: 'never passed on' }, { call: 'a001.1' });
    expect(came).toEqual({ ok: true, made: 'up' });
    expect(handed.length).toBe(1);
    expect(Object.keys(handed[0])).toEqual(['kind', 'system', 'user', 'schema', 'maxOutputTokens', 'signal', 'deadlineAt']);
    expect(handed[0]).toMatchObject({ kind: 'step', system: 'the words', user: 'the packet', schema: { a: 1 }, maxOutputTokens: 400, deadlineAt: 1_040_000 });
    expect(handed[0].signal).toBe(signal);
  });
  it('A STEP MODEL THAT IS NOT THE PINNED ONE REFUSES THE RUN: the form\'s own table is asked, and no turn is handed back', async () => {
    for (const step of ['claude-haiku-5-5', 'claude-sonnet-5-6', undefined, null]) {
      const ran = [];
      const load = async () => ({ MODELS: { step, verdict: SENTENCE_MODEL }, runTurn: async (args) => { ran.push(args); return {}; } });
      await expect(paidTurnOf({ keysPath: keys, env: {}, say: () => {}, load })).rejects.toThrow('the form\'s step model is not the model this runner is pinned to');
      expect(ran).toEqual([]);
    }
    // and the adapter as it stands in this checkout names the pinned model for a step
    expect(typeof (await paidTurnOf({ keysPath: keys, env: {}, say: () => {} }))).toBe('function');
  });
});
