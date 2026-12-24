#!/usr/bin/env node
// scripts/setup-scan-night.mjs
//
// Beta task 5.2, session 3 — THE COUNT LINE OF THE SETUP SCAN. READ-ONLY, run by the founder by hand the morning after the
// job is switched on, and whenever a night looks late: it reads each family's series (setupScanState) and one night's
// summary (setupScanNights), writes nothing and makes no request but those reads. It names no stock. It prints the database
// project's id first; then a stuck night before anything else; then the night's counts and what to look at.
//
// THE FAMILIES ARE READ APART (session 5, rule 9): when a family's own documents cannot be read, that is said in its place,
// by the error's name and numeric code and never its message, and each other family is still read and has its own lines. Each document
// is read apart too: a series that was read is said, and a stuck night with it, whatever its two summaries do. The error is
// this hand-run read's own (the credentials, the network, the database, from this machine): the job's log knows nothing of it.
//
// Usage:
//   node scripts/setup-scan-night.mjs                  each family's latest finished night
//   node scripts/setup-scan-night.mjs YYYY-MM-DD       that night
// Exit codes: 0 done; 1 a failure: one it could not report, or a document of a family that could not be read (said in its
// place); 2 bad arguments; 3 no night is finished or was found waiting yet, or no summary for the night asked for; 4 no
// database.

import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { FAMILIES } from '../api/_utils/setupScan/families.js';
import { readNight, readSeries } from '../api/_utils/setupScan/reader.js';
import { STUCK_MORNINGS } from '../api/_utils/setupScan/series.js';
import { storeOf } from '../api/_utils/setupScan/store.js';

export const EXIT = Object.freeze({ OK: 0, FAILED: 1, BAD_ARGS: 2, NO_NIGHT: 3, NO_DB: 4 });

const n = (x) => (typeof x === 'number' ? x.toLocaleString('en-US') : '?');
/** Counts by name, but for the total; "none" when all are zero. */
const parts = (obj) => {
  const list = Object.entries(obj ?? {}).filter(([k, v]) => k !== 'total' && v > 0).map(([k, v]) => `${k} ${n(v)}`);
  return list.length > 0 ? list.join(', ') : 'none';
};
const seconds = (ms) => (typeof ms === 'number' ? `${n(Math.round(ms / 1000))} s` : '?');
/** A stored time in US Central, as "Dec 22, 5:36 AM Central". */
export function centralOf(iso) {
  const at = Date.parse(iso);
  if (!Number.isFinite(at)) return '?';
  return `${new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(at)} Central`;
}

/** What a waiting night waits for, in words. */
function waitsInWords(w) {
  const named = (list, what) => (list?.length > 0 ? [`${what} of ${n(list.length)} night${list.length === 1 ? '' : 's'} (${list.slice(0, 3).join(', ')}${list.length > 3 ? ', …' : ''})`] : []);
  return [...named(w?.nightsNotComplete, 'the prices'), ...named(w?.splitAnswersMissing, 'the split answers'), ...(w?.facts ? ['its own risk facts'] : [])].join('; ') || '?';
}
/** A read's error as it is kept, and as it is said: its name and its numeric code, never its message. */
const errorOf = (err) => ({ name: String(err?.name ?? 'Error').slice(0, 40), code: Number.isInteger(err?.code) ? err.code : null });
const saidOf = (e) => `${e.name}${e.code === null ? '' : `, code ${e.code}`}`;
const AGAIN = 'Run this again: the name and code are those of the read that failed from this machine';
const waited = (series, summary, unread = null) => `the night of ${series.waiting.night} was first found waiting ${centralOf(series.waiting.since)} and last ${centralOf(series.updatedAt)}, on ${n(series.waiting.mornings)} morning${series.waiting.mornings === 1 ? '' : 's'}, for ${unread ? `a reason that COULD NOT BE READ (${saidOf(unread)})` : waitsInWords(summary?.waitingFor)}`;
const isStuck = (series) => series?.waiting?.mornings >= STUCK_MORNINGS;

/** The line of a stuck series, or none (pure). `waiting`: the waiting night's summary; `unread`: the error of its read, when it could not be read. */
export function stuckLinesOf(family, series, waiting, unread = null) {
  return isStuck(series) ? [`STUCK       ${family}: ${waited(series, waiting, unread)}. The repair is the nightly prices' own backfill; once repaired, the next scheduled run goes on by itself. The job never skips a night`] : [];
}

/**
 * One family's lines (pure). `night`: the summary asked for; `latest`: the latest session whose prices are due, or null.
 * `waitingUnread`, `nightUnread`: the error of a summary's read when it could not be read (`nightUnread` with its `night`).
 */
export function linesOf({ family, series, waiting, night, latest, waitingUnread = null, nightUnread = null }) {
  const head = [
    `series      ${family}: from ${series.floor}; last finished night ${series.lastFinished ?? 'none'}${series.lastFinished ? ` (${centralOf(series.lastFinishedAt)})` : ''}; last changed ${centralOf(series.updatedAt)}`,
    ...(series.waiting && !isStuck(series) ? [`waiting     ${waited(series, waiting, waitingUnread)}`] : []),
  ];
  const behind = latest !== null && (series.lastFinished === null || series.lastFinished < latest) ? [`nights are due and not finished, through ${latest}: the next scheduled run begins with ${series.waiting ? series.waiting.night : series.lastFinished ? `the night after ${series.lastFinished}` : series.floor}. If this line says the same tomorrow, the job's log says why`] : [];
  if (nightUnread) return [...head, `night       ${nightUnread.night}: ITS SUMMARY COULD NOT BE READ (${saidOf(nightUnread)}). The series above was read; this night's counts are not known here. ${AGAIN}`, ...behind.map((l) => `LOOK AT     ${l}`)];
  if (!night || night.status !== 'finished') {
    const why = night ? [`night       ${night.night}: not finished; last found waiting ${centralOf(night.at)}`] : [];
    return [...head, ...why, ...(behind.length > 0 ? behind : ['no finished night to count']).map((l) => `LOOK AT     ${l}`)];
  }
  const already = Object.values(night.alreadyHeld ?? {}).reduce((a, b) => a + b, 0);
  const look = [
    ...behind,
    ...(Object.keys(night.refusedByReason ?? {}).length > 0 ? [`cases the plan refused: ${parts(night.refusedByReason)}`] : []),
    ...(night.notHanded > 0 ? [`stocks with something unfinished that were not handed in: ${n(night.notHanded)}`] : []),
    ...(already > 0 ? [`second writes that were refused (another run was writing): ${parts(night.alreadyHeld)}`] : []),
    ...(night.entriesNearStop > 0 ? [`entries within half a percent of their stop: ${n(night.entriesNearStop)}`] : []),
  ];
  return [
    ...head,
    `night       ${night.night}: finished ${centralOf(night.at)}, ${night.reconstruction ? 'later than its first morning' : 'on its first morning'}; reading ${seconds(night.took?.readMs)}, planning ${seconds(night.took?.planMs)}, writing ${seconds(night.took?.writeMs)}`,
    `rows        ${n(night.rows.total)} of ${n(night.stocks.handed)} stocks handed in (${n(night.stocks.leftTheList)} left the list): setup ${n(night.rows.setup)}, nothing yet ${n(night.rows.nothing_yet)}, could not be judged ${n(night.rows.not_judged)}`,
    `setups      ${parts(night.setupsByPattern)}`,
    `not judged  ${parts(night.notJudgedByReason)}`,
    `cases       made ${n(night.casesMade)}; fill checks ${n(night.fillChecks.total)} (${parts(night.fillChecks)}); endings ${n(night.endings.total)} (${parts(night.endings)})`,
    `rules       ${night.versions?.version}, ${night.versions?.ruleSet?.setupVersion}, ${night.versions?.levelsRule}, list ${night.versions?.listVersion}`,
    ...(look.length > 0 ? look.map((l) => `LOOK AT     ${l}`) : ['LOOK AT     nothing']),
  ];
}

/** The count line. Every dependency is injected, so the vitest rows run it with doubles; nothing here runs on import. */
export async function runCount({ argv, loadEnv, env, getDb, print, now, families = FAMILIES }) {
  const asked = argv[0];
  if (argv.length > 1 || (asked !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(asked))) {
    print('setup-scan-night: give one market session as YYYY-MM-DD, or nothing for the latest finished night');
    return EXIT.BAD_ARGS;
  }
  await loadEnv();
  const projectId = env().FIREBASE_PROJECT_ID;
  print(`project     ${typeof projectId === 'string' && projectId ? projectId : '(not set)'}`);
  let db;
  try {
    db = await getDb();
  } catch {
    print('setup-scan-night: no database (the Firebase settings are not set)');
    return EXIT.NO_DB;
  }
  const latest = storeOf(db).latestNight(now());
  const found = [];
  for (const { family } of families) {
    // each document is read apart: a series that was read is said, and a stuck night with it, whatever its summaries do
    let series;
    try {
      series = await readSeries(db, family);
    } catch (err) {
      // this family's series could not be read: it is said in its place, and the others are still read
      found.push({ family, unread: errorOf(err) });
      continue;
    }
    const nightOf = async (night) => { try { return [await readNight(db, family, night), null]; } catch (err) { return [null, { night, ...errorOf(err) }]; } };
    const wanted = asked ?? series?.lastFinished ?? null;
    const [waiting, waitingUnread] = series?.waiting ? await nightOf(series.waiting.night) : [null, null];
    const [night, nightUnread] = series && wanted ? await nightOf(wanted) : [null, null];
    found.push({ family, series, waiting, waitingUnread, night, nightUnread, wanted, unread: null });
  }
  for (const f of found) if (!f.unread) for (const line of stuckLinesOf(f.family, f.series, f.waiting, f.waitingUnread)) print(line);
  let code = EXIT.OK;
  let failed = false;
  for (const f of found) {
    if (f.unread) { print(`series      ${f.family}: COULD NOT BE READ (${saidOf(f.unread)}). Nothing is known of this family here; each other family has its own lines. ${AGAIN}`); failed = true; continue; }
    if (!f.series) { print(`series      ${f.family}: no night is finished or was found waiting yet. Either the job has not run, or its first night is begun and not finished: the job's log says which`); code = EXIT.NO_NIGHT; continue; }
    if (f.waitingUnread || f.nightUnread) failed = true;
    if (asked !== undefined && !f.night && !f.nightUnread) {
      print(`series      ${f.family}: no summary for the night of ${asked}`);
      // a wait whose summary could not be read is said here too, in its own line (a stuck one was said first)
      if (f.waitingUnread && !isStuck(f.series)) print(`waiting     ${waited(f.series, f.waiting, f.waitingUnread)}`);
      code = EXIT.NO_NIGHT;
      continue;
    }
    for (const line of linesOf({ ...f, latest: latest.ok ? latest.session : null })) print(line);
  }
  return failed ? EXIT.FAILED : code;
}

/** Is this module the entry point? The full resolved paths, compared (Windows writes a drive letter either way). */
function isDirectRun(moduleUrl, argv1) {
  const norm = (q) => path.resolve(q).replace(/\\/g, '/').replace(/^[a-z]:/, (d) => d.toUpperCase());
  return typeof argv1 === 'string' && argv1.length > 0 && norm(fileURLToPath(moduleUrl)) === norm(argv1);
}

if (isDirectRun(import.meta.url, process.argv[1])) {
  runCount({
    argv: process.argv.slice(2),
    loadEnv: async () => { await import('./loadLocalEnv.js'); },
    env: () => process.env,
    getDb: async () => {
      const { requireFirebaseCreds } = await import('./loadLocalEnv.js');
      requireFirebaseCreds();
      const { getFirebaseAdmin } = await import('../api/_utils/firebaseAdmin.js');
      return getFirebaseAdmin();
    },
    print: (line) => process.stdout.write(`${line}\n`),
    now: () => new Date(),
  }).then((code) => { process.exitCode = code; }, () => { process.stdout.write('setup-scan-night: failed\n'); process.exitCode = EXIT.FAILED; });
}
