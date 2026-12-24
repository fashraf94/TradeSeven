// scripts/experiments/offered-directions-run/runtime.mjs
//
// Offered directions (pilot build S2), the run stop — THE PROCESS: its environment before the first call (every database
// and SDK setting cleared, the two keys read by name), and where its pages are written (outside the repository).
//
// THE KEYS. A real run reads two names, CLAUDE_API_KEY and EXA_API_KEY, from the main checkout's .env.local, into this
// process only. This file answers "present" or "missing" for each name and nothing else: never a value, never a slice
// of one, never a length. A dry run reads no file and clears both names, so no key is in the process at all.

import path from 'node:path';

export const MAIN_ROOT = 'C:/Users/fashr/portfolio-duel';
export const DEFAULT_OUT_PARENT = 'C:/Users/fashr/pd-measurements/offered-directions/runs';
export const KEY_NAMES = Object.freeze(['CLAUDE_API_KEY', 'EXA_API_KEY']);
/** Where a real run reads the two keys from. */
export const envFileOf = (root = MAIN_ROOT) => `${root}/.env.local`;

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
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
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
 * The run's environment, before anything is imported that could read it: the SDK's own settings, any inherited copy of
 * the two keys, every database setting and every proxy setting cleared. Then, for a real run only, the two keys read
 * from `text`. Names only come back.
 * @param {string|null} text  the env file's text for a real run; null for a dry run
 */
export function prepareEnv(text, target = process.env) {
  const cleared = Object.keys(target).filter((k) => SDK_ENV.includes(k) || KEY_NAMES.includes(k) || DATABASE_ENV.test(k) || PROXY_ENV.test(k)).sort();
  for (const k of cleared) delete target[k];
  const keys = text === null ? Object.fromEntries(KEY_NAMES.map((n) => [n, 'not read (dry run)'])) : loadKeys(text, target);
  return { cleared, keys };
}

const norm = (p) => path.resolve(p).replace(/\\/g, '/').toLowerCase();
const inside = (dir, parent) => norm(dir) === norm(parent) || norm(dir).startsWith(`${norm(parent)}/`);

/**
 * The run's folder: `name` under `parent`. Refused when it is inside the repository this file runs from, or inside the
 * main checkout: the print holds company names and the model's own lines, and is never committed.
 */
export function outDirOf({ name, parent = DEFAULT_OUT_PARENT, repoRoot, mainRoot = MAIN_ROOT }) {
  if (typeof name !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,60}$/.test(name)) throw new Error('offered run: OD_OUT must name the run\'s folder (letters, digits, dot, dash, underscore)');
  const dir = path.resolve(parent, name);
  for (const repo of [repoRoot, mainRoot]) {
    if (repo && inside(dir, repo)) throw new Error('offered run: the run\'s folder must be outside the repository');
  }
  return dir.replace(/\\/g, '/');
}

/** A setting read as a number of at least 0, or `d` when it is not set. */
export function envNumber(v, d, name) {
  if (v === undefined || v === '') return d;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) throw new Error(`offered run: ${name} must be a number of at least 0`);
  return n;
}
