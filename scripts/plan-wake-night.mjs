#!/usr/bin/env node
// scripts/plan-wake-night.mjs
//
// Beta task 3.1, session 2 — ONE NIGHT'S SUMMARY of "what wakes research". READ-ONLY, run by the founder by hand once the
// job is switched on: it reads the night's document (ideaWakeNights/{night}) and the newest one's, writes nothing, makes
// no vendor request and never reads the vendor key. It prints the night's state and why, how many plans were woken and
// for what, how many were not and why, the earnings read, what this night changed, and what to look at.
//
// THE PRICE-MOVE WAKE (rule version plan-wake/2). A night decided while its switch was on also holds `moves`, and two more
// lines are printed: how many followed plans a move woke and out of how many, up and down, the "not known" nights by
// reason, the move wakes on the session after the plan's own report; and how many of the followed stocks had no stored
// price fact. LOOK AT says so when a move woke at least MOVES_TOGETHER.plans plans and at least MOVES_TOGETHER.share of
// the followed plans in one night, and says in words that the nightly prices did not finish when no followed stock had a
// stored fact. A night decided with the switch off holds no `moves`, and prints as it always did.
//
// THE CHECKS (beta task 3.2, session 2). One more read, of the night's stored checks (ideaChecks, one query), and one more
// line: how many are stored, applied and by result, not applied, still running, and how many paid nothing. The checks' own
// summary is scripts/plan-check-night.mjs. The `changed` line also says how many wakes only had dates added (the plan
// thread's ruling of 22 Dec 2026, addition 8).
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
import { nightChecksOf, wakeScriptLineOf } from '../api/_utils/planChecks/night.js';
import { readNightChecks } from '../api/_utils/planChecks/reader.js';

export const EXIT = Object.freeze({ OK: 0, FAILED: 1, BAD_ARGS: 2, NO_NIGHT: 3, NO_DB: 4 });
/**
 * A night to look at (the founder's go of 23 Dec 2026, decision E): a move woke at least this many plans AND this share
 * of the followed plans. The share is of every followed plan the night read (`moves.plans.followed`), not only of those a
 * move was asked for (`moves.plans.of`: their owner admitted, and able to be judged).
 */
export const MOVES_TOGETHER = Object.freeze({ plans: 5, share: 0.25 });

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

/** The price-move wake's two lines, for a night that holds `moves` (its switch was on); none for a night that does not. */
function moveLinesOf(m) {
  if (!m || typeof m !== 'object') return [];
  const pl = m.plans ?? {};
  const st = m.stocks ?? {};
  return [
    `moves       followed plans ${n(pl.followed)}, a move asked for ${n(pl.of)} of them: woken by a move ${n(pl.woken)} (up ${n(pl.up)}, down ${n(pl.down)}), quiet ${n(pl.quiet)}, not known ${n(sum(pl.notKnown))} (${parts(pl.notKnown)}), a move from before the plan was made ${n(sum(pl.beforePlan))}; move wakes on the session after the plan's own report ${n(m.afterOwnReport)}`,
    `move facts  ${m.read === true ? 'read' : 'NOT read'}: followed stocks a move was asked for ${n(st.asked)}, with a stored price fact ${n(st.stored)}, with no document ${n(st.notStored)}; not known though the stored fact showed a move beyond the line: ${parts(pl.withheld)}; the market's move ${m.market?.known === true ? 'known' : `not known (${m.market?.reason ?? '?'})`}`,
  ];
}

/** What a person should look at in the price-move wake's part of a night, read while a run `runLeft` is or is not still to come. */
function moveLooksOf(m, runLeft) {
  if (!m || typeof m !== 'object') return [];
  const pl = m.plans ?? {};
  const st = m.stocks ?? {};
  const next = 'the next scheduled run reads again';
  // a run whose read failed knew no stock's move; a plan an earlier run of the night woke for a move stays woken, and is counted
  const earlier = pl.woken > 0 ? ` (plans an earlier run woke for a move: ${n(pl.woken)})` : '';
  const unusable = Object.fromEntries(['fact_version_unknown', 'fact_unreadable'].filter((k) => pl.notKnown?.[k] > 0).map((k) => [k, pl.notKnown[k]]));
  return [
    ...(m.read === true ? [] : [`the stored price facts could not be read at the night's latest run, so that run knew no stock's move${earlier}: ${runLeft ? next : `no ${pl.woken > 0 ? 'further ' : ''}move wake for the night, and none is made up later`}`]),
    ...(m.read === true && st.asked > 0 && st.notStored === st.asked ? [`none of the ${n(st.asked)} followed stocks had a stored price fact for the night: the nightly prices did not finish; ${runLeft ? next : 'no move wake for the night, and none is made up later'}`] : []),
    ...(m.read === true && st.notStored > 0 && st.notStored < st.asked ? [`${n(st.notStored)} of the ${n(st.asked)} followed stocks had no stored price fact for the night: ${runLeft ? next : 'no move wake for those stocks, and none is made up later'}`] : []),
    ...(sum(unusable) > 0 ? [`stored price facts the wake could not use: ${parts(unusable)}`] : []),
    ...(pl.notKnown?.wake_unusable > 0 ? [`a move beyond the line made no wake for ${n(pl.notKnown.wake_unusable)} of the plans: the wake's own place holds a stored document that cannot be used`] : []),
    ...(pl.woken >= MOVES_TOGETHER.plans && pl.woken >= MOVES_TOGETHER.share * pl.followed
      ? [`a move woke ${n(pl.woken)} of the ${n(pl.followed)} followed plans in one night (at least ${MOVES_TOGETHER.plans}, and at least a quarter of them): many stocks moved together`] : []),
  ];
}

/** The night's document as printed lines (pure), read at `nowMs`. `checksLine`: the line of the night's checks, when they were read. */
export function linesOf(doc, nowMs, checksLine = null) {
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
    ...moveLooksOf(doc.moves, runLeftFor(doc.night, nowMs)),
  ];
  return [
    `what wakes research: the night of ${doc.night}, ${doc.state}`,
    `runs        ${n(doc.runs)}; first ${centralOf(doc.createdAt)}, last ${centralOf(doc.updatedAt)}; rules ${doc.ruleVersion}`,
    `plans       read ${n(p.read)}: woken ${n(p.woken)}, not due ${n(p.notWoken?.not_due)}, owner not admitted ${n(p.notWoken?.not_admitted)}, ended ${n(p.ended)}, not judged ${n(sum(p.notJudged))}`,
    `woken by    ${parts(doc.wokenBy)} (a plan with two reasons counts under each)`,
    `earnings    ${e.state}: symbols read ${n(e.counts?.read)}, failed ${n(e.counts?.failed)}, unknown ${n(e.counts?.unknown)}; vendor requests ${n(doc.vendorRequests)}; not woken for a report: ${parts(e.suppressed)}`,
    ...moveLinesOf(doc.moves),
    `changed     (by the runs that recorded the night) wakes made ${n(sum(c.created))} (${parts(c.created)}), opened ${n(c.opened)}, reinstated ${n(c.reinstated)}, only dates added ${n(c.noted)}, withdrawn ${parts(c.withdrawn)}; requests answered ${n(c.requests?.woken)}, closed with their plan ${n(c.requests?.closedPlanEnded)}, waiting ${n(doc.requestsWaiting)}`,
    ...(checksLine === null ? [] : [checksLine]),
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
  // the night's checks, counted (never a player, a plan or a line a player reads); not read is said
  let checksLine;
  try {
    checksLine = wakeScriptLineOf(nightChecksOf({ night: latest.night, checks: await readNightChecks(db, { night: latest.night }), nowMs: now().getTime() }));
  } catch {
    checksLine = 'checks      not read';
  }
  for (const line of linesOf(stored, now().getTime(), checksLine)) print(line);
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
