// scripts/experiments/plan-check-sitting/dry-run.mjs
//
// Beta task 3.2, session 3: THE DRY RUN of the Gate B sitting. The build's own 33 replay cases (54 nights) as a made-up
// pack, and a made-up model turn. No model is called, no key is read, nothing is spent. It proves the runner end to
// end, on the very function the paid sitting runs (main.mjs sittingMain):
//
//   A  the whole sitting: the load lines, the three passes, both outputs; every case and pass gives what the replay's
//      own run gives; the counts page holds no text of a case and no sentence of the made-up model;
//   B  the cap: with a small cap, the call that could pass it is not started and the sitting stops there;
//   C  a wrong file: the made-up pack against the REAL pack's pin, one changed byte, one added byte;
//   D  a case that does not load: nothing is called.
//
//   node scripts/experiments/plan-check-sitting/dry-run.mjs --out <an empty folder outside the repository>
//
// Exit code 0 when every check held, 1 when one did not, 2 when the arguments were refused.

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { scrubEnv } from './files.mjs';

const say = (line) => process.stdout.write(`${line}\n`);
const at = process.argv.indexOf('--out');
const outArg = at >= 0 ? process.argv[at + 1] : null;
if (typeof outArg !== 'string' || outArg.startsWith('--')) { say('REFUSED: --out <an empty folder outside the repository> is needed'); process.exit(2); }
const out = path.resolve(outArg);
if (existsSync(out) && readdirSync(out).length > 0) { say('REFUSED: the folder is not empty'); process.exit(2); }

// before the check's own modules are loaded
scrubEnv(process.env);
const { sittingMain, EXIT } = await import('./main.mjs');
const D = await import('./dryPack.mjs');
const S = await import('./sitting.mjs');

const checks = [];
const check = (what, holds, detail = '') => { checks.push({ what, holds: holds === true }); say(`  ${holds === true ? 'held  ' : 'FAILED'}  ${what}${detail ? `  (${detail})` : ''}`); };
const part = (title) => { say(''); say(`== ${title}`); };
/** One run of the runner's own main, with its printed lines kept. */
async function run(argv, dry, now = undefined) {
  const lines = [];
  const code = await sittingMain({ argv, env: process.env, say: (line) => { lines.push(line); say(`    | ${line}`); }, dry, ...(now ? { now } : {}) });
  return { code, lines };
}

mkdirSync(out, { recursive: true });
const pack = await D.dryPackOf();
const packPath = path.join(out, 'dry-pack.json');
writeFileSync(packPath, pack.bytes);
const dryOf = (extra = {}) => {
  const { turn, made } = D.dryTurnOf(pack.answers);
  return { made, dry: { expected: pack.expected, turn, foundOf: D.dryFoundOf(pack.answers), ...extra } };
};

// ── A. the whole sitting ───────────────────────────────────────────────────────────────────────────────────────────
part(`A. The whole sitting on the made-up pack: ${pack.cases.length} cases, ${S.PASSES.length} passes`);
{
  const printDir = path.join(out, 'A-print');
  const countsPath = path.join(out, 'A-counts.md');
  const a = dryOf({ countsPath });
  const r = await run([packPath, '--print', printDir, '--founder-said-go'], a.dry);
  check('the run finished (exit code 0)', r.code === EXIT.ok, `exit ${r.code}`);
  const loadLines = r.lines.filter((l) => l.startsWith('load '));
  check('one load line a case, each "ok"', loadLines.length === pack.cases.length && loadLines.every((l) => l.endsWith('  ok')), `${loadLines.length} lines`);
  const firstRow = r.lines.findIndex((l) => S.PASSES.some((p) => l.startsWith(`${p.name}  `)));
  const lastLoad = r.lines.reduce((k, l, i) => (l.startsWith('load ') ? i : k), -1);
  check('every load line is printed before the first case is run', firstRow > lastLoad && lastLoad >= 0);
  const mostLine = r.lines.findIndex((l) => l.includes('the most it costs'));
  check('the most the sitting can cost is printed after the load and before the first case is run', mostLine > lastLoad && mostLine < firstRow);
  const rows = readFileSync(path.join(printDir, 'print.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  check('the print holds one line for each case and pass', rows.length === pack.cases.length * S.PASSES.length, `${rows.length} lines`);
  const same = rows.filter((row) => JSON.stringify(D.sameAnswerOf(row)) === JSON.stringify(D.sameAnswerOf(pack.baseline.get(row.caseId)))).length;
  check('every case and pass gives what the replay\'s own run gives', same === rows.length, `${same} of ${rows.length}`);
  for (const p of S.PASSES) {
    const mine = rows.filter((row) => row.passName === p.name);
    const sum = { checks: mine.filter((x) => x.ran).length, notRun: mine.filter((x) => !x.ran).length, paidNothing: mine.filter((x) => x.ran && x.paidSteps === 0).length, paidSteps: mine.reduce((s, x) => s + x.paidSteps, 0) };
    check(`${p.name}: the replay's own four numbers (51 checks, 3 not run, 32 paid nothing, 31 paid steps)`, sum.checks === 51 && sum.notRun === 3 && sum.paidNothing === 32 && sum.paidSteps === 31, JSON.stringify(sum));
    check(`${p.name}: every line names its model`, mine.every((x) => x.model === p.model));
  }
  check('the made-up model was asked once for each step the replay answers, on each pass', a.made.length === pack.steps * S.PASSES.length, `${a.made.length} turns`);
  const page = readFileSync(countsPath, 'utf8');
  check('the counts page is written, and says it is a dry run', page.startsWith('# The check on a followed plan (task 3.2): a DRY RUN'));
  const leaks = D.leaksOf(page, D.contentOf(pack.cases, pack.answers));
  check('the counts page holds no text of a case and no sentence of the made-up model', leaks.length === 0, `${leaks.length} found of ${D.contentOf(pack.cases, pack.answers).length} looked for`);
  const printText = readFileSync(path.join(printDir, 'print.jsonl'), 'utf8');
  check('the print does hold the cases\' ids and the stored quotes (it is the exam owner\'s)', pack.cases.every((c) => printText.includes(JSON.stringify(c.caseId))) && rows.some((x) => typeof x.quote === 'string' && x.quote.length > 0));
  check('the print\'s folder holds its seven files', ['counts.json', 'counts.md', 'for-chat.md', 'load.txt', 'print.jsonl', 'sitting.json', 'started.json'].every((f) => existsSync(path.join(printDir, f))) && readdirSync(printDir).length === 7);
  say('');
  say('  the counts page, whole:');
  for (const line of page.split('\n')) say(`    > ${line}`);
}

// ── B. the cap ─────────────────────────────────────────────────────────────────────────────────────────────────────
part('B. The cap: a small cap of $0.15 in place of $5');
{
  const capUsd = 0.15;
  const printDir = path.join(out, 'B-print');
  const b = dryOf({ countsPath: path.join(out, 'B-counts.md'), capUsd });
  const r = await run([packPath, '--print', printDir, '--founder-said-go'], b.dry);
  const sitting = JSON.parse(readFileSync(path.join(printDir, 'sitting.json'), 'utf8'));
  check('the run stopped part way (exit code 3)', r.code === EXIT.stopped, `exit ${r.code}`);
  check('it stopped because the next call could have passed the cap', sitting.stopped?.why === 'cap', String(sitting.stopped?.why));
  check('what was spent is under the cap', sitting.spend.usd <= capUsd, `$${sitting.spend.usd.toFixed(4)} of $${capUsd.toFixed(2)}`);
  check('no call was started after the refusal', b.made.length === sitting.spend.calls && b.made.length < pack.steps, `${b.made.length} turns in all`);
  check('the counts page says it stopped', readFileSync(path.join(out, 'B-counts.md'), 'utf8').includes('STOPPED part way'));
}

// ── C. a wrong file ────────────────────────────────────────────────────────────────────────────────────────────────
part('C. A wrong file');
{
  const unknown = await run([packPath, '--print', path.join(out, 'C0-print')], null);
  check('a file whose name is no pack of the table is refused by its name', unknown.code === EXIT.refused && unknown.lines.some((l) => l.startsWith('REFUSED: the cases file\'s name is not one of the packs')), `exit ${unknown.code}`);
  // the made-up bytes under each real pack's name, in this dry run's own folder: each is held to that pack's own numbers
  const named = path.join(out, 'C-made-up-bytes');
  mkdirSync(named);
  const real = Object.values(S.PACKS);
  // on a day no sitting was on: a counts page of the day that is already in the repository is refused before the file is read
  const aDay = () => Date.parse('2001-01-02T18:00:00Z');
  let onSize = 0;
  for (const p of real) {
    writeFileSync(path.join(named, p.file), pack.bytes);
    const r = await run([path.join(named, p.file), '--print', path.join(out, 'C1-print')], null, aDay);
    if (r.code === EXIT.refused && r.lines.some((l) => l.startsWith('REFUSED: this is not the pack: it is ') && l.endsWith(`the pack is ${p.bytes}`))) onSize += 1;
  }
  check('the made-up pack under each REAL pack\'s name is refused by that pack\'s pin, on its size', real.length > 1 && onSize === real.length, `${onSize} of ${real.length}`);
  check('nothing was written for any of them', !existsSync(path.join(out, 'C0-print')) && !existsSync(path.join(out, 'C1-print')));

  const flipped = Buffer.from(pack.bytes);
  flipped[flipped.length - 20] = flipped[flipped.length - 20] === 0x61 ? 0x62 : 0x61;
  const flippedPath = path.join(out, 'one-byte-changed.json');
  writeFileSync(flippedPath, flipped);
  const c2 = dryOf({ countsPath: path.join(out, 'C2-counts.md') });
  const r2 = await run([flippedPath, '--print', path.join(out, 'C2-print'), '--founder-said-go'], c2.dry);
  check('one changed byte (the same size): refused on its hash', r2.code === EXIT.refused && r2.lines.some((l) => l.startsWith('REFUSED: this is not the pack: its SHA-256 is ')), `exit ${r2.code}`);
  check('no case was loaded and no turn was made for it', c2.made.length === 0 && !r2.lines.some((l) => l.startsWith('load ')));

  const longerPath = path.join(out, 'one-byte-added.json');
  writeFileSync(longerPath, Buffer.concat([pack.bytes, Buffer.from('\n')]));
  const c3 = dryOf({ countsPath: path.join(out, 'C3-counts.md') });
  const r3 = await run([longerPath, '--print', path.join(out, 'C3-print'), '--founder-said-go'], c3.dry);
  check('one added byte: refused on its size', r3.code === EXIT.refused && r3.lines.some((l) => l.startsWith('REFUSED: this is not the pack: it is ')) && c3.made.length === 0, `exit ${r3.code}`);
}

// ── D. a case that does not load ───────────────────────────────────────────────────────────────────────────────────
part('D. A case that does not load');
{
  const broken = pack.cases.map((c, k) => (k === 6 ? { ...c, night: 'tomorrow' } : c));
  const file = D.packFileOf(broken, { reachAModel: pack.reach });
  const brokenPath = path.join(out, 'one-case-broken.json');
  writeFileSync(brokenPath, file.bytes);
  const { turn, made } = D.dryTurnOf(pack.answers);
  const r = await run([brokenPath, '--print', path.join(out, 'D-print'), '--founder-said-go'], { expected: file.expected, turn, foundOf: D.dryFoundOf(pack.answers), countsPath: path.join(out, 'D-counts.md') });
  const loadLines = r.lines.filter((l) => l.startsWith('load '));
  check('the run is refused (exit code 2)', r.code === EXIT.refused, `exit ${r.code}`);
  check('every case still gets its load line, and the broken one names its field', loadLines.length === broken.length && loadLines.filter((l) => l.endsWith('REFUSED: night')).length === 1 && loadLines.filter((l) => l.endsWith('  ok')).length === broken.length - 1);
  check('no turn was made and nothing was written', made.length === 0 && !existsSync(path.join(out, 'D-print')) && !existsSync(path.join(out, 'D-counts.md')));
}

// ── E. an answer that ends inside its own sentence ─────────────────────────────────────────────────────────────────
part('E. An answer that ends inside its own sentence');
{
  const answers = new Map(pack.answers);
  const endings = { 'r04-n1': '"}', 'r19-n1': `]}${'`'.repeat(3)}`, 'r20-n2': `${String.fromCharCode(10)}}`, 'r15-n1': '"}' };
  for (const [id, ending] of Object.entries(endings)) { const a = pack.answers.get(id); answers.set(id, { ...a, two: { ...a.two, line: `${a.two.line}${ending}` } }); }
  const { turn, made } = D.dryTurnOf(answers);
  const printDir = path.join(out, 'E-print');
  const countsPath = path.join(out, 'E-counts.md');
  const r = await run([packPath, '--print', printDir, '--founder-said-go'], { expected: pack.expected, turn, foundOf: D.dryFoundOf(answers), countsPath });
  const rows = readFileSync(path.join(printDir, 'print.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  const of = (id) => rows.filter((row) => row.caseId === id);
  const kept = Object.keys(endings).filter((id) => id !== 'r15-n1');
  check('the run finished, on the same number of turns', r.code === EXIT.ok && made.length === pack.steps * S.PASSES.length, `exit ${r.code}`);
  check('three sentences are kept without the ending, letter for letter, and the row says which kind was dropped', kept.every((id) => of(id).length === S.PASSES.length && of(id).every((row) => row.sentence === 'kept' && row.line === pack.answers.get(id).two.line)) && kept.map((id) => of(id)[0].dropped).join() === 'closers,backticks,line_break_then_closers', kept.map((id) => of(id)[0].dropped).join(', '));
  check('a refused sentence with an ending is still refused for its own reason, and both are told', of('r15-n1').every((row) => row.sentence === 'replaced' && row.dropped === 'closers' && row.replacedFor.join() === 'forbidden'));
  const page = readFileSync(countsPath, 'utf8');
  check('the counts page counts them apart', page.includes('| 2 | 6 | backticks 2, closers 2, line_break_then_closers 2 | 2 | forbidden 2 | none |') && page.includes('| 1 | 3 | backticks 1, closers 1, line_break_then_closers 1 | 1 | forbidden 1 | none |'));
  const holds = (f, id) => readFileSync(path.join(printDir, f), 'utf8').includes(JSON.stringify(answers.get(id).two.line).slice(1, -1));
  check('the sentence as the model wrote it is in for-chat.md and in no other file', Object.keys(endings).every((id) => readdirSync(printDir).filter((f) => holds(f, id)).join() === 'for-chat.md'));
}

say('');
const failed = checks.filter((c) => !c.holds);
say(`THE DRY RUN: ${checks.length - failed.length} of ${checks.length} checks held. No model was called and nothing was spent.`);
say(`Its files: ${out}`);
process.exitCode = failed.length === 0 ? 0 : 1;
