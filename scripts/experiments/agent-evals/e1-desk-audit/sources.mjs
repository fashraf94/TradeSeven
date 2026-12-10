// scripts/experiments/agent-evals/e1-desk-audit/sources.mjs
//
// E1, the desk audit (experiment prompt of 6 Dec 2026) — THE NIGHTS (prompt §2). Read-only on every file it opens.
//
//   THE TWO STAGE-1 RUNS. Stage 1 of the first measurement (`base-cards-first-measurement/run-20261203`, 119 nights,
//   15 Jun to 2 Dec 2026) and of the v0.2 run (`base-cards-v0-2-candidates/run-20261205-retry`, 100 nights, 2 Jan to
//   27 May 2026). Each is found by walking the main checkout's `scripts/output` and every worktree's: exactly one folder
//   must hold `<experiment>/<run>/stage1/nights.json`, or the run stops. The folders are read in place and never written.
//
//   ELIGIBLE. A night with a stage-1 record and at least ELIGIBLE_AFTER (11) sessions of saved daily bars after it. A
//   session is a date of the run's saved SPY series (the market symbol every stage-1 night was read against).
//
//   THE PICK. For a stretch's n eligible nights in date order, index floor(i × n / 20) for i = 0..19. Fewer than
//   MIN_ELIGIBLE (30) eligible nights in a stretch stops the run.

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';

export const MAIN_ROOT = 'C:/Users/fashr/portfolio-duel';
export const SPY = 'SPY';
export const ELIGIBLE_AFTER = 11;
export const PER_STRETCH = 20;
export const MIN_ELIGIBLE = 30;

/** The two stretches, earlier first. `id` is the label every table uses. */
export const STRETCHES = Object.freeze([
  Object.freeze({ id: 'jan-may', experiment: 'base-cards-v0-2-candidates', run: 'run-20261205-retry', label: 'Jan to May 2026 (v0.2 run)' }),
  Object.freeze({ id: 'jun-nov', experiment: 'base-cards-first-measurement', run: 'run-20261203', label: 'Jun to Nov 2026 (first measurement)' }),
]);

/** Every `scripts/output` the search walks: the main checkout's, then each worktree's. */
export function outputParents(root = MAIN_ROOT) {
  const wt = `${root}/.claude/worktrees`;
  let names = [];
  try { names = readdirSync(wt).sort(); } catch { names = []; }
  return [`${root}/scripts/output`, ...names.map((w) => `${wt}/${w}/scripts/output`)];
}

/** The one run folder holding `<experiment>/<run>/stage1/nights.json`; throws on none or several. */
export function findRunFolder({ experiment, run }, parents = outputParents()) {
  const hits = parents.map((p) => path.join(p, experiment, run)).filter((d) => existsSync(path.join(d, 'stage1', 'nights.json')));
  if (hits.length !== 1) throw new Error(`findRunFolder: ${experiment}/${run} found ${hits.length} times (${hits.join(', ') || 'nowhere'})`);
  return hits[0];
}

export const sha256OfBytes = (buf) => createHash('sha256').update(buf).digest('hex');

/** A run folder, read: stage 1's nights (with the file's SHA-256) and a reader of its saved daily payloads. */
export function loadRun(dir) {
  const bytes = readFileSync(path.join(dir, 'stage1', 'nights.json'));
  const nights = JSON.parse(bytes.toString('utf8'));
  if (!Array.isArray(nights)) throw new Error(`loadRun: ${dir} stage1/nights.json is not a list`);
  const cache = new Map();
  const barFile = (sym) => path.join(dir, 'daily', 'bars', `${sym}.json`);
  const payloadOf = (sym) => {
    if (!cache.has(sym)) {
      const f = barFile(sym);
      cache.set(sym, existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')).payload : null);
    }
    return cache.get(sym);
  };
  const barsSha256Of = (sym) => (existsSync(barFile(sym)) ? sha256OfBytes(readFileSync(barFile(sym))) : null);
  return { dir, nights, nightsSha256: sha256OfBytes(bytes), payloadOf, barsSha256Of };
}

/** The saved sessions strictly after `night`, oldest first (the dates of the market symbol's saved payload). */
export function sessionsAfter(spyPayload, night) {
  return [...new Set((Array.isArray(spyPayload) ? spyPayload : []).map((r) => r?.date).filter((d) => typeof d === 'string' && d > night))].sort();
}

/** The eligible nights of one run, oldest first. */
export function eligibleNights(stage1Nights, spyPayload, need = ELIGIBLE_AFTER) {
  return stage1Nights.map((r) => r.night).filter((n) => typeof n === 'string' && sessionsAfter(spyPayload, n).length >= need).sort();
}

/** Prompt §2: index floor(i × n / k) for i = 0..k−1 over the eligible nights in date order. */
export function pickEvenly(eligible, k = PER_STRETCH) {
  const n = eligible.length;
  return Array.from({ length: k }, (_, i) => eligible[Math.floor((i * n) / k)]);
}

/**
 * Both stretches: each run found, loaded, its eligible nights counted and its 20 picked. Throws (the run stops) when a
 * stretch has fewer than MIN_ELIGIBLE eligible nights.
 */
export function pickAll(parents = outputParents()) {
  const out = [];
  for (const s of STRETCHES) {
    const dir = findRunFolder(s, parents);
    const run = loadRun(dir);
    const eligible = eligibleNights(run.nights, run.payloadOf(SPY));
    if (eligible.length < MIN_ELIGIBLE) throw new Error(`pickAll: ${s.id} has ${eligible.length} eligible nights, under ${MIN_ELIGIBLE}`);
    out.push({ stretch: s, run, eligible, picked: pickEvenly(eligible) });
  }
  return out;
}

/** The committed nights file's body: the 40 dates by stretch, and the SHA-256 of each stage-1 file they came from. */
export function nightsFileOf(picks) {
  return {
    note: 'E1 desk audit: the 40 nights (prompt §2), committed before any model call.',
    stretches: picks.map(({ stretch, run, eligible, picked }) => ({
      id: stretch.id, experiment: stretch.experiment, run: stretch.run, stage1Sha256: run.nightsSha256,
      stage1Nights: run.nights.length, eligible: eligible.length, firstEligible: eligible[0], lastEligible: eligible.at(-1), nights: picked,
    })),
  };
}
