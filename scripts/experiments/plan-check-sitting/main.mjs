// scripts/experiments/plan-check-sitting/main.mjs
//
// Beta task 3.2, session 3: THE SITTING, FROM ITS ARGUMENTS TO ITS TWO OUTPUTS. run.mjs calls this with the process's
// own arguments and nothing else; dry-run.mjs calls the same function with a made-up pack and a made-up model turn,
// so the dry run walks the very path the paid sitting walks.
//
// In order:
//   1  remove from the process every variable a database, a vendor, a search or the model SDK itself could read;
//   2  refuse a cases file or a print folder inside the repository, a print folder that is not empty, and a counts
//      page that is already there;
//   3  with the go only: read ONE variable, by name, from the keys file;
//   4  read the pack's bytes (the one read of it), check its size and hash, load every case, print one line a case;
//   5  with the go only, and only when every case loaded: the passes;
//   6  write the committed counts page (numbers only) and, outside the repository, the exam owner's print.
//
// Exit codes: 0 finished (or loaded, with nothing spent); 2 refused before anything was spent; 3 stopped part way.

import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { KEY_NAME, argsOf, countsPagePathOf, keyOf, repoHolding, repoRootsOf, scrubEnv } from './files.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
/** The checkout this file is in. */
export const CHECKOUT = path.resolve(HERE, '..', '..', '..');
export const EXIT = Object.freeze({ ok: 0, refused: 2, stopped: 3 });
/** The paid sitting's command, as the run stop prints it. */
export const COMMAND = 'node scripts/experiments/plan-check-sitting/run.mjs <cases file> --print <folder outside the repository> --founder-said-go';

/** Refused before anything was spent. */
class Refusal extends Error {}
const refuse = (line) => { throw new Refusal(line); };

/** A path with every link in its existing part followed, so a folder linked into the repository is seen as inside it. */
function realOf(p) {
  let at = path.resolve(p);
  const tail = [];
  while (!existsSync(at) && path.dirname(at) !== at) { tail.unshift(path.basename(at)); at = path.dirname(at); }
  return path.join(realpathSync(at), ...tail);
}

/**
 * @param {object} p
 *   argv      the arguments (files.mjs argsOf)
 *   env       the process's environment: scrubbed here, and given the one key with the go
 *   say       prints one line
 *   checkout  the checkout's root (tests hand in a made-up one)
 *   dry       null for the paid sitting. The dry run hands in `{ expected, turn, foundOf, countsPath, capUsd? }`:
 *             a made-up pack's pin, a made-up model turn, and where its counts page goes (never docs/audits).
 *             With `dry` no key is read and no model is called.
 * @returns {Promise<number>} the exit code
 */
export async function sittingMain({ argv, env, say, checkout = CHECKOUT, dry = null, now = Date.now }) {
  try {
    return await mainOf({ argv, env, say, checkout, dry, now });
  } catch (err) {
    if (!(err instanceof Refusal)) throw err;
    say(`REFUSED: ${err.message}`);
    say('Nothing was spent.');
    return EXIT.refused;
  }
}

async function mainOf({ argv, env, say, checkout, dry, now }) {
  // before the check's own modules are loaded
  const scrubbed = scrubEnv(env);
  const S = await import('./sitting.mjs');
  const expected = dry ? dry.expected : S.PACK;
  const capUsd = dry && typeof dry.capUsd === 'number' ? dry.capUsd : S.CAP_USD;

  const args = argsOf(argv);
  if (!args.ok) refuse(args.why);
  const wrong = S.passesRefusalOf();
  if (wrong !== null) refuse(wrong);

  say(dry ? 'A DRY RUN of the Gate B sitting, on a made-up pack with a made-up model turn. No call is made.' : 'The Gate B sitting of the check on a followed plan (task 3.2).');
  if (args.facts) {
    for (const line of S.factsLinesOf({ expected, capUsd, keyName: KEY_NAME })) say(`  ${line}`);
    say(`  the command       ${COMMAND}`);
    say('Nothing was read and nothing was spent.');
    return EXIT.ok;
  }

  if (args.cases === null) refuse('the cases file\'s path is needed');
  if (args.print === null) refuse('--print <folder> is needed: where the exam owner\'s print goes, outside the repository');
  let gitFileText = null;
  try { gitFileText = readFileSync(path.join(checkout, '.git'), 'utf8'); } catch { gitFileText = null; } // a folder: this is the main checkout
  const roots = repoRootsOf(checkout, gitFileText).map(realOf);
  if (!existsSync(args.cases)) refuse('the cases file is not there');
  const casesPath = realOf(args.cases);
  if (repoHolding(roots, casesPath) !== null) refuse('the cases file is inside the repository. It must stay outside it');
  const printDir = realOf(args.print);
  if (repoHolding(roots, printDir) !== null) refuse('the print\'s folder is inside the repository. It must be outside it');
  if (existsSync(printDir) && readdirSync(printDir).length > 0) refuse('the print\'s folder is not empty: a sitting never writes over another\'s print');
  const startedMs = now();
  const countsPath = dry ? realOf(dry.countsPath) : countsPagePathOf(checkout, startedMs);
  if (dry && repoHolding(roots, countsPath) !== null) refuse('a dry run\'s counts page is never written inside the repository');
  if (existsSync(countsPath)) refuse(`a counts page is already there (${path.basename(countsPath)}). Move it first: it is not written over`);

  say(`  variables removed from this process, by name: ${scrubbed.length === 0 ? 'none' : scrubbed.join(', ')}`);
  let turn = () => { throw new Error('no paid call without the go'); };
  if (args.go && dry) turn = dry.turn;
  if (args.go && !dry) {
    const keysPath = args.keys ?? path.join(roots[roots.length - 1], '.env.local');
    let text = null;
    try { text = readFileSync(keysPath, 'utf8'); } catch { refuse('the keys file could not be read'); }
    const key = keyOf(text);
    if (!key.present) refuse(`${KEY_NAME} is not in the keys file`);
    env[KEY_NAME] = key.value;
    say(`  ${KEY_NAME}: present`);
    const { runTurn } = await import('../../../api/_utils/sharedResearch/modelTurn.js');
    // the adapter's own arguments and no other: its test seams stay shut
    turn = ({ kind, system, user, schema, maxOutputTokens, signal, deadlineAt }) => runTurn({ kind, system, user, schema, maxOutputTokens, signal, deadlineAt });
  }

  // the one read of the pack: its bytes, whole, into this process and nowhere else
  const bytes = readFileSync(casesPath);
  const loadLines = [];
  let printStarted = false;
  const result = await S.runSitting({
    bytes, turn, paid: args.go, expected, capUsd, foundOf: dry ? dry.foundOf : null, now,
    log: (line) => { say(line); if (line.startsWith('load ')) loadLines.push(line); },
    onRow: (row) => {
      if (!printStarted) { mkdirSync(printDir, { recursive: true }); printStarted = true; }
      appendFileSync(path.join(printDir, 'print.jsonl'), `${S.printLineOf(row)}\n`);
    },
  });

  if (result.stage === 'passes') refuse(result.refused);
  if (result.stage === 'pack') {
    if (result.refused === 'bytes') refuse(`this is not the pack: it is ${result.found.bytes} bytes, and the pack is ${expected.bytes}`);
    if (result.refused === 'sha256') refuse(`this is not the pack: its SHA-256 is ${result.found.sha256}, and the pack's is ${expected.sha256}`);
    refuse(result.refused === 'json' ? 'the file is not readable JSON' : `the file does not hold ${expected.cases} cases`);
  }
  if (result.stage === 'load') refuse(`${result.refused.length} of ${result.load.lines.length} cases did not load (the lines above name each field)`);
  if (result.stage === 'reach') refuse(`${result.found.reach} cases ask for a paid step, and the pack's owner counted ${expected.reachAModel}: the check reads this pack differently than it was checked`);

  for (const line of S.factsLinesOf({ expected, capUsd, keyName: KEY_NAME, reach: result.load.reach })) say(`  ${line}`);
  if (result.stage === 'ready') {
    say('Every case loaded. Nothing was spent: the passes need --founder-said-go.');
    return EXIT.ok;
  }

  const finishedMs = now();
  const counts = S.countsOf(result.rows);
  const page = S.countsPageOf({ counts, result, expected, startedMs, finishedMs, madeUp: Boolean(dry) });
  mkdirSync(printDir, { recursive: true });
  mkdirSync(path.dirname(countsPath), { recursive: true });
  writeFileSync(countsPath, page);
  writeFileSync(path.join(printDir, 'counts.md'), page);
  writeFileSync(path.join(printDir, 'counts.json'), `${JSON.stringify(counts, null, 1)}\n`);
  writeFileSync(path.join(printDir, 'load.txt'), `${loadLines.join('\n')}\n`);
  writeFileSync(path.join(printDir, 'for-chat.md'), S.forChatOf(result.rows));
  writeFileSync(path.join(printDir, 'sitting.json'), `${JSON.stringify({
    pack: { file: expected.file, sha256: expected.sha256, bytes: expected.bytes, cases: expected.cases }, madeUp: Boolean(dry), build: S.BUILD, passes: S.PASSES, prices: S.SITTING_PRICES,
    startedAt: new Date(startedMs).toISOString(), finishedAt: new Date(finishedMs).toISOString(), stage: result.stage, stopped: result.stopped, spend: result.spend, rows: result.rows.length,
  }, null, 1)}\n`);
  if (!dry) delete env[KEY_NAME];

  say('');
  for (const line of S.sentenceLinesOf(counts)) say(line);
  say(`calls made ${result.spend.calls}; ${dry ? 'would have spent' : 'spent'} $${result.spend.usd.toFixed(4)} of the $${result.spend.capUsd.toFixed(2)} cap`);
  say(`the counts page${dry ? '' : ' (to commit)'}: ${countsPath}`);
  say(`the exam owner's print (never committed): ${printDir}`);
  if (result.stage === 'stopped') {
    say(`STOPPED part way: pass ${result.stopped.pass}, case ${result.stopped.n} (${result.stopped.caseId}): ${result.stopped.why}. Do not start it again without a new go.`);
    return EXIT.stopped;
  }
  say('Finished: every pass ran every case.');
  return EXIT.ok;
}
