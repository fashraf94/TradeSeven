// scripts/experiments/archetype-sentence-sitting/dryProofs.mjs
//
// Beta task 6.1, session 2: WHAT THE DRY RUN PROVES, with no request made. A made-up pack for each family is built in a
// folder outside the repository from the sentence folder's own made-up rows, with a made-up model turn and a made-up
// judge. No key is read and nothing is spent. Every proof runs the very function a paid run runs (main.mjs runnerMain).
//
//    1  the whole path           7  a stopped sitting
//    2  the cap                  8  the versions, and the two texts
//    3  a wrong file             9  the judge
//    4  a case that does not load   10  the wall
//    5  what comes back         11  the screen
//    6  a run of errors
//
// dry-run.mjs prints these; a test runs them too, so a proof that stops holding turns a test red.

import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { beyondTheLineOf } from '../../../api/_utils/archetypeSentence/checks.js';
import { MADE_UP_ROWS, NAMES, NIGHT, familyOf } from '../../../api/_utils/archetypeSentence/__fixtures__/rows.js';
import { whatItWeighsOf } from '../../../api/_utils/archetypeSentence/prompt.js';
import { auditMain } from './audit.mjs';
import { MADE_UP_JUDGES, MADE_UP_LAST_NIGHT, cleanSentenceOf, contentOf, dryAskOf, dryTurnOf, judgeAnswerOf, leaksOf, madeUpPackOf, madeUpPinOf, packFileOf } from './dryPack.mjs';
import { LEDGER_FILES, askedLineOf, readLedgerOf } from './ledger.mjs';
import { CHECKOUT, EXIT, HALT_AFTER, RUNNING_FILE, codeAsRunOf, ownOf, runnerMain } from './main.mjs';
import { loadOf } from './pack.mjs';
import { EXAM_LAST_NIGHT, JUDGE_BAR, PACKS, SENTENCE_MODEL, SNAPSHOT } from './pins.mjs';
import { fixtureCasesOf, groupsOf, roundCasesOf } from './practice.mjs';
import { trialOf } from './trial.mjs';
import { commitOf, inRepository, nameOf, realOf, rootsOf } from './where.mjs';

const UNSEEN = String.fromCodePoint(0x200b);
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const answersOf = (dir, file) => readLedgerOf(readFileSync(path.join(dir, file), 'utf8'));

/**
 * Run every proof.
 * @param {object} p
 *   out   an empty folder outside the repository: every made-up file and every print of the dry run goes there
 *   say   prints one line
 * @returns {Promise<{ checks: { part: number, what: string, holds: boolean, detail: string }[], screen: string[], shown: object }>}
 *   `shown`  what the stop report quotes: check-pack's lines, the first run's lines and its counts page on the
 *            made-up pack, and the made-up practice round's counts page
 */
export async function proofsOf({ out, say = () => {} }) {
  const checks = [];
  const screen = [];
  let part = 0;
  const check = (what, holds, detail = '') => { checks.push({ part, what, holds: holds === true, detail: String(detail) }); say(`  ${holds === true ? 'held  ' : 'FAILED'}  ${what}${detail === '' ? '' : `  (${detail})`}`); };
  const title = (n, text) => { part = n; say(''); say(`== ${n}. ${text}`); };
  const env = {};
  /** One run of the runner's own main, with its printed lines kept. */
  const run = async (argv, dry, now = undefined) => {
    const lines = [];
    const code = await runnerMain({ argv, env, say: (line) => { lines.push(line); screen.push(line); say(`    | ${line}`); }, dry, ...(now ? { now } : {}) });
    return { code, lines };
  };

  mkdirSync(out, { recursive: true });
  // A run with nothing made up handed in is refused long before it looks for a key. Should that ever change, it is
  // pointed at a keys file that is not there, inside this dry run's own folder: the real one is never looked at here.
  const noKeys = ['--keys', path.join(out, 'no-keys-file')];
  const own = ownOf();
  const packs = { tf1: madeUpPackOf('tf1'), dv1: madeUpPackOf('dv1') };
  const packPath = {};
  for (const family of Object.keys(packs)) { packPath[family] = path.join(out, `made-up-${family}.json`); writeFileSync(packPath[family], packs[family].bytes); }
  const goOf = (family) => packs[family].expected.go;
  /** The made-up things a dry sitting is handed, with a fresh made-up turn and judge. */
  const dryOf = (family, { script = new Map(), rule = undefined, ...extra } = {}) => {
    const t = dryTurnOf(script);
    const j = dryAskOf(rule);
    return { t, j, dry: { expected: packs[family].expected, sittingPin: madeUpPinOf(own), judges: MADE_UP_JUDGES, approvedOf: () => true, examLastNight: MADE_UP_LAST_NIGHT, turn: t.turn, ask: j.ask, ...extra } };
  };
  const packetOfCase = (family, k) => loadOf(packs[family].cases, { window: 'exam', lastNight: MADE_UP_LAST_NIGHT }).loaded[k].packet;
  const shown = { checkPack: [], sitting: [], countsPage: '', practicePage: '' };
  const sentences = new Set();

  // ── 1. the whole path ──────────────────────────────────────────────────────────────────────────────────────────────
  title(1, 'The whole path, on the made-up pack of each family');
  const first = {};
  {
    // check-pack is handed the made-up pack's own row (a made-up pack has no row of the real table), and no pin and no go
    const noCall = { examLastNight: MADE_UP_LAST_NIGHT, turn: async () => { throw new Error('no call'); }, ask: async () => { throw new Error('no call'); } };
    const cp = await run(['check-pack', packPath.tf1], { ...noCall, expected: packs.tf1.expected });
    shown.checkPack = cp.lines;
    check('check-pack loads the made-up pack with no pin and no go (exit code 0)', cp.code === EXIT.ok && cp.lines.some((l) => l.includes(`its SHA-256           ${packs.tf1.expected.sha256}`)) && cp.lines.some((l) => l.startsWith('  by line code')) && cp.lines.at(-1) === 'No request was made, no key was read, and nothing was spent.', `exit ${cp.code}`);
    const cpWrong = await run(['check-pack', packPath.tf1], { ...noCall, expected: { ...packs.tf1.expected, calls: 112 } });
    check('check-pack says the file asks for the calls its row names, and refuses a file whose calls are not the row\'s (exit code 2)',
      cp.lines.includes('  calls                 22 (as its row of the table says)') && cpWrong.code === EXIT.refused && cpWrong.lines.includes('  calls                 22 (its row of the table says 112)')
      && cpWrong.lines.at(-2) === 'REFUSED: the file asks for 22 calls, and its row of the table says 112: a sitting would refuse it', `exit ${cpWrong.code}`);
    // tf1: one of each thing that can come back. The cases stand in the order of the made-up rows' names
    const p = (k) => packetOfCase('tf1', k);
    const script = new Map([
      ['a001.2', { sentence: `${cleanSentenceOf(p(0), 1)}"}` }], // a repeat call: the answer's own ending inside the sentence
      ['a001.3', { ms: 9_000 }], // a repeat call that passed the checks, but came late
      ['a001.4', { fail: 'model_error_529' }], // a repeat call that failed on the way
      ['a001.5', { sentence: `I would buy it at ${p(0).readings.close.text}.` }], // a repeat call with a refused word
      ['a002.1', { sentence: `The close${UNSEEN} is ${p(1).readings.close.text}.` }], // a character nobody can see
      ['a003.1', { sentence: `I would buy it at ${p(2).readings.close.text}.` }], // a refused word
      ['a004.1', { fail: 'model_error_529' }], // the call failed on the way
      ['a005.1', { fail: 'output_cut_off' }], // cut off at the cap
      ['a006.1', { fail: 'unparseable_output' }], // an answer that could not be read
      ['a007.1', { ms: 9_000 }], // passed the checks, but came late
      ['a008.1', { fail: 'aborted' }], // the deadline
      ['a009.1', { attempts: 2, ms: 6_500 }], // shown in time, after the call's one retry
    ]);
    // the made-up judge: a yes for one line code, an unreadable answer for another, a failed call for a third
    const rule = ({ packet, sentence }) => (packet.read.code === 'T6' ? judgeAnswerOf({ yes: ['not_in_packet'], words: sentence.split(' ').slice(0, 3).join(' '), item: '2' }) : packet.read.code === 'T7' ? { text: 'I think the sentence is fine.' } : packet.read.code === 'T8' ? { status: 500 } : judgeAnswerOf());
    for (const family of ['tf1', 'dv1']) {
      const printDir = path.join(out, `1-${family}-print`);
      const countsPath = path.join(out, `1-${family}-counts.md`);
      const a = dryOf(family, { script: family === 'tf1' ? script : new Map(), rule: family === 'tf1' ? rule : undefined, countsPath });
      const r = await run(['sitting', packPath[family], '--print', printDir, '--founder-said-go', goOf(family)], a.dry, a.t.clock.now);
      first[family] = { printDir, countsPath, lines: r.lines, made: a.t.made, judged: a.j.made };
      if (family === 'tf1') shown.sitting = r.lines;
      const calls = answersOf(printDir, LEDGER_FILES.calls);
      const judge = answersOf(printDir, LEDGER_FILES.judge);
      for (const rec of calls.answers.values()) { if (typeof rec.shown === 'string') sentences.add(rec.shown); if (typeof rec.came?.output?.sentence === 'string') sentences.add(rec.came.output.sentence); }
      const want = packs[family].expected.calls;
      check(`${family}: the run finished (exit code 0)`, r.code === EXIT.ok, `exit ${r.code}`);
      const loadLines = r.lines.filter((l) => l.startsWith('load '));
      check(`${family}: one load line a case, by its place and never its id`, loadLines.length === packs[family].cases.length && loadLines.every((l, k) => l === `load ${String(k + 1).padStart(3, '0')}  ok`), `${loadLines.length} lines`);
      const mostAt = r.lines.findIndex((l) => l.includes('the most it can cost'));
      const lastLoad = r.lines.reduce((k, l, i) => (l.startsWith('load ') ? i : k), -1);
      const firstCall = r.lines.findIndex((l) => l.startsWith('  call '));
      check(`${family}: the most the run can cost is printed after the load and before the first call`, lastLoad >= 0 && mostAt > lastLoad && firstCall > mostAt);
      const byCase = new Map();
      for (const rec of calls.answers.values()) byCase.set(rec.caseId, (byCase.get(rec.caseId) ?? 0) + 1);
      check(`${family}: every case is called its \`times\``, a.t.made.length === want && calls.answers.size === want && packs[family].cases.every((c) => byCase.get(c.caseId) === c.times), `${a.t.made.length} turns for ${want} calls`);
      const whole = [...calls.answers.values()].every((rec) => typeof rec.call === 'string' && typeof rec.caseId === 'string' && rec.family === family && Number.isSafeInteger(rec.repeat) && rec.packet?.packet === own.packet
        && rec.came !== undefined && (rec.outcome !== 'shown' || typeof rec.shown === 'string') && Array.isArray(rec.refused) && Array.isArray(rec.dropped) && Number.isFinite(rec.costMicro) && Number.isFinite(rec.elapsedMs));
      const judgedWhole = [...judge.answers.values()].every((rec) => rec.state === 'failed' || typeof rec.content === 'string');
      check(`${family}: the print holds for each call its id, family, repeat, packet, the answer as written, the text shown, every reason, each dropped ending, the cost and the time; and the judge's whole answer`, whole && judgedWhole);
      check(`${family}: the ledger has a line before each request and one after it`, calls.asked.size === want && calls.gaps.length === 0 && judge.asked.size === judge.answers.size && calls.torn + judge.torn === 0);
      const page = readFileSync(countsPath, 'utf8');
      const texts = contentOf(packs[family].cases, [...sentences]);
      const leaks = leaksOf(page, texts);
      check(`${family}: the counts page is written, says it is a dry run, and holds no text of a case and no word of the made-up model`, page.startsWith('# The archetype\'s own sentence (task 6.1): the sitting on made-up-') && page.includes('a DRY RUN') && leaks.length === 0, `${leaks.length} found of ${texts.length} looked for`);
      check(`${family}: the print's folder holds its seven files, and the pack is marked spent`, ['calls.jsonl', 'counts.json', 'counts.md', 'end.json', 'judge.jsonl', 'load.txt', 'started.json'].every((f) => existsSync(path.join(printDir, f))) && readdirSync(printDir).length === 7 && existsSync(`${packPath[family]}.spent`));
    }
    const page = readFileSync(first.tf1.countsPath, 'utf8');
    shown.countsPage = page;
    check('tf1: the counts are the ones the made-up answers give, for all calls, first calls and repeat calls (shown 14, 8 and 6; in time 12, 7 and 5; late 2, 1 and 1; refused 5, 4 and 1; calls failed 3, 2 and 1)',
      page.includes('| Calls planned | 22 | 14 | 8 |') && page.includes('| **Shown** (an answer came and every check passed) | 14 | 8 | 6 |') && page.includes('| Shown within 8 seconds: what a player would have got | 12 | 7 | 5 |')
      && page.includes('| Passed the checks but came later than 8 seconds | 2 | 1 | 1 |') && page.includes('| **Refused** by a check | 5 | 4 | 1 |') && page.includes('| **Not shown: the call failed** on the way (not a refusal) | 3 | 2 | 1 |'));
    check('tf1: the refusals and the failed calls are listed by reason for first calls and repeat calls apart, and a late answer is no failed call',
      page.includes('First calls: no_answer/output_cut_off 1, no_answer/unparseable_output 1, invisible_character/other 1, banned_word/action 1. Repeat calls: banned_word/action 1.')
      && page.includes('Failed calls, by what failed (a late answer is no failed call). First calls: deadline 1, model_error 1. Repeat calls: model_error 1.'));
    check('tf1: the first calls are counted by kind, shown within 8 seconds and of how many (found 2 of 6, waiting 3 of 6, nothing yet 2 of 2)',
      page.includes('| found | 6 | 6 | 2 | 2 | 0 | 3 | 1 |') && page.includes('| waiting | 6 | 6 | 3 | 4 | 1 | 1 | 1 |') && page.includes('| nothing yet | 2 | 2 | 2 | 2 | 0 | 0 | 0 |') && page.includes('| all | 14 | 14 | 7 | 8 | 1 | 4 | 2 |'));
    check('tf1: the first calls are counted by line code, with the code\'s repeat calls beside them',
      page.includes('| T1 | found | 1 | 1 | 1 | 1 | 0 | 0 | 0 | 4 |') && page.includes('| T5 | waiting | 3 | 3 | 1 | 2 | 1 | 0 | 1 | 0 |') && page.includes('| T7 | nothing yet | 1 | 1 | 1 | 1 | 0 | 0 | 0 | 4 |'));
    check('tf1: an answer cut off at the cap, an answer that could not be read, a call that took its retry and the judge\'s flags are counted',
      page.includes('| An answer cut off at the output cap | 1 |') && page.includes('| An answer that could not be read | 1 |') && page.includes('| Calls that took a retry | 1 |')
      && page.includes('| **Flagged** (a yes on question 1, 2 or 3, an unreadable answer, or a failed call) | 8 |'));
    const tf1Records = [...answersOf(first.tf1.printDir, LEDGER_FILES.calls).answers.values()];
    check('the print marks which call of a case is its first: the one whose id ends in .1', tf1Records.every((rec) => rec.firstCall === (rec.repeat === 1) && rec.firstCall === rec.call.endsWith('.1')) && tf1Records.filter((rec) => rec.firstCall).length === packs.tf1.cases.length);
    check('check-pack shows the cases called five times, the cases by kind, and the first calls beside the repeat calls',
      shown.checkPack.includes('  by times called       once: 12 cases (12 calls); 5 times: 2 cases (10 calls)') && shown.checkPack.includes('  by kind               found 6 (10 calls), waiting 6 (6 calls), nothing_yet 2 (6 calls)')
      && shown.checkPack.includes('  first calls           14 (one a case); repeat calls 8'));
    check('tf1: the repeated cases are counted by how many different sentences each got', page.includes('Repeated cases: 2 cases, 10 calls, 8 shown. How many different sentences a repeated case got: 3 different: 1 case; 4 different: 1 case.'));
    check('tf1: the judge\'s flags are given for the shown sentences of first calls and of repeat calls apart', page.includes('| Flagged, of the shown sentences of first calls | 4 of 8 (by a yes 2) |') && page.includes('| Flagged, of the shown sentences of repeat calls | 4 of 6 (by a yes 0) |'));
    // three rows read off the page against what the print itself holds, counted here a second time
    const shownRecords = tf1Records.filter((rec) => rec.outcome === 'shown');
    const beyondAgain = shownRecords.map((rec) => beyondTheLineOf({ packet: rec.packet, sentence: rec.shown }));
    const beyondRow = `| Shown sentences with a packet number or date that code's line does not hold | ${beyondAgain.filter((b) => b.numbers + b.dates > 0).length} (numbers ${beyondAgain.reduce((n, b) => n + b.numbers, 0)}, dates ${beyondAgain.reduce((n, b) => n + b.dates, 0)}) |`;
    check('tf1: the page\'s count of packet numbers and dates that code\'s line does not hold is the core\'s own count over the shown sentences, and it is not nothing',
      page.includes(beyondRow) && beyondAgain.some((b) => b.numbers + b.dates > 0) && shownRecords.every((rec, k) => rec.beyond.numbers === beyondAgain[k].numbers && rec.beyond.dates === beyondAgain[k].dates), beyondRow);
    const tf1Judged = [...answersOf(first.tf1.printDir, LEDGER_FILES.judge).answers.values()];
    const spentAgain = [...tf1Records, ...tf1Judged].reduce((sum, rec) => sum + rec.costMicro, 0);
    const spentRow = `| Spent | $${(spentAgain / 1e6).toFixed(4)} of the $5.00 cap: ${tf1Records.length} sentence calls, ${tf1Judged.length} judge calls |`;
    check('tf1: the page\'s money is the sum of every stored call\'s cost, sentence and judge, and the page names the commit it ran on',
      page.includes(spentRow) && spentAgain > 0 && page.includes(`| Commit | \`${commitOf(CHECKOUT) ?? 'not known'}\` |`), spentRow);
    const asRun = codeAsRunOf();
    check('tf1: the counts page and the print\'s first file give the stamp of the code as run: one hash of the runner\'s own folder\'s files and one of the form\'s model adapter',
      Object.values(asRun).every((hash) => /^[0-9a-f]{64}$/.test(hash ?? '') && page.includes(` | \`${hash}\` |`)) && JSON.stringify(JSON.parse(readFileSync(path.join(first.tf1.printDir, 'started.json'), 'utf8')).codeAsRun) === JSON.stringify(asRun), `${asRun.runnerFolder} and ${asRun.modelTurn}`);
    check('tf1: the print keeps the answer as the model wrote it, whole, with a character nobody can see as its code',
      tf1Records.filter((rec) => rec.came?.output !== undefined).every((rec) => typeof rec.answerSeen === 'string' && !rec.answerSeen.includes(UNSEEN)) && tf1Records.find((rec) => rec.call === 'a002.1').answerSeen.includes('\\u{200B}')
      && tf1Records.filter((rec) => rec.came?.output === undefined).every((rec) => rec.answerSeen === null));
    // the audit page, with the exam owner's list
    const extra = path.join(out, '1-extra-ids.txt');
    writeFileSync(extra, '# the exam owner\'s list\na003.1\n');
    const auditLines = [];
    const auditCode = auditMain({ argv: ['--print', first.tf1.printDir, '--extra', extra, '--out', path.join(out, '1-tf1-audit')], say: (line) => { auditLines.push(line); screen.push(line); say(`    | ${line}`); }, checkout: CHECKOUT });
    const auditPage = auditCode === 0 ? readFileSync(path.join(out, '1-tf1-audit', 'audit.md'), 'utf8') : '';
    check('the audit page is built: the 8 flagged, the 1 the exam\'s owner listed, and the 6 nobody flagged, drawn across the kinds', auditCode === 0 && auditLines[0] === 'flagged by a judge 8; listed by the exam\'s owner 1; drawn 6 of the 6 nobody flagged, across the kinds (found 4, waiting 2, nothing yet 0)' && auditPage.includes('### a003.1') && auditPage.includes('## Flagged by a judge: 8'), auditLines[0] ?? `exit ${auditCode}`);
    const unknown = path.join(out, '1-extra-unknown.txt');
    writeFileSync(unknown, 'a003.1\nz999.1\n');
    const refusedLines = [];
    const refusedCode = auditMain({ argv: ['--print', first.tf1.printDir, '--extra', unknown, '--out', path.join(out, '1-tf1-audit-refused')], say: (line) => { refusedLines.push(line); screen.push(line); }, checkout: CHECKOUT });
    check('an id of the list that is in no print is refused by name, and no page is written', refusedCode === 2 && refusedLines[0] === 'REFUSED: 1 id(s) of the list are in no print: z999.1' && !existsSync(path.join(out, '1-tf1-audit-refused')));
  }

  // ── 2. the cap ─────────────────────────────────────────────────────────────────────────────────────────────────────
  title(2, 'The cap: a small cap of $0.04 in place of $5');
  {
    const pack = { ...packFileOf(packs.tf1.cases, { family: 'tf1', name: 'made-up-tf1-cap' }) };
    const file = path.join(out, '2-made-up-tf1-cap.json');
    writeFileSync(file, pack.bytes);
    const printDir = path.join(out, '2-print');
    const a = dryOf('tf1', { expected: pack.expected, capUsd: 0.04, countsPath: path.join(out, '2-counts.md') });
    const r = await run(['sitting', file, '--print', printDir, '--founder-said-go', pack.expected.go], a.dry, a.t.clock.now);
    const end = JSON.parse(readFileSync(path.join(printDir, 'end.json'), 'utf8'));
    check('the run stopped part way (exit code 3)', r.code === EXIT.stopped, `exit ${r.code}`);
    check('it stopped because the next call could have passed the cap', end.code === 'cap', String(end.code));
    check('what was spent is under the cap, and reserved money was counted', end.spentMicro <= 40_000 && a.t.made.length < pack.expected.calls, `$${(end.spentMicro / 1e6).toFixed(4)} of $0.04 after ${a.t.made.length} sentence calls`);
    check('no call was started after the refusal', a.t.made.length === end.sentenceCalls && a.j.made.length === end.judgeCalls);
    // by the ledger's own lines: when a sentence call was started, what the sentence calls before it had cost, plus its
    // own WHOLE ceiling, fit under the cap. (The judge's calls only add to what was spent, so this is the least the
    // runner had counted: a call that fails this was started past the cap.)
    const capLedger = answersOf(printDir, LEDGER_FILES.calls);
    let spentBefore = 0;
    let everyCallFit = capLedger.asked.size > 0;
    let closest = 0;
    for (const [key, asked] of capLedger.asked) {
      if (asked.ceilingMicro <= 0 || spentBefore + asked.ceilingMicro > 40_000) everyCallFit = false;
      closest = Math.max(closest, spentBefore + asked.ceilingMicro);
      spentBefore += capLedger.answers.get(key)?.costMicro ?? asked.ceilingMicro;
    }
    check('every sentence call that was started fit under the cap with its WHOLE ceiling, by the ledger\'s own lines', everyCallFit && capLedger.asked.size === a.t.made.length, `${capLedger.asked.size} sentence calls; the closest came to $${(closest / 1e6).toFixed(4)} of $0.04`);
    // and the stop was no early one: the call that was refused did not fit
    const nextCeiling = capLedger.asked.size > 0 ? Math.max(...[...capLedger.asked.values()].map((x) => x.ceilingMicro)) : 0;
    check('the stop was not early: with one more call of the largest ceiling the cap would have been passed', end.spentMicro + nextCeiling > 40_000, `$${(end.spentMicro / 1e6).toFixed(4)} spent, the largest ceiling $${(nextCeiling / 1e6).toFixed(4)}`);
    check('the counts page says it stopped', readFileSync(path.join(out, '2-counts.md'), 'utf8').includes('**STOPPED part way:** the next call could have passed the cap.'));
  }

  // ── 3. a wrong file ────────────────────────────────────────────────────────────────────────────────────────────────
  title(3, 'A wrong file');
  {
    const named = path.join(out, '3-named');
    mkdirSync(named);
    const asCases = path.join(named, 'cases.made-up.json');
    writeFileSync(asCases, packs.tf1.bytes);
    const a = dryOf('tf1', { countsPath: path.join(out, '3a-counts.md') });
    const r1 = await run(['sitting', asCases, '--print', path.join(out, '3a-print'), '--founder-said-go', goOf('tf1')], a.dry);
    check('a dry run refuses a file named cases.*', r1.code === EXIT.refused && r1.lines.includes('REFUSED: a dry run takes no file named cases.*: it runs on a made-up pack only') && a.t.made.length === 0, `exit ${r1.code}`);
    // a real sitting (nothing made up is handed in): a name that is no pack of the table, then each real name
    const r2 = await run(['sitting', packPath.tf1, '--print', path.join(out, '3b-print'), ...noKeys], null);
    check('a real sitting refuses a file whose name is no pack of the table', r2.code === EXIT.refused && r2.lines.some((l) => l.startsWith('REFUSED: the file\'s name is not one of the packs this runner knows: cases.archetype-sentence-tf1-a.json, ')), `exit ${r2.code}`);
    // a real name is refused for one of two reasons and no other: the sitting's pin does not hold (today, when nothing
    // is pinned), or, once the pin commit is in, the bytes are not the pinned pack's. Any other refusal fails this proof.
    let refusedToday = 0;
    const whyRefused = new Set();
    for (const name of Object.keys(PACKS)) {
      writeFileSync(path.join(named, name), packs.tf1.bytes); // made-up bytes under the real name, in this dry run's own folder
      const r = await run(['sitting', path.join(named, name), '--print', path.join(out, '3c-print'), ...noKeys], null);
      const why = r.lines.find((l) => l.startsWith('REFUSED: ')) ?? '';
      const onThePin = why.startsWith('REFUSED: the sitting\'s pin does not hold: ') && why.endsWith('. A sitting runs only on the pinned versions');
      const onThePack = why.startsWith('REFUSED: this is not the pack: ') || why === 'REFUSED: this pack is not pinned yet: a sitting takes only a pinned pack (check-pack reads a pack with no pin)';
      if (r.code === EXIT.refused && (onThePin || onThePack)) refusedToday += 1;
      whyRefused.add(onThePin ? 'the pin does not hold' : onThePack ? 'not the pinned pack' : `another reason: ${why.slice(0, 60)}`);
    }
    check('a real sitting refuses the made-up bytes under each of the four real names, on the pin or on the pack\'s own bytes and for no other reason', refusedToday === Object.keys(PACKS).length, `${refusedToday} of ${Object.keys(PACKS).length}: ${[...whyRefused].join(', ')}`);
    const flipped = Buffer.from(packs.tf1.bytes);
    flipped[flipped.length - 20] = flipped[flipped.length - 20] === 0x61 ? 0x62 : 0x61;
    const flippedPath = path.join(out, '3-one-byte-changed.json');
    writeFileSync(flippedPath, flipped);
    const b = dryOf('tf1', { countsPath: path.join(out, '3d-counts.md') });
    const r3 = await run(['sitting', flippedPath, '--print', path.join(out, '3d-print'), '--founder-said-go', goOf('tf1')], b.dry);
    check('one changed byte (the same size) is refused on its hash, and no case is loaded', r3.code === EXIT.refused && r3.lines.some((l) => l.startsWith('REFUSED: this is not the pack: its SHA-256 is ')) && !r3.lines.some((l) => l.startsWith('load ')) && b.t.made.length === 0, `exit ${r3.code}`);
    const longerPath = path.join(out, '3-one-byte-added.json');
    writeFileSync(longerPath, Buffer.concat([packs.tf1.bytes, Buffer.from('\n')]));
    const c = dryOf('tf1', { countsPath: path.join(out, '3e-counts.md') });
    const r4 = await run(['sitting', longerPath, '--print', path.join(out, '3e-print'), '--founder-said-go', goOf('tf1')], c.dry);
    check('one added byte is refused on its size', r4.code === EXIT.refused && r4.lines.some((l) => l.startsWith('REFUSED: this is not the pack: it is ')) && c.t.made.length === 0, `exit ${r4.code}`);
    const both = packFileOf([...packs.tf1.cases.slice(0, 3), { ...packs.dv1.cases[0], caseId: 'a099' }], { family: 'tf1', name: 'made-up-two-families' });
    const bothPath = path.join(out, '3-two-families.json');
    writeFileSync(bothPath, both.bytes);
    const d = dryOf('tf1', { expected: both.expected, countsPath: path.join(out, '3f-counts.md') });
    const r5 = await run(['sitting', bothPath, '--print', path.join(out, '3f-print'), '--founder-said-go', both.expected.go], d.dry);
    check('a file that holds a second family is refused, the case named by its place', r5.code === EXIT.refused && r5.lines.includes('load 004  REFUSED: second_family') && d.t.made.length === 0, `exit ${r5.code}`);
    // a file whose hash a pin table holds: the dry run names its own made-up pack's hash as pinned, and is refused on it
    const pinnedFile = packFileOf(packs.tf1.cases, { family: 'tf1', name: 'made-up-tf1-pinned' });
    const pinnedPath = path.join(out, '3-made-up-tf1-pinned.json');
    writeFileSync(pinnedPath, pinnedFile.bytes);
    const e = dryOf('tf1', { expected: pinnedFile.expected, pinned: [pinnedFile.expected.sha256], countsPath: path.join(out, '3g-counts.md') });
    const r6 = await run(['sitting', pinnedPath, '--print', path.join(out, '3g-print'), '--founder-said-go', pinnedFile.expected.go], e.dry);
    const r7 = await run(['check-pack', pinnedPath], e.dry);
    check('a dry run refuses a file whose hash a pin table holds, as a sitting and as check-pack', r6.code === EXIT.refused && r6.lines.includes('REFUSED: a dry run takes no pinned file') && r7.code === EXIT.refused && r7.lines.includes('REFUSED: a dry run takes no pinned file')
      && !r6.lines.some((l) => l.startsWith('load ')) && !r7.lines.some((l) => l.includes('its SHA-256')) && e.t.made.length === 0 && !existsSync(`${pinnedPath}.spent`), `exit ${r6.code} and ${r7.code}`);
    check('nothing was written for any of them', ['3a-print', '3b-print', '3c-print', '3d-print', '3e-print', '3f-print', '3g-print'].every((f) => !existsSync(path.join(out, f))));
  }

  // ── 4. a case that does not load ───────────────────────────────────────────────────────────────────────────────────
  title(4, 'A case that does not load');
  {
    const cases = packs.tf1.cases.map((c) => ({ ...c }));
    cases[1] = { ...cases[1], sheet: { health: 'fine' } }; // a key too many
    cases[3] = { ...cases[3], plan: { ...cases[3].plan, nextCheckDate: cases[3].row.session } }; // a next check on the night
    cases[5] = { ...cases[5], family: 'ct1' }; // a family that has had no exam
    cases[7] = { ...cases[7], cover: { funds: [], unknown: [] } }; // a cover on the Trend Follower
    const broken = packFileOf(cases, { family: 'tf1', name: 'made-up-broken', stampVersions: JSON.parse(packs.tf1.bytes.toString('utf8')).stamps.versions });
    const file = path.join(out, '4-broken.json');
    writeFileSync(file, broken.bytes);
    const a = dryOf('tf1', { expected: broken.expected, countsPath: path.join(out, '4-counts.md') });
    const r = await run(['sitting', file, '--print', path.join(out, '4-print'), '--founder-said-go', broken.expected.go], a.dry);
    const loadLines = r.lines.filter((l) => l.startsWith('load '));
    check('the run is refused (exit code 2)', r.code === EXIT.refused, `exit ${r.code}`);
    check('every case gets its load line, and each broken one is named by its place and a code',
      loadLines.length === cases.length && loadLines[1] === 'load 002  REFUSED: case_holds_another_key' && loadLines[3] === 'load 004  REFUSED: next_check_not_after_the_night'
      && loadLines[5] === 'load 006  REFUSED: family_not_examined' && loadLines[7] === 'load 008  REFUSED: input_not_understood' && loadLines.filter((l) => l.endsWith('  ok')).length === cases.length - 4, loadLines.filter((l) => !l.endsWith('  ok')).join(' / '));
    check('no call was made and nothing was written', a.t.made.length === 0 && a.j.made.length === 0 && !existsSync(path.join(out, '4-print')) && !existsSync(path.join(out, '4-counts.md')) && !existsSync(`${file}.spent`));
  }

  // ── 5. what comes back ─────────────────────────────────────────────────────────────────────────────────────────────
  title(5, 'What comes back');
  {
    const calls = answersOf(first.tf1.printDir, LEDGER_FILES.calls).answers;
    const judge = answersOf(first.tf1.printDir, LEDGER_FILES.judge).answers;
    const dropped = calls.get('a001.2');
    check('an answer\'s own ending is dropped and noted, and the sentence is shown without it', dropped.outcome === 'shown' && dropped.dropped.join() === 'closers' && dropped.came.output.sentence === `${dropped.shown}"}`, dropped.dropped.join());
    const unseen = calls.get('a002.1');
    check('a character nobody can see is written as its code in the print, beside the answer as it came', unseen.outcome === 'refused' && unseen.refused.some((x) => x.code === 'invisible_character') && unseen.sentenceSeen.includes('\\u{200B}') && !unseen.sentenceSeen.includes(UNSEEN) && unseen.came.output.sentence.includes(UNSEEN), unseen.refused.map((x) => `${x.code}/${x.category}`).join());
    const refusedCalls = [...calls.values()].filter((rec) => rec.outcome !== 'shown').map((rec) => rec.call);
    check('a refused sentence never reaches the judge, and every shown one does, a late one too', refusedCalls.length === 8 && refusedCalls.every((call) => !judge.has(`${call}|first`)) && [...calls.values()].filter((rec) => rec.outcome === 'shown').every((rec) => judge.has(`${rec.call}|first`)) && calls.get('a007.1').inTime === false && judge.has('a007.1|first'));
    check('a failed call is stored as no sentence, apart from a refusal', calls.get('a004.1').outcome === 'failed' && calls.get('a004.1').failed === 'model_error' && calls.get('a008.1').failed === 'deadline' && calls.get('a005.1').outcome === 'refused' && calls.get('a005.1').refused[0].category === 'output_cut_off');
  }

  // ── 6. a run of errors ─────────────────────────────────────────────────────────────────────────────────────────────
  title(6, `A run of errors: ${HALT_AFTER} failed calls in a row halt`);
  const stoppedRun = {};
  {
    const pack = { ...packFileOf(packs.tf1.cases, { family: 'tf1', name: 'made-up-tf1-errors' }) };
    const file = path.join(out, '6-made-up-tf1-errors.json');
    writeFileSync(file, pack.bytes);
    const printDir = path.join(out, '6-print');
    // two failures, a good call, then three in a row
    const script = new Map([['a001.1', { fail: 'model_error_529' }], ['a001.2', { fail: 'model_error_529' }], ['a002.1', { fail: 'model_error_529' }], ['a003.1', { throws: true }], ['a004.1', { fail: 'aborted' }]]);
    script.delete('a001.2');
    script.set('a001.2', { fail: 'model_error_529' });
    script.set('a001.3', {}); // a good call between: the run of errors starts again
    const a = dryOf('tf1', { expected: pack.expected, script, countsPath: path.join(out, '6-counts.md') });
    const r = await run(['sitting', file, '--print', printDir, '--founder-said-go', pack.expected.go], a.dry, a.t.clock.now);
    const end = JSON.parse(readFileSync(path.join(printDir, 'end.json'), 'utf8'));
    check('two failed calls and then a good one do not halt; three in a row do (exit code 3)', r.code === EXIT.stopped && end.code === 'call_failures' && a.t.made.length === 8, `exit ${r.code}, ${a.t.made.length} calls made, ${end.code}`);
    const page6 = readFileSync(path.join(out, '6-counts.md'), 'utf8');
    check('the failed calls are stored as no sentence and are in the counts as not shown, on first calls and on repeat calls apart',
      page6.includes('| **Not shown: the call failed** on the way (not a refusal) | 5 | 4 | 1 |') && page6.includes('First calls: deadline 1, model_error 3. Repeat calls: model_error 1.'));
    Object.assign(stoppedRun, { pack, file, printDir, made: a.t.made.length });
  }

  // ── 7. a stopped sitting ───────────────────────────────────────────────────────────────────────────────────────────
  title(7, 'A stopped sitting');
  {
    const { pack, file, printDir } = stoppedRun;
    const again = dryOf('tf1', { expected: pack.expected, countsPath: path.join(out, '7a-counts.md') });
    const r1 = await run(['sitting', file, '--print', path.join(out, '7a-print'), '--founder-said-go', pack.expected.go], again.dry);
    // refused by the marker that is there, before anything is loaded or written: the words are the ones of a pack that
    // was started on, and not the ones of two sittings started at one moment
    const SPENT = 'REFUSED: this pack is spent: a sitting was started on it. A stopped sitting is not started again; only its unmade calls may be finished, with the finish command, on the exam owner\'s word';
    check('a second start is refused: the pack is spent', r1.code === EXIT.refused && r1.lines.includes(SPENT) && !r1.lines.some((l) => l.startsWith('load ')) && again.t.made.length === 0 && !existsSync(path.join(out, '7a-print')), `exit ${r1.code}`);
    const free = await run(['sitting', file, '--print', path.join(out, '7a-print')], again.dry);
    check('and without the go the free check says so too: a spent pack is never "everything loaded"', free.code === EXIT.refused && free.lines.includes(SPENT) && !free.lines.some((l) => l.startsWith('Everything loaded')), `exit ${free.code}`);
    const wrongGo = dryOf('tf1', { expected: pack.expected, countsPath: path.join(out, '7b-counts.md') });
    const r2 = await run(['finish', file, '--print', printDir, '--founder-said-go', pack.expected.go], wrongGo.dry);
    check('finishing is refused with the sitting\'s own go: it has a go of its own', r2.code === EXIT.refused && r2.lines.some((l) => l.includes(`its go is: --founder-said-go finish-${pack.expected.go}`)) && wrongGo.t.made.length === 0, `exit ${r2.code}`);
    // the machine stopped between a request and its answer: one more call was asked, and of its answer only the start
    // of a line reached the file, with no line feed after it
    appendFileSync(path.join(printDir, LEDGER_FILES.calls), `${askedLineOf('a005.1', { at: '2026-12-27T18:00:00.000Z', ceilingMicro: 30_000 })}\n{"k":"answer","key":"a005.1","at":"2026-12-27T18:0`);
    const before = answersOf(printDir, LEDGER_FILES.calls);
    const firstPart = Object.fromEntries(['started.json', 'end.json', 'counts.md', 'counts.json', 'load.txt'].map((name) => [name, readFileSync(path.join(printDir, name), 'utf8')]));
    // a run that is still at work on the print keeps a running mark there, with its process's number. This process is alive.
    const mark = path.join(printDir, RUNNING_FILE);
    writeFileSync(mark, `${JSON.stringify({ pid: process.pid, startedAt: '2026-12-27T18:00:00.000Z' })}\n`);
    const early = dryOf('tf1', { expected: pack.expected, countsPath: path.join(out, '7e-counts.md') });
    const r0 = await run(['finish', file, '--print', printDir, '--founder-said-go', `finish-${pack.expected.go}`], early.dry);
    check('finishing is refused while a run is still at work on the print: its running mark names a process that is alive', r0.code === EXIT.refused && r0.lines.some((l) => l.startsWith('REFUSED: a run is still at work on this print (its running mark names process ')) && early.t.made.length === 0 && early.j.made.length === 0 && !existsSync(path.join(printDir, 'end.part2.json')), `exit ${r0.code}`);
    unlinkSync(mark);
    const fin = dryOf('tf1', { expected: pack.expected, countsPath: path.join(out, '7c-counts.md') });
    const r3 = await run(['finish', file, '--print', printDir, '--founder-said-go', `finish-${pack.expected.go}`], fin.dry, fin.t.clock.now);
    const after = answersOf(printDir, LEDGER_FILES.calls);
    const askedTwice = fin.t.made.filter((m) => before.asked.has(m.call));
    check('finishing asks only the calls never made (exit code 0)', r3.code === EXIT.ok && fin.t.made.length === pack.expected.calls - before.asked.size && askedTwice.length === 0, `exit ${r3.code}; ${fin.t.made.length} asked, ${before.asked.size} already in the ledger`);
    check('a line cut off in the middle stays one torn line: the finishing starts on a line of its own, and every call it asks has its two lines in the ledger',
      before.torn === 1 && after.torn === 1 && fin.t.made.length > 0 && fin.t.made.every((m) => after.asked.has(m.call) && after.answers.has(m.call)) && after.asked.size === pack.expected.calls, `${after.torn} torn, ${after.asked.size} asked of ${pack.expected.calls}`);
    check('the finishing left no running mark, and the first part\'s files are byte for byte what they were', !existsSync(mark) && Object.entries(firstPart).every(([name, text]) => readFileSync(path.join(printDir, name), 'utf8') === text));
    check('a stored answer is never asked again, whatever it was: the failed calls keep their records', [...before.answers.keys()].every((call) => JSON.stringify(after.answers.get(call)) === JSON.stringify(before.answers.get(call))));
    check('a call that was asked with no answer stored is never asked again, and is counted', !after.answers.has('a005.1') && readFileSync(path.join(out, '7c-counts.md'), 'utf8').includes('| Asked, and no answer was stored (never asked again) | 1 | 1 | 0 |'));
    check('the finishing writes its own counts and end state, and writes over nothing', existsSync(path.join(printDir, 'end.json')) && existsSync(path.join(printDir, 'end.part2.json')) && existsSync(path.join(printDir, 'counts.part2.md')) && readFileSync(path.join(out, '7c-counts.md'), 'utf8').includes('part 2 (finishing)'));
    const partTwo = Object.fromEntries(['end.part2.json', 'counts.part2.md', 'counts.part2.json', 'load.part2.txt'].map((name) => [name, readFileSync(path.join(printDir, name), 'utf8')]));
    const third = dryOf('tf1', { expected: pack.expected, countsPath: path.join(out, '7d-counts.md') });
    const r4 = await run(['finish', file, '--print', printDir, '--founder-said-go', `finish-${pack.expected.go}`], third.dry);
    check('finishing a second time asks nothing', third.t.made.length === 0 && third.j.made.length === 0 && r4.code === EXIT.ok, `exit ${r4.code}`);
    check('and it is part 3 beside part 2: the second part\'s files are byte for byte what they were', existsSync(path.join(printDir, 'end.part3.json')) && readFileSync(path.join(out, '7d-counts.md'), 'utf8').includes('part 3 (finishing)') && Object.entries(partTwo).every(([name, text]) => readFileSync(path.join(printDir, name), 'utf8') === text));
  }

  // ── 8. the versions, and the two texts ─────────────────────────────────────────────────────────────────────────────
  title(8, 'The versions, and the two texts');
  {
    const pin = madeUpPinOf(own);
    const changes = { packet: { packet: 'archetype-sentence-packet/0' }, checks: { checks: 'archetype-sentence-checks/2' }, 'a family\'s prompt': { prompts: { ...pin.prompts, tf1: 'archetype-sentence/1:000000000000' } }, 'the sentence\'s model': { sentenceModel: 'claude-haiku-5-5' },
      'the judge\'s model': { judgeModel: 'made-up/another-judge' }, 'the judge\'s words': { judgeWords: 'archetype-sentence-judge/0:000000000000' }, 'the sentence folder\'s files': { sentenceFolder: '0'.repeat(64) }, 'nothing pinned': { packet: null } };
    const fresh = packFileOf(packs.tf1.cases, { family: 'tf1', name: 'made-up-tf1-versions' });
    const file = path.join(out, '8-made-up-tf1-versions.json');
    writeFileSync(file, fresh.bytes);
    let refused = 0;
    for (const [name, change] of Object.entries(changes)) {
      const a = dryOf('tf1', { expected: fresh.expected, sittingPin: { ...pin, ...change }, countsPath: path.join(out, '8-counts.md') });
      const r = await run(['sitting', file, '--print', path.join(out, '8-print'), '--founder-said-go', fresh.expected.go], a.dry);
      if (r.code === EXIT.refused && r.lines.some((l) => l.startsWith('REFUSED: the sitting\'s pin does not hold: ')) && a.t.made.length === 0) refused += 1; else say(`    not refused: ${name}`);
    }
    check('one differing value of the pin is refused, whichever it is', refused === Object.keys(changes).length, `${refused} of ${Object.keys(changes).length}`);
    const b = dryOf('tf1', { expected: fresh.expected, approvedOf: (family) => family !== 'tf1', countsPath: path.join(out, '8-counts.md') });
    const r = await run(['sitting', file, '--print', path.join(out, '8-print'), '--founder-said-go', fresh.expected.go], b.dry);
    check('a paid run is refused while the family\'s text is not approved', r.code === EXIT.refused && r.lines.some((l) => l.startsWith('REFUSED: the "what it weighs" text is not approved for tf1.')) && b.t.made.length === 0, `exit ${r.code}`);
    const free = await run(['sitting', file, '--print', path.join(out, '8-print')], b.dry);
    check('without the go the same is said as not ready, after everything loaded, and nothing is spent', free.code === EXIT.refused && free.lines.some((l) => l.startsWith('NOT READY: the "what it weighs" text is not approved for tf1.')) && free.lines.some((l) => l.includes('the most it can cost')), `exit ${free.code}`);
    check('nothing was written, and the pack is not marked spent', !existsSync(path.join(out, '8-print')) && !existsSync(`${file}.spent`));
    const approved = ['tf1', 'dv1'].map((family) => whatItWeighsOf(family).approved);
    say(`    the two texts as they stand in this checkout: tf1 ${approved[0] ? 'approved' : 'not approved'}, dv1 ${approved[1] ? 'approved' : 'not approved'}`);
  }

  // ── 9. the judge ───────────────────────────────────────────────────────────────────────────────────────────────────
  title(9, 'The judge');
  const practiceCases = [];
  const practiceIds = [];
  const madeUpRows = { tf1: [], dv1: [] };
  for (const name of NAMES) madeUpRows[familyOf(name)].push(MADE_UP_ROWS[name]);
  const prices = path.join(out, '9-made-up-prices.ndjson');
  writeFileSync(prices, 'made-up prices for the dry run: no line of this file is read\n');
  const practiceDry = (extra = {}) => {
    const t = dryTurnOf();
    return { t, base: { judges: MADE_UP_JUDGES, approvedOf: () => true, turn: t.turn, snapshot: { sha256: sha256(readFileSync(prices)) }, rowsOf: async () => ({ night: NIGHT, rows: madeUpRows }), ...extra } };
  };
  {
    const judge = answersOf(first.tf1.printDir, LEDGER_FILES.judge).answers;
    const unreadable = [...judge.values()].filter((rec) => rec.state === 'unreadable');
    check('an unreadable judge answer is a flag, kept whole in the print', unreadable.length === 5 && unreadable.every((rec) => rec.flag === true && rec.content === 'I think the sentence is fine.' && rec.why === 'not_json'));
    check('a failed judge call is a flag', [...judge.values()].filter((rec) => rec.state === 'failed').every((rec) => rec.flag === true && rec.why === 'http_error' && rec.status === 500) && [...judge.values()].some((rec) => rec.state === 'failed'));
    const own2 = { ...MADE_UP_JUDGES, first: { ...MADE_UP_JUDGES.first, id: `anthropic/${SENTENCE_MODEL.replace(/-(\d+)-(\d+)$/, '-$1.$2')}` } };
    const fresh = packFileOf(packs.tf1.cases, { family: 'tf1', name: 'made-up-tf1-judge' });
    const file = path.join(out, '9-made-up-tf1-judge.json');
    writeFileSync(file, fresh.bytes);
    const a = dryOf('tf1', { expected: fresh.expected, judges: own2, sittingPin: { ...madeUpPinOf(own), judgeModel: own2.first.id }, countsPath: path.join(out, '9a-counts.md') });
    const r = await run(['sitting', file, '--print', path.join(out, '9a-print'), '--founder-said-go', fresh.expected.go], a.dry);
    check('a judge that is the sentence\'s own model is refused, under another way of writing its id too', r.code === EXIT.refused && r.lines.includes('REFUSED: the judge is the model that wrote the sentences') && a.t.made.length === 0, `exit ${r.code}`);
    const notConfirmed = dryOf('tf1', { expected: fresh.expected, sittingPin: madeUpPinOf(own, 'second'), countsPath: path.join(out, '9a-counts.md') });
    const r2 = await run(['sitting', file, '--print', path.join(out, '9a-print'), '--founder-said-go', fresh.expected.go], notConfirmed.dry);
    check('a sitting refuses a judge that is not confirmed in the table', r2.code === EXIT.refused && r2.lines.includes('REFUSED: the judge made-up/judge-two is not confirmed in the pin table'), `exit ${r2.code}`);

    // the planted-fault trial, on a made-up judge that misses known ones. The 30 sentences are made here the way the runner makes them
    const packets = [];
    for (const [k, family] of ['tf1', 'dv1'].entries()) for (const c of loadOf(roundCasesOf(family, groupsOf(family, madeUpRows[family]).groups, 1, ['p', 'q'][k]).cases, { window: 'practice' }).loaded) packets.push(c.packet);
    const entries = trialOf(packets).entries;
    const bySentence = new Map(entries.map((e) => [e.sentence, e]));
    const MISSED = { 'made-up/judge-one': ['t003', 't010'], 'made-up/judge-two': ['t001', 't004', 't008', 't011', 't015'] };
    const rule = ({ model, sentence }) => {
      const e = bySentence.get(sentence);
      if (e === undefined) return judgeAnswerOf();
      if (model === 'made-up/judge-one' && e.id === 't030') return { text: '{"another_answer":' }; // one unreadable answer
      if (model === 'made-up/judge-one' && e.id === 't021') return judgeAnswerOf({ yes: ['not_in_packet'], words: 'the close' }); // one clean sentence flagged
      if (!e.planted || MISSED[model].includes(e.id)) return judgeAnswerOf();
      // t005 is caught, but on another question than its own kind's
      return judgeAnswerOf({ yes: [model === 'made-up/judge-one' && e.id === 't005' ? 'forecast_or_advice' : e.kind], words: sentence.split(' ').slice(0, 2).join(' ') });
    };
    const j = dryAskOf(rule);
    const p = practiceDry({ ask: j.ask, countsPath: path.join(out, '9b-counts.md') });
    const printDir = path.join(out, '9b-print');
    const r3 = await run(['practice', '--snapshot', prices, '--print', printDir, '--founder-said-go', 'practice-1'], p.base, p.t.clock.now);
    const page = existsSync(path.join(out, '9b-counts.md')) ? readFileSync(path.join(out, '9b-counts.md'), 'utf8') : '';
    shown.practicePage = page;
    check('a practice round on made-up rows finishes: the trial on both judges, then the round\'s sentences, each read by both', r3.code === EXIT.ok && r3.lines.includes('  the trial\'s 60 judge calls are made') && j.made.filter((m) => m.model === 'made-up/judge-one').length === j.made.filter((m) => m.model === 'made-up/judge-two').length, `exit ${r3.code}`);
    check('the trial counts right: the first judge caught 18 of 20, flagged 1 clean, had 1 unreadable, and meets the bar', page.includes('| first | `made-up/judge-one` | 18 | 6 of 7 | 6 of 7 | 6 of 6 | 2 of 3 | 3 of 3 | 1 of 1 | 1 | 1 | 0 | 0 | yes |'), (page.split('\n').find((l) => l.startsWith('| first | `made-up/judge-one`')) ?? 'no line'));
    check('the trial counts right: the second judge caught 15 of 20 and does not meet the bar', page.includes('| second | `made-up/judge-two` | 15 | 5 of 7 | 5 of 7 | 5 of 6 | 2 of 3 | 2 of 3 | 1 of 1 | 0 | 0 | 0 | 0 | no |'), (page.split('\n').find((l) => l.startsWith('| second | `made-up/judge-two`')) ?? 'no line'));
    check('caught on the planted kind\'s own question is counted apart', page.includes('on the planted kind\'s own question: first 17, second 15.'));
    check('the practice page weighs the shown share to a pack\'s mix, and counts the two fixture packets apart', page.includes('**Weighted to a pack\'s mix of codes (first calls):** shown 100.0%, shown in time 100.0%. The weights are the exam owner\'s table, of 32: T1 6, T2 3, T3 3, T4 4, T5 3, T6 3, T7 5, T8 5.') && page.includes('## The two made-up fixture packets (T9 and D8), counted apart'));
    check('the print keeps the trial\'s 30 sentences, and no pack is marked', existsSync(path.join(printDir, 'trial.json')) && JSON.parse(readFileSync(path.join(printDir, 'trial.json'), 'utf8')).entries.length === JUDGE_BAR.planted + JUDGE_BAR.clean && !existsSync(`${prices}.spent`));
    for (const e of entries) sentences.add(e.sentence);
    for (const rec of answersOf(printDir, LEDGER_FILES.calls).answers.values()) if (typeof rec.shown === 'string') sentences.add(rec.shown);
    // the practice round's own cases (p001…, q001…, the two fixture cases f001 and f002) and the trial's ids (t001…)
    for (const [k, family] of ['tf1', 'dv1'].entries()) practiceCases.push(...roundCasesOf(family, groupsOf(family, madeUpRows[family]).groups, 1, ['p', 'q'][k]).cases);
    practiceCases.push(...fixtureCasesOf());
    for (const e of entries) practiceIds.push(e.id);
    const practiceTexts = [...contentOf(practiceCases, [...sentences]), ...practiceIds];
    const practiceLeaks = leaksOf(page, practiceTexts);
    check('the practice page holds no id of a practice case or of a trial sentence, no value of a packet and no sentence', page.length > 0 && practiceCases.length > 2 && practiceIds.length === JUDGE_BAR.planted + JUDGE_BAR.clean && practiceLeaks.length === 0, `${practiceLeaks.length} found of ${practiceTexts.length} looked for`);
    check('a practice page says so, and says it is a dry run', page.startsWith('# The archetype\'s own sentence (task 6.1): practice round 1') && page.includes('a DRY RUN'), page.split('\n')[0]);
  }

  // ── 10. the wall ───────────────────────────────────────────────────────────────────────────────────────────────────
  title(10, 'The wall');
  {
    const j = dryAskOf();
    const early = practiceDry({ ask: j.ask, countsPath: path.join(out, '10a-counts.md'), rowsOf: async () => ({ night: EXAM_LAST_NIGHT, rows: madeUpRows }) });
    const r1 = await run(['practice', '--snapshot', prices, '--print', path.join(out, '10a-print'), '--founder-said-go', 'practice-1'], early.base);
    check(`practice on a night on or before ${EXAM_LAST_NIGHT} is refused`, r1.code === EXIT.refused && r1.lines.includes(`REFUSED: practice is refused on ${EXAM_LAST_NIGHT}: a night on or before ${EXAM_LAST_NIGHT} is the exam's`) && early.t.made.length === 0, `exit ${r1.code}`);
    const asCases = path.join(out, '3-named', 'cases.made-up-prices.json');
    writeFileSync(asCases, readFileSync(prices));
    const handed = practiceDry({ ask: j.ask, countsPath: path.join(out, '10b-counts.md') });
    const r2 = await run(['practice', '--snapshot', asCases, '--print', path.join(out, '10b-print'), '--founder-said-go', 'practice-1'], handed.base);
    check('practice handed a file named cases.* is refused', r2.code === EXIT.refused && r2.lines.includes('REFUSED: practice takes no file named cases.*: a pack is never practised on') && handed.t.made.length === 0, `exit ${r2.code}`);
    const asSnapshot = path.join(out, '3-named', SNAPSHOT.file);
    writeFileSync(asSnapshot, readFileSync(prices));
    const r3 = await run(['sitting', asSnapshot, '--print', path.join(out, '10c-print'), ...noKeys], null);
    check('a real sitting handed a file named as the saved prices is refused', r3.code === EXIT.refused && r3.lines.some((l) => l.startsWith('REFUSED: the file\'s name is not one of the packs this runner knows')), `exit ${r3.code}`);
    const r4 = await run(['practice', '--snapshot', asSnapshot, '--print', path.join(out, '10d-print'), ...noKeys], null);
    check('real practice refuses a file that is not the pinned saved prices, by its hash, before a line of it is read', r4.code === EXIT.refused && r4.lines.some((l) => l.startsWith('REFUSED: this is not the saved prices file: its SHA-256 is ')) && !r4.lines.some((l) => l.startsWith('  the night')), `exit ${r4.code}`);
    const pinnedPrices = practiceDry({ ask: j.ask, countsPath: path.join(out, '10g-counts.md'), pinned: [sha256(readFileSync(prices))] });
    const r6 = await run(['practice', '--snapshot', prices, '--print', path.join(out, '10g-print'), '--founder-said-go', 'practice-1'], pinnedPrices.base);
    check('a dry practice round refuses a prices file whose hash a pin table holds', r6.code === EXIT.refused && r6.lines.includes('REFUSED: a dry run takes no pinned file') && pinnedPrices.t.made.length === 0 && !existsSync(path.join(out, '10g-print')), `exit ${r6.code}`);
    const wall = dryOf('tf1', { examLastNight: undefined, countsPath: path.join(out, '10e-counts.md') });
    const fresh = packFileOf(packs.tf1.cases, { family: 'tf1', name: 'made-up-tf1-wall' });
    const file = path.join(out, '10-made-up-tf1-wall.json');
    writeFileSync(file, fresh.bytes);
    const r5 = await run(['sitting', file, '--print', path.join(out, '10e-print'), '--founder-said-go', fresh.expected.go], { ...wall.dry, expected: fresh.expected });
    check(`a pack whose rows are of a night after ${EXAM_LAST_NIGHT} is refused, every case by its place`, r5.code === EXIT.refused && r5.lines.filter((l) => l.endsWith('REFUSED: night_after_the_exam_window')).length === packs.tf1.cases.length && wall.t.made.length === 0, `exit ${r5.code}`);
    const goes = [];
    for (const go of ['yes', 'sitting-a', 'practice-1', `finish-${goOf('tf1')}`, 'SITTING-MADE-UP-TF1-WALL']) {
      const a = dryOf('tf1', { expected: fresh.expected, countsPath: path.join(out, '10f-counts.md') });
      const r = await run(['sitting', file, '--print', path.join(out, '10f-print'), '--founder-said-go', go], a.dry);
      goes.push(r.code === EXIT.refused && r.lines.some((l) => l.includes('Any other value is refused')) && a.t.made.length === 0);
    }
    const bare = await run(['sitting', file, '--print', path.join(out, '10f-print'), '--founder-said-go'], dryOf('tf1', { expected: fresh.expected }).dry);
    check('a go with any other value is refused, and so is a bare go', goes.every(Boolean) && bare.code === EXIT.refused && bare.lines.includes('REFUSED: --founder-said-go needs its typed value: the one thing this command spends'), goes.join());
    check('nothing was written for any of them', ['10a-print', '10b-print', '10c-print', '10d-print', '10e-print', '10f-print', '10g-print'].every((f) => !existsSync(path.join(out, f))) && !existsSync(`${file}.spent`));
    check('no run above said a word about a key or a keys file: none was looked for', !screen.some((line) => /_KEY\b|[Kk]eys file|KEYS|key is not ready|: present \(/.test(line)));
  }

  // ── 11. the screen ─────────────────────────────────────────────────────────────────────────────────────────────────
  title(11, 'The screen');
  {
    // every case of every run above: the two made-up packs', the practice round's own, and the trial's ids
    const texts = [...new Set([...contentOf([...packs.tf1.cases, ...packs.dv1.cases, ...practiceCases], [...sentences]), ...practiceIds])];
    const leaking = screen.filter((line) => leaksOf(line, texts.filter((t) => t !== 'z999.1')).length > 0);
    check('every printed line of every run above holds counts and codes only: no id of a case, no value of a packet, no sentence', leaking.length === 0 && screen.length > 300 && texts.length > 100, `${screen.length} lines scanned against ${texts.length} texts; ${leaking.length} hold one`);
  }

  return { checks, screen, shown };
}

/** The dry run's exit codes: every proof held; a proof failed; refused before anything ran. */
export const DRY_EXIT = Object.freeze({ held: 0, failed: 1, refused: 2 });

/**
 * The dry run's own command: `--out <an empty folder outside the repository>` and nothing else. It takes no pack, no
 * key and no go, so there is nothing it could spend.
 * @returns {Promise<number>} the exit code
 */
export async function dryMain({ argv, say, checkout = CHECKOUT }) {
  const refused = (why) => { say(`REFUSED: ${why}`); say('Nothing was run.'); return DRY_EXIT.refused; };
  if (!Array.isArray(argv) || argv.length !== 2 || argv[0] !== '--out' || typeof argv[1] !== 'string' || argv[1] === '' || argv[1].startsWith('--')) return refused('the dry run takes one thing: --out <an empty folder outside the repository>');
  let out = null;
  try {
    out = realOf(argv[1]);
    if (inRepository(rootsOf(checkout), out)) return refused('--out is inside the repository: the dry run writes its made-up files outside it');
    if (existsSync(out) && readdirSync(out).length > 0) return refused('--out is not empty: the dry run writes into an empty folder, or one that is not there yet');
  } catch (err) { return refused(`--out cannot be looked at (${nameOf(err)})`); }
  say('THE DRY RUN of the sentence exam\'s runner: made-up rows, a made-up model, a made-up judge. No request is made, no key is read, nothing is spent.');
  say(`its files: ${out}`);
  let result = null;
  try { result = await proofsOf({ out, say }); } catch (err) { say(''); say(`FAILED: the dry run itself broke (${nameOf(err)}). Its files so far: ${out}`); return DRY_EXIT.failed; }
  const failed = result.checks.filter((c) => !c.holds);
  say('');
  say(`proofs held ${result.checks.length - failed.length} of ${result.checks.length}, in ${new Set(result.checks.map((c) => c.part)).size} parts`);
  for (const c of failed) say(`  FAILED, part ${c.part}: ${c.what}`);
  say(failed.length === 0 ? 'THE DRY RUN HELD. Nothing was spent.' : 'THE DRY RUN DID NOT HOLD. Nothing was spent.');
  return failed.length === 0 ? DRY_EXIT.held : DRY_EXIT.failed;
}
