#!/usr/bin/env node
// scripts/plan-check-night.mjs
//
// Beta task 3.2, session 2 — ONE NIGHT'S CHECKS on followed plans, counted. READ-ONLY, run by the founder by hand once
// the job is switched on: it reads the night's stored checks (ideaChecks, one query), the checks still running of any
// night (ideaChecks, one query) and the plans whose wakes are still open (ideaWakes, the wake reader's own query),
// writes nothing, makes no vendor request, no model call, and never reads a key. It prints: checks by result, how many
// paid nothing, the paid steps and their cost (of every stored check, applied or not), the gaps by reason, checks that
// had items and no line, full "unread" lists, headlines with no publication, move wakes closed without a check of
// their own, woken plans not reached or held behind an earlier night's unfinished check, and what to look at.
//
// IT PRINTS NO PLAYER, no plan, no stock, no line a player reads, no headline and no model's words: counts, codes the
// code itself wrote, and dollar amounts (api/_utils/planChecks/night.js).
//
// Usage:
//   node scripts/plan-check-night.mjs                  the latest night a run would check
//   node scripts/plan-check-night.mjs YYYY-MM-DD       that night
// Exit codes: 0 done; 1 a failure it could not report; 2 bad arguments; 4 no database.

import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { latestNightOf, nightRefusalOf } from '../api/_utils/planWakes/model.js';
import { readWokenPlans } from '../api/_utils/planWakes/reader.js';
import { checkLinesOf, checkRunLeftFor, nightChecksOf } from '../api/_utils/planChecks/night.js';
import { readNightChecks, readUnfinishedChecks } from '../api/_utils/planChecks/reader.js';

export const EXIT = Object.freeze({ OK: 0, FAILED: 1, BAD_ARGS: 2, NO_DB: 4 });

/** The summary. Every dependency is injected, so the vitest rows run it with doubles; nothing here runs on import. */
export async function runCheckNight({ argv, loadEnv, getDb, print, now }) {
  const asked = argv[0];
  if (argv.length > 1 || (asked !== undefined && nightRefusalOf(asked) !== null)) {
    print('plan-check-night: give one market session as YYYY-MM-DD, or nothing for the latest night');
    return EXIT.BAD_ARGS;
  }
  const nowMs = now().getTime();
  const latest = asked === undefined ? latestNightOf(nowMs) : { ok: true, night: asked };
  if (!latest.ok) { print('plan-check-night: the calendar names no completed session for today'); return EXIT.BAD_ARGS; }
  await loadEnv();
  let db;
  try {
    db = await getDb();
  } catch {
    print('plan-check-night: no database (the Firebase settings are not set)');
    return EXIT.NO_DB;
  }
  const checks = await readNightChecks(db, { night: latest.night });
  // the plans still woken: not read is said in the summary, never guessed
  let woken = null;
  try { woken = await readWokenPlans(db, { night: latest.night }); } catch { woken = null; }
  // the checks still running, of any night: not read is said too
  let unfinished = null;
  try { unfinished = await readUnfinishedChecks(db); } catch { unfinished = null; }
  const summary = nightChecksOf({ night: latest.night, checks, woken, unfinished, nowMs });
  for (const line of checkLinesOf(summary, { runLeft: checkRunLeftFor(latest.night, nowMs) })) print(line);
  return EXIT.OK;
}

/** Is this module the entry point? The full resolved paths, compared (Windows writes a drive letter either way). */
function isDirectRun(moduleUrl, argv1) {
  const norm = (q) => path.resolve(q).replace(/\\/g, '/').replace(/^[a-z]:/, (d) => d.toUpperCase());
  return typeof argv1 === 'string' && argv1.length > 0 && norm(fileURLToPath(moduleUrl)) === norm(argv1);
}

if (isDirectRun(import.meta.url, process.argv[1])) {
  runCheckNight({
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
  }).then((code) => { process.exitCode = code; }, () => { process.stdout.write('plan-check-night: failed\n'); process.exitCode = EXIT.FAILED; });
}
