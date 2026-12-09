// scripts/experiments/agent-evals/e2-research-exam/runtime.mjs
//
// E2 — THE WINDOW, THE LOCKS AND THE TWO KEYS (prompt §7).
//
//   THE WINDOW  checked before every investigation (and, as a backstop, before every send): closed 3:00 to 5:15 pm
//               Central on a trading day (the book's close), 7:20 to 7:50 pm Central (the bench's nightly save, which
//               uses Exa) and 9:50 to 10:20 pm Central (its later save). An investigation starts only when the window is
//               open now and still open WINDOW_LOOKAHEAD_MS later. Trading days: api/_utils/marketSchedule.js, as the
//               desk-choice fixtures read them.
//   THE LOCKS   any `*.lock` under any worktree's `scripts/output` (the main checkout's included) other than this run's
//               own stops the run before it sends; a live `nightly-save.lock` in the bench folder (FT_BENCH_DIR, else
//               C:\Users\fashr\ft-bench) is waited for. This run writes its own `requests.lock` while it sends.
//   THE KEYS    CLAUDE_API_KEY and EXA_API_KEY, read from the main checkout's .env.local into this process only and
//               confirmed by name. No other line of the file is read into the environment; no Firestore credential is
//               read.

import { readdirSync, readFileSync, existsSync, openSync, writeFileSync, closeSync, unlinkSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { getSessionForDate } from '../../../../api/_utils/marketSchedule.js';
import { CLOSED_SPANS, WINDOW_LOOKAHEAD_MS } from './definitions.mjs';

export const MAIN_ROOT = 'C:/Users/fashr/portfolio-duel';
export const DEFAULT_BENCH_DIR = 'C:/Users/fashr/ft-bench';
export const BENCH_LOCK = 'nightly-save.lock';
export const OWN_LOCK = 'requests.lock';
export const KEY_NAMES = Object.freeze(['CLAUDE_API_KEY', 'EXA_API_KEY']);

// ── the window ──────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Is the window open at `at`? `{ open, why }` — `why` names the span that closes it. */
export function windowAt(at = new Date()) {
  const part = (tz, opts) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, ...opts }).format(at);
  const etDate = part('America/New_York', { year: 'numeric', month: '2-digit', day: '2-digit' });
  const [h, m] = part('America/Chicago', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).split(':').map(Number);
  const day = getSessionForDate(etDate);
  if (!day) return { open: false, why: `no market calendar row for ${etDate}` };
  const minutes = h * 60 + m;
  for (const span of CLOSED_SPANS) {
    if (span.tradingDaysOnly && day.isTradingDay !== true) continue;
    if (minutes >= span.from && minutes < span.to) return { open: false, why: span.why };
  }
  return { open: true, why: null };
}

/** May an investigation start at `at`: the window open now and still open WINDOW_LOOKAHEAD_MS later (checked each minute between)? */
export function investigationWindow(at = new Date()) {
  for (let t = 0; t <= WINDOW_LOOKAHEAD_MS; t += 60_000) {
    const w = windowAt(new Date(at.getTime() + t));
    if (!w.open) return { open: false, why: t === 0 ? w.why : `${w.why}, within ${Math.round(t / 60_000)} minutes` };
  }
  return { open: true, why: null };
}

// ── the locks ───────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Every worktree's scripts/output, the main checkout's first. */
export function outputParents(root = MAIN_ROOT) {
  const wt = `${root}/.claude/worktrees`;
  let names = [];
  try { names = readdirSync(wt).sort(); } catch { names = []; }
  return [`${root}/scripts/output`, ...names.map((w) => `${wt}/${w}/scripts/output`)];
}

/** Any `*.lock` under the output folders but this run's own folder (depth 7; request-body folders skipped). */
export function otherLocks(ownDir, parents = outputParents()) {
  const hits = [];
  const own = ownDir ? path.resolve(ownDir) : null;
  const insideOwn = (p) => {
    if (!own) return false;
    const rel = path.relative(own, path.resolve(p));
    return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
  };
  const walk = (dir, depth) => {
    if (depth > 7) return;
    let entries;
    try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (!['node_modules', 'bars', 'raw', 'requests', 'records'].includes(e.name)) walk(p, depth + 1);
      } else if (e.name.endsWith('.lock') && !insideOwn(p)) hits.push(p.replace(/\\/g, '/'));
    }
  };
  for (const parent of parents) walk(parent, 0);
  return hits;
}

const pidAlive = (pid) => {
  try { process.kill(pid, 0); return true; } catch (err) { return err?.code === 'EPERM'; }
};
export const benchDirOf = (env = process.env) => path.resolve(env.FT_BENCH_DIR || DEFAULT_BENCH_DIR);

/** The bench's lock, read: `{ live, holder }` — live when the file exists and its process is alive (the bench's own rule). */
export function benchLock(dir = benchDirOf(), alive = pidAlive) {
  const file = path.join(dir, BENCH_LOCK);
  if (!existsSync(file)) return { live: false, holder: null, file };
  let holder = null;
  try { holder = JSON.parse(readFileSync(file, 'utf8')); } catch { holder = null; }
  const live = Number.isInteger(holder?.pid) ? alive(holder.pid) : true; // an unreadable lock is treated as live
  return { live, holder, file };
}

/** Take this run's own lock (exclusive create); throws when it is already there. */
export function takeOwnLock(dir, { run, pid = process.pid, nowIso = new Date().toISOString() } = {}) {
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, OWN_LOCK);
  const fd = openSync(file, 'wx');
  writeFileSync(fd, JSON.stringify({ pid, startedAt: nowIso, run }));
  closeSync(fd);
  return { file, release: () => { try { unlinkSync(file); } catch { /* already gone */ } } };
}

// ── the run's numbers ───────────────────────────────────────────────────────────────────────────────────────────────────

/** A number from the environment, or the default; anything else (`5usd`, `x`, a negative) throws: a cap is never off. */
export function envNumber(v, d, name = 'a number') {
  if (v === undefined || v === '') return d;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) throw new Error(`E2: ${name} must be a finite number of at least 0`);
  return n;
}

// ── the keys ────────────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Read KEY_NAMES from an env file's text into `target`, and nothing else. Returns `{ name: 'present' | 'missing' }` —
 * never a value, never a slice of one.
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
export const envFileOf = (root = MAIN_ROOT) => `${root}/.env.local`;

/**
 * The Anthropic SDK reads these at construction (client.js: the host, a second credential sent as a Bearer header, the
 * log level). Production sets none of them; a shell may (this machine's Claude Code sessions set ANTHROPIC_BASE_URL).
 */
export const SDK_ENV = Object.freeze(['ANTHROPIC_BASE_URL', 'ANTHROPIC_AUTH_TOKEN', 'ANTHROPIC_API_KEY', 'ANTHROPIC_LOG']);

/**
 * The real run's environment, before its first call: the SDK's own variables and any inherited copy of the two keys
 * cleared, the Firestore variables cleared, then the two keys read from the env file's text. Names only, never values.
 */
export function prepareRealEnv(text, target = process.env) {
  const scrubbed = [...SDK_ENV, ...KEY_NAMES].filter((k) => k in target);
  for (const k of scrubbed) delete target[k];
  const cleared = clearFirestoreEnv(target);
  const keyStatus = loadKeys(text, target);
  return { keyStatus, scrubbed, cleared };
}

/** The names (never the values) of environment variables that would reach Firestore; the run clears them for itself. */
export const FIRESTORE_ENV = /^(GOOGLE_APPLICATION_CREDENTIALS|FIREBASE_[A-Z0-9_]*|GCLOUD_[A-Z0-9_]*|GOOGLE_CLOUD_[A-Z0-9_]*)$/;
export function clearFirestoreEnv(target = process.env) {
  const cleared = Object.keys(target).filter((k) => FIRESTORE_ENV.test(k));
  for (const k of cleared) delete target[k];
  return cleared;
}
