// scripts/experiments/plan-check-sitting/main.mjs
//
// Beta task 3.2, session 3: THE SITTING, FROM ITS ARGUMENTS TO ITS TWO OUTPUTS. run.mjs calls this with the process's
// own arguments and nothing else; dry-run.mjs calls the same function with a made-up pack and a made-up model turn,
// so the dry run walks the very path the paid sitting walks.
//
// In order:
//   1  remove from the process every variable a database, a vendor, a search or the model SDK itself could read;
//   2  refuse a cases file or a print folder inside the repository, a cases file whose name is no pack of the table,
//      a print folder that is not empty, and a counts page that is already there;
//   3  with the go only: make the print's folder and write to it once, and to the counts page's folder once, so a
//      place that cannot be written is found while nothing has been spent;
//   4  read the pack's bytes (the one read of it), check its size and hash, load every case, print one line a case;
//   5  when every case has loaded: print the run stop's facts (the most the sitting can cost among them), then look
//      at the ONE variable the sitting reads, by name, in the keys file. Without the go its line is only checked, so a
//      line the paid run would refuse is found for free; with the go it is read into this process. All of it before
//      the first call;
//   6  with the go only: the passes, each finished case written to the print as it goes;
//   7  make the exam owner's print whole, from this process's own memory (outside the repository). Its lines are
//      written again only when the file does not hold them all already, and then into a new file that takes the
//      name once it is complete. A file of the print that cannot be written goes to this machine's temporary folder.
//      Then the committed counts page (numbers only).
//
// Exit codes: 0 finished (or loaded, with nothing spent); 2 refused or failed before anything was spent; 3 stopped
// part way, or finished with a file that could not be written.

import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, rmdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { KEY_NAME, argsOf, countsPagePathOf, insideOf, keyOf, repoHolding, repoRootsOf, scrubEnv } from './files.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
/** The checkout this file is in. */
export const CHECKOUT = path.resolve(HERE, '..', '..', '..');
export const EXIT = Object.freeze({ ok: 0, refused: 2, stopped: 3 });
/** The paid sitting's command, as the run stop prints it. */
export const COMMAND = 'node scripts/experiments/plan-check-sitting/run.mjs <cases file> --print <folder outside the repository> --founder-said-go';
/** A write that fails is tried again, this many times in all, this far apart: a file another program holds for a moment is let go. */
export const WRITE_TRIES = 4;
export const WRITE_WAIT_MS = 250;

/** Said of a file whose name is no pack of the table (sitting.mjs PACKS). The name itself is not repeated. */
const NO_SUCH_PACK = (packs) => `the cases file's name is not one of the packs this runner knows: ${Object.keys(packs).join(', ')}`;

/** Refused before anything was spent. */
class Refusal extends Error {}
const refuse = (line) => { throw new Refusal(line); };

/** An error by its name and its code, never its words: they can hold a path, or a piece of a text that was being read. */
const nameOf = (err) => `${typeof err?.name === 'string' && /^[A-Za-z]{1,40}$/.test(err.name) ? err.name : 'Error'}${typeof err?.code === 'string' && /^[A-Z0-9_]{1,30}$/.test(err.code) ? ` ${err.code}` : ''}`;

/**
 * The run's printed output may lose its reader part way (a pipe whose other end closes). That arrives as an `error`
 * event on the stream, and an event nobody listens for ends the process: after money was spent, with no counts page.
 * With this the sitting goes on, and its files say what happened.
 */
export function keepPrinting(stream) {
  stream.on('error', () => { /* the reader is gone: nothing more is shown, and nothing stops */ });
}

/**
 * A path with every link in its existing part followed, so a folder linked into the repository is seen as inside it.
 * The system's own call is used: on Windows it also writes a short name (`REPOSI~1`) out in full.
 */
function realOf(p) {
  let at = path.resolve(p);
  const tail = [];
  while (!existsSync(at) && path.dirname(at) !== at) { tail.unshift(path.basename(at)); at = path.dirname(at); }
  return path.join(realpathSync.native(at), ...tail);
}

/**
 * Is `target` in a worktree of this repository that is kept outside the main checkout? Found by the nearest `.git` at
 * or above it: a worktree's `.git` is a file that names the main checkout it belongs to.
 */
function inOwnWorktree(roots, target) {
  for (let at = target; ; at = path.dirname(at)) {
    const dotGit = path.join(at, '.git');
    if (existsSync(dotGit)) {
      let text = null;
      try { text = readFileSync(dotGit, 'utf8'); } catch { text = null; } // a folder: a main checkout, its own root
      const theirs = repoRootsOf(at, text).map(realOf);
      return theirs.some((r) => roots.some((mine) => insideOf(mine, r) && insideOf(r, mine)));
    }
    if (path.dirname(at) === at) return false;
  }
}
const inRepository = (roots, target) => repoHolding(roots, target) !== null || inOwnWorktree(roots, target);

const pause = (ms) => { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); };
/** One write, tried again a moment later when it fails. Throws the last failure. */
function writing(what, { tries = WRITE_TRIES, waitMs = WRITE_WAIT_MS } = {}) {
  for (let k = 1; ; k += 1) {
    try { return what(); } catch (err) {
      if (k >= tries) throw err;
      pause(waitMs);
    }
  }
}

/** Write one small file into a folder and take it away again: the folder can be written. Each half is tried again when it fails. */
function writeTest(dir, write, retry) {
  const file = path.join(dir, `.sitting-write-test-${process.pid}`);
  writing(() => write(file, 'a write test of the sitting\'s runner; safe to delete\n'), retry);
  writing(() => unlinkSync(file), retry);
}

const KEY_REFUSALS = Object.freeze({
  absent: `${KEY_NAME} is not in the keys file`,
  unreadable: `the line that sets ${KEY_NAME} is not in a form this runner reads with certainty. A key is letters, digits, "-" and "_"; quotes around it and a comment after it are allowed`,
  set_twice: `${KEY_NAME} is set twice in the keys file, to two different values`,
});

/**
 * The line of the keys file that sets the ONE variable the sitting reads: can it be read, and if not, why. The value
 * goes to the caller and nowhere else; only `ok` and `why` are ever printed.
 */
function keyLineOf(keysPath) {
  let text = null;
  try { text = readFileSync(keysPath, 'utf8'); } catch { return { ok: false, why: 'the keys file could not be read', value: null }; }
  const key = keyOf(text);
  return key.present ? { ok: true, why: null, value: key.value } : { ok: false, why: KEY_REFUSALS[key.why], value: null };
}

/**
 * The paid sitting's model turn: ONE variable, read by name from the keys file into this process's environment, then
 * the form's own adapter with its own arguments and no other (its test seams stay shut). Refuses, before any call, a
 * keys file that cannot be read and a key line it cannot read with certainty. Says only that the key is present.
 */
export async function paidTurnOf({ keysPath, env, say }) {
  const key = keyLineOf(keysPath);
  if (!key.ok) refuse(key.why);
  env[KEY_NAME] = key.value;
  say(`  ${KEY_NAME}: present`);
  const { runTurn } = await import('../../../api/_utils/sharedResearch/modelTurn.js');
  return ({ kind, system, user, schema, maxOutputTokens, signal, deadlineAt }) => runTurn({ kind, system, user, schema, maxOutputTokens, signal, deadlineAt });
}

/**
 * @param {object} p
 *   argv      the arguments (files.mjs argsOf)
 *   env       the process's environment: scrubbed here, and given the one key with the go
 *   say       prints one line (a line that cannot be printed stops nothing)
 *   checkout  the checkout's root (tests hand in a made-up one)
 *   dry       null for the paid sitting. The dry run hands in `{ expected, turn, foundOf, countsPath, capUsd? }`:
 *             a made-up pack's pin, a made-up model turn, and where its counts page goes (never docs/audits).
 *             With `dry.turn` no keys file is looked at and no model is called. A test may leave `turn` out: the
 *             paid sitting's own turn is then used on the made-up pack (the key read from the keys file, the form's
 *             adapter), with the network replaced by the test.
 *   io        tests only: `{ appendFileSync, writeFileSync, renameSync, waitMs }` in place of the file system's own,
 *             to make a write fail. run.mjs hands in none.
 * @returns {Promise<number>} the exit code
 */
export async function sittingMain({ argv, env, say, checkout = CHECKOUT, dry = null, now = Date.now, io = null }) {
  // what the catch below needs to know: which folders were made here, did the passes start, and what came of them
  const state = { made: [], stage: 'before', result: null };
  const out = (line) => { try { say(line); } catch { /* a line that cannot be printed stops nothing: the files say what happened */ } };
  try {
    return await mainOf({ argv, env, say: out, checkout, dry, now, io, state });
  } catch (err) {
    if (state.stage === 'before') {
      // nothing was spent: the folders made here for the print are taken away again, deepest first, each only while it is empty
      for (const dir of state.made) { try { rmdirSync(dir); } catch { /* not empty, or not there: left as it is */ } }
      out(err instanceof Refusal ? `REFUSED: ${err.message}` : `FAILED before any call: the runner itself (${nameOf(err)})`);
      out('Nothing was spent.');
      return EXIT.refused;
    }
    // the passes started, and the runner itself failed: said by name, with what is known of the spend
    const spend = state.result?.spend ?? null;
    out(`FAILED: the runner itself (${nameOf(err)}), after the passes started. ${spend ? `Calls made ${spend.calls}; spent $${spend.usd.toFixed(4)} of the $${spend.capUsd.toFixed(2)} cap.` : 'What was spent is not known here: the print\'s folder holds each finished case, with its cost.'} Do not start it again without a new go.`);
    return EXIT.stopped;
  } finally {
    delete env[KEY_NAME];
  }
}

async function mainOf({ argv, env, say, checkout, dry, now, io, state }) {
  // before the check's own modules are loaded
  const scrubbed = scrubEnv(env);
  const S = await import('./sitting.mjs');
  const capUsd = dry && typeof dry.capUsd === 'number' ? dry.capUsd : S.CAP_USD;

  const args = argsOf(argv);
  if (!args.ok) refuse(args.why);
  const wrong = S.passesRefusalOf();
  if (wrong !== null) refuse(wrong);

  say(dry ? 'A DRY RUN of the Gate B sitting, on a made-up pack with a made-up model turn. No call is made.' : 'The Gate B sitting of the check on a followed plan (task 3.2).');
  if (args.facts) {
    // the facts of the pack its command line names, or of every pack when it names none. No file is looked at
    const named = args.cases === null ? null : S.packNamedOf(path.basename(args.cases));
    if (!dry && args.cases !== null && named === null) refuse(NO_SUCH_PACK(S.PACKS));
    for (const p of dry ? [dry.expected] : named ? [named] : Object.values(S.PACKS)) for (const line of S.factsLinesOf({ expected: p, capUsd, keyName: KEY_NAME })) say(`  ${line}`);
    say(`  the command       ${COMMAND}`);
    say('Nothing was read and nothing was spent.');
    return EXIT.ok;
  }

  if (args.cases === null) refuse('the cases file\'s path is needed');
  if (args.print === null) refuse('--print <folder> is needed: where the exam owner\'s print goes, outside the repository');
  let gitFileText = null;
  try { gitFileText = readFileSync(path.join(checkout, '.git'), 'utf8'); } catch { gitFileText = null; } // a folder: this is the main checkout
  const roots = repoRootsOf(checkout, gitFileText).map(realOf);
  // a path on a drive or a share that is not there cannot be followed: said in plain words
  const real = (p, what) => {
    try { return realOf(p); } catch (err) { throw new Refusal(`${what} is on a drive or a path that cannot be reached (${nameOf(err)})`); }
  };
  if (!existsSync(args.cases)) refuse('the cases file is not there');
  const casesPath = real(args.cases, 'the cases file');
  if (!statSync(casesPath).isFile()) refuse('the cases file\'s path is a folder, not a file');
  if (inRepository(roots, casesPath)) refuse('the cases file is inside the repository. It must stay outside it');
  // the one pack this run is of: the entry that the file on the command line is named for
  const expected = dry ? dry.expected : S.packNamedOf(path.basename(args.cases));
  if (expected === null) refuse(NO_SUCH_PACK(S.PACKS));
  const printDir = real(args.print, 'the print\'s folder');
  if (inRepository(roots, printDir)) refuse('the print\'s folder is inside the repository. It must be outside it');
  if (existsSync(printDir)) {
    if (!statSync(printDir).isDirectory()) refuse('the print\'s path is a file, not a folder');
    if (readdirSync(printDir).length > 0) refuse('the print\'s folder is not empty: a sitting never writes over another\'s print');
  }
  const startedMs = now();
  const countsPath = dry ? real(dry.countsPath, 'the counts page') : countsPagePathOf(checkout, startedMs);
  if (dry && inRepository(roots, countsPath)) refuse('a dry run\'s counts page is never written inside the repository');
  if (existsSync(countsPath)) refuse(`a counts page is already there (${path.basename(countsPath)}). Move it first: it is not written over`);

  say(`  variables removed from this process, by name: ${scrubbed.length === 0 ? 'none' : scrubbed.join(', ')}`);
  const append = io?.appendFileSync ?? appendFileSync;
  const write = io?.writeFileSync ?? writeFileSync;
  const rename = io?.renameSync ?? renameSync;
  const retry = { waitMs: typeof io?.waitMs === 'number' ? io.waitMs : WRITE_WAIT_MS };
  if (args.go) {
    // BEFORE anything is spent: both places the sitting writes to are made and written to once
    try {
      // every folder of the print's path that is not there yet, deepest first: taken away again if the run is refused
      const missing = [];
      for (let at = printDir; !existsSync(at) && path.dirname(at) !== at; at = path.dirname(at)) missing.push(at);
      state.made = missing;
      mkdirSync(printDir, { recursive: true });
      writeTest(printDir, write, retry);
    } catch (err) { refuse(`the print's folder cannot be written (${nameOf(err)})`); }
    try {
      mkdirSync(path.dirname(countsPath), { recursive: true });
      writeTest(path.dirname(countsPath), write, retry);
    } catch (err) { refuse(`the counts page's folder cannot be written (${nameOf(err)})`); }
  }
  const printFile = path.join(printDir, 'print.jsonl');
  const keysPath = args.keys ?? path.join(roots[roots.length - 1], '.env.local');
  const header = () => ({
    pack: { file: expected.file, sha256: expected.sha256, bytes: expected.bytes, cases: expected.cases }, madeUp: Boolean(dry), build: S.BUILD, passes: S.PASSES, prices: S.SITTING_PRICES,
    capUsd, startedAt: new Date(startedMs).toISOString(),
  });

  // no call can be made before every case has loaded: until then the turn is this
  let turn = () => { throw new Error('no paid call without the go'); };
  // the one read of the pack: its bytes, whole, into this process and nowhere else
  const bytes = readFileSync(casesPath);
  const loadLines = [];
  const result = await S.runSitting({
    bytes, turn: (turnArgs, about) => turn(turnArgs, about), paid: args.go, expected, capUsd, foundOf: dry ? dry.foundOf : null, now,
    log: (line) => { say(line); if (line.startsWith('load ')) loadLines.push(line); },
    // every case has loaded, and nothing has been spent: the run stop's facts first, then the key
    onReady: async ({ load, paid }) => {
      for (const line of S.factsLinesOf({ expected, capUsd, keyName: KEY_NAME, reach: load.reach })) say(`  ${line}`);
      if (!paid) {
        // without the go no call is made and the key goes nowhere: its line is only looked at, so a line the paid
        // run would refuse is found now, for free. (A made-up turn needs no key: the dry run looks at no keys file.)
        if (!dry?.turn) {
          const line = keyLineOf(keysPath);
          if (!line.ok) refuse(`every case loaded, but the key is not ready: ${line.why}. The paid run would stop here, before any call`);
          say(`  ${KEY_NAME}: present (not used: no call is made without --founder-said-go)`);
        }
        return;
      }
      turn = dry?.turn ?? await paidTurnOf({ keysPath, env, say });
      try { writing(() => write(path.join(printDir, 'started.json'), `${JSON.stringify(header(), null, 1)}\n`), retry); } catch (err) { refuse(`the print's folder cannot be written (${nameOf(err)})`); }
      state.stage = 'passes';
      say('Every case loaded. The passes start now.');
    },
    onRow: (row) => writing(() => append(printFile, `${S.printLineOf(row)}\n`), retry),
  });
  state.result = result;

  if (result.stage === 'passes') refuse(result.refused);
  if (result.stage === 'pack') {
    if (result.refused === 'bytes') refuse(`this is not the pack: it is ${result.found.bytes} bytes, and the pack is ${expected.bytes}`);
    if (result.refused === 'sha256') refuse(`this is not the pack: its SHA-256 is ${result.found.sha256}, and the pack's is ${expected.sha256}`);
    refuse(result.refused === 'json' ? 'the file is not readable JSON' : `the file does not hold ${expected.cases} cases`);
  }
  if (result.stage === 'load') refuse(`${result.refused.length} of ${result.load.lines.length} cases did not load (the lines above name each field)`);
  if (result.stage === 'reach') refuse(`${result.found.reach} cases ask for a paid step, and the pack's owner counted ${expected.reachAModel}: the check reads this pack differently than it was checked`);
  if (result.stage === 'ready') {
    say('Every case loaded. Nothing was spent: the passes need --founder-said-go.');
    return EXIT.ok;
  }

  // the passes are over (finished or stopped). The exam owner's print first, then the committed page: one file that
  // cannot be written loses no other
  delete env[KEY_NAME];
  const finishedMs = now();
  const counts = S.countsOf(result.rows);
  const page = S.countsPageOf({ counts, result, expected, startedMs, finishedMs, madeUp: Boolean(dry) });
  const notWritten = [];
  const failed = (name, err) => { notWritten.push(`${name} (${nameOf(err)})`); return false; };
  const put = (file, text, name = path.basename(file)) => {
    try { writing(() => write(file, text), retry); return true; } catch (err) { return failed(name, err); }
  };
  // print.jsonl holds each finished case already, added as the sitting went. It is opened for writing again only when
  // it does not hold exactly the lines in this process's memory (a line an append left half written, a file that went
  // away part way), and then never in place: the whole text goes into a new file beside it, which takes its name only
  // once it is complete. Until then the lines added during the run stay as they are
  const holds = (file, text) => { try { return readFileSync(file, 'utf8') === text; } catch { return false; } };
  const beside = `${printFile}.new`;
  const putWhole = (file, text) => {
    if (holds(file, text)) return true;
    if (!put(beside, text, path.basename(file))) return false;
    try { writing(() => rename(beside, file), retry); return true; } catch (err) { return failed(path.basename(file), err); }
  };
  const printText = result.rows.map((row) => `${S.printLineOf(row)}\n`).join('');
  const printFiles = [
    ['counts.md', page],
    ['counts.json', `${JSON.stringify(counts, null, 1)}\n`],
    ['load.txt', `${loadLines.join('\n')}\n`],
    ['for-chat.md', S.forChatOf(result.rows, result.written)],
    ['sitting.json', `${JSON.stringify({
      ...header(), finishedAt: new Date(finishedMs).toISOString(), stage: result.stage, stopped: result.stopped, spend: result.spend, rows: result.rows.length,
    }, null, 1)}\n`],
  ];
  const printMissed = !putWhole(printFile, printText);
  const missed = [...(printMissed ? [['print.jsonl', printText]] : []), ...printFiles.filter(([name, text]) => !put(path.join(printDir, name), text))];
  // a file of the print that could not be written goes to a last place: this machine's temporary folder, never the
  // repository. It is the last chance for a paid record, so each write there is tried again like every other
  const rescued = [];
  let rescueDir = null;
  if (missed.length > 0) {
    try {
      const dir = realOf(path.join(os.tmpdir(), `plan-check-sitting-print-${startedMs}`));
      if (!inRepository(roots, dir)) {
        mkdirSync(dir, { recursive: true });
        rescueDir = dir;
        for (const [name, text] of missed) { try { writing(() => write(path.join(dir, name), text), retry); rescued.push(name); } catch { /* said below: in no file */ } }
      }
    } catch { /* said below: in no file */ }
  }
  const pageWritten = put(countsPath, page);
  // what is said of a missed file is only what is so, and for the print it is counted, not supposed: each place in the
  // print's folder that may hold its lines is read back, and a finished case counts as held where its whole line is found
  const missedNames = missed.map(([name]) => name);
  const cases = result.rows.length;
  const linesIn = (file) => { try { return new Set(readFileSync(file, 'utf8').split('\n')); } catch { return null; } };
  const heldBy = (lines) => result.rows.filter((row) => lines.has(S.printLineOf(row))).length;
  const inFolder = printMissed ? linesIn(printFile) : null;
  const inBeside = printMissed ? linesIn(beside) : null;
  const inNoPlace = printMissed && !rescued.includes('print.jsonl')
    ? result.rows.filter((row) => !(inFolder?.has(S.printLineOf(row)) || inBeside?.has(S.printLineOf(row)))).length
    : 0;
  const pageHolds = missedNames.includes('counts.md') && !rescued.includes('counts.md') && pageWritten;
  const inNoFile = missedNames.filter((name) => name !== 'print.jsonl' && !rescued.includes(name) && !(name === 'counts.md' && pageHolds));
  const countsMdAt = !missedNames.includes('counts.md') ? 'with the print' : rescued.includes('counts.md') ? 'in this machine\'s temporary folder (below)' : null;

  say('');
  for (const line of S.sentenceLinesOf(counts)) say(line);
  say(`calls made ${result.spend.calls}; ${dry ? 'would have spent' : 'spent'} $${result.spend.usd.toFixed(4)} of the $${result.spend.capUsd.toFixed(2)} cap`);
  say(pageWritten ? `the counts page${dry ? '' : ' (to commit)'}: ${countsPath}` : `the counts page was NOT written. ${countsMdAt === null ? 'Its text is in no file' : `Its text is counts.md, ${countsMdAt}`}`);
  say(`the exam owner's print (never committed): ${printDir}`);
  if (notWritten.length > 0) say(`NOT WRITTEN: ${notWritten.join(', ')}`);
  if (rescued.length > 0) say(`written to this machine's temporary folder instead (never committed): ${rescueDir} (${rescued.join(', ')})`);
  if (inFolder !== null) say(`print.jsonl was not made whole: it holds ${heldBy(inFolder)} of the ${cases} finished cases (${printFile})`);
  if (inBeside !== null) say(heldBy(inBeside) === cases ? `every finished case is in the new file beside it, which could not take its name: ${beside}` : `${path.basename(beside)} is not complete (${heldBy(inBeside)} of the ${cases} finished cases): do not use it`);
  if (inNoPlace > 0) say(`in NO file: ${inNoPlace} of the ${cases} finished cases of the print. Their results are only in the lines printed above`);
  if (pageHolds) say('counts.md is not with the print. Its text is the counts page');
  if (inNoFile.length > 0) say(`in NO file: ${inNoFile.join(', ')}${printMissed ? '' : '. print.jsonl holds every finished case\'s record'}`);
  if (result.stage === 'stopped') {
    const s = result.stopped;
    say(`STOPPED part way: pass ${s.pass}, case ${s.n} (${s.caseId}): ${s.why}. ${s.counted ? 'That case is counted.' : `That case has no row${s.callsOnIt > 0 ? `; the ${s.callsOnIt} call(s) already made on it cost $${s.costUsd.toFixed(4)}` : ''}.`} Do not start it again without a new go.`);
    return EXIT.stopped;
  }
  if (notWritten.length > 0) {
    say('Every pass ran every case, but not every file was written (the lines above).');
    return EXIT.stopped;
  }
  say('Finished: every pass ran every case.');
  return EXIT.ok;
}
