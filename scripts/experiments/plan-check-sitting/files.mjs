// scripts/experiments/plan-check-sitting/files.mjs
//
// Beta task 3.2, session 3: WHERE THE SITTING MAY READ AND WRITE, and the one variable it reads. Small pure functions;
// run.mjs and dry-run.mjs do the file work with them.
//
//   - The cases file must be OUTSIDE the repository, and so must the folder of the exam owner's print. "The
//     repository" is this checkout and, when this checkout is a worktree, the main checkout it belongs to (which holds
//     every worktree). Nothing of the pack is copied into either.
//   - The print's folder must be empty or not there yet: a second sitting never writes over the first one's print.
//   - One variable is read, by name, from the keys file's text: CLAUDE_API_KEY. No other line of that file enters the
//     process. Its value is never printed, logged or written.

import path from 'node:path';

/** The one variable the paid sitting reads. */
export const KEY_NAME = 'CLAUDE_API_KEY';
/**
 * Variables this process must not carry into a sitting: the model SDK's own (a shell may set its host or a second
 * credential: this machine's sessions do), a database's, a vendor's, a search's. Removed by name before anything is
 * imported; never read. Matched without case: Windows reads a variable's name that way.
 */
export const SCRUBBED = /^(ANTHROPIC_[A-Z0-9_]*|CLAUDE_API_KEY|GOOGLE_APPLICATION_CREDENTIALS|FIREBASE_[A-Z0-9_]*|GCLOUD_[A-Z0-9_]*|GOOGLE_CLOUD_[A-Z0-9_]*|EODHD[A-Z0-9_]*|EXA_[A-Z0-9_]*|ELEVENLABS_[A-Z0-9_]*|CRON_SECRET)$/i;

/** Remove every scrubbed variable from `env`. Answers their names, never a value. */
export function scrubEnv(env) {
  const names = Object.keys(env).filter((k) => SCRUBBED.test(k)).sort();
  for (const k of names) delete env[k];
  return names;
}

/** What a key is made of: letters, digits, `-` and `_`. A value with anything else in it was not read right. */
const KEY_SHAPE = /^[A-Za-z0-9_-]+$/;

/**
 * The key, from the keys file's text: the lines that set KEY_NAME, and nothing else of the file. Read the way such a
 * file is written: `export ` in front is allowed; a value in single, double or back quotes is what is between them
 * (a comment may follow); a value with no quotes ends at a `#` and is trimmed. A value this cannot read with
 * certainty is refused, so the first paid call is never made with a key that holds a quote, a space or a comment.
 * Answers the value for the caller to put in its own environment; `present` and `why` are all that is ever printed.
 * @returns {{ present: boolean, value: string|null, why: null|'absent'|'unreadable'|'set_twice' }}
 */
export function keyOf(text) {
  const values = [];
  const unreadable = { present: false, value: null, why: 'unreadable' };
  for (const line of String(text).split(/\r?\n/)) {
    const m = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=(.*)$/.exec(line);
    if (!m || m[1] !== KEY_NAME) continue;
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

/**
 * Is `target` the folder `root` or anything under it? Both absolute. (Windows compares without case.) A folder whose
 * own name starts with two dots (`<root>/..print`) is under it; only a path that climbs out (`..` or `../x`) is not.
 */
export function insideOf(root, target) {
  const rel = path.relative(path.resolve(root), path.resolve(target));
  return rel === '' || (!/^\.\.(?:[\\/]|$)/.test(rel) && !path.isAbsolute(rel));
}

/**
 * The repository's folders, from this checkout's root and the text of its `.git` (null when `.git` is a folder: this
 * is the main checkout). A worktree's `.git` is a file, `gitdir: <main>/.git/worktrees/<name>`: the main checkout is
 * the folder that holds that `.git`. A `gitdir` written as a relative path is read from the checkout, as git reads it.
 */
export function repoRootsOf(checkoutRoot, gitFileText) {
  const roots = [path.resolve(checkoutRoot)];
  const m = /^gitdir:\s*(.+?)\s*$/m.exec(String(gitFileText ?? ''));
  if (m) {
    const gitDir = m[1].replace(/\\/g, '/');
    const at = gitDir.lastIndexOf('/.git/');
    if (at > 0) roots.push(path.resolve(checkoutRoot, gitDir.slice(0, at)));
  }
  return [...new Set(roots)];
}

/** Null when `target` is outside every repository folder, else the folder it is in. */
export const repoHolding = (roots, target) => roots.find((r) => insideOf(r, target)) ?? null;

/**
 * The run's arguments. `<cases file>` is the first word that is not an option. Options: `--print <folder>`,
 * `--keys <file>`, `--founder-said-go`, `--facts`.
 * @returns {{ ok: true, cases: string|null, print: string|null, keys: string|null, go: boolean, facts: boolean } | { ok: false, why: string }}
 */
export function argsOf(argv) {
  const out = { ok: true, cases: null, print: null, keys: null, go: false, facts: false };
  for (let k = 0; k < argv.length; k += 1) {
    const a = argv[k];
    if (a === '--founder-said-go') out.go = true;
    else if (a === '--facts') out.facts = true;
    else if (a === '--print' || a === '--keys') {
      const v = argv[k + 1];
      if (typeof v !== 'string' || v.startsWith('--')) return { ok: false, why: `${a} needs a path` };
      out[a.slice(2)] = v;
      k += 1;
    } else if (a.startsWith('--')) return { ok: false, why: `an option this run does not know: ${a}` };
    else if (out.cases === null) out.cases = a;
    else return { ok: false, why: 'more than one cases file was named' };
  }
  return out;
}

/** A day as the audits folder names its pages, in US Central: `20261224`. */
export const centralDayOf = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms)).replace(/-/g, '');
/** The committed counts page's place in a checkout, named by the day the sitting started (US Central). */
export const countsPagePathOf = (checkoutRoot, startedMs) => path.join(checkoutRoot, 'docs', 'audits', `${centralDayOf(startedMs)}_PLAN_CHECK_GATE_B_SITTING_COUNTS.md`);
