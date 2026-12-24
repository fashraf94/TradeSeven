// scripts/export-player-data.mjs
//
// THE FOUNDER'S COMMAND TO COPY ONE INVITED PLAYER'S WORK TO A FILE, BY HAND (the notice's third paragraph since
// version 2, 24 Dec 2026: "Want a copy? Ask and we send you a file of it"; the build prompt of the same day; the runbook
// docs/EXPORT_PLAYER_DATA_RUNBOOK.md). The removal's twin (scripts/remove-player-data.mjs), and a thin door over
// api/_utils/playerExport/: what goes in the file and why (model.js), the reads (firestore.js). IT ONLY READS: it
// creates, changes and deletes nothing in the database, calls no model and no search, and never opens the shadow log.
// Nothing in the app calls it. The only things it writes are its own two local files.
//
// USAGE (from the repo root of the founder's checkout on `main`, where .env.local lives):
//
//   node scripts/export-player-data.mjs --uid <id> --confirm-uid <id>
//
//   --uid, --confirm-uid  the player's account id, typed twice; the two must be the same exactly, and the id must have
//                         an account id's shape (the removal's own check). Nothing is read for a malformed, mismatched
//                         or reserved one.
//   --help                print this and touch nothing
//
// WHAT IT DOES. It walks the removal's own list of stores (api/_utils/playerRemoval/model.js STORES), finds the
// player's documents in each the way the removal finds them, and writes ONE FILE of the player's work with a short
// plain-text page beside it, under scripts/output/player-export/ (git-ignored):
//
//   <time>-player-copy-<uid>.json   the player's work: forms, research, plans and what each check on a followed plan
//                                   had to tell them (model.js lists every field that goes in, per store)
//   <time>-player-copy-<uid>.txt    what the file is and what each part holds, in plain words
//
// A second run writes two new files and never overwrites: the name holds the run's time, each file is created only if
// no file of that name exists, and a name already taken gets a number after it.
//
// WHAT STAYS OUT of the file: any other player's data or id, keys and secrets, our cost and model-call records (the
// spend ledger, its reservations and refusal counts, a check's whole record), our counters and scheduling (the day's
// counts, the plans' counter, the wakes), the shadow log, our rules' versions, and every field the app's own lists of
// what an invited player may read leave out. Three more stores stay out because the build prompt's list of what goes in
// does not name them (the notice's acceptance, the "check now" requests, the dated history): putting one in is the
// founder's decision. The stores that stay out whole are read with the removal's field mask (the owner fields only),
// counted, and never loaded.
//
// THE REFUSALS (exit 2, nothing written): the uid gates above; an emulator setting in the environment (this command
// copies live data only); a session that is not a research form, or a research record of another origin (a history
// outside the pilot: the founder's own account and the test account have both); a document found by the player's id
// whose owner field holds someone else, or a day counter without a player's day's shape; a subcollection this copy does
// not know; a document that cannot be read as what its store holds. No flag overrides a refusal.
//
// EXIT CODES: 0 done (the two files written); 1 failed (a bad argument, an error: run again); 2 refused; 3 nothing to
// copy (no document of theirs that goes in a file: no file is written); 4 the environment file lacks the database's
// credentials (scripts/loadLocalEnv.js says which, by name).
//
// CREDENTIALS are read by name only, after the arguments and the uid are checked: Firestore's service account
// (FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY, through scripts/loadLocalEnv.js). Importing this
// module reads no environment file and opens no connection; --help exits before either.
//
// WHAT IT PRINTS: store names, counts, the uid, the time and the two files' paths. Never a field's value, never a
// player's words; a failure prints its error's class and a message with addresses, keys, paths and ids taken out
// (the removal's errorLineOf).
//
// Tests: scripts/export-player-data.test.js (a database double: never the real command, never an environment file).

import process from 'node:process';
import { Buffer } from 'node:buffer';
import { mkdirSync, openSync, writeSync, fsyncSync, closeSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ANOMALY, uidProblemOf, errorLineOf, storeListProblemsOf, copyOf, pageOf, copyStemOf } from '../api/_utils/playerExport/model.js';
import { readPlayerStores } from '../api/_utils/playerExport/firestore.js';

export const EXIT = Object.freeze({ DONE: 0, FAILED: 1, REFUSED: 2, NOTHING: 3 });
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/** Where the file and its page go: git-ignored (`scripts/output/` in .gitignore). */
export const OUT_DIR = 'scripts/output/player-export';
export const RUNBOOK = 'docs/EXPORT_PLAYER_DATA_RUNBOOK.md';

export const USAGE = [
  'node scripts/export-player-data.mjs --uid <id> --confirm-uid <id>',
  '',
  '  It only reads. It writes one file of the player\'s work, and a short page beside it, under scripts/output/player-export/.',
  '  --uid, --confirm-uid  the player\'s account id, twice, the same exactly',
  '  --help                print this and touch nothing',
].join('\n');

const VALUE_FLAGS = ['--uid', '--confirm-uid'];
const BOOLEAN_FLAGS = ['--help', '-h'];

/** The command line, or a throw naming what is wrong. Only the flags above; each once. */
export function parseArgs(argv) {
  const out = { uid: null, confirmUid: null, help: false };
  const seen = [];
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (!VALUE_FLAGS.includes(a) && !BOOLEAN_FLAGS.includes(a)) throw new Error(`unknown argument ${JSON.stringify(String(a).slice(0, 40))}`);
    const name = a === '-h' ? '--help' : a;
    if (seen.includes(name)) throw new Error(`${name} is given twice`);
    seen.push(name);
    if (BOOLEAN_FLAGS.includes(a)) { out.help = true; continue; }
    const v = argv[i + 1];
    if (typeof v !== 'string' || v.startsWith('--')) throw new Error(`${a} needs a value`);
    i += 1;
    if (a === '--uid') out.uid = v;
    else out.confirmUid = v;
  }
  return out;
}

/** The emulator setting that would turn the live run's reads to an emulator. */
export const EMULATOR_VARIABLES = Object.freeze(['FIRESTORE_EMULATOR_HOST']);

/** Why this environment is not the live one, by name only; null when no emulator setting is present. */
export function emulatorProblemOf(env) {
  const present = EMULATOR_VARIABLES.filter((n) => typeof env?.[n] === 'string' && env[n].trim() !== '');
  if (present.length === 0) return null;
  return `${present.join(' and ')} is set (the value is not printed): this command copies live data only. Unset it in this terminal and in .env.local, then run it again`;
}

const UID_LINES = Object.freeze({
  uid_missing: 'give the account id twice: --uid <id> --confirm-uid <id>',
  uid_mismatch: '--uid and --confirm-uid are not the same',
  uid_shape: 'that is not an account id\'s shape (letters, digits, \'_\' and \'-\', 1 to 128 of them)',
  uid_reserved: 'that id is reserved (the app-wide counter\'s, or a name the database keeps for itself); it is never a player\'s',
});
const ANOMALY_LINES = Object.freeze({
  [ANOMALY.OWNER]: 'found by the player\'s id, but its owner field holds someone else',
  [ANOMALY.NOT_A_DAY]: 'a day counter without a player\'s day\'s shape',
  [ANOMALY.NOT_A_FORM]: 'a session that is not a research form: this account has a history outside the pilot, which this copy does not cover',
  [ANOMALY.NOT_PILOT]: 'a research record whose origin is not the shared research: this account has a history outside the pilot, which this copy does not cover',
  [ANOMALY.SUBCOLLECTION]: 'a subcollection this copy does not know',
});

const pad = (s, n) => String(s).padEnd(n);
const num = (n, w = 7) => String(n).padStart(w);

const NOTHING_FOUND_LINE = 'NOTHING FOUND for this id in any store. Stop: the id is wrong, this is not the live database, or their data was removed. No file was written.';
const NOTHING_TO_COPY_LINE = 'NOTHING TO COPY: documents were found for this id, but none is work that goes in a file (no form, research, plan or update). No file was written.';
// the route asks for the notice before any form or plan is written, so a player who used the pilot always has one
const NO_NOTICE_LINE = 'NO NOTICE for this id: an invited player accepts it before anything else is written. Check the id against the request before you send this file.';

function tableLines({ uid, target, madeAt, rows }) {
  const out = ['player copy (nothing in the database is changed)', `player      ${uid}`, `database    ${target}`, `time        ${madeAt}`, '', `${pad('store', 34)}${num('found')}   in the file`];
  for (const r of rows) out.push(`${pad(r.label, 34)}${num(r.found)}   ${r.part === null ? `stays out (${r.why})` : `${r.copied}, as "${r.part}"`}`);
  out.push(`${pad('total', 34)}${num(rows.reduce((n, r) => n + r.found, 0))}   ${rows.reduce((n, r) => n + r.copied, 0)}`);
  return out;
}

/** The founder's run, with its reads and its two files' writer handed in. Returns the exit code. */
export async function runCommand(parsed, deps) {
  const { print, now } = deps;
  const problem = uidProblemOf(parsed.uid, parsed.confirmUid);
  if (problem) {
    print(`REFUSED  the uid: ${UID_LINES[problem]}. Nothing was read.`);
    return EXIT.REFUSED;
  }
  const uid = parsed.uid;
  // the copy's list of stores is the removal's, or nothing is read (model.test.js holds them equal; this is the run's own check)
  const listProblems = storeListProblemsOf();
  if (listProblems.length > 0) {
    for (const line of listProblems) print(`REFUSED  the stores: ${line}. Nothing was read.`);
    return EXIT.REFUSED;
  }
  await deps.loadEnv();
  const targetProblem = deps.targetProblem ? deps.targetProblem() : null;
  if (targetProblem) {
    print(`REFUSED  ${targetProblem}. Nothing was read.`);
    return EXIT.REFUSED;
  }
  const db = await deps.getDb();
  const madeAt = now();
  const read = await readPlayerStores(db, uid);
  const { file, rows, unshaped, copied } = copyOf({ stores: read.stores, madeAt });
  for (const line of tableLines({ uid, target: deps.target, madeAt, rows })) print(line);
  // a document already refused as an anomaly is named once, by that reason
  const anomalous = new Set(read.anomalies.map((a) => a.path));
  const refusals = [
    ...read.anomalies.map((a) => `REFUSED  ${a.path}: ${ANOMALY_LINES[a.why] ?? a.why}`),
    ...unshaped.filter((u) => !anomalous.has(u.path)).map((u) => `REFUSED  ${u.path}: a document that cannot be read as one of ${u.store}`),
  ];
  if (refusals.length > 0) {
    print('');
    for (const line of refusals) print(line);
    print('No file was written. Bring these lines to a session.');
    return EXIT.REFUSED;
  }
  print('');
  if (rows.every((r) => r.found === 0)) { print(NOTHING_FOUND_LINE); return EXIT.NOTHING; }
  if (copied === 0) { print(NOTHING_TO_COPY_LINE); return EXIT.NOTHING; }
  if (rows.find((r) => r.key === 'notice').found === 0) print(NO_NOTICE_LINE);
  const written = deps.writeFiles(copyStemOf({ uid, madeAt }), (fileName) => ({ json: `${JSON.stringify(file, null, 2)}\n`, page: pageOf({ file, fileName }) }));
  print(`the file    ${written.json}`);
  print(`its page    ${written.page}`);
  print(`Both are whole, and nothing in the database was changed. Next: ${RUNBOOK}, step 3 (read the file before you send it).`);
  return EXIT.DONE;
}

/** Write `text` to a file that must not exist yet (it is never overwritten), all of it, and flush it to the disk. */
function writeNew(file, text) {
  const bytes = Buffer.from(text, 'utf8');
  const fd = openSync(file, 'wx');
  try {
    // one write may take less than it was given (a full disk): go on from where it stopped, and fail rather than
    // call a part-written file whole (the review's NC-3)
    for (let at = 0; at < bytes.length;) {
      const taken = writeSync(fd, bytes, at, bytes.length - at);
      if (!(taken > 0)) throw new Error('the file could not be written whole');
      at += taken;
    }
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
}

/** The most names tried for one run's files before it gives up. */
const NAME_TRIES = 50;

/**
 * Write the copy's two files in `dir` (shown as `rel`): `<stem>.json` and `<stem>.txt`, or, when either name is
 * taken, `<stem>-2`, `<stem>-3`, and so on. A file that exists is never opened for writing: each is created only if no
 * file of its name exists. `bodiesOf(fileName)` makes the two texts once the JSON file's name is known (the page names
 * it). Answers the two paths, from the repo root.
 */
export function writeCopyFilesIn(dir, rel, stem, bodiesOf) {
  mkdirSync(dir, { recursive: true });
  for (let n = 1; n <= NAME_TRIES; n += 1) {
    const name = n === 1 ? stem : `${stem}-${n}`;
    const json = path.join(dir, `${name}.json`);
    const page = path.join(dir, `${name}.txt`);
    if (existsSync(json) || existsSync(page)) continue;
    const bodies = bodiesOf(`${name}.json`);
    writeNew(json, bodies.json);
    writeNew(page, bodies.page);
    return { json: `${rel}/${name}.json`, page: `${rel}/${name}.txt` };
  }
  throw new Error('every name tried for this run\'s files is taken');
}

/** The two files under this checkout's OUT_DIR. */
function writeLocalFiles(stem, bodiesOf) {
  return writeCopyFilesIn(path.join(ROOT, OUT_DIR), OUT_DIR, stem, bodiesOf);
}

export async function runCli(argv, {
  getDb, loadEnv = async () => {}, targetProblem = null, target = 'the database handed in',
  now = () => new Date().toISOString(), print = (s) => console.log(s), writeFiles = writeLocalFiles,
} = {}) {
  let parsed;
  try { parsed = parseArgs(argv); } catch (err) {
    print(`FAILED: ${err.message}`);
    print('');
    print(USAGE);
    return EXIT.FAILED;
  }
  if (parsed.help) { print(USAGE); return EXIT.DONE; }
  try {
    return await runCommand(parsed, { getDb, loadEnv, targetProblem, target, now, print, writeFiles });
  } catch (err) {
    print(`FAILED: ${errorLineOf(err)}`);
    print(`Nothing in the database was changed. If a file of this run is under ${OUT_DIR}/, it is not whole: delete it. If it fails the same way twice, stop and bring this line to a session.`);
    return EXIT.FAILED;
  }
}

/** The environment file, loaded here only, after the arguments and the uid are checked (a shell variable wins). */
async function loadProductionEnv() {
  await import('./loadLocalEnv.js');
}

/** Firestore, opened here only: at the first read. */
async function productionDb() {
  const { requireFirebaseCreds } = await import('./loadLocalEnv.js');
  requireFirebaseCreds();
  const { getFirebaseAdmin } = await import('../api/_utils/firebaseAdmin.js');
  return getFirebaseAdmin();
}

/** Is this module the entry point? The FULL resolved paths, compared. */
export function isDirectRun(moduleUrl, argv1) {
  if (typeof argv1 !== 'string' || argv1.length === 0) return false;
  const norm = (q) => path.resolve(q).replace(/\\/g, '/').replace(/^[a-z]:/, (d) => d.toUpperCase());
  return norm(fileURLToPath(moduleUrl)) === norm(argv1);
}

if (isDirectRun(import.meta.url, process.argv[1])) {
  runCli(process.argv.slice(2), {
    getDb: productionDb, loadEnv: loadProductionEnv,
    targetProblem: () => emulatorProblemOf(process.env),
    target: 'the live project .env.local names (FIREBASE_PROJECT_ID; not printed)',
  }).then((code) => { process.exitCode = code; });
}
