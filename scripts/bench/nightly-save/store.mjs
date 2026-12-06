// scripts/bench/nightly-save/store.mjs
//
// The bench's nightly save: THE BENCH FOLDER. It lives outside the repo and outside any worktree (worktrees get
// deleted): `--out`, else FT_BENCH_DIR, else C:\Users\fashr\ft-bench, and a folder inside any git working tree is
// refused. Night files are written once and never changed (an exclusive create; an existing file is never touched).
// One run at a time (a lock holding its process id; a dead process's lock is cleared and said). No Firestore, no model.

import { spawnSync } from 'node:child_process';
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { hashHolds } from './night.mjs';

export const DEFAULT_BENCH_DIR = 'C:/Users/fashr/ft-bench';
export const LOCK_NAME = 'nightly-save.lock';
const DATE_DIR = /^\d{4}-\d{2}-\d{2}$/;

/** Is `dir` (or, when it does not exist yet, its nearest existing parent) inside a git working tree? Fails closed. */
export function insideGitTree(dir, git = (args) => spawnSync('git', args, { encoding: 'utf8' })) {
  let probe = path.resolve(dir);
  while (!existsSync(probe) && path.dirname(probe) !== probe) probe = path.dirname(probe);
  const r = git(['-C', probe, 'rev-parse', '--is-inside-work-tree']);
  if (r.error) return { inside: true, why: 'git could not be run, so the folder could not be checked' };
  return { inside: r.status === 0 && String(r.stdout).trim() === 'true', why: 'inside a git working tree' };
}

export function benchDirOf({ out = null, envDir = null, git } = {}) {
  const dir = path.resolve(out || envDir || DEFAULT_BENCH_DIR);
  const t = insideGitTree(dir, git);
  if (t.inside) throw new Error(`refused: the bench folder ${dir} is ${t.why}`);
  return dir;
}

const pidAlive = (pid) => {
  try { process.kill(pid, 0); return true; } catch (err) { return err?.code === 'EPERM'; }
};

/** Take the lock, or say who holds it. A lock whose process is gone is cleared once, and said. */
export function takeLock(dir, { pid = process.pid, nowIso = new Date().toISOString(), alive = pidAlive } = {}) {
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, LOCK_NAME);
  let cleared = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const fd = openSync(file, 'wx');
      writeFileSync(fd, JSON.stringify({ pid, startedAt: nowIso }));
      closeSync(fd);
      return { ok: true, cleared, release: () => { try { unlinkSync(file); } catch { /* already gone */ } } };
    } catch (err) {
      if (err?.code !== 'EEXIST') throw err;
      let holder = null;
      try { holder = JSON.parse(readFileSync(file, 'utf8')); } catch { holder = null; }
      if (attempt === 0 && Number.isInteger(holder?.pid) && !alive(holder.pid)) {
        unlinkSync(file);
        cleared = holder;
        continue;
      }
      return { ok: false, holder };
    }
  }
  return { ok: false, holder: null };
}

export const nightDir = (dir, night) => path.join(dir, 'nights', night);
export const inputsFile = (dir, night) => path.join(nightDir(dir, night), 'inputs.json');
export const outcomeFile = (dir, night) => path.join(nightDir(dir, night), 'outcome.json');

/** Every night with a saved inputs.json, oldest first. */
export function savedNights(dir) {
  const root = path.join(dir, 'nights');
  if (!existsSync(root)) return [];
  return readdirSync(root).filter((d) => DATE_DIR.test(d) && existsSync(path.join(root, d, 'inputs.json'))).sort();
}

/** Write a night file once. False (and nothing written) when it exists. */
export function writeOnce(file, value) {
  mkdirSync(path.dirname(file), { recursive: true });
  try {
    writeFileSync(file, `${JSON.stringify(value, null, 1)}\n`, { flag: 'wx' });
    return true;
  } catch (err) {
    if (err?.code === 'EEXIST') return false;
    throw err;
  }
}

export const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));

/** --verify: every saved file's hash, re-computed. */
export function verifyAll(dir) {
  const out = [];
  for (const night of savedNights(dir)) {
    for (const file of [inputsFile(dir, night), outcomeFile(dir, night)]) {
      if (!existsSync(file)) continue;
      let ok = false;
      try { ok = hashHolds(readJson(file)); } catch { ok = false; }
      out.push({ file: path.relative(dir, file).split(path.sep).join('/'), ok });
    }
  }
  return out;
}

export const writeLatest = (dir, text) => writeFileSync(path.join(dir, 'LATEST.md'), text, 'utf8');

/**
 * Another experiment plainly fetching: a live node process (not this one) whose command line runs a script under
 * scripts\experiments\. Read from the Windows process list. Lock files are not used: a killed run's would skip forever.
 * A test run of an experiment (vitest, or a .test/.spec file) fetches nothing and does not count (founder, 5 Dec 2026).
 */
const EXPERIMENT = /scripts[\\/]+experiments[\\/]+/i;
const TEST_RUN = /[\\/]vitest[\\/]|\.(?:test|spec)\.[cm]?[jt]sx?(?=$|[\s"'])/i;
export function liveExperiments({ pid = process.pid, list = windowsNodeProcesses } = {}) {
  const procs = list();
  if (procs === null) return { known: false, running: [] };
  return { known: true, running: procs.filter((p) => p.pid !== pid && EXPERIMENT.test(p.commandLine) && !TEST_RUN.test(p.commandLine)) };
}

function windowsNodeProcesses() {
  if (process.platform !== 'win32') return null;
  const cmd = 'Get-CimInstance Win32_Process -Filter "Name=\'node.exe\'" | ForEach-Object { "$($_.ProcessId)`t$($_.CommandLine)" }';
  const r = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', cmd], { encoding: 'utf8', timeout: 60_000 });
  if (r.error || r.status !== 0) return null;
  return String(r.stdout).split(/\r?\n/).filter(Boolean).map((line) => {
    const tab = line.indexOf('\t');
    return { pid: Number(line.slice(0, tab)), commandLine: line.slice(tab + 1) };
  });
}
