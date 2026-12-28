// scripts/experiments/archetype-sentence-sitting/main.test.js
//
// Beta task 6.1, session 2 — the exam runner whole: THE DRY RUN'S ELEVEN PROOFS (a proof that stops holding turns a row
// here red), what the run refuses before anything is spent, what it does when a file cannot be written or a judge cannot
// be reached, and how a paid run takes its two keys. Made-up packs in this machine's temporary folder, a made-up model
// turn and a made-up judge: no request leaves this file, and no keys file of anybody's is opened.

import { appendFileSync, existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { CHECKS_VERSION, PACKET_VERSION } from '../../../api/_utils/archetypeSentence/model.js';
import { promptVersionOf } from '../../../api/_utils/archetypeSentence/prompt.js';
import { MADE_UP_ROWS, NAMES, NIGHT, familyOf } from '../../../api/_utils/archetypeSentence/__fixtures__/rows.js';
import { MADE_UP_JUDGES, MADE_UP_LAST_NIGHT, dryAskOf, dryTurnOf, judgeAnswerOf, madeUpPackOf, madeUpPinOf, packFileOf } from './dryPack.mjs';
import { DRY_EXIT, dryMain, proofsOf } from './dryProofs.mjs';
import { JUDGE_URL, JUDGE_WORDS_VERSION } from './judge.mjs';
import { LEDGER_FILES, readLedgerOf } from './ledger.mjs';
import { CHECKOUT, EXIT, HALT_AFTER, factsLinesOf, ownOf, paidAskOf, paidTurnOf, pinRefusalsOf, runnerMain } from './main.mjs';
import { sha256Of } from './pack.mjs';
import { JUDGES, SENTENCE_FILES, SENTENCE_FOLDER, SITTING_PIN } from './pins.mjs';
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
const rowsOfPractice = () => { const rows = { tf1: [], dv1: [] }; for (const name of NAMES) rows[familyOf(name)].push(MADE_UP_ROWS[name]); return rows; };
/** A made-up practice round: a made-up prices file whose bytes are never read, and the made-up rows in its place. */
function practiceOf({ rule = undefined, ...extra } = {}) {
  made += 1;
  const dir = path.join(TMP, `run-${made}`);
  mkdirSync(dir);
  const prices = path.join(dir, 'made-up-prices.ndjson');
  writeFileSync(prices, `made-up prices ${made}: no line of this file is read\n`);
  const t = dryTurnOf();
  const j = dryAskOf(rule);
  const dry = { judges: MADE_UP_JUDGES, approvedOf: () => true, turn: t.turn, ask: j.ask, countsPath: path.join(dir, 'counts.md'), snapshot: { sha256: sha256Of(readFileSync(prices)) }, rowsOf: async () => ({ night: NIGHT, rows: rowsOfPractice() }), ...extra };
  return { dir, prices, print: path.join(dir, 'print'), dry, t, j };
}

describe('THE DRY RUN', () => {
  it('every proof of its eleven parts holds, on made-up packs with a made-up model and a made-up judge', async () => {
    const out = path.join(TMP, 'dry-run');
    const { checks, screen, shown } = await proofsOf({ out });
    expect(checks.filter((c) => !c.holds).map((c) => `${c.part}: ${c.what} (${c.detail})`)).toEqual([]);
    expect([...new Set(checks.map((c) => c.part))]).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(checks.length).toBeGreaterThanOrEqual(81);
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

describe('what this checkout runs on, and the sitting\'s pin', () => {
  it('its own values are the sentence folder\'s versions, the judge\'s words, the model, and a hash of the folder\'s files', () => {
    expect(OWN).toEqual({
      packet: PACKET_VERSION, checks: CHECKS_VERSION, prompts: { tf1: promptVersionOf('tf1'), dv1: promptVersionOf('dv1') }, sentenceModel: 'claude-sonnet-5-5', judgeWords: JUDGE_WORDS_VERSION,
      sentenceFolder: folderHashOf(path.join(CHECKOUT, ...SENTENCE_FOLDER.split('/')), SENTENCE_FILES),
    });
    expect(OWN.sentenceFolder).toMatch(/^[0-9a-f]{64}$/);
  });
  it('TODAY NOTHING IS PINNED: the real pin names every value as not pinned, so no sitting can run', () => {
    expect(pinRefusalsOf(SITTING_PIN, OWN, JUDGES)).toEqual(['the packet\'s version is not pinned', 'the checks\' version is not pinned', 'the prompt of tf1 is not pinned', 'the prompt of dv1 is not pinned', 'the sentence\'s model is not pinned', 'the judge\'s words is not pinned', 'the sentence folder\'s files is not pinned', 'the judge is not pinned']);
    for (const pin of [null, undefined, {}]) expect(pinRefusalsOf(pin, OWN, JUDGES).length).toBe(8);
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
    expect(text.split('NOT PINNED').length - 1).toBe(4 + 9);
    expect(text).toContain('second: openai/gpt-6.2-sol (OpenAI); PROPOSED, not confirmed;');
    expect(text).toContain('THE TWO TEXTS: tf1 NOT approved, dv1 NOT approved. A paid run of any kind is refused until both are approved');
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
    await refusedWith([...args, '--round', '3'], p.dry, 'practice has the rounds 1 and 2, and no other');
    await refusedWith([...args, '--round', '2', '--founder-said-go', 'practice-1'], p.dry, '--round 2 and the go\'s value name two different rounds');
    await refusedWith([...args, '--founder-said-go', 'sitting-tf1-a'], p.dry, 'this command spends practice round 1, and its go is: --founder-said-go practice-1. Any other value is refused');
    await refusedWith([...args, '--round', '2', '--founder-said-go', 'yes'], p.dry, 'this command spends practice round 2, and its go is: --founder-said-go practice-2. Any other value is refused');
    await refusedWith(args, { ...p.dry, snapshot: { sha256: '0'.repeat(64) } }, 'this is not the dry run\'s made-up prices file');
    await refusedWith(args, { ...p.dry, rowsOf: undefined }, 'this is not the dry run\'s made-up prices file');
    expect([p.t.made.length, p.j.made.length, existsSync(p.print)]).toEqual([0, 0, false]);
  });
  it('A PAID PRACTICE ROUND IS REFUSED WHILE EITHER TEXT IS NOT APPROVED, and so it is today on the texts as they stand', async () => {
    const p = practiceOf();
    const args = ['practice', '--snapshot', p.prices, '--print', p.print, '--founder-said-go', 'practice-1'];
    await refusedWith(args, { ...p.dry, approvedOf: (family) => family === 'tf1' }, 'the "what it weighs" text is not approved for dv1. A paid run of any kind is refused until it is');
    await refusedWith(args, { ...p.dry, approvedOf: () => false }, 'the "what it weighs" text is not approved for tf1 and dv1. A paid run of any kind is refused until it is');
    await refusedWith(args, { ...p.dry, approvedOf: () => 'yes' }, 'the "what it weighs" text is not approved for tf1 and dv1. A paid run of any kind is refused until it is');
    await refusedWith(args, { ...p.dry, approvedOf: undefined }, 'the "what it weighs" text is not approved for tf1 and dv1. A paid run of any kind is refused until it is');
    const s = sittingOf();
    await refusedWith(['sitting', s.file, '--print', s.print, '--founder-said-go', s.go], { ...s.dry, approvedOf: undefined }, 'the "what it weighs" text is not approved for tf1. A paid run of any kind is refused until it is');
    expect([p.t.made.length, p.j.made.length, s.t.made.length, existsSync(p.print), existsSync(s.print), existsSync(`${s.file}.spent`)]).toEqual([0, 0, 0, false, false, false]);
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
    const io = { waitMs: 0, appendFileSync: () => { throw new Error('made up'); }, writeFileSync: (file, text, o) => { if (String(file).endsWith('.spent')) throw Object.assign(new Error('made up'), { code: 'EACCES' }); return writeFileSync(file, text, o); } };
    const { code, lines } = await paid(s, { io });
    expect([code, lines.at(-2), lines.at(-1)]).toEqual([2, 'REFUSED: the pack cannot be marked spent (Error EACCES)', 'Nothing was spent.']);
    expect([s.t.made.length, s.j.made.length, existsSync(s.print), existsSync(`${s.file}.spent`), existsSync(s.dry.countsPath)]).toEqual([0, 0, false, false, false]);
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
    expect(JSON.parse(readFileSync(path.join(s.print, 'end.json'), 'utf8'))).toMatchObject({ state: 'stopped', code: 'ledger' });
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
    expect(sitting.lines.find((l) => l.includes('the most it can cost'))).toMatch(/\(by its size limits \$0\.\d\d; the cap \$5\.00\)$/);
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
    expect(readFileSync(s.dry.countsPath, 'utf8')).toContain('| Asked | 0 (not asked: 1) |');
    // the same pack and judge under the sitting's own cap run to the end
    const whole = sittingOf('tf1', { judges, sittingPin: madeUpPinOf(OWN, 'second') });
    const ran = await paid(whole);
    expect([ran.code, whole.t.made.length, whole.j.made.length > 0]).toEqual([EXIT.ok, 22, true]);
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
    expect(Object.keys(sent[0].init).sort()).toEqual(['body', 'headers', 'method', 'signal']);
    expect(sent[0].init).toMatchObject({ method: 'POST', body: '{"a":"body"}', headers: { Authorization: 'Bearer made-up-judge-key', 'Content-Type': 'application/json' } });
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
});
