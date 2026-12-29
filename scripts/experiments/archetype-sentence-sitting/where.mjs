// scripts/experiments/archetype-sentence-sitting/where.mjs
//
// Beta task 6.1, session 2: WHERE THE RUNNER MAY READ AND WRITE, the two keys it reads by name, and its arguments.
//
//   - A pack, the snapshot, a print's folder and an audit page are OUTSIDE the repository, every link followed. "The
//     repository" is this checkout and, when it is a worktree, the main checkout it belongs to (the plan check runner's
//     own rule, scripts/experiments/plan-check-sitting/files.mjs, imported as it is).
//   - Two variables are read, by name, from the keys file's text: the sentence model's and the judge's. No other line
//     of that file enters the process. A value is never printed, logged or written.
//   - The arguments are a closed list. A word this file does not know is refused.

import { createHash } from 'node:crypto';
import { closeSync, existsSync, openSync, readFileSync, readSync, realpathSync, statSync, unlinkSync } from 'node:fs';
import path from 'node:path';
import { insideOf, repoHolding, repoRootsOf, scrubEnv } from '../plan-check-sitting/files.mjs';

/** The two variables a paid run reads: the sentence model's (the form's own adapter reads it from the process) and the judge's. */
export const KEY_NAMES = Object.freeze({ sentence: 'CLAUDE_API_KEY', judge: 'OPENROUTER_API_KEY' });

/** Remove every variable a model, a database or a vendor could read, the judge's own included. Answers the names, never a value. */
export function scrubbedOf(env) {
  const names = scrubEnv(env);
  for (const k of Object.keys(env)) if (/^OPENROUTER_[A-Z0-9_]*$/i.test(k)) { delete env[k]; names.push(k); }
  return names.sort();
}

const KEY_SHAPE = /^[A-Za-z0-9_-]+$/;
/**
 * One key, from the keys file's text: the lines that set `name`, and nothing else of the file. Read as the plan check's
 * runner reads its key (files.mjs keyOf, which knows one name only): `export ` in front is allowed; a value in quotes is
 * what is between them, and a comment may follow; a value with no quotes ends at a `#`. A value this cannot read with
 * certainty is refused, so no paid call is made with a key that holds a quote, a space or a comment.
 * @returns {{ present: boolean, value: string|null, why: null|'absent'|'unreadable'|'set_twice' }}
 */
export function keyOf(text, name) {
  const values = [];
  const unreadable = { present: false, value: null, why: 'unreadable' };
  for (const line of String(text).split(/\r?\n/)) {
    const m = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=(.*)$/.exec(line);
    if (!m || m[1] !== name) continue;
    let v = m[2].trim();
    const quote = ['"', '\'', '`'].find((q) => v.startsWith(q)) ?? null;
    if (quote !== null) {
      const end = v.indexOf(quote, 1);
      const after = end < 0 ? null : v.slice(end + 1).trim();
      if (after === null || (after !== '' && !after.startsWith('#'))) return unreadable;
      v = v.slice(1, end);
    } else if (v.includes('#')) v = v.slice(0, v.indexOf('#')).trim();
    if (v === '') continue; // a line that sets nothing
    if (!KEY_SHAPE.test(v)) return unreadable;
    values.push(v);
  }
  if (values.length === 0) return { present: false, value: null, why: 'absent' };
  if (new Set(values).size > 1) return { present: false, value: null, why: 'set_twice' };
  return { present: true, value: values[0], why: null };
}

const KEY_REFUSALS = Object.freeze({
  absent: (name) => `${name} is not in the keys file`,
  unreadable: (name) => `the line that sets ${name} is not in a form this runner reads with certainty. A key is letters, digits, "-" and "_"; quotes around it and a comment after it are allowed`,
  set_twice: (name) => `${name} is set twice in the keys file, to two different values`,
});
/** The line of the keys file that sets one variable: can it be read, and if not, why. Only `ok` and `why` are ever printed. */
export function keyLineOf(keysPath, name) {
  let text = null;
  try { text = readFileSync(keysPath, 'utf8'); } catch { return { ok: false, why: 'the keys file could not be read', value: null }; }
  const key = keyOf(text, name);
  return key.present ? { ok: true, why: null, value: key.value } : { ok: false, why: KEY_REFUSALS[key.why](name), value: null };
}

/** An error by its name and its code, never its words: they can hold a path, or a piece of a text that was being read. */
export const nameOf = (err) => `${typeof err?.name === 'string' && /^[A-Za-z]{1,40}$/.test(err.name) ? err.name : 'Error'}${typeof err?.code === 'string' && /^[A-Z0-9_]{1,30}$/.test(err.code) ? ` ${err.code}` : ''}`;

/** A path with every link in its existing part followed, so a folder linked into the repository is seen as inside it. */
export function realOf(p) {
  let at = path.resolve(p);
  const tail = [];
  while (!existsSync(at) && path.dirname(at) !== at) { tail.unshift(path.basename(at)); at = path.dirname(at); }
  return path.join(realpathSync.native(at), ...tail);
}

/** Is `target` in a worktree of this repository that is kept outside the main checkout? Found by the nearest `.git` at or above it. */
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
export const inRepository = (roots, target) => repoHolding(roots, target) !== null || inOwnWorktree(roots, target);

/** The repository's folders for a checkout, every link followed: this checkout and the main checkout it belongs to. */
export function rootsOf(checkout) {
  let gitFileText = null;
  try { gitFileText = readFileSync(path.join(checkout, '.git'), 'utf8'); } catch { gitFileText = null; } // a folder: this is the main checkout
  return repoRootsOf(checkout, gitFileText).map(realOf);
}

const pause = (ms) => { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); };
/**
 * One write, tried again a moment later when it fails: a file another program holds for a moment is let go. Throws the
 * last failure. `giveUp(err)` names a failure no second try can mend (a file that is already there).
 */
export function writing(what, { tries = 4, waitMs = 250, giveUp = () => false } = {}) {
  for (let k = 1; ; k += 1) {
    try { return what(); } catch (err) {
      if (k >= tries || giveUp(err)) throw err;
      pause(waitMs);
    }
  }
}
/** Is a process of this machine still there? Signal 0 asks, and sends nothing to it. */
export function isAliveOf(pid) {
  try { process.kill(pid, 0); return true; } catch (err) { return err?.code === 'EPERM'; }
}
/** A path on another machine (`\\server\share\...`): the runner's "inside the repository" cannot be told for one, so none is taken. */
export const isNetworkPath = (p) => /^[\\/]{2}/.test(String(p));
/** Write one small file into a folder and take it away again: the folder can be written. */
export function writeTest(dir, write, retry) {
  const file = path.join(dir, `.runner-write-test-${process.pid}`);
  writing(() => write(file, 'a write test of the sentence exam\'s runner; safe to delete\n'), retry);
  writing(() => unlinkSync(file), retry);
}

/** A file's size and SHA-256, read piece by piece: nothing of it is parsed and nothing of it is kept. */
export function sizeAndHashOf(file) {
  const hash = createHash('sha256');
  const piece = Buffer.allocUnsafe(1 << 20);
  const fd = openSync(file, 'r');
  let bytes = 0;
  try {
    for (;;) {
      const got = readSync(fd, piece, 0, piece.length, null);
      if (got === 0) break;
      hash.update(piece.subarray(0, got));
      bytes += got;
    }
  } finally { closeSync(fd); }
  return { bytes, sha256: hash.digest('hex') };
}

const SHA1 = /^[0-9a-f]{40}$/;
/**
 * The commit a checkout stands on, read from its `.git` with no program run: the 40 characters, or null when they cannot
 * be read. It says nothing of changes that are not committed: the hash of the sentence folder's files covers those.
 */
export function commitOf(checkout) {
  try {
    const dotGit = path.join(checkout, '.git');
    let gitDir = dotGit;
    if (statSync(dotGit).isFile()) {
      const m = /^gitdir:\s*(.+?)\s*$/m.exec(readFileSync(dotGit, 'utf8'));
      if (!m) return null;
      gitDir = path.resolve(checkout, m[1]);
    }
    const head = readFileSync(path.join(gitDir, 'HEAD'), 'utf8').trim();
    if (SHA1.test(head)) return head;
    const ref = /^ref:\s*(refs\/[A-Za-z0-9._/-]+)$/.exec(head)?.[1] ?? null;
    if (ref === null || ref.includes('..')) return null;
    let common = gitDir;
    try { common = path.resolve(gitDir, readFileSync(path.join(gitDir, 'commondir'), 'utf8').trim()); } catch { common = gitDir; }
    for (const dir of [gitDir, common]) {
      try { const v = readFileSync(path.join(dir, ref), 'utf8').trim(); if (SHA1.test(v)) return v; } catch { /* not a loose ref here */ }
    }
    const line = readFileSync(path.join(common, 'packed-refs'), 'utf8').split(/\r?\n/).find((l) => l.endsWith(` ${ref}`));
    return line !== undefined && SHA1.test(line.slice(0, 40)) ? line.slice(0, 40) : null;
  } catch { return null; }
}

/**
 * The SHA-256 of one file's text with every line ending written as a line feed: the same for a checkout on Windows and
 * one on Linux, and the SHA-256 of the file as git holds it. Throws when the file is not there.
 */
export const textHashOf = (file) => createHash('sha256').update(readFileSync(file, 'utf8').replace(/\r\n/g, '\n'), 'utf8').digest('hex');

/** One hash of a folder's named files, in the list's order: each file's name and its textHashOf, a line each. Throws when a file is not there. */
export function folderHashOf(dir, files) {
  const all = createHash('sha256');
  for (const name of files) all.update(`${name}\n${textHashOf(path.join(dir, name))}\n`, 'utf8');
  return all.digest('hex');
}

export const MODES = Object.freeze(['facts', 'check-pack', 'practice', 'sitting', 'finish']);
const TAKES_A_PATH = Object.freeze(['--print', '--keys', '--snapshot']);
const TAKES_A_WORD = Object.freeze(['--founder-said-go', '--round']);
/**
 * The run's arguments. The first word is the mode. A sitting, a finishing and check-pack take one more word that is no
 * option: the pack's file. Options: `--print <folder>`, `--snapshot <file>`, `--keys <file>`, `--round <1, 2 or 3>`, and
 * `--founder-said-go <value>`. The go is a typed value, never a bare flag and never a default.
 * @returns {{ ok: true, mode: string, file: string|null, print: string|null, snapshot: string|null, keys: string|null, round: number|null, go: string|null } | { ok: false, why: string }}
 */
export function argsOf(argv) {
  const out = { ok: true, mode: null, file: null, print: null, snapshot: null, keys: null, round: null, go: null };
  const no = (why) => ({ ok: false, why });
  for (let k = 0; k < argv.length; k += 1) {
    const a = argv[k];
    if (typeof a !== 'string') return no('an argument that is no text');
    if (TAKES_A_PATH.includes(a) || TAKES_A_WORD.includes(a)) {
      const v = argv[k + 1];
      if (typeof v !== 'string' || v.startsWith('--') || v === '') return no(a === '--founder-said-go' ? '--founder-said-go needs its typed value: the one thing this command spends' : `${a} needs a value`);
      const key = a === '--founder-said-go' ? 'go' : a.slice(2);
      if (out[key] !== null) return no(`${a} was given twice`);
      if (a === '--round') {
        if (!/^[1-9]$/.test(v)) return no('--round needs a round\'s number');
        out.round = Number(v);
      } else out[key] = v;
      k += 1;
    } else if (a.startsWith('--')) return no(`an option this runner does not know: ${a.split('=')[0]}`); // its name only: a value typed after "=" is never printed
    else if (out.mode === null) {
      if (!MODES.includes(a)) return no(`the first word is the mode, one of: ${MODES.join(', ')}`);
      out.mode = a;
    } else if (out.file === null) out.file = a;
    else return no('more than one file was named');
  }
  if (out.mode === null) return no(`the first word is the mode, one of: ${MODES.join(', ')}`);
  const takesFile = ['check-pack', 'sitting', 'finish'].includes(out.mode);
  if (takesFile && out.file === null) return no('the pack\'s file is needed: its full path');
  if (!takesFile && out.file !== null) return no(`${out.mode} takes no file as a bare word`);
  const allowed = { facts: [], 'check-pack': [], practice: ['print', 'snapshot', 'keys', 'round', 'go'], sitting: ['print', 'keys', 'go'], finish: ['print', 'keys', 'go'] }[out.mode];
  for (const key of ['print', 'snapshot', 'keys', 'round', 'go']) if (out[key] !== null && !allowed.includes(key)) return no(`${out.mode} takes no --${key === 'go' ? 'founder-said-go' : key}`);
  return out;
}

export { centralDayOf, insideOf } from '../plan-check-sitting/files.mjs';
