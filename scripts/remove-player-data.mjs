// scripts/remove-player-data.mjs
//
// THE FOUNDER'S COMMAND TO REMOVE ONE INVITED PLAYER'S DATA, BY HAND (ruling R7 of 17 Dec 2026; the build prompt of
// 18 Dec 2026; the runbook docs/REMOVE_PLAYER_DATA_RUNBOOK.md). A thin door over api/_utils/playerRemoval/: the stores
// and the checks (model.js), the Firestore reads and deletes (firestore.js), the shadow log (shadow.js). Nothing in the
// app calls it. It calls no model and no search, and writes nothing but deletes (and its own local files).
//
// USAGE (from the repo root of the founder's checkout on `main`, where .env.local lives):
//
//   node scripts/remove-player-data.mjs --uid <id> --confirm-uid <id> [--days FROM..TO | --no-shadow] [--go]
//
//   Without --go it only PLANS: it reads, prints one row per store (the documents found) and what the shadow log holds
//   for the player, and writes a manifest of the documents' paths and the files' names (ids only, no field values) to
//   scripts/output/player-removal/ (git-ignored). With --go it plans afresh, deletes what that plan found (the shadow
//   log's files first, then the stores, in batches), counts again and prints a receipt: one row per store (found,
//   deleted, left), the shadow log's row and its days, the start and end time, and "left: 0" or what is still held.
//
//   --uid, --confirm-uid  the player's account id, typed twice; the two must be the same exactly, and the id must have
//                         an account id's shape. Nothing is read for a malformed, mismatched or reserved one.
//   --days FROM..TO       the shadow log's UTC days, instead of the days the player's activity gives. When nothing
//                         dates the shadow log (no session, no event and no checkpoint of theirs on this machine: an
//                         earlier receipt names the days), such a run deletes the lines it finds and its receipt never
//                         says "left: 0" (no run can check the days)
//   --no-shadow           leave the shadow log out of this run (its receipt then never says "left: 0")
//   --help                print this and touch nothing
//
// THE SHADOW LOG is searched by default (the build prompt: the plan names the files, --go deletes them), on the days of
// the player's own first and last activity, padded an hour each side. Those come from their sessions and events, and
// from this machine's checkpoints of an earlier run (below). The stores that date it (the sessions and the events) are
// deleted only in a run whose shadow search covered every one of those days: a run with --days that does not cover them
// deletes the player's files on the days given and KEEPS the stores. More files on the days than one sitting reads, or
// an activity longer than one run's days, is refused with the count per day: bring the line to a session, or remove the
// stores with --no-shadow and bring that receipt to a session for the shadow log. A session or an event with no date is
// refused: the days cannot be read. The notice is deleted first, so while it is still here no removal has deleted
// anything (unless the player was let back in after one that did not end "left: 0", which the runbook forbids): a
// player with no session, no event and no checkpoint then ran no step, and there is nothing of theirs to search.
//
// THE CHECKPOINT. Before its first delete, a --go run keeps on this machine, under scripts/output/player-removal/, the
// window of activity it read (or that no step of theirs had run): `<time>-checkpoint-<uid>.json`, times and the uid only.
// Every later run of the same uid reads it with the database, so the same command run again still dates the shadow log
// after the sessions and events are gone: after a crash, a late write or a late line (refuter N). Only files named for
// this uid are read; one that is not a checkpoint of this uid's refuses the run before the database is read. On another
// machine, or with the folder deleted, there is none: the run falls back to --days given by hand and a session.
// A run that ends "left: 0" then CLOSES the removal on this machine: `<time>-closed-<uid>.json`, the uid, the time and
// the receipt's file. A checkpoint kept before the last close never dates a run again, nor says that no step ran: a
// later run cannot tell that removal, done, from a new removal of a player let back in whose stores went on another
// machine (refuter K). A close that cannot be written fails the run, and the same command run again closes it.
//
// THE REFUSALS (exit 2, nothing deleted): the uid gates above; an emulator setting in the environment (this command
// removes live data only); a session that is not a research form, or a research record of another origin (a history
// outside the pilot: the founder's and the test account's); a document found by the player's id whose owner field
// holds someone else, or a day counter without a player's day's shape; a subcollection this removal does not know; a
// shadow file holding this player's line beside someone else's, or one that could not be read; more shadow files than
// one sitting reads; an activity longer than the shadow log's day limit without --days; a session or an event with no
// date (with --no-shadow too); --days for a player who ran no step; a file named as this uid's checkpoint or close that
// is not one. No flag overrides a refusal; --no-shadow is the way on the size refusals name.
//
// "left: 0" is printed in two states only (cleanOf), and every other run names what it holds back: every store counted
// 0 again, and EITHER this run searched the shadow log on days that cover the activity it read from the player's own
// sessions and events and this machine's open checkpoints, and found none of their research lines left and none logged
// since the plan, OR nothing dates it and the notice was still here with no session and no event of theirs found (or
// an open checkpoint says so), so no step ran and there was nothing to search.
//
// SAFE TO RUN TWICE, on the machine that ran the removal's first --go: --go always plans afresh, deletes each document
// only at the version its plan read (a document written since is left, its batch fails whole), keeps its checkpoint
// before its first delete, and deletes the stores that date the shadow log (the sessions and the events) last, only
// once every other store counted 0 again and the shadow log counted clean. A run that fails half way (exit 1), or ends
// with something left (exit 3), is finished by running the same command again: the checkpoint still dates the shadow
// log. A clean second run, after the close, finds 0 and names the close (its time and file), never "left: 0" (the
// build prompt: "the receipt of a clean second run says found 0"). On another machine there is no checkpoint: once the
// sessions and the events are gone, a rerun there says so, and the receipts go to a session.
//
// EXIT CODES: 0 done (a plan printed, or a removal with left: 0); 1 failed (a bad argument, an error: run again);
// 2 refused; 3 a removal finished with something left (the last line says what, and how to finish it); 4 the
// environment file lacks the database's credentials (scripts/loadLocalEnv.js says which, by name).
//
// CREDENTIALS are read by name only, inside main, after the arguments and the uid are checked: Firestore's service
// account (FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY, through scripts/loadLocalEnv.js) and, for
// the shadow log, its own (GCS_CREDENTIALS, as the shadow logger reads it). Importing this module reads no environment
// file and opens no connection; --help exits before either.
//
// WHAT IT PRINTS: store names, counts, document paths (ids), file names, the uid, times and codes. Never a field's
// value, never a player's words, never a line of the shadow log; a failure prints its error's class and a message with
// addresses, keys, paths and ids taken out (model.js errorLineOf).
//
// Tests: scripts/remove-player-data.test.js (a database double and a storage double); the emulator proof,
// test/rules/playerRemoval.rules.mjs (npm run test:rules).

import process from 'node:process';
import { mkdirSync, openSync, writeSync, fsyncSync, closeSync, renameSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { STORES, ANOMALY, uidProblemOf, errorLineOf } from '../api/_utils/playerRemoval/model.js';
import { planFirestore, deleteFound, countsOf } from '../api/_utils/playerRemoval/firestore.js';
import {
  SHADOW_BUCKET, SHADOW_PROJECT_ID, SHADOW_READ_MAX, SHADOW_DAYS_MAX, parseDaysArg, shadowDaysOf, planShadow, deleteShadowFiles, recountShadow,
} from '../api/_utils/playerRemoval/shadow.js';

export const EXIT = Object.freeze({ DONE: 0, FAILED: 1, REFUSED: 2, LEFT: 3 });
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/** Where the manifest, the checkpoint and the receipt go: git-ignored (`scripts/output/` in .gitignore). */
export const OUT_DIR = 'scripts/output/player-removal';

/** The checkpoint: the activity window a --go run read, kept on this machine before its first delete (refuter N). */
export const CHECKPOINT_KIND = 'player-removal-checkpoint';
/** The record's kind, and so the end of its file's name: one uid's checkpoints are told apart by name alone. */
export const checkpointRecordOf = (uid) => `checkpoint-${uid}`;
/**
 * The close: kept on this machine by a run that ends "left: 0", before it says so. A checkpoint kept before the last
 * close never dates a later run, nor says that no step ran (refuter K: a later run cannot tell that removal, done, from
 * a new one of a player let back in whose stores went on another machine).
 */
export const CLOSE_KIND = 'player-removal-close';
export const closeRecordOf = (uid) => `closed-${uid}`;
// the stamp writeLocalRecord gives a file (an ISO time with ':' and '.' as '-')
const STAMP = '\\d{4}-\\d{2}-\\d{2}T\\d{2}-\\d{2}-\\d{2}-\\d{3}Z';
/** Is this file name one of this uid's checkpoints or closes? The whole name, exactly: a uid may hold '-'. */
export function isCheckpointFileOf(name, uid) {
  const escaped = String(uid).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^${STAMP}-(?:${checkpointRecordOf(escaped)}|${closeRecordOf(escaped)})\\.json$`).test(String(name));
}

const INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const isInstant = (v) => typeof v === 'string' && INSTANT.test(v) && Number.isFinite(Date.parse(v));
/** Why a body is not this uid's checkpoint or close, as a fixed phrase (never a value of it); null when it is. */
export function checkpointProblemOf(body, uid) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) return 'is not JSON';
  if (body.kind !== CHECKPOINT_KIND && body.kind !== CLOSE_KIND) return 'is not a checkpoint';
  if (body.uid !== uid) return 'names another player';
  if (body.kind === CLOSE_KIND) return isInstant(body.at) ? null : 'is a close without its time';
  if (body.window === null) return body.noneRan === true ? null : 'has no window and does not say that no step ran';
  if (body.noneRan !== false) return 'has a window and says that no step ran';
  const w = body.window;
  if (w === null || typeof w !== 'object' || !isInstant(w.first) || !isInstant(w.last) || w.first > w.last) return 'has a window that is not two times in order';
  return null;
}

/**
 * This uid's checkpoint and close files in `dir` (shown as `rel`), oldest first by the time in their names:
 * [{ path, body }], `body` undefined when the file is not JSON. Only files named for this uid are opened; no folder is
 * none. A file that cannot be read (a folder of that name, a lock) fails the run before the database is read.
 */
export function readCheckpointsIn(dir, rel, uid) {
  let names;
  try { names = readdirSync(dir); } catch (err) { if (err?.code === 'ENOENT') return []; throw err; }
  return names.filter((n) => isCheckpointFileOf(n, uid)).sort().map((n) => {
    const text = readFileSync(path.join(dir, n), 'utf8');
    let body;
    try { body = JSON.parse(text); } catch { body = undefined; }
    return { path: `${rel}/${n}`, body };
  });
}

/** The windows' span: the first `first` and the last `last` (each an ISO time); null when there is none. */
export function mergeWindows(windows) {
  let first = null;
  let last = null;
  for (const w of windows) {
    if (!w) continue;
    if (first === null || w.first < first) first = w.first;
    if (last === null || w.last > last) last = w.last;
  }
  return first === null ? null : { first, last };
}

export const USAGE = [
  'node scripts/remove-player-data.mjs --uid <id> --confirm-uid <id> [--days FROM..TO | --no-shadow] [--go]',
  '',
  '  Without --go: a plan only. It reads, prints what it found, writes a manifest of paths, and deletes nothing.',
  '  --go                  delete what a fresh plan finds (the shadow log first), then count again and print a receipt',
  '  --uid, --confirm-uid  the player\'s account id, twice, the same exactly',
  '  --days FROM..TO       the shadow log\'s UTC days (YYYY-MM-DD..YYYY-MM-DD); when nothing of the player\'s dates it (an earlier receipt names them), never "left: 0"',
  '  --no-shadow           leave the shadow log out of this run (the receipt then never says "left: 0")',
  '  --help                print this and touch nothing',
].join('\n');

const VALUE_FLAGS = new Set(['--uid', '--confirm-uid', '--days']);
const BOOLEAN_FLAGS = new Set(['--go', '--no-shadow', '--help', '-h']);

/** The command line, or a throw naming what is wrong. Only the flags above; each once. */
export function parseArgs(argv) {
  const out = { uid: null, confirmUid: null, go: false, noShadow: false, days: null, help: false };
  const seen = new Set();
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (!VALUE_FLAGS.has(a) && !BOOLEAN_FLAGS.has(a)) throw new Error(`unknown argument ${JSON.stringify(String(a).slice(0, 40))}`);
    const name = a === '-h' ? '--help' : a;
    if (seen.has(name)) throw new Error(`${name} is given twice`);
    seen.add(name);
    if (BOOLEAN_FLAGS.has(a)) {
      if (name === '--go') out.go = true;
      else if (name === '--no-shadow') out.noShadow = true;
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
  if (out.days !== null && out.noShadow) throw new Error('--days is for the shadow log: leave out --no-shadow');
  if (out.days !== null) out.daysList = parseDaysArg(out.days);
  return out;
}

/** The emulator settings that would turn the live run's reads and deletes to an emulator (review P-2). */
export const EMULATOR_VARIABLES = Object.freeze(['FIRESTORE_EMULATOR_HOST', 'STORAGE_EMULATOR_HOST']);

/** Why this environment is not the live one, by name only; null when no emulator setting is present. */
export function emulatorProblemOf(env) {
  const set = EMULATOR_VARIABLES.filter((n) => typeof env?.[n] === 'string' && env[n].trim() !== '');
  if (set.length === 0) return null;
  const one = set.length === 1;
  return `${set.join(' and ')} ${one ? 'is' : 'are'} set (the value is not printed): this command removes live data only. Unset ${one ? 'it' : 'them'} in this terminal and in .env.local, then run it again`;
}

/** The shadow log's credential, parsed; a value that is not JSON is never repeated (review P-4). */
export function shadowCredentialsOf(raw) {
  if (typeof raw !== 'string' || raw.trim() === '') {
    throw new Error('GCS_CREDENTIALS is not set: the shadow log cannot be read. Set it in .env.local, or give --no-shadow and remove the shadow log later');
  }
  try { return JSON.parse(raw); } catch { throw new Error('GCS_CREDENTIALS is set but is not JSON (the service account, as the shadow logger reads it)'); }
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
  shadow_unreadable_file: 'a shadow log file that could not be read. Run the plan again in a few minutes; if it repeats, the shadow log\'s credential may not read files',
});

const span = (days) => (days.length ? `${days[0]}..${days.at(-1)}` : null);

/**
 * The shadow log's part of a run. Its mode: 'skipped' (--no-shadow); 'undated' (a session or an event of theirs with no
 * date, so the days cannot be read: refused); 'too-long' (the activity spans more days than one run searches, and no
 * --days: refused); 'none-ran' (the notice still here and no session or event of theirs: no step ran, nothing to
 * search); 'none-ran-days' (the same, with --days: refused); 'no-days' (nothing dates the shadow log, the notice gone,
 * and no --days); or 'searched'. The activity is the window read from the player's own sessions and events, merged
 * with this machine's checkpoints of earlier runs (`window`, `windowFrom`). `covers`: the days searched hold every day
 * of it; days given by hand while nothing dates them (`byHand`) never cover (review T-1). `keepStores`: the activity is
 * there but the days do not cover it, so the stores that date it are kept. `noneRan`: nothing dates the shadow log, and
 * the notice is still here with no session and no event of theirs found (dated or not), or an open checkpoint says it
 * was. `checkpoints` are this machine's open ones (kept since its last close); `closed`, that close, or null.
 */
async function shadowPartOf(parsed, plan, uid, deps, checkpoints = [], closed = null) {
  const fromCheckpoint = checkpoints.some((c) => c.window !== null);
  const window = mergeWindows([plan.window, ...checkpoints.map((c) => c.window)]);
  const windowFrom = plan.window ? (fromCheckpoint ? 'both' : 'database') : (fromCheckpoint ? 'checkpoint' : null);
  let activityDays = [];
  let activityTooLong = false;
  try { activityDays = shadowDaysOf(window); } catch { activityTooLong = true; }
  // the notice is deleted first (model.js STORES): while it is here, no removal has deleted anything, unless the player
  // was let back in after one that did not end "left: 0" (review T-3: the runbook forbids it)
  const untouched = plan.stores.find((s) => s.key === 'notice').found.length > 0;
  const dated = activityTooLong || activityDays.length > 0;
  // no step ran: none of their sessions and events found at all, not merely none dated (refuter K: K-2)
  const activityFound = plan.stores.some((s) => (s.key === 'sessions' || s.key === 'events') && s.found.length > 0);
  const noneRan = !dated && ((untouched && !activityFound) || checkpoints.some((c) => c.noneRan));
  const undated = plan.undated ?? 0;
  const part = { mode: null, window, windowFrom, activityDays, activityTooLong, untouched, noneRan, undated, closed, days: [], covers: false, byHand: false, keepStores: false, shadow: null };
  // undated before --no-shadow: a run that cannot read the player's days keeps no checkpoint and removes nothing
  if (undated > 0) return { ...part, mode: 'undated' };
  if (parsed.noShadow) return { ...part, mode: 'skipped' };
  if (parsed.daysList === undefined && activityTooLong) return { ...part, mode: 'too-long' };
  if (noneRan) return { ...part, mode: parsed.daysList === undefined ? 'none-ran' : 'none-ran-days' };
  const days = parsed.daysList ?? activityDays;
  if (days.length === 0) return { ...part, mode: 'no-days' };
  const covers = activityDays.length > 0 && activityDays.every((d) => days.includes(d));
  const shadow = await planShadow(await deps.getBucket(), uid, days);
  return { ...part, mode: 'searched', days, covers, byHand: !dated, keepStores: dated && !covers, shadow };
}

/**
 * May this run print "left: 0"? In two states only; any other names what it holds back (review T-1). Every store
 * counted 0 again after the deletes, and EITHER the shadow log was searched on days that cover the activity this run
 * read from the player's own sessions and events and this machine's checkpoints, with none of their research lines
 * left and none logged since the plan, OR nothing dates it and the notice was still here (or a checkpoint says it was)
 * with no session and no event of theirs, so no step of theirs ran.
 */
export function cleanOf({ part, leftBy, shadowCount }) {
  if (Object.values(leftBy).some((n) => n > 0)) return false;
  if (part.mode === 'none-ran') return true;
  return part.covers && shadowCount.left === 0 && shadowCount.late === 0;
}

/**
 * What a --go run keeps on this machine before its first delete: the window of activity it read, or (nothing dating
 * the shadow log and the notice still here, or so kept) that no step of theirs had run; null when it read neither (days
 * given by hand, or nothing to date): never days typed by hand.
 */
export function checkpointOf({ uid, at, part }) {
  if (part.window) return { kind: CHECKPOINT_KIND, uid, at, window: part.window, noneRan: false };
  if (part.noneRan) return { kind: CHECKPOINT_KIND, uid, at, window: null, noneRan: true };
  return null;
}

/** The manifest: paths and file names only (ids), never a field's value. */
export function manifestOf({ uid, at, mode, target, plan, part, checkpoints = [] }) {
  const shadow = part?.shadow ?? null;
  return {
    kind: 'player-removal-manifest', mode, uid, at, target,
    stores: plan.stores.map((s) => ({ store: s.label, paths: s.found.map((f) => f.path) })),
    anomalies: plan.anomalies.map((a) => ({ store: a.store, path: a.path, why: a.why })),
    activity: plan.window,
    checkpoints: checkpoints.map((c) => c.path),
    closed: part?.closed?.path ?? null,
    shadow: {
      mode: part?.mode ?? null, activityFrom: part?.windowFrom ?? null, activityDays: span(part?.activityDays ?? []), days: span(part?.days ?? []), covers: part?.covers ?? false,
      byHand: part?.byHand ?? false, keepStores: part?.keepStores ?? false, undated: part?.undated ?? 0, listed: shadow?.listed ?? 0, overCap: shadow?.overCap ?? false, perDay: shadow?.overCap ? shadow.perDay : null,
      research: (shadow?.research ?? []).map((f) => f.name), game: (shadow?.game ?? []).map((f) => f.name),
      mixed: (shadow?.mixed ?? []).map((f) => f.name), unreadable: (shadow?.unreadable ?? []).map((f) => f.name),
    },
  };
}

const pad = (s, n) => String(s).padEnd(n);
const num = (n, w = 7) => String(n).padStart(w);
const totalOf = (plan) => plan.stores.reduce((n, s) => n + s.found.length, 0);

const NOTHING_FOUND_LINE = 'NOTHING FOUND for this id in any store. After an earlier removal of it, that is expected. On a first run, stop: the id is wrong, or this is not the live database.';
// the route asks for the notice before any form or plan is written (shared-research.js assertNoticeAccepted), so a
// first plan of an invited player who used the pilot always finds it; it is deleted first, so a rerun may not (review R-3)
const NO_NOTICE_LINE = 'NO NOTICE for this id: an invited player accepts it before anything else is written. After an earlier removal of it, that is expected. On a first run, stop: the id is wrong, or this is not the live database.';

function planLines({ uid, at, mode, target, plan, part, manifestPath }) {
  const head = mode === 'go' ? 'player removal: PLAN for --go (the deletes follow it)' : 'player removal: PLAN (nothing is deleted)';
  const out = [head, `player      ${uid}`, `database    ${target}`, `time        ${at}`, '', `${pad('store', 34)}${num('found')}`];
  for (const s of plan.stores) out.push(`${pad(s.label, 34)}${num(s.found.length)}`);
  out.push(`${pad('total', 34)}${num(totalOf(plan))}`, '');
  if (totalOf(plan) === 0) out.push(NOTHING_FOUND_LINE, '');
  else if (plan.stores.find((s) => s.key === 'notice').found.length === 0) out.push(NO_NOTICE_LINE, '');
  if (part.closed) out.push(`closed      ${CLOSED_LINE(part.closed)}`);
  out.push(part.window ? `activity    first ${part.window.first}, last ${part.window.last} (from ${ACTIVITY_FROM[part.windowFrom]})` : `activity    none found in the sessions, the event record or a checkpoint on this machine${part.closed ? ' since that close' : ''}`);
  out.push(...shadowPlanLines(part));
  if (manifestPath) out.push(`manifest    ${manifestPath}`);
  return out;
}

// where the window came from, so that a reader can tell a window kept by an earlier run from one read now
const ACTIVITY_FROM = Object.freeze({
  database: 'their sessions and events',
  checkpoint: 'the checkpoint of an earlier run on this machine',
  both: 'their sessions and events, and the checkpoint of an earlier run on this machine',
});
const NONE_RAN_LINE = 'shadow log  nothing to search: no session or event of theirs while the notice was still here (now, or by the checkpoint of an earlier run), so no step of theirs ran';
const BY_HAND_LINE = 'days given by hand: no session, event or checkpoint of the player\'s on this machine dates the shadow log, so no run can check these days, and this receipt never says "left: 0"';
// a close is named by its time and its file, never in the words of a clean receipt: this run searched nothing (refuter K)
const CLOSED_LINE = (closed) => `a removal of theirs on this machine was closed at ${closed.at} (${closed.path}); no checkpoint kept before it dates this run`;

function shadowPlanLines(part) {
  const activity = span(part.activityDays);
  if (part.mode === 'skipped') return [`shadow log  not searched (--no-shadow)${activity ? `: the player's days are ${activity}` : ''}`];
  if (part.mode === 'undated') return [`shadow log  not searched: ${part.undated} session(s) or event(s) of theirs carry no date`];
  if (part.mode === 'too-long') return [`shadow log  not searched: the activity spans more than ${SHADOW_DAYS_MAX} days`];
  if (part.mode === 'no-days') return [part.closed ? 'shadow log  not searched: no activity dates, no checkpoint on this machine since the close above, and no --days' : 'shadow log  not searched: no activity dates, no checkpoint on this machine and no --days (an earlier receipt or manifest names the days)'];
  if (part.mode === 'none-ran' || part.mode === 'none-ran-days') return [NONE_RAN_LINE];
  const { shadow, days } = part;
  const out = [`shadow log  ${shadow.listed} file(s) on ${days.length} day(s), ${span(days)}`];
  if (part.byHand) out.push(`            ${BY_HAND_LINE}`);
  if (part.keepStores) out.push(`            these days do not cover the player's activity${activity ? ` (${activity})` : ''}: the stores are kept in this run`);
  if (shadow.overCap) {
    out.push(`            more than one sitting reads (${SHADOW_READ_MAX}): none was read. Files per day:`);
    for (const [day, n] of Object.entries(shadow.perDay)) if (n > 0) out.push(`              ${day}  ${n}`);
    return out;
  }
  out.push(`            this player's research lines: ${shadow.research.length} file(s) (deleted with --go)`);
  for (const f of shadow.research) out.push(`              ${f.name}`);
  const modes = Object.entries(shadow.modes).sort(([a], [b]) => a.localeCompare(b)).map(([m, n]) => `${m} ${n}`).join(', ');
  out.push(`            this player's lines from the game on these days: ${shadow.game.length} file(s)${modes ? ` (${modes})` : ''}: kept, not part of this removal`);
  return out;
}

// never "in parts": once the stores are gone a part cannot be told from the whole, so the shadow log is a session's
const TOO_BIG_WAY_ON = 'Bring this line to a session; or, to remove the stores now, run with --no-shadow and bring its receipt to a session for the shadow log.';

function refusalLines({ plan, part }) {
  const out = [];
  for (const a of plan.anomalies) out.push(`REFUSED  ${a.path}: ${ANOMALY_LINES[a.why] ?? a.why}`);
  if (part.mode === 'undated') out.push(`REFUSED  the shadow log: ${part.undated} session(s) or event(s) of theirs carry no date, so the days to search cannot be read. Bring this line to a session.`);
  // it says what it read, never what the shadow log holds (refuter N: N-D1)
  if (part.mode === 'none-ran-days') out.push(`REFUSED  --days: no session, event or checkpoint of theirs dates the shadow log, and ${part.untouched ? 'the notice is still here' : 'the checkpoint of an earlier run says no step of theirs had run'}, so this run reads them as a player who ran no step. If an earlier receipt of theirs names shadow days, bring it to a session; otherwise run the same command without --days.`);
  if (part.mode === 'too-long') out.push(`REFUSED  the shadow log: the player's activity spans more than ${SHADOW_DAYS_MAX} days. ${TOO_BIG_WAY_ON}`);
  const shadow = part.shadow;
  // once the stores are gone (nothing found, or days given by hand), --no-shadow has nothing left to remove: a session only
  if (shadow?.overCap) out.push(`REFUSED  the shadow log: ${shadow.listed} files on these days, more than one sitting reads (${SHADOW_READ_MAX}); none was read (the files per day are above). ${part.byHand || totalOf(plan) === 0 ? 'Bring this line to a session.' : TOO_BIG_WAY_ON}`);
  for (const f of shadow?.mixed ?? []) out.push(`REFUSED  ${f.name}: ${ANOMALY_LINES.shadow_mixed_file}`);
  for (const f of shadow?.unreadable ?? []) out.push(`REFUSED  ${f.name}: ${ANOMALY_LINES.shadow_unreadable_file}`);
  return out;
}

const LEDGER_LINE = `${STORES.find((s) => s.key === 'ledger').label}: deleting the player's ledger resets their month: if they were let back in, their spend this month would start again at zero.`;

/**
 * The shadow log's anchor: the stores whose dates date it (firestore.js planFirestore reads the sessions' and the
 * events'). A removal deletes them last, and only once every other store counted 0 again and the shadow log counted
 * clean; otherwise it keeps them, so that the same command run again is still dated and finishes the job (the build
 * prompt: "a second run after a crash or a late write finishes the job"; review T-1).
 */
const ANCHOR = Object.freeze(['events', 'sessions']);
const ANCHOR_LABELS = STORES.filter((s) => ANCHOR.includes(s.key)).map((s) => s.label).join(' and ');
const storesOf = (plan, keep) => ({ ...plan, stores: plan.stores.filter((s) => keep(s.key)) });

// "this removal": a player let back in and removed again has an earlier removal, whose machine and receipts are not
// this one's (refuter K)
const NO_DAYS_HELD = 'the shadow log, not searched: nothing of theirs is left to date it, and this machine holds no checkpoint of this removal (run the same command on the machine that ran this removal\'s first --go; if that cannot be done, give the days a receipt of this removal names with --days, then bring the receipts to a session)';
const CLOSED_HELD = (closed) => `the shadow log, not searched: nothing of theirs is left to date it, and ${CLOSED_LINE(closed)}. If the request you are answering came before that time, that removal answered it; if after, run the same command on the machine that ran this removal's first --go, or bring the receipts to a session`;

/** What a run that is not clean (cleanOf) still holds back, in words: never empty. */
function stillHeldOf({ plan, leftBy, part, shadowCount, anchorKept }) {
  // the stores kept on purpose are named once, as kept; otherwise each store a recount still finds
  const kept = (key) => part.keepStores || (anchorKept && ANCHOR.includes(key));
  const out = plan.stores.filter((s) => leftBy[s.key] > 0 && !kept(s.key)).map((s) => s.label);
  if (out.length) out[out.length - 1] += '. Run the same command again';
  const activity = span(part.activityDays);
  if (part.keepStores) out.push(`the stores, kept until the shadow log is searched on every one of the player's days${activity ? ` (${activity})` : ''}`);
  if (anchorKept) out.push(`${ANCHOR_LABELS}, kept so that the same command run again still dates the shadow log`);
  if (part.mode === 'skipped') out.push('the shadow log, not searched (--no-shadow): run the same command again without --no-shadow (if it is refused, or cannot date the shadow log, bring the receipts to a session)');
  if (part.mode === 'no-days') out.push(part.closed ? CLOSED_HELD(part.closed) : NO_DAYS_HELD);
  if (part.byHand) out.push(`the shadow log on any day outside ${span(part.days)}: these days were given by hand, and no run can check them (bring the receipts to a session)`);
  // a run that read a window kept it in its checkpoint before its first delete: the same command run again is dated
  const again = part.byHand ? `run again with --days ${span(part.days)}` : 'run the same command again';
  if (shadowCount && shadowCount.left > 0) out.push(`the shadow log (${shadowCount.left} file(s) still there; ${again})`);
  if (shadowCount && shadowCount.late > 0) out.push(`the shadow log (${shadowCount.late} file(s) logged since the plan; ${again})`);
  // unreachable while each state above is named; kept so that a state added later still holds "left: 0" back
  if (out.length === 0) out.push('a state this run cannot vouch for (bring the receipt to a session)');
  return out;
}

function receiptLines({ uid, target, startedAt, endedAt, plan, deleted, leftBy, part, shadowDeleted, shadowCount, clean, stillHeld, checkpointPath, closePath, receiptPath }) {
  const out = [`player removal: RECEIPT`, `player      ${uid}`, `database    ${target}`, `started     ${startedAt}`, '', `${pad('store', 34)}${num('found')}${num('deleted', 9)}${num('left')}`];
  for (const s of plan.stores) out.push(`${pad(s.label, 34)}${num(s.found.length)}${num(deleted[s.key], 9)}${num(leftBy[s.key])}`);
  if (part.mode === 'searched') {
    out.push(`${pad('shadow log (research lines)', 34)}${num(part.shadow.research.length)}${num(shadowDeleted, 9)}${num(shadowCount.left + shadowCount.late)}`);
    out.push(`shadow days ${span(part.days)}${part.keepStores ? ' (not every day of the player\'s activity: the stores were kept)' : ''}`);
    if (part.byHand) out.push(`            ${BY_HAND_LINE}`);
    if (part.shadow.game.length) out.push(`            the player's ${part.shadow.game.length} file(s) from the game on these days: kept, not part of this removal`);
  } else if (part.mode === 'none-ran') {
    out.push(NONE_RAN_LINE);
  } else {
    out.push(`${pad('shadow log', 34)}  not searched${part.mode === 'skipped' ? ' (--no-shadow)' : ' (no days)'}`);
    if (part.activityDays.length) out.push(`shadow days ${span(part.activityDays)} (the player's activity)`);
  }
  out.push('', LEDGER_LINE);
  if (checkpointPath) out.push('', `checkpoint  ${checkpointPath} (keep this folder: the same command run again reads the player's days from it)`);
  if (closePath) out.push(`closed      ${closePath} (this removal is closed on this machine: a later run finds 0 and names this file)`);
  out.push('', `ended       ${endedAt}`);
  out.push(clean ? 'left: 0' : `left: ${stillHeld.join('; ')}.`);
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
  const targetProblem = deps.targetProblem ? deps.targetProblem() : null;
  if (targetProblem) {
    print(`REFUSED  ${targetProblem}. Nothing was read.`);
    return EXIT.REFUSED;
  }
  // this machine's checkpoints and closes of earlier runs, oldest first, only this uid's by name, each checked whole
  // before the database is read
  const records = [];
  const badCheckpoints = [];
  for (const r of await deps.readCheckpoints(uid)) {
    const why = checkpointProblemOf(r.body, uid);
    if (why) badCheckpoints.push(`REFUSED  ${r.path}: a file named as this player's checkpoint or close that ${why}. Nothing was read from the database. Bring this line to a session.`);
    else records.push({ ...r.body, path: r.path });
  }
  if (badCheckpoints.length) {
    for (const line of badCheckpoints) print(line);
    return EXIT.REFUSED;
  }
  // only the checkpoints kept since the last close date this run (refuter K)
  const lastClose = records.findLastIndex((r) => r.kind === CLOSE_KIND);
  const closed = lastClose >= 0 ? { path: records[lastClose].path, at: records[lastClose].at } : null;
  const checkpoints = records.slice(lastClose + 1).filter((r) => r.kind === CHECKPOINT_KIND).map((r) => ({ path: r.path, window: r.window, noneRan: r.noneRan }));
  const db = await deps.getDb();
  const startedAt = now();
  const plan = await planFirestore(db, uid);
  const part = await shadowPartOf(parsed, plan, uid, deps, checkpoints, closed);
  const mode = parsed.go ? 'go' : 'plan';
  const manifestPath = deps.writeRecord(`${mode}-manifest`, manifestOf({ uid, at: startedAt, mode, target: deps.target, plan, part, checkpoints }));
  for (const line of planLines({ uid, at: startedAt, mode, target: deps.target, plan, part, manifestPath })) print(line);
  const refusals = refusalLines({ plan, part });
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
  // before the first delete: the window this run read (or that no step of theirs had run), kept on this machine, so that
  // the same command run again after a crash, a late write or a late line still dates the shadow log (refuter N). A
  // write that fails stops the run here, with nothing deleted
  const checkpoint = checkpointOf({ uid, at: startedAt, part });
  const checkpointPath = checkpoint ? deps.writeRecord(checkpointRecordOf(uid), checkpoint) : null;
  if (deps.progress) deps.progress.deleting = true;
  // the shadow log first: the sessions and the events, deleted last, are what date it; and the stores go only when
  // this run searched every one of the player's days
  const shadowDeleted = part.mode === 'searched' ? await deleteShadowFiles(part.shadow.research) : 0;
  const storesKept = part.keepStores;
  const opts = deps.batchSize ? { batchSize: deps.batchSize } : {};
  const deleted = Object.fromEntries(plan.stores.map((s) => [s.key, 0]));
  let anchorKept = false;
  if (!storesKept) {
    // every store but the anchor; then, only if the rest counts 0 again and the shadow log counts clean, the anchor
    Object.assign(deleted, await deleteFound(db, storesOf(plan, (key) => !ANCHOR.includes(key)), opts));
    const mid = countsOf(await planFirestore(db, uid));
    const midShadow = part.mode === 'searched' ? await recountShadow(await deps.getBucket(), uid, part.shadow) : null;
    // an anchor is kept only where the plan found one: a run on days given by hand has none to keep
    const anchored = plan.stores.some((s) => ANCHOR.includes(s.key) && s.found.length > 0);
    anchorKept = anchored && (Object.entries(mid).some(([key, n]) => n > 0 && !ANCHOR.includes(key)) || (midShadow !== null && midShadow.left + midShadow.late > 0));
    if (!anchorKept) Object.assign(deleted, await deleteFound(db, storesOf(plan, (key) => ANCHOR.includes(key)), opts));
  }
  const leftBy = countsOf(await planFirestore(db, uid));
  const shadowCount = part.mode === 'searched' ? await recountShadow(await deps.getBucket(), uid, part.shadow) : null;
  const endedAt = now();
  // "left: 0" has one gate: cleanOf (review T-1); the words only say what a run that is not clean holds back
  const clean = cleanOf({ part, leftBy, shadowCount });
  const stillHeld = clean ? [] : stillHeldOf({ plan, leftBy, part, shadowCount, anchorKept });
  const receipt = {
    kind: 'player-removal-receipt', uid, target: deps.target, startedAt, endedAt,
    rows: plan.stores.map((s) => ({ store: s.label, found: s.found.length, deleted: deleted[s.key], left: leftBy[s.key] })),
    activity: plan.window,
    shadow: {
      mode: part.mode, activityFrom: part.windowFrom, days: span(part.days), activityDays: span(part.activityDays), covers: part.covers, byHand: part.byHand,
      found: part.shadow?.research.length ?? 0, deleted: shadowDeleted, left: shadowCount?.left ?? 0, late: shadowCount?.late ?? 0,
      gameKept: part.shadow?.game.length ?? 0,
    },
    storesKept,
    anchorKept,
    checkpoint: checkpointPath,
    left: clean ? 0 : stillHeld,
  };
  const receiptPath = deps.writeRecord('receipt', receipt);
  // a clean run closes the removal on this machine before it says "left: 0", so that no checkpoint kept before the close
  // dates a later run (refuter K). A close that cannot be written fails the run; the same command run again closes it
  const closePath = clean ? deps.writeRecord(closeRecordOf(uid), { kind: CLOSE_KIND, uid, at: endedAt, receipt: receiptPath }) : null;
  print('');
  for (const line of receiptLines({ uid, target: deps.target, startedAt, endedAt, plan, deleted, leftBy, part, shadowDeleted, shadowCount, clean, stillHeld, checkpointPath, closePath, receiptPath })) print(line);
  return clean ? EXIT.DONE : EXIT.LEFT;
}

/** Write one of the run's local files (JSON) under OUT_DIR; answers its path from the repo root. */
function writeLocalRecord(kind, body, at = new Date()) {
  const stamp = at.toISOString().replace(/[:.]/g, '-');
  const rel = `${OUT_DIR}/${stamp}-${kind}.json`;
  mkdirSync(path.join(ROOT, OUT_DIR), { recursive: true });
  // whole or not at all (refuter K: K-3): written to a file whose name no reader matches (it ends .tmp), flushed to the
  // disk, then renamed into place
  const file = path.join(ROOT, rel);
  const fd = openSync(`${file}.tmp`, 'w');
  try {
    writeSync(fd, `${JSON.stringify(body, null, 2)}\n`);
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
  renameSync(`${file}.tmp`, file);
  return rel;
}

/** This uid's checkpoints in this machine's OUT_DIR: where writeLocalRecord keeps them. */
function readLocalCheckpoints(uid) {
  return readCheckpointsIn(path.join(ROOT, OUT_DIR), OUT_DIR, uid);
}

export async function runCli(argv, {
  getDb, getBucket, loadEnv = async () => {}, targetProblem = null, target = 'the database handed in',
  now = () => new Date().toISOString(), print = (s) => console.log(s), writeRecord = writeLocalRecord,
  readCheckpoints = readLocalCheckpoints, batchSize = null,
} = {}) {
  // the checkpoints are read where the records are written: both this machine's folder, or both handed in, never one
  // of each (a test that hands in its writer must never read the real folder)
  if (typeof writeRecord !== 'function' || typeof readCheckpoints !== 'function' || (writeRecord === writeLocalRecord) !== (readCheckpoints === readLocalCheckpoints)) {
    print('FAILED: writeRecord and readCheckpoints are handed in together, or neither is. Nothing was read.');
    return EXIT.FAILED;
  }
  let parsed;
  try { parsed = parseArgs(argv); } catch (err) {
    print(`FAILED: ${err.message}`);
    print('');
    print(USAGE);
    return EXIT.FAILED;
  }
  if (parsed.help) { print(USAGE); return EXIT.DONE; }
  const progress = { deleting: false };
  try {
    return await runCommand(parsed, { getDb, getBucket, loadEnv, targetProblem, target, now, print, writeRecord, readCheckpoints, batchSize, progress });
  } catch (err) {
    print(`FAILED: ${errorLineOf(err)}`);
    print(progress.deleting
      ? 'Some documents or files may already be deleted. Run the same command again, on this machine: it reads the checkpoint this run kept, plans afresh and finishes the job. If it fails the same way twice, stop and bring this line to a session.'
      : 'Nothing was deleted. If it fails the same way twice, stop and bring this line to a session.');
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

/** The shadow log's bucket, opened here only: its credential read by name, never printed. */
async function productionBucket() {
  const credentials = shadowCredentialsOf(process.env.GCS_CREDENTIALS);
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
  runCli(process.argv.slice(2), {
    getDb: productionDb, getBucket: productionBucket, loadEnv: loadProductionEnv,
    targetProblem: () => emulatorProblemOf(process.env),
    target: 'the live project .env.local names (FIREBASE_PROJECT_ID; not printed)',
  }).then((code) => { process.exitCode = code; });
}
