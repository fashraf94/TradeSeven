// scripts/connections/runtime.mjs
//
// Connections, first build: THE RUN'S PROCESS. Its settings before the first call (every database, proxy and SDK setting
// cleared, the three keys read by name), where its pages are written (outside the repository), what the earlier real
// runs spent (read from their saved ledgers, so one cap covers them all), and the lock that lets only one run be
// alive at a time. The method is the offered directions' run stop's; the code is this folder's own.
//
// THE KEYS. A real run reads three names, CLAUDE_API_KEY, EXA_API_KEY and EODHD_API_KEY, from the main folder's
// .env.local, into this process only. This file answers "present" or "missing" for each name and nothing else: never a
// value, never a part of one, never a length. A dry run reads no file and clears the three names, so no key is in the
// process at all. Every text the run writes to a file first has any key's value taken out of it, and so has every line
// the process prints while a run is under way. The price vendor's web address carries the key, so that address is taken
// out whole, wherever it stands.

import { closeSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, realpathSync, unlinkSync, writeSync } from 'node:fs';
import path from 'node:path';
import { format } from 'node:util';

export const MAIN_ROOT = 'C:/Users/fashr/portfolio-duel';
/** The one folder every run's folder is made under: the earlier real runs' spend is read from here. */
export const OUT_PARENT = 'C:/Users/fashr/pd-connections';
export const KEY_NAMES = Object.freeze(['CLAUDE_API_KEY', 'EXA_API_KEY', 'EODHD_API_KEY']);
/** Where a real run reads the three keys from. */
export const envFileOf = (root = MAIN_ROOT) => `${root}/.env.local`;
/** The run's saved ledger, in its folder. */
export const LEDGER_FILE = 'ledger.json';

/** The model SDK reads these when its client is built (the host, a second credential, the log level). The app sets none. */
export const SDK_ENV = Object.freeze(['ANTHROPIC_BASE_URL', 'ANTHROPIC_AUTH_TOKEN', 'ANTHROPIC_API_KEY', 'ANTHROPIC_LOG']);
/** The names of settings that would reach a live database. */
export const DATABASE_ENV = /^(GOOGLE_APPLICATION_CREDENTIALS|FIREBASE_[A-Z0-9_]*|FIRESTORE_[A-Z0-9_]*|GCLOUD_[A-Z0-9_]*|GOOGLE_CLOUD_[A-Z0-9_]*)$/;
/** Settings that would send requests through another host. */
export const PROXY_ENV = /^(HTTPS?_PROXY|ALL_PROXY|NODE_EXTRA_CA_CERTS)$/i;

/**
 * Read `names` from an env file's text into `target`, and nothing else.
 * @returns {{ [name: string]: 'present' | 'missing' }}
 */
export function loadKeys(text, target = process.env, names = KEY_NAMES) {
  const found = {};
  for (const line of String(text).split(/\r?\n/)) {
    const m = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/.exec(line);
    if (!m || !names.includes(m[1])) continue;
    let v = m[2].trim();
    // a value in quotes is what stands between them, and a comment may follow; a bare value ends where a comment begins,
    // and a line that holds a comment alone holds no value ("KEY=  # put it here" is a missing key)
    const quoted = /^(["'])(.*?)\1\s*(?:#.*)?$/.exec(v);
    v = quoted ? quoted[2] : v.replace(/(?:^|\s+)#.*$/, '').trim();
    if (v) found[m[1]] = v;
  }
  const status = {};
  for (const n of names) {
    if (found[n]) target[n] = found[n];
    status[n] = found[n] ? 'present' : 'missing';
  }
  return status;
}

/**
 * The run's settings, before any client is built: the SDK's own settings, any copy of the three keys the process was
 * started with, every database setting and every proxy setting cleared. Then, for a real run only, the three keys read
 * from `text`. Names only come back.
 * @param {string|null} text  the env file's text for a real run; null for a dry run
 */
export function prepareEnv(text, target = process.env) {
  const cleared = Object.keys(target).filter((k) => SDK_ENV.includes(k) || KEY_NAMES.includes(k) || DATABASE_ENV.test(k) || PROXY_ENV.test(k)).sort();
  for (const k of cleared) delete target[k];
  const keys = text === null ? Object.fromEntries(KEY_NAMES.map((n) => [n, 'not read (dry run)'])) : loadKeys(text, target);
  return { cleared, keys };
}

/** The price vendor's web address, whole: it carries the key. And the key's own setting in any other address. */
const VENDOR_ADDRESS = /https?:\/\/(?:[a-z0-9-]+\.)*eodhd\.com[^\s"'<>)\]]*/gi;
const TOKEN_SETTING = /(api[_-]?token=)[^&\s"'<>)\]]+/gi;
export const VENDOR_ADDRESS_WORDS = '(the price vendor\'s address, taken out)';

/**
 * `text` with every key's value taken out, its name left in its place, and the price vendor's address taken out whole.
 * The values are looked up only to be removed: nothing of one is returned, kept or measured. A value too short to be a
 * key (under 8 characters) is left alone, so a made-up setting cannot blank ordinary words.
 */
export function scrubKeys(text, source = process.env, names = KEY_NAMES) {
  let out = String(text);
  for (const n of names) {
    const v = source[n];
    if (typeof v === 'string' && v.length >= 8) out = out.split(v).join(`(${n}, taken out)`).split(encodeURIComponent(v)).join(`(${n}, taken out)`);
  }
  return out.replace(VENDOR_ADDRESS, VENDOR_ADDRESS_WORDS).replace(TOKEN_SETTING, '$1(taken out)');
}

/** A value with the keys' values taken out of every text in it: each string, at any depth, and each name of a field. Nothing else is changed. */
export function scrubDeep(value, source = process.env, names = KEY_NAMES) {
  if (typeof value === 'string') return scrubKeys(value, source, names);
  if (Array.isArray(value)) return value.map((v) => scrubDeep(v, source, names));
  if (value !== null && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [scrubKeys(k, source, names), scrubDeep(v, source, names)]));
  return value;
}

const CONSOLE_METHODS = Object.freeze(['log', 'info', 'warn', 'error', 'debug']);
/**
 * For as long as a run is under way, every line the process prints has any key's value taken out first: the search
 * client prints lines of its own, and an error's words can hold whatever a vendor sent back. Returns the function that
 * puts the console back as it was.
 */
export function scrubConsole(out = console, source = process.env) {
  const originals = CONSOLE_METHODS.map((method) => [method, out[method]]);
  for (const [method, original] of originals) out[method] = (...args) => original.call(out, scrubKeys(format(...args), source));
  return () => { for (const [method, original] of originals) out[method] = original; };
}

// ── the run's folder ────────────────────────────────────────────────────────────────────────────────────────────────────

const WINDOWS_PATH = /^[A-Za-z]:[\\/]/;
/** `p` (and what follows it) as an absolute path with forward slashes: by Windows' rules when it starts with a drive, by this machine's otherwise. */
const abs = (...parts) => (WINDOWS_PATH.test(parts[0]) ? path.win32.resolve(...parts) : path.resolve(...parts)).replace(/\\/g, '/');
const fold = (p) => abs(p).toLowerCase();
const inside = (dir, parent) => fold(dir) === fold(parent) || fold(dir).startsWith(`${fold(parent)}/`);
/** Where `p` really is once every link and junction on the way is followed: its nearest folder that exists, resolved, and the rest as written. */
function realOf(p) {
  let head = path.resolve(p);
  const rest = [];
  while (!existsSync(head)) {
    const up = path.dirname(head);
    if (up === head) return path.resolve(p);
    rest.unshift(path.basename(head));
    head = up;
  }
  return path.join(realpathSync.native(head), ...rest);
}

/** The folder of the repository `p` is in, or null: the nearest folder at or above where `p` really is that holds a `.git`. */
function repositoryOver(p) {
  let at = realOf(p);
  for (;;) {
    if (existsSync(path.join(at, '.git'))) return at;
    const up = path.dirname(at);
    if (up === at) return null;
    at = up;
  }
}

export const RUN_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,60}$/;

/**
 * The run's folder: `name` under `parent`. Refused when it is inside the repository this file runs from, inside the
 * main folder, or inside any other repository: the run's pages hold the price vendor's text and the market values,
 * which are never committed.
 */
export function outDirOf({ name, parent = OUT_PARENT, repoRoot, mainRoot = MAIN_ROOT }) {
  if (typeof name !== 'string' || !RUN_NAME.test(name)) throw new Error('connections run: CN_OUT must name the run\'s folder (letters, digits, dot, dash, underscore)');
  if (typeof parent !== 'string' || parent === '') throw new Error('connections run: the runs\' folder must be named');
  const dir = abs(parent, name);
  const opened = path.resolve(parent, name);
  for (const repo of [repoRoot, mainRoot]) {
    if (!repo) continue;
    if (inside(dir, repo) || inside(opened, path.resolve(repo)) || inside(realOf(opened), realOf(repo))) throw new Error('connections run: the run\'s folder must be outside the repository');
  }
  if (repositoryOver(opened) !== null) throw new Error('connections run: the run\'s folder must be outside the repository (a repository holds the folder it would be made in)');
  return dir;
}

/** Is `dir` directly under the one folder real runs are made under? */
export const underTheRunsFolder = (dir, parent = OUT_PARENT) => fold(path.posix.dirname(abs(dir))) === fold(parent);

// ── what the earlier real runs spent ────────────────────────────────────────────────────────────────────────────────────

const wholeMicros = (n) => Number.isSafeInteger(n) && n >= 0;

/**
 * The spend of every real run whose folder is under `parent`, from each one's saved ledger: what it spent, plus what it
 * had set aside for a call in flight when it last saved (a run that died mid-call may have been billed for it). A dry
 * run's ledger counts for nothing. A folder with no ledger this can read is named in `unreadable`: its spend is not
 * known, and a run must not start over it. So is a link or a junction. A plain file is no run (the lock is one).
 * @returns {{ spentMicros: number, runs: Array<{ name: string, mode: string, micros: number }>, unreadable: string[] }}
 */
export function earlierSpendOf(parent, { except = null } = {}) {
  const out = { spentMicros: 0, runs: [], unreadable: [] };
  if (!existsSync(parent)) return out;
  for (const entry of readdirSync(parent, { withFileTypes: true })) {
    if (entry.name === except) continue;
    if (entry.isSymbolicLink()) { out.unreadable.push(entry.name); continue; }
    if (!entry.isDirectory()) continue;
    let ledger = null;
    try { ledger = JSON.parse(readFileSync(path.join(parent, entry.name, LEDGER_FILE), 'utf8')); } catch { ledger = null; }
    const real = ledger?.mode === 'real';
    if (!ledger || (ledger.mode !== 'dry' && !real) || (real && !(wholeMicros(ledger.spentMicros) && wholeMicros(ledger.reservedMicros)))) {
      out.unreadable.push(entry.name);
      continue;
    }
    const micros = real ? ledger.spentMicros + ledger.reservedMicros : 0;
    out.spentMicros += micros;
    out.runs.push({ name: entry.name, mode: ledger.mode, micros });
  }
  out.runs.sort((a, b) => (a.name < b.name ? -1 : 1));
  out.unreadable.sort();
  return out;
}

// ── one run at a time ──────────────────────────────────────────────────────────────────────────────────────────────────

/** The lock's file, in the runs' folder. */
export const LOCK_FILE = 'run.lock';

/**
 * Take the runs' folder for one run, or throw. The earlier runs' spend is read once, when a run starts: two real runs
 * alive together would each count only its own spend from there, and could together pass the cap. So a run first
 * makes the lock's file, with the system's own "make it only if it is not there". Every run takes it, a dry run too:
 * the lock is then held by the same code in the dry run that is walked before every real one, and a dry run never
 * starts beside a real run. The run gives it back when it ends, however it ends. A run that is killed leaves its lock;
 * its spend is still counted from its own folder, so once that run is known to be dead the lock's file alone is
 * removed by hand.
 * @returns {() => void} gives the lock back (only if it is still this run's)
 */
export function takeRunLock(parent, name) {
  mkdirSync(parent, { recursive: true });
  const file = path.join(parent, LOCK_FILE);
  const mine = JSON.stringify({ name, pid: process.pid, at: new Date().toISOString() });
  let fd;
  try {
    fd = openSync(file, 'wx');
  } catch (err) {
    if (err?.code !== 'EEXIST') throw err;
    let holder = null;
    try { holder = JSON.parse(readFileSync(file, 'utf8')).name; } catch { holder = null; }
    const who = typeof holder === 'string' && RUN_NAME.test(holder) ? `the run "${holder}"` : 'a run whose name cannot be read';
    throw new Error(`connections run: ${who} holds the runs' folder, so nothing was sent. Two real runs alive together could pass the cap. If that run is still going, wait for it. If it was stopped, its spend is still counted from its own folder: remove the file ${LOCK_FILE} and nothing else (never a run's folder), then start again`);
  }
  try { writeSync(fd, mine); } finally { closeSync(fd); }
  return () => {
    let held = null;
    try { held = readFileSync(file, 'utf8'); } catch { held = null; }
    if (held === mine) unlinkSync(file);
  };
}
