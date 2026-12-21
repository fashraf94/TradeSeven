// scripts/remove-player-data.mjs
//
// THE FOUNDER'S COMMAND TO REMOVE ONE INVITED PLAYER'S DATA, BY HAND (ruling R7 of 17 Dec 2026; the build prompt of
// 18 Dec 2026; the runbook docs/runbooks/REMOVE_PLAYER_DATA.md). A thin door over api/_utils/playerRemoval/: the stores
// and the checks (model.js), the Firestore reads and deletes (firestore.js), the shadow log (shadow.js). Nothing in the
// app calls it. It calls no model and no search, and writes nothing but deletes (and its own two local files).
//
// USAGE (from the repo root of the founder's checkout on `main`, where .env.local lives):
//
//   node scripts/remove-player-data.mjs --uid <id> --confirm-uid <id> [--shadow] [--days FROM..TO] [--go]
//
//   Without --go it only PLANS: it reads, prints one row per store (the documents found) and writes a manifest of the
//   documents' paths (ids only, no field values) to scripts/output/player-removal/ (git-ignored). With --go it plans
//   afresh, deletes what that plan found, in batches, counts again and prints a receipt: one row per store (found,
//   deleted, left), the start and end time, and "left: 0" or the stores that still hold something.
//
//   --uid, --confirm-uid  the player's account id, typed twice; the two must be the same exactly, and the id must have
//                         an account id's shape. Nothing is read for a malformed, mismatched or reserved one.
//   --shadow              also search the shadow log (cloud storage) on the days of the player's own activity, and
//                         with --go delete the player's research lines there FIRST (before the stores that date them)
//   --days FROM..TO       the shadow log's UTC days, instead of the days the player's activity gives (with --shadow);
//                         needed only once the player's sessions and events are gone
//   --help                print this and touch nothing
//
// THE REFUSALS (exit 2, nothing deleted): the uid gates above; a session that is not a research form, or a research
// record of another origin (a history outside the pilot: the founder's and the test account's); a document found by
// the player's id whose owner field holds someone else, or a day counter without a player's day's shape; a subcollection
// this removal does not know; a shadow file holding this player's line beside someone else's; more shadow files on the
// days than one sitting reads (the count is printed: split the days with --days). No flag overrides a refusal.
//
// SAFE TO RUN TWICE: --go always plans afresh, deletes each document only at the version its plan read (a document
// written since is left, its batch fails whole) and deletes the stores that date the shadow log last. A run that fails
// half way (exit 1) is finished by running the same command again; a clean second run finds 0.
//
// EXIT CODES: 0 done (a plan printed, or a removal with left: 0); 1 failed (a bad argument, an error: run again);
// 2 refused; 3 a removal finished with something left (late writes: run again).
//
// CREDENTIALS are read by name only, inside main, after the arguments and the uid are checked: Firestore's service
// account (FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY, through scripts/loadLocalEnv.js) and, with
// --shadow only, the shadow log's (GCS_CREDENTIALS, as shadowLogger.js reads it). Importing this module reads no
// environment file and opens no connection; --help exits before either.
//
// WHAT IT PRINTS: store names, counts, document paths (ids), the uid, times and codes. Never a field's value, never a
// player's words, never a line of the shadow log.
//
// Tests: scripts/remove-player-data.test.js (a database double and a storage double); the emulator proof,
// test/rules/playerRemoval.rules.mjs (npm run test:rules).

import process from 'node:process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { STORES, ANOMALY, uidProblemOf } from '../api/_utils/playerRemoval/model.js';
import { planFirestore, deleteFound, countsOf } from '../api/_utils/playerRemoval/firestore.js';
import {
  SHADOW_BUCKET, SHADOW_PROJECT_ID, SHADOW_READ_MAX, parseDaysArg, shadowDaysOf, planShadow, deleteShadowFiles, shadowLeftOf,
} from '../api/_utils/playerRemoval/shadow.js';

export const EXIT = Object.freeze({ DONE: 0, FAILED: 1, REFUSED: 2, LEFT: 3 });
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/** Where the manifest and the receipt go: git-ignored (`scripts/output/` in .gitignore). */
export const OUT_DIR = 'scripts/output/player-removal';

export const USAGE = [
  'node scripts/remove-player-data.mjs --uid <id> --confirm-uid <id> [--shadow] [--days FROM..TO] [--go]',
  '',
  '  Without --go: a plan only. It reads, prints what it found, writes a manifest of paths, and deletes nothing.',
  '  --go                  delete what a fresh plan finds, then count again and print a receipt',
  '  --uid, --confirm-uid  the player\'s account id, twice, the same exactly',
  '  --shadow              also search the shadow log on the player\'s days (with --go, delete their research lines)',
  '  --days FROM..TO       the shadow log\'s UTC days (YYYY-MM-DD..YYYY-MM-DD), instead of the player\'s own',
  '  --help                print this and touch nothing',
].join('\n');

const VALUE_FLAGS = new Set(['--uid', '--confirm-uid', '--days']);
const BOOLEAN_FLAGS = new Set(['--go', '--shadow', '--help', '-h']);

/** The command line, or a throw naming what is wrong. Only the flags above; each once. */
export function parseArgs(argv) {
  const out = { uid: null, confirmUid: null, go: false, shadow: false, days: null, help: false };
  const seen = new Set();
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (!VALUE_FLAGS.has(a) && !BOOLEAN_FLAGS.has(a)) throw new Error(`unknown argument ${JSON.stringify(String(a).slice(0, 40))}`);
    const name = a === '-h' ? '--help' : a;
    if (seen.has(name)) throw new Error(`${name} is given twice`);
    seen.add(name);
    if (BOOLEAN_FLAGS.has(a)) {
      if (name === '--go') out.go = true;
      else if (name === '--shadow') out.shadow = true;
      else out.help = true;
      continue;
    }
    const v = argv[i + 1];
    if (typeof v !== 'string' || v.startsWith('--')) throw new Error(`${a} needs a value`);
    i += 1;
    if (a === '--uid') out.uid = v;
    else if (a === '--confirm-uid') out.confirmUid = v;
    else out.days = v;
  }
  if (out.days !== null && !out.shadow) throw new Error('--days is for the shadow log: give --shadow with it');
  if (out.days !== null) out.daysList = parseDaysArg(out.days);
  return out;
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
  [ANOMALY.NOT_A_FORM]: 'a session that is not a research form: this account has a history outside the pilot',
  [ANOMALY.NOT_PILOT]: 'a research record whose origin is not the shared research: this account has a history outside the pilot',
  [ANOMALY.SUBCOLLECTION]: 'a subcollection this removal does not know',
  shadow_mixed_file: 'a shadow log file holding this player\'s line beside someone else\'s',
});

/** The manifest: paths only (ids), never a field's value. */
export function manifestOf({ uid, at, mode, plan, shadow }) {
  return {
    kind: 'player-removal-manifest', mode, uid, at,
    stores: plan.stores.map((s) => ({ store: s.label, paths: s.found.map((f) => f.path) })),
    anomalies: plan.anomalies.map((a) => ({ store: a.store, path: a.path, why: a.why })),
    activity: plan.window,
    shadow: shadow ? {
      days: shadow.days, listed: shadow.listed, overCap: shadow.overCap,
      research: shadow.research.map((f) => f.name), game: shadow.game.map((f) => f.name),
      mixed: shadow.mixed.map((f) => f.name), unreadable: shadow.unreadable.map((f) => f.name),
    } : null,
  };
}

const pad = (s, n) => String(s).padEnd(n);
const num = (n, w = 7) => String(n).padStart(w);

function planLines({ uid, at, plan, shadow, shadowAsked, manifestPath }) {
  const out = [`player removal: PLAN (nothing is deleted)`, `player      ${uid}`, `time        ${at}`, '', `${pad('store', 34)}${num('found')}`];
  for (const s of plan.stores) out.push(`${pad(s.label, 34)}${num(s.found.length)}`);
  out.push(`${pad('total', 34)}${num(plan.stores.reduce((n, s) => n + s.found.length, 0))}`, '');
  out.push(plan.window ? `activity    first ${plan.window.first}, last ${plan.window.last}` : 'activity    none found in the sessions and the event record');
  out.push(...shadowPlanLines({ shadow, shadowAsked, plan }));
  if (manifestPath) out.push(`manifest    ${manifestPath}`);
  return out;
}

function shadowPlanLines({ shadow, shadowAsked, plan }) {
  if (!shadowAsked) {
    const days = shadowDaysOf(plan.window);
    return [days.length
      ? `shadow log  not searched: add --shadow to search the ${days.length} day(s) ${days[0]} to ${days.at(-1)}`
      : 'shadow log  not searched: no activity dates (give --shadow --days FROM..TO to search days by hand)'];
  }
  if (shadow.days.length === 0) return ['shadow log  no days to search (no activity dates; give --days FROM..TO)'];
  const out = [`shadow log  ${shadow.listed} file(s) on ${shadow.days.length} day(s), ${shadow.days[0]} to ${shadow.days.at(-1)}`];
  if (shadow.overCap) {
    out.push(`            more than one sitting reads (${SHADOW_READ_MAX}): none was read. Split the days with --days.`);
    return out;
  }
  out.push(`            this player's research lines: ${shadow.research.length} file(s) (deleted with --go)`);
  for (const f of shadow.research) out.push(`              ${f.name}`);
  const modes = Object.entries(shadow.modes).sort(([a], [b]) => a.localeCompare(b)).map(([m, n]) => `${m} ${n}`).join(', ');
  out.push(`            this player's lines from the game: ${shadow.game.length} file(s)${modes ? ` (${modes})` : ''}: kept, not part of this removal`);
  if (shadow.unreadable.length) out.push(`            could not be read: ${shadow.unreadable.length} file(s) (kept; a second run reads them again)`);
  return out;
}

function refusalLines({ plan, shadow }) {
  const out = [];
  for (const a of plan.anomalies) out.push(`REFUSED  ${a.path}: ${ANOMALY_LINES[a.why] ?? a.why}`);
  for (const f of shadow?.mixed ?? []) out.push(`REFUSED  ${f.name}: ${ANOMALY_LINES.shadow_mixed_file}`);
  if (shadow?.overCap) out.push(`REFUSED  the shadow log: ${shadow.listed} files on these days, more than one sitting reads (${SHADOW_READ_MAX}). Split the days with --days, or leave out --shadow.`);
  return out;
}

const LEDGER_LINE = `${STORES.find((s) => s.key === 'ledger').label}: deleting the player's ledger resets their month: if they were let back in, their spend this month would start again at zero.`;

function receiptLines({ uid, startedAt, endedAt, plan, deleted, after, shadow, shadowDeleted, shadowLeft, receiptPath }) {
  const leftBy = countsOf(after);
  const out = [`player removal: RECEIPT`, `player      ${uid}`, `started     ${startedAt}`, '', `${pad('store', 34)}${num('found')}${num('deleted', 9)}${num('left')}`];
  for (const s of plan.stores) out.push(`${pad(s.label, 34)}${num(s.found.length)}${num(deleted[s.key], 9)}${num(leftBy[s.key])}`);
  const stillHeld = plan.stores.filter((s) => leftBy[s.key] > 0).map((s) => s.label);
  if (shadow) {
    out.push(`${pad('shadow log (research lines)', 34)}${num(shadow.research.length)}${num(shadowDeleted, 9)}${num(shadowLeft)}`);
    if (shadowLeft > 0) stillHeld.push('shadow log');
    if (shadow.unreadable.length) stillHeld.push(`shadow log (${shadow.unreadable.length} file(s) not read)`);
    if (shadow.game.length) out.push(`            the player's ${shadow.game.length} file(s) from the game on these days: kept, not part of this removal`);
  } else {
    out.push(`${pad('shadow log', 34)}  not searched (run with --shadow)`);
  }
  out.push('', LEDGER_LINE, '', `ended       ${endedAt}`);
  out.push(stillHeld.length === 0 ? 'left: 0' : `left: ${stillHeld.join(', ')}. Run the same command again.`);
  if (receiptPath) out.push(`receipt     ${receiptPath}`);
  return out;
}

/** The founder's run, with its reads and writes handed in. Returns the exit code. */
export async function runCommand(parsed, deps) {
  const { print, now } = deps;
  const problem = uidProblemOf(parsed.uid, parsed.confirmUid);
  if (problem) {
    print(`REFUSED  the uid: ${UID_LINES[problem]}. Nothing was read.`);
    return EXIT.REFUSED;
  }
  const uid = parsed.uid;
  await deps.loadEnv();
  const db = await deps.getDb();
  const startedAt = now();
  const plan = await planFirestore(db, uid);
  let shadow = null;
  if (parsed.shadow) {
    const days = parsed.daysList ?? shadowDaysOf(plan.window);
    shadow = await planShadow(days.length ? await deps.getBucket() : null, uid, days);
  }
  const mode = parsed.go ? 'go' : 'plan';
  const manifestPath = deps.writeRecord(`${mode}-manifest`, manifestOf({ uid, at: startedAt, mode, plan, shadow }));
  for (const line of planLines({ uid, at: startedAt, plan, shadow, shadowAsked: parsed.shadow, manifestPath })) print(line);
  const refusals = refusalLines({ plan, shadow });
  if (refusals.length) {
    print('');
    for (const line of refusals) print(line);
    print('Nothing was deleted.');
    return EXIT.REFUSED;
  }
  if (!parsed.go) {
    print('');
    print('PLAN ONLY: nothing was deleted. To delete, run the same command with --go.');
    return EXIT.DONE;
  }
  // the shadow log first: the sessions and the events, deleted last, are what date it
  const shadowDeleted = shadow ? await deleteShadowFiles(shadow.research) : 0;
  const deleted = await deleteFound(db, plan, deps.batchSize ? { batchSize: deps.batchSize } : {});
  const after = await planFirestore(db, uid);
  const shadowLeft = shadow ? await shadowLeftOf(shadow.research) : 0;
  const endedAt = now();
  const leftBy = countsOf(after);
  const receipt = {
    kind: 'player-removal-receipt', uid, startedAt, endedAt,
    rows: plan.stores.map((s) => ({ store: s.label, found: s.found.length, deleted: deleted[s.key], left: leftBy[s.key] })),
    shadow: shadow ? { found: shadow.research.length, deleted: shadowDeleted, left: shadowLeft, notRead: shadow.unreadable.length, gameKept: shadow.game.length } : null,
  };
  const receiptPath = deps.writeRecord('receipt', receipt);
  print('');
  for (const line of receiptLines({ uid, startedAt, endedAt, plan, deleted, after, shadow, shadowDeleted, shadowLeft, receiptPath })) print(line);
  const anyLeft = Object.values(leftBy).some((n) => n > 0) || shadowLeft > 0 || (shadow?.unreadable.length ?? 0) > 0;
  return anyLeft ? EXIT.LEFT : EXIT.DONE;
}

/** Write one of the run's two local files (JSON) under OUT_DIR; answers its path from the repo root. */
function writeLocalRecord(kind, body, at = new Date()) {
  const stamp = at.toISOString().replace(/[:.]/g, '-');
  const rel = `${OUT_DIR}/${stamp}-${kind}.json`;
  mkdirSync(path.join(ROOT, OUT_DIR), { recursive: true });
  writeFileSync(path.join(ROOT, rel), `${JSON.stringify(body, null, 2)}\n`, 'utf8');
  return rel;
}

export async function runCli(argv, {
  getDb, getBucket, loadEnv = async () => {}, now = () => new Date().toISOString(), print = (s) => console.log(s),
  writeRecord = writeLocalRecord, batchSize = null,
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
    return await runCommand(parsed, { getDb, getBucket, loadEnv, now, print, writeRecord, batchSize });
  } catch (err) {
    print(`FAILED: ${err?.name ?? 'Error'}: ${err?.message ?? err}`);
    print('Some documents or files may already be deleted. Run the same command again: it plans afresh and finishes the job.');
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

/** The shadow log's bucket, opened here only, with --shadow: its credential read by name, never printed. */
async function productionBucket() {
  const raw = process.env.GCS_CREDENTIALS;
  if (!raw) throw new Error('GCS_CREDENTIALS is not set: the shadow log cannot be read (leave out --shadow, or set it in .env.local)');
  let credentials;
  try { credentials = JSON.parse(raw); } catch { throw new Error('GCS_CREDENTIALS is set but is not JSON (the service account, as shadowLogger.js reads it)'); }
  const { Storage } = await import('@google-cloud/storage');
  return new Storage({ projectId: SHADOW_PROJECT_ID, credentials }).bucket(SHADOW_BUCKET);
}

/** Is this module the entry point? The FULL resolved paths, compared. */
export function isDirectRun(moduleUrl, argv1) {
  if (typeof argv1 !== 'string' || argv1.length === 0) return false;
  const norm = (q) => path.resolve(q).replace(/\\/g, '/').replace(/^[a-z]:/, (d) => d.toUpperCase());
  return norm(fileURLToPath(moduleUrl)) === norm(argv1);
}

if (isDirectRun(import.meta.url, process.argv[1])) {
  runCli(process.argv.slice(2), { getDb: productionDb, getBucket: productionBucket, loadEnv: loadProductionEnv })
    .then((code) => { process.exitCode = code; });
}
