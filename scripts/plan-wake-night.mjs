#!/usr/bin/env node
// scripts/plan-wake-night.mjs
//
// Beta task 3.1, session 2 — ONE NIGHT'S SUMMARY of "what wakes research". READ-ONLY, run by the founder by hand once the
// job is switched on: it reads the night's document (ideaWakeNights/{night}) and the newest one's, writes nothing, makes
// no vendor request and never reads the vendor key. It prints the night's state and why, how many plans were woken and
// for what, how many were not and why, the earnings read, what this night changed, and what to look at.
//
// Usage:
//   node scripts/plan-wake-night.mjs                  the latest night a run would decide
//   node scripts/plan-wake-night.mjs YYYY-MM-DD       that night
// Exit codes: 0 done; 1 a failure it could not report; 2 bad arguments; 3 no document for the night; 4 no database.

import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { latestNightOf, nightRefusalOf, runLeftFor } from '../api/_utils/planWakes/model.js';
import { readNight } from '../api/_utils/planWakes/store.js';

export const EXIT = Object.freeze({ OK: 0, FAILED: 1, BAD_ARGS: 2, NO_NIGHT: 3, NO_DB: 4 });

const n = (x) => (typeof x === 'number' ? x.toLocaleString('en-US') : '?');
const sum = (obj) => Object.values(obj ?? {}).reduce((a, b) => a + (typeof b === 'number' ? b : 0), 0);
const parts = (obj) => {
  const list = Object.entries(obj ?? {}).filter(([, v]) => v > 0).map(([k, v]) => `${k} ${n(v)}`);
  return list.length > 0 ? list.join(', ') : 'none';
};
/** A stored time in US Central, as "Dec 16, 5:45 AM Central". */
export function centralOf(iso) {
  const at = Date.parse(iso);
  if (!Number.isFinite(at)) return '?';
  return `${new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(at)} Central`;
}

/** The night's document as printed lines (pure), read at `nowMs`. */
export function linesOf(doc, nowMs) {
  const p = doc.plans ?? {};
  const e = doc.earnings ?? {};
  const c = doc.changes ?? {};
  const look = [
    ...(doc.state === 'complete' ? [] : [`the night is not finished (${(doc.partialWhy ?? []).join(', ')}): ${runLeftFor(doc.night, nowMs) ? 'the next scheduled run finishes it' : 'no run is left for it; the next night reads the last five sessions again and catches up'}`]),
    ...(e.state === 'complete' ? [] : [`the earnings read is ${e.state}: a report was not guessed; check dates were still woken`]),
    ...(sum(doc.notApplied) > 0 ? [`plans whose wakes were not written: ${parts(doc.notApplied)}`] : []),
    ...(sum(doc.wakesUnreadable) > 0 ? [`stored wakes that cannot be used: ${parts(doc.wakesUnreadable)} (their ids are in the job's log)`] : []),
    ...(sum(p.notJudged) > 0 ? [`plans that cannot be judged: ${parts(p.notJudged)}`] : []),
    ...(p.unreadable > 0 ? [`plans that cannot be read: ${n(p.unreadable)}`] : []),
    ...(p.wakesOfPlansNotRead > 0 ? [`plans with a wake whose own document is gone or cannot be read: ${n(p.wakesOfPlansNotRead)}`] : []),
    ...(sum(doc.requestsUnused) > 0 ? [`open requests that could not be decided (no plan of that player's, or a damaged wake): ${parts(doc.requestsUnused)}`] : []),
    ...(doc.requestsUnreadable > 0 ? [`requests that cannot be read: ${n(doc.requestsUnreadable)}`] : []),
    ...(doc.missed?.count > 0 ? [`nights no run decided before this one: ${n(doc.missed.count)} (${doc.missed.nights.join(', ')})`] : []),
  ];
  return [
    `what wakes research: the night of ${doc.night}, ${doc.state}`,
    `runs        ${n(doc.runs)}; first ${centralOf(doc.createdAt)}, last ${centralOf(doc.updatedAt)}; rules ${doc.ruleVersion}`,
    `plans       read ${n(p.read)}: woken ${n(p.woken)}, not due ${n(p.notWoken?.not_due)}, owner not admitted ${n(p.notWoken?.not_admitted)}, ended ${n(p.ended)}, not judged ${n(sum(p.notJudged))}`,
    `woken by    ${parts(doc.wokenBy)} (a plan with two reasons counts under each)`,
    `earnings    ${e.state}: symbols read ${n(e.counts?.read)}, failed ${n(e.counts?.failed)}, unknown ${n(e.counts?.unknown)}; vendor requests ${n(doc.vendorRequests)}; not woken for a report: ${parts(e.suppressed)}`,
    `changed     (by the runs that recorded the night) wakes made ${n(sum(c.created))} (${parts(c.created)}), opened ${n(c.opened)}, reinstated ${n(c.reinstated)}, withdrawn ${parts(c.withdrawn)}; requests answered ${n(c.requests?.woken)}, closed with their plan ${n(c.requests?.closedPlanEnded)}, waiting ${n(doc.requestsWaiting)}`,
    ...(look.length > 0 ? look.map((l) => `LOOK AT     ${l}`) : ['LOOK AT     nothing']),
  ];
}

/** The summary. Every dependency is injected, so the vitest rows run it with doubles; nothing here runs on import. */
export async function runNight({ argv, loadEnv, getDb, print, now }) {
  const asked = argv[0];
  if (argv.length > 1 || (asked !== undefined && nightRefusalOf(asked) !== null)) {
    print('plan-wake-night: give one market session as YYYY-MM-DD, or nothing for the latest night');
    return EXIT.BAD_ARGS;
  }
  const latest = asked === undefined ? latestNightOf(now().getTime()) : { ok: true, night: asked };
  if (!latest.ok) { print('plan-wake-night: the calendar names no completed session for today'); return EXIT.BAD_ARGS; }
  await loadEnv();
  let db;
  try {
    db = await getDb();
  } catch {
    print('plan-wake-night: no database (the Firebase settings are not set)');
    return EXIT.NO_DB;
  }
  const { stored } = await readNight(db, latest.night);
  if (!stored) { print(`plan-wake-night: no run has decided the night of ${latest.night}`); return EXIT.NO_NIGHT; }
  for (const line of linesOf(stored, now().getTime())) print(line);
  return EXIT.OK;
}

/** Is this module the entry point? The full resolved paths, compared (Windows writes a drive letter either way). */
function isDirectRun(moduleUrl, argv1) {
  const norm = (q) => path.resolve(q).replace(/\\/g, '/').replace(/^[a-z]:/, (d) => d.toUpperCase());
  return typeof argv1 === 'string' && argv1.length > 0 && norm(fileURLToPath(moduleUrl)) === norm(argv1);
}

if (isDirectRun(import.meta.url, process.argv[1])) {
  runNight({
    argv: process.argv.slice(2),
    loadEnv: async () => { await import('./loadLocalEnv.js'); },
    getDb: async () => {
      const { requireFirebaseCreds } = await import('./loadLocalEnv.js');
      requireFirebaseCreds();
      const { getFirebaseAdmin } = await import('../api/_utils/firebaseAdmin.js');
      return getFirebaseAdmin();
    },
    print: (line) => process.stdout.write(`${line}\n`),
    now: () => new Date(),
  }).then((code) => { process.exitCode = code; }, () => { process.stdout.write('plan-wake-night: failed\n'); process.exitCode = EXIT.FAILED; });
}
